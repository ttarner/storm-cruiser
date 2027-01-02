// Paints what the hand and the eye find at sea: the helm, its knot, the rims, the boards. Writes game/hud/*.webp.
//   node tools/hud.js            paint them all, about ten seconds
//   node tools/hud.js sheet      also tools/out/hud-sheet.png, everything on one picture
// They are made like the sea itself: shapes with a height, one lamp from above and a little to the left, two tones with a warm edge between them, and then the same brush that goes over the whole game (wgsl-brush in index.html).
// Change the shapes here, never the pictures. Rope stands for the hand: whatever can be taken hold of is bound with it, whatever is only read is bare wood.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'game/hud'), S = 3, TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
// noise; wrap: how many cells until it repeats along x
const noise = (x, y, wrap = 0) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p, q) => hash(wrap ? ((p % wrap) + wrap) % wrap : p, q); return mix(mix(h(i, j), h(i + 1, j), a), mix(h(i, j + 1), h(i + 1, j + 1), a), b); };
const cloud = (x, y, w = 0) => noise(x, y, w) * .55 + noise(x * 2 + 5, y * 2, w * 2) * .3 + noise(x * 4, y * 4 + 9, w * 4) * .15;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const WOOD = { dark: hex('#36281d'), mid: hex('#675039'), pale: hex('#927a58') }, TAR = [hex('#10191c'), hex('#1b272a')], ROPE = [hex('#665741'), hex('#bda981')], IRON = [hex('#23282a'), hex('#4b5250')], GREEN = [hex('#0b352b'), hex('#1f6e53')];

// timber: u runs along the grain, v across it, in px
const wood = (u, v, seed, wrap = 0) => { const w = cloud(u * .035 * (wrap ? 1 : 1), v * .16 + seed, 0), fibre = noise(u * .07 + seed * 3, v * 1.15 + w * 5), crack = step(.90, .97, noise(u * .045 + seed, v * .95 + 40)); return { c: blend(blend(WOOD.dark, WOOD.mid, step(.15, .75, fibre * .6 + w * .5)), WOOD.pale, step(.62, .95, w * .6 + fibre * .45) * .7), cut: crack * .7 + (fibre - .5) * .22 }; };
// a rope seen from the side: s along it, d across it from -1 to 1, R its half width in px, lay px to one turn of a strand
const rope = (s, d, R, lay, seed = 0) => { const f = s / lay + d * .55, k = f - Math.floor(f), ridge = Math.sqrt(Math.max(0, 1 - (k * 2 - 1) ** 2)), yarn = noise(s * 1.3 + d * 6, d * 5 + seed); return { h: Math.sqrt(Math.max(0, 1 - d * d)) * R * (.72 + .28 * ridge), c: blend(ROPE[0], ROPE[1], clamp(ridge * .75 + yarn * .4 - .12)) }; };

