/* Night IELTS — chuyen-goc.js (24/12/2026): thẻ "góc kể" từ Kho chuyện, hiện cạnh câu hỏi Part 2 ở trang Speaking.
   Chỉ chạy khi học viên bấm "Nói đề này" ở Kho chuyện (sessionStorage nvGoc trùng packageId đang mở).
   Thêm 2 lối vào Kho chuyện khi admin đã mở món này: dải ở trang chọn đề, và dòng nhắc ở đề Part 2 chưa có góc kể. */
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
(function () {
  var q = new URLSearchParams(location.search), pk = q.get('packageId') || '', m = pk.match(new RegExp('^' + ((window.SP_FORECAST || {}).id || 'fc') + '_p23_(\\d+)$')), g = null;
  try { g = JSON.parse(sessionStorage.getItem('nvGoc') || 'null'); } catch (e) {}
  if (q.get('embed') || q.get('assignmentId') || q.get('live') || (pk && !m) || (g && g.p === pk && pk)) return;
  function ve() {
    var P = window.NightPlan, bat = ((P.settings() || {}).moi || {}).chuyen; if (!bat && P.role() !== 'admin') return true;
    var cho = document.getElementById(m ? 'spNoteCard' : 'fcHub'); if (!cho) return false; if (document.getElementById('nvVaoKho')) return true;
    var a = document.createElement('a'); a.id = 'nvVaoKho'; a.href = 'chuyen.html' + (m ? '?de=' + (+m[1] - 1) : '');
    a.style.cssText = 'display:flex;align-items:center;gap:' + (m ? 12 : 18) + 'px;text-decoration:none;font-family:"Plus Jakarta Sans",system-ui,sans-serif;margin:0 0 14px;border-radius:' + (m ? 20 : 26) + 'px;padding:' + (m ? '12px 16px' : '16px 20px') + ';' + (m ? 'background:#FFF5E3;color:#24242A' : 'background:radial-gradient(80% 160% at 100% 100%,#A8562B 0,rgba(168,86,43,0) 60%),linear-gradient(135deg,#2B2360,#40308A 60%,#4B3A9B);color:#fff');
    a.innerHTML = '<img src="/khoahoc/img/ira/kaizoku_takara_2978.webp" alt="" style="height:' + (m ? 46 : 78) + 'px;flex:none"><span style="flex:1;min-width:0"><b style="display:block;font-size:' + (m ? 15 : 19) + 'px;font-weight:800;line-height:1.3">' + (m ? 'Chưa biết kể gì cho đề này?' : 'Kho chuyện: một chuyện, cả chục đề') + '</b><span style="display:block;font-size:14px;line-height:1.45;margin-top:3px;font-weight:500;color:' + (m ? '#5A5A6A' : '#DAD6F5') + '">' + (m ? 'Lấy một chuyện thật của bạn, web chỉ góc kể cho đúng đề.' : 'Bạn kể chuyện thật của mình, web chỉ ra đề Part 2 nào dùng được chuyện đó.') + '</span></span><span aria-hidden="true" style="flex:none;font-weight:800;font-size:20px">→</span>';
    cho.parentNode.insertBefore(a, cho); return true;
  }
  var n = 0, t = setInterval(function () { if (++n > 80) return clearInterval(t); if (!window.NightPlan || !NightPlan.me()) return; if (!t || t < 0) return; clearInterval(t); t = -1; NightPlan.init().then(function () { var k = 0, z = setInterval(function () { if (ve() || ++k > 60) clearInterval(z); }, 300); }); }, 300);
})();
