// The ship trial: simple ships sail round the player, to find out how many a phone can draw. Nothing it changes is stored.
import { createFleet } from './fleet.js';
import { longboat } from './shapes.js';
import { tr } from './tongue.js';

const TALL = 100, SPEED = 4, SPAN = 30000, ISLE = [185, 110, .4];                                        // metres of sea from top to bottom of the screen; m/s; ms measured

export function createTrial(host, out) {
  const { T, K, camera } = host, turn = new Float32Array(40), stamps = new Float64Array(8192);
  let n = 0, on = false, fleet = null, giveBack = null, head = 0, tail = 0, since = 0, told = 0;
  const restart = () => { head = tail = 0; told = 0; };
  // true frames over time: how many were drawn in the last 30 seconds, long gaps included
  const measure = now => {
    if (!host.settled) return restart();                                         // the sea is being painted again: no picture of that time counts
    if (head === tail) since = now; stamps[head] = now; head = (head + 1) % stamps.length; if (head === tail) tail = (tail + 1) % stamps.length;
    while (now - stamps[tail] > SPAN) tail = (tail + 1) % stamps.length;
    if (now - told < 500) return; told = now; const left = Math.ceil((SPAN - (now - since)) / 1000), drawn = (head - tail + stamps.length) % stamps.length - 1, due = host.span * 1.5; let late = 0;
    for (let i = 0, a = tail; i < drawn; i++) { const b = (a + 1) % stamps.length; if (stamps[b] - stamps[a] > due) late++; a = b; }      // a rate alone hides a stumble: the eye sees it
    out.textContent = [n ? tr('{0} ships', n) : tr('No ships'), left > 0 ? tr('Measuring, {0} s left', left) : tr('{0} frames a second', Math.round(drawn * 1000 / (now - stamps[tail]))), `${tr('Quality')}: ${host.quality}`, tr('Resolution {0}%', Math.round(host.resolution * 100)), tr('Late pictures: {0}', late), tr('Drawing {0} ms', Math.round(host.drawing)), ...on ? [] : [tr('Tap to close')]].join('\n');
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
  // what each part of a picture costs on this device: everything first, then the same view with one part more or less: how many pictures a second reached the screen, and how many of them came late. Not the ms of the drawing: a phone slows its graphics chip down until the work fills the picture, so they say the same for much and for little. Everything again at the end tells how much the heat slows it down
  const PARTS = () => [['', tr('Everything')], ['ships', tr('{0} ships', 10)], ['isle', tr('By an island')], ['brush', tr('No strokes')], ['bed', tr('Coarser scene')], ['scene', tr('No scene')], ['mirror', tr('No reflections')], ['sim', tr('No waves')], ['', tr('Everything')]], nap = ms => new Promise(r => setTimeout(r, ms));
  let run = 0;
  const parts = async (trial, long = 4000) => {
    trial.set(-1); const me = ++run, lines = [tr('Pictures a second (late)')], seen = [], fleet10 = createFleet(host, { geometry: longboat(T), length: 7, width: 2 }); let away = null; host.frame = (dt, now) => { seen.push(now); }; out.textContent = tr('Measure each part');
    const back = () => { if (away) { [K.x, K.z, K.h] = away; away = null; K.vx = K.vz = 0; host.place(); } }, end = () => { back(); fleet10.dispose(); host.leave(); };
    for (let i = 0; !host.settled || i < 4; i++) { await nap(250); if (me !== run) return end(); }
    for (const [what, name] of PARTS()) {
      back(); host.leave(what); fleet10.count = what === 'ships' ? 10 : 0; for (let i = 0; i < fleet10.count; i++) { const a = i * .628, r = 16 + i % 3 * 10; fleet10.set(i, K.x + Math.cos(a) * r, K.z + Math.sin(a) * r, a); } fleet10.commit();
      if (what === 'isle') { away = [K.x, K.z, K.h]; [K.x, K.z, K.h] = ISLE; K.vx = K.vz = 0; host.place(); }
      await nap(lines.length > 1 ? 900 : 1800); seen.length = 0; let t = 0; while (t < long || seen.length < 2) { await nap(100); if (me !== run) return end(); if (!document.hidden && host.playing) t += 100; else seen.length = t = 0; }
      const gaps = seen.slice(1).map((t, i) => t - seen[i]), due = host.span * 1.5; lines.push(`${name}: ${Math.round(gaps.length * 1000 / (seen.at(-1) - seen[0]))} (${gaps.filter(g => g > due).length})`); out.textContent = lines.join('\n');
    }
    run = 0; end(); trial.set(0); host.frame = null; out.textContent = [...lines, tr('Tap to close')].join('\n');
  };
  const trial = {
    parts: long => parts(trial, long),
    get count() { return n; }, get fleet() { return fleet; },
    // 0 is off: the ships go and the graphics, view and zoom are as they were. The readout stays until it is tapped.
    // -1 is the same sea and view without ships, to compare
    set(want) {
      if (run) run++;
      on = want !== 0; if (want > 0) fleet ??= [createFleet(host, { geometry: longboat(T), length: 7, width: 2 })];
      n = Math.max(0, want); for (let i = 0; i < n; i++) turn[i] = (Math.floor(i / 4) + (i % 4) * .37) / Math.ceil(n / 4) * Math.PI * 2;
      if (on && !giveBack) giveBack = [host.borrowView('iso', TALL)];
      if (!on) { giveBack?.forEach(f => f()); giveBack = null; } if (!n) { fleet?.forEach(p => p.dispose()); fleet = null; }
      restart(); out.hidden = false; host.frame = frame;
    },
  };
  return trial;
}
