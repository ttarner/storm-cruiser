// The storm that chases from behind. Its front is a value of `along`, metres from the start line. Pure rules, no drawing.
export const STORM = { from: -90, slow: .96, fast: .98, over: 220, drain: 4 };          // metres, shares of Vref, seconds, hull a second

export const stormSpeed = (t, vref) => vref * (STORM.slow + (STORM.fast - STORM.slow) * Math.min(1, Math.max(0, t / STORM.over)));

// t is the time at the end of this step; hurt(run, by, amount) takes the hull
export function stormStep(run, dt, route, hurt) {
  run.storm += stormSpeed(run.t - dt / 2, route.vref) * dt;
  run.inStorm = run.along < run.storm;
  if (run.inStorm) hurt(run, 'storm', STORM.drain * dt);
}
