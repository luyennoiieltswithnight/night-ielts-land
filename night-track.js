/*
 * NIGHT IELTS — night-track.js (dùng chung cho mọi đề Reading / Listening)
 * Nạp ở cuối mỗi file đề:
 *   <script src="https://nightielts.id.vn/night-track.js?v=20261212fs" defer></script>
 *
 * Khi học sinh (đã đăng nhập ở trang chủ) nộp cả đề hoặc chấm riêng 1 Passage / 1 Section:
 *  1. Tự đánh dấu HOÀN THÀNH các bài giáo viên đã giao trùng đề này (kể cả khi học sinh mở đề từ
 *     thư viện thay vì bấm vào bài được giao) — để trang Tiến độ không còn báo "chưa làm".
 *  2. Gửi bản ghi bài làm sang Google Docs riêng của học sinh (thẻ Reading / Listening):
 *     ngày giờ, điểm, từng câu (bạn chọn / đáp án / đúng sai / giải thích câu sai), và bài đọc /
 *     transcript KÈM các chỗ học sinh đã tô màu, gạch chân, ghi chú.
 * Không đụng tới phần chấm điểm có sẵn của đề; lỗi ở đây không ảnh hưởng gì tới việc làm bài.
 */
(function () {
  if (window.__nightTrackLoaded) return;
  window.__nightTrackLoaded = true;

  // Giao diện bento dùng chung cho mọi đề (đề cũ / đề mới tạo từ Test Builder đều tự có)
  try {
    if (!window.__nightTestTheme && !document.querySelector('script[src*="test-theme.js"]')) {
      var th = document.createElement('script');
      th.src = 'https://nightielts.id.vn/test-theme.js?v=20261212fs';
      document.head.appendChild(th);
    }
  } catch (e) {}

  var WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbwsYqBxEnJsLOx4yQNyqWHqOiV3yfNSTOXav5JV15YN3grkXYeQxxyAsLiO-8l8lyJLAw/exec';
  var FB_CONFIG = {
    apiKey: 'AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8',
    authDomain: 'login.nightielts.id.vn',
    projectId: 'night-ielts-land',
    storageBucket: 'night-ielts-land.firebasestorage.app',
    messagingSenderId: '408519436407',
    appId: '1:408519436407:web:a9f0b9ba23368b54427e72'
  };

  // ---- Đọc biến của đề (khai báo const/let ở script chính nên đọc trực tiếp theo tên) ----
  function g(name) { try { return (0, eval)(name); } catch (e) { return undefined; } }
  var isListening = typeof g('sectionRanges') !== 'undefined';
  var KIND = isListening ? 'listening' : 'reading';
  var TAB = isListening ? 'Listening' : 'Reading';
  var params = new URLSearchParams(location.search);
  var ASSIGN_ID = params.get('assignmentId');
  var ASSIGN_SCOPE = params.get('scope') || 'all';
  var PAGE = (function () {
    var p = decodeURIComponent(location.pathname);
    var m = p.match(/((?:reading|listening)\/[^?#]+\.html)$/i);
    return m ? m[1] : p.split('/').pop();
  })();

  function ranges() { return g(isListening ? 'sectionRanges' : 'passageRanges') || []; }
  function testData() { return g('testData') || {}; }

  // ---- Firebase (dùng chung phiên đăng nhập của trang chủ) ----
  var fbP = null;
  function fb() {
    if (fbP) return fbP;
    fbP = Promise.all([
      import('https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js')
    ]).then(function (m) {
      var app;
      try { app = m[0].getApp(); } catch (e) {
        try { app = m[0].initializeApp(FB_CONFIG); } catch (e2) { app = m[0].getApp(); }
      }
      var o = { fs: m[2], auth: m[1].getAuth(app), db: (function(F,a){try{return (/iP(hone|ad|od)|CriOS|FxiOS/.test(navigator.userAgent)||(/Safari/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|Android/.test(navigator.userAgent)))?F.initializeFirestore(a,{experimentalForceLongPolling:true}):F.getFirestore(a)}catch(e){return F.getFirestore(a)}})(m[2],app) };
      return new Promise(function (res) {
        var un = m[1].onAuthStateChanged(o.auth, function (u) { un(); o.user = u; res(o); });
      });
    });
    return fbP;
  }
  setTimeout(function () { fb().catch(function () {}); }, 2000);

  // ---- Đọc câu trả lời / đúng sai ----
  function answerOf(q) {
    var els = document.getElementsByName('q' + q);
    if (!els.length) return '';
    if (els[0].type === 'radio') { for (var i = 0; i < els.length; i++) if (els[i].checked) return els[i].value; return ''; }
    if (els[0].type === 'checkbox') { var v = []; for (var j = 0; j < els.length; j++) if (els[j].checked) v.push(els[j].value); return v.join(', '); }
    return String(els[0].value || '').trim();
  }
  function isCorrect(q) {
    var fbBox = document.getElementById('fb-' + q);
    if (fbBox && /\bcorrect\b/.test(fbBox.className) && !/\bincorrect\b/.test(fbBox.className)) return true;
    if (fbBox && /\bincorrect\b/.test(fbBox.className)) return false;
    return null;
  }
  function correctOf(q) {
    var d = testData()[q] || {};
    var f = g('firstAnswerForm');
    try { if (typeof f === 'function') return String(f(d.answer || '')); } catch (e) {}
    return String(d.answer || '');
  }
  function plain(html) { var t = document.createElement('div'); t.innerHTML = html || ''; return (t.textContent || '').replace(/\s+/g, ' ').trim(); }
  function cleanText(el, target) {
    var c = el.cloneNode(true);
    if (target) { var t = c.querySelector('[data-nt-target]'); if (t) t.replaceWith(' \u27e6?\u27e7 '); }
    c.querySelectorAll('input[type=text], select, textarea').forEach(function (x) { x.replaceWith(' ____ '); });
    c.querySelectorAll('input, button, .feedback-box, .q-num, .explanation-text, .options-tf').forEach(function (x) { x.remove(); });
    return (c.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function questionText(q) {
    var el = document.getElementById('q-container-' + q);
    var inp = document.getElementsByName('q' + q)[0];
    if (!el && inp) el = inp.closest('li, tr, p, .question-item') || inp.parentElement;
    var txt = el ? cleanText(el) : '';
    if (txt.replace(/_/g, '').trim().length >= 4 || !inp || inp.type !== 'text') return txt.slice(0, 180);
    // ô trống trong bảng / ghi chú: lấy đoạn chữ ngay quanh ô trống ở khối bao ngoài
    var box = el;
    for (var k = 0; box && k < 4; k++) {
      box = box.parentElement; if (!box) break;
      inp.setAttribute('data-nt-target', '1');
      var full = cleanText(box, true);
      inp.removeAttribute('data-nt-target');
      var i = full.indexOf('\u27e6?\u27e7');
      if (i !== -1 && full.replace(/_|\u27e6\?\u27e7/g, '').trim().length >= 4) {
        return ((i > 70 ? '…' : '') + full.slice(Math.max(0, i - 70), i + 60) + (full.length > i + 60 ? '…' : '')).replace('\u27e6?\u27e7', '____');
      }
    }
    return txt.slice(0, 180);
  }
  function answeredCount(a, b) { var n = 0; for (var q = a; q <= b; q++) if (answerOf(q)) n++; return n; }

  // ---- Chuyển 1 đoạn chữ (có tô màu / gạch chân / ghi chú của học sinh) thành các "run" có định dạng ----
  function toHex(c) {
    var m = String(c || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return /^#/.test(c) ? c : null;
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return null;
    return '#' + [m[1], m[2], m[3]].map(function (x) { return ('0' + Number(x).toString(16)).slice(-2); }).join('');
  }
  function styleOf(node, root) {
    var st = {};
    for (var el = node.parentElement; el && el !== root; el = el.parentElement) {
      var cl = el.classList;
      if (cl.contains('user-highlight') && !st.bg) st.bg = toHex(el.style.backgroundColor) || '#fff59d';
      var td = (el.style.textDecoration || el.style.textDecorationLine || '');
      if (/underline/.test(td)) st.u = true;
      if (/line-through/.test(td)) st.s = true;
      if (cl.contains('user-note-phrase') || el.tagName === 'B' || el.tagName === 'STRONG') st.b = true;
      if (cl.contains('reading-note')) { st.i = true; st.c = '#c62828'; st.b = true; }
    }
    return st;
  }
  var BLOCK = /^(P|LI|H1|H2|H3|H4|H5|H6|DIV|TR|BLOCKQUOTE|TABLE|UL|OL)$/;
  function paragraphsOf(root) {
    var paras = [], cur = [];
    function flush() { var txt = cur.map(function (r) { return r.t; }).join('').replace(/\s+/g, ' ').trim(); if (txt) paras.push(merge(cur)); cur = []; }
    function walk(n) {
      if (n.nodeType === 3) { if (n.data) { var s = styleOf(n, root); s.t = n.data.replace(/\s+/g, ' '); cur.push(s); } return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName;
      if (/^(SCRIPT|STYLE|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(tag)) return;
      if (n.classList && (n.classList.contains('note-pending-highlight') && false)) return;
      var block = BLOCK.test(tag);
      if (block) flush();
      if (tag === 'BR') { flush(); return; }
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
      if (block) flush();
    }
    walk(root); flush();
    return paras;
  }
  function merge(runs) {
    var out = [];
    runs.forEach(function (r) {
      var last = out[out.length - 1];
      if (last && last.bg === r.bg && !!last.b === !!r.b && !!last.i === !!r.i && !!last.u === !!r.u && !!last.s === !!r.s && last.c === r.c) last.t += r.t;
      else out.push({ t: r.t, bg: r.bg || undefined, b: r.b || undefined, i: r.i || undefined, u: r.u || undefined, s: r.s || undefined, c: r.c || undefined });
    });
    if (out.length) { out[0].t = out[0].t.replace(/^\s+/, ''); out[out.length - 1].t = out[out.length - 1].t.replace(/\s+$/, ''); }
    return out.filter(function (r) { return r.t; });
  }
  function hasUserMarks(el) { return !!(el && el.querySelector('.user-annotation')); }

  // ---- Dựng nội dung gửi sang Google Docs ----
  function buildLog(range, label, score, total, band) {
    var blocks = [];
    var mode = g('appMode');
    blocks.push({ k: 'p', r: [{ t: label + ' · Đúng ' + score + '/' + total + (band ? ' · Band ước tính ' + band : '') + (mode === 'exam' ? ' · thi thử' : ''), b: true }] });

    // Bảng câu hỏi
    var rows = [['Câu', 'Câu hỏi', 'Bạn trả lời', 'Đáp án', '']];
    var marks = [null];
    var wrongs = [];
    for (var q = range[0]; q <= range[1]; q++) {
      var ok = isCorrect(q), mine = answerOf(q), right = correctOf(q);
      rows.push([String(q), questionText(q), mine || '(bỏ trống)', right, ok === true ? 'Đúng' : ok === false ? 'Sai' : '']);
      marks.push(ok === true ? '#e8f5e9' : ok === false ? '#fdecea' : null);
      if (ok === false) { var exp = plain((testData()[q] || {}).exp); if (exp) wrongs.push({ q: q, exp: exp.slice(0, 600) }); }
    }
    blocks.push({ k: 'h', t: 'Câu hỏi và đáp án' });
    blocks.push({ k: 'table', rows: rows, marks: marks });
    if (wrongs.length) {
      blocks.push({ k: 'h', t: 'Giải thích các câu sai' });
      wrongs.forEach(function (w) { blocks.push({ k: 'p', r: [{ t: 'Câu ' + w.q + ': ', b: true }, { t: w.exp }] }); });
    }

    // Ghi chú / tô màu trong phần câu hỏi
    var qBlocks = [];
    document.querySelectorAll('.user-annotation').forEach(function (a) {
      if (a.closest('[id^="passage-"][id$="-text"]')) return;
      var b = a.closest('.question-item, li, tr, p, .question-group');
      if (b && qBlocks.indexOf(b) === -1) qBlocks.push(b);
    });
    if (qBlocks.length) {
      blocks.push({ k: 'h', t: 'Ghi chú của bạn trong phần câu hỏi' });
      qBlocks.slice(0, 40).forEach(function (b) { paragraphsOf(b).forEach(function (r) { blocks.push({ k: 'p', r: r }); }); });
    }

    // Bài đọc / transcript có ghi chú (chỉ phần đang chấm, chỉ khi học sinh có đánh dấu)
    var rs = ranges();
    for (var p = 0; p < rs.length; p++) {
      if (!rs[p] || rs[p][1] < range[0] || rs[p][0] > range[1]) continue;
      var el = document.getElementById('passage-' + (p + 1) + '-text');
      if (!el || !hasUserMarks(el)) continue;
      var name = el.getAttribute('data-title') || '';
      blocks.push({ k: 'h', t: (isListening ? 'Transcript Section ' : 'Passage ') + (p + 1) + (name ? ' — ' + name : '') + ' (kèm ghi chú của bạn)' });
      paragraphsOf(el).forEach(function (r) { blocks.push({ k: 'p', r: r }); });
    }
    return blocks;
  }

  var toasted = false;
  function ntToast(msg) {
    if (toasted) return; toasted = true;
    var t = document.createElement('div');
    t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;max-width:440px;width:calc(100% - 32px);background:#b42318;color:#fff;padding:12px 16px;border-radius:12px;font:600 14px/1.5 system-ui,-apple-system,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);cursor:pointer;';
    t.textContent = msg;
    t.onclick = function () { t.remove(); };
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 12000);
  }
  var sent = {};
  function sendDocLog(uid, title, blocks) {
    var body = JSON.stringify({ action: 'docLog', uid: uid, tab: TAB, title: title, at: Date.now(), blocks: blocks });
    var sig = title + '|' + body.length + '|' + JSON.stringify(blocks[0]);
    if (sent[sig]) return;
    sent[sig] = 1;
    try {
      fetch(WEBAPP_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, keepalive: body.length < 60000 }).catch(function () {});
    } catch (e) {}
  }

  // ---- Bài được giao trùng đề này mà học sinh làm từ thư viện -> tự đánh dấu hoàn thành ----
  function completeMatching(o, partNo, score, total) {
    var fs = o.fs;
    return fs.getDocs(fs.query(fs.collection(o.db, 'assignments'), fs.where('studentId', '==', o.user.uid), fs.where('kind', '==', KIND))).then(function (snap) {
      snap.forEach(function (d) {
        if (d.id === ASSIGN_ID) return;
        var a = d.data();
        if (a.completed === true || !a.link) return;
        var link = decodeURIComponent(String(a.link));
        if (link.indexOf(PAGE) === -1) return;
        var sc = (link.match(/[?&]scope=([^&#]+)/) || [])[1] || 'all';
        var fits = partNo == null ? true : (sc === String(partNo));
        if (!fits) return;
        var now = Date.now();
        fs.updateDoc(d.ref, {
          completed: true, percent: total ? Math.round(score / total * 100) : 0,
          scoreText: score + '/' + total + ' câu đúng', submittedAt: now, completedAt: now, completedVia: 'practice'
        }).catch(function () {});
      });
    }).catch(function (e) { console.warn('Night track: không đối chiếu được bài giao', e); });
  }

  // ---- Bài ĐƯỢC GIAO (mở từ link có ?assignmentId=): ghi luôn 1 dòng vào progressLog để bảng
  //      "Hoạt động 3 tháng" sáng ô hôm nay ngay, không phải chờ học sinh mở lại trang chủ.
  //      Dùng đúng id trang chủ dùng (uid_assignmentId) nên không bao giờ bị đếm trùng.
  function logAssigned(o, partNo, score, total, band) {
    if (!ASSIGN_ID) return;
    var sc = /^[1-4]$/.test(ASSIGN_SCOPE) ? Number(ASSIGN_SCOPE) : null;
    if (partNo != null && partNo !== sc) return; // chấm thử 1 phần khác phần được giao -> chưa tính
    var fs = o.fs, now = Date.now();
    var ref = fs.doc(o.db, 'progressLog', o.user.uid + '_' + ASSIGN_ID);
    fs.getDoc(fs.doc(o.db, 'assignments', ASSIGN_ID)).then(function (s) { return s.exists() ? s.data() : {}; }).catch(function () { return {}; }).then(function (a) {
      return fs.setDoc(ref, {
        studentId: o.user.uid, assignmentId: ASSIGN_ID, kind: KIND,
        title: a.title || (document.title + (sc ? (isListening ? ' — Section ' : ' — Passage ') + sc : '')),
        resultText: score + '/' + total + ' câu đúng' + (band ? ' (Band ' + band + ')' : ''),
        completedAt: now, expiresAt: now + 365 * 24 * 60 * 60 * 1000
      });
    }).catch(function (e) { console.warn('Night track: không ghi được tiến độ bài giao', e); });
  }

  function onGraded(range, partNo, score, total, band) {
    var label = partNo == null
      ? (ASSIGN_SCOPE !== 'all' && /^[1-4]$/.test(ASSIGN_SCOPE) ? (isListening ? 'Section ' : 'Passage ') + ASSIGN_SCOPE : 'Cả đề')
      : (isListening ? 'Section ' : 'Passage ') + partNo;
    var blocks;
    try { blocks = buildLog(range, label, score, total, band); } catch (e) { console.warn('Night track:', e); return; }
    fb().then(function (o) {
      if (!o.user && /[?&](room|liveSession)=/.test(location.search)) return;   // khách vào bằng link phòng: không cần nhắc đăng nhập
      if (!o.user) { ntToast('Bạn chưa đăng nhập Gmail ở trang chủ Night IELTS nên kết quả lần này KHÔNG được lưu vào Tiến độ và Sổ bài làm. Đăng nhập ở trang chủ rồi làm lại nhé.'); return; }
      var name = document.title + (isListening && !/cam|real|ielts/i.test(document.title) ? ' (' + PAGE.replace(/^listening\//, '').replace(/\.html$/, '') + ')' : '');
      sendDocLog(o.user.uid, name + ' — ' + label, blocks);
      logAssigned(o, partNo, score, total, band);
      completeMatching(o, partNo == null && /^[1-4]$/.test(ASSIGN_SCOPE) ? Number(ASSIGN_SCOPE) : partNo, score, total);
    }).catch(function () {});
  }

  // ---- Gắn vào các nút chấm có sẵn của đề ----
  function wrap(name, after) {
    var orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function () {
      var out = orig.apply(this, arguments);
      try { after.apply(this, arguments); } catch (e) { console.warn('Night track:', e); }
      return out;
    };
  }
  function start() {
    // Nộp cả đề (hoặc đúng Passage/Section được giao)
    wrap('saveProgressRecord', function (score, total, band) {
      var rs = ranges(), all = [1, Number(g('TOTAL_QUESTIONS')) || (rs.length ? rs[rs.length - 1][1] : 1)];
      var r = /^[1-4]$/.test(ASSIGN_SCOPE) && rs[Number(ASSIGN_SCOPE) - 1] ? rs[Number(ASSIGN_SCOPE) - 1] : all;
      onGraded(r, null, score, total, band);
    });
    // Chấm riêng 1 Passage (Reading) / 1 Section (Listening)
    ['gradePart', 'openSectionReview'].forEach(function (fnName) {
      wrap(fnName, function (n) {
        n = Number(n);
        var r = ranges()[n - 1];
        if (!r || answeredCount(r[0], r[1]) === 0) return;
        var score = 0;
        for (var q = r[0]; q <= r[1]; q++) if (isCorrect(q) === true) score++;
        onGraded(r, n, score, r[1] - r[0] + 1, null);
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // =====================================================================
  // LÀM CHUNG: nhập biệt danh + hiện tên người vừa nhập ngay cạnh từng đáp án
  // Chạy song song với bộ "Làm chung" có sẵn trong đề (không sửa gì bộ đó): ghi thêm
  // liveSessions/{phiên}/who/{câu} = { n: biệt danh, c: máy, t: lúc } và names/{máy} = biệt danh.
  // =====================================================================
  var LIVE = { sid: null, nick: '', cid: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), db: null, mod: null, who: {}, lastSent: {} };
  var NICK_KEY = 'nightLiveNick';
  try { LIVE.nick = localStorage.getItem(NICK_KEY) || ''; } catch (e) {}

  function liveDb() {
    if (LIVE.dbP) return LIVE.dbP;
    LIVE.dbP = Promise.all([
      import('https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js')
    ]).then(function (m) {
      var cfg = Object.assign({ databaseURL: 'https://night-ielts-land-default-rtdb.firebaseio.com' }, FB_CONFIG);
      var app = m[0].initializeApp(cfg, 'night-live-names-' + Date.now());
      LIVE.mod = m[1]; LIVE.db = m[1].getDatabase(app);
      return LIVE;
    });
    return LIVE.dbP;
  }
  function nickColor(name) {
    var h = 0; name = String(name || ''); for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
    var hues = [210, 340, 145, 28, 265, 190, 0, 95, 300, 50];
    return 'hsl(' + hues[Math.abs(h) % hues.length] + ', 65%, 42%)';
  }
  function injectLiveCss() {
    if (document.getElementById('nt-live-css')) return;
    var st = document.createElement('style'); st.id = 'nt-live-css';
    st.textContent =
      '.nt-who{display:inline-flex;align-items:center;gap:3px;margin-left:6px;padding:1px 7px;border-radius:999px;font:600 11px/1.6 system-ui,-apple-system,sans-serif;color:#fff;vertical-align:middle;white-space:nowrap;max-width:140px;overflow:hidden;text-overflow:ellipsis;pointer-events:none;animation:ntPop .25s ease;}' +
      '.nt-who.mine{opacity:.75;}' +
      '.nt-who-host{position:relative;}' +
      '.nt-who.corner{position:absolute;top:6px;right:8px;margin:0;}' +
      '.options-tf .nt-who,.mcq-options .nt-who{align-self:center;}' +
      '@keyframes ntPop{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}' +
      '#nt-nick-overlay{position:fixed;inset:0;background:rgba(20,20,30,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;}' +
      '#nt-nick-box{background:#fff;border-radius:16px;padding:22px 22px 18px;max-width:360px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.25);}' +
      '#nt-nick-box h3{margin:0 0 6px;font-size:18px;color:#222;}' +
      '#nt-nick-box p{margin:0 0 14px;font-size:13.5px;color:#666;line-height:1.5;}' +
      '#nt-nick-box input{width:100%;box-sizing:border-box;padding:10px 12px;border:2px solid #ddd;border-radius:10px;font-size:15px;outline:none;}' +
      '#nt-nick-box input:focus{border-color:#7c6be6;}' +
      '#nt-nick-box button{margin-top:12px;width:100%;padding:11px;border:0;border-radius:10px;background:#7c6be6;color:#fff;font-weight:700;font-size:15px;cursor:pointer;}' +
      '#nt-live-names{font:inherit;margin-left:4px;}' +
      '#nt-people-pop{display:none;position:fixed;z-index:99998;min-width:220px;max-width:300px;background:#fff;border:1px solid #e3e3e8;border-radius:12px;box-shadow:0 14px 34px rgba(0,0,0,.2);padding:10px 12px;font:14px/1.45 system-ui,-apple-system,sans-serif;color:#222;}' +
      '.nt-pp-h{font-weight:700;margin-bottom:6px;}' +
      '.nt-pp-row{display:flex;align-items:center;gap:8px;padding:5px 0;border-top:1px solid #f0f0f3;}' +
      '.nt-pp-dot{width:10px;height:10px;border-radius:999px;flex-shrink:0;}' +
      '.nt-pp-n{flex:1;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.nt-pp-n i{font-weight:400;color:#888;}' +
      '.nt-pp-c{font-size:12px;color:#777;}' +
      '.nt-pp-f{font-size:11.5px;color:#999;margin-top:6px;}';
    document.head.appendChild(st);
  }
  function askNick(cb, isRoom) {
    injectLiveCss();
    if (document.getElementById('nt-nick-overlay')) return;
    var ov = document.createElement('div'); ov.id = 'nt-nick-overlay';
    ov.innerHTML = '<div id="nt-nick-box">' + (isRoom
      ? '<h3>🏁 Làm thi đua</h3><p>Nhập tên của bạn. Bạn tự làm bài của mình; các bạn khác chỉ thấy bạn đã làm tới câu nào, không thấy đáp án của bạn.</p>'
      : '<h3>👥 Làm bài chung</h3><p>Nhập tên hiển thị của bạn. Khi bạn chọn hoặc gõ đáp án, tên này hiện nhỏ cạnh câu đó để mọi người biết ai đã làm.</p>') +
      '<input id="nt-nick-input" maxlength="20" placeholder="Ví dụ: Minh Anh" autocomplete="off"><button type="button" id="nt-nick-ok">Vào làm bài</button></div>';
    document.body.appendChild(ov);
    var inp = document.getElementById('nt-nick-input');
    inp.value = LIVE.nick || '';
    setTimeout(function () { inp.focus(); inp.select(); }, 50);
    function done() {
      var v = inp.value.replace(/\s+/g, ' ').trim().slice(0, 20);
      if (!v) { inp.focus(); inp.style.borderColor = '#e53935'; return; }
      LIVE.nick = v;
      try { localStorage.setItem(NICK_KEY, v); } catch (e) {}
      ov.remove();
      cb && cb();
    }
    document.getElementById('nt-nick-ok').addEventListener('click', done);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') done(); });
  }

  // Chỗ đặt nhãn tên: ngay sau ô điền / ô thả (kéo-thả) / danh sách chọn; câu trắc nghiệm thì ở góc khung câu
  function hostFor(key) {
    if (key.indexOf('g_') === 0) {
      var grp = document.querySelector('.multi-group[data-multi-group="' + key.slice(2) + '"]');
      return grp ? { el: grp, corner: true } : null;
    }
    var slot = document.getElementById('slot-' + key);
    if (slot) return { el: slot, after: true };
    var inp = document.getElementsByName('q' + key)[0];
    if (!inp) return null;
    if (inp.type === 'radio') {
      var opts = inp.closest('.options-tf, .mcq-options');
      if (opts) return { el: opts, inside: true };
    }
    if (inp.type === 'radio' || inp.type === 'checkbox' || inp.type === 'hidden') {
      var box = document.getElementById('q-container-' + key) || inp.closest('.question-item, li, tr');
      return box ? { el: box, corner: true } : { el: inp, after: true };
    }
    return { el: inp, after: true };
  }
  function renderWho(key) {
    var old = document.querySelector('.nt-who[data-k="' + key + '"]');
    var w = LIVE.who[key];
    if (!w || !w.n) { if (old) old.remove(); return; }
    var h = hostFor(key);
    if (!h) { if (old) old.remove(); return; }
    var b = old || document.createElement('span');
    b.className = 'nt-who' + (h.corner ? ' corner' : '') + (w.c === LIVE.cid ? ' mine' : '');
    b.setAttribute('data-k', key);
    b.style.background = nickColor(w.n);
    b.textContent = w.n;
    b.title = w.n + ' đã nhập câu này';
    if (h.inside) { if (b.parentNode !== h.el) h.el.appendChild(b); }
    else if (h.corner) { h.el.classList.add('nt-who-host'); if (b.parentNode !== h.el) h.el.appendChild(b); }
    else if (b.previousSibling !== h.el) h.el.parentNode.insertBefore(b, h.el.nextSibling);
  }
  function renderAllWho() { Object.keys(LIVE.who).forEach(renderWho); document.querySelectorAll('.nt-who').forEach(function (b) { if (!LIVE.who[b.getAttribute('data-k')]) b.remove(); }); }

  function sendWho(key, hasValue) {
    if (!LIVE.sid || !LIVE.nick) return;
    var now = Date.now();
    var last = LIVE.lastSent[key];
    if (hasValue && last && last.on && now - last.t < 2500) return;   // gõ liên tục: không ghi mỗi phím
    LIVE.lastSent[key] = { t: now, on: hasValue };
    liveDb().then(function (L) {
      var r = L.mod.ref(L.db, 'liveSessions/' + LIVE.sid + '/who/' + key);
      if (hasValue) L.mod.set(r, { n: LIVE.nick, c: LIVE.cid, t: now }).catch(function () {});
      else L.mod.remove(r).catch(function () {});
    });
    LIVE.who[key] = hasValue ? { n: LIVE.nick, c: LIVE.cid, t: now } : null;
    if (!hasValue) delete LIVE.who[key];
    renderWho(key);
  }
  function valueOfQ(name) {
    var els = document.getElementsByName(name);
    if (!els.length) return '';
    if (els[0].type === 'radio') { for (var i = 0; i < els.length; i++) if (els[i].checked) return els[i].value; return ''; }
    return String(els[0].value || '').trim();
  }
  var lastGesture = 0;
  function onUserEdit(e) {
    if (!e.isTrusted || !LIVE.sid) return;     // thay đổi do đồng bộ từ người khác thì bỏ qua
    var t = e.target;
    if (!t || !t.name) return;
    if (t.classList && t.classList.contains('multi-check')) {
      var grp = t.closest('.multi-group');
      if (grp) sendWho('g_' + grp.getAttribute('data-multi-group'), !!grp.querySelector('.multi-check:checked'));
      return;
    }
    var m = String(t.name).match(/^q(\d+)$/);
    if (m) sendWho(m[1], !!valueOfQ(t.name));
  }
  ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.isTrusted) lastGesture = Date.now(); }, true); });
  // Kéo-thả (Matching/Heading): ô ẩn đổi giá trị bằng code nên bắt qua fillSlot/clearSlot ngay sau thao tác thật
  function wrapSlots() {
    ['fillSlot', 'clearSlot'].forEach(function (fn) {
      var orig = window[fn];
      if (typeof orig !== 'function' || orig.__nt) return;
      var w = function (slotEl) {
        var out = orig.apply(this, arguments);
        try {
          if (LIVE.sid && Date.now() - lastGesture < 900 && slotEl && /^slot-\d+$/.test(slotEl.id || '')) {
            var q = slotEl.id.slice(5);
            setTimeout(function () { sendWho(q, !!valueOfQ('q' + q)); }, 0);
          }
        } catch (e) {}
        return out;
      };
      w.__nt = true;
      window[fn] = w;
    });
  }

  function activePeople() {
    var now = Date.now(), out = [];
    Object.keys(LIVE.people || {}).forEach(function (cid) {
      var v = LIVE.people[cid];
      var n = typeof v === 'string' ? v : (v && v.n);
      var t = typeof v === 'string' ? now : (v && v.t) || 0;
      if (n && now - t < 75000) out.push({ cid: cid, n: n, me: cid === LIVE.cid });
    });
    if (LIVE.nick && !out.some(function (p) { return p.me; })) out.push({ cid: LIVE.cid, n: LIVE.nick, me: true });
    var count = {};
    Object.keys(LIVE.who || {}).forEach(function (k) { var w = LIVE.who[k]; if (w && w.c) count[w.c] = (count[w.c] || 0) + 1; });
    out.forEach(function (p) { p.answers = count[p.cid] || 0; });
    out.sort(function (a, b) { return (b.me - a.me) || a.n.localeCompare(b.n); });
    return out;
  }
  function renderPeople() {
    var badge = document.getElementById('live-participant-badge');
    if (!badge || !LIVE.sid) return;
    var list = activePeople();
    badge.style.display = '';
    badge.style.cursor = 'pointer';
    badge.title = 'Bấm để xem ai đang làm chung';
    var orig = document.getElementById('live-participant-count');
    if (orig) orig.style.display = 'none';                 // số cũ (đếm theo kết nối) hay thiếu -> dùng số mới
    var el = document.getElementById('nt-live-names');
    if (!el) { el = document.createElement('span'); el.id = 'nt-live-names'; badge.appendChild(el); }
    el.textContent = list.length + ' người';
    if (!badge.__ntClick) {
      badge.__ntClick = true;
      badge.addEventListener('click', function (e) { e.stopPropagation(); togglePeoplePop(); });
    }
    var pop = document.getElementById('nt-people-pop');
    if (pop && pop.style.display === 'block') fillPeoplePop(pop, list);
  }
  function fillPeoplePop(pop, list) {
    pop.innerHTML = '<div class="nt-pp-h">👥 Đang làm chung (' + list.length + ')</div>' +
      list.map(function (p) {
        return '<div class="nt-pp-row"><span class="nt-pp-dot" style="background:' + nickColor(p.n) + '"></span><span class="nt-pp-n">' +
          p.n.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }) + (p.me ? ' <i>(bạn)</i>' : '') +
          '</span><span class="nt-pp-c">' + p.answers + ' câu</span></div>';
      }).join('') +
      '<div class="nt-pp-f">Số câu = số câu người đó đang là người nhập gần nhất. Ai thoát hoặc mất mạng quá 1 phút sẽ tự rời danh sách.</div>';
  }
  function togglePeoplePop() {
    var pop = document.getElementById('nt-people-pop');
    if (!pop) {
      pop = document.createElement('div'); pop.id = 'nt-people-pop';
      document.body.appendChild(pop);
      document.addEventListener('click', function (e) { if (pop.style.display === 'block' && !pop.contains(e.target)) pop.style.display = 'none'; });
    }
    if (pop.style.display === 'block') { pop.style.display = 'none'; return; }
    fillPeoplePop(pop, activePeople());
    var r = document.getElementById('live-participant-badge').getBoundingClientRect();
    pop.style.display = 'block';
    pop.style.top = (r.bottom + 8) + 'px';
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8)) + 'px';
  }

  function startLive(sid) {
    if (LIVE.sid === sid) return;
    LIVE.sid = sid;
    injectLiveCss();
    document.addEventListener('input', onUserEdit, true);
    document.addEventListener('change', onUserEdit, true);
    wrapSlots();
    liveDb().then(function (L) {
      var base = 'liveSessions/' + sid;
      var nameRef = L.mod.ref(L.db, base + '/names/' + LIVE.cid);
      // Danh sách người tham gia: mỗi máy tự ghi tên + "nhịp tim" 25 giây/lần; mất kết nối thì tự xoá.
      // Ai im quá 75 giây (tắt máy, mất mạng) thì không tính nữa -> số người luôn khớp thực tế.
      function beat() { if (LIVE.nick) L.mod.set(nameRef, { n: LIVE.nick, t: Date.now() }).catch(function () {}); }
      L.mod.onValue(L.mod.ref(L.db, '.info/connected'), function (sn) {
        if (sn.val() === true) { L.mod.onDisconnect(nameRef).remove(); beat(); }
      });
      setInterval(beat, 25000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) beat(); });
      L.mod.onValue(L.mod.ref(L.db, base + '/who'), function (sn) {
        LIVE.who = sn.val() || {};
        renderAllWho();
        renderPeople();
      });
      L.mod.onValue(L.mod.ref(L.db, base + '/names'), function (sn) {
        LIVE.people = sn.val() || {};
        renderPeople();
      });
      setInterval(renderPeople, 15000);
    }).catch(function (e) { console.warn('Night live names:', e); });
    // Giao diện câu hỏi dựng xong / đổi passage thì vẽ lại nhãn
    var origStart = window.startTest;
    if (typeof origStart === 'function' && !origStart.__nt) {
      var ws = function () { var o = origStart.apply(this, arguments); setTimeout(function () { wrapSlots(); renderAllWho(); }, 50); return o; };
      ws.__nt = true; window.startTest = ws;
    }
  }
  function sidFromUrl() { return new URLSearchParams(location.search).get('liveSession'); }
  function beginLive(sid) {
    if (!sid) return;
    if (LIVE.nick && LIVE.askedFor === sid) { startLive(sid); return; }
    LIVE.askedFor = sid;
    askNick(function () { startLive(sid); liveDb().then(function (L) { L.mod.set(L.mod.ref(L.db, 'liveSessions/' + sid + '/names/' + LIVE.cid), { n: LIVE.nick, t: Date.now() }).catch(function () {}); renderPeople(); }); });
  }
  // Người mở link làm chung: hỏi tên ngay. Giáo viên bấm "Tạo link làm chung": bộ có sẵn đổi URL -> bắt lúc đó.
  var origReplace = history.replaceState;
  history.replaceState = function () {
    var out = origReplace.apply(this, arguments);
    try { var sid = sidFromUrl(); if (sid && sid !== LIVE.sid && sid !== LIVE.askedFor) beginLive(sid); } catch (e) {}
    return out;
  };
  function initLive() { var sid = sidFromUrl(); if (sid) beginLive(sid); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLive); else initLive();

  // =====================================================================
  // 🏁 THI ĐUA: mỗi bạn TỰ LÀM bài của mình (không đè ô của nhau), nhưng thấy bạn khác đã điền
  // những câu nào (chấm tên cạnh từng câu + bảng ô số). Giáo viên bấm "Hiện đáp án" thì mới thấy đáp án.
  // Link: ?room=ID (học sinh) · ?room=ID&hk=KHOÁ (giáo viên điều khiển). Dữ liệu: liveSessions/ID/...
  // =====================================================================
  var ROOM = { id: null, host: false, meta: {}, players: {}, last: '', panelOpen: true };
  var ROOM_TTL = 1 * 24 * 60 * 60 * 1000;   // phòng Thi đua tự xoá sau 1 ngày
  // Dọn phòng quá hạn: danh sách phòng nằm ở liveSessions/_rooms (nhỏ, đọc nhanh), mỗi lần giáo viên tạo phòng mới thì quét 1 lượt
  function sweepRooms(L) {
    var now = Date.now();
    return L.mod.get(L.mod.ref(L.db, 'liveSessions/_rooms')).then(function (sn) {
      var all = sn.val() || {};
      Object.keys(all).forEach(function (rid) {
        if (now - (Number(all[rid]) || 0) > ROOM_TTL) {
          L.mod.remove(L.mod.ref(L.db, 'liveSessions/' + rid)).catch(function () {});
          L.mod.remove(L.mod.ref(L.db, 'liveSessions/_rooms/' + rid)).catch(function () {});
        }
      });
    }).catch(function () {});
  }
  function esc2(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function totalQ() {
    var t = Number(g('TOTAL_QUESTIONS')) || 0;
    if (!t) { var rs = ranges(); t = rs.length ? rs[rs.length - 1][1] : 0; }
    return t;
  }
  function initials(n) { var w = String(n || '?').trim().split(/\s+/); return (w.length > 1 ? w[w.length - 1][0] : w[0][0] || '?').toUpperCase(); }
  function roomCss() {
    if (document.getElementById('nt-room-css')) return;
    var st = document.createElement('style'); st.id = 'nt-room-css';
    st.textContent =
      '.nt-rm{display:inline-flex;flex-wrap:wrap;align-items:center;gap:3px;margin-left:6px;vertical-align:middle;font:600 11px/1.5 system-ui,-apple-system,sans-serif;}' +
      '.nt-rm.corner{position:absolute;top:6px;right:8px;margin:0;justify-content:flex-end;max-width:60%;}' +
      '.nt-rm-d{width:18px;height:18px;border-radius:999px;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:800;cursor:default;animation:ntPop .25s ease;}' +
      '.nt-rm-a{display:inline-flex;align-items:center;gap:4px;padding:1px 7px 1px 2px;border-radius:999px;background:#f3f4f6;color:#222;border:1px solid #e5e7eb;max-width:220px;}' +
      '.nt-rm-a b{width:16px;height:16px;border-radius:999px;color:#fff;font-size:10px;display:inline-flex;align-items:center;justify-content:center;flex:none;}' +
      '.nt-rm-a span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;}' +
      '#nt-room-panel{position:fixed;left:12px;bottom:12px;z-index:99990;width:min(340px,calc(100vw - 24px));max-height:min(60vh,520px);display:flex;flex-direction:column;background:#fff;border:1px solid #e3e3e8;border-radius:16px;box-shadow:0 16px 40px rgba(0,0,0,.18);font:13.5px/1.45 system-ui,-apple-system,sans-serif;color:#222;overflow:hidden;}' +
      '#nt-room-panel.min .nt-rp-b,#nt-room-panel.min .nt-rp-host{display:none;}' +
      '.nt-rp-h{display:flex;align-items:center;gap:8px;padding:10px 12px;background:linear-gradient(90deg,#fff7ed,#fff);border-bottom:1px solid #f1f1f4;cursor:pointer;font-weight:800;}' +
      '.nt-rp-h small{font-weight:600;color:#888;}' +
      '.nt-rp-h .tg{margin-left:auto;color:#999;font-size:12px;}' +
      '.nt-rp-host{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;border-bottom:1px solid #f1f1f4;background:#fafafa;}' +
      '.nt-rp-host button{border:1.5px solid #f59e0b;background:#fff7ed;color:#b45309;border-radius:999px;padding:4px 11px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;}' +
      '.nt-rp-host button.on{background:#f59e0b;color:#fff;}' +
      '.nt-rp-host .lk{font-size:11.5px;color:#888;}' +
      '.nt-rp-b{overflow-y:auto;padding:4px 12px 10px;}' +
      '.nt-rp-row{padding:7px 0;border-top:1px solid #f3f3f6;}' +
      '.nt-rp-row:first-child{border-top:0;}' +
      '.nt-rp-row.away{opacity:.45;}' +
      '.nt-rp-top{display:flex;align-items:center;gap:7px;}' +
      '.nt-rp-n{flex:1;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.nt-rp-n i{font-weight:500;color:#999;}' +
      '.nt-rp-c{font-size:12px;font-weight:800;color:#555;}' +
      '.nt-rp-g{display:flex;flex-wrap:wrap;gap:2px;margin-top:5px;}' +
      '.nt-rp-g span{width:17px;height:15px;border-radius:3px;background:#f0f0f3;color:#aaa;font-size:9px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;}' +
      '.nt-rp-g span.f{color:#fff;}' +
      '.nt-rp-e{color:#999;font-size:12.5px;padding:8px 0;}' +
      '#nt-room-modal{position:fixed;inset:0;background:rgba(20,20,30,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;}' +
      '#nt-room-box{background:#fff;border-radius:16px;padding:22px;max-width:460px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.25);}' +
      '#nt-room-box h3{margin:0 0 6px;font-size:18px;}' +
      '#nt-room-box p{margin:0 0 12px;font-size:13.5px;color:#555;line-height:1.55;}' +
      '#nt-room-box .row{display:flex;gap:6px;margin-bottom:10px;}' +
      '#nt-room-box input{flex:1;min-width:0;padding:8px 10px;border:2px solid #e5e7eb;border-radius:10px;font-size:13px;}' +
      '#nt-room-box button{border:0;border-radius:10px;padding:9px 14px;font-weight:800;font-size:14px;cursor:pointer;background:#f59e0b;color:#fff;}' +
      '#nt-room-box button.ghost{background:#f3f4f6;color:#444;}' +
      '#nt-room-box label{display:block;font-size:12px;font-weight:800;color:#777;margin:4px 0 4px;}';
    document.head.appendChild(st);
  }
  function rid6() { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', o = ''; for (var i = 0; i < 6; i++) o += c[Math.floor(Math.random() * c.length)]; return o; }
  function roomUrl(id, hk) { var u = new URL(location.href); u.searchParams.delete('liveSession'); u.searchParams.delete('hk'); u.searchParams.set('room', id); if (hk) u.searchParams.set('hk', hk); return u.toString(); }

  // Nút "🏁 Thi đua" cạnh nút "🔴 Làm chung" có sẵn
  function addRoomButton() {
    if (document.getElementById('nt-room-btn')) return;
    var anchor = document.querySelector('[onclick*="toggleLiveSessionBox"]');
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'nt-room-btn'; b.className = anchor ? anchor.className : 'nav-btn';
    b.textContent = '🏁 Thi đua';
    b.title = 'Mỗi bạn tự làm bài của mình, cùng thấy nhau đã làm tới câu nào';
    b.addEventListener('click', openRoomModal);
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(b, anchor.nextSibling);
    else { var hr = document.querySelector('.header-right'); if (hr) hr.insertBefore(b, hr.firstChild); }
  }
  function openRoomModal() {
    roomCss();
    var ov = document.createElement('div'); ov.id = 'nt-room-modal';
    if (ROOM.id) {
      var hk = ROOM.meta.hostKey;
      ov.innerHTML = '<div id="nt-room-box"><h3>🏁 Phòng thi đua ' + esc2(ROOM.id) + '</h3>' +
        '<label>Link gửi học sinh</label><div class="row"><input readonly value="' + esc2(roomUrl(ROOM.id)) + '"><button data-cp="0">Copy</button></div>' +
        (ROOM.host && hk ? '<label>Link cho giáo viên theo dõi (đừng gửi học sinh)</label><div class="row"><input readonly value="' + esc2(roomUrl(ROOM.id, hk)) + '"><button data-cp="1" class="ghost">Copy</button></div>' : '') +
        '<div class="row" style="justify-content:flex-end"><button class="ghost" data-x>Đóng</button></div></div>';
    } else {
      ov.innerHTML = '<div id="nt-room-box"><h3>🏁 Làm thi đua</h3>' +
        '<p>Mỗi bạn <b>tự làm bài của mình</b> (không ai đè đáp án của ai). Cạnh mỗi câu hiện chấm tên các bạn đã điền câu đó, và bảng bên trái cho thấy từng bạn đang làm tới câu nào — <b>không thấy đáp án</b> cho tới khi giáo viên bấm “👁 Hiện đáp án”.</p>' +
        '<div class="row" style="justify-content:flex-end"><button class="ghost" data-x>Huỷ</button><button data-new>Tạo phòng</button></div></div>';
    }
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-x]')) { ov.remove(); return; }
      var cp = e.target.closest('[data-cp]');
      if (cp) { var inp = cp.parentNode.querySelector('input'); inp.select(); try { navigator.clipboard.writeText(inp.value); } catch (er) {} cp.textContent = '✔'; setTimeout(function () { cp.textContent = 'Copy'; }, 1200); return; }
      if (e.target.closest('[data-new]')) {
        var id = 'R' + rid6(), hk2 = rid6() + rid6();
        e.target.disabled = true; e.target.textContent = 'Đang tạo...';
        liveDb().then(function (L) {
          sweepRooms(L);
          L.mod.set(L.mod.ref(L.db, 'liveSessions/_rooms/' + id), Date.now()).catch(function () {});
          return L.mod.set(L.mod.ref(L.db, 'liveSessions/' + id + '/meta'), { kind: 'room', createdAt: Date.now(), title: document.title || '', reveal: false, hostKey: hk2 });
        }).then(function () {
          try { localStorage.setItem('nightRoomHost_' + id, hk2); } catch (er) {}
          history.replaceState(null, '', roomUrl(id, hk2));
          ov.remove();
          joinRoom(id, hk2);
          setTimeout(openRoomModal, 400);
        }).catch(function (er) { alert('Không tạo được phòng: ' + er.message); e.target.disabled = false; e.target.textContent = 'Tạo phòng'; });
      }
    });
  }

  function myAnswers() {
    var n = totalQ(), out = {}, cnt = 0;
    for (var q = 1; q <= n; q++) { var v = answerOf(q); if (v) { out[q] = String(v).slice(0, 80); cnt++; } }
    return { a: out, c: cnt };
  }
  function joinRoom(id, hk) {
    if (ROOM.id) return;
    ROOM.id = id;
    roomCss(); injectLiveCss();
    liveDb().then(function (L) {
      var base = 'liveSessions/' + id;
      return L.mod.get(L.mod.ref(L.db, base + '/meta')).then(function (sn) {
        ROOM.meta = sn.val() || {};
        if (!ROOM.meta.createdAt || Date.now() - ROOM.meta.createdAt > ROOM_TTL) {
          // phòng không có hoặc đã quá hạn (1 ngày) -> xoá luôn, báo cho người mở link
          if (ROOM.meta.createdAt) { L.mod.remove(L.mod.ref(L.db, base)).catch(function () {}); L.mod.remove(L.mod.ref(L.db, 'liveSessions/_rooms/' + id)).catch(function () {}); }
          ROOM.id = null;
          roomCss();
          var ov = document.createElement('div'); ov.id = 'nt-room-modal';
          ov.innerHTML = '<div id="nt-room-box"><h3>⏰ Phòng thi đua đã hết hạn</h3><p>Phòng thi đua chỉ giữ 1 ngày nên đã tự xoá. Nhờ giáo viên tạo phòng mới và gửi lại link nhé. Bạn vẫn có thể tự làm bài như bình thường.</p><div class="row" style="justify-content:flex-end"><button data-x>OK</button></div></div>';
          ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-x]')) ov.remove(); });
          document.body.appendChild(ov);
          return;
        }
        var saved = null; try { saved = localStorage.getItem('nightRoomHost_' + id); } catch (e) {}
        ROOM.host = !!ROOM.meta.hostKey && (hk === ROOM.meta.hostKey || saved === ROOM.meta.hostKey);
        var go = function () { startRoom(L, base); };
        if (ROOM.host) go(); else askNick(go, true);
      });
    }).catch(function (e) { console.warn('Night room:', e); });
  }
  function startRoom(L, base) {
    var meRef = L.mod.ref(L.db, base + '/players/' + LIVE.cid);
    function push(force) {
      if (ROOM.host) return;   // giáo viên chỉ theo dõi
      var m = myAnswers(), sig = JSON.stringify(m.a) + (ROOM.done ? '1' : '');
      if (!force && sig === ROOM.last) return;
      ROOM.last = sig;
      L.mod.set(meRef, { n: LIVE.nick, a: m.a, c: m.c, total: totalQ(), t: Date.now(), done: !!ROOM.done }).catch(function () {});
    }
    ROOM.push = push;
    if (!ROOM.host) {
      L.mod.onValue(L.mod.ref(L.db, '.info/connected'), function (sn) { if (sn.val() === true) push(true); });
      setInterval(function () { push(false); }, 1200);
      setInterval(function () { push(true); }, 30000);   // nhịp tim: còn trong phòng
      ['submitTest', 'saveProgressRecord'].forEach(function (fn) {
        var o = window[fn]; if (typeof o !== 'function' || o.__ntRoom) return;
        var w = function () { var r = o.apply(this, arguments); ROOM.done = true; push(true); return r; }; w.__ntRoom = true; window[fn] = w;
      });
    }
    // Thi đua: tô màu / gạch chân / ghi chú là RIÊNG từng người (không gửi lên phòng) -> không gọi setupRoomAnnotations
    L.mod.onValue(L.mod.ref(L.db, base + '/meta'), function (sn) { ROOM.meta = sn.val() || ROOM.meta; renderRoom(); });
    L.mod.onValue(L.mod.ref(L.db, base + '/players'), function (sn) { ROOM.players = sn.val() || {}; renderRoom(); });
    setInterval(renderRoom, 20000);
    renderRoom();
  }
  // Tô màu / gạch chân / gạch ngang / ghi chú trên bài đọc: DÙNG CHUNG cho cả phòng (đáp án thì riêng).
  // Rê chuột vào chỗ được tô sẽ hiện tên người tô. Dựa trên 2 hook có sẵn của đề: __onAnnotCreate/__onAnnotRemove.
  ROOM.ann = {};
  var ANN_LABEL = { highlight: 'tô màu', underline: 'gạch chân', strike: 'gạch ngang', note: 'ghi chú' };
  function tagAnn(id) {
    var d = ROOM.ann[id]; if (!d) return;
    var who = d.c === LIVE.cid ? 'Bạn' : (d.by || 'Ai đó');
    document.querySelectorAll('[data-annot-id="' + id + '"]').forEach(function (el) {
      el.title = who + ' · ' + (ANN_LABEL[d.type] || 'đánh dấu') + (d.type === 'note' && d.extra ? ': ' + d.extra : '');
      el.style.cursor = 'help';
    });
  }
  function replayAllAnn() {
    Object.keys(ROOM.ann).forEach(function (id) {
      var d = ROOM.ann[id];
      if (d.c !== LIVE.cid && typeof window.__replayAnnotCreate === 'function') { try { window.__replayAnnotCreate(id, d.type, d.passageId, d.start, d.end, d.extra); } catch (e) {} }
      tagAnn(id);
    });
  }
  ROOM.replayAnn = replayAllAnn;
  function setupRoomAnnotations(L, base) {
    var annRef = L.mod.ref(L.db, base + '/annotations');
    window.__onAnnotCreate = function (id, type, passageId, start, end, extra) {
      var d = { type: type, passageId: passageId, start: start, end: end, extra: extra === undefined ? null : extra, by: ROOM.host ? 'Giáo viên' : (LIVE.nick || ''), c: LIVE.cid, ts: Date.now() };
      ROOM.ann[id] = d;
      L.mod.set(L.mod.child(annRef, id), d).catch(function () {});
      setTimeout(function () { tagAnn(id); }, 30);
    };
    window.__onAnnotRemove = function (id) {
      delete ROOM.ann[id];
      L.mod.remove(L.mod.child(annRef, id)).catch(function () {});
    };
    L.mod.onValue(annRef, function (sn) {
      var all = sn.val() || {};
      Object.keys(ROOM.ann).forEach(function (id) {
        if (!all[id]) { delete ROOM.ann[id]; if (typeof window.__replayAnnotRemove === 'function') { try { window.__replayAnnotRemove(id); } catch (e) {} } }
      });
      Object.keys(all).forEach(function (id) { ROOM.ann[id] = all[id]; });
      replayAllAnn();
    });
  }
  function showAnswers() { return ROOM.host || !!ROOM.meta.reveal; }
  function playerList() {
    var now = Date.now(), list = [];
    Object.keys(ROOM.players).forEach(function (cid) {
      var p = ROOM.players[cid]; if (!p || !p.n) return;
      list.push({ cid: cid, n: p.n, a: p.a || {}, c: p.c || 0, done: !!p.done, away: now - (p.t || 0) > 90000, me: cid === LIVE.cid });
    });
    list.sort(function (x, y) { return (y.me - x.me) || (y.done - x.done) || (y.c - x.c) || x.n.localeCompare(y.n); });
    return list;
  }
  function renderRoom() {
    if (!ROOM.id) return;
    var list = playerList(), total = totalQ();
    // --- bảng bên trái ---
    var pn = document.getElementById('nt-room-panel');
    if (!pn) {
      pn = document.createElement('div'); pn.id = 'nt-room-panel'; document.body.appendChild(pn);
      pn.addEventListener('click', function (e) {
        if (e.target.closest('.nt-rp-h')) { ROOM.panelOpen = !ROOM.panelOpen; pn.classList.toggle('min', !ROOM.panelOpen); return; }
        if (e.target.closest('[data-rv]')) { liveDb().then(function (L) { L.mod.set(L.mod.ref(L.db, 'liveSessions/' + ROOM.id + '/meta/reveal'), !ROOM.meta.reveal); }); return; }
        if (e.target.closest('[data-lk]')) { openRoomModal(); }
      });
    }
    var others = list.filter(function (p) { return !p.me; });
    pn.innerHTML = '<div class="nt-rp-h">🏁 Thi đua <small>· ' + list.length + ' bạn · phòng ' + esc2(ROOM.id) + '</small><span class="tg">' + (ROOM.panelOpen ? '▾ thu gọn' : '▸ mở') + '</span></div>' +
      (ROOM.host ? '<div class="nt-rp-host"><button data-rv class="' + (ROOM.meta.reveal ? 'on' : '') + '">👁 Hiện đáp án cho học sinh: ' + (ROOM.meta.reveal ? 'BẬT' : 'TẮT') + '</button><button data-lk>🔗 Link</button><span class="lk">Giáo viên luôn thấy đáp án</span></div>' : '') +
      '<div class="nt-rp-b">' + (list.length ? list.map(function (p) {
        var col = nickColor(p.n), cells = '';
        for (var q = 1; q <= total; q++) cells += '<span class="' + (p.a[q] ? 'f' : '') + '"' + (p.a[q] ? ' style="background:' + col + '"' : '') + '>' + q + '</span>';
        return '<div class="nt-rp-row' + (p.away ? ' away' : '') + '"><div class="nt-rp-top"><span class="nt-pp-dot" style="background:' + col + '"></span><span class="nt-rp-n">' + esc2(p.n) + (p.me ? ' <i>(bạn)</i>' : '') + (p.away ? ' <i>(đã rời)</i>' : '') + '</span>' +
          (p.done ? '🏁 ' : '') + '<span class="nt-rp-c">' + p.c + '/' + total + '</span></div><div class="nt-rp-g">' + cells + '</div></div>';
      }).join('') : '<div class="nt-rp-e">Chưa có bạn nào vào phòng. Gửi link cho học sinh nhé.</div>') + '</div>';
    pn.classList.toggle('min', !ROOM.panelOpen);
    // --- chấm tên / đáp án cạnh từng câu ---
    var reveal = showAnswers();
    for (var q = 1; q <= total; q++) {
      var who = others.filter(function (p) { return p.a[q]; });
      var old = document.querySelector('.nt-rm[data-q="' + q + '"]');
      if (!who.length) { if (old) old.remove(); continue; }
      var hst = hostFor(String(q)); if (!hst) continue;
      var box = old || document.createElement('span');
      box.className = 'nt-rm' + (hst.corner ? ' corner' : '');
      box.setAttribute('data-q', q);
      box.innerHTML = reveal
        ? who.map(function (p) { return '<span class="nt-rm-a" title="' + esc2(p.n) + '"><b style="background:' + nickColor(p.n) + '">' + esc2(initials(p.n)) + '</b><span>' + esc2(p.a[q]) + '</span></span>'; }).join('')
        : who.slice(0, 8).map(function (p) { return '<span class="nt-rm-d" style="background:' + nickColor(p.n) + '" title="' + esc2(p.n) + ' đã làm câu này">' + esc2(initials(p.n)) + '</span>'; }).join('') + (who.length > 8 ? '<span class="nt-rp-c">+' + (who.length - 8) + '</span>' : '');
      if (hst.inside) { if (box.parentNode !== hst.el) hst.el.appendChild(box); }
      else if (hst.corner) { hst.el.classList.add('nt-who-host'); if (box.parentNode !== hst.el) hst.el.appendChild(box); }
      else if (box.previousSibling !== hst.el) hst.el.parentNode.insertBefore(box, hst.el.nextSibling);
    }
  }
  function initRoom() {
    var ps = new URLSearchParams(location.search);
    if (ps.get('liveSession')) return;          // đang ở chế độ "Làm chung" cũ
    addRoomButton();
    var id = ps.get('room');
    if (id && /^R[A-Z0-9]{6}$/.test(id)) joinRoom(id, ps.get('hk') || '');
    // giao diện câu hỏi dựng xong (bấm Bắt đầu) / đổi passage -> vẽ lại chấm
    var o = window.startTest;
    if (typeof o === 'function' && !o.__ntRoom) { var w = function () { var r = o.apply(this, arguments); setTimeout(function () { renderRoom(); if (ROOM.replayAnn) ROOM.replayAnn(); }, 80); return r; }; w.__ntRoom = true; window.startTest = w; }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initRoom); else initRoom();
})();
