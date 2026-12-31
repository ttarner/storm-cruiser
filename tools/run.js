// The rules of a voyage, no browser, a few seconds: every number a ticket promises, then simple automatic players over many seeds.
//   node tools/run.js rules          the promises alone, some seconds
//   node tools/run.js [voyages]      and the players, a minute with 40
//   node tools/run.js harbour [voyages]   what each thing from the harbour is worth, minutes
const path = require('path'), { pathToFileURL } = require('url'), load = f => import(pathToFileURL(path.join(__dirname, '../game', f)).href);
let bad = 0; const check = (ok, t) => { console.log(ok ? '  ok  ' : '  FAIL', t); if (!ok) bad++; }, near = (a, b, e = .05) => Math.abs(a - b) <= e;
(async () => {
  const { ROUTE, alongOf, acrossOf, place, toughAt } = await load('route.js'), { newRun, makeRnd, runStep, routeOf, STEP, ROCKS, RING, SHIPS, PLANK, dodgeCool } = await load('run.js');
  const { LONGBOAT, TENTACLE, GALLEON, BALL, SAFE_GAP, toKeel, SHIP } = await load('enemies.js'), { BOSS } = await load('boss.js'), { CARDS, CURSES, TRADES, SKILLS, RARE, GAIN, levelNeed, XP } = await load('growth.js'), { SPELLS, SHOT, BOLT } = await load('spells.js'), { STORM, stormSpeed } = await load('storm.js');
  const CALM = { ...ROUTE, islands: [], obstacles: [], tentacles: [], loot: [], galleons: [], parts: [{ to: 1, every: 0, size: [0, 0] }] }, N = Math.PI / 2, V = ROUTE.vref, L = ROUTE.length;
  // a ship put where the check wants it; go() keeps every event with its time
  const at = (along, across = 0, more) => { const [x, z] = place(along, across); return { x, z, h: -N, vx: 0, vz: 0, u: 0, aground: false, dodge: 0, cast: -1, pick: null, ...more }; };
  const sea = (route = CALM, o = {}) => { const run = newRun(1, route, { spells: ['wave', 'shield'], ...o }), rnd = makeRnd(1), log = []; run.storm = -999; return { run, log, of: t => log.filter(e => e.type === t), go(sec, input) { for (let i = 0, n = Math.round(sec * 60); i < n; i++) { runStep(run, typeof input === 'function' ? input(i / 60) : input, STEP, rnd, route); for (const e of run.events) log.push({ ...e, at: run.t }); } return this; } }; };
  const put = (s, kind, along, across, hp, more) => { const [x, z] = place(along, across), f = { id: s.run.next.id++, kind, x, z, h: N, hp, state: kind === 'tentacle' ? 'up' : 'sail', t: 0, kx: 0, kz: 0, wave: 0, arm: 0, still: 0, v: { longboat: LONGBOAT.speed, galleon: GALLEON.speed }[kind] || 0, ...(kind === 'galleon' ? { r: GALLEON.r, gun: 0, harm: GALLEON.harm, by: 'galleons', dir: 0 } : {}), ...more }; s.run.foes.push(f); return f; };
  const quietGun = s => { s.run.shot.cool = 1e9; return s; }, press = (i, more) => t => ({ ...i, ...(t === 0 ? more : {}) }), frozen = s => JSON.stringify({ ...s.run, events: [] });

  console.log('\nStart, end and repeat (#8)');
  {
    const play = seed => { const route = routeOf(seed), run = newRun(seed, route), rnd = makeRnd(seed), ev = []; for (let i = 0; i < 9000; i++) { runStep(run, at(i * V / 60, 6 * Math.sin(i / 200), { dodge: i % 500 ? 0 : 1, cast: i % 700 ? -1 : i / 700 % 2, pick: i % 3 }), STEP, rnd, route); for (const e of run.events) ev.push({ ...e }); } return JSON.stringify([run, ev]); };
    const a = play(7); check(a === play(7), 'the same seed and inputs give the same voyage, event for event'); check(a !== play(8), 'another seed gives another voyage');
    const r = newRun(3); check(JSON.stringify(r) === JSON.stringify(structuredClone(r)) && r.hull === 100 && r.phase === 'sailing', 'the voyage is plain data and starts with 100 hull');
    const meet = () => { const s = sea().go(STEP, at(L)); return s; }, ghost = s => s.run.foes.find(f => f.kind === 'ghost');
    let s = meet(); check(s.run.phase === 'sailing' && s.of('boss').length === 1 && !!ghost(s), 'the end of the route is not the end: the ghost ship waits there, once');
    ghost(s).hp = 1; s.go(6, at(L + 90)); check(s.run.phase === 'won' && s.of('won').length === 1, 'sinking it wins, once');
    const still = frozen(s); s.go(30, at(100, 0, { cast: 0, dodge: 1 })); check(still === frozen(s), 'nothing moves after the end');
    s = sea(); s.run.hull = 4; put(s, 'longboat', 0, 0, 15); s.go(1, at(0)); check(s.run.phase === 'sunk' && s.run.cause === 'longboats' && s.of('lost').length === 1 && s.run.hull === 0, 'hull 0 loses, and the cause is what took the last of it');
    s = meet(); s.run.hull = .01; ghost(s).hp = 1; s.run.storm = 1e9; put(s, 'longboat', L, 0, 15); s.run.shots.push({ x: ghost(s).x, z: ghost(s).z, vx: 0, vz: 0, left: 1 }); s.go(STEP, at(L)); check(s.run.phase === 'won' && !s.of('lost').length, 'won and lost in one step counts as won');
  }

  console.log('\nThe storm (#11)');
  {
    let s = sea(); s.run.storm = STORM.from; while (s.run.storm < L) s.go(STEP, at(L - .1)); check(s.run.t - L / V > 25 && s.run.t - L / V < 90, `reaches the end of the route after ${s.run.t.toFixed(0)} s, ${(s.run.t - L / V).toFixed(0)} s after a ship at the normal pace`);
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
      const route = { ...routeOf(seed), galleons: [], parts: [{ to: 1, every: 6, size: [4, 6] }] }, run = newRun(seed, route, { limit }), rnd = makeRnd(seed), had = new Set(); run.shot.cool = 1e9;
      for (let i = 0; i < 3600; i++) {
        const along = 460 + (seed % 6) * 420 + i * V / 60, across = 30 * Math.sin(seed + i / 900); run.hull = 100; run.storm = -999; if (run.phase === 'choosing') run.phase = 'sailing'; runStep(run, at(along, across), STEP, rnd, route); over = Math.max(over, run.foes.length - limit); let fresh = 0;
        for (const f of run.foes) {
          if (!had.has(f.id)) { had.add(f.id); close = Math.min(close, Math.hypot(f.x - run.ship.x, f.z - run.ship.z)); if (f.kind === 'longboat') { fresh++; if (alongOf(f.x, f.z) - along < 113 && Math.abs(acrossOf(f.x, f.z) - across) < 22) seen++; } }
          if (f.kind === 'longboat') for (const o of [...route.islands, ...route.obstacles]) if (Math.hypot(f.x - o.x, f.z - o.z) < o.r) land++;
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
    
  }

  console.log('\nChain lightning (#16)');
  {
    const L = { spells: ['lightning', 'shield'] }, row = (n, step) => { const s = quietGun(sea(CALM, L)); for (let i = 0; i < n; i++) put(s, 'tentacle', 20 + i * step, 0, 100); return s.go(STEP, at(0, 0, { cast: 0 })); };
    let s = row(6, 10); check(s.run.foes.filter(f => f.hp === 75).length === 4 && s.of('lightning')[0].points.length === 5, 'strikes 4, each once, for 25; its points start at the ship');
    s = row(4, SPELLS.lightning.jump + 1); check(s.run.foes.filter(f => f.hp < 100).length === 1, 'never jumps further than its range');
    s = sea(CALM, L); put(s, 'longboat', 80, 0, 15); s.go(1, at(0, 0, { cast: 0 })); check(!s.of('lightning').length && s.run.spells[0].cool === 0, 'no target in range: it does not fire and stays ready');
    s = quietGun(sea(CALM, { spells: ['shield', 'lightning'] })); put(s, 'tentacle', 20, 0, 1000); s.go(10, at(0, 0, { cast: 1 })); const e = s.of('lightning'); check(e.length === 2 && near(e[1].at - e[0].at, 9), 'works in slot 2 as well, every 9 s');
  }

  console.log('\nIslands, ground and small finds (#36, #37)');
  {
    const one = (kind, more) => ({ ...CALM, islands: [{ id: kind + 1, kind, along: 600, across: 60, x: place(600, 60)[0], z: place(600, 60)[1], r: 15, ring: 46 }], ...more }), inn = at(600, 20), off = at(600, 0), dry = at(0), wet = at(0, 0, { aground: true });
    let s = sea(one('yard')); s.run.hull = 30; s.go(RING.stay - .1, inn).go(.1, off).go(RING.stay - .1, inn); const none = !s.run.visited.length; s.go(.15, inn); check(none && s.run.hull === 70 && s.run.visited.join() === 'yard1', `${RING.stay} s inside a shipyard repairs 40, and leaving the ring starts them again`);
    s.go(10, inn).go(1, off).go(10, inn); check(s.run.hull === 70 && s.of('repair').length === 1, 'once a voyage'); s = sea(one('yard')); s.run.hull = 80; s.go(4, inn); check(s.run.hull === 100 && s.of('repair')[0].amount === 20, 'never above 100');
    s = sea(one('shards')).go(4, inn); check(s.run.shards === GAIN.shards && s.run.phase === 'sailing', `a shard island gives ${GAIN.shards} shards and does not stop the voyage`);
    s = sea(one('merchant')).go(3, inn); check(s.run.offer?.kind === 'trade' && s.go(1, press(inn, { pick: 1 })).run.phase === 'choosing', 'the merchant sells nothing to a poor ship'); s.run.shards = 20; s.go(STEP, { ...inn, pick: 1 }); check(s.run.shards === 20 - TRADES.lesson && s.run.offer?.kind === 'level', 'a lesson costs its price and opens three cards'); s = sea(one('merchant')); s.run.shards = 9; s.run.hull = 20; s.go(3, inn).go(STEP, { ...inn, pick: 0 }); check(s.run.hull === 60 && s.run.shards === 1, 'and so do repairs');
    s = sea(one('cursed')).go(3, inn); const c = s.run.offer; check(c?.kind === 'curse' && c.cards.length === 2 && c.cards.every(k => CURSES.includes(k)), 'the cursed island offers two curses'); s.go(1, press(inn, { pick: 'keep' })); check(!Object.keys(s.run.up).length && s.run.phase === 'sailing', 'and may be refused');
    s = sea(one('cursed')).go(3, inn); s.run.offer.cards = ['blood', 'greed']; s.go(STEP, { ...inn, pick: 0 }); check(s.run.up.blood === 1 && s.run.hullMax === 75 && s.run.hull === 75, 'blood takes 25 of the hull for good');
    const float = kind => ({ ...CALM, loot: [{ id: 1, kind, ...Object.fromEntries(place(50, 0).map((v, i) => ['xz'[i], v])) }] }); s = sea(float('crate')).go(1, at(40)); const early = s.run.shards; s.go(1, at(45)); check(!early && s.run.shards === GAIN.crate && !s.run.loot.length, `wreckage gives ${GAIN.crate} shards when sailed over`);
    s = sea(float('barrel')); s.run.hull = 50; s.go(1, at(48)); check(s.run.hull === 55, 'a barrel repairs 5'); s = sea(float('charm')); s.run.spells[0].cool = 10; s.go(STEP, at(48)); check(near(s.run.spells[0].cool, 5), 'a charm halves what is left of the recharges');
    s = sea(); s.go(1, wet); check(s.run.hull === 92 && s.of('hurt').length === 1, `one grounding costs ${ROCKS.harm} hull once`); s.go(1.5, dry).go(1, wet); check(s.run.hull === 92, 'scraping again within 2 s is the same grounding'); s.go(2.1, dry).go(1, wet); check(s.run.hull === 84, 'after 2 s clear it is a new one');
  }

  console.log('\nExperience and cards (#32)');
  {
    let s = sea(); put(s, 'longboat', 40, 0, 15); s.go(8, at(0)); check(s.run.xp === 1, 'a longboat sunk gives 1'); s = quietGun(sea()); put(s, 'longboat', 20, 0, 15); s.go(12, at(0)); check(s.run.xp === 0 && !s.run.foes.length, 'one that rams the ship gives none');
    const level = (o, up = {}) => { const s = sea(CALM, o); s.run.xp = levelNeed(1) - 1; Object.assign(s.run.up, up); put(s, 'longboat', 20, 0, 1); return s.go(2, at(0)); };
    s = level({ spells: ['wave', null] }); check(s.run.phase === 'choosing' && s.run.offer.kind === 'level' && s.run.offer.cards.length === 3 && s.run.offer.cards.every(c => SKILLS.includes(c) && c !== 'wave'), 'the first level offers three new skills');
    const was = frozen(s); s.go(20, at(0, 0, { cast: 0, dodge: 1, aground: true })); check(was === frozen(s), 'everything stands still while the cards are open');
    const id = s.run.offer.cards[2]; s.go(STEP, at(0, 0, { pick: 2 })); check(s.run.spells[1]?.id === id && s.run.phase === 'sailing' && s.run.level === 2, 'a skill goes into the empty slot');
    s = level({ spells: ['wave', 'shield'] }, { astern: 1, thick: 1 }); s.run.offer = { kind: 'level', cards: ['fog', 'twin', 'quick'] }; s.go(STEP, at(0, 0, { pick: 0 })); const ask = s.run.offer.kind; s.go(STEP, at(0, 0, { pick: 'keep' })); const back = s.run.offer?.kind; s.go(STEP, at(0, 0, { pick: 0 })).go(STEP, at(0, 0, { pick: 0 }));
    check(ask === 'replace' && back === 'level' && s.run.spells.map(q => q.id).join() === 'fog,shield' && !s.run.up.astern && s.run.up.thick === 1, 'with both slots full it asks which to give up, keeping goes back to the cards, and improvements go with the skill');
    s = sea(); s.run.due = 2; s.go(STEP, at(0)).go(STEP, at(0, 0, { pick: 'keep' })).go(STEP, at(0)); check(s.run.phase === 'choosing' && s.run.due === 0, 'two levels at once open one after the other, and cards may be refused');
    let bad = 0; for (let seed = 0; seed < 400; seed++) { const s = sea(CALM, { spells: ['wave', seed % 2 ? 'fog' : null] }), rnd = makeRnd(seed); s.run.rnd = 0; for (let k = 0; k < 24; k++) { s.run.due = 1; runStep(s.run, at(0), STEP, rnd, CALM); const o = s.run.offer; if (!o) break; if (new Set(o.cards).size !== o.cards.length || o.cards.some(c => CARDS[c] && (CARDS[c].of && !s.run.spells.some(q => q?.id === CARDS[c].of) || s.run.up[c] >= CARDS[c].most)) || o.cards.some(c => s.run.spells.some(q => q?.id === c))) bad++; runStep(s.run, at(0, 0, { pick: Math.floor(rnd() * o.cards.length) }), STEP, rnd, CALM); if (s.run.offer) runStep(s.run, at(0, 0, { pick: 0 }), STEP, rnd, CALM); } } check(!bad, 'no card twice, none held already, none for a skill the ship does not have');
  }

  console.log('\nFog, wind and what the cards do (#33)');
  {
    const lab = (id, up, far, sec, kind = 'tentacle') => { const s = quietGun(sea(CALM, { spells: [id, null] })); Object.assign(s.run.up, up); const f = put(s, kind, far, 0, 500); s.go(sec, press(at(0), { cast: 0 })); return [s, f]; };
    let [s, f] = lab('fog', {}, 60, 4, 'longboat'); const [t, g] = lab('shield', {}, 60, 4, 'longboat'); void t; f = Math.abs(f.h - N); check(f < .01 && g.hp === 500, 'in fog a longboat holds its course');
    s = quietGun(sea(CALM, { spells: ['fog', null] })); put(s, 'galleon', 30, 0, 90, { h: 0 }); s.go(4.5, press(at(0), { cast: 0 })); check(!s.of('aim').length, 'and a galleon does not fire');
    s = sea(CALM, { spells: ['wind', null] }); put(s, 'tentacle', 25, 0, 1e6); s.go(5.4, press(at(0), { cast: 0 })); const fast = s.of('shot').length; s = sea(); put(s, 'tentacle', 25, 0, 1e6); s.go(5.4, at(0)); check(fast >= s.of('shot').length * 1.3, `cursed wind fires ${fast} bolts where ${s.of('shot').length} are usual`);
    s = quietGun(sea(CALM, { spells: ['wind', null] })); s.go(STEP, at(0, 0, { cast: 0 })); put(s, 'longboat', 0, 0, 15); s.go(.1, at(0)); check(s.run.hull === 100 - LONGBOAT.harm * 1.25, 'and blows hurt a quarter more');
    check(lab('wave', { astern: 1 }, -30, 3)[1].hp === 460, 'the second wave rolls astern'); check(lab('fog', { choke: 1 }, 20, 4)[1].hp < 482, 'choking fog wears down what is inside'); check(lab('lightning', { stun: 1 }, 40, 1, 'longboat')[1].still > .5, 'lightning can hold a boat still'); [s, f] = lab('wind', { gale: 1 }, 20, 1); check(f.hp === 490, 'the gale strikes round the ship');
    s = quietGun(sea()); s.run.up.burst = 1; put(s, 'tentacle', 20, 0, 100); s.go(STEP, at(0, 0, { cast: 1 })); s.run.shield.hp = 1; put(s, 'longboat', 0, 0, 1e3); s.go(.1, at(0)); check(s.run.foes.find(f => f.kind === 'tentacle').hp === 70, 'the shield bursts when it breaks');
    const bolts = up => { const s = sea(); Object.assign(s.run.up, up); const f = put(s, 'tentacle', 25, 0, 1e6); s.go(9, at(0)); return 1e6 - f.hp; }; const [one, two, quick, heavy, blood] = [{}, { twin: 1 }, { quick: 2 }, { heavy: 2 }, { blood: 1 }].map(bolts); check(two === 2 * one && quick > one * 1.4 && near(heavy, one * 1.8, 1) && near(blood, one * 1.4, 1), `bolts in 9 s: ${one}, twin ${two}, quick ${quick}, heavy ${heavy}, blood ${blood.toFixed(0)}`);
  }

  console.log('\nGhost galleon (#39)');
  {
    let worst = 9, shot = 0, hits = 0, straight = 0, close = 99; const fight = (seed, dodge) => { const s = quietGun(sea()); s.run.dodge.cool = 1e9; put(s, 'galleon', 90, seed % 2 ? 30 : -30, 1e6, { h: -N }); let x = 0, a = 0, vx = 0; s.go(40, t => { const b = dodge && s.run.balls.find(b => Math.hypot(b.x - s.run.ship.x, b.z - s.run.ship.z) < 30); vx = b ? (b.vx > 0 ? -1 : 1) * 0 + (s.run.foes[0]?.dir > -N ? 1 : -1) * 4 : -a * .3; a += vx / 60; return at(t * V, a, { vx, vz: -V }); }); const f = s.run.foes[0]; void x; for (const e of s.of('broadside')) { shot++; worst = Math.min(worst, e.at - Math.max(...s.of('aim').filter(q => q.at < e.at).map(q => q.at))); } if (f) close = Math.min(close, Math.hypot(f.x - s.run.ship.x, f.z - s.run.ship.z)); return s.of('hurt').length; };
    for (let i = 0; i < 6; i++) { straight += fight(i, false); hits += fight(i, true); }
    check(shot > 6 && worst >= .9, `every broadside is announced ${worst.toFixed(2)} s before (${shot} seen)`); check(BALL.speed <= 2.5 * V, `its balls fly at ${BALL.speed / V} of the normal pace`); check(straight > 6 && hits < straight, `sailing straight on takes ${straight} hits in six fights, giving way ${hits}`);
  }

  console.log('\nThe ghost ship (#42)');
  {
    const c = ROUTE.arena, s = sea(); let worst = 9, out = 0, aim = 0; s.run.hullMax = s.run.hull = 1e9; s.go(120, t => { const f = s.run.foes.find(f => f.kind === 'ghost'); if (f) { out = Math.max(out, Math.hypot(alongOf(f.x, f.z) - c.along, acrossOf(f.x, f.z))); f.hp = Math.max(1, BOSS.hp * (1 - t / 125)); } const a = t * .18; return at(c.along - 45 * Math.cos(a), 45 * Math.sin(a), { vx: 0, vz: 0 }); });
    for (const e of s.log) { if (e.type === 'aim') aim = e.at; if (e.type === 'broadside' || e.type === 'charge') worst = Math.min(worst, e.at - aim); }
    check(worst >= .9 && s.of('charge').length > 2 && s.of('broadside').length > 10, `broadsides, rings and charges (${s.of('broadside').length} and ${s.of('charge').length}) all show ${worst.toFixed(2)} s before`); check(out < c.r + 8, `it stays in the arena: ${out.toFixed(0)} m from its middle at most`); check(s.of('stage').length === 2, 'it changes twice');
    const st = s.run.storm; s.go(5, at(c.along)); check(s.run.storm === st && !s.run.inStorm, 'the storm no longer advances'); s.go(1, at(c.along - c.r - 5)); check(s.run.inStorm, 'but it stands round the arena');
  }
  console.log('\nWhat the harbour gives (M3)');
  {
    const plain = JSON.stringify(newRun(5)), odd = newRun(5, routeOf(5), { craft: 'raft', planks: 99, bolts: -4, know: ['wave', 'gold'] }); check(plain === JSON.stringify(newRun(5, routeOf(5), {})) && odd.craft === 'yacht' && odd.planks === 3 && odd.bolts === 0 && !odd.know.length, 'a damaged save cannot give more than the harbour sells');
    const b = newRun(5, routeOf(5), { craft: 'cruiser', planks: 3 }); check(newRun(5).hull === SHIPS.yacht.hull && b.hull === SHIPS.cruiser.hull + 3 * PLANK && b.hull === b.hullMax, `hull ${newRun(5).hull} and ${SHIPS.cruiser.hull}, and ${PLANK} more for each plank`);
    const bolts = o => { const s = sea(CALM, o), f = put(s, 'tentacle', 25, 0, 1e6); s.go(9.5, at(0)); return [1e6 - f.hp, s.of('hit').length]; }, [a, n] = bolts(), [c] = bolts({ bolts: 2 }), [, m] = bolts({ craft: 'cruiser' }); check(near(c / a, 1 + 2 * BOLT, 1e-6), `two bolts bought: ${((c / a - 1) * 100).toFixed(0)}% more damage`); check(m < n, `the cruiser fires ${m} bolts where the sailing ship fires ${n}`);
    const s = sea(CALM, { craft: 'cruiser' }).go(12, at(0, 0, { dodge: 1 })), d = s.of('dodge'); check(near(d[1].at - d[0].at, SHIPS.cruiser.cool) && dodgeCool(s.run) === SHIPS.cruiser.cool, `she dodges every ${SHIPS.cruiser.cool} s`);
    let stray = 0, met = 0; for (let seed = 0; seed < 300; seed++) for (const know of [[], RARE]) { const s = sea(CALM, { spells: ['wave', null], know }), rnd = makeRnd(seed); for (let k = 0; k < 8; k++) { if (k % 2) s.run.due = 1; else { s.run.offer = { kind: 'trade', cards: Object.keys(TRADES) }; s.run.phase = 'choosing'; s.run.shards = 99; } runStep(s.run, at(0, 0, { pick: k % 2 ? null : 1 }), STEP, rnd, CALM); const o = s.run.offer; if (!o) continue; const had = o.cards.filter(c => RARE.includes(c) || RARE.includes(CARDS[c]?.of)); if (know.length) met += had.length; else stray += had.length; runStep(s.run, at(0, 0, { pick: Math.floor(rnd() * o.cards.length) }), STEP, rnd, CALM); if (s.run.offer) runStep(s.run, at(0, 0, { pick: 0 }), STEP, rnd, CALM); } }
    check(!stray && met > 100, 'the bought skills are never on a card, nor in a lesson, before they are known');
  }

  console.log('\nWhirlpool');
  {
    const W = SPELLS.whirl, open = (up = {}) => { const s = quietGun(sea(CALM, { spells: ['whirl', 'wave'], know: RARE })); Object.assign(s.run.up, up); return s; }, away = (s, f) => { const [x, z] = place(W.ahead, 0); return Math.hypot(f.x - x, f.z - z); };
    let s = open(); s.go(STEP, at(0, 0, { cast: 0 })); check(near(alongOf(0, s.of('whirl')[0].z), W.ahead, 1e-6), `in open water it opens ${W.ahead} m ahead`); s.go(W.life, at(0)); check(!s.run.whirls.length, `and closes after ${W.life} s`);
    s = open(); for (let i = 0; i < 3; i++) put(s, 'longboat', 50 + i * 4, 6, 100); s.go(STEP, at(0, 0, { cast: 0 })); check(s.run.whirls[0].x !== place(0, 0)[0], 'with foes ahead it opens on them');
    s = open(); s.run.whirls.push({ x: place(W.ahead, 0)[0], z: place(W.ahead, 0)[1], t: 0 }); const boats = [0, 1, 2, 3].map(i => put(s, 'longboat', W.ahead + 18 * Math.cos(i * 1.57), 18 * Math.sin(i * 1.57), 1e4, { still: 99 })), big = put(s, 'galleon', W.ahead + 18, 6, 1e4, { still: 99 }), arm = put(s, 'tentacle', W.ahead - 14, 8, 1e4), was = [away(s, big), arm.x, arm.z]; s.go(1, at(0)); const slow = was[0] - away(s, big), fast = 18 - Math.max(...boats.map(f => away(s, f))); s.go(2, at(0));
    check(boats.every(f => away(s, f) < 12), `it draws longboats in from 18 m to ${Math.max(...boats.map(f => away(s, f))).toFixed(0)} m`); check(slow > 0 && slow < fast * .7, `a galleon more slowly: ${slow.toFixed(1)} m in the first second where the slowest boat makes ${fast.toFixed(1)}`); check(arm.x === was[1] && arm.z === was[2] && arm.hp < 1e4 && big.hp < 1e4 && boats.every(f => f.hp < arm.hp), 'a tentacle stays rooted; all are ground, most of all in the middle');
    const aims = up => { const s = open(up); s.run.whirls.push({ x: place(40, 0)[0], z: place(40, 0)[1], t: 0 }); put(s, 'galleon', 40, 8, 1e4, { h: 0 }); return s.go(4, at(0)).of('broadside').length; }; check(aims({}) > 0 && !aims({ undertow: 1 }), 'with the undertow a galleon in it cannot fire');
    const end = up => { const s = open(up); s.run.whirls.push({ x: place(40, 0)[0], z: place(40, 0)[1], t: W.life - .6 }); const f = put(s, 'tentacle', 40, 10, 1e3); s.go(1, at(0)); return [1e3 - f.hp, s.of('geyser').length]; }; check(end({ geyser: 1 })[0] - end({})[0] === W.geyser.harm && end({ geyser: 1 })[1] === 1, `the geyser strikes once more for ${W.geyser.harm}`);
    const roll = first => { const s = open(); for (let i = 0; i < 6; i++) put(s, 'longboat', 48 + (i % 3) * 5, i < 3 ? -17 : 17, 1e4, { still: 99 }); if (first) s.run.whirls.push({ x: place(53, 0)[0], z: place(53, 0)[1], t: 0 }); s.go(1.5, at(0)); s.go(3, press(at(0), { cast: 1 })); return s.run.foes.filter(f => f.wave).length; }; check(roll(true) > roll(false), `a rogue wave after it strikes ${roll(true)} of 6 scattered boats, ${roll(false)} without it`);
  }

  console.log('\nPhantom ship');
  {
    const P = SPELLS.phantom, call = (up = {}, o = {}) => { const s = sea(CALM, { spells: ['phantom', null], know: RARE, ...o }); Object.assign(s.run.up, up); return s; };
    let s = call(); const a = put(s, 'tentacle', 20, 0, 1e5), b = put(s, 'tentacle', 30, 20, 1e5); s.go(P.life + .5, press(at(0), { cast: 0 })); check(b.hp < 1e5 - 60 && a.hp < 1e5, 'she fires at what the ship leaves alone'); check(s.of('phantomGone').length === 1 && s.run.phantom.left === 0, `and goes under after ${P.life} s, once`);
    s = call(); quietGun(s); const only = put(s, 'tentacle', 25, 0, 1e5); s.go(4, press(at(0), { cast: 0 })); check(only.hp < 1e5, 'a lone enemy is hers as well'); s = call(); s.go(3, t => at(t * V, 0, { cast: t ? -1 : 0 })); const d = Math.hypot(s.run.phantom.x - s.run.ship.x, s.run.phantom.z - s.run.ship.z); check(d > 7 && d < 16, `she keeps ${d.toFixed(0)} m beside the ship`);
    const blows = up => { const s = quietGun(call(up)); s.go(STEP, at(0, 0, { cast: 0 })); for (let i = 0; i < 2; i++) { put(s, 'longboat', 0, 0, 1e4); s.go(.1, at(0)); } return [s.run.hull, s.of('guard').length]; }; check(blows({}).join() === '80,0' && blows({ guard: 1 }).join() === '90,1', 'as a guard she takes one blow, and only one');
    s = quietGun(call({ ram: 1 })); s.run.phantom.cool = 99; const t = put(s, 'tentacle', 45, 0, 1e4); s.go(STEP, at(0, 0, { cast: 0 })); s.run.phantom.cool = 99; s.go(P.life + P.ram.time, at(0)); check(t.hp === 1e4 - P.ram.harm && s.of('ram').length === 1 && s.of('phantomGone').length === 1, `her last charge strikes for ${P.ram.harm}`);
  }

  console.log('\nLighthouse');
  {
    const [x, z] = place(1200, 60), isle = { ...CALM, islands: [{ id: 'light1', kind: 'light', along: 1200, across: 60, x, z, r: 10, ring: 40 }] }, visit = storm => { const s = sea(isle); s.run.storm = storm; s.go(RING.stay - .1, at(1200, 25)); const none = !s.of('light').length, was = s.run.storm; s.go(.2, at(1200, 25)); return [s.of('light')[0]?.amount, s.run.storm - was, none, s.of('light').length]; };
    const [much, moved, none, once] = visit(1000); check(none && once === 1 && much === STORM.back && near(moved, -STORM.back, 2), `${RING.stay} s in its ring drive the storm back ${STORM.back} m, once`); const [little, back] = visit(-100); check(little > 25 && little < 45 && back > -45, 'but never past where it began');
  }

  console.log('\nPut aside and taken up again');
  {
    let same = 0, open = 0, held = 0, n = 0; for (let seed = 1; seed <= 12; seed++) for (const cut of [2000, 9000, 20000]) {
      const o = { craft: seed % 2 ? 'cruiser' : 'yacht', planks: 2, bolts: 1, know: RARE, spells: ['whirl', 'phantom'] }, light = seed % 3 > 0, go = split => { let route = routeOf(seed, { light }), run = newRun(seed, route, o), rest = 0; const rnd = makeRnd(seed); Object.assign(run.up, { geyser: 1, ram: 1, guard: 1 });
        for (let i = 0; i < 26000; i++) { if (split && i >= cut && !rest && (seed % 2 || run.phase === 'choosing')) { rest = i; if (run.phase === 'choosing') open++; if (run.whirls.length || run.phantom.left > 0) held++; run = JSON.parse(JSON.stringify(run)); route = routeOf(seed, { light }); } run.hull = Math.max(run.hull, 60); runStep(run, at(Math.min(run.t * V, L + 90), 8 * Math.sin(i / 300), { dodge: i % 700 ? 0 : 1, cast: i % 120 ? -1 : i / 120 % 2, pick: i % 90 ? null : i / 90 % 3 }), STEP, rnd, route); } return JSON.stringify(run); }; n++; if (go(false) === go(true)) same++;
    }
    check(same === n, `${n} voyages written out and read back go on exactly as if they had not been, ${open} of them with cards open and ${held} with a skill at work`); check(open > 3 && held > 1, 'and the check caught both');
  }
  if (process.argv[2] === 'rules') { console.log(bad ? `\n${bad} checks failed` : '\nAll good'); process.exit(bad ? 1 : 0); }

  const voyage = await require('./player')(load), N0 = +process.argv[2] || 40, mid = a => a.sort((p, q) => p - q)[a.length >> 1], all = ['shards', 'yard', 'merchant', 'cursed'];
  if (process.argv[2] === 'harbour') {
    // the harbour: each thing against the same seeds without it. The numbers swing by several points with few voyages, so the limits are wide
    const N1 = +process.argv[3] || 100, rate = P => { const r = Array.from({ length: N1 }, (_, s) => voyage(s + 1, { hands: 1, islands: [...all, 'light'], ...P })), won = r.filter(a => a.run.phase === 'won'); return { won: won.length / N1 * 100, shards: won.length ? mid(won.map(a => a.run.shards)) : 0 }; };
    console.log(`\nThe harbour, every island, ${N1} voyages each`); const H = {}; for (const [name, P] of [['sailing ship', {}], ['cruiser', { craft: 'cruiser' }], ['all planks and bolts', { planks: 3, bolts: 2 }], ...[...SKILLS.slice(1), ...RARE].map(id => [`${id} held from the start`, { hold: id, know: RARE.includes(id) ? [id] : [] }]), ['both new skills known', { know: RARE }], ['slow ship, lighthouse passed by', { light: true, pace: 6.6, islands: all }], ['slow ship, lighthouse visited', { light: true, pace: 6.6 }]]) { const o = H[name] = rate(P); console.log(`  ${name}: won ${o.won.toFixed(0)}%, ${o.shards} shards brought home`); }
    const base = H['sailing ship'].won, held = SKILLS.slice(1).map(id => H[`${id} held from the start`].won), slack = 100 / Math.sqrt(N1);
    check(Math.abs(H.cruiser.won - base) <= 15 + slack, 'the cruiser is another ship, not a better one'); check(H['all planks and bolts'].won - base <= 15 + slack, 'everything permanent together adds little'); check(RARE.every(id => H[`${id} held from the start`].won >= Math.min(...held) - slack && H[`${id} held from the start`].won <= Math.max(...held) + slack), 'the new skills lie among the old ones'); check(H['slow ship, lighthouse visited'].won >= H['slow ship, lighthouse passed by'].won, 'a lighthouse helps a ship that has lost time');
    console.log(bad ? `\n${bad} checks failed` : '\nAll good'); process.exit(bad ? 1 : 0);
  }
  console.log(`\nAutomatic players, ${N0} voyages each at ${V} m/s`); const T = [];
  for (const [name, P] of [['straight ahead, no hands', {}], ['straight, dodge and skills', { hands: 1 }], ['shipyards', { hands: 1, islands: ['yard'] }], ['every island', { hands: 1, islands: all }], ['every island, quick hands', { hands: 1, islands: all, luck: .6 }]]) {
    const r = Array.from({ length: N0 }, (_, s) => voyage(s + 1, P)), won = r.filter(a => a.run.phase === 'won'), met = r.filter(a => a.run.met), lost = {}, cause = {}; for (const a of r) { for (const k in a.lost) lost[k] = (lost[k] || 0) + a.lost[k] / N0; if (a.run.cause) cause[a.run.cause] = (cause[a.run.cause] || 0) + 1; }
    const o = { won: won.length / N0 * 100, met: met.length / N0 * 100, time: mid(won.map(a => a.run.t)), level: mid(met.map(a => a.run.met.level)), gap: mid(met.map(a => a.run.met.gap)), most: Math.max(...r.map(a => a.most)), shards: mid(won.map(a => a.run.shards)) }; T.push(o);
    console.log(`  ${name}: reached the ghost ship ${o.met.toFixed(0)}%, won ${o.won.toFixed(0)}%` + (met.length ? `; ${(o.time / 60 || 0).toFixed(1)} minutes, the fight ${mid(won.map(a => a.fight))?.toFixed(0)} s; level ${o.level}, hull ${mid(met.map(a => a.run.met.hull)).toFixed(0)} and storm ${o.gap.toFixed(0)} m behind when it began; ${(r.reduce((k, a) => k + a.run.visited.length, 0) / N0).toFixed(1)} islands, ${o.shards} shards` : `, sunk after ${mid(r.map(a => a.run.t)).toFixed(0)} s`));
    console.log(`      hull lost on average: ${Object.entries(lost).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}; sunk by ${JSON.stringify(cause)}; at most ${o.most} foes and ${Math.max(...r.map(a => a.balls))} balls`);
  }
  const [bare, hands, , full, good] = T;
  check(bare.won < 10, 'a player who does nothing sinks'); check(full.won > hands.won, 'islands are worth the detour'); check(full.won >= 50 && good.won >= full.won - 5, 'a careful player wins more often than not'); check(full.time > 600 && full.time < 900, 'a voyage lasts 10 to 15 minutes'); check(full.level >= 8 && full.level <= 11, `level ${full.level} at the ghost ship`); check(full.gap > 40, 'every island can be visited, but only just'); check(T.every(r => r.most <= 40), 'the limit holds in every voyage');
  console.log(bad ? `\n${bad} checks failed` : '\nAll good'); process.exit(bad ? 1 : 0);
})();
