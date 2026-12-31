// The big bodies of a voyage and what drifts between them, built once as plain geometry in the way of shapes.js. +x is ahead, +y up, +z starboard; y = 0 is the waterline, or the ground for a landmark. All are in metres: draw them at size 1.
// Landmarks and finds are composed for heading 0, where +z faces the camera of a voyage. Ember is danger, violet-white the shards, lantern gold repair, ghost green the player's magic, bile yellow a curse.
import { facets } from './shapes.js';

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, lerp = (p, q, t) => p.map((v, i) => mix(v, q[i] ?? 0, t)), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rnd = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); };
const tone = (c, i, d = .35) => { const k = 1 - d + 2 * d * rnd(i); return [c[0] * k, c[1] * k, c[2] * k, c[3] || 0]; };

const BLACK = [.035, .027, .032], ROT = [.085, .058, .050], ASH = [.25, .20, .165], IRON = [.12, .115, .13], BONE = [.60, .52, .39];
const FIRE = [1, .13, .018, 1.1], HOT = [1, .20, .022, 1.25], COAL = [.42, .030, .008, .8], GOLD = [1.1, .60, .15, 1.6], WOOD = [.20, .125, .070], PALE = [.34, .25, .165];

// Nothing here casts a shadow or light, so both are painted in: sink darkens towards the foot, and lamps [x, y, z, r, g, b, reach] warm what is near them
function finish(T, f, lamps = [], sink = 0, from = 0) {
  const flat = (a, b, c) => Math.hypot(...cross(add(b, a, -1), add(c, a, -1))) < 1e-4, whole = []; for (const q of f) if (!flat(...q.slice(1, 4)) && !(q.length === 5 && flat(q[1], q[3], q[4]))) whole.push(q); else for (let i = 2; i < q.length - 1; i++) if (!flat(q[1], q[i], q[i + 1])) whole.push([q[0], q[1], q[i], q[i + 1]]);   // no slivers without a normal
  const g = facets(T, whole), P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, G = g.attributes.glow.array;
  for (let i = 0, j = 0; i < P.length; i += 3, j++) {
    if (G[j] > .45) continue; if (sink) { const k = mix(.45, 1, clamp((P[i + 1] - from) / sink)); for (let a = 0; a < 3; a++) C[i + a] *= k; }
    for (const [x, y, z, r, gg, b, reach] of lamps) {
      const d = [x - P[i], y - P[i + 1], z - P[i + 2]], l = Math.hypot(...d); if (l > reach) continue;
      const k = (1 - l / reach) ** 2 * (.35 + .65 * Math.abs(d[0] * N[i] + d[1] * N[i + 1] + d[2] * N[i + 2]) / (l || 1)); C[i] += r * k; C[i + 1] += gg * k; C[i + 2] += b * k; G[j] += k * 1.3;
    }
  }
  return g;
}

// a tube along [x, y, z, radius] with n sides; a last radius of nothing makes a point
function tube(f, P, n, color) {
  let s = null; const rings = P.map((p, i) => {
    const d = unit(add(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)], -1)); s = unit(s ? add(s, d, -(s[0] * d[0] + s[1] * d[1] + s[2] * d[2])) : cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); const u = cross(s, d);
    return Array.from({ length: n }, (_, k) => { const t = (k + .5) / n * TAU; return add(add(p, u, Math.cos(t) * p[3]), s, Math.sin(t) * p[3]); });
  });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const a = rings[i][k], b = rings[i][(k + 1) % n], c = typeof color === 'function' ? color(i, k) : color; f.push(P[i + 1][3] < .02 ? [c, a, b, P[i + 1].slice(0, 3)] : [c, a, b, rings[i + 1][(k + 1) % n], rings[i + 1][k]]); }
}
// a squared timber from a to b
const timber = (f, a, b, w, c, i = 0) => tube(f, [[...a, w], [...b, w * .92]], 4, (_, k) => tone(c, i * 7 + k, .3));
// a rope or a string that hangs: an upright ribbon
const rope = (f, a, b, sag, n, w, c) => { const at = t => { const p = lerp(a, b, t); p[1] -= sag * 4 * t * (1 - t); return p; }; for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n); f.push([c, p, q, [q[0], q[1] - w, q[2]], [p[0], p[1] - w, p[2]]]); } return at; };
// links that lie and stand by turns
const chain = (f, a, b, sag, n, w) => { const at = t => { const p = lerp(a, b, t); p[1] -= sag * 4 * t * (1 - t); return p; }; for (let i = 0; i < n; i++) { const p = at((i - .1) / n), q = at((i + 1.1) / n), m = lerp(p, q, .5), d = unit(add(q, p, -1)), side = unit(cross(d, [0, 1, 0])), o = i % 2 ? side : cross(side, d); f.push([tone(ASH, i, .25), p, add(m, o, w), q, add(m, o, -w)]); } };
const spike = (f, a, b, r, c, n = 3) => tube(f, [[...a, r], [...b, 0]], n, (_, k) => tone(c, k + a[0] * 3, .3));
const ball = (f, [x, y, z], r, h, c, n = 4) => { for (let k = 0; k < n; k++) { const at = j => [x + Math.cos(j / n * TAU) * r, y, z + Math.sin(j / n * TAU) * r]; f.push([c, at(k), at(k + 1), [x, y + h, z]], [tone(c, k, .15), at(k), at(k + 1), [x, y - h, z]]); } };
const lantern = (f, p, r, c = GOLD) => { ball(f, p, r, r * 1.25, c); const y = p[1] + r * 1.0; for (let k = 0; k < 4; k++) { const at = j => [p[0] + Math.cos(j / 4 * TAU) * r * .8, y, p[2] + Math.sin(j / 4 * TAU) * r * .8]; f.push([BLACK, at(k), at(k + 1), [p[0], y + r * .9, p[2]]]); } };
// a curve through three or four points, as a tapering horn
const horn = (f, P, r, steps, n, color) => { const Q = [], m = P.length - 1; for (let i = 0; i <= steps; i++) { let L = P; const t = i / steps; for (let k = 0; k < m; k++) L = L.slice(1).map((q, j) => lerp(L[j], q, t)); Q.push([...L[0], i === steps ? 0 : r * (1 - t * t * .8)]); } tube(f, Q, n, color); };

// A hull through stations [x, half beam, rail, deck, lean]; two stations at one x make a step. lean moves the foot along x. skip(i, j, s) leaves a plank out
const swell = v => v < .45 ? mix(.62, 1, Math.sin(v / .45 * Math.PI / 2)) : mix(1, .84, ((v - .45) / .55) ** 1.4);
function hull(f, st, { rows = 4, foot = -.8, wood = [BLACK, ROT], lip = ASH, deck = [.060, .042, .038], broken = 0, lipW = .16, skip = () => 0, noDeck = () => 0, open = false }) {
  const at = ([x, b, r, , lean = 0], v, s, out = 0) => [x + (1 - v) * lean, mix(foot, r, v), (b * swell(v) + out) * s], top = (q, s, o, y = 0) => { const p = at(q, 1, s, o); p[1] += y; return p; };
  for (let i = 0; i < st.length - 1; i++) {
    const a = st[i], b = st[i + 1];
    if (b[0] - a[0] < .01) { const z = a[1] * .84, [lo, hi] = a[3] < b[3] ? [a, b] : [b, a]; f.push([tone(ROT, i, .2), [a[0], lo[3], -z], [a[0], lo[3], z], [a[0], hi[3] + .1, z], [a[0], hi[3] + .1, -z]]); for (const s of [-1, 1]) f.push([lip, top(lo, s, lipW), top(hi, s, lipW), top(hi, s, -.3), top(lo, s, -.3)]); continue; }
    for (const s of [-1, 1]) {
      for (let j = 0; j < rows; j++) { if (skip(i, j, s)) continue; const c = tone(wood[(i * 2 + j) % wood.length], i * 13 + j * 5 + s, .4), d = .05 * (j % 2); f.push([c, at(a, j / rows, s, d), at(b, j / rows, s, d), at(b, (j + 1) / rows, s, d), at(a, (j + 1) / rows, s, d)]); }
      const c = tone(lip, i * 3 + s, .25); if (rnd(i * 9 + s * 4) >= broken) f.push([c, top(a, s, lipW, .08), top(b, s, lipW, .08), top(b, s, -.28, .08), top(a, s, -.28, .08)], [c, top(a, s, lipW, .08), top(b, s, lipW, .08), top(b, s, lipW, -.26), top(a, s, lipW, -.26)]);
      if (noDeck(i)) continue; const z = q => q[1] * .8 * s; f.push([BLACK, top(a, s, -.12), top(b, s, -.12), [b[0], b[3], z(b)], [a[0], a[3], z(a)]]);
      f.push([tone(deck, i * 5 + s, .3), [a[0], a[3], 0], [b[0], b[3], 0], [b[0], b[3], z(b)], [a[0], a[3], z(a)]]);
    }
  }
  const e = st[0]; if (!open) for (let j = 0; j < rows; j++) f.push([tone(wood[j % wood.length], j, .3), at(e, j / rows, -1), at(e, j / rows, 1), at(e, (j + 1) / rows, 1), at(e, (j + 1) / rows, -1)]);
  // a point on the skin at x and height y
  return (x, y, s, out = .06) => { let i = 0; while (i < st.length - 2 && st[i + 1][0] <= x) i++; const a = st[i], b = st[i + 1], t = clamp((x - a[0]) / (b[0] - a[0] || 1)), q = lerp(a, b, t), v = clamp((y - foot) / (q[2] - foot)); return [x + (1 - v) * (q[4] || 0), y, (q[1] * swell(v) + out) * s]; };
}
// gun port: an iron frame, fire in it, and a lid that hangs up at an angle
function port(f, skin, x, y, s, w, h) {
  const q = (dx, dy, o) => skin(x + dx, y + dy, s, o); f.push([IRON, q(-w * 1.5, -h * 1.45, .07), q(w * 1.5, -h * 1.45, .07), q(w * 1.5, h * 1.45, .07), q(-w * 1.5, h * 1.45, .07)], [HOT, q(-w, -h, .12), q(w, -h, .12), q(w, h, .12), q(-w, h, .12)]);
  f.push([ASH, q(-w * 1.3, h * 1.3, .1), q(w * 1.3, h * 1.3, .1), q(w * 1.3, h * 1.7, .1 + h * 1.7), q(-w * 1.3, h * 1.7, .1 + h * 1.7)]);
}
// a crack with fire behind it, jagged and pointed at both ends
function crack(f, skin, x, y, s, long, wide, seed) {
  const n = 4, P = Array.from({ length: n + 1 }, (_, i) => [x + (i / n - .5) * long, y + (rnd(seed + i) - .5) * long * .45, i && i < n ? wide * (.6 + .8 * rnd(seed + i * 3)) : 0]);
  for (let i = 0; i < n; i++) { const [a, b, w] = P[i], [c, d, u] = P[i + 1]; f.push([i % 2 ? FIRE : HOT, skin(a, b - w, s, .1), skin(c, d - u, s, .1), skin(c, d + u, s, .1), skin(a, b + w, s, .1)]); }
}

