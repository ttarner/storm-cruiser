// The graphics settings. One test per run, about a minute.
//   node tools/graphics.js change   a change is painted in the background: what was heavy is made ahead, the page says that it is at work and then stops saying it, the switches say what they are
//   node tools/graphics.js rest     a game that stands still is hardly drawn and wakes at a touch; the main volume works
//   node tools/graphics.js parts    the test that leaves out one part of the picture at a time
//   node tools/graphics.js heat     the scene under the strokes gives way while pictures come late
//   node tools/graphics.js wake     the sums of the wake stay quiet when pictures come late
//   node tools/graphics.js shots    shots that fly every way never turn the picture black
//   node tools/graphics.js auto     Auto with a pretended frame time: as fine as the device can do, and a better quality only while nobody plays
//   node tools/graphics.js limit    where that is too much: a little coarser, no back and forth, and back to a lower quality when nothing else helps
const { open, OUT } = require('./lib'), path = require('path'); let bad = 0; const check = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok    ' : 'FAIL  ', t); };
const ready = p => p.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 60000, polling: 100 });
const tests = {
  async change() {
    const g = await open({ width: 390, height: 760, touch: true, qa: { mode: 'free', gfxSet: { quality: 'low' }, dpr: .25, rings: 90, segs: 120, vol: 16 } }), p = g.p;
    await ready(p); await p.tap('#play'); await p.tap('#set2'); await p.tap('#t-gfx');
    check(await p.evaluate(() => { const t = document.getElementById('p-gfx'); t.style.overflowX = 'auto'; const ok = t.scrollWidth === t.clientWidth; t.style.overflowX = ''; return ok; }), 'nothing is wider than the page');
    const r = await p.evaluate(async () => {
      const made = [], out = {}, nap = t => new Promise(r => setTimeout(r, t)), sync = GPUDevice.prototype.createRenderPipeline, later = GPUDevice.prototype.createRenderPipelineAsync; let ahead = 0;
      GPUDevice.prototype.createRenderPipeline = function (d) { made.push(d.label || ''); return sync.call(this, d); }; GPUDevice.prototype.createRenderPipelineAsync = function (d) { ahead++; return later.call(this, d); };
      const wet = document.documentElement.classList;
      for (const k of ['shadows', 'aa']) {
        made.length = ahead = 0; const t = performance.now(); document.getElementById('g-' + k).click(); await nap(100); const shown = wet.contains('wet') && document.getElementById('wet').checkVisibility() && !document.getElementById('made').checkVisibility(), stroke = () => +document.getElementById('wet').style.getPropertyValue('--w'); let most = 0, back = false;
        while (wet.contains('wet') && performance.now() - t < 40000) { const w = stroke(); if (w < most) back = true; most = w; await nap(30); }
        out[k] = { shown, gone: !wet.contains('wet'), most, back, ahead, late: made.filter(l => /Mesh/.test(l)) };
      }
      return out;
    });
    for (const [k, o] of Object.entries(r)) { check(o.shown && o.gone, `${k}: the page says that it is painting, and stops when it is done`); check(o.most === 1 && !o.back, `${k}: the stroke only grows, to its end`); check(o.ahead > 5 && !o.late.length, `${k}: ${o.ahead} made ahead, ${o.late.length} while the page waits`); }
    const word = id => p.$eval('#' + id, e => [...e.parentNode.querySelectorAll('b')].filter(b => getComputedStyle(b).visibility === 'visible').map(b => b.textContent).join()); check(await word('g-shadows') === 'On' && await word('g-glow') === 'Off', 'a switch says On or Off'); await p.tap('#finer'); check(await p.evaluate(() => { const t = document.getElementById('p-gfx'); return t.scrollHeight <= t.clientHeight + 1 && document.getElementById('g-glow').checkVisibility(); }), 'the fine tuning fits the page'); await p.screenshot({ path: path.join(OUT, 'graphics.png') }); await p.tap('#g-glow'); await p.waitForTimeout(60); check(await word('g-glow') === 'On', 'and a finger turns it'); await p.screenshot({ path: path.join(OUT, 'graphics-wet.png') });
    return g;
  },
  async rest() {
    const g = await open({ width: 100, height: 130, touch: true, scale: 3, qa: { mode: 'free', gfxSet: { quality: 'low' }, rings: 60, segs: 80, vol: 16, sky: 256, dpr: .5 } }), p = g.p; await ready(p); const rate = async ms => p.evaluate(async ms => { const a = __qa.frames; await new Promise(r => setTimeout(r, ms)); return (__qa.frames - a) * 1000 / ms; }, ms);
    check(await p.$eval('#g-cap', e => e.value) === '60', 'a phone starts at 60 pictures a second at most'); await p.evaluate(() => document.getElementById('play').click()); await p.waitForTimeout(12000); const still = await rate(3000), calm = await p.evaluate(() => __qa.calm); await p.evaluate(() => dispatchEvent(new PointerEvent('pointerdown'))); await p.waitForTimeout(1500); check(still < 9 && calm && !await p.evaluate(() => __qa.calm), 'a standing game is hardly drawn, and a touch wakes it');
    await p.evaluate(() => { const v = document.getElementById('vol'); v.value = 35; v.dispatchEvent(new Event('input', { bubbles: true })); }); check(await p.evaluate(() => document.getElementById('vol-out').textContent === '35%' && JSON.parse(localStorage.getItem('open-ocean-sound'))[1] === 35), 'the main volume is heard, shown and kept');
    return g;
  },
  async parts() {
    const g = await open({ width: 390, height: 760, touch: true, qa: { mode: 'free', gfxSet: { quality: 'medium' }, dpr: .25, rings: 60, segs: 80, vol: 16, sky: 256 } }), p = g.p; await ready(p); await p.tap('#play'); await p.tap('#set2'); await p.tap('#t-gfx'); await p.screenshot({ path: path.join(OUT, 'gauge.png') });
    await p.evaluate(() => __qa.host.leave()); const was = await p.evaluate(() => JSON.stringify([__qa.gfx().quality, __qa.gfx().scale, __qa.host.view, document.getElementById('sea').width])); await p.tap('#try'); check(await p.evaluate(() => { const t = document.getElementById('p-gfx'); return t.scrollHeight <= t.clientHeight && document.getElementById('gauge').checkVisibility(); }), 'the whole test fits the page'); await p.tap('#gauge'); await p.waitForFunction(() => document.getElementById('tally').textContent.split('\n').length === 11, null, { timeout: 90000, polling: 100 }); await p.waitForFunction(() => __qa.settled()); await p.screenshot({ path: path.join(OUT, 'gauge-done.png') });
    const text = await p.textContent('#tally'); check(text.split('\n').slice(1, 10).every(l => /: \d+, \d+$/.test(l)), 'nine parts measured, in software: ' + text.replace(/\n/g, ', ')); check(await p.evaluate(() => JSON.stringify([__qa.gfx().quality, __qa.gfx().scale, __qa.host.view, document.getElementById('sea').width]) + __qa.host.scene.visible) === was + 'true', 'and everything is as it was'); await p.tap('#tally'); check(!await p.isVisible('#tally'), 'a tap closes it');
    return g;
  },
  async heat() {
    const g = await open({ width: 100, height: 130, touch: true, scale: 3, qa: { mode: 'free', gfxSet: { quality: 'low', res: '1' }, rings: 60, segs: 80, vol: 16, beat: 2, sky: 256 } }), p = g.p; await ready(p);
    const bed = () => p.evaluate(() => __qa.renderer && __qa.bedNow()), until = (f, t = 30000) => p.waitForFunction(f, null, { timeout: t, polling: 30 }).then(() => true, () => false); check(Math.abs(await bed() - 1.2) < .01, 'in time, the scene stays at 1.2 dots to a point: ' + await bed());
    await p.evaluate(() => { __qa.late = b => b > 1 ? 25 : 16.7; }); check(await until(() => __qa.bedNow() < 1.05), 'when pictures come late it gives way: ' + (await bed()).toFixed(2));
    await p.evaluate(() => { window.LOW = []; window.T0 = setInterval(() => LOW.push(__qa.bedNow()), 50); }); await p.waitForTimeout(12000); const l = await p.evaluate(() => { clearInterval(T0); return LOW; }), ups = l.filter((v, i) => i && v > l[i - 1]).length; check(ups <= 4, `and tries again less and less: ${ups} times`);
    await p.evaluate(() => { __qa.late = () => 50; }); await until(() => __qa.bedNow() < .81); await p.waitForTimeout(1500); check(Math.abs(await bed() - .8) < .01, 'never below 0.8 dots to a point: ' + await bed()); await p.evaluate(() => { __qa.late = () => 16.7; }); check(await until(() => __qa.bedNow() > 1.19, 60000), 'and comes back'); check(await p.evaluate(() => __qa.gfx().scale === 3), 'the strokes stay as fine as chosen');
    return g;
  },
  async auto() {
    const g = await open({ width: 100, height: 130, touch: true, scale: 3, qa: { mode: 'free', rings: 60, segs: 80, vol: 16, beat: 2, sky: 256 } }), p = g.p; await p.evaluate(() => { __qa.pace = () => 16.6; }); await ready(p);
    const until = (f, t = 50000) => p.waitForFunction(f, null, { timeout: t, polling: 30 }).then(() => true, () => false), at = () => p.evaluate(() => { const { level, scale } = __qa.gfx(); return { level, scale: +scale.toFixed(2) }; });
    check(await until(() => __qa.gfx().scale >= 1.99), 'a quick phone is painted at 2 dots to a point: ' + JSON.stringify(await at()));
    await p.waitForTimeout(3000); check((await at()).level === 'low', 'the quality does not change while somebody plays'); await p.evaluate(() => document.getElementById('play').click()); check(await until(() => __qa.gfx().level === 'medium' && __qa.settled()), 'in the pause it rises: ' + JSON.stringify(await at()));
    check(await p.evaluate(() => JSON.parse(localStorage.getItem('open-ocean-learnt')).level === 'medium'), 'and is remembered');
    return g;
  },
  // the sums of the wake, with pictures that come late now and then: they must die down, never grow
  async wake() {
    const g = await open({ width: 100, height: 130, touch: true, scale: 3, qa: { mode: 'free', gfxSet: { quality: 'low' }, rings: 60, segs: 80, vol: 16, sky: 256 } }), p = g.p; await ready(p);
    const src = require('fs').readFileSync(path.join(__dirname, '../index.html'), 'utf8'), most = +src.match(/1 \/ 36, tl \* ([.\d]+)\)/)[1];
    for (const R of [512, 1024]) { const dx = 128 / R, cap = Math.min(1 / 36, dx * most); let worst = -9; for (let K = .2; K <= 8; K += .2) { let a = [1, 0, 0, 1], sum = 0, time = 0; for (let i = 0; i < 2000; i++) { const dt = Math.min(i % 2 ? 1 / 60 : .034, cap), q = Math.exp(-dt * .45), v = [-dt * 9 / dx / dx * K, 1 - .03 * K].map(x => x * q), m = [.9995 * (1 + dt * v[0]), .9995 * dt * v[1], v[0], v[1]]; a = [m[0] * a[0] + m[1] * a[2], m[0] * a[1] + m[1] * a[3], m[2] * a[0] + m[3] * a[2], m[2] * a[1] + m[3] * a[3]]; const n = Math.hypot(...a); sum += Math.log(n); a = a.map(x => x / n); time += dt; } worst = Math.max(worst, sum / time); } check(worst < 0, `${R} cells: every wave dies down with late pictures, ${worst.toFixed(2)} a second`); }
    return g;
  },
  // shots that fly every way, with the glow on: one dot that is no number would turn all of the picture black
  async shots() {
    const g = await open({ width: 1280, height: 720, qa: { manual: true, rings: 60, segs: 80, vol: 16, sky: 256, steps: 8, dt: .01, warm: 1, gfxSet: { quality: 'high' } } }), p = g.p; await p.waitForFunction(() => __qa.shoot, null, { timeout: 60000, polling: 100 });
    const light = await p.evaluate(async () => {
      document.getElementById('go').click(); const t0 = Date.now(); while (!__qa.voyage?.()?.run) { if (Date.now() - t0 > 50000) throw Error('the voyage did not start'); await new Promise(r => setTimeout(r, 50)); }
      const out = [], run = __qa.voyage().run, K = __qa.host.K; for (let k = 0; k < 2; k++) { run.balls = Array.from({ length: 48 }, (_, i) => { const a = (i + k / 2) / 48 * Math.PI * 2, r = 14 + 3.7 * (i % 7); return { x: K.x + Math.cos(a * 5) * r, z: K.z - 20 + Math.sin(a * 5) * r, vx: Math.cos(a) * .01, vz: Math.sin(a) * .01, left: 9, harm: 0, by: 'ghost' }; });
        const i = new Image(); i.src = await __qa.shoot({}, null, 'iso'); await i.decode(); const c = new OffscreenCanvas(64, 36).getContext('2d'); c.drawImage(i, 0, 0, 64, 36); const d = c.getImageData(0, 0, 64, 36).data; let n = 0; for (let j = 0; j < d.length; j += 4) if (d[j] + d[j + 1] + d[j + 2] < 12) n++; out.push([n, run.balls.length]); } return out; });
    check(light.every(([n, b]) => n < 60 && b > 40), 'dark spots out of 2304, and shots still flying: ' + light.join('; ')); return g;
  },
  async limit() {
    const g = await open({ width: 100, height: 130, touch: true, scale: 3, qa: { mode: 'free', rings: 60, segs: 80, vol: 16, beat: 2, sky: 256 } }), p = g.p; await p.evaluate(() => localStorage.setItem('open-ocean-learnt', '{"level":"medium","most":"high","scale":2}')); await p.reload(); await p.evaluate(() => { __qa.pace = () => 16.6; }); await ready(p);
    const until = (f, t = 50000) => p.waitForFunction(f, null, { timeout: t, polling: 30 }).then(() => true, () => false); check(await p.evaluate(() => __qa.gfx().level === 'medium'), 'what was learnt is there again');
    await p.evaluate(() => { __qa.pace = s => s > 1.9 ? 22 : 16.6; __qa.seen = []; const w = setInterval(() => __qa.seen.push(+__qa.gfx().scale.toFixed(2)), 100); __qa.stop = () => clearInterval(w); }); await until(() => __qa.gfx().scale <= 1.9); await p.waitForTimeout(6000); const seen = await p.evaluate(() => { __qa.stop(); return __qa.seen.slice(-45); }); const turns = seen.filter((s, i) => i && s !== seen[i - 1]).length; check(turns <= 2 && seen.at(-1) <= 1.9 && seen.at(-1) > 1.5, `where finer would be too slow it stays put: ${[...new Set(seen)].join(', ')}, ${turns} changes`);
    await p.evaluate(() => { __qa.pace = () => 45; }); check(await until(() => __qa.gfx().level === 'low'), 'a phone that cannot keep up steps back'); check(await p.evaluate(() => JSON.parse(localStorage.getItem('open-ocean-learnt')).most === 'low'), 'and does not try again');
    return g;
  },
};
(async () => { const t = tests[process.argv[2]]; if (!t) { console.error('Use: ' + Object.keys(tests).join(', ')); process.exit(1); } const g = await t(), errors = [...g.errors, ...await g.p.evaluate(() => __qa.errors.map(String))]; check(!errors.length, errors[0] || 'no errors'); await g.close(); process.exit(bad ? 1 : 0); })().catch(e => { console.error('FAIL  ', e.message.slice(0, 400)); process.exit(1); });
