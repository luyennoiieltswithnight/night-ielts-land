/* Night IELTS · Bảng vẽ bằng ngón tay (giống trang đề Reading / Listening), dùng cho các khoá học (02/12).
   Bật: màn hình đứng yên, vẽ bằng ngón tay / bút, nét phát sáng, 5 màu, chỉnh cỡ nét (nhớ màu + cỡ). Tắt: xoá hết nét.
   Dùng: NightBoard.setup({ button:false, z:46, barLeft:16, barBottom:84 }); NightBoard.open() / close() / toggle() / undo().
   Mỗi lần bật/tắt phát sự kiện window 'nightboard' { detail: { on } }. */
(function () {
  if (window.NightBoard) return;
  var C = { button: true, z: 2147482000, barLeft: 78, barBottom: 20, keys: true };
  var ICON_PEN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z"/><path d="M14 7l3 3"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_UNDO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
  var COLORS = ['#FFE14D', '#4DE8FF', '#FF5CC8', '#7CFF6B', '#FFFFFF'], COLOR = COLORS[0];
  try { if (COLORS.indexOf(localStorage.getItem('nvBoardColor')) >= 0) COLOR = localStorage.getItem('nvBoardColor'); } catch (e) {}
  function mkCss() { return '#nv-board{position:fixed;inset:0;z-index:' + C.z + ';touch-action:none;cursor:crosshair;background:rgba(15,15,30,.04)}' +
    '#nv-board canvas{position:absolute;inset:0;width:100%;height:100%}' +
    '#nv-pen-boot{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:' + (C.z + 1) + ';width:52px;height:52px;border-radius:999px;border:0;background:#fff;color:#6C70DC;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 28px -8px rgba(36,36,42,.45);touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '#nv-pen-boot.on{background:#24242A;color:#fff;box-shadow:0 0 0 3px rgba(108,112,220,.55),0 10px 28px -8px rgba(36,36,42,.6)}' +
    '#nv-pen-bar{position:fixed;left:' + C.barLeft + 'px;bottom:calc(' + C.barBottom + 'px + env(safe-area-inset-bottom));z-index:' + (C.z + 1) + ';display:none;align-items:center;gap:8px;background:#24242A;border-radius:999px;padding:6px 10px;box-shadow:0 10px 28px -10px rgba(0,0,0,.6)}' +
    '#nv-pen-bar.on{display:flex}#nv-pen-bar button{width:32px;height:32px;border-radius:999px;border:0;cursor:pointer;padding:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '#nv-pen-bar .c.sel{outline:3px solid #fff;outline-offset:2px}#nv-pen-bar .u{background:#3A3A44;color:#fff;display:flex;align-items:center;justify-content:center;margin-left:4px}' +
    '#nv-pen-bar .dot{width:30px;height:30px;display:flex;align-items:center;justify-content:center;flex:none}#nv-pen-bar .dot i{display:block;border-radius:50%}' +
    '#nv-pen-bar input[type=range]{width:130px;height:30px;margin:0;-webkit-appearance:none;appearance:none;background:transparent;touch-action:none}' +
    '#nv-pen-bar input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:6px;background:#4A4A57}#nv-pen-bar input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;border-radius:50%;background:#FFE14D;margin-top:-9px;box-shadow:0 0 8px #FFE14D}' +
    'html.nv-board-on,html.nv-board-on body{overscroll-behavior:none}'; }
  var on = false, board = null, cv = null, ctx = null, lv = null, lctx = null, raf = 0, dpr = 1, W = 0, H = 0, strokes = [], cur = null, btn, bar;
  var penW = 3; try { penW = Math.max(1, Math.min(12, parseFloat(localStorage.getItem('nvBoardSize')) || 3)); } catch (e) {}   // cỡ nét, nhớ cho lần sau
  function path(c, pts) {   // 1 đường liền, làm mượt bằng đường cong qua trung điểm
    c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 1) { c.lineTo(pts[0].x + 0.1, pts[0].y + 0.1); return; }
    for (var i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
    c.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }
  function paintStroke(c, st) {   // 2 lớp: quầng sáng màu bên ngoài + lõi sáng bên trong
    if (!st.pts.length) return;
    c.lineCap = 'round'; c.lineJoin = 'round';
    path(c, st.pts);
    var w = st.w;   // cỡ nét (đã chia theo mức zoom lúc vẽ -> trên màn hình luôn đúng cỡ đã chọn)
    c.save(); c.strokeStyle = st.c; c.globalAlpha = 0.85; c.lineWidth = w * 2.6; c.shadowColor = st.c; c.shadowBlur = w * 5 * st.k; c.stroke(); c.restore();
    c.save(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = w; c.shadowColor = st.c; c.shadowBlur = w * 1.6 * st.k; c.stroke(); c.restore();
  }
  function clear(c, el) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function redraw() { clear(ctx, cv); strokes.forEach(function (s) { if (s !== cur) paintStroke(ctx, s); }); }
  function live() { raf = 0; if (!lctx) return; clear(lctx, lv); if (cur) paintStroke(lctx, cur); }   // nét đang vẽ: vẽ lại cả nét mỗi khung hình -> liền, mượt
  /* Toạ độ: đo đúng khung bảng vẽ trên màn hình rồi quy đổi -> đang zoom (chụm 2 ngón) vẫn vẽ đúng chỗ ngón tay.
     (Trước: lấy kích cỡ cửa sổ, mà iPad đang zoom thì cửa sổ báo cỡ phần đang nhìn -> nét lệch.) */
  function pt(e) { var r = board.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / (r.width || 1), y: (e.clientY - r.top) * H / (r.height || 1) }; }
  function zoomK() { var r = board.getBoundingClientRect(); return (r.width / (W || 1)) * ((window.visualViewport && window.visualViewport.scale) || 1); }
  function size() {
    if (!cv) return;
    W = board.clientWidth || innerWidth; H = board.clientHeight || innerHeight;
    var sc = (window.visualViewport && window.visualViewport.scale) || 1;
    dpr = Math.min(4, (window.devicePixelRatio || 1) * Math.max(1, sc));
    var lim = 4096 / Math.max(W, H); if (dpr > lim) dpr = lim;   // giới hạn bộ nhớ canvas
    [cv, lv].forEach(function (el) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); });
    redraw(); live();
  }
  function open() {
    if (on) return; on = true;
    board = document.createElement('div'); board.id = 'nv-board';
    cv = document.createElement('canvas'); lv = document.createElement('canvas'); board.appendChild(cv); board.appendChild(lv); document.body.appendChild(board);
    ctx = cv.getContext('2d');
    try { lctx = lv.getContext('2d', { desynchronized: true }); } catch (e) { lctx = lv.getContext('2d'); }
    strokes = []; cur = null; size();
    var pid = null;
    board.addEventListener('pointerdown', function (e) {
      if (pid !== null) return;   // chỉ 1 ngón vẽ; ngón thứ 2 (tì tay) bỏ qua
      pid = e.pointerId; try { board.setPointerCapture(pid); } catch (er) {}
      e.preventDefault();
      var k = zoomK();
      cur = { c: COLOR, w: penW / k, k: 1, pts: [pt(e)] }; strokes.push(cur); live();
    });
    board.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pid || !cur) return;
      e.preventDefault();
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!evs.length) evs = [e];
      evs.forEach(function (v) { var q = pt(v), l = cur.pts[cur.pts.length - 1]; if (Math.abs(q.x - l.x) + Math.abs(q.y - l.y) > 0.4) cur.pts.push(q); });
      if (!raf) raf = requestAnimationFrame(live);
    });
    var up = function (e) { if (e.pointerId !== pid) return; pid = null; var st = cur; cur = null; if (st) paintStroke(ctx, st); live(); };
    board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
    ['touchstart', 'touchmove', 'gesturestart', 'gesturechange'].forEach(function (t) { board.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false }); });
    document.documentElement.classList.add('nv-board-on');
    try { window.dispatchEvent(new CustomEvent('nightboard', { detail: { on: true } })); } catch (e) {}
    btn.classList.add('on'); btn.innerHTML = ICON_X; btn.setAttribute('aria-label', 'Tắt bảng vẽ, xoá nét');
    bar.classList.add('on');
  }
  function close() {
    if (!on) return; on = false;
    if (board) board.remove(); board = cv = ctx = lv = lctx = null; strokes = []; cur = null;
    document.documentElement.classList.remove('nv-board-on');
    try { window.dispatchEvent(new CustomEvent('nightboard', { detail: { on: false } })); } catch (e) {}
    btn.classList.remove('on'); btn.innerHTML = ICON_PEN; btn.setAttribute('aria-label', 'Bật bảng vẽ');
    bar.classList.remove('on');
  }
  function undo() { if (!on || !strokes.length) return; strokes.pop(); redraw(); }
  function boot() {
    var st = document.createElement('style'); st.textContent = mkCss(); document.head.appendChild(st);
    btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'nv-pen-boot'; btn.title = 'Bảng vẽ (D)'; btn.innerHTML = ICON_PEN; btn.setAttribute('aria-label', 'Bật bảng vẽ');
    btn.setAttribute('data-nv-nopin', '1');
    btn.onclick = function () { if (on) close(); else open(); };
    bar = document.createElement('div'); bar.id = 'nv-pen-bar';
    bar.innerHTML = COLORS.map(function (c) { return '<button type="button" class="c' + (c === COLOR ? ' sel' : '') + '" data-c="' + c + '" style="background:' + c + ';box-shadow:0 0 10px ' + c + '" aria-label="Màu"></button>'; }).join('') +
      '<span class="dot"><i></i></span><input type="range" min="1" max="12" step="0.5" aria-label="Cỡ nét" value="' + penW + '">' +
      '<button type="button" class="u" aria-label="Hoàn tác">' + ICON_UNDO + '</button>';
    var dot = bar.querySelector('.dot i'), rng = bar.querySelector('input');
    var paintDot = function () { var d = Math.max(4, Math.min(26, penW * 2.2)); dot.style.width = dot.style.height = d + 'px'; dot.style.background = COLOR; dot.style.boxShadow = '0 0 10px ' + COLOR; };
    paintDot();
    rng.addEventListener('input', function () { penW = parseFloat(rng.value) || 3; paintDot(); try { localStorage.setItem('nvBoardSize', penW); } catch (er) {} });
    bar.addEventListener('click', function (e) {
      if (e.target.closest('.u')) return undo();
      var b = e.target.closest('.c'); if (!b) return;
      COLOR = b.dataset.c; try { localStorage.setItem('nvBoardColor', COLOR); } catch (er) {}
      bar.querySelectorAll('.c').forEach(function (x) { x.classList.toggle('sel', x === b); }); paintDot();
    });
    bar.setAttribute('data-nv-nopin', '1');
    document.body.appendChild(bar); if (C.button) document.body.appendChild(btn);
    window.addEventListener('resize', function () { if (on) size(); });
    /* đang zoom trang: nút vẫn ở góc trái dưới phần đang nhìn, đúng cỡ */
    var vv = window.visualViewport;
    if (vv) {
      var place = function () {
        var sc = vv.scale || 1;
        [btn, bar].forEach(function (el, k) {
          if (Math.abs(sc - 1) < 0.01) { el.style.transform = ''; el.style.top = ''; el.style.bottom = ''; el.style.left = ''; return; }
          el.style.bottom = 'auto'; el.style.top = '0px'; el.style.left = '0px'; el.style.transformOrigin = '0 0';
          el.style.transform = 'translate(' + (vv.offsetLeft + (k ? C.barLeft : 16) / sc) + 'px,' + (vv.offsetTop + vv.height - (k ? C.barBottom + 44 : 68) / sc) + 'px) scale(' + (1 / sc) + ')';
        });
      };
      vv.addEventListener('resize', place); vv.addEventListener('scroll', place); window.addEventListener('scroll', place, { passive: true });
    }
    if (C.keys) window.addEventListener('keydown', function (e) {
      var el = document.activeElement;
      if (e.metaKey || e.ctrlKey || (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable))) return;
      if (e.key === 'd' || e.key === 'D') { e.preventDefault(); if (on) close(); else open(); }
      else if ((e.key === 'z' || e.key === 'Z') && on) { e.preventDefault(); undo(); }
      else if (e.key === 'Escape' && on) close();
    });
  }
  var booted = false;
  function ensure() { if (booted || !document.body) return; booted = true; boot(); }
  window.NightBoard = {
    setup: function (o) { if (!booted) { for (var k in o || {}) C[k] = o[k]; } if (document.body) ensure(); else document.addEventListener('DOMContentLoaded', ensure); },
    open: function () { ensure(); open(); }, close: function () { if (booted) close(); },
    toggle: function () { ensure(); if (on) close(); else open(); }, undo: function () { undo(); },
    isOn: function () { return on; }
  };
})();
