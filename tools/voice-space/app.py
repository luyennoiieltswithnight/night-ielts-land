"""Night IELTS — máy tạo giọng đọc (Kokoro) cho Khu vườn & Nghe – Gõ.

Học sinh thêm từ / mở bài -> trang gửi các câu lên đây -> máy tạo MP3 giọng của em đó ngay (1–3 giây),
giọng Mỹ/Anh còn lại (cùng giới) tạo sau trong lúc rảnh. File được gom đẩy lên kho dataset nightruan31/night-word-audio
(vài chục giây một lần) để học sinh khác / máy khác tải thẳng, không phải tạo lại.

Tên file: <giọng>/<2 ký tự đầu mã>/<mã>.mp3, mã = sha1(câu đã gom khoảng trắng)[:20] — trang web tính y hệt.
"""
import base64, hashlib, itertools, os, queue, re, threading, time

import numpy as np
import lameenc
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

DS = os.environ.get('DS', 'nightruan31/night-word-audio')
TOKEN = os.environ.get('HF_TOKEN', '')
PROJECT = os.environ.get('FB_PROJECT', 'night-ielts-land')
VOICES = {'us-f': ('af_heart', 'en-us'), 'us-m': ('am_michael', 'en-us'), 'gb-f': ('bf_emma', 'en-gb'), 'gb-m': ('bm_george', 'en-gb')}
SR = 24000
PAIR = {'us-f': 'gb-f', 'gb-f': 'us-f', 'us-m': 'gb-m', 'gb-m': 'us-m'}
MAX_LEN, MAX_N, DAY_CAP = 300, 30, 800
THREADS = int(os.environ.get('THREADS', '2'))
WS = re.compile(r'[\s   -     　﻿]+')


def norm(t):
    return WS.sub(' ', str(t or '')).strip()


def key(t):
    return hashlib.sha1(t.encode('utf-8')).hexdigest()[:20]


def fpath(v, k):
    return f'{v}/{k[:2]}/{k}.mp3'


def speakable(t):
    """Làm sạch chữ trước khi đọc (không đổi mã file)."""
    t = re.sub(r'<[^>]+>', ' ', t)
    t = t.replace('*', '')
    t = re.sub(r'\s*[|·•]\s*', ', ', t)
    t = re.sub(r'[()\[\]‿↗↘_]', ' ', t)
    t = re.sub(r'\bsth\b', 'something', t, flags=re.I)
    t = re.sub(r'\bsb\b', 'somebody', t, flags=re.I)
    t = re.sub(r'\bsw\b', 'somewhere', t, flags=re.I)
    t = re.sub(r'(?<=[A-Za-z])\s*/\s*(?=[A-Za-z])', ' or ', t)
    t = re.sub(r'\s*\.\.\.\s*', ' ... ', t)
    return re.sub(r'\s+', ' ', t).strip(' ,')


# ---------------- mô hình ----------------
_K = None
_KL = threading.Lock()


def model():
    global _K
    with _KL:
        if _K is None:
            import onnxruntime as rt
            from kokoro_onnx import Kokoro
            # máy miễn phí chỉ có 2 lõi nhưng thấy cả lõi của máy chủ -> phải đặt số luồng, không thì chạy rất chậm
            so = rt.SessionOptions()
            so.intra_op_num_threads = THREADS
            so.inter_op_num_threads = 1
            so.execution_mode = rt.ExecutionMode.ORT_SEQUENTIAL
            so.graph_optimization_level = rt.GraphOptimizationLevel.ORT_ENABLE_ALL
            sess = rt.InferenceSession(os.environ.get('KOKORO_MODEL', 'kokoro-v1.0.onnx'), sess_options=so, providers=['CPUExecutionProvider'])
            _K = Kokoro.from_session(sess, os.environ.get('KOKORO_VOICES', 'voices-v1.0.bin'))
        return _K


