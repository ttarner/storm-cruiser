// Damned longboats and tentacles: where they appear, how they move, what a touch costs. Pure rules, no drawing.
// Screen north is the way to the goal, whichever way the ship points, so "ahead" here is always along the lane.
import { alongOf, acrossOf, place } from './route.js';

export const LONGBOAT = { hp: 15, harm: 10, speed: .9, turn: .5, r: 2.2, apart: 6.5 };     // speed in Vref, turn in rad/s: a circle of 13 m, so a late step aside beats it
export const TENTACLE = { hp: 40, harm: 12, r: 6, far: 105, near: 80, rise: 28, shadow: 1.2, rearm: 1 };
export const SHIP = { half: 3.2, beam: 1.3 };                                             // the ship is touched along its keel, not at its middle
export const SAFE_GAP = 20, VIEW = { side: 23, ahead: 115, behind: 55 };                  // metres a phone shows round the ship
const BACK = 60, LOST = 190, CLEAR = 105;                                                  // left behind; out of reach; no new group this close to the goal

const len = (a, b) => Math.sqrt(a * a + b * b);                                           // several times faster than Math.hypot
export const radius = f => f.kind === 'tentacle' ? TENTACLE.r : LONGBOAT.r;
export const canHit = f => f.kind !== 'tentacle' || f.state === 'up';                      // a shadow is only a warning: it neither harms nor can be harmed

export function removeFoe(run, i) { const l = run.foes.pop(); if (i < run.foes.length) run.foes[i] = l; }
export function sink(run, i) { const f = run.foes[i]; run.events.push({ type: 'sunk', id: f.id, kind: f.kind, x: f.x, z: f.z }); removeFoe(run, i); }
// damage to one foe; true when it sank, and then another foe may sit at i
export function strike(run, i, amount) {
  const f = run.foes[i]; f.hp -= amount; run.events.push({ type: 'hit', id: f.id, x: f.x, z: f.z });
  if (f.hp > 0) return false; sink(run, i); return true;
}

// metres from a point to the ship's keel line
export function toKeel(s, x, z) {
  const c = Math.cos(s.h), n = Math.sin(s.h), dx = x - s.x, dz = z - s.z, a = Math.max(-SHIP.half, Math.min(SHIP.half, dx * c + dz * n));
  return len(dx - a * c, dz - a * n);
}

// kx, kz: the push from a rogue wave, dying away; wave: the last wave that struck it; arm: seconds clear still needed before it can hurt again
const foe = (run, kind, x, z, h, hp, state) => ({ id: run.next.id++, kind, x, z, h, hp, state, t: 0, kx: 0, kz: 0, wave: 0, arm: 0 });

const blocked = (list, x, z, gap) => { if (list) for (const o of list) if (len(x - o.x, z - o.z) < o.r + gap) return true; return false; };
const onLand = (route, x, z, gap) => blocked(route.islands, x, z, gap) || blocked(route.obstacles, x, z, gap);

function group(run, rnd, route) {
  const [a, b] = route.longboats.size, n = Math.min(a + Math.floor(rnd() * (b - a + 1)), run.limit - run.foes.length), across = acrossOf(run.ship.x, run.ship.z);
  const way = rnd(), side = way < .6 ? 0 : way < .8 ? -1 : 1, up = side ? 75 + rnd() * 50 : VIEW.ahead + 8, mid = side ? side * (VIEW.side + 8) : (rnd() - .5) * 16;
  for (let i = 0; i < n; i++) {                                                            // two or three abreast, each a little out of line
    const row = Math.floor(i / 3), col = i % 3 - 1, out = row * 8 + rnd() * 3, wide = col * 8 + (rnd() - .5) * 3;
    const [x, z] = side ? place(run.along + up + wide, across + mid + side * out) : place(run.along + up + out, across + mid + wide);
    if (onLand(route, x, z, 8) || len(x - run.ship.x, z - run.ship.z) < SAFE_GAP) continue;
    run.foes.push(foe(run, 'longboat', x, z, Math.atan2(run.ship.z - z, run.ship.x - x), LONGBOAT.hp, 'sail'));
  }
}

// steer round land: near a shore, the part of the course that points inland is taken away, and closer in the boat is turned out to sea
let sx = 0, sz = 0;
function round(list, f) {
  if (list) for (const o of list) {
    const ox = f.x - o.x, oz = f.z - o.z, d = len(ox, oz) || 1, gap = d - o.r; if (gap > 16) continue;
    const nx = ox / d, nz = oz / d, into = sx * nx + sz * nz; if (into >= 0) continue;
    let tx = sx - into * nx, tz = sz - into * nz; const l = len(tx, tz);
    if (l < .2) { const s = f.id % 2 ? 1 : -1; tx = -nz * s; tz = nx * s; } else { tx /= l; tz /= l; }
    const out = Math.max(0, 1 - gap / 8); sx = tx + nx * out; sz = tz + nz * out;
  }
}

function longboat(run, i, dt, route, hurt) {
  const f = run.foes[i], s = run.ship, v = LONGBOAT.speed * route.vref, dx = s.x - f.x, dz = s.z - f.z, d = len(dx, dz) || 1;
  sx = dx / d; sz = dz / d; round(route.islands, f); round(route.obstacles, f);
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
  if (run.t >= n.group) { n.group += route.longboats.every; if (run.along < route.length - CLEAR) group(run, rnd, route); }
  for (let i = run.foes.length - 1; i >= 0; i--) { const f = run.foes[i]; f.t += dt; (f.kind === 'tentacle' ? tentacle : longboat)(run, i, dt, route, hurt); }
}
