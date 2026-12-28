/**
 * NIGHT IELTS — Thông báo đẩy lên điện thoại học sinh (Firebase Cloud Messaging)
 * Project Apps Script RIÊNG, không đụng tới project gửi mail.
 *
 *  - Mỗi 5 phút: bài mới được giao  → "ting ting" cho học sinh đó.
 *  - Mỗi tối 19:30: còn bài chưa làm → nhắc bài; hết bài → nhắc học 15 phút.
 *  - Đêm thi Chủ nhật (khi admin mở): mời tối hôm trước, nhắc trước 30 phút, báo hạng khi chấm xong.
 *  - Mỗi sáng 9:00: gói Pro / Astra hoặc khoá 39k còn 3 ngày, còn 1 ngày, hoặc vừa hết hạn hôm qua → nhắc gia hạn.
 *
 * Cài đặt: dán file này + appsscript.json, chạy hàm setup() một lần, bấm Cho phép.
 * Kiểm tra: đăng nhập web trên điện thoại bằng Gmail của thầy, bật thông báo, rồi chạy testPush().
 */

const PROJECT_ID = 'night-ielts-land';
const SITE = 'https://nightielts.id.vn/';
const ICON = SITE + 'icons/icon-192.png';
const DAILY_HOUR = 19;      // giờ nhắc mỗi tối (giờ Việt Nam)
const DAILY_MINUTE = 30;
const RENEW_HOUR = 9;        // giờ nhắc gia hạn mỗi sáng
// Night Check-in: mỗi ngày chuông reo 1 lần vào giờ NGẪU NHIÊN trong khoảng này (giờ Việt Nam)
const CHECKIN_PLAN_HOUR = 13;            // lúc 13h script chọn giờ reo của hôm nay
const CHECKIN_FROM = [15, 0], CHECKIN_TO = [21, 15];
const MSG_CHECKIN = [
  ['⏰ NIGHT CHECK-IN!', '15 phút để chụp góc học tập nè. Đúng giờ là có huy hiệu ⚡'],
  ['📸 Chuông check-in reo rồi!', 'Chụp bàn học liền đi, cả lớp đang chờ giữ lửa 🔥'],
  ['🔔 Check-in time con vợ ơi', 'Đang học gì thì chụp cái đó. Trễ là bị gắn nhãn "trễ 😴" đó nha'],
];

// ===================== LỜI NHẮN (sửa thoải mái) =====================
const MSG_NEW = [
  t => ['🔔 Ting ting! Bài mới về nè con vợ', `Night IELTS vừa giao "${t}". Vô làm liền cho nóng hổi nha 🔥`],
  t => ['📚 Bài mới ra lò!', `"${t}" đang chờ bạn đó. Làm xong là thấy mình giỏi liền 😎`],
  t => ['🚀 Nhiệm vụ mới đã mở khoá', `"${t}" — xử gọn trong 15 phút là đẹp nha!`],
];
const MSG_NEW_MANY = n => ['🔔 Ting ting! Có ' + n + ' bài mới nè', 'Night IELTS vừa giao một loạt luôn á. Vô xem lẹ nha con vợ 🫶'];

const MSG_REMIND = [
  n => [`⏰ Ê ê, còn ${n} bài chưa làm á`, 'Để lâu bài nó buồn đó. Vô xử lẹ đi con vợ 😤'],
  n => ['🥺 Bài tập nhớ bạn quá trời', `Còn ${n} bài đang ngồi chờ. 15 phút thôi là xong 1 bài rồi nè!`],
  n => [`📌 Nhắc nhẹ: ${n} bài đang pending`, 'Làm xong rồi đi ngủ cho ngon giấc nha ✨'],
  n => ['👀 Night thấy hết nha', `Còn ${n} bài chưa đụng tới đó. Vô làm 1 bài thôi cũng được mà 😆`],
];

const MSG_NUDGE = [
  ['☕ 15 phút thôi mà', 'Lướt TikTok 15p được thì học IELTS 15p cũng được nha con vợ 😌'],
  ['🌙 Night gọi nè', 'Hôm nay học chưa? 15 phút từ vựng thôi, band tự lên á ✨'],
  ['💪 Mỗi ngày một xíu', 'Hổng cần học nhiều, chỉ cần học đều. Vô làm 1 bài cho vui nha!'],
  ['🎧 Nghe 1 bài trước khi ngủ?', 'Tai quen tiếng Anh là Listening dễ thở hơn nhiều á 😴'],
  ['🔥 Giữ chuỗi học nha', 'Đã học là phải đều, 15 phút hôm nay = điểm đẹp tháng sau 📈'],
  ['📖 Đọc 1 đoạn Reading hông?', 'Đọc chút xíu thôi, não khoẻ ra liền 🧠'],
  ['🫶 Night IELTS tin bạn nè', 'Ngồi xuống 15 phút học thôi, xong rồi đi chơi tiếp!'],
];

// ===================== CÀI ĐẶT =====================
function setup() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('checkNewAssignments').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('dailyNudge').timeBased().atHour(DAILY_HOUR).nearMinute(DAILY_MINUTE).everyDays(1)
    .inTimezone('Asia/Ho_Chi_Minh').create();
  ScriptApp.newTrigger('planCheckin').timeBased().atHour(CHECKIN_PLAN_HOUR).everyDays(1).inTimezone('Asia/Ho_Chi_Minh').create();
  ScriptApp.newTrigger('renewNudge').timeBased().atHour(RENEW_HOUR).nearMinute(0).everyDays(1).inTimezone('Asia/Ho_Chi_Minh').create();
  ScriptApp.newTrigger('adminWatch').timeBased().everyMinutes(15).create();
  PropertiesService.getScriptProperties().setProperty('LAST_CHECK', String(Date.now()));
  Logger.log('Xong! Đã cài lịch: kiểm tra bài mới mỗi 5 phút + nhắc học lúc %s:%s mỗi tối + nhắc gia hạn lúc %s:00 mỗi sáng + báo thầy khi AI hết tiền / dịch vụ sắp đến hạn (15 phút/lần).', DAILY_HOUR, DAILY_MINUTE, RENEW_HOUR);
}

// Gửi thử 1 thông báo tới máy của chính thầy (Gmail đang chạy script này)
function testPush() {
  const me = Session.getEffectiveUser().getEmail();
  const users = listUsers().filter(u => (u.email || '').toLowerCase() === me.toLowerCase());
  if (!users.length || !users[0].tokens.length) {
    Logger.log('Chưa thấy máy nào của %s bật thông báo. Mở web, đăng nhập Gmail này, bấm "Bật luôn" rồi chạy lại nha.', me);
    return;
  }
  const n = pushToUser(users[0], '🎉 Thông báo chạy ngon rồi nè!', 'Học sinh bật thông báo là nhận được y như vầy luôn 😎', SITE);
  Logger.log('Đã gửi tới %s máy.', n);
}

