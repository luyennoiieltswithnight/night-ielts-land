/* NIGHT IELTS · 24/12/2026 · Trang chủ: lối vào các món mới + công tắc bật tắt cho admin.
   Mỗi món có 1 công tắc ở publicSettings/main.moi.<tên>. Tắt thì chỉ admin thấy và vào được, bật thì học viên thấy ngay ở lần mở trang kế tiếp.
   index.html gọi NightMoi.mount(tài khoản) khi đăng nhập, NightMoi.unmount() khi đăng xuất. */
(function () {
  'use strict';
  var IRA = 'khoahoc/img/ira/', P = function () { return window.NightPlan; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var MON = [
    { k: 'giahan', t: 'Gia hạn sớm giảm 20%', d: 'Gói còn 7 ngày trở lại mà gia hạn trước ngày hết thì giảm 20%. Người khác không thấy.', link: 'don-hang.html' },
    { k: 'thutruoc', t: 'Cho thử trước rồi mới hiện giá', d: 'Khách chưa có bài nào được chấm mà mở bảng giá thì được mời thử 1 câu trước.', link: 'speaking.html?packageId=fc2026q3_p1_01&q=0&xemthu=1' },
    { k: 'chuyen', t: 'Kho chuyện', d: 'Kể chuyện thật, web chỉ ra trả lời được đề Part 2 nào.', link: 'chuyen.html' },
    { k: 'bankhac', t: 'Xem bạn khác trả lời', d: 'Nút dưới mỗi câu Speaking: xem câu trả lời của người khác theo band, giấu tên. Chỉ lấy câu của người đã bấm đồng ý góp.', link: 'speaking.html?packageId=fc2026q3_p1_01&q=0' },
    { k: 'giongminh', t: 'Nghe chính mình', d: 'Học viên nói một câu, web sửa lỗi rồi nói lại câu đúng bằng giọng của bạn ấy.', link: 'giong-minh.html' },
    { k: 'khoy', t: 'Kho ý cho Writing', d: '140 đề Task 2 thi thật gom vào 12 nhóm. Mỗi nhóm học viên có sẵn 3 ý và 1 ví dụ của mình. Nằm trong Kho chuyện.', link: 'chuyen.html?tab=y' },
    { k: 'benhan', t: 'Bệnh án lỗi', d: 'Lỗi hay mắc khi nói, viết và bẫy hay dính khi đọc, nghe. Chữa bằng chính câu của mình.', link: 'benh-an.html' },
    { k: 'nhinlai', t: '30 ngày qua bạn lên được gì', d: 'Hiện cho người sắp hết gói hoặc vừa hết gói.', link: 'nhin-lai.html' },
    { k: 'demthi', t: 'Đêm thi Chủ nhật', d: 'Thi Listening và Reading 20h Chủ nhật. Học viên phải đăng ký trước, bạn xem được bao nhiêu người đăng ký.', link: 'dem-thi.html' }
  ];
  var CSS = '#nv-moi{margin:26px 0 0}#nv-moi .nm-luoi{display:grid;grid-template-columns:repeat(12,1fr);gap:14px}' +
    '.nm-the{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;min-height:178px;grid-column:span var(--c,4);border-radius:28px;padding:20px;text-decoration:none;color:#24242A;isolation:isolate;transition:transform .2s,box-shadow .2s}' +
    '.nm-the:hover{transform:translateY(-3px);box-shadow:0 24px 40px -26px rgba(36,30,90,.7)}.nm-the:focus-visible{outline:3px solid #6C70DC;outline-offset:3px}' +
    '.nm-the img{position:absolute;z-index:-1;object-fit:contain;right:14px;top:14px;height:96px;max-width:46%;transition:transform .3s cubic-bezier(.2,1.4,.4,1)}.nm-the:hover img{transform:translateY(-5px) rotate(-2deg)}' +
    '.nm-the b{display:block;font-size:19px;font-weight:800;letter-spacing:-.015em;line-height:1.25}.nm-the span{display:block;margin-top:5px;font-size:13.5px;line-height:1.5;font-weight:600;color:#4B4B57}' +
    '.nm-to{grid-column:span 8;min-height:196px;color:#fff;background:radial-gradient(90% 130% at 100% 100%,#A8562B 0,rgba(168,86,43,0) 60%),linear-gradient(135deg,#2B2360,#40308A 60%,#4B3A9B)}.nm-to b{font-size:27px;max-width:62%;line-height:1.2}.nm-to span{color:#DAD6F5;font-size:14.5px;max-width:58%}.nm-to img{height:82%;top:9%;right:22px;max-width:38%}' +
    '.nm-to .nm-di{align-self:flex-start;margin-top:14px;max-width:none;background:linear-gradient(135deg,#FFD36B,#FFA94D);color:#2A1E05;border-radius:99px;padding:11px 18px;font-weight:800;font-size:14.5px}' +
    '.nm-hong{background:#FFE4E9}.nm-vang{background:#FFF0CF}.nm-xanh{background:#DDF3E7}.nm-tim{background:#E6E6FB}' +
    '.nm-day{grid-column:span 12;min-height:0;flex-direction:row;align-items:center;justify-content:flex-start;gap:18px;padding:16px 22px;background:linear-gradient(100deg,#FFE9C2,#FFD3B0)}.nm-day img{position:static;height:78px;max-width:none}.nm-day>div{flex:1;min-width:0}.nm-day .nm-di{flex:none;margin:0;background:#24242A;color:#fff;border-radius:99px;padding:12px 18px;font-weight:800;font-size:14.5px}' +
    '.nm-tatmo{position:absolute;left:16px;top:16px;z-index:1;margin:0!important;background:#24242A;color:#FFD36B!important;border-radius:99px;padding:5px 11px;font-size:11.5px!important;font-weight:800!important;line-height:1.2!important;max-width:none!important}' +
    '.nm-to .nm-tatmo{left:auto;right:16px}.nm-ad{margin-top:14px;border-radius:24px;background:#24242A;color:#fff;padding:16px 18px}.nm-ad>summary{cursor:pointer;font-weight:800;font-size:15px;list-style:none;display:flex;align-items:center;gap:10px}.nm-ad>summary::-webkit-details-marker{display:none}.nm-ad>summary small{font-weight:600;color:#B9B7CC;font-size:13px}' +
    '.nm-hang{display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;padding:12px 0;border-top:1px solid rgba(255,255,255,.1)}.nm-hang:first-of-type{margin-top:12px}.nm-hang b{font-size:14.5px;font-weight:800}.nm-hang p{margin:2px 0 0;font-size:13px;color:#C6C4D8;line-height:1.45}.nm-hang a{color:#FFD36B;font-weight:800;font-size:13.5px;text-decoration:none;white-space:nowrap;padding:8px 4px}' +
    '.nm-gat{width:50px;height:30px;border:0;border-radius:99px;background:#5A5A68;position:relative;cursor:pointer;transition:background .2s;flex:none}.nm-gat i{position:absolute;left:4px;top:4px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}.nm-gat[aria-checked=true]{background:#1FA971}.nm-gat[aria-checked=true] i{transform:translateX(20px)}.nm-gat:disabled{opacity:.5}.nm-gat:focus-visible{outline:3px solid #FFD36B;outline-offset:2px}' +
    '@media(max-width:900px){.nm-the{grid-column:span 6}.nm-to,.nm-day,.nm-le{grid-column:span 12}}@media(max-width:560px){.nm-the{min-height:176px;padding:16px;border-radius:24px}.nm-the:not(.nm-to):not(.nm-day){padding-top:84px}.nm-the img{height:62px;right:12px;top:14px}.nm-the b{font-size:16.5px}.nm-the span{font-size:12.5px}.nm-to{padding:18px;min-height:0}.nm-to b{font-size:22px;max-width:none;order:1}.nm-to span{order:2;max-width:none}.nm-to .nm-di{order:3}.nm-to img{position:static;height:92px;max-width:none;align-self:flex-start;margin-bottom:8px}.nm-day{flex-wrap:wrap;gap:12px}.nm-day img{height:60px}.nm-day .nm-di{width:100%;text-align:center}.nm-hang{grid-template-columns:auto 1fr}.nm-hang a{grid-column:2;padding:0}}' +
    '@media(prefers-reduced-motion:reduce){.nm-the,.nm-the img,.nm-gat i{transition:none}}';
  var U = null, cau = null;
  function moi() { var s = P() && P().settings(); return (s && s.moi) || {}; }
  function hop() {
    var el = document.getElementById('nv-moi'); if (el) return el;
    var ref = document.getElementById('nv-skills'); if (!ref) return null;
    if (!document.getElementById('nm-css')) { var st = document.createElement('style'); st.id = 'nm-css'; st.textContent = CSS; document.head.appendChild(st); }
    el = document.createElement('div'); el.id = 'nv-moi'; ref.parentNode.insertBefore(el, ref); return el;
  }
  /* gói sắp hết (còn 7 ngày) hoặc vừa hết trong 14 ngày */
  function sapHet() {
    var m = P().me(), t = m && m.role === 'pro' ? Number(m.proUntil) || 0 : 0; if (!t) return null;
    var n = Math.ceil((t - Date.now()) / 864e5); return n <= 7 && n >= -14 ? n : null;
  }
  function gioThi(ms) { var d = new Date(ms + 7 * 36e5), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getUTCHours() + 'h' + (d.getUTCMinutes() ? p(d.getUTCMinutes()) : '') + ' ' + ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'][d.getUTCDay()] + ' ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1); }
  /* huy chương pixel: vàng, bạc, đồng */
  function huy(i) {
    var c = ['#F2B632,#FFE08A,#C98A12', '#B9C0CE,#E9EDF5,#8891A3', '#D08A52,#F0BE94,#A3622E'][i].split(','), m = { r: '#D9484F', d: c[2], g: c[0], l: c[1] };
    return '<svg viewBox="0 0 6 8" width="14" shape-rendering="crispEdges" role="img" aria-label="Hạng ' + (i + 1) + '" style="vertical-align:-3px;margin-right:7px">' + ['.r..r.', '.rrrr.', '..rr..', '.dggd.', 'dgllgd', 'dglggd', 'dggggd', '.dggd.'].map(function (r, y) { return r.split('').map(function (k, z) { return k === '.' ? '' : '<rect x="' + z + '" y="' + y + '" width="1.02" height="1.02" fill="' + m[k] + '"/>'; }).join(''); }).join('') + '</svg>';
  }
  function theThi() {
    var t = cau && cau.toi, x = cau && cau.xong, now = Date.now(), top = x && x.top && x.top.length;
    var dk = !!(cau && cau.dk), n = (cau && cau.so) || 0;
    if (t && now >= t.at && now < t.den && (dk || U.role === 'admin')) return { b: 'Đêm thi đang mở', s: 'Cửa đóng lúc ' + gioThi(t.vao || t.at + 9e5).split(' ')[0] + '. Vào liền kẻo lỡ.' };
    if (t && now >= t.at && now < t.den) return { b: 'Đêm thi đang diễn ra', s: 'Đêm nay chỉ mở cho bạn đã đăng ký. Vào đăng ký đêm sau nhé.' };
    if (top && !(t && t.at - now < 26 * 36e5)) return { b: 'Top 3 đêm thi vừa rồi', s: x.top.slice(0, 3).map(function (y, i) { return huy(i) + esc(y.ten) + ', ' + y.tong + ' câu'; }).join('<br>') + (t ? '<br>Đêm tới: ' + gioThi(t.at) : '') };   // top 3 nằm đây cả tuần, tới tối trước đêm kế mới nhường chỗ cho lời mời
    if (t) return { b: esc(t.ten || 'Đêm thi Chủ nhật'), s: gioThi(t.at) + ', thi Listening và Reading. ' + (U.role === 'admin' ? (n ? n + ' bạn đã đăng ký.' : 'Chưa ai đăng ký.') : dk ? 'Bạn đã đăng ký rồi.' : 'Đăng ký trước mới vào thi được.' + (n >= 5 ? ' Đã có ' + n + ' bạn.' : '')) };
    return { b: 'Đêm thi Chủ nhật', s: 'Cả web làm chung một đề, chấm liền, có bảng xếp hạng.' };
  }
  function ve() {
    var el = hop(); if (!el || !U) return;
    var m = moi(), ad = U.role === 'admin', co = function (k) { return !!m[k] || ad; }, nhan = function (k) { return ad && !m[k] ? '<span class="nm-tatmo">Học viên chưa thấy</span>' : ''; }, h = '';
    var het = sapHet();
    if ((het !== null && co('nhinlai')))
      h += '<a class="nm-the nm-day" href="nhin-lai.html"><img src="' + IRA + 'kaidan_woman_noboru.webp" alt=""><div><b>30 ngày qua bạn lên được gì?</b><span>' + (het > 0 ? 'Gói của bạn còn ' + het + ' ngày. Xem lại mình đã đi được tới đâu.' : 'Gói của bạn vừa hết. Bài và tiến độ vẫn còn nguyên, xem lại chặng vừa rồi nhé.') + '</span></div><span class="nm-di">Xem lại</span></a>';
    var o = '';
    if (co('chuyen')) o += '<a class="nm-the nm-to" href="chuyen.html">' + nhan('chuyen') + '<img src="' + IRA + 'kaizoku_takara_2978.webp" alt=""><b>Kể 8 chuyện thật, gặp đề nào cũng có chuyện để nói</b><span>Bạn kể bằng tiếng Việt cũng được. Web chỉ ra chuyện đó trả lời được đề Part 2 nào và nên kể theo góc nào.</span><span class="nm-di">Vào Kho chuyện</span></a>';
    if (co('giongminh')) o += '<a class="nm-the nm-vang" href="giong-minh.html">' + nhan('giongminh') + '<img src="' + IRA + 'music_recording_singer_woman_5761.webp" alt=""><b>Nghe chính mình</b><span>Bạn nói một câu, web sửa lỗi rồi nói lại câu đúng bằng giọng của bạn.</span></a>';
    if (co('demthi')) { var t = theThi(); o += '<a class="nm-the nm-tim" href="dem-thi.html">' + nhan('demthi') + '<img src="' + IRA + 'test_shiken_woman.webp" alt=""><b>' + t.b + '</b><span>' + t.s + '</span></a>'; }
    if (co('benhan')) o += '<a class="nm-the nm-hong" href="benh-an.html">' + nhan('benhan') + '<img src="' + IRA + 'bansoukou_2609.webp" alt=""><b>Bệnh án lỗi</b><span>Lỗi nói, viết và bẫy đọc, nghe đang kéo band của bạn xuống. Chữa trong 5 phút.</span></a>';
    if (co('khoy')) o += '<a class="nm-the nm-xanh" href="chuyen.html?tab=y">' + nhan('khoy') + '<img src="' + IRA + 'av/girl_idea.webp" alt=""><b>Kho ý Writing</b><span>140 đề Task 2 gom vào 12 nhóm. Mỗi nhóm bạn để sẵn 3 ý và 1 ví dụ của mình.</span></a>';
    if (o) {   // chia cột cho kín hàng: thẻ to 8 cột + 1 thẻ nhỏ, các thẻ còn lại chia đều; điện thoại 2 thẻ một hàng, lẻ thì thẻ cuối rộng cả hàng
      var tam = document.createElement('div'); tam.innerHTML = o;
      var nho = [].slice.call(tam.querySelectorAll('.nm-the:not(.nm-to)')), coTo = !!tam.querySelector('.nm-to'), con = coTo ? nho.slice(1) : nho;
      con.forEach(function (x) { x.style.setProperty('--c', con.length > 3 ? 3 : 12 / con.length); }); if (nho.length % 2) nho[nho.length - 1].classList.add('nm-le');
      h += tam.innerHTML;
    }
    h = h ? '<div class="nm-luoi">' + h + '</div>' : '';
    if (ad) h += '<details class="nm-ad"' + (sessionStorage.nmMo ? ' open' : '') + '><summary>Công tắc món mới <small>' + MON.filter(function (x) { return m[x.k]; }).length + ' trên ' + MON.length + ' món đang mở cho học viên</small></summary>' +
      MON.map(function (x) { return '<div class="nm-hang"><button type="button" class="nm-gat" role="switch" aria-checked="' + !!m[x.k] + '" aria-label="' + esc(x.t) + '" data-gat="' + x.k + '"><i></i></button><div><b>' + esc(x.t) + '</b><p>' + esc(x.d) + '</p></div><a href="' + x.link + '">Mở xem</a></div>'; }).join('') + '</details>';
    el.innerHTML = h;
    var dt = el.querySelector('.nm-ad'); if (dt) dt.ontoggle = function () { if (dt.open) sessionStorage.nmMo = 1; else delete sessionStorage.nmMo; };
    el.querySelectorAll('[data-gat]').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.gat, bat = b.getAttribute('aria-checked') !== 'true', d = {}; b.disabled = true;
        d['moi.' + k] = bat; d['moiLuc.' + k + (bat ? '_bat' : '_tat')] = Date.now();
        P().fb().then(function (o) { return o.fs.updateDoc(o.fs.doc(o.db, 'publicSettings', 'main'), d); }).then(function () { var s = P().settings(); s.moi = Object.assign({}, s.moi); s.moi[k] = bat; ve(); })
          .catch(function (e) { b.disabled = false; alert('Chưa lưu được: ' + (e.code || e.message)); });
      };
    });
  }
  /* đêm thi sắp tới + mình đăng ký chưa + bao nhiêu bạn + kết quả đêm vừa rồi (vài lần đọc, chỉ khi món này đang mở hoặc là admin) */
  function docThi() {
    if (!(moi().demthi || (U && U.role === 'admin'))) return;
    P().fb().then(function (o) {
      return Promise.all([
        o.fs.getDocs(o.fs.query(o.fs.collection(o.db, 'exams'), o.fs.where('den', '>', Date.now()), o.fs.orderBy('den'), o.fs.limit(3))).then(function (s) { var r = null; s.forEach(function (d) { var x = d.data(); if (!r && !x.thu) r = Object.assign({ id: d.id }, x); }); return r; }).catch(function () { return null; }),
        o.fs.getDoc(o.fs.doc(o.db, 'publicSettings', 'demthi')).then(function (d) { var x = d.exists() ? d.data() : null; return x && Date.now() - x.at < 7 * 864e5 ? x : null; }).catch(function () { return null; })]).then(function (r) {
        if (!r[0]) return r; var kho = o.fs.collection(o.db, 'exams', r[0].id, 'cho'), id = (P().me() || {}).uid || (o.auth.currentUser || {}).uid;
        return Promise.all([o.fs.getDoc(o.fs.doc(o.db, 'exams', r[0].id, 'cho', id)).then(function (d) { return d.exists(); }).catch(function () { return false; }), o.fs.getCountFromServer ? o.fs.getCountFromServer(kho).then(function (x) { return x.data().count; }).catch(function () { return 0; }) : 0]).then(function (z) { return r.concat(z); });
      });
    }).then(function (r) { cau = { toi: r[0], xong: r[1], dk: r[2], so: r[3] }; if (r[0] || r[1]) ve(); }).catch(function () {});
  }
  window.NightMoi = {
    mount: function (u) { U = u; if (!P()) return; P().init().then(function () { ve(); docThi(); }).catch(function () { ve(); }); },
    unmount: function () { U = null; var el = document.getElementById('nv-moi'); if (el) el.remove(); }
  };
})();
