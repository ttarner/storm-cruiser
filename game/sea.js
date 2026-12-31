// What the sea itself does to a ship: warned blows, walls of water, and currents. Pure rules, no drawing.
import { toKeel, SHIP } from './enemies.js';

export const FLOW = { edge: 14, ease: 1.6 };                                              // metres over which a band of current grows to its strength; how fast the water takes hold of a ship, a second
const len = (a, b) => Math.sqrt(a * a + b * b);

// kind: 'bolt', 'jaws', 'tail', and 'tide' which lets a wall of water go. o: { aim, harm, by } and r for a circle, or h, long and half for a road
export function mark(run, kind, x, z, o) { const m = { id: run.next.id++, kind, x, z, h: 0, r: 0, long: 0, half: 0, t: 0, ...o }; run.marks.push(m); run.events.push({ type: 'mark', kind, x, z }); return m; }
export function inMark(m, s, gap = 0) {
  if (!m.long) return toKeel(s, m.x, m.z) < m.r + gap;
  const c = Math.cos(m.h), n = Math.sin(m.h), p = Math.cos(s.h), q = Math.sin(s.h);
  for (const k of [-1, 0, 1]) { const dx = s.x + p * k * SHIP.half - m.x, dz = s.z + q * k * SHIP.half - m.z, a = dx * c + dz * n; if (a > -gap && a < m.long + gap && Math.abs(dz * c - dx * n) < m.half + gap) return true; }
  return false;
}
export const inTide = (w, s) => { const dx = s.x - w.x, dz = s.z - w.z, c = Math.cos(w.h), n = Math.sin(w.h); return Math.abs(dx * c + dz * n) < 3 && Math.abs(dz * c - dx * n) < w.half; };

export function seaStep(run, dt, route, hurt) {
  for (let i = run.marks.length - 1; i >= 0; i--) {
    const m = run.marks[i]; m.t += dt; if (m.t < m.aim) continue; run.marks.splice(i, 1);
    if (m.kind === 'tide') { run.tides.push({ id: m.id, x: m.x, z: m.z, h: m.h, t: 0, half: m.half, speed: m.speed, life: m.long / m.speed, harm: m.harm, by: m.by, hit: false }); run.events.push({ type: 'tide', x: m.x, z: m.z }); continue; }
    run.events.push({ type: 'strike', kind: m.kind, x: m.x, z: m.z, r: m.r || m.half }); if (inMark(m, run.ship)) hurt(run, m.by, m.harm, m.long ? run.ship : m);
  }
  for (let i = run.tides.length - 1; i >= 0; i--) {
    const w = run.tides[i]; w.t += dt; w.x += Math.cos(w.h) * w.speed * dt; w.z += Math.sin(w.h) * w.speed * dt;
    if (!w.hit && inTide(w, run.ship)) { w.hit = true; hurt(run, w.by, w.harm, w); }       // one blow each; a dodge goes through it
    if (w.t >= w.life) run.tides.splice(i, 1);
  }
  current(run, route, dt);
}

export const bandAt = (route, along) => (route.currents || []).find(b => along > b.from && along < b.to);
// where the water carries her: a band across the way, the turning sea round the witch's island, jaws that drink, a wind that drives
function current(run, route, dt) {
  let x = 0, z = 0; const s = run.ship, b = run.boss;
  if (b) {
    if (b.flow) { const dx = s.x - route.rock.x, dz = s.z - route.rock.z, d = len(dx, dz) || 1, k = b.flow * Math.min(1, d / 30); x = -dz / d * k - dx / d * Math.abs(k) * .2; z = dx / d * k - dz / d * Math.abs(k) * .2; }
    if (b.pull) { const dx = b.pull.x - s.x, dz = b.pull.z - s.z, d = len(dx, dz) || 1, k = b.pull.v * Math.min(1, d / 6) * Math.max(0, 1 - d / 60); x += dx / d * k; z += dz / d * k; }
    if (b.gust) { x += b.gust.x; z += b.gust.z; }
  } else {
    const q = bandAt(route, run.along), id = q ? q.from : 0; if (q) x = q.push * Math.min(1, (run.along - q.from) / FLOW.edge, (q.to - run.along) / FLOW.edge);
    if (id !== run.band) { run.band = id; run.events.push({ type: 'current', push: q ? q.push : 0 }); }
  }
  const k = Math.min(1, dt * FLOW.ease), c = run.current; c.x += (x - c.x) * k; c.z += (z - c.z) * k; if (!x && !z && Math.abs(c.x) + Math.abs(c.z) < .01) c.x = c.z = 0;
}
