// The languages of the game: every word has its line in each file of game/lang, nothing is left over, and our letters can draw it.
//   node tools/tongues.js            the checks, without a browser
//   node tools/tongues.js keys       every English key, one a line
//   node tools/tongues.js todo it    what that language still lacks
//   node tools/tongues.js change     choosing a language on the menu, the next visit and a voyage in it
//   node tools/tongues.js pages it   the real pages in that language at 360, 390 and 844 wide, to tools/out/it/tongue-*.png, and what is cut off
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), url = f => 'file://' + path.join(ROOT, 'game', f + '.js');
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log((ok ? 'ok     ' : 'FAILED ') + what); };
const unescape = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

async function keys() {
  const T = await import(url('tongue')), all = T.asked; await import(url('words')); await import(url('screen'));                                     // the tables ask for every line as they load
  const page = read('index.html'), code = [page.slice(page.indexOf('<script type="module">')), ...fs.readdirSync(path.join(ROOT, 'game')).filter(f => f.endsWith('.js')).map(f => read('game/' + f))], lits = s => [...s.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'"));
  // inside tr(...) and many(...): every string with a letter that is not a test on something
  for (const c of code) for (const m of c.matchAll(/\b(?:tr|many|say|loaded|fail)\(/g)) {
    let i = m.index + m[0].length, d = 1, q = ''; const from = i; for (; d && i < c.length; i++) { const x = c[i]; if (q) { if (x === '\\') i++; else if (x === q) q = ''; } else if (x === "'" || x === '`' || x === '"') q = x; else if (x === '(') d++; else if (x === ')') d--; }
    for (const s of lits(c.slice(from, i - 1).replace(/[=!]== '[^']*'/g, ''))) if (/[A-Za-z]{2}/.test(s)) all.add(s);
  }
  const part = (a, b) => { const i = page.indexOf(a); if (i < 0) throw Error('not found: ' + a); return page.slice(i, page.indexOf(b, i)); };
  for (const m of part('const presets = {', '\n};').matchAll(/^ {2}'?([A-Z][\w ]*?)'?: \{/gm)) all.add(m[1]);
  for (const m of part('const CRAFTS = {', '\n').matchAll(/\['\w+', '([^']+)'/g)) all.add(m[1]); for (const m of part('VIEW_NAME = {', '}').matchAll(/'([^']+)'/g)) all.add(m[1]);
  for (const s of lits(part("$('keys').innerHTML = ", '].map(').replace(/\['[^']*',/g, '[')) ) all.add(s); for (const s of lits(part("all(['N',", ')'))) all.add(s);
  for (const s of lits(part('const onOff = ', '\nlet Q')).filter(s => /^[A-Z]|^\d+ fps/.test(s))) all.add(s);
  const html = part('<div id="ui">', '<script type="importmap">').replace(/<svg.*?<\/svg>|<(\w+) translate="no">.*?<\/\1>/gs, ''); for (const m of html.matchAll(/>([^<>]*[A-Za-z]{2}[^<>]*)</g)) all.add(unescape(m[1].trim())); for (const m of html.matchAll(/(?:aria-label|title)="([^"]+)"/g)) all.add(m[1]);
  return new Set([...all].filter(s => s && !/^[a-z]+$/.test(s) && s !== 'Storm'));                       // a small word alone is the name of an icon or an event
}
// the real page, with the sea stopped behind it: every tab of the settings, the help and the pages before a voyage
async function pages(code) {
  process.env.TONGUE = code; const { open, OUT } = require('./lib'), g = await open({ width: 390, height: 844, touch: true, qa: { rings: 90, segs: 120, gfxSet: { quality: 'low' }, dpr: .25, vol: 16, steps: 8, dt: .1, mode: 'title', set: {} } }), p = g.p;
  await p.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 60000, polling: 100 }); await p.evaluate(() => { __qa.hold = true; }); check(await p.evaluate(c => document.documentElement.lang === c && document.getElementById('tongue').value === c, code), 'the page speaks ' + code);
  const tabs = await p.$$eval('#sheet [role=tab]', b => b.map(x => x.id)), look = async (w, h, n) => {
    const cut = await p.evaluate(() => [...document.querySelectorAll('#ui :is(button,select,h1,h2,h3,p,b,small,label,span,dt,dd,td,li)')].filter(e => e.offsetWidth && !e.matches('.main,#tongue') && e.checkVisibility({ visibilityProperty: true })).filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.left < -1 || r.right > innerWidth + 1 || r.width > 4 && [...e.childNodes].some(n => { if (n.nodeType !== 3 || !n.data.trim()) return false; const g = document.createRange(); g.selectNodeContents(n); const t = g.getBoundingClientRect(); return s.display !== 'inline' && (t.right > r.right + 3 || t.left < r.left - 3) || t.right > innerWidth + 1; }); }).map(e => (e.id || e.tagName) + ': ' + e.textContent.trim().slice(0, 30)));
    check(!cut.length, `${code} ${w} x ${h} ${n} ${cut.slice(0, 5).join(' | ')}`); await p.screenshot({ path: path.join(OUT, `tongue-${w}-${n}.png`) });
  };
  for (const [w, h] of [[360, 640], [390, 844], [844, 390]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(120); await look(w, h, 'title'); await p.evaluate(() => document.getElementById('set1').click());
    for (const t of tabs) { await p.evaluate(t => { document.getElementById(t).click(); for (const d of document.querySelectorAll('#sheet details')) d.open = true; }, t); await p.waitForTimeout(80); await look(w, h, t); }
    await p.evaluate(() => { document.getElementById('shut').click(); document.getElementById('free').click(); }); await p.waitForTimeout(80); await p.keyboard.press('p'); await p.waitForTimeout(80); await look(w, h, 'pause'); await p.evaluate(() => document.getElementById('quit').click()); await p.waitForTimeout(80);
  }
  check(!g.errors.length, 'no errors ' + (g.errors[0] || '')); await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]);
}
// choosing a language on the menu, coming back to it, and a voyage in it
async function change() {
  delete process.env.TONGUE; const { open } = require('./lib'), g = await open({ width: 390, height: 844, touch: true, qa: { tongue: '', lang: 'en-GB', rings: 90, segs: 120, gfxSet: { quality: 'low' }, dpr: .25, vol: 16, steps: 8, dt: .1, mode: 'title' } }), p = g.p, ready = () => p.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 60000, polling: 100 });
  const is = async (c, word) => p.evaluate(([c, w]) => document.documentElement.lang === c && document.getElementById('go').textContent.includes(w) && document.getElementById('tongue-now').textContent === c.toUpperCase(), [c, word]);
  await ready(); check(await is('en', 'Voyage'), 'a device in English gets English'); await Promise.all([p.waitForNavigation(), p.selectOption('#tongue', 'it')]); await ready(); check(await is('it', 'Viaggio'), 'choosing Italian turns the menu to Italian'); check(await p.evaluate(() => localStorage.getItem('open-ocean-tongue') === 'it'), 'and it is kept');
  await p.reload(); await ready(); check(await is('it', 'Viaggio'), 'the next visit is in Italian too'); await p.evaluate(() => document.getElementById('go').click()); await p.waitForFunction(() => __qa.voyage()?.run?.t > 1, null, { timeout: 45000 }); check(await p.evaluate(() => /Rotta|Scafo|Verso la meta/.test(document.getElementById('vs').innerHTML)), 'and so is the voyage');
  check(!g.errors.length, 'no errors ' + (g.errors[0] || '')); await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]);
}
module.exports = { keys };
if (require.main === module) (async () => {
  const [, , cmd, code] = process.argv, K = await keys(), { TONGUES } = await import(url('tongue')), load = async c => (await import(url('lang/' + c))).default;
  if (cmd === 'keys') return console.log([...K].join('\n'));
  if (cmd === 'todo') { const w = await load(code).catch(() => ({})); return console.log([...K].filter(k => !Object.hasOwn(w, k)).join('\n')); }
  if (cmd === 'change') { await change(); process.exit(bad ? 1 : 0); }
  if (cmd === 'pages') { await pages(code); process.exit(bad ? 1 : 0); }
  // % and ; are drawn by the plain face, as in English
  const { wanted } = await import(url('tongue')), hand = read('tools/letters.py'), drawn = new Set([...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 \u00a0%;{}', ...require('child_process').execFileSync('python3', [path.join(__dirname, 'letters.py'), 'has']).toString().trim()]);
  const word = l => new RegExp(`(?<![\\p{L}])(?:${l})(?![\\p{L}])`, 'iu'), ME = { it: word('io|mi|mio|mia|miei|mie|noi|nostr[oaie]'), es: word('yo|mi|mis|me|nosotros|nuestr[oa]s?'), fr: word("je|j['’]\\p{L}+|me|mon|ma|mes|nous|notre|nos"), de: word('ich|mir|mich|mein\\p{L}*|wir|uns|unser\\p{L}*'), pt: word('eu|me|meus?|minhas?|(?<!dez )nós|noss[oa]s?') };
  const { LOG, FIRST } = await import(url('words')), log = new Set([...Object.values(LOG).flat(3), ...[FIRST].flat()].filter(x => typeof x === 'string')), marks = s => [...new Set(s.match(/\{\d\}/g))].sort().join();
  for (const c of Object.keys(TONGUES)) {
    if (c === 'en') continue; const w = await load(c), k = Object.keys(w), left = [...K].filter(x => !Object.hasOwn(w, x)), extra = k.filter(x => !K.has(x)), wrong = k.filter(x => marks(x) !== marks(w[x])), odd = [...new Set(k.flatMap(x => [...w[x]]))].filter(x => !drawn.has(x));
    const me = [...log].filter(x => w[x] && ME[c].test(w[x])), long = [...log].filter(x => w[x]?.length > 112), same = k.filter(x => !w[x] || w[x] === x && x.length > 12 && !/^\{/.test(x));
    check(!left.length, `${c}: every line is there ${left.slice(0, 5).join(' | ')}`); check(!extra.length, `${c}: and none that the game no longer uses ${extra.slice(0, 5).join(' | ')}`); check(!wrong.length, `${c}: the marks to fill in agree ${wrong.join(' | ')}`); check(!odd.length, `${c}: our letters can draw it ${odd.join(' ')}`);
    check(!me.length && !long.length, `${c}: no log line says I or we, and none is over long ${[...me, ...long].join(' | ')}`); check(!same.length, `${c}: nothing is empty or left in English ${same.join(' | ')}`); check(read('sw.js').includes(`lang/${c}`), `${c}: kept for playing without a connection`);
  }
  const pick = [[['it', ['de']], 'it'], [['', ['it-IT', 'en']], 'it'], [['', ['pt-PT']], 'pt'], [['', ['ja', 'de-AT', 'en']], 'de'], [['', ['ja']], 'en'], [[null, []], 'en'], [['xx', ['fr-CA']], 'fr'], [['__proto__', undefined], 'en'], [['', ['en-GB', 'it']], 'en']].filter(([a, b]) => wanted(...a) !== b);
  check(!pick.length, 'the language of the device is found, a choice comes first, English when there is none ' + JSON.stringify(pick)); console.log(bad ? `\n${bad} failed` : '\nAll good'); process.exit(bad ? 1 : 0);
})();
