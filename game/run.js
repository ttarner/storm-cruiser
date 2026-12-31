// The voyage: one plain object and the step that moves it on by a fixed 1/60 s. No drawing and no clock of its own,
// so the same seed and inputs always give the same voyage. Shapes and events: docs/design/voyage-code.md.
import { makeRoute, alongOf } from './route.js';
import { STORM, stormStep } from './storm.js';
import { enemiesStep, DODGE_BLAST, blast, SHIPS } from './enemies.js';
import { seaStep } from './sea.js';
import { cast, spellsStep } from './spells.js';
import { bossStart } from './boss.js';
import { islandsStep, levelUp, choose, RARE } from './growth.js';

export { RING } from './growth.js';
export { SHIPS } from './enemies.js';
export { mend } from './route.js';
export const STEP = 1 / 60;
export const ROCKS = { harm: 8, clear: 2 };
export const PLANK = 5;                                                                  // hull for each plank bought in the harbour; for the bolts see BOLT in spells.js
export const dodgeCool = run => SHIPS[run.craft].cool - (run.up.nimble || 0);

export const makeRnd = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const routeOf = (seed, { light = false, id = 'shoals' } = {}) => makeRoute(makeRnd(seed ^ 0x5EA), { light, id });

const whole = (n, most) => Math.min(most, Math.max(0, Math.floor(+n || 0)));
// limit: most foes alive at once. spells: the slots to start with; an empty one is null. craft, planks, bolts, know: what the harbour gave; anything it cannot have given is left out
export const newRun = (seed, route = routeOf(seed), { limit = 40, spells = ['wave', null], craft = 'yacht', planks = 0, bolts = 0, know = [] } = {}) => ({
  v: 4, seed, route: route.id || 'shoals', t: 0, phase: 'sailing',
  ship: { x: route.start.x, z: route.start.z, h: route.start.h, vx: 0, vz: 0, u: 0 }, along: alongOf(route.start.x, route.start.z), storm: STORM.from,
  craft: SHIPS[craft] ? craft : 'yacht', planks: whole(planks, 3), bolts: whole(bolts, 2), know: RARE.filter(id => know.includes(id)),
  hull: (SHIPS[craft] || SHIPS.yacht).hull + PLANK * whole(planks, 3), hullMax: (SHIPS[craft] || SHIPS.yacht).hull + PLANK * whole(planks, 3), inStorm: false, cause: '',
  dodge: { cool: 0, safe: 0 }, shield: { hp: 0, left: 0 }, burst: false, fog: { left: 0 }, wind: { left: 0 }, shot: { cool: 0, on: 0, two: 0 },                                // on, two: the foes the last bolts went to
  phantom: { left: 0, ram: 0, x: 0, z: 0, h: 0, side: 1, cool: 0, guard: false },          // ram: seconds left of its last charge
  spells: spells.map(id => id && { id, cool: 0, max: 1 }),
  xp: 0, level: 1, due: 0, up: {}, shards: 0, sunk: {},                                  // due: levels reached whose cards are still to come
  foes: [], shots: [], waves: [], whirls: [], balls: [], marks: [], tides: [], current: { x: 0, z: 0 }, band: 0, loot: route.loot.map(({ id, kind, x, z }) => ({ id, kind, x, z })),
  islands: route.islands.map(({ id, kind }) => ({ id, kind, stay: 0, done: false })), visited: [], track: [], offer: null, boss: null,
  events: [],
  limit, next: { id: 1, group: 14, tentacle: 0, galleon: 0, rammer: 0, pack: 0, serpent: 0 }, rocks: 0,                  // what comes next; seconds clear of the ground still needed before it hurts again
});

// Takes hull. False when the blow does not land, during a dodge. The storm ignores both dodge and shield: it is weather, not a blow.
// `amount` in the event is the hull lost, so 0 when the shield took it all. The storm drains every step, so it tells of each whole point.
function hurt(run, by, amount, at) {
  if (by === 'storm') { const was = Math.ceil(run.hull); lose(run, by, amount); if (Math.ceil(run.hull) < was) run.events.push({ type: 'hurt', by, amount: 1 }); return true; }
  if (run.dodge.safe > 0) return false;
  if (run.wind.left > 0 && !run.up.steady) amount *= 1.25; if (run.up.hourglass) amount *= 1.2;
  const s = run.shield;
  if (s.left > 0) { const a = Math.min(s.hp, amount); s.hp -= a; amount -= a; if (s.hp <= 0) { s.left = 0; run.events.push({ type: 'shieldBroke' }); run.burst = !!run.up.burst; } }
  else if (run.phantom.guard && run.phantom.left > 0) { run.phantom.guard = false; amount = 0; run.events.push({ type: 'guard', x: run.phantom.x, z: run.phantom.z }); }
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

// where she went, for the last page: a point every 60 m
function mark(run, route) { const k = run.track ??= [], x = Math.round(run.ship.x - route.start.x), a = Math.round(run.along), l = k.at(-1); if (!l || Math.hypot(a - l[0], x - l[1]) >= 60) k.push([a, x]); }

function sail(run, input, dt, rnd, route) {
  const s = run.ship; s.x = input.x; s.z = input.z; s.h = input.h; s.vx = input.vx; s.vz = input.vz; s.u = input.u;
  run.t += dt; run.along = alongOf(s.x, s.z); if (!run.boss) mark(run, route);
  tick(run.dodge, 'cool', dt); tick(run.dodge, 'safe', dt); tick(run.shot, 'cool', dt); tick(run.fog, 'left', dt); tick(run.wind, 'left', dt); for (const q of run.spells) if (q) tick(q, 'cool', dt);
  if (input.dodge && run.dodge.cool <= 0) { run.dodge.cool = dodgeCool(run); run.dodge.safe = SHIPS[run.craft].safe; run.events.push({ type: 'dodge', side: input.dodge }); if (run.up.wakeful) blast(run, DODGE_BLAST.dodge); }
  if (!run.boss && run.along >= route.length) bossStart(run, route);
  spellsStep(run, dt, route);
  if (input.cast >= 0) cast(run, input.cast);
  enemiesStep(run, dt, rnd, route, hurt);
  seaStep(run, dt, route, hurt);
  if (!input.aground) tick(run, 'rocks', dt); else if (run.rocks > 0) run.rocks = ROCKS.clear; else if (hurt(run, 'rocks', ROCKS.harm)) run.rocks = ROCKS.clear;
  if (run.burst) { run.burst = false; blast(run, DODGE_BLAST.shield); }                  // not at the moment of the blow, while the foes are being counted
  stormStep(run, dt, route, hurt);
  // Sinking the last enemy counts, even with the last of the hull gone in the same step
  if (run.boss?.sunk) { run.phase = 'won'; run.cause = ''; run.shards += route.bounty || 0; run.events.push({ type: 'won' }); }
  else if (run.hull <= 0) { run.phase = 'sunk'; run.events.push({ type: 'lost', cause: run.cause }); }
  else { islandsStep(run, dt, route, rnd); if (run.due > 0 && run.phase === 'sailing') levelUp(run, rnd); }
}
