// The bodies of the great enemies, built once and bent by the CPU: each corner hangs on one or two bones, so one draw can rise, gape and coil. +x is ahead, +y up, +z starboard, all in metres.
// A face is written as in shapes.js: [[r, g, b, light], corner, corner, corner, ...].
import { facets } from './shapes.js';

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const rnd = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); };
const tone = (c, i, d = .35) => { const k = 1 - d + 2 * d * rnd(i); return [c[0] * k, c[1] * k, c[2] * k, c[3] || 0]; }, blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3] || 0, b[3] || 0, t)];

const BLACK = [.035, .027, .032], ROT = [.085, .058, .050], ASH = [.25, .20, .165], IRON = [.12, .115, .13], BONE = [.60, .52, .39], RUST = [.150, .068, .042], WRACK = [.100, .070, .034], SLIME = [.040, .046, .034], SALT = [.50, .47, .41], STONE = [.175, .160, .165], BRONZE = [.200, .150, .095], RAG = [.30, .245, .20];
const HIDE = [.050, .050, .070], BACK = [.112, .112, .132], GUM = [.050, .017, .024], THROAT = [1, .16, .022, 1.15];

/* parts: [{ f: faces, bone, smooth }]; bone is a number, or a function of a corner that may give one between two bones. rest: where each bone turns, [[x, y, z], ...].
   put() places a bone: where its turning point goes, then yaw, pitch (nose up), roll and size. done() bends the body to its bones */
export function rig(T, rest, parts) {
  const pos = [], nor = [], col = [], glow = [], bone = [], index = [], seen = new Map();
  for (const { f, bone: b = 0, smooth } of parts) {
    const flat = (p, q, r) => Math.hypot(...cross(add(q, p, -1), add(r, p, -1))) < 1e-4, whole = []; for (const q of f) for (let i = 2; i < q.length - 1; i++) if (!flat(q[1], q[i], q[i + 1])) whole.push([q[0], q[1], q[i], q[i + 1]]);
    const a = facets(T, whole, smooth).attributes, P = a.position.array, N = a.normal.array, C = a.color.array, G = a.glow.array;
    // flesh has no seams: where faces meet, their colours do too
    if (smooth) { const sum = new Map(), id = i => `${Math.round(P[i * 3] * 200)},${Math.round(P[i * 3 + 1] * 200)},${Math.round(P[i * 3 + 2] * 200)}`; for (let i = 0; i < G.length; i++) { const q = sum.get(id(i)) || [0, 0, 0, 0]; q[0] += C[i * 3]; q[1] += C[i * 3 + 1]; q[2] += C[i * 3 + 2]; q[3]++; sum.set(id(i), q); } for (let i = 0; i < G.length; i++) { const q = sum.get(id(i)); for (let j = 0; j < 3; j++) C[i * 3 + j] = q[j] / q[3]; } }
    for (let i = 0; i < G.length; i++) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], c = [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]], w = clamp(typeof b === 'function' ? b(...p) : b, 0, rest.length - 1), key = [...p, ...n, ...c, G[i], w].map(v => Math.round(v * 500)).join();
      let k = seen.get(key); if (k === undefined) { seen.set(key, k = glow.length); pos.push(...p); nor.push(...n); col.push(...c); glow.push(G[i]); bone.push(w); } index.push(k);
    }
  }
  const n = glow.length, B = rest.length, g = new T.BufferGeometry(), at = new Float32Array(B * 12), a0 = new Uint8Array(n), a1 = new Uint8Array(n), w = new Float32Array(n), off = new Float32Array(n * 6), N0 = new Float32Array(nor), attr = (v, k) => new T.BufferAttribute(new Float32Array(v), k);
  g.setAttribute('position', attr(pos, 3)); g.setAttribute('normal', attr(nor, 3)); g.setAttribute('color', attr(col, 3)); g.setAttribute('glow', attr(glow, 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(index), 1));
  for (const k of ['position', 'normal']) g.attributes[k].setUsage?.(T.DynamicDrawUsage);
  for (let i = 0; i < n; i++) { a0[i] = Math.floor(bone[i]); w[i] = bone[i] - a0[i]; a1[i] = w[i] > 0 ? a0[i] + 1 : a0[i]; for (let k = 0; k < 3; k++) { off[i * 6 + k] = pos[i * 3 + k] - rest[a0[i]][k]; off[i * 6 + 3 + k] = pos[i * 3 + k] - rest[a1[i]][k]; } }
  const R = {
    geometry: g, bones: B, triangles: index.length / 3, at,
    put(b, x, y, z, yaw = 0, pitch = 0, roll = 0, size = 1) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll) * size, sr = Math.sin(roll) * size, o = b * 12;
      at[o] = x; at[o + 1] = y; at[o + 2] = z; at[o + 3] = cy * cp * size; at[o + 4] = sp * size; at[o + 5] = sy * cp * size;      // ahead; then up; then starboard
      const ux = -cy * sp, uy = cp, uz = -sy * sp; at[o + 6] = ux * cr - sy * sr; at[o + 7] = uy * cr; at[o + 8] = uz * cr + cy * sr; at[o + 9] = -sy * cr - ux * sr; at[o + 10] = -uy * sr; at[o + 11] = cy * cr - uz * sr;
    },
    // the place of a point given in metres from a bone's turning point
    point(b, x, y, z, out) { const o = b * 12; for (let k = 0; k < 3; k++) out[k] = at[o + k] + at[o + 3 + k] * x + at[o + 6 + k] * y + at[o + 9 + k] * z; return out; },
    done() {
      const P = g.attributes.position.array, N = g.attributes.normal.array;
      for (let i = 0, j = 0, q = 0; i < n; i++, j += 3, q += 6) {
        const a = a0[i] * 12, b = a1[i] * 12, t = w[i], s = 1 - t, x = off[q], y = off[q + 1], z = off[q + 2], u = N0[j], v = N0[j + 1], r = N0[j + 2];
        if (!t) for (let k = 0; k < 3; k++) { P[j + k] = at[a + k] + at[a + 3 + k] * x + at[a + 6 + k] * y + at[a + 9 + k] * z; N[j + k] = at[a + 3 + k] * u + at[a + 6 + k] * v + at[a + 9 + k] * r; }
        else { const X = off[q + 3], Y = off[q + 4], Z = off[q + 5]; for (let k = 0; k < 3; k++) { P[j + k] = s * (at[a + k] + at[a + 3 + k] * x + at[a + 6 + k] * y + at[a + 9 + k] * z) + t * (at[b + k] + at[b + 3 + k] * X + at[b + 6 + k] * Y + at[b + 9 + k] * Z); N[j + k] = s * (at[a + 3 + k] * u + at[a + 6 + k] * v + at[a + 9 + k] * r) + t * (at[b + 3 + k] * u + at[b + 6 + k] * v + at[b + 9 + k] * r); } }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    },
  };
  for (let b = 0; b < B; b++) R.put(b, ...rest[b]); return R;
}

