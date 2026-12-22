/* Night — con nai pixel của game "Nai Chạy Speaking", bản có cảm xúc cho khoá "Hiểu bản chất, nói tự nhiên".
   NightPet.face('vui', 6)      -> <canvas> chân dung, 1 pixel sprite = 6 pixel màn hình
   NightPet.run(frame)          -> <canvas> cả thân (đúng sprite trong game)
   <span data-night="vui" data-px="5"></span> rồi gọi NightPet.mount(root)
   Thêm cảm xúc mới: thêm 1 dòng vào MOODS (mắt, miệng, tai, phụ kiện). */
(function () {
  var PAL = { b: '#A8673A', B: '#8E5330', l: '#E2B07A', d: '#5B3A21', w: '#FFF6E6', k: '#1F1720', a: '#7A5530', A: '#9C7244', p: '#F4A6A6', r: '#EF5B5B', y: '#FFD66B', Y: '#E0A92E', c: '#FFFFFF', t: '#7CC4EE', T: '#4A97CF', g: '#4E9A4B', s: '#8B8F99', v: '#3A2A4A', m: '#7E2F35', o: '#2B1A12' };
  /* nửa trái, soi gương sang phải (15 cột x 2 = 30) */
  var EAR = {
    up: ['...............', 'd..............', 'dbb............', 'dpbbb..........', '.dppbb.........', '..dbbb.........', '...dd..........'],
    down: ['...............', '...............', '...............', '...............', '...dbb.........', '..dbpb.........', '.dbppb.........', '.dbpb..........', '.dbb...........', '..d............'],
    perk: ['..d............', '..bbb..........', '..dpbb.........', '...dpbb........', '....dbb........', '...............', '...............']
  };
  var HEAD = [
    '......a..a.....', '...a..a..a.....', '...a..aaa......', '...aa.a........', '....aaa........', '......aa.......', '.......aa......',
    '.........bbbbbb', '.......bbbbbbbb', '......bbbbbbbbb', '......bbbbwbbbb', '......bbwbbbbbb', '......bbbbbbbbb', '......bbbbbbbbb', '......bbbbbbbbb',
    '......bbbbbbbbb', '......bbbbbbbll', '.......bbbblllll'.slice(0, 15), '.......bbllllll', '........lllllll', '........lllllll', '.........llllll', '..........lllll',
    '.........bbbbbb', '........bbbbwww', '.......bbbbwwww', '......bbbbwwwww', '......bbwbwwwww'
  ];
  var W = 30, H = 28, TOP = 2;
  /* toạ độ [x, y, màu]; mắt trái ở x=8..10, mắt phải soi gương */
  function px(rows, x0, y0) { var o = []; rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (r[x] !== '.') o.push([x0 + x, y0 + y, r[x]]); }); return o; }
  var EYE = {
    mo: ['kk', 'kc', 'kk', 'kk'].map(function (r) { return '.' + r; }), vui: ['.kk.', 'k..k'], nham: ['....', 'k..k', '.kk.'], to: ['.ccc', 'ckkc', 'ckcc', '.ccc'], lim: ['....', 'dddd', '.kk.'], buon: ['.kk.', '.kc.', '.kk.'],
    tim: ['r.r.', 'rrr.', 'rrr.', '.r..'], sao: ['.y..', 'yyy.', '.y..'], xoay: ['.kkk', 'k..k', 'k.kk', '.k..'], x: ['k.k.', '.k..', 'k.k.'], gian: ['kk..', '.kk.', '.kc.', '.kk.'], liec: ['.cc.', '.ckk', '.ckk']
  };
  var MOUTH = {
    cuoi: ['k....k', '.kkkk.'], ha: ['kkkkkk', 'kmmmmk', '.krrk.', '..kk..'], thang: ['.kkkk.'], buon: ['.kkkk.', 'k....k'], o: ['..kk..', '.kmmk.', '.kmmk.', '..kk..'], luoi: ['k....k', '.kkkk.', '..rr..'], lech: ['....k.', '.kkk..'], rang: ['kkkkkk', 'kcccck', 'kkkkkk'], song: ['.k..k.', 'k.kk.k'], nho: ['..kk..']
  };
  /* phụ kiện: vẽ thẳng toạ độ */
  var HEART = ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], DROP = ['.t.', 'ttt', 'tct', '.T.'], STAR = ['..y..', '.yyy.', 'yycyy', '.yyy.', '..y..'], BULB = ['.yyy.', 'yycyy', 'yyyyy', '.yyy.', '.sss.', '..s..'],
    Q = ['.vvv.', 'v...v', '...v.', '..v..', '.....', '..v..'], EX = ['rr', 'rr', 'rr', '..', 'rr'], Z = ['vvvv', '..v.', '.v..', 'vvvv'], z = ['vvv', '.v.', 'vvv'], PUFF = ['.cc.', 'cccc', '.cc.'], VEIN = ['r.r', '...', 'r.r'], CROWN = ['y..y..y', 'yy.y.yy', 'yyyyyyy', 'YYrYrYY'];
  var MOODS = {
    chao: { ten: 'Chào bạn', eye: 'mo', mouth: 'cuoi', ear: 'up' },
    vui: { ten: 'Vui', eye: 'vui', mouth: 'ha', ear: 'up', blush: 1 },
    phankhich: { ten: 'Phấn khích', eye: 'sao', mouth: 'ha', ear: 'perk', add: [[STAR, 29, 15], [STAR, -4, 17], [STAR, 12.5, 2]] },
    tuhao: { ten: 'Tự hào', eye: 'nham', mouth: 'cuoi', ear: 'up', blush: 1, add: [[CROWN, 11.5, 3]] },
    yeu: { ten: 'Mê quá', eye: 'tim', mouth: 'cuoi', ear: 'up', blush: 1, add: [[HEART, 29, 16], [HEART, -4, 19]] },
    nghi: { ten: 'Đang nghĩ', eye: 'liec', mouth: 'lech', ear: 'up', add: [[PUFF, 27, 17], [PUFF, 30, 13]] },
    tomo: { ten: 'Tò mò', eye: 'to', mouth: 'nho', ear: 'perk', add: [[Q, 29, 14]] },
    ynghi: { ten: 'À hiểu rồi', eye: 'mo', mouth: 'ha', ear: 'perk', add: [[BULB, 12.5, 1]] },
    ngacnhien: { ten: 'Bất ngờ', eye: 'to', mouth: 'o', ear: 'perk', add: [[EX, 30, 13], [EX, -3, 13]] },
    taptrung: { ten: 'Tập trung', eye: 'gian', mouth: 'thang', ear: 'up' },
    lolang: { ten: 'Lo lắng', eye: 'buon', brow: 'lo', mouth: 'song', ear: 'down', add: [[DROP, 26, 11]] },
    so: { ten: 'Sợ', eye: 'to', brow: 'lo', mouth: 'rang', ear: 'down', add: [[DROP, 26, 10], [DROP, 1, 10]] },
    buon: { ten: 'Buồn', eye: 'buon', brow: 'lo', mouth: 'buon', ear: 'down' },
    khoc: { ten: 'Khóc', eye: 'nham', brow: 'lo', mouth: 'buon', ear: 'down', tears: 1 },
    gian: { ten: 'Bực mình', eye: 'gian', mouth: 'rang', ear: 'down', add: [[VEIN, 26, 8], [PUFF, 29, 18], [PUFF, -3, 18]] },
    xauho: { ten: 'Ngại', eye: 'nham', mouth: 'nho', ear: 'down', blush: 2 },
    met: { ten: 'Đuối', eye: 'lim', mouth: 'song', ear: 'down', add: [[PUFF, 28, 22]] },
    buonngu: { ten: 'Buồn ngủ', eye: 'nham', mouth: 'nho', ear: 'down', add: [[Z, 29, 12], [z, 27, 18]] },
    choang: { ten: 'Choáng', eye: 'xoay', mouth: 'o', ear: 'down', add: [[STAR, -2, 9], [STAR, 27, 9], [STAR, 12.5, 2]] },
    treu: { ten: 'Trêu', eye: 'mo', eyeR: 'vui', mouth: 'luoi', ear: 'up', blush: 1 }
  };
  function grid(name) {
    var m = MOODS[name] || MOODS.chao, g = [], x, y;
    for (y = 0; y < H + TOP + 2; y++) { g.push([]); for (x = 0; x < W + 10; x++) g[y].push('.'); }
    var set = function (x, y, c) { x = Math.round(x) + 5; y = Math.round(y) + 1; if (g[y] && x >= 0 && x < W + 10 && g[y][x] !== undefined) g[y][x] = c; };
    var mir = function (rows, y0) { rows.forEach(function (r, y) { for (var x = 0; x < 15; x++) if (r[x] && r[x] !== '.') { set(x, y0 + y, r[x]); set(29 - x, y0 + y, r[x]); } }); };
    mir(EAR[m.ear || 'up'], TOP + 7); mir(HEAD, TOP);
    if (m.ear === 'down') mir(EAR.down.map(function (r) { return r.slice(0, 6) + '.........'; }), TOP + 7);
    /* viền tối quanh đầu để nổi trên mọi nền */
    var o = g.map(function (r) { return r.slice(); });
    for (y = 0; y < g.length; y++) for (x = 0; x < W + 10; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { var r = g[y + d[1]]; return r && r[x + d[0]] && r[x + d[0]] !== '.'; })) o[y][x] = 'o';
    g = o;
    var dot = function (rows, x0, y0, flip) { rows.forEach(function (r, yy) { for (var i = 0; i < r.length; i++) if (r[i] !== '.') set(flip ? x0 + r.length - 1 - i : x0 + i, y0 + yy, r[i]); }); };
    var keep = /xoay|liec|sao|tim|x/.test(m.eye);
    dot(EYE[m.eye], 8, TOP + 13); dot(EYE[m.eyeR || m.eye], 18, TOP + 13, !(keep && m.eye === 'liec'));
    if (m.brow === 'lo') { [[8, 12], [9, 11], [10, 11]].forEach(function (p) { set(p[0], TOP + p[1], 'd'); set(29 - p[0], TOP + p[1], 'd'); }); }
    dot(['kkkk', '.kk.'], 13, TOP + 18);                       // mũi
    dot(MOUTH[m.mouth], 12, TOP + 20.4);
    if (m.blush) [7, 8, 9].concat(m.blush > 1 ? [10] : []).forEach(function (x) { set(x, TOP + 17, 'p'); set(29 - x, TOP + 17, 'p'); if (m.blush > 1) { set(x, TOP + 18, 'p'); set(29 - x, TOP + 18, 'p'); } });
    if (m.tears) [16, 17, 18, 19, 20].forEach(function (y, i) { [8, 9].forEach(function (x) { set(x, TOP + y, i % 2 ? 't' : 'T'); set(29 - x, TOP + y, i % 2 ? 't' : 'T'); }); });
    (m.add || []).forEach(function (a) { dot(a[0], a[1], TOP + a[2] - 2); });
    return g;
  }
  function paint(g, s) {
    var c = document.createElement('canvas'), w = g[0].length, h = g.length; c.width = w * s; c.height = h * s;
    var x = c.getContext('2d'); g.forEach(function (r, yy) { for (var i = 0; i < w; i++) if (PAL[r[i]]) { x.fillStyle = PAL[r[i]]; x.fillRect(i * s, yy * s, s, s); } });
    c.className = 'night-px'; c.style.imageRendering = 'pixelated'; return c;
  }
  /* thân đầy đủ: y nguyên sprite trong speaking-run.html */
  var BODY = ['................a..a..', '...............a..a...', '...............aaaa...', '................bbb...', '...............bbkbb..', '..............pbbbbbbd', '...............bbbbb..', '...............bbbl...', '..............bbbl....', '..wbbbbbbbbbbbbbbl....', '.wwbbwbbbbwbbbbbb.....', '..bbbbbbwbbbbwbbb.....', '..bllllllllllllbb.....'];
  var LEGS = [['...bb.b.......b.bb....', '...b..b.......b..b....', '..b...b......b...b....', '..d...d......d...d....'], ['....bb.b.....bb.b.....', '....b..b.....b..b.....', '....b.b......b.b......', '....d.d......d.d......'], ['....bb.b......bb.b....', '...b...b.....b...b....', '...b...b.....b...b....', '...d...d.....d...d....'], ['...bbb.........bbb....', '....bd..........bd....', '......................', '......................']];
  function bodyGrid(f) { return BODY.concat(LEGS[f % 4]).map(function (r) { return r.split(''); }); }
  var cache = {};
  function face(name, s) { var g = cache[name] || (cache[name] = grid(name)), c = paint(g, s || 5); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Night: ' + (MOODS[name] || MOODS.chao).ten); return c; }
  function mount(root) { (root || document).querySelectorAll('[data-night]').forEach(function (e) { if (e.__m === e.dataset.night) return; e.__m = e.dataset.night; e.textContent = ''; e.appendChild(face(e.dataset.night, +e.dataset.px || 5)); }); }
  window.NightPet = { MOODS: MOODS, PAL: PAL, face: face, run: function (f, s) { return paint(bodyGrid(f || 0), s || 4); }, sprite: function (rows, s) { return paint(rows.map(function (r) { return r.split(''); }), s || 1); }, mount: mount };
})();
