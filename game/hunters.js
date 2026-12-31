// Rammers, packs and sea serpents: the enemies of the later routes. Pure rules, no drawing. What they have in common with the first three is in enemies.js.
import { alongOf, acrossOf, place, toughAt } from './route.js';
import { foe, toKeel, removeFoe, onLand, round, course, leadAt, SHIP, SAFE_GAP, VIEW } from './enemies.js';

// speed and charge in Vref, turn in rad/s. from, to: the distance from which it charges; time: how long a charge lasts, about 40 m; half: from its middle to its beak
export const RAMMER = { hp: 50, harm: 20, brush: 8, speed: .9, turn: .7, aim: 1.2, charge: 1.8, time: 3.2, spent: 1.6, from: 24, to: 56, half: 6, wide: 1.6, r: 3.6 };
// ring: how far off they circle; every: seconds between the bites of one pack; warn: how long one shows that it is coming; stay: when they lose interest
export const PACK = { n: 5, hp: 12, harm: 5, speed: 1.2, ring: 17, turn: .5, every: 1.5, warn: .7, rush: 2.3, time: 1.7, away: 2.2, stay: 28, r: 1.7 };
export const SERPENT = { hp: 120, harm: 18, speed: 1.1, under: 1.2, rise: 1, up: 5, sink: .8, r: 8, dives: 5 };
const len = (a, b) => Math.sqrt(a * a + b * b), turned = a => Math.atan2(Math.sin(a), Math.cos(a)), BACK = 70, LOST = 190;
const turn = (f, want, most) => { f.h += Math.max(-most, Math.min(most, turned(want - f.h))); };
const go = (f, V, dt) => { f.x += Math.cos(f.h) * f.v * V * dt; f.z += Math.sin(f.h) * f.v * V * dt; };
const lose = (run, i) => { const f = run.foes[i]; if (run.along - alongOf(f.x, f.z) > BACK || len(f.x - run.ship.x, f.z - run.ship.z) > LOST) { removeFoe(run, i); return true; } return false; };
const free = (route, x, z, gap) => { for (let k = 0; k < 7; k++) { const X = x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 14; if (!onLand(route, X, z, gap)) return X; } return null; };

export const newRammer = (run, x, z, tough) => { const f = foe(run, 'rammer', x, z, Math.atan2(run.ship.z - z, run.ship.x - x), RAMMER.hp * tough, 'sail', { v: RAMMER.speed, r: RAMMER.r, dir: 0 }); run.foes.push(f); return f; };
export function newPack(run, x, z, tough) {
  const pack = run.next.id++, n = Math.min(PACK.n, run.limit - run.foes.length), a0 = Math.atan2(z - run.ship.z, x - run.ship.x);
  for (let i = 0; i < n; i++) run.foes.push(foe(run, 'pack', x + 5 * Math.cos(i * 2.4), z + 5 * Math.sin(i * 2.4), a0 + Math.PI, PACK.hp * tough, 'shadow', { v: PACK.speed, r: PACK.r, pack, at: a0 + (i - 2) * .35, way: pack % 2 ? 1 : -1, wait: 1.4 + i * PACK.every, age: 0 }));
}
export const newSerpent = (run, x, z, tough) => run.foes.push(foe(run, 'serpent', x, z, Math.PI / 2, SERPENT.hp * tough, 'shadow', { v: SERPENT.speed, r: SERPENT.r, dives: 0 }));

// they come where the route says, from ahead, out of sight
export function huntersStep(run, rnd, route) {
  const n = run.next, tough = toughAt(route, run.along), at = (side, up) => { const [x, z] = place(run.along + up, acrossOf(run.ship.x, run.ship.z) + side), X = free(route, x, z, 9); return X === null ? null : [X, z]; };
  const due = (k, list) => { if (!list || !(n[k] < list.length) || run.along < list[n[k]]) return false; n[k]++; return run.foes.length < run.limit; };
  if (due('rammer', route.rammers)) { const p = at((rnd() < .5 ? -1 : 1) * (6 + rnd() * 26), VIEW.ahead + 12); if (p) newRammer(run, ...p, tough); }
  if (due('pack', route.packs)) { const p = at((rnd() < .5 ? -1 : 1) * 24, 88); if (p) newPack(run, ...p, tough); }
  if (due('serpent', route.serpents)) { const p = at((rnd() - .5) * 30, 96); if (p) newSerpent(run, ...p, tough); }
}