// planks stove in: fire deep inside, black round it, and broken ends that point into the hole
function hole(f, skin, x, y, s, w, h, seed) {
  const n = 10, P = (i, k, o) => { const a = i / n * TAU, q = k * (i % 2 ? .6 : 1.15) * (.8 + .4 * rnd(seed + i % n)); return skin(x + Math.cos(a) * w * q, y + Math.sin(a) * h * q, s, o); }, m = skin(x, y, s, .12), low = skin(x, y - h * .15, s, .16);
  for (let i = 0; i < n; i++) { f.push([BLACK, P(i, 1.2, .1), P(i + 1, 1.2, .1), m]); if (i >= n / 2) f.push([i % 3 ? COAL : FIRE, P(i, .85, .15), P(i + 1, .85, .15), low]); if (i % 3 === 1) f.push([tone(ASH, seed + i, .3), P(i - .3, 2, .16), P(i + .35, 2, .16), skin(x + Math.cos(i / n * TAU) * w * .3, y + Math.sin(i / n * TAU) * h * .3, s, .3)]); }
}
// a three-cornered sail from its top A along the stay to B, its loose corner at C
function stay(f, A, B, C, seed, cloth, belly = .6) {
  const R = 5, n = 4, S = (u, v) => { const p = lerp(lerp(A, B, v), lerp(A, C, v), u); p[2] += belly * Math.sin(v * 3) * Math.sin(u * 3) * v; return p; }, e = c => 1 - .22 * rnd(seed + c * 3.1), G = (c, r) => S(c / n, r / R * e(c));
  for (let c = 0; c < n; c++) { for (let r = 0; r < R; r++) { if (r > 1 && rnd(seed * 3 + c * 7 + r * 5) > .88) continue; f.push([cloth(c / n * 2 - 1, r / R, seed + c * 7 + r), G(c, r), G(c + 1, r), G(c + 1, r + 1), G(c, r + 1)]); } const a = G(c, R), b = G(c + 1, R), t = S((c + .5) / n, 1.12 + .2 * rnd(seed + c)); f.push([cloth(c / n * 2 - 1, 1, seed + c), a, b, t], [FIRE, lerp(a, t, .55), lerp(b, t, .55), add(t, [0, -.25, 0])]); }
}

// A square sail in rags on a yard that is not level: the foot hangs in strips whose ends still burn, and holes have burning edges. cloth(u, v, n) gives its colour. Returns the surface, to paint on
function sail(f, { x, z = 0, top, foot, w, W = w * 1.1, belly = 1, tilt = 0, yaw = 0, cols = 9, rows = 5, seed = 1, tear = .3, holes = .1, cloth, yard = .13, wood = BLACK, tips = 0 }) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), S = (u, v, out = 0) => { const a = .22 + belly * Math.sin(Math.min(v, 1.15) * 2.5) * Math.cos(u * 1.15) + out, q = u * mix(w, W, Math.min(v, 1)) / 2 * (1 - .07 * Math.sin(v * 3)); return [x + a * cy - q * sy, mix(top, foot, v) - tilt * u - .12 * (1 - u * u) * w * .1, z + q * cy + a * sy]; };
  const edge = c => 1 - tear * rnd(seed * 17 + c * 5.3) * (c % 2 ? 1 : .45), G = (c, r) => S(-1 + 2 * c / cols, r / rows * edge(c));
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const q = [G(c, r), G(c + 1, r), G(c + 1, r + 1), G(c, r + 1)], k = cloth(-1 + (2 * c + 1) / cols, (r + .5) / rows, seed * 31 + c * 7 + r * 13), h = rnd(seed * 7 + c * 11 + r * 23);
      if (r > 0 && h < holes) { const m = lerp(q[0], q[2], .3 + .4 * rnd(h * 99)); f.push([k, q[0], q[1], lerp(q[1], m, .55)], [k, q[3], q[0], lerp(q[0], m, .6)], [FIRE, q[1], q[2], lerp(q[2], m, .35)], [COAL, q[2], q[3], lerp(q[3], m, .45)]); }
      else if (r > 1 && (c === 0 || c === cols - 1) && h < .4) f.push(c ? [k, q[0], q[1], q[3]] : [k, q[0], q[1], q[2]]); else f.push([k, ...q]);
    }
    const a = G(c, rows), b = G(c + 1, rows), e = Math.max(edge(c), edge(c + 1)), t = S(-1 + 2 * (c + .2 + .6 * rnd(seed + c)) / cols, e + .06 + .22 * rnd(seed * 3 + c * 9)); const k = cloth(-1 + (2 * c + 1) / cols, 1, seed + c); f.push([k, a, b, t]);
    f.push([c % 3 ? FIRE : HOT, lerp(a, t, .55), lerp(b, t, .55), add(t, [0, -.25, 0])]);
  }
  if (yard) { const a = S(-1.1, 0), b = S(1.1, 0), up = [0, tips, 0]; tube(f, tips ? [[...add(add(a, [0, 0, -tips * .5 * cy]), up), 0.03], [...a, yard * .8], [...S(0, 0), yard], [...b, yard * .8], [...add(add(b, [0, 0, tips * .5 * cy]), up), 0]] : [[...a, yard * .7], [...S(0, 0), yard], [...b, yard * .7]], 4, (i, k) => tone(wood, i + k, .3)); }
  return S;
}
const paint = (f, S, c, pts, out = .12) => f.push([c, ...pts.map(([u, v]) => S(u, v, out))]);
// a face burnt through a sail
function face(f, S) { for (const s of [-1, 1]) { paint(f, S, HOT, [[.10 * s, .50], [.24 * s, .38], [.62 * s, .20], [.52 * s, .46], [.30 * s, .56]]); paint(f, S, FIRE, [[.04 * s, .57], [.12 * s, .68], [.02 * s, .68]]); for (let i = 0; i < 3; i++) paint(f, S, i ? FIRE : HOT, [[(.02 + i * .19) * s, .80 - i * .035], [(.19 + i * .19) * s, .77 - i * .035], [(.10 + i * .19) * s, .98 - i * .06]]); } }

const mast = (f, x, y, top, r, lean = 0, c = ROT) => tube(f, [[x, y, 0, r], [x + lean * .5, mix(y, top, .5), 0, r * .85], [x + lean, top, 0, r * .45]], 5, (i, k) => tone(c, i * 3 + k + x, .35));
const splinters = (f, p, r, h, c = PALE) => { for (let k = 0; k < 4; k++) { const a = k * 1.7, q = add(p, [Math.cos(a) * r * .6, -.2, Math.sin(a) * r * .6]); spike(f, q, add(q, [Math.cos(a) * r * .8, h * (.5 + .5 * rnd(k + h)), Math.sin(a) * r * .8]), r * .4, c); } };
const flag = (f, p, l, c) => { const q = i => [p[0] - l * i / 3, p[1] - .15 * i + .25 * Math.sin(i * 2), p[2] + .4 * Math.sin(i * 1.7)]; for (let i = 0; i < 3; i++) { const a = q(i), b = q(i + 1), w = .9 - i * .25, u = i === 2 ? 0 : w - .25; f.push([i === 2 ? FIRE : tone(c, i), a, b, add(b, [0, -u, 0]), add(a, [0, -w, 0])]); } };

