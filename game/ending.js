// How a voyage ends before its last page opens: the player's ship goes down, or the last enemy does. Two halves: createEnding keeps the time, moves the boat and says where to look, for voyage.js; createFinale draws what is left on the water, and the ghost ship's end, for scene.js. The other three bosses have theirs in giants.js.
// Nothing here is a rule: the run is over when it starts. It only clears away what the run left behind.
import { calm } from './fit.js';
import { SPELLS } from './spells.js';
import { MODELS } from './models.js';

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (v, a = 0, b = 1) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, turned = a => Math.atan2(Math.sin(a), Math.cos(a));
export const LONG = { sunk: 4.6, won: 6.2, still: 1.5 };                    // seconds: she goes down, the last enemy goes down, and either of them where less movement is asked for
// list: how far she leans, and keeps of that while she slides under; pitch: how steep she hangs, and how steep she goes; down: metres until nothing is left above the water; size: of the foam that closes over her
const HULL = {
  yacht: { list: .62, keeps: .30, pitch: [.24, .62], down: 13, size: .85 }, cruiser: { list: .42, keeps: .7, pitch: [.34, 1.16], down: 9.5, size: .95 },
  galley: { list: .5, keeps: .6, pitch: [.28, 1.0], down: 8.5, size: .85 }, sail: { list: 1.25, keeps: 1, pitch: [.1, .3], down: 4.5, size: .5 },
};
const WIDE = { ghost: 40, witch: 38, leviathan: 58, face: 58 }, TALLEST = 132;      // metres of sea across that each boss needs; the furthest the camera goes back for both of them

