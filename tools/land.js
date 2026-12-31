// A voyage's own islands (host.land in index.html): do the map in the shaders, the heights the game reads and the pictures agree all along a route?
//   node tools/land.js check      heights, the sliding map, free(), one set() overtaking another. About a minute
//   node tools/land.js grow       repeated set() leaves nothing behind
//   node tools/land.js pictures   tools/out/land-*.png: the voyage camera at islands far north, some of them on the edge where the map repeats
//   node tools/land.js pictures '{"weather":"Gale","style":"real"}'    warm = frames of 0.1 s run first
const { open, OUT } = require('./lib'), fs = require('fs'), path = require('path');
// islands every 160 m on alternate sides of the lane, x = 36, and one on each edge where the map repeats: z = -512, -1536, -2560 and -3584
const isles = [{ x: 100, z: -2900, r: 30, h: 12, seed: 5.5 }, { x: 78, z: -512, r: 26, h: 9, seed: 91.2 }, { x: 0, z: -1536, r: 20, h: 5, seed: 17 }, { x: 84, z: -2560, r: 34, h: 14, seed: 230.7 }, { x: -20, z: -3584, r: 28, h: 10, seed: 61 }];
for (let i = 0, z = 470; z > -3600; i++, z -= 160) if (!isles.some(o => Math.abs(o.z - z) < 90)) isles.push({ x: i % 2 ? 120 + i * 37 % 110 : -40 - i * 53 % 120, z, r: 14 + i * 7 % 19, h: i * 5 % 14, seed: i * 17.7 + 3 });
let fails = 0; const ok = (name, good, more = '') => { if (!good) fails++; console.log(`${good ? 'ok  ' : 'FAIL'} ${name}${more === '' ? '' : ': ' + more}`); };

