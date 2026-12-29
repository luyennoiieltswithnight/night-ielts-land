/* Night IELTS · Đọc kiểu karaoke (09/12)
   NightKara.attach(textEl, playBtn): bấm nút = đọc / tạm dừng / đọc tiếp; chữ đang đọc được tô sáng;
   chạm vào chữ nào thì đọc từ chữ đó trở đi. Dùng giọng đang chọn (giọng AI qua tts-pref.js, hoặc giọng máy).
   Không sửa nội dung đoạn văn (tô sáng bằng CSS Highlight) nên không ảnh hưởng chức năng bôi đen ghi chú. */
(function () {
  if (window.NightKara) return;
  var HL = typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight !== 'undefined';
  (function () {
    var st = document.createElement('style');
    st.textContent = '::highlight(nv-kara){background-color:#FDE68A;color:inherit}::highlight(nv-kara-done){color:#6B7280}' +
      '.nv-kara-on{cursor:pointer}';
    (document.head || document.documentElement).appendChild(st);
  })();
  var active = null;   // trình đọc đang chạy

  function words(text) { var out = [], re = /\S+/g, m; while ((m = re.exec(text))) out.push({ s: m.index, e: m.index + m[0].length, w: m[0] }); return out; }
  // trọng số thời gian của từng chữ: dài thì lâu hơn, sau dấu câu có ngắt nghỉ
  function weights(ws) {
    var cum = [0], t = 0;
    ws.forEach(function (x) {
      var w = x.w.replace(/[^A-Za-z0-9']/g, '').length + 1.6;
      if (/[.!?]["')\]]*$/.test(x.w)) w += 6; else if (/[,;:]["')\]]*$/.test(x.w)) w += 3; else if (/[—–-]$/.test(x.w)) w += 2;
      t += w; cum.push(t);
    });
    return cum;
  }
  function textNodes(el) { var a = [], tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n; while ((n = tw.nextNode())) if (!n.parentElement.closest('sup')) a.push(n); return a; }
  /* chữ để đọc: bỏ số ghi chú nhỏ (<sup>1</sup>) ở bản sửa, không thì giọng đọc luôn "one, two" và bị ngắt. Mọi vị trí chữ đều tính trên đoạn đã bỏ số này. */
  function chuDoc(el) { return textNodes(el).map(function (n) { return n.nodeValue; }).join(''); }
  function rangeFor(el, s, e) {
    var ns = textNodes(el), pos = 0, r = document.createRange(), okS = false;
    for (var i = 0; i < ns.length; i++) {
      var L = ns[i].nodeValue.length;
      if (!okS && s <= pos + L) { r.setStart(ns[i], Math.max(0, s - pos)); okS = true; }
      if (okS && e <= pos + L) { r.setEnd(ns[i], Math.max(0, e - pos)); return r; }
      pos += L;
    }
    return null;
  }
  function offsetAt(el, x, y) {
    var node, off;
    if (document.caretPositionFromPoint) { var p = document.caretPositionFromPoint(x, y); if (p) { node = p.offsetNode; off = p.offset; } }
    else if (document.caretRangeFromPoint) { var r = document.caretRangeFromPoint(x, y); if (r) { node = r.startContainer; off = r.startOffset; } }
    if (!node || !el.contains(node)) return -1;
    var ns = textNodes(el), pos = 0;
    for (var i = 0; i < ns.length; i++) { if (ns[i] === node) return pos + off; pos += ns[i].nodeValue.length; }
    return -1;
  }
  function paint(R, i) {
    if (!HL) return;
    try {
      if (i < 0 || !R.ws[i]) { CSS.highlights.delete('nv-kara'); CSS.highlights.delete('nv-kara-done'); return; }
      var r = rangeFor(R.el, R.ws[i].s, R.ws[i].e); if (r) CSS.highlights.set('nv-kara', new Highlight(r));
      var d = i > 0 ? rangeFor(R.el, 0, R.ws[i - 1].e) : null; if (d) CSS.highlights.set('nv-kara-done', new Highlight(d)); else CSS.highlights.delete('nv-kara-done');
    } catch (e) {}
  }
  function icon(R, st) {   // st: play | pause | load
    var b = R.btn; if (!b) return;
    var i = b.querySelector('i');
    if (i) i.className = st === 'pause' ? 'fa-solid fa-pause' : st === 'load' ? 'fa-solid fa-spinner fa-spin' : (R.idle || 'fa-solid fa-play');
    b.setAttribute('aria-label', st === 'pause' ? 'Tạm dừng' : 'Nghe');
  }
  function stop(R, keep) {
    if (!R) return;
    R.playing = false; cancelAnimationFrame(R.raf);
    if (R.audio) try { R.audio.pause(); } catch (e) {}
    if (R.dev) { try { speechSynthesis.cancel(); } catch (e) {} R.dev = null; }
    icon(R, 'play');
    if (!keep) { paint(R, -1); R.pos = 0; }
    if (active === R) active = keep ? R : null;
  }
  function idxAtTime(R, t) {
    var f = t / (R.audio.duration || 1) * R.cum[R.cum.length - 1];
    var lo = 0, hi = R.ws.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (R.cum[mid] <= f) lo = mid; else hi = mid - 1; }
    return lo;
  }
  function loop(R) {
    if (!R.playing || !R.audio) return;
    var i = idxAtTime(R, R.audio.currentTime);
    if (i !== R.cur) { R.cur = i; paint(R, i); }
    R.raf = requestAnimationFrame(function () { loop(R); });
  }
  function playFrom(R, wi) {
    if (R.el.__kbThay && R.el.__kbThay('tu', wi)) return;   // 26/12: phần này đang chọn giọng của chính mình (night-giongtoi.js) thì nhường
    if (window.NightKara && NightKara.khiDoc) NightKara.khiDoc();
    if (active && active !== R) stop(active);
    if (window.NightVoice && NightVoice.stopAll) NightVoice.stopAll(); else try { speechSynthesis.cancel(); } catch (e) {}
    active = R;
    var text = chuDoc(R.el);
    if (text !== R.text) { R.text = text; R.ws = words(text); R.cum = weights(R.ws); R.b64 = null; R.audio = null; }
    if (!R.ws.length) return;
    wi = Math.max(0, Math.min(R.ws.length - 1, wi || 0)); R.pos = wi;
    var vid = window.NightVoice && NightVoice.voice ? NightVoice.voice() : '';
    if (vid && R.vid !== vid) { R.b64 = null; R.vid = vid; }
    if (vid) {
      var a = R.audio || (R.audio = new Audio());
      if (!R.b64) NightVoice.unlock(a);   // iPhone: mở khoá âm thanh ngay lúc chạm
      var go = function () {
        if (active !== R) return;
        var start = function () {
          a.currentTime = (a.duration || 0) * R.cum[wi] / R.cum[R.cum.length - 1];
          var p = a.play(); if (p && p.catch) p.catch(function () { icon(R, 'play'); });
          R.playing = true; R.cur = -1; icon(R, 'pause'); loop(R);
        };
        if (a.readyState >= 1 && a.__kb === R.b64) start();
        else { a.__kb = R.b64; a.src = 'data:audio/mpeg;base64,' + R.b64; a.onloadedmetadata = function () { a.onloadedmetadata = null; start(); }; a.load(); }
        a.onended = function () { if (active === R) { R.playing = false; icon(R, 'play'); paint(R, -1); R.pos = 0; cancelAnimationFrame(R.raf); } };
      };
      if (R.b64) return go();
      icon(R, 'load');
      NightVoice.getAudio(text, vid).then(function (b) { R.b64 = b; go(); }, function () { devFrom(R, wi); });
      return;
    }
    devFrom(R, wi);
  }
  function devFrom(R, wi) {   // giọng của máy: đọc phần chữ từ vị trí đã chọn, tô theo sự kiện ranh giới từ
    var base = R.ws[wi].s, u = new SpeechSynthesisUtterance(R.text.slice(base));
    u.lang = 'en-US'; u.rate = 0.95;
    u.onboundary = function (e) {
      var abs = base + (e.charIndex || 0);
      for (var i = 0; i < R.ws.length; i++) if (R.ws[i].e > abs) { R.cur = i; R.pos = i; paint(R, i); break; }
    };
    u.onend = function () { if (R.dev === u) { R.dev = null; R.playing = false; icon(R, 'play'); paint(R, -1); R.pos = 0; } };
    R.dev = u; R.playing = true; icon(R, 'pause'); paint(R, wi);
    try { window.__nvKaraDev = 1; speechSynthesis.speak(u); } catch (e) {}
  }
  function toggle(R) {
    if (R.el.__kbThay && R.el.__kbThay('nut', 0)) return;
    if (R.playing) {   // tạm dừng, nhớ chỗ
      R.playing = false; cancelAnimationFrame(R.raf);
      if (R.audio) try { R.audio.pause(); } catch (e) {}
      if (R.dev) { try { speechSynthesis.cancel(); } catch (e) {} R.dev = null; }
      icon(R, 'play'); return;
    }
    if (R.audio && R.b64 && R.vid === (window.NightVoice ? NightVoice.voice() : '') && R.text === chuDoc(R.el) && active === R && R.audio.currentTime > 0 && !R.audio.ended) {   // đọc tiếp
      var p = R.audio.play(); if (p && p.catch) p.catch(function () {});
      R.playing = true; icon(R, 'pause'); loop(R); return;
    }
    playFrom(R, R.cur > 0 && active === R ? R.cur : 0);
  }
  function attach(el, btn) {
    if (!el || el.__kara) return el && el.__kara;
    var R = { idle: btn && btn.querySelector('i') ? btn.querySelector('i').className : '', el: el, btn: btn, ws: [], cum: [0], text: null, b64: null, audio: null, playing: false, cur: -1, pos: 0, raf: 0 };
    el.__kara = R; el.classList.add('nv-kara-on');
    if (btn) { btn.removeAttribute('onclick'); btn.onclick = function (e) { e.preventDefault(); toggle(R); }; }
    el.addEventListener('click', function (e) {
      var sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed) return;   // đang bôi đen để ghi chú -> không đọc
      if (e.target.closest && e.target.closest('button,a,input,textarea,select,.note-pop,[data-no-kara]')) return;
      var off = offsetAt(el, e.clientX, e.clientY); if (off < 0) return;
      if (R.text !== chuDoc(el)) { R.text = chuDoc(el); R.ws = words(R.text); R.cum = weights(R.ws); R.b64 = null; R.audio = null; }
      for (var i = 0; i < R.ws.length; i++) if (R.ws[i].e >= off) { playFrom(R, i); return; }
    });
    return R;
  }
  window.NightKara = { text: chuDoc, words: words, weights: weights, to: function (el, ws, i) { paint({ el: el, ws: ws }, i); }, attach: attach, stop: function () { if (active) stop(active); if (NightKara.khiDoc) NightKara.khiDoc(); } };
})();