// a ghost galleon, 20 m from the broken bowsprit to the stern
export function galleon(T) {
  const f = [], st = [[-8.8, 1.9, 6.7, 5.4, 1.5], [-7.3, 2.6, 6.2, 5.1, .8], [-5.4, 2.95, 5.7, 4.8], [-5.4, 2.95, 4.3, 3.3], [-3.2, 3.1, 3.9, 3.1], [-3.2, 3.1, 2.7, 1.6], [-1.2, 3.2, 2.4, 1.5], [1, 3.15, 2.4, 1.5], [3, 2.9, 2.7, 1.6], [3, 2.9, 4, 3], [4.9, 2.3, 4.3, 3.2, -.2], [6.5, 1.3, 4.8, 3.5, -.7], [7.7, .12, 5.4, 4, -1.6]];
  const skin = hull(f, st, { rows: 5, broken: .22, skip: (i, j, s) => j === 4 && rnd(i * 3 + s) > .86 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) port(f, skin, -4.6 + i * 1.95, 1.25, s, .33, .34);
    for (let i = 0; i < 2; i++) port(f, skin, -7 + i * 1.6, 3.5, s, .3, .32);
    hole(f, skin, s > 0 ? 4.9 : -6.9, s > 0 ? 2 : 2.1, s, 1.25, .95, 3 + s); crack(f, skin, 2.4, 2.1, s, 2.2, .09, 3 + s); crack(f, skin, -3.4, 2.6, s, 2.4, .10, 9 + s); if (s < 0) crack(f, skin, 5.2, 2.4, s, 2, .10, 21);
    for (let i = 0; i < 6; i++) { const x = -8.6 + i * 1.05, b = skin(x, 5.6, s, .1); b[1] = i < 4 ? 5.9 + .12 * (3 - i) : 4.2; spike(f, b, add(b, [-.5, 1.25 + .5 * rnd(i + s), .35 * s]), .15, ASH); }     // thorns round the stern castle
    for (let i = 0; i < 3; i++) { const b = skin(3.4 + i * 1.2, 4, s, .1); spike(f, b, add(b, [.5, 1.3, .5 * s]), .14, ASH); }
    lantern(f, [-9.1, 7.7, 1.5 * s], .42, HOT); timber(f, [-8.8, 6.4, 1.5 * s], [-9.1, 7.3, 1.5 * s], .09, IRON);
    // shrouds, half of them gone
    for (const [x, y, top, n] of [[-.4, 2.5, 11, 3], [4.3, 4, 9.6, 2]]) for (let i = 0; i < n; i++) if (rnd(i + s * 3 + x) > .2) rope(f, [x, top, 0], skin(x - .9 + i * .8, y, s, .1), .1, 1, .10, ASH);
  }
  // stern windows, and hatches with the fire under the deck
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const y = 3.2 + r * 1.5, z = (i - 1.5) * .82, X = -8.95 + (1 - (y + .8) / 7.5) * 1.5; f.push([i === 2 && r ? COAL : HOT, [X, y, z - .28], [X, y, z + .28], [X - .2, y + .95, z + .2], [X - .2, y + .95, z - .2]]); }
  for (const [x, y, w, l] of [[1.4, 1.62, 1.2, .9], [-2, 1.62, 1.1, .7], [-4.3, 3.3, .9, .6]]) { f.push([FIRE, [x - l, y, -w], [x + l, y, -w], [x + l, y, w], [x - l, y, w]]); for (let i = 0; i < 3; i++) { const z = (i - 1) * w * .6; f.push([BLACK, [x - l, y + .06, z - .09], [x + l, y + .06, z - .09], [x + l, y + .06, z + .09], [x - l, y + .06, z + .09]]); } }
  for (const z of [-1.1, 1.1]) f.push([FIRE, [-3.12, 2, z - .4], [-3.12, 2, z + .4], [-3.12, 2.9, z + .3], [-3.12, 2.9, z - .3]]);
  // masts: the mizzen is snapped; the bowsprit is broken and hangs by its ropes
  mast(f, -.4, 1.5, 15.2, .36, -.5); mast(f, 4.3, 3, 12.6, .3, .2); mast(f, -5.2, 4.8, 10.4, .27, -.7); splinters(f, [-5.9, 10.3, 0], .25, 1.3);
  tube(f, [[-.75, 12.2, 0, .35], [-.8, 13, 0, .8]], 6, (i, k) => tone(ROT, k)); flag(f, [-.9, 15.1, 0], 3, [.34, .015, .015, .15]);
  tube(f, [[6.6, 4.4, 0, .28], [8.4, 5.7, 0, .24], [10.1, 6.8, 0, .2]], 5, (i, k) => tone(ROT, k + i)); splinters(f, [10.1, 6.8, 0], .22, 1); tube(f, [[10.2, 6.5, .1, .16], [10.9, 4.4, .4, .14], [11, 3.4, .5, 0]], 4, ROT); rope(f, [4.5, 12, 0], [10, 6.8, 0], .5, 3, .1, ASH);
  // black and blood-red cloth
  const cloth = (u, v, n) => { const c = Math.floor((u + 1) * 3.5), k = (.75 + .5 * rnd(c * 3 + 1)) * (.88 + .24 * rnd(n)), b = clamp(v * 1.1 - .1); return c % 2 ? [mix(.13, .29, b) * k, mix(.010, .018, b) * k, .016 * k, .06 + .5 * b * b] : [mix(.036, .085, b) * k, .018 * k, .024 * k, .05 + .4 * b * b]; };
  const S = sail(f, { x: 4.4, top: 8.9, foot: 4.9, w: 6.6, belly: 1.2, tilt: .25, yaw: .26, seed: 3, holes: .10, cloth }); sail(f, { x: 4.5, top: 11.9, foot: 9.2, w: 4.4, W: 5.8, belly: .8, tilt: -.4, yaw: .12, cols: 7, rows: 3, seed: 5, holes: .1, cloth });
  sail(f, { x: -.6, top: 9.9, foot: 4.3, w: 8.6, belly: 1.5, tilt: -.4, yaw: .32, seed: 8, cols: 10, holes: .12, cloth }); sail(f, { x: -.8, top: 14.1, foot: 10.4, w: 5.6, W: 7.6, belly: 1, tilt: .6, yaw: .2, cols: 8, rows: 4, seed: 11, holes: .12, cloth });
  stay(f, [4.4, 11.6, 0], [9.6, 6.7, 0], [5.6, 6, .9], 31, cloth); stay(f, [-5.5, 10.1, 0], [-5.2, 5.9, 0], [-10.1, 7, 1.2], 44, cloth); stay(f, [-.7, 12.6, 0], [3.8, 6.2, 0], [.2, 6.6, -1], 52, cloth); face(f, S);
  return finish(T, f, [[1.4, 2.4, 0, .8, .10, .012, 4.5], [-2.2, 2.4, 0, .8, .10, .012, 4], [-9.1, 7.7, 1.5, .8, .13, .02, 2.6], [-9.1, 7.7, -1.5, .8, .13, .02, 2.6]], 2.4, -.6);
}

// a long beast's skull looking along +x: rings of [x, half width, top, bottom], k its size
function skull(f, o, k, tilt, bone) {
  const c = Math.cos(tilt), s = Math.sin(tilt), at = ([x, y, z]) => [o[0] + (x * c - y * s) * k, o[1] + (x * s + y * c) * k, o[2] + z * k], put = (c, ...v) => f.push([c, ...v.map(at)]);
  const R = [[-1.7, .7, .9, -.6], [-.7, 1.6, 1.8, -.8], [.6, 1.95, 1.95, -.7], [1.5, 1.6, 1.3, -.6], [2.6, .95, .75, -.55], [4, .8, .35, -.6], [4.9, .4, -.05, -.6]], ring = ([x, w, t, b]) => [[x, b, -w * .7], [x, mix(b, t, .4), -w], [x, mix(b, t, .8), -w * .72], [x, t, 0], [x, mix(b, t, .8), w * .72], [x, mix(b, t, .4), w], [x, b, w * .7]];
  for (let i = 0; i < R.length - 1; i++) { const a = ring(R[i]), b = ring(R[i + 1]); for (let j = 0; j < 6; j++) put(tone(bone, i * 7 + j, .22), a[j], a[j + 1], b[j + 1], b[j]); }
  for (const z of [-1, 1]) {
    put(BLACK, [.45, 1.0, 1.98 * z], [1.15, 1.75, 1.05 * z], [2.45, .85, .72 * z], [2.0, .1, 1.45 * z], [1, .15, 1.95 * z]); put(HOT, [.85, .85, 2.04 * z], [1.3, 1.4, 1.42 * z], [2.25, .72, 1.02 * z], [1.7, .35, 1.7 * z]); put(BLACK, [3.7, .42, .22 * z], [4.6, .12, .16 * z], [4.3, -.02, .62 * z]);
    for (let i = 0; i < 5; i++) { const x = 2 + i * .62, w = (.95 - i * .1) * z; put(tone(BONE, i, .15), [x, -.5, w], [x + .45, -.5, w], [x + .3, -1.35 - (i === 3 ? .7 : 0), w * .95]); }
    // the jaw hangs open
    put(tone(bone, 3, .2), [-.4, -.5, 1.5 * z], [.4, -.6, 1.6 * z], [3.4, -2.6, .75 * z], [3.2, -3.1, .6 * z], [0, -1.7, 1.3 * z]); put(tone(bone, 5, .2), [3.4, -2.6, .75 * z], [4, -2.75, 0], [3.7, -3.2, 0], [3.2, -3.1, .6 * z]);
    for (let i = 0; i < 4; i++) { const x = 1.5 + i * .6, y = -1.3 - i * .42, w = (1.25 - i * .15) * z; put(BONE, [x, y, w], [x + .4, y - .28, w], [x + .35, y + .75, w * .95]); }
    const P = [[-.2, 1.2, 1.3 * z], [-1.6, 3.2, 4.6 * z], [1.6, 3.6, 5.8 * z], [4.0, 5.4, 4.0 * z]].map(at); horn(f, P, .62 * k, 7, 5, (i, j) => i > 5 ? FIRE : i > 4 ? COAL : tone(i % 2 ? ASH : [.13, .10, .09], i * 5 + j, .2));
    horn(f, [[-1, 1.5, .8 * z], [-2.6, 2.8, 1.8 * z], [-2.6, 4.4, 1.6 * z]].map(at), .32 * k, 3, 4, (i, j) => tone(ASH, i + j, .25));
  }
  put(FIRE, [.2, -.6, -1.2], [.2, -.6, 1.2], [3.9, -.58, .6], [3.9, -.58, -.6]); put(COAL, [.2, -.7, -1.2], [.2, -.7, 1.2], [3, -2.6, .7], [3, -2.6, -.7]);
  return at;
}