async function check(p) {
  await p.evaluate(isles => {
    const q = window.__qa, { land } = q.host, f16 = v => { const e = v >> 10 & 31, m = v & 1023, s = v & 32768 ? -1 : 1; return s * (e ? 2 ** (e - 15) * (1 + m / 1024) : m * 2 ** -24); };
    const read = async t => { const { dev } = q.maps(), n = t.width, b = dev.createBuffer({ size: n * n * 8, usage: 9 }), e = dev.createCommandEncoder(); e.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: n * 8 }, [n, n]); dev.queue.submit([e.finish()]); await b.mapAsync(1); const a = new Uint16Array(b.getMappedRange()).slice(); b.destroy(); return a; };
    const ground = () => { const a = new Float32Array(260 * 260); for (let j = 0, o = 0; j < 260; j++) for (let i = 0; i < 260; i++) a[o++] = q.ground(i * 4 - 518.3, j * 4 - 519.7); return a; };
    // the worst difference between the map the shaders read and the heights the game reads, and the row it is in
    const worst = async () => { const { land: t, mid } = q.maps(), a = await read(t), r = { off: 0, z: 0, high: -99, mid }; for (let z = mid - 512; z < mid + 512; z++) for (let x = -500; x < 500; x++) { const h = f16(a[(z + 512 & 1023) * 4096 + (x + 512) * 4]), d = Math.abs(h - q.ground(x + .5, z + .5)); if (d > r.off) { r.off = d; r.z = z; } if (h > r.high) r.high = h; } return r; };
    window.t = { isles, q, land, read, ground, worst, f16 };
  }, isles);
  const a = await p.evaluate(async () => {
    const { land, isles, q, ground } = t; t.home = ground(); t.homeTex = await t.read(q.maps().home); t.kinds = JSON.stringify(q.kinds().map(k => k.slice(0, 2)));
    const t0 = performance.now(), set = await land.set(isles), t1 = performance.now(); await land.set(isles.map(i => ({ ...i, seed: i.seed + 1 }))); const t2 = performance.now(); await land.set(isles);
    let mid = -99, deep = -99, near = 0; const at = q.ground, one = isles[0]; for (let k = 0; k < 720; k++) for (const d of [0, 5, 10]) mid = Math.max(mid, at(one.x + Math.cos(k / 114.6) * d, one.z + Math.sin(k / 114.6) * d)); for (let k = 0; k < 720; k++) for (let d = one.r * 1.375 + 25; d < 125; d += 3) deep = Math.max(deep, at(one.x + Math.cos(k / 114.6) * d, one.z + Math.sin(k / 114.6) * d));
    for (const i of isles) { let h = -99; for (let k = -6; k <= 6; k++) for (let l = -6; l <= 6; l++) h = Math.max(h, at(i.x + k, i.z + l)); if (h > .5) near++; }
    return { set, first: t1 - t0, again: t2 - t1, mid, deep, near, far: at(36, -9000), side: at(505, -2900) };
  });
  ok('set() returns true once the islands are there', a.set, `${isles.length} islands, first ${a.first.toFixed(0)} ms, again ${a.again.toFixed(0)} ms, in software rendering`);
  ok('land above water in the middle of the island at z = -2900', a.mid > 1, a.mid.toFixed(1) + ' m'); ok('at least 2.5 m of water from 1.375 r + 25 m on', a.deep < -2.5, a.deep.toFixed(1) + ' m'); ok('every island stands above the water', a.near === isles.length, `${a.near} of ${isles.length}`); ok('deep sea off the route', a.far === -30 && a.side === -30);
  // sail the route as a ship does, then come to a stop here and there; one stretch goes back south
  const b = await p.evaluate(async () => {
    const { land, worst, q, read } = t, out = []; let z = 640, most = 0; const go = to => { const s = Math.sign(to - z) * 6; while (Math.abs(to - z) > 6) { z += s; const t0 = performance.now(); land.follow(z); most = Math.max(most, performance.now() - t0); } };
    out.push({ at: z, ...await worst() }); for (const to of [300, -120, -500, -380, -1400, -1540, -2560, -2900, -3700]) { go(to); out.push({ at: to, ...await worst() }); }
    // shadows drawn row by row must be those of a map drawn all at once, where both know all the ground 420 m around
    let bad = 0, dark = 0; for (const to of [-3000, -2200, -1500]) {
      go(to); land.follow(z); const { vis, mid } = q.maps(), was = await read(vis); land.follow(z + 2000); land.follow(mid + 138); const now = await read(vis), at = q.maps().mid; if (at !== mid) bad += 1e6;
      for (let r = mid - 64; r < mid + 64; r += 2) for (let x = 0; x < 512; x++) { const o = ((r + 512 & 1023) >> 1) * 2048 + x * 4; if (Math.abs(t.f16(was[o]) - t.f16(now[o])) > .02) bad++; if (t.f16(now[o]) < .5) dark++; }
    }
    return { out, most, bad, dark };
  });
  for (const r of b.out) ok(`map and heights agree with the ship at z = ${r.at}`, r.off < .02 && r.high > .5 && Math.abs(r.at - 138 - r.mid) <= 38, `off by at most ${r.off.toFixed(3)} m (z ${r.z}), highest ${r.high.toFixed(1)} m`);
  ok('shadows drawn strip by strip are those of the whole map', b.bad === 0 && b.dark > 50, `${b.bad} texels differ, ${b.dark} in shade`); console.log(`     follow() takes at most ${b.most.toFixed(1)} ms of the page's time`);
  const c = await p.evaluate(async () => {
    const { land, isles, q, ground, read } = t, back = async () => { const h = ground(), x = await read(q.maps().home), m = q.maps(); return h.every((v, i) => v === t.home[i]) && x.every((v, i) => v === t.homeTex[i]) && m.land === m.home && m.mid === 0 && !m.isles.children.some(i => i.visible) && JSON.stringify(q.kinds().map(k => k.slice(0, 2))) === t.kinds; };
    const on = q.maps().land !== q.maps().home; land.free(); const free = await back(); land.free(); const p0 = land.set(isles); land.free(); const lost = await p0, early = await back();
    const s1 = land.set(isles), s2 = land.set([{ x: 200, z: -100, r: 30, h: 8, seed: 1 }]), r = [await s1, await s2], h = [q.ground(200, -100), q.ground(100, -2900)]; const empty = await land.set([]), sea = q.ground(200, -100); land.free(); return { on, free, lost, early, r, h, empty, sea, end: await back() };
  });
  ok('free() gives back the same heights, map and plants', c.on && c.free && c.end); ok('free() while set() works: free sailing stays', c.lost === false && c.early); ok('of two set() calls the later wins', !c.r[0] && c.r[1] && c.h[0] > 1 && c.h[1] === -30, `${c.r}, ${c.h.map(v => v.toFixed(1))}`); ok('a route without islands is open sea', c.empty && c.sea === -30);
}

