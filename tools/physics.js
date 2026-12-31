// Pure physics, no browser, under a minute: boat speed at each angle to the wind, getting through the wind and out of it, and how the wind behaves over time.
const fs = require('fs'), { page } = require('./lib'), s = fs.readFileSync(page, 'utf8'); let bad = 0; const check = (ok, t) => { console.log(ok ? '  ok  ' : '  BAD ', t); if (!ok) bad++; };
const part = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error('index.html changed, not found: ' + (i < 0 ? a : b)); return s.slice(i, j).replace(/^const /gm, 'var '); };
eval(part('const sailArea =', '/* ---------- wind:')); eval(part('const TURN =', 'const wind = newWind'));
// the page's own sail() and motor(), on flat water with a steady wind; the angle is off the true wind, as the dial shows it
const MU = { clamp: (v, a, b) => Math.max(a, Math.min(b, v)), smoothstep: (x, a, b) => { x = MU.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); } }, T = { MathUtils: MU }, WX = -1, WZ = 0;
let craft, wind0, K, rig, rigTrim; const QA = {}, buoy = { visible: true }, windAt = () => wind0; let groundAt = () => -30; const [sail, motor] = eval(`(() => { ${part('  const FEEL =', '  const drive = dt')} return [sail, motor]; })()`), magic = QA.magic;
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

console.log('\nMagic in a voyage, sailing boat at pace 4: m/s at 20, 30, 35, 50, 90, 130, 180 degrees, then straight downwind with the helm let go');
const step = (sec, rud = 0, thr = 1, dt = 1 / 60, sea, done = () => false) => { let t = 0; for (; t < sec && !done(); t += dt) { const [avg, hb, hs, sp, sr] = sea ? sea() : [0, 0, 0, 0, 0], dw = dt && sea ? MU.clamp((avg - (K.wl ?? avg)) / dt, -6, 6) : 0; K.wl = avg; if (craft === 'cruiser' || craft === 'galley') motor(dt, thr, rud, hb, avg, sp, sr, dw); else sail(dt, thr, rud, hb, hs, avg, sp, sr, dw); } return t; };
const pace = (w, a, thr = 1, p = 4) => { magic.pace = p; start('yacht', w, a); step(60, 0, thr, .1); magic.pace = 0; return K.u; }, ANG = [20, 30, 35, 50, 90, 130, 180], fast = {};
for (const w of [3, 7.5, 11, 17]) { fast[w] = ANG.map(a => pace(w, a)); console.log(`  ${w} m/s`.padEnd(12), fast[w].map(v => v.toFixed(2)).join(' '), ' |', pace(w, 180, 0).toFixed(2)); }
check(fast[11][6] >= 3.8 && fast[11][6] <= 4.2, 'keeps its pace straight downwind'); check([7.5, 17].every(w => fast[w][6] >= 3.6 && fast[w][6] <= 4.4), 'and in less or more wind'); check(pace(7.5 * .28, 180) > 3.4 && fast[3][6] > 3.4, 'and in the calm patch behind an island');
check(Object.values(fast).every(v => v.slice(0, 3).every(u => u < .1)), 'still no way ahead up to 35 degrees off the wind'); check([3, 7.5, 11, 17].every(w => ANG.slice(3).every((a, i) => fast[w][i + 3] > pace(w, a, 1, 0) - .02 && fast[w][i + 3] < 5.4)), 'no course slower than without magic, none over 1.35 times the pace');
for (const boost of [1, 1.75]) {
  Object.assign(magic, { pace: 4, boost }); start('yacht', 11, 180, 4); step(10); const x0 = K.x; step(10); const over = Math.abs(K.x - x0) / 10, h0 = K.h, half = step(9, 1, 1, 1 / 60, null, () => K.h - h0 > Math.PI / 2), r = K.r; step(1, 1); const z = [K.z, K.z]; step(12, 1, 1, 1 / 60, null, () => { z[0] = Math.min(z[0], K.z); z[1] = Math.max(z[1], K.z); return false; });
  check(half < 3.2 && r < 1.1 && Math.abs(over / boost - 4) < .2 && z[1] - z[0] < 24, `boost ${boost}: ${over.toFixed(2)} m/s over the ground, turns 90 degrees in ${half.toFixed(1)} s, ${(r * 57.3).toFixed(0)} degrees a second, in a circle ${((z[1] - z[0]) / 2).toFixed(1)} m in radius`);
}