// skins between rows of corners
const loft = (f, R, color, wrap) => { for (let i = 0; i < R.length - 1; i++) for (let k = 0, n = R[i].length; k < (wrap ? n : n - 1); k++) { const l = (k + 1) % n; f.push([color(i, k), R[i][k], R[i][l], R[i + 1][l], R[i + 1][k]]); } return f; };
function tube(f, P, n, color) {
  let s = null; const R = P.map((p, i) => { const d = unit(add(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)], -1)); s = unit(s ? add(s, d, -(s[0] * d[0] + s[1] * d[1] + s[2] * d[2])) : cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); const u = cross(s, d); return Array.from({ length: n }, (_, k) => { const t = (k + .5) / n * TAU; return add(add(p, u, Math.cos(t) * p[3]), s, Math.sin(t) * p[3]); }); });
  return loft(f, R, typeof color === 'function' ? color : () => color, true);
}
const timber = (f, a, b, w, c, i = 0, W = w * .8) => tube(f, [[...a, w], [...b, W]], 4, (_, k) => tone(c, i * 7 + k, .3));
const spike = (f, a, b, r, c, n = 4) => tube(f, [[...a, r], [...lerp(a, b, .5), r * .62], [...b, .01]], n, (i, k) => tone(c, k + a[0] * 3 + i, .25));
const curve = (P, steps, r) => Array.from({ length: steps + 1 }, (_, i) => { let L = P; const t = i / steps; while (L.length > 1) L = L.slice(1).map((q, j) => lerp(L[j], q, t)); return [...L[0], r(t)]; });
const ball = (f, [x, y, z], r, h, c, n = 6) => { for (let k = 0; k < n; k++) { const at = (j, e) => [x + Math.cos(j / n * TAU) * r * (e ? .75 : 1), y + e * h * .65, z + Math.sin(j / n * TAU) * r * (e ? .75 : 1)]; for (const e of [-1, 1]) f.push([tone(c, k + e, .12), at(k, 0), at(k + 1, 0), at(k + 1, e), at(k, e)], [tone(c, k + e * 2, .12), at(k, e), at(k + 1, e), [x, y + h * e, z]]); } };
// links along points, lying and standing by turns
const links = (f, P, w, c = ASH) => { for (let i = 0; i < P.length - 1; i++) { const p = lerp(P[i], P[i + 1], -.12), q = lerp(P[i], P[i + 1], 1.12), m = lerp(p, q, .5), d = unit(add(q, p, -1)), s = unit(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), o = i % 2 ? s : cross(s, d); f.push([tone(c, i, .25), p, add(m, o, w), q, add(m, o, -w)]); } };
const bell = (f, [x, y, z], r, h, c, n = 7) => loft(f, [[.30, 1], [.62, .86], [.70, .42], [1, 0], [.9, -.03]].map(([q, v]) => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * TAU) * q * r, y + v * h, z + Math.sin(k / n * TAU) * q * r])), (i, k) => i > 2 ? BLACK : tone(c, i * 9 + k, .22), true);
// four strokes and one across: somebody counts. on(u, v) gives a place on whatever they are cut into
const count = (f, on, u, v, w, h, c, n = 5) => { for (let i = 0; i < Math.min(n, 4); i++) { const a = u + (i - 1.5) * w * .27, j = (rnd(u * 7 + i) - .5) * h * .2, t = w * .055; f.push([c, on(a - t, v - h / 2 + j), on(a + t, v - h / 2 + j), on(a + t * 1.6 + .04 * w, v + h / 2), on(a - t * .6 + .04 * w, v + h / 2)]); } if (n > 4) f.push([c, on(u - w * .62, v - h * .32), on(u - w * .60, v - h * .16), on(u + w * .62, v + h * .34), on(u + w * .60, v + h * .18)]); };