// the ghost ship, 34 m: the first that tried to leave. A furnace in a rib cage, under sails like shrouds of the dead
export function ghostship(T) {
  const f = [], st = [[-15.2, 3.3, 11.4, 9.6, 2.6], [-12.8, 4.3, 10.6, 9.1, 1.2], [-9.4, 4.9, 9.9, 8.7], [-9.4, 4.9, 7.4, 6], [-6, 5.2, 6.8, 5.8], [-6, 5.2, 3.6, 2.6], [-3.6, 5.3, 3.2, 2.6], [-1.2, 5.3, 3, 2.6], [1.2, 5.3, 3, 2.6], [3.6, 5.1, 3.2, 2.6], [5.6, 4.7, 3.6, 2.8], [5.6, 4.7, 6.2, 5], [8, 3.8, 6.6, 5.2, -.4], [10.4, 2.4, 7.3, 5.6, -1], [12.2, .5, 8.2, 6.2, -2.2]], mid = i => i > 4 && i < 10;
  const skin = hull(f, st, { rows: 6, foot: -1, lipW: .24, broken: .15, skip: (i, j, s) => mid(i) ? j > 1 && rnd(i * 7 + j * 3 + s) > .25 : j === 5 && rnd(i * 3 + s * 5) > .8, noDeck: mid });
  // the furnace: white-hot in the middle, coals at the sides, tongues of fire, black beams across
  for (let i = 0; i < 8; i++) { const x = -6 + i * 1.45, X = x + 1.45, h = j => .9 + .5 * rnd(j * 3); for (const s of [-1, 1]) f.push([tone(HOT, i + s, .2), [x, h(i), 0], [X, h(i + 1), 0], [X, .7, 1.9 * s], [x, .7, 1.9 * s]], [tone(i % 2 ? FIRE : COAL, i * 3 + s, .3), [x, .7, 1.9 * s], [X, .7, 1.9 * s], [X, 1.5, 4.5 * s], [x, 1.5, 4.5 * s]]); }
  for (let i = 0; i < 10; i++) { const x = -5.3 + i * 1.15, z = (rnd(i * 3) - .5) * 5, h = 2.2 + 2.2 * rnd(i * 7), r = .45 + .3 * rnd(i); tube(f, [[x, .7, z, r], [x - .3, .7 + h * .5, z + .2, r * .7], [x - .8, .7 + h, z, 0]], 4, (j, k) => j ? FIRE : HOT); }
  for (const x of [-4.6, -1.8, 1.2, 4]) timber(f, [x, 2.9, -5], [x + .3, 2.9, 5], .24, BLACK, x);
  // ribs that close over it like claws
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = -5.3 + i * 1.75, h = 7.4 + 2.2 * Math.sin((i + .6) / 7 * Math.PI) - (i * 3 + s) % 4 * .5, cut = i === 4 && s > 0; if (cut) { horn(f, [[x, -.8, 3.6 * s], [x, 2, 6.6 * s], [x + .3, 5.2, 6.2 * s]], .44, 3, 4, (j, k) => tone(BONE, j + k, .25)); continue; } horn(f, [[x, -.8, 3.6 * s], [x, 2.6, 8.0 * s], [x - .2, h, 6.8 * s], [x - .6, h + .9, 2.3 * s]], .46, 6, 4, (j, k) => tone(BONE, i * 5 + j * 3 + k + s, .28)); }
  for (const s of [-1, 1]) {
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) port(f, skin, -12.6 + i * 1.9 + r * .4, 2.6 + r * 2.7, s, .42, .46);
    
    hole(f, skin, -7.4, 4.9, s, 1.5, 1.5, 7 + s); hole(f, skin, 8.8, 3.9, s, 1.7, 1.4, 4 + s * 2); crack(f, skin, -11, 7.4, s, 3.4, .14, 5 + s); crack(f, skin, -8, 1.5, s, 3, .13, 12 + s); crack(f, skin, 8, 1.4, s, 2.8, .12, 27 + s);
    for (let i = 0; i < 6; i++) { const x = -15 + i * 1.15, b = skin(x, 9.4, s, .1); b[1] = 11.2 - i * .28; horn(f, [b, add(b, [-.4, 1.8, 1.1 * s]), add(b, [-1.7, 3 + (5 - i) * .35, .5 * s])], .27, 3, 4, (j, k) => j > 1 ? COAL : tone(ASH, i + k, .3)); }
    for (let i = 0; i < 3; i++) { const b = skin(6.2 + i * 1.6, 6, s, .1); b[1] = 6.4 + i * .3; horn(f, [b, add(b, [.2, 1.2, 1.2 * s]), add(b, [1.1, 2.6, 1.0 * s])], .22, 3, 3, (j, k) => tone(ASH, i + k, .3)); }
    timber(f, [-15.2, 11, 2.7 * s], [-16, 13, 2.9 * s], .16, IRON); lantern(f, [-16, 13.7, 2.9 * s], .8, HOT);
    chain(f, [12.6, 5.6, 1.5 * s], [7.4, .2, 6.6 * s], .6, 13, .34); chain(f, [-.3, 17, .5 * s], [-7, 7, 5 * s], 1.6, 18, .34); chain(f, [7, 15, .4 * s], [1.5, 8.5, 6 * s], 1.4, 13, .34); chain(f, [-9.6, 7.4, 5 * s], [-13, .1, 6.4 * s], .8, 11, .34);
  }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - (r === 2 ? 2 : 0); i++) { const n = r === 2 ? 1 : 2, y = 3.4 + r * 2.4, z = (i - n) * 1.15, X = -15.45 + (1 - (y + 1) / 12.4) * 2.6; f.push([(i + r) % 4 === 3 ? COAL : HOT, [X, y, z - .4], [X, y, z + .4], [X - .4, y + 1.3, z + .35], [X - .45, y + 1.75, z], [X - .4, y + 1.3, z - .35]]); }
  for (const z of [-2.4, 0, 2.4]) f.push([FIRE, [-5.9, 3.4, z - .55], [-5.9, 3.4, z + .55], [-5.9, 5, z + .4], [-5.9, 5.5, z], [-5.9, 5, z - .4]]);
  skull(f, [12.4, 8.2, 0], 1.32, -.2, BONE);
  mast(f, -.4, .4, 24, .62, -.8); mast(f, 7, 5, 19.6, .5, .5); mast(f, -9.8, 8.7, 19, .46, -1.6); splinters(f, [-11.4, 18.8, 0], .42, 2.4); flag(f, [-1.2, 23.8, 0], 5.5, [.42, .015, .015, .2]); flag(f, [7.5, 19.5, 0], 3.5, [.42, .015, .015, .2]);
  // shrouds: ash-grey cloth, bloodied and scorched towards the foot
  const cloth = (u, v, n) => { const k = (.70 + .5 * rnd(Math.floor((u + 1) * 6) * 3 + 2)) * (.88 + .24 * rnd(n)), b = clamp(v * 1.5 - .55 + .30 * Math.abs(u) + .25 * (rnd(n * 3) - .5)); return [mix(.165, .19, b) * k, mix(.142, .010, b) * k, mix(.148, .012, b) * k, .06 + .6 * b * b]; };
  const S = sail(f, { x: 7.3, top: 15, foot: 9.4, w: 11, W: 12.6, belly: 1.9, tilt: .4, yaw: .2, cols: 11, seed: 21, holes: .09, yard: .26, tips: 1.6, cloth }); sail(f, { x: 7.5, top: 19.2, foot: 15.6, w: 7, W: 9.8, belly: 1.3, tilt: -.6, yaw: .1, cols: 8, rows: 4, seed: 24, holes: .12, yard: .2, tips: 1.2, cloth });
  sail(f, { x: -.6, top: 16.8, foot: 9.4, w: 14.5, W: 15.5, belly: 2.4, tilt: -.6, yaw: .28, cols: 13, rows: 6, seed: 29, tear: .42, holes: .12, yard: .3, tips: 2, cloth }); sail(f, { x: -.9, top: 22.8, foot: 17.3, w: 9.4, W: 13, belly: 1.6, tilt: .8, yaw: .16, cols: 10, rows: 5, seed: 34, holes: .12, yard: .24, tips: 1.6, cloth });
  sail(f, { x: -10.4, top: 17.3, foot: 11.8, w: 9, W: 10.4, belly: 1.3, tilt: 1.2, yaw: .2, cols: 9, rows: 4, seed: 39, tear: .5, holes: .15, yard: .22, tips: 1.3, cloth });
  stay(f, [7.4, 18.6, 0], [13.6, 11.2, 0], [8.8, 11, 1.6], 61, cloth, 1); stay(f, [-1, 21.5, 0], [6, 11.6, 0], [0, 11.6, -1.4], 67, cloth, 1); stay(f, [-11, 17.2, 0], [-10, 10.6, 0], [-17.2, 12.4, 1.8], 71, cloth, 1); face(f, S);
  return finish(T, f, [[-3.5, 1.6, 0, .9, .12, .014, 7.5], [2.5, 1.6, 0, .9, .12, .014, 7.5], [-16, 13.7, 2.9, .8, .13, .02, 4], [-16, 13.7, -2.9, .8, .13, .02, 4], [15, 6, 0, .5, .06, .01, 3.4]], 3, -.8);
}

const turned = (g, a, [x, y, z]) => { const c = Math.cos(a), s = Math.sin(a); return g.map(([k, ...v]) => [k, ...v.map(p => [x + p[0] * c - p[2] * s, y + p[1], z + p[0] * s + p[2] * c])]); };
const OLD = [.105, .068, .045], WORN = [.20, .155, .11];                                                                             // wood ashore, darker than the lamplight on it

const jag = (f, x, z, r, h, lean, c, seed, n = 5) => { const y = -2.5, a = rnd(seed) * TAU, q = [Math.cos(a) * lean, Math.sin(a) * lean]; tube(f, [[x, y, z, r * 1.25], [x + q[0] * .25, h * .35, z + q[1] * .25, r * .85], [x + q[0] * .6, h * .72, z + q[1] * .6, r * .42], [x + q[0], h, z + q[1], 0]], n, (i, k) => tone(c, seed + i * 5 + k * 3, .45)); };

// shipyard, 16 m wide: a wreck turned over for a hall, open at the end where the light is, and a crane that lifts a new keel
export function shipyard(T) {
  const f = [], g = [], X0 = -7.6, X1 = 5.4, n = 10, U = x => (x - X0) / (X1 - X0), ridge = x => 8.6 * Math.min(1, U(x) * 2.6 + .22) ** .55 - .9 * U(x), half = x => 4.5 * Math.min(1, U(x) * 1.9 + .03) ** .6, P = (x, v, s, o = 0) => { const a = v * Math.PI / 2; return [x, Math.cos(a) ** .75 * (ridge(x) + o) - (v === 1 ? 2.2 : 0), Math.sin(a) ** .9 * (half(x) + o) * s]; }, at = i => mix(X0, X1, i / n);
  // whole planks at the closed end; past the middle they have rotted off and the ribs stand bare as arches
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (let j = 0; j < 6; j++) if (i < 4 + rnd(j * 3 + s) * 3.6 && rnd(i * 7 + j * 5 + s) < .93) g.push([tone(j % 2 ? OLD : WORN, j * 7 + s + i * .13, .12 + .1 * (i % 3)), P(at(i), j / 6, s), P(at(i + 1), j / 6, s), P(at(i + 1), (j + 1) / 6, s), P(at(i), (j + 1) / 6, s)]);
  for (let i = 1; i <= n; i++) for (const s of [-1, 1]) if (i !== 8 || s < 0) tube(g, [0, .2, .4, .6, .8, 1].map(v => [...P(at(i), v, s, .14), .24 - .06 * v]), 4, (j, k) => tone(WORN, i * 5 + j + k, .3)); else tube(g, [.55, .75, 1].map(v => [...P(at(i), v, s, .14), .2]), 4, (j, k) => tone(WORN, j + k, .3));
  tube(g, [[X0 - .5, -1, 0, .3], [X0 - .5, 2.4, 0, .32], ...[0, 2, 5, 8, 10].map(i => [at(i), ridge(at(i)) + .3, 0, .36]), [X1 + 1.8, ridge(X1) + 1.5, 0, .26], [X1 + 2.7, ridge(X1) + 3, 0, 0]], 5, (i, k) => tone(OLD, i + k, .3)); g.push([OLD, [X0 + .6, ridge(X0 + .6), 0], [X0 + 3.4, ridge(X0 + 3.4), 0], [X0 + 2.4, ridge(X0 + 3) + 1.9, 0], [X0 + 1, ridge(X0 + 1) + 1.6, 0]]);
  for (let i = 0; i < 9; i++) { const z = -3.6 + i * .8, a = -3 - rnd(i), b = X1 + 1.2 * rnd(i * 3) - .4; for (let k = 0; k < 4; k++) g.push([tone(OLD, i * 5 + k, .3), [mix(a, b, k / 4), .35, z], [mix(a, b, (k + 1) / 4), .35, z], [mix(a, b, (k + 1) / 4), .35, z + .7], [mix(a, b, k / 4), .35, z + .7]]); }      // a floor for the lamplight
  for (const [x, z] of [[4.6, 0], [2, 1.5], [-.6, -1]]) { rope(g, [x, ridge(x), 0], [x, 5.4, z], 0, 1, .12, BLACK); lantern(g, [x, 4.8, z], .62); } const A = .95, O = [-2.2, 0, -1.2]; f.push(...turned(g, A, O));
  // crane
  const top = [6.4, 12, -1], tip = [9.2, 9.4, 3.2]; tube(f, [[6.6, -2, -1, .42], [6.5, 6, -1, .36], [...top, .24]], 5, (i, k) => tone(WORN, i * 3 + k, .3)); timber(f, [6.5, 5.4, -1], tip, .24, WORN, 3); timber(f, [6.5, 7.8, -1], lerp([6.5, 5.4, -1], tip, .55), .13, OLD, 5);
  timber(f, [4.4, -1.5, -2.6], [6.5, 4, -1], .2, OLD, 6); timber(f, [8.4, -1.5, -2.8], [6.5, 4, -1], .2, OLD, 7); rope(f, top, tip, .2, 2, .14, OLD); rope(f, top, [-1.6, 7.6, -1], .8, 4, .12, OLD); rope(f, tip, [tip[0], 5.6, tip[2]], 0, 1, .1, WORN); for (const d of [-1, 1]) { f.push([WORN, tip, [tip[0] + .12 * d, 5.6, tip[2]], [tip[0] - .05, 5.6, tip[2] + .1]]); }
  { const c = [tip[0] - .4, 4.6, tip[2]], at = (t, w, y) => [c[0] + t * 2.9, c[1] + y + .9 * t * t, c[2] + w * Math.sqrt(Math.max(0, 1 - t * t))]; for (let i = 0; i < 6; i++) { const a = -1 + i / 3, b = a + 1 / 3; for (const s of [-1, 1]) f.push([tone(WORN, i + s, .3), at(a, 0, -.7), at(b, 0, -.7), at(b, .95 * s, .35), at(a, .95 * s, .35)]); } rope(f, [tip[0], 5.8, tip[2]], at(-.8, 0, .4), 0, 1, .12, WORN); rope(f, [tip[0], 5.8, tip[2]], at(.8, 0, .4), 0, 1, .12, WORN); }
  // a deck of planks, timber in stacks, lamps on posts
  for (let i = 0; i < 5; i++) { const x = -9 + i * 1.5, l = 6.4 + 1.3 * rnd(i * 3); f.push([tone(OLD, i, .3), [x, .5, 3], [x + 1.35, .5, 3], [x + 1.3, .5, l], [x + .05, .5, l + .3 * rnd(i)]]); if (i % 2) timber(f, [x, .5, l - .3], [x, -3, l - .3], .2, OLD, i); }
  for (let i = 0; i < 5; i++) timber(f, [-8.4, .8 + (i > 2 ? .5 : 0), 4 + (i % 3) * .55], [-4.4, .8 + (i > 2 ? .5 : 0), 4.4 + (i % 3) * .5], .26, i % 2 ? OLD : WORN, i);
  const posts = [[-8, 5.2], [-3.4, 7], [6.6, 6.4]]; for (const [x, z] of posts) { timber(f, [x, -2.5, z], [x, 4, z], .15, OLD, x); lantern(f, [x, 4.2, z], .5); } posts.slice(1).forEach(([x, z], i) => { const [u, w] = posts[i], at = rope(f, [u, 4.1, w], [x, 4.1, z], .8, 5, .08, OLD); for (const t of [.3, .65]) ball(f, add(at(t), [0, -.3, 0]), .24, .3, GOLD); }); lantern(f, [6.4, 12.5, -1], .55);
  return finish(T, f, [...turned([[0, [3.6, 3, 0], [.6, 3, .5], [-2.4, 2.6, -.5]]], A, O)[0].slice(1).map(p => [...p, .62, .27, .055, 5.8]), ...posts.map(([x, z]) => [x, 4, z, .30, .13, .03, 3.4]), [6.4, 12.4, -1, .3, .13, .03, 3]], 3, -1);
}

