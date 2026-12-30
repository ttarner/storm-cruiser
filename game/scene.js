// Draws a voyage: reads the run and its events, and knows no rules. Simple shapes, one instanced draw each. Danger is red and pointed, the player's magic green and round.
import { ROUTE } from './route.js';
import { SPELLS } from './spells.js';
import { RING } from './run.js';
import { createFleet, facets } from './fleet.js';
import { shipShapes } from './trial.js';

const N = -Math.PI / 2, TAU = Math.PI * 2, SHEET = 160, REPEAT = 40;               // half the storm's width; its ragged edge repeats, so it can follow the ship without sliding
const edge = z => { const a = z / REPEAT * TAU; return 2.6 * Math.sin(a) + 1.7 * Math.sin(2 * a + 1) + 1.2 * Math.sin(5 * a + 2); };
const quad = (c, x, z, X, Z, y = 0) => [c, [x, y, z], [x, y, Z], [X, y, Z], [X, y, z]];
const band = (c, r, R, a, b, n) => Array.from({ length: n }, (_, i) => { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n, at = (r, t) => [Math.cos(t) * r, 0, Math.sin(t) * r]; return [c, at(r, p), at(r, q), at(R, q), at(R, p)]; });
const W = [1, 1, 1];

const shapes = {
  tentacle() {
    const f = [], dark = [.10, .02, .07], mid = [.30, .03, .07], tip = [.85, .05, .03], pale = [.75, .42, .30];
    for (const [r, a, tall, lean] of [[0, 0, 9, 1.8], [3.4, .3, 7.5, 2.8], [3.7, 1.6, 6.2, 3], [3.4, 2.9, 7.8, 2.6], [3.8, 4, 6, 3], [3.5, 5.2, 7, 2.8]]) {
      const c = Math.cos(a), s = Math.sin(a), ring = i => { const t = i / 7, out = r + lean * t * t * 1.7, w = 1.05 * (1 - t) ** .8 + .02, y = tall * Math.sin(t * 1.75) - 1, o = []; for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; o.push([c * (out + Math.cos(b) * w) - s * Math.sin(b) * w, y + Math.cos(b) * w * t, s * (out + Math.cos(b) * w) + c * Math.sin(b) * w]); } return o; };
      for (let i = 0; i < 7; i++) { const A = ring(i), B = ring(i + 1); for (let k = 0; k < 5; k++) { const l = (k + 1) % 5; f.push([i > 4 ? tip : k === 2 && i > 1 ? pale : i % 2 ? mid : dark, A[k], A[l], B[l], B[k]]); } }
    }
    return f;
  },
  shadow: () => band(W, 0, 7, 0, TAU, 20),
  // red points all round, over the 6 m that hurt
  thorns: () => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, at = (r, d) => [Math.cos(a + d) * r, 0, Math.sin(a + d) * r]; return [W, at(6.3, -.15), at(8.9, 0), at(6.3, .15)]; }),
  repair(r) { const f = band(W, r - 1.5, r, 0, TAU, 96); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.cos(a) * (r - 5.5), z = Math.sin(a) * (r - 5.5); f.push(quad(W, x - 2, z - .65, x + 2, z + .65), quad(W, x - .65, z - 2, x + .65, z + 2, .02)); } return f; },
  spell(r) { const f = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; f.push(...band(W, r - 1.5, r, a, a + TAU / 24 * .55, 3)); if (i % 2) for (const b of [0, 1]) { const c = Math.cos(a + .07) * (r - 5.5), s = Math.sin(a + .07) * (r - 5.5), l = b ? 2.7 : .7, w = b ? .7 : 2.7; f.push([W, [c - l, .02 * b, s], [c, .02 * b, s + w], [c + l, .02 * b, s], [c, .02 * b, s - w]]); } } return f; },
  // a crest 26 m wide, bowed back at the ends, white on top
  wave() {
    const f = [], P = [[-5, 0], [-2.6, 1.5], [-.4, 3.5], [1, 3.9], [2.1, 2.6], [2.5, 0]], C = [[.02, .22, .20], [.03, .42, .32], [.8, 1, .92], [.55, 1, .8], [.02, .30, .24]], n = 16, H = SPELLS.wave.half;
    const at = (p, i) => { const t = i / n * 2 - 1, k = Math.sqrt(Math.max(0, 1 - t * t * .96)); return [p[0] * (.5 + .5 * k) - t * t * 4.5, p[1] * k, t * H]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) f.push([C[j], at(P[j], i), at(P[j], i + 1), at(P[j + 1], i + 1), at(P[j + 1], i)]); return f;
  },
  // the camera never turns in a voyage, so flat stars can face it once and for all
  burst: () => Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, R = i % 2 ? 1 : .72, at = (r, d) => { const s = Math.sin(a + d) * r; return [Math.cos(a + d) * r, s * .816, -s * .577]; }; return [W, at(.12, -1.2), at(R, 0), at(.12, 1.2)]; }),
  shard: () => [[W, [-1.7, 0, 0], [0, 0, .42], [1.7, 0, 0], [0, 0, -.42]], [W, [-1.7, 0, 0], [0, .5, 0], [1.7, 0, 0], [0, -.5, 0]]],
  finish() { const f = [], d = [.01, .02, .03]; for (let i = -40; i < 40; i++) for (let j = 0; j < 2; j++) f.push(quad((i + j) & 1 ? W : d, j * 3.2, i * 3.2, j * 3.2 + 3.2, i * 3.2 + 3.2)); return f; },
  storm() {
    const f = [], X = [0, 3, 8, 16, 28, 45, 70, 110, 190], C = [[.13, .11, .17], [.07, .06, .10], [.035, .03, .055], [.02, .018, .035], [.012, .012, .025], [.01, .01, .02], [.008, .008, .018], [.008, .008, .018]], at = (i, z) => [edge(z) * Math.max(0, 1 - i / 5) - X[i], Math.min(4.5, 1.2 + X[i] * .22), z];
    for (let z = -SHEET; z < SHEET; z += 4) for (let i = 0; i < 8; i++) f.push([C[i], at(i, z), at(i, z + 4), at(i + 1, z + 4), at(i + 1, z)]); return f;
  },
  teeth() { const f = []; for (let z = -SHEET; z < SHEET; z += 5) { const e = edge(z + 2.5), l = 4.5 + 2 * Math.sin(z * 1.7); f.push([W, [Math.min(edge(z), e) - .3, 0, z + .5], [e + l, 0, z + 2.5], [Math.min(edge(z + 5), e) - .3, 0, z + 4.5]]); } return f; },
};