def synth(text, v):
    voice, lang = VOICES[v]
    a, _ = model().create(speakable(text) or text, voice=voice, speed=0.95, lang=lang)
    a = np.concatenate([np.zeros(int(SR * 0.06), np.float32), a.astype(np.float32), np.zeros(int(SR * 0.18), np.float32)])
    enc = lameenc.Encoder()
    enc.set_bit_rate(64); enc.set_in_sample_rate(SR); enc.set_channels(1); enc.set_quality(2)
    return bytes(enc.encode((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes()) + enc.flush())


# ---------------- kho ----------------
HAVE = set()          # file đã có trên dataset
LOCAL = {}            # (v,k) -> bytes, mới tạo (giữ tới khi đã đẩy + thêm một lúc)
PENDING = {}          # path -> bytes, chờ đẩy
JOBS = {}             # (v,k) -> threading.Event
LOCK = threading.Lock()
Q = queue.PriorityQueue()
SEQ = itertools.count()
STATS = {'gen': 0, 'push': 0, 'err': 0, 'ms': 0, 'started': time.time(), 'ready': False}


def api():
    from huggingface_hub import HfApi
    return HfApi(token=TOKEN or None)


def load_have():
    try:
        a = api()
        if TOKEN:
            a.create_repo(DS, repo_type='dataset', exist_ok=True)
        for f in a.list_repo_files(DS, repo_type='dataset'):
            if f.endswith('.mp3'):
                HAVE.add(f)
    except Exception as e:
        print('load_have', repr(e)[:200], flush=True)
    STATS['ready'] = True


def worker():
    while True:
        _, _, v, k, text = Q.get()
        p = fpath(v, k)
        with LOCK:
            done = (v, k) in LOCAL or p in HAVE
        if not done:
            try:
                t0 = time.time()
                b = synth(text, v)
                STATS['ms'] = int((time.time() - t0) * 1000)
                with LOCK:
                    LOCAL[(v, k)] = b
                    PENDING[p] = b
                STATS['gen'] += 1
            except Exception as e:
                STATS['err'] += 1
                print('synth', v, text[:50], repr(e)[:150], flush=True)
        with LOCK:
            j = JOBS.pop((v, k), None)
        if j:
            j[0].set()


def pusher():
    from huggingface_hub import CommitOperationAdd
    while True:
        time.sleep(40)
        if not TOKEN:
            continue
        with LOCK:
            items = list(PENDING.items())[:400]
        if not items:
            continue
        try:
            api().create_commit(DS, repo_type='dataset', commit_message=f'+{len(items)} giọng',
                                operations=[CommitOperationAdd(path_in_repo=p, path_or_fileobj=b) for p, b in items])
            with LOCK:
                for p, _ in items:
                    PENDING.pop(p, None)
                    HAVE.add(p)
                # bộ nhớ: bỏ bớt file cũ đã đẩy xong
                if len(LOCAL) > 6000:
                    for kk in list(LOCAL)[:2000]:
                        if fpath(*kk) not in PENDING:
                            LOCAL.pop(kk, None)
            STATS['push'] += len(items)
        except Exception as e:
            STATS['err'] += 1
            print('push', repr(e)[:200], flush=True)


def enqueue(v, k, text, prio):
    with LOCK:
        if (v, k) in LOCAL or fpath(v, k) in HAVE:
            return None
        j = JOBS.get((v, k))
        if j is None:
            j = JOBS[(v, k)] = [threading.Event(), prio]
            Q.put((prio, next(SEQ), v, k, text))
        elif prio < j[1]:                      # đang chờ ở hàng sau -> chen lên trước
            j[1] = prio
            Q.put((prio, next(SEQ), v, k, text))
        return j[0]


# ---------------- xác thực học sinh (Firebase) ----------------
_TOK = {}
_USE = {}
_req = None


def uid_of(tok):
    global _req
    now = time.time()
    c = _TOK.get(tok)
    if c and c[1] > now:
        return c[0]
    from google.oauth2 import id_token
    import google.auth.transport.requests as greq
    if _req is None:
        import requests, cachecontrol
        _req = greq.Request(session=cachecontrol.CacheControl(requests.Session()))
    info = id_token.verify_firebase_token(tok, _req, audience=PROJECT)
    uid = info.get('user_id') or info.get('sub')
    if len(_TOK) > 5000:
        _TOK.clear()
    _TOK[tok] = (uid, min(now + 1800, float(info.get('exp', now + 600))))
    return uid


def allow(uid, n):
    d = time.strftime('%Y-%m-%d')
    u = _USE.get(uid)
    if not u or u[0] != d:
        u = _USE[uid] = [d, 0]
    if u[1] + n > DAY_CAP:
        return False
    u[1] += n
    return True


# ---------------- web ----------------
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origin_regex=r'https://(nightielts\.id\.vn|www\.nightielts\.id\.vn|luyennoiieltswithnight\.github\.io)|http://(localhost|127\.0\.0\.1)(:\d+)?',
                   allow_methods=['GET', 'POST'], allow_headers=['*'], max_age=86400)


