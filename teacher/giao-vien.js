/* Night IELTS — giao-vien.html: tab Trình đọc sách + bảng giá + nút mua (NightPlan.openTeacherBuy) */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return Number(n || 0).toLocaleString('vi-VN') + 'đ'; };

  /* ---------- Trình đọc sách ---------- */
  var R = [
    { img: 'img-reader-upload', t: 'Tải sách PDF lên', p: 'Bấm <b>Chọn sách PDF từ máy</b> (hoặc Tải sách trên thanh trên cùng). Sách mở ngay, lật trang mượt, phóng to thu nhỏ bằng nút +/−.',
      n: ['File nằm trên máy bạn, không bị đăng lên web.', 'Mục lục bên trái giúp nhảy nhanh tới bài cần dạy.', 'Xuất lại PDF kèm ghi chú để gửi học sinh.'] },
    { img: 'img-reader-ai', t: 'Bút AI', p: 'Bật <b>Note</b>, chọn biểu tượng robot, khoanh vùng đoạn chữ trên trang. AI đọc đoạn đó và trả lời theo nút bạn chọn.',
      n: ['Dịch · Giải thích sâu hơn · Gợi ý trả lời · Mẹo nhớ · Đặt câu ví dụ.', 'Nút <b>Khác</b> để hỏi bất kỳ câu nào về đoạn vừa khoanh.', 'Bấm Lưu câu trả lời hay, cuối buổi có <b>Tóm tắt phiên dạy</b>.'] },
    { img: 'img-reader-note', t: 'Ghi chú lên trang sách', p: 'Viết, khoanh, gạch chân bằng nhiều màu như viết lên sách giấy; có bút tô sáng, chữ gõ và cục tẩy.',
      n: ['Trên iPad viết bằng bút Apple Pencil rất mượt.', 'Mở lại sách, ghi chú vẫn còn nguyên.', 'Chụp hình một vùng trang để dán vào slide hoặc gửi nhóm lớp.'] },
    { img: 'img-reader-audio', t: 'Mở file nghe kèm sách', p: 'Bấm biểu tượng tai nghe để mở file audio của sách ngay trong trình đọc: vừa nhìn trang vừa phát cho cả lớp nghe.',
      n: ['Tua lại 5 giây, đổi tốc độ 0.75x – 1.5x.', 'Sóng âm phóng to để bấm đúng đoạn cần nghe lại.', 'Kéo trình phát sang góc màn hình cho gọn.'] }
  ];
  function showR(i) {
    var r = R[i];
    $('#rpane').innerHTML = '<img class="shot" src="teacher/' + r.img + '.webp" alt="' + esc(r.t) + '" loading="lazy">' +
      '<div><h3 style="font-size:20px">' + r.t + '</h3><p style="margin:8px 0 0;line-height:1.6">' + r.p + '</p><div class="note">' + r.n.map(function (x) { return '<div style="padding:3px 0"><i class="fa-solid fa-lightbulb" style="color:#B45309;margin-right:6px"></i>' + x + '</div>'; }).join('') + '</div></div>';
    document.querySelectorAll('#rtabs button').forEach(function (b) { b.classList.toggle('on', +b.dataset.r === i); });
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
      return '<div class="pc' + (s === 30 ? ' hot' : '') + '">' + (s === 30 ? '<span class="rib">Phổ biến</span>' : '') +
        '<div class="seats"><i class="fa-solid fa-user-graduate" style="color:var(--lilac)"></i> ' + s + ' học sinh</div>' +
        '<div class="pr">' + money(pr) + ' <small>/ ' + m + ' tháng</small></div>' +
        '<div class="per">≈ ' + money(Math.round(pr / s / m / 100) * 100) + ' mỗi em mỗi tháng' + (save ? '<span class="save">tiết kiệm ' + save + '%</span>' : '') + '</div>' +
        '<button class="btn ' + (t === 'astra' ? 'gold' : '') + ' w" data-buy="' + s + '">Mua gói ' + s + ' học sinh</button></div>';
    }).join('');
    var cs = Math.max(61, Math.min(500, Number(P.custom) || 61)), cpr = price(t, cs, m);
    cards += '<div class="pc"><div class="seats"><i class="fa-solid fa-users" style="color:var(--lilac)"></i> Trên 60 học sinh</div>' +
      '<div class="row" style="margin-top:8px;gap:6px"><input class="inp" id="pcs" type="number" min="61" max="500" value="' + cs + '"><span class="mut sm b">học sinh</span></div>' +
      '<div class="pr" style="font-size:24px">' + money(cpr) + ' <small>/ ' + m + ' tháng</small></div>' +
      '<div class="per">Gói 60 + ' + money(t === 'astra' ? 20000 : 12000) + ' mỗi em thêm mỗi tháng</div>' +
      '<button class="btn ' + (t === 'astra' ? 'gold' : '') + ' w" data-buy="' + cs + '">Mua gói ' + cs + ' học sinh</button></div>';
    $('#prices').innerHTML = cards;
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
})();
