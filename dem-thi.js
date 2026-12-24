/* Night IELTS — dem-thi.js (24/12/2026): Đêm thi Chủ nhật. Cả web làm chung 1 đề Listening + 1 bài Reading trong 60 phút, mở một lần rồi đóng, chấm đúng sai ngay, có bảng xếp hạng tuần và tháng.
   Đề lấy từ các trang đề đang có (mở trong khung, tự gọi chế độ thi thật của trang đó) nên không phải soạn riêng.
   exams/<ngày> { ten, at, vao, den, phut, thu, bang, thang, soNguoi, xong } · /de/bai { phan:[{k,url,ten,p,tu,den,phut}] } (chỉ mở đúng giờ) · /cho/<uid> đăng ký trước giờ thi (luật Firestore: chưa đăng ký thì không đọc được đề, không nộp được điểm) · /kq/<uid> điểm · /bai/<uid> đáp án.
   Đêm đủ 4 kỹ năng (exams.bon = true) đang TẮT theo ý thầy 24/12: chỉ thi Listening và Reading, không còn nút nào tạo đêm này. Nếu mở lại: sau Listening và Reading thì nộp luôn để xếp hạng, rồi tới Writing Task 2 (khung thi thử của writing.html)
   và Speaking (khung thi thử của speaking.html, chung một bộ câu hỏi). Hai phần này do AI chấm: Astra và học sinh đêm nào cũng được, Pro thi thử đúng một đêm (nhớ ở errCase/<uid>.demThu = mã đêm), miễn phí thì không; band đọc từ bài đã lưu của chính người thi.
   Xếp hạng, nhắc giờ, báo hạng: máy chủ Thông báo (apps-script/thong-bao, demThi_). Admin cũng chốt tay được ở cuối trang. */