console.log('\nDodge: the gust, on flat water and across steep 5 m waves');
const swell = () => { const c = Math.cos(K.h), n = Math.sin(K.h), at = (a, b) => 2.5 * Math.sin((K.x + a * c - b * n) * .06 + (K.z + a * n + b * c) * .07 + clock); clock += 1 / 60; const [m, hb, hs, ht, hp] = [at(0, 0), at(3.4, 0), at(-3.6, 0), at(0, 1.4), at(0, -1.4)]; return [m * .3 + (hb + hs) * .25 + (ht + hp) * .1, hb, hs, (hb - hs) / 7, (ht - hp) / 2.8]; }; let clock = 0;
for (const [name, sea, dt] of [['flat', null, 1 / 60], ['flat, 20 steps a second', null, .05], ['waves', swell, 1 / 60]]) {
  let least = 99, most = 0, soon = 99, tilt = 0, spin = 0, high = 0, slow = 0;
  for (const side of [1, -1]) for (let n = 0; n < (sea ? 8 : 1); n++) {
    start('yacht', 11, 180, 4); clock = n * .8; step(12, 0, 1, dt, sea); const h = K.h, u = K.u; let x = K.x, z = K.z, went = 0, mx = 0, mu = 0;
    magic.gust(side); for (let t = 0; t < 1.2; t += dt) {
      step(dt * .9, 0, 1, dt, sea); const out = (-(K.x - x) * Math.sin(h) + (K.z - z) * Math.cos(h)) * side; if (t < .1 && t + dt * 1.01 >= .1) soon = Math.min(soon, out); if (t < .36) went = out;
      tilt = Math.max(tilt, Math.abs(K.rol), Math.abs(K.pit)); spin = Math.max(spin, Math.abs(K.h - h)); high = Math.max(high, Math.abs(K.y - (sea ? K.wl : 0))); slow = Math.max(slow, Math.abs(K.u - u)); }
    least = Math.min(least, went); most = Math.max(most, went);
  }
  check(least > 12.5 && most < 25 && soon > 1 && tilt < .6 && spin < .2 && high < 1.2 && slow < 1.5, `${name}: ${least.toFixed(1)} to ${most.toFixed(1)} m, ${soon.toFixed(1)} m within 0.1 s, tilt ${tilt.toFixed(2)}, turned ${spin.toFixed(2)}, at most ${high.toFixed(2)} m off the water, speed changed ${slow.toFixed(2)} m/s`);
}
const throwAt = (z0, ground, side, dt = 1 / 60) => { groundAt = ground; start('yacht', 11, 180, 4); K.x = -1; K.z = z0; magic.gust(side); let reach = -99; step(1, 0, 1, dt, null, () => { reach = Math.max(reach, K.z * side); return false; }); groundAt = () => -30; return reach; };
for (const dt of [1 / 60, .05]) check(throwAt(200, (x, z) => Math.abs(z - 210) < 1 ? 2 : -30, 1, dt) < 207.5, `does not cross a 2 m ridge, ${Math.round(1 / dt)} steps a second`);
check(throwAt(200, (x, z) => z > 198 ? -1 : -30, -1) > -186, 'gets away from ground it is touching'); check(throwAt(200, (x, z) => z > 204 ? -1 : -30, 1) < 203, 'does not land on a shoal');
check(throwAt(-10, () => -30, 1) < -2.8, 'does not cross the buoy'); start('cruiser', 11, 180); check(!magic.gust(1), 'only the sailing boat is thrown sideways'); start('yacht', 11, 180); check(magic.gust(-1) && !magic.gust(1), 'one throw at a time'); magic.pace = 0; magic.boost = 1;

