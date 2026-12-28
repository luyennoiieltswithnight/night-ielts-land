/**
 * NIGHT IELTS — Thanh toán tự động (SePay → web)
 * Học sinh chuyển khoản với nội dung = mã đơn (NIxxxxxxxx, tạo trên web, lưu ở payOrders/<mã>).
 * SePay thấy tiền vào tài khoản MB → gọi webhook này → đủ tiền thì:
 *   - đơn khoá học  : users/<uid>.buys.<khoá> = (hạn cũ hoặc hôm nay) + 30 ngày
 *   - đơn gói Pro/Astra: users/<uid>.role='pro', tier, proUntil + số tháng
 * Mọi giao dịch tiền vào đều ghi ở payments/<id SePay> (matched=true/false) để thầy đối soát.
 *
 * KHO KEY AI (từ 11/2026): thầy nạp sẵn nhiều key Groq vào kho (trang chủ → 👑 Tài khoản → Cài đặt → Kho key AI).
 * Ai lên Pro / Astra mà chưa có key riêng → máy chủ tự lấy 1 key trống trong kho ghi vào users/<uid>.groqKey:
 *   - ngay khi SePay báo đã nhận tiền (webhook bên dưới);
 *   - khi thầy duyệt tay / đổi vai trò sang Pro, Astra trong bảng Tài khoản;
 *   - khi tài khoản Pro / Astra chưa có key mở web (trang tự xin key, action "claim").
 * Kho key lưu trong Thuộc tính tập lệnh KEY_POOL của chính project này — không nằm trong Firestore,
 * nên học sinh không đọc được. Trang web nói chuyện với máy chủ bằng idToken đăng nhập; thao tác kho
 * chỉ tài khoản role = 'admin' làm được.
 * Sau khi dán bản Code.gs mới: Triển khai → Quản lý triển khai → ✏️ → Phiên bản mới (giữ nguyên URL),
 * rồi dán URL …/exec vào trang chủ → 👑 Tài khoản → Cài đặt → "Link máy chủ thanh toán" → Lưu.
 *
 * CÀI ĐẶT (1 lần):
 *  1. script.google.com → Dự án mới → dán Code.gs này + appsscript.json (Cài đặt dự án → hiện tệp kê khai).
 *  2. Đổi SECRET bên dưới thành chuỗi bí mật bất kỳ (vd. 20 ký tự ngẫu nhiên).
 *  3. Chạy hàm test() một lần → Cho phép (cần tài khoản Google là chủ dự án Firebase night-ielts-land).
 *  4. Triển khai → Tùy chọn triển khai mới → Ứng dụng web · Thực thi: Tôi · Truy cập: Bất kỳ ai → Triển khai.
 *  5. SePay → Tích hợp WebHooks → Thêm: URL = <URL ứng dụng web>?key=<SECRET>, Sự kiện: Có tiền vào,
 *     Kiểu chứng thực: Không cần, Content-type: application/json → Lưu.
 *  6. Firebase Console → Firestore → Rules: thêm 'buys' vào danh sách khoá học sinh KHÔNG được tự sửa
 *     trong khối users (…hasAny(['role', 'proUntil', 'courses', 'buys', 'tier'])) và thêm:
 *
 *   match /payOrders/{code} {          // đơn mua: học sinh tạo đơn của mình, chỉ máy chủ / thầy đổi trạng thái
 *     allow read: if isAdmin() || (signedIn() && resource.data.uid == request.auth.uid);
 *     allow create: if signedIn() && request.resource.data.uid == request.auth.uid
 *                   && request.resource.data.status == 'pending';
 *     allow update, delete: if isAdmin();
 *   }
 *   match /payments/{id} {             // nhật ký tiền vào (máy chủ ghi), thầy xem
 *     allow read, write: if isAdmin();
 *   }
 */
