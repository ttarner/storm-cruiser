// What stays between voyages: shards, unlocks, the ship chosen, the log, and a voyage put aside. Pure rules first, then the shelf they are kept on.
// Anything missing, old or damaged reads as a fresh start, never as an error. Prices and effects are Proposed: docs/design/game-design.md.
import { LOG, BOSS, ROUTES as NAMES } from './words.js';
import { ROUTES, mend } from './route.js';
import { tr, nr } from './tongue.js';
import { isSkill } from './growth.js';

export const KEY = 'storm-cruiser-save', ASIDE = 'storm-cruiser-voyage', PAGES = 200;    // PAGES: lines the log keeps
// place: where it is sold; price: one for each time it can be bought
export const GOODS = {
  cruiser: { place: 'ships', price: [60] }, galley: { place: 'ships', price: [45] },
  whirl: { place: 'skills', price: [20] }, phantom: { place: 'skills', price: [35] },
  light: { place: 'isles', price: [30] },
  planks: { place: 'refit', price: [15, 25, 40] }, bolts: { place: 'refit', price: [20, 35] },
};
export const SHIPS = ['yacht', 'galley', 'cruiser'];

// a route is open once everything that leads to it has been won
export const opened = (save, id) => ROUTES[id].after.every(q => save.beat[q] > 0), ways = save => Object.keys(ROUTES).filter(id => opened(save, id));
export function pickRoute(save, id) { if (!Object.hasOwn(ROUTES, id) || !opened(save, id)) return false; save.route = id; return true; }

const count = (v, most = 1e6) => Number.isFinite(v) ? Math.min(most, Math.max(0, Math.floor(v))) : 0, plain = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export const lineOf = id => { const m = /^([a-z]+)(\d+)$/.exec(id || ''); return m && Object.hasOwn(LOG, m[1]) ? LOG[m[1]][+m[2]] || '' : ''; };
export function readSave(text) {
  let o; try { o = plain(JSON.parse(text)); } catch { o = {}; } if (o.v !== 1) o = {};
  const got = {}; for (const id in GOODS) { const n = count(plain(o.got)[id], GOODS[id].price.length); if (n) got[id] = n; }
  const won = count(o.won), beat = {}, far = {}; for (const id in ROUTES) { const n = count(plain(o.beat)[id]), m = count(plain(o.far)[id], 99999); if (n) beat[id] = n; if (m) far[id] = m; } if (!o.beat && won) beat.shoals = won; if (!o.far && count(o.best)) far.shoals = count(o.best);      // before there were four routes every win was on the first
  const log = (Array.isArray(o.log) ? o.log : []).map(plain).filter(e => lineOf(e.id)).map(e => ({ n: count(e.n), id: e.id, how: String(e.how), at: count(e.at), shards: count(e.shards), ...(count(e.t) && { ship: SHIPS.includes(e.ship) ? e.ship : 'yacht', t: count(e.t), level: count(e.level), sunk: count(e.sunk), isles: count(e.isles), skills: (Array.isArray(e.skills) ? e.skills : []).filter(isSkill).slice(0, 2) }), ...(Object.hasOwn(ROUTES, e.route || '') && { route: e.route }) })).slice(-PAGES);
  const save = { v: 1, notes: plain(o.notes), shards: count(o.shards), got, ship: SHIPS.includes(o.ship) && (o.ship === 'yacht' || got[o.ship]) ? o.ship : 'yacht', voyages: count(o.voyages), won, best: count(o.best), route: 'shoals', beat, far, seen: (Array.isArray(o.seen) ? o.seen : []).filter(id => typeof id === 'string' && lineOf(id)), log };
  pickRoute(save, o.route); return save;
}

// the log as plain lines for a play test, see docs/design/playtest.md: no name, no date, nothing of the device but how it is steered. The player copies them, nothing is sent
export const lines = (save, dev) => save.log.filter(e => e.t).map(e => `SC1 n=${e.n} route=${e.route || 'shoals'} ship=${e.ship} how=${e.how} at=${e.at} t=${e.t} level=${e.level} sunk=${e.sunk} isles=${e.isles} shards=${e.shards} skills=${e.skills.join('+')} dev=${dev}`).join('\n');

export const owned = (save, id) => save.got[id] || 0;
export const priceOf = (save, id) => GOODS[id].price[owned(save, id)] ?? null;            // null: nothing left to buy
export function buy(save, id) {
  if (!Object.hasOwn(GOODS, id)) return false; const p = priceOf(save, id); if (p === null || p > save.shards) return false;
  save.shards -= p; save.got[id] = owned(save, id) + 1; if (SHIPS.includes(id)) save.ship = id; return true;
}
export function pickShip(save, id) { if (!SHIPS.includes(id) || id !== 'yacht' && !owned(save, id)) return false; save.ship = id; return true; }
// the next aim: the cheapest thing not yet bought
export function nextAim(save) { let best = null; for (const id in GOODS) { const p = priceOf(save, id); if (p !== null && (!best || p < best.price)) best = { id, price: p, short: Math.max(0, p - save.shards) }; } return best; }
// what a voyage starts with, as newRun and routeOf want it
export const fleetOf = save => ({ craft: save.ship, planks: owned(save, 'planks'), bolts: owned(save, 'bolts'), know: ['whirl', 'phantom'].filter(id => owned(save, id)), light: !!owned(save, 'light'), route: save.route });

