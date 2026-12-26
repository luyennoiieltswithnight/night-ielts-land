/* Night IELTS — night-kit.js (24/12/2026): đồ nghề chung cho các trang mới.
   Nạp SAU: night-plan.js, night-login.js, khoahoc/banchat/night-mascot.js.
     await NK.mo({ ten: 'Kho chuyện', co: 'chuyen' });   // chờ đăng nhập + quyền; co = tên công tắc ở publicSettings/main.moi (tắt thì chỉ admin vào)
     NK.chat(he, hoi, {toida, nhiet, re})  -> JSON từ AI (đi qua máy chủ AI của web)
     NK.nghe(blob, 'vi'|'en', {tu:1})      -> { text, words }
     NK.ghi({ toida, xong, dang })         -> máy ghi âm (phần tử DOM)
     NK.bang(html, {rong, dong})           -> bảng trượt; NK.bao('...') -> dòng báo */
(function () {
  var V = 'https://www.gstatic.com/firebasejs/10.8.1/firebase-';
  var FB = { apiKey: 'AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8', authDomain: 'login.nightielts.id.vn', projectId: 'night-ielts-land', storageBucket: 'night-ielts-land.firebasestorage.app', messagingSenderId: '408519436407', appId: '1:408519436407:web:a9f0b9ba23368b54427e72' };
  import(V + 'app.js').then(function (m) { if (!m.getApps().length) m.initializeApp(FB); }).catch(function () {});
  var NK = window.NK = {};
  NK.$ = function (s, r) { return (r || document).querySelector(s); };
  NK.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  NK.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  NK.hinh = function (n) { return '/khoahoc/img/ira/' + n + '.webp'; };
  NK.cho = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  NK.ngay = function (t) { return new Date((t || Date.now()) + 7 * 36e5).toISOString().slice(0, 10); };   // ngày theo giờ Việt Nam
  NK.IC = {
    ve: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>',
    dung: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="7" width="10" height="10" rx="2.4"/></svg>',
    phat: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.4v13.2c0 .9 1 1.4 1.7.9l9.3-6.6c.6-.4.6-1.4 0-1.8L9.7 4.5C9 4 8 4.5 8 5.4z"/></svg>',
    ngung: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5.5" width="3.6" height="13" rx="1.4"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1.4"/></svg>',
    toi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    cong: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    loa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.4 6a9 9 0 0 1 0 12"/></svg>',
    lai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5"/><path d="M4 4v4.5h4.5"/></svg>',
    xoa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>',
    sao: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.8l-5.3 2.9 1.1-6L3.4 9.5l6-.8z"/></svg>'
  };

  /* ---------- dòng báo + bảng trượt ---------- */
  var baoT = 0;
  NK.bao = function (t, loi) {
    var o = NK.$('.nk-bao'); if (o) o.remove();
    var d = document.createElement('div'); d.className = 'nk-bao' + (loi ? ' loi' : ''); d.textContent = t; d.setAttribute('role', 'status'); document.body.appendChild(d);
    clearTimeout(baoT); baoT = setTimeout(function () { d.remove(); }, loi ? 6000 : 3200);
  };
  NK.bang = function (html, o) {
    o = o || {};
    var m = document.createElement('div'); m.className = 'nk-man';
    m.innerHTML = '<div class="nk-bang' + (o.rong ? ' rong' : '') + '" role="dialog" aria-modal="true">' + (o.khongDong ? '' : '<button class="nk-dong" aria-label="Đóng">' + NK.IC.x + '</button>') + '<div class="nk-trong"></div></div>';
    NK.$('.nk-trong', m).innerHTML = html;
    var truoc = document.activeElement;
    m.dong = function () { if (!m.isConnected) return; m.remove(); document.removeEventListener('keydown', phim); if (!NK.$('.nk-man')) document.body.classList.remove('nk-khoa'); if (o.dong) o.dong(); try { truoc && truoc.focus && truoc.focus({ preventScroll: true }); } catch (e) {} };
    function phim(e) { if (e.key === 'Escape' && !o.khongDong && NK.$$('.nk-man').pop() === m) m.dong(); }
    m.addEventListener('click', function (e) { if (o.khongDong) return; if (e.target === m || e.target.closest('.nk-dong')) m.dong(); });
    document.addEventListener('keydown', phim);
    document.body.appendChild(m); document.body.classList.add('nk-khoa');
    if (window.NightPet) NightPet.mount(m);
    return m;
  };
  NK.hoi = function (cau, co, khong) {
    return new Promise(function (r) {
      var x = false, m = NK.bang('<h2>' + NK.esc(cau) + '</h2><div style="display:flex;gap:8px;margin-top:16px"><button class="nk-nut" data-k="0" style="flex:1">' + NK.esc(khong || 'Thôi') + '</button><button class="nk-nut dam" data-k="1" style="flex:1">' + NK.esc(co || 'Đồng ý') + '</button></div>', { dong: function () { r(x); } });
      m.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b) { x = b.dataset.k === '1'; m.dong(); } });
    });
  };

  /* ---------- đọc nhanh (24/12) ----------
     Thư viện Firestore đầy đủ phải mở một đường nối riêng rồi mới đọc được: mất 0,6–0,9 giây đầu, mạng chập chờn thì kẹt tới 10 giây.
     Đọc một lần (getDoc, getDocs, đếm) đi bằng bản "lite", mỗi lần đọc là một lệnh fetch thường. Ghi và nghe trực tiếp vẫn dùng bản đầy đủ.
     Bản lite lỗi hoặc 6 giây chưa xong thì tự quay về bản đầy đủ. Các trang vẫn gọi NK.fs như cũ, chỉ dùng where / orderBy / limit trong câu hỏi. */
  function docNhanh(f, L) {
    var F = f.fs, G, db; if (!L) return F;
    try { db = L.getFirestore(f.auth.app); } catch (e) { return F; }
    G = Object.assign({}, F);
    ['where', 'orderBy', 'limit'].forEach(function (k) { G[k] = function () { return { ten: k, a: [].slice.call(arguments) }; }; });
    G.query = function (kho) { return { kho: kho, c: [].slice.call(arguments, 1) }; };
    var dung = function (M, d, q) {
      var goc = q.kho || q, k = M === F ? goc : M.collection(d, goc.path);
      return q.kho ? M.query.apply(null, [k].concat(q.c.map(function (x) { return M[x.ten].apply(null, x.a); }))) : k;
    };
    var thu = function (nhe, du) {
      return new Promise(function (ok, hong) {
        var xong = false, quay = function (e) {
          if (xong) return; xong = true;
          if (e && /permission-denied|failed-precondition|invalid-argument/.test(e.code || '')) return hong(e);   // luật không cho / câu hỏi sai: đọc lại cũng vậy
          if (e) console.warn('Đọc nhanh lỗi, dùng thư viện đầy đủ:', e.code || e.message);
          du().then(ok, hong);
        };
        Promise.resolve().then(nhe).then(function (v) { if (!xong) { xong = true; ok(v); } }, quay);
        setTimeout(quay, 6000);
      });
    };
    G.getDoc = G.getDocFromServer = function (r) { return thu(function () { return L.getDoc(L.doc(db, r.path)); }, function () { return F.getDoc(r); }); };
    G.getDocs = G.getDocsFromServer = function (q) { return thu(function () { return L.getDocs(dung(L, db, q)); }, function () { return F.getDocs(dung(F, f.db, q)); }); };
    if (F.getCountFromServer) G.getCountFromServer = function (q) { return thu(function () { return L.getCount(dung(L, db, q)); }, function () { return F.getCountFromServer(dung(F, f.db, q)); }); };
    G.onSnapshot = function () { var a = [].slice.call(arguments); if (a[0] && a[0].kho) a[0] = dung(F, f.db, a[0]); return F.onSnapshot.apply(null, a); };
    return G;
  }

  /* ---------- đăng nhập + quyền ---------- */
  function the(nd) { var h = NK.$('#nk-cho') || NK.$('.nk-than'); if (h) h.innerHTML = '<div class="nk-cho">' + nd + '</div>'; if (window.NightPet) NightPet.mount(h); }
  NK.mo = async function (o) {
    o = o || {};
    var hoSo = NightPlan.init(), lite = import(V + 'firestore-lite.js').catch(function () { return null; });   // hỏi hồ sơ, cài đặt và nạp thư viện cùng lúc, khỏi chờ nhau
    var f = await NightPlan.fb(); NK.f = f; NK.db = f.db; NK.auth = f.auth; NK.fs = docNhanh(f, await lite);
    try { if (window.NightLogin) NightLogin.complete(f.auth, f.authM); } catch (e) {}
    await new Promise(function (r) { var u = f.authM.onAuthStateChanged(f.auth, function () { r(); setTimeout(function () { u && u(); }, 0); }); });
    if (!f.auth.currentUser) {
      the('<span data-night="chao" data-px="5"></span><div>Đăng nhập để vào ' + NK.esc(o.ten || 'trang này') + '</div><button class="nk-nut dam" id="nkLg">Đăng nhập</button>');
      var g = function () { NightLogin.open({ auth: f.auth, authM: f.authM, title: 'Đăng nhập Night IELTS', note: 'Đăng nhập để lưu bài và tiến độ của bạn.' }); };
      NK.$('#nkLg').onclick = g;
      f.authM.onAuthStateChanged(f.auth, function (u) { if (u) location.reload(); });
      return new Promise(function () {});
    }
    var me = await hoSo;
    NK.uid = f.auth.currentUser.uid; NK.me = me || { uid: NK.uid, role: 'user' }; NK.vai = NightPlan.role(); NK.admin = NK.me.role === 'admin';
    var cai = (NightPlan.settings() || {}).moi || {}, bat = o.co ? !!cai[o.co] : !o.thu, nh = NK.$('.nk-thu');
    if (nh) { if (!NK.admin) nh.remove(); else { nh.textContent = bat ? 'Đang mở cho học viên' : 'Đang thử, chỉ admin thấy'; nh.classList.add('hien'); } }
    if (!bat && !NK.admin) {
      the('<span data-night="nghi" data-px="5"></span><div><b style="display:block;color:var(--ink);font-size:18px">Tính năng này đang hoàn thiện</b>Night IELTS sẽ mở cho mọi người khi chạy thử xong.</div><a class="nk-nut dam" href="/index.html">Về trang chủ</a>');
      return new Promise(function () {});
    }
    return NK;
  };
  NK.ref = function () { return NK.fs.doc.apply(null, [NK.db].concat([].slice.call(arguments))); };
  NK.kho = function () { return NK.fs.collection.apply(null, [NK.db].concat([].slice.call(arguments))); };
  /* hồ sơ đầy đủ của mình (có mục tiêu, ngày thi…) */
  NK.hoSo = async function () { try { var s = await NK.fs.getDoc(NK.ref('users', NK.uid)); return s.exists() ? s.data() : {}; } catch (e) { return {}; } };

  /* ---------- AI ---------- */
  /* gói đang dùng: 'du' = dùng đủ (Astra, Học sinh, admin, giáo viên có gói Astra), 'pro' = Pro hoặc gói lẻ Speaking / Writing, 'free' = miễn phí */
  NK.goi = function () {
    var r = NightPlan.role(); if (r === 'admin' || r === 'student') return 'du';
    var t = NightPlan.tierOf(NightPlan.me()); if (t === 'astra') return 'du'; if (t === 'pro') return 'pro';
    return NightPlan.skillPlan && NightPlan.skillPlan() ? 'pro' : 'free';
  };
  async function may(req, giay) {
    var url = (NightPlan.settings() || {}).aiProxy; if (!url) throw new Error('AI đang tạm nghỉ, bạn thử lại sau nhé.');
    req.idToken = await NK.auth.currentUser.getIdToken(); req.skill = req.skill || 'speaking'; if (NK.tinhNang) req.feat = NK.tinhNang;
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, (giay || 110) * 1000), r;
    try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), signal: ctl.signal }); }
    catch (e) { throw new Error(e && e.name === 'AbortError' ? 'Mạng tới máy chủ AI đang chậm, bạn chờ 1 phút rồi thử lại nhé.' : 'Không nối được máy chủ AI. Bạn kiểm tra mạng rồi thử lại nhé.'); }
    finally { clearTimeout(t); }
    if (!r.ok) throw new Error('AI đang bận, bạn chờ khoảng 1 phút rồi thử lại nhé.');
    var j = await r.json();
    if (j.error === 'PRO_ONLY' || j.error === 'QUOTA') { var x = new Error('Tài khoản miễn phí đã dùng hết lượt thử tính năng này.'); x.code = 'HET'; x.j = j; throw x; }
    if (j.error) { var y = new Error(j.error); y.j = j; throw y; }
    return j;
  }
  NK.may = may;
  function tachJson(t) { t = String(t || '').trim().replace(/^```(json)?/i, '').replace(/```$/, ''); var a = t.indexOf('{'), b = t.lastIndexOf('}'); return JSON.parse(a >= 0 && b > a ? t.slice(a, b + 1) : t); }
  NK.chat = async function (he, hoi, o) {
    o = o || {};
    var body = { model: 'openai/gpt-oss-120b', messages: [{ role: 'system', content: he }, { role: 'user', content: hoi }], temperature: o.nhiet == null ? 0.2 : o.nhiet, max_completion_tokens: o.toida || 1500, response_format: { type: 'json_object' } };
    if (o.re) body.x_cheap = 1;
    for (var lan = 0; ; lan++) {
      try {
        var j = await may({ kind: 'chat', body: JSON.stringify(body) });
        if (j.status !== 200) throw new Error('AI đang bận, bạn chờ khoảng 1 phút rồi thử lại nhé.');
        return tachJson(JSON.parse(j.body).choices[0].message.content);
      } catch (e) { if (lan >= 1 || e.code) throw e; await NK.cho(1200); }
    }
  };
  NK.nghe = async function (blob, tieng, o) {
    o = o || {};
    var t = (blob.type || '').toLowerCase(), duoi = /mp4|m4a|aac/.test(t) ? 'm4a' : /ogg/.test(t) ? 'ogg' : /wav/.test(t) ? 'wav' : /mpeg|mp3/.test(t) ? 'mp3' : 'webm';
    var f = [['model', 'whisper-large-v3'], ['language', tieng || 'en'], ['temperature', '0'], ['response_format', 'verbose_json']];
    if (o.goi) f.push(['prompt', o.goi]); if (o.tu) f.push(['timestamp_granularities[]', 'word'], ['timestamp_granularities[]', 'segment']);
    var j = await may({ kind: 'stt', fields: f, file: { name: 'a.' + duoi, type: blob.type || 'audio/webm', b64: await NK.b64(blob) } }, 75);
    if (j.status !== 200) throw new Error('Máy nghe đang bận, bạn chờ khoảng 1 phút rồi thử lại nhé.');
    j = JSON.parse(j.body);
    return { text: String(j.text || '').trim(), words: (j.words || []).map(function (w) { return { w: String(w.word || '').trim(), s: Number(w.start), e: Number(w.end) }; }).filter(function (w) { return w.w && isFinite(w.s); }) };
  };

  /* ---------- 26/12: NGHE TIẾNG VIỆT (giọng Bắc, Trung, Nam) ----------
     Hai máy cùng nghe: máy riêng cho tiếng Việt (PhoWhisper, máy GPU của Night IELTS, không tốn thêm tiền) và Whisper như cũ.
     Rồi AI ghép 2 bản thành đúng câu người nói. Máy nào hỏng thì dùng máy còn lại.
     o.dich = câu dặn thêm để trả luôn bản tiếng Anh ("en"). Trả { text, en, nghi:[chỗ chưa chắc] }. */
  var MAY_NGHE = 'https://nightruan31-night-asr-cpu.hf.space/viet', DAU_VIET = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
  function gonViet(t) {   // máy nghe đôi khi lặp mãi một cụm, hoặc bịa câu chào kênh khi không nghe thấy gì
    t = String(t || '').replace(/\s+/g, ' ').trim().replace(/(\S+(?: \S+){0,7}?)(?:[ ,.]+\1){3,}/gi, '$1');
    return /(đăng ký kênh|subscribe|ghiền mì gõ|la la school|bỏ lỡ những video)/i.test(t) && t.length < 160 ? '' : t;
  }
  async function ngheRieng(blob) {
    var f = new FormData(), ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 45000);
    f.append('audio', blob, 'a.' + (/mp4|m4a/.test(blob.type) ? 'm4a' : /wav/.test(blob.type) ? 'wav' : 'webm')); f.append('token', await NK.auth.currentUser.getIdToken());
    try { var r = await fetch(MAY_NGHE, { method: 'POST', body: f, signal: ctl.signal }), j = await r.json(); if (!r.ok || j.error || j.tieng !== 'vi') throw new Error(j.error || 'may nghe'); return gonViet(j.text); }
    finally { clearTimeout(t); }
  }
  /* máy GPU ngủ thì lần đầu mất khoảng 12 giây để dậy: đánh thức ngay lúc bấm mic (gửi 1 giây im lặng), nói xong là nghe liền */
  var nongLuc = 0;
  NK.nongViet = function () {
    if (Date.now() - nongLuc < 60000) return; nongLuc = Date.now();
    var n = 16000, b = new DataView(new ArrayBuffer(44 + n * 2)), chu = function (i, s) { for (var k = 0; k < s.length; k++) b.setUint8(i + k, s.charCodeAt(k)); };
    chu(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); chu(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, n, true); b.setUint32(28, n * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); chu(36, 'data'); b.setUint32(40, n * 2, true);
    ngheRieng(new Blob([b.buffer], { type: 'audio/wav' })).catch(function () {});
  };
  NK.ngheViet = async function (blob, o) {
    o = o || {}; var loi = null;
    var a = ngheRieng(blob).catch(function (e) { console.warn('máy nghe tiếng Việt:', e && e.message); return ''; });
    var b = NK.nghe(blob, 'vi').then(function (r) { var t = gonViet(r.text); return t.length > 12 && !DAU_VIET.test(t) ? '' : t; }).catch(function (e) { loi = e; return ''; });   // không có dấu nào: máy dự phòng nghe nhầm sang tiếng Anh, bỏ
    // máy tiếng Việt nghe xong thì chờ máy kia thêm tối đa 5 giây; máy tiếng Việt đang ngủ thì chờ nó tối đa 22 giây
    var A = '', B = '', xa = 0, xb = 0, t0 = Date.now();
    a.then(function (x) { A = x; xa = Date.now(); }); b.then(function (x) { B = x; xb = Date.now(); });
    while (!(xa && xb)) { var n = Date.now(); if ((A && n - xa > 5000) || (B && n - t0 > 22000) || n - t0 > 80000) break; await NK.cho(80); }
    if (!A && !B) throw loi || new Error('Nghe chưa rõ, bạn nói gần micro hơn rồi thử lại nhé.');
    if (o.tho) return { text: A || B, en: '', nghi: [] };
    var he = 'Bạn chép lại lời nói tiếng Việt. Bạn nhận 1 hoặc 2 bản do máy chép từ CÙNG một đoạn ghi âm. Người nói có thể nói giọng miền Trung, Nam hoặc Bắc nên máy hay chép nhầm: lẫn dấu hỏi, ngã, nặng, sắc; lẫn an với ang, at với ac, iên với iêng, oi với ôi, d với v, s với x; và chép sai từ địa phương (mô, tê, răng, rứa, chi, nớ, ni, hắn, mạ, tau, mi, bây, dô, hông).\n' +
      'Việc của bạn: dựng lại đúng câu người đó đã nói, trả về "vi".\n- Hai bản khác nhau thì chọn chữ làm cả câu có nghĩa. Bản A thường nghe giọng địa phương tốt hơn, bản B thường nghe tên riêng và tiếng Anh tốt hơn.\n- Chữ nào đọc lên vô nghĩa thì đoán từ gần âm hợp với cả câu.\n- KHÔNG thêm ý, KHÔNG bỏ ý, KHÔNG viết hay hơn. Giữ từ địa phương và tên riêng. Chỉ bỏ ờ, à, chữ nói lặp. Thêm dấu câu.\n- "nghi": tối đa 3 cụm trong "vi" mà bạn không chắc nghe đúng, không có thì [].\n' + (o.dich ? o.dich + '\n' : '') + 'Trả về đúng 1 JSON {"vi":"...","nghi":[]' + (o.dich ? ',"en":"..."' : '') + '}';
    try {
      var k = await NK.chat(he, (A ? 'Bản A: ' + A.slice(0, 4500) + '\n' : '') + (B ? 'Bản B: ' + B.slice(0, 4500) : ''), { toida: o.toida || (o.dich ? 700 : 2500), re: !o.dich });
      var vi = String(k.vi || '').trim(), goc = (A || B).length; if (vi.length < goc * .5 || vi.length > goc * 1.9 + 30) vi = A || B;   // AI viết lệch hẳn thì tin máy nghe
      return { text: vi, en: String(k.en || '').trim(), nghi: (Array.isArray(k.nghi) ? k.nghi : []).map(String).filter(function (x) { return x && vi.toLowerCase().indexOf(x.toLowerCase()) >= 0; }).slice(0, 3) };
    } catch (e) { if (o.dich || e.code) throw e; return { text: A || B, en: '', nghi: [] }; }
  };

  /* ---------- máy ghi âm: vòng tròn nảy theo giọng + sóng + đồng hồ ---------- */
  NK.mp = function (s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  NK.ghi = function (o) {
    o = o || {}; var toida = o.toida || 120, d = document.createElement('div'); d.className = 'nk-ghi';
    d.innerHTML = '<button class="nk-mic" type="button" aria-label="Bấm để nói"><i></i>' + NK.IC.mic + '</button><div class="nk-gio">0:00</div><canvas class="nk-song" width="840" height="92" aria-hidden="true"></canvas><div class="nk-mo nk-nhac" style="font-size:14px;font-weight:600;text-align:center">' + (o.nhac || 'Bấm để nói') + '</div>';
    var b = NK.$('.nk-mic', d), vong = NK.$('i', b), gio = NK.$('.nk-gio', d), cv = NK.$('canvas', d), nh = NK.$('.nk-nhac', d), cx = cv.getContext('2d');
    var mr = null, st = null, ac = null, raf = 0, t0 = 0, muc = [];
    function ve(an) {
      cx.clearRect(0, 0, cv.width, cv.height); var n = 70, w = cv.width / n;
      for (var i = 0; i < n; i++) { var v = muc[muc.length - n + i] || 0, h = Math.max(4, v * 84); cx.fillStyle = v ? '#E11D48' : '#E2E2EA'; cx.beginPath(); cx.roundRect ? cx.roundRect(i * w + 3, 46 - h / 2, w - 6, h, 4) : cx.rect(i * w + 3, 46 - h / 2, w - 6, h); cx.fill(); }
    }
    ve();
    d.dung = function () { if (mr && mr.state === 'recording') mr.stop(); };
    d.huy = function () { d.boQua = true; d.dung(); };
    async function bat() {
      try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
      try { st = await navigator.mediaDevices.getUserMedia({ audio: o.tho ? { echoCancellation: false, noiseSuppression: false, autoGainControl: true } : { echoCancellation: true, noiseSuppression: true } }); }
      catch (e) { NK.bao('Bạn cần cho phép dùng micro để ghi âm.', true); return; }
      var ch = [], mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].filter(function (m) { return window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m); })[0];
      mr = new MediaRecorder(st, Object.assign(mime ? { mimeType: mime } : {}, { audioBitsPerSecond: o.tho ? 96000 : 48000 }));
      mr.ondataavailable = function (e) { if (e.data && e.data.size) ch.push(e.data); };
      mr.onstop = function () {
        cancelAnimationFrame(raf); st.getTracks().forEach(function (t) { t.stop(); }); try { ac && ac.close(); } catch (e) {}
        b.classList.remove('dang'); b.innerHTML = '<i></i>' + NK.IC.mic; b.setAttribute('aria-label', 'Bấm để nói');
        var giay = (Date.now() - t0) / 1000; if (d.boQua) return;
        if (o.toithieu && giay < o.toithieu) { nh.textContent = 'Mới ' + Math.round(giay) + ' giây. Bạn nói ít nhất ' + o.toithieu + ' giây nhé.'; return; }
        o.xong && o.xong(new Blob(ch, { type: mr.mimeType || 'audio/webm' }), giay);
      };
      mr.start(); t0 = Date.now(); muc = []; b.classList.add('dang'); b.innerHTML = '<i></i>' + NK.IC.dung; vong = NK.$('i', b); b.setAttribute('aria-label', 'Bấm để dừng'); nh.textContent = o.dangnhac || 'Đang nghe. Nói xong thì bấm nút để dừng.';
      if (o.dang) o.dang();
      var an = null, dl = null;
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(st).connect(an); dl = new Uint8Array(an.fftSize); } catch (e) {}
      var cuoi = 0;
      (function chay() {
        if (!mr || mr.state !== 'recording') return;
        var s = (Date.now() - t0) / 1000; gio.textContent = NK.mp(s); if (s >= toida) { mr.stop(); return; }
        if (an && Date.now() - cuoi > 70) { cuoi = Date.now(); an.getByteTimeDomainData(dl); var m = 0; for (var i = 0; i < dl.length; i++) m = Math.max(m, Math.abs(dl[i] - 128)); var v = Math.min(1, m / 70); muc.push(v || .02); vong.style.setProperty('--to', (1 + v * .5).toFixed(2)); ve(); }
        raf = requestAnimationFrame(chay);
      })();
    }
    b.onclick = function () { if (mr && mr.state === 'recording') mr.stop(); else { d.boQua = false; bat(); } };
    return d;
  };
  /* đổi file ghi âm sang WAV 1 kênh (cho máy nhân bản giọng), bỏ khoảng lặng đầu cuối, chỉnh to vừa phải */
  NK.wav = async function (blob, hz) {
    hz = hz || 24000; var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), buf = await ac.decodeAudioData(await blob.arrayBuffer()); try { ac.close(); } catch (e) {}
    var oc = new OfflineAudioContext(1, Math.ceil(buf.duration * hz), hz), s = oc.createBufferSource(); s.buffer = buf; s.connect(oc.destination); s.start();
    var x = (await oc.startRendering()).getChannelData(0), b = Math.floor(hz * .03), a = 0, z = x.length, dinh = 0, i, nl = function (p) { var e = 0; for (var q = p; q < p + b && q < x.length; q++) e += x[q] * x[q]; return Math.sqrt(e / b); };
    for (i = 0; i < x.length; i++) dinh = Math.max(dinh, Math.abs(x[i]));
    var ng = Math.max(.004, dinh * .03); while (a < z - b && nl(a) < ng) a += b; while (z > a + b && nl(z - b) < ng) z -= b;
    a = Math.max(0, a - hz * .12 | 0); z = Math.min(x.length, z + hz * .2 | 0); var n = z - a, k = dinh ? Math.min(6, .89 / dinh) : 1, dv = new DataView(new ArrayBuffer(44 + n * 2)), chu = function (o2, t) { for (var c = 0; c < t.length; c++) dv.setUint8(o2 + c, t.charCodeAt(c)); };
    chu(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); chu(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, hz, true); dv.setUint32(28, hz * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); chu(36, 'data'); dv.setUint32(40, n * 2, true);
    for (i = 0; i < n; i++) dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[a + i] * k)) * 32767, true);
    return { blob: new Blob([dv.buffer], { type: 'audio/wav' }), giay: n / hz, to: dinh };
  };
  NK.b64 = function (blob) { return new Promise(function (r, j) { var f = new FileReader(); f.onload = function () { r(String(f.result).split(',')[1] || ''); }; f.onerror = j; f.readAsDataURL(blob); }); };
  /* giấy màu rơi khi mở được đề / khỏi lỗi */
  NK.phao = function (n) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1100;pointer-events:none'; document.body.appendChild(c);
    var W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d'), mau = ['#FFD66B', '#FF9F5A', '#6C70DC', '#3FBF93', '#F2789F'], P = [], t0 = performance.now();
    for (var i = 0; i < (n || 90); i++) P.push({ x: W / 2 + (Math.random() - .5) * W * .5, y: H * .32, u: (Math.random() - .5) * 9, v: -6 - Math.random() * 8, s: 5 + Math.random() * 6, m: mau[i % 5], q: Math.random() * 6, w: (Math.random() - .5) * .3 });
    (function v(t) { x.clearRect(0, 0, W, H); P.forEach(function (p) { p.v += .28; p.u *= .99; p.x += p.u; p.y += p.v; p.q += p.w; x.save(); x.translate(p.x, p.y); x.rotate(p.q); x.fillStyle = p.m; x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); x.restore(); }); if (t - t0 < 2600) requestAnimationFrame(v); else c.remove(); })(t0);
  };
})();
