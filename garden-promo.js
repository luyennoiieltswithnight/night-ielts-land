/* Thông báo đua top Khu vườn trên mây — hiện ở trang chủ mỗi lần mở web (mỗi phiên 1 lần), bấm X mới vào trang. */
(function () {
  try { if (sessionStorage.getItem('nvGardenPromo') === '1') return; } catch (e) {}
  var IMG = '/khoahoc/img/ira/garden/';
  var mo = new Date(Date.now() + 7 * 36e5).getUTCMonth() + 1;
  function show() {
    if (document.getElementById('nvgp')) return;
    var st = document.createElement('style');
    st.textContent = '#nvgp{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(20,18,48,.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:"Plus Jakarta Sans",system-ui,sans-serif;animation:nvgpIn .25s ease}' +
      '@keyframes nvgpIn{from{opacity:0}to{opacity:1}}' +
      '#nvgp .c{position:relative;width:100%;max-width:440px;border-radius:30px;overflow:hidden;background:linear-gradient(160deg,#1B1F4B,#2B2F6E 60%,#4C3F91);color:#fff;box-shadow:0 30px 80px rgba(0,0,0,.4);animation:nvgpUp .35s cubic-bezier(.2,.9,.3,1.2)}' +
      '@keyframes nvgpUp{from{transform:translateY(30px) scale(.96)}to{transform:none}}' +
      '#nvgp .x{position:absolute;top:14px;right:14px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:22px;line-height:1;cursor:pointer;display:grid;place-items:center;z-index:2}' +
      '#nvgp .art{display:flex;align-items:flex-end;justify-content:center;gap:6px;padding:26px 20px 0;background:radial-gradient(circle at 50% 120%,rgba(255,214,107,.35),transparent 65%)}' +
      '#nvgp .art img{height:92px;filter:drop-shadow(0 8px 14px rgba(0,0,0,.25))}#nvgp .art img.s{height:66px}' +
      '#nvgp .b{padding:16px 24px 24px;text-align:center}' +
      '#nvgp .k{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#FFD66B;background:rgba(255,214,107,.14);padding:5px 12px;border-radius:999px}' +
      '#nvgp h2{margin:10px 0 6px;font-size:22px;line-height:1.25;font-weight:800}' +
      '#nvgp p{margin:0 0 14px;color:#D6D8F5;font-size:14px;line-height:1.55}' +
      '#nvgp .pz{display:grid;gap:8px;margin:0 0 16px;text-align:left}' +
      '#nvgp .pz div{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:16px;background:rgba(255,255,255,.08)}' +
      '#nvgp .pz i{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:900;color:#fff}' +
      '#nvgp .pz b{display:block;font-size:14.5px}#nvgp .pz small{color:#C9CCF2;font-size:12px}' +
      '#nvgp .go{display:block;width:100%;padding:14px;border:0;border-radius:999px;background:linear-gradient(90deg,#FFD66B,#FF9E5E);color:#2A1A08;font:800 15px "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer;text-decoration:none;box-shadow:0 10px 24px rgba(255,158,94,.35)}' +
      '#nvgp .ft{margin-top:10px;font-size:11.5px;color:#A9ACE0}';
    document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'nvgp'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = '<div class="c"><button class="x" type="button" aria-label="Đóng">&times;</button>' +
      '<div class="art"><img class="s" src="' + IMG + 'gardening_jouro.webp" alt=""><img src="' + IMG + 'flower_seichou9.webp" alt=""><img class="s" src="' + IMG + 'gardening_man.webp" alt=""></div>' +
      '<div class="b"><span class="k">Đua top tháng ' + mo + '</span>' +
      '<h2>Khu vườn trên mây</h2>' +
      '<p>Học từ vựng bằng cách nghe – gõ để tưới cây. Mỗi cây tính điểm theo tầng: tầng cao nhất (Vườn hoa) 6 điểm, Hoa 5, Nụ 4… Mầm 2; hạt giống mới nhập chưa tính điểm. Ai tổng điểm vườn cao nhất cuối tháng sẽ nhận:</p>' +
      '<div class="pz"><div><i style="background:#F5B700">1</i><span><b>Hạng 1 · 1 tháng gói Astra</b><small>Miễn phí — mở tất cả khoá học + AI chấm không giới hạn</small></span></div>' +
      '<div><i style="background:#A9B4C2">2</i><span><b>Hạng 2 · 1 tháng gói Pro</b><small>Miễn phí — AI chấm Speaking, Writing không giới hạn</small></span></div></div>' +
      '<a class="go" href="/vuon.html?board=1">Vào vườn và xem bảng xếp hạng</a>' +
      '<div class="ft">Bảng xếp hạng nằm ở mục “Thăm vườn bạn”.</div></div></div>';
    document.body.appendChild(d);
    var close = function () { try { sessionStorage.setItem('nvGardenPromo', '1'); } catch (e) {} d.remove(); };
    d.querySelector('.x').onclick = close;
    d.querySelector('.go').onclick = function () { try { sessionStorage.setItem('nvGardenPromo', '1'); } catch (e) {} };
  }
  // đợi màn hình "Đang tải tài khoản" tắt rồi mới hiện
  var n = 0;
  (function wait() { var b = document.getElementById('nv-boot'); if (document.body && (!b || b.classList.contains('out')) || ++n > 40) return show(); setTimeout(wait, 250); })();
})();
