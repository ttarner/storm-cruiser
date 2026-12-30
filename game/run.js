// The voyage: one plain object and the step that moves it on by a fixed 1/60 s. No drawing and no clock of its own,
// so the same seed and inputs always give the same voyage. Shapes and events: docs/design/voyage-code.md.
import { ROUTE, alongOf } from './route.js';
import { STORM, stormStep } from './storm.js';
import { enemiesStep } from './enemies.js';
import { SPELLS, cast, spellsStep } from './spells.js';

export const STEP = 1 / 60;
export const HULL = 100, DODGE = { cool: 4, safe: .3 }, ROCKS = { harm: 8, clear: 2 }, RING = { stay: 3, repair: 40 };

export const makeRnd = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// limit: most foes alive at once. spells: the slots to start with, for tests.
export const newRun = (seed, { limit = 40, spells = ['wave', 'shield'], route = ROUTE } = {}) => ({
  v: 1, seed, t: 0, phase: 'sailing',
  ship: { x: route.start.x, z: route.start.z, h: route.start.h, vx: 0, vz: 0, u: 0 }, along: alongOf(route.start.x, route.start.z), storm: STORM.from,
  hull: HULL, hullMax: HULL, inStorm: false, cause: '',
  dodge: { cool: 0, safe: 0 }, shield: { hp: 0, left: 0 }, shot: { cool: 0 },
  spells: spells.map(id => ({ id, cool: 0 })),
  foes: [], shots: [], waves: [],
  islands: route.islands.map(i => ({ id: i.id, stay: 0, done: false })), visited: [], offer: null,
  events: [],
  limit, next: { id: 1, group: route.longboats.first, tentacle: 0 }, rocks: 0,            // what comes next; seconds clear of the ground still needed before it hurts again
});

// Takes hull. False when the blow does not land, during a dodge. The storm ignores both dodge and shield: it is weather, not a blow.
// `amount` in the event is the hull lost, so 0 when the shield took it all. The storm drains every step, so it tells of each whole point.
function hurt(run, by, amount, at) {
  if (by === 'storm') { const was = Math.ceil(run.hull); lose(run, by, amount); if (Math.ceil(run.hull) < was) run.events.push({ type: 'hurt', by, amount: 1 }); return true; }
  if (run.dodge.safe > 0) return false;
  const s = run.shield;
  if (s.left > 0) { const a = Math.min(s.hp, amount); s.hp -= a; amount -= a; if (s.hp <= 0) { s.left = 0; run.events.push({ type: 'shieldBroke' }); } }
  lose(run, by, amount); const e = { type: 'hurt', by, amount }; if (at) { e.x = at.x; e.z = at.z; } run.events.push(e); return true;
}
function lose(run, by, amount) { if (run.hull <= 0) return; run.hull -= amount; if (run.hull <= 1e-6) { run.hull = 0; run.cause = by; } }

const tick = (o, k, dt) => { if (o[k] > 0 && (o[k] -= dt) < 1e-9) o[k] = 0; };

function rings(run, dt, route) {
  for (let i = 0; i < run.islands.length; i++) {
    const s = run.islands[i], r = route.islands[i]; if (s.done) continue;
    if ((run.ship.x - r.x) ** 2 + (run.ship.z - r.z) ** 2 > r.ring ** 2) { s.stay = 0; continue; }
    s.stay += dt; if (s.stay < RING.stay - 1e-9) continue;
    s.stay = RING.stay; s.done = true; run.visited.push(s.id); run.events.push({ type: 'visit', id: s.id });
    if (s.id === 'repair') { const amount = Math.min(RING.repair, run.hullMax - run.hull); run.hull += amount; run.events.push({ type: 'repair', amount }); }
    else if (!run.spells.some(q => q.id === 'lightning')) { run.offer = 'lightning'; run.phase = 'choosing'; run.events.push({ type: 'offer' }); return; }
  }
}

function choose(run, pick) {
  if (pick !== 'keep' && !run.spells[pick]) return;
  if (pick !== 'keep') { run.spells[pick] = { id: run.offer, cool: 0 }; run.events.push({ type: 'taken', id: run.offer }); }
  run.offer = null; run.phase = 'sailing';
}

export function runStep(run, input, dt, rnd, route = ROUTE) {
  run.events.length = 0;
  if (run.phase === 'choosing' && input.pick != null) choose(run, input.pick);            // the sea moves again from the next step
  else if (run.phase === 'sailing') sail(run, input, dt, rnd, route);
  return run;
}

function sail(run, input, dt, rnd, route) {
  const s = run.ship; s.x = input.x; s.z = input.z; s.h = input.h; s.vx = input.vx; s.vz = input.vz; s.u = input.u;
  run.t += dt; run.along = alongOf(s.x, s.z);
  tick(run.dodge, 'cool', dt); tick(run.dodge, 'safe', dt); tick(run.shot, 'cool', dt); for (let i = 0; i < run.spells.length; i++) tick(run.spells[i], 'cool', dt);
  if (input.dodge && run.dodge.cool <= 0) { run.dodge.cool = DODGE.cool; run.dodge.safe = DODGE.safe; run.events.push({ type: 'dodge', side: input.dodge }); }
  spellsStep(run, dt, route);
  if (input.cast >= 0) cast(run, input.cast);
  enemiesStep(run, dt, rnd, route, hurt);
  if (!input.aground) tick(run, 'rocks', dt); else if (run.rocks > 0) run.rocks = ROCKS.clear; else if (hurt(run, 'rocks', ROCKS.harm)) run.rocks = ROCKS.clear;
  stormStep(run, dt, route, hurt);
  // Over the line counts, even with the last of the hull gone in the same step: whoever gets there has got there.
  if (run.along >= route.length) { run.phase = 'won'; run.cause = ''; run.events.push({ type: 'won' }); }
  else if (run.hull <= 0) { run.phase = 'sunk'; run.events.push({ type: 'lost', cause: run.cause }); }
  else rings(run, dt, route);
}
