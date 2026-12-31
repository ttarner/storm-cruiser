// The tide witch, the leviathan and the storm itself. The ghost ship is in boss.js. Each has three stages, at two thirds and one third of its hull, and shows every blow before it lands. Pure rules, no drawing.
import { place } from './route.js';
import { foe, fire, toKeel, leadAt, onLand, LONGBOAT, BALL, SHIP } from './enemies.js';
import { mark } from './sea.js';
import { newPack, newRammer } from './hunters.js';

// tides: seconds between walls of water; fans: how many at once; flow: how fast the water runs round her island, and for how long before it turns; ring: seconds between rings of shot, from the second stage on
export const WITCH = { hp: 4300, r: 7, tides: [6.2, 5.4, 5.2], fans: [1, 3, 5], tide: { aim: 1.3, long: 82, half: 11, speed: 13, harm: 12 }, flow: [2.2, 2.7, 3.2], turn: [14, 11, 9], warn: 1.6, ring: 10, balls: 20, shot: 4, jaws: { every: 6, r: 7, aim: 1.3, harm: 10 } };
// half: half its length above the water; down: how long it stays below; up: and above; off: how far from the ship it comes up; tail: the road its tail falls on; gape: how it draws the ship in, and bites
export const LEVIATHAN = { hp: 4900, r: 11, half: 21, wide: 4.6, head: 17, down: [3.4, 2.9, 2.4], up: [11, 11.5, 12], off: 27, rise: { aim: 1.6, r: 15, harm: 20 }, tail: { aim: 1.3, long: 58, half: 5.5, harm: 18 }, gape: { aim: 2.4, r: 13, harm: 24, pull: 6 }, rest: [1.7, 1.2, .9], brush: 10, sink: 1.4, turn: .22, speed: .3 };
export const FACE = { hp: 1800, r: 14, come: 1.5, gone: 1.7, stay: [15, 14, 13], rest: [2.6, 2.3, 2], bolt: { n: [2, 3, 3], r: 6.5, aim: 1.25, harm: 9 }, fan: { aim: 1.1, balls: [5, 7, 9], apart: 2.5, wide: .075, harm: 4 }, tide: { aim: 1.4, long: 150, half: 13, speed: 14, harm: 13 }, gust: { speed: 3.6, time: 3.5 }, tight: [0, 6, 14] };
const MOST = { witch: WITCH.hp, leviathan: LEVIATHAN.hp, face: FACE.hp };
const len = (a, b) => Math.sqrt(a * a + b * b), turned = a => Math.atan2(Math.sin(a), Math.cos(a)), centre = route => place(route.arena.along, route.arena.across);

export function giantStart(run, route) {
  const kind = route.boss, a = route.arena, [cx, cz] = centre(route), hp = MOST[kind]; run.boss = { kind, t: 0, wall: a.r + 60, sunk: false, stage: 0, hp, most: hp, flow: 0, turn: 0, at: -Math.PI / 2, tight: 0 };
  if (kind === 'witch') { run.boss.turn = 6; run.foes.push(foe(run, 'witch', cx, cz, Math.PI / 2, hp, 'rule', { r: WITCH.r, gun: 3.5, ring: 8, jaws: 5, n: 0 })); }
  else if (kind === 'leviathan') run.foes.push(foe(run, 'leviathan', cx, cz - 30, Math.PI / 2, hp, 'shadow', { r: LEVIATHAN.r, gun: 0, n: 0, dir: 0 }));
  else { const f = foe(run, 'face', cx, cz - run.boss.wall, Math.PI / 2, hp, 'gone', { r: FACE.r, gun: 2, n: 0, dir: 0, harm: FACE.fan.harm, by: 'face' }); f.t = FACE.gone - 1.2; run.foes.push(f); }
  run.events.push({ type: 'boss', kind });
}
// true in the step in which a new stage begins
function staged(run, f) {
  const b = run.boss; b.hp = f.hp; const stage = f.hp > b.most * 2 / 3 ? 0 : f.hp > b.most / 3 ? 1 : 2; if (stage <= b.stage) return false;
  b.stage = stage; run.events.push({ type: 'stage', stage }); return true;
}
const blind = (run, f) => run.fog.left > 0 || f.still > 0;
// a place in the arena opposite the ship, just inside the storm
function away(run, route, off, r = route.arena.r - 6) { const [cx, cz] = centre(route), a = Math.atan2(cz - run.ship.z, cx - run.ship.x) + off; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; }
const boats = (run, route, n) => { for (let i = 0; i < n && run.foes.length < run.limit; i++) { const [x, z] = away(run, route, (i - n / 2) * .2, route.arena.r + 3); if (len(x - run.ship.x, z - run.ship.z) > 30) run.foes.push(foe(run, 'longboat', x, z, Math.atan2(run.ship.z - z, run.ship.x - x), LONGBOAT.hp * 3, 'sail', { v: LONGBOAT.speed })); } };
// shot all round, with two gaps, one of them towards f.dir
function ring(run, f, n, harm, by) { for (let i = 0; i < n; i++) { if (i % (n / 2) < 3) continue; const a = f.dir + (i - 1) / n * Math.PI * 2, v = BALL.speed * .65; run.balls.push({ x: f.x + Math.cos(a) * 16, z: f.z + Math.sin(a) * 16, vx: Math.cos(a) * v, vz: Math.sin(a) * v, left: 9, harm, by }); } run.events.push({ type: 'broadside', x: f.x, z: f.z }); }

