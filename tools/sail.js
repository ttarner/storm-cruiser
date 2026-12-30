// Sail for real, with the page running, and check what the boat does. One test per run, under a minute each.
//   node tools/sail.js tack|gybe|drive [sail|yacht|cruiser] ['{"swell":13}']
const { open } = require('./lib');
(async () => {
  const [, , test = 'tack', craft = test === 'drive' ? 'cruiser' : 'sail', sea = '{}'] = process.argv;
  const g = await open({ width: 960, height: 600, qa: { gfxSet: { quality: 'low' }, dpr: .25, vol: 16, steps: 8, rings: 90, segs: 120, dt: .1, boat: [-60, 60, test === 'gybe' ? .15 : -1.1], craft, set: JSON.parse(sea) } }), p = g.p;
  const wait = async n => { const f = await p.evaluate(() => __qa.frames || 0); await p.waitForFunction(x => (__qa.frames || 0) >= x, f + n, { timeout: 40000, polling: 30 }); };
  const until = async f => { for (let i = 0; i < 120; i++) { if (await p.evaluate(f)) return true; await wait(1); } return false; };
  const log = async l => { const s = await p.evaluate(() => { const K = __qa.K, r = __qa.rig; return { knots: +(K.u * 1.944).toFixed(1), windFrom: Math.round((r.from || 0) * 57.3), side: r.s, power: +r.eff.toFixed(2), aboveWater: +(K.y - K.wl).toFixed(2), pitch: +K.pit.toFixed(2), roll: +K.rol.toFixed(2) }; }); console.log(l.padEnd(8), JSON.stringify(s)); return s; };
  await wait(3); await p.evaluate(() => { __qa.hold = true; });              // physics only from here, drawing is what is slow
  await p.keyboard.down('w'); let ok = true;
  if (test === 'drive') { for (let i = 0; i < 4; i++) { await wait(20); const s = await log(`${(i + 1) * 2} s`); ok &&= Object.values(s).every(v => v === null || Number.isFinite(v)) && Math.abs(s.roll) < 1.2 && Math.abs(s.pitch) < 1.2; } ok &&= await p.evaluate(() => __qa.K.u > 1); }
  else {
    // a tack counts once the boat is out of the shaded wedge on the other side
    await wait(12); const s0 = (await log('before')).side; await p.keyboard.down((s0 > 0) === (test === 'tack') ? 'd' : 'a');
    ok = await until(`__qa.rig.s !== ${s0} && Math.abs(__qa.rig.ss) > .9${test === 'tack' ? ' && Math.abs(__qa.rig.from) > .87' : ''}`); await log('after');
  }
  const bad = [...g.errors, ...await p.evaluate(() => __qa.errors.map(String))]; if (bad.length) console.log(bad[0]);
  console.log(`${test} ${craft}: ${ok && !bad.length ? 'passed' : 'FAILED'}`); await g.close(); process.exit(ok && !bad.length ? 0 : 1);
})().catch(e => { console.error(e.message.slice(0, 400)); process.exit(1); });
