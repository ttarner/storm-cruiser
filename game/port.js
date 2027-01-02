// The harbour as the player sees it: a chart with five places, and a page for each. It knows the rules only through `harbour` (game/harbour.js).
import { leaves } from './leaves.js';
import { GOODS, SHIPS, owned, priceOf, lineOf, opened } from './harbour.js';
import * as W from './words.js';
import { NOTE_IDS } from './notes.js';
import { notch } from './table.js';
import { ICON } from './icons.js';
import { CHART } from './chart.js';
import { ROUTE, ROUTES } from './route.js';
import { tr, nr, many } from './tongue.js';

// each place: what is always drawn, then what stays a faint sketch until it is bought
const DRAWN = { ships: ['ships', 'yacht', '?galley', '?cruiser'], skills: ['skills', '?whirl', '?phantom'], isles: ['isles', '?light'], refit: ['refit', '?planks', '?bolts'], log: ['log'] };
const CSS = `
.port #title{visibility:hidden}
#port{inset:0;bottom:calc(0px - var(--gap));z-index:7;display:grid;grid-template-rows:minmax(0,1fr);place-items:center;padding:calc(10px + var(--st)) calc(10px + var(--sr)) calc(12px + env(safe-area-inset-bottom,0px)) calc(10px + var(--sl));background:#03090d99;color:var(--ink);--focus:#2a1e17;--shard:#5b3494;outline:none}#port[hidden]{display:none}
#port>.lean{width:100%;max-width:920px;height:100%;max-height:860px}#port .turned>.page{animation:turn .26s cubic-bezier(.2,.7,.3,1);transform-origin:0 50%}
#port .chart{position:relative;box-sizing:border-box;width:100%;height:100%;display:grid;grid-template-rows:auto minmax(0,1fr)}
#port header{display:flex;align-items:center;gap:12px;padding-bottom:6px}#port h2{margin:0;font:400 var(--t-xl)/1 var(--old);flex:1}
#port .under{display:flex;justify-content:space-between;align-items:baseline;gap:14px}#port .purse{display:flex;flex:none;align-items:center;gap:5px;font:400 var(--t-xl)/1 var(--old);color:var(--shard)}#port .purse svg{width:28px;height:28px}#port svg{display:block;fill:currentColor}
#port .done{padding:0 8px;font:400 var(--t-m)/1 var(--old);min-height:46px}
#port .places{position:relative;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,minmax(0,1fr));gap:2px 10px;min-height:0;border-top:2px solid var(--line)}
#port .coast{position:absolute;top:0;left:-8px;width:calc(100% + 30px);height:100%;fill:none!important;stroke-linejoin:round;stroke-linecap:round}#port .coast .water{opacity:.55}#port .deep{stroke:#5f8076}#port .shoal{stroke:#9db3a0}#port .shore{stroke:#3a2412;stroke-width:1.800}#port .faint2{opacity:.35}#port .land{fill:#bf9c66}
#port .place{position:relative;display:grid;grid-template-rows:minmax(0,1fr) auto auto;justify-items:center;padding:4px 0 6px;line-height:1.1}
#port .place>svg{width:100%;height:100%;overflow:visible}#port .faint{opacity:.28}
#port :is(.place,.way) b.strip{white-space:nowrap;padding:3px 12px 5px;max-width:100%}#port b.strip::before{inset:0 0 0 -4px!important;background:linear-gradient(90deg,transparent,#f6eac9 38%,#f6eac9 82%,#e6d4a6 97%)!important}#port b.strip::after{bottom:-2px;height:7px}#port :is(.place,.way):active b::before{transform:none}#port :is(.place,.way):active b::after{opacity:0}
@media(max-width:350px),(max-height:480px){#port :is(.place,.way) b.strip{padding-inline:4px;max-width:none;margin-inline:-14px}}
#port .place b{font:400 var(--t-l)/1 var(--old);margin-top:3px}#port :is(.place,.way) small{font-size:var(--t-note);font-weight:400;color:var(--soft);min-height:18px;margin-top:8px}
#port .can small{color:var(--shard);font-weight:700}
#port .way{position:relative;display:grid;grid-template-rows:minmax(0,1fr) auto auto;justify-items:center;padding:4px 0 6px;line-height:1.1}#port .way svg{width:100%;height:100%;overflow:visible;fill:none!important}#port .way .line{stroke:var(--ink);stroke-width:2.200}#port .way .dim{opacity:.4}#port .been{white-space:nowrap;color:var(--soft)}#port .way .lost{stroke:#8c2f1a;stroke-width:1.800}#port .way b{font:400 var(--t-l)/1 var(--old);margin-top:3px}
#port .over{position:absolute;inset:0;z-index:2;display:grid;grid-template-rows:minmax(0,1fr);place-items:center;background:#120a04a6;padding:calc(10px + var(--st)) 12px 12px}
#port .over .lean{width:100%;max-width:520px;max-height:100%;display:flex}#port .leaf{position:relative;box-sizing:border-box;width:100%;max-height:100%;display:flex;flex-direction:column;rotate:-.4deg}#port .under p{margin:0 0 8px;min-height:2.3em;color:var(--soft)}
#port .goods{min-height:0;overflow:auto;overscroll-behavior:contain;margin:0 -4px;padding:0 4px;-webkit-overflow-scrolling:touch}
#port .goods.whole{overflow:clip}#port .goods.split{flex:1}#port .over .lean:has(.split){height:100%}#port .turns{margin:2px 0 0}
#port .good{display:grid;grid-template-columns:44px 1fr auto;gap:0 12px;align-items:center;padding:12px 0;border-top:2px solid var(--line)}#port .good>svg{width:44px;height:44px}#port .good b{font:400 var(--t-m)/1 var(--old)}#port .good p{grid-column:2/-1;margin:2px 0 0;font-size:var(--t-text);line-height:1.22}#port .good.far>svg{opacity:.35}#port .fork{position:relative;padding-top:34px}#port .fork .good:first-child{border-top:0;padding-top:0}#port .fork .good{padding-left:28px}#port .fork .good.far p{color:var(--soft)}#port .fork .ink{position:absolute;left:4px;top:0;width:70px;pointer-events:none}#port .ink .line{fill:none;stroke:var(--ink);stroke-width:2.6}#port .ink .dim{opacity:.36}#port .ink .lost{fill:none;stroke:#a32a1b;stroke-width:2}#port .fork .good button{padding:0 11px}#port .good>svg{grid-row:1/3;align-self:start}
#port .good button{min-width:92px;min-height:46px;font:400 var(--t-m)/1 var(--old);padding:0 4px}#port .good .price{display:inline-flex;align-items:center;gap:4px;justify-content:center}#port .good .price svg{width:22px;height:22px}
#port .good .have{display:flex;align-items:center;justify-content:flex-end;gap:6px;min-height:46px;font-size:var(--t-note);font-weight:700;color:var(--soft)}#port .good .have b{display:flex;align-items:center;gap:4px;color:var(--shard)}#port .good .have svg{width:22px;height:22px}#port .good .have.yes{color:var(--ink)}
#port .good .pick{padding:0 10px}
#port .roll dl{display:grid;grid-template-columns:1.2fr 1fr;gap:8px 14px;margin:6px 0 10px;font-style:normal;font-size:var(--t-note)}#port .roll dt{font-weight:700}#port .roll dd{margin:0;color:var(--soft)}#port .roll a{display:inline-block;padding:10px 0;color:var(--ink);font-style:normal}
#port .tally{margin-bottom:8px}#port .notches{position:absolute;left:50%;bottom:-6px;height:7px!important;max-width:84%;transform:translateX(-50%)}
/* paid: the half of the tally that is handed over falls away, the old sum is struck out and what is left written beside it */
#port .good{position:relative}#port .half{position:absolute;right:0;top:12px;width:92px;height:46px;pointer-events:none;border:solid transparent;border-width:12px 30px 12px 17px;border-image:var(--tally) 20 50 20 28 fill stretch;animation:port-half .5s ease-in both}@keyframes port-half{from{clip-path:polygon(0 0,100% 0,100% 52%,60% 46%,30% 55%,0 48%)}to{clip-path:polygon(0 0,100% 0,100% 52%,60% 46%,30% 55%,0 48%);transform:translate(14px,46px) rotate(17deg);opacity:0}}
#port .purse s{font-size:var(--t-m);opacity:.6;text-decoration-thickness:2px}#port .purse s+span{animation:ink .3s .15s ease-out both}
#port .place path.new{animation:port-dry 1.2s .2s ease-out both}@keyframes port-dry{from{opacity:.28}}
#port .pips{white-space:nowrap;margin-left:8px;color:var(--shard)}
#port :is(li,p){text-wrap:pretty}#port ol{list-style:none;margin:0;padding:0}#port li{padding:10px 0;border-top:2px solid var(--line);font-size:var(--t-text);line-height:1.28;font-style:italic}#port li small{display:block;font-size:var(--t-note);font-style:normal;color:var(--soft)}#port li.first{font-style:normal}#port li.copy button{display:block;width:100%;text-align:left;font:400 var(--t-m)/1 var(--old);font-style:normal;padding:0}#port li.brass b{font:400 var(--t-m)/1.2 var(--old)}#port li.brass small{padding:3px 0;color:var(--ink)}
@media(hover:hover){#port :is(.place,.way):hover{background:radial-gradient(closest-side,var(--hover),transparent)}}
@media(min-width:620px) and (min-height:481px){#port .places{grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,minmax(0,1fr))}}
@media(max-height:620px){#port h2{font-size:var(--t-xl)}#port :is(.place,.way) b{font-size:var(--t-m)}#port :is(.place,.way) small{font-size:var(--t-note);min-height:16px}}
@media(max-width:350px){#port h2{font-size:var(--t-m)}#port header{gap:7px}#port .purse{font-size:var(--t-l)}#port .purse svg{width:22px;height:22px}#port .done{padding:0 2px}#port .good{grid-template-columns:1fr auto;gap:0 8px}#port .good p{grid-column:1/-1!important}#port .good>svg{display:none}#port .good button{min-width:74px}#port .good b{font-size:var(--t-m)}#port .good p{font-size:var(--t-note)}}
@media(max-height:480px){#port .places{grid-template-columns:repeat(6,1fr);grid-template-rows:minmax(0,1fr)}#port .good{padding:6px 0}#port .over .lean{max-width:680px}#port .under p{margin-bottom:4px}}
`;
const NS = 'http://www.w3.org/2000/svg', el = (tag, cls, into, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; into?.append(e); return e; };
const sv = (tag, at, into) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); into?.append(e); return e; }, pic = (d, into) => sv('path', { d }, sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, into));
const button = (cls, into, text, f) => { const b = el('button', cls, into, text); b.type = 'button'; b.addEventListener('click', f); return b; };