console.log('\nThe cruiser: m/s through the water at 0, 45, 90, 180 degrees to the wind in a voyage, in 3 and 17 m/s of wind');
const cruise = (w, a, thr = 1, sec = 30) => { start('cruiser', w, a); step(sec, 0, thr); return K.u; }, free = [];
for (const thr of [1, .5, -.4]) free.push(cruise(11, 180, thr, 90)); start('cruiser', 11, 180); step(90); const h1 = K.h; step(3.99, 1); free.push(K.h - h1);
check([13.777, 8.816, -8.153, 2.507].every((v, i) => Math.abs(free[i] - v) < .002), `free sailing as ever: ${free.slice(0, 3).map(v => v.toFixed(2)).join(', ')} m/s at full, half and astern, ${(free[3] * 57.3).toFixed(0)} degrees in 4 s of full helm`);
Object.assign(magic, { pace: 4, boost: 1.75 }); const all = [3, 17].map(w => [0, 45, 90, 180].map(a => cruise(w, a))); console.log('  ', all.map(v => v.map(v => v.toFixed(2)).join(' ')).join(' | ')); check(all.flat().every(v => Math.abs(v - 4) < .1), 'keeps the pace on every course, straight into the wind too');
start('cruiser', 11, 180, 4); step(5); const back = [2, 6, 12].map(t => (step(t, 0, -.4), K.u)); check(back[0] < 3.7 && back[0] > 2 && back[1] < 1.6 && back[2] > -.05, `helm pulled back: ${back.map(v => v.toFixed(1)).join(', ')} m/s after 2, 8 and 20 s, never astern`);
start('cruiser', 11, 180); step(2, 1); check(K.h * 57.3 > -180 + 25, `turns from rest: ${(K.h * 57.3 + 180).toFixed(0)} degrees in 2 s`);
for (const boost of [1, 1.75, 2.275]) {
  magic.boost = boost; start('cruiser', 11, 180, 4); step(10); const x0 = K.x, h0 = K.h; step(5); const over = Math.abs(K.x - x0) / 5; step(.2, 1); const soon = K.r; const half = .2 + step(9, 1, 1, 1 / 60, null, () => K.h - h0 > Math.PI / 2); step(1, 1); const z = [K.z, K.z], r = K.r; step(12, 1, 1, 1 / 60, null, () => { z[0] = Math.min(z[0], K.z); z[1] = Math.max(z[1], K.z); return false; }); const wide = (z[1] - z[0]) / 2;
  check(Math.abs(over / boost - 4) < .1 && soon > .06 && half < 4 && (boost !== 1.75 || wide > 8 && wide < 10), `boost ${boost}: ${over.toFixed(2)} m/s over the ground, ${(soon * 57.3).toFixed(0)} degrees a second after 0.2 s, turns 90 degrees in ${half.toFixed(1)} s, ${(r * 57.3).toFixed(0)} degrees a second, in a circle ${wide.toFixed(1)} m in radius, leaning ${Math.abs(K.rol).toFixed(2)}, ${K.u.toFixed(2)} m/s through the water`);
}
magic.boost = 1.75; for (const p of [4, 0]) { magic.pace = 4; start('cruiser', 11, 180, 4); step(5); magic.pace = p; magic.idle = true; step(12, 0, 0); check(Math.abs(K.u) < .15, `let go, pace ${p}: ${K.u.toFixed(2)} m/s after 12 s`); magic.idle = false; } magic.pace = 4;

