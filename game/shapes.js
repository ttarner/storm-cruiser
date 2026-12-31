// The enemies' bodies, built once as plain geometry. A face is [[r, g, b, light], corner, corner, corner, ...]; light makes it shine by itself. +x is ahead, +y up, +z starboard.
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const rnd = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

// A fifth number in a face's colour marks a part that only some of them have, see pick in fleet.js.
// smooth: corners that touch share one normal, for flesh and water; without it every face stays flat, for wood
export function facets(T, faces, smooth) {
  const pos = [], nor = [], col = [], glow = [], pick = [], at = new Map(), key = p => p.map(v => Math.round(v * 200)).join();
  for (const [c, ...v] of faces) {
    const [a, b, d] = v, u = b.map((k, i) => k - a[i]), w = d.map((k, i) => k - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
    for (let i = 1; i < v.length - 1; i++) for (const k of [a, v[i], v[i + 1]]) {
      pos.push(...k); nor.push(n[0] / l, n[1] / l, n[2] / l); col.push(c[0], c[1], c[2]); glow.push(c[3] || 0); pick.push(c[4] || 0);
      if (smooth) { const s = at.get(key(k)) || [0, 0, 0]; for (let j = 0; j < 3; j++) s[j] += n[j]; at.set(key(k), s); }
    }
  }
  if (smooth) for (let i = 0; i < pos.length; i += 3) { const s = at.get(key(pos.slice(i, i + 3))), l = Math.hypot(...s) || 1; for (let j = 0; j < 3; j++) nor[i + j] = s[j] / l; }
  const g = new T.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['glow', glow, 1], ...(pick.some(k => k) ? [['pick', pick, 1]] : [])]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(v), n)); return g;
}

// a tube along points [x, y, z, radius], with a colour for every side and step
function tube(f, P, n, color) {
  const rings = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; for (let k = 0; k < 3; k++) d[k] /= l;
    let s = Math.abs(d[1]) > .98 && !i ? [0, 0, 1] : null; const r = Math.hypot(P[P.length - 1][0] - P[0][0], P[P.length - 1][2] - P[0][2]) || 1; s ??= [-(P[P.length - 1][2] - P[0][2]) / r, 0, (P[P.length - 1][0] - P[0][0]) / r];
    const u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
    return Array.from({ length: n }, (_, k) => { const t = k / n * TAU, c = Math.cos(t) * p[3], q = Math.sin(t) * p[3]; return [p[0] + u[0] * c + s[0] * q, p[1] + u[1] * c + s[1] * q, p[2] + u[2] * c + s[2] * q]; });
  });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) f.push([color(i, k), rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]]);
}

