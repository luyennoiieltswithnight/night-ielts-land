/* Night IELTS — night-class.js (trang chủ): ô "Gói giáo viên" ngay dưới phần chào.
   - Giáo viên còn gói / admin: lối tắt Lớp học · Giao bài · Tiến độ · Trình đọc sách
   - Học sinh trong lớp của giáo viên: "Lớp của X · Night IELTS" + nhận xét mới của giáo viên
   - Tài khoản khác / khách: giới thiệu ngắn gói giáo viên (ẩn được)
   Cần night-plan.js (NightPlan.fb, nvUserDocREST). */
(function () {
  if (window.__nightClass) return; window.__nightClass = true;
  var box = document.getElementById('nv-teacher'); if (!box) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dmy(t) { var d = new Date(t); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  var CSS = '#nv-teacher{margin:18px 0 4px}#nv-teacher:empty{display:none}' +
    '.nvt{display:flex;align-items:center;gap:14px;flex-wrap:wrap;border-radius:24px;padding:16px 18px;position:relative;overflow:hidden}' +
    '.nvt.t{background:linear-gradient(120deg,#1B1F4B,#3B3A78);color:#fff}.nvt.s{background:linear-gradient(120deg,#FFF7DD,#FFF1E7);border:1px solid #F6E3BE;color:#24242A}.nvt.p{background:#fff;border:1px solid #EEEEF3;color:#24242A}' +
    '.nvt img{height:64px;flex:none}.nvt .tx{flex:1;min-width:200px}.nvt .k{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;opacity:.8}' +
    '.nvt h4{margin:4px 0 2px;font-size:18px;font-weight:800;line-height:1.25}.nvt p{margin:0;font-size:13.5px;line-height:1.5;opacity:.85}' +
    '.nvt .bs{display:flex;gap:8px;flex-wrap:wrap}.nvt .b{display:inline-flex;align-items:center;gap:7px;border-radius:999px;padding:9px 14px;font-weight:800;font-size:13px;text-decoration:none;white-space:nowrap;border:0;cursor:pointer;font-family:inherit}' +
    '.nvt.t .b{background:rgba(255,255,255,.14);color:#fff}.nvt.t .b.m{background:linear-gradient(90deg,#F5B82E,#FF9E5E);color:#24242A}' +
    '.nvt.s .b{background:#24242A;color:#fff}.nvt.p .b{background:#24242A;color:#fff}.nvt .x{position:absolute;right:10px;top:8px;border:0;background:none;font-size:18px;color:#A3A3B2;cursor:pointer}' +
    '.nvt-notes{margin-top:10px;display:grid;gap:8px}.nvt-n{background:#fff;border-radius:16px;padding:10px 12px;font-size:13.5px;border:1px solid #F1E4C8}.nvt-n b{display:block;font-size:12.5px;color:#92400E;margin-bottom:2px}.nvt-n button{margin-top:6px;border:0;background:#F4F4F7;border-radius:99px;padding:5px 10px;font:700 12px inherit;font-family:inherit;cursor:pointer}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  var IMG = 'khoahoc/img/ira/';
  var HIDE = 'nvtPromoHide';

  function promo() {
    try { if (Number(localStorage.getItem(HIDE) || 0) > Date.now()) return; } catch (e) {}
    box.innerHTML = '<div class="nvt p"><button class="x" aria-label="Ẩn">×</button><img src="' + IMG + 'school_class_8861.webp" alt="" onerror="this.remove()"><div class="tx"><span class="k"><i class="fa-solid fa-person-chalkboard"></i> Dành cho giáo viên</span>' +
      '<h4>Mở lớp của bạn trên Night IELTS</h4><p>Giao bài 4 kỹ năng, AI chấm Speaking và Writing cho cả lớp, bảng tiến độ từng em, kèm Trình đọc sách có bút AI. Từ 250.000đ/tháng cho 15 học sinh.</p></div>' +
      '<div class="bs"><a class="b" href="giao-vien.html">Xem gói giáo viên</a></div></div>';
    box.querySelector('.x').onclick = function () { try { localStorage.setItem(HIDE, String(Date.now() + 14 * 864e5)); } catch (e) {} box.innerHTML = ''; };
  }
  function teacher(u) {
    var p = u.role === 'admin' ? null : (u.tPlan || {}), on = u.role === 'admin' || (p && Number(p.until) > Date.now());
    box.innerHTML = '<div class="nvt t"><img src="' + IMG + 'school_class_8861.webp" alt="" onerror="this.remove()"><div class="tx"><span class="k"><i class="fa-solid fa-crown"></i> ' +
      (u.role === 'admin' ? 'Admin' : (p.tier === 'astra' ? 'Giáo viên Astra' : 'Giáo viên Pro')) + '</span><h4>Lớp học của bạn</h4><p>' +
      (on ? (p ? p.seats + ' chỗ học sinh · còn hạn đến hết ' + dmy(Number(p.until) - 1) : 'Quản lý lớp, giao bài, xem tiến độ học sinh.') : 'Gói giáo viên đã hết hạn. Gia hạn để học sinh dùng lại AI và nhận bài.') + '</p></div>' +
      '<div class="bs"><a class="b m" href="lop.html"><i class="fa-solid fa-users"></i> Quản lý lớp</a><a class="b" href="lop.html" data-tab="assign"><i class="fa-solid fa-paper-plane"></i> Giao bài</a>' +
      '<a class="b" href="mindset0/docsach.html"><i class="fa-solid fa-book-open"></i> Trình đọc sách</a>' + (on ? '' : '<a class="b m" href="giao-vien.html#gia">Gia hạn</a>') + '</div></div>';
    box.querySelectorAll('[data-tab]').forEach(function (a) { a.onclick = function () { try { sessionStorage.setItem('lop-tab', a.getAttribute('data-tab')); } catch (e) {} }; });
  }
  function student(u, o) {
    var v = u.viaT;
    box.innerHTML = '<div class="nvt s"><img src="' + IMG + 'international_school_good_5031.webp" alt="" onerror="this.remove()"><div class="tx"><span class="k"><i class="fa-solid fa-chalkboard-user"></i> Lớp của bạn</span>' +
      '<h4>Lớp của ' + esc(v.tname || 'giáo viên') + ' · Night IELTS</h4><p>' + esc(v.cname || '') + ' · Học sinh của ' + esc(v.tname || 'giáo viên') + ' (' + (v.tier === 'astra' ? 'Astra' : 'Pro') + ') · AI chấm ' + (v.tier === 'astra' ? '20 lượt Speaking + 7 bài Writing mỗi ngày, học cả 5 khoá' : '15 lượt Speaking + 4 bài Writing mỗi ngày') + ', đến hết ' + dmy(Number(v.until) - 1) + '.</p><div class="nvt-notes"></div></div>' +
      '<div class="bs"><a class="b" href="lop.html"><i class="fa-solid fa-list-check"></i> Bài cần làm</a></div></div>';
    // nhận xét mới của giáo viên trên bài đã giao
    (window.NightPlan.lightDocs ? window.NightPlan.lightDocs('assignments', { studentId: u.uid }, ['title', 'tNote', 'tNoteSeen', 'tNoteAt']) : Promise.resolve([])).then(function (ds) {   // 24/12: chỉ lấy phần nhận xét
      var L = []; ds.forEach(function (a) { if (a.tNote && !a.tNoteSeen) L.push({ id: a.id, a: a }); });
      L.sort(function (x, y) { return (y.a.tNoteAt || 0) - (x.a.tNoteAt || 0); });
      var n = box.querySelector('.nvt-notes'); if (!n || !L.length) return;
      n.innerHTML = L.slice(0, 3).map(function (x) { return '<div class="nvt-n" data-id="' + x.id + '"><b><i class="fa-solid fa-comment"></i> Nhận xét: ' + esc(x.a.title || '') + '</b>' + esc(x.a.tNote).replace(/\n/g, '<br>') + '<br><button type="button">Đã xem</button></div>'; }).join('');
      n.querySelectorAll('button').forEach(function (b) {
        b.onclick = function () { var el = b.closest('.nvt-n'); o.fs.updateDoc(o.fs.doc(o.db, 'assignments', el.getAttribute('data-id')), { tNoteSeen: true }).catch(function () {}); el.remove(); };
      });
    }).catch(function () {});
  }
  function go() {
    if (!window.NightPlan) return setTimeout(go, 300);
    window.NightPlan.fb().then(function (o) {
      o.authM.onAuthStateChanged(o.auth, function (user) {
        if (!user) return promo();
        window.nvUserDocREST(user).catch(function () { return o.fs.getDoc(o.fs.doc(o.db, 'users', user.uid)); }).then(function (s) {
          var u = s.exists() ? s.data() : {}; u.uid = user.uid; u.role = u.role || 'user';
          if (u.role === 'admin' || u.role === 'teacher') return teacher(u);
          if (u.viaT && Number(u.viaT.until) > Date.now()) return student(u, o);
          if (u.role === 'student') { box.innerHTML = ''; return; }   // học sinh của Night: không cần quảng cáo
          promo();
        }).catch(promo);
      });
    }).catch(function () {});
  }
  go();
})();
