// Damned longboats, tentacles and ghost galleons, and what every enemy shares (the later three are in hunters.js): where they appear, how they move, what they cost. Pure rules, no drawing.
// Screen north is the way to the goal, whichever way the ship points, so "ahead" here is always along the lane.
import { alongOf, acrossOf, place, partAt, toughAt } from './route.js';
import { gain, XP } from './growth.js';
import { bossMove } from './boss.js';
import { witch, leviathan, face } from './bosses.js';
import { rammer, pack, serpent, huntersStep } from './hunters.js';

export const LONGBOAT = { hp: 15, harm: 10, speed: .9, turn: .5, r: 2.2, apart: 6.5 };     // speed in Vref, turn in rad/s: a circle of 13 m, so a late step aside beats it
export const TENTACLE = { hp: 40, harm: 12, r: 6, far: 105, near: 80, rise: 28, shadow: 1.2, rearm: 1 };
export const GALLEON = { hp: 100, harm: 4, balls: 5, speed: .6, turn: .28, r: 4.5, half: 8, keep: 38, reach: 62, aim: 1.1, every: 6.2, apart: 3.2 };   // keep: the distance it likes; every: seconds between broadsides
export const BALL = { speed: 14, r: .9, left: 5.5 };                                      // 2 Vref: slow enough to dodge
export const DODGE_BLAST = { dodge: { r: 16, harm: 15, push: 14 }, shield: { r: 24, harm: 30, push: 16 } };
export const SHIP = { half: 3.2, beam: 1.3 };                                             // the ship is touched along its keel, not at its middle
// what differs between the player's ships in the rules; how they move is in index.html. cool, safe: seconds between dodges, and of each in which no blow lands; gun: how much longer between bolts
export const SHIPS = { yacht: { hull: 100, cool: 4, safe: .3, gun: 1 }, cruiser: { hull: 130, cool: 5, safe: .3, gun: 1.15 }, galley: { hull: 90, cool: 3, safe: .6, gun: .8 } };
export const SAFE_GAP = 20, VIEW = { side: 23, ahead: 115, behind: 55 };                  // metres a phone shows round the ship
const BACK = 60, LOST = 190;                                                  // left behind; out of reach

const len = (a, b) => Math.sqrt(a * a + b * b);                                           // several times faster than Math.hypot
export const radius = f => f.kind === 'tentacle' ? TENTACLE.r : f.kind === 'longboat' ? LONGBOAT.r : f.r;
const HIDDEN = new Set(['shadow', 'rise', 'gone', 'come']);
export const canHit = f => !HIDDEN.has(f.state);                                       // a shadow is only a warning: it neither harms nor can be harmed
const ROOTED = new Set(['tentacle', 'serpent', 'witch', 'leviathan', 'face']);
export const light = f => f.kind === 'longboat' || f.kind === 'pack', rooted = f => ROOTED.has(f.kind);      // what a blast throws back; what nothing moves

export function removeFoe(run, i) { const l = run.foes.pop(); if (i < run.foes.length) run.foes[i] = l; }
// it goes down. What the player beat gives experience, in strike; what broke itself on the ship or the rocks gives none
export function sink(run, i, xp = 0) { const f = run.foes[i]; run.events.push({ type: 'sunk', id: f.id, kind: f.kind, x: f.x, z: f.z, h: f.h, xp }); if (run.boss && f.kind === run.boss.kind) run.boss.sunk = true; removeFoe(run, i); }
// damage to one foe; true when it sank, and then another foe may sit at i
export function strike(run, i, amount) {
  const f = run.foes[i]; f.hp -= amount; run.events.push({ type: 'hit', id: f.id, x: f.x, z: f.z });
  if (f.hp > 0) return false; gain(run, f.kind); sink(run, i, XP[f.kind]); return true;
}
// strikes everything near the ship and throws the light boats back
export function blast(run, { r, harm, push }) {
  const { x, z } = run.ship; run.events.push({ type: 'blast', r });
  for (let i = run.foes.length - 1; i >= 0; i--) { const f = run.foes[i], dx = f.x - x, dz = f.z - z, d = len(dx, dz) || 1; if (!canHit(f) || d > r + radius(f)) continue; if (light(f)) { f.kx = dx / d * push; f.kz = dz / d * push; } strike(run, i, harm); }
}

