#!/usr/bin/env python3
"""Dựng trang làm bài Luyện Reading theo đúng giao diện đề Reading hiện có của site.

Mỗi đề (3 passage Night IELTS Inspired trong luyen-doc/data) -> luyen-doc/de/<id đề>.html,
lấy khung từ reading/cam10/test1.html (chế độ Luyện tập / Thi thật 60 phút, kéo-thả heading,
tô sáng, ghi chú, dịch, sổ từ, chấm + band, xem vị trí trong bài...). Chỉ thay tiêu đề,
3 bài đọc và questionsData; thêm một đoạn script phân quyền (Passage 1 miễn phí).

Chạy lại sau mỗi lần sửa data:  python3 tools/build-luyen-doc-tests.py
"""
import html, json, os, re, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TPL = os.path.join(ROOT, 'reading/cam10/test1.html')
DATA = os.path.join(ROOT, 'luyen-doc/data')
OUT = os.path.join(ROOT, 'luyen-doc/de')
ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii']
esc = lambda s: html.escape(str(s or ''), quote=False)


def book_label(d):
    return ('Real Test ' if d['set'] == 'real' else 'Bộ ') + str(d['book'])


def blankify(s, order):
    """Thay {n} bằng _____ ; ghi lại thứ tự xuất hiện của các câu."""
    def rep(m):
        order.append(int(m.group(1)))
        return '_____'
    return re.sub(r'\{(\d+)\}', rep, s)


def by_n(qs):
    m = {}
    for q in qs:
        m[q['n']] = q
    return m


def build_passage(d, pidx, qloc, heading_gaps):
    """qloc: list of (qnum, ev). Trả về HTML các đoạn có span loc-N."""
    paras = d['paras']
    plain = [p['t'] for p in paras]
    spans = [[] for _ in paras]  # (start, end, id)
    locid = {}
    for qn, ev in qloc:
        if not ev:
            continue
        hit = None
        for i, t in enumerate(plain):
            k = t.find(ev)
            if k >= 0:
                hit = (i, k, k + len(ev)); break
        if not hit:
            continue
        i, a, b = hit
        same = [s for s in spans[i] if s[0] == a and s[1] == b]
        if same:
            locid[qn] = same[0][2]; continue
        bad = [s for s in spans[i] if (s[0] < a < s[1] < b) or (a < s[0] < b < s[1])]
        if bad:  # chồng lấn một phần: dùng chung vùng đã có
            locid[qn] = bad[0][2]; continue
        sid = 'loc-%d' % qn
        spans[i].append((a, b, sid)); locid[qn] = sid
    out = []
    for i, p in enumerate(paras):
        t = p['t']
        ev = []  # events
        for a, b, sid in spans[i]:
            ev.append((a, 1, -b, '<span id="%s">' % sid))
            ev.append((b, 0, a, '</span>'))
        ev.sort(key=lambda x: (x[0], x[1], x[2]))
        s, pos = '', 0
        for at, kind, _, tag in ev:
            s += esc(t[pos:at]) + tag; pos = at
        s += esc(t[pos:])
        pre = ''
        lab = p.get('l') or ''
        if lab and lab in heading_gaps:
            qn, gid = heading_gaps[lab]
            pre += '<span class="heading-gap" data-qnum="%d" data-group="%s"></span> ' % (qn, gid)
        if lab:
            pre += '<b class="para-letter">%s</b> ' % esc(lab)
        out.append('<p>' + pre + s + '</p>')
    title = esc(d['title'])
    return locid, ('<div id="passage-%d-text" class="content-wrapper%s" data-title="%s">\n'
            '<p style="color: #666; font-size: 14px;">READING PASSAGE %d · Night IELTS Inspired</p>\n<h2>%s</h2>\n%s\n</div>'
            % (pidx, ' active' if pidx == 1 else '', html.escape(d['title'], quote=True), pidx, title, '\n'.join(out)))


