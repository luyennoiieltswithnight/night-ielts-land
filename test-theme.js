/*
 * NIGHT IELTS — test-theme.js: giao diện bento (khung tối, thẻ tím / cam) cho MỌI đề Reading & Listening,
 * đồng bộ với trang chủ và các bài học. Chỉ thêm CSS đè lên — không đụng logic chấm bài.
 * Nạp ở <head> của đề (tránh nháy giao diện cũ); night-track.js cũng tự nạp file này nếu đề chưa có.
 * Chế độ Thi Thật (body.exam-mode) giữ nền trắng tối giản cho tập trung, chỉ đổi màu nhấn.
 */
(function () {
  if (window.__nightTestTheme) return;
  window.__nightTestTheme = true;
  /* ===== TẠM THỜI: đề Reading / Listening chỉ mở cho HỌC SINH của giáo viên (role student) và giáo viên (admin).
     Tài khoản khác (User, Pro, Astra, chưa đăng nhập) thấy màn chặn + lối sang Chép chính tả / Speaking / Writing. ===== */
  (function rlGate() {
    if (!/^\/(reading|listening)\//.test(location.pathname)) return;
    var de = document.documentElement; de.classList.add('nv-rl-lock');
    var st = document.createElement('style');
    st.textContent = 'html.nv-rl-lock body>*:not(#nv-rl-gate){visibility:hidden!important}html.nv-rl-lock body{overflow:hidden!important}' +
      '#nv-rl-gate{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;padding:16px;background:linear-gradient(160deg,#CDD0FA,#9599EA);font-family:"Plus Jakarta Sans",system-ui,sans-serif}' +
      '#nv-rl-gate .bx{max-width:460px;width:100%;background:#fff;border-radius:30px;padding:28px 24px;text-align:center;box-shadow:0 30px 70px -24px rgba(36,36,42,.55)}' +
      '#nv-rl-gate h2{margin:12px 0 8px;font-size:21px;color:#24242A}#nv-rl-gate p{margin:0 0 18px;color:#55555f;line-height:1.6;font-size:14.5px}' +
      '#nv-rl-gate a{display:block;margin-top:8px;padding:12px 16px;border-radius:999px;font-weight:800;text-decoration:none;font-size:14px}' +
      '#nv-rl-gate .p{background:#24242A;color:#fff}#nv-rl-gate .s{background:#F4F4F7;color:#24242A}';
    (document.head || de).appendChild(st);
    /* Link Làm chung (?liveSession=) / Thi đua (?room=) giáo viên chia sẻ: KHÔNG cần đăng nhập.
       night-track.js tự hỏi tên (biệt danh) khi vào phòng. */
    var qs0 = new URLSearchParams(location.search);
    if (qs0.get('liveSession') || /^R[A-Z0-9]{6}$/.test(qs0.get('room') || '')) { de.classList.remove('nv-rl-lock'); return; }
    var show = function (msg) {
      var go = function () {
        if (document.getElementById('nv-rl-gate')) return;
        var g = document.createElement('div'); g.id = 'nv-rl-gate';
        g.innerHTML = '<div class="bx"><div style="font-size:42px">🔒</div><h2>Phần đề này đang tạm khoá</h2><p>' + msg + '</p>' +
          '<a class="p" href="/chinhta.html">Luyện chép chính tả Listening</a><a class="s" href="/speaking.html">Luyện Speaking</a><a class="s" href="/writing.html">Luyện Writing</a><a class="s" href="/index.html">Về trang chủ</a></div>';
        document.body.appendChild(g);
      };
      if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
    };
    var load = function () {
      if (window.NightPlan) return Promise.resolve(window.NightPlan);
      return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = '/night-plan.js?v=20261218a'; s.onload = function () { res(window.NightPlan); }; s.onerror = rej; (document.head || de).appendChild(s); });
    };
    load().then(function (P) { return P.init().then(function () { return P; }); }).then(function (P) {
      var r = P.role();
      if (r === 'admin' || r === 'student') { de.classList.remove('nv-rl-lock'); return; }
      /* 12/12 gói giáo viên: giáo viên còn hạn + học sinh trong lớp của giáo viên còn hạn cũng làm được đề gốc */
      var mm = P.me() || {}, nn = Date.now();
      if ((mm.role === 'teacher' && mm.tPlan && Number(mm.tPlan.until) > nn) || (mm.viaT && Number(mm.viaT.until) > nn)) { de.classList.remove('nv-rl-lock'); return; }
      /* Bộ Night Listening (listening/nv/ — đề viết lại, dùng lại audio): mở cho mọi tài khoản đã đăng nhập. */
      if (/^\/listening\/nv\//.test(location.pathname) && P.me()) { de.classList.remove('nv-rl-lock'); return; }
      /* 22/12: bộ VOL Listening (listening/realN/) không vướng bản quyền -> mở cho mọi tài khoản đã đăng nhập. */
      if (/^\/(listening|reading)\/real\d+\//.test(location.pathname) && P.me()) { de.classList.remove('nv-rl-lock'); return; }
      show(P.me() ? 'Đề Reading và Listening hiện chỉ dành cho học sinh lớp của Night IELTS. Bạn vẫn luyện được Chép chính tả, Speaking, Writing và Vườn từ vựng.' : 'Bạn đăng nhập ở trang chủ trước nhé. Đề Reading và Listening hiện chỉ dành cho học sinh lớp của Night IELTS.');
    }).catch(function () { show('Chưa kiểm tra được tài khoản. Kiểm tra mạng rồi tải lại trang nhé.'); });
  })();
  try {
    if (!document.querySelector('link[data-nt-font]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet'; l.setAttribute('data-nt-font', '1');
      l.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap';
      document.head.appendChild(l);
    }
  } catch (e) {}
  var css = [
    /* ---- màu chung ---- */
    'html body{--nt-ink:#24242A;--nt-lilac:#6C70DC;--nt-lilac-l:#EDEEFD;--nt-peach:#FF9E5E;--nt-peach-l:#FFF1E7;--nt-panel:#F4F4F7;',
    '--bg-color:#B9BCF4;--panel-bg:#ffffff;--border-color:#24242A;--primary-button:#FF9E5E;--hover-bg:#EDEEFD;--text-color:#2b2b33}',
    'html body:not(.exam-mode){background-color:#B9BCF4!important;background-image:repeating-linear-gradient(118deg,rgba(255,255,255,.16) 0 140px,rgba(255,255,255,0) 140px 320px),linear-gradient(160deg,#CDD0FA 0%,#A7AAF0 60%,#9599EA 100%)!important;background-size:auto!important}',
    'html body.exam-mode{--bg-color:#F4F4F7;--panel-bg:#ffffff;--border-color:#24242A;--primary-button:#6C70DC;--hover-bg:#EDEEFD;background:#F4F4F7!important}',
    'html body{font-family:"Plus Jakarta Sans","Inter",system-ui,sans-serif}',
    /* ---- thanh trên cùng: khung tối dạng viên thuốc ---- */
    'html body .header{background:var(--nt-ink)!important;border:0!important;border-radius:28px!important;box-shadow:0 18px 40px -18px rgba(36,36,42,.6)!important;color:#fff;padding:8px 12px!important;gap:10px;flex-wrap:nowrap!important}',
    'html body .header-left{min-width:0;overflow-x:auto;scrollbar-width:none;gap:8px!important}html body .header-left::-webkit-scrollbar{display:none}',
    'html body .header-right{flex:none;gap:8px!important}html body .header button,html body .header .q-circle{white-space:nowrap;flex:none}',
    'html body .question-nav{flex-wrap:nowrap!important}',
    'html body .header .nav-btn{background:rgba(255,255,255,.1)!important;border:0!important;color:#fff!important;border-radius:999px!important;padding:8px 14px!important;font-weight:800!important;font-size:13px!important;transition:background .2s}',
    'html body .header .nav-btn:hover{background:rgba(255,255,255,.2)!important}',
    'html body .header .tab-btn{background:rgba(255,255,255,.1)!important;border:0!important;color:rgba(255,255,255,.7)!important;border-radius:999px!important;padding:8px 14px!important;font-weight:800!important;min-width:0}',
    'html body .header .tab-btn.active{background:#fff!important;color:var(--nt-ink)!important}',
    'html body .part-indicator{background:var(--nt-lilac)!important;color:#fff!important;border-radius:999px!important;padding:7px 14px!important;font-weight:800!important;font-size:13px}',
    'html body .header .q-circle{background:rgba(255,255,255,.1)!important;border:0!important;color:rgba(255,255,255,.75)!important;width:28px;height:28px;font-weight:800}',
    'html body .header .q-circle:hover{background:rgba(255,255,255,.22)!important;color:#fff!important}',
    'html body .header .q-circle.answered{background:var(--nt-peach)!important;color:#fff!important}',
    'html body .header .q-circle.current,html body .header .q-circle.active{box-shadow:0 0 0 2px #fff}',
    'html body .header .timer{background:rgba(255,255,255,.1)!important;border:0!important;color:#fff!important;border-radius:999px!important;padding:8px 14px!important}',
    'html body .header .submit-btn{background:var(--nt-peach)!important;border:0!important;color:#fff!important;border-radius:999px!important;padding:10px 20px!important;font-weight:800!important;box-shadow:0 0 0 3px rgba(255,158,94,.25)}',
    'html body.exam-mode .header .submit-btn{background:var(--nt-lilac)!important;box-shadow:0 0 0 3px rgba(108,112,220,.3)}',
    'html body .header .exam-live-badge{border-radius:999px}',
    /* ---- 2 khung bài đọc / câu hỏi ---- */
    'html body .panel{background:#fff!important;border:0!important;border-radius:30px!important;box-shadow:0 20px 44px -22px rgba(36,36,42,.45)!important}',
    'html body .panel-resizer::after{background:rgba(255,255,255,.7)!important;width:6px}',
    'html body.exam-mode .panel-resizer::after{background:rgba(36,36,42,.2)!important}',
    'html body .passage-text h2{color:var(--nt-ink);letter-spacing:-.01em}',
    'html body .question-group{background:var(--nt-panel)!important;border:0!important;border-radius:24px!important}',
    'html body .question-group h3,html body .question-group h4{color:var(--nt-ink)}',
    'html body .instruction{background:#fff!important;border-left:4px solid var(--nt-lilac)!important;border-radius:14px!important;color:#475569!important}',
    'html body .q-num{background:var(--nt-ink)!important;border:0!important;color:#fff!important;font-weight:800!important}',
    'html body .radio-label{border-radius:12px!important;transition:background .15s}',
    'html body .radio-label:hover{background:var(--nt-lilac-l)!important}',
    'html body input[type=radio],html body input[type=checkbox]{accent-color:var(--nt-lilac)}',
    'html body .text-input{border:1.5px solid #dfe1ea!important;border-bottom:2px solid var(--nt-lilac)!important;background:#fff!important;border-radius:10px!important}',
    'html body .text-input:focus{border-color:var(--nt-lilac)!important;box-shadow:0 0 0 3px rgba(108,112,220,.18)}',
    'html body .inline-blank::placeholder{color:var(--nt-lilac)!important}',
    'html body select.lettered-select,html body select.inline-select{border:1.5px solid #dfe1ea;border-radius:10px;background:#fff;padding:4px 8px}',
    'html body .match-bank{background:#fff!important;border:2px dashed #d5d7f5!important;border-radius:18px!important}',
    'html body .match-chip{border:2px solid var(--nt-lilac)!important;border-radius:999px!important;box-shadow:none!important;color:var(--nt-ink)}',
    'html body .match-slot{border-radius:12px!important}',
    'html body .feedback-box{border-radius:16px!important}',
    'html body .explanation-highlight{background-color:#FFE7A3!important;border-bottom-color:var(--nt-peach)!important}',
    'html body .group-image{border-radius:16px!important;border:0!important}',
    /* nút nhỏ trong khung câu hỏi: chấm riêng, nghe lại, check */
    'html body .part-grade-btn,html body .replay-section-btn,html body .inline-check-btn,html body .check-btn{border:0!important;border-radius:999px!important;background:var(--nt-ink)!important;color:#fff!important;font-weight:800!important;padding:7px 14px!important}',
    'html body .inline-check-btn{padding:4px 9px!important}',
    'html body .replay-section-btn{background:var(--nt-lilac-l)!important;color:var(--nt-lilac)!important}',
    'html body .part-grade-btn:hover,html body .check-btn:hover{background:var(--nt-lilac)!important}',
    /* ---- Listening: thanh audio ---- */
    'html body .global-audio-bar{border:0!important;border-radius:24px!important;background:#fff!important;box-shadow:0 14px 32px -18px rgba(36,36,42,.45)!important}',
    'html body .audio-playpause{background:var(--nt-lilac)!important;border:0!important;color:#fff!important;box-shadow:0 0 0 4px rgba(108,112,220,.2)!important}',
    'html body .transport-btn{border:0!important;background:var(--nt-panel)!important;border-radius:999px!important;font-weight:800!important;color:var(--nt-ink)!important}',
    'html body .transport-btn:hover{background:var(--nt-lilac-l)!important}',
    'html body .section-quick-jump button{border:0!important;background:var(--nt-panel)!important;color:var(--nt-ink)!important;border-radius:999px!important;padding:5px 12px!important;font-weight:800!important}',
    'html body .section-quick-jump button:hover{background:var(--nt-lilac-l)!important}',
    'html body .section-quick-jump button.current-playing{background:var(--nt-ink)!important;color:#fff!important}',
    'html body .wave-zoom button{border:0!important;background:var(--nt-panel)!important;border-radius:999px!important;padding:2px 9px!important}',
    'html body .section-block{border-radius:24px}',
    'html body .global-audio-bar{top:calc(var(--nt-hh,52px) + 18px)!important;margin-top:0!important;box-shadow:0 16px 36px -14px rgba(36,36,42,.45)!important}',
    'html body .global-audio-bar{top:calc(var(--nt-hh,52px) + 8px)!important;padding:5px 10px!important;margin:6px 0!important;border-radius:16px!important}',
    'html body .global-audio-bar .audio-controls{gap:3px!important}',
    'html body .global-audio-bar .audio-player-head{margin:0!important;gap:6px!important}',
    'html body .global-audio-bar .audio-player-title{font-size:12px!important}',
    'html body .global-audio-bar .audio-time{font-size:11px!important}',
    'html body .global-audio-bar .audio-playpause{width:26px!important;height:26px!important;font-size:11px!important;box-shadow:0 0 0 2px rgba(108,112,220,.2)!important}',
    'html body .global-audio-bar .transport-btn{padding:2px 7px!important;font-size:10.5px!important;line-height:1.3!important}',
    'html body .global-audio-bar .audio-transport{gap:3px!important;margin:0!important}',
    'html body .global-audio-bar .wave-zoom button{padding:0 7px!important;font-size:10.5px!important}',
    'html body .global-audio-bar select{font-size:10.5px!important;padding:1px 3px!important}',
    'html body .global-audio-bar .section-quick-jump button{padding:2px 9px!important;font-size:11px!important}',
    'html body .global-audio-bar .wave-scroll{padding:0!important}',
    'html body .global-audio-bar .wave-scroll canvas{height:26px!important}',
    /* ---- Cửa sổ chọn chế độ / kết quả ---- */
    'html body .overlay{background:rgba(36,36,42,.55)!important;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}',
    'html body .modal-box{background:#fff!important;border:0!important;border-radius:36px!important;box-shadow:0 30px 80px -20px rgba(0,0,0,.5)!important;padding:36px 32px!important;position:relative;overflow:hidden}',
    'html body .modal-box:before{content:"";position:absolute;right:-70px;top:-90px;width:240px;height:240px;border-radius:999px;background:var(--nt-lilac-l);z-index:0}',
    'html body .modal-box>*{position:relative;z-index:1}',
    'html body .modal-box h1,html body .modal-box h2{color:var(--nt-ink);letter-spacing:-.02em;font-weight:800}',
    'html body .mode-btn{border:2px solid #E6E7F0!important;border-radius:26px!important;background:var(--nt-panel)!important;padding:22px 18px!important;transition:transform .15s,border-color .15s}',
    'html body .mode-btn:hover{transform:translateY(-2px);border-color:var(--nt-lilac)!important}',
    'html body .mode-btn h3{color:var(--nt-ink);font-weight:800}',
    'html body .mode-btn.selected{background:var(--nt-lilac)!important;border-color:var(--nt-lilac)!important;box-shadow:0 14px 30px -14px rgba(108,112,220,.7)}',
    'html body .mode-btn.selected h3,html body .mode-btn.selected p{color:#fff!important}',
    'html body .modal-box .submit-btn{background:var(--nt-ink)!important;border:0!important;color:#fff!important;border-radius:999px!important;padding:14px 34px!important;font-weight:800!important;font-size:17px!important;box-shadow:0 0 0 5px rgba(36,36,42,.12)}',
    'html body .modal-box .submit-btn:hover{background:var(--nt-lilac)!important}',
    'html body .modal-box select{border:1.5px solid #dfe1ea;border-radius:12px;padding:8px 12px;background:#fff;font-family:inherit;font-weight:600}',
    'html body .score-display{color:var(--nt-ink)!important;font-weight:900!important;letter-spacing:-.03em}',
    'html body .band-display{color:var(--nt-peach)!important}',
    /* ---- popup dịch / thanh tô màu ---- */
    'html body #annot-toolbar{border-radius:999px!important}',
    'html body .trans-header{border-radius:14px 14px 0 0}',
    /* ---- điện thoại ---- */
    'html body .part-indicator{white-space:nowrap;flex:none}',
    '@media (max-width:900px){html body .header{flex-wrap:wrap!important;row-gap:8px}html body .header-left,html body .header-right{width:100%;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap!important}html body .header-right{justify-content:flex-start}html body .header-right::-webkit-scrollbar{display:none}}',
    '@media (max-width:760px){html body{height:auto!important;min-height:100vh;padding:10px!important}html body .main-container:has(.panel-resizer){flex-direction:column!important;gap:12px!important}html body .main-container:has(.panel-resizer)>.panel{min-width:0!important;height:78vh;flex:none!important}html body .panel{min-width:0!important}html body .panel-resizer{display:none!important}html body .panel-content{padding:18px!important}html body .passage-text{font-size:16px}html body .passage-text h2{font-size:22px}html body .mode-select{flex-direction:column;align-items:stretch}html body .mode-btn{min-width:0!important;width:auto!important;max-width:none!important}}',
    '@media (max-width:760px){html body .header{border-radius:22px!important;padding:8px!important}html body .panel{border-radius:22px!important}html body .modal-box{border-radius:28px!important;padding:26px 18px!important}html body .mode-btn{border-radius:20px!important}}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'nt-theme';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
  // đặt khối CSS này SAU cùng để thắng CSS gốc của đề (kể cả <style> nằm sau thẻ script)
  // chiều cao thật của thanh trên cùng (đổi theo màn hình) → thanh audio Listening bám ngay bên dưới khi cuộn
  function syncHeader() { try { var hd = document.querySelector('.header'); if (hd) document.documentElement.style.setProperty('--nt-hh', hd.offsetHeight + 'px'); if (hd && !hd.__ro && window.ResizeObserver) { hd.__ro = new ResizeObserver(syncHeader); hd.__ro.observe(hd); } } catch (e) {} }
  window.addEventListener('resize', syncHeader);
  window.addEventListener('load', syncHeader);
  setTimeout(syncHeader, 1500);
  function last() { try { if (st.parentNode && st !== st.parentNode.lastElementChild) st.parentNode.appendChild(st); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { last(); syncHeader(); }); else { last(); syncHeader(); }
})();

/* Nộp đề Reading / Listening → màn hình ăn mừng + chuỗi học + huy hiệu (night-fame.js) */
(function () {
  if (window.__nightFameHook) return; window.__nightFameHook = true;
  var src; try { src = new URL('../../night-fame.js?v=20261212fs', document.currentScript ? document.currentScript.src : location.href).href; } catch (e) { src = '/night-fame.js?v=20261212fs'; }
  function wrapSave() {
    var orig = window.saveProgressRecord;
    if (typeof orig !== 'function' || orig.__fame) return;
    var w = function (score, total, band) {
      var r = orig.apply(this, arguments);
      try {
        var kind = /\/listening\//.test(location.pathname) ? 'listening' : 'reading';
        var title = (document.title || '').replace(/\s*[-|·].*Night.*$/i, '') || kind;
        var fire = function () { window.NightFame && window.NightFame.event({ kind: kind, id: 'ts_' + location.pathname + '_' + score + '_' + Math.floor(Date.now() / 60000), title: title, score: Number(score), total: Number(total), band: parseFloat(band) || 0 }); };
        if (window.NightFame) fire(); else { var sc = document.createElement('script'); sc.src = src; sc.onload = fire; document.head.appendChild(sc); }
      } catch (e) {}
      return r;
    };
    w.__fame = true; window.saveProgressRecord = w;
  }
  window.addEventListener('load', function () { wrapSave(); setTimeout(wrapSave, 2500); });
})();

/* Reading: chế độ "Giải đề" của giáo viên (reading-solver.js tự kiểm tra admin, người khác không thấy gì) */
(function () {
  if (window.__nightSolverHook || !/\/reading\//.test(location.pathname)) return; window.__nightSolverHook = true;
  var src; try { src = new URL('reading-solver.js', document.currentScript ? document.currentScript.src : location.href).href; } catch (e) { src = '/reading-solver.js'; }
  var add = function () { var s = document.createElement('script'); s.src = src; document.head.appendChild(s); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();

/* Listening: chế độ "Giải đề cùng giáo viên" (listening-solver.js tự kiểm tra admin, người khác không thấy gì) */
(function () {
  if (window.__nightLSolverHook || !/\/listening\//.test(location.pathname)) return; window.__nightLSolverHook = true;
  var src; try { src = new URL('listening-solver.js', document.currentScript ? document.currentScript.src : location.href).href; } catch (e) { src = '/listening-solver.js'; }
  var add = function () { var s = document.createElement('script'); s.src = src; document.head.appendChild(s); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();

/* Web app: mở trang trong cùng cửa sổ + nút quay lại (night-app.js) — cho cả các đề tạo mới sau này */
(function () {
  if (window.__nightApp || document.querySelector('script[src*="night-app.js"]')) return;
  var s = document.createElement('script'); s.src = '/night-app.js'; s.defer = true; (document.head || document.documentElement).appendChild(s);
})();

/* Reading / Listening: "In đề" cho giáo viên (test-print.js tự kiểm tra admin) */
(function () {
  if (window.__nightPrintHook || !/\/(reading|listening)\//.test(location.pathname)) return; window.__nightPrintHook = true;
  var src; try { src = new URL('test-print.js?v=' + Math.floor(Date.now() / 300000), document.currentScript ? document.currentScript.src : location.href).href; } catch (e) { src = '/test-print.js?v=20261212fs'; }
  var add = function () { var s = document.createElement('script'); s.src = src; document.head.appendChild(s); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();

/* Reading / Listening: chỉ bấm ĐÚNG ô tròn/ô vuông mới chọn đáp án; bôi đen / highlight / ghi chú chữ trong đáp án thoải mái.
   Và chữ của đáp án luôn nằm trong 1 khối <span> duy nhất để highlight không làm vỡ dòng (trước đây mỗi đoạn highlight thành 1 cột flex). */
(function () {
  if (window.__nightOptClick) return; window.__nightOptClick = true;
  try {
    var st = document.createElement('style');
    st.textContent = 'html body label.radio-label{cursor:default}html body label.radio-label>input{flex:none;cursor:pointer;width:18px;height:18px;margin:0}'
      + 'html body label.radio-label>.rl-text{flex:1 1 auto;min-width:0;display:block;cursor:text;user-select:text;-webkit-user-select:text}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
  function wrap(label) {
    if (label.__rlDone) return; label.__rlDone = true;
    var kids = Array.prototype.slice.call(label.childNodes), span = null;
    kids.forEach(function (n) {
      if (n.nodeType === 1 && n.tagName === 'INPUT') return;
      if (n.nodeType === 3 && !n.nodeValue.trim() && !span) return;
      if (!span) { span = document.createElement('span'); span.className = 'rl-text'; label.insertBefore(span, n); }
      span.appendChild(n);
    });
  }
  function scan(root) { (root.querySelectorAll ? root : document).querySelectorAll('label.radio-label').forEach(wrap); }
  function start() {
    scan(document);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.matches && n.matches('label.radio-label')) wrap(n); else scan(n); } }); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  /* click vào chữ (không phải ô chọn) thì không chuyển thành click vào ô chọn */
  document.addEventListener('click', function (e) {
    var t = e.target, lb = t && t.closest ? t.closest('label.radio-label') : null;
    if (lb && !(t.tagName === 'INPUT')) e.preventDefault();
  }, true);
})();

/* Reading / Listening: giao diện "tờ đề giấy" giống bản In đề (nền xám nhạt, tờ trắng, màu nhấn theo kỹ năng,
   khung viền mảnh, số câu dạng viên thuốc, chỗ trống gạch chân, chữ bài đọc kiểu sách). Chỉ CSS, không đụng logic chấm. */
(function () {
  if (window.__nightPaperUI) return; window.__nightPaperUI = true;
  var L = /\/listening\//.test(location.pathname), C = L ? '#0d9488' : '#6d5dfc', C2 = L ? '#e3f6f3' : '#efecff';
  var css = [
    'html body{--nt-lilac:' + C + ';--nt-lilac-l:' + C2 + ';--nt-ink:#1d2140;--nt-panel:#fff;--pp-c:' + C + ';--pp-c2:' + C2 + ';--pp-line:#c9cbe0;--pp-ink2:#5b6080;--text-color:#1d2140;--primary-button:' + C + '}',
    'html body .header{background:#1d2140!important}',
    'html body .header .submit-btn,html body.exam-mode .header .submit-btn{background:' + C + '!important;box-shadow:0 0 0 3px ' + C2 + '!important}',
    'html body .header .q-circle.answered{background:' + C + '!important}',
    'html body .part-indicator{background:' + C + '!important}',
    'html body .panel{background:#fff!important;border-radius:18px!important;box-shadow:0 4px 20px rgba(29,33,64,.12)!important}',
    /* bài đọc / transcript: chữ kiểu sách như bản in */
    'html body .passage-text{font-family:Georgia,"Times New Roman",serif!important;font-size:17px!important;line-height:1.7!important;color:#1d2140}',
    'html body .passage-text h2,html body .passage-text h3{font-family:"Plus Jakarta Sans",system-ui,sans-serif;font-weight:800;color:#1d2140}',
    /* khối câu hỏi */
    'html body .question-group{background:#fff!important;border:1.3px solid var(--pp-line)!important;border-radius:14px!important;padding:18px 20px!important}',
    'html body .question-group>h3{font-weight:800;color:' + C + ';font-size:16px;letter-spacing:.01em;border-bottom:2.5px solid ' + C + ';padding-bottom:6px;margin-bottom:10px}',
    'html body .instruction{background:transparent!important;border-left:3px solid ' + C2 + '!important;border-radius:0!important;color:var(--pp-ink2)!important;font-style:italic;padding:2px 0 2px 12px!important}',
    'html body .q-num{background:' + C + '!important;color:#fff!important;border:0!important;border-radius:999px!important;min-width:26px;width:auto;height:26px;padding:0 7px;font-weight:800;font-size:13px}',
    'html body .question-item{padding:6px 0}',
    /* đáp án: dòng thoáng, hover nhẹ như phiếu in */
    'html body label.radio-label{border-radius:8px!important;padding:4px 8px!important}',
    'html body label.radio-label:hover{background:' + C2 + '!important}',
    'html body input[type=radio],html body input[type=checkbox]{accent-color:' + C + '}',
    /* chỗ trống: chỉ gạch chân */
    'html body .text-input{border:0!important;border-bottom:1.5px solid #6f7499!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}',
    'html body .text-input:focus{border-bottom-color:' + C + '!important;background:' + C2 + '!important;box-shadow:none!important}',
    'html body .inline-blank::placeholder{color:' + C + '!important;font-weight:800}',
    'html body .inline-summary.notes-template,html body .notes-template{border:1.3px solid var(--pp-line);border-radius:12px;padding:12px 18px;background:#fff}',
    'html body table th,html body .question-group table th{background:' + C2 + '!important}',
    'html body table td,html body table th{border-color:var(--pp-line)}',
    'html body select.lettered-select,html body select.inline-select{border:1.3px solid var(--pp-line);border-radius:8px}',
    'html body .match-bank{background:' + C2 + '!important;border:1.3px dashed ' + C + '!important}',
    'html body .match-chip{border:1.5px solid ' + C + '!important;color:' + C + '!important}',
    /* hình Irasutoya giống bản In đề: đầu mỗi Section / Passage */
    'html body .section-header-row h2::before{content:"";display:inline-block;width:40px;height:40px;margin-right:8px;vertical-align:middle;background:url(https://nightielts.id.vn/khoahoc/img/ira/music_earphone_canal_2571.webp) center/contain no-repeat}',
    'html body .passage-text .content-wrapper>p:first-child[style*="#666"]::after{content:"";float:right;width:64px;height:64px;margin:-6px 0 0 10px;background:url(https://nightielts.id.vn/khoahoc/img/ira/study_night_boy_0934.webp) center/contain no-repeat}',
    'html body .question-group:last-child::after{content:"";display:block;width:56px;height:56px;margin:10px 0 0 auto;background:url(https://nightielts.id.vn/khoahoc/img/ira/trophy_school_boy.webp) center/contain no-repeat}',
    'html body .feedback-box{border-radius:10px}'
  ].join('\n');
  try { var st = document.createElement('style'); st.setAttribute('data-nt-paper', '1'); st.textContent = css; (document.head || document.documentElement).appendChild(st); } catch (e) {}
})();

/* Reading / Listening: nút "🎀 Giảng vocab" (vocab-teach.js) cho MỌI đề — kể cả đề dựng bằng dây chuyền mới chưa gắn sẵn thẻ script */
(function () {
  if (window.__nightVocabHook || !/\/(reading|listening)\//.test(location.pathname)) return; window.__nightVocabHook = true;
  var add = function () {
    if (window.NightVocabTeach || document.querySelector('script[src*="vocab-teach.js"]')) return;
    var src; try { src = new URL('vocab-teach.js?v=20261216a', document.currentScript ? document.currentScript.src : 'https://nightielts.id.vn/test-theme.js?v=20261214c').href; } catch (e) { src = 'https://nightielts.id.vn/vocab-teach.js?v=20261216a'; }
    var s = document.createElement('script'); s.src = src; s.defer = true; document.head.appendChild(s);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();

/* Night IELTS: giọng đọc tốt hơn cho mọi nút loa (iPad/iPhone hay chọn giọng nén rất dở) */
(function () {
  try {
    if (window.__nightTTS || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    window.__nightTTS = 1;
    var BAD = /compact|espeak|fred|albert|zarvox|bad news|bells|bubbles|cellos|jester|organ|trinoids|whisper|wobble|boing|good news|superstar|junior|ralph|kathy|bahh|grandma|grandpa|rocko|shelley|sandy|eddy|flo|reed/i;
    function best(lang) {
      var vs = speechSynthesis.getVoices() || [], base = String(lang || 'en').slice(0, 2).toLowerCase(), top = -1e9, pick = null;
      vs.forEach(function (v) {
        var l = String(v.lang || '').replace('_', '-'), n = v.name || '', sc = 0;
        if (l.toLowerCase().indexOf(base) !== 0) return;
        if (l === lang) sc += 15; else if (base === 'en' && /GB|US/.test(l)) sc += 8;
        if (/natural|neural/i.test(n)) sc += 120;
        if (/google/i.test(n)) sc += 80;
        if (/premium|enhanced|siri/i.test(n)) sc += 90;
        if (/online/i.test(n)) sc += 60;
        if (/daniel|karen|moira|arthur|martha|aaron|nicky|tessa|rishi|samantha|libby|sonia|ryan|serena|kate|ava|allison|jenny|aria|guy/i.test(n)) sc += 40;
        if (BAD.test(n)) sc -= 500;
        if (v.localService === false) sc += 5;
        if (sc > top) { top = sc; pick = v; }
      });
      return pick;
    }
    var orig = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = function (u) {
      try {
        var cur = u.voice, lang = u.lang || 'en-GB';
        if (!cur || BAD.test(cur.name || '')) { var v = best(lang); if (v) u.voice = v; }
        if (u.rate === 1 && /^en/i.test(lang)) u.rate = 0.92;
      } catch (e) {}
      return orig(u);
    };
    speechSynthesis.getVoices();
    speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', function () {});
  } catch (e) {}
})();

/* Floating toolbars (chọn chữ): giữ kích cỡ cố định khi zoom + nằm trong vùng nhìn thấy.
   01/12 (iPad): bản cũ chạy lại mỗi lần vùng nhìn cuộn / bàn phím bật -> hộp note, thanh tô màu nhảy theo, giật.
   Giờ: hộp đứng yên tại chỗ chữ đã chọn (cuộn theo bài như chữ), chỉ căn lại khi VỪA HIỆN hoặc khi ĐỔI MỨC ZOOM
   (đợi zoom xong mới căn), và đứng im hoàn toàn lúc đang gõ note (bàn phím bật / tắt không kéo hộp đi). */
(function () {
  try {
    var vv = window.visualViewport;
    var IDS = ['annot-toolbar', 'note-input-box', 'note-delete-box', 'trans-box'];
    // iPad tự phóng to cả trang khi bấm vào ô nhập có chữ < 16px -> đó là cú "nhảy khung hình" lúc mở bàn phím.
    var st = document.createElement('style');
    // (kể cả iPad gắn bàn phím có trackpad -> không dựa vào pointer:coarse, mà xem máy có màn cảm ứng không)
    if (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) st.textContent = '#note-input-field,#note-input-box input,#note-input-box textarea,#trans-box input,#trans-box textarea{font-size:16px!important}';
    (document.head || document.documentElement).appendChild(st);
    var typing = function (el) { var a = document.activeElement; return !!(a && el.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName)); };
    function init(el) {
      var anchor = null, busy = false, mo, lastScale = vv ? vv.scale || 1 : 1, tm = 0;
      function place(clamp) {
        if (busy || !vv) return;
        if (getComputedStyle(el).display === 'none') { anchor = null; return; }
        var l = el.style.left, t = el.style.top;
        // trang vừa đặt vị trí mới (mở hộp cho vùng chọn mới) -> đó là điểm neo
        if (!anchor || l !== anchor.l || t !== anchor.t) { anchor = { ol: parseFloat(l) || 0, ot: parseFloat(t) || 0 }; clamp = true; }
        if (!clamp || typing(el)) { anchor.l = l; anchor.t = t; return; }
        busy = true; mo.disconnect();
        var s = vv.scale || 1, pad = 8;
        el.style.transformOrigin = '0 0';
        el.style.transform = Math.abs(s - 1) > 0.01 ? 'scale(' + (1 / s) + ')' : '';
        el.style.maxWidth = Math.max(160, (vv.width - pad * 2) * s) + 'px';
        var w = el.offsetWidth / s, h = el.offsetHeight / s, vl = vv.pageLeft, vt = vv.pageTop;
        var x = Math.max(vl + pad, Math.min(anchor.ol, vl + vv.width - pad - w));
        var y = Math.max(vt + pad, Math.min(anchor.ot, vt + vv.height - pad - h));
        el.style.left = x + 'px'; el.style.top = y + 'px';
        anchor.l = el.style.left; anchor.t = el.style.top;
        busy = false; mo.observe(el, { attributes: true, attributeFilter: ['style'] });
      }
      mo = new MutationObserver(function () { place(false); });
      mo.observe(el, { attributes: true, attributeFilter: ['style'] });
      if (vv) vv.addEventListener('resize', function () {
        var s = vv.scale || 1;
        if (Math.abs(s - lastScale) < 0.01) return;       // chỉ bàn phím bật/tắt -> mặc kệ, hộp đứng yên
        lastScale = s; clearTimeout(tm);
        tm = setTimeout(function () { if (anchor) { anchor.l = null; } place(true); }, 160);   // đợi ngón tay zoom xong
      });
      place(true);
    }
    function go() {
      IDS.forEach(function (id) { var e = document.getElementById(id); if (e && !e.__vvf) { e.__vvf = 1; init(e); } });
      // Ô gõ note: không cho trình duyệt tự cuộn trang khi mở bàn phím; gõ xong (Enter / đóng) trả trang về đúng chỗ cũ.
      var f = document.getElementById('note-input-field');
      if (f && !f.__nvKeep) {
        f.__nvKeep = 1;
        var nat = HTMLElement.prototype.focus, keep = null;
        f.focus = function () { try { nat.call(f, { preventScroll: true }); } catch (e) { nat.call(f); } };
        f.addEventListener('focus', function () { keep = { x: window.scrollX, y: window.scrollY }; });
        f.addEventListener('blur', function () {
          var k = keep; keep = null; if (!k) return;
          setTimeout(function () {   // đợi bàn phím đóng hẳn
            if (document.activeElement === f) return;
            if (Math.abs(window.scrollY - k.y) > 30 || Math.abs(window.scrollX - k.x) > 30) window.scrollTo(k.x, k.y);
          }, 350);
        });
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  } catch (e) {}
})();

(function(){try{if(window.__nightVoicePref)return;var s=document.createElement('script');s.src='/tts-pref.js?v=14';document.head.appendChild(s);}catch(e){}})();

/* Bắt buộc đăng nhập mới được làm đề Reading / Listening */
(function () {
  try {
    if (window.__nightTestGate || location.protocol === 'file:' || /^(localhost|127\.)/.test(location.hostname)) return;
    window.__nightTestGate = 1;
    var V = '10.8.1', CFG = { apiKey: 'AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8', authDomain: 'login.nightielts.id.vn', projectId: 'night-ielts-land',
      storageBucket: 'night-ielts-land.firebasestorage.app', messagingSenderId: '408519436407', appId: '1:408519436407:web:a9f0b9ba23368b54427e72' };
    var css = '#nt-gate{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:16px;background:linear-gradient(160deg,#ECEBFB,#F7F3FF 45%,#FFF4EC);font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#24242A}' +
      '#nt-gate .bx{width:100%;max-width:400px;background:#24242A;border-radius:30px;padding:10px;box-shadow:0 30px 60px -30px rgba(36,36,42,.5)}#nt-gate .in{background:#fff;border-radius:22px;padding:28px 24px;text-align:center}' +
      '#nt-gate img{width:64px;height:64px;border-radius:18px}#nt-gate h1{font-size:22px;font-weight:800;margin:14px 0 6px}#nt-gate p{font-size:14px;line-height:1.55;color:#6B6B78;margin:0 0 20px}' +
      '#nt-gate button{display:inline-flex;align-items:center;gap:10px;border:0;cursor:pointer;background:#24242A;color:#fff;font:800 15px inherit;font-family:inherit;padding:13px 22px;border-radius:999px}#nt-gate a{color:#6B6B78;font-size:13px}';
    function gate(o) {
      if (document.getElementById('nt-gate')) return;
      var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      var el = document.createElement('div'); el.id = 'nt-gate';
      el.innerHTML = '<div class="bx"><div class="in"><img src="/icons/icon-192.png" alt="" onerror="this.remove()">' +
        '<h1>Đăng nhập để làm đề</h1><p>Đề Reading &amp; Listening chỉ dành cho tài khoản Night IELTS. Đăng nhập miễn phí bằng Google hoặc email — bài làm và từ vựng sẽ được lưu lại.</p>' +
        '<button type="button" id="nt-login">Đăng nhập</button><p style="margin:16px 0 0"><a href="/index.html">← Về trang chủ</a></p></div></div>';
      document.body.appendChild(el);
      try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
      document.getElementById('nt-login').onclick = function () {
        var go = function () { NightLogin.open({ auth: o.auth, authM: o.A, title: 'Đăng nhập để làm đề', note: 'Chọn Google hoặc nhận link đăng nhập qua email bất kỳ.' }); };
        if (window.NightLogin) return go();
        var s = document.createElement('script'); s.src = '/night-login.js?v=20261113a'; s.onload = go; document.head.appendChild(s);
      };
    }
    function ungate() { var el = document.getElementById('nt-gate'); if (el) { el.remove(); try { document.documentElement.style.overflow = ''; } catch (e) {} } }
    Promise.all([import('https://www.gstatic.com/firebasejs/' + V + '/firebase-app.js'), import('https://www.gstatic.com/firebasejs/' + V + '/firebase-auth.js')]).then(function (m) {
      var app; try { app = m[0].getApp(); } catch (e) { app = m[0].initializeApp(CFG); }
      var o = { auth: m[1].getAuth(app), A: m[1] };
      var run = function () {
        o.A.onAuthStateChanged(o.auth, function (u) {
          if (u) ungate();
          else if (document.body) gate(o); else document.addEventListener('DOMContentLoaded', function () { gate(o); });
        });
      };
      if (/[?&]oobCode=/.test(location.search)) {
        var s = document.createElement('script'); s.src = '/night-login.js?v=20261113a';
        s.onload = function () { NightLogin.complete(o.auth, o.A).then(run, run); }; document.head.appendChild(s);
      } else run();
    }).catch(function () {});
  } catch (e) {}
})();

/* ===== Listening: sóng âm kiểu phần mềm dựng âm thanh (vẽ đè hàm của trang đề) =====
   - Vạch đỏ ĐỨNG YÊN ở giữa; sóng âm chạy qua nó khi phát.
   - Kéo sóng âm sang trái/phải để tua; bấm/chạm vào 1 đoạn -> đoạn đó nhảy vào giữa (vạch đỏ) và phát từ đó.
   - Lướt 2 ngón ngang trên touchpad cũng tua; Ctrl/⌘ + cuộn (pinch) vẫn là zoom như cũ; nút − + giữ nguyên.
   - Nút ⤢ "Phóng dài": thanh sóng âm dài ra bằng thanh đen phía trên (cao giữ nguyên) để nhìn được đoạn dài hơn.
   - Mỗi 3px 1 vạch, nét theo màn hình Retina, đánh dấu S2–S4 vẽ thẳng lên sóng. */
(function () {
  var WIDE_KEY = 'nt-wave-wide';
  function install() {
    if (typeof window.redrawVisibleWaveSlice !== 'function' || typeof window.updatePlayhead !== 'function' || window.__nvWave2) return false;
    var wrap = document.getElementById('wave-scroll'), canvas = document.getElementById('wave-canvas');
    if (!wrap || !canvas) return false;
    window.__nvWave2 = true;
    var H = 40, PLAYED = '#6C70DC', REST = '#C3C5E8', MARK = '#FF9E5E';
    var st = document.createElement('style');
    st.textContent = [
      'html body .wave-scroll{overflow:hidden!important;background:#F4F4F7!important;border:0!important;border-radius:12px!important;padding:3px 0!important;cursor:grab!important;touch-action:pan-y!important;user-select:none;-webkit-user-select:none;position:relative}',
      'html body .wave-scroll.nv-drag{cursor:grabbing!important}',
      'html body .wave-scroll canvas,html body .global-audio-bar .wave-scroll canvas{position:static!important;height:' + H + 'px!important;width:100%!important}',
      'html body .wave-scroll #wave-spacer,html body .wave-scroll .wave-marker-line,html body .wave-scroll .wave-marker-label{display:none!important}',
      'html body .wave-scroll .playhead{left:50%!important;top:0!important;bottom:0!important;height:auto!important;width:2px!important;margin-left:-1px;background:#E11D48!important;box-shadow:0 0 0 3px rgba(225,29,72,.15)}',
      'html body .wave-scroll .playhead:before{content:"";position:absolute;left:50%;top:-1px;transform:translateX(-50%);border:5px solid transparent;border-top-color:#E11D48}',
      'html body .nv-wide-btn{margin-left:4px}',
      /* Phóng dài: thanh sóng âm rộng bằng thanh đen trên cùng */
      'html body .nv-wide{width:var(--nv-wide-w)!important;max-width:none!important;margin-left:var(--nv-wide-ml)!important;margin-right:0!important;box-sizing:border-box!important}'
    ].join('\n');
    document.head.appendChild(st);

    var curT = function () { return (typeof audio !== 'undefined' && audio) ? (audio.currentTime || 0) : 0; };
    var dur = function () { return (typeof waveData !== 'undefined' && waveData && waveData.duration) || (audio && audio.duration) || 0; };
    var pps = function () { return (typeof wavePxPerSec !== 'undefined' && wavePxPerSec) || 45; };
    var fitCanvas = function () {
      var vw = Math.max(120, wrap.clientWidth || 600), dpr = Math.min(3, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(vw * dpr); canvas.height = Math.round(H * dpr); }
      return { W: vw, dpr: dpr };
    };
    var dragT = null; /* thời điểm đang kéo tới (chưa thả) */
    function draw() {
      if (typeof waveData === 'undefined' || !waveData) return;
      var f = fitCanvas(), W = f.W, ctx = canvas.getContext('2d');
      ctx.setTransform(f.dpr, 0, 0, f.dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var P = waveData.peaks, N = P.length, D = dur() || 1, px = pps();
      if (!waveData._max) { var m = 0; for (var i = 0; i < N; i++) if (P[i] > m) m = P[i]; waveData._max = m || 1; }
      var max = waveData._max, t = dragT != null ? dragT : curT();
      var t0 = t - (W / 2) / px; /* thời điểm ở mép trái */
      var pitch = 3, bw = 2, perSec = N / D;
      for (var x = 0; x < W; x += pitch) {
        var a0 = t0 + x / px, a1 = t0 + (x + pitch) / px;
        if (a1 < 0 || a0 > D) continue;
        var g0 = Math.max(0, a0) * perSec, g1 = Math.min(D, a1) * perSec, v = 0;
        if (g1 - g0 >= 1) { for (var k = Math.floor(g0); k < Math.ceil(g1) && k < N; k++) if (P[k] > v) v = P[k]; }
        else { var b = Math.floor(g0), fr = g0 - b; v = (P[b] || 0) * (1 - fr) + (P[b + 1] || 0) * fr; }
        var hgt = Math.max(2, Math.pow(v / max, 0.75) * (H - 6));
        ctx.fillStyle = a0 < t ? PLAYED : REST;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, (H - hgt) / 2, bw, hgt, 1); else ctx.rect(x, (H - hgt) / 2, bw, hgt);
        ctx.fill();
      }
      /* đánh dấu Section 2–4 */
      if (typeof markStart === 'function') {
        ctx.font = '700 10px "Plus Jakarta Sans",system-ui,sans-serif';
        for (var n = 2; n <= 4; n++) {
          var ms = markStart(n); if (!(ms > 0)) continue;
          var mx = (ms - t0) * px; if (mx < -20 || mx > W + 20) continue;
          ctx.fillStyle = MARK; ctx.fillRect(mx - 1, 0, 2, H);
          ctx.fillText('S' + n, mx + 4, 10);
        }
      }
    }
    window.drawWaveform = function () { draw(); };
    window.redrawVisibleWaveSlice = function () { draw(); };
    window.drawWaveMarkerLines = function () { wrap.querySelectorAll('.wave-marker-line,.wave-marker-label').forEach(function (e) { e.remove(); }); draw(); };
    window.updatePlayhead = function () { draw(); };
    /* chạy mượt khi đang phát (timeupdate chỉ ~4 lần/giây) */
    (function loop() { if (typeof audio !== 'undefined' && audio && !audio.paused) draw(); requestAnimationFrame(loop); })();

    var seek = function (sec) {
      if (typeof appMode !== 'undefined' && appMode !== 'practice') return;
      var D = dur(); if (!D) return;
      audio.currentTime = Math.max(0, Math.min(D - 0.05, sec));
      audio._boundEnd = null; /* tự tua -> bỏ giới hạn "nghe 1 section" như bản gốc */
      draw();
    };
    /* Kéo / bấm: chặn handler click cũ của trang (nó tính theo kiểu cuộn cũ) */
    wrap.parentElement.addEventListener('click', function (e) { if (wrap.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } }, true);
    var dn = null;
    wrap.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dn = { x: e.clientX, y: e.clientY, t: curT(), moved: false, id: e.pointerId, type: e.pointerType };
    });
    window.addEventListener('pointermove', function (e) {
      if (!dn || e.pointerId !== dn.id) return;
      if (e.buttons === 0 && e.pointerType !== 'touch') { if (dn.moved) return up(e); dn = null; return; }
      var dx = e.clientX - dn.x, dy = e.clientY - dn.y;
      if (!dn.moved) {
        if (Math.abs(dx) < 6) return;
        if (dn.type === 'touch' && Math.abs(dy) > Math.abs(dx)) { dn = null; return; } /* vuốt dọc = cuộn trang */
        dn.moved = true; wrap.classList.add('nv-drag'); try { wrap.setPointerCapture(e.pointerId); } catch (er) {}
      }
      dragT = Math.max(0, Math.min(dur(), dn.t - dx / pps()));
      draw();
    });
    var up = function (e) {
      if (!dn || e.pointerId !== dn.id) return;
      var d = dn; dn = null; wrap.classList.remove('nv-drag');
      if (d.moved) { var tt = dragT; dragT = null; seek(tt); return; }
      if (e.type === 'pointercancel') return;
      var r = wrap.getBoundingClientRect(), x = e.clientX - r.left;
      seek(curT() + (x - r.width / 2) / pps()); /* đoạn được bấm nhảy vào giữa */
    };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    /* lướt ngang 2 ngón (touchpad) = tua; Ctrl/⌘ + cuộn để handler cũ zoom */
    var wheelAcc = 0, wheelT = 0;
    wrap.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.metaKey) return;
      var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!d) return;
      e.preventDefault();
      if (dragT == null) dragT = curT();
      dragT = Math.max(0, Math.min(dur(), dragT + d / pps()));
      draw();
      clearTimeout(wheelT); wheelT = setTimeout(function () { var tt = dragT; dragT = null; seek(tt); }, 160);
    }, { passive: false });

    /* Nút Phóng dài / Thu gọn */
    var zoomPlus = document.querySelector('button[onclick="zoomWave(1)"]');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'nv-wide-btn';
    if (zoomPlus) { btn.className += ' ' + zoomPlus.className; zoomPlus.insertAdjacentElement('afterend', btn); }
    else wrap.insertAdjacentElement('beforebegin', btn);
    /* phóng dài CẢ thanh audio (tiêu đề, nút, sóng âm, Section…), cỡ các nút giữ nguyên */
    var box = wrap.closest('.global-audio-bar') || wrap.closest('.audio-player') || wrap.parentElement;
    var setWide = function (on) {
      box.classList.toggle('nv-wide', on);
      btn.textContent = on ? '⤡' : '⤢';
      btn.title = on ? 'Thu gọn thanh sóng âm' : 'Phóng dài thanh sóng âm (bằng thanh trên cùng)';
      if (on) {
        var top = document.querySelector('.header, header, .top-nav, nav') , tr = top ? top.getBoundingClientRect() : { left: 16, width: innerWidth - 32 };
        box.classList.remove('nv-wide');
        var wr = box.getBoundingClientRect(), ml = parseFloat(getComputedStyle(box).marginLeft) || 0;
        box.style.setProperty('--nv-wide-w', Math.round(tr.width) + 'px');
        box.style.setProperty('--nv-wide-ml', Math.round(tr.left - (wr.left - ml)) + 'px');
        box.classList.add('nv-wide');
      }
      try { localStorage.setItem(WIDE_KEY, on ? '1' : ''); } catch (e) {}
      setTimeout(draw, 0);
    };
    btn.onclick = function () { setWide(!box.classList.contains('nv-wide')); };
    var wideOn = false; try { wideOn = localStorage.getItem(WIDE_KEY) === '1'; } catch (e) {}
    setWide(wideOn);
    window.addEventListener('resize', function () { if (box.classList.contains('nv-wide')) setWide(true); else draw(); });
    if (window.ResizeObserver) new ResizeObserver(function () { draw(); }).observe(wrap);
    draw();
    return true;
  }
  if (!install()) { var n = 0, t = setInterval(function () { if (install() || ++n > 80) clearInterval(t); }, 250); }
})();

/* ===== Bảng vẽ bằng ngón tay trên trang đề Reading / Listening =====
   02/12: dùng chung file night-board.js với các khoá học (cảm ứng lực, độ ổn định nét, 5 màu, cỡ nét). */
(function () {
  if (!/\/(reading|listening)\//.test(location.pathname) || window.__nvPen) return;
  window.__nvPen = true;
  var src; try { src = new URL('night-board.js?v=20261214a', document.currentScript ? document.currentScript.src : 'https://nightielts.id.vn/test-theme.js?v=20261214c').href; } catch (e) { src = '/night-board.js?v=20261202d'; }
  var sc = document.createElement('script'); sc.src = src;
  sc.onload = function () { if (window.NightBoard) window.NightBoard.setup({}); };
  (document.head || document.documentElement).appendChild(sc);
})();

/* ===== Lịch sử bài làm: mỗi lần NỘP BÀI lưu 1 bản gọn lên Firestore (testAttempts) =====
   Chỉ lưu câu trả lời + điểm (~0,5–1 KB/lần). Đề + đáp án đúng đã nằm sẵn trong file đề.
   - User thường: tự hết hạn sau 30 ngày (expiresAt — bật TTL trong Firebase để tự xoá).
   - Học sinh / Pro / Astra / giáo viên: giữ mãi (lần làm lúc đang có gói vẫn giữ kể cả khi gói hết).
   Xem lại: mở <đề>?review=<mã> -> tự điền lại câu trả lời và chấm, KHÔNG lưu thêm. */
(function () {
  var LD = /\/luyen-doc\/de\//.test(location.pathname);   // 24/12: khu Luyện Reading mới cũng lưu lịch sử
  if ((!/\/(reading|listening)\//.test(location.pathname) && !LD) || window.__nvHist) return;
  window.__nvHist = true;
  var V = '10.8.1', CFG = { apiKey: 'AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8', authDomain: 'login.nightielts.id.vn', projectId: 'night-ielts-land', storageBucket: 'night-ielts-land.firebasestorage.app', messagingSenderId: '408519436407', appId: '1:408519436407:web:a9f0b9ba23368b54427e72' };
  var fbP = null;
  function fb() {
    if (fbP) return fbP;
    fbP = Promise.all([
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-firestore.js')
    ]).then(function (m) {
      var app = m[0].getApps().length ? m[0].getApp() : m[0].initializeApp(CFG), auth = m[1].getAuth(app), db = (function(F,a){try{return (/iP(hone|ad|od)|CriOS|FxiOS/.test(navigator.userAgent)||(/Safari/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|Android/.test(navigator.userAgent)))?F.initializeFirestore(a,{experimentalForceLongPolling:true}):F.getFirestore(a)}catch(e){return F.getFirestore(a)}})(m[2],app);
      return new Promise(function (ok) { var un = m[1].onAuthStateChanged(auth, function (u) { un(); ok({ fs: m[2], db: db, user: u }); }); });
    });
    return fbP;
  }
  var KIND = /\/listening\//.test(location.pathname) ? 'listening' : 'reading';
  var total = function () { try { return TOTAL_QUESTIONS; } catch (e) { return 40; } };
  function capture(a, b) {
    var out = [];
    for (var n = a || 1; n <= (b || total()); n++) {
      var els = document.getElementsByName('q' + n), v = '';
      if (els.length) {
        if (els[0].type === 'radio' || els[0].type === 'checkbox') { var c = []; Array.prototype.forEach.call(els, function (r) { if (r.checked) c.push(r.value); }); v = c.join('|'); }
        else v = String(els[0].value || '').trim().slice(0, 60);
      }
      out.push(v);
    }
    return out;
  }
  function restore(ans, from) {
    (ans || []).forEach(function (v, i) {
      var els = document.getElementsByName('q' + (i + (from || 1))); if (!els.length || !v) return;
      if (els[0].type === 'radio' || els[0].type === 'checkbox') {
        var set = String(v).split('|');
        Array.prototype.forEach.call(els, function (r) { r.checked = set.indexOf(r.value) >= 0; if (r.checked) r.dispatchEvent(new Event('change', { bubbles: true })); });
      } else { els[0].value = v; els[0].dispatchEvent(new Event('input', { bubbles: true })); els[0].dispatchEvent(new Event('change', { bubbles: true })); }
    });
  }
  var REVIEW = (location.search.match(/[?&]review=([A-Za-z0-9_-]+)/) || [])[1];
  var t0 = Date.now(), loadId = Date.now().toString(36), partIds = {}, fullDone = false;
  /* ghi 1 bản; id cố định theo (lần mở trang + phần) để chấm lại cùng phần chỉ cập nhật, không nhân bản */
  function write(id, extra) {
    return fb().then(function (f) {
      if (!f.user) return null;
      return f.fs.getDoc(f.fs.doc(f.db, 'users', f.user.uid)).then(function (s) {
        var u = s.exists() ? s.data() : {}, role = u.role || 'user';
        var keep = role === 'admin' || role === 'student' || (function(u){u=u||{};var r=u.role||'user',n=Date.now();if(r==='teacher')return u.tPlan&&Number(u.tPlan.until)>n?'pro':'user';if(r==='pro'&&!(Number(u.proUntil)>n))r='user';if(r==='pro'&&(u.tier==='speaking'||u.tier==='writing'))r='user';if(r==='user'&&u.viaT&&Number(u.viaT.until)>n)return 'pro';return r;})(u) === 'pro';
        var now = Date.now(), data = Object.assign({
          uid: f.user.uid, kind: KIND, path: location.pathname, title: (document.title || '').replace(/^Night IELTS\s*[-–·]\s*/i, '').slice(0, 80),
          mode: (typeof appMode !== 'undefined' ? appMode : '') || '', secs: Math.round((now - t0) / 1000), at: now, keep: keep
        }, extra);
        if (!keep) data.expiresAt = new Date(now + 30 * 864e5);
        return f.fs.setDoc(f.fs.doc(f.db, 'testAttempts', f.user.uid + '_' + loadId + '_' + id), data).then(function () { return f; });
      });
    }).catch(function (e) { console.warn('Night history: chưa lưu được', e); return null; });
  }
  function ghiPhan(n, rg) {
    var ans = capture(rg[0], rg[1]);
    if (!ans.some(function (v) { return v; })) return;
    var sc = 0; try { sc = gradeQuestionRange(rg[0], rg[1]); } catch (e) {}
    partIds[n] = 1;
    write('p' + n, { part: n, partLabel: KIND === 'reading' ? 'Passage' : 'Section', from: rg[0], score: sc, total: rg[1] - rg[0] + 1, band: '', ans: ans });
  }
  /* 24/12: lối vào Bệnh án (câu sai dính bẫy gì) ngay dưới bảng điểm; theo công tắc publicSettings/main.moi.benhan */
  function moiBay() {
    if (/[?&]demthi=/.test(location.search)) return;
    fb().then(function (f) {
      if (!f.user) return;
      return f.fs.getDoc(f.fs.doc(f.db, 'publicSettings', 'main')).then(function (s) {
        var m = (s.exists() && s.data().moi) || {}; if (m.benhan === false || document.getElementById('nv-bay')) return;
        var bx = document.querySelector('#results-modal .modal-box'); if (!bx) return;
        var a = document.createElement('a'); a.id = 'nv-bay'; a.href = '/benh-an.html?tab=doc'; a.target = '_blank'; a.rel = 'noopener';
        a.style.cssText = 'display:flex;align-items:center;gap:12px;margin:14px auto 0;max-width:420px;text-align:left;text-decoration:none;color:#24242A;background:#EDEEFD;border-radius:20px;padding:12px 16px;font:700 14px/1.4 "Plus Jakarta Sans",system-ui,sans-serif';
        a.innerHTML = '<img src="/khoahoc/img/ira/test_shiken_woman.webp" alt="" style="width:52px;height:52px;object-fit:contain;flex:none"><span><b style="display:block;font-size:15px">Câu sai của bạn dính bẫy gì?</b>Xem trong Bệnh án rồi luyện 5 câu cùng loại</span>';
        bx.appendChild(a);
      });
    }).catch(function () {});
  }
  function hook() {
    if (typeof window.saveProgressRecord !== 'function' || window.saveProgressRecord.__nvHist) return false;
    var orig = window.saveProgressRecord;
    var wrapped = function (score, total2, band) {
      var r = orig.apply(this, arguments);
      if (!REVIEW) {
        moiBay();
        /* Luyện Reading, chế độ luyện: mới làm 1-2 passage thì lưu từng passage, không tính thành đề 40 câu */
        if (LD && !(typeof appMode !== 'undefined' && appMode === 'exam')) {
          var R0 = null; try { R0 = passageRanges; } catch (e) {}
          var co = R0 ? R0.map(function (g) { return capture(g[0], g[1]).some(function (v) { return v; }); }) : [];
          if (co.indexOf(false) >= 0) { co.forEach(function (c, i) { if (c) ghiPhan(i + 1, R0[i]); }); return r; }
        }
        fullDone = true;
        var old = Object.keys(partIds); partIds = {};
        write('full', { score: Number(score) || 0, total: Number(total2) || total(), band: String(band || ''), ans: capture() }).then(function (f) {
          /* nộp cả đề thì thay cho các lần chấm lẻ từng phần trước đó (không đếm trùng) */
          if (f) old.forEach(function (n) { f.fs.deleteDoc(f.fs.doc(f.db, 'testAttempts', f.user.uid + '_' + loadId + '_p' + n)).catch(function () {}); });
        });
      }
      return r;
    };
    wrapped.__nvHist = true;
    window.saveProgressRecord = wrapped;
    /* chấm lẻ: Passage (Reading: gradePart) / Section (Listening: openSectionReview) */
    ['gradePart', 'openSectionReview'].forEach(function (fn) {
      var o = window[fn]; if (typeof o !== 'function' || o.__nvHist) return;
      var w = function (n) {
        var out = o.apply(this, arguments);
        try {
          n = Number(n);
          var R = null; try { R = typeof passageRanges !== 'undefined' ? passageRanges : sectionRanges; } catch (e) { try { R = sectionRanges; } catch (e2) {} }
          var rg = R && R[n - 1];
          if (!REVIEW && !fullDone && rg) ghiPhan(n, rg);
        } catch (e) { console.warn('Night history part', e); }
        return out;
      };
      w.__nvHist = true; window[fn] = w;
    });
    return true;
  }
  if (!hook()) { var hn = 0, ht = setInterval(function () { if (hook() || ++hn > 80) clearInterval(ht); }, 250); }

  /* ---- Chế độ xem lại ---- */
  if (!REVIEW) return;
  function banner(html) {
    var b = document.getElementById('nv-review-banner');
    if (!b) {
      b = document.createElement('div'); b.id = 'nv-review-banner';
      b.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 74px);transform:translateX(-50%);z-index:2147482100;background:#24242A;color:#fff;border-radius:999px;padding:10px 12px 10px 18px;font:700 13.5px "Plus Jakarta Sans",system-ui,sans-serif;display:flex;align-items:center;gap:12px;box-shadow:0 16px 36px -14px rgba(36,36,42,.6);max-width:calc(100vw - 24px)';
      document.body.appendChild(b);
    }
    b.innerHTML = html;
  }
  function go() {
    if (typeof window.startTest !== 'function' || !document.body) return setTimeout(go, 200);
    banner('Đang mở bài làm cũ…');
    fb().then(function (f) {
      if (!f.user) { banner('Đăng nhập để xem lại bài làm'); return; }
      return f.fs.getDoc(f.fs.doc(f.db, 'testAttempts', REVIEW)).then(function (s) {
        if (!s.exists()) { banner('Không tìm thấy bài làm này (có thể đã hết hạn 30 ngày)'); return; }
        var a = s.data();
        try { if (typeof selectMode === 'function') selectMode('practice'); } catch (e) {}
        try { window.startTest(); } catch (e) {}
        setTimeout(function () {
          restore(a.ans, a.from || 1);
          var from = a.from || 1, to = a.part ? from + a.total - 1 : total();
          try { gradeQuestionRange(from, to); } catch (e) {}
          if (a.part) { try { if (KIND === 'listening' && typeof switchSection === 'function') switchSection(a.part); else if (typeof switchPassage === 'function') switchPassage(a.part); } catch (e) {} }
          var d = new Date(a.at);
          banner('Xem lại ' + (a.part ? a.partLabel + ' ' + a.part + ' · ' : 'bài làm ') + d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
            ' · <span style="color:#FFB680">' + a.score + '/' + a.total + (a.band ? ' · Band ' + a.band : '') + '</span>' +
            '<a href="' + location.pathname + '" style="background:#fff;color:#24242A;border-radius:999px;padding:6px 12px;text-decoration:none;font-weight:800;white-space:nowrap">Làm lại</a>');
        }, 600);
      });
    }).catch(function () { banner('Chưa mở được bài làm cũ'); });
  }
  go();
})();

/* ===== Ghi lại CÂU chứa từ học sinh bôi đen trong đề, để Khu vườn từ vựng có câu ví dụ thật cho phần "chép cả câu" ===== */
(function () {
  if (!/\/(reading|listening)\//.test(location.pathname) || window.__nvCtx) return;
  window.__nvCtx = true;
  var t = 0;
  document.addEventListener('selectionchange', function () {
    clearTimeout(t);
    t = setTimeout(function () {
      var sel = window.getSelection && window.getSelection(); if (!sel || sel.isCollapsed) return;
      var w = String(sel).trim(); if (!w || w.length > 60 || w.split(/\s+/).length > 6) return;
      var n = sel.anchorNode; while (n && n.nodeType !== 1) n = n.parentNode;
      while (n && n !== document.body && !/^(P|LI|TD|DIV|SPAN|BLOCKQUOTE)$/.test(n.tagName)) n = n.parentNode;
      if (!n || n === document.body) return;
      var text = (n.innerText || n.textContent || '').replace(/\s+/g, ' ').trim(); if (text.length < w.length + 5) return;
      var sents = text.match(/[^.!?]+[.!?]?/g) || [text], low = w.toLowerCase(), hit = '';
      for (var i = 0; i < sents.length; i++) if (sents[i].toLowerCase().indexOf(low) >= 0) { hit = sents[i].trim(); break; }
      if (!hit || hit.length > 220) return;
      try {
        var m = JSON.parse(localStorage.getItem('nv-word-ctx') || '{}'); m[low] = hit;
        var k = Object.keys(m); if (k.length > 600) k.slice(0, k.length - 600).forEach(function (x) { delete m[x]; });
        localStorage.setItem('nv-word-ctx', JSON.stringify(m));
      } catch (e) {}
    }, 400);
  });
})();

/* ===== "Làm chung" (làm đề cùng bạn bè): tạo link = quyền Astra / Học sinh / giáo viên; ai bấm link vào làm chung thì không cần gói.
   Không sửa code Làm chung trong từng đề: chặn đúng cú bấm "Tạo link làm chung", kiểm tra gói rồi mới cho chạy tiếp.
   Kèm nhãn "MỚI" nhấp nháy trên nút Làm chung cho tới khi người dùng bấm thử lần đầu. ===== */
(function () {
  var SEEN = 'nv-coop-seen';
  var planP = null;
  function plan() {
    if (window.NightPlan) return Promise.resolve(window.NightPlan);
    if (planP) return planP;
    planP = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = '/night-plan.js?v=20261218a'; s.onload = function () { res(window.NightPlan); }; s.onerror = rej; document.head.appendChild(s); });
    return planP;
  }
  function canHost(P) { var r = P.role(), me = P.me(); return r === 'admin' || r === 'student' || (r === 'pro' && P.tierOf(me) === 'astra'); }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#live-session-create-btn') : null;
    if (!b || b.dataset.nvOk) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var old = b.textContent; b.disabled = true; b.textContent = 'Đang kiểm tra tài khoản…';
    plan().then(function (P) { return P.init().then(function () { return P; }); }).then(function (P) {
      b.disabled = false; b.textContent = old;
      if (canHost(P)) { b.dataset.nvOk = '1'; b.click(); return; }
      if (typeof window.closeLiveSessionModal === 'function') window.closeLiveSessionModal();
      P.openUpgrade('Tạo phòng “Làm chung” dành cho tài khoản 🌟 Astra và Học sinh của Night IELTS. Bạn bè bấm vào link của bạn thì làm chung miễn phí — chỉ cần 1 người có Astra.', 'astra');
    }).catch(function () { b.disabled = false; b.textContent = old; alert('Chưa kiểm tra được tài khoản — bạn đăng nhập rồi thử lại nhé.'); });
  }, true);
  /* ghi chú quyền trong hộp thoại + nhãn MỚI trên nút */
  function decorate() {
    var body = document.getElementById('live-session-body');
    if (body && body.querySelector('#live-session-create-btn') && !body.querySelector('.nv-coop-who')) {
      var p = document.createElement('p'); p.className = 'nv-coop-who';
      p.style.cssText = 'margin:12px 0 0;padding:10px 12px;border-radius:12px;background:linear-gradient(120deg,#FFF1F5,#FFF7ED);color:#9A3412;font-size:13px;font-weight:700;line-height:1.5';
      p.textContent = 'Tạo link: tài khoản Astra hoặc Học sinh. Người nhận link: ai cũng vào làm chung được, không cần gói.';
      body.querySelector('#live-session-create-btn').insertAdjacentElement('afterend', p);
    }
  }
  function badge() {
    var btn = document.querySelector('button[onclick="toggleLiveSessionBox()"]');
    if (!btn || btn.dataset.nvNew) return !!btn;
    btn.dataset.nvNew = '1';
    try { if (localStorage.getItem(SEEN)) return true; } catch (e) {}
    if (!document.getElementById('nv-coop-css')) {
      var st = document.createElement('style'); st.id = 'nv-coop-css';
      st.textContent = '.nv-coop-hot{position:relative;animation:nvCoopGlow 1.8s ease-in-out infinite}.nv-coop-hot:after{content:"MỚI";position:absolute;top:-9px;right:-8px;background:linear-gradient(135deg,#FF6B9A,#FF9E5E);color:#fff;font:900 9.5px/1 system-ui,sans-serif;letter-spacing:.06em;padding:4px 6px;border-radius:99px;box-shadow:0 4px 10px -3px rgba(255,107,154,.8)}@keyframes nvCoopGlow{0%,100%{box-shadow:0 0 0 0 rgba(255,107,154,.0)}50%{box-shadow:0 0 0 5px rgba(255,107,154,.35)}}';
      document.head.appendChild(st);
    }
    btn.classList.add('nv-coop-hot');
    btn.addEventListener('click', function () { btn.classList.remove('nv-coop-hot'); try { localStorage.setItem(SEEN, '1'); } catch (e) {} }, { once: true });
    return true;
  }
  var tries = 0, t = setInterval(function () { if (badge() || ++tries > 40) clearInterval(t); }, 250);
  new MutationObserver(decorate).observe(document.documentElement, { childList: true, subtree: true });
})();

/* ===== Chép chính tả từ đề Listening (gói Astra · Học sinh · giáo viên) =====
   Chấm xong Section nào (hoặc nộp cả đề / mở xem lại) thì hiện nút "Chép chính tả": nghe từng câu trong transcript
   bằng AUDIO GỐC của đề (mốc thời gian dò sẵn trong testN-align.json) rồi gõ lại bằng khung Nghe – Gõ.
   Câu nào phải xem đáp án / dùng gợi ý / gõ sai tự vào "Câu nghe sai" để ôn lại, gửi được sang Khu vườn. Logic chung ở luyengo/dictation.js. ===== */
(function () {
  if (!/\/listening\//.test(location.pathname)) return;
  var KEY = 'nv-dict:' + location.pathname, MISS = 'nv-dict-miss:' + location.pathname;
  var REVIEW = /[?&]review=/.test(location.search);
  var ls = function (k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function done() { return ls(KEY) || {}; }
  function mark(n) { var d = done(); if (n === 0) [1, 2, 3, 4].forEach(function (k) { d[k] = 1; }); else d[n] = 1; ls(KEY, d); pill(); }
  function hook() {
    var ok = false;
    if (typeof window.openSectionReview === 'function' && !window.openSectionReview.__nvDict) {
      var o = window.openSectionReview, w = function (n) { var r = o.apply(this, arguments); try { if (Number(n)) mark(Number(n)); } catch (e) {} return r; };
      w.__nvDict = true; w.__nvHist = o.__nvHist; window.openSectionReview = w; ok = true;
    }
    if (typeof window.saveProgressRecord === 'function' && !window.saveProgressRecord.__nvDict) {
      var s = window.saveProgressRecord, w2 = function () { var r = s.apply(this, arguments); try { mark(0); } catch (e) {} return r; };
      w2.__nvDict = true; w2.__nvHist = s.__nvHist; window.saveProgressRecord = w2;
    }
    return ok;
  }
  var tries = 0, t = setInterval(function () { if ((hook() && window.saveProgressRecord && window.saveProgressRecord.__nvDict) || ++tries > 80) clearInterval(t); }, 250);
  if (REVIEW) setTimeout(function () { mark(0); }, 1500);

  var dP = null;
  function lib() { if (window.NVDict) return Promise.resolve(window.NVDict); if (dP) return dP; dP = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = '/luyengo/dictation.js?v=7'; s.onload = function () { res(window.NVDict); }; s.onerror = rej; document.head.appendChild(s); }); return dP; }
  function audioSrc() { try { return typeof AUDIO_SRC !== 'undefined' && AUDIO_SRC ? new URL(AUDIO_SRC, location.href).href : ''; } catch (e) { return ''; } }
  function alignUrl() { var a = audioSrc(); return a ? a.replace(/-audio\.mp3$|\.mp3$/, '') + '-align.json' : ''; }
  function title(n) { var b = document.getElementById('passage-' + n + '-text'); return (b && b.getAttribute('data-title')) || ''; }

  function css() {
    if (document.getElementById('nv-dict-css')) return;
    var st = document.createElement('style'); st.id = 'nv-dict-css';
    st.textContent = '#nv-dict-pill.dock{position:static!important;padding:8px 14px!important;font-size:13px!important;box-shadow:none!important;animation:none!important;flex:none;white-space:nowrap}#nv-dict-pill.dock small{font-size:10px}' + '#nv-dict-pill{position:fixed;right:16px;bottom:18px;z-index:9400;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:12px 18px;background:linear-gradient(135deg,#6C70DC,#9B7BEA);color:#fff;font:800 14px "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer;box-shadow:0 14px 28px -12px rgba(76,63,168,.8);animation:nvDictIn .5s cubic-bezier(.2,1.4,.4,1)}#nv-dict-pill:hover{transform:translateY(-2px)}#nv-dict-pill small{background:#FFD66B;color:#3A2410;border-radius:99px;padding:2px 7px;font-size:10.5px}@keyframes nvDictIn{from{transform:translateY(20px);opacity:0}}' +
      '#nv-dict-ov{position:fixed;inset:0;z-index:100060;background:rgba(27,31,75,.6);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px)}' +
      '#nv-dict-ov .bx{width:100%;max-width:460px;background:#fff;border-radius:26px;padding:20px;font:500 14px/1.5 "Plus Jakarta Sans",system-ui,sans-serif;color:#24242A;max-height:calc(100vh - 32px);overflow:auto}' +
      '#nv-dict-ov h3{margin:0 0 4px;font-size:19px;font-weight:900}#nv-dict-ov p{margin:0 0 12px;color:#6B6B78}' +
      '#nv-dict-ov .it{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:2px solid #E4E4EC;background:#fff;border-radius:16px;padding:12px 14px;margin-bottom:8px;cursor:pointer;font:inherit}#nv-dict-ov .it:hover{border-color:#6C70DC}' +
      '#nv-dict-ov .it b{display:block;font-size:14.5px}#nv-dict-ov .it small{color:#8A8A99}#nv-dict-ov .it .n{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:#EEF0FF;color:#4B4FC0;font-weight:900;flex:none}' +
      '#nv-dict-ov .it.miss .n{background:#FFE4E6;color:#BE123C}#nv-dict-ov .it[disabled]{opacity:.5;cursor:default}' +
      '#nv-dict-ov .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}#nv-dict-ov .bt{border:0;border-radius:999px;padding:10px 14px;font:800 13px inherit;font-family:inherit;cursor:pointer;background:#F0F0F5;color:#24242A}#nv-dict-ov .bt.g{background:#E8F5E9;color:#2E7D32}';
    document.head.appendChild(st);
  }
  function pill() {
    var d = done(), has = Object.keys(d).length || (ls(MISS) || []).length;
    var b = document.getElementById('nv-dict-pill');
    if (!has) { if (b) b.remove(); return; }
    css();
    if (!b) { b = document.createElement('button'); b.id = 'nv-dict-pill'; b.type = 'button'; b.innerHTML = '<i class="fa-solid fa-keyboard"></i> Chép chính tả <small>ASTRA</small>'; b.onclick = function () { lib().then(function (D) { return D.canUse(); }).then(function (ok) { if (ok) menu(); }).catch(function () {}); }; }
    // 14/12: gắn nút lên thanh trên cùng của đề (cạnh "Nộp bài") để không che nút / đáp án ở góc dưới; trang không có thanh đó thì mới để nổi
    var dock = document.querySelector('.header .header-right');
    if (dock) { b.classList.add('dock'); if (b.parentNode !== dock) { var sub = document.getElementById('main-submit-btn'); dock.insertBefore(b, innerWidth < 700 ? dock.firstChild : sub && sub.parentNode === dock ? sub : null); } /* điện thoại: thanh trượt ngang, để nút lên đầu cho dễ thấy */ }
    else if (!b.parentNode) document.body.appendChild(b);
  }
  function menu() {
    var D = window.NVDict; css();
    var d = done(), miss = ls(MISS) || [], ov = document.createElement('div'); ov.id = 'nv-dict-ov';
    var rows = [1, 2, 3, 4].map(function (n) {
      var c = D.sentences(document, n).length; if (!c) return '';
      var ok = d[n];
      return '<button class="it" type="button" data-s="' + n + '"' + (ok ? '' : ' disabled') + '><span class="n">' + n + '</span><span><b>Section ' + n + (title(n) ? ' · ' + esc(title(n)) : '') + '</b><small>' + (ok ? c + ' câu · nghe audio gốc và gõ lại' : 'Chấm đáp án Section này trước để mở') + '</small></span></button>';
    }).join('');
    ov.innerHTML = '<div class="bx"><h3>Chép chính tả</h3><p>Nghe từng câu của đề (audio gốc) rồi gõ lại. Câu nào phải xem đáp án, dùng gợi ý hoặc gõ sai sẽ được lưu vào “Câu nghe sai” để ôn lại.</p>' + rows +
      (miss.length ? '<button class="it miss" type="button" data-miss="1"><span class="n">' + miss.length + '</span><span><b>Ôn lại câu nghe sai</b><small>Những câu bạn chưa nghe ra ở đề này</small></span></button>' : '') +
      '<div class="row">' + (miss.length ? '<button class="bt g" type="button" data-plant><i class="fa-solid fa-seedling"></i> Gieo câu sai vào Khu vườn</button><button class="bt" type="button" data-clear>Xoá danh sách câu sai</button>' : '') + '<button class="bt" type="button" data-x>Đóng</button></div></div>';
    document.body.appendChild(ov);
    var run = function (items, name, review) {
      D.open({ title: 'Chép chính tả · ' + name, items: items, audio: audioSrc(), viKey: review ? '' : location.pathname + ':' + name, onClose: pill, onResult: function (it, bad) {
        var M = ls(MISS) || [], at = M.findIndex(function (x) { return x.s === it.s; });
        if (bad && at < 0) M.push({ s: it.s, who: it.who || '', t0: it.t0, t1: it.t1 });
        if (!bad && at >= 0 && review) M.splice(at, 1);
        ls(MISS, M);
      } });
    };
    ov.onclick = function (e) {
      if (e.target === ov || e.target.closest('[data-x]')) return ov.remove();
      var s = e.target.closest('[data-s]');
      if (s && !s.disabled) {
        ov.remove(); var n = +s.dataset.s;
        D.timing(alignUrl()).then(function (T) {
          var L = D.attach(D.sentences(document, n), T, n).map(function (x, i, a) { x.tag = 'Section ' + n + ' · câu ' + (i + 1) + '/' + a.length; return x; });
          run(L, 'Section ' + n, false);
        });
        return;
      }
      if (e.target.closest('[data-miss]')) { ov.remove(); return run(miss.map(function (x, i) { return { s: x.s, who: x.who || '', t0: x.t0, t1: x.t1, tag: 'Câu nghe sai ' + (i + 1) + '/' + miss.length }; }), 'Câu nghe sai', true); }
      if (e.target.closest('[data-clear]')) { ls(MISS, []); ov.remove(); pill(); return; }
      if (e.target.closest('[data-plant]')) {
        var src = (document.title || 'Listening').replace(/^Night IELTS\s*[-–·]\s*/i, '').slice(0, 50);
        try { var q = JSON.parse(localStorage.getItem('vuon-inbox') || '[]'); localStorage.setItem('vuon-inbox', JSON.stringify(q.concat(miss.map(function (x) { return { t: x.s, m: 'Câu nghe sai · ' + src, s: x.s, l: 'en', src: src }; })).slice(-3000))); } catch (er) {}
        e.target.closest('[data-plant]').innerHTML = '<i class="fa-solid fa-check"></i> Đã gửi — mở Khu vườn để gieo';
      }
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pill); else pill();
})();

/* ===== LÀM LẺ 1 PASSAGE / 1 SECTION: mở đề với ?part=N (từ trang luyen-phan.html) =====
   Tự vào chế độ Luyện tập, chọn đúng phần, ẩn các tab phần khác, Listening tua audio tới đầu section. */
(function () {
  var qs = new URLSearchParams(location.search), part = parseInt(qs.get('part'), 10);
  if (!part || qs.get('assignmentId') || qs.get('liveSession') || qs.get('room')) return;
  function go() {
    if (typeof selectMode !== 'function' || typeof startTest !== 'function') return;
    var setup = document.getElementById('setup-screen'); if (setup && setup.style.display === 'none') return;
    try { selectMode('practice'); } catch (e) {}
    var dd = document.getElementById('passage-dropdown') || document.getElementById('section-dropdown');
    if (dd) { if (![].some.call(dd.options, function (o) { return o.value === String(part); })) return; dd.value = String(part); }
    try { startTest(); } catch (e) { console.warn(e); return; }
    var isL = !!document.getElementById('section-dropdown');
    var st = document.createElement('style');
    st.textContent = '#passage-tabs .tab-btn:not(:nth-child(' + part + ')),#section-tabs .tab-btn:not(:nth-child(' + part + ')),.section-quick-jump button:not(:nth-child(' + part + ')){display:none!important}' +
      '.nv-onepart{position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:9000;background:#24242A;color:#fff;border-radius:999px;padding:8px 8px 8px 16px;font:700 13px "Plus Jakarta Sans",system-ui,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 10px 24px -10px rgba(0,0,0,.5)}' +
      '.nv-onepart a{background:#fff;color:#24242A;border-radius:999px;padding:6px 12px;text-decoration:none;font-weight:800}';
    document.head.appendChild(st);
    var b = document.createElement('div'); b.className = 'nv-onepart';
    var all = location.pathname + location.search.replace(/([?&])part=\d+&?/, '$1').replace(/[?&]$/, '');
    b.innerHTML = 'Đang luyện riêng ' + (isL ? 'Section ' : 'Passage ') + part + ' <a href="luyen-phan.html">Chọn phần khác</a><a href="' + all + '">Làm cả đề</a>';
    b.querySelector('a').href = (location.pathname.split('/').slice(0, -3).join('/') || '') + '/luyen-phan.html';
    document.body.appendChild(b);
    setTimeout(function () { b.style.transition = 'opacity .4s'; b.style.opacity = '.92'; }, 4000);
    if (isL) { var j = document.querySelectorAll('.section-quick-jump button')[part - 1]; if (j) setTimeout(function () { j.click(); var a = document.querySelector('audio'); if (a) try { a.pause(); } catch (e) {} }, 400); }
  }
  if (document.readyState === 'complete') setTimeout(go, 600); else window.addEventListener('load', function () { setTimeout(go, 600); });
})();

/* ===== CHẾ ĐỘ CẢM ỨNG (iPad / máy tính bảng / điện thoại) =====
   - Listening: thanh điều khiển audio to, nổi ở đáy màn hình (gần ngón cái): lùi/tiến 5s–10s, play to, tốc độ, kéo tua.
   - Reading + Listening: nút chỉnh cỡ chữ A− / A+ (nhớ cho lần sau) thay cho việc phải chụm 2 ngón zoom cả trang.
   - Ô điền đáp án ≥ 16px để iPad không tự phóng to trang khi chạm vào ô; lựa chọn, nút, thanh kéo chia đôi to hơn cho dễ chạm. */
(function () {
  var touch = false;
  try { touch = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 1 && /Mac|iPad/.test(navigator.platform || navigator.userAgent)); } catch (e) {}
  if (/[?&]touch=1/.test(location.search)) touch = true;
  // 23/12: laptop / máy bàn cũng có thanh nghe nổi + A−/A+ (chỉ đề Listening); phần phóng to nút cho dễ chạm vẫn chỉ dành cho máy cảm ứng
  if (!touch && !/\/listening\//.test(location.pathname)) return;
  if (touch) document.documentElement.classList.add('nt-touch');
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  var fs = parseFloat(LS('nt-fs')) || 1;
  document.documentElement.style.setProperty('--nt-fs', fs);
  var I = {
    back: '<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/></svg>',
    fwd: '<svg viewBox="0 0 24 24"><path d="M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5z"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M7 14l5-5 5 5z"/></svg>'
  };
  var css = [
    /* chạm ô điền → iPad không tự zoom (iOS zoom khi chữ trong ô < 16px) */
    'html.nt-touch input[type=text],html.nt-touch input:not([type]),html.nt-touch select,html.nt-touch textarea{font-size:16px!important}',
    'html.nt-touch button,html.nt-touch label,html.nt-touch a{touch-action:manipulation}',
    'html.nt-touch .radio-label{min-height:44px;padding:8px 10px!important}',
    'html.nt-touch .radio-label input[type=radio],html.nt-touch input[type=checkbox]{width:22px;height:22px}',
    'html.nt-touch .q-circle{min-width:34px!important;height:34px!important;font-size:14px!important}',
    'html.nt-touch .tab-btn,html.nt-touch .section-quick-jump button{min-height:40px!important;padding:8px 14px!important;font-size:14px!important}',
    'html.nt-touch .panel-resizer{width:30px!important}html.nt-touch .panel-resizer::after{width:8px!important;height:90px!important}',
    /* cỡ chữ */
    /* cỡ chữ: chỉnh bằng JS (applyFs) cho từng chữ trong đề + câu hỏi -> chữ đề, câu hỏi, đáp án to nhỏ đều nhau */
    /* hộp chỉnh cỡ chữ */
    '.nt-fsbox{position:fixed;right:max(10px,env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));z-index:150;display:flex;align-items:center;gap:2px;background:#24242A;border-radius:999px;padding:4px;box-shadow:0 10px 24px -10px rgba(0,0,0,.5)}',
    '.nt-fsbox button{border:0;background:transparent;color:#fff;font:800 17px "Plus Jakarta Sans",system-ui,sans-serif;width:46px;height:46px;border-radius:999px;cursor:pointer}',
    '.nt-fsbox button:active{background:rgba(255,255,255,.18)}.nt-fsbox button.s{font-size:13px}',
    '.nt-fsbox span{color:#C9C9D6;font:700 12px system-ui,sans-serif;min-width:40px;text-align:center}',
    /* thanh audio nổi */
    'html body.nt-has-dock{padding-bottom:calc(150px + env(safe-area-inset-bottom))!important}',
    '.nt-dock{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));z-index:150;width:min(640px,calc(100vw - 150px));background:#24242A;color:#fff;border-radius:26px;padding:10px 14px 12px;box-shadow:0 18px 40px -14px rgba(0,0,0,.55);font-family:"Plus Jakarta Sans",system-ui,sans-serif;user-select:none;-webkit-user-select:none}',
    '.nt-dock .row{display:flex;align-items:center;justify-content:center;gap:10px}',
    '.nt-dock .seek{display:flex;align-items:center;gap:10px;margin-bottom:8px;font:700 13px ui-monospace,Menlo,monospace;color:#C9C9D6}',
    '.nt-dock input[type=range]{flex:1;-webkit-appearance:none;appearance:none;height:30px;background:transparent;margin:0}',
    '.nt-dock input[type=range]::-webkit-slider-runnable-track{height:8px;border-radius:8px;background:linear-gradient(90deg,#FFD66B var(--p,0%),#4A4A57 var(--p,0%))}',
    '.nt-dock input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;border-radius:50%;background:#fff;margin-top:-9px;box-shadow:0 2px 6px rgba(0,0,0,.4)}',
    '.nt-dock input[type=range]::-moz-range-track{height:8px;border-radius:8px;background:#4A4A57}.nt-dock input[type=range]::-moz-range-progress{height:8px;border-radius:8px;background:#FFD66B}.nt-dock input[type=range]::-moz-range-thumb{width:26px;height:26px;border-radius:50%;background:#fff;border:0}',
    '.nt-dock button{border:0;cursor:pointer;color:#fff;background:#3A3A44;border-radius:999px;height:52px;min-width:58px;padding:0 10px;display:inline-flex;align-items:center;justify-content:center;gap:2px;font:800 14px "Plus Jakarta Sans",system-ui,sans-serif}',
    '.nt-dock button:active{transform:scale(.94);background:#4A4A57}',
    '.nt-dock button svg{width:22px;height:22px;fill:currentColor}',
    '.nt-dock .pp{width:70px;height:70px;min-width:70px;background:#FFD66B;color:#24242A}.nt-dock .pp svg{width:34px;height:34px}',
    '.nt-dock .spd{min-width:64px;background:transparent;box-shadow:inset 0 0 0 2px #4A4A57}',
    '.nt-dock .min{position:absolute;top:-14px;right:16px;height:30px;min-width:30px;width:30px;padding:0;background:#3A3A44;box-shadow:0 4px 10px rgba(0,0,0,.35)}.nt-dock .min svg{width:20px;height:20px}',
    '.nt-dock .scr{display:none;background:#fff;color:#24242A;min-width:70px}body.nt-gv .nt-dock .scr{display:inline-flex}body.nt-script .nt-dock .scr,html body .header #ls-scr-h.on{background:#FFD66B!important;color:#24242A!important}@media(max-width:600px){body.nt-gv .nt-dock .scr{display:none}}',
    /* thanh trên cùng nhiều nút: chia tối đa 2 hàng thay vì ép cột trái thành 4 hàng */
    '@media(min-width:901px){html body.nt-has-dock .header{flex-wrap:wrap!important;row-gap:8px}html body.nt-has-dock .header-left{flex:1 1 560px!important;flex-wrap:nowrap!important}html body.nt-has-dock .header-right{flex:0 1 auto!important;max-width:100%;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap!important;margin-left:auto;padding:6px 4px;margin-top:-6px;margin-bottom:-6px}}',
    '.nt-dock .exam{display:none;text-align:center;font-weight:800;font-size:13px;color:#FCA5A5;padding:4px 0}',
    'body.exam-mode .nt-dock .row,body.exam-mode .nt-dock input[type=range]{display:none}body.exam-mode .nt-dock .exam{display:block}',
    '.nt-dock.mini{width:auto;padding:8px;border-radius:999px;left:auto;right:max(12px,env(safe-area-inset-right));bottom:calc(76px + env(safe-area-inset-bottom));transform:none}',
    '.nt-dock.mini .seek,.nt-dock.mini .row>*:not(.pp),.nt-dock.mini .exam{display:none!important}.nt-dock.mini .row{display:flex!important}.nt-dock.mini .pp{width:60px;height:60px;min-width:60px}.nt-dock.mini .min{right:-6px;top:-10px}',
    'html body.nt-has-dock.nt-mini{padding-bottom:calc(90px + env(safe-area-inset-bottom))!important}',
    /* tay nắm kéo thanh audio sang trái / phải (dựng dọc) hoặc về đáy (nằm ngang) */
    '.nt-dock .grip{position:absolute;top:4px;left:50%;transform:translateX(-50%);width:120px;height:18px;margin-top:-3px;display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none}.nt-dock.side-l .grip,.nt-dock.side-r .grip{width:60px;margin-top:2px}.nt-dock.mini .grip{display:none}.nt-dock .grip::after{content:"";width:36px;height:5px;border-radius:5px;background:#5A5A66}',
    'html body.nt-has-dock.nt-free{padding-bottom:calc(150px + env(safe-area-inset-bottom))!important}body:has(#setup-screen:not([style*="none"])) .nt-dock{display:none}.nt-dock,.nt-fsbox{cursor:grab}.nt-fsbox{touch-action:none;user-select:none;-webkit-user-select:none}.nt-fsbox.nt-drag{opacity:.92}',
    '.nt-dock{touch-action:none}.nt-dock input[type=range]{touch-action:none}.nt-dock.nt-drag{transition:none;opacity:.92;cursor:grabbing}.nt-dock.nt-drag *{pointer-events:none}',
    '.nt-dock.side-l,.nt-dock.side-r{width:auto;bottom:auto;top:50%;transform:translateY(-50%);padding:30px 8px 10px;border-radius:26px}',
    '.nt-dock.side-l{left:max(10px,env(safe-area-inset-left))}.nt-dock.side-r{left:auto;right:max(10px,env(safe-area-inset-right))}',
    '.nt-dock.side-l .row,.nt-dock.side-r .row{flex-direction:column;gap:8px}',
    '.nt-dock.side-l button:not(.min),.nt-dock.side-r button:not(.min){min-width:54px;height:46px}.nt-dock.side-l .pp,.nt-dock.side-r .pp{width:62px;height:62px;min-width:62px}',
    '.nt-dock.side-l .seek,.nt-dock.side-r .seek{flex-direction:column;gap:4px;margin:0 0 8px;font-size:11.5px}',
    '.nt-dock .seek .rw{flex:1;display:flex}',
    '.nt-dock.side-l .seek .rw,.nt-dock.side-r .seek .rw{flex:none;display:block;width:30px;height:150px;position:relative}',
    '.nt-dock.side-l .min,.nt-dock.side-r .min{top:-12px;right:-14px}',
    '.nt-dock.side-l .seek input[type=range],.nt-dock.side-r .seek input[type=range]{position:absolute;width:150px;height:30px;left:-60px;top:60px;transform:rotate(90deg)}',
    'html body.nt-has-dock.nt-side{padding-bottom:calc(20px + env(safe-area-inset-bottom))!important}',
    /* laptop dùng chuột: thanh gọn hơn cho đỡ che đề */
    'html:not(.nt-touch) .nt-dock:not(.side-l):not(.side-r):not(.mini){width:min(560px,calc(100vw - 150px));padding:12px 14px 9px;border-radius:22px}html:not(.nt-touch) .nt-dock .seek{margin-bottom:3px}html:not(.nt-touch) .nt-dock button:not(.min){height:40px;min-width:50px;font-size:13px}html:not(.nt-touch) .nt-dock .pp{width:50px!important;height:50px!important;min-width:50px!important}html:not(.nt-touch) .nt-dock .pp svg{width:26px;height:26px}html:not(.nt-touch) .nt-dock button svg{width:19px;height:19px}html:not(.nt-touch) .nt-dock input[type=range]{height:24px;cursor:pointer}',
    '@media(max-height:620px){.nt-dock.side-l .b10,.nt-dock.side-r .b10{display:none}.nt-dock.side-l .seek .rw,.nt-dock.side-r .seek .rw{height:100px}.nt-dock.side-l .seek input[type=range],.nt-dock.side-r .seek input[type=range]{width:100px;left:-35px;top:35px}}',
    '@media(max-width:1100px){body.nt-has-dock:not(.nt-mini) .nt-fsbox{bottom:calc(168px + env(safe-area-inset-bottom))}}',
    '@media(max-width:700px){.nt-dock{width:calc(100vw - 20px);bottom:calc(70px + env(safe-area-inset-bottom))}.nt-dock button{min-width:48px;height:48px}.nt-dock .pp{width:62px;height:62px;min-width:62px}.nt-dock .b10{display:none}}'
  ].join('\n');
  function boot() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    /* --- cỡ chữ --- */
    if (document.querySelector('.passage-text,#questions-container,.questions-block')) {
      var box = document.createElement('div'); box.className = 'nt-fsbox';
      box.innerHTML = '<button type="button" class="s" data-d="-1" aria-label="Chữ nhỏ hơn">A−</button><span id="nt-fsv"></span><button type="button" data-d="1" aria-label="Chữ to hơn">A+</button>';
      var paint = function () { document.documentElement.style.setProperty('--nt-fs', fs); document.getElementById('nt-fsv').textContent = Math.round(fs * 100) + '%'; applyFs(); };
      box.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        fs = Math.max(.8, Math.min(1.6, Math.round((fs + (+b.dataset.d) * .1) * 10) / 10)); LS('nt-fs', fs); paint();
      });
      document.body.appendChild(box); paint();
      // nội dung đổi (chuyển passage / section, hiện lời giải…) -> chỉnh lại cỡ chữ cho phần mới
      var fsT = 0, mo = new MutationObserver(function (ms) {
        if (Math.abs(fs - 1) < 0.01) return;
        // chỉ khi có KHỐI MỚI chèn vào trong đề / câu hỏi (đồng hồ, sóng âm đổi chữ mỗi giây thì bỏ qua, khỏi giật)
        var hit = ms.some(function (m) {
          if (!m.target.closest || m.target.closest('.nt-fsbox,.nt-dock,#annot-toolbar,#note-input-box,#trans-box,.user-annotation')) return false;
          if (![].some.call(m.addedNodes, function (n) { return n.nodeType === 1 && !(n.classList && n.classList.contains('user-annotation')); })) return false;
          return !!m.target.closest('#questions-container,.questions-block,.passage-text') || [].some.call(m.addedNodes, function (n) { return n.nodeType === 1 && n.querySelector && (n.matches('#questions-container,.questions-block,.passage-text') || n.querySelector('.questions-block,.passage-text')); });
        });
        if (!hit) return;
        clearTimeout(fsT); fsT = setTimeout(applyFs, 120);
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
    /* Cỡ chữ cho MỌI chữ trong bài đọc + câu hỏi + ô đáp án theo đúng tỉ lệ gốc (01/12: trước dùng zoom chỉ to ô đáp án
       trên iPad, chữ đề và câu hỏi đứng yên). Mỗi lần: trả về cỡ gốc -> đo -> nhân hệ số. */
    function applyFs() {
      var roots = [].slice.call(document.querySelectorAll('#questions-container,.questions-block,.passage-text'));
      roots = roots.filter(function (r) { return !roots.some(function (o) { return o !== r && o.contains(r); }); });
      var els = [];
      roots.forEach(function (r) { els.push(r); [].push.apply(els, r.querySelectorAll('*')); });
      els = els.filter(function (e) { return !(e instanceof SVGElement) && !/^(BR|SCRIPT|STYLE|IMG|AUDIO|VIDEO|CANVAS)$/.test(e.tagName); });
      els.forEach(function (e) { if (e.__ntfs) { e.style.setProperty('font-size', e.__ntfs.v, e.__ntfs.p); e.__ntfs = null; } });
      if (Math.abs(fs - 1) < 0.01) return;
      var base = els.map(function (e) { return parseFloat(getComputedStyle(e).fontSize) || 0; });
      els.forEach(function (e, i) {
        if (!base[i]) return;
        e.__ntfs = { v: e.style.getPropertyValue('font-size'), p: e.style.getPropertyPriority('font-size') };
        var v = base[i] * fs;
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) v = Math.max(16, v);   // < 16px thì iPad tự phóng to trang khi chạm ô
        e.style.setProperty('font-size', v.toFixed(2) + 'px', 'important');
      });
    }
    /* --- thanh audio nổi (Listening) --- */
    var au = document.getElementById('global-audio'); if (!au) return;
    var dock = document.createElement('div'); dock.className = 'nt-dock';
    var mini = LS('nt-dock-mini') === '1';
    dock.innerHTML = '<span class="grip" aria-label="Kéo để đổi chỗ"></span><button type="button" class="min" aria-label="Thu gọn">' + I.down + '</button>' +
      '<div class="seek"><span id="nt-cur">0:00</span><span class="rw"><input type="range" id="nt-seek" min="0" max="1000" value="0" aria-label="Tua"></span><span id="nt-dur">0:00</span></div>' +
      '<div class="row"><button type="button" class="b10" data-s="-10">' + I.back + '10</button><button type="button" data-s="-5">' + I.back + '5</button>' +
      '<button type="button" class="pp" aria-label="Phát / dừng">' + I.play + '</button>' +
      '<button type="button" data-s="5">5' + I.fwd + '</button><button type="button" class="b10" data-s="10">10' + I.fwd + '</button>' +
      '<button type="button" class="spd" aria-label="Tốc độ">1x</button><button type="button" class="scr" title="Mở transcript cạnh đề, không chấm đáp án (chỉ giáo viên thấy)">Script</button></div>' +
      '<div class="exam">Thi thật: audio phát liên tục, không dừng / tua được</div>';
    document.body.appendChild(dock); document.body.classList.add('nt-has-dock');
    var pp = dock.querySelector('.pp'), seek = dock.querySelector('#nt-seek'), spd = dock.querySelector('.spd'), minB = dock.querySelector('.min');
    /* 23/12: kéo thanh tới CHỖ NÀO CŨNG ĐƯỢC. Sát mép trái / phải -> tự dựng dọc; chỗ khác -> nằm ngang đúng chỗ thả; thả sát đáy giữa -> về chỗ mặc định.
       Vị trí nhớ theo tỉ lệ màn hình (fx, fy = tâm thanh), nên xoay iPad / đổi cỡ cửa sổ vẫn nằm trong màn hình. Nút thu gọn và hộp A−/A+ cũng kéo được. */
    var side = LS('nt-dock-side') || '', J = function (k) { try { return JSON.parse(LS(k) || 'null'); } catch (e) { return null; } };
    var P = { dock: J('nt-dock-pos'), mini: J('nt-mini-pos'), fs: J('nt-fs-pos') }, fsb = document.querySelector('.nt-fsbox'), vv = window.visualViewport;
    var clamp = function (v, a, b) { return Math.max(a, Math.min(Math.max(a, b), v)); };
    var where = function (el, W, H) {   // chỗ đứng (góc trái trên) trên màn hình; null = để CSS lo
      var p = el === fsb ? P.fs : mini ? P.mini : P.dock, w = el.offsetWidth, h = el.offsetHeight; if (!p) return null;
      var y = clamp(p.y * H - h / 2, 16, H - h - 8);
      if (el === dock && !mini && side) return { x: side === 'l' ? 10 : W - 10 - w, y: y };
      return { x: clamp(p.x * W - w / 2, 8, W - w - 8), y: y };
    };
    var KS = ['left', 'top', 'right', 'bottom', 'transform', 'transformOrigin'];
    var place = function () {
      var sc = vv ? vv.scale || 1 : 1, z = Math.abs(sc - 1) >= 0.01, W = z ? vv.width * sc : window.innerWidth, H = z ? vv.height * sc : window.innerHeight;
      [dock, fsb].forEach(function (el) {
        if (!el || el.classList.contains('nt-drag')) return;
        var q = where(el, W, H), w = el.offsetWidth, h = el.offsetHeight, x, y;
        if (!z) {
          KS.forEach(function (k) { el.style[k] = ''; });
          if (q) { el.style.left = q.x + 'px'; el.style.top = q.y + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.transform = 'none'; }
          return;
        }
        /* 21/12: chụm 2 ngón zoom trang -> thanh nghe và hộp A−/A+ vẫn nằm đúng chỗ trên màn hình, đúng cỡ */
        if (q) { x = q.x; y = q.y; }
        else if (el === dock) {
          if (mini) { x = W - 12 - w; y = H - 76 - h; }
          else if (side) { x = side === 'l' ? 10 : W - 10 - w; y = (H - h) / 2; }
          else { x = (W - w) / 2; y = H - 12 - h; }
        } else { x = W - 10 - w; y = H - (!mini && !side && !P.dock && W <= 1100 ? 168 : 14) - h; }
        el.style.left = '0px'; el.style.top = '0px'; el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.transformOrigin = '0 0';
        el.style.transform = 'translate(' + (vv.offsetLeft + x / sc) + 'px,' + (vv.offsetTop + y / sc) + 'px) scale(' + (1 / sc) + ')';
      });
    };
    var paintSide = function () {
      var sd = mini ? '' : side, b = document.body.classList;
      dock.classList.toggle('side-l', sd === 'l'); dock.classList.toggle('side-r', sd === 'r');
      b.toggle('nt-side', !!sd); b.toggle('nt-free', !mini && !sd && !!P.dock); place();
    };
    var setMini = function (v) { mini = v; dock.classList.toggle('mini', v); document.body.classList.toggle('nt-mini', v); minB.innerHTML = v ? I.up : I.down; minB.setAttribute('aria-label', v ? 'Mở rộng' : 'Thu gọn'); LS('nt-dock-mini', v ? '1' : '0'); paintSide(); };
    setMini(mini);
    [dock, fsb].forEach(function (el) {
      if (!el) return; var dn = null, eat = 0;
      el.addEventListener('pointerdown', function (e) {
        if (e.button > 0 || e.ctrlKey || e.target.closest('input')) return;   // kéo thanh tua thì không kéo cả thanh
        if (vv && Math.abs((vv.scale || 1) - 1) > 0.01) return;   // đang zoom trang: không kéo (thanh tự bám màn hình)
        var r = el.getBoundingClientRect(), b = !!e.target.closest('button');
        dn = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height, far: b ? 14 : 6, moved: false };
        if (!b) e.preventDefault();   // không để trình duyệt chọn chữ / cuộn trang khi bắt đầu kéo
      });
      window.addEventListener('pointermove', function (e) {
        if (!dn || e.pointerId !== dn.id) return;
        if (e.buttons === 0 && e.pointerType !== 'touch') return end(e);   // đã nhấc chuột mà không nhận được tín hiệu nhả: thả thanh, không để nó đi theo chuột
        if (!dn.moved && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) < dn.far) return;
        if (!dn.moved) { dn.moved = true; try { el.setPointerCapture(e.pointerId); } catch (er) {} el.classList.add('nt-drag'); el.style.width = dn.w + 'px'; }
        e.preventDefault();
        el.style.left = clamp(e.clientX - dn.dx, 0, window.innerWidth - dn.w) + 'px'; el.style.top = clamp(e.clientY - dn.dy, 0, window.innerHeight - dn.h) + 'px';
        el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.transform = 'none';
      });
      var end = function (e) {
        if (!dn || e.pointerId !== dn.id) return;
        var d = dn; dn = null; if (!d.moved) return; eat = Date.now();
        var W = window.innerWidth, H = window.innerHeight, r = el.getBoundingClientRect(), p = { x: (r.left + r.width / 2) / W, y: (r.top + r.height / 2) / H };
        if (el === fsb) { P.fs = p; LS('nt-fs-pos', JSON.stringify(p)); }
        else if (mini) { P.mini = p; LS('nt-mini-pos', JSON.stringify(p)); }
        else {
          var edge = Math.min(140, W * 0.16);
          side = e.clientX < edge ? 'l' : e.clientX > W - edge ? 'r' : '';
          if (!side && r.bottom > H - 30 && Math.abs(p.x - .5) < .08) p = null;
          P.dock = p; LS('nt-dock-side', side); LS('nt-dock-pos', JSON.stringify(p));
        }
        el.style.width = ''; el.classList.remove('nt-drag'); paintSide();
      };
      window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
      el.addEventListener('click', function (e) { if (Date.now() - eat < 350) { e.stopPropagation(); e.preventDefault(); } }, true);   // vừa kéo xong thì không tính là bấm nút
    });
    minB.onclick = function () { setMini(!mini); };
    if (vv) { vv.addEventListener('resize', place); vv.addEventListener('scroll', place); }
    window.addEventListener('resize', place); window.addEventListener('scroll', function () { if (vv && Math.abs((vv.scale || 1) - 1) >= 0.01) place(); }, { passive: true });
    var fmt = function (t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
    var dragging = false;
    var paintT = function () {
      var d = au.duration || 0; document.getElementById('nt-dur').textContent = fmt(d);
      if (!dragging) { document.getElementById('nt-cur').textContent = fmt(au.currentTime); var p = d ? au.currentTime / d * 1000 : 0; seek.value = p; seek.style.setProperty('--p', p / 10 + '%'); }
    };
    var paintP = function () { pp.innerHTML = au.paused ? I.play : I.pause; };
    ['timeupdate', 'loadedmetadata', 'durationchange', 'seeked'].forEach(function (ev) { au.addEventListener(ev, paintT); });
    ['play', 'pause', 'ended'].forEach(function (ev) { au.addEventListener(ev, paintP); });
    pp.onclick = function () { if (typeof window.toggleAudioPlay === 'function') window.toggleAudioPlay(); else if (au.paused) au.play(); else au.pause(); setTimeout(paintP, 50); };
    dock.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { var n = +b.dataset.s; if (typeof window.seekBy === 'function') window.seekBy(n); else au.currentTime = Math.max(0, au.currentTime + n); }; });
    seek.addEventListener('input', function () { dragging = true; var d = au.duration || 0; document.getElementById('nt-cur').textContent = fmt(seek.value / 1000 * d); seek.style.setProperty('--p', seek.value / 10 + '%'); });
    seek.addEventListener('change', function () { var d = au.duration || 0; if (d) au.currentTime = seek.value / 1000 * d; dragging = false; });
    var SP = [0.75, 1, 1.25, 1.5];
    var paintS = function () { spd.textContent = (au.playbackRate || 1) + 'x'; };
    spd.onclick = function () {
      var i = (SP.indexOf(au.playbackRate) + 1) % SP.length, v = SP[i];
      var sel = document.querySelector('.audio-speed select');
      if (sel) { sel.value = String(v); sel.dispatchEvent(new Event('change', { bubbles: true })); }
      if (typeof window.setAudioSpeed === 'function') window.setAudioSpeed(String(v)); else au.playbackRate = v;
      setTimeout(paintS, 30);
    };
    au.addEventListener('ratechange', paintS);
    paintT(); paintP(); paintS();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* ===== 19/12: TRANSCRIPT LISTENING CHẠY THEO AUDIO (đề bộ Orange inspired / VOL) =====
   - Bấm vào câu nào trong transcript -> audio tua tới đầu câu đó và phát.
   - Audio đang phát -> dòng đang đọc sáng lên, chữ to + đậm hơn; từ đang đọc được tô vàng (chạy chữ như karaoke).
   Dùng mốc thời gian từng từ trong testN-align.json (dò bằng Whisper), đếm từ y như luyengo/dictation.js.
   Không đổi DOM của transcript (tô từ bằng CSS Highlight API) nên tô sáng / ghi chú / dịch của học viên vẫn nguyên.
   Thanh nghe (.nt-dock) nổi trên cùng, kể cả trên bảng Xem lại đáp án. */
(function () {
  if (!/\/listening\/(cam|real)\d+\//.test(location.pathname)) return;
  var PFX = /^([A-Z][A-Z .'’-]{1,30}):\s*/, PFX2 = /^([A-Z][A-Za-z.'’-]*(?: [A-Za-z.'’-]+){0,2}):\s+/;
  var SPLIT = /(?<=[.?!])\s+(?=["'“‘(]?[A-Z0-9])/;
  var norm = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]/g, ''); };
  var cnt = function (s) { return s.split(' ').filter(function (w) { return norm(w); }).length; };
  var T = null, IDX = {}, HL = !!(window.CSS && CSS.highlights && window.Highlight);
  var st = document.createElement('style');
  st.textContent = 'html.nt-tseek [id^="passage-"][id$="-text"] p{cursor:pointer;border-radius:12px;transition:background .2s,font-size .2s,font-weight .2s,box-shadow .2s;padding-left:6px;padding-right:6px}' +
    'html.nt-tseek [id^="passage-"][id$="-text"] p:hover{background:rgba(108,112,220,.07)}' +
    'html.nt-tseek [id^="passage-"][id$="-text"] p.nt-now{background:#FFF6D6!important;font-weight:700;font-size:1.08em;box-shadow:inset 4px 0 0 #F5B400}' +
    '::highlight(nt-word){background-color:#FFD23F;color:#24242A}' +
    'html body .nt-dock{z-index:100050!important}';
  document.head.appendChild(st);

  function load() {
    var a = document.getElementById('global-audio'), src = a && (a.currentSrc || a.getAttribute('src') || (a.querySelector('source') || {}).src);
    try { if (!src && typeof AUDIO_SRC !== 'undefined') src = AUDIO_SRC; } catch (e) {}
    if (!src) return;
    var u = new URL(src, location.href).href.replace(/-audio\.mp3(\?.*)?$|\.mp3(\?.*)?$/, '') + '-align.json';
    fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.s) return; T = j; document.documentElement.classList.add('nt-tseek'); follow();
    }).catch(function () {});
  }
  /* Bảng tra Section n: từng từ (theo chỉ số file mốc) -> vị trí trong DOM; từng đoạn <p> -> khoảng chỉ số */
  function index(n) {
    if (IDX[n]) return IDX[n];
    var box = document.getElementById('passage-' + n + '-text'); if (!box) return null;
    var words = [], paras = [], tok = 0;
    box.querySelectorAll('p').forEach(function (p) {
      var raw = (p.textContent || '').replace(/\s+/g, ' ').trim(), skip = 0, first = tok;
      var m = raw.match(PFX); if (m) skip = cnt(m[1]);
      var nodes = [], tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), nd, full = '';
      while ((nd = tw.nextNode())) { nodes.push([nd, full.length]); full += nd.data; }
      var at = function (off) { for (var k = nodes.length - 1; k >= 0; k--) if (nodes[k][1] <= off) return [nodes[k][0], off - nodes[k][1]]; return null; };
      var re = /\S+/g, mm;
      while ((mm = re.exec(full))) {
        if (!norm(mm[0])) continue;
        if (skip > 0) { skip--; continue; }
        words[tok++] = { p: p, a: at(mm.index), b: at(mm.index + mm[0].length) };
      }
      paras.push({ p: p, a: first, b: tok - 1 });
    });
    return (IDX[n] = { words: words, paras: paras });
  }
  /* chỉ số từ đầu câu chứa vị trí bấm */
  function tokenAt(p, prefixLen) {
    var box = p.closest('[id^="passage-"][id$="-text"]'), n = +(box.id.match(/passage-(\d+)-text/) || [])[1];
    var tok = 0, ps = box.querySelectorAll('p');
    for (var i = 0; i < ps.length; i++) {
      var raw = (ps[i].textContent || '').replace(/\s+/g, ' ').trim(), off = 0;
      var m = raw.match(PFX);
      if (m) off = m[0].length;
      else { var m2 = raw.match(PFX2); if (m2) { tok += cnt(m2[1]); off = m2[0].length; } }
      var body = raw.slice(off);
      if (ps[i] !== p) { tok += cnt(body); continue; }
      var at = Math.max(0, prefixLen - off), pos = 0, parts = body.split(SPLIT);
      for (var k = 0; k < parts.length; k++) {
        var end = pos + parts[k].length;
        if (at <= end || k === parts.length - 1) return { n: n, i: tok };
        tok += cnt(parts[k]); pos = body.indexOf(parts[k + 1], end);
      }
      return { n: n, i: tok };
    }
    return null;
  }
  document.addEventListener('click', function (e) {
    if (!T) return;
    var p = e.target.closest && e.target.closest('[id^="passage-"][id$="-text"] p');
    if (!p || e.target.closest('a,button,input,textarea,.user-annotation,#annot-toolbar')) return;
    var sel = window.getSelection && window.getSelection(); if (sel && String(sel).trim()) return;
    var r = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null, prefix = 0;
    if (!r && document.caretPositionFromPoint) { var cp = document.caretPositionFromPoint(e.clientX, e.clientY); if (cp) { r = document.createRange(); r.setStart(cp.offsetNode, cp.offset); } }
    if (r && p.contains(r.startContainer)) { var pre = document.createRange(); pre.setStart(p, 0); pre.setEnd(r.startContainer, r.startOffset); prefix = pre.toString().replace(/\s+/g, ' ').replace(/^\s+/, '').length; }
    var at = tokenAt(p, prefix); if (!at) return;
    var arr = T.s[at.n], t = arr && arr[at.i]; if (t == null) return;
    var a = document.getElementById('global-audio'); if (!a) return;
    try { a.currentTime = Math.max(0, t - 0.25); var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (er) {}
    if (lastP) lastP.classList.remove('nt-now'); lastP = null; tick(true);
  });

  /* ---- chạy chữ theo audio ---- */
  var lastP = null, lastW = -1, userScrollAt = 0, raf = 0;
  ['wheel', 'touchmove'].forEach(function (ev) { document.addEventListener(ev, function () { userScrollAt = Date.now(); }, { passive: true }); });
  function find(t) {
    for (var n in T.s) {
      var arr = T.s[n]; if (!arr || !arr.length || t < arr[0] - 0.5 || t > arr[arr.length - 1] + 2) continue;
      var lo = 0, hi = arr.length - 1;
      while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (arr[mid] <= t) lo = mid; else hi = mid - 1; }
      return { n: +n, i: lo };
    }
    return null;
  }
  function clear() { if (lastP) lastP.classList.remove('nt-now'); lastP = null; lastW = -1; if (HL) CSS.highlights.delete('nt-word'); }
  function tick(force) {
    var a = document.getElementById('global-audio'); if (!a || !T) return;
    var hit = find(a.currentTime + 0.05);
    var box = hit && document.getElementById('passage-' + hit.n + '-text');
    if (!hit || !box || !box.offsetParent) { clear(); return; }
    var I = index(hit.n), w = I && I.words[hit.i]; if (!w) { clear(); return; }
    if (w.p !== lastP) {
      if (lastP) lastP.classList.remove('nt-now');
      w.p.classList.add('nt-now'); lastP = w.p;
      if (Date.now() - userScrollAt > 4000 || force) {
        var rc = w.p.getBoundingClientRect(), vh = innerHeight;
        if (rc.top < 90 || rc.bottom > vh - 140) w.p.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
    if (HL && hit.i !== lastW && w.a && w.b) {
      lastW = hit.i;
      try { var r = new Range(); r.setStart(w.a[0], w.a[1]); r.setEnd(w.b[0], w.b[1]); CSS.highlights.set('nt-word', new Highlight(r)); } catch (e) {}
    }
  }
  function loop() { tick(); var a = document.getElementById('global-audio'); raf = a && !a.paused ? requestAnimationFrame(loop) : 0; }
  function follow() {
    var a = document.getElementById('global-audio'); if (!a || a.__ntFollow) return; a.__ntFollow = 1;
    a.addEventListener('play', function () { if (!raf) raf = requestAnimationFrame(loop); });
    a.addEventListener('seeked', function () { tick(); });
    a.addEventListener('pause', function () { tick(); });
    if (!a.paused) raf = requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(load, 300); }); else setTimeout(load, 300);
})();

/* ===== 23/12: CHẤM ĐÁP ÁN LISTENING = 2 CỬA SỔ (đề bài | transcript) =====
   Bấm "Chấm đáp án Section n" hoặc ✓ từng câu: một bên là ĐỀ THẬT của section (ô trả lời, đúng / sai, giải thích ngay tại câu), một bên là transcript.
   Khối câu hỏi được DI CHUYỂN vào bảng (không sao chép) như transcript, đóng bảng thì trả về chỗ cũ, nên bài làm / nộp bài / lịch sử không đổi.
   Kéo vạch giữa để chia rộng hẹp, nút "Đổi bên" để hoán chỗ (nhớ cho lần sau). */
(function () {
  if (!/\/listening\//.test(location.pathname)) return;
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  var C = 'html body #review-modal.nt-2 ';
  var css = [
    'html body #review-modal.nt-2{padding:10px!important}' + C + '.review-box{max-width:none!important;width:100%!important;height:100%!important;max-height:none!important;border-radius:22px!important}',
    C + '.review-header{gap:10px;padding:10px 16px!important}' + C + '.review-header h2{flex:1;min-width:0}' + C + '.nt-swap{border:0;border-radius:999px;min-height:40px;padding:0 16px;background:#24242A;color:#fff;font:800 13.5px "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer}',
    C + '.review-pane{padding:18px 20px 40px!important;flex:1 1 0!important;border:0!important;overscroll-behavior:contain}' + C + '#review-right-wrap{order:1;flex:var(--nt-sp,1) 1 0!important;background:#fff}' + C + '.nt-bar{order:2}' + C + '#review-left{order:3}',
    C + '.review-body.sw #review-right-wrap{order:3}' + C + '.review-body.sw #review-left{order:1}',
    C + '.nt-bar{flex:none;width:14px;cursor:col-resize;touch-action:none;background:#ECEBF4;display:grid;place-items:center}' + C + '.nt-bar::after{content:"";width:5px;height:64px;border-radius:9px;background:#B4B3C6}' + C + '.nt-bar.on::after{background:#6C70DC}',
    C + '.review-pane-title{display:flex;align-items:center;gap:10px}' + C + '.nt-sc{background:#24242A;color:#FFD66B;border-radius:999px;padding:4px 12px;font-size:14px;letter-spacing:0;text-transform:none}',
    C + '.transcript-panel{max-height:none!important;overflow:visible!important}' + C + '.transcript-panel .passage-text{max-height:none!important;overflow:visible!important}',
    C + 'input.nt-ok,' + C + 'select.nt-ok{border-color:#177245!important;background:#E3F5EA!important;color:#0E5231!important}' + C + 'input.nt-no,' + C + 'select.nt-no{border-color:#C0392B!important;background:#FDE9E7!important;color:#A32A1E!important}',
    C + '.nt-chk{display:none}',
    'html body.nt-script #review-modal.nt-2 .nt-chk{display:inline-block;background:#6C70DC}',
    '.nt-fbq{display:inline-block;background:#24242A;color:#fff;border-radius:999px;padding:1px 10px;margin-right:8px;font-size:12.5px;font-weight:800}',
    C + '.nt-look{outline:3px solid #FFC94D;outline-offset:4px;border-radius:10px}',
    'html body .nt-dock{z-index:100050!important}html body .nt-fsbox{z-index:100049!important}',
    C + '.questions-block .question-item{min-width:0;max-width:100%}' + C + '.questions-block .feedback-box{box-sizing:border-box;max-width:100%}@media(max-width:1500px){' + C + '.questions-block :has(>label.radio-label){flex-direction:column!important;flex-wrap:nowrap!important;align-items:stretch!important;gap:2px!important;grid-template-columns:1fr!important}}',
    'body.nt-has-dock:not(.nt-side):not(.nt-mini) #review-modal.nt-2 .review-pane{padding-bottom:170px!important}',
    '@media(max-width:760px){' + C + '.review-body{flex-direction:column!important}' + C + '.review-pane{max-height:none!important}' + C + '.nt-bar{width:auto;height:14px;cursor:row-resize}' + C + '.nt-bar::after{width:64px;height:5px}}'
  ].join('\n');
  function install() {
    if (typeof window.openReviewPanel !== 'function' || typeof window.closeReviewPanel !== 'function' || window.openReviewPanel.__nt2) return;
    var modal = document.getElementById('review-modal'), wrap = document.getElementById('review-right-wrap'), left = document.getElementById('review-left'); if (!modal || !wrap || !left) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var body = modal.querySelector('.review-body'), cards = document.getElementById('review-right'), ttl = wrap.querySelector('.review-pane-title');
    var bar = document.createElement('div'); bar.className = 'nt-bar'; bar.setAttribute('role', 'separator'); bar.setAttribute('aria-label', 'Kéo để chia rộng hẹp'); body.insertBefore(bar, wrap);
    var sw = document.createElement('button'); sw.type = 'button'; sw.className = 'nt-swap'; sw.textContent = 'Đổi bên'; modal.querySelector('.review-close-btn').before(sw);
    body.classList.toggle('sw', LS('nt-rv-sw') === '1'); sw.onclick = function () { LS('nt-rv-sw', body.classList.toggle('sw') ? '1' : '0'); };
    var ratio = function (r) { r = Math.max(.25, Math.min(.75, r)); wrap.style.setProperty('--nt-sp', (r / (1 - r)).toFixed(3)); return r; }; ratio(parseFloat(LS('nt-rv-r')) || .5);
    /* 24/12: chỉ chạy khi ĐANG GIỮ chuột trái / ngón tay. Bấm chuột phải hay ctrl+bấm trên Mac mở menu và nuốt mất tín hiệu nhả,
       nên không được tin vào mỗi pointerup: thấy chuột không còn giữ là thả ngay, không thì rê ngang qua là vạch chạy theo. */
    var dg = null, cur = parseFloat(LS('nt-rv-r')) || .5, isCol = function () { return getComputedStyle(body).flexDirection === 'column'; };
    var drop = function () { if (!dg) return; dg = null; bar.classList.remove('on'); body.style.userSelect = body.style.webkitUserSelect = ''; LS('nt-rv-r', cur.toFixed(3)); };
    bar.addEventListener('pointerdown', function (e) {
      drop(); if (e.button !== 0 || e.ctrlKey) return;
      var r = bar.getBoundingClientRect(); dg = { id: e.pointerId, off: isCol() ? e.clientY - r.top - r.height / 2 : e.clientX - r.left - r.width / 2 };
      bar.classList.add('on'); body.style.userSelect = body.style.webkitUserSelect = 'none'; try { bar.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault();
    });
    window.addEventListener('pointermove', function (e) {
      if (!dg || e.pointerId !== dg.id) return; if (e.buttons === 0 && e.pointerType !== 'touch') return drop();
      var b = body.getBoundingClientRect(), v = isCol() ? (e.clientY - dg.off - b.top) / b.height : (e.clientX - dg.off - b.left) / b.width; cur = ratio(body.classList.contains('sw') ? 1 - v : v);
    });
    ['pointerup', 'pointercancel', 'blur'].forEach(function (k) { window.addEventListener(k, drop, true); }); bar.addEventListener('lostpointercapture', drop);
    bar.title = 'Kéo để chia rộng hẹp, bấm đúp để chia đều'; bar.addEventListener('dblclick', function () { cur = ratio(.5); LS('nt-rv-r', '0.5'); });
    /* ghi "Câu n" vào từng ô kết quả (dạng điền ghi chú / bảng xếp các ô liền nhau, không có số thì khó dò) + tô ô trả lời đúng / sai */
    var mk = window.markInputFeedback;
    if (typeof mk === 'function') window.markInputFeedback = function (n) {
      var ok = mk.apply(this, arguments);
      try {
        var fb = document.getElementById('fb-' + n); if (fb && !fb.querySelector('.nt-fbq')) fb.insertAdjacentHTML('afterbegin', '<span class="nt-fbq">Câu ' + n + '</span>');
        [].forEach.call(document.getElementsByName('q' + n), function (i) { if (i.type === 'hidden' || i.type === 'radio') return; i.classList.toggle('nt-ok', !!ok); i.classList.toggle('nt-no', !ok); });
      } catch (e) {}
      return ok;
    };
    document.addEventListener('input', function (e) { if (e.target.classList) e.target.classList.remove('nt-ok', 'nt-no'); }, true);
    var open0 = window.openReviewPanel, close0 = window.closeReviewPanel, moved = null, sec = 0;
    var back = function () { if (moved) { moved.mark.replaceWith(moved.el); moved = null; } };
    window.openReviewPanel = function (n, qs) {
      var q = document.getElementById('questions-p' + n), again = modal.classList.contains('open') && sec === n && moved;
      if (!q) return open0.apply(this, arguments);
      if (!again) {   // đang mở sẵn đúng section (bấm ✓ ngay trong bảng) thì không dời lại transcript lần nữa
        if (modal.classList.contains('open')) window.closeReviewPanel();
        open0.apply(this, arguments); sec = n; cards.innerHTML = '';
        var m = document.createComment('questions'); q.replaceWith(m); moved = { el: q, mark: m }; wrap.appendChild(q); modal.classList.add('nt-2'); left.scrollTop = 0; wrap.scrollTop = 0;
      }
      var ok = q.querySelectorAll('.feedback-box.correct').length, all = qs.length > 1;
      ttl.innerHTML = 'Đề bài' + (all ? '<span class="nt-sc">' + ok + ' / ' + qs.length + ' câu đúng</span>' : '');
      if (!qs.length) return;   // mở bằng nút Script: không chấm
      document.getElementById('review-title').textContent = 'Xem lại đáp án — Section ' + n;
      if (all) { if (again) wrap.scrollTop = 0; return; }
      var c = document.getElementById('q-container-' + qs[0]);
      setTimeout(function () {
        if (c) { c.scrollIntoView({ block: 'center' }); c.classList.add('nt-look'); setTimeout(function () { c.classList.remove('nt-look'); }, 1800); }
        if (document.getElementById('loc-' + qs[0]) && typeof window.highlightPassage === 'function') window.highlightPassage(n, 'loc-' + qs[0]);
      }, 60);
    };
    window.openReviewPanel.__nt2 = true;
    window.closeReviewPanel = function () { back(); modal.classList.remove('nt-2'); document.body.classList.remove('nt-script'); mark(false); sec = 0; return close0.apply(this, arguments); };
    /* 23/12: nút "Script" của giáo viên: mở đúng cửa sổ đề | transcript nhưng KHÔNG chấm, không hiện đáp án. Muốn chấm thì có nút ngay trong cửa sổ. */
    var mark = function (on) { var h = document.getElementById('ls-scr-h'); if (h) h.classList.toggle('on', on); };
    var chk = document.createElement('button'); chk.type = 'button'; chk.className = 'nt-swap nt-chk'; chk.textContent = 'Chấm đáp án'; sw.before(chk);
    chk.onclick = function () { if (sec && typeof window.openSectionReview === 'function') { document.body.classList.remove('nt-script'); mark(false); window.openSectionReview(sec); } };
    window.NTScript = function () {
      if (modal.classList.contains('open')) return window.closeReviewPanel();
      var n = 1; try { n = currentSection; } catch (e) {}
      window.openReviewPanel(n, []);
      document.getElementById('review-title').textContent = 'Section ' + n + ': đề và transcript';
      [].forEach.call(document.querySelectorAll('.explanation-highlight'), function (e) { e.classList.remove('explanation-highlight'); });
      document.body.classList.add('nt-script'); mark(true);
    };
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.nt-dock .scr')) window.NTScript(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open') && !/^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName)) window.closeReviewPanel(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install); else install();
})();

/* ===== 24/12: vạch chia 2 cửa sổ có sẵn trong trang đề Reading: chuột đã nhả mà trang không biết thì thả vạch ra, không để nó chạy theo chuột ===== */
(function () {
  if (!/\/reading\//.test(location.pathname)) return;
  document.addEventListener('mousedown', function (e) { if ((e.button !== 0 || e.ctrlKey) && e.target.closest && e.target.closest('#panel-resizer')) e.stopImmediatePropagation(); }, true);
  document.addEventListener('mousemove', function (e) { if (e.buttons === 0 && document.querySelector('#panel-resizer.dragging')) document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); }, true);
  window.addEventListener('blur', function () { if (document.querySelector('#panel-resizer.dragging')) document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); });
})();