// She stands still, and everything round her moves. Shot is thrown over her own rocks
export function witch(run, i, dt, route, hurt, rnd) {
  const f = run.foes[i], s = run.ship, b = run.boss, W = WITCH, bear = Math.atan2(s.z - f.z, s.x - f.x), dark = blind(run, f);
  if (staged(run, f)) { const [x, z] = away(run, route, 0); newPack(run, x, z, 3); f.gun = Math.max(f.gun, 2.5); }
  f.h += turned(bear - f.h) * Math.min(1, dt * 2); f.state = run.marks.some(m => m.by === 'witch') ? 'cast' : 'rule';
  const was = b.turn; b.turn -= dt; const next = (b.flow > 0 ? -1 : 1) * W.flow[b.stage];
  if (was > W.warn && b.turn <= W.warn) run.events.push({ type: 'turning', flow: next }); if (b.turn <= 0) { b.flow = next; b.turn = W.turn[b.stage]; run.events.push({ type: 'turned', flow: next }); }
  if (dark) { f.gun = Math.max(f.gun, .8); return; }
  if ((f.gun -= dt) <= 0) {
    f.gun = W.tides[b.stage]; const n = W.fans[b.stage], T = W.tide, to = leadAt(run, f, .7, T.speed), step = n < 4 ? .62 : Math.PI * 2 / n;
    for (let k = 0; k < n; k++) { const h = to + (k - (n >> 1)) * step; mark(run, 'tide', f.x + Math.cos(h) * 15, f.z + Math.sin(h) * 15, { h, long: T.long, half: T.half, speed: T.speed, aim: T.aim + .12 * Math.abs(k - (n >> 1)), harm: T.harm, by: 'witch' }); }
  }
  if (b.stage && (f.ring -= dt) <= 0) { f.ring = W.ring; f.dir = bear + (rnd() - .5) * .9; ring(run, f, W.balls, W.shot, 'witch'); }
  if (b.stage > 1 && (f.jaws -= dt) <= 0) { f.jaws = W.jaws.every; const J = W.jaws; mark(run, 'jaws', s.x + s.vx * J.aim, s.z + s.vz * J.aim, { r: J.r, aim: J.aim, harm: J.harm, by: 'witch' }); }
}

