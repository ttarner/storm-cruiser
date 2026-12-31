// Every sound of the game as plain numbers, made from what is on board and what is under it: wood, rope, iron, skin, paper, glass, water, breath. No recordings and no Web Audio
// here, so it runs in a worker, on the page or in node. `make(name, i)` gives one take: { R, ch: [Float32Array, ...], loop }. The same name and number always give the same take.
const TAU = Math.PI * 2, { sin, cos, exp, abs, min, max, PI, tanh, sqrt, random } = Math;
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const smooth = (a, b, x) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// the workbench of one take: R samples a second, r() random from 0 to 1, and tools that add to the numbers in d
function bench(R, r) {
  const mid = (a, b) => a + (b - a) * r(), pow = (a, b) => a * (b / a) ** r(), noise = () => r() * 2 - 1;
  // a filter that can move while it runs: lp, bp and hp after each step
  const filter = () => { let a = 0, b = 0; const o = { lp: 0, bp: 0, hp: 0, step(x, f, q = .7) { const g = Math.tan(PI * min(.49, f / R)), k = 1 / q, h = 1 / (1 + g * (g + k)), v3 = x - b, v1 = h * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; o.lp = v2; o.bp = v1 * k; o.hp = x - k * v1 - v2; return o; } }; return o; };
  // a line that wanders between 0 and 1, turning about `rate` times a second
  const wander = rate => { let a = r(), b = r(), t = 0; return () => { t += rate / R; if (t >= 1) { t -= 1; a = b; b = r(); } const k = t * t * (3 - 2 * t); return a + (b - a) * k; }; };
  // things that ring when struck: modes are [frequency, seconds to fade by 60 dB, strength]
  const ring = (d, at, modes, v = 1, soft = .0004) => { const n0 = at * R | 0; for (const [f, len, a] of modes) { if (f > R * .45) continue; const n = min(d.length - n0, len * 1.2 * R | 0), k = exp(-6.9 / (len * R)), w = TAU * f / R, c = cos(w) * k, s = sin(w) * k, ph = r() * TAU, up = 1 - exp(-1 / (soft * R)); let x = cos(ph) * a * v, y = sin(ph) * a * v, e = 0; for (let i = 0; i < n; i++) { e += (1 - e) * up; if (n0 + i >= 0) d[n0 + i] += y * e; const t = x * c - y * s; y = x * s + y * c; x = t; } } };
  const wood = (f, len, dull = 1) => [1, 1.58, 2.24, 2.92, 3.7, 4.6, 5.9].map((k, i) => [f * k * mid(.97, 1.03), len * mid(.7, 1.2) / (1 + i * .45), mid(.5, 1) / (1 + i * dull)]);
  const iron = (f, len) => [1, 1.006, 2.76, 2.79, 5.4, 8.9, 13.3].map((k, i) => [f * k * mid(.995, 1.005), len * mid(.8, 1.2) / (1 + i * .35), mid(.6, 1) / (1 + i * .5)]);
  const glass = (f, len) => [1, 1.0035, 2.32, 2.326, 4.25, 6.63].map((k, i) => [f * k, len * mid(.85, 1.15) / (1 + i * .5), mid(.6, 1) / (1 + i * .7)]);
  const bronze = (f, len) => [.5, 1, 1.003, 1.19, 1.5, 2, 2.01, 2.74, 3.76, 5.4].map((k, i) => [f * k, len / (.6 + k * .75), [.5, .7, .5, .5, .25, .6, .4, .3, .2, .12][i]]);
  // one bubble: it sings by its size and rises as it nears the surface
  const bubble = (d, at, f, v, up = .9) => { const n0 = at * R | 0, dec = 14 + f * .022, n = min(d.length - n0, 5.5 / dec * R | 0); let ph = 0; for (let i = 0; i < n; i++) { const t = i / R, e = exp(-t * dec) * smooth(0, 1.6 / f, t); ph += TAU * f * (1 + up * t * dec * .16) / R; if (n0 + i >= 0) d[n0 + i] += sin(ph) * e * v; } };
  const bubbles = (d, a, b, n, lo, hi, v, when = r) => { for (let i = 0; i < n; i++) { const f = lo * (hi / lo) ** (r() ** .8); bubble(d, a + (b - a) * when(), f, v * (.15 + r() ** 3) * (lo / f) ** .35, mid(.3, 1.6)); } };
  // breath and water: noise through a filter. f(t) its height, v(t) its strength
  const air = (d, a, b, f, v, q = .7, kind = 'bp') => { const F = filter(); for (let i = max(0, a * R | 0), e = min(d.length, b * R | 0); i < e; i++) { const t = i / R - a; d[i] += F.step(noise(), f(t), q)[kind] * v(t); } };
  const splash = (d, at, len, v, lo = 500, hi = 5200) => { air(d, at, at + len * 1.4, t => lo + (hi - lo) * exp(-t / len * 5), t => v * min(1, t * 160) * exp(-t / len * 5.5), .4); bubbles(d, at + len * .1, at + len * 1.2, 34 * len + 8 | 0, 300, 2600, v * .5, () => r() ** 1.6); };
  // stick and slip: the way a joint creaks. rate(t) clicks a second, each shaking the timber
  const creak = (d, a, b, rate, v, modes) => { let t = a; while (t < b) { const k = (t - a) / (b - a); ring(d, t, modes, v(k) * mid(.6, 1), .0003); t += (r() < .06 ? mid(2, 4) : mid(.62, 1.4)) / rate(k); } };
  // a blow you feel: a tone that falls, bent so that small speakers still have something of it
  const thump = (d, at, from, to, len, v, bend = 2.2) => { const n0 = at * R | 0, n = min(d.length - n0, len * 1.3 * R | 0); let ph = 0; for (let i = 0; i < n; i++) { const t = i / R; ph += TAU * (to + (from - to) * exp(-t / len * 7)) / R; const x = tanh(sin(ph) * bend * exp(-t / len * 4)); d[n0 + i] += x * v * min(1, t * 700) * exp(-t / len * 3.5); } };
  const snap = (d, at, v, f = 2500, len = .012) => air(d, at, at + len * 6, () => f, t => v * exp(-t / len), .6);
  // plucked: a loop of string that loses its brightness
  const pluck = (d, at, f, len, v, bright = .5) => { const N = R / f, n = N | 0, fr = N - n, s = new Float32Array(n + 2), n0 = at * R | 0; let lp = 0; for (let i = 0; i < n + 2; i++) { lp += (noise() - lp) * bright; s[i] = lp; } const k = exp(-6.9 / (len * f)); let p = 0, last = 0; for (let i = 0; n0 + i < d.length; i++) { const a = s[p], b = s[(p + 1) % (n + 1)], x = a + (b - a) * (1 - fr); d[n0 + i] += x * v; const y = (x * .5 + last * .5) * k; last = x; s[p] = y; p = (p + 1) % (n + 1); } };
  const gun = (d, at, v, size = 1) => { thump(d, at, 150 / size, 42 / size, .5 * size, v * 1.1, 3); air(d, at, at + 1.5 * size, t => 160 + 3600 * exp(-t * 16 / size), t => v * 1.5 * min(1, t * 900) * (exp(-t * 11 / size) + .16 * exp(-t * 2.6 / size)), .4, 'lp'); snap(d, at, v * .5, 1800, .006); };
  const paper = (d, a, b, v, lo = 1800) => { const F = filter(), H = filter(); let c = 0, e = 0; for (let i = a * R | 0, n = min(d.length, b * R | 0), i0 = i; i < n; i++) { const k = (i - i0) / (n - i0); if (r() < 900 / R * sin(PI * k)) c = r() ** 2; e += (c - e) * .2; c *= 1 - 260 / R; d[i] += H.step(F.step(noise(), lo * 2.2 + 2600 * k, .5).bp, lo * .5).hp * (e * 1.5 + .12) * sin(PI * k) ** .7 * v; } };
  // voices: a rough low tone shaped by a throat. vowel is three heights
  const voice = (d, a, b, f, v, vowel, breath = .25) => { const A = filter(), B = filter(), C = filter(), w = wander(5), w2 = wander(.7); let ph = r(); for (let i = a * R | 0, n = min(d.length, b * R | 0); i < n; i++) { const t = i / R - a, k = f(t) * (1 + .012 * (w() - .5) + .03 * (w2() - .5)); ph += k / R; ph -= ph | 0; const g = (ph < .6 ? sin(PI * ph / .6) ** 2 * (1 - .4 * ph) : 0) - .3 + noise() * breath, o = vowel(t); d[i] += (A.step(g, o[0], 6).bp + B.step(g, o[1], 8).bp * .55 + C.step(g, o[2], 8).bp * .22) * v(t); } };
  const grit = (d, k) => { for (let i = 0; i < d.length; i++) d[i] = tanh(d[i] * k); };
  return { R, r, mid, pow, noise, filter, wander, ring, wood, iron, glass, bronze, bubble, bubbles, air, splash, creak, thump, snap, pluck, gun, paper, voice, grit };
}

