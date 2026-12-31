// The route of a voyage, made from a seed: data and small pure helpers, nothing else. Checked by tools/route.js.
// along = metres from the start towards the goal, across = metres to the right of the lane as seen on screen. x, z are the world's.
export const ROUTE = {
  start: { x: 36, z: 640, h: -Math.PI / 2 },
  length: 3780, vref: 7,                                                     // vref: metres a second towards the goal, so nine minutes of sailing
  half: 210,                                                                 // the corridor is this wide on each side of the lane
  arena: { along: 3875, across: 0, r: 95 },                                  // where the ghost ship waits: its near edge is the end of the route
  // how thick the danger is on each part of the way: longboats every so many seconds, in groups of size. to: share of the length
  parts: [
    { to: .10, every: 22, size: [3, 5] }, { to: .30, every: 16, size: [5, 7] }, { to: .45, every: 15, size: [6, 9] },
    { to: .53, every: 0, size: [0, 0] },                                     // the quiet stretch, with a choice between two islands
    { to: .72, every: 14, size: [8, 11] }, { to: .87, every: 12, size: [9, 12] }, { to: .94, every: 17, size: [5, 7] }, { to: 1, every: 0, size: [0, 0] },
  ],
};
// The four routes. boss: who waits at the end; sky: the weather it starts with and turns to; face: how much of a face the storm behind shows; bounty: shards on top for winning; foes: how much the hull of enemies grows
// boats: how many of the longboats come; pace: how fast the storm follows, slower where there is more to steer round. The first route is the one of old, number for number
export const ROUTES = {
  shoals: { id: 'shoals', boss: 'ghost', face: 0, bounty: 0, foes: 2.8, boats: 1, after: [] },
  tides: { id: 'tides', boss: 'witch', face: 1, bounty: 15, foes: 2.8, boats: .85, after: ['shoals'], galleons: [0, 2, 4, 6], rammers: [.13, .21, .33, .42, .59, .66, .74, .82, .90], packs: [.17, .39, .61, .79], currents: 5, pace: .93 },
  deep: { id: 'deep', boss: 'leviathan', face: 2, bounty: 25, foes: 2.8, boats: .7, after: ['shoals'], galleons: [1, 3, 5], rammers: [.28, .43, .64, .82], packs: [.12, .32, .57, .70, .86], serpents: [.18, .37, .60, .75, .90], pace: .97 },
  eye: { id: 'eye', boss: 'face', face: 3, bounty: 40, foes: 2.8, boats: .8, after: ['tides', 'deep'], galleons: [0, 2, 4, 5], rammers: [.12, .22, .34, .58, .68, .80, .90], packs: [.18, .39, .62, .77], serpents: [.28, .43, .73, .86], currents: 3, pace: .93 },
};
export const alongOf = (x, z) => ROUTE.start.z - z;
export const acrossOf = (x, z) => x - ROUTE.start.x;
export const place = (along, across) => [ROUTE.start.x + across, ROUTE.start.z - along];
// later enemies stand more: their hull is multiplied by this
export const toughAt = (route, along) => 1 + (route.foes ?? 2.8) * Math.min(1, Math.max(0, along / route.length));
export const partAt = (route, along) => { const p = route.parts, s = along / route.length; let i = 0; while (i < p.length - 1 && s >= p[i].to) i++; return p[i]; };

// What lies round an island of size r in the terrain: no land beyond r * 1.375, and depth for the keel 20 m further out
export const shoreOf = r => r * 1.375, deepOf = r => r * 1.375 + 20;
const ringOf = r => Math.ceil(r * 1.25 + 27), far = (a, b) => Math.hypot(a.along - b.along, a.across - b.across);

const SLOTS = [.09, .23, .37, .49, .65, .81];                                // where special islands lie, as shares of the length; the fourth is a choice between two
const LANE = 14;                                                             // half the width of the straight way that is always free and deep