@app.on_event('startup')
def boot():
    threading.Thread(target=load_have, daemon=True).start()
    threading.Thread(target=worker, daemon=True).start()
    threading.Thread(target=pusher, daemon=True).start()
    threading.Thread(target=model, daemon=True).start()   # nạp sẵn mô hình


@app.get('/')
def home():
    return {'ok': True, 'ready': STATS['ready'] and _K is not None, 'have': len(HAVE), 'queue': Q.qsize(), 'pending': len(PENDING),
            'gen': STATS['gen'], 'push': STATS['push'], 'err': STATS['err'], 'ms': STATS['ms'], 'cpu': os.cpu_count(), 'threads': THREADS,
            'up': int(time.time() - STATS['started'])}


@app.get('/f/{v}/{a}/{k}.mp3')
def one(v: str, a: str, k: str):
    b = LOCAL.get((v, k))
    if not b:
        return Response(status_code=404)
    return Response(b, media_type='audio/mpeg', headers={'Cache-Control': 'public, max-age=31536000, immutable'})


@app.post('/tts')
async def tts(req: Request):
    try:
        body = await req.json()
    except Exception:
        return JSONResponse({'error': 'bad json'}, 400)
    v = body.get('v') if body.get('v') in VOICES else 'us-f'
    texts = body.get('t') or []
    if not isinstance(texts, list) or not texts:
        return JSONResponse({'r': []})
    try:
        uid = uid_of(str(body.get('id') or ''))
    except Exception:
        return JSONResponse({'error': 'login'}, 401)
    seen, items = set(), []
    for t in texts[:MAX_N]:
        n = norm(t)
        if not n or len(n) > MAX_LEN or not re.search(r'[A-Za-z]', n) or n in seen:
            continue
        seen.add(n)
        items.append((n, key(n)))
    if not items:
        return JSONResponse({'r': []})
    need = [(n, k) for n, k in items if (v, k) not in LOCAL and fpath(v, k) not in HAVE]
    if need and not allow(uid, len(need)):
        return JSONResponse({'error': 'limit'}, 429)
    waits, prio = [], 0 if body.get('now') else 1   # bấm loa: ưu tiên hơn gửi trước cả bài
    for n, k in items:
        ev = enqueue(v, k, n, prio)
        if ev:
            waits.append(ev)
        enqueue(PAIR[v], k, n, 5)              # giọng cùng giới của giọng kia (Mỹ <-> Anh): tạo lúc rảnh
    t_end = time.time() + 40
    for ev in waits:
        left = t_end - time.time()
        if left <= 0:
            break
        await _wait(ev, left)
    out = []
    for n, k in items:
        b = LOCAL.get((v, k))
        if b:
            out.append({'k': k, 's': 'new', 'b': base64.b64encode(b).decode()})
        elif fpath(v, k) in HAVE:
            out.append({'k': k, 's': 'have'})
        else:
            out.append({'k': k, 's': 'wait'})
    return JSONResponse({'r': out})


async def _wait(ev, timeout):
    import asyncio
    end = time.time() + timeout
    while not ev.is_set() and time.time() < end:
        await asyncio.sleep(0.05)
