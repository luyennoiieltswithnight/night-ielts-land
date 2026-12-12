/* Night IELTS — Gói giáo viên: trang Lớp học (lop.html)
   - Giáo viên: tổng quan · lớp học (mã / link / QR, chỗ ngồi, xoá học sinh) · giao bài · tiến độ + kết quả + nhận xét · Trình đọc sách
   - Học sinh: ?join=MÃ để vào lớp; xem lớp đang học; rời lớp
   - Admin: cấp / huỷ gói giáo viên bằng tay
   Mọi thay đổi quyền (vào lớp, tạo lớp, xoá học sinh, cấp gói) đi qua máy chủ thanh toán (NightPlan.payApi). */
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import * as A from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getFirestore, initializeFirestore, doc, getDoc, setDoc, addDoc, updateDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const APPLE = /iP(hone|ad|od)|CriOS|FxiOS/.test(navigator.userAgent) || (/Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Android/.test(navigator.userAgent));
const app = getApps().length ? getApp() : initializeApp({ apiKey: 'AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8', authDomain: 'login.nightielts.id.vn', projectId: 'night-ielts-land', storageBucket: 'night-ielts-land.firebasestorage.app', messagingSenderId: '408519436407', appId: '1:408519436407:web:a9f0b9ba23368b54427e72' });
const auth = A.getAuth(app);
let db; try { db = APPLE ? initializeFirestore(app, { experimentalForceLongPolling: true }) : getFirestore(app); } catch (e) { db = getFirestore(app); }

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY = 864e5;
const dmy = t => { const d = new Date(t); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); };
const SITE = /localhost|127\.0/.test(location.host) ? 'https://nightielts.id.vn/' : location.origin + location.pathname.replace(/[^/]*$/, '');
const TTL = 20 * DAY, WTTL = 180 * DAY;
const KIND = {
  reading: { n: 'Reading', i: 'fa-book-open' }, listening: { n: 'Listening', i: 'fa-headphones' }, writing: { n: 'Writing', i: 'fa-pen-nib' },
  speaking: { n: 'Speaking', i: 'fa-microphone' }, vocab: { n: 'Nghe – Gõ', i: 'fa-keyboard' }, manual: { n: 'Khoá học / Link', i: 'fa-link' }
};
const kindOf = a => a.kind && KIND[a.kind] ? a.kind : (a.vocabList ? 'vocab' : 'manual');

function toast(m, ms) { const t = document.createElement('div'); t.innerHTML = m; $('#toast').appendChild(t); setTimeout(() => t.remove(), ms || 2600); }
function modal(html, wide) {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = '<div class="bx' + (wide ? ' wide' : '') + '"><button class="ib x" data-x aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>' + html + '</div>';
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) ov.remove(); });
  document.body.appendChild(ov); return ov;
}
const api = (action, extra) => DEMO ? Promise.reject(new Error('Đây là bản xem thử. Mua gói giáo viên để dùng thật nhé.')) : window.NightPlan.payApi(action, extra);
const avatar = (u, size) => u && u.photo ? '<img class="av" src="' + esc(u.photo) + '" alt="" referrerpolicy="no-referrer"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '>' : '<span class="av">' + esc(((u && (u.name || u.email)) || '?').trim().charAt(0).toUpperCase()) + '</span>';
const nameOf = u => (u && (u.name || (u.email || '').split('@')[0])) || 'Học sinh';
function copy(text, label) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Đã copy ' + (label || '')), () => prompt('Copy:', text)); }

/* ============ TRẠNG THÁI ============ */
const S = { user: null, me: null, tab: 'home', classes: [], roster: {}, asg: [], cls: '', loaded: false };
try { S.tab = sessionStorage.getItem('lop-tab') || 'home'; } catch (e) {}
const isAdmin = () => S.me && S.me.role === 'admin';
const tOk = () => isAdmin() || (S.me && S.me.role === 'teacher' && S.me.tPlan && Number(S.me.tPlan.until) > Date.now());
const isTeacherAcc = () => isAdmin() || (S.me && S.me.role === 'teacher');
const plan = () => isAdmin() ? { tier: 'astra', seats: 9999, until: Date.now() + 3650 * DAY } : ((S.me && S.me.tPlan) || {});
const used = () => S.classes.reduce((a, c) => a + (c.studentIds || []).length, 0);

async function readMe(user) {
  let s; try { s = await window.nvUserDocREST(user, 6000); } catch (e) { s = await getDoc(doc(db, 'users', user.uid)); }
  const d = s.exists() ? s.data() : {};
  return Object.assign({ uid: user.uid, email: user.email || '', name: user.displayName || '', photo: user.photoURL || '' }, d, { role: d.role || 'user' });
}

/* ?demo=1 : bản xem thử với dữ liệu giả (trang giới thiệu gói giáo viên dùng để chụp hình + cho giáo viên bấm thử) */
const DEMO = /[?&]demo=1/.test(location.search);
if (DEMO) setTimeout(startDemo, 0);
else A.onAuthStateChanged(auth, async user => {
  S.user = user;
  if (!user) { renderWho(); return renderGuest(); }
  try { S.me = await readMe(user); } catch (e) { S.me = { uid: user.uid, role: 'user', email: user.email }; }
  renderWho();
  const join = new URLSearchParams(location.search).get('join');
  if (join && !isTeacherAcc()) return renderJoin(join.toUpperCase().replace(/[^A-Z0-9]/g, ''));
  if (isTeacherAcc()) { await loadTeacher(); return renderTeacher(); }
  renderStudent();
});
if (window.NightLogin) try { window.NightLogin.complete(auth, A); } catch (e) {}

function renderWho() {
  const u = S.user;
  $('#who').innerHTML = u ? avatar({ name: u.displayName, email: u.email, photo: u.photoURL }) + '<span class="nm">' + esc(u.displayName || u.email) + '</span>' : '<button class="btn s" id="loginTop">Đăng nhập</button>';
  const b = $('#loginTop'); if (b) b.onclick = login;
}
function login() { window.NightLogin.open({ auth, authM: A, title: 'Đăng nhập Night IELTS', note: 'Đăng nhập bằng Gmail để vào lớp hoặc quản lý lớp học.' }); }

/* ============ KHÁCH ============ */
function renderGuest() {
  const join = new URLSearchParams(location.search).get('join');
  $('#app').innerHTML = '<div class="card center" style="padding:30px 18px"><img src="khoahoc/img/ira/school_class_8861.webp" onerror="this.remove()" alt="" style="height:120px"><h2 style="margin-top:10px">' +
    (join ? 'Bạn được mời vào lớp <span class="code">' + esc(join) + '</span>' : 'Lớp học Night IELTS') + '</h2><p class="mut">Đăng nhập bằng Gmail để ' + (join ? 'vào lớp và nhận bài từ giáo viên.' : 'vào lớp của giáo viên hoặc quản lý lớp của bạn.') +
    '</p><button class="btn li" id="lg"><i class="fa-brands fa-google"></i> Đăng nhập</button></div>';
  $('#lg').onclick = login;
}

