// Storm Cruiser, offline copy, version 39. The game itself comes from the network when there is one, so updates arrive at once.
// The 3D engine and the font have fixed addresses, so the saved copy is used first.
const NAME = 'storm-cruiser-2';
const GAME = ['fleet', 'trial', 'voyage', 'scene', 'ending', 'shapes', 'run', 'storm', 'enemies', 'spells', 'route', 'screen', 'boss', 'bosses', 'hunters', 'sea', 'sky', 'beasts', 'giants', 'giant-shapes', 'growth', 'models', 'icons', 'chart', 'harbour', 'port', 'words', 'sound', 'synth', 'music', 'tongue', 'fit', 'leaves', 'table', 'notes', 'lang/de', 'lang/es', 'lang/fr', 'lang/it', 'lang/pt'].map(f => `game/${f}.js`).concat(['wheel', 'knot', 'rim', 'grip', 'ready', 'board', 'tar', 'bare', 'strip', 'cord', 'lash', 'dry', 'ring', 'pull'].map(f => `game/hud/${f}.webp`), 'version.txt');
const fixed = u => /(^|\.)(jsdelivr\.net|gstatic\.com|googleapis\.com)$/.test(new URL(u).hostname);
// one that is missing does not stop the rest from being saved
const save = (c, list) => Promise.all(list.map(async u => { if (!await c.match(u)) await c.add(u).catch(() => {}); }));
// the game's files must match each other, so a new version of this helper fetches all of them again
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(async c => { await c.addAll(['./', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png']); await Promise.all(GAME.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))); })); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('storm-cruiser-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// the page says what it loaded before this helper was running, so one visit is enough to play offline
self.addEventListener('message', e => { if (Array.isArray(e.data)) e.waitUntil(caches.open(NAME).then(c => save(c, e.data.filter(u => /^https:/.test(u) && fixed(u))))); });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  const own = u.origin === location.origin; if (!own && !fixed(q.url)) return;
  const load = () => fetch(q).then(r => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(q, copy))); } return r; });
  e.respondWith(own ? load().catch(async () => await caches.match(q, { ignoreSearch: true }) || Response.error()) : caches.match(q).then(r => r || load()));
});
