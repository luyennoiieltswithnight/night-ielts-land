"""Tự động: đề nào đã có audio Night trên Hugging Face (khớp đúng kịch bản hiện tại)
thì gắn audio + transcript mới vào listening/nv/<tên>.html. Chạy bởi GitHub Actions mỗi giờ."""
import hashlib, json, os, subprocess, sys, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DS = 'nightruan31/night-listening-audio'
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'night-ielts'}), timeout=60).read()
files = [x['path'] for x in json.loads(get(f'https://huggingface.co/api/datasets/{DS}/tree/main'))]
changed = []
for f in sorted(files):
    if not f.endswith('.json'): continue
    name = f[:-5]
    sp = os.path.join(ROOT, 'listening/nv/scripts', name + '.txt')
    dp = os.path.join(ROOT, 'listening/nv/data', name + '.json')
    if not (os.path.exists(sp) and os.path.exists(dp) and name + '.mp3' in files): continue
    info = json.loads(get(f'https://huggingface.co/datasets/{DS}/resolve/main/{f}'))
    h = hashlib.sha1(open(sp, encoding='utf-8').read().encode()).hexdigest()[:12]
    if info.get('hash') != h:
        print('bỏ qua (kịch bản đã đổi, chờ audio mới):', name); continue
    spec = json.load(open(dp, encoding='utf-8'))
    audio = {'src': f'https://huggingface.co/datasets/{DS}/resolve/main/{name}.mp3?v={h}', 'marks': info['marks']}
    if spec.get('script') == f'listening/nv/scripts/{name}.txt' and spec.get('audio') == audio: continue
    spec['script'] = f'listening/nv/scripts/{name}.txt'; spec['audio'] = audio
    json.dump(spec, open(dp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools/build-nv-listening.py'), dp])
    if r.returncode: print('LỖI build', name); sys.exit(1)
    changed.append(name)
print('Đã gắn audio:', ', '.join(changed) or '(không có gì mới)')
