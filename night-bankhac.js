/* NIGHT IELTS · 26/12/2026 · Speaking: xem bạn khác trả lời câu này (giấu tên).
   - Chỉ có câu của người đã bấm đồng ý góp (users/<uid>.gop.ok). Chỉ hiện chữ, band và một hình mascot bốc ngẫu nhiên cho từng câu
     (không phải hình đại diện thật). Không hiện tên, ảnh, giọng nói.
   - Dữ liệu: cauBanKhac/<mã câu hỏi> = { ds:[{ i, b:band, y:'ý chính', t:'câu trả lời đã che tên', m:số hình, d:ngày }] }, mỗi câu hỏi 1 tài liệu,
     chỉ đọc khi bấm nút. Máy chủ Thông báo (apps-script/thong-bao, gopCau_) lọc và ghi 15 phút một lần, trang này không ghi vào đó.
   - Công tắc: publicSettings/main.moi.bankhac. Tắt thì chỉ admin thấy. */
(function () {
  'use strict';
  var IRA = '/khoahoc/img/ira/av/av_', HINH = 'animal_penguin_baby,animal_bear_panda,animal_quokka,animal_dolphin,animal_smile_neko_0554,animal_kawauso_juggling,animal_ezorisu_9709,animal_namakemono,animal_lesser_panda_stand,animal_smile_kuma_9544,animal_umigame_8616,animal_alpaca_kegari,animal_penguin_kid,animal_character_kitsune_mahotsukai,bird_crested_duck_ahiru,bird_shimaenaga,dog_golden_retriever,dog_shibainu_white,onsen_capybara,rakko,study_animal_koala,tsuyu_kaeru_umbrella,eto_remake_usagi,eto_remake_tora,eto_remake_saru,eto_remake_hitsuji,eto_remake_nezumi,eto_remake_inu,nuigurumi_bear,character_donut,onigiri_character_yaki,character_sweets_tapioca_drink'.split(',');
  var DOCS = 'https://firestore.googleapis.com/v1/projects/night-ielts-land/databases/(default)/documents/';
  var P = function () { return window.NightPlan; }, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var Q = null, gopNay, nho = {}, tang = '';

  /* mã câu hỏi: cùng nội dung câu hỏi thì cùng mã (bộ đề, thi thử, khoá học dùng chung). Phải giống hệt cbKhoa_ ở máy chủ. */
  function khoa(t) {
    var s = String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 400), a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return 'c' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  function mo() { var p = P(), s = p && p.settings(); return !!(p && p.me() && ((s && s.moi && s.moi.bankhac) || p.role() === 'admin')); }
  /* acc admin / giáo viên dùng để dạy, có bài thu của học sinh nên không góp */
  function day() { var m = P() && P().me(); return !!m && (m.role === 'admin' || m.role === 'teacher'); }
  function gop() { if (day()) return false; if (gopNay !== undefined) return gopNay; var m = P() && P().me(); return m && m.gop ? !!m.gop.ok : null; }   // null: chưa hỏi
  function ghiGop(ok) {
    var g = { ok: ok, at: Date.now() };
    return P().fb().then(function (o) { return o.fs.updateDoc(o.fs.doc(o.db, 'users', o.auth.currentUser.uid), { gop: g }); }).then(function () { gopNay = ok; var m = P().me(); if (m) m.gop = g; });
  }
  function bao(t) { var e = document.createElement('div'); e.className = 'bk-bao'; e.setAttribute('role', 'status'); e.textContent = t; document.body.appendChild(e); setTimeout(function () { e.classList.add('tan'); setTimeout(function () { e.remove(); }, 400); }, 3200); }

  var CSS = '.bk-hang{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:14px 0 2px}.bk-nut{display:flex;align-items:center;gap:12px;min-height:58px;border:0;border-radius:18px;background:#FFF0CF;color:#24242A;padding:9px 16px 9px 10px;font:inherit;font-weight:800;font-size:15px;line-height:1.3;text-align:left;cursor:pointer;transition:transform .15s,background .15s}.bk-nut:hover{transform:translateY(-2px);background:#FFE6AF}.bk-nut.tim{background:#E6E6FB}.bk-nut.tim:hover{background:#D9D9F7}.bk-nut:focus-visible,.bk button:focus-visible{outline:3px solid #6C70DC;outline-offset:2px}' +
    '.bk-nut span.h{display:flex;flex:none}.bk-nut span.h img{width:36px;height:36px;border-radius:50%;background:#fff;object-fit:contain;padding:3px;box-sizing:border-box;margin-left:-11px;box-shadow:0 0 0 2px #FFF0CF}.bk-nut span.h img:first-child{margin-left:0}.bk-nut.tim span.h img{width:44px;height:44px;box-shadow:none}@media(max-width:560px){.bk-nut{flex-direction:column;align-items:flex-start;gap:9px;padding:12px 13px;font-size:14.5px}.bk-nut.tim span.h img{width:36px;height:36px}}' +
    '.bk-nen{position:fixed;inset:0;z-index:2147483000;background:rgba(25,22,45,.45);display:flex;justify-content:flex-end;opacity:0;transition:opacity .2s}.bk-nen.on{opacity:1}' +
    '.bk{width:min(500px,100%);height:100%;background:#F4F3F9;color:#24242A;display:flex;flex-direction:column;transform:translateX(40px);transition:transform .25s cubic-bezier(.2,.9,.3,1);font-family:inherit}.bk-nen.on .bk{transform:none}' +
    '.bk-dau{padding:18px 20px 12px;background:#fff}.bk-dau div{display:flex;gap:12px;align-items:flex-start}.bk-dau h3{margin:0;font-size:20px;font-weight:800;letter-spacing:-.01em;line-height:1.25;flex:1}.bk-dau p{margin:6px 0 0;font-size:14px;line-height:1.45;color:#5B5B68;font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.bk-x{border:0;background:#F0EFF6;width:38px;height:38px;border-radius:50%;cursor:pointer;flex:none;display:grid;place-items:center;color:#24242A}.bk-loc{display:flex;gap:7px;flex-wrap:wrap;margin-top:13px}.bk-loc[hidden]{display:none}.bk-loc button{border:0;border-radius:99px;background:#F0EFF6;color:#24242A;font:inherit;font-weight:800;font-size:13.5px;padding:8px 14px;cursor:pointer}.bk-loc button[aria-pressed=true]{background:#24242A;color:#fff}' +
    '.bk-than{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px 16px calc(24px + env(safe-area-inset-bottom))}' +
    '.bk-c{background:#fff;border-radius:22px;padding:15px 16px;margin-bottom:11px}.bk-c .d{display:flex;gap:12px;align-items:center}.bk-c .d img{width:52px;height:52px;flex:none;object-fit:contain;border-radius:50%;background:#EDECFB;padding:5px;box-sizing:border-box}.bk-c .d b{flex:1;font-size:15.5px;line-height:1.35;font-weight:800}.bk-c .d em{font-style:normal;flex:none;text-align:center;border-radius:14px;padding:6px 11px;font-weight:800;font-size:20px;line-height:1;background:#E6E6FB;color:#40308A}.bk-c .d em small{display:block;font-size:10.5px;font-weight:700;margin-bottom:3px;opacity:.75}.bk-c .d em.cao{background:#DDF3E7;color:#17603F}.bk-c .d em.thap{background:#FFE9D6;color:#8A4513}' +
    '.bk-c p{margin:12px 0 0;font-size:15.5px;line-height:1.6;white-space:pre-line}.bk-c p.gon{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}.bk-c .n{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin:10px 0 0 -10px}.bk-c .n button{border:0;background:none;color:#40308A;font:inherit;font-weight:800;font-size:14px;padding:8px 10px;border-radius:99px;cursor:pointer}.bk-c .n button:hover{background:#F0EFF6}.bk-c .n button.mo{margin-left:auto;color:#6E6E7C;font-weight:600;font-size:13px}' +
    '.bk-hoi{background:#2B2360;color:#fff;border-radius:22px;padding:17px 18px;margin-bottom:12px}.bk-hoi b{display:block;font-size:17px;line-height:1.3}.bk-hoi p{margin:6px 0 0;font-size:14px;line-height:1.55;color:#DAD6F5}.bk-hoi div{display:flex;gap:8px;flex-wrap:wrap;margin-top:13px}.bk-hoi button{border:0;border-radius:99px;font:inherit;font-weight:800;font-size:14.5px;padding:10px 17px;cursor:pointer;background:#FFD36B;color:#2A1E05}.bk-hoi button.k{background:rgba(255,255,255,.13);color:#fff}.bk-hoi button:disabled{opacity:.5}' +
    '.bk-chan{font-size:13.5px;line-height:1.5;color:#5B5B68;text-align:center;margin:16px 6px 0}.bk-chan button{border:0;background:none;font:inherit;font-weight:800;color:#40308A;text-decoration:underline;cursor:pointer;padding:6px}.bk-tr{text-align:center;padding:26px 14px}.bk-tr img{display:block;margin:0 auto;width:120px;height:120px;object-fit:contain}.bk-tr b{display:block;font-size:17px;margin-top:10px}.bk-tr p{margin:6px auto 0;max-width:34ch;font-size:14.5px;line-height:1.55;color:#5B5B68}' +
    '.bk-bao{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483001;background:#24242A;color:#fff;border-radius:20px;padding:12px 20px;font-weight:700;font-size:14.5px;line-height:1.45;width:max-content;box-sizing:border-box;max-width:88vw;text-align:center;transition:opacity .3s}.bk-bao.tan{opacity:0}' +
    '.bk-nen{justify-content:center;align-items:center}.bk-nen:not(.trong) .bk{height:min(90%,820px);border-radius:26px;overflow:hidden;transform:translateY(40px)}.bk-nen[hidden]{display:none!important}.bk-nut[aria-expanded=true]{box-shadow:inset 0 0 0 2.5px #24242A}' +
    '.bk-nen.trong{position:static;z-index:auto;display:block;background:none;opacity:1;margin-top:12px}.trong .bk{width:auto;height:auto;transform:none;background:none;display:block}.trong .bk-dau{background:none;padding:8px 2px 10px}.trong .bk-dau div:first-child{align-items:center}.trong .bk-dau h3{font-size:18px}.trong .bk-x{background:#fff}.trong .bk-loc button{background:#fff}.trong .bk-loc button[aria-pressed=true]{background:#24242A}.trong .bk-than{overflow:visible;padding:0}.trong.ds .bk-than{max-height:min(62vh,640px);overflow-y:auto;border-radius:22px}' +
    '@media(max-width:640px){.bk-nen{align-items:flex-end}.bk-nen:not(.trong) .bk{height:90%;border-radius:26px 26px 0 0;overflow:hidden;transform:translateY(60px)}}@media(prefers-reduced-motion:reduce){.bk,.bk-nen,.bk-nut{transition:none}}';
  function css() { if (document.getElementById('bk-css')) return; var s = document.createElement('style'); s.id = 'bk-css'; s.textContent = CSS; document.head.appendChild(s); }
  /* cho dễ đọc: bỏ ờ, à, tiếng động và chữ nói lặp. Chỉ đổi cách hiện, band vẫn là band của bài nói thật */
  function gon(t) {
    t = String(t || '').replace(/\.{2,}/g, '…').replace(/\*[^*\n]{1,30}\*/g, ' ').replace(/(^|[\s,.;?!-])(?:u+h+|u+m+|e+r+m*|h+m+|a+h+|m+h*m+)(?=[\s,.;?!-]|$)[,.;?!…]*/gi, '$1').replace(/\s+/g, ' ');
    t = t.replace(/\b([a-z']+)(?:[\s,.…]+\1\b)+/gi, '$1').replace(/\b([a-z']+ [a-z']+)(?:[\s,.…]+\1\b)+/gi, '$1').replace(/\s+([,.;?!])/g, '$1').replace(/([,;])(?:\s*[,;.])+/g, '$1').replace(/^[\s,.;?!-]+/, '').replace(/,\s*([.?!])/g, '$1').trim();
    return t.replace(/(^|[.?!]\s+)([a-z])/g, function (_, a, b) { return a + b.toUpperCase(); }).replace(/\bi\b(?=[ '])/g, 'I');
  }
  var hinh = function (n) { return IRA + HINH[(Number(n) || 0) % HINH.length] + '.webp'; };

  /* nút nằm ngay dưới câu hỏi */
  function gan(q, pkgId) {
    var cu = document.getElementById('bkNutHang'), truocQ = Q; Q = q && q.text ? { t: String(q.text), k: khoa(q.text), rieng: /^my_/.test(pkgId || '') } : null;
    if (MO && (!Q || (truocQ && truocQ.k !== Q.k))) while (MO) MO.dong();   // sang câu khác thì đóng bảng đang mở
    if (cu) cu.remove(); if (!Q) return;
    var o = document.getElementById('qText'); if (!o) return; var h = document.createElement('div'); h.id = 'bkNutHang'; h.className = 'bk-hang';
    if (!Q.rieng && mo()) {
      var b = document.createElement('button'); b.type = 'button'; b.id = 'bkNut'; b.className = 'bk-nut'; b.onclick = xem;
      b.innerHTML = '<span class="h">' + [0, 14, 21].map(function (n) { return '<img src="' + hinh(n) + '" alt="">'; }).join('') + '</span><span class="c">Xem bạn khác trả lời</span>'; h.appendChild(b);
    }
    var g = window.GiongToi && GiongToi.nut(q); if (g) h.appendChild(g);   // 26/12: Nghe chính mình trả lời (night-giongtoi.js)
    if (h.children.length) { css(); o.insertAdjacentElement('afterend', h); danhDau(); }
  }
  function doc(k) {
    if (nho[k] && Date.now() - nho[k].luc < 3e5) return Promise.resolve(nho[k].ds);
    return P().idToken().then(function (tk) { return fetch(DOCS + 'cauBanKhac/' + k, { headers: { Authorization: 'Bearer ' + tk } }); }).then(function (r) {
      if (r.status === 404) return { fields: {} }; if (!r.ok) throw new Error('http ' + r.status); return r.json();
    }).then(function (j) {
      var f = j.fields || {}, L = (f.ds && f.ds.arrayValue && f.ds.arrayValue.values) || [];
      var ds = L.map(function (x) { var o = {}, m = (x.mapValue && x.mapValue.fields) || {}; Object.keys(m).forEach(function (n) { var v = m[n]; o[n] = 'stringValue' in v ? v.stringValue : Number('doubleValue' in v ? v.doubleValue : v.integerValue); }); return o; })
        .filter(function (x) { return x.t && x.b; }).sort(function (a, b) { return b.b - a.b; });
      nho[k] = { luc: Date.now(), ds: ds }; return ds;
    });
  }
  var TANG = [['7', '7.0 trở lên', function (b) { return b >= 7; }], ['6', '6.0 và 6.5', function (b) { return b >= 6 && b < 7; }], ['5', 'Dưới 6.0', function (b) { return b < 6; }]];
  function hoiHtml() { return '<div class="bk-hoi"><b>Góp câu trả lời của bạn nhé?</b><p>Web lấy cả câu bạn đã nói trước đây lẫn câu sau này. Người khác chỉ thấy chữ, band và một hình mascot bốc ngẫu nhiên, không thấy tên, ảnh hay nghe giọng bạn. AI che tên riêng trong câu nhưng có thể sót. Muốn ngừng lúc nào cũng được.</p><div><button type="button" data-gop="1">Góp câu của tôi</button><button type="button" class="k" data-gop="0">Không góp</button></div></div>'; }
  function noiHoi(el, xong) {
    el.querySelectorAll('[data-gop]').forEach(function (b) { b.onclick = function () {
      var ok = b.dataset.gop === '1'; el.querySelectorAll('[data-gop]').forEach(function (x) { x.disabled = true; });
      ghiGop(ok).then(function () { bao(ok ? 'Cảm ơn bạn. Câu của bạn sẽ hiện sau khoảng nửa tiếng.' : 'Đã ghi nhận, câu của bạn không hiện cho ai.'); xong(ok); })
        .catch(function () { el.querySelectorAll('[data-gop]').forEach(function (x) { x.disabled = false; }); bao('Chưa lưu được, bạn thử lại nhé.'); });
    }; });
  }

  /* khung dùng chung. Máy tính, iPad: mở ngay dưới câu hỏi, nằm trong khung đen của trang (thầy livestream quay màn hình, không để bảng ở rìa phải).
     Điện thoại: trượt từ dưới lên. o = { nut: id nút đã bấm, chong: mở chồng lên bảng đang mở (đóng thì bảng cũ hiện lại), khiDong } */
  var MO = null;
  function khung(ten, phu, o) {
    css(); o = o || {}; var truoc = document.activeElement, the = document.getElementById('qText'), dt = window.matchMedia('(max-width:640px)').matches;
    the = the && the.offsetParent ? the.closest('.pv-qcard') || the.parentElement : null; var trong = !dt && !!the, cu = MO, nen = document.createElement('div'); nen.className = 'bk-nen' + (trong ? ' trong' : '');
    if (cu) { if (o.chong && cu.mo()) cu.nen.hidden = true; else { cu.dong(); cu = null; } }
    nen.innerHTML = '<section class="bk" role="' + (trong ? 'region' : 'dialog" aria-modal="true') + '" aria-label="' + esc(ten) + '"><div class="bk-dau"><div><h3>' + esc(ten) + '</h3><button type="button" class="bk-x" aria-label="Đóng"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>' + (phu && !(trong && o.nut) ? '<p>' + esc(phu) + '</p>' : '') + '<div class="bk-loc" hidden></div></div><div class="bk-than"><p class="bk-chan">Đang mở...</p></div></section>';
    (trong ? the : document.body).appendChild(nen); var tran = document.body.style.overflow, xong = false; if (!trong) document.body.style.overflow = 'hidden';
    function dong() {
      if (xong) return; xong = true; document.removeEventListener('keydown', phim); if (!trong) document.body.style.overflow = tran; nen.classList.remove('on'); if (trong) nen.remove(); else setTimeout(function () { nen.remove(); }, 220);
      MO = cu && cu.mo() ? cu : null; if (MO) MO.nen.hidden = false; danhDau(); if (o.khiDong) o.khiDong(); try { truoc.focus({ preventScroll: true }); } catch (e) {}
    }
    function phim(e) { if (e.key === 'Escape' && MO === K) dong(); }
    document.addEventListener('keydown', phim); if (!trong) nen.onclick = function (e) { if (e.target === nen) dong(); }; nen.querySelector('.bk-x').onclick = dong;
    requestAnimationFrame(function () { nen.classList.add('on'); if (!trong) nen.querySelector('.bk-x').focus(); else if (nen.getBoundingClientRect().top > innerHeight * .55 || the.getBoundingClientRect().top < 0) the.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    var K = MO = { nen: nen, than: nen.querySelector('.bk-than'), loc: nen.querySelector('.bk-loc'), dong: dong, nut: o.nut || (cu && cu.nut), mo: function () { return !xong; } }; danhDau(); return K;
  }
  function danhDau() { ['bkNut', 'gtNut'].forEach(function (i) { var b = document.getElementById(i); if (b) b.setAttribute('aria-expanded', !!(MO && MO.nut === i)); }); }
  /* bấm lại nút đang mở thì đóng */
  function dangMo(i) { if (MO && MO.nut === i) { while (MO) MO.dong(); return true; } return false; }
  function xem() {
    if (!Q || dangMo('bkNut')) return; var q = Q; tang = ''; var K = khung('Bạn khác trả lời câu này', q.t, { nut: 'bkNut' }), than = K.than, loc = K.loc; K.nen.classList.add('ds');

    function ve(ds) {
      var co = TANG.filter(function (x) { return ds.some(function (a) { return x[2](a.b); }); }), loai = TANG.filter(function (x) { return x[0] === tang; })[0], L = loai ? ds.filter(function (a) { return loai[2](a.b); }) : ds, g = gop(), ad = P().role() === 'admin';
      loc.hidden = co.length < 2; loc.innerHTML = [['', 'Tất cả']].concat(co).map(function (x) { return '<button type="button" data-t="' + x[0] + '" aria-pressed="' + (x[0] === tang) + '">' + x[1] + '</button>'; }).join('');
      loc.querySelectorAll('button').forEach(function (b) { b.onclick = function () { tang = b.dataset.t; ve(ds); than.scrollTop = 0; }; });
      than.innerHTML = (L.length ? L.map(function (a, n) { return (n === Math.min(2, L.length) && g === null ? hoiHtml() : '') + '<article class="bk-c" data-i="' + esc(a.i) + '"><div class="d"><img src="' + hinh(a.m) + '" alt="" loading="lazy"><b>' + esc(a.y || 'Câu trả lời của một bạn') + '</b><em class="' + (a.b >= 7 ? 'cao' : a.b < 6 ? 'thap' : '') + '"><small>Band</small>' + Number(a.b).toFixed(1) + '</em></div><p class="gon" lang="en">' + esc(gon(a.t)) + '</p><div class="n"><button type="button" data-v="them">Đọc hết</button><button type="button" data-v="y">Lưu ý này</button><button type="button" class="mo" data-v="' + (ad ? 'go' : 'bao') + '">' + (ad ? 'Gỡ câu này' : 'Báo câu này') + '</button></div></article>'; }).join('') + (g === null && L.length <= 2 ? hoiHtml() : '') + '<p class="bk-chan">Lấy ý thôi, đừng học thuộc nguyên câu nhé. Câu giữ nguyên lỗi của người nói, chỉ bỏ ờ, à và chữ lặp. Band do AI chấm.</p>'
          : '<div class="bk-tr"><img src="/khoahoc/img/ira/av/boy_question.webp" alt=""><b>Chưa có câu nào ở đây</b><p>' + (g ? 'Bạn trả lời câu này đi, câu của bạn sẽ là câu đầu tiên.' : 'Khi có bạn góp, câu trả lời sẽ hiện ở đây.') + '</p></div>' + (g === null ? hoiHtml() : '')) +
        (g === null ? '' : '<p class="bk-chan">' + (day() ? 'Acc dạy học không góp câu, vì trong đó có bài thu của học sinh.' : g ? 'Bạn đang góp câu trả lời của mình.<button type="button" data-doi="0">Ngừng góp</button>' : 'Bạn chưa góp câu trả lời nào.<button type="button" data-doi="1">Góp câu của tôi</button>') + '</p>');
      noiHoi(than, function () { var h = document.getElementById('bkHoi'); if (h) h.remove(); ve(ds); });
      var d = than.querySelector('[data-doi]'); if (d) d.onclick = function () { var ok = d.dataset.doi === '1'; d.disabled = true; ghiGop(ok).then(function () { bao(ok ? 'Cảm ơn bạn. Câu của bạn sẽ hiện sau khoảng nửa tiếng.' : 'Đã ngừng. Các câu bạn từng góp sẽ được gỡ sau khoảng nửa tiếng.'); ve(ds); }).catch(function () { d.disabled = false; bao('Chưa lưu được, bạn thử lại nhé.'); }); };
      than.querySelectorAll('.bk-c').forEach(function (c) {
        var a = ds.filter(function (x) { return x.i === c.dataset.i; })[0], p = c.querySelector('p'), nut = function (v) { return c.querySelector('[data-v="' + v + '"]'); };
        if (p.scrollHeight <= p.clientHeight + 2) nut('them').remove(); else nut('them').onclick = function () { var gon = p.classList.toggle('gon'); this.textContent = gon ? 'Đọc hết' : 'Thu gọn'; };
        nut('y').onclick = function () { luuY(a.y || a.t.slice(0, 120)); this.textContent = 'Đã lưu vào ghi chú'; this.disabled = true; };
        if (nut('bao')) nut('bao').onclick = function () { baoCau(q, a); this.textContent = 'Đã báo, cảm ơn bạn'; this.disabled = true; };
        if (nut('go')) nut('go').onclick = function () { if (!confirm('Gỡ câu này khỏi web?')) return; var con = ds.filter(function (x) { return x !== a; }); P().fb().then(function (o) { return o.fs.updateDoc(o.fs.doc(o.db, 'cauBanKhac', q.k), { ds: con }); }).then(function () { nho[q.k] = { luc: Date.now(), ds: con }; ve(ds = con); }).catch(function (e) { alert('Chưa gỡ được: ' + (e.code || e.message)); }); };
      });
    }
    doc(q.k).then(function (ds) { ve(ds); }).catch(function (e) { console.warn('bankhac:', e); than.innerHTML = '<div class="bk-tr"><b>Mạng đang chậm</b><p>Bạn đóng lại rồi mở lần nữa nhé.</p></div>'; });
  }
  /* "Lưu ý này": chép ý chính vào ô Ghi chú ý tưởng của đúng câu hỏi */
  function luuY(y) {
    var ed = document.getElementById('spNoteEditor'); if (!ed) return; var d = document.createElement('div'); d.textContent = y; ed.appendChild(d); ed.dispatchEvent(new Event('input', { bubbles: true }));
    var b = document.getElementById('spNoteBody'), n = document.getElementById('spNoteFoldBtn'); if (b && b.classList.contains('hidden')) { b.classList.remove('hidden'); if (n) n.textContent = 'Thu gọn'; }
  }
  function baoCau(q, a) {   // hiện ở hộp sự cố trang chủ của admin
    P().fb().then(function (o) { var u = o.auth.currentUser; return o.fs.addDoc(o.fs.collection(o.db, 'incidents'), { kind: 'caubankhac', uid: u.uid, email: u.email || '', name: u.displayName || '', page: '/speaking.html ' + q.t.slice(0, 80), reason: 'Band ' + a.b + ': ' + a.t.slice(0, 160), at: Date.now(), ua: '', seen: false }); }).catch(function (e) { console.warn('báo câu:', e); });
  }
  /* sau khi có điểm: hỏi góp một lần */
  function hoiSauCham() {
    var cu = document.getElementById('bkHoi'); if (cu) cu.remove(); if (!Q || Q.rieng || !mo() || gop() !== null) return;
    var r = document.querySelector('#resultBox .res-panel'); if (!r) return; css(); var d = document.createElement('div'); d.id = 'bkHoi'; d.style.marginTop = '14px'; d.innerHTML = hoiHtml(); r.insertAdjacentElement('afterend', d); noiHoi(d, function () { d.remove(); });
  }
  window.BanKhac = { dangMo: dangMo, khung: khung, luuY: luuY, bao: bao, css: css, gan: gan, hoiSauCham: hoiSauCham, dangGop: function (pkgId) { return mo() && gop() === true && !/^my_/.test(pkgId || ''); }, khoa: khoa };
})();
