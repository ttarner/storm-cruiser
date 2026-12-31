// Checks the routes that game/route.js makes, over many seeds, without a browser: order, room, depth, detours, tentacles and finds.
// The land is a copy in JavaScript of wgsl-land in index.html (its noise is not bit for bit the same, so shores differ in detail, not in size). tools/land.js checks the real thing.
//   node tools/route.js [seeds]      node tools/route.js show SEED
const path = require('path'), { pathToFileURL } = require('url'), load = f => import(pathToFileURL(path.join(__dirname, '../game', f)).href);
let bad = 0; const check = (ok, t) => { console.log(ok ? '  ok  ' : '  FAIL', t); if (!ok) bad++; }, mid = a => [...a].sort((p, q) => p - q)[a.length >> 1];
const fr = v => v - Math.floor(v), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { let a = fr(x * .1031), b = fr(y * .1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), q = t => t * t * t * (t * (t * 6 - 15) + 10), u = q(x - i), v = q(y - j); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fbm = (x, y, n) => { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * vn(x, y); [x, y] = [1.6 * x - 1.2 * y + 7.3, 1.2 * x + 1.6 * y + 7.3]; a *= .5; } return s / (1 - a); };
const depth = (I, px, pz) => { const c = Math.cos(I.seed), s = Math.sin(I.seed), qx = px - I.x, qz = pz - I.z, x = (Math.hypot(qx * c - qz * s, (qx * s + qz * c) * 1.35) / I.r - 1 + (fbm(px / (I.r * .62) + I.seed, pz / (I.r * .62) + I.seed, 5) - .5) * .75) * I.r, o = Math.max(x, 0); return o ? -(-o * .075 - o * o * .003 + (fbm(px / 9, pz / 9, 3) - .5) * step(3, 20, o) * 1.4) : -1; };

