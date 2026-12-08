/* Service Worker میز خدمات ألو شتاب — v2 (پیام ۲۳): کش دارایی‌ها + کاتالوگ‌های API */
const CACHE = 'aloshetab-v2';
const ASSETS = ['/', '/manifest.webmanifest', '/icon.svg'];
// کاتالوگ‌ها ۵ دقیقه تازه می‌مانند و آفلاین هم آخرین نسخه را نشان می‌دهند
const CATALOG_APIS = ['/api/services', '/api/products'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const isCatalogApi = CATALOG_APIS.some((p) => url.pathname === p);
  if (e.request.method !== 'GET') return;
  if (url.pathname.startsWith('/api/') && !isCatalogApi) return; // بقیهٔ API همیشه شبکه
  const isStatic = /\.(png|jpg|jpeg|svg|webp|ico|css|js|woff2?)$/.test(url.pathname) || url.pathname.startsWith('/_next/static/');
  if (isStatic) {
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      }))
    );
    return;
  }
  // صفحات + کاتالوگ‌ها: network-first با fallback به کش
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((hit) => hit || caches.match('/')))
  );
});