const OO = [310, 720, 2300], OH = [430, 860, 2400], AH = [640, 1080, 2500], hold = o => () => o, swell = len => t => max(0, sin(PI * max(0, min(1, t / len))));
const D = 146.83;                                                         // the music's home note, D below middle C
// name: [takes, seconds, samples a second, channels, loop, make(d, bench, take)]
const S = {
  /* ---------- the sea and the weather, as beds that go round ---------- */
  deep: [1, 19, 16000, 1, 1, (d, b) => { const F = b.filter(), w = b.wander(.35), w2 = b.wander(.9); let v = 0; for (let i = 0; i < d.length; i++) { v = v * .992 + b.noise() * .13; const k = w(); d[i] = F.step(v, 150 + 420 * k * k, .6).lp * (.35 + .9 * k) * (.8 + .4 * w2()); } }],
  crests: [1, 17, 24000, 1, 1, (d, b) => { const F = b.filter(), w = b.wander(.5), w2 = b.wander(.23), w3 = b.wander(7); for (let i = 0; i < d.length; i++) { const k = .55 * w() + .45 * w2(); d[i] = F.step(b.noise(), 900 + 2600 * k, .35).bp * (.10 + 1.2 * k * k) * (.75 + .5 * w3()); } b.bubbles(d, 0, d.length / b.R - .3, 260, 500, 3800, .06); }],
  air: [1, 23, 22050, 1, 1, (d, b) => { const F = b.filter(), G = b.filter(), w = b.wander(.4), w2 = b.wander(1.7), w3 = b.wander(6); for (let i = 0; i < d.length; i++) { const k = .65 * w() + .35 * w2(), n = b.noise(); d[i] = (F.step(n, 210 + 520 * k, .9).bp + .35 * G.step(n, 700 + 900 * k, 1.6).bp * k) * (.25 + 1.1 * k * k) * (.85 + .3 * w3()); } }],
  rigging: [1, 21, 12000, 1, 1, (d, b) => { for (const [f, a] of [[610, 1], [845, .8], [1130, .55], [1720, .3]]) { const F = b.filter(), w = b.wander(.6), w2 = b.wander(.31), w3 = b.wander(9); for (let i = 0; i < d.length; i++) { const k = w() * w2(); d[i] += F.step(b.noise(), f * (.9 + .28 * k + .008 * w3()), 26).bp * k * k * 6 * a; } } }],
  rain: [1, 11, 28000, 1, 1, (d, b) => { const F = b.filter(), w = b.wander(.8); for (let i = 0; i < d.length; i++) d[i] = F.step(b.noise(), 5200, .4).hp * (.10 + .05 * w()); b.bubbles(d, 0, d.length / b.R - .1, 1500, 1500, 7800, .14); }],
  deck: [1, 11, 24000, 1, 1, (d, b) => { for (let i = 0; i < 420; i++) b.ring(d, b.r() * (d.length / b.R - .2), [[b.pow(420, 2400), .03, 1], [b.pow(1500, 5200), .012, .6]], .05 + b.r() ** 4 * .5); b.bubbles(d, 0, d.length / b.R - .1, 240, 900, 3400, .16); }],
  surf: [1, 24, 24000, 1, 1, (d, b) => { let t = b.mid(0, 1.5); while (t < d.length / b.R - 5) { const v = b.mid(.55, 1), up = b.mid(.9, 1.6); b.air(d, t, t + 5.5, x => 420 + 3300 * exp(-abs(x - up) * 1.1), x => v * (x < up ? (x / up) ** 2 : exp(-(x - up) * 1.15)), .35); b.bubbles(d, t + up, t + up + 3, 70, 900, 5200, v * .10); t += b.mid(4.2, 6.4); } }],
  wake: [1, 9, 24000, 1, 1, (d, b) => { const F = b.filter(), w = b.wander(3.2), w2 = b.wander(.8); for (let i = 0; i < d.length; i++) { const k = w() * .6 + w2() * .4; d[i] = F.step(b.noise(), 520 + 1500 * k, .45).bp * (.25 + .8 * k * k); } b.bubbles(d, 0, d.length / b.R - .2, 420, 280, 2400, .20); }],
  gurgle: [1, 10, 22050, 1, 1, (d, b) => { b.bubbles(d, 0, d.length / b.R - .3, 300, 170, 1100, .5); b.air(d, 0, 99, () => 330, () => .05, 1.2); }],
  // a diesel of four cylinders, none quite like the next: eight turns, then round again
  idle: [1, 0, 22050, 1, 2, (d, b) => motor(d, b, 32, 0)], load: [1, 0, 22050, 1, 2, (d, b) => motor(d, b, 32, 1)],
  /* ---------- the storm ---------- */
  roar: [1, 17, 22050, 1, 1, (d, b) => { const F = b.filter(), G = b.filter(), w = b.wander(1.3), w2 = b.wander(.4), w3 = b.wander(11); let v = 0; for (let i = 0; i < d.length; i++) { const n = b.noise(), k = .5 * w() + .5 * w2(); v = v * .985 + n * .16; d[i] = tanh(1.5 * (F.step(v, 110 + 260 * k, .8).lp * (.5 + .9 * k) + G.step(n, 420 + 900 * k, .8).bp * .55 * k * k * (.6 + .8 * w3()))); } }],
  // everything the sea has taken: many throats, close to one note and never on it
  drowned: [1, 22, 12000, 1, 1, (d, b) => { for (let i = 0; i < 9; i++) { const f0 = D / 2 * [1, 1, 1.5, 1.5, 1.059, .75, 2, 1.12, .5][i] * b.mid(.985, 1.015), n = 3; let t = b.mid(-3, 2); while (t < 21) { const len = b.mid(4, 8), slide = b.mid(-.06, .03), O = b.r() < .6 ? OO : OH; b.voice(d, max(0, t), t + len, x => f0 * (1 + slide * x / len), x => .5 * swell(len)(x) ** 1.4 / sqrt(n), x => O, .5); t += len * b.mid(.7, 1.2); } } }],
  /* ---------- the sea and the ship, one by one ---------- */
  lap: [7, 1.5, 24000, 1, 0, (d, b) => { const v = b.mid(.6, 1); b.air(d, 0, 1.3, t => 260 + b.mid(500, 520) * exp(-t * 4), t => v * .5 * min(1, t * 22) * exp(-t * 5), .5); b.bubbles(d, .03, .9, 26, 190, 1300, .55, () => b.r() ** 1.7); }],
  slam: [4, 1.8, 24000, 1, 0, (d, b) => { b.thump(d, 0, 105, 46, .34, .9); b.ring(d, .004, b.wood(b.mid(92, 128), .32), .35); b.splash(d, .05, .95, .5, 380, 3600); }],
  crest: [4, 4.6, 24000, 1, 0, (d, b) => { const p = b.mid(1.2, 1.9), w = b.wander(6); b.air(d, 0, 4.6, t => 480 + 2700 * exp(-abs(t - p) * 1.3), t => (t < p ? (t / p) ** 2.4 : exp(-(t - p) * 1.35)) * (.6 + .7 * w()), .4); b.bubbles(d, p - .2, p + 2.2, 120, 700, 4200, .12, () => b.r() ** 1.5); }],
  creak: [8, 1.9, 24000, 1, 0, (d, b, i) => { const f = b.pow(170, 420), m = [[f, .09, 1], [f * 2.3, .05, .7], [f * 3.9, .03, .5], [f * 6.1, .02, .25]], a = b.mid(16, 34), z = a * b.mid(.7, 2.2); b.creak(d, .02, b.mid(.7, 1.7), k => a + (z - a) * sin(PI * k * .8), k => .7 * sin(PI * k) ** .6, m); }],
  rope: [4, .9, 24000, 1, 0, (d, b) => { const f = b.pow(500, 900); b.creak(d, .02, b.mid(.35, .75), k => 55 + 60 * k, k => .5 * sin(PI * k), [[f, .02, 1], [f * 2.1, .012, .7]]); }],
  flap: [6, .5, 24000, 1, 0, (d, b) => { b.thump(d, 0, 190, 80, .09, .55, 1.5); b.air(d, 0, .4, t => 420 + 2100 * exp(-t * 26), t => min(1, t * 500) * exp(-t * b.mid(16, 26)), .5); }],
  gybe: [3, 1.2, 24000, 1, 0, (d, b) => { b.air(d, 0, .3, t => 300 + 2200 * t, t => .4 * (t / .28) ** 3 * (t < .28), .7); b.thump(d, .28, 230, 62, .26, 1, 2.6); b.air(d, .28, 1, t => 420 + 3200 * exp(-t * 22), t => 1.4 * exp(-t * 13), .5); b.ring(d, .285, b.wood(150, .35), .5); }],
  buoy: [2, 4.5, 24000, 1, 0, (d, b, i) => { b.ring(d, 0, b.bronze(392 + i * 7, 3.4), .5); b.snap(d, 0, .25, 2600, .006); }],
  near: [3, 6, 24000, 1, 0, (d, b) => { b.snap(d, 0, 1.6, 3600, .035); thunder(d, b, .02, 1, 4.8, 2600); }], far: [3, 10, 8000, 1, 0, (d, b) => thunder(d, b, 0, .2, 8.5, 260)],
  /* ---------- theirs: wood, iron and breath ---------- */
  knock: [6, .3, 24000, 1, 0, (d, b) => { b.ring(d, 0, b.wood(b.mid(230, 330), .11, .6), .7); b.snap(d, 0, .5, 1500, .006); }],
  wreck: [5, 1.9, 24000, 1, 0, (d, b) => { b.thump(d, 0, 130, 52, .24, .7); for (let i = 0, t = 0; i < 11; i++) { b.ring(d, t, b.wood(b.pow(170, 760), b.mid(.05, .16), .5), b.mid(.25, .8) * exp(-t * 2.2)); b.snap(d, t, .4 * exp(-t * 3), b.pow(1200, 3800), .005); t += b.mid(.01, .11); } b.splash(d, .12, .8, .42, 340, 2900); b.bubbles(d, .5, 1.6, 18, 130, 480, .7); }],
  galleon: [2, 5.2, 24000, 1, 0, (d, b) => { b.thump(d, 0, 95, 36, .7, 1, 3); for (let i = 0, t = 0; i < 26; i++) { b.ring(d, t, b.wood(b.pow(90, 420), b.mid(.08, .3), .5), b.mid(.3, .9) * exp(-t)); b.snap(d, t, .4 * exp(-t * 1.4), b.pow(900, 3000), .006); t += b.mid(.02, .16); } b.creak(d, .5, 2.9, k => 24 - 13 * k, k => .8 * (1 - k) ** .5, [[128, .16, 1], [305, .08, .8], [560, .05, .5]]); b.splash(d, .9, 2.2, .5, 240, 2100); b.bubbles(d, 1.8, 4.8, 60, 75, 420, .8); }],
  arm: [3, 2.2, 24000, 1, 0, (d, b) => { const f = b.mid(58, 70); b.voice(d, 0, 1.5, t => f * (1.5 - .5 * min(1, t)), t => .9 * exp(-t * 2.4) * min(1, t * 30), hold([260, 620, 1500]), .8); b.splash(d, .05, 1.2, .5, 280, 2300); b.bubbles(d, .3, 1.9, 40, 100, 700, .7); }],
  blow: [5, 1.3, 24000, 1, 0, (d, b) => { b.thump(d, 0, 142, 50, .36, 1, 3); b.ring(d, .002, b.wood(b.mid(112, 150), .4, .55), .75); b.snap(d, 0, .7, 1300, .01); b.creak(d, .16, .7, () => 38, k => .22 * (1 - k), [[310, .06, 1], [770, .03, .6]]); }],
  dent: [4, 1.6, 24000, 1, 0, (d, b) => { b.thump(d, 0, 125, 48, .3, .9, 3); b.ring(d, .001, b.iron(b.mid(148, 176), .9), .42); b.snap(d, 0, .7, 1900, .008); }],
  // four strokes and a fifth across them: the ports of a broadside swing up one after the other
  ports: [3, 1.25, 24000, 1, 0, (d, b) => { for (let i = 0; i < 5; i++) { const t = i * .155 + (i === 4 ? .05 : 0); b.ring(d, t, b.wood(i === 4 ? 205 : 330 + i * 16, i === 4 ? .2 : .08, .5), i === 4 ? 1 : .6); b.snap(d, t, .4, 1700, .005); b.ring(d, t + .006, b.iron(1240 + b.mid(0, 160), .10), .10); } }],
  broadside: [3, 3, 24000, 1, 0, (d, b) => { let t = 0; for (let i = 0; i < 5; i++) { b.gun(d, t, b.mid(.6, 1), b.mid(.85, 1.15)); t += b.mid(.045, .12); } }],
  bubbles: [3, 1.5, 24000, 1, 0, (d, b) => { b.bubbles(d, 0, 1.25, 64, 130, 900, .6, () => b.r() ** .55); let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / b.R; ph += TAU * (330 * exp(-t * 1.15) + b.noise() * 2) / b.R; d[i] += tanh(1.8 * sin(ph)) * .34 * sin(PI * min(1, t / 1.3)) ** .8; } }],
  rise: [3, 2, 24000, 1, 0, (d, b) => { b.thump(d, 0, 110, 40, .4, .9, 2.6); b.splash(d, 0, 1.3, .8, 420, 4600); b.voice(d, .03, 1, t => 74 - 14 * t, t => .7 * exp(-t * 3.4), hold([300, 700, 1700]), .9); }],
  brace: [1, 1.7, 24000, 1, 0, (d, b) => { b.creak(d, 0, 1.45, k => 14 + 92 * k ** 1.6, k => .35 + .65 * k, [[118, .14, 1], [262, .09, .9], [590, .05, .7], [1310, .03, .4]]); b.thump(d, 1.46, 150, 60, .14, .9); }],
  ghost: [2, 6, 12000, 1, 0, (d, b, i) => { for (const [f, v] of [[1, 1], [1.5, .6], [1.06, .5], [.5, .9], [2, .3]]) b.voice(d, 0, 6, t => D / 2 * f * (i ? 1.06 : 1) * (.94 + .06 * smooth(0, 1.2, t)) * (1 - .05 * smooth(3, 6, t)), t => .7 * v * smooth(0, .9, t) * (1 - smooth(2.6, 6, t)), t => OO.map((o, j) => o + (OH[j] - o) * smooth(1, 3, t)), .5); b.ring(d, 0, b.bronze(98, 5.5), .8); b.thump(d, 0, 80, 34, .9, .8, 3); }],
  /* ---------- the player's magic: glass and water ---------- */
  bolt: [8, .5, 32000, 1, 0, (d, b, i) => { const f = D * 4 * [1, 1.5, 1.189, 1.334, 1, 1.782, 1.5, 1.189][i]; b.bubble(d, 0, b.mid(520, 760), .7, 2.4); b.ring(d, .004, b.glass(f, .22), .20, .002); b.air(d, 0, .25, t => 900 + 3000 * min(1, t * 6), t => .16 * exp(-t * 18), .8); }],
  wave: [2, 4.4, 24000, 1, 0, (d, b) => { b.air(d, 0, 4.4, t => 240 + 1900 * smooth(0, 1, t) * exp(-max(0, t - 1) * .7), t => 1.2 * smooth(0, .75, t) * exp(-max(0, t - .9) * 1.15), .4); b.thump(d, .72, 90, 38, .9, .8, 2.5); b.bubbles(d, .5, 3.4, 130, 180, 2200, .34, () => b.r() ** 1.4); for (const [k, t] of [[1, 0], [1.5, .16], [2, .32]]) rim(d, b, t, D * 2 * k, 2.4, .13); }],
  shield: [2, 2.2, 32000, 1, 0, (d, b) => { b.bubbles(d, 0, .8, 70, 380, 3000, .3, () => b.r() ** .7); [1, 1.5, 2, 2.67].forEach((k, i) => rim(d, b, i * .09, D * 4 * k, 1.8 - i * .2, .2)); }],
  spill: [2, 1.8, 32000, 1, 0, (d, b) => { for (let i = 0; i < 26; i++) b.ring(d, b.r() ** 2 * .7, b.glass(b.pow(1100, 5200), b.mid(.08, .4)), b.mid(.05, .22)); b.splash(d, 0, .9, .6, 500, 5200); }],
  lightning: [3, 1.7, 40000, 1, 0, (d, b) => { let t = 0; for (let j = 0; j < 4; j++) { b.snap(d, t, 1.2 - j * .2, b.mid(2600, 5200), .012); b.ring(d, t, b.glass(D * 8 * [1, 1.5, 1.189, 2][j], .5), .20); let u = t; while (u < t + .13) { b.snap(d, u, b.mid(.1, .6), b.pow(1800, 8000), .0012); u += b.mid(.002, .012); } t += b.mid(.05, .085); } b.thump(d, 0, 170, 55, .22, .6); while (t < 1.2) { b.snap(d, t, .2 * exp(-t * 2.6), b.pow(2500, 9000), .001); t += b.mid(.004, .05); } }],
  fog: [1, 5, 22050, 1, 0, (d, b) => { b.air(d, 0, 5, t => 520 - 240 * smooth(0, 4, t), t => .9 * smooth(0, 1.1, t) * (1 - smooth(1.6, 5, t)), .7); for (const k of [1, 1.5]) rim(d, b, .3, D * k, 3.6, .3); }],
  borrowed: [1, 3.4, 24000, 1, 0, (d, b) => { b.air(d, 0, 3.4, t => 260 + 1500 * smooth(0, 1.1, t) - 300 * smooth(1.2, 3.4, t), t => smooth(0, .8, t) * (1 - smooth(1.2, 3.4, t)), 2.2); b.air(d, 0, 3.4, t => 600 + 2100 * smooth(0, 1, t), t => 1.4 * smooth(.1, .9, t) * (1 - smooth(1, 2.6, t)), 12); [1, 1.334, 1.5].forEach((k, i) => rim(d, b, .12 * i, D * 2 * k, 2, .16)); }],
  whirl: [1, 5.6, 24000, 1, 0, (d, b) => { b.air(d, 0, 5.6, t => { const p = 1.4 * t + .25 * t * t; return 420 + 260 * sin(TAU * p) + 60 * t; }, t => { const p = 1.4 * t + .25 * t * t; return smooth(0, .8, t) * (1 - smooth(4.6, 5.6, t)) * (.55 + .45 * sin(TAU * p + 1)); }, .9); b.bubbles(d, .2, 5.2, 260, 120, 1500, .42); rim(d, b, 0, D, 5.2, .28); rim(d, b, .4, D * 1.5, 4.6, .16); }],
  geyser: [2, 2.4, 24000, 1, 0, (d, b) => { b.thump(d, 0, 140, 44, .5, 1, 2.8); b.air(d, 0, 2, t => 700 + 3600 * smooth(0, .22, t) * exp(-t * 1.4), t => min(1, t * 60) * exp(-t * 2.6), .4); b.bubbles(d, .3, 2, 90, 400, 3600, .26); rim(d, b, .02, D * 4, 1.4, .18); }],
  phantom: [1, 4.6, 24000, 1, 0, (d, b) => { b.creak(d, .1, 2.2, k => 12 + 14 * sin(PI * k), k => .4 * sin(PI * k), [[150, .2, 1], [356, .1, .7]]); [.5, 1, 1.5, 2].forEach((k, i) => rim(d, b, i * .14, D * k, 3.8, .3 / (1 + i * .4))); b.bubbles(d, 0, 1.8, 60, 120, 900, .4); }],
  salute: [3, 1.4, 24000, 1, 0, (d, b, i) => { b.thump(d, 0, 120, 48, .3, .8, 2.4); b.air(d, 0, .8, t => 240 + 1500 * exp(-t * 14), t => .8 * exp(-t * 9), .5, 'lp'); b.ring(d, .01, b.glass(D * 2 * [1, 1.5, 1.189][i], 1), .22, .004); }],
  guard: [2, 1.2, 32000, 1, 0, (d, b) => { b.ring(d, 0, b.glass(D * 3, .9), .5); b.thump(d, 0, 140, 70, .16, .5); b.bubbles(d, 0, .6, 20, 500, 2600, .3); }],
  gust: [3, 1.5, 24000, 1, 0, (d, b) => { b.air(d, 0, 1.4, t => 280 + 1700 * sin(PI * min(1, t / .6)), t => 1.1 * smooth(0, .10, t) * exp(-max(0, t - .22) * 4.4), .8); b.air(d, .05, .5, t => 420 + 2400 * exp(-t * 20), t => .9 * exp(-t * 13), .5); b.splash(d, .15, .8, .3, 400, 3200); }],
  burst: [2, 1.7, 24000, 1, 0, (d, b) => { let ph = 0; const F = b.filter(); for (let i = 0; i < d.length; i++) { const t = i / b.R, f = 46 + 62 * smooth(0, .25, t) - 30 * smooth(.5, 1.5, t); ph += f / b.R; ph -= ph | 0; d[i] += F.step(tanh(4 * (exp(-ph * 7) - .14)) + b.noise() * .25 * exp(-ph * 5), 300 + 1300 * smooth(0, .2, t) * exp(-t * 1.2), .9).lp * .8 * min(1, t * 40) * (1 - smooth(.55, 1.6, t)); } b.splash(d, .06, 1, .55, 420, 3600); }],
  // one glass for each slot, struck when its skill is ready again
  ready: [2, 1.6, 32000, 1, 0, (d, b, i) => { b.ring(d, 0, b.glass(D * 4 * (i ? 1.5 : 1), 1.3), .5, .003); b.bubble(d, 0, 900 + i * 300, .3, 1); }],
  /* ---------- islands and finds ---------- */
  // a mallet: four strokes and a fifth
  mend: [2, 1.9, 24000, 1, 0, (d, b) => { for (let i = 0; i < 5; i++) { const t = i * .23 + (i === 4 ? .08 : 0); b.ring(d, t, b.wood(i === 4 ? 176 : 292 + b.mid(-8, 8), i === 4 ? .3 : .12, .7), i === 4 ? 1 : .62); b.snap(d, t, .35, 1500, .005); b.ring(d, t, b.iron(1900 + b.mid(0, 200), .12), .05); } }],
  shards: [2, 2.6, 32000, 1, 0, (d, b) => { const s = [1, 1.189, 1.5, 1.782, 2, 2.378, 3]; for (let i = 0; i < 12; i++) b.ring(d, i * .075 + b.mid(0, .04), b.glass(D * 4 * s[b.r() * 7 | 0] * b.mid(.998, 1.002), b.mid(.5, 1.4)), b.mid(.14, .34) * (1 - i * .04), .001); }],
  crate: [3, 1, 32000, 1, 0, (d, b) => { b.ring(d, 0, b.wood(240, .1), .6); b.snap(d, 0, .4, 1600, .006); for (let i = 0; i < 3; i++) b.ring(d, .06 + i * .07, b.glass(D * 4 * [1, 1.5, 2][i], .6), .24); }],
  barrel: [2, .9, 24000, 1, 0, (d, b) => { b.ring(d, 0, b.wood(128, .24), .9); b.ring(d, .17, b.wood(172, .2), .8); b.bubbles(d, .1, .6, 12, 200, 700, .4); }],
  charm: [1, 1.9, 32000, 1, 0, (d, b) => { [2, 1.5, 3].forEach((k, i) => b.ring(d, i * .11, b.glass(D * 4 * k, 1.3), .3, .002)); }],
  lamp: [1, 5, 24000, 1, 0, (d, b) => { b.air(d, 0, .8, t => 700 + 1500 * smooth(0, .2, t), t => .5 * smooth(0, .08, t) * exp(-t * 5), .6); for (const [k, v] of [[.5, 1], [.75, .7], [1, .4]]) b.voice(d, .15, 4.6, () => D * k, t => .7 * v * smooth(0, .35, t) * (1 - smooth(1.9, 4.2, t)), hold([240, 520, 1100]), .08); rim(d, b, .2, D * 4, 3.4, .16); }],
  curse: [1, 4.4, 24000, 1, 0, (d, b) => { b.air(d, 0, 2.2, t => 300 + 1500 * (t / 2.2) ** 2, t => .8 * (t / 2.1) ** 3 * (t < 2.1), 1.4); for (const k of [1, 1.06, .5]) b.voice(d, 1.9, 4.3, t => D * k * (1 - .06 * t), t => .7 * smooth(0, .2, t) * exp(-t * 1.5), hold(OO), .6); b.thump(d, 2.1, 90, 38, .6, .7); }],
  /* ---------- the log and the brass ---------- */
  page: [4, .9, 40000, 1, 0, (d, b) => { b.paper(d, 0, b.mid(.42, .6), .8); b.paper(d, b.mid(.34, .44), .85, .55, 1200); b.thump(d, .5, 150, 90, .06, .12, 1); }],
  tear: [1, .9, 40000, 1, 0, (d, b) => { b.paper(d, 0, .55, 1.6, 2200); let t = .02; while (t < .5) { b.snap(d, t, b.mid(.15, .6), b.pow(2200, 6500), .0014); t += b.mid(.003, .012); } }],
  pen: [4, .55, 40000, 1, 0, (d, b) => { const F = b.filter(), w = b.wander(38), len = b.mid(.24, .42); for (let i = 0; i < len * b.R; i++) { const k = i / len / b.R; d[i] += F.step(b.noise(), 2700 + 1500 * k, 1.6).bp * sin(PI * k) ** .5 * (.2 + w()); } }],
  tick: [4, .16, 32000, 1, 0, (d, b) => { b.ring(d, 0, [[b.mid(1480, 1700), .05, .5], [b.mid(2900, 3300), .03, .3], [410, .04, .8]], .7); b.snap(d, 0, .3, 2600, .003); }],
  coin: [3, .9, 32000, 1, 0, (d, b) => { b.ring(d, 0, b.glass(D * 6, .5), .4); b.ring(d, .07, b.glass(D * 8, .6), .4); b.ring(d, .02, b.wood(300, .07), .5); }],
  /* ---------- endings and the bell ---------- */
  toll: [1, 6, 24000, 1, 0, (d, b) => { b.ring(d, 0, b.bronze(D * 1.5, 5), .7); b.snap(d, 0, .3, 1500, .01); }],
  under: [1, 6.5, 24000, 1, 0, (d, b) => { b.splash(d, 0, 2, .7, 160, 1500); b.bubbles(d, .4, 6, 210, 55, 560, .9, () => b.r() ** 1.5); b.creak(d, .8, 3.8, k => 16 - 8 * k, k => .5 * (1 - k), [[86, .26, 1], [203, .15, .8], [410, .07, .4]]); }],
  /* ---------- what the music is played on ---------- */
  bow: [1, 6, 22050, 1, 1, (d, b) => { const F = [b.filter(), b.filter(), b.filter(), b.filter()], w = b.wander(4), w2 = b.wander(.7); let ph = 0, p2 = .4; for (let i = 0; i < d.length; i++) { const t = i / b.R, f = D * (1 + .0035 * sin(TAU * 5.1 * t) * (.4 + w2()) + .004 * (w() - .5)); ph = (ph + f / b.R) % 1; p2 = (p2 + f * 1.0026 / b.R) % 1; const s = saw(ph, f / b.R) + .6 * saw(p2, f / b.R) + b.noise() * (.10 + .10 * w()); d[i] = (F[0].step(s, 280, 3).bp + F[1].step(s, 460, 4).bp * .8 + F[2].step(s, 950, 2.5).bp * .5 + F[3].step(s, 2300, 1.5).bp * .22) * (.8 + .3 * w2()); } }],
  reed: [1, 5, 22050, 1, 1, (d, b) => { const F = b.filter(), G = b.filter(), w = b.wander(2); const p = [0, .3, .7]; for (let i = 0; i < d.length; i++) { let s = 0; for (let j = 0; j < 3; j++) { const f = D * [1, 1.004, 2.003][j]; p[j] = (p[j] + f / b.R) % 1; s += (exp(-p[j] * 5) - .2) * [1, .8, .4][j]; } s += b.noise() * .05; d[i] = (F.step(s, 1300 + 500 * w(), .7).lp + G.step(s, 620, 3).bp * .5) * (.85 + .15 * w()); } }],
  horn: [1, 6, 22050, 1, 1, (d, b) => { const F = b.filter(), G = b.filter(), w = b.wander(3), w2 = b.wander(.6), p = [0, .4]; for (let i = 0; i < d.length; i++) { let s = 0; for (let j = 0; j < 2; j++) { p[j] = (p[j] + D * .5 * (1 + j * .005 + .003 * w()) / b.R) % 1; s += tanh(3 * sin(TAU * p[j]) + 1.2 * sin(2 * TAU * p[j])); } d[i] = F.step(s + b.noise() * .12, 420 + 500 * w2(), 1.1).lp + G.step(s, 260, 4).bp * .6; } }],
  rim: [1, 4.6, 24000, 1, 0, (d, b) => rim(d, b, 0, D * 4, 4.4, .8)],
  string: [3, 3.4, 24000, 1, 0, (d, b, i) => { b.pluck(d, 0, D * 2, 3.2, .8, .42); b.pluck(d, .012, D * 2 * 1.003, 2.6, .5, .3); b.ring(d, 0, b.wood(190, .12), .16); }],
  skin: [4, 1.5, 24000, 1, 0, (d, b, i) => { const deep = i > 1; b.thump(d, 0, deep ? 104 : 128, deep ? 52 : 66, deep ? .75 : .5, .9, 2.4); b.ring(d, 0, b.wood(deep ? 148 : 190, .2), .25); b.snap(d, 0, .22, 900, .012); }],
  pump: [4, .8, 24000, 1, 0, (d, b, i) => { b.ring(d, 0, b.wood(i % 2 ? 252 : 318, .12), .7); b.snap(d, 0, .25, 1300, .008); b.air(d, .05, .7, t => 520 + 500 * t, t => .16 * smooth(0, .2, t) * exp(-t * 4), 1.6); b.creak(d, .1, .5, () => 46, k => .16 * sin(PI * k), [[640, .02, 1]]); }],
  chain: [4, 2.4, 24000, 1, 0, (d, b) => { b.ring(d, 0, b.iron(D * 1.5 * b.mid(.99, 1.01), 2), .5); b.thump(d, 0, 110, 55, .25, .6); for (let i = 0; i < 6; i++) b.ring(d, b.mid(.03, .5), b.iron(b.pow(1300, 3400), .12), .08); }],
};
export const LIST = Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v[0]]));

