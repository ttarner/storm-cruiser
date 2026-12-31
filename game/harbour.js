// What stays between voyages: shards, unlocks, the ship chosen, the log, and a voyage put aside. Pure rules first, then the shelf they are kept on.
// Anything missing, old or damaged reads as a fresh start, never as an error. Prices and effects are Proposed: docs/design/game-design.md.
import { LOG } from './words.js';
import { tr, nr } from './tongue.js';

export const KEY = 'storm-cruiser-save', ASIDE = 'storm-cruiser-voyage', PAGES = 200;    // PAGES: lines the log keeps
// place: where it is sold; price: one for each time it can be bought
export const GOODS = {
  cruiser: { place: 'ships', price: [60] },
  whirl: { place: 'skills', price: [20] }, phantom: { place: 'skills', price: [35] },
  light: { place: 'isles', price: [30] },
  planks: { place: 'refit', price: [15, 25, 40] }, bolts: { place: 'refit', price: [20, 35] },
};
export const SHIPS = ['yacht', 'cruiser'];

const count = (v, most = 1e6) => Number.isFinite(v) ? Math.min(most, Math.max(0, Math.floor(v))) : 0, plain = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export const lineOf = id => { const m = /^([a-z]+)(\d+)$/.exec(id || ''); return m && Object.hasOwn(LOG, m[1]) ? LOG[m[1]][+m[2]] || '' : ''; };
export function readSave(text) {
  let o; try { o = plain(JSON.parse(text)); } catch { o = {}; } if (o.v !== 1) o = {};
  const got = {}; for (const id in GOODS) { const n = count(plain(o.got)[id], GOODS[id].price.length); if (n) got[id] = n; }
  const log = (Array.isArray(o.log) ? o.log : []).map(plain).filter(e => lineOf(e.id)).map(e => ({ n: count(e.n), id: e.id, how: String(e.how), at: count(e.at), shards: count(e.shards) })).slice(-PAGES);
  return { v: 1, shards: count(o.shards), got, ship: SHIPS.includes(o.ship) && (o.ship === 'yacht' || got[o.ship]) ? o.ship : 'yacht', voyages: count(o.voyages), won: count(o.won), best: count(o.best), seen: (Array.isArray(o.seen) ? o.seen : []).filter(id => typeof id === 'string' && lineOf(id)), log };
}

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
export const fleetOf = save => ({ craft: save.ship, planks: owned(save, 'planks'), bolts: owned(save, 'bolts'), know: ['whirl', 'phantom'].filter(id => owned(save, id)), light: !!owned(save, 'light') });

// a line for how it ended, never one already read until none is left. `rnd` gives 0 to 1
export function pickLine(save, how, rnd) {
  const kind = Object.hasOwn(LOG, how) ? how : 'any', ids = k => LOG[k].map((_, i) => k + i), left = k => ids(k).filter(id => !save.seen.includes(id));
  let from = left(kind); if (from.length < 2 || rnd() < .15) from = left('any').length ? left('any') : from;
  if (!from.length) { const last = save.seen.at(-1), all = [...ids(kind), ...ids('any')]; save.seen = save.seen.filter(id => !all.includes(id)); from = all.filter(id => id !== last); }
  const id = from[Math.min(from.length - 1, Math.floor(rnd() * from.length))]; save.seen.push(id); return id;
}
// the end of a voyage. Shards count only when the ghost ship is sunk
export function bank(save, run, rnd) {
  const won = run.phase === 'won', how = won ? 'won' : run.cause || 'any', id = pickLine(save, how, rnd), first = won && !save.won, at = Math.max(0, Math.round(run.along)); save.voyages++;
  if (won) { save.won++; save.shards += run.shards; } save.best = Math.max(save.best, at);
  save.log.push({ n: save.voyages, id, how, at, shards: won ? run.shards : 0 }); if (save.log.length > PAGES) save.log.shift();
  return { n: save.voyages, line: lineOf(id), first, total: save.shards, aim: nextAim(save) };
}

// The shelf: `box` is localStorage or anything like it. When it is blocked, all of this lasts for the visit
export function createHarbour(box) {
  const mind = {}, get = k => { try { return k in mind ? mind[k] : box.getItem(k); } catch { return null; } }, put = (k, v) => { try { if (v === null) box.removeItem(k); else box.setItem(k, v); delete mind[k]; } catch { mind[k] = v; /* storage blocked or full */ } };
  let save = readSave(get(KEY)); const keep = ok => { if (ok) put(KEY, JSON.stringify(save)); return ok; };
  return {
    get save() { return save; }, again() { save = readSave(get(KEY)); },                  // another tab may have changed it
    buy: id => keep(buy(save, id)), pickShip: id => keep(pickShip(save, id)), fleet: () => fleetOf(save),
    bank(run, rnd = Math.random) { this.again(); const b = bank(save, run, rnd); keep(true); put(ASIDE, null); return b; },
    get nth() { return save.voyages + 1; },
    // the last voyage in a few words, for the menu and the curtain
    past(short) {
      const e = save.log.at(-1), n = save.voyages + 1; if (!e) return ''; if (short) return e.how === 'won' ? tr('The last sank the ghost ship.') : tr('The last got {0} m out.', nr(e.at));
      return e.how === 'won' ? tr('Voyage {0}. The last sank the ghost ship.', n) : tr('Voyage {0}. The last got {1} m out.', n, nr(e.at));
    },
    aside: v => put(ASIDE, JSON.stringify(v)), forget: () => put(ASIDE, null),
    // the voyage put aside, or null. `v` must be the shape today's rules know
    kept(v = 3) { try { const o = JSON.parse(get(ASIDE)), r = o.run; return r.v === v && Number.isFinite(r.seed) && Number.isFinite(r.along) && ['sailing', 'choosing'].includes(r.phase) && r.hull > 0 && ['x', 'z', 'h', 'u', 'vx', 'vz'].every(k => Number.isFinite(o.K[k])) ? o : null; } catch { return null; } },
  };
}