export function rammer(run, i, dt, route, hurt) {
  const f = run.foes[i], s = run.ship, R = RAMMER, V = route.vref, dx = s.x - f.x, dz = s.z - f.z, d = len(dx, dz) || 1, blind = run.fog.left > 0 || f.still > 0 || f.caught > 0;
  if (f.state === 'sail') {
    f.v = f.still > 0 ? 0 : R.speed; const c = course(route, f, blind ? Math.cos(f.h) : dx / d, blind ? Math.sin(f.h) : dz / d); turn(f, Math.atan2(c[1], c[0]), R.turn * dt);
    if (!blind && f.t > .8 && d > R.from && d < R.to) { f.state = 'aim'; f.t = 0; f.dir = leadAt(run, f, .7, R.charge * V); run.events.push({ type: 'aim', id: f.id }); }
  } else if (f.state === 'aim') { f.v = .1; turn(f, f.dir, 2.8 * dt); if (blind) { f.state = 'sail'; f.t = 0; } else if (f.t >= R.aim) { f.state = 'charge'; f.t = 0; f.h = f.dir; run.events.push({ type: 'charge', id: f.id }); } }
  else if (f.state === 'charge') { f.v = f.still > 0 ? 0 : R.charge; if (f.t > R.time) { f.state = 'spent'; f.t = 0; } }
  else { f.v += (.12 - f.v) * Math.min(1, dt * 3); if (f.t > R.spent) { f.state = 'sail'; f.t = 0; } }
  go(f, V, dt); if (onLand(route, f.x, f.z, 1)) { if (f.state === 'charge') { f.state = 'spent'; f.t = 0; } f.x -= Math.cos(f.h) * f.v * V * dt * 2; f.z -= Math.sin(f.h) * f.v * V * dt * 2; f.h += Math.PI * dt; }
  let near = 1e9; for (const a of [-R.half * .8, -R.half * .2, R.half * .4, R.half]) near = Math.min(near, toKeel(s, f.x + Math.cos(f.h) * a, f.z + Math.sin(f.h) * a));
  if (near < R.wide + SHIP.beam) { if (f.arm <= 0 && hurt(run, 'rammers', f.state === 'charge' ? R.harm : R.brush, f)) { f.arm = 1.4; if (f.state === 'charge') { f.state = 'spent'; f.t = 0; } } else if (f.arm > 0) f.arm = Math.max(f.arm, .5); } else if (f.arm > 0) f.arm -= dt;
  lose(run, i);
}

