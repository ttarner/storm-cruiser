// What the ship throws back: the automatic bolt and the skills. Pure rules, no drawing.
import { canHit, radius, strike, blast, light, rooted, SHIPS } from './enemies.js';

export const BOLT = .05;                                                                 // how much more the automatic bolts hurt for each `bolts` bought in the harbour
export const SHOT = { harm: 10, every: .9, range: 70, speed: 52, r: .6 };                 // 7.5 Vref: enemy shots must be slow enough to dodge, the player's need not
export const SPELLS = {
  wave: { cool: 12, harm: 40, speed: 24, life: 4, half: 13, deep: 4, push: 18, still: 3 },   // 96 m ahead, 26 m wide; the push starts at 18 m/s and dies away over 12 m
  shield: { cool: 14, hp: 30, thick: 50, life: 4 },
  lightning: { cool: 9, harm: 25, range: 70, jump: 18, foes: 4, fork: 7, stun: 2 },
  fog: { cool: 16, life: 5, dense: 8, r: 32, choke: 5 },                                 // choke: hull a second taken from foes inside, with that card
  // opens where the foes ahead are thickest, or else `ahead`; drag: how fast it draws a light boat in; a galleon or the ghost ship feels only a share of it. harm a second, twice that in the middle
  whirl: { cool: 13, life: 5, ahead: 46, near: 30, far: 64, r: 26, core: 7, drag: 10, heavy: .3, undertow: .7, every: .5, harm: 11, geyser: { harm: 35, r: 16, push: 16 } },
  // sails `off` metres to the side and fires at what the ship's own bolts leave alone; ram: its last charge, with that card
  phantom: { cool: 22, life: 9, off: 11, every: .8, ram: { speed: 34, time: 2.2, harm: 60, r: 9 } },
  wind: { cool: 18, life: 6, faster: 1.3, gale: { r: 34, harm: 10, push: 20 } },
};
export const power = run => run.up.blood ? 1.4 : 1;
const boltHarm = run => (SHOT.harm + 4 * (run.up.heavy || 0)) * power(run);
const gapOf = run => SHOT.every * .8 ** (run.up.quick || 0) / (run.wind.left > 0 ? 1.4 : 1) * SHIPS[run.craft].gun;

function nearest(run, x, z, range, skip) {
  let best = -1, d = range * range;
  for (let i = 0; i < run.foes.length; i++) { const f = run.foes[i]; if (!canHit(f) || skip && skip.includes(f.id)) continue; let q = (f.x - x) ** 2 + (f.z - z) ** 2; if (f.r > 9) q = Math.max(0, Math.sqrt(q) - f.r) ** 2; if (q <= d) { d = q; best = i; } }      // the biggest are reached at their edge
  return best;
}

const beside = (k, side, off) => [k.x - Math.sin(k.h) * side * off, k.z + Math.cos(k.h) * side * off];
// where a whirlpool catches most: on one of the foes ahead, or in open water. Big ones count for more
function thick(run, w) {
  const k = run.ship, c = Math.cos(k.h), n = Math.sin(k.h); let x = k.x + c * w.ahead, z = k.z + n * w.ahead, best = 0;
  for (const f of run.foes) {
    const dx = f.x - k.x, dz = f.z - k.z, d = Math.sqrt(dx * dx + dz * dz); if (!canHit(f) || d < w.near || d > w.far || dx * c + dz * n < d * .5) continue;
    let s = 0; for (const g of run.foes) if (canHit(g) && (g.x - f.x) ** 2 + (g.z - f.z) ** 2 < (w.r * .8) ** 2) s += light(g) ? 1 : 2; if (s > best) { best = s; x = f.x; z = f.z; }
  }
  return [x, z];
}
// the side with more foes near, 1 starboard
function busier(run) { const k = run.ship, c = Math.cos(k.h), n = Math.sin(k.h); let s = 0; for (const f of run.foes) { const dx = f.x - k.x, dz = f.z - k.z; if (dx * dx + dz * dz < SHOT.range ** 2) s += Math.sign(dz * c - dx * n); } return s < 0 ? -1 : 1; }