// ---- The leviathan. Sailors took its back for an island, and some of them landed ----
export const SPINE = 17, STEP = 2.4, REAR = -22, SKULL = 17, JAW = 18, GIRDLE = 19, MASTS = 21;        // bones: the spine from the rear forward, the skull, the jaw, two chains round it, two masts
const KEYS = [[-22, .7, .1], [-18.5, 2.2, 1.5], [-14, 4.3, 3.6], [-8, 6.3, 5.8], [-2, 7.1, 7.0], [4, 6.7, 6.4], [9, 5.5, 5.0], [13, 5.0, 4.5], [16.5, 4.9, 4.7]];
const girth = x => { let i = 0; while (i < KEYS.length - 2 && x > KEYS[i + 1][0]) i++; const t = clamp((x - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])), P = KEYS[Math.max(0, i - 1)], A = KEYS[i], B = KEYS[i + 1], C = KEYS[Math.min(KEYS.length - 1, i + 2)], q = k => { const m = (B[k] - P[k]) / 2, n = (C[k] - A[k]) / 2; return (2 * t ** 3 - 3 * t * t + 1) * A[k] + (t ** 3 - 2 * t * t + t) * m + (3 * t * t - 2 * t ** 3) * B[k] + (t ** 3 - t * t) * n; }; return [q(1), q(2)]; };
// a point on its hide: x along it, a the angle from the ridge, out metres off the skin
const hide = (x, a, out = 0) => { const [w, h] = girth(x), c = Math.cos(a), s = Math.sin(a), ridge = .16 * Math.exp(-((a / .22) ** 2)); return [x, (h + out) * Math.sign(c) * Math.abs(c) ** .85 + h * ridge, (w + out) * Math.sign(s) * Math.abs(s) ** .9]; };
export function leviathan(T) {
  const rest = Array.from({ length: SPINE }, (_, i) => [REAR + i * STEP, 0, 0]); rest.push([14.6, 3.0, 0], [14.4, 1.0, 0], [9.4, 0, 0], [-4.5, 0, 0], [-9.5, 5, 0], [1.5, 6, .5]);
  const along = x => clamp((x - REAR) / STEP, 0, SPINE - 1), flesh = [], crust = [], wood = [], skull = [], teeth = [], jaw = [], jawBone = [], ring1 = [], ring2 = [], mastA = [], mastB = [];
  // the hide: dark and wet at the water, crusted pale towards the ridge, folds along the throat
  const M = 26, S = 16, A = k => (k / S * 2 - 1) * 2.05, X = i => -22 + 38.5 * i / M; loft(flesh, Array.from({ length: M + 1 }, (_, i) => Array.from({ length: S + 1 }, (_, k) => hide(X(i), A(k), -.18 * ((k + (i > 17)) % 2) * clamp((X(i) - 2) / 6)))), (i, k) => {
    const a = Math.abs(A(k + .5)), up = clamp(1.25 - a), r = rnd(i * 17 + k * 5), c = blend(HIDE, BACK, up * (.45 + .75 * r)); return rnd(i * 3.3 + (k >> 1) * 7) > .80 && a < 1.3 ? blend(c, SLIME, .85) : a > 1.15 && a < 1.45 ? blend(c, SALT, .14 + .14 * rnd(i + k)) : c; });
  // barnacles stand in rows of five, as if set down one voyage at a time
  const shell = (x, a, r) => { const p = hide(x, a, -.1), n = unit([0, Math.cos(a), Math.sin(a)]), q = add(p, n, r * 1.25), s = unit(cross(n, [1, 0, 0])), N = 5, at = (c, R, j) => add(add(c, [1, 0, 0], Math.cos(j / N * TAU) * R), s, Math.sin(j / N * TAU) * R); for (let j = 0; j < N; j++) crust.push([tone(BONE, x * 9 + j, .3), at(p, r, j), at(p, r, j + 1), at(q, r * .45, j + 1), at(q, r * .45, j)], [BLACK, at(q, r * .45, j), at(q, r * .45, j + 1), add(p, n, r * .5)]); };
  for (const [x, a, r] of [[-15, .5, .5], [-12.4, -.75, .55], [-2.6, .95, .6], [-1.5, -.55, .72], [5.2, .55, .68], [6.2, -.85, .6], [11, -.35, .55], [11.6, .5, .5]]) for (let i = 0; i < 5; i++) shell(x + i * r * 1.75, a + .03 * Math.sin(i * 2 + x), r * (.75 + .4 * rnd(i + x)));
  // the count on its flanks, healed white
  for (const s of [-1, 1]) for (const [x, n] of [[-8.6, 5], [-4.6, 5], [3.4, s > 0 ? 5 : 3]]) count(crust, (u, v) => hide(u, s * (1.12 - v * .16), .1), x, 0, 3, 2.3, tone(SALT, x, .1), n);
  // harpoons and boarding pikes of every age, some with their line
  for (let i = 0; i < 11; i++) { const x = -14 + i * 2.7 + rnd(i) * 1.5, a = (i % 2 ? 1 : -1) * (.25 + .75 * rnd(i * 3)), p = hide(x, a, -.4), l = 2.6 + 2.2 * rnd(i * 7), q = add(p, unit([-.55 + .5 * rnd(i + 2), Math.cos(a), Math.sin(a) * 1.1]), l); timber(wood, p, q, .13, i % 3 ? WOODY : IRON, i, .10); if (i % 2) { const e = hide(x - 3.2, a * 1.5, .1), m = lerp(q, e, .5); m[1] -= .6; tube(wood, [[...lerp(p, q, .8), .06], [...m, .06], [...e, .06]], 3, tone(RAG, i, .2)); } }
  // the ribs of a longship across its shoulders, the oldest that landed; a row of its shields is still there
  for (let i = 0; i < 6; i++) { const x = 3.6 + i * 1.35, h = 3.1 - Math.abs(i - 2.5) * .45; for (const s of [-1, 1]) { const b = hide(x, .12 * s), t = [x + .25, girth(x)[1] + h * (s < 0 && i === 3 ? .45 : 1), 3.1 * s]; tube(wood, curve([b, [x, b[1] + .3, 3.6 * s], t], 4, t => .24 - .12 * t), 4, (j, k) => tone(ASH, i * 5 + j + k, .3)); } }
  for (let i = 0; i < 5; i++) { const x = 4 + i * 1.4, c = add(hide(x, .62), [0, .7, .35]), R = .72; const at = (j, r, o) => [c[0] + Math.cos(j / 7 * TAU) * r, c[1] + Math.sin(j / 7 * TAU) * r * .8 + o * .6, c[2] - Math.sin(j / 7 * TAU) * r * .6 + o * .8]; for (let j = 0; j < 7; j++) wood.push([i % 2 ? tone(RAG, i, .1) : tone(RUST, i + j, .15), at(j, R, 0), at(j + 1, R, 0), at(j + 1, .22, .1), at(j, .22, .1)], [IRON, at(j, .22, .1), at(j + 1, .22, .1), at(0, 0, .3)]); }
  // the deckhouse of a motor ship near the tail, white once, and her screw
  { const o = [-15.6, 3.1, -.5], q = (x, y, z) => [o[0] + x * .96 + y * .28, o[1] + y - x * .10, o[2] + z + y * .16], P = [.42, .41, .40]; for (const s of [-1, 1]) { wood.push([tone(P, 3 + s, .1), q(-2.3, -1, 1.5 * s), q(2.3, -1, 1.5 * s), q(1.5, 1.7, 1.3 * s), q(-2, 1.7, 1.3 * s)], [RUST, q(-2.3, -1, 1.53 * s), q(2.3, -1, 1.53 * s), q(2.2, -.45, 1.5 * s), q(-2.3, -.2, 1.5 * s)]); for (let i = 0; i < 3; i++) wood.push([BLACK, q(-1.6 + i * 1.1, .3, 1.46 * s), q(-.8 + i * 1.1, .3, 1.46 * s), q(-.85 + i * 1.05, 1.1, 1.40 * s), q(-1.6 + i * 1.05, 1.1, 1.40 * s)]); }
    wood.push([tone(P, 1, .1), q(2.3, -1, -1.5), q(2.3, -1, 1.5), q(1.5, 1.7, 1.3), q(1.5, 1.7, -1.3)], [BLACK, q(2.02, .1, -1.1), q(2.02, .1, 1.1), q(1.72, 1.1, 1), q(1.72, 1.1, -1)], [tone(P, 7, .1), q(-2, 1.7, -1.3), q(1.7, 1.7, -1.3), q(1.7, 1.7, 1.3), q(-2, 1.7, 1.3)], [RUST, q(-1.2, 1.72, -.9), q(-.2, 1.72, -1.2), q(.3, 1.72, .7), q(-.8, 1.72, 1)]); timber(wood, q(-.6, 1.6, .3), q(-1.4, 4.4, .6), .12, IRON, 4); }
  // its head: a broad slab like a ledge of rock. H: x, half width, top, lip
  const H = [[13.2, 4.3, 4.3, -.9], [15.2, 5.3, 5.5, -.1], [17.6, 5.9, 5.9, .9], [20, 5.8, 5.1, 1.5], [22.4, 5.0, 4.1, 1.6], [24.4, 3.5, 3.3, 1.2], [25.7, 1.5, 2.4, .8]], h = 12;
  loft(skull, H.map(([x, w, t, l], i) => Array.from({ length: h + 1 }, (_, k) => { const a = (k / h * 2 - 1) * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); return [x + (i === 6 ? .5 * c : 0), mix(l, t, c ** .6) + (i > 1 && i < 6 ? .35 * Math.exp(-(((Math.abs(a) - .62) / .2) ** 2)) : 0), w * Math.sign(s) * Math.abs(s) ** .75]; })), (i, k) => { const u = 1 - Math.abs((k + .5) / h * 2 - 1); return u < .14 ? blend(HIDE, SALT, .25) : blend(HIDE, BACK, u * (.6 + .5 * rnd(i * 5 + k))); });
  // the roof of its mouth, hot at the back
  const roof = []; loft(roof, H.map(([x, w, , l], i) => Array.from({ length: 7 }, (_, k) => { const s = k / 3 - 1; return [x, l + (1 - s * s) * (i < 6 ? 1.3 : .2), w * .97 * s]; })), i => i < 1 ? THROAT : i < 2 ? blend(GUM, THROAT, .45) : tone(GUM, i, .2));
  for (const s of [-1, 1]) {
    const e = [18.9, 3.9, 5.35 * s], o = [.25, .45, .86 * s]; for (const [r, d, c] of [[1.25, .10, BLACK], [.80, .34, [.50, .49, .42, .40]]]) { const u = [1, 0, 0], v = unit(cross(o, u)), m = add(e, o, d); skull.push(...Array.from({ length: 8 }, (_, j) => [c, m, add(add(m, u, Math.cos(j / 8 * TAU) * r), v, Math.sin(j / 8 * TAU) * r * (j < 4 ? .80 : .22)), add(add(m, u, Math.cos((j + 1) / 8 * TAU) * r), v, Math.sin((j + 1) / 8 * TAU) * r * (j < 4 ? .80 : .22))])); }      // old, blind white eyes
    tube(teeth, curve([[16.2, 5.1, 4.7 * s], [19, 6.3, 5.4 * s], [21.4, 4.2, 5.5 * s]], 5, t => .55 - .3 * t), 5, (i, k) => tone(BACK, i * 3 + k, .25));                               // a heavy brow
    for (let i = 0; i < 5; i++) { const x = 16.6 + i * 1.9, z = [5.5, 5.75, 5.2, 4.2, 2.6][i] * s; spike(teeth, [x, [.7, 1.4, 1.6, 1.5, 1.1][i], z], [x + .3, [-.7, -.4, -.2, -.3, -.5][i] - .6 * rnd(i), z * .95], .30, BONE); }
    for (let i = 0; i < 4; i++) { const x = 15.4 + i * 1.7, y = [5.3, 5.8, 5.4, 4.5][i]; tube(teeth, [[x, y - .3, (1.2 + .2 * i) * s, .42], [x - .1, y + .55 + .3 * rnd(i), (1.3 + .2 * i) * s, .20]], 5, (_, k) => tone(BONE, i * 5 + k + s, .3)); }
  }
  // its lower jaw is longer than the upper; the teeth stand outside like stakes. J: x, half width, rim
  const J = [[13.4, 4.4, -.9], [16, 5.9, .25], [19, 6.4, 1.25], [22, 6.0, 1.7], [24.8, 4.7, 1.5], [26.8, 2.7, 1.2], [27.6, 1.0, 1.1]];
  loft(jaw, J.map(([x, w, y]) => Array.from({ length: 9 }, (_, k) => { const a = (k / 8 * 2 - 1) * Math.PI / 2; return [x, y - 3.0 * Math.cos(a) ** .7, w * Math.sin(a)]; })), (i, k) => k < 1 || k > 6 ? blend(HIDE, SALT, .3) : tone(HIDE, i + k, .2));
  loft(jawBone, J.map(([x, w, y], i) => Array.from({ length: 7 }, (_, k) => { const s = k / 3 - 1; return [x, y - (1 - s * s) * (i < 6 ? 1.5 : .2) + .02, w * .98 * s]; })), (i, k) => i < 1 ? THROAT : k < 1 || k > 4 ? blend(HIDE, BACK, .5 + .4 * rnd(i + k)) : i < 2 ? blend(GUM, THROAT, .4) : tone(GUM, i + 9, .25));
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = 16.2 + i * 1.72, z = [5.95, 6.3, 6.35, 6.05, 5.2, 3.9, 2.1][i] * s, l = [1.4, 2.4, 1.7, 3.3, 2.0, 3.0, 1.8][(i + (s > 0 ? 0 : 3)) % 7]; spike(jawBone, [x, [.2, .8, 1.3, 1.5, 1.5, 1.3, 1.0][i], z], [x - .5, [.2, .8, 1.3, 1.5, 1.5, 1.3, 1.0][i] + .2 + l, z * .96 + .25 * s], .40, BONE); }
  // chains it has dragged since before there were ships to count, an anchor at one flank
  for (const [f, x, r] of [[ring1, 9.4, .62], [ring2, -4.5, .72]]) links(f, Array.from({ length: 23 }, (_, i) => { const a = (i / 22 * 2 - 1) * 1.95; return hide(x + Math.sin(a * 1.3) * 1.1, a, .32); }), r, RUST);
  { const o = hide(-4.7, 1.05, .55), P = (x, y) => [o[0] + x, o[1] - y * .8, o[2] + y * .58 + .1]; timber(ring2, P(0, -.6), P(0, 3), .24, RUST, 1); timber(ring2, P(-1.1, -.2), P(1.1, -.2), .17, RUST, 2); for (const s of [-1, 1]) { timber(ring2, P(0, 3), P(1.5 * s, 2.1), .22, RUST, 3 + s); ring2.push([RUST, P(1.1 * s, 1.9), P(1.9 * s, 2.5), P(1.75 * s, 1.1)]); } }
  // the masts of a galleon that broke her back on it, and what is left of her sails
  const mast = (f, x, y, z, H, lean, seed) => { const at = t => [x + lean * t, y + H * t, z + .8 * t]; tube(f, [[...at(-.05), .42], [...at(.5), .34], [...at(1), .16]], 5, (i, k) => tone(ROT, seed + i * 3 + k, .3)); for (const [t, w, d] of [[.86, 4.2, .5], [.52, 5.6, -.4]]) { const c = at(t), a = add(c, [.5, d, -w]), b = add(c, [.5, -d, w]); timber(f, a, b, .16, BLACK, seed + t * 9); const n = 6; for (let i = 0; i < n; i++) { if (rnd(seed + i * 3 + t * 7) > .72) continue; const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), l = 1.2 + 2.4 * rnd(seed * 3 + i + t * 31), v = add(p, [.5, -l, .1]), u = add(q, [.5, -l * (.6 + .5 * rnd(i + seed)), -.1]); f.push([tone(RAG, seed + i, .3), p, q, u, v], [tone(ROT, seed + i, .2), v, u, add(lerp(u, v, .4), [.2, -.8, 0])]); } } };
  mast(mastA, -9.5, 5, 0, 10.5, -2.6, 3); mast(mastB, 1.5, 6, .5, 8, 1.6, 11);
  return rig(T, rest, [{ f: flesh, bone: along, smooth: true }, { f: crust, bone: along }, { f: wood, bone: along }, { f: skull, bone: SKULL, smooth: true }, { f: roof, bone: SKULL }, { f: teeth, bone: SKULL }, { f: jaw, bone: JAW, smooth: true }, { f: jawBone, bone: JAW }, { f: ring1, bone: GIRDLE }, { f: ring2, bone: GIRDLE + 1 }, { f: mastA, bone: MASTS }, { f: mastB, bone: MASTS + 1 }]);
}
const WOODY = [.20, .125, .070];