// a crystal: dim violet at the root, almost white at the point; its sides differ, or it would be a flat shape of light
function crystal(f, a, d, l, r, seed, n = 5) { const p = t => add(a, d, l * t), side = [.55, .95, 1.25, .8, .42, 1.05]; tube(f, [[...p(0), r * .7], [...p(.4), r], [...p(.78), r * .8], [...p(1), 0]], n, (i, k) => { const s = side[(k + seed) % 6]; return i === 0 ? [.24 * s, .13 * s, .52 * s, .7] : i === 1 ? [.50 * s, .36 * s, .82 * s, .85] : [.92 * s, .82 * s, 1.08 * s, 1]; }); }

// shard island, 14 m: crystals have grown through a wreck and burst it
export function crystals(T) {
  const f = [], beam = x => 3.5 * Math.sqrt(Math.max(.02, 1 - Math.abs(x / 8.25) ** 2.4)), n = 10, at = (x, v, s, o = 0) => [x, mix(-1.6, 3.4 + 2.2 * Math.abs(x / 8) ** 2.5, v) + x * .10, (beam(x) * (.45 + .55 * Math.sqrt(v)) + o) * s];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = mix(-8.2, 8.2, i / n), X = mix(-8.2, 8.2, (i + 1) / n), gap = s > 0 && i > 3 && i < 7; for (let j = 0; j < 4; j++) { const h = rnd(i * 5 + j * 9 + s); if (gap ? j > 0 : j > 1 && h > .72) continue; const o = gap ? .8 : 0; f.push([tone(j % 2 ? OLD : ROT, j * 3 + s + i * .1, .25), at(x, j / 4, s, o), at(X, j / 4, s, o), at(X, (j + 1) / 4, s, o * 1.6), at(x, (j + 1) / 4, s, o * 1.6)]); }
    if (!gap) f.push([tone(WORN, i, .25), at(x, 1, s, .15), at(X, 1, s, .15), at(X, 1, s, -.3), at(x, 1, s, -.3)]); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = -7 + i * 1.75, burst = Math.abs(x) < 3.6 ? 2 + rnd(i + s) : .3; horn(f, [at(x, 0, s, .1), at(x, .6, s, .2 + burst * .3), add(at(x, 1, s, burst), [0, .6 + 1.4 * rnd(i * 3 + s), 0])], .22, 3, 4, (j, k) => tone(WORN, i + j + k, .3)); }
  tube(f, [[8, 4, 0, .3], [9.4, 6.4, 0, .24], [9.8, 8, 0, 0]], 4, ROT); tube(f, [[-5.4, 1, 0, .32], [-7, 6.2, .3, .24]], 5, (i, k) => tone(OLD, k, .3)); splinters(f, [-7, 6.1, .3], .26, 1.3); timber(f, [-7.6, 4.4, -2.2], [-5.4, 4.9, 2.6], .13, OLD);
  for (let c = 0; c < 4; c++) f.push([tone([.30, .27, .26], c, .2), [-7.5 + c * .5, 4.45, -2 + c * 1.1], [-7 + c * .5, 4.6, -.9 + c * 1.1], [-6.5 + c * .4, 1.7 + rnd(c), -1 + c * 1.1]]);
  const grow = [[0, 0, 0, .04, 1, 0, 14.2, 1.55], [-1.7, 0, .5, -.26, 1, .06, 11, 1.25], [1.8, 0, .4, .30, 1, .04, 10.4, 1.2], [.5, 0, 1.4, .10, 1, .30, 8.4, 1.1], [-.7, 0, 1.9, -.16, 1, .50, 6.2, .9], [-3.2, 0, .6, -.62, 1, .20, 7.6, .95], [3.5, 0, .5, .70, 1, .18, 7.4, .95], [2, 0, 2, .42, 1, .62, 5.6, .8], [-2.4, 0, 2.2, -.5, 1, .8, 4.6, .7], [-1, 0, -1.6, -.15, 1, -.3, 9.4, 1.1], [1.6, 0, -1.6, .3, 1, -.4, 8.6, 1], [5.2, 0, .5, .8, 1, .3, 4.4, .6], [-5, 0, .8, -.6, 1, .35, 4.2, .6], [.6, -.4, 3.4, .1, 1, .8, 3.6, .6]];
  grow.forEach(([x, y, z, a, b, c, l, r], i) => crystal(f, [x, y - .6, z], unit([a, b, c]), l + .6, r, i, 6)); [[4.8, 5.2, 1.5], [-5.2, 5, 1.3], [-8.6, 2.5, 1.8], [8.8, 2.6, 1.6], [2.4, 6.2, 1.2], [-1.6, 6, 1.4]].forEach(([x, z, h], i) => { for (let k = 0; k < 2; k++) crystal(f, [x + k * .5, -1, z], unit([(k - .4) * .7, 1, .3]), h + 1.2 - k * .4, .38, i + k * 2); });
  return finish(T, f, [[0, 3, 1, .22, .15, .42, 7], [-3, 3.5, 1, .18, .12, .34, 5], [3, 3.5, 1, .18, .12, .34, 5]], 2.5, -1);
}

