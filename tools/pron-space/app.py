"""Night IELTS - máy chấm phát âm từng âm (phoneme).
POST /score  (multipart): audio = file ghi âm (webm/m4a/wav...), text = lời học sinh nói (bản AI nghe ra)
Trả về: điểm tổng + từng chữ + từng âm (đúng / gần đúng / sai thành âm khác / thiếu) + âm thừa.
Mô hình nhận dạng âm: facebook/wav2vec2-lv-60-espeak-cv-ft ; phiên âm chuẩn: espeak-ng giọng Mỹ (en-us) VÀ giọng Anh (en-gb):
mỗi chữ chấm theo giọng nào học sinh nói gần hơn (01/12), nên đọc kiểu Anh (car /kɑː/, hot /hɒt/, go /ɡəʊ/) không bị trừ."""
import os, re, subprocess, tempfile, time, threading, json, wave, datetime
from functools import lru_cache

import numpy as np
import torch
from fastapi import FastAPI, File, Form, UploadFile, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool
from transformers import AutoModelForCTC, AutoProcessor
from phonemizer.backend import EspeakBackend
from phonemizer.separator import Separator

MODEL = os.environ.get("PRON_MODEL", "facebook/wav2vec2-lv-60-espeak-cv-ft")
MAX_SEC = 150
torch.set_num_threads(int(os.environ.get("THREADS", "2")))  # máy free 2 nhân: đặt nhiều luồng hơn sẽ chậm hơn

app = FastAPI()

# ---------- 15/12: chuyển việc nặng sang máy GPU (ZeroGPU, Space nightruan31/night-gpu-speech) ----------
# Máy này (CPU, luôn thức) đứng giữa: nhận file từ web, gọi máy GPU bằng HF token của chủ tài khoản
# (dùng 40 phút GPU/ngày của gói PRO). GPU lỗi / bận / gần hết phút trong ngày -> tự chạy bằng CPU như cũ.
GPU_SPACE = os.environ.get("GPU_SPACE", "nightruan31/night-gpu-speech")
VIS_SPACE = os.environ.get("VIS_SPACE", "nightruan31/night-gpu-vision")
# Giới hạn phút GPU/ngày (cả 2 máy dùng chung 40 phút của gói PRO): việc chính (nghe giọng, âm) dùng tới 36 phút,
# đọc ảnh bài viết tới 33 phút, việc chữ phụ chỉ khi còn dưới 25 phút. Quá mức -> web tự dùng đường cũ.
LIMIT = {"speech": 36 * 60, "ocr": 33 * 60, "chat": 25 * 60}
HF_TOKEN = os.environ.get("HF_TOKEN", "")
GPU_DAY_SEC = int(os.environ.get("GPU_DAY_SEC", str(30 * 60)))   # để dành ~10 phút cho máy OCR / chữ
FB_PROJECT = os.environ.get("FB_PROJECT", "night-ielts-land")
_gpu = {"client": None, "vclient": None, "ocr": 0, "cha": 0, "day": "", "sec": 0.0, "calls": 0, "err": 0, "fallback": 0, "off_until": 0.0, "last_err": "", "asr": 0, "ph": 0, "ms": []}
_gpu_lock = threading.Lock()


def _today():
    return (datetime.datetime.utcnow() + datetime.timedelta(hours=7)).strftime("%Y-%m-%d")


def _gpu_client(vis=False):
    from gradio_client import Client
    k = "vclient" if vis else "client"
    if _gpu[k] is None:
        _gpu[k] = Client(VIS_SPACE if vis else GPU_SPACE, hf_token=HF_TOKEN or None, verbose=False)
    return _gpu[k]


# 31/12: hỏi thẳng Hugging Face còn bao nhiêu giây GPU miễn phí (40 phút/ngày của gói PRO, mọi máy và mọi việc khác xài chung).
# Xài quá số này là bị trừ tiền, hết tiền thì Hugging Face tắt HẾT các máy, kể cả máy miễn phí -> gần hết là nghỉ GPU, tự chạy CPU.
_q = {"t": 0.0, "con": None}


def gpu_con():
    if time.time() - _q["t"] > 40:
        _q["t"] = time.time()
        try:
            import urllib.request
            r = urllib.request.Request("https://huggingface.co/api/spaces/zero-gpu/quota", headers={"Authorization": "Bearer " + HF_TOKEN})
            _q["con"] = float(json.loads(urllib.request.urlopen(r, timeout=6).read())["current"])
        except Exception:
            _q["con"] = None
    return _q["con"]


CHUA = {"speech": 180, "ocr": 600, "chat": 900}   # phải còn hơn chừng này giây mới dùng GPU


