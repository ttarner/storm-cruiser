// Notes scratched into the brass: how the first voyage teaches itself. One at a time, only while the thing is in front of the ship, and each only until the player has done it once; then it is worn smooth.
// Pure rules, no drawing. The words are NOTES in words.js, the reasons in docs/design/game-design.md.
import { canHit, toKeel, GALLEON } from './enemies.js';
import { inMark } from './sea.js';

// seconds: clear between two notes; shortest and longest stay; how long one stays once it was done; before one that was not heeded may come again
export const PACE = { gap: 6, least: 2, most: 8, after: .8, again: 45 };
const TURN = { rate: .2, enough: .5 }, REEF = .8, NEAR = { ring: 60, foe: 95, storm: 70, clear: 12 }, FIRST = 2, SUNK = 2;     // rad/s that only a helm makes, and how much of it is steering; seconds aground; metres; seconds before the first note; boats that must be sunk

const len = (a, b) => Math.sqrt(a * a + b * b);
const foeIn = (run, d) => { for (const f of run.foes) if (canHit(f) && len(f.x - run.ship.x, f.z - run.ship.z) < d) return true; return false; };
const quiet = run => !run.balls.length && !run.inStorm && !foeIn(run, 35);
// a skill is ready and there is something ahead worth it: two boats, or one big ship
function worth(run, slot) {
  const q = run.spells[slot]; if (!q || q.cool > 0) return false; const s = run.ship, c = Math.cos(s.h), n = Math.sin(s.h); let w = 0;
  for (const f of run.foes) { if (!canHit(f)) continue; const dx = f.x - s.x, dz = f.z - s.z, a = dx * c + dz * n; if (a > 12 && a < 65 && Math.abs(dz * c - dx * n) < 14) w += f.kind === 'longboat' || f.kind === 'pack' ? 1 : 2; } return w >= 2;
}
// a blow is on its way, and the dodge would let it pass
function blow(run) {
  if (run.dodge.cool > 0) return false; const s = run.ship; for (const m of run.marks) if (m.harm && inMark(m, s, 2)) return true;
  for (const f of run.foes) {
    if (f.kind === 'rammer' && (f.state === 'aim' || f.state === 'charge')) return true; if (!canHit(f)) continue;
    if ((f.kind === 'galleon' || f.kind === 'ghost') && f.state === 'aim') { if (len(f.x - s.x, f.z - s.z) < GALLEON.reach) return true; } else if ((f.kind === 'longboat' || f.state === 'bite') && toKeel(s, f.x, f.z) < 22) return true;
  }
  return false;
}
// an island close by that this course would pass without crossing its ring
function missing(run, route) {
  const s = run.ship, v = len(s.vx, s.vz); if (run.boss || !route || v < 1) return false;
  for (let i = 0; i < run.islands.length; i++) { const r = route.islands[i]; if (!r || run.islands[i].done) continue; const dx = r.x - s.x, dz = r.z - s.z, a = (dx * s.vx + dz * s.vz) / v; if (len(dx, dz) < r.ring + NEAR.ring && a > -r.ring / 2 && Math.abs(dx * s.vz - dz * s.vx) / v > r.ring - 5) return true; }
  return false;
}

// In order of need: when two are due, the upper one is shown. at: what it points at. due(run, m): now is the time. quiet: only with no fight close by. tells: explains something nobody can do, so a hand that knows the ship is spared it. times: how often in one voyage; ever: how often at all, for one that is never heeded
// What counts as learned is in lessons(), below: always something that happened to the ship, never having read it
const TABLE = [
  { id: 'aground', at: 'none', times: 2, ever: 6, due: (r, m) => m.stuck > REEF },
  { id: 'storm', at: 'storm', times: 2, ever: 6, due: r => !r.boss && r.along - r.storm < NEAR.storm },
  { id: 'dodge', at: 'dodge', times: 3, ever: 6, due: blow },
  { id: 'skill', at: 'skill0', times: 3, ever: 6, due: r => worth(r, 0) },
  { id: 'second', at: 'skill1', times: 2, ever: 4, due: (r, m) => m.knows('skill') && worth(r, 1) },
  { id: 'helm', at: 'helm', times: 3, ever: 6, due: (r, m) => m.t > FIRST },
  { id: 'ring', at: 'ring', times: 3, ever: 6, due: (r, m) => missing(r, m.route) },
  { id: 'bolts', at: 'none', times: 1, ever: 2, most: 6, tells: true, due: r => foeIn(r, NEAR.foe) },
  { id: 'level', at: 'hull', times: 1, ever: 2, most: 6, tells: true, quiet: true, due: r => r.level === 1 && r.xp > 0 },
  { id: 'shards', at: 'shards', times: 1, ever: 3, most: 6, tells: true, quiet: true, due: r => r.shards > 0 },
];
export const NOTE_IDS = TABLE.map(n => n.id), pointOf = id => TABLE.find(n => n.id === id)?.at || 'none';

