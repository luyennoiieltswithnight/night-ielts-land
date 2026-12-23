/* Night IELTS — benh-an-luat.js: các nhóm lỗi của Bệnh án lỗi (tên, cách nhớ, câu gợi nói để tập) + cách gom lỗi từ bài Speaking / Writing đã chấm. Không gọi AI. */
(function () {
  var B = window.NV_BENH = {
    chuvi: { ten: 'Quên chia động từ theo chủ ngữ', w: 1.2, luat: 'He, she, it hay một danh từ số ít thì động từ có s: my mom works, the city has. Nhiều người, nhiều thứ thì dùng are, have, were.', moi: ['Kể một người trong nhà bạn sáng nào cũng làm những gì.', 'Tả khu bạn ở: có những gì, người ở đó thế nào.', 'Kể một thầy cô dạy bạn: thầy cô đó hay làm gì trong lớp.'], kiem: 'subject-verb agreement' },
    thi: { ten: 'Lộn thì', w: 1.25, luat: 'Chuyện đã xong thì dùng quá khứ: went, was, had. Thói quen thì dùng hiện tại. Bắt đầu từ trước và giờ vẫn còn thì dùng have lived, have been.', moi: ['Kể hôm qua bạn làm gì từ chiều tới tối.', 'Kể một việc bạn bắt đầu từ mấy năm trước và giờ vẫn làm.', 'Kể lần gần nhất bạn đi chơi xa.'], kiem: 'verb tenses' },
    dongtu: { ten: 'Động từ sai dạng', w: 1.2, luat: 'Sau to, can, should, will là động từ gốc. Sau enjoy, avoid và sau giới từ (in, of, for) là V-ing. Bị động là be cộng V3.', moi: ['Nói hai việc bạn thích làm và một việc bạn phải làm cuối tuần này.', 'Khuyên một người mới tới thành phố của bạn nên làm gì.', 'Nói một thứ được làm ra ở quê bạn.'], kiem: 'verb forms: infinitive, -ing form, participle, passive' },
    cautruc: { ten: 'Câu gãy, thiếu hoặc thừa thành phần', w: 1.3, luat: 'Mỗi câu cần đủ ai và làm gì. Câu dài quá thì chặt làm hai. Bí thì mở bằng There is, The thing is, What I like is.', moi: ['Nói vì sao bạn thích hoặc không thích chỗ bạn đang sống.', 'Kể một chuyện vui hồi đi học, nói bằng ba câu ngắn.', 'Nói một thứ bạn muốn đổi ở trường hoặc chỗ làm.'], kiem: 'complete, well-formed sentence structure' },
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
      bai.push({ at: a.createdAt, id: a.id, ten: a.questionText || '', q: (a.packageId || '') + a.questionId, n: n, k: 'noi', loi: (a.edits || []).filter(function (e) { return e && e.find && LOAI[e.type] && e.status !== 'uncertain' && !e.asrPossible; }).map(function (e) { return { h: LOAI[e.type], a: e.find, b: e.replace || '', vi: e.why || '', cau: cauChua(a.transcript, e.find), at: a.createdAt, k: 'noi' }; }) });
    });
    (viet || []).forEach(function (w) {
      var ed = w.ai && w.ai.edits || [], at = Number(w.submittedAt) || Number(w.ai && w.ai.gradedAt) || 0, v = String(w.submissionText || ''), n = dem(v) || Number(w.wordCount) || 200; if (!w.ai || !at) return;
      bai.push({ at: at, id: w.id, ten: 'Writing', q: 'w' + w.id, n: n, k: 'viet', loi: ed.filter(function (e) { return e && e.find && e.kind !== 'better' && e.criterion !== 'ta' && e.criterion !== 'cc'; }).map(function (e) { var h = null; DOAN.some(function (d) { if (d[0].test(e.why || '')) { h = d[1]; return true; } }); return h && { h: h, a: e.find, b: e.replace || '', vi: String(e.why || '').replace(/\s*[—,-]?\s*(gây )?ảnh hưởng.*$/i, ''), cau: v ? cauChua(v, e.find) : e.find, at: at, k: 'viet' }; }).filter(Boolean) });
    });
    return bai.sort(function (a, b) { return a.at - b.at; });
  };
  /* khám: xếp hạng nhóm lỗi, trạng thái từng nhóm */
  window.NV_KHAM = function (bai, chua) {
    var gan = bai.slice(-40), tong = gan.reduce(function (s, b) { return s + b.n; }, 0) || 1, R = {};
    Object.keys(B).forEach(function (h) {
      var laViet = h === 'chinhta', ds = bai.filter(function (b) { return laViet ? b.k === 'viet' : true; }), L = [], dinh = 0, soGan = 0, cap = {};
      ds.forEach(function (b) { b.loi.forEach(function (e) { if (e.h === h) L.push(e); }); });
      gan.forEach(function (b) { var c = b.loi.filter(function (e) { return e.h === h; }).length; if (c) dinh++; soGan += c; });
      if (!L.length) return;
      L.forEach(function (e) { var c = loi(e.a, e.b), k = c.a.length <= 3 && c.b.length <= 3 && (c.a.length || c.b.length) ? (c.a.join(' ') || '(thiếu)') + ' → ' + (c.b.join(' ') || '(bỏ)') : ''; if (k) (cap[k] = cap[k] || []).push(e); });
      var hay = Object.keys(cap).map(function (k) { return { k: k, n: cap[k].length, e: cap[k] }; }).filter(function (x) { return x.n >= 2; }).sort(function (a, b) { return b.n - a.n; });
      /* chuỗi bài sạch: 3 bài khác câu hỏi, mỗi bài từ 40 chữ, liên tiếp không còn lỗi này */
      var sach = {}, khoiLuc = 0, taiPhat = false, tung = 0;
      ds.forEach(function (b) { var c = b.loi.filter(function (e) { return e.h === h; }).length; if (c) { if (khoiLuc) { taiPhat = true; } khoiLuc = 0; sach = {}; tung += 1; } else if (b.n >= 40 || laViet) { sach[b.q] = 1; if (tung >= 3 && Object.keys(sach).length >= 3 && !khoiLuc) khoiLuc = b.at; } });
      var s3 = Math.min(3, Object.keys(sach).length);
      R[h] = { h: h, n: L.length, gan: soGan, dinh: dinh, trong: gan.length, L: L, hay: hay, sach: s3, tung: tung, khoi: !!khoiLuc, khoiLuc: khoiLuc, taiPhat: taiPhat && !khoiLuc, chua: chua && chua[h] || null, diem: B[h].w * (soGan / tong * 100) * (.5 + dinh / Math.max(1, gan.length)) };
    });
    var tat = Object.keys(R).map(function (k) { return R[k]; });
    var benh = tat.filter(function (x) { return !x.khoi && x.gan >= 2 && x.dinh >= 2; }).sort(function (a, b) { return b.diem - a.diem; });
    return { benh: benh, khoi: tat.filter(function (x) { return x.khoi; }).sort(function (a, b) { return b.khoiLuc - a.khoiLuc; }), it: tat.filter(function (x) { return !x.khoi && benh.indexOf(x) < 0; }) };
  };
  window.NV_CHU = { chu: chu, dem: dem, loi: loi };
})();
