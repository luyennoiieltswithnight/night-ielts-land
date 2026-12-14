/* Night IELTS — giọng đọc giáo viên/trò tự chọn ở /giong-doc.html (lưu localStorage nightVoice_en / _zh / _vi).
   Bọc speechSynthesis.speak: câu tiếng nào thì dùng giọng đã chọn cho tiếng đó. */
(function () {
  try {
    if (window.__nightVoicePref || !window.speechSynthesis) return;
    window.__nightVoicePref = 1;
    var orig = speechSynthesis.speak.bind(speechSynthesis), origCancel = speechSynthesis.cancel.bind(speechSynthesis);
    var cur = null;
    function stopG() { if (cur) { try { cur.a.pause(); } catch (e) {} var c = cur; cur = null; if (c.u.onend) try { c.u.onend({}); } catch (e) {} } }
    // Giọng Google (online, miễn phí) — phát từng đoạn ≤180 ký tự
    function speakGoogle(u, k) {
      stopG();
      var tl = k === 'zh' ? 'zh-CN' : k === 'vi' ? 'vi' : (/gb/i.test(u.lang || '') ? 'en-GB' : 'en-US');
      var text = String(u.text || ''), parts = [], m, re = /[^.!?。！？]+[.!?。！？]*\s*/g;
      while ((m = re.exec(text))) { var x = m[0]; while (x.length > 180) { var cut = x.lastIndexOf(' ', 180); if (cut < 40) cut = 180; parts.push(x.slice(0, cut)); x = x.slice(cut); } if (x.trim()) parts.push(x); }
      if (!parts.length) parts = [text];
      var slow = (u.rate || 1) < 0.8, i = 0, h = 0, me = { u: u, a: null };
      var HOSTS = [
        function (q) { return 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' + tl + '&ttsspeed=' + (slow ? '0.4' : '1') + '&q=' + encodeURIComponent(q); },
        function (q) { return 'https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=' + tl + '&ttsspeed=' + (slow ? '0.4' : '1') + '&q=' + encodeURIComponent(q); }
      ];
      var a = me.a = new Audio(); // 1 phần tử dùng lại cho mọi đoạn — iOS chỉ cho phát khi tạo trong lúc bấm
      a.preload = 'auto';
      cur = me;
      function noRef(on) { // Google chặn khi có Referer → tạm tắt Referer trong lúc tải tiếng
        try { var m = document.getElementById('nv-noref'); if (on && !m) { m = document.createElement('meta'); m.id = 'nv-noref'; m.name = 'referrer'; m.content = 'no-referrer'; document.head.appendChild(m); } if (!on && m) m.remove(); } catch (e) {}
      }
      function report(t) { window.__nightTTSLast = t; try { window.dispatchEvent(new CustomEvent('night-tts-status', { detail: t })); } catch (e) {} }
      function giveUp(why) { noRef(false); report('lỗi: ' + why); if (cur === me) { cur = null; try { orig(u); } catch (e) {} } }
      function load() {
        noRef(true);
        a.src = HOSTS[h](parts[i].trim());
        var pr = a.play();
        if (pr && pr.catch) pr.catch(function (e) { if (cur !== me) return; if (h + 1 < HOSTS.length && !/NotAllowed/i.test(e && e.name || '')) { h++; load(); } else giveUp((e && e.name) || 'play'); });
      }
      a.onplaying = function () { noRef(false); report('đang đọc (Google ' + (h + 1) + ')'); if (i === 0 && u.onstart) try { u.onstart({}); } catch (e) {} };
      a.onerror = function () { if (cur !== me) return; var c = a.error ? a.error.code : '?'; if (h + 1 < HOSTS.length) { h++; load(); } else giveUp('mã ' + c); };
      a.onended = function () { if (cur !== me) return; i++; if (i >= parts.length) { cur = null; report('xong'); if (u.onend) try { u.onend({}); } catch (e) {} return; } load(); };
      load();
    }
    /* 09/12: GIỌNG AI Google Chirp 3 HD (đọc qua máy chủ Night IELTS) — giống người thật, máy nào nghe cũng y hệt.
       nightVoice_en = '__cloud:us-f' | us-m | gb-f | gb-m. Lỗi / hết hạn mức / chưa đăng nhập -> tự đọc bằng giọng máy. */
    var SILENT = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABgAAAfAAeHh4eHh4eHh4eHh4eHh4eJSUlJSUlJSUlJSUlJSUlJSUrq6urq6urq6urq6urq6ursnJycnJycnJycnJycnJycnJ5OTk5OTk5OTk5OTk5OTk5OT/////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEUQAAAAAAAAHwMjX0XwAAAAAAAAAAAAAAAAD/8yDEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MixCcAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/8yDETwAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MgxHYAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zIMSdAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/8yLExAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==';
    var AUD = {}, PEND = {}, cloudA = null;
    /* lưu giọng AI đã tạo vào máy (IndexedDB) -> lần sau nghe lại câu đó là phát ngay, không phải tạo lại */
    var IDB = null;
    function idb() {
      if (IDB) return IDB;
      IDB = new Promise(function (res) {
        try { var r = indexedDB.open('nvTts', 1); r.onupgradeneeded = function () { r.result.createObjectStore('a'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); }; } catch (e) { res(null); }
      });
      return IDB;
    }
    function idbGet(k) { return idb().then(function (d) { return d ? new Promise(function (res) { try { var q = d.transaction('a').objectStore('a').get(k); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; } catch (e) { res(null); } }) : null; }); }
    function idbPut(k, v) { idb().then(function (d) { try { if (d) d.transaction('a', 'readwrite').objectStore('a').put(v, k); } catch (e) {} }); }
    function speakCloud(u, vid) {
      stopG();
      var me = { u: u, a: null }; cur = me;
      var a = cloudA || (cloudA = new Audio()); me.a = a;
      try { a.pause(); } catch (e) {}
      // iPhone chỉ cho phát âm thanh trong lúc bấm -> phát 1 tiếng im lặng ngay lúc bấm để "mở khoá", rồi mới tải giọng AI
      try { a.onerror = a.onended = a.onplaying = null; a.src = SILENT; var pp = a.play(); if (pp && pp.catch) pp.catch(function () {}); } catch (e) {}
      var text = String(u.text || '').replace(/\s+/g, ' ').trim(), key = vid + '|' + text;
      var fallback = function () { if (cur !== me) return; cur = null; try { orig(u); } catch (e) {} };
      var play = function (b64) {
        if (cur !== me) return;
        AUD[key] = b64;
        a.src = 'data:audio/mpeg;base64,' + b64;
        a.playbackRate = Math.max(0.5, Math.min(1.5, u.rate || 1));
        a.onplaying = function () { if (u.onstart) try { u.onstart({}); } catch (e) {} };
        a.onended = function () { if (cur !== me) return; cur = null; if (u.onend) try { u.onend({}); } catch (e) {} };
        a.onerror = fallback;
        var pr = a.play(); if (pr && pr.catch) pr.catch(fallback);
      };
      var viaCloud = function () {
        if (cur !== me) return;
        if (AUD[key]) return play(AUD[key]);
        if (limited()) return fallback();   // hôm nay hết lượt giọng AI -> đọc ngay bằng giọng máy (không chờ)
        var t = setTimeout(fallback, 15000);
        getAudio(text, vid).then(function (b) { clearTimeout(t); play(b); }, function (e) { clearTimeout(t); noteErr(e); fallback(); });
      };
      if (!text) return fallback();
      var pre = preSeg(text, vid);
      if (pre) return playPre(pre, me, u, fallback);
      /* 12/12: kho giọng (Khu vườn, Nghe – Gõ): có file sẵn thì phát ngay; chưa có thì nhờ máy tạo giọng (tối đa 7 giây), lỗi -> đường cũ */
      if (bkUse(text)) {
        var playUrl = function (url) {
          if (cur !== me) return;
          a.src = url;
          a.playbackRate = Math.max(0.5, Math.min(1.5, u.rate || 1));
          a.onplaying = function () { if (u.onstart) try { u.onstart({}); } catch (e) {} };
          a.onended = function () { if (cur !== me) return; cur = null; if (u.onend) try { u.onend({}); } catch (e) {} };
          a.onerror = function () { delete BK_MEM[vid + '|' + text]; viaCloud(); };
          var pr = a.play(); if (pr && pr.catch) pr.catch(function (e) { if (!/NotAllowed/i.test(e && e.name || '')) viaCloud(); else fallback(); });
        };
        if (BK_MEM[vid + '|' + text]) return playUrl(BK_MEM[vid + '|' + text]);
        /* chưa có file trong máy: hỏi máy tạo giọng và giọng Google CÙNG LÚC (không chờ nối tiếp) —
           file chuẩn về kịp thì phát file chuẩn; không thì sau ~1,2 giây phát giọng Google như trước, file chuẩn để lần sau */
        var done = false, t0 = Date.now(), gB = null, gFail = false, bDone = false, tW = 0;
        var finish = function (fn) { if (done || cur !== me) { done = true; return; } done = true; clearTimeout(tW); clearTimeout(tAll); fn(); };
        var tAll = setTimeout(function () { finish(fallback); }, 15000);
        var tryG = function () {
          if (done) return;
          if (gB) { clearTimeout(tW); var w = 1200 - (Date.now() - t0); if (w <= 0) finish(function () { play(gB); }); else tW = setTimeout(function () { finish(function () { play(gB); }); }, w); }
          else if (gFail) { if (bDone) finish(fallback); else { clearTimeout(tW); tW = setTimeout(function () { finish(fallback); }, Math.max(0, 3000 - (Date.now() - t0))); } }
        };
        bkGet(text, vid).then(function (url) { bDone = true; if (url) finish(function () { playUrl(url); }); else tryG(); }, function () { bDone = true; tryG(); });
        var gp = AUD[key] ? Promise.resolve(AUD[key]) : limited() ? Promise.reject(new Error('limit')) : getAudio(text, vid);
        gp.then(function (b) { if (b) gB = b; else gFail = true; tryG(); }, function (e) { noteErr(e); gFail = true; tryG(); });
        return;
      }
      viaCloud();
    }
    /* ===== KHO GIỌNG (12/12) cho Khu vườn & Nghe – Gõ =====
       Mỗi từ/câu = 1 file MP3 giọng Kokoro (cùng giọng với khoá học) trên Hugging Face: dataset nightruan31/night-word-audio,
       do máy nightruan31/night-voice tạo. Học sinh thêm từ / mở bài -> gửi trước lên máy -> lúc bấm loa đã có file trong máy
       (Cache Storage 'nv-word-audio-v1'). Máy lỗi / chưa đăng nhập -> dùng đường cũ (giọng Google), không ảnh hưởng gì. */
    var BK_DS = 'https://huggingface.co/datasets/nightruan31/night-word-audio/resolve/main/',
      BK_API = 'https://nightruan31-night-voice.hf.space', BK_C = 'nv-word-audio-v1',
      BK_MEM = {}, BK_P = {}, BK_Q = {}, BK_SET = {}, BK_D = {}, BK_T = 0, BK_DOWN = 0;
    function bkNorm(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
    function bkOk(t) { return !!t && t.length <= 300 && /[A-Za-z]/.test(t) && !/[\u3400-\u9fff]/.test(t); }
    function bkCan() { try { return !!(window.fetch && window.caches && window.crypto && crypto.subtle && window.TextEncoder); } catch (e) { return false; } }
    function bkUse(t) { return (window.NV_BANK || BK_SET[t]) && bkOk(t) && bkCan(); }
    function bkKey(t) {
      return crypto.subtle.digest('SHA-1', new TextEncoder().encode(t)).then(function (h) {
        var s = ''; new Uint8Array(h).forEach(function (x) { s += (x < 16 ? '0' : '') + x.toString(16); }); return s.slice(0, 20);
      });
    }
    function bkPath(v, k) { return v + '/' + k.slice(0, 2) + '/' + k + '.mp3'; }
    function bkPut(v, k, t, blob) {
      if (!blob || blob.size < 800) return null;
      var url = BK_MEM[v + '|' + t] = URL.createObjectURL(blob);
      try { caches.open(BK_C).then(function (c) { return c.put(BK_DS + bkPath(v, k), new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } })); }).catch(function () {}); } catch (e) {}
      return url;
    }
    function bkLocal(t, v) {   // file đã có trong máy? -> blob URL | null (không gọi mạng)
      var id = v + '|' + t; if (BK_MEM[id]) return Promise.resolve(BK_MEM[id]);
      return bkKey(t).then(function (k) {
        return caches.open(BK_C).then(function (c) { return c.match(BK_DS + bkPath(v, k)); }).then(function (r) {
          return r ? r.blob().then(function (b) { return b.size >= 800 ? (BK_MEM[id] = URL.createObjectURL(b)) : null; }) : null;
        });
      }).catch(function () { return null; });
    }
    function bkFetch(t, v, k) {   // file đã có trên kho
      return fetch(BK_DS + bkPath(v, k)).then(function (r) { return r.ok ? r : fetch(BK_API + '/f/' + bkPath(v, k)); })
        .then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { return b ? bkPut(v, k, t, b) : null; }).catch(function () { return null; });
    }
    function bkToken() {
      return new Promise(function (res, rej) {
        var n = 0;
        (function w() {
          if (window.NightPlan && NightPlan.idToken) return NightPlan.idToken().then(res, rej);
          if (n === 0) needPlan();
          if (++n > 25) return rej(new Error('no plan'));
          setTimeout(w, 400);
        })();
      });
    }
    function b64blob(b) { var s = atob(b), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: 'audio/mpeg' }); }
    // list: [{t, k}] -> resolve {k: url|null}
    function bkAsk(list, v, now) {
      if (BK_DOWN > Date.now()) return Promise.resolve({});
      return bkToken().then(function (tok) {
        return fetch(BK_API + '/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: tok, v: v, now: now ? 1 : 0, t: list.map(function (x) { return x.t; }) }) });
      }).then(function (r) {
        if (!r.ok) { if (r.status !== 401 && r.status !== 429) BK_DOWN = Date.now() + 60000; throw new Error('bank ' + r.status); }
        return r.json();
      }).then(function (j) {
        var byK = {}, out = {}; list.forEach(function (x) { byK[x.k] = x.t; });
        return Promise.all((j.r || []).map(function (x) {
          var t = byK[x.k]; if (!t) return null;   // mã lệch -> bỏ, dùng đường cũ
          if (x.s === 'new' && x.b) { out[x.k] = bkPut(v, x.k, t, b64blob(x.b)); return null; }
          if (x.s === 'have') return bkFetch(t, v, x.k).then(function (url) { out[x.k] = url; });
          return null;
        })).then(function () { return out; });
      }, function (e) { if (!/bank|plan|LOGIN|login/.test(String(e && e.message))) BK_DOWN = Date.now() + 60000; return {}; });
    }
    function bkSettle(id, url) { var d = BK_P[id]; if (!d) return; if (!url) delete BK_P[id]; d.r(url || null); }
    function bkFlush() {
      var q = BK_Q, groups = {}; BK_Q = {};
      Object.keys(q).forEach(function (id) {
        if (BK_P[id]) return;
        var d = BK_P[id] = {}; d.p = new Promise(function (r) { d.r = r; });
        (groups[q[id].v] = groups[q[id].v] || []).push({ t: q[id].t, id: id });
      });
      Object.keys(groups).forEach(function (v) {
        var arr = groups[v];
        Promise.all(arr.map(function (x) {
          return bkLocal(x.t, v).then(function (url) { if (url) { bkSettle(x.id, url); return null; } return bkKey(x.t).then(function (k) { x.k = k; return x; }); });
        })).then(function (m) {
          m = m.filter(Boolean);
          var chunks = [], i = 0, n = 2; while (i < m.length) { chunks.push(m.slice(i, i + n)); i += n; n = Math.min(12, n * 2); }   // nhóm đầu nhỏ để câu đầu tiên có sớm
          return chunks.reduce(function (pr, ch) {
            return pr.then(function () {
              ch = ch.filter(function (x) { if (BK_MEM[x.id]) { bkSettle(x.id, BK_MEM[x.id]); return false; } return true; });
              if (!ch.length) return;
              return bkAsk(ch, v).then(function (out) { ch.forEach(function (x) { bkSettle(x.id, out[x.k]); }); });
            });
          }, Promise.resolve());
        }).catch(function () { arr.forEach(function (x) { bkSettle(x.id, null); }); });
      });
    }
    // gửi trước: các từ/câu sắp nghe -> máy tạo giọng (theo giọng đang chọn), lưu vào máy
    function bankWant(texts, vid) {
      vid = vid || curVoice(); if (!vid || !bkCan()) return;
      (texts || []).forEach(function (t) {
        t = bkNorm(t); if (!bkOk(t)) return; BK_SET[t] = 1;
        var id = vid + '|' + t; if (BK_MEM[id] || BK_P[id] || BK_Q[id]) return;
        BK_Q[id] = { t: t, v: vid };
      });
      clearTimeout(BK_T); BK_T = setTimeout(bkFlush, 250);
    }
    // lúc bấm loa: trong máy -> phát; chưa có -> hỏi riêng câu này (ưu tiên), song song với hàng chờ
    function bkGet(t, v) {
      var id = v + '|' + t;
      return bkLocal(t, v).then(function (url) {
        if (url) return url;
        BK_SET[t] = 1;
        if (!BK_D[id]) BK_D[id] = bkKey(t).then(function (k) { return bkAsk([{ t: t, k: k }], v, true).then(function (out) { delete BK_D[id]; return out[k] || null; }); }).catch(function () { delete BK_D[id]; return null; });
        var ps = [BK_D[id]]; if (BK_P[id]) ps.push(BK_P[id].p);
        return new Promise(function (res) { var left = ps.length; ps.forEach(function (p) { p.then(function (u2) { if (u2) res(u2); else if (--left === 0) res(null); }, function () { if (--left === 0) res(null); }); }); });
      });
    }
    // bài gõ (Khu vườn / Nghe – Gõ) mở trong khung: gửi trước cả bài
    function bkAuto() {
      try {
        var I = window.ITEMS;
        if (Object.prototype.toString.call(I) !== '[object Array]' || !I.length || !I[0] || !('phrase' in I[0])) return;
        window.NV_BANK = 1;
        var sent = window.state && state.practiceType === 'sentence', A = [], B = [];
        I.forEach(function (x) { A.push(x.phrase); B.push(x.sentence); });
        bankWant(sent ? B.concat(A) : A.concat(B));
      } catch (e) {}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bkAuto); else setTimeout(bkAuto, 0);
    /* ---- hết lượt giọng AI trong ngày: nhớ lại để lần sau đọc bằng giọng máy ngay ---- */
    function today() { var d = new Date(Date.now() + 7 * 36e5); return d.toISOString().slice(0, 10); }
    function limited() { try { return localStorage.getItem('nvTtsLimit') === today(); } catch (e) { return false; } }
    function noteErr(e) { if (e && /TTS_LIMIT/.test(String(e.message || e))) try { localStorage.setItem('nvTtsLimit', today()); } catch (er) {} }
    /* ---- audio tạo sẵn (Kokoro) theo mục lục: /khoahoc/audio/idx/<id>.json ---- */
    var PRE = {}, PRE_EL = {}, PRE_REL = 'https://github.com/luyennoiieltswithnight/night-ielts-land/releases/download/course-audio/';
    /* 12/12: tải sẵn file MP3 từ Hugging Face vào bộ nhớ (Cache Storage) -> bấm loa phát ngay; lỗi thì dùng đường cũ */
    var PRE_HF = 'https://huggingface.co/datasets/nightruan31/night-course-audio/resolve/main/', PRE_BLOB = {}, PRE_WARM = {};
    function preWarm(f) {
      if (!f || PRE_WARM[f] || !window.fetch) return;
      PRE_WARM[f] = 1;
      var u = PRE_HF + f, cc = null;
      var done = function (r) { if (!r) return; r.blob().then(function (b) { if (b.size < 2000) return; PRE_BLOB[f] = URL.createObjectURL(b); var el = PRE_EL[f]; if (el && el.paused) el.src = PRE_BLOB[f]; }).catch(function () {}); };
      var net = function () { fetch(u).then(function (x) { if (!x.ok) return; if (cc) try { cc.put(u, x.clone()); } catch (e) {} done(x); }).catch(function () {}); };
      try { caches.open('nv-course-audio-v1').then(function (c) { cc = c; return c.match(u); }).then(function (r) { if (r) done(r); else net(); }, net); } catch (e) { net(); }
    }
    function preNorm(t) {
      return String(t || '').replace(/<[^>]+>/g, ' ').replace(/\*+/g, '').replace(/\s*[|·•]\s*/g, ', ').replace(/[()‿↗↘_]/g, ' ').replace(/\s+/g, ' ').trim()
        .toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function preSeg(text, vid) {
      var k = preNorm(text);
      for (var id in PRE) { var e = PRE[id] && PRE[id][vid]; if (e && e.k[k]) return { f: e.f, s: e.k[k][0], d: e.k[k][1] }; }
      return null;
    }
    function usePrebuilt(id) {
      if (!id || PRE[id] !== undefined) return;
      PRE[id] = null;
      fetch('/khoahoc/audio/idx/' + id + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        PRE[id] = j; if (!j) return;
        var w = ''; try { w = localStorage.getItem('nightVoice_en') || ''; } catch (e) {}
        var m = w.match(/^__cloud:((?:us|gb)-[fm])$/), v = m ? m[1] : 'us-f';
        if (j[v] && j[v].f) preWarm(j[v].f);
      }).catch(function () {});
    }
    function playPre(seg, me, u, fallback) {
      preWarm(seg.f);
      var a = PRE_EL[seg.f]; if (!a) { a = PRE_EL[seg.f] = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', ''); a.src = PRE_BLOB[seg.f] || (PRE_REL + seg.f); }
      else if (PRE_BLOB[seg.f] && a.src !== PRE_BLOB[seg.f] && a.paused && !a.muted) a.src = PRE_BLOB[seg.f];
      me.a = a;
      /* 14/12 (iPad): gọi play() câm ngay lúc bấm để Safari cho phát tiếng khi file chưa tải xong */
      if (a.readyState < 1 && a.paused && !a.__unl) { a.__unl = 1; try { a.muted = true; var p0 = a.play(); if (p0 && p0.then) p0.then(function () { if (a.muted) { try { a.pause(); } catch (e) {} a.muted = false; } }, function () { a.__unl = 0; a.muted = false; }); } catch (e) { a.muted = false; } }
      var rate = Math.max(0.75, Math.min(1.2, (u.rate || 0.95) / 0.95)), timer = 0, wt = 0, fin = false;
      var end = seg.s + seg.d + 0.3;   // dừng theo vị trí trong file (giữa 2 câu có 0,6 giây lặng) — không cắt âm cuối khi máy phát trễ
      var finish = function () { if (fin) return; fin = true; clearTimeout(timer); clearTimeout(wt); if (cur !== me) return; try { a.pause(); } catch (e) {} cur = null; if (u.onend) try { u.onend({}); } catch (e) {} };
      var watch = function () { if (fin || cur !== me) return; if (a.ended || a.currentTime >= end) return finish(); wt = setTimeout(watch, 30); };
      var go = function () {
        if (cur !== me) return;
        a.muted = false;
        try { a.currentTime = seg.s; } catch (e) {}
        a.playbackRate = rate;
        var arm = function () { a.removeEventListener('playing', arm); if (cur !== me) return; if (u.onstart) try { u.onstart({}); } catch (e) {}
          watch(); clearTimeout(timer); timer = setTimeout(finish, seg.d / rate * 1000 + 3000); };
        a.addEventListener('playing', arm);
        var p = a.play(); if (p && p.catch) p.catch(function () { a.removeEventListener('playing', arm); fallback(); });
      };
      me.stop = function () { fin = true; clearTimeout(timer); clearTimeout(wt); try { a.pause(); } catch (e) {} };
      if (a.readyState >= 1) go(); else { var once = function () { a.removeEventListener('loadedmetadata', once); go(); }; a.addEventListener('loadedmetadata', once); }
    }
    speechSynthesis.cancel = function () { stopG(); return origCancel(); };
    /* Trang chưa có NightPlan (cần để gọi giọng AI) -> tải bản nhẹ (không hiện nút / thông báo) */
    function needPlan() {
      if (window.NightPlan || document.getElementById('nv-plan-lite')) return;
      var sc = document.createElement('script'); sc.id = 'nv-plan-lite'; sc.src = '/night-plan.js?v=20261214c'; sc.setAttribute('data-lite', '1');
      (document.head || document.documentElement).appendChild(sc);
    }
    try { var w0 = localStorage.getItem('nightVoice_en'); if (!w0 || w0.indexOf('__cloud:') === 0) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', needPlan); else needPlan(); } } catch (e) {}

    /* ===== CHỌN GIỌNG Ở MỌI NÚT LOA (09/12) =====
       Mỗi lần bấm loa đọc tiếng Anh: hiện 1 ô nhỏ ở cuối màn hình "Giọng Mỹ · nữ  Đổi" vài giây.
       Bấm vào -> chọn Mỹ nữ / Mỹ nam / Anh nữ / Anh nam / Giọng của máy. Lưu cho mọi trang trên máy này. */
    var VOPT = [['__cloud:us-f', 'Giọng Mỹ · nữ'], ['__cloud:us-m', 'Giọng Mỹ · nam'], ['__cloud:gb-f', 'Giọng Anh · nữ'], ['__cloud:gb-m', 'Giọng Anh · nam'], ['__system', 'Giọng của máy']];
    var ICO = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
    function vName(w) { for (var i = 0; i < VOPT.length; i++) if (VOPT[i][0] === w) return VOPT[i][1]; return 'Giọng của máy'; }
    function css() {
      if (document.getElementById('nv-vp-css')) return;
      var st = document.createElement('style'); st.id = 'nv-vp-css';
      st.textContent = '#nv-vpill{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translate(-50%,20px);opacity:0;z-index:2147483000;display:flex;align-items:center;gap:8px;padding:8px 8px 8px 12px;border-radius:999px;background:#24242A;color:#fff;font:700 13px "Plus Jakarta Sans",system-ui,sans-serif;box-shadow:0 12px 30px -10px rgba(0,0,0,.55);transition:transform .25s,opacity .25s;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
        '#nv-vpill.on{transform:translate(-50%,0);opacity:1}#nv-vpill b{background:#fff;color:#24242A;border-radius:999px;padding:4px 10px;font-size:12px}' +
        '#nv-vsheet{position:fixed;inset:0;z-index:2147483001;background:rgba(20,20,30,.45);display:flex;align-items:flex-end;justify-content:center;padding:14px}@media(min-width:640px){#nv-vsheet{align-items:center}}' +
        '#nv-vsheet .bx{width:100%;max-width:360px;background:#fff;border-radius:22px;padding:16px;font:600 14px "Plus Jakarta Sans",system-ui,sans-serif;color:#24242A;box-shadow:0 30px 70px -20px rgba(0,0,0,.5)}' +
        '#nv-vsheet h4{margin:2px 4px 4px;font-size:16px;font-weight:800}#nv-vsheet p{margin:0 4px 12px;font-size:12.5px;color:#6B6B78;font-weight:600}' +
        '#nv-vsheet button.o{display:flex;width:100%;align-items:center;justify-content:space-between;padding:12px 14px;margin-bottom:8px;border:1.5px solid #E4E4EC;border-radius:14px;background:#fff;font:inherit;color:inherit;cursor:pointer}' +
        '#nv-vsheet button.o.sel{border-color:#6C70DC;background:#EEF0FF;color:#3A3D9C}#nv-vsheet button.o small{font-size:11.5px;color:#8A8A96;font-weight:600}';
      (document.head || document.documentElement).appendChild(st);
    }
    var pillT = 0, lastPill = 0;
    function showPill(want) {
      try {
        if (!document.body || window.NV_NO_VPILL) return;
        var now = Date.now(); if (now - lastPill < 45000 && !document.getElementById('nv-vpill')) return;   // không làm phiền: tối đa 1 lần / 45 giây
        lastPill = now; css();
        var el = document.getElementById('nv-vpill');
        if (!el) { el = document.createElement('div'); el.id = 'nv-vpill'; el.setAttribute('role', 'button'); el.onclick = function (e) { e.stopPropagation(); openPicker(); }; document.body.appendChild(el); }
        el.innerHTML = ICO + '<span>' + vName(want && want.indexOf('__cloud:') === 0 ? want : '__system') + '</span><b>Đổi giọng</b>';
        requestAnimationFrame(function () { el.classList.add('on'); });
        clearTimeout(pillT); pillT = setTimeout(function () { el.classList.remove('on'); setTimeout(function () { if (!el.classList.contains('on')) el.remove(); }, 300); }, 4000);
      } catch (e) {}
    }
    function openPicker() {
      css();
      var old = document.getElementById('nv-vsheet'); if (old) old.remove();
      var cur0 = ''; try { cur0 = localStorage.getItem('nightVoice_en') || ''; } catch (e) {}
      if (!cur0) cur0 = '__cloud:' + (window.NV_TTS_DEFAULT || 'us-f'); else if (cur0.indexOf('__cloud:') !== 0) cur0 = '__system';
      var ov = document.createElement('div'); ov.id = 'nv-vsheet';
      ov.innerHTML = '<div class="bx"><h4>Chọn giọng đọc tiếng Anh</h4><p>Giọng AI như người thật, máy nào nghe cũng giống nhau. Áp dụng cho mọi nút loa trên web (trên máy này).</p>' +
        VOPT.map(function (o) { return '<button type="button" class="o' + (o[0] === cur0 ? ' sel' : '') + '" data-v="' + o[0] + '"><span>' + o[1] + '</span><small>' + (o[0] === cur0 ? 'Đang dùng' : (o[0] === '__system' ? 'Không cần mạng' : 'Nghe thử')) + '</small></button>'; }).join('') + '</div>';
      ov.addEventListener('click', function (e) {
        var b = e.target.closest('button.o'); if (!b) { if (e.target === ov) ov.remove(); return; }
        try { localStorage.setItem('nightVoice_en', b.dataset.v); } catch (er) {}
        try { window.dispatchEvent(new CustomEvent('nv-voice', { detail: b.dataset.v })); } catch (er) {}
        if (b.dataset.v.indexOf('__cloud:') === 0) needPlan();
        ov.querySelectorAll('button.o').forEach(function (x) { x.classList.toggle('sel', x === b); x.querySelector('small').textContent = x === b ? 'Đang dùng' : (x.dataset.v === '__system' ? 'Không cần mạng' : 'Nghe thử'); });
        var pl = document.getElementById('nv-vpill'); if (pl) pl.remove();
        if (window.NV_VOICE_PREVIEW && window.NV_VOICE_PREVIEW(b.dataset.v)) { setTimeout(function () { if (ov.parentNode) ov.remove(); }, 1600); return; }
        try { window.NV_NO_VPILL_ONCE = 1; speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance('Hello! This is how I sound.'); u.lang = 'en-US'; speechSynthesis.speak(u); } catch (er) {}
        setTimeout(function () { if (ov.parentNode) ov.remove(); }, 1600);
      });
      document.body.appendChild(ov);
    }
    // giọng tiếng Anh đang chọn: '__cloud:us-f' ... hoặc '' (giọng máy)
    function curVoice() { var w = ''; try { w = localStorage.getItem('nightVoice_en') || ''; } catch (e) {} if (!w) w = '__cloud:' + (window.NV_TTS_DEFAULT || 'us-f'); return w.indexOf('__cloud:') === 0 ? w.slice(8) : ''; }
    // lấy file giọng AI (base64 MP3) cho 1 đoạn — dùng chung bộ nhớ đệm với nút loa
    function getAudio(text, vid) {
      text = String(text || '').replace(/\s+/g, ' ').trim(); var key = vid + '|' + text;
      if (AUD[key]) return Promise.resolve(AUD[key]);
      if (PEND[key]) return PEND[key];
      var p = PEND[key] = idbGet(key).then(function (b) {
        if (b) return b;
        if (!window.NightPlan || !NightPlan.tts) { needPlan(); throw new Error('no plan'); }
        return NightPlan.tts(text, vid).then(function (b2) { if (b2) idbPut(key, b2); return b2; });
      }).then(function (b) { AUD[key] = b; delete PEND[key]; return b; }, function (e) { delete PEND[key]; throw e; });
      return p;
    }
    // tạo sẵn giọng đọc cho vài đoạn sắp dùng (vd câu hỏi hiện tại + câu kế) để lúc bấm là đọc ngay
    function prefetch(list, tries) {
      var vid = curVoice(); if (!vid || limited()) return;
      list = (list || []).filter(function (t) { return t && !preSeg(t, vid); });
      if (!window.NightPlan || !NightPlan.tts) { needPlan(); if ((tries || 0) < 10) setTimeout(function () { prefetch(list, (tries || 0) + 1); }, 800); return; }
      list.reduce(function (pr, t) { return pr.then(function () { return limited() ? null : getAudio(t, vid).catch(noteErr); }); }, Promise.resolve());
    }
    window.NightVoice = { bankWant: bankWant, usePrebuilt: usePrebuilt, preSeg: preSeg, limited: limited, prefetch: prefetch, openPicker: openPicker, voice: curVoice, getAudio: getAudio, unlock: function (a) { try { a.src = SILENT; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }, stopAll: function () { stopG(); try { origCancel(); } catch (e) {} } };
    speechSynthesis.speak = function (u) {
      try {
        var l = String(u.lang || (u.voice && u.voice.lang) || '').toLowerCase();
        var k = /^zh|^cmn/.test(l) ? 'zh' : /^vi/.test(l) ? 'vi' : /^en/.test(l) ? 'en' : '';
        var want = k && localStorage.getItem('nightVoice_' + k);
        if (!want && k === 'en') want = '__cloud:' + (window.NV_TTS_DEFAULT || 'us-f');   // 09/12: mọi trang mặc định giọng AI Mỹ nữ
        if (k === 'en') showPill(want);
        if (want && want.indexOf('__cloud:') === 0 && k === 'en') { speakCloud(u, want.slice(8)); return; }
        if (want === '__google') { speakGoogle(u, k); return; }
        if (want) {
          var v = (speechSynthesis.getVoices() || []).find(function (x) { return x.voiceURI === want || x.name === want; });
          if (v) { u.voice = v; u.lang = v.lang; }
        }
      } catch (e) {}
      return orig(u);
    };
    speechSynthesis.getVoices();
  } catch (e) {}
})();