def convert(d):
    """Trả về (groups theo định dạng questionsData, qloc, heading_gaps)."""
    groups, qloc, hgaps = [], [], {}
    for g in d['groups']:
        t = g['type']
        ins = g.get('ins', '')
        if t in ('tfng', 'ynng'):
            groups.append({'instruction': esc(ins), 'type': 'tfng',
                           'labels': ['YES', 'NO', 'NOT GIVEN'] if t == 'ynng' else ['TRUE', 'FALSE', 'NOT GIVEN'],
                           'questions': [{'text': esc(q['t']), 'answer': q['a'], 'exp': esc(q.get('ex')), 'n': q['n']} for q in g['qs']]})
            qloc += [(q['n'], q.get('ev')) for q in g['qs']]
        elif t == 'mcq':
            groups.append({'instruction': esc(ins), 'type': 'mcq', 'questions': [
                {'text': esc(q['t']), 'options': ['%s. %s' % ('ABCDEFG'[i], esc(o)) for i, o in enumerate(q['o'])],
                 'answer': q['a'], 'exp': esc(q.get('ex')), 'n': q['n']} for q in g['qs']]})
            qloc += [(q['n'], q.get('ev')) for q in g['qs']]
        elif t == 'multi':
            for q in g['qs']:
                groups.append({'instruction': esc(ins) + '<br><b>' + esc(q['t']) + '</b>', 'type': 'multi',
                               'options': ['%s. %s' % ('ABCDEFG'[i], esc(o)) for i, o in enumerate(q['o'])],
                               'pickCount': len(q['ns']),
                               'questions': [{'text': '', 'answer': q['a'][i], 'exp': esc(q.get('ex')), 'n': n} for i, n in enumerate(q['ns'])]})
                qloc += [(n, q.get('ev')) for n in q['ns']]
        elif t == 'heading':
            first = g['qs'][0]['n']
            gid = 'hg%d' % first
            for q in g['qs']:
                m = re.search(r'Paragraph\s+([A-Z])', q['t'])
                if m:
                    hgaps[m.group(1)] = (q['n'], gid)
            groups.append({'instruction': esc(ins), 'type': 'heading',
                           'options': ['%s. %s' % (r, esc(x)) for r, x in g['list']],
                           'questions': [{'text': esc(q['t']), 'answer': q['a'], 'exp': esc(q.get('ex')), 'n': q['n']} for q in g['qs']]})
            qloc += [(q['n'], q.get('ev')) for q in g['qs']]
        elif t in ('match', 'grid'):
            opts = g['opts']
            plain_letters = all(re.fullmatch(r'Paragraph [A-Z]', o[1] or '') for o in opts)
            options = [o[0] for o in opts] if (t == 'grid' and plain_letters) else ['%s. %s' % (o[0], esc(o[1])) for o in opts]
            groups.append({'instruction': esc(ins), 'type': 'grid' if t == 'grid' else 'list_match', 'options': options,
                           'questions': [{'text': esc(q['t']), 'answer': q['a'], 'exp': esc(q.get('ex')), 'n': q['n']} for q in g['qs']]})
            qloc += [(q['n'], q.get('ev')) for q in g['qs']]
        elif t in ('text', 'wordbank'):
            order = []
            lines = [blankify(x, order) for x in g['lines']]
            tpl = ((g['title'] + '\n\n') if g.get('title') else '') + '\n'.join(lines)
            qm = by_n(g['qs'])
            qs = [qm[n] for n in order if n in qm] + [q for q in g['qs'] if q['n'] not in order]
            if t == 'text':
                groups.append({'instruction': esc(ins), 'type': 'text', 'notesTemplate': tpl, 'questions': [
                    {'text': '', 'answer': ' / '.join(q['a']), 'exp': esc(q.get('ex')), 'n': q['n']} for q in qs]})
            else:
                groups.append({'instruction': esc(ins), 'type': 'wordbank', 'notesTemplate': tpl,
                               'options': ['%s. %s' % (o[0], esc(o[1])) for o in g['opts']],
                               'questions': [{'text': '', 'answer': q['a'][0], 'exp': esc(q.get('ex')), 'n': q['n']} for q in qs]})
            qloc += [(q['n'], q.get('ev')) for q in qs]
        elif t == 'table':
            order = []
            rows = [[blankify(c, order) for c in r] for r in g['rows']]
            qm = by_n(g['qs'])
            qs = [qm[n] for n in order if n in qm] + [q for q in g['qs'] if q['n'] not in order]
            groups.append({'instruction': esc(ins) + (('<br><b>' + esc(g['title']) + '</b>') if g.get('title') else ''),
                           'type': 'table', 'tableColumns': rows[0], 'tableRows': rows[1:], 'questions': [
                    {'text': '', 'answer': ' / '.join(q['a']), 'exp': esc(q.get('ex')), 'n': q['n']} for q in qs]})
            qloc += [(q['n'], q.get('ev')) for q in qs]
        else:
            raise SystemExit('Không biết dạng: ' + t)
    return groups, qloc, hgaps


