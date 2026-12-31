// The bodies the later routes add, built once as plain geometry in the way of shapes.js and models.js. +x is ahead, +y up, +z starboard; y = 0 is the waterline. All are in metres: draw them at size 1.
import { facets } from './shapes.js';

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t)), clamp = v => Math.min(1, Math.max(0, v));
const rnd = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); };
const tone = (c, i, d = .3) => { const k = 1 - d + 2 * d * rnd(i); return [c[0] * k, c[1] * k, c[2] * k, c[3] || 0, c[4] || 0]; };
const BLACK = [.035, .027, .032], ROT = [.085, .058, .050], ASH = [.25, .20, .165], BONE = [.62, .54, .40], IRON = [.070, .077, .098], WORN = [.22, .23, .26], RUST = [.105, .046, .030], HOT = [1, .15, .018, 1.15], COAL = [.55, .04, .010, .9];

// a tube along [x, y, z, half width, half height] with n sides; colour by step and side
function tube(f, P, n, color) {
  const rings = P.map((p, i) => {
    const d = unit(add(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)], -1)), s = Math.abs(d[1]) > .98 ? [0, 0, 1] : unit(cross(d, [0, 1, 0])), u = cross(s, d), h = p[4] ?? p[3];
    return Array.from({ length: n }, (_, k) => { const t = (k + .5) / n * TAU; return add(add(p, u, Math.cos(t) * h), s, Math.sin(t) * p[3]); });
  });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const c = typeof color === 'function' ? color(i, k) : color, a = rings[i][k], b = rings[i][(k + 1) % n]; f.push(P[i + 1][3] < .02 ? [c, a, b, P[i + 1].slice(0, 3)] : [c, a, b, rings[i + 1][(k + 1) % n], rings[i + 1][k]]); }
}