/* ============ HỌC SINH ============ */
async function renderJoin(code) {
  $('#app').innerHTML = '<div class="card center"><i class="fa-solid fa-spinner fa-spin"></i> Đang mở lớp…</div>';
  let c = null; try { const s = await getDoc(doc(db, 'tClasses', code)); if (s.exists()) c = s.data(); } catch (e) {}
  if (!c) { $('#app').innerHTML = '<div class="card center"><h2>Không tìm thấy lớp ' + esc(code) + '</h2><p class="mut">Mã lớp có thể sai hoặc lớp đã bị xoá. Hỏi lại giáo viên nhé.</p><a class="btn" href="lop.html">Nhập mã khác</a></div>'; return; }
  const inIt = (c.studentIds || []).indexOf(S.user.uid) >= 0;
  const other = S.me.viaT && S.me.viaT.cid && S.me.viaT.cid !== code && Number(S.me.viaT.until) > Date.now();
  $('#app').innerHTML = '<div class="card center" style="padding:28px 18px"><span class="tag gold"><i class="fa-solid fa-chalkboard-user"></i> Lời mời vào lớp</span>' +
    '<h2 style="margin-top:12px;font-size:24px">' + esc(c.name || 'Lớp học') + '</h2><p class="mut" style="margin:6px 0 16px">Giáo viên: <b style="color:var(--ink)">' + esc(c.ownerName || 'Giáo viên') + '</b> · Night IELTS</p>' +
    (inIt ? '<p class="note">Bạn đã ở trong lớp này rồi.</p><a class="btn" href="index.html" style="margin-top:12px">Vào trang chủ làm bài</a>' :
      (other ? '<p class="note" style="margin-bottom:12px">Bạn đang ở lớp <b>' + esc(S.me.viaT.cname || '') + '</b> của ' + esc(S.me.viaT.tname || '') + '. Vào lớp mới sẽ rời lớp cũ.</p>' : '') +
      '<button class="btn li" id="jn" style="font-size:16px;padding:13px 22px"><i class="fa-solid fa-right-to-bracket"></i> Vào lớp</button><p class="xs mut" style="margin-top:12px">Vào lớp là bạn nhận bài giáo viên giao và được dùng AI chấm Speaking, Writing trong thời gian lớp còn hoạt động.</p>') + '</div>';
  const b = $('#jn'); if (!b) return;
  b.onclick = async () => {
    b.disabled = true; b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang vào lớp…';
    try {
      await api('tJoin', { code });
      try { localStorage.removeItem('nightPlanMe'); } catch (e) {}
      $('#app').innerHTML = '<div class="card center" style="padding:30px 18px"><div class="kic k-vocab" style="width:56px;height:56px;font-size:24px;border-radius:18px"><i class="fa-solid fa-check"></i></div><h2 style="margin-top:12px">Đã vào lớp ' + esc(c.name || '') + '</h2><p class="mut">Bài giáo viên giao sẽ hiện ở mục <b>Bài tập</b> trên trang chủ. Bật thông báo để không lỡ bài nhé.</p><a class="btn li" href="index.html">Vào trang chủ</a></div>';
    } catch (e) { b.disabled = false; b.innerHTML = 'Vào lớp'; toast(esc(e.message || e), 4000); }
  };
}
function renderStudent() {
  const v = S.me.viaT, on = v && Number(v.until) > Date.now();
  let h = '';
  if (on) {
    h += '<div class="card plan"><span class="tag gold"><i class="fa-solid fa-chalkboard-user"></i> Lớp của bạn</span><h2 style="margin-top:10px;font-size:22px">' + esc(v.cname || 'Lớp học') + '</h2>' +
      '<p class="mut" style="margin:4px 0 0">Lớp của <b style="color:#fff">' + esc(v.tname || 'Giáo viên') + '</b> · Night IELTS</p>' +
      '<p style="margin:12px 0 0;font-size:14px">Bạn đang được dùng: <b>' + (v.tier === 'astra' ? 'Astra: AI chấm Speaking + Writing và cả 5 khoá học' : 'AI chấm Speaking + Writing') + '</b> đến hết ' + dmy(v.until - 1) + '.</p>' +
      '<div class="row" style="margin-top:14px"><a class="btn gold" href="index.html"><i class="fa-solid fa-list-check"></i> Xem bài được giao</a><button class="btn gh s" id="lv" style="background:rgba(255,255,255,.14);color:#fff">Rời lớp</button></div></div>';
  }
  h += '<div class="card"><h3>' + (on ? 'Chuyển sang lớp khác' : 'Vào lớp bằng mã') + '</h3><p class="mut sm" style="margin:4px 0 10px">Nhập mã lớp 6 ký tự giáo viên gửi cho bạn.</p>' +
    '<div class="row"><input class="inp" id="cd" maxlength="6" placeholder="VD: K7M2QX" style="flex:1;min-width:160px;text-transform:uppercase;letter-spacing:.12em;font-weight:800"><button class="btn li" id="go">Tiếp tục</button></div></div>';
  h += '<div class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><span class="tag"><i class="fa-solid fa-person-chalkboard"></i> Dành cho giáo viên</span><h3 style="margin-top:8px">Bạn là giáo viên tiếng Anh?</h3><p class="mut sm" style="margin:4px 0 0">Mở lớp trên Night IELTS: giao bài cả 4 kỹ năng, AI chấm Speaking và Writing cho học sinh, bảng tiến độ từng em, kèm Trình đọc sách có bút AI.</p></div><a class="btn" href="giao-vien.html">Xem gói giáo viên</a></div>';
  $('#app').innerHTML = h;
  $('#go').onclick = () => { const c = $('#cd').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 6) return toast('Mã lớp có 6 ký tự'); history.replaceState(null, '', 'lop.html?join=' + c); renderJoin(c); };
  const lv = $('#lv'); if (lv) lv.onclick = async () => {
    if (!confirm('Rời lớp ' + (v.cname || '') + '? Bạn sẽ không nhận bài và không dùng quyền của lớp nữa.')) return;
    try { await api('tLeave'); try { localStorage.removeItem('nightPlanMe'); } catch (e) {} S.me.viaT = null; renderStudent(); toast('Đã rời lớp'); } catch (e) { toast(esc(e.message)); }
  };
}

/* ============ GIÁO VIÊN: TẢI DỮ LIỆU ============ */
async function loadTeacher() {
  const uid = S.user.uid;
  const [cs, as] = await Promise.all([
    getDocs(query(collection(db, 'tClasses'), where('ownerId', '==', uid))).catch(() => null),
    getDocs(query(collection(db, 'assignments'), where('teacherId', '==', uid))).catch(() => null)
  ]);
  S.classes = []; if (cs) cs.forEach(d => S.classes.push(Object.assign({ id: d.id }, d.data())));
  S.classes.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  S.asg = []; if (as) as.forEach(d => S.asg.push(Object.assign({ id: d.id }, d.data())));
  const ids = [...new Set(S.classes.flatMap(c => c.studentIds || []))].filter(id => !S.roster[id]);
  await Promise.all(ids.map(id => getDoc(doc(db, 'users', id)).then(s => { const d = s.exists() ? s.data() : {}; S.roster[id] = { id, name: d.name || '', email: d.email || '', photo: d.photo || '', lastStudy: d.lastStudy || 0, studyDays: d.studyDays || [] }; }).catch(() => { S.roster[id] = { id }; })));
  if (!S.cls || !S.classes.find(c => c.id === S.cls)) S.cls = S.classes[0] ? S.classes[0].id : '';
  S.loaded = true;
}
const batches = () => {
  const m = {};
  S.asg.forEach(a => { const k = a.batchId || a.id; (m[k] = m[k] || { id: k, title: a.title, kind: kindOf(a), createdAt: a.createdAt || 0, deadlineAt: a.deadlineAt || 0, classId: a.classId || '', items: [] }).items.push(a); });
  return Object.values(m).sort((a, b) => b.createdAt - a.createdAt);
};
function doneOf(a) {
  if (a.kind === 'writing') return a.status === 'submitted' || a.status === 'graded';
  if (a.kind === 'speaking') return a.status === 'completed';
  if (a.link) return a.completed === true;
  const t = (a.vocabList || []).length; return t > 0 && (a.completedIndices || []).length >= t;
}
function stateOf(a) {
  if (!a) return 'none';
  if (doneOf(a)) return 'ok';
  const started = (a.percent > 0) || (a.doneCount > 0) || ((a.completedIndices || []).length > 0);
  if (a.deadlineAt && Date.now() > a.deadlineAt) return 'bad';
  return started ? 'mid' : 'no';
}
function scoreOf(a) {
  if (!a) return '';
  if (a.kind === 'writing') { const o = a.ai && (a.ai.overall || a.ai.band); return o ? 'Band ' + o : (doneOf(a) ? 'Đã nộp' : ''); }
  if (a.kind === 'speaking') return a.scoreText || (a.totalCount && a.doneCount ? a.doneCount + '/' + a.totalCount : (doneOf(a) ? 'Xong' : ''));
  if (a.vocabList) { const t = a.vocabList.length, d = (a.completedIndices || []).length; return d ? d + '/' + t : ''; }
  if (a.percent != null && (a.kind === 'reading' || a.kind === 'listening') && (a.completed || a.percent)) return Math.round(a.percent) + '%';
  return a.completed ? 'Xong' : '';
}

