/* Night IELTS — night-plan.js: gói tài khoản User / Pro / Học sinh.
   Dùng chung cho index.html, speaking.html, writing.html, khoahoc/night-progress.js, khoahoc/roadmap.js.

   Vai trò (users/<uid>.role):
     admin   – giáo viên, dùng mọi thứ.
     student – học sinh của giáo viên: được giao bài, vào các khoá giáo viên thêm, AI dùng key riêng.
     pro     – trả 99k/tháng: mở toàn bộ khoá học, AI dùng key riêng. Hết hạn (proUntil) → như user.
     user    – tài khoản thường (mới đăng ký): 3 buổi đầu mỗi khoá, AI miễn phí 5 phút / 5 tiếng
               cho mỗi kỹ năng qua máy chủ trung gian (apps-script/ai-proxy), dùng key của giáo viên.

   Firestore:
     publicSettings/main  { bank, acc, holder, qr, price, aiProxy, payServer }   (giáo viên sửa trong "👑 Tài khoản")
     Kho key AI: nằm ở máy chủ thanh toán (apps-script/thanh-toan, Thuộc tính KEY_POOL), không ở Firestore.
     proRequests/<uid>    { uid, email, name, photo, code, amount, status:'pending'|'approved'|'rejected', createdAt } */
(function () {
  if (window.NightPlan) return;
  var LITE = !!(document.currentScript && document.currentScript.hasAttribute('data-lite'));   // trang bài học: chỉ nối AI, không hiện nút/thông báo
  var FB_CONFIG = {
    apiKey: 'AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8',
    authDomain: 'login.nightielts.id.vn',
    projectId: 'night-ielts-land',
    storageBucket: 'night-ielts-land.firebasestorage.app',
    messagingSenderId: '408519436407',
    appId: '1:408519436407:web:a9f0b9ba23368b54427e72'
  };
  var V = '10.8.1';
  var FREE_LESSONS = 3;
  var DAY = 86400000, MONTH = 30 * DAY;
  var LS_ME = 'nightPlanMe', LS_SET = 'nightPlanSettings';
  var SKILL_NAME = { speaking: 'Speaking', writing: 'Writing' };
  /* MỘT KEY AI CHO CẢ WEB (11/2026): mọi lời gọi tới api.groq.com trên trang có night-plan.js đều được chuyển
     qua máy chủ AI của giáo viên (apps-script/ai-proxy — 1 key OpenAI). Không ai phải nhập key nữa. */
  var ONE_KEY = true, AI_PLACEHOLDER = 'night-ai';
  var _fetch = window.fetch.bind(window);
  // Máy chủ thanh toán (apps-script/thanh-toan) — mặc định, giáo viên có thể đổi trong 👑 Tài khoản → Cài đặt
  var PAY_SERVER_DEFAULT = 'https://script.google.com/macros/s/AKfycbx8EyDjs7WFXlfK2VhDT_Dpdi3XMvADi_AbDpzJIBDA-NWWrMtKR-nys0C-x_3k9tC78A/exec';
  function payServer() { return (settings && settings.payServer) || PAY_SERVER_DEFAULT; }

  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return Number(n || 0).toLocaleString('vi-VN') + 'đ'; }
  function dmy(t) { var d = new Date(t); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function hm(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function siteRoot() {
    var s = document.querySelector('script[src*="night-plan.js"]');
    try { return new URL('./', s ? s.src : location.href).href; } catch (e) { return '/'; }
  }

  /* ---------- Đọc hồ sơ tài khoản qua REST (10/12) ----------
     Safari/iPad đôi khi kẹt kết nối "Listen" của Firestore -> trang xoay lâu và không nhận gói.
     Đọc 1 tài liệu users/{uid} bằng fetch thường: nhanh, ổn định, vẫn qua luật bảo mật (gửi kèm token đăng nhập). */
  function fsVal(v) {
    if (!v) return null;
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('booleanValue' in v) return v.booleanValue;
    if ('nullValue' in v) return null;
    if ('timestampValue' in v) return Date.parse(v.timestampValue);
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsVal);
    if ('mapValue' in v) { var o = {}, f = v.mapValue.fields || {}; for (var k in f) o[k] = fsVal(f[k]); return o; }
    return null;
  }
  /* ---------- 24/12: MỞ TRANG NHANH ----------
     Đọc sớm: mã đăng nhập Firebase Auth cất sẵn trong máy (IndexedDB) đã đủ để hỏi máy chủ, nên hồ sơ và cài đặt được hỏi NGAY khi file này chạy,
     không đợi thư viện dựng xong rồi mới hỏi (nhanh hơn 0,5–1 giây). Vẫn là dữ liệu mới từ máy chủ, vẫn qua luật bảo mật.
     Đổi tài khoản, mã bị huỷ hay lỗi gì thì đi đường thường như trước. Nhiều chỗ cùng hỏi hồ sơ trong vài giây thì dùng chung một lần đọc. */
  var DOCS = 'https://firestore.googleapis.com/v1/projects/night-ielts-land/databases/(default)/documents';
  var hoSo = null;   // lần đọc hồ sơ gần nhất { uid, luc, p, som, hong }
  function goi(url, opt, ms) {   // fetch có hạn giờ, quá giờ thì huỷ
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, o = Object.assign({}, opt || {}), t; if (ctl) o.signal = ctl.signal;
    return new Promise(function (ok, hong) {
      t = setTimeout(function () { hong(new Error('rest timeout')); if (ctl) ctl.abort(); }, ms);
      _fetch(url, o).then(function (r) { if (!r.ok) { var e = new Error('rest ' + r.status); e.status = r.status; throw e; } return r.json(); }).then(ok, hong);
    }).then(function (j) { clearTimeout(t); return j; }, function (e) { clearTimeout(t); throw e; });
  }
  function goiBen(url, opt, ms, lai) {   // sau `lai` giây chưa thấy trả lời (mạng kẹt) thì gọi thêm lần nữa, bên nào về trước thì dùng
    return new Promise(function (ok, hong) {
      var xong = false, con = 1, hai = false;
      var duoc = function (v) { xong = true; ok(v); };
      var thu = function () { if (xong || hai) return; hai = true; con++; goi(url, opt, ms).then(duoc, loi); };
      var loi = function (e) { con--; if (xong) return; if (!hai && !(e.status >= 400 && e.status < 500)) return thu(); if (con <= 0) { xong = true; hong(e); } };
      goi(url, opt, ms).then(duoc, loi);
      setTimeout(thu, lai || 1500);
    });
  }
  function docHoSo(uid, tk, ms) {
    return goiBen(DOCS + '/users/' + encodeURIComponent(uid), { headers: { Authorization: 'Bearer ' + tk }, cache: 'no-store' }, ms)
      .then(function (j) { return { exists: function () { return true; }, data: function () { return fsVal({ mapValue: { fields: j.fields || {} } }); } }; },
        function (e) { if (e.status === 404) return { exists: function () { return false; }, data: function () { return undefined; } }; throw e; });
  }
  function maDaLuu() {   // { uid, tk, het, rt } của lần đăng nhập trước, không có thì null
    return new Promise(function (r) {
      setTimeout(function () { r(null); }, 700);
      try {
        var q = indexedDB.open('firebaseLocalStorageDb');
        q.onupgradeneeded = function () { try { q.transaction.abort(); } catch (e) {} };   // máy chưa từng đăng nhập: không tạo kho rỗng
        q.onerror = function (e) { try { e.preventDefault(); } catch (x) {} r(null); };
        q.onsuccess = function () {
          var d = q.result;
          try {
            if (!d.objectStoreNames.contains('firebaseLocalStorage')) { d.close(); return r(null); }
            var g = d.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').get('firebase:authUser:' + FB_CONFIG.apiKey + ':[DEFAULT]');
            g.onsuccess = function () { var v = g.result && g.result.value, x = (v && v.stsTokenManager) || {}; d.close(); r(v && v.uid && (x.accessToken || x.refreshToken) ? { uid: v.uid, tk: x.accessToken || '', het: Number(x.expirationTime) || 0, rt: x.refreshToken || '' } : null); };
            g.onerror = function () { d.close(); r(null); };
          } catch (e) { try { d.close(); } catch (x) {} r(null); }
        };
      } catch (e) { r(null); }
    });
  }
  var som = maDaLuu().then(function (x) {
    if (!x || LITE) return x;
    if (!(x.tk && x.het > Date.now() + 90000)) {   // mã quá 1 tiếng: đổi mã mới (đúng cách thư viện Firebase vẫn làm), chạy song song với thư viện
      x.tk = ''; if (!x.rt) return null;
      x.doi = goi('https://securetoken.googleapis.com/v1/token?key=' + FB_CONFIG.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(x.rt) }, 5000)
        .then(function (j) { if (!j.id_token || (j.user_id && j.user_id !== x.uid)) throw new Error('token'); x.tk = j.id_token; x.het = Date.now() + (Number(j.expires_in) || 3600) * 1000; return x.tk; });
      x.doi.catch(function () { x.doi = null; });
    }
    var h = hoSo = { uid: x.uid, luc: Date.now(), som: 1, p: (x.doi || Promise.resolve(x.tk)).then(function (tk) { return docHoSo(x.uid, tk, 3500); }) };
    h.p.catch(function () { h.hong = 1; });
    return x;
  });
  function hoiHoSo(user, ms) {
    var moi = function () {
      if (hoSo && hoSo.uid === user.uid && !hoSo.som && !hoSo.hong && Date.now() - hoSo.luc < 3000) return hoSo.p;
      var n = hoSo = { uid: user.uid, luc: Date.now(), p: null };
      n.p = user.getIdToken().then(function (tk) { return docHoSo(user.uid, tk, ms); }); n.p.catch(function () { n.hong = 1; });
      return n.p;
    };
    var h = hoSo;
    if (!(h && h.uid === user.uid && !h.hong && Date.now() - h.luc < (h.som ? 8000 : 3000))) return moi();
    return new Promise(function (ok, hong) {
      var da = false, thu = function () { if (da) return; da = true; moi().then(ok, hong); };
      h.p.then(function (v) { da = true; ok(v); }, thu);
      setTimeout(thu, 1500);
    });
  }
  window.nvUserDocREST = function (user, ms) {
    ms = ms || 5000;
    return Promise.race([som.then(function () { return hoiHoSo(user, ms); }), new Promise(function (_, j) { setTimeout(function () { j(new Error('rest timeout')); }, ms); })]);
  };
  /* hồ sơ đọc sớm của đúng tài khoản này (trang chủ dùng để bỏ màn chào sớm); không có thì null */
  window.nvHoSoSom = function (uid) { return som.then(function () { var h = hoSo; return h && h.uid === uid ? h.p.then(function (s) { return s.exists() ? s.data() : null; }) : null; }).catch(function () { return null; }); };
  /* Cài đặt chung: tài liệu công khai, đọc bằng fetch (trước đây đi qua thư viện, mất thêm gần 1 giây ở mọi trang) */
  var caiDatP = null, caiDatLuc = 0;
  function docCaiDat() {
    if (caiDatP && Date.now() - caiDatLuc < 8000) return caiDatP;
    caiDatLuc = Date.now();
    caiDatP = goiBen(DOCS + '/publicSettings/main', { cache: 'no-store' }, 4000).then(function (j) { return fsVal({ mapValue: { fields: j.fields || {} } }); });
    caiDatP.catch(function () { caiDatP = null; });
    return caiDatP;
  }
  if (!LITE) docCaiDat().catch(function () {});
  /* Ảnh QR riêng của giáo viên nằm ở publicSettings/qr, chỉ tải khi ảnh VietQR (tự điền số tiền) không hiện được */
  function qrRieng(img) {
    img.onerror = null;
    var nhan = function (u) { if (u) img.src = u; else img.style.display = 'none'; };
    if (settings && settings.qr) return nhan(settings.qr);
    goi(DOCS + '/publicSettings/qr', {}, 12000).then(function (j) { nhan((fsVal({ mapValue: { fields: j.fields || {} } }) || {}).anh); }).catch(function () { nhan(''); });
  }
  /* ---------- Firebase ---------- */
  var fbP = null;
  function fb() {
    if (fbP) return fbP;
    fbP = Promise.all([
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-firestore.js')
    ]).then(function (m) {
      /* Chờ trang tự khởi động Firebase trước (index/speaking/writing dùng initializeFirestore riêng),
         chỉ tự khởi động khi sau 6 giây trang vẫn chưa làm. */
      return new Promise(function (res) {
        var t0 = Date.now();
        (function wait() {
          if (m[0].getApps().length) return res(m[0].getApp());
          if (Date.now() - t0 > 6000) return res(m[0].initializeApp(FB_CONFIG));
          setTimeout(wait, 150);
        })();
      }).then(function (app) {
        return new Promise(function (r) { setTimeout(r, 50); }).then(function () {
          return { authM: m[1], fs: m[2], auth: m[1].getAuth(app), db: (function(F,a){try{return (/iP(hone|ad|od)|CriOS|FxiOS/.test(navigator.userAgent)||(/Safari/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|Android/.test(navigator.userAgent)))?F.initializeFirestore(a,{experimentalForceLongPolling:true}):F.getFirestore(a)}catch(e){return F.getFirestore(a)}})(m[2],app) };
        });
      });
    });
    return fbP;
  }

  /* ---------- Vai trò ---------- */
  function effRole(u) {
    if (!u) return 'guest';
    var r = u.role || 'user', now = Date.now();
    if (r === 'teacher') { if (u.tPlan && Number(u.tPlan.until) > now) return 'pro'; r = Number(u.proUntil) > now ? 'pro' : 'user'; }   // 12/12 gói giáo viên: dùng như Pro/Astra
    if (r === 'pro' && !(Number(u.proUntil) > now)) r = 'user';
    if (r === 'pro' && (u.tier === 'speaking' || u.tier === 'writing')) r = 'user';          // 14/12 gói lẻ: như miễn phí, chỉ AI kỹ năng đã mua là không giới hạn
    if (r === 'user' && u.viaT && Number(u.viaT.until) > now) return 'pro';                // học sinh trong lớp của giáo viên còn hạn
    return r;
  }
  /* gói giáo viên còn hạn? */
  /* chỉ có quyền nhờ lớp của giáo viên (tài khoản thường + viaT còn hạn) */
  function classOnly(u) { u = u || me; return !!u && (u.role || 'user') === 'user' && !!u.viaT && Number(u.viaT.until) > Date.now(); }
  function isTeacher(u) { return !!u && u.role === 'teacher' && !!u.tPlan && Number(u.tPlan.until) > Date.now(); }
  var me = lsGet(LS_ME), settings = lsGet(LS_SET) || {};
  /* 24/12: món mới mở sẵn cho học viên khi admin chưa đụng tới công tắc (trang chủ → Công tắc món mới). Admin gạt tắt thì tắt. */
  var MOI_SAN = { chuyen: true, thutruoc: true, benhan: true, nhinlai: true, giahan: true };
  var initP = null, fbO = null, bootUid, canhTk = 0;
  /* 26/12: đăng xuất Gmail này rồi đăng nhập Gmail khác (hoặc mở trang lúc chưa đăng nhập rồi mới đăng nhập) mà không tải lại trang:
     phải đọc lại gói của đúng người đang đăng nhập, không dùng lại kết quả của người trước. bootUid = người mà `me` đang nói tới. */
  function uidNay() { var u = fbO && fbO.auth.currentUser; return u ? u.uid : ''; }
  function khacNguoi() { return bootUid !== undefined && uidNay() !== bootUid; }
  function boot() {
    if (initP && !khacNguoi()) return initP;
    if (khacNguoi()) me = null;
    bootUid = undefined;
    initP = fb().then(function (o) {
      fbO = o;
      var nhanCD = function (d) { settings = d || {}; settings.moi = Object.assign({}, MOI_SAN, settings.moi || {}); lsSet(LS_SET, settings); showSupportBtn(); };
      var setP = docCaiDat().then(nhanCD, function () {
        var cu = o.fs.getDoc(o.fs.doc(o.db, 'publicSettings', 'main')).then(function (s) { nhanCD(s.exists() ? s.data() : {}); }).catch(function () {});
        return settings && settings.aiProxy ? null : cu;   // có bản lưu trên máy thì vào trang luôn, bản mới tới sau
      });
      var meP = new Promise(function (res) {
        var unsub = o.authM.onAuthStateChanged(o.auth, function (user) {
          unsub();
          bootUid = user ? user.uid : '';
          if (!canhTk) { canhTk = 1; setTimeout(function () { o.authM.onAuthStateChanged(o.auth, function () { if (khacNguoi()) boot(); }); }, 0); }
          if (!user) { me = null; lsSet(LS_ME, null); return res(); }
          window.nvUserDocREST(user).catch(function () { return o.fs.getDoc(o.fs.doc(o.db, 'users', user.uid)); }).then(function (s) {
            if (uidNay() !== user.uid) return res();   // đang đọc dở thì người dùng đổi tài khoản: bỏ kết quả cũ
            var d = s.exists() ? s.data() : { role: 'user' };
            if (s.exists() && !d.role) o.fs.updateDoc(o.fs.doc(o.db, 'users', user.uid), { role: 'user' }).catch(function () {});   // hồ sơ thiếu vai trò -> User (không tự thành Học sinh)
            me = { uid: user.uid, email: user.email || d.email || '', name: user.displayName || d.name || '', photo: user.photoURL || d.photo || '', role: d.role || 'user', groqKey: d.groqKey || '', proUntil: d.proUntil || 0, tier: d.tier || '', buys: d.buys || {}, tPlan: d.tPlan || null, viaT: d.viaT || null, gop: d.gop || null };
            lsSet(LS_ME, me); syncManagedKey(); res();
            waitPaid(o, user.uid);
          }).catch(function () { res(); });
        });
      });
      return Promise.all([setP, meP]).then(function () { maybeClaimKey(); if (document.body) renewNudge(); else document.addEventListener('DOMContentLoaded', function () { renewNudge(); }); return me; });
    }).catch(function () { return me; });
    return initP;
  }
  /* ---------- Kho key AI (máy chủ thanh toán) ---------- */
  function payApi(action, extra) {
    if (!payServer()) return Promise.reject(new Error('Chưa có link máy chủ thanh toán (👑 Tài khoản → Cài đặt).'));
    return fb().then(function (o) {
      var u = o.auth.currentUser; if (!u) throw new Error('Chưa đăng nhập');
      return u.getIdToken();
    }).then(function (tok) {
      return fetch(payServer(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action, idToken: tok }, extra || {})) });
    }).then(function (r) { if (!r.ok) throw new Error('Máy chủ bận (' + r.status + ')'); return r.json(); })
      .then(function (j) { if (j && j.error) throw new Error(j.error === 'forbidden' ? 'Không có quyền' : j.error); return j; });
  }
  /* Pro / Astra còn hạn mà chưa có key riêng → tự xin 1 key trong kho (tối đa 1 lần / 10 phút mỗi máy) */
  function maybeClaimKey() {
    try {
      if (ONE_KEY || !me || effRole(me) !== 'pro' || me.groqKey || !payServer()) return;
      var k = 'nightKeyClaimAt', last = Number(sessionStorage.getItem(k) || 0);
      if (Date.now() - last < 10 * 60000) return;
      sessionStorage.setItem(k, String(Date.now()));
      payApi('claim').then(function (j) {
        if (j && j.key) { me.groqKey = j.key; lsSet(LS_ME, me); syncManagedKey(); pill('🔑 Tài khoản của bạn đã được cấp AI riêng — dùng thoải mái nhé!', 4000); }
      }).catch(function () {});
    } catch (e) {}
  }
  /* Tài khoản Pro: key Groq do admin cấp riêng (users/<uid>.groqKey) → tự điền vào máy, khoá ô nhập key.
     Học sinh: tự nhập key như cũ. Hết Pro → gỡ key được cấp khỏi máy. */
  var GK = 'nightIeltsGroqCfg';
  function syncManagedKey() {
    var cfg = {}; try { cfg = JSON.parse(localStorage.getItem(GK) || '{}') || {}; } catch (e) {}
    var pro = effRole(me) === 'pro', k = me && me.groqKey;
    if (ONE_KEY) {
      // Tài khoản không phải admin: ghi "key giả" để các trang thấy AI đã sẵn sàng; lời gọi thật đi qua máy chủ.
      if (me && effRole(me) !== 'admin') {
        if (cfg.apiKey !== AI_PLACEHOLDER || !cfg.managed) { cfg.apiKey = AI_PLACEHOLDER; cfg.managed = true; try { localStorage.setItem(GK, JSON.stringify(cfg)); } catch (e) {} }
        try { if (!localStorage.getItem('nightIeltsGroqApiKey')) localStorage.setItem('nightIeltsGroqApiKey', AI_PLACEHOLDER); } catch (e) {}
      } else if (cfg.managed && cfg.apiKey === AI_PLACEHOLDER && !me) { delete cfg.apiKey; delete cfg.managed; try { localStorage.setItem(GK, JSON.stringify(cfg)); } catch (e) {} }
    }
    else if (pro && k) { if (cfg.apiKey !== k || !cfg.managed) { cfg.apiKey = k; cfg.managed = true; try { localStorage.setItem(GK, JSON.stringify(cfg)); } catch (e) {} } }
    else if (cfg.managed) { delete cfg.apiKey; delete cfg.managed; try { localStorage.setItem(GK, JSON.stringify(cfg)); } catch (e) {} }
    lockKeyInputs();
  }
  /* User (miễn phí) và Pro / Astra không tự nhập key: ẩn nút bánh răng "Cấu hình Groq API Key".
     Bấm vào chỗ nào gọi tới cửa sổ nhập key thì User được mời nâng cấp, Pro được báo key do Night IELTS cấp. */
  function hideKeyUI() {
    var r = effRole(me), raw = me && me.role;
    if (!me || !(r === 'user' || r === 'pro' || raw === 'pro' || (ONE_KEY && r === 'student'))) return;
    var run = function () {
      if (!document.getElementById('npl-nokey-css')) { var st = document.createElement('style'); st.id = 'npl-nokey-css'; st.textContent = '#groqSettingsBtn,.btn.gear,#groqGearDot{display:none!important}'; document.head.appendChild(st); }
      var orig = window.openGroqSettingsModal;
      if (orig && !orig.__npl) {
        var f = function () {
          if (ONE_KEY && effRole(me) !== 'user') { pill('AI đã được Night IELTS kết nối sẵn cho tài khoản của bạn — không cần nhập key.', 4000); return; }
          if (effRole(me) === 'pro') { if (me && me.groqKey) return orig.apply(this, arguments); pill('Key AI của tài khoản bạn đang được Night IELTS cấp, chờ một lát nhé.', 4000); return; }
          openUpgrade('AI không giới hạn dành cho tài khoản ⭐ Pro / 🌟 Astra.', 'pro');
        };
        f.__npl = true; window.openGroqSettingsModal = f;
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
    setTimeout(run, 1500);
  }
  function lockKeyInputs() {
    hideKeyUI();
    if (ONE_KEY || effRole(me) !== 'pro') return;
    var run = function () {
      ['groqModalKeyInput', 'groqKeyInput'].forEach(function (id) {
        var el = document.getElementById(id); if (!el || el.dataset.nplLocked) return;
        el.dataset.nplLocked = '1'; el.disabled = true; el.type = 'password';
        el.value = (me && me.groqKey) || '';
        el.placeholder = 'Night IELTS sẽ cấp key cho tài khoản Pro';
        var n = document.createElement('p'); n.style.cssText = 'font-size:12px;color:#6B6B78;margin:4px 0 8px';
        n.textContent = (me && me.groqKey) ? 'Key AI do Night IELTS cấp riêng cho tài khoản Pro của bạn — không cần nhập. Lỗi thì nhắn admin.' : 'Tài khoản Pro: Night IELTS sẽ cấp key AI riêng cho bạn (thường trong ngày). Chưa có thì nhắn admin.';
        el.insertAdjacentElement('afterend', n);
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  }
  function ensure() { if (!me || !initP) initP = null; return boot(); }
  function role() { return effRole(me); }
  function skillPlan(u) { u = u || me; return u && (u.role === 'pro' || u.role === 'teacher') && Number(u.proUntil) > Date.now() && SKILL_PLANS[u.tier] ? u.tier : ''; }
  /* Được dùng AI miễn phí (key của giáo viên, có giới hạn)? Chỉ tài khoản thường / Pro đã hết hạn. */
  function freeOK() { return role() === 'user'; }
  /* Quyền vào khoá: 'full' | 'free' (3 buổi đầu) */
  function courseAccess(u, enrolled) {
    var r = effRole(u);
    if (r === 'admin' || (r === 'pro' && tierOf(u) === 'astra')) return 'full';
    if (r === 'student' && enrolled) return 'full';
    return 'free';
  }
  function lessonFree(n) { return Number(n) > 0 && Number(n) <= FREE_LESSONS; }

  /* ---------- Giao diện ---------- */
  var CSS = '.npl-ov{position:fixed;inset:0;z-index:100050;background:rgba(36,36,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#24242A}' +
    '.npl-bx{width:100%;max-width:520px;max-height:calc(100vh - 32px);display:flex;flex-direction:column;background:#24242A;border-radius:28px;padding:8px;box-shadow:0 30px 60px -30px rgba(0,0,0,.6)}' +
    '.npl-bx.wide{max-width:860px}' +
    '.npl-in{background:#fff;border-radius:22px;padding:22px 20px;overflow:auto}' +
    '.npl-hd{display:flex;align-items:center;gap:10px;margin-bottom:12px}.npl-hd h2{flex:1;margin:0;font-size:20px;font-weight:800}' +
    '.npl-x{border:0;background:#F1F1F6;width:34px;height:34px;border-radius:50%;font-size:18px;cursor:pointer;color:#555}' +
    '.npl-old{color:#9CA3AF;font-weight:600;font-size:.72em;margin-right:4px;text-decoration:line-through}.npl-price .npl-old{font-size:16px}.npl-m .npl-old{display:block;font-size:11px;margin:2px 0 0}.npl-off{background:#DC2626;color:#fff;font-weight:800;font-size:12px;border-radius:999px;padding:2px 8px;align-self:center}' +
    '.npl-price{display:flex;align-items:baseline;gap:6px;margin:4px 0 12px}.npl-price b{font-size:30px;font-weight:800;color:#C2410C}.npl-price span{color:#6B6B78;font-size:14px}' +
    '.npl-plan.lite{padding:12px;display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch}.npl-plan.lite ul{font-size:12px}.npl-day{display:block;font-size:12px;font-weight:700;color:#7C3AED;margin-top:2px}.npl-nudge{display:flex;align-items:center;gap:10px;background:#F5F3FF;border:1px solid #DDD6FE;border-radius:16px;padding:10px 12px;margin:0 0 10px;font-size:13px;line-height:1.45;color:#3B0764}.npl-nudge span{flex:1}.npl-nudge button{flex:none;border:0;border-radius:999px;background:#7C3AED;color:#fff;font:inherit;font-weight:800;font-size:13px;padding:8px 14px;cursor:pointer}.npl-ms.one{grid-template-columns:1fr}@media(max-width:520px){.npl-plans .npl-plan.lite{grid-column:auto}.npl-plans{grid-template-columns:1fr 1fr!important}.npl-plans .npl-plan:not(.lite){grid-column:1/-1}}' +
    '.npl-plans.npl-1{grid-template-columns:1fr!important}.npl-khac{display:block;margin:0 auto 12px;border:0;background:none;color:#40308A;font:inherit;font-weight:800;font-size:14px;padding:8px 12px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}.npl-price{flex-wrap:wrap}.npl-price .npl-off{color:#fff}.npl-uu{display:flex;align-items:center;gap:14px;background:#FFF0CF;color:#24242A;border-radius:18px;padding:12px 16px;margin:0 0 12px}.npl-uu img{width:64px;height:64px;object-fit:contain;flex:none}.npl-uu b{display:block;font-size:17px;font-weight:800;line-height:1.3}.npl-uu span{display:block;margin-top:3px;font-size:13.5px;line-height:1.5;color:#4A4A57}' +
    '.npl-plans{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:6px 0 10px}@media(max-width:520px){.npl-plans{grid-template-columns:1fr}}.npl-plan{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;position:relative;text-align:left;padding:14px;border:2px solid #E4E4EC;border-radius:18px;background:#fff;font:inherit;cursor:pointer}.npl-plan.on{border-color:#F59E0B;background:#FFFBEB;box-shadow:0 10px 24px -14px rgba(245,158,11,.6)}.npl-plan.astra.on{border-color:#7C3AED;background:#F5F3FF;box-shadow:0 10px 24px -14px rgba(124,58,237,.6)}.npl-plan>b{display:block;font-size:17px}.npl-pp{display:block;font-size:20px;font-weight:800;color:#C2410C;margin:2px 0 6px}.npl-plan.astra .npl-pp{color:#6D28D9}.npl-pp small{font-size:12px;color:#6B6B78;font-weight:600}.npl-plan ul{margin:0;padding-left:16px;font-size:12.5px;line-height:1.45;color:#3F3F46}.npl-hot{position:absolute;top:-9px;right:10px;white-space:nowrap;line-height:1.4;background:#7C3AED;color:#fff;font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:99px}' +
    '.npl-ms{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px}.npl-m{position:relative;padding:10px 6px;border:2px solid #E4E4EC;border-radius:14px;background:#fff;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px}.npl-m b{font-size:14px}.npl-m span{font-size:13px;font-weight:700;color:#3F3F46}.npl-m small{font-size:11px;color:#059669;font-weight:700}.npl-m.on{border-color:#24242A;background:#24242A}.npl-m.on b,.npl-m.on span{color:#fff}.npl-m.on small{color:#6EE7B7}.npl-m .npl-hot{right:50%;transform:translateX(50%);background:#F59E0B}' +
    '.npl-cmp{margin:0 0 12px;border-radius:14px;background:#F7F7FA;padding:10px 12px}.npl-cmp summary{cursor:pointer;font-weight:800;font-size:13.5px}.npl-cmp table{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:8px;min-width:470px}.npl-cmp th,.npl-cmp td{padding:6px 5px;border-top:1px solid #E7E7EE;text-align:center;vertical-align:top}.npl-cmp tbody th{text-align:left;font-weight:700;max-width:170px}.npl-cmp thead th{font-size:12px;color:#55555f}.npl-cmp td:last-child{background:#FFF8E6}' +
    '.npl-up{margin:0 0 12px;border-radius:16px;padding:12px 14px;background:linear-gradient(135deg,#FFF7E0,#FFE9F1);border:1.5px solid #FCD34D}.npl-up b.t{display:block;font-size:14.5px;margin-bottom:4px}.npl-up p{margin:0 0 8px;font-size:13px;line-height:1.5;color:#55555f}' +
    '.npl-ul{margin:0 0 14px;padding:0;list-style:none}.npl-ul li{padding:6px 0 6px 26px;position:relative;font-size:14px;line-height:1.5}.npl-ul li:before{content:"✓";position:absolute;left:4px;top:6px;color:#16A34A;font-weight:800}' +
    '.npl-pay{display:flex;gap:14px;align-items:flex-start;background:#FFF7ED;border:1.5px solid #FED7AA;border-radius:18px;padding:12px;margin-bottom:12px;flex-wrap:wrap}' +
    '.npl-pay img{width:150px;height:150px;object-fit:contain;background:#fff;border-radius:12px;flex:none}' +
    '.npl-kv{flex:1;min-width:200px;font-size:14px}.npl-kv div{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px dashed #FED7AA}.npl-kv div:last-child{border:0}.npl-kv span{color:#6B6B78}.npl-kv b{text-align:right;word-break:break-all}' +
    '.npl-cp{border:0;background:#24242A;color:#fff;font:700 11px inherit;font-family:inherit;padding:3px 8px;border-radius:999px;cursor:pointer;margin-left:6px}' +
    '.npl-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;cursor:pointer;background:#24242A;color:#fff;font:800 14px inherit;font-family:inherit;padding:12px 18px;border-radius:999px;text-decoration:none}' +
    '.npl-btn.gold{background:linear-gradient(135deg,#F59E0B,#EA580C)}.npl-btn.ghost{background:#F1F1F6;color:#24242A}.npl-btn.green{background:#16A34A}.npl-btn.red{background:#E11D48}.npl-btn.sm{padding:7px 12px;font-size:12px}' +
    '.npl-btn:disabled{opacity:.55;cursor:default}' +
    '.npl-note{font-size:13px;color:#6B6B78;line-height:1.55;margin:10px 0 0}.npl-ok{background:#ECFDF5;color:#065F46;border-radius:14px;padding:10px 12px;font-size:14px;margin:8px 0}' +
    '.npl-tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap}.npl-tab{border:0;background:#F1F1F6;color:#24242A;font:700 13px inherit;font-family:inherit;padding:8px 14px;border-radius:999px;cursor:pointer}.npl-tab[aria-selected=true]{background:#24242A;color:#fff}' +
    '.npl-grant{background:#F7F5FF;border:1px solid #E4DEFF;border-radius:18px;padding:12px;margin:0 0 14px}.npl-gh{display:flex;flex-direction:column;margin:0 0 8px}.npl-gh b{font-size:15px}.npl-gh span{font-size:12px;color:#6B6B78}.npl-gl{font-size:12px;font-weight:800;color:#6B6B78;margin:12px 0 6px}.npl-gl small{font-weight:600}.npl-gok{margin:12px 0 10px;font-size:14px}.npl-gpick{cursor:pointer;margin:6px 0 0}.npl-gpick:hover{background:#EEEAFE}' +
    '.npl-seg{display:flex;gap:6px;padding:5px;background:#F1F1F5;border-radius:16px;margin-bottom:10px}.npl-seg button{flex:1;padding:10px 8px;border:0;border-radius:12px;background:transparent;font:inherit;font-weight:800;font-size:14px;color:#6B6B78;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}.npl-seg button span{background:#fff;border-radius:99px;padding:1px 8px;font-size:12px}.npl-seg button em{font-style:normal;font-size:11px;background:#FEF3C7;color:#92400E;border-radius:99px;padding:2px 7px}.npl-seg button.on{background:#24242A;color:#fff}.npl-seg button.on span{background:rgba(255,255,255,.2)}' +
    '.npl-row{display:flex;align-items:center;gap:10px;padding:10px;border:1.5px solid #EEEEF4;border-radius:16px;margin-bottom:8px;flex-wrap:wrap}' +
    '.npl-row img{width:36px;height:36px;border-radius:50%;object-fit:cover;flex:none;background:#eee}.npl-who{flex:1;min-width:150px;font-size:13px;line-height:1.35}.npl-who b{font-size:14px}.npl-who small{color:#6B6B78;display:block;word-break:break-all}' +
    '.npl-tag{font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;background:#F1F1F6}.npl-tag.pro{background:#FEF3C7;color:#92400E}.npl-tag.student{background:#E0E7FF;color:#3730A3}.npl-tag.admin{background:#24242A;color:#fff}.npl-tag.user{background:#F1F5F9;color:#475569}' +
    '.npl-sel,.npl-inp{border:1.5px solid #E5E5EE;border-radius:12px;padding:8px 10px;font:600 13px inherit;font-family:inherit;background:#fff;color:#24242A}.npl-inp{width:100%;box-sizing:border-box}' +
    '.npl-f{display:block;margin:0 0 12px}.npl-f>span{display:block;font-size:12px;font-weight:800;color:#6B6B78;margin-bottom:5px}' +
    '.npl-pill{position:fixed;left:14px;bottom:14px;z-index:100040;background:#24242A;color:#fff;font:700 13px "Plus Jakarta Sans",system-ui,sans-serif;padding:10px 14px;border-radius:999px;box-shadow:0 10px 30px -10px rgba(0,0,0,.5);max-width:calc(100vw - 28px);transition:opacity .4s}' +
    '.npl-pill a{color:#FCD34D;margin-left:6px;cursor:pointer;text-decoration:underline}' +
    '.npl-badge{display:inline-flex;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#E11D48;color:#fff;font-size:10px;font-weight:800;align-items:center;justify-content:center;margin-left:6px}';
  function css() { if (document.getElementById('npl-css')) return; var s = document.createElement('style'); s.id = 'npl-css'; s.textContent = CSS; document.head.appendChild(s); }
  function modal(html, wide) {
    css();
    var ov = document.createElement('div'); ov.className = 'npl-ov';
    ov.innerHTML = '<div class="npl-bx' + (wide ? ' wide' : '') + '"><div class="npl-in">' + html + '</div></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.npl-x')) ov.remove(); });
    document.body.appendChild(ov);
    return ov;
  }
  function copyBtn(text) { return '<button type="button" class="npl-cp" data-cp="' + esc(text) + '">Copy</button>'; }
  function wireCopy(root) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cp]'); if (!b) return;
      var t = b.getAttribute('data-cp');
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = 'Đã copy'; }, function () { b.textContent = t; });
    });
  }
  /* VietQR: ảnh QR có sẵn số tiền + nội dung CK (quét là điền hết). Đoán mã ngân hàng từ tên giáo viên nhập. */
  var BANKS = [['vietcombank|vcb','970436'],['vietinbank|ctg|icb','970415'],['bidv','970418'],['agribank|vba','970405'],['techcombank|tcb','970407'],['mbbank|mb bank|^mb$|quan doi','970422'],['acb|a chau','970416'],['vpbank|vp bank','970432'],['tpbank|tp bank|tien phong','970423'],['sacombank|stb','970403'],['hdbank','970437'],['vib','970441'],['shb','970443'],['ocb|phuong dong','970448'],['msb|maritime','970426'],['seabank','970440'],['eximbank|eib','970431'],['lpbank|lienviet|lpb','970449'],['vietcapital|ban viet','970454'],['abbank','970425'],['namabank|nam a','970428'],['bac a|bab','970409'],['pvcombank','970412'],['kienlong','970452'],['cake','546034'],['ubank','546035'],['timo','963388'],['scb','970429'],['dong a','970406'],['baoviet','970438'],['saigonbank','970400'],['vietabank|viet a','970427'],['ncb|quoc dan','970419'],['pgbank','970430'],['oceanbank','970414'],['gpbank','970408'],['vrb','970421'],['woori','970457'],['shinhan','970424'],['uob','970458'],['cimb','422589'],['public bank','970439'],['hong leong','970442'],['standard chartered','970410'],['vikki','970406']];
  function bankBin(name) {
    var n = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
    if (/^\d{6}$/.test(n)) return n;
    for (var i = 0; i < BANKS.length; i++) if (new RegExp(BANKS[i][0]).test(n)) return BANKS[i][1];
    return '';
  }
  function anhQR(dq) { return '<img src="' + (dq ? esc(dq) : 'data:,') + '" alt="QR chuyển khoản" onerror="NightPlan.qrRieng(this)">'; }
  function vietQR(st, amount, info) {
    var bin = bankBin(st.bank), acc = String(st.acc || '').replace(/\s/g, '');
    if (!bin || !acc) return '';
    return 'https://img.vietqr.io/image/' + bin + '-' + encodeURIComponent(acc) + '-compact2.png?amount=' + Math.round(amount || 0) + '&addInfo=' + encodeURIComponent(info || '') + '&accountName=' + encodeURIComponent(st.holder || '');
  }
  function payCode(uid, plan, months) { return (plan ? 'NIGHT' + (plan === 'astra' ? 'A' : 'P') + (months || 1) : 'NIGHTPRO') + ' ' + String(uid || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase(); }
  /* ---------- Gói: Pro (AI chấm Speaking + Writing) · Astra (AI + mọi khoá học) ---------- */
  var PLAN_DEF = {
    pro: { name: 'Pro', icon: '⭐', prices: { 1: 49000, 3: 129000, 6: 229000 }, perks: ['AI chấm chữa <b>Speaking</b> và <b>Writing</b> không giới hạn', 'Gợi ý AI khi viết, sửa lỗi, phân tích band chi tiết', '<b>Vườn từ vựng</b> không giới hạn: lưu từ, web nhắc ôn đúng lúc sắp quên', 'Luyện phát âm từng âm không giới hạn', '<span style="color:#9F1239">Không gồm khoá học</span>'] },
    astra: { name: 'Astra', icon: '🌟', prices: { 1: 79000, 3: 199000, 6: 359000 }, perks: ['<b>Tất cả quyền lợi gói Pro</b> (AI chấm Speaking, Writing không giới hạn)', 'Mở <b>cả 5 khoá học</b>: Giao tiếp, Speaking 6.0, Writing 6.0→8.0, 25 Chuyên đề, Tiếng Trung', 'Chép chính tả Listening bằng audio gốc'] },
    /* 28/12: Pro về lại 49k / 129k / 229k, NGƯNG BÁN gói lẻ Speaking / Writing (chỉ còn Pro và Astra). Người đã mua gói lẻ vẫn dùng tới hết hạn, nên định nghĩa bên dưới giữ nguyên.
       Giá đang chạy nằm ở publicSettings/main.plans (máy chủ tiền đọc ở đó để kiểm số tiền): đổi giá thì đổi trong Cài đặt, không chỉ sửa ở đây. */
    /* 14/12: gói lẻ 1 kỹ năng — chỉ bán theo tháng, chỉ mở AI của kỹ năng đó (phần còn lại như tài khoản miễn phí) */
    speaking: { name: 'Speaking', icon: '', prices: { 1: 39000 }, perks: ['AI chấm chữa <b>Speaking</b> — <b>25 lượt / ngày</b>', '<span style="color:#9F1239">Không gồm Writing, luyện phát âm từng âm, Vườn từ vựng, khoá học</span>'] },
    writing: { name: 'Writing', icon: '', prices: { 1: 39000 }, perks: ['AI chấm chữa <b>Writing</b> + gợi ý khi viết không giới hạn', '<span style="color:#9F1239">Không gồm Speaking, Vườn từ vựng, khoá học</span>'] }
  };
  var SKILL_PLANS = { speaking: 1, writing: 1 };
  /* 24/12: quyền lợi của món mới, chỉ hiện khi món đó đang mở cho học viên (publicSettings/main.moi) */
  function perksOf(k) {
    var L = PLAN_DEF[k].perks.slice(), m = (settings && settings.moi) || {}, t = [];
    if (k === 'astra') {
      if (m.chuyen) t.push('<b>Kho chuyện</b> không giới hạn: kể chuyện thật của bạn, web gắn vào từng đề Part 2');
      if (m.benhan) t.push('<b>Bệnh án lỗi</b> đầy đủ cho cả 4 kỹ năng, luyện không giới hạn');
      if (m.khoy) t.push('<b>Kho ý Writing</b>: đủ 12 nhóm ý cho 140 đề Task 2');
      if (m.giongminh) t.push('<b>Nghe chính mình</b>: bạn nói, web sửa lỗi rồi nói lại câu đúng bằng giọng của bạn');
      L.splice(2, 0, t.join('</li><li>'));
    }
    if (k === 'pro') {   // Bệnh án dùng đủ, mấy món còn lại dùng thử
      if (m.benhan) L.splice(L.length - 1, 0, 'Bệnh án lỗi đầy đủ');
      var thu = [m.chuyen ? '3 chuyện trong Kho chuyện' : '', m.khoy ? '3 nhóm ý Writing' : '', m.giongminh ? 'nghe 10 câu đã sửa bằng giọng của bạn' : ''].filter(Boolean);
      if (thu.length) L.splice(L.length - 1, 0, 'Dùng thử: ' + thu.join(', '));
    }
    return L.filter(Boolean);
  }
  /* mấy món Pro mới chỉ được dùng thử, lên Astra là dùng đủ */
  function themAstra() {
    var m = (settings && settings.moi) || {}, t = [m.chuyen ? 'Kho chuyện không giới hạn' : '', m.khoy ? 'đủ 12 nhóm ý Writing' : '', m.giongminh ? 'nghe câu đã sửa bằng giọng của bạn mỗi ngày' : ''].filter(Boolean);
    return t.length ? ', ' + t.join(', ') : ' + chép chính tả Listening';
  }
  function monthsOf(plan) { return SKILL_PLANS[plan] ? [1] : MONTHS; }
  /* đổi gói công bằng: thời gian còn lại của gói cũ quy ra tiền theo giá 1 tháng rồi đổi sang gói mới */
  var RANK = { speaking: 1, writing: 1, pro: 2, astra: 3 };
  function curTier(u) { return u && (u.role === 'pro' || u.role === 'teacher') && Number(u.proUntil) > Date.now() ? (PLAN_DEF[u.tier] ? u.tier : 'astra') : ''; }
  function planAfter(u, tier, months) {
    var now = Date.now(), cur = curTier(u), add = months * MONTH;
    if (!cur || cur === tier) return { tier: tier, until: Math.max(now, Number(u && u.proUntil) || 0) + add };
    var v = function (t) { return planPrice(t, 1); };
    if (RANK[cur] > RANK[tier]) return { tier: cur, until: Number(u.proUntil) + Math.round(add * v(tier) / v(cur)), kept: true };
    return { tier: tier, until: now + Math.round((Number(u.proUntil) - now) * v(cur) / v(tier)) + add };
  }
  var MONTHS = [1, 3, 6];
  /* Bảng so sánh nhanh các gói — để người mua không chọn nhầm */
  function compareHtml() {
    var y = '<b style="color:#15803D">✓</b>', n = '<span style="color:#C4C4CE">—</span>';
    var rows = [
      ['AI chấm Speaking', '2 lượt / ngày', '2 lượt / ngày', 'gói Speaking: ' + y + ' 25 lượt / ngày', y + ' không giới hạn', y + ' không giới hạn'],
      ['AI chấm Writing + gợi ý khi viết', 'thử 1 bài', 'thử 1 bài', 'gói Writing: ' + y + ' không giới hạn', y + ' không giới hạn', y + ' không giới hạn'],
      ['Luyện phát âm từng âm', '5 lượt / ngày', '5 lượt / ngày', '5 lượt / ngày', y, y],
      ['Vườn từ vựng', n, n, n, y, y],
      ['Khoá học (Giao tiếp, Speaking 6.0, Writing, 25 Chuyên đề, Tiếng Trung)', 'buổi học thử', '<b>1 khoá</b> bạn chọn, 30 ngày', n, n, y + ' <b>cả 5 khoá</b>'],
      ['Chép chính tả Listening (audio gốc)', n, n, n, n, y],
      (settings && settings.moi || {}).chuyen ? ['Kho chuyện: chuyện thật gắn vào đề Part 2', '1 chuyện', '1 chuyện', '3 chuyện', '3 chuyện', y + ' không giới hạn'] : null,
      (settings && settings.moi || {}).benhan ? ['Bệnh án lỗi: chữa lỗi nói, viết, bẫy đọc, nghe', '1 lỗi, 1 bẫy', '1 lỗi, 1 bẫy', y, y, y] : null,
      (settings && settings.moi || {}).khoy ? ['Kho ý cho Writing Task 2', '1 nhóm', '1 nhóm', '3 nhóm', '3 nhóm', y + ' đủ 12 nhóm'] : null,
      (settings && settings.moi || {}).giongminh ? ['Nghe chính mình: web nói câu đã sửa bằng giọng của bạn', 'thử 2 câu', 'thử 2 câu', 'thử 10 câu', 'thử 10 câu', y + ' 25 câu / ngày'] : null,
      (settings && settings.moi || {}).demthi ? ['Đêm thi Listening + Reading mỗi Chủ nhật', y, y, y, y, y] : null,
      ['Giá', '0đ', money(coursePrice()) + ' / khoá', money(planPrice('speaking', 1)) + ' / tháng / kỹ năng', money(planPrice('pro', 1)) + ' / tháng', money(planPrice('astra', 1)) + ' / tháng']
    ];
    return '<details class="npl-cmp"><summary>So sánh kỹ hai gói</summary><div style="overflow-x:auto"><table><thead><tr><th></th><th>Miễn phí</th><th>Mua lẻ 1 khoá</th><th>⭐ Pro</th><th>🌟 Astra</th></tr></thead><tbody>' +
      rows.filter(Boolean).map(function (r) { r = r.slice(0, 3).concat(r.slice(4)); return '<tr>' + r.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<th>' + c + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></details>';
  }
  /* Giá gốc hiển thị (gạch ngang): giá bán đang là giá đã giảm 20% → giá gốc = giá bán / 0,8, làm tròn nghìn */
  var LIST_OFF = 20;
  function listPrice(p) { return Math.round(p / (1 - LIST_OFF / 100) / 1000) * 1000; }
  function oldP(p, plan) { return plan && plan !== 'astra' ? '' : '<s class="npl-old">' + money(listPrice(p)) + '</s>'; }   // 14/12: chỉ Astra còn giá gốc gạch ngang
  function offTag() { return '<span class="npl-off">−' + LIST_OFF + '%</span>'; }
  function planPrice(plan, m) {
    var sp = settings && settings.plans && settings.plans[plan];
    var v = sp && Number(sp[m]); return v > 0 ? v : (PLAN_DEF[plan].prices[m] || PLAN_DEF[plan].prices[1] * m);
  }
  /* 28/12: GIA HẠN TRƯỚC NGÀY HẾT GÓI ĐƯỢC GIẢM 20% (công tắc publicSettings/main.moi.giahan). Hiện khi gói còn 7 ngày trở lại, hết ngày cuối là thôi.
     Giá sau giảm = đúng 80% giá gói: máy chủ tiền (apps-script/thanh-toan) nhận từ 80% trở lên, giảm sâu hơn hay làm tròn xuống là gói KHÔNG tự mở. */
  var RENEW_OFF = 20, RENEW_DAYS = 7;
  function uuDai(u) {
    var t = u && u.role === 'pro' ? Number(u.proUntil) || 0 : 0, n = Date.now();
    return !!(t && settings && settings.moi && settings.moi.giahan && giamDuoc(PLAN_DEF[u.tier] ? u.tier : 'astra') && t - n <= RENEW_DAYS * DAY && vnDay(n) <= vnDay(t - 1));
  }
  /* Máy chủ tiền chỉ nhận từ 80% giá nó đang biết. Giá Pro mới (49k) phải có trong publicSettings/main.plans.pro thì 80% của 49k mới được nhận; chưa có thì tạm không giảm gói Pro. */
  function giamDuoc(plan) { return plan === 'astra' || !!(settings && settings.plans && settings.plans.pro && Number(settings.plans.pro[1]) > 0); }
  function renewPrice(plan, m) { if (!giamDuoc(plan)) return planPrice(plan, m); return Math.ceil(planPrice(plan, m) * (100 - RENEW_OFF) / 100); }
  /* Gói của tài khoản Pro còn hạn: tier 'pro' = chỉ AI; 'astra' hoặc không ghi (Pro mua trước khi chia gói) = AI + khoá học */
  /* Gói giáo viên (12/12): [số học sinh][số tháng] = giá (đồng) */
  var TEACHER_PRICES = {
    pro: { 15: { 1: 250000, 3: 690000, 6: 1290000 }, 30: { 1: 450000, 3: 1250000, 6: 2390000 }, 60: { 1: 790000, 3: 2190000, 6: 4190000 } },
    astra: { 15: { 1: 390000, 3: 1050000, 6: 1890000 }, 30: { 1: 690000, 3: 1860000, 6: 3290000 }, 60: { 1: 1190000, 3: 3190000, 6: 5690000 } }
  };
  function tierOf(u) {
    if (effRole(u) !== 'pro') return '';
    var now = Date.now(), own = '';
    if (isTeacher(u)) return u.tPlan.tier === 'pro' ? 'pro' : 'astra';
    if ((u.role === 'pro' || u.role === 'teacher') && Number(u.proUntil) > now) own = u.tier === 'pro' ? 'pro' : 'astra';
    var via = u.viaT && Number(u.viaT.until) > now ? (u.viaT.tier === 'astra' ? 'astra' : 'pro') : '';
    return own === 'astra' || via === 'astra' ? 'astra' : (own || via || 'astra');
  }
  function planName(u) { var t = tierOf(u) || skillPlan(u); return t ? PLAN_DEF[t].name : ''; }

  /* ---------- Nâng cấp Pro (người dùng) ---------- */
  /* ---------- TỰ KIỂM TRA QUYỀN + BÁO SỰ CỐ CHO GIÁO VIÊN ----------
     Trước khi bắt ai đó nâng cấp: đọc lại tài khoản thật từ máy chủ. Nếu thực ra đã có quyền
     (Pro/Astra còn hạn, Học sinh, giáo viên, hoặc đã mua khoá) thì KHÔNG hiện bảng nâng cấp, mà cập nhật lại
     quyền trên máy + ghi 1 "sự cố" vào incidents/ để giáo viên thấy ngay trên trang chủ. */
  var reported = {};
  function reportIssue(kind, info) {
    var k = kind + '|' + (info && info.page || location.pathname);
    if (reported[k]) return; reported[k] = 1;
    fb().then(function (o) {
      var u = o.auth.currentUser; if (!u) return;
      var d = Object.assign({ kind: kind, uid: u.uid, email: u.email || '', name: u.displayName || '', page: location.pathname + location.search.slice(0, 80), at: Date.now(), ua: navigator.userAgent.slice(0, 120), seen: false }, info || {});
      return o.fs.addDoc(o.fs.collection(o.db, 'incidents'), d);
    }).catch(function (e) { console.warn('Không ghi được sự cố:', e); });
  }
  function freshMe() {
    return fb().then(function (o) {
      var u = o.auth.currentUser; if (!u) return null;
      return o.fs.getDocFromServer(o.fs.doc(o.db, 'users', u.uid)).then(function (sn) {
        var d = sn.exists() ? sn.data() : {};
        me = Object.assign({}, me || {}, { role: d.role || 'user', proUntil: d.proUntil || 0, tier: d.tier || '', buys: d.buys || {}, groqKey: d.groqKey || (me && me.groqKey) || '', tPlan: d.tPlan || null, viaT: d.viaT || null });
        lsSet(LS_ME, me); return me;
      });
    }).catch(function () { return null; });
  }
  /* true nếu tài khoản thật ra ĐÃ có quyền dùng thứ đang bị đòi nâng cấp */
  function alreadyHas(m, wantPlan, course) {
    if (!m) return false;
    var r = effRole(m);
    if (r === 'admin' || r === 'student') return true;
    if (r !== 'pro') return false;
    if (course) return tierOf(m) !== 'pro' || Number((m.buys || {})[course]) > Date.now();
    return wantPlan === 'astra' ? tierOf(m) !== 'pro' : true;
  }
  function falseAlarm(m, kind, reason, course) {
    reportIssue(kind, { reason: String(reason || '').slice(0, 160), role: m.role, tier: m.tier || '', proUntil: m.proUntil || 0, course: course || '' });
    css();
    var ov = modal('<div class="npl-hd"><h2>✅ Tài khoản đã có quyền</h2><button class="npl-x" aria-label="Đóng">×</button></div>' +
      '<p class="npl-note">Tài khoản của bạn đang là <b>' + (m.role === 'pro' ? (tierOf(m) === 'pro' ? 'Pro' : 'Astra') + ' (đến ' + dmy(m.proUntil) + ')' : m.role === 'student' ? 'Học sinh' : 'Giáo viên') + '</b>. Trang vừa cập nhật lại quyền, đang tải lại để bạn dùng tiếp…</p>');
    setTimeout(function () { location.reload(); }, 2500);
    return ov;
  }
  /* 24/12: CHO THỬ TRƯỚC RỒI MỚI HIỆN GIÁ. Tài khoản miễn phí chưa có bài nào được chấm mà mở bảng giá: hiện đúng 1 lần tấm "thử miễn phí 1 câu",
     nút "Xem bảng giá" nằm ngay cạnh nên không chặn ai muốn mua. Bật / tắt bằng công tắc publicSettings/main.moi.thutruoc. */
  function tryFirst(reason, wantPlan) {
    return Promise.resolve().then(ensure).then(function () {
      if (!(settings && settings.moi && settings.moi.thutruoc) || role() !== 'user' || skillPlan() || /[?&]packageId=/.test(location.search)) return false;
      return fb().then(function (o) {
        var u = o.auth.currentUser, k = u && 'nvThuGia:' + u.uid; if (!u || lsGet(k)) return false;
        var co = function (col, them) { return o.fs.getDocs(o.fs.query.apply(null, [o.fs.collection(o.db, col), o.fs.where('studentId', '==', u.uid)].concat(them || [], [o.fs.limit(1)]))).then(function (x) { return x.size > 0; }); };
        return Promise.all([co('speakingAttempts'), co('assignments', [o.fs.where('kind', '==', 'writing')])]).then(function (r) {
          if (r[0] || r[1]) return false;
          lsSet(k, Date.now());
          var t = String(reason || ''), wr = wantPlan === 'writing' || (/Writing/i.test(t) && !/Speaking/i.test(t));
          var b = wr ? ['Dán bài viết của bạn', 'AI chấm 4 tiêu chí', 'Sửa từng câu sai'] : ['Nói 30 giây', 'AI chấm band, chỉ chỗ sai', 'Nói lại, xem điểm đổi'];
          var ov = modal('<div class="npl-hd"><h2>Thử miễn phí ' + (wr ? '1 bài Writing' : '1 câu Speaking') + ' trước đã</h2><button class="npl-x" aria-label="Đóng">×</button></div>' +
            '<div style="display:flex;gap:16px;align-items:center;margin:4px 0 16px"><img src="/khoahoc/img/ira/' + (wr ? 'study_night_girl_5647' : 'speech_woman_1523') + '.webp" alt="" style="width:104px;height:104px;object-fit:contain;flex:none"><p style="margin:0;font-size:15.5px;line-height:1.55;color:#3D3D47">Xem AI chấm đúng bài của bạn rồi hãy quyết định mua. Không cần trả gì, không cần thẻ.</p></div>' +
            '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:18px">' + b.map(function (x, i) { return '<div style="background:#F3F1FB;border-radius:16px;padding:12px 10px;text-align:center;font-weight:700;font-size:13.5px;line-height:1.35;color:#2B2360"><span style="display:block;font-size:20px;font-weight:800;color:#6C70DC;margin-bottom:4px">' + (i + 1) + '</span>' + x + '</div>'; }).join('') + '</div>' +
            '<div style="display:flex;gap:10px;flex-wrap:wrap"><a data-thu href="' + siteRoot() + (wr ? 'writing.html' : 'speaking.html?packageId=fc2026q3_p1_01&q=0') + '" style="flex:1 1 200px;text-align:center;text-decoration:none;border-radius:99px;padding:15px 18px;font-weight:800;font-size:16px;background:linear-gradient(135deg,#FFD36B,#FFA94D);color:#2A1E05">Thử ngay</a>' +
            '<button type="button" data-gia style="flex:1 1 200px;border:0;border-radius:99px;padding:15px 18px;font:inherit;font-weight:800;font-size:16px;background:#ECECF3;color:#24242A;cursor:pointer">Xem bảng giá</button></div>');
          ov.querySelector('[data-gia]').onclick = function () { ov.remove(); openUpgrade(reason, wantPlan, true); };
          return true;
        });
      });
    }).catch(function () { return false; });
  }
  function openUpgrade(reason, wantPlan, _checked, pv) {
    if (pv) _checked = true;   // 14/12: giáo viên xem thử bảng gói như học viên — không tạo đơn, không ghi gì
    if (!_checked && !reason && !wantPlan) { freshMe().then(function () { return tryFirst(reason, wantPlan); }).then(function (da) { if (!da) openUpgrade(reason, wantPlan, true); }); return; }   // 14/12: tự bấm nút gói (gia hạn / lên Astra) -> mở bảng gói, không báo nhầm
    if (!_checked) { freshMe().then(function (m) { if (alreadyHas(m, wantPlan === 'pro' ? 'pro' : wantPlan)) falseAlarm(m, 'upgrade_prompt_but_paid', reason); else tryFirst(reason, wantPlan).then(function (da) { if (!da) openUpgrade(reason, wantPlan, true); }); }); return; }
    css();
    var ov = modal('<div class="npl-hd"><h2>🌟 Nâng cấp Night IELTS</h2><button class="npl-x" aria-label="Đóng">×</button></div><p class="npl-note">Đang tải…</p>');
    var box = ov.querySelector('.npl-in');
    var plan = wantPlan === 'pro' ? 'pro' : 'astra', months = 3;
    ensure().then(function () { return fb(); }).then(function (o) {
      var user = o.auth.currentUser;
      var hd = '<div class="npl-hd"><h2>🌟 Nâng cấp Night IELTS</h2><button class="npl-x" aria-label="Đóng">×</button></div>' +
        (pv ? '<div class="npl-ok" style="background:#FEF3C7;color:#92400E">Xem thử: đây là màn hình <b>' + esc(pv.label) + '</b> thấy khi bấm nâng cấp. Không tạo đơn, không ghi gì vào tài khoản. Mã QR và nội dung CK bên dưới chỉ là mẫu, đừng chuyển.</div>' : '') +
        (reason ? '<div class="npl-ok" style="background:#FFF7ED;color:#9A3412">' + reason + '</div>' : '');
      if (!user) { box.innerHTML = hd + '<p class="npl-note">Đăng nhập bằng Gmail ở trang chủ trước, rồi bấm nâng cấp lại nhé.</p>'; return; }
      var pm = pv ? pv.u : me, r = pv ? effRole(pm) : role();
      if (r === 'admin' || r === 'student') {
        box.innerHTML = hd + '<div class="npl-ok">Bạn là ' + (r === 'admin' ? 'giáo viên' : '<b>học sinh</b> của Night IELTS') + ', không cần nâng cấp.</div>'; return;
      }
      var reqRef = o.fs.doc(o.db, 'proRequests', user.uid);
      (pv ? Promise.resolve(null) : o.fs.getDoc(reqRef).catch(function () { return null; })).then(function (rs) {
        var rq = rs && rs.exists() ? rs.data() : null;
        var uu = uuDai(pm), het = !uu, goiCu = uu ? (PLAN_DEF[pm.tier] ? pm.tier : 'astra') : '';   // uu: gia hạn sớm giảm 20%; het: hiện hết các gói (người gia hạn chỉ thấy gói đang dùng cho đỡ rối)
        var gia = function (k, m) { return uu ? renewPrice(k, m) : planPrice(k, m); }, gach = function (k, m) { return uu && giamDuoc(k) ? '<s class="npl-old">' + money(planPrice(k, m)) + '</s>' : oldP(planPrice(k, m), k); };
        if (SKILL_PLANS[wantPlan]) wantPlan = 'pro';
        if (uu) { plan = RANK[wantPlan] > RANK[goiCu] ? wantPlan : SKILL_PLANS[goiCu] ? 'pro' : goiCu; months = 1; }
        else if (r === 'pro' && !wantPlan) plan = tierOf(pm) || 'astra';
        if (monthsOf(plan).indexOf(months) < 0) months = 1;
        var stopW = function () {}, startU = Number(pm && pm.proUntil) || 0;
        new MutationObserver(function () { if (!ov.isConnected) stopW(); }).observe(document.body, { childList: true });
        function paint() {
          var price0 = gia(plan, months), p0 = plan, m0 = months;
          if (pv) { paintWith('NI' + plan.charAt(0).toUpperCase() + months + 'MAU'); return; }
          getOrder(o, user, { kind: 'plan', plan: plan, months: months }, price0).then(function (code) { if (p0 === plan && m0 === months) paintWith(code); })
            .catch(function () { paintWith(payCode(user.uid, plan, months)); });
        }
        function paintWith(code) {
          var price = gia(plan, months), per = Math.round(price / months / 1000) * 1000, base = gia(plan, 1) * months;
          var save = base > price ? Math.round((1 - price / base) * 100) : 0;
          var status = '';
          if (uu) status = '<div class="npl-uu"><img src="/khoahoc/img/ira/present_box_3084.webp" alt=""><div><b>Gia hạn trước ngày hết, giảm ' + RENEW_OFF + '%</b><span>Gói ' + PLAN_DEF[goiCu].name + ' của bạn dùng tới hết ngày ' + dmy(pm.proUntil - 1) + '. ' + (SKILL_PLANS[goiCu] ? 'Gói này đã ngưng bán, bạn lên Pro hoặc Astra thì ngày còn lại được quy đổi sang' : 'Ngày mới được cộng tiếp vào sau đó') + ', qua ngày này là về giá thường.</span></div></div>';
          else if (r === 'pro') status = '<div class="npl-ok">✅ Bạn đang dùng gói <b>' + planName(pm) + '</b> đến hết ngày <b>' + dmy(pm.proUntil) + '</b>. Chuyển khoản thêm để gia hạn' + (tierOf(pm) === 'pro' ? ' hoặc lên <b>Astra</b>' : '') + '.</div>';
          else if (skillPlan(pm)) status = '<div class="npl-ok">✅ Bạn đang dùng gói <b>' + PLAN_DEF[skillPlan(pm)].name + '</b> đến hết ngày <b>' + dmy(pm.proUntil) + '</b>. Lên Pro hoặc Astra: số ngày còn lại được quy đổi sang gói mới, không mất tiền.</div>';
          var cur = curTier(pm), aft = planAfter(pm, plan, months);
          if (cur && cur !== plan) status += '<div class="npl-ok" style="background:#F5F3FF;color:#4C1D95">' + (aft.kept ? 'Bạn đang dùng gói <b>' + PLAN_DEF[cur].name + '</b> (cao hơn), nên tiền của gói này được quy ra thêm ngày <b>' + PLAN_DEF[cur].name + '</b>' : 'Số ngày còn lại của gói <b>' + PLAN_DEF[cur].name + '</b> được quy đổi sang <b>' + PLAN_DEF[plan].name + '</b>') + ': sau khi chuyển khoản, gói <b>' + PLAN_DEF[aft.tier].name + '</b> dùng đến hết ngày <b>' + dmy(aft.until) + '</b>.</div>';
          if (rq && rq.status === 'pending') status += '<div class="npl-ok" style="background:#EFF6FF;color:#1E40AF">⏳ Đã gửi yêu cầu' + (rq.plan ? ' gói <b>' + PLAN_DEF[rq.plan].name + ' ' + rq.months + ' tháng</b>' : '') + ' lúc ' + hm(rq.createdAt) + ' ' + dmy(rq.createdAt) + '. Night IELTS kiểm tra chuyển khoản rồi duyệt, trang sẽ tự mở khi bạn tải lại.</div>';
          if (rq && rq.status === 'rejected' && r !== 'pro') status += '<div class="npl-ok" style="background:#FFF1F2;color:#9F1239">Yêu cầu trước chưa được duyệt (chưa thấy chuyển khoản). Nhắn Night IELTS nếu bạn đã chuyển.</div>';
          /* 14/12: Astra lên đầu (khuyên dùng, rộng cả hàng), rồi Pro. 28/12: bỏ 2 gói lẻ */
          var cards = ['astra', 'pro'].map(function (k) {
            if (!het && (k !== plan || k === goiCu)) return '';   // gói đang dùng thì khỏi kể lại quyền lợi
            var d = PLAN_DEF[k], p1 = gia(k, 1);
            return '<button type="button" class="npl-plan' + (plan === k ? ' on' : '') + (k === 'astra' ? ' astra' : '') + (SKILL_PLANS[k] ? ' lite' : '') + '" data-plan="' + k + '">' + (k === 'astra' ? '<span class="npl-hot">Khuyên dùng</span>' : '') +
              '<b>' + (d.icon ? d.icon + ' ' : '') + d.name + '</b><span class="npl-pp">' + gach(k, 1) + money(p1) + '<small>/tháng</small></span>' + (k === 'astra' ? '<span class="npl-day">≈ ' + money(Math.round(p1 / 30 / 100) * 100) + ' mỗi ngày</span>' : '') +
              '<ul>' + perksOf(k).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></button>';
          }).join('');
          var ast = gia('astra', 1), pp1 = gia('pro', 1);
          var nudge = plan === 'pro' ? '<div class="npl-nudge"><span>Thêm <b>' + money(ast - pp1) + '</b>/tháng là có <b>Astra</b>: mở thêm cả 5 khoá học' + themAstra() + '.</span><button type="button" data-plan="astra">Chọn Astra</button></div>' : '';
          var chips = monthsOf(plan).map(function (m) {
            var pr = gia(plan, m), bs = gia(plan, 1) * m, sv = bs > pr ? Math.round((1 - pr / bs) * 100) : 0;
            return '<button type="button" class="npl-m' + (months === m ? ' on' : '') + '" data-m="' + m + '">' + (m === 3 ? '<span class="npl-hot">Phổ biến</span>' : '') + '<b>' + m + ' tháng</b>' + gach(plan, m) + '<span>' + money(pr) + '</span>' + (sv ? '<small>tiết kiệm ' + sv + '%</small>' : '<small>&nbsp;</small>') + '</button>';
          }).join('');
          var hasBank = settings.acc || settings.qr, dq = vietQR(settings, price, code);
          box.innerHTML = (het ? hd : hd.replace('🌟 Nâng cấp Night IELTS', SKILL_PLANS[goiCu] ? 'Lên gói ' + PLAN_DEF[plan].name : 'Gia hạn gói ' + PLAN_DEF[goiCu].name)) + status + (cards ? '<div class="npl-plans' + (het ? '' : ' npl-1') + '">' + cards + '</div>' : '') + nudge + (het ? compareHtml() : '<button type="button" class="npl-khac" data-het>Xem các gói khác</button>') + '<div class="npl-ms' + (SKILL_PLANS[plan] ? ' one' : '') + '">' + chips + '</div>' +
            '<div class="npl-price">' + gach(plan, months) + '<b>' + money(price) + '</b>' + ((uu && giamDuoc(plan)) || plan === 'astra' ? offTag() : '') + '<span>' + months + ' tháng' + (months > 1 ? ' · ≈ ' + money(per) + '/tháng' + (save ? ' · tiết kiệm ' + save + '%' : '') : '') + '</span></div>' +
            (hasBank ? '<div class="npl-pay">' + anhQR(dq) +
              '<div class="npl-kv"><div><span>Ngân hàng</span><b>' + esc(settings.bank || '') + '</b></div>' +
              '<div><span>Số tài khoản</span><b>' + esc(settings.acc || '') + (settings.acc ? copyBtn(settings.acc) : '') + '</b></div>' +
              '<div><span>Chủ tài khoản</span><b>' + esc(settings.holder || '') + '</b></div>' +
              '<div><span>Số tiền</span><b>' + money(price) + '</b></div>' +
              '<div><span>Nội dung CK</span><b>' + esc(code) + copyBtn(code) + '</b></div></div></div>'
              : '<p class="npl-note">Night IELTS chưa cập nhật thông tin chuyển khoản. Nhắn Night IELTS để đăng ký nhé.</p>') +
            (dq ? '<p class="npl-note" style="margin:0 0 8px">📱 Quét mã QR bằng app ngân hàng: <b>số tiền và nội dung đã điền sẵn</b>, chỉ cần bấm chuyển.</p>' : '') +
            '<div class="npl-ok" style="background:#EFF6FF;color:#1E40AF" data-wait>⏳ Ghi đúng <b>nội dung ' + esc(code) + '</b>. Tiền vào là <b>gói tự kích hoạt sau vài giây</b>, không cần chờ duyệt.</div>' +
            '<button type="button" class="npl-btn ghost" id="npl-sent" style="font-size:12px"' + (rq && rq.status === 'pending' ? ' disabled' : '') + '>Đã chuyển hơn 10 phút mà chưa mở? Báo Night IELTS</button>';
          var bh = box.querySelector('[data-het]'); if (bh) bh.onclick = function () { het = true; paint(); };
          if (pv) { wireCopy(box); box.querySelectorAll('[data-plan]').forEach(function (x) { x.onclick = function () { plan = x.dataset.plan; if (monthsOf(plan).indexOf(months) < 0) months = SKILL_PLANS[plan] ? 1 : 3; paint(); }; }); box.querySelectorAll('[data-m]').forEach(function (x) { x.onclick = function () { months = +x.dataset.m; paint(); }; }); var sb = box.querySelector('#npl-sent'); if (sb) sb.disabled = true; return; }
          stopW(); stopW = watchMe(o, user.uid, function (u) { return Number(u.proUntil) > Math.max(startU, Date.now()) + 1000; }, function (u) {
            var w = box.querySelector('[data-wait]');
            if (w) { w.style.background = '#ECFDF5'; w.style.color = '#065F46'; w.innerHTML = '🎉 Đã nhận tiền! Gói <b>' + esc(planName(u) || '') + '</b> dùng đến hết ngày <b>' + dmy(u.proUntil) + '</b>. Trang sẽ tự tải lại để dùng ngay…'; }
            setTimeout(function () { location.reload(); }, 3000);
          });
          wireCopy(box);
          box.querySelectorAll('[data-plan]').forEach(function (x) { x.onclick = function () { plan = x.dataset.plan; if (monthsOf(plan).indexOf(months) < 0) months = SKILL_PLANS[plan] ? 1 : 3; paint(); }; });
          box.querySelectorAll('[data-m]').forEach(function (x) { x.onclick = function () { months = +x.dataset.m; paint(); }; });
          var b = box.querySelector('#npl-sent');
          if (b) b.onclick = function () {
            b.disabled = true; b.textContent = 'Đang gửi…';
            o.fs.setDoc(reqRef, { uid: user.uid, email: user.email || '', name: user.displayName || '', photo: user.photoURL || '', code: code, amount: price, plan: plan, months: months, status: 'pending', createdAt: Date.now() })
              .then(function () { rq = { status: 'pending', plan: plan, months: months, createdAt: Date.now() }; paint(); })
              .catch(function (e) { b.disabled = false; b.textContent = '💸 Tôi đã chuyển khoản'; alert('Chưa gửi được (' + (e.code || e.message) + '). Nhắn Night IELTS giúp nhé.'); });
          };
        }
        paint();
      });
    }).catch(function (e) { box.innerHTML = '<p class="npl-note">Không tải được (' + esc(e && e.message) + ').</p>'; });
  }

  /* ---------- Quản lý tài khoản (giáo viên) ---------- */
  var ROLE_LABEL = { user: 'User', pro: 'Pro', astra: 'Astra', speaking: 'Speaking', writing: 'Writing', student: 'Học sinh', admin: 'Giáo viên', teacher: 'Gói giáo viên' };
  function pendingCount() {
    return fb().then(function (o) {
      return o.fs.getDocs(o.fs.query(o.fs.collection(o.db, 'proRequests'), o.fs.where('status', '==', 'pending'))).then(function (s) { return s.size; });
    }).catch(function () { return 0; });
  }
  function openAdmin(onChange) {
    var ov = modal('<div class="npl-hd"><h2>👑 Tài khoản & gói Pro · Astra</h2><button class="npl-x" aria-label="Đóng">×</button></div>' +
      '<div class="npl-tabs"><button class="npl-tab" data-t="req" aria-selected="true">Yêu cầu nâng cấp</button><button class="npl-tab" data-t="all" aria-selected="false">Tất cả tài khoản</button><button class="npl-tab" data-t="set" aria-selected="false">Cài đặt</button></div><div id="npl-body"><p class="npl-note">Đang tải…</p></div>', true);
    var body = ov.querySelector('#npl-body'), tab = 'req', users = [], reqs = [], q = '', seg = 'stu', o, PAGE = 40, shown = 40;
    var changed = function () { try { onChange && onChange(); } catch (e) {} };
    ov.querySelector('.npl-tabs').addEventListener('click', function (e) {
      var t = e.target.closest('.npl-tab'); if (!t) return;
      tab = t.dataset.t; ov.querySelectorAll('.npl-tab').forEach(function (x) { x.setAttribute('aria-selected', x === t); }); paint();
    });
    function load() {
      return Promise.all([
        lightDocs('users', {}, ['name', 'email', 'photo', 'orderName', 'role', 'tier', 'proUntil', 'createdAt', 'groqKey', 'viaT', 'tPlan', 'buys', 'docUrl', 'hwDocUrl', 'courses']).then(function (L) { users = L.map(function (u) { u.uid = u.id; return u; }); })   // 24/12: hơn 3.400 tài khoản, chỉ lấy phần bảng này dùng
          .catch(function () { return o.fs.getDocs(o.fs.collection(o.db, 'users')).then(function (s) { users = []; s.forEach(function (d) { var u = d.data(); u.uid = d.id; users.push(u); }); }); }),
        o.fs.getDocs(o.fs.query(o.fs.collection(o.db, 'proRequests'), o.fs.where('status', '==', 'pending'))).then(function (s) { reqs = []; s.forEach(function (d) { var r = d.data(); r.uid = d.id; reqs.push(r); }); reqs.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }); })
      ]);
    }
    function uOf(uid) { for (var i = 0; i < users.length; i++) if (users[i].uid === uid) return users[i]; return null; }
    /* r: user | student | pro | astra (pro/astra = role 'pro' + tier). addMonths: số tháng cộng thêm (0 = chỉ cho 1 tháng nếu đang hết hạn) */
    function setRole(uid, r, addMonths) {
      var u = uOf(uid) || {}, paid = !!PLAN_DEF[r], data = { role: paid ? 'pro' : r };
      if (paid) {
        data.tier = r;
        var base = Math.max(Date.now(), Number(u.proUntil) || 0);
        if (addMonths) { var pa = planAfter(u, r, addMonths); data.tier = pa.tier; data.proUntil = pa.until; }   // 14/12: đổi gói thì quy đổi ngày còn lại theo giá
        else if (!(Number(u.proUntil) > Date.now())) data.proUntil = base + MONTH;
      }
      return o.fs.setDoc(o.fs.doc(o.db, 'users', uid), data, { merge: true }).then(function () {
        Object.assign(u, data); changed();
        if (!ONE_KEY && paid && !SKILL_PLANS[r] && !u.groqKey && payServer()) {
          payApi('assign', { uid: uid }).then(function (j) {
            if (j.key) { u.groqKey = j.key; pill('🔑 Đã tự cấp key AI từ kho cho ' + esc(u.email || u.name || 'tài khoản') + (j.had ? ' (key cũ)' : ''), 3500); if (tab === 'all') paintList(); }
            else if (j.empty) pill('⚠️ Kho key AI đã hết — tài khoản này tạm dùng AI qua máy chủ chung. Nạp thêm key trong 👑 Tài khoản → Cài đặt.', 6000);
          }).catch(function (er) { pill('Không tự cấp được key: ' + esc(er.message), 5000); });
        }
      });
    }
    function decide(uid, how) {
      var rq = reqs.filter(function (x) { return x.uid === uid; })[0] || {};
      var p = how === 'reject' ? Promise.resolve() : how === 'approve' ? setRole(uid, PLAN_DEF[rq.plan] ? rq.plan : 'astra', SKILL_PLANS[rq.plan] ? 1 : Number(rq.months) || 1) : setRole(uid, how, 0);
      return p.then(function () {
        return o.fs.setDoc(o.fs.doc(o.db, 'proRequests', uid), { status: how === 'reject' ? 'rejected' : 'approved', decidedAt: Date.now(), decidedAs: how }, { merge: true });
      }).then(function () { reqs = reqs.filter(function (r) { return r.uid !== uid; }); paint(); changed(); });
    }
    function tag(u) { var r = effRole(u), raw = u.role || 'user', sk = skillPlan(u); if (sk) return '<span class="npl-tag pro">' + PLAN_DEF[sk].name + '</span>'; return '<span class="npl-tag ' + r + '">' + (raw === 'pro' && r === 'user' ? (PLAN_DEF[u.tier] && u.tier !== 'astra' ? PLAN_DEF[u.tier].name : 'Astra') + ' hết hạn' : r === 'pro' ? (tierOf(u) === 'pro' ? '⭐ Pro' : '🌟 Astra') : ROLE_LABEL[r] || r) + (!u.role ? ' · chưa xác nhận' : '') + '</span>'; }
    function who(u) { return '<img loading="lazy" decoding="async" src="' + esc(u.photo || '') + '" alt="" onerror="this.style.visibility=\'hidden\'"><div class="npl-who"><b>' + esc(u.name || (u.email ? u.email.split('@')[0] : '') || u.orderName || '(chưa có tên)') + '</b><small>' + esc(u.email || '') + '</small></div>'; }
    function rowHtml(u) {
      var r = effRole(u), raw = u.role || 'user';
      return '<div class="npl-row" data-uid="' + esc(u.uid) + '">' + who(u) + tag(u) +
        (raw === 'pro' && u.proUntil ? '<span style="font-size:12px;color:#6B6B78">đến ' + dmy(u.proUntil) + '</span>' : '') +
        (r === 'admin' ? '' : '<select class="npl-sel" data-role>' + ['user', 'speaking', 'writing', 'pro', 'astra', 'student'].map(function (x) { var cur = raw === 'pro' ? (PLAN_DEF[u.tier] ? u.tier : 'astra') : raw; return '<option value="' + x + '"' + (cur === x ? ' selected' : '') + '>' + ROLE_LABEL[x] + '</option>'; }).join('') + '</select>' +
          (raw === 'pro' ? '<button class="npl-btn sm gold" data-plus>+1 tháng</button><input class="npl-inp" data-key type="text" autocomplete="off" data-lpignore="true" data-1p-ignore spellcheck="false" placeholder="Key Groq cấp riêng (gsk_…)" value="' + esc(u.groqKey || '') + '" style="flex:1;min-width:170px;padding:6px 10px;font-size:12px;-webkit-text-security:disc"><button class="npl-btn sm" data-savekey>' + (u.groqKey ? 'Đổi key' : 'Lưu key') + '</button>' : '')) + '</div>';
    }
    function paintList() {
      var box = body.querySelector('#npl-list'); if (!box) return;
      var isStu = function (u) { var r = effRole(u); return r === 'student' || r === 'admin'; };
      var rank = function (u) { var r = effRole(u), raw = u.role || 'user'; return r === 'admin' ? 0 : r === 'pro' ? 1 : raw === 'pro' ? 2 : 3; };
      var list = users.filter(function (u) {
        if (!q) return (seg === 'stu') === isStu(u);
        return ((u.name || '') + ' ' + (u.email || '') + ' ' + (u.uid || '')).toLowerCase().indexOf(q) >= 0;   // 21/12: đang tìm -> tìm cả 2 nhóm (để tìm User rồi cấp Học sinh)
      }).sort(function (a, b) { return rank(a) - rank(b) || (rank(a) === 1 ? (b.proUntil || 0) - (a.proUntil || 0) : 0) || (b.createdAt || 0) - (a.createdAt || 0); });
      // 01/12: hồ sơ không ghi vai trò (tạo dở do lỗi cũ) bị tính nhầm là Học sinh -> nút chuyển hết sang User.
      // Giữ lại ai có dấu hiệu là học sinh thật (được giao link tài liệu / bài tập, hoặc được thêm vào khoá học).
      var orphan = seg === 'stu' ? users.filter(function (u) { return !u.role && !u.docUrl && !u.hwDocUrl && !((u.courses || []).length); }) : [];
      var bulk = orphan.length ? '<div class="npl-note" style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:14px;padding:10px 12px;margin:0 0 10px"><b>' + orphan.length + ' tài khoản</b> đang bị tính nhầm là Học sinh (hồ sơ không ghi vai trò, không được giao bài / thêm vào khoá học).<br><button class="npl-btn sm gold" data-orphan style="margin-top:8px">Chuyển hết ' + orphan.length + ' tài khoản này sang User</button></div>' : '';
      box.innerHTML = bulk + (list.length ? list.slice(0, shown).map(rowHtml).join('') +
        (list.length > shown ? '<button class="npl-btn ghost" data-more style="width:100%">Hiện thêm (' + (list.length - shown) + ' tài khoản nữa)</button>' : '')
        : (q ? (function () {
            return '<p class="npl-note">Không có tài khoản nào có tên / Gmail khớp “<b>' + esc(q) + '</b>”. Người đó cần đăng nhập web ít nhất 1 lần mới có tài khoản.</p><button class="npl-btn ghost" data-clearq>Xoá ô tìm kiếm</button>';
          })() : '<p class="npl-note">' + (seg === 'stu' ? 'Chưa có học sinh nào.' : 'Chưa có User nào.') + '</p>'));
    }
    /* 14/12: KÍCH HOẠT TAY — khách chuyển khoản sai nội dung nên web không tự mở gói: tìm Gmail, chọn gói, thời hạn, bấm kích hoạt */
    var G = { uid: '', q: '', plan: 'astra', m: 1, date: '' };
    function endOfDay(v) { var p = String(v || '').split('-'); if (p.length !== 3) return 0; return new Date(+p[0], +p[1] - 1, +p[2], 23, 59, 59).getTime(); }
    function grantRes(u) { if (G.m === 'date') return { tier: G.plan, until: endOfDay(G.date) }; return planAfter(u, G.plan, G.m); }
    function grantUntil(u) { return grantRes(u).until; }
    function gResults() {
      var qq = G.q.trim().toLowerCase(); if (qq.length < 2) return '<p class="npl-note" style="margin:6px 0 0">Gõ ít nhất 2 ký tự của Gmail hoặc tên.</p>';
      var L = users.filter(function (u) { return ((u.email || '') + ' ' + (u.name || '')).toLowerCase().indexOf(qq) >= 0; }).slice(0, 6);
      return L.length ? L.map(function (u) { return '<div class="npl-row npl-gpick" data-gu="' + esc(u.uid) + '" role="button" tabindex="0">' + who(u) + tag(u) + '</div>'; }).join('') : '<p class="npl-note" style="margin:6px 0 0">Không thấy tài khoản nào khớp. Học sinh cần đăng nhập web ít nhất 1 lần thì mới có tài khoản.</p>';
    }
    function grantHtml() {
      var u = G.uid ? uOf(G.uid) : null, h = '<div class="npl-grant"><div class="npl-gh"><b>Kích hoạt tay</b><span>Khi khách chuyển khoản sai nội dung, web không tự mở gói</span></div>';
      if (!u) return h + '<input class="npl-inp" id="npl-gq" type="search" placeholder="Tìm Gmail hoặc tên học sinh…" autocomplete="off" value="' + esc(G.q) + '"><div id="npl-gres">' + (G.q ? gResults() : '') + '</div></div>';
      var raw = u.role || 'user', until = grantUntil(u), today = new Date(); today = today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
      h += '<div class="npl-row" style="margin:0">' + who(u) + tag(u) + (raw === 'pro' && u.proUntil ? '<span style="font-size:12px;color:#6B6B78">đến ' + dmy(u.proUntil) + '</span>' : '') + '<button class="npl-btn sm ghost" data-gclear type="button">Đổi người</button></div>';
      if (SKILL_PLANS[G.plan] && G.m !== 'date' && G.m !== 1) G.m = 1;
      h += '<div class="npl-gl">Gói</div><div class="npl-seg" style="margin:0">' + ['speaking', 'writing', 'pro', 'astra'].map(function (k) { return '<button type="button" data-gplan="' + k + '"' + (G.plan === k ? ' class="on"' : '') + '>' + PLAN_DEF[k].name + '</button>'; }).join('') + '</div>';
      var gr = grantRes(u), cur = curTier(u);
      h += '<div class="npl-gl">Thời hạn' + (cur && G.m !== 'date' ? ' <small>(' + (cur === G.plan ? 'cộng thêm vào hạn hiện tại' : 'số ngày còn lại của gói ' + PLAN_DEF[cur].name + ' được quy đổi theo giá') + ')</small>' : '') + '</div><div class="npl-seg" style="margin:0">' + monthsOf(G.plan).map(function (m) { return '<button type="button" data-gm="' + m + '"' + (G.m === m ? ' class="on"' : '') + '>' + m + ' tháng</button>'; }).join('') + '<button type="button" data-gm="date"' + (G.m === 'date' ? ' class="on"' : '') + '>Đến ngày…</button></div>';
      if (G.m === 'date') h += '<input class="npl-inp" id="npl-gdate" type="date" min="' + today + '" value="' + esc(G.date) + '" style="margin-top:8px">';
      var ok = until > Date.now();
      h += '<div class="npl-gok">' + (ok ? 'Sau khi kích hoạt: <b>' + PLAN_DEF[gr.tier].name + '</b> dùng đến hết ngày <b>' + dmy(until) + '</b>' + (gr.kept ? ' <small>(đang có gói ' + PLAN_DEF[gr.tier].name + ' cao hơn nên giữ gói đó, quy tiền ra thêm ngày)</small>' : '') : 'Chọn ngày hết hạn') + '</div>' +
        '<button class="npl-btn gold" data-gdo type="button" style="width:100%"' + (ok && raw !== 'admin' ? '' : ' disabled') + '>' + (raw === 'admin' ? 'Không đổi được tài khoản giáo viên' : 'Kích hoạt') + '</button></div>';
      return h;
    }
    function grantDo(btn) {
      var u = uOf(G.uid); if (!u) return;
      var raw = u.role || 'user', gr = grantRes(u), until = gr.until; if (!(until > Date.now()) || raw === 'admin') return;
      if (raw === 'student' && !confirm(esc(u.email || u.name || '') + ' đang là Học sinh. Chuyển sang ' + PLAN_DEF[G.plan].name + '?')) return;
      var data = { tier: gr.tier, proUntil: until, lastGrant: { at: Date.now(), plan: G.plan, months: G.m === 'date' ? 0 : G.m, until: until, manual: true } };
      if (raw !== 'teacher') data.role = 'pro';   // giáo viên: giữ vai trò giáo viên, chỉ thêm hạn gói học sinh
      btn.disabled = true; btn.textContent = 'Đang kích hoạt…';
      o.fs.setDoc(o.fs.doc(o.db, 'users', u.uid), data, { merge: true }).then(function () {
        Object.assign(u, data); changed();
        var hasReq = reqs.some(function (r) { return r.uid === u.uid; });
        return hasReq ? o.fs.setDoc(o.fs.doc(o.db, 'proRequests', u.uid), { status: 'approved', decidedAt: Date.now(), decidedAs: 'manual' }, { merge: true }).then(function () { reqs = reqs.filter(function (r) { return r.uid !== u.uid; }); }) : null;
      }).then(function () {
        pill('Đã kích hoạt ' + PLAN_DEF[gr.tier].name + ' cho ' + esc(u.email || u.name || 'tài khoản') + ' đến hết ngày ' + dmy(until), 5000);
        G = { uid: '', q: '', plan: G.plan, m: 1, date: '' }; paint();
      }).catch(function (er) { btn.disabled = false; btn.textContent = 'Kích hoạt'; alert('Lỗi: ' + (er.code || er.message)); });
    }
    function paint() {
      if (tab === 'req') {
        body.innerHTML = grantHtml() + (reqs.length ? reqs.map(function (r) {
          var u = uOf(r.uid) || r;
          return '<div class="npl-row" data-uid="' + esc(r.uid) + '">' + who({ photo: r.photo || u.photo, name: r.name || u.name, email: r.email || u.email }) +
            '<div style="font-size:12px;line-height:1.4"><b>' + esc(r.code || '') + '</b><br><span style="color:#6B6B78">' + money(r.amount) + ' · ' + hm(r.createdAt) + ' ' + dmy(r.createdAt) + '</span></div>' +
            '<button class="npl-btn sm gold" data-d="approve">Duyệt ' + (r.plan ? PLAN_DEF[r.plan].name + ' ' + (r.months || 1) + ' tháng' : 'Astra 1 tháng') + '</button><button class="npl-btn sm" data-d="student">Cho làm Học sinh</button><button class="npl-btn sm ghost" data-d="reject">Từ chối</button></div>';
        }).join('') + '<p class="npl-note">Đối chiếu <b>nội dung chuyển khoản</b> trong app ngân hàng với mã NIGHTPRO ở mỗi dòng rồi mới duyệt.</p>'
          : '<p class="npl-note">Chưa có yêu cầu nào đang chờ. 🎉</p>');
      } else if (tab === 'all') {
        // 2 nhóm riêng: Học sinh | User (Pro xếp lên đầu). Đổi vai trò là tài khoản tự chuyển sang nhóm kia.
        var isStu = function (u) { var r = effRole(u); return r === 'student' || r === 'admin'; };
        var nStu = users.filter(isStu).length, nUsr = users.length - nStu;
        var nPro = users.filter(function (u) { return effRole(u) === 'pro'; }).length;   // Pro + Astra còn hạn
        body.innerHTML = '<div class="npl-seg"><button data-seg="stu"' + (seg === 'stu' ? ' class="on"' : '') + '>🎓 Học sinh <span>' + nStu + '</span></button><button data-seg="usr"' + (seg === 'usr' ? ' class="on"' : '') + '>👤 User <span>' + nUsr + '</span>' + (nPro ? '<em>⭐ ' + nPro + ' trả phí</em>' : '') + '</button></div>' +
          '<input class="npl-inp" id="npl-q" type="search" placeholder="Tìm theo tên hoặc Gmail (tìm cả Học sinh lẫn User)…" autocomplete="off" value="' + esc(q) + '" style="margin:0 0 10px">' +
          '<div id="npl-list"></div>';
        paintList();
      } else {
        var s = settings || {};
        body.innerHTML = '<div class="npl-f"><span>Bảng giá (đồng)</span><table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th></th>' + MONTHS.map(function (m) { return '<th style="text-align:left;padding:4px">' + m + ' tháng</th>'; }).join('') + '</tr>' +
          ['astra', 'pro', 'speaking', 'writing'].map(function (k) { return '<tr><td style="padding:4px;font-weight:800">' + (PLAN_DEF[k].icon ? PLAN_DEF[k].icon + ' ' : '') + PLAN_DEF[k].name + '</td>' + MONTHS.map(function (m) { return monthsOf(k).indexOf(m) < 0 ? '<td style="padding:4px;color:#9CA3AF;text-align:center">—</td>' : '<td style="padding:4px"><input class="npl-inp" type="number" data-pp="' + k + m + '" value="' + planPrice(k, m) + '" style="width:100%;padding:6px 8px"></td>'; }).join('') + '</tr>'; }).join('') +
          '</table><p class="npl-note" style="margin:4px 0 0">Astra = AI chấm Speaking + Writing + mở toàn bộ khoá học. Pro = AI chấm cả hai, không có khoá học. Speaking / Writing = gói lẻ (đã ngưng bán từ 28/12, chỉ còn cho người mua trước) 1 kỹ năng, chỉ bán 1 tháng. Tài khoản Pro mua trước khi chia gói được tính là Astra đến hết hạn.</p>' +
          '<div style="margin-top:10px;padding:10px;border-radius:12px;background:#F8F8FB"><b style="font-size:13px">Xem thử bảng nâng cấp như học viên</b><p class="npl-note" style="margin:2px 0 8px">Mở đúng màn hình học viên thấy khi bấm nút nâng cấp. Chỉ để xem, không tạo đơn. Sửa giá xong bấm <b>Lưu cài đặt</b> trước rồi mới xem.</p><div style="display:flex;gap:6px;flex-wrap:wrap">' +
          [['new', 'Học viên mới (chưa có gói)'], ['speaking', 'Đang dùng gói Speaking'], ['pro', 'Đang dùng Pro'], ['astra', 'Đang dùng Astra'], ['het', 'Pro còn 3 ngày (giảm 20%)']].map(function (x) { return '<button class="npl-btn sm ghost" type="button" data-pv="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div></div>' +
          '<label class="npl-f"><span>Link máy chủ AI miễn phí (Apps Script ai-proxy, dạng https://script.google.com/macros/s/…/exec)</span><input class="npl-inp" id="npl-proxy" value="' + esc(s.aiProxy || '') + '" placeholder="Để trống = tắt AI miễn phí cho User"></label>' +
          '<p class="npl-note" style="margin:-4px 0 12px">Tài khoản User được AI miễn phí <b>5 phút mỗi 5 tiếng</b> cho mỗi kỹ năng (Speaking tính thời lượng ghi âm, Writing ≈ 1–2 bài chấm). Key Groq của giáo viên nằm trong Apps Script, không lộ ra web. Hướng dẫn cài ở đầu file <b>apps-script/ai-proxy/Code.gs</b>.</p>' +
          '<label class="npl-f"><span>Link máy chủ thanh toán (Apps Script thanh-toan, dạng https://script.google.com/macros/s/…/exec) — dùng cho kho key AI</span><input class="npl-inp" id="npl-pay" value="' + esc(s.payServer || PAY_SERVER_DEFAULT) + '" placeholder="https://script.google.com/macros/s/…/exec"></label>' +
          '<div class="npl-f" id="npl-pool"><span>🔑 Kho key AI — tự cấp cho tài khoản Pro / Astra chưa có key</span><div id="npl-pool-box" class="npl-note">' + (payServer() ? 'Đang tải kho key…' : 'Dán link máy chủ thanh toán ở trên rồi bấm Lưu cài đặt để dùng kho key.') + '</div>' +
          '<textarea class="npl-inp" id="npl-pool-add" rows="3" placeholder="Dán key Groq mới (gsk_…), mỗi key một dòng" style="width:100%;margin-top:6px;font-family:monospace;font-size:12px;-webkit-text-security:disc"></textarea>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="npl-btn sm gold" id="npl-pool-addbtn" type="button">➕ Thêm vào kho</button><button class="npl-btn sm ghost" id="npl-pool-reclaim" type="button">♻️ Thu hồi key của tài khoản hết hạn &gt; 30 ngày</button></div>' +
          '<p class="npl-note" style="margin:6px 0 0">Ai trả tiền qua SePay, được giáo viên duyệt / đổi sang Pro · Astra, hoặc tài khoản Pro chưa có key mở web → máy chủ tự lấy 1 key trống ghi vào tài khoản. Kho hết key thì tài khoản vẫn dùng AI qua máy chủ chung như trước.</p></div>' +
          '<label class="npl-f"><span>Số Zalo nhận góp ý / khiếu nại (hiện nút 💬 ở góc trái dưới mọi trang)</span><input class="npl-inp" id="npl-zalo" value="' + esc(s.zalo || '') + '" placeholder="vd: 0912345678 — để trống = ẩn nút"></label>' +
          '<div class="npl-f"><span>Thông tin chuyển khoản hiện cho người mua Pro</span><div class="npl-ok" style="background:#F8F8FB;color:#24242A">' +
          (s.acc ? esc(s.bank || '') + ' · <b>' + esc(s.acc) + '</b> · ' + esc(s.holder || '') + (s.qr || s.coQr ? ' · có ảnh QR' : '') + (s.acc ? (bankBin(s.bank) ? '<br><span style="color:#047857;font-size:12px">✅ QR tự điền số tiền + nội dung: đang bật</span>' : '<br><span style="color:#E11D48;font-size:12px">⚠️ Không nhận ra tên ngân hàng "' + esc(s.bank || '') + '" để tạo QR tự điền — sửa tên ngân hàng trong Học Phí (vd: Vietcombank, MB Bank, Techcombank)</span>') : '') : 'Chưa có') +
          '<br><span style="color:#6B6B78;font-size:12px">Lấy tự động từ mục <b>Học Phí → Thông tin chuyển khoản</b> mỗi lần giáo viên bấm Lưu ở đây.</span></div></div>' +
          '<button class="npl-btn" id="npl-save">Lưu cài đặt</button> <span id="npl-msg" class="npl-note"></span>';
        body.querySelector('#npl-save').onclick = function () {
          var btn = this; btn.disabled = true;
          o.fs.getDoc(o.fs.doc(o.db, 'tuitionSettings', 'main')).catch(function () { return null; }).then(function (ts) {
            var t = ts && ts.exists() ? ts.data() : {};
            var plans = {}; ['pro', 'astra', 'speaking', 'writing'].forEach(function (k) { plans[k] = {}; monthsOf(k).forEach(function (m) { plans[k][m] = Number(body.querySelector('[data-pp="' + k + m + '"]').value) || PLAN_DEF[k].prices[m]; }); });
            var rec = { plans: plans, price: plans.astra[1], aiProxy: body.querySelector('#npl-proxy').value.trim(), payServer: body.querySelector('#npl-pay').value.trim(), zalo: body.querySelector('#npl-zalo').value.replace(/[^0-9]/g, ''), bank: t.bank || s.bank || '', acc: t.acc || s.acc || '', holder: t.holder || s.holder || '', coQr: !!(t.qr || s.qr || s.coQr), updatedAt: Date.now() };
            var anh = t.qr || s.qr || '', luuQr = anh ? o.fs.setDoc(o.fs.doc(o.db, 'publicSettings', 'qr'), { anh: anh, at: Date.now() }) : Promise.resolve();   // 24/12: ảnh QR nặng 100 KB nằm riêng
            return luuQr.then(function () { return o.fs.setDoc(o.fs.doc(o.db, 'publicSettings', 'main'), rec, { merge: true }); }).then(function () { settings = Object.assign({}, settings, rec); lsSet(LS_SET, rec); showSupportBtn(); paint(); body.querySelector('#npl-msg').textContent = '✅ Đã lưu'; });
          }).catch(function (e) { btn.disabled = false; body.querySelector('#npl-msg').textContent = 'Lỗi: ' + (e.code || e.message); });
        };
        body.querySelectorAll('[data-pv]').forEach(function (b) {
          b.onclick = function () {
            var k = b.dataset.pv, until = Date.now() + 10 * 86400000;
            openUpgrade('', '', true, k === 'new' ? { label: 'học viên mới (chưa có gói)', u: { role: 'user' } } : k === 'het' ? { label: 'học viên Pro còn 3 ngày là hết gói', u: { role: 'pro', tier: 'pro', proUntil: Date.now() + 3 * 86400000 } } : { label: 'học viên đang dùng gói ' + PLAN_DEF[k].name + ' (còn 10 ngày)', u: { role: 'pro', tier: k, proUntil: until } });
          };
        });
        poolPaint();
      }
    }
    function poolHtml(j) {
      var by = {}; users.forEach(function (u) { by[u.uid] = u; });
      return '<b>' + j.free + '</b> key trống / ' + j.total + ' key trong kho' + (j.added != null ? ' · vừa thêm ' + j.added : '') + (j.reclaimed != null ? ' · vừa thu hồi ' + j.reclaimed : '') +
        (j.free === 0 ? ' <span style="color:#E11D48">— hết key trống, nạp thêm nhé</span>' : '') +
        '<div style="margin-top:6px;max-height:220px;overflow:auto">' + j.pool.map(function (x) {
          var u = x.uid ? by[x.uid] : null;
          return '<div style="display:flex;gap:8px;align-items:center;padding:4px 0;border-top:1px solid #eee;font-size:12px"><code>' + esc(x.key) + '</code>' +
            (x.uid ? '<span>→ ' + esc((u && (u.email || u.name)) || x.email || x.uid) + (u ? ' ' + tag(u) : '') + ' <span style="color:#6B6B78">' + (x.at ? dmy(x.at) : '') + '</span></span>'
              : '<span style="color:#047857">trống</span><button class="npl-btn sm ghost" data-pooldel="' + x.i + '" type="button" style="margin-left:auto">Xoá</button>') + '</div>';
        }).join('') + '</div>';
    }
    function poolPaint(p) {
      var box = body.querySelector('#npl-pool-box'); if (!box || !payServer()) return;
      (p || payApi('poolList')).then(function (j) { box.innerHTML = poolHtml(j); }).catch(function (e) { box.textContent = 'Không tải được kho key: ' + e.message + ' (kiểm tra đã triển khai bản Code.gs mới của thanh-toan chưa).'; });
    }
    body.addEventListener('input', function (e) {
      if (e.target.id === 'npl-gq') { G.q = e.target.value; var rb = body.querySelector('#npl-gres'); if (rb) rb.innerHTML = gResults(); }
      if (e.target.id === 'npl-q') { q = e.target.value.trim().toLowerCase(); shown = PAGE; paintList(); }
    });
    body.addEventListener('change', function (e) {
      if (e.target.id === 'npl-gdate') { G.date = e.target.value; paint(); }
    });
    body.addEventListener('click', function (e) {
      var gp = e.target.closest('[data-gu]'); if (gp) { G.uid = gp.dataset.gu; var gu = uOf(G.uid) || {}; G.plan = PLAN_DEF[gu.tier] ? gu.tier : 'astra'; paint(); return; }
      if (e.target.closest('[data-gclear]')) { G.uid = ''; paint(); var qi = body.querySelector('#npl-gq'); if (qi) qi.focus(); return; }
      var gpl = e.target.closest('[data-gplan]'); if (gpl) { G.plan = gpl.dataset.gplan; paint(); return; }
      var gmm = e.target.closest('[data-gm]'); if (gmm) { G.m = gmm.dataset.gm === 'date' ? 'date' : Number(gmm.dataset.gm); paint(); return; }
      var gdo = e.target.closest('[data-gdo]'); if (gdo) { grantDo(gdo); return; }
      if (e.target.closest('#npl-pool-addbtn')) {
        var ta = body.querySelector('#npl-pool-add'), btnA = e.target.closest('#npl-pool-addbtn');
        if (!/gsk_/.test(ta.value)) { alert('Dán key Groq (bắt đầu bằng gsk_), mỗi key một dòng.'); return; }
        btnA.disabled = true;
        poolPaint(payApi('poolAdd', { keys: ta.value }).then(function (j) { ta.value = ''; btnA.disabled = false; return j; }, function (er) { btnA.disabled = false; throw er; }));
        return;
      }
      if (e.target.closest('#npl-pool-reclaim')) { if (confirm('Thu hồi key của các tài khoản Pro / Astra đã hết hạn quá 30 ngày, trả về kho?')) poolPaint(payApi('reclaim')); return; }
      var pd = e.target.closest('[data-pooldel]');
      if (pd) { if (confirm('Xoá key trống này khỏi kho?')) poolPaint(payApi('poolDelete', { i: Number(pd.dataset.pooldel) })); return; }
      var sg = e.target.closest('[data-seg]');
      if (sg) { seg = sg.dataset.seg; shown = PAGE; q = ''; paint(); return; }
      if (e.target.closest('[data-clearq]')) { q = ''; shown = PAGE; paint(); return; }
      if (e.target.closest('[data-more]')) { shown += PAGE; paintList(); return; }
      var ob = e.target.closest('[data-orphan]');
      if (ob) {
        var ids = users.filter(function (u) { return !u.role && !u.docUrl && !u.hwDocUrl && !((u.courses || []).length); }).map(function (u) { return u.uid; });
        if (!ids.length || !confirm('Chuyển ' + ids.length + ' tài khoản sang User? Họ sẽ thấy nút Nâng cấp và dùng theo quyền tài khoản miễn phí.')) return;
        ob.disabled = true; var done = 0, fail = 0;
        var step = function () {
          if (!ids.length) { paint(); pill('👤 Đã chuyển ' + done + ' tài khoản sang User' + (fail ? ' (' + fail + ' lỗi, bấm lại để thử tiếp)' : ''), 3500); return; }
          var batch = ids.splice(0, 10);
          Promise.all(batch.map(function (id) { return setRole(id, 'user', 0).then(function () { done++; }, function () { fail++; }); }))
            .then(function () { ob.textContent = 'Đang chuyển… ' + done; step(); });
        };
        step(); return;
      }
      var row = e.target.closest('.npl-row'); if (!row) return;
      var uid = row.dataset.uid, d = e.target.closest('[data-d]'), plus = e.target.closest('[data-plus]');
      if (d) { d.disabled = true; decide(uid, d.dataset.d).catch(function (er) { d.disabled = false; alert('Lỗi: ' + (er.code || er.message)); }); }
      var sk = e.target.closest('[data-savekey]');
      if (sk) {
        var inp = row.querySelector('[data-key]'), val = (inp.value || '').trim();
        if (val && !/^gsk_\S{20,}$/.test(val)) { alert('Key Groq phải bắt đầu bằng gsk_'); return; }
        sk.disabled = true;
        o.fs.setDoc(o.fs.doc(o.db, 'users', uid), { groqKey: val }, { merge: true }).then(function () { var uu = uOf(uid); if (uu) uu.groqKey = val; sk.disabled = false; sk.textContent = val ? '✓ Đã lưu' : 'Đã xoá key'; })
          .catch(function (er) { sk.disabled = false; alert('Lỗi: ' + (er.code || er.message)); });
        return;
      }
      if (plus) { plus.disabled = true; var pu = uOf(uid) || {}; setRole(uid, PLAN_DEF[pu.tier] ? pu.tier : 'astra', 1).then(paint).catch(function (er) { plus.disabled = false; alert('Lỗi: ' + (er.code || er.message)); }); }
    });
    body.addEventListener('change', function (e) {
      var sel = e.target.closest('[data-role]'); if (!sel) return;
      var uid = sel.closest('.npl-row').dataset.uid; sel.disabled = true;
      var nv = sel.value;
      setRole(uid, nv, false).then(function () { paint(); pill(nv === 'student' ? '🎓 Đã chuyển sang nhóm Học sinh' : nv === 'pro' || nv === 'astra' ? '⭐ Đã lên ' + ROLE_LABEL[nv] + ' (nhóm User, xếp đầu)' : '👤 Đã chuyển sang nhóm User', 2500); }).catch(function (er) { sel.disabled = false; alert('Lỗi: ' + (er.code || er.message)); });
    });
    fb().then(function (x) { o = x; return boot(); }).then(load).then(paint).catch(function (e) { body.innerHTML = '<p class="npl-note">Không tải được (' + esc(e.code || e.message) + '). Kiểm tra Firestore rules (xem apps-script/ai-proxy/Code.gs).</p>'; });
  }

  /* ---------- AI miễn phí qua máy chủ trung gian ---------- */
  function blobToB64(b) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = rej; r.readAsDataURL(b); });
  }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  var pillT = null;
  function pill(html, ms) {
    css();
    var el = document.getElementById('npl-pill');
    if (!el) { el = document.createElement('div'); el.id = 'npl-pill'; el.className = 'npl-pill'; document.body.appendChild(el); el.addEventListener('click', function (e) { if (e.target.closest('a')) openUpgrade('', 'pro'); }); }
    el.innerHTML = html; el.style.opacity = '1';
    clearTimeout(pillT); pillT = setTimeout(function () { el.style.opacity = '0'; setTimeout(function () { if (el.style.opacity === '0') el.remove(); }, 450); }, ms || 6000);
  }
  function quotaMsg(qt) {
    var nm = SKILL_NAME[qt.skill] || qt.skill;
    if (qt.skill === 'writing') return 'Bạn đã dùng hết ' + qt.limit + ' bài Writing được AI chấm thử miễn phí. Nâng cấp ⭐ Pro để AI chấm Writing không giới hạn nhé.';
    if (qt.used < qt.limit) return 'AI đang bận, bạn chờ khoảng 1 phút rồi bấm chấm lại nhé (chưa bị trừ lượt).';
    if (qt.kind === 'daily') return 'Bạn đã dùng hết ' + qt.limit + ' lượt chấm Speaking miễn phí hôm nay. Ngày mai bạn có lượt mới, hoặc nâng cấp ⭐ Pro để chấm không giới hạn nhé.';
    return 'Bạn đã dùng hết lượt AI miễn phí cho ' + nm + '. Nâng cấp ⭐ Pro để dùng không giới hạn nhé.';
  }
  function showQuota(qt) {
    if (!qt) return;
    var left = Math.max(0, qt.limit - qt.used);
    if (qt.skill === 'writing') return pill('🎁 Chấm thử Writing miễn phí · còn <b>' + left + '/' + qt.limit + '</b> bài<a>Nâng cấp Pro</a>', 9000);
    pill('🎁 Chấm Speaking miễn phí · còn <b>' + left + '/' + qt.limit + '</b> lượt hôm nay<a>Nâng cấp Pro</a>', left <= 0 ? 9000 : 5000);
  }
  function hasRealKey(init) {
    var h = (init && init.headers) || {}, a = h.Authorization || h.authorization || '';
    return /^Bearer\s+\S{10,}$/.test(a) && !/Bearer\s+(undefined|null)$/.test(a);
  }
  /* Thay cho fetch() tới api.groq.com. Có key riêng → gọi thẳng Groq như cũ.
     Không có key + tài khoản User → đi qua máy chủ AI của giáo viên (có giới hạn). */
  /* 09/12: giọng đọc Google Chirp 3 HD qua máy chủ AI (không tính lượt AI). Trả về base64 MP3, lỗi thì throw. */
  function tts(text, voice) {
    return ensure().then(function () {
      if (!settings.aiProxy) throw new Error('TTS_OFF');
      return fb();
    }).then(function (o) {
      var user = o.auth.currentUser; if (!user) throw new Error('TTS_LOGIN');
      return user.getIdToken();
    }).then(function (tok) {
      return _fetch(settings.aiProxy, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'tts', idToken: tok, text: String(text || ''), voice: voice || 'us-f' }) });
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.audio) throw new Error((j && j.error) || 'TTS_FAIL');
      return j.audio;
    });
  }
  /* 12/12: mã đăng nhập (cho máy tạo giọng Khu vườn / Nghe – Gõ) */
  function idToken() {
    return ensure().then(function () { return fb(); }).then(function (o) { var u = o.auth.currentUser; if (!u) throw new Error('LOGIN'); return u.getIdToken(); });
  }
  /* 16/12: tải NHẸ danh sách bài Speaking đã làm (chỉ vài trường: bộ, câu, thời điểm, điểm) qua Firestore REST có chọn trường.
     Trước đây trang tải NGUYÊN mọi bài (lời nói, sửa lỗi, phân tích âm…): học sinh làm nhiều (600+ bài) phải tải ~70 MB mỗi lần mở trang,
     điện thoại không tải nổi -> tiến độ hiện 0, tưởng mất bài. Giờ ~0,2 MB. Trả về mảng { id, ...các trường đã chọn }. */
  function fsVal(x) {
    if (!x) return null;
    if ('stringValue' in x) return x.stringValue; if ('integerValue' in x) return Number(x.integerValue); if ('doubleValue' in x) return x.doubleValue;
    if ('booleanValue' in x) return x.booleanValue; if ('nullValue' in x) return null; if ('timestampValue' in x) return Date.parse(x.timestampValue);
    if ('arrayValue' in x) return (x.arrayValue.values || []).map(fsVal);
    if ('mapValue' in x) { var o = {}, f = x.mapValue.fields || {}; for (var k in f) o[k] = fsVal(f[k]); return o; }
    return null;
  }
  /* 24/12: đọc NHẸ một danh sách bất kỳ: chỉ lấy các trường cần dùng. Bài Writing nặng 50–70 KB (đề có ảnh, bài chấm), bài Speaking cũ kèm ghi âm 200 KB,
     nên trang nào chỉ cần điểm / ngày / trạng thái thì đọc bằng hàm này, đừng getDocs cả kho.
     loc = { trường: giá trị } (mảng = một trong các giá trị; thêm '>' sau tên trường = lớn hơn). Trả về [{ id, ...trường }]. */
  function tokenNhanh() {
    return som.then(function (x) {
      if (x && x.tk && x.het > Date.now() + 60000) return x.tk;
      if (!(x && x.doi)) return idToken();
      return new Promise(function (ok, hong) { var n = 2, loi = function (e) { if (!--n) hong(e); }; x.doi.then(ok, loi); idToken().then(ok, loi); });   // mã đang đổi: ai xong trước dùng trước
    });
  }
  function gt(v) { return typeof v === 'number' ? (v % 1 ? { doubleValue: v } : { integerValue: String(v) }) : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) }; }
  function gonDoc(d) { var o = fsVal({ mapValue: { fields: d.fields || {} } }) || {}; o.id = d.name.split('/').pop(); return o; }
  function hoiNhe(duoi, body) {
    var hoi = function (tok) { return goiBen(DOCS + duoi, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify(body) }, 30000, 8000); };
    return tokenNhanh().then(hoi).catch(function (e) { if (e.status === 401 || e.status === 403) return idToken().then(hoi); throw e; })
      .then(function (j) { if (!Array.isArray(j)) throw new Error('FS_BAD'); return j; });
  }
  function cauHoi(kho, loc) {
    var L = Object.keys(loc || {}).filter(function (k) { return loc[k] != null; }).map(function (k) {
      var v = loc[k], hon = k.slice(-1) === '>', ten = hon ? k.slice(0, -1) : k;
      return { fieldFilter: { field: { fieldPath: ten }, op: hon ? 'GREATER_THAN' : Array.isArray(v) ? 'IN' : 'EQUAL', value: Array.isArray(v) ? { arrayValue: { values: v.map(gt) } } : gt(v) } };
    });
    var q = { from: [{ collectionId: kho }] };
    if (L.length) q.where = L.length > 1 ? { compositeFilter: { op: 'AND', filters: L } } : L[0];
    return q;
  }
  /* chỉ đếm, không tải tài liệu nào */
  function lightCount(kho, loc) {
    return hoiNhe(':runAggregationQuery', { structuredAggregationQuery: { structuredQuery: cauHoi(kho, loc), aggregations: [{ alias: 'n', count: {} }] } })
      .then(function (j) { return Number(fsVal(j[0].result.aggregateFields.n)) || 0; });
  }
  function lightDocs(kho, loc, truong, toi) {
    var q = cauHoi(kho, loc); q.select = { fields: truong.map(function (f) { return { fieldPath: f }; }) };
    if (toi) q.limit = toi;
    return hoiNhe(':runQuery', { structuredQuery: q }).then(function (j) { return j.filter(function (x) { return x && x.document; }).map(function (x) { return gonDoc(x.document); }); });
  }
  /* đọc nhẹ nhiều tài liệu theo id (vd. tên của một loạt học viên) → { id: {...} }, id không tồn tại thì không có trong kết quả */
  function lightGet(kho, ids, truong) {
    var ra = {}, dau = DOCS.slice(DOCS.indexOf('projects/')) + '/' + kho + '/', doan = [];
    for (var i = 0; i < ids.length; i += 200) doan.push(ids.slice(i, i + 200));
    return Promise.all(doan.map(function (d) {
      return hoiNhe(':batchGet', { documents: d.map(function (id) { return dau + id; }), mask: { fieldPaths: truong } }).then(function (j) { j.forEach(function (x) { if (x && x.found) { var o = gonDoc(x.found); ra[o.id] = o; } }); });
    })).then(function () { return ra; });
  }
  function lightAttempts(uid, fields, kind) { return lightDocs('speakingAttempts', { studentId: uid, kind: kind || null }, fields || ['packageId', 'questionId', 'createdAt', 'scores', 'kind']); }
  var __chargeP = null;
  function groqFetch(url, init, skill) {
    if (!ONE_KEY && hasRealKey(init)) return _fetch(url, init);
    skill = skill === 'writing' ? 'writing' : 'speaking';
    var paidNoKey = false;
    return ensure().then(function () {
      var r0 = role();
      paidNoKey = r0 === 'pro' || (ONE_KEY && (r0 === 'admin' || r0 === 'student')) || (ONE_KEY && skillPlan() === skill);   // 14/12: gói Speaking / Writing   // không giới hạn: Pro / Astra / Học sinh / admin
      if (!freeOK() && !paidNoKey) { var e0 = new Error(role() === 'pro' ? 'AI của tài khoản bạn đang được kích hoạt, bạn chờ một lát hoặc nhắn Night IELTS nhé.' : 'Chưa có API key AI. Bấm nút bánh răng ⚙️ để nhập key.'); e0.code = 'NO_KEY'; throw e0; }
      if (!settings.aiProxy) throw new Error('AI miễn phí đang tạm tắt. Nhắn admin Night IELTS, hoặc nâng cấp ⭐ Pro và nhập API key riêng.');
      return fb();
    }).then(function (o) {
      var user = o.auth.currentUser;
      if (!user) throw new Error('Đăng nhập bằng Gmail để dùng AI.');
      if (paidNoKey) { var chP = !!window.__aiChargeNext && classOnly(); window.__aiChargeNext = false; }   // 12/12 học sinh lớp giáo viên: lần chấm được đếm (Pro: 15 Speaking + 4 Writing / ngày · Astra: 20 + 7)
      if (paidNoKey) return user.getIdToken().then(function (tok) { return { idToken: tok, skill: skill, charge: chP, kind: /audio\/transcriptions/.test(url) ? 'stt' : 'chat' }; }).then(function (req) {
        if (req.kind === 'chat') { req.body = init.body; return req; }
        var fields = [], file = null, jobs = [];
        init.body.forEach(function (v, k) {
          if (typeof v === 'object' && v && typeof v.size === 'number') jobs.push(blobToB64(v).then(function (b64) { file = { name: v.name || 'answer.webm', type: v.type || 'audio/webm', b64: b64 }; }));
          else fields.push([k, String(v)]);
        });
        return Promise.all(jobs).then(function () { req.fields = fields; req.file = file; return req; });
      });
      var charge = !!window.__aiChargeNext; window.__aiChargeNext = false;
      // Writing miễn phí: chấm thử 1 bài. 13/12: trong 30 phút sau lần chấm thử đó, các bước AI khác của Writing cũng dùng được
      // (máy chủ mở "vé" sau lần chấm); hết lần thử đó thì các tính năng AI của Writing dành cho Pro / Astra.
      var wrTrial = false; try { wrTrial = Number(localStorage.getItem('nvWrTrialUntil') || 0) > Date.now(); } catch (e) {}
      if (skill !== 'speaking' && !charge && !window.__aiScoring && !wrTrial) { var e1 = new Error('Tính năng AI này dành cho tài khoản ⭐ Pro / 🌟 Astra.'); e1.code = 'PRO_ONLY'; throw e1; }
      if (!charge && !window.__aiScoring) { var e2 = new Error('Tài khoản miễn phí chỉ dùng AI để chấm điểm Speaking (2 lượt/ngày). Tính năng này dành cho ⭐ Pro.'); e2.code = 'PRO_ONLY'; throw e2; }
      return user.getIdToken().then(function (tok) {
        var req = { idToken: tok, skill: skill, charge: charge, kind: /audio\/transcriptions/.test(url) ? 'stt' : 'chat' };
        if (req.kind === 'chat') { req.body = init.body; return req; }
        var fields = [], file = null, jobs = [];
        init.body.forEach(function (v, k) {
          if (typeof v === 'object' && v && typeof v.size === 'number') jobs.push(blobToB64(v).then(function (b64) { file = { name: v.name || 'answer.webm', type: v.type || 'audio/webm', b64: b64 }; }));
          else fields.push([k, String(v)]);
        });
        return Promise.all(jobs).then(function () { req.fields = fields; req.file = file; return req; });
      });
    }).then(function (req) {
      // 15/12: đánh dấu lần gọi đầu tiên của 1 lượt chấm bài (để trang Lượt gọi AI đếm số bài được chấm)
      var tn = window.__aiTurn; if (tn && Date.now() - tn.t < 60000 && (paidNoKey || req.charge)) { req.turn = tn.s; window.__aiTurn = null; }   // tài khoản miễn phí: chỉ gắn vào lần gọi trừ lượt
      // 15/12 tối: kết nối tới máy chủ AI bị kẹt (không trả lời) -> tự huỷ sau 70 giây (nghe giọng) / 110 giây (chấm, sửa bài)
      // để không giữ mãi "vé" của lần trừ lượt làm các lần gọi sau cũng đứng theo.
      var post = function () {
        var ctl = typeof AbortController === 'function' ? new AbortController() : null, tmr = ctl ? setTimeout(function () { ctl.abort(); }, req.kind === 'stt' ? 70000 : 110000) : 0;
        return _fetch(settings.aiProxy, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), signal: ctl ? ctl.signal : undefined }).then(function (r) {
          clearTimeout(tmr);
          if (!r.ok) throw new Error('AI đang bận, bạn chờ khoảng 1 phút rồi thử lại nhé.');
          return r.json();
        }, function (e) { clearTimeout(tmr); if (e && e.name === 'AbortError') throw new Error('Mạng tới máy chủ AI đang chậm, bạn chờ 1 phút rồi thử lại nhé.'); throw e; });
      };
      /* 01/12: lần gọi TRỪ LƯỢT phải xong (máy chủ mở "vé") rồi các lần gọi khác của cùng lần chấm mới được gửi.
         Trước đây chạy song song: lần gọi kia tới máy chủ khi chưa có vé -> cũng tự trừ lượt -> 1 lần chấm mất 2 lượt. */
      var charged = function () {
        var p = post(); __chargeP = p;
        p.then(function () { if (__chargeP === p) __chargeP = null; }, function () { if (__chargeP === p) __chargeP = null; });
        return p;
      };
      var first = req.charge ? charged() : (__chargeP ? __chargeP.then(post, post) : post());
      return first.then(function (j) {
        // Chưa có vé (vé cũ hết hạn / lần trừ lượt trước lỗi) mà vẫn còn lượt -> trừ lượt ở lần gọi này (chỉ 1 lần gọi được trừ)
        if (j.error === 'QUOTA' && !req.charge && req.skill === 'speaking' && j.quota && j.quota.used < j.quota.limit) {
          if (__chargeP) return __chargeP.then(post, post);
          req.charge = true; return charged();
        }
        return j;
      });
    }).then(function (j) {
      if ((j.error === 'QUOTA' || j.error === 'PRO_ONLY') && me && effRole(me) === 'pro') reportIssue('ai_denied_but_paid', { reason: j.error + ' · ' + (skill || ''), role: me.role, tier: me.tier || '', proUntil: me.proUntil || 0 });
      if (j.error === 'PRO_ONLY' || (j.error === 'QUOTA' && skill === 'writing')) { try { localStorage.removeItem('nvWrTrialUntil'); } catch (e) {} }
      else if (!j.error && skill === 'writing' && j.quota && j.quota.skill === 'writing') { try { if (!localStorage.getItem('nvWrTrialDone')) { localStorage.setItem('nvWrTrialUntil', String(Date.now() + 29 * 60e3)); localStorage.setItem('nvWrTrialDone', '1'); } } catch (e) {} }
      if (j.error === 'QUOTA') { var e = new Error(quotaMsg(j.quota)); e.code = 'QUOTA'; showQuota(j.quota); throw e; }
      if (j.error === 'PLAN_DAY') {   // 18/12: gói Speaking 39k hết lượt chấm trong ngày
        var e4 = new Error('Gói Speaking chấm tối đa ' + (j.limit || 25) + ' lượt mỗi ngày và hôm nay bạn đã dùng hết. Ngày mai bạn có lượt mới, hoặc nâng cấp Pro để chấm không giới hạn nhé.'); e4.code = 'PLAN_DAY';
        try { openUpgrade('Gói Speaking chấm tối đa <b>' + (j.limit || 25) + ' lượt mỗi ngày</b> — hôm nay bạn đã dùng hết. Nâng cấp <b>Pro</b> để AI chấm Speaking & Writing <b>không giới hạn</b>.', 'pro', true); } catch (er) {}
        throw e4;
      }
      if (j.error === 'PRO_ONLY') { var e3 = new Error('Tính năng AI này dành cho tài khoản ⭐ Pro / 🌟 Astra.'); e3.code = 'PRO_ONLY'; throw e3; }
      if (j.error) throw new Error(j.error);
      if (j.quota) showQuota(j.quota);
      return new Response(j.body == null ? '' : j.body, { status: j.status || 200, headers: { 'Content-Type': 'application/json' } });
    });
  }
  /* Dòng nhắc thay cho "Chưa cấu hình API key" khi tài khoản User đang dùng AI miễn phí */
  function freeHint() {
    return '<div class="groq-missing" style="background:#FFF7ED;color:#9A3412;border-color:#FED7AA">🎁 Tài khoản miễn phí: <b>2 lượt chấm Speaking mỗi ngày</b>. Các tính năng AI khác (nâng cấp bài, phân tích, Writing, thi thử) dành cho Pro. ' +
      '<button type="button" class="ni-nav-btn" style="padding:4px 10px;font-size:11px;" onclick="NightPlan.openUpgrade(\'\', \'pro\')">⭐ Nâng cấp Pro</button></div>';
  }

  /* ---------- Thanh toán tự động (SePay → apps-script/thanh-toan) ----------
     Mỗi lần mua tạo 1 đơn payOrders/<MÃ>  { uid, kind:'course'|'plan', course, plan, months, amount, status:'pending' }.
     Học sinh chuyển khoản với nội dung = MÃ → máy chủ đọc biến động số dư, đủ tiền thì tự mở khoá / gia hạn gói. */
  var COURSE_PRICE = 39000;
  var COURSE_LABEL = { giaotiep: 'Giao tiếp Thực chiến', speaking6: 'IELTS Speaking 6.0', writing: 'IELTS Writing 6.0 → 8.0', chuyende: '25 Chuyên đề Tiếng Anh THPT', tiengtrung: 'Tiếng Trung Quyển 1', banchat: 'Hiểu bản chất, nói tự nhiên' };
  function coursePrice() { var v = settings && Number(settings.coursePrice); return v > 0 ? v : COURSE_PRICE; }
  function courseUntil(u, key) { var b = u && u.buys; return b && Number(b[key]) > Date.now() ? Number(b[key]) : 0; }
  function newCode() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = 'NI'; for (var i = 0; i < 8; i++) c += A[Math.floor(Math.random() * A.length)]; return c; }
  /* dùng lại đơn còn chờ (cùng món, < 3 ngày) để học sinh quét lại không bị lệch mã */
  function getOrder(o, user, item, amount) {
    var k = 'npl-order:' + user.uid + ':' + item.kind + ':' + (item.course || item.plan + item.months) + ':' + amount, old = lsGet(k);
    if (old && old.code && Date.now() - old.t < 3 * DAY) return Promise.resolve(old.code);
    var code = newCode();
    var data = { uid: user.uid, email: user.email || '', name: user.displayName || '', kind: item.kind, amount: amount, status: 'pending', createdAt: Date.now() };
    if (item.course) data.course = item.course;
    if (item.plan) { data.plan = item.plan; data.months = item.months; }
    return o.fs.setDoc(o.fs.doc(o.db, 'payOrders', code), data).then(function () { lsSet(k, { code: code, t: Date.now() }); return code; });
  }
  function payBlock(price, code) {
    var dq = vietQR(settings, price, code);
    return '<div class="npl-pay">' + anhQR(dq) +
      '<div class="npl-kv"><div><span>Ngân hàng</span><b>' + esc(settings.bank || '') + '</b></div>' +
      '<div><span>Số tài khoản</span><b>' + esc(settings.acc || '') + (settings.acc ? copyBtn(settings.acc) : '') + '</b></div>' +
      '<div><span>Chủ tài khoản</span><b>' + esc(settings.holder || '') + '</b></div>' +
      '<div><span>Số tiền</span><b>' + money(price) + '</b></div>' +
      '<div><span>Nội dung CK</span><b>' + esc(code) + copyBtn(code) + '</b></div></div></div>' +
      '<p class="npl-note" style="margin:0 0 8px">📱 Quét mã QR bằng app ngân hàng (hoặc MoMo, ZaloPay): <b>số tiền và nội dung đã điền sẵn</b>. Nếu chuyển tay, ghi <b>đúng nội dung ' + esc(code) + '</b>.</p>' +
      '<div class="npl-ok" style="background:#EFF6FF;color:#1E40AF" data-wait>⏳ Đang chờ tiền về… Chuyển xong <b>trang tự mở khoá sau vài giây</b>, không cần bấm gì.</div>';
  }
  /* Vừa tạo đơn (trong 3 tiếng) mà đóng bảng thanh toán / tải lại trang: vẫn lắng nghe, tiền về là tự cập nhật quyền + tải lại trang */
  var LS_WAIT = 'nv-wait-pay';
  function waitPaid(o, uid) {
    var w = lsGet(LS_WAIT); if (!w || w.uid !== uid || Date.now() - w.t > 3 * 3600e3) return;
    var base = JSON.stringify([me && me.role, me && me.proUntil, me && me.buys, (me && me.tPlan) || null]);
    var un = o.fs.onSnapshot(o.fs.doc(o.db, 'users', uid), function (sn) {
      var d = sn.exists() ? sn.data() : null; if (!d) return;
      if (JSON.stringify([d.role || 'user', d.proUntil || 0, d.buys || {}, d.tPlan || null]) === base) return;
      try { un(); } catch (e) {}
      if (!me || me.uid !== uid) return;
      lsSet(LS_WAIT, null); me.role = d.role || me.role; me.proUntil = d.proUntil || 0; me.tier = d.tier || ''; me.buys = d.buys || {}; me.tPlan = d.tPlan || null; me.viaT = d.viaT || null; lsSet(LS_ME, me);
      pill('🎉 Đã nhận tiền, tài khoản đã được nâng cấp. Đang tải lại trang…'); setTimeout(function () { location.reload(); }, 2500);
    }, function () {});
  }
  /* theo dõi tài khoản: điều kiện done(u) đúng → gọi ok() */
  function watchMe(o, uid, done, ok) {
    lsSet(LS_WAIT, { uid: uid, t: Date.now() });
    var un = o.fs.onSnapshot(o.fs.doc(o.db, 'users', uid), function (sn) {
      var u = sn.exists() ? sn.data() : null;
      if (u && done(u)) {
        lsSet(LS_WAIT, null);
        me = Object.assign({}, me || {}, { role: u.role, proUntil: u.proUntil || 0, tier: u.tier || '', buys: u.buys || {}, groqKey: u.groqKey || '', tPlan: u.tPlan || null, viaT: u.viaT || null }); lsSet(LS_ME, me);
        try { un(); } catch (e) {} ok(u);
      }
    }, function () {});
    return function () { try { un(); } catch (e) {} };
  }
  function openCourseBuy(key, name, _checked) {
    if (!_checked) { freshMe().then(function (m) { if (alreadyHas(m, 'astra', key)) falseAlarm(m, 'course_locked_but_paid', name || key, key); else openCourseBuy(key, name, true); }); return; }
    css(); name = name || COURSE_LABEL[key] || key;
    var hd = '<div class="npl-hd"><h2>🔓 Mua khoá học</h2><button class="npl-x" aria-label="Đóng">×</button></div>';
    var ov = modal(hd + '<p class="npl-note">Đang tải…</p>'), box = ov.querySelector('.npl-in'), stop = function () {};
    new MutationObserver(function () { if (!ov.isConnected) stop(); }).observe(document.body, { childList: true });
    ensure().then(function () { return fb(); }).then(function (o) {
      var user = o.auth.currentUser;
      if (!user) { box.innerHTML = hd + '<p class="npl-note">Đăng nhập trước rồi bấm mua lại nhé.</p>'; return; }
      var price = coursePrice(), cur = courseUntil(me, key);
      if (!(settings.acc || settings.qr)) { box.innerHTML = hd + '<p class="npl-note">Night IELTS chưa cập nhật thông tin chuyển khoản. Nhắn Night IELTS nhé.</p>'; return; }
      return getOrder(o, user, { kind: 'course', course: key }, price).then(function (code) {
        box.innerHTML = hd +
          '<p style="margin:0 0 4px;font-weight:800;font-size:16px">' + esc(name) + '</p>' +
          '<div class="npl-price">' + oldP(price) + '<b>' + money(price) + '</b>' + offTag() + '<span>chỉ mở <b>riêng khoá này</b> trong 30 ngày</span></div>' +
          (me && tierOf(me) === 'astra' ? '' :
            '<div class="npl-up"><b class="t">💡 Thêm ' + money(planPrice('astra', 1) - price) + ' là lên 🌟 Astra 1 tháng (' + money(planPrice('astra', 1)) + ')</b>' +
            '<p>Mở <b>cả 5 khoá học</b> (Giao tiếp, Speaking 6.0, Writing 6.0→8.0, 25 Chuyên đề, Tiếng Trung) + <b>AI chấm Speaking & Writing không giới hạn</b> + chép chính tả Listening. Mua lẻ khoá chỉ mở 1 khoá, không có AI.</p>' +
            '<button type="button" class="npl-btn gold" data-astra style="width:100%">Xem gói Astra →</button></div>') +
          (cur ? '<div class="npl-ok">✅ Bạn đang có khoá này đến hết ngày <b>' + dmy(cur) + '</b>. Mua thêm để cộng thêm 30 ngày.</div>' : '') +
          '<ul class="npl-ul"><li>Mở <b>tất cả buổi học</b> của khoá</li><li>Tải <b>PDF từng buổi</b> để in, take notes</li><li>Lưu tiến độ, ghi chú trên mọi máy</li></ul>' +
          '<p class="npl-note" style="margin:4px 0 8px"><b>Vẫn muốn mua lẻ khoá này?</b> Chuyển khoản theo thông tin dưới đây:</p>' +
          payBlock(price, code);
        wireCopy(box);
        var ab = box.querySelector('[data-astra]'); if (ab) ab.onclick = function () { ov.remove(); openUpgrade('Astra mở <b>cả 5 khoá học</b> + AI chấm Speaking & Writing không giới hạn.', 'astra'); };
        stop = watchMe(o, user.uid, function (u) { return courseUntil(u, key) > (cur || Date.now()) + 1000; }, function (u) {
          var w = box.querySelector('[data-wait]');
          if (w) { w.style.background = '#ECFDF5'; w.style.color = '#065F46'; w.innerHTML = '🎉 Đã nhận tiền! Khoá <b>' + esc(name) + '</b> mở đến hết ngày <b>' + dmy(courseUntil(u, key)) + '</b>.'; }
          var b = document.createElement('button'); b.className = 'npl-btn green'; b.style.width = '100%'; b.textContent = 'Vào học ngay →';
          b.onclick = function () { location.reload(); }; box.appendChild(b);
        });
      });
    }).catch(function (e) { box.innerHTML = hd + '<p class="npl-note">Không tạo được đơn (' + esc(e && (e.code || e.message)) + '). Thử lại hoặc nhắn Night IELTS nhé.</p>'; });
  }
  /* Hộp hướng dẫn sử dụng khoá (tự hiện lần đầu, sau đó mở bằng nút ❓) — st: { bought, until, canPrint, why } */
  function openCourseGuide(key, name, st) {
    css(); st = st || {}; name = name || COURSE_LABEL[key] || key;
    var price = coursePrice();
    var ov = modal('<div class="npl-hd"><h2>📘 Hướng dẫn học khoá</h2><button class="npl-x" aria-label="Đóng">×</button></div>' +
      '<p style="margin:0 0 10px;font-weight:800;font-size:16px">' + esc(name) + '</p>' +
      '<ul class="npl-ul">' +
      '<li><b>Học lần lượt từng buổi.</b> Mỗi buổi: từ vựng → bài học → bài tập. Tiến độ tự lưu, học máy nào cũng được.</li>' +
      '<li><b>In PDF để take notes:</b> mỗi buổi có nút <b>🖨 In / PDF</b> trên thanh trên cùng. Tải về in ra giấy hoặc ghi chú trên iPad. PDF buổi sau mở khi bạn <b>đã học buổi trước</b>.</li>' +
      '<li><b>Bấm vào chữ / loa để nghe</b>, bôi đen để tra nghĩa, ghi chú ngay trên bài.</li>' +
      '</ul>' +
      (st.bought ? '<div class="npl-ok">✅ Bạn đã mua khoá này — dùng đến hết ngày <b>' + dmy(st.until) + '</b>.</div>'
        : st.full ? '<div class="npl-ok">✅ Tài khoản của bạn đã mở khoá này.</div>'
        : '<div class="npl-pay" style="display:block"><b style="font-size:15px">🔓 Mua riêng khoá này</b><div class="npl-price" style="margin:6px 0 4px">' + oldP(price) + '<b>' + money(price) + '</b>' + offTag() + '<span>/ 30 ngày · mở toàn bộ buổi + tải PDF</span></div>' +
          '<p class="npl-note" style="margin:0 0 10px">Chuyển khoản quét QR — tiền vào là khoá tự mở, không cần chờ duyệt.</p>' +
          '<button type="button" class="npl-btn gold" data-buy style="width:100%">Mua khoá · ' + money(price) + '</button>' +
          '<p class="npl-note" style="margin:8px 0 0">💡 Mua lẻ chỉ mở khoá này. <b>Thêm ' + money(planPrice('astra', 1) - price) + '</b> là có 🌟 Astra: <b>cả 5 khoá</b> + AI chấm Speaking & Writing. <a href="#" data-astra2 style="color:#B45309;font-weight:800">Xem Astra →</a></p></div>') +
      '<button type="button" class="npl-btn ghost npl-x" style="width:100%;margin-top:10px">Đã hiểu, vào học</button>');
    var a2 = ov.querySelector('[data-astra2]'); if (a2) a2.onclick = function (e) { e.preventDefault(); ov.remove(); openUpgrade('Astra mở <b>cả 5 khoá học</b> + AI chấm Speaking & Writing không giới hạn.', 'astra'); };
    var b = ov.querySelector('[data-buy]');
    if (b) b.onclick = function () { ov.remove(); openCourseBuy(key, name); };
    return ov;
  }

  /* Bắt mọi fetch() tới api.groq.com trên trang → chuyển qua máy chủ AI (1 key của giáo viên). */
  if (ONE_KEY && !window.__nplFetchHook) {
    window.__nplFetchHook = true;
    window.fetch = function (input, init) {
      var u = typeof input === 'string' ? input : (input && input.url) || '';
      if (/^https:\/\/api\.groq\.com\//.test(u)) return groqFetch(u, init || {}, /writing/i.test(location.pathname) ? 'writing' : 'speaking');
      return _fetch(input, init);
    };
  }

  /* ---------- NHẮC GIA HẠN: gói / khoá còn ≤ 3 ngày hoặc vừa hết hạn (≤ 7 ngày) ---------- */
  var DAYMS = 864e5;
  function vnDay(t) { return new Date((t || Date.now()) + 7 * 3600e3).toISOString().slice(0, 10); }
  function expiring(m) {
    var out = [], now = Date.now();
    if (!m || m.role === 'admin' || m.role === 'student') return out;
    var push = function (kind, key, name, until) {
      until = Number(until) || 0; if (!until) return;
      var left = Math.ceil((until - now) / DAYMS);
      var uu = kind === 'plan' && uuDai(m); if (left <= (uu ? RENEW_DAYS : 3) && left >= -7) out.push({ kind: kind, key: key, name: name, until: until, left: left, uu: uu });
    };
    if (m.role === 'pro') { var tr = PLAN_DEF[m.tier] ? m.tier : 'astra'; push('plan', tr, 'gói ' + PLAN_DEF[tr].name, m.proUntil); }
    // khoá lẻ: chỉ nhắc khi gói chưa bao trùm (Astra còn hạn thì khoá đã mở sẵn)
    var astraOn = effRole(m) === 'pro' && tierOf(m) !== 'pro';
    if (!astraOn) Object.keys(m.buys || {}).forEach(function (k) { push('course', k, 'khoá ' + (COURSE_LABEL[k] || k), m.buys[k]); });
    return out.sort(function (a, b) { return a.left - b.left; });
  }
  function renewNudge(force) {
    try {
      if (LITE || !me || !document.body) return;
      var list = expiring(me); if (!list.length) return;
      var x = list[0], today = vnDay(), dk = 'nightRenewHide:' + me.uid + ':' + x.kind + x.key;
      var wantOpen = /[?&]giahan=1/.test(location.search);
      if (wantOpen) { openRenew(x); try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]giahan=1/, '').replace(/^&/, '?') + location.hash); } catch (e) {} }
      if (!force && lsGet(dk) === today) return;
      if (document.getElementById('ni-renew')) return;
      var gone = x.left <= 0 && !x.uu, when = dmy(x.until - 1), Nm = x.name.charAt(0).toUpperCase() + x.name.slice(1);
      var msg = x.uu ? '<b>' + esc(Nm) + '</b> của bạn ' + (vnDay() === vnDay(x.until - 1) ? '<b>hôm nay là ngày cuối</b>' : 'còn tới hết <b>' + when + '</b>') + (SKILL_PLANS[x.key] ? '. Lên <b>Pro</b> trước khi hết' : '. Gia hạn trước khi hết') + ' được <b>giảm ' + RENEW_OFF + '%</b>, 1 tháng còn ' + money(renewPrice(SKILL_PLANS[x.key] ? 'pro' : x.key, 1)) + '.'
        : gone ? '<b>' + esc(Nm) + '</b> của bạn đã hết hạn ngày ' + when + '. Gia hạn để học tiếp không bị gián đoạn.'
        : '<b>' + esc(Nm) + '</b> của bạn còn <b>' + x.left + ' ngày</b> (đến hết ' + when + '). Gia hạn sớm, ngày mới được cộng nối tiếp, không mất ngày nào.';
      var d = document.createElement('div'); d.id = 'ni-renew';
      d.style.cssText = 'position:relative;z-index:9997;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;background:' + (gone ? 'linear-gradient(90deg,#B91C1C,#EA580C)' : 'linear-gradient(90deg,#B45309,#F59E0B)') + ';color:#fff;font:600 13.5px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
      d.innerHTML = '<span style="flex:1;min-width:200px">' + msg + '</span><button type="button" data-go style="flex:none;border:0;border-radius:99px;background:#fff;color:#24242A;font:800 13px system-ui,sans-serif;padding:8px 14px;cursor:pointer">Gia hạn ngay</button><button type="button" data-x aria-label="Đóng" style="flex:none;background:rgba(255,255,255,.22);border:0;color:#fff;border-radius:99px;width:28px;height:28px;cursor:pointer;font-size:16px">×</button>';
      d.querySelector('[data-go]').onclick = function () { openRenew(x); };
      d.querySelector('[data-x]').onclick = function () { lsSet(dk, today); d.remove(); };
      document.body.insertBefore(d, document.body.firstChild);
    } catch (e) {}
  }
  function openRenew(x) {
    if (x.uu) return openUpgrade('', x.key, true);
    var why = x.left > 0 ? 'Gia hạn ' + esc(x.name) + ': ngày mới được cộng tiếp vào sau ngày ' + dmy(x.until - 1) + '.' : 'Gia hạn ' + esc(x.name) + ' để học tiếp.';
    if (x.kind === 'plan') openUpgrade(why, x.key, true);
    else openCourseBuy(x.key, COURSE_LABEL[x.key], true);
  }
  /* ---------- CHUỖI NGÀY HỌC: mỗi ngày học ≥ 2 phút ghi 1 lần users/<uid>.studyDays ---------- */
  function markStudy() {
    try {
      if (!me || !me.uid) return;
      var day = vnDay(), k = 'nightStudy:' + me.uid;
      var mine = lsGet(k) || []; if (mine.indexOf(day) >= 0) return;
      mine.push(day); lsSet(k, mine.slice(-120));
      fb().then(function (o) { return o.fs.updateDoc(o.fs.doc(o.db, 'users', me.uid), { studyDays: o.fs.arrayUnion(day), lastStudy: Date.now() }); }).catch(function () {});
    } catch (e) {}
  }
  (function studyTimer() {
    var on = 0, t = setInterval(function () { if (document.visibilityState === 'visible') on += 15; if (on >= 120 && me) { markStudy(); clearInterval(t); } }, 15000);
  })();

  /* ---------- GÓI GIÁO VIÊN: mua (12/12) ---------- */
  var T_EXTRA = { pro: 12000, astra: 20000 };
  function teacherPrice(tier, seats, months) {
    tier = tier === 'astra' ? 'astra' : 'pro'; seats = Number(seats) || 0; months = Number(months) || 0;
    if ([1, 3, 6].indexOf(months) < 0) return 0;
    if (seats === 15 || seats === 30 || seats === 60) return TEACHER_PRICES[tier][seats][months];
    if (seats > 60 && seats <= 500) return TEACHER_PRICES[tier][60][months] + (seats - 60) * T_EXTRA[tier] * months;
    return 0;
  }
  function openTeacherBuy(tier, seats, months) {
    css(); tier = tier === 'astra' ? 'astra' : 'pro'; seats = Number(seats) || 15; months = Number(months) || 1;
    var price = teacherPrice(tier, seats, months), label = 'Giáo viên ' + (tier === 'astra' ? 'Astra' : 'Pro') + ' · ' + seats + ' học sinh · ' + months + ' tháng';
    var hd = '<div class="npl-hd"><h2>Gói giáo viên</h2><button class="npl-x" aria-label="Đóng">×</button></div>';
    var ov = modal(hd + '<p class="npl-note">Đang tạo đơn…</p>'), box = ov.querySelector('.npl-in'), stop = function () {};
    new MutationObserver(function () { if (!ov.isConnected) stop(); }).observe(document.body, { childList: true });
    if (!price) { box.innerHTML = hd + '<p class="npl-note">Gói này chưa có giá.</p>'; return ov; }
    ensure().then(function () { return fb(); }).then(function (o) {
      var user = o.auth.currentUser;
      if (!user) { box.innerHTML = hd + '<p class="npl-note">Đăng nhập bằng Gmail trước rồi bấm mua lại nhé.</p>'; return; }
      if (me && (me.role === 'admin')) { box.innerHTML = hd + '<p class="npl-note">Tài khoản admin đã có sẵn mọi quyền giáo viên.</p>'; return; }
      var k = 'npl-order:' + user.uid + ':teacher:' + tier + seats + 'x' + months + ':' + price, old = lsGet(k);
      var codeP = old && old.code && Date.now() - old.t < 3 * DAY ? Promise.resolve(old.code) : (function () {
        var code = newCode();
        return o.fs.setDoc(o.fs.doc(o.db, 'payOrders', code), { uid: user.uid, email: user.email || '', name: user.displayName || '', kind: 'teacher', tier: tier, seats: seats, months: months, amount: price, status: 'pending', createdAt: Date.now() })
          .then(function () { lsSet(k, { code: code, t: Date.now() }); return code; });
      })();
      return codeP.then(function (code) {
        var before = (me && me.tPlan && Number(me.tPlan.until)) || 0;
        box.innerHTML = hd + '<p class="npl-note"><b>' + esc(label) + '</b><br>Ngày mới được cộng nối tiếp nếu bạn đang còn hạn.</p>' + payBlock(price, code);
        wireCopy(box);
        stop = watchMe(o, user.uid, function (u) { return u.tPlan && Number(u.tPlan.until) > Math.max(before, Date.now()) && u.role !== 'user'; }, function () {
          var w = box.querySelector('[data-wait]');
          if (w) { w.style.background = '#ECFDF5'; w.style.color = '#065F46'; w.innerHTML = '🎉 Đã nhận tiền! Gói giáo viên đã mở. Đang chuyển tới trang <b>Lớp học</b>…'; }
          setTimeout(function () { location.href = siteRoot() + 'lop.html'; }, 2200);
        });
      });
    }).catch(function (e) { box.innerHTML = hd + '<p class="npl-note">Không tạo được đơn: ' + esc(e && e.message || e) + '</p>'; });
    return ov;
  }
  window.NightPlan = {
    FREE_LESSONS: FREE_LESSONS, init: boot, role: role, effRole: effRole, me: function () { return me; }, settings: function () { return settings; },
    freeOK: freeOK, proxyOK: function () { var r = role(); return r === 'pro' || (ONE_KEY && (r === 'admin' || r === 'student')); }, courseAccess: courseAccess, lessonFree: lessonFree,
    openUpgrade: openUpgrade, openAdmin: openAdmin, skillPlan: function (u) { return skillPlan(u); }, pendingCount: pendingCount, isTeacher: function (u) { return isTeacher(u || me); }, classOnly: function () { return classOnly(); }, tierOf: tierOf, payApi: payApi, fb: fb, TEACHER_PRICES: TEACHER_PRICES, teacherPrice: teacherPrice, openTeacherBuy: openTeacherBuy, money: function (n) { return money(n); },
    groqFetch: groqFetch, tts: tts, idToken: idToken, lightAttempts: lightAttempts, lightDocs: lightDocs, lightGet: lightGet, lightCount: lightCount, qrRieng: qrRieng, markStudy: markStudy, expiring: function () { return expiring(me); }, renewNudge: renewNudge, freeHint: freeHint, openCourseBuy: openCourseBuy, openCourseGuide: openCourseGuide, courseUntil: courseUntil, coursePrice: coursePrice, payCode: payCode, siteRoot: siteRoot, tierOf: tierOf, planName: planName, planPrice: planPrice, renewOff: function () { return uuDai(me) ? RENEW_OFF : 0; }, renewPrice: renewPrice
  };
  /* Nút "Góp ý · Khiếu nại" -> mở Zalo của giáo viên (số nhập trong 👑 Tài khoản → Cài đặt) */
  function zaloNum() { var z = String((settings && settings.zalo) || '').replace(/[^0-9]/g, ''); return z.length >= 9 ? z : ''; }
  function showSupportBtn() {
    if (LITE) return;
    if (!document.body) return;
    var z = zaloNum(), b = document.getElementById('ni-support-btn');
    if (!z) { if (b) b.remove(); return; }
    if (b) return;
    if (!document.getElementById('ni-support-css')) {
      var st = document.createElement('style'); st.id = 'ni-support-css';
      st.textContent = '#ni-support-btn{position:fixed;left:14px;bottom:14px;z-index:90;display:flex;align-items:center;gap:7px;padding:10px 15px 10px 12px;border:0;border-radius:99px;background:#0068FF;color:#fff;font:700 13px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 10px 24px -8px rgba(0,104,255,.6);cursor:pointer;transition:transform .25s,opacity .25s}#ni-support-btn svg{width:18px;height:18px;flex:none}' +
        '#ni-support-btn.hid{transform:translateY(90px);opacity:0;pointer-events:none}' +
        '@media(max-width:640px){#ni-support-btn{left:12px;bottom:max(12px,env(safe-area-inset-bottom));width:44px;height:44px;padding:0;justify-content:center;font-size:0;gap:0;opacity:.92}#ni-support-btn svg{width:20px;height:20px}}' +
        '#ni-sup-ov{position:fixed;inset:0;z-index:9999;background:rgba(20,20,30,.45);display:flex;align-items:flex-end;justify-content:center;padding:14px}@media(min-width:640px){#ni-sup-ov{align-items:center}}' +
        '#ni-sup{width:100%;max-width:380px;background:#fff;border-radius:22px;padding:18px;font:500 14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#24242A;box-shadow:0 30px 70px -20px rgba(0,0,0,.45)}#ni-sup h3{margin:0 0 4px;font-size:17px;font-weight:800}#ni-sup p{margin:0 0 12px;color:#6B6B78;font-size:13px}' +
        '#ni-sup button.o{display:flex;width:100%;align-items:center;gap:10px;text-align:left;padding:12px 14px;margin-bottom:8px;border:1.5px solid #E4E4EC;border-radius:14px;background:#fff;font:inherit;font-weight:700;cursor:pointer}#ni-sup button.o:hover{border-color:#0068FF;background:#F2F7FF}#ni-sup button.o small{display:block;font-weight:500;color:#6B6B78;font-size:12px}#ni-sup .x{margin-top:4px;width:100%;padding:10px;border:0;border-radius:12px;background:#F1F1F5;font:inherit;font-weight:700;cursor:pointer}';
      document.head.appendChild(st);
    }
    b = document.createElement('button');
    b.id = 'ni-support-btn'; b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>Góp ý · Khiếu nại';
    b.onclick = openSupport; b.title = 'Góp ý · Khiếu nại'; b.setAttribute('aria-label', 'Góp ý · Khiếu nại');
    document.body.appendChild(b);
    /* Cuộn xuống đọc thì ẩn nút, cuộn lên hoặc tới cuối trang thì hiện lại */
    var lastY = window.scrollY || 0;
    window.addEventListener('scroll', function () {
      var y = window.scrollY || 0, end = y + innerHeight >= document.documentElement.scrollHeight - 40;
      if (Math.abs(y - lastY) < 8) return;
      b.classList.toggle('hid', y > lastY && y > 120 && !end); lastY = y;
    }, { passive: true });
  }
  function openSupport() {
    var z = zaloNum(); if (!z) return;
    var ov = document.createElement('div'); ov.id = 'ni-sup-ov';
    var opts = [['🐞', 'Báo lỗi web / AI chấm bài', 'Trang bị đơ, không chấm được, chấm sai...'], ['📣', 'Khiếu nại / góp ý', 'Điều bạn chưa hài lòng hoặc muốn web tốt hơn'], ['⭐', 'Hỏi về khoá học, gói Pro', 'Học phí, chuyển khoản, mở khoá bài học']];
    ov.innerHTML = '<div id="ni-sup"><h3>Trò chuyện với Night IELTS</h3><p>Chọn nội dung, web sẽ chép sẵn tin nhắn rồi mở Zalo, bạn chỉ cần dán và gửi.</p>' +
      opts.map(function (o, i) { return '<button class="o" data-i="' + i + '"><span style="font-size:20px">' + o[0] + '</span><span>' + o[1] + '<small>' + o[2] + '</small></span></button>'; }).join('') +
      '<button class="x">Đóng</button></div>';
    ov.onclick = function (e) { if (e.target === ov || e.target.className === 'x') ov.remove(); };
    Array.prototype.forEach.call(ov.querySelectorAll('button.o'), function (btn) {
      btn.onclick = function () {
        var o = opts[+btn.getAttribute('data-i')];
        var msg = '[' + o[1] + '] Night IELTS\n' + (me && (me.name || me.email) ? 'Tài khoản: ' + (me.name || '') + (me.email ? ' (' + me.email + ')' : '') + '\n' : '') + 'Trang: ' + location.href + '\nNội dung: ';
        var go = function () { window.open('https://zalo.me/' + z, '_blank', 'noopener'); ov.remove(); };
        try { navigator.clipboard.writeText(msg).then(function () { pill('📋 Đã chép sẵn tin nhắn — mở Zalo rồi dán vào nhé', 3500); go(); }, go); } catch (e) { go(); }
      };
    });
    document.body.appendChild(ov);
  }
  if (document.body) showSupportBtn(); else document.addEventListener('DOMContentLoaded', showSupportBtn);
  try { hideKeyUI(); } catch (e) {}
  /* Thông báo đang cập nhật — tắt: đổi UPDATE_NOTICE thành '' */
  var UPDATE_NOTICE = '';
  function showUpdateNotice() {
    if (LITE) return;
    if (!UPDATE_NOTICE || document.getElementById('ni-update-notice')) return;
    try { if (sessionStorage.getItem('niUpdHide') === '1') return; } catch (e) {}
    var d = document.createElement('div');
    d.id = 'ni-update-notice';
    d.style.cssText = 'position:relative;z-index:9998;display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(90deg,#4F46E5,#7C3AED);color:#fff;font:600 13.5px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 2px 10px rgba(79,70,229,.25)';
    d.innerHTML = '<span style="flex:1">' + UPDATE_NOTICE + '</span><button type="button" aria-label="Đóng" style="flex:none;background:rgba(255,255,255,.2);border:0;color:#fff;border-radius:99px;width:26px;height:26px;font-size:16px;line-height:1;cursor:pointer">×</button>';
    var za = d.querySelector('[data-zalo]'); if (za) za.onclick = function () { if (zaloNum()) openSupport(); else pill('Chưa có số Zalo hỗ trợ', 2500); };
    d.querySelector('button').onclick = function () { d.remove(); try { sessionStorage.setItem('niUpdHide', '1'); } catch (e) {} };
    document.body.insertBefore(d, document.body.firstChild);
  }
  if (document.body) showUpdateNotice(); else document.addEventListener('DOMContentLoaded', showUpdateNotice);
  boot();
})();

