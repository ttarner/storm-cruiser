// The rules of a voyage, no browser, a few seconds: every number a ticket promises, then simple automatic players over many seeds.
const path = require('path'), { pathToFileURL } = require('url'), load = f => import(pathToFileURL(path.join(__dirname, '../game', f)).href);
let bad = 0; const check = (ok, t) => { console.log(ok ? '  ok  ' : '  FAIL', t); if (!ok) bad++; }, near = (a, b, e = .05) => Math.abs(a - b) <= e;
(async () => {
  const { ROUTE, alongOf, acrossOf, place } = await load('route.js'), { newRun, makeRnd, runStep, STEP, ROCKS, RING } = await load('run.js');
  const { LONGBOAT, TENTACLE, SAFE_GAP, toKeel, SHIP } = await load('enemies.js'), { SPELLS, SHOT } = await load('spells.js'), { STORM, stormSpeed } = await load('storm.js');
  const CALM = { ...ROUTE, islands: [], longboats: { first: 1e9, every: 25, size: [4, 6] }, tentacles: [] }, N = Math.PI / 2, V = ROUTE.vref, L = ROUTE.length;
  // a ship put where the check wants it; go() keeps every event with its time
  const at = (along, across = 0, more) => { const [x, z] = place(along, across); return { x, z, h: -N, vx: 0, vz: 0, u: 0, aground: false, dodge: 0, cast: -1, pick: null, ...more }; };
  const sea = (route = CALM, o = {}) => { const run = newRun(1, { route, ...o }), rnd = makeRnd(1), log = []; run.storm = -999; return { run, log, of: t => log.filter(e => e.type === t), go(sec, input) { for (let i = 0, n = Math.round(sec * 60); i < n; i++) { runStep(run, typeof input === 'function' ? input(i / 60) : input, STEP, rnd, route); for (const e of run.events) log.push({ ...e, at: run.t }); } return this; } }; };
  const put = (s, kind, along, across, hp, more) => { const [x, z] = place(along, across), f = { id: s.run.next.id++, kind, x, z, h: N, hp, state: kind === 'tentacle' ? 'up' : 'sail', t: 0, kx: 0, kz: 0, wave: 0, arm: 0, ...more }; s.run.foes.push(f); return f; };
  const quietGun = s => { s.run.shot.cool = 1e9; return s; }, press = (i, more) => t => ({ ...i, ...(t === 0 ? more : {}) }), frozen = s => JSON.stringify({ ...s.run, events: [] });

  console.log('\nStart, end and repeat (#8)');
  {
    const play = seed => { const run = newRun(seed), rnd = makeRnd(seed), ev = []; for (let i = 0; i < 9000; i++) { runStep(run, at(i * V / 60, 6 * Math.sin(i / 200), { dodge: i % 500 ? 0 : 1, cast: i % 700 ? -1 : i / 700 % 2 }), STEP, rnd); for (const e of run.events) ev.push({ ...e }); } return JSON.stringify([run, ev]); };
    const a = play(7); check(a === play(7), 'the same seed and inputs give the same voyage, event for event'); check(a !== play(8), 'another seed gives another voyage');
    const r = newRun(3); check(JSON.stringify(r) === JSON.stringify(structuredClone(r)) && r.hull === 100 && r.phase === 'sailing', 'the voyage is plain data and starts with 100 hull');
    let s = sea().go(1, at(L)); check(s.run.phase === 'won' && s.of('won').length === 1, 'crossing the finish wins, once');
    const still = frozen(s); s.go(30, at(100, 0, { cast: 0, dodge: 1 })); check(still === frozen(s), 'nothing moves after the end');
    s = sea(); s.run.hull = 4; put(s, 'longboat', 0, 0, 15); s.go(1, at(0)); check(s.run.phase === 'sunk' && s.run.cause === 'longboats' && s.of('lost').length === 1 && s.run.hull === 0, 'hull 0 loses, and the cause is what took the last of it');
    s = sea(); s.run.hull = 4; put(s, 'longboat', L, 0, 15); s.go(1, at(L)); check(s.run.phase === 'won' && !s.of('lost').length, 'won and lost in one step counts as won');
  }

  console.log('\nThe storm (#11)');
  {
    const reach = STORM.over * (-STORM.slow + Math.sqrt(STORM.slow ** 2 + 2 * (STORM.fast - STORM.slow) / STORM.over * (L - STORM.from) / V)) / (STORM.fast - STORM.slow);
    let s = sea(); s.run.storm = STORM.from; while (s.run.storm < L) s.go(STEP, at(L - .1)); check(near(s.run.t, reach, .1), `reaches the finish after ${s.run.t.toFixed(1)} s, ${(s.run.t - L / V).toFixed(0)} s after a ship at the normal pace`);
    check(near(stormSpeed(0, 4), 4 * STORM.slow, 1e-9) && near(stormSpeed(STORM.over / 2, 4), 2 * (STORM.slow + STORM.fast), 1e-9) && near(stormSpeed(900, 4), 4 * STORM.fast, 1e-9), `speed rises evenly from ${STORM.slow} to ${STORM.fast} of the normal pace`);
    s = sea(); s.run.storm = 50; s.go(10, at(40)); check(near(s.run.hull, 60, .1) && s.run.inStorm, `10 s inside costs ${(100 - s.run.hull).toFixed(1)} hull`); check(near(s.of('hurt').length, 40, 1), 'and tells of it once a point, not every step');
    const h = s.run.hull; s.go(5, at(200)); check(s.run.hull === h && !s.run.inStorm, 'leaving stops the loss at once');
    s = sea(); s.run.storm = 50; s.go(1, press(at(40), { dodge: 1, cast: 1 })); check(near(s.run.hull, 96, .1) && s.run.shield.hp === 30, 'neither dodge nor shield keeps the storm out');
    s = sea(); s.run.storm = 50; s.go(26, at(40)); check(s.run.phase === 'sunk' && s.run.cause === 'storm', 'it can sink the ship');
  }

  console.log('\nDodge (#12)');
  {
    const s = sea().go(8.5, at(0, 0, { dodge: -1 })), d = s.of('dodge'); check(d.length === 3 && d.every(e => e.side === -1) && near(d[1].at - d[0].at, 4), `held down it goes every ${(d[1].at - d[0].at).toFixed(2)} s, with its side`);
    const hit = wait => { const s = quietGun(sea()); s.go(wait, press(at(0), { dodge: 1 })); put(s, 'longboat', 0, 0, 15); s.go(STEP, at(0)); return [s.run.hull, s.run.foes.length]; };
    check(hit(.25).join() === '100,1' && hit(.35).join() === `${100 - LONGBOAT.harm},0`, 'no damage lands for 0.3 s, and it does after');
    const g = sea().go(.2, press(at(0, 0, { aground: true }), { dodge: 1 })), safe = g.run.hull === 100; g.go(.3, at(0, 0, { aground: true })); check(safe && g.run.hull === 100 - ROCKS.harm, 'the ground does not hurt during it either, but does when still aground after it');
  }

  console.log('\nBolts and longboats (#13)');
  {
    let s = sea(); put(s, 'longboat', 40, 0, 15); s.go(8, at(0)); const shots = s.of('shot'); check(s.of('hit').length === 2 && s.of('sunk').length === 1 && s.run.hull === 100, `two bolts sink a longboat, ${s.of('sunk')[0]?.at.toFixed(1)} s after the first is fired at 40 m`); check(near(shots[1].at - shots[0].at, .9), 'one bolt every 0.9 s');
    s = sea(); put(s, 'longboat', SHOT.range + 15, 0, 15, { h: -N }); s.go(1, at(0)); check(!s.of('shot').length, `no bolt beyond ${SHOT.range} m`);
    s = sea(); const under = put(s, 'tentacle', 20, 0, 40, { state: 'shadow', t: -99 }), boat = put(s, 'longboat', 42, 0, 15); s.go(1.3, at(0)); check(under.hp === 40 && boat.hp === 5, 'bolts pass over a shadow');
    s = quietGun(sea()); put(s, 'longboat', 20, 0, 15); s.go(12, at(0)); check(s.run.hull === 100 - LONGBOAT.harm && s.of('hurt').length === 1 && !s.run.foes.length, `one contact costs ${LONGBOAT.harm} hull once, and the boat is lost`);
    s = quietGun(sea()); put(s, 'longboat', 60, 0, 15); let shift = 0, went = false; s.go(14, () => { const f = s.run.foes[0]; if (f && toKeel(s.run.ship, f.x, f.z) < 9) went = true; if (went) shift = Math.min(17, shift + .8); return at(s.run.t * V, shift, { dodge: went ? 1 : 0 }); }); check(went && s.run.hull === 100, 'a dodge at the last moment gets away from one');
    let land = 0, over = -99, close = 99, seen = 0, pair = 99; const sizes = new Set();
    for (const limit of [40, 7]) for (let seed = 0; seed < 60; seed++) {
      const route = { ...ROUTE, longboats: { first: 1, every: 6, size: [4, 6] } }, run = newRun(seed, { limit, route }), rnd = makeRnd(seed), had = new Set(); run.shot.cool = 1e9;
      for (let i = 0; i < 3600; i++) {
        const along = 460 + i * V / 60, across = 90 * Math.sin(seed + i / 900); run.hull = 100; run.storm = -999; if (run.phase === 'choosing') run.phase = 'sailing'; runStep(run, at(along, across), STEP, rnd, route); over = Math.max(over, run.foes.length - limit); let fresh = 0;
        for (const f of run.foes) {
          if (!had.has(f.id)) { had.add(f.id); close = Math.min(close, Math.hypot(f.x - run.ship.x, f.z - run.ship.z)); if (f.kind === 'longboat') { fresh++; if (alongOf(f.x, f.z) - along < 113 && Math.abs(acrossOf(f.x, f.z) - across) < 22) seen++; } }
          if (f.kind === 'longboat') for (const o of route.islands) if (Math.hypot(f.x - o.x, f.z - o.z) < o.r) land++;
        }
        if (fresh && limit === 40) sizes.add(fresh);
        if (i % 60 === 0) { const b = run.foes.filter(f => f.kind === 'longboat' && f.t > 6); for (let p = 0; p < b.length; p++) for (let q = 0; q < p; q++) pair = Math.min(pair, Math.hypot(b[p].x - b[q].x, b[p].z - b[q].z)); }
      }
    }
    check(over === 0, 'the limit is reached and never passed, at 40 and at 7'); check(close >= SAFE_GAP, `nothing appears closer than ${SAFE_GAP} m (nearest ${close.toFixed(0)} m)`); check(!seen, 'longboats appear outside what a phone shows'); check(Math.max(...sizes) === 6 && sizes.has(4) && sizes.has(5), 'groups of 4 to 6');
    check(!land, 'no longboat sails over an island'); check(pair > 2.5, `they do not stack: at least ${pair.toFixed(1)} m apart`);
    const c = sea(); for (let i = 0; i < 40; i++) put(c, 'longboat', 60 + 9 * (i % 5), 9 * Math.floor(i / 5) - 36, 1e9); const input = at(0), rnd = makeRnd(1), t0 = performance.now(); for (let i = 0; i < 6000; i++) { c.run.hull = 100; c.run.storm = -999; runStep(c.run, input, STEP, rnd, CALM); } console.log(`        a step with a crowd takes ${((performance.now() - t0) / 6000).toFixed(3)} ms on this computer, which says little about a phone`);
  }

  console.log('\nRogue wave and water shield (#14)');
  {
    let s = quietGun(sea()); const b = put(s, 'longboat', 25, 5, 100), side = put(s, 'longboat', 25, 30, 100); s.go(2.4, press(at(0), { cast: 0 }));
    check(b.hp === 60 && s.of('hit').length === 1, '40 damage, once to each foe'); check(side.hp === 100, 'only what it rolls over');
    const run = cast => { const s = quietGun(sea()), f = put(s, 'longboat', 40, 0, 100); s.go(4.5, press(at(0), { cast })); return alongOf(f.x, f.z); }, back = run(0) - run(-1); check(back > 8 && back < 14, `pushes a boat back ${back.toFixed(1)} m`);
    const again = (slot, id) => { const s = sea(); s.go(30, at(0, 0, { cast: slot })); const e = s.of(id); return e[1].at - e[0].at; }; check(near(again(0, 'wave'), 12) && near(again(1, 'shield'), 14), 'recharge 12 s and 14 s');
    s = quietGun(sea()); s.go(STEP, at(0, 0, { cast: 1 })); for (let i = 0; i < 4; i++) { put(s, 'longboat', 0, 0, 15); s.go(.1, at(0)); } check(s.run.hull === 90 && s.of('shieldBroke').length === 1, 'the shield takes 30, breaks once, and the next blow lands');
    s = sea(); s.go(3.9, press(at(0), { cast: 1 })); const up = s.run.shield.left > 0; s.go(.2, at(0)); check(up && s.run.shield.left === 0 && s.run.shield.hp === 0, 'it lasts 4 s');
    s = quietGun(sea()); s.go(STEP, at(0, 0, { cast: 1 })); s.run.shield.hp = 4; put(s, 'longboat', 0, 0, 15); s.go(.1, at(0)); check(s.run.hull === 94, 'what is left of a blow goes through');
  }

  console.log('\nTentacles (#15)');
  {
    const one = { ...CALM, tentacles: [{ along: 100, across: 0 }] }; let s = quietGun(sea(one)); s.go(40, t => at(Math.min(98, t * V))); const sh = s.of('shadow')[0], up = s.of('rise')[0], hu = s.of('hurt');
    check(near(sh.at, STEP, 1e-9), `the shadow is there at once when the spot is ${TENTACLE.far} m ahead or nearer`); check(up.at - sh.at >= .9 && hu[0].at > up.at, `it shows for ${(up.at - sh.at).toFixed(1)} s first, and harm comes ${(hu[0].at - up.at).toFixed(1)} s after it rises`); check(hu.length === 1 && hu[0].amount === 12, 'one touch costs 12 hull once, however long it lasts');
    s = quietGun(sea(one)); s.go(3, t => at(Math.min(98, 19 + t * 50))); check(s.of('hurt')[0].at - s.of('shadow')[0].at >= .9, 'even racing in at the speed of a dodge there is 0.9 s of warning');
    s = quietGun(sea()); put(s, 'tentacle', 50, 0, 40); s.go(12, t => at(50, t % 4 < 2 ? 0 : 20)); check(s.of('hurt').length === 3, 'leaving and coming back is a new touch');
    s = sea(one); s.go(1, at(100 - TENTACLE.near + 1)); check(!s.run.foes.length, `none comes up closer than ${TENTACLE.near} m`);
    s = quietGun(sea()); const k = put(s, 'tentacle', 30, 0, 100), { x, z } = k; s.go(5, press(at(0), { cast: 0 })); check(k.hp === 60 && k.x === x && k.z === z, 'the rogue wave hurts one and does not move it');
    s = sea(); put(s, 'tentacle', 28, 0, 40); s.go(6, at(0)); check(s.of('sunk').length === 1 && s.of('hit').length === 4, 'four bolts clear one');
    let gap = 1e9; for (const a of ROUTE.tentacles) for (const b of ROUTE.tentacles) if (a !== b) gap = Math.min(gap, Math.hypot(a.along - b.along, a.across - b.across)); check(gap > 2 * (TENTACLE.r + SHIP.beam) + 20, `no two close the lane: at least ${gap.toFixed(0)} m apart`);
  }

  console.log('\nChain lightning (#16)');
  {
    const L = { spells: ['lightning', 'shield'] }, row = (n, step) => { const s = quietGun(sea(CALM, L)); for (let i = 0; i < n; i++) put(s, 'tentacle', 20 + i * step, 0, 100); return s.go(STEP, at(0, 0, { cast: 0 })); };
    let s = row(6, 10); check(s.run.foes.filter(f => f.hp === 75).length === 4 && s.of('lightning')[0].points.length === 5, 'strikes 4, each once, for 25; its points start at the ship');
    s = row(4, SPELLS.lightning.jump + 1); check(s.run.foes.filter(f => f.hp < 100).length === 1, 'never jumps further than its range');
    s = sea(CALM, L); put(s, 'longboat', 80, 0, 15); s.go(1, at(0, 0, { cast: 0 })); check(!s.of('lightning').length && s.run.spells[0].cool === 0, 'no target in range: it does not fire and stays ready');
    s = quietGun(sea(CALM, { spells: ['shield', 'lightning'] })); put(s, 'tentacle', 20, 0, 1000); s.go(10, at(0, 0, { cast: 1 })); const e = s.of('lightning'); check(e.length === 2 && near(e[1].at - e[0].at, 9), 'works in slot 2 as well, every 9 s');
  }

  console.log('\nIslands, ground and the choice (#17, #18)');
  {
    const quiet = { ...ROUTE, longboats: CALM.longboats, tentacles: [] }, by = (i, out) => { const o = ROUTE.islands[i], a = acrossOf(o.x, o.z); return at(alongOf(o.x, o.z), a - Math.sign(a) * (o.ring + out)); }, inn = by(0, -2), off = by(0, 2), dry = at(0), wet = at(0, 0, { aground: true });
    let s = sea(quiet); s.run.hull = 30; s.go(RING.stay - .1, inn).go(.1, off).go(RING.stay - .1, inn); const none = !s.run.visited.length; s.go(.15, inn); check(none && s.run.hull === 70 && s.run.visited.join() === 'repair', `${RING.stay} s inside repairs 40, and leaving the ring starts them again`);
    s.go(10, inn).go(1, off).go(10, inn); check(s.run.hull === 70 && s.of('repair').length === 1, 'once a voyage'); s = sea(quiet); s.run.hull = 80; s.go(4, inn); check(s.run.hull === 100 && s.of('repair')[0].amount === 20, 'never above 100');
    s = sea(); s.go(1, wet); check(s.run.hull === 92 && s.of('hurt').length === 1, `one grounding costs ${ROCKS.harm} hull once`); s.go(1.5, dry).go(1, wet); check(s.run.hull === 92, 'scraping again within 2 s is the same grounding'); s.go(2.1, dry).go(1, wet); check(s.run.hull === 84, 'after 2 s clear it is a new one');
    const offer = () => { const s = sea(quiet); s.go(1, press(by(1, 9), { cast: 1, dodge: 1 })); put(s, 'longboat', 700, 0, 15); return s.go(RING.stay + .02, by(1, -2)); };
    s = offer(); check(s.run.phase === 'choosing' && s.run.offer === 'lightning' && s.of('offer').length === 1, 'the spell island stops the voyage and offers chain lightning');
    const was = frozen(s); s.go(20, at(0, 0, { cast: 0, dodge: 1, aground: true })); check(was === frozen(s), 'storm, foes, recharges and clock stand still while it is open');
    const pick = p => { const s = offer(); s.go(STEP, { ...by(1, -2), pick: p }); return s.run.phase === 'sailing' && s.run.offer === null && s.run.spells.map(q => q.id).join(); };
    check(pick(0) === 'lightning,shield' && pick(1) === 'wave,lightning' && pick('keep') === 'wave,shield', 'replacing either slot and keeping both all work'); check(newRun(1).spells.map(q => q.id).join() === 'wave,shield', 'a new voyage starts with rogue wave and water shield');
  }

  // Automatic players on a ship that keeps one steady pace and cannot turn tighter than 12 m. A guide to the numbers, not a proof that it is fun.
  const len = (a, b) => Math.sqrt(a * a + b * b), turn = d => Math.atan2(Math.sin(d), Math.cos(d)), isl = ROUTE.islands.map(i => ({ ...i, along: alongOf(i.x, i.z), across: acrossOf(i.x, i.z) }));
  const voyage = (seed, P) => {
    const pace = P.pace || V, run = newRun(seed), rnd = makeRnd(seed), luck = makeRnd(seed + 9999), act = at(0), lost = {}, todo = []; let [x, z] = place(0, (luck() - .5) * 4), h = -N, most = 0, gust = 0, side = 1, think = 0, tick = 0, want = h;
    if (P.islands) for (const i of isl) { const aim = i.across - Math.sign(i.across) * (i.ring - 5), d = Math.abs(aim); todo.push([i.along - d - 10, 0], [i.along - 6, aim, i.id], [i.along + d + 10, 0]); } todo.push([ROUTE.length + 60, 0]);
    while ((run.phase === 'sailing' || run.phase === 'choosing') && run.t < 900) {
      let dodge = 0, cast = -1;
      if (tick++ % 6 === 0) {                                                              // steers ten times a second
        const l = alongOf(x, z), a = acrossOf(x, z); while (todo.length > 1 && (todo[0][2] ? run.visited.includes(todo[0][2]) : l > todo[0][0] - 8)) todo.shift();
        const [tl, ta, id] = todo[0], gl = id ? len(tl - l, ta - a) < 14 ? l + 25 : tl : Math.min(tl, Math.max(l + 25, l + Math.abs(a - ta))); want = Math.atan2(-(gl - l), ta - a);
        if (P.hands) for (const f of run.foes) if (f.kind === 'tentacle') { const dx = f.x - x, dz = f.z - z, D = len(dx, dz), e = turn(want - Math.atan2(dz, dx)), clear = Math.asin(Math.min(1, 11 / Math.max(D, 11))); if (D < 60 && Math.abs(e) < clear) want += (e < 0 ? -1 : 1) * (clear - Math.abs(e)); }
      }
      if (P.hands && think-- <= 0) {                                                       // looks up five times a second, and lets two chances in three go by, as a hand would
        think = 12; let d = 99, by = null, ahead = 0, about = 0; for (const f of run.foes) { if (f.state === 'shadow') continue; const D = toKeel(run.ship, f.x, f.z), dx = f.x - x, dz = f.z - z, fwd = dx * Math.cos(h) + dz * Math.sin(h), wide = Math.abs(dz * Math.cos(h) - dx * Math.sin(h)); if (D < d) { d = D; by = f; } if (fwd > 0 && fwd < 60 && wide < 11) ahead++; if (D < 60) about++; }
        run.spells.forEach((s, i) => { if (s.cool <= 0 && (s.id === 'wave' ? ahead >= 2 : s.id === 'shield' ? d < 17 : about >= 2) && luck() < .33) cast = i; });
        if (d < 15 && run.dodge.cool <= 0 && run.shield.left <= 0 && luck() < .33) dodge = -Math.sin(h) * (by.x - x) + Math.cos(h) * (by.z - z) > 0 ? -1 : 1;
      }
      const go = run.phase === 'sailing' ? STEP : 0; h += Math.max(-1, Math.min(1, turn(want - h) / .2)) * pace / 12 * go; const c = Math.cos(h), n = Math.sin(h); let vx = pace * c, vz = pace * n;
      if (gust > 0) { gust -= go; vx -= n * side * 17 / .35; vz += c * side * 17 / .35; }
      x += vx * go; z += vz * go; let aground = false;
      for (const o of ROUTE.islands) { const d = len(x - o.x, z - o.z), r = o.r + 4; if (d < r) { aground = true; x = o.x + (x - o.x) / d * r; z = o.z + (z - o.z) / d * r; } }
      for (const f of run.foes) if (f.state === 'up') { const d = len(x - f.x, z - f.z) || 1, r = TENTACLE.r + 1; if (d < r) { x = f.x + (x - f.x) / d * r; z = f.z + (z - f.z) / d * r; } }
      Object.assign(act, { x, z, h, vx, vz, u: pace, aground, dodge, cast, pick: run.phase === 'choosing' ? 1 : null }); runStep(run, act, STEP, rnd); most = Math.max(most, run.foes.length);
      for (const e of run.events) { if (e.type === 'dodge') { gust = .35; side = e.side; } if (e.type === 'hurt') lost[e.by] = (lost[e.by] || 0) + e.amount; }
    }
    return { run, most, lost, gap: run.along - run.storm };
  };
  const mid = a => a.sort((p, q) => p - q)[a.length >> 1], some = (n, P) => {
    const all = Array.from({ length: n }, (_, s) => voyage(s, P)), won = all.filter(v => v.run.phase === 'won'), causes = {}, lost = {}; for (const v of all) { if (v.run.cause) causes[v.run.cause] = (causes[v.run.cause] || 0) + 1; for (const k in v.lost) lost[k] = (lost[k] || 0) + v.lost[k] / n; }
    return { won: won.length / n * 100, hull: all.map(v => v.run.hull).sort((a, b) => a - b), time: mid(won.map(v => v.run.t)), gap: mid(won.map(v => v.gap)), most: Math.max(...all.map(v => v.most)), causes, lost, seen: all.reduce((k, v) => k + v.run.visited.length, 0) / n };
  };
  console.log('\nAutomatic players, 150 voyages each at ' + V + ' m/s'); const T = [];
  for (const [name, P] of [['straight ahead, no hands', {}], ['both islands, no hands', { islands: 1 }], ['straight, dodge and spells', { hands: 1 }], ['both islands, dodge and spells', { islands: 1, hands: 1 }]]) {
    const r = some(150, P); T.push(r); console.log(`  ${name}: won ${r.won.toFixed(0)}%, hull left ${[15, 75, 135].map(i => r.hull[i].toFixed(0)).join(' / ')} (low, middle, high), ${r.time?.toFixed(0)} s, storm ${r.gap?.toFixed(0)} m behind at the finish, at most ${r.most} foes`);
    console.log(`      hull lost on average: ${Object.entries(r.lost).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ') || 'none'}; sunk by ${JSON.stringify(r.causes)}; islands ${r.seen.toFixed(1)}`);
  }
  const [bare, , hands, full] = T; console.log(`  both islands cost ${(full.time - hands.time).toFixed(0)} s more than the straight way`);
  check(bare.won < 50, 'a player who does nothing usually sinks'); check(full.won >= 80, 'a careful player who visits both islands usually wins'); check(hands.won > bare.won, 'dodging and casting is worth it'); check(T.every(r => r.most <= 40), 'the limit holds in every voyage');

  console.log('\nThe same careful player, both islands, on a slower ship: 5 voyages each'); const now = { ...STORM };
  for (const storm of [{ from: -210, slow: .8, fast: .95 }, { from: -160, slow: .85, fast: .95 }, now]) {
    Object.assign(STORM, storm); console.log(`  storm from ${STORM.from} m at ${STORM.slow} to ${STORM.fast} of the pace${storm === now ? ' (in use)' : ''}`);
    for (const pace of [6.9, 6.8, 6.6, 6.4]) { const r = some(5, { islands: 1, hands: 1, pace }); console.log(`    ${pace} m/s: won ${r.won.toFixed(0)}%, middle hull ${r.hull[2].toFixed(0)}, ${r.time?.toFixed(0) ?? '-'} s, storm took ${(r.lost.storm || 0).toFixed(0)}, sunk by ${JSON.stringify(r.causes)}`); }
  }
  console.log(bad ? `\n${bad} checks failed` : '\nAll good'); process.exit(bad ? 1 : 0);
})();