// its tail, 44 m from the water to the flukes, lying along +x; TAIL bones bend it
export const TAIL = 12, REACH = 44;
export function tail(T) {
  const rest = Array.from({ length: TAIL }, (_, i) => [i * REACH / (TAIL - 1), 0, 0]), f = [], g = [], L = 36, N = 16, n = 10, r = t => 2.9 * (1 - t) ** .75 + .75;
  loft(f, Array.from({ length: N + 1 }, (_, i) => Array.from({ length: n }, (_, k) => { const t = i / N, a = k / n * TAU, q = r(t); return [t * L, Math.sin(a) * q * (1 + .22 * (k === 3 || k === 2)), Math.cos(a) * q * .85]; })), (i, k) => { const s = Math.sin((k + .5) / n * TAU); return s > .2 ? blend(HIDE, BACK, s * (.5 + .7 * rnd(i * 7 + k))) : blend(HIDE, SALT, .10 + .14 * rnd(i + k)); }, true);
  // the flukes: long, torn, one of them notched by a chain
  for (const s of [-1, 1]) { const P = [[33.5, 0], [36, 3.2], [39.5, 6.8], [43.8, 10.2]], Q = [[39.5, .4], [40.4, 2.6], [42, 6], [44.2, 10.4]]; loft(f, P.map((p, i) => [[p[0], .75 - i * .2, p[1] * s], [mix(p[0], Q[i][0], .5), .95 - i * .26, mix(p[1], Q[i][1], .5) * s], [Q[i][0], .1, Q[i][1] * s], [mix(p[0], Q[i][0], .5), -.75 + i * .2, mix(p[1], Q[i][1], .5) * s], [p[0], -.55 + i * .15, p[1] * s]]), (i, k) => k < 2 ? blend(HIDE, BACK, .35 + .5 * rnd(i * 3 + k + s)) : blend(HIDE, SALT, .2 + .12 * rnd(i + k)), true);
    for (let i = 0; i < 3; i++) { const z = (2.4 + i * 2.5) * s, x = 40.6 + i * .8; g.push([tone(HIDE, i, .2), [x - 1, .12, z - .9 * s], [x - .3, .12, z + .9 * s], [x + 1.6 + rnd(i + s) * 1.2, .1, z + .2 * s]]); } }
  for (let i = 0; i < 9; i++) spike(g, [3 + i * 3.4, r((3 + i * 3.4) / L) * 1.05, 0], [1.6 + i * 3.4, r((3 + i * 3.4) / L) * 1.1 + 1.5 - i * .07, 0], .55, BACK);
  links(g, Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU, q = r(.72) + .25; return [26 + Math.sin(a) * .8, Math.sin(a) * q, Math.cos(a) * q * .9]; }), .5, RUST);
  for (const x of [8.5, 15.5, 20.5]) count(g, (u, v) => { const q = r(u / L) * .87 + .1; return [u, Math.sin(.35 + v * .3) * q, Math.cos(.35 + v * .3) * q * .98]; }, x, 0, 3, 2, SALT, x > 20 ? 2 : 5);
  return rig(T, rest, [{ f, bone: x => x / REACH * (TAIL - 1), smooth: true }, { f: g, bone: x => x / REACH * (TAIL - 1) }]);
}

