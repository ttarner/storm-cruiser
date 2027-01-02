// The menus with the real page and sea. One test per run, about a minute.
//   node tools/menu.js chart      the small chart turns with the camera in every view, the large one does not
//   node tools/menu.js lists      the game's own lists: languages and graphics, by finger and by keys
//   node tools/menu.js flow       title, free sailing, pause, settings, voyage and back, with fingers, mouse and keys
//   node tools/menu.js fit        every page of the settings, plain and with large text; what the choices do
//   node tools/menu.js pictures   tools/out/menu-*.png at five sizes, with a painted stand-in for the sea
const { open, OUT } = require('./lib'), path = require('path');
const small = { rings: 90, segs: 120, gfxSet: { quality: 'low' }, dpr: .25, vol: 16, steps: 8, dt: .1, mode: 'title' };
let bad = 0; const check = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok    ' : 'FAILED', t); };
const frames = async (p, n) => { const f = await p.evaluate(() => __qa.frames || 0); await p.waitForFunction(x => (__qa.frames || 0) >= x, f + n, { timeout: 45000, polling: 30 }); };
const ready = p => p.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 60000, polling: 100 });
const still = p => p.evaluate(() => Promise.race([new Promise(r => setTimeout(r, 4000)), Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => 0)))]).then(() => 0));      // pages have finished turning
const WIDE = process.argv.slice(3).map(Number).filter(Boolean);        // node tools/menu.js pictures 390 looks at this width alone
const tests = {
  // the small chart lies as the camera looks, and so does the wind on it; the large one has north up
  async chart() {
    const VIEWS = ['chase', 'deck', 'iso'], to = async v => { for (let i = 0; i < 3 && await p.evaluate(() => __qa.host.view) !== v; i++) { await p.tap('#cam'); await frames(p, 3); } };
    const g = await open({ width: 402, height: 874, touch: true, scale: 2, qa: { ...small, mode: 'free' } }), p = g.p; await ready(p); await frames(p, 4);
    const vane = () => p.evaluate(() => +document.getElementById('vane').getAttribute('transform').match(/-?\d+/)[0]), lie = h => p.evaluate(async h => { const { K } = __qa, t = performance.now(); while (performance.now() - t < 2500) { K.x = 120; K.z = 40; K.h = h; K.r = 0; await new Promise(requestAnimationFrame); } }, h), apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
    const all = [['north', -Math.PI / 2], ['east', 0], ['south', Math.PI / 2], ['west', Math.PI]], seen = {}, looks = {};
    for (const v of VIEWS) { await to(v); const r = seen[v] = {}; for (const [n, h] of all) { await lie(h); r[n] = await vane(); await p.locator('#nav').screenshot({ path: path.join(OUT, `chart-${v}-${n}.png`) }); } const said = `${v}: ` + JSON.stringify(r);
      // astern of her the camera swings round only while she sails, so there it is measured against the camera itself
      const eye = await p.evaluate(() => { const c = __qa.C; return Math.atan2(c.t[2] - c.p[2], c.t[0] - c.p[0]) * 180 / Math.PI; }); check(v === 'deck' ? apart(r.north - 90, r.east) < 25 && apart(r.north - 180, r.south) < 25 && apart(r.north + 90, r.west) < 25 : all.every(([n]) => apart(r[n], r.north) < 25), (v === 'deck' ? 'the page turns with the camera. ' : 'the camera stands still, and so does the page. ') + said); looks[v] = r.west + eye; }
    check(apart(looks.chase, looks.iso) < 25, 'up on the page is up on the screen, astern and from above');
    await to('iso'); await lie(0); const was = await vane(); await p.mouse.move(150, 420); await p.mouse.down(); await p.mouse.move(300, 420, { steps: 8 }); await p.mouse.up(); await lie(0); check(apart(await vane(), was) > 5, `a hand on the camera turns the page too: ${was}, then ${await vane()}`);
    await p.tap('#chart'); await p.waitForTimeout(600); check(apart(await vane(), seen.deck.north) < 25, 'the large chart has north up');
    return g;
  },
  // the lists: drawn by the game, never by the device
  async lists() {
    const g = await open({ width: 402, height: 874, touch: true, qa: { ...small, gfxSet: { quality: 'low' } } }), p = g.p, shot = async n => { await still(p); await p.screenshot({ path: path.join(OUT, n + '.png') }); }, up = () => p.evaluate(() => !!document.querySelector('#leaf:popover-open')), inside = () => p.evaluate(() => { const r = document.getElementById('leaf').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }); await ready(p); await still(p);
    check(await p.evaluate(() => [...document.querySelectorAll('select')].every(s => s.inert && s.nextElementSibling?.matches('.ask'))), 'no list of the device can be reached');
    await p.tap('#tongue-ask'); check(await up() && await inside() && await p.evaluate(() => document.activeElement.textContent === 'English'), 'the languages unfold, on the one in use'); await shot('list-tongue'); await p.keyboard.press('Escape'); check(!await up() && await p.isVisible('#go'), 'Escape folds only the list');
    await p.tap('#set1'); await p.tap('#t-gfx'); await p.tap('#g-quality-ask'); check(await up() && await inside(), 'the qualities unfold'); await shot('list-quality'); await p.touchscreen.tap(60, 165); await p.waitForTimeout(100); check(!await up() && await p.isVisible('#sheet'), 'a tap beside it folds it');
    await p.tap('#finer'); check(await p.isVisible('#try') && !await p.isVisible('#g-quality-ask'), 'the fine tuning has the page to itself, with a way back'); await p.tap('#g-plants-ask'); check(await inside(), 'near the foot it unfolds where there is room'); await shot('list-up'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    check(await p.evaluate(() => document.getElementById('g-plants').value === 'normal' && __qa.gfx().quality === 'custom' && document.activeElement.id === 'g-plants-ask' && /Normal/.test(document.activeElement.getAttribute('aria-label'))) && !await up(), 'keys choose, and the choice counts');
    return g;
  },
  async flow() {
    const g = await open({ width: 390, height: 844, touch: true, qa: small }), p = g.p, see = async s => { await p.waitForTimeout(60); await still(p); return p.isVisible(s); }; await ready(p); await p.waitForTimeout(1000);
    check(await see('#go') && await see('#free') && !await see('#bar') && !await see('#stick'), 'the game opens on the main menu alone');
    const at = () => p.evaluate(() => [__qa.K.u, __qa.K.thr, __qa.host.craft, __qa.host.view, __qa.host.playing].join()); await p.keyboard.down('w'); for (const k of 'bcgpmh') await p.keyboard.press(k); await p.keyboard.press('Escape'); await frames(p, 6); await p.keyboard.up('w');
    check(await p.evaluate(() => Math.abs(__qa.K.u) < .6 && __qa.host.craft === 'yacht' && __qa.host.playing), 'sailing keys do nothing there, and the sea goes on: ' + await at());
    await p.tap('#set1'); check(await see('#sheet') && !await see('#go'), 'Settings opens from the title'); await p.tap('#t-gfx'); check(!await see('#trialbox') && !await see('#try') && await see('#opts'), 'graphics without the ship trial'); await p.keyboard.press('Escape'); check(await see('#go'), 'and closes back to it');
    await p.tap('#free'); check(await see('#bar') && await see('#stick') && !await see('#go'), 'Free sailing'); check((await p.$$eval('#bar button', b => b.filter(x => x.offsetWidth).map(x => x.id))).join() === 'swap,cam,sky,play', 'four buttons: boat, camera, weather, pause');
    const seen = new Set(); for (let i = 0; i < 7; i++) { await p.tap('#sky'); seen.add(await p.textContent('#toast')); } check(seen.size === 7 && await see('#toast'), 'the weather button goes through ' + [...seen].join(', ')); check((await p.getAttribute('#sky', 'aria-label')).includes('Golden hour'), 'and round to the first'); await p.keyboard.press('g'); check((await p.textContent('#toast')) === 'Trade wind', 'G does the same');
    await p.tap('#swap'); check((await p.textContent('#toast')) === 'Cruiser', 'boat'); await p.tap('#cam'); check((await p.textContent('#toast')) === 'Deck', 'camera'); await frames(p, 9); check(/^\d+ kn [NSEW]+$/.test(await p.textContent('#gust')) && await see('#blow'), 'wind on the instruments of a phone: ' + await p.textContent('#gust'));
    await p.tap('#play'); check(await see('#halt') && await see('#home') && !await see('#redo') && !await p.evaluate(() => __qa.host.playing), 'the pause menu'); const z = await at(); await p.keyboard.press('c'); await p.keyboard.press('b'); check(z === await at(), 'keys do nothing in it');
    await p.tap('#set2'); await p.tap('#t-boat'); check(await see('#trim') && await see('#how'), 'Settings, Sailing'); await p.tap('#shut'); check(await see('#halt'), 'back to the pause menu');
    await p.tap('#bare'); check(!await see('#halt') && await see('#show'), 'without the interface, still paused'); await p.tap('#show'); check(await see('#halt'), 'and back'); await p.keyboard.press('Escape'); check(!await see('#halt') && await p.evaluate(() => __qa.host.playing), 'Escape goes on');
    await p.keyboard.press('Escape'); await p.tap('#quit'); check(await see('#go') && await p.evaluate(() => __qa.host.playing && __qa.host.view === 'chase'), 'Main menu, sea moving');
    await p.tap('#go'); await p.waitForFunction(() => __qa.voyage()?.run, null, { timeout: 30000 }); await frames(p, 30); const d = await p.$$eval('#vs .dials p', e => e.map(x => x.textContent)), u = await p.evaluate(() => __qa.K.u * __qa.magic.boost * 1.944);
    check(Math.abs(parseInt(d[0]) - u) < 2 && /^\d+ kn S$/.test(d[1]), `speed and wind in a voyage: ${d.join(', ')}`); const turn = await p.evaluate(() => [document.querySelector('#vs .dials p:last-child path').getAttribute('transform'), document.getElementById('d-wind').getAttribute('transform'), __qa.K.h]); console.log('       arrow', turn.join(' '));
    await p.keyboard.press('Escape'); await frames(p, 2); check(await see('#redo') && !await see('#home') && /frames|^$/.test(await p.textContent('#facts')), 'pause menu of a voyage: ' + await p.textContent('#facts')); await p.tap('#set2'); check(await see('#sheet'), 'Settings in a voyage'); await p.tap('#t-gfx'); await p.tap('#t-snd'); await p.tap('#shut');
    await p.tap('#redo'); await p.waitForFunction(() => __qa.voyage()?.run?.t < 2, null, { timeout: 60000 }); await frames(p, 2); check(await p.evaluate(() => __qa.voyage().run.t < 2 && __qa.host.playing) && !await see('#halt'), 'Start again');
    await p.keyboard.press('p'); await p.tap('#quit'); check(await see('#go') && !await p.$('#vs') && await see('#anew'), 'Main menu out of a voyage, which waits'); await p.tap('#dock'); await p.waitForSelector('#port .place'); check(!await see('#go') && !await p.$eval('#port', e => e.inert), 'the harbour opens over it'); await p.tap('#port [data-key=done]'); check(await see('#go') && !await see('#port'), 'and closes back to it'); await p.tap('#free'); check(await p.evaluate(() => __qa.host.craft === 'cruiser' && __qa.host.view === 'deck'), 'free sailing has its boat and view back'); return g;
  },
  // every page of the settings, plain and with large text and the helm on the right, and what the choices do
  async fit() {
    const g = await open({ width: 390, height: 844, touch: true, qa: { ...small, set: {} } }), p = g.p; await ready(p); await p.waitForTimeout(600); await p.evaluate(() => { __qa.hold = true; }); await p.click('#set1');
    for (const large of [0, 1]) for (const [w, h] of [[390, 844], [844, 390], [320, 568]].filter(s => !WIDE.length || WIDE.includes(s[0]))) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(l => { document.querySelector(`[name=f-text][value=${l ? 'large' : 'normal'}]`).click(); document.querySelector(`[name=f-helm][value=${l ? 'right' : 'left'}]`).click(); }, large);
      for (const t of ['snd', 'gfx', 'boat', 'keys', 'fit']) {
        await p.evaluate(t => document.getElementById('t-' + t).click(), t); await still(p); const o = await p.evaluate(t => { const s = document.querySelector('#p-' + t).getBoundingClientRect(), W = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, C = [...document.querySelectorAll('#tabs button, #p-' + t + ' :is(.row>span:first-child,button,select,.seg,input,dt,dd,h2,p)')].filter(e => e.offsetWidth), cut = C.filter(e => { const r = e.getBoundingClientRect(); return r.right > s.right + 6 || r.left < s.left - 9 || e.tagName === 'BUTTON' && W(e).width > r.width; }).map(e => e.id || e.textContent.slice(0, 20)), T = [...document.querySelectorAll('#tabs button')].filter(e => e.offsetWidth).map(e => e.getBoundingClientRect()); return { cut, clash: T.some((r, i) => i && (r.left < T[i - 1].right - 1 || Math.abs(r.top - T[0].top) > 9)) }; }, t);
        check(!o.cut.length && !o.clash, `${w} x ${h}${large ? ' large' : ''}: ${t} ${JSON.stringify(o)}`); await p.screenshot({ path: path.join(OUT, `fit-${w}${large ? '-large' : ''}-${t}.png`) });
      }
    }
    check(await p.evaluate(() => { const c = document.documentElement.classList; return c.contains('big') && c.contains('starboard') && /"text":"large"/.test(localStorage.getItem('storm-cruiser-fit')); }), 'large text and the helm on the right are worn and kept');
    await p.evaluate(() => document.getElementById('f-calm').click()); check(await p.evaluate(() => document.documentElement.classList.contains('calm') && !document.getAnimations().length), 'less motion stops everything that moves by itself');
    await p.evaluate(async () => { __qa.harbour.learned(['helm']); document.getElementById('f-notes').click(); await new Promise(r => setTimeout(r, 200)); }); check(await p.evaluate(() => !Object.keys(__qa.harbour.save.notes || {}).length), 'the notes of the first voyage come back when asked for'); return g;
  },
  async pictures() {
    const g = await open({ width: 390, height: 844, qa: { ...small, set: {} } }), p = g.p; await ready(p); await p.waitForTimeout(1200); await p.evaluate(() => { __qa.hold = true; });
    const pic = process.argv.find(a => a.endsWith('.png')); if (pic) { const b64 = require('fs').readFileSync(pic).toString('base64'); await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; document.getElementById('sea').after(i); }, b64); }
    for (const [w, h] of [[390, 844], [360, 640], [844, 390], [820, 1180], [1440, 900]].filter(s => !WIDE.length || WIDE.includes(s[0]))) {
      await p.setViewportSize({ width: w, height: h }); const shot = async n => {
        await p.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => 0)))); const o = await p.evaluate(() => { const l = [...document.querySelectorAll('.menu,.tab,#bar,#nav,#stick')].filter(e => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden'), b = [...document.querySelectorAll('#ui button')].filter(e => e.checkVisibility({ visibilityProperty: true })).map(e => e.getBoundingClientRect()); return { wide: l.some(e => e.scrollWidth > e.clientWidth + 1 && (e.id !== 'nav' || [...e.querySelectorAll('*')].some(c => c.getBoundingClientRect().right > e.getBoundingClientRect().right + 1)))/* the rope round the chart's corner hangs over its edge */, tall: l.some(e => e.matches('.menu') && e.scrollHeight > e.clientHeight + 1), small: b.filter(r => r.height < 43.5).length, out: b.filter(r => r.x < 0 || r.right > innerWidth || r.y < 0 || r.bottom > innerHeight).length }; });
        check(!o.wide && !o.tall && !o.small && !o.out, `${w} x ${h} ${n} ${JSON.stringify(o)}`); if (await p.evaluate(() => [...document.querySelectorAll('.main')].some(e => e.offsetWidth && !getComputedStyle(e, '::before').borderImageSource.includes('url')))) check(false, `${w} x ${h} ${n}: the main button is a board`); await p.screenshot({ path: path.join(OUT, `menu-${w}-${n}.png`) });
      };
      await shot('title'); await p.evaluate(() => { __qa.harbour.save.shards = 42; localStorage.setItem('storm-cruiser-save', JSON.stringify(__qa.harbour.save)); __qa.harbour.aside({ run: { v: 3, seed: 1, along: 5, hull: 9, phase: 'sailing' }, K: { x: 0, z: 0, h: 0, u: 0, vx: 0, vz: 0 }, left: 2140 }); __qa.home(); }); await shot('waiting'); await p.evaluate(() => { __qa.harbour.forget(); __qa.home(); }); await p.click('#set1'); await shot('settings'); await p.click('#shut'); await p.click('#free'); await p.waitForTimeout(100); await shot('free'); await p.keyboard.press('p'); await shot('pause'); await p.click('#quit');
    }
    return g;
  },
};
(async () => {
  const g = await tests[process.argv[2] || 'flow'](), e = [...g.errors, ...await g.p.evaluate(() => __qa.errors.map(String))]; check(!e.length, e[0] || 'no errors'); await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e.message.slice(0, 700)); process.exit(1); });