def gpu_ok(kind="speech"):
    con = gpu_con() if HF_TOKEN else None
    if con is not None and con < CHUA.get(kind, 180):
        with _gpu_lock:
            if _gpu["day"] != _today():
                _gpu.update(day=_today(), sec=0.0, calls=0, err=0, fallback=0, asr=0, pho=0, ocr=0, cha=0, ms=[])
        return False
    if con is None and _gpu["day"] == _today() and _gpu["sec"] > 15 * 60:   # không hỏi được thì dùng dè
        return False
    with _gpu_lock:
        if _gpu["day"] != _today():
            _gpu.update(day=_today(), sec=0.0, calls=0, err=0, fallback=0, asr=0, pho=0, ocr=0, cha=0, ms=[])
        return bool(HF_TOKEN) and time.time() > _gpu["off_until"] and _gpu["sec"] < LIMIT.get(kind, LIMIT["speech"])


def _fileify(a):
    from gradio_client import handle_file
    if isinstance(a, list):
        return [_fileify(x) for x in a]
    return handle_file(a) if isinstance(a, str) and a.startswith("/") and os.path.exists(a) else a


def gpu_call(api, *args, timeout=45, vis=False):
    """Gọi 1 hàm của máy GPU. Lỗi -> raise (bên gọi tự chạy CPU / báo web dùng đường cũ)."""
    t0 = time.time()
    try:
        job = _gpu_client(vis).submit(*[_fileify(a) for a in args], api_name=api)
        out = job.result(timeout=timeout)
        dt = time.time() - t0
        with _gpu_lock:
            _gpu["calls"] += 1; _gpu["sec"] += dt; _gpu[api.strip("/")[:3]] = _gpu.get(api.strip("/")[:3], 0) + 1
            _gpu["ms"] = (_gpu["ms"] + [int(dt * 1000)])[-200:]
        return json.loads(out) if isinstance(out, str) else out
    except Exception as e:
        msg = str(e)
        with _gpu_lock:
            _gpu["err"] += 1; _gpu["last_err"] = msg[:300]
            if re.search(r"quota|exceeded", msg, re.I):
                _gpu["off_until"] = time.time() + 3600          # hết phút GPU: nghỉ 1 tiếng rồi thử lại
            elif re.search(r"Could not fetch config|connect|Space .* (sleeping|paused|building)|404|502|503", msg, re.I):
                _gpu["vclient" if vis else "client"] = None
                if not vis:
                    _gpu["off_until"] = time.time() + 120
        raise


def write_wav16(wav):
    f = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
    with wave.open(f.name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)
        w.writeframes((np.clip(wav, -1, 1) * 32767).astype(np.int16).tobytes())
    return f.name


_fb_req = None
_fb_cache = {}
_fb_certs = {}


def fb_uid(tok):
    """Kiểm tra token đăng nhập Firebase của học sinh (chỉ người đã đăng nhập web mới dùng được máy GPU)."""
    global _fb_req
    if not tok:
        return None
    hit = _fb_cache.get(tok)
    if hit and hit[1] > time.time():
        return hit[0]
    try:
        from google.auth import jwt as gjwt
        import requests
        # khoá công khai của Firebase: tải 1 lần / giờ (trước đây mỗi lần kiểm tra lại tải -> chậm 1–5 giây)
        if not _fb_certs.get("k") or _fb_certs.get("t", 0) < time.time():
            _fb_certs["k"] = requests.get("https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com", timeout=10).json()
            _fb_certs["t"] = time.time() + 3600
        info = gjwt.decode(tok, certs=_fb_certs["k"], audience=FB_PROJECT, clock_skew_in_seconds=60)
        if info.get("iss") != "https://securetoken.google.com/" + FB_PROJECT:
            return None
        uid = info.get("user_id") or info.get("sub")
        if len(_fb_cache) > 3000:
            _fb_cache.clear()
        _fb_cache[tok] = (uid, min(time.time() + 600, float(info.get("exp") or 0)))
        return uid
    except Exception:
        return None
from fastapi.middleware.gzip import GZipMiddleware
app.add_middleware(GZipMiddleware, minimum_size=2000)   # 15/12: nén kết quả JSON (đường tải về từ hf.space chậm)
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https://(nightielts\.id\.vn|www\.nightielts\.id\.vn|luyennoiieltswithnight\.github\.io)|http://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_methods=["GET", "POST"], allow_headers=["*"],
)

_proc = _model = None
_lock = threading.Lock()
_espeak = EspeakBackend("en-us", with_stress=False, language_switch="remove-flags")
_espeak_gb = EspeakBackend("en-gb", with_stress=False, language_switch="remove-flags")
SEP = Separator(phone=" ", word="|")


def load():
    global _proc, _model
    if _model is None:
        with _lock:
            if _model is None:
                _proc = AutoProcessor.from_pretrained(MODEL)
                m = AutoModelForCTC.from_pretrained(MODEL).eval()
                _model = torch.quantization.quantize_dynamic(m, {torch.nn.Linear}, dtype=torch.qint8)  # nhanh gấp 2-3 lần trên CPU
    return _proc, _model