// one press; nothing happens, and no recharge is spent, when the slot is empty or not ready, or lightning has no target
export function cast(run, slot) {
  const s = run.spells[slot]; if (!s || s.cool > 0) return false;
  const p = SPELLS[s.id], k = run.ship;
  if (s.id === 'wave') { for (let i = 0; i < (run.up.astern ? 2 : 1); i++) run.waves.push({ x: k.x, z: k.z, h: k.h + i * Math.PI, t: 0, id: run.next.id++ }); run.events.push({ type: 'wave' }); }
  else if (s.id === 'shield') { run.shield.hp = run.up.thick ? p.thick : p.hp; run.shield.left = p.life; run.events.push({ type: 'shield' }); }
  else if (s.id === 'fog') { run.fog.left = run.up.dense ? p.dense : p.life; run.events.push({ type: 'fog' }); }
  else if (s.id === 'whirl') { const [x, z] = thick(run, p); run.whirls.push({ x, z, t: 0 }); run.events.push({ type: 'whirl', x, z }); }
  else if (s.id === 'phantom') {
    const g = run.phantom; g.side = busier(run); g.left = p.life; g.ram = 0; g.cool = .4; g.guard = !!run.up.guard; g.h = k.h; const [x, z] = beside(k, g.side, p.off); g.x = x - Math.cos(k.h) * 8; g.z = z - Math.sin(k.h) * 8;      // she comes up a little astern
    run.events.push({ type: 'phantom', x: g.x, z: g.z });
  }
  else if (s.id === 'wind') { run.wind.left = p.life; run.events.push({ type: 'wind' }); if (run.up.gale) blast(run, p.gale); }
  else {
    let i = nearest(run, k.x, k.z, p.range); if (i < 0) return false;
    const points = [[k.x, k.z]], done = [], most = run.up.fork ? p.fork : p.foes;
    while (i >= 0) { const f = run.foes[i], { x, z } = f; points.push([x, z]); done.push(f.id); if (run.up.stun) f.still = p.stun; strike(run, i, p.harm * power(run)); i = done.length < most ? nearest(run, x, z, p.jump, done) : -1; }
    run.events.push({ type: 'lightning', points });
  }
  s.cool = s.max = p.cool * (run.up.hourglass ? .7 : 1); return true;
}

// from k to where the foe will be when a bolt gets there
function aimAt(f, k, vref) {
  const v = f.still > 0 ? 0 : (f.v ?? 0) * vref, t = Math.sqrt((f.x - k.x) ** 2 + (f.z - k.z) ** 2) / SHOT.speed;
  const dx = f.x + Math.cos(f.h) * v * t - k.x, dz = f.z + Math.sin(f.h) * v * t - k.z; return [dx, dz, Math.sqrt(dx * dx + dz * dz) || 1];
}
function shoot(run, vref) {
  const k = run.ship; let i = nearest(run, k.x, k.z, SHOT.range); if (i < 0) return;
  for (let n = 0; n < (run.up.twin ? 2 : 1); n++) {
    if (n) { const j = nearest(run, k.x, k.z, SHOT.range, [run.foes[i].id]); if (j >= 0) i = j; }
    const f = run.foes[i], [dx, dz, d] = aimAt(f, k, vref), side = n ? 1.6 : 0; if (n) run.shot.two = f.id; else { run.shot.on = f.id; run.shot.two = 0; }
    run.shots.push({ x: k.x - dz / d * side, z: k.z + dx / d * side, vx: dx / d * SHOT.speed, vz: dz / d * SHOT.speed, left: (SHOT.range + (f.r > 9 ? f.r : 0)) / SHOT.speed + .2 });
  }
  run.shot.cool = gapOf(run); run.events.push({ type: 'shot' });
}

