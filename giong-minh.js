/* Night IELTS — giong-minh.js (24/12/2026): Nghe chính mình. Học viên đọc một câu đồng ý có 4 từ ngẫu nhiên, máy giữ giọng ở DeepInfra (chatterbox),
   rồi đọc câu đã sửa của chính bạn ấy bằng giọng đó, chạy chữ theo tiếng, bấm một chữ để nghe từ chữ đó, nói theo để so.
   Phiếu giọng (ký tên, chỉ đúng tài khoản này dùng được) nằm ở myVoice/<uid>. Máy chủ: apps-script/ai-proxy, các bước gmcau, gmtao, gmdoc, gmxoa. */
(async function () {
  'use strict';
  const esc = NK.esc, than = NK.$('#than'), S = { giong: null, bai: [], nguon: 'bai', chon: null, cap: 'sua', mau: false };
  const REC = 'https://nightruan31-night-pron.hf.space', chu = s => String(s || '').toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']+/g, '');
  const LOI = { GIONG_HET: 'Giọng của bạn không còn trên máy đọc. Bạn ghi lại giọng nhé.', HET_THU: '' };
  const nangCap = t => NightPlan.openUpgrade(t || (NK.goi() === 'free' ? 'Bạn đã nghe thử xong.' : 'Bạn đã nghe hết 10 câu thử của gói đang dùng.') + ' Lên <b>Astra</b> để ngày nào cũng nghe câu đã sửa bằng giọng của mình.', 'astra');
  function bao(e) { const m = e && (e.j && e.j.error || e.message) || ''; if (e && e.code === 'HET' || m === 'HET_THU') return nangCap(); NK.bao(LOI[m] || (/^[A-Z_]+$/.test(m) ? 'Chưa làm được, bạn thử lại sau 1 phút nhé.' : m) + (NK.admin && e.j && e.j.detail ? ' (' + String(e.j.detail).slice(0, 120) + ')' : ''), true); }

  /* ---------- trang ---------- */
  function ve() {
    const h = [];
    if (!S.giong || S.gt) h.push('<section class="dau3"><div><h2>Nghe chính bạn nói câu tiếng Anh đúng</h2><p>Bạn nói một câu còn sai. Web sửa lại, rồi nói câu đã sửa bằng giọng của bạn để bạn nghe và nói theo.</p>' + (S.giong ? '<button class="nk-nut dam" data-k="hetgt">Chọn câu để nghe</button>' : '<button class="nk-nut dam" data-k="ghi">' + NK.IC.mic + 'Bắt đầu, đọc mẫu 20 giây</button>') + '</div><img src="' + NK.hinh('music_recording_singer_woman_5761') + '" alt=""></section>' +
      '<div class="vd3"><div><small>' + NK.IC.mic + 'Bạn nói</small><p>Yesterday I <s>go</s> to the beach with my <s>friend</s>. It <s>very fun</s>.</p></div><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span><div class="sau"><small>' + NK.IC.loa + 'Web nói lại bằng giọng của bạn</small><p>Yesterday I <b>went</b> to the beach with my <b>friends</b>. It <b>was so much fun</b>.</p></div></div>' +
      '<div class="nk-h2">Làm thế nào</div><div class="buoc3">' + [['music_recording_singer_woman_5761', '1. Cho web nghe giọng bạn', 'Đọc to một đoạn tiếng Anh có sẵn, khoảng 20 giây. Chỉ làm một lần.'], ['teacher_tensaku_woman', '2. Chọn câu muốn nghe', 'Câu Speaking bạn đã nói trên web, hoặc nói tiếng Việt để web đổi sang tiếng Anh.'], ['music_norinori_woman_7646', '3. Nghe rồi nói theo', 'Câu đúng phát ra bằng giọng của bạn, chữ chạy theo từng từ.']].map(x => '<div><img src="' + NK.hinh(x[0]) + '" alt=""><b>' + x[1] + '</b><p>' + x[2] + '</p></div>').join('') + '</div>' +
      '<div class="hop">' + NK.IC.ok + '<div>Giọng của bạn chỉ dùng để đọc câu của bạn, và chỉ mình bạn nghe được. Bạn xoá lúc nào cũng được.</div></div>');
    else {
      h.push('<div class="nk-h2" style="margin-top:4px">Bạn muốn nghe câu nào bằng giọng của mình?</div><div class="nguon" style="margin-top:0">' + [['bai', 'Câu tôi đã nói'], ['viet', 'Nói tiếng Việt'], ['go', 'Gõ câu tiếng Anh']].map(x => '<button data-ng="' + x[0] + '" class="' + (S.nguon === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div><div id="ng"></div><div id="san"></div><div class="chan">Giọng ghi ngày ' + NK.ngay(S.giong.at).split('-').reverse().join('/') + (NK.goi() === 'du' ? '' : '<span>' + (NK.goi() === 'free' ? 'Tài khoản miễn phí nghe thử 2 câu.' : 'Gói của bạn nghe thử 10 câu.') + ' Astra nghe 25 câu mỗi ngày.</span>') + '<button class="nk-nut nho" data-k="gt">Xem cách dùng</button><button class="nk-nut nho" data-k="ghi">Ghi lại giọng</button><button class="nk-nut nho" data-k="xoa">' + NK.IC.xoa + 'Xoá giọng của tôi</button></div>');
    }
    than.innerHTML = h.join(''); NightPet.mount(than); if (S.giong && !S.gt) nguon();
  }
  function nguon() {
    const o = NK.$('#ng'); if (!o) return;
    if (S.nguon === 'bai') o.innerHTML = S.bai.length ? '<p class="chi3">Đây là những câu Speaking bạn đã nói. Bấm một câu, web đọc bản đã sửa bằng giọng của bạn.</p><div class="dsc">' + S.bai.slice(0, 9).map((a, i) => '<button data-bai="' + i + '"><b>' + Number(a.scores.overall).toFixed(1) + '</b><span>' + esc(String(a.questionText || 'Câu Speaking').slice(0, 90)) + '<small>ngày ' + NK.ngay(a.createdAt).split('-').reverse().slice(0, 2).join('/') + '</small></span></button>').join('') + '</div>' : '<div class="nk-cho" style="padding:30px">Bạn chưa có câu Speaking nào được chấm.<a class="nk-nut dam" href="speaking.html">Nói một câu</a></div>';
    if (S.nguon === 'viet') noiViet(o);
    if (S.nguon === 'go') { o.innerHTML = '<div class="khung3"><label for="gmGo" style="font-weight:800;font-size:16px">Gõ câu tiếng Anh, web đọc câu đó bằng giọng của bạn</label><textarea class="nk-o" id="gmGo" maxlength="700" style="margin-top:8px;min-height:96px" placeholder="I grew up in a small town by the sea."></textarea><button class="nk-nut dam" data-k="docgo" style="margin-top:10px">' + NK.IC.phat + 'Đọc bằng giọng tôi</button></div>'; }
  }
  /* 26/12: nói tiếng Việt → cho xem máy nghe ra chữ gì, sửa được, rồi mới đổi sang tiếng Anh và đọc (đọc mới tính lượt) */
  const DICH = 'Đồng thời trả "en": đổi "vi" sang tiếng Anh nói tự nhiên, dễ đọc, trình độ B1: câu ngắn, từ thông dụng, giữ đúng ý và đúng người đang nói, hiểu đúng từ địa phương (mô là đâu, răng là sao, rứa là vậy, chi là gì), không thêm chi tiết. Tối đa 90 chữ.';
  function noiViet(o) {
    o.innerHTML = '<div class="khung3"><b style="font-size:17px">Nói tiếng Việt, nghe mình nói tiếng Anh</b><p class="nk-mo" style="margin:4px 0 0;font-weight:600">Nói ý của bạn khoảng 30 giây, giọng miền nào cũng được. Web cho bạn xem lại chữ, sửa chỗ nghe nhầm, rồi mới đọc bằng tiếng Anh.</p></div>';
    NK.$('.khung3', o).appendChild(NK.ghi({ toida: 45, toithieu: 3, nhac: 'Bấm rồi nói tiếng Việt', dang: NK.nongViet, xong: async b => {
      cho(o, 'Đang nghe lại lời bạn nói'); try { const r = await NK.ngheViet(b, { dich: DICH }); if (r.text.length < 8) throw new Error('Nghe chưa rõ, bạn nói lại nhé.'); if (S.nguon === 'viet' && document.contains(o)) xemViet(o, r); } catch (e) { if (S.nguon === 'viet') noiViet(o); bao(e); } } }));
  }
  function xemViet(o, r) {
    let vi = r.text, en = r.en;
    o.innerHTML = '<div class="khung3 xv"><label for="gmVi">Web nghe bạn nói thế này. Sai chữ nào bạn sửa chữ đó.</label><textarea class="nk-o" id="gmVi" maxlength="900">' + esc(vi) + '</textarea>' + (r.nghi.length ? '<p class="xv-nghi">Web chưa chắc chỗ: ' + r.nghi.map(x => '<b>' + esc(x) + '</b>').join(', ') + '</p>' : '') + '<div class="xv-en"><small>Tiếng Anh</small><p id="gmEn"></p></div><div class="xv-nut"><button class="nk-nut dam" id="gmDi"></button><button class="nk-nut" id="gmLai">' + NK.IC.mic + 'Nói lại</button></div></div>';
    const ta = NK.$('#gmVi', o), p = NK.$('#gmEn', o), di = NK.$('#gmDi', o), sach = t => t.replace(/\s+/g, ' ').trim(), khac = () => sach(ta.value) !== sach(vi) || !en;
    const to = () => { ta.style.height = 'auto'; ta.style.height = Math.min(320, ta.scrollHeight + 4) + 'px'; const k = khac(); p.textContent = en; p.classList.toggle('cu', k && !!en); di.innerHTML = k ? 'Đổi sang tiếng Anh' : NK.IC.phat + 'Nghe bằng giọng của tôi'; };
    ta.oninput = to; to(); NK.$('#gmLai', o).onclick = () => { dung(); NK.$('#san').innerHTML = ''; noiViet(o); };
    di.onclick = async () => {
      const t = sach(ta.value); if (t.length < 4) return NK.bao('Bạn viết lại câu mình muốn nói nhé.');
      if (!khac()) return mo({ de: 'Bạn nói: ' + t, sua: en });
      di.disabled = ta.disabled = true; di.innerHTML = '<span class="nk-xoay" style="width:18px;height:18px;border-width:3px"></span>Đang đổi';
      try { const k = await NK.chat('Bạn nhận lời nói tiếng Việt của học viên trong khoá "vi". ' + DICH + ' Trả về đúng 1 JSON {"en":"..."}', JSON.stringify({ vi: t }), { toida: 400 }); if (!k.en) throw new Error('Chưa đổi được, bạn thử lại nhé.'); vi = t; en = String(k.en).trim(); const x = NK.$('.xv-nghi', o); if (x) x.remove(); } catch (e) { bao(e); }
      di.disabled = ta.disabled = false; to();
    };
  }
  const cho = (o, t) => { o.innerHTML = '<div class="nk-cho" style="padding:34px"><div class="nk-xoay"></div>' + t + '</div>'; };
  than.addEventListener('click', e => {
    const n = e.target.closest('[data-ng]'); if (n) { S.nguon = n.dataset.ng; NK.$$('[data-ng]').forEach(b => b.classList.toggle('on', b === n)); return nguon(); }
    const b = e.target.closest('[data-bai]'); if (b) { const a = S.bai[+b.dataset.bai]; return mo({ de: a.questionText, goc: a.transcript, sua: a.corrected || a.refinedAnswer, nang: a.refinedAnswer, a }); }
    const k = e.target.closest('[data-k]'); if (!k) return;
    if (k.dataset.k === 'gt' || k.dataset.k === 'hetgt') { dung(); S.gt = k.dataset.k === 'gt'; ve(); scrollTo(0, 0); return; }
    if (k.dataset.k === 'ghi') ghiGiong(); if (k.dataset.k === 'xoa') xoa(); if (k.dataset.k === 'docgo') { const t = NK.$('#gmGo').value.trim(); if (t.length < 4) return NK.bao('Bạn gõ một câu tiếng Anh nhé.'); mo({ de: '', sua: t }); }
  });

  /* ---------- ghi giọng ---------- */
  async function ghiGiong() {
    const m = NK.bang('<div id="gg"><div class="nk-cho"><div class="nk-xoay"></div>Đang lấy câu đọc</div></div>', { rong: true, dong: () => { g && g.huy && g.huy(); } }), o = NK.$('#gg', m); let g = null, P = null;
    const lay = async bao0 => {
      try { P = await NK.may({ kind: 'gmcau' }, 40); } catch (e) { m.dong(); return bao(e); }
      let c = esc(P.cau); P.tu.forEach(t => { c = c.replace(new RegExp('\\b' + t + '\\b'), '<mark>' + t + '</mark>'); });
      o.innerHTML = '<h2>Đọc to đoạn này để web nhớ giọng bạn</h2>' + (bao0 ? '<div class="nk-vien" style="background:#FDEBED;color:#8E2A36;font-size:13.5px;padding:9px 14px;line-height:1.45">' + esc(bao0) + '</div>' : '<p class="nk-mo" style="font-weight:600;margin:0">Ngồi chỗ yên, đọc như đang nói chuyện. Đoạn này cũng là lời bạn đồng ý cho web dùng giọng.</p>') + '<div class="docto">' + c + '</div>';
      g = NK.ghi({ toida: 45, toithieu: 9, tho: true, nhac: 'Bấm rồi đọc hết đoạn', xong: gui }); o.appendChild(g);
      const v = document.createElement('p'); v.className = 'nk-mo'; v.style.cssText = 'font-size:13px;font-weight:600;text-align:center;margin:6px 0 0'; v.textContent = 'Nghĩa: tôi đồng ý cho Night IELTS dùng giọng của tôi để đọc câu đã sửa của tôi, chỉ mình tôi nghe, tôi xoá được bất cứ lúc nào.'; o.appendChild(v);
    };
    async function gui(b) {
      g = null; cho(o, 'Web đang học giọng của bạn, khoảng 10 giây');
      try {
        const w = await NK.wav(b, 24000); if (w.giay < 8) return lay('Bản ghi hơi ngắn. Bạn đọc hết đoạn nhé.'); if (w.to < .03) return lay('Tiếng nhỏ quá. Bạn nói gần micro hơn nhé.');
        const r = await NK.may({ kind: 'gmtao', phieu: P.phieu, giong: S.giong && S.giong.giong || '', file: { name: 'giong.wav', type: 'audio/wav', b64: await NK.b64(w.blob) } }, 90);
        S.giong = { giong: r.giong, at: Date.now(), dongY: P.cau, uid: NK.uid }; try { await NK.fs.setDoc(NK.ref('myVoice', NK.uid), S.giong); } catch (e) { NK.bao('Giọng đã tạo nhưng chưa lưu được, đóng trang là mất.', true); }
        S.gt = false; NK.phao(); m.dong(); ve(); if (S.bai[0]) mo({ de: S.bai[0].questionText, goc: S.bai[0].transcript, sua: S.bai[0].corrected || S.bai[0].refinedAnswer, nang: S.bai[0].refinedAnswer, a: S.bai[0] }); else { S.nguon = 'viet'; ve(); }
      } catch (e) { if (e.j && e.j.error === 'NGHE_KHAC') return lay('Máy nghe được: “' + String(e.j.nghe || '').slice(0, 120) + '”. Chưa đúng đoạn trên màn hình, bạn đọc lại chậm hơn nhé.'); m.dong(); bao(e); }
    }
    lay();
  }
  async function xoa() {
    if (!await NK.hoi('Xoá hẳn giọng của bạn? Muốn nghe lại thì phải ghi giọng mới.', 'Xoá giọng', 'Giữ lại')) return;
    try { await NK.may({ kind: 'gmxoa', giong: S.giong.giong }, 40); await NK.fs.deleteDoc(NK.ref('myVoice', NK.uid)); S.giong = null; ve(); NK.bao('Đã xoá giọng của bạn.'); } catch (e) { if (e.j && e.j.error === 'GIONG_HET') { await NK.fs.deleteDoc(NK.ref('myVoice', NK.uid)).catch(() => {}); S.giong = null; ve(); return NK.bao('Đã xoá giọng của bạn.'); } bao(e); }
  }

  /* ---------- đọc + chạy chữ ---------- */
  function chia(t) {   // đoạn tối đa khoảng 240 ký tự, cắt ở cuối câu; máy đọc câu ngắn giữ giọng tốt hơn
    t = String(t || '').replace(/<[^>]+>/g, ' ').replace(/[*_#]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 1500); const C = t.match(/[^.!?]+[.!?]*\s*/g) || [t], R = []; let g = '';
    C.forEach(c => { if ((g + c).length > 240 && g) { R.push(g.trim()); g = ''; } while (c.length > 260) { const k = c.lastIndexOf(' ', 240); R.push(c.slice(0, k).trim()); c = c.slice(k + 1); } g += c; }); if (g.trim()) R.push(g.trim()); return R;
  }
  let phien = 0;
  function mo(x) {
    if (!x.sua) return NK.bao('Câu này chưa có bản sửa.'); S.chon = x; S.cap = 'sua'; dung();
    const o = NK.$('#san'); o.innerHTML = '<section class="san">' + (x.de ? '<p class="de">' + esc(x.de) + '</p>' : '') + (x.goc ? '<p class="goc3"><b>Bạn đã nói:</b> “' + esc(x.goc.length > 170 ? x.goc.slice(0, x.goc.lastIndexOf(' ', 170)) + '…' : x.goc) + '”</p>' : '') + '<p class="nhan3">' + NK.IC.loa + (x.goc ? 'Câu đã sửa, đọc bằng giọng của bạn' : 'Đọc bằng giọng của bạn') + '</p>' + (x.nang && x.nang !== x.sua ? '<div class="nguon" style="margin:0 0 12px"><button data-cap="sua" class="on" style="background:rgba(255,255,255,.14);color:#fff">Chỉ sửa lỗi</button><button data-cap="nang" style="background:rgba(255,255,255,.14);color:#fff">Viết lại cho band cao hơn</button></div>' : '') + '<div class="loi3" id="loi"></div><div class="dk" id="dk"></div><div id="theo"></div></section>'; o.scrollIntoView({ behavior: 'smooth', block: 'start' });
    NK.$$('[data-cap]', o).forEach(b => { const to = () => NK.$$('[data-cap]', o).forEach(z => { const k = z.dataset.cap === S.cap; z.style.background = k ? '#fff' : 'rgba(255,255,255,.14)'; z.style.color = k ? '#24242A' : '#fff'; }); to(); b.onclick = () => { S.cap = b.dataset.cap; to(); nap(); }; }); nap();
  }
  let au = null, D = [], hien = 0, raf = 0, toc = 1; const DADOC = {};   // đoạn đã đọc trong lần mở trang này
  const dung = () => { phien++; cancelAnimationFrame(raf); if (au) { au.pause(); au = null; } };
  async function nap() {
    dung(); S.luot = Math.random().toString(36).slice(2, 12); const p = phien, x = S.chon, L = chia(S.cap === 'nang' ? x.nang : x.sua); hien = 0; D = L.map(t => ({ t, tu: t.split(' ') }));
    NK.$('#loi').innerHTML = D.map((d, i) => '<span class="c cho" data-c="' + i + '">' + d.tu.map((w, j) => '<i data-w="' + i + ',' + j + '">' + esc(w) + '</i>').join(' ') + '</span> ').join(''); NK.$('#theo').innerHTML = ''; dk('cho');
    try {
      await tai(0, p); if (p !== phien) return; dk('phat'); phat(0, 0); (async () => { for (let i = 1; i < D.length; i++) { if (p !== phien) return; try { await tai(i, p); } catch (e) { if (p === phien) { D.length = i; bao(e); } return; } } })();
    } catch (e) { if (p !== phien) return; NK.$('#san').innerHTML = ''; if (e.j && e.j.error === 'GIONG_HET') { S.giong = null; NK.fs.deleteDoc(NK.ref('myVoice', NK.uid)).catch(() => {}); ve(); } bao(e); }
  }
  async function tai(i, p) {
    const d = D[i], cu = DADOC[S.giong.at + d.t], r = cu ? null : await NK.may({ kind: 'gmdoc', giong: S.giong.giong, text: d.t, luot: S.luot }, 90); if (p !== phien) return;
    const bl = cu || (DADOC[S.giong.at + d.t] = new Blob([Uint8Array.from(atob(r.audio), c => c.charCodeAt(0))], { type: 'audio/mpeg' })); d.url = URL.createObjectURL(bl);
    d.dai = await new Promise(k => { const a = new Audio(d.url); a.onloadedmetadata = () => k(a.duration); a.onerror = () => k(d.t.length / 15); setTimeout(() => k(d.t.length / 15), 4000); }); uoc(d);
    const s = NK.$('[data-c="' + i + '"]'); s && s.classList.remove('cho');
    NK.nghe(bl, 'en', { tu: 1 }).then(k => khop(d, k.words)).catch(() => {});   // có mốc từng chữ thì chạy chữ khớp hẳn, chưa có thì chạy theo ước lượng
  }
  function uoc(d) { const T = d.tu.reduce((s, w) => s + w.length + 2, 0); let c = 0; d.m = d.tu.map(w => { const a = c / T * d.dai; c += w.length + 2; return [a, c / T * d.dai]; }); }
  function khop(d, W) {
    if (!W || W.length < d.tu.length * .5) return; const A = d.tu.map(chu), B = W.map(w => chu(w.w)), m = Array(A.length).fill(null); let j = 0;
    A.forEach((a, i) => { for (let k = j; k < Math.min(B.length, j + 5); k++) if (a && B[k] === a) { m[i] = [W[k].s, W[k].e]; j = k + 1; break; } });
    for (let i = 0; i < m.length; i++) if (!m[i]) { let a = i - 1, z = i + 1; while (z < m.length && !m[z]) z++; const s = a >= 0 ? m[a][1] : 0, e = z < m.length ? m[z][0] : d.dai, n = z - i; for (let k = i; k < z; k++) m[k] = [s + (e - s) * (k - i) / n, s + (e - s) * (k - i + 1) / n]; i = z - 1; }
    d.m = m;
  }
  async function phat(i, tu) {
    const p = phien; cancelAnimationFrame(raf); if (au) au.pause(); if (i >= D.length) { dk('xong'); return; } hien = i; const d = D[i]; for (let z = 0; !d.url && z < 300; z++) { dk('cho'); await NK.cho(200); if (p !== phien || !D[i]) return; } if (!d.url) return dk('xong');
    au = new Audio(d.url); au.playbackRate = toc; const a = au; a.onended = () => { if (a === au) phat(i + 1, 0); }; NK.$$('[data-c]').forEach(s => s.classList.toggle('on', +s.dataset.c === i));
    try { if (tu) a.currentTime = d.m[tu][0]; await a.play(); dk('phat'); } catch (e) { return dk('nghi'); }
    const I = NK.$$('#loi i'); let truoc = -1; const goc = D.slice(0, i).reduce((s, x) => s + x.tu.length, 0);
    (function chay() { if (a !== au) return; const t = a.currentTime; let w = 0; while (w < d.m.length - 1 && d.m[w + 1][0] <= t) w++; if (w !== truoc) { truoc = w; I.forEach((e, k) => { e.className = k < goc + w ? 'qua' : k === goc + w ? 'dang' : e.classList.contains('sot') ? 'sot' : ''; }); } raf = requestAnimationFrame(chay); })();
  }
  function dk(tt) {
    const o = NK.$('#dk'); if (!o || o.dataset.tt === tt + toc) return; o.dataset.tt = tt + toc;
    o.innerHTML = tt === 'cho' ? '<span class="nk-xoay" style="border-color:rgba(255,255,255,.2);border-top-color:#FFD36B"></span><span style="font-weight:700;color:#BDB8E4">Đang chuẩn bị giọng của bạn, khoảng 7 giây</span>' : '<button class="nk-nut vang" data-d="' + (tt === 'phat' ? 'nghi' : 'lai') + '">' + (tt === 'phat' ? NK.IC.ngung + 'Dừng' : NK.IC.phat + (tt === 'nghi' ? 'Nghe tiếp' : 'Nghe lại')) + '</button><button class="nk-nut" data-d="toc">' + (toc === 1 ? 'Chậm lại' : 'Tốc độ thường') + '</button><button class="nk-nut" data-d="theo">' + NK.IC.mic + 'Nói theo</button>' + (S.chon.a && (S.chon.a.audioHf) ? '<button class="nk-nut" data-d="goc">' + NK.IC.loa + 'Nghe câu gốc tôi nói</button>' : '');
  }
  than.addEventListener('click', async e => {
    const w = e.target.closest('#loi [data-w]'); if (w) { const [i, j] = w.dataset.w.split(',').map(Number); if (D[i] && D[i].url) phat(i, j); return; }
    const b = e.target.closest('[data-d]'); if (!b) return; const v = b.dataset.d;
    if (v === 'nghi') { if (au) au.pause(); dk('nghi'); }
    if (v === 'lai') { if (au && au.paused && !au.ended && au.currentTime > 0 && NK.$('#dk').dataset.tt.indexOf('nghi') === 0) { au.play(); dk('phat'); } else phat(0, 0); }
    if (v === 'toc') { toc = toc === 1 ? .8 : 1; if (au) au.playbackRate = toc; dk(NK.$('#dk').dataset.tt.replace(/[\d.]+$/, '')); }
    if (v === 'goc') { b.disabled = true; try { if (au) au.pause(); const r = await fetch(REC + '/rec/get?key=' + encodeURIComponent(S.chon.a.audioHf), { headers: { Authorization: 'Bearer ' + await NK.auth.currentUser.getIdToken() } }).then(r => r.json()), u = r.url ? r.url : 'data:audio/webm;base64,' + r.b64; au = new Audio(u); const a = au; a.onended = () => dk('xong'); await a.play(); } catch (z) { NK.bao('Chưa tải được bản ghi cũ.', true); } b.disabled = false; }
    if (v === 'theo') theo();
  });
  function theo() {
    if (au) au.pause(); dk('nghi'); const o = NK.$('#theo'); o.innerHTML = ''; const g = NK.ghi({ toida: 90, toithieu: 2, nhac: 'Bấm rồi đọc theo cả đoạn', xong: async b => {
      cho(o, 'Đang so với bản mẫu'); try { const r = await NK.nghe(b, 'en'), B = r.text.split(/\s+/).map(chu).filter(Boolean), I = NK.$$('#loi i'); let j = 0, dung0 = 0; I.forEach(x => { const a = chu(x.textContent); if (!a) return; let co = false; for (let k = j; k < Math.min(B.length, j + 6); k++) if (B[k] === a) { co = true; j = k + 1; break; } x.className = co ? 'qua' : 'sot'; if (co) dung0++; });
        const n = I.filter(x => chu(x.textContent)).length, pt = Math.round(dung0 / n * 100); o.innerHTML = '<div class="kq3">Máy nghe rõ ' + dung0 + ' trên ' + n + ' chữ. ' + (pt >= 90 ? 'Đọc rõ lắm.' : 'Chữ gạch chân là chỗ máy nghe chưa ra, bấm vào chữ đó để nghe lại rồi đọc lần nữa.') + '</div>'; if (pt >= 90) NK.phao(60); try { NightPlan.markStudy(); } catch (z) {} } catch (e) { o.innerHTML = ''; bao(e); } } }); o.appendChild(g);
  }

  try {
    NK.tinhNang = 'kc'; await NK.mo({ ten: 'Nghe chính mình', co: 'giongminh' });
    const [v, A] = await Promise.all([NK.fs.getDoc(NK.ref('myVoice', NK.uid)).then(d => d.exists() ? d.data() : null).catch(() => null), NightPlan.lightAttempts(NK.uid, ['createdAt', 'scores', 'transcript', 'corrected', 'refinedAnswer', 'questionText', 'audioHf'], 'attempt').catch(() => [])]);
    S.giong = v; S.bai = A.filter(a => a.scores && Number(a.scores.overall) && String(a.corrected || a.refinedAnswer || '').split(' ').length > 5).sort((a, b) => b.createdAt - a.createdAt); if (!S.bai.length) S.nguon = 'viet'; S.gt = new URLSearchParams(location.search).get('cachdung') === '1'; ve();
  } catch (e) { console.error(e); than.innerHTML = '<div class="nk-cho"><span data-night="lolang" data-px="5"></span>Chưa mở được trang này. Kiểm tra mạng rồi tải lại nhé.<button class="nk-nut dam" onclick="location.reload()">Tải lại</button></div>'; NightPet.mount(than); }
})();