// a damned longboat: black rotten planks with fire inside, a horned beast at the bow, a torn blood-red sail with a count daubed on it
export function longboat(T) {
  const f = [], n = 10, black = [.030, .022, .026], rot = [.075, .045, .038], bone = [.62, .54, .40], fire = [1, .20, .035, 1.5], iron = [.10, .09, .10];
  const X = i => -3.8 + 7.6 * i / n, beam = x => 1.18 * Math.sqrt(Math.max(0, 1 - Math.abs(x / 3.95) ** 2.6)), rail = x => .72 + 1.25 * Math.abs(x / 3.8) ** 3;
  const at = (x, v, s) => [x, mix(-.45, rail(x), v), beam(x) * (.35 + .65 * Math.sqrt(v)) * s];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) { const gap = j === 1 && rnd(i * 3 + s) > .45 ? .06 : 0; f.push([(i + j) % 2 ? black : rot, at(X(i), j / 3 + gap, s), at(X(i + 1), j / 3 + gap, s), at(X(i + 1), (j + 1) / 3, s), at(X(i), (j + 1) / 3, s)]); if (gap) f.push([fire, at(X(i), j / 3, s), at(X(i + 1), j / 3, s), at(X(i + 1), j / 3 + gap, s), at(X(i), j / 3 + gap, s)]); }
    const lip = (x, o) => { const p = at(x, 1, s); return [p[0], p[1] + .1, p[2] + o * s]; }; f.push([rot, lip(X(i), .1), lip(X(i + 1), .1), lip(X(i + 1), -.22), lip(X(i), -.22)]);
    const bed = x => [x, .25, beam(x) * .82 * s]; f.push([i > 2 && i < 7 ? [.85, .085, .012, 1.0] : [.30, .025, .006, .6], [X(i), .2, 0], [X(i + 1), .2, 0], bed(X(i + 1)), bed(X(i))]);
  }
  for (let i = 0; i < 5; i++) { const x = -2.5 + i * 1.2, w = beam(x) * .95; f.push([black, [x - .13, .62, -w], [x + .13, .62, -w], [x + .13, .62, w], [x - .13, .62, w]]); }        // thwarts, dark across the fire
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {                                                                                                              // shields on the rail, and broken oars
    const x = -2.2 + i * 1.25, z = (beam(x) + .1) * s, y = rail(x) - .12, c = i % 2 ? bone : [.30, .02, .02], ring = r => Array.from({ length: 7 }, (_, k) => [x + Math.cos(k / 7 * TAU) * r, y + Math.sin(k / 7 * TAU) * r, z + (r < .2 ? .14 : 0) * s]);
    f.push([c, ...ring(.42)], [iron, ...ring(.15)]); const l = 1.2 + rnd(i + s * 9) * 1.1; f.push([rot, [x + .5, .7, z], [x + .62, .7, z], [x + .25, -.1, z + l * s], [x + .05, -.1, z + l * s]]);
  }
  // bow: a neck that rises and bends forward, with jaws, horns and burning eyes; stern: a curled tail
  tube(f, [[3.3, .9, 0, .36], [3.95, 1.75, 0, .32], [4.15, 2.6, 0, .28], [4.25, 3.2, 0, .3], [4.6, 3.5, 0, .3], [5.35, 3.25, 0, .1]], 5, (i, k) => i > 2 ? bone : k % 2 ? black : rot);
  f.push([bone, [4.5, 3.15, -.16], [5.2, 2.75, 0], [4.5, 3.15, .16], [4.35, 2.95, 0]]);
  for (const s of [-1, 1]) { f.push([bone, [4.2, 3.6, .15 * s], [4.45, 3.65, .3 * s], [3.75, 4.55, .85 * s]], [bone, [4.2, 3.6, .15 * s], [4.25, 3.4, .3 * s], [3.75, 4.55, .85 * s]]); f.push([[1, .28, .04, 3], [4.62, 3.62, .24 * s], [4.9, 3.5, .2 * s], [4.7, 3.42, .27 * s]]); }
  tube(f, [[-3.4, 1.1, 0, .3], [-4.05, 2, 0, .26], [-4.1, 2.9, 0, .2], [-3.6, 3.4, 0, .14], [-3.15, 3.15, 0, .04]], 5, (i, k) => k % 2 ? black : rot);
  // mast, yard and a sail that hangs in strips
  tube(f, [[0, .2, 0, .13], [0, 5.9, 0, .08]], 4, () => black); f.push([black, [-.02, 5.55, -2.5], [.2, 5.55, -2.5], [.2, 5.25, 2.5], [-.02, 5.25, 2.5]]);
  const cols = 10, rows = 6, foot = c => .35 + 1.25 * rnd(c * 5 + 2), S = (c, r) => { const z = mix(-2.25, 2.25, c / cols), v = r / rows, low = 1.5 + (foot(Math.min(c, cols - 1)) + foot(Math.max(c - 1, 0))) * .35 * (c % 2 ? .3 : 1.2), y = mix(5.42 - z * .06, low, v); return [.12 + 1.0 * Math.sin(v * 2.4) * Math.cos(z / 2.25 * 1.2), y, z * (1 - .07 * Math.sin(v * 3))]; };
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    if (rnd(c * 7 + r * 13) > .93 && r > 1 || r === rows - 1 && c % 3 === 1) continue;                                                                             // holes and missing strips
    const k = .75 + .35 * rnd(c + r * 11), red = Math.floor(c / 2) % 2 ? [.10 * k, .010 * k, .016 * k, .05] : [.36 * k, .014 * k, .014 * k, .16], q = [S(c, r), S(c + 1, r), S(c + 1, r + 1), S(c, r + 1)]; if (r === rows - 1) { const m = lerp(q[2], q[3], .3 + .4 * rnd(c)); m[1] -= .35; f.push([red, q[0], q[1], m]); } else f.push([red, ...q]);
  }
  // on the sail a count, daubed in fives: the ships this one has helped to sink. Three, five or seven, by the boat's number, see pick in fleet.js. Every stroke is short pieces laid on the cloth, a hand in front of it
  const on = (z, y) => { const u = (z / 4.5 + .5) * cols, c = Math.min(cols - 1, Math.max(0, Math.floor(u))), e = r => lerp(S(c, r), S(c + 1, r), u - c), top = e(0)[1], v = (top - y) / (top - e(rows)[1]) * rows, r = Math.min(rows - 1, Math.max(0, Math.floor(v))), p = lerp(e(r), e(r + 1), v - r); return [p[0] + .15, y, z]; };
  const daub = (pick, z, y, Z, Y, w, n = 5) => { const l = Math.hypot(Z - z, Y - y), a = (Y - y) / l, b = -(Z - z) / l, at = (i, s) => { const t = i / n, k = w * (1 - .3 * t + .22 * (rnd(z * 9 + i * 2 + s) - .5)) * s; return on(mix(z, Z, t) + a * k, mix(y, Y, t) + b * k); }; for (let i = 0; i < n; i++) f.push([[.72, .64, .47, .30, pick], at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)]); };
  for (const [pick, w, all] of [[1, .22, [-1.1, 0, 1.1]], [2, .19, [-1.25, -.42, .42, 1.25]], [3, .14, [1.75, 1.22, .69, .16, -.95, -1.6]]]) all.forEach((z, i) => daub(pick, z - .06, 4.95 + .12 * (i % 2), z + .08, 3.15 - .16 * rnd(i + pick), w));
  daub(2, -2.05, 3.45, 2.05, 4.65, .19, 6); daub(3, 2.15, 3.5, -.3, 4.65, .14, 6);
  return facets(T, f);
}

