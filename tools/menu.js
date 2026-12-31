// The menus with the real page and sea. One test per run, about a minute.
//   node tools/menu.js flow       title, free sailing, pause, settings, voyage and back, with fingers, mouse and keys
//   node tools/menu.js pictures   tools/out/menu-*.png at five sizes, with a painted stand-in for the sea
const { open, OUT } = require('./lib'), path = require('path');
const small = { rings: 90, segs: 120, gfxSet: { quality: 'low' }, dpr: .25, vol: 16, steps: 8, dt: .1, mode: 'title' };
let bad = 0; const check = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok    ' : 'FAILED', t); };
const frames = async (p, n) => { const f = await p.evaluate(() => __qa.frames || 0); await p.waitForFunction(x => (__qa.frames || 0) >= x, f + n, { timeout: 45000, polling: 30 }); };
const ready = p => p.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 60000, polling: 100 });
const tests = {
  async flow() {
    const g = await open({ width: 390, height: 844, touch: true, qa: small }), p = g.p, see = s => p.isVisible(s); await ready(p); await p.waitForTimeout(1000);
    check(await see('#go') && await see('#free') && !await see('#bar') && !await see('#stick'), 'the game opens on the main menu alone');
    const at = () => p.evaluate(() => [__qa.K.u, __qa.K.thr, __qa.host.craft, __qa.host.view, __qa.host.playing].join()); await p.keyboard.down('w'); for (const k of 'bcgpmh') await p.keyboard.press(k); await p.keyboard.press('Escape'); await frames(p, 6); await p.keyboard.up('w');
    check(await p.evaluate(() => Math.abs(__qa.K.u) < .6 && __qa.host.craft === 'cruiser' && __qa.host.playing), 'sailing keys do nothing there, and the sea goes on: ' + await at());
    await p.tap('#set1'); check(await see('#sheet') && !await see('#go'), 'Settings opens from the title'); await p.tap('#t-gfx'); check(!await see('#trialbox') && await see('#opts'), 'graphics without the ship trial'); await p.keyboard.press('Escape'); check(await see('#go'), 'and closes back to it');
    await p.tap('#free'); check(await see('#bar') && await see('#stick') && !await see('#go'), 'Free sailing'); check((await p.$$eval('#bar button', b => b.filter(x => x.offsetWidth).map(x => x.id))).join() === 'swap,cam,sky,play', 'four buttons: boat, camera, weather, pause');
    const seen = new Set(); for (let i = 0; i < 7; i++) { await p.tap('#sky'); seen.add(await p.textContent('#toast')); } check(seen.size === 7 && await see('#toast'), 'the weather button goes through ' + [...seen].join(', ')); check((await p.getAttribute('#sky', 'aria-label')).includes('Golden hour'), 'and round to the first'); await p.keyboard.press('g'); check((await p.textContent('#toast')) === 'Trade wind', 'G does the same');
    await p.tap('#swap'); check((await p.textContent('#toast')) === 'Windsurfer', 'boat'); await p.tap('#cam'); check((await p.textContent('#toast')) === 'Deck', 'camera'); await frames(p, 9); check(/^\d+ kn [NSEW]+$/.test(await p.textContent('#gust')) && await see('#blow'), 'wind on the instruments of a phone: ' + await p.textContent('#gust'));
    await p.tap('#play'); check(await see('#halt') && await see('#home') && !await see('#redo') && !await p.evaluate(() => __qa.host.playing), 'the pause menu'); const z = await at(); await p.keyboard.press('c'); await p.keyboard.press('b'); check(z === await at(), 'keys do nothing in it');
    await p.tap('#set2'); await p.tap('#t-boat'); check(await see('#trim') && await see('#how'), 'Settings, Sailing'); await p.tap('#shut'); check(await see('#halt'), 'back to the pause menu');
    await p.tap('#bare'); check(!await see('#halt') && await see('#show'), 'without the interface, still paused'); await p.tap('#show'); check(await see('#halt'), 'and back'); await p.keyboard.press('Escape'); check(!await see('#halt') && await p.evaluate(() => __qa.host.playing), 'Escape goes on');
    await p.keyboard.press('Escape'); await p.tap('#quit'); check(await see('#go') && await p.evaluate(() => __qa.host.playing && __qa.host.view === 'chase'), 'Main menu, sea moving');
    await p.tap('#go'); await p.waitForFunction(() => __qa.voyage()?.run, null, { timeout: 30000 }); await frames(p, 30); const d = await p.$$eval('#vs .dials p', e => e.map(x => x.textContent)), u = await p.evaluate(() => __qa.K.u * __qa.magic.boost * 1.944);
    check(Math.abs(parseInt(d[0]) - u) < 2 && /^\d+ kn S$/.test(d[1]), `speed and wind in a voyage: ${d.join(', ')}`); const turn = await p.evaluate(() => [document.querySelector('#vs .dials p:last-child path').getAttribute('transform'), document.getElementById('d-wind').getAttribute('transform'), __qa.K.h]); console.log('       arrow', turn.join(' '));
    await p.keyboard.press('Escape'); await frames(p, 2); check(await see('#redo') && !await see('#home') && /frames|^$/.test(await p.textContent('#facts')), 'pause menu of a voyage: ' + await p.textContent('#facts')); await p.tap('#set2'); check(await see('#sheet'), 'Settings in a voyage'); await p.tap('#t-look'); await p.tap('#styles [value=ink]'); await p.tap('#styles [value=paint]'); await p.tap('#shut');
    await p.tap('#redo'); await p.waitForFunction(() => __qa.voyage()?.run?.t < 2, null, { timeout: 60000 }); await frames(p, 2); check(await p.evaluate(() => __qa.voyage().run.t < 2 && __qa.host.playing) && !await see('#halt'), 'Start again');
    await p.keyboard.press('p'); await p.tap('#quit'); check(await see('#go') && !await p.$('#vs'), 'Main menu out of a voyage'); await p.tap('#free'); check(await p.evaluate(() => __qa.host.craft === 'sail' && __qa.host.view === 'deck'), 'free sailing has its boat and view back'); return g;
  },
  async pictures() {
    const g = await open({ width: 390, height: 844, qa: { ...small, set: {} } }), p = g.p; await ready(p); await p.waitForTimeout(1200); await p.evaluate(() => { __qa.hold = true; });
    const pic = process.argv[3]; if (pic) { const b64 = require('fs').readFileSync(pic).toString('base64'); await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; document.getElementById('sea').after(i); }, b64); }
    for (const [w, h] of [[390, 844], [360, 640], [844, 390], [820, 1180], [1440, 900]]) {
      await p.setViewportSize({ width: w, height: h }); const shot = async n => {
        const o = await p.evaluate(() => { const l = [...document.querySelectorAll('.menu,#sheet,#bar,#nav,#stick')].filter(e => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden'), b = [...document.querySelectorAll('#ui button')].filter(e => e.checkVisibility({ visibilityProperty: true })).map(e => e.getBoundingClientRect()); return { wide: l.some(e => e.scrollWidth > e.clientWidth + 1), tall: l.some(e => e.matches('.menu') && e.scrollHeight > e.clientHeight + 1), small: b.filter(r => r.height < 43.5).length, out: b.filter(r => r.x < 0 || r.right > innerWidth || r.y < 0 || r.bottom > innerHeight).length }; });
        check(!o.wide && !o.tall && !o.small && !o.out, `${w} x ${h} ${n} ${JSON.stringify(o)}`); await p.screenshot({ path: path.join(OUT, `menu-${w}-${n}.png`) });
      };
      await shot('title'); await p.click('#set1'); await shot('settings'); await p.click('#shut'); await p.click('#free'); await p.waitForTimeout(100); await shot('free'); await p.keyboard.press('p'); await shot('pause'); await p.click('#quit');
    }
    return g;
  },
};
(async () => {
  const g = await tests[process.argv[2] || 'flow'](), e = [...g.errors, ...await g.p.evaluate(() => __qa.errors.map(String))]; check(!e.length, e[0] || 'no errors'); await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e.message.slice(0, 700)); process.exit(1); });