// metres from a point to the ship's keel line
export function toKeel(s, x, z) {
  const c = Math.cos(s.h), n = Math.sin(s.h), dx = x - s.x, dz = z - s.z, a = Math.max(-SHIP.half, Math.min(SHIP.half, dx * c + dz * n));
  return len(dx - a * c, dz - a * n);
}

// kx, kz: the push from a rogue wave, dying away; wave: the last wave that struck it; arm: seconds clear still needed before it can hurt again
// v: its speed in Vref; still: seconds it cannot move; caught: seconds it cannot aim, once an undertow had it
export const foe = (run, kind, x, z, h, hp, state, more) => ({ id: run.next.id++, kind, x, z, h, hp, state, t: 0, kx: 0, kz: 0, wave: 0, arm: 0, v: 0, still: 0, ...more });

const blocked = (list, x, z, gap) => { if (list) for (const o of list) if (len(x - o.x, z - o.z) < o.r + gap) return true; return false; };
export const onLand = (route, x, z, gap) => blocked(route.islands, x, z, gap) || blocked(route.obstacles, x, z, gap) || !!route.rock && len(x - route.rock.x, z - route.rock.z) < route.rock.r + gap;

function group(run, rnd, route, [a, b]) {
  const n = Math.min(a + Math.floor(rnd() * (b - a + 1)), run.limit - run.foes.length), across = acrossOf(run.ship.x, run.ship.z);
  const way = rnd(), side = way < .6 ? 0 : way < .8 ? -1 : 1, up = side ? 75 + rnd() * 50 : VIEW.ahead + 8, mid = side ? side * (VIEW.side + 8) : (rnd() - .5) * 16;
  for (let i = 0; i < n; i++) {                                                            // two or three abreast, each a little out of line
    const row = Math.floor(i / 3), col = i % 3 - 1, out = row * 8 + rnd() * 3, wide = col * 8 + (rnd() - .5) * 3;
    const [x, z] = side ? place(run.along + up + wide, across + mid + side * out) : place(run.along + up + out, across + mid + wide);
    if (onLand(route, x, z, 8) || len(x - run.ship.x, z - run.ship.z) < SAFE_GAP) continue;
    run.foes.push(foe(run, 'longboat', x, z, Math.atan2(run.ship.z - z, run.ship.x - x), LONGBOAT.hp * toughAt(route, run.along), 'sail', { v: LONGBOAT.speed }));
  }
}

// steer round land: near a shore, the part of the course that points inland is taken away, and closer in the boat is turned out to sea
let sx = 0, sz = 0;
export function round(list, f) {
  if (list) for (const o of list) {
    const ox = f.x - o.x, oz = f.z - o.z, d = len(ox, oz) || 1, gap = d - o.r; if (gap > 16) continue;
    const nx = ox / d, nz = oz / d, into = sx * nx + sz * nz; if (into >= 0) continue;
    let tx = sx - into * nx, tz = sz - into * nz; const l = len(tx, tz);
    if (l < .2) { const s = f.id % 2 ? 1 : -1; tx = -nz * s; tz = nx * s; } else { tx /= l; tz /= l; }
    const out = Math.max(0, 1 - gap / 8); sx = tx + nx * out; sz = tz + nz * out;
  }
}

// a course bent round every island, for those who write their own
export function course(route, f, x, z) { sx = x; sz = z; round(route.islands, f); round(route.obstacles, f); if (route.rock) round([route.rock], f); return [sx, sz]; }

