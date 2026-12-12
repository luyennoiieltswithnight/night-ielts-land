/* Night IELTS — giao-vien.html: tab Trình đọc sách + bảng giá + nút mua (NightPlan.openTeacherBuy) */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return Number(n || 0).toLocaleString('vi-VN') + 'đ'; };

  /* ---------- Trình đọc sách ---------- */
  var R = [
    { img: 'img-reader-upload', t: 'Mở sách PDF', p: 'Kéo thả file PDF, mở ngay trên web.', n: ['Sách nằm trên máy bạn, không bị đăng lên web', 'Mục lục bên trái, nhảy nhanh tới bài cần dạy', 'Phóng to, lật trang mượt khi chiếu lên lớp'] },
    { img: 'img-reader-ai', t: 'Bút AI', p: 'Khoanh một đoạn trên trang, AI trả lời ngay bên cạnh.', n: ['Dịch, giải thích ngữ pháp, gợi ý đáp án', 'Hỏi thêm bất kỳ câu nào về đoạn vừa khoanh', 'Lưu câu trả lời hay để dùng lại'] },
    { img: 'img-reader-note', t: 'Ghi chú lên trang', p: 'Viết, khoanh, tô sáng như trên sách giấy.', n: ['Nhiều màu bút, bút tô sáng, cục tẩy', 'Viết mượt bằng Apple Pencil trên iPad', 'Mở lại sách, ghi chú vẫn còn'] },
    { img: 'img-reader-audio', t: 'File nghe kèm sách', p: 'Vừa xem trang vừa phát audio cho cả lớp.', n: ['Tua lại 5 giây, đổi tốc độ 0.75x – 1.5x', 'Sóng âm giúp bấm đúng đoạn cần nghe lại', 'Kéo trình phát sang góc cho gọn'] }
  ];
  function showR(i) {
    var r = R[i];
    $('#rpane').innerHTML = '<img src="teacher/' + r.img + '.webp" alt="' + esc(r.t) + '" loading="lazy">' +
      '<div><h3>' + r.t + '</h3><p>' + r.p + '</p><ul>' + r.n.map(function (x) { return '<li><i class="fa-solid fa-circle-check"></i>' + x + '</li>'; }).join('') + '</ul><a class="btn li" href="mindset0/docsach.html" style="margin-top:18px">Mở Trình đọc sách</a></div>';
    document.querySelectorAll('#rtabs button').forEach(function (b) { b.classList.toggle('on', +b.dataset.r === i); });
    var rp = $('#rpane'); rp.classList.remove('sw'); void rp.offsetWidth; rp.classList.add('sw');
  }
  document.querySelectorAll('#rtabs button').forEach(function (b) { b.onclick = function () { showR(+b.dataset.r); }; });
  showR(0);

  /* ---------- Bảng giá ---------- */
  var P = { tier: 'pro', m: 1, custom: 80 };
  function price(t, s, m) { return window.NightPlan ? NightPlan.teacherPrice(t, s, m) : 0; }
  function draw() {
    var t = P.tier, m = P.m;
    var cards = [15, 30, 60].map(function (s) {
      var pr = price(t, s, m), base = price(t, s, 1) * m, save = base > pr ? Math.round((1 - pr / base) * 100) : 0;
      return '<div class="pc p' + ({ 15: 1, 30: 2, 60: 3 })[s] + (s === 30 ? ' hot' : '') + '">' + (s === 30 ? '<span class="rib">Phổ biến</span>' : '') +
        '<div class="seats"><i class="fa-solid fa-user-graduate"></i>' + s + ' học sinh</div>' +
        '<div class="pr">' + money(pr) + ' <small>/ ' + m + ' tháng</small></div>' +
        '<div class="per">≈ ' + money(Math.round(pr / s / m / 100) * 100) + ' / em / tháng' + (save ? '<span class="save">tiết kiệm ' + save + '%</span>' : '') + '</div>' +
        '<button class="btn ' + (t === 'astra' ? 'gold' : '') + ' w" data-buy="' + s + '">Chọn gói này</button></div>';
    }).join('');
    var cs = Math.max(61, Math.min(500, Number(P.custom) || 61)), cpr = price(t, cs, m);
    cards += '<div class="pc p4"><div class="seats"><i class="fa-solid fa-users"></i>Trên 60 học sinh</div>' +
      '<div class="row" style="margin-top:8px;gap:6px"><input class="inp" id="pcs" type="number" min="61" max="500" value="' + cs + '"><span class="mut sm b">học sinh</span></div>' +
      '<div class="pr" style="font-size:24px">' + money(cpr) + ' <small>/ ' + m + ' tháng</small></div>' +
      '<div class="per">+' + money(t === 'astra' ? 20000 : 12000) + ' mỗi em thêm / tháng</div>' +
      '<button class="btn ' + (t === 'astra' ? 'gold' : '') + ' w" data-buy="' + cs + '">Chọn gói này</button></div>';
    var pe = $('#prices'); pe.innerHTML = cards; pe.classList.remove('sw'); void pe.offsetWidth; pe.classList.add('sw');
    var inp = $('#pcs'); if (inp) inp.onchange = function () { P.custom = inp.value; draw(); };
    document.querySelectorAll('[data-buy]').forEach(function (b) { b.onclick = function () { buy(+b.dataset.buy); }; });
  }
  function buy(seats) {
    if (!window.NightPlan) return;
    NightPlan.fb().then(function (o) {
      if (o.auth.currentUser) return NightPlan.openTeacherBuy(P.tier, seats, P.m);
      if (!window.NightLogin) return NightPlan.openTeacherBuy(P.tier, seats, P.m);
      NightLogin.open({ auth: o.auth, authM: o.authM, title: 'Đăng nhập để mua gói', note: 'Đăng nhập bằng Gmail bạn sẽ dùng để quản lý lớp.' });
      var un = o.authM.onAuthStateChanged(o.auth, function (u) { if (u) { try { un(); } catch (e) {} setTimeout(function () { NightPlan.openTeacherBuy(P.tier, seats, P.m); }, 600); } });
    });
  }
  document.querySelectorAll('#ptier button').forEach(function (b) { b.onclick = function () { P.tier = b.dataset.t; document.querySelectorAll('#ptier button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); }; });
  document.querySelectorAll('#pmon button').forEach(function (b) { b.onclick = function () { P.m = +b.dataset.m; document.querySelectorAll('#pmon button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); }; });
  if (/[?&]tier=astra/.test(location.search)) { P.tier = 'astra'; document.querySelectorAll('#ptier button').forEach(function (x) { x.classList.toggle('on', x.dataset.t === 'astra'); }); }
  (function wait() { if (window.NightPlan && NightPlan.teacherPrice) draw(); else setTimeout(wait, 100); })();
  /* hiện dần khi cuộn tới */
  (function reveal() {
    var els = document.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (e) { io.observe(e); });
  })();
})();