// six arms that rise and curl: wet black flesh, pale suckers on the inside of the curl, thorns on the back, tips that glow like embers
export function tentacle(T) {
  const f = [], thorns = [], N = 15;
  for (const [r, a, long, curl] of [[.6, .2, 12.5, 4.3], [3.5, 1.1, 9.5, 3.9], [3.8, 2.2, 8, 4.6], [3.4, 3.3, 10, 3.7], [3.9, 4.3, 8.4, 4.4], [3.5, 5.4, 9.4, 4.1]]) {
    const c = Math.cos(a), s = Math.sin(a), P = []; let o = r, y = -1.6, turn = 1.75;                                                             // leans out a little, then curls back over itself
    for (let i = 0; i <= N; i++) { const t = i / N; P.push([c * o, y, s * o, 1.08 * (1 - t) ** .75 + .03]); const d = long / N * (1.1 - .35 * t); turn -= curl / N * t * t * 2.3; o += Math.cos(turn - .35) * d; y += Math.sin(turn - .35) * d; }
    tube(f, P, 8, (i, k) => { const t = i / N, e = Math.max(0, t - .62) / .38; if (k === 4 || k === 3) return i % 2 ? [.62, .40, .36, .10] : [.20, .05, .09]; const v = .75 + .5 * rnd(i * 3 + k); return e ? [mix(.12, 1, e), mix(.02, .13, e), mix(.05, .03, e), e * 1.1] : [.105 * v, .022 * v, .062 * v]; });
    for (let i = 2; i < N - 2; i += 2) { const p = P[i], q = P[i + 1], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, h = Math.hypot(d[0], d[2]) * Math.sign(d[0] * c + d[2] * s || 1), out = [-c * -d[1] / l, -h / l, -s * -d[1] / l], w = p[3], b = [p[0] + out[0] * w * .8, p[1] + out[1] * w * .8, p[2] + out[2] * w * .8], z = [-s * w * .35, 0, c * w * .35]; thorns.push([[.75, .10, .04, .5], [b[0] + z[0], b[1], b[2] + z[2]], [b[0] - z[0], b[1], b[2] - z[2]], [p[0] + out[0] * w * 2, p[1] + out[1] * w * 2 + .3, p[2] + out[2] * w * 2]]); }
  }
  return facets(T, [...f, ...thorns], true);
}