const PROJECT_ID = 'night-ielts-land';
const FIREBASE_WEB_KEY = 'AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8';   // khoá web công khai của Firebase (không phải bí mật)
const SECRET = 'DOI-THANH-CHUOI-BI-MAT';
const DAY = 86400000, MONTH = 30 * DAY;
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (e && e.parameter && e.parameter.key === SECRET) return out(handle(body));   // SePay webhook
    if (body && body.action) return out(api(body));                                  // trang web (kho key AI)
    return out({ success: false, error: 'forbidden' });
  } catch (err) {
    console.error(err);
    return out({ success: false, error: String(err && err.message || err) });
  }
}
function doGet() { return out({ ok: true, service: 'night-ielts-thanh-toan' }); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function handle(tx) {
  if (tx.transferType && tx.transferType !== 'in') return { success: true, skip: 'out' };
  const id = String(tx.id || tx.referenceCode || Date.now());
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (getDoc('payments/' + id)) return { success: true, dup: true };
    const amount = Number(tx.transferAmount || 0);
    const text = String((tx.code || '') + ' ' + (tx.content || '') + ' ' + (tx.description || '')).toUpperCase().replace(/[^A-Z0-9]/g, ' ');
    const cands = [];
    [text, text.replace(/\s+/g, '')].forEach(t => { const re = /NI([A-HJ-NP-Z2-9]{8})/g; let x; while ((x = re.exec(t))) { cands.push('NI' + x[1]); re.lastIndex = x.index + 1; } });
    const log = { id: id, amount: amount, content: String(tx.content || ''), account: String(tx.accountNumber || ''), gateway: String(tx.gateway || ''),
      at: Date.now(), txDate: String(tx.transactionDate || ''), matched: false };
    if (!cands.length) { log.note = 'không thấy mã đơn'; setDoc('payments/' + id, log); return { success: true, matched: false }; }
    let code = cands[0], order = null;
    for (const c of [...new Set(cands)].slice(0, 6)) { const d = getDoc('payOrders/' + c); if (d) { code = c; order = d; break; } }
    log.code = code;
    if (!order) { log.note = 'mã đơn không tồn tại'; setDoc('payments/' + id, log); return { success: true, matched: false }; }
    log.uid = order.uid;
    if (amount < Number(order.amount || 0)) { log.note = 'thiếu tiền (cần ' + order.amount + ')'; setDoc('payments/' + id, log); return { success: true, matched: false }; }
    const user = getDoc('users/' + order.uid) || {};
    const now = Date.now();
    if (order.kind === 'course' && order.course) {
      const buys = user.buys || {};
      const base = Math.max(now, Number(buys[order.course]) || 0);
      const until = base + MONTH;
      patchDoc('users/' + order.uid, { ['buys.' + order.course]: until }, ['buys.' + order.course]);
      log.result = 'khoá ' + order.course + ' đến ' + new Date(until).toISOString().slice(0, 10);
    } else if (order.kind === 'plan' && order.plan) {
      const role = user.role || 'user';
      if (role === 'admin' || role === 'student') { log.note = 'tài khoản ' + role + ' — không đổi gói'; }
      else if (!PLAN_P1_[order.plan]) { log.note = 'gói không rõ: ' + order.plan; }
      else if (amount < Math.round(planPrice_(order.plan, order.months) * 0.8)) { log.note = 'số tiền quá thấp so với giá gói (cần ' + planPrice_(order.plan, order.months) + ')'; setDoc('payments/' + id, log); return { success: true, matched: false }; }
      else {
        // 14/12: đổi gói công bằng — ngày còn lại của gói cũ quy ra tiền theo giá 1 tháng rồi đổi sang gói mới;
        // đang có gói cao hơn thì giữ gói đó và quy tiền gói vừa mua ra thêm ngày. Gói lẻ Speaking / Writing chỉ bán 1 tháng.
        const r = planAfter_(user, order.plan, order.months, now);
        patchDoc('users/' + order.uid, { role: (user.role || 'user') === 'teacher' ? 'teacher' : 'pro', tier: r.tier, proUntil: r.until }, ['role', 'tier', 'proUntil']);
        log.result = 'gói ' + r.tier + ' đến ' + new Date(r.until).toISOString().slice(0, 10) + (r.tier !== order.plan ? ' (giữ gói cao hơn)' : '');
        if (!user.groqKey && !PLAN_SKILL_[r.tier]) {
          try { const k = assignKey_(order.uid, user.email || ''); log.key = k ? 'đã cấp key AI từ kho' : 'KHO KEY TRỐNG — chưa cấp key'; }
          catch (x) { log.key = 'lỗi cấp key: ' + String(x && x.message || x).slice(0, 120); }
        }
      }
    } else if (order.kind === 'teacher') {      // gói giáo viên (12/12)
      const need = teacherPrice_(order.tier, order.seats, order.months);
      if (!need || amount < need) { log.note = 'gói giáo viên: thiếu tiền (cần ' + need + ')'; setDoc('payments/' + id, log); return { success: true, matched: false }; }
      if ((user.role || 'user') === 'admin') { log.note = 'tài khoản admin — không đổi gói'; }
      else {
        const r = grantTeacher_(order.uid, order.tier, order.seats, order.months);
        log.result = 'gói giáo viên ' + r.tier + ' ' + r.seats + ' HS đến ' + new Date(r.until).toISOString().slice(0, 10);
      }
    }
    patchDoc('payOrders/' + code, { status: 'paid', paidAt: now, paidAmount: amount, txId: id }, ['status', 'paidAt', 'paidAmount', 'txId']);
    log.matched = true;
    setDoc('payments/' + id, log);
    return { success: true, matched: true };
  } finally { lock.releaseLock(); }
}