// It can be struck only above the water, and there it is always about to do something
export function leviathan(run, i, dt, route, hurt, rnd) {
  const f = run.foes[i], s = run.ship, b = run.boss, L = LEVIATHAN, V = route.vref, [cx, cz] = centre(route), up = f.state === 'up' || f.state === 'gape' || f.state === 'tail'; f.gun -= dt; f.v = 0;
  const under = () => { f.state = 'sink'; f.t = 0; b.pull = null; run.events.push({ type: 'dive', id: f.id, kind: 'leviathan' }); };
  if (staged(run, f)) { if (up) under(); boats(run, route, 3 + b.stage); if (b.stage > 1) { const [x, z] = away(run, route, .5); newPack(run, x, z, 3); } }
  if (f.state === 'shadow') {
    // it lies across the way she is going, on the side with more room
    const to = Math.atan2(s.vz, s.vx), inward = -Math.sin(to) * (cx - s.x) + Math.cos(to) * (cz - s.z) > 0 ? 1 : -1; let tx = s.x + s.vx * 2 - Math.sin(to) * inward * L.off, tz = s.z + s.vz * 2 + Math.cos(to) * inward * L.off;
    const out = len(tx - cx, tz - cz), most = route.arena.r - 26; if (out > most) { tx = cx + (tx - cx) / out * most; tz = cz + (tz - cz) / out * most; }
    const dx = tx - f.x, dz = tz - f.z, d = len(dx, dz) || 1; f.v = Math.min(2.8, d / V); f.x += dx / d * f.v * V * dt; f.z += dz / d * f.v * V * dt; if (d > 4) f.h += turned(Math.atan2(dz, dx) - f.h) * Math.min(1, dt * 1.6);
    if (f.t > L.down[b.stage] && d < 14 && len(f.x - s.x, f.z - s.z) > L.rise.r + 6 || f.t > L.down[b.stage] + 5) { f.state = 'rise'; f.t = 0; f.h = to + (rnd() - .5) * .7; const R = L.rise; for (const a of [-14, 0, 14]) mark(run, 'jaws', f.x + Math.cos(f.h) * a, f.z + Math.sin(f.h) * a, { r: R.r * (a ? .75 : 1), aim: R.aim, harm: a ? 0 : R.harm, by: 'leviathan' }); }
  } else if (f.state === 'rise') { if (f.t >= L.rise.aim) { f.state = 'up'; f.t = f.age = 0; f.gun = 1.3; run.events.push({ type: 'rise', id: f.id, kind: 'leviathan' }); } }
  else if (up) {
    f.age += dt; const dark = blind(run, f), hx = f.x + Math.cos(f.h) * L.head, hz = f.z + Math.sin(f.h) * L.head;
    if (f.state === 'up') {
      f.v = f.still > 0 ? 0 : L.speed; f.h += Math.max(-L.turn * dt, Math.min(L.turn * dt, turned(Math.atan2(s.z - f.z, s.x - f.x) - f.h))); f.x += Math.cos(f.h) * f.v * V * dt; f.z += Math.sin(f.h) * f.v * V * dt;
      if (f.age > L.up[b.stage]) under();
      else if (f.gun <= 0 && !dark && f.age < L.up[b.stage] - 2) {
        if (f.n++ % 2 === 0) { const T = L.tail, x = f.x - Math.cos(f.h) * 15, z = f.z - Math.sin(f.h) * 15; f.dir = Math.atan2(s.z + s.vz * T.aim * .8 - z, s.x + s.vx * T.aim * .8 - x); for (let k = 0; k <= (b.stage > 1 ? 1 : 0); k++) mark(run, 'tail', x, z, { h: f.dir + k * (rnd() < .5 ? .5 : -.5), long: T.long, half: T.half, aim: T.aim + k * .7, harm: T.harm, by: 'leviathan' }); f.state = 'tail'; f.t = 0; }
        else { const G = L.gape; f.state = 'gape'; f.t = 0; b.pull = { x: hx, z: hz, v: G.pull }; mark(run, 'jaws', hx, hz, { r: G.r, aim: G.aim, harm: G.harm, by: 'leviathan' }); run.events.push({ type: 'gape', x: hx, z: hz }); }
      }
    } else if (f.state === 'gape' && f.t >= L.gape.aim || f.state === 'tail' && !run.marks.some(m => m.kind === 'tail')) { f.state = 'up'; f.t = 0; b.pull = null; f.gun = L.rest[b.stage]; }
    let near = 1e9; for (const a of [-1, -.6, -.2, .2, .6, 1]) near = Math.min(near, toKeel(s, f.x + Math.cos(f.h) * a * L.half, f.z + Math.sin(f.h) * a * L.half));
    if (near < L.wide + SHIP.beam) { if (f.arm <= 0 && hurt(run, 'leviathan', L.brush, f)) f.arm = 1.4; else if (f.arm > 0) f.arm = Math.max(f.arm, .5); } else if (f.arm > 0) f.arm -= dt;
  } else if (f.t >= L.sink) { f.state = 'shadow'; f.t = 0; f.arm = 0; }
}

