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
  ov.innerHTML = '<div class="bx' + (wide ? ' wide' + (wide === 'xl' ? ' xl' : '') : '') + '"><button class="ib x" data-x aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>' + html + '</div>';
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) ov.remove(); });
  document.body.appendChild(ov); return ov;
}
const api = (action, extra) => DEMO ? Promise.reject(new Error('Đây là bản xem thử. Mua gói giáo viên để dùng thật nhé.')) : window.NightPlan.payApi(action, extra);
const avc = s => { let h = 0; s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 'c' + (h % 6 + 1); };
const avatar = (u, size) => u && u.photo ? '<img class="av" src="' + esc(u.photo) + '" alt="" referrerpolicy="no-referrer"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '>' : '<span class="av ' + avc(u && (u.name || u.email || u.id)) + '"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '>' + esc(((u && (u.name || u.email)) || '?').trim().charAt(0).toUpperCase()) + '</span>';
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
const DEMO = /[?&]demo=(1|hs)/.test(location.search);
if (DEMO) setTimeout(/[?&]demo=hs/.test(location.search) ? startDemoStudent : startDemo, 0);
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
/* ---- Học sinh trong lớp: bảng của em (bài cần làm, tiến độ, điểm, nhận xét của giáo viên) ---- */
const LIM = { pro: { sp: 15, wr: 4 }, astra: { sp: 20, wr: 7 } };
const tierName = t => t === 'astra' ? 'Astra' : 'Pro';
const openOf = a => a.kind === 'docs' ? 'docs-task.html?id=' + a.id : a.kind === 'writing' ? 'writing.html?id=' + a.id
  : a.kind === 'speaking' ? 'speaking.html?packageId=' + encodeURIComponent(a.packageId || '') + '&assignmentId=' + a.id
  : (a.kind === 'reading' || a.kind === 'listening') && a.link ? a.link : courseOf(a) ? a.link : a.link ? 'assigned.html?id=' + a.id : 'game.html?id=' + a.id;
function stepOf(a) {   // em đã làm tới đâu
  if (a.kind === 'writing') return a.status === 'graded' ? 'Giáo viên đã chấm' : a.status === 'submitted' ? 'Đã nộp' : '';
  if (a.kind === 'speaking') return a.totalCount ? (a.doneCount || 0) + '/' + a.totalCount + ' câu' : '';
  if (a.vocabList) { const d = (a.completedIndices || []).length; return d ? d + '/' + a.vocabList.length + ' từ' : ''; }
  if (a.lp && a.lp.stats && a.lp.stats.total) return a.lp.stats.pct + '% bài học';
  if ((a.kind === 'reading' || a.kind === 'listening') && a.percent) return Math.round(a.percent) + '%';
  return '';
}
function dueTag(a) {
  if (!a.deadlineAt) return '<span class="due">Không hạn</span>';
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const days = Math.floor((a.deadlineAt - d0.getTime()) / DAY);
  if (Date.now() > a.deadlineAt) return '<span class="due bad">Quá hạn ' + dmy(a.deadlineAt).slice(0, -5) + '</span>';
  return '<span class="due' + (days <= 1 ? ' soon' : '') + '">' + (days <= 0 ? 'Hạn hôm nay' : days === 1 ? 'Hạn ngày mai' : 'Hạn ' + dmy(a.deadlineAt).slice(0, -5)) + '</span>';
}
async function renderStudent() {
  const v = S.me.viaT, on = v && Number(v.until) > Date.now();
  $('#shell').classList.add('noside');
  if (!on) return renderNoClass();
  $('#app').innerHTML = '<div class="card center"><i class="fa-solid fa-spinner fa-spin"></i> Đang mở lớp của bạn…</div>';
  if (!S.sasg) {
    let rows = [];
    try { const sn = await getDocs(query(collection(db, 'assignments'), where('studentId', '==', S.user.uid))); sn.forEach(d => rows.push(Object.assign({ id: d.id }, d.data()))); } catch (e) {}
    const now = Date.now();
    rows = rows.filter(a => a.teacherId === v.tid && !(a.expiresAt && now > a.expiresAt));
    await loadCourseProg(rows);
    rows.forEach(a => {   // học xong buổi khoá trên trang bài học -> đánh dấu xong bài được giao
      if (a.lp && a.lp.completedAt && !a.completed) { a.completed = true; a.completedAt = a.lp.completedAt; a.percent = a.lp.stats && a.lp.stats.pct || 100; updateDoc(doc(db, 'assignments', a.id), { completed: true, completedAt: a.completedAt, percent: a.percent }).catch(() => {}); }
    });
    S.sasg = rows;
  }
  drawStudent();
}
function drawStudent() {
  const v = S.me.viaT, L = S.sasg || [], now = Date.now(), lim = LIM[v.tier === 'astra' ? 'astra' : 'pro'];
  const todo = L.filter(a => !doneOf(a)).sort((x, y) => (x.deadlineAt || 9e15) - (y.deadlineAt || 9e15));
  const done = L.filter(doneOf).sort((x, y) => (y.completedAt || y.submittedAt || y.createdAt || 0) - (x.completedAt || x.submittedAt || x.createdAt || 0));
  const late = todo.filter(a => a.deadlineAt && now > a.deadlineAt).length, pct = L.length ? Math.round(done.length / L.length * 100) : 0;
  const soon = todo.filter(a => a.deadlineAt && a.deadlineAt >= now && a.deadlineAt < now + 2 * DAY).length;
  const nm = (S.me.name || (S.user && S.user.displayName) || 'bạn').trim();
  const line = !L.length ? 'Giáo viên chưa giao bài nào. Có bài mới, bạn sẽ thấy ngay ở đây.' : !todo.length ? 'Bạn đã làm xong hết bài. Giỏi lắm!'
    : 'Bạn còn <b>' + todo.length + ' bài</b> cần làm' + (late ? ', <b style="color:var(--bad)">' + late + ' bài quá hạn</b>' : soon ? ', <b>' + soon + ' bài</b> sắp đến hạn' : '') + '.';
  let h = '<div class="hello rise"><div><h1>Chào ' + esc(nm) + ',</h1><p>' + line + '</p></div><span class="sp"></span><span class="pill lil"><i class="fa-solid fa-chalkboard-user"></i>Học sinh của ' + esc(v.tname || 'giáo viên') + ' (' + tierName(v.tier) + ')</span></div>';
  h += '<div id="pane"><div class="home"><div class="hm-main">';
  h += '<div class="cards-row st-cards"><div class="pc sum"><div class="lb2" style="margin:0 0 6px">' + esc(v.cname || 'Lớp học') + '</div><div class="big" style="font-size:22px"><b>' + esc(v.tname || 'Giáo viên') + '</b></div><div class="lb2">Giáo viên của bạn</div>' +
    '<div class="lb2" style="margin-top:18px">Lớp mở đến hết <b style="color:var(--ink)">' + dmy(v.until - 1) + '</b></div></div>' +
    '<div class="pc cl t2"><i class="fa-solid fa-chart-simple ic"></i><div class="nm">Tiến độ của bạn</div><div class="dn" style="--p:' + pct + '" data-p="' + pct + '"></div><span class="hs">' + done.length + '/' + L.length + ' bài xong</span></div>' +
    '<div class="pc cl t4"><i class="fa-solid fa-robot ic"></i><div class="nm">AI chấm mỗi ngày</div><div class="qt"><div><b>' + lim.sp + '</b><small>lượt Speaking</small></div><div><b>' + lim.wr + '</b><small>bài Writing</small></div></div><span class="hs">' + (v.tier === 'astra' ? 'Gói Astra · học cả 5 khoá' : 'Gói Pro') + '</span></div></div>';
  const item = (a, isDone) => {
    const k = kindOf(a), c = courseOf(a), step = stepOf(a), sc = isDone ? scoreOf(a) : '';
    return '<div class="it td' + (isDone ? ' dn2' : '') + '"><span class="thumb ' + KC[k] + '"><i class="fa-solid ' + (c ? 'fa-graduation-cap' : KIND[k].i) + '"></i></span><div class="mid"><div class="t1">' + esc(a.title) + '</div><div class="t2">' +
      (isDone ? 'Xong ' + (a.completedAt || a.submittedAt ? dmy(a.completedAt || a.submittedAt).slice(0, -5) : '') : dueTag(a)) + (step ? ' · ' + esc(step) : '') + '</div>' +
      (a.tNote ? '<div class="tnote' + (a.tNoteSeen ? '' : ' new') + '"><i class="fa-solid fa-comment"></i> <b>Nhận xét của giáo viên' + (a.tNoteSeen ? '' : ' · mới') + ':</b> ' + esc(a.tNote).replace(/\n/g, '<br>') + '</div>' : '') + '</div>' +
      '<div class="act">' + (isDone ? (sc && sc !== 'Xong' ? '<span class="score">' + esc(sc) + '</span>' : '') + '<a class="btn s gh" href="' + esc(openOf(a)) + '">Xem lại</a>'
        : '<a class="btn s li go" href="' + esc(openOf(a)) + '">' + (step ? 'Làm tiếp' : 'Làm bài') + ' <i class="fa-solid fa-arrow-right"></i></a>') + '</div></div>';
  };
  h += '<div class="sh"><h2>Cần làm</h2><span class="cnt">' + todo.length + '</span></div><div class="panel">' + (todo.length ? todo.map(a => item(a, false)).join('') : '<div class="empty">Không còn bài nào cần làm.</div>') + '</div>';
  h += '<div class="sh" style="margin-top:22px"><h2>Đã xong</h2><span class="cnt">' + done.length + '</span></div><div class="panel">' + (done.length ? done.slice(0, 30).map(a => item(a, true)).join('') : '<div class="empty">Bài làm xong sẽ hiện ở đây kèm điểm và nhận xét.</div>') + '</div>';
  h += '</div><aside class="hm-right"><div><div class="sh"><h2>Lịch hạn nộp</h2></div>' + calendar(todo.map(a => ({ deadlineAt: a.deadlineAt, kind: kindOf(a) }))) + '</div>';
  const up = todo.filter(a => a.deadlineAt).slice(0, 4);
  h += '<div class="sh" style="margin-top:26px"><h2>Sắp đến hạn</h2></div><div class="tl">' + (up.length ? up.map(a => '<div class="r"><span>' + dmy(a.deadlineAt).slice(0, -5) + '</span><a class="ev ' + KC[kindOf(a)] + '" href="' + esc(openOf(a)) + '" style="text-decoration:none;color:inherit"><span class="k"><i class="fa-solid ' + (courseOf(a) ? 'fa-graduation-cap' : KIND[kindOf(a)].i) + '"></i></span><div class="mid"><b>' + esc(a.title) + '</b><small>' + (now > a.deadlineAt ? 'Quá hạn' : 'Bấm để làm') + '</small></div></a></div>').join('') : '<div class="empty">Không có hạn nộp nào.</div>') + '</div>';
  h += '<div class="card" style="margin-top:26px;padding:16px"><h3 style="font-size:15px">Chuyển sang lớp khác</h3><div class="row" style="margin-top:8px"><input class="inp" id="cd" maxlength="6" placeholder="Mã lớp" style="flex:1;min-width:110px;text-transform:uppercase;letter-spacing:.12em;font-weight:800"><button class="btn s li" id="go">Vào</button></div><button class="btn s gh" id="lv" style="margin-top:10px;width:100%">Rời lớp</button></div>';
  h += '</aside></div></div>';
  $('#app').innerHTML = h;
  motion();
  // nhận xét đã hiện cho em xem -> đánh dấu đã đọc
  L.filter(a => a.tNote && !a.tNoteSeen).forEach(a => { a.tNoteSeen = true; if (!DEMO) updateDoc(doc(db, 'assignments', a.id), { tNoteSeen: true }).catch(() => {}); });
  $('#app').querySelectorAll('[data-cm]').forEach(b => b.onclick = () => { S.calM = (S.calM || 0) + +b.dataset.cm; drawStudent(); });
  $('#go').onclick = () => { const c = $('#cd').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 6) return toast('Mã lớp có 6 ký tự'); history.replaceState(null, '', 'lop.html?join=' + c); renderJoin(c); };
  $('#lv').onclick = async () => {
    if (DEMO) return toast('Đây là bản xem thử.');
    if (!confirm('Rời lớp ' + (v.cname || '') + '? Bạn sẽ không nhận bài và không dùng quyền của lớp nữa.')) return;
    try { await api('tLeave'); try { localStorage.removeItem('nightPlanMe'); } catch (e) {} S.me.viaT = null; renderStudent(); toast('Đã rời lớp'); } catch (e) { toast(esc(e.message)); }
  };
}
function renderNoClass() {
  let h = '<div class="card"><h3>Vào lớp bằng mã</h3><p class="mut sm" style="margin:4px 0 10px">Nhập mã lớp 6 ký tự giáo viên gửi cho bạn.</p>' +
    '<div class="row"><input class="inp" id="cd" maxlength="6" placeholder="VD: K7M2QX" style="flex:1;min-width:160px;text-transform:uppercase;letter-spacing:.12em;font-weight:800"><button class="btn li" id="go">Tiếp tục</button></div></div>';
  h += '<div class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><span class="tag"><i class="fa-solid fa-person-chalkboard"></i> Dành cho giáo viên</span><h3 style="margin-top:8px">Bạn là giáo viên tiếng Anh?</h3><p class="mut sm" style="margin:4px 0 0">Mở lớp trên Night IELTS: giao bài cả 4 kỹ năng, AI chấm Speaking và Writing cho học sinh, bảng tiến độ từng em, kèm Trình đọc sách có bút AI.</p></div><a class="btn" href="giao-vien.html">Xem gói giáo viên</a></div>';
  $('#app').innerHTML = h;
  $('#go').onclick = () => { const c = $('#cd').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 6) return toast('Mã lớp có 6 ký tự'); history.replaceState(null, '', 'lop.html?join=' + c); renderJoin(c); };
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
  await loadCourseProg(S.asg);
  S.loaded = true;
}
/* bài giao là buổi học khoá: đọc tiến độ bài học của học sinh (lessonProgress) — đã làm bao nhiêu, đang ở phần nào */
async function loadCourseProg(list) {
  const need = {};
  list.forEach(a => { const c = courseOf(a); if (c && a.studentId) (need[a.studentId + '|' + c.k] = need[a.studentId + '|' + c.k] || []).push(a); });
  await Promise.all(Object.keys(need).map(key => {
    const [sid, k] = key.split('|');
    return getDocs(query(collection(db, 'lessonProgress'), where('studentId', '==', sid), where('courseKey', '==', k))).then(sn => {
      const byN = {}; sn.forEach(d => { const x = d.data(); byN[x.n || lessonN(x.lessonId)] = x; });
      need[key].forEach(a => { a.lp = byN[courseOf(a).n] || null; });
    }).catch(() => {});
  }));
}
const batches = () => {
  const m = {};
  S.asg.forEach(a => { const k = a.batchId || a.id; (m[k] = m[k] || { id: k, title: a.title, kind: kindOf(a), createdAt: a.createdAt || 0, deadlineAt: a.deadlineAt || 0, classId: a.classId || '', items: [] }).items.push(a); });
  return Object.values(m).sort((a, b) => b.createdAt - a.createdAt);
};
function doneOf(a) {
  if (a.kind === 'writing') return a.status === 'submitted' || a.status === 'graded';
  if (a.kind === 'speaking') return a.status === 'completed';
  if (a.lp && a.lp.completedAt) return true;
  if (a.link) return a.completed === true;
  const t = (a.vocabList || []).length; return t > 0 && (a.completedIndices || []).length >= t;
}
function stateOf(a) {
  if (!a) return 'none';
  if (doneOf(a)) return 'ok';
  const started = (a.percent > 0) || (a.doneCount > 0) || ((a.completedIndices || []).length > 0) || !!(a.lp && a.lp.stats && a.lp.stats.done > 0);
  if (a.deadlineAt && Date.now() > a.deadlineAt) return 'bad';
  return started ? 'mid' : 'no';
}
function scoreOf(a) {
  if (!a) return '';
  if (a.kind === 'writing') { const o = a.ai && (a.ai.overall || a.ai.band); return o ? 'Band ' + o : (doneOf(a) ? 'Đã nộp' : ''); }
  if (a.kind === 'speaking') return a.scoreText || (a.totalCount && a.doneCount ? a.doneCount + '/' + a.totalCount : (doneOf(a) ? 'Xong' : ''));
  if (a.vocabList) { const t = a.vocabList.length, d = (a.completedIndices || []).length; return d ? d + '/' + t : ''; }
  if (a.lp && a.lp.stats && a.lp.stats.total) return (a.lp.stats.pct || 0) + '%';
  if (a.percent != null && (a.kind === 'reading' || a.kind === 'listening') && (a.completed || a.percent)) return Math.round(a.percent) + '%';
  return a.completed ? 'Xong' : '';
}