/* the pieces: (x, y) in px from the middle -> { h height, c colour, a cover }, or nothing */
const none = { h: 0, c: [0, 0, 0], a: 0 };
const put = (...l) => { let best = none; for (const p of l) if (p && p.a > 0 && (p.h > best.h || best.a === 0)) best = p; return best; };
const profile = (r, pts) => { for (let i = 1; i < pts.length; i++) if (r <= pts[i][0]) { const [a, A] = pts[i - 1], [b, B] = pts[i]; return mix(A, B, step(a, b, r)); } return 0; };
// one spoke as it comes off the lathe: thin at the boss, a belly, a neck, and outside the rim a grip worn pale
const SPOKE = [[10, 3.4], [17, 3.2], [20, 4.3], [21.5, 2.3], [31, 4.6], [39, 2.6], [41, 3.9], [43, 2.9], [58, 3.2], [60.5, 2.2], [66, 4.3], [70, 3.5], [72.6, 1.9], [73.4, 0]];
function spoke(x, y, i) {
  const q = i * TAU / 8 - Math.PI / 2, u = x * Math.cos(q) + y * Math.sin(q), v = -x * Math.sin(q) + y * Math.cos(q); if (u < 9 || u > 73.4) return null; const w = profile(u, SPOKE), king = i === 0;
  if (king && u > 60.5 && u < 71) { const W = 4.9; if (Math.abs(v) > W) return null; const k = (u - 60.5) / 2.1 + v * .05, t = (k - Math.floor(k)) * 2 - 1, r = rope(v * 1.2 + Math.floor(k) * 3, t, 1.2, 2.6, i); return { h: 9 + Math.sqrt(1 - (v / W) ** 2) * 3.2 + r.h, c: r.c, a: 1 }; }      // the king spoke, bound so that a hand finds it in the dark: up when the rudder is amidships
  if (Math.abs(v) >= w) return null; const g = wood(u + i * 60, v, i * 7.3), worn = step(60, 66, u); return { h: 6 + Math.sqrt(1 - (v / w) ** 2) * w * .95 + g.cut * .5, c: blend(g.c, WOOD.pale, worn * .55), a: 1 };
}
function wheel(x, y) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), l = []; for (let i = 0; i < 8; i++) l.push(spoke(x, y, i));
  const wob = (cloud(a * 4 + 20, 3) - .5) * .9, In = 46.2 + wob, Ex = 58.6 + wob; if (r > In && r < Ex) {
    const t = (r - In) / (Ex - In), seg = Math.floor((a / TAU + 1) * 8 + .5), off = ((a / TAU + 1) * 8 + .5) % 1, joint = Math.min(off, 1 - off) * TAU / 8 * r + (t - .5) * 0, g = wood(a * r, r + seg * 31, seg * 5.1); let h = 9 + 3.4 * Math.sqrt(Math.max(0, 1 - Math.abs(t * 2 - 1) ** 2.6)) - 1.1 * Math.exp(-(((t - .27) * 12.4) ** 2) * 1.6) + g.cut * .8 - 2.2 * Math.exp(-(joint ** 2) * 2.2), c = blend(g.c, WOOD.dark, hash(seg, 2) * .28);
    l.push({ h, c: blend(c, hex('#140c07'), Math.exp(-(joint ** 2) * 3) * .8), a: 1 });
    const A = 2.02, d = (a - A) * r; if (Math.abs(d) < 8.4) { const k = d / 2.4 + 20 + t * .25, q = (k - Math.floor(k)) * 2 - 1, p = rope(r * 1.1 + Math.floor(k) * 2, q, 1.3, 2.9, 3); l.push({ h: 12.2 + 1.6 * Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)) + p.h, c: blend(p.c, ROPE[0], .25), a: 1 }); }      // the rim has split once and was lashed
  } else if (r >= Ex && r < Ex + 1.1 || r <= In && r > In - 1.1) { const d = (a - 2.02) * r; if (Math.abs(d) < 8) l.push({ h: 10.5, c: ROPE[0], a: 1 }); }
  if (r < 19) { const g = wood(x, y, 50), nail = Math.min(...[0, 1, 2, 3].map(i => Math.hypot(x - 12.5 * Math.cos(i * TAU / 4 + .6), y - 12.5 * Math.sin(i * TAU / 4 + .6)))); l.push(r > 9 && r < 16 ? { h: 12 + (cloud(x * .3, y * .3) - .5) * .9 + (nail < 1.7 ? 1.3 - nail * .4 : 0), c: blend(blend(IRON[0], IRON[1], cloud(x * .22 + 3, y * .22)), hex('#6b3d22'), step(.55, .8, cloud(x * .16 + 30, y * .2)) * .65), a: 1 } : { h: 11 + g.cut, c: Math.max(Math.abs(x), Math.abs(y)) < 5 ? blend(WOOD.dark, hex('#0c0805'), .5) : g.c, a: 1 }); }
  return put(...l) || none;
}
// a monkey's fist: a ball of three bands of cord, each laid across the last. It is what a hand closes on
function knot(x, y) {
  const R = 28.4, r = Math.hypot(x, y); if (r >= R) return none; let X = x / R, Y = y / R, Z = Math.sqrt(1 - X * X - Y * Y); const turn = (a, b, q) => [a * Math.cos(q) - b * Math.sin(q), a * Math.sin(q) + b * Math.cos(q)];
  const z0 = Z; [X, Y] = turn(X, Y, -.42); [Y, Z] = turn(Y, Z, -.46); [X, Z] = turn(X, Z, .5); const A = [X, Y, Z].map(Math.abs), m = A.indexOf(Math.max(...A)), u = [X, Y, Z]; const across = [u[1], u[2], u[0]][m] / A[m], along = [u[2], u[0], u[1]][m] / A[m];
  const s = Math.atan(across) / (Math.PI / 4), k = (s + 1) * 2, n = Math.min(3, Math.floor(k)), d = (k - n) * 2 - 1, p = rope(Math.atan(along) * 24 + n * 2.3 + m * 5, d, 3.1, 5.2, m * 4 + n), end = step(1, .82, Math.abs(along)), edge = Math.max(0, 1 - Math.abs(s));
  return { h: z0 * R * .62 + p.h * (.45 + .55 * end) + 1.5 * Math.min(1, edge * 5) - (1 - end) * 1.2, c: blend(blend(ROPE[0], p.c, .35 + .65 * end), hex('#33251a'), (1 - Math.min(1, z0 * 1.7)) * .5 + step(.5, .8, cloud(x * .07 + 4, y * .07 + m)) * .28), a: 1 };
}
// a round rim, 88 px over all. hold: bound with rope
const rim = (hold, lit) => (x, y) => {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), wob = (cloud(a * 3.2 + 20, 7) - .5) * .9, Ex = 43.2 + (hold ? 0 : wob), In = 35.4; if (r >= Ex) return none;
  if (hold && r > 38.3) { const d = (r - 40.75) / 2.45, n = 46, p = rope(a / TAU * n * 5.2, d, 2.45, 5.2, 2); return { h: 5 + p.h * 1.25, c: blend(p.c, ROPE[0], .18 + .5 * step(.5, .75, cloud(a * 1.4 + 9, 2))), a: 1 }; }
  if (r > In) { const w = (hold ? 38.3 : Ex) - In, t = (r - In) / w, g = wood(a * 40, r * 1.15, hold ? 12 : 31); return { h: 4 + 3 * Math.sqrt(Math.max(0, 1 - Math.abs(t * 2 - 1) ** 2.4)) + g.cut * .9, c: g.c, a: 1 }; }
  const n = cloud(x * .055 + 3, y * .08 + 1), e = step(18, In, r); return { h: 0, c: lit ? blend(blend(GREEN[1], GREEN[0], clamp(e * .75 + (n - .5) * 1.3 + .12)), hex('#04150f'), step(29, In, r) * .55) : blend(blend(TAR[0], TAR[1], n), hex('#05090b'), step(27, In, r) * .6), a: lit ? 1 : .93 };
};
// the edge of a board, cut in nine: corners 16 px, the lengths between them repeat after 96
const SIZE = 128, board = (x, y) => {
  const px = x + SIZE / 2, py = y + SIZE / 2, e = Math.min(px, SIZE - px, py, SIZE - py) , up = Math.min(py, SIZE - py) <= Math.min(px, SIZE - px), s = up ? px : py, lap = (((s - 16) % 96) + 96) % 96, side = up ? (py < 64 ? 0 : 1) : (px < 64 ? 2 : 3);
  const rough = s > 16 && s < 112 ? (noise(lap / 8, side * 9, 12) * .7 + noise(lap / 3, side * 9 + 4, 32) * .5 - .55) * 1.3 * step(0, 6, Math.min(s - 16, 112 - s)) : 0, cut = Math.max(0, 7 - Math.min(px, SIZE - px) - Math.min(py, SIZE - py)) * .7, d = e - .9 - cut - Math.max(0, rough); if (d < 0) return none;
  const fibre = noise(lap / 12, e * 1.5 + side * 20, 8) * .6 + noise(lap / 4, e * 2 + side * 20 + 7, 24) * .4, t = d / 4.2; if (t < 1) return { h: 2 + 2.6 * Math.sqrt(Math.max(0, 1 - Math.abs(t * 2 - 1) ** 2.2)) + (fibre - .5) * 1.1, c: blend(WOOD.dark, blend(WOOD.mid, WOOD.pale, fibre * .6), step(.2, .8, fibre)), a: 1 };
  return { h: 0, c: blend(blend(TAR[0], TAR[1], .3), hex('#05090b'), step(11, 4, d) * .7), a: .95 * step(15.5, 11.5, e) };
};
// two boards to lay behind words, never stretched: 192 by 64, meeting themselves at every side
const slab = (tar) => (x, y) => { const px = x + 96, py = y + 32, w = cloud(px / 24, py / 16 + (tar ? 0 : 50), 8), wrapY = (f) => mix(f(py), f(py - 64), step(44, 64, py)), fibre = wrapY(q => noise(px / 16, q * .9 + (tar ? 0 : 70), 12)), seam = Math.exp(-(((py - 31 - noise(px / 24, 3, 8) * 2)) ** 2) * 1.2) * (tar ? 1 : 0); return { h: (fibre - .5) * (tar ? 1.1 : .55) - seam * 1.3, c: tar ? blend(blend(TAR[0], TAR[1], clamp(fibre * .7 + w * .4 - .1)), hex('#05090b'), seam * .6) : blend(hex('#4c3c2b'), hex('#665039'), clamp(fibre * .75 + .1)), a: tar ? .95 : 1 }; };

