#!/usr/bin/env python3
"""Night Listening (bản viết lại): dựng listening/nv/<id>.html từ đề gốc + file paraphrase.

Giữ nguyên: audio, transcript, đáp án (answer), loc, exp, hình map/plan, toàn bộ engine.
Thay: instruction, notesTemplate, câu hỏi, options, tiêu đề section, tiêu đề trang.
Kiểm tra trước khi ghi: số câu, số chỗ trống, số option, đáp án nằm trong transcript.
Dùng:  python3 tools/build-nv-listening.py listening/nv/data/cam18-test1.json
"""
import json, re, sys, os, html as H

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def load_qdata(src):
    m = re.search(r'const questionsData = (.*?);\n', src)
    return m, json.loads(m.group(1))

def norm(t):
    t = re.sub(r'<[^>]+>', ' ', t)
    t = H.unescape(t).lower().replace('’', "'")
    return re.sub(r'[^a-z0-9\' ]+', ' ', t)

def check(orig, new, transcript, errs):
    if len(orig) != len(new):
        errs.append('Số section khác nhau'); return
    for si, (po, pn) in enumerate(zip(orig, new), 1):
        if len(po) != len(pn):
            errs.append(f'S{si}: số nhóm câu hỏi khác'); continue
        for gi, (go, gn) in enumerate(zip(po, pn), 1):
            tag = f'S{si} nhóm {gi} ({go["type"]})'
            if len(go['questions']) != len(gn['questions']):
                errs.append(f'{tag}: số câu khác'); continue
            blanks = lambda g: json.dumps({k: v for k, v in g.items() if k != 'imageUrl'}, ensure_ascii=False).count('___')
            a, b = blanks(go), blanks(gn)
            if a != b: errs.append(f'{tag}: chỗ trống {b} ≠ gốc {a}')
            for k in ('tableRows', 'tableColumns'):
                if k in go and len(go[k]) != len(gn[k]): errs.append(f'{tag}: số dòng/cột bảng khác')
            if 'options' in go and len(go['options']) != len(gn['options']):
                errs.append(f'{tag}: số option khác')
            for qo, qn in zip(go['questions'], gn['questions']):
                if 'options' in qo and len(qo['options']) != len(qn.get('options', [])):
                    errs.append(f'{tag}: câu "{qn.get("text","")[:40]}" số option khác')
                if qo['answer'] != qn['answer']:
                    errs.append(f'{tag}: ĐÁP ÁN BỊ ĐỔI')
            # dạng điền từ: đáp án phải nghe được trong transcript
            if go['type'] in ('text', 'table', 'flowchart'):
                for q in go['questions']:
                    alts = q['answer'].split('|')
                    if not any(norm(a).strip() and norm(a).strip() in transcript for a in alts):
                        errs.append(f'{tag}: đáp án "{q["answer"]}" không thấy trong transcript (kiểm tra tay)')

def build(spec_path):
    spec = json.load(open(spec_path, encoding='utf-8'))
    src_path = os.path.join(ROOT, spec['source'])
    src = open(src_path, encoding='utf-8').read()
    m, orig = load_qdata(src)
    new = json.loads(json.dumps(orig))
    for po, pspec in zip(new, spec['sections']):
        for g, gs in zip(po, pspec):
            for k, v in gs.items():
                if k not in ('questions', 'type', 'imageUrl'): g[k] = v
            for q, qs in zip(g['questions'], gs.get('questions', [])):
                for k, v in qs.items():
                    if k not in ('answer', 'loc', 'qNum'): q[k] = v
    transcript = norm(' '.join(re.findall(r'id="passage-\d-text"[^>]*>(.*?)</div>', src, re.S)))
    errs = []
    check(orig, new, transcript, errs)
    out = src[:m.start(1)] + json.dumps(new, ensure_ascii=False, separators=(',', ':')) + src[m.end(1):]
    # chuỗi questionsData còn được nhắc lại trong 1 comment -> xoá cho khỏi lộ đề gốc
    def scrub(line):
        if line.lstrip().startswith('//') and '"instruction"' in line:
            a, b = line.find('[['), line.rfind(']]')
            if a != -1 and b > a: return line[:a] + '[...]' + line[b + 2:]
        return line
    out = '\n'.join(scrub(l) for l in out.split('\n'))
    for g in (g for p in orig for g in p):
        for q in g['questions']:
            t = q.get('text') or ''
            if len(t) > 25 and t not in json.dumps(new, ensure_ascii=False) and t in out[m.start():]:
                errs.append('Còn sót câu hỏi gốc trong file: ' + t[:50]); break
    for n, t in spec['sectionTitles'].items():
        out = re.sub(rf'(<h2>SECTION {n}: )[^<]*(</h2>)', lambda mm: mm.group(1) + H.escape(t) + mm.group(2), out)
        out = re.sub(rf'(id="passage-{n}-text" data-title=")[^"]*(")', lambda mm: mm.group(1) + H.escape(t, quote=True) + mm.group(2), out)
    title = H.escape(spec['title'])
    out = re.sub(r'<title>[^<]*</title>', f'<title>{title}</title>', out, count=1)
    out = re.sub(r'(<h1[^>]*>)[^<]*(</h1>)', lambda mm: mm.group(1) + title + mm.group(2), out, count=1)
    src_dir = os.path.dirname(spec['source'])
    out = re.sub(r'const AUDIO_SRC = "([^"/]+)"', lambda mm: f'const AUDIO_SRC = "../{os.path.basename(src_dir)}/{mm.group(1)}"', out)
    out = re.sub(r'test-theme\.js\?v=[^"\']*', 'test-theme.js?v=20261206nv', out)
    dest = os.path.join(ROOT, 'listening', 'nv', os.path.basename(spec_path).replace('.json', '.html'))
    hard = [e for e in errs if 'kiểm tra tay' not in e]
    for e in errs: print('  !', e)
    if hard:
        print('DỪNG — không ghi file:', dest); return False
    open(dest, 'w', encoding='utf-8').write(out)
    print('OK ->', os.path.relpath(dest, ROOT))
    return True

if __name__ == '__main__':
    ok = all([build(p) for p in sys.argv[1:]])
    sys.exit(0 if ok else 1)
