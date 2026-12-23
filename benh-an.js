/* Night IELTS — benh-an.js (24/12/2026): Bệnh án lỗi. Gom lỗi từ mọi bài Speaking / Writing đã chấm, chọn 3 nhóm lỗi kéo band xuống nhiều nhất,
   chữa 5 phút bằng chính câu sai của mình (tìm chỗ sai, sửa, nói to, nói một câu mới). Khỏi khi 3 bài mới liên tiếp không còn lỗi đó.
   Việc gom và xếp hạng chạy ngay trên máy, không gọi AI. AI chỉ dùng lúc chữa (nghe giọng, xét câu sửa khác đáp án, xét câu mới).
   Admin / giáo viên xem được học sinh: ?uid=<mã tài khoản>. Dữ liệu buổi chữa: errCase/<uid>.chua */
(async function () {
  'use strict';
  const C = window.NV_CHU, esc = NK.esc, than = NK.$('#than');
  const S = { bai: [], kham: null, chua: {}, uid: '', ten: '', ho: false, tab: 'noi' }; let khung = than;
  const hang = () => NK.goi() === 'free' && !S.ho ? 1 : 3;
  const dong = e => '<li><s>' + esc(rut(e.a)) + '</s><br><b>' + (e.b ? esc(rut(e.b)) : 'bỏ đi') + '</b></li>';
  const rut = s => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > 90 ? s.slice(0, 88) + '…' : s; };
  const luc = t => { const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'hôm nay' : d === 1 ? 'hôm qua' : d < 30 ? d + ' ngày trước' : 'ngày ' + NK.ngay(t).split('-').reverse().slice(0, 2).join('/'); };

  /* ---------- trang chính ---------- */
  function nhip() {   // số lỗi trên 100 từ, chia bài thành 6 chặng đều nhau
    const L = S.bai.filter(b => b.k === 'noi'); if (L.length < 6) return null;
    const n = Math.min(6, Math.floor(L.length / 2)), R = Array.from({ length: n }, (_, i) => { const g = L.slice(Math.floor(i * L.length / n), Math.floor((i + 1) * L.length / n)); return g.reduce((s, b) => s + b.loi.length, 0) / g.reduce((s, b) => s + b.n, 0) * 100; });
    return { R, dau: R[0], cuoi: R[n - 1] };
  }
  function ve() {
    const K = S.kham, noi = S.bai.filter(b => b.k === 'noi').length, viet = S.bai.length - noi, h = [];
    if (NK.admin && !S.ho) h.push('<div class="chon">Xem bệnh án của học sinh<select id="chonHs"><option value="">Bấm để chọn</option></select></div>');
    if (S.ho) h.push('<div class="chon">Đang xem bệnh án của ' + esc(S.ten || 'học sinh') + '<a class="nk-nut nho dam" href="benh-an.html" style="margin-left:auto">Về bệnh án của tôi</a></div>');
    if (S.bai.length < 3) {
      khung.innerHTML = h.join('') + '<div class="nk-cho"><img src="' + NK.hinh('doctor_monshin2_6749') + '" alt="" style="height:150px"><b style="color:var(--ink);font-size:20px">Chưa đủ bài để khám</b><span style="max-width:40ch">' + (S.ho ? 'Học sinh này mới có ' : 'Bệnh án lập từ các bài Speaking và Writing đã được chấm. Bạn mới có ') + S.bai.length + ' bài, cần ít nhất 3 bài.</span>' + (S.ho ? '' : '<a class="nk-nut dam" href="speaking.html">Nói thêm một câu</a>') + '</div>';
      return noiHs();
    }
    const n = nhip(), top = K.benh.slice(0, 3);
    h.push('<section class="kham"><img src="' + NK.hinh('doctor_monshin2_6749') + '" alt=""><div><h2>' + (top.length ? (top.length === 1 ? 'Còn 1 lỗi' : top.length + ' lỗi') + ' đang kéo band xuống nhiều nhất' : 'Không còn lỗi nào lặp lại, giỏi quá') + '</h2><p>Khám từ ' + noi + ' bài nói' + (viet ? ' và ' + viet + ' bài viết' : '') + ' đã chấm. Lỗi được xếp theo số lần mắc trong ' + Math.min(40, S.bai.length) + ' bài gần đây và mức ảnh hưởng tới band.</p></div>' +
      (n ? '<div class="nhip"><b>Số lỗi trên 100 từ khi nói</b><div class="so"><strong>' + n.cuoi.toFixed(1) + '</strong>' + (n.dau - n.cuoi > .2 ? 'giảm từ ' + n.dau.toFixed(1) + ' lúc đầu' : n.cuoi - n.dau > .2 ? 'lúc đầu là ' + n.dau.toFixed(1) : 'gần như không đổi') + '</div><div class="cot">' + n.R.map(v => '<i style="height:' + Math.max(8, v / Math.max(...n.R) * 100) + '%" title="' + v.toFixed(1) + '"></i>').join('') + '</div></div>' : '<div class="nhip"><b>Khỏi là gì?</b><p style="font-size:13.5px;margin-top:4px">Nói thêm nhiều bài mới, khác câu hỏi, mà không mắc lại lỗi đó.</p></div>') + '</section>');
    if (top.length) h.push('<div class="nk-h2">Cần chữa trước</div><div class="ba">' + top.map((x, i) => the(x, i)).join('') + '</div>');
    const con = K.benh.slice(3).concat(K.it).slice(0, 7);
    if (hang() > 1 && con.length) h.push('<div class="nk-h2">Đang theo dõi <small>nhẹ hơn, chưa cần chữa ngay</small></div><div class="nho3">' + con.map(x => '<div>' + esc(x.ten) + '<small>' + x.gan + ' lần</small></div>').join('') + '</div>');
    if (K.khoi.length) h.push('<div class="nk-h2">Đã khỏi <small>nói thêm nhiều bài không mắc lại</small></div><div class="nho3">' + K.khoi.map(x => '<div class="kh">' + NK.IC.ok + esc(x.ten) + '<small>mắc lần cuối ' + luc(x.luc) + '</small></div>').join('') + '</div>');
    khung.innerHTML = h.join(''); noiHs(); if (window.NightPet) NightPet.mount(khung);
  }
  function the(x, i) {
    const khoa = i >= hang(), mau = [], da = {};
    x.L.slice().reverse().forEach(e => { const k = C.chu(e.a); if (mau.length < 2 && !da[k] && e.a.length < 120) { da[k] = 1; mau.push(e); } });
    const tt = x.taiPhat ? ['', 'Tái phát'] : x.tien > 0 ? ['hoi', 'Đang hồi phục ' + x.tien + ' trên 3'] : x.chua ? ['hoi', 'Đã chữa ' + luc(x.chua.at)] : ['', i === 0 ? 'Nặng nhất' : 'Đang mắc'];
    return '<article class="benh' + (i === 0 ? ' nang' : '') + (khoa ? ' khoa' : '') + '"><span class="tt ' + tt[0] + '">' + tt[1] + '</span><h3>' + esc(x.ten) + '</h3><p class="mo">' + x.gan + ' lần trong ' + x.dinh + ' trên ' + x.trong + ' bài gần đây</p><ul class="mauc">' + mau.map(dong).join('') + '</ul><div class="day"></div>' +
      (S.ho ? '' : '<button class="nk-nut ' + (i === 0 ? 'dam' : '') + '" data-chua="' + esc(x.id) + '">' + (x.chua ? 'Chữa lại' : 'Chữa trong 5 phút') + '</button>') +
      (khoa ? '<div class="phu">Bệnh án của bạn còn ' + (Math.min(3, S.kham.benh.length) - 1) + ' lỗi nữa<button class="nk-nut vang" data-mo>Mở đủ bằng Astra</button></div>' : '') + '</article>';
  }
  than.addEventListener('click', e => {
    const c = e.target.closest('[data-chua]'); if (c) return chua(c.dataset.chua);
    if (e.target.closest('[data-mo]')) NightPlan.openUpgrade('Tài khoản miễn phí xem và chữa được <b>1 lỗi nặng nhất</b>. Lên <b>Astra</b> để mở đủ bệnh án, theo dõi tới khi khỏi.', 'astra');
  });
  async function noiHs() {
    const s = NK.$('#chonHs'); if (!s) return; let da = false;
    const nap = async () => { if (da) return; da = true; try { const r = await NK.fs.getDocs(NK.fs.query(NK.kho('users'), NK.fs.where('role', '==', 'student'))), a = []; r.forEach(d => a.push([d.id, d.data().name || d.data().email || d.id])); a.sort((x, y) => String(x[1]).localeCompare(String(y[1]), 'vi')); s.innerHTML = '<option value="">Chọn học sinh (' + a.length + ')</option>' + a.map(x => '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>').join(''); } catch (e) { da = false; NK.bao('Chưa tải được danh sách học sinh.', true); } };
    s.addEventListener('pointerdown', nap); s.addEventListener('focus', nap); s.onchange = () => { if (s.value) location.href = 'benh-an.html?tab=' + S.tab + '&uid=' + encodeURIComponent(s.value) + '&ten=' + encodeURIComponent(s.options[s.selectedIndex].text); };
  }

  /* ---------- chữa ---------- */
  function chonCau(x) {   // 3 câu của chính mình: ưu tiên cặp hay sai, câu mới, câu gọn
    const da = {}, r = [], L = x.L.slice().reverse();
    L.forEach(e => { const k = C.chu(e.a), n = C.dem(e.cau), l = C.loi(e.a, e.b); if (r.length >= 3 || da[k] || n < 3 || n > 34 || !e.b || (!l.a.length && !l.b.length) || C.dem(e.b) > 16) return; da[k] = 1; r.push(e); });
    return r;
  }
  function chua(h) {
    const x = S.kham.benh.find(b => b.id === h); if (!x) return;
    const b = x, cau = chonCau(x), coMoi = !!b.moi, tong = cau.length * (coMoi ? 3 : 2) + (coMoi ? 1 : 0); if (!cau.length) return NK.bao('Lỗi này chưa có câu mẫu phù hợp để chữa.');
    let i = 0, b2 = 0, ghi = null, diem = { tim: 0, sua: 0, noi: 0 };
    const m = NK.bang('<div class="buoc">' + '<i></i>'.repeat(tong) + '</div><div id="cb"></div>', { rong: true, dong: () => { ghi && ghi.huy && ghi.huy(); } }), cb = NK.$('#cb', m);
    const tien = () => { const v = i * (coMoi ? 3 : 2) + b2; NK.$$('.buoc i', m).forEach((e, k) => { e.className = k < v ? 'xg' : k === v ? 'dg2' : ''; }); };
    const tiep = () => { b2++; if (b2 >= (coMoi ? 3 : 2)) { b2 = 0; i++; } buoc(); };
    const kq = (dung, t, nut, f) => { const d = document.createElement('div'); d.innerHTML = '<div class="loi1' + (dung ? '' : ' xau') + '">' + (dung ? NK.IC.ok : NK.IC.x) + '<div>' + t + '</div></div><div class="hang"><button class="nk-nut dam" data-t>' + nut + '</button></div>'; cb.appendChild(d); NK.$('[data-t]', d).onclick = f; NK.$('[data-t]', d).focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    const buoc = () => { ghi = null; m.scrollTop = 0; if (i >= cau.length) return coMoi ? cauMoi() : xong(); tien(); [tim, sua, noi][b2](); };

    function tim() {
      const e = cau[i], W = e.cau.split(' ').filter(Boolean), l = C.loi(e.a, e.b), ch = W.map(C.chu), F = C.chu(e.a).split(' ');
      let p = -1; for (let k = 0; k + F.length <= ch.length + 0 && p < 0; k++) if (F.every((f, z) => ch[k + z] === f)) p = k;
      let tu = p + l.tu, den = p + l.den; if (p < 0) { tu = 0; den = W.length; } else if (tu === den) { tu = Math.max(0, tu - 1); den = Math.min(W.length, den + 1); }   // thiếu chữ: bấm chữ đứng cạnh chỗ thiếu
      let nham = 0, het = false; const thieu = p >= 0 && !l.a.length;
      cb.innerHTML = (i === 0 ? '<h2>' + esc(b.ten) + '</h2><div class="luat">' + esc(b.luat) + '</div>' : '<h2>Câu ' + (i + 1) + ' của bạn</h2>') + '<div class="nk-mo" style="font-weight:700;font-size:14.5px">Câu này bạn đã ' + (e.k === 'viet' ? 'viết' : 'nói') + ' ' + luc(e.at) + '. ' + (thieu ? 'Bấm vào chữ nằm cạnh chỗ bị thiếu.' : 'Bấm vào chữ bị sai.') + '</div><div class="tu">' + W.map((w, k) => '<button type="button" data-w="' + k + '">' + esc(w) + '</button>').join('') + '</div>';
      const lo = () => { het = true; NK.$$('[data-w]', cb).forEach((q, k) => { if (k >= tu && k < den) q.className = 'trung'; q.disabled = true; }); };
      NK.$('.tu', cb).onclick = q => { const t = q.target.closest('[data-w]'); if (!t || het) return; const k = +t.dataset.w;
        if (k >= tu && k < den) { lo(); if (!nham) diem.tim++; kq(true, (nham ? 'Đúng chỗ đó.' : 'Bắt đúng ngay lần đầu.') + (e.vi ? ' ' + esc(e.vi.replace(/^\[[^\]]*\]\s*/, '')) : ''), 'Sửa câu này', tiep); }
        else { t.classList.remove('nham'); void t.offsetWidth; t.classList.add('nham'); if (++nham >= 3) { lo(); kq(false, 'Chỗ sai là phần tô đỏ.' + (e.vi ? ' ' + esc(e.vi.replace(/^\[[^\]]*\]\s*/, '')) : ''), 'Sửa câu này', tiep); } } };
    }
    function sua() {
      const e = cau[i]; cb.innerHTML = '<h2>Sửa lại cho đúng</h2><div class="cauto">' + toSai(e) + '</div><label class="nk-mo" for="sx" style="font-weight:700;font-size:14px;display:block;margin-bottom:7px">Gõ lại phần tô đỏ</label><input class="nk-o" id="sx" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(e.a) + '"><div class="hang"><button class="nk-nut" data-xem>Xem đáp án</button><button class="nk-nut dam" data-so>Kiểm tra</button></div>';
      const o = NK.$('#sx', cb), nut = NK.$('.hang', cb); o.focus(); try { o.setSelectionRange(o.value.length, o.value.length); } catch (z) {}
      const ket = (d, t) => { o.disabled = true; nut.remove(); if (d) diem.sua++; kq(d, t, coMoi ? 'Nói to câu đúng' : i + 1 < cau.length ? 'Câu tiếp theo' : 'Xong', tiep); };
      const soat = async () => {
        if (C.chu(o.value) === C.chu(e.b)) return ket(true, 'Đúng rồi: <span class="dg">' + esc(e.b) + '</span>');
        if (C.chu(o.value) === C.chu(e.a)) return NK.bao('Bạn chưa đổi chữ nào.');
        const g = NK.$('[data-so]', cb); g.disabled = true; g.textContent = 'Đang xem';
        try { const r = await NK.chat('Bạn là giáo viên tiếng Anh. Học viên sửa một chỗ sai (' + b.kiem + (b.kieu === 'cap' ? ', cụ thể: ' + b.ten : '') + '). Chấm bản sửa của học viên: "dung" = true nếu đúng ngữ pháp, giữ ý, và đã hết lỗi đó (không cần giống đáp án). "vi" = một câu tiếng Việt tối đa 20 chữ, gọi học viên là "bạn". Trả về đúng 1 JSON {"dung":true,"vi":"..."}', 'Câu gốc: ' + e.cau + '\nChỗ sai: ' + e.a + '\nĐáp án mẫu: ' + e.b + '\nBản sửa của học viên: ' + o.value.slice(0, 200), { toida: 120 }); ket(!!r.dung, (r.dung ? 'Sửa vậy cũng đúng. ' : '') + esc(r.vi || '') + ' Mẫu: <span class="dg">' + esc(e.b) + '</span>'); }
        catch (z) { ket(false, 'Câu mẫu là: <span class="dg">' + esc(e.b) + '</span>'); }
      };
      NK.$('[data-so]', cb).onclick = soat; o.onkeydown = z => { if (z.key === 'Enter') soat(); };
      NK.$('[data-xem]', cb).onclick = () => ket(false, 'Đáp án: <span class="dg">' + esc(e.b) + '</span>');
    }
    const dayDu = e => { const k = e.cau.toLowerCase().indexOf(e.a.toLowerCase().replace(/\s+/g, ' ').trim()); return k < 0 ? [e.b, '', ''] : [e.cau.slice(0, k), e.b, e.cau.slice(k + e.a.replace(/\s+/g, ' ').trim().length)]; };
    function toSai(e) { const k = dayDu(e); return k[1] ? esc(k[0]) + '<span class="sai"><s>' + esc(e.a) + '</s></span>' + esc(k[2]) : '<s class="sai">' + esc(e.a) + '</s>'; }
    function noi() {
      const e = cau[i], k = dayDu(e), dich = C.loi(e.a, e.b).b, nguyen = C.chu(k.join(''));
      cb.innerHTML = '<h2>Nói to câu đúng</h2><div class="cauto">' + esc(k[0]) + '<span class="dg">' + esc(k[1]) + '</span>' + esc(k[2]) + '</div>'; let lan = 0;
      const lap = () => { ghi = NK.ghi({ toida: 25, toithieu: 1, nhac: 'Bấm rồi đọc to cả câu', xong: async bl => {
        const bo = document.createElement('div'); bo.className = 'nk-cho'; bo.style.padding = '18px'; bo.innerHTML = '<div class="nk-xoay"></div>Đang nghe'; ghi.replaceWith(bo); ghi = null;
        try { const r = await NK.nghe(bl, 'en'), t = ' ' + C.chu(r.text) + ' '; bo.remove(); lan++;
          const co = dich.length ? t.indexOf(' ' + dich.join(' ') + ' ') >= 0 : true, du = nguyen.split(' ').filter(w => t.indexOf(' ' + w + ' ') >= 0).length / Math.max(1, nguyen.split(' ').length);
          if (co && du >= .5) { diem.noi++; kq(true, 'Nghe rõ. Máy nghe được: “' + esc(r.text) + '”', i + 1 < cau.length ? 'Câu tiếp theo' : 'Bước cuối', tiep); }
          else if (lan < 2) { NK.bao(r.text ? 'Máy nghe thành “' + rut(r.text) + '”. Đọc lại chậm hơn nhé.' : 'Chưa nghe được, bạn đọc lại nhé.'); lap(); }
          else kq(false, 'Máy nghe thành “' + esc(r.text) + '”. Không sao, để ý phần chữ xanh ở lần sau.', i + 1 < cau.length ? 'Câu tiếp theo' : 'Bước cuối', tiep);
        } catch (z) { bo.remove(); if (z.code === 'HET') return kq(false, 'Bạn đã dùng hết lượt nghe thử miễn phí, phần còn lại vẫn làm được.', 'Tiếp', tiep); NK.bao(z.message, true); lap(); } } });
        cb.appendChild(ghi); };
      lap(); const bq = document.createElement('div'); bq.className = 'hang'; bq.innerHTML = '<button class="nk-nut" data-bq>Đang ở chỗ ồn, bỏ qua bước nói</button>'; cb.appendChild(bq); NK.$('[data-bq]', bq).onclick = () => { ghi && ghi.huy(); tiep(); }; const q = new MutationObserver(() => { if (NK.$('.loi1', cb)) { bq.remove(); q.disconnect(); } else cb.appendChild(bq); q.takeRecords(); }); q.observe(cb, { childList: true });
    }
    function cauMoi() {
      NK.$$('.buoc i', m).forEach((e, k) => { e.className = k < tong - 1 ? 'xg' : 'dg2'; }); const lan = S.chua[h] && S.chua[h].n || 0, de = b.moi[lan % b.moi.length];
      cb.innerHTML = '<h2>Giờ nói câu của riêng bạn</h2><p class="cauto" style="margin-bottom:4px">' + esc(de) + '</p><p class="nk-mo" style="font-weight:600;font-size:14.5px">Nói bằng tiếng Anh, 1 tới 3 câu. Chỉ cần để ý lỗi này: ' + esc(b.ten.charAt(0).toLowerCase() + b.ten.slice(1)) + '.</p>'; let thu = 0;
      const boQua = () => { const d = document.createElement('div'); d.className = 'hang'; d.innerHTML = '<button class="nk-nut" data-bq>Để lần sau, kết thúc</button>'; NK.$('[data-bq]', d).onclick = () => { ghi && ghi.huy(); xong(); }; cb.appendChild(d); };
      const lap = () => { ghi = NK.ghi({ toida: 45, toithieu: 3, nhac: 'Bấm rồi nói', xong: async bl => {
        const bo = document.createElement('div'); bo.className = 'nk-cho'; bo.style.padding = '18px'; bo.innerHTML = '<div class="nk-xoay"></div>Đang nghe và chấm'; const cu = NK.$('.hang', cb); cu && cu.remove(); ghi.replaceWith(bo); ghi = null;
        try { const r = await NK.nghe(bl, 'en'); if (C.dem(r.text) < 4) { bo.remove(); NK.bao('Câu hơi ngắn hoặc nghe chưa rõ, bạn nói lại nhé.'); lap(); boQua(); return; }
          const k = await NK.chat('Bạn là giáo viên tiếng Anh. Học viên vừa tập chữa một loại lỗi: ' + b.kiem + (b.kieu === 'cap' ? ', cụ thể: ' + b.ten : '') + '. Xem câu học viên nói (do máy nghe chép lại, bỏ qua dấu câu và viết hoa). "co" = câu có dùng tới chỗ cần tập không. "dung" = chỗ cần tập đã đúng hết chưa, KHÔNG xét các lỗi loại khác. "sua" = cả đoạn viết lại cho đúng, giữ ý và cách nói của học viên. "vi" = một câu tiếng Việt tối đa 25 chữ, gọi học viên là "bạn", nói cụ thể chữ nào đúng hoặc sai. Trả về đúng 1 JSON {"co":true,"dung":true,"sua":"...","vi":"..."}', 'Đề gợi: ' + de + '\nHọc viên nói: ' + r.text, { toida: 420 }); bo.remove(); thu++;
          const d = document.createElement('div'); d.innerHTML = '<p class="nk-mo" style="font-weight:700;font-size:13.5px;margin:12px 0 4px">Bạn nói</p><div class="cauto" style="margin-top:0">' + esc(r.text) + '</div>' + (!k.dung || C.chu(k.sua) !== C.chu(r.text) ? '<p class="nk-mo" style="font-weight:700;font-size:13.5px;margin:0 0 4px">Nên nói</p><div class="cauto dg" style="margin-top:0">' + esc(k.sua || '') + '</div>' : ''); cb.appendChild(d); S.moiDung = !!k.dung;
          kq(!!k.dung, esc(k.vi || (k.dung ? 'Chỗ cần tập đã đúng.' : 'Chỗ cần tập còn sai.')), 'Kết thúc buổi chữa', xong);
          if (!k.dung && thu < 2) { const l = document.createElement('button'); l.className = 'nk-nut'; l.textContent = 'Nói lại'; l.onclick = () => { cauMoi(); }; NK.$$('.hang', cb).pop().prepend(l); }
        } catch (z) { bo.remove(); if (z.code === 'HET') { NK.bao('Bạn đã dùng hết lượt thử miễn phí của phần này.'); return xong(); } NK.bao(z.message, true); lap(); boQua(); } } }); cb.appendChild(ghi); };
      lap(); boQua();
    }
    async function xong() {
      NK.$$('.buoc i', m).forEach(e => { e.className = 'xg'; });
      const cu = S.chua[h] || {}, moi = { n: (cu.n || 0) + 1, at: Date.now(), dung: !!S.moiDung }; S.chua[h] = moi; x.chua = moi; NK.phao();
      cb.innerHTML = '<div class="xong2"><span data-night="tuhao" data-px="6"></span><h2>Xong buổi chữa thứ ' + moi.n + '</h2><div class="ba3">' + [0, 1, 2].map(k => '<i class="' + (k < x.tien ? 'co' : '') + '">' + (k < x.tien ? NK.IC.ok : '') + '</i>').join('') + '</div><p class="nk-mo" style="font-weight:600">' + (x.cach === 'dung' ? 'Ba ô này đầy khi bạn tự dùng đúng “' + esc(x.b) + '” trong ba bài mới, mỗi bài một câu hỏi khác nhau.' : 'Mỗi ô đầy khi bạn nói thêm khoảng ' + x.chang + ' chữ tiếng Anh mà không mắc lại lỗi này.') + ' Lúc đó bệnh án ghi là đã khỏi.</p><div class="hang" style="width:100%"><button class="nk-nut" data-ve>Về bệnh án</button><a class="nk-nut vang" href="speaking.html">Nói một bài mới</a></div></div>';
      NightPet.mount(cb); NK.$('[data-ve]', cb).onclick = () => m.dong(); ve(); try { NightPlan.markStudy(); } catch (e) {}
      try { await NK.fs.setDoc(NK.ref('errCase', NK.uid), { uid: NK.uid, capNhat: Date.now(), chua: { [h]: moi } }, { merge: true }); } catch (e) { NK.bao('Chưa lưu được buổi chữa, kiểm tra mạng nhé.', true); }
    }
    buoc();
  }

  /* ---------- mở trang ---------- */
  try {
    NK.tinhNang = 'ba'; await NK.mo({ ten: 'Bệnh án lỗi', co: 'benhan' });
    const p = new URLSearchParams(location.search), ai = p.get('uid'); S.uid = ai && ai !== NK.uid ? ai : NK.uid; S.ho = S.uid !== NK.uid; S.ten = p.get('ten') || '';
    const [noi, viet, luu] = await Promise.all([
      NightPlan.lightAttempts(S.uid, ['createdAt', 'edits', 'transcript', 'questionText', 'packageId', 'questionId'], 'attempt'),
      NK.fs.getDocs(NK.fs.query(NK.kho('assignments'), NK.fs.where('studentId', '==', S.uid), NK.fs.where('kind', '==', 'writing'))).then(s => { const a = []; s.forEach(d => a.push(Object.assign({ id: d.id }, d.data()))); return a; }).catch(() => []),
      NK.fs.getDoc(NK.ref('errCase', S.uid)).then(d => d.exists() ? d.data() : {}).catch(() => ({}))]);
    S.chua = luu.chua || {}; S.bai = window.NV_GOM(noi, viet); S.kham = window.NV_KHAM(S.bai, S.chua);
    than.innerHTML = '<div class="tab3" role="tablist"><button role="tab" data-tb="noi">Nói và viết</button><button role="tab" data-tb="doc">Đọc và nghe</button></div><div id="bnNoi"></div><div id="bnDoc" hidden></div>'; khung = NK.$('#bnNoi'); ve();
    const sang = t => { S.tab = t; NK.$$('.tab3 button').forEach(b => { b.classList.toggle('on', b.dataset.tb === t); b.setAttribute('aria-selected', b.dataset.tb === t); }); khung.hidden = t !== 'noi'; NK.$('#bnDoc').hidden = t === 'noi'; if (t === 'doc') window.NV_BAY.mo(NK.$('#bnDoc'), { uid: S.uid, ho: S.ho, luu }); };
    NK.$('.tab3').onclick = e => { const b = e.target.closest('[data-tb]'); if (b) sang(b.dataset.tb); };
    let dau = p.get('tab') === 'doc' ? 'doc' : 'noi'; if (dau === 'noi' && S.bai.length < 3 && !p.get('tab')) { try { const q = await NK.fs.getDocs(NK.fs.query(NK.kho('testAttempts'), NK.fs.where('uid', '==', S.uid), NK.fs.limit(1))); if (!q.empty) dau = 'doc'; } catch (e) {} } sang(dau);
    if (p.get('chua') && !S.ho && S.kham.benh.some(b => b.id === p.get('chua'))) chua(p.get('chua'));
  } catch (e) { console.error(e); than.innerHTML = '<div class="nk-cho"><span data-night="lolang" data-px="5"></span>Chưa mở được bệnh án. Kiểm tra mạng rồi tải lại trang nhé.<button class="nk-nut dam" onclick="location.reload()">Tải lại</button></div>'; NightPet.mount(than); }
})();