/* ============ GIÁO VIÊN: GIAO DIỆN ============ */
const TABS = [['home', 'fa-house', 'Tổng quan'], ['classes', 'fa-users', 'Lớp học'], ['assign', 'fa-paper-plane', 'Giao bài'], ['progress', 'fa-chart-simple', 'Tiến độ'], ['reader', 'fa-book', 'Trình đọc sách']];
function renderTeacher() {
  const tabs = TABS.concat(isAdmin() ? [['admin', 'fa-crown', 'Cấp gói']] : []);
  if (!tabs.find(t => t[0] === S.tab)) S.tab = 'home';
  $('#app').innerHTML = '<nav class="tabs">' + tabs.map(t => '<button data-t="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '"><i class="fa-solid ' + t[1] + '"></i>' + t[2] + '</button>').join('') + '</nav><div id="pane"></div>';
  $('#app').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S.tab = b.dataset.t; try { sessionStorage.setItem('lop-tab', S.tab); } catch (e) {} renderTeacher(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  ({ home: paneHome, classes: paneClasses, assign: paneAssign, progress: paneProgress, reader: paneReader, admin: paneAdmin })[S.tab]();
}
function planCard() {
  const p = plan(), on = tOk(), u = used(), seats = Number(p.seats) || 0, unl = seats >= 9999;
  const tierN = p.tier === 'astra' ? 'Giáo viên Astra' : 'Giáo viên Pro';
  const left = Math.ceil((Number(p.until) - Date.now()) / DAY);
  return '<div class="card plan"><div class="row"><span class="tag gold"><i class="fa-solid fa-crown"></i> ' + (isAdmin() ? 'Admin · không giới hạn' : esc(tierN)) + '</span><span class="sp"></span>' +
    (isAdmin() ? '' : '<a class="btn gold s" href="giao-vien.html#gia">' + (on ? 'Gia hạn / thêm chỗ' : 'Gia hạn gói') + '</a>') + '</div>' +
    (on ? '<div class="row" style="margin-top:12px;align-items:flex-end"><div><div style="font-size:30px;font-weight:800;line-height:1">' + u + (unl ? '' : '<span style="font-size:18px;opacity:.7"> / ' + seats + '</span>') + '</div><div class="mut sm">học sinh trong lớp</div></div><span class="sp"></span>' +
      (isAdmin() ? '' : '<div style="text-align:right"><b>' + (left > 0 ? 'Còn ' + left + ' ngày' : 'Hết hạn') + '</b><div class="mut xs">đến hết ' + dmy(Number(p.until) - 1) + '</div></div>') + '</div>' +
      (unl ? '' : '<div class="bar"><i style="width:' + Math.min(100, Math.round(u / Math.max(1, seats) * 100)) + '%"></i></div>') +
      '<p class="mut xs" style="margin:10px 0 0">Học sinh trong lớp đang được dùng: <b style="color:#fff">' + (p.tier === 'astra' ? 'AI chấm Speaking + Writing và cả 5 khoá học' : 'AI chấm Speaking + Writing') + '</b> (mỗi em 10 lượt chấm Speaking + 2 bài Writing mỗi ngày).</p>'
      : '<p style="margin:12px 0 0">Gói giáo viên đã hết hạn ngày ' + (p.until ? dmy(Number(p.until) - 1) : '') + '. Học sinh tạm về tài khoản thường; lớp và bài cũ vẫn giữ nguyên. Gia hạn là các em dùng lại ngay.</p>') + '</div>';
}
function paneHome() {
  const bs = batches().filter(b => b.createdAt > Date.now() - TTL);
  const all = bs.flatMap(b => b.items), done = all.filter(doneOf).length;
  const late = {};
  all.forEach(a => { if (stateOf(a) === 'bad') late[a.studentId] = (late[a.studentId] || 0) + 1; });
  const lateList = Object.keys(late).sort((a, b) => late[b] - late[a]).slice(0, 8);
  const idle = Object.values(S.roster).filter(r => r.id && !(r.lastStudy > Date.now() - 5 * DAY)).slice(0, 8);
  const tile = (ic, bg, col, n, l) => '<div class="stat"><div class="ic" style="background:' + bg + ';color:' + col + '"><i class="fa-solid ' + ic + '"></i></div><b>' + n + '</b><span>' + l + '</span></div>';
  let h = planCard();
  h += '<div class="grid g4" style="margin-top:14px">' + tile('fa-users-rectangle', '#EDEEFD', '#4F46E5', S.classes.length, 'lớp học') + tile('fa-user-graduate', '#FFF1E7', '#C2410C', used(), 'học sinh') +
    tile('fa-paper-plane', '#E0F2FE', '#0369A1', bs.length, 'bài đã giao (20 ngày)') + tile('fa-circle-check', '#DCFCE7', '#15803D', all.length ? Math.round(done / all.length * 100) + '%' : '—', 'tỉ lệ hoàn thành') + '</div>';
  if (!S.classes.length) {
    h += '<div class="card"><h3>Bắt đầu trong 3 bước</h3><ol style="margin:10px 0 0;padding-left:20px;line-height:2"><li><b>Tạo lớp</b>: đặt tên, máy tự tạo mã lớp.</li><li><b>Gửi mã / link / QR</b> cho học sinh: các em đăng nhập Gmail và bấm Vào lớp.</li><li><b>Giao bài</b> và theo dõi bảng tiến độ.</li></ol><button class="btn li" data-go="classes" style="margin-top:12px"><i class="fa-solid fa-plus"></i> Tạo lớp đầu tiên</button></div>';
  }
  h += '<div class="grid g2">';
  h += '<div class="card"><div class="row"><h3><i class="fa-solid fa-triangle-exclamation" style="color:var(--bad)"></i> Cần nhắc</h3><span class="sp"></span><button class="btn s gh" data-go="progress">Bảng tiến độ</button></div>' +
    (lateList.length ? lateList.map(id => { const r = S.roster[id] || { id }; return '<div class="st">' + avatar(r) + '<div class="mid"><div class="nm">' + esc(nameOf(r)) + '</div><div class="em">' + late[id] + ' bài quá hạn chưa làm</div></div></div>'; }).join('')
      : '<div class="empty" style="margin-top:10px">Không có em nào trễ hạn. Tuyệt!</div>') + '</div>';
  h += '<div class="card"><div class="row"><h3><i class="fa-solid fa-moon" style="color:var(--lilac)"></i> 5 ngày chưa học</h3></div>' +
    (idle.length ? idle.map(r => '<div class="st">' + avatar(r) + '<div class="mid"><div class="nm">' + esc(nameOf(r)) + '</div><div class="em">' + (r.lastStudy ? 'Học lần cuối ' + dmy(r.lastStudy) : 'Chưa thấy học trên web') + '</div></div></div>').join('')
      : '<div class="empty" style="margin-top:10px">' + (used() ? 'Cả lớp đều học đều.' : 'Chưa có học sinh.') + '</div>') + '</div>';
  h += '</div>';
  h += '<div class="card"><div class="row"><h3>Bài giao gần đây</h3><span class="sp"></span><button class="btn s li" data-go="assign"><i class="fa-solid fa-plus"></i> Giao bài mới</button></div>' +
    (bs.length ? bs.slice(0, 6).map(b => { const d = b.items.filter(doneOf).length; return '<div class="st"><span class="kic k-' + b.kind + '"><i class="fa-solid ' + KIND[b.kind].i + '"></i></span><div class="mid"><div class="nm">' + esc(b.title) + '</div><div class="em">' + esc(clsName(b.classId)) + ' · giao ' + dmy(b.createdAt) + (b.deadlineAt ? ' · hạn ' + dmy(b.deadlineAt) : '') + '</div></div><span class="tag ' + (d === b.items.length ? 'ok' : 'grey') + '">' + d + '/' + b.items.length + '</span></div>'; }).join('')
      : '<div class="empty" style="margin-top:10px">Chưa giao bài nào.</div>') + '</div>';
  $('#pane').innerHTML = h;
  $('#pane').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { S.tab = b.dataset.go; renderTeacher(); });
}
const clsName = id => { const c = S.classes.find(x => x.id === id); return c ? c.name : 'Lớp đã xoá'; };
const joinLink = code => SITE + 'lop.html?join=' + code;

function paneClasses() {
  let h = planCard();
  h += '<div class="card"><h3>Tạo lớp mới</h3><div class="row" style="margin-top:10px"><input class="inp" id="nc" maxlength="60" placeholder="Tên lớp, VD: IELTS 6.5 tối T3-T5" style="flex:1;min-width:200px"><button class="btn li" id="mk"' + (tOk() ? '' : ' disabled') + '><i class="fa-solid fa-plus"></i> Tạo lớp</button></div></div>';
  if (!S.classes.length) h += '<div class="card"><div class="empty">Chưa có lớp nào. Tạo lớp ở trên để nhận mã mời học sinh.</div></div>';
  S.classes.forEach(c => {
    const ids = c.studentIds || [];
    h += '<div class="card"><div class="row"><div style="min-width:0;flex:1"><h3>' + esc(c.name) + '</h3><div class="mut xs">' + ids.length + ' học sinh · tạo ' + dmy(c.createdAt || Date.now()) + '</div></div>' +
      '<button class="ib" data-rn="' + c.id + '" title="Đổi tên"><i class="fa-solid fa-pen"></i></button><button class="ib" data-del="' + c.id + '" title="Xoá lớp"><i class="fa-solid fa-trash"></i></button></div>' +
      '<div class="row" style="margin-top:12px"><span class="mut sm b">Mã lớp</span><span class="code">' + esc(c.id) + '</span><span class="sp"></span>' +
      '<button class="btn s ol" data-cp="' + c.id + '"><i class="fa-solid fa-link"></i> Copy link mời</button><button class="btn s ol" data-qr="' + c.id + '"><i class="fa-solid fa-qrcode"></i> Mã QR</button></div>' +
      '<div style="margin-top:12px">' + (ids.length ? ids.map(id => { const r = S.roster[id] || { id }; return '<div class="st">' + avatar(r) + '<div class="mid"><div class="nm">' + esc(nameOf(r)) + '</div><div class="em">' + esc(r.email || '') + (r.lastStudy ? ' · học ' + dmy(r.lastStudy) : '') + '</div></div><button class="ib" data-rm="' + c.id + '|' + id + '" title="Xoá khỏi lớp"><i class="fa-solid fa-user-minus"></i></button></div>'; }).join('')
        : '<div class="empty">Chưa có học sinh. Gửi link mời hoặc mã QR cho các em: đăng nhập Gmail, bấm <b>Vào lớp</b> là xong.</div>') + '</div></div>';
  });
  $('#pane').innerHTML = h;
  const P = $('#pane');
  $('#mk').onclick = async () => {
    const n = $('#nc').value.trim(); if (!n) return toast('Đặt tên lớp trước nhé');
    const b = $('#mk'); b.disabled = true;
    try { const r = await api('tCreateClass', { name: n }); S.cls = r.id; await loadTeacher(); renderTeacher(); toast('Đã tạo lớp ' + esc(n)); } catch (e) { b.disabled = false; toast(esc(e.message), 4000); }
  };
  P.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => copy(joinLink(b.dataset.cp), 'link mời'));
  P.querySelectorAll('[data-qr]').forEach(b => b.onclick = () => showQR(b.dataset.qr));
  P.querySelectorAll('[data-rn]').forEach(b => b.onclick = async () => {
    const c = S.classes.find(x => x.id === b.dataset.rn); const n = prompt('Tên lớp mới:', c.name); if (!n || !n.trim()) return;
    try { await api('tRenameClass', { cid: c.id, name: n.trim() }); c.name = n.trim(); paneClasses(); toast('Đã đổi tên'); } catch (e) { toast(esc(e.message)); }
  });
  P.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    const c = S.classes.find(x => x.id === b.dataset.del);
    if (!confirm('Xoá lớp "' + c.name + '"? ' + (c.studentIds || []).length + ' học sinh sẽ rời lớp và mất quyền của lớp. Bài đã giao vẫn giữ trong lịch sử.')) return;
    try { await api('tDeleteClass', { cid: c.id }); await loadTeacher(); renderTeacher(); toast('Đã xoá lớp'); } catch (e) { toast(esc(e.message)); }
  });
  P.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => {
    const [cid, sid] = b.dataset.rm.split('|'), r = S.roster[sid] || {};
    if (!confirm('Xoá ' + nameOf(r) + ' khỏi lớp? Chỗ trống sẽ dành cho em khác.')) return;
    try { await api('tRemove', { cid, sid }); const c = S.classes.find(x => x.id === cid); c.studentIds = (c.studentIds || []).filter(x => x !== sid); paneClasses(); toast('Đã xoá khỏi lớp'); } catch (e) { toast(esc(e.message)); }
  });
}
function showQR(code) {
  const c = S.classes.find(x => x.id === code), link = joinLink(code);
  const ov = modal('<h2>' + esc(c ? c.name : '') + '</h2><p class="mut sm" style="margin:4px 0 0">Học sinh quét mã bằng camera điện thoại để vào lớp.</p><div class="qr" id="qrb"></div><div style="text-align:center"><span class="code">' + esc(code) + '</span><p class="xs mut" style="word-break:break-all">' + esc(link) + '</p><button class="btn s ol" id="qcp"><i class="fa-solid fa-link"></i> Copy link</button></div>');
  try { new QRCode(ov.querySelector('#qrb'), { text: link, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M }); } catch (e) { ov.querySelector('#qrb').innerHTML = '<p class="mut">Không tạo được QR, dùng link bên dưới.</p>'; }
  ov.querySelector('#qcp').onclick = () => copy(link, 'link mời');
}