export function createEnding(host) {
  const { K, U, boat, wind } = host, inv = boat.matrixWorld.clone(), move = boat.matrixWorld.clone(), shrink = boat.matrixWorld.clone(), seen = { k: 0, x: 0, z: 0, tall: 0 };
  let on = false, won = false, still = false, t = 0, long = 0, full = 0, side = 1, low = -1, foe = null, off = null, gone = false;
  const e = {
    s: 0, after: 0, down: 0, x: 0, z: 0, h: 0, mid: null,                             // s: where it is in its own script, in seconds; after: seconds since; down: how many of the others have followed; x, z: where she went down; mid: the middle of the picture, for what is only drawn where it shows
    get on() { return on; }, get won() { return on && won; }, get still() { return still; }, get foe() { return foe; }, get side() { return side; }, get low() { return low; }, get size() { return (HULL[host.craft] || HULL.yacht).size; },
    get share() { return full ? e.s / full : 1; }, get over() { return !on || t >= long; },
    // hit: where the last blow came from, if it came from somewhere; last: the last enemy, as it was when it was sunk
    start(run, hit, last) {
      on = true; won = run.phase === 'won'; still = calm.matches; gone = false; full = still ? LONG.still : LONG[run.phase]; long = window.__qa?.ending ?? full; t = e.s = e.after = 0; foe = won ? last : null; off = null; e.h = K.h; e.skip = false; e.down = 0;
      const c = Math.cos(K.h), s = Math.sin(K.h), dx = hit ? hit.x - K.x : 0, dz = hit ? hit.z - K.z : 0, star = hit ? dz * c - dx * s : Math.sin(wind.dir) * c - Math.cos(wind.dir) * s;      // towards the blow, or to leeward
      side = star < 0 ? -1 : 1; low = hit && dx * c + dz * s > 2 ? 1 : hit || run.cause === 'rocks' || run.seed % 2 ? -1 : 1;                                                                    // low: 1 the bow goes first, -1 the stern
      // struck on a shore, she slides back off it: the nearest place with water enough to take her
      if (!won && !deep(K.x, K.z)) for (let r = 3; r < 40 && !off; r += 3) for (let i = 0; i < 12; i++) { const a = K.h + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, x = K.x + Math.cos(a) * r, z = K.z + Math.sin(a) * r; if (deep(x, z)) { off = { x: x - K.x, z: z - K.z, k: 0 }; break; } }
    },
    stop() { on = false; boat.visible = true; },
    hurry() { if (on && t < long) { t = long; e.skip = true; e.s = full; } },      // skip: whatever was still to burst does not do it all at once
    step(dt) {
      if (!on) return; if (t < long) t = Math.min(long, t + dt); else e.after += dt; e.s = long > 0 ? Math.min(full, t * full / long) : full; if (won) return;
      const slow = Math.exp(-dt * 1.5); K.vx *= slow; K.vz *= slow; K.u *= slow; if (off) { const k = ss(e.s / full, .05, .6); K.x += off.x * (k - off.k); K.z += off.z * (k - off.k); off.k = k; }
      if (e.s < full * .9) { e.x = K.x; e.z = K.z; }
    },
    // the boat as she lies now, over where the waves have her. moved: the page has just placed her there again
    pose(moved) {
      if (!on || won) return; const B = HULL[host.craft] || HULL.yacht, s = e.s, q = still ? s / full : 0; inv.copy(boat.matrixWorld).invert(); let roll, pitch, y, back = 0;
      if (still) { roll = side * .12 * q; pitch = low * -.08 * q; y = -B.down * q * q; }
      else {
        const slide = clamp((s - 2.65) / 1.75) ** 2.1, hang = ss(s, 1.5, 2.2) * (1 - ss(s, 2.5, 3));
        roll = side * (B.list * (.72 * ss(s, .1, 1.5) + .28 * ss(s, 1.2, 2.6)) * mix(1, B.keeps, ss(s, 2.6, 4)) + .15 * Math.sin(s * 8) * Math.exp(-s * 2.6)); pitch = -low * (mix(0, B.pitch[0], ss(s, .5, 2.3)) + (B.pitch[1] - B.pitch[0]) * ss(s, 2.2, 3.9) + .025 * hang * Math.sin(s * 5));
        y = -.75 * ss(s, .4, 2.3) + .10 * hang * Math.sin(s * 4) - B.down * slide; back = low * 2.6 * slide;
      }
      const a = ss(s / full, 0, .4), c = Math.cos(K.h), n = Math.sin(K.h);
      boat.position.set(K.x + c * back, K.y + y, K.z + n * back); boat.rotation.set(mix(clamp(K.rol, -.6, .6), 0, a * .6) + roll, -K.h, mix(clamp(K.pit, -.5, .5), 0, a * .6) + pitch); boat.updateMatrixWorld(true);
      if (!gone && s >= full * .97) gone = true; boat.visible = !gone; U.ba.value.w *= 1 - ss(s / full, .35, .6);
      if (gone) { move.copy(boat.matrixWorld); move.elements[13] -= 1e3; U.inv.value.copy(move).invert(); for (const k of ['sA', 'sB', 'sC']) U[k].value.y = -1e3; }      // the sea closes, and no shadow of her is left on it
      else {
        // the sea is white along her planks however deep they lie. So along her length it is drawn together to where the water cuts her, and when the deck is under all of it draws together and goes: under is how deep the highest end lies
        const m = boat.matrixWorld.elements, aside = low * 6 * ss(s / full, .3, .55), under = (K.wl || 0) - m[13] - m[5] * 1.1 - Math.abs(m[1]) * 4.5, small = 1 + 24 * ss(under, -.9, 1.1) ** 2; U.inv.value.copy(boat.matrixWorld).invert(); U.inv.value.premultiply(shrink.set(small, aside * small, 0, -.6 * aside * small, 0, small, 0, 0, 0, 0, small, 0, 0, 0, 0, 1)); if (moved) { move.multiplyMatrices(boat.matrixWorld, inv); for (const k of ['sA', 'sB', 'sC']) U[k].value.applyMatrix4(move); }
      }
    },
    // where the camera looks, and how much of the way there it has gone (k). It comes nearer to a ship that sinks; it turns to the last enemy, with the player's ship in the picture when that is possible, and comes back
    view(aspect) {
      const v = seen; v.k = 0; if (still || !on) return v;
      if (!won) { v.k = ss(e.s, 0, 3.4); v.x = e.x; v.z = e.z; v.tall = 60; return v; }
      if (!foe) return v; const w = (WIDE[foe.kind] || 40) / 2, ahead = foe.kind === 'face' ? 52 : 24, l = Math.min(foe.x - w, K.x - 6), r = Math.max(foe.x + w, K.x + 6), n = Math.min(foe.z - ahead, K.z - 14), f = Math.max(foe.z + 9, K.z + 7);      // what has to fit: l, r across, n and f up and down the picture; whatever stands up covers the water behind it
      const one = clamp(Math.max(2 * w / aspect, (ahead + 9) * .577 + 16), 72, TALLEST), both = Math.max((r - l) / aspect, (f - n) * .577 + 12), near = ss(both, TALLEST + 18, TALLEST - 2); v.k = ss(e.s, 0, 1.2) * (1 - ss(e.s, full - 1.5, full));
      v.x = mix(foe.x, (l + r) / 2, near); v.z = mix(foe.z + 4.5 - ahead / 2, (n + f) / 2, near); v.tall = mix(one, clamp(both, one, TALLEST), near); return v;
    },
  };
  const deep = (x, z) => { for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 4], [0, -4]]) if (host.groundAt(x + a, z + b) > -4) return false; return true; };
  return e;
}