export function createPort(ui, harbour, { closed }) {
  const root = document.documentElement, sheet = el('style', '', document.head, CSS), box = el('section', '', null); void sheet; box.id = 'port'; box.hidden = true; box.setAttribute('role', 'dialog'); box.ariaModal = 'true'; box.ariaLabel = tr('Harbour'); box.tabIndex = -1; ui.append(box);
  let seen = null, seen2 = null, place = '', at = '', held = '', turned = true, paid = null; const dry = new Set();                                                    // the place whose page is open; what was just bought
  const flat = e => !e.getAnimations().length;                              // a page that is being turned cannot be measured
  const has = id => id === 'yacht' || owned(harbour.save, id) > 0;

  const sells = p => Object.keys(GOODS).filter(id => GOODS[id].place === p);
  function state(p) {
    const s = harbour.save; if (p === 'log') return s.voyages ? many(s.voyages, '{0} voyage, {1} won', '{0} voyages, {1} won', s.won) : tr('Empty so far');
    const next = sells(p).map(id => [W.GOODS[id][1], priceOf(s, id)]).filter(g => g[1] !== null).sort((a, b) => a[1] - b[1])[0]; return next ? `${next[0]}, ${next[1]}` : tr('All yours');
  }
  function draw() {
    const s = harbour.save, was = document.activeElement?.dataset?.key; box.textContent = '';
    const chart = el('div', 'chart page', el('div', 'lean still', box)), head = el('header', '', chart); el('h2', '', head, tr('Harbour')); const purse = el('span', 'purse', head); pic(ICON.shards, purse); el('span', '', purse, s.shards); purse.setAttribute('role', 'img'); purse.ariaLabel = many(s.shards, '{0} shard', '{0} shards'); button('done board', head, tr('Done'), close).dataset.key = 'done';
    const map = el('div', 'places', chart), coast = sv('svg', { class: 'coast', 'aria-hidden': 'true' }, map);
    for (const p in DRAWN) {
      const can = p !== 'log' && sells(p).some(id => { const v = priceOf(s, id); return v !== null && v <= s.shards; }), b = button('place' + (can ? ' can' : ''), map, undefined, () => open(p)), g = sv('svg', { viewBox: '-4 0 128 94', 'aria-hidden': 'true' }, b); b.dataset.key = p;
      for (const d of DRAWN[p]) { const id = d.replace('?', ''); sv('path', { d: CHART[id], ...id !== d && (!has(id) ? { class: 'faint' } : !place && dry.has(id) && { class: 'new' }) }, g); }
      el('b', 'strip', b, W.PLACES[p][0]); el('small', '', b, state(p));
    }
    if (!place) dry.clear(); out(map, s); shape(map, coast); seen?.disconnect(); seen = new ResizeObserver(() => { if (flat(chart)) shape(map, coast); }); seen.observe(map); chart.addEventListener('animationend', e => { if (e.target === chart) shape(map, coast); });
    chart.inert = !!place; if (place) leaf(); if (turned) box.querySelector(place ? '.over .lean' : '.lean').classList.add('turned');      // measured first, then turned
    (box.querySelector(`[data-key="${place ? at || 'back' : was || 'done'}"]`) || box.querySelector('.over [data-key]') || box).focus({ preventScroll: true });
  }
  // the way out: a line from the quay for each open route, as far as a flag, with a cross where each voyage was lost. The one that will be sailed is inked firmly
  function out(map, s) {
    const e = button('way', map, undefined, () => open('way')), g = sv('svg', { viewBox: '-4 0 128 94', 'aria-hidden': 'true' }, e), ids = Object.keys(ROUTES).filter(id => opened(s, id)), n = ids.length; e.dataset.key = 'way';
    // how far apart they end, and the bend each takes on the way
    const X = id => 60 + (ids.indexOf(id) - (n - 1) / 2) * 34, at = (id, t) => [60 + (X(id) - 60) * t ** .8 + 5 * Math.sin(t * 5.5 + ids.indexOf(id)) * Math.sin(t * Math.PI), 84 - t * 72]; let d = '';
    for (const id of ids) { const mine = id === s.route, [x, y] = at(id, 1); let l = 'M60 84'; for (let k = 1; k <= 12; k++) l += `L${at(id, k / 12).map(v => v.toFixed(1)).join(' ')}`; sv('path', { class: 'line' + (mine ? '' : ' dim'), d: l }, g); sv('path', { class: 'line' + (mine ? '' : ' dim'), d: s.beat[id] ? `M${x} ${y}V${y - 14}L${x + 13} ${y - 9} ${x} ${y - 4}` : `M${x - 5} ${y - 9}l5 5 5-5M${x} ${y}v-4` }, g); }
    s.log.filter(q => q.how !== 'won' && opened(s, q.route || 'shoals')).slice(-24).forEach((q, i) => { const p = at(q.route || 'shoals', Math.min(1, q.at / ROUTE.length)), x = p[0] + (q.n * 37 + i * 11) % (n > 1 ? 15 : 46) - (n > 1 ? 7 : 23); d += `M${(x - 3).toFixed(1)} ${(p[1] - 3).toFixed(1)}l6 6m0-6l-6 6`; }); sv('path', { class: 'line', d: 'M46 88H74' }, g); if (d) sv('path', { class: 'lost', d }, g);
    el('b', 'strip', e, tr('Way out')); const far = s.far[s.route]; el('small', '', e, n > 1 ? W.ROUTES[s.route][1] : far ? tr('{0} m so far', nr(Math.min(far, ROUTE.length))) : '');
  }
  // the same lines on the page behind it: down from the quay, one to each route. Firm to the one that is chosen, faint to the others that are open, broken off short of a closed one
  function fork(list, g, s) {
    const R = list.getBoundingClientRect(), all = [...list.querySelectorAll('.good')]; if (!R.width || !all.length) return; g.textContent = ''; g.setAttribute('viewBox', `0 0 70 ${list.scrollHeight}`); g.style.height = list.scrollHeight + 'px'; sv('path', { class: 'line', d: 'M2 3H22' }, g); let lost = '';
    all.forEach((row, i) => {
      const id = row.dataset.id, r = row.querySelector('svg').getBoundingClientRect(), y = r.y - R.y + list.scrollTop + r.height / 2, can = opened(s, id), x = 5 + i * 4.5, n = Math.max(3, Math.round(y / 26)), P = t => [x + Math.sin(t * 9 + i * 2) * 1.8, 4 + t * (y - 26)]; let d = 'M' + [x, 3].join(' ');
      for (let k = 1; k <= n; k++) d += 'L' + P(k / n).map(v => v.toFixed(1)).join(' '); if (can) d += `Q${x + 1} ${y - 2} 26 ${y}`; sv('path', { class: 'line' + (id === s.route ? '' : ' dim'), d }, g);
      s.log.filter(q => q.how !== 'won' && (q.route || 'shoals') === id).slice(-6).forEach(q => { const [a, b] = P(.1 + .85 * Math.min(1, q.at / ROUTE.length)); lost += `M${(a - 3).toFixed(1)} ${(b - 3).toFixed(1)}l6 6m0-6l-6 6`; });
    }); if (lost) sv('path', { class: 'lost', d: lost }, g);
  }
  // one coast under the places, whatever the shape of the screen: a headland where something stands, a narrow spit between. Its shore is inked firmly where something is yours.
  // The names stay on water or paper, and the log lies beside the coast
  function shape(map, g) {
    const R = map.getBoundingClientRect(); if (!R.width) return; g.setAttribute('viewBox', `-8 0 ${R.width + 30} ${R.height}`); g.textContent = '';
    const rows = []; for (const b of map.querySelectorAll('.place:not([data-key=log])')) { const r = b.firstChild.getBoundingClientRect(), p = { x: r.x + r.width / 2 - R.x, y: r.y - R.y + r.height * .74, w: r.width, h: r.height, id: b.dataset.key }, row = rows.find(q => Math.abs(q[0].y - p.y) < 20); if (row) row.push(p); else rows.push([p]); }
    const all = rows.flatMap((r, i) => (r.sort((a, b) => a.x - b.x), i % 2 ? r.reverse() : r)), parts = [], mine = id => id === 'ships' || sells(id).some(has);
    for (const p of all) { const l = parts.at(-1)?.at(-1); if (l && Math.hypot(l.x - p.x, (l.y - p.y) / 2) < p.w * 1.5) parts.at(-1).push(p); else parts.push([p]); }           // too far apart: an island of its own
    const water = sv('g', { class: 'water' }, g), land = sv('g', {}, g);
    for (const part of parts) {
      const a = part[0], z = part.at(-1), h = a.h, back = part.length > 1 && z.x < part.at(-2).x ? -1 : 1, first = part === parts[0] ? { ...a, x: a.x - a.w * .8, tip: .5 } : { ...a, x: a.x - a.w * .46, tip: 0 };
      const way = [first, ...part, { ...z, x: z.x + back * z.w * .46, tip: 0 }], pts = [];
      for (let i = 0; i < way.length - 1; i++) {
        const p = way[i], q = way[i + 1], turn = Math.abs(p.y - q.y) > h * .5, bow = turn ? (p.x > R.width / 2 ? R.width + 9 : -1) - (p.x + q.x) / 2 : 0;
        for (let k = 0; k < 16; k++) {
          const u = k / 16, v = pts.length, near = Math.cos(u * Math.PI) ** 2, thick = p.tip === undefined ? 1 : p.tip + (1 - p.tip) * u, thin = q.tip === 0 ? 1 - u : 1;                  // near: 1 at a place, 0 half way
          pts.push({ x: p.x + (q.x - p.x) * u + Math.sqrt(Math.sin(u * Math.PI)) * bow, y: p.y + (q.y - p.y) * u + Math.sin(v * .9) * h * .015, r: h * (.035 + .085 * near ** .7) * thick * Math.sqrt(thin) + Math.sin(v * 2.3) * h * .012, id: u < .5 ? p.id : q.id });
        }
      }
      const side = s => pts.map((p, i) => { const b = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(c.x - b.x, c.y - b.y) || 1, r = Math.max(h * .01, p.r); return [p.x - (c.y - b.y) / l * r * s, p.y + (c.x - b.x) / l * r * s, p.id]; });
      const line = q => 'M' + q.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L'), up = side(-1), low = side(1), spine = line(pts.map(p => [p.x, p.y]));
      for (const [c, k] of [['deep', .60], ['shoal', .54]]) sv('path', { class: c, d: spine, 'stroke-width': (h * k).toFixed(1) }, water);
      sv('path', { class: 'land', d: line([...up, ...low.reverse()]) + 'z' }, land); low.reverse();
      for (const s of [up, low]) for (let i = 0; i < s.length;) { let k = i; while (k < s.length && mine(s[k][2]) === mine(s[i][2])) k++; sv('path', { class: mine(s[i][2]) ? 'shore' : 'shore faint2', d: line(s.slice(i, k + 1)) }, land); i = k; }
    }
  }
  // never scrolled, see leaves.js; what was just pressed is on the leaf that shows. extra(many): what the list looks like in one piece, or as many
  function split(list, page, extra) {
    list.classList.add('whole'); const turns = el('div', 'turns', page), l = leaves(() => list, turns, i => tr(i ? 'Next page' : 'Previous page')), fold = first => { extra?.(true); l.fold(first); if (l.count === 1 && extra) { extra(false); if (list.scrollHeight > list.clientHeight + 1) extra(true); } }; turns.setAttribute('role', 'group'); fold(true);
    const mine = held && list.querySelector(`[data-id="${held}"]`); while (mine && mine.classList.contains('away') && l.at < l.count - 1) l.go(l.at + 1);
    seen2?.disconnect(); let size = ''; seen2 = new ResizeObserver(() => { const now = innerWidth + ' ' + innerHeight; if (now !== size) { if (size) fold(); size = now; } }); seen2.observe(box);
  }
  function leaf() {
    const s = harbour.save, over = el('div', 'over', box), page = el('div', 'leaf page', el('div', 'lean still', over)), head = el('header', '', page); over.addEventListener('click', e => { if (e.target === over) open(''); }); page.setAttribute('role', 'dialog'); page.ariaLabel = W.PLACES[place][0];
    el('h2', '', head, W.PLACES[place][0]); button('done board', head, tr('Back'), () => open('')).dataset.key = 'back'; const under = el('div', 'under', page); el('p', '', under, W.PLACES[place][1]); if (place !== 'log' && place !== 'way') { const purse = el('span', 'purse', under); pic(ICON.shards, purse); if (paid) el('s', '', purse, paid.had).ariaHidden = 'true'; el('span', '', purse, s.shards); }
    const list = el(place === 'log' ? 'ol' : 'div', 'goods', page);
    if (place === 'log') {
      if (!s.log.length) el('li', '', list, tr('No voyages yet.'));
      const text = harbour.lines(matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys'); if (text) { const li = el('li', 'copy', list), b = button('strip', li, tr('Copy my log'), async () => { let ok = true; try { await navigator.clipboard.writeText(text); } catch { ok = false; } say.textContent = tr(ok ? 'Copied. Paste it into a play test report.' : 'This browser does not allow copying here.'); }), say = el('small', '', li, tr('Plain lines for a play test: no name, no date. Nothing is sent.')); b.dataset.key = 'copy'; say.setAttribute('role', 'status'); }
      for (const e of [...s.log].reverse()) { const li = el('li', '', list); el('small', '', li, `${tr('Voyage {0}', e.n)}${s.beat.shoals ? `, ${W.ROUTES[e.route || 'shoals'][1]}` : ''}. ${e.how === 'won' ? W.BOSS[ROUTES[e.route || 'shoals'].boss][2] : W.ENDED[e.how] || W.ENDED.any}, ${e.how === 'won' ? many(e.shards, '{0} shard', '{0} shards') : tr('{0} m out', nr(e.at))}`); li.append(lineOf(e.id)); }
      const brass = el('li', 'brass', list); el('b', '', brass, tr('Scratched in the brass')); for (const id of NOTE_IDS) el('small', '', brass, W.noteOf(id, matchMedia('(pointer:coarse)').matches));
      const roll = el('li', 'brass roll', list), who = el('dl', ''), sure = el('a', '', roll); el('b', '', roll, tr('Made with')); roll.append(who, sure); const v = document.documentElement.dataset.version; if (v) el('small', '', roll, tr('Version {0}', v)); sure.href = 'https://github.com/ttarner/storm-cruiser/blob/main/CREDITS.md'; sure.target = '_blank'; sure.rel = 'noopener'; sure.textContent = tr('Every name and licence');      // the muster roll: who else is aboard, and at what
      for (const [names, at] of [['three.js', tr('Drawing')], ['Juan Pablo del Peral', tr('Letters of the sentences')], ['Ivan Pensionerov', tr('Spread of the waves')], ['MaterialX, Sony Pictures Imageworks', tr('Grain of the wood')], ['David Hoskins, Tommy Ettinger, Mark Jarzynski, Marc Olano', tr('Chance')]]) { el('dt', '', who, names).translate = false; el('dd', '', who, at); }
      return;
    }
    if (place === 'way') {
      for (const id in ROUTES) {
        const [icon, name, text, how] = W.ROUTES[id], can = opened(s, id), row = el('div', 'good' + (can ? '' : ' far'), list), far = Math.min(s.far[id] || 0, ROUTE.length); pic(ICON[icon] || ICON.skull, row); const t = el('div', '', row); el('b', '', t, name);
        row.dataset.id = id; if (can && s.route === id) { const h = el('div', 'have yes', row); pic(ICON.keep, h); h.append(tr('Next voyage')); } else if (can) { const c = button('pick strip', row, tr('This way'), () => { harbour.pickRoute(id); held = id; at = 'back'; draw(); }); c.dataset.key = id; c.ariaLabel = `${tr('This way')}: ${name}`; }
        const say = el('p', '', row, can ? text : how), note = s.beat[id] ? many(s.beat[id], 'Won once.', 'Won {0} times.') : far ? tr('{0} m so far', nr(far)) + '.' : ''; if (can && note) { say.append(' '); el('span', 'been', say, note); }
      }
      list.classList.add('fork'); const g = sv('svg', { class: 'ink', 'aria-hidden': 'true' }, list); let parted = false; const draw2 = many => { parted = many; list.classList.toggle('fork', !many); g.style.display = many ? 'none' : ''; if (!many && flat(page)) fork(list, g, s); };      // the lines join all the ways, so they need all of them on one leaf
      fork(list, g, s); split(list, page, draw2); page.addEventListener('animationend', e => { if (e.target === page && !parted) fork(list, g, s); }); return;
    }
    for (const id of place === 'ships' ? SHIPS : sells(place)) {
      const [icon, name, text] = W.GOODS[id] || W.SHIPS[id], n = owned(s, id), price = id === 'yacht' ? null : priceOf(s, id), row = el('div', 'good' + (has(id) || price <= s.shards ? '' : ' far'), list); row.dataset.id = id; pic(ICON[icon], row);
      const t = el('div', '', row), b = el('b', '', t, name), say = el('p', '', null, text); if (id !== 'yacht' && GOODS[id].price.length > 1) { el('span', 'pips', t, tr('{0} of {1}', n, GOODS[id].price.length)); } void b;
      if (price !== null && price <= s.shards) { const c = button('tally price', row, undefined, () => { const had = harbour.save.shards; if (harbour.buy(id)) { at = held = id; paid = { id, had }; dry.add(id); draw(); paid = null; } }); c.dataset.key = id; pic(ICON.shards, c); c.append(String(price)); notch(c, price); c.ariaLabel = tr('Buy: {0}, {1} shards', name, price); }
      else if (price !== null) { const h = el('div', 'have', row), v = el('b', '', h); pic(ICON.shards, v); v.append(String(price)); h.append(tr('{0} short', price - s.shards)); }
      else if (place === 'ships' && s.ship !== id) { const c = button('pick strip', row, tr('Sail her'), () => { harbour.pickShip(id); held = id; at = 'back'; draw(); }); c.dataset.key = id; }
      else { const h = el('div', 'have yes', row); pic(ICON.keep, h); h.append(tr(place === 'ships' ? 'Sails next' : 'Yours')); }
      row.append(say); if (paid?.id === id) el('i', 'half', row);
    }
    split(list, page);
  }
  function open(p) { const from = place; place = p; at = held = ''; turned = !!p; draw(); turned = false; if (!p && from) box.querySelector(`[data-key="${from}"]`)?.focus({ preventScroll: true }); }
  function close() { if (box.hidden) return; box.hidden = true; box.textContent = ''; seen?.disconnect(); seen2?.disconnect(); place = ''; root.classList.remove('port'); closed(); }
  addEventListener('keydown', e => { if (box.hidden || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); if (place) open(''); else close(); } }, true);
  return { open() { harbour.again(); place = at = ''; box.hidden = false; root.classList.add('port'); turned = true; draw(); turned = false; }, close, get on() { return !box.hidden; } };
}