// ===================== KHO KEY AI =====================
/* KEY_POOL = [{ k: 'gsk_…', uid: '' | '<uid được cấp>', email, at }] */
function loadPool_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('KEY_POOL') || '[]'); } catch (x) { return []; } }
function savePool_(p) { PropertiesService.getScriptProperties().setProperty('KEY_POOL', JSON.stringify(p)); }
function mask_(k) { k = String(k || ''); return k.slice(0, 8) + '…' + k.slice(-4); }
/* 28/12: giá Pro đang bán là 49k / 129k / 229k, lưu ở publicSettings/main.plans.pro (hàm planPrice_ đọc ở đó trước). Số 59k dưới đây chỉ là dự phòng của bản đang chạy. */
/* 14/12: giá gói (khớp PLAN_DEF trong night-plan.js; giáo viên chỉnh giá trong Cài đặt thì đọc từ publicSettings/main.plans) */
const PLAN_P1_ = { speaking: 39000, writing: 39000, pro: 59000, astra: 79000 };
const PLAN_PRICES_ = { pro: { 1: 59000, 3: 155000, 6: 275000 }, astra: { 1: 79000, 3: 199000, 6: 359000 }, speaking: { 1: 39000 }, writing: { 1: 39000 } };
const PLAN_SKILL_ = { speaking: 1, writing: 1 };
const PLAN_RANK_ = { speaking: 1, writing: 1, pro: 2, astra: 3 };
let PLAN_SET_ = null;
function planPrice_(plan, months) {
  months = PLAN_SKILL_[plan] ? 1 : (Number(months) || 1);
  if (PLAN_SET_ === null) { try { const s = getDoc('publicSettings/main') || {}; PLAN_SET_ = s.plans || {}; } catch (x) { PLAN_SET_ = {}; } }
  const o = PLAN_SET_[plan] && Number(PLAN_SET_[plan][months]);
  return o > 0 ? o : ((PLAN_PRICES_[plan] || {})[months] || PLAN_P1_[plan] * months);
}
function planAfter_(u, plan, months, now) {
  const add = (PLAN_SKILL_[plan] ? 1 : (Number(months) || 1)) * MONTH;
  const cur = (u.role === 'pro' || u.role === 'teacher') && Number(u.proUntil) > now ? (PLAN_P1_[u.tier] ? u.tier : 'astra') : '';
  if (!cur || cur === plan) return { tier: plan, until: Math.max(now, Number(u.proUntil) || 0) + add };
  const v = t => planPrice_(t, 1);
  if (PLAN_RANK_[cur] > PLAN_RANK_[plan]) return { tier: cur, until: Number(u.proUntil) + Math.round(add * v(plan) / v(cur)) };
  return { tier: plan, until: now + Math.round((Number(u.proUntil) - now) * v(cur) / v(plan)) + add };
}
function paidActive_(u) { return !!u && (u.role === 'pro' && Number(u.proUntil) > Date.now()); }
/* Cấp key cho uid (gọi khi đã giữ khoá LockService). Đã từng được cấp thì trả lại đúng key cũ. */
function assignKey_(uid, email) {
  const pool = loadPool_();
  let e = pool.filter(x => x.uid === uid)[0];
  if (!e) { e = pool.filter(x => !x.uid)[0]; if (!e) return null; e.uid = uid; e.email = email || ''; e.at = Date.now(); savePool_(pool); }
  patchDoc('users/' + uid, { groqKey: e.k }, ['groqKey']);
  return e.k;
}
function verifyTok_(tok) {
  if (!tok || typeof tok !== 'string') return null;
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FIREBASE_WEB_KEY, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: tok }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const u = (JSON.parse(r.getContentText()).users || [])[0];
  return u && u.localId ? { uid: u.localId, email: u.email || '' } : null;
}
function poolView_() {
  const pool = loadPool_();
  return { ok: true, free: pool.filter(x => !x.uid).length, total: pool.length,
    pool: pool.map((x, i) => ({ i: i, key: mask_(x.k), uid: x.uid || '', email: x.email || '', at: x.at || 0 })) };
}
function api(req) {
  const who = verifyTok_(req.idToken);
  if (!who) return { error: 'Phiên đăng nhập hết hạn, tải lại trang rồi thử lại.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const me = getDoc('users/' + who.uid) || {};
    if (req.action === 'claim') {               // Pro / Astra tự xin key khi mở web
      if (!paidActive_(me)) return { ok: false, error: 'not_paid' };
      if (me.groqKey) return { ok: true, key: me.groqKey };
      const k = assignKey_(who.uid, me.email || who.email);
      return k ? { ok: true, key: k } : { ok: false, empty: true };
    }
    if (/^t[A-Z]/.test(req.action || '')) return teacherApi_(req, who, me);
    if (me.role !== 'admin') return { error: 'forbidden' };
    if (req.action === 'poolList') return poolView_();
    if (req.action === 'poolAdd') {
      const pool = loadPool_(), have = {}; pool.forEach(x => have[x.k] = 1);
      let added = 0;
      String(req.keys || '').split(/[\s,;]+/).forEach(k => { if (/^gsk_[A-Za-z0-9]{20,}$/.test(k) && !have[k]) { pool.push({ k: k, uid: '', email: '', at: 0 }); have[k] = 1; added++; } });
      savePool_(pool);
      const v = poolView_(); v.added = added; return v;
    }
    if (req.action === 'poolDelete') {          // chỉ xoá được key chưa cấp cho ai
      const pool = loadPool_(), i = Number(req.i);
      if (pool[i] && !pool[i].uid) { pool.splice(i, 1); savePool_(pool); }
      return poolView_();
    }
    if (req.action === 'assign') {              // thầy vừa cho 1 tài khoản lên Pro / Astra
      const u = getDoc('users/' + req.uid);
      if (!u) return { error: 'Không thấy tài khoản.' };
      if (u.groqKey) return { ok: true, key: u.groqKey, had: true };
      const k = assignKey_(req.uid, u.email || '');
      return k ? { ok: true, key: k } : { ok: false, empty: true };
    }
    if (req.action === 'reclaim') {             // thu hồi key của tài khoản hết hạn quá 30 ngày → trả về kho
      const pool = loadPool_(); let n = 0;
      pool.forEach(x => {
        if (!x.uid) return;
        const u = getDoc('users/' + x.uid) || {};
        const expired = !(u.role === 'pro') || Number(u.proUntil || 0) < Date.now() - 30 * DAY;
        if (u.role === 'admin' || u.role === 'student' || !expired) return;
        if (u.groqKey === x.k) patchDoc('users/' + x.uid, { groqKey: '' }, ['groqKey']);
        x.uid = ''; x.email = ''; x.at = 0; n++;
      });
      savePool_(pool);
      const v = poolView_(); v.reclaimed = n; return v;
    }
    return { error: 'unknown action' };
  } finally { lock.releaseLock(); }
}