// The rammer: the front half of a ship that broke in two and went on without the rest. An iron beak and a whaleback of plates, and behind them ribs, fire and nothing.
// The beak is there twice: drawn with seen 1 it is cold, with 2 it glows, see pick in fleet.js
export function rammer(T) {
  const f = [], both = g => { g(-1); g(1); };
  // the whaleback: x, half beam, the height of its edge, the height of its ridge
  const st = [[-1.2, 2.75, 2.0, 3.75], [.7, 2.65, 1.95, 3.7], [2.5, 2.2, 1.8, 3.3], [4.1, 1.5, 1.5, 2.6], [5.5, .85, 1.1, 1.75]], foot = q => [q[0] - .5, -.9, q[1] * .55], edge = q => [q[0], q[2], q[1]], top = q => [q[0], q[3], 0], side = (p, s) => [p[0], p[1], p[2] * s];
  both(s => {
    for (let i = 0; i < 4; i++) {
      const a = st[i], b = st[i + 1], E = side(edge(a), s), G = side(edge(b), s), m = lerp(E, top(a), .52), n = lerp(G, top(b), .52); m[1] += .22; n[1] += .2;      // plates, each a little proud of the next
      f.push([tone(IRON, i * 3 + s), E, G, n, m], [tone(i === 1 ? RUST : IRON, i * 5 + s + 9), m, n, top(b), top(a)], [tone(IRON, i * 7 + s), side(foot(a), s), side(foot(b), s), G, E]);
      const lap = .14; f.push([tone(WORN, i + s, .2), add(E, [0, .04, .05 * s]), add(m, [0, .07, 0]), add(m, [lap, .05, 0]), add(E, [lap, .02, .05 * s])], [tone(WORN, i + s + 4, .2), add(m, [0, .07, 0]), add(top(a), [0, .07, 0]), add(top(a), [lap, .05, 0]), add(m, [lap, .05, 0])]);
      for (let r = 0; r < 2; r++) { const p = lerp(lerp(E, G, .2 + r * .5), lerp(m, n, .2 + r * .5), .25); f.push([WORN, add(p, [-.09, .1, 0]), add(p, [.09, .1, 0]), add(p, [.09, .13, -.16 * s]), add(p, [-.09, .13, -.16 * s])]); }
    }
    // five strokes scratched into the plate on each cheek, the fifth across: the ships it has opened
    const on = (u, v) => { const a = st[1], b = st[2], p = lerp(lerp(side(edge(a), s), side(edge(b), s), u), lerp(top(a), top(b), u), v * .52); p[1] += .30 * v + .10; p[2] += .08 * s; return p; }, scratch = (u, v, U, V, w) => f.push([[.72, .64, .47, .25], on(u - w, v), on(u + w, v), on(U + w, V), on(U - w, V)]);
    for (let i = 0; i < 4; i++) scratch(.05 + i * .24, .12 + .08 * rnd(i), .10 + i * .24, .95 - .1 * rnd(i + 4), .045); f.push([[.72, .64, .47, .25], on(-.12, .32), on(-.10, .46), on(1.0, .80), on(.98, .66)]);
  });
  // the beak: a three-edged spike of iron at the waterline, cold (1) or glowing (2), with barbs that point back
  const B = [[4.6, 2.35, 0], [4.5, .75, 1.45], [4.5, -.7, 0], [4.5, .75, -1.45]], tip = [8.9, .5, 0], RAW = [.27, .285, .32], EDGE = [.80, .84, .90, .12];
  for (const [pick, a, b, e] of [[1, RAW, WORN, EDGE], [2, [.50, .045, .012, .55], [1, .15, .020, 1.1], HOT]]) {
    const c = (k, i) => [...tone(k, i, .2).slice(0, 4), pick];
    f.push([c(a, 1), B[0], B[1], tip], [c(a, 2), B[0], B[3], tip], [c(a, 3), B[1], B[2], tip], [c(a, 4), B[3], B[2], tip]);
    f.push([c(e, 5), add(B[0], [0, .1, -.20]), add(B[0], [0, .1, .20]), add(tip, [.1, .06, .05]), add(tip, [.1, .06, -.05])]);
    both(s => { f.push([c(b, 6 + s), [4.7, .86, 1.36 * s], [5.7, .84, .98 * s], [4.0, 1.15, 2.5 * s]], [c(b, 8 + s), [5.7, .84, .98 * s], [6.5, .74, .62 * s], [5.2, 1.0, 1.75 * s]]); });
  }
  // thorns down the ridge
  for (let i = 0; i < 4; i++) { const x = .0 + i * 1.25, y = 3.65 - i * .26 - (i > 2 ? .2 : 0), h = 1.25 - i * .16; both(s => f.push([tone(i % 2 ? WORN : IRON, i + s * 3), [x - .38, y, 0], [x + .42, y - .1, .16 * s], [x - .55, y + h, 0]])); }
  // what is left of the wooden ship: planks, a deck, and the broken end with its ribs bare and the fire inside
  const X = i => -1.2 - i * .95, beam = i => 2.75 - i * .13, rail = i => 2.55 + .12 * i, at = (i, v, s) => [X(i), mix(-.9, rail(i), v), beam(i) * (.6 + .4 * Math.sqrt(v)) * s];
  both(s => {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { if (i === 2 && rnd(j * 3 + s) > .55) continue; const cut = i === 2 ? .45 + .5 * rnd(j * 7 + s) : 1, q = at(i, j / 4, s), r = at(i, (j + 1) / 4, s); f.push([tone(j % 2 ? ROT : BLACK, i * 9 + j + s, .4), q, lerp(q, at(i + 1, j / 4, s), cut), lerp(r, at(i + 1, (j + 1) / 4, s), cut * .8), r]); }
    f.push([tone(ASH, s + 3), add(at(0, 1, s), [0, .08, .14 * s]), add(at(2, 1, s), [0, .08, .14 * s]), add(at(2, 1, s), [0, .08, -.24 * s]), add(at(0, 1, s), [0, .08, -.24 * s])]);
    for (let i = 0; i < 3; i++) { const x = -3.2 - i * .75, w = beam(2 + i * .8), P = [[x, -.8, w * .6 * s, .17], [x - .1, .8, w * .98 * s, .16], [x - .2, 2.3 - .3 * i, w * 1.02 * s, .13], [x - .3, 3.5 - .55 * i - .5 * rnd(i + s), w * .84 * s, 0]]; tube(f, P, 3, (j, k) => tone(j > 1 ? BONE : ASH, i * 5 + j + k + s)); }
  });
  f.push([[.062, .045, .040, .05], [-1.2, 1.7, -2.4], [-1.2, 1.7, 2.4], [-3.0, 1.6, 2.2], [-3.0, 1.6, -2.2]], [HOT, [-3.0, .1, -1.9], [-3.0, .1, 1.9], [-3.1, 1.5, 1.5], [-3.1, 1.6, -1.7]], [COAL, [-3.0, .15, -2.0], [-3.0, .15, 2.0], [-4.6, .0, 1.5], [-4.8, .0, -1.4]], [HOT, [-1.22, 1.8, -1.3], [-1.22, 1.8, 1.1], [-1.22, 3.0, .7], [-1.22, 2.8, -.9]]);
  for (const [z, l] of [[-1.3, 1.5], [-.3, 2.1], [.8, 1.2], [1.6, 1.9]]) f.push([tone(ROT, z * 3), [-2.9, 1.66, z - .2], [-2.9, 1.66, z + .2], [-3 - l, 1.3 - l * .15, z + .12], [-2.9 - l * .8, 1.3 - l * .15, z - .14]]);
  tube(f, [[-5.1, .25, -.2, .2], [-3, .1, 0, .24]], 4, (i, k) => tone(ROT, k));                 // the keel, sticking out behind
  // one mast, raked back by the speed, and a narrow sail split down its middle: black cloth and dried blood
  tube(f, [[-1.5, 1.6, 0, .27], [-2.2, 5.6, 0, .22], [-2.8, 9.3, 0, .1]], 5, (i, k) => tone(ROT, i * 3 + k)); tube(f, [[-2.45, 8.5, -2.7, .07], [-2.45, 8.25, 0, .15], [-2.45, 7.75, 2.5, .07]], 4, (i, k) => tone(BLACK, i + k));
  const S = (u, v) => [-2.25 + 1.0 * Math.sin(v * 2.5) + .5 * (1 - v), mix(8.25 - u * .35, 4.1, v), u * mix(2.35, 1.9, v)], cols = 8, rows = 4;
  for (let c = 0; c < cols; c++) { const end = [.8, 1.05, .62, .28, .5, 1.0, .78, 1.1][c]; for (let r = 0; r < rows; r++) { const u = -1 + c / cols * 2, U = u + 2 / cols, v = r / rows * end, V = (r + 1) / rows * end, k = .8 + .4 * rnd(c * 5 + r), red = c === 1 || c === 2 || c === 5 || c === 6, col = red ? [.33 * k, .014 * k, .014 * k, .15] : [.060 * k, .020 * k, .026 * k, .05]; f.push(r < rows - 1 ? [col, S(u, v), S(U, v), S(U, V), S(u, V)] : [col, S(u, v), S(U, v), S(mix(u, U, .3 + .4 * rnd(c)), V + .08)]); if (r === rows - 1) f.push([HOT, S(mix(u, U, .25), mix(v, V, .75)), S(mix(u, U, .72), mix(v, V, .75)), S(mix(u, U, .3 + .4 * rnd(c)), V + .10)]); } }
  return facets(T, f);
}

