// Joins the rules, the drawing, the screen and the boat of index.html into a playable voyage. Everything it changes in the page it gives back, and nothing is stored.
import { ROUTE } from './route.js';
import { newRun, runStep, makeRnd, STEP } from './run.js';
import { createScene } from './scene.js';
import { createScreen } from './screen.js';

const TALL = 100, AHEAD = 28, EASE = .25, LEVEL = .5, SINK = 3;            // metres of view height; how far ahead of the ship the camera looks, which puts her a third from the bottom; seconds the camera takes to follow; its height; seconds to go down
const WEATHER = 'Trade wind', GUST = 17, MOST = 12, SAILS = 4;             // a throw in metres, as in magic.gust; most steps in one frame; what the sails give through the water, in m/s: magic carries her the rest of the way to vref

export function createVoyage(host, ui) {
  const { T, K, camera, magic, wind, aim } = host, QA = window.__qa || {}, root = document.documentElement;
  const scene = createScene(host), screen = createScreen(ui, { again: () => begin(), leave: () => leave(), pause: () => host.pause() });
  const act = { x: 0, z: 0, h: 0, vx: 0, vz: 0, u: 0, aground: false, dodge: 0, cast: -1, pick: null }, points = ROUTE.islands.map(i => ({ id: i.id, x: 0, y: 0, on: false, metres: 0 })), v = new T.Vector3();
  const slope = Math.asin(1 / Math.sqrt(3)), sin = Math.sin(slope), cos = Math.cos(slope);                                      // as in the isometric view, but looking along the lane
  const read = { knots: 0, wind: 0, from: '', turn: 0 };                      // speed over the ground and the wind where she is, as in free sailing
  let on = false, run = null, rnd = null, acc = 0, over = 0, first = 0, last = 0, drawn = 0, took = 0, most = 0, told = '', cx = 0, cz = 0, saved = null;

  // for the pause menu: true frames, and what the game's own work costs, over stretches of ten seconds without a pause
  function count(now, ms) {
    if (!drawn) first = now; last = now; drawn++; took += ms; most = Math.max(most, run.foes.length);
    if (now - first >= 1e4) { tell(); drawn = took = most = 0; } else if (!told && now - first >= 1e3) tell();
  }
  function tell() {
    told = `${Math.round((drawn - 1) * 1000 / (last - first))} frames a second, resolution ${Math.round(host.resolution * 100)}%\nGame rules and drawing ${(took / drawn).toFixed(1)} ms, up to ${most} enemies`;
  }
  function facts() { if (last - first > 3e3) tell(); drawn = took = most = 0; return told; }
  function look(k) {
    cx += (K.x - cx) * k; cz += (K.z - cz) * k; const d = TALL / (2 * Math.tan(camera.fov * Math.PI / 360));
    aim.set(cx, LEVEL, cz - AHEAD); camera.position.set(cx, LEVEL + d * sin, cz - AHEAD + d * cos); camera.lookAt(aim); camera.updateMatrixWorld();
  }
  // the side to be thrown to, -1 port or 1 starboard: the way the helm is held, or else the side with more room
  function side() {
    if (Math.abs(K.side) > .15) return Math.sign(K.side); const px = -Math.sin(K.h), pz = Math.cos(K.h);
    const room = s => {
      let r = -Math.abs(K.x + px * s * GUST - ROUTE.start.x) * .02;                                                         // all else equal, towards the lane
      for (const d of [6, 12, GUST, GUST + 6]) if (host.groundAt(K.x + px * s * d, K.z + pz * s * d) > -2.5) r -= 20;
      for (const f of run.foes) { const dx = f.x - K.x, dz = f.z - K.z, out = (dx * px + dz * pz) * s, along = dx * pz - dz * px; if (out > 0 && Math.abs(along) < 22) r -= Math.max(0, 1 - out / 40) * (f.kind === 'tentacle' ? 6 : 2); }
      return r;
    };
    return room(1) >= room(-1) ? 1 : -1;
  }
  function step() {
    const i = screen.input(), was = run.phase; if (was !== 'sailing' && was !== 'choosing') return;
    act.x = K.x; act.z = K.z; act.h = K.h; act.vx = K.vx * magic.boost; act.vz = K.vz * magic.boost; act.u = K.u * magic.boost; act.aground = !!K.aground; act.cast = i.cast; act.pick = i.pick; act.dodge = i.dodge ? side() : 0;
    runStep(run, act, STEP, rnd);
    for (const e of run.events) { if (e.type === 'dodge') magic.gust(e.side); scene.event(e); }
    if (run.phase === was) return;
    host.still = run.phase === 'choosing'; drawn = took = most = 0; if (run.phase === 'won' || run.phase === 'sunk') { over = 0; magic.idle = true; magic.pace = 0; }
  }
  function frame(dt, now) {
    try {
      const t0 = performance.now();
      if (run.phase === 'choosing') step();                                                                                   // the sea stands still, only the answer counts
      else for (acc = Math.min(acc + dt, MOST * STEP); acc >= STEP - 1e-6 && run.phase !== 'choosing'; acc -= STEP) step();
      if (dt && run.phase === 'sunk') { over = Math.min(SINK, over + dt); const d = over / SINK; host.boat.position.y -= d * d * 13; host.boat.rotation.z += d * .35; host.boat.updateMatrixWorld(true); }
      look(1 - Math.exp(-dt / EASE)); scene.draw(run, dt, cx);
      const w = innerWidth, h = w / camera.aspect;
      for (let i = 0; i < points.length; i++) {
        const p = points[i], o = ROUTE.islands[i], d = Math.hypot(o.x - K.x, o.z - K.z), k = Math.min(1, o.ring / d); p.metres = Math.max(0, d - o.ring);   // to the ring, which is where it counts
        v.set(o.x + (K.x - o.x) * k, 0, o.z + (K.z - o.z) * k).project(camera); p.on = Math.abs(v.x) < .92 && Math.abs(v.y) < .8;                                                    // the near side of the ring is in view, so no arrow is needed
        v.set(o.x, 0, o.z).project(camera); p.x = (v.x + 1) / 2 * w; p.y = (1 - v.y) / 2 * h; if (Math.abs(v.x) < .92 && Math.abs(v.y) < .8) p.on = true;
      }
      read.knots = Math.abs(K.u * magic.boost) * 1.944; read.wind = host.windAt(K.x, K.z) * 1.944; read.from = host.windFrom(); read.turn = wind.dir * 180 / Math.PI;
      screen.draw(run, dt || (host.playing ? STEP : 0), points, read); if (dt && run.phase === 'sailing') count(now, performance.now() - t0);
    } catch (e) { leave(); throw e; }                                                                                           // never leave the player in half a voyage
  }
  function begin() {
    const seed = QA.seed ?? Math.random() * 2 ** 32 >>> 0, s = ROUTE.start;
    run = newRun(seed, QA.spells ? { spells: QA.spells } : {}); rnd = makeRnd(seed); acc = over = drawn = took = most = 0; told = '';                             // __qa.spells is for tests: it can start with 'lightning'
    magic.gust(0); magic.idle = false; magic.pace = SAILS; magic.boost = ROUTE.vref / SAILS; magic.wind = s.h; host.still = false; if (!host.playing) host.pause();
    Object.assign(K, { x: s.x, z: s.z, h: s.h, vx: 0, vz: -SAILS, u: SAILS, aground: false }); host.setCraft('yacht'); K.thr = 1;
    screen.input(); scene.reset(); look(1);
  }
  function start() {
    if (on) return; on = true; saved = { craft: host.craft, playing: host.playing, S: { ...host.S }, K: { ...K }, wind: { ...wind }, view: host.borrowView('iso', TALL, true) };
    try {
      root.classList.add('voyage'); host.setWeather({ ...host.presets[WEATHER], speed: 1 }); wind.dir = wind.sea = ROUTE.start.h;
      begin(); screen.show(); host.frame = frame;
    } catch (e) { leave(); throw e; }
  }
  function leave() {
    if (!on) return; on = false; host.frame = null; host.still = false; magic.gust(0); magic.idle = false; magic.pace = 0; magic.boost = 1; magic.wind = null;
    screen.hide(); scene.hide(); root.classList.remove('voyage');
    Object.assign(wind, saved.wind); host.setWeather(saved.S); Object.assign(K, saved.K); host.setCraft(saved.craft); Object.assign(K, saved.K); saved.view(); host.place();      // twice: changing craft clears the helm and slows the boat
    if (host.playing !== saved.playing) host.pause(); saved = null; host.home?.();
  }
  document.addEventListener('visibilitychange', () => { if (on && document.hidden && host.playing && run.phase === 'sailing') host.pause(); });   // nobody should come back into the middle of a fight
  return { start, leave, begin, frame, facts, scene, act, points, snap: () => look(1), get on() { return on; }, get run() { return run; } };
}
