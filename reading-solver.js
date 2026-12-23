/* Night IELTS — "Giải đề" Reading (chỉ tài khoản admin/giáo viên thấy nút).
   Mô phỏng cách giáo viên làm bài: Pre-reading (nhóm A đọc hết, nhóm B chỉ đọc câu đầu, Headings để sau),
   đọc từng đoạn → giải câu nào thông tin xuất hiện, câu chưa thấy thì để lại → cuối bài rà soát.
   Dùng chung cho MỌI đề reading/<set>/testN.html: chỉ đọc questionsData + <span id="loc-N"> trong bài.
   Không gọi AI, không tốn token. */
(function () {
  if (window.ReadingSolver) return;
  var FB_CONFIG = {
    apiKey: 'AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8',
    authDomain: 'login.nightielts.id.vn',
    projectId: 'night-ielts-land',
    storageBucket: 'night-ielts-land.firebasestorage.app',
    messagingSenderId: '408519436407',
    appId: '1:408519436407:web:a9f0b9ba23368b54427e72'
  };
  var V = '10.8.1', CK = 'nrs_admin_uid';
  var A_TYPES = { list_match: 1, grid: 1, matching: 1, multi: 1 };
  var COLORS = ['#2563eb', '#d97706', '#059669', '#db2777', '#7c3aed', '#0891b2', '#dc2626', '#65a30d'];

  function data() { try { return (typeof questionsData !== 'undefined') ? questionsData : null; } catch (e) { return null; } }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plain(h) { var d = document.createElement('div'); d.innerHTML = h || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
  function short(h, n) { var t = plain(h); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function isNG(a) { return /^\s*(not\s*given|ng)\s*$/i.test(String(a || '')); }

  /* ---------- Phân tích đề ---------- */
  function paragraphs(p) { var w = $('#passage-' + p + '-text'); return w ? paragraphsIn(w) : []; }
  function paragraphsIn(w) {
    var out = [], carry = null;
    $$(':scope > p, :scope > ul, :scope > ol, :scope > table, :scope > div, :scope > blockquote, :scope > h3, :scope > h4', w).forEach(function (el, i) {
      var t = (el.textContent || '').trim();
      if (!t && !el.querySelector('[id^="loc-"],.heading-gap,img')) return;
      if (/^READING PASSAGE\s*\d/i.test(t)) return;
      if (el.hasAttribute('data-rs-skip')) return;
      // Câu in nghiêng đứng riêng trước đoạn 1 (sapo / subheading) → không tính là đoạn
      if (!out.length && el.tagName === 'P' && el.children.length === 1 && /^(EM|I)$/.test(el.children[0].tagName) && (el.children[0].textContent || '').trim() === t && !el.querySelector('[id^="loc-"],.heading-gap')) return;
      if (/^(H3|H4)$/.test(el.tagName) && !el.querySelector('[id^="loc-"]')) return;
      // Chữ cái đoạn đứng riêng ("A", "B"...) → gộp vào đoạn sau
      if (t.length <= 3 && !el.querySelector('[id^="loc-"]')) { carry = carry || []; carry.push(el); return; }
      out.push({ el: el, extra: carry || [] }); carry = null;
    });
    return out;
  }
  function paraText(el) { var c = el.cloneNode(true); $$('.heading-gap,.rs-badge', c).forEach(function (g) { g.remove(); }); return c.textContent; }
  /* 23/12: nhãn đoạn. Bài có chữ A, B, C… đầu đoạn -> ĐA, ĐB…; không có -> Đ1, Đ2…
     Chỉ nhận chữ khi chạy ĐÚNG THỨ TỰ A→B→C (câu mở đầu bằng mạo từ "A new study…" hay "I think…" không bị nhầm).
     Đoạn không có chữ nằm sau đoạn C -> ĐC2, ĐC3…; đoạn dẫn trước đoạn A -> "Đầu". */
  function labels(paras) {
    var cand = paras.map(function (x) {
      var t = paraText(x.el).replace(/^\s+/, ''), b = x.el.querySelector('.para-letter,b:first-child,strong:first-child'), m;
      var ex = x.extra.map(function (e) { return e.textContent.trim(); }).filter(function (v) { return /^[A-Z][.)]?$/.test(v); })[0];
      if (ex) return { l: ex[0], s: 1 };
      if (b && /^[A-Z][.):]?$/.test(b.textContent.trim()) && t.indexOf(b.textContent.trim()) === 0) return { l: b.textContent.trim()[0], s: 1 };
      if ((m = /^(?:(?:Paragraph|Section)\s+)?([A-Z])(?:[.):]|[ \u00a0\t]{2,}|\s*\n)/.exec(t))) return { l: m[1], s: 1 };
      if ((m = /^([A-Z])\s/.exec(t))) return { l: m[1], s: x.el.querySelector('.heading-gap') ? 1 : 0 };
      return null;
    });
    var run = function (strong) {
      var want = 65, at = {}, n = 0;
      cand.forEach(function (c, i) { if (c && (!strong || c.s) && c.l.charCodeAt(0) === want) { at[i] = c.l; want++; n++; } });
      return { at: at, n: n };
    };
    var r = run(true); if (r.n < 2) { r = run(false); if (r.n < 3) r = null; }
    if (!r) return paras.map(function (_, i) { return { t: 'Đ' + (i + 1), n: String(i + 1), own: 0 }; });
    var cur = '', k = 0;
    return paras.map(function (_, i) {
      if (r.at[i]) { cur = r.at[i]; k = 1; return { t: 'Đ' + cur, n: cur, own: 1 }; }
      if (!cur) { k++; return { t: k > 1 ? 'Đầu ' + k : 'Đầu', n: k > 1 ? 'dẫn đầu bài ' + k : 'dẫn đầu bài', own: 0 }; }
      k++; return { t: 'Đ' + cur + k, n: cur + ' (phần ' + k + ')', own: 0 };
    });
  }
  function paraIndexOf(node, paras) {
    if (!node) return -1;
    for (var i = 0; i < paras.length; i++) if (paras[i].el === node || paras[i].el.contains(node)) return i;
    return -1;
  }
  function analyse() {
    var qd = data(); if (!qd) return null;
    var n = 0, res = [];
    qd.forEach(function (groups, pi) {
      var p = pi + 1, paras = paragraphs(p), gs = [];
      (groups || []).forEach(function (g, gi) {
        var kind = g.type === 'heading' ? 'H' : (A_TYPES[g.type] ? 'A' : 'B');
        var qs = (g.questions || []).map(function (q) {
          n++;
          var num = q.qNum || n;
          var locEl = q.loc ? document.getElementById(q.loc) : null;
          var para = paraIndexOf(locEl, paras);
          if (kind === 'H') {
            var gap = $('.heading-gap[data-qnum="' + num + '"]');
            var hp = paraIndexOf(gap, paras);
            if (hp < 0) { var m = /(\d+)|\b([A-Z])\b/.exec(plain(q.text)); if (m) hp = m[1] ? (+m[1] - 1) : (m[2].charCodeAt(0) - 65); }
            if (hp >= 0 && hp < paras.length) para = hp;
          }
          return { num: num, q: q, locEl: locEl, para: para, ng: isNG(q.answer), group: null };
        });
        var G = { idx: gi, kind: kind, type: g.type, g: g, qs: qs, color: COLORS[(gs.length) % COLORS.length] };
        qs.forEach(function (x) { x.group = G; });
        gs.push(G);
      });
      res.push({ p: p, paras: paras, groups: gs, lb: labels(paras) });
    });
    return res;
  }
  /* ---------- Kịch bản từng bước nhỏ ---------- */
  var TYPE_NAME = { tfng: 'True / False / Not Given', text: 'Điền từ', table: 'Điền bảng', wordbank: 'Summary chọn từ', mcq: 'Trắc nghiệm', inline: 'Điền tóm tắt', list_match: 'Nối thông tin', grid: 'Matching', matching: 'Matching', multi: 'Chọn nhiều đáp án', heading: 'Matching Headings' };
  function range(G) { var a = G.qs[0].num, b = G.qs[G.qs.length - 1].num; return a === b ? 'Câu ' + a : 'Câu ' + a + '–' + b; }
  function gName(G) { return range(G) + ' · ' + (TYPE_NAME[G.type] || G.type); }
  function firstSentence(t) { t = (t || '').replace(/\s+/g, ' ').trim(); var m = /^.{20,}?[.!?](\s|$)/.exec(t); return (m ? m[0] : t.slice(0, 160)).trim(); }
  function nums(a) { return a.map(function (x) { return x.num; }).join(', '); }

  function script(P) {
    var paras = P.paras, gs = P.groups, out = [], done = {}, ptr = gs.map(function () { return 0; });
    var nonH = gs.filter(function (G) { return G.kind !== 'H'; });
    var hasH = gs.some(function (G) { return G.kind === 'H'; });
    function add(o) { o.sec = o.sec == null ? -1 : o.sec; out.push(o); }

    /* Pre-reading */
    add({ sec: 'pre', st: 'book_2458', title: 'Pre-reading: đọc câu hỏi trước', html: 'Chưa đọc bài vội. Nhìn qua <b>' + gs.length + ' nhóm câu hỏi</b> để biết cần tìm gì.' + (hasH ? ' Đề có <b>Headings</b> → đọc từng đoạn xong mới chọn heading.' : '') });
    gs.forEach(function (G) {
      var o = { sec: 'pre', color: G.color, title: gName(G) };
      if (G.kind === 'A') { o.st = 'magnifier6_girl'; o.html = '<b>Nhóm A – Matching:</b> thông tin rải khắp bài, không theo thứ tự → đọc <b>HẾT</b> các câu, gạch keyword, rồi canh suốt bài.'; o.read = G.qs; }
      else if (G.kind === 'B') {
        o.st = 'pose_yubisashi_kakunin_businessman'; o.html = '<b>Nhóm B – theo thứ tự:</b> chỉ đọc <b>câu ' + G.qs[0].num + '</b>, gạch keyword. Giải xong câu nào mới đọc câu kế tiếp.'; o.read = [G.qs[0]];
        var bad = [], mx = -1; G.qs.forEach(function (x) { if (x.para >= 0) { if (x.para < mx) bad.push(x.num); mx = Math.max(mx, x.para); } });
        if (bad.length) o.warn = 'Nhóm này có câu <b>không theo thứ tự</b> (câu ' + bad.join(', ') + ' nằm trước câu liền trước nó) → khi thấy câu sau mà chưa thấy câu này thì nhớ quay lại đoạn trước.';
      } else { o.st = 'pose_puzzle_kumiawaseru'; o.html = '<b>Headings:</b> chưa cần đọc list. Đọc xong <b>mỗi đoạn</b> → tóm ý → chọn heading cho đoạn đó.'; }
      add(o);
    });

    /* Từng đoạn */
    for (var k = 0; k < paras.length; k++) {
      var pt = paraText(paras[k].el); if (P.lb[k].own) pt = pt.replace(new RegExp('^\\s*(?:(?:Paragraph|Section)\\s+)?' + P.lb[k].n + '[.):]?\\s+'), '');
      add({ sec: k, para: k, st: 'book_inu_yomu_0009', title: 'Đọc đoạn ' + P.lb[k].n + ' – lấy ý chính (gist)', html: 'Đọc lướt cả đoạn, tự hỏi: <b>đoạn này nói về gì?</b>', quote: firstSentence(pt) });
      gs.forEach(function (G) {
        if (G.kind !== 'H') return;
        G.qs.forEach(function (x) { if (x.para === k && !done[x.num]) { done[x.num] = 1; add({ sec: k, para: k, color: G.color, st: 'pose_puzzle_kumiawaseru', title: 'Chọn heading cho đoạn ' + P.lb[k].n, html: 'Dựa vào ý chính vừa đọc, chọn heading khớp nhất (cẩn thận heading chỉ khớp 1 chi tiết nhỏ).', reveal: x, gap: x }); } });
      });
      nonH.forEach(function (G) {
        var gi = gs.indexOf(G);
        if (G.kind === 'A') {
          var left = G.qs.filter(function (x) { return !done[x.num]; });
          if (!left.length) return;
          var hit = left.filter(function (x) { return x.para === k; });
          if (!hit.length) { add({ sec: k, para: k, color: G.color, st: 'pose_iraira_matsu_3103', title: gName(G), html: 'Rà keyword các câu còn lại (<b>' + nums(left) + '</b>) → đoạn này <b>không nhắc</b> → bỏ qua.', watch: left, no: 1 }); return; }
          hit.forEach(function (x) { done[x.num] = 1; add({ sec: k, para: k, color: G.color, st: 'denkyuu_on', title: 'Có! Câu ' + x.num + ' nằm ở đoạn này', html: 'Keyword của câu ' + x.num + ' xuất hiện ở đây → đối chiếu kỹ rồi chọn.', reveal: x }); });
          return;
        }
        var i = ptr[gi]; if (i >= G.qs.length) return;
        var any = false;
        while (i < G.qs.length) {
          var x = G.qs[i], nx = G.qs[i + 1];
          var tail = nx ? 'Xong → <b>đọc tiếp câu ' + nx.num + '</b>, xét luôn đoạn này.' : 'Xong nhóm ' + range(G) + '.';
          if (x.para >= 0 && x.para <= k) {
            done[x.num] = 1; any = true;
            add({ sec: k, para: k, color: G.color, st: 'denkyuu_on', title: 'Câu ' + x.num + (x.ng ? ': tìm thấy vùng liên quan' : ': có thông tin!'), html: x.ng ? 'Đoạn này nhắc tới chủ đề của câu ' + x.num + ' → so kỹ từng ý: bài <b>không nói</b> tới điểm cụ thể trong câu → NOT GIVEN.' : (x.para < k ? '' : 'Đoạn này chứa thông tin của câu ' + x.num + '.'), warn: x.para < k ? 'Đáp án <b>không theo thứ tự</b>: thông tin câu ' + x.num + ' nằm ở <b>đoạn ' + P.lb[x.para].n + '</b> phía trước → quay lại đọc.' : '', reveal: x, after: tail, backPara: x.para < k ? x.para : null });
            i++; continue;
          }
          if (x.para < 0) {
            var j = i + 1; while (j < G.qs.length && G.qs[j].para < 0) j++;
            if (j < G.qs.length && G.qs[j].para <= k) {
              done[x.num] = 1; any = true;
              add({ sec: k, para: k, color: G.color, st: 'pose_sagasu_kyorokyoro_woman_0851', title: 'Câu ' + x.num + ': bị “kẹp giữa”', html: 'Thông tin của câu ' + G.qs[j].num + ' đã xuất hiện mà vẫn không thấy câu ' + x.num + ' → nhiều khả năng <b>NOT GIVEN</b> (hoặc đọc lại kỹ đoạn giữa).', reveal: x, after: tail });
              i++; continue;
            }
          }
          add({ sec: k, para: k, color: G.color, st: 'pose_iraira_matsu_3103', title: gName(G), html: 'Đang canh <b>câu ' + x.num + '</b> → đoạn này ' + (any ? 'không còn' : 'chưa có') + ' thông tin → <b>để lại</b>, sang ' + (gi < gs.length - 1 ? 'nhóm tiếp theo' : 'đoạn sau') + '.', watch: [x], no: 1 });
          break;
        }
        ptr[gi] = i;
      });
    }

    /* Rà soát */
    var rest = [];
    gs.forEach(function (G) { G.qs.forEach(function (x) { if (!done[x.num]) rest.push(x); }); });
    add({ sec: 'rev', st: 'pose_yubisashi_kakunin_businessman', title: 'Rà soát cuối bài', html: rest.length ? 'Còn <b>' + rest.length + ' câu</b> chưa tìm thấy chỗ (' + nums(rest) + '). Lần lượt xử lý từng câu.' : 'Không còn câu nào để lại. Kiểm tra chính tả, giới hạn số từ, số ít / số nhiều.' });
    rest.forEach(function (x) { add({ sec: 'rev', color: x.group.color, st: 'pose_sagasu_kyorokyoro_woman_0851', title: 'Câu ' + x.num + ' (để lại)', html: x.ng ? 'Đọc lại cả bài vẫn không có thông tin → <b>NOT GIVEN</b>.' : 'Câu này cần suy luận từ nhiều chỗ / cả bài → đọc lại các đoạn liên quan.', reveal: x }); });
    add({ sec: 'rev', st: 'pose_doyagao_woman_0170', title: 'Xong Passage ' + P.p + '!', html: 'Đã đi hết ' + paras.length + ' đoạn. Bấm <b>Tiếp</b> để sang passage sau.' });
    return out;
  }

  /* ---------- Giao diện ---------- */
  var S = null; // {an, p, i, rev:{}}
  var IRA = (function () { try { return new URL('khoahoc/img/ira/', document.currentScript.src).href; } catch (e) { return '/khoahoc/img/ira/'; } })();
  var CSS = '' +
    'body.rs-on #panel-passage .content-wrapper.active > *{transition:opacity .25s,background .25s}' +
    'body.rs-on.rs-dim #panel-passage .content-wrapper.active > *:not(.rs-cur):not(h2){opacity:.32}' +
    '.rs-cur{background:#fff8e1;box-shadow:-10px 0 0 #fff8e1,10px 0 0 #fff8e1,-14px 0 0 #fbbf24;border-radius:2px}' +
    '.rs-back{background:#fff1f2;box-shadow:-10px 0 0 #fff1f2,10px 0 0 #fff1f2,-14px 0 0 #fb7185;opacity:1!important}' +
    '.rs-loc{border-radius:4px;padding:1px 2px;background:color-mix(in srgb,var(--rsc) 20%,transparent);box-shadow:inset 0 -2px 0 var(--rsc)}' +
    '.rs-badge{display:inline-block;min-width:20px;padding:0 6px;margin-right:4px;border-radius:10px;background:var(--rsc);color:#fff;font:700 11px/18px system-ui;text-align:center;vertical-align:1px}' +
    '.rs-qhit{outline:2.5px solid var(--rsc)!important;outline-offset:3px;border-radius:10px}' +
    '.rs-qwatch{outline:2px dashed var(--rsc)!important;outline-offset:3px;border-radius:10px}' +
    '.rs-qdone{opacity:.5}' +
    'body.rs-on .panel-content{padding-bottom:46vh!important}' +
    '#rs-edit{background:#f1effb;color:#4b40b8;border:0;border-radius:999px;padding:7px 14px;font-weight:700;cursor:pointer;margin-right:6px}' +
    '#rs-btn{background:#fff7d6;color:#7a5200;border:0;border-radius:999px;padding:7px 14px;font-weight:700;cursor:pointer;margin-right:6px}' +
    '#rs-card{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:9999;width:min(980px,calc(100vw - 24px));max-height:44vh;overflow:auto;background:#fff8db;color:#1f2340;border:1.5px solid #fcd34d;border-radius:20px;box-shadow:0 14px 40px rgba(60,40,140,.22),0 2px 6px rgba(0,0,0,.06);font:14px/1.5 "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif;overflow:hidden;border-top:5px solid var(--rsc,#7c6cf0)}' +
    '#rs-card .rh{display:flex;align-items:center;gap:6px;padding:10px 12px 0}' +
    '#rs-card .rh .lb{font-size:12px;font-weight:700;color:#8a86a8;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#rs-card .pt{border:0;background:#f1effb;color:#5b51c9;font:700 12px system-ui;border-radius:999px;padding:3px 9px;cursor:pointer}' +
    '#rs-card .pt.on{background:#6d5dfc;color:#fff}' +
    '#rs-card .ic{border:0;background:transparent;color:#a3a0bd;font-size:16px;cursor:pointer;padding:2px 6px;border-radius:8px}' +
    '#rs-card .ic:hover{background:#f3f2fa}' +
    '#rs-card .dots{display:flex;gap:4px;padding:8px 14px 0;overflow-x:auto;scrollbar-width:none}' +
    '#rs-card .dots i{font-style:normal;flex:none;font:600 12px system-ui;padding:3px 9px;border-radius:999px;background:#fdf0bf;color:#9a7b1c;cursor:pointer}' +
    '#rs-card .dots i.d{background:#e6e2fd;color:#6d5dfc}#rs-card .dots i.on{background:#6d5dfc;color:#fff;font-weight:800}' +
    '#rs-card .steps{display:flex;gap:6px;padding:8px 14px 2px;overflow-x:auto;scrollbar-width:thin;align-items:center}' +
    '#rs-card .steps b{flex:none;font:600 13px/1 system-ui;padding:7px 11px;border-radius:12px;border:1.5px solid #f1e3a6;color:#a08a4a;background:#fffdf3;cursor:pointer;white-space:nowrap}' +
    '#rs-card .steps b.d{border-color:#d9d3fd;background:#f5f3ff;color:#6d5dfc}' +
    '#rs-card .steps b.on{border-color:var(--rsc,#6d5dfc);background:var(--rsc,#6d5dfc);color:#fff;font-weight:800;box-shadow:0 4px 12px color-mix(in srgb,var(--rsc,#6d5dfc) 40%,transparent);transform:scale(1.06)}' +
    '#rs-card .steps .ar{color:#c9c5dd;flex:none}' +
    '#rs-card .main{display:flex;gap:6px;align-items:stretch}' +
    '#rs-card .main > .rb{flex:1 1 44%}#rs-card .side{flex:1 1 56%;padding-top:6px;min-width:0}' +
    '#rs-card .rb{display:flex;gap:12px;padding:10px 14px 2px;align-items:flex-start;font-size:15px}' +
    '#rs-card .rb img{width:60px;height:60px;object-fit:contain;flex:none}' +
    '#rs-card .tt{font-weight:800;font-size:17px;line-height:1.3;margin-bottom:3px;color:#1f2340}' +
    '#rs-card .tx{color:#4a4e6a}' +
    '#rs-card .qt{margin:8px 14px 0;padding:8px 11px;border-radius:12px;background:#fff;color:#3d4060;font-size:13.5px}' +
    '#rs-card .qt b.n{display:inline-block;min-width:22px;text-align:center;border-radius:9px;background:var(--rsc);color:#fff;font-size:12px;margin-right:6px}' +
    '#rs-card .tr{margin:6px 14px 0}#rs-card .trb{border:0;background:#24242A;color:#fff;font:700 13px "Plus Jakarta Sans",system-ui,sans-serif;border-radius:999px;min-height:36px;min-width:122px;padding:0 15px;cursor:pointer}#rs-card .trv{margin-top:6px;padding:9px 12px;border-radius:12px;background:#EAF1FF;color:#1E3A6E;font-size:14.5px;line-height:1.55}#rs-card .trv p{margin:0}#rs-card .trv p.op{margin-top:4px;padding-left:10px}#rs-card .trv.er{background:#FFF1F2;color:#9F1239}#rs-card.mini .tr{display:none}' +
    '#rs-card .quote{margin:8px 14px 0;padding:8px 11px;border-left:3px solid #f59e0b;background:#fff;border-radius:0 10px 10px 0;font-style:italic;color:#5c4a12;font-size:13.5px}' +
    '#rs-card .warn{margin:8px 14px 0;padding:8px 11px;border-radius:12px;background:#fff1f2;color:#9f1239;font-size:13.5px}' +
    '#rs-card .ans{margin:8px 14px 0;padding:9px 11px;border-radius:12px;background:#ecfdf3;color:#14532d}' +
    '#rs-card .ans .a{font-weight:800;font-size:15px}' +
    '#rs-card .ans .e{font-size:12.5px;color:#3f6b4f;margin-top:4px;max-height:66px;overflow:auto}' +
    '#rs-card .show{margin:8px 14px 0;width:calc(100% - 28px);border:1.5px dashed #9ee2b8;background:#f6fef9;color:#15803d;font-weight:700;border-radius:12px;padding:8px;cursor:pointer}' +
    '#rs-card .after{margin:8px 14px 0;font-size:13px;color:#5b51c9;font-weight:600}' +
    '#rs-card .rf{display:flex;gap:8px;padding:8px 14px 10px;position:sticky;bottom:0;background:#fff8db;align-items:center}' +
    '#rs-card .rf .k{font-size:11.5px;color:#a3a0bd;flex:1}' +
    '#rs-card .bk{border:0;background:#f1effb;color:#5b51c9;font-weight:700;border-radius:12px;padding:9px 14px;cursor:pointer}' +
    '#rs-card .nx{border:0;background:#6d5dfc;color:#fff;font-weight:800;border-radius:12px;padding:9px 20px;cursor:pointer;box-shadow:0 4px 12px rgba(109,93,252,.35)}' +
    '#rs-card.mini .rb,#rs-card.mini .qt,#rs-card.mini .quote,#rs-card.mini .warn,#rs-card.mini .ans,#rs-card.mini .show,#rs-card.mini .after,#rs-card.mini .dots{display:none}' +
    '#rs-card.mini .rf{padding-top:8px}' +
    '@media (max-width:760px){#rs-card .main{display:block}#rs-card .steps b{padding:6px 9px;font-size:12px}#rs-card .tt{font-size:16px}#rs-card .rb img{width:56px!important;height:56px!important}#rs-card .rf .k{visibility:hidden}#rs-card{right:8px;bottom:8px;width:auto;left:8px;transform:none;max-height:62vh;overflow:auto}#rs-card .rb img{width:48px;height:48px}}';

  /* 23/12: BA CỬA SỔ — bài đọc | câu hỏi | giải đề (ngoài cùng bên phải). Hai vạch kéo chỉnh rộng hẹp cả 3 (nhớ cho lần sau).
     Màn hẹp dưới 860px (iPad dựng dọc, điện thoại) vẫn dùng thẻ nổi ở đáy như cũ. */
  var D = 'body.rs-3 #rs-card';
  CSS += 'body.rs-on [data-rsl]::before{content:attr(data-rsl);display:inline-block;margin-right:8px;padding:0 9px;border-radius:999px;background:#24242A;color:#fff;font:800 12px/22px "Plus Jakarta Sans",system-ui,sans-serif;vertical-align:2px;text-indent:0;letter-spacing:0}' +
    'body.rs-on [data-rsl].rs-cur::before{background:#D97706}' +
    '#rs-bar{display:none}' +
    '@media (min-width:761px){html body.rs-3 #main-workspace{max-width:none!important;width:100%!important}' +
    'html body.rs-3 #main-workspace>#panel-passage{flex:var(--rs-a,44) 1 0!important;width:auto!important;min-width:200px!important;max-width:none!important}html body.rs-3 #main-workspace>#panel-questions{flex:var(--rs-b,28) 1 0!important;width:auto!important;min-width:200px!important;max-width:none!important}' +
    'html body.rs-3 #main-workspace>.panel-resizer{display:flex!important;flex:none!important;touch-action:none}' +
    'body.rs-3 .panel-content{padding-bottom:24vh!important}body.rs-3 #panel-questions :has(>table){overflow-x:auto!important;max-width:100%}body.rs-3 #panel-questions table th,body.rs-3 #panel-questions table td{padding:8px 5px!important}html body.rs-3 #panel-questions table:has(td input[type=radio]){min-width:0!important;width:100%!important}html body.rs-3 #panel-questions table:has(td input[type=radio]) :is(th,td):not(:first-child){padding:8px 1px!important;min-width:0!important;width:26px!important;text-align:center}html body.rs-3 #panel-questions table:has(td input[type=radio]) :is(th,td):first-child{min-width:110px!important;width:auto!important}html body.rs-3 #panel-questions .options-tf{flex-wrap:wrap!important;gap:4px 8px!important}html body.rs-3 #panel-questions .radio-label{min-width:0;max-width:100%;box-sizing:border-box}html body.rs-3 #panel-questions :is(.question-item,.question-item>*,.question-group,.questions-block,.content-wrapper,.match-bank,.match-chip,.match-slot,.match-row,.match-row>*,.feedback-box,.instruction){min-width:0;max-width:100%;box-sizing:border-box}html body.rs-3 #panel-questions :is(.match-chip,.match-slot,p,li,td){overflow-wrap:anywhere}html body.rs-3 #panel-questions :is(img,select){max-width:100%}html body.rs-3 #panel-questions .inline-blank-wrap{max-width:100%;white-space:normal}html body.rs-3 #panel-questions select{max-width:min(100%,210px)!important;min-width:0!important}html body.rs-3 #panel-questions .panel-content{overflow-x:hidden!important;padding-left:14px!important;padding-right:14px!important}' +
    D + '{position:relative;left:auto;right:auto;bottom:auto;transform:none;flex:var(--rs-c,28) 1 0;width:auto;min-width:250px;height:auto;max-height:none;align-self:stretch;z-index:1;display:flex;flex-direction:column;overflow:hidden;border-radius:26px;box-shadow:none}' +
    D + ' .rh{flex:none;padding:24px 12px 0}' + D + ' .dots,' + D + ' .steps{flex:none;flex-wrap:wrap;overflow:visible;padding-left:12px;padding-right:12px}' + D + ' .steps{gap:6px 4px}' + D + ' .steps b.on{transform:none}' +
    D + ' .main{flex:1 1 0;min-height:0;display:block;overflow-y:auto;overscroll-behavior:contain;padding-bottom:14px;border-top:1px solid #f1e3a6;margin-top:10px}' + D + ' .rb{padding:14px 14px 2px}' + D + ' .ans .e{max-height:none;font-size:14px;line-height:1.55}' + D + ' .qt,' + D + ' .quote,' + D + ' .warn{font-size:14.5px}' +
    D + ' .rf{flex:none;position:static;border-top:1px solid #f1e3a6;padding-top:10px}' + D + ' .rf .k{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' + D + ' .nx{min-height:44px}' + D + ' .bk{min-height:44px;min-width:44px}' + 'html.nt-touch ' + D + ' .rf{padding-bottom:74px}' +
    D + '.mini{flex:0 0 150px;min-width:0}' + D + '.mini .rh{flex-wrap:wrap}' + D + '.mini .rh .lb{flex:1 1 100%;order:9;white-space:normal}' + D + '.mini .main,' + D + '.mini .steps{display:none}' + D + '.mini .rf{margin-top:auto}' + D + '.mini .rf .k{display:none}' + D + '.mini .nx{padding:9px 10px;flex:1}}';
  var W3 = (function () { try { var a = JSON.parse(localStorage.getItem('nrs-w3')); return a && a.length === 3 && a.every(function (v) { return v > 0; }) ? a : null; } catch (e) { return null; } })() || [44, 28, 28];
  function wide() { return window.innerWidth >= 860 && !!document.getElementById('panel-passage') && !!document.getElementById('panel-questions') && !!document.getElementById('main-workspace'); }
  function setW() { var ws = $('#main-workspace'); if (ws) ['a', 'b', 'c'].forEach(function (k, i) { ws.style.setProperty('--rs-' + k, W3[i].toFixed(2)); }); }
  function layout() {
    var card = $('#rs-card'); if (!card) return; var on = !!S && wide(), ws = $('#main-workspace'), bar = $('#rs-bar');
    document.body.classList.toggle('rs-3', on);
    if (on) {
      if (!bar) { bar = document.createElement('div'); bar.id = 'rs-bar'; bar.className = 'panel-resizer'; bar.setAttribute('role', 'separator'); bindBars(ws); }
      if (card.parentNode !== ws) { ws.appendChild(bar); ws.appendChild(card); }
      setW();
    } else if (card.parentNode !== document.body) { document.body.appendChild(card); }
  }
  function bindBars(ws) {
    var d = null, isBar = function (e) { return document.body.classList.contains('rs-3') && e.target.closest ? e.target.closest('.panel-resizer') : null; };
    // vạch cũ của trang chỉ biết 2 cửa sổ -> khi đang giải đề thì chặn lại, dùng bộ kéo này cho cả 2 vạch
    ['mousedown', 'touchstart'].forEach(function (ev) { ws.addEventListener(ev, function (e) { if (isBar(e)) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false }); });
    // 24/12: chỉ kéo khi đang giữ chuột trái / ngón tay; mất tín hiệu nhả (menu chuột phải trên Mac…) thì tự thả
    var save = function () { try { localStorage.setItem('nrs-w3', JSON.stringify(W3)); } catch (e) {} }, drop = function () { if (!d) return; d.b.classList.remove('dragging'); d = null; save(); };
    ws.addEventListener('pointerdown', function (e) {
      var b = isBar(e); if (!b) return; drop(); if (e.button !== 0 || e.ctrlKey) return;
      var c = $('#rs-card'); if (b.id === 'rs-bar' && c.classList.contains('mini')) return;
      var w = [$('#panel-passage').offsetWidth, $('#panel-questions').offsetWidth, c.offsetWidth];
      d = { id: e.pointerId, b: b, i: b.id === 'rs-bar' ? 1 : 0, x: e.clientX, w: w, mini: c.classList.contains('mini') }; b.classList.add('dragging'); try { b.setPointerCapture(e.pointerId); } catch (er) {}
    }, true);
    window.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id) return; if (e.buttons === 0 && e.pointerType !== 'touch') return drop();
      var i = d.i, sum = d.w[i] + d.w[i + 1], lo = 200, hi = sum - (i ? 250 : 200), v = Math.max(lo, Math.min(Math.max(lo, hi), d.w[i] + e.clientX - d.x)), n = d.w.slice();
      n[i] = v; n[i + 1] = sum - v;
      if (d.mini) { var t = W3[0] + W3[1]; W3 = [t * n[0] / (n[0] + n[1]), t * n[1] / (n[0] + n[1]), W3[2]]; } else { var T = n[0] + n[1] + n[2]; W3 = n.map(function (x) { return x / T * 100; }); }
      setW();
    });
    ['pointerup', 'pointercancel', 'blur'].forEach(function (ev) { window.addEventListener(ev, drop, true); });
    ws.addEventListener('dblclick', function (e) { if (isBar(e)) { W3 = [44, 28, 28]; setW(); save(); } });   // bấm đúp: về cỡ mặc định
  }
  window.addEventListener('resize', function () { if (S) layout(); });

  /* 23/12: nút Dịch dưới câu hỏi — chỉ dịch NỘI DUNG câu (và các lựa chọn), không lộ đáp án. Dùng Google Dịch sẵn có của trang đề, không tốn AI. */
  var TR = {};
  function trText(x) {
    var q = plain(x.q.text).replace(/_{2,}|\.{4,}|…+/g, '____'), g = x.group;
    var op = g.type === 'mcq' ? (x.q.options || []).map(plain) : [];
    return [q].concat(op).filter(Boolean);
  }
  function trView(k, num) {
    var t = TR[k] || {};
    return { b: t.wait ? 'Đang dịch…' : t.on && t.vi ? 'Ẩn bản dịch' : 'Dịch câu ' + num,
      v: t.on && t.vi ? '<div class="trv">' + t.vi.map(function (l, i) { return '<p' + (i ? ' class="op"' : '') + '>' + esc(l) + '</p>'; }).join('') + '</div>' : t.err ? '<div class="trv er">' + t.err + '</div>' : '' };
  }
  function trHtml(x) {
    if (!plain(x.q.text)) return '';
    var k = S.p + ':' + x.num, w = trView(k, x.num);
    return '<div class="tr" data-trk="' + k + '"><button type="button" class="trb" data-tr="' + x.num + '">' + w.b + '</button><div class="trh">' + w.v + '</div></div>';
  }
  /* chỉ sửa đúng ô dịch của câu này: không vẽ lại khung, không cuộn, không đụng phần tô màu bên đề -> không giật */
  function trPaint(k, num) {
    var e = $('#rs-card .tr[data-trk="' + k + '"]'); if (!e) return;
    var w = trView(k, num); e.querySelector('.trb').textContent = w.b; e.querySelector('.trh').innerHTML = w.v;
  }
  function trGo(x) {
    var k = S.p + ':' + x.num, t = TR[k] = TR[k] || {};
    if (t.wait) return;
    if (t.on && !t.err) { t.on = false; return trPaint(k, x.num); }
    t.on = true; t.err = ''; if (t.vi) return trPaint(k, x.num);
    t.wait = true; trPaint(k, x.num);
    var f = window.fetchTranslation, L = trText(x);
    Promise.resolve(typeof f === 'function' ? f(L.join('\n')) : null).catch(function () { return null; }).then(function (v) {
      t.wait = false; if (v) t.vi = String(v).split('\n').map(function (l) { return l.trim(); }).filter(Boolean); else t.err = 'Chưa dịch được, bấm Dịch lại nhé.';
      if (S) trPaint(k, x.num);
    });
  }

  function qBox(num) {
    var el = document.getElementById('q-container-' + num);
    if (el) return el;
    var inp = document.querySelector('[name="q' + num + '"]');
    if (inp) return inp.closest('.question-item,.question-group,tr') || inp;
    return document.getElementById('fb-' + num);
  }
  function clearMarks() {
    $$('.rs-badge').forEach(function (b) { b.remove(); });
    $$('.rs-loc').forEach(function (e) { e.classList.remove('rs-loc'); e.style.removeProperty('--rsc'); });
    $$('.rs-cur,.rs-back').forEach(function (e) { e.classList.remove('rs-cur', 'rs-back'); });
    $$('.rs-qhit,.rs-qdone,.rs-qwatch').forEach(function (e) { e.classList.remove('rs-qhit', 'rs-qdone', 'rs-qwatch'); e.style.removeProperty('--rsc'); });
  }
  function markLoc(x) {
    if (!x.locEl) return;
    x.locEl.classList.add('rs-loc'); x.locEl.style.setProperty('--rsc', x.group.color);
    var b = document.createElement('span'); b.className = 'rs-badge'; b.textContent = x.num; b.style.setProperty('--rsc', x.group.color);
    x.locEl.insertBefore(b, x.locEl.firstChild);
  }
  function markQ(x, cls) { var el = qBox(x.num); if (el) { el.classList.add(cls); el.style.setProperty('--rsc', x.group.color); } return el; }
  function ansOf(x) {
    var a = x.q.answer, ans = Array.isArray(a) ? a.join(' / ') : a;
    if (x.group.kind === 'H' && x.group.g.options) { var o = x.group.g.options.filter(function (t) { return new RegExp('^\\s*' + String(ans).trim() + '[.)\\s]', 'i').test(plain(t)); })[0]; if (o) ans = plain(o); }
    return ans;
  }
  function hl(el, cls) { if (el) el.classList.add(cls); }
  function scrollIn(el, block) { try { el && el.scrollIntoView({ block: block || 'center', inline: 'nearest', behavior: 'smooth' }); } catch (e) {} }

  function render() {
    if (!S) return;
    var P = S.an[S.p - 1], L = P.script, o = L[S.i];
    clearMarks();
    var isPara = typeof o.sec === 'number';
    document.body.classList.toggle('rs-dim', isPara);
    // câu đã giải trước bước này → mờ
    for (var j = 0; j < S.i; j++) if (L[j].reveal && !(o.reveal && o.reveal.num === L[j].reveal.num)) { var e = qBox(L[j].reveal.num); if (e) e.classList.add('rs-qdone'); }
    var revealed = o.reveal && S.rev[S.p + ':' + S.i];
    if (isPara) {
      var pa = P.paras[o.para]; hl(pa.el, 'rs-cur'); pa.extra.forEach(function (e) { hl(e, 'rs-cur'); });
      if (o.backPara != null) { var bp = P.paras[o.backPara]; hl(bp.el, 'rs-back'); }
    }
    var focusQ = null, focusP = isPara ? (o.backPara != null ? P.paras[o.backPara].el : (P.paras[o.para].extra[0] || P.paras[o.para].el)) : null;
    (o.read || []).forEach(function (x) { var e = markQ(x, 'rs-qhit'); focusQ = focusQ || e; });
    (o.watch || []).forEach(function (x) { var e = markQ(x, 'rs-qwatch'); focusQ = focusQ || e; });
    if (o.reveal) {
      focusQ = markQ(o.reveal, 'rs-qhit');
      if (o.gap) { var g = $('.heading-gap[data-qnum="' + o.gap.num + '"]'); if (g) { g.classList.add('rs-qhit'); g.style.setProperty('--rsc', o.gap.group.color); } }
      if (revealed) { markLoc(o.reveal); if (o.reveal.locEl) focusP = o.reveal.locEl; }
    }
    if (focusP) scrollIn(focusP, 'center');
    if (focusQ) scrollIn(focusQ, 'center');

    // nhãn vị trí
    var lab = o.sec === 'pre' ? 'Pre-reading' : o.sec === 'rev' ? 'Rà soát' : 'Đoạn ' + P.lb[o.sec].n + (/^\d+$/.test(P.lb[o.sec].n) ? '/' + P.paras.length : '');
    var inSec = L.filter(function (z) { return z.sec === o.sec; }), pos = inSec.indexOf(o) + 1;
    lab += ' · bước ' + pos + '/' + inSec.length;
    var secs = ['pre'].concat(P.paras.map(function (_, k) { return k; }), ['rev']);
    var curIdx = secs.indexOf(o.sec);
    var dots = secs.map(function (s, k) { var t = s === 'pre' ? 'Pre-reading' : s === 'rev' ? 'Rà soát' : 'Đoạn ' + P.lb[s].n; return '<i data-sec="' + k + '" title="' + t + '" class="' + (k === curIdx ? 'on' : k < curIdx ? 'd' : '') + '">' + (s === 'pre' ? 'Pre' : s === 'rev' ? 'Rà soát' : P.lb[s].t) + '</i>'; }).join('');
    var tabs = S.an.map(function (x) { return '<button class="pt' + (x.p === S.p ? ' on' : '') + '" data-p="' + x.p + '">P' + x.p + '</button>'; }).join('');

    function slab(z) {
      if (z.st === 'book_inu_yomu_0009') return 'Đọc gist';
      if (z.gap) return 'Heading';
      if (z.reveal) return 'Câu ' + z.reveal.num;
      if (z.no) { var G = z.watch[0].group; return range(G).replace('Câu ', 'C') + ' · để lại'; }
      if (z.sec === 'pre') return /·/.test(z.title) ? z.title.split(' · ')[0] : 'Tổng quan';
      return z.sec === 'rev' && /^Xong/.test(z.title) ? 'Xong' : 'Tổng quan';
    }
    var chips = inSec.map(function (z) { var ix = L.indexOf(z); return '<b data-i="' + ix + '" class="' + (z === o ? 'on' : ix < S.i ? 'd' : '') + '">' + slab(z) + '</b>'; }).join('<span class="ar">›</span>');
    var h = '<div class="rh">' + tabs + '<span class="lb">' + lab + '</span><button class="ic" data-k="mini" title="Thu gọn (M)">' + (S.mini ? '▴' : '▾') + '</button><button class="ic" data-k="close" title="Tắt (Esc)">✕</button></div>' +
      '<div class="dots">' + dots + '</div><div class="steps">' + chips + '</div><div class="main">' +
      '<div class="rb"><img src="' + IRA + (o.st || 'book_2458') + '.webp" alt=""><div><div class="tt">' + o.title + '</div><div class="tx">' + (o.html || '') + '</div></div></div>';
    h += '<div class="side">';
    if (o.quote) h += '<div class="quote">Câu chủ đề: ' + esc(o.quote) + '</div>';
    if (o.warn) h += '<div class="warn">' + o.warn + '</div>';
    if (!o.reveal && o.read && o.read.length) o.read.forEach(function (x) { h += '<div class="qt"><b class="n">' + x.num + '</b>' + esc(short(x.q.text, 600) || 'Câu ' + x.num) + '</div>' + trHtml(x); });
    if (o.reveal) {
      var x = o.reveal;
      h += '<div class="qt"><b class="n">' + x.num + '</b>' + esc(short(x.q.text, 600) || 'Câu ' + x.num) + '</div>' + trHtml(x);
      if (revealed) h += '<div class="ans"><div class="a">Đáp án: ' + esc(ansOf(x)) + '</div>' + (x.q.exp ? '<div class="e">' + esc(plain(x.q.exp)) + '</div>' : '') + '</div>' + (o.after ? '<div class="after">' + o.after + '</div>' : '');
      else h += '<button class="show" data-k="show">Hiện đáp án + chỗ có thông tin (Space)</button>';
    }
    h += '</div></div>';
    h += '<div class="rf"><span class="k">← → chuyển bước · T dịch · Space đáp án</span><button class="bk" data-k="prev">‹</button><button class="nx" data-k="next">' + (o.reveal && !revealed ? 'Hiện đáp án' : 'Tiếp ›') + '</button></div>';
    var card = $('#rs-card'), m0 = card.querySelector('.main'), step = S.p + ':' + S.i, y0 = m0 && S.last === step ? m0.scrollTop : 0; S.last = step;
    card.innerHTML = h; card.classList.toggle('mini', !!S.mini);
    if (y0) card.querySelector('.main').scrollTop = y0;   // cùng một bước (hiện đáp án, thu gọn): giữ chỗ đang đọc
    var an = revealed && card.querySelector('.ans'); if (an && document.body.classList.contains('rs-3')) { var mm = card.querySelector('.main'), d = an.getBoundingClientRect().bottom - mm.getBoundingClientRect().bottom + 10; if (d > 0) mm.scrollTop += Math.min(d, an.getBoundingClientRect().top - mm.getBoundingClientRect().top - 8); }
    card.style.setProperty('--rsc', o.color || '#7c6cf0');
    ['.steps .on', '.dots .on'].forEach(function (q) { var c = card.querySelector(q); if (c) try { c.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} });
  }

  function go(p, i) {
    if (!S) return;
    if (p !== S.p) { S.p = p; try { window.switchPassage && window.switchPassage(p); } catch (e) {} }
    S.i = Math.max(0, Math.min(S.an[S.p - 1].script.length - 1, i));
    render();
  }
  function next() {
    var L = S.an[S.p - 1].script, o = L[S.i];
    if (o.reveal && !S.rev[S.p + ':' + S.i]) { S.rev[S.p + ':' + S.i] = 1; return render(); }
    if (S.i + 1 < L.length) return go(S.p, S.i + 1);
    if (S.p < S.an.length) go(S.p + 1, 0);
  }
  function prev() {
    if (S.i > 0) return go(S.p, S.i - 1);
    if (S.p > 1) go(S.p - 1, S.an[S.p - 2].script.length - 1);
  }
  function onCard(e) {
    var b = e.target.closest('button,i[data-sec],b[data-i]'); if (!b) return;
    if (b.dataset.tr) { var tx = null; S.an[S.p - 1].groups.forEach(function (G) { G.qs.forEach(function (q) { if (q.num === +b.dataset.tr) tx = q; }); }); return tx && trGo(tx); }
    if (b.dataset.i != null) return go(S.p, +b.dataset.i);
    if (b.dataset.p) return go(+b.dataset.p, 0);
    if (b.dataset.sec != null) {
      var P = S.an[S.p - 1], secs = ['pre'].concat(P.paras.map(function (_, k) { return k; }), ['rev']), want = secs[+b.dataset.sec];
      for (var i = 0; i < P.script.length; i++) if (P.script[i].sec === want) return go(S.p, i);
      return;
    }
    var k = b.dataset.k;
    if (k === 'next') next(); else if (k === 'prev') prev();
    else if (k === 'show') { S.rev[S.p + ':' + S.i] = 1; render(); }
    else if (k === 'mini') { S.mini = !S.mini; render(); }
    else if (k === 'close') close();
  }
  function onKey(e) {
    if (!S) return;
    var t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === ' ') { e.preventDefault(); S.rev[S.p + ':' + S.i] = 1; render(); }
    else if ((e.key === 't' || e.key === 'T') && !e.metaKey && !e.ctrlKey && !e.altKey) { var bs = $$('#rs-card .trb'), b = bs.filter(function (z) { return /^Dịch/.test(z.textContent); })[0] || bs[0]; if (b) b.click(); }
    else if (e.key === 'm' || e.key === 'M') { S.mini = !S.mini; render(); }
    else if (e.key === 'Escape') close();
  }
  function curPassage() {
    for (var p = 1; p <= 3; p++) { var w = $('#passage-' + p + '-text'); if (w && w.classList.contains('active')) return p; }
    return 1;
  }
  function open() {
    var setup = $('#setup-screen');
    if (setup && getComputedStyle(setup).display !== 'none') {
      try { if (window.selectMode) window.selectMode('practice'); if (window.startTest) window.startTest(); } catch (e) {}
      return editsP.then(function () { setTimeout(open, 80); });
    }
    var an = analyse(); if (!an || !an.length) return;
    an.forEach(function (P) { P.script = script(P); });
    S = { an: an, p: curPassage(), i: 0, rev: {} };
    if (!$('#rs-css')) { var st = document.createElement('style'); st.id = 'rs-css'; st.textContent = CSS; document.head.appendChild(st); }
    var card = $('#rs-card'); if (!card) { card = document.createElement('div'); card.id = 'rs-card'; document.body.appendChild(card); card.addEventListener('click', onCard); }
    card.style.display = '';
    document.body.classList.add('rs-on'); layout();
    an.forEach(function (P) { P.paras.forEach(function (x, k) { if (!P.lb[k].own) x.el.setAttribute('data-rsl', P.lb[k].t); }); });
    render();
  }
  function close() {
    clearMarks(); S = null;
    document.body.classList.remove('rs-on', 'rs-dim'); layout();
    $$('[data-rsl]').forEach(function (e) { e.removeAttribute('data-rsl'); });
    var c = $('#rs-card'); if (c) c.style.display = 'none';
  }
  document.addEventListener('keydown', onKey);

  /* ================= SỬA ĐỀ (admin) — lưu vĩnh viễn vào Firestore readingEdits/<đề> ================= */
  var EDIT_ID = location.pathname.replace(/^\/+|\.html$/g, '').replace(/[^a-z0-9]+/gi, '__');
  var PRISTINE = {}, SAVED = null, FBX = null;
  var ORIG_QD = (function () { try { return JSON.parse(JSON.stringify(data() || [])); } catch (e) { return []; } })();
  var PRISTINE_QD = ORIG_QD;
  // Áp bản câu hỏi đã sửa (Firestore field "qd") vào questionsData của trang (sửa tại chỗ, vì questionsData là const)
  function applyQd(json) {
    var qd = data(); if (!qd) return;
    var nq; try { nq = JSON.parse(json); } catch (e) { return; }
    if (!Array.isArray(nq)) return;
    // Số câu từng nhóm phải giữ nguyên (trang đã đánh số 1–40 + bảng chấm điểm lúc tải) — khác thì bỏ qua bản sửa
    var shape = function (a) { return a.map(function (gs) { return (gs || []).map(function (g) { return (g.questions || []).length; }).join(','); }).join('|'); };
    if (shape(nq) !== shape(ORIG_QD)) { console.warn('Bản sửa câu hỏi không khớp số câu của đề, bỏ qua.'); return; }
    var n = 0;
    nq.forEach(function (groups, pi) { (groups || []).forEach(function (g, gi) {
      if (g.imageUrl === '@orig') g.imageUrl = (ORIG_QD[pi] && ORIG_QD[pi][gi] && ORIG_QD[pi][gi].imageUrl) || '';
      (g.questions || []).forEach(function (q) {
        q.qNum = ++n;
        // cập nhật bảng chấm điểm của trang (testData được tạo lúc tải trang)
        try { if (typeof testData !== 'undefined' && testData[n]) { testData[n].answer = q.answer; testData[n].exp = q.exp || ''; testData[n].loc = q.loc || ''; } } catch (e) {}
      });
    }); });
    for (var i = 0; i < nq.length; i++) qd[i] = nq[i];
  }
  function capture() { for (var p = 1; p <= 3; p++) { var w = $('#passage-' + p + '-text'); if (w) PRISTINE[p] = w.innerHTML; } }
  var editsP = fetch('https://firestore.googleapis.com/v1/projects/' + FB_CONFIG.projectId + '/databases/(default)/documents/readingEdits/' + EDIT_ID + '?key=' + FB_CONFIG.apiKey, { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !d.fields) return;
      SAVED = d.fields;
      for (var p = 1; p <= 3; p++) {
        var f = d.fields['p' + p], w = $('#passage-' + p + '-text');
        if (f && f.stringValue && w) w.innerHTML = f.stringValue;
      }
      if (d.fields.qd && d.fields.qd.stringValue) applyQd(d.fields.qd.stringValue);
    }).catch(function () {}).then(function () {
      var started = $('#setup-screen') && getComputedStyle($('#setup-screen')).display === 'none';
      if (started && SAVED) { try { window.initHeadingGapsInPassage && window.initHeadingGapsInPassage(); } catch (e) {} }
    });
  capture(); editsP.then(function () { capture(); try { PRISTINE_QD = JSON.parse(JSON.stringify(data() || [])); PRISTINE_QD.forEach(function (gs) { gs.forEach(function (g) { (g.questions || []).forEach(function (q) { delete q.qNum; }); }); }); } catch (e) {} });
  (function wrapStart() {
    var o = window.startTest; if (typeof o !== 'function' || o.__rs) return;
    var w = function () {
      var self = this, args = arguments, done = false;
      var go = function () { if (done) return; done = true; o.apply(self, args); };
      editsP.then(go); setTimeout(go, 2500);
    };
    w.__rs = 1; window.startTest = w;
  })();

  function headingQs() {
    var qd = data() || [], n = 0, out = [];
    qd.forEach(function (groups) { (groups || []).forEach(function (g) {
      var first = null;
      (g.questions || []).forEach(function (q) { n++; var num = q.qNum || n; if (first == null) first = num; if (g.type === 'heading') out.push({ num: num, group: 'hg' + first, text: plain(q.text) }); });
    }); });
    return out;
  }
  var ED = null; // {p, html:{}, sel}
  var ED_CSS = '' +
    '#rs-ed{position:fixed;inset:0;z-index:10000;background:rgba(30,24,70,.45);display:flex;align-items:center;justify-content:center;font:14px/1.5 "Plus Jakarta Sans",system-ui,sans-serif;color:#1f2340}' +
    '#rs-ed .bx{background:#fff;border-radius:20px;width:min(1180px,calc(100vw - 20px));height:calc(100vh - 30px);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.3)}' +
    '#rs-ed .hd{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid #eeecf7;flex-wrap:wrap}' +
    '#rs-ed .hd h3{margin:0 8px 0 0;font-size:17px}' +
    '#rs-ed button{font:inherit;cursor:pointer;border:0;border-radius:10px;padding:7px 12px;background:#f1effb;color:#4b40b8;font-weight:600}' +
    '#rs-ed button.on{background:#6d5dfc;color:#fff}#rs-ed button.pr{background:#6d5dfc;color:#fff;font-weight:800}#rs-ed button.dg{background:#fff1f2;color:#be123c}' +
    '#rs-ed button:disabled{opacity:.4;cursor:default}' +
    '#rs-ed .sp{flex:1}' +
    '#rs-ed .tb{display:flex;gap:8px;padding:10px 16px;background:#faf9ff;border-bottom:1px solid #eeecf7;flex-wrap:wrap;align-items:center}' +
    '#rs-ed .tb select{font:inherit;padding:6px 8px;border-radius:10px;border:1px solid #dcd8f0}' +
    '#rs-ed .tb .hint{color:#8a86a8;font-size:12.5px}' +
    '#rs-ed .cols{flex:1;display:flex;min-height:0}' +
    '#rs-ed .doc{flex:1;overflow:auto;padding:24px 28px 24px 70px;font:17px/1.75 Georgia,"Times New Roman",serif;outline:none}' +
    '#rs-ed .doc > *{position:relative;margin:0 0 14px;border-radius:6px}' +
    '#rs-ed .doc h2{text-align:center}' +
    '#rs-ed .doc > [data-rs-n]::before{content:attr(data-rs-n);position:absolute;left:-56px;top:3px;font:800 12px/20px system-ui;padding:0 8px;border-radius:10px;background:#ede9fe;color:#5b51c9}' +
    '#rs-ed .doc > [data-rs-n="—"]::before{background:#f3f4f6;color:#9ca3af}' +
    '#rs-ed .doc > .ed-sel{background:#fff8e1;box-shadow:0 0 0 6px #fff8e1}' +
    '#rs-ed .doc .heading-gap{display:inline-block;min-width:150px;padding:0 10px;margin-right:6px;border:2px dashed #a78bfa;border-radius:8px;font:700 12px/24px system-ui;color:#7c3aed;background:#f5f3ff;vertical-align:2px}' +
    '#rs-ed .doc .heading-gap::after{content:"Ô heading · câu " attr(data-qnum)}' +
    '#rs-ed .doc [id^="loc-"]{background:#ecfdf5;border-bottom:2px solid #6ee7b7}' +
    '#rs-ed .side{width:300px;flex:none;border-left:1px solid #eeecf7;overflow:auto;padding:14px 16px;background:#fcfcff}' +
    '#rs-ed .side h4{margin:4px 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:#8a86a8}' +
    '#rs-ed .side .r{padding:6px 8px;border-radius:10px;background:#f5f4fb;margin-bottom:5px;font-size:13px;cursor:pointer}' +
    '#rs-ed .side .r b{color:#5b51c9;margin-right:6px}' +
    '#rs-ed .side .miss{background:#fff1f2;color:#be123c}' +
    '#rs-ed .msg{font-size:13px;color:#15803d;font-weight:700}' +
    '#rs-ed .modes{display:inline-flex;background:#f1effb;border-radius:12px;padding:3px;margin-right:6px}#rs-ed .modes button{background:transparent}#rs-ed .modes button.on{background:#fff;color:#4338ca;box-shadow:0 1px 4px rgba(0,0,0,.12)}' +
    '#rs-ed .qf{flex:1;overflow:auto;padding:16px 20px 40px;background:#fafaff}' +
    '#rs-ed .qf-tip{font-size:13px;color:#6b6f8f;margin-bottom:12px}' +
    '#rs-ed .qg{background:#fff;border:1px solid #e8e6f5;border-radius:16px;padding:14px 16px;margin-bottom:14px;box-shadow:0 2px 8px rgba(60,40,140,.05)}' +
    '#rs-ed .qg-h{display:flex;gap:10px;align-items:center;margin-bottom:8px;font-size:15px}#rs-ed .qg-h .tag{background:#ede9fe;color:#5b21b6;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700}' +
    '#rs-ed .qg label{display:block;font-size:12px;font-weight:700;color:#6b6f8f;margin:8px 0 3px}#rs-ed .qg label small{font-weight:500}' +
    '#rs-ed .qg textarea,#rs-ed .qg input,#rs-ed .qg select{width:100%;font:inherit;font-size:14px;border:1px solid #dcd8f0;border-radius:10px;padding:7px 10px;background:#fff;color:#1f2340;resize:vertical}' +
    '#rs-ed .qg textarea:focus,#rs-ed .qg input:focus,#rs-ed .qg select:focus{outline:2px solid #a5b4fc;border-color:#818cf8}' +
    '#rs-ed .qg .mono{font-family:ui-monospace,Menlo,monospace;font-size:13px}' +
    '#rs-ed .warn{background:#fff1f2;color:#be123c;border-radius:8px;padding:5px 10px;font-size:12.5px;font-weight:600;margin-top:5px}' +
    '#rs-ed .qs{margin-top:10px;display:flex;flex-direction:column;gap:8px}' +
    '#rs-ed .qrow{display:flex;gap:10px;align-items:flex-start;border-top:1px dashed #ecebf6;padding-top:8px}' +
    '#rs-ed .qn{flex:none;min-width:30px;height:30px;border-radius:15px;background:#6d5dfc;color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:13px}' +
    '#rs-ed .qmain{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}#rs-ed .qmain .two{display:flex;gap:6px;align-items:center}#rs-ed .qmain .two span{color:#9ca3af;font-weight:700}' +
    '#rs-ed .qmain details summary{font-size:12px;color:#6b6f8f;cursor:pointer;font-weight:600}#rs-ed .qmain details textarea{margin-top:4px}' +
    '#rs-ed .qside{flex:none;width:200px;display:flex;gap:6px;align-items:flex-start}#rs-ed .qside .ans{font-weight:700;color:#047857;border-color:#a7f3d0;background:#f0fdf4}' +
    '#rs-ed .qside .del{background:#fff1f2;color:#be123c;padding:6px 9px}#rs-ed .add{margin-top:10px;background:#eef2ff;color:#4338ca}' +
    '@media (max-width:820px){#rs-ed .side{display:none}#rs-ed .doc{padding-left:56px}#rs-ed .qrow{flex-wrap:wrap}#rs-ed .qside{width:100%;padding-left:40px}}';

  /* ---------- SỬA CÂU HỎI (mọi dạng): hướng dẫn, lựa chọn, đoạn ghi chú/tóm tắt, bảng, nội dung câu, đáp án, giải thích ---------- */
  var QF_TYPES = { tfng: 'True / False / Not Given', text: 'Điền từ', table: 'Điền bảng', wordbank: 'Tóm tắt chọn từ (A, B, C…)', mcq: 'Trắc nghiệm', inline: 'Điền câu (đầu câu + đuôi câu)', list_match: 'Nối thông tin', grid: 'Matching dạng bảng', matching: 'Matching', multi: 'Chọn nhiều đáp án', heading: 'Matching Headings', flowchart: 'Flow-chart', planlabel: 'Bản đồ / sơ đồ' };
  var LETTER_TYPES = { list_match: 1, grid: 1, matching: 1, multi: 1, heading: 1, wordbank: 1, planlabel: 1 };
  function brToNl(h) { return String(h || '').replace(/<br\s*\/?>/gi, '\n'); }
  function nlToBr(t) { return String(t || '').replace(/\r?\n/g, '<br>'); }
  function optKeys(opts) { return (opts || []).map(function (o) { var m = String(o).match(/^\s*([A-Z]|[ivxlc]+)[.)\s]/i); return m ? m[1] : String(o).trim(); }); }
  function cntBlanks(s) { return (String(s || '').match(/_{3,}/g) || []).length; }
  function tableToText(g) { return [(g.tableColumns || []).join(' | ')].concat((g.tableRows || []).map(function (r) { return r.join(' | '); })).join('\n'); }
  function textToTable(g, txt) {
    var lines = String(txt || '').split('\n').filter(function (l) { return l.trim(); });
    g.tableColumns = (lines.shift() || '').split('|').map(function (c) { return c.trim(); });
    g.tableRows = lines.map(function (l) { return l.split('|').map(function (c) { return c.trim(); }); });
  }
  function qfAnswerField(g, q, gi, qi) {
    var a = q.answer == null ? '' : String(q.answer), opts;
    if (g.type === 'tfng') opts = (g.labels && g.labels.length ? g.labels : ['TRUE', 'FALSE', 'NOT GIVEN']);
    else if (g.type === 'mcq') opts = optKeys(q.options);
    else if (LETTER_TYPES[g.type]) opts = optKeys(g.options);
    if (opts && opts.length) {
      if (a && opts.indexOf(a) === -1) opts = opts.concat([a]);
      return '<select class="ans" data-g="' + gi + '" data-q="' + qi + '" data-f="answer">' + (a ? '' : '<option value="">— chọn —</option>') + opts.map(function (o) { return '<option' + (o === a ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    }
    return '<input class="ans" data-g="' + gi + '" data-q="' + qi + '" data-f="answer" value="' + esc(a) + '" placeholder="đáp án">';
  }
  function qfRender() {
    var box = $('#rs-ed .qf'); if (!box) return;
    var all = ED.qd, start = 0;
    for (var i = 0; i < ED.p - 1; i++) (all[i] || []).forEach(function (g) { start += (g.questions || []).length; });
    var n = start, h = '<div class="qf-tip">Sửa trực tiếp các ô bên dưới. <b>___</b> (3 dấu gạch dưới) = 1 chỗ trống, theo đúng thứ tự câu. Số câu giữ nguyên (đề luôn đánh số 1–40). Bấm <b>Lưu vĩnh viễn</b> để áp cho mọi học sinh.</div>';
    (all[ED.p - 1] || []).forEach(function (g, gi) {
      var qs = g.questions || [], a = n + 1, b = n + qs.length;
      var tpl = g.notesTemplate != null && (g.type === 'text' || g.type === 'wordbank' || g.type === 'flowchart');
      h += '<div class="qg"><div class="qg-h"><b>Câu ' + a + (b > a ? '–' + b : '') + '</b><span class="tag">' + esc(QF_TYPES[g.type] || g.type) + '</span></div>';
      h += '<label>Hướng dẫn (đề bài của nhóm câu)</label><textarea rows="2" data-g="' + gi + '" data-f="instruction">' + esc(brToNl(g.instruction)) + '</textarea>';
      if (g.options || LETTER_TYPES[g.type]) h += '<label>' + (g.type === 'heading' ? 'Danh sách heading' : 'Các lựa chọn') + ' <small>(mỗi dòng 1 lựa chọn, vd. "A. ...", "iv. ...")</small></label><textarea rows="' + Math.min(10, Math.max(3, (g.options || []).length)) + '" data-g="' + gi + '" data-f="options">' + esc((g.options || []).join('\n')) + '</textarea>';
      if (g.type === 'multi') h += '<label>Số đáp án cần chọn</label><input type="number" min="1" max="5" data-g="' + gi + '" data-f="pickCount" value="' + (g.pickCount || qs.length) + '" style="width:80px">';
      if (tpl) {
        var nb = cntBlanks(g.notesTemplate);
        h += '<label>Đoạn ghi chú / tóm tắt <small>(mỗi ___ là 1 câu, theo thứ tự)</small></label><textarea rows="' + Math.min(14, Math.max(4, String(g.notesTemplate).split('\n').length)) + '" data-g="' + gi + '" data-f="notesTemplate">' + esc(g.notesTemplate) + '</textarea>' +
          (nb !== qs.length ? '<div class="warn">Có ' + nb + ' chỗ trống ___ nhưng nhóm có ' + qs.length + ' câu — cần bằng nhau.</div>' : '');
      }
      if (g.type === 'table') {
        var tb = tableToText(g), nb2 = cntBlanks(tb);
        h += '<label>Bảng <small>(dòng 1 = tiêu đề cột; các ô cách nhau bằng " | "; ___ = chỗ trống)</small></label><textarea rows="' + Math.min(12, (g.tableRows || []).length + 2) + '" data-g="' + gi + '" data-f="table" class="mono">' + esc(tb) + '</textarea>' +
          (nb2 !== qs.length ? '<div class="warn">Bảng có ' + nb2 + ' chỗ trống ___ nhưng nhóm có ' + qs.length + ' câu.</div>' : '');
      }
      h += '<div class="qs">';
      qs.forEach(function (q, qi) {
        n++;
        h += '<div class="qrow"><span class="qn">' + n + '</span><div class="qmain">';
        if (g.type === 'inline') h += '<div class="two"><input data-g="' + gi + '" data-q="' + qi + '" data-f="pre" value="' + esc(q.pre) + '" placeholder="phần đầu câu"><span>___</span><input data-g="' + gi + '" data-q="' + qi + '" data-f="post" value="' + esc(q.post) + '" placeholder="phần cuối câu"></div>';
        else if (!tpl && g.type !== 'table' && g.type !== 'multi') h += '<textarea rows="1" class="qt" data-g="' + gi + '" data-q="' + qi + '" data-f="text" placeholder="' + (g.type === 'heading' ? 'vd. Paragraph B' : 'nội dung câu hỏi') + '">' + esc(q.text) + '</textarea>';
        if (g.type === 'mcq') h += '<textarea rows="3" class="qo" data-g="' + gi + '" data-q="' + qi + '" data-f="qoptions" placeholder="A. ...&#10;B. ...&#10;C. ...">' + esc((q.options || []).join('\n')) + '</textarea>';
        h += '<details><summary>Giải thích' + (q.exp ? '' : ' (trống)') + '</summary><textarea rows="3" data-g="' + gi + '" data-q="' + qi + '" data-f="exp">' + esc(q.exp) + '</textarea></details></div>';
        h += '<div class="qside">' + qfAnswerField(g, q, gi, qi) + '' + '</div></div>';
      });
      h += '</div>';
      h += '</div>';
    });
    box.innerHTML = h;
    $$('textarea.qt', box).forEach(autoGrow);
  }
  function autoGrow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
  function qfInput(e) {
    var el = e.target, f = el.dataset && el.dataset.f; if (!f) return;
    var g = ED.qd[ED.p - 1][+el.dataset.g]; if (!g) return;
    var q = el.dataset.q != null ? g.questions[+el.dataset.q] : null, v = el.value;
    ED.qdirty = true;
    if (el.classList.contains('qt')) autoGrow(el);
    if (q) {
      if (f === 'qoptions') q.options = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      else q[f] = v;
      if (f === 'qoptions' && e.type === 'change') qfRender();
      return;
    }
    if (f === 'instruction') g.instruction = nlToBr(v);
    else if (f === 'options') { g.options = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); if (e.type === 'change') qfRender(); }
    else if (f === 'pickCount') g.pickCount = Math.max(1, +v || 1);
    else if (f === 'notesTemplate') { g.notesTemplate = v; if (e.type === 'change') qfRender(); }
    else if (f === 'table') { textToTable(g, v); if (e.type === 'change') qfRender(); }
  }
  function qfClick(b) {
    var k = b.dataset.k, g = ED.qd[ED.p - 1][+b.dataset.g]; if (!g) return false;
    if (k === 'addq') {
      var last = g.questions[g.questions.length - 1] || {};
      var nq = { text: '', answer: '', exp: '' };
      if (g.type === 'mcq') nq.options = (last.options || ['A. ', 'B. ', 'C. ', 'D. ']).map(function (o) { return o.replace(/^(\s*[A-Z][.)]\s*).*$/, '$1'); });
      if (g.type === 'inline') { nq.pre = ''; nq.post = ''; delete nq.text; }
      g.questions.push(nq); ED.qdirty = true; qfRender();
      var rows = $$('#rs-ed .qf .qg')[+b.dataset.g]; if (rows) { var ts = $$('textarea.qt,input', rows); var lt = ts[ts.length - 1]; if (lt) lt.focus(); }
      return true;
    }
    if (k === 'delq') {
      if (g.questions.length <= 1) { alert('Nhóm phải còn ít nhất 1 câu.'); return true; }
      if (!confirm('Xoá câu này? Các câu sau sẽ được đánh số lại.')) return true;
      g.questions.splice(+b.dataset.q, 1); ED.qdirty = true; qfRender(); return true;
    }
    return false;
  }
  // Bản lưu: bỏ số câu gắn lúc chạy, ảnh base64 gốc thay bằng "@orig" cho nhẹ
  function qdForSave(qd) {
    return JSON.stringify(qd.map(function (groups, pi) { return (groups || []).map(function (g, gi) {
      var c = JSON.parse(JSON.stringify(g));
      if (c.imageUrl && /^data:/.test(c.imageUrl)) { var o = ORIG_QD[pi] && ORIG_QD[pi][gi]; if (o && o.imageUrl === c.imageUrl) c.imageUrl = '@orig'; }
      (c.questions || []).forEach(function (q) { delete q.qNum; });
      return c;
    }); }));
  }
  function edDoc() { return $('#rs-ed .doc'); }
  function edBlock(node) { var d = edDoc(); while (node && node.parentNode !== d) node = node.parentNode; return node && node.parentNode === d ? node : null; }
  function edNumber() {
    var d = edDoc(); if (!d) return;
    $$(':scope > *', d).forEach(function (e) { e.removeAttribute('data-rs-n'); });
    var ps = paragraphsIn(d), side = '';
    $$(':scope > *', d).forEach(function (e) { if (/^(P|DIV|UL|OL|TABLE|BLOCKQUOTE)$/.test(e.tagName) && !/^READING PASSAGE/i.test((e.textContent || '').trim())) e.setAttribute('data-rs-n', '—'); });
    ps.forEach(function (x, i) { x.el.setAttribute('data-rs-n', 'Đ' + (i + 1)); side += '<div class="r" data-i="' + i + '"><b>Đ' + (i + 1) + '</b>' + esc(short(paraText(x.el), 60)) + '</div>'; });
    var hq = headingQs();
    if (hq.length) {
      side += '<h4 style="margin-top:14px">Ô kéo heading</h4>';
      hq.forEach(function (h) {
        var g = d.querySelector('.heading-gap[data-qnum="' + h.num + '"]'), at = g ? paraIndexOf(g, ps) : -1;
        side += '<div class="r' + (g ? '' : ' miss') + '"><b>Câu ' + h.num + '</b>' + esc(h.text) + ' → ' + (g ? (at >= 0 ? 'Đ' + (at + 1) : 'ô nằm ngoài đoạn') : 'CHƯA có ô') + '</div>';
      });
    }
    $('#rs-ed .side').innerHTML = '<h4>Máy đang chia ' + ps.length + ' đoạn</h4>' + side;
    var sel = ED && ED.sel && ED.sel.parentNode === d ? ED.sel : null;
    $('#rs-ed [data-k="skip"]').textContent = sel && sel.hasAttribute('data-rs-skip') ? 'Tính lại là đoạn' : 'Không tính là đoạn (subheading)';
    $('#rs-ed [data-k="skip"]').disabled = !sel;
    $('#rs-ed [data-k="gap"]').disabled = !sel || !hq.length;
    $('#rs-ed [data-k="ungap"]').disabled = !sel || !sel.querySelector('.heading-gap');
  }
  function edClean(html) {
    var c = document.createElement('div'); c.innerHTML = html;
    $$('[data-rs-n]', c).forEach(function (e) { e.removeAttribute('data-rs-n'); });
    $$('.ed-sel', c).forEach(function (e) { e.classList.remove('ed-sel'); });
    $$('[contenteditable]', c).forEach(function (e) { e.removeAttribute('contenteditable'); });
    $$('.heading-gap', c).forEach(function (g) { g.classList.remove('match-slot'); g.removeAttribute('id'); g.removeAttribute('data-letter'); g.textContent = ''; });
    $$('input[id^="input-q"]', c).forEach(function (e) { e.remove(); });
    $$('[class=""]', c).forEach(function (e) { e.removeAttribute('class'); });
    return c.innerHTML;
  }
  function edLoad(p) {
    if (ED.p && ED.mode === 'text') ED.html[ED.p] = edDoc().innerHTML;
    ED.p = p; ED.sel = null;
    var isQ = ED.mode === 'q';
    $('#rs-ed .tb').style.display = isQ ? 'none' : '';
    $('#rs-ed .cols').style.display = isQ ? 'none' : '';
    $('#rs-ed .qf').style.display = isQ ? '' : 'none';
    $$('#rs-ed [data-p]').forEach(function (b) { b.classList.toggle('on', +b.dataset.p === p); });
    if (isQ) { qfRender(); $('#rs-ed .qf').scrollTop = 0; return; }
    var d = edDoc(); d.innerHTML = ED.html[p] != null ? ED.html[p] : (PRISTINE[p] || '');
    $$('.heading-gap', d).forEach(function (g) { g.setAttribute('contenteditable', 'false'); g.textContent = ''; });
    $$('#rs-ed [data-p]').forEach(function (b) { b.classList.toggle('on', +b.dataset.p === p); });
    edNumber(); d.scrollTop = 0;
  }
  function edSelect(b) { $$('#rs-ed .ed-sel').forEach(function (e) { e.classList.remove('ed-sel'); }); ED.sel = b; if (b) b.classList.add('ed-sel'); edNumber(); }
  function edOpen() {
    if (!$('#rs-ed-css')) { var st = document.createElement('style'); st.id = 'rs-ed-css'; st.textContent = ED_CSS; document.head.appendChild(st); }
    close();
    var hq = headingQs();
    var o = document.createElement('div'); o.id = 'rs-ed';
    var tabs = ''; for (var p = 1; p <= 3; p++) if (PRISTINE[p] != null) tabs += '<button data-p="' + p + '">Passage ' + p + '</button>';
    o.innerHTML = '<div class="bx"><div class="hd"><h3>Sửa đề</h3><span class="modes"><button data-m="text" class="on">Bài đọc</button><button data-m="q">Câu hỏi &amp; đáp án</button></span>' + tabs + '<span class="sp"></span><span class="msg"></span>' +
      (SAVED ? '<button class="dg" data-k="reset">Về bản gốc</button>' : '') + '<button data-k="cancel">Huỷ</button><button class="pr" data-k="save">Lưu vĩnh viễn</button></div>' +
      '<div class="tb"><button data-k="skip">Không tính là đoạn (subheading)</button>' +
      (hq.length ? '<select data-k="gapq">' + hq.map(function (h) { return '<option value="' + h.num + '">Câu ' + h.num + '</option>'; }).join('') + '</select><button data-k="gap">Đặt ô kéo heading vào đầu đoạn này</button><button data-k="ungap">Xoá ô heading</button>' : '') +
      '<span class="hint">Bấm vào 1 đoạn để chọn · gõ để sửa chữ · Enter = tách đoạn · Backspace ở đầu đoạn = gộp với đoạn trên</span></div>' +
      '<div class="cols"><div class="doc" contenteditable="true" spellcheck="false"></div><div class="side"></div></div><div class="qf" style="display:none"></div></div>';
    document.body.appendChild(o);
    ED = { p: 0, html: {}, sel: null, mode: 'text', qd: JSON.parse(JSON.stringify(PRISTINE_QD)), qdirty: false };
    var qf = $('.qf', o);
    qf.addEventListener('input', qfInput); qf.addEventListener('change', qfInput);
    var d = edDoc();
    d.addEventListener('click', function (e) { edSelect(edBlock(e.target)); });
    d.addEventListener('keyup', function () { var s = getSelection(); edSelect(edBlock(s && s.anchorNode)); });
    d.addEventListener('input', function () { clearTimeout(ED.t); ED.t = setTimeout(edNumber, 300); });
    o.addEventListener('click', function (e) {
      var b = e.target.closest('button,.side .r[data-i]'); if (!b) return;
      if (b.dataset.m) { if (ED.mode === 'text') ED.html[ED.p] = edDoc().innerHTML; ED.mode = b.dataset.m; $$('#rs-ed .modes button').forEach(function (x) { x.classList.toggle('on', x === b); }); var pp = ED.p; ED.p = 0; return edLoad(pp); }
      if (b.dataset.k === 'addq' || b.dataset.k === 'delq') { qfClick(b); return; }
      if (b.dataset.p) return edLoad(+b.dataset.p);
      if (b.dataset.i != null) { var x = paragraphsIn(d)[+b.dataset.i]; if (x) { edSelect(x.el); x.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return; }
      var k = b.dataset.k;
      if (k === 'cancel') return edClose();
      if (k === 'skip' && ED.sel) { ED.sel.toggleAttribute('data-rs-skip'); return edNumber(); }
      if (k === 'gap' && ED.sel) {
        var num = $('#rs-ed [data-k="gapq"]').value, h = headingQs().filter(function (z) { return String(z.num) === String(num); })[0];
        $$('.heading-gap[data-qnum="' + num + '"]', d).forEach(function (g) { g.remove(); });
        $$('.heading-gap', ED.sel).forEach(function (g) { g.remove(); });
        var g = document.createElement('span'); g.className = 'heading-gap'; g.dataset.qnum = num; g.dataset.group = h.group; g.setAttribute('contenteditable', 'false');
        ED.sel.insertBefore(document.createTextNode(' '), ED.sel.firstChild); ED.sel.insertBefore(g, ED.sel.firstChild);
        var sel = $('#rs-ed [data-k="gapq"]'); if (sel.selectedIndex < sel.options.length - 1) sel.selectedIndex++;
        return edNumber();
      }
      if (k === 'ungap' && ED.sel) { $$('.heading-gap', ED.sel).forEach(function (g) { g.remove(); }); return edNumber(); }
      if (k === 'save') return edSave(false);
      if (k === 'reset') return edSave(true);
    });
    edLoad(curPassage());
  }
  function edClose() { var o = $('#rs-ed'); if (o) o.remove(); ED = null; }
  function edSave(reset) {
    if (reset && !confirm('Xoá mọi chỉnh sửa (bài đọc và câu hỏi), quay về đề gốc?')) return;
    if (ED.mode === 'text') ED.html[ED.p] = edDoc().innerHTML;
    var msg = $('#rs-ed .msg'); msg.textContent = 'Đang lưu…';
    var data = { updatedAt: Date.now(), path: location.pathname };
    for (var p = 1; p <= 3; p++) if (PRISTINE[p] != null) data['p' + p] = edClean(ED.html[p] != null ? ED.html[p] : PRISTINE[p]);
    if (ED.qdirty || (SAVED && SAVED.qd)) data.qd = qdForSave(ED.qd);
    (FBX || Promise.reject(new Error('Chưa đăng nhập'))).then(function (x) {
      var ref = x.fs.doc(x.db, 'readingEdits', EDIT_ID);
      if (x.uid) data.by = x.uid;
      return reset ? x.fs.deleteDoc(ref) : x.fs.setDoc(ref, data);
    }).then(function () { msg.textContent = 'Đã lưu! Đang tải lại…'; setTimeout(function () { location.reload(); }, 600); })
      .catch(function (e) { msg.style.color = '#be123c'; msg.textContent = 'Lỗi lưu: ' + (e && e.message || e); });
  }

  /* ---------- Nút chỉ cho admin ---------- */
  function addBtn() {
    if ($('#rs-btn') || !data()) return;
    var host = $('.header-right'); if (!host) return;
    if (!$('#rs-css')) { var st = document.createElement('style'); st.id = 'rs-css'; st.textContent = CSS; document.head.appendChild(st); }
    var b = document.createElement('button'); b.id = 'rs-btn'; b.type = 'button'; b.textContent = 'Giải đề'; b.title = 'Chế độ giải đề theo phương pháp của giáo viên (chỉ giáo viên thấy)';
    b.onclick = function () { S ? close() : open(); };
    host.insertBefore(b, host.firstChild);
    var be = document.createElement('button'); be.id = 'rs-edit'; be.type = 'button'; be.textContent = 'Sửa đề'; be.title = 'Sửa chia đoạn / ô heading / chữ trong bài — lưu vĩnh viễn'; be.onclick = edOpen;
    host.insertBefore(be, b.nextSibling);
    var box = $('#setup-screen .modal-box');
    if (box && !$('#rs-btn2')) {
      var b2 = document.createElement('button'); b2.id = 'rs-btn2'; b2.type = 'button'; b2.textContent = 'Giải đề cùng giáo viên';
      b2.style.cssText = 'display:block;margin:12px auto 0;background:#1f2937;color:#fde68a;border:0;border-radius:10px;padding:10px 18px;font-weight:700;cursor:pointer';
      b2.onclick = open; box.appendChild(b2);
      var b3 = document.createElement('button'); b3.type = 'button'; b3.id = 'rs-edit2'; b3.textContent = 'Sửa đề'; b3.style.cssText = 'display:block;margin:8px auto 0;background:#f1effb;color:#4b40b8;border:0;border-radius:10px;padding:8px 16px;font-weight:700;cursor:pointer'; b3.onclick = edOpen; box.appendChild(b3);
    }
  }
  function removeBtn() { ['#rs-btn', '#rs-btn2', '#rs-edit', '#rs-edit2'].forEach(function (k) { var b = $(k); if (b) b.remove(); }); close(); }
  function checkAdmin() {
    try { if (localStorage.getItem(CK)) addBtn(); } catch (e) {}
    Promise.all([
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-firestore.js')
    ]).then(function (m) {
      var t0 = Date.now();
      (function wait() {
        var app = m[0].getApps().length ? m[0].getApp() : (Date.now() - t0 > 6000 ? m[0].initializeApp(FB_CONFIG) : null);
        if (!app) return setTimeout(wait, 200);
        m[1].onAuthStateChanged(m[1].getAuth(app), function (u) {
          if (!u) { try { localStorage.removeItem(CK); } catch (e) {} return removeBtn(); }
          m[2].getDoc(m[2].doc((function(F,a){try{return (/iP(hone|ad|od)|CriOS|FxiOS/.test(navigator.userAgent)||(/Safari/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|Android/.test(navigator.userAgent)))?F.initializeFirestore(a,{experimentalForceLongPolling:true}):F.getFirestore(a)}catch(e){return F.getFirestore(a)}})(m[2],app), 'users', u.uid)).then(function (d) {
            var ok = d.exists() && d.data().role === 'admin';
            try { ok ? localStorage.setItem(CK, u.uid) : localStorage.removeItem(CK); } catch (e) {}
            if (ok) FBX = Promise.resolve({ fs: m[2], db: (function(F,a){try{return (/iP(hone|ad|od)|CriOS|FxiOS/.test(navigator.userAgent)||(/Safari/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|Android/.test(navigator.userAgent)))?F.initializeFirestore(a,{experimentalForceLongPolling:true}):F.getFirestore(a)}catch(e){return F.getFirestore(a)}})(m[2],app), uid: u.uid });
            ok ? addBtn() : removeBtn();
          }).catch(function () {});
        });
      })();
    }).catch(function () {});
  }

  window.ReadingSolver = { open: open, close: close, analyse: analyse, edit: edOpen, _enable: addBtn, _qd: function () { return ED ? qdForSave(ED.qd) : null; } };
  (function () { var st = document.createElement('style'); st.textContent = '[data-rs-skip]{font-style:italic}'; document.head.appendChild(st); })();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', checkAdmin); else checkAdmin();
})();
