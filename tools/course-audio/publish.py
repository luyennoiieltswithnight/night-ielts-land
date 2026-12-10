"""Gộp kết quả các máy tạo audio: ghi mục lục khoahoc/audio/idx/<khoá>__<buổi>.json (mỗi giọng: file, mã nội dung, vị trí từng câu).
File MP3 do bước sau trong workflow đẩy lên Release course-audio."""
import glob, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = sys.argv[1]
os.makedirs(os.path.join(ROOT, 'khoahoc/audio/idx'), exist_ok=True)
n = 0
for p in sorted(glob.glob(os.path.join(src, '**', '*.json'), recursive=True)):
    x = json.load(open(p))
    ip = os.path.join(ROOT, 'khoahoc/audio/idx', x['lid'].replace('/', '__') + '.json')
    idx = json.load(open(ip)) if os.path.exists(ip) else {}
    idx[x['vid']] = {'f': x['f'], 'h': x['h'], 'k': x['k']}
    json.dump(idx, open(ip, 'w'), separators=(',', ':'))
    n += 1
print('ghi', n, 'mục lục')