// what the run left behind goes its own way: shots fly out, warnings fade, whatever swims dives, and ships turn away. tell: one last event for the scene
export function disperse(run, dt, e, host, tell) {
  const { K } = host, fade = (l, v) => { for (let i = l.length - 1; i >= 0; i--) { const b = l[i]; b.x += b.vx * dt; b.z += b.vz * dt; if ((b.dim = (b.dim ?? 1) - dt * v) <= 0) l.splice(i, 1); } }, drop = (l, f) => { for (let i = l.length - 1; i >= 0; i--) if (f(l[i])) l.splice(i, 1); };
  fade(run.balls, 1.6); fade(run.shots, 2.5); drop(run.marks, m => { m.t = Math.min(m.t, .5) - dt; if (m.half) m.half *= Math.exp(-dt * 6); return m.t <= 0; });
  const past = (w, left) => { w.t = Math.max(w.t + dt, left); w.x += Math.cos(w.h || 0) * (w.speed || 0) * dt; w.z += Math.sin(w.h || 0) * (w.speed || 0) * dt; }; drop(run.tides, w => { past(w, w.life - .8); return w.t >= w.life; });
  drop(run.waves, w => { past(w, SPELLS.wave.life - .7); return w.t >= SPELLS.wave.life; }); drop(run.whirls, w => { w.t = Math.max(w.t + dt, SPELLS.whirl.life - .5); return w.t >= SPELLS.whirl.life; });
  for (const o of [run.shield, run.fog, run.wind]) if (o.left > 0) o.left = Math.max(0, Math.min(o.left, .8) - dt); const g = run.phantom; if (g.left > 0 || g.ram > 0) { g.left = g.ram = 0; tell({ type: 'phantomGone', x: g.x, z: g.z }); }
  // whoever followed the last enemy goes down with it, one after another and without a sound
  if (e.won) { if (run.foes.length && e.s + e.after > .4 + .16 * e.down) { e.down++; const f = run.foes.pop(); if (f.state !== 'shadow') tell({ type: 'founder', id: f.id, kind: f.kind, x: f.x, z: f.z, h: f.h }); } return; }
  for (let i = run.foes.length - 1; i >= 0; i--) {
    const f = run.foes[i]; let sail = 0, out = false; f.t += dt;
    if (f.kind === 'tentacle') { if (f.state === 'up') { f.t = Math.min(f.t - dt, .6) - dt; if (f.t <= 0) { f.state = 'shadow'; f.t = .8; } } else { f.t = Math.min(f.t - dt, .8) - dt; out = f.t <= 0; } }
    else if (f.kind === 'pack') { if (f.state !== 'shadow') { f.state = 'shadow'; f.t = .5; } else f.t -= dt; f.age = 1; f.t -= dt * .5; f.x += Math.cos(f.h) * 5 * dt; f.z += Math.sin(f.h) * 5 * dt; out = f.t <= 0; }
    else if (f.kind === 'serpent') { if (f.state === 'up') { f.state = 'sink'; f.t = 0; } else if (f.state === 'sink') out = f.t > 1.4; else { f.state = 'shadow'; f.t = Math.min(f.t - dt, .5) - dt; out = f.t <= 0; } }
    else if (f.kind === 'leviathan') { if (f.state !== 'shadow' && f.state !== 'sink') { f.state = 'sink'; f.t = 0; } else if (f.state === 'sink' && f.t > 1.4) { f.state = 'shadow'; f.t = 1; } if (f.state === 'shadow') { f.x += Math.cos(f.h) * 3 * dt; f.z += Math.sin(f.h) * 3 * dt; } }
    else if (f.kind === 'witch') f.state = 'rule'; else if (f.kind === 'face') { if (f.state !== 'come' && f.state !== 'gone') f.state = 'stare'; else if (f.state === 'come' && f.t > 1.5) f.state = 'stare'; }
    else sail = f.kind === 'longboat' ? 5.5 : f.kind === 'rammer' ? 5 : 3.5;
    if (sail) {
      if (f.state !== 'sail') { f.state = 'sail'; f.t = 1; } const dx = f.x - K.x, dz = f.z - K.z, want = Math.atan2(dz, dx) + (f.id % 2 ? .5 : -.5), most = (f.kind === 'longboat' ? .9 : .4) * dt; f.h += clamp(turned(want - f.h), -most, most); f.away = (f.away ?? sail * .5) + (sail - (f.away ?? sail * .5)) * Math.min(1, dt);
      const x = f.x + Math.cos(f.h) * f.away * dt, z = f.z + Math.sin(f.h) * f.away * dt; if (host.groundAt(x, z) < -1.5) { f.x = x; f.z = z; } out = Math.hypot(dx, dz) > 150;
    }
    if (out) run.foes.splice(i, 1);
  }
}

