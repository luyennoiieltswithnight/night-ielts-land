/* Night IELTS — chuyen.js: KHO CHUYỆN (24/12/2026)
   Học viên kể chuyện thật của mình -> AI dò xem chuyện đó trả lời được đề Part 2 nào trong bộ dự đoán quý này,
   mỗi đề kể theo góc nào -> nói thử ở trang Speaking -> đề chỉ được tính là "nói được" khi AI chấm từ mốc trở lên.
   Dữ liệu: stories/{id} = { uid, raw, title, gist, bia, dat[], hoi[{q,i}], maps:{<bộ đề>:[{i,f,h}]}, goc:{<bộ>_<đề>:{…}} } */
(async function () {
  'use strict';
  const $ = NK.$, esc = NK.esc, F = window.SP_FORECAST, BO = F.id, NHAN = (window.NV_KHO || {})[BO] || [], GOI = (window.NV_KHO_GOI || {})[BO] || [], BIA = window.NV_KHO_BIA || {};
  const DE = F.p2.map((x, i) => { const k = NHAN[i] || []; return { i: i, en: x.t, vi: k[0] || x.t.replace(/^Describe (an?|the|your)?\s*/i, ''), n: k[1] || 't', img: k[2] || 'book_2458', card: x.card, cue: x.cue || [], ex: x.ex || '', q: x.q || [] }; });
  const N = DE.length, NHOM = { n: 'Người', c: 'Nơi chốn', t: 'Trải nghiệm', d: 'Đồ vật, ý tưởng' }, MAU = ['#E8E9FD', '#FFF0D9', '#E1F4EC', '#FDE9EF', '#E3F1FB', '#F3E9FB'];
  // 2/1/2027: sang quý mới, đề nào trùng đề cũ thì mang theo chuyện đã dò, góc kể và điểm. q: 1 = mang từ quý trước, chưa dò với đề mới.
  const QUA = (window.NV_KHO_QUA || {})[BO] || { tu: '', de: [] }, CU = {}; QUA.de.forEach((o, i) => { if (o >= 0) CU[o] = i; }); const SO_MOI = QUA.de.filter(o => o < 0).length;
  const sangSo = X => { const r = {}; Object.keys(X || {}).forEach(o => { if (CU[o] !== undefined) r[CU[o]] = X[o]; }); return r; };
  function sangQuy(c) {
    const M = c.maps && !c.maps[BO] && QUA.tu && c.maps[QUA.tu]; if (!M) return c;
    const L = M.filter(x => CU[x.i] !== undefined).map(x => ({ i: CU[x.i], f: x.f, h: x.h, q: 1 })); if (!L.length) return c;
    c.maps[BO] = L; c.hoi = (c.hoi || []).map(h => ({ q: h.q, i: CU[h.i] === undefined ? -1 : CU[h.i] }));
    c.goc = c.goc || {}; QUA.de.forEach((o, i) => { const g = o >= 0 && c.goc[QUA.tu + '_' + o]; if (g && !c.goc[BO + '_' + i]) c.goc[BO + '_' + i] = g; });
    return c;
  }
  const S = { chuyen: [], best: {}, homnay: {}, moc: 6, ngay: '', loc: 'tat', mau: false, moi: {} };
  const than = $('#than'); let khung = than;
  const goiId = i => BO + '_p23_' + ('0' + (i + 1)).slice(-2);
  const bia = c => NK.hinh((BIA[c.bia] || BIA.sach)[0]);
  const viet = n => n.charAt(0).toUpperCase() + n.slice(1);

  /* ---------- trạng thái từng đề ---------- */
  const cua = i => S.chuyen.map(c => { const m = ((c.maps || {})[BO] || []).find(x => x.i === i); return m ? { c: c, f: m.f, h: m.h } : null; }).filter(Boolean).sort((a, b) => b.f - a.f);
  const tt = i => (S.best[i] || 0) >= S.moc ? 'noi' : cua(i).length ? 'co' : 'trong';
  const dem = () => { const o = { noi: 0, co: 0, trong: 0 }; DE.forEach(d => o[tt(d.i)]++); o.phu = o.noi + o.co; return o; };
  function conNgay() { if (!S.ngay) return null; const d = Math.ceil((new Date(S.ngay + 'T00:00:00+07:00') - Date.now()) / 864e5); return isFinite(d) && d >= 0 && d < 400 ? d : null; }

  /* ---------- vẽ trang ---------- */
  function vong(o) {
    const R = 66, C = 2 * Math.PI * R, a = C * (1 - o.phu / N), b = C * (1 - o.noi / N);
    return '<div class="vong"><svg viewBox="0 0 150 150" aria-hidden="true"><circle class="nen" cx="75" cy="75" r="' + R + '"/><circle class="co" cx="75" cy="75" r="' + R + '" stroke-dasharray="' + C + '" stroke-dashoffset="' + a + '"/><circle class="noi" cx="75" cy="75" r="' + R + '" stroke-dasharray="' + C + '" stroke-dashoffset="' + b + '"/></svg><div><b>' + o.phu + '</b><span>trên ' + N + ' đề</span></div></div>';
  }
  function loiDau(o) {
    if (!S.chuyen.length) return ['Kể 8 chuyện thật của bạn, gặp đề nào cũng có chuyện để nói', 'Bộ ' + esc(F.name) + ' có ' + N + ' đề Part 2. Bạn kể một chuyện, web chỉ ra chuyện đó trả lời được đề nào và nên kể theo góc nào.'];
    const d = conNgay(), con = N - o.noi;
    const ke = d === null ? 'Đề chỉ được tính là nói được khi AI chấm từ ' + S.moc.toFixed(1) + ' trở lên.' : d === 0 ? 'Hôm nay thi rồi. Chọn chuyện bạn thích nhất kể lại một lần cho nóng giọng.' : 'Còn ' + d + ' ngày tới ngày thi. Mỗi ngày ' + Math.max(1, Math.ceil(con / d)) + ' đề là kịp cả bộ.';
    return [o.phu === N ? 'Bạn đã có chuyện cho cả ' + N + ' đề' : 'Bạn có chuyện cho ' + o.phu + ' đề, còn ' + o.trong + ' đề trống', ke];
  }
  function chonHomNay() {
    const nay = NK.ngay().replace(/-/g, ''), hat = Number(nay) % 97, sl = conNgay() && conNgay() <= 21 ? 3 : 2;
    const xong = Object.keys(S.homnay).map(Number).filter(i => DE[i]);
    const ds = DE.map(d => d.i).filter(i => tt(i) === 'co' && !S.homnay[i]).map(i => ({ i: i, f: cua(i)[0].f, id: cua(i)[0].c.id, r: (i * 31 + hat * 17) % 101 })).sort((a, b) => b.f - a.f || a.r - b.r);
    const ra = [], ct = {}; ds.forEach(x => { if (ra.length < sl && !ct[x.id]) { ct[x.id] = 1; ra.push(x.i); } }); ds.forEach(x => { if (ra.length < sl && ra.indexOf(x.i) < 0) ra.push(x.i); });
    return { xong: xong.slice(0, 3), lam: ra };
  }
  function theViec(i, xong) { const c = cua(i)[0]; return '<button class="viec' + (xong ? ' xong' : '') + '" data-de="' + i + '"><img src="' + NK.hinh(DE[i].img) + '" alt=""><div><b>' + esc(DE[i].vi) + '</b><small>' + (xong ? 'Hôm nay đã nói' + (S.homnay[i] ? ', AI chấm ' + S.homnay[i].toFixed(1) : '') : c ? 'Dùng chuyện: ' + esc(c.c.title) : '') + '</small></div><span class="di">' + (xong ? NK.IC.ok : NK.IC.toi) + '</span></button>'; }
  function goiKe() {   // loại chuyện nên kể tiếp: loại mở được nhiều đề trống nhất
    const da = {}; S.chuyen.forEach(c => { if (c.loai) da[c.loai] = 1; });
    return GOI.map(g => ({ g: g, n: g.de.filter(i => DE[i] && tt(i) === 'trong').length, da: !!da[g.k] })).filter(x => !x.da && x.n > 0).sort((a, b) => b.n - a.n);
  }
  function ve() {
    const o = dem(), t = loiDau(o), hn = chonHomNay(), g = goiKe();
    let h = S.mau ? '<div class="maubao">Bạn đang xem dữ liệu mẫu: 8 chuyện của một học viên giả định.<button class="nk-nut nho dam" data-k="hetmau">Về kho của tôi</button></div>' : '';
    h += '<section class="dau2"><div class="ban' + (S.chuyen.length ? '' : ' dau1') + '"><img class="ruong" src="' + NK.hinh('kaizoku_takara_2978') + '" alt="">' + (S.chuyen.length ? vong(o) : '') + '<div class="chu"><h2>' + t[0] + '</h2><p>' + t[1] + '</p>' + (S.chuyen.length ? '<div class="chugiai"><span><i style="background:#FFD66B"></i>' + o.noi + ' nói được</span><span><i style="background:#A79BFF"></i>' + o.co + ' chưa nói</span></div>' : '<button class="nk-nut vang" data-k="ke" style="margin-top:16px">' + NK.IC.mic + 'Kể chuyện đầu tiên</button>') + '</div></div>' +
      '<div class="homnay"><h2>Hôm nay</h2>' + (hn.lam.length || hn.xong.length ? hn.xong.map(i => theViec(i, true)).join('') + hn.lam.map(i => theViec(i)).join('') : '') +
      (!S.chuyen.length ? '<p class="nk-mo" style="margin:0;font-size:14.5px;font-weight:600">Khi có chuyện rồi, mỗi ngày ở đây sẽ có 2 đề để bạn kể lại bằng tiếng Anh.</p>' + '<button class="nk-nut" data-k="xemmau" style="background:#fff;align-self:flex-start">Xem thử kho đã có 8 chuyện</button>' : '') +
      (S.chuyen.length && g.length && hn.lam.length < 2 ? '<button class="viec" data-loai="' + g[0].g.k + '"><img src="' + NK.hinh(g[0].g.img) + '" alt=""><div><b>Kể thêm: ' + esc(g[0].g.t.replace(/^Một /, '').replace(/^./, c => c.toLowerCase())) + '</b><small>Loại chuyện này thường mở được khoảng ' + g[0].n + ' đề đang trống</small></div><span class="di">' + NK.IC.mic + '</span></button>' : '') + '</div></section>';
    h += '<div class="nk-h2">Chuyện của bạn <small>' + (S.chuyen.length ? S.chuyen.length + ' chuyện, không hiện cho học viên khác' : 'Kể bằng tiếng Việt cũng được') + '</small></div><div class="ke"><button class="sach them" data-k="ke"><span class="cong">' + NK.IC.cong + '</span><b>Kể chuyện mới</b><small>1 đến 3 phút, nói hoặc gõ</small></button>' +
      S.chuyen.map((c, k) => { const m = (c.maps || {})[BO] || [], n = m.filter(x => (S.best[x.i] || 0) >= S.moc).length; return '<button class="sach" data-chuyen="' + esc(c.id) + '"><div class="bia" style="--m:' + MAU[k % MAU.length] + '"><img src="' + bia(c) + '" alt=""></div><div class="nd"><b>' + esc(c.title) + '</b><small>' + ((c.maps || {})[BO] ? '<em>' + m.length + ' đề</em>' + (n ? ', ' + n + ' đề nói được' : '') : 'Chưa dò bộ đề này') + '</small></div></button>'; }).join('') +
      g.slice(0, S.chuyen.length ? 3 : 8).map(x => '<button class="sach goi" data-loai="' + x.g.k + '"><div class="bia"><img src="' + NK.hinh(x.g.img) + '" alt=""></div><div class="nd"><b>' + esc(x.g.t) + '</b><small>Gợi ý, thường mở ' + x.n + ' đề</small></div></button>').join('') + '</div>';
    h += '<div class="nk-h2" id="bando">' + N + ' đề Part 2 <small>' + esc(F.name) + ', ' + esc(F.range) + '</small></div><div class="loc">' +
      [['tat', 'Tất cả', N], ['noi', 'Nói được', o.noi], ['co', 'Có chuyện, chưa nói', o.co], ['trong', 'Còn trống', o.trong], ['n', NHOM.n], ['c', NHOM.c], ['t', NHOM.t], ['d', NHOM.d]].map(x => '<button data-loc="' + x[0] + '" class="' + (S.loc === x[0] ? 'on' : '') + '">' + x[1] + (x[2] != null ? '<em>' + x[2] + '</em>' : '') + '</button>').join('') + '</div><div class="do" id="do"></div>';
    khung.innerHTML = h; veDo();
  }
  function oDe(i, moi) { const d = DE[i], s = tt(i), c = cua(i); return '<button class="o ' + s + ' ' + d.n + (moi ? ' moi' : '') + '" data-de="' + i + '"' + (moi ? ' style="animation-delay:' + moi + 'ms"' : '') + '><img src="' + NK.hinh(d.img) + '" alt="" loading="lazy">' + (s === 'noi' ? '<span class="nhan">' + S.best[i].toFixed(1) + '</span>' : c.length > 1 ? '<span class="nhan" title="' + c.length + ' chuyện dùng được cho đề này">' + c.length + '</span>' : '') + '<span>' + esc(d.vi) + '</span></button>'; }
  function veDo() {
    const ds = DE.filter(d => S.loc === 'tat' || S.loc === d.n || S.loc === tt(d.i));
    $('#do').innerHTML = ds.length ? ds.map(d => oDe(d.i)).join('') : '<p class="nk-mo" style="grid-column:1/-1;font-weight:600">Chưa có đề nào ở mục này.</p>';
  }

  /* ---------- AI: dò chuyện với bộ đề ---------- */
  const DSN = g => DE.filter(d => d.n === g).map(d => d.i + '. ' + d.en.replace(/^Describe /, '')).join('\n');
  const HE_A = 'Bạn là giáo viên IELTS Speaking, giỏi tìm góc kể. Học viên kể MỘT chuyện thật của mình (tiếng Việt hoặc tiếng Anh, chép từ lời nói nên có thể sai chữ). Việc của bạn: soi hết mọi thứ có trong chuyện và tìm xem mỗi thứ đó trả lời được đề Part 2 nào.\n\n' +
    'Làm lần lượt:\n1. "nguoi": từng người có trong chuyện (cả nhân vật phụ, trừ chính học viên). Với mỗi người, đọc hết NHÓM NGƯỜI và ghi số mọi đề đúng với người đó.\n2. "noi": từng nơi chốn, toà nhà, thành phố, sông hồ. Đọc hết NHÓM NƠI CHỐN.\n3. "viec": từng sự việc, thói quen, quyết định, khoảnh khắc, cảm xúc mạnh. Đọc hết NHÓM TRẢI NGHIỆM.\n4. "vat": từng món đồ, món ăn, món quà, video, quảng cáo, mục tiêu. Đọc hết NHÓM ĐỒ VẬT VÀ Ý TƯỞNG.\n\n' +
    'Một người hay một việc thường đúng với nhiều đề cùng lúc: ví dụ một ông cậu mở tiệm mộc, 60 tuổi, hay cười thì đúng cả đề người lớn tuổi mình nể, người làm ăn giỏi, người khéo tay và người vui vẻ. Đừng dừng ở đề đầu tiên. Nhưng đề hỏi đúng loại nào thì trong chuyện phải có đúng loại đó: kẹt xe thì phải có kẹt xe, để dành tiền thì phải có để dành tiền.\n\n' +
    'Rồi viết thẻ chuyện, chỉ dùng điều học viên đã kể.\n\nTrả về đúng 1 JSON: {"nguoi":[{"x":"ai","de":[số]}],"noi":[{"x":"nơi","de":[số]}],"viec":[{"x":"việc gì","de":[số]}],"vat":[{"x":"vật gì","de":[số]}],"title":"tên chuyện tối đa 7 chữ, gợi hình","gist":"1 câu tối đa 25 chữ, xưng mình, không bắt đầu bằng Mình kể","bia":"đúng 1 khoá hình bìa","dat":["2 đến 3 chi tiết đắt nhất, mỗi cái tối đa 10 chữ"]}\n\nKHOÁ HÌNH BÌA: ' + Object.keys(BIA).map(k => k + ' = ' + BIA[k][1]).join('; ') +
    '\n\nNHÓM NGƯỜI\n' + DSN('n') + '\n\nNHÓM NƠI CHỐN\n' + DSN('c') + '\n\nNHÓM TRẢI NGHIỆM\n' + DSN('t') + '\n\nNHÓM ĐỒ VẬT VÀ Ý TƯỞNG\n' + DSN('d');
  const HE_B = 'Bạn là giáo viên IELTS Speaking khó tính. Bạn nhận 1 chuyện thật của học viên và vài đề Part 2 ứng viên. Với TỪNG đề, đọc kỹ cả phần gợi ý của đề, viết "vi" (tối đa 12 chữ: đề đòi gì, chuyện có đúng thứ đó không) rồi mới cho f:\n- f = 2: chuyện trả lời thẳng được đề, không phải bịa gì.\n- f = 1: trả lời được nếu đổi trọng tâm sang một chi tiết CÓ trong chuyện, học viên chỉ cần nhớ thêm một chi tiết nhỏ có thật.\n- f = 0: lạc đề, hoặc phải bịa sự việc chính.\nKiểm 4 điều trước khi cho f = 2:\n(1) Đề hỏi "a time when you...", "you made...", "you organized...", "you got up..." là hỏi việc của CHÍNH HỌC VIÊN. Nếu trong chuyện là người khác làm thì f nhiều nhất là 1, và h phải chỉ cách đưa học viên vào cảnh đó (ví dụ hôm bạn đi theo phụ).\n(2) Loại phải đúng: người lớn tuổi hơn phải lớn tuổi hơn học viên, buổi tối phải là buổi tối, kẹt xe phải có kẹt xe, chỗ yên tĩnh phải yên tĩnh, thành phố phải là thành phố, người nổi tiếng phải được nhiều người biết.\n(3) Trả lời được hết các gợi ý của đề.\n(4) Điều kiện thời gian phải đúng: "when you were a child" là dưới khoảng 12 tuổi (chuyện cấp 3 thì không phải), "recently" là gần đây, "for the first time" là lần đầu, "often" là hay làm. Sai điều kiện này mà không sửa được bằng chi tiết thật thì f = 0.\nVới đề f = 2 hoặc 1, viết h: một câu tiếng Việt 10 đến 22 chữ, BẮT ĐẦU BẰNG ĐỘNG TỪ như Kể, Tả, Mở bằng, Lấy, Chọn; nói rõ đoạn nào của chuyện này và nhấn điều gì cho đúng ý đề. Dùng chi tiết cụ thể trong chuyện. Gọi học viên là "bạn", không dùng chữ "học viên".\nSau đó viết "hoi": 1 hoặc 2 câu hỏi ngắn, mỗi câu hỏi bạn ấy về một chi tiết thật còn thiếu của một đề f = 1 ở trên, kèm số đề đó.\nTrả về đúng 1 JSON, đủ mọi đề ứng viên: {"kq":[{"i":số đề,"vi":"...","f":2,"h":"..."}],"hoi":[{"q":"...","i":số đề}]}';
  const HE_C = 'Bạn là giáo viên IELTS Speaking. Học viên có một chuyện thật và phải trả lời một đề Part 2 bằng chuyện đó. Bạn chỉ đường kể, KHÔNG viết bài mẫu để học thuộc. Viết tiếng Việt đơn giản, gọi học viên là "bạn", chỉ dùng chi tiết có trong chuyện; chỗ nào chuyện chưa có thì hỏi lại, ví dụ "nhớ lại lúc đó mấy giờ".\nTrả về đúng 1 JSON: {"mo":"mở bài bằng cảnh hay chi tiết nào, tối đa 25 chữ","y":[{"c":"một gợi ý của đề, PHẢI dịch sang tiếng Việt, tối đa 7 chữ","n":"nói gì từ chuyện này, tối đa 24 chữ"}],"bo":"đoạn nào của chuyện nên bỏ để khỏi lạc đề, tối đa 20 chữ","cum":[{"en":"cụm tiếng Anh tự nhiên 2 đến 6 từ, dùng được ngay cho chuyện này","vi":"nghĩa tiếng Việt ngắn"}],"hoi":"1 câu Part 3 tiếng Anh giám khảo dễ hỏi tiếp"}\n"y" đi đúng thứ tự và đủ mọi gợi ý của đề, kể cả câu "explain", mỗi gợi ý đúng một dòng. "cum" có đúng 6 cụm, mức band 6.5 đến 7.5, không dùng thành ngữ hiếm.';
  const sachH = h => viet(String(h || '').replace(/^Bạn (kể|tả|nói)( về)?\s*/i, (a, b) => viet(b.toLowerCase()) + (a.match(/về/) ? ' về ' : ' ')).replace(/học viên/gi, 'bạn').trim());
  async function doChuyen(raw, them, buoc) {
    buoc && buoc(1);
    const a = await NK.chat(HE_A, 'CHUYỆN:\n' + raw, { toida: 1400 });
    let ung = []; ['nguoi', 'noi', 'viec', 'vat'].forEach(k => (a[k] || []).forEach(x => (x.de || []).forEach(i => ung.push(Number(i)))));
    ung = ung.concat(them || []).filter((i, k, L) => DE[i] && L.indexOf(i) === k).sort((x, y) => x - y);
    const kb = String(a.bia || '').split(/[,\s;]+/).find(x => BIA[x]);
    const the = { title: viet(String(a.title || 'Chuyện của mình').slice(0, 60)), gist: String(a.gist || '').slice(0, 200), bia: kb || 'sach', dat: (a.dat || []).slice(0, 3).map(x => viet(String(x).slice(0, 80))) };
    buoc && buoc(2, the, ung.length);
    const n = Math.max(1, Math.ceil(ung.length / 7)), G = Array.from({ length: n }, (_, j) => ung.filter((_, k) => k % n === j));
    const bs = await Promise.all(G.map(g => NK.chat(HE_B, 'CHUYỆN:\n' + raw + '\n\nCÁC ĐỀ ỨNG VIÊN:\n' + g.map(i => i + '. ' + DE[i].card).join('\n'), { toida: 1700, nhiet: .1 }).catch(() => null)));
    if (!bs.some(Boolean)) throw new Error('AI đang bận, bạn chờ khoảng 1 phút rồi thử lại nhé.');
    const co = {}, map = [], hoi = [];
    bs.forEach(b => { if (!b) return; (b.kq || []).forEach(x => { const i = Number(x.i), f = Number(x.f); if (DE[i] && f > 0 && !co[i]) { co[i] = 1; map.push({ i: i, f: f >= 2 ? 2 : 1, h: sachH(x.h).slice(0, 220) }); } }); (b.hoi || []).forEach(x => { if (x && x.q && hoi.length < 3) hoi.push({ q: String(x.q).slice(0, 160), i: DE[Number(x.i)] ? Number(x.i) : -1 }); }); });
    map.sort((x, y) => x.i - y.i);
    return { the: the, map: map, hoi: hoi.filter((x, k, L) => L.findIndex(y => y.q === x.q) === k).slice(0, 3) };
  }

  /* ---------- lưu ---------- */
  const NHAP = 'nvChuyenNhap';
  async function luu(c) {
    if (S.mau) { if (!c.id) { c.id = 'm' + Date.now(); S.chuyen.unshift(c); } return c; }
    c.updatedAt = Date.now(); const d = Object.assign({}, c); delete d.id;
    if (c.id) await NK.fs.setDoc(NK.ref('stories', c.id), d); else { c.uid = d.uid = NK.uid; c.createdAt = d.createdAt = Date.now(); const r = await NK.fs.addDoc(NK.kho('stories'), d); c.id = r.id; S.chuyen.unshift(c); }
    return c;
  }

  /* ---------- kể chuyện ---------- */
  const HAN = { free: 1, pro: 3, du: 1e9 };   // số chuyện tối đa theo gói
  function hetCho() {
    if (S.mau || S.chuyen.length < HAN[NK.goi()]) return false;
    NightPlan.openUpgrade(NK.goi() === 'free' ? 'Tài khoản miễn phí giữ được <b>1 chuyện</b>. Lên <b>Astra</b> để kể không giới hạn và phủ hết ' + N + ' đề.' : 'Gói bạn đang dùng giữ được <b>3 chuyện</b>. Lên <b>Astra</b> để kể không giới hạn và phủ hết ' + N + ' đề.', 'astra');
    return true;
  }
  function keMoi() {
    if (S.mau && !NK.admin) mau(false);   // đang xem kho mẫu: ra lại kho của mình rồi mới kể
    if (hetCho()) return;
    const da = {}; S.chuyen.forEach(c => { if (c.loai) da[c.loai] = 1; });
    const m = NK.bang('<h2>Bạn muốn kể chuyện gì?</h2><p class="nk-mo" style="font-weight:600">Chọn một gợi ý hoặc kể chuyện bất kỳ. Chuyện càng thật, càng nhiều chi tiết thì càng mở được nhiều đề.</p><div class="loai">' + GOI.map(g => '<button data-loai="' + g.k + '" class="' + (da[g.k] ? 'da' : '') + '"><img src="' + NK.hinh(g.img) + '" alt="">' + esc(g.t) + '</button>').join('') + '<button data-loai=""><img src="' + NK.hinh('photo_omoide_6809') + '" alt="">Chuyện khác</button></div>', { rong: 1 });
    m.addEventListener('click', e => { const b = e.target.closest('[data-loai]'); if (b) { m.dong(); ghiChuyen(GOI.find(g => g.k === b.dataset.loai) || null); } });
  }
  function ghiChuyen(g, gan) {
    if (S.mau && !NK.admin) { if (gan) return NK.bao('Đây là kho mẫu. Bấm “Về kho của mình” để kể chuyện của bạn.'); mau(false); }
    if (!gan && hetCho()) return;
    let tieng = 'vi', cu = ''; try { cu = JSON.parse(localStorage.getItem(NHAP) || 'null') || ''; } catch (e) {}
    const ch = g ? g.q : ['Ai có trong chuyện, chuyện xảy ra khi nào, ở đâu?', 'Chuyện gì xảy ra, đoạn nào nhớ nhất?', 'Lúc đó bạn thấy sao, giờ nghĩ lại thế nào?'];
    const m = NK.bang('<h2>' + esc(g ? g.t : 'Kể một chuyện thật của bạn') + '</h2><ul class="hoi">' + ch.map(q => '<li>' + esc(q) + '</li>').join('') + '</ul><div style="text-align:center"><div class="tieng" role="group" aria-label="Kể bằng tiếng gì"><button data-t="vi" class="on">Kể tiếng Việt</button><button data-t="en">Kể tiếng Anh</button></div></div><div id="gh"></div><div style="text-align:center;margin-top:6px"><button class="nk-nut nho" id="go">Tôi muốn gõ</button></div>', { dong: () => gh.huy() });
    const gh = NK.ghi({ toida: 180, toithieu: 15, nhac: 'Bấm để kể, khoảng 1 đến 3 phút', dang: () => { if (tieng === 'vi') setTimeout(NK.nongViet, 9000); }, xong: async (b) => {
      const gc = $('#gh', m); gc.innerHTML = '<div class="nk-cho" style="padding:34px 10px"><div class="nk-xoay"></div>Đang chép lại lời bạn kể</div>'; $('#go', m).style.display = 'none';
      try { const r = tieng === 'vi' ? await NK.ngheViet(b, { tho: NK.goi() === 'free' }) : await NK.nghe(b, tieng); if (r.text.length < 40) throw new Error('Máy nghe được quá ít. Bạn nói gần micro hơn rồi kể lại nhé.'); m.dong(); soat(r.text, g, gan); }
      catch (e) { gc.innerHTML = ''; gc.appendChild(gh); $('#go', m).style.display = ''; NK.bao(e.message, true); }
    } });
    $('#gh', m).appendChild(gh);
    m.addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (t) { tieng = t.dataset.t; NK.$$('[data-t]', m).forEach(x => x.classList.toggle('on', x === t)); } if (e.target.closest('#go')) { m.dong(); soat(typeof cu === 'string' ? cu : '', g, gan); } });
  }
  function soat(txt, g, gan) {
    const m = NK.bang('<h2>' + (txt ? 'Đọc lại chuyện của bạn' : 'Gõ chuyện của bạn') + '</h2><p class="nk-mo" style="font-weight:600">' + (txt ? 'Máy nghe nhầm chỗ nào thì sửa, nhớ thêm gì thì viết thêm.' : 'Tiếng Việt hay tiếng Anh đều được, khoảng 80 chữ trở lên.') + '</p><textarea class="nk-o" id="tx" style="min-height:220px">' + esc(txt) + '</textarea><button class="nk-nut vang" id="di" style="width:100%;margin-top:12px;padding:14px">Dò xem mở được đề nào</button>');
    const tx = $('#tx', m); tx.addEventListener('input', () => { try { localStorage.setItem(NHAP, JSON.stringify(tx.value)); } catch (e) {} });
    try { if (txt) localStorage.setItem(NHAP, JSON.stringify(txt)); } catch (e) {}
    $('#di', m).onclick = () => { const v = tx.value.trim(); if (v.split(/\s+/).length < 25) { NK.bao('Chuyện hơi ngắn. Bạn kể thêm vài chi tiết nhé.', true); return; } m.dong(); chay(v, g, gan); };
  }
  /* chạy dò + màn hiện đề mở được. gan = chuyện đang sửa (kể thêm chi tiết) */
  async function chay(raw, g, gan) {
    const truoc = dem().phu, cuCo = {}; DE.forEach(d => { cuCo[d.i] = tt(d.i) !== 'trong'; });
    const m = NK.bang('<div class="doc" id="buoc"><span data-night="nghi" data-px="6"></span><h2>Đang đọc chuyện của bạn</h2><p class="nk-mo" style="font-weight:600">Khoảng 20 giây</p></div>', { khongDong: 1, rong: 1 });
    try {
      const r = await doChuyen(raw, g ? g.de : gan && gan.loai ? (GOI.find(x => x.k === gan.loai) || {}).de : [], (b, the, n) => {
        if (b === 2) $('#buoc', m).innerHTML = '<img src="' + bia(the) + '" alt="" style="height:120px;object-fit:contain"><h2>' + esc(the.title) + '</h2><p class="nk-mo" style="font-weight:600">Đang so kỹ với ' + n + ' đề có vẻ hợp</p><div class="nk-xoay"></div>';
      });
      const c = gan || { loai: g && g.k ? g.k : '', goc: {} };
      Object.assign(c, { raw: raw.slice(0, 6000), title: gan ? gan.title : r.the.title, gist: r.the.gist, bia: r.the.bia, dat: r.the.dat, hoi: r.hoi }); c.maps = c.maps || {}; c.maps[BO] = r.map;
      await luu(c); try { localStorage.removeItem(NHAP); } catch (e) {}
      const moi = r.map.map(x => x.i).filter(i => !cuCo[i]), sau = dem().phu; ve();
      $('.nk-bang', m).innerHTML = '<button class="nk-dong" aria-label="Đóng">' + NK.IC.x + '</button><div class="doc" style="padding-bottom:6px"><span data-night="' + (moi.length ? 'phankhich' : 'vui') + '" data-px="5"></span><div class="nhay">' + (moi.length ? '+' + moi.length + ' đề' : r.map.length + ' đề') + '</div><h2 style="margin:0">' + esc(c.title) + '</h2><p class="nk-mo" style="margin:0;font-weight:600">' + (r.map.length ? 'Chuyện này trả lời được ' + r.map.length + ' đề. Kho của bạn đi từ ' + truoc + ' lên ' + sau + ' trên ' + N + ' đề.' : 'Chuyện này chưa khớp đề nào trong bộ. Bạn thêm người, nơi chốn hoặc cảm xúc rồi dò lại nhé.') + '</p></div><div class="no">' + r.map.map((x, k) => oDe(x.i, 120 + k * 90)).join('') + '</div><div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap"><button class="nk-nut" data-k="ke2" style="flex:1">Kể chuyện khác</button>' + (r.map.length ? '<button class="nk-nut dam" data-de="' + (r.map.find(x => x.f === 2) || r.map[0]).i + '" style="flex:1">Nói thử một đề</button>' : '') + '</div>';
      NightPet.mount(m); if (moi.length) NK.phao();
      m.addEventListener('click', e => { if (e.target === m || e.target.closest('.nk-dong')) return m.dong(); const d = e.target.closest('[data-de]'); if (d) { m.dong(); moDe(+d.dataset.de, c.id); } else if (e.target.closest('[data-k="ke2"]')) { m.dong(); keMoi(); } });
    } catch (e) { m.dong(); if (e.code === 'HET') { NightPlan.openUpgrade('Bạn đã dùng hết lượt thử Kho chuyện miễn phí. Lên <b>Astra</b> để kể và dò không giới hạn.', 'astra'); return; } NK.bao(e.message || 'Chưa dò được, bạn thử lại nhé.', true); if (!gan) soat(raw, g); }
  }

  /* ---------- 1 đề ---------- */
  function moDe(i, idc) {
    const d = DE[i], L = cua(i); let k = Math.max(0, L.findIndex(x => x.c.id === idc)); const b = S.best[i];
    const m = NK.bang('<div class="the"><img src="' + NK.hinh(d.img) + '" alt=""><div><h2 style="margin:0">' + esc(d.vi) + '</h2><span class="nk-vien" style="margin-top:6px">' + (b ? 'AI chấm cao nhất ' + b.toFixed(1) : L.length ? 'Chưa nói lần nào' : 'Chưa có chuyện') + '</span></div></div><div class="cue"><b>' + esc(d.en) + '</b><ul>' + d.cue.map(x => '<li>' + esc(x) + '</li>').join('') + '<li>' + esc(d.ex) + '</li></ul></div><div id="nd"></div>');
    const nd = $('#nd', m);
    function veNd() {
      if (!L.length) {
        const g = GOI.filter(x => x.de.indexOf(i) >= 0)[0];
        nd.innerHTML = '<h3>Bạn chưa có chuyện cho đề này</h3>' + (g ? '<p class="nk-mo" style="font-weight:600">Loại chuyện hay dùng: ' + esc(g.t.toLowerCase()) + '.</p>' : '') + '<button class="nk-nut vang" data-k="kede" style="width:100%;padding:14px">' + NK.IC.mic + 'Kể một chuyện cho đề này</button>'; return;
      }
      const x = L[k], gk = BO + '_' + i, g = (x.c.goc || {})[gk];
      nd.innerHTML = '<h3>' + (L.length > 1 ? 'Chọn chuyện để kể' : 'Chuyện để kể') + '</h3><div class="chon">' + L.map((y, j) => '<button data-j="' + j + '" class="' + (j === k ? 'on' : '') + '"><img src="' + bia(y.c) + '" alt="">' + esc(y.c.title) + '</button>').join('') + '</div><div class="goc" style="margin-top:8px"><small>' + (x.f === 2 ? 'Khớp thẳng với đề' : 'Phải bẻ góc') + '</small>' + esc(x.h) + '</div><div id="dg">' + (g ? duong(g) : '<button class="nk-nut nho" data-k="goc" style="margin-top:10px">Chỉ đường kể từng ý</button>') + '</div><div style="display:flex;gap:8px;margin-top:18px"><a class="nk-nut dam" data-k="noi" style="flex:1;padding:14px" href="speaking.html?packageId=' + goiId(i) + '&q=0">' + NK.IC.mic + 'Nói đề này bằng tiếng Anh</a></div>';
    }
    function duong(g) { return '<div class="duong"><div><b>Mở bằng</b><span>' + esc(g.mo) + '</span></div>' + (g.y || []).map((y, k, L) => '<div><b>' + (k && L[k - 1].c === y.c ? '' : esc(y.c)) + '</b><span>' + esc(y.n) + '</span></div>').join('') + (g.bo ? '<div><b>Nên bỏ</b><span>' + esc(g.bo) + '</span></div>' : '') + '</div><h3>Cụm dùng được cho chuyện này</h3><div class="cum">' + (g.cum || []).map(c => '<button data-doc="' + esc(c.en) + '">' + esc(c.en) + '<small>' + esc(c.vi) + '</small></button>').join('') + '</div>' + (g.hoi ? '<h3>Part 3 dễ hỏi tiếp</h3><p style="font-size:14.5px">' + esc(g.hoi) + '</p>' : ''); }
    veNd();
    m.addEventListener('click', async e => {
      const j = e.target.closest('[data-j]'); if (j) { k = +j.dataset.j; return veNd(); }
      const dc = e.target.closest('[data-doc]'); if (dc) return doc(dc.dataset.doc);
      const a = e.target.closest('[data-k]'); if (!a) return;
      if (a.dataset.k === 'kede') { m.dong(); const g = GOI.filter(x => x.de.indexOf(i) >= 0)[0]; ghiChuyen({ k: g ? g.k : '', t: d.vi, q: g ? g.q : ['Ai, cái gì, ở đâu?', 'Chuyện gì đã xảy ra?', 'Vì sao bạn nhớ tới giờ?'], de: [i].concat(g ? g.de : []) }); }
      if (a.dataset.k === 'noi') { const x = L[k], g = (x.c.goc || {})[BO + '_' + i]; try { sessionStorage.setItem('nvGoc', JSON.stringify({ p: goiId(i), de: d.vi, c: x.c.title, img: (BIA[x.c.bia] || BIA.sach)[0], h: x.h, g: g || null })); } catch (er) {} }
      if (a.dataset.k === 'goc') {
        const x = L[k]; a.disabled = true; a.textContent = 'Đang vẽ đường kể';
        try { const g = await NK.chat(HE_C, 'CHUYỆN THẬT CỦA BẠN ẤY:\n' + (x.c.raw || x.c.gist) + '\n\nĐỀ:\n' + d.card + '\n\nGóc đã chọn: ' + x.h, { toida: 1100, nhiet: .3 }); g.cum = (g.cum || []).filter(c => c && c.en).slice(0, 6); x.c.goc = x.c.goc || {}; x.c.goc[BO + '_' + i] = g; veNd(); luu(x.c).catch(() => {}); }
        catch (er) { a.disabled = false; a.textContent = 'Chỉ đường kể từng ý'; if (er.code === 'HET') { m.dong(); NightPlan.openUpgrade('Bạn đã dùng hết lượt thử Kho chuyện miễn phí. Lên <b>Astra</b> để xem đường kể cho mọi đề.', 'astra'); } else NK.bao(er.message, true); }
      }
    });
  }
  let au = null;
  async function doc(t) { try { if (au) au.pause(); const u = await NightPlan.tts(t, 'us-f'); au = new Audio(typeof u === 'string' && !/^(blob|data|http)/.test(u) ? 'data:audio/mp3;base64,' + u : u); await au.play(); } catch (e) { try { speechSynthesis.cancel(); const s = new SpeechSynthesisUtterance(t); s.lang = 'en-US'; s.rate = .92; speechSynthesis.speak(s); } catch (x) {} } }

  /* ---------- 1 chuyện ---------- */
  function moChuyen(id) {
    const c = S.chuyen.find(x => x.id === id); if (!c) return; const M = (c.maps || {})[BO];
    const m = NK.bang('<div class="the"><img src="' + bia(c) + '" alt=""><div><h2 style="margin:0">' + esc(c.title) + '</h2><p class="nk-mo" style="margin:4px 0 0;font-size:14.5px;font-weight:600">' + esc(c.gist) + '</p></div></div>' + (c.dat && c.dat.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px">' + c.dat.map(x => '<span class="nk-vien" style="background:#FFF0D9;color:#6E4A12">' + esc(x) + '</span>').join('') + '</div>' : '') +
      (M ? '<h3>Trả lời được ' + M.length + ' đề</h3><div class="no" style="margin-top:0">' + M.map(x => oDe(x.i)).join('') + '</div>' + (M.some(x => x.q) && SO_MOI && !S.mau ? '<button class="nk-nut vang" data-k="dolai" style="margin-top:12px">Dò thêm ' + SO_MOI + ' đề mới của quý này</button>' : '') : '<h3>Chuyện này chưa dò với ' + esc(F.name) + '</h3><button class="nk-nut vang" data-k="dolai">Dò với bộ đề mới</button>') +
      (c.hoi && c.hoi.length ? '<h3>Nhớ thêm để kể chắc hơn</h3><div style="display:grid;gap:7px">' + c.hoi.map((h, k) => '<button class="viec" data-hoi="' + k + '" style="background:#FFF5E3"><div><b style="font-size:14.5px">' + esc(h.q) + '</b>' + (DE[h.i] ? '<small>Cho đề: ' + esc(DE[h.i].vi) + '</small>' : '') + '</div><span class="di">' + NK.IC.cong + '</span></button>').join('') + '</div>' : '') +
      '<details style="margin-top:18px"><summary style="font-weight:800;cursor:pointer">Lời kể gốc</summary><p style="white-space:pre-wrap;margin-top:8px;font-size:15px">' + esc(c.raw) + '</p></details><div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap"><button class="nk-nut nho" data-k="sua">Sửa lời kể</button><button class="nk-nut nho" data-k="xoa">' + NK.IC.xoa + 'Xoá chuyện</button></div>', { rong: 1 });
    m.addEventListener('click', async e => {
      const d = e.target.closest('[data-de]'); if (d) { m.dong(); return moDe(+d.dataset.de, id); }
      const h = e.target.closest('[data-hoi]'); if (h) { m.dong(); return themY(c, c.hoi[+h.dataset.hoi]); }
      const a = e.target.closest('[data-k]'); if (!a) return;
      if (a.dataset.k === 'dolai') { m.dong(); chay(c.raw, null, c); }
      if (a.dataset.k === 'sua') { m.dong(); soat(c.raw, null, c); }
      if (a.dataset.k === 'xoa') { if (!await NK.hoi('Xoá chuyện "' + c.title + '"? Xoá rồi không lấy lại được.', 'Xoá')) return; try { if (!S.mau) await NK.fs.deleteDoc(NK.ref('stories', c.id)); S.chuyen = S.chuyen.filter(x => x !== c); m.dong(); ve(); NK.bao('Đã xoá chuyện.'); } catch (er) { NK.bao('Chưa xoá được, bạn thử lại nhé.', true); } }
    });
  }
  function themY(c, h) {
    const m = NK.bang('<h2>' + esc(h.q) + '</h2><div id="gh"></div><textarea class="nk-o" id="tx" placeholder="Hoặc gõ vào đây" style="min-height:90px"></textarea><button class="nk-nut vang" id="di" style="width:100%;margin-top:12px;padding:14px">Thêm vào chuyện rồi dò lại</button>', { dong: () => gh.huy() });
    const gh = NK.ghi({ toida: 60, toithieu: 3, nhac: 'Bấm để trả lời bằng tiếng Việt', dang: NK.nongViet, xong: async b => { try { const r = await NK.ngheViet(b, { tho: NK.goi() === 'free' }); const t = $('#tx', m); if (t) t.value = (t.value ? t.value + ' ' : '') + r.text; } catch (e) { NK.bao(e.message, true); } } });
    $('#gh', m).appendChild(gh);
    $('#di', m).onclick = () => { const v = $('#tx', m).value.trim(); if (v.length < 6) { NK.bao('Bạn trả lời một câu đã nhé.', true); return; } m.dong(); chay(c.raw + '\n' + v, null, c); };
  }

  /* ---------- mở trang ---------- */
  than.addEventListener('click', e => {
    const l = e.target.closest('[data-loc]'); if (l) { S.loc = l.dataset.loc; NK.$$('[data-loc]').forEach(x => x.classList.toggle('on', x === l)); return veDo(); }
    const d = e.target.closest('[data-de]'); if (d) return moDe(+d.dataset.de);
    const c = e.target.closest('[data-chuyen]'); if (c) return moChuyen(c.dataset.chuyen);
    const g = e.target.closest('[data-loai]'); if (g) return ghiChuyen(GOI.find(x => x.k === g.dataset.loai));
    const k = e.target.closest('[data-k]'); if (!k) return;
    if (k.dataset.k === 'ke') keMoi();
    if (k.dataset.k === 'xemmau') mau(true);
    if (k.dataset.k === 'hetmau') mau(false);
  });
  let that = null;
  async function mau(bat) {
    if (bat && !window.NV_KHO_MAU) await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'kho-mau.js?v=1'; s.onload = r; s.onerror = j; document.head.appendChild(s); });
    if (bat) { that = { chuyen: S.chuyen, best: S.best, homnay: S.homnay, ngay: S.ngay }; const K = JSON.parse(JSON.stringify(window.NV_KHO_MAU)); K.chuyen.forEach(sangQuy); K.best = sangSo(K.best); K.homnay = sangSo(K.homnay); Object.assign(S, K, { mau: true }); S.ngay = NK.ngay(Date.now() + 24 * 864e5); } else Object.assign(S, that || {}, { mau: false });
    S.loc = 'tat'; ve(); scrollTo(0, 0); history.replaceState(null, '', bat ? '?mau=1' : location.pathname);
  }
  try {
    NK.tinhNang = 'kc'; await NK.mo({ ten: 'Kho chuyện', co: 'chuyen' });
    const [hs, st, at] = await Promise.all([NK.hoSo(),
      NK.fs.getDocs(NK.fs.query(NK.kho('stories'), NK.fs.where('uid', '==', NK.uid))).then(s => { const a = []; s.forEach(d => a.push(Object.assign({ id: d.id }, d.data()))); return a.sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0)); }).catch(e => { console.warn(e); return []; }),
      NightPlan.lightAttempts(NK.uid, ['packageId', 'questionId', 'createdAt', 'scores'], 'attempt').catch(() => [])]);
    S.chuyen = st.filter(c => c.kieu !== 'y').map(sangQuy); const il = hs.ielts || {}; S.ngay = il.date || ''; const g = Number(il.goal); S.moc = g >= 4.5 && g <= 9 ? g : 6;
    const nay = NK.ngay(); at.forEach(a => { const m = String(a.packageId || '').match(/^(fc\w+?)_p23_(\d+)$/), o = a.scores && Number(a.scores.overall); if (!m || a.questionId !== 'q0' || !o) return; const i = m[1] === BO ? +m[2] - 1 : m[1] === QUA.tu ? CU[+m[2] - 1] : -1; if (!DE[i]) return; S.best[i] = Math.max(S.best[i] || 0, o); if (NK.ngay(a.createdAt) === nay) S.homnay[i] = Math.max(S.homnay[i] || 0, o); });
    const p = new URLSearchParams(location.search), mY = (NightPlan.settings().moi || {}).khoy, mC = (NightPlan.settings().moi || {}).chuyen;
    if (window.NV_Y && (mY || NK.admin)) {   // tab thứ hai: Kho ý cho Writing Task 2
      NV_Y.nap(st.filter(c => c.kieu === 'y')); than.innerHTML = '<div class="tab3" role="tablist"><button role="tab" data-tb="c">Chuyện cho Speaking</button><button role="tab" data-tb="y">Ý cho Writing</button></div><div id="kC"></div><div id="kY" hidden></div>'; khung = $('#kC');
      const sang = t => { NK.$$('.tab3 button').forEach(b => { b.classList.toggle('on', b.dataset.tb === t); b.setAttribute('aria-selected', b.dataset.tb === t); }); $('#kC').hidden = t !== 'c'; $('#kY').hidden = t !== 'y'; const nh = $('.nk-thu'); if (nh && NK.admin) nh.textContent = (t === 'y' ? mY : mC) ? 'Đang mở cho học viên' : 'Đang thử, chỉ admin thấy'; if (t === 'y') NV_Y.mo($('#kY')); }; $('.tab3').onclick = e => { const b = e.target.closest('[data-tb]'); if (b) sang(b.dataset.tb); }; sang(p.get('tab') === 'y' ? 'y' : 'c');
    }
    if (p.get('mau') === '1') await mau(true); else ve();
    if (p.get('de')) moDe(Number(p.get('de')));
  } catch (e) { console.error(e); than.innerHTML = '<div class="nk-cho"><span data-night="lolang" data-px="5"></span>Chưa mở được kho chuyện. Kiểm tra mạng rồi tải lại trang nhé.<button class="nk-nut dam" onclick="location.reload()">Tải lại</button></div>'; NightPet.mount(than); }
})();
