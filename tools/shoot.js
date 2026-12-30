// Render one condition to tools/out/<name>.png. About 20 to 45 seconds.
//   node tools/shoot.js '{"name":"gale","style":"real","weather":"Gale","at":[-22,9,-0.22],"boat":"yacht","speed":4,"warm":14}'
// style real|ink|paint; weather a preset name; at [x, z, heading]; boat cruiser|sail|yacht; view chase|deck|iso; orbit turns the
// camera (radians); zoom 2 = twice as far; warm = frames of 0.1 s run first; thr, rud = helm; sea = overrides such as {"swell":9}; quality low|medium|high; w, h
// ships 10|20|40 = the ship trial, which is at low quality and isometric unless view says otherwise
const { open, OUT } = require('./lib'), fs = require('fs'), path = require('path');
(async () => {
  const o = { name: 'shot', style: 'real', weather: 'Trade wind', at: [-22, 9, -.22], boat: 'cruiser', view: 'chase', orbit: 0, warm: 3, thr: 0, rud: 0, sea: {}, quality: 'medium', w: 640, h: 420, ...JSON.parse(process.argv[2] || '{}') };
  const g = await open({ width: o.w, height: o.h, qa: { manual: true, dpr: 1, sky: 2048, steps: 16, vol: 32, rings: 200, segs: 280, dt: .1, set: o.sea, craft: o.boat, v: o.speed, warm: o.warm, orbit: o.orbit, zoom: o.zoom, drive: { thr: o.thr, rud: o.rud }, gfxSet: { quality: o.quality } } });
  const fail = setInterval(() => { if (g.errors.length) { console.error(g.errors[0]); process.exit(1); } }, 200);
  await g.p.waitForFunction(() => __qa.shoot, null, { timeout: 45000, polling: 100 });
  const names = await g.p.evaluate(() => Object.keys(__qa.presets)); if (!names.includes(o.weather)) { console.error(`No weather "${o.weather}". Use: ${names.join(', ')}`); process.exit(1); }
  if (o.ships) {
    await g.p.evaluate(n => { const b = document.querySelector(`#trial [value="${n}"]`); b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); }, o.ships);
    await g.p.waitForFunction(() => __qa.trial()?.count && __qa.settled(), null, { timeout: 45000, polling: 100 }); if (!('view' in JSON.parse(process.argv[2]))) o.view = 'iso';
  }
  const png = await g.p.evaluate(o => __qa.shoot({ ...__qa.presets[o.weather], ...o.sea }, o.style, o.at, o.view), o), f = path.join(OUT, o.name + '.png');
  fs.writeFileSync(f, Buffer.from(png.split(',')[1], 'base64')); clearInterval(fail);
  const bad = [...g.errors, ...await g.p.evaluate(() => __qa.errors.map(String))]; console.log(f, bad.length ? bad[0] : 'no errors'); await g.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e.message.slice(0, 400)); process.exit(1); });
