// What a voyage gives besides fights: experience and levels, cards to choose from, islands, shards and small finds. Pure rules, no drawing.
import { driveBack } from './storm.js';
// run.up holds what was taken, as { card: times }. The rules that a card changes look it up there.
export const XP = { longboat: 1, tentacle: 3, galleon: 8, rammer: 4, pack: 1, serpent: 10 }, levelNeed = level => 8 + 7 * (level - 1);
export const GAIN = { shards: 12, crate: 3, barrel: 5, repair: 40 }, REACH = 7;        // shards on an island and in a crate, hull in a barrel and at a shipyard; metres at which a find is picked up
export const SKILLS = ['wave', 'shield', 'lightning', 'fog', 'wind'], RARE = ['whirl', 'phantom'];      // everyone's, and those the harbour teaches: on the cards only when run.know has them
export const isSkill = id => SKILLS.includes(id) || RARE.includes(id);

// of: the skill a card improves, if any; most: how often it can be taken
export const CARDS = {
  twin: { most: 1 }, quick: { most: 2 }, heavy: { most: 2 },                           // the bolts
  astern: { of: 'wave', most: 1 }, still: { of: 'wave', most: 1 },
  thick: { of: 'shield', most: 1 }, burst: { of: 'shield', most: 1 },
  fork: { of: 'lightning', most: 1 }, stun: { of: 'lightning', most: 1 },
  dense: { of: 'fog', most: 1 }, choke: { of: 'fog', most: 1 },
  steady: { of: 'wind', most: 1 }, gale: { of: 'wind', most: 1 },
  geyser: { of: 'whirl', most: 1 }, undertow: { of: 'whirl', most: 1 },
  guard: { of: 'phantom', most: 1 }, ram: { of: 'phantom', most: 1 },
  planks: { most: 3 }, nimble: { most: 1 }, wakeful: { most: 1 },                      // the ship: hull, dodge sooner, a dodge that strikes
};
export const CURSES = ['blood', 'hourglass', 'greed'];
export const TRADES = { mend: 8, lesson: 12 };                                         // the merchant's prices, in shards

export const holds = (run, id) => run.spells.some(s => s && s.id === id);
const say = (run, type, more) => run.events.push({ type, ...more });

export function gain(run, kind) {
  run.sunk[kind] = (run.sunk[kind] || 0) + 1; run.xp += XP[kind] || 0;
  while (run.xp >= levelNeed(run.level)) { run.xp -= levelNeed(run.level); run.level++; run.due++; }
}
export function addShards(run, n) { n *= run.up.greed ? 2 : 1; run.shards += n; return n; }
export function heal(run, n) { const a = Math.min(n, run.hullMax - run.hull); run.hull += a; return a; }

const drawn = (list, n, rnd) => { const a = [...list], out = []; while (a.length && out.length < n) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return out; };
function deal(run, rnd) {
  const skills = drawn([...SKILLS, ...RARE.filter(id => run.know.includes(id))].filter(id => !holds(run, id)), 3, rnd), free = run.spells.some(s => !s), ups = drawn(Object.keys(CARDS).filter(id => (run.up[id] || 0) < CARDS[id].most && (!CARDS[id].of || holds(run, CARDS[id].of))), 3, rnd);
  const n = free ? run.level === 2 ? 3 : 2 : rnd() < .45 ? 1 : 0, out = skills.slice(0, n); out.push(...ups.slice(0, 3 - out.length)); while (out.length < 3 && skills.length > out.length) out.push(skills[out.length]);
  return out;
}
export function open(run, offer) { run.offer = offer; run.phase = 'choosing'; say(run, 'offer', { kind: offer.kind }); }
export function levelUp(run, rnd) { run.due--; const cards = deal(run, rnd); if (cards.length) open(run, { kind: 'level', cards }); }

function learn(run, slot, id) {
  const old = run.spells[slot]; if (old) for (const k in CARDS) if (CARDS[k].of === old.id) delete run.up[k];        // giving a skill up gives up its improvements
  run.spells[slot] = { id, cool: 0, max: 1 }; say(run, 'taken', { id });
}
// pick: the number of a card, or 'keep'. False when it changes nothing
export function choose(run, pick, rnd) {
  const o = run.offer, id = o.cards[pick], shut = () => { run.offer = null; run.phase = 'sailing'; };
  if (pick === 'keep') { if (o.kind === 'replace') run.offer = o.back; else shut(); return true; }
  if (id === undefined) return false;
  if (o.kind === 'replace') { learn(run, pick, o.id); shut(); return true; }
  if (o.kind === 'trade') {
    if (run.shards < TRADES[id]) return false; run.shards -= TRADES[id]; shut();
    if (id === 'mend') say(run, 'repair', { amount: heal(run, GAIN.repair) }); else { run.due++; levelUp(run, rnd); }
    return true;
  }
  if (isSkill(id)) {
    const free = run.spells.findIndex(s => !s); if (free < 0) { run.offer = { kind: 'replace', id, cards: run.spells.map(s => s.id), back: o }; return true; }
    learn(run, free, id); shut(); return true;
  }
  run.up[id] = (run.up[id] || 0) + 1; if (id === 'planks') { run.hullMax += 20; heal(run, 20); }
  if (id === 'blood') { run.hullMax -= 25; run.hull = Math.min(run.hull, run.hullMax); }
  say(run, 'taken', { id }); shut(); return true;
}

export const RING = { stay: 2 };
export function islandsStep(run, dt, route, rnd) {
  const x = run.ship.x, z = run.ship.z;
  for (let i = run.loot.length - 1; i >= 0; i--) {
    const l = run.loot[i], q = (l.x - x) ** 2 + (l.z - z) ** 2; if (l.z - z > 90) { run.loot.splice(i, 1); continue; } if (q > REACH ** 2) continue;
    run.loot.splice(i, 1); let amount = 0; if (l.kind === 'crate') amount = addShards(run, GAIN.crate); else if (l.kind === 'barrel') amount = heal(run, GAIN.barrel); else for (const s of run.spells) if (s) s.cool *= .5;
    say(run, 'loot', { kind: l.kind, amount, x: l.x, z: l.z });
  }
  for (let i = 0; i < run.islands.length; i++) {
    const s = run.islands[i], r = route.islands[i]; if (s.done) continue;
    if ((x - r.x) ** 2 + (z - r.z) ** 2 > r.ring ** 2) { s.stay = 0; continue; }
    s.stay += dt; if (s.stay < RING.stay - 1e-9) continue;
    s.stay = RING.stay; s.done = true; run.visited.push(s.id); run.track?.push([Math.round(run.along), Math.round(r.x - route.start.x), s.kind]); say(run, 'visit', { id: s.id, kind: s.kind });
    if (s.kind === 'yard') say(run, 'repair', { amount: heal(run, GAIN.repair) });
    else if (s.kind === 'shards') say(run, 'shards', { amount: addShards(run, GAIN.shards) });
    else if (s.kind === 'light') say(run, 'light', { amount: driveBack(run) });
    else if (s.kind === 'merchant') open(run, { kind: 'trade', cards: Object.keys(TRADES) });
    else open(run, { kind: 'curse', cards: drawn(CURSES, 2, rnd) });
    return;
  }
}
