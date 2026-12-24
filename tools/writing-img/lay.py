"""Tách ảnh đề Writing Task 1 (giáo viên thay trong "Sửa đề") thành file tĩnh ở /writing-img/.
Vì sao: ảnh nằm dạng base64 trong Firestore (writingRealEdits, ~4,7 MB). Trước 24/12 ai mở trang Writing cũng phải tải hết 4,7 MB đó.
Giờ trang chỉ đọc câu đề + mốc sửa, còn ảnh lấy từ file tĩnh, thẻ nào hiện ra màn hình thì mới tải ảnh của thẻ đó.
Không sửa gì trong Firestore. Đề vừa sửa mà script chưa chạy lại thì trang tự đọc ảnh từ Firestore như cũ (so mốc `at`).
Không xoá file cũ: bài đã nộp có thể còn trỏ tới."""
import base64, hashlib, json, os, re, urllib.request
API = 'https://firestore.googleapis.com/v1/projects/night-ielts-land/databases/(default)/documents/writingRealEdits?pageSize=100'
THU = 'writing-img'
DUOI = {'jpeg': 'jpg', 'jpg': 'jpg', 'png': 'png', 'webp': 'webp', 'gif': 'gif', 'svg+xml': 'svg'}

def gia(v):
    if not v: return None
    k = next(iter(v)); return int(v[k]) if k == 'integerValue' else v[k]

docs, trang = [], ''
while True:
    with urllib.request.urlopen(API + ('&pageToken=' + trang if trang else ''), timeout=120) as r: j = json.load(r)
    docs += j.get('documents', []); trang = j.get('nextPageToken', '')
    if not trang: break
os.makedirs(THU, exist_ok=True)
muc, moi = {}, 0
for d in docs:
    ma = d['name'].rsplit('/', 1)[1]; f = d.get('fields', {}); at = gia(f.get('at')); anh = gia(f.get('img')) or ''; ten = ''
    if not re.fullmatch(r'[\w-]{1,80}', ma): continue
    m = re.match(r'data:image/([\w+]+);base64,', anh)
    if m and m.group(1) in DUOI:
        b = base64.b64decode(anh[m.end():]); ten = '%s-%s.%s' % (ma, hashlib.sha1(b).hexdigest()[:8], DUOI[m.group(1)]); p = os.path.join(THU, ten)
        if not os.path.exists(p):
            with open(p, 'wb') as o: o.write(b)
            moi += 1
    elif '/' + THU + '/' in anh: ten = anh.rsplit('/', 1)[1].split('?')[0]
    elif anh: continue   # kiểu ảnh lạ: để trang đọc thẳng Firestore
    muc[ma] = {'at': at, 'f': ten}
with open(os.path.join(THU, 'index.json'), 'w') as o: json.dump(muc, o, separators=(',', ':'), sort_keys=True)
print(len(docs), 'đề đã sửa,', sum(1 for x in muc.values() if x['f']), 'đề có ảnh,', moi, 'ảnh mới')