/* ---------- ĐANG HỌC CÙNG BẠN: đếm số người đang mở web (Realtime Database) ----------
   Mỗi tab ghi 1 "nhịp tim" 30 giây/lần vào liveSessions/_site/online/{id}; tắt tab / mất mạng thì tự xoá.
   Ai im quá 90 giây không được tính. NightOnline.watch(cb) -> cb(số người đang online, số bạn đã vào học hôm nay), trả về hàm huỷ. */
(function () {
  if (window.NightOnline) return;
  var URL = 'https://night-ielts-land-default-rtdb.firebaseio.com', PATH = 'liveSessions/_site/online';
  var CFG = { apiKey: 'AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8', authDomain: 'login.nightielts.id.vn', projectId: 'night-ielts-land', storageBucket: 'night-ielts-land.firebasestorage.app', messagingSenderId: '408519436407', appId: '1:408519436407:web:a9f0b9ba23368b54427e72', databaseURL: URL };
  var cid = (function () { try { var k = sessionStorage.getItem('nv-online-id'); if (!k) { k = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); sessionStorage.setItem('nv-online-id', k); } return k; } catch (e) { return Math.random().toString(36).slice(2); } })();
  var dev = (function () { try { var k = localStorage.getItem('nv-dev-id'); if (!k) { k = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('nv-dev-id', k); } return k; } catch (e) { return cid; } })();
  var day = function (off) { return new Date(Date.now() + 7 * 3600e3 - (off || 0) * 864e5).toISOString().slice(0, 10); };
  var dbP = null, last = 0, today = 0, cbs = [], snapOn = false;
  function db() {
    return dbP || (dbP = Promise.all([import('https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js'), import('https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js')]).then(function (m) {
      var app = m[0].getApps()[0] || m[0].initializeApp(CFG);
      return { d: m[1], db: m[1].getDatabase(app, URL) };
    }));
  }
  function count(v) { var n = 0, now = Date.now(); Object.keys(v || {}).forEach(function (k) { if (v[k] && now - Number(v[k].t) < 90e3) n++; }); return Math.max(1, n); }
  function start() {
    db().then(function (X) {
      var me = X.d.ref(X.db, PATH + '/' + cid);
      var beat = function () { X.d.set(me, { t: Date.now() }).catch(function () {}); };
      X.d.onValue(X.d.ref(X.db, '.info/connected'), function (s) { if (s.val() === true) { X.d.onDisconnect(me).remove(); beat(); } });
      setInterval(beat, 30e3);
      // số bạn đã vào học hôm nay (mỗi máy tính 1 lần / ngày)
      X.d.set(X.d.ref(X.db, 'liveSessions/_site/day/' + day() + '/' + dev), true).catch(function () {});
      X.d.remove(X.d.ref(X.db, 'liveSessions/_site/day/' + day(3))).catch(function () {});
      // dọn nhịp tim cũ (máy tắt ngang không kịp xoá)
      setTimeout(function () { X.d.get(X.d.ref(X.db, PATH)).then(function (s) { var v = s.val() || {}, now = Date.now(); Object.keys(v).forEach(function (k) { if (!v[k] || now - Number(v[k].t) > 10 * 60e3) X.d.remove(X.d.ref(X.db, PATH + '/' + k)).catch(function () {}); }); }).catch(function () {}); }, 8000);
    }).catch(function (e) { console.warn('NightOnline:', e); });
  }
  function watch(cb) {
    cbs.push(cb); if (last) cb(last, today);
    if (!snapOn) {
      snapOn = true;
      db().then(function (X) {
        var v0 = {};
        var emit = function () { cbs.forEach(function (f) { try { f(last, today); } catch (e) {} }); };
        X.d.onValue(X.d.ref(X.db, PATH), function (s) { v0 = s.val() || {}; last = count(v0); emit(); });
        X.d.onValue(X.d.ref(X.db, 'liveSessions/_site/day/' + day()), function (s) { today = Math.max(1, Object.keys(s.val() || {}).length); emit(); });
        setInterval(function () { var n = count(v0); if (n !== last) { last = n; emit(); } }, 30e3);
      }).catch(function () {});
    }
    return function () { cbs = cbs.filter(function (f) { return f !== cb; }); };
  }
  window.NightOnline = { watch: watch };
  if (document.readyState === 'complete') setTimeout(start, 1500); else window.addEventListener('load', function () { setTimeout(start, 1500); });
})();
