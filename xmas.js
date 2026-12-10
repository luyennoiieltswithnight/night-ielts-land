/* Night IELTS · Giáng sinh (tự bật 01/12 → 01/01). Chỉ THÊM lớp trang trí lên trên, không đổi màu / bố cục của web:
   tuyết rơi, dây đèn trên đầu trang, tuyết đọng trên các ô, sticker Irasutoya (ông già Noel, cây thông).
   Trang làm bài thì nhẹ hơn (ít tuyết, không dây đèn) để không rối mắt. Nút bông tuyết góc trái để tắt / bật. */
(function () {
  if (window.__nvXmas) return; window.__nvXmas = 1;
  try { if (window.self !== window.top) return; } catch (e) { return; }
  var now = new Date(), m = now.getMonth(), d = now.getDate();
  var forced = /[?&]xmas=1/.test(location.search);
  if (!forced && !((m === 11) || (m === 0 && d <= 1))) return;
  var OFF_KEY = 'nvXmasOff';
  function isOff() { try { return localStorage.getItem(OFF_KEY) === '1'; } catch (e) { return false; } }
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var path = location.pathname;
  var HOME = /^\/(index\.html)?$/.test(path);
  var STUDY = !!document.querySelector('script[src*="test-theme.js"],script[src*="night-engine.js"]') || /speaking-run|chinhta|luyen-phan|phatam/.test(path);
  var IRA = '/khoahoc/img/ira/';

  var css = '' +
    '#nvx-snow{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147482000}' +
    '#nvx-lights{position:absolute;left:0;top:0;width:100%;height:30px;pointer-events:none;z-index:2147481000;overflow:hidden}' +
    '#nvx-lights svg{display:block;width:100%;height:30px}' +
    '#nvx-lights .b{animation:nvxTw 2.4s ease-in-out infinite}#nvx-lights .b:nth-child(3n){animation-delay:.8s}#nvx-lights .b:nth-child(3n+1){animation-delay:1.6s}' +
    '@keyframes nvxTw{0%,100%{opacity:1}50%{opacity:.35}}' +
    '.nvx-cap{position:absolute;left:12px;right:12px;top:-10px;height:22px;pointer-events:none;z-index:4;' +
    'background:url("data:image/svg+xml,' + encodeURIComponent(capSvg()) + '") repeat-x left top/120px 22px;filter:drop-shadow(0 1px 1.5px rgba(90,115,160,.35))}' +
    '.nvx-cap.in{top:0;left:8px;right:8px}' +
    '#nvx-santa{position:fixed;right:-10px;bottom:24vh;width:86px;pointer-events:none;z-index:2147481500;transform-origin:100% 100%;animation:nvxPeek 5s ease-in-out infinite;transition:opacity .6s}' +
    '#nvx-santa img{width:100%;display:block;filter:drop-shadow(0 4px 8px rgba(0,0,0,.15))}' +
    '@keyframes nvxPeek{0%,100%{transform:translateX(18px) rotate(-8deg)}50%{transform:translateX(0) rotate(-3deg)}}' +
    '#nvx-tog{position:fixed;left:12px;bottom:64px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(148,163,184,.35);background:rgba(255,255,255,.9);' +
    'box-shadow:0 4px 14px rgba(15,23,42,.14);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2147482500;padding:0;-webkit-tap-highlight-color:transparent}' +
    '#nvx-tog svg{width:18px;height:18px}#nvx-tog.off{opacity:.55}' +
    '.nvx-hero-santa{position:absolute;bottom:16px;left:190px;width:96px;pointer-events:none;z-index:5;transform:rotate(-4deg);filter:drop-shadow(0 6px 10px rgba(0,0,0,.18))}' +
    '.nvx-tree{position:absolute;top:10px;right:14px;width:58px;pointer-events:none;z-index:5;filter:drop-shadow(0 4px 8px rgba(0,0,0,.15))}' +
    '.nvx-chip{background:linear-gradient(90deg,#D62F3A,#1F8A4C)!important;color:#fff!important;border-color:transparent!important}' +
    '@media (max-width:640px){#nvx-santa{width:52px;bottom:16vh}.nvx-hero-santa{display:none}#nvx-lights,#nvx-lights svg{height:20px}.nvx-tree{width:48px;top:10px}}' +
    '@media print{#nvx-snow,#nvx-lights,.nvx-cap,#nvx-santa,#nvx-tog,.nvx-hero-santa,.nvx-tree{display:none!important}}';

  function capSvg() {   // một đoạn tuyết đọng 120x22: lớp tuyết dày + vài giọt rủ xuống
    return '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="22" viewBox="0 0 120 22">' +
      '<path fill="#fff" d="M0 9 C8 2 18 2 26 7 C34 1 46 1 54 6 C62 0 76 1 84 7 C92 2 104 2 112 6 C116 4 119 5 120 9 L120 12 C112 12 108 13 104 13 C102 13 101 19 98 19 C95 19 95 13 91 13 L66 13 C63 13 63 16 60 16 C57 16 57 13 54 13 L30 13 C27 13 27 21 23 21 C19 21 20 13 16 13 L0 12 Z"/>' +
      '<path fill="#E6EEF9" d="M0 12 L16 13 C20 13 19 21 23 21 C27 21 27 13 30 13 L54 13 C57 13 57 16 60 16 C63 16 63 13 66 13 L91 13 C95 13 95 19 98 19 C101 19 102 13 104 13 C108 13 112 12 120 12 L120 13 C112 13 108 14 105 14 C103 14 102 20 98 20 C94 20 94 14 91 14 L66 14 C64 14 63 17 60 17 C57 17 56 14 54 14 L30 14 C28 14 27 22 23 22 C19 22 19 14 16 14 L0 13 Z"/></svg>';
  }

  var built = [];
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; return e; }

  /* ---------- Sticker Irasutoya: lấy ông già Noel + cây thông từ irasutoya.com (nhớ 2 tuần), lỗi thì dùng hình có sẵn ---------- */
  function ira(q, re) {
    return new Promise(function (res) {
      var cb = '__nvxIra' + Math.floor(Math.random() * 1e9), s = document.createElement('script');
      var t = setTimeout(function () { done(); res(''); }, 7000);
      function done() { clearTimeout(t); try { delete window[cb]; } catch (e) { window[cb] = undefined; } s.remove(); }
      window[cb] = function (j) {
        done();
        var es = (j && j.feed && j.feed.entry) || [], pick = '';
        for (var i = 0; i < es.length && !pick; i++) {
          var ti = (es[i].title && es[i].title.$t) || '', th = es[i]['media$thumbnail'];
          if (th && re.test(ti) && !/(白黒|線画|文字|イラスト集|ぬりえ|塗り絵)/.test(ti)) pick = th.url.replace(/\/s72-c\//, '/s400/').replace(/=s72-c$/, '=s400');
        }
        res(pick);
      };
      s.onerror = function () { done(); res(''); };
      s.src = 'https://www.irasutoya.com/feeds/posts/summary?alt=json-in-script&max-results=15&q=' + encodeURIComponent(q) + '&callback=' + cb;
      document.head.appendChild(s);
    });
  }
  function stickers() {
    var c = null; try { c = JSON.parse(localStorage.getItem('nvXmasImg') || 'null'); } catch (e) {}
    if (c && c.t > Date.now() - 14 * 864e5 && c.santa) return Promise.resolve(c);
    return Promise.all([ira('サンタクロース', /サンタ/), ira('クリスマスツリー', /ツリー/)]).then(function (a) {
      var o = { santa: a[0], tree: a[1], t: Date.now() };
      if (o.santa) try { localStorage.setItem('nvXmasImg', JSON.stringify(o)); } catch (e) {}
      return o;
    });
  }
  function img(src, fb, cls) {
    var i = new Image(); i.alt = ''; i.setAttribute('aria-hidden', 'true'); i.decoding = 'async'; if (cls) i.className = cls;
    i.src = src || fb; i.onerror = function () { if (fb && i.src.indexOf(fb) < 0) i.src = fb; else i.remove(); };
    return i;
  }

  /* ---------- Tuyết rơi ---------- */
  var snow = null;
  function startSnow() {
    if (RM) return;
    var cv = el('canvas', { id: 'nvx-snow', 'aria-hidden': 'true' }); document.body.appendChild(cv); built.push(cv);
    var ctx = cv.getContext('2d'), W = 0, H = 0, R = Math.min(1.5, window.devicePixelRatio || 1), fl = [], raf = 0, last = 0;
    var small = innerWidth < 640, N = STUDY ? (small ? 8 : 14) : (small ? 28 : (HOME ? 60 : 42));
    function size() { W = innerWidth; H = innerHeight; cv.width = W * R; cv.height = H * R; ctx.setTransform(R, 0, 0, R, 0, 0); }
    function mk(top) { var r = Math.random() * (STUDY ? 1.8 : 2.6) + 1.2; return { x: Math.random() * W, y: top ? -10 : Math.random() * H, r: r, v: (STUDY ? 0.25 : 0.35) + r * 0.18, sw: Math.random() * 6.28, sp: 0.004 + Math.random() * 0.01, o: 0.55 + Math.random() * 0.4 }; }
    size(); for (var i = 0; i < N; i++) fl.push(mk(false));
    addEventListener('resize', size);
    function frame(t) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(3, last ? (t - last) / 16.7 : 1); last = t;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < fl.length; i++) {
        var f = fl[i]; f.sw += f.sp * dt; f.y += f.v * dt; f.x += Math.sin(f.sw) * 0.4 * dt;
        if (f.y > H + 10) { fl[i] = mk(true); continue; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283);
        ctx.fillStyle = 'rgba(255,255,255,' + f.o + ')'; ctx.fill();
        ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(140,165,205,' + (f.o * 0.55) + ')'; ctx.stroke();   // viền xanh nhạt để thấy được trên nền trắng
      }
    }
    raf = requestAnimationFrame(frame);
    var vis = function () { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && cv.isConnected) { last = 0; raf = requestAnimationFrame(frame); } };
    document.addEventListener('visibilitychange', vis);
    snow = { stop: function () { cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); } };
  }

  /* ---------- Dây đèn đầu trang ---------- */
  function lights() {
    if (STUDY) return;
    var seg = 150, n = Math.ceil(Math.max(screen.width, innerWidth) / seg) + 1, cols = ['#E53E3E', '#F6C343', '#2F9E5B', '#3B82F6', '#EC4899'];
    var g = '', b = '';
    for (var i = 0; i < n; i++) {
      var x = i * seg; g += (i ? ' ' : 'M' + x + ' 2') + ' Q' + (x + seg / 2) + ' 22 ' + (x + seg) + ' 2';
      for (var k = 1; k <= 3; k++) {
        var tx = k / 4, px = x + seg * tx, py = 2 + 2 * tx * (1 - tx) * 20 * 1, c = cols[(i * 3 + k) % cols.length];
        b += '<g class="b"><rect x="' + (px - 2.5) + '" y="' + (py - 1) + '" width="5" height="4" rx="1" fill="#5B6472"/><ellipse cx="' + px + '" cy="' + (py + 8) + '" rx="5" ry="7" fill="' + c + '"/><ellipse cx="' + (px - 1.3) + '" cy="' + (py + 6) + '" rx="1.2" ry="2" fill="#fff" opacity=".6"/></g>';
      }
    }
    var w = el('div', { id: 'nvx-lights', 'aria-hidden': 'true' }, '<svg viewBox="0 0 ' + (n * seg) + ' 30" preserveAspectRatio="xMinYMin slice" style="width:' + (n * seg) + 'px"><path d="' + g + '" fill="none" stroke="#3F4A5A" stroke-width="1.4"/>' + b + '</svg>');
    var host = document.querySelector('.nv-frame');
    if (host) { if (getComputedStyle(host).position === 'static') { host.style.position = 'relative'; } w.style.borderRadius = 'inherit'; host.appendChild(w); } else {
      document.body.appendChild(w);
      var place = function () { if (!w.isConnected) return clearInterval(pt); var n = document.getElementById('ni-update-notice'); w.style.top = n ? (n.getBoundingClientRect().bottom + scrollY) + 'px' : '0'; };   // nằm dưới thanh thông báo, không đè chữ
      var pt = setInterval(place, 1500); place();
    }
    built.push(w);
  }

  /* ---------- Tuyết đọng trên các ô (card) ---------- */
  var capped = [];
  function caps() {
    var max = STUDY ? 3 : (HOME ? 14 : 8), have = document.querySelectorAll('.nvx-cap').length;
    if (have >= max) return;
    var all = document.body.querySelectorAll('div,section,article,aside,a,form'), cand = [];
    for (var i = 0; i < all.length && cand.length < 400; i++) {
      var e = all[i];
      if (e.querySelector(':scope > .nvx-cap') || e.closest('[role=dialog],.fixed,.nvx-skip,#nvx-lights,header,nav')) continue;
      var r = e.getBoundingClientRect();
      if (r.width < 200 || r.height < 90 || r.width > Math.min(900, innerWidth * 0.92) || r.height > innerHeight * 1.1) continue;
      var cs = getComputedStyle(e);
      if (parseFloat(cs.borderTopLeftRadius) < 14 || cs.position === 'fixed' || cs.position === 'sticky' || cs.display === 'none' || cs.visibility === 'hidden') continue;
      var bg = cs.backgroundColor, a = bg === 'transparent' ? 0 : (bg.match(/rgba?\(([^)]+)\)/) ? (bg.match(/rgba?\(([^)]+)\)/)[1].split(',')[3] === undefined ? 1 : parseFloat(bg.match(/rgba?\(([^)]+)\)/)[1].split(',')[3])) : 0);
      if (a < 0.5 && cs.backgroundImage === 'none') continue;
      cand.push({ e: e, r: r, cs: cs });
    }
    // bỏ ô nằm trong ô khác đã chọn: chỉ giữ ô ngoài cùng
    cand = cand.filter(function (c) { return !cand.some(function (o) { return o !== c && o.e.contains(c.e); }); });
    cand.sort(function (a, b) { return (a.r.top + scrollY) - (b.r.top + scrollY); });
    for (var j = 0; j < cand.length && have < max; j++) {
      var c = cand[j], e2 = c.e;
      if (c.cs.position === 'static') { if (e2.querySelector('.absolute,[style*="position:absolute"],[style*="position: absolute"]')) continue; e2.style.position = 'relative'; e2.__nvxPos = 1; }
      var hid = /(hidden|clip)/.test(c.cs.overflow + c.cs.overflowY);
      var cap = el('span', { 'class': 'nvx-cap' + (hid ? ' in' : ''), 'aria-hidden': 'true' });
      e2.insertBefore(cap, e2.firstChild); capped.push(e2); have++;
    }
  }

  /* ---------- Ông già Noel ló ra ở mép phải, cây thông + chữ Merry Christmas ở trang chủ ---------- */
  function decor() {
    stickers().then(function (s) {
      if (isOff()) return;
      var w = el('div', { id: 'nvx-santa', 'aria-hidden': 'true' }); w.appendChild(img(s.santa, IRA + 'christmas_party_animal_6025.webp'));
      document.body.appendChild(w); built.push(w);
      if (STUDY) setTimeout(function () { w.style.opacity = '0'; setTimeout(function () { w.remove(); }, 700); }, 9000);   // trang làm bài: chào rồi trốn đi
      if (HOME) {
        var hero = document.querySelector('.nv-hero');
        if (hero) { if (getComputedStyle(hero).position === 'static') hero.style.position = 'relative'; var hs = img(s.santa, IRA + 'christmas_family_6361.webp', 'nvx-hero-santa'); hero.appendChild(hs); built.push(hs); }
        var chips = document.querySelector('.nv-hero .chips');
        if (chips) { var ch = el('span', { 'class': 'nvx-chip' }, 'Merry Christmas'); chips.insertBefore(ch, chips.firstChild); built.push(ch); }
        var cr = document.querySelector('.nv-courses');
        if (cr) { if (getComputedStyle(cr).position === 'static') cr.style.position = 'relative'; var tr = img(s.tree, IRA + 'present_box_3084.webp', 'nvx-tree'); cr.appendChild(tr); built.push(tr); }
      }
    });
  }

  /* ---------- Nút tắt / bật ---------- */
  var FLAKE = '<svg viewBox="0 0 24 24" fill="none" stroke="#3B82F6" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10.5l1.1-3.5L1.6 6M20 10.5L18.9 7l3.5-1M4 13.5l1.1 3.5-3.5 1M20 13.5L18.9 17l3.5 1"/></svg>';
  function toggleBtn() {
    var b = el('button', { id: 'nvx-tog', type: 'button', 'aria-label': 'Tắt / bật hiệu ứng Giáng sinh', title: 'Tắt / bật hiệu ứng Giáng sinh' }, FLAKE);
    b.classList.toggle('off', isOff());
    b.onclick = function () {
      var off = !isOff(); try { localStorage.setItem(OFF_KEY, off ? '1' : '0'); } catch (e) {}
      b.classList.toggle('off', off);
      if (off) teardown(); else start();
    };
    document.body.appendChild(b);
  }

  var timers = [];
  function start() {
    startSnow(); lights(); decor();
    [600, 2500, 5000, 9000, 14000, 20000, 30000, 45000].forEach(function (t) { timers.push(setTimeout(caps, t)); });
  }
  function teardown() {
    if (snow) { snow.stop(); snow = null; }
    timers.forEach(clearTimeout); timers = [];
    built.forEach(function (n) { try { n.remove(); } catch (e) {} }); built = [];
    document.querySelectorAll('.nvx-cap').forEach(function (n) { n.remove(); });
    capped.forEach(function (e) { if (e.__nvxPos) { e.style.position = ''; e.__nvxPos = 0; } }); capped = [];
  }

  function boot() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    toggleBtn();
    if (!isOff()) start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