// The sea over a ship that has gone down. flash: how far it is, 0 to 1. First it boils white round her sides; then the foam is drawn in on itself, turning, round a dark hole; that shuts with one last breath of air; what is left is a ring that runs out and scraps of lace on an oily calm
export const GRAVE = `
    let r = length(p.xz); let a = atan2(p.z, p.x); let k = B.w; let n = fxCloud(p.xz*0.34+A.xy*0.1+vec2f(t*0.10, 0.0)); let pull = smoothstep(0.34, 0.66, k)*(1.0-smoothstep(0.80, 0.95, k));
    let s = a+(1.0+2.4*pull)*log(r+1.2)-t*(0.15+1.1*pull); let q = vec2f(cos(s), sin(s)); let lace = fxCloud(q*(2.2+r*0.22)+vec2f(r*(0.55-0.38*pull)+t*(0.35+1.3*pull), t*0.25)); let fine = fxNoise(p.xz*2.1+vec2f(t*0.7, -t*0.5)+lace*3.0);
    let shut = smoothstep(0.78, 0.90, k); let wide = mix(mix(1.5, 8.2, smoothstep(0.0, 0.34, k)), 4.6, pull)+5.0*shut; let edge = r+(n-0.5)*5.5; let thick = mix(0.40+0.05*(1.0-pull), 0.56, smoothstep(0.90, 1.0, k));
    var foam = smoothstep(thick, thick+0.15, lace*0.72+fine*0.30)*smoothstep(wide, wide*0.45, edge); let hole = (0.6+2.6*smoothstep(0.40, 0.66, k))*(1.0-smoothstep(0.72, 0.84, k))*smoothstep(0.30, 0.42, k); let pit = smoothstep(hole, hole*0.45, r+(n-0.5)*1.4)*step(0.01, hole);
    let air = smoothstep(0.80, 0.87, k)*(1.0-smoothstep(0.88, 1.0, k)); let boil = air*smoothstep(4.6, 0.6, r+(fine-0.5)*3.2); let run = smoothstep(0.80, 1.0, k); let far = 2.0+9.0*sqrt(run); let ring = exp(-pow((r-far+(n-0.5)*1.2)*(1.5-0.5*run), 2.0))*smoothstep(0.38, 0.58, lace*0.6+n*0.45)*run*(1.0-0.75*run);
    let deep = smoothstep(wide*1.15, wide*0.3, edge)*(0.30+0.45*pull)*(1.0-0.5*shut); foam = clamp(foam*(1.0-pit)*(1.0-0.45*shut)+boil+ring, 0.0, 1.0); let lit = 0.55+0.60*fine;
    return vec4f(vec3f(0.004,0.022,0.030)*deep*(1.0-foam)+vec3f(0.33,0.40,0.41)*foam*lit, clamp(max(deep, pit*0.95)*(1.0-foam)+foam*0.88, 0.0, 0.96))*B.z*smoothstep(12.0, 10.5, r);`;

