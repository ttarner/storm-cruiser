// The sea is painted finer or coarser as the frame rate asks. The canvas must never be resized for it: on an iPhone that showed as black frames in the middle of a fight.
//   node tools/grain.js
const { open } = require('./lib');
(async () => {
  const g = await open({ width: 390, height: 700, touch: true, qa: { quality: 'low' } });
  await g.p.waitForFunction(() => __qa.frames > 2, null, { timeout: 90000, polling: 200 });
  const r = await g.p.evaluate(async () => {
    const c = document.getElementById('sea'), at = [c.width, c.height], out = []; let touched = 0; new MutationObserver(m => { touched += m.length; }).observe(c, { attributes: true, attributeFilter: ['width', 'height'] });
    for (const s of [.5, .8, 1]) { __qa.grain(s); const f = __qa.frames; while (__qa.frames < f + 2) await new Promise(r => setTimeout(r, 50)); out.push([innerWidth * Math.min(s, .6 + .3 * s), innerWidth * s, ...__qa.grain(s)]); }
    return { out, touched, same: c.width === at[0] && c.height === at[1], errors: __qa.errors.map(String) };
  });
  const errors = [...r.errors, ...g.errors], innerW = 390 /* at the page's own fineness the strokes go straight onto it */, sizes = r.out.every(([want, fine, seen, art]) => Math.abs(seen - want) < 2 && (fine > innerW - 1 || Math.abs(art - fine) < 2));
  console.log(`${r.same && !r.touched ? 'ok    ' : 'FAIL  '}the canvas keeps its size, touched ${r.touched} times`); console.log(`${sizes ? 'ok    ' : 'FAIL  '}the strokes are as wide as asked, the scene below them as it should be: ${r.out.map(o => o[3] + ' on ' + o[2]).join(', ')}`); console.log(errors.length ? 'FAIL  ' + errors[0] : 'ok    no errors');
  await g.close(); process.exit(errors.length || !sizes || !r.same || r.touched ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
