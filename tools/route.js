// Checks the route in game/route.js on the real sea bed: depth, clearance, rings, detours and tentacle spots. The first run
// opens the page once (about 10 s) and keeps the heights in tools/out; after that it takes about a second.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { open, OUT, page } = require('./lib');
let bad = 0; const check = (ok, t) => { console.log(ok ? '  ok  ' : '  FAIL', t); if (!ok) bad++; };
const html = fs.readFileSync(page, 'utf8'), wgsl = html.match(/id="wgsl-land">([\s\S]*?)<\/script>/)[1];
const X0 = -190, Z0 = -511, NX = 460, NZ = 1022, SEA = 7, DEEP = 2.5;       // DEEP: 1.45 m of keel plus room for a wave trough
const KEEL = [[3.7, .25], [1.2, 1.45], [-.4, 1.45], [-3.6, .75]];          // where the yacht can touch, from drive() in index.html
const TENT = 6, FREE = 14, HULL = 1.6;                                     // a tentacle blocks 6 m round its spot; free water it must leave
const bed = async () => {
  const f = path.join(OUT, `ground-${crypto.createHash('sha1').update(wgsl + X0 + Z0 + NX + NZ).digest('hex').slice(0, 10)}.bin`);
  if (!fs.existsSync(f)) {
    const o = await open({ width: 200, height: 150, qa: { manual: true } });
    try {
      await o.p.waitForFunction(() => __qa.ground, null, { timeout: 90000, polling: 200 });
      const s = await o.p.evaluate(([x0, z0, nx, nz]) => { const h = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = __qa.ground(x0 + i, z0 + j); const b = new Uint8Array(h.buffer); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t); }, [X0, Z0, NX, NZ]);
      fs.writeFileSync(f, Buffer.from(s, 'base64'));
    } finally { await o.close(); }
  }
  const b = fs.readFileSync(f), H = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  return (x, z) => { const u = x - X0, v = z - Z0, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > NX - 2 || j > NZ - 2) return -30; const a = u - i, c = v - j, o = j * NX + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - c) + (H[o + NX] * (1 - a) + H[o + NX + 1] * a) * c; };
};
(async () => {
  const load = f => import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, '../game', f)).toString('base64')), { ROUTE: R, alongOf, acrossOf, place } = await load('route.js'), { STORM, stormSpeed } = await load('storm.js'), STAY = 2; // STAY: RING.stay in run.js
  const ground = await bed(), depth = (l, a) => -ground(...place(l, a)), isl = R.islands.map(i => ({ ...i, along: alongOf(i.x, i.z), across: acrossOf(i.x, i.z) }));
  const touches = (x, z, h, spare = 0) => KEEL.some(([a, d]) => ground(x + a * Math.cos(h), z + a * Math.sin(h)) > -(d + spare));

  console.log('\nLane');
  let low = 99, shore = 999, where = ''; for (let l = 0; l <= R.length; l++) { low = Math.min(low, depth(l, 0)); for (let a = -80; a <= 80; a++) if (depth(l, a) < 0 && Math.abs(a) < shore) { shore = Math.abs(a); where = `${l} m along, ${a < 0 ? 'left' : 'right'}`; } }
  check(alongOf(...place(R.length, 0)) === R.length && R.vref === SEA && acrossOf(...place(5, 7)) === 7 && R.start.h === -Math.PI / 2, `${R.length} m long at ${SEA} m/s, and the helpers agree with each other`);
  check(low > DEEP, `never grounds: at least ${low.toFixed(1)} m of water`); check(shore >= 25, `nearest shore is ${shore} m away (${where})`);

  console.log('\nRings');
  for (const i of isl) {
    const side = -Math.sign(i.across), edge = Math.abs(i.across) - i.ring; let min = 99, deep = 0;
    for (let d = -45; d <= 45; d++) { const g = d * Math.PI / 180, at = r => depth(i.along + r * Math.sin(g), i.across + side * r * Math.cos(g)); min = Math.min(min, at(i.ring)); for (let r = i.ring; r > 0; r -= .5) if (at(r) < DEEP) { deep = Math.max(deep, r); break; } }
    const band = i.ring - deep, chord = 2 * Math.sqrt(i.ring ** 2 - (i.ring - band / 2) ** 2);
    check(min > DEEP, `${i.id}: at least ${min.toFixed(1)} m of water at the edge on the lane side; ${band.toFixed(1)} m of deep water inside it`);
    check(chord / SEA > STAY + 1, `${i.id}: a straight pass halfway into that water stays ${(chord / SEA).toFixed(1)} s`);
    check(edge >= 8, `${i.id}: the ring starts ${edge} m from the lane, so it is never claimed by sailing straight`);
    check(Math.abs(i.across) + i.ring <= R.half, `${i.id}: inside the corridor`);
  }

  // A plain helmsman at a steady pace who cannot turn tighter than 12 m: steers for the next point and round tentacles.
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, turn = d => Math.atan2(Math.sin(d), Math.cos(d));
  const voyage = (ids, early, s) => {
    let [x, z] = place(0, s.a), h = R.start.h + s.h, t = 0; const dt = .05, stay = {}, todo = [], out = { ground: 0, close: 99, back: 0 };
    for (const i of isl.filter(i => ids.includes(i.id))) { const aim = i.across - Math.sign(i.across) * (i.ring - 5), off = Math.abs(aim); if (!early) todo.push([i.along - off - 10, 0]); todo.push([i.along - 6, aim, i.id]); if (!early) todo.push([i.along + off + 10, 0]); }
    todo.push([R.length + 60, 0]);
    while (alongOf(x, z) < R.length && t < 600) {
      const l = alongOf(x, z), a = acrossOf(x, z); while (todo.length > 1 && (todo[0][2] ? stay[todo[0][2]] >= STAY : l > todo[0][0] - 8)) todo.shift();
      const [tl, ta, id] = todo[0]; let gl = tl, ga = ta; if (id && Math.hypot(tl - l, ta - a) < 14) gl = l + 25;                                    // inside: run on past the island
      if (!id) gl = Math.min(tl, Math.max(l + 25, l + Math.abs(a - ta)));                                                                           // back to the lane at up to 45 degrees
      let want = Math.atan2(-(gl - l), ga - a);
      for (const k of R.tentacles) { const [kx, kz] = place(k.along, k.across), dx = kx - x, dz = kz - z, D = Math.hypot(dx, dz), e = turn(want - Math.atan2(dz, dx)), clear = Math.asin(Math.min(1, 11 / Math.max(D, 11))); if (D < 60 && Math.abs(e) < clear) want += (e < 0 ? -1 : 1) * (clear - Math.abs(e)); out.close = Math.min(out.close, D); }
      h += Math.max(-1, Math.min(1, turn(want - h) / .2)) * SEA / 12 * dt; x += SEA * Math.cos(h) * dt; z += SEA * Math.sin(h) * dt; t += dt;
      if (touches(x, z, h, .4)) out.ground++; for (const i of isl) if (Math.hypot(x - i.x, z - i.z) < i.ring) stay[i.id] = (stay[i.id] || 0) + dt;
    }
    return { ...out, t, stay, end: Math.abs(acrossOf(x, z)) };
  };
  const spare = (() => { let s = STORM.from, t = 0; for (; s < R.length; t += .01) s += stormSpeed(t, SEA) * .01; return t - R.length / SEA; })();
  console.log(`\nDetours at ${SEA} m/s, 10 starts each; ${spare.toFixed(0)} s to spare before the storm reaches the finish`);
  const starts = [...Array(10)].map(() => ({ a: rnd() * 16 - 8, h: rnd() * .8 - .4 })), base = starts.map(s => voyage([], true, s));
  check(base.every(b => !b.ground && !b.stay.repair && !b.stay.spell && b.close > TENT + HULL), `straight on: no visit by accident, nothing touched, ${(base.reduce((s, b) => s + b.t, 0) / 10).toFixed(0)} s`);
  for (const ids of [['repair'], ['spell'], ['repair', 'spell']]) for (const early of [true, false]) {
    const v = starts.map(s => voyage(ids, early, s)), good = v.filter(o => !o.ground && o.end < 10 && ids.every(i => o.stay[i] >= STAY) && o.close > TENT + HULL), extra = v.map((o, i) => o.t - base[i].t);
    check(good.length === 10, `${ids.join(' and ')}, ${early ? 'aimed for early' : 'turning off at 45 degrees'}: ${good.length} of 10 visit and return, ${Math.min(...extra).toFixed(1)} to ${Math.max(...extra).toFixed(1)} s extra`);
  }

  console.log('\nTentacles'); const K = R.tentacles;
  check(K.length >= 6 && K.length <= 10 && K.every(k => k.along > 80 + TENT), `${K.length} spots, none in the first 80 m`);
  const room = (k, side) => { let n = 0; for (let a = k.across + side * TENT; Math.abs(a) < R.half; a += side * .5) { if (depth(k.along, a) < DEEP || K.some(o => o !== k && Math.hypot(o.along - k.along, o.across - a) < TENT)) break; n += .5; } return n; };
  for (const k of K) { const l = room(k, -1), r = room(k, 1); check(Math.max(l, r) >= FREE && depth(k.along, k.across) > DEEP, `${k.along} m along, ${k.across} across: ${l} m free on the left, ${r} on the right, ${depth(k.along, k.across).toFixed(1)} m deep`); }
  // can a 14 m wide passage be followed all the way, without leaving what an upright phone shows (23 m each side of the lane)?
  let open1 = new Set([...Array(47)].map((_, i) => i - 23)); const free = (l, a) => Math.abs(a) <= 23 && depth(l, a - 7) > DEEP && depth(l, a + 7) > DEEP && K.every(k => Math.hypot(k.along - l, k.across - a) > TENT + FREE / 2);
  let shut = 0; for (let l = 0; l <= R.length && !shut; l += 2) { const n = new Set(); for (const a of open1) for (const d of [-1, 0, 1]) if (free(l, a + d)) n.add(a + d); open1 = n; if (!n.size) shut = l; }
  check(!shut, shut ? `the lane closes at ${shut} m` : 'a 14 m wide way stays open along the lane, inside one upright phone screen');
  let pair = 999; K.forEach((k, i) => K.slice(i + 1).forEach(o => { pair = Math.min(pair, Math.hypot(k.along - o.along, k.across - o.across)); })); check(pair >= 2 * TENT + 2 * FREE, `no two spots work as a pair: ${pair.toFixed(0)} m apart at least`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