@app.on_event("startup")
def _warm():
    threading.Thread(target=load, daemon=True).start()


# ---------- phiên âm chuẩn ----------
@lru_cache(maxsize=20000)
def ref_phones(word, gb=False):
    out = (_espeak_gb if gb else _espeak).phonemize([word], separator=SEP, strip=True)[0]
    return tuple(p for p in out.replace("|", " ").split() if p)


# ---------- so âm ----------
def norm(p):
    p = p.replace("ˈ", "").replace("ˌ", "").replace("ː", "").replace("ʲ", "")
    return {"r": "ɹ", "ɾ": "t", "ɚ": "ə", "ɝ": "ɜ", "ɐ": "ə", "ᵻ": "ɪ", "ɫ": "l", "o": "oʊ", "e": "eɪ", "ɡ": "g", "ä": "a", "oɹ": "ɔɹ"}.get(p, p)


REDUCED = {"ə", "ʌ", "ɪ", "ɜ", "ʊ", "ɛ"}
VOWELS = REDUCED | {"i", "u", "æ", "ɑ", "ɔ", "a", "aɪ", "aʊ", "eɪ", "oʊ", "ɔɪ", "ɪɹ", "ɛɹ", "ʊɹ", "ɑɹ", "ɔɹ", "ɒ", "əʊ", "iə", "eə", "ʊə"}
NEAR = [{"əʊ", "oʊ"}, {"ɒ", "ɑ", "ɔ"}, {"a", "æ"}, {"i", "ɪ"}, {"u", "ʊ"}, {"ɑ", "ɔ", "a"}, {"æ", "ɛ"}, {"t", "d"}, {"iə", "i", "ɪɹ", "ɪ"}, {"eə", "ɛɹ", "ɛ"}, {"ʊə", "ʊɹ", "ʊ"}, {"eɪ", "ɛ"}, {"oʊ", "ɔ"}, {"s", "z"}, {"ɔɹ", "ɔ"}, {"ɑɹ", "ɑ"}, {"ɛɹ", "ɛ"}, {"ɪɹ", "ɪ"}, {"ʊɹ", "ʊ"}]
FUNCTION = set("a an the to of and in on at is are was were be it its for that this with as by or but from i you he she we they my your our his her their me him us them do does did have has had not no so if than then there will can would could should".split())


def sub_cost(a, b, fn=False):
    if a == b:
        return 0.0
    if a in VOWELS and b in VOWELS and (fn or (a in REDUCED and b in REDUCED)):
        return 0.25
    for g in NEAR:
        if a in g and b in g:
            return 0.5
    return 1.0


def align(ref, hyp, fnmask, want_cost=False):
    """Levenshtein có trọng số: ref = âm chuẩn, hyp = âm nghe được. Trả về danh sách (i_ref|None, j_hyp|None)."""
    n, m = len(ref), len(hyp)
    D = np.zeros((n + 1, m + 1), dtype=np.float32)
    D[:, 0] = np.arange(n + 1)
    D[0, :] = np.arange(m + 1)
    B = np.zeros((n + 1, m + 1), dtype=np.int8)  # 0 diag, 1 del (thiếu), 2 ins (thừa)
    B[1:, 0] = 1
    B[0, 1:] = 2
    for i in range(1, n + 1):
        r, f = ref[i - 1], fnmask[i - 1]
        Di, Dp = D[i], D[i - 1]
        for j in range(1, m + 1):
            d = Dp[j - 1] + sub_cost(r, hyp[j - 1], f)
            de = Dp[j] + (0.6 if f else 1.0)
            ins = Di[j - 1] + 0.8
            if d <= de and d <= ins:
                Di[j], B[i, j] = d, 0
            elif de <= ins:
                Di[j], B[i, j] = de, 1
            else:
                Di[j], B[i, j] = ins, 2
    i, j, path = n, m, []
    while i > 0 or j > 0:
        b = B[i, j]
        if b == 0:
            path.append((i - 1, j - 1)); i -= 1; j -= 1
        elif b == 1:
            path.append((i - 1, None)); i -= 1
        else:
            path.append((None, j - 1)); j -= 1
    return (path[::-1], float(D[n, m])) if want_cost else path[::-1]


