/* Night IELTS — chuyen-goc.js (24/12/2026): thẻ "góc kể" từ Kho chuyện, hiện cạnh câu hỏi Part 2 ở trang Speaking.
   Chỉ chạy khi học viên bấm "Nói đề này" ở Kho chuyện (sessionStorage nvGoc trùng packageId đang mở); còn lại không làm gì. */
(function () {
  var g = null; try { g = JSON.parse(sessionStorage.getItem('nvGoc') || 'null'); } catch (e) {}
  var pk = new URLSearchParams(location.search).get('packageId');
  if (!g || !pk || g.p !== pk) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var css = '#nvGoc{padding:16px 18px;background:#FFF5E3;border-radius:22px;margin-bottom:14px;color:#24242A;font-family:"Plus Jakarta Sans",system-ui,sans-serif}#nvGoc .t{display:flex;align-items:center;gap:12px}#nvGoc .t img{width:52px;height:52px;object-fit:contain;flex:none}#nvGoc .t b{display:block;font-size:15.5px;font-weight:800;line-height:1.3}#nvGoc .t a{margin-left:auto;flex:none;font-size:12.5px;font-weight:800;color:#24242A;background:#fff;border-radius:999px;padding:8px 13px;text-decoration:none}#nvGoc p{margin:8px 0 0;font-size:14.5px;line-height:1.5;font-weight:600}#nvGoc details{margin-top:10px}#nvGoc summary{cursor:pointer;font-size:13.5px;font-weight:800}#nvGoc dl{margin:8px 0 0;font-size:14px;line-height:1.5}#nvGoc dt{font-weight:800;color:#8A6A35;font-size:12.5px;margin-top:7px}#nvGoc dd{margin:0}#nvGoc .c{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}#nvGoc .c span{background:#fff;border-radius:12px;padding:7px 11px;font-size:13.5px;font-weight:700}#nvGoc .c small{display:block;font-weight:500;color:#7A6A50;font-size:12px}';
  function dung() {
    var cho = document.getElementById('spNoteCard'), q = document.getElementById('qText'); if (!cho || !q || document.getElementById('nvGoc')) return !!cho;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var d = document.createElement('div'), x = g.g; d.id = 'nvGoc';
    d.innerHTML = '<div class="t"><img src="/khoahoc/img/ira/' + esc(g.img) + '.webp" alt=""><b>' + esc(g.c) + '</b><a href="chuyen.html">Về Kho chuyện</a></div><p>' + esc(g.h) + '</p>' +
      (x ? '<details open><summary>Đường kể từng ý</summary><dl><dt>Mở bằng</dt><dd>' + esc(x.mo) + '</dd>' + (x.y || []).map(function (y) { return '<dt>' + esc(y.c) + '</dt><dd>' + esc(y.n) + '</dd>'; }).join('') + '</dl><div class="c">' + (x.cum || []).map(function (c) { return '<span>' + esc(c.en) + '<small>' + esc(c.vi) + '</small></span>'; }).join('') + '</div></details>' : '');
    cho.parentNode.insertBefore(d, cho);
    var xem = function () { d.style.display = /describe/i.test(q.textContent || '') ? '' : 'none'; };   // chỉ hiện ở câu Part 2
    xem(); new MutationObserver(xem).observe(q, { childList: true, subtree: true, characterData: true });
    return true;
  }
  var n = 0, t = setInterval(function () { if (dung() || ++n > 60) clearInterval(t); }, 250);
})();