// one of those the ghost ship held: a face, a shroud that thins out below, drawn along by nothing. The card faces the eye
const SOUL = `
    let y = p.y/0.816; let sway = (0.55-y)*(0.16*sin(y*3.4+t*1.9+A.z*5.0)+0.05*sin(y*8.0+t*3.1+A.z)); let x = p.x-sway; let n = fxCloud(vec2f(x*3.0+A.z*7.0, y*1.5-t*0.5)); let line = fxNoise(vec2f(x*13.0+A.z*9.0, y*1.3-t*0.9));
    let head = length(vec2f(x*1.22, y-0.58))-0.17; let wide = 0.10+0.15*smoothstep(0.50, 0.16, y)-0.17*smoothstep(0.05, -0.95, y); let robe = max(abs(x)-wide, max(y-0.48, -0.96-y)); let d = min(head, robe)+(n-0.5)*0.07;
    let whole = smoothstep(0.03, -0.05, d)*mix(smoothstep(0.34, 0.62, line+0.22*n), 1.0, smoothstep(-0.25, 0.35, y)); let eyes = smoothstep(0.050, 0.025, length(vec2f(abs(x)-0.066, (y-0.60)*0.8))); let cry = smoothstep(0.050, 0.022, length(vec2f(x*1.3, (y-0.475)*0.62)));
    let hollow = max(eyes, cry); let lit = smoothstep(-0.9, 0.7, y)*(0.45+0.75*n); let rim = smoothstep(-0.10, 0.0, d)*whole; let a = whole*(1.0-0.85*hollow)*B.z; let c = mix(vec3f(0.05,0.20,0.18), vec3f(0.50,0.78,0.68), lit)+vec3f(0.18,0.42,0.33)*rim;
    return vec4f(c*a+vec3f(0.02,0.20,0.13)*exp(-max(d, 0.0)*9.0)*0.35*B.z*smoothstep(1.0, 0.75, max(abs(p.x), abs(y))), a*0.62);`;

// the ghost ship in two: 1 the bow, 2 the stern, torn apart where the furnace is. It is the same shape as the whole one
const BREAK = [2.4, .6];
function halves(T) {
  const g = MODELS.ghostship.make(T), P = g.attributes.position.array, pick = new Float32Array(P.length / 3); for (let i = 0; i < pick.length; i += 3) { const x = (P[i * 3] + P[i * 3 + 3] + P[i * 3 + 6]) / 3; pick[i] = pick[i + 1] = pick[i + 2] = x > BREAK[0] ? 1 : 2; }
  g.setAttribute('pick', new T.BufferAttribute(pick, 1)); return g;
}
const PIECES = [[1, .3, 1, .62], [2, 2.0, .8, .7], [3, 3.5, 1.15, .55], [1, 4.7, .7, .45], [2, 5.6, 1.25, .5]];      // what floats up: which piece of flotsam, which way, how far, how big