GATE = r'''
<script src="../../night-plan.js?v=20261201a"></script>
<script>
/* ===== Luyện Reading (Night IELTS Inspired): phân quyền + nối với trang danh sách =====
   Passage 1 mọi đề: miễn phí. Passage 2, 3 và chế độ Thi Thật (full 3 passage): Astra, học sinh, giáo viên. */
(function () {
  var TID = '__TID__', PIDS = __PIDS__;
  var LOCK = true, P = null;
  var $ = function (i) { return document.getElementById(i); };
  var qs = new URLSearchParams(location.search);
  function upgrade(why) {
    if (P && P.me && P.me() && P.openUpgrade) return P.openUpgrade(why || 'Mở Passage 2, 3 và chế độ Thi thật full test của khu Luyện Reading.', 'astra');
    alert('Passage 2, 3 và Thi thật full test dành cho tài khoản Astra và học sinh lớp Night IELTS. Đăng nhập ở trang chủ trước nhé.');
    location.href = '../../index.html';
  }
  function paintLock() {
    var dd = $('passage-dropdown');
    if (dd) [].forEach.call(dd.options, function (o) {
      var n = +o.value; o.disabled = LOCK && n > 1;
      o.textContent = o.textContent.replace(/ \(Astra\)$/, '') + (LOCK && n > 1 ? ' (Astra)' : '');
    });
    var ex = $('btn-exam');
    if (ex) { ex.classList.toggle('nl-locked', LOCK); var p = ex.querySelector('p'); if (p) p.innerHTML = '60 phút đếm ngược. Làm full 3 Passages. Trả điểm Band IELTS.' + (LOCK ? '<br><b>Dành cho Astra / học sinh lớp</b>' : ''); }
    document.querySelectorAll('#passage-tabs .tab-btn').forEach(function (b, i) { b.classList.toggle('nl-locked', LOCK && i > 0); });
  }
  var st = document.createElement('style');
  st.textContent = '.nl-locked{opacity:.55;position:relative}.mode-btn.nl-locked:after,.tab-btn.nl-locked:after{content:"";position:absolute;top:6px;right:8px;width:10px;height:10px;border-radius:2px;background:#24242A;box-shadow:0 -4px 0 -1px #fff,0 -4px 0 1px #24242A}' +
    '#nl-back{display:inline-block;margin:0 0 12px;font-weight:800;font-size:13px;color:#6C70DC;text-decoration:none}';
  document.head.appendChild(st);

  /* chọn sẵn chế độ / passage theo link từ trang danh sách: ?mode=exam | ?p=2 */
  var _sel = window.selectMode;
  window.selectMode = function (m) { if (m === 'exam' && LOCK) { upgrade(); return; } _sel(m); };
  var p0 = +qs.get('p');
  if (qs.get('mode') === 'exam') { try { _sel('exam'); } catch (e) {} }
  else if (p0 >= 1 && p0 <= 3) { try { _sel('practice'); $('passage-dropdown').value = String(p0); } catch (e) {} }
  var box = document.querySelector('#setup-screen .modal-box');
  if (box) box.insertAdjacentHTML('afterbegin', '<a id="nl-back" href="../index.html">← Danh sách đề Luyện Reading</a>');

  var _start = window.startTest;
  window.startTest = function () {
    if (LOCK && (appMode === 'exam' || +$('passage-dropdown').value > 1)) { upgrade(); return; }
    _start();
    try { P && P.markStudy && P.markStudy(); } catch (e) {}
  };
  var _sw = window.switchPassage;
  window.switchPassage = function (n) { if (LOCK && n > 1) { upgrade(); return; } _sw(n); };
  window.exitTest = function () { if (timerInterval) clearInterval(timerInterval); location.href = '../index.html'; };

  function answered(a, b) {
    for (var i = a; i <= b; i++) { var el = document.getElementsByName('q' + i); for (var k = 0; k < el.length; k++) { if (el[k].type === 'radio' ? el[k].checked : String(el[k].value || '').trim()) return true; } }
    return false;
  }
  var _sub = window.submitTest;
  window.submitTest = function () {
    var R = window.passageRanges || [];
    if (LOCK) {
      if (timerInterval) clearInterval(timerInterval);
      var s = gradeQuestionRange(R[0][0], R[0][1]);
      $('score-correct').innerText = s; $('score-total').innerText = R[0][1] - R[0][0] + 1;
      $('band-container').style.display = 'none';
      $('results-modal').style.display = 'flex';
      try { localStorage.setItem('ndoc:' + PIDS[0] + ':last', JSON.stringify({ s: s, t: R[0][1] - R[0][0] + 1, at: Date.now() })); } catch (e) {}
      return;
    }
    _sub();
    R.forEach(function (r, i) {
      if (appMode !== 'exam' && !answered(r[0], r[1])) return;
      var s = gradeQuestionRange(r[0], r[1]);
      try { localStorage.setItem('ndoc:' + PIDS[i] + ':last', JSON.stringify({ s: s, t: r[1] - r[0] + 1, at: Date.now() })); } catch (e) {}
    });
    if (appMode === 'exam') try { localStorage.setItem('ndoc:' + TID + ':full', JSON.stringify({ s: +$('score-correct').innerText, b: $('band-score').innerText, at: Date.now() })); } catch (e) {}
  };

  paintLock();
  if (window.NightPlan) {
    P = window.NightPlan;
    P.init().then(function () {
      var r = P.effRole ? P.effRole(P.me()) : P.role(), me = P.me();
      LOCK = !(r === 'admin' || r === 'student' || (r === 'pro' && me && P.tierOf(me) !== 'pro'));
      paintLock();
      if (!LOCK && qs.get('mode') === 'exam') _sel('exam');
    }).catch(function () {});
  }
})();
</script>
'''