(async function () {
  'use strict';
  const esc = NK.esc, than = NK.$('#than'), PH = 6e4, DAY = 864e5;
  const S = { lech: 0, ky: [], truoc: null, cho: null, kq: null, chodoi: [], dk: {}, so: {}, tab: 'dem', tam: null };
  const MAT = ['chao', 'vui', 'phankhich', 'tuhao', 'yeu', 'ngacnhien', 'taptrung', 'met', 'buonngu', 'choang', 'treu', 'gian'];
  const gio = () => Date.now() + S.lech, hai = n => (n < 10 ? '0' : '') + n, THU = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'];
  const vn = t => new Date(t + 7 * 36e5), hGio = t => vn(t).getUTCHours() + 'h' + (vn(t).getUTCMinutes() ? hai(vn(t).getUTCMinutes()) : ''), hNgay = t => THU[vn(t).getUTCDay()] + ' ' + vn(t).getUTCDate() + '/' + (vn(t).getUTCMonth() + 1);
  const mp = s => { s = Math.max(0, Math.round(s)); return hai(Math.floor(s / 60)) + ':' + hai(s % 60); };
  const HC = ['#F2B632,#FFE08A,#C98A12', '#B9C0CE,#E9EDF5,#8891A3', '#D08A52,#F0BE94,#A3622E'], huy = (i, px) => { const c = HC[i].split(','), O = ['.r..r.', '.rrrr.', '..rr..', '.dggd.', 'dgllgd', 'dglggd', 'dggggd', '.dggd.'], m = { r: '#D9484F', d: c[2], g: c[0], l: c[1] }; return '<svg viewBox="0 0 6 8" width="' + (px || 18) + '" shape-rendering="crispEdges" role="img" aria-label="Huy chương hạng ' + (i + 1) + '" style="flex:none">' + O.map((r, y) => r.split('').map((x, z) => x === '.' ? '' : '<rect x="' + z + '" y="' + y + '" width="1.02" height="1.02" fill="' + m[x] + '"/>').join('')).join('') + '</svg>'; };
  const bandLR = (d, n) => { const s = Math.round(d * 40 / n), T = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4]]; for (const t of T) if (s >= t[0]) return t[1]; return 3.5; }, soB = b => b == null ? '–' : Number(b).toFixed(1);
  const mat = (m, px) => '<span data-night="' + (MAT.indexOf(m) >= 0 ? m : 'chao') + '" data-px="' + (px || 2) + '"></span>';
  const ref = (...a) => NK.ref('exams', ...a), docs = q => NK.fs.getDocs(q).then(s => { const a = []; s.forEach(d => a.push(Object.assign({ id: d.id }, d.data()))); return a; });

  /* ---------- đọc dữ liệu ---------- */
  async function doGio() { try { const t0 = Date.now(), r = await fetch('/manifest.json?' + t0, { method: 'HEAD', cache: 'no-store' }), d = Date.parse(r.headers.get('date')); if (d) { const l = d + 500 - (t0 + Date.now()) / 2; if (Math.abs(l) > 3000) S.lech = l; } } catch (e) {} }
  async function doc() {
    const F = NK.fs, now = gio();
    const [toi, qua] = await Promise.all([docs(F.query(NK.kho('exams'), F.where('den', '>', now), F.orderBy('den'), F.limit(8))).catch(() => []), docs(F.query(NK.kho('exams'), F.where('at', '<', now), F.orderBy('at', 'desc'), F.limit(14))).catch(() => [])]);
    S.toi = toi; S.ky = toi.filter(k => !k.thu); S.qua = qua;
    const p = new URLSearchParams(location.search), id = p.get('id'); S.xem = id ? toi.concat(qua).find(k => k.id === id) || await F.getDoc(ref(id)).then(d => d.exists() ? Object.assign({ id: d.id }, d.data()) : null).catch(() => null) : null;
    S.nay = S.xem && S.xem.den > now ? S.xem : (S.ky[0] || null); S.truoc = S.xem && S.xem.den <= now ? S.xem : qua.find(k => !k.thu && k.den <= now) || null;
    S.dk = {}; S.so = {}; S.cho = S.kq = null; S.chodoi = [];   // dk = mình đã đăng ký đêm nào, so = mỗi đêm bao nhiêu bạn (đếm trên máy chủ, không tải cả danh sách)
    const mot = r => F.getDoc(r).then(d => d.exists() ? d.data() : null).catch(() => null);
    const dem1 = id => (F.getCountFromServer ? F.getCountFromServer(NK.kho('exams', id, 'cho')).then(r => r.data().count) : docs(NK.kho('exams', id, 'cho')).then(L => L.length)).catch(() => null);
    const cacDem = S.toi.slice(0, 6), viec = cacDem.map(async e => { const [c, n] = await Promise.all([mot(ref(e.id, 'cho', NK.uid)), dem1(e.id)]); if (c) S.dk[e.id] = c; S.so[e.id] = n; });   // 24/12: hỏi hết một lượt thay vì lần lượt
    if (S.nay) viec.push((async () => {
      const [k, L] = await Promise.all([mot(ref(S.nay.id, 'kq', NK.uid)), docs(F.query(NK.kho('exams', S.nay.id, 'cho'), F.orderBy('at', 'desc'), F.limit(6))).then(L => L.reverse()).catch(() => [])]); S.kq = k; S.chodoi = L;
      if (!cacDem.some(e => e.id === S.nay.id)) { const c = await mot(ref(S.nay.id, 'cho', NK.uid)); if (c) S.dk[S.nay.id] = c; }
    })());
    if (S.truoc) viec.push((async () => {
      const [kq, tam] = await Promise.all([mot(ref(S.truoc.id, 'kq', NK.uid)), S.truoc.bang ? null : tamXep(S.truoc.id)]); S.kqTruoc = kq; if (tam) S.truoc.tamBang = tam;
      if (kq) S.baiTruoc = await mot(ref(S.truoc.id, 'bai', NK.uid));
    })());
    await Promise.all(viec); if (S.nay) S.cho = S.dk[S.nay.id] || null;
    if (S.kq && S.nay) S.tam = await tamXep(S.nay.id); else S.tam = null;
    if (S.truoc && S.baiTruoc && !S.truoc.thu) ghiLichSu(S.truoc, S.baiTruoc).catch(e => console.warn(e));
  }
  /* đêm thi đóng rồi: chép bài của mình vào lịch sử làm đề, để Bệnh án, biểu đồ band và trang 30 ngày có cả đêm thi */
  async function ghiLichSu(k, b) {
    const co = 'nvDtLs:' + k.id + ':' + NK.uid; if (!b.tl || localStorage.getItem(co)) return; const de = await NK.fs.getDoc(ref(k.id, 'de', 'bai')).then(d => d.data()); if (!de) return;
    for (const p of de.phan) {
      if (p.k !== 'listening' && p.k !== 'reading') continue; const ans = []; let dung = 0; for (let n = p.tu; n <= p.den; n++) { ans.push(String(b.tl[p.k[0] + n] || '')); dung += (b.dung || {})[p.k[0] + n] ? 1 : 0; } if (!ans.some(Boolean)) continue;
      const d = { uid: NK.uid, kind: p.k, path: '/' + p.url, title: p.ten, mode: 'exam', demthi: k.id, secs: p.phut * 60, at: b.at, keep: true, score: dung, total: ans.length, band: '', ans }; if (ans.length >= 40) { const v = bandLR(dung, 40); d.band = v < 4 ? '< 4.0' : v.toFixed(1); } else Object.assign(d, { part: p.p || 1, partLabel: 'Passage', from: p.tu });
      await NK.fs.setDoc(NK.ref('testAttempts', NK.uid + '_dt' + k.id + '_' + p.k[0]), d);
    }
    localStorage.setItem(co, '1');
  }
  const tamXep = id => docs(NK.fs.query(NK.kho('exams', id, 'kq'), NK.fs.orderBy('tong', 'desc'), NK.fs.limit(60))).then(L => xep(L).map(x => ({ u: x.id.slice(0, 10), ten: x.ten, pet: x.pet, l: x.l, r: x.r, tong: x.tong, giay: x.giay }))).catch(() => []);
  const xep = L => L.filter(x => typeof x.tong === 'number').sort((a, b) => b.tong - a.tong || (a.giay || 9e9) - (b.giay || 9e9));

  /* ---------- trang ---------- */
  function ve() {
    const k = S.nay, now = gio(), h = [], me = NK.uid.slice(0, 10); clearInterval(S.dh);
    if (k && k.thu) h.push('<div class="nk-vien" style="margin-bottom:10px;background:#FFF0CF;color:#7A5200">Đêm chạy thử, chỉ mình bạn thấy</div>');
    const BA = '<div class="ba"><div><b>Đăng ký trước</b><p>Bấm đăng ký trước giờ thi. Chưa đăng ký thì không vào phòng thi được.</p></div><div><b>Làm cùng lúc</b><p>Đề mở đúng giờ rồi đóng, vào trễ tối đa 15 phút, làm một lần. Bằng điểm thì ai xong trước đứng trên.</p></div><div><b>Thưởng mỗi tháng</b><p>Cộng điểm các Chủ nhật trong tháng: hạng nhất và người tăng nhiều nhất, mỗi người 1 tháng Astra.</p></div></div>';
    if (!k) h.push('<section class="cho2"><h2>Chưa có lịch thi mới</h2><p class="phu">Mỗi tối Chủ nhật cả Night IELTS làm chung một đề Listening và Reading trong 60 phút. Có lịch là điện thoại bạn báo liền.</p></section>');
    else if (S.kq) h.push('<section class="cho2"><h2>Bạn đã nộp bài</h2><div class="diem2" style="margin:16px 0 4px"><div><b>' + S.kq.tong + '</b> <span>câu đúng</span></div><div><b style="font-size:34px">' + (S.kq.l == null ? '–' : S.kq.l) + '</b> <span>Listening</span></div><div><b style="font-size:34px">' + (S.kq.r == null ? '–' : S.kq.r) + '</b> <span>Reading</span></div></div><p class="phu">Hạng chính thức có lúc ' + hGio(k.den + 6 * PH) + ', khi mọi người nộp hết. Đáp án mở ra cùng lúc đó.</p>' + (k.bon && dangDo(k) ? '<button class="nk-nut vang" data-k="vaothi" style="margin-top:16px">Làm tiếp Writing và Speaking</button>' : '') + '</section>' + (k.bon ? '<div id="phieu" data-k9="nay"></div>' : ''));
    else if (now < k.at) h.push('<section class="cho2"><h2>' + esc(k.ten || 'Đêm thi Chủ nhật') + '</h2><p class="phu">' + hGio(k.at) + ' ' + hNgay(k.at) + '. Một đề Listening và một bài Reading, ' + (k.phut || 60) + ' phút, cả web làm cùng lúc.' + (S.cho ? '' : ' Đăng ký trước giờ đó thì mới vào thi được.') + '</p><div class="dong2" id="dong"></div>' + (S.cho ? '<button class="nk-nut" data-dk="' + k.id + '" style="background:rgba(255,255,255,.16);color:#fff">' + NK.IC.ok + 'Đã đăng ký, tên ' + esc(S.cho.ten) + '</button>' : '<button class="nk-nut vang" data-dk="' + k.id + '">Đăng ký thi</button>') + cung() + '</section>');
    else if (!S.cho && !k.thu) h.push('<section class="cho2"><h2>Đêm nay bạn chưa đăng ký</h2><p class="phu">Phòng thi chỉ mở cho bạn nào đăng ký trước ' + hGio(k.at) + '. ' + (S.ky.some(e => e.at > now) ? 'Bạn đăng ký đêm sau ở ngay bên dưới nhé.' : 'Có lịch mới là điện thoại bạn báo liền.') + '</p></section>');
    else if (now < (k.vao || k.at + 15 * PH) || dangDo(k)) h.push('<section class="cho2"><h2>Cửa đang mở</h2><p class="phu">' + (dangDo(k) ? 'Bài của bạn đang làm dở, vào lại để làm tiếp.' : 'Vào trước ' + hGio(k.vao || k.at + 15 * PH) + '. Đeo tai nghe, đủ ' + (k.phut || 60) + ' phút yên tĩnh rồi hãy bấm, vì chỉ làm được một lần.') + '</p><div class="dong2" id="dong" data-toi="' + (k.vao || k.at + 15 * PH) + '"></div><button class="nk-nut vang" data-k="vaothi">' + (dangDo(k) ? 'Vào lại phòng thi' : 'Vào phòng thi') + '</button>' + cung() + '</section>');
    else h.push('<section class="cho2"><h2>Cửa phòng thi đã đóng</h2><p class="phu">Đêm nay mọi người đang làm bài. Hạng có lúc ' + hGio(k.den + 6 * PH) + '. Hẹn bạn Chủ nhật tuần sau.</p></section>');
    h.push(demSau()); if (!S.kq && !S.truoc) h.push(BA);
    if (S.kq && S.tam) h.push('<div class="nk-h2">Bảng tạm <small>' + S.tam.length + ' người đã nộp</small></div>' + bang(S.tam.slice(0, 20), me));
    if (S.truoc) h.push(ketQua(S.truoc, me));
    if (S.truoc && !S.kq) h.push(BA);
    if (NK.admin) h.push('<div id="qt"></div>');
    if (S.qua) { const tk = S.qua.filter(e => !e.thu && e.bang).map(e => [e, e.bang.slice(0, 3).findIndex(x => x.u === me)]).filter(x => x[1] >= 0), cho = h.length - (NK.admin ? 1 : 0); if (tk.length) h.splice(cho, 0, '<div class="nk-h2">Huy chương của bạn</div><div class="huy9">' + tk.map(x => '<span>' + huy(x[1], 20) + 'Hạng ' + (x[1] + 1) + ', ' + hNgay(x[0].at) + '</span>').join('') + '</div>'); }
    than.innerHTML = h.join(''); NightPet.mount(than); if (NK.admin) quanTri(); dem(); const pd = NK.$('#phieu'); if (pd) phieu(pd, pd.dataset.k9 === 'nay' ? S.nay : S.truoc, pd.dataset.k9 === 'nay' ? S.kq : S.kqTruoc);
  }
  const soDk = id => S.so[id] == null ? 0 : S.so[id];
  function cung() { const n = Math.max(soDk(S.nay.id), S.chodoi.length); if (!n) return ''; return '<div class="cung"><div class="d">' + S.chodoi.slice(-6).map(c => '<span>' + mat(c.pet, 2) + '</span>').join('') + '</div>' + n + ' bạn đã đăng ký</div>'; }
  function demSau() {   // đăng ký trước cho các Chủ nhật sau
    const L = S.ky.filter(e => e.at > gio() && !(S.nay && e.id === S.nay.id)).slice(0, 5); if (!L.length) return '';
    return '<div class="nk-h2">Các đêm sau <small>đăng ký sớm cũng được</small></div><div class="sau9">' + L.map(e => '<div><div><b>' + hNgay(e.at) + '</b><span>' + hGio(e.at) + (soDk(e.id) ? ', ' + soDk(e.id) + ' bạn đã đăng ký' : '') + '</span></div><button class="nk-nut nho' + (S.dk[e.id] ? '' : ' dam') + '" data-dk="' + e.id + '">' + (S.dk[e.id] ? NK.IC.ok + 'Đã đăng ký' : 'Đăng ký') + '</button></div>').join('') + '</div>';
  }
  function dem() {
    const o = NK.$('#dong'); if (!o) return; const toi = +o.dataset.toi || S.nay.at;
    const chay = () => { let s = Math.floor((toi - gio()) / 1000); if (s <= 0) { clearInterval(S.dh); setTimeout(() => doc().then(ve), 1200); s = 0; } const n = Math.floor(s / 86400), g = Math.floor(s % 86400 / 3600), p = Math.floor(s % 3600 / 60); o.innerHTML = (n ? '<div><b>' + n + '</b><span>ngày</span></div>' : '') + (n || g ? '<div><b>' + g + '</b><span>giờ</span></div>' : '') + '<div><b>' + hai(p) + '</b><span>phút</span></div>' + (n ? '' : '<div><b>' + hai(s % 60) + '</b><span>giây</span></div>'); };
    chay(); S.dh = setInterval(chay, 1000);
  }
  function bang(L, me, thang) { return '<div class="bxh">' + L.map((x, i) => '<div class="' + (x.u === me ? 'toi' : '') + '"><i>' + (i + 1) + '</i><span class="a">' + mat(x.pet, 2) + '</span><span class="t">' + esc(x.ten) + (x.u === me ? ' (bạn)' : '') + '</span><span class="d">' + (thang === 'len' ? '+' + x.tang : thang ? x.d : x.tong) + '<small>' + (thang === 'len' ? x.dau + ' lên ' + x.cuoi : thang ? x.n + ' đêm' : mp(x.giay || 0)) + '</small></span></div>').join('') + '</div>'; }
  function ketQua(k, me) {
    const B = k.bang || k.tamBang || [], T = k.thang || {}, h = [], toi = B.findIndex(x => x.u === me), kq = S.kqTruoc;
    h.push('<div class="nk-h2">' + esc(k.ten || 'Đêm thi vừa rồi') + ' <small>' + (k.soNguoi || B.length) + ' người làm bài</small></div>');
    if (kq) h.push('<section class="cho2" style="margin-bottom:14px;padding:20px 24px"><div class="diem2"><div><b>' + (toi >= 0 ? 'Hạng ' + (toi + 1) : kq.tong + ' câu') + '</b></div><span>' + kq.tong + ' câu đúng, Listening ' + (kq.l == null ? '–' : kq.l) + ', Reading ' + (kq.r == null ? '–' : kq.r) + ', làm trong ' + mp(kq.giay || 0) + '</span></div>' + (S.baiTruoc && gio() > k.den ? '<button class="nk-nut" data-k="xembai" style="margin-top:14px;padding:12px 20px;font-size:14.5px">Xem câu sai của tôi</button>' : '') + '</section>' + (k.bon ? '<div id="phieu" data-k9="truoc"></div>' : ''));
    if (!B.length) return h.join('') + '<p class="nk-mo">Chưa có ai nộp bài.</p>';
    if (T.xep) h.push('<div class="tab2">' + [['dem', 'Đêm vừa rồi'], ['thang', 'Cả tháng ' + Number(String(T.m).slice(5))], ['len', 'Tăng nhiều nhất']].map(t => '<button data-tab="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>');
    if (S.tab === 'dem' || !T.xep) { if (B.length >= 3) h.push('<div class="buc">' + [1, 0, 2].map(i => { const x = B[i]; return '<div class="n' + (i + 1) + '">' + mat(x.pet, i ? 3 : 4) + '<b>' + esc(x.ten) + '</b><em>' + x.tong + '</em><span>' + huy(i, 16) + ' hạng ' + (i + 1) + '</span></div>'; }).join('') + '</div>'); h.push(bang(B.slice(0, 30), me)); }
    else if (S.tab === 'thang') h.push('<p class="nk-mo" style="margin:0 0 10px;font-weight:600">Cộng số câu đúng của ' + T.dem + ' đêm trong tháng. Cuối tháng, hạng nhất được 1 tháng Astra.</p>' + bang(T.xep, me, 'd'));
    else h.push('<p class="nk-mo" style="margin:0 0 10px;font-weight:600">So đêm đầu tiên bạn thi trong tháng với đêm gần nhất. Người tăng nhiều nhất được 1 tháng Astra.</p>' + ((T.len || []).length ? bang(T.len, me, 'len') : '<p class="nk-mo">Cần ít nhất 2 đêm trong tháng để so.</p>'));
    return h.join('');
  }
  than.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { S.tab = t.dataset.tab; const y = scrollY; ve(); scrollTo(0, y); return; }
    const q = e.target.closest('[data-dk]'); if (q) return dangKy((S.toi || []).find(x => x.id === q.dataset.dk));
    const k = e.target.closest('[data-k]'); if (!k) return;
    if (k.dataset.k === 'vaothi') vaoThi(); if (k.dataset.k === 'xembai') xemBai();
  });
  function dangKy(k, xong) {   // xong: chỉ dùng cho đêm chạy thử của admin, đăng ký rồi vào thi luôn
    if (!k) return; const cu = S.dk[k.id] || null; let pet = (cu && cu.pet) || localStorage.nvDtPet || 'chao'; const ten0 = (cu && cu.ten) || localStorage.nvDtTen || String(NK.me.name || '').trim().split(/\s+/).slice(-2).join(' ');
    const m = NK.bang('<h2>' + (cu ? 'Bạn đã đăng ký ' : 'Đăng ký thi ') + (k.thu ? 'đêm chạy thử' : hNgay(k.at)) + '</h2><p class="nk-mo" style="font-weight:600">Tên này hiện trên bảng xếp hạng, ai cũng thấy. Muốn kín thì đặt biệt danh.</p><input class="nk-o" id="dtTen" maxlength="24" value="' + esc(ten0) + '" aria-label="Tên trên bảng xếp hạng"><h3>Chọn mặt nai</h3><div class="mat">' + MAT.map(x => '<button type="button" data-mat="' + x + '" class="' + (x === pet ? 'on' : '') + '" aria-label="' + x + '">' + mat(x, 3) + '</button>').join('') + '</div><button class="nk-nut dam" id="dtOk" style="width:100%;padding:15px">' + (xong ? 'Vào phòng thi' : cu ? 'Lưu tên và mặt nai' : 'Đăng ký') + '</button>' + (cu && !xong ? '<button class="nk-nut" id="dtHuy" style="width:100%;margin-top:9px">Huỷ đăng ký</button>' : ''));
    m.addEventListener('click', e => { const x = e.target.closest('[data-mat]'); if (x) { pet = x.dataset.mat; NK.$$('[data-mat]', m).forEach(b => b.classList.toggle('on', b === x)); } });
    const dongBo = d => { const nay = S.nay && S.nay.id === k.id; if (d) S.dk[k.id] = d; else delete S.dk[k.id]; if (d && !cu) S.so[k.id] = soDk(k.id) + 1; if (!d) S.so[k.id] = Math.max(0, soDk(k.id) - 1); if (nay) { S.cho = d; S.chodoi = S.chodoi.filter(x => x.uid !== NK.uid).concat(d || []); } };
    NK.$('#dtOk', m).onclick = async () => {
      const ten = NK.$('#dtTen', m).value.replace(/\s+/g, ' ').trim().slice(0, 24); if (ten.length < 2) return NK.bao('Tên cần ít nhất 2 chữ.'); if (!xong && k.at <= gio()) { m.dong(); await doc(); ve(); return NK.bao('Đã tới giờ thi nên đêm này hết nhận đăng ký.', true); } NK.$('#dtOk', m).disabled = true; localStorage.nvDtTen = ten; localStorage.nvDtPet = pet;
      const d = { uid: NK.uid, ten, pet, at: cu ? cu.at : Date.now() };
      try { await NK.fs.setDoc(ref(k.id, 'cho', NK.uid), d); } catch (e) { NK.$('#dtOk', m).disabled = false; return NK.bao('Chưa đăng ký được, kiểm tra mạng rồi thử lại nhé.', true); }
      dongBo(d); m.dong(); if (xong) return xong(); if (!cu) NK.phao(60); ve(); if (cu) NK.bao('Đã lưu.'); else nhacBao(k);
    };
    const h = NK.$('#dtHuy', m); if (h) h.onclick = async () => { if (!await NK.hoi('Huỷ đăng ký ' + hNgay(k.at) + '? Đổi ý thì đăng ký lại trước giờ thi.', 'Huỷ đăng ký', 'Giữ lại')) return; try { await NK.fs.deleteDoc(ref(k.id, 'cho', NK.uid)); dongBo(null); m.dong(); ve(); NK.bao('Đã huỷ đăng ký.'); } catch (e) { NK.bao('Chưa huỷ được, bạn thử lại nhé.', true); } };
  }
  function nhacBao(k) { const luc = hGio(k.at) + ' ' + hNgay(k.at); if (!('Notification' in window)) return NK.bao('Đăng ký xong. Hẹn bạn ' + luc + ', vào sớm 5 phút nhé.'); if (Notification.permission === 'granted') return NK.bao('Đăng ký xong. Trước giờ thi 30 phút điện thoại sẽ báo.'); const m = NK.bang('<h2>Đăng ký xong</h2><p class="nk-mo" style="font-weight:600">Hẹn bạn ' + luc + '. Bật thông báo ở trang chủ thì trước giờ thi 30 phút điện thoại báo bạn, lúc có hạng cũng báo.</p><a class="nk-nut dam" href="index.html?thongbao=1" style="width:100%">Về trang chủ bật thông báo</a>'); return m; }

  /* ---------- phòng thi ---------- */
  const KHOA = k => 'nvDemThi:' + k.id + ':' + NK.uid, docDo = k => { try { return JSON.parse(localStorage.getItem(KHOA(k)) || 'null'); } catch (e) { return null; } }, dangDo = k => { const d = docDo(k); return d && !d.nop && gio() < k.den; };
  async function vaoThi() {
    const k = S.nay; if (!S.cho) return k.thu ? dangKy(k, vaoThi) : NK.bao('Đêm này bạn chưa đăng ký nên chưa vào thi được.', true);
    let demThu = ''; if (k.bon && NK.goi() === 'pro') try { demThu = await NK.fs.getDoc(NK.ref('errCase', NK.uid)).then(d => d.exists() && d.data().demThu || ''); } catch (e) {}
    let de = null; try { de = await NK.fs.getDoc(ref(k.id, 'de', 'bai')).then(d => d.data()); } catch (e) {}
    if (!de || !de.phan) return NK.bao('Chưa mở được đề. Bạn chờ vài giây rồi bấm lại nhé.', true);
    const do_ = docDo(k) || { vao: gio(), i: 0, tl: {}, dung: {}, batDau: 0 }; const P = de.phan, luu = () => { try { localStorage.setItem(KHOA(k), JSON.stringify(do_)); } catch (e) {} }; luu();
    const o = document.createElement('div'); o.className = 'thi'; o.innerHTML = '<div class="tren"><b></b><span class="gio2">--:--</span><button class="nk-nut nho vang" data-nop>Nộp phần này</button></div><div class="giua"></div>'; document.body.appendChild(o); document.body.classList.add('nk-khoa');
    const chan = e => { e.preventDefault(); e.returnValue = ''; }; addEventListener('beforeunload', chan); let khung = null, tick = 0, ghi = 0, dangNop = false; try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}
    const hien = h => { const c = NK.$('.giua', o) || o.appendChild(Object.assign(document.createElement('div'), { className: 'giua' })); c.innerHTML = h; NightPet.mount(c); return c; };
    const giua = h => { if (khung) { khung.remove(); khung = null; } return hien(h); };
    const cat2 = () => Math.min(k.den, do_.batDau + P[do_.i].phut * PH), win = () => khung && khung.contentWindow; let kv = null, kn = null;
    const gom = () => { const w = win(), p = P[do_.i]; if (!w || !w.document || p.k === 'writing' || p.k === 'speaking') return; for (let n = p.tu; n <= p.den; n++) { const L = w.document.getElementsByName('q' + n); let v = ''; if (L.length) { if (L[0].type === 'radio') { for (const r of L) if (r.checked) v = r.value; } else v = String(L[0].value || '').trim(); } if (v) do_.tl[p.k[0] + n] = v; else delete do_.tl[p.k[0] + n]; } };
    async function mo(i) {
      const p = P[i]; do_.i = i; if (p.k === 'writing') return moViet(p, i); if (p.k === 'speaking') return moNoi(p, i);
      NK.$('.tren b', o).textContent = (i + 1) + '/' + P.length + '  ' + (p.k === 'listening' ? 'Listening' : 'Reading'); NK.$('[data-nop]', o).style.display = 'none'; NK.$('.gio2', o).textContent = p.phut + ':00';
      giua('<div class="nk-xoay"></div><p>Đang mở phần ' + (p.k === 'listening' ? 'Listening' : 'Reading') + '</p>');
      khung = document.createElement('iframe'); khung.allow = 'autoplay'; khung.style.position = 'absolute'; khung.style.opacity = 0; khung.src = p.url + (p.url.indexOf('?') < 0 ? '?' : '&') + 'demthi=1'; o.appendChild(khung);
      await new Promise(r => { khung.onload = r; setTimeout(r, 20000); }); let w = win(); for (let z = 0; z < 80 && !(w && w.startTest && w.gradeQuestionRange); z++) await NK.cho(150);
      const khoa = () => w.document.documentElement.classList.contains('nv-rl-lock') || (p.k === 'reading' && w.document.querySelector('.nl-locked')); await NK.cho(300);
      for (let z = 0; z < 100 && khoa(); z++) await NK.cho(150);   // chờ trang đề nhận ra đã đăng nhập rồi mới cho bấm bắt đầu
      if (khoa() || !w.startTest) { giua('<span data-night="lolang" data-px="6"></span><h2>Đề mở hơi chậm</h2><p>Kiểm tra mạng rồi bấm mở lại. Giờ chỉ tính khi bạn bấm bắt đầu phần này.</p><button class="nk-nut vang" data-ml>Mở lại</button>'); NK.$('[data-ml]', o).onclick = () => mo(i); return; }
      const st = w.document.createElement('style'); st.textContent = '#setup-screen,#results-modal,#main-submit-btn,.nav-btn[onclick*="exitTest"],#timer-display,#nl-back,#ni-support-btn,#ni-renew,.part-grade-bar,[id*="live-session"],[onclick*="LiveSession"],[onclick*="VocabBook"],.npl-pill,#nv-chat-fab,#nt-room-btn,.nt-dock,.nv-pen-boot,#nv-pen-boot{display:none!important}html body.nt-has-dock{padding-bottom:calc(24px + env(safe-area-inset-bottom))!important}'; w.document.head.appendChild(st);
      const batDau = () => {
        w.submitTest = () => nop(true); w.selectMode('exam'); w.startTest();
        if (p.k === 'reading') { w.switchPassage(p.p); const a = w.document.querySelectorAll('#passage-tabs .tab-btn'); a.forEach((b, z) => { if (z !== p.p - 1) b.style.display = 'none'; }); }
        if (p.k === 'listening') { const a = w.document.getElementById('global-audio'); if (a) a.addEventListener('pause', () => { if (khung && !a.ended && !dangNop && win() === w) setTimeout(() => a.play().catch(() => {}), 300); }); }   // audio chạy liền một mạch: lỡ bị dừng (tắt màn hình, phím cách) thì tự chạy tiếp
        if (!do_.batDau) do_.batDau = gio(); traLoi(w, p); luu();
        const c = NK.$('.giua', o); c && c.remove(); khung.style.position = ''; khung.style.opacity = 1; NK.$('[data-nop]', o).style.display = '';
      };
      hien(p.k === 'listening' ? '<span data-night="taptrung" data-px="6"></span><h2>Phần ' + (i + 1) + ': Listening</h2><p>' + (p.den - p.tu + 1) + ' câu, audio chạy liền một mạch, không tua, không dừng. Đeo tai nghe, chỉnh loa vừa nghe rồi hãy bấm.</p><button class="nk-nut vang" data-bd style="padding:16px 30px;font-size:16px">' + NK.IC.phat + 'Bắt đầu nghe</button>' : '<span data-night="taptrung" data-px="6"></span><h2>Phần ' + (i + 1) + ': Reading</h2><p>Một bài đọc, ' + (p.den - p.tu + 1) + ' câu, ' + p.phut + ' phút. Hết giờ bài tự nộp.</p><button class="nk-nut vang" data-bd style="padding:16px 30px;font-size:16px">Bắt đầu đọc</button>');
      NK.$('[data-bd]', o).onclick = batDau; if (p.k === 'listening') { try { const a = w.document.getElementById('global-audio'); if (a) a.setAttribute('playsinline', ''); } catch (e) {} }
    }
    function traLoi(w, p) { for (let n = p.tu; n <= p.den; n++) { const v = do_.tl[p.k[0] + n]; if (!v) continue; const L = w.document.getElementsByName('q' + n); if (!L.length) continue; try { if (L[0].type === 'radio') { for (const r of L) if (r.value === v) { r.checked = true; r.dispatchEvent(new w.Event('change', { bubbles: true })); } } else if (L[0].type !== 'hidden') { L[0].value = v; L[0].dispatchEvent(new w.Event('input', { bubbles: true })); L[0].dispatchEvent(new w.Event('change', { bubbles: true })); } } catch (e) {} } }
    async function nop(tu) {
      if (dangNop) return; if (P[do_.i].k === 'writing') return nopViet(tu); if (P[do_.i].k === 'speaking') return; const p = P[do_.i], w = win(); if (!tu) { gom(); let trong = 0; for (let n = p.tu; n <= p.den; n++) if (!do_.tl[p.k[0] + n]) trong++; if (!await NK.hoi(trong ? 'Còn ' + trong + ' câu trống. Nộp phần này luôn?' : 'Nộp phần này? Nộp rồi không quay lại được.', 'Nộp', 'Làm tiếp')) return; }
      dangNop = true; gom(); for (let n = p.tu; n <= p.den; n++) { let d = 0; try { d = w.gradeQuestionRange(n, n) ? 1 : 0; } catch (e) {} do_.dung[p.k[0] + n] = d; }
      try { w.document.querySelectorAll('audio').forEach(a => a.pause()); } catch (e) {} do_.batDau = 0; dangNop = false;
      if (do_.i + 1 < P.length && gio() < k.den - 30000) { do_.i++; luu(); return P[do_.i].k === 'writing' ? ketThuc() : mo(do_.i); } ketThuc();
    }
    /* ----- hai phần do AI chấm (đêm đủ 4 kỹ năng) ----- */
    const cho9 = async (f, n) => { for (let z = 0; z < (n || 160); z++) { try { const r = f(); if (r) return r; } catch (e) {} await NK.cho(200); } return null; };
    const khungMoi = (url, css) => new Promise(r => { const f = document.createElement('iframe'); f.allow = 'microphone; autoplay'; f.style.cssText = 'position:absolute;opacity:0'; f.src = url; f.onload = () => { try { const st = f.contentDocument.createElement('style'); st.textContent = '#ni-support-btn,#ni-renew,.npl-ov,.npl-pill,#nv-chat-fab,.xm-fab{display:none!important}' + css; f.contentDocument.head.appendChild(st); } catch (e) {} r(f); }; o.appendChild(f); });
    const hienKhung = f => { const c = NK.$('.giua', o); c && c.remove(); f.style.cssText = ''; }, anKhung = f => { if (f) f.style.cssText = 'position:absolute;width:2px;height:2px;opacity:0;pointer-events:none;left:0;bottom:0'; };
    const hong = (t, lai) => { giua('<span data-night="lolang" data-px="6"></span><h2>' + t + '</h2><p>Kiểm tra mạng rồi bấm mở lại. Bài Listening và Reading của bạn đã nộp xong rồi.</p><button class="nk-nut vang" data-ml>Mở lại</button><button class="nk-nut" data-th>Dừng ở đây</button>'); NK.$('[data-ml]', o).onclick = lai; NK.$('[data-th]', o).onclick = () => hetBai(); };
    const goi9 = () => NK.admin ? 'du' : NK.goi(), free9 = () => goi9() === 'free' || (goi9() === 'pro' && !!demThu && demThu !== k.id), tieuThu = () => { if (goi9() !== 'pro' || demThu) return; demThu = k.id; NK.fs.setDoc(NK.ref('errCase', NK.uid), { demThu: k.id }, { merge: true }).catch(() => {}); };
    function nghi() {   // nghỉ giữa giờ rồi tới hai phần AI chấm; tài khoản miễn phí dừng ở đây, mở gói xong vào lại làm tiếp được
      const kq = do_.kq || {}, f = free9(), x = v => v == null ? '–' : v; NK.$('.tren b', o).textContent = 'Nghỉ giữa giờ'; NK.$('.gio2', o).textContent = '--:--'; NK.$('[data-nop]', o).style.display = 'none';
      giua('<span data-night="' + (f ? 'tuhao' : 'vui') + '" data-px="6"></span><h2>' + x(kq.tong) + ' câu đúng</h2><p>Listening ' + x(kq.l) + ', Reading ' + x(kq.r) + '. Hai phần này đã nộp và được tính hạng.</p>' + (f ? '<p>' + (goi9() === 'pro' ? 'Gói Pro đã thi thử đủ 4 kỹ năng một đêm rồi. Lên Astra thì tháng nào bạn cũng có band đủ 4 kỹ năng.' : 'Writing và Speaking do AI chấm từng bài nên dành cho Astra. Gói Pro được thi thử một đêm.') + '</p><button class="nk-nut vang" data-goi style="padding:15px 26px">Mở gói để làm tiếp</button><button class="nk-nut" data-th>Dừng ở đây, xem bảng tạm</button>' : '<p>Uống miếng nước, rồi viết một bài Task 2 trong ' + P[do_.i].phut + ' phút.</p>' + (goi9() === 'pro' ? '<p>Gói Pro được thi thử đủ 4 kỹ năng một đêm, là đêm nay.</p>' : '') + '<button class="nk-nut vang" data-tt style="padding:15px 28px;font-size:16px">Tới phần Writing</button><button class="nk-nut" data-th>Nghỉ thêm, vào lại sau</button>'));
      const tt = NK.$('[data-tt]', o), gg = NK.$('[data-goi]', o); if (tt) tt.onclick = () => mo(do_.i); if (gg) gg.onclick = () => NightPlan.openUpgrade('Đêm nay còn Writing và Speaking, AI chấm và trả band ngay. <b>Astra</b> thi đủ 4 kỹ năng mỗi tháng.', 'astra', true); NK.$('[data-th]', o).onclick = dong9;
    }
    async function moViet(p, i) {
      if (free9()) return nghi();
      NK.$('.tren b', o).textContent = (i + 1) + '/' + P.length + '  Writing'; NK.$('[data-nop]', o).style.display = 'none'; NK.$('.gio2', o).textContent = p.phut + ':00'; giua('<div class="nk-xoay"></div><p>Đang mở phần Writing</p>');
      if (kv) kv.remove(); kv = await khungMoi('writing.html?demthi=1', '#wr-mock [data-x],#wr-mock .wm-time,#wr-mock [data-s],#wr-mock .wm-tabs{display:none!important}'); const w = kv.contentWindow, KEY = 'nvwr-mock:' + p.de;
      if (!await cho9(() => w.NVWR && w.realCtx && w.NightPlan && w.NightPlan.me())) return hong('Phần Writing mở hơi chậm', () => moViet(p, i));
      hien('<span data-night="taptrung" data-px="6"></span><h2>Phần ' + (i + 1) + ': Writing Task 2</h2><p>Một bài luận, ít nhất 250 từ, ' + p.phut + ' phút. Hết giờ bài tự nộp. AI chấm trong lúc bạn làm Speaking.</p><button class="nk-nut vang" data-bd style="padding:16px 30px;font-size:16px">Bắt đầu viết</button>');
      NK.$('[data-bd]', o).onclick = () => {
        tieuThu(); if (!do_.batDau) { do_.batDau = gio(); try { localStorage.removeItem(KEY); } catch (e) {} } luu(); let cu = {}; try { cu = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {} try { localStorage.setItem(KEY, JSON.stringify({ end: Date.now() + Math.max(3e4, cat2() - gio()) + 6e4, a: '', b: cu.b || '' })); } catch (e) {}
        w.confirm = () => true; w.alert = t => NK.bao(String(t)); w.NVWR.openMock(p.de, Object.assign(Object.create(w.realCtx), { onClose: () => {} })); const q = x => w.document.querySelector('#wr-mock ' + x), t2 = q('[data-t="t2"]'); t2 && t2.click(); if (q('h3')) q('h3').textContent = 'Writing Task 2'; if (q('#wmHint')) q('#wmHint').textContent = 'Viết ít nhất 250 từ';
        hienKhung(kv); NK.$('[data-nop]', o).style.display = '';
      };
    }
    async function nopViet(tu) {
      const p = P[do_.i], w = kv && kv.contentWindow; if (!w) return; let bai = ''; try { bai = JSON.parse(localStorage.getItem('nvwr-mock:' + p.de) || '{}').b || ''; } catch (e) {} const tuV = (bai.trim().match(/\S+/g) || []).length;
      if (!tu && !await NK.hoi(tuV < 20 ? 'Bạn chưa viết gì. Bỏ qua phần Writing luôn?' : tuV < 250 ? 'Mới có ' + tuV + ' từ, đề cần ít nhất 250. Nộp luôn?' : 'Nộp bài Writing ' + tuV + ' từ?', 'Nộp', 'Viết tiếp')) return;
      if (dangNop) return; dangNop = true; if (tuV >= 20) { const b = w.document.querySelector('#wr-mock [data-s]'); if (b && !w.document.querySelector('#wr-mock .wm-res')) b.click(); do_.viet = gio(); } anKhung(kv); do_.batDau = 0; dangNop = false;
      if (do_.i + 1 < P.length && gio() < k.den - 3 * PH) { do_.i++; luu(); return mo(do_.i); } hetBai();
    }
    async function moNoi(p, i) {
      if (free9()) return nghi();
      NK.$('.tren b', o).textContent = (i + 1) + '/' + P.length + '  Speaking'; NK.$('[data-nop]', o).style.display = 'none'; NK.$('.gio2', o).textContent = '0:00'; anKhung(kv); hien('<div class="nk-xoay"></div><p>Đang mở phòng Speaking</p>');
      if (kn) kn.remove(); kn = await khungMoi('speaking.html?demthi=1', '#mkOv .mk-btn.ghost{display:none!important}'); const w = kn.contentWindow;
      if (!await cho9(() => w.openMockTest && w.NightPlan && w.NightPlan.me() && w.hasGroqAI())) return hong('Phòng Speaking mở hơi chậm', () => moNoi(p, i));
      w.__mkDe = p.cau; w.confirm = () => true; w.alert = t => NK.bao(String(t), true); w.openMockTest(); if (!await cho9(() => w.document.getElementById('mkOv'), 30)) return hong('Phòng Speaking chưa mở được', () => moNoi(p, i));
      tieuThu(); do_.batDau = do_.batDau || gio(); luu(); hienKhung(kn);
      const it = setInterval(() => { if (!o.isConnected) return clearInterval(it); const ov = w.document.getElementById('mkOv'); if (ov && /ĐÃ NỘP BÀI/.test(ov.textContent)) { clearInterval(it); do_.noi = gio(); do_.batDau = 0; luu(); anKhung(kn); hetBai(); } }, 700);
    }
    function hetBai() {   // xong cả đêm 4 kỹ năng
      clearInterval(tick); removeEventListener('beforeunload', chan); do_.nop = 1; luu(); NK.$('.tren', o).style.display = 'none'; if (khung) { khung.remove(); khung = null; } const co = do_.viet || do_.noi;
      const c = hien('<span data-night="tuhao" data-px="6"></span><h2>Xong đêm thi 4 kỹ năng</h2><p>' + (co ? 'AI đang chấm Writing và Speaking, khoảng 1 tới 3 phút. Ở lại đây xem điểm, hoặc vào lại sau cũng còn.' : 'Bài Listening và Reading của bạn đã nộp.') + '</p><div id="phieu9" style="width:100%;max-width:640px"></div><button class="nk-nut dam" data-ra>Về trang đêm thi</button>'); NK.phao();
      const d = c.querySelector('#phieu9'), ve9 = () => phieu(d, k, do_.kq, do_).then(xong => { if (!xong && d.isConnected) return setTimeout(ve9, 8000); if (xong && co) { const t = c.querySelector('p'); if (t) t.textContent = 'AI chấm xong rồi. Bấm vào Writing hoặc Speaking để xem bài chữa.'; } }); ve9();
      NK.$('[data-ra]', o).onclick = async () => { if (co && !NK.$('#phieu9 .du9', o) && !await NK.hoi('AI chưa chấm xong. Rời đi thì phần Speaking được chấm tiếp khi bạn mở lại trang Speaking.', 'Rời đi', 'Ở lại chờ')) return; dong9(); };
    }
    const dong9 = () => { clearInterval(tick); removeEventListener('beforeunload', chan); o.remove(); document.body.classList.remove('nk-khoa'); doc().then(ve); };
    async function ketThuc() {
      const con = P[do_.i] && P[do_.i].k === 'writing' && gio() < k.den - 5 * PH; if (!con) { clearInterval(tick); removeEventListener('beforeunload', chan); } if (do_.lr) return con ? nghi() : hetBai(); const dem = c => Object.keys(do_.dung).filter(x => x[0] === c).reduce((s, x) => s + do_.dung[x], 0), co = c => P.some(p => p.k[0] === c), l = co('l') ? dem('l') : null, r = co('r') ? dem('r') : null; do_.xong = do_.xong || gio(); luu(); if (!con) NK.$('.tren', o).style.display = 'none'; else NK.$('[data-nop]', o).style.display = 'none';
      const kq = { uid: NK.uid, ten: S.cho.ten, pet: S.cho.pet, l, r, tong: (l || 0) + (r || 0), giay: Math.round((do_.xong - do_.vao) / 1000), at: do_.xong };
      giua('<div class="nk-xoay"></div><p>Đang nộp bài</p>');
      try { await NK.fs.setDoc(ref(k.id, 'bai', NK.uid), { uid: NK.uid, ten: S.cho.ten, tl: do_.tl, dung: do_.dung, at: do_.xong }); await NK.fs.setDoc(ref(k.id, 'kq', NK.uid), kq); do_.lr = 1; do_.kq = kq; if (!con) do_.nop = 1; luu(); }
      catch (e) { console.warn(e); giua('<span data-night="lolang" data-px="6"></span><h2>Chưa gửi được bài</h2><p>Bài của bạn vẫn lưu trên máy này: ' + kq.tong + ' câu đúng. Kiểm tra mạng rồi bấm gửi lại trước ' + hGio(k.den + 5 * PH) + '.</p><button class="nk-nut vang" data-gl>Gửi lại</button>'); NK.$('[data-gl]', o).onclick = ketThuc; return; }
      try { NightPlan.markStudy(); } catch (e) {}
      if (con) return nghi();
      giua('<span data-night="tuhao" data-px="7"></span><h2>' + kq.tong + ' câu đúng</h2><p>' + (l != null ? 'Listening ' + l : '') + (l != null && r != null ? ', ' : '') + (r != null ? 'Reading ' + r : '') + '. Hạng chính thức có lúc ' + hGio(k.den + 6 * PH) + '.</p><button class="nk-nut dam" data-ra>Xem bảng tạm</button>'); NK.phao();
      NK.$('[data-ra]', o).onclick = dong9;
    }
    NK.$('[data-nop]', o).onclick = () => nop(false);
    tick = setInterval(() => { if (!do_.batDau || dangNop) return; if (P[do_.i] && P[do_.i].k === 'speaking') { NK.$('.gio2', o).textContent = mp((gio() - do_.batDau) / 1000); return; } const s = (cat2() - gio()) / 1000, g = NK.$('.gio2', o); g.textContent = mp(s); g.classList.toggle('gap', s < 120); if (++ghi % 4 === 0) { gom(); luu(); } if (s <= 0) nop(true); }, 1000);
    const ra = () => { if (gio() >= k.den) ketThuc(); }; if (gio() >= k.den) return ra(); if (do_.xong && !do_.lr) return ketThuc(); if (do_.batDau && gio() >= cat2()) do_.batDau = gio() - P[do_.i].phut * PH + 60000; mo(do_.i);
  }

  /* ---------- phiếu điểm 4 kỹ năng: L, R từ bài thi; W, S đọc từ bài đã chấm của chính mình trong giờ thi ---------- */
  async function phieu(el, k, kq, dd) {
    if (!el || !k || !kq) return true; const F = NK.fs, tu = k.at - 5 * PH, toi = k.den + 180 * PH, cua = (n, a) => docs(F.query(NK.kho(n), F.where('studentId', '==', NK.uid), F.where('kind', '==', a))).then(L => L.filter(x => (x.createdAt || 0) >= tu && (x.createdAt || 0) <= toi)).catch(() => []);
    const [A, N, de] = await Promise.all([cua('assignments', 'writing'), cua('speakingAttempts', 'mockTest'), NK.fs.getDoc(ref(k.id, 'de', 'bai')).then(d => d.data()).catch(() => null)]), pw = de && de.phan.find(p => p.k === 'writing'), pr = de && de.phan.find(p => p.k === 'reading');
    const w = pw && A.filter(a => a.sourceBankId === 'real_' + pw.de + '_t2').sort((a, b) => b.createdAt - a.createdAt)[0], s = N.sort((a, b) => b.createdAt - a.createdAt)[0], bw = w && w.ai && w.ai.overall ? w.ai.overall : null, bs = s && s.status === 'done' && s.scores && s.scores.overall ? s.scores.overall : null, bl = kq.l == null ? null : bandLR(kq.l, 40), br = kq.r == null ? null : bandLR(kq.r, pr ? pr.den - pr.tu + 1 : 13);
    const chW = bw == null && ((w && w.aiStatus !== 'error') || (dd && dd.viet && !w)), chS = bs == null && ((s && s.status !== 'done') || (dd && dd.noi && !s)), o9 = (ch, b) => ch ? '<span class="nk-xoay" style="width:22px;height:22px;border-width:3px;display:inline-block;vertical-align:-3px"></span>' : soB(b), co = [bl, br, bw, bs].filter(x => x != null), chung = co.length === 4 ? Math.round(co.reduce((a, b) => a + b, 0) / 4 * 2) / 2 : null, dang = chW || chS;
    const the = (t, h, link, phu) => (link ? '<a href="' + link + '" target="_blank" rel="noopener">' : '<div>') + '<small>' + t + '</small><b>' + h + '</b>' + (link && phu ? '<em>' + phu + '</em>' : '') + (link ? '</a>' : '</div>');
    el.innerHTML = '<div class="phieu9' + (dang ? '' : ' du9') + '"><div class="tong9"><small>Band cả đêm</small><b>' + (chung == null ? '–' : chung.toFixed(1)) + '</b></div>' + the('Listening', soB(bl)) + the('Reading', soB(br)) + the('Writing', o9(chW, bw), w ? 'writing.html?id=' + w.id : '', bw ? 'Xem bài chữa' : 'Mở bài') + the('Speaking', o9(chS, bs), s ? 'speaking.html' : '', bs ? 'Xem từng câu' : 'Mở bài') + '</div><p class="nk-mo" style="margin:8px 0 0;font-weight:600;font-size:13.5px">' + (dang ? 'AI đang chấm, bảng này tự cập nhật.' : chung == null ? 'Đủ cả bốn phần thì hiện band chung.' : 'Reading tính từ một passage nên band chỉ là ước tính.') + '</p>';
    return !dang;
  }

  /* ---------- xem câu sai ---------- */
  async function xemBai() {
    const k = S.truoc, b = S.baiTruoc; let de = null; try { de = await NK.fs.getDoc(ref(k.id, 'de', 'bai')).then(d => d.data()); } catch (e) {} if (!de) return NK.bao('Chưa mở được đề, bạn thử lại nhé.', true);
    NK.bang('<h2>Câu sai của bạn</h2>' + de.phan.filter(p => p.k === 'listening' || p.k === 'reading').map(p => { const L = []; for (let n = p.tu; n <= p.den; n++) L.push([n, b.dung && b.dung[p.k[0] + n], b.tl && b.tl[p.k[0] + n]]); const s = L.filter(x => !x[1]); return '<h3>' + (p.k === 'listening' ? 'Listening' : 'Reading') + ', đúng ' + (L.length - s.length) + ' trên ' + L.length + '</h3><div style="display:flex;flex-wrap:wrap;gap:7px">' + s.map(x => '<span class="nk-vien" style="background:#FDEBED;color:#8E2A36;font-size:13.5px;padding:7px 12px">Câu ' + x[0] + ': ' + (x[2] ? esc(String(x[2]).slice(0, 26)) : 'bỏ trống') + '</span>').join('') + '</div><a class="nk-nut" style="margin-top:12px" href="' + esc(p.url) + (p.k === 'reading' ? '?p=' + p.p : '') + '" target="_blank" rel="noopener">Mở lại đề, xem đáp án và giải thích</a>'; }).join(''), { rong: true });
  }

  /* ---------- quản trị ---------- */
  const NGHE = []; [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].forEach(c => [1, 2, 3, 4].forEach(t => { const z = c === 12 ? t + 4 : t; NGHE.push(['listening/nv/cam' + c + '-test' + z + '.html', 'Night Listening ' + (c - 9) + ' · Test ' + t]); }));
  let DOC = null; const napDoc = async () => DOC || (DOC = await fetch('luyen-doc/index.json').then(r => r.json()).then(L => L.map(x => ({ url: 'luyen-doc/de/' + x.id.replace(/p\d$/, '') + '.html', p: x.part, tu: x.q[0], den: x.q[1], ten: (x.set === 'cam' ? 'Bộ ' : 'Vol ') + x.book + ' · Test ' + x.test + ' · Passage ' + x.part + ': ' + x.title }))));
  const demMoi = () => Math.max(cnKe(), ...(S.toi || []).filter(k => !k.thu).map(k => k.at + 7 * DAY));   // Chủ nhật kế sau đêm cuối đã xếp lịch
  const cnKe = () => { let t = Date.parse(NK.ngay(gio()) + 'T20:00:00+07:00'); while (vn(t).getUTCDay() !== 0 || t < gio()) t += DAY; return t; };
  const napJs = (u, co) => window[co] ? Promise.resolve() : new Promise((r, x) => { const s = document.createElement('script'); s.src = u; s.onload = r; s.onerror = x; document.head.appendChild(s); });
  async function haiPhan(da) {   // Writing Task 2 + bộ câu hỏi Speaking chung cho cả đêm
    await Promise.all([napJs('writing-real-data.js?v=1', 'WR_REAL_DATA'), napJs('speaking-forecast.js?v=1', 'SP_FORECAST')]); const tron = a => a.slice().sort(() => Math.random() - .5), F = window.SP_FORECAST, so = n => String(n).padStart(2, '0');
    const W = tron(window.WR_REAL_DATA.filter(r => r[2] && Array.isArray(r[3]) && !da['w' + r[0]]))[0], cau = [], hoi = (pid, t, j, part, text) => cau.push({ id: pid + '__q' + j, part, text, srcPkg: pid, topic: t });
    tron(F.p1.map((x, i) => [x, i])).filter(x => x[0].q.length >= 3).slice(0, 3).forEach(([x, i]) => tron(x.q.map((t, j) => [t, j])).slice(0, 3).forEach(([t, j]) => hoi(F.id + '_p1_' + so(i + 1), x.t, j, '1', t)));
    const [c, i] = tron(F.p2.map((x, i) => [x, i])).filter(x => x[0].q.length >= 4)[0], pid = F.id + '_p23_' + so(i + 1); hoi(pid, c.t, 0, '2', c.card); c.q.slice(0, 5).forEach((t, j) => hoi(pid, c.t, j + 1, '3', t));
    return [{ k: 'writing', de: W[0], ten: 'Writing Task 2, đề ngày ' + String(W[1]).split('-').reverse().join('/'), hoi: W[3][1], phut: 40 }, { k: 'speaking', ten: 'Speaking: ' + c.t, cau, phut: 20 }];
  }
  async function luuDem(at, ng, dc, thu, bon, da) {
    const id = thu ? 'thu-' + Date.now().toString(36) : NK.ngay(at), phut = bon ? 125 : 60, k = { ten: thu ? 'Đêm chạy thử' : 'Đêm thi ' + hNgay(at), at, vao: at + (thu ? 120 : 15) * PH, den: at + (thu ? 180 : phut + 5) * PH, phut, thu: !!thu, tao: Date.now() };
    const phan = []; if (ng) phan.push({ k: 'listening', url: ng[0], ten: ng[1], tu: 1, den: 40, phut: 35 }); if (dc) phan.push({ k: 'reading', url: dc.url, ten: dc.ten, p: dc.p, tu: dc.tu, den: dc.den, phut: 24 });
    if (bon) { phan.push(...await haiPhan(da || {})); k.bon = true; k.ten = thu ? 'Đêm chạy thử đủ 4 kỹ năng' : k.ten.replace('Đêm thi ', 'Đêm thi 4 kỹ năng, '); k.loi = 'Tháng này có một đêm đủ 4 kỹ năng, khoảng 2 giờ. Vào giữ chỗ trước nha.'; }
    await NK.fs.setDoc(ref(id), k); await NK.fs.setDoc(ref(id, 'de', 'bai'), { phan }); return id;
  }
  async function quanTri() {
    const o = NK.$('#qt'); if (!o) return; const L = await napDoc().catch(() => []), dung = {}; const sel = (id, A) => '<select id="' + id + '">' + A + '</select>';
    const DS = await Promise.all((S.toi || []).concat((S.qua || []).filter(k => k.den <= gio())).map(async k => { const d = await NK.fs.getDoc(ref(k.id, 'de', 'bai')).then(x => x.exists() ? x.data().phan : []).catch(() => []); d.forEach(p => { dung[p.k === 'writing' ? 'w' + p.de : p.url + (p.p || '')] = 1; }); return [k, d]; }));
    const n0 = NGHE.findIndex(x => !dung[x[0]] && /cam(1[89]|20)-/.test(x[0])), d0 = L.findIndex(x => !dung[x.url + x.p] && x.p === 2 && /Bộ 1[89]/.test(x.ten));
    o.innerHTML = '<div class="nk-h2">Quản lý đêm thi <small>chỉ admin thấy</small></div><div class="qt"><h3>Tạo đêm thi</h3><div class="o3"><div><label for="qNgay">Ngày giờ thi</label><input type="datetime-local" id="qNgay" value="' + new Date(demMoi() + 7 * 36e5).toISOString().slice(0, 16) + '"></div><div><label for="qNghe">Đề Listening, 40 câu, 35 phút</label>' + sel('qNghe', NGHE.map((x, i) => '<option value="' + i + '"' + (i === n0 ? ' selected' : '') + '>' + x[1] + (dung[x[0]] ? ' (đã dùng)' : '') + '</option>').join('')) + '</div><div><label for="qDoc">Bài Reading, 24 phút</label>' + sel('qDoc', L.map((x, i) => '<option value="' + i + '"' + (i === d0 ? ' selected' : '') + '>' + esc(x.ten) + (dung[x.url + x.p] ? ' (đã dùng)' : '') + '</option>').join('')) + '</div></div><div style="display:flex;flex-wrap:wrap;gap:9px"><button class="nk-nut dam" data-q="tao">Tạo đêm thi</button><button class="nk-nut" data-q="bon">Tạo 4 Chủ nhật liên tiếp từ ngày này</button><button class="nk-nut" data-q="thu">Chạy thử ngay bằng đề đang chọn</button></div>' +
      DS.map(([k, d]) => '<div class="dm"><div>' + esc(k.ten) + (k.thu ? '' : ', ' + hGio(k.at)) + '<small>' + d.map(p => esc(p.ten)).join(' + ') + (k.den > gio() ? '' : '. ' + (k.xong ? 'Đã chốt, ' + (k.soNguoi || 0) + ' người' : 'Chưa chốt hạng')) + '</small></div>' + (k.thu ? '' : '<button class="nk-nut nho' + (k.at > gio() ? ' vang' : '') + '" data-q="ds" data-id="' + k.id + '">' + (k.den > gio() ? soDk(k.id) + ' bạn đăng ký' : 'Ai đã đăng ký') + '</button>') + (k.thu && k.den > gio() ? '<a class="nk-nut nho vang" href="dem-thi.html?id=' + k.id + '">Vào thử</a>' : '') + (k.at < gio() ? '<button class="nk-nut nho" data-q="sai" data-id="' + k.id + '">Câu nhiều bạn sai</button><button class="nk-nut nho" data-q="chot" data-id="' + k.id + '">Chốt hạng lại</button>' : '') + '<button class="nk-nut nho" data-q="xoa" data-id="' + k.id + '">Xoá</button></div>').join('') + '</div>';
    o.onclick = async e => {
      const b = e.target.closest('[data-q]'); if (!b) return; const bon = false, v = b.dataset.q, id = b.dataset.id, ng = NGHE[+NK.$('#qNghe').value], dc = L[+NK.$('#qDoc').value]; b.disabled = true;
      try {
        if (v === 'tao') { const at = Date.parse(NK.$('#qNgay').value + ':00+07:00'); if (!(at > gio())) { NK.bao('Giờ thi phải ở phía trước.', true); b.disabled = false; return; } await luuDem(at, ng, dc, false, bon, dung); NK.bao('Đã tạo đêm thi.'); }
        if (v === 'bon') { const t0 = Date.parse(NK.$('#qNgay').value + ':00+07:00'); if (!(t0 > gio())) { NK.bao('Giờ thi phải ở phía trước.', true); b.disabled = false; return; } if (!await NK.hoi('Tạo 4 đêm thi từ ' + hNgay(t0) + ', cách nhau 1 tuần, ' + hGio(t0) + ', đề Listening và Reading chọn tự động?', 'Tạo')) { b.disabled = false; return; } const A = NGHE.filter(x => !dung[x[0]] && /cam(1[5-9]|20)-/.test(x[0])).sort(() => Math.random() - .5), C2 = L.filter(x => !dung[x.url + x.p] && x.p > 1 && /Bộ 1[4-9]/.test(x.ten)).sort(() => Math.random() - .5); let t = t0; for (let i = 0; i < 4; i++, t += 7 * DAY) if (!(S.toi || []).some(k => k.id === NK.ngay(t))) await luuDem(t, A[i], C2[i], false, false, dung); NK.bao('Đã tạo 4 đêm thi.'); }
        if (v === 'thu') { const x = await luuDem(gio() - 1000, ng, dc, true, bon, dung); location.href = 'dem-thi.html?id=' + x; return; }
        if (v === 'xoa') { if (!await NK.hoi('Xoá đêm thi này cùng điểm và bài nộp? Không lấy lại được.', 'Xoá')) { b.disabled = false; return; } for (const c of ['cho', 'kq', 'bai', 'de']) for (const d of await docs(NK.kho('exams', id, c))) await NK.fs.deleteDoc(ref(id, c, d.id)); await NK.fs.deleteDoc(ref(id)); if (new URLSearchParams(location.search).get('id') === id) { location.href = 'dem-thi.html'; return; } }
        if (v === 'chot') { await chot(id); NK.bao('Đã xếp hạng lại.'); }
        if (v === 'sai') { b.disabled = false; return cauSai(id); }
        if (v === 'ds') { b.disabled = false; return danhSach(id); }
        await doc(); ve();
      } catch (z) { console.error(z); b.disabled = false; NK.bao('Chưa làm được: ' + (z.code || z.message), true); }
    };
  }
  async function danhSach(id) {   // ai đã đăng ký đêm này: tên trên bảng, tài khoản, gói
    const m = NK.bang('<div id="ds9"><div class="nk-cho"><div class="nk-xoay"></div>Đang mở danh sách</div></div>', { rong: true }), o = NK.$('#ds9', m), k = await NK.fs.getDoc(ref(id)).then(d => d.data()), L = (await docs(NK.kho('exams', id, 'cho'))).sort((a, b) => a.at - b.at);
    const U = await Promise.all(L.map(x => NK.fs.getDoc(NK.ref('users', x.id)).then(d => d.exists() ? d.data() : {}).catch(() => ({})))), now = Date.now(), goi = u => u.role === 'student' ? 'Học sinh' : u.role === 'admin' ? 'Giáo viên' : u.role === 'pro' && Number(u.proUntil) > now ? ({ pro: 'Pro', speaking: 'Speaking', writing: 'Writing' }[u.tier] || 'Astra') : 'Miễn phí';
    const D = L.map((x, i) => [x.ten, U[i].name || '', U[i].email || '', goi(U[i])]);
    o.innerHTML = '<h2>' + hNgay(k.at) + ': ' + L.length + ' bạn đăng ký</h2>' + (L.length ? '<div class="bxh" style="margin-top:12px">' + D.map((d, i) => '<div><i>' + (i + 1) + '</i><span class="a">' + mat(L[i].pet, 2) + '</span><span class="t">' + esc(d[0]) + '<small style="display:block;font-weight:600;color:var(--mut);font-size:12.5px;overflow:hidden;text-overflow:ellipsis">' + esc([d[1], d[2]].filter(Boolean).join(', ')) + '</small></span><span class="d" style="font-size:13.5px">' + d[3] + '</span></div>').join('') + '</div><button class="nk-nut" id="dsChep" style="width:100%;margin-top:14px">Chép danh sách</button>' : '<p class="nk-mo" style="font-weight:600">Chưa có ai đăng ký.</p>'); NightPet.mount(o);
    const c = NK.$('#dsChep', o); if (c) c.onclick = () => navigator.clipboard.writeText(D.map(d => d.join('\t')).join('\n')).then(() => NK.bao('Đã chép, dán vào Excel là thành cột.')).catch(() => NK.bao('Máy này không cho chép.', true));
  }
  async function chot(id) {   // như demThiChot_ trên máy chủ
    const k = await NK.fs.getDoc(ref(id)).then(d => Object.assign({ id }, d.data())), kq = xep(await docs(NK.kho('exams', id, 'kq'))), ym = NK.ngay(k.at).slice(0, 7), F = NK.fs;
    const cac = (await docs(F.query(NK.kho('exams'), F.where('at', '>=', Date.parse(ym + '-01T00:00:00+07:00')), F.where('at', '<=', k.at), F.orderBy('at')))).filter(e => !e.thu || e.id === id), N = {};
    for (const e of cac) (e.id === id ? kq : xep(await docs(NK.kho('exams', e.id, 'kq')))).forEach(x => { const d = N[x.id] = N[x.id] || { u: x.id.slice(0, 10), d: 0, n: 0, dau: x.tong }; d.ten = x.ten; d.pet = x.pet || ''; d.d += x.tong; d.n++; d.cuoi = x.tong; });
    const T = Object.values(N), gon = x => ({ u: x.id.slice(0, 10), ten: x.ten, pet: x.pet || '', l: x.l == null ? null : x.l, r: x.r == null ? null : x.r, tong: x.tong, giay: x.giay || 0 });
    await F.updateDoc(ref(id), { bang: kq.slice(0, 50).map(gon), soNguoi: kq.length, xong: true, thang: { m: ym, dem: cac.length, xep: T.slice().sort((a, b) => b.d - a.d || b.n - a.n).slice(0, 30), len: T.filter(d => d.n >= 2 && d.cuoi > d.dau).map(d => Object.assign({ tang: d.cuoi - d.dau }, d)).sort((a, b) => b.tang - a.tang).slice(0, 10) } });
    if (!k.thu) await F.setDoc(NK.ref('publicSettings', 'demthi'), { id, ten: k.ten, at: k.at, soNguoi: kq.length, top: kq.slice(0, 3).map(x => { const g = gon(x); delete g.u; return g; }), chot: Date.now() });
  }
  async function cauSai(id) {
    const [B, de] = await Promise.all([docs(NK.kho('exams', id, 'bai')), NK.fs.getDoc(ref(id, 'de', 'bai')).then(d => d.data())]); if (!B.length) return NK.bao('Chưa có bài nộp.');
    NK.bang('<h2>Câu nhiều bạn sai nhất</h2><p class="nk-mo" style="font-weight:600">' + B.length + ' bài nộp. Dùng để chữa trực tiếp sau giờ thi.</p>' + de.phan.filter(p => p.k === 'listening' || p.k === 'reading').map(p => { const L = []; for (let n = p.tu; n <= p.den; n++) { const K = p.k[0] + n, s = B.filter(b => b.dung && b.dung[K] === 0), C2 = {}; s.forEach(b => { const t = (b.tl && b.tl[K]) || 'bỏ trống'; C2[t] = (C2[t] || 0) + 1; }); L.push([n, s.length, Object.entries(C2).sort((a, b) => b[1] - a[1])[0]]); } return '<h3>' + (p.k === 'listening' ? 'Listening' : 'Reading') + '</h3>' + L.sort((a, b) => b[1] - a[1]).slice(0, 8).filter(x => x[1]).map(x => '<div class="saic"><span style="width:58px">Câu ' + x[0] + '</span><i style="width:' + Math.round(x[1] / B.length * 38) + '%"></i>' + Math.round(x[1] / B.length * 100) + '%<span class="nk-mo" style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">hay chọn: ' + esc(x[2] ? x[2][0] : '') + '</span></div>').join('') + '<a class="nk-nut nho" style="margin-top:10px" target="_blank" rel="noopener" href="' + esc(p.url) + (p.k === 'reading' ? '?p=' + p.p : '') + '">Mở đề để chữa</a>'; }).join(''), { rong: true });
  }

  try { await Promise.all([NK.mo({ ten: 'Đêm thi Chủ nhật', co: 'demthi' }), doGio()]); await doc(); ve(); window.__DT = { S, chot }; if (new URLSearchParams(location.search).get('id') && S.nay && S.nay.thu && S.nay.id === new URLSearchParams(location.search).get('id')) scrollTo(0, 0); }
  catch (e) { console.error(e); than.innerHTML = '<div class="nk-cho"><span data-night="lolang" data-px="5"></span>Chưa mở được phòng thi. Kiểm tra mạng rồi tải lại trang nhé.<button class="nk-nut dam" onclick="location.reload()">Tải lại</button></div>'; NightPet.mount(than); }
})();