console.log('\nThe cruiser\'s burst ahead, on flat water and across steep 5 m waves');
for (const [name, sea, dt] of [['flat', null, 1 / 60], ['flat, 20 steps a second', null, .05], ['waves', swell, 1 / 60]]) {
  let least = 99, most = 0, soon = 99, tilt = 0, spin = 0, high = 0, slow = 0, kept = 0;
  for (let n = 0; n < (sea ? 16 : 1); n++) {
    const run = burst => { start('cruiser', 11, n % 2 * 90, 4); clock = n * .8; step(12, 0, 1, dt, sea); const x = K.x, z = K.z, h = K.h, o = { us: [] }; if (burst) magic.burst(); for (let i = 1; i * dt < 1.21; i++) { step(dt * .9, 0, 1, dt, sea); const out = (K.x - x) * Math.cos(h) + (K.z - z) * Math.sin(h), t = i * dt; if (t < .101) o.soon = out; if (t < .36) o.went = out; o.us.push(K.u); if (burst) { tilt = Math.max(tilt, Math.abs(K.rol), Math.abs(K.pit)); spin = Math.max(spin, Math.abs(K.h - h)); high = Math.max(high, Math.abs(K.y - (sea ? K.wl : 0))); } } return o; };
    const a = run(true), b = run(false); least = Math.min(least, a.went); most = Math.max(most, a.went); soon = Math.min(soon, a.soon); a.us.forEach((u, i) => { slow = Math.max(slow, Math.abs(u - b.us[i])); });
  }
  check(least > 16.5 && most < 21 && soon > 2 && tilt < .6 && spin < .05 && high < 1.5 && slow < 1, `${name}: ${least.toFixed(1)} to ${most.toFixed(1)} m in 0.35 s, ${soon.toFixed(1)} m within 0.1 s, tilt ${tilt.toFixed(2)}, turned ${spin.toFixed(2)}, at most ${high.toFixed(2)} m off the water, at most ${slow.toFixed(2)} m/s from her speed without it`);
}
const dash = (x0, ground, dt = 1 / 60) => { groundAt = ground; start('cruiser', 11, 180, 4); K.h = 0; K.vx = 4; K.x = x0; K.z = 0; magic.burst(); let far = -1e9; step(.4, 0, 1, dt, null, () => { far = Math.max(far, K.x); return false; }); groundAt = () => -30; return far; };
for (const dt of [1 / 60, .05, .1]) check(dash(200, x => Math.abs(x - 212) < 1 ? 2 : -30, dt) < 209.5, `does not cross a 2 m ridge, ${Math.round(1 / dt)} steps a second`);
check(dash(200, x => x > 210 ? -.6 : -30) < 208.5, 'nor a shoal'); check(dash(200, x => x < 199 ? 0 : -30) > 215, 'gets off ground astern of her'); check(dash(-14, () => -30) < -4, 'does not cross the buoy');
start('cruiser', 11, 180, 4); step(5); const h2 = K.h; magic.burst(); step(.35, 1); const turned = K.h - h2; step(.5, 1); check(turned > .02 && K.h - h2 > .2, `steers through it and after: ${(turned * 57.3).toFixed(0)} degrees at its end, ${((K.h - h2) * 57.3).toFixed(0)} half a second later`);
start('cruiser', 11, 180, 4); check(magic.burst() && !magic.burst(), 'one burst at a time'); const x1 = K.x; magic.gust(0); step(.2); check(Math.abs(K.x - x1) < 2, 'gust(0) ends it'); step(.2); check(magic.burst(), 'and she can go again');
for (const c of ['yacht', 'sail']) { start(c, 11, 180); magic.gust(0); check(!magic.burst(), `no burst for the ${c === 'yacht' ? 'sailing boat' : 'windsurfer'}`); } magic.pace = 0; magic.boost = 1;

