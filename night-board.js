/* Night IELTS · Bảng vẽ bằng ngón tay (giống trang đề Reading / Listening), dùng cho các khoá học (02/12).
   Bật: màn hình đứng yên, vẽ bằng ngón tay / bút, nét phát sáng, 5 màu, chỉnh cỡ nét (nhớ màu + cỡ). Tắt: xoá hết nét.
   Dùng: NightBoard.setup({ button:false, z:46, barLeft:16, barBottom:84 }); NightBoard.open() / close() / toggle() / undo().
   Mỗi lần bật/tắt phát sự kiện window 'nightboard' { detail: { on } }.
   14/12: NightBoard.lift(true/false) — có cửa sổ phủ cả màn hình (thẻ giảng từ vựng) thì đưa nút bút + bảng vẽ lên trên cửa sổ đó. */
(function () {
  if (window.NightBoard) return;
  var C = { button: true, z: 2147482000, barLeft: 78, barBottom: 20, keys: true };
  var ICON_PEN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z"/><path d="M14 7l3 3"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_STAB = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#C9CBF5" stroke-width="2.2" stroke-linecap="round"><path d="M3 15c3-6 5-6 7-2s4 4 7-2 4-3 4-3"/></svg>';
  var ICON_UNDO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
  var COLORS = ['#FF4FC1', '#FF3B3B', '#2E6BFF', '#8A3FFC', '#FF8A00'], COLOR = COLORS[0];   // 02/12: màu đậm, nổi trên nền trắng (hồng, đỏ, xanh dương, tím, cam)
  try { if (COLORS.indexOf(localStorage.getItem('nvBoardColor')) >= 0) COLOR = localStorage.getItem('nvBoardColor'); } catch (e) {}
  function mkCss() { return 'html.nv-board-lift #nv-board{z-index:2147483300!important}html.nv-board-lift #nv-pen-boot,html.nv-board-lift #nv-pen-bar{z-index:2147483301!important}' + '#nv-board{position:fixed;inset:0;z-index:' + C.z + ';touch-action:none;cursor:crosshair;background:rgba(15,15,30,.04)}' +
    '#nv-board canvas{position:absolute;inset:0;width:100%;height:100%}' +
    '#nv-pen-boot{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:' + (C.z + 1) + ';width:52px;height:52px;border-radius:999px;border:0;background:#fff;color:#6C70DC;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 28px -8px rgba(36,36,42,.45);touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '#nv-pen-boot.on{background:#24242A;color:#fff;box-shadow:0 0 0 3px rgba(108,112,220,.55),0 10px 28px -8px rgba(36,36,42,.6)}' +
    '#nv-pen-bar{position:fixed;left:' + C.barLeft + 'px;bottom:calc(' + C.barBottom + 'px + env(safe-area-inset-bottom));z-index:' + (C.z + 1) + ';display:none;align-items:center;gap:8px;background:#24242A;border-radius:999px;padding:6px 10px;box-shadow:0 10px 28px -10px rgba(0,0,0,.6)}' +
    '#nv-pen-bar.inline{position:static;flex:none}#nv-pen-bar.on{display:flex}#nv-pen-bar button{width:32px;height:32px;border-radius:999px;border:0;cursor:pointer;padding:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '#nv-pen-bar .c.sel{outline:3px solid #fff;outline-offset:2px}#nv-pen-bar .u{background:#3A3A44;color:#fff;display:flex;align-items:center;justify-content:center;margin-left:4px}' +
    '#nv-pen-bar .dot{width:30px;height:30px;display:flex;align-items:center;justify-content:center;flex:none}#nv-pen-bar .dot i{display:block;border-radius:50%}' +
    '#nv-pen-bar .lb{display:flex;align-items:center;flex:none;margin-left:2px}#nv-pen-bar input.st[type=range]{width:90px}#nv-pen-bar input[type=range]{width:130px;height:30px;margin:0;-webkit-appearance:none;appearance:none;background:transparent;touch-action:none}' +
    '#nv-pen-bar input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:6px;background:#4A4A57}#nv-pen-bar input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;border-radius:50%;background:#FFE14D;margin-top:-9px;box-shadow:0 0 8px #FFE14D}' +
    'html.nv-board-on,html.nv-board-on body{overscroll-behavior:none}'; }
  var on = false, board = null, cv = null, ctx = null, lv = null, lctx = null, raf = 0, dpr = 1, W = 0, H = 0, strokes = [], cur = null, btn, bar;
  var penW = 3; try { penW = Math.max(1, Math.min(12, parseFloat(localStorage.getItem('nvBoardSize')) || 3)); } catch (e) {}   // cỡ nét, nhớ cho lần sau
  // độ ổn định nét 0..10 (càng cao nét càng mượt, bớt run tay; hơi trễ sau ngón tay một chút), nhớ cho lần sau
  var stab = 5; try { var sv = localStorage.getItem('nvBoardStab'); if (sv !== null && !isNaN(parseFloat(sv))) stab = Math.max(0, Math.min(10, parseFloat(sv))); } catch (e) {}
  var raw = null, sm = null, lastT = 0, lastR = 1;
  /* lực ấn -> hệ số dày */
  function force(e, q) {
    var r;
    if (e.pointerType === 'pen' && e.pressure > 0) r = 0.3 + e.pressure * 1.25;   // Apple Pencil: ấn nhẹ mảnh, ấn mạnh đậm
    else {   // ngón tay / chuột: không có lực -> theo tốc độ
      var t = e.timeStamp || performance.now(), dt = Math.max(1, t - lastT), l = raw;
      var v = l ? Math.hypot(q.x - l.x, q.y - l.y) / dt : 0;
      r = Math.max(0.45, Math.min(1.2, 1.2 - v * 0.32)); lastT = t;
    }
    lastR = lastR * 0.75 + r * 0.25;   // đổi độ dày từ từ, không bị gợn
    return lastR;
  }
  /* Nét có độ dày thay đổi (cảm ứng lực): dựng viền 2 bên của nét thành 1 hình kín rồi tô -> mượt, nhẹ máy.
     p.r = hệ số dày tại từng điểm (Apple Pencil: theo lực ấn; ngón tay: theo tốc độ, vẽ nhanh thì mảnh, chậm thì đậm). */
  function outline(c, pts, W0) {
    c.beginPath();
    if (pts.length < 2) { var p0 = pts[0], r0 = W0 * p0.r / 2; c.arc(p0.x, p0.y, Math.max(0.4, r0), 0, Math.PI * 2); return; }
    var L = [], R = [], n = pts.length;
    for (var i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, hw = Math.max(0.35, W0 * pts[i].r / 2);
      var nx = -dy / d * hw, ny = dx / d * hw;
      L.push({ x: pts[i].x + nx, y: pts[i].y + ny }); R.push({ x: pts[i].x - nx, y: pts[i].y - ny });
    }
    var side = function (A, first) {
      if (first) c.moveTo(A[0].x, A[0].y); else c.lineTo(A[0].x, A[0].y);
      for (var j = 1; j < A.length - 1; j++) c.quadraticCurveTo(A[j].x, A[j].y, (A[j].x + A[j + 1].x) / 2, (A[j].y + A[j + 1].y) / 2);
      c.lineTo(A[A.length - 1].x, A[A.length - 1].y);
    };
    side(L, true);
    var e = pts[n - 1], re = Math.max(0.35, W0 * e.r / 2), pe = pts[n - 2], ae = Math.atan2(e.y - pe.y, e.x - pe.x);
    c.arc(e.x, e.y, re, ae - Math.PI / 2, ae + Math.PI / 2);   // đầu tròn cuối nét
    side(R.reverse(), false);
    var s0 = pts[0], rs = Math.max(0.35, W0 * s0.r / 2), p1 = pts[1], as = Math.atan2(p1.y - s0.y, p1.x - s0.x);
    c.arc(s0.x, s0.y, rs, as + Math.PI / 2, as + Math.PI * 1.5);   // đầu tròn đầu nét
    c.closePath();
  }
  function paintStroke(c, st) {   // 2 lớp: quầng sáng màu bên ngoài + lõi sáng bên trong
    if (!st.pts.length) return;
    var w = st.w;   // cỡ nét (đã chia theo mức zoom lúc vẽ -> trên màn hình luôn đúng cỡ đã chọn)
    c.save(); outline(c, st.pts, w * 2.6); c.fillStyle = st.c; c.globalAlpha = 0.85; c.shadowColor = st.c; c.shadowBlur = w * 5 * st.k; c.fill(); c.restore();
    c.save(); outline(c, st.pts, w); c.fillStyle = 'rgba(255,255,255,.95)'; c.shadowColor = st.c; c.shadowBlur = w * 1.6 * st.k; c.fill(); c.restore();
  }
  var ox = 0, oy = 0;   // trang đã cuộn bao nhiêu (nét lưu theo toạ độ trang)
  function clear(c, el) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); ox = window.scrollX || 0; oy = window.scrollY || 0; c.setTransform(dpr, 0, 0, dpr, -ox * dpr, -oy * dpr); }
  function redraw() { clear(ctx, cv); strokes.forEach(function (s) { if (s !== cur) paintStroke(ctx, s); }); }
  function live() { raf = 0; if (!lctx) return; clear(lctx, lv); if (cur) paintStroke(lctx, cur); }   // nét đang vẽ: vẽ lại cả nét mỗi khung hình -> liền, mượt
  /* Toạ độ: đo đúng khung bảng vẽ trên màn hình rồi quy đổi -> đang zoom (chụm 2 ngón) vẫn vẽ đúng chỗ ngón tay.
     (Trước: lấy kích cỡ cửa sổ, mà iPad đang zoom thì cửa sổ báo cỡ phần đang nhìn -> nét lệch.) */
  function pt(e) { var r = board.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / (r.width || 1) + (window.scrollX || 0), y: (e.clientY - r.top) * H / (r.height || 1) + (window.scrollY || 0) }; }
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
    var pid = null, downs = {};
    board.addEventListener('pointerdown', function (e) {
      downs[e.pointerId] = 1;
      if (pid !== null) return;   // chỉ 1 ngón vẽ; ngón thứ 2 (tì tay) bỏ qua
      pid = e.pointerId; try { board.setPointerCapture(pid); } catch (er) {}
      e.preventDefault();
      var k = zoomK(), q = pt(e);
      lastT = e.timeStamp || performance.now(); raw = q; lastR = e.pointerType === 'pen' && e.pressure > 0 ? 0.3 + e.pressure * 1.25 : 1;
      sm = { x: q.x, y: q.y };
      cur = { c: COLOR, w: penW / k, k: 1, pts: [{ x: q.x, y: q.y, r: lastR * (e.pointerType === 'pen' ? 1 : 0.7) }] }; strokes.push(cur); live();
    });
    board.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pid || !cur) return;
      if (e.buttons === 0 && e.pointerType !== 'touch') return up(e);   // đã nhấc bút / chuột mà không nhận được tín hiệu: kết thúc nét
      e.preventDefault();
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!evs.length) evs = [e];
      var a = 1 - stab * 0.085;   // làm mượt: điểm vẽ chỉ đi theo ngón tay một phần mỗi lần (0 = bám sát, 10 = rất mượt)
      evs.forEach(function (v) {
        var q = pt(v), r = force(v, q); raw = q;
        sm.x += (q.x - sm.x) * a; sm.y += (q.y - sm.y) * a;
        var l = cur.pts[cur.pts.length - 1];
        if (Math.abs(sm.x - l.x) + Math.abs(sm.y - l.y) > 0.6) cur.pts.push({ x: sm.x, y: sm.y, r: r });
      });
      if (!raf) raf = requestAnimationFrame(live);
    });
    var up = function (e) {
      delete downs[e.pointerId];
      if (e.pointerId !== pid) return; pid = null; var st = cur; cur = null;
      if (st && raw && sm) {   // nét đuổi kịp chỗ nhấc tay, thon dần ở cuối
        var l = st.pts[st.pts.length - 1], d = Math.hypot(raw.x - l.x, raw.y - l.y), steps = Math.min(8, Math.ceil(d / 3));
        for (var i = 1; i <= steps; i++) st.pts.push({ x: l.x + (raw.x - l.x) * i / steps, y: l.y + (raw.y - l.y) * i / steps, r: l.r * (1 - 0.4 * i / steps) });
      }
      raw = sm = null;
      if (st) paintStroke(ctx, st); live();
    };
    board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
    // bút bật: màn hình đứng yên hoàn toàn (không cuộn, không zoom) — muốn zoom thì zoom trước rồi mới bật bút
    ['touchstart', 'touchmove', 'gesturestart', 'gesturechange'].forEach(function (t) { board.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false }); });
    document.documentElement.classList.add('nv-board-on');
    try { window.dispatchEvent(new CustomEvent('nightboard', { detail: { on: true } })); } catch (e) {}
    btn.classList.add('on'); btn.innerHTML = ICON_X; btn.setAttribute('aria-label', 'Tắt bảng vẽ, xoá nét');
    // 09/12 khoá học: thanh màu nằm NGAY TRONG hàng nút (cạnh nút bút) -> zoom kiểu gì cũng đi cùng nút, không lệch
    var host = !LIFT && C.mountIn && document.querySelector(C.mountIn);
    if (LIFT) { bar.style.left = '78px'; bar.style.bottom = 'calc(20px + env(safe-area-inset-bottom))'; bar.style.top = ''; bar.style.transform = ''; }
    if (host) { if (bar.parentNode !== host) host.appendChild(bar); bar.classList.add('inline'); ['left', 'top', 'bottom', 'transform'].forEach(function (k) { bar.style[k] = ''; }); }
    bar.classList.add('on');
    if (!host && !LIFT) anchorBar();
  }
  /* khoá học: thanh màu nằm ngay bên phải nút bút, thẳng hàng với nút (đo vị trí nút thật) */
  function anchorBar() {
    var a = C.anchor && document.querySelector(C.anchor); if (!a || (window.visualViewport && Math.abs((window.visualViewport.scale || 1) - 1) > 0.01)) return;
    var r = a.getBoundingClientRect(), bh = bar.offsetHeight || 44;
    if (!r.width) return;
    C.barLeft = Math.round(r.right + 10); C.barBottom = Math.round(window.innerHeight - r.bottom + (r.height - bh) / 2);
    bar.style.left = C.barLeft + 'px'; bar.style.bottom = C.barBottom + 'px';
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
      '<span class="dot"><i></i></span><input type="range" class="sz" min="1" max="12" step="0.5" aria-label="Cỡ nét" title="Cỡ nét" value="' + penW + '">' +
      '<span class="lb" title="Độ ổn định nét">' + ICON_STAB + '</span><input type="range" class="st" min="0" max="10" step="1" aria-label="Độ ổn định nét" title="Độ ổn định nét" value="' + stab + '">' +
      '<button type="button" class="u" aria-label="Hoàn tác">' + ICON_UNDO + '</button>';
    var dot = bar.querySelector('.dot i'), rng = bar.querySelector('input.sz'), rst = bar.querySelector('input.st');
    rst.addEventListener('input', function () { stab = parseFloat(rst.value) || 0; try { localStorage.setItem('nvBoardStab', stab); } catch (er) {} });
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
    // zoom xong -> vẽ lại nét cho nét (độ phân giải theo mức zoom mới); trang cuộn -> vẽ lại đúng chỗ
    var zt = 0; if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { if (!on) return; clearTimeout(zt); zt = setTimeout(size, 200); });
    window.addEventListener('scroll', function () { if (on) { redraw(); live(); } }, { passive: true });
    /* đang zoom trang: nút vẫn ở góc trái dưới phần đang nhìn, đúng cỡ */
    var vv = window.visualViewport;
    if (vv) {
      var place = function () {
        var sc = vv.scale || 1;
        [btn, bar].forEach(function (el, k) {
          if (el.classList.contains('inline')) return;   // thanh nằm trong hàng nút của khoá học: hàng nút tự lo khi zoom
          if (Math.abs(sc - 1) < 0.01) { el.style.transform = ''; el.style.top = ''; el.style.bottom = ''; el.style.left = ''; if (k) anchorBar(); return; }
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
  /* 14/12: đưa bút lên trên cửa sổ phủ màn hình (thẻ giảng từ vựng); tắt cửa sổ thì trả bút về chỗ cũ + xoá nét vẽ trên thẻ */
  var LIFT = false, btnHome = null, barHome = null;
  function lift(v) {
    ensure(); if (!booted || !btn) return; v = !!v; if (v === LIFT) return;
    if (on) close();
    LIFT = v; document.documentElement.classList.toggle('nv-board-lift', v);
    if (v) {
      btnHome = btn.parentNode; barHome = bar.parentNode;
      document.body.appendChild(btn);
      if (bar.parentNode !== document.body) { document.body.appendChild(bar); }
      bar.classList.remove('inline');
    } else {
      if (btnHome && btnHome !== document.body) btnHome.appendChild(btn); else if (!C.button) btn.remove();
      if (barHome && barHome !== document.body) { barHome.appendChild(bar); bar.classList.add('inline'); ['left', 'top', 'bottom', 'transform'].forEach(function (k) { bar.style[k] = ''; }); }
      btnHome = barHome = null;
    }
  }
  var booted = false;
  function ensure() { if (booted || !document.body) return; booted = true; boot(); }
  window.NightBoard = {
    setup: function (o) { if (!booted) { for (var k in o || {}) C[k] = o[k]; } if (document.body) ensure(); else document.addEventListener('DOMContentLoaded', ensure); },
    open: function () { ensure(); open(); }, close: function () { if (booted) close(); },
    toggle: function () { ensure(); if (on) close(); else open(); }, undo: function () { undo(); },
    isOn: function () { return on; }, lift: lift
  };
})();
