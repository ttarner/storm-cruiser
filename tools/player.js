// A simple automatic player for whole voyages in Node: a ship that keeps one steady pace and cannot turn tighter than 12 m, or 18 m with the cruiser. Used by tools/run.js.
// A guide to the numbers, not a proof that it is fun. P: { islands: which kinds it turns aside for, hands: dodges and casts, luck: share of chances it takes, pace;
//   craft, planks, bolts, know: what the harbour gave; light: a lighthouse on the route; hold: a skill to have from the start and never give up; rush: the cruiser bursts ahead whenever she can }
const len = (a, b) => Math.sqrt(a * a + b * b), turn = d => Math.atan2(Math.sin(d), Math.cos(d));
const LIKES = ['lightning', 'whirl', 'phantom', 'shield', 'wind', 'twin', 'geyser', 'burst', 'quick', 'heavy', 'fork', 'planks', 'astern', 'thick', 'nimble', 'guard', 'ram', 'undertow', 'wakeful', 'stun', 'gale', 'steady', 'fog', 'still', 'choke', 'dense', 'wave'];

module.exports = async load => {
  const { alongOf, acrossOf, place, deepOf, ROUTE } = await load('route.js'), { newRun, makeRnd, runStep, routeOf, STEP } = await load('run.js'), { toKeel, TENTACLE } = await load('enemies.js'), { isSkill } = await load('growth.js');
  const V = ROUTE.vref;
  return function voyage(seed, P) {
    const pace = P.pace || V, route = routeOf(seed, { light: P.light }), run = newRun(seed, route, { craft: P.craft, planks: P.planks, bolts: P.bolts, know: P.know, ...(P.hold ? { spells: ['wave', P.hold] } : {}) }), motor = P.craft === 'cruiser', tight = motor ? 18 : 12, rnd = makeRnd(seed), luck = makeRnd(seed + 9999), lost = {}, act = { dodge: 0, cast: -1, pick: null }, chance = P.luck ?? .33;
    let [x, z] = place(0, (luck() - .5) * 4), h = -Math.PI / 2, gust = 0, side = 1, think = 0, tick = 0, want = h, most = 0, balls = 0, fight = 0, answers = 0; const todo = route.islands.filter(i => P.islands?.includes(i.kind));
    // a burst ahead must not end on something: tentacles and galleons are in the way, boats and balls are what it gets past
    const inWay = far => { const c = Math.cos(h), n = Math.sin(h); for (const f of run.foes) { if (f.kind === 'longboat' || f.state === 'shadow') continue; const dx = f.x - x, dz = f.z - z, a = dx * c + dz * n; if (a > 0 && a < far + 8 && Math.abs(dz * c - dx * n) < 9) return true; } return [...route.islands, ...route.obstacles].some(o => { const dx = o.x - x, dz = o.z - z, a = dx * c + dz * n; return a > 0 && a < far + o.r + 6 && Math.abs(dz * c - dx * n) < o.r + 6; }); };
    while ((run.phase === 'sailing' || run.phase === 'choosing') && run.t < 1500) {
      let dodge = 0, cast = -1; const l = alongOf(x, z), a = acrossOf(x, z);
      if (tick++ % 6 === 0) {                                                              // steers ten times a second
        const b = run.boss && run.foes.find(f => f.kind === 'ghost');
        if (b) { const d = len(b.x - x, b.z - z), [cx, cz] = place(route.arena.along, route.arena.across); want = Math.atan2(b.z - z, b.x - x) + 1.57 - Math.max(-1, Math.min(1, (d - 46) / 25)); if (len(x - cx, z - cz) > 72) want = Math.atan2(cz - z, cx - x); }
        else {
          while (todo.length && (run.visited.includes(todo[0].id) || l > todo[0].along + 8)) todo.shift(); const i = todo[0]; let gl = l + 30, ga = 0;
          if (i) { const aim = i.across - Math.sign(i.across) * (i.ring - 6), off = Math.abs(aim - a); if (len(i.along - l, aim - a) < 16) { gl = l + 25; ga = aim; } else if (i.along - l < off + 40) { gl = i.along; ga = aim; } }
          if (!i || ga === 0) { gl = l + Math.max(30, Math.abs(a)); ga = 0; const c = P.hands && run.loot.find(o => alongOf(o.x, o.z) - l > 12 && alongOf(o.x, o.z) - l < 90 && Math.abs(acrossOf(o.x, o.z) - a) < 34); if (c) { gl = alongOf(c.x, c.z); ga = acrossOf(c.x, c.z); } }
          want = Math.atan2(-(gl - l), ga - a);
        }
        const round = (kx, kz, room, reach) => { const dx = kx - x, dz = kz - z, D = len(dx, dz), e = turn(want - Math.atan2(dz, dx)), clear = Math.asin(Math.min(1, room / Math.max(D, room))); if (D < reach && Math.abs(e) < clear) want += (e < 0 ? -1 : 1) * (clear - Math.abs(e)); };
        if (P.hands) for (const f of run.foes) { if (f.kind === 'tentacle') round(f.x, f.z, 11, 60); else if (f.kind === 'galleon') round(f.x, f.z, 13, 40); }
        for (const o of route.obstacles) round(o.x, o.z, deepOf(o.r), deepOf(o.r) + 40);
      }
      if (P.hands && think-- <= 0) {                                                       // looks up five times a second, and lets many chances go by, as a hand would
        think = 12; let d = 99, by = null, ahead = 0, about = 0; const c = Math.cos(h), n = Math.sin(h);
        for (const f of run.foes) { if (f.state === 'shadow') continue; const D = toKeel(run.ship, f.x, f.z), dx = f.x - x, dz = f.z - z, fwd = dx * c + dz * n, wide = Math.abs(dz * c - dx * n), w = f.kind === 'longboat' || f.kind === 'tentacle' ? 1 : 2; if (D < d && f.kind !== 'galleon') { d = D; by = f; } if (fwd > 0 && fwd < 70 && wide < 11) ahead += w; if (D < 60) about += w; }
        let ball = null; for (const b of run.balls) { const dx = x - b.x, dz = z - b.z, vx = b.vx - run.ship.vx, vz = b.vz - run.ship.vz, q = vx * vx + vz * vz || 1, t = (dx * vx + dz * vz) / q; if (t > 0 && t < .7 && len(dx - vx * t, dz - vz * t) < 4.5) ball = b; }
        run.spells.forEach((s, i) => { if (s && s.cool <= 0 && luck() < chance && (s.id === 'wave' ? ahead >= 2 : s.id === 'shield' ? d < 17 || ball : s.id === 'fog' ? about >= 3 : s.id === 'whirl' ? ahead >= 2 : about >= 2)) cast = i; });
        if ((d < 15 || ball) && run.dodge.cool <= 0 && run.shield.left <= 0 && luck() < chance) { const q = ball || by; dodge = -n * (q.x - x) + c * (q.z - z) > 0 ? -1 : 1; if (motor && inWay(17)) dodge = 0; }
        if (P.rush && motor && run.dodge.cool <= 0 && !run.boss && !inWay(24)) dodge = 1;
      }
      let pick = null;
      if (run.phase === 'choosing') { const o = run.offer; answers++; pick = o.kind === 'replace' ? 'keep' : o.kind === 'curse' ? 'keep' : o.kind === 'trade' ? (run.hull < 55 && run.shards >= 8 ? 0 : run.shards >= 12 ? 1 : 'keep') : o.cards.map((c, i) => [run.spells.every(s => s) && isSkill(c) ? 90 : LIKES.indexOf(c), i]).sort((p, q) => p[0] - q[0])[0][1]; if (o.kind === 'replace') { pick = run.spells.findIndex(s => s.id === 'fog' && s.id !== P.hold); if (pick < 0) pick = 0; } }
      const go = run.phase === 'sailing' ? STEP : 0, v = pace * (run.wind.left > 0 ? 1.3 : 1); h += Math.max(-1, Math.min(1, turn(want - h) / .2)) * v / tight * go; const c = Math.cos(h), n = Math.sin(h); let vx = v * c, vz = v * n;
      if (gust > 0) { gust -= go; if (motor) { vx += c * 17 / .35; vz += n * 17 / .35; } else { vx -= n * side * 17 / .35; vz += c * side * 17 / .35; } }
      x += vx * go; z += vz * go; let aground = false;
      for (const o of [...route.islands, ...route.obstacles]) { if (o.kind === 'merchant') continue; const d = len(x - o.x, z - o.z), r = o.r + 4; if (d < r) { aground = true; x = o.x + (x - o.x) / d * r; z = o.z + (z - o.z) / d * r; } }
      Object.assign(act, { x, z, h, vx, vz, u: v, aground, dodge, cast, pick }); runStep(run, act, STEP, rnd, route); most = Math.max(most, run.foes.length); balls = Math.max(balls, run.balls.length); if (run.boss) fight += go;
      for (const e of run.events) { if (e.type === 'dodge') { gust = .35; side = e.side; } if (e.type === 'hurt') lost[e.by] = (lost[e.by] || 0) + e.amount; if (e.type === 'boss') run.met = { t: run.t, hull: run.hull, level: run.level, gap: route.length - run.storm }; }
    }
    return { run, most, balls, lost, fight, answers };
  };
};
