// Everything the game lets you hear: three buses (sea, effects, music) in one space, beds that go round, single sounds with a place and a rank, and what each moment of a voyage sounds like.
// The takes themselves are made in synth.js, the music is played by music.js. If anything here fails, the game goes on in silence.
import { LIST } from './synth.js';
import { createMusic } from './music.js';

const LEVEL = { sea: 1, fx: .6, music: 1.7 };                               // the three buses against each other
const WEIGHT = { longboat: 1, tentacle: 1, galleon: 3, rammer: 2, pack: .4, serpent: 3, ghost: 4, witch: 4, leviathan: 4, face: 4 };   // how much each foe presses her, for the music
export const VOICES = 24;                                                  // single sounds at once. When full the least important goes, never a warning
const VREF = 7, HALF = 46;                                                 // metres a second; metres from the middle of the screen to the side, where a sound is as far to one ear as it gets
const { min, max, abs, sqrt, hypot, random } = Math, clamp = v => max(0, min(1, v)), ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// name: [strength, rank, most at once, seconds before the next, echo, spread of pitch]. Ranks: 0 the sea's own, 1 small, 2 music, 3 effects, 4 what happens to the ship, 5 warnings
export const MIX = {
  lap: [.16, 0, 3, .2, .1, .2], crest: [.22, 0, 2, .8, .25, .15], creak: [.13, 0, 2, .4, .3, .12], rope: [.07, 0, 2, .3, .2, .15], flap: [.34, 1, 3, .05, .15, .2], slam: [.62, 1, 2, .3, .2, .12], gybe: [.75, 1, 1, .5, .2, .06], buoy: [.6, 1, 2, .5, .5, 0], near: [1.5, 3, 2, .5, .4, .1], far: [.7, 1, 3, .5, .3, .15],
  bolt: [.14, 1, 3, .12, .25, .015], knock: [.26, 1, 3, .05, .2, .12], wreck: [.72, 3, 3, .07, .35, .14], galleon: [1.25, 4, 2, .3, .5, .05], arm: [.8, 3, 2, .2, .4, .1], blow: [1.35, 4, 2, .12, .3, .08], dent: [1.3, 4, 2, .12, .35, .06], oars: [.2, 1, 1, .1, .3, .05],
  ports: [.95, 5, 2, .3, .35, .03], broadside: [1.2, 4, 2, .2, .6, .07], bubbles: [.9, 5, 2, .3, .3, .06], rise: [1.05, 4, 2, .2, .35, .08], brace: [1.15, 5, 1, .3, .4, 0], ghost: [1.2, 5, 1, .5, .7, 0],
  wave: [1.05, 4, 2, .3, .35, .03], shield: [.7, 4, 1, .3, .35, .02], spill: [.75, 4, 1, .2, .4, .03], lightning: [.95, 4, 2, .2, .45, .04], fog: [.7, 4, 1, .5, .5, 0], borrowed: [.8, 4, 1, .5, .4, 0], whirl: [.8, 4, 1, .5, .35, 0], geyser: [.95, 4, 1, .3, .4, 0], phantom: [.7, 4, 1, .5, .6, 0], salute: [.42, 3, 2, .12, .5, .03], guard: [.8, 4, 1, .2, .4, .02], gust: [.95, 4, 1, .2, .3, .05], burst: [1.05, 4, 1, .2, .2, .04], ready: [.30, 3, 2, .1, .4, 0],
  mend: [.6, 4, 1, .3, .4, .02], shards: [.55, 4, 1, .2, .5, .01], crate: [.5, 3, 2, .1, .3, .03], barrel: [.55, 3, 2, .1, .3, .04], charm: [.45, 3, 1, .1, .5, 0], lamp: [.85, 4, 1, .5, .6, 0], curse: [.9, 4, 1, .5, .6, 0],
  draw: [1, 5, 2, .2, .35, .04], rush: [1, 4, 2, .2, .35, .05], prow: [1.4, 4, 2, .12, .35, .06], founder: [1, 4, 2, .3, .45, .05], fins: [.8, 5, 2, .5, .3, .05], lunge: [.6, 5, 3, .15, .25, .08], bite: [1.05, 4, 3, .1, .2, .08], yelp: [.36, 3, 3, .06, .3, .12],
  part: [1, 5, 2, .3, .35, .04], serpent: [1.15, 4, 1, .5, .5, .04], coil: [1.1, 4, 1, .3, .5, .04], plunge: [.6, 3, 2, .2, .35, .08],
  gather: [.7, 5, 3, .1, .25, .05], struck: [1, 4, 3, .08, .4, .08], jaws: [.95, 5, 2, .1, .3, .04], clap: [1.25, 4, 2, .1, .4, .06], loom: [.95, 5, 2, .1, .4, .04], tail: [1.35, 4, 2, .15, .45, .04],
  tide: [.85, 5, 3, .1, .4, .05], loose: [.7, 3, 3, .1, .35, .06], band: [.3, 3, 1, .6, .25, .05], turning: [.95, 5, 1, .5, .5, 0], turned: [.95, 4, 1, .5, .5, 0],
  witch: [1.15, 5, 1, .5, .7, 0], knell: [.6, 5, 2, .3, .65, 0], flung: [1, 4, 1, .2, .5, .04], unbound: [1.2, 5, 1, .5, .7, 0], leviathan: [1.2, 5, 1, .5, .6, 0], surface: [1.35, 4, 1, .3, .45, .03], gape: [1.1, 5, 1, .5, .4, 0], depart: [1.25, 5, 1, .5, .7, 0],
  face: [1.25, 5, 1, .5, .6, 0], come: [1, 5, 1, .5, .5, .03], gone: [.9, 4, 1, .5, .6, .03], speak: [1.05, 5, 1, .3, .5, .03], breath: [.9, 4, 1, .5, .4, .04], hush: [1.2, 5, 1, .5, .8, 0],
  row: [.17, 1, 3, .2, .15, .06], log: [.15, 1, 3, 0, .2, .02], pivot: [.95, 4, 1, .2, .25, .05],
  plank: [.4, 3, 2, .06, .1, .05], split: [.36, 3, 2, .08, .12, .06], chop: [.5, 3, 1, .2, .2, .03], page: [.34, 3, 2, .08, .08, .08], tear: [.4, 3, 1, .1, .08, .05], pen: [.30, 3, 2, .05, .06, .1], tick: [.22, 3, 2, .04, .06, .05], coin: [.36, 3, 2, .08, .15, .03], toll: [.34, 4, 1, 1, .6, 0], under: [1, 4, 1, 1, .2, 0],
  rim: [0.13, 2, 4, 0, .6, 0], string: [0.24, 2, 6, 0, .45, 0], skin: [.30, 2, 9, 0, .3, .02], pump: [0.17, 2, 4, 0, .3, .02], chain: [0.3, 2, 3, 0, .5, .02], bow: [0.105, 2, 6, 0, .45, 0], reed: [0.115, 2, 5, 0, .35, 0], horn: [.075, 2, 2, 0, .5, 0], bell: [.2, 2, 3, 0, .6, 0], hum: [.10, 2, 6, 0, .55, 0],
};
export const TAKE = { oars: 'pump', flung: 'chain', breath: 'gone', bell: 'knell' };                                            // sounds that borrow another's takes
// events of a voyage that make no sound of their own, because something else already tells
export const SILENT = ['galleon', 'offer', 'won', 'lost', 'light'];

