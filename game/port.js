// The harbour as the player sees it: a chart with five places, and a page for each. It knows the rules only through `harbour` (game/harbour.js).
import { GOODS, SHIPS, owned, priceOf, nextAim, lineOf } from './harbour.js';
import * as W from './words.js';
import { ICON } from './icons.js';
import { CHART } from './chart.js';

// each place: what is always drawn, then what stays a faint sketch until it is bought
const DRAWN = { ships: ['ships', 'yacht', '?cruiser'], skills: ['skills', '?whirl', '?phantom'], isles: ['isles', '?light'], refit: ['refit', '?planks', '?bolts'], log: ['log'] };
const LAND = {                                                                 // shoals and land under each place, as on the chart at sea
  ships: ['M-8 66C0 50 30 60 48 48 58 26 84 12 112 14 134 18 136 74 122 88 92 98 20 98-2 92-10 88-14 76-8 66z', 'M68 34C74 26 96 30 126 28 130 40 118 46 104 44 90 46 72 46 68 34z'],
  skills: ['M-6 58C-10 34 14 18 40 20 70 14 118 18 126 44 134 74 110 92 76 90 40 96 2 90-6 58z', 'M4 66C10 58 28 62 44 64 62 66 74 66 78 74 74 86 24 88 10 80z'],
  isles: ['M-8 64C-8 36 20 30 44 36 60 12 104 8 120 32 132 58 120 90 86 92 44 98-4 94-8 64z', 'M0 76C4 58 26 48 40 60 48 70 62 66 70 56 86 48 104 58 102 74 96 88 14 92 2 86z'],
  refit: ['M0 60C-6 28 20 0 52 4 92 0 124 24 126 58 126 88 98 96 60 94 24 96 4 88 0 60z', 'M4 74C6 62 34 68 60 66 86 64 114 62 118 76 116 90 18 92 6 86z'],
  log: ['M-6 48C-10 14 26 0 60 6 98-2 128 14 126 46 130 82 100 92 62 88 26 94-4 84-6 48z', ''],
};
const CSS = `
.port #title{visibility:hidden}
#port{inset:0;bottom:calc(0px - var(--gap));z-index:7;display:grid;grid-template-rows:minmax(0,1fr);place-items:center;padding:calc(10px + var(--st)) calc(10px + var(--sr)) calc(12px + env(safe-area-inset-bottom,0px)) calc(10px + var(--sl));background:#03090d99;color:var(--ink);--focus:#2a1e17;--shard:#5b3494;outline:none}#port[hidden]{display:none}
#port .chart{position:relative;box-sizing:border-box;width:100%;max-width:920px;height:100%;max-height:860px;display:grid;grid-template-rows:auto minmax(0,1fr) auto}
#port header{display:flex;align-items:center;gap:14px;padding-bottom:6px}#port h2{margin:0;font:400 42px/1 var(--old);flex:1}
#port .purse{display:flex;align-items:center;gap:5px;font:400 34px/1 var(--old);color:var(--shard)}#port .purse svg{width:28px;height:28px}#port svg{display:block;fill:currentColor}
#port .done{border:3px solid var(--ink);padding:0 16px;font:400 24px/1 var(--old);min-height:46px}
#port .places{position:relative;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,minmax(0,1fr));gap:2px 10px;min-height:0;border:2px solid var(--line);border-width:2px 0}
#port .lines{position:absolute;inset:0;width:100%;height:100%;fill:none!important;stroke:var(--ink);stroke-width:1;opacity:.2}#port .lines *{vector-effect:non-scaling-stroke}
#port .place{position:relative;display:grid;grid-template-rows:minmax(0,1fr) auto auto;justify-items:center;padding:4px 0 6px;line-height:1.1}
#port .place>svg{width:100%;height:100%;overflow:visible}#port .shoal{fill:#8fae9f;opacity:.62;stroke:#4d7168;stroke-width:.8}#port .land{fill:#b58f58;stroke:#5a3c1e;stroke-width:1}#port .faint{opacity:.2}
#port .place b{font:400 29px/1 var(--old);margin-top:3px}#port .place small{font-size:16px;font-weight:400;color:var(--soft);min-height:18px}
#port .can small{color:var(--shard);font-weight:700}
#port .rose{display:grid;place-items:center;min-height:0;opacity:.75}#port .rose svg{height:86%;max-width:92%}
#port .aim{margin:0;padding-top:9px;text-align:center;font-size:18px;min-height:24px}#port .aim b{color:var(--shard)}
#port .over{position:absolute;inset:0;z-index:2;display:grid;grid-template-rows:minmax(0,1fr);place-items:center;background:#120a04a6;padding:calc(10px + var(--st)) 12px 12px}
#port .leaf{position:relative;box-sizing:border-box;width:100%;max-width:520px;max-height:100%;display:flex;flex-direction:column;transform:rotate(-.4deg)}#port .leaf>p{margin:0 0 8px;color:var(--soft)}
#port .goods{min-height:0;overflow:auto;overscroll-behavior:contain;margin:0 -4px;padding:0 4px;-webkit-overflow-scrolling:touch}
#port .good{display:grid;grid-template-columns:44px 1fr auto;gap:0 12px;align-items:center;padding:12px 0;border-top:2px solid var(--line)}#port .good>svg{width:44px;height:44px}#port .good b{font:400 27px/1 var(--old)}#port .good p{margin:3px 0 0;font-size:17px;line-height:1.22}#port .good.far>svg{opacity:.35}
#port .good button{min-width:92px;min-height:56px;font:400 26px/1 var(--old);padding:0 4px}#port .good .price{display:inline-flex;align-items:center;gap:4px;justify-content:center}#port .good .price svg{width:22px;height:22px}
#port .good .have{min-width:92px;text-align:center;font-size:16px;font-weight:700;color:var(--soft)}#port .good .have b{display:flex;justify-content:center;align-items:center;gap:4px;color:var(--shard)}#port .good .have svg{width:22px;height:22px}#port .good .have.yes{color:var(--ink)}#port .good .have.yes svg{margin:auto}
#port .pick{border:3px solid var(--ink)}
#port .pips{letter-spacing:4px;color:var(--shard);font-size:18px}
#port ol{list-style:none;margin:0;padding:0}#port li{padding:10px 0;border-top:2px solid var(--line);font-size:18px;line-height:1.28;font-style:italic}#port li small{display:block;font-size:15px;font-style:normal;color:var(--soft)}#port li.first{font-style:normal}
@media(hover:hover){#port .place:hover{background:radial-gradient(closest-side,var(--hover),transparent)}#port .pick:hover,#port .done:hover{background:var(--hover)}}
@media(min-width:620px) and (min-height:481px){#port .places{grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,minmax(0,1fr))}}
@media(max-height:620px){#port h2{font-size:34px}#port .place b{font-size:24px}#port .place small{font-size:15px;min-height:16px}#port .aim{font-size:16px;padding-top:5px}}
@media(max-width:350px){#port h2{font-size:31px}#port header{gap:8px}#port .purse{font-size:28px}#port .purse svg{width:22px;height:22px}#port .done{padding:0 10px}#port .good{grid-template-columns:30px 1fr auto;gap:0 8px}#port .good>svg{width:30px;height:30px}#port .good button,#port .good .have{min-width:74px}#port .good b{font-size:24px}#port .good p{font-size:16px}}
@media(max-height:480px){#port .places{grid-template-columns:repeat(5,1fr);grid-template-rows:minmax(0,1fr)}#port .rose{display:none}#port .good{padding:6px 0}#port .leaf{max-width:680px}#port .leaf>p{margin-bottom:4px}}
`;
const NS = 'http://www.w3.org/2000/svg', el = (tag, cls, into, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; into?.append(e); return e; };
const sv = (tag, at, into) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); into?.append(e); return e; }, pic = (d, into) => sv('path', { d }, sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, into));
const button = (cls, into, text, f) => { const b = el('button', cls, into, text); b.type = 'button'; b.addEventListener('click', f); return b; };