console.log('\nThe galley: m/s through the water at 0, 45, 90, 180 degrees to the wind in a voyage, in 3 and 17 m/s of wind');
Object.assign(magic, { pace: 4, boost: 1.75 }); const row = (w, a) => { start('galley', w, a); step(20); return K.u; }, rows = [3, 17].map(w => [0, 45, 90, 180].map(a => row(w, a))); console.log('  ', rows.map(v => v.map(v => v.toFixed(2)).join(' ')).join(' | ')); check(rows.flat().every(v => Math.abs(v - 4) < .1), 'keeps the pace on every course, straight into the wind too');
const circle = (c, sea) => { start(c, 11, 180, 4); clock = 0; step(10, 0, 1, 1 / 60, sea); const h0 = K.h, half = step(9, 1, 1, 1 / 60, sea, () => K.h - h0 > Math.PI / 2); step(1, 1, 1, 1 / 60, sea); const z = [K.z, K.z], r = K.r; let tilt = 0; step(12, 1, 1, 1 / 60, sea, () => { z[0] = Math.min(z[0], K.z); z[1] = Math.max(z[1], K.z); tilt = Math.max(tilt, Math.abs(K.rol), Math.abs(K.pit)); return false; }); return { half, wide: (z[1] - z[0]) / 2, r, u: K.u, tilt }; };
for (const boost of [1, 1.75, 2.275]) { magic.boost = boost; const g = circle('galley'), y = circle('yacht'); check(g.wide < y.wide * .8 && g.wide > 2.5 && g.half < y.half && g.u > 2.9 && g.tilt < .5, `boost ${boost}: turns 90 degrees in ${g.half.toFixed(1)} s, ${(g.r * 57.3).toFixed(0)} degrees a second, in a circle ${g.wide.toFixed(1)} m in radius against the sailing boat's ${y.wide.toFixed(1)}, leaning ${g.tilt.toFixed(2)}, ${g.u.toFixed(2)} m/s through the water`); }
magic.boost = 1.75; start('galley', 11, 180); step(1.5, 1); check(K.h * 57.3 + 180 > 45, `turns from rest: ${(K.h * 57.3 + 180).toFixed(0)} degrees in 1.5 s`);
start('galley', 11, 180, 4); step(5); magic.idle = true; step(12, 0, 0); check(Math.abs(K.u) < .15, `let go: ${K.u.toFixed(2)} m/s after 12 s`); magic.idle = false;