// they swim with the ship and round her; one at a time goes in
export function pack(run, i, dt, route, hurt) {
  const f = run.foes[i], s = run.ship, P = PACK, V = route.vref, dx = s.x - f.x, dz = s.z - f.z, d = len(dx, dz) || 1, blind = run.fog.left > 0; f.age += dt;
  let vx, vz;
  if (f.state === 'bite') {
    if (f.t < P.warn) { vx = s.vx; vz = s.vz; f.dir = leadAt(run, f, .85, P.rush * V); }
    else { vx = Math.cos(f.dir) * P.rush * V; vz = Math.sin(f.dir) * P.rush * V; if (d < 9 && toKeel(s, f.x, f.z) < P.r + SHIP.beam && !f.bit) { f.bit = 1; hurt(run, 'pack', P.harm, f); } if (f.t > P.warn + P.time) { f.state = 'away'; f.t = 0; } }
    f.h = f.dir;
  } else {
    f.at += f.way * P.turn * dt; const far = f.state === 'away' || blind ? P.ring + 11 : P.ring, tx = s.x + Math.cos(f.at) * far - f.x, tz = s.z + Math.sin(f.at) * far - f.z, l = len(tx, tz) || 1, v = Math.min(P.speed * V, l * 1.6), old = f.age > P.stay;
    vx = (old ? 0 : s.vx) + tx / l * v; vz = (old ? 0 : s.vz) + tz / l * v; if (old) { vx = -tx / l * V; vz = -tz / l * V; f.state = 'shadow'; if (f.age > P.stay + 4) return removeFoe(run, i); }
    if (f.still > 0) vx = vz = 0;
    if (vx || vz) f.h += turned(Math.atan2(vz, vx) - f.h) * Math.min(1, dt * 5);
    if (f.state === 'shadow' && !old) { if (f.t > 1 && l < 7) { f.state = 'circle'; f.t = 0; run.next.fins ??= 0; if (run.next.fins !== f.pack) { run.next.fins = f.pack; run.events.push({ type: 'fins', id: f.id, x: f.x, z: f.z }); } } }
    else if (f.state === 'away') { if (f.t > P.away) { f.state = 'circle'; f.t = 0; } }
    else if (f.state === 'circle' && (f.wait -= dt) <= 0 && run.t - (run.next.bite ?? -9) > 1.1 && !blind && !(f.still > 0) && l < 9) { f.state = 'bite'; f.t = 0; f.bit = 0; run.next.bite = run.t; f.wait = P.every * (P.n - 2); run.events.push({ type: 'bite', id: f.id, x: f.x, z: f.z }); }
  }
  f.x += (vx + f.kx) * dt; f.z += (vz + f.kz) * dt; f.v = len(vx, vz) / V; if (f.kx || f.kz) { const k = Math.exp(-1.5 * dt); f.kx *= k; f.kz *= k; if (Math.abs(f.kx) + Math.abs(f.kz) < .05) f.kx = f.kz = 0; }
  if (onLand(route, f.x, f.z, 0)) { f.state = 'shadow'; f.t = 0; }                       // it goes under and round
  if (d > LOST) removeFoe(run, i);
}

// under the water it cannot be touched. It chooses a place on the ship's way, shows it for a second, and stands there
export function serpent(run, i, dt, route, hurt, rnd) {
  const f = run.foes[i], s = run.ship, S = SERPENT, V = route.vref, sp = len(s.vx, s.vz) || V;
  if (f.state === 'shadow') {
    const ux = s.vx / sp, uz = s.vz / sp, tx = s.x + ux * 42 - f.x, tz = s.z + uz * 42 - f.z, l = len(tx, tz) || 1, v = Math.min(l * 1.2, S.speed * V);
    const vx = s.vx * .9 + tx / l * v, vz = s.vz * .9 + tz / l * v; f.v = len(vx, vz) / V; f.x += vx * dt; f.z += vz * dt; if (f.v > .1) f.h += turned(Math.atan2(vz, vx) - f.h) * Math.min(1, dt * 3);
    if (f.t > S.under && l < 24 && run.fog.left <= 0) {
      if (f.dives >= S.dives) return removeFoe(run, i);
      const side = (rnd() - .5) * 20; let x = f.x - uz * side, z = f.z + ux * side; if (onLand(route, x, z, S.r + 3)) { x = f.x + uz * side; z = f.z - ux * side; }
      if (!onLand(route, x, z, S.r + 3) && len(x - s.x, z - s.z) > SAFE_GAP + S.r) { f.x = x; f.z = z; f.v = 0; f.state = 'rise'; f.t = 0; f.dives++; f.h = Math.atan2(s.z - z, s.x - x) + (rnd() < .5 ? .6 : -.6); run.events.push({ type: 'shadow', id: f.id }); }
    }
    if (f.t > 12) f.t = f.dives = S.dives;                                                 // no place for it here: it gives up at the next chance
  } else if (f.state === 'rise') { if (f.t >= S.rise) { f.state = 'up'; f.t = 0; run.events.push({ type: 'rise', id: f.id, kind: 'serpent' }); } }
  else if (f.state === 'up') {
    if (toKeel(s, f.x, f.z) < S.r) { if (f.arm <= 0 && hurt(run, 'serpents', S.harm, f)) f.arm = 1.2; else if (f.arm > 0) f.arm = Math.max(f.arm, .6); } else if (f.arm > 0) f.arm -= dt;
    if (f.t > S.up || run.along - alongOf(f.x, f.z) > 34) { f.state = 'sink'; f.t = 0; run.events.push({ type: 'dive', id: f.id, kind: 'serpent' }); }
  } else if (f.t > S.sink) { f.state = 'shadow'; f.t = 0; f.arm = 0; }
  lose(run, i);
}
