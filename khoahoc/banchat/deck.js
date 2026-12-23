/* Khung slide khoá "Hiểu bản chất, nói tự nhiên". Mỗi buổi: NightDeck.render({ id, n, session, title, box, slides:[...] })
   Loại slide: cover · text · cards · scene · scale · ladder · vs · grid · quiz · sort · elevate · sample · qa · rec · compare · write · list
   Chữ giàu: **đậm**, *nghiêng*, [[cụm tiếng Anh|in]] = tô màu theo vị trí + bấm để nghe (in · into · out · lid · topic) */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, D, S = [], cur = 0, store, raf = 0, REC = {}, items = [];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var rich = function (s) { return esc(s).replace(/\[\[(.+?)\|(\w+)\]\]/g, '<span class="hl $2" role="button" tabindex="0" data-say="$1">$1</span>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>'); };
  var plain = function (s) { return String(s).replace(/\[\[(.+?)\|\w+\]\]/g, '$1').replace(/\*/g, ''); };
  var ICO = '<svg viewBox="0 0 10 10" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 3h2v4H0zM2 2h1v6H2zM3 1h1v8H3zM4 0h1v10H4zM6 3h1v4H6zM8 1h1v8H8z"/></svg>';
  var spk = function (t) { return '<button class="spk cut" data-say="' + esc(plain(t)) + '" aria-label="Nghe: ' + esc(plain(t).slice(0, 60)) + '">' + ICO + '</button>'; };
  var IMG = function (n) { var m = (window.NV_PREVIEW || {}).img; return '<img src="' + (m ? m[n] : '../img/ira/' + n + '.webp') + '" alt="" loading="lazy">'; };
  var POS = { in: 'Ở TRONG', into: 'ĐI VÀO', out: 'THOÁT RA', lid: 'NẮP HỘP', topic: 'CHỦ ĐỀ' };
  function say(t, el) {
    try {
      speechSynthesis.cancel(); document.querySelectorAll('.spk.on').forEach(function (x) { x.classList.remove('on'); });
      all = null; var u = lastU = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = slow ? .72 : .95;
      if (el && el.classList.contains('spk')) { el.classList.add('on'); u.onend = u.onerror = function () { el.classList.remove('on'); }; }
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function sayAll(ps, i) { if (i >= ps.length) return; say(ps[i]); all = ps; var me = ps; if (lastU) lastU.onend = function () { if (all === me) sayAll(ps, i + 1); }; }
  var slow = false, all = null, lastU = null;

  /* ---------- Cảnh pixel: cái hộp ---------- */
  var P = null, spr = {};
  function boxScene(cv, get) {
    var bare = cv.classList.contains('scene'), W = 200, H = bare ? 105 : 120, G = 104; cv.width = W; cv.height = H; var x = cv.getContext('2d'), BX = 82, BW = 52, BY = 66, t0 = performance.now(), last = '';
    P = NightPet; var B = [0, 1, 2, 3].map(function (i) { return P.run(i, 1); }), F = {}; var fc = function (m) { return F[m] || (F[m] = P.face(m, 1)); };
    var r = function (c, a, b, w, h) { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); };
    var back = function () { r('#5B3A21', BX, BY - 6, BW, 10); r('#7A5530', BX + 2, BY - 4, BW - 4, 8); };
    var front = function () { r('#2B1A12', BX - 1, BY, BW + 2, G - BY + 1); r('#C98E58', BX, BY + 1, BW, G - BY - 1); r('#E2B07A', BX, BY + 1, BW, 2); [12, 24].forEach(function (k) { r('#A8703F', BX, BY + k, BW, 1); }); r('#A8703F', BX + 25, BY + 2, 2, G - BY - 3); r('#FFD66B', BX + 21, BY + 13, 10, 8); r('#2B1A12', BX + 25, BY + 15, 2, 4); };
    (function loop(now) {
      if (!cv.isConnected) return; var m = get(); if (m !== last) { last = m; t0 = now || performance.now(); }
      var t = Math.max(0, (now || t0) - t0) / 1000; x.clearRect(0, 0, W, H);
      if (!bare) { r(getComputedStyle(document.body).getPropertyValue('--hill').trim(), 0, G, W, 4); r('#A8703F', 0, G + 4, W, 12); }
      var bust = function (mood, dx, dy) { x.drawImage(fc(mood), BX + 6 + (dx || 0), BY - 29 + (dy || 0)); }, body = function (px, py, f) { x.drawImage(B[f], Math.round(px), Math.round(py)); }, run = Math.floor(t * 9) % 3, bob = Math.sin(t * 3) > 0 ? 0 : 1;
      if (m === 'in') { back(); bust('lolang', 0, bob); front(); }
      else if (m === 'into') { var q = t % 3.2; back(); if (q < 1) { front(); body(-22 + q * 70, G - 17, run); } else if (q < 1.7) { var k = (q - 1) / .7; body(48 + k * 48, G - 17 - Math.sin(k * 3.14) * 52 - k * 22 + (k > .7 ? (k - .7) * 90 : 0), 3); front(); } else { bust('ngacnhien', 0, bob); front(); } }
      else if (m === 'out') { var o = t % 3.4; back(); if (o < .8) { bust('taptrung', 0, bob * 2); front(); } else if (o < 1.5) { var j = (o - .8) / .7; front(); body(96 + j * 40, BY - 14 - Math.sin(j * 3.14) * 34 + j * 35, 3); } else { front(); body(136 + (o - 1.5) * 42, G - 17, run); } }
      else if (m === 'lid') { back(); bust('khoc', 0, 2); [0, 1, 2, 3, 4, 5].forEach(function (i) { var a = (t * .8 + i / 6) % 1, d = i % 2 ? 1 : -1; r(i % 3 ? '#7CC4EE' : '#F4A6A6', BX + 26 + d * (8 + a * 38), BY - 24 - Math.sin(a * 3.14) * 22 + a * 40, 3, 4); }); front(); }
      else if (m === 'stuck') { back(); bust(t % 4 < 3 ? 'buon' : 'met', Math.sin(t * 22) > 0 && t % 4 < 1 ? 1 : 0, 4); front(); r('#2B1A12', BX - 5, BY - 34, 3, 40); r('#2B1A12', BX + BW + 2, BY - 34, 3, 40); r('#2B1A12', BX - 5, BY - 36, BW + 10, 4); [0, 1, 2, 3].forEach(function (i) { r('#2B1A12', BX + 8 + i * 12, BY - 34, 2, 34); }); }
      else if (m === 'help') { var h = Math.min(1, (t % 3) / 1.6); back(); if (h < 1) { bust('lolang', 0, -h * 20); } front(); r('#E2B07A', BX + 24, 0, 5, 24 - h * 18); if (h >= 1) body(136, G - 17, 0); }
      else if (m.slice(0, 2) === 'f_') surface(m, t, r, body, bob, run, function (mood, px, py) { x.drawImage(fc(mood), Math.round(px), Math.round(py)); });
      requestAnimationFrame(loop);
    })(t0);
  }

  /* Cảnh buổi 2: bề mặt là chiếc điện thoại khổng lồ. f_on đứng lên · f_lean tựa vào · f_hook mắc câu · f_go chạy tiếp · f_off nhảy khỏi */
  function surface(m, t, r, body, bob, run, face) {
    var X = 58, Y = 62, W = 84;
    var phone = function (lit, dx) {
      var o = X + (dx || 0); r('#2B1A12', o, Y, W, 42); r('#4B3A30', o + 1, Y + 1, W - 2, 2); r(lit ? '#8FD3EE' : '#3A2F2A', o + 6, Y + 5, W - 16, 32); r('#6D5648', o + W - 7, Y + 18, 4, 6);
      if (lit) ['#EF5B5B', '#FFD66B', '#4E9A4B', '#FFFFFF', '#6A4BB0', '#E8762C', '#1F6FA8', '#F4A6A6'].forEach(function (c, i) { r(c, o + 12 + i % 4 * 15, Y + 9 + (i > 3 ? 14 : 0), 9, 9); });
    };
    if (m === 'f_on') { phone(1); body(X + 30, Y - 17, 0); }
    else if (m === 'f_lean') {
      var q = t % 4, gone = q > 2.2; r('#5B3A21', 40, 101, 120, 3); if (!gone) phone(1); else phone(0, 26 + Math.min(40, (q - 2.2) * 90));
      if (!gone) face(q > 1.6 ? 'nghi' : 'chao', 40, Y - 31 + bob); else { var f = Math.min(1, (q - 2.2) / .35); face(f < 1 ? 'ngacnhien' : 'choang', 30, Y - 31 + f * f * 39); }
    }
    else if (m === 'f_hook') { var d = Math.round(Math.sin(t * 2) * 3); phone(1); r('#6D5648', 99, 0, 1, 18 + d); r('#8B8F99', 98, 16 + d, 3, 5); r('#8B8F99', 100, 20 + d, 6, 2); r('#8B8F99', 104, 17 + d, 2, 4); face(t % 5 < 3 ? 'yeu' : 'met', 79, 20 + d); }
    else if (m === 'f_go') { r('#2B1A12', 30, 90, 140, 14); r('#6D5648', 32, 91, 136, 4); for (var i = 0; i < 10; i++) r('#FFD66B', 32 + ((i * 14 - t * 40) % 136 + 136) % 136, 92, 5, 2); [40, 100, 156].forEach(function (k) { r('#8B8F99', k, 97, 6, 6); }); body(88, 73, run); r('#FFFFFF', 74 - (t * 40 % 14), 78, 7, 1); r('#FFFFFF', 70 - (t * 34 % 12), 84, 5, 1); }
    else if (m === 'f_off') { var o = t % 4; phone(o < 1.3); if (o < 1.3) body(X + 30, Y - 17, 0); else if (o < 2) { var j = (o - 1.3) / .7; body(X + 30 + j * 56, Y - 17 - Math.sin(j * 3.14) * 24 + j * 42, 3); } else body(X + 86 + (o - 2) * 40, 87, run); }
  }

  /* ---------- Vẽ từng loại slide ---------- */
  var head = function (s) { return '<div class="head"><div><h2>' + rich(s.title) + '</h2>' + (s.lead ? '<p class="lead">' + rich(s.lead) + '</p>' : '') + '</div>' + (s.night ? '<div data-night="' + s.night + '" data-px="4"></div>' : '') + '</div>'; };
  var K = function (s, i) { return s.key + '-' + i; };
  var T = {
    cover: function (s) { return '<div class="cv"><div><p class="k">' + esc(s.kicker) + '</p><h1>' + rich(s.title) + '</h1><p class="s">' + rich(s.lead) + '</p><div class="row"><button class="btn go cut" data-next>Bắt đầu</button></div></div><div class="art"><canvas class="scene" data-scene="' + s.scene + '"></canvas></div></div>'; },
    text: function (s) { return head(s) + (s.html || ''); },
    grid: function (s) { return head(s) + '<div class="' + (s.cols === 2 ? 'g2' : 'g3') + '">' + s.items.map(function (x) { return '<div class="bx cut">' + (x.img ? IMG(x.img) : '') + '<h3 class="' + (x.pos || '') + '">' + rich(x.h) + '</h3><p>' + rich(x.p) + '</p>' + (x.list ? '<ul class="pl">' + x.list.map(function (l) { return '<li>' + spk(l.en) + '<span><b class="en">' + esc(l.en) + '</b><br><small>' + rich(l.vi) + '</small></span></li>'; }).join('') + '</ul>' : '') + '</div>'; }).join('') + '</div>' + (s.foot ? '<p class="why">' + rich(s.foot) + '</p>' : ''); },
    cards: function (s) { return head(s) + '<div class="cards">' + s.items.map(function (c) { var pos = c.pos || s.pos; return '<div class="cd cut" role="button" tabindex="0"><div class="f">' + IMG(c.img) + '<b class="' + pos + '">' + esc(c.phrase) + '</b></div><div class="bk"><div class="h"><b class="' + pos + '">' + esc(c.phrase) + '</b>' + spk(c.phrase) + '</div><p class="vi">' + rich(c.vi) + '</p><p class="pic">' + rich(c.pic) + '</p><div class="h"><p class="ex">' + rich(c.ex) + '</p>' + spk(c.ex) + '</div><small>' + esc(c.reg) + '</small></div></div>'; }).join('') + '</div><div class="row" style="margin-top:16px"><button class="btn l cut" data-flip>Lật tất cả</button><span style="color:var(--soft)">Đoán nghĩa từ hình trước, rồi bấm thẻ để kiểm tra.</span></div>'; },
    scene: function (s) { return head(s) + '<div class="sc"><canvas class="cut" data-scene="' + s.items[0].scene + '"></canvas><div><div class="tabs">' + s.items.map(function (x, i) { return '<button class="cut ' + x.pos + '" data-tab="' + i + '" aria-pressed="' + !i + '">' + esc(x.tab) + '</button>'; }).join('') + '</div><div class="tb"></div></div></div>'; },
    scale: function (s) { return head(s) + '<div class="scale">' + s.items.map(function (x) { return '<div class="r"><b class="' + (x.pos || s.pos) + '">' + esc(x.en) + '</b><p>' + rich(x.vi) + '</p>' + spk(x.ex || x.en) + '</div>'; }).join('') + '</div>' + (s.foot ? '<p class="why">' + rich(s.foot) + '</p>' : ''); },
    ladder: function (s) { var L = ['Rõ ý', 'Có hình', 'Hình + chi tiết']; return head(s) + '<div class="lad">' + s.steps.map(function (x, i) { return '<div class="st cut"><span class="lb">' + L[i] + '</span><span class="q' + (i ? ' hid' : '') + '">' + rich(x) + '</span>' + spk(x) + '</div>'; }).join('') + '</div><p class="why"><b>Vì sao hay hơn:</b> ' + rich(s.why) + '</p>'; },
    vs: function (s) { return head(s) + '<div class="vs">' + s.items.map(function (x) { return '<div class="r"><div>' + rich(x.vi) + '</div><div class="row"><b class="in">' + esc(x.en) + '</b>' + spk(x.en) + '</div><span>' + rich(x.why) + '</span></div>'; }).join('') + '</div>'; },
    quiz: function (s) { return head(s) + '<div class="qz">' + s.items.map(function (x, i) { return '<div class="qi cut' + (x.img ? ' pic' : '') + '" data-q="' + i + '">' + (x.img ? IMG(x.img) : '') + '<div><div class="q">' + rich(x.q) + '</div><div class="op"></div><p class="fb"></p></div></div>'; }).join('') + '</div><p class="score"></p>'; },
    elevate: function (s) { return head(s) + '<div class="qz elv">' + s.items.map(function (x, i) { return '<div class="qi cut" data-q="' + i + '"><div class="q">' + rich(x.q) + '</div><div class="op"></div><p class="fb"></p></div>'; }).join('') + '</div><p class="score"></p>'; },
    sample: function (s) { return head(s) + '<div class="row" style="margin-bottom:14px">' + (s.say !== false ? '<button class="btn cut" data-all>' + ICO.replace('<svg', '<svg width="18"') + 'Nghe cả bài</button>' : '') + '<span style="color:var(--soft)">Bấm cụm có màu để nghe riêng.</span></div><div class="sm">' + s.text.map(function (p) { return '<p>' + rich(p) + '</p>'; }).join('') + '</div>' + (s.foot ? '<p class="why">' + rich(s.foot) + '</p>' : ''); },
    qa: function (s) { return head(s) + '<div class="qa">' + s.items.map(function (x) { return '<div class="i"><div><h3>' + esc(x.q) + '</h3><p>' + rich(x.a) + '</p></div>' + spk(x.a) + '</div>'; }).join('') + '</div>'; },
    rec: function (s) { return head(s) + '<div class="rec"><div>' + (s.cue ? '<div class="cue cut"><h3>' + esc(s.cue.q) + '</h3>You should say:<ul>' + s.cue.b.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></div>' : '<ul class="pl">' + s.qs.map(function (q) { return '<li>' + spk(q) + '<b>' + esc(q) + '</b></li>'; }).join('') + '</ul>') + (s.bank ? '<h3 style="margin-top:18px">Chọn 2 đến 3 cụm để dùng</h3><div class="chips">' + s.bank.map(function (b) { return '<span class="cut">' + esc(b) + '</span>'; }).join('') + '</div>' : '') + '</div><div><div class="clock">' + mmss(s.time) + '</div><div class="row">' + (s.prep ? '<button class="btn l cut" data-prep>Chuẩn bị 1 phút</button>' : '') + '<button class="btn r cut" data-rec>Ghi âm</button></div><p class="fb rm"></p><div class="au"></div>' + (s.ai ? '<p style="margin-top:16px"><a class="btn g cut" href="../../speaking.html" target="_blank" rel="noopener">Luyện với AI chấm</a></p>' : '') + '</div></div>'; },
    compare: function (s) { return head(s) + '<div class="g2 cmp">' + s.pair.map(function (p) { return '<div class="bx cut"><h3>' + esc(p[1]) + '</h3><div data-au="' + p[0] + '"></div></div>'; }).join('') + '</div><h3 style="margin-top:20px">Nghe lại và tự kiểm</h3><ul class="pl">' + s.check.map(function (c, i) { return '<li><button class="spk cut" data-ck="' + i + '" aria-pressed="false" aria-label="Đánh dấu"></button><span>' + rich(c) + '</span></li>'; }).join('') + '</ul>'; },
    write: function (s) { return head(s) + (s.bank ? '<div class="chips" style="margin-bottom:14px">' + s.bank.map(function (b) { return '<span class="cut">' + esc(b) + '</span>'; }).join('') + '</div>' : '') + '<textarea aria-label="Bài viết" placeholder="' + esc(s.ph) + '"></textarea><div class="row" style="margin-top:12px"><button class="btn l cut" data-model>Xem bài mẫu</button><span class="wc"></span></div><div class="sm mdl" hidden style="margin-top:14px"></div>'; },
    list: function (s) { return head(s) + '<ol class="hw">' + s.items.map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ol>' + (s.links ? '<div class="row" style="margin-top:22px">' + s.links.map(function (l) { return '<a class="btn cut" href="' + esc(l[1]) + '">' + esc(l[0]) + '</a>'; }).join('') + '</div>' : ''); }
  };
  T.moods = function (s) { return head(s) + '<div class="mdg">' + Object.keys(NightPet.MOODS).map(function (k) { return '<div><div data-night="' + k + '" data-px="3"></div>' + NightPet.MOODS[k].ten + '</div>'; }).join('') + '</div>'; };
  function mmss(n) { return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); }
  function mix(a, seed) { var o = a.map(function (v, i) { return [v, Math.sin(seed * 97 + i * 31) * 1e4 % 1]; }); return o.sort(function (p, q) { return p[1] - q[1]; }).map(function (p) { return p[0]; }); }

  /* ---------- Gắn hành vi ---------- */
  function wire(el, s) {
    NightPet.mount(el);
    el.querySelectorAll('canvas[data-scene]').forEach(function (c) { boxScene(c, function () { return c.dataset.scene; }); });
    var tb = $('.tb', el);
    if (tb) { var show = function (i) { var x = s.items[i]; $('canvas', el).dataset.scene = x.scene; el.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tab == i); }); tb.innerHTML = '<p style="font-size:19px">' + rich(x.p) + '</p><ul class="pl">' + x.list.map(function (l) { return '<li>' + spk(l.en) + '<span><b class="en ' + x.pos + '">' + esc(l.en) + '</b> <small>' + rich(l.vi) + '</small></span></li>'; }).join('') + '</ul>'; }; show(0); el.addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) show(+b.dataset.tab); }); }
    if (s.type === 'quiz' || s.type === 'elevate') quiz(el, s);
    if (s.type === 'rec') rec(el, s);
    if (s.type === 'compare') { s.pair.forEach(function (p) { var b = $('[data-au="' + p[0] + '"]', el); if (REC[p[0]]) { var a = new Audio(REC[p[0]]); a.controls = true; b.appendChild(a); } else b.innerHTML = '<p>Chưa có bản ghi. Bản ghi chỉ giữ tới khi đóng trang.</p>'; }); el.addEventListener('click', function (e) { var c = e.target.closest('[data-ck]'); if (c) { var on = c.getAttribute('aria-pressed') !== 'true'; c.setAttribute('aria-pressed', on); c.style.background = on ? 'var(--out)' : ''; } }); }
    if (s.type === 'write') { var ta = $('textarea', el), wc = $('.wc', el), cnt = function () { var n = (ta.value.match(/\S+/g) || []).length; wc.textContent = n + ' từ'; }; ta.value = store.get(s.key, '') || ''; cnt(); ta.oninput = function () { cnt(); store.set(s.key, ta.value); }; $('[data-model]', el).onclick = function () { var m = $('.mdl', el); m.hidden = !m.hidden; m.innerHTML = '<p>' + rich(s.sample) + '</p><p>' + spk(s.sample) + '</p>'; }; }
  }
  function quiz(el, s) {
    var draw = function (i) {
      var q = s.items[i], box = $('[data-q="' + i + '"]', el), a = store.get(K(s, i)), op = $('.op', box), done = a !== undefined && a !== null, right = q.ans;
      op.innerHTML = mix(q.op.map(function (o, k) { return [o, k]; }), i + 1).map(function (o) { var c = !done ? '' : o[1] === right ? 'ok' : o[1] === a ? 'no' : 'dim'; return '<button class="cut ' + c + '" data-k="' + o[1] + '"' + (done ? ' disabled' : '') + '>' + rich(o[0]) + '</button>'; }).join('');
      $('.fb', box).innerHTML = done ? (a === right ? '<b class="out">Đúng rồi.</b> ' : '<b class="into">Chưa đúng.</b> ') + rich(q.why) + (q.say ? ' ' + spk(q.say) : '') : '';
      var ds = s.items.map(function (_, k) { return store.get(K(s, k)); }), d = ds.filter(function (v) { return v !== undefined && v !== null; }).length, r = ds.filter(function (v, k) { return v === s.items[k].ans; }).length;
      $('.score', el).innerHTML = d ? 'Đúng ' + r + '/' + d + (d === s.items.length ? ' · <button class="hl" data-again>Làm lại</button>' : '') : '';
      if (d === s.items.length && done) { var f = $('.head [data-night]', el); if (f) { f.dataset.night = r === d ? 'tuhao' : r >= d * .6 ? 'vui' : 'lolang'; NightPet.mount(el); } }
    };
    s.items.forEach(function (_, i) { draw(i); });
    el.onclick = function (e) { var b = e.target.closest('.op button'); if (b && !b.disabled) { var i = +b.closest('[data-q]').dataset.q; store.set(K(s, i), +b.dataset.k); draw(i); } if (e.target.closest('[data-again]')) s.items.forEach(function (_, i) { store.set(K(s, i), null); draw(i); }); };
  }
  var mr = null, tick = 0;
  function rec(el, s) {
    var ck = $('.clock', el), b = $('[data-rec]', el), msg = $('.rm', el), au = $('.au', el);
    var player = function () { if (!REC[s.key]) return; au.innerHTML = ''; var a = new Audio(REC[s.key]); a.controls = true; au.appendChild(a); }; player();
    var run = function (n, end) { clearInterval(tick); ck.textContent = mmss(n); tick = setInterval(function () { ck.textContent = mmss(--n); if (n <= 0) { clearInterval(tick); end(); } }, 1000); };
    if (s.prep) $('[data-prep]', el).onclick = function () { run(60, function () { msg.textContent = 'Hết giờ chuẩn bị. Bấm Ghi âm và nói luôn nhé.'; ck.textContent = mmss(s.time); }); };
    b.onclick = function () {
      if (mr && mr.state === 'recording') { mr.stop(); return; }
      msg.textContent = '';
      (navigator.mediaDevices ? navigator.mediaDevices.getUserMedia({ audio: true }) : Promise.reject()).then(function (st) {
        var ch = []; mr = new MediaRecorder(st); mr.ondataavailable = function (e) { ch.push(e.data); };
        mr.onstop = function () { clearInterval(tick); st.getTracks().forEach(function (t) { t.stop(); }); if (REC[s.key]) URL.revokeObjectURL(REC[s.key]); REC[s.key] = URL.createObjectURL(new Blob(ch, { type: mr.mimeType })); b.textContent = 'Ghi lại'; ck.textContent = mmss(s.time); player(); };
        mr.start(); b.textContent = 'Dừng'; run(s.time, function () { if (mr.state === 'recording') mr.stop(); });
      }).catch(function () { msg.textContent = 'Chưa mở được micro. Đồng hồ vẫn chạy để bạn luyện nói.'; run(s.time, function () { ck.textContent = mmss(s.time); }); });
    };
  }

  /* ---------- Dải đất + điều hướng ---------- */
  function land() {
    var c = $('#land canvas'), W = Math.ceil(innerWidth / 4), H = 23; c.width = W; c.height = H; var x = c.getContext('2d'), cs = getComputedStyle(document.body), v = function (n) { return cs.getPropertyValue(n).trim(); };
    x.clearRect(0, 0, W, H); for (var i = 0; i < W; i++) { var h = Math.round(5 + Math.sin(i / 17) * 2.4 + Math.sin(i / 41) * 3); x.fillStyle = v('--hill2'); x.fillRect(i, 14 - h, 1, h + 3); }
    x.fillStyle = v('--hill'); x.fillRect(0, 16, W, 2); x.fillStyle = v('--dirt'); x.fillRect(0, 18, W, 5); x.fillStyle = 'rgba(0,0,0,.16)'; for (i = 3; i < W; i += 11) x.fillRect(i, 20 + i % 2, 2, 1);
  }
  function go(i, quiet) {
    if (mr && mr.state === 'recording') mr.stop(); clearInterval(tick); all = null; try { speechSynthesis.cancel(); } catch (e) {}
    cur = Math.max(0, Math.min(S.length - 1, i)); var s = S[cur], stage = $('#stage'); stage.innerHTML = '<section class="sl on ' + s.type + '"><div class="pan cut">' + T[s.type](s) + '</div></section>'; wire(stage.firstChild, s);
    var p = cur / Math.max(1, S.length - 1); document.body.dataset.sky = p < .22 ? 0 : p < .56 ? 1 : p < .82 ? 2 : 3; land();
    var d = $('#deer'), max = innerWidth - 176; d.style.left = (84 + p * Math.max(0, max - d.offsetWidth + 8)) + 'px'; clearInterval(raf); var f = 0, k = 0; if (!quiet) raf = setInterval(function () { d.replaceChildren(NightPet.run(++f % 3, 3)); if (++k > 7) { clearInterval(raf); d.replaceChildren(NightPet.run(0, 3)); } }, 90);
    $('#n').textContent = (cur + 1) + ' / ' + S.length; $('#prev').disabled = !cur; $('#next').disabled = cur === S.length - 1; wipe();
    try { history.replaceState(null, '', location.pathname + location.search + '#s' + (cur + 1)); } catch (e) {} store.setSection && store.setSection('s' + (cur + 1));
  }
  /* bút vẽ khi dạy: không lưu */
  var ink, ix, pen = '#C2352F';
  function wipe() { if (ix) ix.clearRect(0, 0, ink.width, ink.height); }
  function pens() {
    ink = $('#ink'); ix = ink.getContext('2d'); var size = function () { ink.width = innerWidth; ink.height = innerHeight; }; size(); addEventListener('resize', function () { size(); land(); });
    var dn = null; ink.onpointerdown = function (e) { dn = [e.clientX, e.clientY]; ink.setPointerCapture(e.pointerId); }; ink.onpointerup = ink.onpointercancel = function () { dn = null; };
    ink.onpointermove = function (e) { if (!dn) return; if (e.buttons === 0 && e.pointerType !== 'touch') { dn = null; return; } ix.strokeStyle = pen; ix.lineWidth = 4; ix.lineCap = 'round'; ix.beginPath(); ix.moveTo(dn[0], dn[1]); ix.lineTo(e.clientX, e.clientY); ix.stroke(); dn = [e.clientX, e.clientY]; };
    $('#pens').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.className.indexOf('x') === 0) return wipe(); pen = b.dataset.c; this.querySelectorAll('[data-c]').forEach(function (z) { z.setAttribute('aria-pressed', z === b); }); };
  }
  function shell() {
    document.body.insertAdjacentHTML('beforeend', '<div id="bar"><a class="cut" href="' + (D.home || '../banchat.html') + '" aria-label="Về lộ trình">Lộ trình</a><span class="t px">' + esc(D.session + ' · ' + D.box) + '</span><span id="n" class="px"></span><button class="cut" id="bs" aria-pressed="false">Chậm</button><button class="cut d" id="bv">Giọng</button><button class="cut" id="bp" aria-pressed="false">Bút</button><button class="cut" id="bt">Mục lục</button></div><main id="stage"></main><div id="land"><canvas></canvas><div id="deer"></div><button id="prev" class="cut" aria-label="Slide trước"><svg width="18" height="22" viewBox="0 0 9 11" fill="currentColor" shape-rendering="crispEdges"><path d="M7 0h2v11H7zM5 1h2v9H5zM3 3h2v5H3zM1 4h2v3H1zM0 5h1v1H0z"/></svg></button><button id="next" class="cut" aria-label="Slide sau"><svg width="18" height="22" viewBox="0 0 9 11" fill="currentColor" shape-rendering="crispEdges"><path d="M0 0h2v11H0zM2 1h2v9H2zM4 3h2v5H4zM6 4h2v3H6zM8 5h1v1H8z"/></svg></button></div><canvas id="ink"></canvas><div id="pens" class="cut">' + ['#C2352F', '#1F6FA8', '#23794A', '#FFB400'].map(function (c, i) { return '<button class="cut" data-c="' + c + '" style="background:' + c + '" aria-pressed="' + !i + '" aria-label="Màu bút"></button>'; }).join('') + '<button class="x cut">Xoá</button></div><div id="toc" role="dialog" aria-label="Mục lục"><div class="bxx cut"><h2>Mục lục</h2><div id="tl"></div></div></div>');
    $('#deer').appendChild(NightPet.run(0, 3));
    var part = ''; $('#tl').innerHTML = S.map(function (s, i) { var h = s.part && s.part !== part ? '<h3>' + esc(part = s.part) + '</h3>' : ''; return h + '<button class="i" data-go="' + i + '"><i>' + (i + 1) + '</i><span>' + esc(plain(s.nav || s.title)) + '</span></button>'; }).join('');
    $('#prev').onclick = function () { go(cur - 1); }; $('#next').onclick = function () { go(cur + 1); };
    $('#bs').onclick = function () { slow = !slow; this.setAttribute('aria-pressed', slow); }; $('#bv').onclick = function () { if (window.NightVoice && NightVoice.openPicker) NightVoice.openPicker(); };
    $('#bp').onclick = function () { var on = $('#ink').classList.toggle('on'); $('#pens').classList.toggle('on', on); this.setAttribute('aria-pressed', on); if (!on) wipe(); };
    $('#bt').onclick = function () { $('#toc').classList.add('on'); }; $('#toc').onclick = function (e) { var b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); if (b || e.target === this) this.classList.remove('on'); };
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-say]'); if (a) { e.stopPropagation(); return say(a.dataset.say, a); }
      if (e.target.closest('[data-all]')) return sayAll(S[cur].text.map(plain), 0);
      if (e.target.closest('[data-next]')) return go(cur + 1);
      var h = e.target.closest('.hid'); if (h) return h.classList.remove('hid');
      var fa = e.target.closest('[data-flip]'); if (fa) { var cs = document.querySelectorAll('.cd'), on = fa.textContent === 'Lật tất cả'; cs.forEach(function (c) { c.classList.toggle('fl', on); }); fa.textContent = on ? 'Úp tất cả' : 'Lật tất cả'; return; }
      var c = e.target.closest('.cd'); if (c) c.classList.toggle('fl');
    });
    document.addEventListener('keydown', function (e) {
      if (/TEXTAREA|INPUT/.test(e.target.tagName)) return; if (e.key === 'ArrowRight' || e.key === 'PageDown') go(cur + 1); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(cur - 1); else if (e.key === 'Escape') $('#toc').classList.remove('on');
      else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.cd,.hl')) { e.preventDefault(); e.target.click(); }
    });
    var sx = null, sy = 0; $('#stage').addEventListener('touchstart', function (e) { sx = e.touches.length === 1 ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
    $('#stage').addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2 && !(window.visualViewport && visualViewport.scale > 1.05)) go(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
    pens();
  }
  function memStore() { var a = {}; return { get: function (k, d) { return k in a ? a[k] : d; }, set: function (k, v) { if (v === null || v === undefined) delete a[k]; else a[k] = v; }, setSection: function () {} }; }
  function load(src) { return new Promise(function (r) { var s = document.createElement('script'); s.src = src; s.onload = function () { r(true); }; s.onerror = function () { r(false); }; document.head.appendChild(s); }); }
  function render(cfg) {
    D = cfg; S = cfg.slides; S.forEach(function (s, i) { s.key = s.key || 's' + i; if (s.type === 'quiz' || s.type === 'elevate') s.items.forEach(function (q, k) { items.push([s.key + '-' + k, q.ans]); }); });
    document.title = 'Night IELTS · ' + cfg.session + ': ' + plain(cfg.title); store = memStore();
    var start = function () { shell(); var h = /^#s(\d+)$/.exec(location.hash); go(h ? h[1] - 1 : 0, true); };
    if (window.NV_PREVIEW) return start();
    load('/tts-pref.js?v=14').then(function () { try { NightVoice.usePrebuilt('banchat__buoi-' + ('0' + cfg.n).slice(-2)); } catch (e) {} });
    /* đăng nhập, quyền vào khoá, lưu tiến độ: dùng chung với các khoá khác */
    load('../night-progress.js?v=20261222a').then(function (ok) {
      if (!ok || !window.NightProgress) return start();
      NightProgress.gate('banchat').then(function (ctx) { return NightProgress.lessonStore(ctx, { courseKey: 'banchat', lessonId: cfg.id, n: cfg.n, session: cfg.session, title: plain(cfg.title) }); }).then(function (st) {
        store = st; st.onStats && st.onStats(function (a) { var d = 0, c = 0; items.forEach(function (q) { if (a[q[0]] !== undefined && a[q[0]] !== null) { d++; if (a[q[0]] === q[1]) c++; } }); return { done: d, total: items.length, correct: c, pct: Math.round(d / items.length * 100), score: d ? Math.round(c / d * 100) : 0 }; });
        start(); st.onRemote && st.onRemote(function () { go(cur, true); });
      }).catch(start);
    });
  }
  window.NightDeck = { render: render };
})();
