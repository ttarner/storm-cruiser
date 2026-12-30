// Storm Cruiser, offline copy. The game itself comes from the network when there is one, so updates arrive at once.
// The 3D engine and the font have fixed addresses, so the saved copy is used first.
const NAME = 'storm-cruiser-2';
const GAME = ['fleet', 'trial', 'voyage', 'run', 'storm', 'enemies', 'spells', 'route', 'screen'].map(f => `game/${f}.js`);
const fixed = u => /(^|\.)(jsdelivr\.net|gstatic\.com|googleapis\.com)$/.test(new URL(u).hostname);
// one that is missing does not stop the rest from being saved
const save = (c, list) => Promise.all(list.map(async u => { if (!await c.match(u)) await c.add(u).catch(() => {}); }));
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(async c => { await c.addAll(['./', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png']); await save(c, GAME); })); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('storm-cruiser-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// the page says what it loaded before this helper was running, so one visit is enough to play offline
self.addEventListener('message', e => { if (Array.isArray(e.data)) e.waitUntil(caches.open(NAME).then(c => save(c, e.data.filter(u => /^https:/.test(u) && fixed(u))))); });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  const own = u.origin === location.origin; if (!own && !fixed(q.url)) return;
  const load = () => fetch(q).then(r => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(q, copy))); } return r; });
  e.respondWith(own ? load().catch(async () => await caches.match(q, { ignoreSearch: true }) || Response.error()) : caches.match(q).then(r => r || load()));
});
