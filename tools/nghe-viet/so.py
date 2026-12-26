"""26/12: so các máy nghe tiếng Việt trên giọng miền Trung (bộ LSVSC, CC-BY-4.0). Chỉ in con số + vài câu lệch."""
import os, io, re, time, random, unicodedata, collections
import soundfile as sf, numpy as np, pyarrow.parquet as pq
from huggingface_hub import HfApi, hf_hub_download, snapshot_download
api = HfApi()
N = int(os.environ.get('N', '60'))
fs = sorted(f for f in api.list_repo_files('doof-ferb/LSVSC', repo_type='dataset') if f.startswith('data/test-'))
print(fs, flush=True)
rows, dem = [], collections.Counter()
for f in fs:
    t = pq.read_table(hf_hub_download('doof-ferb/LSVSC', f, repo_type='dataset')).to_pylist()
    for r in t:
        dem[r['dialect']] += 1
        if 'central' in str(r['dialect']): rows.append(r)
print(dem, flush=True)
random.seed(7); random.shuffle(rows)
D = []
for r in rows:
    x, hz = sf.read(io.BytesIO(r['audio']['bytes']), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    if hz != 16000: x = np.interp(np.arange(0, len(x) / hz, 1 / 16000), np.arange(len(x)) / hz, x).astype('float32')
    s = len(x) / 16000
    if s < 3.5 or s > 25 or re.search(r'\d', r['transcription']): continue
    D.append((x, r['transcription'], r['dialect'], s))
    if len(D) >= N: break
print('câu:', len(D), 'giây:', round(sum(d[3] for d in D)), collections.Counter(d[2] for d in D), flush=True)

CU = {'oà': 'òa', 'oá': 'óa', 'oả': 'ỏa', 'oã': 'õa', 'oạ': 'ọa', 'oè': 'òe', 'oé': 'óe', 'oẻ': 'ỏe', 'oẽ': 'õe', 'oẹ': 'ọe', 'uỳ': 'ùy', 'uý': 'úy', 'uỷ': 'ủy', 'uỹ': 'ũy', 'uỵ': 'ụy'}
def ch(t):
    t = unicodedata.normalize('NFC', t).lower()
    for a, b in CU.items(): t = re.sub(a + r'(?![a-zà-ỹ])', b, t)
    return re.sub(r'[^\w\s]', ' ', t).split()
def kd(w): return ''.join(c for c in unicodedata.normalize('NFD', w.replace('đ', 'd')) if not unicodedata.combining(c))
def ed(a, b):
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        c = [i]
        for j, y in enumerate(b, 1): c.append(min(p[j] + 1, c[-1] + 1, p[j - 1] + (x != y)))
        p = c
    return p[-1]
KQ = {}
def thu(ten, f):
    t0 = time.time(); e = e2 = n = 0; H = []
    for q, (x, g, d, s) in enumerate(D):
        if q % 5 == 0: print(ten, q, round(time.time() - t0), 'giây', flush=True)
        try: h = f(x)
        except Exception as z: h = ''; print('lỗi', ten, str(z)[:200], flush=True)
        a, b = ch(g), ch(h); e += ed(a, b); e2 += ed([kd(w) for w in a], [kd(w) for w in b]); n += len(a); H.append(h)
    KQ[ten] = H
    print(f'### {ten}: sai chữ {100*e/n:.1f}% | bỏ qua dấu {100*e2/n:.1f}% | {(time.time()-t0)/sum(d[3] for d in D):.2f} giây máy / giây tiếng', flush=True)

def fw(path, **k):
    from faster_whisper import WhisperModel
    m = WhisperModel(path, device='cpu', compute_type='int8', cpu_threads=4)
    return lambda x: ' '.join(s.text for s in m.transcribe(x, language='vi', beam_size=k.get('beam', 1), temperature=0.0, condition_on_previous_text=False, initial_prompt=k.get('goi'))[0])
MAY = os.environ.get('MAY', 'large-v3,pho-medium,pho-large,parakeet').split(',')
def tim_pho(co):
    for q in ('PhoWhisper-%s ct2' % co, 'PhoWhisper-%s' % co, 'PhoWhisper ct2'):
        for m in api.list_models(search=q, limit=40):
            try: L = api.list_repo_files(m.id)
            except Exception: continue
            for f in L:
                if f.endswith('model.bin') and 'pytorch' not in f and co in (m.id + '/' + f).lower(): return m.id, os.path.dirname(f)
    print('không có bản ct2', co, [m.id for m in api.list_models(search='PhoWhisper-' + co, limit=30)], flush=True)
    return None, None
for k in MAY:
    try:
        if k.startswith('web'):   # máy đang chạy cho web (đi đúng đường học viên đi)
            import requests
            MS = []
            def goi(x, cpu=k.endswith('cpu')):
                b = io.BytesIO(); sf.write(b, x, 16000, format='WAV'); t = time.time()
                j = requests.post('https://nightruan31-night-asr-cpu.hf.space/viet', files={'audio': ('a.wav', b.getvalue(), 'audio/wav')}, data={'token': os.environ['HF_TOKEN'], 'may': 'cpu' if cpu else ''}, timeout=150).json()
                MS.append((j.get('may'), round(time.time() - t, 1), j.get('nap'), j.get('nghe')))
                if 'text' not in j: raise Exception(str(j))
                return j['text']
            cu = D[:]
            if k.endswith('cpu'): D[:] = D[:4]
            thu('Máy của web (%s)' % ('CPU' if k.endswith('cpu') else 'GPU'), goi); D[:] = cu; print('  (máy, giây chờ, nạp, nghe):', MS, flush=True)
        elif k == 'large-v3':
            thu('Whisper large-v3 (đang dùng)', fw('large-v3'))
        elif k.startswith('pho-'):
            co = k[4:]; rid, d = tim_pho(co); print(k, rid, d, flush=True)
            if not rid: continue
            p = snapshot_download(rid, allow_patterns=[(d + '/' if d else '') + '*']); print(sorted(os.listdir(os.path.join(p, d))), getattr(api.model_info(rid), 'card_data', None), flush=True)
            thu('PhoWhisper ' + co, fw(os.path.join(p, d)))
        elif k == 'parakeet':
            import onnx_asr
            p = snapshot_download('OpenVoiceOS-Model-Exports/nvidia-parakeet-ctc-0.6b-vietnamese-onnx'); print(sorted(os.listdir(p)), flush=True)
            m = onnx_asr.load_model('nemo-conformer-ctc', p, quantization='int8' if any('int8' in f for f in os.listdir(p)) else None)
            thu('NVIDIA parakeet tiếng Việt', lambda x: m.recognize(x, sample_rate=16000))
    except Exception as z: print('HỎNG', k, repr(z)[:400], flush=True)
for i in range(min(30, len(D))):
    print('\n--', D[i][2], '|', D[i][1])
    for t, H in KQ.items(): print('   ', t[:18].ljust(18), '|', H[i] if i < len(H) else '')