/* ============ GIÁO VIÊN: GIAO DIỆN (sidebar icon + bảng điều khiển pastel) ============ */
const TABS = [['home', 'fa-house', 'Tổng quan'], ['classes', 'fa-users', 'Lớp học'], ['assign', 'fa-paper-plane', 'Giao bài'], ['progress', 'fa-chart-simple', 'Tiến độ'], ['fee', 'fa-coins', 'Học phí'], ['reader', 'fa-book-open', 'Trình đọc sách']];
const TONES = ['t1', 't2', 't3', 't4', 't5'];
const toneOf = cid => TONES[Math.max(0, S.classes.findIndex(c => c.id === cid)) % TONES.length];
function go(tab) { S.tab = tab; try { sessionStorage.setItem('lop-tab', tab); } catch (e) {} renderTeacher(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
function renderTeacher() {
  const tabs = TABS.concat(isAdmin() ? [['admin', 'fa-crown', 'Cấp gói']] : []);
  if (!tabs.find(t => t[0] === S.tab)) S.tab = 'home';
  $('#shell').classList.remove('noside');
  $('#snav').innerHTML = tabs.map(t => '<button data-t="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '" aria-label="' + t[2] + '"><i class="fa-solid ' + t[1] + '"></i><span class="tip">' + t[2] + '</span></button>').join('');
  $('#snav').querySelectorAll('[data-t]').forEach(b => b.onclick = () => go(b.dataset.t));
  const u = S.user || {};
  $('#sme').innerHTML = avatar({ name: S.me.name || u.displayName, email: u.email, photo: u.photoURL });
  $('#app').innerHTML = (S.tab === 'home' ? hello() : '') + '<div id="pane"></div>';
  ({ home: paneHome, classes: paneClasses, assign: paneAssign, progress: paneProgress, fee: paneFee, reader: paneReader, admin: paneAdmin })[S.tab]();
  const sb = $('#seatPill'); if (sb) sb.onclick = () => go('classes');
  motion();
}
/* lời chào: 1 câu có số liệu thật, không nói chung chung */
function hello() {
  const now = Date.now(), all = S.asg.filter(a => a.createdAt > now - TTL);
  const today0 = new Date(); today0.setHours(0, 0, 0, 0);
  const dueSoon = new Set(all.filter(a => a.deadlineAt && a.deadlineAt >= now && a.deadlineAt < today0.getTime() + 3 * DAY && !doneOf(a)).map(a => a.batchId || a.id)).size;
  const lateKids = new Set(all.filter(a => stateOf(a) === 'bad').map(a => a.studentId)).size;
  const nm = (S.me.name || (S.user && S.user.displayName) || 'thầy cô').trim();
  let line;
  if (!S.classes.length) line = 'Tạo lớp đầu tiên, gửi mã cho học sinh là bắt đầu được.';
  else if (lateKids || dueSoon) line = (dueSoon ? '<b>' + dueSoon + ' bài</b> sắp đến hạn' : '') + (dueSoon && lateKids ? ', ' : '') + (lateKids ? '<b>' + lateKids + ' em</b> đang trễ bài' : '') + '.';
  else line = 'Chưa em nào trễ hạn. Lớp đang chạy tốt.';
  const p = plan(), seats = Number(p.seats) || 0;
  return '<div class="hello rise"><div><h1>Chào ' + esc(nm) + ',</h1><p>' + line + '</p></div><span class="sp"></span>' +
    '<button class="pill" id="seatPill" title="Chỗ học sinh đã dùng"><i class="fa-solid fa-user-graduate"></i>' + used() + (seats && seats < 9999 ? '/' + seats : '') + '</button>' +
    '<span class="pill ' + (tOk() ? 'lil' : 'gold') + '">' + (isAdmin() ? 'Admin' : tOk() ? (p.tier === 'astra' ? 'Astra' : 'Pro') : 'Hết hạn') + '</span>' +
    '<a class="icb" href="giao-vien.html" title="Gói giáo viên"><i class="fa-solid fa-circle-info"></i></a></div>';
}
/* chuyển động: các khối hiện lần lượt; số đếm lên */
function motion() {
  const P = $('#pane'); if (!P) return;
  [...P.querySelectorAll('.pc, .panel, .cal, .tl .r, :scope > .card, :scope > .cls, :scope > .plan, .rise-me')].forEach((el, i) => { el.classList.add('rise'); el.style.animationDelay = Math.min(i, 10) * 50 + 'ms'; });
  P.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count, t0 = performance.now(), D = 900;
    const step = t => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
function planCard() {
  const p = plan(), on = tOk(), u = used(), seats = Number(p.seats) || 0, unl = seats >= 9999;
  const left = Math.ceil((Number(p.until) - Date.now()) / DAY);
  return '<div class="plan"><img class="pimg" src="khoahoc/img/ira/school_class_8861.webp" alt="" onerror="this.remove()">' +
    '<div class="row" style="margin-right:120px"><span class="tag gold"><i class="fa-solid fa-crown"></i> ' + (isAdmin() ? 'Admin' : p.tier === 'astra' ? 'Giáo viên Astra' : 'Giáo viên Pro') + '</span>' +
    (isAdmin() ? '' : '<span class="tag ' + (on ? 'grey' : 'bad') + '">' + (on ? 'còn ' + left + ' ngày' : 'hết hạn') + '</span>') + '<span class="sp"></span>' +
    (isAdmin() ? '' : '<a class="btn s gold" href="giao-vien.html#gia">' + (on ? 'Gia hạn / thêm chỗ' : 'Gia hạn') + '</a>') + '</div>' +
    '<div class="big" style="margin-top:16px"><span data-count="' + u + '" style="color:var(--ink);font-size:34px;font-weight:800">' + u + '</span>' + (unl ? '' : '<span> / ' + seats + '</span>') + '</div><div class="mut sm">học sinh trong lớp</div>' +
    (unl ? '' : '<div class="bar" style="margin-right:120px"><i style="width:' + Math.min(100, Math.round(u / Math.max(1, seats) * 100)) + '%"></i></div>') + '</div>';
}
const KC = { reading: 'k-reading', listening: 'k-listening', writing: 'k-writing', speaking: 'k-speaking', vocab: 'k-vocab', manual: 'k-manual' };
const tAgo = t => { const m = Math.round((Date.now() - t) / 6e4); if (m < 60) return Math.max(1, m) + ' phút trước'; const h = Math.round(m / 60); if (h < 24) return h + ' giờ trước'; return dmy(t).slice(0, -5) + ', ' + new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); };
function activityOf(a) {
  const k = kindOf(a), sc = scoreOf(a);
  if (k === 'writing') return a.ai && (a.ai.overall || a.ai.band) ? 'Writing · ' + sc : 'Nộp Writing';
  if (k === 'speaking') return 'Speaking' + (a.scoreText ? ' · ' + a.scoreText : '');
  if (k === 'vocab') return 'Gõ xong ' + (a.vocabList || []).length + ' từ';
  if (k === 'reading' || k === 'listening') return KIND[k].n + (a.percent ? ' · ' + Math.round(a.percent) + '%' : '');
  return 'Hoàn thành bài';
}
function paneHome() {
  const now = Date.now(), bs = batches().filter(b => b.createdAt > now - TTL);
  const all = bs.flatMap(b => b.items), done = all.filter(doneOf).length, pct = all.length ? Math.round(done / all.length * 100) : 0;
  const p = plan(), seats = Number(p.seats) || 0, unl = seats >= 9999;
  let h = '<div class="home"><div class="hm-main">';
  // ---- hàng thẻ lớp
  h += '<div class="sh"><h2>Lớp của bạn</h2><span class="cnt">' + S.classes.length + '</span><span class="sp"></span><button class="nav2" data-sc="-1" aria-label="Trước"><i class="fa-solid fa-chevron-left"></i></button><button class="nav2" data-sc="1" aria-label="Sau"><i class="fa-solid fa-chevron-right"></i></button></div>';
  h += '<div class="cards-row" id="crow"><div class="pc sum"><div class="big"><b data-count="' + used() + '">' + used() + '</b>' + (unl ? '' : '<span>/' + seats + '</span>') + '</div><div class="lb2">Học sinh trong lớp</div>' +
    '<div class="big" style="margin-top:18px;font-size:22px"><b data-count="' + pct + '">' + pct + '</b></div><div class="lb2">% bài đã xong (20 ngày)</div>' +
    '<span class="face"><img src="khoahoc/img/ira/school_class_8861.webp" alt="" onerror="this.parentNode.remove()"></span>' +
    '<div class="meter" style="margin-top:22px"><i style="width:' + (unl ? pct : Math.min(100, Math.round(used() / Math.max(1, seats) * 100))) + '%"></i></div></div>';
  S.classes.forEach((c, i) => {
    const ids = c.studentIds || [], it = all.filter(a => a.classId === c.id || ids.indexOf(a.studentId) >= 0), d = it.filter(doneOf).length, cp = it.length ? Math.round(d / it.length * 100) : 0;
    h += '<div class="pc cl ' + TONES[i % TONES.length] + '" data-cls="' + c.id + '"><i class="fa-solid fa-users ic"></i><span class="pcode">#' + esc(c.id) + '</span><div class="nm">' + esc(c.name) + '</div>' +
      '<div class="dn" style="--p:' + cp + '" data-p="' + cp + '"></div><span class="hs">' + ids.length + ' HS</span></div>';
  });
  h += '<div class="pc add" data-go="classes"><i class="fa-solid fa-plus"></i>Tạo lớp</div></div>';
  // ---- 2 danh sách
  const acts = all.filter(doneOf).map(a => ({ a, t: a.completedAt || a.submittedAt || a.gradedAt || a.updatedAt || a.createdAt })).sort((x, y) => y.t - x.t).slice(0, 12);
  h += '<div class="two"><section><div class="sh"><h2>Hoạt động</h2><span class="cnt">' + acts.length + '</span><span class="sp"></span><button class="icb" data-go="progress" title="Bảng tiến độ"><i class="fa-solid fa-sliders"></i></button></div>' +
    '<div class="panel"><label class="search"><i class="fa-solid fa-magnifying-glass"></i><input id="qa" placeholder="Tìm học sinh"></label><div class="list-scroll" id="la">' +
    (acts.length ? acts.map(({ a, t }) => { const r = S.roster[a.studentId] || { id: a.studentId }; return '<div class="it" data-q="' + esc(nameOf(r).toLowerCase()) + '">' + avatar(r) + '<div class="mid"><div class="t1">' + esc(nameOf(r)) + '</div><div class="t2">' + esc(a.title) + '</div></div><div class="when"><b>' + esc(tAgo(t)) + '</b>' + esc(activityOf(a)) + '</div><button class="chev" data-a="' + a.id + '" aria-label="Xem"><i class="fa-solid fa-chevron-right"></i></button></div>'; }).join('')
      : '<div class="empty">Khi học sinh làm xong bài, tên các em hiện ở đây.</div>') + '</div></div></section>';
  h += '<section><div class="sh"><h2>Bài đã giao</h2><span class="cnt">' + bs.length + '</span><span class="sp"></span><button class="icb" data-go="assign" title="Giao bài mới"><i class="fa-solid fa-plus"></i></button></div>' +
    '<div class="panel"><label class="search"><i class="fa-solid fa-magnifying-glass"></i><input id="qb" placeholder="Tìm bài"></label><div class="list-scroll" id="lb">' +
    (bs.length ? bs.map(b => {
      const dn = b.items.filter(doneOf), st = dn.slice(0, 3).map(a => avatar(S.roster[a.studentId] || { id: a.studentId })).join('') + (dn.length > 3 ? '<span class="av more">+' + (dn.length - 3) + '</span>' : '');
      return '<div class="it" data-q="' + esc(b.title.toLowerCase()) + '" data-b="' + b.id + '" style="cursor:pointer"><span class="thumb ' + KC[b.kind] + '"><i class="fa-solid ' + KIND[b.kind].i + '"></i></span><div class="mid"><div class="t1">' + esc(b.title) + '</div><div class="t2">' + esc(clsName(b.classId)) + '</div><div class="t2">' + (b.deadlineAt ? 'Hạn ' + dmy(b.deadlineAt).slice(0, -5) : 'Không hạn') + ' · <b style="color:var(--ink)">' + dn.length + '/' + b.items.length + '</b> xong</div></div><div class="stack">' + st + '</div></div>';
    }).join('') : '<div class="empty">Chưa giao bài nào. <a href="#" data-go="assign">Giao bài đầu tiên</a></div>') + '</div></div></section></div>';
  h += '</div>';
  // ---- cột phải: lịch hạn nộp + sắp đến hạn + cần nhắc
  h += '<aside class="hm-right"><div><div class="sh"><h2>Lịch hạn nộp</h2></div>' + calendar(bs) + '</div><div>';
  const up = bs.filter(b => b.deadlineAt && b.deadlineAt >= now - DAY).sort((x, y) => x.deadlineAt - y.deadlineAt).slice(0, 4);
  h += '<div class="sh" style="margin-top:26px"><h2>Sắp đến hạn</h2></div><div class="tl">' + (up.length ? up.map(b => { const d = b.items.filter(doneOf).length; return '<div class="r"><span>' + dmy(b.deadlineAt).slice(0, -5) + '</span><div class="ev ' + KC[b.kind] + '"><span class="k"><i class="fa-solid ' + KIND[b.kind].i + '"></i></span><div class="mid"><b>' + esc(b.title) + '</b><small>' + d + '/' + b.items.length + ' em đã xong</small></div></div></div>'; }).join('') : '<div class="empty">Không có bài nào sắp đến hạn.</div>') + '</div>';
  const late = {}; all.forEach(a => { if (stateOf(a) === 'bad') late[a.studentId] = (late[a.studentId] || 0) + 1; });
  const ll = Object.keys(late).sort((a, b) => late[b] - late[a]).slice(0, 5);
  if (ll.length) h += '<div class="sh" style="margin-top:26px"><h2>Cần nhắc</h2><span class="cnt">' + Object.keys(late).length + '</span></div><div class="panel" style="padding:10px 12px">' + ll.map(id => { const r = S.roster[id] || { id }; return '<div class="it">' + avatar(r) + '<div class="mid"><div class="t1">' + esc(nameOf(r)) + '</div><div class="t2" style="color:var(--bad)">' + late[id] + ' bài quá hạn</div></div></div>'; }).join('') + '</div>';
  h += '</div></aside></div>';
  $('#pane').innerHTML = h;
  const P = $('#pane');
  P.querySelectorAll('[data-go]').forEach(b => b.onclick = e => { e.preventDefault(); go(b.dataset.go); });
  P.querySelectorAll('[data-cls]').forEach(b => b.onclick = () => { S.cls = b.dataset.cls; go('progress'); });
  P.querySelectorAll('[data-a]').forEach(b => b.onclick = () => openResult(b.dataset.a));
  P.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const x = batches().find(y => y.id === b.dataset.b); if (x && x.classId) S.cls = x.classId; go('progress'); });
  P.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => $('#crow').scrollBy({ left: +b.dataset.sc * 380, behavior: 'smooth' }));
  const filt = (inp, list) => { const i = $(inp); if (i) i.oninput = () => { const q = i.value.trim().toLowerCase(); $(list).querySelectorAll('.it').forEach(r => r.style.display = !q || (r.dataset.q || '').indexOf(q) >= 0 ? '' : 'none'); }; };
  filt('#qa', '#la'); filt('#qb', '#lb');
  P.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => { S.calM = (S.calM || 0) + +b.dataset.cm; paneHome(); });
}
function calendar(bs) {
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + (S.calM || 0));
  const y = base.getFullYear(), m = base.getMonth(), first = (new Date(y, m, 1).getDay()), dim = new Date(y, m + 1, 0).getDate(), prevDim = new Date(y, m, 0).getDate();
  const dots = {}; bs.forEach(b => { if (!b.deadlineAt) return; const d = new Date(b.deadlineAt); if (d.getFullYear() === y && d.getMonth() === m) (dots[d.getDate()] = dots[d.getDate()] || []).push(b.kind); });
  const DC = { reading: '#F08A4B', listening: '#7C7FE8', writing: '#4E9BE6', speaking: '#D96BB5', vocab: '#3CB892', manual: '#E0AE3E' };
  const t = new Date(), isT = d => t.getFullYear() === y && t.getMonth() === m && t.getDate() === d;
  let g = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(w => '<div class="wd">' + w + '</div>').join('');
  for (let i = first - 1; i >= 0; i--) g += '<div class="d o">' + (prevDim - i) + '</div>';
  for (let d = 1; d <= dim; d++) g += '<div class="d' + (isT(d) ? ' today' : '') + '" title="' + (dots[d] ? dots[d].length + ' bài đến hạn' : '') + '"><span>' + d + '</span>' + (dots[d] ? '<i style="--dc:' + DC[dots[d][0]] + '"></i>' : '') + '</div>';
  const tail = (7 - (first + dim) % 7) % 7; for (let d = 1; d <= tail; d++) g += '<div class="d o">' + d + '</div>';
  return '<div class="cal"><div class="hd"><b>Tháng ' + (m + 1) + ', ' + y + '</b><button data-cm="-1" aria-label="Tháng trước"><i class="fa-solid fa-chevron-left"></i></button><button data-cm="1" aria-label="Tháng sau"><i class="fa-solid fa-chevron-right"></i></button></div><div class="g">' + g + '</div>' +
    '<div class="lg"><span style="--dc:#F08A4B">Reading</span><span style="--dc:#7C7FE8">Listening</span><span style="--dc:#4E9BE6">Writing</span><span style="--dc:#D96BB5">Speaking</span></div></div>';
}
const clsName = id => { const c = S.classes.find(x => x.id === id); return c ? c.name : 'Lớp đã xoá'; };
const joinLink = code => SITE + 'lop.html?join=' + code;
const CBG = ['var(--mint)', 'var(--pink)', 'var(--butter)', 'var(--sky)', 'var(--peach)'];

