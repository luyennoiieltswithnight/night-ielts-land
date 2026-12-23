/* Night IELTS — benh-an-luat.js: các nhóm lỗi của Bệnh án lỗi (tên, cách nhớ, câu gợi nói để tập) + cách gom lỗi từ bài Speaking / Writing đã chấm. Không gọi AI. */
(function () {
  var B = window.NV_BENH = {
    chuvi: { ten: 'Quên chia động từ theo chủ ngữ', w: 1.2, luat: 'He, she, it hay một danh từ số ít thì động từ có s: my mom works, the city has. Nhiều người, nhiều thứ thì dùng are, have, were.', moi: ['Kể một người trong nhà bạn sáng nào cũng làm những gì.', 'Tả khu bạn ở: có những gì, người ở đó thế nào.', 'Kể một thầy cô dạy bạn: thầy cô đó hay làm gì trong lớp.'], kiem: 'subject-verb agreement' },
    thi: { ten: 'Lộn thì', w: 1.25, luat: 'Chuyện đã xong thì dùng quá khứ: went, was, had. Thói quen thì dùng hiện tại. Bắt đầu từ trước và giờ vẫn còn thì dùng have lived, have been.', moi: ['Kể hôm qua bạn làm gì từ chiều tới tối.', 'Kể một việc bạn bắt đầu từ mấy năm trước và giờ vẫn làm.', 'Kể lần gần nhất bạn đi chơi xa.'], kiem: 'verb tenses' },
    dongtu: { ten: 'Động từ sai dạng', w: 1.2, luat: 'Sau to, can, should, will là động từ gốc. Sau enjoy, avoid và sau giới từ (in, of, for) là V-ing. Bị động là be cộng V3.', moi: ['Nói hai việc bạn thích làm và một việc bạn phải làm cuối tuần này.', 'Khuyên một người mới tới thành phố của bạn nên làm gì.', 'Nói một thứ được làm ra ở quê bạn.'], kiem: 'verb forms: infinitive, -ing form, participle, passive' },
    cautruc: { ten: 'Câu gãy, thiếu hoặc dư chữ', w: 1.3, luat: 'Mỗi câu cần đủ ai và làm gì. Câu dài quá thì chặt làm hai. Bí thì mở bằng There is, The thing is, What I like is.', moi: ['Nói vì sao bạn thích hoặc không thích chỗ bạn đang sống.', 'Kể một chuyện vui hồi đi học, nói bằng ba câu ngắn.', 'Nói một thứ bạn muốn đổi ở trường hoặc chỗ làm.'], kiem: 'complete, well-formed sentence structure' },
    trattu: { ten: 'Sai thứ tự từ', w: 1.1, luat: 'Tính từ đứng trước danh từ: a busy city. Usually, always, often đứng trước động từ thường: I usually go. Câu hỏi lồng trong câu thì không đảo: I know where it is.', moi: ['Tả một món đồ bạn hay mang theo, dùng hai tính từ.', 'Nói ba việc bạn thường làm mỗi tối.', 'Nói một điều bạn không biết về thành phố của mình.'], kiem: 'word order' },
    dangtu: { ten: 'Sai loại từ', w: 1, luat: 'Trước danh từ là tính từ: a peaceful place. Bổ cho động từ là trạng từ: speak fluently. Sau a, the, my là danh từ: my decision.', moi: ['Tả tính cách một người bạn, rồi nói bạn đó làm việc như thế nào.', 'Nói một quyết định của bạn và vì sao bạn thấy nó đúng.', 'So sánh cách bạn học hồi trước và bây giờ.'], kiem: 'word forms: noun, adjective, adverb, verb' },
    soit: { ten: 'Quên s số nhiều', w: .95, luat: 'Từ hai trở lên thì thêm s: two friends, many places, one of my friends. Không đếm được thì không thêm: information, advice, homework.', moi: ['Kể ba thứ có trong phòng bạn.', 'Nói về mấy người bạn thân của bạn.', 'Kể những món bạn hay ăn trong tuần.'], kiem: 'singular and plural nouns' },
    dungtu: { ten: 'Dùng từ chưa tự nhiên', w: .95, luat: 'Đừng dịch từng chữ từ tiếng Việt. Học theo cụm: take a photo, do homework, heavy rain, make a decision, spend time with.', moi: ['Kể một buổi đi chơi, dùng spend time with và take a photo.', 'Nói về một quyết định, dùng make a decision.', 'Kể một ngày bận rộn của bạn.'], kiem: 'natural word choice and collocation' },
    gioitu: { ten: 'Sai giới từ', w: .85, luat: 'Giới từ đi theo cụm nên học cả cụm: good at, interested in, depend on, listen to, in the morning, at night, on Sunday.', moi: ['Nói bạn giỏi việc gì và thích việc gì, dùng good at và interested in.', 'Nói bạn làm gì buổi sáng, buổi tối và Chủ nhật.', 'Chỉ đường từ nhà bạn tới một quán ăn.'], kiem: 'prepositions' },
    maotu: { ten: 'Thiếu hoặc dư a, an, the', w: .75, luat: 'Nhắc lần đầu, một cái: a hoặc an. Nhắc lại cái người nghe đã biết: the. Nói chung cả loại thì dùng số nhiều, không cần gì: I like dogs.', moi: ['Kể về một quán bạn hay tới: quán đó là quán gì, ở đâu.', 'Tả một món đồ rồi nói bạn dùng món đó để làm gì.', 'Nói bạn thích loại phim nào và kể một phim.'], kiem: 'articles a, an, the' },
    daitu: { ten: 'Sai đại từ', w: .85, luat: 'Nhìn lại người đang nói: một người nữ là she, her; nhiều người là they, them. Một câu chỉ cần một chủ ngữ: My mom she is phải là My mom is.', moi: ['Kể về mẹ hoặc chị bạn trong ba câu.', 'Kể về hai người bạn: họ gặp nhau ở đâu, thích làm gì.', 'Tả một con vật bạn từng nuôi.'], kiem: 'pronouns' },
    lientu: { ten: 'Nối câu chưa đúng', w: .85, luat: 'Although và but không đi chung. Because và so cũng vậy. Hai câu đủ chủ ngữ và động từ thì cần and, but, so, because ở giữa.', moi: ['Nói một việc khó mà bạn vẫn làm, dùng although.', 'Nói vì sao bạn học tiếng Anh, dùng because.', 'Kể một kế hoạch bị đổi, dùng so.'], kiem: 'linking words and conjunctions' },
    chinhta: { ten: 'Sai chính tả', w: .8, luat: 'Từ nào sai một lần thì viết lại ba lần cho quen tay. Để ý chữ đôi (opposite, beginning, accommodation) và đuôi (decrease, increase, government).', moi: null, kiem: 'spelling' }
  };
  var LOAI = { 'Hoà hợp chủ–vị': 'chuvi', 'Thì': 'thi', 'Dạng động từ': 'dongtu', 'Cấu trúc câu': 'cautruc', 'Trật tự từ': 'trattu', 'Dạng từ': 'dangtu', 'Số ít / số nhiều': 'soit', 'Dùng từ': 'dungtu', 'Collocation': 'dungtu', 'Giới từ': 'gioitu', 'Mạo từ': 'maotu', 'Đại từ': 'daitu', 'Liên từ': 'lientu' };
  /* bài Writing chỉ có lời giải thích, không có tên loại lỗi: đoán theo chữ trong lời giải thích, từ rõ tới mơ hồ */
  var DOAN = [[/chính tả/i, 'chinhta'], [/mạo từ/i, 'maotu'], [/giới từ/i, 'gioitu'], [/số nhiều|số ít|đếm được/i, 'soit'], [/hoà hợp|hòa hợp|chủ[ –-]*vị|theo chủ ngữ|chia theo/i, 'chuvi'], [/chia thì|sai thì|thì (quá khứ|hiện tại|tương lai)|quá khứ đơn|hiện tại đơn|hoàn thành/i, 'thi'], [/v-?ing|nguyên mẫu|nguyên thể|phân từ|bị động|dạng động từ/i, 'dongtu'], [/loại từ|từ loại|dạng từ|trạng từ|tính từ/i, 'dangtu'], [/trật tự|thứ tự từ/i, 'trattu'], [/đại từ/i, 'daitu'], [/liên từ|từ nối/i, 'lientu'], [/collocation|dùng từ|cụm từ|từ vựng|kết hợp từ|không tự nhiên/i, 'dungtu'], [/cấu trúc|mệnh đề|câu chạy|ngữ pháp/i, 'cautruc']];
  var chu = function (s) { return String(s || '').toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
  var dem = function (s) { var t = chu(s); return t ? t.split(' ').length : 0; };
  /* phần lõi khác nhau giữa chỗ sai và chỗ sửa: "many people is friendly" / "many people are friendly" -> "is" / "are" */
  function loi(a, b) {
    var x = chu(a).split(' ').filter(Boolean), y = chu(b).split(' ').filter(Boolean), i = 0, j = 0;
    while (i < x.length && i < y.length && x[i] === y[i]) i++;
    while (j < x.length - i && j < y.length - i && x[x.length - 1 - j] === y[y.length - 1 - j]) j++;
    return { a: x.slice(i, x.length - j), b: y.slice(i, y.length - j), tu: i, den: x.length - j, X: x };
  }
  /* câu chứa chỗ sai (tối đa khoảng 24 chữ) */
  function cauChua(doan, tim) {
    var t = String(doan || '').replace(/\s+/g, ' '), f = String(tim || '').replace(/\s+/g, ' ').trim(), i = t.toLowerCase().indexOf(f.toLowerCase()); if (i < 0) return f;
    var a = i, z = i + f.length; while (a > 0 && !/[.?!]/.test(t[a - 1])) a--; while (z < t.length && !/[.?!]/.test(t[z])) z++;
    var tr = t.slice(a, i).trim().split(' ').filter(Boolean), sa = t.slice(i + f.length, z).trim().split(' ').filter(Boolean), con = Math.max(4, 24 - f.split(' ').length);
    if (tr.length + sa.length > con) { var n = Math.min(tr.length, Math.max(Math.floor(con / 2), con - sa.length)); tr = tr.slice(tr.length - n); sa = sa.slice(0, con - n); }
    return (tr.join(' ') + ' ' + t.slice(i, i + f.length) + ' ' + sa.join(' ')).replace(/\s+/g, ' ').trim();
  }
  /* gom: bài Speaking + Writing -> danh sách bài theo thời gian, mỗi bài có lỗi đã xếp nhóm */
  window.NV_GOM = function (noi, viet) {
    var bai = [];
    (noi || []).forEach(function (a) {
      var n = dem(a.transcript); if (n < 12 || !a.createdAt) return;
      bai.push({ at: a.createdAt, id: a.id, ten: a.questionText || '', q: (a.packageId || '') + a.questionId, n: n, k: 'noi', chu: chu(a.transcript), loi: (a.edits || []).filter(function (e) { return e && e.find && LOAI[e.type] && e.status !== 'uncertain' && !e.asrPossible; }).map(function (e) { return { h: LOAI[e.type], a: e.find, b: e.replace || '', vi: e.why || '', cau: cauChua(a.transcript, e.find), at: a.createdAt, k: 'noi' }; }) });
    });
    (viet || []).forEach(function (w) {
      var ed = w.ai && w.ai.edits || [], at = Number(w.submittedAt) || Number(w.ai && w.ai.gradedAt) || 0, v = String(w.submissionText || ''), n = dem(v) || Number(w.wordCount) || 200; if (!w.ai || !at) return;
      bai.push({ at: at, id: w.id, ten: 'Writing', q: 'w' + w.id, n: n, k: 'viet', chu: chu(v), loi: ed.filter(function (e) { return e && e.find && e.kind !== 'better' && e.criterion !== 'ta' && e.criterion !== 'cc'; }).map(function (e) { var h = null; DOAN.some(function (d) { if (d[0].test(e.why || '')) { h = d[1]; return true; } }); return h && { h: h, a: e.find, b: e.replace || '', vi: String(e.why || '').replace(/\s*[—,-]?\s*(gây )?ảnh hưởng.*$/i, ''), cau: v ? cauChua(v, e.find) : e.find, at: at, k: 'viet' }; }).filter(Boolean) });
    });
    return bai.sort(function (a, b) { return a.at - b.at; });
  };
  /* khám: chọn "bệnh". Có 2 kiểu:
     - cặp chữ sai đi sai lại (beside thay vì besides, dư that…): rõ nhất, dễ chữa nhất nên được ưu tiên
     - cả nhóm lỗi (lộn thì, thiếu mạo từ…) cho phần còn lại
     Khỏi, tính từ sau lần mắc cuối:
     - cặp có chữ mang nghĩa (besides): tự dùng đúng chữ đó trong 3 bài khác câu hỏi
     - còn lại: nói thêm 3 chặng không mắc lại; mỗi chặng dài hơn quãng trung bình giữa 2 lần mắc trước đây, để không gọi là khỏi chỉ vì may */
  var DEM = { uh: 1, um: 1, er: 1, ah: 1, erm: 1, hmm: 1, mm: 1, oh: 1 }, THUONG = {}, MO = { dungtu: 1, cautruc: 1 };
  ('a an the is are am was were be been being do does did have has had i you he she it we they them him her me us my your his its our their this that these those to of in on at for with from by as and or but so if because when what which who how can could will would shall should may might must not no yes there here very more most much many some any all one two just also too then than about into out up down over').split(' ').forEach(function (w) { THUONG[w] = 1; });
  function tenCap(a, b) { return !a ? 'Hay thiếu “' + b + '”' : !b ? 'Hay dư “' + a + '”' : 'Nói “' + a + '” thay vì “' + b + '”'; }
  window.NV_KHAM = function (bai, chua) {
    chua = chua || {}; var gan = bai.slice(-40), tuGan = bai.length - gan.length, tong = gan.reduce(function (s, b) { return s + b.n; }, 0) || 1, cap = {}, nhom = {}, X = [];
    bai.forEach(function (b, i) {
      b.loi.forEach(function (e) {
        var c = e.c || (e.c = loi(e.a, e.b)); if (c.a.length && !c.b.length && c.a.every(function (w) { return DEM[w]; })) return;   // chỉ bỏ tiếng ậm ừ: không tính là lỗi
        if (c.a.length && !c.b.length && (c.X[c.tu - 1] === c.a[0] || c.X[c.den] === c.a[c.a.length - 1] || c.a.some(function (w, z) { return z && c.a[z - 1] === w; }))) return;   // nói lặp một chữ: là vấp, không phải lỗi ngữ pháp
        if (!c.a.length && !c.b.length) return; var r = { e: e, i: i, q: b.q }; X.push(r);
        if (c.a.length <= 2 && c.b.length <= 2) { r.k = e.h + '|' + c.a.join(' ') + '>' + c.b.join(' '); (cap[r.k] = cap[r.k] || []).push(r); }
      });
    });
    function xet(id, h, L, them) {
      var G = L.filter(function (r) { return r.i >= tuGan; }), cauKhac = {}, dinh = {}, cuoi = L[L.length - 1].i, ch = chua[id] || null, tien = {}, tuDung = them.dung;
      L.forEach(function (r) { cauKhac[r.q] = 1; }); G.forEach(function (r) { dinh[r.i] = 1; });
      var chang = Math.round(Math.min(400, Math.max(60, 1.2 * tong / Math.max(1, G.length))) / 10) * 10, sach = 0;
      for (var i = cuoi + 1; i < bai.length; i++) { var b = bai[i]; if (h === 'chinhta' && b.k !== 'viet') continue; sach += b.n; if (!tuDung || (' ' + b.chu + ' ').indexOf(' ' + tuDung + ' ') >= 0) tien[b.q] = 1; }
      var t = Math.min(3, Object.keys(tien).length), tai = false; if (!tuDung) t = Math.min(t, Math.floor(sach / chang));
      if (ch && t < 3) { var tr = {}; bai.forEach(function (b, k) { if (b.at <= ch.at || tai) return; if (L.some(function (r) { return r.i === k; })) { if (Object.keys(tr).length >= 3) tai = true; tr = {}; } else if (b.n >= 40) tr[b.q] = 1; }); }
      return Object.assign({ id: id, h: h, L: L.map(function (r) { return r.e; }), n: L.length, gan: G.length, dinh: Object.keys(dinh).length, cau: Object.keys(cauKhac).length, trong: gan.length, tien: t, cach: tuDung ? 'dung' : 'sach', chang: chang, khoi: t >= 3, luc: bai[cuoi] && bai[cuoi].at, chua: ch, taiPhat: tai, kiem: B[h].kiem, moi: B[h].moi }, them);
    }
    var can = bai.length < 15 ? 2 : 3, C1 = [];
    Object.keys(cap).forEach(function (k) {
      var L = cap[k], h = k.split('|')[0], ab = k.slice(h.length + 1).split('>'), q = {}; L.forEach(function (r) { q[r.q] = 1; }); if (L.length < can || Object.keys(q).length < 2) return;
      var tu = ab[1] && ab[1].split(' ').some(function (w) { return w.length > 3 && !THUONG[w]; }) ? ab[1] : '', giai = L.map(function (r) { return String(r.e.vi || '').replace(/^\[[^\]]*\]\s*/, ''); }).filter(Boolean).pop() || '';
      if (!tu && L.filter(function (r) { return r.i >= tuGan; }).length < (bai.length < 15 ? 2 : 4)) return;   // chữ như is, the, a: chỉ tách riêng khi gần đây sai nhiều
      var x = xet('c:' + k, h, L, { kieu: 'cap', ten: tenCap(ab[0], ab[1]), a: ab[0], b: ab[1], dung: tu, luat: (giai ? giai + (/[.!?]$/.test(giai) ? ' ' : '. ') : '') + (MO[h] ? '' : B[h].luat) });
      if (tu && B[h].moi) x.moi = ['Nói 1 tới 3 câu về đời thật của bạn, có dùng “' + ab[1] + '”.'].concat(B[h].moi);
      x.diem = B[h].w * (x.gan / tong * 100) * (.5 + x.dinh / Math.max(1, gan.length)) * 2.6 * (MO[h] ? .8 : 1); C1.push(x); L.forEach(function (r) { r.x = 1; });
    });
    var C2 = Object.keys(B).map(function (h) {
      var L = X.filter(function (r) { return r.e.h === h && !r.x; }); if (!L.length) return null;
      var x = xet('n:' + h, h, L, { kieu: 'nhom', ten: B[h].ten, dung: '', luat: B[h].luat }); x.diem = B[h].w * (x.gan / tong * 100) * (.5 + x.dinh / Math.max(1, gan.length)) * (MO[h] ? .4 : 1); return x;
    }).filter(Boolean);
    var tat = C1.concat(C2), con = tat.filter(function (x) { return !x.khoi && x.gan >= 2 && x.dinh >= 2; }).sort(function (a, b) { return b.diem - a.diem; }), chon = [], mo = 0, theo = {};
    con.forEach(function (x) { if (chon.length >= 3) return; if (MO[x.h] && x.kieu === 'nhom' && mo++) return; if ((theo[x.h] = (theo[x.h] || 0) + 1) > 2) return; chon.push(x); });
    con.forEach(function (x) { if (chon.indexOf(x) < 0) chon.push(x); });
    return { benh: chon, khoi: tat.filter(function (x) { return x.khoi && x.n >= 4 && x.cau >= 3; }).sort(function (a, b) { return (b.kieu === 'cap') - (a.kieu === 'cap') || b.luc - a.luc; }).slice(0, 8), it: tat.filter(function (x) { return !x.khoi && x.gan >= 1 && chon.indexOf(x) < 0; }) };
  };
  window.NV_CHU = { chu: chu, dem: dem, loi: loi };
})();
