// Checks and pictures of the voyage's screen, without the sea: the real styles and controls of index.html with made-up voyages.
//   FIT=1 in front: with large text and the helm on the right
//   node tools/screen.js            all checks
//   node tools/screen.js 390 844    only the widths named; 'hands' for touch, keys and drawing alone. Parts can run side by side
//   node tools/screen.js pictures   tools/out/screen-*.png, with widths after it if wanted
const fs = require('fs'), http = require('http'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'out', process.env.TONGUE || '', process.env.FIT ? 'fit' : '');
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), css = src.match(/<style>[\s\S]*?<\/style>/)[0], ui = src.slice(src.indexOf('<div id="ui">'), src.indexOf('<div id="msg"'));
const html = `<!DOCTYPE html><html lang="en" class="ready"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${css}
<style>body{background:linear-gradient(#9cc7d8 0 22%,#2a7f92 22%,#0d4256)}.night body{background:linear-gradient(#16222e 0 22%,#0c2a38 22%,#04121a)}#nav,#bar,#hint,#toast,.menu{display:none!important}</style></head><body>${ui}<script type="module">
const tongue = await import('/game/tongue.js'); await tongue.speak('${process.env.TONGUE || 'en'}'); document.documentElement.lang = tongue.tongue(); tongue.page(document.getElementById('ui')); const { createScreen } = await import('/game/screen.js'), { newRun } = await import('/game/run.js');
const log = window.log = [], hook = n => () => log.push(n);
window.newRun = newRun; window.screenUi = createScreen(document.getElementById('ui'), { again: hook('again'), leave: hook('leave'), pause: hook('pause'), ended: () => !window.slow, hurry: () => { log.push('hurry'); window.slow = false; }, dock: hook('dock'), nth: () => 5, lost: () => 8, end: r => ({ n: 5, line: 'Salute of seven guns from the galleon, all of them loaded.', first: !!window.firstWin || !!r.opens, boss: r.boss?.kind || 'ghost', route: r.route || 'shoals', opened: r.opens || [], ways: r.opens ? 3 : 1, total: r.phase === 'won' ? 42 : 12, aim: r.phase === 'won' ? { id: 'planks', price: 15, short: 0 } : { id: 'cruiser', price: 60, short: 48 } }) });
window.read = { knots: 13.6, wind: 21.4, from: 'S', turn: -90 }; window.steer = 0; const k = document.getElementById('stick'); k.addEventListener('pointerdown', e => k.setPointerCapture(e.pointerId)); k.addEventListener('pointermove', () => steer++);
window.points = [{ id: 'yard1', kind: 'yard', x: 900, y: 300, on: false, metres: 163 }, { id: 'cursed1', kind: 'cursed', x: -400, y: 260, on: false, metres: 412 }]; window.dt = 1 / 60; window.last = [];
window.make = o => { const r = newRun(1, undefined, { spells: ['wave', 'shield'] }); r.along = 810; r.storm = 486; r.level = 4; r.xp = 11; r.shards = 24; r.islands = [{ id: 'yard1' }, { id: 'cursed1' }]; r.track = Array.from({ length: 13 }, (_, i) => [i * 62, Math.round(Math.sin(i * .9) * 60)]); r.track.splice(7, 0, [430, 90, 'yard']); return Object.assign(r, o); }; window.run = make({});
window.frame = () => { screenUi.draw(run, dt, points, read); const i = screenUi.input(); if (i.dodge || i.cast >= 0 || i.pick != null) last.push({ ...i }); };
const loop = () => { if (!window.held) frame(); requestAnimationFrame(loop); }; screenUi.show(); loop(); window.up = true;
</script></body></html>`;
const FIT = process.env.FIT, ARGS = process.argv.slice(2), WIDE = ARGS.map(Number).filter(Boolean), PICS = ARGS.includes('pictures'), HANDS = !ARGS.length || ARGS.includes('hands');
const SIZES = [[390, 844], [844, 390], [1280, 800], [360, 640], [320, 568], [820, 1180]].filter(([w]) => WIDE.length ? WIDE.includes(w) : !ARGS.includes('hands')), sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log((ok ? 'ok    ' : 'FAIL  ') + what); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end(html); } if (!f.startsWith(ROOT + '/game/') || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', 'text/javascript'); r.end(fs.readFileSync(f)); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.once('listening', r));
  if (ARGS.includes('serve')) return console.log(`http://localhost:${srv.address().port}`);
  const browser = await chromium.launch(), errors = [];
  const open = async (w, h, more = {}) => { const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000, ...more }), p = await ctx.newPage(); if (FIT) await p.addInitScript(() => { window.fitted = ' big starboard'; localStorage.setItem('storm-cruiser-fit', '{"text":"large","helm":"right"}'); }); p.on('pageerror', e => errors.push(e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.up); await sleep(80); return p; };
  const state = (p, o, cls = '') => p.evaluate(([o, cls]) => { document.documentElement.className = 'ready ' + cls + (window.fitted || ''); window.run = make(o); }, [o, cls]);
  const SCENE = {
    fight: { hull: 74, spells: [{ id: 'wave', cool: 0, max: 12 }, { id: 'shield', cool: 8.4, max: 14 }], dodge: { cool: 1.5, safe: 0 } },
    first: { level: 1, xp: 3, shards: 0, spells: [{ id: 'wave', cool: 0, max: 12 }, null] },
    storm: { hull: 22, along: 1134, storm: 1164, inStorm: true, spells: [{ id: 'lightning', cool: 0, max: 9 }, { id: 'fog', cool: 0, max: 16 }] },
    boss: { hull: 61, along: 3850, storm: 3700, boss: { kind: 'leviathan', hp: 2100, most: 4600, stage: 1 } },
    opened: { phase: 'won', along: 3850, storm: 3780, t: 694, visited: ['a', 'b', 'c'], shards: 42, sunk: { longboat: 131, ghost: 1 }, boss: { kind: 'ghost' }, opens: ['tides', 'deep'] },
    choice: { phase: 'choosing', offer: { kind: 'replace', id: 'lightning', cards: ['wave', 'shield'], back: { kind: 'level', cards: ['lightning', 'heavy', 'planks'] } } },
    level: { phase: 'choosing', offer: { kind: 'level', cards: ['wind', 'still', 'planks'] } },
    trade: { phase: 'choosing', shards: 9, offer: { kind: 'trade', cards: ['mend', 'lesson'] } }, curse: { phase: 'choosing', offer: { kind: 'curse', cards: ['blood', 'hourglass'] } },
    sunk: { phase: 'sunk', cause: 'galleons', hull: 0, t: 387, visited: ['yard1'], sunk: { longboat: 31, tentacle: 4 } }, won: { phase: 'won', along: 3850, storm: 3780, t: 694, visited: ['a', 'b', 'c'], shards: 42, sunk: { longboat: 131, ghost: 1 } },
  };
  if (PICS) {
    for (const [w, h] of SIZES.slice(0, 3)) {
      const p = await open(w, h);
      for (const s in SCENE) { await state(p, SCENE[s]); await sleep(['fight', 'first', 'storm', 'boss'].includes(s) ? 220 : 460); await p.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => 0)))); await p.screenshot({ path: path.join(OUT, `screen-${w}-${s}.png`) }); }
      for (const n of ['helm', 'dodge', 'storm']) { await state(p, SCENE.fight); await p.evaluate(n => screenUi.note(n), n); await sleep(900); await p.screenshot({ path: path.join(OUT, `screen-${w}-note-${n}.png`) }); await p.evaluate(() => screenUi.note('')); await sleep(800); }
      await p.context().close();
    }
  } else {
    for (const [w, h] of SIZES) for (const notch of w === 320 ? [0] : [0, 1]) {
      const p = await open(w, h), name = `${w} x ${h}${notch ? ' with safe areas' : ''}`;
      if (notch) await p.addStyleTag({ content: w < h ? ':root{--st:47px!important;--sb:34px!important}' : ':root{--sl:47px!important;--sr:47px!important;--sb:21px!important}' }) && await p.evaluate(() => dispatchEvent(new Event('resize')));
      await state(p, SCENE.storm); await sleep(120);
      const m = await p.evaluate(() => {
        const box = s => [...document.querySelectorAll(s)].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => { const r = e.getBoundingClientRect(); return { s: e.className || e.id, x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height }; }).filter(r => r.w);
        const all = box('#stick, #vs .pad button, #vs .top>*:not(.low3), #vs .dials p, #vs .grow p, #vs .mark'), gap = (a, b) => Math.hypot(Math.max(0, a.x - b.r, b.x - a.r), Math.max(0, a.y - b.b, b.y - a.b));
        let least = 1e9, who = '', keep = 1e9; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { const g = gap(all[i], all[j]); if (g < least) { least = g; who = all[j].s + ' / ' + all[i].s; } }
        const act = box('#stick, #vs .pad button'); for (let i = 0; i < act.length; i++) for (let j = 0; j < i; j++) keep = Math.min(keep, gap(act[i], act[j]));
        const t = document.querySelector('#vs .track').getBoundingClientRect(), at = s => (document.querySelector('#vs .' + s).getBoundingClientRect().x - t.x) / t.width;
        return { least, who, keep, min: Math.min(...box('#vs .pad button').map(r => Math.min(r.w, r.h))), out: all.filter(r => r.x < 0 || r.y < 0 || r.r > innerWidth || r.b > innerHeight).length, ship: at('ship'), storm: at('front'), goal: at('goal') };
      });
      check(m.min >= 64 && m.keep >= 12 && m.least >= 6 && !m.out, `${name}: smallest button ${m.min}, controls ${m.keep.toFixed(0)} px apart, nearest of all ${m.least.toFixed(0)} (${m.who}), ${m.out} cut off`);
      check(Math.abs(m.ship - 1134 / 3780) < .005 && Math.abs(m.storm - 1164 / 3780) < .005 && Math.abs(m.goal - 1) < .001, `${name}: ship ${(m.ship * 100).toFixed(1)}%, storm ${(m.storm * 100).toFixed(1)}% on the line`);
      await state(p, notch ? SCENE.first : SCENE.fight); const notes = await p.evaluate(async () => {                       // every note of the first voyage: whole, on the screen, on no control
        const out = [], { NOTE_IDS } = await import('/game/notes.js'); screenUi.note(''); await new Promise(r => setTimeout(r, 750));
        for (const id of NOTE_IDS) {
          screenUi.note(id); await new Promise(r => setTimeout(r, 90)); const n = document.querySelector('#vs .nail'), r = { l: n.offsetLeft, t: n.offsetTop }; r.r = r.l + n.offsetWidth; r.b = r.t + n.offsetHeight;
          const over = [...document.querySelectorAll('#stick, #vs .pad button, #vs .top>*:not(.low3), #vs .dials p')].filter(e => e.offsetWidth).filter(e => { const q = e.getBoundingClientRect(); return q.left < r.r - 7 && q.right > r.l + 7 && q.top < r.b - 7 && q.bottom > r.t + 7; }); if (!n.textContent || r.l < 0 || r.r > innerWidth || r.t < 0 || r.b > innerHeight || over.length) out.push(id + ' ' + JSON.stringify(r) + over.map(e => e.className || e.id));
          screenUi.note(''); await new Promise(r => setTimeout(r, 700));
        } return out;
      }); check(!notes.length, `${name}: the notes in the brass cover nothing ${notes}`);
      const near = { least: 1e9, cut: 0 }; for (const [wet, note] of [[false, ''], [true, ''], [false, 'storm'], [true, 'shards']]) { const o = await p.evaluate(async ([wet, note]) => {
        held = true; run.phase = 'sailing'; run.inStorm = wet; screenUi.note(note); await new Promise(r => setTimeout(r, 750)); screenUi.draw(run, dt, points, read); const R = s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()).filter(r => r.width), fixed = R('#stick, #vs .pad button, #vs .top>*:not(.low3), #vs .dials p, #vs .grow p, #vs .hull .in' + (note ? ', #vs .nail' : '')); let least = 1e9, cut = 0, who = '';
        for (let a = 0; a < 360; a += 5) for (const b of [0, 8, 90, 180]) {
          points.forEach((q, i) => { const g = (a + i * b) * Math.PI / 180; q.x = innerWidth / 2 + Math.cos(g) * 3000; q.y = innerHeight / 2 + Math.sin(g) * 3000; }); screenUi.draw(run, dt, points);
          const m = R('#vs .mark'); if (m.length !== 2) cut++; m.push(...fixed); for (let i = 0; i < 2; i++) { const r = m[i]; if (r.x < 12 || r.y < 0 || r.right > innerWidth - 12 || r.bottom > innerHeight - 12) cut++; for (let j = i + 1; j < m.length; j++) { const o = m[j]; const d = Math.hypot(Math.max(0, r.x - o.right, o.x - r.right), Math.max(0, r.y - o.bottom, o.y - r.bottom)); if (d < least) { least = d; who = `${wet ? 'in the storm ' : ''}${note} ${r.x | 0},${r.y | 0} on ${o.x | 0},${o.y | 0}`; } } }
        }
        run.inStorm = false; screenUi.note(''); held = false; return { least, cut, who };
      }, [wet, note]); if (o.least < near.least) Object.assign(near, { least: o.least, who: o.who }); near.cut += o.cut; }
      check(near.least >= 4 && !near.cut, `${name}: island arrows all the way round keep ${near.least.toFixed(0)} px clear (${near.who}), ${near.cut} cut off`);
      const words = await p.evaluate(async () => {                  // the news, a note under the instruments and an arrow, whichever comes first: seen on a phone lying on one another
        const out = [], nap = ms => new Promise(r => setTimeout(r, ms)), box = s => document.querySelector(s).getBoundingClientRect(), over = (a, b) => a.width && b.width && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0; run.phase = 'sailing'; points[0].x = innerWidth / 2 + 40; points[0].y = -3000; points[1].on = true;
        for (const first of ['news', 'note', 'alone']) {
          if (first === 'note') { screenUi.note('storm'); await nap(400); } screenUi.event({ type: 'loot', kind: 'crate', amount: 8 }); if (first === 'news') { await nap(300); screenUi.note('storm'); } await nap(700);
          const n = box('#vs .news'), g = box('#vs .nail'), m = box('#vs .mark'), t = box('#vs .low3'), on = document.querySelector('#vs .news').classList.contains('on'); if (!on) out.push('no news'); if (first !== 'alone' && over(n, g)) out.push(first + ': note on news'); if (over(n, m)) out.push(first + ': arrow on news'); if (first !== 'alone') { const r = document.createRange(); r.selectNodeContents(document.querySelector('#vs .nail span')); if (over(r.getBoundingClientRect(), t) || r.getBoundingClientRect().top < t.bottom + 2) out.push('instruments on the note'); }
          screenUi.note(''); await nap(2400);
        } points[1].on = false; return out;
      }); check(!words.length, `${name}: news, notes and arrows keep off one another ${words}`);
      const ships = await p.evaluate(() => {
        held = true; run.phase = 'sailing'; let bare = 0, faint = 0, n = 0; const W = innerWidth, H = innerHeight; points.ships = [{ x: 0, y: 0, r: 45 }, { x: W / 2, y: H / 2, r: 30 }];
        for (let a = 0; a < 360; a += 5) for (const [u, v] of [[.08, .4], [.08, .6], [.92, .45], [.5, .3], [.3, .7]]) {
          points.ships[0].x = u * W; points.ships[0].y = v * H; points.forEach((q, i) => { const g = (a + i * 180) * Math.PI / 180; q.x = W / 2 + Math.cos(g) * 3000; q.y = H / 2 + Math.sin(g) * 3000; }); screenUi.draw(run, dt, points);
          for (const e of document.querySelectorAll('#vs .mark')) { const r = e.getBoundingClientRect(); if (!r.width) continue; n++; const x = r.x + r.width / 2, y = r.y + r.height / 2; if (e.classList.contains('faint')) faint++; else if (points.ships.some(s => Math.abs(s.x - x) < s.r + 29 && Math.abs(s.y - y) < s.r + 29)) bare++; }
        }
        delete points.ships; screenUi.draw(run, dt, points); held = false; return { bare, faint, n };
      });
      check(ships.n > 300 && !ships.bare, `${name}: of ${ships.n} arrows none lies on a ship, ${ships.faint} go faint`);
      for (const s of ['choice', 'level', 'trade', 'curse', 'sunk', 'won', 'opened']) {
        await state(p, SCENE[s]); await sleep(60); await p.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => 0)))); 
        const f = await p.evaluate(() => { const v = document.querySelector('#vs .veil'), r = v.querySelector('.panel').getBoundingClientRect(), b = Math.min(...[...v.querySelectorAll('button')].map(b => b.offsetHeight)); return { fits: (v.scrollHeight <= v.clientHeight || window.fitted && innerWidth < 350 && getComputedStyle(v).overflowY === 'auto') && v.scrollWidth <= v.clientWidth && r.x >= 0 && r.y >= 0, h: r.height, b }; });
        check(f.fits && f.b >= 44, `${name}: ${s} fits, ${f.h.toFixed(0)} px high, buttons ${f.b}`);
      }
      await p.context().close();
    }

    if (HANDS) {
    const p = await open(390, 844), cdp = await p.context().newCDPSession(p), mid = s => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, s);
    // touchEnd lists the fingers that lift
    const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), got = async () => { await sleep(60); return p.evaluate(() => { const l = window.last; window.last = []; return l; }); };
    await state(p, {}); await sleep(60); await got();
    const k = { ...await mid('#stick'), id: 1 }, s0 = { ...await mid('.s0'), id: 2 }, d = { ...await mid('.pad .d'), id: 2 }, s1 = { ...await mid('.s1'), id: 2 };
    await touch('touchStart', [k]); const seen = [];
    for (const b of [s0, d, s1]) { k.x += 6; await touch('touchMove', [k]); await touch('touchStart', [k, b]); seen.push(...await got()); k.x += 6; await touch('touchMove', [k, b]); await touch('touchEnd', [b]); }
    check(seen.length === 3 && seen[0].cast === 0 && seen[1].dodge === 1 && seen[2].cast === 1 && await p.evaluate(() => steer) >= 4, `two fingers: helm moving, each press counted once as it lands ${JSON.stringify(seen)}`);

    await touch('touchStart', [k, s0]); await got(); await state(p, SCENE.choice); await sleep(60);
    const o = { ...await mid('.opt'), id: 3 };
    await touch('touchStart', [k, s0, o]); await touch('touchEnd', [o]); check(!(await got()).length, 'choice: a press in the first 0.4 s is ignored');
    await sleep(450); await touch('touchMove', [k, { ...o, id: 2 }]); await touch('touchEnd', [{ ...o, id: 2 }]); check(!(await got()).length, 'choice: a finger held from the fight chooses nothing');
    await touch('touchStart', [k, o]); await touch('touchEnd', [o]); await sleep(300); let g = await got(); check(g.length === 1 && g[0].pick === 0, 'choice: a new touch does'); await touch('touchEnd', [k]);

    const q = await open(1280, 800);
    for (const [key, pick] of [['1', 0], ['2', 1], ['3', 'keep']]) { await state(q, SCENE.choice); await sleep(60); await q.keyboard.press(key); await sleep(420); await q.keyboard.press('j'); await q.keyboard.press('Space'); await q.keyboard.press(key); await sleep(330); g = await q.evaluate(() => { const l = window.last; window.last = []; return l; }); check(g.length === 1 && g[0].pick === pick, `key ${key} picks ${pick}, once, and not too early`); }
    await state(q, {}); await sleep(60); for (const key of ['j', 'k', 'Space']) { await q.keyboard.down(key); await q.keyboard.down(key); await q.keyboard.up(key); await sleep(40); } await sleep(120);
    g = await q.evaluate(() => { const l = window.last; window.last = []; return l; }); check(g.length === 3 && g[0].cast === 0 && g[1].cast === 1 && g[2].dodge === 1, 'keys J, K, Space; repeats ignored ' + JSON.stringify(g));
    await q.click('.halt'); await q.evaluate(() => { dt = 0; }); await sleep(60); await q.keyboard.press('j'); await sleep(40); check(await q.evaluate(() => log.join() === 'pause' && !last.length), 'pause: one call, spells silent'); await q.evaluate(() => { dt = 1 / 60; });
    await state(q, SCENE.won); await sleep(480); await q.click('.veil .go .main'); await state(q, SCENE.sunk); await sleep(480); await q.focus('.veil .go button:last-child'); await q.keyboard.press('Enter'); check(await q.evaluate(() => log.join()) === 'pause,dock,leave', 'after a win that pays for something the harbour comes first; Main menu, by mouse and by keyboard');
    for (const how of ['tap', 'key']) {
      await q.evaluate(() => { log.length = 0; }); await state(q, {}); await sleep(60); await q.evaluate(() => { window.slow = true; }); await state(q, SCENE.sunk); await sleep(300); const press = () => how === 'tap' ? q.mouse.click(640, 400) : q.keyboard.press('Space'); await press(); await sleep(60); const soon = await q.evaluate(() => log.length || !!document.querySelector('.veil .end'));
      await sleep(800); const away = await q.evaluate(() => ['.top', '.pad', '#stick'].every(s => getComputedStyle(document.querySelector(s)).visibility === 'hidden')); await press(); await sleep(480); const now = await q.evaluate(() => [log.join(), !!document.querySelector('.veil .end'), document.querySelector('.through').hidden]);
      await state(q, {}); await sleep(250); const back = await q.evaluate(() => ['.top', '.pad', '#stick'].every(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return getComputedStyle(e).visibility === 'visible' && r.top >= 0 && r.bottom <= innerHeight; }));
      check(!soon && away && now.join() === 'hurry,true,true' && back, `the page waits while she goes down, the instruments leave, a ${how} brings it, and a new voyage has them back ` + [soon, away, now, back]);
    }

    const quiet = await q.evaluate(async () => {
      held = true; await new Promise(r => setTimeout(r, 50)); run = make({}); let n = 0; const seen = new MutationObserver(l => { n += l.length; }); frame(); await 0; seen.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
      for (let i = 0; i < 600; i++) screenUi.draw(run, dt, points, read); await new Promise(r => setTimeout(r)); const still = n; n = 0;
      const t = performance.now(); for (let i = 0; i < 3600; i++) { run.along += 4 / 60; run.storm += 3.5 / 60; const s = run.spells[0]; s.cool = s.cool > 0 ? s.cool - 1 / 60 : 12; screenUi.draw(run, dt, points, read); } const ms = (performance.now() - t) / 3600; await new Promise(r => setTimeout(r)); return { still, busy: n / 60, ms };
    });
    check(quiet.still === 0, `600 frames with nothing new touch the page ${quiet.still} times; a busy voyage about ${quiet.busy.toFixed(0)} times a second`);
    const flash = await q.evaluate(async () => { const f = document.querySelectorAll('#vs .edge')[1], n = () => f.getAnimations().length; run = make({ hull: 80 }); frame(); const a = n(); run.hull -= .07; frame(); const b = n(); run.hull -= 6; frame(); return [a, b, n()]; }); check(flash.join() === '0,0,1', 'the edge flashes for a blow, not for the storm or a new voyage');
    const left = await q.evaluate(() => { run = make({}); frame(); screenUi.hide(); let hit = 0; const e = new KeyboardEvent('keydown', { code: 'Space', cancelable: true, bubbles: true }); if (!document.body.dispatchEvent(e)) hit++; const a = document.querySelectorAll('#vs').length + hit + [...document.querySelectorAll('style')].filter(s => s.textContent.includes('#vs')).length; screenUi.show(); frame(); return [a, document.querySelectorAll('#vs').length]; }); check(left[0] === 0 && left[1] === 1, 'hide leaves no element, style or key behind; show brings it back');
  }
  }
  check(!errors.length, 'no errors ' + errors.join(' | ')); await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