function paneClasses() {
  let h = '<div class="page-h"><div><h1>Lớp học</h1><p>Gửi mã, link hoặc QR cho học sinh. Các em đăng nhập Gmail rồi bấm Vào lớp.</p></div></div>' + planCard();
  h += '<div class="card"><div class="row"><input class="inp" id="nc" maxlength="60" placeholder="Tên lớp mới, VD: IELTS 6.5 tối T3-T5" style="flex:1;min-width:200px"><button class="btn li" id="mk"' + (tOk() ? '' : ' disabled') + '><i class="fa-solid fa-plus"></i> Tạo lớp</button></div></div>';
  if (!S.classes.length) h += '<div class="card"><div class="empty">Chưa có lớp nào.</div></div>';
  S.classes.forEach((c, ci) => {
    const ids = c.studentIds || [];
    h += '<div class="cls" style="--cbg:' + CBG[ci % CBG.length] + '"><div class="row"><div style="min-width:0;flex:1"><h3 style="font-size:19px;font-weight:800">' + esc(c.name) + '</h3><div class="mut xs" style="margin-top:2px">' + ids.length + ' học sinh · tạo ' + dmy(c.createdAt || Date.now()) + '</div></div>' +
      '<button class="ib" data-rn="' + c.id + '" title="Đổi tên"><i class="fa-solid fa-pen"></i></button><button class="ib" data-del="' + c.id + '" title="Xoá lớp"><i class="fa-solid fa-trash"></i></button></div>' +
      '<div class="row" style="margin-top:14px"><span class="code">' + esc(c.id) + '</span><button class="btn s gh" data-cp="' + c.id + '"><i class="fa-solid fa-link"></i> Copy link mời</button><button class="btn s gh" data-qr="' + c.id + '"><i class="fa-solid fa-qrcode"></i> Mã QR</button></div>' +
      '<div style="margin-top:12px;background:rgba(255,255,255,.55);border-radius:20px;padding:6px">' + (ids.length ? ids.map(id => { const r = S.roster[id] || { id }; return '<div class="st">' + avatar(r) + '<div class="mid"><div class="nm">' + esc(nameOf(r)) + '</div><div class="em">' + esc(r.email || '') + (r.lastStudy ? ' · học ' + dmy(r.lastStudy).slice(0, -5) : '') + '</div></div><button class="ib" data-rm="' + c.id + '|' + id + '" title="Xoá khỏi lớp"><i class="fa-solid fa-user-minus"></i></button></div>'; }).join('')
        : '<div class="empty" style="border:0">Chưa có học sinh.</div>') + '</div></div>';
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
let LIB = null, COURSES = null;
/* Thư viện đề cho giáo viên:
   Reading: Orange Test + VOL Test (đề thi đầy đủ, giao diện thi thật, reading/manifest.json) và bộ Night IELTS (luyện theo Passage, luyen-doc)
   Listening: Orange Test + VOL Test + Night Listening */
async function loadLib() {
  const j = u => fetch(u, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!COURSES) COURSES = (await j('teacher/courses.json')) || [];
  if (LIB) return;
  const [rd, rf, ls, nv] = await Promise.all([j('luyen-doc/index.json'), j('reading/manifest.json'), j('listening/manifest.json'), j('listening/nv/manifest.json')]);
  const R = { cam: { n: 'Orange Test', c: '#EA580C', books: {} }, real: { n: 'VOL Test', c: '#0284C7', books: {} },
    ncam: { n: 'Night IELTS · Orange', c: '#7C3AED', books: {} }, nreal: { n: 'Night IELTS · VOL', c: '#5B5FEF', books: {} } };
  const ptitle = {};   // tên bài đọc từng Passage (lấy từ bộ Night IELTS) để giáo viên dễ chọn
  (rd || []).filter(x => x.avail !== false && (x.set === 'cam' || x.set === 'real')).forEach(x => {
    ptitle[x.set + '|' + x.book + '|' + x.test + '|' + x.part] = x.title;
    const bk = R['n' + x.set].books[x.book] = R['n' + x.set].books[x.book] || {};
    const t = bk[x.test] = bk[x.test] || { path: 'luyen-doc/de/' + x.id.replace(/p\d$/, '') + '.html', ps: [], title: '' };
    t.ps.push({ v: String(x.part), t: 'Passage ' + x.part + ' · ' + x.title }); if (x.part === 1) t.title = x.title;
  });
  const full = rf && rf.reading || {};
  ['cam', 'real'].forEach(src => Object.keys(full[src] || {}).forEach(b => Object.keys(full[src][b] || {}).forEach(t => {
    const path = full[src][b][t]; if (!path) return;
    (R[src].books[b] = R[src].books[b] || {})[t] = { path, title: ptitle[src + '|' + b + '|' + t + '|1'] || '',
      ps: [1, 2, 3].map(i => ({ v: String(i), t: 'Passage ' + i + (ptitle[src + '|' + b + '|' + t + '|' + i] ? ' · ' + ptitle[src + '|' + b + '|' + t + '|' + i] : '') })) };
  })));
  const L = { cam: { n: 'Orange Test', c: '#EA580C', books: {} }, real: { n: 'VOL Test', c: '#0284C7', books: {} }, nv: { n: 'Night Listening', c: '#5B5FEF', books: {} } };
  const addL = (src, data) => Object.keys(data || {}).forEach(b => Object.keys(data[b] || {}).forEach(t => {
    const e = data[b][t], path = e && typeof e === 'object' ? e.path : e; if (!path) return;
    (L[src].books[b] = L[src].books[b] || {})[t] = { path, title: e && e.title && !/^Test \d+$/.test(e.title) ? e.title : '', ps: [1, 2, 3, 4].map(i => ({ v: String(i), t: 'Section ' + i })) };
  }));
  addL('cam', ls && ls.listening && ls.listening.cam); addL('real', ls && ls.listening && ls.listening.real); addL('nv', nv && nv.listening && nv.listening.nv);
  LIB = { reading: R, listening: L };
}
const libCount = k => LIB && LIB[k] ? Object.values(LIB[k]).reduce((a, s) => a + Object.values(s.books).reduce((x, b) => x + Object.keys(b).length, 0), 0) : 0;
const F = { kind: 'reading', sel: {}, pick: {} };
const nsort = o => Object.keys(o).sort((a, b) => a - b);
function paneAssign() {
  if (!S.classes.length) { $('#pane').innerHTML = '<div class="card center"><h3>Chưa có lớp</h3><p class="mut">Tạo lớp và mời học sinh trước, rồi quay lại giao bài.</p><button class="btn li" id="g1">Tạo lớp</button></div>'; $('#g1').onclick = () => { S.tab = 'classes'; renderTeacher(); }; return; }
  if (!tOk()) { $('#pane').innerHTML = planCard(); return; }
  const astra = plan().tier === 'astra';
  const kinds = [['reading', 'Reading'], ['listening', 'Listening'], ['writing', 'Writing'], ['speaking', 'Speaking'], ['vocab', 'Nghe – Gõ'], ['course', 'Buổi học khoá'], ['link', 'Link khác']];
  const c = S.classes.find(x => x.id === S.cls) || S.classes[0];
  const dl = new Date(Date.now() + 3 * DAY); const dls = dl.getFullYear() + '-' + String(dl.getMonth() + 1).padStart(2, '0') + '-' + String(dl.getDate()).padStart(2, '0');
  let h = '<div class="page-h"><div><h1>Giao bài</h1><p>Chọn lớp, chọn bài, đặt hạn. Học sinh nhận thông báo ngay.</p></div></div><div class="card">';
  h += '<div class="step" style="margin-top:0"><b>1</b>Giao cho</div><select class="inp" id="acls">' + S.classes.map(x => '<option value="' + x.id + '"' + (x.id === c.id ? ' selected' : '') + '>' + esc(x.name) + ' (' + (x.studentIds || []).length + ' học sinh)</option>').join('') + '</select>' +
    '<div class="chks" id="astu" style="margin-top:8px"></div>';
  const KSUB = { reading: 'Orange · VOL', listening: 'Orange · VOL', writing: 'Đề thi thật', speaking: 'Đề dự đoán', vocab: 'Từ vựng lớp', course: astra ? '5 khoá' : 'Gói Astra', link: 'Bất kỳ' };
  const KCL = { reading: 'k-reading', listening: 'k-listening', writing: 'k-writing', speaking: 'k-speaking', vocab: 'k-vocab', course: 'k-manual', link: 'k-manual' };
  h += '<div class="step"><b>2</b>Loại bài</div><div class="kinds" id="akind">' + kinds.map(k => '<button data-k="' + k[0] + '" class="' + KCL[k[0]] + (F.kind === k[0] ? ' on' : '') + (k[0] === 'course' && !astra ? ' lock' : '') + '"><i class="fa-solid ' + ({ reading: 'fa-book-open', listening: 'fa-headphones', writing: 'fa-pen-nib', speaking: 'fa-microphone', vocab: 'fa-keyboard', course: 'fa-graduation-cap', link: 'fa-link' })[k[0]] + '"></i><span style="color:var(--ink)">' + k[1] + '</span><small>' + KSUB[k[0]] + '</small></button>').join('') + '</div><div class="step"><b>3</b>Chọn bài</div>';
  h += '<div id="afields"><p class="mut sm"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải thư viện bài…</p></div>';
  h += '<div class="step"><b>4</b>Hạn nộp</div><input type="date" class="inp" id="adl" value="' + dls + '" style="max-width:240px">';
  h += '<button class="btn li w" id="asend" style="margin-top:22px;padding:15px;font-size:15.5px"><i class="fa-solid fa-paper-plane"></i> Giao bài</button></div>';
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
  loadLib().then(() => {
    ['reading', 'listening'].forEach(k => { const sm = $('#akind [data-k="' + k + '"] small'); if (sm && libCount(k)) sm.textContent = libCount(k) + ' đề'; });
    drawFields();
  });
}
function opt(v, t, sel) { return '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(t) + '</option>'; }
function drawFields() {
  const k = F.kind, el = $('#afields'); if (!el) return;
  let h = '';
  if (k === 'reading' || k === 'listening') {
    h += '<div id="picker"></div>';
  } else if (k === 'writing') {
    h += '<div class="seg" style="margin-top:12px" id="wrm"><button data-m="bank" class="' + (F.wrm !== 'own' ? 'on' : '') + '"><i class="fa-solid fa-layer-group"></i> Kho đề thi thật</button><button data-m="own" class="' + (F.wrm === 'own' ? 'on' : '') + '"><i class="fa-solid fa-pen"></i> Tự gõ đề</button></div>';
    if (F.wrm === 'own') h += '<label class="lb">Tên bài</label><input class="inp" id="wt" placeholder="VD: Task 2 · Opinion · Remote work">' +
      '<label class="lb">Đề bài</label><textarea class="inp" id="wp" placeholder="Dán đề Writing Task 1 hoặc Task 2 vào đây"></textarea>';
    else h += '<div id="selbox"></div>';
    h += '<p class="mut xs" style="margin:8px 0 0">Học sinh viết bài trên web, AI chấm band ngay khi nộp; bạn xem bài và thêm nhận xét ở tab Tiến độ.</p>';
  } else if (k === 'speaking') {
    h += '<div class="seg" style="margin-top:12px" id="spm"><button data-m="bank" class="' + (F.spm !== 'own' ? 'on' : '') + '"><i class="fa-solid fa-layer-group"></i> Kho câu hỏi dự đoán</button><button data-m="own" class="' + (F.spm === 'own' ? 'on' : '') + '"><i class="fa-solid fa-pen"></i> Tự soạn câu hỏi</button></div>';
    if (F.spm === 'own') {
      h += '<label class="lb">Tên bộ câu hỏi</label><input class="inp" id="st2" placeholder="VD: Part 1 · Hometown"><label class="lb">Part</label><select class="inp" id="sp2">' + opt('1', 'Part 1') + opt('2-3', 'Part 2 + 3') + '</select>' +
        '<label class="lb">Câu hỏi (mỗi dòng 1 câu)</label><textarea class="inp" id="sq2" placeholder="Where is your hometown?&#10;What do you like most about it?"></textarea>';
    } else h += '<div id="selbox"></div>';
  } else if (k === 'vocab') {
    h += '<label class="lb">Tên bài</label><input class="inp" id="vt" placeholder="VD: Từ vựng Unit 3 · Environment">' +
      '<label class="lb">Danh sách từ (mỗi dòng: từ | nghĩa | câu ví dụ)</label><textarea class="inp" id="vd" placeholder="sustainable | bền vững | We need sustainable energy.&#10;pollution | ô nhiễm"></textarea><p class="mut xs" style="margin:6px 0 0">Học sinh nghe máy đọc rồi gõ lại từng từ; câu ví dụ có thể bỏ trống.</p>';
  } else if (k === 'course') {
    h += '<div id="cpick"></div>';
  } else {
    h += '<label class="lb">Tên bài</label><input class="inp" id="lkt" placeholder="VD: Xem video phát âm /θ/"><label class="lb">Đường link</label><input class="inp" id="lku" placeholder="https://…"><p class="mut xs" style="margin:6px 0 0">Học sinh mở link rồi tự bấm "Đã hoàn thành".</p>';
  }
  el.innerHTML = h;
  if (k === 'reading' || k === 'listening') drawPicker();
  if (k === 'course') drawCourse();
  if (k === 'speaking') { el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { F.spm = b.dataset.m; drawFields(); }); if (F.spm !== 'own') drawSel('sp'); }
  if (k === 'writing') { el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { F.wrm = b.dataset.m; drawFields(); }); if (F.wrm !== 'own') drawSel('wr'); }
}
/* ===== KHO CÂU HỎI: Speaking (đề dự đoán) · Writing (đề thi thật 2026) — mở cửa sổ, bấm chọn, giao ===== */
const MAXSEL = 6;
F.sel = { sp: [], wr: [] };
const loadScript = src => new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
let WRP = null;
function loadWriting() {
  if (!WRP) WRP = (window.WR_REAL_DATA ? Promise.resolve() : loadScript('writing-real-data.js?v=1'))
    .then(() => window.NVWR ? null : loadScript('writing-real.js?v=2'))
    .then(() => DEMO ? null : getDocs(collection(db, 'writingRealEdits')).then(sn => { const m = {}; sn.forEach(d => { m[d.id] = d.data(); }); window.NVWR.setOverrides(m); }).catch(() => {}))
    .catch(e => { WRP = null; throw e; });
  return WRP;
}
let SPP = null;
const loadSpeaking = () => SPP || (SPP = window.SP_FORECAST ? Promise.resolve() : loadScript('speaking-forecast.js'));
const pad2 = n => String(n).padStart(2, '0');
function bankItems(kind) {
  if (kind === 'sp') {
    const Fc = window.SP_FORECAST; if (!Fc) return [];
    return Fc.p1.map((x, i) => ({ id: Fc.id + '_p1_' + pad2(i + 1), tab: 'p1', f: 'p1', title: 'Part 1 · ' + x.t, name: x.t, n: x.q.length + ' câu', prev: x.q.slice(0, 3) }))
      .concat(Fc.p2.map((x, i) => ({ id: Fc.id + '_p23_' + pad2(i + 1), tab: 'p23', f: 'p23', title: 'Part 2+3 · ' + x.t, name: x.t, n: '1 cue card · ' + (x.q || []).length + ' câu Part 3', prev: (x.cue || []).map(c => '• ' + c).concat(x.ex ? ['• ' + x.ex] : []) })));
  }
  const W = window.NVWR; if (!W) return [];
  const out = [];
  W.entries.forEach(e => ['t1', 't2'].forEach(t => {
    if (!e[t]) return; const it = W.item('real_' + e.id + '_' + t); if (!it) return;
    const lab = it.title.split(' · ').pop(), img = t === 't1' ? ((it.promptHtml.match(/<img src="([^"]+)"/) || [])[1] || '') : '';
    out.push({ id: it.id, tab: t, f: lab, title: it.title, name: it.text, n: 'Thi ngày ' + it.title.split(' · ')[1], prev: [], img });
  }));
  return out;
}
function drawSel(kind) {
  const el = $('#selbox'); if (!el) return;
  const L = F.sel[kind], sp = kind === 'sp';
  el.innerHTML = '<div class="selb">' + (L.length ? L.map((x, i) => '<div class="sel-it"><span class="kic ' + (sp ? 'k-speaking' : 'k-writing') + '"><i class="fa-solid ' + (sp ? 'fa-microphone' : 'fa-pen-nib') + '"></i></span><div class="mid"><b>' + esc(x.title) + '</b><small>' + esc(x.n) + '</small></div><button class="ib" data-rm="' + i + '" aria-label="Bỏ"><i class="fa-solid fa-xmark"></i></button></div>').join('') : '<div class="sel-empty">' + (sp ? 'Chưa chọn bộ câu hỏi nào.' : 'Chưa chọn đề nào.') + '</div>') +
    '<button class="btn li" id="bkopen" type="button"><i class="fa-solid fa-layer-group"></i> ' + (L.length ? 'Chọn thêm' : sp ? 'Chọn bộ câu hỏi' : 'Chọn đề Writing') + '</button>' + (L.length > 1 ? '<p class="mut xs" style="margin:2px 0 0">Mỗi ' + (sp ? 'bộ' : 'đề') + ' thành 1 bài riêng trong bảng Tiến độ.</p>' : '') + '</div>';
  el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { L.splice(+b.dataset.rm, 1); drawSel(kind); });
  $('#bkopen').onclick = () => openBank(kind);
}
async function openBank(kind) {
  const sp = kind === 'sp';
  const ov = modal('<div class="bank"><div class="bk-h"><span class="kic ' + (sp ? 'k-speaking' : 'k-writing') + '"><i class="fa-solid ' + (sp ? 'fa-microphone' : 'fa-pen-nib') + '"></i></span><div><h2>' + (sp ? 'Kho câu hỏi Speaking' : 'Kho đề Writing') + '</h2><p class="mut sm" id="bksub">Đang tải…</p></div></div><div id="bkbody"><p class="mut"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải kho đề…</p></div></div>', 'xl');
  try { await (sp ? loadSpeaking() : loadWriting()); } catch (e) { ov.querySelector('#bkbody').innerHTML = '<div class="empty">Chưa tải được kho đề. Thử lại sau nhé.</div>'; return; }
  const all = bankItems(kind), pick = F.sel[kind].slice();
  const TABS = sp ? [['p1', 'Part 1'], ['p23', 'Part 2 + 3']] : [['t1', 'Task 1'], ['t2', 'Task 2']];
  const st = { tab: TABS[0][0], f: '', q: '' };
  ov.querySelector('#bksub').textContent = sp ? (window.SP_FORECAST.name + ' · ' + window.SP_FORECAST.range) : 'Đề thi thật 2026, Night IELTS biên soạn lại theo đúng format IELTS';
  const body = ov.querySelector('#bkbody');
  const draw = () => {
    const inTab = all.filter(x => x.tab === st.tab), fs = [...new Set(inTab.map(x => x.f))].filter(x => x !== st.tab);
    const q = st.q.trim().toLowerCase(), L = inTab.filter(x => (!st.f || x.f === st.f) && (!q || (x.title + ' ' + x.name + ' ' + x.prev.join(' ')).toLowerCase().indexOf(q) >= 0));
    body.innerHTML = '<div class="bk-bar"><div class="seg">' + TABS.map(t => '<button type="button" data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '" style="--c:var(--lilac)">' + t[1] + ' <span style="opacity:.7">' + all.filter(x => x.tab === t[0]).length + '</span></button>').join('') + '</div>' +
      '<label class="search"><i class="fa-solid fa-magnifying-glass"></i><input id="bkq" placeholder="' + (sp ? 'Tìm chủ đề, VD: travel' : 'Tìm đề, VD: technology') + '" value="' + esc(st.q) + '"></label></div>' +
      (fs.length > 1 ? '<div class="bk-f"><button type="button" data-f="" class="' + (!st.f ? 'on' : '') + '">Tất cả</button>' + fs.map(f => '<button type="button" data-f="' + esc(f) + '" class="' + (st.f === f ? 'on' : '') + '">' + esc(f) + '</button>').join('') + '</div>' : '') +
      '<div class="bk-grid">' + (L.length ? L.map(x => { const on = pick.some(y => y.id === x.id); return '<button type="button" class="bk-c' + (on ? ' on' : '') + '" data-id="' + esc(x.id) + '"><span class="ck"><i class="fa-solid fa-check"></i></span>' +
        (x.img ? '<span class="th"><img src="' + x.img + '" alt="" loading="lazy"></span>' : '') + '<b>' + esc(sp ? x.name : x.title.replace(/^Task \d · /, '')) + '</b>' +
        (sp ? '<small>' + esc(x.n) + '</small><span class="pv">' + x.prev.map(esc).join('<br>') + '</span>' : '<span class="pv">' + esc(x.name.length > 190 ? x.name.slice(0, 186) + '…' : x.name) + '</span>') + '</button>'; }).join('') : '<div class="empty" style="grid-column:1/-1">Không có đề khớp.</div>') + '</div>' +
      '<div class="bk-foot"><span><b>' + pick.length + '</b> / ' + MAXSEL + ' đã chọn</span><span class="sp"></span><button type="button" class="btn gh" data-x>Huỷ</button><button type="button" class="btn li" id="bkok"' + (pick.length ? '' : ' disabled') + '><i class="fa-solid fa-check"></i> Dùng ' + (pick.length || '') + ' ' + (sp ? 'bộ' : 'đề') + ' này</button></div>';
    body.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { st.tab = b.dataset.tab; st.f = ''; draw(); });
    body.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { st.f = b.dataset.f; draw(); });
    const qi = body.querySelector('#bkq'); qi.oninput = () => { st.q = qi.value; const pos = qi.selectionStart; draw(); const n = body.querySelector('#bkq'); n.focus(); n.setSelectionRange(pos, pos); };
    body.querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
      const x = all.find(y => y.id === b.dataset.id), i = pick.findIndex(y => y.id === x.id);
      if (i >= 0) pick.splice(i, 1); else { if (pick.length >= MAXSEL) return toast('Chọn tối đa ' + MAXSEL + ' ' + (sp ? 'bộ' : 'đề') + ' mỗi lần giao'); pick.push({ id: x.id, title: x.title, n: x.n }); }
      draw();
    });
    body.querySelector('#bkok').onclick = () => { F.sel[kind] = pick; ov.remove(); drawSel(kind); };
  };
  draw();
}
/* Buổi học khoá (gói Astra): chọn khoá → chọn buổi (chọn được nhiều buổi) */
F.course = { c: 0, s: [] };
function drawCourse() {
  const el = $('#cpick'); if (!el || !COURSES || !COURSES.length) { if (el) el.innerHTML = '<div class="empty">Chưa tải được danh sách khoá học.</div>'; return; }
  const C = F.course, c = COURSES[C.c] || COURSES[0];
  const CC = ['#E76F51', '#7C7FE8', '#4E9BE6', '#3CB892', '#D96BB5'];
  el.innerHTML = '<label class="lb" style="margin-top:0">Khoá học</label><div class="seg">' + COURSES.map((x, i) => '<button type="button" data-c="' + i + '" style="--c:' + CC[i % CC.length] + '" class="' + (i === C.c ? 'on' : '') + '"><i class="fa-solid fa-graduation-cap"></i>' + esc(x.n) + ' <span style="opacity:.7">' + x.s.length + ' buổi</span></button>').join('') + '</div>' +
    '<label class="lb">Buổi học <span class="mut xs" style="font-weight:600">(chọn được nhiều buổi, tối đa ' + MAXSEL + ')</span></label><div class="lessons">' + c.s.map((s, i) => { const m = s.t.match(/^(Buổi \d+)[:.]?\s*(.*)$/) || [0, 'Buổi ' + (i + 1), s.t]; return '<button type="button" data-s="' + i + '" class="' + (C.s.indexOf(i) >= 0 ? 'on' : '') + '"><span class="n">' + esc(m[1].replace('Buổi ', '')) + '</span><span class="t">' + esc(m[2]) + '</span><span class="ck"><i class="fa-solid fa-check"></i></span></button>'; }).join('') + '</div>' +
    '<div class="note" style="margin-top:12px"><i class="fa-solid fa-chart-simple" style="color:var(--lilac)"></i> Học sinh học ngay trên trang bài học. Bạn xem được em đã làm bao nhiêu phần, đúng bao nhiêu câu và đang học tới phần nào ở tab <b>Tiến độ</b>.</div>';
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { C.c = +b.dataset.c; C.s = []; drawCourse(); });
  el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const i = +b.dataset.s, j = C.s.indexOf(i); if (j >= 0) C.s.splice(j, 1); else { if (C.s.length >= MAXSEL) return toast('Chọn tối đa ' + MAXSEL + ' buổi mỗi lần giao'); C.s.push(i); } drawCourse(); });
}
const lessonN = p => parseInt((String(p).match(/buoi-(\d+)/) || [])[1] || '0', 10);
const courseOf = a => { if (a.course && a.course.k) return a.course; const m = String(a.link || '').match(/khoahoc\/([\w-]+)\/buoi-(\d+)\.html/); return m ? { k: m[1], n: +m[2] } : null; };