// light: one of the islands is a lighthouse. Everything else about the route stays as the seed made it
export function makeRoute(rnd, { light = false, id = 'shoals' } = {}) {
  const L = ROUTE.length, between = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)], islands = [], obstacles = [], tentacles = [], loot = [];
  const put = (list, o) => { const [x, z] = place(o.along, o.across); list.push({ ...o, x, z }); return o; };

  // special islands. A shipyard comes in each half; one cursed island; a merchant most of the time, once there can be something to trade; the rest hold shards
  const kinds = ['shards', null, null, null, null, null], yard = pick([1, 2]), yard2 = pick([4, 5]); kinds[yard] = kinds[yard2] = 'yard';
  const other = [2, 4, 5].filter(i => !kinds[i]); if (rnd() < .8) kinds[pick(other)] = 'merchant';
  const pair = rnd() < .5 ? ['cursed', 'shards'] : ['shards', 'cursed']; for (let i = 0; i < 6; i++) if (!kinds[i] && i !== 3) kinds[i] = 'shards';
  const isle = (kind, along, side) => {
    const r = Math.round(kind === 'merchant' ? 9 : between(9, 12)), ring = ringOf(r), across = side * Math.round(ring + between(20, 85));
    const n = islands.filter(i => i.kind === kind).length + 1;
    put(islands, { id: kind + n, kind, along: Math.round(along), across, r, ring, h: kind === 'merchant' ? 0 : +between(1.5, 5).toFixed(1), seed: +between(0, 400).toFixed(1) });
  };
  let side = rnd() < .5 ? -1 : 1;
  SLOTS.forEach((s, i) => { const at = L * s + between(-90, 90); if (i === 3) { isle(pair[0], at, -1); isle(pair[1], at + between(-25, 25), 1); } else { isle(kinds[i], at, side); side = rnd() < .7 ? -side : side; } });

  // plain islands to steer round and hide behind, never on the straight way
  for (let i = 0; i < 60 && obstacles.length < 15; i++) {
    const r = Math.round(between(14, 32)), s = rnd() < .5 ? -1 : 1, o = { along: Math.round(between(150, L - 190)), across: s * Math.round(deepOf(r) + LANE + between(4, 85)), r };
    if (Math.abs(o.across) > ROUTE.half || islands.some(q => far(o, q) < deepOf(r) + q.ring + 14) || obstacles.some(q => far(o, q) < deepOf(r) + deepOf(q.r) + 14)) continue;
    put(obstacles, { ...o, h: +(rnd() < .4 ? between(.6, 3) : between(6, 16)).toFixed(1), seed: +between(0, 400).toFixed(1) });
  }

  // tentacles: the lane is never closed, and one can always be passed on either side of the straight way
  const wet = (o, gap) => !islands.some(q => far(o, q) < q.ring + 6 + gap) && !obstacles.some(q => far(o, q) < deepOf(q.r) + gap);
  for (let at = 230; at < L - 130; at += between(85, 165)) {
    if (at > L * .45 && at < L * .53) continue;
    for (let k = 0; k < 6; k++) { const o = { along: Math.round(at), across: Math.round((rnd() < .5 ? -1 : 1) * (rnd() < .6 ? between(7, 22) : between(22, 75))) }; if (wet(o, 8) && !tentacles.some(q => far(o, q) < 44)) { put(tentacles, o); break; } }
  }
  // small finds, beside the straight line
  for (let at = 110; at < L - 60; at += between(115, 190)) for (let k = 0; k < 8; k++) {
    const w = rnd(), o = { along: Math.round(at), across: Math.round((rnd() < .5 ? -1 : 1) * between(18, 62)) }; if (!wet(o, 0) || tentacles.some(q => far(o, q) < 18)) continue;
    put(loot, { ...o, id: loot.length + 1, kind: w < .5 ? 'crate' : w < .8 ? 'barrel' : 'charm' }); break;
  }
  // galleons: the first one alone, then more often; none in the quiet stretch
  const galleons = [.26, .36, .56, .63, .70, .77, .84].map(s => Math.round(L * s + between(-35, 35)));
  islands.sort((a, b) => a.along - b.along);
  if (light) { const i = pick(islands.filter((i, n) => n && i.along > L / 4 && i.along < L * 3 / 4 && (i.kind === 'shards' || i.kind === 'merchant'))); i.kind = 'light'; i.id = 'light1'; i.h ||= 2.5; }      // one is always there: the shards of the choice in the middle
  // what the later routes add comes last, so that the first one stays as each seed always made it
  const R = ROUTES[id] || ROUTES.shoals, spread = (list = []) => list.map(s => Math.round(L * s + between(-45, 45))), currents = [];
  const rammers = spread(R.rammers), packs = spread(R.packs), serpents = spread(R.serpents); let push = rnd() < .5 ? -1 : 1;
  // bands of current: across the way, never in the first stretch, and turning about each time or nearly
  for (let i = 0; i < (R.currents || 0); i++) { const from = Math.round(L * (.12 + .78 * (i + between(.05, .4)) / R.currents)); currents.push({ from, to: from + Math.round(between(150, 230)), push: +(push * between(1.7, 2.7)).toFixed(2) }); push = rnd() < .8 ? -push : push; }
  const { after, ...rest } = R; void after;
  const out = { ...ROUTE, ...rest, islands, obstacles, tentacles, loot, galleons: R.galleons ? R.galleons.map(i => galleons[i]) : galleons, rammers, packs, serpents, currents };
  if (R.boats < 1) out.parts = ROUTE.parts.map(p => ({ ...p, size: p.size.map(n => Math.round(n * R.boats)) }));
  if (R.boss === 'witch') { const [x, z] = place(ROUTE.arena.along, 0); out.rock = { x, z, ...ROCK }; }
  return out;
}
// the witch's island, in the middle of the arena
export const ROCK = { along: ROUTE.arena.along, across: 0, r: 13, h: 5, seed: 77.7 };
// everything that is land, for the terrain. A merchant floats
export const landOf = route => [...route.islands.filter(i => i.kind !== 'merchant'), ...route.obstacles, ...(route.rock ? [route.rock] : [])].map(({ x, z, r, h, seed }) => ({ x, z, r, h, seed }));
// a voyage put aside by an older version of the game, brought up to date
export function mend(run) {
  if (run?.v !== 3) return run; Object.assign(run, { v: 4, route: 'shoals', marks: [], tides: [], current: { x: 0, z: 0 }, band: 0 }); Object.assign(run.next ||= {}, { rammer: 0, pack: 0, serpent: 0 }); if (run.boss) run.boss.kind = 'ghost'; return run;
}
