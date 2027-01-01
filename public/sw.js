// App cho khách: mất mạng vẫn mở được trang báo, hình và kiểu chữ lấy từ máy cho nhanh. Không lưu trang quản lý hay dữ liệu đơn.
const KHO = 'pyvy-1', SAN = ['/mat-mang.html', '/brand/markw.svg', '/brand/mark.svg', '/brand/logo4.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(KHO).then((c) => c.addAll(SAN)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== KHO).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/quan-ly')) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('/mat-mang.html'))); return; }
  if (/^\/(_next\/static|brand|ve|icon)\//.test(u.pathname)) e.respondWith(caches.match(e.request).then((c) => c || fetch(e.request).then((r) => { if (r.ok) { const b = r.clone(); void caches.open(KHO).then((k) => k.put(e.request, b)); } return r; })));
});