function longboat(run, i, dt, route, hurt) {
  const f = run.foes[i], s = run.ship, v = f.still > 0 ? 0 : LONGBOAT.speed * route.vref, dx = s.x - f.x, dz = s.z - f.z, d = len(dx, dz) || 1, lost = run.fog.left > 0;
  if (lost) { sx = Math.cos(f.h); sz = Math.sin(f.h); } else { sx = dx / d; sz = dz / d; } round(route.islands, f); round(route.obstacles, f); if (route.rock) round([route.rock], f);
  const c = Math.cos(f.h), n = Math.sin(f.h), side = c * sz - n * sx, most = LONGBOAT.turn * dt;   // side: how far off the wanted course, as a sine
  f.h += c * sx + n * sz > 0 && Math.abs(side) < most ? side : side < 0 ? -most : most;
  f.x += (c * v + f.kx) * dt; f.z += (n * v + f.kz) * dt;
  if (f.kx || f.kz) { const k = Math.exp(-1.5 * dt); f.kx *= k; f.kz *= k; if (Math.abs(f.kx) + Math.abs(f.kz) < .05) f.kx = f.kz = 0; }
  for (let j = i - 1; j >= 0; j--) {                                                       // edge apart, so a group never sails as one boat
    const g = run.foes[j]; if (g.kind !== 'longboat') continue;
    const ax = f.x - g.x, az = f.z - g.z, q = ax * ax + az * az; if (q >= LONGBOAT.apart ** 2) continue;
    const l = Math.sqrt(q), m = 8 * (1 - l / LONGBOAT.apart) * dt, ux = l > .01 ? ax / l : 1, uz = l > .01 ? az / l : 0; f.x += ux * m; f.z += uz * m; g.x -= ux * m; g.z -= uz * m;
  }
  if (d < SAFE_GAP && toKeel(s, f.x, f.z) < LONGBOAT.r + SHIP.beam && hurt(run, 'longboats', LONGBOAT.harm, f)) return sink(run, i);   // one blow, and the boat is lost; during a dodge it misses
  if (onLand(route, f.x, f.z, 1)) return sink(run, i);
  if (run.along - alongOf(f.x, f.z) > BACK || d > LOST) removeFoe(run, i);
}

// a ball flies straight on until it meets the ship or land
export function fire(run, f, dir, n, apart, fan, at = 0) {
  const c = Math.cos(dir), s = Math.sin(dir), p = Math.cos(f.h), q = Math.sin(f.h);
  for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, a = dir + k * fan; run.balls.push({ x: f.x + p * (k * apart + at) + c * 2, z: f.z + q * (k * apart + at) + s * 2, vx: Math.cos(a) * BALL.speed, vz: Math.sin(a) * BALL.speed, left: BALL.left, harm: f.harm, by: f.by }); }
  run.events.push({ type: 'broadside', x: f.x, z: f.z });
}
export function ballsStep(run, dt, route, hurt) {
  for (let i = run.balls.length - 1; i >= 0; i--) {
    const b = run.balls[i]; b.x += b.vx * dt; b.z += b.vz * dt; b.left -= dt;
    const gone = b.left <= 0 || onLand(route, b.x, b.z, 0) || toKeel(run.ship, b.x, b.z) < BALL.r + SHIP.beam && hurt(run, b.by, b.harm, b);
    if (gone) { const l = run.balls.pop(); if (i < run.balls.length) run.balls[i] = l; }
  }
}
// the course from f that meets a ship going on as it does now. much: how far it looks ahead, 1 is all the way
export const lead = (run, f, much) => leadAt(run, f, much, BALL.speed);
export function leadAt(run, f, much, speed) {
  const s = run.ship; let t = 0; for (let k = 0; k < 3; k++) t = Math.min(9, len(s.x + s.vx * t - f.x, s.z + s.vz * t - f.z) / speed);
  return Math.atan2(s.z + s.vz * t * much - f.z, s.x + s.vx * t * much - f.x);
}
const turned = a => Math.atan2(Math.sin(a), Math.cos(a));

// keeps its distance on one side, shows where it will fire, then fires
function galleon(run, i, dt, route, hurt) {
  const f = run.foes[i], s = run.ship, d = len(s.x - f.x, s.z - f.z) || 1, side = f.side ||= f.x > s.x ? 1 : -1;
  const wide = place(0, acrossOf(s.x, s.z) + side * GALLEON.keep)[0] - f.x, ahead = alongOf(f.x, f.z) - run.along; sx = Math.max(-1, Math.min(1, wide / 18)); sz = -1; { const l = len(sx, sz); sx /= l; sz /= l; }   // it goes the player's way and waits when it is far ahead, so its side is what the player meets
  round(route.islands, f); round(route.obstacles, f);
  const k = turned(Math.atan2(sz, sx) - f.h), most = GALLEON.turn * dt, v = f.still > 0 ? 0 : (ahead > 34 ? .2 : GALLEON.speed) * route.vref; f.v = v / route.vref; if (f.state !== 'aim') f.h += Math.max(-most, Math.min(most, k)); f.x += Math.cos(f.h) * v * dt; f.z += Math.sin(f.h) * v * dt;
  f.gun -= dt; const off = Math.abs(Math.sin(Math.atan2(s.z - f.z, s.x - f.x) - f.h));
  if (run.fog.left > 0 || f.still > 0 || f.caught > 0) { f.state = 'sail'; f.gun = Math.max(f.gun, 1); }
  else if (f.state === 'sail') { if (f.gun <= 0 && d < GALLEON.reach && off > .75) { f.state = 'aim'; f.t = 0; f.dir = lead(run, f, .85); run.events.push({ type: 'aim', id: f.id }); } }
  else if (f.t >= GALLEON.aim) { fire(run, f, f.dir, GALLEON.balls, GALLEON.apart, 0); f.state = 'sail'; f.gun = GALLEON.every; }
  if (toKeel(s, f.x, f.z) < GALLEON.r + SHIP.beam) { if (f.arm <= 0 && hurt(run, 'galleons', 10, f)) f.arm = 1; else if (f.arm > 0) f.arm = 1; } else if (f.arm > 0) f.arm -= dt;
  if (run.along - alongOf(f.x, f.z) > BACK + 15 || d > LOST) removeFoe(run, i);
}

