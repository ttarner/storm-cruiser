// What real players did, beside what the simulated ones do. Reads the lines copied from the game with Settings, Copy my log. See docs/design/playtest.md.
//   node tools/logs.js FILE ...        or paste into it: node tools/logs.js < pasted.txt
//   node tools/logs.js FILE sim=60     simulated voyages for each hand, 40 at first; sim=0 leaves them out and is done at once. With 40 about half a minute for each route
//   node tools/logs.js check           its own test, some seconds
// One voyage a line: SC1 n=12 route=shoals ship=yacht how=longboats at=2140 t=388 level=6 sunk=35 isles=2 shards=24 skills=wave+gust dev=touch
// The text comes from strangers. Only known words and whole numbers are taken from it, and nothing else of it is ever printed, stored or run.
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), load = f => import(pathToFileURL(path.join(__dirname, '../game', f)).href);
const FEW = 20, MOST = 5e6;                                                  // voyages under which the numbers prove little; bytes read from one file
const NUMBERS = { n: [1, 99999], at: [0, 6000], t: [1, 7200], level: [1, 99], sunk: [0, 9999], isles: [0, 20], shards: [0, 9999] }, NEEDED = ['n', 'route', 'ship', 'how', 'at', 't'];
const HANDS = [['casual', {}], ['quick', { luck: .6 }]], ISLES = ['shards', 'yard', 'merchant', 'cursed'];      // as in tools/run.js: every island, and every island with quick hands