console.log('\nThe galley\'s spin, on flat water and across steep 5 m waves');
for (const [name, sea, dt] of [['flat', null, 1 / 60], ['flat, 20 steps a second', null, .05], ['waves', swell, 1 / 60]]) {
  let least = 999, most = 0, slow = 0, tilt = 0, high = 0, off = 0, after = 0;
  for (const side of [1, -1]) for (const rud of [0, side, -side]) for (let n = 0; n < (sea ? 6 : 1); n++) {
    start('galley', 11, 180, 4); clock = n * .8; step(12, 0, 1, dt, sea); const h = K.h, u = K.u, x = K.x, z = K.z; magic.spin(side); let t = 0;
    for (let i = 1; i * dt < .351 + dt * .5; i++) { step(dt * .9, rud, 1, dt, sea); t = i * dt; tilt = Math.max(tilt, Math.abs(K.rol), Math.abs(K.pit)); high = Math.max(high, Math.abs(K.y - (sea ? K.wl : 0))); }
    const to = (K.h - h) * side * 57.3; least = Math.min(least, to); most = Math.max(most, to); if (!sea) slow = Math.max(slow, Math.abs(K.u - u)); off = Math.max(off, Math.abs(-K.vx * Math.sin(K.h) + K.vz * Math.cos(K.h))); after = Math.max(after, Math.hypot(K.x - x, K.z - z));
  }
  check(least > 97 && most < 103 && slow < .3 && off < 1.5 && tilt < .6 && high < 1.5 && after < 4, `${name}: ${least.toFixed(0)} to ${most.toFixed(0)} degrees in 0.35 s, whatever the helm, moved at most ${after.toFixed(1)} m, speed changed ${slow.toFixed(2)} m/s, sideways ${off.toFixed(2)} m/s, tilt ${tilt.toFixed(2)}, at most ${high.toFixed(2)} m off the water`);
}
const ends = () => Math.max(...[4.6, 2.4, 0, -2.4, -3.8].flatMap(a => [-1.2, 0, 1.2].map(b => groundAt(K.x + a * Math.cos(K.h) - b * Math.sin(K.h), K.z + a * Math.sin(K.h) + b * Math.cos(K.h)) + .3)));
for (const dt of [1 / 60, .05]) for (const gap of [3, 3.5, 5, 7]) for (const side of [1, -1]) { groundAt = (x, z) => 2 - Math.max(0, gap - z * side) * 1.2; start('galley', 11, 180, 4); K.h = 0; K.vx = 4; K.vz = 0; magic.gust(0); const was = ends(); magic.spin(side); let deep = -99; step(.35, 0, 1, dt, null, () => { deep = Math.max(deep, ends()); return false; }); groundAt = () => -30; check(deep <= Math.max(0, was) + .01 && K.h * side > (gap > 3 ? 1.7 : 0), `beside a shore ${gap} m off to ${side > 0 ? 'starboard' : 'port'}, ${Math.round(1 / dt)} steps a second: turned ${(K.h * side * 57.3).toFixed(0)} degrees towards it, never onto it`); }
magic.gust(0); start('galley', 11, 180, 4); check(magic.spin(1) && !magic.spin(-1), 'one spin at a time'); step(.1); const h3 = K.h; magic.gust(0); step(.2); check(Math.abs(K.h - h3) < .02, 'gust(0) ends it'); check(magic.spin(-1) && !magic.gust(1) && !magic.burst(), 'and she can go again; no throw and no burst for her');
for (const c of ['yacht', 'sail', 'cruiser']) { start(c, 11, 180); magic.gust(0); check(!magic.spin(1), `no spin for the ${c}`); }

console.log('\nThe current');
for (const c of ['yacht', 'cruiser', 'galley', 'sail']) {
  const run = D => { start(c, 11, 130, 4); magic.pace = c === 'sail' ? 0 : 4; magic.drift = D; step(5, .2); magic.drift = null; return { ...K }; }, a = run(null), b = run({ x: 0, z: 0 }), d = run({ x: 2, z: -1 }); magic.pace = 4;
  check(a.x === b.x && a.z === b.z && Math.abs(d.x - a.x - 10) < .1 && Math.abs(d.z - a.z + 5) < .1 && d.u === a.u && d.h === a.h, `${c}: 5 s in 2 m/s east and 1 north carry her ${(d.x - a.x).toFixed(2)} and ${(d.z - a.z).toFixed(2)} m, her own way unchanged`);
  groundAt = (x, z) => 2 - Math.max(0, 40 - x) * .5; magic.drift = { x: 3, z: 1 }; magic.idle = true; magic.pace = 0; start(c, 0, 90); K.x = 20; step(30, 0, 0); const land = K.x, along = K.z; magic.idle = false; magic.pace = 4; magic.drift = null; groundAt = () => -30; check(land < 36 && land > 28 && along > 20, `${c}: is not carried onto a shore, but along it (${land.toFixed(1)} m of 36, ${along.toFixed(0)} m along)`);
}
magic.pace = 0; magic.boost = 1; for (const c of ['yacht', 'sail', 'cruiser']) { start(c, 11, 90, 3); step(5, .3); const a = { ...K }; magic.drift = { x: 0, z: 0 }; start(c, 11, 90, 3); step(5, .3); magic.drift = null; check(['x', 'z', 'h', 'u', 'y', 'rol', 'pit'].every(k => a[k] === K[k]), `${c}: in free sailing nothing is added`); }
process.exit(bad ? 1 : 0);