export function createScene(host) {
  const { T, K } = host, F = {}, calm = matchMedia('(prefers-reduced-motion:reduce)'), [hull, sail] = shipShapes(T), add = (k, geometry, o) => { F[k] = createFleet(host, { geometry: Array.isArray(geometry) ? facets(T, geometry) : geometry, length: 2, width: 2, ...o }); };
  add('shadow', shapes.shadow(), { color: [.004, .002, .008], ride: 'drape', max: 8, lift: .35, opacity: .78 });
  add('thorns', shapes.thorns(), { color: [.2, 0, 0], emissive: [.62, .0, .015], ride: 'drape', max: 8, lift: .5 });
  add('repair', shapes.repair(ROUTE.islands[0].ring), { color: [0, .1, .05], emissive: [.0, .52, .13], ride: 'drape', max: 1, lift: .5, opacity: .95 });
  add('spell', shapes.spell(ROUTE.islands[1].ring), { color: [.05, 0, .1], emissive: [.30, .10, .85], ride: 'drape', max: 1, lift: .5, opacity: .95 });
  add('finish', shapes.finish(), { emissive: [.05, .07, .06], ride: 'drape', max: 1, lift: .5 });
  add('hull', hull, { max: 56, length: 7 });
  add('sail', sail, { max: 56, length: 7, color: [1.1, .16, .12], emissive: [.12, 0, .003] });
  add('tentacle', shapes.tentacle(), { max: 14, ride: 'up', emissive: [.035, .004, .008] });
  add('wave', shapes.wave(), { max: 2, ride: 'drape', emissive: [.03, .16, .11], opacity: .96 });
  add('puff', new T.IcosahedronGeometry(1, 1), { max: 64, ride: 'up', color: [.075, .065, .105] });
  add('teeth', shapes.teeth(), { max: 1, ride: 'drape', lift: 1.6, color: [.2, 0, 0], emissive: [.62, 0, .015] });
  add('storm', shapes.storm(), { max: 1, ride: 'drape', opacity: .74 });
  add('bolt', new T.IcosahedronGeometry(.85, 2), { max: 8, ride: 'up', lift: 1.8, color: [.02, .3, .12], emissive: [.0, .6, .17] });
  add('shard', shapes.shard(), { max: 70, ride: 'up', lift: 2.6, color: [.1, .3, .2], emissive: [.55, 1.35, .9], opacity: .98 });
  add('burst', shapes.burst(), { max: 24, ride: 'up', lift: 2, color: [.4, 0, 0], emissive: [.7, 0, .02], opacity: .95 });
  add('shield', new T.IcosahedronGeometry(1, 3), { max: 1, ride: 'up', color: [.1, .7, .4], emissive: [.0, .5, .2], opacity: .26 });
  // blended things are drawn in the order they lie above the water
  ['repair', 'spell', 'finish', 'shadow', 'wave', 'storm', 'burst', 'shard', 'shield'].forEach((k, i) => { F[k].mesh.renderOrder = 1 + i * .1; });
  const all = Object.values(F), pool = n => Array.from({ length: n }, () => ({ t: 9, x: 0, z: 0, h: 0, size: 1, kind: '', white: 0 }));
  const sunk = pool(14), bursts = pool(24), arc = { t: 9, n: 0, x: new Float32Array(70), z: new Float32Array(70), h: new Float32Array(70) }; let now = 0, nSunk = 0, nBurst = 0, warm = true;
  const burst = (x, z, size, white) => { const b = bursts[nBurst++ % 24]; b.t = 0; b.x = x; b.z = z; b.size = size; b.white = white; };
  const zero = () => { for (const f of all) f.count = 0; };
  const one = (f, x, z, h, size, up, tall, seen, flash) => { if (f.count < f.max) f.set(f.count++, x, z, h, size, up, tall, seen, flash); };
  function bolt(points) {
    let n = 0;
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [X, Z] = points[i], d = Math.hypot(X - x, Z - z) || 1, m = Math.max(1, Math.round(d / 2.4)), ux = (X - x) / d, uz = (Z - z) / d; let px = x, pz = z;
      for (let k = 1; k <= m && n < 70; k++) { const o = k === m ? 0 : (k % 2 ? 1 : -1) * (.6 + .9 * Math.abs(Math.sin(k * 7.3 + x))), qx = x + (X - x) * k / m - uz * o, qz = z + (Z - z) * k / m + ux * o; arc.x[n] = (px + qx) / 2; arc.z[n] = (pz + qz) / 2; arc.h[n++] = Math.atan2(qz - pz, qx - px); px = qx; pz = qz; }
      burst(X, Z, 5, 1);
    }
    arc.n = n; arc.t = 0;
  }
  return {
    fleets: F,
    get draws() { let n = 0; for (const f of all) if (f.mesh.visible) n++; return n; },
    reset() { for (const s of sunk) s.t = 9; for (const b of bursts) b.t = 9; arc.t = 9; now = 0; warm = true; },
    hide() { zero(); for (const f of all) f.commit(); },
    event(e) {
      if (e.type === 'hit') burst(e.x, e.z, 3, 1);
      else if (e.type === 'sunk') { const s = sunk[nSunk++ % 14]; s.t = 0; s.x = e.x; s.z = e.z; s.kind = e.kind; s.h = Math.atan2(K.z - e.z, K.x - e.x); burst(e.x, e.z, 6, 1); }
      else if (e.type === 'hurt' && e.x !== undefined && e.amount) burst((e.x + K.x) / 2, (e.z + K.z) / 2, 7, 0);
      else if (e.type === 'hurt' && e.by === 'rocks') burst(K.x, K.z, 7, 0);
      else if (e.type === 'shieldBroke') burst(K.x, K.z, 11, 1);
      else if (e.type === 'dodge') burst(K.x, K.z, 5, 1);
      else if (e.type === 'lightning') bolt(e.points);
    },
    // x: the middle of the screen, which the storm and the finish follow
    draw(run, dt, x) {
      zero(); now += dt;
      if (warm) { warm = false; for (const f of all) one(f, K.x, K.z, 0, 0, 0, 1, 1, 0); }                     // one of everything at no size, so the graphics are ready before the first fight
      for (const f of run.foes) {
        if (f.kind === 'longboat') { one(F.hull, f.x, f.z, f.h, 1.15); one(F.sail, f.x, f.z, f.h, 1.15); continue; }
        const up = f.state === 'up', s = Math.min(1, f.t / .8), grow = up ? 1 : s;
        one(F.shadow, f.x, f.z, 0, grow); one(F.thorns, f.x, f.z, now * .25, grow * (up ? 1 : 1 + .06 * Math.sin(now * 5)));
        if (up) { const r = Math.min(1, f.t / .55); one(F.tentacle, f.x, f.z, f.id + .22 * Math.sin(now * 1.7 + f.id), 1, (r * r * (3 - 2 * r) - 1) * 9, 1 + .08 * Math.sin(now * 2.3 + f.id)); }
      }
      for (const s of sunk) if (s.t < 1.6) { s.t += dt; const d = s.t / 1.6; if (s.kind === 'tentacle') one(F.tentacle, s.x, s.z, 0, 1, -9 * d); else { one(F.hull, s.x, s.z, s.h, 1.15, -5.5 * d); one(F.sail, s.x, s.z, s.h, 1.15, -5.5 * d); } }
      for (const b of run.shots) one(F.bolt, b.x, b.z);
      for (const w of run.waves) { const a = Math.min(1, w.t / .4), l = Math.min(1, (SPELLS.wave.life - w.t) / .7); one(F.wave, w.x, w.z, w.h, .55 + .45 * a, 0, a * l * (1 + .1 * Math.sin(now * 9)), Math.max(0, l)); }
      for (let i = 0; i < run.islands.length; i++) { const s = run.islands[i], r = ROUTE.islands[i]; one(F[s.id], r.x, r.z, s.done ? 0 : now * .05, 1, 0, 1, s.done ? .16 : 1, s.done ? 0 : s.stay / RING.stay * (.45 + .35 * Math.sin(now * 9))); }
      if (run.shield.left > 0) { const l = run.shield.left, a = Math.min(1, (SPELLS.shield.life - l) / .2, l / .25); one(F.shield, K.x, K.z, 0, 6.6 * (.6 + .4 * a), 1.5, 1, a * (.55 + .45 * run.shield.hp / SPELLS.shield.hp)); }
      if (arc.t < .4) { const seen = (calm.matches ? .5 : 1) * (1 - arc.t / .4); arc.t += dt; for (let i = 0; i < arc.n; i++) one(F.shard, arc.x[i], arc.z[i], arc.h[i], 1, 0, 1, seen); }
      for (const b of bursts) if (b.t < .45) { b.t += dt; const a = b.t / .45; one(F.burst, b.x, b.z, 0, b.size * (.45 + .55 * Math.sqrt(a)), a * 1.5, 1, 1 - a * a, b.white); }
      one(F.finish, x, ROUTE.start.z - ROUTE.length, N);
      // the storm: a low bank of dark cloud with red points along its front, and darkness behind them
      const z = ROUTE.start.z - run.storm, mid = Math.round(x / REPEAT) * REPEAT;
      one(F.storm, mid, z, N); one(F.teeth, mid, z, N, 1, .3 * Math.sin(now * 3));
      for (let i = 0; i < 64; i++) { const row = i >> 5, a = (i % 32 - 15.5) * 10 + row * 5, s = Math.sin(i * 5.1), size = 4 + 1.4 * s + row * 1.2; one(F.puff, mid + a, z + 5.5 + row * 9 - edge(a) + .8 * Math.sin(now * .9 + i), i + now * .12, size, -1.2, .62 + .06 * Math.sin(now * 1.4 + i * 2)); }
      for (const f of all) f.commit();
    },
  };
}
