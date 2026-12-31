// The voyage with the real boat on the real sea, in the page. One test per run, about a minute each.
//   node tools/voyage.js start      two thumbs and a third finger, keys, camera, the dodge
//   node tools/voyage.js again      Again ten times, each on a new route and with nothing left over
//   node tools/voyage.js pause      a pause, a hidden tab and an open choice change nothing
//   node tools/voyage.js leave      every craft and setting comes back
//   node tools/voyage.js resume     a voyage put aside goes on after closing the game, in the ship the harbour chose, and its end reaches the harbour
//   node tools/voyage.js broken     free sailing works when the files cannot load, and a second press tries again
//   node tools/voyage.js pace       how fast she really goes at each course, and straight along the lane
//   node tools/voyage.js lane 1..8               an automatic player sails an eighth of the lane, with everything that waits there
//   node tools/voyage.js isle yard1|shards1... early|late   what turning aside for an island costs
//   node tools/voyage.js rings yard1|shards1... 1|2         in and out of a ring from five starts, never aground
//   node tools/voyage.js whole [seed] [from]             an automatic player sails a whole voyage from that many metres on, ghost ship included. Several minutes
// Everything but the first test runs without drawing. The long ones move the waves on only every few steps (__qa.rest). Times are the voyage's own, never those of this machine.
const { open, OUT } = require('./lib'), path = require('path');
const small = { rings: 60, segs: 60, gfxSet: { quality: 'low' }, dpr: .25, vol: 16, steps: 8, dt: .1, seed: 5, beat: 1e9 };
const checks = [], check = (ok, t) => { checks.push(!!ok); console.log(ok ? 'ok    ' : 'FAILED', t); };
const frames = async (p, n) => { const f = await p.evaluate(() => __qa.frames || 0); await p.waitForFunction(x => (__qa.frames || 0) >= x, f + n, { timeout: 90000, polling: 15 }); };
const boot = async (o = {}, qa = {}) => { const g = await open({ width: 390, height: 844, ...o, qa: { ...small, ...qa } }); await frames(g.p, 3); await g.p.waitForFunction(() => { return document.getElementById('msg').classList.contains('gone'); }, null, { timeout: 60000 }); return g; };
const go = async p => { await p.evaluate(() => { __qa.home(); document.getElementById('go').click(); }); await p.waitForFunction(() => __qa.voyage()?.run, null, { timeout: 60000 }); };
const look = p => p.evaluate(() => { const q = __qa, { host, K, C } = q, r = v => +v.toFixed(2); return JSON.stringify({ craft: host.craft, view: host.view, playing: host.playing, S: { ...host.S }, gfx: (({ quality, water, mirror, res }) => ({ quality, water, mirror, res }))(q.gfx()), at: [K.x, K.z, K.h].map(r), u: r(Math.hypot(K.vx, K.vz)), cam: host.view === 'deck' ? (() => { const c = host.camera, d = c.getWorldDirection(new host.T.Vector3()), x = c.position.x - K.x, z = c.position.z - K.z, co = Math.cos(K.h), si = Math.sin(K.h); return [x * co + z * si, c.position.y, z * co - x * si, 5 * (d.x * co + d.z * si), 5 * (d.z * co - d.x * si)].map(r); })() : C.p.map((v, i) => Math.round(v - C.t[i])), magic: [host.magic.pace, host.magic.boost, host.magic.wind, host.magic.idle], wind: r(host.wind.dir), still: host.still, frame: !!host.frame, cls: document.documentElement.className, kept: Object.fromEntries(Object.entries({ ...localStorage }).filter(([k]) => k.startsWith('open-ocean-')).sort()), night: 0 }); });
// steers the real boat by the helm alone, from inside the page, once a frame. Points: [along, across, ring to stay in]
const pilot = () => {
  const q = __qa, { K, host } = q, turn = d => Math.atan2(Math.sin(d), Math.cos(d));
  window.sailTo = (todo, end, o = {}) => new Promise(done => {
    const V = q.voyage(), out = { t0: V.run.t, u: 0, n: 0, min: 9, aground: 0, off: 0 }, was = host.frame; q.hold = true; q.drive = {}; let ground = false;
    host.frame = (dt, now) => {
      was(dt, now); const r = V.run, l = r.along, a = K.x - 36; if (o.safe) { r.hull = 100; } if (o.calm) { r.foes.length = 0; r.next.group = 1e9; r.next.tentacle = r.next.galleon = 99; }
      if (r.phase === 'choosing') { r.offer = null; r.due = 0; r.phase = 'sailing'; host.still = false; }
      if (l >= end || r.phase !== 'sailing') { q.drive = { rud: 0 }; host.frame = was; q.hold = false; return done({ ...out, t: r.t - out.t0, u: out.u / out.n, phase: r.phase, along: l, gap: l - r.storm, visited: r.visited.join(), hull: r.hull, cause: r.cause }); }
      while (todo.length > 1 && (todo[0][2] ? r.visited.includes(todo[0][2]) : l > todo[0][0] - 8)) todo.shift();
      const [tl, ta, id] = todo[0], gl = id ? Math.hypot(tl - l, ta - a) < 14 ? l + 25 : tl : Math.min(tl, Math.max(l + 25, l + Math.abs(a - ta))); let want = Math.atan2(-(gl - l), ta - a);
      for (const f of r.foes) if (f.kind === 'tentacle') { const dx = f.x - K.x, dz = f.z - K.z, D = Math.hypot(dx, dz), e = turn(want - Math.atan2(dz, dx)), c = Math.asin(Math.min(1, 12 / Math.max(D, 12))); if (D < 65 && Math.abs(e) < c) want += (e < 0 ? -1 : 1) * (c - Math.abs(e)); }
      const go = Math.hypot(K.vx, K.vz) * q.magic.boost; out.u += go; out.n++; if (r.t - out.t0 > 5) out.min = Math.min(out.min, go); if (K.aground && !ground) out.aground++; ground = K.aground; out.off = Math.max(out.off, Math.abs(a));
      q.drive = { rud: Math.max(-1, Math.min(1, turn(want - K.h) * 2 - K.r * 1.2)) };
    };
  });
  // the ship put down anywhere on the route, sailing north
  window.putAt = (along, across, h = -Math.PI / 2) => { const r = q.voyage().run; Object.assign(K, { x: 36 + across, z: 640 - along, h, vx: 4 * Math.cos(h), vz: 4 * Math.sin(h), r: 0, rud: 0, on: false }); r.storm = along - 160; r.along = along; q.voyage().snap(); };
};
const isle = async (p, id) => p.evaluate(id => { const i = __qa.voyage().route.islands.find(i => i.id === id), l = i.along, a = i.across; return { l, aim: a - Math.sign(a) * (i.ring - 5), ring: i.ring }; }, id);

