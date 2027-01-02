// Checks of what is drawn on moving water and of the ship trial, with the page running. One test per run, about a minute at most.
//   node tools/fleet.js water [weather]    places stay on the water drawn there, measured with the sea's own vertex shader and the wave probe
//   node tools/fleet.js off                Off gives back quality, view and zoom, and nothing is stored
//   node tools/fleet.js count              the readout's average counts real frames over 30 s
//   node tools/fleet.js broken             free sailing works when game/trial.js cannot load
//   node tools/fleet.js offline            the page, the engine and the game files open again without a network after one visit
const { open } = require('./lib');
const small = { rings: 90, segs: 120, gfxSet: { quality: 'medium' }, dpr: .25, vol: 16, steps: 8, dt: .1 };
const checks = []; const check = (ok, t) => { checks.push(ok); console.log(ok ? 'ok    ' : 'FAILED', t); };
const pick = (p, n) => p.evaluate(n => { const b = document.querySelector(`#trial [value="${n}"]`); b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); }, n);
// through the pause menu, as a player does
const set = async (p, n) => { await p.click('#play'); await p.click('#set2'); await p.click('#t-gfx'); await p.click('#try'); await p.click(`#trial label:${n ? 'last' : 'first'}-child`); await p.click('#shut'); await p.click('#on'); };
const frames = async (p, n) => { const f = await p.evaluate(() => __qa.frames || 0); await p.waitForFunction(x => (__qa.frames || 0) >= x, f + n, { timeout: 45000, polling: 30 }); };
const tests = {
  async water(weather = 'Gale') {
    const g = await open({ width: 200, height: 200, qa: { ...small, gfxSet: { quality: 'low' }, manual: true, dpr: 1, warm: 6 } }), p = g.p;
    await p.waitForFunction(() => __qa.shoot, null, { timeout: 45000, polling: 100 });
    const r = await p.evaluate(async weather => {
      await __qa.shoot(__qa.presets[weather], [-22, 9, -.22], 'iso');
      const { host, renderer, K, probe } = __qa, { T, tsl, U, sea, src } = host, F = await import('./game/fleet.js'), { wgslFn, wgsl, Fn, instancedArray, instanceIndex, float, vec2, vec3, vec4, sampler } = tsl, N = 400;
      const list = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const a = i * 2.4, d = i ? 75 * Math.sqrt(i / N) : 0; list.set([K.x + K.vx * .03 + Math.cos(a) * d, K.z + K.vz * .03 + Math.sin(a) * d, a, 1], i * 4); }
      const A = instancedArray(list, 'vec4'), O = instancedArray(N, 'vec4'), Q = instancedArray(N, 'vec4'), a = A.element(instanceIndex);
      // where the sea's own vertex shader puts the point of water that the fleet found for this place
      const tex = 'd0: texture_2d<f32>, d1: texture_2d<f32>, d2: texture_2d<f32>, land: texture_2d<f32>, rip: texture_2d<f32>, sm: sampler', seaAt = wgslFn(`fn seaAt(${tex}, q: vec2f, L: vec4f, nn: f32, gap: vec2f, shelf: f32, t: f32, off: vec2f, foot: f32) -> vec3f {
        let sp = max(gap.x*(distance(q, off)+gap.y), foot*0.4); let l = max(log2(sp*nn/L.xyz), vec3f(0.0)); let lo = 0.1*min(1.0, 9.0/shelf); let a = lo+(1.0-lo)*smoothstep(0.0, shelf, -textureSampleLevel(land, sm, q/1024.0+0.5, 0.0).x);
        let x = fleetUnder(d0, d1, d2, sm, q, L, 0.5/nn, l, a); return oceanVertex(d0, d1, d2, rip, sm, x, distance(x, off), L, vec2f(1e6), land, nn, gap, t, shelf, 0.0); }`, [F.waterOf(tsl), wgsl(src('wgsl-vert'))]);
      const at = { d0: sea.d[0], d1: sea.d[1], d2: sea.d[2], land: sea.land, rip: sea.wakes, sm: sampler(sea.d[0]), q: a.xy, L: U.L, nn: U.nn, gap: U.gap, shelf: U.shelf, t: U.W.y, off: U.off };
      const place = ride => wgslFn(F.PLACE)({ seat: F.seatOf(host, a, vec3(0), vec2(3.5, 1), float(ride)).toVar(), A: a, B: vec4(0, 1, 1, 0), p: vec3(0), ride: float(ride) });
      await renderer.computeAsync(Fn(() => { O.element(instanceIndex).assign(vec4(seaAt({ ...at, foot: float(3.5) }), place(0).y)); Q.element(instanceIndex).assign(vec4(place(1), 0)); })().compute(N));
      const o = new Float32Array(await renderer.getArrayBufferAsync(O.value)), q = new Float32Array(await renderer.getArrayBufferAsync(Q.value));
      let side = 0, drawn = 0, high = 0, wave = 0, plain = 0; for (let i = 0; i < N; i++) { const j = i * 4; side = Math.max(side, Math.hypot(o[j] - list[j], o[j + 2] - list[j + 1])); drawn = Math.max(drawn, Math.hypot(q[j] - list[j], q[j + 2] - list[j + 1])); high = Math.max(high, Math.abs(q[j + 1] - o[j + 1])); wave = Math.max(wave, Math.abs(o[j + 1])); plain = Math.max(plain, Math.abs(o[j + 3] - o[j + 1])); }
      return { side, drawn, high, wave, plain, probe: probe[17], here: o[3] };
    }, weather);
    const m = v => v.toFixed(2) + ' m';
    console.log(`${weather}: 400 places within 75 m, water up to ${m(r.wave)} from its mean level`);
    check(r.wave > .05, 'the waves were read'); check(r.drawn < .5, `a ship is drawn at most ${m(r.drawn)} from its x, z`); check(r.side < .5, `the water under it is drawn at most ${m(r.side)} from there`);
    check(r.plain < .6, `an upright thing is at most ${m(r.plain)} above or below that water`); check(r.high < 1, `a ship, resting on its length, at most ${m(r.high)}`); check(Math.abs(r.probe - r.here) < .5, `the wave probe says ${m(r.probe)}, the fleet ${m(r.here)}`);
    return g;
  },
  async off() {
    const g = await open({ width: 390, height: 700, qa: small }), p = g.p; await frames(p, 3);
    const look = () => p.evaluate(() => { const { host, K, C } = __qa; return { gfx: (({ level, quality, water, mirror, plants, clouds, shadows, aa, glow }) => ({ level, quality, water, mirror, plants, clouds, shadows, aa, glow }))(__qa.gfx()), N: __qa.gfx().N, view: host.view, far: Math.round(Math.hypot(...C.p.map((v, i) => v - C.t[i])) * 10) / 10, side: +(Math.atan2(C.p[2] - C.t[2], C.p[0] - C.t[0]) - K.h).toFixed(1), kept: JSON.stringify({ ...localStorage }) }; });
    await p.click('#cam'); await p.click('#cam'); await p.click('#cam');                       // round to the chase view, then zoom and turn it
    await p.keyboard.down('='); await frames(p, 6); await p.keyboard.up('='); await p.keyboard.down('q'); await frames(p, 4); await p.keyboard.up('q'); await frames(p, 6);
    const was = await look(); await set(p, -1); await p.waitForFunction(() => __qa.trial()?.count === 40 && __qa.settled(), null, { timeout: 45000 }); await frames(p, 4);
    const on = await look(); check(JSON.stringify(on.gfx) === JSON.stringify(was.gfx) && on.view === 'iso', 'the trial keeps the quality chosen, and is isometric');
    const tall = await p.evaluate(() => { const c = __qa.host.camera; return 2 * Math.hypot(...__qa.C.p.map((v, i) => v - __qa.C.t[i])) * Math.tan(c.fov * Math.PI / 360); }); check(Math.abs(tall - 100) < 3, `${tall.toFixed(0)} m of height`);
    check(await p.evaluate(() => { let n = 0; __qa.host.scene.traverse(o => { if (o.visible && o.geometry?.getAttribute?.('iB') && __qa.trial().fleet.some(q => q.mesh === o)) n++; }); return n === 1 && __qa.trial().fleet.every(q => q.mesh.geometry.instanceCount === 40 && !(q.mesh.layers.mask & 2)); }), '40 ships are one instanced draws, none in the mirror');
    check(await p.isVisible('#tally') && !await p.isVisible('#sheet') && /^40 ships\nMeasuring.*\nQuality: Medium\nResolution \d+%\nLate pictures: \d+\nDrawing \d+ ms$/.test(await p.textContent('#tally')), 'the readout shows with Settings closed: ' + (await p.textContent('#tally')).replace(/\n/g, ', '));
    await p.screenshot({ path: require('path').join(require('./lib').OUT, 'trial-screen.png') });
    await set(p, 0); await p.waitForFunction(() => __qa.settled(), null, { timeout: 45000 }); await frames(p, 4);
    const end = await look(); check(JSON.stringify(was.gfx) === JSON.stringify(end.gfx) && was.N === end.N, 'Off gives back the quality'); check(was.view === end.view && Math.abs(was.far - end.far) < .3 && Math.abs(was.side - end.side) < .25, `Off gives back the view and zoom: ${was.view} ${was.far} m, now ${end.view} ${end.far} m`); check(was.kept === end.kept && was.kept === on.kept, 'nothing was stored');
    await p.click('#tally'); check(!await p.isVisible('#tally') && await p.evaluate(() => __qa.host.frame === null), 'a tap closes the readout'); return g;
  },
  async count() {
    const g = await open({ width: 390, height: 700, qa: { ...small, gfxSet: { quality: 'low' } } }), p = g.p; await frames(p, 3); await pick(p, 10); await p.waitForFunction(() => __qa.trial()?.count === 10 && __qa.settled(), null, { timeout: 45000 }); await frames(p, 2);
    const t0 = await p.evaluate(() => [performance.now(), __qa.frames]); await p.waitForFunction(() => /frames a second/.test(document.getElementById('tally').textContent), null, { timeout: 40000, polling: 200 });
    const [say, t1] = await p.evaluate(() => [+document.getElementById('tally').textContent.match(/(\d+) frames/)[1], [performance.now(), __qa.frames]]), real = (t1[1] - t0[1]) * 1000 / (t1[0] - t0[0]); check(Math.abs(say - real) <= 1.5, 'the average agrees with frames counted another way');
    return g;
  },
  async broken() {
    const g = await open({ width: 390, height: 700, qa: { ...small, gfxSet: { quality: 'low' } } }), p = g.p; await g.ctx.route('**/game/trial.js', r => r.fulfill({ status: 404, body: 'gone' })); await frames(p, 3);
    await set(p, -1); await p.waitForFunction(() => /could not load/.test(document.getElementById('trialtip').textContent)); check(await p.isChecked('#trial [value="0"]'), 'a plain message, and the control goes back to Off');
    await p.keyboard.down('w'); await frames(p, 25); check(await p.evaluate(() => __qa.K.u > .5), 'the boat still drives');
    await p.evaluate(() => { __qa.host.frame = () => { throw new Error('test'); }; }); await frames(p, 4); check(await p.evaluate(() => __qa.host.frame === null), 'a fault in a game file is dropped and the sea goes on'); return g;
  },
  async offline() {
    const g = await open({ width: 300, height: 300, offline: true, qa: { ...small, gfxSet: { quality: 'low' } } }), p = g.p; await frames(p, 2);
    const fs = require('fs'), dir = require('path').join(__dirname, '../game'), need = [...fs.readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.js')).map(f => 'game/' + f), ...await p.evaluate(() => performance.getEntriesByType('resource').map(e => e.name).filter(n => /three@/.test(n)))]; check(need.filter(n => /three@/.test(n)).length > 3, 'the engine is in ' + need.filter(n => /three@/.test(n)).length + ' files'); await p.waitForFunction(async n => { const k = (await Promise.all((await caches.keys()).map(async c => (await (await caches.open(c)).keys()).map(r => r.url)))).flat(); return n.every(x => k.some(u => u.endsWith(x))); }, need, { timeout: 40000, polling: 500 }).then(() => check(true, 'everything needed is saved after one visit'), () => check(false, 'everything needed is saved after one visit')); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 0));
    g.srv.close(); g.srv.closeAllConnections(); await g.ctx.unroute(/^https:/); await g.ctx.setOffline(true); await p.reload(); await frames(p, 2); check(true, 'it opens and draws with no network');
    await pick(p, 10); await p.waitForFunction(() => __qa.trial()?.count === 10, null, { timeout: 30000 }).then(() => check(true, 'the ship trial starts with no network'), () => check(false, 'the ship trial starts with no network')); g.errors.splice(0, 1e9, ...g.errors.filter(e => !/ERR_|Failed to load/.test(e))); return g;
  },
};
(async () => {
  const [, , t = 'water', arg] = process.argv; if (!tests[t]) throw new Error('Use: ' + Object.keys(tests).join(', '));
  const g = await tests[t](arg), bad = [...g.errors, ...await g.p.evaluate(() => __qa.errors.map(String))]; check(!bad.length, bad[0] || 'no errors'); await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); process.exit(checks.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