const plain = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
// saved: what done() gave, as an object. Anything else is a fresh start
export function createNotes(saved) {
  const o = plain(saved), had = plain(o.shown), known = new Set(Array.isArray(o.done) ? NOTE_IDS.filter(id => o.done.includes(id)) : []), ever = {}; for (const id of NOTE_IDS) ever[id] = Object.hasOwn(had, id) && Number.isFinite(had[id]) ? Math.min(99, Math.max(0, Math.floor(had[id]))) : 0;
  const times = {}, back = {}, m = { t: 0, stuck: 0, route: null, knows: id => known.has(id) };             // m: what this voyage has shown so far
  let voyage = null, now = null, age = 0, end = 0, rest = 0, h = 0, turned = 0, thrown = 0, reef = 0, shut = Infinity, sunk = 0, picking = '';

  function fresh(run, route) { voyage = run; m.t = m.stuck = 0; m.route = route; now = null; rest = turned = thrown = reef = sunk = 0; shut = Infinity; h = run.ship.h; picking = run.offer?.kind || ''; for (const id of NOTE_IDS) times[id] = back[id] = 0; }
  function learn(id) { if (known.has(id)) return; known.add(id); if (now?.id === id) end = Math.min(end, Math.max(PACE.least, age + PACE.after)); }
  function lessons(run, input, dt) {
    for (const e of run.events) {
      if (e.type === 'dodge') { learn('dodge'); thrown = .6; } else if (e.type === 'visit') learn('ring');
      else if (e.type === 'taken' && picking === 'level') learn('level'); else if (e.type === 'sunk' && e.xp && ++sunk >= SUNK) learn('bolts');
      else if ((e.type === 'won' || e.type === 'lost') && run.shards > 0) learn('shards');                    // landed, or gone down with her: either way it has been seen
    }
    if (input?.cast >= 0) { const q = run.spells[input.cast]; if (q && q.cool > 0 && q.cool === q.max) learn(input.cast ? 'second' : 'skill'); }       // it went off: only then is the recharge full
    if (run.offer && run.offer.kind !== 'replace') picking = run.offer.kind; if (run.phase !== 'sailing') return;
    const d = Math.abs(Math.atan2(Math.sin(run.ship.h - h), Math.cos(run.ship.h - h))); h = run.ship.h; if (thrown > 0) thrown -= dt; else if (d > TURN.rate * dt) turned += d; else turned = Math.max(0, turned - dt * .1); if (turned > TURN.enough) learn('helm');      // a galley's dodge turns her too, and that is not the helm
    if (input?.aground) { m.stuck += dt; reef = 0; } else if (m.stuck > 0 && (reef += dt) > 1.5) { if (m.stuck > REEF / 2) learn('aground'); m.stuck = 0; }                  // came off the rocks
    if (!run.boss) { const gap = run.along - run.storm; if (gap < NEAR.storm) shut = Math.min(shut, gap); if (gap > shut + NEAR.clear && gap > 0) learn('storm'); }       // drew ahead of it again
  }
  // steered, cast and dodged before a word was said about it: no new hand
  const able = () => known.has('helm') && known.has('skill') && known.has('dodge') && !ever.helm && !ever.skill && !ever.dodge;
  function drop() { if (age >= PACE.least) { times[now.id]++; ever[now.id]++; back[now.id] = PACE.again; } rest = PACE.gap; now = null; }
  return {
    // once after every runStep. The id of the note to show now, or ''
    watch(run, input, dt, route = null) {
      if (run !== voyage) fresh(run, route); if (known.size === TABLE.length && !now) return ''; lessons(run, input, dt);
      if (run.phase !== 'sailing') { if (now) drop(); return ''; }                                           // the page to choose from is enough to read
      m.t += dt; rest -= dt; for (const id of NOTE_IDS) back[id] -= dt;
      if (now) { age += dt; if (age < end) return now.id; drop(); }
      if (rest > 0) return '';
      for (const n of TABLE) { if (known.has(n.id) || times[n.id] >= n.times || ever[n.id] >= n.ever || back[n.id] > 0 || n.tells && able() || n.quiet && !quiet(run) || !n.due(run, m)) continue; now = n; age = 0; end = n.most || PACE.most; return n.id; }
      return '';
    },
    // plain data for the save: what was learned, and how often each was shown
    done: () => ({ done: NOTE_IDS.filter(id => known.has(id)), shown: Object.fromEntries(NOTE_IDS.filter(id => ever[id]).map(id => [id, ever[id]])) }),
    // all of them again, from the next step on
    forget() { known.clear(); voyage = now = null; for (const id of NOTE_IDS) ever[id] = 0; },
  };
}
