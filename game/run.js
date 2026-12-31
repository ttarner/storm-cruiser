// The voyage: one plain object and the step that moves it on by a fixed 1/60 s. No drawing and no clock of its own,
// so the same seed and inputs always give the same voyage. Shapes and events: docs/design/voyage-code.md.
import { makeRoute, alongOf } from './route.js';
import { STORM, stormStep } from './storm.js';
import { enemiesStep, DODGE_BLAST, blast } from './enemies.js';
import { cast, spellsStep } from './spells.js';
import { bossStart } from './boss.js';
import { islandsStep, levelUp, choose } from './growth.js';

export { RING } from './growth.js';
export const STEP = 1 / 60;
export const HULL = 100, DODGE = { cool: 4, safe: .3 }, ROCKS = { harm: 8, clear: 2 };
export const dodgeCool = run => DODGE.cool - (run.up.nimble || 0);

export const makeRnd = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const routeOf = seed => makeRoute(makeRnd(seed ^ 0x5EA));

// limit: most foes alive at once. spells: the slots to start with; an empty one is null
export const newRun = (seed, route = routeOf(seed), { limit = 40, spells = ['wave', null] } = {}) => ({
  v: 2, seed, t: 0, phase: 'sailing',
  ship: { x: route.start.x, z: route.start.z, h: route.start.h, vx: 0, vz: 0, u: 0 }, along: alongOf(route.start.x, route.start.z), storm: STORM.from,
  hull: HULL, hullMax: HULL, inStorm: false, cause: '',
  dodge: { cool: 0, safe: 0 }, shield: { hp: 0, left: 0 }, burst: false, fog: { left: 0 }, wind: { left: 0 }, shot: { cool: 0 },
  spells: spells.map(id => id && { id, cool: 0, max: 1 }),
  xp: 0, level: 1, due: 0, up: {}, shards: 0, sunk: {},                                  // due: levels reached whose cards are still to come
  foes: [], shots: [], waves: [], balls: [], loot: route.loot.map(({ id, kind, x, z }) => ({ id, kind, x, z })),
  islands: route.islands.map(({ id, kind }) => ({ id, kind, stay: 0, done: false })), visited: [], offer: null, boss: null,
  events: [],
  limit, next: { id: 1, group: 14, tentacle: 0, galleon: 0 }, rocks: 0,                  // what comes next; seconds clear of the ground still needed before it hurts again
});

// Takes hull. False when the blow does not land, during a dodge. The storm ignores both dodge and shield: it is weather, not a blow.
// `amount` in the event is the hull lost, so 0 when the shield took it all. The storm drains every step, so it tells of each whole point.
function hurt(run, by, amount, at) {
  if (by === 'storm') { const was = Math.ceil(run.hull); lose(run, by, amount); if (Math.ceil(run.hull) < was) run.events.push({ type: 'hurt', by, amount: 1 }); return true; }
  if (run.dodge.safe > 0) return false;
  if (run.wind.left > 0 && !run.up.steady) amount *= 1.25; if (run.up.hourglass) amount *= 1.2;
  const s = run.shield;
  if (s.left > 0) { const a = Math.min(s.hp, amount); s.hp -= a; amount -= a; if (s.hp <= 0) { s.left = 0; run.events.push({ type: 'shieldBroke' }); run.burst = !!run.up.burst; } }
  lose(run, by, amount); const e = { type: 'hurt', by, amount }; if (at) { e.x = at.x; e.z = at.z; } run.events.push(e); return true;
}
function lose(run, by, amount) { if (run.hull <= 0) return; run.hull -= amount; if (run.hull <= 1e-6) { run.hull = 0; run.cause = by; } }

const tick = (o, k, dt) => { if (o[k] > 0 && (o[k] -= dt) < 1e-9) o[k] = 0; };

export function runStep(run, input, dt, rnd, route) {
  run.events.length = 0;
  if (run.phase === 'choosing') { if (input.pick != null) choose(run, input.pick, rnd); }             // the sea moves again from the next step
  else if (run.phase === 'sailing') sail(run, input, dt, rnd, route);
  return run;
}

function sail(run, input, dt, rnd, route) {
  const s = run.ship; s.x = input.x; s.z = input.z; s.h = input.h; s.vx = input.vx; s.vz = input.vz; s.u = input.u;
  run.t += dt; run.along = alongOf(s.x, s.z);
  tick(run.dodge, 'cool', dt); tick(run.dodge, 'safe', dt); tick(run.shot, 'cool', dt); tick(run.fog, 'left', dt); tick(run.wind, 'left', dt); for (const q of run.spells) if (q) tick(q, 'cool', dt);
  if (input.dodge && run.dodge.cool <= 0) { run.dodge.cool = dodgeCool(run); run.dodge.safe = DODGE.safe; run.events.push({ type: 'dodge', side: input.dodge }); if (run.up.wakeful) blast(run, DODGE_BLAST.dodge); }
  if (!run.boss && run.along >= route.length) bossStart(run, route);
  spellsStep(run, dt, route);
  if (input.cast >= 0) cast(run, input.cast);
  enemiesStep(run, dt, rnd, route, hurt);
  if (!input.aground) tick(run, 'rocks', dt); else if (run.rocks > 0) run.rocks = ROCKS.clear; else if (hurt(run, 'rocks', ROCKS.harm)) run.rocks = ROCKS.clear;
  if (run.burst) { run.burst = false; blast(run, DODGE_BLAST.shield); }                  // not at the moment of the blow, while the foes are being counted
  stormStep(run, dt, route, hurt);
  // Sinking the ghost ship counts, even with the last of the hull gone in the same step
  if (run.boss?.sunk) { run.phase = 'won'; run.cause = ''; run.events.push({ type: 'won' }); }
  else if (run.hull <= 0) { run.phase = 'sunk'; run.events.push({ type: 'lost', cause: run.cause }); }
  else { islandsStep(run, dt, route, rnd); if (run.due > 0 && run.phase === 'sailing') levelUp(run, rnd); }
}