// what only some voyages need is made when one of them starts, in the order in which it is met: by route, by ship, and by who waits at the end
const HUNT = 'draw rush prow founder fins lunge bite yelp', SEA = 'band tide loose wall', END = { ghost: '', witch: 'knell witch turning turned jaws clap hum unbound', leviathan: 'jaws clap loom tail plunge leviathan surface gape depart', face: 'gather struck speak face come gone hum hush' };
export const LATER = Object.fromEntries(Object.entries({ tides: `${HUNT} ${SEA} ${END.witch}`, deep: `${HUNT} part serpent coil plunge ${END.leviathan}`, eye: `${HUNT} ${SEA} part serpent coil plunge ${END.face}`, galley: 'row log pivot', ...END }).map(([k, v]) => [k, [...new Set(v.split(' ').filter(Boolean))]]));
const late = new Set(Object.values(LATER).flat());

// takes come from a worker; where there is none, one by one between frames
function takesFrom(cx, got, make) {
  const add = (n, i, o) => { const b = cx.createBuffer(o.ch.length, o.ch[0].length, o.R); o.ch.forEach((d, c) => b.copyToChannel(d, c)); got(n, i, b); };
  const all = [], asked = new Set(); let done = 0, w = null, own = false, busy = false;
  const here = async () => { if (busy) return; busy = true; try { const m = await import('./synth.js'); while (done < all.length) { const [n, i] = all[done++]; add(n, i, m.make(n, i)); await new Promise(r => setTimeout(r, 30)); } } catch { /* silence, then */ } busy = false; };
  const instead = () => { w?.terminate(); w = null; own = true; here(); };
  const need = names => {
    const more = names.filter(n => !asked.has(n) && asked.add(n)).flatMap(n => Array.from({ length: LIST[n] }, (_, i) => [n, i])); if (!more.length) return; if (make) { for (const [n, i] of more) add(n, i, make(n, i)); return; }
    all.push(...more); if (own) return void here();
    try { if (!w) { const mine = w = new Worker(new URL('./synth.js', import.meta.url), { type: 'module' }); w.onmessage = e => { if (w !== mine) return; add(e.data.n, e.data.i, e.data); if (++done === all.length) { w.terminate(); w = null; } }; w.onerror = e => { e.preventDefault?.(); if (w === mine) instead(); }; } w.postMessage(more); } catch { instead(); }
  };
  need.end = () => { w?.terminate(); w = null; own = true; done = all.length = 0; }; return need;
}
// what is heard first is made first: on a phone all of it takes a while
const FIRST = ['plank', 'page', 'tick', 'pen', 'deep', 'crests', 'air', 'lap'], LAST = ['drowned', 'roar', 'ghost', 'galleon', 'under', 'curse', 'lamp', 'horn', 'chain'], place = n => FIRST.includes(n) ? 0 : LAST.includes(n) ? 2 : 1;