export function createFinale({ host, F, add, grid, card, one, burst, gush, soft }) {
  const { T } = host; add('grave', grid, { fx: GRAVE, ride: 'drape', max: 2, lift: .26 }); add('soul', card, { fx: SOUL, max: 18, ride: 'up' }); add('ghosthalf', halves(T), { max: 2, length: 34, width: 11, lean: true });
  let cue = 0; const at = (x, z, h, a, b = 0) => [x + Math.cos(h) * a - Math.sin(h) * b, z + Math.sin(h) * a + Math.cos(h) * b];
  // each cue once, when its moment comes
  const play = (e, list) => { for (; cue < list.length && e.s >= list[cue][0]; cue++) if (!e.skip) list[cue][1](); };
  // planks and a barrel come up where she went, drift apart and ride the swell
  function wreckage(e, now, from, size, n = 5) {
    const t = e.s + e.after - from; if (t <= 0) return; const h = e.won ? e.foe.h : e.h, X = e.won ? e.foe.x : e.x, Z = e.won ? e.foe.z : e.z;
    for (let i = 0; i < n; i++) { const [kind, a, far, big] = PIECES[i % 5], q = t - i * .22; if (q <= 0) continue; const up = 1 - Math.exp(-q * 3) * Math.cos(q * 6), d = size * far * (1.4 + 3.4 * (1 - Math.exp(-q * .5)) + q * .06), A = a + h + i * .13 + (i > 4 ? 1 : 0); one(F.flotsam, X + Math.cos(A) * d, Z + Math.sin(A) * d, a * 2.3 + q * .12 * (i % 2 ? 1 : -1), big * (.9 + .45 * size), (up - 1) * 1.1 + .05, .34 + .10 * Math.sin(now * 1.3 + i * 2), kind); }
    const q = t - 1.9; if (q > 0) { const d = size * (2.2 + 2.6 * (1 - Math.exp(-q * .5))), A = h + 2.7; one(F.barrel, X + Math.cos(A) * d, Z + Math.sin(A) * d, 1 + q * .2, .34, -.1 - 1.4 * Math.exp(-q * 3.2) * Math.cos(q * 6) + .06 * Math.sin(now * 1.7)); }
  }
  const grave = (e, x, z, h, size, k) => { if (k > 0) one(F.grave, x, z, h, size, 0, 1, Math.min(1, k * 12) * (1 - .65 * ss(e.after, 2, 14)), Math.min(1, k)); };
  function sinking(run, now, e) {
    const q = e.size, s = e.s, side = e.side * 1.4, [X, Z] = at(e.x, e.z, e.h, .5, side);
    if (e.still) { grave(e, e.x, e.z, e.h, q, .35 + .65 * e.share); wreckage(e, now, .9, q, 3); return; }
    play(e, [[.05, () => gush(X, Z, 9 * q)], [.55, () => gush(...at(e.x, e.z, e.h, 2.2 * e.low, side), 6 * q)], [1.5, () => gush(...at(e.x, e.z, e.h, 3.4 * e.low), 5 * q)], [3.95, () => gush(e.x, e.z, 8 * q)]]);
    const [x, z] = at(e.x, e.z, e.h, 1.6 * e.low * ss(s, 2, 4)); grave(e, x, z, e.h, q, s / 4.6); wreckage(e, now, 1.7, q);
  }
  // the ghost ship: one last run of fire along her side while the furnace gutters; her back breaks; the stern fills and goes, the bow stands up, hangs, and follows. Those she held leave her
  function ghost(run, now, e) {
    const { x, z, h } = e.foe, s = e.s; if (e.still) { if (s < LONG.still) for (const k of [1, 2]) one(F.ghosthalf, x, z, h, 1, -26 * e.share ** 2, 1, k, -e.share); grave(e, x, z, h, 2, .35 + .65 * e.share); wreckage(e, now, .9, 2.4, 5); return; }
    const hit = (a, b, big) => () => { const [X, Z] = at(x, z, h, a, b); if (soft.matches) gush(X, Z, big); else burst(X, Z, big, 2); };
    play(e, [[.1, hit(-11, 4, 12)], [.5, hit(-5, -4, 13)], [.9, hit(1, 4, 15)], [1.35, hit(4, 0, 20)], [1.5, () => gush(...at(x, z, h, 2, 5), 17)], [2.5, () => gush(...at(x, z, h, -13, 0), 19)], [3.5, () => gush(...at(x, z, h, -6, 2), 13)], [5.0, () => gush(x + 1, z, 20)]]);
    const out = -clamp(ss(s, .5, 2.7) + .14 * Math.sin(s * 9) * (1 - ss(s, 1.4, 2.7)), 0, 1), snap = ss(s, 1.25, 2.1);
    const half = (pick, pitch, roll, y, along) => { const [a, b] = BREAK, c = Math.cos(pitch), n = Math.sin(pitch), d = along + a - (a * c - b * n); one(F.ghosthalf, x + Math.cos(h) * d, z + Math.sin(h) * d, h, 1, y + b - (a * n + b * c), 1, pick, out, pitch, roll); };
    const a = clamp((s - 2.0) / 2.1) ** 1.9, b = clamp((s - 3.9) / 1.6) ** 2; if (a < 1) half(2, .30 * snap + .42 * ss(s, 2, 3.8), e.side * .34 * ss(s, 1.5, 3.6), -1.6 * snap - 30 * a, -1.5 * snap - 3 * a);
    if (b < 1) half(1, -.14 * snap * (1 - ss(s, 1.9, 2.8)) + 1.12 * ss(s, 2.1, 3.9) + .03 * Math.sin(s * 4) * ss(s, 3, 3.8), -e.side * .20 * ss(s, 1.6, 3.4), -1.6 * snap - 1.5 * ss(s, 2.2, 3.8) - 27 * b, 1.5 * snap);
    grave(e, ...at(x, z, h, mix(-4, 2, ss(s, 2.5, 4.5))), h, 2.05, clamp((s - .6) / 5.4)); wreckage(e, now, 2.2, 2.3, 9);
    for (let i = 0; i < 18; i++) { const q = s + e.after - 1.6 - i * .15, life = 3.1 + (i * 7 % 5) * .25; if (q <= 0 || q >= life) continue; const u = q / life, w = i * 2.4, [X, Z] = at(x, z, h, -12 + (i * 7 % 20) * 1.2, Math.sin(w) * 3.5); one(F.soul, X + Math.sin(w + q * .9) * (.6 + 4 * u), Z - 10 * u * u, w, 3.5 + 1.0 * Math.sin(w * 3), 1.5 + 30 * u * (.35 + .65 * u), 1, .95 * Math.min(1, q * 2, (1 - u) * 2.2), 0); }
  }
  return {
    reset() { cue = 0; },
    draw(run, now, e) { if (e.s === 0) cue = 0; if (!e.won) sinking(run, now, e); else if (e.foe?.kind === 'ghost') ghost(run, now, e); },
  };
}