function tentacle(run, i, dt, route, hurt) {
  const f = run.foes[i], s = run.ship;
  if (f.state === 'shadow') {                                                              // it lies in wait and comes up when the ship is near: up any earlier, the bolts would clear it unseen
    if (f.t >= TENTACLE.shadow && len(f.x - s.x, f.z - s.z) < TENTACLE.rise) { f.state = 'up'; f.t = 0; run.events.push({ type: 'rise', id: f.id }); }
  } else if (toKeel(s, f.x, f.z) < TENTACLE.r + SHIP.beam) { if (f.arm <= 0 && hurt(run, 'tentacles', TENTACLE.harm, f)) f.arm = TENTACLE.rearm; else if (f.arm > 0) f.arm = TENTACLE.rearm; }
  else if (f.arm > 0) f.arm -= dt;                                                         // one touch, one blow: it must be left for a second first
  if (run.along - alongOf(f.x, f.z) > BACK) removeFoe(run, i);
}

export function enemiesStep(run, dt, rnd, route, hurt) {
  const n = run.next;
  while (n.tentacle < route.tentacles.length) {                                            // listed in order along the route
    const p = route.tentacles[n.tentacle], gap = p.along - run.along; if (gap > TENTACLE.far) break;
    if (gap >= TENTACLE.near) {
      if (run.foes.length >= run.limit) break;                                             // no room: try again until it would come up too close
      const [x, z] = place(p.along, p.across), f = foe(run, 'tentacle', x, z, 0, TENTACLE.hp, 'shadow'); run.foes.push(f); run.events.push({ type: 'shadow', id: f.id });
    }
    n.tentacle++;
  }
  if (n.galleon < route.galleons.length && run.along >= route.galleons[n.galleon]) {
    const side = n.galleon++ % 2 ? 1 : -1; for (const off of [34, 24, 44, -34, -24]) { const [x, z] = place(run.along + VIEW.ahead + 16, acrossOf(run.ship.x, run.ship.z) + side * off); if (onLand(route, x, z, 14) || run.foes.length >= run.limit) continue; run.foes.push(foe(run, 'galleon', x, z, -Math.PI / 2, GALLEON.hp * toughAt(route, run.along), 'sail', { v: GALLEON.speed, r: GALLEON.r, gun: 1.5, harm: GALLEON.harm, by: 'galleons', dir: 0, side: side * Math.sign(off) })); run.events.push({ type: 'galleon' }); break; }
  }
  if (!run.boss) huntersStep(run, rnd, route);
  if (run.t >= n.group) { const p = partAt(route, run.along); if (!p.every || run.boss) n.group = run.t + 4; else { n.group = run.t + p.every; group(run, rnd, route, p.size); } }
  for (let i = run.foes.length - 1; i >= 0; i--) { const f = run.foes[i]; if (!f) continue; f.t += dt; if (f.still > 0) f.still -= dt; if (f.caught > 0) f.caught -= dt; (MOVES[f.kind])(run, i, dt, route, hurt, rnd); }
  ballsStep(run, dt, route, hurt);
}
const MOVES = { longboat, tentacle, galleon, ghost: bossMove, rammer, pack, serpent, witch, leviathan, face };
