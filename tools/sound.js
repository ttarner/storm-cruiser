// Plays the game's sound into a file, faster than it lasts, and measures it. Nobody can judge a sound from numbers: listen to the files in tools/out/.
//   node tools/sound.js                     the checks, about a minute
//   node tools/sound.js play SCENE [seconds] [one bus: sea|fx|music]     tools/out/sound-SCENE.wav     scenes: calm trade gale giant rain storm windsurfer yacht cruiser menu voyage motor boss sunk won gallery
//                                           rammer pack serpent current galley witch leviathan face: the foes and bosses of the later routes, one at a time
//   node tools/sound.js scenes NAME ...     only the checks of these
//   PHONE=1 in front: as mixed for the speaker of a phone
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'out');
const RATE = 32000, WEATHER = { calm: [2.6, .5, .6, 0], trade: [11, 1.9, 1, 0], gale: [20, 4.6, 1.1, .12], giant: [24, 9, 1.2, .03], rain: [8, 1.3, .9, .55], storm: [17, 3.4, 1.1, 1] };    // wind m/s, waves m, foam, rain

// in the page: a voyage by the automatic player, or a scene of the sea, heard through an offline context that stops ten times a second for the game to speak
async function render({ scene, sec, only, small, RATE, WEATHER }) {
  const { createSound, VOICES } = await import('/game/sound.js'), synth = await import('/game/synth.js'); window.takes ||= new Map(); const make = (n, i) => { const k = n + i; if (!takes.has(k)) takes.set(k, synth.make(n, i)); return takes.get(k); };
  const cx = new OfflineAudioContext(2, sec * RATE, RATE), kit = createSound(cx, cx.destination, { make, space: synth.space, small }); if (only) kit.volumes({ sea: 0, fx: 0, music: 0, [only]: 70 });
  let log = null, spent = 0, worst = 0; const w = WEATHER[scene] || WEATHER.trade, craft = scene === 'galley' ? 'galley' : scene === 'cruiser' || scene === 'motor' ? 'cruiser' : scene === 'windsurfer' ? 'sail' : 'yacht', trip = ['voyage', 'motor', 'boss', 'sunk', 'won', 'rammer', 'pack', 'serpent', 'current', 'galley', 'witch', 'leviathan', 'face'].includes(scene);
  const far = /^behind(-?\d+)$/.exec(scene); if (trip) { log = await voyageLog(scene, sec, craft); kit.want(log[0].run.route); kit.want(craft); }
  const names = Object.keys((await import('/game/sound.js')).MIX);
  for (let t = 0, i = 0; t < sec - .05; t += .1, i++) cx.suspend(Math.max(t, 128 / RATE)).then(() => {
    const t0 = performance.now(), roll = .07 * Math.sin(t * 1.3) * Math.min(1, w[1] / 2) + .03 * Math.sin(t * .71);
    if (scene === 'gallery') { if (i % 25 === 0) kit.play(names[i / 25 | 0], { len: ['bow', 'reed', 'horn'].includes(names[i / 25 | 0]) ? 2 : undefined }); }
    else if (far) kit.update({ craft, w: 9, hs: 1.7, foam: 1, rain: 0, u: 7, thr: 1, luff: 0, shore: 0, pan: 0, roll, mood: 'voyage', behind: +far[1], mid: 0, run: { phase: 'sailing', inStorm: +far[1] < 0, hull: 100, hullMax: 100, foes: [], spells: [], ship: { x: 0, z: 0 } } });
    else if (log) { const f = log[Math.min(i, log.length - 1)]; for (const e of f.events) kit.hear(e, f.run, f.run.ship.x); kit.update({ craft, w: 9, hs: 1.7, foam: 1, rain: 0, u: f.run.ship.u, thr: .35, luff: 0, shore: 0, pan: 0, roll, mood: 'voyage', run: f.run, behind: f.behind, mid: f.run.ship.x, veil: f.run.phase === 'choosing' ? .7 : 0 }); }
    else { if (scene === 'storm' && i % 90 === 20) kit.thunder(.3 + (i % 7) * .3, Math.sin(i)); if (i % 47 === 5 && w[1] > 1.5) kit.slap(.3, craft === 'cruiser'); if (i === 300 && craft !== 'cruiser') kit.snap(craft === 'yacht'); kit.update({ craft, w: w[0], hs: w[1], foam: w[2], rain: w[3], u: 5 + 2 * Math.sin(t / 9), thr: t % 20 < 10 ? .25 : 1, luff: t % 30 > 26 ? .8 : 0, shore: t > 40 && t < 60 ? .6 : 0, pan: .5, roll, mood: scene === 'menu' ? 'menu' : 'free' }); }
    const ms = performance.now() - t0; spent += ms; worst = Math.max(worst, ms); cx.resume();
  });
  const t0 = performance.now(), b = await cx.startRendering(), took = performance.now() - t0, a = b.getChannelData(0), c = b.getChannelData(1), pcm = new Int16Array(a.length * 2); let peak = 0; for (let i = 0; i < a.length; i++) { peak = Math.max(peak, Math.abs(a[i]), Math.abs(c[i])); pcm[2 * i] = Math.max(-1, Math.min(1, a[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, c[i])) * 32767; }
  let s = ''; const u = new Uint8Array(pcm.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { wav: btoa(s), peak, took, spent, worst, voices: kit.count.most, limit: VOICES, dropped: kit.count.dropped, lost: kit.count.lost || [], played: kit.count.played, tune: kit.music.log, bad: a.some(x => x !== x) };
}
// the rules of a real voyage with a simple hand at the helm: every tenth of a second, what happened and how things stand
async function voyageLog(scene, sec, craft) {
  const LATER = { rammer: 'eye', pack: 'eye', serpent: 'eye', current: 'tides', galley: 'tides', witch: 'tides', leviathan: 'deep', face: 'eye' }, id = LATER[scene] || 'shoals', giant = ['witch', 'leviathan', 'face'].includes(scene), hunt = { rammer: ['newRammer', 9, 70], pack: ['newPack', 30, 60], serpent: ['newSerpent', 40, 60] }[scene], hunters = await import('/game/hunters.js'), { strike } = await import('/game/enemies.js');
  const { newRun, makeRnd, runStep, routeOf, STEP } = await import('/game/run.js'), { place, ROUTE, alongOf, acrossOf } = await import('/game/route.js'), { bossStart } = await import('/game/boss.js'); let best = null;
  for (let seed = 3; seed < 40; seed++) {
    const route = routeOf(seed, { light: true, id }), run = newRun(seed, route, { craft, planks: 3, bolts: 2, know: ['whirl', 'phantom'], spells: ['wave', scene === 'boss' ? 'phantom' : 'lightning'] }), rnd = makeRnd(seed), log = []; let l = 0, a = 0, h = -Math.PI / 2, tick = 0, ev = []; if (scene === 'boss' || scene === 'won' || giant) { l = ROUTE.arena.along - 40; run.along = l; run.storm = l - 160; } if (scene === 'sunk') { l = 900; run.along = l; run.storm = 880; } if (scene === 'current' || scene === 'galley') { l = route.currents[0].from - 40; run.along = l; run.storm = l - 260; }
    if (hunt) { route.parts = [{ to: 1, every: 0, size: [0, 0] }]; route.tentacles = []; route.galleons = []; route.rammers = route.packs = route.serpents = route.currents = []; run.storm = -900; }
    while (log.length < sec * 10) {
      const isle = route.islands.find(i => !run.visited.includes(i.id) && i.along > l - 6 && i.along < l + 160 && scene !== 'sunk'), goal = run.boss ? [ROUTE.arena.along + 44 * Math.sin(run.t / 6), 44 * Math.cos(run.t / 6)] : isle ? [isle.along, isle.across - Math.sign(isle.across) * (isle.ring - 6)] : [l + 40, 0], dl = goal[0] - l, da = goal[1] - a, d = Math.hypot(dl, da) || 1, v = scene === 'sunk' && run.t > 12 ? 2 : isle && d < 5 ? .5 : 7, dt = run.phase === 'sailing' ? STEP : 0; l += dl / d * v * dt; a += da / d * v * dt;
      // one foe after another; a boss loses its hull at an even pace, so that all its stages are heard, and goes down before the end. She never sinks: every sound should come
      if (hunt && run.t >= (run.sent || 0) * hunt[1] + 3) { run.sent = (run.sent || 0) + 1; hunters[hunt[0]](run, ...place(l + hunt[2], a + 12), 1); }
      if (hunt || giant || scene === 'galley' || scene === 'current') run.hull = Math.max(run.hull, 60);
      if (giant && run.boss && run.phase === 'sailing') { const i = run.foes.findIndex(f => f.kind === scene), f = run.foes[i], k = run.t / (sec * .78); if (f) { if (k >= 1) strike(run, i, 1e6); else f.hp = Math.min(f.hp, run.boss.most * (1 - k) + 1); } }
      const [x, z] = place(l, a); h = Math.atan2(-dl, da); const pick = run.phase === 'choosing' && tick % 90 === 89 ? (run.offer.kind === 'replace' ? 'keep' : 0) : null, near = run.foes.some(f => Math.hypot(f.x - x, f.z - z) < 14);
      const early = run.events.map(e => ({ ...e })); runStep(run, { x, z, h, vx: v * Math.cos(h), vz: v * Math.sin(h), u: v, aground: false, dodge: near && scene !== 'sunk' ? 1 : 0, cast: giant ? -1 : run.foes.length > 2 ? tick % 2 : -1, pick }, STEP, rnd, route); ev.push(...early.filter(e => giant && e.type === 'sunk' && e.kind === scene), ...run.events.map(e => ({ ...e }))); if (scene === 'won' && run.boss && run.t > 10) for (const f of run.foes) if (f.kind === 'ghost') f.hp = Math.min(f.hp, 1);
      if (++tick % 6 === 0) { const arena = run.boss ? (run.boss.wall - Math.hypot(l - ROUTE.arena.along, a)) / 7 : (run.along - run.storm) / 7; log.push({ run: structuredClone({ ...run, events: [], track: 0 }), events: ev, behind: arena }); ev = []; }
    }
    best = log; const end = run.phase; if (scene === 'voyage' || scene === 'motor' ? log.findIndex(f => f.run.phase === 'sunk') < 0 : scene === 'sunk' ? end === 'sunk' : scene === 'won' ? end === 'won' : end !== 'sunk') break;
  }
  return best;
}
const wav = pcm => { const h = Buffer.alloc(44); h.write('RIFF'); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]); };
const db = x => 20 * Math.log10(x + 1e-9);
// loudness as a listener has it (ITU 1770: a high shelf, then no bass), gated: over all, and the loudest three seconds
function loud(pcm) {
  const n = pcm.length / 4, x = new Int16Array(pcm.buffer, pcm.byteOffset, n * 2), sum = new Float64Array(Math.ceil(n / (RATE / 10))), k1 = Math.exp(-2 * Math.PI * 1500 / RATE), k2 = Math.exp(-2 * Math.PI * 60 / RATE); for (let c = 0; c < 2; c++) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const v = x[2 * i + c] / 32768; a = a * k1 + v * (1 - k1); const s = v * 1.58 - a * .58; b = b * k2 + s * (1 - k2); sum[i / (RATE / 10) | 0] += (s - b) ** 2; } }
  const m = [...sum].map(v => v / (RATE / 10)), avg = a => a.reduce((p, q) => p + q, 0) / (a.length || 1), lu = v => -.691 + 10 * Math.log10(v + 1e-12), win = (len) => m.map((_, i) => avg(m.slice(i, i + len))).slice(0, Math.max(1, m.length - len)), g = win(4).filter(v => lu(v) > -70), r = lu(avg(g)) - 10; const s = win(30).map(lu); return { all: lu(avg(g.filter(v => lu(v) > r))), most: Math.max(...s), least: Math.min(...s) };
}