// call after call of set(), each seen at two places, must not leave anything behind on the graphics card
async function grow(p) {
  const d = await p.evaluate(async isles => {
    const q = window.__qa, { land } = q.host, { dev } = q.maps(), live = { b: 0, t: 0 }, wrap = (n, k) => { const f = dev[n].bind(dev); dev[n] = o => { const x = f(o), kill = x.destroy.bind(x); let gone = false; live[k]++; x.destroy = () => { if (!gone) live[k]--; gone = true; kill(); }; return x; }; }; wrap('createBuffer', 'b'); wrap('createTexture', 't');
    const out = [], shot = async z => { land.follow(z); await q.shoot(q.presets['Trade wind'], 'paint', [36, z, -1.57], 'iso'); }; for (let i = 0; i < 5; i++) { await land.set(isles.map(o => ({ ...o, seed: o.seed + i }))); await shot(470); await shot(-2850); const m = q.renderer.info.memory; out.push([live.b, live.t, m.geometries, m.textures, q.maps().isles.children.length]); }
    land.free(); return out;
  }, isles);
  ok('set() again and again grows nothing', d.slice(3).every(r => r.every((v, i) => v <= d[2][i])), 'buffers, textures, geometries, textures of three.js, islands: ' + d.map(r => r.join(' ')).join(' | '));
}

async function pictures(p, o) {
  for (const [name, x, z] of [['wrap', 36, -2535], ['north', 52, -2885], ['last', 20, -3575]]) {
    const png = await p.evaluate(async ([isles, x, z, o]) => {
      const q = window.__qa, { host } = q, { K, camera, aim } = host; await host.land.set(isles); host.land.follow(z + 40); host.land.follow(z); host.land.follow(z);
      host.frame = () => { const s = Math.asin(1 / Math.sqrt(3)), d = 100 / (2 * Math.tan(camera.fov * Math.PI / 360)); aim.set(K.x, .5, K.z - 28); camera.position.set(K.x, .5 + d * Math.sin(s), K.z - 28 + d * Math.cos(s)); camera.lookAt(aim); camera.updateMatrixWorld(); };      // as in game/voyage.js
      host.borrowView('iso', 100, true); return q.shoot(q.presets[o.weather], o.style, [x, z, -Math.PI / 2], 'iso');
    }, [isles, x, z, o]);
    const f = path.join(OUT, `land-${name}${o.name}.png`); fs.writeFileSync(f, Buffer.from(png.split(',')[1], 'base64')); console.log(f);
  }
}

(async () => {
  const mode = process.argv[2] || 'check', o = { weather: 'Trade wind', style: 'paint', name: '', warm: 4, w: 760, h: 480, quality: 'medium', ...JSON.parse(process.argv[3] || '{}') }, see = mode === 'pictures';
  const g = await open({ width: see ? o.w : 200, height: see ? o.h : 140, qa: { manual: true, dpr: 1, sky: see ? 2048 : 512, steps: see ? 16 : 4, vol: see ? 32 : 8, rings: see ? 200 : 60, segs: see ? 280 : 80, dt: .1, craft: 'yacht', warm: see ? o.warm : 1, gfxSet: { quality: see ? o.quality : 'low' } } });
  await g.p.waitForFunction(() => __qa.shoot, null, { timeout: 45000, polling: 100 });
  await (see ? pictures(g.p, o) : mode === 'grow' ? grow(g.p) : check(g.p));
  const bad = [...g.errors, ...await g.p.evaluate(() => __qa.errors.map(String))]; ok('no errors in the page', !bad.length, bad[0] || ''); await g.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