def pick_accent(words, hyp):
    """Chấm mỗi chữ theo giọng Mỹ HOẶC giọng Anh, lấy giọng học sinh nói gần hơn.
    B1: so cả câu theo giọng Mỹ -> biết mỗi chữ ứng với đoạn âm nghe được nào.
    B2: chữ nào giọng Anh viết khác giọng Mỹ thì so riêng đoạn âm đó với cả 2 cách, cách nào khớp hơn thì dùng.
    Trả về (ref, owner, fn, disp, path, acc) cho cả câu."""
    var = []
    for w in words:
        us, gb = ref_phones(w.lower()), ref_phones(w.lower(), True)
        var.append((us, gb if [norm(p) for p in gb] != [norm(p) for p in us] else None))
    fnw = [w.lower() in FUNCTION for w in words]
    ref, owner, fn = [], [], []
    for wi, (us, _) in enumerate(var):
        for p in us:
            ref.append(norm(p)); owner.append(wi); fn.append(fnw[wi])
    path = align(ref, hyp, fn)
    # cắt đường so thành từng đoạn theo chữ (âm thừa nằm sau âm cuối của chữ nào thì thuộc chữ đó)
    pre, seg, cur = [], [[] for _ in words], None
    for i, j in path:
        if i is not None:
            cur = owner[i]
        (seg[cur] if cur is not None else pre).append((i, j))
    base = [0] * len(words)
    k = 0
    for wi, (us, _) in enumerate(var):
        base[wi] = k; k += len(us)
    chosen, acc, newseg = [], [], []
    for wi, (us, gb) in enumerate(var):
        local = [((i - base[wi]) if i is not None else None, j) for i, j in seg[wi]]
        js = [j for _, j in seg[wi] if j is not None]
        use, a = us, ("us" if gb is not None else "same")   # same = 2 giọng đọc như nhau
        if gb is not None and js:
            j0, j1 = min(js), max(js) + 1
            span = hyp[j0:j1]
            r_us, r_gb = [norm(p) for p in us], [norm(p) for p in gb]
            p_us, c_us = align(r_us, span, [fnw[wi]] * len(r_us), True)
            p_gb, c_gb = align(r_gb, span, [fnw[wi]] * len(r_gb), True)
            if c_gb < c_us - 1e-6:
                use, a = gb, "gb"
                local = [(i, (j + j0) if j is not None else None) for i, j in p_gb]
            elif c_gb == c_us:
                a = "both"
        chosen.append(use); acc.append(a); newseg.append(local)
    ref, owner, fn, disp, path, k = [], [], [], [], list(pre), 0
    for wi, ph in enumerate(chosen):
        for p in ph:
            ref.append(norm(p)); owner.append(wi); fn.append(fnw[wi]); disp.append(p)
        path += [((i + k) if i is not None else None, j) for i, j in newseg[wi]]
        k += len(ph)
    return ref, owner, fn, disp, path, acc


def decode_audio(raw):
    with tempfile.NamedTemporaryFile(suffix=".bin") as f:
        f.write(raw); f.flush()
        pcm = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", f.name, "-t", str(MAX_SEC), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                             capture_output=True, timeout=60).stdout
    return np.frombuffer(pcm, dtype=np.float32)


def recognize(wav):
    """Trả về (danh sách âm, mốc thời gian [bắt đầu, kết thúc] giây của từng âm). 15/12: GPU trước, lỗi thì CPU.
    Đo 15/12: bài 31 giây CPU 6,1 giây / GPU 2,6–5,4 giây; bài ngắn (~6 giây) GPU chậm hơn CPU vì chờ cấp GPU -> chỉ dùng GPU cho bài từ 15 giây."""
    if len(wav) >= 15 * 16000 and gpu_ok():
        path = None
        try:
            path = write_wav16(wav)
            r = gpu_call("/phones", path, timeout=30)
            if isinstance(r, dict) and isinstance(r.get("tokens"), list):
                return r["tokens"], [list(t) for t in r["times"]]
        except Exception as e:
            print("GPU phones lỗi -> CPU:", str(e)[:200], flush=True)
        finally:
            if path:
                try: os.unlink(path)
                except Exception: pass
        with _gpu_lock:
            _gpu["fallback"] += 1
    return recognize_cpu(wav)


def recognize_cpu(wav):
    proc, model = load()
    tok = proc.tokenizer
    skip = {tok.pad_token, "|", " ", "<s>", "</s>", "<unk>", None}
    out, times = [], []
    step = 16000 * 30  # cắt 30 giây / đoạn cho nhẹ máy
    for s in range(0, len(wav), step):
        seg = wav[s:s + step]
        if len(seg) < 1600:
            continue
        inp = proc(seg, sampling_rate=16000, return_tensors="pt")
        with torch.inference_mode():
            ids = model(inp.input_values).logits.argmax(-1)[0].tolist()
        toks = tok.convert_ids_to_tokens(ids)
        fr = len(seg) / 16000 / max(1, len(ids))  # ~0.02 giây / khung
        off = s / 16000
        prev = None
        for f, t in enumerate(toks):
            if t != prev and t not in skip:
                out.append(t); times.append([off + f * fr, off + (f + 1) * fr])
            elif t == prev and t not in skip and times:
                times[-1][1] = off + (f + 1) * fr
            prev = t
    return out, times


WORD_RE = re.compile(r"[A-Za-z]+(?:'[A-Za-z]+)?")