const tests = {
  async start() {
    const g = await boot({ touch: true }, { dt: .05 }), p = g.p;
    await p.setViewportSize({ width: 390, height: 844 }); await frames(p, 1); await p.evaluate(() => __qa.home()); await p.tap('#go'); await p.waitForFunction(() => __qa.voyage()?.run, null, { timeout: 60000 }); await frames(p, 4);
    check(await p.evaluate(() => ['nav', 'bar', 'hint', 'sheet', 'tally', 'show', 'go', 'on'].every(i => !document.getElementById(i).getBoundingClientRect().width) && document.getElementById('stick').getBoundingClientRect().width > 0), 'a tap starts it: only the helm is left of the free-sailing screen');
    // the helm and a spell and a third finger, all at once
    const cdp = await g.ctx.newCDPSession(p), box = async s => { const b = await p.locator(s).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, touch = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y, id]) => ({ x, y, id })) });
    const s = await box('#stick'), j = await box('#vs .s0'), d = await box('#vs .d'), at = () => p.evaluate(() => { const c = __qa.host.camera, K = __qa.K, v = new __qa.host.T.Vector3(K.x, K.wl, K.z).project(c); return { q: c.quaternion.toArray().map(v => +v.toFixed(4)).join(), h: K.h, x: K.x, up: (v.y + 1) / 2, across: (v.x + 1) / 2, far: c.position.distanceTo(__qa.host.aim) }; }), a0 = await at();
    await touch('touchStart', [[s.x, s.y, 1]]); await touch('touchMove', [[s.x + 40, s.y, 1]]); await frames(p, 20); await touch('touchStart', [[s.x + 40, s.y, 1], [200, 330, 2]]);
    for (let i = 1; i < 6; i++) await touch('touchMove', [[s.x + 40, s.y, 1], [200 + i * 25, 330 - i * 20, 2]]); await frames(p, 4); await touch('touchMove', [[s.x + 40, s.y, 1]]);
    await touch('touchStart', [[s.x + 40, s.y, 1], [j.x, j.y, 3]]); await touch('touchMove', [[s.x + 40, s.y, 1]]); await frames(p, 3); const a1 = await at(), c1 = await p.evaluate(() => [__qa.voyage().run.spells[0].cool, __qa.voyage().run.ship.u]);
    check(a1.h > a0.h + .25 && c1[0] > 0, `one thumb steers (${((a1.h - a0.h) * 57.3).toFixed(0)} degrees) while the other casts`); check(a1.q === a0.q && Math.abs(a1.far - a0.far) < .01, 'and a finger dragged over the sea does not move the camera'); check(c1[1] > 5, `steering alone keeps her sailing: ${c1[1].toFixed(1)} m/s`);
    const x0 = (await at()).x; await touch('touchStart', [[s.x + 40, s.y, 1], [d.x, d.y, 4]]); await touch('touchMove', [[s.x + 40, s.y, 1]]); let worst = 0; for (let i = 0; i < 12; i++) { await frames(p, 1); worst = Math.max(worst, Math.abs((await at()).across - .5)); }
    const side = await p.evaluate(() => [__qa.K.x, Math.sin(__qa.K.h), __qa.voyage().run.dodge.cool]); check((side[0] - x0) > 6 && side[2] > 0, `the dodge goes the way the helm is held, ${(side[0] - x0).toFixed(0)} m to the right`); check(worst < .45 && worst > .1, `and she moves on the screen, not off it: up to ${(worst * 100).toFixed(0)}% from the middle`);
    await touch('touchEnd', []); const f = () => p.evaluate(() => { const v = document.documentElement.className + __qa.host.craft + __qa.host.view + document.body.className + document.getElementById('nav').className; return v; }), was = await f(), q0 = (await at()).q;
    for (const k of 'bcefghmqrtvx=-') await p.keyboard.press(k); await p.keyboard.down('q'); await frames(p, 3); await p.keyboard.up('q'); check(was === await f() && (await at()).q === q0, 'page keys do nothing'); await p.keyboard.press('p'); await frames(p, 2); check(await p.isVisible('#halt'), 'P pauses, and it says so'); await p.keyboard.press('p');
    for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) { await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => { Object.assign(__qa.K, { x: 36, z: 400, h: -Math.PI / 2, vx: 0, vz: -4, r: 0, rud: 0 }); __qa.voyage().run.foes.length = 0; __qa.voyage().snap(); }); await frames(p, 24); const up = (await at()).up * 100; check(up >= 30 && up <= 37, `${w} x ${h}: the ship is ${up.toFixed(1)}% from the bottom`); }
    const n = await p.evaluate(() => [__qa.voyage().scene.draws, Object.keys(__qa.voyage().scene.fleets).length]); check(n[0] < 20 && n[1] < 40, `${n[0]} extra draw calls now, ${n[1]} if everything there is were in view at once`); return g;
  },
  async again() {
    const g = await boot(), p = g.p; await go(p); await frames(p, 5); await p.evaluate(() => { __qa.hold = true; }); let worst = 0, left = '';
    await p.evaluate(async () => { const { newRun } = await import('./game/run.js'); const r = newRun(5); window.fresh = JSON.stringify(r); });
    for (let i = 0; i < 10; i++) {
      await p.evaluate(i => { const v = __qa.voyage(), r = v.run, K = __qa.K; r.hull = i % 2 ? .01 : 100; K.z = i % 2 ? 200 : -3150; K.x = 60; if (i % 2) r.storm = 500; else { r.boss = { t: 9, wall: 95, sunk: true, stage: 2, hp: 0, most: 1 }; } r.t = 100; r.spells[0].id = 'lightning'; r.up.twin = 1; r.shards = 9; r.visited.push('yard1'); r.foes.push({ id: 99, kind: 'longboat', x: K.x + 30, z: K.z - 30, h: 0, hp: 15, state: 'sail', t: 0, kx: 0, kz: 0, wave: 0, arm: 0, v: .9, still: 0 }); __qa.magic.gust(1); }, i);
      await p.waitForSelector('#vs .end', { timeout: 15000 }); await frames(p, 6); await p.waitForTimeout(420);
      const ms = await p.evaluate(() => new Promise(done => { const t = performance.now(), old = __qa.voyage().run; [...document.querySelectorAll('#vs .end button')].find(b => b.textContent.startsWith('Again')).click(); const c = () => __qa.voyage().run && __qa.voyage().run !== old && __qa.voyage().run.t > 0 ? done(performance.now() - t) : setTimeout(c, 5); c(); })); worst = Math.max(worst, ms);
      left ||= await p.evaluate(() => { const v = __qa.voyage(), r = JSON.parse(JSON.stringify(v.run)), f = JSON.parse(fresh), K = __qa.K, bad = []; for (const k of ['hull', 'phase', 'spells', 'foes', 'shots', 'waves', 'visited', 'offer', 'inStorm', 'cause', 'islands', 'seed', 'up', 'shards', 'boss', 'level', 'loot', 'balls']) if (JSON.stringify(r[k]) !== JSON.stringify(f[k])) bad.push(k); if (r.t > 1 || Math.abs(K.x - 36) > 1 || Math.abs(K.z - 640) > 9 || Math.abs(K.h + Math.PI / 2) > .1) bad.push('boat ' + [r.t, K.x, K.z, K.h]); if (document.querySelector('#vs .panel') || __qa.host.still || __qa.magic.idle || __qa.magic.pace !== 4 || __qa.magic.boost !== 1.75) bad.push('state'); return bad.join(); });
      const z = await p.evaluate(() => __qa.K.z); await frames(p, 6); if (await p.evaluate(z => z - __qa.K.z < 1, z)) left ||= 'does not sail';
    }
    check(worst < 12000, `ten times in a row, each on a new route; at worst ${(worst / 1000).toFixed(1)} s, most of it land drawn in software, so it says nothing about a phone`); check(!left, 'nothing left over from the last voyage ' + left); check(await p.evaluate(() => document.querySelectorAll('#vs').length === 1), 'one screen'); return g;
  },
  async pause() {
    const g = await boot(), p = g.p; await go(p); await frames(p, 10); const all = () => p.evaluate(() => JSON.stringify([__qa.voyage().run, __qa.K.x, __qa.K.z, __qa.K.h]));
    await p.click('#vs .halt'); await frames(p, 2); let was = await all(); await p.waitForTimeout(30000); check(was === await all(), '30 s of pause change nothing'); check(/frames a second[^]*up to \d+ enemies/.test(await p.textContent('#facts')), 'the pause menu tells what the phone managed: ' + (await p.textContent('#facts')).replace('\n', '; ')); await p.click('#on'); await frames(p, 3); check(was !== await all(), 'and it goes on');
    await p.evaluate(() => { __qa.dt = 0; }); await frames(p, 3);              // from here on the page's own clock
    const late = await p.evaluate(() => new Promise(done => { const v = __qa.voyage(), t = v.run.t, x = __qa.K.z, end = performance.now() + 10000; while (performance.now() < end); requestAnimationFrame(() => requestAnimationFrame(() => done([v.run.t - t, x - __qa.K.z]))); })); check(late[0] < .2 && late[1] < 1, `10 s without a single frame cost ${late[0].toFixed(2)} s of the voyage`);
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await frames(p, 2); was = await all(); await p.waitForTimeout(1500); check(was === await all() && await p.isVisible('#halt'), 'a hidden tab pauses it, so nobody comes back into a fight'); await p.evaluate(() => { delete document.hidden; __qa.dt = .1; }); await p.click('#on'); await frames(p, 2);
    await p.evaluate(() => { const r = __qa.voyage().run; const i = __qa.voyage().route.islands.findIndex(i => i.kind === 'cursed'), o = __qa.voyage().route.islands[i]; Object.assign(__qa.K, { x: o.x - Math.sign(o.across) * (o.ring - 8), z: o.z, h: -Math.PI / 2, vx: 0, vz: -4 }); r.islands[i].stay = 1.95; r.storm = 400; r.foes.length = 0; r.next.tentacle = 99; }); await p.waitForSelector('#vs .choice', { timeout: 15000 }); await frames(p, 2); was = await all(); await p.waitForTimeout(3000); check(was === await all(), 'the open choice stops storm, enemies, recharges and boat');
    await p.keyboard.press('1'); await frames(p, 3); check(await p.evaluate(() => Object.keys(__qa.voyage().run.up).length === 1 && !__qa.host.still) && was !== await all(), 'the answer takes the curse, and it sails on'); return g;
  },
  async leave() {
    const g = await boot(), p = g.p;
    for (const [craft, view, S, pause, trim] of [['cruiser', 'chase', { wind: 7.7, swell: 2.2, from: 215, speed: .5 }, false, false], ['sail', 'deck', { rain: .3, bolt: 2, sun: 3 }, true, true], ['yacht', 'iso', { cloud: .9 }, false, false]]) {
      await p.evaluate(([craft, view, S, trim]) => { const h = __qa.host; h.setCraft(craft); while (h.view !== view) document.getElementById('cam').click(); h.setWeather(S); Object.assign(__qa.K, { x: -40, z: 60, h: .5, vx: 6, vz: 3 }); if (trim !== document.getElementById('trim').checked) document.getElementById('trim').click(); }, [craft, view, S, trim]);
      if (craft === 'cruiser') { await p.keyboard.down('e'); await frames(p, 3); await p.keyboard.up('e'); }
      await p.evaluate(() => { __qa.hold = true; }); await frames(p, 2);
      const was = JSON.parse(await look(p)); await go(p); await frames(p, 6); await p.keyboard.down('d'); await frames(p, 3); await p.evaluate(() => __qa.magic.gust(1)); await p.keyboard.up('d');
      const mid = JSON.parse(await look(p)); check(mid.craft === 'yacht' && mid.view === 'iso' && mid.playing && mid.S.wind === 11 && mid.magic[0] === 4 && mid.magic[1] === 1.75, `from the ${craft}, ${view} view: a sailing boat in the Trade wind`);
      if (craft === 'sail') { await p.keyboard.press('p'); await frames(p, 2); await p.click('#quit'); } else { await p.evaluate(() => { __qa.voyage().run.hull = .01; __qa.voyage().run.storm = 900; }); await p.waitForSelector('#vs .end'); await p.waitForTimeout(450); await p.evaluate(() => { const b = [...document.querySelectorAll('#vs .veil .go button')].at(-1); b.click(); }); } check(await p.isVisible('#go'), 'the main menu'); await p.click('#free'); await frames(p, 2); const end = JSON.parse(await look(p)), bad = [];
      for (const k in was) { const a = was[k], b = end[k]; if (k === 'at' ? Math.hypot(a[0] - b[0], a[1] - b[1]) > 4 || Math.abs(a[2] - b[2]) > .3 : k === 'u' ? Math.abs(a - b) > 1.5 : k === 'wind' ? Math.abs(a - b) > .1 : k === 'cam' ? pause || craft !== 'sail' ? a.some((v, i) => Math.abs(v - b[i]) > (craft === 'sail' && i === 1 ? 4 : 2))/* on deck the eye rides the waves, which have moved on */ : false : JSON.stringify(a) !== JSON.stringify(b)) bad.push(`${k}: ${JSON.stringify(a)} is now ${JSON.stringify(b)}`); }
      check(!bad.length, 'everything is back ' + bad.join('; ')); if (craft === 'sail') console.log('       on deck: ' + was.cam + ', then ' + end.cam); check(await p.evaluate(() => !document.getElementById('vs') && document.getElementById('bar').getBoundingClientRect().width > 0 && !__qa.voyage().scene.draws), 'no trace of the voyage on the screen or in the sea'); await frames(p, 2);
    }
    return g;
  },
  async resume() {
    const g = await boot(), p = g.p, load = async () => { await p.reload(); await p.waitForFunction(() => window.__qa?.harbour && document.documentElement.classList.contains('ready'), null, { timeout: 60000 }); await p.evaluate(() => __qa.home()); };
    await p.evaluate(() => localStorage.setItem('storm-cruiser-save', JSON.stringify({ v: 1, shards: 7, got: { cruiser: 1, planks: 2, whirl: 1, light: 1 }, ship: 'cruiser' }))); await load();
    check(await p.isHidden('#anew') && /^Voyage/.test((await p.textContent('#gow'))) && /7 shards/.test(await p.textContent('#dock')), 'no voyage waits, and the menu says what there is to spend'); await go(p); await frames(p, 6); const n = await p.evaluate(() => ({ craft: __qa.host.craft, hull: __qa.voyage().run.hull, know: __qa.voyage().run.know.join(), light: __qa.voyage().route.islands.filter(i => i.kind === 'light').length }));
    check(n.craft === 'cruiser' && n.hull > 130 && n.know === 'whirl' && n.light === 1, 'the voyage starts with what the harbour gave: ' + JSON.stringify(n));
    const state = () => p.evaluate(() => { const r = __qa.voyage().run, K = __qa.K; return { seed: r.seed, t: r.t, along: r.along, x: K.x, h: K.h, hull: r.hull, shards: r.shards, up: JSON.stringify(r.up), foes: r.foes.length, craft: __qa.host.craft, isles: __qa.voyage().route.islands.map(i => i.id + i.along).join() }; });
    await p.evaluate(() => { const r = __qa.voyage().run; Object.assign(__qa.K, { x: 50, z: -300, h: -1.4 }); r.storm = 700; r.hull = 71; r.shards = 13; r.up.heavy = 1; __qa.voyage().snap(); }); await frames(p, 4); await p.keyboard.press('p'); await frames(p, 2); const a = await state(); await p.click('#quit'); check(await p.isVisible('#anew') && /Carry on/.test(await p.textContent('#go')) && / m to/.test(await p.textContent('#go')), 'the main menu offers to carry on: ' + await p.textContent('#gos'));
    await load(); check(await p.isVisible('#anew'), 'also after closing the game'); await p.evaluate(() => { __qa.hold = true; }); await go(p); const b = await state(), same = ['seed', 'up', 'shards', 'craft', 'isles'].every(k => a[k] === b[k]) && Math.abs(a.along - b.along) < 25 && Math.abs(a.x - b.x) < 15 && Math.abs(a.hull - b.hull) < 15 && b.t >= a.t && b.t - a.t < 4; check(same, `the same voyage goes on, at ${b.along.toFixed(0)} m` + (same ? '' : JSON.stringify([a, b])));
    await p.evaluate(() => { __qa.voyage().run.hull = .01; __qa.voyage().run.storm = 5e3; }); await p.waitForSelector('#vs .end', { timeout: 20000 }); const tale = await p.textContent('#vs .tale'), s = await p.evaluate(() => JSON.parse(localStorage.getItem('storm-cruiser-save'))); check(tale.length > 20 && s.voyages === 1 && s.shards === 7 && !await p.evaluate(() => localStorage.getItem('storm-cruiser-voyage')), 'lost: a line in the log, no shards, and nothing left to carry on: ' + tale);
    await p.waitForTimeout(450); await p.evaluate(() => [...document.querySelectorAll('#vs .go button')].find(b => /^Harbour/.test(b.textContent)).click()); await p.waitForSelector('#port:not([hidden]) .place'); check(await p.evaluate(() => document.activeElement?.closest('#port') !== null), 'from the end of a voyage straight to the harbour'); await p.click('[data-key=done]'); check(await p.isVisible('#go') && await p.isHidden('#anew'), 'and from there to the main menu');
    await go(p); await frames(p, 3); await p.evaluate(() => { const r = __qa.voyage().run; __qa.K.z = -3150; r.shards = 40; r.boss = { t: 9, wall: 95, sunk: true, stage: 2, hp: 0, most: 1 }; }); await p.waitForSelector('#vs .end', { timeout: 20000 }); check(await p.locator('#vs .tale.first').count() === 1 && await p.evaluate(() => JSON.parse(localStorage.getItem('storm-cruiser-save')).shards >= 47) && /^Harbour/.test(await p.textContent('#vs .go .main')), 'won: the shards are home, a page for the first time, and the harbour comes first'); return g;
  },
  async broken() {
    const g = await boot({}, { craft: 'cruiser' }), p = g.p; let gone = true; await g.ctx.route('**/game/*.js*', r => gone ? r.fulfill({ status: 404, body: 'gone' }) : r.continue());
    await p.evaluate(() => __qa.home()); await p.click('#go'); await p.waitForSelector('#note:not([hidden])'); check(/could not load/.test(await p.textContent('#note')), 'a plain message: ' + await p.textContent('#note')); check(!await p.evaluate(() => document.documentElement.classList.contains('voyage')), 'no half voyage'); await p.click('#free');
    await p.keyboard.down('w'); await frames(p, 25); await p.keyboard.up('w'); check(await p.evaluate(() => __qa.K.u > .5), 'the boat still drives'); gone = false; await go(p).then(() => check(true, 'a second press starts it once the files can load'), () => check(false, 'a second press starts it once the files can load'));
    await p.evaluate(() => { __qa.voyage().scene.draw = () => { throw new Error('test'); }; }); await frames(p, 4); check(await p.evaluate(() => !__qa.voyage().on && __qa.host.frame === null && !document.getElementById('vs') && __qa.host.craft === 'cruiser'), 'a fault in the voyage gives free sailing back'); return g;
  },
  async pace() {
    const g = await boot({ width: 200, height: 200 }, { rest: 4 }), p = g.p; await go(p); await p.evaluate(pilot);
    const r = await p.evaluate(async () => { const q = __qa, K = q.K, out = []; q.hold = true; for (const deg of [180, 150, 120, 90, 70, 50]) { const h = -Math.PI / 2 + (180 - deg) / 57.3; putAt(60, deg > 100 ? 0 : -60, h); let n = 0, u = 0, m = 0, toward = 0; const b = q.magic.boost; q.voyage().run.next.group = 1e9; q.voyage().run.next.tentacle = q.voyage().run.next.galleon = 99; await new Promise(done => { const f = q.host.frame; q.host.frame = (dt, now) => { f(dt, now); q.voyage().run.hull = 100; q.voyage().run.storm = -500; q.voyage().run.foes.length = 0; let d = h - K.h; q.drive = { rud: Math.max(-1, Math.min(1, d * 2 - K.r)) }; if (++n > 60) { u += Math.hypot(K.vx, K.vz) * b; toward -= K.vz * b; m++; } if (n >= 160) { q.host.frame = f; done(); } }; }); out.push([deg, u / m, toward / m]); } return out; });
    for (const [d, u, t] of r) console.log(`  ${String(d).padStart(3)} degrees off the wind: ${u.toFixed(2)} m/s, ${t.toFixed(2)} towards the goal`); check(r[0][2] >= 6.8, `straight down the lane: ${r[0][2].toFixed(2)} m/s`); check(r.every(v => v[1] > 5.2), 'no course stalls'); return g;
  },
  async lane(part = 1) {
    const g = await boot({ width: 200, height: 200 }, { rest: 10 }), p = g.p; await go(p); await p.evaluate(pilot); const from = (part - 1) * 472;
    const r = await p.evaluate(async from => { if (from) { putAt(from, 0); const V = __qa.voyage(), r = V.run; r.next.tentacle = V.route.tentacles.findIndex(t => t.along > from + 80); if (r.next.tentacle < 0) r.next.tentacle = 99; r.next.galleon = V.route.galleons.filter(g => g < from).length; r.next.group = 5; } return sailTo([[3900, 0]], from + 472, { safe: true }); }, from);
    console.log(`  ${from} to ${from + 472} m in ${r.t.toFixed(1)} s: ${r.u.toFixed(2)} m/s over the ground, ${((r.along - from) / r.t).toFixed(2)} towards the goal, slowest ${r.min.toFixed(2)}, at most ${r.off.toFixed(0)} m off the lane, ${r.gap.toFixed(0)} m ahead of the storm`);
    check((r.along - from) / r.t >= 6.6, 'fast enough for a fair storm'); check(!r.aground && !r.visited, 'never aground, and no island visited by accident'); if (+part === 8) check(await p.evaluate(() => { const r = __qa.voyage().run; return !!r.boss || r.along > 3770; }), 'the end of the route is reached'); return g;
  },
  async isle(id = 'yard1', way = 'early') {
    const g = await boot({ width: 200, height: 200 }, { rest: 10 }), p = g.p; await go(p); await p.evaluate(pilot); const i = await isle(p, id);
    const r = await p.evaluate(([i, id, way]) => { putAt(i.l - 130, 0); const o = Math.abs(i.aim); return sailTo(way === 'early' ? [[i.l - 6, i.aim, id], [i.l + 600, 0]] : [[i.l - o - 10, 0], [i.l - 6, i.aim, id], [i.l + o + 10, 0], [i.l + 600, 0]], i.l + 130, { safe: true, calm: true }); }, [i, id, way]), back = await p.evaluate(() => Math.abs(__qa.K.x - 36));
    console.log(`  the ${id} island, ${way === 'early' ? 'aimed for early' : 'turning off late'}: ${r.t.toFixed(1)} s for 260 m at ${r.u.toFixed(2)} m/s, so ${(r.t - 260 / 7.08).toFixed(1)} s more than straight on at the 7.08 m/s of the lane test; ${back.toFixed(0)} m from the lane at the end`);
    check(r.visited === id, 'visited'); check(!r.aground, 'never aground'); return g;
  },
  async whole(seed = 5, from = 0) {
    const g = await boot({ width: 200, height: 200 }, { rest: 10, seed: +seed }), p = g.p; await go(p); await p.evaluate(pilot);
    await p.evaluate(from => {
      const q = __qa, { K, host } = q, V = q.voyage(), turn = d => Math.atan2(Math.sin(d), Math.cos(d)), L = window.LOG = { hurt: {}, ground: 0, say: [], errors: 0, foes: 0, far: 0 }, R = V.route, was = host.frame, ev = V.scene.event; let g = false, said = -99, asked = -99, hold = 0;
      const key = k => { for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { key: k, code: k === ' ' ? 'Space' : k > '0' && k < '9' ? 'Digit' + k : 'Key' + k.toUpperCase(), bubbles: true })); };
      V.scene.event = e => { if (e.type === 'hurt') L.hurt[e.by] = Math.round(((L.hurt[e.by] || 0) + e.amount) * 10) / 10; ev(e); };
      if (+from) { putAt(+from, 0); const r = V.run; for (const k of ['tentacle', 'galleon']) { const l = k === 'tentacle' ? R.tentacles.map(t => t.along) : R.galleons; r.next[k] = l.filter(a => a < +from + 60).length; } r.level = Math.round(1 + from / 420); r.up = { twin: 1, quick: 1, heavy: 1, burst: 1 }; r.spells[1] = { id: 'shield', cool: 0, max: 14 }; }
      q.hold = true; q.drive = {};
      host.frame = (dt, now) => {
        was(dt, now); const r = V.run; if (!r) return; const l = r.along, a = K.x - 36, b = r.foes.find(f => f.kind === 'ghost'); if (K.aground && !g) L.ground++; g = K.aground; L.foes = Math.max(L.foes, r.foes.length); L.far = Math.max(L.far, r.boss ? 0 : Math.abs(a));
        if (r.t - said > 60) { said = r.t; L.say.push(`${r.t.toFixed(0)} s: ${l.toFixed(0)} m, storm ${(l - r.storm).toFixed(0)} m behind, hull ${r.hull.toFixed(0)}, level ${r.level}, ${r.shards} shards${b ? `, ghost ship ${(b.hp / r.boss.most * 100).toFixed(0)}%` : ''}`); }
        if (r.phase === 'won' || r.phase === 'sunk') { host.frame = was; q.hold = false; L.end = { phase: r.phase, cause: r.cause, t: r.t, hull: r.hull, level: r.level, shards: r.shards, visited: r.visited.join(), sunk: r.sunk }; return; }
        if (r.phase === 'choosing') { if (Math.abs(now - asked) > 600) { asked = now; const n = document.querySelectorAll('#vs .choice .opt').length; key(r.offer.kind === 'level' ? '1' : r.offer.kind === 'replace' ? '2' : String(n || 1)); L.asked = (L.asked || 0) + 1; if (L.asked > 80) { r.offer = null; r.phase = 'sailing'; L.errors++; } } return; }
        let want;
        if (b) { const d = Math.hypot(b.x - K.x, b.z - K.z), [cx, cz] = [36 + R.arena.across, 640 - R.arena.along]; want = Math.atan2(b.z - K.z, b.x - K.x) + 1.57 - Math.max(-1, Math.min(1, (d - 46) / 25)); if (Math.hypot(K.x - cx, K.z - cz) > 68) want = Math.atan2(cz - K.z, cx - K.x); }
        else { const i = R.islands.find((i, n) => !r.islands[n].done && l < i.along + 8 && i.kind !== 'cursed'), aim = i && i.across - Math.sign(i.across) * (i.ring - 6), off = i && Math.abs(aim - a); let gl = l + Math.max(30, Math.abs(a)), ga = 0; if (i) { if (Math.hypot(i.along - l, off) < 16) { gl = l + 25; ga = aim; } else if (i.along - l < off * 1.2 + 45) { gl = i.along; ga = aim; } } want = Math.atan2(-(gl - l), ga - a); }
        const round = (x, z, room, reach) => { const dx = x - K.x, dz = z - K.z, D = Math.hypot(dx, dz), e = turn(want - Math.atan2(dz, dx)), c = Math.asin(Math.min(1, room / Math.max(D, room))); if (D < reach && Math.abs(e) < c) want += (e < 0 ? -1 : 1) * (c - Math.abs(e)); };
        let near = 99, ahead = 0, by = null; const c = Math.cos(K.h), n = Math.sin(K.h);
        for (const f of r.foes) { const dx = f.x - K.x, dz = f.z - K.z, D = Math.hypot(dx, dz), fwd = dx * c + dz * n; if (f.kind === 'tentacle') round(f.x, f.z, 12, 60); if (f.kind === 'galleon') round(f.x, f.z, 13, 40); if (fwd > 0 && fwd < 45 && Math.abs(dz * c - dx * n) < 14) ahead++; if (D < near) { near = D; by = f; } }
        for (const o of [...R.obstacles, ...R.islands]) round(o.x, o.z, o.r + 9, o.r + 50);
        if (r.spells[0]?.cool <= 0 && ahead > (b ? 0 : 1)) key('j'); if (r.spells[1]?.cool <= 0 && near < 20) key('k');
        const ball = r.balls.find(o => Math.hypot(o.x - K.x, o.z - K.z) < 9); let rud = Math.max(-1, Math.min(1, turn(want - K.h) * 2 - K.r * 1.2)); if (hold > 0) { hold -= dt; rud = Math.sign(rud) || 1; } else if ((near < 10 || ball) && r.dodge.cool <= 0 && !(r.shield.left > 0)) { const o = ball || by; rud = (o.z - K.z) * c - (o.x - K.x) * n > 0 ? -1 : 1; hold = .1; key(' '); }
        q.drive = { rud };
      };
    }, from);
    let told = 0; const t0 = Date.now(); while (Date.now() - t0 < 900000) { const [say, end, on] = await p.evaluate(() => [LOG.say, !!LOG.end, __qa.voyage().on]); for (; told < say.length; told++) console.log('  ' + say[told]); if (process.env.WATCH) console.log(await p.evaluate(() => { const r = __qa.voyage().run; return JSON.stringify([r.phase, r.t, r.offer, LOG.asked, document.querySelectorAll('#vs .choice .opt').length, __qa.host.playing, __qa.frames]); })); if (end || !on) break; await p.waitForTimeout(1000); }
    const L = await p.evaluate(() => LOG); console.log('  ' + JSON.stringify({ ...L, say: undefined })); check(L.end, 'the voyage comes to an end'); if (!L.end) return g; check(L.ground === 0, 'never aground'); check(+from || L.end.visited, 'islands visited: ' + L.end.visited); check(!L.errors, 'every question could be answered from the keyboard');
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForSelector('#vs .end', { timeout: 30000 }); console.log('  ' + (await p.innerText('#vs .end')).replace(/\s+/g, ' ')); return g;
  },
  async rings(id = 'yard1', half = 1) {
    const g = await boot({ width: 200, height: 200 }, { rest: 10 }), p = g.p; await go(p); await p.evaluate(pilot); let good = 0; const i = await isle(p, id);
    for (let k = 0; k < 5; k++) { const n = k * 2 + +half - 5.5, r = await p.evaluate(async ([i, id, n]) => { await __qa.voyage().begin(); putAt(i.l - 55, i.aim * .6 + n * 3, -Math.PI / 2 + n * .08); return sailTo([[i.l - 6, i.aim, id], [i.l + 90, i.aim * .3]], i.l + 45, { safe: true, calm: true }); }, [i, id, n]); if (r.visited === id && !r.aground) good++; else console.log('  ', n, JSON.stringify(r)); }
    check(good === 5, `${id}: in, claimed and out again without grounding, ${good} of 5 starts`); return g;
  },
};
(async () => {
  const [, , t = 'start', ...arg] = process.argv; if (!tests[t]) throw new Error('Use: ' + Object.keys(tests).join(', '));
  const g = await tests[t](...arg), bad = [...g.errors.filter(e => t !== 'broken' || !/404|test|Failed/.test(e)), ...await g.p.evaluate(() => __qa.errors.map(String))]; check(!bad.length, bad[0] || 'no errors'); await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); process.exit(checks.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
