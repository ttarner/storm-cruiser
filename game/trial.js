// The ship trial: simple ships sail round the player, to find out how many a phone can draw. Nothing it changes is stored.
import { createFleet } from './fleet.js';
import { longboat } from './shapes.js';
import { tr } from './tongue.js';

const TALL = 100, SPEED = 4, SPAN = 30000;                                        // metres of sea from top to bottom of the screen; m/s; ms measured

export function createTrial(host, out) {
  const { T, K, camera } = host, turn = new Float32Array(40), stamps = new Float64Array(8192);
  let n = 0, on = false, parts = null, giveBack = null, head = 0, tail = 0, since = 0, told = 0;
  const restart = () => { head = tail = 0; told = 0; };
  // true frames over time: how many were drawn in the last 30 seconds, long gaps included
  const measure = now => {
    if (head === tail) since = now; stamps[head] = now; head = (head + 1) % stamps.length; if (head === tail) tail = (tail + 1) % stamps.length;
    while (now - stamps[tail] > SPAN) tail = (tail + 1) % stamps.length;
    if (now - told < 500) return; told = now; const left = Math.ceil((SPAN - (now - since)) / 1000), drawn = (head - tail + stamps.length) % stamps.length - 1;
    out.textContent = [n ? tr('{0} ships', n) : tr('No ships'), left > 0 ? tr('Measuring, {0} s left', left) : tr('{0} frames a second', Math.round(drawn * 1000 / (now - stamps[tail]))), tr('Resolution {0}%', Math.round(host.resolution * 100)), tr('Drawing {0} ms', Math.round(host.drawing)), ...on ? [] : [tr('Tap to close')]].join('\n');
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
      on = want !== 0; if (want > 0) parts ??= [createFleet(host, { geometry: longboat(T), length: 7, width: 2 })];
      n = Math.max(0, want); for (let i = 0; i < n; i++) turn[i] = (Math.floor(i / 4) + (i % 4) * .37) / Math.ceil(n / 4) * Math.PI * 2;
      if (on && !giveBack) giveBack = [host.borrowQuality('low'), host.borrowView('iso', TALL)];
      if (!on) { giveBack?.forEach(f => f()); giveBack = null; } if (!n) { parts?.forEach(p => p.dispose()); parts = null; }
      restart(); out.hidden = false; host.frame = frame;
    },
  };
}
