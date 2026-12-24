/* Night IELTS — bay-rl.js (24/12/2026): Bệnh án Reading, Listening. Đọc các lần làm đề đã lưu (testAttempts), xếp từng câu sai vào một loại bẫy,
   rồi lấy 5 câu cùng loại bẫy ở đề khác cho làm tiếp. Xếp loại và chọn câu chạy ngay trên máy theo bay.json (tools/bay/dung.py), không gọi AI.
   Nội dung câu hỏi lấy thẳng từ trang đề lúc cần. AI chỉ dùng khi bấm "Giải thích kỹ hơn"; bài nghe đọc bằng giọng máy của web.
   Dữ liệu: errCase/<uid>.bay = { <loại>: { n, at, dung, tong } }, .bayXem = các câu đã luyện. */
(function () {
  'use strict';
  const NK = window.NK, esc = NK.esc, $ = NK.$, $$ = NK.$$;
  /* [tên, vì sao mắc, 3 bước tránh, đoạn tả ngắn khi chốt đáp án] */
  const R = {
    fng: ['Lẫn FALSE với NOT GIVEN', 'FALSE là bài có nói tới ý đó và nói ngược lại. NOT GIVEN là bài không nói tới ý đó, dù có nhắc chủ đề.', ['Tìm câu trong bài nói về đúng người hoặc vật trong câu hỏi.', 'Tự hỏi: câu này có làm câu hỏi thành sai không?', 'Có thì chọn FALSE. Chưa đủ để kết luận thì chọn NOT GIVEN.']],
    suy: ['Tự suy thêm ý bài không nói', 'Câu hỏi nghe hợp lý hoặc đúng ngoài đời nên mình chọn TRUE, trong khi bài không viết ý đó.', ['Quên hết những gì mình biết về chủ đề.', 'Đặt tay vào câu trong bài chứng minh cho câu hỏi.', 'Không chỉ được câu nào thì chọn NOT GIVEN.']],
    chu: ['Thấy chữ giống trong bài là chọn', 'Đáp án sai thường mượn nguyên chữ trong bài rồi đổi ý đi một chút. Đáp án đúng lại hay viết bằng chữ khác.', ['Đáp án chép y chữ trong bài thì nghi ngờ trước.', 'Đọc trọn câu chứa chữ đó, để ý not, only, all, before, after và so sánh hơn.', 'Nói lại ý câu đó bằng tiếng Việt rồi mới so với đáp án.']],
    viet: ['Không nhận ra ý viết lại bằng chữ khác', 'Đề hỏi bằng một chữ, bài viết bằng chữ khác cùng nghĩa. Dò đúng mặt chữ thì không thấy.', ['Gạch chữ khoá trong câu hỏi, nghĩ sẵn một hai cách nói khác.', 'Dò theo nghĩa, đừng dò theo mặt chữ.', 'Làm xong, ghi lại cặp chữ vừa gặp: chữ trong đề và chữ trong bài.']],
    ychinh: ['Lấy chi tiết làm ý chính của đoạn', 'Heading sai hay nhắc đúng một chi tiết có thật trong đoạn. Heading đúng phải trùm được cả đoạn.', ['Đọc câu đầu và câu cuối của đoạn trước.', 'Tự đặt tên cho đoạn bằng 4 tới 6 chữ tiếng Việt.', 'Heading nào chỉ khớp một câu trong đoạn thì bỏ.']],
    doan: ['Tìm sai đoạn chứa thông tin', 'Dạng này hỏi một chi tiết nằm ở đoạn nào. Chi tiết luôn được viết bằng chữ khác, và câu hỏi không theo thứ tự bài.', ['Để dạng này làm sau cùng, khi đã đọc qua cả bài.', 'Để ý loại thông tin đề hỏi: a reason, an example, a comparison, a reference to.', 'Tìm đoạn có đúng loại thông tin đó rồi mới so chủ đề.']],
    nguoi: ['Gán nhầm người với ý kiến', 'Nhiều người được nhắc gần nhau, và ý kiến thường nằm cách tên người nói một hai câu.', ['Khoanh mọi chỗ có tên người trước khi đọc câu hỏi.', 'Đọc cả câu trước và câu sau mỗi cái tên, xem he, she, they là ai.', 'Xem đề có cho chọn một người nhiều lần không.']],
    noi: ['Nối sai nửa sau của câu', 'Nửa sau nào ghép vào cũng xuôi ngữ pháp, nên thấy hợp tai là chọn.', ['Đọc nửa đầu, tìm chỗ nói về nó trong bài.', 'Đoán nửa sau theo bài rồi mới nhìn các lựa chọn.', 'Bỏ những lựa chọn đúng ngữ pháp nhưng bài không nói.']],
    dang: ['Sai số ít, số nhiều hoặc dạng chữ', 'Đã tìm đúng chữ nhưng chép thiếu s, ed hoặc đổi sang dạng khác.', ['Chép y nguyên chữ trong bài, không tự đổi.', 'Nhìn chữ đứng trước chỗ trống: a, an thì số ít; many, several thì số nhiều.', 'Dành một phút cuối giờ rà lại đuôi s.']],
    chinhta: ['Chép sai chính tả', 'Sai một chữ cái là mất điểm, dù đã tìm ra đúng chữ.', ['Chữ nằm sẵn trong bài, chép từng cụm 3 tới 4 chữ cái.', 'Chép xong nhìn lại một lần.', 'Chữ nào hay sai thì cho vào Vườn từ vựng để gõ lại.']],
    thua: ['Viết thừa chữ so với đề cho', 'Đề ghi ONE WORD ONLY mà điền hai chữ là sai, kể cả khi có chữ đúng trong đó.', ['Khoanh giới hạn số chữ ngay khi mở đề.', 'Điền xong đọc lại cả câu, chữ nào đã có sẵn trong câu thì bỏ.', 'Mạo từ a, an, the cũng tính là một chữ.']],
    nham: ['Điền nhầm chữ', 'Thường là tìm đúng đoạn nhưng lấy chữ đứng gần đó, hoặc chữ không hợp với chỗ trống.', ['Đoán trước chỗ trống cần danh từ, động từ hay tính từ.', 'Tìm câu trong bài cùng ý với cả dòng, không chỉ một chữ.', 'Điền xong đọc lại cả dòng, có nghĩa mới chốt.']],
    trong: ['Bỏ trống', 'Trả lời sai không bị trừ điểm, còn bỏ trống thì chắc chắn mất.', ['Câu nào quá 90 giây thì đoán, đánh dấu rồi đi tiếp.', 'Passage 1 tối đa 17 phút, passage 2 tối đa 20 phút.', 'Còn một phút cuối thì điền hết mọi ô.']] };
  const L = {
    chu: ['Nghe thấy chữ nào là chọn chữ đó', 'Người nói thường nhắc tới cả ba đáp án. Đáp án sai thì nghe y nguyên, đáp án đúng hay được nói bằng chữ khác.', ['Đọc các đáp án trước khi audio chạy, gạch chỗ khác nhau giữa chúng.', 'Nghe thấy một đáp án thì khoan chọn, đợi xem có but, actually, in the end không.', 'Chọn theo ý cả câu, không theo một chữ.']],
    viet: ['Không nhận ra ý nói bằng chữ khác', 'Đề viết một kiểu, người nói nói một kiểu khác cùng nghĩa, nên nghe trôi qua luôn.', ['Đọc câu hỏi, nghĩ sẵn một hai cách nói khác của chữ khoá.', 'Nghe lấy ý, đừng chờ đúng chữ trong đề.', 'Làm xong, mở transcript ghi lại cặp chữ vừa gặp.']],
    noi: ['Nối sai ý với người hoặc mục', 'Các mục được nói liền nhau, chậm một nhịp là lệch cả dãy.', ['Câu hỏi đi theo thứ tự người nói, còn các lựa chọn thì không.', 'Nghe tên mục mới là chuyển ngay sang câu mới, bỏ câu cũ nếu lỡ.', 'Viết tắt ý nghe được cạnh câu rồi mới tìm lựa chọn khớp.']],
    bando: ['Lạc trên bản đồ', 'Lỡ một chỗ rẽ là trượt luôn mấy câu sau.', ['Tìm điểm xuất phát và hướng đi trước khi nghe.', 'Đặt ngón tay lên bản đồ, đi theo lời người nói.', 'Thuộc nhóm chữ chỉ chỗ: opposite, next to, beyond, at the far end, on the corner.']],
    dang: ['Nghe sót s, ed ở cuối chữ', 'Âm cuối nói rất nhẹ. Nghe ra chữ rồi nhưng thiếu s hoặc ed vẫn tính sai.', ['Nhìn dòng đề đoán trước: cần số ít hay số nhiều.', 'Nghe chữ đứng trước: some, many, two thì chữ sau có s.', 'Hết phần thì đọc lại cả dòng, sai ngữ pháp là thiếu đuôi.']],
    so: ['Nghe nhầm số, giờ, ngày, mã', 'Số nói nhanh, đuôi teen và ty na ná nhau, và người nói hay sửa lại số vừa nói.', ['Đoán trước ô cần loại số gì: tiền, giờ, ngày hay số điện thoại.', 'Teen nhấn cuối, ty nhấn đầu: thirTEEN khác THIRty.', 'Nghe hết câu rồi mới chốt, phòng khi người nói đổi số.']],
    chinhta: ['Nghe ra nhưng viết sai chính tả', 'Đã nghe đúng chữ, mất điểm vì sai một hai chữ cái.', ['Tên riêng khó thường được đánh vần, chép đúng từng chữ cái.', 'Gom chữ hay sai vào Vườn từ vựng, nghe rồi gõ lại.', 'Cuối giờ có thời gian rà lại, nhìn mặt chữ lần nữa.']],
    thua: ['Viết thừa chữ so với đề cho', 'Đề ghi ONE WORD mà viết hai chữ là sai, kể cả khi có chữ đúng trong đó.', ['Khoanh giới hạn số chữ của từng nhóm câu.', 'Điền xong đọc lại cả dòng, chữ nào đề đã cho sẵn thì bỏ.', 'Mạo từ a, an, the cũng tính là một chữ.']],
    nham: ['Nghe thành chữ khác', 'Nghe được âm nhưng đoán ra chữ khác, hoặc bắt nhầm chữ đứng gần đó.', ['Đoán trước loại chữ cần điền, chữ nghe được phải hợp nghĩa cả dòng.', 'Nghe chữ khoá đứng ngay trước chỗ trống để biết sắp tới đáp án.', 'Mở lại đúng câu đó, nghe tới khi ra từng chữ.']],
    trong: ['Lỡ nhịp nên bỏ trống', 'Mải nghĩ câu vừa lỡ thì lỡ luôn câu kế.', ['Lỡ một câu thì bỏ luôn, nhìn ngay câu kế.', 'Luôn để mắt ở hai câu liền nhau.', 'Cuối mỗi phần đoán và điền hết ô trống.']] };
  const BAY = id => (id[0] === 'l' ? L : R)[id.slice(2)];

  /* ---------- so đáp án ---------- */
  const chuan = s => String(s == null ? '' : s).toUpperCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/[.;:!?]+$/, '').trim(), sat = s => s.replace(/[\s,.\-:£$€]/g, '');
  const dangs = a => { const r = []; String(a).split(/\s*\|\s*|\s+\/\s+|\/|\s+OR\s+/i).forEach(x => [x.replace(/\(([^)]*)\)/g, '$1'), x.replace(/\([^)]*\)/g, '')].forEach(v => { v = chuan(v); if (v && r.indexOf(v) < 0) r.push(v); })); return r; };
  const khop = (u, a) => { u = chuan(u); return !!u && dangs(a).some(v => v === u || sat(v) === sat(u)); };
  const gon = w => { w = w.toLowerCase().replace(/[^a-z0-9]/g, ''); const d = ['ings', 'ing', 'ies', 'ied', 'es', 'ed', 's', 'd', 'ly', 'er', 'y', 'e']; for (const x of d) if (w.endsWith(x) && w.length - x.length >= 3) return w.slice(0, -x.length); return w; };
  function lech(a, b) { const m = a.length, n = b.length; if (Math.abs(m - n) > 3) return 9; let p = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
  function dien(u, a, them) {   // câu điền sai vì sao
    u = chuan(u); const D = dangs(a), tu = u.split(' ');
    if (D.some(v => (' ' + u + ' ').indexOf(' ' + v + ' ') >= 0 && tu.length > v.split(' ').length)) return 'thua';
    if (D.some(v => v.split(' ').map(gon).join(' ') === tu.map(gon).join(' '))) return 'dang';
    if (/\d/.test(a) || (/\d/.test(u) && /\d|HUNDRED|THOUSAND|TEEN|TY\b/.test(D.join(' ')))) return 'so';
    if (D.some(v => { const k = lech(u, v); return v.length >= 4 && k <= (v.length >= 7 ? 2 : 1); })) return 'chinhta';
    return 'nham';
  }
  /* E = [loại, đáp án, phần, thêm]; trả về bẫy câu này có thể gài (gai) và bẫy đã dính (dinh) */
  const tach = x => { const y = x.split('~'); return [y[0], y[1] || '', +y[2] || 1, y[3] || '']; };
  function xet(E, u, nghe, nhom) {
    const [t, a, , th] = E, p = nghe ? 'l_' : 'r_', trong = !chuan(u); let gai = [], dinh = null;
    if (t === 'f') { const k = { TRUE: 'T', YES: 'T', FALSE: 'F', NO: 'F', 'NOT GIVEN': 'N' }[chuan(u)] || chuan(u)[0]; gai = a === 'N' ? ['fng', 'suy'] : a === 'F' ? ['fng', 'chu'] : ['viet']; if (!trong && k !== a) dinh = a === 'N' ? (k === 'F' ? 'fng' : 'suy') : a === 'F' ? (k === 'N' ? 'fng' : 'chu') : 'viet'; }
    else if (t === 'm' || t === 'u') { const co = th.replace('*', ''); gai = co ? ['chu', 'viet'] : ['viet']; if (!trong && !khop(u, a)) { const ch = chuan(u).split(/[^A-Z]+/).filter(x => x && nhom.indexOf(x) < 0); dinh = ch.some(x => co.indexOf(x) >= 0) ? 'chu' : 'viet'; } }
    else if (t === 'x') { gai = ['nham', 'dang', 'chinhta', 'thua']; if (/\d/.test(a)) gai.push('so'); if (!trong && !khop(u, a)) dinh = dien(u, a, th); }
    else { const k = t === 'h' ? 'ychinh' : t === 'g' ? 'doan' : t === 'w' ? 'viet' : t === 'p' ? 'bando' : th === 'n' && !nghe ? 'nguoi' : 'noi'; gai = [k]; if (!trong && !khop(u, a)) dinh = k; }
    gai.push('trong'); if (trong) dinh = 'trong';
    const ton = x => (nghe ? L : R)[x] ? x : 'nham';   // Reading không có mục riêng cho số: tính vào "điền nhầm chữ"
    return { gai: Array.from(new Set(gai.map(ton))).map(x => p + x), dinh: dinh && p + ton(dinh) };
  }

  /* ---------- gom các lần làm đề ---------- */
  const duong = p => String(p || '').replace(/^\/+/, '').replace(/^.*?(luyen-doc|listening|reading)\//, '$1/').replace(/\.html.*$/, '');
  function gom(lan, MUC) {
    const C = [], da = {}; let boQua = 0;
    lan.slice().sort((a, b) => (a.at || 0) - (b.at || 0)).forEach(x => {
      const p = duong(x.path), M = MUC[p]; if (!M || !Array.isArray(x.ans)) return; const nghe = p.indexOf('listening') === 0, tu = x.from || 1, cau = [];
      x.ans.forEach((u, i) => { const n = tu + i; if (!M[n - 1]) return; const E = tach(M[n - 1]); let nhom = []; if (E[0] === 'u') { let z = n - 1; while (z > 0 && M[z - 1][0] === 'u') z--; for (; z < M.length && M[z][0] === 'u'; z++) nhom.push(tach(M[z])[1]); } const k = xet(E, u, nghe, nhom); cau.push({ n, u: String(u || ''), a: E[1], t: E[0], yn: E[0] === 'f' && E[3] === 'y', sec: E[2], at: x.at || 0, p, id: x.id, nghe, gai: k.gai, dinh: k.dinh }); });
      const dung = cau.filter(c => !c.dinh).length; if (Math.abs(dung - (x.score || 0)) > 3) { boQua++; return; }   // đề đã được soạn lại sau lần làm này: không tính
      const phan = {}; cau.forEach(c => { const g = phan[c.sec] = phan[c.sec] || [0, 0]; g[1]++; if (c.dinh !== (nghe ? 'l_trong' : 'r_trong')) g[0]++; });
      cau.forEach(c => { if (phan[c.sec][0] < phan[c.sec][1] * .5) return; const k = p + '#' + c.n; if (da[k]) return; da[k] = 1; C.push(c); });   // phần chưa làm thì bỏ; làm lại đề cũ chỉ tính lần đầu
    });
    return { C, boQua };
  }
  function kham(C, luu) {
    const B = {}, moi = C.slice(-400); C.forEach(c => c.gai.forEach(g => { const b = B[g] = B[g] || { id: g, ten: BAY(g)[0], L: [], tong: 0, so: 0, gan: 0, trongGan: 0 }; b.tong++; b.L.push(c); if (c.dinh === g) { b.so++; b.luc = c.at; } }));
    moi.forEach(c => c.gai.forEach(g => { B[g].trongGan++; if (c.dinh === g) B[g].gan++; }));
    const R2 = Object.values(B).filter(b => b.so >= 2); R2.forEach(b => { b.ty = b.gan / Math.max(1, b.trongGan); b.sau = b.L.length - 1 - b.L.map(c => c.dinh === b.id).lastIndexOf(true); b.khoi = b.sau >= (/_(trong|nham|dang|chinhta|thua)$/.test(b.id) ? 40 : 12); b.chua = (luu || {})[b.id]; b.diem = b.gan * (.45 + b.ty) * (/_(trong)$/.test(b.id) ? .8 : 1); });
    return { benh: R2.filter(b => !b.khoi && b.gan >= 2).sort((a, b) => b.diem - a.diem), khoi: R2.filter(b => b.khoi).sort((a, b) => b.luc - a.luc) };
  }

  /* ---------- lấy nội dung từ trang đề ---------- */
  const KHO = {};
  function ngoac(s, i) { let d = 0, q = '', e = false; for (let j = i; j < s.length; j++) { const c = s[j]; if (q) { if (e) e = false; else if (c === '\\') e = true; else if (c === q) q = ''; continue; } if (c === '"' || c === "'" || c === '`') q = c; else if (c === '[' || c === '{') d++; else if (c === ']' || c === '}') { if (!--d) return s.slice(i, j + 1); } } return '[]'; }
  function trang(p) {
    return KHO[p] || (KHO[p] = fetch('/' + p + '.html').then(r => { if (!r.ok) throw new Error('Không mở được đề'); return r.text(); }).then(h => {
      const m = h.match(/questionsData\s*=\s*(?=\[)/), D = JSON.parse(ngoac(h, m.index + m[0].length)), cau = []; let n = 0;
      D.forEach((P, i) => P.forEach(g => g.questions.forEach((q, k) => { n++; cau[n] = { n, q, g, k, sec: i + 1 }; })));
      return { p, cau, doc: new DOMParser().parseFromString(h, 'text/html') };
    }).catch(e => { delete KHO[p]; throw e; }));
  }
  const tenDe = p => { let m = p.match(/^luyen-doc\/de\/([cr])(\d+)t(\d+)$/); if (m) return 'Reading ' + (m[1] === 'r' ? 'VOL ' : '') + m[2] + ', đề ' + m[3]; if ((m = p.match(/^listening\/nv\/(cam|real)(\d+)-test(\d+)$/))) return 'Night Listening ' + (m[1] === 'real' ? 12 : m[2] - 9) + ', test ' + (m[2] === '12' ? m[3] - 4 : m[3]); m = p.match(/^(\w+)\/(cam|real)(\d+)\/test(\d+)$/); return m ? (m[1] === 'reading' ? 'Reading ' : 'Listening ') + (m[2] === 'real' ? 'VOL ' : '') + m[3] + ', test ' + m[4] : p.indexOf('listening') === 0 ? 'Listening' : 'Reading'; };
  const LO = /_{2,}|\.{4,}|…+/g, sach = t => { const d = document.createElement('div'); d.innerHTML = String(t || '').replace(/<br\s*\/?>/gi, '\n'); return d.textContent; };
  function dong(c) {   // dòng đề có đúng chỗ trống cần điền
    const g = c.g, q = c.q; let k = 0, r = null;
    const thu = (t, truoc) => { const m = (t.match(LO) || []).length; if (r == null && c.k < k + m) { let z = k - 1; t = t.replace(LO, () => ++z === c.k ? '\u0001' : '(…)'); if (t.length > 190) t = t.split(/(?<=[.!?])\s+/).find(x => x.indexOf('\u0001') >= 0) || t; r = (truoc ? truoc + ': ' : '') + t.trim(); } k += m; };
    if (g.notesTemplate) sach(g.notesTemplate).split('\n').forEach(x => thu(x));
    else if (g.tableRows) g.tableRows.forEach(row => row.forEach((o, i) => sach(o).split('\n').forEach(x => thu(x, i ? [sach(row[0]).replace(LO, '(…)').split('\n')[0], (g.tableColumns || [])[i]].filter(Boolean).map(sach).join(', ') : ''))));
    if (r == null && q.pre != null) r = q.pre + ' \u0001 ' + (q.post || '');
    if (r == null) { r = sach(q.text); r = r.search(LO) >= 0 ? r.replace(LO, '\u0001') : r + ' \u0001'; }
    return esc(r).replace('\u0001', '<span class="lo"></span>').replace(/^[•\-–]\s*/, '');
  }
  const nn = (T, c) => T.doc.getElementById('loc-' + c.n), chuP = x => { const p = x.closest ? x.closest('p,li,td') : null; return p || x; };
  function ve1(p, n) {   // đoạn văn, chỗ chứa đáp án bọc <mark> (chỉ tô sau khi trả lời)
    const d = p.cloneNode(true); d.querySelectorAll('[id^="loc-"]').forEach(s => { const m = s.id === 'loc-' + n ? document.createElement('mark') : null; if (m) { while (s.firstChild) m.appendChild(s.firstChild); s.replaceWith(m); } else { while (s.firstChild) s.parentNode.insertBefore(s.firstChild, s); s.remove(); } });
    return '<p>' + d.innerHTML.replace(/<(?!\/?(mark|b|i|em|strong)\b)[^>]*>/gi, '').replace(/<(b|i|em|strong)\b[^>]*>/gi, '<$1>') + '</p>';
  }
  function doanNghe(T, c, rong) {   // cắt lời thoại quanh câu chứa đáp án
    const L2 = []; let mo = false;
    T.doc.querySelectorAll('#passage-' + c.sec + '-text p').forEach(p => {
      const d = p.cloneNode(true), s = d.querySelector('#loc-' + c.n); if (s) { s.prepend('\u0002'); s.append('\u0003'); } let t = d.textContent.replace(/\s+/g, ' ').trim(), ai = '';
      const m = t.match(/^([A-Z][A-Za-z .'’\-]{0,28}):\s+/); if (m && m[1].split(' ').length < 5) { ai = m[1].trim(); t = t.slice(m[0].length); }
      t.split(/(?<=[.?!][\u0003"”']?)\s+(?=[\u0002"“'(]?[A-Z0-9])/).forEach(x => { const a = mo || x.indexOf('\u0002') >= 0; if (x.indexOf('\u0002') >= 0) mo = true; if (x.indexOf('\u0003') >= 0) mo = false; x = x.trim(); if (x) L2.push({ ai, s: x, bc: a }); });
    });
    const i = L2.findIndex(x => x.bc); if (i < 0) return null; let z = i; while (z + 1 < L2.length && L2[z + 1].bc) z++; const dem = x => x.s.split(' ').length; let a = i, w = 0; while (a > 0 && w < (rong ? 75 : 38)) w += dem(L2[--a]); let b = z; w = 0; while (b + 1 < L2.length && w < (rong ? 34 : 14)) w += dem(L2[++b]);
    return L2.slice(a, b + 1);
  }

  /* ---------- đọc đoạn nghe bằng giọng máy, mỗi người một giọng ---------- */
  const NU = /WOMAN|GIRL|LADY|MRS|\bMS\b|MISS|MUM|MOTHER|SISTER|WAITRESS|FEMALE/i, NAM = /\bMAN\b|BOY|\bMR\b|DAD|FATHER|BROTHER|WAITER|MALE/i, TIENG = {}; let AU = null;
  const lay = (t, v) => TIENG[v + t] || (TIENG[v + t] = NightPlan.tts(t, v).then(u => typeof u === 'string' && !/^(blob|data|http)/.test(u) ? 'data:audio/mp3;base64,' + u : u).catch(e => { delete TIENG[v + t]; throw e; }));
  function bangNghe(L2) {
    const G = []; L2.forEach(x => { const s = x.s.replace(/[\u0002\u0003]/g, ''), g = G[G.length - 1]; if (g && g.ai === x.ai && g.s.length + s.length < 300) g.s += ' ' + s; else G.push({ ai: x.ai, s }); });
    const ten = [], gi = {}; G.forEach(g => { if (ten.indexOf(g.ai) < 0) ten.push(g.ai); }); ten.forEach((t, i) => { gi[t] = NU.test(t) && !/\bMAN\b/.test(t) ? (i % 2 ? 'us-f' : 'gb-f') : NAM.test(t) ? (i % 2 ? 'us-m' : 'gb-m') : ['gb-f', 'us-m', 'us-f', 'gb-m'][i % 4]; });
    G.forEach(g => { g.v = gi[g.ai]; }); return G;
  }
  function phat(G, dg) {   // dg(trạng thái: 'tai' | 'chay' | 'het' | 'loi')
    dung(); const a = AU = AU || new Audio(); let k = 0, huy = false; phat.huy = () => { huy = true; a.onended = null; a.pause(); };
    try { a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; const p = a.play(); p && p.catch(() => {}); } catch (e) {}
    dg('tai'); G.slice(1).forEach(g => lay(g.s, g.v).catch(() => {}));
    const tiep = async () => { if (huy) return; if (k >= G.length) return dg('het'); try { const u = await lay(G[k].s, G[k].v); if (huy) return; k++; a.src = u; a.onended = tiep; await a.play(); dg('chay'); } catch (e) { if (!huy) dg('loi'); } };
    tiep();
  }
  const dung = () => { if (phat.huy) phat.huy(); phat.huy = null; };

  /* ---------- chọn 5 câu cùng bẫy ---------- */
  function chon(id, MUC, C, xem) {
    const nghe = id[0] === 'l', b = id.slice(2), da = {}, daXem = {}; C.forEach(c => { da[c.p] = 1; }); (xem || []).forEach(x => { daXem[x] = 1; });
    const hop = E => { const [t, a, , th] = E, d1 = dangs(a)[0] || '';
      if (nghe) return b === 'chu' ? t === 'm' && !!th.replace('*', '') : b === 'viet' ? t === 'm' && th.indexOf('*') >= 0 : b === 'noi' ? t === 'l' : b === 'so' ? t === 'x' && /\d/.test(a) : b === 'dang' ? t === 'x' && /(S|ED)$/.test(d1) && !/SS$|\d/.test(d1) : b === 'chinhta' ? t === 'x' && d1.length >= 7 && !/\d/.test(a) : b === 'thua' ? t === 'x' && th === '1' && !/\d/.test(a) : t === 'x' && !/\d/.test(a);
      return b === 'fng' ? t === 'f' && a !== 'T' : b === 'suy' ? t === 'f' && a === 'N' : b === 'chu' ? (t === 'f' && a === 'F') || (t === 'm' && !!th.replace('*', '')) : b === 'viet' ? (t === 'f' && a === 'T') || (t === 'm' && th.indexOf('*') >= 0) : b === 'ychinh' ? t === 'h' : b === 'doan' ? t === 'g' : b === 'nguoi' ? t === 'l' && th === 'n' : b === 'noi' ? t === 'l' && th !== 'n' : b === 'dang' ? t === 'x' && /(S|ED|ING)$/.test(d1) && !/SS$/.test(d1) : b === 'chinhta' ? t === 'x' && d1.length >= 7 : t === 'x' && !/\d/.test(a); };
    const xen = nghe || !/^(fng|suy|chu|viet)$/.test(b) ? null : E => E[0] === 'f' && E[1] === (b === 'viet' ? 'N' : 'T');   // xen câu đáp án khác để không đoán mò được
    const DE = Object.keys(MUC).filter(p => nghe ? /^listening\/nv\/cam/.test(p) : /^luyen-doc\/de\/c/.test(p)).map(p => { const M = MUC[p].map(tach), A = [], X = []; M.forEach((E, i) => { if (daXem[p + '#' + (i + 1)]) return; if (hop(E)) A.push(i + 1); else if (xen && xen(E)) X.push(i + 1); }); return { p, A, X, r: Math.random() + (da[p] ? 2 : 0) }; }).filter(d => d.A.length >= 2).sort((x, y) => x.r - y.r);
    const tron = a => a.sort(() => Math.random() - .5), Q = [], can = xen ? 3 : 5; let nX = xen ? 2 : 0;
    for (const d of DE.slice(0, 5)) { tron(d.A).slice(0, 3).forEach(n => { if (Q.filter(q => !q.x).length < can) Q.push({ p: d.p, n }); }); if (nX) tron(d.X).slice(0, 1).forEach(n => { nX--; Q.push({ p: d.p, n, x: 1 }); }); if (Q.length >= 5) break; }
    return tron(Q).slice(0, 5);
  }

  /* ---------- giao diện ---------- */
  const S = { mo: false }; let o = null;
  const luc = t => { const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'hôm nay' : d === 1 ? 'hôm qua' : d < 30 ? d + ' ngày trước' : 'ngày ' + NK.ngay(t).split('-').reverse().slice(0, 2).join('/'); };
  const hang = () => NK.goi() === 'free' && !S.ho ? 1 : 3, traLoi = (c, u) => c.t === 'f' ? ({ T: c.yn ? 'YES' : 'TRUE', F: c.yn ? 'NO' : 'FALSE', N: 'NOT GIVEN' }[u] || chuan(u)) : c.t === 'x' ? String(u).split(/\||\s\/\s/)[0] : u;
  function ve() {
    const K = S.K, h = [], top = K.benh.slice(0, 3), nL = new Set(S.C.filter(c => c.nghe).map(c => c.id)).size, nR = new Set(S.C.filter(c => !c.nghe).map(c => c.id)).size, sai = S.C.filter(c => c.dinh).length;
    if (S.C.length < 13) { o.innerHTML = '<div class="nk-cho"><img src="' + NK.hinh('test_print_gakkari_schoolgirl') + '" alt="" style="height:150px"><b style="color:var(--ink);font-size:20px">Chưa có đề nào để khám</b><span style="max-width:42ch">' + (S.ho ? 'Học sinh này chưa nộp đề Reading hay Listening nào có trong bảng bẫy.' : 'Làm một passage Reading hoặc một section Listening rồi nộp bài. Web sẽ chỉ ra bạn hay dính bẫy nào.') + '</span>' + (S.ho ? '' : '<div class="hang" style="justify-content:center"><a class="nk-nut dam" href="luyen-doc/index.html">Làm một passage</a></div>') + '</div>'; return; }
    h.push('<section class="kham"><img src="' + NK.hinh('test_shiken_woman') + '" alt=""><div><h2>' + (top.length ? 'Bạn hay dính ' + (top.length === 1 ? 'bẫy này' : top.length + ' bẫy này') + ' khi làm đề' : 'Chưa thấy bẫy nào lặp lại, giỏi quá') + '</h2><p>Xem từ ' + [nR ? nR + ' lần làm Reading' : '', nL ? nL + ' lần làm Listening' : ''].filter(Boolean).join(' và ') + ', ' + S.C.length + ' câu, ' + sai + ' câu sai. Mỗi câu sai được xếp vào một loại bẫy.</p></div><div class="nhip"><b>Câu đúng qua các lần làm</b>' + nhip() + '</div></section>');
    if (top.length) h.push('<div class="nk-h2">Dính nhiều nhất</div><div class="ba">' + top.map(the).join('') + '</div>');
    const con = K.benh.slice(3, 10); if (hang() > 1 && con.length) h.push('<div class="nk-h2">Đang theo dõi <small>bấm để luyện</small></div><div class="nho3">' + con.map(b => '<div><span class="nk-vien" style="background:#fff">' + (b.id[0] === 'l' ? 'Listening' : 'Reading') + '</span>' + esc(b.ten) + '<small>' + b.gan + ' lần</small>' + (S.ho || b.id === 'l_bando' ? '' : '<button class="nk-nut nho" data-bay="' + b.id + '">Luyện</button>') + '</div>').join('') + '</div>');
    if (K.khoi.length) h.push('<div class="nk-h2">Đã hết dính <small>làm đúng liên tiếp từ lần sai cuối</small></div><div class="nho3">' + K.khoi.map(b => '<div class="kh">' + NK.IC.ok + esc(b.ten) + '<small>đúng ' + b.sau + ' câu liền</small></div>').join('') + '</div>');
    o.innerHTML = h.join('');
  }
  function nhip() { const M = {}; S.C.forEach(c => { const m = M[c.id] = M[c.id] || [0, 0, c.at]; m[1]++; if (!c.dinh) m[0]++; }); const V = Object.values(M).filter(m => m[1] >= 10).sort((a, b) => a[2] - b[2]).slice(-8).map(m => m[0] / m[1]); if (V.length < 2) return '<p style="font-size:13.5px;margin-top:4px">Làm thêm một đề nữa là thấy đường lên xuống của bạn.</p>'; const c = V[V.length - 1]; return '<div class="so"><strong>' + Math.round(c * 100) + '%</strong>lần gần nhất, lần đầu ' + Math.round(V[0] * 100) + '%</div><div class="cot xanh">' + V.map(v => '<i style="height:' + Math.max(8, v * 100) + '%" title="' + Math.round(v * 100) + '%"></i>').join('') + '</div>'; }
  function the(b, i) {
    const khoa = i >= hang(), B = BAY(b.id), g = b.L.slice(-10), vd = b.L.filter(c => c.dinh === b.id).slice(-2).reverse();
    return '<article class="benh' + (i === 0 ? ' nang' : '') + (khoa ? ' khoa' : '') + '"><span class="tt ' + (b.chua ? 'hoi' : '') + '">' + (b.id[0] === 'l' ? 'Listening' : 'Reading') + (b.chua ? ', đã luyện ' + luc(b.chua.at) : '') + '</span><h3>' + esc(B[0]) + '</h3><p class="mo">Dính ' + b.gan + ' lần trong ' + b.trongGan + ' câu có gài bẫy này</p><div class="muoi" aria-label="10 câu gần nhất có bẫy này">' + g.map(c => '<i class="' + (c.dinh === b.id ? 's' : c.dinh ? 'k' : 'd') + '"></i>').join('') + '<small>' + g.length + ' câu gần nhất</small></div><ul class="mauc">' + vd.map(c => '<li>Câu ' + c.n + ', ' + tenDe(c.p) + '<br><s>' + esc(c.u ? traLoi(c, c.u) : 'bỏ trống') + '</s> <b>' + esc(traLoi(c, c.a)) + '</b></li>').join('') + '</ul><div class="day"></div>' +
      '<button class="nk-nut" data-saiq="' + b.id + '" style="margin-bottom:8px">Xem lại câu tôi sai</button>' + (S.ho ? '' : b.id === 'l_bando' ? '<a class="nk-nut ' + (i === 0 ? 'dam' : '') + '" href="' + banDo() + '">Làm đề có bản đồ</a>' : '<button class="nk-nut ' + (i === 0 ? 'dam' : '') + '" data-bay="' + b.id + '">Luyện 5 câu cùng bẫy</button>') +
      (khoa ? '<div class="phu">Bạn còn dính ' + (Math.min(3, S.K.benh.length) - 1) + ' bẫy nữa<button class="nk-nut vang" data-mobay>Mở đủ bằng Astra</button></div>' : '') + '</article>';
  }
  function banDo() { const da = {}; S.C.forEach(c => { da[c.p] = 1; }); const p = Object.keys(S.MUC).find(x => /^listening\/nv/.test(x) && !da[x] && S.MUC[x].some(y => y[0] === 'p')); return p ? p + '.html' : 'index.html#nv-skills'; }

  /* ---------- xem lại câu đã sai ---------- */
  async function cauSai(id) {
    const b = S.K.benh.concat(S.K.khoi).find(x => x.id === id), L2 = b.L.filter(c => c.dinh === id).slice(-6).reverse(), B = BAY(id);
    const m = NK.bang('<h2>' + esc(B[0]) + '</h2><p class="nk-mo" style="font-weight:600">' + esc(B[1]) + '</p><div id="csai"><div class="nk-cho" style="padding:30px"><div class="nk-xoay"></div>Đang mở lại đề</div></div>', { rong: true }), h = [];
    for (const c of L2) { try { const T = await trang(c.p), q = T.cau[c.n], e = nn(T, c); h.push('<article class="cau9"><div class="nk-mo">' + tenDe(c.p) + ', câu ' + c.n + ', làm ' + luc(c.at) + '</div><b>' + cauHoi(q) + '</b><div class="hai9"><span class="s9">Bạn: ' + esc(hienDa(q, c.u) || 'bỏ trống') + '</span><span class="d9">Đáp án: ' + esc(hienDa(q, c.t === 'f' ? traLoi(c, c.a) : String(c.a).split('|')[0])) + '</span></div>' + (e ? '<p class="bc9">' + (c.nghe ? 'Người nói: ' : 'Trong bài: ') + '“' + esc(e.textContent.trim().slice(0, 320)) + '”</p>' : '') + (hayDung(q.q.exp) ? '<p class="nk-mo" style="font-weight:600;margin:6px 0 0">' + esc(q.q.exp) + '</p>' : '') + '<a class="nk-nut nho" href="/' + c.p + '.html?review=' + encodeURIComponent(c.id) + '" target="_blank" rel="noopener" style="margin-top:9px">Mở lại bài đã làm</a></article>'); } catch (z) {} }
    if (m.isConnected) $('#csai', m).innerHTML = h.join('') || '<p class="nk-mo">Chưa mở được đề, kiểm tra mạng rồi thử lại nhé.</p>';
  }
  const hayDung = x => x && x.replace(/[→\s.A-Z]/g, '').length > 24, cauHoi = c => /^(text|table|inline)$/.test(c.g.type) ? dong(c) : c.g.type === 'wordbank' || c.g.type === 'flowchart' ? dong(c) : esc(sach(c.q.text) || sach((String(c.g.instruction).split(/<br\s*\/?>/i).pop() || '')).replace(/^Choose .*?\.\s*/, ''));
  function hienDa(c, u) { const op = c.q.options || c.g.options; u = String(u || '').trim(); if (!op || !u) return u; return u.split(/\s*,\s*/).map(x => { const k = op.find(y => y.split('.')[0].trim().toUpperCase() === x.toUpperCase()); return k ? k.replace(/^([A-Za-z]+)\.\s*/, '$1. ') : x; }).join('; '); }

  /* ---------- luyện ---------- */
  async function luyen(id) {
    if (NK.goi() === 'free' && !NK.admin) { const c = S.luu[id] || {}, het = Object.values(S.luu).some(x => x && NK.ngay(x.at) === NK.ngay()); if (het) return NightPlan.openUpgrade('Tài khoản miễn phí luyện được <b>1 lượt mỗi ngày</b>. Lên <b>Astra</b> để luyện không giới hạn và mở đủ các bẫy.', 'astra'); }
    const B = BAY(id), nghe = id[0] === 'l', Q = chon(id, S.MUC, S.C, S.xem); if (Q.length < 3) return NK.bao('Bẫy này bạn luyện hết câu rồi. Làm thêm đề mới nhé.');
    const m = NK.bang('<div class="buoc">' + '<i></i>'.repeat(Q.length) + '</div><div id="lb"></div>', { rong: true, dong: () => { clearInterval(dh); dung(); } }), k = $('#lb', m); let i = -1, dungSo = 0, dh = 0; const KQ = [];
    k.innerHTML = '<h2>' + esc(B[0]) + '</h2><div class="luat">' + esc(B[1]) + '</div><ol class="cach9">' + B[2].map(x => '<li>' + esc(x) + '</li>').join('') + '</ol><p class="nk-mo" style="font-weight:600">' + Q.length + ' câu lấy từ đề bạn chưa làm' + (nghe ? '. Đeo tai nghe vào nhé.' : ', mỗi câu một đoạn ngắn.') + '</p><div class="hang"><button class="nk-nut dam" data-bd>Bắt đầu</button></div>';
    const cho = Promise.all([...new Set(Q.map(q => q.p))].map(p => trang(p).catch(() => null)));
    $('[data-bd]', k).onclick = async e => { e.target.disabled = true; e.target.textContent = 'Đang mở đề'; const T = await cho; if (!T.some(Boolean)) { NK.bao('Chưa mở được đề, kiểm tra mạng rồi thử lại nhé.', true); e.target.disabled = false; e.target.textContent = 'Bắt đầu'; return; } tiep(); };
    const to = () => $$('.buoc i', m).forEach((x, z) => { x.className = z < i ? (KQ[z] ? 'xg' : 'xs') : z === i ? 'dg2' : ''; });
    async function tiep() { clearInterval(dh); dung(); i++; m.firstChild.scrollTop = 0; to(); if (i >= Q.length) return het(); let T; try { T = await trang(Q[i].p); } catch (z) { KQ[i] = null; return tiep(); } try { hoi(T, T.cau[Q[i].n]); } catch (z) { console.warn(z); KQ[i] = null; tiep(); } }
    function hoi(T, c) {
      const t = c.g.type, E = tach(S.MUC[T.p][c.n - 1]), dien9 = E[0] === 'x', ngheD = nghe && doanNghe(T, c, !dien9); let chonDa = '', lan = 0; if (nghe && !ngheD) throw new Error('thiếu lời thoại');
      let op = []; const goc9 = (c.q.options || c.g.options || []).map(x => { const z = x.indexOf('.'); return z > 0 ? [x.slice(0, z).trim(), x.slice(z + 1).trim()] : [x, x]; });
      let bai = ''; const loc = nn(T, c), pB = loc && chuP(loc);
      if (E[0] === 'f') op = (c.g.labels || ['TRUE', 'FALSE', 'NOT GIVEN']).map(x => [x, x]);
      else if (E[0] === 'h' || E[0] === 'l' || E[0] === 'w') { const d = goc9.find(x => x[0].toLowerCase() === E[1].toLowerCase()); op = goc9.filter(x => x !== d).sort(() => Math.random() - .5).slice(0, E[3] === 'n' ? 9 : 4).concat([d]).sort((x, y) => goc9.indexOf(x) - goc9.indexOf(y)); }
      else if (!dien9) op = goc9;
      if (!nghe) {
        if (E[0] === 'g') { const P = NK.$$('p', T.doc.getElementById('passage-' + c.sec + '-text')).filter(p => p.querySelector('.para-letter')), d = P.find(p => p.querySelector('.para-letter').textContent.trim() === E[1]) || pB, kh = P.filter(p => p !== d).sort(() => Math.random() - .5).slice(0, 2), ba9 = P.filter(p => p === d || kh.indexOf(p) >= 0); op = ba9.map(p => { const x = p.querySelector('.para-letter').textContent.trim(); return [x, 'Đoạn ' + x]; }); bai = ba9.map(p => ve1(p, c.n)).join(''); }
        else if (E[0] === 'l' && E[3] === 'n') { const P = NK.$$('p', T.doc.getElementById('passage-' + c.sec + '-text')), ho = goc9.map(x => x[1].split(' ').pop()), L3 = P.filter(p => p === pB || ho.some(y => p.textContent.indexOf(y) >= 0)); const z = L3.indexOf(pB); bai = L3.slice(Math.max(0, z - 1), Math.max(0, z - 1) + 3).map(p => ve1(p, c.n)).join(''); }
        else bai = pB ? ve1(pB, c.n) : '';
        if (!bai) throw new Error('thiếu đoạn văn');
        if (E[0] === 'h') bai = bai.replace(/<b>[A-Z]<\/b>/, '');
      }
      const hoiT = E[0] === 'h' ? 'Heading nào trùm được cả đoạn này?' : E[0] === 'g' ? 'Đoạn nào có: ' + esc(sach(c.q.text)) : cauHoi(c);
      k.innerHTML = '<div class="nk-mo" style="font-weight:700;font-size:13.5px;margin-bottom:8px">Câu ' + (i + 1) + ' trên ' + Q.length + ', ' + tenDe(T.p) + '</div>' + (nghe ? '<div class="nghe9"><button class="nk-nut dam" data-ng>' + NK.IC.phat + '<span>Nghe đoạn này</span></button><small class="nk-mo"></small></div><div class="bai9" hidden></div>' : '<div class="bai9">' + bai + '</div>') + '<div class="hoi9">' + hoiT + '</div>' +
        (dien9 ? '<label class="nk-mo" for="d9" style="font-weight:700;font-size:13.5px">' + gh(E[3]) + '</label><input class="nk-o" id="d9" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-top:6px">' : '<div class="op9">' + op.map(x => '<button type="button" data-op="' + esc(x[0]) + '">' + (x[0] === x[1] || E[0] === 'g' ? '' : '<b>' + esc(x[0]) + '</b>') + '<span>' + esc(x[1]) + '</span></button>').join('') + '</div>') + '<div class="hang"><button class="nk-nut dam" data-kt disabled>Kiểm tra</button></div>';
      const kt = $('[data-kt]', k);
      if (dien9) { const x = $('#d9', k); x.oninput = () => { kt.disabled = !x.value.trim(); }; x.onkeydown = e => { if (e.key === 'Enter' && !kt.disabled) kt.click(); }; if (!nghe) x.focus({ preventScroll: true }); }
      else $('.op9', k).onclick = e => { const x = e.target.closest('[data-op]'); if (!x || x.disabled) return; chonDa = x.dataset.op; $$('.op9 button', k).forEach(y => y.classList.toggle('on', y === x)); kt.disabled = false; };
      if (nghe) { const G = bangNghe(ngheD), n9 = $('[data-ng]', k), nh = $('.nghe9 small', k); lay(G[0].s, G[0].v).catch(() => {}); n9.onclick = () => { if (n9.dataset.dang) { dung(); n9.dataset.dang = ''; $('span', n9).textContent = 'Nghe lại từ đầu'; return; } lan++; phat(G, st => { n9.dataset.dang = st === 'tai' || st === 'chay' ? '1' : ''; $('span', n9).textContent = st === 'tai' ? 'Đang tải tiếng' : st === 'chay' ? 'Dừng' : 'Nghe lại'; nh.textContent = st === 'loi' ? 'Giọng đọc đang bận. Chờ một chút rồi bấm lại nhé.' : lan > 1 ? 'Lần ' + lan : 'Thi thật chỉ nghe một lần.'; }); }; }
      const han = id === 'r_trong' ? 75 : 0; if (han) { let s = han; const d = document.createElement('div'); d.className = 'gio9'; d.innerHTML = '<i></i>'; k.prepend(d); dh = setInterval(() => { s -= .25; d.firstChild.style.width = Math.max(0, s / han * 100) + '%'; if (s <= 0) { clearInterval(dh); chot(true); } }, 250); }
      kt.onclick = () => chot(false);
      function chot(hetGio) {
        clearInterval(dh); const u = dien9 ? $('#d9', k).value.trim() : chonDa, dg = E[0] === 'f' ? (hetGio && !u ? false : khopF(u, E[1])) : khop(u, E[1]); KQ[i] = dg; if (dg) dungSo++; to(); dung();
        const kq = xet(E, u, nghe, [E[1]]); $$('.op9 button', k).forEach(y => { y.disabled = true; const la = E[0] === 'f' ? khopF(y.dataset.op, E[1]) : khop(y.dataset.op, E[1]); if (la) y.classList.add('dg9'); else if (y.dataset.op === u) y.classList.add('sg9'); }); if (dien9) $('#d9', k).disabled = true;
        const bx = $('.bai9', k); if (nghe) { bx.hidden = false; let ai = ''; bx.innerHTML = '<p>' + ngheD.map(x => { const d = x.ai && x.ai !== ai ? (ai ? '</p><p>' : '') + '<b>' + esc(x.ai) + ':</b> ' : ''; ai = x.ai || ai; return d + esc(x.s).replace('\u0002', '<mark>').replace('\u0003', '</mark>'); }).join(' ') + '</p>'; } bx.classList.add('hien9');
        const mk = $('mark', bx); if (mk) bx.scrollTop = Math.max(0, mk.getBoundingClientRect().top - bx.getBoundingClientRect().top + bx.scrollTop - 34);
        $('.hang', k).remove(); const d = document.createElement('div'); d.innerHTML = '<div class="loi1' + (dg ? '' : ' xau') + '">' + (dg ? NK.IC.ok : NK.IC.x) + '<div>' + (dg ? 'Đúng rồi. ' : hetGio && !u ? 'Hết giờ. Đi thi thì đoán một đáp án rồi hãy qua câu. Đáp án: <b>' + esc(dapAn(c, E)) + '</b>. ' : 'Đáp án là <b>' + esc(dapAn(c, E)) + '</b>. ') + viSao(E, u, dg, kq.dinh, c, bx) + '</div></div>' + (hayDung(c.q.exp) ? '<p class="nk-mo" style="font-weight:600;font-size:14.5px;margin:0 0 6px">' + esc(c.q.exp) + '</p>' : '') + '<div id="gt9"></div><div class="hang">' + (hayDung(c.q.exp) && dg ? '' : '<button class="nk-nut" data-gt>Giải thích kỹ hơn</button>') + '<button class="nk-nut dam" data-t>' + (i + 1 < Q.length ? 'Câu tiếp theo' : 'Xem kết quả') + '</button></div>'; k.appendChild(d); $('[data-t]', d).onclick = tiep; d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        const g = $('[data-gt]', d); if (g) g.onclick = async () => { g.disabled = true; g.textContent = 'Đang nghĩ'; try { const r = await NK.chat('Bạn là giáo viên IELTS người Việt, giải thích cho học viên vì sao đáp án đúng và vì sao học viên dễ chọn sai. Viết tiếng Việt tự nhiên, 2 tới 3 câu ngắn, tổng tối đa 60 chữ, gọi học viên là "bạn", trích đúng 1 cụm tiếng Anh trong bài và nói nghĩa của nó. Không chào, không khen. Trả về đúng 1 JSON {"vi":"..."}', (nghe ? 'Lời thoại: ' : 'Đoạn văn: ') + bx.textContent.slice(0, 1800) + '\nCâu hỏi: ' + (new DOMParser().parseFromString(hoiT.replace('<span class="lo"></span>', '____'), 'text/html').body.textContent) + (op.length ? '\nLựa chọn: ' + op.map(x => x[0] + '. ' + x[1]).join(' | ') : '') + '\nĐáp án đúng: ' + dapAn(c, E) + '\nHọc viên chọn: ' + (u || 'bỏ trống'), { toida: 320 }); $('#gt9', d).innerHTML = '<div class="luat">' + esc(r.vi || '') + '</div>'; g.remove(); } catch (z) { g.disabled = false; g.textContent = 'Giải thích kỹ hơn'; NK.bao(z.code === 'HET' ? 'Bạn đã dùng hết lượt giải thích miễn phí. Câu tô vàng trong bài là bằng chứng.' : z.message, z.code !== 'HET'); } };
      }
    }
    async function het() {
      $$('.buoc i', m).forEach((x, z) => { x.className = KQ[z] ? 'xg' : 'xs'; }); const tong = KQ.filter(x => x != null).length, cu = S.luu[id] || {}, moi = { n: (cu.n || 0) + 1, at: Date.now(), dung: dungSo, tong }; S.luu[id] = moi; S.xem = Q.map(q => q.p + '#' + q.n).concat(S.xem || []).slice(0, 160); const b = S.K.benh.find(x => x.id === id); if (b) b.chua = moi; if (dungSo >= tong - 1) NK.phao();
      k.innerHTML = '<div class="xong2"><span data-night="' + (dungSo >= tong - 1 ? 'tuhao' : 'taptrung') + '" data-px="6"></span><h2>Đúng ' + dungSo + ' trên ' + tong + ' câu</h2><p class="nk-mo" style="font-weight:600">' + (cu.tong ? 'Lần trước ' + cu.dung + ' trên ' + cu.tong + '. ' : '') + (dungSo >= tong - 1 ? 'Giờ làm một đề thật xem còn dính không. Bẫy được ghi là hết dính khi bạn làm đúng liên tiếp trong đề thật.' : 'Đọc lại 3 bước này rồi luyện thêm 5 câu khác.') + '</p><ol class="cach9" style="text-align:left">' + B[2].map(x => '<li>' + esc(x) + '</li>').join('') + '</ol><div class="hang" style="width:100%"><button class="nk-nut" data-ve>Về bệnh án</button><button class="nk-nut" data-nua>5 câu khác</button><a class="nk-nut vang" href="' + (nghe ? deKe() : 'luyen-doc/index.html') + '">Làm một đề thật</a></div></div>';
      if (window.NightPet) NightPet.mount(k); $('[data-ve]', k).onclick = () => m.dong(); $('[data-nua]', k).onclick = () => { m.dong(); luyen(id); }; ve(); try { NightPlan.markStudy(); } catch (e) {}
      try { await NK.fs.setDoc(NK.ref('errCase', NK.uid), { uid: NK.uid, capNhat: Date.now(), bay: { [id]: moi }, bayXem: S.xem }, { merge: true }); } catch (e) { NK.bao('Chưa lưu được lượt luyện, kiểm tra mạng nhé.', true); }
    }
  }
  const deKe = () => { const da = {}; S.C.forEach(c => { da[c.p] = 1; }); const p = Object.keys(S.MUC).reverse().find(x => /^listening\/nv\/cam/.test(x) && !da[x]); return p ? p + '.html' : 'index.html#nv-skills'; };
  const khopF = (u, a) => ({ TRUE: 'T', YES: 'T', FALSE: 'F', NO: 'F', 'NOT GIVEN': 'N' }[chuan(u)] || '') === a, gh = th => { const n = parseInt(th, 10); return !n ? 'Điền vào chỗ trống' : 'Tối đa ' + n + ' chữ' + (/s/.test(th) ? ' hoặc số' : ''); };
  const dapAn = (c, E) => E[0] === 'f' ? (c.g.labels || ['TRUE', 'FALSE', 'NOT GIVEN'])[{ T: 0, F: 1, N: 2 }[E[1]]] : E[0] === 'x' ? String(c.q.answer).split(/\||\s\/\s/)[0] : hienDa(c, E[1]).replace(/\.$/, '');
  const CHUNG = /^(the|and|for|that|this|with|from|they|their|have|been|were|was|are|not|but|which|what|when|who|will|would|could|can|more|most|than|some|any|all|into|about|there|these|those|has|had|its|his|her|you|your|our|out|one|two|also|very|much|many|such|only)$/i;
  function viSao(E, u, dg, dinh, c, bx) {
    const t = E[0]; if (t === 'f') return E[1] === 'N' ? 'Câu tô vàng nhắc tới chủ đề này, nhưng không có câu nào nói đúng ý trong câu hỏi.' : E[1] === 'F' ? 'Câu tô vàng nói ngược lại câu hỏi.' : 'Câu tô vàng nói cùng ý, bằng chữ khác.';
    if (dg) return 'Bằng chứng là câu tô vàng.';
    if (t === 'x') return dinh.slice(2) === 'dang' ? 'Bạn tìm đúng chữ, chỉ sai dạng.' : dinh.slice(2) === 'chinhta' ? 'Bạn tìm đúng chữ, chỉ sai chính tả.' : dinh.slice(2) === 'thua' ? 'Có chữ đúng rồi nhưng viết thừa.' : 'Xem câu tô vàng.';
    if (t === 'm') { const o9 = (c.q.options || []).find(x => x.split('.')[0].trim() === u), bt = ' ' + bx.textContent.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ', gi = o9 ? [...new Set(o9.replace(/^[A-Z]\./, '').toLowerCase().match(/[a-z]{4,}/g) || [])].filter(w => !CHUNG.test(w) && bt.indexOf(' ' + w + ' ') >= 0).slice(0, 3) : []; return gi.length ? 'Đáp án bạn chọn có chữ ' + gi.map(w => '“' + esc(w) + '”').join(', ') + ' giống ' + (E && bx ? 'trong bài' : '') + ', nhưng ý thì khác. Xem câu tô vàng.' : 'Ý đúng nằm ở câu tô vàng, viết bằng chữ khác.'; }
    if (t === 'h') return 'Heading bạn chọn chỉ khớp một phần của đoạn.'; return 'Bằng chứng là câu tô vàng.';
  }

  /* ---------- mở ---------- */
  function nghe1(e) { const b = e.target.closest('[data-bay]'), s = e.target.closest('[data-saiq]'); if (b) return luyen(b.dataset.bay); if (s) return cauSai(s.dataset.saiq); if (e.target.closest('[data-mobay]')) NightPlan.openUpgrade('Tài khoản miễn phí xem được <b>1 bẫy dính nhiều nhất</b>. Lên <b>Astra</b> để mở đủ các bẫy và luyện không giới hạn.', 'astra'); }
  window.NV_BAY = {
    mo: async function (el, t) {   // t = { uid, ho, luu: dữ liệu errCase }
      o = el; if (S.mo) return; S.mo = true; S.ho = !!t.ho; S.luu = (t.luu && t.luu.bay) || {}; S.xem = (t.luu && t.luu.bayXem) || []; el.addEventListener('click', nghe1); el.innerHTML = '<div class="nk-cho"><div class="nk-xoay"></div>Đang xem lại các đề đã làm</div>';
      try { const [lan, M] = await Promise.all([NV_BAY.lan(t.uid), fetch('/bay.json?v=1').then(r => r.json())]); S.MUC = M.d; const g = gom(lan, M.d); S.C = g.C; S.K = kham(g.C, S.luu); ve(); } catch (e) { console.error(e); S.mo = false; el.innerHTML = '<div class="nk-cho"><span data-night="lolang" data-px="5"></span>Chưa mở được phần này. Kiểm tra mạng rồi tải lại trang nhé.</div>'; if (window.NightPet) NightPet.mount(el); }
    },
    lan: uid => NK.fs.getDocs(NK.fs.query(NK.kho('testAttempts'), NK.fs.where('uid', '==', uid))).then(s => { const a = []; s.forEach(d => a.push(Object.assign({ id: d.id }, d.data()))); return a; }),
    thu: { gom, kham, xet, chon, tach, dong, trang, doanNghe, bangNghe, S }
  };
})();