// ===================== BÀI MỚI (mỗi 5 phút) =====================
/* Tự cài lịch còn thiếu (khỏi phải chạy lại setup() khi thêm việc mới) */
function ensureTriggers_() {
  try {
    const have = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
    if (have.indexOf('renewNudge') < 0) ScriptApp.newTrigger('renewNudge').timeBased().atHour(RENEW_HOUR).nearMinute(0).everyDays(1).inTimezone('Asia/Ho_Chi_Minh').create();
    if (have.indexOf('adminWatch') < 0) { ScriptApp.newTrigger('adminWatch').timeBased().everyMinutes(15).create(); adminWatch(); }
  } catch (e) { Logger.log('ensureTriggers_: ' + e); }
}
function checkNewAssignments() {
  ensureTriggers_();
  try { demThi_(); } catch (e) { Logger.log('demThi_: ' + e); }   // 24/12: Đêm thi Chủ nhật (chỉ chạy khi admin đã mở)
  const props = PropertiesService.getScriptProperties();
  const now = Date.now();
  const last = Number(props.getProperty('LAST_CHECK') || now);
  props.setProperty('LAST_CHECK', String(now));

  const docs = runQuery('assignments', [
    ['createdAt', 'GREATER_THAN', last],
    ['createdAt', 'LESS_THAN_OR_EQUAL', now],
  ], ['studentId', 'title', 'link', 'emailNotify', 'teacherName', 'selfPracticed'])
    .filter(a => a.studentId && a.emailNotify !== false && a.selfPracticed !== true);   // 24/12: bài học viên tự luyện không phải bài được giao, không báo "bài mới"
  // Giáo viên (gói giáo viên) bấm "Nhắc các em chưa làm" -> tReminds/<id> { tid, tname, studentIds[], title, link }
  let reminds = [];
  try { reminds = runQuery('tReminds', [['createdAt', 'GREATER_THAN', last], ['createdAt', 'LESS_THAN_OR_EQUAL', now]], ['tid', 'tname', 'studentIds', 'title', 'link']); } catch (e) { Logger.log('tReminds: ' + e); }
  if (!docs.length && !reminds.length) return;

  const byStudent = groupBy(docs, a => a.studentId);
  // 24/12: chỉ đọc đúng những người cần báo. Trước đây cứ có 1 bài mới là đọc hồ sơ của cả web (3.400 người), mỗi ngày 8–10 lần.
  const can = Object.keys(byStudent).concat.apply(Object.keys(byStudent), reminds.map(r => (r.studentIds || []).slice(0, 200)));
  const users = indexBy(usersByIds_(can), u => u.id);
  reminds.forEach(r => (r.studentIds || []).slice(0, 200).forEach(sid => {
    const u = users[sid];
    if (!u || !u.tokens.length || (u.teacherIds || []).indexOf(r.tid) < 0) return;   // chỉ học sinh đang ở lớp của giáo viên đó
    pushToUser(u, '⏰ ' + (r.tname || 'Giáo viên') + ' nhắc bạn làm bài', r.title ? `"${r.title}" vẫn chưa xong á. Vô làm liền nha!` : 'Bạn còn bài chưa làm. Vô làm liền nha!', absLink(r.link));
  }));
  Object.keys(byStudent).forEach(sid => {
    const u = users[sid];
    if (!u || !u.tokens.length) return;
    const list = byStudent[sid];
    let msg, link;
    if (list.length === 1 && list[0].teacherName) {
      msg = ['🔔 ' + list[0].teacherName + ' vừa giao bài mới', `"${list[0].title || 'Bài mới'}" đang chờ bạn. Vô làm liền nha!`];
      link = absLink(list[0].link);
    } else if (list.length === 1) {
      msg = pick(MSG_NEW)(list[0].title || 'bài mới');
      link = absLink(list[0].link);
    } else {
      msg = MSG_NEW_MANY(list.length);
      link = SITE;
    }
    pushToUser(u, msg[0], msg[1], link);
  });
}

// ===================== NHẮC MỖI TỐI =====================
function dailyNudge() {
  const now = Date.now();
  const tatCa = listUsers(), users = tatCa.filter(u => u.role !== 'admin' && u.tokens.length);
  if (!users.length) return;
  const active = runQuery('assignments', [['expiresAt', 'GREATER_THAN', now]],
    ['studentId', 'kind', 'status', 'link', 'completed', 'vocabList', 'completedIndices'])
    .filter(a => a.studentId && !assignmentDone(a));
  const pending = groupBy(active, a => a.studentId);
  const day = Math.floor(now / 864e5);
  let thi = null;
  try {
    if (demThiKe_(now, now + 2 * 3600e3)) return;                 // tối nay thi: đã có lời nhắc trước 30 phút, khỏi nhắc hai lần
    thi = demThiKe_(now + 18 * 3600e3, now + 30 * 3600e3);        // tối trước đêm thi: lời mời thay cho câu nhắc thường ngày
  } catch (e) { Logger.log('demThiKe_: ' + e); }
  const dk = {}; let soDk = 0;   // ai đã đăng ký đêm thi ngày mai
  if (thi) { try { fsList_('exams/' + thi.id + '/cho').forEach(x => { dk[x.id] = 1; soDk++; }); demThiBaoThay_(tatCa, 'Tối mai có đêm thi, ' + soDk + ' bạn đã đăng ký', 'Máy vừa gửi lời mời cho cả web. Bấm vào xem danh sách.'); } catch (e) { Logger.log('đăng ký thi: ' + e); } }

  users.forEach((u, i) => {
    const n = (pending[u.id] || []).length;
    if (thi) { pushToUser(u, 'Tối mai ' + gioVN_(thi.at) + ': ' + (thi.ten || 'Đêm thi Chủ nhật'), dk[u.id] ? 'Bạn đăng ký rồi. Tối mai vào sớm 5 phút, nhớ đeo tai nghe nha.' : 'Thi chung một đề Listening và Reading, ' + (thi.phut || 60) + ' phút. Đăng ký trước ' + gioVN_(thi.at) + ' tối mai mới vào thi được nha.', DT_LINK); return; }
    const msg = n > 0
      ? MSG_REMIND[(day + i) % MSG_REMIND.length](n)
      : MSG_NUDGE[(day + i) % MSG_NUDGE.length];
    pushToUser(u, msg[0], msg[1], SITE);
  });
}