// One of the pack: a blunt-headed fish with a jaw of bone, that has followed sinking ships for so long that its fin has become one of their sails: a rag of red between ribs
export function hound(T) {
  const f = [], skin = (i, k) => { const v = .8 + .4 * rnd(i * 5 + k); return k === 2 || k === 3 ? [.30 * v, .25 * v, .23 * v] : [.050 * v, .042 * v, .060 * v]; };
  tube(f, [[1.45, .12, 0, .30, .26], [1.0, .16, 0, .46, .46], [.35, .14, 0, .50, .56], [-.4, .10, 0, .36, .44], [-1.05, .10, 0, .17, .24], [-1.45, .14, 0, .07, .12]], 6, skin);
  // a mouth that stands open: ember throat, teeth above and below
  f.push([HOT, [1.46, .30, -.27], [1.46, .30, .27], [1.46, -.06, .22], [1.46, -.06, -.22]]);
  for (const s of [-1, 1]) { f.push([BONE, [1.05, -.28, .40 * s], [1.95, -.12, 0], [1.90, -.24, 0], [.95, -.42, .30 * s]], [BONE, [1.42, .38, .28 * s], [1.86, .30, .07 * s], [1.82, .02, .12 * s]], [BONE, [1.50, .34, .28 * s], [1.62, .33, .20 * s], [1.60, -.02, .24 * s]], [[1, .28, .04, 3], [1.22, .52, .30 * s], [1.46, .40, .27 * s], [1.20, .36, .42 * s]]); f.push([tone(ROT, s + 5), [.55, -.05, .45 * s], [.15, -.10, .42 * s], [-.25, -.45, 1.15 * s]]); }
  // the fin, and a tail like a torn pennant
  const ribs = [[.75, .60, .95, 1.10], [.35, .66, .35, 1.95], [-.10, .58, -.35, 1.75], [-.50, .48, -.90, 1.25], [-.80, .36, -1.25, .80]];
  for (let i = 0; i < 5; i++) { const [x, y, X, Y] = ribs[i]; for (const s of [-1, 1]) f.push([BONE, [x + .07, y - .1, .05 * s], [x - .07, y - .1, .05 * s], [X, Y, 0]]); if (i > 3) continue; const [a, b, A, B] = ribs[i + 1]; f.push([[.62, .022, .016, .45], [x, y, 0], [mix(x, X, .85), mix(y, Y, .85), 0], [mix(mix(x, X, .5), mix(a, A, .5), .5), mix(mix(y, Y, .5), mix(b, B, .5), .55), .03], [a, b, 0]], [[.40, .016, .014, .3], [mix(mix(x, X, .5), mix(a, A, .5), .5), mix(mix(y, Y, .5), mix(b, B, .5), .55), .03], [mix(a, A, .82), mix(b, B, .82), 0], [a, b, 0]]); }
  f.push([[.50, .020, .016, .35], [-1.3, .22, 0], [-1.98, .98, 0], [-1.70, .25, 0]], [[.30, .016, .014, .2], [-1.3, .06, 0], [-1.70, .22, 0], [-1.90, -.40, 0]]);
  return facets(T, f);
}

