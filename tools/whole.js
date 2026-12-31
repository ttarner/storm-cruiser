// The four routes, the later enemies and the three later bosses, no browser.
//   node tools/whole.js                 every promise in docs/design/whole-sea.md, some seconds
//   node tools/whole.js ROUTE [voyages] [ship]    automatic players on one route: shoals, tides, deep or eye. A minute with 60
const path = require('path'), crypto = require('crypto'), load = f => import(path.join(__dirname, '..', 'game', f)); let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + what); };
const mid = a => a.sort((p, q) => p - q)[a.length >> 1], N = Math.PI / 2;
(async () => {
  const { ROUTE, ROUTES, place, alongOf, acrossOf, landOf, deepOf, mend } = await load('route.js'), { newRun, makeRnd, runStep, routeOf, STEP } = await load('run.js'), { RAMMER, PACK, SERPENT, newRammer, newPack, newSerpent } = await load('hunters.js'), { WITCH, LEVIATHAN, FACE } = await load('bosses.js'), { bossStart } = await load('boss.js'), { canHit, SAFE_GAP, BALL } = await load('enemies.js'), { inMark, bandAt } = await load('sea.js'), V = ROUTE.vref, ids = Object.keys(ROUTES);
  const voyage = await require('./player')(load), all = ['shards', 'yard', 'merchant', 'cursed'], sail = (id, n, P = {}) => Array.from({ length: n }, (_, s) => voyage(s + 1, { hands: 1, islands: all, route: id, ...P }));

  if (ids.includes(process.argv[2])) {
    const id = process.argv[2], n = +process.argv[3] || 60, craft = process.argv[4] || 'yacht'; const rate = {};
    for (const [name, P] of [['a usual hand', {}], ['a quick hand', { luck: .6 }]]) {
      const r = sail(id, n, { craft, ...P }), won = r.filter(a => a.run.phase === 'won'), met = r.filter(a => a.run.met), lost = {}, cause = {}; for (const a of r) { for (const k in a.lost) lost[k] = (lost[k] || 0) + a.lost[k] / n; if (a.run.cause) cause[a.run.cause] = (cause[a.run.cause] || 0) + 1; }
      rate[name] = won.length / n; console.log(`${id}, ${craft}, ${name}: at the end ${(met.length / n * 100).toFixed(0)}%, won ${(won.length / n * 100).toFixed(0)}%; level ${mid(met.map(a => a.run.met.level))}, ${(mid(won.map(a => a.run.t)) / 60).toFixed(1)} minutes, the fight ${mid(won.map(a => a.fight))?.toFixed(0)} s, ${mid(won.map(a => a.run.shards))} shards\n   hull lost: ${Object.entries(lost).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}; sunk by ${JSON.stringify(cause)}`);
      check(r.every(a => a.most <= 40), 'never more than 40 enemies'); if (craft === 'yacht') { check(won.length > 0 && won.length < n, 'it can be won and lost'); const t = mid(won.map(a => a.run.t)); check(t > 600 && t < 900, 'a voyage lasts 10 to 15 minutes'); }
    }
    check(rate['a quick hand'] >= rate['a usual hand'], 'skill pays'); process.exit(bad ? 1 : 0);
  }

  console.log('Routes');
  { const h = crypto.createHash('sha1'); for (let s = 0; s < 200; s++) { const { start, length, islands, obstacles, tentacles, loot, galleons, parts } = routeOf(s); h.update(JSON.stringify({ start, length, islands, obstacles, tentacles, loot, galleons, parts })); } check(h.digest('hex') === '161fc4740b915f8e3450040b9d460d81635ca83a', 'Lantern Shoals is what it was before there were four, seed for seed'); }
  for (const id of ids) {
    const rs = Array.from({ length: 200 }, (_, s) => routeOf(s, { id })), R = ROUTES[id], n = k => R[k]?.length || 0;
    check(rs.every(r => r.id === id && r.rammers.length === n('rammers') && r.packs.length === n('packs') && r.serpents.length === n('serpents') && r.currents.length === (R.currents || 0) && [r.rammers, r.packs, r.serpents].every(l => l.every((a, i) => a > 200 && a < ROUTE.length - 150 && (!i || a > l[i - 1])))), `${id}: ${n('rammers')} rammers, ${n('packs')} packs, ${n('serpents')} serpents, ${R.currents || 0} currents, in order and none near either end`);
    if (R.currents) check(rs.every(r => r.currents.every((c, i) => Math.abs(c.push) >= 1.5 && Math.abs(c.push) < V * .45 && c.to < ROUTE.length && (!i || c.from > r.currents[i - 1].to + 60))), 'its currents are weaker than the ship, apart from each other, and over before the end');
    check(rs.every(r => landOf(r).length <= 64), 'and its land fits the map');
  }
  check(ids.every(id => ROUTES[id].after.every(q => ids.indexOf(q) < ids.indexOf(id))) && ids.filter(id => ROUTES[id].after.join() === 'shoals').length === 2, 'the first win opens two routes, and every route can be opened');

  // a ship in open water: way(t) gives [along, across, heading]
  const NONE = { ...ROUTE, id: 'eye', islands: [], obstacles: [], tentacles: [], loot: [], galleons: [], rammers: [], packs: [], serpents: [], currents: [], parts: [{ to: 1, every: 0, size: [0, 0] }] };
  const sea = (route = NONE, seed = 3) => { const run = newRun(seed, route), rnd = makeRnd(seed), log = []; run.hull = run.hullMax = 1e6; run.storm = -1e9; const s = { run, route, log, of: k => log.filter(e => e.type === k), go(sec, way, each) { for (let i = 0, n = Math.round(sec / STEP); i < n; i++) { const t = run.t + STEP, [l, a] = way(t), [l2, a2] = way(t + .01), [x, z] = place(l, a), [X, Z] = place(l2, a2), vx = (X - x) / .01, vz = (Z - z) / .01; run.shot.cool = 9; if (run.phase === 'choosing') run.phase = 'sailing'; run.due = 0; runStep(run, { x, z, h: vx || vz ? Math.atan2(vz, vx) : -N, vx, vz, u: Math.hypot(vx, vz), aground: false, dodge: 0, cast: -1, pick: null }, STEP, rnd, route); for (const e of run.events) log.push({ ...e, at: run.t }); each?.(t); } return s; } }; return s; };
  const ahead = t => [t * V, 0], still = l => () => [l, 0], hurts = s => s.of('hurt');

  console.log('\nRammer');
  { let hits = 0, missed = 0, turnaway = 0, warn = 9; for (let k = 0; k < 20; k++) for (const dodge of [0, 1]) { const s = sea(NONE, k); newRammer(s.run, ...place(120, k % 2 ? 22 : -22), 1); let a = 0, from = 0; s.go(12, t => [t * V, a], () => { const f = s.run.foes[0]; if (dodge && f?.state === 'charge') { from ||= s.run.t; a = Math.min(17, (s.run.t - from) * 40) * (k % 2 ? -1 : 1); } });
      const aim = s.of('aim')[0], ch = s.of('charge')[0]; if (aim && ch) warn = Math.min(warn, ch.at - aim.at); const big = hurts(s).filter(e => e.amount >= RAMMER.harm).length; if (dodge) turnaway += !big; else { hits += big > 0; missed += !big; } }
    check(warn >= RAMMER.aim - .02, `it takes aim for ${warn.toFixed(2)} s before each charge`); check(hits >= 10, `a ship that sails straight on is struck, ${hits} times in 20`); check(turnaway >= 17, `one that is thrown aside is not, ${turnaway} times in 20`); }
  console.log('\nPack');
  { const s = sea(); newPack(s.run, ...place(88, 24), 1); let near = 99, all5 = 0; const sat = {}; s.go(36, ahead, () => { for (const f of s.run.foes) { if (f.state === 'bite') { sat[f.id] ??= s.run.t; } if (canHit(f) && f.state === 'circle') { const d = Math.hypot(f.x - s.run.ship.x, f.z - s.run.ship.z); near = Math.min(near, d); all5 = Math.max(all5, s.run.foes.filter(canHit).length); } } });
    const b = s.of('bite'), h = hurts(s); check(all5 === PACK.n && s.of('fins').length === 1, 'five come up round the ship, told of once'); check(b.length > 5 && b.every((e, i) => !i || e.at - b[i - 1].at > 1), `they bite one after another, ${b.length} times`); check(h.every(e => b.some(q => e.at - q.at >= PACK.warn - .02 && e.at - q.at < 4)), `each bite is seen coming for ${PACK.warn} s`); check(h.length >= 3 && h.every(e => e.amount === PACK.harm), `${h.length} bites reach a ship that does nothing`); check(!s.run.foes.length, 'and they lose interest in the end'); }
  console.log('\nSea serpent');
  { let warn = 9, near = 99, ups = 0, hit = 0; for (let k = 0; k < 12; k++) { const s = sea(NONE, k + 1); newSerpent(s.run, ...place(96, 4), 1); let sh = 0; s.go(45, ahead); for (const e of s.log) { if (e.type === 'shadow') sh = e.at; if (e.type === 'rise') { warn = Math.min(warn, e.at - sh); ups++; } } hit += hurts(s).length; const q = sea(NONE, k + 1); newSerpent(q.run, ...place(96, 4), 1); q.go(45, ahead, () => { const f = q.run.foes[0]; if (f?.state === 'rise') near = Math.min(near, Math.hypot(f.x - q.run.ship.x, f.z - q.run.ship.z)); }); }
    check(ups >= 24, `it comes up ahead again and again, ${(ups / 12).toFixed(1)} times`); check(warn >= .9, `each time ${warn.toFixed(2)} s after its place is shown`); check(hit > 0 && hit < ups, 'it can strike and it can miss'); }

  console.log('\nCurrents');
  { const r = routeOf(4, { id: 'tides' }), c = r.currents[0], s = sea({ ...NONE, currents: r.currents }); s.go(1, still(c.from - 30)); check(!s.run.current.x, 'none outside the bands'); s.go(6, still((c.from + c.to) / 2)); check(Math.abs(s.run.current.x - c.push) < .05 && !s.run.current.z, 'inside it carries the ship across the way'); s.go(8, still(c.to + 30)); check(!s.run.current.x && s.of('current').length === 2, 'and lets her go behind it'); void bandAt; }

  for (const [kind, B] of [['witch', WITCH], ['leviathan', LEVIATHAN], ['face', FACE]]) {
    const id = ids.find(i => ROUTES[i].boss === kind); console.log(`\n${kind}`); let early = 9, unmarked = 0, most = 0, hits = 0, stages = 0, kinds = new Set(), quick = 9, balls = 0, out = 0;
    for (let k = 0; k < 6; k++) {
      const route = { ...routeOf(k, { id }), parts: NONE.parts }, s = sea({ ...route, islands: [], obstacles: [] }, k), c = ROUTE.arena, seen = new Map(), way = t => [c.along - 48 * Math.cos(t / 7), 48 * Math.sin(t / 7) * (k % 2 ? 1 : -1)];
      s.go(90, way, t => { const f = s.run.foes.find(f => f.kind === kind); if (f) f.hp = Math.max(1, s.run.boss.most * (1 - t / 95)); for (const m of s.run.marks) { seen.set(m.id, m); quick = Math.min(quick, m.harm ? m.aim : 9); kinds.add(m.kind); } most = Math.max(most, s.run.foes.length); balls = Math.max(balls, s.run.balls.length); if (kind === 'leviathan' && f && canHit(f)) out = Math.max(out, Math.hypot(alongOf(f.x, f.z) - c.along, acrossOf(f.x, f.z))); });
      stages += s.of('stage').length; hits += hurts(s).filter(e => e.by === kind).length; void early; void unmarked;
    }
    check(quick >= 1.1, `every blow is shown at least ${quick.toFixed(2)} s before it lands: ${[...kinds].join(', ')}`); check(stages === 12, 'it changes at two thirds and at one third of its hull'); check(hits > 6, `it strikes a ship that only circles, ${(hits / 6).toFixed(0)} times in a minute and a half`); check(most <= 40 && balls <= 40, `at most ${most} enemies and ${balls} balls`); if (kind === 'leviathan') check(out <= ROUTE.arena.r - 10, `it stays inside the arena, ${out.toFixed(0)} m from its middle`);
    const s = sea({ ...routeOf(1, { id }), islands: [], obstacles: [], parts: NONE.parts }, 1); s.go(6, still(ROUTE.arena.along - 40)); const f = s.run.foes.find(f => f.kind === kind); f.state = kind === 'face' ? 'stare' : kind === 'witch' ? 'rule' : 'up'; f.age = 0; f.hp = 1; s.run.shots.push({ x: f.x, z: f.z, vx: 0, vz: 0, left: 1 }); s.go(.1, still(ROUTE.arena.along - 40)); check(s.run.phase === 'won' && s.of('won').length === 1, 'sinking it wins, once');
  }

  console.log('\nWhole voyages');
  for (const id of ids) {
    let close = 0, over = 0, born = 0; const had = new Set();
    for (let seed = 1; seed <= 8; seed++) { const route = routeOf(seed, { id }), run = newRun(seed, route), rnd = makeRnd(seed); run.hull = run.hullMax = 1e7; had.clear(); let l = 0; const max = ROUTE.length / V - 2; for (let i = 0; i < max / STEP; i++) { l += V * STEP; const a = 12 * Math.sin(run.t / 6), [x, z] = place(l, a); if (run.phase === 'choosing') { runStep(run, { pick: 0 }, STEP, rnd, route); l -= V * STEP; continue; } runStep(run, { x, z, h: -N, vx: 0, vz: -V, u: V, aground: false, dodge: 0, cast: -1, pick: null }, STEP, rnd, route); over = Math.max(over, run.foes.length); for (const f of run.foes) if (!had.has(f.id)) { had.add(f.id); born++; if (Math.hypot(f.x - x, f.z - z) < SAFE_GAP) close++; } } }
    check(!close && over <= 40, `${id}: ${born} enemies in 8 voyages, none begins closer than ${SAFE_GAP} m, at most ${over} at once`);
  }
  { let same = 0; for (let seed = 1; seed <= 4; seed++) { const id = ids[seed - 1], go = cut => { let route = routeOf(seed, { id }), run = newRun(seed, route); let rnd = makeRnd(seed); run.hull = run.hullMax = 1e7; for (let i = 0; i < 30000; i++) { if (i === cut) run = JSON.parse(JSON.stringify(run)); if (run.phase === 'choosing') { runStep(run, { pick: 0 }, STEP, rnd, route); continue; } const l = Math.min(run.t * V, ROUTE.arena.along - 45), [x, z] = place(l, l > ROUTE.length ? 30 : 0); runStep(run, { x, z, h: -N, vx: 0, vz: l < ROUTE.arena.along - 45 ? -V : 0, u: V, aground: false, dodge: 0, cast: i % 300 ? -1 : i % 2, pick: null }, STEP, rnd, route); } return JSON.stringify(run); }; if (go(-1) === go(5000 + seed * 5000)) same++; } check(same === 4, 'a voyage on every route goes on the same after being written out and read back'); }
  { const o = { v: 3, seed: 1, next: { id: 5 }, boss: { hp: 9 } }; mend(o); check(o.v === 4 && o.route === 'shoals' && o.marks.length === 0 && o.next.pack === 0 && o.next.id === 5 && o.boss.kind === 'ghost', 'one put aside by the older game is brought up to date'); }
  void deepOf; void BALL; void bossStart; void inMark; console.log(bad ? `\n${bad} checks failed` : '\nAll good'); process.exit(bad ? 1 : 0);
})();
