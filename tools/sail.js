// Sail for real, with the page running, and check what the boat does. One test per run, under a minute each.
//   node tools/sail.js tack|gybe|drive|gust|spin [sail|yacht|cruiser|galley] ['{"swell":13}']    gust is the sailing boat's dodge and spin the galley's, in Gale
const { open, page } = require('./lib'), GALE = eval(`(${/Gale'?: (\{[^}]*\})/.exec(require('fs').readFileSync(page, 'utf8'))[1]})`);
(async () => {
  const [, , test = 'tack', craft = test === 'drive' ? 'cruiser' : test === 'gust' ? 'yacht' : test === 'spin' ? 'galley' : 'sail', sea = '{}'] = process.argv;
  const g = await open({ width: 960, height: 600, qa: { gfxSet: { quality: 'low' }, dpr: .25, vol: 16, steps: 8, rings: 90, segs: 120, dt: .1, boat: [-60, 60, test === 'gybe' ? .15 : -1.1], craft, set: JSON.parse(sea) } }), p = g.p;
  const wait = async n => { const f = await p.evaluate(() => __qa.frames || 0); await p.waitForFunction(x => (__qa.frames || 0) >= x, f + n, { timeout: 40000, polling: 30 }); };
  const until = async f => { for (let i = 0; i < 120; i++) { if (await p.evaluate(f)) return true; await wait(1); } return false; };
  const log = async l => { const s = await p.evaluate(() => { const K = __qa.K, r = __qa.rig; return { knots: +(K.u * 1.944).toFixed(1), windFrom: Math.round((r.from || 0) * 57.3), side: r.s, power: +r.eff.toFixed(2), aboveWater: +(K.y - K.wl).toFixed(2), pitch: +K.pit.toFixed(2), roll: +K.rol.toFixed(2) }; }); console.log(l.padEnd(8), JSON.stringify(s)); return s; };
  await wait(3); await p.evaluate(() => { __qa.hold = true; });              // physics only from here, drawing is what is slow
  await p.keyboard.down('w'); let ok = true;
  if (test === 'drive') { for (let i = 0; i < 4; i++) { await wait(20); const s = await log(`${(i + 1) * 2} s`); ok &&= Object.values(s).every(v => v === null || Number.isFinite(v)) && Math.abs(s.roll) < 1.2 && Math.abs(s.pitch) < 1.2; } ok &&= await p.evaluate(() => __qa.K.u > 1); }
  else if (test === 'gust' || test === 'spin') {
    // run before the wind on magic, then thrown or turned to each side in steps of 1/30 s
    await p.evaluate(([gale, sea]) => { const q = __qa; Object.assign(q.S, gale, sea); q.redo(); Object.assign(q.magic, { pace: 4, boost: 1.75, wind: -Math.PI / 2 }); Object.assign(q.K, { x: 36, z: 200, h: -Math.PI / 2, vx: 0, vz: -3 }); }, [GALE, JSON.parse(sea)]); await wait(30); await log('before');
    for (const side of [1, -1]) {
      const r = await p.evaluate(([side, turn]) => new Promise(done => { const q = __qa, K = q.K, o = { x: K.x, h: K.h, u: K.u, cx: q.C.p[0] - K.x, cz: q.C.p[2] - K.z }, m = { moved: 0, early: 0, roll: 0, pitch: 0, offWater: 0, turned: 0, camera: 0, wave: 0 }; let f = K.z, n = 0; q.dt = 1 / 30; q.magic[turn ? 'spin' : 'gust'](side);
        const go = () => { if (K.z !== f) { f = K.z; n++; if (n === 3) m.early = (K.x - o.x) * side; if (n === 11) m.moved = (K.x - o.x) * side; for (const [k, v] of [['roll', K.rol], ['pitch', K.pit], ['offWater', K.y - K.wl], ['turned', K.h - o.h], ['wave', K.wl], ['camera', Math.hypot(q.C.p[0] - K.x, q.C.p[2] - K.z) - Math.hypot(o.cx, o.cz)]]) m[k] = Math.max(m[k], Math.abs(v)); } if (n < 26) setTimeout(go, 1); else { q.dt = .1; done({ ...m, speed: [o.u, K.u] }); } }; go(); }), [side, test === 'spin']);
      console.log(side > 0 ? 'starboard' : 'port', JSON.stringify(r, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v)); ok &&= (test === 'spin' ? r.turned > 1.6 && r.turned < 2.3 : r.moved > 12.5 && r.moved < 25 && r.early > 1 && r.turned < .3) && r.roll < .8 && r.pitch < .6 && r.offWater < 1.5 && r.camera < 4 && r.speed[1] > 2; await wait(8);
    }
  } else {
    // a tack counts once the boat is out of the shaded wedge on the other side
    await wait(12); const s0 = (await log('before')).side; await p.keyboard.down((s0 > 0) === (test === 'tack') ? 'd' : 'a');
    ok = await until(`__qa.rig.s !== ${s0} && Math.abs(__qa.rig.ss) > .9${test === 'tack' ? ' && Math.abs(__qa.rig.from) > .87' : ''}`); await log('after');
  }
  const bad = [...g.errors, ...await p.evaluate(() => __qa.errors.map(String))]; if (bad.length) console.log(bad[0]);
  console.log(`${test} ${craft}: ${ok && !bad.length ? 'passed' : 'FAILED'}`); await g.close(); process.exit(ok && !bad.length ? 0 : 1);
})().catch(e => { console.error(e.message.slice(0, 400)); process.exit(1); });
