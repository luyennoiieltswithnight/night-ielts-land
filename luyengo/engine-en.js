/* Night IELTS — máy luyện nghe-gõ (EN). Tách nguyên văn từ homework/listening-type-generator_2.html, dùng cho luyengo.html.
   Sửa giao diện bài luyện thì sửa ở đây. */
(function(){
var PALETTES = {
  red:    {50:'#fef2f2',100:'#fee2e2',200:'#fecaca',300:'#fca5a5',400:'#f87171',500:'#ef4444',600:'#dc2626',700:'#b91c1c',800:'#991b1b',900:'#7f1d1d'},
  orange: {50:'#fff7ed',100:'#ffedd5',200:'#fed7aa',300:'#fdba74',400:'#fb923c',500:'#f97316',600:'#ea580c',700:'#c2410c',800:'#9a3412',900:'#7c2d12'},
  yellow: {50:'#fffbeb',100:'#fef3c7',200:'#fde68a',300:'#fcd34d',400:'#fbbf24',500:'#f59e0b',600:'#d97706',700:'#b45309',800:'#92400e',900:'#78350f'},
  green:  {50:'#f0fdf4',100:'#dcfce7',200:'#bbf7d0',300:'#86efac',400:'#4ade80',500:'#22c55e',600:'#16a34a',700:'#15803d',800:'#166534',900:'#14532d'},
  blue:   {50:'#f0f9ff',100:'#e0f2fe',200:'#99f6e4',300:'#7dd3fc',400:'#38bdf8',500:'#0ea5e9',600:'#0d9488',700:'#0369a1',800:'#075985',900:'#134e4a'},
  indigo: {50:'#eef2ff',100:'#e0e7ff',200:'#c7d2fe',300:'#a5b4fc',400:'#818cf8',500:'#6366f1',600:'#4f46e5',700:'#4338ca',800:'#3730a3',900:'#312e81'},
  violet: {50:'#faf5ff',100:'#f3e8ff',200:'#e9d5ff',300:'#d8b4fe',400:'#c084fc',500:'#a855f7',600:'#9333ea',700:'#7e22ce',800:'#6b21a8',900:'#581c87'}
};
var LESSON_TEMPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
<script src="/tts-pref.js?v=10"></script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>Listening Type Practice</title>
<link rel="stylesheet" href="/luyengo/tw.css?v=20261110" onerror="var s=document.createElement('script');s.src='https://cdn.tailwindcss.com';document.head.appendChild(s)"><style>:root{%%PRIMARY_VARS%%}</style>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}html,body{margin:0;background:#f7fffc;color:#1e293b;font-family:'Plus Jakarta Sans',sans-serif;overscroll-behavior-y:none;}
button,input,select,textarea{font-family:'Plus Jakarta Sans',sans-serif;outline:none;}
.fade{animation:fade .3s ease both}@keyframes fade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.glass{background:rgba(255,255,255,.85);backdrop-filter:blur(16px)}
#fireworks{position:fixed;inset:0;pointer-events:none;z-index:90;overflow:hidden}.spark{position:absolute;width:7px;height:7px;border-radius:50%;animation:burst 1.05s ease-out forwards}@keyframes burst{0%{transform:translate(0,0) scale(.5);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
.char-box{display:inline-block;min-width:0.8em;border-bottom:3px solid transparent;text-align:center;margin:0 2px;transition:all .15s ease-in-out;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace;font-size:1.15em;}
.char-untyped{color:#cbd5e1;border-bottom:3px solid %%CHAR_UNTYPED_BORDER%%;}
.char-masked{color:#cbd5e1;}
.char-typed{color:%%CHAR_TYPED_COLOR%%;border-bottom:3px solid %%CHAR_TYPED_BORDER%%;transform:translateY(-2px);}
.char-error{color:#fff;background-color:#ef4444;border-radius:6px;border-bottom:3px solid #b91c1c;transform:translateY(-2px);box-shadow:0 4px 10px rgba(239,68,68,.3);animation:shake .3s ease-in-out;}
.char-hint{color:#d97706;background-color:#fef3c7;border-radius:6px;font-weight:800;border-bottom:3px solid transparent;transform:translateY(-2px);box-shadow:0 4px 10px rgba(251,191,36,.15);opacity:.8;}
@keyframes shake{0%,100%{transform:translateX(0) translateY(-2px);}25%{transform:translateX(-4px) translateY(-2px);}75%{transform:translateX(4px) translateY(-2px);}}
</style>
</head>
<body class="bg-primary-50 text-slate-800 antialiased">
<div id="app"></div><div id="fireworks"></div>
<script type="application/json" id="lesson-data">%%LESSON_DATA_JSON%%<\/script>
<script>
var DATA = JSON.parse(document.getElementById('lesson-data').textContent);
var TITLE = DATA.title || 'Listening Type Practice';
var ITEMS = DATA.items || [];

var voices = [];
var audioCtx = null;
var selectedVoiceName = null;

var state = {
  viewMode: 'cards',
  practiceType: 'phrase',
  practiceIndex: 0,
  input: '',
  revealed: false,
  completed: false,
  hintActive: false,
  hintEndIndex: -1,
  errorIndex: -1
};

function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function attrJson(v){ return esc(JSON.stringify(v)); }

var ICON_VOLUME = '<svg class="w-full h-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 10v4h4l5 4V6l-5 4z"/><path d="M17 9.5a4 4 0 0 1 0 5M19.5 7a7.5 7.5 0 0 1 0 10"/></svg>';
var ICON_KEYBOARD = '<svg class="w-full h-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M6 9h1M10 9h1M14 9h1M18 9h1M6 13h1M10 13h1M14 13h4M7 16h10"/></svg>';
var ICON_PLAY = '<svg class="w-full h-full" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
var ICON_ROTATE = '<svg class="w-full h-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 11a8 8 0 0 0-13.7-4L4 9"/><path d="M4 5v4h4"/><path d="M4 13a8 8 0 0 0 13.7 4L20 15"/><path d="M20 19v-4h-4"/></svg>';
var ICON_TURTLE = '<svg class="w-full h-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 14.5c0-3 2.2-5.5 5.2-5.5h1.3c2.4 0 4.3 1.8 4.3 4.1 0 2.5-2.1 4.4-4.7 4.4H10c-2 0-3.5-1.2-3.5-3z"/><path d="M8 13H5.5c-1.1 0-2-.9-2-2s.9-2 2-2h1.2M8 18.5l-1 2M12 18.5v2M17 17.8l1.2 1.8M18.3 11.3c.8-.8 1.8-1.2 2.7-.9"/></svg>';

// ---------------- AUDIO ----------------
var audioUnlocked = false;
function unlockAudio(){
  if(audioUnlocked) return;
  audioUnlocked = true;
  if('speechSynthesis' in window){
    var dummy = new SpeechSynthesisUtterance(' ');
    dummy.volume = 0;
    window.speechSynthesis.speak(dummy);
  }
  if(!audioCtx && (window.AudioContext || window.webkitAudioContext)) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
document.addEventListener('touchstart', unlockAudio, {once:true});
document.addEventListener('click', unlockAudio, {once:true});

function englishVoices(){ return voices.filter(function(v){ return /en(-|_)/i.test(v.lang); }); }

function loadVoices(){
  voices = speechSynthesis.getVoices() || [];
  var s = document.getElementById('voiceSelect');
  if(!s) return;
  var vs = englishVoices();
  s.innerHTML = vs.length ? vs.map(function(v){ return '<option value="' + esc(v.name) + '">' + esc(v.name) + ' (' + esc(v.lang) + ')</option>'; }).join('') : '<option>System Voice</option>';
  var best = vs.find(function(v){ return v.name === selectedVoiceName; }) ||
             vs.find(function(v){ return v.name.indexOf('Google US English') !== -1; }) ||
             vs.find(function(v){ return v.lang === 'en-US'; }) || vs[0];
  if(best){ s.value = best.name; if(!selectedVoiceName) selectedVoiceName = best.name; }
}
if('speechSynthesis' in window){
  speechSynthesis.onvoiceschanged = loadVoices;
  setTimeout(loadVoices, 250);
}

function updateVoice(name){ selectedVoiceName = name; previewVoice(); }
function previewVoice(){ speak('The sport grew in popularity after it became legal.', 1); }

function speak(text, rate){
  rate = rate || 1;
  if(!('speechSynthesis' in window) || !text) return;
  var synth = window.speechSynthesis;
  synth.cancel();
  setTimeout(function(){
    try{
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'en-GB'; u.rate = rate; u.pitch = 1; u.volume = 1;
      var selEl = document.getElementById('voiceSelect');
      var selected = selEl ? selEl.value : null;
      var v = voices.find(function(x){ return x.name === selectedVoiceName; }) ||
              voices.find(function(x){ return x.name === selected; }) ||
              englishVoices().find(function(x){ return /^en(-|_)/i.test(x.lang); }) || voices[0];
      if(v) u.voice = v;
      u.onerror = function(){};
      synth.speak(u);
    }catch(e){}
  }, 80);
}

function ac(){
  if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if(audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function beep(freq, d, vol, type){
  d = d || 0.06; vol = vol || 0.03; type = type || 'sine';
  try{
    var c = ac(), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + d);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + d);
  }catch(e){}
}
function completeSound(){ [523,659,784,988].forEach(function(f,i){ setTimeout(function(){ beep(f,0.15,0.05); }, i*80); }); }
function errorSound(){ beep(150, 0.15, 0.05, 'sawtooth'); }
function fireworks(){
  var r = document.getElementById('practiceBurst') || document.getElementById('fireworks');
  if(!r) return;
  r.innerHTML = '';
  for(var i=0;i<44;i++){
    var s = document.createElement('span');
    var a = Math.random()*Math.PI*2, rad = 80+Math.random()*180;
    s.className = 'spark';
    s.style.left = (42+Math.random()*16)+'%';
    s.style.top = (32+Math.random()*24)+'%';
    s.style.background = (%%SPARK_COLORS_JSON%%)[i%5];
    s.style.setProperty('--dx', Math.cos(a)*rad+'px');
    s.style.setProperty('--dy', Math.sin(a)*rad+'px');
    r.appendChild(s);
  }
  setTimeout(function(){ r.innerHTML=''; }, 1200);
}

// ---------------- TYPING ENGINE ----------------
function current(){
  var item = ITEMS[state.practiceIndex] || ITEMS[0] || {phrase:'',meaningVi:'',sentence:'',sentenceVi:''};
  var isPhrase = state.practiceType === 'phrase';
  return {
    target: isPhrase ? item.phrase : item.sentence,
    promptVi: isPhrase ? item.meaningVi : (item.sentenceVi || item.meaningVi),
    audioText: isPhrase ? item.phrase : item.sentence,
    kind: isPhrase ? 'PHRASE' : 'SENTENCE',
    word: item.phrase || '', pos: item.pos || ''
  };
}
/* ---------- TỪ LOẠI (09/12): danh từ / động từ / tính từ… hiện cạnh nghĩa của từ ----------
   Có sẵn trong dữ liệu bài (pos) thì dùng; không có thì tra từ điển miễn phí (dictionaryapi.dev),
   chọn nghĩa hợp với phần nghĩa tiếng Việt (sự / việc… = danh từ, một cách… = trạng từ), lưu lại máy cho lần sau. */
var POS_VI = { noun: 'danh từ (n)', verb: 'động từ (v)', adjective: 'tính từ (adj)', adverb: 'trạng từ (adv)', preposition: 'giới từ (prep)', conjunction: 'liên từ (conj)', pronoun: 'đại từ (pron)', interjection: 'thán từ', determiner: 'từ hạn định', phrase: 'cụm từ' };
function normPos(p){
  p = String(p||'').toLowerCase().replace(/[()\\[\\].]/g,' ').trim();
  if(!p) return '';
  var parts = p.split(/\\s*[\\/,;]\\s*|\\s+or\\s+/).filter(Boolean), out = [];
  parts.forEach(function(x){
    var k = /^(n|noun|danh)/.test(x) ? 'noun' : /^(v|verb|động|dong)/.test(x) ? 'verb' : /^(adj|adjective|tính|tinh)/.test(x) ? 'adjective' : /^(adv|adverb|trạng|trang|phó)/.test(x) ? 'adverb' : /^(prep|preposition|giới)/.test(x) ? 'preposition' : /^(conj|conjunction|liên)/.test(x) ? 'conjunction' : /^(pron|pronoun|đại)/.test(x) ? 'pronoun' : /^(phr|phrase|cụm|idiom|collocation)/.test(x) ? 'phrase' : '';
    if(k && out.indexOf(k)<0) out.push(k);
  });
  return out.map(function(k){ return POS_VI[k]; }).join(' / ') || String(p);
}
function hintPos(vi){
  vi = String(vi||'').toLowerCase().trim();
  if(/^(một cách|1 cách)/.test(vi)) return 'adverb';
  if(/^(sự|việc|người|nỗi|niềm|cái|cuộc|nhà|bệnh|ngành|môn|khoản|lòng|chuyến|buổi|thói quen|kỳ|mức|tình trạng|quá trình|hệ thống|vật|đồ|nơi|khu)\\s/.test(vi)) return 'noun';
  if(/^(có tính|mang tính|thuộc về|đầy|giàu|rất|hơi|khá)\\s/.test(vi)) return 'adjective';
  if(/^(làm cho|làm|khiến|giúp|tạo|đưa|đạt|tăng|giảm|bị|được)\\s/.test(vi)) return 'verb';
  return '';
}
var POS_COLOR = { noun: '#2563EB', verb: '#DC2626', adjective: '#16A34A', adverb: '#9333EA', preposition: '#EA580C', conjunction: '#0891B2', pronoun: '#DB2777', interjection: '#CA8A04', determiner: '#4F46E5', phrase: '#64748B' };
function posKey(label){ for(var k in POS_VI){ if(POS_VI[k]===label || k===label) return k; } return ''; }
function posTag(label){
  return String(label||'').split(' / ').filter(Boolean).map(function(l){
    var col = POS_COLOR[posKey(l)] || '#64748B';
    return '<span style="display:inline-block;margin:0 4px 6px;padding:4px 12px;border-radius:999px;background:' + col + ';color:#fff;font-size:13px;font-weight:800;letter-spacing:.02em;line-height:1.2;box-shadow:0 2px 8px ' + col + '55">' + esc(l) + '</span>';
  }).join('');
}
/* Loại từ trên từng chữ trong ô gõ (09/12): gõ tới chữ nào thì hiện loại từ của chữ đó, mỗi loại một màu */
var POS_SHORT = { noun:'n', verb:'v', adjective:'adj', adverb:'adv', preposition:'prep', conjunction:'conj', pronoun:'pron', determiner:'det', interjection:'interj' };
var FUNC_POS = {};
(function(){
  var add = function(k, ws){ ws.split(' ').forEach(function(w){ FUNC_POS[w] = k; }); };
  add('determiner','the a an this that these those my your his her its our their some any every each no another such');
  add('preposition','in on at into onto of for with from by about over under between among through during without within against towards toward across after before behind beyond upon like despite throughout');
  add('conjunction','and but or so because although though while if when unless whereas nor yet whether');
  add('pronoun','i you he she it we they me him us them myself yourself himself herself itself ourselves themselves someone everyone anyone something everything anything nothing');
  add('verb','is am are was were be been being have has had do does did can could will would should must may might shall');
  add('adverb','not very really too also just often always never sometimes quite rather already still even');
})();
var WPOS = {}, WPOS_WAIT = {};
function sufPos(w){
  if(/(tion|sion|ment|ness|ism|ity|ance|ence|ship|hood|dom)s?$/.test(w)) return 'noun';
  if(/ly$/.test(w) && w.length > 4) return 'adverb';
  if(/(ful|ous|ive|able|ible|less|ish|ical)$/.test(w)) return 'adjective';
  if(/(ize|ise|ify)$/.test(w)) return 'verb';
  return '';
}
function wordPos(raw, c){
  var w = String(raw||'').toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g,'');
  if(!w || !/^[a-z][a-z'-]*$/.test(w) || w === 'to') return '';
  if(FUNC_POS[w]) return FUNC_POS[w];
  if(c && c.pos && String(c.word||'').trim().toLowerCase() === w){ var k0 = String(c.pos).toLowerCase(); for(var k in POS_SHORT){ if(k0.indexOf(k)===0 || k0===POS_SHORT[k] || k0.indexOf(POS_SHORT[k]+' ')===0) return k; } }
  if(WPOS[w] !== undefined) return WPOS[w];
  var pick = function(list){ var sp = sufPos(w); return (sp && (!list.length || list.indexOf(sp)>=0)) ? sp : (list[0] || sp || ''); };
  var hit = null; try { hit = JSON.parse(localStorage.getItem('ltPos:' + w) || 'null'); } catch(e){}
  if(hit){ WPOS[w] = pick(hit); return WPOS[w]; }
  if(!WPOS_WAIT[w]){
    WPOS_WAIT[w] = 1;
    fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w)).then(function(r){ return r.ok ? r.json() : []; }).then(function(d){
      var list = [];
      (Array.isArray(d)?d:[]).forEach(function(en){ (en.meanings||[]).forEach(function(m){ var p=String(m.partOfSpeech||'').toLowerCase(); if(POS_SHORT[p] && list.indexOf(p)<0) list.push(p); }); });
      try { localStorage.setItem('ltPos:' + w, JSON.stringify(list)); } catch(e){}
      WPOS[w] = pick(list);
      if(state.viewMode === 'type' && WPOS[w]) updateTyping();
    }).catch(function(){ WPOS[w] = sufPos(w); if(state.viewMode === 'type' && WPOS[w]) updateTyping(); });
  }
  return sufPos(w);
}
function wordPosLabel(k, show){
  var col = POS_COLOR[k] || '#64748B';
  return '<span title="' + esc(POS_VI[k]||'') + '" style="display:block;height:18px;margin:0 auto 2px;padding:0 7px;border-radius:6px;background:' + col + ';color:#fff;font:800 11px/18px Plus Jakarta Sans,system-ui,sans-serif;letter-spacing:.03em;visibility:' + (k && show ? 'visible' : 'hidden') + '">' + (k ? esc(POS_SHORT[k]||'') : '&nbsp;') + '</span>';
}
function fillPos(){
  var el = document.getElementById('ltPos'); if(!el) return;
  var c = current(); if(c.kind!=='PHRASE') return;
  if(c.pos){ el.innerHTML = posTag(normPos(c.pos)); return; }
  var w = String(c.word||'').trim();
  if(!/^[A-Za-z][A-Za-z'-]*$/.test(w)){ if(/\\s/.test(w)) el.innerHTML = posTag(POS_VI.phrase); return; }
  var key = 'ltPos:' + w.toLowerCase(), hit = null;
  try { hit = JSON.parse(localStorage.getItem(key) || 'null'); } catch(e){}
  var show = function(list){
    if(!list || !list.length) return;
    var h = hintPos(c.promptVi), pick = (h && list.indexOf(h)>=0) ? [h] : list.slice(0,2);
    var e2 = document.getElementById('ltPos'); if(e2 && current().word===c.word) e2.innerHTML = posTag(pick.map(function(k){ return POS_VI[k]||k; }).join(' / '));
  };
  if(hit) return show(hit);
  fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w.toLowerCase())).then(function(r){ return r.ok ? r.json() : []; }).then(function(d){
    var list = [];
    (Array.isArray(d)?d:[]).forEach(function(en){ (en.meanings||[]).forEach(function(m){ var p=String(m.partOfSpeech||'').toLowerCase(); if(POS_VI[p] && list.indexOf(p)<0) list.push(p); }); });
    try { localStorage.setItem(key, JSON.stringify(list)); } catch(e){}
    show(list);
  }).catch(function(){});
}
function normalizeSpaces(str){
  return String(str==null?'':str)
    .replace(/[\\u2018\\u2019\\u201A\\u201B\\u2032\\u02BC\\uFF07\\u00B4\\u0060]/g, "'")
    .replace(/[\\u201C\\u201D\\u201E\\u201F\\u2033\\uFF02]/g, '"')
    .replace(/[\\s\\u00A0]+/g, ' ');
}
// So sánh 1 ký tự: không phân biệt hoa/thường và BỎ QUA dấu thanh do bàn phím tự ghép
// (vd Windows US-International: gõ ' rồi e thành é -> vẫn tính là e).
function foldChar(ch){
  return String(ch||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();
}
// CHỈ GÕ CHỮ CÁI + SỐ. Dấu ' , . ? ! - và khoảng cách đều HIỆN SẴN, tự điền — học sinh
// gõ hay không gõ mấy ký tự đó cũng không sao (gõ vào thì bị bỏ qua).
// Lý do: dấu ' / dấu câu trên Windows (US-International, Unikey) và bàn phím điện thoại
// hay bị đổi thành ký tự khác hoặc làm kẹt ô gõ.
var __alnumRe;
try{ __alnumRe = new RegExp('[\\\\p{L}\\\\p{N}]','u'); }catch(_){ __alnumRe = /[A-Za-z0-9À-ɏḀ-ỿ]/; }
function isAlnum(ch){ return !!ch && __alnumRe.test(ch); }
function lettersOnly(str){
  var out=''; str=String(str||'');
  for(var i=0;i<str.length;i++){ if(isAlnum(str[i])) out+=str[i]; }
  return out;
}
// Trả về { text: phần đã gõ đúng (lấy theo đáp án, kèm dấu câu/khoảng cách tự điền),
//          keep: số chữ cái gõ đúng, errIdx: vị trí sai đầu tiên hoặc -1 }
function alignTyped(typedRaw, targetStr){
  var typed = lettersOnly(typedRaw);
  var j = 0, k = 0;
  // nhảy qua dấu câu ở đầu (vd “Hello...)
  while(j < targetStr.length && !isAlnum(targetStr[j])) j++;
  for(k=0;k<typed.length;k++){
    if(j >= targetStr.length) return { text: targetStr, keep: k, errIdx: -1 };
    if(foldChar(typed[k]) !== foldChar(targetStr[j])){
      return { text: targetStr.substring(0, k===0 ? 0 : j), keep: k, errIdx: j };
    }
    j++;
    // tự điền dấu câu / khoảng cách phía sau chữ vừa gõ đúng
    while(j < targetStr.length && !isAlnum(targetStr[j])) j++;
  }
  if(k === 0) return { text: '', keep: 0, errIdx: -1 };
  return { text: targetStr.substring(0, j), keep: k, errIdx: -1 };
}

// Bàn phím điện thoại (Gboard...) và bộ gõ Windows gửi chữ qua "composition" (chữ đang gõ dở,
// có gạch chân). KHÔNG được ghi đè ô input trong lúc đó (sẽ làm kẹt/nhảy chữ), nhưng vẫn phải
// chấm điểm ngay từng ký tự, và nếu gõ sai thì chủ động kết thúc composition rồi mới cắt bớt.
var __isComposingNow = false;
function handleCompositionStart(){ __isComposingNow = true; }
function handleCompositionEnd(e){
  __isComposingNow = false;
  processTypedValue(e.target, false);
}
function handleKeyInput(e){
  processTypedValue(e.target, !!(e.isComposing || __isComposingNow));
}
function forceEndComposition(inputEl){
  // blur rồi focus lại = trình duyệt chốt chữ đang gõ dở -> compositionend -> xử lý lại
  try{ inputEl.blur(); }catch(_){}
  __isComposingNow = false;
  setTimeout(function(){
    processTypedValue(inputEl, false);
    if(!state.completed && !state.revealed){ try{ inputEl.focus(); }catch(_){} }
  }, 0);
}
function processTypedValue(inputEl, composing){
  if(state.completed || state.revealed) return;
  if(composing) __isComposingNow = true;
  var c = current();
  var targetStr = normalizeSpaces(c.target);
  var r = alignTyped(normalizeSpaces(inputEl.value), targetStr);
  var good = r.text;
  var prevLen = (state.input||'').length;

  if(r.errIdx !== -1){
    if(composing){ forceEndComposition(inputEl); return; }
    errorSound();
    inputEl.value = lettersOnly(inputEl.value).substring(0, r.keep);
    state.input = good;
    state.errorIndex = r.errIdx;
    updateTyping();
    clearTimeout(window.errorTimer);
    window.errorTimer = setTimeout(function(){ state.errorIndex = -1; updateTyping(); }, 350);
    return;
  }
  if(good.length > prevLen) state.errorIndex = -1; // giữ ô đỏ tới hết 350ms nếu vừa gõ sai
  state.input = good;
  // chỉ đồng bộ lại ô input (vd để chèn dấu ' tự điền) khi KHÔNG đang composition
  if(!composing){ var lo = lettersOnly(inputEl.value); if(inputEl.value !== lo) inputEl.value = lo; }
  if(state.hintActive && good.length >= state.hintEndIndex) state.hintActive = false;
  if(good.length > prevLen) beep(620+Math.min(good.length,12)*24, 0.055, 0.022);

  if(good.length === targetStr.length){
    if(composing){ try{ inputEl.blur(); }catch(_){} __isComposingNow = false; }
    state.completed = true; state.revealed = true; state.input = targetStr; inputEl.value = c.target;
    completeSound();
    setTimeout(fireworks, 60);
  }
  updateTyping();
}

function giveHint(){
  if(state.completed || state.revealed) return;
  var c = current();
  var targetStr = normalizeSpaces(c.target);
  if(state.input.length < targetStr.length){
    var startIdx = state.input.length;
    if(targetStr[startIdx] === ' ') startIdx++;
    var nextSpace = targetStr.indexOf(' ', startIdx);
    if(nextSpace === -1) nextSpace = targetStr.length;
    state.hintActive = true; state.hintEndIndex = nextSpace;
    updateTyping();
    setTimeout(function(){ var el=document.getElementById('hiddenInput'); if(el) el.focus(); }, 50);
  }
}

function updateTyping(){
  var c = current();
  var targetStr = normalizeSpaces(c.target);
  var typedStr = state.input;
  var totalLetters = targetStr.length;

  var visualBox = document.getElementById('visualInputBox');
  if(visualBox){
    var html = '', wStart = -1;
    for(var i=0;i<targetStr.length;i++){
      if(targetStr[i] !== ' ' && wStart < 0){
        wStart = i; var wEnd = targetStr.indexOf(' ', i); if(wEnd < 0) wEnd = targetStr.length;
        var wk = wordPos(targetStr.slice(i, wEnd), c);
        var wShow = state.revealed || state.completed || typedStr.length > i || (state.hintActive && state.hintEndIndex > i);
        html += '<span style="display:inline-flex;flex-direction:column;align-items:center">' + wordPosLabel(wk, wShow) + '<span style="display:inline-flex">';
      }
      if(targetStr[i] === ' ' && wStart >= 0){ html += '</span></span>'; wStart = -1; }
      var actualChar = targetStr[i];
      var isSpace = actualChar === ' ';
      var displayChar = isSpace ? '&nbsp;' : '*';
      if(i < typedStr.length){
        html += '<span class="char-box char-typed">' + (isSpace ? '&nbsp;' : esc(typedStr[i])) + '</span>';
      }else if(i === state.errorIndex){
        html += '<span class="char-box char-error">' + (isSpace ? '&nbsp;' : esc(actualChar)) + '</span>';
      }else if(state.hintActive && i >= typedStr.length && i < state.hintEndIndex){
        html += '<span class="char-box char-hint">' + esc(actualChar) + '</span>';
      }else{
        if(state.revealed || state.completed){
          html += '<span class="char-box char-untyped" style="border-bottom-color: transparent;">' + (isSpace ? '&nbsp;' : esc(actualChar)) + '</span>';
        }else{
          if(isSpace || isAlnum(actualChar)){
            html += '<span class="char-box char-untyped"><span class="char-masked">' + displayChar + '</span></span>';
          }else{
            // dấu ' , . ? ! ... hiện sẵn, học sinh không cần gõ
            html += '<span class="char-box char-typed" style="border-bottom-color:transparent;opacity:.75">' + esc(actualChar) + '</span>';
          }
        }
      }
    }
    if(wStart >= 0) html += '</span></span>';
    visualBox.innerHTML = html;
  }

  var progressBar = document.getElementById('purpleProgressBar');
  if(progressBar){
    var percentage = totalLetters ? (typedStr.length/totalLetters)*100 : 0;
    progressBar.style.width = percentage + '%';
    if(state.completed){ progressBar.classList.remove('bg-primary-500'); progressBar.classList.add('bg-emerald-500'); }
    else{ progressBar.classList.remove('bg-emerald-500'); progressBar.classList.add('bg-primary-500'); }
  }

  var wrapper = document.getElementById('inputWrapper');
  if(wrapper){
    if(state.completed) wrapper.className = 'relative w-full max-w-3xl mx-auto mt-8 bg-emerald-50 border-2 border-emerald-200 rounded-2xl shadow-[0_10px_30px_rgba(16,185,129,0.1)] text-emerald-800 cursor-text overflow-hidden transition-all duration-300';
    else if(state.revealed) wrapper.className = 'relative w-full max-w-3xl mx-auto mt-8 bg-white border-2 border-slate-200 rounded-2xl shadow-card cursor-text overflow-hidden transition-all duration-300';
    else wrapper.className = 'relative w-full max-w-3xl mx-auto mt-8 bg-white border-2 border-primary-100 rounded-2xl shadow-card cursor-text focus-within:border-primary-400 focus-within:shadow-[0_10px_30px_rgba(139,92,246,0.15)] transition-all duration-300 overflow-hidden group';
  }

  var hiddenInp = document.getElementById('hiddenInput');
  if(hiddenInp){
    // KHÔNG ghi đè ô gõ khi bàn phím đang gõ dở (composition) — ghi đè lúc đó làm kẹt Gboard/Unikey
    if(!__isComposingNow){
      var want = (state.completed || state.revealed) ? state.input : lettersOnly(state.input);
      if(hiddenInp.value !== want) hiddenInp.value = want;
    }
    hiddenInp.disabled = state.completed || state.revealed;
  }

  var fb = document.getElementById('typingFeedback');
  if(fb){
    if(state.completed) fb.innerHTML = '<span class="text-emerald-600 font-extrabold">&#10003; Xuất sắc!</span>';
    else if(state.revealed) fb.innerHTML = '<span class="text-slate-500 font-bold">Đáp án đã hiện. Nghe lại và ôn tập.</span>';
    else fb.innerHTML = '<span class="text-primary-600/80 font-bold tracking-widest text-[10px] uppercase">Nghe rồi gõ lại chính xác</span>';
  }
}

// ---------------- NAVIGATION ----------------
function mainScroll(){ var m = document.querySelector('main'); return m ? m.scrollTop : 0; }
function setViewMode(m){
  var y = mainScroll();
  state.viewMode = m;
  if(m === 'type'){
    state.practiceIndex = 0; state.practiceType = 'phrase'; state.input=''; state.revealed=false; state.completed=false; state.hintActive=false; state.hintEndIndex=-1; state.errorIndex=-1;
  }
  render(y);
  if(m === 'type'){ speak(current().audioText, 1); setTimeout(function(){ var el=document.getElementById('hiddenInput'); if(el) el.focus(); }, 120); }
}
function goCards(){ setViewMode('cards'); }
function goType(){ setViewMode('type'); }

function changeType(t){
  var y = mainScroll();
  state.practiceType = t; state.practiceIndex = 0; state.input=''; state.revealed=false; state.completed=false; state.hintActive=false; state.hintEndIndex=-1; state.errorIndex=-1;
  render(y);
  speak(current().audioText, 1);
  setTimeout(function(){ var el=document.getElementById('hiddenInput'); if(el) el.focus(); }, 120);
}
function setPhraseMode(){ changeType('phrase'); }
function setSentenceMode(){ changeType('sentence'); }

function next(){
  var y = mainScroll();
  state.practiceIndex = (state.practiceIndex+1) % ITEMS.length;
  state.input=''; state.revealed=false; state.completed=false; state.hintActive=false; state.hintEndIndex=-1; state.errorIndex=-1;
  render(y); speak(current().audioText,1);
  setTimeout(function(){ var el=document.getElementById('hiddenInput'); if(el) el.focus(); }, 120);
}
window.addEventListener('keyup',function(e){ /* gõ đúng (hoặc đã xem đáp án) rồi bấm Enter -> qua câu tiếp */ if(e.key!=='Enter'&&e.keyCode!==13)return; if(e.isComposing)return; var t=e.target; if(t&&t.id!=='hiddenInput'&&/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(t.tagName))return; if(typeof state==='undefined'||!(state.completed||state.revealed))return; if(!document.getElementById('hiddenInput'))return; if(window.__nvEnterAt&&Date.now()-window.__nvEnterAt<300)return; window.__nvEnterAt=Date.now(); next(); });
(function(){ /* giữ Cmd + Shift (Mac) hoặc Ctrl + Shift (Windows) rồi thả ra -> nghe lại câu đang làm */ var on=false,other=false; window.addEventListener('keydown',function(e){ var mod=e.key==='Meta'||e.key==='Control'||e.key==='Shift'; if(!mod){ other=true; on=false; return; } if((e.metaKey||e.ctrlKey)&&e.shiftKey){ if(!on){ on=Date.now(); other=false; } } },true); window.addEventListener('keyup',function(e){ if(!on)return; if(e.key!=='Meta'&&e.key!=='Control'&&e.key!=='Shift')return; var held=Date.now()-on; on=false; if(other||held>700)return; if(typeof current!=='function'||typeof speak!=='function'||!document.getElementById('hiddenInput'))return; var c=current(); if(!c||!c.audioText)return; speak(c.audioText,1); setTimeout(function(){ var el=document.getElementById('hiddenInput'); if(el) el.focus(); },50); },true); window.addEventListener('blur',function(){ on=false; }); })();
function prev(){
  var y = mainScroll();
  state.practiceIndex = (state.practiceIndex-1+ITEMS.length) % ITEMS.length;
  state.input=''; state.revealed=false; state.completed=false; state.hintActive=false; state.hintEndIndex=-1; state.errorIndex=-1;
  render(y); speak(current().audioText,1);
  setTimeout(function(){ var el=document.getElementById('hiddenInput'); if(el) el.focus(); }, 120);
}
function retryItem(){
  state.input=''; state.revealed=false; state.completed=false; state.hintActive=false; state.hintEndIndex=-1; state.errorIndex=-1;
  updateTyping();
  setTimeout(function(){ var el=document.getElementById('hiddenInput'); if(el) el.focus(); }, 50);
}
function reveal(){
  state.revealed = true; state.completed = false; state.input = current().target; state.hintActive=false; state.errorIndex=-1;
  updateTyping();
}

// ---------------- RENDER ----------------
function header(){
  return '<header class="sticky top-0 z-30 glass border-b border-primary-50 px-5 md:px-8 py-4 flex flex-wrap items-center justify-between gap-3">' +
    '<div>' +
      '<div class="text-[9px] font-extrabold tracking-widest text-primary-500 uppercase">NIGHT IELTS &middot; LISTENING TYPE</div>' +
      '<h1 class="text-lg md:text-xl font-extrabold text-slate-800 mt-0.5">' + esc(TITLE) + '</h1>' +
    '</div>' +
    '<div class="flex items-center gap-2 flex-wrap">' +
      '<span class="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider hidden sm:inline">Voice</span>' +
      '<select id="voiceSelect" onchange="updateVoice(this.value)" class="max-w-[170px] md:max-w-[220px] text-xs font-bold text-primary-700 border border-primary-200 rounded-xl px-3 py-2 bg-primary-50/50 hover:bg-primary-50 transition outline-none cursor-pointer"></select>' +
      '<button onclick="previewVoice()" class="text-[10px] font-extrabold uppercase tracking-wider bg-primary-100 text-primary-700 px-3 py-2 rounded-xl hover:bg-primary-200 transition">Nghe thử</button>' +
    '</div>' +
  '</header>';
}

function cardsView(){
  var cards = ITEMS.map(function(item){
    return '<article class="bg-white border border-primary-100/50 rounded-[26px] p-6 hover:-translate-y-1 hover:shadow-card transition-all">' +
      '<div class="flex justify-between items-center mb-4">' +
        '<span class="text-[9px] font-extrabold px-3 py-1.5 rounded-xl uppercase tracking-widest border bg-purple-100 text-purple-700 border-purple-200">CHUNK</span>' +
        '<button onclick="speak(' + attrJson(item.phrase) + ',1)" class="w-10 h-10 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center">' + ICON_VOLUME + '</button>' +
      '</div>' +
      '<div class="text-[21px] font-extrabold text-slate-800 leading-tight">' + esc(item.phrase) + '</div>' +
      '<div class="text-[13px] font-bold text-slate-500 mt-2">' + esc(item.meaningVi) + '</div>' +
      '<div class="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-100">' +
        '<div class="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-2">CÂU VÍ DỤ</div>' +
        '<div class="text-sm font-semibold text-slate-700 leading-relaxed">' + esc(item.sentence) + '</div>' +
        '<button onclick="speak(' + attrJson(item.sentence) + ',1)" class="mt-3 text-xs font-extrabold text-primary-600">🔊 Nghe</button>' +
      '</div>' +
    '</article>';
  }).join('');

  return '<div class="space-y-7 fade">' +
    '<div class="flex flex-col md:flex-row md:items-end justify-between gap-4">' +
      '<div>' +
        '<div class="text-[10px] font-extrabold tracking-widest text-primary-500 uppercase">TỪ VỰNG &amp; CÂU</div>' +
        '<h2 class="text-3xl font-extrabold text-slate-800 mt-1.5">Danh sách học</h2>' +
        '<p class="text-sm font-medium text-slate-500 mt-2">' + ITEMS.length + ' mục &middot; Nghe trước, rồi bấm bắt đầu để luyện gõ.</p>' +
      '</div>' +
      '<button onclick="goType()" class="px-8 py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold shadow-[0_8px_20px_rgba(15,23,42,0.3)] transition-all flex items-center gap-3"><span class="w-5 h-5">' + ICON_KEYBOARD + '</span> BẮT ĐẦU LISTENING TYPE</button>' +
    '</div>' +
    '<div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">' + cards + '</div>' +
  '</div>';
}

function typeView(){
  if(!ITEMS.length) return '<div class="p-12 text-center text-slate-400">Chưa có dữ liệu.</div>';
  var c = current();
  var list = ITEMS;

  return '<div class="space-y-6 fade max-w-[1100px] mx-auto">' +
    '<div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4">' +
      '<div>' +
        '<button onclick="goCards()" class="text-xs font-extrabold text-primary-500 flex items-center gap-1.5 mb-3 hover:text-primary-600 transition"><span class="text-lg leading-none">&larr;</span> Quay lại danh sách</button>' +
        '<div class="text-[10px] font-extrabold tracking-widest text-emerald-500 uppercase">LISTEN &rarr; TYPE</div>' +
        '<h2 class="text-3xl font-extrabold text-slate-800 mt-1.5">' + esc(TITLE) + '</h2>' +
      '</div>' +
      '<div class="flex flex-wrap gap-2 p-1.5 bg-white border border-primary-100 rounded-[20px] shadow-sm">' +
        '<button onclick="setPhraseMode()" class="px-6 py-3 rounded-2xl text-[13px] font-extrabold transition-all duration-200 ' + (state.practiceType==='phrase' ? 'bg-primary-50 text-primary-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50') + '">01. Cụm từ</button>' +
        '<button onclick="setSentenceMode()" class="px-6 py-3 rounded-2xl text-[13px] font-extrabold transition-all duration-200 ' + (state.practiceType==='sentence' ? 'bg-primary-50 text-primary-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50') + '">02. Câu</button>' +
      '</div>' +
    '</div>' +
    '<section class="bg-white border border-primary-100/50 rounded-[36px] overflow-hidden relative shadow-card">' +
      '<div id="practiceBurst" class="absolute inset-0 pointer-events-none overflow-hidden z-20"></div>' +
      '<div class="px-8 py-5 border-b border-primary-50 flex justify-between items-center bg-white">' +
        '<span class="text-[11px] font-extrabold tracking-widest text-slate-400">MỤC ' + (state.practiceIndex+1) + ' / ' + list.length + '</span>' +
        '<span class="px-4 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-500 text-[10px] font-extrabold tracking-widest uppercase">' + c.kind + '</span>' +
      '</div>' +
      '<div class="p-8 md:p-12">' +
        '<div class="text-center relative">' +
          '<div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-primary-100/50 rounded-full animate-ping pointer-events-none"></div>' +
          '<button aria-label="Nghe" onclick="speak(' + attrJson(c.audioText) + ',1); setTimeout(function(){var el=document.getElementById(\\'hiddenInput\\');if(el)el.focus();},50);" class="relative w-24 h-24 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-[0_12px_30px_rgba(15,23,42,0.35)] mx-auto hover:bg-slate-800 hover:scale-105 transition-all duration-300 z-10">' +
            '<span class="w-10 h-10 inline-block pl-1">' + ICON_PLAY + '</span>' +
          '</button>' +
        '</div>' +
        '<div class="mt-8 text-center">' +
          '<div class="text-[10px] font-extrabold tracking-widest uppercase text-primary-400/80 mb-2">' + (c.kind==='PHRASE' ? 'Nghĩa cụm từ' : 'Nghĩa câu') + '</div>' +
                    '<div class="text-xl md:text-2xl font-extrabold text-slate-800">' + esc(c.promptVi) + '</div>' +
        '</div>' +
        '<div id="inputWrapper" class="relative w-full max-w-3xl mx-auto mt-10 bg-white border-2 border-primary-100 rounded-2xl shadow-sm cursor-text focus-within:border-primary-400 transition-all duration-300 overflow-hidden group" onclick="var el=document.getElementById(\\'hiddenInput\\');if(el)el.focus();">' +
          '<div id="visualInputBox" class="w-full text-center text-[26px] md:text-[32px] font-bold px-6 py-10 flex justify-center flex-wrap leading-[2.2]"></div>' +
          '<input id="hiddenInput" value="' + esc((state.completed||state.revealed) ? state.input : lettersOnly(state.input)) + '" oninput="handleKeyInput(event)" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="text" class="absolute opacity-0 pointer-events-none w-full h-full top-0 left-0"' + (state.completed||state.revealed ? ' disabled' : '') + '>' +
          '<div id="purpleProgressBar" class="absolute bottom-0 left-0 h-2 bg-primary-500 transition-all duration-300 ease-out" style="width: 0%"></div>' +
        '</div>' +
        '<div id="typingFeedback" class="mt-6 text-center text-sm font-bold text-slate-400 h-6">Nghe rồi gõ lại chính xác</div>' +
      '</div>' +
      '<div class="border-t border-primary-50 bg-white p-6 md:p-8 flex flex-wrap justify-between gap-4 items-center">' +
        '<button onclick="prev()" class="px-6 py-3.5 rounded-2xl bg-white border-2 border-slate-100 text-[13px] font-extrabold text-slate-500 hover:border-slate-200 hover:bg-slate-50 transition">&larr; Trước</button>' +
        '<div class="flex flex-wrap gap-2.5 justify-center">' +
          '<button onclick="speak(' + attrJson(c.audioText) + ',1); setTimeout(function(){var el=document.getElementById(\\'hiddenInput\\');if(el)el.focus();},50);" class="px-6 py-3.5 rounded-2xl bg-slate-50 text-[13px] font-extrabold text-slate-700 flex items-center gap-2 hover:bg-slate-100 transition"><span class="w-4 h-4 text-slate-500">' + ICON_VOLUME + '</span> Nghe lại</button>' +
          '<button onclick="retryItem()" class="px-6 py-3.5 rounded-2xl bg-slate-50 text-[13px] font-extrabold text-slate-700 flex items-center gap-2 hover:bg-slate-100 transition"><span class="w-4 h-4 text-slate-500">' + ICON_ROTATE + '</span> Làm lại</button>' +
          '<button onclick="speak(' + attrJson(c.audioText) + ',.7); setTimeout(function(){var el=document.getElementById(\\'hiddenInput\\');if(el)el.focus();},50);" class="px-6 py-3.5 rounded-2xl bg-slate-50 text-[13px] font-extrabold text-slate-700 flex items-center gap-2 hover:bg-slate-100 transition"><span class="w-4 h-4 text-slate-500">' + ICON_TURTLE + '</span> Chậm</button>' +
          (!state.revealed ? '<button onclick="giveHint()" class="px-6 py-3.5 rounded-2xl bg-primary-50 text-primary-700 text-[13px] font-extrabold hover:bg-primary-100 transition">Gợi ý</button>' : '') +
          (!state.revealed ? '<button onclick="reveal()" class="px-6 py-3.5 rounded-2xl bg-slate-100 text-slate-600 text-[13px] font-extrabold hover:bg-slate-200 transition">Xem đáp án</button>' : '') +
        '</div>' +
        '<button onclick="next()" class="px-10 py-3.5 rounded-2xl bg-slate-900 text-white text-[14px] font-extrabold shadow-lg hover:bg-slate-800 transition transform hover:-translate-y-0.5">Tiếp &rarr;</button>' +
      '</div>' +
    '</section>' +
  '</div>';
}

function render(scrollTop){
  var old = (scrollTop===null||scrollTop===undefined) ? mainScroll() : scrollTop;
  var content = state.viewMode === 'type' ? typeView() : cardsView();
  document.getElementById('app').innerHTML =
    '<div class="min-h-screen flex flex-col">' +
      header() +
      '<main class="flex-1 min-w-0 overflow-y-auto relative">' +
        '<div class="max-w-[1300px] mx-auto p-5 md:p-8 lg:p-10 pb-24">' + content + '</div>' +
      '</main>' +
    '</div>';
  loadVoices();
  // tạo sẵn giọng AI cho câu đang làm + 3 câu kế tiếp -> bấm qua là đọc liền (09/12)
  if(state.viewMode === 'type'){ try { if(window.NightVoice && NightVoice.prefetch){ var pf = [], ph = state.practiceType === 'phrase'; for(var k = state.practiceIndex; k < ITEMS.length && pf.length < 4; k++){ var it = ITEMS[k]; if(it) pf.push(ph ? it.phrase : it.sentence); } NightVoice.prefetch(pf); } } catch(e){} }
  // compositionstart/compositionend KHÔNG tự gắn được qua thuộc tính HTML nội tuyến kiểu
  // oncompositionend="..." (không giống oninput/onclick) trên nhiều trình duyệt — phải gắn bằng
  // addEventListener sau khi phần tử #hiddenInput vừa được innerHTML tạo lại ở trên.
  var hiddenInputEl = document.getElementById('hiddenInput');
  if(hiddenInputEl){
    hiddenInputEl.addEventListener('compositionstart', handleCompositionStart);
    hiddenInputEl.addEventListener('compositionend', handleCompositionEnd);
  }
  requestAnimationFrame(function(){
    var m = document.querySelector('main');
    if(m) m.scrollTop = old;
    if(state.viewMode === 'type') updateTyping();
  });
}
render(0);
<\/script>
<script src="/night-app.js" defer><\/script>
</body>
</html>`;
function buildLessonHTML(title, items, colorKey){
  var palette = PALETTES[colorKey] || PALETTES.blue;
  var paletteJson = JSON.stringify(palette);
  var sparkColorsJson = JSON.stringify([palette[500], palette[400], palette[200], palette[600], palette[300]]);
  var dataJson = JSON.stringify({ title: title, items: items });
  dataJson = dataJson.split('</').join('<\\/');

  var html = LESSON_TEMPLATE;
  html = html.replace('%%PRIMARY_VARS%%', function(){ return Object.keys(palette).map(function(k){ var h=palette[k]; return '--p'+k+':'+parseInt(h.substr(1,2),16)+' '+parseInt(h.substr(3,2),16)+' '+parseInt(h.substr(5,2),16); }).join(';'); });
  html = html.replace('%%CHAR_UNTYPED_BORDER%%', function(){ return palette[200]; });
  html = html.replace('%%CHAR_TYPED_COLOR%%', function(){ return palette[900]; });
  html = html.replace('%%CHAR_TYPED_BORDER%%', function(){ return palette[600]; });
  html = html.replace('%%SPARK_COLORS_JSON%%', function(){ return sparkColorsJson; });
  html = html.replace('%%LESSON_DATA_JSON%%', function(){ return dataJson; });
  return html;
}

window.LTG_EN = { PALETTES: PALETTES, build: function(title, items, color){ return buildLessonHTML(title, items, color || 'blue'); } };
})();
