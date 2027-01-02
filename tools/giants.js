// The three great enemies of the later routes and the face in the storm: their numbers, and pictures of their moments in tools/out/giants-NAME.png, in the voyage's own weather and view. One page for all of them; about 25 seconds and then a few for each.
// ALONE=1 leaves out the rest of the voyage, which is quicker
//   node tools/giants.js check                triangles, finite places, what bending them costs. No browser
//   node tools/giants.js shoot [moment ...]   see MOMENTS below
// W and H the size of the picture, 390 x 844 at first; ZOOM=2 looks twice as near; STAGE=0..2; HEAD=radians turns the leviathan and the witch; SHIP=x,z moves the ship from where the moment puts it; NAME is put behind the names
const { open, OUT } = require('./lib'), fs = require('fs'), path = require('path');
// boss: whose fight. ship: metres from the boss, across and down the screen. foe: put over its fields, at the moment of the picture. run: called before it. face: the storm behind the ship, 1 to 3. end: seconds since it was beaten
const MOMENTS = {
  witch: { boss: 'witch', ship: [6, 34], foe: { state: 'rule' } }, cast: { boss: 'witch', ship: [6, 34], foe: { state: 'cast' }, wait: 1 }, turning: { boss: 'witch', ship: [-6, 34], event: { type: 'turning', flow: 2.7 }, wait: .8 }, witchend: { boss: 'witch', ship: [6, 34], end: [1.4, 2.8, 4.4] },
  shadow: { boss: 'leviathan', ship: [0, 30], foe: { state: 'shadow', t: 2 } }, rise: { boss: 'leviathan', ship: [0, 30], foe: { state: 'rise', t: .95 } }, up: { boss: 'leviathan', ship: [0, 30], foe: { state: 'up', t: 1 } }, gape: { boss: 'leviathan', ship: [14, 32], foe: { state: 'gape', t: 1.9 }, wait: 1 }, sink: { boss: 'leviathan', ship: [0, 30], foe: { state: 'sink', t: .7 } },
  tail: { boss: 'leviathan', ship: [0, 34], foe: { state: 'tail', t: .8 }, tail: .8, wait: .6 }, slam: { boss: 'leviathan', ship: [0, 34], foe: { state: 'tail', t: 1.25 }, tail: 1.24, wait: .6 }, leviathanend: { boss: 'leviathan', ship: [0, 30], end: [1.2, 2.8, 4.4] },
  north: { boss: 'face', at: -Math.PI / 2 }, east: { boss: 'face', at: 0 }, south: { boss: 'face', at: Math.PI / 2 }, west: { boss: 'face', at: Math.PI }, come: { boss: 'face', at: -Math.PI / 2, foe: { state: 'come', t: .8 } }, aim: { boss: 'face', at: -Math.PI / 2, foe: { state: 'aim', t: .9 }, wait: .6 }, strike: { boss: 'face', at: 0, foe: { state: 'cast', t: .5 }, wait: .5 }, faceend: { boss: 'face', at: -Math.PI / 2, end: [1.6, 2.8, 4] },
  hint: { face: 1, clock: 9.3 }, longer: { face: 2, clock: 7 }, always: { face: 3, clock: 11 },
};
async function check() {
  const url = (f, ...swap) => { let s = fs.readFileSync(path.join(__dirname, '../game', f), 'utf8'); for (const [a, b] of swap) s = s.replace(`'./${a}'`, `'${b}'`); return 'data:text/javascript;base64,' + Buffer.from(s).toString('base64'); }, S = await import(url('giant-shapes.js', ['shapes.js', url('shapes.js')])); let bad = 0;
  const T = { BufferAttribute: class { constructor(a, n) { this.array = a; this.itemSize = n; } }, BufferGeometry: class { attributes = {}; setAttribute(k, v) { this.attributes[k] = v; } setIndex(i) { this.index = i; } } };
  for (const [k, most] of Object.entries({ leviathan: 4500, tail: 900, fortress: 2500, fetters: 500, witch: 3200, robe: 500 })) {
    const r = S[k](T), A = r.geometry.attributes, wrong = []; for (let i = 0; i < 50; i++) r.done(); const t0 = performance.now(); for (let i = 0; i < 200; i++) r.done(); const ms = (performance.now() - t0) / 200, n = A.glow.array.length;
    if (r.triangles > most) wrong.push('over ' + most); for (const a in A) if (!A[a].array.every(Number.isFinite)) wrong.push(a + ' is not finite'); if (n > 65535) wrong.push('too many corners for its index'); let flat = 0; for (let i = 0; i < n * 3; i += 3) if (Math.hypot(...A.normal.array.slice(i, i + 3)) < .9) flat++; if (flat) wrong.push(flat + ' corners without a normal');
    console.log(wrong.length ? 'FAILED' : 'ok    ', k.padEnd(10), `${r.triangles} triangles, ${n} corners, ${r.bones} bones, bent in ${ms.toFixed(2)} ms`, wrong.join(', ')); bad += wrong.length;
  }
  return bad;
}
async function shoot(names) {
  const g = await open({ width: +process.env.W || 390, height: +process.env.H || 844, qa: { manual: true, dpr: 1, sky: 2048, steps: 16, vol: 32, rings: 200, segs: 280, dt: .1, warm: 2, gfxSet: { quality: 'medium' }, fleet: { craft: 'yacht', planks: 0, bolts: 0, know: [], light: false } } }), p = g.p, t0 = Date.now(), say = t => process.env.TIME && console.log(((Date.now() - t0) / 1000).toFixed(1), t); let bad = 0;
  const stop = setInterval(() => { if (g.errors.length) { console.error('FAILED', (g.errors.find(e => /error: /.test(e)) || g.errors[0]).slice(0, 500)); process.exit(1); } }, 300); await p.waitForFunction(() => __qa.shoot, null, { timeout: 120000, polling: 100 }); say('page');
  await p.evaluate(alone => { window.alone = alone; }, !!process.env.ALONE); await p.evaluate(async () => {
    // only what giants.js draws, with a scene that is as small as can be
    async function bare(host) {
      const { createGiants } = await import('./game/giants.js'), { createFleet } = await import('./game/fleet.js'), { facets } = await import('./game/shapes.js'), F = {}, add = (k, g, o) => F[k] = createFleet(host, { geometry: Array.isArray(g) ? facets(host.T, g, o.smooth) : g, length: 2, width: 2, ...o }), one = (f, ...v) => { if (f.count < f.max) f.set(f.count++, ...v); }, all = [], giants = createGiants({ host, F, add, one, gush() {}, calm: { matches: false } }); let now = 0, route = null; all.push(...Object.values(F)); for (const f of all) f.mesh.renderOrder = f.mesh.material.transparent ? 2 : 0;
      return { reset(r) { route = r; now = 0; giants.reset(r); }, event: e => giants.event(e), draw(r, dt, x) { now += dt; for (const f of all) f.count = 0; giants.draw(r, dt, now, x, route); for (const f of all) f.commit(); } };
    }
    const { place, ROUTE, landOf } = await import('./game/route.js'), { bossStart } = await import('./game/boss.js'), { mark } = await import('./game/sea.js'), { newRun, routeOf } = await import('./game/run.js'), { createScene } = window.alone ? {} : await import('./game/scene.js'), { host } = __qa, { K, camera, aim } = host, [cx, cz] = place(ROUTE.arena.along, 0), scene = window.alone ? await bare(host) : createScene(host), a = Math.asin(1 / Math.sqrt(3)); let land = '';
    host.borrowView('iso', 100, true); host.setWeather({ ...host.presets['Trade wind'], speed: 1 }); host.wind.dir = host.wind.sea = -Math.PI / 2; __qa.drive = {}; host.setCraft('yacht');           // as game/voyage.js sets it up, but nothing moves by itself
    window.moment = async (m, end, { stage, head, ship, zoom }) => {
      const id = { witch: 'tides', leviathan: 'deep', face: 'eye' }[m.boss] || ['shoals', 'tides', 'deep', 'eye'][m.face], route = routeOf(5, { id }), r = newRun(5, route), isle = m.boss === 'witch' ? 'rock' : 'sea'; let f = null; host.setWeather({ ...host.presets[{ witch: 'Gale', face: 'Thunderstorm' }[m.boss] || 'Trade wind'], speed: 1 });
      if (land !== isle) { land = isle; await host.land.set(isle === 'rock' ? landOf(route) : []); }
      if (m.boss) {
        r.storm = ROUTE.length - 60; r.run = 0; bossStart(r, route); f = r.foes[0]; Object.assign(r.boss, { t: 9, wall: 95, stage, turn: 99, at: m.at ?? r.boss.at }); f.hp = r.boss.most * [1, .6, .3][stage]; f.gun = f.ring = f.jaws = 99; f.age = 0;
        const R = r.boss.wall + 6; if (m.boss === 'face') { f.x = cx + Math.cos(m.at) * R; f.z = cz + Math.sin(m.at) * R; f.state = 'stare'; } else { f.x = cx; f.z = cz; f.h = head; }
        const s = ship || m.ship || [-Math.cos(m.at) * 16, Math.sin(m.at) > .5 ? -26 : Math.sin(m.at) < -.5 ? 40 : 12]; K.x = f.x + s[0]; K.z = f.z + s[1];
      } else { [K.x, K.z] = place(300, 0); r.along = 300; r.storm = 262; }
      host.land.follow(K.z); host.land.follow(K.z); K.h = -Math.PI / 2; K.vx = K.vz = K.u = 0; host.place?.(); scene.reset(route);
      const still = () => { Object.assign(r.ship, { x: K.x, z: K.z, vx: 0, vz: 0 }); r.along = ROUTE.start.z - K.z; r.events.length = 0; }; still(); for (let t = 0; t < (m.clock || 1); t += .1) scene.draw(r, .1, K.x);
      if (m.event) scene.event(m.event); if (m.foe) Object.assign(f, m.foe); if (m.tail) { mark(r, 'tail', f.x - Math.cos(f.h) * 15, f.z - Math.sin(f.h) * 15, { h: Math.atan2(K.z - f.z + Math.sin(f.h) * 15, K.x - f.x + Math.cos(f.h) * 15), long: 58, half: 5, aim: 1.3, harm: 0, by: 'leviathan' }); r.marks[0].t = m.tail; }
      for (let t = 0; t < (m.wait || 0); t += .1) scene.draw(r, .1, K.x);
      if (end) { scene.event({ type: 'sunk', kind: m.boss, id: f.id, x: f.x, z: f.z, h: f.h }); r.foes.length = 0; for (let t = .05; t < end; t += .1) scene.draw(r, .1, K.x); }
      const [tx, ty, tz] = zoom === 1 ? [K.x, .5, K.z - 28] : [f?.x ?? K.x, 7, m.at > 1 && m.at < 2 ? f.z - 8 : f ? f.z - 4 : K.z + 26], d = 100 / zoom / (2 * Math.tan(camera.fov * Math.PI / 360));
      host.frame = () => { K.vx = K.vz = K.u = 0; aim.set(tx, ty, tz); camera.position.set(tx, ty + d * Math.sin(a), tz + d * Math.cos(a)); camera.lookAt(aim); camera.updateMatrixWorld(); scene.draw(r, 1e-4, K.x); };
      return __qa.shoot({}, null, 'iso');
    };
  });
  say('ready'); const o = { stage: +process.env.STAGE || 0, head: +(process.env.HEAD ?? .35), ship: process.env.SHIP?.split(',').map(Number), zoom: +process.env.ZOOM || 1 };
  for (const n of names) for (const end of MOMENTS[n].end || [0]) { const png = await p.evaluate(([m, e, o]) => window.moment(m, e, o), [MOMENTS[n], end, n.startsWith('witch') || ['cast', 'turning'].includes(n) ? { ...o, head: +(process.env.HEAD ?? 1.3) } : o]), file = path.join(OUT, `giants-${n}${end || ''}${process.env.NAME || ''}.png`); fs.writeFileSync(file, Buffer.from(png.split(',')[1], 'base64')); say(n); console.log(file); }
  clearInterval(stop); const errors = [...g.errors, ...await p.evaluate(() => __qa.errors.map(String))]; if (errors.length) { console.log('FAILED', errors[0]); bad++; } await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); return bad;
}
(async () => {
  const [, , what = 'check', ...names] = process.argv; if (!/^(check|shoot)$/.test(what) || names.some(n => !MOMENTS[n])) throw new Error('Use: check, or shoot with ' + Object.keys(MOMENTS).join(' '));
  process.exit(await (what === 'check' ? check() : shoot(names.length ? names : ['witch', 'up', 'north'])) ? 1 : 0);
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1); });
