// Render one condition to tools/out/<name>.png. About 20 to 45 seconds.
//   node tools/shoot.js '{"name":"gale","style":"real","weather":"Gale","at":[-22,9,-0.22],"boat":"yacht","speed":4,"warm":14}'
// style real|ink|paint; weather a preset name; at [x, z, heading]; boat cruiser|sail|yacht; view chase|deck|iso; orbit turns the
// camera (radians); zoom 2 = twice as far; warm = frames of 0.1 s run first; thr, rud = helm; sea = overrides such as {"swell":9}; quality low|medium|high; w, h
// ships 10|20|40 = the ship trial, which is at low quality and isometric unless view says otherwise
// voyage "fight|storm|inside|tentacles|ring|spellring|spells|lightning|finish|sunk" = that moment of a voyage, in the voyage's own weather and view; weather and sea still override it. "warm":6 is enough, 1 for lightning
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
  const moment = o.voyage && await g.p.evaluate(async ([name, set]) => {
    document.getElementById('go').click(); const nap = () => new Promise(r => setTimeout(r, 50)); while (!__qa.voyage()?.on) await nap(); __qa.drive = {};
    const { place, ROUTE } = await import('./game/route.js'), { host } = __qa, { K } = host, r = __qa.voyage().run; Object.assign(host.S, set); await nap();
    const at = (l, a) => { [K.x, K.z] = place(l, a); r.along = l; r.storm = l - 90; r.next.group = 1e9; r.next.tentacle = ROUTE.tentacles.findIndex(t => t.along > l + 70); if (r.next.tentacle < 0) r.next.tentacle = 9; };
    const foe = (kind, l, a, o = {}) => { const [x, z] = place(l, a); r.foes.push({ id: r.next.id++, kind, x, z, h: Math.atan2(K.z - z, K.x - x), hp: kind === 'longboat' ? 15 : 40, state: kind === 'longboat' ? 'sail' : 'shadow', t: 0, kx: 0, kz: 0, wave: 0, arm: 0, ...o }); };
    const boats = (l, n) => { for (let i = 0; i < n; i++) foe('longboat', l + (i / 3 | 0) * 9 + i % 2 * 3, (i % 3 - 1) * 9); };
    if (name === 'fight') { at(250, 0); boats(290, 6); } else if (name === 'storm') { at(300, 0); r.storm = 276; boats(355, 4); } else if (name === 'inside') { at(300, 0); r.storm = 330; r.hull = 40; boats(338, 4); }
    else if (name === 'tentacles') { at(300, 0); foe('tentacle', 316, 10, { t: 3, state: 'up' }); foe('tentacle', 352, -10); } else if (name === 'ring') { at(545, 14); r.storm = 340; } else if (name === 'spellring') { at(802, -80); r.visited.push('repair'); r.islands[0].done = true; }
    else if (name === 'spells') { at(250, 0); boats(275, 6); r.waves.push({ x: K.x, z: K.z - 4, h: K.h, t: .1, id: 999 }); r.shield.hp = 30; r.shield.left = 3.8; } else if (name === 'lightning') { at(250, 0); boats(278, 5); r.spells[0] = { id: 'lightning', cool: 0 }; __qa.voyage().scene.event({ type: 'lightning', points: [[K.x, K.z], ...r.foes.slice(0, 4).map(f => [f.x, f.z])] }); } else if (name === 'finish') at(ROUTE.length - 55, 0); else if (name === 'sunk') { at(300, 0); r.storm = 310; r.hull = .01; }
    __qa.voyage().snap(); return true;
  }, [o.voyage, { ...(JSON.parse(process.argv[2]).weather ? await g.p.evaluate(w => __qa.presets[w], o.weather) : {}), ...o.sea }]);
  if (moment) { o.weather = null; o.at = null; o.view = 'iso'; }
  const png = await g.p.evaluate(o => __qa.shoot({ ...__qa.presets[o.weather], ...o.sea }, o.style, o.at, o.view), o), f = path.join(OUT, o.name + '.png');
  fs.writeFileSync(f, Buffer.from(png.split(',')[1], 'base64')); clearInterval(fail);
  // a voyage is judged with its screen on top; a page screenshot leaves the sea blank here, so the picture goes behind the screen
  if (moment && !await g.p.evaluate(() => __qa.voyage().on)) { console.error('the voyage stopped, see the page errors'); process.exit(1); }
  if (moment) { await g.p.evaluate(async png => { const s = document.getElementById('sea'), i = new Image(); i.src = png; await i.decode(); i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; s.after(i); document.getElementById('msg').hidden = true; }, png); await g.p.screenshot({ path: f }); }
  const bad = [...g.errors, ...await g.p.evaluate(() => __qa.errors.map(String))]; console.log(f, bad.length ? bad[0] : 'no errors'); await g.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e.message.slice(0, 400)); process.exit(1); });