// The serpent of the old reports, which was an oarfish: a flat silver band with dark bars, a mane the red of embers all along its back and a crown of long rays. Three arches of it stand out of the water, then the neck and the head
export function serpent(T) {
  const f = [], crest = [], N = 46, P = [];
  const wind = t => 2.9 * Math.sin(t * 9.4 + .5) * (1 - t) ** .35;                      // it mostly comes head on: it winds from side to side so that every arch still shows
  const at = t => { if (t < .70) { const u = t / .70 * 3, k = Math.floor(u), a = u - k, w = mix(4.0, 4.5, k / 2); return [-9.2 + (k ? k === 1 ? 4.0 : 8.25 : 0) + a * w, [2.5, 3.3, 4.0][k] * 1.22 * Math.sin(a * Math.PI) - 1.15, wind(t)]; }
    const u = (t - .70) / .30; return [3.5 + .7 * u - 1.1 * Math.sin(u * 3.1) + 3.6 * u ** 2.6, -1.15 + 9.8 * Math.sin(u * 1.95) ** 1.1 - .2 * u, wind(t)]; };
  for (let i = 0; i <= N; i++) { const t = i / N, w = mix(.30, .78, Math.min(1, t * 2.2)); P.push([...at(t), w, w * 1.45]); }
  const silver = [.205, .225, .265, .05], dark = [.040, .042, .062], pale = [.36, .34, .32, .04];
  for (let i = 0; i < N; i++) { if (P[i][1] < -1 && P[i + 1][1] < -1) continue; tube(f, [P[i], P[i + 1]].map(p => p), 6, (_, k) => tone(k === 2 || k === 3 ? pale : rnd(i * 3) > .74 && k !== 0 && k !== 5 || (k === 0 || k === 5) ? dark : silver, i * 7 + k, .2)); }
  // the mane: a rag on spines, longest on top of each arch and on the neck
  const up = i => { const d = unit(add(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)], -1)), s = unit(cross(d, [0, 1, 0])); return cross(s, d); };
  for (let i = 1; i < N - 1; i++) { if (P[i][1] < -.6) continue; const u = up(i), U = up(i + 1), a = add(P[i], u, P[i][4] * .8), b = add(P[i + 1], U, P[i + 1][4] * .8), l = .55 + .7 * clamp(P[i][1] / 4) + .3 * rnd(i), d = unit(add(P[i + 1], P[i], -1)); crest.push([tone([.95, .055, .018, .75], i, .25), a, b, add(add(b, U, l * .45), d, -.1), add(add(a, u, l), d, -.45)]); }
  // the head: blunt, a high brow, the mouth open downwards with fire in the throat
  const h = P[N], H = (x, y, z) => [h[0] + x * 1.12, h[1] + y * 1.25, h[2] + z * 1.3], q = [[-.5, .15, .85, 1.12], [.5, .20, .88, 1.05], [1.35, .10, .66, .78], [2.0, -.05, .34, .42]].map(([x, y, w, k]) => [...H(x, y, 0), w * 1.3, k * 1.25]); tube(f, q, 6, (i, k) => tone(k === 2 || k === 3 ? pale : i === 1 ? dark : silver, i * 3 + k + 50, .15));
  f.push([HOT, H(.35, -.55, -.55), H(.35, -.55, .55), H(1.95, -.30, .28), H(1.95, -.30, -.28)], [HOT, H(.35, -.55, -.5), H(.35, -.55, .5), H(.75, -1.5, .35), H(.75, -1.5, -.35)]);
  for (const s of [-1, 1]) {
    f.push([tone(silver, s + 4), H(.1, -.5, .72 * s), H(1.55, -1.55, .18 * s), H(1.40, -1.95, .12 * s), H(-.1, -1.2, .55 * s)], [BONE, H(1.95, -.2, .30 * s), H(1.65, -.3, .42 * s), H(1.88, -1.05, .30 * s)], [BONE, H(1.35, -.35, .5 * s), H(1.05, -.4, .55 * s), H(1.25, -1.0, .45 * s)]);
    f.push([[1, .34, .05, 3], H(.75, .62, .72 * s), H(1.28, .50, .62 * s), H(1.10, .10, .78 * s), H(.70, .18, .88 * s)], [BLACK, H(.98, .56, .76 * s), H(1.10, .53, .74 * s), H(1.02, .14, .86 * s), H(.92, .16, .88 * s)]);
  }
  f.push([tone(pale, 77), H(1.55, -1.55, -.18), H(1.55, -1.55, .18), H(-.1, -1.2, .55), H(-.1, -1.2, -.55)]);
  for (let i = 0; i < 6; i++) { const x = .75 - i * .32, l = 3.1 - i * .28, e = H(x - l * (.45 + i * .14), 1.05 + l * (.82 - i * .10), .35 * Math.sin(i * 2.2)); for (const s of [-1, 1]) crest.push([tone([1, .075, .020, .95], i, .15), H(x + .2, .95 - i * .03, .12 * s), H(x - .2, .95 - i * .03, -.12 * s), e]); crest.push([[1, .24, .04, 1.4], add(e, [.1, .7, 0]), add(e, [.35, -.2, .2]), add(e, [-.6, 0, -.2])]); }
  return facets(T, [...f, ...crest], true);
}