// The storm has come round her on every side; now it looks at her. The wall is where it lives: there is nothing to run into, only the storm's own harm
export function face(run, i, dt, route, hurt, rnd) {
  const f = run.foes[i], s = run.ship, b = run.boss, F = FACE, [cx, cz] = centre(route), g = b.stage, dark = blind(run, f);
  if (staged(run, f)) { b.tight = F.tight[b.stage]; const [x, z] = away(run, route, .3); if (b.stage === 1) { newPack(run, x, z, 3); boats(run, route, 4); } else { newRammer(run, x, z, 3); boats(run, route, 5); } }
  const R = b.wall + 6; f.x = cx + Math.cos(b.at) * R; f.z = cz + Math.sin(b.at) * R; f.h = b.at + Math.PI; f.v = 0;
  if (b.gust && (b.gust.left -= dt) <= 0) { b.gust = null; run.events.push({ type: 'current', push: 0 }); }
  if (f.state === 'gone') { if (f.t >= F.gone && run.boss.t > 3) { b.at += f.n ? (rnd() < .5 ? -1 : 1) * (1.1 + rnd() * 1.6) : 0; f.state = 'come'; f.t = 0; run.events.push({ type: 'come' }); } }
  else if (f.state === 'come') { if (f.t >= F.come) { f.state = 'stare'; f.t = f.age = 0; f.gun = .9; } }
  else {
    f.age += dt;
    if (f.state === 'aim') { if (dark) { f.state = 'stare'; f.t = 0; } else if (f.t >= F.fan.aim) { fire(run, f, f.dir, F.fan.balls[g], F.fan.apart, F.fan.wide); f.state = 'stare'; f.t = 0; f.gun = F.rest[g]; } }
    else if (f.state === 'cast') { if (f.t > 1.3) { f.state = 'stare'; f.t = 0; } }
    else if (f.age > F.stay[g]) { f.state = 'gone'; f.t = 0; run.events.push({ type: 'gone' }); }
    else if ((f.gun -= dt) <= 0) {
      f.gun = F.rest[g]; const what = ['bolt', 'fan', 'tide', 'bolt', 'gust'][f.n++ % 5]; f.t = 0; f.state = 'cast'; if (dark && what !== 'bolt') return void (f.state = 'stare');
      if (what === 'fan') { f.state = 'aim'; f.dir = leadAt(run, f, .6, BALL.speed); run.events.push({ type: 'aim', id: f.id }); }
      else if (what === 'tide') { const T = F.tide, h = leadAt(run, f, .6, T.speed); mark(run, 'tide', f.x + Math.cos(h) * 12, f.z + Math.sin(h) * 12, { h, long: T.long, half: T.half, speed: T.speed, aim: T.aim, harm: T.harm, by: 'face' }); }
      else if (what === 'gust') { const h = b.at + Math.PI + (rnd() - .5); b.gust = { x: Math.cos(h) * F.gust.speed, z: Math.sin(h) * F.gust.speed, left: F.gust.time }; run.events.push({ type: 'current', push: F.gust.speed }); }
      else bolts(run, F.bolt, g, rnd);
    }
    return;
  }
  // with its face gone it still strikes
  if (g && (f.gun -= dt) <= 0) { f.gun = 1.9; bolts(run, F.bolt, 0, rnd); }
}
// where she will be, and round about
function bolts(run, B, stage, rnd) { const s = run.ship; for (let k = 0; k < B.n[stage]; k++) { const a = rnd() * Math.PI * 2, off = k ? 9 + rnd() * 12 : 0, t = B.aim + k * .28; mark(run, 'bolt', s.x + s.vx * t * .9 + Math.cos(a) * off, s.z + s.vz * t * .9 + Math.sin(a) * off, { r: B.r, aim: t, harm: B.harm, by: 'face' }); } }