// the floating market, 18 m across: six boats lashed round a raft, awnings, and lanterns on strings
export function market(T) {
  const f = [], cloths = [[[.34, .20, .07], [.13, .055, .035]], [[.055, .075, .14], [.24, .20, .14]], [[.15, .05, .11], [.25, .20, .13]], [[.27, .22, .15], [.075, .045, .10]], [[.27, .15, .045], [.10, .075, .06]], [[.065, .065, .13], [.22, .14, .07]]], tops = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + .26, r = 5.7 + .5 * (i % 2), h = a + Math.PI / 2 + (rnd(i * 3) - .5) * .5, c = Math.cos(h), s = Math.sin(h), o = [Math.cos(a) * r, 0, Math.sin(a) * r], L = 3.1 + .5 * rnd(i), at = (x, y, z) => [o[0] + x * c - z * s, y, o[2] + x * s + z * c];
    const b = x => 1.35 * Math.sqrt(Math.max(.01, 1 - Math.abs(x / L) ** 2.4)), rail = x => .95 + .9 * Math.abs(x / L) ** 3, wood = i % 2 ? [.12, .075, .045] : [.075, .060, .055];
    for (let k = 0; k < 6; k++) { const x = -L + L * k / 3, X = x + L / 3; for (const q of [-1, 1]) f.push([tone(wood, i * 9 + k + q, .35), at(x, -.5, b(x) * .5 * q), at(X, -.5, b(X) * .5 * q), at(X, rail(X), b(X) * q), at(x, rail(x), b(x) * q)], [tone(PALE, k + i, .25), at(x, rail(x) + .05, (b(x) + .12) * q), at(X, rail(X) + .05, (b(X) + .12) * q), at(X, rail(X) + .05, (b(X) - .16) * q), at(x, rail(x) + .05, (b(x) - .16) * q)]); f.push([tone(WOOD, k * 3 + i, .3), at(x, .55, -b(x) * .85), at(X, .55, -b(X) * .85), at(X, .55, b(X) * .85), at(x, .55, b(x) * .85)]); }
    // awning: striped, sagging, with a ragged hem
    const H = 3 + .9 * rnd(i * 5), W = 1.75, Q = (u, v) => at(mix(-L * .72, L * .62, u), H + .75 * Math.cos(v * 1.5) - .35 * Math.sin(u * Math.PI) + (u - .5) * .5, v * W); for (const [x, z] of [[-L * .7, 1.2], [L * .6, 1.2], [-L * .7, -1.2], [L * .6, -1.2]]) f.push([WOOD, at(x - .07, .6, z), at(x + .07, .6, z), at(x + .07, H + .4, z), at(x - .07, H + .4, z)]);
    for (let k = 0; k < 6; k++) { const u = k / 6, U = (k + 1) / 6, col = cloths[i][k % 2]; for (let v = -1; v < 1; v += 1) f.push([tone(col, i * 5 + k + v, .15), Q(u, v), Q(U, v), Q(U, v + 1), Q(u, v + 1)]); for (const v of [-1, 1]) f.push([tone(col, k, .3), Q(u, v), Q(U, v), add(Q((u + U) / 2, v), [0, -.6 - .3 * rnd(k + i), 0])]); }
    lantern(f, at(L * .75, H - .4, 0), .34); ball(f, at(0, 1.1, .5), .45, .4, tone(cloths[(i + 2) % 6][0], i)); ball(f, at(-1, 1, -.4), .4, .4, PALE); ball(f, at(1, .9, .4), .3, .4, GOLD);
    const m = at(-L * .2, 6.2 + 1.6 * rnd(i * 7 + 2), 0); if (i % 2) { timber(f, at(-L * .2, .5, 0), m, .13, WOOD, i); tops.push(m); }
    const e = (i + 1) / 6 * TAU + .26; rope(f, at(L * .9, 1.4, 0), [Math.cos(e) * r, 1.1, Math.sin(e) * r], .4, 2, .16, PALE);
  }
  for (let i = 0; i < 6; i++) f.push([tone(OLD, i * 3, .3), [-3 + i, .75, -2.6 - rnd(i) * .6], [-2.1 + i, .75, -2.6 - rnd(i + 4) * .6], [-2.1 + i, .75, 2.6 + rnd(i) * .6], [-3 + i, .75, 2.6 + rnd(i + 2) * .6]]);      // the raft
  const C = [0, 9.6, 0]; tube(f, [[0, .6, 0, .3], [.1, 5, 0, .25], [...C, .15]], 5, (i, k) => tone(PALE, i + k, .3)); lantern(f, [0, 9.9, 0], .75); flag(f, [0, 9, 0], 2.4, [.55, .36, .12]);
  tops.forEach((p, i) => { const at = rope(f, C, p, 1.1, 6, .07, WOOD); for (const t of [.25, .5, .75, 1]) ball(f, add(at(t), [0, -.25, 0]), .27, .34, GOLD); const q = tops[(i + 1) % 3], bt = rope(f, p, q, 1.6, 6, .07, WOOD); for (const t of [.25, .5, .75]) ball(f, add(bt(t), [0, -.25, 0]), .24, .3, GOLD); });
  for (const [x, z, c] of [[-1.8, 1.4, WOOD], [1.9, .9, PALE], [1.2, -1.6, WOOD]]) tube(f, [[x, .7, z, .55], [x, 1.7, z, .5], [x, 1.72, z, 0]], 5, (i, k) => i ? PALE : tone(c, k, .3));
  return finish(T, f, [[0, 6, 0, .22, .10, .02, 7], ...Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + .5; return [Math.cos(a) * 5.5, 2.4, Math.sin(a) * 5.5, .30, .13, .03, 4]; })], 1.5, -.4);
}

// cursed island, 14 m: the ribs of something that crawled ashore, thorns of black rock, and a pit that glows like bile
export function bones(T) {
  const f = [], g = [], h = [], BILE = [.20, .21, .014, 1.0], SICK = [.46, .46, .035, 1.25], old = [.36, .325, .24], dark = [.17, .145, .11];
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
    const x = -7 + i * 2, H = [7.5, 10.5, 13, 14.4, 13.2, 11, 8.6][i] * (1 - .05 * ((i + s + 1) % 3)), w = [3.4, 4.6, 5.6, 6, 5.6, 4.8, 4][i];
    if (i === 4 && s > 0) { tube(g, [[x, -2, w * .75, .6], [x, 2.6, w * 1.02, .55], [x + .2, 5.4, w * 1.1, .45]], 5, (j, k) => tone(old, j + k, .25)); splinters(g, [x + .2, 5.3, w * 1.1], .45, 1.5, old); continue; }
    horn(g, [[x, -2.4, w * .55 * s], [x - .2, H * .35, w * 1.75 * s], [x + .2, H * 1.12, w * 1.25 * s], [x + (i - 3) * .45, H * 1.06, .35 * s]], .66, 8, 5, (j, k) => tone(j > 5 ? dark : old, i * 5 + j * 3 + k + s, .3));
  }
  tube(g, [[-11.4, 2.4, 0, 0], [-9.8, .9, 0, .4], [-7, .7, 0, .7], [0, .9, 0, .85], [5, 1, 0, .8], [8.2, 2.6, 0, .7]], 6, (i, k) => tone(old, i * 3 + k, .3)); for (let i = 0; i < 7; i++) spike(g, [-6.6 + i * 2, 1.3, 0], [-7.2 + i * 2, 3.3, 0], .42, old);
  skull(h, [9.4, 3.1, 0], .95, -.28, old); for (const [k, ...v] of h) g.push([k === HOT ? SICK : k === FIRE || k === COAL ? BILE : k, ...v]);                                    // the skull, chin on the ground
  for (let i = 0; i < 9; i++) { const P = (j, k) => { const a = j / 9 * TAU, r = (2.6 + rnd(j % 9)) * k; return [-.6 + Math.cos(a) * r * 1.9, .45 + (1 - k) * .1, Math.sin(a) * r]; }; g.push([BILE, P(i, 1), P(i + 1, 1), P(i + 1, .55), P(i, .55)], [SICK, P(i, .55), P(i + 1, .55), [-.6, .6, 0]]); }
  const A = 1.02, O = [-1.2, 0, -1.8]; f.push(...turned(g, A, O));
  [[-7.4, 3.4, 1.5, 7.6, 2], [-9.6, .2, 1.4, 5, 2.2], [-6.6, 6.2, 1.1, 3.6, 1.4], [-3.2, 7.4, .9, 2.4, .8], [8.6, 1.4, 1.5, 8.2, 2.4], [9.8, 4.4, 1.1, 4, 1.4], [6.6, -2.4, 1.5, 11, 2], [4, -5.6, 1.4, 7.4, 1.6], [-8.4, -3.6, 1.6, 9.4, 1.8], [8.4, 7, .8, 2.2, .8], [-1, -7, 1.4, 6.6, 1.5]].forEach(([x, z, r, h, l], i) => { jag(f, x, z, r, h, l, [.062, .056, .080], i * 7 + 2); spike(f, [x + r * .5, -1.5, z + r * .4], [x + r * 1.9, h * .5, z + r * .9], r * .5, [.062, .056, .080], 4); if (i % 2 === 0) { const y = h * .3; f.push([SICK, [x - r * .3, 0, z + r * 1.12], [x - r * .05, y * .9, z + r * 1.0], [x + r * .1, y * 1.5, z + r * .85], [x + r * .12, y * .7, z + r * 1.02]]); } });
  return finish(T, f, turned([[0, [-.6, .8, 0], [3, .8, 0], [-4.4, .8, 0]]], A, O)[0].slice(1).map(p => [...p, .20, .20, .012, 6.5]), 3, -1);
}

// lighthouse, 24 m high: a leaning tower in bands of slate and bone, and on it a cage of iron claws round the only honest light on this sea. The beam itself is drawn by scene.js, from LAMP
export const LAMP = [.9, 18.6, 0];
export function lighthouse(T) {
  const f = [], n = 9, STONE = [.50, .44, .34], SLATE = [.085, .090, .115], DARK = [.060, .058, .075], at = (y, r, k) => { const a = (k + .5) / n * TAU; return [y * .048 + Math.cos(a) * r, y, Math.sin(a) * r]; }, wide = y => 3.5 - 1.55 * clamp(y / 15.5) ** .75;
  const Y = [-2.5, 0, 1.7, 3.4, 5.2, 7, 8.8, 10.6, 12.4, 14, 15.6];
  for (let i = 0; i < Y.length - 1; i++) for (let k = 0; k < n; k++) {                                                              // courses of stone; some blocks have fallen out near the foot of a band
    const c = i < 2 ? DARK : Math.floor((i - 2) / 2) % 2 ? SLATE : STONE, out = rnd(i * 7 + k * 3) > .9 ? -.22 : 0; f.push([tone(c, i * 11 + k * 5, .22), at(Y[i], wide(Y[i]) + out, k), at(Y[i], wide(Y[i]) + out, k + 1), at(Y[i + 1], wide(Y[i + 1]) + out, k + 1), at(Y[i + 1], wide(Y[i + 1]) + out, k)]);
  }
  for (const [y, k] of [[4, 2], [8, 1], [12, 2]]) { const q = (d, h) => { const a = (k + .5 + d) / n * TAU, r = wide(y + h) + .14; return [(y + h) * .048 + Math.cos(a) * r, y + h, Math.sin(a) * r]; }; f.push([BLACK, q(-.42, -.2), q(.42, -.2), q(.42, 1.3), q(0, 1.9), q(-.42, 1.3)]); const b = v => add(v, [0, 0, .08]); f.push([GOLD, b(q(-.26, 0)), b(q(.26, 0)), b(q(.26, 1.15)), b(q(0, 1.55)), b(q(-.26, 1.15))]); }      // lit windows up the stair
  // the gallery, with spikes for a rail
  for (let k = 0; k < n; k++) { f.push([tone(IRON, k, .3), at(15.6, 1.95, k), at(15.6, 1.95, k + 1), at(16.4, 3.1, k + 1), at(16.4, 3.1, k)], [tone(ROT, k, .3), at(16.4, 3.1, k), at(16.4, 3.1, k + 1), at(16.45, 1.2, k + 1), at(16.45, 1.2, k)]); for (const d of [0, .5]) spike(f, at(16.3, 3, k + d), at(17.6 + .5 * rnd(k + d), 3.35, k + d), .13, ASH); }
  // the light, and the claws that hold it
  for (const [a, b, r, q] of [[16.5, 17.5, .9, 1.5], [17.5, 19.6, 1.5, 1.5], [19.6, 20.4, 1.5, .8]]) for (let k = 0; k < n; k++) f.push([[1.5, 1.02, .42, 1.8 + .3 * (k % 2)], at(a, r, k), at(a, r, k + 1), at(b, q, k + 1), at(b, q, k)]);
  for (let k = 0; k < 6; k++) { const a = (k + .25) / 6 * TAU, p = (r, y) => [y * .048 + Math.cos(a) * r, y, Math.sin(a) * r]; horn(f, [p(1.9, 16.2), p(3.1, 18.6), p(2.5, 21.4), p(.5, 22.6)], .24, 6, 4, (i, j) => tone(IRON, k * 3 + i + j, .4)); }
  tube(f, [[.96, 20.3, 0, 1.7], [1, 21.2, 0, 1.15], [1.05, 22.4, 0, .4], [1.1, 25, 0, 0]], 7, (i, k) => tone(DARK, i * 3 + k, .45)); flag(f, [1.05, 24.2, 0], 2.6, [.50, .33, .10]);
  // the keeper's house, empty, with a lamp left burning; steps down to the water
  { const g = [], w = [.27, .23, .18], X = 2.5, Z = 1.9, H = 2.7, R = 4.6; for (const z of [-1, 1]) g.push([tone(w, z + 3, .2), [-X, -2, Z * z], [X, -2, Z * z], [X, H, Z * z], [-X, H, Z * z]]); for (const x of [-1, 1]) g.push([tone(w, x + 7, .25), [X * x, -2, -Z], [X * x, -2, Z], [X * x, H, Z], [X * x, R, 0], [X * x, H, -Z]]);
    for (const z of [-1, 1]) for (let i = 0; i < 5; i++) { if (i === 3 && z > 0) continue; const a = -X - .3 + i * 1.12; g.push([tone(SLATE, i * 3 + z, .4), [a, H - .35, (Z + .4) * z], [a + 1.1, H - .35, (Z + .4) * z], [a + 1.1, R + .1, 0], [a, R + .1, 0]]); }
    g.push([GOLD, [-1.5, .5, Z + .08], [-.5, .5, Z + .08], [-.5, 1.7, Z + .08], [-1.5, 1.7, Z + .08]], [BLACK, [.5, -.4, Z + .08], [1.6, -.4, Z + .08], [1.6, 1.9, Z + .08], [.5, 1.9, Z + .08]]); timber(g, [1.9, R - .4, -.6], [1.9, R + 1.2, -.6], .32, SLATE); f.push(...turned(g, .35, [-5.7, .2, 1.4])); }
  for (let i = 0; i < 6; i++) f.push([tone(STONE, i, .3), [2 + i * .75, 1.2 - i * .5, 3.4 + i * .35], [3 + i * .75, 1.2 - i * .5, 2.9 + i * .35], [4 + i * .75, 1.2 - i * .5, 4.4 + i * .35], [3 + i * .75, 1.2 - i * .5, 4.9 + i * .35]]);
  timber(f, [6.9, -2, 5.2], [6.9, 2.8, 5.2], .15, OLD, 4); lantern(f, [6.9, 3.1, 5.2], .5);
  [[4.6, -1.8, 1.5, 5, 1.6], [5.6, 1, 1.3, 3.4, 1.4], [-3.6, -3.6, 1.6, 5.6, 1.6], [-8.6, -1, 1.3, 3.6, 1.2], [-3, 5, 1.1, 2.2, .8], [2.2, -4.2, 1.5, 6.4, 1.4], [8, -.6, 1, 2.4, 1]].forEach(([x, z, r, h, l], i) => jag(f, x, z, r, h, l, DARK, i * 7 + 5));
  return finish(T, f, [[.9, 18.4, 0, .9, .52, .16, 7], [-6.2, 1.2, 4.4, .6, .29, .07, 4.5], [6.9, 3, 5.2, .5, .24, .06, 4]], 3, -1);
}