/* ============ GIAO BÀI ============ */
let READ = null, LIS = null, COURSES = null;
async function loadLib() {
  const j = u => fetch(u, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!READ) READ = (await j('luyen-doc/index.json')) || [];
  if (!LIS) LIS = (await j('listening/nv/manifest.json')) || { listening: {} };
  if (!COURSES) COURSES = (await j('teacher/courses.json')) || [];
}
const F = { kind: 'reading', sel: {} };
function paneAssign() {
  if (!S.classes.length) { $('#pane').innerHTML = '<div class="card center"><h3>Chưa có lớp</h3><p class="mut">Tạo lớp và mời học sinh trước, rồi quay lại giao bài.</p><button class="btn li" id="g1">Tạo lớp</button></div>'; $('#g1').onclick = () => { S.tab = 'classes'; renderTeacher(); }; return; }
  if (!tOk()) { $('#pane').innerHTML = planCard(); return; }
  const astra = plan().tier === 'astra';
  const kinds = [['reading', 'Reading'], ['listening', 'Listening'], ['writing', 'Writing'], ['speaking', 'Speaking'], ['vocab', 'Nghe – Gõ'], ['course', 'Buổi học khoá'], ['link', 'Link khác']];
  const c = S.classes.find(x => x.id === S.cls) || S.classes[0];
  const dl = new Date(Date.now() + 3 * DAY); const dls = dl.getFullYear() + '-' + String(dl.getMonth() + 1).padStart(2, '0') + '-' + String(dl.getDate()).padStart(2, '0');
  let h = '<div class="card"><h2>Giao bài</h2>';
  h += '<label class="lb">1. Giao cho</label><select class="inp" id="acls">' + S.classes.map(x => '<option value="' + x.id + '"' + (x.id === c.id ? ' selected' : '') + '>' + esc(x.name) + ' (' + (x.studentIds || []).length + ' học sinh)</option>').join('') + '</select>' +
    '<div class="chks" id="astu" style="margin-top:8px"></div>';
  h += '<label class="lb">2. Loại bài</label><div class="seg" id="akind">' + kinds.map(k => '<button data-k="' + k[0] + '" class="' + (F.kind === k[0] ? 'on' : '') + (k[0] === 'course' && !astra ? ' lock' : '') + '"><i class="fa-solid ' + ({ reading: 'fa-book-open', listening: 'fa-headphones', writing: 'fa-pen-nib', speaking: 'fa-microphone', vocab: 'fa-keyboard', course: 'fa-graduation-cap', link: 'fa-link' })[k[0]] + '"></i>' + k[1] + (k[0] === 'course' && !astra ? ' <i class="fa-solid fa-lock" style="font-size:11px"></i>' : '') + '</button>').join('') + '</div>';
  h += '<div id="afields"><p class="mut sm"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải thư viện bài…</p></div>';
  h += '<label class="lb">Hạn nộp</label><input type="date" class="inp" id="adl" value="' + dls + '" style="max-width:220px">';
  h += '<p class="mut xs" style="margin:10px 0 0"><i class="fa-solid fa-bell"></i> Học sinh đã bật thông báo sẽ nhận "ting ting" ngay khi bài được giao.</p>';
  h += '<button class="btn li w" id="asend" style="margin-top:14px;padding:13px"><i class="fa-solid fa-paper-plane"></i> Giao bài</button></div>';
  $('#pane').innerHTML = h;
  const drawStu = () => {
    const cc = S.classes.find(x => x.id === $('#acls').value); S.cls = cc.id;
    const ids = cc.studentIds || [];
    $('#astu').innerHTML = ids.length ? '<label class="chk"><input type="checkbox" id="aall" checked> Cả lớp</label>' + ids.map(id => '<label class="chk"><input type="checkbox" class="as" value="' + id + '" checked> ' + esc(nameOf(S.roster[id])) + '</label>').join('') : '<div class="empty" style="width:100%">Lớp chưa có học sinh.</div>';
    const all = $('#aall'); if (all) all.onchange = () => $('#astu').querySelectorAll('.as').forEach(x => x.checked = all.checked);
  };
  $('#acls').onchange = drawStu; drawStu();
  $('#akind').querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    if (b.dataset.k === 'course' && !astra) return toast('Giao buổi học khoá cần gói <b>Giáo viên Astra</b>', 3500);
    F.kind = b.dataset.k; $('#akind').querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); drawFields();
  });
  $('#asend').onclick = sendAssign;
  loadLib().then(drawFields);
}
function opt(v, t, sel) { return '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(t) + '</option>'; }
function drawFields() {
  const k = F.kind, el = $('#afields'); if (!el) return;
  let h = '';
  if (k === 'reading') {
    const tests = {}; (READ || []).filter(x => x.avail !== false).forEach(x => { const id = x.id.replace(/p\d$/, ''); (tests[id] = tests[id] || { id, set: x.set, book: x.book, test: x.test, ps: [] }).ps.push(x); });
    const list = Object.values(tests).sort((a, b) => (a.set === b.set ? 0 : a.set === 'real' ? -1 : 1) || (+a.book - +b.book) || (a.test - b.test));
    F.rTests = tests;
    h += '<label class="lb">Đề Reading</label><select class="inp" id="rt">' + list.map(t => opt(t.id, (t.set === 'cam' ? 'Orange inspired ' : 'VOL ') + t.book + ' · Test ' + t.test + ' — ' + (t.ps[0] ? t.ps[0].title : ''))).join('') + '</select>' +
      '<label class="lb">Phạm vi</label><select class="inp" id="rs"></select>';
  } else if (k === 'listening') {
    const nv = ((LIS.listening || {}).nv) || {};
    h += '<label class="lb">Đề Listening (Night Listening)</label><select class="inp" id="lt">' + Object.keys(nv).sort((a, b) => a - b).map(b => Object.keys(nv[b]).sort((x, y) => x - y).map(t => opt(nv[b][t].path, 'Night Listening ' + b + ' · ' + (nv[b][t].title || 'Test ' + t))).join('')).join('') + '</select>' +
      '<label class="lb">Phạm vi</label><select class="inp" id="ls">' + opt('all', 'Cả đề (4 Section)') + [1, 2, 3, 4].map(i => opt(String(i), 'Section ' + i)).join('') + '</select>';
  } else if (k === 'writing') {
    h += '<label class="lb">Tên bài</label><input class="inp" id="wt" placeholder="VD: Task 2 · Opinion · Remote work">' +
      '<label class="lb">Đề bài</label><textarea class="inp" id="wp" placeholder="Dán đề Writing Task 1 hoặc Task 2 vào đây"></textarea><p class="mut xs" style="margin:6px 0 0">Học sinh viết bài trên web, AI chấm band ngay khi nộp; bạn xem bài và thêm nhận xét ở tab Tiến độ.</p>';
  } else if (k === 'speaking') {
    const Fc = window.SP_FORECAST;
    h += '<div class="seg" style="margin-top:12px" id="spm"><button data-m="fc" class="' + (F.spm !== 'own' ? 'on' : '') + '">Đề dự đoán' + (Fc ? ' · ' + esc(Fc.range || '') : '') + '</button><button data-m="own" class="' + (F.spm === 'own' ? 'on' : '') + '">Tự soạn câu hỏi</button></div>';
    if (F.spm === 'own') {
      h += '<label class="lb">Tên bộ câu hỏi</label><input class="inp" id="st2" placeholder="VD: Part 1 · Hometown"><label class="lb">Part</label><select class="inp" id="sp2">' + opt('1', 'Part 1') + opt('2-3', 'Part 2 + 3') + '</select>' +
        '<label class="lb">Câu hỏi (mỗi dòng 1 câu)</label><textarea class="inp" id="sq2" placeholder="Where is your hometown?&#10;What do you like most about it?"></textarea>';
    } else if (Fc) {
      h += '<label class="lb">Chủ đề</label><select class="inp" id="sfc"><optgroup label="Part 1">' + Fc.p1.map((x, i) => opt(Fc.id + '_p1_' + String(i + 1).padStart(2, '0'), 'Part 1 · ' + x.t)).join('') + '</optgroup><optgroup label="Part 2 + 3">' + Fc.p2.map((x, i) => opt(Fc.id + '_p23_' + String(i + 1).padStart(2, '0'), 'Part 2+3 · ' + x.t)).join('') + '</optgroup></select>';
    } else h += '<p class="mut">Chưa tải được đề dự đoán, chọn "Tự soạn câu hỏi".</p>';
  } else if (k === 'vocab') {
    h += '<label class="lb">Tên bài</label><input class="inp" id="vt" placeholder="VD: Từ vựng Unit 3 · Environment">' +
      '<label class="lb">Danh sách từ (mỗi dòng: từ | nghĩa | câu ví dụ)</label><textarea class="inp" id="vd" placeholder="sustainable | bền vững | We need sustainable energy.&#10;pollution | ô nhiễm"></textarea><p class="mut xs" style="margin:6px 0 0">Học sinh nghe máy đọc rồi gõ lại từng từ; câu ví dụ có thể bỏ trống.</p>';
  } else if (k === 'course') {
    h += '<label class="lb">Khoá học</label><select class="inp" id="cc">' + (COURSES || []).map((c, i) => opt(String(i), c.n + ' (' + c.s.length + ' buổi)')).join('') + '</select><label class="lb">Buổi</label><select class="inp" id="cs"></select>';
  } else {
    h += '<label class="lb">Tên bài</label><input class="inp" id="lkt" placeholder="VD: Xem video phát âm /θ/"><label class="lb">Đường link</label><input class="inp" id="lku" placeholder="https://…"><p class="mut xs" style="margin:6px 0 0">Học sinh mở link rồi tự bấm "Đã hoàn thành".</p>';
  }
  el.innerHTML = h;
  if (k === 'reading') { const fill = () => { const t = F.rTests[$('#rt').value]; $('#rs').innerHTML = opt('all', 'Cả bài (3 Passage)') + t.ps.map(p => opt(String(p.part), 'Passage ' + p.part + ' · ' + p.title)).join(''); }; $('#rt').onchange = fill; fill(); }
  if (k === 'course') { const fill = () => { const c = COURSES[+$('#cc').value]; $('#cs').innerHTML = c.s.map((s, i) => opt(String(i), s.t)).join(''); }; $('#cc').onchange = fill; fill(); }
  if (k === 'speaking') el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { F.spm = b.dataset.m; drawFields(); });
}
async function sendAssign() {
  if (DEMO) return toast('Đây là bản xem thử. Mua gói giáo viên để dùng thật nhé.', 3000);
  const ids = [...$('#astu').querySelectorAll('.as:checked')].map(x => x.value);
  if (!ids.length) return toast('Chọn ít nhất 1 học sinh');
  const dv = $('#adl').value, deadlineAt = dv ? new Date(dv + 'T23:59:59').getTime() : null, now = Date.now();
  const base = { teacherId: S.user.uid, teacherName: S.me.name || S.user.displayName || '', classId: S.cls, batchId: 'b' + now.toString(36) + Math.random().toString(36).slice(2, 6), createdAt: now, deadlineAt, emailNotify: true };
  const k = F.kind; let pay, linkFor = null;
  if (k === 'reading') {
    const t = F.rTests[$('#rt').value], sc = $('#rs').value;
    pay = { title: (t.set === 'cam' ? 'Orange inspired ' : 'VOL ') + t.book + ' - Test ' + t.test + ' - ' + (sc === 'all' ? 'Cả đề' : 'Passage ' + sc), kind: 'reading', completed: false, percent: 0, expiresAt: now + TTL };
    linkFor = id => 'luyen-doc/de/' + t.id + '.html?assignmentId=' + id + '&scope=' + sc;
  } else if (k === 'listening') {
    const sel = $('#lt'), p = sel.value, sc = $('#ls').value;
    pay = { title: sel.options[sel.selectedIndex].text + ' - ' + (sc === 'all' ? 'Cả đề' : 'Section ' + sc), kind: 'listening', completed: false, percent: 0, expiresAt: now + TTL };
    linkFor = id => p + '?assignmentId=' + id + '&scope=' + sc;
  } else if (k === 'writing') {
    const t = $('#wt').value.trim(), p = $('#wp').value.trim();
    if (!t || !p) return toast('Điền tên bài và đề bài');
    pay = { title: t, kind: 'writing', promptHtml: esc(p).replace(/\n/g, '<br>'), submissionHtml: null, submittedAt: null, gradedHtml: null, gradedAt: null, status: 'assigned', teacherSeenSubmission: false, studentSeenGraded: false, expiresAt: now + WTTL };
  } else if (k === 'speaking') {
    let pkgId, title;
    if (F.spm === 'own') {
      title = $('#st2').value.trim(); const part = $('#sp2').value, qs = $('#sq2').value.split('\n').map(x => x.trim()).filter(Boolean);
      if (!title || !qs.length) return toast('Điền tên bộ và ít nhất 1 câu hỏi');
      pkgId = '_t' + S.user.uid.slice(0, 8) + now.toString(36);   // "_" đầu: không hiện trong kho chung của trang Speaking
      await setDoc(doc(db, 'speakingPackages', pkgId), { title, part, ownerId: S.user.uid, questions: qs.map((q, i) => ({ id: 'q' + i, part: part === '1' ? '1' : (i === 0 ? '2' : '3'), text: q, tipHtml: '' })), createdAt: now });
    } else {
      const s = $('#sfc'); if (!s) return toast('Chọn chủ đề'); pkgId = s.value; title = s.options[s.selectedIndex].text;
    }
    pay = { title, kind: 'speaking', packageId: pkgId, packageTitle: title, status: 'assigned', expiresAt: now + TTL };
  } else if (k === 'vocab') {
    const t = $('#vt').value.trim(), list = $('#vd').value.split('\n').map(l => l.split(/[\t|]/).map(x => x.trim())).filter(p => p.length >= 2 && p[0]).map(p => ({ phrase: p[0], meaningVi: p[1], sentence: p[2] || p[0] }));
    if (!t || !list.length) return toast('Điền tên bài và danh sách từ (từ | nghĩa)');
    pay = { title: t, kind: 'vocab', vocabList: list, completedIndices: [], expiresAt: now + TTL };
  } else if (k === 'course') {
    const c = COURSES[+$('#cc').value], s = c.s[+$('#cs').value];
    pay = { title: c.n + ' · ' + s.t, kind: 'manual', link: s.p, completed: false, percent: 0, expiresAt: now + TTL };
  } else {
    const t = $('#lkt').value.trim(), u = $('#lku').value.trim();
    if (!t || !/^https?:\/\//.test(u)) return toast('Điền tên bài và link bắt đầu bằng https://');
    pay = { title: t, kind: 'manual', link: u, completed: false, percent: 0, expiresAt: now + TTL };
  }
  const b = $('#asend'); b.disabled = true; b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang giao…';
  try {
    await Promise.all(ids.map(sid => {
      const ref = doc(collection(db, 'assignments'));
      const d = Object.assign({ studentId: sid }, base, pay);
      if (linkFor) d.link = linkFor(ref.id);
      return setDoc(ref, d).then(() => S.asg.push(Object.assign({ id: ref.id }, d)));
    }));
    toast('Đã giao "' + esc(pay.title) + '" cho ' + ids.length + ' học sinh');
    S.tab = 'progress'; renderTeacher();
  } catch (e) { b.disabled = false; b.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Giao bài'; toast('Lỗi: ' + esc(e.message), 4000); }
}

/* ============ TIẾN ĐỘ ============ */
function paneProgress() {
  if (!S.classes.length) { $('#pane').innerHTML = '<div class="card center"><p class="mut">Chưa có lớp.</p></div>'; return; }
  const c = S.classes.find(x => x.id === S.cls) || S.classes[0]; S.cls = c.id;
  const ids = c.studentIds || [];
  const bs = batches().filter(b => b.items.some(a => a.classId === c.id || ids.indexOf(a.studentId) >= 0)).slice(0, 14);
  let h = '<div class="card"><div class="row"><h2 style="flex:1">Bảng tiến độ</h2><select class="inp" id="pcls" style="max-width:260px">' + S.classes.map(x => opt(x.id, x.name, x.id === c.id)).join('') + '</select><button class="ib" id="prf" title="Tải lại"><i class="fa-solid fa-rotate"></i></button></div>' +
    '<div class="legend"><span><i class="c-ok"></i>Đã xong</span><span><i class="c-mid"></i>Đang làm</span><span><i class="c-bad"></i>Quá hạn</span><span><i class="c-no"></i>Chưa làm</span></div>';
  if (!ids.length || !bs.length) h += '<div class="empty" style="margin-top:12px">' + (!ids.length ? 'Lớp chưa có học sinh.' : 'Chưa giao bài nào cho lớp này.') + '</div>';
  else {
    h += '<div class="tblw"><table class="pg"><thead><tr><th class="sn">Học sinh</th>' + bs.map(b => {
      const mine = b.items.filter(a => ids.indexOf(a.studentId) >= 0), d = mine.filter(doneOf).length;
      return '<th class="hd"><div class="row" style="gap:6px;flex-wrap:nowrap"><span class="kic k-' + b.kind + '"><i class="fa-solid ' + KIND[b.kind].i + '"></i></span><span class="xs mut">' + dmy(b.createdAt).slice(0, -5) + '</span></div><div style="margin-top:4px;font-size:12px;line-height:1.3">' + esc(b.title.length > 46 ? b.title.slice(0, 44) + '…' : b.title) + '</div>' +
        '<div class="row" style="gap:6px;margin-top:6px"><span class="tag ' + (d === mine.length ? 'ok' : 'grey') + '">' + d + '/' + mine.length + '</span>' + (d < mine.length ? '<button class="btn s ol" data-rem="' + b.id + '" style="padding:4px 9px;font-size:11.5px"><i class="fa-solid fa-bell"></i> Nhắc</button>' : '') + '</div></th>';
    }).join('') + '</tr></thead><tbody>' + ids.map(sid => {
      const r = S.roster[sid] || { id: sid };
      return '<tr><td class="sn">' + esc(nameOf(r)) + '</td>' + bs.map(b => {
        const a = b.items.find(x => x.studentId === sid); if (!a) return '<td><span class="xs mut">—</span></td>';
        const st = stateOf(a), sc = scoreOf(a);
        return '<td><button class="cell c-' + st + '" data-a="' + a.id + '">' + (sc ? esc(sc) : st === 'ok' ? '<i class="fa-solid fa-check"></i>' : st === 'bad' ? '<i class="fa-solid fa-clock"></i>' : st === 'mid' ? '…' : '<i class="fa-regular fa-circle"></i>') + (a.tNote ? ' <i class="fa-solid fa-comment" style="font-size:10px"></i>' : '') + '</button></td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody></table></div><p class="mut xs" style="margin:8px 0 0">Bấm vào từng ô để xem bài làm, điểm AI và thêm nhận xét cho học sinh.</p>';
  }
  h += '</div>';
  $('#pane').innerHTML = h;
  $('#pcls').onchange = () => { S.cls = $('#pcls').value; paneProgress(); };
  $('#prf').onclick = async () => { $('#prf').innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>'; await loadTeacher(); paneProgress(); };
  $('#pane').querySelectorAll('[data-a]').forEach(b => b.onclick = () => openResult(b.dataset.a));
  $('#pane').querySelectorAll('[data-rem]').forEach(b => b.onclick = () => remind(b.dataset.rem, ids, b));
}
async function remind(bid, ids, btn) {
  if (DEMO) return toast('Đây là bản xem thử. Mua gói giáo viên để dùng thật nhé.', 3000);
  const b = batches().find(x => x.id === bid), lk = 'lop-rem:' + bid;
  let last = 0; try { last = Number(localStorage.getItem(lk) || 0); } catch (e) {}
  if (Date.now() - last < 3 * 3600e3) return toast('Bài này vừa nhắc lúc ' + new Date(last).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + '. Nhắc lại sau 3 tiếng nhé.', 3500);
  const todo = b.items.filter(a => ids.indexOf(a.studentId) >= 0 && !doneOf(a)).map(a => a.studentId);
  if (!todo.length) return toast('Cả lớp đã làm xong');
  btn.disabled = true;
  try {
    await addDoc(collection(db, 'tReminds'), { tid: S.user.uid, tname: S.me.name || S.user.displayName || 'Giáo viên', studentIds: todo, title: b.title, link: '', createdAt: Date.now() });
    try { localStorage.setItem(lk, String(Date.now())); } catch (e) {}
    toast('Đã gửi nhắc cho ' + todo.length + ' em chưa làm (trong vài phút)', 3500); btn.innerHTML = '<i class="fa-solid fa-check"></i> Đã nhắc';
  } catch (e) { btn.disabled = false; toast('Lỗi: ' + esc(e.message)); }
}
function openResult(id) {
  const a = S.asg.find(x => x.id === id); if (!a) return;
  const r = S.roster[a.studentId] || { id: a.studentId }, st = stateOf(a);
  const stl = { ok: ['ok', 'Đã xong'], mid: ['gold', 'Đang làm'], bad: ['bad', 'Quá hạn'], no: ['grey', 'Chưa làm'] }[st];
  let body = '';
  if (a.kind === 'writing') {
    const ai = a.ai || {};
    if (ai.overall || ai.band) body += '<div class="row" style="margin-top:12px"><span class="tag ok" style="font-size:14px">AI chấm: Band ' + esc(ai.overall || ai.band) + '</span>' + ['tr', 'ta', 'cc', 'lr', 'gra'].filter(k => (ai.criteria || {})[k] != null).map(k => '<span class="tag grey">' + k.toUpperCase() + ' ' + esc(Number(ai.criteria[k].band != null ? ai.criteria[k].band : ai.criteria[k]).toFixed(1)) + '</span>').join('') + '</div>';
    body += '<label class="lb">Bài làm</label>' + (a.submissionHtml ? '<iframe class="sub" sandbox="" id="subf"></iframe>' : '<div class="empty">Học sinh chưa nộp bài.</div>');
  } else if (a.kind === 'speaking') {
    body += '<p style="margin:12px 0 0">' + (a.totalCount ? 'Đã làm <b>' + (a.doneCount || 0) + '/' + a.totalCount + '</b> câu. ' : '') + (a.scoreText ? 'Điểm AI: <b>' + esc(a.scoreText) + '</b>' : '') + '</p><p class="mut xs">Xem chi tiết từng câu (bản ghi âm, nhận xét AI) trong mục Speaking của học sinh.</p>';
  } else if (a.vocabList) {
    body += '<p style="margin:12px 0 0">Đã gõ đúng <b>' + (a.completedIndices || []).length + '/' + a.vocabList.length + '</b> từ.</p>';
  } else {
    body += '<p style="margin:12px 0 0">' + (a.completed ? 'Đã hoàn thành' + (a.percent != null && (a.kind === 'reading' || a.kind === 'listening') ? ': <b>' + Math.round(a.percent) + '%</b> câu đúng' : '') : 'Chưa hoàn thành') + (a.completedAt ? ' · ' + dmy(a.completedAt) : '') + '</p>' +
      (a.link ? '<a class="btn s ol" style="margin-top:8px" target="_blank" rel="noopener" href="' + esc(a.link.replace(/assignmentId=[^&]+&?/, '')) + '"><i class="fa-solid fa-up-right-from-square"></i> Mở đề</a>' : '');
  }
  const ov = modal('<div class="row">' + avatar(r, 42) + '<div style="flex:1;min-width:0"><h3>' + esc(nameOf(r)) + '</h3><div class="mut xs">' + esc(r.email || '') + '</div></div></div>' +
    '<div class="row" style="margin-top:14px"><span class="kic k-' + kindOf(a) + '"><i class="fa-solid ' + KIND[kindOf(a)].i + '"></i></span><b style="flex:1">' + esc(a.title) + '</b><span class="tag ' + stl[0] + '">' + stl[1] + '</span></div>' +
    '<div class="mut xs" style="margin-top:6px">Giao ' + dmy(a.createdAt) + (a.deadlineAt ? ' · hạn ' + dmy(a.deadlineAt) : '') + '</div>' + body +
    '<label class="lb">Nhận xét của bạn cho học sinh</label><textarea class="inp" id="tn" placeholder="VD: Bài viết tốt, chú ý thêm từ nối ở đoạn 2…">' + esc(a.tNote || '') + '</textarea>' +
    '<p class="mut xs" style="margin:6px 0 0">Học sinh thấy nhận xét trên trang chủ. Điểm AI giữ nguyên, nhận xét là phần bổ sung của bạn.</p><button class="btn li w" id="tns" style="margin-top:10px">Lưu nhận xét</button>', true);
  const f = ov.querySelector('#subf'); if (f) f.srcdoc = '<meta charset="utf-8"><style>body{font:15px/1.6 system-ui,sans-serif;margin:12px;color:#24242A}</style>' + a.submissionHtml;
  ov.querySelector('#tns').onclick = async () => {
    if (DEMO) return toast('Đây là bản xem thử. Mua gói giáo viên để dùng thật nhé.', 3000);
    const v = ov.querySelector('#tn').value.trim();
    try { await updateDoc(doc(db, 'assignments', a.id), { tNote: v, tNoteAt: Date.now(), tNoteSeen: false }); a.tNote = v; toast('Đã lưu nhận xét'); ov.remove(); paneProgress(); } catch (e) { toast('Lỗi: ' + esc(e.message)); }
  };
}

/* ============ TRÌNH ĐỌC SÁCH ============ */
function paneReader() {
  $('#pane').innerHTML = '<div class="card"><div class="row"><div style="flex:1;min-width:240px"><span class="tag gold"><i class="fa-solid fa-gift"></i> Có sẵn trong gói giáo viên</span><h2 style="margin-top:10px">Trình đọc sách</h2>' +
    '<p class="mut" style="margin:6px 0 0">Mở sách PDF ngay trên web để soạn bài và dạy trên lớp: bút AI giải thích, ghi chú, chụp hình trang sách, phát file nghe kèm sách.</p></div>' +
    '<a class="btn li" href="mindset0/docsach.html" target="_blank" rel="noopener" style="padding:13px 20px"><i class="fa-solid fa-book-open"></i> Mở Trình đọc sách</a></div>' +
    '<div class="grid g2" style="margin-top:16px">' + READER_FEATS.map(f => '<div class="stat"><div class="ic" style="background:' + f[2] + ';color:' + f[3] + '"><i class="fa-solid ' + f[0] + '"></i></div><b style="font-size:16px">' + f[1] + '</b><span style="font-weight:600">' + f[4] + '</span></div>').join('') + '</div>' +
    '<p class="mut sm" style="margin:14px 0 0">Xem hướng dẫn có hình ở <a href="giao-vien.html#reader">trang giới thiệu gói giáo viên</a>.</p></div>';
}
const READER_FEATS = [
  ['fa-file-pdf', 'Tải sách PDF lên', '#FEE2E2', '#DC2626', 'Kéo thả file PDF, mở ngay trên web. Sách nằm trên máy bạn, không bị đăng công khai.'],
  ['fa-wand-magic-sparkles', 'Bút AI', '#EDEEFD', '#4F46E5', 'Quét chọn một đoạn: AI dịch, giải thích ngữ pháp, từ vựng, gợi ý đáp án.'],
  ['fa-note-sticky', 'Ghi chú', '#FEF3C7', '#B45309', 'Ghi chú và tô sáng ngay trên trang sách, mở lại vẫn còn.'],
  ['fa-headphones', 'File nghe kèm sách', '#E0F2FE', '#0369A1', 'Mở file audio của sách ngay trong trình đọc, vừa nhìn trang vừa phát.'],
  ['fa-camera', 'Chụp hình trang sách', '#DCFCE7', '#15803D', 'Cắt một vùng trang thành hình để dán vào slide hoặc gửi học sinh.'],
  ['fa-chalkboard', 'Trình chiếu trên lớp', '#F3E8FF', '#7E22CE', 'Phóng to, chuyển trang mượt khi chiếu màn hình cho cả lớp.']
];

/* ============ ADMIN: CẤP GÓI ============ */
async function paneAdmin() {
  $('#pane').innerHTML = '<div class="card"><h2>Cấp gói giáo viên</h2><p class="mut sm" style="margin:4px 0 0">Dùng khi giáo viên chuyển khoản tay hoặc tặng gói. Ngày mới cộng nối tiếp ngày còn lại.</p>' +
    '<label class="lb">Gmail giáo viên</label><div class="row"><input class="inp" id="ge" placeholder="email@gmail.com" style="flex:1;min-width:200px"><button class="btn" id="gf">Tìm</button></div><div id="gu" style="margin-top:10px"></div></div>' +
    '<div class="card"><h3>Giáo viên đang có gói</h3><div id="gl" style="margin-top:8px"><p class="mut sm">Đang tải…</p></div></div>';
  $('#gf').onclick = async () => {
    const e = $('#ge').value.trim().toLowerCase(); if (!e) return;
    const sn = await getDocs(query(collection(db, 'users'), where('email', '==', e))).catch(() => null);
    if (!sn || sn.empty) { $('#gu').innerHTML = '<div class="empty">Không thấy tài khoản ' + esc(e) + '. Giáo viên cần đăng nhập web 1 lần trước.</div>'; return; }
    const d = sn.docs[0], u = d.data();
    $('#gu').innerHTML = '<div class="st">' + avatar(u) + '<div class="mid"><div class="nm">' + esc(u.name || u.email) + '</div><div class="em">' + esc(u.email) + ' · ' + esc(u.role || 'user') + (u.tPlan ? ' · ' + esc(u.tPlan.tier) + ' ' + u.tPlan.seats + ' HS đến ' + dmy(u.tPlan.until) : '') + '</div></div></div>' +
      '<div class="row" style="margin-top:8px"><select class="inp" id="gt" style="flex:1">' + opt('pro', 'Giáo viên Pro') + opt('astra', 'Giáo viên Astra') + '</select><input class="inp" id="gs" type="number" min="1" value="15" style="width:100px" title="Số học sinh"><select class="inp" id="gm" style="width:120px">' + [1, 3, 6, 12].map(m => opt(String(m), m + ' tháng')).join('') + '</select></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn li" id="gg">Cấp gói</button>' + (u.role === 'teacher' ? '<button class="btn red" id="ge2">Huỷ gói</button>' : '') + '</div>';
    $('#gg').onclick = async () => { try { const r = await api('tGrant', { uid: d.id, tier: $('#gt').value, seats: +$('#gs').value, months: +$('#gm').value }); toast('Đã cấp đến ' + dmy(r.plan.until)); paneAdmin(); } catch (x) { toast(esc(x.message)); } };
    const e2 = $('#ge2'); if (e2) e2.onclick = async () => { if (!confirm('Huỷ gói giáo viên của ' + u.email + '? Học sinh của họ mất quyền ngay.')) return; try { await api('tEnd', { uid: d.id }); toast('Đã huỷ'); paneAdmin(); } catch (x) { toast(esc(x.message)); } };
  };
  const sn = await getDocs(query(collection(db, 'users'), where('role', '==', 'teacher'))).catch(() => null);
  const L = []; if (sn) sn.forEach(d => L.push(d.data()));
  $('#gl').innerHTML = L.length ? L.map(u => { const p = u.tPlan || {}, on = Number(p.until) > Date.now(); return '<div class="st">' + avatar(u) + '<div class="mid"><div class="nm">' + esc(u.name || u.email) + '</div><div class="em">' + esc(u.email) + ' · ' + (p.tier === 'astra' ? 'Astra' : 'Pro') + ' ' + (p.seats || 0) + ' HS</div></div><span class="tag ' + (on ? 'ok' : 'bad') + '">' + (on ? 'đến ' + dmy(p.until) : 'hết hạn') + '</span></div>'; }).join('') : '<div class="empty">Chưa có giáo viên nào.</div>';
}

/* ============ BẢN XEM THỬ ============ */
function startDemo() {
  const now = Date.now(), N = ['Minh Anh', 'Gia Huy', 'Bảo Ngọc', 'Đức Minh', 'Khánh Linh', 'Tuấn Kiệt', 'Hà My', 'Quốc Bảo', 'Thảo Vy', 'Nhật Nam', 'Phương Anh', 'Hoàng Long'];
  S.user = { uid: 'demo', displayName: 'Cô Lan', email: 'colan.ielts@gmail.com', photoURL: '' };
  S.me = { uid: 'demo', role: 'teacher', name: 'Cô Lan', tPlan: { tier: 'astra', seats: 30, until: now + 52 * DAY } };
  S.roster = {}; N.forEach((n, i) => { S.roster['s' + i] = { id: 's' + i, name: n, email: n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, '') + '@gmail.com', lastStudy: now - (i === 6 || i === 10 ? 7 : i % 3) * DAY }; });
  S.classes = [{ id: 'K7M2QX', name: 'IELTS 6.5 · Tối 2-4-6', studentIds: ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'], createdAt: now - 40 * DAY }, { id: 'P3TR8W', name: 'Giao tiếp · Cuối tuần', studentIds: ['s8', 's9', 's10', 's11'], createdAt: now - 20 * DAY }];
  S.cls = 'K7M2QX';
  const B = [
    { t: 'Orange inspired 15 - Test 2 - Passage 1', k: 'reading', d: 1, dl: 2 },
    { t: 'Task 2 · Opinion · Remote work', k: 'writing', d: 3, dl: 1 },
    { t: 'Part 2+3 · Describe a useful skill', k: 'speaking', d: 4, dl: -1 },
    { t: 'Night Listening 3 · Test 1 - Section 2', k: 'listening', d: 6, dl: -2 },
    { t: 'Từ vựng Unit 3 · Environment', k: 'vocab', d: 8, dl: -4 },
    { t: 'IELTS Speaking 6.0 · Buổi 05', k: 'manual', d: 10, dl: -6 }
  ];
  const pat = ['ok', 'ok', 'mid', 'ok', 'no', 'ok', 'bad'];
  S.asg = [];
  B.forEach((b, bi) => S.classes[0].studentIds.forEach((sid, si) => {
    const st = pat[(si + bi * 3) % pat.length], dl = now + b.dl * DAY, overdue = b.dl < 0;
    const s2 = overdue && st !== 'ok' ? 'bad' : (!overdue && st === 'bad' ? 'no' : st);
    const a = { id: 'a' + bi + '_' + si, studentId: sid, title: b.t, kind: b.k, batchId: 'b' + bi, classId: 'K7M2QX', createdAt: now - b.d * DAY, deadlineAt: dl, teacherId: 'demo' };
    if (b.k === 'writing') { a.status = s2 === 'ok' ? 'submitted' : 'assigned'; if (s2 === 'ok') { a.ai = { overall: [6, 6.5, 7, 5.5][si % 4], criteria: { ta: { band: 6.5 }, cc: { band: 6 }, lr: { band: 6.5 }, gra: { band: 6 } } }; a.submissionHtml = '<p>In recent years, more companies have allowed employees to work from home. I believe the advantages of this trend outweigh the disadvantages...</p>'; } }
    else if (b.k === 'speaking') { a.status = s2 === 'ok' ? 'completed' : 'assigned'; a.totalCount = 4; a.doneCount = s2 === 'ok' ? 4 : s2 === 'mid' ? 2 : 0; if (s2 === 'ok') a.scoreText = 'Band ' + [6, 6.5, 7][si % 3]; }
    else if (b.k === 'vocab') { a.vocabList = new Array(20).fill(0).map((_, i) => ({ phrase: 'w' + i })); a.completedIndices = s2 === 'ok' ? new Array(20).fill(0) : s2 === 'mid' ? new Array(9).fill(0) : []; }
    else { a.link = 'x'; a.completed = s2 === 'ok'; a.percent = s2 === 'ok' ? [92, 77, 85, 69, 100][si % 5] : s2 === 'mid' ? 40 : 0; }
    if (bi === 1 && si === 0) a.tNote = 'Ý tưởng tốt. Đoạn 2 cần thêm ví dụ cụ thể.';
    S.asg.push(a);
  }));
  S.loaded = true;
  const t = new URLSearchParams(location.search).get('tab'); if (t) S.tab = t;
  $('#who').innerHTML = '<span class="tag gold" style="margin-right:4px">Bản xem thử</span>' + avatar({ name: 'Cô Lan' }) + '<span class="nm">Cô Lan</span>';
  loadLib().catch(() => {});
  renderTeacher();
  const r = new URLSearchParams(location.search).get('open'); if (r) setTimeout(() => openResult(r), 300);
  if (new URLSearchParams(location.search).get('qr')) setTimeout(() => showQR('K7M2QX'), 300);
}