/* chọn đề: Bộ đề → Sách → Test → Phạm vi (nút bấm có màu, không phải danh sách dài) */
function drawPicker() {
  const k = F.kind, lib = LIB && LIB[k], el = $('#picker'); if (!el || !lib) return;
  const P = F.pick[k] = F.pick[k] || {};
  const srcs = Object.keys(lib).filter(x => Object.keys(lib[x].books).length);
  if (!lib[P.src]) P.src = srcs[0];
  const S0 = lib[P.src], books = nsort(S0.books);
  if (!S0.books[P.book]) P.book = books[books.length - 1];
  const tests = S0.books[P.book] || {}, tk = nsort(tests);
  if (!tests[P.test]) P.test = tk[0];
  const T = tests[P.test]; if (!T) { el.innerHTML = '<div class="empty">Chưa có đề.</div>'; return; }
  if (!P.sc || (P.sc !== 'all' && !T.ps.find(x => x.v === P.sc))) P.sc = 'all';
  const chip = (attr, v, label, on, c) => '<button type="button" ' + attr + '="' + esc(v) + '" style="--c:' + c + '" class="' + (on ? 'on' : '') + '">' + label + '</button>';
  el.innerHTML = '<label class="lb" style="margin-top:0">Bộ đề</label><div class="seg">' + srcs.map(x => chip('data-src', x, '<i class="fa-solid ' + (k === 'reading' ? 'fa-book-open' : 'fa-headphones') + '"></i>' + esc(lib[x].n) + ' <span style="opacity:.7;font-weight:700">' + Object.values(lib[x].books).reduce((a, b) => a + Object.keys(b).length, 0) + ' đề</span>', x === P.src, lib[x].c)).join('') + '</div>' +
    '<label class="lb">Cuốn</label><div class="seg">' + books.map(b => chip('data-book', b, (P.src === 'nv' ? 'Bộ ' : 'Cuốn ') + esc(b), b === P.book, S0.c)).join('') + '</div>' +
    '<label class="lb">Test</label><div class="seg">' + tk.map(t => chip('data-test', t, 'Test ' + esc(t) + (tests[t].title ? ' <span style="opacity:.75;font-weight:600">· ' + esc(tests[t].title.length > 32 ? tests[t].title.slice(0, 30) + '…' : tests[t].title) + '</span>' : ''), t === P.test, S0.c)).join('') + '</div>' +
    '<label class="lb">Phạm vi</label><div class="seg">' + chip('data-sc', 'all', k === 'reading' ? 'Cả đề (3 Passage)' : 'Cả đề (4 Section)', P.sc === 'all', '#24242A') + T.ps.map(p => chip('data-sc', p.v, esc(p.t.length > 44 ? p.t.slice(0, 42) + '…' : p.t), P.sc === p.v, '#24242A')).join('') + '</div>' +
    '<div class="note" style="margin-top:12px"><i class="fa-solid fa-circle-check" style="color:var(--ok)"></i> Sẽ giao: <b>' + esc(pickTitle(k)) + '</b></div>';
  el.querySelectorAll('[data-src]').forEach(b => b.onclick = () => { P.src = b.dataset.src; P.book = P.test = null; drawPicker(); });
  el.querySelectorAll('[data-book]').forEach(b => b.onclick = () => { P.book = b.dataset.book; P.test = null; drawPicker(); });
  el.querySelectorAll('[data-test]').forEach(b => b.onclick = () => { P.test = b.dataset.test; drawPicker(); });
  el.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { P.sc = b.dataset.sc; drawPicker(); });
}
function pickTitle(k) {
  const P = F.pick[k], S0 = LIB[k][P.src];
  return S0.n + ' ' + P.book + ' - Test ' + P.test + ' - ' + (P.sc === 'all' ? 'Cả đề' : (k === 'reading' ? 'Passage ' : 'Section ') + P.sc);
}
async function sendAssign() {
  if (DEMO) return toast('Đây là bản xem thử. Mua gói giáo viên để dùng thật nhé.', 3000);
  const ids = [...$('#astu').querySelectorAll('.as:checked')].map(x => x.value);
  if (!ids.length) return toast('Chọn ít nhất 1 học sinh');
  const dv = $('#adl').value, deadlineAt = dv ? new Date(dv + 'T23:59:59').getTime() : null, now = Date.now();
  const base = { teacherId: S.user.uid, teacherName: S.me.name || S.user.displayName || '', classId: S.cls, createdAt: now, deadlineAt, emailNotify: true };
  const k = F.kind, jobs = [];   // mỗi job = 1 bài (1 batch) giao cho các em đã chọn
  if (k === 'reading' || k === 'listening') {
    if (!LIB || !F.pick[k]) return toast('Thư viện đề chưa tải xong');
    const P = F.pick[k], T = LIB[k][P.src].books[P.book][P.test];
    jobs.push({ pay: { title: pickTitle(k), kind: k, completed: false, percent: 0, expiresAt: now + TTL }, linkFor: id => T.path + '?assignmentId=' + id + '&scope=' + P.sc });
  } else if (k === 'writing') {
    if (F.wrm === 'own') {
      const t = $('#wt').value.trim(), p = $('#wp').value.trim();
      if (!t || !p) return toast('Điền tên bài và đề bài');
      jobs.push({ pay: { title: t, kind: 'writing', promptHtml: esc(p).replace(/\n/g, '<br>') } });
    } else {
      if (!F.sel.wr.length) return toast('Bấm "Chọn đề Writing" để chọn đề trước');
      await loadWriting();
      F.sel.wr.forEach(x => { const it = window.NVWR.item(x.id); if (it) jobs.push({ pay: { title: it.title, kind: 'writing', promptHtml: it.promptHtml, task: it.task, type: it.type || null, sourceBankId: it.id } }); });
    }
    jobs.forEach(j => Object.assign(j.pay, { submissionHtml: null, submittedAt: null, gradedHtml: null, gradedAt: null, status: 'assigned', teacherSeenSubmission: false, studentSeenGraded: false, expiresAt: now + WTTL }));
  } else if (k === 'speaking') {
    if (F.spm === 'own') {
      const title = $('#st2').value.trim(), part = $('#sp2').value, qs = $('#sq2').value.split('\n').map(x => x.trim()).filter(Boolean);
      if (!title || !qs.length) return toast('Điền tên bộ và ít nhất 1 câu hỏi');
      const pkgId = '_t' + S.user.uid.slice(0, 8) + now.toString(36);   // "_" đầu: không hiện trong kho chung của trang Speaking
      await setDoc(doc(db, 'speakingPackages', pkgId), { title, part, ownerId: S.user.uid, questions: qs.map((q, i) => ({ id: 'q' + i, part: part === '1' ? '1' : (i === 0 ? '2' : '3'), text: q, tipHtml: '' })), createdAt: now });
      jobs.push({ pay: { title, kind: 'speaking', packageId: pkgId, packageTitle: title } });
    } else {
      if (!F.sel.sp.length) return toast('Bấm "Chọn bộ câu hỏi" để chọn trước');
      F.sel.sp.forEach(x => jobs.push({ pay: { title: x.title, kind: 'speaking', packageId: x.id, packageTitle: x.title } }));
    }
    jobs.forEach(j => Object.assign(j.pay, { status: 'assigned', expiresAt: now + TTL }));
  } else if (k === 'vocab') {
    const t = $('#vt').value.trim(), list = $('#vd').value.split('\n').map(l => l.split(/[\t|]/).map(x => x.trim())).filter(p => p.length >= 2 && p[0]).map(p => ({ phrase: p[0], meaningVi: p[1], sentence: p[2] || p[0] }));
    if (!t || !list.length) return toast('Điền tên bài và danh sách từ (từ | nghĩa)');
    jobs.push({ pay: { title: t, kind: 'vocab', vocabList: list, completedIndices: [], expiresAt: now + TTL } });
  } else if (k === 'course') {
    const c = COURSES[F.course.c]; if (!c || !F.course.s.length) return toast('Chọn ít nhất 1 buổi học');
    F.course.s.slice().sort((x, y) => x - y).forEach(i => { const s = c.s[i]; jobs.push({ pay: { title: c.n + ' · ' + s.t, kind: 'manual', link: s.p, course: { k: c.k, n: lessonN(s.p), name: c.n }, completed: false, percent: 0, expiresAt: now + TTL } }); });
  } else {
    const t = $('#lkt').value.trim(), u = $('#lku').value.trim();
    if (!t || !/^https?:\/\//.test(u)) return toast('Điền tên bài và link bắt đầu bằng https://');
    jobs.push({ pay: { title: t, kind: 'manual', link: u, completed: false, percent: 0, expiresAt: now + TTL } });
  }
  if (!jobs.length) return toast('Chưa có bài để giao');
  const b = $('#asend'); b.disabled = true; b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang giao…';
  try {
    await Promise.all(jobs.map((j, ji) => {
      const batchId = 'b' + now.toString(36) + ji + Math.random().toString(36).slice(2, 6);
      return Promise.all(ids.map(sid => {
        const ref = doc(collection(db, 'assignments'));
        const d = Object.assign({ studentId: sid }, base, { batchId, createdAt: now + ji }, j.pay);
        if (j.linkFor) d.link = j.linkFor(ref.id);
        return setDoc(ref, d).then(() => S.asg.push(Object.assign({ id: ref.id }, d)));
      }));
    }));
    toast('Đã giao ' + (jobs.length > 1 ? jobs.length + ' bài' : '"' + esc(jobs[0].pay.title) + '"') + ' cho ' + ids.length + ' học sinh');
    F.sel = { sp: [], wr: [] }; F.course.s = [];
    S.tab = 'progress'; renderTeacher();
  } catch (e) { b.disabled = false; b.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Giao bài'; toast('Lỗi: ' + esc(e.message), 4000); }
}

/* ============ TIẾN ĐỘ ============ */
function paneProgress() {
  if (!S.classes.length) { $('#pane').innerHTML = '<div class="card center"><p class="mut">Chưa có lớp.</p></div>'; return; }
  const c = S.classes.find(x => x.id === S.cls) || S.classes[0]; S.cls = c.id;
  const ids = c.studentIds || [];
  const bs = batches().filter(b => b.items.some(a => a.classId === c.id || ids.indexOf(a.studentId) >= 0)).slice(0, 14);
  let h = '<div class="page-h"><div><h1>Tiến độ</h1><p>Bấm vào một ô để xem bài làm và nhận xét.</p></div></div><div class="card white"><div class="row"><h2 style="flex:1">' + esc(c.name) + '</h2><select class="inp" id="pcls" style="max-width:260px">' + S.classes.map(x => opt(x.id, x.name, x.id === c.id)).join('') + '</select><button class="ib" id="prf" title="Tải lại"><i class="fa-solid fa-rotate"></i></button></div>' +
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
    }).join('') + '</tbody></table></div>';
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
  } else if (courseOf(a)) {
    body += '<div id="lpbox" style="margin-top:12px"><p class="mut sm"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải tiến độ bài học…</p></div>';
  } else if (a.vocabList) {
    body += '<p style="margin:12px 0 0">Đã gõ đúng <b>' + (a.completedIndices || []).length + '/' + a.vocabList.length + '</b> từ.</p>';
  } else {
    body += '<p style="margin:12px 0 0">' + (a.completed ? 'Đã hoàn thành' + (a.percent != null && (a.kind === 'reading' || a.kind === 'listening') ? ': <b>' + Math.round(a.percent) + '%</b> câu đúng' : '') : 'Chưa hoàn thành') + (a.completedAt ? ' · ' + dmy(a.completedAt) : '') + '</p>' +
      (a.link ? '<a class="btn s ol" style="margin-top:8px" target="_blank" rel="noopener" href="' + esc(a.link.replace(/assignmentId=[^&]+&?/, '')) + '"><i class="fa-solid fa-up-right-from-square"></i> Mở đề</a>' : '');
  }
  const ov = modal('<div class="row">' + avatar(r, 42) + '<div style="flex:1;min-width:0"><h3>' + esc(nameOf(r)) + '</h3><div class="mut xs">' + esc(r.email || '') + '</div></div></div>' +
    '<div class="row" style="margin-top:14px"><span class="kic k-' + kindOf(a) + '"><i class="fa-solid ' + (courseOf(a) ? 'fa-graduation-cap' : KIND[kindOf(a)].i) + '"></i></span><b style="flex:1">' + esc(a.title) + '</b><span class="tag ' + stl[0] + '">' + stl[1] + '</span></div>' +
    '<div class="mut xs" style="margin-top:6px">Giao ' + dmy(a.createdAt) + (a.deadlineAt ? ' · hạn ' + dmy(a.deadlineAt) : '') + '</div>' + body +
    '<label class="lb">Nhận xét của bạn cho học sinh</label><textarea class="inp" id="tn" placeholder="VD: Bài viết tốt, chú ý thêm từ nối ở đoạn 2…">' + esc(a.tNote || '') + '</textarea>' +
    '<p class="mut xs" style="margin:6px 0 0">Học sinh thấy nhận xét trên trang chủ. Điểm AI giữ nguyên, nhận xét là phần bổ sung của bạn.</p><button class="btn li w" id="tns" style="margin-top:10px">Lưu nhận xét</button>', true);
  if (courseOf(a)) drawLesson(ov.querySelector('#lpbox'), a);
  const f = ov.querySelector('#subf'); if (f) f.srcdoc = '<meta charset="utf-8"><style>body{font:15px/1.6 system-ui,sans-serif;margin:12px;color:#24242A}</style>' + a.submissionHtml;
  ov.querySelector('#tns').onclick = async () => {
    if (DEMO) return toast('Đây là bản xem thử. Mua gói giáo viên để dùng thật nhé.', 3000);
    const v = ov.querySelector('#tn').value.trim();
    try { await updateDoc(doc(db, 'assignments', a.id), { tNote: v, tNoteAt: Date.now(), tNoteSeen: false }); a.tNote = v; toast('Đã lưu nhận xét'); ov.remove(); paneProgress(); } catch (e) { toast('Lỗi: ' + esc(e.message)); }
  };
}