// how the sound is spread over the octaves round 60 Hz to 8 kHz, in percent; and how much quieter it is on a phone, which plays next to nothing under 250 Hz
function octaves(pcm) {
  const n = pcm.length / 4, x = new Int16Array(pcm.buffer, pcm.byteOffset, n * 2), pass = (f, hp) => { const g = Math.tan(Math.PI * f / RATE), k = hp ? 1.414 : 1 / 1.4, h = 1 / (1 + g * (g + k)); let a = 0, b = 0, s = 0; for (let i = 0; i < n; i++) { const v = (x[2 * i] + x[2 * i + 1]) / 65536, v3 = v - b, v1 = h * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; s += (hp ? v - k * v1 - v2 : v1 * k) ** 2; } return s; };
  const e = [60, 120, 250, 500, 1000, 2000, 4000, 8000].map(f => pass(f)), all = e.reduce((p, q) => p + q, 1e-9); return { share: e.map(v => Math.round(100 * v / all)), phone: 10 * Math.log10(pass(250, true) / all + 1e-9) };
}

(async () => {
  const mime = { '.js': 'text/javascript' }, srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(q.url.split('?')[0])); if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end('<title>sound</title>'); } if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r)); fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(), p = await browser.newPage(); p.on('pageerror', e => { console.error('page: ' + e.message); }); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.evaluate(`window.voyageLog=${voyageLog};window.render=${render}`);
  const run = async (scene, sec, only) => { const o = await p.evaluate(a => render(a), { scene, sec, only, small: !!process.env.PHONE, RATE, WEATHER }), pcm = Buffer.from(o.wav, 'base64'), f = path.join(OUT, `sound-${scene}${only ? '-' + only : ''}.wav`); fs.writeFileSync(f, wav(pcm)); delete o.wav; return { ...o, ...loud(pcm), ...octaves(pcm), f }; };
  const tell = (n, o) => `${n.padEnd(11)} ${o.all.toFixed(1)} LUFS, ${o.least.toFixed(0)} to ${o.most.toFixed(0)}, peak ${db(o.peak).toFixed(1)} dB, ${o.voices} voices, octaves from 60 Hz ${o.share.join(' ')}%, on a phone ${o.phone.toFixed(1)} dB`; let bad = 0; const check = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok    ' : 'FAIL  ') + t); };
  const [, , cmd, scene, sec, only] = process.argv;
  if (cmd === 'play') { const o = await run(scene, +sec || 60, only); console.log(tell(scene, o), JSON.stringify({ took: o.took | 0, script: +(o.spent / 1000).toFixed(2), worst: +o.worst.toFixed(1), dropped: o.dropped, lost: o.lost, tune: o.tune.map(t => t[0].toFixed(0) + ':' + t[1]) }), '\n' + JSON.stringify(o.played), '\n' + o.f); }
  else {
    const only = cmd === 'scenes' ? process.argv.slice(3) : null;
    const a = only ? {} : await p.evaluate(async () => { const s = await import('/game/sound.js'), y = await import('/game/synth.js'); let bad = [], n = 0; for (const k in y.LIST) for (let i = 0; i < y.LIST[k]; i++) { const o = y.make(k, i); n++; if (o.ch.some(d => d.some(x => !(Math.abs(x) <= 1))) || !(o.peak > .05)) bad.push(k + i); } const none = Object.keys(s.MIX).filter(k => !y.LIST[s.TAKE[k] || k]); return { n, bad, none, silent: s.SILENT, ...(c => { const k = s.createSound(c, c.destination, { make: () => ({ R: 32000, ch: [new Float32Array(1)] }), space: () => [new Float32Array(1), new Float32Array(1)] }); return { heard: k.events, marks: k.marks, strikes: k.strikes, deaths: k.deaths }; })(new OfflineAudioContext(2, 1, 32000)) }; }).catch(e => ({ err: e.message }));
    if (a.err) check(false, a.err); else if (!only) {
      check(!a.bad.length, `${a.n} takes, none broken, silent or clipped ${a.bad}`); check(!a.none.length, `every sound in the mix has its takes ${a.none}`);
      const types = new Set(); for (const f of fs.readdirSync(path.join(ROOT, 'game'))) if (/^(run|storm|enemies|boss|bosses|hunters|sea|spells|growth)\.js$/.test(f)) for (const m of fs.readFileSync(path.join(ROOT, 'game', f), 'utf8').matchAll(/type: '(\w+)'|say\(run, '(\w+)'/g)) types.add(m[1] || m[2]);
      const src = ['bosses', 'sea', 'hunters'].map(f => fs.readFileSync(path.join(ROOT, 'game', f + '.js'), 'utf8')).join('\n'), warned = [...new Set([...src.matchAll(/mark\(run, '(\w+)'/g)].map(m => m[1]))], deaf = warned.filter(k => !a.marks.includes(k) || k !== 'tide' && !a.strikes.includes(k)); check(warned.length > 3 && !deaf.length, `each kind of warned blow (${warned.join(', ')}) is heard before and when it lands ${deaf}`);
      const kinds = /const MOVES = \{(.*?)\}/s.exec(fs.readFileSync(path.join(ROOT, 'game/enemies.js'), 'utf8'))[1].split(',').map(k => k.split(':')[0].trim()), quiet = kinds.filter(k => !a.deaths.includes(k) && !['galleon', 'ghost'].includes(k)); check(kinds.length > 9 && !quiet.length, `all ${kinds.length} kinds of foe are heard going down ${quiet}`);
      const mute = [...types].filter(t => !a.heard.includes(t) && !a.silent.includes(t)); check(!mute.length, `all ${types.size} events of a voyage are heard, or on the list of silent ones ${mute}`);
    }
    if (only || cmd !== 'short') for (const [n, sec, lo, hi] of [['calm', 20, -45, -26], ['gale', 20, -30, -15], ['cruiser', 20, -32, -17], ['voyage', 120, -27, -14], ['boss', 50, -25, -13], ['sunk', 30, -30, -13],
      ['rammer', 30, -30, -14], ['pack', 30, -30, -14], ['serpent', 30, -30, -14], ['current', 30, -30, -14], ['galley', 40, -30, -14], ['witch', 60, -25, -12], ['leviathan', 60, -25, -12], ['face', 60, -25, -12]].filter(x => !only || only.includes(x[0]))) {
      const o = await run(n, sec); check(!o.bad && o.peak < .97 && o.all > lo && o.all < hi, tell(n, o)); check(o.voices <= o.limit && o.lost.length === 0, `no warning lost, ${o.dropped} small sounds left out`); check(o.spent / sec < 12, `${(o.spent / sec).toFixed(1)} ms of script for each second, ${(sec * 1000 / o.took).toFixed(0)} times faster than it lasts`);
    }
    const d = []; if (!only) for (const s of [60, 26, 9, -1]) d.push((await run('behind' + s, 22, 'sea')).all); if (!only) check(d.every((v, i) => !i || v > d[i - 1] + 1), `the storm at 60, 26, 9 s and inside: ${d.map(v => v.toFixed(1)).join(', ')} LUFS, each clearly louder than the one before`);
    console.log(bad ? `\n${bad} failed` : '\nAll good');
  }
  await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
