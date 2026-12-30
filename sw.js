// Storm Cruiser, offline copy. The game itself comes from the network when there is one, so updates arrive at once.
// The 3D engine and the font have fixed addresses, so the saved copy is used first.
const NAME = 'storm-cruiser-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(['./', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('storm-cruiser-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  const own = u.origin === location.origin, fixed = /(^|\.)(jsdelivr\.net|gstatic\.com|googleapis\.com)$/.test(u.hostname); if (!own && !fixed) return;
  const load = () => fetch(q).then(r => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(q, copy))); } return r; });
  e.respondWith(own ? load().catch(async () => await caches.match(q, { ignoreSearch: true }) || Response.error()) : caches.match(q).then(r => r || load()));
});