// What drifts in a current, lying flat: 1 a mast with a rag still on it, 2 planks that hold together, 3 a broken yard and its rope. The number is chosen with seen
export function wrack(T) {
  const f = [], GREY = [.27, .225, .17], WET = [.13, .10, .078], on = (pick, g) => { for (const q of g) f.push([[q[0][0], q[0][1], q[0][2], q[0][3] || 0, pick], ...q.slice(1)]); };
  let g = []; tube(g, [[-3.6, .25, -.5, .16], [-.5, .38, 0, .27], [2.6, .30, .35, .24], [3.5, .5, .6, 0]], 5, (i, k) => tone(k % 2 ? GREY : WET, i * 3 + k)); tube(g, [[.4, .5, -1.9, .1], [.7, .55, 0, .15], [.9, .35, 1.7, .08]], 4, GREY);
  for (let i = 0; i < 4; i++) { const z = -1.7 + i * .8, l = [1.9, 2.6, 1.5, 2.2][i]; g.push([[.21 + .04 * (i % 2), .035, .030], [.4, .42, z], [.6, .42, z + .8], [.6 - l * .5, .22, z + .85], [.4 - l * .5, .22, z]], [[.13, .022, .022], [.4 - l * .5, .22, z], [.6 - l * .5, .22, z + .85], [.3 - l, .12, z + .5]]); } on(1, g);
  g = []; for (let i = 0; i < 4; i++) { const z = -1.1 + i * .72, a = -1.9 + .9 * rnd(i), b = 1.7 + .8 * rnd(i + 5); g.push([tone(i % 2 ? GREY : WET, i + 2), [a, .3, z - .3], [b, .34, z - .3], [b - .3, .34, z + .3], [a + .2, .3, z + .3]], [WET, [a + .2, .3, z + .3], [b - .3, .34, z + .3], [b - .3, -.1, z + .3], [a + .2, -.1, z + .3]]); } g.push([tone(WET, 3), [-.7, .42, -1.5], [-.4, .42, -1.5], [-.2, .42, 1.5], [-.5, .42, 1.5]]); on(2, g);
  g = []; tube(g, [[-2.4, .2, .4, .08], [0, .36, 0, .2], [1.9, .3, -.3, .17], [2.5, .55, -.5, 0]], 5, (i, k) => tone(GREY, i + k * 2)); for (let i = 0; i < 6; i++) { const P = t => [-.6 - t * .55, .16, .1 + .9 * Math.sin(t * 1.1)], a = P(i), b = P(i + 1); g.push([tone(GREY, i + 20, .2), a, b, add(b, [.12, .02, .2]), add(a, [.12, .02, .2])]); } on(3, g);
  return facets(T, f);
}

export const BEASTS = { wrack: { make: wrack, size: [7, .7], most: 150 }, rammer: { make: rammer, size: [14, 9.3], most: 700 }, hound: { make: hound, size: [3.9, 2.4], most: 160 }, serpent: { make: serpent, size: [19, 11], most: 900 } };