def main():
    tpl = open(TPL, encoding='utf-8').read()
    files = sorted(glob.glob(os.path.join(DATA, '*.json')))
    tests = {}
    for f in files:
        d = json.load(open(f, encoding='utf-8'))
        tid = re.sub(r'p\d+$', '', d['id'])
        tests.setdefault(tid, {})[d['part']] = d
    os.makedirs(OUT, exist_ok=True)
    made = []
    for tid, parts in sorted(tests.items()):
        if sorted(parts) != [1, 2, 3]:
            continue
        d1 = parts[1]
        name = '%s · Đề %s' % (book_label(d1), d1['test'])
        title = 'Night IELTS Inspired Reading · %s' % name
        qd, ph = [], []
        for k in (1, 2, 3):
            g, qloc, hg = convert(parts[k])
            locid, h = build_passage(parts[k], k, qloc, hg)
            ph.append(h)
            for grp in g:
                for q in grp['questions']:
                    q['loc'] = locid.get(q.pop('n'), '')
            qd.append(g)
        s = tpl
        s = re.sub(r'<title>.*?</title>', '<title>%s</title>' % esc(title), s, count=1, flags=re.S)
        s = re.sub(r'(<div id="setup-screen" class="overlay">\s*<div class="modal-box">\s*)<h1>.*?</h1>',
                   lambda m: m.group(1) + '<h1>%s</h1>' % esc(title), s, count=1, flags=re.S)
        s, c1 = re.subn(r'(<div class="panel-content passage-text">).*?(\s*</div>\s*</div>\s*<!-- DRAGGABLE RESIZER -->)',
                        lambda m: m.group(1) + '\n' + '\n'.join(ph) + m.group(2), s, count=1, flags=re.S)
        s, c2 = re.subn(r'const questionsData = .*?;\n', lambda m: 'const questionsData = ' + json.dumps(qd, ensure_ascii=False) + ';\n', s, count=1, flags=re.S)
        assert c1 == 1 and c2 == 1, tid
        s = s.replace("window.location.href = 'index.html';", "window.location.href = '../index.html';")
        gate = GATE.replace('__TID__', tid).replace('__PIDS__', json.dumps([parts[k]['id'] for k in (1, 2, 3)]))
        s = s.replace('</body>', gate + '</body>', 1)
        open(os.path.join(OUT, tid + '.html'), 'w', encoding='utf-8').write(s)
        made.append(tid)
    print('Đã dựng', len(made), 'đề:', ' '.join(made))


if __name__ == '__main__':
    main()