@app.get("/")
def health():
    return {"ok": True, "ready": _model is not None, "gpu": bool(HF_TOKEN)}


@app.get("/gpu")
def gpu_stats():
    gpu_ok()
    ms = sorted(_gpu["ms"])
    return {"day": _gpu["day"], "calls": _gpu["calls"], "asr": _gpu.get("asr", 0), "phones": _gpu.get("pho", 0), "ocr": _gpu.get("ocr", 0), "chat": _gpu.get("cha", 0),
            "sec": round(_gpu["sec"], 1), "con": _q["con"], "limit": LIMIT,
            "err": _gpu["err"], "fallback": _gpu["fallback"], "off": _gpu["off_until"] > time.time(), "last_err": _gpu["last_err"][:160],
            "p50_ms": ms[len(ms) // 2] if ms else None, "p90_ms": ms[int(len(ms) * 0.9)] if ms else None}


@app.post("/asr")
async def asr(audio: UploadFile = File(...), model: str = Form("whisper-large-v3"), prompt: str = Form(""), token: str = Form("")):
    """15/12: nghe giọng bằng Whisper trên máy GPU. Trả JSON giống Groq verbose_json. Lỗi -> {"error"}, web tự dùng đường cũ."""
    t0 = time.time()
    if not await run_in_threadpool(fb_uid, token):
        return JSONResponse({"error": "login"}, status_code=401)
    if not gpu_ok():
        return JSONResponse({"error": "gpu_off"}, status_code=503)
    raw = await audio.read()
    if len(raw) > 12_000_000:
        return JSONResponse({"error": "too_big"}, status_code=413)
    wav = await run_in_threadpool(decode_audio, raw)
    if len(wav) < 1600:
        return JSONResponse({"error": "too_short"}, status_code=400)
    path = None
    try:
        path = write_wav16(wav)
        r = await run_in_threadpool(gpu_call, "/asr", path, model if model in ("whisper-large-v3", "whisper-large-v3-turbo") else "whisper-large-v3", prompt[:400], timeout=60)
        r["ms_total"] = int((time.time() - t0) * 1000)
        return r
    except Exception as e:
        return JSONResponse({"error": "gpu", "detail": str(e)[:200]}, status_code=502)
    finally:
        if path:
            try: os.unlink(path)
            except Exception: pass


@app.post("/score")
async def score(audio: UploadFile = File(...), text: str = Form(...), via: str = Form("")):
    raw = await audio.read()
    # 15/12: phần chấm (giải mã + nhận dạng + so âm) chạy ở luồng riêng, không chặn các yêu cầu khác của máy
    return await run_in_threadpool(score_sync, raw, text, via)


def score_sync(raw, text, via=""):
    t0 = time.time()
    if len(raw) > 12_000_000:
        return {"error": "File ghi âm quá dài."}
    FILL = {"um", "umm", "uh", "uhm", "er", "erm", "err", "ah", "ahh", "hmm", "hm", "mm", "mmm", "eh"}
    words = [w for w in WORD_RE.findall(text or "") if w.lower() not in FILL][:400]   # bỏ tiếng ngập ngừng, không chấm
    if not words:
        return {"error": "Thiếu lời nói để so."}
    wav = decode_audio(raw)
    if len(wav) < 8000:
        return {"error": "Bài ghi âm quá ngắn."}
    t1 = time.time()
    heard, htimes = (recognize_cpu if via == "cpu" else recognize)(wav)
    t2 = time.time()
    # gộp nguyên âm + ɹ mà máy tách rời (ɑ ɹ -> ɑɹ) cho khớp cách espeak viết (ɑːɹ)
    RC = {"ɑ": "ɑːɹ", "ɔ": "ɔːɹ", "o": "oːɹ", "ɛ": "ɛɹ", "ɪ": "ɪɹ", "ʊ": "ʊɹ"}
    h2, tm2 = [], []
    for k, p in enumerate(heard):
        b = p.replace("ː", "")
        if h2 and p == "ɹ" and h2[-1].replace("ː", "") in RC:
            h2[-1] = RC[h2[-1].replace("ː", "")]; tm2[-1] = [tm2[-1][0], htimes[k][1]]; continue
        h2.append(p); tm2.append(list(htimes[k]))
    heard, htimes = h2, tm2
    hyp = [norm(p) for p in heard]

    ref, owner, fn, disp, path, acc = pick_accent(words, hyp)

    W = [{"w": w, "ph": [], "extra": [], "acc": acc[wi]} for wi, w in enumerate(words)]
    stat, gotl = [None] * len(ref), [""] * len(ref)
    extra_after = {}
    last_i = -1
    for i, j in path:
        if i is None:
            extra_after.setdefault(last_i, []).append(heard[j])
            continue
        last_i = i
        if j is not None:
            tw = W[owner[i]]
            tw["s"] = min(tw.get("s", 1e9), htimes[j][0]); tw["e"] = max(tw.get("e", 0), htimes[j][1])
            c = sub_cost(ref[i], hyp[j], fn[i])
            stat[i] = "ok" if c == 0 else "near" if c <= 0.5 else "sub"
            gotl[i] = heard[j]
        else:
            stat[i] = "miss"

    # ---- Hiện tượng nói nối tự nhiên: hiện ra cho học sinh biết nhưng KHÔNG trừ điểm ----
    #  weak  = giảm âm ở từ chức năng (a, and, of, to, have, can…: nguyên âm thành /ə/, bỏ /h/, bỏ /d/ của and…)
    #  link  = nối âm: phụ âm giống nhau giữa 2 từ chỉ đọc 1 lần (went to)
    #  elide = nuốt âm tự nhiên: /t/ /d/ kẹp giữa 2 phụ âm (next day, must be, exactly), /ə/ không nhấn giữa 2 phụ âm (family, different)
    def is_c(k):
        return 0 <= k < len(ref) and ref[k] not in VOWELS
    for i in range(len(ref)):
        st = stat[i]
        if st in (None, "ok"):
            continue
        r = ref[i]
        # nối âm: 2 phụ âm giống nhau ở ranh giới 2 từ chỉ đọc 1 lần (went to, big girl)
        if st == "miss" and i > 0 and owner[i - 1] != owner[i] and ref[i - 1] == r and stat[i - 1] in ("ok", "near"):
            stat[i] = "link"; continue
        if st == "miss" and i + 1 < len(ref) and owner[i + 1] != owner[i] and ref[i + 1] == r and stat[i + 1] in ("ok", "near"):
            stat[i] = "link"; continue
        if fn[i] and (r in VOWELS or r in ("h", "d", "v", "t", "ð") and st == "miss" or r in ("h",)):
            if st == "miss" or r in VOWELS or (r == "ð" and gotl[i] in ("d", "n")):
                stat[i] = "weak"; continue
        if st == "miss" and r in ("t", "d") and is_c(i - 1) and is_c(i + 1):
            stat[i] = "elide"; continue
        # 02/01/2027: âm mũi đứng trước âm tắc trong cùng 1 chữ (around, want, jump, think): người nói thật hay "ngậm" âm mũi vào nguyên âm,
        # máy nghe âm hay bỏ sót -> coi là nói lướt tự nhiên, không trừ điểm (trước đây báo sai nhiều chữ đọc đúng)
        if st == "miss" and r in ("n", "m", "ŋ") and i + 1 < len(ref) and owner[i + 1] == owner[i] and ref[i + 1] in ("t", "d", "p", "b", "k", "g", "tʃ", "dʒ") \
                and i > 0 and ref[i - 1] in VOWELS and stat[i - 1] in ("ok", "near"):
            stat[i] = "elide"; continue
        # /t/ /d/ cuối chữ sau âm mũi hoặc /l/ (around, and, went, told) bị máy bỏ sót khi chữ sau bắt đầu bằng phụ âm -> nói lướt tự nhiên
        if st == "miss" and r in ("t", "d") and i > 0 and ref[i - 1] in ("n", "l", "m") and (i + 1 >= len(ref) or owner[i + 1] != owner[i]) \
                and (i + 1 >= len(ref) or is_c(i + 1)):
            stat[i] = "elide"; continue
        if st == "miss" and r in ("ə", "ɪ") and is_c(i - 1) and is_c(i + 1) and owner[i - 1] == owner[i] and owner[i + 1] == owner[i] \
                and sum(1 for k in range(len(ref)) if owner[k] == owner[i] and k != i and ref[k] in VOWELS) >= 2:
            stat[i] = "elide"; continue
    for i in range(len(ref)):
        W[owner[i]]["ph"].append({"p": disp[i], "st": stat[i] or "miss", "got": gotl[i]})
        for x in extra_after.get(i, []):
            W[owner[i]]["extra"].append(x)
    for x in extra_after.get(-1, []):
        W[0]["extra"].append(x)

    # Chữ KHÔNG có tiếng nào khớp (mọi âm đều "thiếu") = máy ghi lời bịa ra hoặc học sinh bỏ sót chữ:
    # hiện ra nhưng không tính vào điểm phát âm
    for x in W:
        x["skip"] = bool(x["ph"]) and all(p["st"] == "miss" for p in x["ph"]) and not x["extra"]

    tot_w = tot_s = 0.0
    for x in W:
        n = len(x["ph"]) or 1
        good = sum(1 if p["st"] in ("ok", "weak", "elide", "link") else 0.75 if p["st"] == "near" else 0 for p in x["ph"])
        x["score"] = round(100 * max(0.0, good - 0.5 * len(x["extra"])) / n)
        x["fn"] = x["w"].lower() in FUNCTION
        if "s" in x:
            x["s"], x["e"] = round(x["s"], 2), round(x["e"], 2)
        wt = 0 if x["skip"] else 0.4 if x["fn"] else 1.0
        tot_w += wt * n; tot_s += wt * n * x["score"]
    n_gb, n_us = acc.count("gb"), acc.count("us")
    return {"ok": True, "accent": "gb" if n_gb > n_us else "us" if n_us > n_gb else "mix", "score": round(tot_s / tot_w) if tot_w else 0, "skipped": sum(1 for x in W if x["skip"]), "words": W, "heard": " ".join(heard),
            "sec": round(len(wav) / 16000, 1), "ms": int((time.time() - t0) * 1000), "ms_model": int((t2 - t1) * 1000)}


@app.post("/ocr")
async def ocr(images: list[UploadFile] = File(...), token: str = Form(""), task: str = Form("")):
    """15/12: đọc ảnh bài Writing viết tay (tối đa 3 ảnh) -> chữ, giữ nguyên lỗi của học sinh."""
    if not await run_in_threadpool(fb_uid, token):
        return JSONResponse({"error": "login"}, status_code=401)
    if not gpu_ok("ocr"):
        return JSONResponse({"error": "gpu_off"}, status_code=503)
    paths = []
    try:
        for im in images[:3]:
            raw = await im.read()
            if len(raw) > 8_000_000:
                return JSONResponse({"error": "too_big"}, status_code=413)
            f = tempfile.NamedTemporaryFile(suffix=".jpg", delete=False); f.write(raw); f.close(); paths.append(f.name)
        extra = "This is IELTS Writing Task 1." if task == "task1" else "This is IELTS Writing Task 2." if task == "task2" else ""
        return await run_in_threadpool(gpu_call, "/ocr", paths, extra, timeout=170, vis=True)
    except Exception as e:
        return JSONResponse({"error": "gpu", "detail": str(e)[:200]}, status_code=502)
    finally:
        for pth in paths:
            try: os.unlink(pth)
            except Exception: pass


@app.post("/chat")
async def chat(request_body: dict):
    """15/12: việc chữ phụ bằng mô hình mở trên GPU. body: {token, messages, max_tokens}. Trả {text}."""
    if not await run_in_threadpool(fb_uid, request_body.get("token") or ""):
        return JSONResponse({"error": "login"}, status_code=401)
    if not gpu_ok("chat"):
        return JSONResponse({"error": "gpu_off"}, status_code=503)
    msgs = request_body.get("messages") or []
    if not isinstance(msgs, list) or not msgs or len(json.dumps(msgs)) > 60000:
        return JSONResponse({"error": "bad"}, status_code=400)
    try:
        return await run_in_threadpool(gpu_call, "/chat", json.dumps(msgs), int(request_body.get("max_tokens") or 800), timeout=130, vis=True)
    except Exception as e:
        return JSONResponse({"error": "gpu", "detail": str(e)[:200]}, status_code=502)


# ---------- 15/12: lưu file ghi âm bài nói trên kho riêng Hugging Face (thay cho Firestore) ----------
# Web gửi file lên /rec (kèm token đăng nhập), máy lưu tạm trên đĩa + cứ ~20 giây gom đẩy lên dataset riêng tư.
# Nghe lại: /rec/get?key=...&token=... -> chỉ chủ bài hoặc giáo viên / admin mới nghe được.
REC_REPO = os.environ.get("REC_REPO", "nightruan31/night-speaking-rec")
REC_DIR = "/tmp/rec"
os.makedirs(REC_DIR, exist_ok=True)
_rec_q, _rec_lock, _role_cache = [], threading.Lock(), {}
KEY_RE = re.compile(r"^[A-Za-z0-9]{10,40}/[A-Za-z0-9_\-]{10,160}\.(webm|m4a|mp4|ogg|wav|mp3)$")


def _hf():
    from huggingface_hub import HfApi
    return HfApi(token=HF_TOKEN)


def _rec_uploader():
    from huggingface_hub import CommitOperationAdd
    made = False
    while True:
        time.sleep(20)
        with _rec_lock:
            batch = _rec_q[:200]
            del _rec_q[:len(batch)]
        if not batch or not HF_TOKEN:
            continue
        try:
            api = _hf()
            if not made:
                api.create_repo(REC_REPO, repo_type="dataset", private=True, exist_ok=True); made = True
            api.create_commit(REC_REPO, repo_type="dataset", commit_message=f"{len(batch)} bài ghi âm",
                              operations=[CommitOperationAdd(path_in_repo=k, path_or_fileobj=os.path.join(REC_DIR, k)) for k in batch if os.path.exists(os.path.join(REC_DIR, k))])
            print("đã lưu", len(batch), "bài ghi âm lên kho", flush=True)
        except Exception as e:
            print("lưu ghi âm lỗi, thử lại:", str(e)[:200], flush=True)
            with _rec_lock:
                _rec_q[:0] = batch
        # dọn file tạm cũ hơn 30 ngày (đã nằm trên kho; giữ trên máy để mở nghe lại cho nhanh)
        try:
            lim = time.time() - 30 * 86400
            for root, _, files in os.walk(REC_DIR):
                for f in files:
                    fp = os.path.join(root, f)
                    if os.path.getmtime(fp) < lim and os.path.relpath(fp, REC_DIR) not in _rec_q:
                        os.unlink(fp)
        except Exception:
            pass


threading.Thread(target=_rec_uploader, daemon=True).start()


def _role(uid, tok):
    c = _role_cache.get(uid)
    if c and c[1] > time.time():
        return c[0]
    role = ""
    try:
        import requests
        r = requests.get(f"https://firestore.googleapis.com/v1/projects/{FB_PROJECT}/databases/(default)/documents/users/{uid}?mask.fieldPaths=role",
                         headers={"Authorization": "Bearer " + tok}, timeout=10)
        if r.status_code == 200:
            role = ((r.json().get("fields") or {}).get("role") or {}).get("stringValue", "")
    except Exception:
        pass
    _role_cache[uid] = (role, time.time() + 600)
    return role


@app.post("/rec")
async def rec_put(audio: UploadFile = File(...), key: str = Form(...), token: str = Form("")):
    uid = await run_in_threadpool(fb_uid, token)
    if not uid:
        return JSONResponse({"error": "login"}, status_code=401)
    if not KEY_RE.match(key or "") or not key.startswith(uid[:40] + "/"):
        return JSONResponse({"error": "bad_key"}, status_code=400)
    raw = await audio.read()
    if not raw or len(raw) > 15_000_000:
        return JSONResponse({"error": "size"}, status_code=413)
    fp = os.path.join(REC_DIR, key)
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    with open(fp, "wb") as f:
        f.write(raw)
    with _rec_lock:
        _rec_q.append(key)
    return {"ok": True, "key": key, "bytes": len(raw)}


@app.get("/rec/get")
async def rec_get(key: str, request: Request):
    from fastapi.responses import Response
    token = (request.headers.get("authorization") or "").replace("Bearer ", "").strip()   # token ở header, không nằm trong link (không lộ ra nhật ký)
    uid = await run_in_threadpool(fb_uid, token)
    if not uid:
        return JSONResponse({"error": "login"}, status_code=401)
    if not KEY_RE.match(key or ""):
        return JSONResponse({"error": "bad_key"}, status_code=400)
    if not key.startswith(uid + "/") and await run_in_threadpool(_role, uid, token) not in ("admin", "teacher"):
        return JSONResponse({"error": "forbidden"}, status_code=403)
    # 15/12: tải từ máy relay về trình duyệt rất chậm (~13 KB/giây) -> ưu tiên trả link tải trực tiếp có hạn của kho HF (CDN, nhanh)
    def _signed():
        import requests
        r = requests.get(f"https://huggingface.co/datasets/{REC_REPO}/resolve/main/{key}", headers={"Authorization": "Bearer " + HF_TOKEN}, allow_redirects=False, timeout=15)
        loc = r.headers.get("location") or r.headers.get("Location")
        return loc if r.status_code in (301, 302, 303, 307, 308) and loc and loc.startswith("https://") and "huggingface.co/datasets" not in loc else ""
    with _rec_lock:
        queued = key in _rec_q
    if not queued:
        try:
            u = await run_in_threadpool(_signed)
            if u:
                return {"ok": True, "url": u}
        except Exception:
            pass
    fp = os.path.join(REC_DIR, key)
    if not os.path.exists(fp):
        def _dl():
            import requests
            r = requests.get(f"https://huggingface.co/datasets/{REC_REPO}/resolve/main/{key}", headers={"Authorization": "Bearer " + HF_TOKEN}, timeout=30)
            if r.status_code != 200:
                raise RuntimeError(f"HTTP {r.status_code}")
            os.makedirs(os.path.dirname(fp), exist_ok=True)
            with open(fp, "wb") as f:
                f.write(r.content)
            return fp
        try:
            await run_in_threadpool(_dl)
        except Exception as e:
            return JSONResponse({"error": "not_found", "detail": str(e)[:120]}, status_code=404)
    ext = key.rsplit(".", 1)[-1]
    mt = {"webm": "audio/webm", "m4a": "audio/mp4", "mp4": "audio/mp4", "ogg": "audio/ogg", "wav": "audio/wav", "mp3": "audio/mpeg"}.get(ext, "application/octet-stream")
    with open(fp, "rb") as f:
        data = f.read()
    # trả JSON base64 (trang web vốn dùng base64); file nhị phân qua cổng hf.space bị treo khi tải về
    import base64
    return {"ok": True, "mime": mt, "b64": base64.b64encode(data).decode("ascii")}