(async () => {
  const { ROUTE, makeRoute, alongOf, acrossOf, place, shoreOf, deepOf, landOf, partAt } = await load('route.js'), { routeOf, RING } = await load('run.js'), { TENTACLE, SHIP } = await load('enemies.js'), V = ROUTE.vref, far = (a, b) => Math.hypot(a.along - b.along, a.across - b.across);
  if (process.argv[2] === 'show') { const r = routeOf(+process.argv[3] || 1); console.table([...r.islands, ...r.obstacles.map(o => ({ id: '-', ...o })), ...r.tentacles.map(o => ({ id: 'tentacle', ...o })), ...r.loot].map(({ id, kind, along, across, r, ring }) => ({ id, kind, along, across, r, ring })).sort((a, b) => a.along - b.along)); return; }
  const n = +process.argv[2] || 1000, routes = Array.from({ length: n }, (_, s) => routeOf(s)), all = f => routes.every(f), most = f => Math.max(...routes.map(f)), least = f => Math.min(...routes.map(f));
  console.log(`\n${n} routes, ${ROUTE.length} m at ${V} m/s`);
  check(JSON.stringify(routeOf(5)) === JSON.stringify(routeOf(5)) && new Set(routes.map(r => JSON.stringify(r.islands))).size === n, 'the same seed gives the same route, and every seed another');
  check(all(r => [...r.islands, ...r.obstacles, ...r.tentacles, ...r.loot].every(o => Math.abs(alongOf(o.x, o.z) - o.along) < 1e-6 && Math.abs(acrossOf(o.x, o.z) - o.across) < 1e-6)), 'places agree with the lane');
  const count = (r, k) => r.islands.filter(i => i.kind === k).length, special = r => r.islands;
  check(all(r => r.islands.length === 7 && count(r, 'yard') === 2 && count(r, 'cursed') === 1 && count(r, 'merchant') <= 1 && count(r, 'shards') >= 3), `7 special islands: 2 shipyards, 1 cursed, ${(routes.reduce((s, r) => s + count(r, 'merchant'), 0) / n * 100).toFixed(0)}% with a merchant, the rest shards`);
  check(all(r => r.islands.find(i => i.kind === 'yard').along < ROUTE.length / 2 && r.islands[0].kind === 'shards' && r.islands[0].along < ROUTE.length / 3), 'a shipyard in the first half, shards in the first third');
  let gap = 1e9, pairs = 0; for (const r of routes) for (let i = 1; i < 7; i++) { const a = r.islands[i - 1], b = r.islands[i], d = b.along - a.along; if (d < 60 && a.across * b.across < 0) pairs++; else gap = Math.min(gap, d); }
  check(gap >= 30 * V && pairs === n, `special islands are ${(gap / V).toFixed(0)} s apart or more, and each route has one choice between two`);
  const lit = Array.from({ length: n }, (_, s) => routeOf(s, { light: true })); let odd = 0; lit.forEach((r, s) => { const was = routes[s], i = r.islands.findIndex(i => i.kind === 'light'), a = r.islands[i], b = was.islands[i]; if (count(r, 'light') !== 1 || !i || !['shards', 'merchant'].includes(b.kind) || a.along < ROUTE.length / 4 || a.along > ROUTE.length * 3 / 4 || a.x !== b.x || a.ring !== b.ring || !landOf(r).some(l => l.x === a.x) || JSON.stringify({ ...r, islands: r.islands.filter(q => q !== a) }) !== JSON.stringify({ ...was, islands: was.islands.filter(q => q !== b) })) odd++; });
  check(!odd, `with a lighthouse the route is the same but for one island in its middle half, ${(lit.filter((r, s) => count(routes[s], 'merchant') > count(r, 'merchant')).length / n * 100).toFixed(0)}% of the time the merchant`);
  const clear = least(r => Math.min(...[...r.islands, ...r.obstacles].map(i => Math.abs(i.across) - deepOf(i.r)))); check(clear >= 12, `the straight way is free and deep, ${clear.toFixed(0)} m to each side at least`);
  check(all(r => r.islands.every(i => Math.abs(i.across) - i.ring >= 14)), 'no ring is claimed by sailing straight'); check(all(r => landOf(r).every(i => i.x > -200 && i.x < 270)), 'all land lies in the corridor'); check(all(r => r.obstacles.every(o => r.islands.every(i => far(o, i) >= i.ring + shoreOf(o.r)))), 'plain islands stay out of the rings');
  const side = r => r.islands.map(i => 2 * (Math.hypot(80, Math.abs(i.across) - i.ring + 6) - 80) / V), cost = routes.flatMap(side).sort((a, b) => a - b); console.log(`        a detour costs ${cost[0].toFixed(0)} to ${cost.at(-1).toFixed(0)} s, ${mid(cost).toFixed(0)} in the middle; ${least(r => r.obstacles.length)} to ${most(r => r.obstacles.length)} plain islands, ${least(r => r.tentacles.length)} to ${most(r => r.tentacles.length)} tentacles, ${least(r => r.loot.length)} to ${most(r => r.loot.length)} finds`);
  const near = least(r => { let g = 1e9; for (const a of r.tentacles) for (const b of r.tentacles) if (a !== b) g = Math.min(g, far(a, b)); return g; }); check(near > 2 * (TENTACLE.r + SHIP.beam) + 20, `no two tentacles close the way: ${near.toFixed(0)} m apart at least`);
  check(all(r => r.tentacles.every((t, i) => !i || t.along >= r.tentacles[i - 1].along)), 'tentacles are listed in order'); check(all(r => r.loot.every(l => Math.abs(l.across) >= 18 && r.tentacles.every(t => far(t, l) >= 18))), 'finds lie off the straight line and away from tentacles');
  let empty = 0; for (const r of routes) { const at = [0, ...[...r.islands, ...r.tentacles, ...r.loot].map(o => o.along), ROUTE.length].sort((a, b) => a - b); for (let i = 1; i < at.length; i++) empty = Math.max(empty, at[i] - at[i - 1]); } check(empty / V <= 40, `never more than ${(empty / V).toFixed(0)} s without something to see, choose or avoid`);
  check(partAt(ROUTE, 0).every > 0 && partAt(ROUTE, ROUTE.length * .5).every === 0 && partAt(ROUTE, 9e9) === ROUTE.parts.at(-1), 'the rhythm has a part for every place');

  console.log('\nDepth round the islands'); let wide = 0, thin = 9e9, dry = 0, seen = 0;
  for (const r of routes.slice(0, 60)) for (const I of landOf(r)) {
    seen++; const isl = r.islands.find(i => i.x === I.x && i.z === I.z); let last = 0; for (let k = 0; k < 40; k++) { const g = k / 40 * Math.PI * 2; for (let d = I.r * 1.5 + 30; d > 0; d -= 1) if (depth(I, I.x + Math.cos(g) * d, I.z + Math.sin(g) * d) < 2.3) { last = Math.max(last, d - deepOf(I.r)); if (isl && Math.abs(Math.cos(g) - -Math.sign(isl.across)) < .3) thin = Math.min(thin, isl.ring - d); break; } } wide = Math.max(wide, last);
    if (depth(I, I.x, I.z) > 0) dry++;
  }
  check(wide <= 1, `on ${seen} islands no shallows reach further than route.js expects (${wide.toFixed(1)} m past it at most)`); check(!dry, 'each has land in its middle');
  const chord = 2 * Math.sqrt(40 ** 2 - (40 - thin / 2) ** 2); check(thin >= 4 && chord / V > RING.stay, `at least ${thin.toFixed(0)} m of deep water inside each ring on the side of the lane`);
  void place; void special; void makeRoute; console.log(bad ? `\n${bad} checks failed` : '\nAll good'); process.exit(bad ? 1 : 0);
})();
