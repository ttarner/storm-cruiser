// Pure physics, no browser, a second or two: boat speed at each angle to the wind, and how the wind behaves over time.
const fs = require('fs'), { page } = require('./lib'), s = fs.readFileSync(page, 'utf8'); let bad = 0; const check = (ok, t) => { console.log(ok ? '  ok  ' : '  BAD ', t); if (!ok) bad++; };
const part = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error('index.html changed, not found: ' + (i < 0 ? a : b)); return s.slice(i, j).replace(/^const /gm, 'var '); };
eval(part('const sailArea =', '/* ---------- wind:')); eval(part('const TURN =', 'const wind = newWind'));
const run = (spec, drag, side, wind, deg) => { const r = newRig(), g = deg * Math.PI / 180; let u = 0, w = 0; for (let i = 0; i < 7200; i++) { const d = 1 / 60, [fx, fz] = sailStep(r, -wind * Math.cos(g) - u, -wind * Math.sin(g) - w, wind, 1, false, d, spec); u += (fx - drag(u)) * d; w += (fz - (side + .9 * Math.abs(u)) * w) * d; } return u * 1.944; };
const A = [30, 45, 60, 90, 130, 180];
for (const [name, spec, drag, side] of [['Windsurfer', boardSpec, boardDrag, 2.6], ['Sailing boat', yachtSpec, hullDrag, 1.9]]) {
  console.log(`\n${name}: knots at ${A.join(', ')} degrees off the wind`); const at = {};
  for (const w of [2.6, 7.5, 11, 17]) { at[w] = A.map(a => run(spec, drag, side, w, a)); console.log(`  ${w} m/s`.padEnd(12), at[w].map(v => v.toFixed(1).padStart(5)).join(' ')); }
  const k = at[7.5]; check(Object.values(at).flat().every(Number.isFinite), 'all speeds are finite'); check(k[0] < k[3] * .75, 'slow close to the wind'); check(Math.max(...k) === Math.max(k[3], k[4]), 'fastest side-on or just downwind'); check(at[11][3] > k[3], 'more wind, more speed');
}
console.log('\nWind: bearing over 8 minutes (L lull, G gust)'); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (const [name, S, most] of [['calm', { wind: 2.6, rain: 0, from: 300 }, 12], ['trade', { wind: 11, rain: 0, from: 300 }, 30], ['storm', { wind: 17, rain: 1, from: 300 }, 110]]) {
  const w = newWind(300), o = []; let far = 0, fast = 0; for (let i = 0; i < 14400; i++) { const p = w.dir; windStep(w, S, 1 / 30, rnd); fast = Math.max(fast, Math.abs(turnTo(p, w.dir)) * 30 * 57.3); far = Math.max(far, Math.abs(turnTo((300 - 270) / 57.2958, w.dir)) * 57.3); if (i % 1200 === 0) o.push(bearing(w.dir).toFixed(0) + (w.gust > 1.1 ? 'G' : w.gust < .9 ? 'L' : '')); }
  console.log(`  ${name.padEnd(6)}`, o.join(' ')); check(far < most, `stays within ${most} degrees (${far.toFixed(0)}), turns at most ${fast.toFixed(1)} degrees a second`);
}
process.exit(bad ? 1 : 0);