// the strip a note is scratched into, cut in nine: sawn on the left, broken along the grain on the right, its long sides uneven and repeating after 96
const PL = [132, 64], strip = (x, y) => {
  const px = x + PL[0] / 2, py = y + PL[1] / 2, lap = (((px - 12) % 96) + 96) % 96, up = Math.min(py, PL[1] - py), mid = px > 12 && px < 108 ? 1 : 0, rough = .5 + noise(mid ? lap / 6 : 0, py < 32 ? 1 : 30, 16) * 1.5, tooth = PL[0] - 2 - 17 * Math.abs(noise(py * .34, 5) * .75 + noise(py * 1.1, 8) * .4 - .1), saw = 1.2 + noise(py * .5, 60) * 1.1; if (up < rough || px < saw || px > tooth) return none;
  const fibre = noise(px / 16, py * .9 + 70, 0), lip = step(3.4, 0, up - rough) * (py < 32 ? 1 : -1); return { h: (fibre - .5) * .7 + Math.min(1, (up - rough) / 1.5) * 1.5 + Math.min(1, (px - saw) / 1.5) + Math.min(1, (tooth - px) / 2), c: blend(blend(hex('#4c3c2b'), hex('#665039'), clamp(fibre * .75 + .1)), WOOD.pale, Math.max(0, lip) * .5 + step(7, 0, tooth - px) * .5), a: px > 8 && px < 114 && up > 5 ? Math.max(step(8, 5, up), step(11.5, 8, px)) : 1 };
};
// the line a note hangs by, and the binding that holds the chart to its board
const cord = (x, y) => { const d = x / 2.4; if (Math.abs(d) >= 1) return none; return { ...rope(y + 20, d, 2.4, 6), a: 1 }; };
const lash = (x, y) => { const s = (x - y) / Math.SQRT2, d = (x + y) / Math.SQRT2; if (Math.abs(s) > 12.5 - Math.abs(d) * .12 || Math.abs(d) > 7.6) return none; const k = (d + 7.6) / 3.04, q = (k - Math.floor(k)) * 2 - 1, p = rope(s + Math.floor(k) * 2, q, 1.6, 3.6, 4); return { h: 3 + Math.sqrt(Math.max(0, 1 - (s / 13.5) ** 2)) * 4 + p.h * 1.3, c: p.c, a: 1 }; };
// paint laid on by hand, only as a mask: a stroke with a dry end, and a ring whose two edges wander. mid and half in px of an 88 px picture
const dry = (x, y) => { const px = x + 130, py = y + 6, streak = noise(px * .03, py * 1.6 + 3) * .7 + noise(px * .15, py * 2.5) * .3, end = 252 - 26 * noise(py * .9, 11), a = step(.6, 1.4, 6 - Math.abs(y) - noise(px * .09, y < 0 ? 2 : 7) * 1.8) * step(end, end - 3, px) * (px > 190 ? step((px - 190) / 62 * .62 - .1, (px - 190) / 62 * .62 + .05, streak) : step(.02, .2, streak)); return { h: 0, c: [1, 1, 1], a }; };
const band = (mid, half) => (x, y) => { const r = Math.hypot(x, y), q = (Math.atan2(y, x) / TAU + 1) * 24, w = half - noise(q * 1.5, r < mid ? 3 : 9, 36) * half * .55, streak = noise(q * .5, (r - mid) * 1.7 + 30, 12); return { h: 0, c: [1, 1, 1], a: step(.35, -.35, Math.abs(r - mid) - w) * mix(.45, 1, step(.16, .34, streak)) }; };