// What the player calls up is painted in scene.js, by its colours here: dark wood, CLOTH (red over .4) lets the sea through, RUN is water pouring off (red over 1.5; green is 1 where it starts, 0 where it ends),
// and the fourth number is ghost light, kept for what is broken, the ribs and one lamp
const DROWNED = [.05, .05, .05], CLOTH = [.5, .1, .1], RIB = [.1, .1, .1, .55], TORN = [.1, .1, .1, 1.15];
const run = (f, a, b, l) => f.push([[2, 1, 0], a, b, add(b, [0, -l * .8, 0]), add(a, [0, -l, 0])]);
const rag = (f, a, b, l, seed, n = 3) => { for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + .9) / n), d = l * (.5 + .6 * rnd(seed + i)), e = [.3 * (rnd(seed + i * 3) - .5), -d, .3]; f.push([[...CLOTH, .22 + .16 * (i % 2)], p, q, add(q, e, .8), add(p, e)], [RIB, add(p, e), add(q, e, .8), add(lerp(p, q, .5), e, 1.35)]); } };

// the phantom ship, 13 m: a drowned two-master. Her stern is torn open to the ribs, and a lamp still burns in the hold
export function phantom(T) {
  const f = [], st = [[-5.9, 1.3, 3.9, 1.5, 1], [-4.6, 1.8, 3.4, 1.5, .4], [-3.2, 2.05, 2.9, 1.5], [-1.6, 2.15, 2.4, 1.4], [.4, 2.05, 2.2, 1.3], [2.2, 1.6, 2.5, 1.5, -.3], [4, .85, 3, 2, -.8], [5.4, .1, 3.6, 2.4, -1.3]], ROWS = 5, wood = [DROWNED, [.09, .09, .09]];
  const gone = (i, j, s) => j > 0 && (i < 1 || i < 2 && j > (s > 0 ? 2 : 1) || rnd(i * 5 + j * 3 + s * 2 + 1) < [1, .4, .55, .25, .16, .1, .1][i]);
  const skin = hull(f, st, { rows: ROWS, foot: -.6, wood, lip: DROWNED, deck: DROWNED, broken: .5, skip: gone, noDeck: i => i < 3, open: true });
  // splinters of light where a plank breaks off
  for (const s of [-1, 1]) for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < ROWS; j++) {
    if (gone(i, j, s)) continue; const h = (st[i][2] + .6) / ROWS, H = (st[i + 1][2] + .6) / ROWS, l = .35 + .5 * rnd(i * 7 + j + s);
    if (!i || gone(i - 1, j, s)) { const x = st[i][0] + (i ? 0 : .3), y0 = -.6 + h * j; f.push([RIB, skin(x + .15, y0 + .04, s, .1), skin(x + .15, y0 + h * .96, s, .1), skin(x - l, y0 + h * (.2 + .6 * rnd(j + i)), s, .1)]); }
    if (i < 6 && gone(i + 1, j, s)) { const x = st[i + 1][0], y0 = -.6 + H * j; f.push([RIB, skin(x - .1, y0 + .04, s, .1), skin(x - .1, y0 + H * .96, s, .1), skin(x + l, y0 + H * .5, s, .1)]); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { if (i === 1 && s < 0) continue; const x = -5.9 + i * 1.45, b = 1.35 + .75 * Math.sin((i + .5) / 4 * 1.6), top = [1.3, 5.5, 0, 5, 4.4, 1.5, 4, 3.6][i * 2 + (s > 0 ? 1 : 0)], out = (3 - i) * .5; horn(f, [[x + .3, -.4, .05 * s], [x + .1, -.3, b * 1.1 * s], [x - .2, top * .5, (b + out * .7) * 1.35 * s], [x - .3, top, (b * .75 + out * .5) * s]], .24, 5, 3, [.1, .1, .1, .95 - i * .12]); }         // the ribs stand apart like a hand
  tube(f, [[-6.6, 3.2, 0, .1], [-6, 1.2, 0, .2], [-5.3, -.3, 0, .22], [-1, -.35, 0, .2]], 4, RIB); timber(f, [-6.1, 3.5, .4], [-6, 3.85, 1.5], .15, DROWNED); f.push([DROWNED, [-5.2, -.4, -1], [-5.2, -.4, 1.05], [-5.6, .35, 1.25], [-5.4, .1, -1.15]], [TORN, [-5.6, .35, 1.25], [-5.4, .1, -1.15], [-5.5, .45, .1]]);
  for (let i = 0; i < 4; i++) { const z = -1.5 + i * .85, x = -2.6 + rnd(i * 3) * .9; f.push([DROWNED, [x, 1.5, z], [x, 1.5, z + .7], [-1.4, 1.45, z + .7], [-1.4, 1.45, z]], [TORN, [x, 1.5, z], [x, 1.5, z + .7], [x - .5, 1.45, z + .2 + .3 * rnd(i)]]); }          // the deck breaks off over the hold
  for (let i = 0; i < 3; i++) f.push([DROWNED, [-1.5, -.4, -1.5 + i * 1.05], [-1.5, -.4, -.6 + i * 1.05], [-1.5, 1.4, -.6 + i * 1.05], [-1.5, 1.4, -1.5 + i * 1.05]]);
  lantern(f, [-4.1, 1.35, .1], .36, [.1, .1, .1, 2.2]); rope(f, [-4.1, 1.9, .1], [-3.2, 3, .6], .1, 2, .07, DROWNED);
  mast(f, -1.2, .8, 11.4, .24, -.6, DROWNED); mast(f, 2.3, 1.3, 7.4, .2, .3, DROWNED); splinters(f, [2.6, 7.3, 0], .16, 1.1, TORN); tube(f, [[4.8, 2.9, 0, .2], [6.4, 4, 0, .14], [7.6, 4.6, 0, 0]], 4, DROWNED);
  const cloth = () => CLOTH, A = { cloth, wood: DROWNED }; sail(f, { ...A, x: -1.5, top: 7.9, foot: 4.2, w: 5.6, W: 6.2, belly: 1.1, tilt: -.35, yaw: .28, cols: 6, rows: 3, seed: 4, tear: .6, holes: .24, yard: .12 }); sail(f, { ...A, x: -1.7, top: 10.6, foot: 8.5, w: 3.6, W: 4.8, belly: .7, tilt: .45, yaw: .2, cols: 4, rows: 2, seed: 9, tear: .5, holes: .2, yard: .1 });
  sail(f, { ...A, x: 2.5, top: 6.6, foot: 3.8, w: 4.2, W: 4.8, belly: .9, tilt: .3, yaw: .22, cols: 4, rows: 2, seed: 14, tear: .5, holes: .2, yard: .1 }); rag(f, [-1.7, 11.3, 0], [-1.7, 10.7, .1], 1.4, 5, 2);
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) { const a = [st[i][0], st[i][2] * .97, (st[i][1] * .84 + .28) * s], b = [st[i + 1][0], st[i + 1][2] * .97, (st[i + 1][1] * .84 + .28) * s]; run(f, a, b, 2.8); }                    // off the rails, the yards and the feet of the sails
  run(f, [-1.9, 4.6, -2.9], [-1.9, 4.6, 2.8], 3); run(f, [-2.1, 8.6, -2.1], [-2.1, 8.6, 2.1], 2.2); run(f, [2.4, 4, -2.2], [2.4, 4, 2.2], 2); run(f, [-6, 3.7, -1.1], [-6, 3.7, 1.2], 3.4);
  // see-through and drawn without depth: what lies further from the camera of a voyage, astern and above, comes first
  const far = q => { let d = 0; for (let i = 1; i < q.length; i++) d += q[i][1] * .577 - q[i][0] * .816; return d / (q.length - 1); }; f.sort((a, b) => far(a) - far(b));
  return finish(T, f, [[-4.1, 1.3, .1, 0, 0, 0, 3.4]]);
}

