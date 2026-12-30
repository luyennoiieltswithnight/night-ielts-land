"""Night IELTS — máy nghe giọng chạy CPU (không GPU), thử nghiệm 20/12/2026.
POST /asr (audio, model, prompt, token) -> JSON giống Groq verbose_json (text, segments, words).
26/12: POST /viet (audio, token) -> {text, tieng:'vi'}: nghe TIẾNG VIỆT bằng PhoWhisper-large. Gọi máy GPU night-gpu-viet trước,
GPU bận / hết phút thì tự nghe bằng CPU của máy này. Web dùng ở Nghe chính mình và Kho chuyện.
/asr: Chỉ nhận 1 bài một lúc: đang bận thì trả 503 {"error":"busy"} ngay để máy chủ AI chuyển chỗ khác (học sinh không phải chờ)."""
import os, re, time, threading, tempfile, datetime, json, wave
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool
from faster_whisper import WhisperModel

FB_PROJECT = os.environ.get("FB_PROJECT", "night-ielts-land")
THREADS = int(os.environ.get("THREADS", str(os.cpu_count() or 2)))
VIET = os.environ.get("VIET", "qbsmlabs/PhoWhisper-large")
MODELS = {"large-v3-turbo": None, "large-v3": None, VIET: None}
_lock = threading.Lock()
_state = {"busy": False, "day": "", "n": 0, "sec_audio": 0.0, "sec_cpu": 0.0, "busy_rejects": 0, "last": None}
_fb_cache = {}

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["https://nightielts.id.vn", "https://luyennoiieltswithnight.github.io"], allow_methods=["*"], allow_headers=["*"])


def model(name):
    name = name if name in MODELS else "large-v3-turbo"
    if MODELS[name] is None:
        MODELS[name] = WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=THREADS)
    return MODELS[name]


BENCH_KEY = os.environ.get("BENCH_KEY", "")


def fb_uid(tok):
    """Kiểm tra đăng nhập Firebase (giống máy night-pron). BENCH_KEY: khoá riêng để GitHub Actions đo tốc độ."""
    if not tok:
        return None
    if BENCH_KEY and tok == BENCH_KEY:
        return "bench"
    hit = _fb_cache.get(tok)
    if hit and hit[1] > time.time():
        return hit[0]
    try:
        from google.oauth2 import id_token
        from google.auth.transport import requests as gr
        info = id_token.verify_firebase_token(tok, gr.Request(), audience=FB_PROJECT, clock_skew_in_seconds=60)
        uid = info.get("user_id") or info.get("sub")
        _fb_cache[tok] = (uid, min(float(info.get("exp", 0)), time.time() + 3000))
        if len(_fb_cache) > 2000:
            _fb_cache.clear()
        return uid
    except Exception:
        return None


def _today():
    return (datetime.datetime.utcnow() + datetime.timedelta(hours=7)).strftime("%Y-%m-%d")


@app.on_event("startup")
def warm():
    # nạp sẵn model chính để bài đầu tiên không bị chậm
    threading.Thread(target=lambda: model(os.environ.get("WARM", VIET)), daemon=True).start()


@app.get("/")
def root():
    if _state["day"] != _today():
        _state.update(day=_today(), n=0, sec_audio=0.0, sec_cpu=0.0, busy_rejects=0)
    return {"ok": True, "ready": MODELS["large-v3-turbo"] is not None, "busy": _state["busy"], "threads": THREADS,
            "day": _state["day"], "n": _state["n"], "audio_min": round(_state["sec_audio"] / 60, 1),
            "viet": {k: _v[k] for k in ("day", "gpu", "cpu", "sec", "loi")}, "gpu_con": _q["con"], "viet_san": MODELS[VIET] is not None, "cpu_min": round(_state["sec_cpu"] / 60, 1), "busy_rejects": _state["busy_rejects"], "last": _state["last"]}


@app.post("/asr")
async def asr(audio: UploadFile = File(...), model_name: str = Form("large-v3-turbo", alias="model"),
              prompt: str = Form(""), token: str = Form(""), wait: str = Form("")):
    if not await run_in_threadpool(fb_uid, token):
        return JSONResponse({"error": "login"}, status_code=401)
    raw = await audio.read()
    if len(raw) > 12_000_000:
        return JSONResponse({"error": "too_big"}, status_code=413)
    ext = os.path.splitext(audio.filename or "a.webm")[1] or ".webm"
    return await run_in_threadpool(_run, raw, ext, model_name, prompt, bool(wait))


# ---------- 26/12: tiếng Việt ----------
HF_TOKEN = os.environ.get("HF_TOKEN", "")
GPU_VIET = os.environ.get("GPU_VIET", "nightruan31/night-gpu-viet")
GPU_DAY = int(os.environ.get("GPU_VIET_SEC", "420"))   # tối đa 7 phút GPU / ngày cho tiếng Việt, chừa phần lớn cho chấm Speaking
_v = {"c": None, "day": "", "gpu": 0, "cpu": 0, "sec": 0.0, "off": 0.0, "loi": "", "u": {}}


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


def _gpu_viet(wav16):
    from gradio_client import Client, handle_file
    if _v["day"] != _today():
        _v.update(day=_today(), gpu=0, cpu=0, sec=0.0, u={})
    if not HF_TOKEN or time.time() < _v["off"] or _v["sec"] > GPU_DAY:
        return None
    con = gpu_con()
    if con is None or con < 180:
        return None
    try:
        if _v["c"] is None:
            _v["c"] = Client(GPU_VIET, hf_token=HF_TOKEN, verbose=False)
        r = json.loads(_v["c"].submit(handle_file(wav16), api_name="/viet").result(timeout=40))
        _v["gpu"] += 1; _v["sec"] += r.get("nap", 0) + r.get("nghe", 0)
        return r
    except Exception as e:
        _v["loi"] = str(e)[:200]; _v["c"] = None
        _v["off"] = time.time() + (3600 if re.search(r"quota|exceeded", str(e), re.I) else 60)
        return None


