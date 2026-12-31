// The ghost ship at the end of the route. It moves as the player does, fires broadsides, and grows wilder at two thirds and one third of its hull. Pure rules, no drawing.
import { place } from './route.js';
import { giantStart } from './bosses.js';
import { foe, fire, lead, toKeel, LONGBOAT, SHIP, BALL } from './enemies.js';

export const BOSS = { hp: 4600, harm: 4, speed: .9, turn: .5, r: 5.5, keep: 42, gun: [5, 4.4, 3.8], aim: 1.1, balls: [7, 7, 9], special: 11, ram: { aim: 1.4, speed: 2.7, time: 1.9, harm: 15 }, ring: { aim: 1.2, balls: 24, gap: 4, harm: 5 }, crew: 4 };
const len = (a, b) => Math.sqrt(a * a + b * b), turned = a => Math.atan2(Math.sin(a), Math.cos(a));

// The ship has crossed into the arena: what is left of the crowd stays behind, the storm stops
export function bossStart(run, route) {
  const a = route.arena, [x, z] = place(a.along + 48, a.across);
  run.foes.length = run.balls.length = run.marks.length = run.tides.length = 0; if ((route.boss || 'ghost') !== 'ghost') return giantStart(run, route);
  run.boss = { kind: 'ghost', t: 0, wall: a.r + 60, sunk: false, stage: 0, hp: BOSS.hp, most: BOSS.hp };
  run.foes.push(foe(run, 'ghost', x, z, 0, BOSS.hp, 'sail', { v: BOSS.speed, r: BOSS.r, gun: 3.5, special: 9, dir: 0, side: 1, turnSide: 1, harm: BOSS.harm, by: 'ghost', n: 0 })); run.events.push({ type: 'boss', kind: 'ghost' });
}

// states: sail; aim (a broadside is coming, along f.dir); eye (a ring is coming); brace (it will charge along f.dir); ram
export function bossMove(run, i, dt, route, hurt, rnd) {
  const f = run.foes[i], s = run.ship, b = run.boss, V = route.vref, [cx, cz] = place(route.arena.along, route.arena.across), dx = s.x - f.x, dz = s.z - f.z, d = len(dx, dz) || 1, out = len(f.x - cx, f.z - cz);
  b.hp = f.hp; const stage = f.hp > BOSS.hp * 2 / 3 ? 0 : f.hp > BOSS.hp / 3 ? 1 : 2;
  if (stage > b.stage) { b.stage = stage; run.events.push({ type: 'stage', stage }); crew(run, route, rnd); f.special = 2.5; f.gun = 3; f.state = 'sail'; }
  const bear = Math.atan2(dz, dx), blind = run.fog.left > 0 || f.still > 0 || f.caught > 0;
  // course: round the player at the distance it likes, and back to the middle when it nears the storm
  let want = bear + f.turnSide * (Math.PI / 2 - Math.max(-1, Math.min(1, (d - BOSS.keep) / 22))), v = BOSS.speed; if (out > route.arena.r - 24) want = Math.atan2(cz - f.z, cx - f.x);
  if (f.state === 'ram') { v = BOSS.ram.speed; want = f.h; if (f.t > BOSS.ram.time || out > route.arena.r - 8 && Math.cos(f.h) * (f.x - cx) + Math.sin(f.h) * (f.z - cz) > 0) { f.state = 'sail'; f.gun = 2; f.turnSide = rnd() < .5 ? 1 : -1; } }
  else if (f.state === 'brace') { v = .15; want = f.dir; }
  else if (f.state === 'eye') v = .3;
  const most = (f.state === 'brace' ? 2.4 : BOSS.turn) * dt; f.h += Math.max(-most, Math.min(most, turned(want - f.h))); if (f.still > 0) v = 0;
  f.v += (v - f.v) * Math.min(1, dt * 3); f.x += Math.cos(f.h) * f.v * V * dt; f.z += Math.sin(f.h) * f.v * V * dt;

  if (f.state === 'sail') {
    f.gun -= dt; f.special -= dt;
    if (blind) { f.gun = Math.max(f.gun, .8); f.special = Math.max(f.special, 1); }
    else if (f.special <= 0) { f.special = BOSS.special - 1.5 * stage; f.t = 0; if (stage && f.n++ % 2 === 0) { f.state = 'eye'; f.dir = bear + (rnd() - .5) * .8; } else { f.state = 'brace'; f.dir = lead(run, f, .5); } run.events.push({ type: 'aim', id: f.id }); }
    else if (f.gun <= 0 && Math.abs(Math.sin(bear - f.h)) > .6 && d < 85) { f.state = 'aim'; f.t = 0; f.dir = lead(run, f, .8); run.events.push({ type: 'aim', id: f.id }); }
  } else if (blind && f.state !== 'ram') f.state = 'sail';
  else if (f.state === 'aim') { if (f.t >= BOSS.aim) { f.harm = BOSS.harm; fire(run, f, f.dir, BOSS.balls[stage], 3, .05); f.state = 'sail'; f.gun = BOSS.gun[stage]; } }
  else if (f.state === 'eye') { if (f.t >= BOSS.ring.aim) { ringOf(run, f, stage); f.state = 'sail'; f.gun = Math.max(f.gun, 2.5); } }
  else if (f.state === 'brace' && f.t >= BOSS.ram.aim) { f.state = 'ram'; f.t = 0; f.h = f.dir; run.events.push({ type: 'charge' }); }

  if (keels(s, f) < 2.2 + SHIP.beam) { if (f.arm <= 0 && hurt(run, 'ghost', f.state === 'ram' ? BOSS.ram.harm : 8, f)) f.arm = 1.2; else if (f.arm > 0) f.arm = Math.max(f.arm, .5); } else if (f.arm > 0) f.arm -= dt;
}
// from its keel, 26 m long, to the player's
function keels(s, f) { let m = 1e9; for (const a of [-13, -8, -3, 3, 8, 13]) m = Math.min(m, toKeel(s, f.x + Math.cos(f.h) * a, f.z + Math.sin(f.h) * a)); return m; }
// balls all round, with two gaps to slip through. One of them lies towards f.dir
function ringOf(run, f, stage) {
  const n = BOSS.ring.balls; for (let i = 0; i < n; i++) { if (i % (n / 2) < BOSS.ring.gap) continue; const a = f.dir + (i - (BOSS.ring.gap - 1) / 2) / n * Math.PI * 2, v = BALL.speed * (stage > 1 ? .8 : .7); run.balls.push({ x: f.x + Math.cos(a) * 4, z: f.z + Math.sin(a) * 4, vx: Math.cos(a) * v, vz: Math.sin(a) * v, left: 11, harm: BOSS.ring.harm, by: 'ghost' }); }
  run.events.push({ type: 'broadside', x: f.x, z: f.z });
}
// longboats come out of the storm on the side away from the player
function crew(run, route, rnd) {
  const [cx, cz] = place(route.arena.along, route.arena.across), a0 = Math.atan2(cz - run.ship.z, cx - run.ship.x);
  for (let i = 0; i < BOSS.crew + run.boss.stage; i++) { if (run.foes.length >= run.limit) return; const a = a0 + (i - 2) * .22 + (rnd() - .5) * .1, r = route.arena.r + 4, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (len(x - run.ship.x, z - run.ship.z) > 30) run.foes.push(foe(run, 'longboat', x, z, a + Math.PI, LONGBOAT.hp * 3, 'sail', { v: LONGBOAT.speed })); }
}
