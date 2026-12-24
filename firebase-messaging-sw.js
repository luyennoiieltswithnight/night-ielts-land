/*
 * NIGHT IELTS — service worker nhận thông báo đẩy (Firebase Cloud Messaging).
 * Phải nằm ở GỐC web (nightielts.id.vn/firebase-messaging-sw.js) để nhận thông báo cả khi web đã tắt.
 * Thông báo do Apps Script "Night IELTS Thông báo" gửi; FCM tự hiện và bấm vào sẽ mở đúng link bài.
 */
importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyCmeN49M4oI78ZPWDhMlbisDOLaMJp2mb8",
  authDomain: "login.nightielts.id.vn",
  projectId: "night-ielts-land",
  storageBucket: "night-ielts-land.firebasestorage.app",
  messagingSenderId: "408519436407",
  appId: "1:408519436407:web:a9f0b9ba23368b54427e72"
});

firebase.messaging();

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

/* ---------- Tăng tốc (10/12): lưu sẵn file tĩnh trên máy để mở web nhanh ----------
   - File có số phiên bản (?v=...) và thư viện CDN: lấy ngay từ máy, không hỏi lại mạng.
   - Trang HTML và file không có phiên bản: hỏi mạng trước; mạng chậm quá 1,5 giây thì dùng bản đã lưu (lần sau sẽ là bản mới).
   - Không đụng tới Firebase/API/AI/audio. */
const NV_CACHE = 'nv-static-v1';
const NV_CDN = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|unpkg\.com|cdn\.jsdelivr\.net|www\.gstatic\.com\/firebasejs)\//;
const NV_SKIP = /\/__\/|firebase-messaging-sw\.js|\.(mp3|m4a|wav|mp4|webm)(\?|$)|\/api\//;
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = req.url, same = url.startsWith(self.location.origin + '/');
  if (!same && !NV_CDN.test(url)) return;
  if (NV_SKIP.test(url)) return;
  const immutable = !same || /[?&]v=/.test(url) || /\/khoahoc\/img\//.test(url);
  // JS / CSS của chính web: mở ngay từ máy. Vẫn hỏi lại mạng ở nền để lỡ sửa file mà quên đổi ?v= thì lần sau có bản mới, nhưng:
  // 24/12: mỗi file chỉ hỏi lại 30 phút một lần và chờ trang tải xong đã. Trước đó MỌI lần mở trang đều hỏi lại MỌI file; cứ có bản web mới là
  // GitHub coi tất cả là file mới, máy học viên tải lại hết, giành mạng với chính trang đang mở.
  if (same && /\.(js|css)\?/.test(url)) {
    e.respondWith(caches.open(NV_CACHE).then((c) => c.match(req).then((hit) => {
      const luu = (res) => {
        if (!res || !res.ok) return res;
        const h = new Headers(res.headers); h.set('x-nv-luc', String(Date.now())); h.delete('content-encoding'); h.delete('content-length');
        return res.clone().blob().then((b) => c.put(req, new Response(b, { status: 200, headers: h }))).catch(() => {}).then(() => res);
      };
      const mang = () => fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
      if (!hit) return mang().then((res) => { e.waitUntil(Promise.resolve(luu(res)).catch(() => {})); return res; });
      if (!(Date.now() - Number(hit.headers.get('x-nv-luc') || 0) < 30 * 60e3)) e.waitUntil(new Promise((r) => setTimeout(r, 5000)).then(mang).then(luu).catch(() => {}));
      return hit;
    })));
    return;
  }
  if (immutable) {
    e.respondWith(caches.open(NV_CACHE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()).catch(() => {});
      return res;
    }))));
    return;
  }
  // HTML / file không có phiên bản: mạng trước, chậm thì dùng bản đã lưu
  e.respondWith(caches.open(NV_CACHE).then((c) => {
    const net = fetch(req).then((res) => { if (res && res.ok) c.put(req, res.clone()).catch(() => {}); return res; });
    return c.match(req, { ignoreSearch: req.mode === 'navigate' }).then((hit) => {
      if (!hit) return net;
      return Promise.race([net.catch(() => hit), new Promise((r) => setTimeout(() => r(hit), 1500))]);
    });
  }));
});
/* dọn bớt khi bộ nhớ đệm quá lớn */
self.addEventListener('activate', (e) => e.waitUntil(caches.open(NV_CACHE).then((c) => c.keys().then((ks) => {
  if (ks.length > 600) return Promise.all(ks.slice(0, ks.length - 400).map((k) => c.delete(k)));
}))));
