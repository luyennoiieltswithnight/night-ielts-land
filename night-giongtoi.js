/* NIGHT IELTS · 26/12/2026 · Speaking: dùng giọng của chính học viên ("Nghe chính mình") ngay trong trang luyện nói.
   1. Ô "Nói tiếng Việt, nghe chính mình trả lời" cạnh ô Xem bạn khác trả lời: nói ý bằng tiếng Việt → xem lại chữ → câu trả lời tiếng Anh → nghe bằng giọng mình.
   2. "Giọng của tôi" trong chỗ chọn giọng của bản sửa (#resRefinedAnswer). Chỉ chỗ đó.
   Giọng nằm ở myVoice/<uid>, dùng chung với giong-minh.html. Máy chủ: apps-script/ai-proxy (gmcau, gmtao, gmdoc), lượt tính chung với trang đó:
   Astra 25 câu mỗi ngày, Pro thử 10 câu, miễn phí thử 2 câu. Chỉ nghe mới tính lượt, nghe lại câu vừa đọc không tính.
   Công tắc: publicSettings/main.moi.giongminh. night-kit.js chỉ tải khi bấm (không tải night-kit.css vì file đó đổi nền cả trang). */
(function () {
  'use strict';
  var P = function () { return window.NightPlan; }, NK, V, SN = null, NHO = {}, AU = null, T = null, KHO = {}, toc = 1;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var gonG = function (t) { return String(t || '').replace(/\s+/g, ' ').trim(); }, chu = function (s) { return String(s || '').toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']+/g, ''); };
  var bao = function (t) { BanKhac.css(); BanKhac.bao(t); };
  function mo() { var p = P(), s = p && p.settings(); return !!(p && p.me() && ((s && s.moi && s.moi.giongminh) || p.role() === 'admin')); }

  function css() {
    if (document.getElementById('gt-css')) return; var s = document.createElement('style'); s.id = 'gt-css';
    s.textContent = '.gt{background:#fff;border-radius:22px;padding:18px;margin-bottom:11px}.gt h4{margin:0;font-size:17.5px;font-weight:800;line-height:1.3}.gt>p{margin:6px 0 0;font-size:15px;line-height:1.55;color:#4A4A57}.gt label{display:block;font-weight:800;font-size:15.5px;line-height:1.4}' +
      '.gt textarea{display:block;width:100%;box-sizing:border-box;margin-top:9px;min-height:84px;border:2px solid #E4E3EE;border-radius:16px;padding:11px 13px;font:inherit;font-size:16px;line-height:1.55;font-weight:500;color:#24242A;background:#fff;resize:none;outline:0}.gt textarea:focus{border-color:#6C70DC}' +
      '.gt .nghi b{background:#FFE08A;border-radius:6px;padding:1px 6px;color:#24242A}.gt-en{font-size:18px!important;line-height:1.7!important;font-weight:600;color:#24242A!important;white-space:pre-line;margin:0!important}.gt-en.cu{opacity:.35}' +
      '.gt-n{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.gt-n button,.gt-n a{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:99px;background:#F0EFF6;color:#24242A;font:inherit;font-weight:800;font-size:14.5px;padding:11px 16px;cursor:pointer;text-decoration:none}.gt-n button.dam{background:#24242A;color:#fff}.gt-n button.vang{background:#FFD36B;color:#2A1E05}.gt-n button:disabled{opacity:.6;cursor:default}.gt-n svg{width:17px;height:17px;flex:none}' +
      '.gt-doc{font-size:19px;line-height:1.65;font-weight:600;margin:12px 0 0;color:#24242A}.gt-doc mark{background:#FFE08A;border-radius:7px;padding:1px 6px;color:inherit}.gt-loi{background:#FDEBED;color:#8E2A36!important;border-radius:14px;padding:10px 14px;font-weight:700}' +
      '.gt-cho{display:flex;flex-direction:column;align-items:center;gap:13px;text-align:center;padding:44px 16px;font-weight:700;color:#5B5B68}.gt-x{display:inline-block;width:32px;height:32px;box-sizing:border-box;border-radius:50%;border:4px solid #E4E3EE;border-top-color:#5B5FD0;animation:gtQ .8s linear infinite}.gt-n .gt-x{width:17px;height:17px;border-width:3px}@keyframes gtQ{to{transform:rotate(360deg)}}' +
      '.bk .nk-ghi{display:flex;flex-direction:column;align-items:center;gap:11px;padding:18px 4px 2px}.bk .nk-mic{position:relative;width:96px;height:96px;border:0;border-radius:50%;background:#24242A;color:#fff;display:grid;place-items:center;cursor:pointer;transition:background .2s}.bk .nk-mic svg{width:38px;height:38px;position:relative;z-index:1}.bk .nk-mic i{position:absolute;inset:0;border-radius:50%;background:rgba(225,29,72,.22);transform:scale(var(--to,1));transition:transform .08s}.bk .nk-mic.dang{background:#E11D48}.bk .nk-gio{font-size:24px;font-weight:800;font-variant-numeric:tabular-nums}.bk .nk-song{width:100%;max-width:380px;height:42px;display:block}.bk .nk-nhac{color:#5B5B68}' +
      '.nk-bao{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483001;background:#A12C36;color:#fff;border-radius:16px;padding:12px 17px;font-size:14px;font-weight:700;width:max-content;max-width:88vw;box-sizing:border-box}' +
      '@media(max-width:420px){.gt-n.chinh button{flex:1 1 auto}}@media(prefers-reduced-motion:reduce){.gt-x{animation-duration:2.4s}}';
    document.head.appendChild(s);
  }

  /* ---------- nạp đồ nghề + phiếu giọng (chỉ khi cần) ---------- */
  function san() {
    if (SN) return SN;
    SN = (async function () {
      if (!window.NK) await new Promise(function (r, j) { var s = document.createElement('script'); s.src = '/night-kit.js?v=8'; s.onload = r; s.onerror = function () { s.remove(); j(new Error('Mạng đang chậm, bạn thử lại nhé.')); }; document.head.appendChild(s); });
      NK = window.NK; var f = await P().fb(); NK.f = f; NK.db = f.db; NK.auth = f.auth; NK.fs = f.fs; NK.uid = f.auth.currentUser.uid; NK.me = P().me(); NK.admin = P().role() === 'admin'; NK.tinhNang = 'kc';
      var d = await f.fs.getDoc(f.fs.doc(f.db, 'myVoice', NK.uid)); V = d.exists() ? d.data() : null;
    })();
    SN.catch(function () { SN = null; });
    return SN;
  }
  function hetGiong() { V = null; KHO = {}; NK.fs.deleteDoc(NK.fs.doc(NK.db, 'myVoice', NK.uid)).catch(function () {}); }
  function loi(e, dong) {
    var m = e && (e.j && e.j.error || e.message) || '';
    if (e && e.code === 'HET' || m === 'HET_THU') { if (dong) dong(); return P().openUpgrade((NK.goi() === 'free' ? 'Bạn đã nghe thử xong.' : 'Bạn đã nghe hết 10 câu thử của gói đang dùng.') + ' Lên <b>Astra</b> để ngày nào cũng nghe câu trả lời bằng giọng của mình.', 'astra'); }
    console.warn('giongtoi:', e); bao(m === 'GIONG_HET' ? 'Giọng của bạn không còn trên máy đọc. Bạn ghi lại giọng nhé.' : /^[A-Z_]+$/.test(m) || !/[À-ỹ]/.test(m) ? 'Chưa làm được, bạn thử lại sau 1 phút nhé.' : m);
  }

  /* ---------- đọc một đoạn chữ bằng giọng của học viên, tô chữ đang đọc (dùng chung cách tô của karaoke.js) ---------- */
  function chia(ws) {   // mỗi khúc tối đa khoảng 240 ký tự, ưu tiên cắt cuối câu
    var R = [], a = 0, n = 0, cuoi = -1;
    for (var i = 0; i < ws.length; i++) {
      n += ws[i].w.length + 1;
      if (n > 240 && i > a) { var z = cuoi >= a ? cuoi + 1 : i; R.push([a, z]); a = z; n = 0; cuoi = -1; for (var k = a; k <= i; k++) { n += ws[k].w.length + 1; if (/[.!?]["”')\]]*$/.test(ws[k].w)) cuoi = k; } continue; }
      if (/[.!?]["”')\]]*$/.test(ws[i].w)) cuoi = i;
    }
    if (a < ws.length) R.push([a, ws.length]); return R;
  }
  function dung() {
    var s = T; T = null; if (!s) return; cancelAnimationFrame(s.raf); if (AU) { AU.onended = null; AU.pause(); } NightKara.to(s.el, s.ws, -1); s.ui('nghi');
  }
  function doc(el, wi, ui) {
    dung(); NightKara.stop(); try { speechSynthesis.cancel(); } catch (e) {}
    var ws = NightKara.words(NightKara.text ? NightKara.text(el) : el.textContent); if (!ws.length) return;
    AU = AU || new Audio(); AU.onended = null; if (window.NightVoice && NightVoice.unlock) NightVoice.unlock(AU);   // iPhone: mở khoá âm thanh ngay lúc chạm
    var ma = Math.random().toString(36).slice(2, 12), s = T = { el: el, ui: ui, text: el.textContent, ws: ws, tt: 'cho', raf: 0, D: chia(ws).map(function (r, i) { return { a: r[0], z: r[1], t: ws.slice(r[0], r[1]).map(function (w) { return w.w; }).join(' '), luot: ma + Math.floor(i / 8) }; }) };
    ui('cho');
    san().then(function () {
      if (T !== s) return;
      if (!V) { dung(); return ghiGiong(function () { doc(el, wi, ui); }); }
      return phat(s, s.D.findIndex(function (d) { return wi < d.z; }), wi);
    }).catch(function (e) { if (T !== s) return; dung(); hong(e, function () { doc(el, wi, ui); }); });
  }
  function hong(e, lai) { if (e.j && e.j.error === 'GIONG_HET') { hetGiong(); loi(e); return ghiGiong(lai); } loi(e, dongBang); }
  function tai(s, i) {
    var d = s.D[i]; if (d.p) return d.p;
    d.p = (async function () {
      var k = V.at + '|' + d.t, bl = KHO[k];
      if (!bl) { var r = await NK.may({ kind: 'gmdoc', giong: V.giong, text: d.t, luot: d.luot }, 90); bl = KHO[k] = new Blob([Uint8Array.from(atob(r.audio), function (c) { return c.charCodeAt(0); })], { type: 'audio/mpeg' }); }
      d.url = URL.createObjectURL(bl);
      d.dai = await new Promise(function (ok) { var a = new Audio(d.url), x = d.t.length / 15; a.onloadedmetadata = function () { ok(isFinite(a.duration) ? a.duration : x); }; a.onerror = function () { ok(x); }; setTimeout(function () { ok(x); }, 4000); });
      var W = s.ws.slice(d.a, d.z), c = NightKara.weights(W), g = c[c.length - 1]; d.m = W.map(function (_, n) { return c[n] / g * d.dai; });
      NK.nghe(bl, 'en', { tu: 1 }).then(function (x) { khop(d, W, x.words); }).catch(function () {});   // có mốc từng chữ thì tô khớp hẳn, chưa có thì tô theo ước lượng
    })();
    d.p.catch(function () { d.p = null; });
    return d.p;
  }
  function khop(d, W, X) {
    if (!X || X.length < W.length * .5) return; var B = X.map(function (x) { return chu(x.w); }), j = 0, m = W.map(function (w) { var a = chu(w.w); for (var k = j; k < Math.min(B.length, j + 5); k++) if (a && B[k] === a) { j = k + 1; return X[k].s; } return null; });
    for (var i = 0; i < m.length; i++) if (m[i] == null) { var z = i; while (z < m.length && m[z] == null) z++; var t0 = i ? m[i - 1] : 0, t1 = z < m.length ? m[z] : d.dai, n = z - i + 1; for (var k = i; k < z; k++) m[k] = t0 + (t1 - t0) * (k - i + (i ? 1 : 0)) / n; i = z; }
    d.m = m;
  }
  async function phat(s, i, wi) {
    cancelAnimationFrame(s.raf); AU.onended = null; AU.pause(); if (i < 0 || i >= s.D.length) return dung(); var d = s.D[i], ma = s.ma = {};
    if (!d.url) { s.tt = 'cho'; s.ui('cho'); } await tai(s, i); if (T !== s || s.ma !== ma) return;
    AU.src = d.url; AU.playbackRate = toc; AU.onended = function () { if (T === s && s.ma === ma) phat(s, i + 1, 0).catch(function (e) { if (T === s) { dung(); hong(e, function () {}); } }); };
    var w0 = Math.max(0, wi - d.a);
    if (w0) { if (AU.readyState < 1) await new Promise(function (ok) { AU.onloadedmetadata = ok; AU.load(); setTimeout(ok, 3000); }); AU.playbackRate = toc; try { AU.currentTime = d.m[w0]; } catch (e) {} if (T !== s || s.ma !== ma) return; }
    try { await AU.play(); } catch (e) { if (T !== s || s.ma !== ma) return; s.tt = 'nghi'; return s.ui('nghi'); }
    if (T !== s || s.ma !== ma) return; s.tt = 'phat'; s.ui('phat'); s.i = i; if (s.D[i + 1]) tai(s, i + 1).catch(function () {});   // tải trước một khúc
    var truoc = -1; (function chay() {
      if (T !== s || s.ma !== ma) return; if (!s.el.isConnected || !s.el.offsetParent || s.el.textContent !== s.text) return dung();
      var t = AU.currentTime, w = 0; while (w < d.m.length - 1 && d.m[w + 1] <= t) w++; if (w !== truoc) { truoc = w; NightKara.to(s.el, s.ws, d.a + w); } s.raf = requestAnimationFrame(chay);
    })();
  }
  /* gắn giọng của mình vào một đoạn chữ. bat() = lúc này có dùng giọng của mình không; ui(trạng thái: cho | phat | nghi) */
  function ganDoc(el, bat, ui) {
    el.__kbThay = function (kieu, wi) {
      var co = bat(); if (co === null) return true; if (!co) return false;
      if (T && T.el === el && T.text === el.textContent) {
        if (T.tt === 'cho') return true;
        if (kieu === 'tu') { var s = T, i = s.D.findIndex(function (d) { return wi < d.z; }); phat(s, i, wi).catch(function (e) { if (T === s) { dung(); hong(e, function () {}); } }); return true; }
        if (T.tt === 'phat') { AU.pause(); T.tt = 'nghi'; ui('nghi'); } else { T.tt = 'phat'; ui('phat'); AU.play().catch(function () {}); }
        return true;
      }
      doc(el, wi, ui); return true;
    };
  }

  /* ---------- ghi giọng một lần (câu đọc cũng là lời đồng ý) ---------- */
  var BANG = null; function dongBang() { if (BANG) BANG.dong(); }
  function cho(o, t) { o.innerHTML = '<div class="gt-cho"><span class="gt-x"></span>' + t + '</div>'; }
  function ghiGiong(xong) {
    css(); var truoc = BANG, g = null, L = null, K = BANG = BanKhac.khung('Cho web nghe giọng của bạn', 'Chỉ làm một lần, khoảng 20 giây.', { chong: true, khiDong: function () { BANG = truoc && truoc.mo() ? truoc : null; if (g) g.huy(); } }), o = K.than;
    async function lay(nhac) {
      cho(o, 'Đang lấy đoạn đọc'); try { L = await NK.may({ kind: 'gmcau' }, 40); } catch (e) { if (K.mo()) { K.dong(); loi(e); } return; } if (!K.mo()) return;
      var c = esc(L.cau); L.tu.forEach(function (t) { c = c.replace(new RegExp('\\b' + t + '\\b'), '<mark>' + t + '</mark>'); });
      o.innerHTML = '<div class="gt"><h4>Đọc to đoạn này để web nhớ giọng bạn</h4><p' + (nhac ? ' class="gt-loi">' + esc(nhac) : '>Ngồi chỗ yên, đọc như đang nói chuyện.') + '</p><div class="gt-doc">' + c + '</div></div><p class="bk-chan" style="text-align:left">Đoạn trên nghĩa là bạn đồng ý cho Night IELTS dùng giọng này để đọc câu của bạn. Chỉ mình bạn nghe được, xoá lúc nào cũng được ở trang Nghe chính mình.</p>';
      g = NK.ghi({ toida: 45, toithieu: 9, tho: true, nhac: 'Bấm rồi đọc hết đoạn', xong: gui }); o.querySelector('.gt').appendChild(g); o.scrollTop = 0;
    }
    async function gui(b) {
      g = null; cho(o, 'Web đang học giọng của bạn, khoảng 10 giây');
      try {
        var w = await NK.wav(b, 24000); if (w.giay < 8) return lay('Bản ghi hơi ngắn. Bạn đọc hết đoạn nhé.'); if (w.to < .03) return lay('Tiếng nhỏ quá. Bạn nói gần micro hơn nhé.');
        var r = await NK.may({ kind: 'gmtao', phieu: L.phieu, giong: V && V.giong || '', file: { name: 'giong.wav', type: 'audio/wav', b64: await NK.b64(w.blob) } }, 90);
        V = { giong: r.giong, at: Date.now(), dongY: L.cau, uid: NK.uid }; try { await NK.fs.setDoc(NK.fs.doc(NK.db, 'myVoice', NK.uid), V); } catch (e) { bao('Giọng đã tạo nhưng chưa lưu được, đóng trang là mất.'); }
        if (!K.mo()) return; K.dong(); xong();
      } catch (e) { if (!K.mo()) return; if (e.j && e.j.error === 'NGHE_KHAC') return lay('Máy nghe được: “' + String(e.j.nghe || '').slice(0, 120) + '”. Chưa đúng đoạn trên màn hình, bạn đọc lại chậm hơn nhé.'); K.dong(); loi(e); }
    }
    if (AU && window.NightVoice && NightVoice.unlock) NightVoice.unlock(AU);
    lay();
  }

  /* ---------- 1. nói tiếng Việt, nghe chính mình trả lời câu hỏi này ---------- */
  var PH = { 1: ['1', 'khoảng 30 đến 60 chữ, 2 đến 4 câu', 60, 'Nói khoảng 20 giây: trả lời luôn, rồi nói vì sao.'], 2: ['2', 'khoảng 130 đến 180 chữ, đi lần lượt các gợi ý trên thẻ', 120, 'Nói 1 đến 2 phút, đi lần lượt các gợi ý trên thẻ.'], 3: ['3', 'khoảng 60 đến 100 chữ', 90, 'Nói khoảng 40 giây: ý kiến của bạn, vì sao, ví dụ.'] };
  function dan(q, cap) {
    var h = PH[q.p] || PH[1];
    return 'Người nói là học viên đang trả lời câu hỏi IELTS Speaking Part ' + h[0] + ' này: """' + q.t.slice(0, 900) + '""".\n"en" là câu trả lời tiếng Anh cho ĐÚNG câu hỏi đó, dựng từ ý trong "vi", ngôi thứ nhất, văn nói tự nhiên, có viết tắt như I\'m, it\'s. Câu đầu trả lời thẳng câu hỏi. Giữ đủ ý và chi tiết của học viên, sắp lại cho mạch lạc, bỏ chỗ nói lặp. KHÔNG bịa thêm sự việc, tên, con số. Độ dài ' + h[1] + '; học viên nói ít ý thì viết ngắn hơn, không kéo dài. Hiểu đúng từ địa phương (mô là đâu, răng là sao, rứa là vậy, chi là gì). ' +
      (cap === 'cao' ? 'Trình độ band 7 đến 7.5: có vài cụm từ hay đi với nhau tự nhiên, câu dài ngắn xen kẽ, vẫn là lời nói chứ không phải văn viết.' : 'Trình độ band 6: từ thông dụng, câu ngắn, dễ nói lại.') + ' Không gạch đầu dòng, không ký hiệu, không giải thích.';
  }
  function moBang(q) {
    css(); if (!P().me() || BanKhac.dangMo('gtNut')) return;
    var ghi = null, K = BANG = BanKhac.khung('Nghe chính mình trả lời', q.t, { nut: 'gtNut', khiDong: function () { if (BANG === K) BANG = null; if (ghi) ghi.huy(); dung(); } }), o = K.than; cho(o, 'Đang mở');
    san().then(function () { if (!K.mo()) return; NHO[q.k] ? xem(NHO[q.k]) : noi(); }).catch(function (e) { if (K.mo()) { K.dong(); loi(e); } });
    function noi() {
      dung(); var h = PH[q.p] || PH[1];
      o.innerHTML = '<div class="gt"><h4>Nói ý của bạn bằng tiếng Việt</h4><p>' + h[3] + ' Web đổi thành câu trả lời tiếng Anh rồi đọc bằng giọng của bạn.</p></div>' + (NK.goi() === 'du' ? '' : '<p class="bk-chan">' + (NK.goi() === 'free' ? 'Tài khoản miễn phí nghe thử 2 câu.' : 'Gói của bạn nghe thử 10 câu.') + ' Astra nghe 25 câu mỗi ngày.</p>');
      ghi = NK.ghi({ toida: h[2], toithieu: 3, nhac: 'Bấm rồi nói tiếng Việt', dang: function () { dung(); NightKara.stop(); NK.nongViet(); }, xong: async function (b) {
        ghi = null; cho(o, 'Đang nghe lại lời bạn nói');
        try { var r = await NK.ngheViet(b, { dich: dan(q, 'de'), toida: q.p === '2' ? 3200 : 2000 }); if (r.text.length < 8) throw new Error('Nghe chưa rõ, bạn nói lại nhé.'); if (!K.mo()) return; xem(NHO[q.k] = { vi: r.text, en: { de: r.en }, cap: 'de', nghi: r.nghi }); }
        catch (e) { if (!K.mo()) return; noi(); loi(e, K.dong); } } });
      o.querySelector('.gt').appendChild(ghi);
    }
    function xem(r) {
      var I = NK.IC;
      o.innerHTML = '<div class="gt"><label for="gtVi">Web nghe bạn nói thế này. Sai chữ nào bạn sửa chữ đó.</label><textarea id="gtVi" maxlength="2500"></textarea>' + (r.nghi.length ? '<p class="nghi">Web chưa chắc chỗ: ' + r.nghi.map(function (x) { return '<b>' + esc(x) + '</b>'; }).join(', ') + '</p>' : '') + '<div class="gt-n"><button type="button" data-g="lai">' + I.mic + 'Nói lại</button></div></div>' +
        '<div class="gt"><h4>Câu trả lời của bạn</h4><div class="gt-n chinh" style="margin:12px 0 14px"><button type="button" class="dam" id="gtNghe"></button><button type="button" data-g="cham"></button><button type="button" data-g="cap"></button></div><p class="gt-en" id="gtEn"></p></div>' +
        '<div class="gt"><h4>Giờ tới lượt bạn</h4><p>Nói lại câu này bằng tiếng Anh, web chấm điểm cho bạn.</p><div class="gt-n"><button type="button" class="vang" data-g="noi">' + I.mic + 'Tôi nói thử</button><button type="button" data-g="luu">Lưu vào ghi chú</button></div></div>' +
        '<p class="bk-chan">Chạm vào một chữ để nghe từ chữ đó. <a href="/giong-minh.html" style="color:#40308A;font-weight:800">Ghi lại hoặc xoá giọng</a></p>';
      var ta = o.querySelector('#gtVi'), en = o.querySelector('#gtEn'), b = o.querySelector('#gtNghe'), nut = function (k) { return o.querySelector('[data-g=' + k + ']'); }, ban = false, tt = 'nghi'; ta.value = r.vi;
      function khac() { return gonG(ta.value) !== gonG(r.vi) || !r.en[r.cap]; }
      function ve(xoay) {
        ta.style.height = 'auto'; ta.style.height = Math.min(260, ta.scrollHeight + 4) + 'px';
        var k = khac(); var moi = r.en[r.cap] || r.en.de || r.en.cao || ''; if (en.textContent !== moi) en.textContent = moi; en.classList.toggle('cu', k || ban); b.disabled = ban; ta.disabled = ban; nut('cap').disabled = ban || k; nut('noi').disabled = nut('luu').disabled = ban || k;
        b.innerHTML = ban ? '<span class="gt-x"></span>Đang đổi' : k ? 'Đổi sang tiếng Anh' : tt === 'cho' ? '<span class="gt-x"></span>Đang chuẩn bị giọng của bạn' : tt === 'phat' ? I.ngung + 'Dừng' : I.phat + (T && T.el === en ? 'Nghe tiếp' : 'Nghe bằng giọng của tôi');
        nut('cham').textContent = toc === 1 ? 'Chậm lại' : 'Tốc độ thường'; nut('cap').textContent = r.cap === 'de' ? 'Viết cho band 7' : 'Viết dễ nói hơn'; nut('lai').disabled = ban;
      }
      async function doi(cap) {   // viết lại câu tiếng Anh từ chữ đã sửa, hoặc ở mức khác
        var t = gonG(ta.value); if (t.length < 4) return bao('Bạn viết lại ý mình muốn nói nhé.'); dung(); var moi = t !== gonG(r.vi); if (!moi && r.en[cap]) { r.cap = cap; return ve(); } ban = true; ve();
        try { var k = await NK.chat('Bạn nhận lời nói tiếng Việt trong khoá "vi". ' + dan(q, cap) + ' Trả về đúng 1 JSON {"en":"..."}', JSON.stringify({ vi: t }), { toida: q.p === '2' ? 2000 : 1200, nhiet: .4 }); if (!k.en) throw new Error('Chưa đổi được, bạn thử lại nhé.'); if (moi) { r.en = {}; r.vi = t; r.nghi = []; var x = o.querySelector('.nghi'); if (x) x.remove(); } r.en[cap] = String(k.en).trim(); r.cap = cap; }
        catch (e) { if (K.mo()) loi(e, K.dong); }
        ban = false; if (K.mo()) ve();
      }
      ganDoc(en, function () { return khac() || ban ? null : true; }, function (x) { tt = x; if (en.isConnected) setTimeout(ve, 0); }); NightKara.attach(en, null); ta.oninput = function () { if (T) dung(); ve(); }; ve();
      b.onclick = function () { if (khac()) doi(r.cap); else en.__kbThay('nut', 0); };
      nut('lai').onclick = noi; nut('cap').onclick = function () { doi(r.cap === 'de' ? 'cao' : 'de'); };
      nut('cham').onclick = function () { toc = toc === 1 ? .8 : 1; if (AU) AU.playbackRate = toc; ve(); };
      nut('luu').onclick = function () { BanKhac.luuY(r.en[r.cap]); this.textContent = 'Đã lưu vào ghi chú'; this.disabled = true; };
      nut('noi').onclick = function () { K.dong(); var x = document.getElementById('recSection'); if (x && x.classList.contains('hidden') && window.startRetry) startRetry(); var m = document.getElementById('recSection'), c = document.getElementById('recBtn'); if (m) m.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (c) c.focus({ preventScroll: true }); };
    }
  }
  function nut(q) {   // night-bankhac.js gọi khi vẽ hàng nút dưới câu hỏi
    if (!mo()) return null; css(); var b = document.createElement('button'); b.type = 'button'; b.id = 'gtNut'; b.className = 'bk-nut tim';
    b.innerHTML = '<span class="h"><img src="/khoahoc/img/ira/speech_woman_1523.webp" alt=""></span><span class="c">Nói tiếng Việt, nghe chính mình trả lời</span>';
    b.onclick = function () { moBang({ t: String(q.text), k: String(q.text), p: String(q.part || '1') }); }; return b;
  }

  /* ---------- 2. "Giọng của tôi" ở bản sửa ---------- */
  function ganSua() {
    var el = document.getElementById('resRefinedAnswer'); if (!el || !window.NightKara) return; if (NightKara) NightKara.khiDoc = dung;
    ganDoc(el, function () { try { return localStorage.getItem('nvGiongToi') === '1' && mo(); } catch (e) { return false; } }, function (tt) {
      var b = document.querySelector('[data-kara=resRefinedAnswer]'), i = b && b.querySelector('i'); if (!i) return; i.className = 'fa-solid ' + (tt === 'cho' ? 'fa-spinner fa-spin' : tt === 'phat' ? 'fa-pause' : 'fa-play'); b.setAttribute('aria-label', tt === 'phat' ? 'Tạm dừng' : 'Nghe');
    });
  }
  window.GiongToi = { mo: mo, nut: nut, dung: dung };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ganSua); else ganSua();
})();