@app.post("/viet")
async def viet(audio: UploadFile = File(...), token: str = Form(""), may: str = Form("")):
    uid = await run_in_threadpool(fb_uid, token)
    if not uid:
        return JSONResponse({"error": "login"}, status_code=401)
    if uid != "bench" and _v["day"] == _today() and _v["u"].get(uid, 0) >= 80:
        return JSONResponse({"error": "qua_nhieu"}, status_code=429)
    raw = await audio.read()
    if len(raw) > 12_000_000:
        return JSONResponse({"error": "too_big"}, status_code=413)
    return await run_in_threadpool(_viet, raw, os.path.splitext(audio.filename or "a.webm")[1] or ".webm", uid, may)


def _viet(raw, ext, uid, may):
    import numpy as np
    from faster_whisper.audio import decode_audio
    t0 = time.time(); ps = []
    try:
        f = tempfile.NamedTemporaryFile(suffix=ext, delete=False); f.write(raw); f.close(); ps.append(f.name)
        wav = decode_audio(f.name, sampling_rate=16000)[:16000 * 200]
        if len(wav) < 8000:
            return JSONResponse({"error": "too_short"}, status_code=400)
        dinh = float(np.abs(wav).max())   # nói nhỏ thì kéo to lên cho máy dễ nghe
        if 0.002 < dinh < 0.5:
            wav = wav * min(12.0, 0.7 / dinh)
        w16 = tempfile.NamedTemporaryFile(suffix=".wav", delete=False); w16.close(); ps.append(w16.name)
        with wave.open(w16.name, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000); w.writeframes((np.clip(wav, -1, 1) * 32767).astype(np.int16).tobytes())
        r = None if may == "cpu" else _gpu_viet(w16.name)
        _v["u"][uid] = _v["u"].get(uid, 0) + 1
        if r:
            return {"text": r["text"], "tieng": "vi", "may": "gpu", "nap": r.get("nap"), "nghe": r.get("nghe"), "ms": int((time.time() - t0) * 1000)}
        if dinh < 0.001:   # web gửi 1 giây im lặng chỉ để đánh thức máy GPU: không bắt CPU nghe, kẻo câu thật phải chờ
            return {"text": "", "tieng": "vi", "may": "", "ms": int((time.time() - t0) * 1000)}
        if may != "cpu" and len(wav) > 16000 * 60:   # CPU nghe câu dài quá lâu, để web dùng máy kia
            return JSONResponse({"error": "gpu_off"}, status_code=503)
        if not _lock.acquire(timeout=8):
            return JSONResponse({"error": "busy"}, status_code=503)
        try:
            segs, _ = model(VIET).transcribe(wav, language="vi", beam_size=1, temperature=0.0, condition_on_previous_text=False, without_timestamps=len(wav) < 16000 * 29)
            text = " ".join(s.text.strip() for s in segs); _v["cpu"] += 1
        finally:
            _lock.release()
        return {"text": text, "tieng": "vi", "may": "cpu", "ms": int((time.time() - t0) * 1000)}
    except Exception as e:
        return JSONResponse({"error": "asr", "detail": str(e)[:200]}, status_code=500)
    finally:
        for p in ps:
            try: os.unlink(p)
            except Exception: pass


def _run(raw, ext, model_name, prompt, wait):
    # wait=True: chờ tới lượt (chỉ dùng khi đo thử); bình thường bận là trả về ngay để máy chủ chuyển chỗ khác
    if not _lock.acquire(blocking=wait):
        _state["busy_rejects"] += 1
        return JSONResponse({"error": "busy"}, status_code=503)
    path = None
    try:
        _state["busy"] = True
        f = tempfile.NamedTemporaryFile(suffix=ext, delete=False)
        f.write(raw); f.close(); path = f.name
        t0 = time.time()
        m = model(model_name)
        segs, info = m.transcribe(path, language="en", task="transcribe", beam_size=1, word_timestamps=True,
                                  initial_prompt=(prompt[:400] if prompt else None), condition_on_previous_text=False,
                                  vad_filter=False, temperature=0.0)
        segments, words, text = [], [], []
        for i, s in enumerate(segs):
            segments.append({"id": i, "start": round(s.start, 2), "end": round(s.end, 2), "text": s.text,
                             "avg_logprob": s.avg_logprob, "no_speech_prob": s.no_speech_prob,
                             "compression_ratio": s.compression_ratio})
            text.append(s.text)
            for w in (s.words or []):
                words.append({"word": w.word.strip(), "start": round(w.start, 2), "end": round(w.end, 2)})
        dt = time.time() - t0
        if _state["day"] != _today():
            _state.update(day=_today(), n=0, sec_audio=0.0, sec_cpu=0.0, busy_rejects=0)
        _state["n"] += 1; _state["sec_audio"] += info.duration; _state["sec_cpu"] += dt
        _state["last"] = {"audio_s": round(info.duration, 1), "took_s": round(dt, 1), "model": model_name}
        return {"text": "".join(text).strip(), "language": "en", "duration": info.duration, "segments": segments,
                "words": words, "x_ms": int(dt * 1000), "x_model": model_name, "x_engine": "cpu-faster-whisper"}
    except Exception as e:
        return JSONResponse({"error": "asr", "detail": str(e)[:200]}, status_code=500)
    finally:
        _state["busy"] = False
        _lock.release()
        if path:
            try: os.unlink(path)
            except Exception: pass
