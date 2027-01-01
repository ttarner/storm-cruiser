// Is there sound at all? Plays the real page as a player does and measures what reaches the speaker.
//   node tools/hear.js            every case, side by side
//   node tools/hear.js free dead  only these
// The last cases copy what an iPad does to a page: the output stops for a screen recording, a call or another app, and the browser may still call it running.
const { open } = require('./lib'); let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log((ok ? 'ok     ' : 'FAILED ') + what); };
// every way to the speaker passes an ear. A context can be told to fail as Safari's does
const ear = () => {
  const Real = window.AudioContext; window.cxs = [];
  window.AudioContext = class extends Real {
    constructor(...a) { super(...a); this.ear = super.createAnalyser(); this.ear.fftSize = 32768; this.ear.connect(super.destination); cxs.push(this); }
    get destination() { return this.ear || super.destination; }
    get state() { return this.fault === 'held' ? 'interrupted' : super.state; }
    get currentTime() { return this.fault ? this.stop ??= super.currentTime : super.currentTime; }
    resume() { return this.fault === 'held' ? new Promise(() => {}) : super.resume(); }
  };
  window.loud = () => { const c = cxs.at(-1); if (!c || c.fault || c.state !== 'running') return 0; const d = new Float32Array(c.ear.fftSize); c.ear.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length); };
};
const CASES = {
  free: ['straight into free sailing', async s => { await s.tap('#free'); }],
  voyage: ['a voyage', async s => { await s.tap('#go'); }],
  after: ['free sailing after a voyage', async s => { await s.tap('#go'); await s.p.waitForFunction(() => __qa.voyage()?.run?.t > 1, null, { timeout: 60000 }); await s.p.evaluate(() => __qa.host.pause()); await s.p.waitForTimeout(500); await s.tap('#quit'); await s.p.waitForFunction(() => document.documentElement.classList.contains('title'), null, { timeout: 20000 }); await s.tap('#free'); }],
  dead: ['the output stops and is still called running', async s => { await s.tap('#free'); await s.p.waitForTimeout(3000); await s.fault('dead'); }, true],
  held: ['the output is held by the device and never comes back', async s => { await s.tap('#free'); await s.p.waitForTimeout(3000); await s.fault('held'); }, true],
  switch: ['off and on again in the settings', async s => { await s.tap('#free'); await s.p.waitForTimeout(3000); await s.fault('dead'); await s.p.evaluate(() => { const b = document.querySelector('#sndon'); b.click(); b.click(); }); }],
};
async function one(n) {
  const [what, go, touch] = CASES[n], g = await open({ width: 500, height: 360, qa: { rings: 60, segs: 80, gfxSet: { quality: 'low' }, dpr: .2, vol: 8, steps: 4, mode: 'title' } }), p = g.p;
  try {
    await p.addInitScript(ear); await p.reload(); await p.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 90000, polling: 200 });
    const s = { p, tap: q => p.evaluate(q => { const b = document.querySelector(q); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); b.click(); }, q), fault: f => p.evaluate(f => { cxs.at(-1).fault = f; }, f) };
    await go(s); if (touch) { await p.waitForTimeout(3000); await p.mouse.click(250, 180); }                                // the player touches the page once more
    let v = 0; for (let i = 0; i < 40 && v < .002; i++) { await p.waitForTimeout(500); v = await p.evaluate(() => loud()); }
    check(v >= .002, `${what}: ${v ? (20 * Math.log10(v)).toFixed(0) + ' dB' : 'silence'}, outputs made ${await p.evaluate(() => cxs.length)}`); check(!g.errors.length, `${what}: no errors ${g.errors[0] || ''}`);
  } catch (e) { check(false, what + ': ' + e.message.split('\n')[0]); } finally { await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); }
}
(async () => { const pick = process.argv.slice(2).filter(n => CASES[n]), all = pick.length ? pick : Object.keys(CASES); for (let i = 0; i < all.length; i += 3) await Promise.all(all.slice(i, i + 3).map(one)); console.log(bad ? `\n${bad} failed` : '\nAll good'); process.exit(bad ? 1 : 0); })();