// boats are drawn in and turned about, big ships only a little, and what is rooted is ground where it stands
function whirl(run, a, dt) {
  const w = SPELLS.whirl, was = Math.floor(a.t / w.every); a.t += dt; const bite = Math.floor(a.t / w.every + 1e-9) > was, pull = Math.min(1, a.t / .5);
  for (let j = run.foes.length - 1; j >= 0; j--) {
    const f = run.foes[j], dx = a.x - f.x, dz = a.z - f.z, q = dx * dx + dz * dz; if (!canHit(f) || q > w.r ** 2) continue; const d = Math.sqrt(q) || 1;
    if (!rooted(f)) {
      const v = w.drag * pull * (light(f) ? 1 : run.up.undertow ? w.undertow : w.heavy), into = Math.min(1, d / w.core), round = v * .5;
      f.x += (dx * v * into - dz * round) / d * dt; f.z += (dz * v * into + dx * round) / d * dt; if (light(f)) f.h += round / Math.max(d, 4) * dt; else if (run.up.undertow) f.caught = .3;
    }
    if (bite) strike(run, j, w.harm * w.every * (d < w.core ? 2 : 1) * power(run));
  }
  if (a.t < w.life - 1e-9) return true;
  if (run.up.geyser) {
    const g = w.geyser; run.events.push({ type: 'geyser', x: a.x, z: a.z });
    for (let j = run.foes.length - 1; j >= 0; j--) { const f = run.foes[j], dx = f.x - a.x, dz = f.z - a.z, d = Math.sqrt(dx * dx + dz * dz) || 1; if (!canHit(f) || d > g.r + radius(f)) continue; if (light(f)) { f.kx = dx / d * g.push; f.kz = dz / d * g.push; } strike(run, j, g.harm * power(run)); }
  }
  return false;
}
function under(run) { const g = run.phantom; g.left = g.ram = 0; g.guard = false; run.events.push({ type: 'phantomGone', x: g.x, z: g.z }); }
// the phantom ship keeps beside the player and fires; at the end, with that card, she runs down the nearest foe
function phantom(run, dt, vref) {
  const g = run.phantom, k = run.ship, p = SPELLS.phantom;
  if (g.ram > 0) {
    const i = nearest(run, g.x, g.z, 90); g.ram -= dt; if (i < 0 || g.ram <= 0) return under(run);
    const f = run.foes[i], dx = f.x - g.x, dz = f.z - g.z, d = Math.sqrt(dx * dx + dz * dz) || 1; g.h = Math.atan2(dz, dx); g.x += dx / d * p.ram.speed * dt; g.z += dz / d * p.ram.speed * dt;
    if (d > radius(f) + 3) return; run.events.push({ type: 'ram', x: g.x, z: g.z });
    for (let j = run.foes.length - 1; j >= 0; j--) { const o = run.foes[j]; if (canHit(o) && (o.x - g.x) ** 2 + (o.z - g.z) ** 2 < (p.ram.r + radius(o)) ** 2) strike(run, j, p.ram.harm * power(run)); }
    return under(run);
  }
  const c = 1 - Math.exp(-2.5 * dt), tx = k.x - Math.sin(k.h) * g.side * p.off + Math.cos(k.h) * 5, tz = k.z + Math.cos(k.h) * g.side * p.off + Math.sin(k.h) * 5; g.x += (tx - g.x) * c; g.z += (tz - g.z) * c; g.h += Math.atan2(Math.sin(k.h - g.h), Math.cos(k.h - g.h)) * c;
  if ((g.cool -= dt) <= 0) {
    const own = [run.shot.on, run.shot.two]; let i = nearest(run, g.x, g.z, SHOT.range, own); if (i < 0) i = nearest(run, g.x, g.z, SHOT.range);
    if (i >= 0) { const [dx, dz, d] = aimAt(run.foes[i], g, vref); run.shots.push({ x: g.x, z: g.z, vx: dx / d * SHOT.speed, vz: dz / d * SHOT.speed, left: SHOT.range / SHOT.speed + .2, by: 'phantom' }); g.cool = p.every; run.events.push({ type: 'phantomShot', x: g.x, z: g.z }); }
  }
  if ((g.left -= dt) <= 1e-9) { if (run.up.ram && nearest(run, g.x, g.z, 60) >= 0) { g.left = 0; g.ram = p.ram.time; g.guard = false; } else under(run); }
}

export function spellsStep(run, dt, route) {
  if (run.shield.left > 0 && (run.shield.left -= dt) <= 1e-9) run.shield.left = run.shield.hp = 0;
  if (run.fog.left > 0 && run.up.choke) for (let i = run.foes.length - 1; i >= 0; i--) { const f = run.foes[i]; if (canHit(f) && (f.x - run.ship.x) ** 2 + (f.z - run.ship.z) ** 2 < SPELLS.fog.r ** 2 && (f.hp -= SPELLS.fog.choke * power(run) * dt) <= 0) strike(run, i, 0); }
  for (let i = run.shots.length - 1; i >= 0; i--) {
    const b = run.shots[i]; b.x += b.vx * dt; b.z += b.vz * dt; b.left -= dt; let gone = b.left <= 0;
    for (let j = run.foes.length - 1; j >= 0 && !gone; j--) { const f = run.foes[j], r = radius(f) + SHOT.r; if (canHit(f) && (f.x - b.x) ** 2 + (f.z - b.z) ** 2 < r * r) { strike(run, j, boltHarm(run) * (b.by ? 1 : 1 + BOLT * run.bolts)); gone = true; } }
    if (gone) { const l = run.shots.pop(); if (i < run.shots.length) run.shots[i] = l; }
  }
  const w = SPELLS.wave;
  for (let i = run.waves.length - 1; i >= 0; i--) {
    const a = run.waves[i], c = Math.cos(a.h), n = Math.sin(a.h); a.t += dt; a.x += c * w.speed * dt; a.z += n * w.speed * dt;
    for (let j = run.foes.length - 1; j >= 0; j--) {
      const f = run.foes[j], dx = f.x - a.x, dz = f.z - a.z; if (!canHit(f) || f.wave === a.id || Math.abs(dx * c + dz * n) > w.deep || Math.abs(dz * c - dx * n) > w.half) continue;
      f.wave = a.id; if (light(f)) { f.kx = c * w.push; f.kz = n * w.push; } if (run.up.still) f.still = w.still; strike(run, j, w.harm * power(run));
    }
    if (a.t >= w.life) { const l = run.waves.pop(); if (i < run.waves.length) run.waves[i] = l; }
  }
  for (let i = run.whirls.length - 1; i >= 0; i--) if (!whirl(run, run.whirls[i], dt)) run.whirls.splice(i, 1);
  if (run.phantom.left > 0 || run.phantom.ram > 0) phantom(run, dt, route.vref);
  if (run.shot.cool <= 0) shoot(run, route.vref);
}