// ---- The tide witch ----
// her fortress: the sea came up its walls and left its marks. y = 0 is the ground in the middle of the rock; she stands at KEEP
export const KEEP = 5.2, TOWERS = [[.55, 9.2, 7.6], [2.35, 9.6, 5.2], [3.75, 9.4, 9.0], [5.35, 9.3, 4.2]];      // each tower's angle, how far out, how high
// stone by its height: weed, then the pale line the last tide left, then dry stone
const marked = (y, i) => y < -1.2 ? tone(SLIME, i, .35) : y < .4 ? tone(WRACK, i, .4) : Math.abs(y - 2.1) < .34 || Math.abs(y - 4.4) < .26 ? tone(SALT, i, .18) : tone(STONE, i, .3);
export function fortress(T) {
  const f = [], g = [], polar = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const drum = (x, z, r, R, lo, hi, n, seed, broken = 0) => { const Y = [lo, -1.2, .4, 1.76, 2.44, 4.14, 4.66, 6.4, 8].filter(y => y <= lo || y < hi - .3); Y.push(hi); loft(f, Y.map((y, i) => Array.from({ length: n }, (_, k) => { const q = mix(R, r, clamp((y - lo) / (hi - lo))), a = k / n * TAU, last = i === Y.length - 1; return [x + Math.cos(a) * q, y - (last ? broken * rnd(seed + k * 3) : 0), z + Math.sin(a) * q]; })), (i, k) => marked((Y[i] + Y[i + 1]) / 2, seed + i * 11 + k), true); return n; };
  const teeth = (x, z, r, y, n, seed) => { for (let k = 0; k < n; k++) { if (rnd(seed + k * 7) > .72) continue; const a = (k + .5) / n * TAU, c = [x + Math.cos(a) * r, y, z + Math.sin(a) * r], h = .9 + .3 * rnd(k + seed); timber(g, add(c, [0, -.4, 0]), add(c, [0, h, 0]), .55, STONE, seed + k, .5); } };
  TOWERS.forEach(([a, d, h], i) => { const [x, , z] = polar(a, d, 0), r = 2.0 + .25 * (i % 2); drum(x, z, r, r + .7, -5, h, 9, i * 31, i % 2 ? 2.2 : .3); const top = Array.from({ length: 9 }, (_, k) => [x + Math.cos(k / 9 * TAU) * r * .96, h - (i % 2 ? 2.1 : .5), z + Math.sin(k / 9 * TAU) * r * .96]); g.push([BLACK, ...top]); if (!(i % 2)) teeth(x, z, r, h, 8, i * 5); for (let k = 0; k < 3; k++) { const b = a + (k - 1) * .75, y = 1.2 + 1.6 * k % 3, p = q => [x + Math.cos(q) * (r + .45), 0, z + Math.sin(q) * (r + .45)], u = p(b - .10), v = p(b + .10); g.push([BLACK, [u[0], y, u[2]], [v[0], y, v[2]], [v[0], y + 1.2, v[2]], [u[0], y + 1.2, u[2]]]); } });
  // walls between the towers, broken down where the sea came through; the gate looks south, half full of silt
  for (let i = 0; i < 4; i++) { const A = TOWERS[i], B = TOWERS[(i + 1) % 4], a0 = A[0], a1 = B[0] + (i === 3 ? TAU : 0), n = 8, top = k => { const t = k / n; return 3.6 - (i % 2 ? 3.4 : 1.2) * Math.sin(t * Math.PI) ** 2 * (.7 + .5 * rnd(i * 9 + k)) + (k % 2 ? .4 : 0); }; for (const o of [-.55, .55]) for (let k = 0; k < n; k++) { const t = q => { const m = q / n; return [mix(a0, a1, m), mix(A[1], B[1], m) + o]; }, [a, r] = t(k), [b, q] = t(k + 1); if (i === 0 && (k === 3 || k === 4) && o > 0) { g.push([BLACK, polar(a, r, -4), polar(b, q, -4), polar(b, q, 1.4 + (k === 3 ? .5 : 0)), polar(a, r, 1.4 + (k === 4 ? .5 : 0))]); }
      const Y = [-5, -1.2, .4, 1.76, 2.44]; for (let j = 0; j < Y.length; j++) { const lo = Y[j], t0 = top(k), t1 = top(k + 1), y0 = Math.min(Y[j + 1] ?? 9, t0), y1 = Math.min(Y[j + 1] ?? 9, t1); if (y0 <= lo && y1 <= lo) break; g.push([marked((lo + (Y[j + 1] ?? 3.4)) / 2, i * 40 + k * 7 + j), polar(a, r, lo), polar(b, q, lo), polar(b, q, Math.max(lo, y1)), polar(a, r, Math.max(lo, y0))]); }
      if (o > 0) g.push([tone(STONE, i * 9 + k, .2), polar(a, r - 1.1, top(k)), polar(b, q - 1.1, top(k + 1)), polar(b, q, top(k + 1)), polar(a, r, top(k))]); } }
  // the keep, and on its south side the count of every tide that did not turn when it should
  drum(0, 0, 4.2, 5.2, -3, KEEP, 10, 77, 0); f.push([tone(STONE, 5, .1), ...Array.from({ length: 10 }, (_, k) => polar(k / 10 * TAU, 4.2, KEEP))]);
  const on = (u, v) => { const a = Math.PI / 2 - u / 4.6, y = 3.3 + v, q = mix(5.2, 4.2, (y + 3) / (KEEP + 3)) + .1; return polar(a, q, y); }; for (let i = 0; i < 5; i++) count(g, on, -4.2 + i * 2.1, .1, 1.5, 1.35, BLACK, i === 4 ? 3 : 5);
  // rubble, and the timbers of ships that came to ask her for a quiet passage
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + .3, r = 6.4 + 1.7 * rnd(i), p = polar(a, r, .1); ball(g, p, .5 + .5 * rnd(i * 3), .55, STONE, 4); } for (let i = 0; i < 7; i++) { const a = 1.05 + i * .16, p = polar(a, 11.4 + .5 * rnd(i), -3.4), q = add(p, [Math.cos(a) * .9, 4.2 + 1.4 * rnd(i * 5), Math.sin(a) * .9]); tube(g, curve([p, lerp(p, add(q, [Math.cos(a) * 1.6, -1, Math.sin(a) * 1.6]), .6), q], 3, t => .30 - .14 * t), 4, (j, k) => tone(ASH, i + j + k, .3)); }
  const R = rig(T, [[0, 0, 0]], [{ f }, { f: g }]); return R;
}
// what holds her there: four mooring chains from the towers to her waist, and the harbour bells. Bones: each chain, then each bell
export const BELLS = [[.55, 9.2, 10.4], [3.75, 9.4, 12.0], [2.35, 9.6, 6.6]];
export function fetters(T) {
  const rest = [], parts = []; for (const [a, d, h] of TOWERS) { const p = [Math.cos(a) * (d - 1.4), h - .8, Math.sin(a) * (d - 1.4)], q = [Math.cos(a) * 1.5, KEEP + 6.2, Math.sin(a) * 1.5], f = [], n = 11; links(f, Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = lerp(p, q, t); m[1] -= 5 * t * (1 - t); return m; }), .36, RUST); parts.push({ f, bone: rest.length }); rest.push(p); }
  for (const [a, d, y] of BELLS) { const x = Math.cos(a) * d, z = Math.sin(a) * d, f = [], g = []; bell(f, [x, y - 2.1, z], 1.05, 1.8, BRONZE); parts.push({ f, bone: rest.length }); rest.push([x, y, z]); for (const s of [-1, 1]) timber(g, [x, y - 3.2, z + 1.35 * s], [x, y + .2, z + 1.2 * s], .17, ROT, s); timber(g, [x, y, z - 1.6], [x, y, z + 1.6], .2, ROT, 5); parts.push({ f: g, bone: 7 }); }
  rest.push([0, 0, 0]); return rig(T, rest, parts);
}

