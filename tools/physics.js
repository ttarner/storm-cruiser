// Pure physics, no browser, under a minute: boat speed at each angle to the wind, getting through the wind and out of it, and how the wind behaves over time.
const fs = require('fs'), { page } = require('./lib'), s = fs.readFileSync(page, 'utf8'); let bad = 0; const check = (ok, t) => { console.log(ok ? '  ok  ' : '  BAD ', t); if (!ok) bad++; };
const part = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error('index.html changed, not found: ' + (i < 0 ? a : b)); return s.slice(i, j).replace(/^const /gm, 'var '); };
eval(part('const sailArea =', '/* ---------- wind:')); eval(part('const TURN =', 'const wind = newWind'));
// the page's own sail(), on flat water with a steady wind; the angle is off the true wind, as the dial shows it
const MU = { clamp: (v, a, b) => Math.max(a, Math.min(b, v)), smoothstep: (x, a, b) => { x = MU.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); } }, T = { MathUtils: MU }, WX = -1, WZ = 0;
let craft, wind0, K, rig, rigTrim; const windAt = () => wind0, sail = eval(`(() => { ${part('  const FEEL =', '  const drive = dt')} return sail; })()`);
const start = (c, w, deg, u = 0, sheet) => { const h = -deg * Math.PI / 180; craft = c; wind0 = w; rigTrim = sheet !== undefined; K = { x: 0, z: 0, h, vx: u * Math.cos(h), vz: u * Math.sin(h), u, y: 0, pit: 0, rol: 0, thr: 0, rud: 0, r: 0, vy: 0, wp: 0, wr: 0 }; rig = Object.assign(newRig(), { tw: w, sheet: sheet ?? .6 }); };
const go = (sec, rud, done = () => false) => { for (let i = 0; i < sec * 10; i++) { sail(.1, rigTrim ? 0 : 1, rud, 0, 0, 0, 0, 0, 0); if (done()) return i / 10; } return Infinity; };
const knots = (...a) => { start(...a); go(90, 0); return K.u * 1.944; }, off = () => rig.from * 180 / Math.PI;
const SHEETS = [0, .2, .4, .5, .6, .7, .8, .9, 1], byHand = (c, w, a) => Math.max(...SHEETS.flatMap(s => [0, 5].map(u => knots(c, w, a, u, s))));         // the best any sheet position can do, from rest or already moving
const W = [2.6, 7.5, 11, 17], A = [20, 30, 35, 40, 45, 50, 60, 90, 130, 180], near = (v, was) => Math.abs(v - was) <= Math.max(.1, was * .05);
// intended speeds: at 50, 60, 90, 130 and 180 degrees, then at 50 with the best trim by hand
const WANT = { sail: { 2.6: [2.2, 2.6, 2.9, 2.2, 1.5, 2.2], 7.5: [7.9, 14.8, 20, 17.9, 5.4, 12.7], 11: [15.2, 18, 23.8, 27.5, 10.5, 15.7], 17: [18.2, 21.2, 27.7, 32.8, 17.1, 18.6] },
  yacht: { 2.6: [2.3, 2.6, 2.8, 2.1, 1.5, 2.3], 7.5: [6.4, 6.8, 7.1, 6, 4.8, 6.3], 11: [7.9, 8.3, 8.7, 7.7, 6.4, 7.7], 17: [8.6, 9.2, 10.1, 9.2, 8.1, 8.7] } };
for (const [name, c, spec] of [['Windsurfer', 'sail', boardSpec], ['Sailing boat', 'yacht', yachtSpec]]) {
  console.log(`\n${name}: knots at ${A.join(', ')} degrees off the wind, then the best by hand at 20, 30, 35, 50`); const at = {}, hand = {};
  for (const w of W) { at[w] = A.map(a => knots(c, w, a)); hand[w] = [20, 30, 35, 50].map(a => byHand(c, w, a)); const f = v => v.map(v => v.toFixed(1).padStart(5)).join(' '); console.log(`  ${w} m/s`.padEnd(12), f(at[w]), ' |', f(hand[w])); }
  const k = at[7.5], all = [...Object.values(at), ...Object.values(hand)].flat(); check(all.every(Number.isFinite), 'all speeds are finite');
  check(W.every(w => [...at[w].slice(0, 3), ...hand[w].slice(0, 3)].every(v => v < 1)), 'no way ahead up to 35 degrees off the wind, at any trim');
  check(W.every(w => at[w][2] < at[w][3] && at[w][3] < at[w][4] && at[w][4] < at[w][5]), 'picks up from 35 to 50');
  check(W.every(w => WANT[c][w].every((v, i) => near(i < 5 ? at[w][i + 5] : hand[w][3], v))), 'intended speeds from 50 degrees on');
  let step = 0; for (const w of W) { const f = [], q = d => { const r = newRig(), g = d * Math.PI / 180; let o; for (let i = 0; i < 120; i++) o = sailStep(r, -w * Math.cos(g) - 1.5, -w * Math.sin(g), w, g, 1, false, 1 / 60, spec)[0]; return o; }; for (let d = 34; d <= 46; d++) f.push(q(d)); for (let i = 1; i < f.length; i++) step = Math.max(step, Math.abs(f[i] - f[i - 1]) / f[11]); }
  check(step < .2, `drive fades in without a jump (at most ${(step * 100).toFixed(0)}% a degree)`);
  check(Math.max(...k) === Math.max(k[7], k[8]), 'fastest side-on or just downwind'); check(at[11][7] > k[7], 'more wind, more speed');
  let tack = 0, out = 0; for (const w of [...W, 24]) for (const e of [1, -1]) { start(c, w, 50 * e); go(60, 0); tack = Math.max(tack, go(60, e, () => off() * e < -50)); for (const a of [0, 25]) for (const rest of [0, 40]) for (const rud of [1, -1]) { start(c, w, a * e); go(rest, 0); out = Math.max(out, go(60, rud, () => Math.abs(off()) > 50)); } }
  check(tack < 10, `tacks through the wind (${tack.toFixed(1)} s at most)`); check(out < 15, `turns out of the wedge from rest or drifting back (${out.toFixed(1)} s at most)`);
}
console.log('\nWind: bearing over 8 minutes (L lull, G gust)'); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (const [name, S, most] of [['calm', { wind: 2.6, rain: 0, from: 300 }, 12], ['trade', { wind: 11, rain: 0, from: 300 }, 30], ['storm', { wind: 17, rain: 1, from: 300 }, 110]]) {
  const w = newWind(300), o = []; let far = 0, fast = 0; for (let i = 0; i < 14400; i++) { const p = w.dir; windStep(w, S, 1 / 30, rnd); fast = Math.max(fast, Math.abs(turnTo(p, w.dir)) * 30 * 57.3); far = Math.max(far, Math.abs(turnTo((300 - 270) / 57.2958, w.dir)) * 57.3); if (i % 1200 === 0) o.push(bearing(w.dir).toFixed(0) + (w.gust > 1.1 ? 'G' : w.gust < .9 ? 'L' : '')); }
  console.log(`  ${name.padEnd(6)}`, o.join(' ')); check(far < most, `stays within ${most} degrees (${far.toFixed(0)}), turns at most ${fast.toFixed(1)} degrees a second`);
}
process.exit(bad ? 1 : 0);
