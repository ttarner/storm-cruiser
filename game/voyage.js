// Joins the rules, the drawing, the screen and the boat of index.html into a playable voyage. Everything it changes in the page it gives back. What stays between voyages is the harbour's.
import { ROUTE, place, landOf, acrossOf } from './route.js';
import { newRun, runStep, makeRnd, routeOf, STEP } from './run.js';
import { SPELLS } from './spells.js';
import { createScene } from './scene.js';
import { createSky } from './sky.js';
import { createEnding, disperse } from './ending.js';
import { createScreen } from './screen.js';
import { createNotes } from './notes.js';
import { tr } from './tongue.js';

const TALL = 100, AHEAD = 28, EASE = .25, LEVEL = .5;            // metres of view height; how far ahead of the ship the camera looks, which puts her a third from the bottom; seconds the camera takes to follow; its height
const SEEN = 460, DOCK = 12;                                               // metres at which an island gets its arrow; how near a floating market lets her come
const GUST = 17, MOST = 12, SAILS = 4;             // a throw in metres, as in magic.gust; most steps in one frame; what the sails give through the water, in m/s: magic carries her the rest of the way to vref

export function createVoyage(host, ui, harbour) {
  const { T, K, camera, magic, wind, aim } = host, QA = window.__qa || {}, root = document.documentElement;
  const sky = createSky(host), scene = createScene(host), screen = createScreen(ui, { again: id => { if (id) harbour.pickRoute(id); begin(); }, leave: () => leave(), dock: () => { leave(); host.dock?.(); }, nth: () => harbour.nth, cut: () => host.hear?.({ type: 'cut' }, run, 0), lost: () => harbour.save.voyages - harbour.save.won, end: run => tale ||= harbour.bank(run), pause: () => host.pause(), ended: () => ending.over, hurry: () => ending.hurry() }), ending = createEnding(host);      // ended: the last page may open; hurry: the player would rather see it now
  const act = { x: 0, z: 0, h: 0, vx: 0, vz: 0, u: 0, aground: false, dodge: 0, cast: -1, pick: null }, points = Object.assign([], { ships: [] }), v = new T.Vector3();
  const slope = Math.asin(1 / Math.sqrt(3)), sin = Math.sin(slope), cos = Math.cos(slope);                                      // as in the isometric view, but looking along the lane
  let notes = null, note = '';                                                // what is scratched into the brass for a newcomer, see notes.js
  const read = { knots: 0, wind: 0, from: '', turn: 0 };                      // speed over the ground and the wind where she is, as in free sailing
  let on = false, run = null, route = ROUTE, raising = 0, tries = 0, seaTo = 0, helm = 0, rnd = null, acc = 0, first = 0, last = 0, drawn = 0, took = 0, most = 0, blow = null, slain = null, told = '', tale = null, light = false, cx = 0, cz = 0, saved = null;

  // for the pause menu: true frames, and what the game's own work costs, over stretches of ten seconds without a pause
  function count(now, ms) {
    if (!drawn) first = now; last = now; drawn++; took += ms; most = Math.max(most, run.foes.length);
    if (now - first >= 1e4) { tell(); drawn = took = most = 0; } else if (!told && now - first >= 1e3) tell();
  }
  function tell() {
    told = tr('{0} frames a second, resolution {1}%', Math.round((drawn - 1) * 1000 / (last - first)), Math.round(host.resolution * 100)) + '\n' + tr('Game rules and drawing {0} ms, up to {1} enemies', (took / Math.max(1, drawn)).toFixed(1), most);
  }
  function facts() { if (last - first > 3e3) tell(); drawn = took = most = 0; return told; }
  // upright, a phone shows 23 m to each side: near a special island the view leans over to show what stands on it, and keeps the ship on the screen
  function lean() {
    if (!run || run.boss) return 0; const half = TALL / 2 * camera.aspect; let far = 75, to = 0;
    for (const o of route.islands) { const dx = o.x - K.x, d = Math.hypot(dx, o.z - K.z); if (d < far) { far = d; to = Math.sign(dx) * Math.max(0, Math.min(Math.abs(dx) - half + 11, half - 8)); } }
    return to * T.MathUtils.smoothstep(75 - far, 0, 25);
  }
  function look(k) {
    cx += (K.x + lean() - cx) * k; cz += (K.z - cz) * k; const e = ending.view(camera.aspect), mix = T.MathUtils.lerp, x = mix(cx, e.x, e.k), z = mix(cz - AHEAD, e.z, e.k), tall = mix(TALL, e.tall, e.k), d = tall / (2 * Math.tan(camera.fov * Math.PI / 360)); ending.mid = e.k ? { x, z: z + AHEAD * tall / TALL, tall } : null;
    aim.set(x, LEVEL, z); camera.position.set(x, LEVEL + d * sin, z + d * cos); camera.lookAt(aim); camera.updateMatrixWorld();
  }
  // the side to be thrown to, -1 port or 1 starboard: the way the helm is held, or else the side with more room
  function side() {
    if (Math.abs(K.side) > .15) return Math.sign(K.side); const px = -Math.sin(K.h), pz = Math.cos(K.h);
    const room = s => {
      let r = -Math.abs(K.x + px * s * GUST - ROUTE.start.x) * .02;                                                         // all else equal, towards the lane
      for (const d of [6, 12, GUST, GUST + 6]) if (host.groundAt(K.x + px * s * d, K.z + pz * s * d) > -2.5) r -= 20;
      for (const f of run.foes) { const dx = f.x - K.x, dz = f.z - K.z, out = (dx * px + dz * pz) * s, along = dx * pz - dz * px; if (out > 0 && Math.abs(along) < 22) r -= Math.max(0, 1 - out / 40) * (f.kind === 'longboat' ? 2 : 6); }
      return r;
    };
    return room(1) >= room(-1) ? 1 : -1;
  }
  function step() {
    const i = screen.input(), was = run.phase; if (was !== 'sailing' && was !== 'choosing') return;
    act.x = K.x; act.z = K.z; act.h = K.h; act.vx = K.vx * magic.boost; act.vz = K.vz * magic.boost; act.u = K.u * magic.boost; act.aground = !!K.aground; act.cast = i.cast; act.pick = i.pick; act.dodge = i.dodge ? side() : 0;
    runStep(run, act, STEP, rnd, route); note = notes ? notes.watch(run, act, STEP, route) : '';
    for (const e of run.events) { if (e.type === 'hurt' && e.amount) blow = e.x === undefined ? null : e; else if (e.type === 'sunk' && e.kind === run.boss?.kind) slain = e; if (e.type === 'dodge') { if (run.craft === 'cruiser') magic.burst?.(); else if (run.craft === 'galley') magic.spin?.(e.side); else magic.gust(e.side); } scene.event(e); screen.event(e); host.hear?.(e, run, cx); if (e.type === 'boss') { seaTo = wind.sea; helm = K.h; } }
    if (run.phase === was) return; if (was === 'choosing') aside();
    host.still = run.phase === 'choosing'; drawn = took = most = 0; if (run.phase === 'won' || run.phase === 'sunk') { ending.start(run, blow, slain); magic.idle = true; magic.pace = 0; }
  }
  // what the magic does to her: the cursed wind drives her faster, and round the ghost ship the wind is always behind her, so that she can turn anywhere
  function drive(dt) {
    if (!ending.won) sky.follow(run.along / ROUTE.length, !!run.boss); magic.drift = run.phase === 'sailing' ? run.current : null;
    magic.boost = ROUTE.vref / SAILS * (run.wind.left > 0 ? SPELLS.wind.faster : 1);
    if (run.boss && run.phase === 'sailing') { const d = Math.atan2(Math.sin(K.h - helm), Math.cos(K.h - helm)); helm += d * Math.min(1, dt * 4); magic.wind = helm; wind.sea = seaTo; }      // the waves keep their course: turning them round with her would cost a new sea each frame
    for (const i of route.islands) if (i.kind === 'merchant') { const dx = K.x - i.x, dz = K.z - i.z, d = Math.hypot(dx, dz) || 1; if (d < DOCK) { K.x = i.x + dx / d * DOCK; K.z = i.z + dz / d * DOCK; } }
  }
  // arrows: the islands still ahead, and the ghost ship
  function hull(n, x, z, r) { const s = points.ships[n] ||= { x: 0, y: 0, r: 0 }, w = innerWidth; v.set(x + r, 3, z).project(camera); const e = v.x; v.set(x, 3, z).project(camera); s.x = (v.x + 1) / 2 * w; s.y = (1 - v.y) / 2 * w / camera.aspect; s.r = Math.abs(e - v.x) / 2 * w; }
  function aims() {
    const w = innerWidth, h = w / camera.aspect; let n = 0;
    const put = (id, kind, x, z, ring) => {
      const p = points[n] ||= { id: '', kind: '', x: 0, y: 0, on: false, metres: 0 }, d = Math.hypot(x - K.x, z - K.z) || 1, k = Math.min(1, ring / d); n++; p.id = id; p.kind = kind; p.metres = Math.max(0, d - ring);   // to the ring, which is where it counts
      v.set(x + (K.x - x) * k, 0, z + (K.z - z) * k).project(camera); p.on = Math.abs(v.x) < .92 && Math.abs(v.y) < .8;                                   // the near side of the ring is in view, so no arrow is needed
      v.set(x, 0, z).project(camera); p.x = (v.x + 1) / 2 * w; p.y = (1 - v.y) / 2 * h; if (Math.abs(v.x) < .92 && Math.abs(v.y) < .8) p.on = true;
    };
    const busy = run.islands.some(i => i.stay > 0 && !i.done);                                                                  // inside a ring the view leans over, and another arrow would lie on the ship
    for (let i = 0; i < run.islands.length && !busy; i++) { const o = route.islands[i], ahead = K.z - o.z; if (!run.islands[i].done && !run.boss && ahead < SEEN && ahead > -o.ring) put(o.id, o.kind, o.x, o.z, o.ring); }
    if (run.boss) for (const f of run.foes) if (f.kind === run.boss.kind && f.state !== 'gone' && f.state !== 'shadow') put(f.kind, f.kind === 'ghost' ? 'skull' : f.kind, f.x, f.z, 8);
    points.length = n; let m = 0;                                                                                                  // and the ships no arrow may cover
    hull(m++, K.x, K.z, 5); if (run.phantom.left > 0 || run.phantom.ram > 0) hull(m++, run.phantom.x, run.phantom.z, 6); for (const f of run.foes) if (f.kind === 'galleon' || f.kind === 'rammer') hull(m++, f.x, f.z, 9); points.ships.length = m;
  }
  function frame(dt, now) {
    if (raising) return;
    try {
      const t0 = performance.now(); if (dt) drive(dt); host.land?.follow(K.z);
      if (run.phase === 'choosing') step();                                                                                   // the sea stands still, only the answer counts
      else for (acc = Math.min(acc + dt, MOST * STEP); acc >= STEP - 1e-6 && run.phase !== 'choosing'; acc -= STEP) step();
      if (ending.on && dt) { ending.step(dt); disperse(run, dt, ending, host, scene.event); if (ending.won) sky.clear((ending.s - 2) / 4 + ending.after / 4); } ending.pose(dt > 0);
      look(1 - Math.exp(-dt / EASE)); scene.draw(run, dt, ending.mid ? ending.mid.x : cx, ending.on ? ending : null);
      aims();
      read.knots = Math.abs(K.u * magic.boost) * 1.944; read.wind = host.windAt(K.x, K.z) * 1.944; read.from = host.windFrom(); read.turn = wind.dir * 180 / Math.PI; read.heel = K.rol;
      screen.draw(run, dt || (host.playing ? STEP : 0), points, read); screen.note(host.playing ? note : ''); if (dt && run.phase === 'sailing') count(now, performance.now() - t0);
    } catch (e) { broken(); throw e; }                                                                                          // never leave the player in half a voyage
  }
  // puts the voyage aside, so that closing the game or the main menu does not lose it
  function aside() { if (on && run && notes) harbour.learned(notes.done()); if (on && run && !raising && (run.phase === 'won' || run.phase === 'sunk')) tale ||= harbour.bank(run); if (on && run && !raising && (run.phase === 'sailing' || run.phase === 'choosing')) harbour.aside({ run, light, K: { x: K.x, z: K.z, h: K.h, u: K.u, vx: K.vx, vz: K.vz }, left: Math.max(0, Math.round(ROUTE.length - run.along)) }); }
  // a new voyage: a new route each time; or `kept`, one that was put aside. The land needs a moment, and the sea waits behind a curtain
  async function begin(kept = null) {
    const old = kept?.run, fleet = QA.fleet || harbour.fleet(), seed = old ? old.seed : QA.seed ?? Math.random() * 2 ** 32 >>> 0, s = ROUTE.start, mine = ++tries; raising++; tale = null; if (!old) harbour.forget(); { const id = old ? old.route : fleet.route; screen.wait(true, harbour.nth, old ? tr('Carried on.') : harbour.past(true), id === 'shoals' && harbour.ways < 2 ? '' : id); } host.still = true;
    try {
      light = old ? !!kept.light : !!fleet.light; route = routeOf(seed, { light, id: old ? old.route : fleet.route }); await host.land?.set(landOf(route)); if (!on || mine !== tries) return;
      run = old || newRun(seed, route, { ...fleet, ...QA.spells && { spells: QA.spells } }); rnd = makeRnd(old ? seed ^ old.t * 60 : seed); notes = QA.notes === false ? null : createNotes(harbour.save.notes); note = ''; ending.stop(); blow = slain = null; acc = drawn = took = most = 0; told = '';                      // __qa.spells is for tests: which skills to start with
      sky.start(route.id, run.along / ROUTE.length); magic.gust(0); magic.idle = false; magic.pace = SAILS; magic.boost = ROUTE.vref / SAILS; magic.wind = s.h; host.still = false; if (!host.playing) host.pause();
      Object.assign(K, { x: s.x, z: s.z, h: s.h, vx: 0, vz: -SAILS, u: SAILS, aground: false }); host.setCraft(run.craft || 'yacht'); K.thr = 1; if (old) { Object.assign(K, kept.K); run.dodge.safe = 2; }        // two seconds without a blow, to find the helm again
      wind.dir = wind.sea = s.h;
      screen.input(); scene.reset(route); host.land?.follow(K.z); look(1); if (run.boss) { seaTo = wind.sea; helm = K.h; } host.still = run.phase === 'choosing'; screen.wait(false);
    } catch (e) { broken(); throw e; } finally { raising--; }
  }
  function broken() { run = null; harbour.forget(); leave(); }                 // a voyage that went wrong is not kept
  function start(kept) {
    if (on) return; on = true; saved = { craft: host.craft, playing: host.playing, S: { ...host.S }, K: { ...K }, wind: { ...wind }, view: host.borrowView('iso', TALL, true) };
    try {
      root.classList.add('voyage'); wind.dir = wind.sea = ROUTE.start.h;
      screen.show(); host.frame = frame; return begin(kept);
    } catch (e) { broken(); throw e; }
  }
  function leave() {
    if (!on) return; aside(); on = false; host.frame = null; host.still = false; magic.gust(0); magic.idle = false; magic.pace = 0; magic.boost = 1; magic.wind = magic.drift = null; host.land?.free();
    ending.stop(); screen.hide(); scene.hide(); root.classList.remove('voyage');
    Object.assign(wind, saved.wind); host.setWeather(saved.S); Object.assign(K, saved.K); host.setCraft(saved.craft); Object.assign(K, saved.K); saved.view(); host.place();      // twice: changing craft clears the helm and slows the boat
    if (host.playing !== saved.playing) host.pause(); saved = null; host.home?.();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden || !on) return; aside(); if (host.playing && run?.phase === 'sailing') host.pause(); });   // nobody should come back into the middle of a fight
  addEventListener('pagehide', aside);
  return { start, leave, relearn: () => notes?.forget(), begin, frame, facts, scene, ending, act, points, snap: () => look(1),
    // for the sound: the voyage, seconds until the storm is here (less than nothing inside it), and the x in the middle of the screen
    story() { if (!on || !run || raising) return null; const a = ROUTE.arena; return { run, mid: cx, behind: (run.boss ? run.boss.wall - Math.hypot(run.along - a.along, acrossOf(run.ship.x, run.ship.z) - a.across) : run.along - run.storm) / ROUTE.vref }; },
    get on() { return on; }, get run() { return raising ? null : run; }, get route() { return route; } };
}
