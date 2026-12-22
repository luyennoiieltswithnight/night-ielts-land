/* Gom toàn bộ câu tiếng Anh có nút loa trong các khoá học (giaotiep, speaking6, writing, chuyende)
   theo từng buổi -> khoahoc/audio/lessons.json { "giaotiep/buoi-01": { h, t: [câu...] } }.
   GitHub Actions (course-audio.yml) đọc file này, tạo sẵn MP3 (Kokoro) cho 4 giọng us-f, us-m, gb-f, gb-m,
   đăng lên Release "course-audio" và ghi mục lục khoahoc/audio/idx/<khoá>__<buổi>.json cho trình duyệt.
   Chạy: node tools/course-audio/collect.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const DIRS = ['giaotiep', 'speaking6', 'writing', 'chuyende', 'banchat'];
const KEYS = new Set(['example', 'q', 'text', 'sample', 'line', 'word', 'phrase', 'en', 'w', 'words', 'sp', 'job', 'say', 'more', 'pattern', 'a', 'b', 'answer', 'model', 'sentence', 'ex']);
const VI = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
const { norm, clean } = require('./key.js');
let out = new Map();
const LESSONS = {};
function add(t) {
  t = clean(t);
  const vi = (t.match(new RegExp(VI.source, 'gi')) || []).length;   // câu tiếng Anh có tên riêng tiếng Việt (Sài Gòn) vẫn lấy
  if (!t || vi > Math.max(2, t.length * 0.03) || !/[a-z]{2}/i.test(t) || t.length > 600 || /https?:|\.(webp|png|jpg|mp3|html)\b|^\/.*\/$/.test(t)) return;
  const k = norm(t); if (k && !out.has(k)) out.set(k, t);
}
function walk(v, k) {
  if (typeof v === 'string') { if (KEYS.has(k)) add(v); }
  else if (Array.isArray(v)) v.forEach((x) => walk(x, k));
  else if (v && typeof v === 'object') for (const kk in v) walk(v[kk], kk);
}
/* câu "Nói như người bản xứ" trong Góc văn hoá (nằm sẵn trong night-engine.js, hiện ở mọi buổi Giao tiếp) */
const CULTURE_SAY = (() => {
  const e = fs.readFileSync(path.join(ROOT, 'khoahoc', 'night-engine.js'), 'utf8'), b = e.slice(e.indexOf('const EN_CULTURE'), e.indexOf('function CultureCorner'));
  return [...b.matchAll(/say: "([^"]+)"/g)].map((m) => m[1].replace(/…/g, ''));
})();
/* Khoá "Hiểu bản chất": slide NightDeck, chữ có đánh dấu [[cụm|vị trí]] và data-say trong html */
function deck(c) {
  const un = (t) => t.replace(/\[\[(.+?)\|\w+\]\]/g, '$1');
  const go = (v, k) => {
    if (typeof v === 'string') {
      for (const m of v.matchAll(/\[\[(.+?)\|\w+\]\]/g)) add(m[1]);
      for (const m of v.matchAll(/data-say="([^"]+)"/g)) add(m[1].replace(/&#39;/g, "'"));
      if (['phrase', 'ex', 'en', 'say', 'a', 'text', 'steps', 'qs', 'sample'].includes(k)) add(un(v));
    } else if (Array.isArray(v)) v.forEach((x) => go(x, k));
    else if (v && typeof v === 'object') for (const kk in v) go(v[kk], kk);
  };
  go(c, '');
}
let n = 0, bad = [];
for (const d of DIRS) {
  for (const f of fs.readdirSync(path.join(ROOT, 'khoahoc', d)).filter((x) => /\.html$/.test(x)).sort()) {
    const src = fs.readFileSync(path.join(ROOT, 'khoahoc', d, f), 'utf8');
    const blocks = [...src.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    let got = 0;
    const ctx = { NightLesson: { render: (c) => { got++; walk(c, ''); } }, NightDeck: { render: (c) => { got++; deck(c); } }, console: { log() {}, warn() {}, error() {} } };
    ctx.window = ctx; ctx.document = { getElementById: () => null, querySelector: () => null, addEventListener() {}, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }), head: { appendChild() {} }, body: { appendChild() {} } };
    ctx.localStorage = { getItem: () => null, setItem() {} }; ctx.location = { search: '', pathname: '/' }; ctx.addEventListener = () => {}; ctx.setTimeout = () => 0;
    vm.createContext(ctx);
    for (const b of blocks) { try { vm.runInContext(b, ctx, { timeout: 2000 }); } catch (e) {} }
    if (got) { n++; add('Hello! This is how I sound.'); if (d === 'giaotiep') CULTURE_SAY.forEach(add); const t = [...out.values()]; if (t.length) LESSONS[d + '/' + f.replace(/\.html$/, '')] = { h: require('crypto').createHash('sha1').update(JSON.stringify(t)).digest('hex').slice(0, 10), t }; }
    else if (/NightLesson/.test(src)) bad.push(d + '/' + f);
    out = new Map();
  }
}
/* Bộ câu hỏi Speaking (đọc câu hỏi trong speaking.html) — lấy từ Firestore speakingPackages (công khai) */
async function speakingPackages() {
  try {
    const r = await fetch('https://firestore.googleapis.com/v1/projects/night-ielts-land/databases/(default)/documents/speakingPackages?pageSize=300');
    const j = await r.json(); let c = 0;
    for (const d of j.documents || []) {
      const id = d.name.split('/').pop(), qs = (d.fields.questions && d.fields.questions.arrayValue.values) || [];
      out = new Map();
      qs.forEach((v) => { const t = v.mapValue && v.mapValue.fields && v.mapValue.fields.text; if (t && t.stringValue) add(t.stringValue); });
      const t = [...out.values()];
      if (t.length) { LESSONS['sp/' + id] = { h: require('crypto').createHash('sha1').update(JSON.stringify(t)).digest('hex').slice(0, 10), t }; c++; }
    }
    console.log('bộ câu hỏi Speaking:', c);
  } catch (e) { console.log('không đọc được speakingPackages:', e.message); }
}
(async () => {
await speakingPackages();
const all = Object.values(LESSONS).flatMap((x) => x.t);
fs.mkdirSync(path.join(ROOT, 'khoahoc', 'audio'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'khoahoc', 'audio', 'lessons.json'), JSON.stringify(LESSONS));
console.log(`${n} bài · ${all.length} câu · ${all.reduce((a, t) => a + t.length, 0)} ký tự` + (bad.length ? ' · không đọc được: ' + bad.join(', ') : ''));
})();