const PIECES = { wheel: [148, 148, wheel], knot: [60, 60, knot], rim: [88, 88, rim(false)], grip: [88, 88, rim(true)], ready: [88, 88, rim(true, true)], board: [SIZE, SIZE, board], tar: [192, 64, slab(true), true], bare: [192, 64, slab(false), true], strip: [...PL, strip], cord: [6, 24, cord, true], lash: [30, 30, lash], dry: [260, 12, dry], ring: [88, 88, band(37.1, 2.6)], pull: [148, 148, band(45, 2.4)] };

function paint([w, h, at, tile]) {
  const W = w * S, H = h * S, N = W * H, hi = new Float32Array(N), al = new Float32Array(N), col = new Float32Array(N * 3), i2 = tile ? (x, y) => ((y + H) % H) * W + (x + W) % W : (x, y) => clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, p = at((x + .5) / S - w / 2, (y + .5) / S - h / 2); hi[i] = p.h; al[i] = p.a; col.set(p.c, i * 3); }
  // what stands near and higher keeps the lamp off
  const soft = (a, R) => { let b = a; for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -R; k <= R; k++) s += b[i2(x + dx * k, y + dy * k)]; o[y * W + x] = s / (2 * R + 1); } b = o; } return b; }, wide = soft(hi, 6), L = [-.38, -.72, .58], out = new Float32Array(N * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, gx = (hi[i2(x + 1, y)] - hi[i2(x - 1, y)]) * S / 2, gy = (hi[i2(x, y + 1)] - hi[i2(x, y - 1)]) * S / 2, l = 1 / Math.hypot(gx, gy, 1), key0 = (-gx * L[0] - gy * L[1] + L[2]) * l; let shade = 0; for (let k = 2; k <= 14; k += 2) shade = Math.max(shade, hi[i2(x - Math.round(k * .47), y - Math.round(k * .88))] - hi[i] - k / S * .9);
    const X = x / S, Y = y / S, key = step(.30, .78, key0 + (cloud(X * .3, Y * .3) - .5) * .30) * (1 - .75 * step(.2, 1.8, shade)), ao = clamp(1 - Math.max(0, wide[i] - hi[i]) * .13, .35, 1), edge = Math.max(0, 1 - Math.abs(key - .5) * 2.2);
    for (let c = 0; c < 3; c++) { const cool = [.34, .34, .44][c], warm = [1.38, 1.26, 1.06][c]; out[i * 4 + c] = clamp(col[i * 3 + c] * (mix(cool, warm, key) + [.13, .05, 0][c] * edge) * ao) * al[i]; } out[i * 4 + 3] = al[i];
  }
  // the brush: of four neighbouring patches the calmest one
  const done = new Uint8ClampedArray(N * 4), R = 3; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let low = 1e9, best = null; for (let q = 0; q < 4; q++) { const sx = q & 1 ? 1 : -1, sy = q > 1 ? 1 : -1, m = [0, 0, 0, 0]; let a = 0, b = 0; for (let j = 0; j <= R; j++) for (let k = 0; k <= R; k++) { const o = i2(x + sx * k, y + sy * j) * 4, g = out[o] * .3 + out[o + 1] * .55 + out[o + 2] * .15 + out[o + 3] * .25; for (let c = 0; c < 4; c++) m[c] += out[o + c]; a += g; b += g * g; } const n = (R + 1) ** 2, v = b / n - (a / n) ** 2; if (v < low) { low = v; best = m.map(t => t / n); } }
    const i = (y * W + x) * 4, o = [0, 1, 2, 3].map(c => mix(out[i + c], best[c], .85)), A = o[3]; for (let c = 0; c < 3; c++) done[i + c] = A > .004 ? 255 * o[c] / A : 0; done[i + 3] = 255 * A;
  }
  return { W, H, data: Buffer.from(done.buffer).toString('base64') };
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const only = process.argv.slice(2).filter(a => PIECES[a]), browser = await chromium.launch(), p = await browser.newPage({ viewport: { width: 1000, height: 560 }, deviceScaleFactor: 2 }); let all = 0;
  for (const [name, piece] of Object.entries(PIECES)) {
    if (only.length && !only.includes(name)) continue; const url = await p.evaluate(({ W, H, data }) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const b = atob(data), a = new Uint8ClampedArray(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); c.getContext('2d').putImageData(new ImageData(a, W, H), 0, 0); return c.toDataURL('image/webp', .86); }, paint(piece));
    const f = Buffer.from(url.split(',')[1], 'base64'); all += f.length; fs.writeFileSync(path.join(OUT, name + '.webp'), f); console.log(name.padEnd(6), (f.length / 1000).toFixed(1) + ' kB');
  }
  console.log('all', (all / 1000).toFixed(0) + ' kB');
  if (process.argv.includes('sheet')) { const pic = n => 'data:image/webp;base64,' + fs.readFileSync(path.join(OUT, n + '.webp')).toString('base64'); await p.setContent(`<body style="margin:0;padding:20px;background:#0f4652;display:flex;flex-wrap:wrap;gap:20px;align-items:center">${Object.entries(PIECES).map(([n, [w, h]]) => `<img src="${pic(n)}" width="${w * 2}" height="${h * 2}">`).join('')}`); await p.waitForTimeout(200); fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true }); await p.screenshot({ path: path.join(__dirname, 'out/hud-sheet.png'), fullPage: true }); }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