/* Herself: no woman but what the water stands up in. A bell for a head, a yoke for a crown, arms of wrack rope, a net for sleeves. The water round her is painted by a shader, see robe.
   Bones: 0 the hem, 1 waist, 2 chest, 3 the bell, 4 its clapper; 5 to 7 and 8 to 10 the arms: upper, lower, hand; SLEEVE 6 strips to each arm, HAIR 8 strands of 3 */
export const SLEEVE = 11, HAIR = 23, STRIPS = 6, STRANDS = 8, EMBER = HAIR + 24, UPPER = 4.6, LOWER = 5.0;
export const HEAD = 13.4;
export function witch(T) {
  const rest = [[0, 0, 0], [0, 6.5, 0], [0, 10.4, 0], [0, HEAD, 0], [0, HEAD + 1.6, 0]]; for (let s = 0; s < 2; s++) rest.push([0, 0, 0], [UPPER, 0, 0], [UPPER + LOWER, 0, 0]);
  for (let i = 0; i < STRIPS * 2; i++) rest.push([0, 0, 0]); for (let i = 0; i < STRANDS * 3; i++) rest.push([0, -(i % 3) * 3, 0]); rest.push([0, HEAD, 0]);
  const parts = [], put = (f, bone, smooth) => parts.push({ f, bone, smooth }), head = [], face = [], yoke = [], chest = [], tongue = [];
  // the bell: cracked, stained by salt down one side, with two holes rusted through where something looks out
  const n = 14, prof = [[.55, 4.5], [1.35, 4.25], [1.75, 3.5], [1.9, 2.4], [2.1, 1.3], [2.65, .35], [2.9, 0]]; loft(head, prof.map(([r, y]) => Array.from({ length: n }, (_, k) => [Math.cos(k / n * TAU) * r, HEAD + y, Math.sin(k / n * TAU) * r])), (i, k) => { const r = rnd(k * 5 + i); return i === 3 && (k === 1 || k === 12 || k === 0 || k === 13) || i === 2 && (k === 1 || k === 12) ? tone(BRONZE, k, .1) : i > 4 ? tone(BRONZE, k + i, .3) : (k === 4 || k === 9) && r > .2 ? blend(BRONZE, SALT, .55) : tone(BRONZE, i * 7 + k, .28); }, true);
  loft(face, [[2.75, 0], [1.9, 1], [.1, 3.4]].map(([r, y]) => Array.from({ length: 8 }, (_, k) => [Math.cos(k / 8 * TAU) * r, HEAD + y, Math.sin(k / 8 * TAU) * r])), () => BLACK, true);
  const skin = (z, y, o = .08) => { let i = 0; while (i < prof.length - 2 && prof[i + 1][1] > y) i++; const r = mix(prof[i][0], prof[i + 1][0], clamp((prof[i][1] - y) / (prof[i][1] - prof[i + 1][1]))) + o; return [Math.sqrt(Math.max(.01, r * r - z * z)), HEAD + y, z]; };
  const EYE = [.86, .82, .70, 1.2]; for (const s of [-1, 1]) { face.push([BLACK, ...[[.22, 1.75], [.60, 1.35], [1.35, 1.65], [1.62, 2.35], [.9, 2.35]].map(([z, y]) => skin(z * s, y))], [EYE, ...[[.52, 1.72], [.86, 1.58], [1.22, 1.86], [.9, 2.02]].map(([z, y]) => skin(z * s, y, .16))]); }
  face.push([BLACK, skin(.05, 0), skin(.42, 0), skin(.20, .8), skin(.02, 1.1)], [BLACK, skin(-.05, 1.0), skin(.20, .8), skin(-.2, 1.5), skin(-.34, 1.42)], [BLACK, skin(1.3, 2.3), skin(1.5, 2.3), skin(1.05, 3.3), skin(.98, 3.2)]);      // the crack that spoiled its note
  // the headstock it hung from: a beam with its iron, and two small bells that still have their rope
  timber(yoke, [0, HEAD + 5.0, -3.9], [0, HEAD + 5.3, 3.6], .46, ROT, 3, .40); for (const z of [-.8, .8]) timber(yoke, [0, HEAD + 4, z * .7], [0, HEAD + 5.7, z], .16, IRON, z); for (const [z, y, r] of [[-3.3, 3.4, .62], [3.1, 3.2, .74]]) { timber(yoke, [0, HEAD + 5, z], [0, HEAD + y + r * 1.6, z], .07, RAG, z); bell(yoke, [0, HEAD + y, z], r, r * 1.7, BRONZE, 6); }
  for (let i = 0; i < 5; i++) { const z = -2.9 + i * 1.35 + .3 * rnd(i); if (Math.abs(z) < .6) continue; yoke.push([tone(WRACK, i, .3), [.3, HEAD + 5.4, z - .3], [.3, HEAD + 5.4, z + .3], [.55, HEAD + 3.9 - rnd(i), z + .15]]); }
  timber(tongue, [0, HEAD + 1.8, 0], [0, HEAD - .5, 0], .14, IRON, 1); ball(tongue, [0, HEAD - .8, 0], .50, .55, IRON);
  // while she casts, embers stand where the pale light was, and in the clapper
  const ember = [], HOT = [1, .17, .022, 1.7]; for (const s of [-1, 1]) ember.push([HOT, ...[[.30, 1.74], [.62, 1.42], [1.32, 1.70], [1.58, 2.32], [.92, 2.24]].map(([z, y]) => skin(z * s, y, .20))]); ball(ember, [0, HEAD - .8, 0], .62, .7, HOT);
  // shoulders: a collar of wrack and mooring chain, floats and one net
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, w = .55, r = 1.2, R = 2.3 + .5 * rnd(i), y = 12.9, l = 1.8 + 1.9 * rnd(i * 3), c = Math.cos(a), s = Math.sin(a); chest.push([tone(i % 3 ? WRACK : SLIME, i, .35), [c * r + s * w, y, s * r - c * w], [c * r - s * w, y, s * r + c * w], [c * R - s * w * .8, y - 1, s * R * 1.15 + c * w * .8], [c * R + s * w * .8, y - 1, s * R * 1.15 - c * w * .8]], [tone(WRACK, i + 40, .35), [c * R + s * w * .8, y - 1, s * R * 1.15 - c * w * .8], [c * R - s * w * .8, y - 1, s * R * 1.15 + c * w * .8], [c * R * 1.02, y - 1 - l, s * R * 1.12]]); }
  links(chest, Array.from({ length: 19 }, (_, i) => { const a = i / 18 * TAU; return [Math.cos(a) * 2.7, 11.9 - .5 * Math.cos(a), Math.sin(a) * 3.1]; }), .34, RUST); for (const [a, c] of [[.5, SALT], [-.35, RUST], [1.6, SALT], [3.4, RUST]]) ball(chest, [Math.cos(a) * 2.8, 11.1, Math.sin(a) * 3.1], .42, .42, c, 6);
  const belt = []; links(belt, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [Math.cos(a) * 2.95, 6.5 - .4 * Math.cos(a), Math.sin(a) * 2.95]; }), .40, RUST);
  put(head, 3); put(face, 3); put(yoke, 3); put(tongue, 4); put(ember, EMBER); put(chest, 2); put(belt, 1);
  // the arms: rope laid from three strands of wrack, a hand of ribs
  for (let s = 0; s < 2; s++) {
    const f = [], h = [], b = 5 + s * 3; for (let k = 0; k < 3; k++) tube(f, Array.from({ length: 13 }, (_, i) => { const x = i / 12 * (UPPER + LOWER), a = x * 1.15 + k * TAU / 3, r = .46 - .022 * x; return [x, Math.cos(a) * r, Math.sin(a) * r, .44 - .02 * x]; }), 5, (i, j) => tone([ASH, WRACK, RAG][k], i * 5 + j + k, .3));
    for (let k = 0; k < 4; k++) { const z = (k - 1.5) * .42, x = UPPER + LOWER - .2, l = [2.3, 2.9, 2.7, 2.0][k]; tube(h, [[x, 0, z * .6, .26], [x + l * .45, .30, z * 1.7, .20], [x + l * .8, .05, z * 2.3, .14], [x + l, -.55, z * 2.5, .02]], 4, (i, j) => tone(BONE, i + j + k * 3, .25)); } spike(h, [UPPER + LOWER, 0, .3], [UPPER + LOWER + 1.2, -.3, 1.7], .22, BONE);
    put(f, (x => x < UPPER - .8 ? b : x > UPPER + .8 ? b + 1 : b + (x - UPPER + .8) / 1.6), true); put(h, b + 2);
  }
  // sleeves: strips of net that hang straight down whatever the arm does, a small bell in every second one. Then her hair, long wrack from under the bell
  for (let i = 0; i < STRIPS * 2; i++) { const f = [], k = i % STRIPS, l = [2.4, 3.6, 5.2, 6.4, 5.4, 3.4][k], w = .78; for (let j = 0; j < 4; j++) { const y = -l * j / 4, Y = -l * (j + 1) / 4, q = j === 3 ? .25 : 1; f.push([tone(k % 3 === 1 ? SLIME : k % 3 ? WRACK : ROT, i + j * .1, .22), [-w, y, 0], [w, y, 0], [w * q, Y - .3 * rnd(i + j), .1 * j], [-w * q, Y, .1 * j]]); } if (k % 2) bell(f, [0, -l - 1, .2], .42, .8, BRONZE, 5); put(f, SLEEVE + i); }
  for (let i = 0; i < STRANDS; i++) { const f = [], w = .62, c = i % 3 ? WRACK : SLIME; for (let j = 0; j < 8; j++) { const y = -j * 1.1, Y = y - 1.1, q = 1 - (j + 1) / 9, p = 1 - j / 9; f.push([tone(c, i * 9 + j, .35), [0, y, -w * p], [0, y, w * p], [.1, Y, w * q], [.1, Y, -w * q]]); if (j % 3 === 1) ball(f, [.25, y, w * p * (j % 2 ? 1 : -1)], .28, .3, tone(BRONZE, i + j, .2), 5); } const b = HAIR + i * 3; put(f, (_, y) => Math.min(b + 2, b - y / 3)); }
  return rig(T, rest, parts);
}
// the water she stands in: it runs up her instead of down. Same first bones as hers
export function robe(T) {
  const P = [[7.4, -6], [6.2, -3], [5.3, -.2], [4.6, 1.2], [3.8, 3], [3.15, 5], [2.75, 6.6], [2.7, 8.4], [2.9, 10.4], [2.3, 12], [1.2, 13.2]], n = 20, f = loft([], P.map(([r, y], i) => Array.from({ length: n }, (_, k) => { const a = -k / n * TAU, fold = i < 6 ? 1 + .07 * Math.sin(a * 5 + y * .6) : 1; return [Math.cos(a) * r * fold, y, Math.sin(a) * r * fold]; })), () => [1, 1, 1], true);
  return rig(T, [[0, 0, 0], [0, 6.5, 0], [0, 10.4, 0]], [{ f, bone: (_, y) => y < 6.5 ? clamp(y / 6.5) : 1 + clamp((y - 6.5) / 3.9), smooth: true }]);
}