export function createPort(ui, harbour, { closed }) {
  const root = document.documentElement, sheet = el('style', '', document.head, CSS), box = el('section', '', null); void sheet; box.id = 'port'; box.hidden = true; box.setAttribute('role', 'dialog'); box.ariaModal = 'true'; box.ariaLabel = 'Harbour'; box.tabIndex = -1; ui.append(box);
  let place = '', at = '';                                                    // the place whose page is open; what was just bought
  const has = id => id === 'yacht' || owned(harbour.save, id) > 0;

  const sells = p => Object.keys(GOODS).filter(id => GOODS[id].place === p);
  function state(p) {
    const s = harbour.save; if (p === 'log') return s.voyages ? `${s.voyages} voyage${s.voyages > 1 ? 's' : ''}, ${s.won} won` : 'Empty so far';
    const ids = sells(p), next = ids.map(id => priceOf(s, id)).filter(v => v !== null); if (next.length && Math.min(...next) <= s.shards) return 'Can buy';
    return next.length ? `From ${Math.min(...next)} shards` : 'All yours';
  }
  function draw() {
    const s = harbour.save, was = document.activeElement?.dataset?.key; box.textContent = '';
    const chart = el('div', 'chart page', box), head = el('header', '', chart); el('h2', '', head, 'Harbour'); const purse = el('span', 'purse', head); pic(ICON.shards, purse); el('span', '', purse, s.shards); purse.setAttribute('role', 'img'); purse.ariaLabel = `${s.shards} shards`; button('done', head, 'Done', close).dataset.key = 'done';
    const map = el('div', 'places', chart), lines = sv('svg', { class: 'lines', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, map);
    sv('path', { d: 'M83 83L0 0M83 83L0 30M83 83L0 58M83 83L0 83H100M83 83L20 0M83 83L50 0M83 83V0V100M83 83L100 30M83 83L60 100M83 83L30 100' }, lines);
    for (const p in DRAWN) {
      const can = p !== 'log' && sells(p).some(id => { const v = priceOf(s, id); return v !== null && v <= s.shards; }), b = button('place' + (can ? ' can' : ''), map, undefined, () => open(p)), g = sv('svg', { viewBox: '-4 0 128 94', 'aria-hidden': 'true' }, b); b.dataset.key = p;
      sv('path', { class: 'shoal', d: LAND[p][0] }, g); if (LAND[p][1]) sv('path', { class: 'land', d: LAND[p][1] }, g);
      for (const d of DRAWN[p]) { const id = d.replace('?', ''); sv('path', { d: CHART[id], ...id !== d && !has(id) && { class: 'faint' } }, g); }
      el('b', '', b, W.PLACES[p][0]); el('small', '', b, state(p));
    }
    sv('path', { d: CHART.rose }, sv('svg', { viewBox: '20 0 80 84', 'aria-hidden': 'true' }, el('div', 'rose', map)));
    const a = nextAim(s), aim = el('p', 'aim', chart); if (!a) aim.textContent = 'Nothing left to buy. The sea is still there.'; else { aim.append(a.short ? 'Next: ' : 'You can buy: ', W.GOODS[a.id][1], ', '); el('b', '', aim, a.short ? `${a.short} more shard${a.short > 1 ? 's' : ''}` : `${a.price} shards`); }
    chart.inert = !!place; if (place) leaf(); (box.querySelector(`[data-key="${place ? at || 'back' : was || 'done'}"]`) || box.querySelector('.over [data-key]') || box).focus({ preventScroll: true });
  }
  function leaf() {
    const s = harbour.save, over = el('div', 'over', box), page = el('div', 'leaf page', over), head = el('header', '', page); over.addEventListener('click', e => { if (e.target === over) open(''); }); page.setAttribute('role', 'dialog'); page.ariaLabel = W.PLACES[place][0];
    el('h2', '', head, W.PLACES[place][0]); if (place !== 'log') { const purse = el('span', 'purse', head); pic(ICON.shards, purse); el('span', '', purse, s.shards); } button('done', head, 'Back', () => open('')).dataset.key = 'back'; el('p', '', page, W.PLACES[place][1]);
    const list = el(place === 'log' ? 'ol' : 'div', 'goods', page);
    if (place === 'log') {
      if (!s.log.length) el('li', '', list, 'The first page is blank, and a little damp.');
      for (const e of [...s.log].reverse()) { const li = el('li', '', list); el('small', '', li, `Voyage ${e.n}. ${W.ENDED[e.how] || W.ENDED.any}${e.how === 'won' ? `, ${e.shards} shards` : `, ${e.at.toLocaleString('en')} m out`}`); li.append(lineOf(e.id)); }
      return;
    }
    for (const id of place === 'ships' ? SHIPS : sells(place)) {
      const [icon, name, text] = W.GOODS[id] || W.SHIPS[id], n = owned(s, id), price = id === 'yacht' ? null : priceOf(s, id), row = el('div', 'good' + (has(id) || price <= s.shards ? '' : ' far'), list); pic(ICON[icon], row);
      const t = el('div', '', row), b = el('b', '', t, name); if (id !== 'yacht' && GOODS[id].price.length > 1) { const pips = el('span', 'pips', t, ' ' + '◆'.repeat(n) + '◇'.repeat(GOODS[id].price.length - n)); pips.setAttribute('role', 'img'); pips.ariaLabel = `${n} of ${GOODS[id].price.length}`; } void b; el('p', '', t, text);
      if (price !== null && price <= s.shards) { const c = button('main price', row, undefined, () => { if (harbour.buy(id)) { at = id; draw(); } }); c.dataset.key = id; pic(ICON.shards, c); c.append(String(price)); c.ariaLabel = `Buy ${name} for ${price} shards`; }
      else if (price !== null) { const h = el('div', 'have', row), v = el('b', '', h); pic(ICON.shards, v); v.append(String(price)); h.append(`${price - s.shards} more`); }
      else if (place === 'ships' && s.ship !== id) { const c = button('pick', row, 'Sail her', () => { harbour.pickShip(id); at = 'back'; draw(); }); c.dataset.key = id; }
      else { const h = el('div', 'have yes', row); pic(ICON.keep, h); h.append(place === 'ships' ? 'Sails next' : 'Yours'); }
    }
  }
  function open(p) { const from = place; place = p; at = ''; draw(); if (!p && from) box.querySelector(`[data-key="${from}"]`)?.focus({ preventScroll: true }); }
  function close() { if (box.hidden) return; box.hidden = true; box.textContent = ''; place = ''; root.classList.remove('port'); closed(); }
  addEventListener('keydown', e => { if (box.hidden || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); if (place) open(''); else close(); } }, true);
  return { open() { harbour.again(); place = at = ''; box.hidden = false; root.classList.add('port'); draw(); }, close, get on() { return !box.hidden; } };
}
