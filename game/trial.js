// The ship trial: simple ships sail round the player, to find out how many a phone can draw. Nothing it changes is stored.
import { createFleet, facets } from './fleet.js';

const TALL = 100, SPEED = 4, SPAN = 30000;                                        // metres of sea from top to bottom of the screen; m/s; ms measured

export const shipShapes = T => {
  const wood = [.20, .085, .035], dark = [.10, .042, .02], deck = [.34, .20, .10], red = [.50, .035, .025], cream = [.72, .60, .40], hull = [], sail = [];
  const st = [[-3.7, 1.5, .06, .35], [-2.6, .85, .72, -.35], [0, .62, 1, -.45], [2.6, .85, .72, -.35], [3.8, 1.8, .05, .35]];    // x, rail height, half width, keel height
  for (let i = 0; i < 4; i++) {
    const [x, y, w, k] = st[i], [X, Y, W, Kl] = st[i + 1], m = (y + k) / 2, M = (Y + Kl) / 2;
    for (const s of [-1, 1]) hull.push([dark, [x, k, 0], [X, Kl, 0], [X, M, W * .9 * s], [x, m, w * .9 * s]], [wood, [x, m, w * .9 * s], [X, M, W * .9 * s], [X, Y, W * s], [x, y, w * s]]);
    hull.push([deck, [x, y - .22, -w], [X, Y - .22, -W], [X, Y - .22, W], [x, y - .22, w]]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -1.9 + i * 1.05; hull.push([i % 2 ? red : cream, [x, .32, 1.04 * s], [x + .7, .32, 1.04 * s], [x + .7, .95, 1.04 * s], [x, .95, 1.04 * s]]); }
  hull.push([dark, [-.08, .3, 0], [.08, .3, 0], [.08, 5.4, 0], [-.08, 5.4, 0]], [dark, [0, .3, -.08], [0, .3, .08], [0, 5.4, .08], [0, 5.4, -.08]]);
  for (let i = 0; i < 6; i++) { const z = -1.8 + i * .6, b = v => .15 + .75 * Math.cos(v / 1.8 * 1.3); sail.push([i % 2 ? cream : red, [.12, 5.1, z], [.12, 5.1, z + .6], [b(z + .6), 3, z + .6], [b(z), 3, z]], [i % 2 ? cream : red, [b(z), 3, z], [b(z + .6), 3, z + .6], [.3, 1.5, z + .6], [.3, 1.5, z]]); }
  return [facets(T, hull), facets(T, sail)];
};

export function createTrial(host, out) {
  const { T, K, camera } = host, turn = new Float32Array(40), stamps = new Float64Array(8192);
  let n = 0, on = false, parts = null, giveBack = null, head = 0, tail = 0, since = 0, told = 0;
  const restart = () => { head = tail = 0; told = 0; };
  // true frames over time: how many were drawn in the last 30 seconds, long gaps included
  const measure = now => {
    if (head === tail) since = now; stamps[head] = now; head = (head + 1) % stamps.length; if (head === tail) tail = (tail + 1) % stamps.length;
    while (now - stamps[tail] > SPAN) tail = (tail + 1) % stamps.length;
    if (now - told < 500) return; told = now; const left = Math.ceil((SPAN - (now - since)) / 1000), drawn = (head - tail + stamps.length) % stamps.length - 1;
    out.textContent = `${n ? n + ' ships' : 'No ships'}\n${left > 0 ? `Measuring, ${left} s left` : `${Math.round(drawn * 1000 / (now - stamps[tail]))} frames a second`}\nResolution ${Math.round(host.resolution * 100)}%${on ? '' : '\nTap to close'}`;
  };
  // four loops round the player, long up the screen when that is where the room is. Isometric looks north-east
  const sail = dt => {
    const wide = Math.min(62, TALL * camera.aspect * .45), long = 66;
    for (let i = 0; i < n; i++) {
      const loop = i % 4, k = .46 + loop * .18, dir = loop % 2 ? 1 : -1, a = turn[i], c = Math.cos(a), s = Math.sin(a), rx = -s * wide * k * dir, ry = c * long * k * dir, r = c * wide * k, y = s * long * k;
      turn[i] = (a + dir * SPEED * dt / Math.hypot(rx, ry)) % (Math.PI * 2);
      const x = K.x + (r + y) * Math.SQRT1_2, z = K.z + (r - y) * Math.SQRT1_2, h = Math.atan2(rx - ry, rx + ry); for (const p of parts) p.set(i, x, z, h);
    }
    for (const p of parts) { p.count = n; p.commit(); }
  };
  const frame = (dt, now) => { if (n) sail(dt); measure(now); };
  document.addEventListener('visibilitychange', restart);                        // a hidden tab draws nothing, which says nothing about the ships
  out.onclick = () => { if (!on) { out.hidden = true; if (host.frame === frame) host.frame = null; } };
  return {
    get count() { return n; }, get parts() { return parts; },
    // 0 is off: the ships go and the graphics, view and zoom are as they were. The readout stays until it is tapped.
    // -1 is the same sea and view without ships, to compare
    set(want) {
      on = want !== 0; if (want > 0) parts ??= shipShapes(T).map(geometry => createFleet(host, { geometry, length: 7, width: 2 }));
      n = Math.max(0, want); for (let i = 0; i < n; i++) turn[i] = (Math.floor(i / 4) + (i % 4) * .37) / Math.ceil(n / 4) * Math.PI * 2;
      if (on && !giveBack) giveBack = [host.borrowQuality('low'), host.borrowView('iso', TALL)];
      if (!on) { giveBack?.forEach(f => f()); giveBack = null; } if (!n) { parts?.forEach(p => p.dispose()); parts = null; }
      restart(); out.hidden = false; host.frame = frame;
    },
  };
}