const saw = (p, dt) => { const x = 2 * p - 1; if (p < dt) { const t = p / dt; return x - (t + t - t * t - 1); } if (p > 1 - dt) { const t = (p - 1) / dt; return x - (t * t + t + t + 1); } return x; };
// a wet finger on the rim of a glass: it swells, holds and beats against itself
function rim(d, b, at, f, len, v) { const n0 = at * b.R | 0, n = min(d.length - n0, len * b.R | 0), beat = b.mid(3.4, 5.6), F = b.filter(); let ph = 0; for (let i = 0; i < n; i++) { const t = i / b.R, k = t / len, e = smooth(0, .22, k) * (1 - smooth(.35, 1, k)); ph += TAU * f / b.R; d[n0 + i] += (sin(ph) + .16 * sin(ph * 2.006 + 1) + .05 * sin(ph * 3.01) + F.step(b.noise(), min(f * 2, b.R * .4), 6).bp * .10) * (.82 + .18 * sin(TAU * beat * t)) * e * v; } }
function motor(d, b, cycles, load) {
  const per = d.length / cycles, cyl = [1, .82, .95, .74], F = b.filter(), G = b.filter(), H = b.filter(), late = [0, .02, -.015, .01]; const y = new Float32Array(d.length);
  for (let c = 0; c < cycles; c++) { const at = (c + late[c % 4]) * per, v = cyl[c % 4] * b.mid(.92, 1.06); for (let i = 0; i < per * 1.8; i++) { const t = i / per, k = (at + i + d.length | 0) % d.length; y[k] += v * (exp(-t * (load ? 4.2 : 8)) * min(1, t * 26) * (sin(TAU * t * 1.5) * .7 + .8) + b.noise() * (load ? .5 : .26) * exp(-t * 5) + (load ? .10 : .2) * exp(-((t - .33) ** 2) * 1600) * b.noise() * 3); } }
  for (let p = 0; p < 2; p++) for (let i = 0; i < d.length; i++) { const x = y[i] - .3; d[i] = tanh(1.6 * (F.step(x, load ? 950 : 520, .7).lp * .8 + G.step(x, 98, 2.4).bp * .8 + H.step(x, 310, 3).bp * .5)); }
}
// a long crooked spark, heard piece by piece: near ones crack, far ones roll
function thunder(d, b, at, near, len, top) {
  const F = b.filter(), L = b.filter(), x = new Float32Array(d.length), w = b.wander(2.2), w2 = b.wander(.8); let t = at;
  while (t < at + len) { const k = (t - at) / len, v = b.r() ** 2.2 * (1 - k) ** 1.5 * (.4 + 1.2 * w2.call()), n = b.mid(.004, .022) * (1 + 2 * k) * b.R | 0, i0 = t * b.R | 0; for (let i = 0; i < n * 2 && i0 + i < x.length; i++) x[i0 + i] += v * (1 - i / n) * (i < n * 2) * exp(-i / n); t += b.mid(.002, .03) * (1 + 2.5 * k); }
  let r = 0; for (let i = 0; i < d.length; i++) { const s = i / b.R - at, k = max(0, min(1, s / len)); r = r * .994 + b.noise() * .12; const e = s < 0 ? 0 : min(1, s * (near > .5 ? 60 : 1.4)) * (1 - k) ** 1.7; d[i] += tanh(1.5 * (F.step(x[i], 90 + top * exp(-s * (near > .5 ? 2.4 : .6)), .6).lp * 1.5 + L.step(r, 60 + (60 + top * .16) * exp(-s * .5), .7).lp * (.5 + w()) * e * 1.5)); }
}