// the share in percent with the range it may well lie in (Wilson, 95 of 100): wide when there are few
function share(k, n) { const z = 1.96, p = k / n, d = 1 + z * z / n, m = (p + z * z / (2 * n)) / d, w = z / d * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return { p: 100 * p, lo: 100 * Math.max(0, m - w), hi: 100 * Math.min(1, m + w) }; }
const say = s => `${s.p.toFixed(0)}% (likely ${s.lo.toFixed(0)} to ${s.hi.toFixed(0)}%)`, mid = a => [...a].sort((p, q) => p - q)[a.length >> 1], clock = t => t === undefined ? 'none' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const tally = (list, key) => { const m = new Map(); for (const v of list) m.set(v[key], (m.get(v[key]) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); }, list = t => t.map(([k, c]) => `${k} ${c}`).join(', ');

async function words() {
  const { ROUTE, ROUTES } = await load('route.js'), { SHIPS } = await load('run.js'), { ENDED } = await load('words.js');
  return { length: ROUTE.length, sets: { route: new Set(Object.keys(ROUTES)), ship: new Set(Object.keys(SHIPS)), how: new Set(['won', ...Object.keys(ENDED)]), dev: new Set(['touch', 'keys', 'mouse', 'pad']) }, boss: Object.fromEntries(Object.entries(ROUTES).map(([id, r]) => [id, r.boss])) };
}

// every voyage in a text, whatever stands round it
function read(text, W, seen = new Set()) {
  const out = { voyages: [], twice: 0, odd: 0 };
  for (const m of text.matchAll(/\bSC1((?:[ \t\u00a0]+[a-z]{1,8}=[\w+-]{0,120}){1,20})/g)) {
    const v = {}; let ok = true;
    for (const part of m[1].trim().split(/\s+/)) {
      const i = part.indexOf('='), k = part.slice(0, i), s = part.slice(i + 1);
      if (Object.hasOwn(NUMBERS, k)) { const [a, b] = NUMBERS[k], x = /^\d{1,6}$/.test(s) ? +s : NaN; if (x >= a && x <= b && !Object.hasOwn(v, k)) v[k] = x; else ok = false; }
      else if (Object.hasOwn(W.sets, k)) { if (W.sets[k].has(s) && !Object.hasOwn(v, k)) v[k] = s; else if (k !== 'dev') ok = false; }
    }
    // what cannot have happened: another route's boss, a win or a boss's blow before the end, faster than any ship
    if (ok) ok = NEEDED.every(k => Object.hasOwn(v, k)) && v.at / v.t < 25; if (ok && Object.values(W.boss).includes(v.how)) ok = v.how === W.boss[v.route] && v.at >= W.length - 150; if (ok && v.how === 'won') ok = v.at >= W.length - 150;
    if (!ok) { out.odd++; continue; }
    const id = [...NEEDED, 'level', 'sunk', 'isles', 'shards', 'dev'].map(k => v[k]).join(); if (seen.has(id)) { out.twice++; continue; } seen.add(id); out.voyages.push(v);
  }
  return out;
}

const legs = L => [['first quarter', 0, L / 4], ['second quarter', L / 4, L / 2], ['third quarter', L / 2, L * .75], ['last quarter', L * .75, L], ['at the end, with the boss', L, Infinity]];
const sameAs = (r, id, ship, n, P) => Array.from({ length: n }, (_, s) => r(s + 1, { hands: 1, islands: ISLES, route: id, craft: ship, ...P }));
const partly = (real, sim) => real.hi < sim.lo ? 'players win less often' : real.lo > sim.hi ? 'players win more often' : 'no difference can be told';

async function report(got, W, sims) {
  const all = got.voyages, few = 'the numbers prove little: read them as a hint and watch people play'; console.log(`${all.length} voyage${all.length === 1 ? '' : 's'} read, ${got.twice} dropped as copies, ${got.odd} not understood or not possible`);
  if (!all.length) { console.log('Nothing to compare. A line begins with SC1, see the top of tools/logs.js.'); return; }
  if (all.length < FEW) console.log(`Fewer than ${FEW} voyages: ${few}.`); const voyage = sims ? await require('./player')(load) : null;
  for (const id of W.sets.route) {
    const r = all.filter(v => v.route === id); if (!r.length) continue; const won = r.filter(v => v.how === 'won'), lost = r.filter(v => v.how !== 'won');
    console.log(`\n${id}: ${r.length} voyage${r.length === 1 ? '' : 's'}${r.length < FEW && all.length >= FEW ? `, so ${few}` : ''}\n  won     ${say(share(won.length, r.length))}`); const early = r.filter(v => v.n <= 3); if (early.length && early.length < r.length) console.log(`          among the first three voyages of a log ${say(share(early.filter(v => v.how === 'won').length, early.length))}, ${early.length} voyages`);
    for (const k of ['ship', 'dev']) { const t = tally(r.filter(v => v[k]), k); if (t.length > 1) console.log(`          ${t.map(([w, c]) => `${w} ${r.filter(v => v[k] === w && v.how === 'won').length} of ${c}`).join(', ')}`); }
    console.log(`  time    ${clock(mid(won.map(v => v.t)))} in the middle for the won, ${clock(mid(lost.map(v => v.t)))} for the lost`); if (lost.length) { console.log(`  lost to ${list(tally(lost, 'how'))}`); for (const [name, a, b] of legs(W.length)) { const h = lost.filter(v => v.at >= a && v.at < b); if (h.length) console.log(`          ${name}: ${h.length} (${list(tally(h, 'how'))})`); } }
    if (!sims) continue; const ship = tally(r, 'ship')[0][0], same = r.filter(v => v.ship === ship), real = share(same.filter(v => v.how === 'won').length, same.length); console.log(`  beside ${sims} simulated voyages each in the same ship (${ship}), where players won ${say(real)}`);
    for (const [name, P] of HANDS) { const s = sameAs(voyage, id, ship, sims, P).map(a => ({ how: a.run.phase === 'won' ? 'won' : a.run.cause || 'time', t: a.run.t })), w = s.filter(v => v.how === 'won'), l = s.filter(v => v.how !== 'won'), q = share(w.length, sims); console.log(`          ${name}: won ${say(q)}, ${clock(mid(w.map(v => v.t)))}; lost to ${l.length ? list(tally(l, 'how')) : 'nothing'}. Won: ${partly(real, q)}`); }
  }
  console.log('\nThese are voyages, not people: one player who copies a long log weighs as much as many. Who sends a log chose to.');
}

async function check() {
  let bad = 0; const ok = (yes, t) => { console.log(yes ? '  ok  ' : '  FAIL', t); if (!yes) bad++; }, W = await words(), one = 'SC1 n=12 route=shoals ship=yacht how=longboats at=2140 t=388 level=6 sunk=35 isles=2 shards=24 skills=wave+gust dev=touch', q = t => read(t, W);
  const causes = /const CAUSE = all\(\{(.*?)\}\)/s.exec(fs.readFileSync(path.join(__dirname, '../game/screen.js'), 'utf8')); ok(causes && [...causes[1].matchAll(/(\w+): '/g)].every(m => W.sets.how.has(m[1])), 'knows every cause of loss the game knows');
  let r = q(one); ok(r.voyages.length === 1 && r.voyages[0].at === 2140 && r.voyages[0].how === 'longboats' && r.voyages[0].dev === 'touch', 'reads a line'); r = q(`Hi!\r\n> \`${one}\`\r\n- ${one.replace('n=12', 'n=13')} <b>fun</b>\n\n${one}\n`); ok(r.voyages.length === 2 && r.twice === 1, 'finds lines in quotes, lists and marks, and drops a copy');
  r = q(one + ' extra=1 when=never'); ok(r.voyages.length === 1 && !('extra' in r.voyages[0]), 'a field it does not know is left out');
  const wrong = [['ship=yacht', 'ship=raft'], ['route=shoals', 'route=__proto__'], ['how=longboats', 'how=constructor'], ['how=longboats', 'how=witch'], ['how=longboats', 'how=won'], ['at=2140', 'at=-5'], ['at=2140', 'at=99999'], ['t=388', 't=1e9'], ['t=388', 't=3'], ['n=12 ', '']].map(([a, b]) => q(one.replace(a, b))); ok(wrong.every(r => !r.voyages.length && r.odd === 1), 'refuses what is not a word of the game, not a number or not possible');
  r = q('SC1 $(reboot) n=1\nSC1\nSC2 n=1\n' + '<script>alert(1)</script>'.repeat(50)); ok(!r.voyages.length, 'junk gives nothing'); const t0 = Date.now(); q('SC1 n=1 '.repeat(4e5)); q('SC1' + ' a=1'.repeat(5e5)); ok(Date.now() - t0 < 3000, 'a very long text does not hold it up');
  const s = share(3, 5), none = share(0, 5); ok(Math.round(s.lo) === 23 && Math.round(s.hi) === 88 && none.lo === 0 && Math.round(none.hi) === 43, `3 of 5 won is anything from ${s.lo.toFixed(0)} to ${s.hi.toFixed(0)}%`); ok(partly(share(5, 100), share(60, 100)) === 'players win less often' && partly(share(3, 5), share(20, 40)) === 'no difference can be told', 'speaks of a difference only when the ranges lie apart');
  const said = [], log = console.log; console.log = t => said.push(t); try { await report(q(one + '\n' + one.replace('n=12', 'n=13').replace('how=longboats at=2140', 'how=won at=3850') + ' name=somebody'), W, 2); } finally { console.log = log; } const text = said.join('\n'); ok(/prove little/.test(text) && /longboats 1/.test(text) && /third quarter: 1/.test(text) && /casual: won/.test(text) && !/somebody/.test(text), 'the report says where ships are lost, that two voyages prove little, and prints nothing it was not asked to');
  console.log(bad ? `\n${bad} checks failed` : '\nAll good'); process.exit(bad ? 1 : 0);
}

(async () => {
  const args = process.argv.slice(2); if (args[0] === 'check') return check(); const opt = args.find(a => /^sim=\d+$/.test(a)), sims = opt ? Math.min(500, +opt.slice(4)) : 40, files = args.filter(a => a !== opt);
  if (!files.length && process.stdin.isTTY) { console.log('Paste the lines, then Ctrl D. Or: node tools/logs.js FILE'); } const W = await words(), seen = new Set(), got = { voyages: [], twice: 0, odd: 0 };
  for (const f of files.length ? files : [0]) { let text = fs.readFileSync(f, 'utf8'); if (text.length > MOST) { console.log('Only the first 5 MB are read.'); text = text.slice(0, MOST); } const r = read(text, W, seen); got.voyages.push(...r.voyages); got.twice += r.twice; got.odd += r.odd; }
  await report(got, W, sims);
})().catch(e => { console.error(e.code === 'ENOENT' ? 'There is no such file.' : e); process.exit(1); });
