/* Một key AI cho cả web: nạp night-plan.js (chế độ gọn) để mọi lời gọi AI đi qua máy chủ của Night IELTS */
(function () { if (window.NightPlan || document.querySelector('script[src*="night-plan.js"]')) return; var s = document.createElement('script'); s.src = '/night-plan.js?v=20261214b'; s.setAttribute('data-lite', ''); (document.head || document.documentElement).appendChild(s); })();
/* Night IELTS — khung bài học dùng chung cho MỌI khóa (khoahoc/night-engine.js).
   Mỗi trang bài học nằm trong thư mục khóa (khoahoc/<khóa>/buoi-XX.html), nạp <script src="../night-engine.js"></script>
   rồi gọi NightLesson.render({...}). Tên thư mục = mã khóa (giaotiep, speaking6, …) → dùng cho link "Lộ trình"
   mặc định (../<khóa>.html) và key lưu checklist bài về nhà (night-<khóa>-<id>-homework).
   Gồm: giọng đọc UK/US, dịch khi bôi đen, ô ghi chú, phụ đề trực tiếp (CC), quiz, từ vựng (ảnh Irasutoya/ảnh/emoji), nút In / PDF, các khối
   Speaking (cards, criteria, formula, models, speak + nút AI). Trước đây là giaotiep-engine.js + speaking-engine.js. */
(function() {
  try { if (!window.__nightVoicePref) { const s = document.createElement("script"); s.src = "/tts-pref.js?v=14"; document.head.appendChild(s); } } catch (e) {}
  const { useState, useRef, useEffect, useCallback } = React;
  /* Kho tiến độ (night-progress.js gắn vào khi đã đăng nhập). Mặc định: không lưu. */
  let NVP = { get: (k, d) => d, set() {}, track: false, onRemote: () => () => {} };
  /* Khi dữ liệu thay đổi từ xa (giáo viên đang xem trực tiếp bài học sinh) → nạp lại trạng thái */
  function useNvpRemote(apply) { useEffect(() => (NVP.onRemote ? NVP.onRemote(apply) : undefined), []); }
  const TTS_OK = typeof window !== "undefined" && "speechSynthesis" in window;
  let ACCENT = "en-GB";
  try { if (/^__cloud:us-/.test(localStorage.getItem("nightVoice_en") || "")) ACCENT = "en-US"; } catch (e) {}
  function pickVoice(lang) {
    if (!TTS_OK) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    return voices.find((v) => v.lang === lang && /Google|Natural|Premium|Enhanced/i.test(v.name)) || voices.find((v) => v.lang === lang) || voices.find((v) => v.lang && v.lang.replace("_", "-").startsWith(lang)) || voices.find((v) => v.lang && v.lang.startsWith("en")) || null;
  }
  function speak(text, rate = 0.9) {
    if (/^zh/.test(ACCENT) && text) { speakZh(text, Math.min(rate, 0.9)); return; }
    if (typeof caSpeak === "function" && caSpeak(text, null, rate)) return;
    if (!TTS_OK || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/\s*\|\s*/g, ", ").replace(/[()]/g, "").replace(/[‿↗↘]/g, " "));
      u.lang = ACCENT;
      const v = pickVoice(ACCENT);
      if (v) u.voice = v;
      u.rate = rate;
      window.speechSynthesis.speak(u);
    } catch (e) {
    }
  }
  if (TTS_OK) {
    window.speechSynthesis.onvoiceschanged = () => {
    };
  }
  /* ---- Hội thoại 2 giọng: đoán giới tính theo tên nhân vật, chọn giọng nam / nữ khác nhau ---- */
  const FEMALE_RX = /^(lan|linh|hà|ha|vy|hoa|mai|thảo|thao|trang|ngọc|ngoc|hương|huong|nga|chi|my|anh thư|thư|thu|nhung|yến|yen|ly|hạnh|hanh|phương|phuong|quỳnh|quynh|emma|anna|sarah|lucy|kate|amy|jane|mary|lisa|sophie|olivia|alice|emily|anne|amber|ruth|becky|jenny|tina|nora|zoe|mia|lily|grace|helen|julia|laura|rachel|susan|wendy|cô|chị|bà|mẹ|mom|mum|teacher \(f\)|woman|girl|she)\b/i;
  const MALE_RX = /^(minh|tuấn|tuan|khoa|nam|hùng|hung|long|duy|quang|bảo|bao|huy|phong|đức|duc|tùng|tung|hải|hai|sơn|son|tom|jack|david|john|ben|sam|mike|peter|paul|james|william|harry|leo|max|alex|daniel|chris|mark|tony|kevin|ryan|anh|giáo viên|ông|bố|dad|man|boy|he)\b/i;
  function spkGender(name, idx) {
    const n = String(name || "").trim();
    if (FEMALE_RX.test(n)) return "f";
    if (MALE_RX.test(n)) return "m";
    return idx === 0 ? "f" : "m";
  }
  const F_VOICE = /female|serena|kate|samantha|karen|moira|tessa|martha|susan|victoria|allison|ava|libby|sonia|hazel|zira|aria|jenny|emma|fiona|veena|nicky|stephanie|catherine|amelie|joanna|salli|kimberly|ivy/i;
  const M_VOICE = /\bmale|daniel|arthur|oliver|alex\b|fred|tom\b|aaron|rishi|ryan|guy|george|david|mark|thomas|james|brian|matthew|justin|joey|gordon|lee\b|reed|rocko|eddy/i;
  function voiceFor(g) {
    if (!TTS_OK) return null;
    const vs = (window.speechSynthesis.getVoices() || []).filter((v) => v.lang && v.lang.replace("_", "-").startsWith(ACCENT.slice(0, 2)));
    const same = vs.filter((v) => v.lang.replace("_", "-") === ACCENT);
    const pool = same.length ? same : vs;
    const rx = g === "f" ? F_VOICE : M_VOICE, bad = g === "f" ? /\bmale/i : /female/i;
    return pool.find((v) => rx.test(v.name) && !bad.test(v.name) && /Google|Natural|Premium|Enhanced|Online/i.test(v.name)) || pool.find((v) => rx.test(v.name) && !bad.test(v.name)) || null;
  }
  function utter(text, g, rate) {
    const u = new SpeechSynthesisUtterance(String(text).replace(/\s*\|\s*/g, ", ").replace(/[()*]/g, ""));
    u.lang = ACCENT; u.rate = rate || 0.88;
    const v = voiceFor(g);
    if (v) u.voice = v; else { const d = pickVoice(ACCENT); if (d) u.voice = d; u.pitch = g === "f" ? 1.25 : 0.8; }
    return u;
  }
  function speakAs(text, g, rate) {
    if (/^zh/.test(ACCENT)) return speak(text, rate);
    if (caSpeak(text, g, rate)) return;
    if (!TTS_OK || !text) return;
    try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(utter(text, g, rate)); } catch (e) {}
  }
  function speakDialogue(lines, speakers) {
    if (/^zh/.test(ACCENT)) return speak(lines.map((l) => l.line).join(" "), 0.85);
    if ((CA.idx || window.NightVoice) && caDialogue(lines, speakers)) return;
    if (!TTS_OK) return;
    try { window.speechSynthesis.cancel(); lines.forEach((l) => window.speechSynthesis.speak(utter(l.line, spkGender(l.who, speakers.indexOf(l.who)), 0.88))); } catch (e) {}
  }
  /* ---- Audio tạo sẵn cho khoá học (10/12): mỗi buổi có sẵn 1 file MP3 / giọng (Mỹ nữ, Mỹ nam, Anh nữ, Anh nam) trên Release course-audio,
     mục lục vị trí từng câu ở /khoahoc/audio/idx/<khoá>__<buổi>.json. Bấm loa là tua tới đúng câu và phát ngay.
     Câu chưa có trong file -> giọng AI tạo khi bấm (tts-pref.js) như cũ. */
  const CA = { idx: null, els: {}, seq: 0, timer: 0, cur: null, REL: "https://github.com/luyennoiieltswithnight/night-ielts-land/releases/download/course-audio/" };
  /* 12/12: tải sẵn cả file MP3 của buổi (giọng đang chọn) vào bộ nhớ ngay khi mở trang, từ Hugging Face (có CORS, nhanh),
     giữ trong Cache Storage cho lần sau -> bấm loa là phát ngay, kể cả iPhone. Hugging Face lỗi / chưa có file -> dùng đường cũ (Release). */
  CA.HF = "https://huggingface.co/datasets/nightruan31/night-course-audio/resolve/main/"; CA.blob = {}; CA.warm = {};
  function caUrl(f) { return CA.blob[f] || CA.REL + f; }
  function caWarm(f) {
    if (!f || CA.warm[f]) return CA.warm[f];
    CA.warm[f] = (async () => {
      const u = CA.HF + f; let r = null, c = null;
      try { c = await caches.open("nv-course-audio-v1"); r = await c.match(u); } catch (e) {}
      if (!r) {
        try { const x = await fetch(u); if (x.ok) { r = x; if (c) { try { await c.put(u, x.clone()); const pre = f.replace(/\.[0-9a-f]+\.mp3$/, "."); (await c.keys()).forEach((k) => { const n = k.url.slice(CA.HF.length); if (n !== f && n.indexOf(pre) === 0) c.delete(k); }); } catch (e) {} } } } catch (e) {}
      }
      if (!r) return null;
      const b = await r.blob(); if (b.size < 2000) return null;
      CA.blob[f] = URL.createObjectURL(b);
      const el = CA.els[f];
      if (el) { if (el.paused && el !== CA.cur && !el.muted) el.src = CA.blob[f]; }
      else { const n = CA.els[f] = new Audio(); n.preload = "auto"; n.setAttribute("playsinline", ""); n.src = CA.blob[f]; try { n.load(); } catch (e) {} }   // tạo + nạp sẵn để bấm là phát
      return CA.blob[f];
    })().catch(() => null);
    return CA.warm[f];
  }
  function caWarmVoice(vid) { const e = CA.idx && CA.idx[vid]; if (e && e.f) caWarm(e.f); }
  function caNorm(t) {
    return String(t || "").replace(/<[^>]+>/g, " ").replace(/\*+/g, "").replace(/\s*[|·•]\s*/g, ", ").replace(/[()‿↗↘_]/g, " ").replace(/\s+/g, " ").trim()
      .toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  }
  (function caLoad() {
    try {
      const m = location.pathname.match(/\/khoahoc\/([^/]+)\/(buoi-[^/.]+)/); if (!m) return;
      fetch("/khoahoc/audio/idx/" + m[1] + "__" + m[2] + ".json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((j) => {
        CA.idx = j; if (!j) return;
        caWarmVoice(caVid());   // giọng đang chọn: tải ngay
        setTimeout(() => { const v = caVid(), o = v.slice(0, 3) + (v.slice(-1) === "f" ? "m" : "f"); caWarmVoice(o); }, 4000);   // giọng còn lại (hội thoại nam/nữ)
      }).catch(() => {});
      window.addEventListener("nv-accent", () => setTimeout(() => caWarmVoice(caVid()), 50));
    } catch (e) {}
  })();
  /* giọng đang chọn: giọng Mỹ/Anh theo nút UK·US, nam/nữ theo "Chọn giọng" (mặc định nữ) */
  function caGender() { let v = ""; try { v = localStorage.getItem("nightVoice_en") || ""; } catch (e) {} const m = v.match(/^__cloud:(?:us|gb)-([fm])$/); return m ? m[1] : "f"; }
  function caVid(g) { return (ACCENT === "en-US" ? "us" : "gb") + "-" + (g || caGender()); }
  function caStop() { CA.seq++; clearTimeout(CA.timer); clearTimeout(CA.wt); if (CA.cur) { try { CA.cur.pause(); } catch (e) {} CA.cur = null; } }
  function caSeg(text, vid) { const e = CA.idx && CA.idx[vid]; const k = e && e.k[caNorm(text)]; return k ? { f: e.f, s: k[0], d: k[1] } : null; }
  /* phát 1 đoạn trong file của buổi; done() khi xong. Trả về false nếu câu này chưa có sẵn */
  /* 14/12 (iPad): mỗi file 1 thẻ audio, tạo sẵn + tải sẵn khi file về máy để lúc bấm là phát ngay */
  function caEl(f) { let a = CA.els[f]; if (!a) { a = CA.els[f] = new Audio(); a.preload = "auto"; a.setAttribute("playsinline", ""); a.src = caUrl(f); } return a; }
  /* iPad/iPhone chỉ cho phát tiếng khi play() được gọi NGAY lúc bấm. Gọi play() câm 1 lần trong lúc bấm để "mở khoá" thẻ audio,
     sau đó thẻ này phát được dù đang chờ tải hay đang đọc câu tiếp theo của hội thoại (file giọng kia). */
  function caUnlock(f) {
    const a = caEl(f); if (a.__unl) return a; a.__unl = 1;
    if (!a.paused) return a;
    try {
      a.muted = true; const p = a.play();
      const back = () => { if (a.muted) { try { a.pause(); } catch (e) {} a.muted = false; } };
      if (p && p.then) p.then(back, () => { a.__unl = 0; a.muted = false; }); else back();
    } catch (e) { a.muted = false; }
    return a;
  }
  function caPlaySeg(seg, rate, seq, done) {
    caWarm(seg.f);
    const a = caUnlock(seg.f);
    if (CA.blob[seg.f] && a.src !== CA.blob[seg.f] && a.paused && !a.muted) a.src = CA.blob[seg.f];
    CA.cur = a;
    const pr = Math.max(0.75, Math.min(1, (rate || 0.9) / 0.9));
    /* 14/12: dừng theo VỊ TRÍ trong file chứ không theo đồng hồ — iPad bắt đầu phát trễ vài trăm ms nên đếm giờ sẽ cắt mất âm cuối.
       Giữa 2 câu trong file có 0,6 giây im lặng -> dừng ở giữa khoảng lặng (cuối câu + 0,3 giây). */
    const end = seg.s + seg.d + 0.3;
    let fin = false;
    const finish = (err) => { if (fin) return; fin = true; clearTimeout(CA.wt); if (seq === CA.seq) { try { a.pause(); } catch (e) {} } done && done(err); };
    const watch = () => { if (fin || seq !== CA.seq) return; if (a.ended || a.currentTime >= end) return finish(); CA.wt = setTimeout(watch, 30); };
    const go = () => {
      if (seq !== CA.seq) return;
      a.muted = false;
      try { a.currentTime = seg.s; } catch (e) {}
      a.playbackRate = pr;
      const p = a.play();
      const arm = () => { a.removeEventListener("playing", arm); if (seq !== CA.seq || fin) return; watch(); setTimeout(() => { if (seq === CA.seq) finish(); }, (seg.d / pr) * 1000 + 3000); };
      a.addEventListener("playing", arm);
      if (p && p.catch) p.catch(() => { a.removeEventListener("playing", arm); finish(true); });
    };
    if (a.readyState >= 1) go(); else { const once = () => { a.removeEventListener("loadedmetadata", once); go(); }; a.addEventListener("loadedmetadata", once); }
    return true;
  }
  /* giọng AI tạo khi bấm (dự phòng cho câu chưa có sẵn) */
  function caCloud(text, vid, rate, seq, done) {
    if (!(window.NightVoice && NightVoice.getAudio)) { try { const u = new SpeechSynthesisUtterance(String(text)); u.lang = ACCENT; u.rate = rate || 0.9; u.onend = () => done && done(); window.speechSynthesis.speak(u); } catch (e) { done && done(); } return; }
    let a = CA.els.__cloud || (CA.els.__cloud = new Audio());
    try { NightVoice.unlock(a); } catch (e) {}
    NightVoice.getAudio(String(text).replace(/\s*[|·•]\s*/g, ", ").replace(/[()*‿↗↘]/g, " "), vid).then((b) => {
      if (seq !== CA.seq) return;
      CA.cur = a; a.src = "data:audio/mpeg;base64," + b; a.playbackRate = Math.max(0.75, Math.min(1, (rate || 0.9) / 0.9));
      a.onended = () => { if (seq === CA.seq) done && done(); };
      const p = a.play(); if (p && p.catch) p.catch(() => done && done());
    }, () => done && done());
  }
  /* trả về true nếu đã lo việc đọc (có sẵn hoặc giọng AI) */
  function caSpeak(text, g, rate) {
    if (/^zh/.test(ACCENT) || !text) return false;
    caStop(); try { window.speechSynthesis.cancel(); } catch (e) {}
    const seq = CA.seq, vid = caVid(g), seg = caSeg(text, vid);
    if (seg) return caPlaySeg(seg, rate, seq);
    if (!CA.idx) return false;   // buổi chưa có audio tạo sẵn -> để cách cũ lo
    caCloud(text, vid, rate, seq);
    return true;
  }
  function caDialogue(lines, speakers) {
    if (/^zh/.test(ACCENT)) return false;
    caStop(); try { window.speechSynthesis.cancel(); } catch (e) {}
    const seq = CA.seq;
    let i = 0;
    // iPad: mở khoá ngay lúc bấm cả 2 file giọng (nam + nữ) của hội thoại, không thì câu của người thứ hai bị chặn tiếng
    lines.forEach((l) => { const sg = caSeg(l.line, caVid(spkGender(l.who, speakers.indexOf(l.who)))); if (sg) caUnlock(sg.f); });
    const next = () => {
      if (seq !== CA.seq || i >= lines.length) return;
      const l = lines[i++], vid = caVid(spkGender(l.who, speakers.indexOf(l.who))), seg = caSeg(l.line, vid);
      const after = () => { CA.timer = setTimeout(next, 250); };
      if (seg) caPlaySeg(seg, 0.88, seq, after); else caCloud(l.line, vid, 0.88, seq, after);
    };
    next();
    return true;
  }
  /* nghe thử khi chọn giọng trong bảng "Chọn giọng" */
  window.NV_VOICE_PREVIEW = (v) => {
    const m = String(v || "").match(/^__cloud:(us|gb)-([fm])$/); if (!m || /^zh/.test(ACCENT)) return false;
    ACCENT = m[1] === "us" ? "en-US" : "en-GB";
    try { window.dispatchEvent(new CustomEvent("nv-accent", { detail: ACCENT })); } catch (e) {}
    caSpeak("Hello! This is how I sound.", m[2], 0.9);
    return true;
  };
  const AVATAR = { f: ["daigakusei_woman_3256.webp", "taisyoku_hanataba_young_woman_8708.webp"], m: ["daigakusei_man_3843.webp", "job_roudousya_young_8507.webp"] };
  function avatarOf(name, speakers) {
    const idx = Math.max(0, speakers.indexOf(name)), g = spkGender(name, idx);
    const same = speakers.slice(0, idx).filter((s, i) => spkGender(s, i) === g).length;
    return IRA_BASE + AVATAR[g][same % 2];
  }
  function SpeakButton({ text, rate, label, className = "" }) {
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        disabled: !TTS_OK,
        onClick: (e) => {
          e.stopPropagation();
          speak(text, rate);
        },
        "aria-label": `Nghe: ${text}`,
        className: `inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary transition hover:brightness-95 disabled:opacity-40 ${className}`
      },
      /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true" }, "🔊"),
      label && /* @__PURE__ */ React.createElement("span", null, label)
    );
  }
  /* Ảnh minh họa thẻ từ vựng.
     Thẻ có thể thêm (ưu tiên từ trái sang phải): ira: "ten_anh.webp"  ·  img: "từ khóa tìm ảnh" | "https://…" | "img/b04/bus.jpg"  ·  emoji: "🚌"
     ira = ảnh Irasutoya (いらすとや) đã tải sẵn trong khoahoc/img/ira/ — đường dẫn tính theo vị trí file engine này,
     nên dùng được cho mọi khóa. Ảnh hỏng/không có → hiện emoji.
     img từ khóa → tìm Wikimedia Commons trước, không có thì Openverse (kết quả lưu lại trên máy học viên).
     Ảnh chỉ tải khi thẻ cuộn tới. */
  const ENGINE_SRC = (document.currentScript && document.currentScript.src) || "";
  const IRA_BASE = (() => { try { return new URL("img/ira/", ENGINE_SRC || location.href).href; } catch (e) { return "../img/ira/"; } })();
  const IMG_CACHE = "night-vocab-img-v1:";
  const IMG_DIRECT = /^(https?:)?\/\/|^[\w./-]+\.(jpe?g|png|webp|gif|svg)$/i;
  const imgPending = {};
  function findVocabImage(q) {
    try { const c = localStorage.getItem(IMG_CACHE + q); if (c) return Promise.resolve(JSON.parse(c)); } catch (e) {}
    if (imgPending[q]) return imgPending[q];
    const timeout = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), 8000))]);
    const wiki = () => fetch("https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url|mime&iiurlwidth=360&gsrsearch=" + encodeURIComponent(q + " filetype:bitmap"))
      .then((r) => r.json()).then((j) => {
        const pages = Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
        const p = pages.find((x) => x.imageinfo && /jpeg|png|webp/.test(x.imageinfo[0].mime || ""));
        return p ? { u: p.imageinfo[0].thumburl, src: "Wikimedia Commons", page: p.imageinfo[0].descriptionurl } : null;
      }).catch(() => null);
    const ov = () => fetch("https://api.openverse.org/v1/images/?page_size=1&mature=false&q=" + encodeURIComponent(q))
      .then((r) => r.json()).then((j) => { const x = j.results && j.results[0]; return x ? { u: x.thumbnail, src: "Openverse", page: x.foreign_landing_url } : null; }).catch(() => null);
    imgPending[q] = timeout(wiki()).then((r) => r || timeout(ov())).then((r) => {
      const v = r || { none: true };
      try { localStorage.setItem(IMG_CACHE + q, JSON.stringify(v)); } catch (e) {}
      delete imgPending[q];
      return v;
    });
    return imgPending[q];
  }
  function VocabVisual({ img, emoji, ira }) {
    const local = !!ira;
    const direct = local || (img && IMG_DIRECT.test(img));
    const [res, setRes] = useState(local ? { u: IRA_BASE + ira, ira: true } : direct ? { u: img } : null);
    const [broken, setBroken] = useState(false);
    const box = useRef(null);
    useEffect(() => {
      if (local) { setRes({ u: IRA_BASE + ira, ira: true }); setBroken(false); return; }
      if (!img || direct) return;
      let alive = true;
      const go = () => findVocabImage(img).then((r) => alive && setRes(r));
      if (!("IntersectionObserver" in window) || !box.current) { go(); return () => { alive = false; }; }
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: "300px" });
      io.observe(box.current);
      return () => { alive = false; io.disconnect(); };
    }, [img, ira]);
    const showImg = res && res.u && !broken;
    return React.createElement("div", { ref: box, className: "relative mb-2 flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl " + (showImg ? "bg-white" : "bg-white/50") },
      showImg
        ? React.createElement("img", { src: res.u, alt: "", loading: "lazy", decoding: "async", draggable: false, referrerPolicy: "no-referrer", onError: () => setBroken(true), className: res.ira ? "h-full w-full object-contain p-1" : "h-full w-full object-cover" })
        : React.createElement("span", { className: "text-4xl leading-none" + (img && !res ? " animate-pulse opacity-60" : "") }, emoji || (img ? "🖼️" : "📘")),
      showImg && res.src && React.createElement("a", {
        href: res.page || "#", target: "_blank", rel: "noopener",
        onClick: (e) => e.stopPropagation(),
        className: "absolute bottom-0 right-0 rounded-tl-lg bg-black/45 px-1.5 text-[9px] font-medium text-white/90 no-underline"
      }, "Ảnh: ", res.src));
  }
  function InteractiveVocab({ word, phonetic, meaning, example, img, emoji, ira, visual }) {
    const [flipped, setFlipped] = useState(false);
    return /* @__PURE__ */ React.createElement(
      "div",
      {
        className: `perspective-1000 ${visual ? "h-64" : "h-44"} w-full max-w-[220px] cursor-pointer select-none`,
        onClick: () => setFlipped(!flipped)
      },
      /* @__PURE__ */ React.createElement("div", { className: `flip-card-inner ${flipped ? "rotate-y-180" : ""}` }, /* @__PURE__ */ React.createElement("div", { className: `flip-card-front flex h-full flex-col items-center ${visual ? "justify-start p-3" : "justify-center p-4"} rounded-3xl border border-amber-200 bg-vocab-bg text-center shadow-floating` }, visual && React.createElement(VocabVisual, { img, emoji, ira }), /* @__PURE__ */ React.createElement("p", { className: `${visual ? "text-base leading-tight" : "text-lg"} font-bold text-slate-800` }, word), phonetic && /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-sm text-slate-600" }, phonetic), /* @__PURE__ */ React.createElement(SpeakButton, { text: word, className: "mt-2 bg-white/70" }), /* @__PURE__ */ React.createElement("p", { className: `${visual ? "mt-auto pt-1 text-[10px]" : "mt-2 text-[11px]"} font-semibold uppercase tracking-wide text-slate-500` }, "Chạm để xem nghĩa")), /* @__PURE__ */ React.createElement("div", { className: "flip-card-back flex h-full flex-col items-center justify-center rounded-3xl border border-sky-200 bg-vocab-back/90 p-4 text-center text-white shadow-floating" }, /* @__PURE__ */ React.createElement("p", { className: "text-base font-bold" }, meaning), example && /* @__PURE__ */ React.createElement("p", { className: "mt-2 text-xs italic text-sky-50" }, '"', example, '"')))
    );
  }
  function ParagraphBlock({ index, heading, text, lines, speakers = [], vocabHighlights = [], inlineImage }) {
    const alignRight = index % 2 === 0;
    const fullText = lines ? lines.map((l) => l.line).join(" ") : text;
    return /* @__PURE__ */ React.createElement("div", { className: `flex flex-col gap-6 md:flex-row ${alignRight ? "md:flex-row-reverse" : ""} items-start` }, /* @__PURE__ */ React.createElement("div", { className: "w-full flex-1 rounded-3xl border border-slate-200 bg-white p-6 shadow-floating" }, /* @__PURE__ */ React.createElement("div", { className: "mb-3 flex items-center gap-3" }, /* @__PURE__ */ React.createElement("span", { className: "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white" }, index), heading && /* @__PURE__ */ React.createElement("p", { className: "text-sm font-bold text-slate-700" }, heading), /* @__PURE__ */ React.createElement("div", { className: "h-px flex-1 bg-slate-100" }), lines ? React.createElement("button", { type: "button", disabled: !TTS_OK, onClick: (ev) => { ev.stopPropagation(); speakDialogue(lines, speakers); }, className: "inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary transition hover:brightness-95 disabled:opacity-40" }, "🔊 Cả đoạn (2 giọng)") : /* @__PURE__ */ React.createElement(SpeakButton, { text: fullText, rate: 0.85, label: "Cả đoạn" })), text && /* @__PURE__ */ React.createElement("p", { className: "leading-relaxed text-slate-700" }, text), lines && /* @__PURE__ */ React.createElement("div", { className: "space-y-2" }, lines.map((l, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: `flex items-start gap-3 ${l.who === speakers[0] ? "" : "flex-row-reverse text-right"}` }, React.createElement("span", { className: "flex flex-shrink-0 flex-col items-center gap-0.5" }, React.createElement("img", { src: avatarOf(l.who, speakers), alt: "", loading: "lazy", className: `h-10 w-10 rounded-full object-contain p-0.5 ring-2 ${l.who === speakers[0] ? "bg-amber-50 ring-amber-200" : "bg-sky-50 ring-sky-200"}`, onError: (ev) => { ev.currentTarget.style.display = "none"; } }), /* @__PURE__ */ React.createElement("span", { className: `rounded-full px-2 py-0.5 text-[11px] font-bold ${l.who === speakers[0] ? "bg-amber-100 text-amber-700" : "bg-sky-100 text-sky-700"}` }, l.who)), React.createElement(Cover, null, React.createElement("p", { className: `flex-1 rounded-2xl px-3.5 py-2 leading-relaxed text-slate-700 ${l.who === speakers[0] ? "rounded-tl-sm bg-amber-50/80" : "rounded-tr-sm bg-sky-50/80"}` }, l.line, " ", /* @__PURE__ */ React.createElement("button", { type: "button", disabled: !TTS_OK, onClick: () => speakAs(l.line, spkGender(l.who, speakers.indexOf(l.who)), 0.88), className: "text-xs text-primary/70 hover:text-primary disabled:opacity-30", "aria-label": "Nghe câu này" }, "🔊")))))), inlineImage && /* @__PURE__ */ React.createElement("figure", { className: "mt-4" }, /* @__PURE__ */ React.createElement("img", { src: inlineImage.src, alt: inlineImage.caption || "", className: "w-full rounded-2xl object-cover" }), inlineImage.caption && /* @__PURE__ */ React.createElement("figcaption", { className: "mt-2 text-center text-xs text-slate-400" }, inlineImage.caption))), vocabHighlights.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "grid w-full flex-shrink-0 grid-cols-2 gap-3 sm:flex sm:flex-wrap md:w-56" }, vocabHighlights.map((v, i) => /* @__PURE__ */ React.createElement(InteractiveVocab, { key: i, ...v }))));
  }
  /* ---------- 🎀 Giảng vocab: dùng chung file ../vocab-teach.js của cả web (nạp khi cần) ---------- */
  function openVocabTeach(word, range) {
    const go = () => { const V = window.NightVocabTeach; if (V) V.open(word, { sentence: V.sentenceOf(range, word) }); };
    if (window.NightVocabTeach) return go();
    const s = document.createElement("script");
    s.src = new URL("../vocab-teach.js?v=20261214b", ENGINE_SRC || location.href).href;
    s.onload = go;
    document.head.appendChild(s);
  }
  function saveToNotebook(word, range) {
    const go = () => { const V = window.NightVocabTeach; if (V && V.saveWord) V.saveWord(word, V.sentenceOf(range, word)); };
    if (window.NightVocabTeach) return go();
    const s = document.createElement("script");
    s.src = new URL("../vocab-teach.js?v=20261214b", ENGINE_SRC || location.href).href;
    s.onload = go;
    document.head.appendChild(s);
  }
  // Bôi đen chữ trong bài → thanh nhỏ: in đậm, gạch chân, tô màu, chữ đỏ, bỏ định dạng, Dịch
  function SelectionTranslateTooltip({ containerRef }) {
    const [tooltip, setTooltip] = useState(null);
    const readSelection = useCallback(() => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : "";
      if (!text || !containerRef.current || sel.rangeCount === 0) { setTooltip(null); return; }
      const range = sel.getRangeAt(0);
      if (!containerRef.current.contains(range.commonAncestorContainer)) { setTooltip(null); return; }
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) { setTooltip(null); return; }
      const anchor = rect.left + rect.width / 2;
      setTooltip({ top: rect.bottom + window.scrollY + 10, left: anchor + window.scrollX, anchor, text, range: range.cloneRange() });
    }, [containerRef]);
    useEffect(() => {
      const onMouseUp = () => setTimeout(readSelection, 0);
      const onTouchEnd = () => setTimeout(readSelection, 10);
      const onSelectionChange = () => { const sel = window.getSelection(); if (!sel || sel.toString().trim() === "") setTooltip(null); };
      document.addEventListener("mouseup", onMouseUp);
      document.addEventListener("touchend", onTouchEnd);
      document.addEventListener("selectionchange", onSelectionChange);
      return () => {
        document.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("touchend", onTouchEnd);
        document.removeEventListener("selectionchange", onSelectionChange);
      };
    }, [readSelection]);
    /* Đo bề rộng thật của thanh công cụ rồi kéo nó vào trong màn hình (kể cả khi phóng to trình duyệt); mũi tên vẫn chỉ vào chữ đã bôi. */
    const tipRef = useRef(null), arrowRef = useRef(null);
    React.useLayoutEffect(() => {
      const el = tipRef.current; if (!el || !tooltip) return;
      const place = () => {
        /* Zoom bằng touchpad/2 ngón chỉ phóng vùng nhìn (visualViewport) → tính theo vùng đang thấy và thu thanh về cỡ bình thường. */
        const vv = window.visualViewport;
        const scale = vv ? vv.scale || 1 : 1;
        const vLeft = vv ? vv.offsetLeft : 0, vTop = vv ? vv.offsetTop : 0;
        const vWidth = vv ? vv.width : (document.documentElement.clientWidth || window.innerWidth);
        const vHeight = vv ? vv.height : window.innerHeight;
        const pad = 8 / scale, k = 1 / scale;
        el.style.transformOrigin = "0 0";
        el.style.transform = k !== 1 ? `scale(${k})` : "";
        el.style.maxWidth = Math.max(200, (vWidth - pad * 2) * scale) + "px";
        const w = el.offsetWidth * k, hgt = el.offsetHeight * k;
        const x = Math.min(Math.max(tooltip.anchor - w / 2, vLeft + pad), vLeft + vWidth - pad - w);
        let y = tooltip.top - window.scrollY;
        if (y + hgt > vTop + vHeight - pad) y = Math.max(vTop + pad, y - hgt - 40 / scale);
        el.style.left = x + window.scrollX + "px";
        el.style.top = y + window.scrollY + "px";
        if (arrowRef.current) arrowRef.current.style.left = Math.min(Math.max((tooltip.anchor - x) / k, 16), el.offsetWidth - 16) + "px";
      };
      place();
      const vv = window.visualViewport;
      if (vv) { vv.addEventListener("resize", place); vv.addEventListener("scroll", place); }
      return () => { if (vv) { vv.removeEventListener("resize", place); vv.removeEventListener("scroll", place); } };
    }, [tooltip]);
    if (!tooltip) return null;
    const done = () => { try { window.getSelection().removeAllRanges(); } catch (e) {} setTooltip(null); };
    const act = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(); };
    const openTranslate = () => window.open(`https://translate.google.com/?sl=auto&tl=vi&text=${encodeURIComponent(tooltip.text)}&op=translate`, "_blank", "noopener");
    const E = React.createElement;
    return E("div", { ref: tipRef, style: { position: "absolute", top: tooltip.top, left: tooltip.left, maxWidth: "calc(100vw - 16px)", width: "max-content" }, className: "z-[60] pt-3", onMouseDown: (e) => e.preventDefault() },
      E("span", { ref: arrowRef, className: "absolute top-0 -translate-x-1/2 text-sm leading-none text-slate-800", style: { left: "50%" } }, "▲"),
      E("div", { className: "flex flex-wrap items-center justify-center gap-0.5 rounded-[22px] bg-slate-800 p-1 shadow-premium" },
        HL_OK && MARKS.map((m) => E("button", { key: m.k, type: "button", title: m.title, "aria-label": m.title, onPointerDown: act(() => { markRange(m.k, tooltip.range); done(); }),
          className: "flex h-8 w-8 items-center justify-center rounded-full text-sm text-white hover:bg-white/15" },
          m.dot ? E("span", { className: "h-4 w-4 rounded-full ring-2 ring-white/60", style: { background: m.dot } }) : E("span", { className: m.cls }, m.label))),
        HL_OK && E("button", { type: "button", title: "Bỏ định dạng", "aria-label": "Bỏ định dạng", onPointerDown: act(() => { unmarkRange(tooltip.range); done(); }), className: "flex h-8 w-8 items-center justify-center rounded-full text-sm text-white/70 hover:bg-white/15" }, "⌫"),
        HL_OK && E("span", { className: "mx-0.5 h-5 w-px bg-white/25" }),
        E("button", { type: "button", onPointerDown: act(openTranslate), className: "rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white" }, "Dịch"),
        tooltip.text.split(/\s+/).length <= 6 && tooltip.text.length <= 60 && E("button", { type: "button", title: "Thêm vào sổ từ vựng (tự vào Vườn từ vựng)", onPointerDown: act(() => { const w = tooltip.text.replace(/^[^\w]+|[^\w]+$/g, "") || tooltip.text; const rg = tooltip.range; done(); saveToNotebook(w, rg); }),
          className: "ml-0.5 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-violet-700" }, "📒 Lưu vào sổ"),
        tooltip.text.split(/\s+/).length <= 6 && tooltip.text.length <= 60 && E("button", { type: "button", title: "Mở thẻ giảng từ này cho cả lớp", onPointerDown: act(() => { const w = tooltip.text.replace(/^[^\w]+|[^\w]+$/g, "") || tooltip.text; const rg = tooltip.range; done(); openVocabTeach(w, rg); }),
          className: "ml-0.5 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 px-3 py-1.5 text-xs font-extrabold text-white shadow" }, "🎀 Giảng vocab")));
  }
  /* ===================== VIDEO NGẮN (YouTube Shorts) — section.video:"link", videoTitle, videoNote =====================
     Không có video thì không hiện gì. Bấm vào mới tải khung YouTube (nhẹ cho điện thoại). Link .mp4 thì dùng <video>. */
  function ytId(u) {
    const m = String(u || "").match(/(?:youtu\.be\/|shorts\/|embed\/|[?&]v=)([\w-]{11})/);
    return m ? m[1] : /^[\w-]{11}$/.test(String(u || "")) ? String(u) : null;
  }
  function VideoCard({ url, title, note }) {
    const E = React.createElement;
    const [on, setOn] = useState(false);
    if (!url) return null;
    const id = ytId(url);
    const box = "relative mx-auto aspect-[9/16] w-[200px] shrink-0 overflow-hidden rounded-[22px] bg-ink shadow-floating sm:mx-0 sm:w-[220px]";
    let player;
    if (!id) player = E("video", { src: url, controls: true, playsInline: true, preload: "none", className: box + " object-cover" });
    else if (on) player = E("div", { className: box }, E("iframe", { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`, title: title || "Video", allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowFullScreen: true, className: "absolute inset-0 h-full w-full border-0" }));
    else player = E("button", { type: "button", onClick: () => setOn(true), "aria-label": "Phát video", className: box + " group block" },
      E("img", { src: `https://i.ytimg.com/vi/${id}/hq720.jpg`, alt: "", loading: "lazy", onError: (e) => { if (!/hqdefault/.test(e.currentTarget.src)) e.currentTarget.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; }, className: "absolute inset-0 h-full w-full object-cover opacity-80 transition group-hover:opacity-100" }),
      E("span", { className: "absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" }),
      E("span", { className: "absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 pl-1 text-2xl text-peach shadow-lg transition group-hover:scale-110" }, "▶"),
      E("span", { className: "absolute bottom-3 left-3 right-3 text-left text-xs font-extrabold leading-snug text-white" }, title || "Xem nhanh"));
    return E("div", { className: "mb-5 flex flex-col items-center gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-floating sm:flex-row sm:items-center sm:gap-6" },
      player,
      E("div", { className: "min-w-0 flex-1 text-center sm:text-left" },
        E("span", { className: "inline-block rounded-full bg-peach/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-peach-dark" }, "🎬 Xem trước 1 phút"),
        E("p", { className: "mt-2 text-base font-extrabold leading-snug text-ink" }, title || "Video bài này"),
        E("p", { className: "mt-1 text-sm leading-relaxed text-slate-500" }, rich(note || "Xem video trước, rồi kéo xuống làm bài để áp dụng ngay."))));
  }
  const NV_TONES = ["bg-peach text-white", "bg-primary text-white", "bg-ink text-white"];
  function Section({ id, step, title, desc, children, sticker, band8, video, videoTitle, videoNote }) {
    const E = React.createElement;
    const tone = band8 ? "bg-amber-400 text-ink" : NV_TONES[(parseInt(step, 10) - 1 + 3) % 3];
    return E("section", { id, className: "scroll-mt-24" }, E("div", { className: "mb-5 flex items-center gap-3 sm:gap-4" },
      E("span", { className: `flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold shadow-sm sm:h-14 sm:w-14 sm:rounded-[20px] sm:text-xl ${tone}` }, step),
      E("div", { className: "min-w-0 flex-1" },
        band8 && E("span", { className: "mb-1 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-amber-700" }, "★ Band 8"),
        E("h2", { className: "text-xl font-extrabold leading-tight tracking-tight text-ink sm:text-[1.7rem]" }, title),
        desc && E("p", { className: "mt-1 text-sm text-slate-500" }, rich(desc))),
      sticker && E("img", { src: IRA_BASE + sticker, alt: "", "aria-hidden": "true", loading: "lazy", className: "nv-float -mb-1 h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20", onError: (e) => { e.currentTarget.style.display = "none"; } })),
      E("div", { className: "rounded-[26px] bg-panel p-3 sm:rounded-[32px] sm:p-5" }, video && E(VideoCard, { url: video, title: videoTitle, note: videoNote }), children));
  }
  const BADGES = {
    long: ["Dài", "bg-primary-light text-primary"],
    short: ["Ngắn", "bg-amber-100 text-amber-700"],
    diph: ["Đôi", "bg-sky-100 text-sky-700"],
    voiceless: ["Vô thanh", "bg-rose-100 text-rose-600"],
    voiced: ["Hữu thanh", "bg-emerald-100 text-emerald-700"],
    other: ["Hữu thanh", "bg-emerald-100 text-emerald-700"]
  };
  function VowelCard({ v }) {
    const [open, setOpen] = useState(false);
    const [badgeText, badge] = BADGES[v.type] || BADGES.short;
    const word = v.word || v.job;
    const wordIpa = v.wordIpa || v.jobIpa;
    return /* @__PURE__ */ React.createElement(
      "div",
      {
        onClick: () => {
          setOpen(!open);
          speak(word, 0.8);
        },
        className: `cursor-pointer rounded-3xl border bg-white p-4 shadow-floating transition hover:-translate-y-0.5 ${open ? "border-primary/40" : "border-slate-200"}`
      },
      /* @__PURE__ */ React.createElement("div", { className: "flex items-start justify-between gap-1" }, /* @__PURE__ */ React.createElement("span", { className: "font-serif text-3xl font-bold text-slate-900" }, "/", v.ipa, "/"), /* @__PURE__ */ React.createElement("span", { className: `rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${badge}` }, v.badge || badgeText)),
      /* @__PURE__ */ React.createElement("p", { className: "mt-2 text-base font-bold text-primary" }, word),
      /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400" }, wordIpa),
      open && /* @__PURE__ */ React.createElement("div", { className: "mt-3 border-t border-slate-100 pt-3" }, /* @__PURE__ */ React.createElement("p", { className: "text-xs leading-relaxed text-slate-600" }, rich(v.tip)), /* @__PURE__ */ React.createElement("div", { className: "mt-2 flex flex-wrap gap-1.5" }, v.more.split(" · ").map((w) => /* @__PURE__ */ React.createElement(SpeakButton, { key: w, text: w, label: w, rate: 0.8 }))))
    );
  }
  function VowelChart({ mono = [], diph = [], tabs, hint, mistakes = [], mistakesTitle }) {
    const allTabs = tabs || [
      { label: `${mono.length} nguyên âm đơn`, items: mono },
      { label: `${diph.length} nguyên âm đôi`, items: diph }
    ];
    const [tab, setTab] = useState(0);
    const list = (allTabs[tab] || allTabs[0]).items;
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "mb-4 inline-flex flex-wrap rounded-3xl border border-slate-200 bg-white p-1 shadow-sm" }, allTabs.map((t, k) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: k,
        onClick: () => setTab(k),
        className: `rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === k ? "bg-primary text-white shadow-premium" : "text-slate-500 hover:text-slate-800"}`
      },
      t.label
    ))), /* @__PURE__ */ React.createElement("p", { className: "mb-4 text-sm text-slate-500" }, hint || "Chạm vào từng thẻ để nghe từ ví dụ và xem mẹo khẩu hình."), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4" }, list.map((v) => /* @__PURE__ */ React.createElement(VowelCard, { key: v.ipa, v }))), mistakes.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "mt-6 rounded-3xl border border-rose-100 bg-rose-50/60 p-5" }, /* @__PURE__ */ React.createElement("p", { className: "mb-3 text-sm font-bold text-rose-600" }, mistakesTitle || "Lỗi người Việt hay gặp"), /* @__PURE__ */ React.createElement("div", { className: "grid gap-3 sm:grid-cols-2" }, mistakes.map((m, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "rounded-2xl bg-white p-3 text-sm shadow-sm" }, /* @__PURE__ */ React.createElement("p", { className: "font-semibold text-slate-800" }, "✗ ", rich(m.wrong)), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-slate-600" }, "✓ ", rich(m.fix)))))));
  }
  const QUIZ_ROUNDS = 10;
  function makeRound(pairs) {
    const pair = pairs[Math.floor(Math.random() * pairs.length)];
    const answer = Math.random() < 0.5 ? "a" : "b";
    const swap = Math.random() < 0.5;
    return { pair, answer, order: swap ? ["b", "a"] : ["a", "b"] };
  }
  function MinimalPairQuiz({ pairs }) {
    const [round, setRound] = useState(() => makeRound(pairs));
    const [n, setN] = useState(1);
    const [score, setScore] = useState(0);
    const [picked, setPicked] = useState(null);
    const [done, setDone] = useState(false);
    const word = round.pair[round.answer];
    const play = () => speak(word, 0.8);
    const choose = (k) => {
      if (picked) return;
      setPicked(k);
      if (k === round.answer) setScore((s) => s + 1);
    };
    const next = () => {
      if (n >= QUIZ_ROUNDS) {
        setDone(true);
        return;
      }
      const r = makeRound(pairs);
      setRound(r);
      setPicked(null);
      setN(n + 1);
      setTimeout(() => speak(r.pair[r.answer], 0.8), 150);
    };
    const restart = () => {
      setRound(makeRound(pairs));
      setN(1);
      setScore(0);
      setPicked(null);
      setDone(false);
    };
    if (!TTS_OK) {
      return /* @__PURE__ */ React.createElement("p", { className: "rounded-3xl bg-white p-6 text-sm text-slate-500 shadow-floating" }, "Thiết bị này chưa hỗ trợ giọng đọc — hãy mở bằng Chrome hoặc Safari để làm quiz.");
    }
    if (done) {
      return /* @__PURE__ */ React.createElement("div", { className: "rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-floating" }, /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-500" }, "Kết quả"), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-5xl font-extrabold text-primary" }, score, "/", QUIZ_ROUNDS), /* @__PURE__ */ React.createElement("p", { className: "mt-2 text-slate-600" }, score >= 8 ? "Tai nghe rất tốt! 🎉" : "Nghe lại bảng nguyên âm rồi thử lần nữa nhé."), /* @__PURE__ */ React.createElement("button", { onClick: restart, className: "mt-5 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white shadow-premium" }, "Làm lại"));
    }
    return /* @__PURE__ */ React.createElement("div", { className: "rounded-3xl border border-slate-200 bg-white p-6 shadow-floating" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between text-xs font-semibold text-slate-400" }, /* @__PURE__ */ React.createElement("span", null, "Câu ", n, "/", QUIZ_ROUNDS), /* @__PURE__ */ React.createElement("span", null, "Đúng: ", score)), /* @__PURE__ */ React.createElement("div", { className: "mt-1 h-1.5 w-full rounded-full bg-slate-100" }, /* @__PURE__ */ React.createElement("div", { className: "h-1.5 rounded-full bg-primary transition-all", style: { width: `${(n - 1) / QUIZ_ROUNDS * 100}%` } })), /* @__PURE__ */ React.createElement("div", { className: "mt-6 flex flex-col items-center" }, /* @__PURE__ */ React.createElement("button", { onClick: play, className: "flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl text-white shadow-premium transition hover:bg-primary-dark" }, "🔊"), /* @__PURE__ */ React.createElement("p", { className: "mt-2 text-xs text-slate-400" }, "Bấm để nghe — bạn nghe thấy từ nào?")), /* @__PURE__ */ React.createElement("div", { className: "mt-6 grid grid-cols-2 gap-3" }, round.order.map((k) => {
      const w = round.pair[k];
      const ipa = round.pair[k + "i"];
      let style = "border-slate-200 bg-slate-50 hover:border-primary/40";
      if (picked) {
        if (k === round.answer) style = "border-emerald-300 bg-emerald-50";
        else if (k === picked) style = "border-rose-300 bg-rose-50";
        else style = "border-slate-200 bg-slate-50 opacity-60";
      }
      return /* @__PURE__ */ React.createElement("button", { key: k, onClick: () => choose(k), className: `rounded-2xl border-2 p-4 text-center transition ${style}` }, /* @__PURE__ */ React.createElement("p", { className: "text-xl font-bold text-slate-800" }, w), /* @__PURE__ */ React.createElement("p", { className: "text-sm text-slate-500" }, ipa));
    })), picked && /* @__PURE__ */ React.createElement("div", { className: "mt-5 flex flex-wrap items-center justify-between gap-3" }, /* @__PURE__ */ React.createElement("p", { className: `text-sm font-semibold ${picked === round.answer ? "text-emerald-600" : "text-rose-500"}` }, picked === round.answer ? "Chính xác!" : `Chưa đúng — đáp án là “${word}”.`), /* @__PURE__ */ React.createElement("div", { className: "flex gap-2" }, /* @__PURE__ */ React.createElement(SpeakButton, { text: round.pair.a, label: round.pair.a, rate: 0.8 }), /* @__PURE__ */ React.createElement(SpeakButton, { text: round.pair.b, label: round.pair.b, rate: 0.8 }), /* @__PURE__ */ React.createElement("button", { onClick: next, className: "rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-white shadow-premium" }, n >= QUIZ_ROUNDS ? "Xem kết quả" : "Câu tiếp →"))));
  }
  const THINK_SECONDS = 15;
  function ReflexDrill({ questions: QUESTIONS }) {
    const [idx, setIdx] = useState(0);
    const [phase, setPhase] = useState("ready");
    const [left, setLeft] = useState(THINK_SECONDS);
    const [shuffle, setShuffle] = useState(false);
    const [order, setOrder] = useState(QUESTIONS.map((_, i) => i));
    const item = QUESTIONS[order[idx]];
    useEffect(() => {
      if (phase !== "answering") return;
      if (left <= 0) {
        setPhase("reveal");
        return;
      }
      const t = setTimeout(() => setLeft((l) => l - 1), 1e3);
      return () => clearTimeout(t);
    }, [phase, left]);
    const start = () => {
      setLeft(THINK_SECONDS);
      setPhase("answering");
      speak(item.q, 0.9);
    };
    const go = (d) => {
      const ni = (idx + d + order.length) % order.length;
      setIdx(ni);
      setPhase("ready");
      setLeft(THINK_SECONDS);
    };
    const toggleShuffle = () => {
      const next = !shuffle;
      setShuffle(next);
      const base = QUESTIONS.map((_, i) => i);
      if (next) base.sort(() => Math.random() - 0.5);
      setOrder(base);
      setIdx(0);
      setPhase("ready");
    };
    const pct = left / THINK_SECONDS * 100;
    return /* @__PURE__ */ React.createElement("div", { className: "rounded-3xl border border-slate-200 bg-white p-6 shadow-floating" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between" }, /* @__PURE__ */ React.createElement("span", { className: "text-xs font-semibold text-slate-400" }, "Câu ", idx + 1, "/", order.length), /* @__PURE__ */ React.createElement("button", { onClick: toggleShuffle, className: `rounded-full px-3 py-1 text-xs font-semibold ${shuffle ? "bg-primary text-white" : "bg-slate-100 text-slate-500"}` }, "🔀 Xáo trộn")), /* @__PURE__ */ React.createElement("div", { className: "mt-5 text-center" }, /* @__PURE__ */ React.createElement("p", { className: "text-2xl font-extrabold text-slate-900 sm:text-3xl" }, item.q), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-sm text-slate-400" }, item.vi), /* @__PURE__ */ React.createElement(SpeakButton, { text: item.q, label: "Nghe câu hỏi", className: "mt-3" })), phase === "ready" && /* @__PURE__ */ React.createElement("div", { className: "mt-6 text-center" }, /* @__PURE__ */ React.createElement("button", { onClick: start, className: "rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-premium hover:bg-primary-dark" }, "Bắt đầu trả lời (", THINK_SECONDS, "s)"), /* @__PURE__ */ React.createElement("p", { className: "mt-2 text-xs text-slate-400" }, "Nói to câu trả lời của bạn trước khi hết giờ.")), phase === "answering" && /* @__PURE__ */ React.createElement("div", { className: "mt-6" }, /* @__PURE__ */ React.createElement("div", { className: "h-2 w-full rounded-full bg-slate-100" }, /* @__PURE__ */ React.createElement("div", { className: `h-2 rounded-full transition-all duration-1000 ${left <= 5 ? "bg-rose-400" : "bg-primary"}`, style: { width: `${pct}%` } })), /* @__PURE__ */ React.createElement("p", { className: "mt-3 text-center text-4xl font-extrabold tabular-nums text-primary" }, left), /* @__PURE__ */ React.createElement("div", { className: "mt-3 flex flex-wrap justify-center gap-2" }, item.frames.map((f) => /* @__PURE__ */ React.createElement("span", { key: f, className: "rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700" }, f))), /* @__PURE__ */ React.createElement("div", { className: "mt-4 text-center" }, /* @__PURE__ */ React.createElement("button", { onClick: () => setPhase("reveal"), className: "text-xs font-semibold text-slate-400 underline" }, "Xem câu mẫu luôn"))), phase === "reveal" && /* @__PURE__ */ React.createElement("div", { className: "mt-6 rounded-2xl bg-sky-50 p-4" }, /* @__PURE__ */ React.createElement("p", { className: "text-[11px] font-bold uppercase tracking-wide text-sky-700" }, "Câu trả lời mẫu"), /* @__PURE__ */ React.createElement("p", { className: "mt-1 leading-relaxed text-slate-800" }, item.sample), /* @__PURE__ */ React.createElement("div", { className: "mt-3 flex flex-wrap items-center gap-2" }, /* @__PURE__ */ React.createElement(SpeakButton, { text: item.sample, label: "Nghe mẫu", rate: 0.85, className: "bg-white" }), /* @__PURE__ */ React.createElement("button", { onClick: start, className: "rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm" }, "↺ Thử lại"))), /* @__PURE__ */ React.createElement("div", { className: "mt-6 flex justify-between" }, /* @__PURE__ */ React.createElement("button", { onClick: () => go(-1), className: "rounded-full px-4 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100" }, "← Trước"), /* @__PURE__ */ React.createElement("button", { onClick: () => go(1), className: "rounded-full bg-primary-light px-4 py-2 text-sm font-semibold text-primary hover:brightness-95" }, "Câu tiếp →")));
  }
  function Homework({ tasks: HOMEWORK, storageKey: KEY }) {
    const [done, setDone] = useState(() => {
      const sv = NVP.get("h:" + KEY, null);
      if (sv) return sv;
      try {
        return JSON.parse(localStorage.getItem(KEY)) || [];
      } catch (e) {
        return [];
      }
    });
    useEffect(() => { NVP.set("h:" + KEY, done.length ? done : null); }, [done]);
    useNvpRemote(() => setDone(NVP.get("h:" + KEY, [])));
    const toggle = (i) => {
      const next = done.includes(i) ? done.filter((x) => x !== i) : [...done, i];
      setDone(next);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch (e) {
      }
    };
    return /* @__PURE__ */ React.createElement("div", { className: "rounded-3xl border border-slate-200 bg-white p-6 shadow-floating" }, /* @__PURE__ */ React.createElement("div", { className: "mb-4 flex items-center justify-between" }, /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-500" }, "Hoàn thành ", done.length, "/", HOMEWORK.length), done.length === HOMEWORK.length && /* @__PURE__ */ React.createElement("span", { className: "text-sm font-bold text-emerald-600" }, "Xuất sắc! 🎉")), /* @__PURE__ */ React.createElement("ul", { className: "space-y-2" }, HOMEWORK.map((h, i) => /* @__PURE__ */ React.createElement("li", { key: i }, /* @__PURE__ */ React.createElement("label", { className: "flex cursor-pointer items-start gap-3 rounded-2xl p-2 hover:bg-slate-50" }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: done.includes(i), onChange: () => toggle(i), className: "mt-1 h-4 w-4 accent-primary" }), /* @__PURE__ */ React.createElement("span", { className: `text-sm leading-relaxed ${done.includes(i) ? "text-slate-400 line-through" : "text-slate-700"}` }, rich(h)))))));
  }
  const IPA_GROUPS = [
    { label: "Nguyên âm đơn", items: [
      ["i:", "iː", "sheep"],
      ["I", "ɪ", "ship (hoặc /ih)"],
      ["ae", "æ", "cat"],
      ["^", "ʌ", "cup (hoặc /uh)"],
      ["a:", "ɑː", "car"],
      ["O", "ɒ", "hot (hoặc /oh)"],
      ["o:", "ɔː", "door"],
      ["U", "ʊ", "book"],
      ["u:", "uː", "food"],
      ["3:", "ɜː", "bird"],
      ["3", "ɜ", "(không dài)"],
      ["@", "ə", "about (schwa)"]
    ] },
    { label: "Nguyên âm đôi", items: [
      ["ei", "eɪ", "day"],
      ["ai", "aɪ", "my"],
      ["oi", "ɔɪ", "boy"],
      ["au", "aʊ", "now"],
      ["ou", "əʊ", "go (hoặc /@u)"],
      ["i@", "ɪə", "near"],
      ["e@", "eə", "hair"],
      ["u@", "ʊə", "tour"]
    ] },
    { label: "Phụ âm", items: [
      ["th", "θ", "think"],
      ["dh", "ð", "this"],
      ["sh", "ʃ", "shop"],
      ["zh", "ʒ", "usually"],
      ["ch", "tʃ", "chair"],
      ["d3", "dʒ", "job (hoặc /dj)"],
      ["ng", "ŋ", "sing"]
    ] },
    { label: "Ký hiệu", items: [
      ["'", "ˈ", "trọng âm chính"],
      [",", "ˌ", "trọng âm phụ"],
      [":", "ː", "âm dài"],
      ["->", "→", "mũi tên"],
      ["/", "∕", "gõ // để ra dấu / thường"]
    ] }
  ];
  const IPA_CODES = { ih: "ɪ", uh: "ʌ", oh: "ɒ", "@u": "əʊ", dj: "dʒ" };
  IPA_GROUPS.forEach((g) => g.items.forEach(([c, s]) => {
    if (c !== "/") IPA_CODES[c] = s;
  }));
  const IPA_KEYS = Object.keys(IPA_CODES);
  const hasLonger = (t) => IPA_KEYS.some((k) => k.length > t.length && k.startsWith(t));
  function expandIpaAtCaret() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !sel.isCollapsed) return false;
    const node = sel.anchorNode;
    if (!node || node.nodeType !== 3) return false;
    const off = sel.anchorOffset;
    const full = node.textContent;
    const T = full.slice(0, off);
    let start, len, sym;
    if (T.endsWith("//")) {
      start = off - 2;
      len = 2;
      sym = "∕";
    } else {
      const idx = T.lastIndexOf("/");
      if (idx < 0 || off - idx > 5) return false;
      const tok = T.slice(idx + 1);
      if (!tok) {
        const T2 = T.slice(0, -1);
        const i2 = T2.lastIndexOf("/");
        const tok2 = i2 >= 0 ? T2.slice(i2 + 1) : "";
        if (!tok2 || !IPA_CODES[tok2] || off - i2 > 6) return false;
        start = i2;
        len = tok2.length + 1;
        sym = IPA_CODES[tok2];
      } else if (IPA_CODES[tok] && !hasLonger(tok)) {
        start = idx;
        len = tok.length + 1;
        sym = IPA_CODES[tok];
      } else if (hasLonger(tok)) return false;
      else {
        const head = tok.slice(0, -1);
        if (!head || !IPA_CODES[head]) return false;
        start = idx;
        len = head.length + 1;
        sym = IPA_CODES[head];
      }
    }
    node.textContent = full.slice(0, start) + sym + full.slice(start + len);
    const r = document.createRange();
    r.setStart(node, off - len + sym.length);
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
    return true;
  }
  const NOTE_COLORS = ["#0f172a", "#e11d48", "#4338ca", "#059669", "#ea580c", "#9333ea"];
  const NOTE_BGS = ["#ffffff", "#fef9c3", "#e0f2fe", "#dcfce7", "#fce7f3"];
  const clampN = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Ô ghi chú: tiện ích dùng chung ---------- */
  // AI dùng CHUNG key Groq với cả web (localStorage "nightIeltsGroqCfg" — Speaking, Writing, Test Builder)
  function getGroqCfg() { try { return JSON.parse(localStorage.getItem("nightIeltsGroqCfg") || "{}"); } catch (e) { return {}; } }
  function saveGroqKey(key) { const c = getGroqCfg(); c.apiKey = key; try { localStorage.setItem("nightIeltsGroqCfg", JSON.stringify(c)); } catch (e) {} }
  const NOTE_AI_PROMPT = "You clean up speech-to-text dictation for a teacher's notes. The text may be English, Vietnamese, or a mix.\n" +
    "Rules:\n- Keep the SAME language(s) as the input. Never translate.\n" +
    "- Make MINIMAL edits: remove filler words and accidental repetitions (uh, um, ờ, à, ừm, kiểu là, repeated words/phrases), fix words that were clearly misrecognised (use context), fix spelling, and restore missing Vietnamese diacritics.\n" +
    "- Add correct punctuation, capitalisation and sentence breaks; split into short paragraphs or a list only if the speaker clearly listed items.\n" +
    "- Do NOT add ideas, explanations or examples. Do NOT change the meaning. Do NOT make it more formal, academic or fancy. Keep the speaker's own words and level (no overcorrection). Keep IPA symbols, names and English example words as they are.\n" +
    "- Output ONLY the cleaned text, no quotes, no comments.";
  async function noteAiRewrite(text) {
    const cfg = getGroqCfg();
    if (!cfg.apiKey) { const e = new Error("NO_KEY"); e.code = "NO_KEY"; throw e; }
    const model = cfg.model || "openai/gpt-oss-120b";
    let payload = { model, temperature: 0.2, max_completion_tokens: 2000, messages: [{ role: "system", content: NOTE_AI_PROMPT }, { role: "user", content: text }] };
    if (/gpt-oss/i.test(model)) payload.reasoning_effort = "low";
    let res;
    for (let i = 0; i < 3; i++) {
      res = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + cfg.apiKey }, body: JSON.stringify(payload) });
      if (res.status === 400 && payload.reasoning_effort) { payload = { ...payload }; delete payload.reasoning_effort; continue; }
      if (res.status !== 429 || i === 2) break;
      await new Promise((r) => setTimeout(r, 4000));
    }
    if (res.status === 401) throw new Error("Groq key không hợp lệ — kiểm tra lại key.");
    if (!res.ok) throw new Error("AI lỗi (HTTP " + res.status + "), thử lại nhé.");
    const j = await res.json();
    const out = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    if (!out) throw new Error("AI không trả lời, thử lại nhé.");
    return out.replace(/^\s*["“]|["”]\s*$/g, "").trim();
  }
  async function groqTranscribe(blob, lang) {
    const cfg = getGroqCfg();
    if (!cfg.apiKey) { const e = new Error("NO_KEY"); e.code = "NO_KEY"; throw e; }
    const fd = new FormData();
    fd.append("file", blob, "voice." + (blob.type.includes("mp4") ? "m4a" : "webm"));
    fd.append("model", "whisper-large-v3");
    fd.append("language", lang === "vi" ? "vi" : "en");
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: "Bearer " + cfg.apiKey }, body: fd });
    if (!res.ok) throw new Error("Không nhận diện được giọng nói (HTTP " + res.status + ").");
    const j = await res.json();
    return (j.text || "").trim();
  }
  /* --- Dịch đoạn bôi đen sang tiếng Việt, GIỮ định dạng (chữ đỏ/đậm ở câu gốc -> nghĩa tiếng Việt tương ứng cũng đỏ/đậm),
         chèn thành 1 dòng ngay dưới dòng đang chọn. Dùng chung Groq key của web. --- */
  const NOTE_TR_PROMPT = "Translate the given English HTML fragment (a learner's note) into natural, simple Vietnamese.\n" +
    "Rules:\n- Keep inline formatting: every formatted segment (tags <b>, <strong>, <i>, <em>, <u>, <span ...>, <font ...>) must become the Vietnamese words that translate THAT segment, wrapped in exactly the same tag with exactly the same attributes. Example: 'it <span style=\"color: red;\"><b>encourages</b></span> me' -> 'nó <span style=\"color: red;\"><b>khuyến khích</b></span> tôi'.\n" +
    "- Unformatted words stay unformatted. Do not add new tags, quotes, notes or explanations.\n- Keep IPA symbols and proper names as they are.\n- Output ONLY the translated HTML fragment on one line.";
  const NOTE_INLINE_TAGS = ["B", "STRONG", "I", "EM", "U", "SPAN", "FONT", "MARK", "SUB", "SUP"];
  function noteCleanInline(html) {
    const box = document.createElement("div"); box.innerHTML = html;
    const walk = (el) => { Array.from(el.childNodes).forEach((n) => {
      if (n.nodeType !== 1) return;
      walk(n);
      if (NOTE_INLINE_TAGS.indexOf(n.tagName) === -1) { if (n.tagName === "BR") { n.replaceWith(document.createTextNode(" ")); return; } n.replaceWith(...n.childNodes); return; }
      Array.from(n.attributes).forEach((a) => { if (a.name !== "style" && a.name !== "color") n.removeAttribute(a.name); });
    }); };
    walk(box);
    return box.innerHTML.replace(/\s+/g, " ").trim();
  }
  // HTML của vùng bôi đen, bọc thêm các thẻ định dạng bên ngoài (vd. bôi đen 1 chữ nằm trong span đỏ -> vẫn giữ màu đỏ)
  function noteSelectionHtml(range, editor) {
    const box = document.createElement("div"); box.appendChild(range.cloneContents());
    let html = box.innerHTML;
    let n = range.commonAncestorContainer; if (n.nodeType === 3) n = n.parentNode;
    while (n && n !== editor) { if (n.nodeType === 1 && NOTE_INLINE_TAGS.indexOf(n.tagName) !== -1) { const c = n.cloneNode(false); c.innerHTML = html; html = c.outerHTML; } n = n.parentNode; }
    return noteCleanInline(html);
  }
  // Chèn bản dịch thành 1 dòng NGAY DƯỚI dòng chứa cuối vùng bôi đen
  function noteInsertBelowLine(editor, range, html) {
    const end = range.cloneRange(); end.collapse(false);
    const blocks = ["DIV", "P", "LI", "H1", "H2", "H3", "BLOCKQUOTE"];
    const after = Array.from(editor.querySelectorAll("br,div,p,li,h1,h2,h3,blockquote")).find((el) => { try { return end.comparePoint(el, 0) > 0; } catch (e) { return false; } });
    let blk = end.endContainer.nodeType === 3 ? end.endContainer.parentNode : end.endContainer;
    while (blk && blk !== editor && blocks.indexOf(blk.tagName) === -1) blk = blk.parentNode;
    const frag = document.createElement("span"); frag.innerHTML = html;
    const nodes = [document.createElement("br")].concat(Array.from(frag.childNodes));
    let lastNode = nodes[nodes.length - 1];
    if (after && after.tagName === "BR" && (!blk || blk === editor || blk.contains(after))) nodes.forEach((x) => after.parentNode.insertBefore(x, after));
    else if (blk && blk !== editor) nodes.forEach((x) => blk.appendChild(x));
    else if (after) { nodes.shift(); nodes.forEach((x) => after.parentNode.insertBefore(x, after)); lastNode = nodes[nodes.length - 1] || lastNode; }
    else nodes.forEach((x) => editor.appendChild(x));
    return lastNode;
  }
  async function noteAiTranslate(html) {
    const cfg = getGroqCfg();
    if (!cfg.apiKey) { const e = new Error("NO_KEY"); e.code = "NO_KEY"; throw e; }
    const model = cfg.model || "openai/gpt-oss-120b";
    let payload = { model, temperature: 0.2, max_completion_tokens: 2000, messages: [{ role: "system", content: NOTE_TR_PROMPT }, { role: "user", content: html }] };
    if (/gpt-oss/i.test(model)) payload.reasoning_effort = "low";
    let res;
    for (let i = 0; i < 3; i++) {
      res = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + cfg.apiKey }, body: JSON.stringify(payload) });
      if (res.status === 400 && payload.reasoning_effort) { payload = { ...payload }; delete payload.reasoning_effort; continue; }
      if (res.status !== 429 || i === 2) break;
      await new Promise((r) => setTimeout(r, 4000));
    }
    if (res.status === 401) throw new Error("Groq key không hợp lệ — kiểm tra lại key.");
    if (!res.ok) throw new Error("AI lỗi (HTTP " + res.status + "), thử lại nhé.");
    const j = await res.json();
    const out = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    if (!out) throw new Error("AI không trả lời, thử lại nhé.");
    return noteCleanInline(out.replace(/^```(?:html)?\s*|\s*```$/g, "").replace(/^\s*["“]|["”]\s*$/g, ""));
  }
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const textToHtml = (s) => escHtml(s).replace(/\r?\n/g, "<br>");

  // Dán từ web: giữ định dạng (đậm, nghiêng, gạch chân, màu chữ, highlight, xuống dòng, danh sách, ảnh)
  // nhưng bỏ cỡ chữ / font / khung / nền của thẻ — để vẫn chỉnh tiếp được bằng thanh công cụ.
  function cleanPastedHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const out = document.createElement("div");
    const SKIP = /^(SCRIPT|STYLE|META|LINK|TITLE|BUTTON|INPUT|SELECT|TEXTAREA|SVG|NOSCRIPT|TEMPLATE|IFRAME|AUDIO|VIDEO|CANVAS|OBJECT)$/;
    const BLOCK = /^(P|DIV|LI|H[1-6]|TR|BLOCKQUOTE|SECTION|ARTICLE|HEADER|FOOTER|ASIDE|NAV|MAIN|FIGURE|FIGCAPTION|DT|DD|PRE|TABLE|UL|OL|DL|FORM|FIELDSET|DETAILS|SUMMARY)$/;
    const isGray = (c) => { const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/); if (!m) return /^(black|inherit|initial|currentcolor|#0{3,6})$/i.test(c.trim()); if (m[4] !== undefined && +m[4] < 0.2) return true; const [r, g, b] = [+m[1], +m[2], +m[3]]; return Math.max(r, g, b) - Math.min(r, g, b) < 30; };
    const isClearBg = (c) => { const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/); if (!m) return /transparent|none|initial|inherit|white|#fff/i.test(c); if (m[4] !== undefined && +m[4] < 0.2) return true; return +m[1] > 245 && +m[2] > 245 && +m[3] > 245; };
    const walk = (node, parent) => {
      node.childNodes.forEach((c) => {
        if (c.nodeType === 3) { const t = c.textContent.replace(/[\t\r\n ]+/g, " "); if (t) parent.appendChild(document.createTextNode(t)); return; }
        if (c.nodeType !== 1) return;
        const tag = c.tagName.toUpperCase();
        if (SKIP.test(tag) || c.getAttribute("aria-hidden") === "true") return;
        if (tag === "BR") { parent.appendChild(document.createElement("br")); return; }
        if (tag === "IMG") {
          const src = c.getAttribute("src") || "";
          if (/^(data:image\/|https?:)/i.test(src)) { const im = document.createElement("img"); im.src = src; im.style.width = Math.min(+c.getAttribute("width") || 260, 320) + "px"; parent.appendChild(im); }
          return;
        }
        const st = c.getAttribute("style") || "";
        const get = (p) => { const m = st.match(new RegExp("(?:^|;)\\s*" + p + "\\s*:\\s*([^;]+)", "i")); return m ? m[1].trim() : ""; };
        let host = parent;
        const block = BLOCK.test(tag);
        if (block && tag !== "UL" && tag !== "OL" && tag !== "TABLE") { const d = document.createElement("div"); if (tag === "LI") d.appendChild(document.createTextNode("• ")); parent.appendChild(d); host = d; }
        const fw = get("font-weight");
        if (/^(B|STRONG|H[1-6]|TH)$/.test(tag) || fw === "bold" || +fw >= 600) { const x = document.createElement("b"); host.appendChild(x); host = x; }
        if (/^(I|EM)$/.test(tag) || /italic/i.test(get("font-style"))) { const x = document.createElement("i"); host.appendChild(x); host = x; }
        if (tag === "U" || /underline/i.test(get("text-decoration") + get("text-decoration-line"))) { const x = document.createElement("u"); host.appendChild(x); host = x; }
        const col = get("color");
        const bg = !block ? (get("background-color") || get("background")) : "";
        if ((col && !isGray(col)) || (bg && !isClearBg(bg) && !/url\(|gradient/i.test(bg))) {
          const x = document.createElement("span");
          if (col && !isGray(col)) x.style.color = col;
          if (bg && !isClearBg(bg) && !/url\(|gradient/i.test(bg)) x.style.backgroundColor = bg;
          host.appendChild(x); host = x;
        }
        if (tag === "MARK") { const x = document.createElement("span"); x.style.backgroundColor = "#fde047"; host.appendChild(x); host = x; }
        walk(c, host);
        if (tag === "TD" || tag === "TH") host.appendChild(document.createTextNode(" "));
      });
    };
    walk(doc.body, out);
    out.querySelectorAll("div,b,i,u,span").forEach((el) => { if (!el.textContent.trim() && !el.querySelector("img,br")) el.remove(); });
    return out.innerHTML;
  }
  // Ảnh dán vào: thu nhỏ còn tối đa 1000px & nén JPEG để không làm đầy bộ nhớ trình duyệt
  function imageFileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * k), hh = Math.round(img.naturalHeight * k);
        const cv = document.createElement("canvas"); cv.width = w; cv.height = hh;
        const x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, hh); x.drawImage(img, 0, 0, w, hh);
        URL.revokeObjectURL(url);
        resolve({ src: cv.toDataURL("image/jpeg", 0.8), w });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Không đọc được ảnh")); };
      img.src = url;
    });
  }

  function NoteBox({ note, onChange, onDelete, ipaOn }) {
    const ce = React.createElement;
    const ref = useRef(null);
    const rootRef = useRef(null);
    const lastRange = useRef(null);
    const [focused, setFocused] = useState(false);
    const [selSize, setSelSize] = useState(null); // cỡ chữ của đoạn đang bôi đen (null = không bôi đen)
    const [msg, setMsg] = useState(null); // { text, tone }
    const [needKey, setNeedKey] = useState(false);
    const [keyInput, setKeyInput] = useState("");
    const [aiBusy, setAiBusy] = useState(false);
    const [trBusy, setTrBusy] = useState(false);
    const [lang, setLang] = useState(() => { try { return localStorage.getItem("night-notes-voice-lang") || "en"; } catch (e) { return "en"; } });
    const [rec, setRec] = useState(null); // null | "live" | "record" | "busy"
    const recRef = useRef(null);
    const [selImg, setSelImg] = useState(null);
    const [, force] = useState(0);
    useEffect(() => {
      if (ref.current) ref.current.innerHTML = note.html || "";
    }, []);
    useEffect(() => { try { localStorage.setItem("night-notes-voice-lang", lang); } catch (e) {} }, [lang]);
    useEffect(() => () => { const r = recRef.current; if (r) { r.stopping = true; try { r.stop(); } catch (e) {} } }, []);
    const flash = (text, tone = "info", ms = 3500) => { setMsg({ text, tone }); if (ms) setTimeout(() => setMsg((m) => (m && m.text === text ? null : m)), ms); };
    const save = () => {
      if (ref.current) onChange(note.id, { html: ref.current.innerHTML });
    };
    const inEditor = (r) => r && ref.current && ref.current.contains(r.commonAncestorContainer);
    // Nhớ vị trí con trỏ / vùng bôi đen trong ô (để mic & AI chèn đúng chỗ kể cả khi lỡ bấm ra ngoài)
    useEffect(() => {
      const onSel = () => {
        const s = window.getSelection();
        if (!s || !s.rangeCount) return;
        const r = s.getRangeAt(0);
        if (!inEditor(r)) return;
        lastRange.current = r.cloneRange();
        if (r.collapsed) { setSelSize(null); return; }
        let el = r.startContainer.nodeType === 3 ? r.startContainer.parentElement : r.startContainer;
        if (el === ref.current && el.childNodes[r.startOffset] && el.childNodes[r.startOffset].nodeType === 1) el = el.childNodes[r.startOffset];
        setSelSize(Math.round(parseFloat(getComputedStyle(el).fontSize) || note.size));
      };
      document.addEventListener("selectionchange", onSel);
      return () => document.removeEventListener("selectionchange", onSel);
    }, [note.size]);
    const restoreRange = () => {
      const s = window.getSelection();
      const cur0 = s && s.rangeCount ? s.getRangeAt(0).cloneRange() : null;
      if (ref.current && document.activeElement !== ref.current) ref.current.focus({ preventScroll: true });
      const cur = cur0;
      let r = cur && inEditor(cur) ? cur : lastRange.current;
      if (!r || !inEditor(r)) { r = document.createRange(); r.selectNodeContents(ref.current); r.collapse(false); }
      s.removeAllRanges(); s.addRange(r);
      return r;
    };
    const cmd = (c, v) => {
      try {
        document.execCommand("styleWithCSS", false, true);
      } catch (e) {
      }
      document.execCommand(c, false, v);
      save();
    };
    const keep = (e) => e.preventDefault();

    /* --- Cỡ chữ: có bôi đen → chỉ đổi phần bôi đen; không bôi đen → đổi cỡ chữ mặc định cả ô --- */
    const resizeSelection = (delta) => {
      const s = window.getSelection();
      if (!s || !s.rangeCount) return false;
      const r = s.getRangeAt(0);
      if (r.collapsed || !inEditor(r)) return false;
      const px = clampN((selSize || note.size) + delta, 8, 160);
      try { document.execCommand("styleWithCSS", false, false); } catch (e) {}
      document.execCommand("fontSize", false, "7");
      try { document.execCommand("styleWithCSS", false, true); } catch (e) {}
      const marks = [...ref.current.querySelectorAll('font[size="7"], span[style*="xxx-large"]')];
      const spans = marks.map((f) => {
        const sp = document.createElement("span");
        if (f.tagName === "FONT") { if (f.color) sp.style.color = f.color; while (f.firstChild) sp.appendChild(f.firstChild); }
        else { sp.setAttribute("style", f.getAttribute("style")); while (f.firstChild) sp.appendChild(f.firstChild); }
        sp.style.fontSize = px + "px";
        sp.querySelectorAll("[style]").forEach((x) => { x.style.fontSize = ""; if (!x.getAttribute("style")) x.removeAttribute("style"); });
        sp.querySelectorAll("font[size]").forEach((x) => x.removeAttribute("size"));
        f.replaceWith(sp);
        return sp;
      });
      if (spans.length) {
        const nr = document.createRange();
        nr.setStart(spans[0], 0);
        const last = spans[spans.length - 1];
        nr.setEnd(last, last.childNodes.length);
        s.removeAllRanges(); s.addRange(nr);
        lastRange.current = nr.cloneRange();
      }
      setSelSize(px);
      save();
      return true;
    };
    const changeSize = (delta) => {
      if (!resizeSelection(delta)) onChange(note.id, { size: clampN(note.size + delta, 10, 120) });
    };

    /* --- Chèn chữ / HTML tại vị trí đã nhớ, rồi bôi đen đoạn vừa chèn --- */
    const insertTextSelected = (text) => {
      if (!text) return;
      const r = restoreRange();
      r.deleteContents();
      const before = r.startContainer.nodeType === 3 ? r.startContainer.textContent.slice(0, r.startOffset) : "";
      const t = (before && !/\s$/.test(before) ? " " : "") + text;
      const node = document.createTextNode(t);
      r.insertNode(node);
      const nr = document.createRange();
      nr.setStart(node, t.length - text.length); nr.setEnd(node, t.length);
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(nr);
      lastRange.current = nr.cloneRange();
      save();
    };
    const insertFragmentAtCaret = (html) => {
      const r = restoreRange();
      r.deleteContents();
      const tmp = document.createElement("div"); tmp.innerHTML = html;
      const frag = document.createDocumentFragment(); let lastNode = null;
      while (tmp.firstChild) lastNode = frag.appendChild(tmp.firstChild);
      r.insertNode(frag);
      if (lastNode) { const nr = document.createRange(); nr.setStartAfter(lastNode); nr.collapse(true); const s = window.getSelection(); s.removeAllRanges(); s.addRange(nr); lastRange.current = nr.cloneRange(); }
      save();
    };

    /* --- Giọng nói → chữ --- */
    const stopVoice = () => { const r = recRef.current; if (r) { r.stopping = true; try { r.stop(); } catch (e) {} } };
    const startVoice = async () => {
      if (rec) { stopVoice(); return; }
      restoreRange();
      if (SpeechRec) {
        // Chrome / Edge / Safari: nhận diện trực tiếp, chữ hiện ngay khi nói
        const r = new SpeechRec();
        r.lang = lang === "vi" ? "vi-VN" : "en-US";
        r.continuous = true; r.interimResults = true;
        const live = document.createElement("span");
        live.style.color = "#94a3b8"; live.setAttribute("data-live", "1");
        const range = restoreRange(); range.deleteContents();
        const before = range.startContainer.nodeType === 3 ? range.startContainer.textContent.slice(0, range.startOffset) : "";
        const pad = before && !/\s$/.test(before) ? " " : "";
        range.insertNode(live);
        let finalText = "";
        r.onresult = (e) => {
          let interim = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const t = e.results[i][0].transcript;
            if (e.results[i].isFinal) finalText += (finalText && !/\s$/.test(finalText) ? " " : "") + t.trim();
            else interim += t;
          }
          live.textContent = pad + finalText + (interim ? (finalText ? " " : "") + interim : "");
        };
        r.onerror = (e) => {
          if (e.error === "not-allowed" || e.error === "service-not-allowed") { r.stopping = true; flash("Chưa cấp quyền micro — bấm cho phép micro rồi thử lại.", "error"); }
          else if (e.error === "network") { r.stopping = true; flash("Nhận diện giọng nói cần mạng internet.", "error"); }
        };
        r.onend = () => {
          if (!r.stopping) { try { r.start(); return; } catch (e) {} } // Chrome tự ngắt khi im lặng lâu → nghe tiếp
          recRef.current = null; setRec(null); window.dispatchEvent(new Event("night-dictation-end"));
          const txt = (pad + finalText).replace(/\s+$/, "");
          if (!live.parentNode) return;
          if (!finalText) { live.remove(); save(); return; }
          const node = document.createTextNode(txt);
          live.replaceWith(node);
          if (ref.current) ref.current.focus({ preventScroll: true });
          const nr = document.createRange(); nr.setStart(node, pad.length); nr.setEnd(node, txt.length);
          const s = window.getSelection(); s.removeAllRanges(); s.addRange(nr);
          lastRange.current = nr.cloneRange();
          save();
          flash("Đã chèn đoạn vừa nói (đang được bôi đen) — bấm ✨ AI xử lí lại nếu cần.", "ok", 5000);
        };
        recRef.current = r;
        try { r.start(); setRec("live"); window.dispatchEvent(new Event("night-dictation-start")); } catch (e) { live.remove(); flash("Không bật được micro.", "error"); }
        return;
      }
      // Trình duyệt không có nhận diện trực tiếp (vd Firefox) → ghi âm rồi gửi Groq Whisper (key chung của web)
      if (!getGroqCfg().apiKey) { setNeedKey(true); flash("Trình duyệt này cần Groq key để chuyển giọng nói thành chữ.", "error", 0); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream);
        const chunks = [];
        mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        mr.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          recRef.current = null; setRec("busy");
          try { const text = await groqTranscribe(new Blob(chunks, { type: mr.mimeType || "audio/webm" }), lang); insertTextSelected(text); if (text) flash("Đã chèn đoạn vừa nói — bấm ✨ AI xử lí lại nếu cần.", "ok", 5000); else flash("Không nghe rõ, thử lại nhé.", "error"); }
          catch (err) { flash(err.message, "error"); }
          setRec(null);
        };
        recRef.current = mr; mr.start(); setRec("record");
      } catch (e) { flash("Chưa cấp quyền micro — bấm cho phép micro rồi thử lại.", "error"); }
    };

    /* --- AI xử lí lại đoạn bôi đen --- */
    const runAi = async () => {
      if (aiBusy) return;
      const s = window.getSelection();
      let r = s && s.rangeCount ? s.getRangeAt(0) : null;
      if (!r || r.collapsed || !inEditor(r)) r = lastRange.current && !lastRange.current.collapsed && inEditor(lastRange.current) ? lastRange.current : null;
      if (!r) { flash("Bôi đen đoạn cần AI xử lí trước nhé.", "error"); return; }
      const text = r.toString().trim();
      if (!text) { flash("Đoạn bôi đen chưa có chữ.", "error"); return; }
      if (!getGroqCfg().apiKey) { setNeedKey(true); return; }
      const saved = r.cloneRange();
      setSelImg(null);
      setAiBusy(true); flash("✨ AI đang xử lí…", "info", 0);
      try {
        const out = await noteAiRewrite(text);
        if (ref.current) ref.current.focus({ preventScroll: true });
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(saved);
        document.execCommand("insertHTML", false, textToHtml(out)); // dùng insertHTML để Cmd/Ctrl+Z hoàn tác được
        save();
        flash("Xong! Không ưng thì bấm Ctrl+Z (Cmd+Z) để hoàn tác.", "ok", 5000);
      } catch (e) {
        if (e.code === "NO_KEY") setNeedKey(true); else flash(e.message, "error");
      }
      setAiBusy(false);
    };
    /* --- Dịch đoạn bôi đen -> 1 dòng tiếng Việt ngay dưới, giữ định dạng --- */
    const runTranslate = async () => {
      if (trBusy) return;
      const s = window.getSelection();
      let r = s && s.rangeCount ? s.getRangeAt(0) : null;
      if (!r || r.collapsed || !inEditor(r)) r = lastRange.current && !lastRange.current.collapsed && inEditor(lastRange.current) ? lastRange.current : null;
      if (!r) { flash("Bôi đen câu / cụm cần dịch trước nhé.", "error"); return; }
      if (!r.toString().trim()) { flash("Đoạn bôi đen chưa có chữ.", "error"); return; }
      if (!getGroqCfg().apiKey) { setNeedKey(true); return; }
      const saved = r.cloneRange();
      const src = noteSelectionHtml(saved, ref.current);
      setTrBusy(true); flash("🌐 Đang dịch…", "info", 0);
      try {
        const out = await noteAiTranslate(src);
        if (!out) throw new Error("AI không trả lời, thử lại nhé.");
        const last = noteInsertBelowLine(ref.current, saved, out);
        try { const nr = document.createRange(); nr.setStartAfter(last); nr.collapse(true); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(nr); lastRange.current = nr.cloneRange(); } catch (e) {}
        save();
        flash("Đã chèn bản dịch ngay dưới dòng.", "ok", 3500);
      } catch (e) {
        if (e.code === "NO_KEY") setNeedKey(true); else flash(e.message, "error");
      }
      setTrBusy(false);
    };

    /* --- Dán: ảnh → chèn ảnh (chỉnh cỡ được); HTML từ web → giữ định dạng nhưng vẫn chỉnh được --- */
    const onPaste = async (e) => {
      const cd = e.clipboardData;
      if (!cd) return;
      const files = [...(cd.files || [])].filter((f) => /^image\//.test(f.type));
      if (files.length) {
        e.preventDefault();
        lastRange.current = window.getSelection().rangeCount ? window.getSelection().getRangeAt(0).cloneRange() : lastRange.current;
        for (const f of files) {
          try {
            const { src, w } = await imageFileToDataUrl(f);
            const maxW = ref.current ? ref.current.clientWidth - 28 : 300;
            insertFragmentAtCaret(`<img src="${src}" style="width:${Math.min(w, maxW, 320)}px">`);
          } catch (err) { flash(err.message, "error"); }
        }
        return;
      }
      const html = cd.getData("text/html");
      if (html) {
        e.preventDefault();
        insertFragmentAtCaret(cleanPastedHtml(html));
        return;
      }
      const text = cd.getData("text/plain");
      if (text) { e.preventDefault(); insertFragmentAtCaret(textToHtml(text)); }
    };

    /* --- Ảnh trong ô: bấm vào ảnh để chọn, kéo góc để đổi cỡ --- */
    const onEditorClick = (e) => {
      if (e.target && e.target.tagName === "IMG") setSelImg(e.target);
      else if (selImg) setSelImg(null);
    };
    useEffect(() => {
      if (!selImg) return;
      const off = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) setSelImg(null); };
      const sc = () => force((n) => n + 1);
      document.addEventListener("pointerdown", off);
      const ed = ref.current; ed && ed.addEventListener("scroll", sc);
      return () => { document.removeEventListener("pointerdown", off); ed && ed.removeEventListener("scroll", sc); };
    }, [selImg]);
    const imgBox = selImg && selImg.isConnected && rootRef.current ? (() => {
      const a = selImg.getBoundingClientRect(), b = rootRef.current.getBoundingClientRect(), v = ref.current.getBoundingClientRect();
      // chỉ vẽ khung chọn trong phần ô đang nhìn thấy (ảnh có thể bị cuộn khuất bên trong ô)
      const L = Math.max(a.left, v.left), T = Math.max(a.top, v.top), R = Math.min(a.right, v.right), B = Math.min(a.bottom, v.bottom);
      if (R - L < 30 || B - T < 30) return null;
      return { left: L - b.left, top: T - b.top, width: R - L, height: B - T };
    })() : null;
    const startImgResize = (e) => {
      e.preventDefault(); e.stopPropagation();
      const sx = e.clientX, w0 = selImg.getBoundingClientRect().width;
      const maxW = ref.current ? ref.current.clientWidth - 24 : 2000;
      const move = (ev) => { selImg.style.width = clampN(Math.round(w0 + ev.clientX - sx), 40, Math.max(60, maxW)) + "px"; selImg.style.height = "auto"; force((n) => n + 1); };
      const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); save(); };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
    const setImgPct = (p) => { if (!selImg || !ref.current) return; selImg.style.width = Math.round((ref.current.clientWidth - 28) * p) + "px"; selImg.style.height = "auto"; force((n) => n + 1); save(); };
    const delImg = () => { if (selImg) { selImg.remove(); setSelImg(null); save(); } };

    const startDrag = (e, mode) => {
      e.preventDefault();
      e.stopPropagation();
      const sx = e.clientX, sy = e.clientY;
      const o = { x: note.x, y: note.y, w: note.w, h: note.h };
      const move = (ev) => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (mode === "move") onChange(note.id, { x: Math.max(0, o.x + dx), y: Math.max(0, o.y + dy) });
        else onChange(note.id, { w: Math.max(160, o.w + dx), h: Math.max(70, o.h + dy) });
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key === "=" || e.key === "+") {
          e.preventDefault();
          changeSize(2);
        } else if (e.key === "-" || e.key === "_") {
          e.preventDefault();
          changeSize(-2);
        }
      }
      if (selImg && (e.key === "Backspace" || e.key === "Delete")) { e.preventDefault(); delImg(); }
    };
    const onInput = () => {
      if (selImg) setSelImg(null);
      if (ipaOn) expandIpaAtCaret();
      save();
    };
    const Btn = ({ title, onClick, children, className = "", disabled }) => ce(
      "button",
      {
        type: "button",
        title,
        disabled,
        onMouseDown: keep,
        onClick,
        className: `flex h-7 min-w-[1.75rem] items-center justify-center rounded-lg px-1.5 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50 ${className}`
      },
      children
    );
    const Sep = () => ce("span", { className: "mx-1 h-5 w-px bg-slate-200" });
    const recording = rec === "live" || rec === "record";
    const toneCls = { info: "bg-slate-800 text-white", ok: "bg-emerald-600 text-white", error: "bg-rose-600 text-white" };
    return ce("div", { ref: rootRef, style: { position: "absolute", left: note.x, top: note.y, width: note.w, zIndex: focused || recording || needKey ? 36 : 35 } },
      focused && ce("div", { className: "absolute bottom-full left-0 mb-2 flex flex-wrap items-center gap-0.5 rounded-xl border border-slate-200 bg-white p-1 shadow-floating", style: { width: "max-content", maxWidth: "min(94vw, 640px)" } },
        ce(Btn, { title: "In đậm (Cmd+B)", onClick: () => cmd("bold") }, ce("b", null, "B")),
        ce(Btn, { title: "In nghiêng (Cmd+I)", onClick: () => cmd("italic") }, ce("i", { className: "font-serif" }, "I")),
        ce(Btn, { title: "Gạch chân (Cmd+U)", onClick: () => cmd("underline") }, ce("u", null, "U")),
        ce(Sep),
        NOTE_COLORS.map((c) => ce("button", { key: c, type: "button", title: "Màu chữ", onMouseDown: keep, onClick: () => cmd("foreColor", c), className: "mx-0.5 h-5 w-5 rounded-full ring-2 ring-white", style: { background: c, boxShadow: "0 0 0 1px #cbd5e1" } })),
        ce(Btn, { title: "Tô nền chữ (highlight)", onClick: () => cmd("hiliteColor", "#fde047") }, ce("span", { className: "rounded bg-yellow-300 px-1 text-xs font-bold" }, "ab")),
        ce(Btn, { title: "Bỏ định dạng", onClick: () => cmd("removeFormat") }, ce("span", { className: "text-xs font-semibold" }, "T", ce("sub", null, "×"))),
        ce(Sep),
        ce(Btn, { title: selSize ? "Giảm cỡ phần đang bôi đen (Cmd −)" : "Giảm cỡ chữ cả ô (Cmd −) — bôi đen để chỉ đổi phần đó", onClick: () => changeSize(-2) }, "A−"),
        ce("span", { className: `w-9 text-center text-xs tabular-nums ${selSize ? "font-bold text-indigo-600" : "text-slate-400"}`, title: selSize ? "Cỡ chữ phần đang bôi đen" : "Cỡ chữ mặc định của ô" }, selSize || note.size),
        ce(Btn, { title: selSize ? "Tăng cỡ phần đang bôi đen (Cmd +)" : "Tăng cỡ chữ cả ô (Cmd +) — bôi đen để chỉ đổi phần đó", onClick: () => changeSize(2) }, "A+"),
        ce(Sep),
        NOTE_BGS.map((c) => ce("button", { key: c, type: "button", title: "Màu nền ô", onMouseDown: keep, onClick: () => onChange(note.id, { bg: c }), className: "mx-0.5 h-5 w-5 rounded-md", style: { background: c, boxShadow: "0 0 0 1px #cbd5e1" } })),
        ce("div", { className: "h-0 basis-full" }), // hàng 2: giọng nói & AI
        ce(Btn, { title: recording ? "Dừng ghi giọng nói" : "Nói để nhập chữ (giọng nói → chữ)", onClick: startVoice, disabled: rec === "busy", className: recording ? "bg-rose-500 text-white hover:bg-rose-600" : "" }, recording ? "■ Dừng" : rec === "busy" ? "⏳" : "🎤 Nói"),
        ce(Btn, { title: "Đổi ngôn ngữ nhận diện giọng nói", onClick: () => setLang(lang === "en" ? "vi" : "en"), disabled: recording, className: "text-[11px] font-bold" }, lang === "en" ? "🇬🇧 EN" : "🇻🇳 VI"),
        ce(Btn, { title: "Bôi đen đoạn chữ rồi bấm: AI sửa lặp từ, nhận diện sai, thêm dấu câu — không sửa quá tay", onClick: runAi, disabled: aiBusy, className: "font-semibold text-indigo-700" }, aiBusy ? "⏳ Đang xử lí…" : "✨ AI xử lí lại"),
        ce(Btn, { title: "Bôi đen câu / cụm rồi bấm: dịch sang tiếng Việt, chèn 1 dòng ngay dưới, giữ nguyên định dạng (chữ đỏ → nghĩa cũng đỏ)", onClick: runTranslate, disabled: trBusy, className: "font-semibold text-emerald-700" }, trBusy ? "⏳ Đang dịch…" : "🌐 Dịch")
      ),
      ce("div", { className: "flex flex-col overflow-hidden rounded-2xl border-2 shadow-floating", style: { height: note.h, background: note.bg, borderColor: recording ? "#f43f5e" : focused ? "#4338CA" : "#e2e8f0" } },
        ce("div", { onPointerDown: (e) => startDrag(e, "move"), className: "flex h-6 flex-shrink-0 cursor-move items-center justify-between bg-slate-900/5 px-2", style: { touchAction: "none" } },
          recording
            ? ce("button", { type: "button", onPointerDown: (e) => e.stopPropagation(), onMouseDown: keep, onClick: stopVoice, className: "flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-rose-600" }, ce("span", { className: "h-2 w-2 animate-pulse rounded-full bg-rose-500" }), rec === "live" ? "ĐANG NGHE (" + lang.toUpperCase() + ") — BẤM ĐỂ DỪNG" : "ĐANG GHI ÂM — BẤM ĐỂ DỪNG")
            : ce("span", { className: "text-[10px] font-bold tracking-widest text-slate-400" }, rec === "busy" ? "⏳ ĐANG CHUYỂN GIỌNG NÓI THÀNH CHỮ…" : "⋮⋮ KÉO ĐỂ DI CHUYỂN"),
          ce("button", { type: "button", onPointerDown: (e) => e.stopPropagation(), onClick: () => { stopVoice(); onDelete(note.id); }, className: "text-xs font-bold text-slate-400 hover:text-rose-500", title: "Xóa ô này" }, "✕")
        ),
        ce("div", {
          ref,
          contentEditable: true,
          suppressContentEditableWarning: true,
          spellCheck: false,
          onFocus: () => setFocused(true),
          onBlur: () => {
            setFocused(false);
            save();
          },
          onInput,
          onKeyDown,
          onPaste,
          onClick: onEditorClick,
          className: "night-note-ed flex-1 overflow-auto px-3 py-2 leading-snug text-slate-900 outline-none",
          style: { fontSize: note.size, fontFamily: "'Plus Jakarta Sans', 'Segoe UI', 'Arial Unicode MS', sans-serif" }
        })
      ),
      imgBox && ce(React.Fragment, null,
        ce("div", { style: { position: "absolute", left: imgBox.left - 2, top: imgBox.top - 2, width: imgBox.width + 4, height: imgBox.height + 4, border: "2px solid #4338ca", borderRadius: 6, pointerEvents: "none" } }),
        ce("div", { className: "flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold shadow-floating", style: { position: "absolute", left: imgBox.left, top: imgBox.top + 4 } },
          [["25%", 0.25], ["50%", 0.5], ["100%", 1]].map(([l, p]) => ce("button", { key: l, type: "button", onMouseDown: keep, onClick: () => setImgPct(p), className: "rounded-md px-1.5 py-0.5 text-slate-600 hover:bg-slate-100" }, l)),
          ce("button", { type: "button", onMouseDown: keep, onClick: delImg, title: "Xóa ảnh", className: "rounded-md px-1.5 py-0.5 text-rose-500 hover:bg-rose-50" }, "🗑")),
        ce("div", { onPointerDown: startImgResize, title: "Kéo để đổi cỡ ảnh", style: { position: "absolute", left: imgBox.left + imgBox.width - 7, top: imgBox.top + imgBox.height - 7, width: 14, height: 14, background: "#4338ca", border: "2px solid #fff", borderRadius: 4, cursor: "nwse-resize", touchAction: "none", boxShadow: "0 1px 3px rgba(0,0,0,.3)" } })
      ),
      (msg || needKey) && ce("div", { className: "absolute left-0 top-full mt-2 w-full space-y-1.5", style: { minWidth: 240 } },
        msg && ce("p", { className: `rounded-xl px-3 py-1.5 text-xs font-semibold shadow-floating ${toneCls[msg.tone] || toneCls.info}` }, msg.text),
        needKey && ce("div", { className: "rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 shadow-floating" },
          ce("p", { className: "mb-1 font-bold text-slate-800" }, "🔑 Cần Groq API key (dùng chung với cả web)"),
          ce("p", { className: "mb-2" }, "Key đã lưu ở trang Speaking AI / Writing sẽ tự dùng được ở đây. Chưa có thì lấy miễn phí tại ", ce("a", { href: "https://console.groq.com/keys", target: "_blank", rel: "noopener", className: "font-semibold text-indigo-600 underline" }, "console.groq.com/keys"), "."),
          ce("div", { className: "flex gap-1.5" },
            ce("input", { type: "password", value: keyInput, onChange: (e) => setKeyInput(e.target.value), placeholder: "gsk_...", className: "min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-indigo-400" }),
            ce("button", { type: "button", onClick: () => { if (!keyInput.trim()) return; saveGroqKey(keyInput.trim()); setKeyInput(""); setNeedKey(false); setMsg(null); flash("Đã lưu key — bôi đen lại đoạn chữ rồi bấm ✨ AI xử lí lại.", "ok", 5000); }, className: "rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white" }, "Lưu"),
            ce("button", { type: "button", onClick: () => { setNeedKey(false); setMsg(null); }, className: "rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100" }, "✕")))
      ),
      ce("div", { onPointerDown: (e) => startDrag(e, "resize"), title: "Kéo để đổi kích thước", className: "absolute -bottom-1 -right-1 h-5 w-5 cursor-nwse-resize rounded-br-2xl", style: { touchAction: "none" } },
        ce("svg", { viewBox: "0 0 20 20", className: "h-5 w-5 text-slate-400" }, ce("path", { d: "M18 8v10H8M18 13v5h-5", stroke: "currentColor", strokeWidth: "2", fill: "none", strokeLinecap: "round" })))
    );
  }
  function IpaCheatSheet({ onClose }) {
    return /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 p-4", onClick: onClose }, /* @__PURE__ */ React.createElement("div", { className: "max-h-[85vh] w-full max-w-2xl overflow-auto rounded-3xl bg-white p-6 shadow-floating", onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { className: "mb-4 flex items-center justify-between" }, /* @__PURE__ */ React.createElement("p", { className: "text-lg font-extrabold text-slate-900" }, "⌨️ Bảng gõ tắt IPA"), /* @__PURE__ */ React.createElement("button", { onClick: onClose, className: "rounded-full px-3 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100" }, "Đóng ✕")), /* @__PURE__ */ React.createElement("p", { className: "mb-4 text-sm text-slate-500" }, "Trong ô ghi chú, gõ ", /* @__PURE__ */ React.createElement("b", { className: "text-primary" }, "/"), " + mã → tự đổi thành ký hiệu. Ví dụ gõ ", /* @__PURE__ */ React.createElement("code", { className: "rounded bg-slate-100 px-1" }, "/ch/i:z"), " ra ", /* @__PURE__ */ React.createElement("b", null, "tʃiːz"), ". Mã có phân biệt chữ ", /* @__PURE__ */ React.createElement("b", null, "hoa/thường"), " (/I = ɪ, /O = ɒ, /U = ʊ). Các âm bàn phím có sẵn (p, b, t, d, k, g, f, v, s, z, h, m, n, l, r, w, j, e) gõ bình thường."), IPA_GROUPS.map((g) => /* @__PURE__ */ React.createElement("div", { key: g.label, className: "mb-4" }, /* @__PURE__ */ React.createElement("p", { className: "mb-2 text-xs font-bold uppercase tracking-wide text-primary" }, g.label), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2 sm:grid-cols-4" }, g.items.map(([c, s, ex]) => /* @__PURE__ */ React.createElement("div", { key: c, className: "rounded-2xl border border-slate-100 bg-slate-50 p-2" }, /* @__PURE__ */ React.createElement("p", { className: "flex items-baseline justify-between" }, /* @__PURE__ */ React.createElement("code", { className: "text-sm font-bold text-slate-700" }, "/", c === "/" ? "/" : c), /* @__PURE__ */ React.createElement("span", { className: "font-serif text-xl font-bold text-primary" }, s)), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-400" }, ex)))))), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400" }, "Mẹo: nếu viết “he/she” mà bị đổi thành ký hiệu, gõ “he//she” hoặc tắt Gõ tắt IPA trong menu ✏️.")));
  }
  function NotesLayer({ lessonId }) {
    const KEY = `night-notes-${lessonId}`;
    // Ghi chú chỉ sống trong tab đang mở (sessionStorage): tải lại trang vẫn còn, đóng tab là mất.
    const [notes, setNotes] = useState(() => {
      try { localStorage.removeItem(KEY); } catch (e) {}
      if (NVP.notes) return [];
      try {
        return JSON.parse(sessionStorage.getItem(KEY)) || [];
      } catch (e) {
        return [];
      }
    });
    const [open, setOpen] = useState(false);
    const [hidden, setHidden] = useState(false);
    const [sheet, setSheet] = useState(false);
    const [ipaOn, setIpaOn] = useState(() => {
      try {
        return localStorage.getItem("night-notes-ipa") !== "off";
      } catch (e) {
        return true;
      }
    });
    const [confirmClear, setConfirmClear] = useState(false);
    const [storeFull, setStoreFull] = useState(false);
    useEffect(() => {
      try {
        sessionStorage.setItem(KEY, JSON.stringify(notes));
        setStoreFull(false);
      } catch (e) {
        setStoreFull(true);
      }
    }, [notes]);
    /* Ghi chú dùng chung giáo viên ↔ học sinh (lessonNotes trên Firebase), cập nhật theo thời gian thực */
    const ch = NVP.notes || null;
    const editingRef = useRef({}), fromRemote = useRef(false), ready = useRef(false);
    useEffect(() => {
      if (!ch) return;
      return ch.subscribe((remote, meta) => {
        const mine = meta && meta.by === ch.me;
        setNotes((local) => {
          ready.current = true;
          if (mine && meta.updatedAt && Date.now() - meta.updatedAt < 3000) return local;
          const now = Date.now(), keep = {};
          local.forEach((n) => { if (editingRef.current[n.id] && now - editingRef.current[n.id] < 2500) keep[n.id] = n; });
          fromRemote.current = true;
          const ids = new Set(remote.map((n) => n.id));
          return remote.map((n) => keep[n.id] || n).concat(Object.values(keep).filter((n) => !ids.has(n.id)));
        });
      });
    }, []);
    useEffect(() => {
      if (!ch || !ready.current) return;
      if (fromRemote.current) { fromRemote.current = false; return; }
      ch.save(notes);
    }, [notes]);
    useEffect(() => {
      try {
        localStorage.setItem("night-notes-ipa", ipaOn ? "on" : "off");
      } catch (e) {
      }
    }, [ipaOn]);
    const update = (id, patch) => { editingRef.current[id] = Date.now(); setNotes((ns) => ns.map((n) => n.id === id ? { ...n, ...patch } : n)); };
    const remove = (id) => setNotes((ns) => ns.filter((n) => n.id !== id));
    const add = () => {
      const w = Math.min(380, window.innerWidth - 40);
      setNotes((ns) => [...ns, {
        id: Date.now().toString(36),
        html: "",
        size: 20,
        bg: "#fef9c3",
        w,
        h: 160,
        x: Math.max(10, (document.documentElement.clientWidth - w) / 2 + ns.length % 4 * 24),
        y: window.scrollY + 140 + ns.length % 4 * 24
      }]);
      setHidden(false);
      setOpen(false);
    };
    const Item = ({ onClick, children, danger }) => /* @__PURE__ */ React.createElement("button", { onClick, className: `w-full rounded-xl px-3 py-2 text-left text-sm font-semibold ${danger ? "text-rose-600 hover:bg-rose-50" : "text-slate-700 hover:bg-slate-100"}` }, children);
    return /* @__PURE__ */ React.createElement(React.Fragment, null, !hidden && notes.map((n) => /* @__PURE__ */ React.createElement(NoteBox, { key: n.id, note: n, onChange: update, onDelete: remove, ipaOn })), sheet && /* @__PURE__ */ React.createElement(IpaCheatSheet, { onClose: () => setSheet(false) }), /* @__PURE__ */ React.createElement("div", { className: "night-fab fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-2" }, storeFull && /* @__PURE__ */ React.createElement("p", { className: "max-w-xs rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white shadow-floating" }, "⚠️ Bộ nhớ trình duyệt đã đầy — ghi chú mới chưa được lưu. Xóa bớt ảnh hoặc thu nhỏ ảnh trong ghi chú."), open && /* @__PURE__ */ React.createElement("div", { className: "w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-floating" }, /* @__PURE__ */ React.createElement(Item, { onClick: add }, "＋ Thêm ô ghi chú"), /* @__PURE__ */ React.createElement(Item, { onClick: () => {
      setSheet(true);
      setOpen(false);
    } }, "⌨️ Bảng gõ tắt IPA"), /* @__PURE__ */ React.createElement(Item, { onClick: () => setIpaOn(!ipaOn) }, ipaOn ? "✅" : "⬜", " Gõ tắt IPA (/d3 → dʒ)"), notes.length > 0 && /* @__PURE__ */ React.createElement(Item, { onClick: () => setHidden(!hidden) }, hidden ? "👁 Hiện" : "🙈 Ẩn", " ghi chú (", notes.length, ")"), notes.length > 0 && /* @__PURE__ */ React.createElement(Item, { danger: true, onClick: () => {
      if (confirmClear) {
        setNotes([]);
        setConfirmClear(false);
        setOpen(false);
      } else setConfirmClear(true);
    } }, "🗑 ", confirmClear ? "Bấm lần nữa để xóa hết" : "Xóa tất cả ghi chú")), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => {
          setOpen(!open);
          setConfirmClear(false);
        },
        title: "Ghi chú khi giảng",
        className: "flex h-12 w-12 items-center justify-center rounded-full bg-primary text-xl text-white shadow-premium transition hover:bg-primary-dark"
      },
      open ? "✕" : "✏️"
    )));
  }
  // **đậm** và *nghiêng* — hỗ trợ lồng nhau (*câu có **từ đậm** bên trong*, ***on** foot*)
  function rich(text) {
    if (!text) return null;
    const s = String(text);
    if (s.indexOf("*") < 0) return s;
    const root = { tag: null, kids: [] };
    const stack = [root];
    let buf = "", key = 0;
    const flush = () => { if (buf) { stack[stack.length - 1].kids.push(buf); buf = ""; } };
    const open = (tag) => { flush(); const n = { tag, kids: [] }; stack[stack.length - 1].kids.push(n); stack.push(n); };
    const close = () => { flush(); stack.pop(); };
    const top = () => stack[stack.length - 1].tag;
    for (let i = 0; i < s.length; ) {
      if (s[i] !== "*") { buf += s[i++]; continue; }
      let j = i; while (j < s.length && s[j] === "*") j++;
      let n = j - i;
      const prev = i > 0 ? s[i - 1] : " ", next = j < s.length ? s[j] : " ";
      const closing = !/\s/.test(prev) && !/[\p{L}\p{N}]/u.test(next);
      if (closing) {
        while (n > 0 && stack.length > 1) {
          if (top() === "b" && n >= 2) { close(); n -= 2; }
          else if (top() === "i" && n !== 2) { close(); n -= 1; }
          else break;
        }
      }
      while (n > 0) {
        if (n >= 3) { open("i"); open("b"); n -= 3; }
        else if (n === 2) { open("b"); n -= 2; }
        else { open("i"); n -= 1; }
      }
      i = j;
    }
    flush();
    const render = (node) => node.kids.map((k) => typeof k === "string" ? React.createElement(React.Fragment, { key: key++ }, k)
      : React.createElement(k.tag, k.tag === "b" ? { key: key++, className: "font-bold text-primary" } : { key: key++ }, render(k)));
    return render(root);
  }

  const NV_FORM = ["bg-emerald-50 text-emerald-700", "bg-pink-50 text-pink-700", "bg-primary-light text-primary"];
  /* Ngữ pháp (tiếng Anh): trái = "tờ công thức" (cấu trúc · cách dùng · mẹo), phải = câu mẫu đánh số + dấu hiệu + lỗi hay gặp */
  function GrammarBlock({ index, name, forms = [], uses = [], examples = [], signals, note, wrong = [], tone = 0 }) {
    const c = NV_STEP[tone % NV_STEP.length];
    const [vi, setVi] = useState(false);
    const [open, setOpen] = useState({});
    const splitUse = (u) => { const t = String(u); const k = t.indexOf(":"); return k > 0 && k < 60 ? [t.slice(0, k), t.slice(k + 1).trim()] : [null, t]; };
    const sig = signals ? String(signals).split(/\s*[,·]\s*/).filter(Boolean) : [];
    const [title, sub] = String(name || "").split(/\s+[—–-]\s+/);
    const FORM_C = ["bg-emerald-500", "bg-rose-500", "bg-sky-500", "bg-amber-500", "bg-violet-500"];
    return h("div", { className: "overflow-hidden rounded-[30px] bg-white shadow-floating" },
      h("div", { className: `relative overflow-hidden px-5 py-4 sm:px-6 ${c.solid}` },
        h("span", { "aria-hidden": "true", className: "pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" }),
        h("div", { className: "relative flex items-center gap-3" },
          h("span", { className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-base font-black" }, index),
          h("div", { className: "min-w-0" },
            h("h3", { className: "text-xl font-black leading-tight sm:text-2xl" }, title),
            sub && h("p", { className: "text-sm font-semibold opacity-80" }, sub)))),
      h("div", { className: "grid gap-5 p-4 sm:p-6 lg:grid-cols-5" },
        h("div", { className: "space-y-3 lg:col-span-2" },
          forms.length > 0 && h("div", { className: `rounded-[24px] border-2 p-4 ${c.tint}`, style: { borderColor: "rgba(0,0,0,.05)" } },
            h("p", { className: `mb-3 text-[11px] font-extrabold uppercase tracking-[0.2em] ${c.text}` }, "📐 Cấu trúc"),
            h("div", { className: "space-y-2" }, forms.map((f, i) => h("div", { key: i, className: "rounded-2xl bg-white p-3 shadow-sm" },
              h("span", { className: `inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-white ${FORM_C[i % FORM_C.length]}` }, f.label),
              h("p", { className: "mt-1.5 text-[15px] font-bold leading-snug text-ink sm:text-base" }, rich(f.pattern)))))),
          note && h("div", { className: "rounded-[20px] border-l-4 border-amber-400 bg-amber-50 p-3.5 text-sm leading-relaxed text-amber-950" }, "💡 ", rich(note))),
        h("div", { className: "space-y-3 lg:col-span-3" },
          sig.length > 0 && h("div", { className: "rounded-[20px] bg-panel p-3" },
            h("p", { className: "mb-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-slate-500" }, "🔎 Dấu hiệu nhận biết"),
            h("div", { className: "flex flex-wrap gap-1.5" }, sig.map((t, i) => h("span", { key: i, className: `rounded-full bg-white px-3 py-1 text-[13px] font-bold shadow-sm ${c.text}` }, rich(t))))),
          examples.length > 0 && h("div", null,
            h("div", { className: "mb-2 flex items-center justify-between" },
              h("p", { className: "text-[11px] font-extrabold uppercase tracking-[0.2em] text-slate-500" }, "🗣 Câu mẫu · bấm câu để xem nghĩa"),
              examples.some((e) => e.vi) && h("button", { onClick: () => { setVi(!vi); setOpen({}); }, className: "rounded-full bg-panel px-3 py-1 text-[11px] font-bold text-slate-500 hover:text-ink" }, vi ? "Ẩn hết nghĩa" : "Hiện hết nghĩa")),
            h("div", { className: "space-y-2" }, examples.map((e, i) => {
              const show = vi || open[i];
              return h("div", { key: i, onClick: () => e.vi && setOpen({ ...open, [i]: !open[i] }), className: `flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 transition ${show ? "border-transparent " + c.tint : "border-slate-100 bg-white hover:border-slate-200"}` },
                h("span", { className: `mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${c.solid}` }, i + 1),
                h("div", { className: "min-w-0 flex-1" },
                  h("p", { className: "text-[15px] font-semibold leading-snug text-slate-800 sm:text-base" }, rich(e.en)),
                  e.vi && show && h("p", { className: "mt-1 text-[13px] text-slate-500" }, e.vi)),
                h("span", { onClick: (ev) => ev.stopPropagation() }, h(SpeakButton, { text: String(e.en).replace(/\*/g, ""), rate: 0.85 })));
            }))),
          uses.length > 0 && h("div", { className: "rounded-[24px] bg-panel p-4" },
            h("p", { className: "mb-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-slate-500" }, "🎯 Dùng khi nào"),
            h("ul", { className: "space-y-2" }, uses.map((u, i) => {
              const [lab, rest] = splitUse(u);
              return h("li", { key: i, className: "flex gap-2 text-sm leading-relaxed text-slate-700" },
                h("span", { className: `mt-2 h-2 w-2 shrink-0 rounded-full ${c.bar}` }),
                h("span", null, lab && h("b", { className: "text-ink" }, rich(lab), ": "), rich(rest)));
            }))),
          wrong.length > 0 && h("div", { className: "space-y-2" },
            h("p", { className: "text-[11px] font-extrabold uppercase tracking-[0.2em] text-slate-500" }, "⚠️ Lỗi hay gặp"),
            wrong.map((w, i) => h("div", { key: i, className: "rounded-2xl bg-rose-50 p-3 text-sm" },
              h("p", null, "❌ ", h("span", { className: "text-rose-600 line-through decoration-rose-300" }, rich(w.bad))),
              h("p", { className: "mt-0.5" }, "✅ ", h("span", { className: "font-semibold text-emerald-700" }, rich(w.good))),
              w.why && h("p", { className: "mt-1 text-xs text-slate-600" }, rich(w.why))))))));
  }
  function GrammarTabs({ points = [] }) {
    const [i, setI] = useState(0);
    const [all, setAll] = useState(false);
    if (points.length < 2) return h("div", null, points.map((g, k) => h(GrammarBlock, { key: k, index: k + 1, tone: k, ...g })));
    return h("div", { className: "space-y-4" },
      h("div", { className: "flex flex-wrap items-center gap-2" },
        !all && points.map((g, k) => h("button", { key: k, onClick: () => setI(k), className: `flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-extrabold transition ${k === i ? NV_STEP[k % NV_STEP.length].solid + " shadow" : "bg-white text-slate-500 hover:text-ink"}` },
          h("span", { className: `flex h-7 w-7 items-center justify-center rounded-full text-xs ${k === i ? "bg-white/30" : "bg-panel"}` }, k + 1), String(g.name || "").split(/\s+[—–-]\s+/)[0])),
        h("button", { onClick: () => setAll(!all), className: "ml-auto rounded-full bg-white px-3 py-2 text-xs font-bold text-slate-500 hover:text-ink" }, all ? "Xem từng phần" : "Xem tất cả")),
      all ? h("div", { className: "space-y-5" }, points.map((g, k) => h(GrammarBlock, { key: k, index: k + 1, tone: k, ...g })))
        : h(GrammarBlock, { key: i, index: i + 1, tone: i, ...points[i] }));
  }
  function ChoiceQuiz({ items = [], pkey }) {
    const [picked, setPicked0] = useState(() => (pkey ? NVP.get(pkey, {}) : {}));
    const setPicked = (n) => { setPicked0(n); if (pkey) NVP.set(pkey, n); };
    useNvpRemote(() => { if (pkey) setPicked0(NVP.get(pkey, {})); });
    const answered = Object.keys(picked).length;
    const correct = items.filter((it, i) => picked[i] === it.answer).length;
    return /* @__PURE__ */ React.createElement("div", { className: `grid gap-4 ${items.length >= 4 && !items.some((x) => x.img) ? "lg:grid-cols-2" : ""}` }, items.map((it, i) => {
      const p = picked[i];
      return /* @__PURE__ */ React.createElement("div", { key: i, className: "rounded-3xl border border-slate-200 bg-white p-5 shadow-floating" }, /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800" }, /* @__PURE__ */ React.createElement("span", { className: "mr-2 text-primary" }, i + 1, "."), rich(it.q)), it.img && React.createElement("img", { src: it.img, alt: "", loading: "lazy", className: "mt-3 w-full max-w-xl rounded-2xl border border-slate-100" }), /* @__PURE__ */ React.createElement("div", { className: "mt-3 flex flex-wrap gap-2" }, it.options.map((o, k) => {
        let style = "border-slate-200 bg-slate-50 text-slate-700 hover:border-primary/40";
        if (p !== void 0) {
          if (k === it.answer) style = "border-emerald-300 bg-emerald-50 text-emerald-700";
          else if (k === p) style = "border-rose-300 bg-rose-50 text-rose-600";
          else style = "border-slate-200 bg-slate-50 text-slate-400";
        }
        return /* @__PURE__ */ React.createElement(
          "button",
          {
            key: k,
            disabled: p !== void 0,
            onClick: () => setPicked({ ...picked, [i]: k }),
            className: `rounded-full border-2 px-4 py-1.5 text-sm font-semibold transition ${style}`
          },
          o
        );
      })), p !== void 0 && it.explain && /* @__PURE__ */ React.createElement("p", { className: `mt-3 text-xs leading-relaxed ${p === it.answer ? "text-emerald-700" : "text-rose-600"}` }, p === it.answer ? "✓ " : "✗ ", rich(it.explain)), p !== void 0 && p !== it.answer && React.createElement("button", { onClick: () => { const n = { ...picked }; delete n[i]; setPicked(n); }, className: "mt-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100" }, "↺ Làm lại câu này"));
    }), /* @__PURE__ */ React.createElement("div", { className: "lg:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-primary-light px-5 py-3 text-sm font-semibold text-primary" }, /* @__PURE__ */ React.createElement("span", null, "Đã làm ", answered, "/", items.length, " · Đúng ", correct), answered > 0 && React.createElement("span", { className: "flex flex-wrap gap-2" },
      answered > correct && React.createElement("button", { onClick: () => { const n = {}; Object.keys(picked).forEach((k) => { if (picked[k] === (items[k] || {}).answer) n[k] = picked[k]; }); setPicked(n); }, className: "rounded-full bg-white px-4 py-2 text-xs font-extrabold text-rose-600 shadow-sm" }, "↺ Làm lại các câu sai"),
      React.createElement("button", { onClick: () => setPicked({}), className: "rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-white shadow-sm" }, "↺ Làm lại cả bài"))));
  }
  /* ===================== CHỌN TỪ CÓ PHẦN GẠCH CHÂN PHÁT ÂM KHÁC (type:"odd") =====================
     sets:[{label, items:[{w:["h[ea]d /hed/","pl[ea]se /pliːz/",…], a: 1, explain?}]}] — [..] là phần gạch chân, /../ là phiên âm (hiện sau khi chọn). */
  function OddWord({ raw, state, showIpa, onPick, disabled }) {
    const E = React.createElement;
    const m = String(raw).match(/^(.*?)\s*(\/[^/]+\/)?\s*$/);
    const word = m[1], ipa = m[2] || "";
    const plain = word.replace(/[\[\]]/g, "");
    const parts = word.split(/(\[[^\]]+\])/g).filter(Boolean);
    const tone = state === "right" ? "border-emerald-300 bg-emerald-50" : state === "wrong" ? "border-rose-300 bg-rose-50" : state === "dim" ? "border-slate-200 bg-slate-50 opacity-70" : "border-slate-200 bg-slate-50 hover:border-primary/40";
    return E("div", { className: `flex flex-col items-center rounded-2xl border-2 px-2 py-2 transition ${tone}` },
      E("button", { type: "button", disabled, onClick: onPick, className: "w-full text-base font-semibold text-slate-800 sm:text-lg" },
        parts.map((p, i) => p[0] === "[" ? E("span", { key: i, className: "font-extrabold text-primary underline decoration-2 underline-offset-4" }, p.slice(1, -1)) : E(React.Fragment, { key: i }, p))),
      showIpa && E("span", { className: "mt-1 flex items-center gap-1 font-serif text-xs text-slate-500" }, ipa, E("button", { type: "button", onClick: () => speak(plain, 0.8), title: "Nghe", className: "rounded-full px-1 text-sm hover:bg-white" }, "🔊")));
  }
  function OddQuiz({ sets = [], items, intro, pkey }) {
    const E = React.createElement;
    const all = sets.length ? sets : [{ items: items || [] }];
    const [tab, setTab] = useState(0);
    const [picked, setPicked0] = useState(() => (pkey ? NVP.get(pkey, {}) : {}));
    const setPicked = (n) => { setPicked0(n); if (pkey) NVP.set(pkey, n); };
    useNvpRemote(() => { if (pkey) setPicked0(NVP.get(pkey, {})); });
    const g = all[tab] || all[0];
    const key = (i) => tab + ":" + i;
    const done = g.items.filter((_, i) => picked[key(i)] !== undefined).length;
    const right = g.items.filter((it, i) => picked[key(i)] === it.a).length;
    const L = ["A", "B", "C", "D", "E"];
    return E("div", { className: "space-y-4" },
      intro && E("p", { className: "rounded-2xl bg-white px-4 py-3 text-sm leading-relaxed text-slate-600 shadow-sm" }, rich(intro)),
      all.length > 1 && E("div", { className: "flex flex-wrap gap-2" }, all.map((s, i) => E("button", { key: i, type: "button", onClick: () => setTab(i), className: `rounded-full px-4 py-1.5 text-sm font-bold transition ${i === tab ? "bg-primary text-white shadow" : "bg-white text-slate-600 hover:text-primary"}` }, s.label || "Bài " + (i + 1), E("span", { className: "ml-1 text-xs opacity-70" }, "(", s.items.length, ")")))),
      g.items.map((it, i) => {
        const p = picked[key(i)];
        const has = p !== undefined;
        return E("div", { key: tab + "-" + i, className: "rounded-3xl border border-slate-200 bg-white p-4 shadow-floating" },
          E("p", { className: "mb-2 text-sm font-bold text-primary" }, "Câu ", i + 1),
          E("div", { className: "grid grid-cols-2 gap-2 sm:grid-cols-4" }, it.w.map((raw, k) => E("div", { key: k, className: "relative" },
            E("span", { className: "absolute -left-1 -top-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] font-extrabold text-white" }, L[k]),
            E(OddWord, { raw, disabled: has, showIpa: has, onPick: () => setPicked({ ...picked, [key(i)]: k }),
              state: !has ? "" : k === it.a ? "right" : k === p ? "wrong" : "dim" })))),
          has && E("p", { className: `mt-3 text-xs leading-relaxed ${p === it.a ? "text-emerald-700" : "text-rose-600"}` }, p === it.a ? "✓ Đúng! " : "✗ Đáp án là " + L[it.a] + ". ", rich(it.explain || "Bấm 🔊 để nghe lại từng từ.")));
      }),
      E("div", { className: "flex items-center justify-between rounded-3xl bg-primary-light px-5 py-3 text-sm font-semibold text-primary" },
        E("span", null, "Đã làm ", done, "/", g.items.length, " · Đúng ", right),
        done > 0 && E("button", { type: "button", onClick: () => { const n = { ...picked }; g.items.forEach((_, i) => delete n[key(i)]); setPicked(n); }, className: "text-xs underline" }, "Làm lại")));
  }
  /* quiz chia tab: sets:[{label, intro?, items:[…]}] */
  function QuizSets({ sets = [], pkey }) {
    const [tab, setTab] = useState(0);
    const g = sets[Math.min(tab, sets.length - 1)] || { items: [] };
    return React.createElement("div", { className: "mx-auto max-w-2xl space-y-4" },
      sets.length > 1 && React.createElement("div", { className: "flex flex-wrap gap-2" }, sets.map((x, i) => React.createElement("button", { key: i, type: "button", onClick: () => setTab(i), className: `rounded-full px-4 py-1.5 text-sm font-bold transition ${i === tab ? "bg-primary text-white shadow" : "bg-white text-slate-600 hover:text-primary"}` }, x.label || "Bài " + (i + 1), React.createElement("span", { className: "ml-1 text-xs opacity-70" }, "(", x.items.length, ")")))),
      g.intro && React.createElement("p", { className: "rounded-2xl bg-white px-4 py-3 text-sm leading-relaxed text-slate-600 shadow-sm" }, rich(g.intro)),
      React.createElement(ChoiceQuiz, { key: tab, items: g.items, pkey: pkey ? pkey + "#" + tab : null }));
  }
  const PB_COLORS = [["#6C70DC", "#EEEFFD"], ["#F97316", "#FFF1E7"], ["#0EA371", "#E7F8F1"], ["#D97706", "#FEF6DC"], ["#DB2777", "#FDE7F1"], ["#0891B2", "#E3F6FA"]];
  const PB_STICKERS = ["kaisya_kaiwa_communication_6867.webp", "cafe_talk_couple.webp", "akusyu_man_woman.webp", "pose_yubisashi_kakunin_businessman.webp", "denkyuu_on.webp", "communication_hanashiai_0612.webp"];
  function PhraseBox({ title, groups = [], phrases = [] }) {
    const h = React.createElement;
    const all = groups.length ? groups : [{ phrases }];
    const [tab, setTab] = useState(0);
    const [open, setOpen] = useState({});
    const [showAll, setShowAll] = useState(false);
    const g = all[tab] || all[0];
    const [c, cl] = PB_COLORS[tab % PB_COLORS.length];
    const list = g.phrases || [];
    return h("div", { className: "rounded-3xl border border-slate-200 bg-white p-4 shadow-floating sm:p-6" },
      h("div", { className: "mb-4 flex items-center gap-3" },
        h("img", { src: IRA_BASE + PB_STICKERS[tab % PB_STICKERS.length], alt: "", className: "h-14 w-14 flex-shrink-0 object-contain", onError: (ev) => { ev.currentTarget.style.display = "none"; } }),
        h("div", { className: "min-w-0 flex-1" },
          title && h("p", { className: "text-base font-extrabold text-slate-800" }, rich(title)),
          h("p", { className: "text-xs font-semibold text-slate-400" }, all.length > 1 ? `Nhóm ${tab + 1}/${all.length} · ${list.length} mẫu câu` : `${list.length} mẫu câu`, " · bấm vào thẻ để xem cách dùng")),
        h("button", { type: "button", onClick: () => setShowAll(!showAll), className: "flex-shrink-0 rounded-full px-3 py-1.5 text-xs font-bold", style: { background: cl, color: c } }, showAll ? "Ẩn giải thích" : "Hiện hết")),
      all.length > 1 && h("div", { className: "mb-4 flex flex-wrap gap-2" }, all.map((x, k) => {
        const [cc, ccl] = PB_COLORS[k % PB_COLORS.length], on = k === tab;
        return h("button", { key: k, type: "button", onClick: () => { setTab(k); setOpen({}); }, className: "rounded-full px-3.5 py-1.5 text-xs font-extrabold transition", style: on ? { background: cc, color: "#fff" } : { background: ccl, color: cc } }, x.label || `Nhóm ${k + 1}`);
      })),
      h("div", { className: "grid gap-3 sm:grid-cols-2" }, list.map((p, i) => {
        const shown = showAll || open[tab + ":" + i];
        return h("div", { key: tab + ":" + i, role: "button", tabIndex: 0, onClick: () => setOpen((o) => ({ ...o, [tab + ":" + i]: !o[tab + ":" + i] })),
          className: "group relative cursor-pointer rounded-2xl p-4 transition hover:-translate-y-0.5 hover:shadow-md", style: { background: cl, borderLeft: `5px solid ${c}` } },
          h("div", { className: "flex items-start gap-3" },
            h("span", { className: "mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-black text-white", style: { background: c } }, i + 1),
            h("p", { className: "flex-1 text-[17px] font-extrabold leading-snug text-slate-800" }, rich(p.phrase)),
            h("button", { type: "button", disabled: !TTS_OK, onClick: (ev) => { ev.stopPropagation(); speak(String(p.phrase || "").replace(/\*/g, ""), 0.85); }, className: "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white text-sm shadow-sm transition hover:scale-110 disabled:opacity-40", "aria-label": "Nghe" }, "🔊")),
          p.note && (shown
            ? h("p", { className: "mt-2 ml-10 rounded-xl bg-white/80 px-3 py-2 text-sm leading-relaxed text-slate-600" }, rich(p.note))
            : h("p", { className: "mt-1.5 ml-10 text-[11px] font-bold uppercase tracking-wide", style: { color: c, opacity: 0.7 } }, "Chạm để xem cách dùng")));
      })),
      all.length > 1 && tab < all.length - 1 && h("div", { className: "mt-4 text-right" }, h("button", { type: "button", onClick: () => { setTab(tab + 1); setOpen({}); }, className: "rounded-full px-4 py-2 text-sm font-extrabold text-white", style: { background: c } }, "Nhóm tiếp theo →")));
  }
  function MarkedWord({ w }) {
    const plain = w.replace(/[\[\]]/g, "");
    const parts = w.split(/(\[[^\]]+\])/g);
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => speak(plain, 0.8),
        className: "rounded-lg bg-white px-2 py-0.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:ring-primary/40"
      },
      parts.map((p, i) => p.startsWith("[") ? /* @__PURE__ */ React.createElement("span", { key: i, className: "rounded bg-amber-200/80 px-0.5 text-primary-dark" }, p.slice(1, -1)) : /* @__PURE__ */ React.createElement(React.Fragment, { key: i }, p))
    );
  }
  function PhonicsCard({ row }) {
    return /* @__PURE__ */ React.createElement("div", { className: "rounded-3xl border border-slate-200 bg-white p-4 shadow-floating" }, /* @__PURE__ */ React.createElement("div", { className: "mb-3 flex items-center gap-3" }, row.letters ? /* @__PURE__ */ React.createElement("span", { className: "rounded-2xl bg-amber-100 px-3 py-0.5 text-2xl font-extrabold tracking-wide text-slate-900" }, row.letters) : /* @__PURE__ */ React.createElement("span", { className: "font-serif text-2xl font-bold text-slate-900" }, "/", row.ipa, "/"), row.badge && /* @__PURE__ */ React.createElement("span", { className: "rounded-full bg-primary-light px-2 py-0.5 text-[10px] font-bold uppercase text-primary" }, row.badge)), /* @__PURE__ */ React.createElement("div", { className: "space-y-2" }, row.sp.map(([pattern, words], i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-50 p-2" }, /* @__PURE__ */ React.createElement("span", { className: "mr-1 min-w-[3.5rem] rounded-full bg-primary px-2.5 py-0.5 text-center text-xs font-bold text-white" }, pattern), words.split(",").map((w) => w.trim()).filter(Boolean).map((w) => /* @__PURE__ */ React.createElement(MarkedWord, { key: w, w }))))), row.tip && /* @__PURE__ */ React.createElement("p", { className: "mt-3 text-xs leading-relaxed text-slate-500" }, "💡 ", rich(row.tip)));
  }
  function PhonicsGrid({ groups = [], rows = [], intro }) {
    const all = groups.length ? groups : [{ rows }];
    const [tab, setTab] = useState(0);
    const g = all[tab] || all[0];
    return /* @__PURE__ */ React.createElement("div", null, intro && /* @__PURE__ */ React.createElement("p", { className: "mb-4 rounded-3xl bg-primary-light p-4 text-sm leading-relaxed text-slate-700" }, rich(intro)), all.length > 1 && /* @__PURE__ */ React.createElement("div", { className: "mb-4 inline-flex flex-wrap rounded-3xl border border-slate-200 bg-white p-1 shadow-sm" }, all.map((x, k) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: k,
        onClick: () => setTab(k),
        className: `rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === k ? "bg-primary text-white shadow-premium" : "text-slate-500 hover:text-slate-800"}`
      },
      x.label
    ))), /* @__PURE__ */ React.createElement("div", { className: "grid gap-4 md:grid-cols-2" }, g.rows.map((r) => /* @__PURE__ */ React.createElement(PhonicsCard, { key: r.letters || r.ipa, row: r }))));
  }
  function StressWord({ w }) {
    const sentence = w.indexOf(" ") >= 0;
    const syl = sentence ? w.split(" ") : w.split("·");
    const isStress = (x) => {
      const core = x.replace(/[^A-Za-z']/g, "");
      if (sentence) return core.length >= 2 && core === core.toUpperCase();
      return x === x.toUpperCase() && /[A-Z]/.test(x);
    };
    const plain = sentence ? w.toLowerCase() : syl.join("").toLowerCase();
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => speak(plain, sentence ? 0.85 : 0.75),
        className: `flex flex-col items-center rounded-2xl bg-white px-3 py-2 shadow-sm ring-1 ring-slate-200 transition hover:ring-primary/40 ${sentence ? "w-full" : ""}`
      },
      /* @__PURE__ */ React.createElement("span", { className: "flex items-end gap-1.5" }, syl.map((x, i) => isStress(x) ? /* @__PURE__ */ React.createElement("span", { key: i, className: "h-3.5 w-3.5 rounded-full bg-primary" }) : /* @__PURE__ */ React.createElement("span", { key: i, className: "mb-0.5 h-2 w-2 rounded-full bg-slate-300" }))),
      /* @__PURE__ */ React.createElement("span", { className: `mt-1 text-slate-500 ${sentence ? "text-base" : "text-sm"}` }, syl.map((x, i) => sentence ? /* @__PURE__ */ React.createElement("span", { key: i, className: isStress(x) ? "font-extrabold text-primary" : "" }, x, i < syl.length - 1 ? " " : "") : /* @__PURE__ */ React.createElement("span", { key: i, className: isStress(x) ? "font-extrabold text-primary" : "" }, x.toLowerCase(), i < syl.length - 1 ? "·" : "")))
    );
  }
  function StressGrid({ groups = [], intro }) {
    return /* @__PURE__ */ React.createElement("div", null, intro && /* @__PURE__ */ React.createElement("p", { className: "mb-4 rounded-3xl bg-primary-light p-4 text-sm leading-relaxed text-slate-700" }, rich(intro)), /* @__PURE__ */ React.createElement("div", { className: "grid gap-4 md:grid-cols-2" }, groups.map((g, gi) => /* @__PURE__ */ React.createElement("div", { key: gi, className: "rounded-3xl border border-slate-200 bg-white p-4 shadow-floating" }, /* @__PURE__ */ React.createElement("div", { className: "mb-3 flex items-center justify-between gap-2" }, /* @__PURE__ */ React.createElement("span", { className: "font-mono text-xl font-extrabold tracking-widest text-slate-900" }, g.pattern), /* @__PURE__ */ React.createElement("span", { className: "text-xs font-semibold text-slate-400" }, g.label)), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap gap-2" }, g.words.map((w) => /* @__PURE__ */ React.createElement(StressWord, { key: w, w }))), g.tip && /* @__PURE__ */ React.createElement("p", { className: "mt-3 text-xs leading-relaxed text-slate-500" }, "💡 ", rich(g.tip))))));
  }
  /* ===================== SPEAKING 6.0 — các khối riêng ===================== */
  const h = React.createElement;
  const fmt = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

  // Thẻ thông tin: type "cards" — cards:[{tag, title, sub, body, bullets:[], foot}], cols
  function InfoCard({ c, i }) {
    const [tip, setTip] = useState(false);
    const t = NV_STEP[i % NV_STEP.length];
    return h("div", { className: "flex flex-col overflow-hidden rounded-[26px] bg-white shadow-floating" },
      h("div", { className: `h-1.5 ${t.bar}` }),
      h("div", { className: "flex flex-1 flex-col p-5" },
        (c.tag || c.sub) && h("div", { className: "flex items-center justify-between gap-2" },
          c.tag ? h("span", { className: `rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide ${t.solid}` }, c.tag) : h("span"),
          c.sub && h("span", { className: "rounded-full bg-panel px-2.5 py-1 text-[11px] font-bold text-slate-500" }, c.sub)),
        c.ira && h("img", { src: IRA_BASE + c.ira, alt: "", "aria-hidden": "true", loading: "lazy", className: "nv-float mx-auto mt-2 h-24 w-24 object-contain", onError: (ev) => { ev.currentTarget.style.display = "none"; } }),
        c.title && h("h3", { className: "mt-3 text-lg font-extrabold leading-snug text-ink" }, rich(c.title)),
        c.body && h("p", { className: "mt-2 text-sm leading-relaxed text-slate-600" }, rich(c.body)),
        c.bullets && h("ul", { className: "mt-3 space-y-1.5" }, c.bullets.map((b, k) => h("li", { key: k, className: "flex gap-2.5 text-sm leading-relaxed text-slate-700" }, h("span", { className: `mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${t.bar}` }), h("span", null, rich(b))))),
        c.foot && h("div", { className: "mt-auto pt-4" },
          tip ? h("p", { className: "rounded-2xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900", onClick: () => setTip(false) }, "💡 ", rich(c.foot))
            : h("button", { onClick: () => setTip(true), className: "rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-100" }, "💡 Mẹo"))));
  }
  function InfoCards({ cards = [], cols = 3, intro, img }) {
    const grid = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[cols] || "sm:grid-cols-2 lg:grid-cols-3";
    return h("div", null,
      intro && h("p", { className: "mb-4 rounded-3xl bg-white p-4 text-sm leading-relaxed text-slate-700 shadow-sm" }, rich(intro)),
      img && h("figure", { className: "mb-4 rounded-3xl bg-white p-3 shadow-floating" }, h("a", { href: img, target: "_blank", rel: "noopener", title: "Mở ảnh to" }, h("img", { src: img, alt: "", loading: "lazy", className: "mx-auto w-full max-w-3xl rounded-2xl" }))),
      h("div", { className: `grid gap-4 ${grid}` }, cards.map((c, i) => h(InfoCard, { key: i, c, i }))));
  }

  // 4 tiêu chí: type "criteria" — items:[{name, en, short, check:[...], band5, band6}]
  function Criteria({ items = [], note, labels = ["Band 5.0 thường là", "Band 6.0 cần"] }) {
    const [open, setOpen] = useState(0);
    const colors = ["bg-cyan-500", "bg-indigo-500", "bg-purple-500", "bg-pink-500"];
    return h("div", null,
      h("div", { className: "grid grid-cols-2 gap-3 md:grid-cols-4" }, items.map((c, i) => h("button", {
        key: i, onClick: () => setOpen(i),
        className: `rounded-3xl border-2 p-4 text-left transition ${open === i ? "border-primary bg-white shadow-premium" : "border-slate-200 bg-white/70 hover:border-primary/40"}`
      },
        h("span", { className: `inline-block h-2 w-8 rounded-full ${colors[i % 4]}` }),
        h("p", { className: "mt-2 text-sm font-extrabold text-slate-900" }, c.name),
        h("p", { className: "text-xs font-semibold text-slate-400" }, c.en, " · 25%")))),
      items[open] && h("div", { className: "mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-floating" },
        h("p", { className: "text-sm leading-relaxed text-slate-700" }, rich(items[open].short)),
        items[open].check && h("ul", { className: "mt-3 space-y-1.5" }, items[open].check.map((b, k) => h("li", { key: k, className: "flex gap-2 text-sm text-slate-700" }, h("span", { className: "text-primary" }, "✓"), h("span", null, rich(b))))),
        h("div", { className: "mt-4 grid gap-3 sm:grid-cols-2" },
          h("div", { className: "rounded-2xl bg-slate-50 p-4" }, h("p", { className: "text-[11px] font-bold uppercase tracking-wide text-slate-500" }, labels[0]), h(Cover, null, h("p", { className: "mt-1 text-sm leading-relaxed text-slate-700" }, rich(items[open].band5)))),
          h("div", { className: "rounded-2xl bg-emerald-50 p-4" }, h("p", { className: "text-[11px] font-bold uppercase tracking-wide text-emerald-700" }, labels[1]), h(Cover, null, h("p", { className: "mt-1 text-sm leading-relaxed text-slate-800" }, rich(items[open].band6)))))),
      note && h("p", { className: "mt-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800" }, "💡 ", rich(note))
    );
  }

  // Công thức trả lời: type "formula" — formula, steps:[{tag, label, text}], examples:[{q, parts:[{tag, text}]}]
  const STEP_COLORS = ["bg-cyan-100 text-cyan-800", "bg-indigo-100 text-indigo-800", "bg-amber-100 text-amber-800", "bg-emerald-100 text-emerald-800", "bg-pink-100 text-pink-800"];
  const NV_STEP = [
    { solid: "bg-peach text-white", tint: "bg-peach-light", text: "text-peach-dark", bar: "bg-peach" },
    { solid: "bg-primary text-white", tint: "bg-primary-light", text: "text-primary", bar: "bg-primary" },
    { solid: "bg-amber-400 text-ink", tint: "bg-amber-50", text: "text-amber-700", bar: "bg-amber-400" },
    { solid: "bg-emerald-500 text-white", tint: "bg-emerald-50", text: "text-emerald-700", bar: "bg-emerald-500" },
    { solid: "bg-pink-500 text-white", tint: "bg-pink-50", text: "text-pink-700", bar: "bg-pink-500" }
  ];
  // Tách các cụm mẫu *in nghiêng* (cách nhau bởi " / ") ra thành nhãn; phần chữ còn lại là lời giải thích
  function splitPhrases(text) {
    const src = String(text || "");
    const re = /(^|[^*])\*([^*]+?)\*(?!\*)/g;
    const phrases = []; let m;
    while ((m = re.exec(src))) m[2].split(/\s+\/\s+|(?<=…),\s+/).forEach((x) => { const t = x.trim(); if (t) phrases.push(t); });
    const rest = src.replace(re, "$1").replace(/^[\s—–:,.;-]+|[\s—–:,;-]+$/g, "").replace(/\s{2,}/g, " ").trim();
    return { phrases, rest };
  }
  /* Một bước của công thức — dạng dòng thời gian dọc: số bước to bên trái, nội dung đọc thẳng (không giấu giải thích) */
  function FormulaStep({ s, i, c, last }) {
    const { phrases, rest } = splitPhrases(s.text);
    return h("li", { className: "relative flex gap-3 sm:gap-4" },
      !last && h("span", { "aria-hidden": "true", className: `absolute left-[19px] top-11 bottom-[-14px] w-1 rounded-full opacity-30 sm:left-[23px] ${c.bar}` }),
      h("span", { className: `relative z-[1] flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-lg font-black shadow-sm sm:h-12 sm:w-12 sm:text-xl ${c.solid}` }, i + 1),
      h("div", { className: `min-w-0 flex-1 rounded-[22px] p-3.5 sm:p-4 ${c.tint}` },
        h("div", { className: "flex flex-wrap items-center gap-2" },
          s.tag && h("span", { className: `rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-widest ${c.solid}` }, s.tag),
          h("p", { className: "text-base font-extrabold leading-snug text-ink sm:text-lg" }, rich(s.label))),
        phrases.length > 0 && h("div", { className: "mt-2 flex flex-wrap gap-1.5" }, phrases.map((t, k) => h("span", { key: k, className: `rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold shadow-sm ${c.text}` }, t))),
        (phrases.length === 0 ? s.text : rest) && h("p", { className: "mt-1.5 text-sm leading-relaxed text-slate-600" }, rich(phrases.length === 0 ? s.text : rest))));
  }
  function FormulaExamples({ examples, colorOf }) {
    const [i, setI] = useState(0);
    const [stepMode, setStepMode] = useState(false);
    const [shown, setShown] = useState(1);
    const ex = examples[Math.min(i, examples.length - 1)];
    const pick = (k) => { setI(k); setShown(1); };
    const total = ex.parts.length;
    const visible = stepMode ? shown : total;
    return h("div", { className: "rounded-[28px] bg-white p-4 shadow-floating sm:p-6" },
      h("div", { className: "flex flex-wrap items-center gap-2" },
        h("span", { className: "mr-1 text-xs font-extrabold uppercase tracking-widest text-slate-400" }, "Ví dụ"),
        examples.length > 1 && examples.map((_, k) => h("button", { key: k, onClick: () => pick(k), className: `flex h-9 min-w-[2.25rem] items-center justify-center rounded-full px-3 text-sm font-extrabold transition ${k === i ? "bg-ink text-white" : "bg-panel text-slate-500 hover:text-ink"}` }, k + 1)),
        h("button", { onClick: () => { setStepMode(!stepMode); setShown(1); }, title: "Hiện từng bước cho học sinh đoán", className: `ml-auto rounded-full px-3 py-2 text-xs font-bold transition ${stepMode ? "bg-primary text-white" : "bg-primary-light text-primary"}` }, stepMode ? "✓ Từng bước" : "▶ Từng bước")),
      h("div", { className: "mt-4 flex items-start justify-between gap-3" },
        h("p", { className: "text-lg font-extrabold leading-snug text-ink sm:text-xl" }, String(ex.q).split(/__(.+?)__/).map((t, k) => k % 2 ? h("span", { key: k, className: "text-primary underline decoration-2 underline-offset-4" }, t) : t)),
        h(SpeakButton, { text: String(ex.q).replace(/__/g, "") })),
      h("div", { className: "mt-4 space-y-2.5" }, ex.parts.map((p, k) => {
        const c = colorOf(p.tag);
        if (k >= visible) return h("button", { key: k, onClick: () => setShown(k + 1), className: `flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 p-3 text-left text-sm font-bold text-slate-400 hover:border-slate-300` },
          h("span", { className: `h-2.5 w-2.5 rounded-full ${c.bar}` }), p.tag, " — bấm để hiện");
        return h("div", { key: k, className: `flex gap-3 rounded-2xl p-3 ${c.tint}` },
          h("span", { className: `w-1.5 shrink-0 rounded-full ${c.bar}` }),
          h("div", { className: "min-w-0" },
            h("p", { className: `text-[10px] font-extrabold uppercase tracking-widest ${c.text}` }, p.tag),
            h(Cover, null, h("p", { className: "mt-0.5 leading-relaxed text-slate-800" }, rich(p.text)))));
      })),
      h("div", { className: "mt-4 flex flex-wrap items-center gap-2" },
        h(SpeakButton, { text: ex.parts.map((p) => String(p.text).replace(/\*/g, "")).join(" "), label: "Nghe cả câu trả lời", rate: 0.9 }),
        examples.length > 1 && h("div", { className: "ml-auto flex gap-1.5" },
          h("button", { onClick: () => pick((i - 1 + examples.length) % examples.length), "aria-label": "Ví dụ trước", className: "flex h-10 w-10 items-center justify-center rounded-full bg-panel text-lg text-slate-600 hover:bg-slate-200" }, "←"),
          h("button", { onClick: () => pick((i + 1) % examples.length), "aria-label": "Ví dụ sau", className: "flex h-10 w-10 items-center justify-center rounded-full bg-ink text-lg text-white" }, "→"))));
  }
  function Formula({ formula, steps = [], examples = [], note, img }) {
    const colorOf = (tag) => NV_STEP[Math.max(0, steps.findIndex((s) => s.tag === tag)) % NV_STEP.length];
    return h("div", { className: "space-y-4" },
      formula && steps.length === 0 && h("div", { className: "rounded-[28px] bg-ink p-5 text-white sm:p-6" },
        h("p", { className: "text-[11px] font-extrabold uppercase tracking-[0.2em] text-peach" }, "Công thức"),
        h("p", { className: "mt-2 text-lg font-extrabold sm:text-xl" }, rich(formula))),
      img && h("figure", { className: "rounded-3xl bg-white p-3 shadow-floating" }, h("a", { href: img, target: "_blank", rel: "noopener", title: "Mở ảnh to" }, h("img", { src: img, alt: "", loading: "lazy", className: "mx-auto w-full max-w-2xl rounded-2xl" }))),
      steps.length > 0 && h("div", { className: "rounded-[30px] bg-white p-4 shadow-floating sm:p-6" },
        h("div", { className: "mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1" },
          h("p", { className: "text-[11px] font-extrabold uppercase tracking-[0.2em] text-slate-400" }, `Làm theo ${steps.length} bước`),
          formula && h("p", { className: "text-sm font-semibold text-slate-500" }, rich(formula))),
        h("ol", { className: "relative space-y-3" }, steps.map((st, i) => h(FormulaStep, { key: i, s: st, i, c: NV_STEP[i % NV_STEP.length], last: i === steps.length - 1 })))),
      examples.length > 0 && h(FormulaExamples, { examples, colorOf }),
      note && h("div", { className: "flex gap-3 rounded-3xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900" }, h("span", { className: "text-lg" }, "💡"), h("div", null, rich(note)))
    );
  }

  // Câu trả lời mẫu: type "models" — items:[{label, q, a, notes:[...]}]; ẩn mặc định để học viên tự nói trước
  function ModelAnswer({ it, i }) {
    const [show, setShow] = useState(false);
    return h("div", { className: "rounded-3xl border border-slate-200 bg-white p-5 shadow-floating" },
      h("div", { className: "flex items-start justify-between gap-3" },
        h("div", null,
          it.label && h("p", { className: "text-[11px] font-bold uppercase tracking-wide text-primary/70" }, it.label),
          h("p", { className: "text-sm font-bold text-slate-900 sm:text-base" }, i + 1, ". ", it.q)),
        h(SpeakButton, { text: it.q })),
      !show ? h("button", { onClick: () => setShow(true), className: "mt-3 rounded-full bg-primary-light px-4 py-1.5 text-xs font-semibold text-primary hover:brightness-95" }, "Tự nói trước → rồi bấm xem câu mẫu")
        : h("div", { className: "mt-3 rounded-2xl bg-sky-50 p-4" },
          h("p", { className: "leading-relaxed text-slate-800" }, rich(it.a)),
          it.notes && h("ul", { className: "mt-3 space-y-1" }, it.notes.map((n, k) => h("li", { key: k, className: "text-xs leading-relaxed text-slate-600" }, "▸ ", rich(n)))),
          h("div", { className: "mt-3 flex flex-wrap gap-2" },
            h(SpeakButton, { text: String(it.a).replace(/\*/g, ""), label: "Nghe mẫu", rate: 0.9, className: "bg-white" }),
            h("button", { onClick: () => setShow(false), className: "rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-500 shadow-sm" }, "Ẩn"))));
  }
  function ModelAnswers({ items = [] }) {
    return h("div", { className: "space-y-4" }, items.map((it, i) => h(ModelAnswer, { key: i, it, i })));
  }

  // Ghi âm bằng micro
  function useRecorder() {
    const [state, setState] = useState("idle");
    const [url, setUrl] = useState(null);
    const [err, setErr] = useState("");
    const [ext, setExt] = useState("webm");
    const mr = useRef(null), chunks = useRef([]), stream = useRef(null);
    const start = async () => {
      if (!navigator.mediaDevices || !window.MediaRecorder) { setErr("Trình duyệt này chưa ghi âm được — vẫn luyện nói theo đồng hồ bình thường."); return false; }
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.current = s; chunks.current = [];
        const m = new MediaRecorder(s);
        m.ondataavailable = (e) => { if (e.data && e.data.size) chunks.current.push(e.data); };
        m.onstop = () => {
          const b = new Blob(chunks.current, { type: m.mimeType || "audio/webm" });
          setExt(/mp4|aac|m4a/i.test(b.type) ? "m4a" : /ogg/i.test(b.type) ? "ogg" : "webm");
          setUrl((u) => { if (u) URL.revokeObjectURL(u); return URL.createObjectURL(b); });
          setState("done");
          s.getTracks().forEach((t) => t.stop());
        };
        m.start(); mr.current = m; setErr(""); setState("rec");
        return true;
      } catch (e) { setErr("Chưa cấp quyền micro — bấm cho phép micro để ghi âm."); return false; }
    };
    const stop = () => { try { if (mr.current && mr.current.state !== "inactive") mr.current.stop(); } catch (e) {} };
    useEffect(() => () => { stop(); if (stream.current) stream.current.getTracks().forEach((t) => t.stop()); }, []);
    return { state, url, err, ext, start, stop, reset: () => { setState("idle"); } };
  }

  function CueCard({ card }) {
    return h("div", { className: "rounded-3xl border border-amber-200 bg-amber-50 p-5 shadow-floating" },
      h("p", { className: "font-bold leading-relaxed text-slate-900" }, card.topic),
      h("p", { className: "mt-3 text-sm font-semibold text-slate-600" }, "You should say:"),
      h("ul", { className: "mt-1 space-y-1" }, (card.points || []).map((p, i) => h("li", { key: i, className: "flex gap-2 text-sm text-slate-800" }, h("span", { className: "text-amber-600" }, "•"), p))),
      card.explain && h("p", { className: "mt-2 text-sm font-semibold text-slate-800" }, card.explain));
  }

  // Một câu luyện nói có bấm giờ + ghi âm
  function SpeakCard({ item, mode, prep, talk, target, checklist, storeKey }) {
    const [phase, setPhase] = useState("ready"); // ready | prep | talk | done
    const [left, setLeft] = useState(prep);
    const [spent, setSpent] = useState(0);
    const [notes, setNotes] = useState(() => { try { return localStorage.getItem(storeKey) || ""; } catch (e) { return ""; } });
    const [showHint, setShowHint] = useState(false);
    const [showSample, setShowSample] = useState(false);
    const [ticks, setTicks] = useState({});
    const rec = useRecorder();
    const isP2 = mode === "part2";
    useEffect(() => {
      if (phase === "prep") {
        if (left <= 0) { beginTalk(); return; }
        const t = setTimeout(() => setLeft((l) => l - 1), 1e3);
        return () => clearTimeout(t);
      }
      if (phase === "talk") {
        if (spent >= talk) { finish(); return; }
        const t = setTimeout(() => setSpent((s) => s + 1), 1e3);
        return () => clearTimeout(t);
      }
    }, [phase, left, spent]);
    const saveNotes = (v) => { setNotes(v); try { localStorage.setItem(storeKey, v); } catch (e) {} };
    const beginPrep = () => { setLeft(prep); setPhase("prep"); if (!isP2) speak(item.q, 0.9); };
    const beginTalk = () => { setSpent(0); setPhase("talk"); rec.start(); };
    const start = () => { setShowSample(false); setTicks({}); if (prep > 0) beginPrep(); else { if (item.q) speak(item.q, 0.9); setTimeout(beginTalk, item.q ? 300 : 0); } };
    const finish = () => { rec.stop(); setPhase("done"); };
    const goal = target || talk;
    const pct = Math.min(100, spent / talk * 100);
    return h("div", { className: "rounded-3xl border border-slate-200 bg-white p-5 shadow-floating sm:p-6" },
      isP2 && item.card ? h(CueCard, { card: item.card }) : h("div", { className: "text-center" },
        h("p", { className: "text-xl font-extrabold text-slate-900 sm:text-2xl" }, item.q),
        item.vi && h("p", { className: "mt-1 text-sm text-slate-400" }, item.vi),
        h(SpeakButton, { text: item.q, label: "Nghe câu hỏi", className: "mt-3" })),
      phase === "ready" && h("div", { className: "mt-5 text-center" },
        h("button", { onClick: start, className: "rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-premium hover:bg-primary-dark" },
          prep > 0 ? `Bắt đầu ${fmt(prep)} chuẩn bị` : `🎙 Bắt đầu nói (${fmt(talk)})`),
        h("p", { className: "mt-2 text-xs text-slate-400" }, prep > 0 ? "Hết giờ chuẩn bị sẽ tự chuyển sang nói và ghi âm." : "Bấm là bắt đầu ghi âm. Nói to như đang đi thi.")),
      phase === "prep" && h("div", { className: "mt-5" },
        h("div", { className: "flex items-center justify-between" },
          h("p", { className: "text-xs font-bold uppercase tracking-wide text-amber-600" }, "Chuẩn bị · ghi ý chính"),
          h("p", { className: "text-3xl font-extrabold tabular-nums text-amber-600" }, fmt(left))),
        h("textarea", { value: notes, onChange: (e) => saveNotes(e.target.value), rows: 4, placeholder: "Ghi từ khóa cho từng gợi ý, không viết cả câu…", className: "mt-2 w-full rounded-2xl border border-amber-200 bg-amber-50/50 p-3 text-sm outline-none focus:border-amber-400" }),
        h("div", { className: "mt-2 text-right" }, h("button", { onClick: beginTalk, className: "rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-white" }, "Nói luôn →"))),
      phase === "talk" && h("div", { className: "mt-5" },
        isP2 && notes && h("p", { className: "mb-3 whitespace-pre-wrap rounded-2xl bg-amber-50 p-3 text-xs text-amber-800" }, notes),
        h("div", { className: "flex items-center justify-between" },
          h("p", { className: "flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-rose-500" },
            h("span", { className: `h-2.5 w-2.5 rounded-full bg-rose-500 ${rec.state === "rec" ? "animate-pulse" : "opacity-30"}` }), rec.state === "rec" ? "Đang ghi âm" : "Đang nói"),
          h("p", { className: `text-3xl font-extrabold tabular-nums ${spent >= goal ? "text-emerald-600" : "text-primary"}` }, fmt(spent), h("span", { className: "text-sm text-slate-400" }, " / ", fmt(talk)))),
        h("div", { className: "mt-2 h-2 w-full rounded-full bg-slate-100" }, h("div", { className: `h-2 rounded-full transition-all duration-1000 ${spent >= goal ? "bg-emerald-500" : "bg-primary"}`, style: { width: `${pct}%` } })),
        target && h("p", { className: "mt-1 text-[11px] text-slate-400" }, "Mục tiêu nói ít nhất ", fmt(target), spent >= target ? " — đạt rồi! ✓" : ""),
        rec.err && h("p", { className: "mt-2 text-xs text-rose-500" }, rec.err),
        h("div", { className: "mt-4 text-center" }, h("button", { onClick: finish, className: "rounded-full bg-rose-500 px-6 py-2 text-sm font-semibold text-white shadow hover:bg-rose-600" }, "■ Dừng"))),
      phase === "done" && h("div", { className: "mt-5 space-y-4" },
        h("div", { className: "flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3" },
          h("p", { className: "text-sm font-semibold text-slate-700" }, "Bạn đã nói ", h("b", { className: spent >= goal ? "text-emerald-600" : "text-rose-500" }, fmt(spent)), target ? ` (mục tiêu ${fmt(target)})` : ""),
          h("button", { onClick: () => { setPhase("ready"); rec.reset(); }, className: "rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm" }, "↺ Nói lại")),
        rec.url && h("div", { className: "rounded-2xl border border-slate-200 p-3" },
          h("p", { className: "mb-2 text-xs font-bold uppercase tracking-wide text-slate-500" }, "🎧 Nghe lại bài nói"),
          h("audio", { controls: true, src: rec.url, className: "w-full" }),
          h("a", { href: rec.url, download: `${storeKey}.${rec.ext}`, className: "mt-2 inline-block text-xs font-semibold text-primary underline" }, "⬇ Tải file ghi âm để nộp bài")),
        checklist && checklist.length > 0 && h("div", { className: "rounded-2xl bg-primary-light p-4" },
          h("p", { className: "mb-2 text-xs font-bold uppercase tracking-wide text-primary" }, "Tự chấm khi nghe lại"),
          checklist.map((c, k) => h("label", { key: k, className: "flex cursor-pointer items-start gap-2 py-0.5 text-sm text-slate-700" },
            h("input", { type: "checkbox", checked: !!ticks[k], onChange: () => setTicks({ ...ticks, [k]: !ticks[k] }), className: "mt-1 accent-primary" }), h("span", null, rich(c)))),
          h("p", { className: "mt-2 text-xs font-semibold text-primary" }, "Đạt ", Object.values(ticks).filter(Boolean).length, "/", checklist.length))),
      h("div", { className: "mt-4 flex flex-wrap justify-center gap-2 border-t border-slate-100 pt-4" },
        item.hints && h("button", { onClick: () => setShowHint(!showHint), className: "rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700" }, showHint ? "Ẩn gợi ý" : "💡 Gợi ý ý tưởng"),
        item.sample && h("button", { onClick: () => setShowSample(!showSample), className: "rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700" }, showSample ? "Ẩn câu mẫu" : "📄 Xem câu mẫu")),
      showHint && item.hints && h("div", { className: "mt-3 flex flex-wrap justify-center gap-2" }, item.hints.map((f) => h("span", { key: f, className: "rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700" }, rich(f)))),
      showSample && item.sample && h("div", { className: "mt-3 rounded-2xl bg-sky-50 p-4" },
        h("p", { className: "leading-relaxed text-slate-800" }, rich(item.sample)),
        h(SpeakButton, { text: String(item.sample).replace(/\*/g, ""), label: "Nghe mẫu", rate: 0.9, className: "mt-3 bg-white" })));
  }

  // Luyện nói: type "speak" — tabs:[{label, mode: part1|part2|part3, prep, talk, target, checklist, items:[{q, vi, hints, sample} | {card:{topic, points, explain}, sample}]}]
  function SpeakPractice({ tabs = [], lessonId, sectionId, lesson }) {
    const [tab, setTab] = useState(0);
    const [idx, setIdx] = useState(0);
    const t = tabs[tab] || tabs[0];
    if (!t) return null;
    const items = t.items || [];
    const it = items[idx] || items[0];
    const prep = t.prep != null ? t.prep : (t.mode === "part2" ? 60 : 0);
    const talk = t.talk != null ? t.talk : (t.mode === "part2" ? 120 : t.mode === "part3" ? 60 : 30);
    return h("div", { className: "mx-auto max-w-2xl" },
      tabs.length > 1 && h("div", { className: "mb-4 inline-flex flex-wrap rounded-3xl border border-slate-200 bg-white p-1 shadow-sm" }, tabs.map((x, k) => h("button", {
        key: k, onClick: () => { setTab(k); setIdx(0); },
        className: `rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === k ? "bg-primary text-white shadow-premium" : "text-slate-500 hover:text-slate-800"}`
      }, x.label))),
      t.intro && h("p", { className: "mb-4 rounded-3xl bg-primary-light p-4 text-sm leading-relaxed text-slate-700" }, rich(t.intro)),
      lesson && h(AiButton, { href: aiLinkFor(tabs, tab, lesson) }),
      items.length > 1 && h("div", { className: "mb-3 flex flex-wrap gap-1.5" }, items.map((_, k) => h("button", {
        key: k, onClick: () => setIdx(k),
        className: `h-8 w-8 rounded-full text-xs font-bold ${idx === k ? "bg-primary text-white" : "bg-white text-slate-500 ring-1 ring-slate-200"}`
      }, k + 1))),
      h(SpeakCard, { key: `${tab}-${idx}`, item: it, mode: t.mode, prep, talk, target: t.target, checklist: t.checklist, storeKey: `night-speaking6-${lessonId}-${sectionId}-${tab}-${idx}` }),
      items.length > 1 && h("div", { className: "mt-4 flex justify-between" },
        h("button", { onClick: () => setIdx((idx - 1 + items.length) % items.length), className: "rounded-full px-4 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100" }, "← Trước"),
        h("button", { onClick: () => setIdx((idx + 1) % items.length), className: "rounded-full bg-primary-light px-4 py-2 text-sm font-semibold text-primary hover:brightness-95" }, "Câu tiếp →")));
  }
  /* =================== HẾT PHẦN SPEAKING 6.0 =================== */

  // Nút mở tool AI (speaking.html) — gói câu hỏi gửi kèm trong URL, lần mở đầu tiên tool tự lưu lên Firebase
  function b64url(str) {
    return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function itemToAiText(it) {
    if (it.card) return [it.card.topic, "You should say:"].concat(it.card.points || [], it.card.explain ? [it.card.explain] : []).join("\n");
    return it.q || "";
  }
  function aiLinkFor(tabs, k, lesson) {
    const t = tabs[k];
    if (!t || !t.ai) return null;
    const cfg = t.ai === true ? {} : t.ai;
    const partOf = (x) => x.mode === "part2" ? "2" : x.mode === "part3" ? "3" : "1";
    const group = Array.from(new Set([k].concat(cfg.merge || []))).sort((x, y) => x - y).map((i) => tabs[i]).filter(Boolean);
    const questions = [];
    group.forEach((x) => (x.items || []).forEach((it) => { const text = itemToAiText(it); if (text) questions.push({ part: partOf(x), text }); }));
    const parts = Array.from(new Set(questions.map((q) => q.part)));
    const part = parts.length > 1 ? parts.sort().join("-") : parts[0] || "1";
    const id = cfg.id || `${lesson.id}-p${k + 1}`;
    const title = cfg.title || `${lesson.session} · ${t.label}`;
    const base = lesson.aiTool || "../../speaking.html";
    return `${base}?packageId=${encodeURIComponent(id)}&pkg=${b64url(JSON.stringify({ title, part, questions }))}`;
  }
  /* ---------- aiwrite: đề luyện viết gửi sang writing.html (AI chấm & sửa) ----------
     items:[{ title, task:"task1"|"task2", type:"line_graph"|"bar_chart"|"pie_chart"|"table"|"process"|"map"|"mixed"|"opinion"|"discussion"|"adv_dis"|"problem_solution"|"two_part", prompt, img }] */
  const WR_TYPE = { line_graph: "Line graph", bar_chart: "Bar chart", pie_chart: "Pie chart", table: "Table", process: "Process", map: "Map", mixed: "Mixed", opinion: "Opinion", discussion: "Discussion", adv_dis: "Adv & Disadv", problem_solution: "Problem & Solution", two_part: "Two-part" };
  function aiWriteLink(it, i, lesson) {
    const abs = (u) => { try { return u ? new URL(u, location.href).href : ""; } catch (e) { return ""; } };
    const pkg = { id: `${lesson.id}-w${i + 1}`, title: `${lesson.session || ""} · ${it.title || (it.task === "task1" ? "Task 1" : "Task 2")}`, task: it.task, type: it.type, prompt: String(it.prompt || "").replace(/\*\*/g, ""), img: abs(it.img) };
    return `${lesson.writingTool || "../../writing.html"}?pkg=${b64url(JSON.stringify(pkg))}`;
  }
  function AiWrite({ items = [], intro, lesson }) {
    return h("div", { className: "space-y-4" },
      h("div", { className: "relative overflow-hidden rounded-[26px] bg-ink p-5 text-white" },
        h("span", { "aria-hidden": "true", className: "pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full border-[18px] border-white/5" }),
        h("p", { className: "relative text-[11px] font-extrabold uppercase tracking-[0.2em] text-peach" }, "Viết thật · AI chấm"),
        h("p", { className: "relative mt-1 text-lg font-extrabold leading-snug" }, "Viết bài hoàn chỉnh rồi để AI chấm theo 4 tiêu chí IELTS"),
        h("p", { className: "relative mt-1 text-sm text-white/70" }, intro ? rich(intro) : "Bấm một đề → mở trang Writing: viết, nộp, AI sửa từng câu, cho band và gợi ý nâng band. Giáo viên xem lại được bài của em.")),
      h("div", { className: `grid gap-4 ${items.length > 1 ? "md:grid-cols-2" : ""}` }, items.map((it, i) => h("div", { key: i, className: "flex flex-col overflow-hidden rounded-[26px] bg-white shadow-floating" },
        it.img && h("div", { className: "flex items-center justify-center bg-panel p-3" }, h("img", { src: it.img, alt: "", loading: "lazy", className: "max-h-56 w-auto max-w-full rounded-2xl" })),
        h("div", { className: "flex flex-1 flex-col p-5" },
          h("div", { className: "flex flex-wrap items-center gap-1.5" },
            h("span", { className: `rounded-full px-3 py-1 text-[11px] font-extrabold ${it.task === "task1" ? "bg-peach text-white" : "bg-primary text-white"}` }, it.task === "task1" ? "Task 1" : "Task 2"),
            it.type && h("span", { className: "rounded-full bg-panel px-3 py-1 text-[11px] font-bold text-slate-600" }, WR_TYPE[it.type] || it.type),
            h("span", { className: "rounded-full bg-panel px-3 py-1 text-[11px] font-bold text-slate-500" }, it.task === "task1" ? "≥150 từ · 20'" : "≥250 từ · 40'")),
          it.title && h("p", { className: "mt-3 font-extrabold leading-snug text-ink" }, rich(it.title)),
          h("p", { className: "mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600" }, rich(it.prompt)),
          h("a", { href: aiWriteLink(it, i, lesson), target: "_blank", rel: "noopener", className: "nv-next mt-auto flex items-center justify-between gap-3 rounded-full bg-ink py-2 pl-5 pr-2 text-sm font-extrabold text-white transition hover:bg-primary", style: { marginTop: "1.1rem" } },
            "✍️ Viết & chấm bằng AI", h("span", { className: "nv-arrow flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink transition" }, "→")))))));
  }
  function AiButton({ href }) {
    if (!href) return null;
    return h("a", { href, target: "_blank", rel: "noopener", className: "mb-4 flex items-center justify-between gap-3 rounded-3xl bg-gradient-to-r from-fuchsia-500 to-indigo-600 p-4 text-white shadow-premium transition hover:brightness-110" },
      h("span", null,
        h("span", { className: "block text-sm font-extrabold" }, "🤖 Luyện bộ câu này với AI chấm điểm"),
        h("span", { className: "block text-xs text-white/80" }, "Mở tool Speaking của Night IELTS — ghi âm, AI chấm theo 4 tiêu chí, giáo viên xem lại được.")),
      h("span", { className: "text-xl" }, "→"));
  }

  /* ===================== KHỐI CHO KHÓA WRITING (dùng được cho mọi khóa) =====================
     figure    — ảnh trang sách/biểu đồ: items:[{src, caption, wide}], note
     compare   — đặt các phiên bản bài viết cạnh nhau: intro, items:[{label, tone:"weak"|"ok"|"good", text, comment}], takeaway
     checklist — tự kiểm sau khi viết (tích được, lưu trên máy): groups:[{label, items:[...]}], note
     fill      — điền chỗ trống: items:[{text:"… [[đáp án|đáp án khác]] …", explain}]
     write     — ô viết có đếm từ, lưu nháp, xem bài mẫu: tasks:[{prompt, img, min, hint, frame, model, notes}]
     Section có band8:true → gom sau nút vàng "Band 8" (xem LessonApp). Section có sticker:"ten.webp" → ảnh Irasutoya cạnh tiêu đề. */
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  function Sticker({ ira, className = "" }) {
    const [bad, setBad] = useState(false);
    if (!ira || bad) return null;
    return h("img", { src: IRA_BASE + ira, alt: "", "aria-hidden": "true", loading: "lazy", draggable: false, onError: () => setBad(true), className: `pointer-events-none select-none object-contain ${className}` });
  }
  function Figures({ items = [], note, sticker }) {
    return h("div", { className: "space-y-4" },
      h("div", { className: "grid gap-4 sm:grid-cols-2" }, items.map((f, i) => h("figure", { key: i, className: `overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-floating ${f.wide ? "sm:col-span-2" : ""}` },
        h("a", { href: f.src, target: "_blank", rel: "noopener", title: "Mở ảnh to" }, h("img", { src: f.src, alt: f.caption || "", loading: "lazy", className: "mx-auto w-full rounded-2xl" })),
        f.caption && h("figcaption", { className: "mt-2 px-1 text-xs leading-relaxed text-slate-500" }, rich(f.caption))))),
      note && h("div", { className: "flex items-center gap-3 rounded-3xl bg-amber-50 p-4" },
        h(Sticker, { ira: sticker, className: "h-16 w-16 shrink-0" }),
        h("p", { className: "text-sm leading-relaxed text-amber-900" }, rich(note))));
  }
  const TONES = {
    weak: ["border-rose-200 bg-rose-50/60", "bg-rose-100 text-rose-700"],
    ok: ["border-sky-200 bg-sky-50/60", "bg-sky-100 text-sky-700"],
    good: ["border-emerald-200 bg-emerald-50/60", "bg-emerald-100 text-emerald-700"]
  };
  function Compare({ intro, items = [], takeaway }) {
    const [sel, setSel] = useState(0);
    const bp = items.length >= 3 ? "lg" : "md";
    const cols = items.length >= 3 ? "lg:grid-cols-3" : "md:grid-cols-2";
    return h("div", { className: "space-y-4" },
      intro && h("p", { className: "rounded-3xl bg-white p-4 text-sm leading-relaxed text-slate-700 shadow-sm" }, rich(intro)),
      items.length > 1 && h("div", { className: `flex flex-wrap gap-2 ${bp === "lg" ? "lg:hidden" : "md:hidden"}` }, items.map((v, i) => {
        const t = TONES[v.tone] || TONES.ok;
        return h("button", { key: i, onClick: () => setSel(i), className: `rounded-full px-3.5 py-2 text-xs font-extrabold transition ${i === sel ? t[1] + " ring-2 ring-current" : "bg-white text-slate-500"}` }, v.label);
      })),
      h("div", { className: `grid gap-4 ${cols}` }, items.map((v, i) => {
        const t = TONES[v.tone] || TONES.ok;
        return h("div", { key: i, className: `flex-col rounded-[26px] border-2 bg-white p-5 ${t[0]} ${i === sel ? "flex" : bp === "lg" ? "hidden lg:flex" : "hidden md:flex"}` },
          h("span", { className: `self-start rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide ${t[1]}` }, v.label),
          h("div", { className: "mt-3 flex flex-1 flex-col" }, h(Cover, null, h("div", { className: "flex h-full flex-col" },
            h("p", { className: "whitespace-pre-line text-[15px] leading-relaxed text-slate-800" }, rich(v.text)),
            v.comment && h("p", { className: "mt-auto rounded-2xl bg-white/80 p-3 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200/70", style: { marginTop: "1rem" } }, "💬 ", rich(v.comment))))));
      })),
      takeaway && h("div", { className: "flex gap-3 rounded-3xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900" }, h("span", { className: "text-lg" }, "💡"), h("div", null, rich(takeaway))));
  }
  function Checklist({ groups = [], note, storeKey }) {
    const [done, setDone] = useState(() => NVP.get("c:" + storeKey, lsGet(storeKey, {})));
    useEffect(() => { NVP.set("c:" + storeKey, done); }, [done]);
    useNvpRemote(() => setDone(NVP.get("c:" + storeKey, {})));
    const total = groups.reduce((n, g) => n + g.items.length, 0);
    const count = Object.values(done).filter(Boolean).length;
    const toggle = (k) => { const n = { ...done, [k]: !done[k] }; setDone(n); lsSet(storeKey, n); };
    let num = 0;
    return h("div", { className: "space-y-4" },
      h("div", { className: "grid gap-4 md:grid-cols-3" }, groups.map((g, gi) => h("div", { key: gi, className: "rounded-3xl border border-slate-200 bg-white p-5 shadow-floating" },
        h("p", { className: "mb-3 text-sm font-extrabold text-slate-900" }, g.label),
        h("ul", { className: "space-y-2" }, g.items.map((it) => {
          num += 1; const k = `${gi}-${num}`; const n = num;
          return h("li", { key: k }, h("label", { className: "flex cursor-pointer items-start gap-2 text-sm leading-relaxed text-slate-700" },
            h("input", { type: "checkbox", checked: !!done[k], onChange: () => toggle(k), className: "mt-1 h-4 w-4 shrink-0 accent-primary" }),
            h("span", { className: done[k] ? "text-slate-400 line-through" : "" }, h("b", { className: "text-primary" }, n, ") "), rich(it))));
        }))))),
      h("div", { className: "flex items-center justify-between rounded-3xl bg-primary-light px-5 py-3 text-sm font-semibold text-primary" },
        h("span", null, "Đã kiểm ", count, "/", total), count > 0 && h("button", { onClick: () => { setDone({}); lsSet(storeKey, {}); }, className: "text-xs underline" }, "Bỏ tích hết")),
      note && h("p", { className: "rounded-2xl bg-amber-50 p-3 text-sm text-amber-800" }, "💡 ", rich(note)));
  }
  const normAns = (s) => String(s || "").toLowerCase().replace(/[’']/g, "'").replace(/,/g, " ").replace(/[.;:!?]+$/g, "").replace(/\s+/g, " ").trim();
  function FillItem({ it, i, pkey }) {
    const parts = String(it.text).split(/\[\[(.+?)\]\]/);
    const gaps = parts.filter((_, k) => k % 2 === 1).map((g) => g.split("|"));
    const saved = pkey ? NVP.get(pkey, null) : null;
    const [vals, setVals0] = useState(() => (saved && saved.v ? gaps.map((_, k) => saved.v[k] || "") : gaps.map(() => "")));
    const [checked, setChecked0] = useState(() => !!(saved && saved.c));
    const persist = (v, c) => { if (!pkey) return; const okk = gaps.map((g, k) => g.some((a) => normAns(a) === normAns(v[k]))); NVP.set(pkey, v.some((x) => x) || c ? { v, c, ok: c && okk.every(Boolean) } : null); };
    const valsRef = useRef(vals);
    const setVals = (v) => { valsRef.current = v; setVals0(v); persist(v, false); };
    const setChecked = (c) => { setChecked0(c); persist(valsRef.current, c); };
    useNvpRemote(() => { if (!pkey) return; const sv = NVP.get(pkey, null); const v = sv && sv.v ? gaps.map((_, k) => sv.v[k] || "") : gaps.map(() => ""); valsRef.current = v; setVals0(v); setChecked0(!!(sv && sv.c)); });
    const [shown, setShown] = useState(false);
    const ok = gaps.map((g, k) => g.some((a) => normAns(a) === normAns(vals[k])));
    let gi = -1;
    return h("div", { className: "rounded-3xl border border-slate-200 bg-white p-5 shadow-floating" },
      h("p", { className: "whitespace-pre-line text-sm leading-loose text-slate-800" }, h("span", { className: "mr-2 font-bold text-primary" }, i + 1, "."), parts.map((p, k) => {
        if (k % 2 === 0) return h(React.Fragment, { key: k }, rich(p));
        gi += 1; const g = gi;
        const st = !checked ? "border-slate-300 focus:border-primary" : ok[g] ? "border-emerald-400 bg-emerald-50 text-emerald-800" : "border-rose-400 bg-rose-50 text-rose-700";
        return h("span", { key: k, className: "inline-flex max-w-full items-baseline gap-1" },
          h("input", { value: shown ? gaps[g][0] : vals[g], readOnly: shown, onChange: (e) => { const n = vals.slice(); n[g] = e.target.value; setVals(n); setChecked(false); },
            "aria-label": `Chỗ trống ${g + 1}`, autoCapitalize: "off", autoComplete: "off", spellCheck: false,
            style: { width: `${Math.max(5, gaps[g][0].length + 2)}ch`, maxWidth: "calc(100vw - 7rem)" },
            className: `mx-1 rounded-lg border-b-2 border-t-0 border-x-0 bg-slate-50 px-1.5 py-0.5 text-center text-sm font-semibold outline-none ${st}` }));
      })),
      h("div", { className: "mt-3 flex flex-wrap items-center gap-2" },
        h("button", { onClick: () => setChecked(true), className: "rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-white" }, "Kiểm tra"),
        h("button", { onClick: () => setShown(!shown), className: "rounded-full bg-primary-light px-4 py-1.5 text-xs font-semibold text-primary" }, shown ? "Ẩn đáp án" : "Xem đáp án"),
        checked && h("span", { className: `text-xs font-bold ${ok.every(Boolean) ? "text-emerald-600" : "text-rose-600"}` }, ok.every(Boolean) ? "✓ Chính xác!" : `Đúng ${ok.filter(Boolean).length}/${gaps.length}`)),
      (checked || shown) && it.explain && h("p", { className: "mt-3 text-xs leading-relaxed text-slate-600" }, "💡 ", rich(it.explain)));
  }
  /* fill: items:[…] hoặc sets:[{label, intro?, items:[…]}] (chia tab theo bài tập) */
  function Fill({ items = [], intro, img, sets, pkey }) {
    const [tab, setTab] = useState(0);
    const all = sets && sets.length ? sets : null;
    const g = all ? all[Math.min(tab, all.length - 1)] : null;
    const list = g ? g.items : items;
    const sub = g && g.intro;
    return h("div", { className: "mx-auto max-w-3xl space-y-4" },
      intro && h("p", { className: "rounded-3xl bg-primary-light p-4 text-sm leading-relaxed text-slate-700" }, rich(intro)),
      img && h("figure", { className: "rounded-3xl border border-slate-200 bg-white p-3 shadow-floating" }, h("a", { href: img, target: "_blank", rel: "noopener", title: "Mở ảnh to" }, h("img", { src: img, alt: "", loading: "lazy", className: "mx-auto w-full rounded-2xl" }))),
      all && all.length > 1 && h("div", { className: "flex flex-wrap gap-2" }, all.map((x, i) => h("button", { key: i, type: "button", onClick: () => setTab(i), className: `rounded-full px-4 py-1.5 text-sm font-bold transition ${i === tab ? "bg-primary text-white shadow" : "bg-white text-slate-600 hover:text-primary"}` }, x.label || "Bài " + (i + 1), h("span", { className: "ml-1 text-xs opacity-70" }, "(", x.items.length, ")")))),
      sub && h("p", { className: "rounded-2xl bg-white px-4 py-3 text-sm leading-relaxed text-slate-600 shadow-sm" }, rich(sub)),
      list.map((it, i) => h(FillItem, { key: tab + "-" + i, it, i, pkey: pkey ? pkey + "#" + tab + ":" + i : null })));
  }
  const wordCount = (s) => (String(s).trim().match(/[A-Za-zÀ-ỹ0-9]+(?:['’-][A-Za-zÀ-ỹ0-9]+)*/g) || []).length;
  function WriteTask({ t, i, storeKey }) {
    const [txt, setTxt] = useState(() => NVP.get("w:" + storeKey, lsGet(storeKey, "")));
    useEffect(() => { NVP.set("w:" + storeKey, txt || null); }, [txt]);
    useNvpRemote(() => setTxt(NVP.get("w:" + storeKey, "")));
    const [show, setShow] = useState(false);
    const n = wordCount(txt);
    const min = t.min || 0;
    return h("div", { className: "rounded-3xl border border-slate-200 bg-white p-5 shadow-floating" },
      h("p", { className: "text-sm font-bold leading-relaxed text-slate-900" }, h("span", { className: "mr-2 text-primary" }, "✍️ ", i + 1, "."), rich(t.prompt)),
      t.img && h("img", { src: t.img, alt: "", loading: "lazy", className: "mt-3 w-full rounded-2xl border border-slate-100" }),
      t.hint && h("p", { className: "mt-3 rounded-2xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600" }, "🧭 ", rich(t.hint)),
      h("textarea", { value: txt, rows: t.rows || 6, placeholder: t.frame || "Viết vào đây… (bài được lưu trên máy này)",
        onChange: (e) => { setTxt(e.target.value); lsSet(storeKey, e.target.value); },
        className: "mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-sm leading-relaxed text-slate-800 outline-none focus:border-primary focus:bg-white" }),
      h("div", { className: "mt-2 flex flex-wrap items-center justify-between gap-2" },
        h("span", { className: `text-xs font-bold ${min && n < min ? "text-amber-600" : "text-emerald-600"}` }, n, " từ", min ? ` / tối thiểu ${min}` : ""),
        t.model && h("button", { onClick: () => setShow(!show), className: "rounded-full bg-primary-light px-4 py-1.5 text-xs font-semibold text-primary" }, show ? "Ẩn bài mẫu" : "Viết xong → xem bài mẫu")),
      show && t.model && h("div", { className: "mt-3 rounded-2xl bg-sky-50 p-4" },
        h("p", { className: "whitespace-pre-line text-sm leading-relaxed text-slate-800" }, rich(t.model)),
        t.notes && h("ul", { className: "mt-3 space-y-1" }, t.notes.map((x, k) => h("li", { key: k, className: "text-xs leading-relaxed text-slate-600" }, "▸ ", rich(x))))));
  }
  function WriteBox({ tasks = [], lessonId, sectionId, lesson }) {
    return h("div", { className: "mx-auto max-w-3xl space-y-4" }, tasks.map((t, i) => h(WriteTask, { key: i, t, i, storeKey: `night-${courseKeyOf(lesson)}-${lessonId}-${sectionId}-w${i}` })));
  }
  function Band8Gate({ open, onToggle, info = {}, count }) {
    return h("div", { id: "band8", className: "scroll-mt-24" },
      h("div", { className: "relative overflow-hidden rounded-[30px] bg-peach p-6 text-white shadow-floating sm:rounded-[36px] sm:p-8" },
        h("span", { "aria-hidden": "true", className: "pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border-[28px] border-white/15" }),
        h("span", { "aria-hidden": "true", className: "pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full border-[22px] border-white/10" }),
        h("div", { className: "relative flex flex-col items-center gap-5 sm:flex-row" },
          h("div", { className: "relative shrink-0" },
            h("span", { className: "absolute -left-2 -top-2 flex h-12 w-12 items-center justify-center rounded-full bg-ink text-xl text-amber-300 shadow-lg" }, "★"),
            h("div", { className: "flex h-32 w-32 items-center justify-center rounded-[28px] bg-white/25" }, h(Sticker, { ira: info.sticker || "trophy_school_boy.webp", className: "nv-float h-28 w-28" }))),
          h("div", { className: "flex-1 text-center sm:text-left" },
            h("p", { className: "text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/80" }, "Nâng cao · ", count, " phần"),
            h("h2", { className: "mt-1 text-2xl font-extrabold leading-tight sm:text-3xl" }, info.title || "Nội dung Band 8"),
            h("p", { className: "mt-2 text-sm leading-relaxed text-white/90 [&_*]:!text-white [&_b]:underline [&_b]:decoration-white/50 [&_strong]:underline" }, rich(info.desc || "Dành cho bạn nhắm 7.0+. Học cùng giáo viên trên lớp hoặc tự đọc ở nhà.")),
            h("button", { onClick: onToggle, "aria-expanded": open,
              className: `mt-5 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold shadow-lg transition hover:-translate-y-0.5 ${open ? "bg-white text-peach-dark" : "bg-ink text-white"}` },
              open ? "Thu gọn Band 8" : "★ Mở nội dung Band 8", h("span", { "aria-hidden": "true" }, open ? "▴" : "▾"))))));
  }
  /* ===================== TIẾNG TRUNG (khoahoc/tiengtrung/…) =====================
     Bật khi lesson.lang = "zh-CN" (hoặc thư mục tiengtrung). Giọng đọc zh-CN (máy không có giọng Trung → phát bằng Google TTS),
     pinyin tô màu theo thanh, thẻ chữ Hán có hoạt hình nét bút + tập viết (Hanzi Writer), hội thoại nhập vai,
     xếp câu, nghe – gõ, phản xạ nói có chấm bằng micro, tự giới thiệu bằng tên Hán Việt.
     Các loại phần mới: hanzi · zhgrammar · zhdialogue · zhbuild · zhdict · zhspeak · zhintro · zhsound · zhtone */
  const ZH_LANG = () => (/^zh/.test(ACCENT) ? ACCENT : "zh-CN");
  const zhHasVoice = (lang) => { if (!TTS_OK) return false; const vs = window.speechSynthesis.getVoices() || []; return vs.some((v) => v.lang && v.lang.replace("_", "-").toLowerCase().startsWith(lang.slice(0, 2).toLowerCase() === "zh" ? lang.toLowerCase().slice(0, 5) : lang.toLowerCase())) || vs.some((v) => /^zh|^cmn/i.test(v.lang || "")); };
  let zhAudio = null;
  function speakZh(text, rate = 0.85) {
    return new Promise((resolve) => {
      const clean = String(text || "").replace(/[A-Za-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü'\/()]/g, "").trim();
      if (!clean) return resolve();
      try { if (TTS_OK) window.speechSynthesis.cancel(); if (zhAudio) { zhAudio.pause(); zhAudio = null; } } catch (e) {}
      const lang = ZH_LANG();
      if (TTS_OK && zhHasVoice(lang)) {
        try {
          const u = new SpeechSynthesisUtterance(clean);
          u.lang = lang;
          const vs = window.speechSynthesis.getVoices() || [];
          const v = vs.find((x) => x.lang === lang && /Google|Natural|Premium|Enhanced|Xiaoxiao|Yunxi|Huihui|Tingting/i.test(x.name)) || vs.find((x) => x.lang === lang) || vs.find((x) => /^zh|^cmn/i.test(x.lang || ""));
          if (v) u.voice = v;
          u.rate = rate;
          let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
          u.onend = fin; u.onerror = fin;
          setTimeout(fin, 1500 + clean.length * 600 / rate);
          window.speechSynthesis.speak(u);
          return;
        } catch (e) {}
      }
      try {
        const a = new Audio("https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=" + (lang === "zh-TW" ? "zh-TW" : "zh-CN") + "&ttsspeed=" + (rate < 0.75 ? "0.24" : "1") + "&q=" + encodeURIComponent(clean.slice(0, 190)));
        zhAudio = a; a.onended = resolve; a.onerror = resolve; a.play().catch(resolve);
      } catch (e) { resolve(); }
    });
  }
  const zhStop = () => { try { if (TTS_OK) window.speechSynthesis.cancel(); if (zhAudio) zhAudio.pause(); } catch (e) {} };
  /* Pinyin tô màu theo thanh: 1 đỏ · 2 cam · 3 xanh lá · 4 xanh dương · nhẹ xám */
  const ZH_MARKS = { "ā": "a1", "á": "a2", "ǎ": "a3", "à": "a4", "ē": "e1", "é": "e2", "ě": "e3", "è": "e4", "ī": "i1", "í": "i2", "ǐ": "i3", "ì": "i4", "ō": "o1", "ó": "o2", "ǒ": "o3", "ò": "o4", "ū": "u1", "ú": "u2", "ǔ": "u3", "ù": "u4", "ǖ": "v1", "ǘ": "v2", "ǚ": "v3", "ǜ": "v4", "ü": "v0" };
  const ZH_TONE_COLOR = ["#94A3B8", "#E11D48", "#EA8A00", "#16A34A", "#2563EB"];
  function zhBase(s) { let b = "", tones = []; for (const c of s) { const lc = c.toLowerCase(); const m = ZH_MARKS[lc]; if (m) { b += m[0]; tones.push(+m[1]); } else { b += lc; tones.push(0); } } return { b, tones }; }
  function zhSplitWord(w) {
    const { b, tones } = zhBase(w);
    const out = []; let i = 0;
    while (i < b.length) {
      const rest = b.slice(i);
      let m = null;
      if (/^[a-zv]/.test(rest)) {
        const re = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(iang|iong|uang|ueng|ang|eng|ing|ong|uan|uai|ian|iao|van|ve|vn|ai|ei|ao|ou|an|en|in|un|ia|ie|iu|ua|uo|ue|ui|er|a|o|e|i|u|v|r)/;
        m = rest.match(re);
        if (m) {
          let len = m[0].length;
          // "n"/"ng" cuối âm tiết nhưng ký tự sau là nguyên âm → trả "n"/"g" về âm tiết sau
          const after = rest[len];
          if (after && /[aeiouv]/.test(after) && /ng?$/.test(m[0]) && m[0].length > 1) len -= 1;
          const tone = tones.slice(i, i + len).find((t) => t > 0) || 0;
          out.push({ s: w.slice(i, i + len), t: tone });
          i += len; continue;
        }
      }
      out.push({ s: w[i], t: -1 }); i++;
    }
    return out;
  }
  function Py({ text, className = "", plain }) {
    if (!text) return null;
    if (plain) return h("span", { className }, text);
    const parts = String(text).split(/(\s+|[,.!?;:，。！？、'’"“”()（）…\-]+)/);
    return h("span", { className: "nv-py " + className }, parts.map((p, i) => {
      if (!p || /^[\s,.!?;:，。！？、'’"“”()（）…\-]+$/.test(p)) return p;
      return zhSplitWord(p).map((x, j) => x.t < 0 ? x.s : h("span", { key: i + "-" + j, style: { color: ZH_TONE_COLOR[x.t] } }, x.s));
    }));
  }
  const zhStripTone = (s) => zhBase(String(s || "")).b.replace(/v/g, "u").replace(/[^a-z]/g, "");
  const zhStripHan = (s) => String(s || "").replace(/[^㐀-鿿]/g, "");
  function zhLcs(a, b) {
    const A = [...a], B = [...b]; const dp = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
    for (let i = 1; i <= A.length; i++) for (let j = 1; j <= B.length; j++) dp[i][j] = A[i - 1] === B[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    const hit = new Array(A.length).fill(false); let i = A.length, j = B.length;
    while (i > 0 && j > 0) { if (A[i - 1] === B[j - 1]) { hit[i - 1] = true; i--; j--; } else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--; }
    return { n: dp[A.length][B.length], hit };
  }
  function ZhSpeak({ text, rate, label, className = "", small }) {
    const [on, setOn] = useState(false);
    return h("button", { type: "button", onClick: (e) => { e.stopPropagation(); setOn(true); speakZh(text, rate).then(() => setOn(false)); }, "aria-label": "Nghe: " + text, title: rate && rate < 0.75 ? "Nghe chậm" : "Nghe",
      className: `inline-flex shrink-0 items-center gap-1 rounded-full ${small ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"} font-bold transition ${on ? "bg-primary text-white nv-zh-pulse" : "bg-primary-light text-primary hover:brightness-95"} ${className}` },
      h("span", { "aria-hidden": "true" }, rate && rate < 0.75 ? "🐢" : "🔊"), label && h("span", null, label));
  }
  /* Một câu tiếng Trung: chữ Hán (to) · pinyin · nghĩa — bấm chữ để nghe */
  function ZhLine({ zh, py, vi, size = "md", showPy = true, showVi = true, showHz = true, active, extra }) {
    const big = size === "lg" ? "text-2xl sm:text-3xl" : size === "sm" ? "text-lg" : "text-xl sm:text-2xl";
    return h("div", { className: `min-w-0 flex-1 ${active ? "nv-zh-active" : ""}` },
      showPy && py && h("p", { className: "text-[13px] font-semibold leading-snug tracking-wide sm:text-sm" }, h(Py, { text: py })),
      h("p", { onClick: () => speakZh(zh), className: `nv-hz cursor-pointer ${big} leading-snug text-ink transition hover:text-primary ${showHz ? "" : "nv-zh-blur"}` }, zh),
      showVi && vi && h("p", { className: "mt-0.5 text-sm text-slate-500" }, rich(vi)), extra);
  }
  /* ---------- Hanzi Writer (nạp khi cần) ---------- */
  let hwP = null;
  function loadHW() {
    if (window.HanziWriter) return Promise.resolve(window.HanziWriter);
    if (hwP) return hwP;
    hwP = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/hanzi-writer@3.7.2/dist/hanzi-writer.min.js"; s.onload = () => res(window.HanziWriter); s.onerror = rej; document.head.appendChild(s); });
    return hwP;
  }
  const TIANZI = (sz) => `<svg xmlns="http://www.w3.org/2000/svg" width="${sz}" height="${sz}" style="position:absolute;inset:0;pointer-events:none"><rect x="1" y="1" width="${sz - 2}" height="${sz - 2}" fill="none" stroke="#E7B9B9" stroke-width="2"/><line x1="0" y1="0" x2="${sz}" y2="${sz}" stroke="#F1D3D3" stroke-dasharray="5 5"/><line x1="${sz}" y1="0" x2="0" y2="${sz}" stroke="#F1D3D3" stroke-dasharray="5 5"/><line x1="${sz / 2}" y1="0" x2="${sz / 2}" y2="${sz}" stroke="#F1D3D3" stroke-dasharray="5 5"/><line x1="0" y1="${sz / 2}" x2="${sz}" y2="${sz / 2}" stroke="#F1D3D3" stroke-dasharray="5 5"/></svg>`;
  function StrokeBox({ ch, size, mode, onDone, run }) {
    const ref = useRef(null);
    const [info, setInfo] = useState("");
    useEffect(() => {
      const el = ref.current; if (!el) return;
      el.innerHTML = TIANZI(size);
      const holder = document.createElement("div"); holder.style.position = "relative"; el.appendChild(holder);
      let alive = true, w = null;
      loadHW().then((HW) => {
        if (!alive) return;
        w = HW.create(holder, ch, { width: size, height: size, padding: 8, strokeColor: "#B91C1C", radicalColor: "#D4A017", outlineColor: "#EADADA", drawingColor: "#24242A", highlightColor: "#F59E0B", strokeAnimationSpeed: 1.1, delayBetweenStrokes: 220, showOutline: true, showCharacter: mode !== "quiz", drawingWidth: Math.max(14, size / 12) });
        HW.loadCharacterData(ch).then((d) => { if (alive && d) setInfo(d.strokes.length + " nét"); }).catch(() => {});
        if (mode === "quiz") {
          w.quiz({ onComplete: (r) => { setInfo(r.totalMistakes ? `Xong · sai ${r.totalMistakes} nét` : "Hoàn hảo! 好！"); onDone && onDone(r); } });
        } else if (mode === "anim") {
          w.animateCharacter({ onComplete: () => onDone && onDone() });
        }
      }).catch(() => { if (alive) { holder.innerHTML = `<div class="nv-hz" style="font-size:${size * 0.72}px;line-height:${size}px;text-align:center;color:#B91C1C">${ch}</div>`; setInfo("Cần mạng để xem nét"); } });
      return () => { alive = false; try { w && w.cancelQuiz && w.cancelQuiz(); } catch (e) {} };
    }, [ch, size, mode, run]);
    return h("div", { className: "flex flex-col items-center gap-1" },
      h("div", { ref, className: "relative rounded-xl bg-white", style: { width: size, height: size } }),
      h("span", { className: "text-[11px] font-bold text-slate-400" }, info || " "));
  }
  /* ---------- Thẻ chữ Hán ---------- */
  function HanziCard({ c, onOpen }) {
    const chars = [...zhStripHan(c.zh)];
    return h("button", { type: "button", onClick: () => { onOpen(c); speakZh(c.zh, 0.8); },
      className: "nv-hzcard group relative flex w-full flex-col items-stretch overflow-hidden rounded-[24px] border-2 border-primary/15 bg-white p-3 text-left shadow-floating transition hover:-translate-y-1 hover:border-primary/50" },
      h("div", { className: "flex items-center gap-3" },
        h("div", { className: "nv-tianzi relative flex shrink-0 items-center justify-center", style: { minWidth: 76, height: 76, padding: "0 6px" } },
          h("span", { className: `nv-hz text-primary ${chars.length > 2 ? "text-[30px]" : chars.length > 1 ? "text-[38px]" : "text-[52px]"} leading-none` }, c.zh)),
        (c.ira || c.img) && h("img", { src: c.ira ? IRA_BASE + c.ira : c.img, alt: "", loading: "lazy", className: "nv-float ml-auto h-16 w-16 object-contain sm:h-[72px] sm:w-[72px]", onError: (e) => { e.currentTarget.style.display = "none"; } })),
      h("p", { className: "mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-bold" }, h(Py, { text: c.py }), c.hv && h("span", { className: "nv-seal" }, c.hv)),
      h("p", { className: "text-sm font-semibold leading-snug text-ink" }, rich(c.vi)),
      c.pos && h("p", { className: "mt-1 text-[11px] font-semibold text-slate-400" }, c.pos),
      h("span", { className: "mt-2 inline-flex items-center gap-1 text-[11px] font-extrabold text-primary opacity-70 group-hover:opacity-100" }, "✍ Nét bút · ví dụ →"));
  }
  /* Lục thư 六书: xác định cách cấu tạo chữ trước, rồi mới phân tích.
     Thẻ: lt: [[chữ, "thanh" | "tuong" | "chi" | "hoi" | "chuyen" | "gia" (ghép bằng +, vd "thanh+gia"), "phân tích"]] */
  const LUC_THU = {
    tuong: ["象形", "Tượng hình", "vẽ lại hình dáng sự vật", "bg-sky-100 text-sky-800 border-sky-300"],
    chi: ["指事", "Chỉ sự", "thêm ký hiệu để chỉ ý trừu tượng", "bg-violet-100 text-violet-800 border-violet-300"],
    hoi: ["会意", "Hội ý", "ghép nghĩa của các bộ phận", "bg-emerald-100 text-emerald-800 border-emerald-300"],
    thanh: ["形声", "Hình thanh", "một phần chỉ nghĩa (hình) + một phần chỉ âm (thanh)", "bg-rose-100 text-rose-800 border-rose-300"],
    chuyen: ["转注", "Chuyển chú", "chữ cùng gốc, cùng nghĩa, giải nghĩa cho nhau", "bg-orange-100 text-orange-800 border-orange-300"],
    gia: ["假借", "Giả tá", "mượn chữ có sẵn cùng âm để ghi từ khác", "bg-slate-200 text-slate-700 border-slate-300"]
  };
  function LucThu({ c }) {
    const [help, setHelp] = useState(false);
    const rows = c.lt || [];
    return h("div", { className: "rounded-2xl border border-amber-200 bg-amber-50 p-3" },
      h("div", { className: "flex items-center justify-between gap-2" },
        h("p", { className: "text-[11px] font-extrabold uppercase tracking-widest text-amber-700" }, "Lục thư ", h("span", { className: "nv-hz normal-case tracking-normal" }, "六书"), " · cấu tạo chữ"),
        h("button", { onClick: () => setHelp(!help), className: "rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-amber-700 shadow-sm" }, help ? "Ẩn" : "6 loại là gì?")),
      help && h("div", { className: "mt-2 grid gap-1 sm:grid-cols-2" }, Object.keys(LUC_THU).map((k) => { const t = LUC_THU[k]; return h("p", { key: k, className: "text-[11px] leading-snug text-slate-600" }, h("span", { className: `mr-1 inline-block rounded-md border px-1.5 font-bold ${t[3]}` }, h("span", { className: "nv-hz" }, t[0]), " ", t[1]), t[2]); })),
      rows.length ? h("div", { className: "mt-2 space-y-2" }, rows.map((r, k) => h("div", { key: k, className: "rounded-xl bg-white/80 p-2" },
        h("div", { className: "flex flex-wrap items-center gap-1.5" },
          h("button", { onClick: () => speakZh(r[0], 0.8), className: "nv-hz text-2xl leading-none text-primary" }, r[0]),
          String(r[1] || "").split("+").map((x) => LUC_THU[x.trim()]).filter(Boolean).map((t, q) => h("span", { key: q, className: `rounded-lg border px-2 py-0.5 text-xs font-extrabold ${t[3]}` }, h("span", { className: "nv-hz" }, t[0]), " · ", t[1]))),
        h("p", { className: "mt-1 text-sm leading-relaxed text-ink" }, rich(r[2]))))) :
      h("p", { className: "mt-1 text-sm leading-relaxed text-ink" }, rich(c.parts)));
  }
  function HanziModal({ c, onClose, onNav }) {
    const chars = [...zhStripHan(c.zh)];
    const [mode, setMode] = useState("anim");
    const [run, setRun] = useState(0);
    const [ci, setCi] = useState(0);
    useEffect(() => { setCi(0); setMode("anim"); setRun((r) => r + 1); }, [c.zh]);
    useEffect(() => {
      const k = (e) => { if (e.key === "Escape") onClose(); else if (e.key === "ArrowRight") onNav(1); else if (e.key === "ArrowLeft") onNav(-1); };
      window.addEventListener("keydown", k); document.documentElement.classList.add("nv-modal-open");
      return () => { window.removeEventListener("keydown", k); document.documentElement.classList.remove("nv-modal-open"); };
    }, [onClose, onNav]);
    const size = Math.min(210, Math.floor(Math.min(window.innerWidth, 600) - 90));
    const bs = Math.max(72, Math.min(chars.length > 1 ? 150 : 210, Math.floor((Math.min(window.innerWidth, 600) - 60) / chars.length) - 8));
    const animNext = () => { if (mode === "anim" && ci < chars.length - 1) setTimeout(() => setCi((x) => x + 1), 350); };
    return h("div", { className: "nv-hzmodal fixed inset-0 z-[34] flex items-end justify-center bg-ink/60 px-0 pt-20 sm:items-center sm:px-4 sm:pb-4 sm:pt-24", onClick: onClose },
      h("div", { onClick: (e) => e.stopPropagation(), className: "nv-zh-pop relative max-h-full w-full max-w-2xl overflow-y-auto rounded-t-[30px] bg-[#FFFBF3] p-4 shadow-2xl sm:rounded-[30px] sm:p-6" },
        h("div", { className: "nv-cloudband pointer-events-none absolute inset-x-0 top-0 h-3 rounded-t-[30px]" }),
        h("div", { className: "flex items-start justify-between gap-3" },
          h("div", null,
            h("p", { className: "text-xl font-bold" }, h(Py, { text: c.py })),
            h("p", { className: "text-base font-bold text-ink" }, rich(c.vi), c.hv && h("span", { className: "ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800" }, "Hán Việt: ", c.hv)),
            c.pos && h("p", { className: "text-xs font-semibold text-slate-400" }, c.pos)),
          h("div", { className: "flex shrink-0 gap-1.5" },
            h(ZhSpeak, { text: c.zh }), h(ZhSpeak, { text: c.zh, rate: 0.55 }),
            h("button", { onClick: onClose, "aria-label": "Đóng", className: "rounded-full bg-white px-3 py-1 text-sm font-bold text-slate-500 shadow-sm" }, "✕"))),
        h("div", { className: "mt-4 flex flex-col items-center gap-3 sm:flex-row sm:items-start" },
          h("div", { className: "flex flex-col items-center" },
            h("div", { className: "flex flex-wrap justify-center gap-2" }, chars.map((ch, i) => {
              if (mode === "quiz" && i !== ci) return null;
              if (mode === "anim" && i > ci) return null;
              return h(StrokeBox, { key: ch + i + mode + run, ch, size: mode === "anim" ? bs : size, mode: mode === "quiz" ? "quiz" : i === ci ? "anim" : "show", onDone: i === ci ? animNext : null, run });
            })),
            chars.length > 1 && h("div", { className: "mt-1 flex gap-1" }, chars.map((ch, i) => h("button", { key: i, onClick: () => { setCi(i); setRun((r) => r + 1); }, className: `nv-hz rounded-lg px-2.5 py-1 text-lg ${i === ci ? "bg-primary text-white" : "bg-white text-primary"}` }, ch))),
            h("div", { className: "mt-2 flex flex-wrap justify-center gap-2" },
              h("button", { onClick: () => { setMode("anim"); setCi(0); setRun((r) => r + 1); }, className: `rounded-full px-4 py-2 text-xs font-extrabold ${mode === "anim" ? "bg-primary text-white" : "bg-white text-primary shadow-sm"}` }, "▶ Xem viết"),
              h("button", { onClick: () => { setMode("quiz"); setRun((r) => r + 1); }, className: `rounded-full px-4 py-2 text-xs font-extrabold ${mode === "quiz" ? "bg-amber-400 text-ink" : "bg-white text-amber-700 shadow-sm"}` }, "✍ Tự viết (chấm nét)"))),
          h("div", { className: "min-w-0 flex-1 space-y-3" },
            (c.lt || c.parts) && h(LucThu, { c }),
            c.tip && h("div", { className: "rounded-2xl bg-primary-light p-3" },
              h("p", { className: "text-[11px] font-extrabold uppercase tracking-widest text-primary" }, "Mẹo nhớ"),
              h("p", { className: "mt-1 text-sm leading-relaxed text-ink" }, rich(c.tip))),
            c.also && h("div", { className: "flex flex-wrap gap-1.5" }, c.also.map((a, i) => h("button", { key: i, onClick: () => speakZh(a[0]), className: "rounded-xl bg-white px-2.5 py-1.5 text-left shadow-sm" }, h("span", { className: "nv-hz text-base text-primary" }, a[0]), " ", h(Py, { text: a[1], className: "text-xs" }), h("span", { className: "block text-[11px] text-slate-500" }, a[2])))))),
        (c.ex || []).length > 0 && h("div", { className: "mt-4 space-y-2" },
          h("p", { className: "text-[11px] font-extrabold uppercase tracking-widest text-slate-400" }, "Ví dụ — bấm chữ để nghe"),
          c.ex.map((e, i) => h("div", { key: i, className: "flex items-start gap-2 rounded-2xl bg-white p-3 shadow-sm" }, h(ZhLine, { zh: e.zh, py: e.py, vi: e.vi, size: "sm" }), h(ZhSpeak, { text: e.zh, small: true }), h(ZhSpeak, { text: e.zh, rate: 0.55, small: true })))),
        h("div", { className: "mt-4 flex justify-between gap-2" },
          h("button", { onClick: () => onNav(-1), className: "rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-600 shadow-sm" }, "← Từ trước"),
          h("button", { onClick: () => onNav(1), className: "rounded-full bg-ink px-4 py-2 text-sm font-bold text-white" }, "Từ sau →"))));
  }
  function HanziSection({ s }) {
    const groups = s.groups || [{ cards: s.cards }];
    const all = groups.flatMap((g) => g.cards || []);
    const [open, setOpen] = useState(null);
    const [quiz, setQuiz] = useState(false);
    const nav = useCallback((d) => setOpen((c) => { const i = all.indexOf(c); const n = all[(i + d + all.length) % all.length]; speakZh(n.zh, 0.8); return n; }), [all.length]);
    return h("div", null,
      h("div", { className: "mb-4 flex flex-wrap items-center gap-2" },
        h("button", { onClick: () => setQuiz(!quiz), className: `rounded-full px-4 py-2 text-xs font-extrabold transition ${quiz ? "bg-ink text-white" : "bg-white text-ink shadow-sm"}` }, quiz ? "← Về thẻ từ" : "🎴 Lật thẻ tự kiểm tra"),
        h("span", { className: "text-xs text-slate-500" }, "Bấm thẻ → xem nét bút, chiết tự, ví dụ, tự viết bằng ngón tay / chuột.")),
      quiz ? h(HanziFlash, { cards: all, pkey: s.id }) :
      groups.map((g, gi) => h("div", { key: gi, className: gi ? "mt-8" : "" },
        g.label && h("p", { className: "mb-3 flex items-center gap-2 text-sm font-extrabold text-ink" }, h("span", { className: "nv-knot" }), g.label, h("span", { className: "text-xs font-semibold text-slate-400" }, "· ", (g.cards || []).length, " từ")),
        h("div", { className: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" }, (g.cards || []).map((c, i) => h(HanziCard, { key: c.zh + i, c, onOpen: setOpen }))))),
      open && h(HanziModal, { c: open, onClose: () => setOpen(null), onNav: nav }));
  }
  /* Lật thẻ: nhìn chữ Hán → nhớ pinyin + nghĩa (hoặc ngược lại) */
  function HanziFlash({ cards, pkey }) {
    const [dir, setDir] = useState("hz");
    const [order, setOrder] = useState(() => cards.map((_, i) => i));
    const [i, setI] = useState(0);
    const [flip, setFlip] = useState(false);
    const [known, setKnown] = useState(() => NVP.get(`zhflash-${pkey}`, {}));
    const c = cards[order[i]] || cards[0];
    const mark = (ok) => { const k = { ...known, [c.zh]: ok }; setKnown(k); NVP.set(`zhflash-${pkey}`, k); setFlip(false); setI((x) => (x + 1) % order.length); };
    const shuffle = () => { const o = cards.map((_, j) => j).sort(() => Math.random() - 0.5); setOrder(o); setI(0); setFlip(false); };
    const nKnown = Object.values(known).filter(Boolean).length;
    useEffect(() => { if (dir === "audio" && !flip) speakZh(c.zh, 0.8); }, [i, dir]);
    const front = dir === "hz" ? h("span", { className: "nv-hz text-6xl text-primary sm:text-7xl" }, c.zh)
      : dir === "vi" ? h("span", { className: "px-4 text-center text-2xl font-extrabold text-ink" }, rich(c.vi))
      : h("button", { onClick: (e) => { e.stopPropagation(); speakZh(c.zh, 0.8); }, className: "flex h-24 w-24 items-center justify-center rounded-full bg-primary text-4xl text-white shadow-premium" }, "🔊");
    return h("div", { className: "mx-auto max-w-md" },
      h("div", { className: "mb-3 flex flex-wrap items-center justify-center gap-1.5" },
        [["hz", "Chữ → nghĩa"], ["vi", "Nghĩa → chữ"], ["audio", "Nghe → chữ"]].map(([k, l]) => h("button", { key: k, onClick: () => { setDir(k); setFlip(false); }, className: `rounded-full px-3 py-1.5 text-xs font-bold ${dir === k ? "bg-primary text-white" : "bg-white text-slate-600 shadow-sm"}` }, l)),
        h("button", { onClick: shuffle, className: "rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-600 shadow-sm" }, "🔀 Trộn")),
      h("div", { onClick: () => { setFlip(!flip); if (!flip) speakZh(c.zh, 0.8); }, className: "perspective-1000 h-64 cursor-pointer select-none" },
        h("div", { className: "flip-card-inner", style: { transform: flip ? "rotateY(180deg)" : "none" } },
          h("div", { className: "flip-card-front nv-tianzi-lg flex flex-col items-center justify-center rounded-[28px] border-2 border-primary/20 bg-white shadow-floating" }, front, h("span", { className: "absolute bottom-3 text-[11px] font-bold text-slate-400" }, "Chạm để lật")),
          h("div", { className: "flip-card-back flex flex-col items-center justify-center gap-1 rounded-[28px] bg-primary p-5 text-center text-white shadow-premium" },
            h("span", { className: "nv-hz text-5xl" }, c.zh),
            h("span", { className: "rounded-full bg-white px-3 py-1 text-lg font-bold" }, h(Py, { text: c.py })),
            h("span", { className: "text-lg font-extrabold" }, rich(c.vi)), c.hv && h("span", { className: "text-xs text-white/75" }, "Hán Việt: ", c.hv)))),
      h("div", { className: "mt-3 flex items-center justify-between gap-2" },
        h("button", { onClick: () => mark(false), className: "flex-1 rounded-2xl bg-white py-3 text-sm font-extrabold text-rose-600 shadow-sm" }, "✗ Chưa nhớ"),
        h("span", { className: "text-xs font-bold text-slate-500" }, i + 1, "/", order.length, " · nhớ ", nKnown),
        h("button", { onClick: () => mark(true), className: "flex-1 rounded-2xl bg-emerald-500 py-3 text-sm font-extrabold text-white shadow-sm" }, "✓ Nhớ rồi")));
  }
  /* ---------- Ngữ pháp ---------- */
  function ZhGrammar({ points }) {
    const [i, setI] = useState(0);
    const p = points[i] || {};
    return h("div", null,
      h("div", { className: "nv-noscroll -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1" }, points.map((x, k) => h("button", { key: k, onClick: () => setI(k), className: `shrink-0 rounded-full px-4 py-2 text-sm font-extrabold transition ${k === i ? "bg-primary text-white shadow-premium" : "bg-white text-slate-600 hover:text-primary"}` }, h("span", { className: "nv-hz mr-1" }, x.tag || ""), x.name))),
      h("div", { className: "grid gap-4 lg:grid-cols-5" },
        h("div", { className: "space-y-3 lg:col-span-2" },
          p.formula && h("div", { className: "nv-scroll relative rounded-[24px] p-5 text-center" },
            h("p", { className: "text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-800/70" }, "Công thức"),
            [].concat(p.formula).map((f, k) => h("p", { key: k, className: "nv-hz mt-2 text-lg font-bold leading-relaxed text-ink sm:text-xl" }, rich(f)))),
          p.uses && h("ul", { className: "space-y-2" }, p.uses.map((u, k) => h("li", { key: k, className: "flex gap-2 rounded-2xl bg-white p-3 text-sm leading-relaxed text-slate-700 shadow-sm" }, h("span", { className: "text-primary" }, "◆"), h("span", null, rich(u))))),
          p.note && h("div", { className: "rounded-2xl border-l-4 border-amber-400 bg-amber-50 p-3 text-sm leading-relaxed text-ink" }, "💡 ", rich(p.note))),
        h("div", { className: "space-y-2 lg:col-span-3" },
          (p.examples || []).map((e, k) => h("div", { key: k, className: "flex items-start gap-2 rounded-2xl bg-white p-3 shadow-sm" }, h("span", { className: "mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-extrabold text-primary" }, k + 1), h(ZhLine, { zh: e.zh, py: e.py, vi: e.vi, size: "sm" }), h(ZhSpeak, { text: e.zh, small: true }))),
          (p.wrong || []).map((w, k) => h("div", { key: "w" + k, className: "rounded-2xl bg-rose-50 p-3 text-sm" },
            h("p", null, "❌ ", h("span", { className: "nv-hz text-base text-rose-600 line-through decoration-rose-300" }, w.bad)),
            h("p", null, "✅ ", h("span", { className: "nv-hz text-base text-emerald-700" }, w.good), w.py && h(Py, { text: " " + w.py, className: "ml-1 text-xs" })),
            w.why && h("p", { className: "mt-1 text-xs text-slate-600" }, rich(w.why)))))));
  }
  /* ---------- Hội thoại: nghe cả bài · nhập vai · ẩn chữ để shadowing ---------- */
  function ZhDialogue({ s }) {
    const scenes = s.scenes || [{ title: s.sceneTitle, lines: s.lines }];
    const [si, setSi] = useState(0);
    const sc = scenes[si];
    const [opt, setOpt] = useState({ py: true, vi: true, hz: true });
    const [act, setAct] = useState(-1);
    const [role, setRole] = useState(null);
    const [count, setCount] = useState(0);
    const stopRef = useRef(false);
    const who = [...new Set(sc.lines.map((l) => l.who))];
    const play = async (myRole) => {
      stopRef.current = false; setRole(myRole || null);
      for (let k = 0; k < sc.lines.length; k++) {
        if (stopRef.current) break;
        setAct(k);
        const l = sc.lines[k];
        if (myRole && l.who === myRole) {
          const secs = Math.max(3, Math.ceil(zhStripHan(l.zh).length * 0.55) + 2);
          for (let t = secs; t > 0 && !stopRef.current; t--) { setCount(t); await new Promise((r) => setTimeout(r, 1000)); }
          setCount(0);
        } else await speakZh(l.zh, 0.85);
        await new Promise((r) => setTimeout(r, 250));
      }
      setAct(-1); setRole(null);
    };
    const stop = () => { stopRef.current = true; zhStop(); setAct(-1); setCount(0); setRole(null); };
    useEffect(() => () => { stopRef.current = true; }, []);
    const tog = (k, l) => h("button", { onClick: () => setOpt({ ...opt, [k]: !opt[k] }), className: `rounded-full px-3 py-1.5 text-xs font-bold ${opt[k] ? "bg-ink text-white" : "bg-white text-slate-500 shadow-sm"}` }, (opt[k] ? "✓ " : "") + l);
    return h("div", null,
      scenes.length > 1 && h("div", { className: "nv-noscroll mb-3 flex gap-2 overflow-x-auto pb-1" }, scenes.map((x, k) => h("button", { key: k, onClick: () => { stop(); setSi(k); }, className: `shrink-0 rounded-full px-4 py-2 text-sm font-extrabold ${k === si ? "bg-primary text-white" : "bg-white text-slate-600"}` }, x.title))),
      h("div", { className: "mb-3 flex flex-wrap items-center gap-2" },
        act < 0 ? h("button", { onClick: () => play(null), className: "rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-white shadow-premium" }, "▶ Nghe cả đoạn")
          : h("button", { onClick: stop, className: "rounded-full bg-rose-500 px-4 py-2 text-xs font-extrabold text-white" }, "■ Dừng"),
        act < 0 && who.map((w) => h("button", { key: w, onClick: () => play(w), className: "rounded-full bg-amber-400 px-3 py-2 text-xs font-extrabold text-ink" }, "🎭 Mình vai ", w)),
        h("span", { className: "mx-1 h-5 w-px bg-slate-300" }), tog("hz", "Chữ Hán"), tog("py", "Pinyin"), tog("vi", "Tiếng Việt")),
      sc.desc && h("p", { className: "mb-3 text-sm text-slate-600" }, rich(sc.desc)),
      h("div", { className: "space-y-2.5" }, sc.lines.map((l, k) => {
        const side = who.indexOf(l.who) % 2 === 1;
        const mine = role && l.who === role;
        return h("div", { key: k, className: `flex items-end gap-2 ${side ? "flex-row-reverse" : ""}` },
          h("span", { className: `flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${side ? "bg-amber-400 text-ink" : "bg-primary text-white"}` }, l.av || l.who.slice(0, 2)),
          h("div", { className: `relative max-w-[85%] rounded-[22px] p-3 shadow-sm transition sm:max-w-[75%] ${k === act ? (mine ? "bg-amber-100 ring-4 ring-amber-300" : "bg-white ring-4 ring-primary/40") : "bg-white"} ${side ? "rounded-br-md" : "rounded-bl-md"}` },
            h("p", { className: "mb-0.5 text-[11px] font-extrabold text-slate-400" }, l.who, k === act && mine && count > 0 ? h("span", { className: "ml-2 rounded-full bg-amber-400 px-2 text-ink" }, "Bạn nói! ", count) : null),
            h("div", { className: "flex items-start gap-2" }, h(ZhLine, { zh: l.zh, py: l.py, vi: l.vi, showPy: opt.py && !(mine && k === act), showVi: opt.vi, showHz: opt.hz && !(mine && k === act && !opt.py), size: "md" }), h(ZhSpeak, { text: l.zh, small: true }))));
      })),
      sc.note && h("div", { className: "mt-4 rounded-2xl border-l-4 border-amber-400 bg-amber-50 p-3 text-sm text-ink" }, "💡 ", rich(sc.note)));
  }
  /* ---------- Xếp chữ thành câu ---------- */
  function ZhBuild({ items, pkey }) {
    const [i, setI] = useState(0);
    const it = items[i];
    const shuf = (n) => { const o = [...Array(n).keys()]; for (let tries = 0; tries < 8; tries++) { o.sort(() => Math.random() - 0.5); if (o.some((x, k) => x !== k)) break; } return o; };
    const [pool, setPool] = useState(() => shuf(it.words.length));
    const [pick, setPick] = useState([]);
    const [res, setRes] = useState(null);
    const [score, setScore] = useState(() => NVP.get(`zhbuild-${pkey}`, {}));
    useEffect(() => { setPool(shuf(items[i].words.length)); setPick([]); setRes(null); }, [i]);
    const check = () => {
      const got = pick.map((k) => it.words[k]).join("");
      const ok = got === it.words.join("") || (it.alt || []).some((a) => a.replace(/\s/g, "") === got);
      setRes(ok); const sc = { ...score, [i]: ok }; setScore(sc); NVP.set(`zhbuild-${pkey}`, sc);
      if (ok) speakZh(it.words.join(""), 0.85);
    };
    const nOk = Object.values(score).filter(Boolean).length;
    return h("div", { className: "mx-auto max-w-2xl" },
      h("div", { className: "mb-3 flex items-center justify-between text-xs font-bold text-slate-500" }, h("span", null, "Câu ", i + 1, "/", items.length), h("span", null, "Đúng ", nOk, "/", items.length)),
      h("div", { className: "rounded-[26px] bg-white p-4 shadow-floating sm:p-5" },
        h("p", { className: "text-base font-bold text-ink" }, "🇻🇳 ", rich(it.vi)),
        h("div", { className: `mt-3 flex min-h-[64px] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-2 ${res === true ? "border-emerald-400 bg-emerald-50" : res === false ? "border-rose-300 bg-rose-50" : "border-primary/25 bg-[#FFFBF3]"}` },
          pick.length === 0 && h("span", { className: "px-2 text-sm text-slate-400" }, "Chạm các chữ bên dưới theo đúng thứ tự…"),
          pick.map((k, j) => h("button", { key: j, onClick: () => { setPick(pick.filter((_, x) => x !== j)); setRes(null); }, className: "nv-chip nv-hz rounded-xl bg-primary px-3 py-2 text-lg text-white shadow-sm" }, it.words[k])),
          res === true && h("span", { className: "nv-stamp ml-auto" }, "好")),
        h("div", { className: "mt-3 flex flex-wrap gap-2" }, pool.filter((k) => !pick.includes(k)).map((k) => h("button", { key: k, onClick: () => { setPick([...pick, k]); setRes(null); }, className: "nv-chip nv-hz rounded-xl border-2 border-primary/20 bg-white px-3 py-2 text-lg text-ink hover:border-primary" }, it.words[k]))),
        res !== null && h("div", { className: "mt-3 rounded-2xl bg-panel p-3" },
          h("p", { className: `text-sm font-extrabold ${res ? "text-emerald-600" : "text-rose-600"}` }, res ? "Chính xác! 太好了！" : "Chưa đúng — đáp án:"),
          h("div", { className: "mt-1 flex items-start gap-2" }, h(ZhLine, { zh: it.words.join(""), py: it.py, size: "sm" }), h(ZhSpeak, { text: it.words.join(""), small: true })),
          it.explain && h("p", { className: "mt-1 text-xs text-slate-600" }, rich(it.explain))),
        h("div", { className: "mt-4 flex gap-2" },
          h("button", { onClick: () => setI((i - 1 + items.length) % items.length), className: "rounded-full bg-panel px-4 py-2.5 text-sm font-bold text-slate-600" }, "←"),
          h("button", { onClick: () => { setPick([]); setRes(null); }, className: "rounded-full bg-panel px-4 py-2.5 text-sm font-bold text-slate-600" }, "↺"),
          h("button", { onClick: check, disabled: pick.length !== it.words.length, className: "flex-1 rounded-full bg-primary py-2.5 text-sm font-extrabold text-white disabled:opacity-40" }, "Kiểm tra"),
          h("button", { onClick: () => setI((i + 1) % items.length), className: "rounded-full bg-ink px-4 py-2.5 text-sm font-bold text-white" }, "→"))));
  }
  /* ---------- Nghe – gõ (chấp nhận chữ Hán hoặc pinyin không dấu) ---------- */
  function ZhDictation({ items, pkey }) {
    const [ans, setAns] = useState(() => NVP.get(`zhdict-${pkey}`, {}));
    const save = (a) => { setAns(a); NVP.set(`zhdict-${pkey}`, a); };
    const judge = (it, v) => { const hz = zhStripHan(v); if (hz) return hz === zhStripHan(it.zh); const p = zhStripTone(v); return !!p && p === zhStripTone(it.py); };
    const nOk = items.filter((it, k) => ans[k] && ans[k].c && judge(it, ans[k].v)).length;
    return h("div", { className: "mx-auto max-w-3xl" },
      h("p", { className: "mb-3 text-xs font-bold text-slate-500" }, "Gõ chữ Hán (bàn phím tiếng Trung) ", h("b", null, "hoặc"), " pinyin không dấu (vd: ni jiao shenme mingzi). Đúng ", nOk, "/", items.length),
      h("div", { className: "space-y-2.5" }, items.map((it, k) => {
        const a = ans[k] || { v: "", c: false };
        const ok = a.c && judge(it, a.v);
        return h("div", { key: k, className: `rounded-[22px] bg-white p-3 shadow-sm ring-2 ${a.c ? (ok ? "ring-emerald-300" : "ring-rose-200") : "ring-transparent"}` },
          h("div", { className: "flex items-center gap-2" },
            h("span", { className: "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-extrabold text-primary" }, k + 1),
            h(ZhSpeak, { text: it.zh }), h(ZhSpeak, { text: it.zh, rate: 0.55 }),
            h("input", { value: a.v, onChange: (e) => save({ ...ans, [k]: { v: e.target.value, c: false } }), onKeyDown: (e) => { if (e.key === "Enter") save({ ...ans, [k]: { v: a.v, c: true } }); }, placeholder: "Nghe rồi gõ…", className: "nv-hz min-w-0 flex-1 rounded-xl border border-slate-200 bg-[#FFFBF3] px-3 py-2 text-base outline-none focus:border-primary" }),
            h("button", { onClick: () => save({ ...ans, [k]: { v: a.v, c: true } }), className: "rounded-xl bg-ink px-3 py-2 text-xs font-extrabold text-white" }, "✓")),
          a.c && h("div", { className: "mt-2 flex items-start gap-2 pl-10" }, h("span", { className: "text-lg" }, ok ? "✅" : "❌"), h(ZhLine, { zh: it.zh, py: it.py, vi: it.vi, size: "sm" })));
      })));
  }
  /* ---------- Bảng âm (pinyin): bấm ô để nghe ---------- */
  function ZhSound({ groups }) {
    const [on, setOn] = useState(null);
    const play = async (key, zh, rate) => { setOn(key); await speakZh(zh, rate || 0.7); setOn(null); };
    return h("div", { className: "mx-auto max-w-4xl space-y-5" }, groups.map((g, gi) =>
      h("div", { key: gi, className: "rounded-[26px] bg-white p-4 shadow-sm" },
        g.label && h("div", { className: "mb-1 text-sm font-extrabold text-ink" }, g.label),
        g.note && h("p", { className: "mb-3 text-xs leading-relaxed text-slate-500" }, rich(g.note)),
        h("div", { className: `grid gap-2 ${g.cols === 2 ? "grid-cols-2" : g.cols === 3 ? "grid-cols-3" : g.cols === 6 ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-2 sm:grid-cols-4"}` }, (g.items || []).map((it, k) => {
          const key = gi + "-" + k;
          return h("button", { key, onClick: () => play(key, it.zh, g.rate), className: `group rounded-2xl border px-2 py-2.5 text-center transition hover:-translate-y-0.5 hover:shadow ${on === key ? "border-primary bg-primary-light" : "border-slate-200 bg-[#FFFBF3]"}` },
            h("div", { className: "text-xl font-extrabold leading-tight" }, h(Py, { text: it.py })),
            it.zh && h("div", { className: "nv-hz mt-0.5 text-sm text-slate-600" }, it.zh),
            it.vi && h("div", { className: "mt-0.5 text-[11px] leading-snug text-slate-400" }, it.vi));
        })))));
  }
  /* ---------- Nghe đoán thanh điệu / âm ---------- */
  function ZhTone({ items, pkey }) {
    const [ans, setAns] = useState(() => NVP.get(`zhtone-${pkey}`, {}));
    const save = (a) => { setAns(a); NVP.set(`zhtone-${pkey}`, a); };
    const nDone = Object.keys(ans).length;
    const nOk = items.filter((it, k) => ans[k] !== undefined && it.opts[ans[k]] === it.py).length;
    return h("div", { className: "mx-auto max-w-3xl" },
      h("div", { className: "mb-3 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500" }, "Bấm 🔊 nghe rồi chọn pinyin đúng. Đúng ", h("b", { className: "text-primary" }, nOk), "/", items.length,
        nDone > 0 && h("button", { onClick: () => save({}), className: "ml-auto rounded-full bg-ink px-3 py-1.5 text-[11px] font-extrabold text-white" }, "↺ Làm lại")),
      h("div", { className: "grid gap-2.5 sm:grid-cols-2" }, items.map((it, k) => {
        const a = ans[k];
        return h("div", { key: k, className: `rounded-[22px] bg-white p-3 shadow-sm ring-2 ${a === undefined ? "ring-transparent" : it.opts[a] === it.py ? "ring-emerald-300" : "ring-rose-200"}` },
          h("div", { className: "flex items-center gap-2" },
            h("span", { className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-extrabold text-primary" }, k + 1),
            h(ZhSpeak, { text: it.zh }), h(ZhSpeak, { text: it.zh, rate: 0.55 }),
            a !== undefined && h("span", { className: "nv-hz text-lg" }, it.zh),
            a !== undefined && it.vi && h("span", { className: "text-xs text-slate-500" }, it.vi)),
          h("div", { className: "mt-2 grid grid-cols-4 gap-1.5" }, it.opts.map((o, j) => {
            const picked = a === j, right = o === it.py;
            return h("button", { key: j, disabled: a !== undefined, onClick: () => save({ ...ans, [k]: j }), className: `rounded-xl border px-1 py-2 text-base font-extrabold ${a === undefined ? "border-slate-200 bg-[#FFFBF3] hover:border-primary" : right ? "border-emerald-400 bg-emerald-50" : picked ? "border-rose-300 bg-rose-50" : "border-slate-100 bg-white opacity-60"}` }, a === undefined ? h("span", { className: "text-ink" }, o) : h(Py, { text: o }));
          })));
      })));
  }
  /* ---------- Phản xạ nói: đọc tiếng Việt → nói tiếng Trung → micro chấm ---------- */
  const ZH_SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  function ZhSpeakDrill({ items, pkey, secs = 6 }) {
    const [i, setI] = useState(0);
    const it = items[i];
    const [show, setShow] = useState(false);
    const [heard, setHeard] = useState("");
    const [listen, setListen] = useState(false);
    const [t, setT] = useState(0);
    const [best, setBest] = useState(() => NVP.get(`zhspeak-${pkey}`, {}));
    const recRef = useRef(null);
    useEffect(() => { setShow(false); setHeard(""); setT(0); }, [i]);
    useEffect(() => { if (t <= 0) return; const id = setTimeout(() => { if (t === 1) setShow(true); setT(t - 1); }, 1000); return () => clearTimeout(id); }, [t]);
    const target = zhStripHan(it.zh);
    const cmp = heard ? zhLcs(target, zhStripHan(heard)) : null;
    const pct = cmp ? Math.round((cmp.n / Math.max(1, target.length)) * 100) : null;
    const rec = () => {
      if (!ZH_SR) return;
      try { recRef.current && recRef.current.abort(); } catch (e) {}
      const r = new ZH_SR(); recRef.current = r;
      r.lang = ZH_LANG(); r.interimResults = true; r.maxAlternatives = 3; r.continuous = false;
      setHeard(""); setListen(true); setT(0);
      r.onresult = (e) => { let s = ""; for (let k = 0; k < e.results.length; k++) s += e.results[k][0].transcript; setHeard(s); };
      r.onend = () => { setListen(false); setShow(true); };
      r.onerror = () => setListen(false);
      r.start();
    };
    useEffect(() => { if (pct == null || listen) return; if ((best[i] || 0) < pct) { const b = { ...best, [i]: pct }; setBest(b); NVP.set(`zhspeak-${pkey}`, b); } }, [listen]);
    const avg = items.length ? Math.round(items.reduce((s2, _, k) => s2 + (best[k] || 0), 0) / items.length) : 0;
    return h("div", { className: "mx-auto max-w-2xl" },
      h("div", { className: "mb-3 flex items-center justify-between text-xs font-bold text-slate-500" }, h("span", null, "Câu ", i + 1, "/", items.length), h("span", null, "Điểm nói trung bình: ", h("b", { className: "text-primary" }, avg, "%"))),
      h("div", { className: "nv-tianzi-lg relative overflow-hidden rounded-[28px] bg-white p-5 text-center shadow-floating sm:p-7" },
        h("p", { className: "text-[11px] font-extrabold uppercase tracking-[0.2em] text-slate-400" }, "Nói câu này bằng tiếng Trung"),
        h("p", { className: "mt-2 text-xl font-extrabold leading-snug text-ink sm:text-2xl" }, rich(it.vi)),
        it.hint && h("p", { className: "mt-1 text-xs font-semibold text-amber-700" }, "Gợi ý: ", rich(it.hint)),
        t > 0 && h("div", { className: "nv-zh-pulse mx-auto mt-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-400 text-2xl font-extrabold text-ink" }, t),
        h("div", { className: "mt-5 flex flex-wrap justify-center gap-2" },
          ZH_SR ? h("button", { onClick: rec, className: `rounded-full px-5 py-3 text-sm font-extrabold text-white shadow-premium ${listen ? "nv-zh-pulse bg-rose-500" : "bg-primary"}` }, listen ? "🎙 Đang nghe… nói đi!" : "🎙 Bấm rồi nói")
            : h("button", { onClick: () => setT(secs), className: "rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white" }, "⏱ Nói trong ", secs, " giây"),
          h("button", { onClick: () => setShow(!show), className: "rounded-full bg-panel px-5 py-3 text-sm font-extrabold text-slate-600" }, show ? "Ẩn đáp án" : "Xem đáp án")),
        heard && h("div", { className: "mt-4 rounded-2xl bg-panel p-3 text-left" },
          h("p", { className: "text-[11px] font-extrabold uppercase tracking-widest text-slate-400" }, "Máy nghe được"),
          h("p", { className: "nv-hz text-lg text-ink" }, heard),
          pct != null && !listen && h("div", { className: "mt-2" },
            h("div", { className: "flex flex-wrap gap-0.5" }, [...target].map((ch, k) => h("span", { key: k, className: `nv-hz rounded px-1 text-xl ${cmp.hit[k] ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-600"}` }, ch))),
            h("p", { className: `mt-1 text-sm font-extrabold ${pct >= 85 ? "text-emerald-600" : pct >= 60 ? "text-amber-600" : "text-rose-600"}` }, pct, "% · ", pct >= 85 ? "Rất chuẩn! 很好！" : pct >= 60 ? "Khá rồi, nói lại chữ đỏ" : "Nghe mẫu rồi thử lại nhé"))),
        show && h("div", { className: "nv-zh-pop mt-4 flex items-start gap-2 rounded-2xl bg-primary-light p-3 text-left" }, h(ZhLine, { zh: it.zh, py: it.py, size: "md" }), h(ZhSpeak, { text: it.zh, small: true }), h(ZhSpeak, { text: it.zh, rate: 0.55, small: true }))),
      !ZH_SR && h("p", { className: "mt-2 text-center text-[11px] text-slate-400" }, "Trình duyệt này chưa nhận giọng nói — dùng Chrome / Edge để được chấm bằng micro."),
      h("div", { className: "mt-3 flex gap-2" },
        h("button", { onClick: () => setI((i - 1 + items.length) % items.length), className: "flex-1 rounded-full bg-white py-3 text-sm font-bold text-slate-600 shadow-sm" }, "← Câu trước"),
        h("button", { onClick: () => setI((i + 1) % items.length), className: "flex-1 rounded-full bg-ink py-3 text-sm font-bold text-white" }, "Câu sau →")));
  }
  /* ---------- Tự giới thiệu: tên Hán Việt + khung câu ---------- */
  const ZH_HO = { "nguyễn": ["阮", "Ruǎn"], "trần": ["陈", "Chén"], "lê": ["黎", "Lí"], "phạm": ["范", "Fàn"], "hoàng": ["黄", "Huáng"], "huỳnh": ["黄", "Huáng"], "phan": ["潘", "Pān"], "vũ": ["武", "Wǔ"], "võ": ["武", "Wǔ"], "đặng": ["邓", "Dèng"], "bùi": ["裴", "Péi"], "đỗ": ["杜", "Dù"], "hồ": ["胡", "Hú"], "ngô": ["吴", "Wú"], "dương": ["杨", "Yáng"], "lý": ["李", "Lǐ"], "đinh": ["丁", "Dīng"], "trương": ["张", "Zhāng"], "mai": ["梅", "Méi"], "lương": ["梁", "Liáng"], "đoàn": ["段", "Duàn"], "vương": ["王", "Wáng"], "trịnh": ["郑", "Zhèng"], "lâm": ["林", "Lín"], "tạ": ["谢", "Xiè"], "cao": ["高", "Gāo"], "hà": ["何", "Hé"], "tô": ["苏", "Sū"], "châu": ["周", "Zhōu"], "chu": ["朱", "Zhū"], "triệu": ["赵", "Zhào"], "lưu": ["刘", "Liú"], "quách": ["郭", "Guō"], "thái": ["蔡", "Cài"], "tăng": ["曾", "Zēng"], "từ": ["徐", "Xú"], "kiều": ["乔", "Qiáo"], "đào": ["陶", "Táo"], "khổng": ["孔", "Kǒng"], "tôn": ["孙", "Sūn"] };
  const ZH_TEN = { "an": ["安", "Ān"], "anh": ["英", "Yīng"], "bảo": ["宝", "Bǎo"], "bình": ["平", "Píng"], "chi": ["芝", "Zhī"], "công": ["公", "Gōng"], "cường": ["强", "Qiáng"], "dung": ["蓉", "Róng"], "dũng": ["勇", "Yǒng"], "duy": ["维", "Wéi"], "dương": ["阳", "Yáng"], "đạt": ["达", "Dá"], "đức": ["德", "Dé"], "giang": ["江", "Jiāng"], "hà": ["河", "Hé"], "hải": ["海", "Hǎi"], "hạnh": ["幸", "Xìng"], "hằng": ["姮", "Héng"], "hiền": ["贤", "Xián"], "hiếu": ["孝", "Xiào"], "hoa": ["花", "Huā"], "hoài": ["怀", "Huái"], "hoàng": ["黄", "Huáng"], "hồng": ["红", "Hóng"], "huệ": ["惠", "Huì"], "hùng": ["雄", "Xióng"], "hương": ["香", "Xiāng"], "huy": ["辉", "Huī"], "huyền": ["玄", "Xuán"], "khánh": ["庆", "Qìng"], "khoa": ["科", "Kē"], "kiên": ["坚", "Jiān"], "lan": ["兰", "Lán"], "linh": ["玲", "Líng"], "long": ["龙", "Lóng"], "ly": ["璃", "Lí"], "mai": ["梅", "Méi"], "minh": ["明", "Míng"], "my": ["美", "Měi"], "nam": ["南", "Nán"], "nga": ["娥", "É"], "ngân": ["银", "Yín"], "nghĩa": ["义", "Yì"], "ngọc": ["玉", "Yù"], "nhi": ["儿", "Ér"], "nhung": ["绒", "Róng"], "phong": ["风", "Fēng"], "phúc": ["福", "Fú"], "phương": ["芳", "Fāng"], "quang": ["光", "Guāng"], "quân": ["军", "Jūn"], "quốc": ["国", "Guó"], "quỳnh": ["琼", "Qióng"], "sơn": ["山", "Shān"], "tâm": ["心", "Xīn"], "tân": ["新", "Xīn"], "thành": ["成", "Chéng"], "thảo": ["草", "Cǎo"], "thắng": ["胜", "Shèng"], "thanh": ["青", "Qīng"], "thị": ["氏", "Shì"], "thu": ["秋", "Qiū"], "thùy": ["垂", "Chuí"], "thủy": ["水", "Shuǐ"], "thư": ["书", "Shū"], "tiến": ["进", "Jìn"], "toàn": ["全", "Quán"], "trang": ["庄", "Zhuāng"], "trí": ["智", "Zhì"], "trung": ["忠", "Zhōng"], "tú": ["秀", "Xiù"], "tuấn": ["俊", "Jùn"], "tùng": ["松", "Sōng"], "uyên": ["鸳", "Yuān"], "văn": ["文", "Wén"], "vân": ["云", "Yún"], "việt": ["越", "Yuè"], "vy": ["薇", "Wēi"], "xuân": ["春", "Chūn"], "yến": ["燕", "Yàn"], "đông": ["东", "Dōng"], "hưng": ["兴", "Xīng"], "lộc": ["禄", "Lù"], "nhật": ["日", "Rì"], "hạ": ["夏", "Xià"], "đăng": ["灯", "Dēng"], "hiệp": ["侠", "Xiá"], "khôi": ["魁", "Kuí"], "lực": ["力", "Lì"], "thịnh": ["盛", "Shèng"], "tài": ["才", "Cái"], "trường": ["长", "Cháng"], "vinh": ["荣", "Róng"], "đào": ["桃", "Táo"], "diệp": ["叶", "Yè"] };
  function zhName(full) {
    const ws = String(full || "").trim().toLowerCase().normalize("NFC").split(/\s+/).filter(Boolean);
    if (!ws.length) return null;
    const out = ws.map((w, k) => (k === 0 ? ZH_HO[w] || ZH_TEN[w] : ZH_TEN[w] || ZH_HO[w]) || [null, w]);
    const cap = (x) => x ? x[0].toUpperCase() + x.slice(1) : x;
    const py0 = out[0][0] ? out[0][1] : cap(out[0][1]);
    const given = cap(out.slice(1).map((x) => (x[0] ? x[1].toLowerCase() : x[1])).reduce((a, x, k) => (k === 0 ? x : a + (/^[aeoāáǎàēéěèōóǒò]/.test(x) ? "'" : "") + x), ""));
    return { zh: out.map((x) => x[0] || "□").join(""), py: py0 + (given ? " " + given : ""), miss: out.filter((x) => !x[0]).map((x) => x[1]), sur: out[0] };
  }
  function ZhIntro({ s }) {
    const KEY = `zhintro-${s.id}`;
    const [f, setF] = useState(() => NVP.get(KEY, { name: "", nat: 0, job: 0, fam: 4, lang: 0, friend: true }));
    const set = (p) => { const n = { ...f, ...p }; setF(n); NVP.set(KEY, n); };
    const nats = s.nations || [], jobs = s.jobs || [], langs = s.langs || [];
    const nm = zhName(f.name) || { zh: "阮国安", py: "Ruǎn Guó'ān", sur: ["阮", "Ruǎn"], miss: [] };
    const nat = nats[f.nat] || ["越南人", "Yuènánrén", "người Việt Nam"], job = jobs[f.job] || ["学生", "xuésheng", "học sinh"], lg = langs[f.lang] || ["汉语", "Hànyǔ", "tiếng Trung"];
    const NUM = ["", "一", "两", "三", "四", "五", "六", "七", "八", "九", "十"], NUMPY = ["", "yī", "liǎng", "sān", "sì", "wǔ", "liù", "qī", "bā", "jiǔ", "shí"];
    const lines = [
      { zh: "大家好！我来介绍一下儿。", py: "Dàjiā hǎo! Wǒ lái jièshào yíxiàr.", vi: "Chào mọi người! Để mình giới thiệu một chút." },
      { zh: `我姓${nm.sur[0] || "阮"}，叫${nm.zh}。`, py: `Wǒ xìng ${nm.sur[1] || "Ruǎn"}, jiào ${nm.py}.`, vi: `Mình họ ${(f.name || "Nguyễn").split(" ")[0]}, tên là ${f.name || "Nguyễn Quốc An"}.` },
      { zh: `我是${nat[0]}。`, py: `Wǒ shì ${nat[1]}.`, vi: `Mình là ${nat[2]}.` },
      { zh: `我是${job[0]}。`, py: `Wǒ shì ${job[1]}.`, vi: `Mình là ${job[2]}.` },
      { zh: `我家有${NUM[f.fam]}口人。`, py: `Wǒ jiā yǒu ${NUMPY[f.fam]} kǒu rén.`, vi: `Nhà mình có ${f.fam} người.` },
      { zh: `我学习${lg[0]}。`, py: `Wǒ xuéxí ${lg[1]}.`, vi: `Mình học ${lg[2]}.` },
      f.friend && { zh: "我有一个中国朋友。", py: "Wǒ yǒu yí ge Zhōngguó péngyou.", vi: "Mình có một người bạn Trung Quốc." },
      { zh: "认识大家，我很高兴！", py: "Rènshi dàjiā, wǒ hěn gāoxìng!", vi: "Rất vui được làm quen với mọi người!" }
    ].filter(Boolean);
    const all = lines.map((l) => l.zh).join("");
    const [act, setAct] = useState(-1);
    const playAll = async () => { for (let k = 0; k < lines.length; k++) { setAct(k); await speakZh(lines[k].zh, 0.85); } setAct(-1); };
    const sel = (label, val, opts, key) => h("label", { className: "block" }, h("span", { className: "mb-1 block text-[11px] font-extrabold uppercase tracking-widest text-slate-400" }, label),
      h("select", { value: val, onChange: (e) => set({ [key]: +e.target.value }), className: "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold" }, opts.map((o, k) => h("option", { key: k, value: k }, o[0] + "  " + o[1] + " — " + o[2]))));
    return h("div", { className: "grid gap-4 lg:grid-cols-5" },
      h("div", { className: "space-y-3 rounded-[26px] bg-white p-4 shadow-floating lg:col-span-2" },
        h("label", { className: "block" }, h("span", { className: "mb-1 block text-[11px] font-extrabold uppercase tracking-widest text-slate-400" }, "Họ tên tiếng Việt của bạn"),
          h("input", { value: f.name, onChange: (e) => set({ name: e.target.value }), placeholder: "vd: Nguyễn Quốc An", className: "w-full rounded-xl border border-slate-200 bg-[#FFFBF3] px-3 py-2.5 text-base font-semibold outline-none focus:border-primary" })),
        h("div", { className: "flex items-center gap-3 rounded-2xl bg-primary-light p-3" },
          h("span", { className: "nv-seal nv-seal-lg" }, nm.zh),
          h("div", { className: "min-w-0" }, h("p", { className: "text-[11px] font-extrabold uppercase tracking-widest text-primary" }, "Tên Hán Việt"), h("p", { className: "text-lg font-bold" }, h(Py, { text: nm.py })),
            nm.miss.length > 0 && h("p", { className: "text-[11px] text-rose-600" }, "Chưa có trong từ điển: ", nm.miss.join(", "), " — hỏi giáo viên chữ Hán nhé!"))),
        sel("Quốc tịch", f.nat, nats, "nat"), sel("Nghề nghiệp", f.job, jobs, "job"), sel("Đang học", f.lang, langs, "lang"),
        h("label", { className: "block" }, h("span", { className: "mb-1 block text-[11px] font-extrabold uppercase tracking-widest text-slate-400" }, "Nhà có mấy người: ", f.fam),
          h("input", { type: "range", min: 2, max: 10, value: f.fam, onChange: (e) => set({ fam: +e.target.value }), className: "w-full accent-primary" })),
        h("label", { className: "flex items-center gap-2 text-sm font-semibold text-slate-600" }, h("input", { type: "checkbox", checked: f.friend, onChange: () => set({ friend: !f.friend }), className: "h-4 w-4 accent-primary" }), "Có một người bạn Trung Quốc")),
      h("div", { className: "nv-scroll-paper rounded-[26px] p-4 sm:p-6 lg:col-span-3" },
        h("div", { className: "mb-3 flex flex-wrap items-center gap-2" },
          h("button", { onClick: playAll, className: "rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-white shadow-premium" }, "▶ Nghe cả bài"),
          h("button", { onClick: () => speakZh(all, 0.6), className: "rounded-full bg-white px-4 py-2 text-xs font-extrabold text-primary shadow-sm" }, "🐢 Nghe chậm"),
          h("span", { className: "text-xs text-slate-500" }, "Đọc to theo, rồi luyện nói ở phần sau.")),
        h("div", { className: "space-y-2" }, lines.map((l, k) => h("div", { key: k, className: `flex items-start gap-2 rounded-2xl p-2 transition ${k === act ? "bg-white ring-2 ring-primary/40" : ""}` }, h(ZhLine, { zh: l.zh, py: l.py, vi: l.vi, size: "md" }), h(ZhSpeak, { text: l.zh, small: true })))),
        ZH_SR && h("div", { className: "mt-4" }, h(ZhSpeakDrill, { items: lines.map((l) => ({ vi: l.vi, zh: l.zh, py: l.py })), pkey: s.id + "-say" }))));
  }

  /* ---------- Trang trí phong cách Anh–Mỹ (các khoá tiếng Anh) ---------- */
  const EN_PAT = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='220' height='150' viewBox='0 0 220 150'><g fill='none' stroke='#F2C46D' stroke-opacity='.17' stroke-width='2' stroke-linejoin='round'><path d='M22 120V52h18v68M22 52l9-16 9 16M26 66h10M31 72a5 5 0 1 0 .1 0'/><rect x='70' y='92' width='52' height='26' rx='5'/><path d='M74 100h10v8H74zM88 100h10v8H88zM102 100h10v8h-10zM70 112h52'/><circle cx='82' cy='120' r='4'/><circle cx='110' cy='120' r='4'/><path d='M150 34h26v6a13 13 0 0 1-26 0z'/><path d='M176 38c6 0 6 8 0 8'/><path d='M146 54h34'/><path d='M190 98l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'/><path d='M150 128c6-8 14-8 20 0'/><path d='M60 22h22v14H60zM60 22l11 8 11-8'/></g></svg>`);
  const EN_CSS = `
  html.nv-west:not(.night-present) body { background-color: var(--nv-west-bg, #1B2443); background-image: url("${EN_PAT}"); background-size: 220px 150px; }
  .nv-bunting { position: absolute; left: 0; right: 0; top: 0; height: 26px; pointer-events: none; z-index: 4; background-image: url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='96' height='26' viewBox='0 0 96 26'><path d='M0 2Q48 10 96 2' fill='none' stroke='rgba(255,255,255,.7)' stroke-width='1.5'/><path d='M4 3l14 1-7 18z' fill='@C1'/><path d='M28 5l14 1-7 18z' fill='#FFFFFF'/><path d='M52 6l14 0-7 18z' fill='@C2'/><path d='M76 4l14-1-7 18z' fill='#FFE08A'/></svg>")}"); background-repeat: repeat-x; background-size: 96px 26px; }
  @keyframes nvSway { 0%,100% { transform: rotate(-1.5deg); } 50% { transform: rotate(1.5deg); } }
  .nv-bunting { transform-origin: 50% 0; animation: nvSway 5s ease-in-out infinite; }
  .nv-stamp-en { position: absolute; z-index: 6; width: 86px; padding: 7px; background: #FFF8E7; transform: rotate(8deg); box-shadow: 0 6px 16px rgba(0,0,0,.18);
    border-radius: 3px; outline: 3px dotted #FFF8E7; outline-offset: 2px; }
  .nv-stamp-en > div { border: 2px solid var(--nv-c1); border-radius: 4px; padding: 6px 2px; text-align: center; color: #1B2443; font: 800 10px/1.2 'Plus Jakarta Sans', sans-serif; letter-spacing: .06em; }
  .nv-postcard { background: #FFFBF2; border: 2px solid #F0E2C4; background-image: repeating-linear-gradient(135deg, var(--nv-c1) 0 10px, #fff 10px 20px, var(--nv-c2) 20px 30px, #fff 30px 40px); background-size: 100% 8px; background-repeat: no-repeat; }
  .nv-postcard-in { background: #FFFBF2; }
  .nv-tape { position: absolute; top: -12px; left: 50%; width: 92px; height: 24px; transform: translateX(-50%) rotate(-3deg); background: rgba(250,204,21,.55); box-shadow: 0 1px 2px rgba(0,0,0,.08); }
  @media (prefers-reduced-motion: reduce) { .nv-bunting { animation: none; } }
  @media print { .nv-bunting, .nv-stamp-en { display: none !important; } }
  `;
  /* Góc văn hoá: mỗi buổi 1 tấm "bưu thiếp" — chọn theo chủ đề bài (từ khoá), không khớp thì theo số buổi */
  const EN_CULTURE = [
    { k: /queue|line|wait|bus|xếp hàng/i, img: "gyouretsu.webp", flag: "🇬🇧", place: "Anh", title: "Người Anh rất mê xếp hàng", text: "Ở Anh, chen hàng (queue-jumping) bị coi là cực kỳ bất lịch sự. Dù chỉ có 2 người chờ xe buýt, họ vẫn tự xếp thành hàng.", say: "Excuse me, is this the end of the queue?", vi: "Xin lỗi, đây là cuối hàng phải không ạ?" },
    { k: /weather|rain|season|thời tiết|small talk/i, img: "thumbnail_rain_kasa_6242.webp", flag: "🇬🇧", place: "Anh", title: "Mở lời bằng… thời tiết", text: "Người Anh hay bắt chuyện bằng thời tiết — một chủ đề an toàn, ai cũng nói được. Đây là cách 'làm quen' kinh điển.", say: "Lovely weather today, isn't it?", vi: "Hôm nay trời đẹp nhỉ?" },
    { k: /tea|drink|coffee|cafe|đồ uống/i, img: "herb_tea_5126.webp", flag: "🇬🇧", place: "Anh", title: "“A cuppa” — tách trà quốc dân", text: "Người Anh uống khoảng 100 triệu tách trà mỗi ngày. Mời ai đó uống trà là cách thân thiện để bắt đầu câu chuyện.", say: "Fancy a cuppa?", vi: "Làm một tách trà không?" },
    { k: /restaurant|food|eat|order|menu|nhà hàng|ăn/i, img: "food_hamburger_1250.webp", flag: "🇺🇸", place: "Mỹ", title: "Tiền tip ở Mỹ", text: "Ở nhà hàng Mỹ, khách thường để lại tip 15–20% hoá đơn, vì lương phục vụ phần lớn đến từ tip.", say: "Could we get the check, please?", vi: "Cho chúng tôi xin hoá đơn nhé." },
    { k: /sorry|apolog|xin lỗi|polite|lịch sự/i, img: "syazai_business_woman_3220.webp", flag: "🇬🇧", place: "Anh", title: "Một ngày nói “sorry” cả chục lần", text: "Người Anh nói sorry cả khi người khác va vào mình. Nó giống “xin lỗi / cho qua” hơn là nhận lỗi.", say: "Oh, sorry — after you!", vi: "Ồ xin lỗi — bạn đi trước đi!" },
    { k: /friend|thank|cheers|bạn bè/i, img: "nomikai_happy_business_1349.webp", flag: "🇬🇧", place: "Anh", title: "“Cheers” không chỉ để cụng ly", text: "Ở Anh, “cheers” còn có nghĩa là “cảm ơn” hoặc “tạm biệt” — nghe rất thân thiện, tự nhiên.", say: "Cheers, mate!", vi: "Cảm ơn nha bạn!" },
    { k: /christmas|holiday|festival|lễ|tết/i, img: "christmas_family_6361.webp", flag: "🇬🇧", place: "Anh – Mỹ", title: "Giáng sinh là dịp đoàn tụ", text: "Giống Tết của mình, Christmas là lúc cả nhà về đoàn tụ, ăn gà tây nướng và tặng quà cho nhau.", say: "Merry Christmas and a Happy New Year!", vi: "Chúc Giáng sinh vui vẻ và năm mới hạnh phúc!" },
    { k: /halloween|scary|ghost|ma/i, img: "obakeyashiki_1940.webp", flag: "🇺🇸", place: "Mỹ", title: "Halloween — 31/10", text: "Trẻ em hoá trang rồi gõ cửa từng nhà xin kẹo. Chủ nhà không cho kẹo thì… bị trêu!", say: "Trick or treat!", vi: "Cho kẹo hay bị ghẹo!" },
    { k: /sport|football|soccer|game|thể thao/i, img: "soccer_stadium_1270.webp", flag: "🇬🇧", place: "Anh – Mỹ", title: "Football hay soccer?", text: "Người Anh gọi bóng đá là football. Người Mỹ gọi là soccer, vì “football” ở Mỹ là bóng bầu dục.", say: "Which team do you support?", vi: "Bạn cổ vũ đội nào?" },
    { k: /travel|train|transport|city|direction|đường|du lịch/i, img: "train_chikatetsu_6160.webp", flag: "🇬🇧", place: "London", title: "“Mind the gap!”", text: "Câu nhắc nổi tiếng nhất trên tàu điện ngầm London: cẩn thận khe hở giữa tàu và sân ga.", say: "Could you tell me the way to the station?", vi: "Bạn chỉ giúp tôi đường ra ga được không?" },
    { k: /home|house|family|room|nhà|gia đình/i, img: "homestay_foreign_8369.webp", flag: "🇬🇧", place: "Anh – Mỹ", title: "Ở homestay: hỏi trước khi dùng", text: "Ở nhà người bản xứ, hỏi trước khi dùng bếp, máy giặt… là phép lịch sự cơ bản.", say: "Do you mind if I use the kitchen?", vi: "Tôi dùng bếp một chút được không?" },
    { k: /shop|buy|price|money|mua|tiền/i, img: "kankou_shopping_western_0950.webp", flag: "🇬🇧", place: "Anh – Mỹ", title: "“Just looking” là được", text: "Vào cửa hàng, nhân viên hỏi “Can I help you?” — chưa muốn mua thì cứ lịch sự trả lời như dưới đây.", say: "I'm just looking, thanks.", vi: "Tôi xem thôi, cảm ơn nhé." },
    { k: /work|job|business|meet|introduc|công việc|giới thiệu/i, img: "akusyu_man_woman.webp", flag: "🇺🇸", place: "Anh – Mỹ", title: "Bắt tay chắc + nhìn vào mắt", text: "Lần đầu gặp trong công việc: bắt tay chắc, nhìn vào mắt và mỉm cười — thể hiện sự tự tin, đáng tin.", say: "Nice to meet you. I'm…", vi: "Rất vui được gặp bạn. Tôi là…" },
    { k: /party|invit|celebrat|tiệc/i, img: "party_boygirl_4337.webp", flag: "🇬🇧", place: "Anh – Úc", title: "Thiệp ghi “BYOB”", text: "BYOB = Bring Your Own Bottle: khách tự mang đồ uống đến tiệc. Rất phổ biến ở Anh và Úc.", say: "Thanks for having me!", vi: "Cảm ơn đã mời mình nhé!" },
    { k: /spell|write|word|chính tả|viết/i, img: "travel_passport2_6991.webp", flag: "🇬🇧", place: "Anh vs Mỹ", title: "colour hay color?", text: "Anh viết colour, centre, travelled — Mỹ viết color, center, traveled. Bài IELTS chọn kiểu nào cũng được, miễn thống nhất.", say: "Is that British or American spelling?", vi: "Đó là cách viết Anh hay Mỹ vậy?" },
    { k: /lunch|sandwich|meal|bữa/i, img: "obentou_sandwich_1958.webp", flag: "🇬🇧", place: "Anh", title: "“Meal deal” buổi trưa", text: "Dân văn phòng Anh hay mua combo sandwich + snack + nước giá rẻ ở siêu thị, gọi là meal deal.", say: "Lunch is on me today.", vi: "Hôm nay bữa trưa mình bao." }
  ];
  function CultureCorner({ lesson }) {
    const txt = [lesson.title, lesson.subtitle, lesson.unit].join(" ");
    const n = parseInt(((location.pathname.match(/buoi-(\d+)/) || [])[1]) || "0", 10);
    const c = EN_CULTURE.find((x) => x.k.test(txt)) || EN_CULTURE[(n * 7 + 3) % EN_CULTURE.length];
    return h("section", { className: "nv-postcard relative overflow-hidden rounded-[30px] p-[2px] shadow-floating" },
      h("div", { className: "nv-postcard-in relative grid items-center gap-4 rounded-[28px] p-5 pt-7 sm:grid-cols-[180px_1fr] sm:p-6 sm:pt-8" },
        h("div", { className: "relative mx-auto w-40 rotate-[-3deg] rounded-xl bg-white p-2 pb-6 shadow-md sm:w-44" },
          h("span", { className: "nv-tape" }),
          h("img", { src: IRA_BASE + c.img, alt: "", loading: "lazy", className: "h-32 w-full object-contain sm:h-36" }),
          h("p", { className: "absolute bottom-1.5 left-0 right-0 text-center text-[11px] font-bold text-slate-500" }, c.flag, " ", c.place)),
        h("div", { className: "min-w-0" },
          h("p", { className: "text-[11px] font-extrabold uppercase tracking-[0.2em] text-primary" }, "🌍 Culture corner · Did you know?"),
          h("h3", { className: "mt-1 text-xl font-black leading-tight text-ink sm:text-2xl" }, c.title),
          h("p", { className: "mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]" }, c.text),
          h("div", { className: "mt-3 flex items-center gap-3 rounded-2xl border-2 border-dashed border-slate-300 bg-white p-3" },
            h("div", { className: "min-w-0 flex-1" },
              h("p", { className: "text-[10px] font-extrabold uppercase tracking-widest text-slate-400" }, "Nói như người bản xứ"),
              h("p", { className: "text-base font-extrabold text-primary" }, c.say),
              h("p", { className: "text-xs text-slate-500" }, c.vi)),
            h(SpeakButton, { text: c.say.replace(/…/g, ""), rate: 0.9 })))));
  }
  const EN_SEC_STICKER = { grammar: "benkyoukai_kunrenkou.webp", quiz: "teacher_saiten_woman_4997.webp", vocab: "book_2458.webp", dialogue: "cafe_talk_couple.webp", phrases: "communication_hanashiai_0612.webp", reflex: "thumbnail_yaruki_aru_suit_1724.webp", homework: "syukudai_natsuyasumi_girl_0413.webp", speak: "jikosyoukai_woman_3119.webp", write: "book_sakubun_kodomo_girl.webp", aiwrite: "book_sakubun_kodomo_girl.webp", formula: "map_open_0589.webp", models: "speech_woman_1523.webp", fill: "bunbougu_note_7561.webp", odd: "music_ongaku_kansyou_2460.webp", pairs: "music_ongaku_kansyou_2460.webp", sounds: "music_ongaku_kansyou_2460.webp", stress: "music_ongaku_kansyou_2460.webp", vowels: "music_ongaku_kansyou_2460.webp", criteria: "teacher_tensaku_woman.webp", compare: "figure_koukan_1312.webp", checklist: "document_juuyou_5315.webp", cards: "bunbougu_memo_7150.webp" };
  /* ---------- Trang trí phong cách Trung Hoa ---------- */
  const ZH_CSS = `
  html.nv-china:not(.night-present) body { background-color: #7A0E13; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='70' viewBox='0 0 120 70'%3E%3Cg fill='none' stroke='%23E8B54A' stroke-opacity='.16' stroke-width='2'%3E%3Cpath d='M10 50c0-11 9-20 20-20 4-9 13-15 23-15 13 0 24 10 25 23 9 0 16 6 16 14'/%3E%3Cpath d='M30 50c0-6 5-10 10-10s10 4 10 10'/%3E%3C/g%3E%3C/svg%3E"), radial-gradient(ellipse at top, #B3121B 0%, #7A0E13 55%, #4A070B 100%); background-size: 120px 70px, 100% 100%; }
  .nv-china .nv-hz, .nv-hz { font-family: 'Noto Serif SC', 'Songti SC', 'SimSun', serif; font-weight: 600; }
  .nv-brush { font-family: 'Ma Shan Zheng', 'Noto Serif SC', serif; font-weight: 400; }
  .nv-china h1, .nv-china h2 { font-family: 'Plus Jakarta Sans', 'Noto Serif SC', sans-serif; }
  .nv-py { font-family: 'Plus Jakarta Sans', sans-serif; letter-spacing: .01em; }
  .nv-seal { display: inline-flex; align-items: center; justify-content: center; min-width: 28px; padding: 2px 6px; border: 2px solid #B91C1C; border-radius: 6px; color: #B91C1C; background: #FFF5F2; font-size: 10px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; transform: rotate(4deg); box-shadow: inset 0 0 0 2px #FFF5F2, inset 0 0 0 3px rgba(185,28,28,.35); }
  .nv-seal-lg { font-family: 'Noto Serif SC', serif; font-size: 22px; padding: 8px 10px; background: #B91C1C; color: #FFF7E6; border-color: #7F1010; text-transform: none; box-shadow: inset 0 0 0 3px #B91C1C, inset 0 0 0 4px rgba(255,247,230,.7); }
  .nv-tianzi { background: #FFF; border: 2px solid #F0C9C9; border-radius: 14px; background-image: linear-gradient(#F6DCDC 1px, transparent 1px), linear-gradient(90deg, #F6DCDC 1px, transparent 1px); background-size: 100% 50%, 50% 100%; background-position: 0 calc(50% + .5px), calc(50% + .5px) 0; background-repeat: no-repeat; }
  .nv-tianzi-lg { background-image: linear-gradient(45deg, transparent 49.6%, rgba(200,16,46,.07) 50%, transparent 50.4%), linear-gradient(-45deg, transparent 49.6%, rgba(200,16,46,.07) 50%, transparent 50.4%); }
  .nv-hzcard:before { content: ""; position: absolute; inset: auto -30px -30px auto; width: 90px; height: 90px; border-radius: 999px; border: 14px solid rgba(212,160,23,.12); }
  .nv-knot { display: inline-block; width: 14px; height: 14px; background: #C8102E; transform: rotate(45deg); border-radius: 3px; box-shadow: 0 0 0 3px #FBE3A6; }
  .nv-scroll { background: linear-gradient(180deg, #F7E7C6, #FFF6E2 18%, #FFF6E2 82%, #F7E7C6); border: 2px solid #E2C27D; box-shadow: inset 0 0 0 6px #FFF6E2, inset 0 0 0 7px #E2C27D; }
  .nv-scroll-paper { background: #FFF8EC; border: 2px solid #F1DDB4; }
  .nv-cloudband { background: repeating-linear-gradient(90deg, #C8102E 0 18px, #D4A017 18px 24px); opacity: .9; }
  .nv-zh-blur { filter: blur(7px); }
  .nv-zh-blur:hover { filter: none; }
  @keyframes nvZhPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(200,16,46,.45); } 50% { box-shadow: 0 0 0 10px rgba(200,16,46,0); } }
  .nv-zh-pulse { animation: nvZhPulse 1.1s ease-out infinite; }
  @keyframes nvZhPop { from { transform: translateY(14px) scale(.98); opacity: 0; } to { transform: none; opacity: 1; } }
  .nv-zh-pop { animation: nvZhPop .32s cubic-bezier(.2,.9,.3,1.2); }
  @keyframes nvStamp { 0% { transform: scale(2.4) rotate(-18deg); opacity: 0; } 60% { transform: scale(.9) rotate(-8deg); opacity: 1; } 100% { transform: scale(1) rotate(-10deg); } }
  .nv-stamp { display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; border: 3px solid #C8102E; border-radius: 10px; color: #C8102E; font: 700 28px 'Ma Shan Zheng', 'Noto Serif SC', serif; animation: nvStamp .5s ease-out forwards; background: rgba(255,255,255,.7); }
  .nv-chip { transition: transform .15s; } .nv-chip:active { transform: scale(.92); }
  html.nv-modal-open { overflow: hidden; }
  html.night-present .nv-hzmodal { padding-bottom: calc(88px + env(safe-area-inset-bottom, 0px)); }
  /* đèn lồng + hoa mai */
  @keyframes nvSwing { 0%,100% { transform: rotate(-6deg); } 50% { transform: rotate(6deg); } }
  .nv-lantern { position: absolute; top: 0; transform-origin: 50% 0; animation: nvSwing 3.6s ease-in-out infinite; pointer-events: none; z-index: 5; }
  .nv-lantern.b { animation-duration: 4.4s; animation-delay: -1.2s; }
  @keyframes nvGlow { 0%,100% { filter: drop-shadow(0 0 6px rgba(255,190,60,.55)); } 50% { filter: drop-shadow(0 0 16px rgba(255,190,60,.9)); } }
  .nv-lantern svg { animation: nvGlow 2.8s ease-in-out infinite; }
  .nv-petals { position: fixed; inset: 0; pointer-events: none; z-index: 1; overflow: hidden; }
  .nv-petal { position: absolute; top: -40px; width: 16px; height: 16px; animation: nvFall linear infinite; opacity: .85; }
  @keyframes nvFall { 0% { transform: translate3d(0,-40px,0) rotate(0); } 50% { transform: translate3d(60px,50vh,0) rotate(200deg); } 100% { transform: translate3d(-20px,105vh,0) rotate(400deg); } }
  @keyframes nvStampIn { 0% { transform: scale(3) rotate(-25deg); opacity: 0; } 70% { transform: scale(.92) rotate(-10deg); opacity: 1; } 100% { transform: scale(1) rotate(-12deg); opacity: 1; } }
  .nv-hero-seal { animation: nvStampIn .9s .4s cubic-bezier(.2,.9,.3,1.3) both; }
  @keyframes nvInk { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
  .nv-ink-in { animation: nvInk 1.4s .2s ease-out both; }
  @media (prefers-reduced-motion: reduce) { .nv-lantern, .nv-petal, .nv-lantern svg, .nv-hero-seal, .nv-ink-in { animation: none !important; } .nv-petals { display: none; } }
  @media print { .nv-petals, .nv-lantern { display: none !important; } }
  `;
  function ZhLantern({ ch = "夜", left, right, size = 64, cls = "" }) {
    return h("div", { className: "nv-lantern " + cls, style: { left, right }, "aria-hidden": "true" },
      h("svg", { width: size, height: size * 1.9, viewBox: "0 0 64 122" },
        h("line", { x1: 32, y1: 0, x2: 32, y2: 22, stroke: "#E8B54A", strokeWidth: 2 }),
        h("rect", { x: 22, y: 20, width: 20, height: 7, rx: 2, fill: "#E8B54A" }),
        h("ellipse", { cx: 32, cy: 58, rx: 29, ry: 32, fill: "#D7192C" }),
        h("ellipse", { cx: 32, cy: 58, rx: 17, ry: 32, fill: "none", stroke: "#A50F1E", strokeWidth: 2 }),
        h("ellipse", { cx: 32, cy: 58, rx: 6, ry: 32, fill: "none", stroke: "#A50F1E", strokeWidth: 2 }),
        h("text", { x: 32, y: 67, textAnchor: "middle", fontSize: 24, fontFamily: "Ma Shan Zheng, Noto Serif SC, serif", fill: "#FFD978" }, ch),
        h("rect", { x: 22, y: 88, width: 20, height: 7, rx: 2, fill: "#E8B54A" }),
        [24, 28, 32, 36, 40].map((x) => h("line", { key: x, x1: x, y1: 95, x2: x, y2: 120, stroke: "#E8B54A", strokeWidth: 1.6 }))));
  }
  function ZhPetals() {
    const ps = useRef(Array.from({ length: 14 }, (_, i) => ({ l: Math.random() * 100, d: 9 + Math.random() * 10, del: -Math.random() * 18, s: 10 + Math.random() * 10, c: i % 3 ? "#F9A8B8" : "#FFD3DC" }))).current;
    return h("div", { className: "nv-petals", "aria-hidden": "true" }, ps.map((p, i) => h("svg", { key: i, className: "nv-petal", viewBox: "0 0 20 20", style: { left: p.l + "%", width: p.s, height: p.s, animationDuration: p.d + "s", animationDelay: p.del + "s" } },
      h("path", { d: "M10 1C13 5 17 7 17 11a7 7 0 0 1-14 0c0-4 4-6 7-10z", fill: p.c }), h("circle", { cx: 10, cy: 11, r: 1.6, fill: "#E8B54A" }))));
  }
  const isZhLesson = (lesson) => /^zh/.test((lesson && lesson.lang) || "") || courseKeyOf(lesson) === "tiengtrung";
  /* ===================== PHƯƠNG PHÁP IPA CỦA NIGHT — "THE EASIEST APPROACH" =====================
     type "ipamap": bảng IPA nhìn qua từng "lăng kính" (lenses) của giáo viên:
       van   — nguyên âm = PHẦN VẦN, phụ âm = ÂM ĐẦU (như tiếng Việt)
       nhom  — 12 đơn · 8 đôi · 24 phụ âm
       ueoai — 12 nguyên âm đơn gom về 6 chữ tiếng Việt U E O A I + Ơ (kèm khẩu hình)
       duoi  — nguyên âm đôi = âm đơn + đuôi (ơ / i / u) theo từng cột
       cap   — phụ âm cặp TRỐNG – MÁI: cùng khẩu hình, 1 HƠI – 1 RUNG; hàng cuối không cặp → RUNG
       vitri — vị trí đặt: môi-môi, răng-môi, răng-răng, đầu lưỡi, mình lưỡi, đít lưỡi
     Dùng: { type:"ipamap", lenses:["van","nhom","ueoai","duoi"], part:"all"|"vowels"|"cons" }
     type "ipachunk": cụm phụ âm đứng liền + tách từ dài "như đọc số điện thoại".
     Dùng: { type:"ipachunk", clusters:[{ w:"[pr]epare", ipa:"/prɪˈpeə/", n:"pr" }], words:[{ w, ipa:"/ˌsuː.pə.../" }] } */
  const NIPA_IMG = (() => { try { return new URL("img/ipa/", ENGINE_SRC || location.href).href; } catch (e) { return "../img/ipa/"; } })();
  const NIPA_FONT = { fontFamily: '"Charis SIL","Doulos SIL","Gentium Plus","Segoe UI","Noto Sans","Lucida Sans Unicode",Arial,sans-serif' };
  const NIPA_V = [
    [["iː", "sheep", "eagle · field"], ["ɪ", "ship", "busy · started"], ["ʊ", "good", "put · should"], ["uː", "moon", "grew · through"], ["ɪə", "ear", "here · career"], ["eɪ", "train", "say · plane"], null],
    [["e", "bed", "dead · said"], ["ə", "about", "police · the"], ["ɜː", "bird", "hurt · work"], ["ɔː", "door", "walk · saw"], ["ʊə", "your", "sure · tourist"], ["ɔɪ", "boy", "point · oil"], ["əʊ", "coat", "low · note"]],
    [["æ", "apple", "cat · mat"], ["ʌ", "up", "money · cut"], ["ɑː", "car", "bath · safari"], ["ɒ", "not", "what · because"], ["eə", "hair", "careful · there"], ["aɪ", "by", "high · fine"], ["aʊ", "now", "our · house"]]
  ];
  const NIPA_C = [
    [["p", "pen", "hopping · jump", 0], ["b", "ball", "hobby · herb", 1], ["t", "table", "little · watched", 0], ["d", "dog", "added · played", 1], ["tʃ", "chips", "itch · picture", 0], ["dʒ", "jam", "danger · fudge", 1], ["k", "key", "car · luck", 0], ["ɡ", "green", "hug · league", 1]],
    [["f", "fire", "laugh · phone", 0], ["v", "video", "move · of", 1], ["θ", "thick", "healthy · teeth", 0], ["ð", "mother", "this · with", 1], ["s", "see", "city · notice", 0], ["z", "zebra", "cosy · has", 1], ["ʃ", "shop", "nation · special", 0], ["ʒ", "television", "visual · leisure", 1]],
    [["m", "man", "tummy · lamb", 1], ["n", "no", "funny · knife", 1], ["ŋ", "sing", "uncle · angry", 1], ["j", "yes", "onion · view", 1], ["l", "light", "smelly · feel", 1], ["r", "right", "berry · wrong", 1], ["w", "win", "where · one", 1], ["h", "house", "hungry · who", 0]]
  ];
  const NIPA_ANCHOR = [
    { k: "U", s: ["uː", "ʊ"], dot: [73, 28.5], tip: "Chu môi tròn, lưỡi lùi về sau. **/uː/** = “u” kéo dài · **/ʊ/** = “u” ngắn, môi thả lỏng hơn.", rows: [["food /fuːd/", "foot /fʊt/"], ["pool /puːl/", "pull /pʊl/"], ["fool /fuːl/", "full /fʊl/"], ["good /ɡʊd/", "put /pʊt/"]] },
    { k: "E", s: ["e"], dot: [34, 61], tip: "Giống hệt **“e”** tiếng Việt — nhóm dễ nhất, chỉ có 1 âm.", rows: [["bed /bed/"], ["set /set/"], ["attend /əˈtend/"]] },
    { k: "O", s: ["ɒ", "ɔː"], dot: [84, 50], tip: "**/ɒ/** = “o” ngắn, gọn · **/ɔː/** = “o” kéo dài, môi tròn hơn.", rows: [["hot /hɒt/", "hall /hɔːl/"], ["not /nɒt/", "naught /nɔːt/"], ["cot /kɒt/", "caught /kɔːt/"], ["dog /dɒɡ/", "draw /drɔː/"], ["shop /ʃɒp/", "short /ʃɔːt/"]] },
    { k: "A", s: ["æ", "ɑː", "ʌ"], dot: [42, 49], tip: "**/æ/** = “a” bẹt sang “e”, mở miệng rộng · **/ɑː/** = “a” dài, mở to · **/ʌ/** = “ă” ngắn, gọn.", rows: [["cat /kæt/", "cart /kɑːt/", "cut /kʌt/"], ["man /mæn/", "father /ˈfɑːðə/", "mother /ˈmʌðə/"], ["hat /hæt/", "heart /hɑːt/", "hut /hʌt/"], ["cap /kæp/", "calm /kɑːm/", "cup /kʌp/"], ["bad /bæd/", "bark /bɑːk/", "but /bʌt/"]] },
    { k: "I", s: ["ɪ", "iː"], dot: [32, 32], tip: "**/ɪ/** = “i” ngắn, hơi lơi · **/iː/** = “i” kéo dài, căng môi như đang cười.", rows: [["bit /bɪt/", "beat /biːt/"], ["ship /ʃɪp/", "sheep /ʃiːp/"], ["live /lɪv/", "leave /liːv/"], ["sit /sɪt/", "seat /siːt/"], ["hit /hɪt/", "heat /hiːt/"]] },
    { k: "Ơ", s: ["ə", "ɜː"], dot: [50, 43], tip: "**/ə/** = “ơ” rất nhẹ, nằm ở âm không nhấn · **/ɜː/** = “ơ” kéo dài.", rows: [["about /əˈbaʊt/", "bird /bɜːd/"], ["banana /bəˈnɑːnə/", "girl /ɡɜːl/"], ["teacher /ˈtiːtʃə/", "learn /lɜːn/"], ["doctor /ˈdɒktə/", "word /wɜːd/"], ["sofa /ˈsəʊfə/", "earth /ɜːθ/"]] }
  ];
  const NIPA_TAIL = [
    { k: "đuôi ơ /ə/", s: ["ɪə", "ʊə", "eə"], vn: ["i → ơ ≈ “ia”", "u → ơ ≈ “ua”", "e → ơ ≈ “eơ”"], ex: ["here", "sure", "hair"] },
    { k: "đuôi i /ɪ/", s: ["eɪ", "ɔɪ", "aɪ"], vn: ["e → i ≈ “ây”", "o → i ≈ “oi”", "a → i ≈ “ai”"], ex: ["say", "boy", "by"] },
    { k: "đuôi u /ʊ/", s: ["əʊ", "aʊ"], vn: ["ơ → u ≈ “âu”", "a → u ≈ “ao”"], ex: ["go", "now"] }
  ];
  const NIPA_PLACE = [
    { k: "môi – môi", s: ["p", "b", "m", "w"], at: [27, 47], tip: "Hai môi mím/chu vào nhau rồi bật ra." },
    { k: "răng – môi", s: ["f", "v"], at: [28.5, 60], tip: "Răng trên chạm nhẹ môi dưới, thổi hơi qua." },
    { k: "răng – răng", s: ["s", "z", "θ", "ð"], at: [31, 54], tip: "Hơi đi qua kẽ răng. Riêng **/θ/ /ð/**: đặt đầu lưỡi giữa 2 hàm răng." },
    { k: "đầu lưỡi", s: ["t", "d", "ʃ", "ʒ", "tʃ", "dʒ", "l", "n"], at: [34, 49], tip: "Đầu lưỡi chạm (hoặc sát) lợi trên, ngay sau răng cửa." },
    { k: "mình lưỡi", s: ["j", "r"], at: [42, 48], tip: "Thân lưỡi nâng lên giữa vòm miệng." },
    { k: "đít lưỡi", s: ["k", "ɡ", "ŋ"], at: [51, 53], tip: "Cuống lưỡi chạm vòm mềm phía trong." },
    { k: "cổ họng", s: ["h"], at: [51, 73], tip: "Không chạm gì — chỉ là hơi thở ra từ họng." }
  ];
  const NIPA_LENS = { van: "Phần vần · Âm đầu", nhom: "Đơn · Đôi · Phụ âm", ueoai: "U E O A I + Ơ", duoi: "Đôi = đơn + đuôi", cap: "Cặp Trống – Mái", vitri: "Vị trí đặt lưỡi" };
  const NIPA_VAN_EX = [
    { w: "cat", ipa: "/kæt/", head: "k", rhyme: "æt", s: ["k", "æ", "t"], vn: "c + at" },
    { w: "ship", ipa: "/ʃɪp/", head: "ʃ", rhyme: "ɪp", s: ["ʃ", "ɪ", "p"], vn: "s + ip" },
    { w: "boy", ipa: "/bɔɪ/", head: "b", rhyme: "ɔɪ", s: ["b", "ɔɪ"], vn: "b + oi" },
    { w: "nine", ipa: "/naɪn/", head: "n", rhyme: "aɪn", s: ["n", "aɪ", "n"], vn: "n + ai(n)" }
  ];
  const nipaWord = (x) => String(x).split(" /")[0];
  function NipaWordBtn({ text, tone }) {
    const parts = String(text).split(" /");
    return h("button", { type: "button", onClick: () => speak(parts[0], 0.8), className: `rounded-2xl border px-3 py-2 text-left transition hover:-translate-y-0.5 hover:shadow-floating ${tone || "border-slate-200 bg-white"}` },
      h("span", { className: "block text-[15px] font-extrabold text-ink" }, parts[0]),
      parts[1] && h("span", { className: "block text-[13px] text-slate-500", style: NIPA_FONT }, "/" + parts[1]));
  }
  function NightIpaMap({ lenses, part, intro }) {
    const list = (lenses && lenses.length ? lenses : Object.keys(NIPA_LENS)).filter((k) => NIPA_LENS[k]);
    const [lens, setLens] = useState(list[0]);
    const [pick, setPick] = useState(0);
    const [pair, setPair] = useState(null);
    const [exI, setExI] = useState(null);
    const [cell, setCell] = useState(null);
    const choose = (k) => { setLens(k); setPick(0); setPair(null); setExI(null); setCell(null); };
    const showV = part !== "cons" && lens !== "cap" && lens !== "vitri";
    const showC = part !== "vowels" && lens !== "ueoai" && lens !== "duoi";
    const anchor = NIPA_ANCHOR[pick] || NIPA_ANCHOR[0];
    const tail = NIPA_TAIL[pick] || NIPA_TAIL[0];
    const place = NIPA_PLACE[pick] || NIPA_PLACE[0];
    const ex = exI != null ? NIPA_VAN_EX[exI] : null;
    /* trạng thái từng ô: "on" (nổi bật) · "dim" (mờ) · "" (bình thường) */
    function stateOf(sym, kind, ri, ci) {
      if (lens === "van") return ex ? (ex.s.includes(sym) ? "on" : "dim") : "";
      if (lens === "nhom") return "";
      if (lens === "ueoai") return kind === "mono" && anchor.s.includes(sym) ? "on" : "dim";
      if (lens === "duoi") return kind === "diph" && tail.s.includes(sym) ? "on" : "dim";
      if (lens === "cap") { if (pair == null) return ""; if (pair === "last") return ri === 2 ? "on" : "dim"; return ri === pair[0] && Math.floor(ci / 2) === pair[1] ? "on" : "dim"; }
      if (lens === "vitri") return place.s.includes(sym) ? "on" : "dim";
      return "";
    }
    function bgOf(kind, voiced) {
      if (kind === "mono") return "#FFF4EA";
      if (kind === "diph") return "#FCDDC2";
      return voiced ? "#C9D9EE" : "#DCEBC6";
    }
    function onCell(c, kind, ri, ci) {
      setCell({ c, kind });
      if (lens === "ueoai" && kind === "mono") { const i = NIPA_ANCHOR.findIndex((a) => a.s.includes(c[0])); if (i >= 0) setPick(i); }
      if (lens === "duoi" && kind === "diph") { const i = NIPA_TAIL.findIndex((a) => a.s.includes(c[0])); if (i >= 0) setPick(i); }
      if (lens === "vitri" && kind === "cons") { const i = NIPA_PLACE.findIndex((a) => a.s.includes(c[0])); if (i >= 0) setPick(i); }
      if (lens === "cap" && kind === "cons") {
        if (ri < 2) { const p = [ri, Math.floor(ci / 2)]; setPair(p); const a = NIPA_C[ri][p[1] * 2], b = NIPA_C[ri][p[1] * 2 + 1]; speak(a[1] + " | " + b[1], 0.8); return; }
        setPair("last");
      }
      speak(c[1], 0.8);
    }
    function Cell(c, kind, ri, ci) {
      if (!c) return h("div", { key: ci, className: "rounded-xl bg-white/60" });
      const st = stateOf(c[0], kind, ri, ci);
      return h("button", {
        key: ci, type: "button", onClick: () => onCell(c, kind, ri, ci), title: c[1],
        style: { background: bgOf(kind, c[3]) },
        className: `relative flex min-h-[64px] flex-col items-center justify-center rounded-xl px-1 py-1.5 text-center transition duration-300 ${st === "on" ? "z-10 scale-[1.06] shadow-premium ring-2 ring-primary" : st === "dim" ? "opacity-25 grayscale" : "hover:-translate-y-0.5 hover:shadow-floating"}`
      },
        h("span", { className: "text-[22px] font-semibold leading-none text-ink sm:text-[26px]", style: NIPA_FONT }, c[0]),
        h("span", { className: "mt-1 text-[10px] font-bold text-slate-600 sm:text-[11px]" }, c[1]),
        h("span", { className: "hidden text-[9px] text-slate-400 sm:block" }, c[2]));
    }
    const Band = (txt, cls) => h("div", { className: `mb-1.5 rounded-lg px-2 py-1 text-center text-[11px] font-extrabold uppercase tracking-wide ${cls}` }, txt);
    const vowelGrid = showV && h("div", null,
      lens === "van" ? Band("Nguyên âm  →  PHẦN VẦN", "bg-amber-100 text-amber-800")
        : lens === "nhom" ? h("div", { className: "grid grid-cols-7 gap-1.5" }, h("div", { className: "col-span-4" }, Band("12 nguyên âm đơn", "bg-[#FFE9D6] text-[#B4561B]")), h("div", { className: "col-span-3" }, Band("8 nguyên âm đôi", "bg-[#F8C9A2] text-[#8E3B0E]")))
        : lens === "duoi" ? h("div", { className: "grid grid-cols-7 gap-1.5" }, h("div", { className: "col-span-4" }), NIPA_TAIL.map((t, i) => h("div", { key: i }, Band(t.k.split(" ")[1], pick === i ? "bg-primary text-white" : "bg-slate-100 text-slate-500"))))
        : null,
      h("div", { className: "grid grid-cols-7 gap-1.5" }, NIPA_V.map((row, ri) => row.map((c, ci) => Cell(c, ci >= 4 ? "diph" : "mono", ri, ci)))));
    const consGrid = showC && h("div", { className: showV ? "mt-3" : "" },
      lens === "van" ? Band("Phụ âm  →  ÂM ĐẦU", "bg-sky-100 text-sky-800")
        : lens === "nhom" ? Band("24 phụ âm", "bg-[#D6E4F3] text-[#28507F]") : null,
      h("div", { className: "grid grid-cols-8 gap-1.5" }, NIPA_C.map((row, ri) => row.map((c, ci) => Cell(c, "cons", ri, ci)))),
      lens === "cap" && h("div", { className: "mt-1.5 flex items-center justify-between gap-2 text-[11px] font-bold" },
        h("span", { className: "flex items-center gap-1.5" }, h("i", { className: "inline-block h-3 w-3 rounded", style: { background: "#DCEBC6" } }), "HƠI (vô thanh)", h("i", { className: "ml-3 inline-block h-3 w-3 rounded", style: { background: "#C9D9EE" } }), "RUNG (hữu thanh)"),
        h("button", { type: "button", onClick: () => setPair("last"), className: `rounded-full px-3 py-1 ${pair === "last" ? "bg-primary text-white" : "bg-white text-slate-600 shadow-sm"}` }, "Hàng cuối ↓")));
    const chart = h("div", { className: "overflow-x-auto rounded-3xl border border-slate-200 bg-white p-2.5 shadow-floating sm:p-4" },
      h("div", { className: lens === "ueoai" || lens === "duoi" ? "min-w-[330px]" : "min-w-[520px]" }, vowelGrid, consGrid));
    /* ---- bảng giải thích theo từng lăng kính ---- */
    const Box = (...kids) => h("div", { className: "rounded-3xl border border-slate-200 bg-white p-4 shadow-floating sm:p-5" }, ...kids);
    const P = (t, cls) => h("p", { className: `text-[15px] leading-relaxed text-slate-600 ${cls || ""}` }, rich(t));
    const Pill = (on, label, onClick, key) => h("button", { key, type: "button", onClick, className: `rounded-full px-4 py-1.5 text-sm font-extrabold transition ${on ? "bg-primary text-white shadow-premium" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}` }, label);
    let side = null;
    if (lens === "van") {
      side = Box(
        h("p", { className: "text-xs font-extrabold uppercase tracking-widest text-primary" }, "The easiest approach"),
        h("p", { className: "mt-1 text-lg font-extrabold text-ink" }, "Đọc tiếng Anh y như đánh vần tiếng Việt"),
        P("Tiếng Việt: **âm đầu + phần vần** → b + an = **ban**. Bảng IPA cũng chỉ có 2 phe: **nguyên âm = phần vần**, **phụ âm = âm đầu**. Biết vậy là bảng 44 âm hết đáng sợ.", "mt-2"),
        h("p", { className: "mt-4 text-xs font-bold uppercase tracking-wide text-slate-400" }, "Bấm để ghép thử"),
        h("div", { className: "mt-2 grid grid-cols-2 gap-2" }, NIPA_VAN_EX.map((e, i) => h("button", { key: i, type: "button", onClick: () => { setExI(i); speak(e.w, 0.8); }, className: `rounded-2xl border p-3 text-left transition ${exI === i ? "border-primary bg-primary-light" : "border-slate-200 bg-white hover:border-primary/40"}` },
          h("span", { className: "block text-base font-extrabold text-ink" }, e.w, " ", h("span", { className: "font-semibold text-slate-400", style: NIPA_FONT }, e.ipa)),
          h("span", { className: "mt-1 block text-[13px] text-slate-600", style: NIPA_FONT }, h("b", { className: "text-sky-700" }, e.head), " + ", h("b", { className: "text-amber-700" }, e.rhyme), h("span", { className: "text-slate-400" }, "   ≈ " + e.vn))))));
    } else if (lens === "nhom") {
      side = Box(
        h("div", { className: "grid grid-cols-3 gap-2 text-center" },
          [["12", "đơn", "#FFF4EA", "#B4561B"], ["8", "đôi", "#FCDDC2", "#8E3B0E"], ["24", "phụ âm", "#D6E4F3", "#28507F"]].map((x, i) => h("div", { key: i, className: "rounded-2xl p-3", style: { background: x[2] } }, h("p", { className: "text-3xl font-extrabold", style: { color: x[3] } }, x[0]), h("p", { className: "text-xs font-bold text-slate-600" }, x[1])))),
        P("**44 âm = 3 khối**, mỗi khối học một kiểu:", "mt-4"),
        h("ul", { className: "mt-2 space-y-1.5 text-[15px] text-slate-600" },
          h("li", null, rich("• **Nguyên âm đơn** → gom về 6 chữ quen: **U E O A I + Ơ**")),
          h("li", null, rich("• **Nguyên âm đôi** → chỉ là âm đơn + **đuôi** (ơ / i / u)")),
          h("li", null, rich("• **Phụ âm** → học theo **cặp Trống – Mái** và **vị trí đặt lưỡi**"))));
    } else if (lens === "ueoai") {
      side = Box(
        h("div", { className: "flex items-center gap-1 sm:gap-1.5" }, NIPA_ANCHOR.map((a, i) => h(React.Fragment, { key: i }, i === 5 && h("span", { className: "px-0.5 text-lg font-extrabold text-slate-300" }, "+"), h("button", { type: "button", onClick: () => { setPick(i); setCell(null); }, className: `h-9 w-9 rounded-xl text-lg font-extrabold transition sm:h-11 sm:w-11 sm:rounded-2xl sm:text-xl ${pick === i ? "bg-primary text-white shadow-premium" : "bg-amber-50 text-amber-700 hover:bg-amber-100"}` }, a.k)))),
        h("div", { className: "mt-4 flex gap-4" },
          h("div", { className: "relative w-36 flex-shrink-0 overflow-hidden rounded-2xl sm:w-44" },
            h("img", { src: NIPA_IMG + "mouth-vowel.webp", alt: "Khẩu hình", className: "block w-full", onError: (ev) => { ev.currentTarget.parentNode.style.display = "none"; } }),
            h("span", { className: "absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full border-2 border-white bg-red-600 shadow-lg transition-all duration-500", style: { left: anchor.dot[0] + "%", top: anchor.dot[1] + "%" } })),
          h("div", { className: "min-w-0" },
            h("p", { className: "text-sm font-bold text-slate-400" }, "Chữ “" + anchor.k + "” tiếng Việt tách thành"),
            h("p", { className: "mt-0.5 text-3xl font-semibold text-primary", style: NIPA_FONT }, anchor.s.map((s) => "/" + s + "/").join("  ")),
            P(anchor.tip, "mt-2 text-sm"))),
        h("div", { className: "mt-4 space-y-2" }, anchor.rows.map((r, i) => h("div", { key: i, className: "flex items-stretch gap-2" },
          h("div", { className: `grid flex-1 gap-2 ${r.length === 3 ? "grid-cols-3" : r.length === 2 ? "grid-cols-2" : "grid-cols-1"}` }, r.map((w, j) => h(NipaWordBtn, { key: j, text: w }))),
          r.length > 1 && h("button", { type: "button", onClick: () => speak(r.map(nipaWord).join(" | "), 0.75), title: "Nghe cả nhóm", className: "w-11 flex-shrink-0 rounded-2xl bg-primary-light text-lg text-primary-dark hover:bg-primary hover:text-white" }, "▶")))));
    } else if (lens === "duoi") {
      side = Box(
        P("Nhìn bảng theo **cột**: nguyên âm đôi = một âm đơn **trượt sang cái đuôi**. Cột nào cũng chung một đuôi:"),
        h("div", { className: "mt-3 flex flex-wrap gap-2" }, NIPA_TAIL.map((t, i) => Pill(pick === i, t.k, () => setPick(i), i))),
        h("div", { className: "mt-4 space-y-2" }, tail.s.map((s, i) => h("button", { key: s, type: "button", onClick: () => speak(tail.ex[i], 0.8), className: "flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-[#FFF8F2] px-4 py-2.5 text-left hover:border-primary/40" },
          h("span", { className: "w-14 text-2xl font-semibold text-ink", style: NIPA_FONT }, "/" + s + "/"),
          h("span", { className: "flex-1 text-[15px] font-semibold text-slate-600" }, tail.vn[i]),
          h("span", { className: "rounded-full bg-white px-3 py-1 text-sm font-extrabold text-primary shadow-sm" }, "🔊 " + tail.ex[i])))),
        P("Âm đầu của mỗi âm đôi lại chính là một trong **U E O A I + Ơ** → học xong âm đơn là đọc được âm đôi.", "mt-4 text-sm"));
    } else if (lens === "cap") {
      const pa = Array.isArray(pair) ? [NIPA_C[pair[0]][pair[1] * 2], NIPA_C[pair[0]][pair[1] * 2 + 1]] : null;
      side = Box(
        h("p", { className: "inline-block rounded-lg bg-yellow-300 px-2 py-1 text-[15px] font-extrabold text-red-700" }, "Một cặp như cặp TRỐNG – MÁI"),
        P("(chung loài nhưng khác giới) → **cùng khẩu hình, 1 cái HƠI – 1 cái RUNG**.", "mt-2"),
        pa ? h("div", { className: "mt-4 grid grid-cols-2 gap-2" }, pa.map((c, i) => h("button", { key: i, type: "button", onClick: () => speak(c[1], 0.8), className: "rounded-2xl p-3 text-center", style: { background: bgOf("cons", c[3]) } },
          h("span", { className: "block text-4xl font-semibold text-ink", style: NIPA_FONT }, c[0]),
          h("span", { className: "mt-1 block text-sm font-extrabold text-slate-700" }, c[1]),
          h("span", { className: "mt-1 inline-block rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-extrabold " + (c[3] ? "text-sky-700" : "text-lime-700") }, c[3] ? "♂︎ RUNG" : "♀︎ HƠI"))))
          : pair === "last" ? h("div", { className: "mt-4 rounded-2xl bg-sky-50 p-4" },
            h("p", { className: "text-[15px] font-extrabold text-sky-800" }, "Không có cặp thì luôn luôn RUNG"),
            P("(nguyên hàng cuối cùng: m n ŋ j l r w)", "text-sm"),
            P("Ngoại lệ duy nhất: **/h/** chỉ là hơi thở ra (house, who).", "mt-1 text-sm"))
          : P("Bấm vào **một phụ âm ở 2 hàng trên** để nghe cả cặp, hoặc bấm **Hàng cuối ↓**.", "mt-4 text-sm"),
        h("div", { className: "mt-4 rounded-2xl border border-dashed border-slate-300 p-3 text-sm text-slate-600" }, rich("✋ **Thử ngay:** đặt tay lên cổ, đọc **/s/** rồi **/z/** — cùng khẩu hình, nhưng /z/ làm cổ **rung**. Đây chính là chìa khoá đọc đuôi -s, -ed ở phần sau.")));
    } else if (lens === "vitri") {
      side = Box(
        h("div", { className: "relative overflow-hidden rounded-2xl" },
          h("img", { src: NIPA_IMG + "mouth-place.webp", alt: "Vị trí cấu âm", className: "block w-full" }),
          NIPA_PLACE.map((p, i) => h("button", { key: i, type: "button", onClick: () => setPick(i), title: p.k, className: `absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-all ${pick === i ? "z-10 h-6 w-6 animate-pulse bg-yellow-300 shadow-lg" : "h-3.5 w-3.5 bg-red-600/80 hover:scale-150"}`, style: { left: p.at[0] + "%", top: p.at[1] + "%" } })),
          h("span", { className: "absolute rounded-full bg-yellow-300 px-2.5 py-0.5 text-xs font-extrabold text-ink shadow transition-all", style: { left: `calc(${place.at[0]}% + 16px)`, top: `calc(${place.at[1]}% - 34px)` } }, place.k)),
        h("div", { className: "mt-3 flex flex-wrap gap-1.5" }, NIPA_PLACE.map((p, i) => Pill(pick === i, p.k, () => setPick(i), i))),
        h("div", { className: "mt-3 flex flex-wrap gap-2" }, place.s.map((s) => { const c = NIPA_C.flat().find((x) => x[0] === s); return h("button", { key: s, type: "button", onClick: () => speak(c[1], 0.8), className: "rounded-xl px-3 py-1.5 text-center", style: { background: bgOf("cons", c[3]) } }, h("span", { className: "text-xl font-semibold", style: NIPA_FONT }, s), h("span", { className: "ml-1.5 text-xs font-bold text-slate-600" }, c[1])); })),
        P(place.tip, "mt-3 text-sm"));
    }
    return h("div", null,
      intro && h("p", { className: "mb-3 text-[15px] text-slate-600" }, rich(intro)),
      list.length > 1 && h("div", { className: "mb-4 flex gap-1.5 overflow-x-auto pb-1" }, list.map((k, i) => h("button", { key: k, type: "button", onClick: () => choose(k), className: `flex flex-shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${lens === k ? "bg-ink text-white shadow-floating" : "bg-white text-slate-500 shadow-sm hover:text-ink"}` }, h("span", { className: `grid h-5 w-5 place-items-center rounded-full text-[11px] ${lens === k ? "bg-primary text-white" : "bg-slate-100"}` }, i + 1), NIPA_LENS[k]))),
      h("div", { className: "grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start" }, chart, side),
      cell && h("p", { className: "mt-3 text-center text-sm text-slate-500" }, h("b", { className: "text-lg text-ink", style: NIPA_FONT }, "/" + cell.c[0] + "/"), "  ·  ", h("b", null, cell.c[1]), "  ·  ", cell.c[2]));
  }
  function NipaMarked({ w }) {
    /* "[pr]epare" → tô màu phần trong ngoặc vuông */
    return h("span", null, String(w).split(/(\[[^\]]+\])/).map((p, i) => /^\[/.test(p) ? h("span", { key: i, className: "rounded bg-yellow-200 px-0.5 text-red-700 underline decoration-2 underline-offset-4" }, p.slice(1, -1)) : p));
  }
  function NightIpaChunk({ clusters = [], words = [], intro }) {
    const [open, setOpen] = useState({});
    const [wi, setWi] = useState(0);
    const [n, setN] = useState(0);
    const word = words[wi] || null;
    const chunks = word ? (String(word.ipa).replace(/^\/|\/$/g, "").match(/[ˌˈ]?[^.ˌˈ]+/g) || []) : [];
    const pickWord = (i) => { setWi(i); setN(0); };
    return h("div", { className: "space-y-5" },
      intro && h("p", { className: "text-[15px] text-slate-600" }, rich(intro)),
      clusters.length > 0 && h("div", { className: "rounded-3xl border border-slate-200 bg-white p-4 shadow-floating sm:p-5" },
        h("div", { className: "grid gap-3 sm:grid-cols-[1fr_1.3fr] sm:items-center" },
          h("div", { className: "rounded-2xl bg-[#3B2346] p-4 text-[#FFD34E]" },
            h("p", { className: "text-sm font-bold underline underline-offset-4" }, "Điều mà tiếng Việt gần như không có:"),
            h("p", { className: "mt-1 text-lg font-extrabold" }, "“nhiều phụ âm đứng cùng với nhau”"),
            h("p", { className: "mt-2 text-sm text-white/80" }, "Hiếm hoi chỉ có kiểu ", h("b", { className: "text-[#FFD34E]" }, "tr ⇒ ch"), " — mà người Việt còn hay đọc nhập làm một.")),
          h("div", null,
            h("p", { className: "text-sm font-bold text-slate-500" }, "Nhưng tiếng Anh có rất nhiều:"),
            h("p", { className: "text-xl font-extrabold text-ink" }, "MỘT ĐỐNG PHỤ ÂM đứng liền kề"),
            h("p", { className: "mt-1 text-sm text-slate-500" }, rich("→ Đọc **đủ từng phụ âm**, không nuốt, không thêm “ơ” xen vào. Bấm từng từ để nghe & mở phiên âm.")))),
        h("div", { className: "mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3" }, clusters.map((c, i) => {
          const plain = c.w.replace(/[\[\]]/g, "");
          return h("button", { key: i, type: "button", onClick: () => { setOpen((o) => ({ ...o, [i]: true })); speak(plain, 0.7); }, className: `rounded-2xl border p-3 text-left transition ${open[i] ? "border-primary/40 bg-primary-light/50" : "border-slate-200 bg-white hover:border-primary/40"}` },
            h("span", { className: "block text-lg font-extrabold text-ink" }, h(NipaMarked, { w: c.w })),
            h("span", { className: `mt-1 block text-[15px] text-slate-600 transition ${open[i] ? "" : "blur-sm"}`, style: NIPA_FONT }, c.ipa, c.alt ? h("span", { className: "text-slate-400" }, "  hoặc  " + c.alt) : null),
            c.n && h("span", { className: `mt-1.5 inline-block rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-red-600 shadow-sm ${open[i] ? "" : "invisible"}`, style: NIPA_FONT }, c.n));
        }))),
      word && h("div", { className: "rounded-3xl border border-slate-200 bg-white p-4 shadow-floating sm:p-5" },
        h("p", { className: "text-xs font-extrabold uppercase tracking-widest text-primary" }, "Từ dài? Đọc như đọc số điện thoại"),
        h("div", { className: "mt-2 flex items-center gap-3 rounded-2xl bg-slate-50 p-3" },
          h("span", { className: "text-2xl" }, "📱"),
          h("p", { className: "text-[15px] text-slate-600" }, rich("Không ai đọc **0823456789** một hơi — ta ngắt **0823 · 456 · 789**. Từ dài cũng vậy: tách theo **dấu chấm âm tiết** trong phiên âm, đọc từng cục rồi nối lại."))),
        words.length > 1 && h("div", { className: "mt-3 flex flex-wrap gap-1.5" }, words.map((w, i) => h("button", { key: i, type: "button", onClick: () => pickWord(i), className: `rounded-full px-3 py-1 text-sm font-bold ${wi === i ? "bg-primary text-white" : "bg-slate-100 text-slate-600"}` }, w.label || w.w))),
        h("p", { className: "mt-4 break-all text-xl font-extrabold text-ink sm:text-2xl" }, word.w),
        h("p", { className: "mt-1 break-all text-[15px] text-slate-500", style: NIPA_FONT }, word.ipa),
        h("div", { className: "mt-4 flex min-h-[52px] flex-wrap items-center gap-1.5" },
          chunks.map((c, i) => {
            const shown = i < n, main = c[0] === "ˈ", sec = c[0] === "ˌ";
            return h("button", { key: i, type: "button", disabled: !shown, className: `rounded-xl px-2.5 py-1.5 text-lg font-semibold transition-all duration-300 ${shown ? (main ? "bg-primary text-white shadow-premium" : sec ? "bg-primary-light text-primary-dark" : "bg-amber-50 text-ink") : "bg-slate-100 text-transparent"}`, style: NIPA_FONT }, shown ? c.replace(/[ˌˈ]/, "") : "··");
          })),
        h("p", { className: "mt-2 text-xs text-slate-400" }, rich("Ô **đậm** = nhấn chính (ˈ) · ô **nhạt** = nhấn phụ (ˌ)")),
        h("div", { className: "mt-4 flex flex-wrap gap-2" },
          h("button", { type: "button", onClick: () => setN((x) => Math.min(chunks.length, x + 1)), disabled: n >= chunks.length, className: "rounded-full bg-primary px-5 py-2 text-sm font-extrabold text-white shadow-premium disabled:opacity-40" }, "Tách tiếp ▸ ", n, "/", chunks.length),
          h("button", { type: "button", onClick: () => setN(chunks.length), className: "rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-600 shadow-sm" }, "Tách hết"),
          h("button", { type: "button", onClick: () => speak(word.w, 0.6), className: "rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-600 shadow-sm" }, "🔊 Nghe chậm"),
          h("button", { type: "button", onClick: () => setN(0), className: "rounded-full px-3 py-2 text-sm font-bold text-slate-400" }, "↺")),
        n >= chunks.length && chunks.length > 0 && h("p", { className: "mt-3 rounded-2xl bg-green-50 p-3 text-sm font-semibold text-green-800" }, rich(`**${chunks.length} cục** — đọc từng cục như đọc từng nhóm số, rồi nối lại là ra cả từ.`))));
  }
  function SectionBody({ s, lesson }) {
    switch (s.type) {
      case "ipamap":
        return h(NightIpaMap, { lenses: s.lenses, part: s.part, intro: s.intro });
      case "ipachunk":
        return h(NightIpaChunk, { clusters: s.clusters, words: s.words, intro: s.intro });
      case "vowels":
      case "sounds":
        return /* @__PURE__ */ React.createElement(VowelChart, { mono: s.mono, diph: s.diph, tabs: s.tabs, hint: s.hint, mistakes: s.mistakes, mistakesTitle: s.mistakesTitle });
      case "stress":
        return /* @__PURE__ */ React.createElement(StressGrid, { groups: s.groups, intro: s.intro });
      case "phonics":
        return /* @__PURE__ */ React.createElement(PhonicsGrid, { groups: s.groups, rows: s.rows, intro: s.intro });
      case "pairs":
        return /* @__PURE__ */ React.createElement("div", { className: "mx-auto max-w-xl" }, /* @__PURE__ */ React.createElement(MinimalPairQuiz, { pairs: s.pairs }));
      case "grammar":
        return h(GrammarTabs, { points: s.points || [] });
      case "odd":
        return h(OddQuiz, { sets: s.sets, items: s.items, intro: s.intro, pkey: s.id });
      case "quiz":
        return s.sets ? h(QuizSets, { sets: s.sets, pkey: s.id }) : /* @__PURE__ */ React.createElement("div", { className: "mx-auto max-w-2xl" }, /* @__PURE__ */ React.createElement(ChoiceQuiz, { items: s.items, pkey: s.id }));
      case "vocab":
        return /* @__PURE__ */ React.createElement("div", null, (s.groups || [{ cards: s.cards }]).map((g, gi) => /* @__PURE__ */ React.createElement("div", { key: gi, className: gi ? "mt-8" : "" }, g.label && /* @__PURE__ */ React.createElement("p", { className: "mb-3 flex items-center gap-2 text-sm font-bold text-slate-700" }, /* @__PURE__ */ React.createElement("span", { className: "h-2 w-2 rounded-full bg-vocab-front" }), g.label, /* @__PURE__ */ React.createElement("span", { className: "text-xs font-semibold text-slate-400" }, "· ", g.cards.length, " từ")), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-3 md:grid-cols-4" }, g.cards.map((v) => /* @__PURE__ */ React.createElement(InteractiveVocab, { key: v.word, ...v, visual: (s.groups || [{ cards: s.cards }]).some((gg) => (gg.cards || []).some((c) => c.ira || c.img || c.emoji)) }))))), s.note && /* @__PURE__ */ React.createElement("div", { className: "mt-6 rounded-3xl border border-slate-200 bg-white p-5 text-sm shadow-floating" }, /* @__PURE__ */ React.createElement("p", { className: "mb-2 font-bold text-slate-700" }, s.note.title), /* @__PURE__ */ React.createElement("div", { className: "grid gap-2 sm:grid-cols-2" }, s.note.rows.map((r, i) => /* @__PURE__ */ React.createElement("p", { key: i }, rich(r))))));
      case "dialogue":
        return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "space-y-8" }, s.parts.map((p, i) => /* @__PURE__ */ React.createElement(ParagraphBlock, { key: i, index: i + 1, speakers: s.speakers, ...p }))), s.phrases && /* @__PURE__ */ React.createElement("div", { className: "mt-8" }, /* @__PURE__ */ React.createElement(PhraseBox, { ...s.phrases })));
      case "phrases":
        return /* @__PURE__ */ React.createElement(PhraseBox, { title: s.boxTitle, groups: s.groups, phrases: s.phrases });
      case "reflex":
        return /* @__PURE__ */ React.createElement("div", { className: "mx-auto max-w-2xl" }, /* @__PURE__ */ React.createElement(ReflexDrill, { questions: s.questions }));
      case "homework":
        return /* @__PURE__ */ React.createElement("div", { className: "mx-auto max-w-2xl" }, /* @__PURE__ */ React.createElement(Homework, { tasks: s.tasks, storageKey: `night-${courseKeyOf(lesson)}-${lesson.id}-homework` }));
      case "cards":
        return h(InfoCards, { cards: s.cards, cols: s.cols, intro: s.intro, img: s.img });
      case "criteria":
        return h(Criteria, { items: s.items, note: s.note, labels: s.labels });
      case "formula":
        return h(Formula, { formula: s.formula, steps: s.steps, examples: s.examples, note: s.note, img: s.img });
      case "models":
        return h("div", { className: "mx-auto max-w-3xl" }, h(ModelAnswers, { items: s.items }));
      case "speak":
        return h(SpeakPractice, { tabs: s.tabs, lessonId: lesson.id, sectionId: s.id, lesson });
      case "figure":
        return h(Figures, { items: s.items, note: s.note, sticker: s.noteSticker });
      case "compare":
        return h(Compare, { intro: s.intro, items: s.items, takeaway: s.takeaway });
      case "checklist":
        return h(Checklist, { groups: s.groups, note: s.note, storeKey: `night-${courseKeyOf(lesson)}-${lesson.id}-${s.id}-check` });
      case "fill":
        return h(Fill, { items: s.items, intro: s.intro, img: s.img, sets: s.sets, pkey: s.id });
      case "aiwrite":
        return h(AiWrite, { items: s.items, intro: s.intro, lesson });
      case "write":
        return h(WriteBox, { tasks: s.tasks, lessonId: lesson.id, sectionId: s.id, lesson });
      case "hanzi":
        return h(HanziSection, { s });
      case "zhgrammar":
        return h(ZhGrammar, { points: s.points || [] });
      case "zhdialogue":
        return h(ZhDialogue, { s });
      case "zhbuild":
        return h(ZhBuild, { items: s.items || [], pkey: s.id });
      case "zhdict":
        return h(ZhDictation, { items: s.items || [], pkey: s.id });
      case "zhspeak":
        return h(ZhSpeakDrill, { items: s.items || [], pkey: s.id, secs: s.secs });
      case "zhintro":
        return h(ZhIntro, { s });
      case "zhsound":
        return h(ZhSound, { groups: s.groups || [] });
      case "zhtone":
        return h(ZhTone, { items: s.items || [], pkey: s.id });
      default:
        return null;
    }
  }
  /* ===================== PHỤ ĐỀ TRỰC TIẾP (CC) — nghe EN → dịch VI, hoặc nghe VI → dịch EN =====================
     Chuyển từ mindset0/docsach.html (giữ nguyên cách làm & các bản sửa lỗi ở đó). Bật bằng nút "CC" góc dưới.
     • 2 "động cơ" nghe micro:
       - 'speech' (mặc định): Web Speech API của Chrome/Edge — chữ hiện tức thời từng từ,
         không cần key. Tự chốt dòng khi ngừng nói ~1 giây hoặc câu dở quá dài.
       - 'whisper' (trình duyệt không có Web Speech như Safari/iPad): ghi âm từng
         đoạn ~2,5 giây rồi gửi Groq Whisper (dùng chung key Groq của cả web). Đoạn gần như im lặng thì bỏ qua.
     • "Âm thanh máy tính": lấy âm thanh hệ thống qua hộp thoại chia sẻ màn hình (getDisplayMedia), chạy 1 vòng
       Whisper RIÊNG song song — micro vẫn giữ động cơ nhanh, không bị chậm theo.
     • Dịch: Google Translate (không chính thức), lỗi thì MyMemory.
     • Ô ghi chú dùng micro (đọc chính tả) → phụ đề tạm nhường micro, ghi xong tự nghe tiếp. */
  const CC_MODE_KEY = "nightIeltsSubtitleMode"; // dùng chung với docsach.html
  const CC_SYS_AUDIO_WARN_KEY = "nightIeltsSystemAudioWarningSeen";
  const CC_WHISPER_EN = ["distil-whisper-large-v3-en", "whisper-large-v3-turbo", "whisper-large-v3"];
  const CC_WHISPER_MULTI = ["whisper-large-v3-turbo", "whisper-large-v3"];
  const CC_CHUNK_MS = 2500;
  const CC_PAUSE_MS = 1000;
  const CC_MAX_WORDS = 14;
  const CC_SILENCE_RMS = 0.008;
  const CC_HALLU_RE = /^\s*(you|bye|thank you( so much)?( for watching)?|thanks for watching|please subscribe|subscribe|cảm ơn (các bạn )?đã (theo dõi|xem)( video)?( này)?|hãy (đăng ký|subscribe) kênh.*|ghiền mì gõ.*)[\s.!]*$/i;
  function ccGroqKey() {
    const k = getGroqCfg().apiKey;
    if (k) return k;
    try { return localStorage.getItem("nightIeltsGroqApiKey") || ""; } catch (e) { return ""; }
  }
  function ccTranslateGoogle(text, sl, tl) {
    const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" + sl + "&tl=" + tl + "&dt=t&q=" + encodeURIComponent(text);
    return fetch(url).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then((d) => {
      const out = d && d[0] ? d[0].map((c) => c[0] || "").join("") : "";
      if (!out) throw new Error("empty");
      return out;
    });
  }
  function ccTranslateMyMemory(text, sl, tl) {
    return fetch("https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) + "&langpair=" + sl + "|" + tl)
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then((d) => { const t = d && d.responseData && d.responseData.translatedText; if (!t) throw new Error("empty"); return t; });
  }
  const ccTranslate = (text, sl, tl) => ccTranslateGoogle(text, sl, tl).catch(() => ccTranslateMyMemory(text, sl, tl));
  function ccPickMime() {
    for (const c of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
      if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c)) return c;
    }
    return "";
  }
  // Đồ thị âm thanh: nguồn → (destination để ghi âm + analyser đo độ lớn). Trả về { ctx, dest, peak(), reset(), close() }
  function ccAudioGraph(stream) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctor();
    if (ctx.state === "suspended") ctx.resume().catch(() => {}); // context "suspended" → ghi ra toàn im lặng
    const dest = ctx.createMediaStreamDestination();
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    const src = ctx.createMediaStreamSource(stream);
    src.connect(dest);
    src.connect(an);
    let peak = 0;
    const timer = setInterval(() => {
      const d = new Uint8Array(an.fftSize);
      an.getByteTimeDomainData(d);
      let s = 0;
      for (let i = 0; i < d.length; i++) { const v = (d[i] - 128) / 128; s += v * v; }
      const rms = Math.sqrt(s / d.length);
      if (rms > peak) peak = rms;
    }, 80);
    return {
      dest,
      peak: () => peak,
      reset: () => { peak = 0; },
      close: () => { clearInterval(timer); try { ctx.close(); } catch (e) {} },
    };
  }

  // Chế độ phụ đề: en = EN→VI, vi = VI→EN, zh = 中文(giản thể)→VI, vz = VI→中文(giản thể)
  const CC_SRC = { en: "en", vi: "vi", zh: "zh-CN", vz: "vi" };
  const CC_TGT = { en: "vi", vi: "en", zh: "vi", vz: "zh-CN" };
  const CC_REC = { en: "en-US", vi: "vi-VN", zh: "zh-CN", vz: "vi-VN" };
  const ccIsZhPage = () => /tiengtrung/i.test(location.pathname) || /^zh/.test(ACCENT || "");
  function LiveCaptions() {
    const [active, setActive] = useState(false);
    const [paused, setPaused] = useState(false);
    const [status, setStatus] = useState("idle"); // idle | listening | paused | yield | error
    const [error, setError] = useState("");
    const [needKey, setNeedKey] = useState(false);
    const [keyInput, setKeyInput] = useState("");
    const [mode, setMode] = useState(() => {
      const zhp = ccIsZhPage();
      try { const m = localStorage.getItem(CC_MODE_KEY + (zhp ? "_zh" : "")); if (zhp ? (m === "zh" || m === "vz") : (m === "en" || m === "vi")) return m; } catch (e) {}
      return zhp ? "zh" : "en";
    });
    const [lines, setLines] = useState([]);
    const [interim, setInterim] = useState("");
    const [interimTr, setInterimTr] = useState("");
    const [hasTab, setHasTab] = useState(false);
    const [silenceHint, setSilenceHint] = useState("");
    const [showWarn, setShowWarn] = useState(false);
    const barRef = useRef(null);
    const R = useRef({ active: false, paused: false, yielded: false, engine: "speech", mode, gen: 0, tabGen: 0, rec: null, mic: null, micGraph: null, micRec: null, tab: null, tabGraph: null, tabRec: null, hasTab: false, silent: 0 }).current;

    // Đẩy nút ✏️ và nội dung trang lên trên thanh phụ đề
    useEffect(() => {
      document.body.classList.toggle("night-cc-on", active);
      if (!active || !barRef.current || typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(() => { if (barRef.current) document.documentElement.style.setProperty("--night-cc-h", barRef.current.offsetHeight + "px"); });
      ro.observe(barRef.current);
      return () => ro.disconnect();
    }, [active]);

    const pushLine = useCallback((text, lang) => {
      const id = Date.now() + Math.random();
      setLines((p) => [...p, { id, text, lang, tr: "" }].slice(-2));
      const md = R.mode || "en";
      ccTranslate(text, CC_SRC[md] || lang, CC_TGT[md] || (lang === "vi" ? "en" : "vi"))
        .then((tr) => setLines((p) => p.map((l) => l.id === id ? { ...l, tr } : l)))
        .catch(() => setLines((p) => p.map((l) => l.id === id ? { ...l, tr: "(chưa dịch được)" } : l)));
    }, []);

    // Dịch luôn câu đang nói dở sau ~0,5 giây ngừng đổi
    useEffect(() => {
      if (!interim) { setInterimTr(""); return; }
      const md = R.mode || "en";
      let off = false;
      const t = setTimeout(() => { ccTranslateGoogle(interim, CC_SRC[md], CC_TGT[md]).then((tr) => { if (!off) setInterimTr(tr); }).catch(() => {}); }, 500);
      return () => { off = true; clearTimeout(t); };
    }, [interim]);

    const fail = (msg, key) => { setStatus("error"); setError(msg); setNeedKey(!!key); };

    const transcribe = useCallback(async (blob) => {
      const key = ccGroqKey();
      if (!key) { fail("Cần Groq API key (miễn phí, dùng chung cả web) — dán vào ô bên dưới.", true); return; }
      const ext = blob.type.includes("mp4") ? "mp4" : blob.type.includes("ogg") ? "ogg" : "webm";
      const m = R.mode;
      const models = m === "en" ? CC_WHISPER_EN : CC_WHISPER_MULTI;
      for (let i = 0; i < models.length; i++) {
        const last = i === models.length - 1;
        try {
          const fd = new FormData();
          fd.append("file", blob, "chunk." + ext);
          fd.append("model", models[i]);
          fd.append("language", m === "zh" ? "zh" : CC_SRC[m] === "vi" ? "vi" : "en");
          if (m === "zh") fd.append("prompt", "以下是普通话的句子，使用简体中文。");
          fd.append("response_format", "json");
          fd.append("temperature", "0");
          const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: "Bearer " + key }, body: fd });
          if (res.status === 401) { fail("Groq API key không hợp lệ — dán lại key đúng vào ô bên dưới.", true); return; }
          if (!res.ok) { if (!last && (res.status === 404 || res.status === 400)) continue; throw new Error("HTTP " + res.status); }
          const d = await res.json();
          const text = ((d && d.text) || "").trim();
          if (text) {
            setStatus((s) => (s === "error" ? "listening" : s)); setError("");
            if (!CC_HALLU_RE.test(text)) pushLine(text, CC_SRC[m] === "vi" ? "vi" : m === "zh" ? "zh" : "en");
          }
          return;
        } catch (e) {
          if (last) fail("Lỗi kết nối tới Groq — đang tự thử lại…");
        }
      }
    }, [pushLine]);

    // Vòng ghi âm theo đoạn (micro ở chế độ whisper, hoặc âm thanh máy tính)
    const recordLoop = useCallback(async (which, gen) => {
      const graph = which === "mic" ? R.micGraph : R.tabGraph;
      const alive = () => R.active && !R.paused && (which === "mic" ? gen === R.gen && R.micGraph === graph : gen === R.tabGen && R.hasTab && R.tabGraph === graph);
      if (!graph || !alive()) return;
      let rec;
      try { const mt = ccPickMime(); rec = new MediaRecorder(graph.dest.stream, mt ? { mimeType: mt } : undefined); }
      catch (e) { if (which === "mic") fail("Trình duyệt này không ghi âm được (MediaRecorder)."); return; }
      if (which === "mic") R.micRec = rec; else R.tabRec = rec;
      graph.reset();
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
      const stopped = new Promise((r) => { rec.onstop = r; });
      rec.start();
      await new Promise((r) => setTimeout(r, CC_CHUNK_MS));
      if (rec.state !== "inactive") rec.stop();
      await stopped;
      if (!alive()) return;
      if (graph.peak() >= CC_SILENCE_RMS && chunks.length) {
        if (which === "tab") { R.silent = 0; setSilenceHint(""); }
        transcribe(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
      } else if (which === "tab" && ++R.silent >= 4) {
        setSilenceHint("Chưa nghe thấy âm thanh máy tính — trong hộp thoại chia sẻ, chọn \"Toàn bộ màn hình\" và bật \"Also share system audio\"; kiểm tra máy có đang tắt tiếng không.");
      }
      recordLoop(which, gen);
    }, [transcribe]);

    const startSpeech = useCallback(() => {
      const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Ctor) return false;
      const r = new Ctor();
      const lang = CC_SRC[R.mode] === "vi" ? "vi" : R.mode === "zh" ? "zh" : "en";
      r.lang = CC_REC[R.mode] || "en-US";
      r.continuous = true;
      r.interimResults = true;
      let committed = {}, pIdx = -1, pWords = null, timer = null;
      const flush = () => {
        if (timer) { clearTimeout(timer); timer = null; }
        if (R.rec !== r || pIdx < 0 || !pWords) return;
        const rest = pWords.slice(committed[pIdx] || 0);
        if (rest.length) { pushLine(rest.join(" "), lang); committed[pIdx] = pWords.length; }
        pIdx = -1; pWords = null; setInterim("");
      };
      r.onresult = (ev) => {
        const parts = [];
        let li = -1, lw = null;
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          const words = res[0].transcript.trim().split(/\s+/).filter(Boolean);
          const rest = words.slice(committed[i] || 0);
          if (res.isFinal) {
            if (rest.length) pushLine(rest.join(" "), lang);
            committed[i] = Math.max(committed[i] || 0, words.length);
            if (pIdx === i) { pIdx = -1; pWords = null; }
          } else { if (rest.length) parts.push(rest.join(" ")); li = i; lw = words; }
        }
        setInterim(parts.join(" "));
        setStatus("listening"); setError("");
        if (timer) { clearTimeout(timer); timer = null; }
        if (li >= 0) {
          pIdx = li; pWords = lw;
          if (lw.length - (committed[li] || 0) >= CC_MAX_WORDS) flush(); else timer = setTimeout(flush, CC_PAUSE_MS);
        }
      };
      r.onerror = (ev) => {
        if (ev.error === "no-speech" || ev.error === "aborted") return;
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") fail("Chưa cấp quyền micro — bấm biểu tượng ổ khóa cạnh thanh địa chỉ để cho phép.");
        else if (ev.error === "network") fail("Nhận diện giọng nói cần mạng internet.");
      };
      r.onend = () => { // Chrome tự ngắt sau một lúc im lặng → tự nghe lại
        flush(); committed = {};
        if (R.rec === r && R.active && !R.paused && !R.yielded && R.engine === "speech") { try { r.start(); } catch (e) {} }
      };
      try { r.start(); } catch (e) { return false; }
      R.rec = r;
      return true;
    }, [pushLine]);

    const startMic = useCallback(async () => {
      const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (Ctor) { R.engine = "speech"; if (startSpeech()) return; }
      R.engine = "whisper";
      if (!ccGroqKey()) {
        fail("Trình duyệt này không có nhận diện giọng nói tức thời (dùng Chrome/Edge), hoặc dán Groq API key để dùng chế độ theo đoạn.", true);
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fail("Trình duyệt không cho dùng micro (cần mở trang qua https)."); return; }
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!R.active || R.paused) { s.getTracks().forEach((t) => t.stop()); return; }
        R.mic = s; R.micGraph = ccAudioGraph(s);
        recordLoop("mic", R.gen);
      } catch (e) { fail("Chưa cấp quyền micro — bấm biểu tượng ổ khóa cạnh thanh địa chỉ để cho phép."); }
    }, [startSpeech, recordLoop]);

    const stopMic = useCallback(() => {
      R.gen++;
      if (R.rec) { const r = R.rec; R.rec = null; try { r.onend = null; r.stop(); } catch (e) {} }
      if (R.micRec && R.micRec.state !== "inactive") { try { R.micRec.stop(); } catch (e) {} }
      R.micRec = null;
      if (R.mic) { R.mic.getTracks().forEach((t) => t.stop()); R.mic = null; }
      if (R.micGraph) { R.micGraph.close(); R.micGraph = null; }
      setInterim("");
    }, []);

    const stopTab = useCallback(() => {
      R.hasTab = false; R.tabGen++; setHasTab(false);
      if (R.tabRec && R.tabRec.state !== "inactive") { try { R.tabRec.stop(); } catch (e) {} }
      R.tabRec = null;
      if (R.tab) { R.tab.getTracks().forEach((t) => t.stop()); R.tab = null; }
      if (R.tabGraph) { R.tabGraph.close(); R.tabGraph = null; }
    }, []);

    const start = useCallback(async () => {
      if (R.active) return;
      Object.assign(R, { active: true, paused: false, yielded: false, silent: 0, hasTab: false });
      setActive(true); setPaused(false); setStatus("listening"); setError(""); setNeedKey(false);
      setLines([]); setInterim(""); setHasTab(false); setSilenceHint("");
      await startMic();
    }, [startMic]);

    const stop = useCallback(() => {
      Object.assign(R, { active: false, paused: false, yielded: false });
      stopMic(); stopTab();
      R.engine = "speech";
      setActive(false); setPaused(false); setStatus("idle"); setError(""); setNeedKey(false);
      setLines([]); setInterim(""); setSilenceHint("");
    }, [stopMic, stopTab]);

    const pause = useCallback(() => {
      if (!R.active || R.paused) return;
      R.paused = true; setPaused(true); setStatus("paused");
      stopMic();
      R.tabGen++;
      if (R.tabRec && R.tabRec.state !== "inactive") { try { R.tabRec.stop(); } catch (e) {} }
    }, [stopMic]);

    const resume = useCallback(async () => {
      if (!R.active || !R.paused) return;
      R.paused = false; R.silent = 0;
      setPaused(false); setStatus("listening"); setError(""); setNeedKey(false); setSilenceHint("");
      if (R.hasTab) recordLoop("tab", R.tabGen);
      await startMic();
    }, [startMic, recordLoop]);

    const switchMode = useCallback((m) => {
      if (m === R.mode) return;
      R.mode = m; setMode(m);
      try { localStorage.setItem(CC_MODE_KEY + (ccIsZhPage() ? "_zh" : ""), m); } catch (e) {}
      if (R.active && !R.paused && !R.yielded) { stopMic(); setStatus("listening"); setError(""); setNeedKey(false); startMic(); }
    }, [stopMic, startMic]);

    const addTabAudio = useCallback(async () => {
      if (!R.active) return;
      if (!ccGroqKey()) { fail("Nghe âm thanh máy tính cần Groq API key miễn phí — dán vào ô bên dưới.", true); return; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { fail("Trình duyệt này không lấy được âm thanh máy tính (dùng Chrome/Edge trên máy tính)."); return; }
      try {
        const ds = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: "monitor", frameRate: { ideal: 1, max: 5 } }, audio: { systemAudio: "include" }, preferCurrentTab: false });
        const tracks = ds.getAudioTracks();
        ds.getVideoTracks().forEach((t) => t.stop());
        if (!tracks.length) { setSilenceHint("Chưa lấy được âm thanh — trong hộp thoại, chọn \"Toàn bộ màn hình\" (Entire Screen) rồi bật \"Also share system audio\" trước khi bấm Chia sẻ."); return; }
        if (R.hasTab) stopTab();
        const s = new MediaStream(tracks);
        R.tab = s; R.tabGraph = ccAudioGraph(s); R.hasTab = true; R.silent = 0;
        setHasTab(true); setSilenceHint("");
        tracks[0].addEventListener("ended", stopTab); // bấm "Dừng chia sẻ" trên thanh của trình duyệt
        if (!R.paused) recordLoop("tab", R.tabGen);
      } catch (e) { /* bấm Hủy ở hộp thoại chia sẻ */ }
    }, [stopTab, recordLoop]);

    const clickTabAudio = () => {
      let seen = false;
      try { seen = localStorage.getItem(CC_SYS_AUDIO_WARN_KEY) === "1"; } catch (e) {}
      if (seen) addTabAudio(); else setShowWarn(true);
    };

    const saveKey = () => {
      const k = keyInput.trim();
      if (!k) return;
      saveGroqKey(k);
      setKeyInput(""); setNeedKey(false); setError(""); setStatus("listening");
      if (R.active && !R.paused) { stopMic(); startMic(); }
    };

    // Ô ghi chú bật đọc chính tả → nhường micro, xong thì nghe tiếp
    useEffect(() => {
      const onStart = () => {
        if (!R.active || R.paused || R.engine !== "speech") return;
        R.yielded = true; stopMic(); setStatus("yield");
      };
      const onEnd = () => {
        if (!R.yielded) return;
        R.yielded = false;
        if (R.active && !R.paused) { setStatus("listening"); startMic(); }
      };
      window.addEventListener("night-dictation-start", onStart);
      window.addEventListener("night-dictation-end", onEnd);
      return () => { window.removeEventListener("night-dictation-start", onStart); window.removeEventListener("night-dictation-end", onEnd); };
    }, [stopMic, startMic]);

    useEffect(() => () => stop(), [stop]); // rời trang → tắt micro

    const MODES = ccIsZhPage() ? [
      { key: "zh", label: "中文 → VI", hint: "Nghe tiếng Trung (phổ thông), hiện chữ giản thể + dịch sang tiếng Việt" },
      { key: "vz", label: "VI → 中文", hint: "Nghe tiếng Việt, dịch sang tiếng Trung giản thể" },
    ] : [
      { key: "en", label: "EN → VI", hint: "Nghe tiếng Anh, dịch sang tiếng Việt — chữ hiện tức thời" },
      { key: "vi", label: "VI → EN", hint: "Nghe tiếng Việt, dịch sang tiếng Anh — chữ hiện tức thời" },
    ];
    const statusText = { error: "Lỗi", paused: "Tạm dừng", yield: "Nhường mic cho ghi chú", listening: "Đang nghe", idle: "" }[status];
    const dot = status === "error" ? "bg-rose-500" : status === "paused" || status === "yield" ? "bg-amber-400" : "bg-emerald-400 animate-pulse";
    const tag = (lang, cls) => h("span", { className: "relative -top-0.5 shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold " + cls }, lang === "vi" ? "VI" : lang === "zh" ? "中" : "EN");

    if (!active) {
      return h("button", {
        onClick: start,
        title: "Phụ đề trực tiếp — nghe micro (và âm thanh máy tính), hiện chữ + bản dịch (EN → VI hoặc VI → EN)",
        className: "night-cc-btn fixed bottom-4 right-[4.75rem] z-[60] flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-sm font-extrabold tracking-wide text-slate-700 shadow-floating transition hover:border-primary hover:text-primary",
      }, "CC");
    }

    return h(React.Fragment, null,
      showWarn && h("div", { className: "fixed inset-0 z-[300] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm", onClick: () => setShowWarn(false) },
        h("div", { className: "w-full max-w-md space-y-3 rounded-3xl bg-white p-6 shadow-2xl", onClick: (e) => e.stopPropagation() },
          h("h3", { className: "text-lg font-extrabold text-slate-800" }, "⚠️ Lưu ý trước khi chia sẻ âm thanh"),
          h("p", { className: "text-sm leading-relaxed text-slate-600" }, "Hộp thoại chia sẻ màn hình sẽ hiện ra: chọn ", h("b", null, "Toàn bộ màn hình"), " và bật ", h("b", null, "Also share system audio"), " rồi bấm Chia sẻ. Trang chỉ lấy âm thanh, không ghi hình."),
          h("p", { className: "rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-sm font-semibold leading-relaxed text-rose-600" }, "Trên Mac, lần đầu dùng có thể phải cấp quyền \"Screen & System Audio Recording\" cho Chrome và Chrome sẽ tự khởi động lại. Ghi chú vẫn được lưu, nhưng bản ghi âm đang làm dở sẽ mất."),
          h("p", { className: "text-xs leading-relaxed text-slate-400" }, "Để không bị gián đoạn giữa buổi: vào System Settings → Privacy & Security → Screen & System Audio Recording, bật sẵn cho Chrome rồi mở lại Chrome một lần trước khi dạy."),
          h("button", {
            onClick: () => { try { localStorage.setItem(CC_SYS_AUDIO_WARN_KEY, "1"); } catch (e) {} setShowWarn(false); addTabAudio(); },
            className: "w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-white hover:bg-amber-600",
          }, "Đã hiểu, chia sẻ âm thanh"))),
      h("div", { ref: barRef, className: "fixed bottom-0 left-0 right-0 z-[70] flex flex-col gap-1.5 border-t border-white/10 bg-slate-950/85 px-4 pb-3 pt-2 text-white shadow-[0_-4px_24px_rgba(0,0,0,0.25)] backdrop-blur-md sm:px-6" },
        h("div", { className: "flex flex-wrap items-center gap-2 sm:gap-3" },
          h("div", { className: "flex shrink-0 items-center gap-1.5" },
            h("span", { className: "h-2.5 w-2.5 rounded-full " + dot }),
            h("span", { className: "text-[11px] font-bold uppercase tracking-wide text-slate-300" }, statusText)),
          h("div", { className: "flex shrink-0 items-center rounded-full border border-white/15 bg-white/10 p-0.5", title: "Chọn chiều dịch" },
            MODES.map((m) => h("button", {
              key: m.key, onClick: () => switchMode(m.key), title: m.hint,
              className: "h-6 whitespace-nowrap rounded-full px-2.5 text-[11px] font-extrabold transition-colors " + (mode === m.key ? "bg-white text-slate-900" : "text-slate-300 hover:text-white"),
            }, m.label))),
          h("div", { className: "flex-1" }),
          h("div", { className: "flex shrink-0 items-center gap-2" },
            hasTab
              ? h("button", { onClick: stopTab, title: "Thôi nghe âm thanh máy tính", className: "flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/30 bg-emerald-500/20 px-3 text-[11px] font-bold text-emerald-300" }, "🔊 ", h("span", { className: "hidden sm:inline" }, "Đang nghe máy tính"))
              : h("button", { onClick: clickTabAudio, title: "Nghe thêm âm thanh máy tính (video, nhạc, Zoom…) — cần Groq key", className: "flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-3 text-[11px] font-bold transition-colors hover:bg-white/20" }, "🔊 ", h("span", { className: "hidden sm:inline" }, "Âm thanh máy tính")),
            h("button", { onClick: stop, title: "Tắt phụ đề", className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs transition-colors hover:bg-rose-500" }, "✕"))),
        h("div", { className: "flex items-center gap-4" },
          h("div", { className: "mx-auto flex max-h-[24vh] min-w-0 max-w-4xl flex-1 flex-col justify-end gap-1.5 overflow-hidden text-left" },
            status === "error" && error
              ? h("div", { className: "space-y-2 text-center" },
                  h("p", { className: "text-sm font-bold text-rose-300 sm:text-base" }, error),
                  needKey && h("div", { className: "mx-auto flex max-w-lg gap-2" },
                    h("input", { value: keyInput, onChange: (e) => setKeyInput(e.target.value), onKeyDown: (e) => { if (e.key === "Enter") saveKey(); }, placeholder: "gsk_…", className: "min-w-0 flex-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-sm text-white outline-none placeholder:text-slate-400 focus:border-white/50" }),
                    h("button", { onClick: saveKey, className: "rounded-xl bg-white px-3 py-1.5 text-sm font-bold text-slate-900 hover:bg-slate-200" }, "Lưu key")),
                  needKey && h("a", { href: "https://console.groq.com/keys", target: "_blank", rel: "noopener", className: "text-xs text-slate-400 underline" }, "Lấy key miễn phí ở console.groq.com/keys"))
              : h(React.Fragment, null,
                  lines.length === 0 && !interim && h("p", { className: "text-center text-sm " + (silenceHint ? "font-semibold text-amber-300" : "italic text-slate-400") },
                    status === "paused" ? "Đã tạm dừng — bấm nút micro để nghe tiếp, phụ đề vẫn giữ nguyên."
                      : status === "yield" ? "Ô ghi chú đang dùng micro — ghi xong phụ đề sẽ tự nghe tiếp."
                      : silenceHint || (CC_SRC[mode] === "vi" ? "Đang chờ tiếng Việt…" : mode === "zh" ? "Đang chờ tiếng Trung…" : "Đang chờ tiếng Anh…")),
                  lines.length > 0 && silenceHint && h("p", { className: "text-center text-xs font-semibold text-amber-300" }, silenceHint),
                  lines.map((l) => h("div", { key: l.id },
                    h("p", { className: "flex items-baseline gap-2 text-base font-bold leading-snug sm:text-lg" }, tag(l.lang, "bg-white/15 text-slate-300"), h("span", null, l.text)),
                    h("p", { className: "pl-8 text-sm font-semibold leading-snug text-orange-300 sm:text-base" }, l.tr || h("span", { className: "opacity-60" }, "đang dịch…")))),
                  interim && h("div", null,
                    h("p", { className: "flex items-baseline gap-2 text-base font-bold leading-snug text-sky-300 sm:text-lg" }, tag(CC_SRC[mode] === "vi" ? "vi" : mode === "zh" ? "zh" : "en", "bg-sky-400/20 text-sky-200"), h("span", null, interim)),
                    interimTr && h("p", { className: "pl-8 text-sm font-semibold leading-snug text-orange-300/80 sm:text-base" }, interimTr)))),
          h("button", {
            onClick: () => (paused ? resume() : pause()),
            title: paused ? "Nghe tiếp (bật lại micro)" : "Tạm dừng (tắt micro, giữ phụ đề đang hiện)",
            className: "flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full shadow-lg transition-all active:scale-95 " + (paused ? "bg-emerald-500 text-white hover:bg-emerald-600" : "border border-white/20 bg-white/15 text-white hover:bg-white/25"),
          }, h("span", { className: "text-xl leading-none" }, paused ? "🎙️" : "⏸"), h("span", { className: "text-[8px] font-extrabold uppercase tracking-wide" }, paused ? "Nghe tiếp" : "Tạm dừng")))));
  }

  /* ===================== IN / LƯU PDF =====================
     Nút "🖨 In" trên thanh menu → mở màn hình soạn bản in (phiếu học tập) từ dữ liệu bài:
     • Chọn phần cần in, 1 hoặc 2 trang trên 1 mặt giấy (2 trang = A4 ngang chia đôi), cỡ chữ.
     • Từ vựng: hiện / ẩn nghĩa (để học viên tự điền), hiện / ẩn ảnh. Hiện / ẩn đáp án & câu mẫu, dòng kẻ để viết.
     • Bấm vào chữ để sửa trực tiếp; nút ✕ ở góc mỗi khối để bỏ khối đó khỏi bản in.
     • "In / Lưu PDF" mở hộp thoại in của trình duyệt — chọn máy in, hoặc "Lưu dưới dạng PDF".
     Chỉ dựng bằng DOM thường (không React) để chỉnh sửa tay không bị mất khi đổi tùy chọn. */
  const PRINT_CSS = `
  #np-root { position: fixed; inset: 0; z-index: 9999; display: flex; flex-direction: column; background: #e2e8f0; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; color: #0f172a; }
  #np-root .np-bar { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; padding: 10px 14px; background: #fff; border-bottom: 1px solid #cbd5e1; box-shadow: 0 4px 14px -8px rgba(15,23,42,.25); font-size: 13px; }
  #np-root .np-bar b { font-weight: 800; }
  #np-root .np-grp { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  #np-root .np-grp > span.np-lbl { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: .04em; }
  #np-root .np-seg { display: inline-flex; background: #f1f5f9; border-radius: 999px; padding: 2px; }
  #np-root .np-seg button { border: 0; background: transparent; padding: 5px 11px; border-radius: 999px; font: inherit; font-size: 12px; font-weight: 700; color: #64748b; cursor: pointer; }
  #np-root .np-seg button.on { background: #fff; color: #4338ca; box-shadow: 0 1px 3px rgba(0,0,0,.15); }
  #np-root .np-chk { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; color: #334155; cursor: pointer; white-space: nowrap; }
  #np-root .np-btn { border: 0; border-radius: 999px; padding: 8px 14px; font: inherit; font-size: 13px; font-weight: 800; cursor: pointer; }
  #np-root .np-btn.main { background: #4338ca; color: #fff; box-shadow: 0 8px 20px -8px rgba(67,56,202,.7); }
  #np-root .np-btn.ghost { background: #f1f5f9; color: #334155; }
  #np-root .np-secs { display: flex; flex-wrap: wrap; gap: 4px 10px; padding: 8px 14px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 12px; }
  #np-root .np-tip { font-size: 11px; color: #64748b; padding: 6px 14px; background: #fffbeb; border-bottom: 1px solid #fde68a; }
  #np-root .np-scroll { flex: 1; overflow: auto; padding: 24px 12px 60px; }
  .np-sheet { --np-fs: 10.5pt; --acc: #6C70DC; --acc-soft: #EDEEFD; --acc-ink: #fff; --acc-text: #4A4EB8; box-sizing: border-box; background: #fff; margin: 0 auto; width: 210mm; min-height: 297mm; padding: 13mm 13mm; box-shadow: 0 10px 40px -12px rgba(15,23,42,.35); font-family: 'Plus Jakarta Sans', 'Be Vietnam Pro', system-ui, sans-serif; font-size: var(--np-fs); line-height: 1.55; color: #23232B; outline: none; }
  .np-sheet.two { width: 297mm; min-height: 210mm; padding: 10mm 10mm; font-size: calc(var(--np-fs) * .86); }
  .np-sheet.two .np-lesson { column-count: 2; column-gap: 12mm; column-rule: 1px dashed #D9D9E3; }
  .np-sheet .np-lesson + .np-lesson, .np-sheet .np-cover + .np-lesson { break-before: page; page-break-before: always; }
  .np-sheet.two .np-cover { min-height: 180mm; }
  .np-sheet * { box-sizing: border-box; }
  .np-sheet h1 { font-size: 1.9em; font-weight: 800; margin: .05em 0 .15em; line-height: 1.18; letter-spacing: -.01em; }
  .np-sheet h2 { font-size: 1.22em; font-weight: 800; margin: 0 0 .35em; color: #23232B; display: flex; gap: .55em; align-items: center; line-height: 1.25; }
  .np-sheet h2 .np-num { flex: none; font-size: .78em; min-width: 2.1em; height: 2.1em; display: inline-flex; align-items: center; justify-content: center; color: var(--acc-ink); background: var(--acc); border-radius: .65em; }
  .np-sheet h2 .np-b8 { font-size: .62em; font-weight: 800; letter-spacing: .08em; color: #92570A; background: #FEF3C7; border-radius: 999px; padding: .25em .7em; }
  .np-sheet h2 .np-stk { width: 2.6em; height: 2.6em; object-fit: contain; margin-left: auto; }
  .np-sheet h3 { font-size: 1em; font-weight: 800; margin: .8em 0 .35em; color: var(--acc-text); }
  .np-sheet p { margin: .22em 0; }
  .np-sheet ul, .np-sheet ol { margin: .25em 0 .25em 1.25em; padding: 0; }
  .np-sheet li { margin: .15em 0; }
  .np-sheet li::marker { color: var(--acc-text); font-weight: 800; }
  /* --- đầu bài --- */
  .np-sheet .np-head { display: grid; grid-template-columns: auto 1fr auto; gap: 0 1.1em; align-items: center; background: var(--acc-soft); border-radius: 1.1em; padding: 1em 1.2em; margin-bottom: .9em; break-inside: avoid; position: relative; }
  .np-sheet .np-bnum { width: 4.3em; height: 4.3em; border-radius: 1em; background: var(--acc); color: var(--acc-ink); display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1; }
  .np-sheet .np-bnum small { font-size: .62em; font-weight: 800; letter-spacing: .12em; opacity: .85; }
  .np-sheet .np-bnum b { font-size: 1.85em; font-weight: 800; margin-top: .08em; }
  .np-sheet .np-brand { font-size: .74em; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: var(--acc-text); }
  .np-sheet .np-meta { font-size: .86em; color: #5B5B6B; }
  .np-sheet .np-hstk { width: 5.2em; height: 5.2em; object-fit: contain; }
  .np-sheet .np-who { grid-column: 1 / -1; display: flex; gap: .7em; margin-top: .8em; font-size: .86em; }
  .np-sheet .np-who span { flex: 1; background: #fff; border-radius: .6em; padding: .45em .7em; color: #8A8A99; font-weight: 700; }
  .np-sheet .np-who span:first-child { flex: 2.2; }
  /* --- mục tiêu --- */
  .np-sheet .np-goals { border: 1.5px solid #E6E6EE; border-radius: 1em; padding: .7em 1em .6em; margin: 0 0 1.2em; break-inside: avoid; }
  .np-sheet .np-goals .np-gt { font-weight: 800; font-size: .8em; letter-spacing: .1em; text-transform: uppercase; color: var(--acc-text); margin-bottom: .25em; }
  .np-sheet .np-goals p { padding-left: 1.7em; position: relative; margin: .3em 0; }
  .np-sheet .np-goals p::before { content: ""; position: absolute; left: 0; top: .2em; width: 1.05em; height: 1.05em; border: 1.6px solid var(--acc); border-radius: .3em; }
  /* --- mỗi phần + lề ghi chú --- */
  .np-sheet .np-sec { margin: 0 0 1.3em; }
  .np-sheet .np-aside { display: none; }
  .np-sheet.show-notes .np-body { display: grid; grid-template-columns: minmax(0, 1fr) 30mm; gap: 0 5mm; }
  .np-sheet.show-notes .np-aside { display: block; border-left: 1.5px solid var(--acc-soft); padding-left: 3mm; background: repeating-linear-gradient(to bottom, transparent 0, transparent calc(1.85em - 1px), #E3E3EC calc(1.85em - 1px), #E3E3EC 1.85em); background-clip: content-box; min-height: 3em; }
  .np-sheet .np-aside span { display: block; background: #fff; font-size: .62em; font-weight: 800; letter-spacing: .14em; color: #B3B3C2; text-transform: uppercase; padding-bottom: .2em; }
  .np-sheet.two .np-body { display: block !important; } .np-sheet.two .np-aside { display: none !important; }
  .np-sheet.show-notes:not(.two) .np-vgrid { grid-template-columns: repeat(2, 1fr); }
  .np-sheet .np-desc { color: #6B6B78; font-size: .88em; margin: -.1em 0 .6em; padding-left: .8em; border-left: 3px solid var(--acc-soft); font-style: italic; }
  .np-sheet .np-blk { position: relative; }
  .np-sheet .np-avoid { break-inside: avoid; page-break-inside: avoid; }
  .np-sheet .np-box { background: #F7F7FA; border-radius: .9em; padding: .6em .85em; margin: .45em 0; }
  .np-sheet .np-box.np-avoid, .np-sheet .np-avoid .np-box { break-inside: avoid; page-break-inside: avoid; }
  .np-sheet .np-box.hl { background: var(--acc-soft); border-left: 4px solid var(--acc); border-radius: .4em .9em .9em .4em; font-size: 1.05em; }
  .np-sheet ul { list-style: disc; } .np-sheet ol { list-style: decimal; }
  .np-sheet .np-soft { color: #6B6B78; font-size: .9em; }
  .np-sheet .np-ipa { color: var(--acc-text); font-size: .88em; }
  .np-sheet .np-tag { display: inline-block; font-size: .74em; font-weight: 800; background: var(--acc-soft); color: var(--acc-text); border-radius: 999px; padding: .05em .6em; margin-right: .4em; vertical-align: .08em; }
  .np-sheet .np-hint { display: block; background: #FFFBEB; border-radius: .7em; padding: .45em .75em; margin: .45em 0; font-size: .92em; }
  .np-sheet .np-hint b.np-tl { display: inline-block; font-size: .72em; letter-spacing: .1em; text-transform: uppercase; color: #B45309; margin-right: .5em; }
  .np-sheet table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: .92em; margin: .35em 0; border: 1px solid #E6E6EE; border-radius: .7em; overflow: hidden; }
  .np-sheet th, .np-sheet td { border-bottom: 1px solid #EEEEF4; padding: .35em .55em; vertical-align: top; text-align: left; }
  .np-sheet tr:last-child > * { border-bottom: 0; }
  .np-sheet th { background: var(--acc-soft); font-weight: 800; color: #3A3A48; }
  .np-sheet tr { break-inside: avoid; }
  /* --- thẻ từ vựng --- */
  .np-sheet .np-vgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: .5em; }
  .np-sheet.two .np-vgrid { grid-template-columns: repeat(2, 1fr); }
  .np-sheet .np-v { border: 1.2px solid #E6E6EE; border-radius: .9em; padding: .45em .55em; display: flex; gap: .55em; align-items: flex-start; break-inside: avoid; background: #fff; }
  .np-sheet .np-v img { width: 3.4em; height: 3.4em; object-fit: contain; flex: none; }
  .np-sheet .np-v .np-w { font-weight: 800; line-height: 1.2; font-size: 1.04em; }
  .np-sheet .np-v .np-ex { font-style: italic; color: #5B5B6B; font-size: .84em; margin-top: .15em; }
  .np-sheet .np-v .np-mine { display: none; border-bottom: 1px dotted #B9B9C8; height: 1.5em; margin-top: .2em; font-size: .72em; color: #B3B3C2; }
  .np-sheet.show-lines .np-v .np-mine { display: block; }
  .np-sheet .np-mean { color: #0F766E; font-weight: 700; font-size: .92em; }
  .np-sheet .np-blank { display: none; border-bottom: 1px solid #B9B9C8; min-height: 1.3em; }
  .np-sheet.hide-mean .np-mean { display: none; }
  .np-sheet.hide-mean .np-blank { display: block; }
  .np-sheet.hide-img .np-v img, .np-sheet.hide-img .np-cimg, .np-sheet.hide-img .np-stk, .np-sheet.hide-img .np-hstk { display: none; }
  .np-sheet .np-cimg { float: right; width: 4.2em; height: 4.2em; object-fit: contain; margin: 0 0 .3em .5em; }
  .np-sheet .np-hz { font-family: 'Noto Serif SC', 'Songti SC', 'SimSun', serif; font-size: 1.15em; }
  .np-sheet .np-line-ans { color: #A3A3B2; }
  .np-sheet .np-ans { color: #047857; }
  .np-sheet .np-anskey { border-top: 1.5px dashed #D1D1DC; margin-top: .55em; padding-top: .35em; font-size: .86em; color: #047857; }
  .np-sheet.hide-ans .np-ans, .np-sheet.hide-ans .np-anskey { display: none; }
  /* --- dòng kẻ vở --- */
  .np-sheet .np-lines { display: none; margin: .5em 0 .2em; border-left: 2px solid #FCA5A5; padding-left: .4em; }
  .np-sheet.show-lines .np-lines { display: block; }
  .np-sheet .np-lines div { border-bottom: 1px solid #C7D7F2; height: 1.95em; }
  .np-sheet .np-line { margin: .12em 0; }
  .np-sheet .np-line b.np-sp { display: inline-block; min-width: 3.2em; color: var(--acc-text); }
  .np-sheet .np-q { margin: .55em 0 .25em; }
  .np-sheet .np-q > b:first-child { display: inline-flex; align-items: center; justify-content: center; min-width: 1.6em; height: 1.6em; border-radius: 50%; background: var(--acc-soft); color: var(--acc-text); font-size: .82em; margin-right: .4em; }
  .np-sheet .np-opts { margin: .15em 0 0 2.1em; display: flex; flex-wrap: wrap; gap: .25em 1.6em; }
  .np-sheet .np-opt { display: inline-flex; gap: .45em; align-items: baseline; }
  .np-sheet .np-opt::before { content: ""; flex: none; width: .95em; height: .95em; border: 1.5px solid #9A9AAB; border-radius: 50%; transform: translateY(.12em); }
  .np-sheet .np-gap { display: inline-block; min-width: 6.5em; border-bottom: 1.5px solid #9A9AAB; margin: 0 .2em; height: 1.1em; vertical-align: -.15em; }
  .np-sheet .np-check { position: relative; padding-left: 1.75em; }
  .np-sheet .np-check::before { content: ""; position: absolute; left: 0; top: .22em; width: 1.05em; height: 1.05em; border: 1.6px solid #9A9AAB; border-radius: .28em; }
  .np-sheet .np-ex-badge { display: inline-block; font-size: .7em; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #fff; background: #23232B; border-radius: 999px; padding: .2em .8em; margin: .2em 0 .3em; }
  .np-sheet u { text-decoration: none; background: #FDE68A; border-radius: 2px; padding: 0 .05em; }
  /* --- cuối bài --- */
  .np-sheet .np-end { display: none; break-inside: avoid; margin-top: 1.2em; border: 1.5px solid #E6E6EE; border-radius: 1em; padding: .7em 1em; }
  .np-sheet.show-lines .np-end { display: block; }
  .np-sheet .np-end .np-gt { font-weight: 800; font-size: .8em; letter-spacing: .1em; text-transform: uppercase; color: var(--acc-text); }
  .np-sheet .np-dots { height: 5.5cm; margin: .4em 0 .6em; background-image: radial-gradient(circle, #C9C9D6 1px, transparent 1.3px); background-size: 6mm 6mm; border-radius: .5em; }
  .np-sheet .np-rate { display: flex; align-items: center; gap: .6em; font-size: .9em; font-weight: 700; color: #5B5B6B; flex-wrap: wrap; }
  .np-sheet .np-rate i { width: 1.4em; height: 1.4em; border: 1.6px solid #9A9AAB; border-radius: 50%; display: inline-block; }
  /* --- bìa khoá --- */
  .np-sheet .np-cover { min-height: 255mm; display: flex; flex-direction: column; break-after: page; }
  .np-sheet .np-cv-top { background: var(--acc); color: var(--acc-ink); border-radius: 1.4em; padding: 2.2em 2em 1.8em; position: relative; overflow: hidden; }
  .np-sheet .np-cv-top .np-brand { color: inherit; opacity: .85; }
  .np-sheet .np-cv-top h1 { font-size: 2.9em; margin: .3em 0 .2em; max-width: 75%; }
  .np-sheet .np-cv-top p { opacity: .9; max-width: 70%; }
  .np-sheet .np-cv-top img { position: absolute; right: 1.2em; bottom: .8em; width: 9em; height: 9em; object-fit: contain; }
  .np-sheet .np-cv-who { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: .7em; margin: 1.2em 0; }
  .np-sheet .np-cv-who span { border: 1.5px solid #E6E6EE; border-radius: .7em; padding: .7em .9em; font-weight: 700; color: #8A8A99; font-size: .9em; }
  .np-sheet .np-toc { columns: 2; column-gap: 2em; font-size: .92em; }
  .np-sheet .np-toc p { display: flex; gap: .6em; align-items: baseline; break-inside: avoid; border-bottom: 1px dotted #D1D1DC; padding: .3em 0; margin: 0; }
  .np-sheet .np-toc b { color: var(--acc-text); min-width: 2em; }
  .np-sheet .np-toc i { margin-left: auto; flex: none; width: 1em; height: 1em; border: 1.5px solid #9A9AAB; border-radius: .25em; }
  .np-sheet .np-x { display: none; position: absolute; top: -.2em; right: -.2em; z-index: 2; width: 1.5em; height: 1.5em; border-radius: 999px; border: 0; background: #f43f5e; color: #fff; font-size: 12px; font-weight: 800; cursor: pointer; line-height: 1.5em; text-align: center; }
  .np-sheet.editing .np-blk:hover { outline: 1px dashed #a5b4fc; outline-offset: 2px; }
  .np-sheet.editing .np-blk:hover > .np-x { display: block; }
  .np-sheet .np-pb { break-before: page; }
  @page { @bottom-left { content: "Night IELTS · nightielts.id.vn"; font: 8pt 'Plus Jakarta Sans', sans-serif; color: #A3A3B2; } @bottom-right { content: counter(page); font: 700 8pt 'Plus Jakarta Sans', sans-serif; color: #A3A3B2; } }
  @media print {
    body.np-open > *:not(#np-root) { display: none !important; }
    body.np-open { padding: 0 !important; background: #fff !important; }
    #np-root { position: static !important; display: block !important; background: #fff !important; }
    #np-root .np-bar, #np-root .np-secs, #np-root .np-tip, .np-sheet .np-x { display: none !important; }
    #np-root .np-scroll { overflow: visible !important; padding: 0 !important; }
    .np-sheet, .np-sheet.two { width: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; box-shadow: none !important; outline: none !important; }
    .np-sheet .np-blk { outline: none !important; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }`;
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  // **đậm**, *nghiêng*, [chữ] → tô vàng (dùng cho bảng âm–chữ)
  const rh = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/\[([^\]]+)\]/g, "<u>$1</u>");
  const blk = (inner, cls = "") => `<div class="np-blk ${cls}"><button class="np-x" contenteditable="false" title="Bỏ khối này khỏi bản in">✕</button>${inner}</div>`;
  const lines = (n) => `<div class="np-lines">${"<div></div>".repeat(n)}</div>`;
  const tip = (t, label = "Mẹo") => t ? `<p class="np-hint"><b class="np-tl">${label}</b>${rh(t)}</p>` : "";
  const li = (arr, f = rh) => (arr && arr.length) ? `<ul>${arr.map((x) => `<li>${f(x)}</li>`).join("")}</ul>` : "";
  const ABC = "abcdefgh";

  function printGeneric(v, depth = 0) {
    if (v == null || depth > 5) return "";
    if (typeof v === "string") return /^(#|https?:|[\w-]+\.(webp|png|jpe?g|mp3))/.test(v) ? "" : `<p>${rh(v)}</p>`;
    if (typeof v === "number" || typeof v === "boolean") return "";
    if (Array.isArray(v)) return v.map((x) => printGeneric(x, depth + 1)).join("");
    const skip = new Set(["type", "id", "nav", "title", "desc", "ira", "img", "emoji", "ai", "mode", "talk", "target", "prep", "cols"]);
    return `<div class="np-box">${Object.entries(v).filter(([k]) => !skip.has(k)).map(([, x]) => printGeneric(x, depth + 1)).join("")}</div>`;
  }

  const PRINTERS = {
    vocab(s) {
      const groups = s.groups || [{ cards: s.cards || [] }];
      let out = groups.map((g) => blk(`${g.label ? `<h3>${rh(g.label)} <span class="np-soft">· ${g.cards.length} từ</span></h3>` : ""}<div class="np-vgrid">${g.cards.map((c) => blk(`<div class="np-v">${c.ira ? `<img src="${esc(IRA_BASE + c.ira)}" alt="">` : c.emoji ? `<span style="font-size:2em;line-height:1">${esc(c.emoji)}</span>` : ""}<div style="min-width:0;flex:1"><div class="np-w">${esc(c.word)}</div>${c.phonetic ? `<div class="np-ipa">${esc(c.phonetic)}</div>` : ""}<div class="np-mean">${rh(c.meaning)}</div><div class="np-blank"></div>${c.example ? `<div class="np-ex">${rh(c.example)}</div>` : ""}<div class="np-mine">Câu của em:</div></div></div>`)).join("")}</div>`)).join("");
      if (s.note) out += blk(`<div class="np-box hl"><b>${rh(s.note.title)}</b>${li(s.note.rows)}</div>`);
      return out;
    },
    dialogue(s) {
      const sp = s.speakers || [];
      let out = (s.parts || []).map((p, i) => blk(`<div class="np-box">${p.heading ? `<h3 style="margin-top:0">${i + 1}. ${rh(p.heading)}</h3>` : ""}${p.text ? `<p>${rh(p.text)}</p>` : ""}${(p.lines || []).map((l) => `<p class="np-line"><b class="np-sp">${esc(l.who)}:</b> ${rh(l.line)}</p>`).join("")}${(p.vocabHighlights || []).length ? `<p class="np-soft" style="margin-top:.35em"><b>Từ cần nhớ:</b> ${p.vocabHighlights.map((v) => `<b>${esc(v.word)}</b> <span class="np-ipa">${esc(v.phonetic || "")}</span> <span class="np-mean">${rh(v.meaning)}</span>`).join(" · ")}</p>` : ""}</div>`, "np-avoid")).join("");
      if (s.phrases) out += PRINTERS.phrases({ boxTitle: s.phrases.title, groups: s.phrases.groups, phrases: s.phrases.phrases });
      return out;
    },
    phrases(s) {
      const groups = s.groups || [{ phrases: s.phrases || [] }];
      return blk(`<div class="np-box">${s.boxTitle ? `<b>${rh(s.boxTitle)}</b>` : ""}${groups.map((g) => `${g.label ? `<h3>${rh(g.label)}</h3>` : ""}<ul>${(g.phrases || []).map((p) => typeof p === "string" ? `<li>${rh(p)}</li>` : `<li><b>${rh(p.phrase || p.en || "")}</b>${p.vi ? ` — ${rh(p.vi)}` : ""}${p.note ? ` <span class="np-soft">(${rh(p.note)})</span>` : ""}</li>`).join("")}</ul>`).join("")}</div>`);
    },
    grammar(s) {
      return (s.points || []).map((g, i) => blk(`<div class="np-box"><h3 style="margin-top:0">${i + 1}. ${rh(g.name)}</h3>${(g.forms || []).length ? `<table>${g.forms.map((f) => `<tr><th style="width:28%">${rh(f.label)}</th><td>${rh(f.pattern)}</td></tr>`).join("")}</table>` : ""}${(g.uses || []).length ? `<p><b>Cách dùng:</b></p>${li(g.uses)}` : ""}${(g.examples || []).length ? `<p><b>Ví dụ:</b></p><ul>${g.examples.map((e) => `<li>${rh(e.en)}${e.vi ? ` <span class="np-soft">— ${rh(e.vi)}</span>` : ""}</li>`).join("")}</ul>` : ""}${g.signals ? `<p><b>Dấu hiệu:</b> ${rh(g.signals)}</p>` : ""}${tip(g.note)}</div>`)).join("");
    },
    /* Chọn từ có phần gạch chân đọc khác (type "odd"): "h[ea]d /hed/" -> h<u>ea</u>d; phiên âm chỉ hiện trong đáp án */
    odd(s) {
      const sets = s.sets || [{ items: s.items || [] }];
      const word = (w) => esc(String(w).replace(/\s*\/[^/]*\/\s*$/, "")).replace(/\[([^\]]+)\]/g, '<span style="text-decoration:underline;text-underline-offset:2px;font-weight:800">$1</span>');
      const ipa = (w) => (String(w).match(/\/[^/]*\/\s*$/) || [""])[0].trim();
      let n = 0;
      return (s.intro ? blk(`<p class="np-soft">${rh(s.intro)}</p>`) : "") + `<span class="np-ex-badge">Luyện tập</span>` + sets.map((g) => {
        const start = n;
        const body = (g.items || []).map((it) => { n++; return `<div class="np-avoid"><p class="np-q"><b>${n}</b><span class="np-opts" style="display:inline">${(it.w || []).map((w, k) => `<span class="np-opt">${ABC[k]}. <span>${word(w)}</span></span>`).join("")}</span></p></div>`; }).join("");
        const key = (g.items || []).map((it, i) => `${start + i + 1}${ABC[it.a] || ""}`).join(" · ");
        const ipas = (g.items || []).map((it, i) => `${start + i + 1}. ${(it.w || []).map((w, k) => (k === it.a ? "<b>" : "") + word(w) + " " + esc(ipa(w)) + (k === it.a ? "</b>" : "")).join(", ")}`).join("<br>");
        return blk(`${g.label ? `<h3>${rh(g.label)}</h3>` : ""}${body}<div class="np-anskey"><b>Đáp án:</b> ${key}<div style="margin-top:.3em">${ipas}</div></div>`);
      }).join("");
    },
    /* Điền từ (type "fill"): [[đáp án|đáp án khác]] -> chỗ trống ______ ; đáp án ở cuối */
    fill(s) {
      const sets = s.sets || [{ items: s.items || [] }];
      let n = 0;
      return `<span class="np-ex-badge">Luyện tập</span>` + sets.map((g) => {
        const start = n;
        const body = (g.items || []).map((it) => { n++; const t = String(it.text || "").replace(/\[\[[^\]]*\]\]/g, "§§"); return `<div class="np-avoid"><p class="np-q"><b>${n}</b><span>${rh(t).replace(/§§/g, '<span class="np-gap"></span>').replace(/\n/g, "<br>")}</span></p></div>`; }).join("");
        const key = (g.items || []).map((it, i) => { const ans = [...String(it.text || "").matchAll(/\[\[([^\]]*)\]\]/g)].map((m) => m[1].split("|")[0]); return `<li value="${start + i + 1}">${esc(ans.join(" / "))}${it.explain ? ` — <span class="np-soft">${rh(it.explain)}</span>` : ""}</li>`; }).join("");
        return blk(`${g.label ? `<h3>${rh(g.label)}</h3>` : ""}${body}<div class="np-anskey"><b>Đáp án:</b><ol style="margin:.2em 0 0 1.2em;padding:0">${key}</ol></div>`);
      }).join("");
    },
    quiz(s) {
      if (s.sets) { let n = 0; return `<span class="np-ex-badge">Luyện tập</span>` + s.sets.map((g) => { const start = n; const items = g.items || []; return blk(`${g.label ? `<h3>${rh(g.label)}</h3>` : ""}${items.map((q) => { n++; return `<div class="np-avoid"><p class="np-q"><b>${n}</b>${rh(q.q)}</p><p class="np-opts">${(q.options || []).map((o, k) => `<span class="np-opt">${ABC[k]}. ${rh(o)}</span>`).join("")}</p></div>`; }).join("")}<div class="np-anskey"><b>Đáp án:</b> ${items.map((q, i) => `${start + i + 1}${ABC[q.answer] || ""}`).join(" · ")}${items.some((q) => q.explain) ? `<ol style="margin:.2em 0 0 1.2em;padding:0">${items.map((q, i) => `<li value="${start + i + 1}">${rh((q.options || [])[q.answer] || "")}${q.explain ? ` — <span class="np-soft">${rh(q.explain)}</span>` : ""}</li>`).join("")}</ol>` : ""}</div>`); }).join(""); }
      const items = s.items || [];
      return `<span class="np-ex-badge">Luyện tập</span>` + items.map((q, i) => blk(`<div class="np-avoid"><p class="np-q"><b>${i + 1}</b>${rh(q.q)}</p><p class="np-opts">${(q.options || []).map((o, k) => `<span class="np-opt">${ABC[k]}. ${rh(o)}</span>`).join("")}</p></div>`)).join("") +
        blk(`<div class="np-anskey"><b>Đáp án:</b> ${items.map((q, i) => `${i + 1}${ABC[q.answer] || ""}`).join(" · ")}${items.some((q) => q.explain) ? `<ol>${items.map((q) => `<li>${rh((q.options || [])[q.answer] || "")}${q.explain ? ` — <span class="np-soft">${rh(q.explain)}</span>` : ""}</li>`).join("")}</ol>` : ""}</div>`);
    },
    reflex(s) {
      return (s.questions || []).map((q, i) => blk(`<div class="np-box np-avoid"><p><b>${i + 1}. ${rh(q.q)}</b>${q.vi ? ` <span class="np-soft">(${rh(q.vi)})</span>` : ""}</p>${(q.frames || []).length ? `<p class="np-soft">Gợi ý: ${q.frames.map(rh).join(" · ")}</p>` : ""}${lines(2)}${q.sample ? `<p class="np-ans"><b>Mẫu:</b> ${rh(q.sample)}</p>` : ""}</div>`)).join("");
    },
    homework(s) {
      return blk(`<div class="np-box">${(s.tasks || []).map((t) => `<p class="np-check">${rh(typeof t === "string" ? t : t.text || t.title || "")}</p>`).join("")}</div>`);
    },
    stress(s) {
      return (s.intro ? blk(`<p>${rh(s.intro)}</p>`) : "") + blk(`<table><tr><th>Nhịp</th><th>Từ</th><th>Ghi chú</th></tr>${(s.groups || []).map((g) => `<tr><td><b>${esc(g.pattern)}</b><br><span class="np-soft">${rh(g.label)}</span></td><td>${(g.words || []).map(esc).join(" · ")}</td><td>${rh(g.tip || "")}</td></tr>`).join("")}</table>`);
    },
    phonics(s) {
      const groups = s.groups || [{ rows: s.rows || [] }];
      return (s.intro ? blk(`<p>${rh(s.intro)}</p>`) : "") + groups.map((g) => blk(`${g.label ? `<h3>${rh(g.label)}</h3>` : ""}<table><tr><th>Âm</th><th>Cách viết</th><th>Ghi chú</th></tr>${(g.rows || []).map((r) => `<tr><td class="np-ipa"><b>/${esc(r.ipa)}/</b></td><td>${(r.sp || []).map((x) => `<b>${esc(x[0])}</b>: ${rh(x[1])}`).join("<br>")}</td><td>${rh(r.tip || "")}</td></tr>`).join("")}</table>`)).join("");
    },
    vowels(s) {
      const tabs = s.tabs || [{ label: "Nguyên âm đơn", items: s.mono || [] }, { label: "Nguyên âm đôi", items: s.diph || [] }];
      let out = tabs.filter((t) => (t.items || []).length).map((t) => blk(`<h3>${rh(t.label)}</h3><table><tr><th>Âm</th><th>Từ ví dụ</th><th>Cách đọc</th><th>Thêm</th></tr>${t.items.map((x) => `<tr><td class="np-ipa"><b>/${esc(x.ipa)}/</b></td><td><b>${esc(x.job || x.word || "")}</b><br><span class="np-ipa">${esc(x.jobIpa || x.wordIpa || "")}</span></td><td>${rh(x.tip || "")}</td><td class="np-soft">${esc(x.more || "")}</td></tr>`).join("")}</table>`)).join("");
      if ((s.mistakes || []).length) out += blk(`<div class="np-box"><b>${rh(s.mistakesTitle || "Lỗi hay gặp")}</b><ul>${s.mistakes.map((m) => `<li>✗ ${rh(m.wrong)} → <span class="np-ans">${rh(m.fix)}</span></li>`).join("")}</ul></div>`);
      return out;
    },
    pairs(s) {
      return blk(`<table><tr><th>#</th><th>Từ A</th><th>Từ B</th></tr>${(s.pairs || []).map((p, i) => `<tr><td>${i + 1}</td><td><b>${esc(p.a)}</b> <span class="np-ipa">${esc(p.ai || "")}</span></td><td><b>${esc(p.b)}</b> <span class="np-ipa">${esc(p.bi || "")}</span></td></tr>`).join("")}</table>`);
    },
    /* ---- Tiếng Trung ---- */
    hanzi(s) {
      const groups = s.groups || [{ cards: s.cards || [] }];
      const LTN = { tuong: "Tượng hình", chi: "Chỉ sự", hoi: "Hội ý", thanh: "Hình thanh", chuyen: "Chuyển chú", gia: "Giả tá" };
      return groups.map((g) => blk(`${g.label ? `<h3>${rh(g.label)} <span class="np-soft">· ${(g.cards || []).length} từ</span></h3>` : ""}<div class="np-vgrid">${(g.cards || []).map((c) => blk(`<div class="np-v">${c.ira || c.img ? `<img src="${esc(c.ira ? IRA_BASE + c.ira : c.img)}" alt="">` : ""}<div style="min-width:0;flex:1"><div class="np-w"><span class="np-hz">${esc(c.zh)}</span> <span class="np-ipa">${esc(c.py || "")}</span></div><div class="np-mean">${c.hv ? `<b>${esc(c.hv)}</b> · ` : ""}${rh(c.vi || "")}</div>${(c.lt || []).map((r) => `<div class="np-ex"><span class="np-hz">${esc(r[0])}</span> ${String(r[1] || "").split("+").map((k) => LTN[k.trim()] || "").filter(Boolean).join(" + ")}: ${rh(r[2] || "")}</div>`).join("")}${(c.ex || []).slice(0, 1).map((x) => `<div class="np-ex"><span class="np-hz">${esc(x.zh)}</span> — ${rh(x.vi || "")}</div>`).join("")}</div></div>`)).join("")}</div>`)).join("");
    },
    zhgrammar(s) {
      return (s.points || []).map((p, i) => blk(`<div class="np-box np-avoid"><h3 style="margin-top:0">${i + 1}. <span class="np-hz">${esc(p.tag || "")}</span> ${rh(p.name || "")}</h3>${[].concat(p.formula || []).map((f) => `<p class="np-hz"><b>${rh(f)}</b></p>`).join("")}${li(p.uses)}${(p.examples || []).length ? `<ul>${p.examples.map((x) => `<li><span class="np-hz">${esc(x.zh)}</span> <span class="np-ipa">${esc(x.py || "")}</span> <span class="np-soft">— ${rh(x.vi || "")}</span></li>`).join("")}</ul>` : ""}${(p.wrong || []).map((w) => `<p>❌ <span class="np-hz">${esc(w.bad)}</span> → ✅ <span class="np-hz">${esc(w.good)}</span> <span class="np-soft">${rh(w.why || "")}</span></p>`).join("")}${p.note ? `<p class="np-soft">💡 ${rh(p.note)}</p>` : ""}</div>`)).join("");
    },
    zhdialogue(s) {
      const scenes = s.scenes || [{ title: s.sceneTitle, lines: s.lines }];
      return scenes.map((sc) => blk(`<div class="np-box">${sc.title ? `<h3 style="margin-top:0">${rh(sc.title)}</h3>` : ""}${sc.desc ? `<p class="np-soft">${rh(sc.desc)}</p>` : ""}${(sc.lines || []).map((l) => `<p class="np-line"><b class="np-sp">${esc(l.who)}:</b> <span class="np-hz">${esc(l.zh)}</span><br><span class="np-ipa">${esc(l.py || "")}</span> <span class="np-soft">— ${rh(l.vi || "")}</span></p>`).join("")}${sc.note ? `<p class="np-soft">💡 ${rh(sc.note)}</p>` : ""}</div>`)).join("");
    },
    zhbuild(s) {
      return blk(`<ol>${(s.items || []).map((it) => `<li>${rh(it.vi)}<br><span class="np-hz">${it.words.slice().sort(() => Math.random() - 0.5).map(esc).join(" / ")}</span><br><span class="np-line-ans">………………………………………………</span></li>`).join("")}</ol>`) + blk(`<p class="np-soft"><b>Đáp án:</b> ${(s.items || []).map((it, i) => `${i + 1}. <span class="np-hz">${esc(it.words.join(""))}</span>`).join(" · ")}</p>`);
    },
    zhsound(s) {
      return (s.groups || []).map((g) => blk(`${g.label ? `<p><b>${esc(g.label)}</b></p>` : ""}<p>${(g.items || []).map((it) => `<b>${esc(it.py)}</b> <span class="np-hz">${esc(it.zh || "")}</span>${it.vi ? ` (${esc(it.vi)})` : ""}`).join(" · ")}</p>`)).join("");
    },
    zhtone(s) {
      return blk(`<ol>${(s.items || []).map((it) => `<li>□ ${it.opts.map(esc).join(" &nbsp; □ ")}</li>`).join("")}</ol>`) + blk(`<p class="np-soft"><b>Đáp án:</b> ${(s.items || []).map((it, i) => `${i + 1}. ${esc(it.py)} <span class="np-hz">${esc(it.zh)}</span>`).join(" · ")}</p>`);
    },
    zhdict(s) {
      return blk(`<ol>${(s.items || []).map(() => `<li>……………………………………………………………</li>`).join("")}</ol>`) + blk(`<p class="np-soft"><b>Đáp án:</b> ${(s.items || []).map((it, i) => `${i + 1}. <span class="np-hz">${esc(it.zh)}</span>`).join(" · ")}</p>`);
    },
    zhspeak(s) {
      return blk(`<ol>${(s.items || []).map((it) => `<li>${rh(it.vi)}<br><span class="np-soft">→ <span class="np-hz">${esc(it.zh)}</span> <span class="np-ipa">${esc(it.py || "")}</span></span></li>`).join("")}</ol>`);
    },
    zhintro(s) {
      return blk(`<div class="np-box"><p class="np-hz">大家好！我来介绍一下儿。我姓……，叫……。我是……人。我是……。我家有……口人。我学习……。认识大家，我很高兴！</p></div>`);
    },
    cards(s) {
      return (s.intro ? blk(`<p>${rh(s.intro)}</p>`) : "") + (s.cards || []).map((c) => blk(`<div class="np-box np-avoid">${c.ira ? `<img class="np-cimg" src="${esc(IRA_BASE + c.ira)}" alt="">` : ""}${c.tag ? `<span class="np-tag">${rh(c.tag)}</span>` : ""}${c.sub ? `<span class="np-soft">${rh(c.sub)}</span>` : ""}${c.title ? `<p><b>${rh(c.title)}</b></p>` : ""}${c.body ? `<p>${rh(c.body)}</p>` : ""}${li(c.bullets)}${tip(c.foot)}</div>`)).join("");
    },
    criteria(s) {
      return (s.items || []).map((c, i) => blk(`<div class="np-box np-avoid"><p><b>${i + 1}. ${rh(c.name)}</b> <span class="np-soft">${rh(c.en || "")}</span></p>${c.short ? `<p>${rh(c.short)}</p>` : ""}${li(c.check)}${c.band5 ? `<p><span class="np-tag">Band 5</span>${rh(c.band5)}</p>` : ""}${c.band6 ? `<p><span class="np-tag">Band 6</span>${rh(c.band6)}</p>` : ""}</div>`)).join("") + (s.note ? blk(tip(s.note)) : "");
    },
    formula(s) {
      return blk(`<div class="np-box hl np-avoid"><span class="np-tag">Công thức</span><b>${rh(s.formula)}</b></div>`) +
        (s.img ? blk(`<img src="${esc(s.img)}" alt="" style="max-width:100%;max-height:8cm">`) : "") +
        ((s.steps || []).length ? blk(`<table>${s.steps.map((st) => `<tr><th style="width:22%">${rh(st.tag)}</th><td><b>${rh(st.label || "")}</b>${st.text ? `<br><span class="np-soft">${rh(st.text)}</span>` : ""}</td></tr>`).join("")}</table>`) : "") +
        (s.examples || []).map((e) => blk(`<div class="np-box np-avoid np-ans"><p><b>${rh(e.q)}</b></p>${(e.parts || []).map((p) => `<p><span class="np-tag">${rh(p.tag)}</span>${rh(p.text)}</p>`).join("")}</div>`)).join("") +
        (s.note ? blk(tip(s.note)) : "");
    },
    speak(s) {
      return (s.tabs || []).map((t) => blk(`<h3>${rh(t.label)}</h3>${t.intro ? `<p class="np-soft">${rh(t.intro)}</p>` : ""}${(t.items || []).map((it, i) => it.card ? `<div class="np-box"><p><b>${rh(it.card.topic)}</b></p><p class="np-soft">You should say:</p>${li(it.card.points)}${it.card.explain ? `<p>${rh(it.card.explain)}</p>` : ""}${lines(6)}${it.sample ? `<p class="np-ans"><b>Bài mẫu:</b> ${rh(it.sample)}</p>` : ""}</div>` : `<div class="np-box np-avoid"><p><b>${i + 1}. ${rh(it.q)}</b>${it.vi ? ` <span class="np-soft">(${rh(it.vi)})</span>` : ""}</p>${(it.hints || []).length ? `<p class="np-soft">Gợi ý: ${it.hints.map(rh).join(" · ")}</p>` : ""}${lines(2)}${it.sample ? `<p class="np-ans"><b>Mẫu:</b> ${rh(it.sample)}</p>` : ""}</div>`).join("")}${(t.checklist || []).length ? `<div class="np-box"><b>Tự kiểm tra:</b>${t.checklist.map((c) => `<p class="np-check">${rh(c)}</p>`).join("")}</div>` : ""}`)).join("");
    }
  };
  PRINTERS.sounds = PRINTERS.vowels;
  PRINTERS.figure = (s) => blk(`<div class="np-box">${(s.items || []).map((f) => `<figure style="margin:.4em 0"><img src="${esc(f.src)}" alt="" style="max-width:100%;max-height:9cm">${f.caption ? `<figcaption class="np-soft">${rh(f.caption)}</figcaption>` : ""}</figure>`).join("")}${tip(s.note)}</div>`);
  PRINTERS.compare = (s) => (s.intro ? blk(`<p>${rh(s.intro)}</p>`) : "") + (s.items || []).map((v) => blk(`<div class="np-box np-avoid"><b>${rh(v.label)}</b><p>${rh(v.text)}</p>${tip(v.comment, "Nhận xét")}</div>`)).join("") + (s.takeaway ? blk(tip(s.takeaway, "Ghi nhớ")) : "");
  PRINTERS.checklist = (s) => { let n = 0; return (s.groups || []).map((g) => blk(`<div class="np-box np-avoid"><b>${rh(g.label)}</b>${g.items.map((x) => `<p class="np-check">${++n}) ${rh(x)}</p>`).join("")}</div>`)).join(""); };
  // PRINTERS.fill: định nghĩa trong PRINTERS ở trên (hỗ trợ cả items lẫn sets)
  PRINTERS.aiwrite = (s) => PRINTERS.write({ tasks: (s.items || []).map((t) => ({ prompt: (t.title ? `**${t.title}** — ` : "") + t.prompt, img: t.img, min: t.task === "task1" ? 150 : 250, lines: t.task === "task1" ? 14 : 22 })) });
  PRINTERS.write = (s) => (s.tasks || []).map((t, i) => blk(`<div class="np-box"><span class="np-ex-badge">Bài viết ${i + 1}</span><p>${rh(t.prompt).replace(/\n/g, "<br>")}</p>${t.img ? `<img src="${esc(t.img)}" alt="" style="max-width:100%;max-height:8cm">` : ""}${tip(t.hint, "Gợi ý")}${lines(t.lines || Math.max(4, Math.round((t.min || 60) / 12)))}</div>`) + (t.model ? blk(`<div class="np-anskey"><b>Bài mẫu:</b><p>${rh(t.model).replace(/\n/g, "<br>")}</p></div>`, "np-ans") : "")).join("");

  /* Màu theo khoá (giống lộ trình) */
  const PRINT_THEMES = {
    giaotiep: ["#FF8A3D", "#FFF0E4", "#fff", "#C2511A", "cafe_talk_couple.webp"],
    speaking6: ["#6C70DC", "#EDEEFD", "#fff", "#4A4EB8", "ai_talk_woman.webp"],
    writing: ["#FBBF24", "#FEF4D6", "#24242A", "#92570A", "book_sakubun_kodomo_girl.webp"],
    chuyende: ["#10B981", "#DDF7EC", "#fff", "#04704F", "study_night_boy_0934.webp"],
    tiengtrung: ["#C8102E", "#FDECEC", "#fff", "#9B0D23", "zh_lantern.webp"]
  };
  function printThemeKey(L) {
    const id = (L && L.id) || "";
    if (/^wr-/.test(id)) return "writing";
    if (/^cd-/.test(id)) return "chuyende";
    if (/^sp6?-/.test(id)) return "speaking6";
    if (/^zh/.test(id)) return "tiengtrung";
    const m = String((L && L.__base) || location.pathname).match(/khoahoc\/([a-z0-9]+)\//);
    return m && PRINT_THEMES[m[1]] ? m[1] : (isZhLesson(L || {}) ? "tiengtrung" : "giaotiep");
  }
  function printThemeStyle(L) { const t = PRINT_THEMES[printThemeKey(L)]; return `--acc:${t[0]};--acc-soft:${t[1]};--acc-ink:${t[2]};--acc-text:${t[3]}`; }
  function buildPrintHtml(lesson, sections) {
    const th = PRINT_THEMES[printThemeKey(lesson)];
    const num = (String(lesson.session || "").match(/\d+/) || [""])[0];
    const stk = ((sections.find((x) => x.sticker) || {}).sticker) || th[4];
    const head = `<div class="np-blk np-head"><button class="np-x" contenteditable="false" title="Bỏ khối này khỏi bản in">✕</button>` +
      `<div class="np-bnum"><small>BUỔI</small><b>${esc(num ? num.padStart(2, "0") : "•")}</b></div>` +
      `<div style="min-width:0"><div class="np-brand">${esc(lesson.brand || "Night IELTS")} · ${esc(lesson.course || "")}</div><h1>${rh(lesson.title || "")}</h1><div class="np-meta">${esc(lesson.unit || "")}</div></div>` +
      `<img class="np-hstk" src="${esc(IRA_BASE + stk)}" alt="" onerror="this.remove()">` +
      `<div class="np-who"><span>Họ tên</span><span>Lớp</span><span>Ngày</span></div></div>`;
    const goals = (lesson.goals || []).length ? blk(`<div class="np-goals"><div class="np-gt">Mục tiêu buổi học · tích khi làm được</div>${lesson.goals.map((g) => `<p>${rh(g)}</p>`).join("")}</div>`) : "";
    const body = sections.map((s, i) => {
      let inner = "";
      try { inner = (PRINTERS[s.type] || printGeneric)(s); } catch (e) { inner = printGeneric(s); }
      return `<section class="np-sec np-blk" data-sec="${esc(s.id)}"><button class="np-x" contenteditable="false" title="Bỏ cả phần này">✕</button><h2><span class="np-num">${String(i + 1).padStart(2, "0")}</span><span>${rh(s.title || s.nav || "")}</span>${s.band8 ? '<span class="np-b8">BAND 8</span>' : ""}${s.sticker ? `<img class="np-stk" src="${esc(IRA_BASE + s.sticker)}" alt="" onerror="this.remove()">` : ""}</h2>${s.desc ? `<p class="np-desc">${rh(s.desc)}</p>` : ""}<div class="np-body"><div class="np-main">${inner}</div><div class="np-aside"><span>Ghi chú</span></div></div></section>`;
    }).join("");
    const end = blk(`<div class="np-end"><div class="np-gt">Ghi chú của tôi</div><div class="np-dots"></div><div class="np-rate">Hôm nay mình hiểu bài: <i></i><i></i><i></i><i></i><i></i><span style="margin-left:auto">Điều mình muốn hỏi giáo viên: ...........................................</span></div></div>`);
    return head + goals + body + end;
  }
  function buildCoverHtml(meta, lessons) {
    const L0 = lessons[0] || {}, th = PRINT_THEMES[printThemeKey(L0)];
    return `<div class="np-blk np-cover"><button class="np-x" contenteditable="false">✕</button><div class="np-cv-top"><div class="np-brand">Night IELTS · Tài liệu học tập</div><h1>${esc(meta.title || L0.course || "")}</h1><p>${lessons.length} buổi · học xong buổi nào tích buổi đó</p><img src="${esc(IRA_BASE + th[4])}" alt="" onerror="this.remove()"></div>` +
      `<div class="np-cv-who"><span>Họ tên</span><span>Lớp</span><span>Bắt đầu</span></div>` +
      `<h2 style="margin-top:.4em"><span class="np-num">✓</span><span>Mục lục</span></h2><div class="np-toc">${lessons.map((L, i) => `<p><b>${String(i + 1).padStart(2, "0")}</b><span>${rh(L.title || L.session || "")}</span><i></i></p>`).join("")}</div>` +
      `<div class="np-goals" style="margin-top:auto"><div class="np-gt">Cam kết của mình</div><p>Học đều mỗi tuần, làm đủ bài tập về nhà.</p><p>Viết ghi chú ở lề và cuối mỗi buổi.</p><p>Không hiểu chỗ nào thì hỏi giáo viên liền.</p></div></div>`;
  }

  const PRINT_PREF = "night-print-prefs-v2";
  // Ảnh trong bài dùng đường dẫn tương đối (img/b16/…) → khi in cả khoá từ trang khác phải đổi sang đường dẫn đầy đủ
  function fixPrintImgs(html, base) {
    if (!base) return html;
    const t = document.createElement("template"); t.innerHTML = html;
    t.content.querySelectorAll("img[src]").forEach((im) => { const s = im.getAttribute("src"); if (s && !/^(https?:|data:|blob:|\/)/.test(s)) { try { im.setAttribute("src", new URL(s, base).href); } catch (e) {} } });
    return t.innerHTML;
  }
  // input = 1 bài (nút In trong bài) hoặc mảng nhiều bài (in cả khoá — trang khoahoc/in.html)
  let NV_ADMIN = false, NV_CTX = null, NV_PRINT_OK = false;
  const nvLessonN = () => parseInt(((location.pathname.match(/buoi-(\d+)/) || [])[1]) || "0", 10);
  function nvPlan() { return (window.NightProgress && window.NightProgress.loadPlan ? window.NightProgress.loadPlan() : Promise.resolve(window.NightPlan || null)); }
  function nvGuideState() { const c = NV_CTX || {}; return { bought: !!c.bought, until: c.bought || 0, full: c.access === "full" }; }
  function nvOpenGuide(lesson) {
    const key = courseKeyOf(lesson), NP = window.NightProgress;
    nvPlan().then((P) => { if (P && P.openCourseGuide) P.openCourseGuide(key, (NP && NP.COURSE_NAMES && NP.COURSE_NAMES[key]) || lesson.course, nvGuideState()); });
  }
  /* Học sinh tải PDF: đã mở khoá (mua lẻ / Astra / học sinh được thêm) + đã học buổi trước */
  function nvTryPrint(lesson) {
    if (NV_ADMIN) return openPrintStudio(lesson);
    const c = NV_CTX || {}, key = courseKeyOf(lesson), n = nvLessonN();
    if (c.access !== "full") { nvOpenGuide(lesson); return; }
    const go = () => { NV_PRINT_OK = true; document.documentElement.classList.add("nv-print"); openPrintStudio(lesson); };
    if (n <= 1 || !window.NightProgress || !window.NightProgress.seenLesson) return go();
    window.NightProgress.seenLesson(c, key, n - 1).then((seen) => {
      if (seen) go(); else alert(`Học buổi ${n - 1} trước rồi mới tải được PDF buổi ${n} nhé 📚`);
    });
  }
  function nvNeedsPdfFile() {
    const ua = navigator.userAgent || "";
    if (/iPhone|iPod|Android.+Mobile/i.test(ua)) return true;
    return !!(window.navigator.standalone && /iPhone|iPod/i.test(ua));
  }
  function nvLoadScript(src) {
    return new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = src; sc.onload = ok; sc.onerror = () => no(new Error("load")); document.head.appendChild(sc); });
  }
  async function nvMakePdf(sheet, landscape, lesson, btn) {
    const label = btn.innerHTML; btn.disabled = true; btn.textContent = "Đang tạo PDF…";
    try {
      if (!window.html2pdf) await nvLoadScript("https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js");
      const imgs = [...sheet.querySelectorAll("img")].filter((im) => !im.complete);
      await Promise.race([Promise.all(imgs.map((im) => new Promise((r) => { im.onload = im.onerror = r; }))), new Promise((r) => setTimeout(r, 6000))]);
      const name = String((lesson && (lesson.title || lesson.id)) || "Night IELTS").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 80) + ".pdf";
      const blob = await window.html2pdf().set({
        margin: 0, filename: name,
        image: { type: "jpeg", quality: 0.92 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", windowWidth: sheet.scrollWidth, scrollX: 0, scrollY: 0 },
        jsPDF: { unit: "mm", format: "a4", orientation: landscape ? "landscape" : "portrait" },
        pagebreak: { mode: ["css", "legacy"], avoid: ["img", "tr", "h2", "h3", ".np-avoid"] }
      }).from(sheet).outputPdf("blob");
      // iPhone chỉ cho mở bảng Chia sẻ ngay lúc người dùng chạm -> hiện ô "PDF đã xong" để chạm thêm 1 lần
      const file = new File([blob], name, { type: "application/pdf" }), url = URL.createObjectURL(blob);
      const old = document.getElementById("np-pdf-ready"); if (old) old.remove();
      const box = document.createElement("div"); box.id = "np-pdf-ready";
      box.style.cssText = "position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:10001;background:#111827;color:#fff;border-radius:20px;padding:12px 14px;display:flex;align-items:center;gap:10px;box-shadow:0 18px 40px -12px rgba(0,0,0,.6);font:700 14px 'Plus Jakarta Sans',system-ui,sans-serif;max-width:calc(100vw - 24px)";
      const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      box.innerHTML = '<span>PDF đã xong</span>' +
        (canShare ? '<button type="button" data-k="share" style="border:0;border-radius:999px;padding:9px 14px;background:#4338ca;color:#fff;font:inherit;cursor:pointer">Lưu / Chia sẻ</button>' : '') +
        '<a data-k="open" href="' + url + '" target="_blank" download="' + name.replace(/"/g, "") + '" style="border-radius:999px;padding:9px 14px;background:#fff;color:#111827;text-decoration:none">Mở PDF</a>' +
        '<button type="button" data-k="x" aria-label="Đóng" style="border:0;background:transparent;color:#9CA3AF;font:inherit;font-size:18px;cursor:pointer;padding:0 4px">×</button>';
      box.addEventListener("click", (e) => {
        const k = e.target.closest("[data-k]"); if (!k) return;
        if (k.dataset.k === "x") { box.remove(); return; }
        if (k.dataset.k === "share") { navigator.share({ files: [file], title: name }).catch(() => {}); }
      });
      document.body.appendChild(box);
      setTimeout(() => URL.revokeObjectURL(url), 10 * 60000);
    } catch (e) {
      console.warn("PDF:", e);
      alert("Chưa tạo được file PDF, bạn kiểm tra mạng rồi bấm lại nhé.");
    } finally { btn.disabled = false; btn.innerHTML = label; }
  }
  function openPrintStudio(input, meta = {}) {
    if (!NV_ADMIN && !NV_PRINT_OK) { alert("Chỉ giáo viên mới in / lưu PDF được bài học này."); return; }
    if (document.getElementById("np-root")) return;
    if (!document.getElementById("np-style")) { const st = document.createElement("style"); st.id = "np-style"; st.textContent = PRINT_CSS; document.head.appendChild(st); }
    const multi = Array.isArray(input);
    const lessons = multi ? input : [input];
    const lesson = lessons[0] || {};
    const sections = multi ? [] : (lesson.sections || []).filter((s) => s && s.type);
    const lesOn = lessons.map(() => true);
    let pref = {};
    try { pref = JSON.parse(localStorage.getItem(PRINT_PREF) || "{}"); } catch (e) {}
    const opt = Object.assign({ two: false, fs: 10.5, mean: true, img: true, ans: false, lines: true, notes: true }, pref.opt || {});
    const skipDefault = new Set(["pairs", "homework"]);
    const on = {}; sections.forEach((s) => { on[s.id] = !skipDefault.has(s.type); });
    const savePref = () => { try { localStorage.setItem(PRINT_PREF, JSON.stringify({ opt })); } catch (e) {} };

    const root = document.createElement("div");
    root.id = "np-root";
    root.innerHTML = `
      <div class="np-bar">
        <b>🖨 Bản in / PDF</b>
        <div class="np-grp"><span class="np-lbl">Mỗi mặt giấy</span><span class="np-seg" data-k="two"><button data-v="0">1 trang (A4 dọc)</button><button data-v="1">2 trang (A4 ngang)</button></span></div>
        <div class="np-grp"><span class="np-lbl">Cỡ chữ</span><span class="np-seg" data-k="fs"><button data-v="9.5">Nhỏ</button><button data-v="10.5">Vừa</button><button data-v="12">To</button></span></div>
        <div class="np-grp">
          <label class="np-chk"><input type="checkbox" data-o="mean"> Hiện nghĩa từ</label>
          <label class="np-chk"><input type="checkbox" data-o="img"> Ảnh minh họa</label>
          <label class="np-chk"><input type="checkbox" data-o="ans"> Đáp án & câu mẫu</label>
          <label class="np-chk"><input type="checkbox" data-o="lines"> Dòng kẻ để viết</label>
          <label class="np-chk"><input type="checkbox" data-o="notes"> Lề ghi chú</label>
        </div>
        <div class="np-grp" style="margin-left:auto">
          <button class="np-btn ghost" data-act="reset" title="Bỏ mọi chỉnh sửa tay, tạo lại từ bài học">↺ Làm lại</button>
          <button class="np-btn ghost" data-act="close">Đóng</button>
          <button class="np-btn main" data-act="print">🖨 In / Lưu PDF</button>
        </div>
      </div>
      ${multi ? `<div class="np-secs"><span class="np-lbl" style="font-weight:800;color:#64748b">BUỔI CẦN IN (${lessons.length}):</span><button class="np-btn ghost" data-act="all" style="padding:3px 10px">Chọn hết</button><button class="np-btn ghost" data-act="none" style="padding:3px 10px">Bỏ hết</button>${lessons.map((L, i) => `<label class="np-chk"><input type="checkbox" data-l="${i}"> ${esc(L.session || "Buổi " + (i + 1))}</label>`).join("")}</div>` : ""}
      <div class="np-secs"${multi ? ' style="display:none"' : ""}><span class="np-lbl" style="font-weight:800;color:#64748b">PHẦN CẦN IN:</span>${sections.map((s) => `<label class="np-chk"><input type="checkbox" data-s="${esc(s.id)}"> ${esc(s.nav || s.title)}</label>`).join("")}</div>
      <div class="np-tip">✏️ Bấm vào chữ trên trang để sửa trực tiếp · rê chuột vào một khối rồi bấm <b style="color:#e11d48">✕</b> để bỏ khối đó · Muốn có file PDF: bấm "In / Lưu PDF" rồi ở mục <b>Máy in</b> chọn <b>Lưu dưới dạng PDF</b>.</div>
      <div class="np-scroll"><div class="np-sheet editing" contenteditable="true" spellcheck="false"></div><style class="np-page"></style><style class="np-hide"></style></div>`;
    document.body.appendChild(root);
    document.body.classList.add("np-open");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const sheet = root.querySelector(".np-sheet");
    const pageStyle = root.querySelector(".np-page");
    const hideStyle = root.querySelector(".np-hide");
    const fill = () => {
      sheet.setAttribute("style", printThemeStyle(lesson));
      if (!multi) { sheet.innerHTML = `<div class="np-lesson">${buildPrintHtml(lesson, sections)}</div>`; return; }
      const skip = new Set(["pairs", "homework"]);
      sheet.innerHTML = fixPrintImgs(buildCoverHtml(meta, lessons), lesson.__base) +
        lessons.map((L, i) => `<div class="np-lesson" data-les="${i}" style="${printThemeStyle(L)};break-before:page;page-break-before:always;">${fixPrintImgs(buildPrintHtml(L, (L.sections || []).filter((x) => x && x.type && !skip.has(x.type))), L.__base)}</div>`).join("");
    };
    const apply = () => {
      sheet.classList.toggle("two", !!opt.two);
      sheet.style.setProperty("--np-fs", opt.fs + "pt");
      sheet.classList.toggle("hide-mean", !opt.mean);
      sheet.classList.toggle("hide-img", !opt.img);
      sheet.classList.toggle("hide-ans", !opt.ans);
      sheet.classList.toggle("show-lines", !!opt.lines);
      sheet.classList.toggle("show-notes", !!opt.notes);
      pageStyle.textContent = `@page { size: A4 ${opt.two ? "landscape" : "portrait"}; margin: ${opt.two ? "9mm" : "12mm"}; }`;
      hideStyle.textContent = sections.filter((s) => !on[s.id]).map((s) => `.np-sheet [data-sec="${CSS.escape(s.id)}"]{display:none!important}`).concat(lessons.map((L, i) => lesOn[i] ? "" : `.np-sheet [data-les="${i}"]{display:none!important}`)).join("\n");
      root.querySelectorAll(".np-seg").forEach((seg) => seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", String(seg.dataset.k === "two" ? (opt.two ? 1 : 0) : opt[seg.dataset.k]) === b.dataset.v)));
      root.querySelectorAll("[data-o]").forEach((c) => { c.checked = !!opt[c.dataset.o]; });
      root.querySelectorAll("[data-s]").forEach((c) => { c.checked = !!on[c.dataset.s]; });
      root.querySelectorAll("[data-l]").forEach((c) => { c.checked = !!lesOn[+c.dataset.l]; });
    };
    const close = () => {
      if (meta.back) { location.href = meta.back; return; }
      root.remove();
      document.body.classList.remove("np-open");
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
    const onKey = (e) => { if (e.key === "Escape" && !sheet.contains(document.activeElement)) close(); };
    document.addEventListener("keydown", onKey);
    root.addEventListener("click", (e) => {
      const x = e.target.closest(".np-x");
      if (x) { e.preventDefault(); const b = x.parentElement; if (b) b.remove(); return; }
      const sb = e.target.closest(".np-seg button");
      if (sb) { const k = sb.parentElement.dataset.k; opt[k] = k === "two" ? sb.dataset.v === "1" : parseFloat(sb.dataset.v); apply(); savePref(); return; }
      const act = e.target.closest("[data-act]");
      if (!act) return;
      if (act.dataset.act === "close") close();
      else if (act.dataset.act === "all" || act.dataset.act === "none") { lesOn.fill(act.dataset.act === "all"); apply(); }
      else if (act.dataset.act === "reset") { if (confirm("Bỏ mọi chỉnh sửa tay và tạo lại bản in từ bài học?")) { fill(); apply(); } }
      else if (act.dataset.act === "print") {
        sheet.classList.remove("editing");
        const imgs = [...sheet.querySelectorAll("img")].filter((im) => !im.complete);
        /* 03/12: điện thoại (iPhone / Android) và web cài ra màn hình chính trên iPhone: lệnh In của trình duyệt không chạy
           -> tạo thẳng file PDF trong máy rồi mở bảng Chia sẻ (Lưu vào Tệp / AirDrop / In) hoặc tải về. Máy tính, iPad giữ như cũ. */
        if (nvNeedsPdfFile()) { nvMakePdf(sheet, opt.two, lesson, act).finally(() => sheet.classList.add("editing")); return; }
        if (!imgs.length) { window.print(); sheet.classList.add("editing"); return; }   // ảnh đã tải xong: in ngay lúc bấm (Safari cần)
        Promise.race([Promise.all(imgs.map((im) => new Promise((r) => { im.onload = im.onerror = r; }))), new Promise((r) => setTimeout(r, 4000))])
          .then(() => { window.print(); sheet.classList.add("editing"); });
      }
    });
    root.addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset.o) { opt[t.dataset.o] = t.checked; apply(); savePref(); }
      else if (t.dataset.s) { on[t.dataset.s] = t.checked; apply(); }
      else if (t.dataset.l) { lesOn[+t.dataset.l] = t.checked; apply(); }
    });
    fill();
    apply();
  }

  // Mã khóa = tên thư mục chứa trang (khoahoc/giaotiep/buoi-01.html → "giaotiep"); có thể ghi đè bằng lesson.courseKey
  /* Nút "Luyện gõ từ vựng buổi này" → trang Nghe – Gõ (luyengo.html) tự lấy từ vựng + mẫu câu của buổi */
  function typingLink(lesson, sections) {
    const m = (location.pathname || "").match(/buoi-(\d+)\.html$/i), key = courseKeyOf(lesson);
    if (!m || !key) return "";
    const has = JSON.stringify(sections || []).match(/"(word|zh)":/);
    return has ? `../../luyengo.html?course=${encodeURIComponent(key)}&n=${parseInt(m[1], 10)}` : "";
  }
  function courseKeyOf(lesson) {
    if (lesson && lesson.courseKey) return lesson.courseKey;
    const parts = (location.pathname || "").split("/").filter(Boolean);
    const dir = parts.length >= 2 ? parts[parts.length - 2] : "";
    if (dir && dir !== "khoahoc") return dir;
    return lesson && /^sp6-/.test(lesson.id || "") ? "speaking6" : "giaotiep";
  }
  function LessonLink({ link, className = "", children, plain }) {
    const [ok, setOk] = useState(false);
    useEffect(() => {
      if (!link) return;
      let alive = true;
      if (location.protocol === "file:") {
        setOk(true);
        return;
      }
      fetch(link.href, { method: "HEAD", cache: "no-store" }).then((r) => {
        if (alive) setOk(r.ok);
      }).catch(() => {
      });
      return () => {
        alive = false;
      };
    }, [link && link.href]);
    if (!link || !ok) return /* @__PURE__ */ React.createElement("span", { className: "min-w-[6rem]" });
    return /* @__PURE__ */ React.createElement("a", { href: link.href, className: plain ? className : `rounded-full px-4 py-2 text-sm font-semibold ${className}` }, children);
  }
  /* ===================== CÔNG CỤ GIẢNG DẠY (nút 🎓 góc trái dưới) =====================
     ✏️ Bút vẽ đè (phím D, Z = hoàn tác) · 📽 Trình chiếu (P, ←/→) · 🙈 Che đáp án (C, N = mở câu kế tiếp) · ⏱ Đồng hồ (T)
     · Bôi đen chữ → in đậm / gạch chân / tô màu / chữ đỏ (dùng CSS Highlight API, không sửa nội dung trang).
     KHÔNG lưu gì: đóng hoặc tải lại trang là sạch, hôm sau dạy lớp khác. */
  const TeachCtx = React.createContext({ cover: false, gen: 0, all: false });
  function Cover({ children, className = "" }) {
    const { cover, gen, all } = React.useContext(TeachCtx);
    const [open, setOpen] = useState(false);
    useEffect(() => { setOpen(false); }, [gen]);
    if (!cover || open || all) return children;
    return h("div", { role: "button", tabIndex: 0, "data-night-cover": "1", title: "Bấm để mở",
      onClick: (e) => { e.stopPropagation(); setOpen(true); }, onKeyDown: (e) => { if (e.key === "Enter") setOpen(true); },
      className: `group relative min-w-0 flex-1 cursor-pointer rounded-xl ${className}` },
      h("div", { "aria-hidden": "true", className: "pointer-events-none select-none opacity-30 blur-[6px]" }, children),
      h("span", { className: "absolute inset-0 flex items-center justify-center" },
        h("span", { className: "rounded-full bg-slate-800/85 px-3 py-1 text-[11px] font-bold text-white shadow group-hover:bg-primary" }, "👆 Bấm để mở")));
  }
  function revealNextCover() {
    const els = [...document.querySelectorAll("[data-night-cover]")];
    if (!els.length) return;
    const el = els.find((x) => x.getBoundingClientRect().bottom > 70) || els[0];
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.click();
  }

  // Định dạng tạm khi bôi đen
  const HL_OK = typeof CSS !== "undefined" && !!CSS.highlights && typeof Highlight !== "undefined";
  const MARKS = [
    { k: "night-b", label: "B", title: "In đậm", cls: "font-black" },
    { k: "night-u", label: "U", title: "Gạch chân", cls: "underline decoration-rose-400 decoration-2 underline-offset-2" },
    { k: "night-hy", title: "Tô vàng", dot: "#fde047" },
    { k: "night-hg", title: "Tô xanh", dot: "#86efac" },
    { k: "night-hp", title: "Tô hồng", dot: "#f9a8d4" },
    { k: "night-red", label: "A", title: "Chữ đỏ", cls: "font-black text-rose-400" }
  ];
  const MARK_CSS = `
  ::highlight(night-b) { color: #0b1020; text-shadow: .4px 0 0 currentColor, -.4px 0 0 currentColor, 0 0 .6px currentColor; }
  ::highlight(night-u) { text-decoration-line: underline; text-decoration-color: #e11d48; text-decoration-thickness: 3px; }
  ::highlight(night-hy) { background-color: rgba(253, 224, 71, .7); }
  ::highlight(night-hg) { background-color: rgba(134, 239, 172, .75); }
  ::highlight(night-hp) { background-color: rgba(249, 168, 212, .75); }
  ::highlight(night-red) { color: #dc2626; }
  html.night-present { font-size: 18px; }
  @media (min-width: 1280px) { html.night-present { font-size: 20px; } }
  html.night-present body { padding-bottom: 5rem; }
`;
  function markRange(k, range) {
    if (!HL_OK || !range) return;
    let hl = CSS.highlights.get(k);
    if (!hl) { hl = new Highlight(); CSS.highlights.set(k, hl); }
    hl.add(range.cloneRange());
  }
  const rangesTouch = (a, b) => a.compareBoundaryPoints(Range.END_TO_START, b) < 0 && a.compareBoundaryPoints(Range.START_TO_END, b) > 0;
  function unmarkRange(range) {
    if (!HL_OK || !range) return;
    MARKS.forEach((m) => { const hl = CSS.highlights.get(m.k); if (!hl) return; [...hl].forEach((r) => { try { if (rangesTouch(r, range)) hl.delete(r); } catch (e) {} }); });
  }
  function clearMarks() { if (HL_OK) MARKS.forEach((m) => CSS.highlights.delete(m.k)); }

  // Đồng hồ
  function beep() {
    try {
      const C = window.AudioContext || window.webkitAudioContext; const ctx = new C();
      [0, 0.4, 0.8].forEach((t) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
        const t0 = ctx.currentTime + t;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
        o.start(t0); o.stop(t0 + 0.32);
      });
    } catch (e) {}
  }
  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  function TeachTimer({ onClose }) {
    const [total, setTotal] = useState(20 * 60);
    const [left, setLeft] = useState(20 * 60);
    const [run, setRun] = useState(false);
    const [big, setBig] = useState(false);
    const endAt = useRef(0);
    const leftRef = useRef(left); leftRef.current = left;
    useEffect(() => {
      if (!run) return;
      endAt.current = Date.now() + leftRef.current * 1000;
      const id = setInterval(() => {
        const l = Math.max(0, Math.round((endAt.current - Date.now()) / 1000));
        setLeft(l);
        if (l === 0) { setRun(false); beep(); }
      }, 250);
      return () => clearInterval(id);
    }, [run]);
    const preset = (m) => { setRun(false); setTotal(m * 60); setLeft(m * 60); };
    const adjust = (d) => {
      if (run) { endAt.current = Math.max(Date.now(), endAt.current + d * 60000); }
      setLeft((l) => Math.max(0, l + d * 60)); setTotal((t) => Math.max(60, t + d * 60));
    };
    const tone = left === 0 ? "text-rose-600 animate-pulse" : left <= 60 ? "text-rose-600" : left <= total * 0.2 ? "text-amber-600" : "text-slate-900";
    const bar = left <= 60 ? "bg-rose-500" : left <= total * 0.2 ? "bg-amber-500" : "bg-primary";
    const pct = total ? (left / total) * 100 : 0;
    if (big) return h("div", { className: "fixed inset-0 z-[70] flex flex-col items-center justify-center gap-6 bg-white/95 backdrop-blur", onClick: () => setBig(false) },
      h("p", { className: `font-extrabold tabular-nums leading-none ${tone}`, style: { fontSize: "min(28vw, 40vh)" } }, mmss(left)),
      h("div", { className: "h-3 w-3/4 max-w-3xl overflow-hidden rounded-full bg-slate-200" }, h("div", { className: `h-full ${bar} transition-all`, style: { width: pct + "%" } })),
      h("div", { className: "flex gap-3", onClick: (e) => e.stopPropagation() },
        h("button", { onClick: () => setRun(!run), className: "rounded-full bg-primary px-8 py-3 text-lg font-bold text-white" }, run ? "Tạm dừng" : left === 0 ? "Hết giờ" : "Bắt đầu"),
        h("button", { onClick: () => setBig(false), className: "rounded-full bg-slate-100 px-6 py-3 text-lg font-bold text-slate-600" }, "Thu nhỏ")));
    return h("div", { className: "fixed right-3 top-14 z-[56] w-60 rounded-3xl border border-slate-200 bg-white/95 p-4 shadow-floating backdrop-blur" },
      h("div", { className: "flex items-center justify-between" },
        h("span", { className: "text-[11px] font-bold uppercase tracking-wider text-slate-400" }, "⏱ Đồng hồ"),
        h("button", { onClick: onClose, className: "rounded-full px-2 text-slate-400 hover:bg-slate-100", "aria-label": "Đóng đồng hồ" }, "✕")),
      h("button", { onClick: () => setBig(true), title: "Phóng to", className: `mt-1 block w-full text-center text-5xl font-extrabold tabular-nums ${tone}` }, mmss(left)),
      h("div", { className: "mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" }, h("div", { className: `h-full ${bar} transition-all`, style: { width: pct + "%" } })),
      h("div", { className: "mt-3 grid grid-cols-6 gap-1" }, [1, 2, 5, 10, 20, 40].map((m) => h("button", { key: m, onClick: () => preset(m), className: `rounded-lg py-1 text-xs font-bold ${total === m * 60 ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-primary-light"}` }, m, "'"))),
      h("div", { className: "mt-2 flex items-center gap-1" },
        h("button", { onClick: () => adjust(-1), className: "rounded-lg bg-slate-100 px-2 py-1.5 text-xs font-bold text-slate-600" }, "−1'"),
        h("button", { onClick: () => setRun(!run), disabled: left === 0 && !run, className: "flex-1 rounded-lg bg-primary py-1.5 text-sm font-bold text-white disabled:opacity-50" }, run ? "Tạm dừng" : "Bắt đầu"),
        h("button", { onClick: () => adjust(1), className: "rounded-lg bg-slate-100 px-2 py-1.5 text-xs font-bold text-slate-600" }, "+1'"),
        h("button", { onClick: () => { setRun(false); setLeft(total); }, title: "Đặt lại", className: "rounded-lg bg-slate-100 px-2 py-1.5 text-xs font-bold text-slate-600" }, "↺")));
  }

  // Bút vẽ đè: nét lưu theo toạ độ trang nên cuộn trang thì nét đi theo nội dung.
  // Lớp vẽ KHÔNG bị nvInstallPinchFix giữ cỡ màn hình (data-nv-nopin) → zoom bằng 2 ngón thì nét vẽ phóng to theo nội dung.
  const PEN = { red: "#e11d48", blue: "#2563eb", green: "#16a34a", black: "#0f172a" };
  /* Trang có nhiều khung cuộn riêng (vd. đề Reading: bài đọc | câu hỏi): đặt window.NV_PEN_PANES = ".panel-content".
     Khi đó chỉ vẽ được trong các khung đó, nét gắn vào nội dung khung → cuộn khung nào thì nét khung đó đi theo,
     ra ngoài mép khung thì nét bị cắt. window.NV_PEN_PART() (nếu có) = phần đang mở (Passage 1/2/3…) để mỗi phần giữ nét riêng. */
  const penPanes = () => { const sel = window.NV_PEN_PANES; return sel ? Array.from(document.querySelectorAll(sel)) : null; };
  const paneKey = (p, all) => (p.id || "pane" + all.indexOf(p)) + "|" + (window.NV_PEN_PART ? window.NV_PEN_PART() : "");
  const paneAt = (x, y) => { const all = penPanes(); if (!all) return null; const p = all.find((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }); return p ? { el: p, key: paneKey(p, all) } : null; };
  function DrawLayer({ on, tool, color, pageKey, cmd, finger }) {
    const cv = useRef(null), store = useRef({}), cur = useRef(null), raf = useRef(0);
    const list = () => (store.current[pageKey] = store.current[pageKey] || []);
    const redraw = () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        const c = cv.current; if (!c) return;
        const dpr = window.devicePixelRatio || 1, w = window.innerWidth, hh = window.innerHeight;
        if (c.width !== Math.round(w * dpr) || c.height !== Math.round(hh * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(hh * dpr); }
        const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, hh);
        const all = penPanes(), vis = {};
        if (all) all.forEach((p) => { const r = p.getBoundingClientRect(); if (r.width > 0 && r.height > 0) vis[paneKey(p, all)] = { x: r.left - p.scrollLeft, y: r.top - p.scrollTop, r }; });
        (cur.current && cur.current.pts ? [...list(), cur.current] : list()).forEach((s) => {
          let sx = window.scrollX, sy = window.scrollY, clip = null;
          if (s.pk) { const v = vis[s.pk]; if (!all || !v) return; sx = -v.x; sy = -v.y; clip = v.r; }
          else if (all) return;
          g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = s.color; g.globalAlpha = s.a;
          if (clip) { g.beginPath(); g.rect(clip.left, clip.top, clip.width, clip.height); g.clip(); }
          if (s.hl) g.globalCompositeOperation = "multiply";
          const P = s.pts, n = P.length, X = (q) => q[0] - sx, Y = (q) => q[1] - sy;
          if (n < 3 || !s.pr) {
            // nét đều: đường cong mượt qua trung điểm
            g.lineWidth = s.w; g.beginPath(); g.moveTo(X(P[0]), Y(P[0]));
            if (n === 1) g.lineTo(X(P[0]) + 0.1, Y(P[0]));
            for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(X(P[i]), Y(P[i]), (X(P[i]) + X(P[i + 1])) / 2, (Y(P[i]) + Y(P[i + 1])) / 2);
            if (n > 1) g.lineTo(X(P[n - 1]), Y(P[n - 1]));
            g.stroke();
          } else {
            // bút Apple Pencil: độ dày theo lực nhấn, từng đoạn cong nối trung điểm
            let mx = X(P[0]), my = Y(P[0]);
            for (let i = 1; i < n; i++) {
              const nx = i < n - 1 ? (X(P[i]) + X(P[i + 1])) / 2 : X(P[i]), ny = i < n - 1 ? (Y(P[i]) + Y(P[i + 1])) / 2 : Y(P[i]);
              g.lineWidth = s.w * (0.55 + 0.9 * (s.pr[i] != null ? s.pr[i] : 0.5));
              g.beginPath(); g.moveTo(mx, my); g.quadraticCurveTo(X(P[i]), Y(P[i]), nx, ny); g.stroke();
              mx = nx; my = ny;
            }
          }
          g.restore();
        });
      });
    };
    useEffect(() => {
      /* capture: bắt cả cuộn của từng khung (bài đọc / câu hỏi), không chỉ cuộn trang */
      const later = () => setTimeout(redraw, 60);
      window.addEventListener("scroll", redraw, { passive: true, capture: true }); window.addEventListener("resize", redraw); window.addEventListener("click", later, true);
      const ro = window.ResizeObserver && window.NV_PEN_PANES ? new ResizeObserver(redraw) : null;
      if (ro) (penPanes() || []).forEach((p) => ro.observe(p));
      redraw();
      return () => { window.removeEventListener("scroll", redraw, { capture: true }); window.removeEventListener("resize", redraw); window.removeEventListener("click", later, true); if (ro) ro.disconnect(); };
    }, [pageKey]);
    useEffect(() => {
      if (!cmd) return;
      if (cmd.t === "undo") list().pop();
      if (cmd.t === "clear") store.current[pageKey] = [];
      if (cmd.t === "clearAll") store.current = {};
      redraw();
    }, [cmd]);
    /* toạ độ lưu: theo trang, hoặc theo nội dung của khung cuộn (chế độ nhiều khung) */
    const ptIn = (e, pane) => { if (!pane) return [e.clientX + window.scrollX, e.clientY + window.scrollY]; const r = pane.el.getBoundingClientRect(); return [e.clientX - r.left + pane.el.scrollLeft, e.clientY - r.top + pane.el.scrollTop]; };
    const pt = (e) => ptIn(e, cur.current && cur.current.pane);
    const erase = (p, pk) => { store.current[pageKey] = list().filter((s) => (s.pk || null) !== (pk || null) || !s.pts.some((q) => Math.abs(q[0] - p[0]) < 16 && Math.abs(q[1] - p[1]) < 16)); redraw(); };
    const canDraw = (x, y) => !window.NV_PEN_PANES || !!paneAt(x, y);
    /* ---- Nét vẽ dùng chung cho chuột / bút / ngón tay ---- */
    const startStroke = (e) => {
      const pane = window.NV_PEN_PANES ? paneAt(e.clientX, e.clientY) : null;
      if (window.NV_PEN_PANES && !pane) { cur.current = null; return; } /* ngoài vùng trắng: không vẽ */
      const p = ptIn(e, pane);
      if (tool === "erase") { cur.current = { erasing: true, pane, pk: pane && pane.key }; erase(p, pane && pane.key); return; }
      const hl = tool === "hl", isPen = e.pointerType === "pen";
      cur.current = { pane, pk: pane ? pane.key : undefined, pts: [p], pr: isPen && !hl ? [e.pressure || 0.5] : null, color: hl ? "#facc15" : PEN[color] || PEN.red, w: hl ? 22 : isPen ? 2.8 : 3.5, a: hl ? 0.4 : 1, hl };
      redraw();
    };
    const extendStroke = (e) => {
      if (!cur.current) return;
      const ne = e.nativeEvent || e;
      const evs = (ne.getCoalescedEvents && ne.getCoalescedEvents()) || [];
      (evs.length ? evs : [e]).forEach((ev) => {
        const p = pt(ev);
        if (cur.current.erasing) { erase(p, cur.current.pk); return; }
        const P = cur.current.pts, last = P[P.length - 1];
        if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 0.8) return; // bỏ rung tay
        const k = 0.55; // làm mượt nhẹ (ổn định nét)
        P.push([last[0] + (p[0] - last[0]) * k, last[1] + (p[1] - last[1]) * k]);
        if (cur.current.pr) { const pv = cur.current.pr[cur.current.pr.length - 1]; cur.current.pr.push(pv + ((ev.pressure || 0.5) - pv) * 0.4); }
      });
      redraw();
    };
    const endStroke = (e) => {
      if (cur.current && !cur.current.erasing && cur.current.pts) {
        if (e && e.clientX != null && cur.current.pts.length > 1) { cur.current.pts.push(pt(e)); if (cur.current.pr) cur.current.pr.push(cur.current.pr[cur.current.pr.length - 1] * 0.7); }
        const s = cur.current; delete s.pane; if (!s.pk) delete s.pk; list().push(s);
      }
      cur.current = null; redraw();
    };

    /* ===== Chế độ "chỉ Apple Pencil" (máy cảm ứng: iPad…) — giống GoodNotes =====
       Lớp vẽ KHÔNG chặn chạm: ngón tay cuộn, zoom 2 ngón, bấm nút như bình thường.
       Chỉ bút (và chuột) mới vẽ. Chống tì tay: trong lúc bút đang chạm / vừa nhấc bút,
       mọi chạm của lòng bàn tay (chạm to, hoặc nằm phía dưới chỗ vừa viết) bị bỏ qua — không bấm nhầm nút. */
    const touchDev = typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
    const pencilMode = on && touchDev && !finger;
    const toolRef = useRef(); toolRef.current = { startStroke, extendStroke, endStroke };
    useEffect(() => {
      if (!pencilMode) return;
      const st = { id: null, lastUp: -1e9, last: null, palms: new Set(), palmTouches: new Set(), palmPts: [], swallow: 0 };
      const isUI = (el) => {
        for (let n = el; n && n.nodeType === 1 && n !== document.body && n !== document.documentElement; n = n.parentElement) {
          if (n === cv.current) return false;
          const ps = getComputedStyle(n).position;
          if (ps === "fixed" || ps === "sticky") return true;
        }
        return false;
      };
      const palmish = (x, y, w, hh) => {
        if (st.id != null) return true; // bút đang chạm màn hình → mọi chạm khác là tay tì
        if (w > 40 || hh > 40) return true; // vùng chạm to = lòng bàn tay
        const dt = performance.now() - st.lastUp;
        if (dt < 400) return true; // vừa nhấc bút
        if (dt < 1000 && st.last && y > st.last[1] - 80 && Math.abs(x - st.last[0]) < 360) return true; // tay đặt ngay dưới chỗ vừa viết
        return false;
      };
      const stop = (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
      const drawsWith = (e) => e.pointerType === "pen" || e.pointerType === "mouse";
      const pdown = (e) => {
        if (drawsWith(e)) {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          if (isUI(e.target)) return; // bút chạm thanh công cụ / nút nổi → bấm như thường
          if (!canDraw(e.clientX, e.clientY)) return; // ngoài khung trắng (đề Reading/Listening) → bấm như thường
          if (st.id != null) return;
          stop(e); st.id = e.pointerId; st.swallow = performance.now() + 900;
          try { if (!pen.current && e.pointerType === "pen") { pen.current = true; localStorage.setItem("nv-pencil", "1"); } } catch (err) {}
          toolRef.current.startStroke(e);
          return;
        }
        if (e.pointerType === "touch" && palmish(e.clientX, e.clientY, e.width || 0, e.height || 0)) {
          st.palms.add(e.pointerId); st.palmPts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (st.palmPts.length > 12) st.palmPts.shift();
          stop(e);
        }
      };
      const pmove = (e) => {
        if (e.pointerId === st.id) { stop(e); toolRef.current.extendStroke(e); return; }
        if (st.palms.has(e.pointerId)) stop(e);
      };
      const pup = (e) => {
        if (e.pointerId === st.id) {
          stop(e); st.id = null; st.lastUp = performance.now(); st.last = [e.clientX, e.clientY];
          toolRef.current.endStroke(e.type === "pointercancel" ? null : e);
          return;
        }
        if (st.palms.has(e.pointerId)) { st.palms.delete(e.pointerId); stop(e); }
      };
      const nearPalm = (x, y) => { const now = performance.now(); return st.palmPts.some((q) => now - q.t < 300 && Math.abs(q.x - x) < 4 && Math.abs(q.y - y) < 4); };
      const tstart = (e) => {
        let block = false;
        for (const t of e.changedTouches) {
          if (t.touchType === "stylus") { if (!isUI(t.target) && canDraw(t.clientX, t.clientY)) block = true; continue; }
          if (nearPalm(t.clientX, t.clientY) || palmish(t.clientX, t.clientY, (t.radiusX || 0) * 2, (t.radiusY || 0) * 2)) { st.palmTouches.add(t.identifier); block = true; }
        }
        if (block && e.cancelable) e.preventDefault(); // chặn cuộn, bôi đen chữ, kính lúp và cú bấm nhầm
      };
      const tmove = (e) => {
        for (const t of e.changedTouches) if ((t.touchType === "stylus" && st.id != null) || st.palmTouches.has(t.identifier)) { if (e.cancelable) e.preventDefault(); return; }
      };
      const tend = (e) => { for (const t of e.changedTouches) st.palmTouches.delete(t.identifier); };
      const click = (e) => {
        if (st.swallow && performance.now() < st.swallow && !isUI(e.target)) { st.swallow = 0; e.stopPropagation(); e.preventDefault(); }
      };
      const sel = (e) => { if (st.id != null) e.preventDefault(); };
      const opt = { capture: true, passive: false };
      const L = [["pointerdown", pdown], ["pointermove", pmove], ["pointerup", pup], ["pointercancel", pup], ["touchstart", tstart], ["touchmove", tmove], ["touchend", tend], ["touchcancel", tend], ["click", click], ["selectstart", sel]];
      L.forEach(([n, f]) => window.addEventListener(n, f, opt));
      return () => { L.forEach(([n, f]) => window.removeEventListener(n, f, opt)); if (st.id != null) toolRef.current.endStroke(null); };
    }, [pencilMode]);

    /* ===== Chế độ cũ (máy tính có chuột, hoặc bật "vẽ bằng ngón tay"): lớp vẽ nhận mọi chạm ===== */
    const pen = useRef((() => { try { return localStorage.getItem("nv-pencil") === "1"; } catch (e) { return false; } })());
    const act = useRef(null), fing = useRef(null);
    const palm = (e) => e.pointerType === "touch" && (e.width > 34 || e.height > 34);
    const down = (e) => {
      if (!on || pencilMode) return; e.preventDefault();
      if (e.pointerType === "touch" && palm(e)) { fing.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
      if (act.current != null) return; // đang vẽ bằng 1 điểm chạm khác
      act.current = e.pointerId;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      startStroke(e);
    };
    const move = (e) => {
      if (!on || pencilMode) return;
      const f = fing.current;
      if (f && f.id === e.pointerId) { const pn = paneAt(e.clientX, e.clientY); (pn ? pn.el : window).scrollBy(f.x - e.clientX, f.y - e.clientY); f.x = e.clientX; f.y = e.clientY; return; }
      if (!cur.current || e.pointerId !== act.current) return;
      extendStroke(e);
    };
    const up = (e) => {
      if (pencilMode) return;
      if (fing.current && (!e || e.pointerId === fing.current.id)) { fing.current = null; return; }
      if (e && act.current != null && e.pointerId !== act.current) return;
      act.current = null;
      endStroke(e);
    };
    const grab = on && !pencilMode;
    /* lăn chuột khi đang bật bút: cuộn đúng khung dưới con trỏ */
    const wheel = (e) => { const pn = paneAt(e.clientX, e.clientY); if (pn) pn.el.scrollBy(e.deltaX, e.deltaY); else window.scrollBy(e.deltaX, e.deltaY); };
    return h("canvas", { ref: cv, "data-nv-nopin": "1", onWheel: wheel, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up,
      style: { position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: 45, pointerEvents: grab ? "auto" : "none", touchAction: grab ? "none" : "auto", WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none", cursor: grab ? (tool === "erase" ? "cell" : "crosshair") : "default" } });
  }

  // Thanh công cụ giảng dạy
  /* ===================== 🦆 ĐUA VỊT — chọn ngẫu nhiên học sinh trả lời (phím R) =====================
     Danh sách lớp lưu trên máy giáo viên (localStorage, dùng chung mọi bài). Có thể bỏ qua bạn đã được gọi. */
  const RACE_KEY = "night-race-v1";
  let raceUsedMem = [];
  function raceLoad() { const d = lsGet(RACE_KEY, null); return d && d.lists ? d : { cur: "Lớp của tôi", lists: { "Lớp của tôi": "" }, skip: true }; }
  function raceRand() { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; } catch (e) { return Math.random(); } }
  let raceAudio = null;
  function raceBeep(freq, dur, type = "square", vol = 0.06, at = 0) {
    try {
      raceAudio = raceAudio || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = raceAudio.currentTime + at, o = raceAudio.createOscillator(), g = raceAudio.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(raceAudio.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  const raceFanfare = () => [523, 659, 784, 1047].forEach((f, i) => raceBeep(f, i === 3 ? 0.6 : 0.16, "triangle", 0.09, i * 0.14));
  const RACE_COLORS = ["#FF9E5E", "#6C70DC", "#F59E0B", "#10B981", "#EC4899", "#06B6D4", "#8B5CF6", "#EF4444"];
  let raceCssDone = false;
  function raceCss() {
    if (raceCssDone) return; raceCssDone = true;
    const st = document.createElement("style");
    st.textContent = "@keyframes nrBob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-4px) rotate(4deg)}}" +
      "@keyframes nrWave{from{background-position:0 0}to{background-position:-120px 0}}" +
      "@keyframes nrPop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}" +
      "@keyframes nrFall{from{transform:translateY(-10vh) rotate(0)}to{transform:translateY(110vh) rotate(540deg)}}" +
      "@keyframes nrCount{0%{transform:scale(2.2);opacity:0}30%{transform:scale(1);opacity:1}100%{transform:scale(.8);opacity:0}}" +
      ".nr-duck{animation:nrBob .45s ease-in-out infinite}.nr-water{background-image:repeating-linear-gradient(90deg,rgba(255,255,255,.0) 0 40px,rgba(255,255,255,.22) 40px 60px,rgba(255,255,255,0) 60px 120px);animation:nrWave 1.2s linear infinite}" +
      ".nr-pop{animation:nrPop .55s cubic-bezier(.2,1.4,.4,1) both}.nr-conf{position:fixed;top:0;animation:nrFall linear forwards;pointer-events:none;z-index:95}.nr-count{animation:nrCount .9s ease-out both}";
    document.head.appendChild(st);
  }
  // Mỗi con vịt: 8 chặng, tốc độ mỗi chặng ngẫu nhiên → có vượt nhau; con thắng về đích sớm nhất
  function raceProfile(T) {
    const K = 8, w = Array.from({ length: K }, () => 0.35 + raceRand() * 1.3), sum = w.reduce((a, b) => a + b, 0);
    let acc = 0; const cum = [0].concat(w.map((x) => (acc += x / sum)));
    return (t) => { if (!(t > 0)) return 0; if (t >= T) return 1; const x = (t / T) * K, k = Math.floor(x); return cum[k] + (cum[k + 1] - cum[k]) * (x - k); };
  }
  /* ---------- Nhạc nền gây cấn (tự tạo bằng Web Audio, không cần file) ---------- */
  const raceMusic = (() => {
    let timer = 0, step = 0, next = 0, level = 0, master = null, on = false, nbuf = null;
    const ctx = () => { raceAudio = raceAudio || new (window.AudioContext || window.webkitAudioContext)(); if (raceAudio.state === "suspended") raceAudio.resume(); return raceAudio; };
    const tone = (f, t, d, type, v, f2) => {
      const a = ctx(), o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.03);
    };
    const noise = (t, d, v, hp) => {
      const a = ctx();
      if (!nbuf) { nbuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate); const ch = nbuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = nbuf; f.type = "highpass"; f.frequency.value = hp;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + d + 0.02);
    };
    // Am – F – G – E, mỗi hợp âm 1 nhịp (4 phách)
    const ROOTS = [55, 43.65, 49, 41.2], THIRD = [1.189, 1.26, 1.26, 1.26];
    const sched = () => {
      const a = ctx();
      const bpm = [118, 132, 150, 165][level] || 132, s16 = 60 / bpm / 4;
      while (next < a.currentTime + 0.12) {
        const t = next, i = step % 16, bar = Math.floor(step / 16) % 4, r = ROOTS[bar];
        if (i % 4 === 0) tone(110, t, 0.22, "sine", 0.55, 38); // trống bass
        if (level >= 1 && (i === 4 || i === 12)) noise(t, 0.14, 0.22, 1500); // trống lẫy
        noise(t, i % 2 ? 0.03 : 0.05, i % 4 === 2 ? 0.09 : 0.045, 7000); // hi-hat
        if (i % 2 === 0) tone(i % 4 === 0 ? r : r * 2, t, s16 * 1.7, "sawtooth", 0.09); // bass chạy
        if (level >= 1) { const arp = [1, THIRD[bar], 1.5, 2][i % 4]; tone(r * 8 * arp, t, s16 * 0.9, "square", 0.022); }
        if (level >= 2 && i % 4 === 0) tone(r * 16, t, s16 * 3.5, "triangle", 0.035);
        if (level >= 3) noise(t, s16 * 0.9, 0.06 + (i / 16) * 0.12, 2500); // trống dồn
        next += s16; step++;
      }
    };
    return {
      play(lv) {
        try {
          const a = ctx(); level = lv;
          if (!master) { master = a.createGain(); master.connect(a.destination); }
          master.gain.cancelScheduledValues(a.currentTime); master.gain.setTargetAtTime(0.32, a.currentTime, 0.05);
          if (!on) { on = true; step = 0; next = a.currentTime + 0.05; timer = setInterval(sched, 40); }
        } catch (e) {}
      },
      stop() {
        try { if (master && raceAudio) master.gain.setTargetAtTime(0.0001, raceAudio.currentTime, 0.12); } catch (e) {}
        clearInterval(timer); on = false;
      }
    };
  })();

  /* ---------- Vòng 2: BI RƠI (Plinko có vật lý thật — bi va chốt nảy ngẫu nhiên, ai chạm đáy trước đi tiếp) ---------- */
  function PlinkoStage({ names, keep, onDone }) {
    const cv = useRef(null), wrap = useRef(null);
    const [order, setOrder] = useState([]);
    useEffect(() => {
      const c = cv.current, box = wrap.current; if (!c || !box) return;
      const W = box.clientWidth, H = box.clientHeight, dpr = window.devicePixelRatio || 1;
      c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px";
      const g = c.getContext("2d"); g.scale(dpr, dpr);
      const R = Math.max(9, Math.min(15, W / 44)), rows = 15, top = 60, floor = H - 46, gapY = (floor - top - 40) / rows;
      const cols = Math.max(7, Math.floor(W / (R * 5.2)));
      const pegs = [];
      for (let r = 0; r < rows; r++) { const off = r % 2 ? 0.5 : 0; for (let k = 0; k <= cols; k++) { const x = ((k + off) / cols) * W; if (x > 8 && x < W - 8) pegs.push({ x, y: top + 30 + r * gapY, hit: 0 }); } }
      const slots = names.map((_, i) => i).sort(() => raceRand() - 0.5);
      const balls = names.map((n, i) => ({ name: n, i, x: W * (0.15 + 0.7 * (slots[i] + 0.5) / names.length) + (raceRand() - 0.5) * R, y: -R * 2 - raceRand() * R * 6, vx: (raceRand() - 0.5) * 1.2, vy: 0, done: false, col: RACE_COLORS[i % RACE_COLORS.length], t: 0 }));
      const fin = []; let raf = 0, last = performance.now(), ended = false, t0 = last;
      const short = (s) => { s = String(s).trim(); const p = s.split(/\s+/); return (p.length > 1 ? p[p.length - 1] : s).slice(0, 7); };
      const step = (now) => {
        const dt = Math.min(2, (now - last) / 16.7); last = now;
        balls.forEach((b) => {
          if (b.done) return;
          b.vy += 0.045 * dt; b.vx *= 0.99; if (b.vy > 1.65) b.vy = 1.65; if (Math.abs(b.vx) > 3.5) b.vx = Math.sign(b.vx) * 3.5; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * 0.6; } if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * 0.6; }
          pegs.forEach((p) => {
            const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), m = R + 4;
            if (d < m && d > 0) {
              const nx = dx / d, ny = dy / d; b.x = p.x + nx * m; b.y = p.y + ny * m;
              const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.45 * vn * nx; b.vy -= 1.45 * vn * ny; }
              b.vx += (raceRand() - 0.5) * 1.4; p.hit = 8;
              if (now - (p.snd || 0) > 90) { p.snd = now; raceBeep(500 + raceRand() * 500, 0.04, "sine", 0.02); }
            }
          });
          // bi chạm nhau
          balls.forEach((o) => { if (o === b || o.done) return; const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy); if (d < R * 2 && d > 0) { const k = (R * 2 - d) / 2, nx = dx / d, ny = dy / d; b.x += nx * k; b.y += ny * k; o.x -= nx * k; o.y -= ny * k; } });
          if (now - t0 > 40000 && Math.abs(b.vy) < 0.3) b.vy += 2; // chống kẹt
          if (b.y > floor - R && !b.done) { b.done = true; b.y = floor - R; fin.push(b.name); raceBeep(fin.length <= keep ? 880 : 300, 0.15, "triangle", 0.06); setOrder(fin.slice()); }
        });
        // vẽ
        g.clearRect(0, 0, W, H);
        const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, "#1e1b4b"); grd.addColorStop(1, "#312e81"); g.fillStyle = grd; g.fillRect(0, 0, W, H);
        pegs.forEach((p) => { g.beginPath(); g.arc(p.x, p.y, p.hit ? 6 : 4, 0, 7); g.fillStyle = p.hit ? "#fde047" : "rgba(255,255,255,.75)"; g.fill(); if (p.hit) p.hit--; });
        g.fillStyle = "#22c55e"; g.fillRect(0, floor, W, H - floor);
        g.fillStyle = "#fff"; g.font = "800 15px system-ui"; g.textAlign = "center"; g.fillText("🏁 VẠCH ĐÍCH — " + keep + " bạn chạm đáy đầu tiên đi tiếp", W / 2, floor + 28);
        balls.forEach((b) => {
          if (b.y < -R) return;
          g.beginPath(); g.arc(b.x, b.y, R, 0, 7); g.fillStyle = b.col; g.fill(); g.lineWidth = 2.5; g.strokeStyle = "#fff"; g.stroke();
          g.fillStyle = "#fff"; g.font = "800 " + Math.round(R * 0.62) + "px system-ui"; g.fillText(short(b.name), b.x, b.y + R * 0.22);
        });
        if (!ended && fin.length >= Math.min(keep, names.length)) { ended = true; setTimeout(() => onDone(fin.slice(0, keep)), 1800); }
        if (balls.some((b) => !b.done) && now - t0 < 70000) raf = requestAnimationFrame(step);
        else if (!ended) { ended = true; const rest = balls.filter((b) => !b.done).sort((a, b) => b.y - a.y).map((b) => b.name); onDone(fin.concat(rest).slice(0, keep)); }
      };
      raf = requestAnimationFrame(step);
      return () => cancelAnimationFrame(raf);
    }, []);
    const E = h;
    return E("div", { className: "flex h-full w-full gap-3" },
      E("div", { ref: wrap, className: "relative min-h-0 flex-1 overflow-hidden rounded-[24px]" }, E("canvas", { ref: cv, className: "block" })),
      E("div", { className: "hidden w-48 flex-none flex-col gap-1.5 rounded-[24px] bg-white/10 p-3 text-white sm:flex" },
        E("p", { className: "text-xs font-extrabold uppercase tracking-widest text-white/60" }, "Về đích"),
        order.map((n, i) => E("div", { key: n, className: `nr-pop flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-sm font-bold ${i < keep ? "bg-emerald-400 text-ink" : "bg-white/10 text-white/60"}` }, E("span", { className: "w-5" }, i + 1), n, i < keep ? " ✓" : ""))));
  }

  /* ---------- Vòng 3: VÒNG QUAY chung kết ---------- */
  function WheelStage({ names: given, onDone }) {
    const [names] = useState(() => given.slice().sort(() => raceRand() - 0.5));
    const [deg, setDeg] = useState(0), [spinning, setSpinning] = useState(false);
    const n = names.length, seg = 360 / n;
    const grad = names.map((_, i) => `${RACE_COLORS[i % RACE_COLORS.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(",");
    const spin = () => {
      if (spinning) return; setSpinning(true);
      const wi = Math.floor(raceRand() * n);
      // kim ở đỉnh (0°): ô wi nằm ở [wi*seg, (wi+1)*seg] → quay sao cho giữa ô về 0°
      const target = 360 * 10 + (360 - (wi * seg + seg / 2)) + (raceRand() - 0.5) * seg * 0.6;
      setDeg(target);
      let k = 0; const tick = () => { if (k++ < 44) { raceBeep(700, 0.03, "square", 0.03); setTimeout(tick, 40 + k * k * 0.55); } }; tick();
      setTimeout(() => onDone(names[wi]), 10000);
    };
    useEffect(() => { const t = setTimeout(spin, 900); return () => clearTimeout(t); }, []);
    const size = Math.min(window.innerWidth - 60, window.innerHeight - 250, 520);
    const E = h;
    return E("div", { className: "flex h-full flex-col items-center justify-center" },
      E("div", { className: "relative", style: { width: size, height: size } },
        E("div", { className: "absolute left-1/2 top-[-6px] z-10 -translate-x-1/2", style: { width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: "30px solid #fde047", filter: "drop-shadow(0 3px 3px rgba(0,0,0,.4))" } }),
        E("div", { className: "h-full w-full rounded-full border-[10px] border-white shadow-2xl", style: { background: `conic-gradient(${grad})`, transform: `rotate(${deg}deg)`, transition: spinning ? "transform 9.5s cubic-bezier(.1,.6,.06,1)" : "none" } },
          names.map((nm, i) => E("div", { key: i, className: "absolute left-1/2 top-1/2 origin-left whitespace-nowrap pl-[18%] font-black text-white", style: { transform: `rotate(${i * seg + seg / 2 - 90}deg)`, fontSize: Math.max(13, Math.min(26, size / 16)), textShadow: "0 2px 4px rgba(0,0,0,.35)" } }, nm))),
        E("div", { className: "absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-3xl shadow-lg" }, "⭐")),
      E("p", { className: "mt-4 text-lg font-extrabold text-white" }, spinning ? "Đang quay…" : "Chuẩn bị quay!"));
  }

  function DuckRace({ onClose }) {
    const [cfg, setCfg] = useState(raceLoad);
    const [used, setUsedRaw] = useState(() => raceUsedMem);
    const setUsed = (v) => setUsedRaw((u) => { const n = typeof v === "function" ? v(u) : v; raceUsedMem = n; return n; });
    const [phase, setPhase] = useState("setup"); // setup | count | run | inter | plinko | wheel | done
    const [count, setCount] = useState(3);
    const [pos, setPos] = useState([]);
    const [winner, setWinner] = useState(null);
    const [newName, setNewName] = useState("");
    const [stageNames, setStageNames] = useState([]); // người vào vòng kế tiếp
    const [inter, setInter] = useState(null); // { title, sub, names, next }
    const [qualified, setQualified] = useState([]); // vịt đã đi tiếp (vòng 1)
    const raf = useRef(0), timers = useRef([]);
    raceCss();
    const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
    const save = (c) => { setCfg(c); lsSet(RACE_KEY, c); };
    const tour = cfg.mode !== "duck";
    const all = String(cfg.lists[cfg.cur] || "").split(/\n|,/).map((x) => x.trim()).filter(Boolean);
    const pool = cfg.skip ? all.filter((n) => !used.includes(n)) : all;
    const racers = useRef([]);
    useEffect(() => {
      if (cfg.mute || ["setup", "done"].includes(phase)) return raceMusic.stop();
      raceMusic.play({ count: 0, run: 1, inter: 0, plinko: 2, wheel: 3 }[phase] ?? 1);
    }, [phase, cfg.mute]);
    useEffect(() => () => raceMusic.stop(), []);
    useEffect(() => () => { cancelAnimationFrame(raf.current); timers.current.forEach(clearTimeout); }, []);
    useEffect(() => { const k = (e) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
    const finish = (name) => { setWinner(name); setUsed((u) => u.concat(name)); raceFanfare(); later(() => setPhase("done"), 700); };
    // chuyển vòng: màn giới thiệu người đi tiếp rồi vào vòng mới
    const goStage = (names, next) => {
      if (next === "wheel" && names.length === 1) return finish(names[0]);
      setStageNames(names);
      setInter(next === "plinko"
        ? { title: "VÒNG 2 · BI RƠI", sub: names.length + " bạn đi tiếp! Bi của ai chạm đáy trước sẽ vào chung kết", names }
        : { title: "CHUNG KẾT · VÒNG QUAY", sub: names.length + " bạn vào chung kết — vòng quay quyết định!", names });
      setPhase("inter"); raceFanfare();
      later(() => setPhase(next), 4000);
    };
    const start = () => {
      timers.current.forEach(clearTimeout); timers.current = []; cancelAnimationFrame(raf.current);
      let list = pool.length ? pool : all;
      if (cfg.skip && !pool.length) setUsed([]);
      if (list.length < 2) return;
      setWinner(null); setQualified([]);
      // Giải đấu: ít người thì bỏ bớt vòng
      if (tour && list.length <= 3) return goStage(list.slice().sort(() => raceRand() - 0.5), "wheel");
      if (tour && list.length <= 5) return goStage(list.slice().sort(() => raceRand() - 0.5), "plinko");
      const keepDuck = tour ? Math.min(8, Math.max(4, Math.ceil(list.length / 2))) : 1;
      const base = (tour ? 9000 : 5200) + raceRand() * 1500;
      racers.current = list.map((n) => ({ name: n, T: base * (1 + raceRand() * 0.38) }));
      racers.current.forEach((r) => { r.prog = raceProfile(r.T); });
      const order = racers.current.slice().sort((a, b) => a.T - b.T).map((r) => r.name);
      setPos(list.map(() => 0)); setPhase("count"); setCount(3);
      [3, 2, 1].forEach((c, i) => later(() => { setCount(c); raceBeep(c === 1 ? 660 : 440, 0.18); }, i * 800));
      later(() => {
        setPhase("run"); raceBeep(880, 0.35);
        const t0 = performance.now(); let doneN = 0, ended = false;
        const tick = (now) => {
          const t = Math.max(0, now - t0);
          const p = racers.current.map((r) => r.prog(t));
          setPos(p);
          const fin = order.filter((nm) => p[racers.current.findIndex((r) => r.name === nm)] >= 1);
          if (fin.length > doneN) { doneN = fin.length; if (tour) { setQualified(fin.slice(0, keepDuck)); if (doneN <= keepDuck) raceBeep(990, 0.12, "triangle", 0.07); } }
          if (!ended && fin.length >= keepDuck) {
            ended = true;
            if (!tour) finish(order[0]);
            else later(() => goStage(order.slice(0, keepDuck).sort(() => raceRand() - 0.5), keepDuck > 3 ? "plinko" : "wheel"), 900);
          }
          if (p.some((x) => x < 1) && t < 20000) raf.current = requestAnimationFrame(tick);
        };
        raf.current = requestAnimationFrame(tick);
      }, 2400);
    };
    const n = racers.current.length;
    const startPct = window.innerWidth < 640 ? 44 : 24;
    const laneH = Math.max(26, Math.min(64, Math.floor((window.innerHeight - 260) / Math.max(n, 1))));
    const E = h;
    const conf = phase === "done" ? Array.from({ length: 36 }, (_, i) => E("span", { key: i, className: "nr-conf text-2xl", style: { left: (i * 97) % 100 + "vw", animationDuration: 2.2 + (i % 7) * 0.35 + "s", animationDelay: (i % 9) * 0.08 + "s" } }, ["🎉", "⭐", "✨", "🦆", "💛", "🎊"][i % 6])) : null;
    const title = { plinko: "Vòng 2 · Bi rơi", wheel: "Chung kết · Vòng quay", done: tour ? "Kết quả giải đấu" : "", inter: inter && inter.title }[phase] || (tour ? "Vòng 1 · Đua vịt" : "Đua vịt — ai trả lời?");
    const modeBtn = (m, label, sub) => E("button", { onClick: () => save({ ...cfg, mode: m }), className: `flex-1 rounded-2xl px-3 py-2.5 text-left transition ${(cfg.mode === "duck" ? "duck" : "tour") === m ? "bg-ink text-white" : "bg-panel text-slate-600"}` },
      E("span", { className: "block text-sm font-extrabold" }, label), E("span", { className: "block text-[11px] opacity-70" }, sub));
    return E("div", { className: "fixed inset-0 z-[90] flex flex-col bg-ink/90 p-3 backdrop-blur sm:p-6", onMouseDown: (e) => { if (e.target === e.currentTarget && phase === "setup") onClose(); } },
      conf,
      E("div", { className: "mx-auto flex w-full max-w-5xl items-center gap-3 pb-3 text-white" },
        E("span", { className: "text-3xl" }, phase === "plinko" ? "🔮" : phase === "wheel" ? "🎡" : "🦆"),
        E("div", { className: "min-w-0 flex-1" }, E("p", { className: "text-xl font-extrabold sm:text-2xl" }, title),
          E("p", { className: "text-xs text-white/50" }, cfg.cur, " · ", all.length, " bạn", cfg.skip && used.length ? ` · đã gọi ${used.length}` : "", tour && phase !== "setup" ? " · Giải đấu 3 vòng" : "")),
        tour && phase !== "setup" && E("div", { className: "hidden items-center gap-1 sm:flex" }, ["🦆", "🔮", "🎡"].map((ic, i) => E("span", { key: i, className: `flex h-9 w-9 items-center justify-center rounded-full text-lg ${(["run", "count"].includes(phase) && i === 0) || (phase === "plinko" && i === 1) || (phase === "wheel" && i === 2) ? "bg-amber-300" : "bg-white/10"}` }, ic))),
        E("button", { onClick: () => save({ ...cfg, mute: !cfg.mute }), title: cfg.mute ? "Bật nhạc" : "Tắt nhạc", className: "flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-lg hover:bg-white/20" }, cfg.mute ? "🔇" : "🎵"),
        E("button", { onClick: onClose, "aria-label": "Đóng", className: "flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-xl hover:bg-white/20" }, "×")),
      phase === "setup"
        ? E("div", { className: "mx-auto grid w-full max-w-5xl flex-1 gap-4 overflow-y-auto md:grid-cols-[1fr_1.2fr]" },
            E("div", { className: "rounded-[28px] bg-white p-5" },
              E("p", { className: "text-xs font-extrabold uppercase tracking-widest text-slate-400" }, "Lớp"),
              E("div", { className: "mt-2 flex flex-wrap gap-1.5" }, Object.keys(cfg.lists).map((k) => E("button", { key: k, onClick: () => { save({ ...cfg, cur: k }); setUsed([]); }, className: `rounded-full px-3 py-1.5 text-sm font-bold ${k === cfg.cur ? "bg-ink text-white" : "bg-panel text-slate-600"}` }, k))),
              E("div", { className: "mt-2 flex gap-1.5" },
                E("input", { value: newName, onChange: (e) => setNewName(e.target.value), placeholder: "Tên lớp mới…", className: "min-w-0 flex-1 rounded-full bg-panel px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/40",
                  onKeyDown: (e) => { if (e.key === "Enter" && newName.trim()) { save({ ...cfg, cur: newName.trim(), lists: { ...cfg.lists, [newName.trim()]: cfg.lists[newName.trim()] || "" } }); setNewName(""); setUsed([]); } } }),
                E("button", { onClick: () => { if (!newName.trim()) return; save({ ...cfg, cur: newName.trim(), lists: { ...cfg.lists, [newName.trim()]: cfg.lists[newName.trim()] || "" } }); setNewName(""); setUsed([]); }, className: "rounded-full bg-primary-light px-3 text-sm font-bold text-primary" }, "+ Thêm"),
                Object.keys(cfg.lists).length > 1 && E("button", { title: "Xoá lớp này", onClick: () => { if (!confirm("Xoá lớp “" + cfg.cur + "”?")) return; const l = { ...cfg.lists }; delete l[cfg.cur]; save({ ...cfg, lists: l, cur: Object.keys(l)[0] }); setUsed([]); }, className: "rounded-full bg-panel px-3 text-sm font-bold text-rose-500" }, "🗑")),
              E("p", { className: "mt-4 text-xs font-extrabold uppercase tracking-widest text-slate-400" }, "Tên học sinh (mỗi dòng 1 tên)"),
              E("textarea", { value: cfg.lists[cfg.cur] || "", onChange: (e) => save({ ...cfg, lists: { ...cfg.lists, [cfg.cur]: e.target.value } }), rows: 9, placeholder: "An\nBình\nChi\nDũng…",
                className: "mt-2 w-full resize-y rounded-2xl bg-panel p-3 text-base font-semibold leading-relaxed text-ink outline-none focus:ring-2 focus:ring-primary/40" }),
              E("label", { className: "mt-3 flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-600" },
                E("input", { type: "checkbox", checked: !!cfg.skip, onChange: () => save({ ...cfg, skip: !cfg.skip }), className: "h-4 w-4 accent-primary" }), "Không gọi lại bạn đã trả lời (trong buổi này)")),
            E("div", { className: "flex flex-col gap-4" },
              E("div", { className: "flex gap-2 rounded-[22px] bg-white p-2" },
                modeBtn("tour", "🏆 Giải đấu 3 vòng", "Vịt → Bi rơi → Vòng quay"),
                modeBtn("duck", "🦆 Đua vịt nhanh", "1 vòng, ~8 giây")),
              E("div", { className: "relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-[28px] bg-primary p-6 text-center text-white" },
                E("span", { "aria-hidden": "true", className: "pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" }),
                E("div", { className: "flex items-end gap-2" }, E("span", { className: "inline-block", style: { transform: "scaleX(-1)" } }, E("span", { className: "nr-duck inline-block text-7xl" }, "🦆")), tour && E("span", { className: "text-5xl" }, "🔮"), tour && E("span", { className: "text-5xl" }, "🎡")),
                E("p", { className: "mt-3 text-2xl font-extrabold" }, pool.length >= 2 || (cfg.skip && all.length >= 2) ? `${(pool.length || all.length)} người chơi sẵn sàng!` : "Nhập ít nhất 2 tên nhé"),
                E("p", { className: "mt-1 text-sm text-white/70" }, tour ? "Nửa đàn vịt về trước đi tiếp → bi ai chạm đáy trước vào chung kết → vòng quay chọn người trả lời 🙋" : "Vịt nào về đích trước, bạn đó trả lời 🙋"),
                E("button", { onClick: start, disabled: all.length < 2, className: "mt-5 rounded-full bg-ink px-8 py-3.5 text-lg font-extrabold text-white shadow-lg transition hover:scale-105 disabled:opacity-40" }, tour ? "🏆 Bắt đầu giải đấu" : "🏁 Bắt đầu đua")),
              used.length > 0 && E("div", { className: "rounded-[28px] bg-white p-4" },
                E("div", { className: "flex items-center justify-between" }, E("p", { className: "text-xs font-extrabold uppercase tracking-widest text-slate-400" }, "Đã gọi"), E("button", { onClick: () => setUsed([]), className: "text-xs font-bold text-primary" }, "↺ Làm lại từ đầu")),
                E("div", { className: "mt-2 flex flex-wrap gap-1.5" }, used.map((u, i) => E("span", { key: i, className: "rounded-full bg-peach-light px-3 py-1 text-sm font-bold text-peach-dark" }, i + 1, ". ", u))))))
        : phase === "plinko"
          ? E("div", { className: "mx-auto min-h-0 w-full max-w-6xl flex-1" }, E(PlinkoStage, { names: stageNames, keep: Math.min(3, stageNames.length - 1), onDone: (q) => goStage(q.slice().sort(() => raceRand() - 0.5), "wheel") }))
        : phase === "done" && tour
          ? E("div", { className: "flex-1" })
        : phase === "wheel"
          ? E("div", { className: "mx-auto min-h-0 w-full max-w-6xl flex-1" }, E(WheelStage, { names: stageNames, onDone: finish }))
        : E("div", { className: "relative mx-auto w-full max-w-6xl flex-1 overflow-y-auto rounded-[28px] bg-sky-400 p-2 sm:p-3" },
            E("div", { className: "absolute bottom-0 right-[7%] top-0 w-3 sm:w-4", style: { backgroundImage: "repeating-conic-gradient(#fff 0 25%, #24242A 0 50%)", backgroundSize: "12px 12px" } }),
            racers.current.map((r, i) => {
              const p = pos[i] || 0, col = RACE_COLORS[i % RACE_COLORS.length], won = winner === r.name || qualified.includes(r.name);
              return E("div", { key: i, className: "nr-water relative mb-1 overflow-hidden rounded-xl bg-sky-500/70", style: { height: laneH } },
                E("div", { className: "absolute top-1/2 flex items-center gap-1", style: { left: `${(startPct + p * (93 - startPct)).toFixed(2)}%`, transform: "translate(-100%, -50%)" } },
                  E("span", { className: `whitespace-nowrap rounded-full px-2.5 py-0.5 font-extrabold text-white shadow ${won ? "ring-4 ring-amber-300" : ""}`, style: { background: col, fontSize: Math.max(11, Math.min(16, laneH * 0.34)) } }, won ? (tour ? "✓ " : "🏆 ") : "", r.name),
                  E("span", { className: "inline-block", style: { transform: "scaleX(-1)" } }, E("span", { className: "nr-duck inline-block leading-none", style: { fontSize: Math.min(laneH * 0.72, 40), animationDelay: i * 0.07 + "s" } }, "🦆"))));
            }),
            phase === "count" && E("div", { className: "absolute inset-0 flex items-center justify-center bg-ink/30" }, E("span", { key: count, className: "nr-count text-[9rem] font-black text-white drop-shadow-lg" }, count))),
      phase === "inter" && inter && E("div", { className: "fixed inset-0 z-[92] flex items-center justify-center bg-ink/70 p-4" },
        E("div", { className: "nr-pop w-full max-w-lg rounded-[36px] bg-white p-8 text-center shadow-2xl" },
          E("p", { className: "text-xs font-extrabold uppercase tracking-[0.25em] text-primary" }, inter.title),
          E("p", { className: "mt-2 text-lg font-bold text-slate-600" }, inter.sub),
          E("div", { className: "mt-4 flex flex-wrap justify-center gap-2" }, inter.names.map((nm, i) => E("span", { key: nm, className: "nr-pop rounded-full px-4 py-2 text-lg font-black text-white", style: { background: RACE_COLORS[i % RACE_COLORS.length], animationDelay: i * 0.12 + "s" } }, nm))))),
      phase === "done" && winner && E("div", { className: "fixed inset-0 z-[92] flex items-center justify-center bg-ink/60 p-4" },
        E("div", { className: "nr-pop relative w-full max-w-md overflow-hidden rounded-[36px] bg-white p-8 text-center shadow-2xl" },
          E("span", { "aria-hidden": "true", className: "pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-peach/20" }),
          E("span", { "aria-hidden": "true", className: "pointer-events-none absolute -bottom-12 -right-10 h-44 w-44 rounded-full bg-primary/15" }),
          E("p", { className: "relative text-6xl" }, "🏆"),
          E("p", { className: "relative mt-2 text-xs font-extrabold uppercase tracking-[0.25em] text-peach-dark" }, tour ? "Nhà vô địch giải đấu" : "Người may mắn"),
          E("p", { className: "relative mt-2 break-words text-5xl font-black tracking-tight text-ink" }, winner),
          E("p", { className: "relative mt-2 text-sm text-slate-500" }, tour ? "Vượt qua cả 3 vòng — mời bạn trả lời nhé! 🙋" : "Mời bạn trả lời câu hỏi nhé! 🙋"),
          E("div", { className: "relative mt-6 flex justify-center gap-2" },
            E("button", { onClick: start, className: "rounded-full bg-ink px-6 py-3 text-sm font-extrabold text-white transition hover:scale-105" }, tour ? "🔁 Giải mới" : "🔁 Đua tiếp"),
            E("button", { onClick: () => setPhase("setup"), className: "rounded-full bg-panel px-5 py-3 text-sm font-bold text-slate-600" }, "Danh sách"),
            E("button", { onClick: onClose, className: "rounded-full bg-panel px-5 py-3 text-sm font-bold text-slate-600" }, "Đóng")))));
  }
  function TeachBar({ t, set, present, onPresent, onClearAll, hasMarks }) {
    const tbRef = useRef(null);
    useEffect(() => nvPinPin(tbRef.current), []);
    const btn = (active, onClick, icon, label, key, extra = "") => h("button", { onClick, title: `${label} (phím ${key})`,
      className: `flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm font-semibold transition ${active ? "bg-primary text-white shadow-premium" : "bg-white text-slate-700 hover:bg-primary-light"} ${extra}` },
      h("span", { className: "w-5 text-center" }, icon), h("span", { className: "flex-1" }, label), h("kbd", { className: `rounded px-1.5 text-[10px] font-bold ${active ? "bg-white/20" : "bg-slate-100 text-slate-400"}` }, key));
    /* 02/12: zoom trang (chụm 2 ngón) -> cụm nút (🎓, bút) vẫn ở đúng góc trái dưới phần đang nhìn, đúng cỡ, không bị khuất
       (đặt theo vùng đang nhìn giống trang đề Reading/Listening, không dùng cách ghim chung) */
    return h("div", { ref: tbRef, "data-nv-nopin": "1", className: "fixed z-[57] flex flex-col items-start gap-2", style: { left: "max(12px, env(safe-area-inset-left, 0px))", bottom: "calc(16px + env(safe-area-inset-bottom, 0px))" } },
      t.open && h("div", { className: "w-60 space-y-1.5 rounded-3xl border border-slate-200 bg-slate-50/95 p-2.5 shadow-floating backdrop-blur" },
        h("p", { className: "px-2 pt-1 text-[10px] font-bold uppercase tracking-widest text-slate-400" }, "Công cụ giảng dạy"),
        btn(t.draw, () => set({ draw: !t.draw }), "✏️", "Bút vẽ", "D"),
        btn(present, onPresent, "📽", present ? "Thoát trình chiếu" : "Trình chiếu", "P"),
        btn(t.cover, () => set(t.cover ? { cover: false } : { cover: true, gen: t.gen + 1, all: false }), "🙈", "Che đáp án", "C"),
        t.cover && h("div", { className: "flex gap-1.5 px-1" },
          h("button", { onClick: revealNextCover, className: "flex-1 rounded-xl bg-white py-1.5 text-xs font-bold text-primary" }, "Mở câu kế (N)"),
          h("button", { onClick: () => set({ all: true }), className: "flex-1 rounded-xl bg-white py-1.5 text-xs font-bold text-slate-600" }, "Mở hết"),
          h("button", { onClick: () => set({ gen: t.gen + 1, all: false }), className: "rounded-xl bg-white px-2 py-1.5 text-xs font-bold text-slate-600", title: "Che lại tất cả" }, "↺")),
        btn(t.timer, () => set({ timer: !t.timer }), "⏱", "Đồng hồ", "T"),
        btn(t.race, () => set({ race: !t.race, open: false }), "🦆", "Đua vịt gọi tên", "R"),
        h("button", { onClick: onClearAll, className: "w-full rounded-2xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50" }, "🧹 Xoá hết đánh dấu & nét vẽ"),
        h("p", { className: "px-2 pb-1 text-[10px] leading-relaxed text-slate-400" }, HL_OK ? "Bôi đen chữ để in đậm, gạch chân, tô màu. " : "", "Không lưu gì: đóng trang là sạch.")),
      h("div", { id: "nv-tb-row", className: "flex max-w-[calc(100vw-24px)] items-center gap-2" },
        h("button", { onClick: () => set({ open: !t.open }), title: "Công cụ giảng dạy", "aria-label": "Công cụ giảng dạy",
          className: `flex h-12 w-12 flex-none items-center justify-center rounded-full text-xl shadow-premium transition ${t.open || t.cover || present ? "bg-primary text-white" : "bg-white text-primary hover:bg-primary-light"}` }, "🎓"),
        /* Nút bút nhanh: iPad không có bàn phím nên bấm 1 lần là bật/tắt bút */
        h("button", { onClick: () => set({ draw: !t.draw }), title: t.draw ? "Tắt bút vẽ (D)" : "Bật bút vẽ (D)", "aria-label": t.draw ? "Tắt bút vẽ" : "Bật bút vẽ", "aria-pressed": t.draw,
          className: `flex h-12 w-12 flex-none items-center justify-center rounded-full text-xl shadow-premium transition ${t.draw ? "bg-rose-500 text-white ring-4 ring-rose-200" : "bg-white text-primary hover:bg-primary-light"}` }, "✏️"),
        /* 02/12: bút giờ là bảng vẽ bằng ngón tay (night-board.js, giống trang đề Reading/Listening) có thanh màu + cỡ nét riêng */
        false && h("div", { className: "nv-noscroll flex min-w-0 items-center gap-1.5 overflow-x-auto rounded-full border border-slate-200 bg-white/95 px-2 py-1.5 shadow-floating backdrop-blur" },
          Object.entries(PEN).map(([k, c]) => h("button", { key: k, onClick: () => set({ tool: "pen", color: k }), "aria-label": "Bút " + k,
            className: `h-8 w-8 flex-none rounded-full ring-offset-2 ${t.tool === "pen" && t.color === k ? "ring-2 ring-slate-500" : ""}`, style: { background: c } })),
          h("button", { onClick: () => set({ tool: "hl" }), title: "Bút dạ quang", className: `h-8 flex-none rounded-full px-2.5 text-sm font-bold ${t.tool === "hl" ? "bg-yellow-300 ring-2 ring-slate-500 ring-offset-2" : "bg-yellow-200"}` }, "🖍"),
          h("button", { onClick: () => set({ tool: "erase" }), title: "Tẩy (quẹt lên nét)", className: `h-8 flex-none rounded-full px-2.5 text-sm font-bold ${t.tool === "erase" ? "bg-slate-700 text-white" : "bg-slate-100"}` }, "🧽"),
          h("button", { onClick: () => set({ cmd: { t: "undo", n: Date.now() } }), title: "Hoàn tác (Z)", className: "h-8 flex-none rounded-full bg-slate-100 px-2.5 text-sm font-bold" }, "↶"),
          h("button", { onClick: () => set({ cmd: { t: "clear", n: Date.now() } }), title: "Xoá nét vẽ ở trang này", className: "h-8 flex-none rounded-full bg-slate-100 px-2.5 text-xs font-bold text-rose-600" }, "Xoá"),
          (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0) && h("button", { onClick: () => set({ finger: !t.finger }), title: t.finger ? "Đang vẽ bằng ngón tay — bấm để chỉ Apple Pencil vẽ" : "Chỉ Apple Pencil vẽ, ngón tay để cuộn/zoom — bấm để vẽ bằng ngón tay",
            className: `h-8 flex-none whitespace-nowrap rounded-full px-2.5 text-xs font-bold ${t.finger ? "bg-amber-100 text-amber-700" : "bg-primary-light text-primary"}` }, t.finger ? "☝️ Vẽ bằng tay" : "✒️ Chỉ bút"))));
  }
  /* Bút vẽ đứng riêng (giống nút ✏️ + thanh màu trong bài học) để gắn vào trang KHÁC — vd. trang đề Reading/Listening.
     Chỉ Apple Pencil vẽ, ngón tay vẫn cuộn/zoom, chống tì tay; không lưu gì. */
  /* Giữ 1 phần tử nổi ở góc trái dưới VÙNG ĐANG NHÌN khi zoom, không phóng to theo trang. Trả về hàm gỡ. */
  function nvPinPin(el) {
    const vv = window.visualViewport; if (!el || !vv) return undefined;
    const place = () => {
      const sc = vv.scale || 1;
      if (sc <= 1.01 && sc >= 0.99) { el.style.transform = ""; el.style.top = ""; el.style.transformOrigin = ""; el.style.bottom = "calc(16px + env(safe-area-inset-bottom))"; el.style.left = "16px"; return; }
      const hgt = el.offsetHeight || 48;
      el.style.bottom = "auto"; el.style.top = "0px"; el.style.left = "0px"; el.style.transformOrigin = "0 0";
      el.style.transform = `translate(${vv.offsetLeft + 16 / sc}px, ${vv.offsetTop + vv.height - (hgt + 16) / sc}px) scale(${1 / sc})`;
    };
    vv.addEventListener("resize", place); vv.addEventListener("scroll", place); window.addEventListener("scroll", place, { passive: true });
    const mo = new MutationObserver(place); mo.observe(el, { childList: true, subtree: true });
    place();
    return () => { vv.removeEventListener("resize", place); vv.removeEventListener("scroll", place); window.removeEventListener("scroll", place); mo.disconnect(); };
  }
  function PenKit() {
    // trang đề Reading/Listening (02/12): giáo viên vẽ bằng ngón tay -> mặc định bật "vẽ bằng tay" (màn hình đứng yên khi bút bật)
    const [t, setT] = useState({ draw: false, finger: !!window.NV_PEN_FINGER, tool: "pen", color: "red", cmd: null });
    const set = (p) => setT((o) => Object.assign({}, o, p));
    useEffect(() => {
      const k = (e) => {
        const el = document.activeElement, typing = el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
        if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === "d" || e.key === "D") { e.preventDefault(); setT((o) => Object.assign({}, o, { draw: !o.draw })); }
        else if ((e.key === "z" || e.key === "Z") ) setT((o) => o.draw ? Object.assign({}, o, { cmd: { t: "undo", n: Date.now() } }) : o);
      };
      window.addEventListener("keydown", k);
      return () => window.removeEventListener("keydown", k);
    }, []);
    const touch = typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
    /* Zoom 2 ngón / touchpad: thanh bút luôn ở góc trái dưới phần đang nhìn thấy, giữ đúng cỡ */
    const bar = useRef(null);
    useEffect(() => nvPinPin(bar.current), []);
    return h(React.Fragment, null,
      h(DrawLayer, { on: t.draw, tool: t.tool, color: t.color, pageKey: "page", cmd: t.cmd, finger: t.finger }),
      h("div", { ref: bar, "data-nv-nopin": "1", className: "fixed bottom-4 left-4 z-[60] flex max-w-[calc(100vw-24px)] items-center gap-2", style: { bottom: "calc(16px + env(safe-area-inset-bottom))" } },
        h("button", { onClick: () => set({ draw: !t.draw }), title: t.draw ? "Tắt bút vẽ (D)" : "Bật bút vẽ (D)", "aria-label": t.draw ? "Tắt bút vẽ" : "Bật bút vẽ", "aria-pressed": t.draw,
          className: `flex h-12 w-12 flex-none items-center justify-center rounded-full text-xl shadow-premium transition ${t.draw ? "bg-rose-500 text-white ring-4 ring-rose-200" : "bg-white text-primary hover:bg-primary-light"}` }, "✏️"),
        t.draw && h("div", { className: "nv-noscroll flex min-w-0 items-center gap-1.5 overflow-x-auto rounded-full border border-slate-200 bg-white/95 px-2 py-1.5 shadow-floating backdrop-blur" },
          Object.entries(PEN).map(([k, c]) => h("button", { key: k, onClick: () => set({ tool: "pen", color: k }), "aria-label": "Bút " + k,
            className: `h-8 w-8 flex-none rounded-full ring-offset-2 ${t.tool === "pen" && t.color === k ? "ring-2 ring-slate-500" : ""}`, style: { background: c } })),
          h("button", { onClick: () => set({ tool: "hl" }), title: "Bút dạ quang", className: `h-8 flex-none rounded-full px-2.5 text-sm font-bold ${t.tool === "hl" ? "bg-yellow-300 ring-2 ring-slate-500 ring-offset-2" : "bg-yellow-200"}` }, "🖍"),
          h("button", { onClick: () => set({ tool: "erase" }), title: "Tẩy (quẹt lên nét)", className: `h-8 flex-none rounded-full px-2.5 text-sm font-bold ${t.tool === "erase" ? "bg-slate-700 text-white" : "bg-slate-100"}` }, "🧽"),
          h("button", { onClick: () => set({ cmd: { t: "undo", n: Date.now() } }), title: "Hoàn tác (Z)", className: "h-8 flex-none rounded-full bg-slate-100 px-2.5 text-sm font-bold" }, "↶"),
          h("button", { onClick: () => set({ cmd: { t: "clear", n: Date.now() } }), title: "Xoá hết nét vẽ", className: "h-8 flex-none rounded-full bg-slate-100 px-2.5 text-xs font-bold text-rose-600" }, "Xoá"),
          touch && h("button", { onClick: () => set({ finger: !t.finger }), title: t.finger ? "Đang vẽ bằng ngón tay — bấm để chỉ Apple Pencil vẽ" : "Chỉ Apple Pencil vẽ, ngón tay để cuộn/zoom — bấm để vẽ bằng ngón tay",
            className: `h-8 flex-none whitespace-nowrap rounded-full px-2.5 text-xs font-bold ${t.finger ? "bg-amber-100 text-amber-700" : "bg-primary-light text-primary"}` }, t.finger ? "☝️ Vẽ bằng tay" : "✒️ Chỉ bút"))));
  }
  /* ===================== KHUNG TRANG (phong cách bento: viền tối, thẻ tím / cam) ===================== */
  function NvTopBar({ lesson, sections, navClick, accent, changeAccent, active }) {
    const ref = useRef(null);
    useEffect(() => {
      const c = ref.current; const a = c && c.querySelector('[data-active="1"]');
      if (a) c.scrollTo({ left: a.offsetLeft - c.clientWidth / 2 + a.offsetWidth / 2, behavior: "smooth" });
    }, [active]);
    return h("div", { className: "sticky top-1.5 z-40 rounded-[22px] bg-ink px-2 py-2 sm:top-2 sm:rounded-[34px] sm:px-3 sm:py-2.5" },
      h("div", { className: "flex items-center gap-2 sm:gap-3" },
        h("a", { href: lesson.roadmap || `../${courseKeyOf(lesson)}.html`, title: "Lộ trình khóa học", className: "flex shrink-0 items-center gap-2.5" },
          h("span", { className: "flex h-10 w-10 items-center justify-center rounded-full bg-primary text-lg ring-4 ring-white/10 sm:h-12 sm:w-12 sm:text-xl" }, "🌙"),
          h("span", { className: "hidden leading-tight lg:block" },
            h("b", { className: "block text-base font-extrabold text-white" }, lesson.brand || "Night IELTS"),
            h("span", { className: "block max-w-[10rem] truncate text-[11px] font-medium text-white/45" }, lesson.course))),
        h("div", { ref, className: "nv-noscroll relative flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-full bg-black/35 p-1" },
          sections.map((s) => {
            const on = active === s.id;
            return h("a", { key: s.id, href: `#${s.id}`, onClick: navClick(s), "data-active": on ? "1" : "0",
              className: `flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${on ? (s.band8 ? "bg-amber-400 text-ink" : "bg-white text-ink shadow") : s.band8 ? "text-amber-300/80 hover:text-amber-200" : "text-white/55 hover:text-white"}` },
              on && h("span", { className: `h-2 w-2 rounded-full ${s.band8 ? "bg-ink" : "bg-primary"}` }), s.band8 ? "★ " : "", s.nav || s.title);
          })),
        !NV_ADMIN && NV_CTX && NV_CTX.user && h("button", { onClick: () => nvOpenGuide(lesson), title: "Hướng dẫn học khoá · mua khoá", className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-white hover:bg-white/20" }, "❓"),
        (NV_ADMIN || (NV_CTX && NV_CTX.user)) && h("button", { onClick: () => nvTryPrint(lesson), title: "In phiếu học tập / Lưu PDF", className: "flex h-10 shrink-0 items-center gap-1 rounded-full bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20" }, "🖨", h("span", { className: "hidden sm:inline" }, " In / PDF")),
        h("div", { className: "flex shrink-0 items-center rounded-full bg-white/10 p-1" }, (isZhLesson(lesson) ? [["zh-CN", "普通话"], ["zh-TW", "台灣"]] : [["en-GB", "UK"], ["en-US", "US"]]).map(([k, l]) => h("button", { key: k, onClick: () => changeAccent(k), className: `rounded-full px-2.5 py-1.5 text-[11px] font-extrabold transition ${accent === k ? "bg-primary text-white" : "text-white/50 hover:text-white"}` }, l)).concat(isZhLesson(lesson) ? [] : [h("button", { key: "v", type: "button", title: "Chọn giọng đọc (Anh/Mỹ · nam/nữ)", onClick: () => { if (window.NightVoice && NightVoice.openPicker) NightVoice.openPicker(); }, className: "ml-0.5 rounded-full px-2.5 py-1.5 text-[11px] font-extrabold text-white/80 hover:text-white bg-white/10" }, "Giọng")]))));
  }
  function NvStat({ label, value, icon, tone }) {
    const T = tone === "peach" ? ["border-peach bg-peach-light", "bg-peach/25 text-peach-dark"] : ["border-primary bg-primary-light", "bg-primary/20 text-primary"];
    return h("div", { className: `relative overflow-hidden rounded-[26px] border-2 p-4 pl-16 ${T[0]}` },
      h("span", { className: `absolute left-0 top-0 flex h-14 w-14 items-center justify-center rounded-br-[22px] text-xl ${T[1]}` }, icon),
      h("p", { className: "text-xs font-bold text-slate-500" }, label),
      h("p", { className: "mt-1 text-4xl font-extrabold leading-none tracking-tight text-ink" }, value));
  }
  function NvHero({ lesson, sections, b8count, firstId, present }) {
    const nMain = sections.length - b8count;
    const NV_DEFAULT_STICKER = { chuyende: "study_night_boy_0934.webp", writing: "book_sakubun_kodomo_girl.webp", giaotiep: "kaisya_kaiwa_communication_6867.webp", speaking6: "speech_woman_1523.webp" };
    const sticker = lesson.heroSticker || (lesson.band8 && lesson.band8.sticker) || (sections.find((x) => x.sticker && !x.band8) || {}).sticker || NV_DEFAULT_STICKER[courseKeyOf(lesson)] || "book_2458.webp";
    const goals = lesson.goals || [];
    const NUM = ["bg-peach text-white", "bg-primary text-white", "bg-ink text-white", "bg-amber-300 text-ink"];
    return h("header", { className: "grid gap-4 lg:grid-cols-12" },
      h("div", { className: `relative flex flex-col overflow-hidden rounded-[30px] bg-primary p-6 text-white sm:p-8 ${goals.length ? "lg:col-span-7" : "lg:col-span-12"}` },
        h("span", { "aria-hidden": "true", className: "pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-white/10" }),
        !isZhLesson(lesson) && h("span", { className: "nv-bunting", "aria-hidden": "true" }),
        !isZhLesson(lesson) && h("div", { className: "nv-stamp-en hidden sm:block", style: { right: "22px", top: "38px" }, "aria-hidden": "true" }, h("div", null, "✈", h("br"), "ENGLISH", h("br"), h("span", { style: { color: "var(--nv-c1)" } }, "UK · US"))),
        isZhLesson(lesson) && h(ZhLantern, { ch: "夜", right: "34%", size: 46, cls: "hidden sm:block" }),
        isZhLesson(lesson) && h(ZhLantern, { ch: "夜", right: "5%", size: 34, cls: "sm:hidden" }),
        isZhLesson(lesson) && h(ZhLantern, { ch: "福", right: "8%", size: 58, cls: "b hidden sm:block" }),
        ["top-6 right-1/3", "top-1/2 right-8", "bottom-8 right-1/4", "top-10 right-10"].map((pos, i) => h("span", { key: i, "aria-hidden": "true", className: `pointer-events-none absolute hidden sm:block ${pos} text-${i % 2 ? "amber-200" : "white/60"} text-lg` }, i % 2 ? "★" : "✦")),
        h("div", { className: `relative z-10 ${sticker ? "sm:pr-40" : ""}` },
          h("div", { className: "flex flex-wrap gap-2 text-[11px] font-bold" },
            lesson.session && h("span", { className: "rounded-full bg-ink px-3 py-1 text-white" }, lesson.session),
            lesson.course && h("span", { className: "rounded-full bg-white/20 px-3 py-1" }, lesson.course)),
          lesson.titleZh && h("p", { className: "nv-brush nv-ink-in mt-4 pr-10 text-[2.5rem] leading-tight text-amber-200 drop-shadow sm:pr-0 sm:text-6xl" }, lesson.titleZh),
          lesson.titlePy && h("p", { className: "mt-1 text-sm font-bold tracking-wide text-white/80" }, lesson.titlePy),
          h("h1", { className: "mt-4 text-[1.9rem] font-extrabold leading-[1.12] tracking-tight sm:text-[2.6rem]" }, lesson.title),
          lesson.subtitle && h("p", { className: "mt-3 text-sm leading-relaxed text-white/85 sm:text-base" }, lesson.subtitle),
          lesson.unit && h("p", { className: "mt-3 text-xs font-semibold text-amber-200" }, "📖 ", lesson.unit)),
        h("div", { className: "relative z-10 mt-auto flex items-end justify-between gap-4 pt-6" },
          !present && firstId ? h("a", { href: "#" + firstId, "aria-label": "Vào bài", className: "nv-go relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink text-2xl text-white transition hover:scale-105" }, "→") : h("span"),
          typingLink(lesson, sections) && h("a", { href: typingLink(lesson, sections), className: "nv-typing relative z-10 mr-auto inline-flex items-center gap-2 self-end rounded-full bg-white px-4 py-3 text-sm font-extrabold text-ink shadow-lg transition hover:-translate-y-0.5", title: "Nghe rồi gõ lại toàn bộ từ vựng và mẫu câu của buổi này" }, h("span", { "aria-hidden": "true" }, "⌨"), " Luyện gõ từ vựng buổi này"),
          sticker && h(Sticker, { ira: sticker, className: "nv-float -mb-3 -mr-2 h-32 w-32 sm:absolute sm:-bottom-4 sm:right-0 sm:mb-0 sm:h-44 sm:w-44" }))),
      goals.length > 0 && h("div", { className: "flex flex-col gap-4 lg:col-span-5" },
        h("div", { className: "grid grid-cols-2 gap-3 sm:gap-4" },
          h(NvStat, { label: "Phần học", value: nMain, icon: "📚", tone: "peach" }),
          h(NvStat, { label: b8count ? "Phần Band 8" : "Mục tiêu", value: b8count || goals.length, icon: b8count ? "★" : "🎯", tone: "lilac" })),
        h("div", { className: "flex-1 rounded-[30px] bg-panel p-4 sm:p-5" },
          h("p", { className: "mb-3 flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink" }, "Sau buổi học, bạn sẽ ", h("span", { "aria-hidden": "true" }, "🎯")),
          h("ul", { className: "space-y-2" }, goals.map((g, i) => h("li", { key: i, className: "flex items-start gap-3 rounded-2xl bg-white p-3 text-sm leading-relaxed text-slate-600 shadow-sm" },
            h("span", { className: `flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${NUM[i % 4]}` }, i + 1),
            h("span", { className: "min-w-0 pt-0.5" }, rich(g))))),
          !TTS_OK && h("p", { className: "mt-3 text-xs text-rose-500" }, "Trình duyệt này chưa hỗ trợ giọng đọc — các nút 🔊 sẽ không hoạt động."))));
  }
  function NvFooter({ lesson }) {
    return h("footer", { className: "mt-16" },
      h("div", { className: "grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-4" },
        lesson.prev ? h(LessonLink, { link: lesson.prev, plain: true, className: "flex items-center gap-4 rounded-[28px] bg-primary-light p-4 text-ink transition hover:-translate-y-0.5 sm:p-5" },
          h("span", { className: "flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-xl text-primary shadow-sm" }, "←"),
          h("span", { className: "min-w-0" }, h("span", { className: "block text-[11px] font-bold uppercase tracking-widest text-primary" }, "Buổi trước"), h("b", { className: "block truncate text-lg font-extrabold" }, lesson.prev.label))) : h("span"),
        h("a", { href: lesson.roadmap || `../${courseKeyOf(lesson)}.html`, className: "flex items-center justify-center gap-2 rounded-[28px] bg-panel px-6 py-4 text-sm font-extrabold text-slate-600 transition hover:bg-slate-200" }, "☰ Lộ trình"),
        lesson.next ? h(LessonLink, { link: lesson.next, plain: true, className: "nv-next relative flex items-center justify-between gap-4 overflow-hidden rounded-[28px] bg-ink p-4 text-white transition hover:-translate-y-0.5 sm:p-5" },
          h("span", { "aria-hidden": "true", className: "pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full border-[18px] border-white/5" }),
          h("span", { className: "relative min-w-0" }, h("span", { className: "block text-[11px] font-bold uppercase tracking-widest text-peach" }, "Buổi tiếp theo"), h("b", { className: "block truncate text-lg font-extrabold" }, lesson.next.label)),
          h("span", { className: "nv-arrow relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-xl text-ink ring-4 ring-peach transition" }, "→")) : h("span")),
      h("p", { className: "mt-6 text-center text-[11px] text-slate-400" }, (lesson.brand || "Night IELTS") + " · by Mr. Night"));
  }
  function LessonApp({ lesson }) {
    const readingRef = useRef(null);
    const [accent, setAccent] = useState(ACCENT);
    const changeAccent = (a) => { ACCENT = a; setAccent(a); if (!/^zh/.test(a)) { try { localStorage.setItem("nightVoice_en", "__cloud:" + (a === "en-US" ? "us" : "gb") + "-" + caGender()); } catch (e) {} } };
    useEffect(() => { const f = (e) => setAccent(e.detail); window.addEventListener("nv-accent", f); return () => window.removeEventListener("nv-accent", f); }, []);
    const sections = lesson.sections || [];
    const B8KEY = `night-${courseKeyOf(lesson)}-${lesson.id}-band8`;
    const [b8open, setB8open] = useState(() => lsGet(B8KEY, false) || /^#b8-|^#band8$/.test(location.hash) || sections.some((x) => x.band8 && location.hash === "#" + x.id));
    const setB8 = (v) => { setB8open(v); lsSet(B8KEY, v); };
    const navClick = (s) => (e) => { if (s.band8 && !b8open) { e.preventDefault(); setB8(true); setTimeout(() => { const el = document.getElementById(s.id); if (el) el.scrollIntoView({ behavior: "smooth" }); }, 60); } };

    // Công cụ giảng dạy — chỉ giữ trong bộ nhớ, không lưu
    const [t, setT] = useState({ open: false, draw: false, finger: false, tool: "pen", color: "red", cover: false, gen: 0, all: false, timer: false, cmd: null });
    const set = (patch) => setT((o) => ({ ...o, ...patch }));
    /* 02/12: bút vẽ = bảng vẽ bằng ngón tay giống trang đề Reading/Listening (night-board.js): bật là màn hình đứng yên,
       nét phát sáng, 5 màu, chỉnh cỡ nét (nhớ lại); tắt là xoá hết nét. */
    useEffect(() => {
      const go = () => window.NightBoard && window.NightBoard.setup({ button: false, z: 55, keys: false, mountIn: "#nv-tb-row" });
      if (window.NightBoard) go();
      else { const sc = document.createElement("script"); sc.src = new URL("../night-board.js?v=20261214a", NV_SCRIPT_SRC).href; sc.onload = go; document.head.appendChild(sc); }
      const f = (e) => setT((o) => (o.draw === e.detail.on ? o : { ...o, draw: e.detail.on }));
      window.addEventListener("nightboard", f);
      return () => window.removeEventListener("nightboard", f);
    }, []);
    useEffect(() => {
      const B = window.NightBoard; if (!B) { if (t.draw) setTimeout(() => window.NightBoard && window.NightBoard.open(), 400); return; }
      if (t.draw) B.open(); else B.close();
    }, [t.draw]);
    const [present, setPresent] = useState(false);
    const [slide, setSlide] = useState(0);

    // Danh sách "trang" theo đúng thứ tự hiển thị: tiêu đề, các phần, cổng Band 8, các phần Band 8 (nếu đã mở)
    const items = [];
    let gateDone = false;
    const b8count = sections.filter((x) => x.band8).length;
    sections.forEach((s, i) => {
      if (s.band8 && !gateDone) { gateDone = true; items.push({ k: "gate", label: "Band 8" }); }
      if (s.band8 && !b8open) return;
      items.push({ k: "sec", s, i, label: s.nav || s.title });
    });
    const slides = [{ k: "title", label: lesson.title }, ...items];
    const cur = Math.min(slide, slides.length - 1);
    const go = (d) => setSlide((x) => Math.max(0, Math.min(slides.length - 1, Math.min(x, slides.length - 1) + d)));
    const togglePresent = () => {
      setPresent((p) => {
        const np = !p;
        if (np) {
          // bắt đầu từ phần đang xem
          const ids = slides.map((x) => (x.k === "sec" ? x.s.id : x.k === "gate" ? "band8" : null));
          let start = 0;
          ids.forEach((id, k) => { const el = id && document.getElementById(id); if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) start = k; });
          setSlide(start);
        }
        return np;
      });
    };
    useEffect(() => {
      document.documentElement.classList.toggle("night-present", present);
      window.scrollTo(0, 0);
      if (!present && document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} }
    }, [present]);
    useEffect(() => { if (present) window.scrollTo(0, 0); }, [cur, present]);
    const fullscreen = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} };
    const clearAll = () => { clearMarks(); set({ cmd: { t: "clearAll", n: Date.now() } }); };

    // Phím tắt (bỏ qua khi đang gõ chữ)
    const keyRef = useRef(null);
    keyRef.current = (e) => {
      const tg = e.target;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
      const k = e.key;
      /* Đang mở thẻ chữ Hán: ←/→ dùng để chuyển từ, không chuyển trang trình chiếu */
      if (document.documentElement.classList.contains("nv-modal-open") && /^(ArrowLeft|ArrowRight|PageUp|PageDown|Escape)$/.test(k)) return;
      if (k === "d" || k === "D") set({ draw: !t.draw });
      else if (k === "p" || k === "P") togglePresent();
      else if (k === "c" || k === "C") set(t.cover ? { cover: false } : { cover: true, gen: t.gen + 1, all: false });
      else if ((k === "n" || k === "N") && t.cover) revealNextCover();
      else if (k === "t" || k === "T") set({ timer: !t.timer });
      else if (k === "r" || k === "R") set({ race: !t.race });
      else if ((k === "z" || k === "Z") && t.draw) { if (window.NightBoard) window.NightBoard.undo(); }
      else if (k === "Escape") { if (t.draw) set({ draw: false }); else if (present) setPresent(false); }
      else if (present && (k === "ArrowRight" || k === "PageDown")) { e.preventDefault(); go(1); }
      else if (present && (k === "ArrowLeft" || k === "PageUp")) { e.preventDefault(); go(-1); }
      else return;
    };
    useEffect(() => { const f = (e) => keyRef.current(e); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, []);

    const renderItem = (it) => it.k === "gate"
      ? h(Band8Gate, { key: "band8-gate", open: b8open, onToggle: () => setB8(!b8open), info: lesson.band8, count: b8count })
      : h(Section, { key: it.s.id, id: it.s.id, step: String(it.i + 1).padStart(2, "0"), title: it.s.title, desc: it.s.desc, sticker: it.s.sticker || (!isZhLesson(lesson) && EN_SEC_STICKER[it.s.type]) || undefined, band8: it.s.band8, video: it.s.video, videoTitle: it.s.videoTitle, videoNote: it.s.videoNote }, h(SectionBody, { s: it.s, lesson }));
    const showTitle = !present || slides[cur].k === "title";
    const [active, setActive] = useState(null);
    useEffect(() => {
      if (present || typeof IntersectionObserver === "undefined") return;
      const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }), { rootMargin: "-25% 0px -65% 0px" });
      sections.forEach((s) => { const el = document.getElementById(s.id); if (el) io.observe(el); });
      return () => io.disconnect();
    }, [present, b8open, sections.length]);
    const firstSec = items.find((x) => x.k === "sec");

    return h(TeachCtx.Provider, { value: { cover: t.cover, gen: t.gen, all: t.all } },
      !present && isZhLesson(lesson) && h(ZhPetals, null),
      h("div", { className: `relative ${isZhLesson(lesson) ? "z-[2] " : ""}min-h-screen pb-24 ${present ? "" : "px-1.5 pt-1.5 sm:px-4 sm:pt-4 lg:px-6 lg:pt-6"}` },
        h("div", { className: present ? "" : "mx-auto max-w-6xl rounded-[28px] bg-ink p-1.5 shadow-2xl sm:rounded-[44px] sm:p-2.5" },
          !present && h(NvTopBar, { lesson, sections, navClick, accent, changeAccent, active }),
          h("div", { className: present ? "" : "mt-1.5 rounded-[22px] bg-white px-3 pb-10 pt-4 sm:mt-2.5 sm:rounded-[36px] sm:px-8 sm:pt-8" },
            showTitle && h("div", { className: present ? "mx-auto max-w-5xl px-4 pt-12" : "" }, h(NvHero, { lesson, sections, b8count, firstId: firstSec && firstSec.s.id, present })),
            h("main", { ref: readingRef, className: `mx-auto max-w-5xl space-y-12 ${present ? "mt-10 px-4" : "mt-10 sm:mt-14"}` },
              present ? (slides[cur].k === "title" ? null : renderItem(slides[cur])) : items.flatMap((it, idx) => idx === 1 && !isZhLesson(lesson) && lesson.culture !== false ? [renderItem(it), h(CultureCorner, { key: "nv-culture", lesson })] : [renderItem(it)])),
            !present && h(NvFooter, { lesson }))),
        h(SelectionTranslateTooltip, { containerRef: readingRef }),
        h(NotesLayer, { lessonId: lesson.id }),
        h(LiveCaptions, null),
        present && h("div", { className: "pointer-events-none fixed inset-x-0 z-[50] flex justify-center px-20", style: { bottom: "calc(16px + env(safe-area-inset-bottom, 0px))" } },
          h("div", { className: "pointer-events-auto flex max-w-full items-center gap-1 rounded-full border border-slate-200 bg-white/95 p-1.5 shadow-floating backdrop-blur" },
            h("button", { onClick: () => go(-1), disabled: cur === 0, "aria-label": "Phần trước", className: "rounded-full px-4 py-2 text-lg font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-30" }, "←"),
            h("span", { className: "min-w-0 truncate px-2 text-xs font-semibold text-slate-500" }, h("b", { className: "text-primary" }, cur + 1, " / ", slides.length), " · ", slides[cur].label),
            h("button", { onClick: () => go(1), disabled: cur === slides.length - 1, "aria-label": "Phần sau", className: "rounded-full bg-primary px-4 py-2 text-lg font-bold text-white disabled:opacity-30" }, "→"),
            h("button", { onClick: fullscreen, title: "Toàn màn hình", className: "hidden rounded-full px-3 py-2 text-sm text-slate-500 hover:bg-slate-100 sm:block" }, "⛶"),
            h("button", { onClick: () => setPresent(false), title: "Thoát trình chiếu (Esc)", className: "rounded-full px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100" }, "✕"))),
        h(DrawLayer, { on: false, tool: t.tool, color: t.color, pageKey: present ? "slide-" + cur : "page", cmd: t.cmd, finger: t.finger }),
        t.timer && h(TeachTimer, { onClose: () => set({ timer: false }) }),
        t.race && h(DuckRace, { onClose: () => set({ race: false }) }),
        h(TeachBar, { t, set, present, onPresent: togglePresent, onClearAll: clearAll })));
  }
  const ENGINE_CSS = `
  body { font-family: 'Plus Jakarta Sans', sans-serif; }
  html:not(.night-present) body { background-color: #B9BCF4; background-image: repeating-linear-gradient(118deg, rgba(255,255,255,.16) 0 140px, rgba(255,255,255,0) 140px 320px), linear-gradient(160deg, #CDD0FA 0%, #A7AAF0 60%, #9599EA 100%); min-height: 100vh; }
  html.night-present body { background: #fff; }
  .nv-noscroll { scrollbar-width: none; } .nv-noscroll::-webkit-scrollbar { display: none; }
  @keyframes nvFloat { 0%,100% { transform: translateY(0) rotate(-3deg); } 50% { transform: translateY(-10px) rotate(3deg); } }
  .nv-float { animation: nvFloat 5s ease-in-out infinite; }
  .nv-go { box-shadow: 0 0 0 6px rgba(255,255,255,.18); }
  .nv-go:after { content: ""; position: absolute; inset: -10px; border-radius: 999px; border: 3px solid transparent; border-top-color: #fff; border-left-color: rgba(255,255,255,.6); transform: rotate(-30deg); }
  .nv-next:hover .nv-arrow { transform: translateX(4px); }
  .perspective-1000 { perspective: 1000px; }
  .transform-style-3d { transform-style: preserve-3d; }
  .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
  .rotate-y-180 { transform: rotateY(180deg); }
  .night-note-ed img { max-width: 100%; height: auto; display: inline-block; vertical-align: bottom; border-radius: 6px; cursor: pointer; }
  .flip-card-inner { position: relative; width: 100%; height: 100%; transition: transform 0.6s cubic-bezier(0.4, 0.2, 0.2, 1); transform-style: preserve-3d; }
  .flip-card-front, .flip-card-back { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
  .flip-card-back { transform: rotateY(180deg); }
  html { scroll-behavior: smooth; }
  html, body { max-width: 100%; overflow-x: clip; } /* iPad: không để trang rộng hơn màn hình (chia đôi màn hình bị lệch) */
  body.night-cc-on { padding-bottom: var(--night-cc-h, 170px); }
  body.night-cc-on .night-fab { bottom: calc(var(--night-cc-h, 170px) + 12px); }
  body.night-cc-on .fixed.inset-0 { bottom: var(--night-cc-h, 170px); } /* hộp từ vựng, popup… không bị thanh phụ đề che */
`;
  /* Màu chủ đạo theo khóa (thư mục của trang): Giao tiếp cam · Speaking tím · Writing vàng · Chuyên đề xanh lá */
  const NV_COURSE_THEME = (() => {
    const parts = (location.pathname || "").split("/").filter(Boolean);
    const dir = parts.length >= 2 ? parts[parts.length - 2] : "";
    const T = {
      giaotiep: { p: ["#EA6A2A", "#FFF0E6", "#C2511A"], peach: ["#6C70DC", "#EDEEFD", "#4A4EB8"], rgb: "234, 106, 42" },
      writing: { p: ["#C47A06", "#FEF4D6", "#92570A"], rgb: "196, 122, 6" },
      chuyende: { p: ["#059669", "#DDF7EC", "#04704F"], rgb: "5, 150, 105" },
      tiengtrung: { p: ["#C8102E", "#FDECEC", "#9B0D23"], peach: ["#D4A017", "#FBF3DC", "#A87A0B"], rgb: "200, 16, 46", ink: "#2B1416", panel: "#FBF3E6" }
    };
    return T[dir] || { p: ["#6C70DC", "#EDEEFD", "#4A4EB8"], rgb: "108, 112, 220" };
  })();
  if (window.tailwind) {
    window.tailwind.config = {
      theme: {
        extend: {
          fontFamily: { sans: ["Plus Jakarta Sans", "ui-sans-serif", "system-ui", "sans-serif"] },
          colors: {
            primary: { DEFAULT: NV_COURSE_THEME.p[0], light: NV_COURSE_THEME.p[1], dark: NV_COURSE_THEME.p[2] },
            ink: { DEFAULT: NV_COURSE_THEME.ink || "#24242A", soft: "#34343C" },
            peach: NV_COURSE_THEME.peach ? { DEFAULT: NV_COURSE_THEME.peach[0], light: NV_COURSE_THEME.peach[1], dark: NV_COURSE_THEME.peach[2] } : { DEFAULT: "#FF9E5E", light: "#FFF1E7", dark: "#E9782F" },
            panel: NV_COURSE_THEME.panel || "#F4F4F7",
            vocab: { bg: "#FFE3A3", front: "#FBBF24", back: NV_COURSE_THEME.p[0] }
          },
          boxShadow: {
            floating: "0 1px 2px rgba(36,36,42,.04), 0 14px 32px -16px rgba(36,36,42,.22)",
            premium: `0 10px 28px -8px rgba(${NV_COURSE_THEME.rgb}, 0.45)`
          },
          borderRadius: { "3xl": "1.75rem" }
        }
      }
    };
  }
  /* ====== Favicon chung cho mọi trang + giữ các nút nổi (fixed) trong vùng nhìn thấy khi zoom bằng touchpad/2 ngón ====== */
  const NV_SCRIPT_SRC = (document.currentScript && document.currentScript.src) || location.href;
  function nvEnsureFavicon() {
    if (document.querySelector('link[rel~="icon"]')) return;
    try {
      const l = document.createElement("link"); l.rel = "icon"; l.type = "image/png"; l.sizes = "32x32";
      l.href = new URL("../icons/favicon-32.png", NV_SCRIPT_SRC).href; document.head.appendChild(l);
      const a = document.createElement("link"); a.rel = "apple-touch-icon"; a.href = new URL("../icons/apple-touch-icon.png", NV_SCRIPT_SRC).href; document.head.appendChild(a);
    } catch (e) {}
  }
  function nvInstallPinchFix() {
    const vv = window.visualViewport;
    if (!vv || window.__nvPinchFix) return;
    window.__nvPinchFix = true;
    /* offsetLeft/offsetTop của phần tử fixed là vị trí GỐC (không bị translate/scale làm lệch) → không cần gỡ ra đo lại, đặt ngay trong sự kiện để không giật. */
    const SEL = '.fixed, [style*="position: fixed"], [style*="position:fixed"]';
    let els = [], lastScan = 0, zoomed = false;
    const scan = () => { els = Array.from(document.querySelectorAll(SEL)).filter((el) => !el.hasAttribute("data-nv-nopin") && getComputedStyle(el).position === "fixed"); lastScan = Date.now(); };
    const clear = (el) => { el.style.translate = ""; el.style.scale = ""; el.style.transformOrigin = ""; el.style.willChange = ""; };
    const place = () => {
      const s = vv.scale || 1;
      const isZoom = s > 1.01; // chỉ khi phóng to; thu nhỏ (s<1, vd. iPad chia đôi màn hình) mà phóng nút to ra thì bị tràn mất
      if (!isZoom) { if (zoomed) { els.forEach(clear); zoomed = false; } return; }
      if (!zoomed || Date.now() - lastScan > 1500) scan();
      zoomed = true;
      const k = 1 / s;
      for (const el of els) {
        const x = el.offsetLeft, y = el.offsetTop;
        el.style.willChange = "translate, scale";
        el.style.transformOrigin = "0 0";
        el.style.translate = `${vv.offsetLeft + x * k - x}px ${vv.offsetTop + y * k - y}px`;
        el.style.scale = String(k);
      }
    };
    vv.addEventListener("resize", place);
    vv.addEventListener("scroll", place);
    window.addEventListener("scroll", place, { passive: true });
    new MutationObserver(() => { if (zoomed) { scan(); place(); } }).observe(document.body, { childList: true, subtree: true });
  }
  window.NightLesson = {
    /* Ô ghi chú (giống trong bài học) gắn vào trang KHÁC bài học — vd. trang đề Reading/Listening.
       Không cần Tailwind của trang: dùng CSS riêng khoahoc/notes-tw.css (chỉ áp trong #nv-notes-root). */
    mountPen() { return this.mountNotes(null, "pen"); },
    mountNotes(id, kind) {
      if (document.getElementById("nv-notes-root")) return;
      const root = document.createElement("div");
      root.id = "nv-notes-root";
      root.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;z-index:2147482000";
      document.body.appendChild(root);
      const st = document.createElement("style");
      st.textContent = "#nv-notes-root{font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:16px;line-height:1.5;color:#0f172a;text-align:left}" +
        "#nv-notes-root *,#nv-notes-root ::before,#nv-notes-root ::after{box-sizing:border-box;border:0 solid #e5e7eb}" +
        "#nv-notes-root button{background:transparent;font:inherit;color:inherit;cursor:pointer;padding:0;margin:0;line-height:inherit;text-transform:none;box-shadow:none;min-height:0;min-width:0}" +
        "#nv-notes-root input,#nv-notes-root select,#nv-notes-root textarea{font:inherit;color:inherit;margin:0}" +
        "#nv-notes-root p,#nv-notes-root h3,#nv-notes-root h4{margin:0}#nv-notes-root svg,#nv-notes-root img{display:block;vertical-align:middle}" +
        ".night-note-ed img{max-width:100%;height:auto;display:inline-block;vertical-align:bottom;border-radius:6px;cursor:pointer}";
      document.head.appendChild(st);
      const link = document.createElement("link");
      link.rel = "stylesheet"; link.href = new URL("notes-tw.css?v=20261109c", NV_SCRIPT_SRC).href;
      document.head.appendChild(link);
      if (!document.getElementById("nv-pen-css")) { const pc = document.createElement("style"); pc.id = "nv-pen-css"; pc.textContent = ".nv-noscroll{scrollbar-width:none}.nv-noscroll::-webkit-scrollbar{display:none}"; document.head.appendChild(pc); }
      ReactDOM.createRoot(root).render(kind === "pen" ? React.createElement(PenKit) : React.createElement(NotesLayer, { lessonId: id || location.pathname }));
    },
    printCourse(lessons, meta) {
      nvLoadProgress().then((NP) => (NP ? NP.gate() : { role: "" })).then((ctx) => {
        NV_ADMIN = ctx.role === "admin" || ctx.role === "local";
        if (!NV_ADMIN) { document.body.innerHTML = '<div style="max-width:420px;margin:80px auto;text-align:center;font:600 16px system-ui;color:#24242A">Chỉ giáo viên mới in / lưu PDF toàn khoá được.<br><a href="javascript:history.back()" style="color:#6C70DC">← Quay lại</a></div>'; return; }
        openPrintStudio(lessons, meta || {});
      });
    },
    render(lesson) {
      nvEnsureFavicon(); nvInstallPinchFix();
      const style = document.createElement("style");
      style.textContent = ENGINE_CSS + MARK_CSS;
      document.head.appendChild(style);
      if (!document.querySelector("link[data-night-font]")) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.dataset.nightFont = "1";
        link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
        document.head.appendChild(link);
      }
      if (!isZhLesson(lesson)) {
        document.documentElement.classList.add("nv-west");
        const T = NV_COURSE_THEME, c1 = T.p[0], c2 = (T.peach || ["#24242A"])[0];
        const dark = (hex, k) => { const n = parseInt(hex.slice(1), 16); return "#" + [16, 8, 0].map((sh) => Math.round(((n >> sh) & 255) * k).toString(16).padStart(2, "0")).join(""); };
        const rs = document.documentElement.style;
        rs.setProperty("--nv-west-bg", dark(T.p[2], 0.42)); rs.setProperty("--nv-c1", c1); rs.setProperty("--nv-c2", c2);
        const es = document.createElement("style"); es.textContent = EN_CSS.replace(/%40C1/g, encodeURIComponent(c1)).replace(/%40C2/g, encodeURIComponent(c2)); document.head.appendChild(es);
      }
      if (isZhLesson(lesson)) {
        ACCENT = /^zh/.test(lesson.lang || "") ? lesson.lang : "zh-CN";
        document.documentElement.classList.add("nv-china");
        const zs = document.createElement("style"); zs.textContent = ZH_CSS; document.head.appendChild(zs);
        const zf = document.createElement("link"); zf.rel = "stylesheet"; zf.href = "https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@500;700&display=swap"; document.head.appendChild(zf);
        if (TTS_OK) { try { window.speechSynthesis.getVoices(); } catch (e) {} }
      }
      if (lesson.title) document.title = `${lesson.brand || "Night IELTS"} — ${lesson.session ? lesson.session + ": " : ""}${lesson.title}`;
      let root = document.getElementById("root");
      if (!root) {
        root = document.createElement("div");
        root.id = "root";
        document.body.appendChild(root);
      }
      document.body.classList.add("text-slate-800", "antialiased");
      { const ps = document.createElement("style"); ps.textContent = '@media print{html:not(.nv-admin):not(.nv-print) body>*{display:none!important}html:not(.nv-admin):not(.nv-print) body:before{content:"Bài học thuộc bản quyền Night IELTS — chỉ giáo viên được in.";display:block;padding:40px;font:700 18px system-ui}}'; document.head.appendChild(ps); }
      const mount = () => ReactDOM.createRoot(root).render(/* @__PURE__ */ React.createElement(LessonApp, { lesson }));
      nvLoadProgress().then((NP) => {
        if (!NP) return mount();
        return NP.gate().then((ctx) => {
          NV_ADMIN = ctx.role === "admin" || ctx.role === "local";
          document.documentElement.classList.toggle("nv-admin", NV_ADMIN);
          NV_CTX = ctx;
          if ((ctx.offline || !ctx.user) && !NP.LOCAL) return mount();
          return NP.lessonStore(ctx, { courseKey: courseKeyOf(lesson), lessonId: lesson.id, n: parseInt(((location.pathname.match(/buoi-(\d+)/) || [])[1]) || "0", 10), session: lesson.session, title: lesson.title }).then((store) => {
            NVP = store;
            store.onStats((ans) => nvStats(lesson, ans));
            mount();
            nvProgressUI(lesson, store);
          });
        });
      }).catch((e) => { console.warn(e); mount(); });
    }
  };
  /* ---------- Tiến độ: nạp night-progress.js, tính điểm, thanh tiến độ & nút học tiếp ---------- */
  function nvLoadProgress() {
    if (window.NightProgress) return Promise.resolve(window.NightProgress);
    return new Promise((res) => {
      const sc = document.createElement("script");
      sc.src = new URL("night-progress.js?v=" + Date.now().toString(36).slice(0, -3), NV_SCRIPT_SRC).href;
      sc.onload = () => res(window.NightProgress || null);
      sc.onerror = () => res(null);
      document.head.appendChild(sc);
    });
  }
  function nvStats(lesson, ans) {
    let total = 0, done = 0, correct = 0;
    const tabsOf = (s) => (s.sets && s.sets.length ? s.sets : [{ items: s.items || [] }]);
    (lesson.sections || []).forEach((s) => {
      if (s.type === "quiz") tabsOf(s).forEach((g, ti) => {
        const p = ans[s.sets ? s.id + "#" + ti : s.id] || {};
        (g.items || []).forEach((it, i) => { total++; if (p[i] !== undefined) { done++; if (p[i] === it.answer) correct++; } });
      });
      else if (s.type === "odd") { const p = ans[s.id] || {}; tabsOf(s).forEach((g, ti) => (g.items || []).forEach((it, i) => { total++; const v = p[ti + ":" + i]; if (v !== undefined) { done++; if (v === it.a) correct++; } })); }
      else if (s.type === "fill") tabsOf(s).forEach((g, ti) => (g.items || []).forEach((it, i) => { total++; const v = ans[s.id + "#" + ti + ":" + i]; if (v && v.c) { done++; if (v.ok) correct++; } }));
    });
    return { total, done, correct, pct: total ? Math.round((done / total) * 100) : 0, score: done ? Math.round((correct / done) * 100) : 0 };
  }
  function nvWatchUI(lesson, store) {
    const bar = document.createElement("div");
    bar.className = "fixed";
    bar.style.cssText = "left:50%;top:12px;transform:translateX(-50%);z-index:60;background:#24242A;color:#fff;border-radius:999px;padding:8px 8px 8px 14px;font:700 13px 'Plus Jakarta Sans',system-ui,sans-serif;display:flex;align-items:center;gap:10px;box-shadow:0 14px 30px -12px rgba(0,0,0,.55);max-width:calc(100vw - 24px)";
    document.body.appendChild(bar);
    let prevSec = null;
    const ago = (t) => { if (!t) return "chưa làm"; const d = Math.round((Date.now() - t) / 1000); return d < 60 ? d + " giây trước" : d < 3600 ? Math.round(d / 60) + " phút trước" : new Date(t).toLocaleString("vi-VN"); };
    const paint = () => {
      const i = store.info || {}, st = store.stats() || {};
      const sec = (lesson.sections || []).find((x) => x.id === i.lastSection);
      bar.innerHTML = `<span style="width:8px;height:8px;border-radius:50%;background:#34D399;box-shadow:0 0 0 4px rgba(52,211,153,.25)"></span><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">👁 ${(i.name || "Học sinh").replace(/</g, "&lt;")} · ${sec ? "đang ở <b>" + String(sec.nav || sec.title).replace(/</g, "&lt;") + "</b> · " : ""}${st.total ? st.done + "/" + st.total + " câu, đúng " + st.correct + " · " : ""}<span style="opacity:.7">${ago(i.updatedAt)}</span></span>${sec ? '<button type="button" style="border:0;cursor:pointer;background:#34D399;color:#062;border-radius:999px;padding:6px 12px;font:800 12px inherit;font-family:inherit;white-space:nowrap">Đi tới</button>' : ""}`;
      const btn = bar.querySelector("button"); if (btn) btn.onclick = () => { const el = document.getElementById(i.lastSection); if (el) el.scrollIntoView({ behavior: "smooth" }); };
      if (prevSec !== i.lastSection) {
        document.querySelectorAll("section[data-nv-watch]").forEach((el) => { el.removeAttribute("data-nv-watch"); el.style.outline = ""; el.style.outlineOffset = ""; el.style.borderRadius = ""; });
        const el = i.lastSection && document.getElementById(i.lastSection);
        if (el) { el.setAttribute("data-nv-watch", "1"); el.style.outline = "3px dashed #34D399"; el.style.outlineOffset = "10px"; el.style.borderRadius = "24px"; }
        prevSec = i.lastSection;
      }
    };
    paint(); store.onRemote(paint); setInterval(paint, 15000);
  }
  function nvProgressUI(lesson, store) {
    if (store.watch) return nvWatchUI(lesson, store);
    if (!store.track) return;
    const bar = document.createElement("div");
    bar.className = "fixed";
    bar.style.cssText = "left:max(12px,env(safe-area-inset-left,0px));bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:56;background:#24242A;color:#fff;border-radius:999px;padding:7px 12px 7px 10px;font:700 12px 'Plus Jakarta Sans',system-ui,sans-serif;display:flex;align-items:center;gap:8px;box-shadow:0 10px 24px -12px rgba(0,0,0,.5)";
    const paint = () => {
      const st = store.stats() || {};
      if (!st.total) { bar.style.display = "none"; return; }
      bar.style.display = "flex";
      bar.innerHTML = `<span style="width:56px;height:6px;border-radius:9px;background:rgba(255,255,255,.2);overflow:hidden;display:inline-block"><span style="display:block;height:100%;width:${st.pct}%;background:#34D399"></span></span><span>${st.done}/${st.total} câu · đúng ${st.correct}</span>`;
      bar.title = "Tiến độ được lưu tự động — học dở lần sau mở lại vẫn làm tiếp được";
    };
    document.body.appendChild(bar); paint(); store.subscribe(paint);
    /* Ghi nhớ phần đang học */
    let t = 0;
    window.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(() => {
      const secs = Array.from(document.querySelectorAll("section[id]")); let cur = "";
      for (const el of secs) { if (el.getBoundingClientRect().top < window.innerHeight * 0.4) cur = el.id; }
      if (cur) store.setSection(cur);
    }, 600); }, { passive: true });
    /* Nút học tiếp */
    const last = store.lastSection();
    if (last && !location.hash) setTimeout(() => {
      const target = document.getElementById(last); if (!target) return;
      const sec = (lesson.sections || []).find((x) => x.id === last);
      const b = document.createElement("button");
      b.type = "button"; b.className = "fixed";
      b.style.cssText = "left:50%;top:16px;transform:translateX(-50%);z-index:60;border:0;cursor:pointer;background:#24242A;color:#fff;border-radius:999px;padding:10px 16px;font:800 13px 'Plus Jakarta Sans',system-ui,sans-serif;box-shadow:0 14px 30px -12px rgba(0,0,0,.55);max-width:calc(100vw - 24px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      b.textContent = "↩ Học tiếp: " + ((sec && (sec.nav || sec.title)) || "phần đang học");
      b.onclick = () => { target.scrollIntoView({ behavior: "smooth" }); b.remove(); };
      document.body.appendChild(b); setTimeout(() => b.remove(), 12000);
    }, 700);
  }
})();
