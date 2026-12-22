/* Night IELTS — night-progress.js: đăng nhập Gmail bắt buộc + lưu tiến độ bài học lên Firebase.
   Dùng chung cho night-engine.js (trang bài học) và roadmap.js (trang lộ trình).
   - Đã đăng nhập ở trang chủ (cùng tên miền) → vào thẳng, không phải đăng nhập lại.
   - Chưa đăng nhập → che trang bằng màn hình "Đăng nhập bằng Gmail".
   - Tiến độ lưu ở collection "lessonProgress", mỗi học sinh × mỗi bài 1 document:
       id = <uid>__<courseKey>__<lessonId>
       { studentId, name, email, photo, courseKey, lessonId, session, title,
         answers:{…}, stats:{done,total,correct,pct}, lastSection, startedAt, updatedAt, completedAt }
   - Tài khoản role "admin" (giáo viên) không bị lưu tiến độ; trang lộ trình hiện bảng tiến độ cả lớp. */
(function () {
  if (window.NightProgress) return;
  var FB_CONFIG = {
    apiKey: 'AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8',
    authDomain: 'login.nightielts.id.vn',
    projectId: 'night-ielts-land',
    storageBucket: 'night-ielts-land.firebasestorage.app',
    messagingSenderId: '408519436407',
    appId: '1:408519436407:web:a9f0b9ba23368b54427e72'
  };
  var V = '10.8.1';
  var COL = 'lessonProgress';
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  var fbP = null;

  function fb() {
    if (fbP) return fbP;
    fbP = Promise.all([
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-firestore.js')
    ]).then(function (m) {
      var app;
      try { app = m[0].getApp(); } catch (e) { app = m[0].initializeApp(FB_CONFIG); }
      return { authM: m[1], fs: m[2], auth: m[1].getAuth(app), db: (function(F,a){try{return (/iP(hone|ad|od)|CriOS|FxiOS/.test(navigator.userAgent)||(/Safari/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|Android/.test(navigator.userAgent)))?F.initializeFirestore(a,{experimentalForceLongPolling:true}):F.getFirestore(a)}catch(e){return F.getFirestore(a)}})(m[2],app) };
    });
    return fbP;
  }

  /* ---------- Màn hình đăng nhập ---------- */
  var CSS = '#np-gate{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;background:linear-gradient(160deg,#ECEBFB,#F7F3FF 45%,#FFF4EC);font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#24242A}' +
    '#np-gate .bx{width:100%;max-width:400px;background:#24242A;border-radius:30px;padding:10px;box-shadow:0 30px 60px -30px rgba(36,36,42,.5)}' +
    '#np-gate .in{background:#fff;border-radius:22px;padding:28px 24px;text-align:center}' +
    '#np-gate img.lg{width:64px;height:64px;border-radius:18px}' +
    '#np-gate h1{font-size:22px;font-weight:800;margin:14px 0 6px}#np-gate p{font-size:14px;line-height:1.55;color:#6B6B78;margin:0 0 20px}' +
    '#np-gate button{display:inline-flex;align-items:center;gap:10px;border:0;cursor:pointer;background:#24242A;color:#fff;font:800 15px inherit;font-family:inherit;padding:13px 22px;border-radius:999px}' +
    '#np-gate button:disabled{opacity:.6}#np-gate .err{margin-top:12px;font-size:12px;color:#E11D48}' +
    '#np-gate .sp{width:34px;height:34px;border-radius:50%;border:4px solid #E6E6EE;border-top-color:#6C70DC;animation:npspin .8s linear infinite;margin:6px auto}@keyframes npspin{to{transform:rotate(360deg)}}';
  function gateEl() {
    var el = document.getElementById('np-gate');
    if (el) return el;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'np-gate';
    el.innerHTML = '<div class="bx"><div class="in"><div class="sp"></div><p style="margin:10px 0 0">Đang kiểm tra đăng nhập…</p></div></div>';
    (document.body || document.documentElement).appendChild(el);
    return el;
  }
  function logoUrl() {
    var s = document.querySelector('script[src*="night-progress.js"]');
    try { return new URL('../icons/icon-192.png', s ? s.src : location.href).href; } catch (e) { return ''; }
  }
  function showLogin(o, resolve) {
    var el = gateEl();
    el.innerHTML = '<div class="bx"><div class="in"><img class="lg" src="' + logoUrl() + '" alt="" onerror="this.remove()">' +
      '<h1>Đăng nhập để vào học</h1><p>Đăng nhập bằng Google hoặc email để vào bài và lưu lại tiến độ học.</p>' +
      '<button type="button" id="np-login"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Đăng nhập</button>' +
      '<p style="margin:14px 0 0;font-size:12px;line-height:1.5;color:#8A8A98">🔒 Đăng nhập qua cửa sổ chính chủ của Google. Night IELTS chỉ nhận <b>tên, email và ảnh đại diện</b> — không xem được mật khẩu, thư Gmail hay danh bạ của bạn.</p>' +
      '<div class="err" id="np-err"></div></div></div>';
    document.getElementById('np-login').onclick = function () {
      withLogin(function () { NightLogin.open({ auth: o.auth, authM: o.authM, title: 'Đăng nhập để vào học', note: 'Chọn Google hoặc nhận link đăng nhập qua email bất kỳ.' }); });
    };
  }
  function withLogin(fn) {
    if (window.NightLogin) return fn();
    var sc = document.createElement('script');
    try { sc.src = new URL('../night-login.js?v=20261113a', document.querySelector('script[src*="night-progress.js"]').src).href; } catch (e) { sc.src = '/night-login.js'; }
    sc.onload = fn; document.head.appendChild(sc);
  }
  function hideGate() { var el = document.getElementById('np-gate'); if (el) el.remove(); }

  /* ---------- Bắt đăng nhập + kiểm tra đã được thêm vào khoá ---------- */
  var COURSE_NAMES = { giaotiep: 'Giao tiếp Thực chiến', speaking6: 'IELTS Speaking 6.0', writing: 'IELTS Writing 6.0 → 8.0', chuyende: '25 Chuyên đề Tiếng Anh THPT', tiengtrung: 'Tiếng Trung Quyển 1', banchat: 'Hiểu bản chất, nói tự nhiên' };
  /* Khoá của trang hiện tại: khoahoc/<khoá>/buoi-XX.html hoặc khoahoc/<khoá>.html */
  function pageCourse() {
    var parts = (location.pathname || '').split('/').filter(Boolean);
    var last = parts[parts.length - 1] || '', dir = parts[parts.length - 2] || '';
    if (/^buoi-/.test(last) && dir && dir !== 'khoahoc') return dir;
    var m = last.match(/^([a-z0-9]+)\.html$/i);
    return m && COURSE_NAMES[m[1]] ? m[1] : '';
  }
  function boughtUntil(u, key) { var b = u && u.buys; return b && Number(b[key]) > Date.now() ? Number(b[key]) : 0; }
  function enrolledIn(u, key) { var c = (u && u.courses) || []; return Array.isArray(c) ? c.indexOf(key) >= 0 : !!c[key]; }
  /* Gói tài khoản (xem ../night-plan.js): admin / pro còn hạn → mọi khoá; học sinh → khoá giáo viên thêm;
     còn lại (user, pro hết hạn, học sinh chưa được thêm) → học thử FREE_N buổi đầu. */
  var FREE_N = 3;
  function effRole(u) { return (function(u){u=u||{};var r=u.role||'user',n=Date.now();if(r==='teacher')return u.tPlan&&Number(u.tPlan.until)>n?'pro':'user';if(r==='pro'&&!(Number(u.proUntil)>n))r='user';if(r==='pro'&&(u.tier==='speaking'||u.tier==='writing'))r='user';if(r==='user'&&u.viaT&&Number(u.viaT.until)>n)return 'pro';return r;})(u); }
  function accessOf(u, key) {
    var r = effRole(u);
    if (r === 'admin' || !key) return 'full';
    if (r === 'pro') {   // Astra (hoặc Pro mua trước khi chia gói); gói Pro chỉ có AI. 12/12: gói giáo viên Astra + học sinh lớp giáo viên Astra
      var n = Date.now();
      if (u.role === 'teacher') { if (u.tPlan && u.tPlan.tier === 'astra') return 'full'; }
      else if (u.role === 'pro' && Number(u.proUntil) > n && u.tier !== 'pro' && u.tier !== 'speaking' && u.tier !== 'writing') return 'full';   // gói lẻ Speaking/Writing: không gồm khoá học
      if (u.viaT && Number(u.viaT.until) > n && u.viaT.tier === 'astra') return 'full';
    }
    if (r === 'student' && enrolledIn(u, key)) return 'full';
    if (boughtUntil(u, key)) return 'full';   // mua lẻ khoá này (39k / 30 ngày, tự mở qua SePay)
    return 'free';
  }
  function pageLessonN() { var m = (location.pathname || '').match(/buoi-(\d+)\.html$/i); return m ? parseInt(m[1], 10) : 0; }
  function loadPlan() {
    if (window.NightPlan) return Promise.resolve(window.NightPlan);
    return new Promise(function (res) {
      var sc = document.createElement('script');
      try { sc.src = new URL('../night-plan.js?v=20261218a', document.querySelector('script[src*="night-progress.js"]').src).href; } catch (e) { sc.src = '/night-plan.js?v=20261218a'; }
      sc.onload = function () { res(window.NightPlan || null); }; sc.onerror = function () { res(null); };
      document.head.appendChild(sc);
    });
  }
  function showPaywall(o, user, key, u) {
    var el = gateEl(), r = effRole(u), stu = r === 'student';
    var back; try { back = new URL('../' + key + '.html', document.querySelector('script[src*="night-progress.js"]').src).href; } catch (e) { back = '../index.html'; }
    el.innerHTML = '<div class="bx"><div class="in"><img class="lg" src="' + logoUrl() + '" alt="" onerror="this.remove()">' +
      '<h1>' + (stu ? 'Bạn chưa được thêm vào khoá này' : 'Buổi này dành cho gói Astra 🌟') + '</h1>' +
      '<p>' + (stu ? 'Khoá <b>' + (COURSE_NAMES[key] || key) + '</b>: bạn được học thử ' + FREE_N + ' buổi đầu. Muốn học tiếp, nhắn Night IELTS kèm Gmail <b style="color:#24242A">' + (user.email || '') + '</b> để được thêm vào khoá, hoặc nâng cấp Pro.'
        : 'Tài khoản thường được học thử <b>' + FREE_N + ' buổi đầu</b> của mỗi khoá. Nâng cấp gói <b>Astra</b> (AI chấm Speaking, Writing + mở toàn bộ khoá học) để học tiếp' + (r === 'user' && u && u.role === 'pro' ? ' (gói của bạn đã hết hạn)' : r === 'pro' && u && u.tier === 'pro' ? ' (gói Pro hiện tại chỉ gồm AI chấm bài)' : '') + '.') +
      '<br><small>Duyệt xong, trang này tự mở.</small></p>' +
      '<button type="button" id="np-buy" style="background:linear-gradient(135deg,#16A34A,#0D9488);margin-bottom:10px">🔓 Mua riêng khoá này · 39.000đ / 30 ngày</button><br>' +
      '<button type="button" id="np-pro" style="background:linear-gradient(135deg,#F59E0B,#EA580C)">🌟 Xem gói Astra (mọi khoá + AI)</button>' +
      '<div style="margin-top:12px"><a href="' + back + '" style="display:inline-block;background:#F1F1F6;color:#24242A;font-weight:800;font-size:14px;padding:11px 18px;border-radius:999px;text-decoration:none">← Về lộ trình khoá</a></div>' +
      '<div style="margin-top:8px"><button type="button" id="np-out" style="background:none;color:#6B6B78;font-size:13px;padding:6px 10px;text-decoration:underline">Đăng nhập tài khoản khác</button></div></div></div>';
    document.getElementById('np-buy').onclick = function () { loadPlan().then(function (P) { if (P) P.openCourseBuy(key, COURSE_NAMES[key]); else alert('Không tải được trang mua khoá, thử lại nhé.'); }); };
    document.getElementById('np-pro').onclick = function () { loadPlan().then(function (P) { if (P) P.openUpgrade('', 'astra'); else alert('Không tải được trang nâng cấp, thử lại nhé.'); }); };
    document.getElementById('np-out').onclick = function () { o.authM.signOut(o.auth); };
  }
  function showLocked(o, user, key) {
    var el = gateEl();
    el.innerHTML = '<div class="bx"><div class="in"><img class="lg" src="' + logoUrl() + '" alt="" onerror="this.remove()">' +
      '<h1>Bạn chưa được thêm vào khoá này</h1><p>Khoá <b>' + (COURSE_NAMES[key] || key) + '</b> chỉ mở cho học viên đã được thêm vào. Nhắn Night IELTS kèm Gmail của bạn:<br><b style="color:#24242A">' + (user.email || '') + '</b><br>Khi được thêm xong, trang sẽ tự mở.</p>' +
      '<a href="' + (function () { try { return new URL('../index.html', document.querySelector('script[src*="night-progress.js"]').src).href; } catch (e) { return '/'; } })() + '" style="display:inline-block;background:#24242A;color:#fff;font-weight:800;font-size:14px;padding:12px 20px;border-radius:999px;text-decoration:none">← Về trang chủ</a>' +
      '<div style="margin-top:12px"><button type="button" id="np-out" style="background:none;color:#6B6B78;font-size:13px;padding:6px 10px;text-decoration:underline">Đăng nhập tài khoản khác</button></div></div></div>';
    document.getElementById('np-out').onclick = function () { o.authM.signOut(o.auth); };
  }
  var gateP = null;
  /* Nhớ quyền vào khoá trên máy (14 ngày) → lần sau mở bài không hiện màn "Đang kiểm tra đăng nhập",
     vào ngay khi Firebase nhận ra tài khoản; quyền vẫn được kiểm tra lại ngầm và chặn nếu đã đổi. */
  var ACC_TTL = 14 * 864e5;
  function accKey(key) { return 'np-acc-v1:' + (key || '_'); }
  function readAcc(key) { try { var c = JSON.parse(localStorage.getItem(accKey(key)) || 'null'); return c && Date.now() - c.t < ACC_TTL ? c : null; } catch (e) { return null; } }
  function writeAcc(key, c) { try { c.t = Date.now(); localStorage.setItem(accKey(key), JSON.stringify(c)); } catch (e) {} }
  function clearAcc(key) { try { localStorage.removeItem(accKey(key)); } catch (e) {} }
  function gate(courseKey) {
    if (gateP) return gateP;
    var key = courseKey || pageCourse();
    if (LOCAL) { gateP = Promise.resolve({ user: null, role: 'local', offline: true }); return gateP; }
    var n = pageLessonN(), cached = readAcc(key);
    var fast = !!(cached && (cached.access === 'full' || n <= FREE_N));
    if (!fast) gateEl();
    gateP = fb().then(function (o) {
      if (/[?&]oobCode=/.test(location.search)) return new Promise(function (r) { withLogin(function () { NightLogin.complete(o.auth, o.authM).then(function () { r(o); }, function () { r(o); }); }); });
      return o;
    }).then(function (o) {
      return new Promise(function (resolve) {
        var done = false, unsubUser = null;
        function finish(ctx) { if (done) return; done = true; hideGate(); resolve(ctx); }
        o.authM.onAuthStateChanged(o.auth, function (user) {
          if (unsubUser) { unsubUser(); unsubUser = null; }
          if (!user) { clearAcc(key); if (done) { location.reload(); return; } showLogin(o, resolve); return; }
          if (fast && cached.uid === user.uid) {
            finish({ user: user, role: cached.role, plan: cached.plan, access: cached.access, freeN: FREE_N, o: o, courses: cached.courses || [], bought: cached.bought && cached.bought > Date.now() ? cached.bought : 0, tier: cached.tier || '' });
          }
          var ref = o.fs.doc(o.db, 'users', user.uid), created = false;
          unsubUser = o.fs.onSnapshot(ref, function (snap) {
            /* Bản từ bộ nhớ máy (mạng chập chờn / mới mở app) có thể báo "chưa có hồ sơ" dù trên máy chủ vẫn có
               → KHÔNG được tạo hồ sơ mới lúc đó (trước đây ghi đè cả tài khoản giáo viên thành User). Chờ máy chủ trả lời. */
            if (!snap.exists() && snap.metadata && snap.metadata.fromCache) return;
            if (!snap.exists() && !created) {
              created = true;
              // Hỏi lại thẳng máy chủ lần nữa; chỉ tạo khi chắc chắn là tài khoản mới tinh
              o.fs.getDocFromServer(ref).then(function (s2) {
                if (!s2.exists()) return o.fs.setDoc(ref, { email: user.email, name: user.displayName, role: 'user', createdAt: Date.now(), photo: user.photoURL || '', courses: [] });
              }).catch(function () {});
            }
            var u = snap.exists() ? snap.data() : { role: 'user' };
            var role = u.role || 'user';
            var access = accessOf(u, key);
            // Trang đã hiện theo quyền cũ lưu trên máy (vd. vừa mua Astra) mà quyền thật đã đổi -> lưu quyền mới rồi tải lại 1 lần
            if (done && cached && cached.uid === user.uid && cached.access !== access) { writeAcc(key, { uid: user.uid, role: role, plan: effRole(u), access: access, courses: u.courses || [], bought: boughtUntil(u, key), tier: u.tier || '' }); location.reload(); return; }
            if (access === 'free' && n > FREE_N) { clearAcc(key); showPaywall(o, user, key, u); return; }
            writeAcc(key, { uid: user.uid, role: role, plan: effRole(u), access: access, courses: u.courses || [], bought: boughtUntil(u, key), tier: u.tier || '' });
            if (unsubUser) { unsubUser(); unsubUser = null; }
            finish({ user: user, role: role, plan: effRole(u), access: access, freeN: FREE_N, o: o, courses: u.courses || [], bought: boughtUntil(u, key), tier: u.tier || '' });
          }, function (e) {
            /* Không đọc được hồ sơ → không chặn, coi như học sinh */
            console.warn('[NightProgress] users:', e);
            finish({ user: user, role: 'user', o: o });
          });
        });
      });
    }).catch(function (e) {
      /* Không tải được Firebase (mất mạng…) → vẫn cho học, chỉ không lưu tiến độ. */
      console.warn('[NightProgress] Firebase lỗi, chạy không lưu:', e);
      hideGate();
      return { user: null, role: 'offline', offline: true };
    });
    return gateP;
  }

  /* Học xong 1 buổi → màn hình ăn mừng (../night-fame.js) */
  function fameEvent(ev) {
    var go = function () { if (window.NightFame) window.NightFame.event(ev); };
    if (window.NightFame) return go();
    var sc = document.createElement('script');
    try { sc.src = new URL('../night-fame.js?v=20261212fs', document.querySelector('script[src*="night-progress.js"]').src).href; } catch (e) { sc.src = '/night-fame.js?v=20261212fs'; }
    sc.onload = go; document.head.appendChild(sc);
  }
  /* ---------- Tiến độ 1 bài ---------- */
  function docId(uid, courseKey, lessonId) { return uid + '__' + courseKey + '__' + lessonId; }
  function localKey(courseKey, lessonId, uid) { return 'night-prog-' + courseKey + '-' + lessonId + '-' + (uid || 'guest'); }

  /* Ghi chú dùng chung giáo viên ↔ học sinh: lessonNotes/<uidHọcSinh>__<course>__<lesson> */
  function notesChannel(ctx, studentUid, meta) {
    if (!ctx.o || !studentUid) return null;
    var fs = ctx.o.fs, ref = fs.doc(ctx.o.db, 'lessonNotes', docId(studentUid, meta.courseKey, meta.lessonId));
    var t = null, pending = null;
    return {
      subscribe: function (fn) {
        return fs.onSnapshot(ref, function (snap) { var r = snap.exists() ? snap.data() : null; fn(r ? (r.notes || []) : [], r || {}); }, function (e) { console.warn('[NightProgress] notes:', e); });
      },
      save: function (notes) {
        pending = notes; if (t) clearTimeout(t);
        t = setTimeout(function () {
          t = null;
          fs.setDoc(ref, { notes: pending, studentId: studentUid, courseKey: meta.courseKey, lessonId: meta.lessonId, updatedAt: Date.now(), by: ctx.user.uid, byName: ctx.user.displayName || '' })
            .catch(function (e) { console.warn('[NightProgress] Lưu ghi chú lỗi:', e); });
        }, 500);
      },
      me: ctx.user.uid
    };
  }

  /* giáo viên xem trực tiếp bài của 1 học sinh: chỉ đọc, cập nhật theo thời gian thực */
  function watchStore(ctx, meta, studentUid) {
    var fs = ctx.o.fs, data = { answers: {} }, remote = [], first = true;
    var store = {
      watch: true, track: false, role: ctx.role, user: ctx.user, info: {},
      get: function (k, d) { return Object.prototype.hasOwnProperty.call(data.answers, k) ? data.answers[k] : d; },
      set: function () {}, setSection: function () {}, lastSection: function () { return ''; },
      onStats: function (fn) { store._stats = fn; }, stats: function () { return store._stats ? store._stats(data.answers) : null; },
      subscribe: function (fn) { remote.push(fn); }, flush: function () {},
      onRemote: function (fn) { remote.push(fn); return function () { remote = remote.filter(function (x) { return x !== fn; }); }; },
      notes: notesChannel(ctx, studentUid, meta)
    };
    return new Promise(function (resolve) {
      fs.onSnapshot(fs.doc(ctx.o.db, COL, docId(studentUid, meta.courseKey, meta.lessonId)), function (snap) {
        var r = snap.exists() ? snap.data() : {};
        data = { answers: r.answers || {} };
        store.info = { name: r.name || '', photo: r.photo || '', lastSection: r.lastSection || '', updatedAt: r.updatedAt || 0, exists: snap.exists() };
        if (first) { first = false; resolve(store); }
        remote.slice().forEach(function (fn) { try { fn(); } catch (e) {} });
      }, function (e) { console.warn('[NightProgress] watch:', e); if (first) { first = false; resolve(store); } });
    });
  }

  function lessonStore(ctx, meta) {
    var uid = ctx.user && ctx.user.uid;
    var watchUid = new URLSearchParams(location.search).get('watch');
    if (watchUid && ctx.role === 'admin' && ctx.o) return watchStore(ctx, meta, watchUid);
    var track = !!uid && ctx.role !== 'admin';
    var lk = localKey(meta.courseKey, meta.lessonId, uid);
    var data = { answers: {}, lastSection: '', updatedAt: 0 };
    try { var l = JSON.parse(localStorage.getItem(lk) || 'null'); if (l && l.answers) data = l; } catch (e) {}
    var timer = null, statsFn = null, listeners = [];
    var store = {
      track: track, role: ctx.role, user: ctx.user,
      get: function (k, d) { return Object.prototype.hasOwnProperty.call(data.answers, k) ? data.answers[k] : d; },
      set: function (k, v) {
        if (v === undefined || v === null || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) delete data.answers[k];
        else data.answers[k] = v;
        touch();
      },
      setSection: function (id) { if (id && id !== data.lastSection) { data.lastSection = id; touch(true); } },
      lastSection: function () { return data.lastSection; },
      onStats: function (fn) { statsFn = fn; },
      stats: function () { return statsFn ? statsFn(data.answers) : null; },
      subscribe: function (fn) { listeners.push(fn); },
      onRemote: function () { return function () {}; },
      notes: track ? notesChannel(ctx, uid, meta) : null,
      flush: function () { if (timer) { clearTimeout(timer); timer = null; push(); } }
    };
    function touch(quiet) {
      data.updatedAt = Date.now();
      try { localStorage.setItem(lk, JSON.stringify(data)); } catch (e) {}
      if (!quiet) listeners.forEach(function (fn) { try { fn(); } catch (e) {} });
      if (!track) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { timer = null; push(); }, 1200);
    }
    function push() {
      if (!track) return;
      var o = ctx.o, st = store.stats() || {};
      var rec = {
        studentId: uid, name: ctx.user.displayName || '', email: ctx.user.email || '', photo: ctx.user.photoURL || '',
        courseKey: meta.courseKey, lessonId: meta.lessonId, n: meta.n || 0, session: meta.session || '', title: meta.title || '',
        answers: data.answers, stats: st, lastSection: data.lastSection || '', updatedAt: data.updatedAt
      };
      if (!data.startedAt) data.startedAt = data.updatedAt;
      rec.startedAt = data.startedAt;
      if (st.total && st.done >= st.total && !data.completedAt) {
        data.completedAt = Date.now();
        fameEvent({ kind: 'lesson', id: 'ls_' + meta.courseKey + '_' + meta.lessonId, title: (meta.session ? meta.session + ': ' : '') + (meta.title || ''), score: st.correct, total: st.total });
      }
      if (data.completedAt) rec.completedAt = data.completedAt;
      o.fs.setDoc(o.fs.doc(o.db, COL, docId(uid, meta.courseKey, meta.lessonId)), rec).catch(function (e) { console.warn('[NightProgress] Lưu lỗi:', e); });
    }
    window.addEventListener('pagehide', store.flush);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') store.flush(); });
    /* Tải bản trên máy chủ (học ở máy khác) — lấy bản mới hơn */
    var ready = Promise.resolve(store);
    if (track) {
      ready = Promise.race([
        ctx.o.fs.getDoc(ctx.o.fs.doc(ctx.o.db, COL, docId(uid, meta.courseKey, meta.lessonId))).then(function (snap) {
          if (snap.exists()) {
            var r = snap.data();
            if ((r.updatedAt || 0) > (data.updatedAt || 0)) {
              data = { answers: r.answers || {}, lastSection: r.lastSection || '', updatedAt: r.updatedAt || 0, startedAt: r.startedAt, completedAt: r.completedAt };
              try { localStorage.setItem(lk, JSON.stringify(data)); } catch (e) {}
            } else { data.startedAt = data.startedAt || r.startedAt; data.completedAt = data.completedAt || r.completedAt; }
          }
          return store;
        }).catch(function () { return store; }),
        new Promise(function (res) { setTimeout(function () { res(store); }, 4000); })
      ]);
    }
    return ready;
  }

  /* ---------- Đọc tiến độ cho trang lộ trình ---------- */
  function myCourse(ctx, courseKey) {
    if (!ctx.o || !ctx.user) return Promise.resolve([]);
    var fs = ctx.o.fs;
    return fs.getDocs(fs.query(fs.collection(ctx.o.db, COL), fs.where('studentId', '==', ctx.user.uid))).then(function (sn) {
      var out = []; sn.forEach(function (d) { var r = d.data(); if (r.courseKey === courseKey) out.push(r); }); return out;
    }).catch(function () { return []; });
  }
  function classCourse(ctx, courseKey) {
    if (!ctx.o) return Promise.resolve({ docs: [], students: [] });
    var fs = ctx.o.fs, db = ctx.o.db;
    return Promise.all([
      fs.getDocs(fs.query(fs.collection(db, COL), fs.where('courseKey', '==', courseKey))).then(function (sn) { var a = []; sn.forEach(function (d) { a.push(d.data()); }); return a; }),
      fs.getDocs(fs.query(fs.collection(db, 'users'), fs.where('role', 'in', ['student', 'pro']))).then(function (sn) { var a = []; sn.forEach(function (d) { var u = d.data(); u.uid = d.id; a.push(u); }); return a; }).catch(function () { return []; })
    ]).then(function (r) { return { docs: r[0], students: r[1] }; });
  }

  /* giáo viên thêm / bỏ học sinh khỏi khoá: users/<uid>.courses (mảng mã khoá) */
  function setEnroll(ctx, uid, courseKey, on) {
    var fs = ctx.o.fs;
    return fs.updateDoc(fs.doc(ctx.o.db, 'users', uid), { courses: on ? fs.arrayUnion(courseKey) : fs.arrayRemove(courseKey) });
  }

  /* Đã học (mở & lưu tiến độ) buổi n của khoá chưa — để mở PDF buổi kế tiếp */
  function seenLesson(ctx, courseKey, n) {
    if (!ctx || !ctx.user || !ctx.o) return Promise.resolve(false);
    return myCourse(ctx, courseKey).then(function (rs) { return rs.some(function (r) { return Number(r.n) === Number(n); }); });
  }
  window.NightProgress = { gate: gate, seenLesson: seenLesson, COURSE_NAMES: COURSE_NAMES, loadPlan: loadPlan, FREE_N: FREE_N, lessonStore: lessonStore, myCourse: myCourse, classCourse: classCourse, setEnroll: setEnroll, enrolledIn: enrolledIn, LOCAL: LOCAL };
})();
