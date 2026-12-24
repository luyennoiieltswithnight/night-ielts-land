/* Night IELTS — y-goc.js (24/12/2026): trang Writing, đề Task 2 thi thật: nút "Ý của bạn" ở đầu khung đề, mở lại 3 ý đã có trong Kho ý (chuyen.html?tab=y).
   Chỉ chạy khi món Kho ý đang mở (publicSettings/main.moi.khoy) hoặc là admin. Không đụng tới khung viết bài. */
(function () {
  'use strict';
  var dang = '', kho = null, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function deNay() { var m = /^real_(.+)_t2$/.exec(new URLSearchParams(location.search).get('real') || ''); return m ? m[1] : ''; }
  function nhom() { return window.NV_Y ? Promise.resolve() : new Promise(function (r, x) { var s = document.createElement('script'); s.src = 'kho-y.js?v=2'; s.onload = r; s.onerror = x; document.head.appendChild(s); }); }
  function y(P) {   // ý đã lưu của tài khoản này, đọc một lần
    return kho || (kho = P.fb().then(function (o) { return o.fs.getDocs(o.fs.query(o.fs.collection(o.db, 'stories'), o.fs.where('uid', '==', P.me().uid), o.fs.where('kieu', '==', 'y'))); }).then(function (s) { var r = {}; s.forEach(function (d) { var x = d.data(); if (x.nhom) r[x.nhom] = x; }); return r; }).catch(function (e) { kho = null; throw e; }));
  }
  function mo(g, c) {
    var L = { 'lợi': 'Mặt lợi', 'hại': 'Mặt hại', 'cách': 'Cách giải quyết' }, m = document.createElement('div'); m.id = 'yBang';
    m.style.cssText = 'position:fixed;inset:0;z-index:9000;background:rgba(24,22,34,.5);display:flex;align-items:flex-end;justify-content:center;font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#24242A';
    m.innerHTML = '<div role="dialog" aria-modal="true" style="background:#fff;width:100%;max-width:640px;max-height:82dvh;overflow:auto;border-radius:26px 26px 0 0;padding:20px 18px calc(22px + env(safe-area-inset-bottom))"><div style="display:flex;gap:12px;align-items:center"><b style="font-size:19px;font-weight:800;flex:1">' + esc(g.t) + '</b><button type="button" data-x style="border:0;background:#F5F5F9;border-radius:99px;padding:10px 16px;font:800 14px inherit;font-family:inherit;cursor:pointer">Đóng</button></div>' +
      c.y.map(function (x) { return '<div style="border:2px solid #ECECF2;border-radius:18px;padding:12px 15px;margin-top:10px"><span style="font-size:12px;font-weight:800;color:#5B5FD0">' + (L[x.ben] || '') + '</span><b style="display:block;font-size:15.5px;margin:3px 0">' + esc(x.vi) + '</b><div style="font-size:15px;line-height:1.55;font-weight:600">' + esc(x.en) + '</div><div style="font-size:14.5px;line-height:1.55;margin-top:3px">' + esc(x.vs) + '</div></div>'; }).join('') +
      (c.vd ? '<div style="background:#FFF9E8;border-radius:18px;padding:12px 15px;margin-top:10px"><span style="font-size:12px;font-weight:800;color:#7A5200">Ví dụ của bạn</span><div style="font-size:15px;line-height:1.55;font-weight:600;margin-top:3px">' + esc(c.vd) + '</div></div>' : '') +
      '<div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:12px">' + (c.cum || []).map(function (x) { return '<span style="background:#FFF0D9;border-radius:13px;padding:8px 12px;font-size:14px;font-weight:700">' + esc(x.en) + '<small style="display:block;font-weight:500;color:#7A6A50">' + esc(x.vi) + '</small></span>'; }).join('') + '</div></div>';
    m.onclick = function (e) { if (e.target === m || e.target.closest('[data-x]')) m.remove(); }; document.body.appendChild(m);
  }
  function ve(id) {
    var P = window.NightPlan; if (!P || !P.me || !P.me()) return false; var bat = ((P.settings() || {}).moi || {}).khoy; if (!bat && P.role() !== 'admin') return true;
    var h = document.querySelector('#workView .prompt-pane-head'), w = document.getElementById('workView'); if (!h || !w || w.classList.contains('hidden')) return false;
    nhom().then(function () { return y(P); }).then(function (K) {
      if (deNay() !== id) return; var g = window.NV_Y.TIM(id), cu = document.getElementById('yNut'); if (cu) cu.remove(); if (!g) return; var c = K[g.k], b = document.createElement(c ? 'button' : 'a'); b.id = 'yNut';
      if (c) { b.type = 'button'; b.onclick = function () { mo(g, c); }; } else { b.href = 'chuyen.html?tab=y&nhom=' + g.k; b.target = '_blank'; b.rel = 'noopener'; }
      b.style.cssText = 'border:0;background:#FFF0CF;color:#6B4A00;border-radius:99px;padding:6px 13px;font:800 13px "Plus Jakarta Sans",system-ui,sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap'; b.textContent = c ? 'Ý của bạn (' + c.y.length + ')' : 'Chưa có ý?'; var n = h.querySelector('.grow'); h.insertBefore(b, n ? n.nextSibling : null);
    }).catch(function () {});
    return true;
  }
  setInterval(function () { var id = deNay(); if (id === dang && (!id || document.getElementById('yNut'))) return; if (id !== dang) { var b = document.getElementById('yNut'); if (b) b.remove(); dang = ''; ve.xong = ''; } if (id && ve.xong !== id && ve(id)) { dang = id; ve.xong = id; } }, 900);
})();