// Giống hàm assignmentDone() trong index.html
function assignmentDone(d) {
  if (d.kind === 'writing') return d.status === 'submitted' || d.status === 'graded';
  if (d.kind === 'speaking') return d.status === 'completed';
  if (d.link) return d.completed === true;
  const total = (d.vocabList || []).length;
  return total > 0 && (d.completedIndices || []).length >= total;
}

// ===================== GỬI THÔNG BÁO =====================
function pushToUser(u, title, body, link) {
  let sent = 0;
  const bad = [];
  u.tokens.forEach(token => {
    const res = UrlFetchApp.fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`, {
      method: 'post', contentType: 'application/json', headers: authHeaders(), muteHttpExceptions: true,
      payload: JSON.stringify({ message: {
        token: token,
        webpush: {
          notification: { title: title, body: body, icon: ICON, badge: ICON },
          fcm_options: { link: link || SITE },
        },
      } }),
    });
    const code = res.getResponseCode();
    if (code === 200) { sent++; return; }
    const txt = res.getContentText();
    if (code === 404 || /UNREGISTERED|registration-token-not-registered|INVALID_ARGUMENT/.test(txt)) bad.push(token);
    else Logger.log('Lỗi gửi tới %s: %s %s', u.email || u.id, code, txt.slice(0, 300));
  });
  if (bad.length) removeTokens(u, bad);   // máy đã gỡ app / tắt thông báo -> dọn mã cũ
  return sent;
}

function absLink(link) {
  if (!link) return SITE;
  if (/^https?:\/\//.test(link)) return link;
  return SITE + String(link).replace(/^\.?\//, '');
}

// ===================== BÁO CHO THẦY: AI hết tiền + dịch vụ sắp đến hạn =====================
/* Chạy mỗi 15 phút:
   - Hỏi máy chủ AI (?health=1): OpenAI hết tiền / key lỗi → báo ngay (nhắc lại mỗi 6 tiếng tới khi nạp), nạp xong → báo "đã chạy lại".
   - 8 giờ sáng: đọc bảng Chi phí & hoá đơn (payments/__costs) → còn 7, 3, 1 ngày, đến hạn, quá hạn → báo. */
function adminWatch() {
  const P = PropertiesService.getScriptProperties(), now = Date.now();
  let admins = null;
  const send = (title, body, link) => { if (!admins) admins = listUsersFull().filter(u => u.role === 'admin' && u.tokens.length); admins.forEach(u => pushToUser(u, title, body, link)); };
  // 1) Sức khoẻ AI
  try {
    const st = fsGetFields_('publicSettings/main'), url = st && st.aiProxy;
    if (url) {
      const r = UrlFetchApp.fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 'health=1', { muteHttpExceptions: true, followRedirects: true });
      const h = JSON.parse(r.getContentText());
      const was = P.getProperty('AI_ALERT_STATE') || 'ok', last = Number(P.getProperty('AI_ALERT_AT') || 0);
      if (h.state === 'no_credit' && h.hasOpenAI) {
        if (was !== 'no_credit' || now - last > 6 * 3600e3) {
          send('OpenAI hết tiền / lỗi thanh toán', 'AI đang tự chạy bằng Groq / Gemini dự phòng (có thể chậm hơn khi đông người). Nạp tiền OpenAI để chấm nhanh lại như cũ.', 'https://platform.openai.com/settings/organization/billing/overview');
          P.setProperty('AI_ALERT_STATE', 'no_credit'); P.setProperty('AI_ALERT_AT', String(now));
        }
      } else if (was === 'no_credit' && h.state === 'ok') {
        send('OpenAI đã chạy lại bình thường', 'Đã nhận tiền nạp, AI chấm bằng OpenAI như cũ.', SITE);
        P.setProperty('AI_ALERT_STATE', 'ok');
      }
    }
  } catch (e) { Logger.log('adminWatch AI: ' + e); }
  // 2) Dịch vụ trả phí sắp đến hạn — 1 lần/ngày sau 8 giờ sáng
  try {
    const vn = new Date(now + 7 * 3600e3), today = vn.toISOString().slice(0, 10);
    if (vn.getUTCHours() >= 8 && P.getProperty('COST_ALERT_DAY') !== today) {
      P.setProperty('COST_ALERT_DAY', today);
      const doc = fsGetFields_('payments/__costs'), items = (doc && doc.items) || [], lines = [];
      items.forEach(it => {
        if (!it || !it.due) return;
        const d = Math.round((Date.parse(it.due + 'T00:00:00+07:00') - Date.parse(today + 'T00:00:00+07:00')) / 864e5);
        const nm = String(it.name || '').split(' (')[0];
        if (d === 7 || d === 3 || d === 1) lines.push(nm + ' còn ' + d + ' ngày (' + it.due.split('-').reverse().join('/') + ')');
        else if (d === 0) lines.push(nm + ' đến hạn HÔM NAY');
        else if (d < 0 && d >= -7) lines.push(nm + ' đã QUÁ HẠN ' + (-d) + ' ngày');
      });
      if (lines.length) send(lines.length === 1 ? 'Sắp đến hạn: ' + lines[0] : lines.length + ' dịch vụ sắp đến hạn trả tiền', lines.join(' · ') + '. Bấm xem bảng Chi phí.', SITE);
    }
  } catch (e) { Logger.log('adminWatch chi phí: ' + e); }
  try { gopCau_(); } catch (e) { Logger.log('gopCau: ' + e); }   // 26/12: xem bạn khác trả lời (15 phút / lần)
}
function fsGetFields_(path) {
  const r = UrlFetchApp.fetch(FS + '/' + path, { headers: authHeaders(), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  return fromDoc(JSON.parse(r.getContentText()));
}

// ===================== NHẮC GIA HẠN =====================
const COURSE_NAME = { giaotiep: 'Giao tiếp Thực chiến', speaking6: 'IELTS Speaking 6.0', writing: 'IELTS Writing 6.0 → 8.0', chuyende: '25 Chuyên đề', tiengtrung: 'Tiếng Trung Quyển 1' };
let GIAM_20 = false;     // 28/12: gia hạn trước ngày hết gói được giảm 20% (công tắc publicSettings/main.moi.giahan, mặc định mở; khớp RENEW_OFF trong night-plan.js). Chỉ cho gói, không cho khoá lẻ.
function renewMsg(name, left, goi) {
  if (GIAM_20 && goi && left === 7) return ['Còn 7 ngày nữa là hết ' + name, 'Gia hạn trước ngày hết được giảm 20%, ngày mới cộng nối tiếp. Bấm để xem.'];
  if (GIAM_20 && goi && left === 3) return ['Còn 3 ngày nữa là hết ' + name, 'Gia hạn trước ngày hết được giảm 20%, ngày mới cộng nối tiếp.' + (NHIN_LAI ? ' Bấm xem 30 ngày qua bạn lên được gì.' : ' Bấm để gia hạn.')];
  if (GIAM_20 && goi && left === 1) return ['Ngày mai là hết ' + name + ' rồi', 'Hôm nay gia hạn còn được giảm 20%, qua ngày hết là về giá thường nha.'];
  if (left === 3 && NHIN_LAI) return ['Còn 3 ngày nữa là hết ' + name, 'Bấm xem 30 ngày qua bạn lên được gì. Gia hạn sớm thì ngày mới cộng nối tiếp, không mất ngày nào.'];
  if (left === 3) return ['Còn 3 ngày nữa là hết ' + name, 'Gia hạn sớm thì ngày mới được cộng nối tiếp, không mất ngày nào. Bấm để gia hạn.'];
  if (left === 1) return ['Ngày mai là hết ' + name + ' rồi', 'Gia hạn hôm nay để chuỗi học và AI chấm bài không bị ngắt quãng nha.'];
  return [name.charAt(0).toUpperCase() + name.slice(1) + ' đã hết hạn hôm qua', 'Bài và tiến độ của bạn vẫn còn nguyên. Gia hạn là học tiếp ngay.'];
}
let NHIN_LAI = false;   // 24/12: trang "30 ngày qua" đang mở cho học viên (công tắc publicSettings/main.moi.nhinlai) thì mốc 3 ngày dẫn vào trang đó
/* Chạy mỗi sáng: gửi đúng 1 lần ở mốc còn 3 ngày, còn 1 ngày, và 1 ngày sau khi hết hạn */
function renewNudge() {
  const now = Date.now(), DAY = 864e5;
  try { const c = fsGetFields_('publicSettings/main'); NHIN_LAI = !!(c && c.moi && c.moi.nhinlai === true); GIAM_20 = !(c && c.moi && c.moi.giahan === false); } catch (e) {}
  const daysLeft = until => Math.ceil((until - now) / DAY);
  let sent = 0, checked = 0;
  listUsersFull().forEach(u => {
    if (!u.tokens.length || u.role === 'admin' || u.role === 'student') return;
    const items = [];
    if (u.role === 'pro' && u.proUntil) items.push({ name: 'gói ' + ({ pro: 'Pro', speaking: 'Speaking', writing: 'Writing' }[u.tier] || 'Astra'), until: Number(u.proUntil), goi: true });
    const astraOn = u.role === 'pro' && u.tier !== 'pro' && Number(u.proUntil) > now;
    if (!astraOn && u.buys) Object.keys(u.buys).forEach(k => items.push({ name: 'khoá ' + (COURSE_NAME[k] || k), until: Number(u.buys[k]) }));
    const hit = items.map(x => Object.assign(x, { left: daysLeft(x.until) })).filter(x => (x.left === 7 && x.goi && GIAM_20) || x.left === 3 || x.left === 1 || (x.until <= now && x.until > now - DAY));
    if (!hit.length) return;
    checked++;
    const x = hit.sort((a, b) => a.left - b.left)[0];
    const m = renewMsg(x.name, x.until <= now ? -1 : x.left, x.goi);
    sent += pushToUser(u, m[0], m[1], NHIN_LAI && x.until > now && x.left === 3 ? SITE + 'nhin-lai.html' : SITE + '?giahan=1') ? 1 : 0;
  });
  Logger.log('Nhắc gia hạn: %s người đến mốc, gửi được %s', checked, sent);
}
function listUsersFull() {
  const out = [];
  let pageToken = '';
  do {
    const url = FS + '/users?pageSize=300' + ['role', 'email', 'name', 'fcmTokens', 'proUntil', 'tier', 'buys'].map(f => '&mask.fieldPaths=' + f).join('')
      + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
    const res = UrlFetchApp.fetch(url, { headers: authHeaders(), muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('Đọc users lỗi: ' + res.getContentText().slice(0, 500));
    const j = JSON.parse(res.getContentText());
    (j.documents || []).forEach(d => { const u = fromDoc(d); u.tokens = Array.isArray(u.fcmTokens) ? u.fcmTokens.filter(Boolean) : []; out.push(u); });
    pageToken = j.nextPageToken || '';
  } while (pageToken);
  return out;
}

// ===================== FIRESTORE (REST) =====================
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

function authHeaders() {
  return { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT_ID };
}

function runQuery(collection, filters, fields) {
  const f = filters.map(([field, op, val]) => ({ fieldFilter: { field: { fieldPath: field }, op: op, value: { integerValue: String(Math.floor(val)) } } }));
  const where = f.length === 1 ? f[0] : { compositeFilter: { op: 'AND', filters: f } };
  const res = UrlFetchApp.fetch(FS + ':runQuery', {
    method: 'post', contentType: 'application/json', headers: authHeaders(), muteHttpExceptions: true,
    payload: JSON.stringify({ structuredQuery: Object.assign({ from: [{ collectionId: collection }], where: where },
      fields ? { select: { fields: fields.map(x => ({ fieldPath: x })) } } : {}) }),
  });
  if (res.getResponseCode() !== 200) throw new Error('Firestore query lỗi: ' + res.getContentText().slice(0, 500));
  return JSON.parse(res.getContentText()).filter(r => r.document).map(r => fromDoc(r.document));
}

function listUsers() {
  const out = [];
  let pageToken = '';
  do {
    const url = FS + '/users?pageSize=300&mask.fieldPaths=role&mask.fieldPaths=email&mask.fieldPaths=name&mask.fieldPaths=fcmTokens&mask.fieldPaths=teacherIds'
      + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
    const res = UrlFetchApp.fetch(url, { headers: authHeaders(), muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('Đọc users lỗi: ' + res.getContentText().slice(0, 500));
    const j = JSON.parse(res.getContentText());
    (j.documents || []).forEach(d => {
      const u = fromDoc(d);
      u.tokens = Array.isArray(u.fcmTokens) ? u.fcmTokens.filter(Boolean) : [];
      out.push(u);
    });
    pageToken = j.nextPageToken || '';
  } while (pageToken);
  return out;
}

// Đọc hồ sơ của một số người (mỗi lần tối đa 100 mã)
function usersByIds_(ids) {
  const dau = FS.replace(/^https:\/\/[^/]+\/v1\//, '') + '/users/', ds = ids.filter((x, i) => x && ids.indexOf(x) === i), out = [];
  for (let i = 0; i < ds.length; i += 100) {
    const res = UrlFetchApp.fetch(FS + ':batchGet', {
      method: 'post', contentType: 'application/json', headers: authHeaders(), muteHttpExceptions: true,
      payload: JSON.stringify({ documents: ds.slice(i, i + 100).map(id => dau + id), mask: { fieldPaths: ['role', 'email', 'name', 'fcmTokens', 'teacherIds'] } }),
    });
    if (res.getResponseCode() !== 200) throw new Error('Đọc users lỗi: ' + res.getContentText().slice(0, 500));
    JSON.parse(res.getContentText()).filter(r => r.found).forEach(r => { const u = fromDoc(r.found); u.tokens = Array.isArray(u.fcmTokens) ? u.fcmTokens.filter(Boolean) : []; out.push(u); });
  }
  return out;
}

function removeTokens(u, bad) {
  const keep = u.tokens.filter(t => bad.indexOf(t) === -1);
  UrlFetchApp.fetch(FS + '/users/' + encodeURIComponent(u.id) + '?updateMask.fieldPaths=fcmTokens', {
    method: 'patch', contentType: 'application/json', headers: authHeaders(), muteHttpExceptions: true,
    payload: JSON.stringify({ fields: { fcmTokens: { arrayValue: { values: keep.map(t => ({ stringValue: t })) } } } }),
  });
  u.tokens = keep;
}

function fromDoc(d) {
  const o = { id: d.name.split('/').pop() };
  Object.keys(d.fields || {}).forEach(k => { o[k] = fromValue(d.fields[k]); });
  return o;
}

function fromValue(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue);
  if ('mapValue' in v) { const o = {}; Object.keys(v.mapValue.fields || {}).forEach(k => { o[k] = fromValue(v.mapValue.fields[k]); }); return o; }
  return null;
}

// ===================== 26/12: XEM BẠN KHÁC TRẢ LỜI (Speaking, giấu tên) =====================
// Chỉ lấy câu của người đã bấm đồng ý (users/<uid>.gop.ok = true). AI che tên riêng, bỏ câu không phù hợp, rút 1 dòng ý chính.
// cauBanKhac/<mã câu hỏi> { ds:[{i,b,y,t,m,d}] } : web đọc, không có gì chỉ ra người nói.
// cauBanKhacRieng/<uid> { cau:{ <i>: <mã câu hỏi> } } : để gỡ khi người đó đổi ý; cauBanKhacRieng/_cho { L:[...] } : hàng chờ.
const CB_MOT_BAND = 3, CB_TOI_DA = 18, CB_MOT_LAN = 48, CB_CU = 45 * 864e5;
function cbKhoa_(t) {   // phải giống hệt khoa() trong night-bankhac.js
  const s = String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 400); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 'c' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
function cbHoi_(kho, loc, truong) {   // loc: [trường, phép so, giá trị]
  const gt = v => typeof v === 'number' ? { integerValue: String(Math.floor(v)) } : { stringValue: v };
  const r = UrlFetchApp.fetch(FS + ':runQuery', { method: 'post', contentType: 'application/json', headers: authHeaders(), muteHttpExceptions: true, payload: JSON.stringify({ structuredQuery: { from: [{ collectionId: kho }], where: { fieldFilter: { field: { fieldPath: loc[0] }, op: loc[1], value: gt(loc[2]) } }, select: { fields: truong.map(x => ({ fieldPath: x })) }, limit: 3000 } }) });
  if (r.getResponseCode() !== 200) throw new Error('cbHoi ' + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText()).filter(x => x.document).map(x => fromDoc(x.document));
}
function cbDocNhieu_(kho, ids, truong) {
  const goc = FS.replace(/^.*\/v1\//, ''), r = UrlFetchApp.fetch(FS + ':batchGet', { method: 'post', contentType: 'application/json', headers: authHeaders(), muteHttpExceptions: true, payload: JSON.stringify({ documents: ids.map(i => goc + '/' + kho + '/' + i), mask: { fieldPaths: truong } }) });
  if (r.getResponseCode() !== 200) throw new Error('cbDocNhieu ' + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText()).filter(x => x.found).map(x => fromDoc(x.found));
}
const CB_TRUONG = ['studentId', 'kind', 'khach', 'packageId', 'questionText', 'scores.overall', 'sampleAdequacy.level', 'createdAt'];
function gopCau_(thu) {   // thu = true: chỉ chạy với tài khoản giả zz_thu..., không đụng câu của ai, không cần bật công tắc
  const c = fsGetFields_('publicSettings/main'); if (!thu && !(c && c.moi && c.moi.bankhac === true)) return;
  const khoa = LockService.getScriptLock(); if (!khoa.tryLock(1000)) return;
  try {
    const P = PropertiesService.getScriptProperties(), tu = Number(P.getProperty('CB_TU') || 0), bay = Date.now(), T0 = bay;
    const nay = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd'), cd = String(P.getProperty('CB_NGAY') || '').split('|'), daDung = cd[0] === nay ? Number(cd[1]) || 0 : 0;   // tài khoản Google thường chỉ được chạy tự động 90 phút / ngày: món này dùng tối đa 25 phút
    // 1) người vừa đổi ý
    const ng = cbHoi_('users', ['gop.at', 'GREATER_THAN', thu ? 0 : tu], ['gop', 'role']).filter(u => /^zz_thu/.test(u.id) === !!thu), nghi = {};
    let moi = [];
    // acc admin / giáo viên có bài thu của học sinh trong lớp trực tiếp (các em chưa đồng ý) nên không bao giờ lấy
    ng.forEach(u => { if (u.gop && u.gop.ok === true && u.role !== 'admin' && u.role !== 'teacher') moi = moi.concat(cbHoi_('speakingAttempts', ['studentId', 'EQUAL', u.id], CB_TRUONG)); else { nghi[u.id] = 1; cbGoHet_(u.id); } });
    // 2) câu mới của người đang góp
    if (!thu) moi = moi.concat(cbHoi_('speakingAttempts', ['gopLuc', 'GREATER_THAN', tu], CB_TRUONG));
    const cho = thu ? null : fsGetFields_('cauBanKhacRieng/_cho'), da = {};
    let L = ((cho && cho.L) || []).filter(x => !nghi[x.u]); L.forEach(x => { da[x.a] = 1; });
    moi.forEach(a => {
      const b = a.scores && Number(a.scores.overall);
      if (da[a.id] || nghi[a.studentId] || !b || a.kind !== 'attempt' || a.khach || /^my_/.test(a.packageId || '') || !a.questionText || (a.sampleAdequacy && a.sampleAdequacy.level === 'insufficient')) return;
      da[a.id] = 1; L.push({ a: a.id, u: a.studentId, b: b, k: cbKhoa_(a.questionText), l: a.createdAt || 0 });
    });
    // mỗi người 1 câu (mới nhất) cho mỗi câu hỏi; xáo lên để nhiều câu hỏi cùng có câu trả lời
    const mot = {}; L.sort((x, y) => y.l - x.l); L = L.filter(x => { const z = x.u + x.k; if (mot[z]) return false; mot[z] = 1; return true; }).slice(0, 1500);
    L.sort(() => Math.random() - 0.5);
    // 3) lọc bằng AI, mỗi lần tối đa CB_MOT_LAN câu
    const kho = {}, rieng = {}, chon = [], con = [];
    const lay = k => kho[k] || (kho[k] = { ds: ((fsGetFields_('cauBanKhac/' + k) || {}).ds) || [], them: 0 });
    const layR = u => rieng[u] || (rieng[u] = { cau: ((fsGetFields_('cauBanKhacRieng/' + u) || {}).cau) || {} });
    L.forEach(x => {
      if (chon.length >= CB_MOT_LAN || Date.now() - T0 > 120000 || daDung > 1500) { con.push(x); return; }
      const K = lay(x.k), R = layR(x.u);
      if (Object.keys(R.cau).some(i => R.cau[i] === x.k)) return;   // người này đã có câu ở câu hỏi này
      const cung = K.ds.filter(y => y.b === x.b).length + chon.filter(y => y.k === x.k && y.b === x.b).length;
      const cu = K.ds.filter(y => y.b === x.b && bay - y.d > CB_CU).length;
      if (cung - cu >= CB_MOT_BAND || K.ds.length + chon.filter(y => y.k === x.k).length >= CB_TOI_DA + cu) return;   // band này đủ câu mới rồi, khỏi tốn AI
      chon.push(x);
    });
    if (chon.length) {
      const goc = {}; cbDocNhieu_('speakingAttempts', chon.map(x => x.a), ['transcript', 'questionText']).forEach(d => { goc[d.id] = d; });
      const sach = chon.filter(x => { const t = String((goc[x.a] || {}).transcript || '').trim(), n = t.split(/\s+/).length; x.t = t.slice(0, 2600); x.q = String((goc[x.a] || {}).questionText || '').slice(0, 300); return n >= 25 && n <= 450; });
      for (let i = 0; i < sach.length; i += 8) {
        const lo = sach.slice(i, i + 8); let kq = null;
        try { kq = cbLoc_(c.aiProxy, lo.map((x, n) => ({ i: n, q: x.q, t: x.t }))); } catch (e) { Logger.log('cbLoc: ' + e); }
        if (!kq) { lo.forEach(x => con.push({ a: x.a, u: x.u, b: x.b, k: x.k, l: x.l })); continue; }
        kq.forEach(r => {
          const x = lo[r.i]; if (!x || r.ok !== true || x.xong) return; x.xong = 1;
          let t = x.t; (Array.isArray(r.che) ? r.che : []).map(String).filter(s => s.trim().length > 1).sort((p, q) => q.length - p.length).forEach(s => { t = t.split(s).join('[...]'); });
          const id = Utilities.getUuid().replace(/-/g, '').slice(0, 10), K = kho[x.k];
          const o = { i: id, b: x.b, y: String(r.y || '').slice(0, 140), t: t, m: Math.floor(Math.random() * 32), d: Math.floor(bay / 864e5) * 864e5 };
          const cung = K.ds.filter(y => y.b === x.b); if (cung.length >= CB_MOT_BAND) { const bo = cung.sort((p, q) => p.d - q.d)[0]; K.ds = K.ds.filter(y => y !== bo); }
          K.ds.push(o); K.them++; rieng[x.u].cau[id] = x.k; rieng[x.u].them = 1;
        });
      }
      // ghi phần riêng trước: lỡ đứt giữa chừng thì vẫn gỡ được khi người đó đổi ý
      Object.keys(rieng).forEach(u => { if (rieng[u].them) fsPatch_('cauBanKhacRieng/' + u, { cau: rieng[u].cau }); });
      Object.keys(kho).forEach(k => { if (kho[k].them) fsPatch_('cauBanKhac/' + k, { ds: kho[k].ds }); });
      Logger.log('gopCau: xét ' + chon.length + ', thêm ' + Object.keys(kho).reduce((n, k) => n + kho[k].them, 0) + ', chờ ' + con.length);
    }
    if (thu) { console.log('Thử: xét ' + chon.length + ', còn chờ ' + con.length); return; }
    if (con.length || (cho && cho.L && cho.L.length)) fsPatch_('cauBanKhacRieng/_cho', { L: con });
    P.setProperty('CB_TU', String(bay - 60000)); P.setProperty('CB_NGAY', nay + '|' + Math.round(daDung + (Date.now() - T0) / 1000));
  } finally { khoa.releaseLock(); }
}
function cbGoHet_(uid) {
  const r = fsGetFields_('cauBanKhacRieng/' + uid), cau = (r && r.cau) || {}, theo = {};
  Object.keys(cau).forEach(i => { (theo[cau[i]] = theo[cau[i]] || {})[i] = 1; });
  Object.keys(theo).forEach(k => { const d = fsGetFields_('cauBanKhac/' + k); if (d && d.ds) fsPatch_('cauBanKhac/' + k, { ds: d.ds.filter(y => !theo[k][y.i]) }); });
  if (r) fsPatch_('cauBanKhacRieng/' + uid, { cau: {} });
}
// Nhờ máy chủ AI lọc. Chứng minh mình là máy chủ Thông báo: ghi dấu băm của một mã dùng một lần vào publicSettings (chỉ admin / máy chủ ghi được), rồi gửi mã đó.
function cbLoc_(url, cau) {
  const ma = Utilities.getUuid() + Utilities.getUuid(), bam = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, ma));
  fsPatch_('publicSettings/loccau', { h: bam, den: Date.now() + 180000 });
  const r = UrlFetchApp.fetch(url, { method: 'post', contentType: 'text/plain;charset=utf-8', payload: JSON.stringify({ kind: 'loccau', ma: ma, cau: cau }), muteHttpExceptions: true, followRedirects: true });
  const j = JSON.parse(r.getContentText()); if (j.error || !Array.isArray(j.kq)) throw new Error(j.error || 'không có kết quả'); return j.kq;
}
function gopCauChay() { gopCau_(); }
function gopCauThu() { gopCau_(true); }   // chạy tay để thử với tài khoản giả

// ===================== TIỆN ÍCH =====================
function groupBy(arr, fn) { return arr.reduce((m, x) => { const k = fn(x); (m[k] = m[k] || []).push(x); return m; }, {}); }
function indexBy(arr, fn) { return arr.reduce((m, x) => { m[fn(x)] = x; return m; }, {}); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }


// ===================== ĐÊM THI CHỦ NHẬT (24/12) =====================
/* Không làm gì cho tới khi admin mở công tắc Đêm thi trên web (publicSettings/main.moi.demthi) và đã tạo đêm thi (exams/<id>: at, den, ten, phut).
   Đêm thi thử (thu: true) thì bỏ qua. Mỗi việc chỉ làm 1 lần, đánh dấu ở Script Properties DT_<id>.
   - 19:30 tối hôm trước (trong dailyNudge): mời cả web đăng ký, báo thầy số người đã đăng ký.
   - Trước giờ thi 30 phút: ai đăng ký rồi thì nhắc vào phòng, ai chưa thì nhắc còn 30 phút để đăng ký; báo thầy tổng số.
   - Đóng cửa 6 phút: xếp hạng, ghi exams/<id>.bang + publicSettings/demthi cho trang chủ, báo hạng cho từng người đã thi. */
const DT_LINK = SITE + 'dem-thi.html';
function demThiMo_() { const c = fsGetFields_('publicSettings/main'); return !!(c && c.moi && c.moi.demthi === true); }
function gioVN_(ms) { const h = Utilities.formatDate(new Date(ms), 'Asia/Ho_Chi_Minh', 'H:mm'); return h.replace(/:00$/, 'h').replace(':', 'h'); }
function demThiBaoThay_(ds, tieuDe, noiDung) { ds.filter(u => u.role === 'admin' && u.tokens.length).forEach(u => pushToUser(u, tieuDe, noiDung, DT_LINK)); }
function demThiKe_(tu, den) {
  if (!demThiMo_()) return null;
  return runQuery('exams', [['at', 'GREATER_THAN', tu], ['at', 'LESS_THAN_OR_EQUAL', den]], ['at', 'ten', 'thu', 'phut']).filter(k => !k.thu)[0] || null;
}
function demThi_() {
  const now = Date.now(), P = PropertiesService.getScriptProperties();
  const ky = runQuery('exams', [['den', 'GREATER_THAN', now - 2 * 864e5], ['den', 'LESS_THAN_OR_EQUAL', now + 864e5]], ['at', 'den', 'ten', 'thu', 'phut']).filter(k => !k.thu);
  if (!ky.length || !demThiMo_()) return;
  ky.forEach(k => {
    const key = 'DT_' + k.id, da = P.getProperty(key) || '', con = k.at - now;
    if (con > 4 * 60e3 && con <= 36 * 60e3 && da.indexOf('b') < 0) {
      P.setProperty(key, da + 'b');
      const cho = {}, L = fsList_('exams/' + k.id + '/cho'); L.forEach(x => { cho[x.id] = 1; });
      const tatCa = listUsers();
      demThiBaoThay_(tatCa, 'Tối nay có ' + L.length + ' bạn đăng ký thi', gioVN_(k.at) + ' cửa mở. Từ giờ tới đó ai muốn thi vẫn còn đăng ký được.');
      tatCa.filter(u => u.role !== 'admin' && u.tokens.length).forEach(u => cho[u.id]
        ? pushToUser(u, 'Còn 30 phút nữa vào phòng thi', 'Chuẩn bị tai nghe, nước uống. ' + gioVN_(k.at) + ' cửa mở, bạn vào sớm 5 phút cho chắc nha.', DT_LINK)
        : pushToUser(u, 'Còn 30 phút để đăng ký đêm thi', 'Đăng ký trước ' + gioVN_(k.at) + ' là vào thi luôn. Listening và Reading, ' + (k.phut || 60) + ' phút, xong có bảng xếp hạng.', DT_LINK));
    } else if (now >= k.den + 6 * 60e3 && da.indexOf('c') < 0) {
      P.setProperty(key, da + 'c');
      demThiChot_(k);
    }
  });
}
/* Xếp hạng 1 đêm thi. Chạy lại được nhiều lần (vd. admin xoá bài gian lận rồi chạy lại): demThiChotLai('2027-01-10') */
function demThiChotLai(id) { const k = fsGetFields_('exams/' + id); if (!k) throw new Error('Không thấy đêm thi ' + id); demThiChot_(Object.assign(k, { id: id }), true); }
function demThiChot_(k, khongBao) {
  const xep = a => a.filter(x => typeof x.tong === 'number').sort((x, y) => y.tong - x.tong || (x.giay || 9e9) - (y.giay || 9e9));
  const gon = x => ({ u: x.id.slice(0, 10), ten: String(x.ten || 'Bạn').slice(0, 40), pet: String(x.pet || ''), l: x.l == null ? null : x.l, r: x.r == null ? null : x.r, tong: x.tong, giay: x.giay || 0 });
  const kq = xep(fsList_('exams/' + k.id + '/kq'));
  const ym = Utilities.formatDate(new Date(k.at), 'Asia/Ho_Chi_Minh', 'yyyy-MM'), dau = Date.parse(ym + '-01T00:00:00+07:00');
  const cac = runQuery('exams', [['at', 'GREATER_THAN_OR_EQUAL', dau], ['at', 'LESS_THAN_OR_EQUAL', k.at]], ['at', 'thu']).filter(e => !e.thu).sort((a, b) => a.at - b.at);
  const nguoi = {};
  cac.forEach(e => (e.id === k.id ? kq : xep(fsList_('exams/' + e.id + '/kq'))).forEach(x => {
    const d = nguoi[x.id] = nguoi[x.id] || { u: x.id.slice(0, 10), d: 0, n: 0, dau: x.tong };
    d.ten = String(x.ten || 'Bạn').slice(0, 40); d.pet = String(x.pet || ''); d.d += x.tong; d.n++; d.cuoi = x.tong;
  }));
  const tat = Object.keys(nguoi).map(i => nguoi[i]);
  const thang = { m: ym, dem: cac.length, xep: tat.slice().sort((a, b) => b.d - a.d || b.n - a.n).slice(0, 30), len: tat.filter(d => d.n >= 2 && d.cuoi > d.dau).map(d => Object.assign({ tang: d.cuoi - d.dau }, d)).sort((a, b) => b.tang - a.tang).slice(0, 10) };
  fsPatch_('exams/' + k.id, { bang: kq.slice(0, 50).map(gon), soNguoi: kq.length, thang: thang, xong: true });
  fsPatch_('publicSettings/demthi', { id: k.id, ten: k.ten || 'Đêm thi Chủ nhật', at: k.at, soNguoi: kq.length, top: kq.slice(0, 3).map(x => { const g = gon(x); delete g.u; return g; }), chot: Date.now() });
  if (khongBao || !kq.length) return;
  const users = indexBy(listUsers(), u => u.id);
  kq.forEach((x, i) => {
    const u = users[x.id]; if (!u || !u.tokens.length) return;
    pushToUser(u, i < 3 ? 'Bạn hạng ' + (i + 1) + ' đêm thi tối nay' : 'Có bảng xếp hạng đêm thi rồi', 'Bạn đứng thứ ' + (i + 1) + ' trên ' + kq.length + ' người, đúng ' + x.tong + ' câu. Vào xem câu sai và bảng tháng.', DT_LINK + '?id=' + k.id);
  });
}
function fsList_(path) {
  const out = []; let t = '';
  do {
    const r = UrlFetchApp.fetch(FS + '/' + path + '?pageSize=300' + (t ? '&pageToken=' + encodeURIComponent(t) : ''), { headers: authHeaders(), muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('Đọc ' + path + ' lỗi: ' + r.getContentText().slice(0, 300));
    const j = JSON.parse(r.getContentText()); (j.documents || []).forEach(d => out.push(fromDoc(d))); t = j.nextPageToken || '';
  } while (t);
  return out;
}
function fsPatch_(path, o) {
  const r = UrlFetchApp.fetch(FS + '/' + path + '?' + Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&'), { method: 'patch', contentType: 'application/json', headers: authHeaders(), muteHttpExceptions: true, payload: JSON.stringify({ fields: toValue_(o).mapValue.fields }) });
  if (r.getResponseCode() !== 200) throw new Error('Ghi ' + path + ' lỗi: ' + r.getContentText().slice(0, 300));
}
function toValue_(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue_) } };
  if (typeof v === 'object') { const f = {}; Object.keys(v).forEach(k => { f[k] = toValue_(v[k]); }); return { mapValue: { fields: f } }; }
  return { stringValue: String(v) };
}


// ===================== NIGHT CHECK-IN (chuông ngẫu nhiên mỗi ngày) =====================
function planCheckin() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'checkinNow').forEach(t => ScriptApp.deleteTrigger(t));
  const from = CHECKIN_FROM[0] * 60 + CHECKIN_FROM[1], to = CHECKIN_TO[0] * 60 + CHECKIN_TO[1];
  const mins = from + Math.floor(Math.random() * (to - from));
  const ymd = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
  const at = new Date(ymd + 'T' + ('0' + Math.floor(mins / 60)).slice(-2) + ':' + ('0' + (mins % 60)).slice(-2) + ':00+07:00');
  if (at.getTime() <= Date.now()) return;
  ScriptApp.newTrigger('checkinNow').timeBased().at(at).create();
  Logger.log('Chuông check-in hôm nay: %s', at);
}
function checkinNow() {
  const now = Date.now();
  const day = Utilities.formatDate(new Date(now), 'Asia/Ho_Chi_Minh', 'yyyyMMdd');
  UrlFetchApp.fetch(FS + '/publicSettings/checkin?updateMask.fieldPaths=day&updateMask.fieldPaths=at', {
    method: 'patch', contentType: 'application/json', headers: authHeaders(), muteHttpExceptions: true,
    payload: JSON.stringify({ fields: { day: { stringValue: day }, at: { integerValue: String(now) } } }),
  });
  const msg = pick(MSG_CHECKIN);
  listUsers().filter(u => u.role !== 'admin' && u.tokens.length).forEach(u => pushToUser(u, msg[0], msg[1], SITE + '?checkin=1'));
}

// ===================== GIẢM DUNG LƯỢNG LƯU TRỮ (chạy tay 1 lần, 24/12) =====================
/* Firestore tự làm mục lục cho MỌI trường. Bài nói nặng 30 KB mà mục lục của nó tới 130 KB, trong khi web không bao giờ
   tìm theo mấy trường này (chỉ tìm theo studentId, kind, packageId, createdAt). Tắt mục lục thì dữ liệu vẫn y nguyên,
   chỉ bớt chỗ chứa. Muốn bật lại: gọi giamChiMuc_(true). Trường nào sau này cần tìm / sắp xếp thì đừng để trong danh sách. */
const BO_MUC_LUC = {
  speakingAttempts: ['phoneme', 'criteria', 'pronunciation', 'words', 'chunks', 'inventory', 'fluency', 'timing', 'engine', 'edits', 'audioMetrics', 'findings', 'gates', 'polish',
    'transcript', 'transcriptAlt', 'corrected', 'refinedAnswer', 'whyNotHigher', 'sampleAdequacy', 'meaning', 'data', 'audioBase64', 'items'],
  srs: ['w'],
};
function giamChiMuc() { giamChiMuc_(false); }
function giamChiMuc_(batLai) {
  const goc = FS.replace(/\/documents$/, '') + '/collectionGroups/';
  Object.keys(BO_MUC_LUC).forEach(kho => BO_MUC_LUC[kho].forEach(truong => {
    let ma = 0, chu = '';
    for (let lan = 0; lan < 4; lan++) {
      const r = UrlFetchApp.fetch(goc + kho + '/fields/' + truong + '?updateMask=indexConfig', {
        method: 'patch', contentType: 'application/json', headers: authHeaders(), muteHttpExceptions: true,
        payload: JSON.stringify(batLai ? {} : { indexConfig: { indexes: [] } }),
      });
      ma = r.getResponseCode(); chu = r.getContentText();
      if (ma !== 429 && ma !== 503) break;
      Utilities.sleep(8000);
    }
    Logger.log('%s.%s: %s %s', kho, truong, ma, ma === 200 ? 'xong' : chu.slice(0, 200));
  }));
}
function xemChiMuc() {
  Object.keys(BO_MUC_LUC).forEach(kho => {
    const r = UrlFetchApp.fetch(FS.replace(/\/documents$/, '') + '/collectionGroups/' + kho + '/fields?filter=' + encodeURIComponent('indexConfig.usesAncestorConfig:false') + '&pageSize=100', { headers: authHeaders(), muteHttpExceptions: true });
    Logger.log('%s: %s %s', kho, r.getResponseCode(), (JSON.parse(r.getContentText()).fields || []).map(f => f.name.split('/').pop() + '(' + (((f.indexConfig || {}).indexes || []).length) + ')').join(' '));
  });
}
