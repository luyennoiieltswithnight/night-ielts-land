"""Tạo sẵn audio khoá học (Kokoro) cho 1 giọng + 1 phần (shard) các buổi.
Mỗi buổi -> 1 file MP3 ghép nối tiếp tất cả câu (cách nhau 0,6 giây) + mục lục vị trí từng câu.
Buổi nào nội dung không đổi (khớp mã h trong khoahoc/audio/idx) thì bỏ qua.
Dùng: python3 tools/course-audio/gen.py <giọng us-f|us-m|gb-f|gb-m> <shard> <số shard> <thư mục ra>"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VOICES = {'us-f': ('af_heart', 'en-us'), 'us-m': ('am_michael', 'en-us'), 'gb-f': ('bf_emma', 'en-gb'), 'gb-m': ('bm_george', 'en-gb')}
SR, GAP = 24000, 0.6

def norm(t):   # giống key.js
    t = re.sub(r'<[^>]+>', ' ', t); t = re.sub(r'\*+', '', t); t = re.sub(r'\s*[|·•]\s*', ', ', t)
    t = re.sub(r'[()‿↗↘_]', ' ', t); t = re.sub(r'\s+', ' ', t).strip()
    t = t.lower().replace('’', "'").replace('‘', "'").replace('`', "'")
    return re.sub(r'\s+', ' ', re.sub(r"[^a-z0-9' ]+", ' ', t)).strip()

def main(vid, shard, nsh, out):
    lessons = json.load(open(os.path.join(ROOT, 'khoahoc/audio/lessons.json'), encoding='utf-8'))
    ids = sorted(lessons)
    todo = []
    for i, lid in enumerate(ids):
        if i % nsh != shard: continue
        ip = os.path.join(ROOT, 'khoahoc/audio/idx', lid.replace('/', '__') + '.json')
        old = json.load(open(ip)) if os.path.exists(ip) else {}
        if old.get(vid, {}).get('h') == lessons[lid]['h']: continue
        todo.append(lid)
    print(vid, 'shard', shard, 'cần tạo', len(todo), 'buổi', flush=True)
    if not todo: return
    from kokoro_onnx import Kokoro
    K = Kokoro(os.environ.get('KOKORO_MODEL', 'kokoro-v1.0.onnx'), os.environ.get('KOKORO_VOICES', 'voices-v1.0.bin'))
    voice, lang = VOICES[vid]
    os.makedirs(out, exist_ok=True)
    gap = np.zeros(int(SR * GAP), dtype=np.float32)
    for lid in todo:
        L = lessons[lid]; chunks = [np.zeros(int(SR * 0.2), dtype=np.float32)]; t = 0.2; k = {}
        for text in L['t']:
            key = norm(text)
            if not key or key in k: continue
            try:
                a, _ = K.create(text, voice=voice, speed=0.95, lang=lang)
            except Exception as e:
                print('  lỗi câu:', text[:60], repr(e)[:80]); continue
            a = a.astype(np.float32); d = len(a) / SR
            k[key] = [round(t, 3), round(d, 3)]
            chunks += [a, gap]; t += d + GAP
        base = lid.replace('/', '__') + '.' + vid + '.' + L['h'][:8]
        sf.write(os.path.join(out, base + '.wav'), np.concatenate(chunks), SR)
        # CBR để tua chính xác tới từng câu
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(out, base + '.wav'), '-ac', '1', '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '48k', os.path.join(out, base + '.mp3')], check=True)
        os.remove(os.path.join(out, base + '.wav'))
        json.dump({'lid': lid, 'vid': vid, 'h': L['h'], 'f': base + '.mp3', 'k': k}, open(os.path.join(out, base + '.json'), 'w'))
        print('  xong', lid, f'{t/60:.1f} phút', flush=True)

if __name__ == '__main__':
    main(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
