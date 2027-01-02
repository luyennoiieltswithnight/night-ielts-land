/* Night IELTS — nhin-lai.js (24/12/2026): "30 ngày qua bạn lên được gì". Hiện cho người sắp hết gói hoặc vừa hết gói (trang chủ + thông báo trước 3 ngày),
   ai có link cũng xem được bản của mình. Số lấy từ bài đã chấm, không gọi AI. Admin xem học sinh: ?uid=<mã>. */
(async function () {
  'use strict';
  const esc = NK.esc, than = NK.$('#than'), C = window.NV_CHU, DAY = 864e5, REC = 'https://nightruan31-night-pron.hf.space';
  const S = { A: [], hs: {}, thi: [], viet: [], kho: null, tat: false, uid: '', ho: false };
  const f1 = n => Number(n).toFixed(1), tb = L => L.reduce((s, x) => s + x, 0) / Math.max(1, L.length), so = n => Math.round(n).toLocaleString('vi-VN');
  const ngayVN = t => { const p = NK.ngay(t).split('-'); return +p[2] + '/' + +p[1]; };
  const chu = a => (a.fluency && a.fluency.words) || C.dem(a.transcript), giay = a => a.audioMetrics && (a.audioMetrics.speechSec || a.audioMetrics.duration) || chu(a) / 2, diem = a => a.scores && Number(a.scores.overall) || 0;
  const loiCua = a => (a.edits || []).filter(e => e && e.find && e.status !== 'uncertain' && e.type !== 'Máy nghe nhầm' && !e.asrPossible).length;
  const rut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, s.lastIndexOf(' ', n)) + '…' : s; };

  function tinh() {
    const tu = S.tat ? 0 : Date.now() - 30 * DAY, L = S.A.filter(a => a.createdAt >= tu), n = L.length;
    /* so một phần ba đầu với một phần ba cuối (tối thiểu 4, tối đa 15 câu): từng câu lệch nhau cỡ nửa band nên so ít câu quá là thấy lên xuống giả */
    const C = L.filter(a => chu(a) >= 8 && diem(a)), m = C.length, k = m >= 12 ? Math.min(15, Math.floor(m / 3)) : 4, D = C.slice(0, k), E = C.slice(-k), du = m >= 8; let lyDo = '';
    const ngay = new Set(L.map(a => NK.ngay(a.createdAt))); (S.hs.studyDays || []).forEach(d => { if (Date.parse(d + 'T12:00:00+07:00') >= tu) ngay.add(d); }); S.thi.concat(S.viet).forEach(t => { if (t.at >= tu) ngay.add(NK.ngay(t.at)); });
    const len = [];
    if (du) {
      const tc = [['fluency', 'Trôi chảy'], ['lexical', 'Từ vựng'], ['grammar', 'Ngữ pháp'], ['pronunciation', 'Phát âm']];
      tc.forEach(t => { const g = X => tb(X.map(a => Number(a.diemLe && a.diemLe[t[0]] != null ? a.diemLe[t[0]] : a.scores[t[0]])).filter(v => v > 0)), x = g(D), y = g(E); if (x && y) len.push({ t: t[1], x: f1(x), y: f1(y), tang: (y - x) / .5, tot: y - x > .12 }); });
      const lo = X => X.reduce((s, a) => s + loiCua(a), 0) / Math.max(1, X.reduce((s, a) => s + chu(a), 0)) * 100, w = X => tb(X.map(a => a.fluency && a.fluency.wordsPerMinute || 0).filter(Boolean)), dai = X => tb(X.map(chu));
      let x = lo(D), y = lo(E); len.push({ t: 'Lỗi trên 100 từ', x: f1(x), y: f1(y), tang: x ? (x - y) / x * 2.4 : 0, tot: x - y > .4 });
      x = w(D); y = w(E); if (x && y) len.push({ t: 'Tốc độ nói (từ mỗi phút)', x: Math.round(x), y: Math.round(y), tang: (y - x) / x * 3, tot: y - x >= 6 && y < 190 });
      const l0 = x = lo(D), l1 = y = lo(E); x = dai(D); y = dai(E); len.push({ t: 'Độ dài câu trả lời (từ)', x: Math.round(x), y: Math.round(y), tang: (y - x) / x * 2, tot: y - x >= 8 });
      const kho = X => X.filter(a => /_p23_|-p[23]/.test(a.packageId + ' ' + a.questionId)).length / k, mk = X => X.filter(a => /^mock_/.test(a.packageId || '')).length / k;
      lyDo = y < x * .8 ? 'Mấy câu gần đây bạn trả lời ngắn hơn: trung bình ' + Math.round(y) + ' từ, lúc đầu là ' + Math.round(x) + ' từ. Nói dài thêm vài câu là lấy lại được.' : mk(E) - mk(D) > .3 ? 'Gần đây bạn thi thử nhiều hơn. Gặp câu chưa chuẩn bị trước thì điểm thường thấp hơn lúc luyện từng câu.' : kho(E) - kho(D) > .3 ? 'Gần đây bạn chuyển sang nói Part 2 và Part 3 nhiều hơn. Phần này khó hơn Part 1 nên điểm thấp hơn là bình thường.' : l1 - l0 > .6 ? 'Lỗi trên 100 từ tăng từ ' + f1(l0) + ' lên ' + f1(l1) + '. Vào Bệnh án chữa lỗi nặng nhất trước.' : 'Từng câu trả lời hay lệch nhau cỡ nửa band. Chọn câu bị điểm thấp rồi nói lại thêm một lần nhé.';
    }
    len.sort((a, b) => b.tang - a.tang);
    return { L, n, k, m, du, lyDo, tbinh: m ? tb(C.map(diem)) : 0, ngay: ngay.size, phut: L.reduce((s, a) => s + giay(a), 0) / 60, tu: L.reduce((s, a) => s + chu(a), 0), b0: du ? tb(D.map(diem)) : 0, b1: du ? tb(E.map(diem)) : 0, cao: n ? Math.max(...L.map(diem)) : 0, len, moc: tu };
  }
  /* cặp bài để nghe: cùng một câu nói lại và điểm cao hơn; không có thì câu đầu tiên và câu tốt nhất gần đây */
  function cap() {
    const G = {}, co = S.A.filter(a => (a.audioHf || a.audioChunkCount) && diem(a) && chu(a) >= 12); let r = null, best = 0;
    co.forEach(a => { const k = a.packageId + '|' + a.questionId; (G[k] = G[k] || []).push(a); });
    Object.keys(G).forEach(k => { const L = G[k]; for (let i = 1; i < L.length; i++) { const d = diem(L[i]) - diem(L[0]) + Math.min(.4, (L[i].createdAt - L[0].createdAt) / (30 * DAY) * .4); if (diem(L[i]) > diem(L[0]) && d > best) { best = d; r = [L[0], L[i], true]; } } });
    if (r) return r; if (co.length < 2) return null;
    const sau = co.slice(1).filter(a => a.createdAt - co[0].createdAt > 6 * 36e5).sort((a, b) => diem(b) - diem(a) || b.createdAt - a.createdAt)[0]; return sau && diem(sau) >= diem(co[0]) ? [co[0], sau, false] : null;
  }
  function duong(L) {
    if (L.length < 4) return ''; const n = Math.min(10, Math.max(4, Math.ceil(L.length / 2))), P = Array.from({ length: n }, (_, i) => tb(L.slice(Math.floor(i * L.length / n), Math.max(Math.floor(i * L.length / n) + 1, Math.floor((i + 1) * L.length / n))).map(diem)));
    const lo = Math.min(...P) - .3, hi = Math.max(...P) + .3, X = i => 14 + i * (412 / (n - 1)), Y = v => 106 - (v - lo) / (hi - lo) * 88, d = P.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');
    return '<svg class="duongve" viewBox="0 0 440 122" role="img" aria-label="Band Speaking đi từ ' + f1(P[0]) + ' tới ' + f1(P[n - 1]) + '"><defs><linearGradient id="gd" x1="0" x2="1"><stop offset="0" stop-color="#A79BFF"/><stop offset="1" stop-color="#5B5FD0"/></linearGradient></defs><path d="' + d + ' L' + X(n - 1) + ' 118 L14 118Z" fill="#5B5FD0" opacity=".08"/><path d="' + d + '" fill="none" stroke="url(#gd)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + X(n - 1) + '" cy="' + Y(P[n - 1]) + '" r="7" fill="#5B5FD0" stroke="#fff" stroke-width="3"/></svg>';
  }
  function the(a, t, sau) {
    return '<div class="ng' + (sau ? ' sau' : '') + '"><div class="t"><button class="phat" data-phat="' + esc(a.id) + '" aria-label="Nghe bản ghi ' + t.toLowerCase() + '">' + NK.IC.phat + '</button><div><strong>' + t + '</strong>ngày ' + ngayVN(a.createdAt) + '</div><b>' + f1(diem(a)) + '</b></div><div class="ch"><i></i></div><q>“' + esc(rut(a.transcript, 230)) + '”</q></div>';
  }
  function ve() {
    const T = tinh(), me = S.hs, ten = String(me.name || (NK.me && NK.me.name) || '').trim().split(/\s+/).pop() || 'bạn', h = [], tang = T.b1 - T.b0;
    const het = !S.ho && NK.me && NK.me.role === 'pro' ? Math.ceil((Number(NK.me.proUntil) - Date.now()) / DAY) : null;
    if (S.ho) h.push('<div class="nk-vien" style="margin-bottom:12px">Đang xem của ' + esc(me.name || me.email || 'học sinh') + '</div>');
    const dai = S.A.length && Date.now() - S.A[0].createdAt > 34 * DAY;
    h.push('<section class="mot"><img src="' + NK.hinh('kaidan_woman_noboru') + '" alt="">' + (dai ? '<div class="doi"><button data-tat="0" class="' + (S.tat ? '' : 'on') + '">30 ngày qua</button><button data-tat="1" class="' + (S.tat ? 'on' : '') + '">Từ ngày đầu</button></div>' : '') +
      '<h2>' + (T.n === 0 ? '30 ngày qua hơi vắng' : T.du && tang >= .3 ? 'Lên ' + f1(tang) + ' band rồi đó, ' + esc(ten) : T.n < 4 ? 'Mới bắt đầu thôi, ' + esc(ten) : 'Bạn đã học ' + T.ngay + ' ngày, ' + esc(ten)) + '</h2><p>' + (T.n === 0 ? 'Chưa có bài Speaking nào được chấm trong 30 ngày này. Bài cũ và tiến độ vẫn còn nguyên.' : S.tat ? 'Tính từ bài đầu tiên ngày ' + ngayVN(S.A[0].createdAt) + ' tới hôm nay.' : 'Tính từ ngày ' + ngayVN(T.moc) + ' tới hôm nay.') + '</p>' +
      (T.n ? '<div class="dem"><div><b data-so="' + Math.max(1, Math.round(T.phut)) + '">0</b><span>phút nói</span></div><div><b data-so="' + T.tu + '">0</b><span>từ tiếng Anh</span></div><div><b data-so="' + T.n + '">0</b><span>câu trả lời</span></div><div><b data-so="' + T.ngay + '">0</b><span>ngày có học</span></div></div>' : '') + '</section>');
    if (T.du) {
      const tot = T.len.filter(x => x.tot).slice(0, 4), hang = tot.length ? tot : T.len.slice(0, 3);
      h.push('<div class="hai"><div class="o1"><h3>Band Speaking trung bình</h3><p>' + T.k + ' câu đầu so với ' + T.k + ' câu gần nhất, cao nhất ' + f1(T.cao) + '</p><div class="lon"><s>' + f1(T.b0) + '</s><b>' + f1(T.b1) + '</b><i class="' + (tang >= .3 ? '' : 'x') + '">' + (tang >= .3 ? '+' + f1(tang) : tang <= -.3 ? f1(tang).replace('-', '−') : 'gần như không đổi') + '</i></div>' + duong(T.L) + (tang <= -.3 ? '<p>' + esc(T.lyDo) + '</p>' : '') + '</div>' +
        '<div class="o1"><h3>' + (tot.length ? 'Lên rõ nhất' : 'Từng phần') + '</h3><p>' + (tot.length ? (tang >= .3 ? 'Mấy thứ kéo band của bạn lên.' : tang <= -.3 ? 'Band gần đây thấp hơn, nhưng mấy thứ này đã khá lên.' : 'Band chưa đổi rõ, nhưng mấy thứ này đã khá lên.') : 'Chưa có phần nào đổi rõ. Thường là do nói câu mới mà lỗi cũ còn nguyên.') + '</p><ul class="len">' + hang.map(x => '<li>' + x.t + '<span><em>' + x.x + '</em>' + x.y + '</span></li>').join('') + '</ul></div></div>');
    }
    if (!T.du && T.m >= 2) h.push('<div class="hai" style="grid-template-columns:1fr"><div class="o1"><h3>Band Speaking trung bình</h3><p>' + T.m + ' câu trả lời, cao nhất ' + f1(T.cao) + '</p><div class="lon"><b>' + f1(T.tbinh) + '</b></div><p>Nói thêm ' + (8 - T.m) + ' câu nữa là so được lúc đầu với bây giờ.</p></div></div>');
    const c = cap(); S.cap = c;
    if (c) h.push('<div class="nk-h2">Nghe lại chính mình <small>' + (c[2] ? 'cùng một câu hỏi' : 'câu đầu tiên và câu tốt nhất') + '</small></div>' + (c[2] ? '<p class="nk-mo" style="margin:-4px 0 12px;font-weight:600">' + esc(c[0].questionText || '') + '</p>' : '') + '<div class="nghe2">' + the(c[0], c[2] ? 'Lần đầu' : 'Câu đầu tiên', false) + the(c[1], c[2] ? 'Lần sau' : 'Câu tốt nhất', true) + '</div>');
    const khac = []; const vt = S.viet.filter(v => v.at >= T.moc && v.b), th = S.thi.filter(t => t.at >= T.moc && Number(t.band) > 0);
    if (vt.length) khac.push('Writing: ' + vt.length + ' bài được chấm, cao nhất ' + f1(Math.max(...vt.map(v => v.b)))); ['listening', 'reading'].forEach(k => { const L = th.filter(t => t.kind === k); if (L.length) khac.push((k === 'listening' ? 'Listening: ' : 'Reading: ') + L.length + ' đề, cao nhất ' + f1(Math.max(...L.map(t => Number(t.band))))); });
    if (khac.length) h.push('<div class="nho3" style="display:flex;flex-wrap:wrap;gap:9px;margin-top:14px">' + khac.map(x => '<span class="nk-vien" style="font-size:13.5px;padding:9px 14px">' + x + '</span>').join('') + '</div>');
    /* 30 ngày tới */
    const K = window.NV_KHAM(window.NV_GOM(S.A, []), {}).benh[0], moi = (NightPlan.settings() || {}).moi || {}, ad = NK.admin, V = [];
    const thi = me.ielts && me.ielts.date ? Math.ceil((Date.parse(me.ielts.date + 'T00:00:00+07:00') - Date.now()) / DAY) : null;
    if (K && (moi.benhan || ad)) V.push(['benh-an.html?chua=' + encodeURIComponent(K.id), 'bansoukou_2609', 'Chữa lỗi nặng nhất', K.ten + ': ' + K.gan + ' lần trong ' + K.dinh + ' bài gần đây.']);
    if (moi.chuyen || ad) V.push(['chuyen.html', 'kaizoku_takara_2978', S.kho ? 'Phủ nốt ' + (67 - S.kho.phu) + ' đề Part 2' : 'Kể một chuyện thật', S.kho ? 'Kho của bạn đang trả lời được ' + S.kho.phu + ' trên 67 đề.' : 'Một chuyện thường trả lời được cả chục đề Part 2.']);
    if (S.A[0]) V.push(['speaking.html?packageId=' + encodeURIComponent(S.A[0].packageId) + '&q=' + (parseInt(String(S.A[0].questionId).replace(/\D/g, ''), 10) || 0), 'study_english_ondoku_6827', 'Nói lại câu đầu tiên', rut(S.A[0].questionText || 'Câu bạn nói ngày ' + ngayVN(S.A[0].createdAt), 80)]);
    if (V.length && !S.ho) h.push('<div class="nk-h2">30 ngày tới ' + (thi !== null && thi >= 0 ? '<small>còn ' + thi + ' ngày tới ngày thi' + (me.ielts.goal ? ', mục tiêu ' + f1(me.ielts.goal) : '') + '</small>' : '') + '</div><div class="toi">' + V.slice(0, 3).map(v => '<a href="' + esc(v[0]) + '"><img src="' + NK.hinh(v[1]) + '" alt=""><b>' + esc(v[2]) + '</b><span>' + esc(v[3]) + '</span></a>').join('') + '</div>');
    if (het !== null && het <= 14 && het >= -30) {
      const bac = NightPlan.tierOf(NK.me) || (NK.me.tier === 'pro' ? 'pro' : NK.me.tier) || 'astra', tenGoi = { astra: 'Astra', pro: 'Pro', speaking: 'Speaking', writing: 'Writing' }[bac] || 'Astra', mua = bac === 'speaking' || bac === 'writing' ? 'pro' : bac;   // 28/12: gói lẻ ngưng bán, mời lên Pro
      h.push('<div class="nk-h2">Gói của bạn</div><section class="goi"><div><h3>' + (het > 0 ? 'Gói ' + tenGoi + ' còn ' + het + ' ngày, tới hết ' + ngayVN(NK.me.proUntil - 1) : 'Gói ' + tenGoi + ' đã hết ngày ' + ngayVN(NK.me.proUntil - 1)) + '</h3><p>' + (het > 0 ? (NightPlan.renewOff && NightPlan.renewOff() ? 'Gia hạn trước khi hết được giảm ' + NightPlan.renewOff() + '%, ngày mới cộng nối tiếp. ' : 'Gia hạn bây giờ thì ngày mới cộng nối tiếp, không mất ngày nào. ') : '') + 'Hết gói thì bài, điểm và tiến độ vẫn còn nguyên, chỉ là mỗi ngày còn 2 lượt chấm Speaking.</p></div><button class="nk-nut dam" data-giahan="' + mua + '">' + (mua === bac ? 'Gia hạn từ ' : 'Lên Pro từ ') + NightPlan.money(NightPlan.renewOff && NightPlan.renewOff() ? NightPlan.renewPrice(mua, 1) : NightPlan.planPrice(mua, 1)) + '</button></section>');
    }
    h.push('<div class="cuoi">' + (T.n ? '<button class="nk-nut" data-anh>Lưu ảnh để khoe</button>' : '') + '<a class="nk-nut dam" href="speaking.html">Nói một câu hôm nay</a></div>');
    than.innerHTML = h.join('');
    NK.$$('[data-so]').forEach(b => { const n = +b.dataset.so, t0 = performance.now(); if (matchMedia('(prefers-reduced-motion:reduce)').matches) { b.textContent = so(n); return; } (function r(t) { const p = Math.min(1, Math.max(0, (t - t0) / 1100)); b.textContent = so(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(r); })(t0); });
    S.T = T;
  }

  /* ---------- nghe bản ghi ---------- */
  const kho = {}; let dang = null;
  async function taiGhi(a) {
    if (kho[a.id]) return kho[a.id];
    let b64 = '';
    if (a.audioHf) { const r = await fetch(REC + '/rec/get?key=' + encodeURIComponent(a.audioHf), { headers: { Authorization: 'Bearer ' + await NK.auth.currentUser.getIdToken() } }), d = await r.json(); if (d.url) return (kho[a.id] = URL.createObjectURL(await (await fetch(d.url)).blob())); b64 = d.b64 || ''; }
    else { const L = await Promise.all(Array.from({ length: a.audioChunkCount }, (_, i) => NK.fs.getDoc(NK.ref('speakingAttempts', a.id + '_a' + i)))); b64 = L.map(d => d.exists() ? d.data().data : '').join(''); }
    if (!b64) throw new Error('trống'); const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return (kho[a.id] = URL.createObjectURL(new Blob([u], { type: a.audioMime || 'audio/webm' })));
  }
  async function phat(nut) {
    const a = (S.cap || []).find(x => x && x.id === nut.dataset.phat); if (!a) return;
    if (dang && dang.nut === nut && !dang.au.paused) { dang.au.pause(); return; } if (dang) { dang.au.pause(); }
    nut.disabled = true;
    try {
      const url = await taiGhi(a), au = dang && dang.nut === nut ? dang.au : new Audio(url), th = nut.closest('.ng').querySelector('.ch i'), dai = a.audioMetrics && a.audioMetrics.duration || 0; dang = { nut, au };
      au.onplay = () => { nut.innerHTML = NK.IC.ngung; }; au.onpause = au.onended = () => { nut.innerHTML = NK.IC.phat; }; au.ontimeupdate = () => { const d = isFinite(au.duration) && au.duration > 0 ? au.duration : dai; if (d) th.style.width = Math.min(100, au.currentTime / d * 100) + '%'; };
      nut.disabled = false; await au.play();
    } catch (e) { nut.disabled = false; NK.bao('Chưa tải được bản ghi này. Bạn thử lại sau nhé.', true); }
  }

  /* ---------- ảnh khoe ---------- */
  async function anh() {
    const T = S.T, W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; await document.fonts.ready;
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2A2357'); g.addColorStop(.62, '#40308A'); g.addColorStop(1, '#8A4A35'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const chuV = (t, px, py, co, mau, w, max) => { x.font = (w || 800) + ' ' + co + 'px "Plus Jakarta Sans",system-ui,sans-serif'; x.fillStyle = mau; if (max) while (x.measureText(t).width > max && co > 20) { co -= 2; x.font = (w || 800) + ' ' + co + 'px "Plus Jakarta Sans",system-ui,sans-serif'; } x.fillText(t, px, py); return x.measureText(t).width; };
    chuV('Night IELTS', 80, 130, 40, '#FFD36B'); chuV(S.tat ? 'Từ ngày đầu của tôi' : '30 ngày của tôi', 80, 240, 84, '#fff', 800, 920);
    let y = 430; if (T.cao && !(T.du && T.b1 - T.b0 >= .3)) { chuV('Band Speaking cao nhất', 80, y, 38, '#C9C3EE', 700); chuV(f1(T.cao), 80, y + 160, 200, '#fff'); y += 300; } else if (T.du) { chuV('Band Speaking', 80, y, 38, '#C9C3EE', 700); const w = chuV(f1(T.b0), 80, y + 150, 120, '#A79BFF'); chuV('→', 80 + w + 36, y + 142, 90, '#FFD36B', 700); chuV(f1(T.b1), 80 + w + 170, y + 160, 200, '#fff'); y += 300; }
    [[Math.max(1, Math.round(T.phut)), 'phút nói'], [T.tu, 'từ tiếng Anh'], [T.ngay, 'ngày có học']].forEach((o, i) => { const px = 80 + (i % 2) * 460, py = y + Math.floor(i / 2) * 190; chuV(so(o[0]), px, py + 60, 92, '#fff'); chuV(o[1], px, py + 108, 34, '#C9C3EE', 700); });
    const nai = NightPet.face('tuhao', 12); x.imageSmoothingEnabled = false; const nh = 330, nw = nai.width * nh / nai.height; x.drawImage(nai, W - nw - 60, H - nh - 60, nw, nh); chuV('nightielts.id.vn', 80, H - 80, 38, '#FFD36B', 700);
    const bl = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([bl], 'night-ielts-30-ngay.png', { type: 'image/png' });
    if (/Android|iP(hone|ad)/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return c;
  }
  than.addEventListener('click', e => {
    const t = e.target.closest('[data-tat]'); if (t) { S.tat = t.dataset.tat === '1'; ve(); return; }
    const p = e.target.closest('[data-phat]'); if (p) return phat(p);
    const g = e.target.closest('[data-giahan]'); if (g) return NightPlan.openUpgrade('', g.dataset.giahan, true);
    if (e.target.closest('[data-anh]')) anh().catch(() => NK.bao('Chưa tạo được ảnh, bạn thử lại nhé.', true));
  });

  try {
    await NK.mo({ ten: '30 ngày qua', co: 'nhinlai' });
    const p = new URLSearchParams(location.search), ai = p.get('uid'); S.uid = ai && ai !== NK.uid ? ai : NK.uid; S.ho = S.uid !== NK.uid;
    const lay = (k, w) => NK.fs.getDocs(NK.fs.query.apply(null, [NK.kho(k)].concat(w))).then(s => { const a = []; s.forEach(d => a.push(Object.assign({ id: d.id }, d.data()))); return a; }).catch(() => []), W = NK.fs.where;
    const [A, hs, thi, viet, st] = await Promise.all([NightPlan.lightAttempts(S.uid, ['createdAt', 'scores', 'diemLe', 'edits', 'transcript', 'questionText', 'packageId', 'questionId', 'audioMetrics', 'fluency.words', 'fluency.wordsPerMinute', 'audioHf', 'audioChunkCount', 'audioMime'], 'attempt'),
      NK.fs.getDoc(NK.ref('users', S.uid)).then(d => d.exists() ? d.data() : {}).catch(() => ({})), lay('testAttempts', [W('uid', '==', S.uid)]), lay('assignments', [W('studentId', '==', S.uid), W('kind', '==', 'writing')]), S.ho ? [] : lay('stories', [W('uid', '==', S.uid)])]);
    S.A = A.filter(a => a.createdAt && diem(a)).sort((a, b) => a.createdAt - b.createdAt); S.hs = hs; S.thi = thi; S.viet = viet.filter(v => v.ai && v.ai.overall).map(v => ({ at: Number(v.submittedAt) || Number(v.ai.gradedAt) || 0, b: Number(v.ai.overall) }));
    const st2 = st.filter(s => s.kieu !== 'y'); if (st2.length) { const o = {}; st2.forEach(s => Object.keys(s.maps || {}).forEach(b => (s.maps[b] || []).forEach(m => (o[b] = o[b] || new Set()).add(m.i)))); S.kho = { phu: Math.max(0, ...Object.values(o).map(x => x.size)), n: st2.length }; }
    ve(); window.__NL = { anh, S };
  } catch (e) { console.error(e); than.innerHTML = '<div class="nk-cho"><span data-night="lolang" data-px="5"></span>Chưa mở được trang này. Kiểm tra mạng rồi tải lại nhé.<button class="nk-nut dam" onclick="location.reload()">Tải lại</button></div>'; NightPet.mount(than); }
})();