// a line for how it ended, never one already read until none is left. `rnd` gives 0 to 1
export function pickLine(save, how, rnd) {
  const kind = Object.hasOwn(LOG, how) ? how : 'any', ids = k => LOG[k].map((_, i) => k + i), left = k => ids(k).filter(id => !save.seen.includes(id));
  let from = left(kind); if (from.length < 2 || rnd() < .15) from = left('any').length ? left('any') : from;
  if (!from.length) { const last = save.seen.at(-1), all = [...ids(kind), ...ids('any')]; save.seen = save.seen.filter(id => !all.includes(id)); from = all.filter(id => id !== last); }
  const id = from[Math.min(from.length - 1, Math.floor(rnd() * from.length))]; save.seen.push(id); return id;
}
// the end of a voyage. Shards count only when it was won. opened: the routes that this win opened
export function bank(save, run, rnd) {
  const won = run.phase === 'won', route = Object.hasOwn(ROUTES, run.route || '') ? run.route : 'shoals', boss = ROUTES[route].boss, how = won ? 'won' : run.cause || 'any', id = pickLine(save, won && boss !== 'ghost' ? 'won' + boss : how, rnd), first = won && !save.beat[route], before = ways(save), at = Math.max(0, Math.round(run.along)); save.voyages++;
  if (won) { save.won++; save.shards += run.shards; save.beat[route] = (save.beat[route] || 0) + 1; } save.far[route] = Math.max(save.far[route] || 0, at); save.best = Math.max(save.best, at);
  save.log.push({ n: save.voyages, id, how, at, shards: won ? run.shards : 0, ...(run.t > 0 && { ship: run.craft || 'yacht', t: Math.round(run.t), level: count(run.level), sunk: Object.values(run.sunk || {}).reduce((a, b) => a + b, 0), isles: run.visited?.length || 0, skills: (run.spells || []).filter(Boolean).map(q => q.id) }), ...(route !== 'shoals' && { route }) }); if (save.log.length > PAGES) save.log.shift();
  return { n: save.voyages, line: lineOf(id), first, boss, route, opened: ways(save).filter(q => !before.includes(q)), ways: ways(save).length, total: save.shards, aim: nextAim(save) };
}

// The shelf: `box` is localStorage or anything like it. When it is blocked, all of this lasts for the visit
export function createHarbour(box) {
  const mind = {}, get = k => { try { return k in mind ? mind[k] : box.getItem(k); } catch { return null; } }, put = (k, v) => { try { if (v === null) box.removeItem(k); else box.setItem(k, v); delete mind[k]; } catch { mind[k] = v; /* storage blocked or full */ } };
  let save = readSave(get(KEY)); const keep = ok => { if (ok) put(KEY, JSON.stringify(save)); return ok; };
  return {
    get save() { return save; }, again() { save = readSave(get(KEY)); },                  // another tab may have changed it
    buy: id => keep(buy(save, id)), pickShip: id => keep(pickShip(save, id)), pickRoute: id => keep(pickRoute(save, id)), fleet: () => fleetOf(save),
    bank(run, rnd = Math.random) { this.again(); const b = bank(save, run, rnd); keep(true); put(ASIDE, null); return b; },
    get ways() { return ways(save).length; },
    learned(o) { this.again(); save.notes = plain(o); keep(true); },                    // which notes in the brass are worn smooth, see notes.js
    lines: dev => lines(save, dev),
    get nth() { return save.voyages + 1; },
    // the last voyage in a few words, for the menu and the curtain
    past(short) {
      const e = save.log.at(-1), n = save.voyages + 1; if (!e) return ''; const s = e.how === 'won' ? BOSS[ROUTES[e.route || 'shoals'].boss][3] : tr('The last got {0} m out.', nr(e.at)); return short ? s : `${tr('Voyage {0}', n)}. ${s}`;
    },
    // and of one put aside: where it is, and how far from the end or who waits there
    carry: v => { const id = v.run.route; return `${NAMES[id][1]}. ${v.left > 0 ? tr('{0} m to go.', nr(v.left)) : BOSS[ROUTES[id].boss][0] + '.'}`; },
    aside: v => put(ASIDE, JSON.stringify(v)), forget: () => put(ASIDE, null),
    // the voyage put aside, or null. `v` must be the shape today's rules know
    kept(v = 4) { try { const o = JSON.parse(get(ASIDE)), r = mend(o.run); return r.v === v && Object.hasOwn(ROUTES, r.route) && Number.isFinite(r.seed) && Number.isFinite(r.along) && ['sailing', 'choosing'].includes(r.phase) && r.hull > 0 && ['x', 'z', 'h', 'u', 'vx', 'vz'].every(k => Number.isFinite(o.K[k])) ? o : null; } catch { return null; } },
  };
}