// make is given by tools/sound.js, which wants every take at once
// small: a phone, whose own speaker plays next to nothing under 250 Hz
// have: the takes of an output that died, so that they need not be made again
export function createSound(cx, out, { make, space, small, have = {} } = {}) {
  const now = () => cx.currentTime, G = (v, to) => { const g = cx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, F = (type, f, q, to, db) => { const n = cx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (db) n.gain.value = db; n.connect(to); return n; };
  const press = (th, ra, at, re, knee, to) => { const c = cx.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ra; c.attack.value = at; c.release.value = re; c.knee.value = knee; c.connect(to); return c; };
  // the end of the chain: rumble no speaker can play is cut, loud moments are held, nothing clips
  const last = G(.80, out), limit = press(-7, 20, .002, .16, 3, last), glue = press(-20, 2.6, .012, .3, 10, limit), low = F('highpass', 42, .7, glue), mix = F('highshelf', 3200, .7, small ? F('lowshelf', 130, .7, low, -4) : low, 1.5);
  // the ear hears a deep note from its overtones alone, so a phone is given those: the leviathan is not lost on it, and headphones keep most of the bass
  if (small) { const s = cx.createWaveShaper(), n = 1025, c = new Float32Array(n), f = x => Math.tanh(5 * x + .5), k = 5 * (1 - f(0) ** 2); for (let i = 0; i < n; i++) { const x = i / 512 - 1; c[i] = (f(x) - f(0) - k * x) / 4; } s.curve = c; s.oversample = '2x'; mix.connect(F('lowpass', 210, .6, s)); s.connect(F('highpass', 230, .8, F('lowpass', 950, .6, G(1.6, low)))); }
  // under water, or behind a page: everything but the music goes dull
  const veil = F('lowpass', 19000, .4, mix), room = cx.createConvolver(), roomIn = G(1), roomOut = G(.9, mix); roomIn.connect(room); room.connect(roomOut); room.normalize = false; const setRoom = R => { const b = cx.createBuffer(2, R[0].length, cx.sampleRate); R.forEach((d, c) => b.copyToChannel(d, c)); room.buffer = b; };
  if (space) setRoom(space(cx.sampleRate)); else import('./synth.js').then(m => setTimeout(() => setRoom(m.space(cx.sampleRate)), 200)).catch(() => {});
  const bus = { sea: G(LEVEL.sea), fx: G(LEVEL.fx), music: G(LEVEL.music) }, duck = { sea: G(1, veil), fx: G(1, veil), music: G(1, mix) }, echo = { sea: G(1, roomIn), fx: G(1, roomIn), music: G(1, roomIn) }, send = { sea: G(LEVEL.sea, echo.sea), fx: G(LEVEL.fx, echo.fx), music: G(LEVEL.music, echo.music) }, vol = bus; for (const k in bus) bus[k].connect(duck[k]);        // each bus and its share of the echo turn down together
  const to = (p, v, t = .18, at = now()) => { p.setTargetAtTime(v, at, t); };
  const takes = Object.fromEntries(Object.entries(have).filter(([n, l]) => l.filter(Boolean).length === LIST[n])), turn = {}, live = [], lastAt = {}, count = { most: 0, dropped: 0, played: {} }; let ready = 0;
  const ask = takesFrom(cx, (n, i, b) => { (takes[n] ||= [])[i] = b; ready++; }, make), kept = new Set(Object.keys(takes)), need = names => ask(names.filter(n => !kept.has(n))), had = new Set(), want = k => { if (k && !had.has(k)) { had.add(k); if (LATER[k]?.length) need(LATER[k]); } };
  need(Object.keys(LIST).filter(n => !late.has(n)).sort((a, b) => place(a) - place(b)));

  // one sound. o: v strength, pan -1..1, rate, at seconds from now, bus, take, far 0..1, len and rise for notes held from a loop, wet
  function play(name, o = {}) {
    const m = MIX[name], list = takes[TAKE[name] || name]; if (!m || !list) return null; const t = now() + (o.at || 0), v = m[0] * (o.v ?? 1), rank = o.rank ?? m[1];
    if (v < .004) return null; if (m[3] && abs(t - (lastAt[name] ?? -9)) < m[3]) return null;
    let same = 0, worst = null, busy = 0; for (let i = live.length - 1; i >= 0; i--) { const l = live[i]; if (l.end < now()) { live[i] = live[live.length - 1]; live.pop(); continue; } if (l.gone || l.end <= t || l.start > t + .02) continue; busy++; if (l.name === name) same++; if (!worst || l.rank < worst.rank || l.rank === worst.rank && l.v < worst.v) worst = l; }
    if (same >= m[2]) { let old = null; for (const l of live) if (l.name === name && !l.gone && l.end > t && l.start <= t + .02 && (!old || l.start < old.start)) old = l; if (rank < 2 && old.v > v * 1.5) return null; stop(old); busy--; }
    else if (busy >= VOICES - (rank < 3 ? 5 : 0)) { if (worst.rank > rank || worst.rank === rank && worst.v >= v) { count.dropped++; if (rank >= 5) (count.lost ||= []).push(name); return null; } stop(worst); busy--; }
    while (busy >= VOICES) { let w = null; for (const l of live) if (!l.gone && l.end > t && l.start <= t + .02 && (!w || l.rank < w.rank || l.rank === w.rank && l.v < w.v)) w = l; if (!w || w.rank > rank) break; stop(w); busy--; }      // sounds set for later may have begun meanwhile
    // the next take, never the same twice in a row
    let i = o.take; if (i === undefined) { i = (turn[name] ?? (random() * list.length | 0)) + 1 + (list.length > 3 ? random() * (list.length - 2) | 0 : 0); i %= list.length; turn[name] = i; } const b = list[i % list.length] || list.find(Boolean); if (!b) return null;
    const s = cx.createBufferSource(), g = cx.createGain(), p = cx.createStereoPanner(), way = o.bus || (m[1] === 0 ? 'sea' : m[1] === 2 ? 'music' : 'fx'), far = o.far || 0; let node = s; s.buffer = b; s.playbackRate.value = (o.rate || 1) * (1 + (random() * 2 - 1) * m[5]);
    if (far > .08) { const f = cx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 14000 * (1 - far) ** 2.2 + 500; f.Q.value = .4; s.connect(f); node = f; }
    node.connect(g); g.connect(p); p.pan.value = max(-.92, min(.92, o.pan || 0)); p.connect(vol[way]); const wet = (o.wet ?? m[4]) * (1 + far * 1.5); let e = null; if (wet > .02) { e = G(wet); p.connect(e); e.connect(send[way]); }
    let end = t + b.duration / s.playbackRate.value; if (o.len) { s.loop = true; end = t + o.len; const up = o.rise ?? .08, down = o.fall ?? .3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + min(up, o.len * .5)); g.gain.setValueAtTime(v, max(t + min(up, o.len * .5), end - down)); g.gain.linearRampToValueAtTime(0, end); s.start(t, random() * b.duration * .8); s.stop(end + .02); } else { g.gain.value = v; s.start(t); }
    if (o.sweep !== undefined) { p.pan.setValueAtTime(p.pan.value, t); p.pan.linearRampToValueAtTime(max(-.92, min(.92, o.sweep)), end); }
    const l = { name, rank, v, start: t, end, s, g, gone: false }; s.onended = () => { p.disconnect(); e?.disconnect(); g.disconnect(); }; live.push(l); lastAt[name] = t; count.played[name] = (count.played[name] || 0) + 1; if (t < now() + .15) count.most = max(count.most, busy + 1);
    // a warning, or a blow, makes room for itself
    if (rank >= 4 && way === 'fx') { const k = rank >= 5 ? .5 : .68; for (const d of ['sea', 'music']) { for (const a of [duck[d].gain, echo[d].gain]) { to(a, k * held[d], .03, t); to(a, held[d], .5, t + (rank >= 5 ? .9 : .35)); } } }
    return l;
  }
  function stop(l) { if (!l || l.gone) return; l.gone = true; const t = now(); l.end = t + .06; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .012); try { l.s.stop(t + .07); } catch { /* not started yet */ } }
  // notes and strokes set for later begin while newer sounds still go on: before they do, the least important make room
  function trim() { const t = now() + .12; for (;;) { let n = 0, w = null; for (const l of live) if (!l.gone && l.end > t && l.start <= t) { n++; if (!w || l.rank < w.rank || l.rank === w.rank && l.v < w.v) w = l; } if (n <= VOICES) { count.most = max(count.most, n); return; } stop(w); } }
  const held = { sea: 1, fx: 1, music: 1 }, hold = (d, v, t = .6) => { if (abs(held[d] - v) < .02) return; held[d] = v; to(duck[d].gain, v, t); to(echo[d].gain, v, t); };

  // a bed: one long take heard from two places at once, half a round apart. It costs nothing while it is silent
  const beds = {}; function bed(name, v, o = {}) {
    const b = beds[name] ||= { v: 0, quiet: 0 }, list = takes[name]; if (!list?.[0]) return; const width = o.width ?? .75, t = now();
    if (!b.on) { if (v < .003) return; b.on = true; b.g = G(0, vol.sea); b.f = F(o.type || 'lowpass', o.f || 18000, o.q || .5, b.g); b.e = G(o.wet || 0, send.sea); b.g.connect(b.e); b.src = [-1, 1].slice(0, width ? 2 : 1).map((side, i, a) => { const s = cx.createBufferSource(), p = cx.createStereoPanner(); s.buffer = list[0]; s.loop = true; s.playbackRate.value = (o.rate || 1) * (i ? .97 : 1); p.pan.value = side * width * (a.length > 1); s.connect(p); p.connect(b.f); s.start(t, (random() * .5 + i * .5) * list[0].duration); s.pan = p.pan; return s; }); }
    to(b.g.gain, v, o.t ?? .5); if (o.f) to(b.f.frequency, o.f, o.t ?? .5); if (o.rate) for (const s of b.src) to(s.playbackRate, o.rate * (s === b.src[1] ? .97 : 1), o.t ?? .3); if (o.pan !== undefined) b.src.forEach((s, i) => to(s.pan, max(-.9, min(.9, o.pan + (i ? .3 : -.3))), .4));
    if (v < .003) { if (!b.quiet) b.quiet = t; else if (t - b.quiet > 4) { b.on = false; b.quiet = 0; for (const s of b.src) s.stop(); b.g.disconnect(); b.f.disconnect(); b.e.disconnect(); } } else b.quiet = 0;
  }

  const music = createMusic({ play, now });
  let next = { lap: 0, crest: 1, creak: 2, flap: 0, oars: 0, far: 6, count: 8, toll: 0, near: 2, row: 0 }, stroke = 0, was = 0, rolled = 0, oar = 0, spells = ['', ''], cool = [0, 0], warned = new Set(), phase = '', islands = 0, craft = '';
  const wait = (k, lo, hi, t) => { if (t < next[k]) return false; next[k] = t + lo + random() * (hi - lo); return true; };
  const at = (x, z, run, cx0) => { const dx = x - (cx0 ?? run.ship.x), d = hypot(x - run.ship.x, z - run.ship.z); return { pan: max(-.85, min(.85, dx / HALF)), far: clamp((d - 18) / 120), v: 1 / (1 + (d / 70) ** 2) }; };

  /* ---------- what the sea, the weather and the boat are doing, about ten times a second ----------
     o: craft, w wind at the boat m/s, hs wave height m, foam, rain 0..1, u speed m/s, thr 0..1, luff 0..1, shore 0..1, pan of the shore, roll radians, deck; veil 0..1 behind a page; mood 'free'|'menu'|'voyage'; run, behind seconds to the storm, mid x of the screen */
  function update(o) {
    trim(); const t = now(), rough = ss(.3, 4.5, o.hs), motor = o.craft === 'cruiser', galley = o.craft === 'galley', sail = !motor && !galley, near = o.deck ? 1.15 : .8, run = o.run, still = o.veil || 0, down = run?.phase === 'sunk' ? 1 : 0; const sp = abs(o.u);
    to(veil.frequency, down ? 340 : 19000 * (1 - still) ** 3 + 520 * (still > 0), down ? .5 : .16);
    const b = run ? o.behind : 99, close = run ? 1 - ss(3, 14, b) : 0, k = 1 - .55 * still, calm = 1 - .42 * close;
    hold('sea', k * (o.mood === 'menu' ? .7 : 1)); hold('fx', 1 - .35 * still); hold('music', 1);
    bed('deep', (.022 + .085 * rough) * calm, { f: 300 + 500 * rough, wet: .05 }); bed('crests', (.008 + .10 * rough) * (.4 + .6 * min(1.4, o.foam)) * calm, { f: 3800 + 5200 * rough }); bed('surf', .15 * o.shore ** 1.6 * (.5 + .5 * rough), { pan: (o.pan || 0) * .6, wet: .1 });
    const w = clamp((o.w - 1.5) / 21); bed('air', .14 * w ** 1.25 * near, { rate: .75 + .55 * w, f: 900 + 4200 * w }); bed('rigging', .06 * ss(9, 23, o.w) * (sail ? 1 : .4) * near, { rate: .82 + .3 * w, wet: .2 });
    bed('rain', .11 * o.rain ** .8, { f: 9000 + 7000 * o.rain }); bed('deck', .10 * o.rain ** .7 * (o.deck ? 1.5 : .8), { width: .6 });
    bed('wake', .07 * ss(1, sail ? 8 : 12, sp) * near, { f: 1600 + 620 * sp, rate: .8 + .035 * sp, width: .5 }); const flow = run && !down && run.current ? min(1, hypot(run.current.x, run.current.z) / 3) : 0; bed('gurgle', (.075 * ss(.2, 2.4, sp) * (1 - .55 * ss(4, 10, sp)) + .05 * flow) * near, { width: .4 });
    const th = !motor ? 0 : clamp(abs(o.thr)), hz = (14 + 17 * th + min(4, sp * .35)) / 26, on = !motor || down ? 0 : 1; bed('idle', on * .075 * (1 - .75 * th), { rate: hz, width: 0, t: .25, wet: .06 }); bed('load', on * .085 * th ** .8, { rate: hz, width: 0, t: .25, f: 600 + 2600 * th, wet: .06 });
    if (o.craft !== craft) { craft = o.craft; was = o.roll || 0; }
    if (still < .5 && !down) {
      if (wait('lap', .5 + 1.4 * (1 - rough), 1.4 + 2.6 * (1 - rough), t)) play('lap', { v: (.5 + .5 * random()) * (.6 + .7 * rough + .4 * ss(0, 6, sp)) * calm, pan: random() * 1.5 - .75, rate: 1.1 - .3 * rough });
      if (rough > .08 && wait('crest', 2 + 4 * (1 - rough), 5 + 8 * (1 - rough), t)) { const a = random() < .5 ? -1 : 1; play('crest', { v: rough ** .7 * (.5 + .6 * random()) * calm, pan: -a * .85, sweep: a * (.2 + .6 * random()), rate: 1.08 - .3 * rough, far: .3 * random() }); }
      const roll = o.roll || 0, turn = roll - was; was = roll; rolled = rolled * .8 + abs(turn) * 10; if (o.craft !== 'sail' && rolled > .05 && wait('creak', .9, 4.2, t)) play(o.craft === 'yacht' || galley || random() < .3 ? 'creak' : 'rope', { v: min(1.5, .4 + rolled * 3.4) * near, pan: random() * .8 - .4, rate: o.craft === 'yacht' ? 1 : galley ? 1.15 : .8 });
      if (sail && rolled > .06 && random() < .025) play('rope', { v: .8, pan: random() - .5 });
      const lf = sail ? o.luff * ss(1.5, 10, o.w) : 0; if (lf > .12 && t > next.flap) { next.flap = t + (.07 + .16 * random()) * (o.craft === 'yacht' ? 1.5 : 1) * (12 / (6 + o.w)); play('flap', { v: lf * (.35 + .65 * random()) * near, rate: o.craft === 'yacht' ? .8 : 1.15, pan: random() * .4 - .2 }); }
      // her oars go in with the beat of a log, the quicker the faster she is: four strokes and a deeper fifth
      if (galley && sp > .5) { if (next.row < t - .5) next.row = t + .1; if (next.row < t + .12) { const five = ++stroke % 5 === 0, a = max(0, next.row - t), v = .7 + .3 * ss(1, 8, sp); play('log', { at: a, v: v * (five ? 1.2 : .8), take: five ? 2 : stroke & 1 }); play('row', { at: a + .03, v: v * near, pan: random() * .3 - .15, rate: .92 + .02 * min(8, sp) }); next.row += max(1.15, 2.5 - .15 * sp); } }
    }
    if (run) { want(run.route); want(run.boss?.kind); } if (galley) want('galley');
    if (run) voyage(run, o, t, b, close, still || down); else { for (const n of ['roar', 'drowned', 'wall']) bed(n, 0); phase = ''; }
    // how pressed the player is: the storm, the foes, the hull
    let heat = 0; if (run) { let foes = 0; for (const f of run.foes) if (f.state !== 'shadow') foes += WEIGHT[f.kind] || 1; heat = clamp(.16 + .5 * (1 - ss(6, 26, b)) + .035 * min(12, foes) + .2 * (1 - run.hull / run.hullMax)); }
    music.update({ mood: down ? 'under' : run?.phase === 'won' ? 'won' : o.mood, heat, boss: run?.boss && run.phase !== 'won' ? run.boss.kind || 'ghost' : '', flow: run?.boss?.flow || 0, route: run?.route || '', storm: run ? 1 - ss(0, 22, b) : 0, still });
  }

  /* ---------- the storm behind, and what only a voyage has ---------- */
  function voyage(run, o, t, b, close, still) {
    const inside = run.inStorm ? 1 : 0, reach = clamp(1 - b / 40) ** 1.3, over = run.phase === 'won' ? .0 : 1;
    bed('roar', over * (.014 * (1 - ss(20, 65, b)) + .10 * reach ** 1.2 + .075 * inside) * (1 - .6 * still), { f: 230 + 900 * reach ** 2 + 4200 * inside, wet: .15, t: .4 });
    bed('drowned', over * (.10 * reach ** 1.2 + .02 * inside) * (1 - .3 * still), { f: 500 + 1500 * reach, wet: .5, rate: 1 - .05 * inside });
    // walls of water: the nearest one, from where it is, higher as it comes and lower once it has passed
    let wv = 0, wp = 0, wr = 1; if (over && run.tides) for (const w of run.tides) { const dx = run.ship.x - w.x, dz = run.ship.z - w.z, c = Math.cos(w.h), n = Math.sin(w.h), a = dx * c + dz * n, q = dz * c - dx * n, off = max(-w.half, min(w.half, q)), v = 1 - ss(0, 62, hypot(a, q - off)); if (v > wv) { wv = v; wp = (w.x - n * off - (o.mid ?? run.ship.x)) / HALF; wr = a > 0 ? 1.08 : .9; } }
    bed('wall', .17 * wv ** 1.5 * (1 - .6 * still), { pan: max(-.7, min(.7, wp)), rate: wr, f: 700 + 5200 * wv * wv, wet: .15, t: .15 });
    if (still || !over) { if (run.phase !== phase) { phase = run.phase; if (phase === 'sunk') play('under', {}); } return; }
    phase = run.phase;
    if (wait('far', 5 + 9 * (1 - reach), 11 + 16 * (1 - reach), t)) play('far', { v: .35 + .75 * reach, pan: random() * 1.4 - .7, far: .5 * (1 - reach) });
    if (inside && wait('near', 3, 7.5, t)) play('near', { v: .55 + .3 * random(), pan: random() * 1.4 - .7 });
    // it counts: four strokes and a fifth, clearer and quicker the nearer it is
    if (b < 36 && t > next.count) { const q = .62 - .26 * reach; for (let i = 0; i < 5; i++) play('skin', { at: .05 + i * q + (i === 4 ? q * .22 : 0), v: (i === 4 ? 1.25 : .7) * (.25 + .75 * reach), rate: i === 4 ? .62 : .8, take: i === 4 ? 2 : i & 1, bus: 'sea', far: .62 - .4 * reach, rank: 3, wet: .5 }); next.count = t + 5 * q + 2.5 + 9 * (1 - reach); }
    // the boats pull their oars to it, all of them as one sound
    let n = 0, x = 0, d = 1e9; for (const f of run.foes) { if (f.kind === 'longboat') { const e = hypot(f.x - run.ship.x, f.z - run.ship.z); if (e < 85) { n++; x += f.x; d = min(d, e); } } else if (f.kind === 'tentacle' && f.state === 'shadow' && !warned.has(f.id) && hypot(f.x - run.ship.x, f.z - run.ship.z) < 32) { warned.add(f.id); const w = at(f.x, f.z, run, o.mid); play('bubbles', { pan: w.pan }); } }
    if (n && t > next.oars) { const five = oar++ % 5 === 4; next.oars = t + (five ? .95 : .62); play('oars', { v: min(1.6, .45 + .28 * sqrt(n)) * (five ? 1.4 : 1) * (1 - .6 * clamp(d / 85)), rate: five ? .62 : .8, pan: (x / n - (o.mid ?? run.ship.x)) / HALF, far: clamp(d / 130) }); }
    // one glass for each slot when its skill is ready again
    run.spells.forEach((s, i) => { const id = s?.id || '', c = s?.cool || 0; if (id === spells[i] && cool[i] > 0 && c <= 0) play('ready', { take: i, pan: .35 }); spells[i] = id; cool[i] = c; });
    if (run.hull < run.hullMax * .25 && wait('toll', 3.6, 3.9, t)) play('toll');
  }

  /* ---------- each event of a voyage ---------- */
  const DEATH = { longboat: 'wreck', tentacle: 'arm', rammer: 'founder', pack: 'yelp', serpent: 'coil', witch: 'unbound', leviathan: 'depart', face: 'hush' }, ENTER = { witch: 'witch', leviathan: 'leviathan', face: 'face' }, giant = run => ENTER[run.boss?.kind];
  // a warning lasts as long as there is time to act on it: the takes are bent to the seconds the rules give
  const fit = (e, run, sec) => { const m = run.marks?.findLast(m => m.kind === e.kind && m.x === e.x && m.z === e.z); return m ? max(.6, min(1.4, sec / m.aim)) : 1; }, by = (kind, run) => run.foes.find(f => f.kind === kind);
  const MARK = {
    bolt: (e, run, w) => play('gather', { ...w, rate: fit(e, run, 1.1) }), tail: (e, run, w) => play('loom', { ...w, rate: fit(e, run, 1.2) }),
    jaws: (e, run, w) => by('leviathan', run)?.state === 'gape' || play('jaws', { ...w, rate: fit(e, run, 1.1) }),                 // the gape has a sound of its own
    tide: (e, run, w) => { play('tide', { ...w, rate: fit(e, run, 1.35) }); if (run.boss?.kind === 'witch') play('knell', { ...w, take: run.boss.stage }); },
  };
  const STRIKE = {
    bolt: (e, run, w) => play('struck', { pan: w.pan, v: .6 + .5 * w.v }), tail: (e, run, w) => play('tail', w),
    jaws: (e, run, w) => { const l = by('leviathan', run); if (!l) play('clap', w); else if (l.state !== 'rise' && !(l.state === 'up' && l.age < .3)) play('clap', { ...w, rate: .72, v: 1.1 }); },       // when all of it comes up, that is what is heard
  };
  const iron = run => run.craft === 'cruiser', foeAt = (e, run, mid) => { const f = run.foes.find(f => f.id === e.id); return f ? at(f.x, f.z, run, mid) : {}; };
  const EVENTS = {
    dodge: (e, run) => run.craft === 'galley' ? (next.row = now() + .9, play('pivot', { pan: e.side * .35 })) : play(iron(run) ? 'burst' : 'gust', { pan: iron(run) ? 0 : -e.side * .5, sweep: iron(run) ? 0 : e.side * .6 }), shot: () => play('bolt', { v: .8 + .3 * random() }), hit: (e, run, mid) => { const w = at(e.x, e.z, run, mid); play('knock', { ...w, v: .4 + .6 * w.v }); },
    sunk: (e, run, mid) => { const w = at(e.x, e.z, run, mid); if (e.kind === 'ghost') { play('founder', { pan: w.pan, at: 1.5, rate: .62, v: 1.1, rank: 4 }); play('spill', { pan: w.pan, at: 3.1, rate: .55, v: .7 }); play('under', { pan: w.pan * .5, at: 2.6, rate: .8, v: .8 }); } play(DEATH[e.kind] || 'galleon', ENTER[e.kind] ? { pan: w.pan * .5 } : { ...w, v: (.45 + .6 * w.v) * (e.kind === 'ghost' ? 1.2 : 1) }); },
    hurt: (e, run) => { if (e.by === 'storm') play('slam', { v: .5 + .2 * random(), bus: 'fx', pan: random() - .5 }); else if (e.by === 'pack') play('bite', { v: .6 + .4 * clamp(e.amount / 5) }); else play(e.by === 'rammers' && e.amount > 10 ? 'prow' : iron(run) ? 'dent' : 'blow', { v: .55 + .5 * clamp(e.amount / 16), rate: 1.18 - .3 * clamp(e.amount / 20) }); },
    wave: () => play('wave'), shield: () => play('shield'), shieldBroke: () => play('spill'), lightning: () => play('lightning'), fog: () => play('fog'), wind: () => play('borrowed'), whirl: (e, run, mid) => play('whirl', { pan: at(e.x, e.z, run, mid).pan * .7 }), geyser: (e, run, mid) => play('geyser', { pan: at(e.x, e.z, run, mid).pan * .7 }),
    phantom: (e, run, mid) => play('phantom', { pan: at(e.x, e.z, run, mid).pan }), phantomShot: (e, run, mid) => play('salute', { pan: at(e.x, e.z, run, mid).pan }), phantomGone: (e, run, mid) => play('spill', { v: .6, rate: .7, pan: at(e.x, e.z, run, mid).pan }), guard: () => play('guard'), ram: (e, run, mid) => { play('blow', { rate: .8, pan: at(e.x, e.z, run, mid).pan }); play('spill', { rate: .8 }); }, blast: () => play('geyser', { v: .7, rate: 1.3 }),
    rise: (e, run, mid) => play({ serpent: 'serpent', leviathan: 'surface' }[e.kind] || 'rise', foePan(e, run, mid)), shadow: (e, run, mid) => { if (run.foes.find(f => f.id === e.id)?.kind === 'serpent') play('part', foePan(e, run, mid)); },     // a tentacle is told by its bubbles, when she is near
    dive: (e, run, mid) => play('plunge', { ...foePan(e, run, mid), ...e.kind === 'leviathan' && { rate: .6, v: 1.7, rank: 4 } }), fins: (e, run, mid) => play('fins', foePan(e, run, mid)), bite: (e, run, mid) => play('lunge', foePan(e, run, mid)),
    aim: (e, run, mid) => { const f = run.foes.find(f => f.id === e.id); if (f?.state === 'brace') play('brace', foePan(e, run, mid)); else if (f?.state === 'eye') play('curse', { ...foePan(e, run, mid), rate: 1.8, rank: 5 }); else play({ rammer: 'draw', face: 'speak' }[f?.kind] || 'ports', foePan(e, run, mid)); }, broadside: (e, run, mid) => { const w = at(e.x, e.z, run, mid), k = giant(run); if (k === 'face') play('struck', { pan: w.pan, rate: .72, v: .9 }); else if (k === 'witch') { play('flung', { pan: w.pan }); play('knell', { pan: w.pan, take: 2, rank: 4 }); } else play('broadside', { ...w, v: .55 + .5 * w.v }); }, charge: (e, run, mid) => { const f = e.id && run.foes.find(f => f.id === e.id); if (f?.kind === 'rammer') play('rush', { ...foePan(e, run, mid), v: .9 }); else play('burst', { rate: .5, v: .8 }); },
    mark: (e, run, mid) => MARK[e.kind]?.(e, run, { pan: at(e.x, e.z, run, mid).pan }), strike: (e, run, mid) => { const w = at(e.x, e.z, run, mid); STRIKE[e.kind]?.(e, run, { ...w, v: .6 + .4 * w.v }); }, tide: (e, run, mid) => play('loose', at(e.x, e.z, run, mid)), gape: (e, run, mid) => play('gape', { pan: at(e.x, e.z, run, mid).pan }),
    current: (e, run, mid) => { if (run.boss?.kind === 'face') { if (e.push) play('breath', { ...facePan(run, mid), rate: 1.25 }); } else play('band', { pan: e.push ? -Math.sign(e.push) * .7 : 0, sweep: e.push ? Math.sign(e.push) * .5 : 0, v: e.push ? 1 : .7, rate: e.push ? 1 : .85 }); },          // from the side the water comes from
    turning: e => play('turning', { pan: -Math.sign(e.flow) * .7, sweep: 0 }), turned: e => play('turned', { pan: -Math.sign(e.flow) * .6, sweep: Math.sign(e.flow) * .85 }), come: (e, run, mid) => play('come', facePan(run, mid)), gone: (e, run, mid) => play('gone', facePan(run, mid)),
    boss: (e, run) => { want(e.kind); play(giant(run) || 'ghost', { take: 0 }); }, stage: (e, run) => play(giant(run) || 'ghost', { take: 1 }), visit: e => { play('page', { v: .7 }); if (e.kind === 'light') play('lamp'); if (e.kind === 'cursed') play('curse'); }, repair: () => play('mend'), shards: () => play('shards'), loot: e => play({ crate: 'crate', barrel: 'barrel' }[e.kind] || 'charm'), cut: () => play('chop'), taken: () => { play('pen'); play('tear', { at: .28, v: .7 }); },
  };
  const foePan = (e, run, mid) => ({ pan: foeAt(e, run, mid).pan });
  const facePan = (run, mid) => { const f = by('face', run); return f ? { pan: at(f.x, f.z, run, mid).pan } : {}; };
  function hear(e, run, mid) { if (e.type === 'offer') play('page'); else if (e.type === 'boss' || e.type === 'lost') warned.clear(); EVENTS[e.type]?.(e, run, mid); }

  return { end: () => ask.end(),
    update, play, hear, want, music, count, VOICES, events: Object.keys(EVENTS), marks: Object.keys(MARK), strikes: Object.keys(STRIKE), deaths: Object.keys(DEATH), get takes() { return ready; }, live,
    volumes: v => { for (const k in vol) if (v[k] !== undefined) { const g = LEVEL[k] * (v[k] / 70) ** 1.6; to(vol[k].gain, g, .05); to(send[k].gain, g, .05); } },   // 70 is as it was mixed
    thunder: (km, pan) => { const far = km > 1.1; play(far ? 'far' : 'near', { at: km * 2.94, v: far ? 1.5 / (.6 + km * .5) : 1.15 - .5 * km, pan: pan * .8, rank: 3 }); },
    slap: (v, big) => play('slam', { v: min(1.5, .4 + v * 1.5), rate: big ? .92 : 1.25 }), snap: big => craft === 'galley' ? null : play('gybe', { rate: big ? .85 : 1.2 }), bell: (v, pan) => play('buoy', { v: min(1.2, v * 1.6), pan }),
  };
}