const code = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export function make(name, take = 0) {
  const [, sec, R, chans, loop, f] = S[name], ch = []; let n = sec ? sec * R | 0 : R * 32 / 26 | 0; const fold = loop === 1 ? R * min(1.5, sec * .2) | 0 : 0;
  for (let c = 0; c < chans; c++) {
    const d = new Float32Array(n + fold); f(d, bench(R, dice(code(name) + take * 977 + c * 31337)), take);
    if (fold) for (let i = 0; i < fold; i++) { const k = i / fold; d[i] = d[i] * sin(k * PI / 2) + d[n + i] * cos(k * PI / 2); }          // the end runs into the beginning
    ch.push(fold ? d.slice(0, n) : d);
  }
  // all takes leave here equally loud to a small speaker: the loudest twentieth of a second, bass counted less, at -18 dB. The mix decides the rest
  const win = R / 20 | 0, k = exp(-TAU * 160 / R); let top = 1e-9, peak = 0;
  for (const d of ch) { let lp = 0, dc = 0; for (let i = 0; i < d.length; i++) { dc += (d[i] - dc) * (30 / R); d[i] -= loop ? 0 : dc; } let sum = 0, all = 0; for (let i = 0, j = 0; i < d.length; i++) { lp = lp * k + d[i] * (1 - k); const h = d[i] - lp * .85; sum += h * h; all += h * h; if (++j === win) { top = max(top, loop ? 0 : sum / win); sum = j = 0; } } if (loop) top = max(top, all / d.length); }
  const g = .126 / sqrt(top); for (const d of ch) { for (let i = 0; i < d.length; i++) { const x = d[i] * g; d[i] = abs(x) > .7 ? Math.sign(x) * (.7 + .28 * tanh((abs(x) - .7) / .28)) : x; peak = max(peak, abs(d[i])); } if (!loop) for (let i = 0, m = min(d.length, R * .03 | 0); i < m; i++) d[d.length - 1 - i] *= i / m; }
  return { R, ch, loop: !!loop, peak };
}
// the space they all stand in: open water under low cloud. A few late answers from wrecks near by, then a dark tail
export function space(R, sec = 2.4) {
  return [0, 1].map(c => { const r = dice(4242 + c), b = bench(R, r), d = new Float32Array(sec * R | 0), F = b.filter(); for (let i = 0; i < d.length; i++) { const t = i / R; d[i] = F.step(b.noise(), 420 + 4200 * exp(-t * 3.4), .5).lp * exp(-t * 3) * min(1, t * 14) * .5; } for (const [t, v] of [[.043, .5], [.087, -.4], [.151, .36], [.262, -.26], [.41, .18]]) { const i0 = (t + c * .011 + b.mid(0, .006)) * R | 0; for (let i = 0; i < 90; i++) d[i0 + i] += v * exp(-i / 26) * b.mid(.3, 1); } let e = 0; for (const x of d) e += x * x; e = sqrt(e); return d.map(x => x / e); });
}

// in a worker: everything asked for, one after the other
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => { for (const [n, i] of e.data) { const o = make(n, i); self.postMessage({ n, i, R: o.R, ch: o.ch, loop: o.loop }, o.ch.map(c => c.buffer)); } };
