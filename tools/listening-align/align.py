"""Dò mốc thời gian từng từ của transcript đề Listening (bộ Orange inspired / VOL) bằng Whisper.
Đếm từ ĐÚNG như luyengo/dictation.js -> sentences() để file testN-align.json khớp chỉ số từ.
Dùng: python align.py listening/cam13/test1.html   (cần listening/cam13/test1-audio.mp3)
"""
import sys, re, json, html, difflib, os

PFX = re.compile(r"^([A-Z][A-Z .'’-]{1,30}):\s*")
PFX2 = re.compile(r"^([A-Z][A-Za-z.'’-]*(?: [A-Za-z.'’-]+){0,2}):\s+")
def norm(t): return re.sub(r'[^a-z0-9]', '', t.lower())

def section_tokens(page, n):
    """Danh sách token (theo thứ tự chỉ số) của Section n, mỗi token = (từ chuẩn hoá, là tên người nói?)"""
    m = re.search(r'id="passage-%d-text"[^>]*>(.*?)</div>\s*(?:<div[^>]*id="passage-%d-text"|<div class="(?:passage|question)|</div>)' % (n, n + 1), page, re.S)
    if not m:
        i = page.find('id="passage-%d-text"' % n)
        if i < 0: return None
        j = page.find('id="passage-%d-text"' % (n + 1), i)
        block = page[i: j if j > 0 else len(page)]
    else:
        block = m.group(1)
    out = []
    for p in re.findall(r'<p[^>]*>(.*?)</p>', block, re.S):
        raw = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', p))).strip()
        m1 = PFX.match(raw)
        if m1:
            raw = raw[m1.end():]
        else:
            m2 = PFX2.match(raw)
            if m2:
                for w in m2.group(1).split(' '):
                    if norm(w): out.append((norm(w), True))
                raw = raw[m2.end():]
        for w in raw.split(' '):
            if norm(w): out.append((norm(w), False))
    return out

NUM = {'0':'zero','1':'one','2':'two','3':'three','4':'four','5':'five','6':'six','7':'seven','8':'eight','9':'nine','10':'ten'}

def main(page_path):
    page = open(page_path, encoding='utf-8').read()
    audio = re.sub(r'\.html$', '-audio.mp3', page_path)
    secs = {n: section_tokens(page, n) for n in (1, 2, 3, 4)}
    secs = {n: t for n, t in secs.items() if t}
    from faster_whisper import WhisperModel
    model = WhisperModel(os.environ.get('WMODEL', 'small.en'), device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 4)
    segs, _ = model.transcribe(audio, language='en', word_timestamps=True, beam_size=1, vad_filter=False, condition_on_previous_text=False)
    W = []
    dump = os.environ.get('DUMP', '') and os.environ['DUMP'] in page_path
    for s in segs:
        if dump: print('SEG %7.2f %s' % (s.start, s.text.strip()), flush=True)
        for w in (s.words or []):
            k = norm(w.word)
            if k: W.append((NUM.get(k, k), w.start))
    A, owner = [], []
    for n in sorted(secs):
        for i, (k, spk) in enumerate(secs[n]):
            A.append(NUM.get(k, k) if not spk else '\x00' + k); owner.append((n, i))
    sm = difflib.SequenceMatcher(None, A, [w for w, _ in W], autojunk=False)
    T = [None] * len(A)
    for a, b, size in sm.get_matching_blocks():
        for d in range(size): T[a + d] = W[b + d][1]
    # điền chỗ trống bằng nội suy theo vị trí giữa 2 mốc đã khớp
    known = [i for i, t in enumerate(T) if t is not None]
    for i in range(len(T)):
        if T[i] is not None: continue
        lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
        if lo is None and hi is None: T[i] = 0.0
        elif lo is None: T[i] = max(0.0, T[hi] - 0.35 * (hi - i))
        elif hi is None: T[i] = T[lo] + 0.35 * (i - lo)
        else: T[i] = T[lo] + (T[hi] - T[lo]) * (i - lo) / (hi - lo)
    out = {'v': 2, 's': {}, 'cov': {}}
    for n in sorted(secs):
        idx = [j for j, (s, _) in enumerate(owner) if s == n]
        arr, last = [], 0.0
        for j in idx:
            t = max(T[j], last); arr.append(round(t, 2)); last = t
        spoken = [j for j in idx if not A[j].startswith('\x00')]
        out['s'][str(n)] = arr
        KS = set(known); out['cov'][str(n)] = round(sum(1 for j in spoken if j in KS) / max(1, len(spoken)), 2)
    dst = re.sub(r'\.html$', '-align.json', page_path)
    json.dump(out, open(dst, 'w'), separators=(',', ':'))
    print(dst, out['cov'], {k: len(v) for k, v in out['s'].items()})

if __name__ == '__main__':
    for p in sys.argv[1:]: main(p)