// ===================== GÓI GIÁO VIÊN (12/12) =====================
/* users/<giáo viên>: role 'teacher', tPlan { tier: 'pro'|'astra', seats, until }
   tClasses/<mã lớp 6 ký tự>: { ownerId, ownerName, name, studentIds[], createdAt }
   users/<học sinh trong lớp>: viaT { tid, cid, tier, until, tname }, teacherIds[]  (chỉ máy chủ ghi — luật Firestore khoá)
   Học sinh được dùng như Pro (tier 'pro') hoặc Astra (tier 'astra') tới đúng ngày hết hạn gói của giáo viên. */
/* Giá do MÁY CHỦ tự tính (không tin số tiền ghi trong đơn) — khớp TEACHER_PRICES trong night-plan.js */
const T_PRICE = {
  pro:   { 15: { 1: 250000, 3: 690000, 6: 1290000 }, 30: { 1: 450000, 3: 1250000, 6: 2390000 }, 60: { 1: 790000, 3: 2190000, 6: 4190000 } },
  astra: { 15: { 1: 390000, 3: 1050000, 6: 1890000 }, 30: { 1: 690000, 3: 1860000, 6: 3290000 }, 60: { 1: 1190000, 3: 3190000, 6: 5690000 } }
};
const T_EXTRA = { pro: 12000, astra: 20000 };     // mỗi học sinh vượt 60, mỗi tháng
function teacherPrice_(tier, seats, months) {
  tier = tier === 'astra' ? 'astra' : 'pro'; seats = Number(seats) || 0; months = Number(months) || 0;
  if ([1, 3, 6].indexOf(months) < 0) return 0;
  if (seats === 15 || seats === 30 || seats === 60) return T_PRICE[tier][seats][months];
  if (seats > 60 && seats <= 500) return T_PRICE[tier][60][months] + (seats - 60) * T_EXTRA[tier] * months;
  return 0;
}
function teacherOk_(u) { return !!u && ((u.role === 'teacher' && u.tPlan && Number(u.tPlan.until) > Date.now()) || u.role === 'admin'); }
function teacherPlan_(u) { return u.role === 'admin' ? { tier: 'astra', seats: 9999, until: Date.now() + 3650 * DAY } : (u.tPlan || {}); }
function grantTeacher_(uid, tier, seats, months) {
  const u = getDoc('users/' + uid) || {}, now = Date.now(), old = u.tPlan || {};
  tier = tier === 'astra' ? 'astra' : 'pro'; seats = Math.max(1, Number(seats) || 15); months = Math.max(1, Number(months) || 1);
  const base = Math.max(now, Number(old.until) || 0);
  const plan = { tier: tier, seats: seats, until: base + months * MONTH };
  patchDoc('users/' + uid, { role: u.role === 'admin' ? 'admin' : 'teacher', tPlan: plan }, ['role', 'tPlan']);
  syncTeacher_(uid);
  return plan;
}
function runQuery_(col, field, op, value) {
  const body = { structuredQuery: { from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op: op, value: toValue(value) } }, limit: 500 } };
  const r = UrlFetchApp.fetch(FS + ':runQuery', { method: 'post', contentType: 'application/json', headers: headers(), muteHttpExceptions: true, payload: JSON.stringify(body) });
  if (r.getResponseCode() !== 200) throw new Error('Truy vấn ' + col + ' lỗi: ' + r.getContentText().slice(0, 200));
  return JSON.parse(r.getContentText()).filter(x => x.document).map(x => { const o = fromFields(x.document.fields || {}); o.id = x.document.name.split('/').pop(); return o; });
}
function classesOf_(tid) { return runQuery_('tClasses', 'ownerId', 'EQUAL', tid); }
/* Cập nhật quyền của mọi học sinh theo gói hiện tại của giáo viên (gia hạn / đổi Pro ↔ Astra) */
function syncTeacher_(tid) {
  const t = getDoc('users/' + tid) || {}, plan = teacherPlan_(t), name = t.name || t.email || 'Giáo viên';
  classesOf_(tid).forEach(c => (c.studentIds || []).forEach(sid => {
    patchDoc('users/' + sid, { viaT: { tid: tid, cid: c.id, tier: plan.tier || 'pro', until: Number(plan.until) || 0, tname: name, cname: c.name || '' } }, ['viaT']);
  }));
}
function newCode_() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let k = 0; k < 8; k++) { let c = ''; for (let i = 0; i < 6; i++) c += A[Math.floor(Math.random() * A.length)]; if (!getDoc('tClasses/' + c)) return c; }
  throw new Error('Không tạo được mã lớp, thử lại.');
}
function teacherApi_(req, who, me) {
  const now = Date.now();
  if (req.action === 'tJoin') {                       // học sinh nhập mã lớp
    const code = String(req.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const c = code && getDoc('tClasses/' + code);
    if (!c) return { error: 'Mã lớp không đúng. Kiểm tra lại với giáo viên nhé.' };
    if (c.ownerId === who.uid) return { error: 'Đây là lớp của chính bạn.' };
    if (me.role === 'admin' || me.role === 'teacher') return { error: 'Tài khoản giáo viên không vào lớp như học sinh được.' };
    const t = getDoc('users/' + c.ownerId) || {};
    if (!teacherOk_(t)) return { error: 'Gói giáo viên của lớp này đã hết hạn. Nhắn giáo viên gia hạn nhé.' };
    const ids = c.studentIds || [];
    if (ids.indexOf(who.uid) < 0) {
      const plan = teacherPlan_(t);
      const used = classesOf_(c.ownerId).reduce((a, x) => a + (x.studentIds || []).length, 0);
      if (used >= Number(plan.seats || 0)) return { error: 'Lớp đã đủ chỗ (' + plan.seats + ' học sinh). Nhắn giáo viên mở thêm chỗ nhé.' };
      // đang ở lớp của giáo viên khác -> rời lớp cũ
      if (me.viaT && me.viaT.cid && me.viaT.cid !== code) { const oc = getDoc('tClasses/' + me.viaT.cid); if (oc) patchDoc('tClasses/' + me.viaT.cid, { studentIds: (oc.studentIds || []).filter(x => x !== who.uid) }, ['studentIds']); }
      ids.push(who.uid);
      patchDoc('tClasses/' + code, { studentIds: ids }, ['studentIds']);
      const tids = (me.teacherIds || []).filter(x => x !== c.ownerId).concat([c.ownerId]);
      patchDoc('users/' + who.uid, { viaT: { tid: c.ownerId, cid: code, tier: plan.tier || 'pro', until: Number(plan.until) || 0, tname: t.name || t.email || 'Giáo viên', cname: c.name || '' }, teacherIds: tids }, ['viaT', 'teacherIds']);
    }
    return { ok: true, cls: { id: code, name: c.name || '', teacher: t.name || '' } };
  }
  if (req.action === 'tLeave') {                      // học sinh tự rời lớp
    const v = me.viaT || {};
    if (v.cid) { const c = getDoc('tClasses/' + v.cid); if (c) patchDoc('tClasses/' + v.cid, { studentIds: (c.studentIds || []).filter(x => x !== who.uid) }, ['studentIds']); }
    patchDoc('users/' + who.uid, { viaT: null, teacherIds: (me.teacherIds || []).filter(x => x !== v.tid) }, ['viaT', 'teacherIds']);
    return { ok: true };
  }
  // ---- từ đây: chỉ giáo viên còn hạn (hoặc admin) ----
  if (!teacherOk_(me)) return { error: 'Cần gói Giáo viên còn hạn.' };
  const plan = teacherPlan_(me);
  const mine = cid => { const c = getDoc('tClasses/' + cid); if (!c || (c.ownerId !== who.uid && me.role !== 'admin')) throw new Error('Không phải lớp của bạn.'); return c; };
  if (req.action === 'tCreateClass') {
    const list = classesOf_(who.uid);
    if (list.length >= 20) return { error: 'Tối đa 20 lớp.' };
    const code = newCode_(), name = String(req.name || 'Lớp mới').slice(0, 60);
    setDoc('tClasses/' + code, { ownerId: who.uid, ownerName: me.name || me.email || '', name: name, studentIds: [], createdAt: now });
    return { ok: true, id: code };
  }
  if (req.action === 'tRenameClass') { mine(req.cid); patchDoc('tClasses/' + req.cid, { name: String(req.name || '').slice(0, 60) }, ['name']); syncTeacher_(who.uid); return { ok: true }; }
  if (req.action === 'tRemove') {
    const c = mine(req.cid);
    patchDoc('tClasses/' + req.cid, { studentIds: (c.studentIds || []).filter(x => x !== req.sid) }, ['studentIds']);
    const s = getDoc('users/' + req.sid) || {};
    patchDoc('users/' + req.sid, { viaT: s.viaT && s.viaT.cid === req.cid ? null : (s.viaT || null), teacherIds: (s.teacherIds || []).filter(x => x !== c.ownerId) }, ['viaT', 'teacherIds']);
    return { ok: true };
  }
  if (req.action === 'tDeleteClass') {
    const c = mine(req.cid);
    (c.studentIds || []).forEach(sid => { const s = getDoc('users/' + sid) || {}; patchDoc('users/' + sid, { viaT: s.viaT && s.viaT.cid === req.cid ? null : (s.viaT || null), teacherIds: (s.teacherIds || []).filter(x => x !== c.ownerId) }, ['viaT', 'teacherIds']); });
    UrlFetchApp.fetch(FS + '/tClasses/' + req.cid, { method: 'delete', headers: headers(), muteHttpExceptions: true });
    return { ok: true };
  }
  if (req.action === 'tSync') { syncTeacher_(who.uid); return { ok: true }; }
  if (req.action === 'tGrant') {                      // admin duyệt tay gói giáo viên cho 1 tài khoản
    if (me.role !== 'admin') return { error: 'forbidden' };
    const r = grantTeacher_(req.uid, req.tier, req.seats, req.months);
    return { ok: true, plan: r };
  }
  if (req.action === 'tEnd') {                        // admin huỷ gói giáo viên
    if (me.role !== 'admin') return { error: 'forbidden' };
    const u = getDoc('users/' + req.uid) || {};
    patchDoc('users/' + req.uid, { role: 'user', tPlan: Object.assign({}, u.tPlan || {}, { until: 0 }) }, ['role', 'tPlan']);
    syncTeacher_(req.uid);
    return { ok: true };
  }
  return { error: 'unknown action' };
}

// ===================== FIRESTORE (REST) =====================
function headers() { return { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT_ID }; }
function getDoc(path) {
  const r = UrlFetchApp.fetch(FS + '/' + path, { headers: headers(), muteHttpExceptions: true });
  if (r.getResponseCode() === 404) return null;
  if (r.getResponseCode() !== 200) throw new Error('Đọc ' + path + ' lỗi: ' + r.getContentText().slice(0, 300));
  return fromFields(JSON.parse(r.getContentText()).fields || {});
}
function setDoc(path, obj) { return patchDoc(path, obj, null); }
function patchDoc(path, obj, mask) {
  let fields = {};
  if (mask) {
    // hỗ trợ khoá dạng "buys.tiengtrung"
    Object.keys(obj).forEach(k => {
      const parts = k.split('.'); let cur = fields;
      parts.forEach((p, i) => {
        if (i === parts.length - 1) cur[p] = toValue(obj[k]);
        else { cur[p] = cur[p] || { mapValue: { fields: {} } }; cur = cur[p].mapValue.fields; }
      });
    });
  } else Object.keys(obj).forEach(k => fields[k] = toValue(obj[k]));
  const q = mask ? '?' + mask.map(f => 'updateMask.fieldPaths=' + encodeURIComponent(f.split('.').map(x => /^[A-Za-z_][A-Za-z0-9_]*$/.test(x) ? x : '`' + x + '`').join('.'))).join('&') : '';
  const r = UrlFetchApp.fetch(FS + '/' + path + q, { method: 'patch', contentType: 'application/json', headers: headers(), muteHttpExceptions: true, payload: JSON.stringify({ fields: fields }) });
  if (r.getResponseCode() !== 200) throw new Error('Ghi ' + path + ' lỗi: ' + r.getContentText().slice(0, 300));
}
function toValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } };
  if (typeof v === 'object') { const f = {}; Object.keys(v).forEach(k => f[k] = toValue(v[k])); return { mapValue: { fields: f } }; }
  return { stringValue: String(v) };
}
function fromValue(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('mapValue' in v) return fromFields(v.mapValue.fields || {});
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue);
  return null;
}
function fromFields(f) { const o = {}; Object.keys(f).forEach(k => o[k] = fromValue(f[k])); return o; }

/* Chạy thử 1 lần để cấp quyền + kiểm tra đọc được Firestore */
function test() {
  const s = getDoc('publicSettings/main');
  Logger.log('Đọc Firestore OK. Ngân hàng nhận tiền trên web: %s · %s · %s', s && s.bank, s && s.acc, s && s.holder);
}
