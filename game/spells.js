// What the ship throws back: the automatic bolt, rogue wave, water shield and chain lightning. Pure rules, no drawing.
import { canHit, radius, strike, LONGBOAT } from './enemies.js';

export const SHOT = { harm: 10, every: .9, range: 70, speed: 52, r: .6 };                 // 7.5 Vref: enemy shots must be slow enough to dodge, the player's need not
export const SPELLS = {
  wave: { cool: 12, harm: 40, speed: 24, life: 4, half: 13, deep: 4, push: 18 },          // 96 m ahead, 26 m wide; the push starts at 18 m/s and dies away over 12 m
  shield: { cool: 14, hp: 30, life: 4 },
  lightning: { cool: 9, harm: 25, range: 70, jump: 18, foes: 4 },
};

function nearest(run, x, z, range, skip) {
  let best = -1, d = range * range;
  for (let i = 0; i < run.foes.length; i++) { const f = run.foes[i]; if (!canHit(f) || skip && skip.includes(f.id)) continue; const q = (f.x - x) ** 2 + (f.z - z) ** 2; if (q <= d) { d = q; best = i; } }
  return best;
}

// one press; nothing happens, and no recharge is spent, when it is not ready or lightning has no target
export function cast(run, slot) {
  const s = run.spells[slot]; if (!s || s.cool > 0) return false;
  const p = SPELLS[s.id], k = run.ship;
  if (s.id === 'wave') { run.waves.push({ x: k.x, z: k.z, h: k.h, t: 0, id: run.next.id++ }); run.events.push({ type: 'wave' }); }
  else if (s.id === 'shield') { run.shield.hp = p.hp; run.shield.left = p.life; run.events.push({ type: 'shield' }); }
  else {
    let i = nearest(run, k.x, k.z, p.range); if (i < 0) return false;
    const points = [[k.x, k.z]], done = [];
    while (i >= 0) { const f = run.foes[i], { x, z } = f; points.push([x, z]); done.push(f.id); strike(run, i, p.harm); i = done.length < p.foes ? nearest(run, x, z, p.jump, done) : -1; }
    run.events.push({ type: 'lightning', points });
  }
  s.cool = p.cool; return true;
}

function shoot(run, vref) {
  const k = run.ship, i = nearest(run, k.x, k.z, SHOT.range); if (i < 0) return;
  const f = run.foes[i], v = f.kind === 'longboat' ? LONGBOAT.speed * vref : 0, t = Math.sqrt((f.x - k.x) ** 2 + (f.z - k.z) ** 2) / SHOT.speed;   // aim where it will be
  const dx = f.x + Math.cos(f.h) * v * t - k.x, dz = f.z + Math.sin(f.h) * v * t - k.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
  run.shots.push({ x: k.x, z: k.z, vx: dx / d * SHOT.speed, vz: dz / d * SHOT.speed, left: SHOT.range / SHOT.speed + .2 });
  run.shot.cool = SHOT.every; run.events.push({ type: 'shot' });
}

export function spellsStep(run, dt, route) {
  if (run.shield.left > 0 && (run.shield.left -= dt) <= 1e-9) run.shield.left = run.shield.hp = 0;
  for (let i = run.shots.length - 1; i >= 0; i--) {
    const b = run.shots[i]; b.x += b.vx * dt; b.z += b.vz * dt; b.left -= dt; let gone = b.left <= 0;
    for (let j = run.foes.length - 1; j >= 0 && !gone; j--) { const f = run.foes[j], r = radius(f) + SHOT.r; if (canHit(f) && (f.x - b.x) ** 2 + (f.z - b.z) ** 2 < r * r) { strike(run, j, SHOT.harm); gone = true; } }
    if (gone) { const l = run.shots.pop(); if (i < run.shots.length) run.shots[i] = l; }
  }
  const w = SPELLS.wave;
  for (let i = run.waves.length - 1; i >= 0; i--) {
    const a = run.waves[i], c = Math.cos(a.h), n = Math.sin(a.h); a.t += dt; a.x += c * w.speed * dt; a.z += n * w.speed * dt;
    for (let j = run.foes.length - 1; j >= 0; j--) {
      const f = run.foes[j], dx = f.x - a.x, dz = f.z - a.z; if (!canHit(f) || f.wave === a.id || Math.abs(dx * c + dz * n) > w.deep || Math.abs(dz * c - dx * n) > w.half) continue;
      f.wave = a.id; if (f.kind === 'longboat') { f.kx = c * w.push; f.kz = n * w.push; } strike(run, j, w.harm);
    }
    if (a.t >= w.life) { const l = run.waves.pop(); if (i < run.waves.length) run.waves[i] = l; }
  }
  if (run.shot.cool <= 0) shoot(run, route.vref);
}
