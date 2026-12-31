// The storm that chases from behind. Its front is a value of `along`, metres from the start line. At the end of the route it stops and closes round the arena. Pure rules, no drawing.
import { acrossOf } from './route.js';
export const STORM = { from: -130, slow: .86, fast: .97, over: 480, drain: 4, back: 120 };         // metres, shares of Vref, seconds, hull a second, metres that a lighthouse drives it back

export const stormSpeed = (t, vref) => vref * (STORM.slow + (STORM.fast - STORM.slow) * Math.min(1, Math.max(0, t / STORM.over)));

// a lighthouse drives it back, but never further than where it began. Gives the metres
export function driveBack(run) { const to = Math.max(STORM.from, run.storm - STORM.back), a = run.storm - to; run.storm = to; return Math.max(0, a); }

// t is the time at the end of this step; hurt(run, by, amount) takes the hull
export function stormStep(run, dt, route, hurt) {
  if (run.boss) {
    const a = route.arena, d = Math.hypot(run.along - a.along, acrossOf(run.ship.x, run.ship.z) - a.across); run.boss.t += dt;
    run.boss.wall = run.boss.t < 5 ? Math.max(a.r, a.r + 60 - run.boss.t * 15) : Math.max(a.r - (run.boss.tight || 0), run.boss.wall - 2.5 * dt); run.inStorm = d > run.boss.wall;              // it closes in over four seconds
  } else {
    run.storm += stormSpeed(run.t - dt / 2, route.vref) * (route.pace || 1) * dt * (run.up.greed ? 1.05 : 1);
    run.inStorm = run.along < run.storm;
  }
  if (run.inStorm) hurt(run, 'storm', STORM.drain * dt);
}
