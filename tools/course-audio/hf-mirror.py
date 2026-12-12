"""Chép audio khoá học từ Release "course-audio" sang Hugging Face dataset nightruan31/night-course-audio.
Lý do: Hugging Face cho trình duyệt tải cả file (có CORS) -> web tải sẵn MP3 của buổi vào bộ nhớ, bấm loa là phát ngay.
Release vẫn giữ nguyên làm đường dự phòng. Chỉ chép file còn thiếu, xoá bản cũ đã bị thay. Cần secret HF_TOKEN (quyền ghi)."""
import json, os, sys, tempfile, urllib.request
from huggingface_hub import HfApi, CommitOperationAdd, CommitOperationDelete
DS = os.environ.get('HF_DATASET', 'nightruan31/night-course-audio')
REPO = os.environ['GITHUB_REPOSITORY']; GH = os.environ['GH_TOKEN']
def gh(u):
    return json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={'Authorization': 'Bearer ' + GH, 'Accept': 'application/vnd.github+json'}), timeout=60).read())
rel = gh(f'https://api.github.com/repos/{REPO}/releases/tags/course-audio')
assets, page = [], 1
while True:
    a = gh(f'https://api.github.com/repos/{REPO}/releases/{rel["id"]}/assets?per_page=100&page={page}')
    if not a: break
    assets += a; page += 1
want = {x['name']: x for x in assets if x['name'].endswith('.mp3')}
api = HfApi(token=os.environ['HF_TOKEN'])
api.create_repo(DS, repo_type='dataset', exist_ok=True, private=False)
have = set(f for f in api.list_repo_files(DS, repo_type='dataset') if f.endswith('.mp3'))
todo = sorted(set(want) - have); gone = sorted(have - set(want))
print(f'Release: {len(want)} file · Hugging Face: {len(have)} · cần chép {len(todo)} · xoá {len(gone)}')
tmp = tempfile.mkdtemp()
B = 40
for i in range(0, len(todo), B):
    ops = []
    for n in todo[i:i + B]:
        p = os.path.join(tmp, n)
        req = urllib.request.Request(want[n]['url'], headers={'Authorization': 'Bearer ' + GH, 'Accept': 'application/octet-stream'})
        with urllib.request.urlopen(req, timeout=300) as r, open(p, 'wb') as f: f.write(r.read())
        ops.append(CommitOperationAdd(path_in_repo=n, path_or_fileobj=p))
    api.create_commit(DS, repo_type='dataset', operations=ops, commit_message=f'audio khoá học {i + 1}-{i + len(ops)}')
    for o in ops: os.remove(o.path_or_fileobj)
    print('đã chép', i + len(ops), '/', len(todo), flush=True)
if gone:
    api.create_commit(DS, repo_type='dataset', operations=[CommitOperationDelete(path_in_repo=n) for n in gone], commit_message='xoá audio cũ')
print('xong')
