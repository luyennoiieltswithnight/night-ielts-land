"""Night IELTS — máy nghe giọng chạy CPU (không GPU), thử nghiệm 20/12/2026.
POST /asr (audio, model, prompt, token) -> JSON giống Groq verbose_json (text, segments, words).
Chỉ nhận 1 bài một lúc: đang bận thì trả 503 {"error":"busy"} ngay để máy chủ AI chuyển chỗ khác (học sinh không phải chờ)."""
import os, time, threading, tempfile, datetime
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool
from faster_whisper import WhisperModel

FB_PROJECT = os.environ.get("FB_PROJECT", "night-ielts-land")
THREADS = int(os.environ.get("THREADS", str(os.cpu_count() or 2)))
MODELS = {"large-v3-turbo": None, "large-v3": None}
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
    threading.Thread(target=lambda: model(os.environ.get("WARM", "large-v3")), daemon=True).start()


@app.get("/")
def root():
    if _state["day"] != _today():
        _state.update(day=_today(), n=0, sec_audio=0.0, sec_cpu=0.0, busy_rejects=0)
    return {"ok": True, "ready": MODELS["large-v3-turbo"] is not None, "busy": _state["busy"], "threads": THREADS,
            "day": _state["day"], "n": _state["n"], "audio_min": round(_state["sec_audio"] / 60, 1),
            "cpu_min": round(_state["sec_cpu"] / 60, 1), "busy_rejects": _state["busy_rejects"], "last": _state["last"]}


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
