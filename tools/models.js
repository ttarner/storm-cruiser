// The big models of game/models.js and the beasts of game/beasts.js: their numbers, and pictures from the voyage's camera in its own weather, in tools/out/. Each run opens one page; about a minute at most.
//   node tools/models.js check              triangles against the budget, finite places, colours and normals, sizes. No browser
//   node tools/models.js shoot [sheet ...]  sheets: galleon ghostship finds market rammer hound serpent wrack (close), sea (true size), shipyard crystals bones lighthouse (close, on a real island), isles isle2 isle3 isle4 (true size). Default: galleon
// True size is 8 pixels a metre, as on an upright phone. HEAD=radians turns the models of a sheet
const { open, OUT } = require('./lib'), fs = require('fs'), path = require('path');
const load = f => import('data:text/javascript,' + encodeURIComponent(f));
async function check() {
  const dir = path.join(__dirname, '../game'), shapes = 'data:text/javascript;base64,' + fs.readFileSync(path.join(dir, 'shapes.js')).toString('base64'), all = await Promise.all(['models.js', 'beasts.js'].map(f => load(fs.readFileSync(path.join(dir, f), 'utf8').replace("'./shapes.js'", `'${shapes}'`)))), MODELS = { ...all[0].MODELS, ...all[1].BEASTS };
  const T = { BufferAttribute: class { constructor(a, n) { this.array = a; this.itemSize = n; } }, BufferGeometry: class { attributes = {}; setAttribute(k, v) { this.attributes[k] = v; } } }; let bad = 0;
  for (const [name, m] of Object.entries(MODELS)) {
    const t0 = performance.now(), a = m.make(T).attributes, ms = performance.now() - t0, P = a.position.array, N = a.normal.array, n = P.length / 9, lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9], wrong = []; let flat = 0;
    for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
    for (const k in a) if (!a[k].array.every(Number.isFinite)) wrong.push(`${k} is not finite`); for (let i = 0; i < N.length; i += 3) if (Math.abs(Math.hypot(N[i], N[i + 1], N[i + 2]) - 1) > 1e-3) flat++; if (flat) wrong.push(`${flat} corners without a normal`); if (a.color.array.some(v => v < 0)) wrong.push('a negative colour');
    if (n > m.most) wrong.push(`over ${m.most}`); const long = Math.max(hi[0] - lo[0], hi[2] - lo[2]); if (Math.abs(long / m.size[0] - 1) > .3 || Math.abs(hi[1] / m.size[1] - 1) > .3) wrong.push(`not ${m.size.join(' x ')} m`);
    console.log(wrong.length ? 'FAILED' : 'ok    ', name.padEnd(10), `${String(n).padStart(4)} of ${m.most} triangles, x ${lo[0].toFixed(1)}..${hi[0].toFixed(1)} y ${lo[1].toFixed(1)}..${hi[1].toFixed(1)} z ${lo[2].toFixed(1)}..${hi[2].toFixed(1)} m, ${ms.toFixed(0)} ms`, wrong.join(', ')); bad += wrong.length;
  }
  return bad;
}
// name, x across the screen, z down the screen, heading. tall: metres of view. isle: which small island of the free sailing map it stands on
const S = Math.PI / 2, SHEETS = {
  galleon: { tall: 44, list: [['galleon', -11, 2, S * .8], ['galleon', 10, -7, .25], ['galleon', 10, 16, Math.PI + .5]] }, ghostship: { tall: 62, list: [['ghostship', -14, 6, S * .85], ['ghostship', 14, -8, .3]] },
  rammer: { tall: 34, list: [['rammer', -7, -4, S * .8], ['rammer', 7, -6, .3], ['rammer', -6, 11, Math.PI + .5], ['rammer', 8, 10, -S * .7]] }, hound: { tall: 13, list: [['hound', -2.6, -2, S * .8], ['hound', 2.6, -2.5, .2], ['hound', -2.6, 3.5, Math.PI + .3], ['hound', 2.4, 4, -S * .8]] },
  serpent: { tall: 50, list: [['serpent', 0, -14, .15], ['serpent', -8, 8, S * .8], ['serpent', 9, 16, Math.PI + .5]] },
  wrack: { tall: 20, list: [['wrack', -5, 0, 0, 1], ['wrack', 1.5, 0, .4, 2], ['wrack', 6, 0, 0, 3]] },
  finds: { tall: 16, list: [['crate', -4.6, 0, 0], ['barrel', 0, 0, 0], ['charm', 4.4, 0, 0]] }, market: { tall: 32, list: [['market', 0, 3, 0]] },
  sea: { tall: 100, list: [['ghostship', 14, -34, S * .8], ['galleon', -28, -28, S], ['galleon', -26, 10, .2], ['market', 30, 26, 0], ['longboat', -8, 30, S], ['longboat', 2, 32, S], ['crate', -22, 48, 0], ['barrel', -8, 50, 0], ['charm', 4, 50, 0], ['galleon', 26, 62, -S * 1.2]] },
  shipyard: { tall: 34, isle: 0, list: [['shipyard', 0, 0, 0]] }, crystals: { tall: 34, isle: 1, list: [['crystals', 0, 0, 0]] }, bones: { tall: 34, isle: 0, list: [['bones', 0, 0, 0]] }, lighthouse: { tall: 44, isle: 1, list: [['lighthouse', 0, 0, 0]] },
  isles: { tall: 100, isle: 0, list: [['shipyard', 0, 0, 0]] }, isle2: { tall: 100, isle: 1, list: [['crystals', 0, 0, 0]] }, isle3: { tall: 100, isle: 1, list: [['bones', 0, 0, 0]] }, isle4: { tall: 100, isle: 1, list: [['lighthouse', 0, 0, 0]] },
};
async function shoot(names) {
  const g = await open({ width: +process.env.W || 800, height: 800, qa: { manual: true, dpr: 1, sky: 2048, steps: 16, vol: 32, rings: 200, segs: 280, dt: .1, warm: 6, gfxSet: { quality: 'medium' } } }), p = g.p, t0 = Date.now(), say = t => process.env.TIME && console.log(((Date.now() - t0) / 1000).toFixed(1), t); let bad = 0;
  await p.waitForFunction(() => __qa.shoot, null, { timeout: 45000, polling: 100 });
  const stop = setInterval(() => { if (g.errors.length) { console.error('FAILED', g.errors[0]); process.exit(1); } }, 300); say('page'); await p.evaluate(async () => {
    const { host } = __qa, MODELS = { ...(await import('./game/models.js')).MODELS, ...(await import('./game/beasts.js')).BEASTS }, { longboat } = await import('./game/shapes.js'), { createFleet } = await import('./game/fleet.js'), fleets = {};
    host.borrowView('iso', 100, true); host.setWeather({ ...host.presets['Trade wind'], speed: 1 }); host.wind.dir = host.wind.sea = -Math.PI / 2; __qa.drive = {};                 // as game/voyage.js sets it up
    const ride = n => /galleon|ship$|boat|market|rammer|hound/.test(n) ? 'tilt' : 'up', foot = { galleon: [18, 6], ghostship: [28, 10], market: [16, 16], longboat: [7, 2], rammer: [12, 5], hound: [3, 1] };
    window.sheet = ({ tall, isle, list }, head) => {
      const at = isle === undefined ? { x: 36, z: 390 } : [{ x: 88, z: 92 }, { x: -88, z: -165 }][isle], { K, camera, aim, T } = host, a = Math.asin(1 / Math.sqrt(3)), d = tall / (2 * Math.tan(camera.fov * Math.PI / 360)), up = isle === undefined ? 0 : host.groundAt(at.x, at.z), rise = isle === undefined ? 0 : up + tall * .1; K.x = at.x + (isle === undefined ? 200 : 60); K.z = at.z; K.vx = K.vz = 0;
      for (const [n] of list) fleets[n] ??= createFleet(host, { geometry: n === 'longboat' ? longboat(T) : MODELS[n].make(T), max: 6, ride: isle === undefined && n !== 'shipyard' ? ride(n) : 'up', length: foot[n]?.[0] ?? 3, width: foot[n]?.[1] ?? 3 });
      host.frame = () => { aim.set(at.x, rise, at.z); camera.position.set(at.x, rise + d * Math.sin(a), at.z + d * Math.cos(a)); camera.lookAt(aim); camera.updateMatrixWorld(); for (const f of Object.values(fleets)) f.count = 0; for (const [n, x, z, h, pick = 1] of list) { const f = fleets[n]; f.set(f.count++, at.x + x, at.z + z, h + head, 1, up, 1, pick); } for (const f of Object.values(fleets)) f.commit(); };
      return up;
    };
  });
  say('ready'); for (const n of names) {
    const up = await p.evaluate(([s, h]) => window.sheet(s, h), [SHEETS[n], +(process.env.HEAD || 0)]), png = await p.evaluate(() => __qa.shoot({}, null, 'iso')), file = path.join(OUT, `models-${n}.png`); fs.writeFileSync(file, Buffer.from(png.split(',')[1], 'base64')); say('drawn'); console.log(file, up ? `ground at ${up.toFixed(1)} m` : '');
    if (!await p.evaluate(() => !!__qa.host.frame)) { console.log('FAILED the frame of the sheet was dropped, see the page errors'); bad++; }
  }
  clearInterval(stop); const errors = [...g.errors, ...await p.evaluate(() => __qa.errors.map(String))]; if (errors.length) { console.log('FAILED', errors[0]); bad++; } await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); return bad;
}
(async () => {
  const [, , what = 'check', ...names] = process.argv; if (!/^(check|shoot)$/.test(what) || names.some(n => !SHEETS[n])) throw new Error('Use: check, or shoot with ' + Object.keys(SHEETS).join(' '));
  process.exit(await (what === 'check' ? check() : shoot(names.length ? names : ['galleon'])) ? 1 : 0);
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