/* tiến độ 1 buổi học khoá: thanh %, số phần đã làm, câu đúng, đang học tới phần nào */
const SECS = {};
function lessonSections(link) {
  if (!SECS[link]) SECS[link] = fetch(link.split('?')[0], { cache: 'force-cache' }).then(r => r.ok ? r.text() : '').then(t => {
    const out = [], re = /["']?id["']?\s*:\s*["']([^"']+)["']\s*,\s*["']?nav["']?\s*:\s*["']([^"']+)["']/g; let m; while ((m = re.exec(t))) out.push({ id: m[1], nav: m[2] }); return out;
  }).catch(() => []);
  return SECS[link];
}
async function drawLesson(el, a) {
  if (!el) return;
  const lp = a.lp, st = lp && lp.stats || {}, secs = await lessonSections(a.link || '');
  if (!lp) { el.innerHTML = '<div class="empty">Học sinh chưa mở bài học này.</div><a class="btn s ol" style="margin-top:8px" target="_blank" rel="noopener" href="' + esc(a.link) + '"><i class="fa-solid fa-up-right-from-square"></i> Mở bài học</a>'; return; }
  const li = lp.completedAt ? secs.length : secs.findIndex(x => x.id === lp.lastSection), pct = st.pct || 0;
  el.innerHTML = '<div class="lp"><div class="row"><b style="font-size:26px">' + pct + '%</b><span class="mut sm">bài tập trong buổi đã làm</span><span class="sp"></span>' + (lp.completedAt ? '<span class="tag ok"><i class="fa-solid fa-check"></i> Học xong ' + dmy(lp.completedAt).slice(0, -5) + '</span>' : '') + '</div>' +
    '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
    '<div class="lp-n"><span><b>' + (st.done || 0) + '/' + (st.total || 0) + '</b> câu đã làm</span><span><b>' + (st.correct || 0) + '</b> câu đúng' + (st.done ? ' (' + (st.score || 0) + '%)' : '') + '</span><span>Lần cuối <b>' + (lp.updatedAt ? esc(tAgo(lp.updatedAt)) : '—') + '</b></span></div>' +
    (secs.length ? '<label class="lb">' + (lp.completedAt ? 'Các phần trong buổi' : 'Đang học tới') + (li >= 0 && li < secs.length ? ': <b style="color:var(--ink)">' + esc(secs[li].nav) + '</b> (phần ' + (li + 1) + '/' + secs.length + ')' : '') + '</label><div class="lp-s">' + secs.map((x, i) => '<span class="' + (i < li ? 'p' : i === li ? 'h' : '') + '">' + (i + 1) + '. ' + esc(x.nav) + '</span>').join('') + '</div>' : '') +
    '<a class="btn s ol" style="margin-top:12px" target="_blank" rel="noopener" href="' + esc(a.link) + '"><i class="fa-solid fa-up-right-from-square"></i> Mở bài học</a></div>';
}

/* ============ TRÌNH ĐỌC SÁCH ============ */
function paneFee() {
  $('#pane').innerHTML = '<div class="page-h"><div><h1>Học phí & lịch dạy</h1><p>Ghi buổi học, xuất phiếu học phí gửi phụ huynh.</p></div><span class="sp"></span><a class="btn li" href="index.html#hocphi" style="padding:14px 20px"><i class="fa-solid fa-coins"></i> Mở Học phí</a></div>' +
    '<div class="grid g2" style="margin-top:18px">' +
    '<div class="card rise-me" style="background:var(--butter);margin:0;padding:18px"><img src="teacher/img-tuition.webp" alt="" loading="lazy" style="width:100%;border-radius:18px;display:block;box-shadow:0 14px 30px -20px rgba(31,31,39,.5)"><h3 style="margin-top:14px">Ghi buổi bằng 1 chạm</h3><p class="sm" style="margin:4px 0 0;color:var(--mut2)">Chọn học sinh, bấm Ghi buổi học. Cuối tháng tự cộng số buổi và tiền.</p></div>' +
    '<div class="card rise-me" style="background:var(--mint);margin:0;padding:18px"><img src="teacher/img-bill.webp" alt="" loading="lazy" style="width:100%;max-height:330px;object-fit:cover;object-position:top;border-radius:18px;display:block;box-shadow:0 14px 30px -20px rgba(31,31,39,.5)"><h3 style="margin-top:14px">Xuất phiếu ảnh hoặc PDF</h3><p class="sm" style="margin:4px 0 0;color:var(--mut2)">Liệt kê từng buổi, có mã QR chuyển đúng số tiền. Gửi Zalo cho phụ huynh.</p></div></div>';
}
function paneReader() {
  const T = [['img-reader-upload', 'Mở sách PDF', 'Kéo thả file, mở ngay. Sách không bị đăng lên web.', 'var(--peach)'],
    ['img-reader-ai', 'Bút AI', 'Khoanh một đoạn: dịch, giải thích, gợi ý đáp án.', 'var(--lilac-l)'],
    ['img-reader-note', 'Ghi chú lên trang', 'Viết, khoanh, tô sáng như sách giấy.', 'var(--butter)'],
    ['img-reader-audio', 'File nghe kèm sách', 'Vừa xem trang vừa phát audio cho cả lớp.', 'var(--sky)']];
  $('#pane').innerHTML = '<div class="page-h"><div><h1>Trình đọc sách</h1><p>Soạn bài và dạy trên lớp với sách PDF của bạn.</p></div><span class="sp"></span><a class="btn li" href="mindset0/docsach.html" target="_blank" rel="noopener" style="padding:14px 20px"><i class="fa-solid fa-book-open"></i> Mở Trình đọc sách</a></div>' +
    '<div class="grid g2" style="margin-top:18px">' + T.map(t => '<div class="card rise-me" style="background:' + t[3] + ';margin:0;padding:18px"><img src="teacher/' + t[0] + '.webp" alt="" loading="lazy" style="width:100%;border-radius:18px;display:block;box-shadow:0 14px 30px -20px rgba(31,31,39,.5)"><h3 style="margin-top:14px">' + t[1] + '</h3><p class="mut sm" style="margin:4px 0 0;color:var(--mut2)">' + t[2] + '</p></div>').join('') + '</div>';
}

/* ============ ADMIN: CẤP GÓI ============ */
async function paneAdmin() {
  $('#pane').innerHTML = '<div class="page-h"><div><h1>Cấp gói giáo viên</h1><p>Dùng khi giáo viên chuyển khoản tay hoặc được tặng gói.</p></div></div><div class="card">' +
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
function startDemoStudent() {
  const now = Date.now();
  S.user = { uid: 'hs', displayName: 'Nguyễn Minh Anh', email: 'minhanh@gmail.com', photoURL: '' };
  S.me = { uid: 'hs', role: 'user', name: 'Nguyễn Minh Anh', viaT: { tid: 'demo', cid: 'K7M2QX', tier: 'astra', until: now + 52 * DAY, tname: 'Cô Lan', cname: 'IELTS 6.5 · Tối 2-4-6' } };
  const A = (o) => Object.assign({ id: 'x' + Math.random().toString(36).slice(2, 7), teacherId: 'demo', classId: 'K7M2QX' }, o);
  S.sasg = [
    A({ title: 'Orange Test 15 - Test 2 - Cả đề', kind: 'reading', link: 'reading/cam15/test2.html?assignmentId=x&scope=all', createdAt: now - DAY, deadlineAt: now + 1 * DAY }),
    A({ title: 'Part 2+3 · Describe a person you know who successfully achieved something difficult', kind: 'speaking', packageId: 'fc2026q3_p23_01', createdAt: now - 2 * DAY, deadlineAt: now + 3 * DAY, doneCount: 2, totalCount: 6, status: 'assigned' }),
    A({ title: 'IELTS Speaking 6.0 · Buổi 05: Describe a place', kind: 'manual', link: 'khoahoc/speaking6/buoi-05.html', course: { k: 'speaking6', n: 5 }, lp: { stats: { pct: 40, done: 8, total: 20, correct: 6 } }, createdAt: now - 3 * DAY, deadlineAt: now + 5 * DAY }),
    A({ title: 'Task 2 · 10/10 · Thảo luận 2 quan điểm', kind: 'writing', status: 'assigned', createdAt: now - 4 * DAY, deadlineAt: now - DAY }),
    A({ title: 'Night Listening 3 · Test 1 - Section 2', kind: 'listening', link: 'x', completed: true, percent: 85, createdAt: now - 6 * DAY, completedAt: now - 5 * DAY, deadlineAt: now - 4 * DAY }),
    A({ title: 'Task 1 · 03/10 · Biểu đồ cột', kind: 'writing', status: 'submitted', submittedAt: now - 3 * DAY, ai: { overall: 6.5 }, tNote: 'Phần overview rõ. Đoạn 2 cần so sánh số liệu nhiều hơn.', tNoteSeen: false, createdAt: now - 7 * DAY, deadlineAt: now - 5 * DAY }),
    A({ title: 'Từ vựng Unit 3 · Environment', kind: 'vocab', vocabList: new Array(20).fill({}), completedIndices: new Array(20).fill(0), createdAt: now - 9 * DAY, completedAt: now - 8 * DAY, deadlineAt: now - 7 * DAY })
  ];
  $('#who').innerHTML = '<span class="tag gold" style="margin-right:4px">Bản xem thử</span>' + avatar({ name: 'Minh Anh' }) + '<span class="nm">Minh Anh</span>';
  drawStudent();
}
function startDemo() {
  const now = Date.now(), N = ['Minh Anh', 'Gia Huy', 'Bảo Ngọc', 'Đức Minh', 'Khánh Linh', 'Tuấn Kiệt', 'Hà My', 'Quốc Bảo', 'Thảo Vy', 'Nhật Nam', 'Phương Anh', 'Hoàng Long'];
  S.user = { uid: 'demo', displayName: 'Cô Lan', email: 'colan.ielts@gmail.com', photoURL: '' };
  S.me = { uid: 'demo', role: 'teacher', name: 'Cô Lan', tPlan: { tier: 'astra', seats: 30, until: now + 52 * DAY } };
  S.roster = {}; N.forEach((n, i) => { S.roster['s' + i] = { id: 's' + i, name: n, email: n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, '') + '@gmail.com', lastStudy: now - (i === 6 || i === 10 ? 7 : i % 3) * DAY }; });
  S.classes = [{ id: 'K7M2QX', name: 'IELTS 6.5 · Tối 2-4-6', studentIds: ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'], createdAt: now - 40 * DAY }, { id: 'P3TR8W', name: 'Giao tiếp · Cuối tuần', studentIds: ['s8', 's9', 's10', 's11'], createdAt: now - 20 * DAY }];
  S.cls = 'K7M2QX';
  const B = [
    { t: 'Orange Test 15 - Test 2 - Passage 1', k: 'reading', d: 1, dl: 2 },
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
    if (b.k === 'manual') { a.link = 'khoahoc/speaking6/buoi-05.html'; a.course = { k: 'speaking6', n: 5 }; a.completed = false; a.lp = s2 === 'ok' ? { stats: { pct: 100, done: 24, total: 24, correct: 20, score: 83 }, lastSection: '', completedAt: now - 3 * DAY, updatedAt: now - 3 * DAY } : s2 === 'mid' || s2 === 'bad' ? { stats: { pct: 46, done: 11, total: 24, correct: 9, score: 82 }, lastSection: 'markers', updatedAt: now - 5 * 3600e3 } : null; }
    if (doneOf(a)) a.completedAt = Math.min(now - 20 * 6e4, a.createdAt + ((si * 7 + bi * 3) % 30 + 2) * 3600e3);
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
