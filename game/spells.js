// What the ship throws back: the automatic bolt and the five skills. Pure rules, no drawing.
import { canHit, radius, strike, blast } from './enemies.js';

export const SHOT = { harm: 10, every: .9, range: 70, speed: 52, r: .6 };                 // 7.5 Vref: enemy shots must be slow enough to dodge, the player's need not
export const SPELLS = {
  wave: { cool: 12, harm: 40, speed: 24, life: 4, half: 13, deep: 4, push: 18, still: 3 },   // 96 m ahead, 26 m wide; the push starts at 18 m/s and dies away over 12 m
  shield: { cool: 14, hp: 30, thick: 50, life: 4 },
  lightning: { cool: 9, harm: 25, range: 70, jump: 18, foes: 4, fork: 7, stun: 2 },
  fog: { cool: 16, life: 5, dense: 8, r: 32, choke: 5 },                                 // choke: hull a second taken from foes inside, with that card
  wind: { cool: 18, life: 6, faster: 1.3, gale: { r: 34, harm: 10, push: 20 } },
};
export const power = run => run.up.blood ? 1.4 : 1;
const gapOf = run => SHOT.every * .8 ** (run.up.quick || 0) / (run.wind.left > 0 ? 1.4 : 1);

function nearest(run, x, z, range, skip) {
  let best = -1, d = range * range;
  for (let i = 0; i < run.foes.length; i++) { const f = run.foes[i]; if (!canHit(f) || skip && skip.includes(f.id)) continue; const q = (f.x - x) ** 2 + (f.z - z) ** 2; if (q <= d) { d = q; best = i; } }
  return best;
}

// one press; nothing happens, and no recharge is spent, when the slot is empty or not ready, or lightning has no target
export function cast(run, slot) {
  const s = run.spells[slot]; if (!s || s.cool > 0) return false;
  const p = SPELLS[s.id], k = run.ship;
  if (s.id === 'wave') { for (let i = 0; i < (run.up.astern ? 2 : 1); i++) run.waves.push({ x: k.x, z: k.z, h: k.h + i * Math.PI, t: 0, id: run.next.id++ }); run.events.push({ type: 'wave' }); }
  else if (s.id === 'shield') { run.shield.hp = run.up.thick ? p.thick : p.hp; run.shield.left = p.life; run.events.push({ type: 'shield' }); }
  else if (s.id === 'fog') { run.fog.left = run.up.dense ? p.dense : p.life; run.events.push({ type: 'fog' }); }
  else if (s.id === 'wind') { run.wind.left = p.life; run.events.push({ type: 'wind' }); if (run.up.gale) blast(run, p.gale); }
  else {
    let i = nearest(run, k.x, k.z, p.range); if (i < 0) return false;
    const points = [[k.x, k.z]], done = [], most = run.up.fork ? p.fork : p.foes;
    while (i >= 0) { const f = run.foes[i], { x, z } = f; points.push([x, z]); done.push(f.id); if (run.up.stun) f.still = p.stun; strike(run, i, p.harm * power(run)); i = done.length < most ? nearest(run, x, z, p.jump, done) : -1; }
    run.events.push({ type: 'lightning', points });
  }
  s.cool = s.max = p.cool * (run.up.hourglass ? .7 : 1); return true;
}

function shoot(run, vref) {
  const k = run.ship; let i = nearest(run, k.x, k.z, SHOT.range); if (i < 0) return;
  for (let n = 0; n < (run.up.twin ? 2 : 1); n++) {
    if (n) { const j = nearest(run, k.x, k.z, SHOT.range, [run.foes[i].id]); if (j >= 0) i = j; }
    const f = run.foes[i], v = f.still > 0 ? 0 : (f.v ?? 0) * vref, t = Math.sqrt((f.x - k.x) ** 2 + (f.z - k.z) ** 2) / SHOT.speed;   // aim where it will be
    const dx = f.x + Math.cos(f.h) * v * t - k.x, dz = f.z + Math.sin(f.h) * v * t - k.z, d = Math.sqrt(dx * dx + dz * dz) || 1, side = n ? 1.6 : 0;
    run.shots.push({ x: k.x - dz / d * side, z: k.z + dx / d * side, vx: dx / d * SHOT.speed, vz: dz / d * SHOT.speed, left: SHOT.range / SHOT.speed + .2 });
  }
  run.shot.cool = gapOf(run); run.events.push({ type: 'shot' });
}

export function spellsStep(run, dt, route) {
  if (run.shield.left > 0 && (run.shield.left -= dt) <= 1e-9) run.shield.left = run.shield.hp = 0;
  if (run.fog.left > 0 && run.up.choke) for (let i = run.foes.length - 1; i >= 0; i--) { const f = run.foes[i]; if (canHit(f) && (f.x - run.ship.x) ** 2 + (f.z - run.ship.z) ** 2 < SPELLS.fog.r ** 2 && (f.hp -= SPELLS.fog.choke * power(run) * dt) <= 0) strike(run, i, 0); }
  for (let i = run.shots.length - 1; i >= 0; i--) {
    const b = run.shots[i]; b.x += b.vx * dt; b.z += b.vz * dt; b.left -= dt; let gone = b.left <= 0;
    for (let j = run.foes.length - 1; j >= 0 && !gone; j--) { const f = run.foes[j], r = radius(f) + SHOT.r; if (canHit(f) && (f.x - b.x) ** 2 + (f.z - b.z) ** 2 < r * r) { strike(run, j, (SHOT.harm + 4 * (run.up.heavy || 0)) * power(run)); gone = true; } }
    if (gone) { const l = run.shots.pop(); if (i < run.shots.length) run.shots[i] = l; }
  }
  const w = SPELLS.wave;
  for (let i = run.waves.length - 1; i >= 0; i--) {
    const a = run.waves[i], c = Math.cos(a.h), n = Math.sin(a.h); a.t += dt; a.x += c * w.speed * dt; a.z += n * w.speed * dt;
    for (let j = run.foes.length - 1; j >= 0; j--) {
      const f = run.foes[j], dx = f.x - a.x, dz = f.z - a.z; if (!canHit(f) || f.wave === a.id || Math.abs(dx * c + dz * n) > w.deep || Math.abs(dz * c - dx * n) > w.half) continue;
      f.wave = a.id; if (f.kind === 'longboat') { f.kx = c * w.push; f.kz = n * w.push; } if (run.up.still) f.still = w.still; strike(run, j, w.harm * power(run));
    }
    if (a.t >= w.life) { const l = run.waves.pop(); if (i < run.waves.length) run.waves[i] = l; }
  }
  if (run.shot.cool <= 0) shoot(run, route.vref);
}
