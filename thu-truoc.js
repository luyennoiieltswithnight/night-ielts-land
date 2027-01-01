/* NIGHT IELTS · 24/12/2026 · CHO THỬ TRƯỚC RỒI MỚI NÓI TỚI GIÁ (chạy trên trang Speaking)
   Chỉ dành cho tài khoản miễn phí và chỉ khi admin bật công tắc publicSettings/main.moi.thutruoc.
   1. Chưa có bài nào được chấm: dải nhắc phía trên nút ghi âm.
   2. Vừa chấm xong lần đầu của một câu, hôm nay còn lượt: mời nói lại đúng câu đó.
   3. Vừa nói lại xong: đặt lần 1 cạnh lần 2, chỉ ra lỗi đã sửa được, rồi mới nhắc tới gói.
   Trang Speaking gọi window.__spAfterResult(bài vừa chấm, các lần làm của câu đó) mỗi khi hiện kết quả. */
(function () {
  'use strict';
  var P = function () { return window.NightPlan; }, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var IRA = '/khoahoc/img/ira/', soBai = null;
  function bat() { var s = P() && P().settings(); return !!(s && s.moi && s.moi.thutruoc) || /[?&]xemthu=1/.test(location.search); }
  function mienPhi() { try { return P().role() === 'user' && !P().skillPlan(P().me()); } catch (e) { return false; } }
  function duocChay() { return bat() && (mienPhi() || /[?&]xemthu=1/.test(location.search)); }
  function css() {
    if (document.getElementById('nvt-css')) return;
    var st = document.createElement('style'); st.id = 'nvt-css';
    st.textContent = '.nvt{position:relative;overflow:hidden;border-radius:24px;padding:18px 20px;margin:0 0 14px;color:#fff;background:radial-gradient(120% 120% at 100% 100%,#A8562B 0,rgba(168,86,43,0) 46%),linear-gradient(135deg,#2B2360 0,#40308A 62%,#4B3A9B 100%);font-family:"Plus Jakarta Sans",system-ui,sans-serif}' +
      '.nvt h3{margin:0;font-size:20px;line-height:1.3;font-weight:800;letter-spacing:-.01em;color:#fff}.nvt p{margin:6px 0 0;font-size:14.5px;line-height:1.5;color:#DAD6F5;font-weight:500}.nvt b{color:#FFD87A}' +
      '.nvt .h{display:flex;gap:14px;align-items:center}.nvt .h img{width:74px;height:74px;object-fit:contain;flex:none}.nvt .h>div{min-width:0;flex:1}' +
      '.nvt ul{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:7px}.nvt li{background:rgba(255,255,255,.1);border-radius:14px;padding:9px 13px;font-size:14.5px;line-height:1.45;overflow-wrap:anywhere}.nvt li s{color:#C9C3EE;text-decoration-color:#FF9C8A;text-decoration-thickness:2px}.nvt li i{font-style:normal;color:#A9A2DD;margin:0 7px}' +
      '.nvt .bt{display:flex;flex-wrap:wrap;gap:9px;margin-top:16px}.nvt button,.nvt a.b{border:0;cursor:pointer;border-radius:99px;padding:12px 20px;font:800 15px/1.2 "Plus Jakarta Sans",system-ui,sans-serif;text-decoration:none;display:inline-flex;align-items:center;gap:8px}' +
      '.nvt .v{background:linear-gradient(135deg,#FFD36B,#FFA94D);color:#2A1E05}.nvt .t{background:rgba(255,255,255,.16);color:#fff}.nvt .v:hover,.nvt .t:hover{filter:brightness(1.07)}.nvt button:focus-visible,.nvt a.b:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
      '.nvt .so{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap}.nvt .so>div{line-height:1}.nvt .so small{display:block;font-size:12.5px;font-weight:700;color:#C9C3EE;margin-bottom:6px}.nvt .so .n{font-size:44px;font-weight:800;letter-spacing:-.03em;color:#C9C3EE}.nvt .so .m .n{font-size:64px;color:#fff}.nvt .so .l{font-size:19px;font-weight:800;color:#2A1E05;background:#FFD36B;border-radius:99px;padding:7px 13px;margin-bottom:8px;animation:nvtp .5s .55s cubic-bezier(.2,1.6,.4,1) both}@keyframes nvtp{from{transform:scale(0)}}' +
      '.nvt .tc{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:16px}.nvt .tc span{background:rgba(255,255,255,.1);border-radius:12px;padding:8px 10px;font-size:12px;font-weight:700;color:#C9C3EE;line-height:1.3}.nvt .tc b{display:block;font-size:15px;color:#fff;margin-top:3px;white-space:nowrap}.nvt .tc .len b{color:#FFD87A}' +
      '@media(max-width:560px){.nvt{padding:16px;border-radius:20px}.nvt h3{font-size:18px}.nvt .h img{width:60px;height:60px}.nvt .tc{grid-template-columns:1fr 1fr}.nvt .so{gap:13px}.nvt .so .n{font-size:38px}.nvt .so .m .n{font-size:56px}.nvt .so .l{font-size:16px;padding:6px 11px}.nvt .bt>*{flex:1 1 auto;justify-content:center}}@media(prefers-reduced-motion:reduce){.nvt .so .l{animation:none}}';
    document.head.appendChild(st);
  }
  function hop(id, cho, html) {
    css(); var d = document.getElementById(id); if (!d) { d = document.createElement('div'); d.id = id; }
    d.className = 'nvt'; d.innerHTML = html; if (d.parentNode !== cho || cho.firstElementChild !== d) cho.insertBefore(d, cho.firstChild); return d;
  }
  function bo(id) { var d = document.getElementById(id); if (d) d.remove(); }
  var diem = function (r) { var o = r && r.scores && Number(r.scores.overall); return isFinite(o) && o > 0 ? o : null; };
  var loiThat = function (r) { return (r.edits || []).filter(function (e) { return e && e.find && e.status !== 'uncertain' && e.type !== 'Máy nghe nhầm' && !e.asrPossible; }); };
  var nang = { 'Cấu trúc câu': 5, 'Thì': 5, 'Hoà hợp chủ–vị': 5, 'Dạng động từ': 5, 'Trật tự từ': 4, 'Dạng từ': 4, 'Số ít / số nhiều': 3, 'Dùng từ': 3, 'Collocation': 3, 'Giới từ': 2, 'Đại từ': 2, 'Liên từ': 2, 'Mạo từ': 1 };
  function gonLoi(e) { var c = function (s) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > 80 ? s.slice(0, 78) + '…' : s; }; return '<li><s>' + esc(c(e.find)) + '</s><i>→</i>' + (e.replace ? '<b>' + esc(c(e.replace)) + '</b>' : 'bỏ đi') + '</li>'; }
  var chuan = function (s) { return ' ' + String(s || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' '; };
  var so1 = function (n) { return Number(n).toFixed(1); };

  /* số lượt đã chấm hôm nay, tính cả bài vừa xong (máy chủ cho tài khoản miễn phí 2 lượt mỗi ngày) */
  function luotHomNay(r) {
    var dau = new Date().setHours(0, 0, 0, 0), uid = (P().me() || {}).uid;
    return P().lightAttempts(uid, ['createdAt'], 'attempt').then(function (a) { return a.filter(function (x) { return x.id !== r.id && x.createdAt !== r.createdAt && (x.createdAt || 0) >= dau; }).length + 1; }).catch(function () { return 1; });
  }
  /* ---- sau mỗi lần hiện kết quả ---- */
  window.__spAfterResult = function (r, cac) {
    var hop0 = document.getElementById('resultBox'); if (!hop0) return;
    bo('nvtKq'); if (!r || !duocChay() || Date.now() - (r.createdAt || 0) > 15 * 60000 || diem(r) == null) return;
    cac = (cac || []).filter(function (x) { return diem(x) != null; }).sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    var i = cac.findIndex(function (x) { return x.id === r.id; }), truoc = i > 0 ? cac[i - 1] : null, homNay = new Date().setHours(0, 0, 0, 0);
    soBai = Math.max(soBai || 0, 1);
    luotHomNay(r).then(function (n) {
      if (window.__spCurRecord && window.__spCurRecord !== r && window.__spCurRecord.id !== r.id) return;   // đã sang bài khác
      if (truoc && r.createdAt - truoc.createdAt < 36 * 36e5) soSanh(hop0, truoc, r, n);
      else if ((r.createdAt || 0) >= homNay && n < 2) moiLai(hop0, r);
    });
  };
  function moiLai(hop0, r) {
    var l = loiThat(r).sort(function (a, b) { return (nang[b.type] || 0) - (nang[a.type] || 0); }).slice(0, 2), h = diem(r);
    var d = hop('nvtKq', hop0, '<div class="h"><img src="' + IRA + 'study_english_ondoku_6827.webp" alt=""><div><h3>' + (l.length ? 'Sửa ' + (l.length === 1 ? '1 chỗ' : '2 chỗ') + ' này rồi nói lại đúng câu vừa rồi' : 'Nói lại câu này một lần nữa, dài và rõ hơn') + '</h3><p>Trên Night IELTS, ai nói lại ngay câu vừa được sửa thì tăng trung bình <b>0.5 band</b>. Lượt thứ hai hôm nay của bạn cũng miễn phí.</p></div></div>' +
      (l.length ? '<ul>' + l.map(gonLoi).join('') + '</ul>' : '') + '<div class="bt"><button type="button" class="v" data-lai>Nói lại câu này</button></div>');
    d.querySelector('[data-lai]').onclick = function () { if (window.startRetry) startRetry(); };
  }

  function soSanh(cho, a, b, luot) {
    var x = diem(a), y = diem(b), len = Math.round((y - x) * 10) / 10, T2 = chuan(b.transcript), loi = loiThat(a);
    var xong = loi.filter(function (e) { return chuan(e.find).trim().length > 2 && T2.indexOf(chuan(e.find)) < 0; });
    var coDung = xong.filter(function (e) { return e.replace && T2.indexOf(chuan(e.replace)) >= 0; }), kheo = (coDung.length ? coDung : xong).slice(0, 3);
    var TC = [['fluency', 'Trôi chảy'], ['lexical', 'Từ vựng'], ['grammar', 'Ngữ pháp'], ['pronunciation', 'Phát âm']];
    var o = function (r, k) { var c = r.criteria && r.criteria[k], v = c && c.band != null ? Number(c.band) : r.scores ? Number(r.scores[k]) : NaN; return isFinite(v) && v > 0 ? v : null; };
    var tc = TC.map(function (t) { var u = o(a, t[0]), v = o(b, t[0]); if (b.diemLe && u != null) u = Math.floor(u);   /* từ 01/01/2027 tiêu chí là điểm tròn: bài trước đó cũng tròn xuống để so công bằng */ return u == null || v == null ? '' : '<span class="' + (v > u ? 'len' : '') + '">' + t[1] + '<b>' + (u % 1 ? so1(u) : u) + ' → ' + (v % 1 ? so1(v) : v) + '</b></span>'; }).join('');
    var tieude = len > 0 ? 'Cùng một câu, lần hai hơn lần một' : len === 0 ? 'Điểm bằng lần trước, nhưng bài đã khác' : 'Lần này thấp hơn một chút, chuyện thường khi mới sửa';
    var gia = '';
    try { gia = P().money(P().planPrice('astra', 1)); } catch (e) {}
    var kc = (P().settings() || {}).moi && P().settings().moi.chuyen;
    var d = hop('nvtKq', cho, '<div class="so"><div><small>Lần 1</small><span class="n">' + so1(x) + '</span></div><div class="m"><small>Lần 2</small><span class="n" data-n="' + x + '">' + so1(y) + '</span></div>' + (len > 0 ? '<div class="l">+' + so1(len) + ' band</div>' : '') + '</div>' +
      '<h3 style="margin-top:14px">' + tieude + '</h3>' +
      (kheo.length ? '<p>' + (coDung.length ? 'Lần này bạn đã nói đúng:' : 'Lỗi của lần trước đã hết:') + '</p><ul>' + kheo.map(gonLoi).join('') + '</ul>' : len <= 0 ? '<p>Đọc lại phần “Vì sao sửa?” bên dưới, mai nói câu này thêm một lần nữa.</p>' : '') +
      (tc ? '<div class="tc">' + tc + '</div>' : '') +
      '<p style="margin-top:16px">' + (luot >= 2 ? 'Hôm nay bạn đã dùng hết 2 lượt miễn phí, mai có 2 lượt mới. Muốn luyện tiếp ngay thì gói Astra' : 'Hôm nay bạn còn 1 lượt miễn phí. Muốn luyện thoải mái thì gói Astra') + (gia ? ' <b>' + gia + '</b> một tháng' : '') + ', chấm không giới hạn.</p>' +
      '<div class="bt"><button type="button" class="v" data-goi>Xem gói Astra</button>' + (kc ? '<a class="b t" href="chuyen.html">Thử Kho chuyện</a>' : '<a class="b t" href="index.html">Về trang chủ</a>') + '</div>');
    d.querySelector('[data-goi]').onclick = function () { P().openUpgrade('', 'astra', true); };
    var n = d.querySelector('[data-n]');
    if (n && len > 0 && !(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches)) { var t0 = performance.now(); (function buoc(t) { var p = Math.min(1, (t - t0) / 800); n.textContent = so1(x + (y - x) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(buoc); })(t0); }
  }

  /* ---- chưa có bài nào: dải nhắc trên chỗ ghi âm ---- */
  function lanDau() {
    var r = document.getElementById('recSection'); if (!r) return;
    var an = r.classList.contains('hidden') || soBai !== 0 || !duocChay();
    if (an) { bo('nvtDau'); return; }
    if (document.getElementById('nvtDau')) return;
    hop('nvtDau', r, '<div class="h"><img src="' + IRA + 'speech_woman_1523.webp" alt=""><div><h3>Câu đầu tiên miễn phí, cứ nói tự nhiên</h3><p>Nói 20 đến 40 giây, vấp cũng không sao. AI cho band ước tính và chỉ đúng chỗ bạn sai, rồi bạn nói lại để thấy điểm đổi.</p></div></div>');
  }
  var cho = setInterval(function () {
    if (!P() || !P().settings() || !P().me()) return;
    clearInterval(cho); if (!duocChay()) return;
    P().fb().then(function (o) {
      var u = o.auth.currentUser; if (!u) return;
      return o.fs.getDocs(o.fs.query(o.fs.collection(o.db, 'speakingAttempts'), o.fs.where('studentId', '==', u.uid), o.fs.limit(1))).then(function (s) {
        soBai = Math.max(soBai || 0, s.size); lanDau();
        var r = document.getElementById('recSection'); if (r) new MutationObserver(lanDau).observe(r, { attributes: true, attributeFilter: ['class'] });
      });
    }).catch(function () {});
  }, 400);
  setTimeout(function () { clearInterval(cho); }, 60000);
})();
