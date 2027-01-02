// The ship trial: simple ships sail round the player, to find out how many a phone can draw. Nothing it changes is stored.
import { createFleet } from './fleet.js';
import { longboat } from './shapes.js';
import { tr } from './tongue.js';

const TALL = 100, SPEED = 4, SPAN = 30000;                                        // metres of sea from top to bottom of the screen; m/s; ms measured

export function createTrial(host, out) {
  const { T, K, camera } = host, turn = new Float32Array(40), stamps = new Float64Array(8192);
  let n = 0, on = false, fleet = null, giveBack = null, head = 0, tail = 0, since = 0, told = 0;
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
      const x = K.x + (r + y) * Math.SQRT1_2, z = K.z + (r - y) * Math.SQRT1_2, h = Math.atan2(rx - ry, rx + ry); for (const p of fleet) p.set(i, x, z, h);
    }
    for (const p of fleet) { p.count = n; p.commit(); }
  };
  const frame = (dt, now) => { if (n) sail(dt); measure(now); };
  document.addEventListener('visibilitychange', restart);                        // a hidden tab draws nothing, which says nothing about the ships
  out.onclick = () => { if (!on) { out.hidden = true; if (host.frame === frame) host.frame = null; } };
  // what each part of a picture costs on this device: everything first, then the same view with one part left out at a time, in ms the device draws. The middle of what it took, for two seconds each
  const PARTS = () => [['', tr('Everything')], ['brush', tr('No strokes')], ['bed', tr('Coarser scene')], ['scene', tr('No scene')], ['mirror', tr('No reflections')], ['sim', tr('No waves')], ['page', tr('No instruments')], ['half', tr('Half resolution')], ['', tr('Everything')]], nap = ms => new Promise(r => setTimeout(r, ms));
  let run = 0;
  const parts = async (trial, long = 2000) => {
    trial.set(-1); const me = ++run; const lines = []; host.frame = null; out.textContent = tr('Measure each part');
    for (let i = 0; !host.settled || i < 4; i++) { await nap(250); if (me !== run) return; }
    for (const [what, name] of PARTS()) {
      host.leave(what); await nap(lines.length ? 700 : 1800); host.gauge.ms = []; let t = 0; while (t < long || !host.gauge.ms.length) { await nap(100); if (me !== run) return void host.leave(); if (!document.hidden && host.playing) t += 100; }
      const ms = host.gauge.ms.sort((a, b) => a - b); lines.push(`${name}: ${ms[ms.length >> 1].toFixed(1)} ms`); out.textContent = lines.join('\n');
    }
    run = 0; host.leave(); host.gauge.ms = null; trial.set(0); host.frame = null; out.textContent = [...lines, tr('Tap to close')].join('\n');
  };
  const trial = {
    parts: long => parts(trial, long),
    get count() { return n; }, get fleet() { return fleet; },
    // 0 is off: the ships go and the graphics, view and zoom are as they were. The readout stays until it is tapped.
    // -1 is the same sea and view without ships, to compare
    set(want) {
      if (run) { run++; host.leave(); host.gauge.ms = null; }
      on = want !== 0; if (want > 0) fleet ??= [createFleet(host, { geometry: longboat(T), length: 7, width: 2 })];
      n = Math.max(0, want); for (let i = 0; i < n; i++) turn[i] = (Math.floor(i / 4) + (i % 4) * .37) / Math.ceil(n / 4) * Math.PI * 2;
      if (on && !giveBack) giveBack = [host.borrowQuality('low'), host.borrowView('iso', TALL)];
      if (!on) { giveBack?.forEach(f => f()); giveBack = null; } if (!n) { fleet?.forEach(p => p.dispose()); fleet = null; }
      restart(); out.hidden = false; host.frame = frame;
    },
  };
  return trial;
}