// what stands in a whirlpool's hole, 13 m across: the mast tops of ships it took before, turning with the water
export function lost(T) {
  const f = []; for (const [a, r, top, lean, yard] of [[.5, 5.4, 9.6, 1.8, 1], [1.9, 3.4, 6.5, -1.3, 0], [3.3, 5.8, 8.2, 2.4, 1], [4.4, 2.4, 11.6, 1.3, 1], [5.5, 5.6, 6, -1.9, 0]]) {
    const x = Math.cos(a) * r, z = Math.sin(a) * r, X = x - Math.sin(a) * lean, Z = z + Math.cos(a) * lean, at = t => [mix(x, X, t), mix(-1, top, t), mix(z, Z, t)], w = 2.1 + rnd(a); tube(f, [[...at(0), .36], [...at(.5), .32], [...at(1), .26]], 4, (i, k) => [.1, .1, .1, (k % 2 ? .04 : .12) + .12 * i]); splinters(f, at(1), .2, 1.3, TORN);
    if (yard) { const p = at(.8), d = [Math.cos(a * 2), .28, Math.sin(a * 2)], u = add(p, d, -w), v = add(p, d, w * .7); timber(f, u, v, .17, [.1, .1, .1]); f.push([TORN, add(v, [0, -.13, 0]), add(v, [0, .13, 0]), add(v, d, .6)]); rag(f, u, v, 3.6, a * 5, 4); } else rag(f, at(.95), at(.95).map((v, i) => i === 1 ? v - .5 : v + [Math.cos(a), 0, Math.sin(a)][i] * 2.4), 2.6, a * 3, 3);
  }
  return finish(T, f);
}

// what a geyser throws up: a plank, half a plank, a broken spar with its rag; one of the three, see pick in fleet.js. They lie askew, so that turning them over with a negative height tumbles them
export function flotsam(T) {
  const f = [], WET = [.20, .24, .23, .1], on = (pick, g) => { for (const q of g) f.push([[...q[0].slice(0, 3), q[0][3] || 0, pick], ...q.slice(1)]); };
  const board = (l, w, h) => { const a = [-l, -h, 0], b = [l, h, 0], z = [0, 0, w], up = [0, .16, 0], p = add(a, z, -1), q = add(b, z, -1), Q = add(add(b, z), [-.7, -h * .3, 0]), P = add(add(a, z), [.4, h * .2, 0]); return [[BLACK, p, q, Q, P], [[.055, .043, .042], add(p, up), add(q, up), add(Q, up), add(P, up)], [WET, P, Q, add(Q, up), add(P, up)], [WET, q, Q, add(Q, up), add(q, up)]]; };
  on(1, board(2.3, .36, 1.2)); on(2, board(1.3, .42, .8)); const g = []; timber(g, [-2.9, -1.4, 0], [2.6, 1.3, 0], .2, BLACK); splinters(g, [2.6, 1.4, 0], .2, 1, PALE); g.push([[.16, .15, .13], [-1.6, -.8, 0], [.8, .4, 0], [.4, -1, .5], [-1.1, -1.9, .3]]); on(3, g);
  return facets(T, f);
}
const W = [1, 1, 1];

// wreckage, 4 m, with shards caught in it
export function crate(T) {
  const f = [], WOOD = [.12, .080, .052], PALE = [.22, .165, .115]; for (let i = 0; i < 5; i++) { const z = -1.5 + i * .72, a = -1.9 + .7 * rnd(i * 3), b = 1.9 - .8 * rnd(i * 5 + 1); f.push([tone(i % 2 ? PALE : WOOD, i, .3), [a, .3, z], [b, .32, z + .06], [b + .25, .3, z + .34], [b - .1, .3, z + .62], [a - .1, .3, z + .6]]); } timber(f, [-1.2, .35, -1.7], [-.9, .35, 2], .14, WOOD); timber(f, [1.1, .35, -1.5], [.9, .35, 1.8], .14, WOOD);
  // half a crate, one side gone
  const c = (x, y, z) => [-.05 + x * .96 + z * .28, .4 + y + x * .14, -.15 + z * .96 - x * .28]; for (const [a, b] of [[[-1, -1], [1, -1]], [[-1, -1], [-1, 1]], [[1, -1], [1, 1]]]) for (let i = 0; i < 3; i++) f.push([tone(i % 2 ? WOOD : PALE, i * 3 + a[0] + b[1], .3), c(a[0], i * .5, a[1]), c(b[0], i * .5, b[1]), c(b[0], i * .5 + .44, b[1]), c(a[0], i * .5 + .44, a[1])]); f.push([PALE, c(-1, 0, 1.02), c(1, 0, 1.02), c(1, .5, 1.02), c(-1, .4, 1.02)]);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) timber(f, c(x, -.2, z), c(x, x > 0 && z > 0 ? 1 : 1.7, z), .13, PALE, x + z * 3);
  [[0, 0, .05, .05, 2.9, .5], [-.5, .2, -.5, .2, 2.1, .38], [.55, .1, .5, .15, 2.2, .4], [.1, .6, .1, .6, 1.7, .32], [-1.6, 1.1, -.4, .4, 1.1, .24], [1.6, .9, .5, .3, 1.2, .25]].forEach(([x, z, a, b, l, r], i) => crystal(f, [x, .35, z], unit([a, 1, b]), l, r, i + 1));
  return finish(T, f, [[0, 1.2, .2, .32, .24, .6, 2.4]]);
}

// mooring buoy, 4 m: a fat old cask of a float with weed at its waterline, a bent iron post, and a lantern in a cage. The glass is dull: scene.js lights it, or leaves it dark
export function buoy(T) {
  const f = []; tube(f, [[0, -.9, 0, .7], [0, -.1, 0, 1.18], [.02, .5, 0, 1.12], [.06, 1.05, 0, .62], [.08, 1.2, 0, .01]], 8, (i, k) => tone(i === 1 ? IRON : i === 0 || k % 2 ? ROT : WOOD, i * 9 + k, .3));
  for (const a of [.4, 2.5, 4.6]) timber(f, [Math.cos(a) * .55, .95, Math.sin(a) * .55], [.13, 2.3, 0], .085, IRON, a); timber(f, [.1, 1.9, 0], [.2, 2.95, 0], .11, IRON, 3);
  ball(f, [.2, 3.35, 0], .32, .42, [.10, .075, .045]); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .8, c = Math.cos(a) * .42, d = Math.sin(a) * .42; timber(f, [.2 + c, 2.95, d], [.2 + c, 3.75, d], .05, IRON, k); f.push([BLACK, [.2 + c * 1.5, 3.72, d * 1.5], [.2 - d * 1.5, 3.72, c * 1.5], [.2, 4.2, 0]]); }
  return finish(T, f, [], 1, -.2);
}
// repair barrel, 3 m: it lies on its side in the water, bands of gold, a lantern tied to it
export function barrel(T) {
  const f = [], n = 9, R = [[-1.45, .72], [-.95, .95], [-.6, 1.02], [.6, 1.02], [.95, .95], [1.45, .72]], gold = [.95, .55, .14, .75], ring = ([x, r]) => Array.from({ length: n }, (_, k) => { const a = (k + .5) / n * TAU; return [x * .97, .45 + Math.sin(a) * r + x * .16, Math.cos(a) * r]; });
  for (let i = 0; i < 5; i++) { const a = ring(R[i]), b = ring(R[i + 1]); for (let k = 0; k < n; k++) f.push([i === 1 || i === 3 ? tone(gold, k, .15) : tone(k % 2 ? [.15, .080, .042] : [.095, .050, .028], i * 5 + k, .2), a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]]); } f.push([tone(PALE, 1), ...ring([-1.42, .70])], [tone(PALE, 2), ...ring([1.42, .70])]); for (const x of [-1.5, 1.5]) f.push([gold, ...ring([x, .3])]);
  timber(f, [0, 1.2, 0], [.1, 2.7, 0], .09, WOOD); lantern(f, [.1, 2.35, .1], .48); for (const s of [-1, 1]) rope(f, [.1, 2.7, 0], [s * 1.1, 1.3, .2], .05, 2, .08, PALE);
  return finish(T, f, [[.1, 2.3, .1, .5, .24, .05, 2]]);
}

// a charm, 3 m: a ring of green light round an eye, tilted to the camera, with beads and feathers under it
export function charm(T) {
  const f = [], c = Math.cos(.55), s = Math.sin(.55), at = (x, y, z = 0) => [x, 1.75 + y * c - z * s, y * -s + z * c], G = [.03, .62, .25, 1], W = [.24, 1.0, .55, 1.3], D = [.008, .06, .036, .4], brass = [.13, .12, .07], n = 14, P = (r, i, z) => at(Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * r, z);
  for (let i = 0; i < n; i++) { f.push([tone(G, i, .1), P(1.12, i, .16), P(1.12, i + 1, .16), P(.92, i + 1, .2), P(.92, i, .2)], [tone(brass, i, .3), P(1.32, i, 0), P(1.32, i + 1, 0), P(1.12, i + 1, .16), P(1.12, i, .16)], [tone(brass, i, .3), P(1.32, i, 0), P(1.32, i + 1, 0), P(1.1, i + 1, -.18), P(1.1, i, -.18)], [D, P(.92, i, .12), P(.92, i + 1, .12), at(0, 0, .05)], [tone(G, i, .12), P(.52, i, .24), P(.52, i + 1, .24), P(.3, i + 1, .32), P(.3, i, .32)], [W, P(.3, i, .32), P(.3, i + 1, .32), at(0, 0, .42)]); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, q = (r, d) => at(Math.cos(a + d) * r, Math.sin(a + d) * r, .2); f.push([G, q(.6, -.12), q(.84, -.07), q(.84, .07), q(.6, .12)]); }
  for (const [x, l] of [[-.7, .9], [0, 1.25], [.7, .9]]) { const a = at(x, -Math.sqrt(1.5 - x * x) + .02), b = add(a, [x * .15, -l * .5, .15]); rope(f, a, b, 0, 1, .06, brass); ball(f, b, .19, .2, W, 5); }
  return finish(T, f);
}

export const MODELS = {
  galleon: { make: galleon, size: [20, 15], most: 2500 }, ghostship: { make: ghostship, size: [34, 24], most: 5000 }, shipyard: { make: shipyard, size: [16, 12], most: 2500 }, crystals: { make: crystals, size: [18, 14], most: 2500 }, market: { make: market, size: [18, 10], most: 2500 },
  buoy: { make: buoy, size: [2.6, 4], most: 400 }, lighthouse: { make: lighthouse, size: [18, 25], most: 2500 }, phantom: { make: phantom, size: [13.5, 11.5], most: 1000 }, lost: { make: lost, size: [13, 12.5], most: 500 }, flotsam: { make: flotsam, size: [5.5, 2], most: 100 },
  bones: { make: bones, size: [22, 14], most: 2500 }, crate: { make: crate, size: [4, 3], most: 400 }, barrel: { make: barrel, size: [3, 3], most: 400 }, charm: { make: charm, size: [3, 3], most: 400 },
};
