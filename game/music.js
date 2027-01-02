// A work song that nobody is singing any more. The pump, the drum and the rope keep five beats, four and one across them; a string, a glass, a bow and an old reed organ carry what is left
// of the tune. Layers come in with danger and go with it. Each boss brings its own: COLOUR. Each route has its own set of notes and its own pace: WAYS. It asks `play` for notes a moment ahead and knows nothing about Web Audio.
// the seven notes from D up, 0 is home, 7 the octave; and how much quicker it goes. The first is the song as it was; on the later routes one or two notes have sunk by a half step
const WAYS = { shoals: [[0, 2, 3, 5, 7, 9, 10], 0], tides: [[0, 2, 3, 5, 7, 8, 10], -2], deep: [[0, 1, 3, 5, 7, 8, 10], -6], eye: [[0, 1, 3, 5, 7, 9, 10], 4] };
// what a boss adds. skins: the beats struck in every bar; between: strokes between them; horn: its steps over the bass, one for each half of a pair of bars; bell, hum: steps; forms: what is left to play the tune
const COLOUR = {
  ghost: { pace: 8, skins: [0, 1, 2, 3, 4], between: 1, chain: .9, horn: [0], forms: ['reed', 'bow'] },
  witch: { pace: 3, skins: [0, 4], between: 0, chain: .45, bell: [0, 3], hum: [4, 5], forms: ['hum', 'bow'] },                       // bells and a voice, hardly a drum. The bell changes its beat with the water
  leviathan: { pace: -9, skins: [0, 4], deep: 1, between: 0, chain: 0, horn: [0, 1], forms: ['bow'] },                              // slow and very heavy, on two notes a half step apart
  face: { pace: 12, skins: [0, 1, 2, 3, 4], between: 1, chain: .6, horn: [0], choir: [0, 4], forms: ['reed'] },                  // all of it, and the drowned singing
};
let steps = WAYS.shoals[0]; const half = n => { const o = Math.floor(n / 7), s = steps[(n % 7 + 7) % 7]; return 2 ** (o + s / 12); };
// the tune in pieces, each two bars of five: [beat, step, beats]. What a crew would pull to
const TUNE = [
  [[0, 4, 1], [1, 4, .5], [1.5, 3, .5], [2, 2, 1], [3, 0, 2], [5, 2, 1], [6, 3, 1], [7, 4, 3]],
  [[0, 7, 1.5], [1.5, 6, .5], [2, 4, 2], [4, 3, 1], [5, 4, 1], [6, 2, 1], [7, 1, 1], [8, 0, 2]],
  [[0, 0, 1], [1, 2, 1], [2, 3, 1], [3, 2, .5], [3.5, 1, 1.5], [5, -1, 1], [6, 1, 1], [7, 0, 3]],
  [[0, 4, .5], [.5, 5, .5], [1, 6, 1], [2, 4, 1], [3, 3, 2], [5, 4, 1], [6, 3, .5], [6.5, 2, .5], [7, 0, 3]],
  [[0, 2, 2], [2, 1, 1], [3, 0, 2], [5, -3, 1], [6, 0, 1], [7, 1, 3]],
  [[0, 7, 1], [1, 8, 1], [2, 9, 1], [3, 7, 2], [5, 6, 1], [6, 4, 1], [7, 6, 1], [8, 4, 2]],
  [[0, 3, 1.5], [1.5, 4, .5], [2, 3, 1], [3, 1, 2], [5, 2, .5], [5.5, 1, .5], [6, 0, 1], [7, -3, 1], [8, 0, 2]],
  [[0, 0, 3], [3, 4, 2], [5, 3, 2], [7, 2, 1], [8, 1, 2]],
];
const ROOTS = [0, 0, -1, 0, 3, 0, -1, 0], AGAIN = 90;                       // where the bass stands under each pair of bars; seconds before a piece may return in the same form
const { random, min, max } = Math, pick = a => a[random() * a.length | 0];

export function createMusic({ play, now }) {
  let beat = 0, when = 0, bar = 0, heat = 0, mood = '', piece = null, rest = 2, done = '', s = { heat: 0, storm: 0, boss: '', still: 0 }; const used = new Map(), log = [];
  // a held note, from a bed that is tuned to D3; the glass and the string are samples of D5 and D4
  const holdNote = (name, step, at, len, v, o = {}) => play(name, { at, rate: half(step) * (o.octave || 1), len, rise: o.rise ?? .25, fall: o.fall ?? .5, v, pan: o.pan || 0, take: 0 });
  const strike = (name, step, at, v, o = {}) => play(name, { at, rate: half(step) * (o.octave || 1), v, pan: o.pan || 0, take: o.take });
  // a piece of the tune in a form not heard for a while: which piece, on what, how high
  function choose(t, forms) { const free = []; TUNE.forEach((_, i) => { for (const f of forms) if (t - (used.get(i + f) ?? -999) > AGAIN) free.push([i, f]); }); if (!free.length) return null; const last = piece?.i, c = pick(free.filter(x => x[0] !== last)) || pick(free); used.set(c[0] + c[1], t); log.push([t, c[0] + c[1]]); return { i: c[0], form: c[1], bar: 0, thin: 0 }; }
  const FORMS = { string: (n, at, len, v) => strike('string', n, at, v * .95, { pan: .2 }), glass: (n, at, len, v) => strike('rim', n, at, v * .8, { pan: -.3 }), bow: (n, at, len, v, b) => holdNote('bow', n, at, len * b * 1.05, v * 1.15, { octave: 1, rise: .12, fall: .25, pan: -.15 }), reed: (n, at, len, v, b) => holdNote('reed', n, at, len * b, v * .8, { octave: 2, rise: .06, fall: .15, pan: .25 }), hum: (n, at, len, v, b) => holdNote('hum', n, at, len * b * 1.1, v, { octave: 2, rise: .14, fall: .3, pan: -.1 }) };

  function oneBar(at, b, five) {
    const h = s.still ? .1 : heat, sea = mood === 'voyage', root = ROOTS[(bar >> 1) % ROOTS.length], odd = bar & 1, c = COLOUR[s.boss];
    // time: the pump first, then skins, then the chain
    if (sea && h > .30 && !c?.choir) for (let i = 0; i < 5; i++) if (i !== 2 || h > .5) play('pump', { at: at + five(i), v: (.35 + .6 * h) * (i === 4 ? 1.2 : .8) * (.85 + .3 * random()), rate: i === 4 ? .75 : 1, take: i & 1, pan: -.25 });
    if (sea && (h > .46 || c)) for (let i = 0; i < 5; i++) if (c ? c.skins.includes(i) : h > .62 || i === 0 || i === 4) play('skin', { at: at + five(i), v: (.3 + .7 * h) * (i === 4 ? 1 : i ? .5 : .85) * (c?.deep ? 1.35 : 1), rate: (i === 4 ? .8 : 1) * (c?.deep ? .72 : 1), take: i === 4 || !i ? 2 + (i >> 2) : i & 1, pan: .1 });
    if (sea && (h > .8 && !c || c?.between && odd)) for (const x of [1.5, 3.5]) play('skin', { at: at + x * b, v: .34, rate: 1.25, take: 0, pan: .3 });
    if (c && !s.still) {
      if (c.chain) play('chain', { at: at + five(4), v: c.chain, take: bar & 3, pan: -.35 });
      if (c.horn && !odd) c.horn.forEach((n, i, a) => holdNote('horn', root + n, at + i * 5 * b, 9 * b / a.length, .75, { rise: .8, fall: 1.2 }));
      if (c.bell) { const i = s.flow < 0 ? 1 : 0; play('bell', { at: at + five(i ? 2 : 0), rate: half(root + c.bell[odd]) / 1.5, v: .9, take: 0, pan: i ? .45 : -.45 }); }                    // the take is an A
      if (c.hum) holdNote('hum', root + c.hum[odd], at, 5 * b + .5, .7 + .3 * h, { octave: 1, rise: 1, fall: 1, pan: .2 });
      if (c.choir && !odd) c.choir.forEach((n, i) => holdNote('hum', root + n, at + i * .2, 10 * b, .8 + .4 * h, { octave: i ? 1 : .5, rise: 1.4, fall: 1.4, pan: i ? .4 : -.4 }));
    }
    // the ground it stands on
    if (!odd) { const v = mood === 'menu' ? .6 : sea ? .35 + .75 * h : .45; if (sea || piece) { holdNote('bow', root, at, 10 * b + .6, v * .8, { octave: .5, rise: 1.4, fall: 1.4, pan: -.2 }); if (h > .25 || mood === 'menu') holdNote('bow', root + 4, at + b, 9 * b, v * .5, { octave: .5, rise: 1.8, fall: 1.6, pan: .25 }); } }
    if (sea && h > .52 && !c) for (const [x, n] of odd ? [[0, 0], [1.5, 2], [3, 0], [4, 1]] : [[0, 0], [1.5, 4], [3, 2], [4, 0]]) holdNote('reed', root + n, at + x * b, b * .8, .3 + .4 * h, { octave: 1, rise: .03, fall: .12, pan: .35 });
    if (s.storm > .55 && sea && !odd) holdNote('bow', root + 1, at + 2 * b, 6 * b, .35 * s.storm, { octave: .5 * 2 ** (-1 / 12), rise: 2.4, fall: 1.4 });     // a half step off, when it is close
    // what is left of the tune
    if (!piece && --rest <= 0) piece = choose(at, sea ? h < .5 ? ['string', 'glass', 'bow'] : c ? c.forms : ['string', 'reed', 'bow'] : ['string', 'glass']);
    if (piece) {
      for (const [x, n, len] of TUNE[piece.i]) if (x >= piece.bar * 5 && x < piece.bar * 5 + 5 && !(random() < (sea ? .16 - .16 * h : .22) && len < 1.5)) FORMS[piece.form](n, at + (x - piece.bar * 5) * b + random() * .018, len, (.75 + .3 * random()) * (sea ? .7 + .45 * h : mood === 'menu' ? .8 : .7), b);
      if (++piece.bar === 2) { piece = null; rest = 1 + (mood === 'free' ? 7 + random() * 9 : mood === 'menu' ? 2 + random() * 4 : 1 + random() * (7 - 6 * h)) | 0; }
    }
  }
  // the two endings: home at last, or the tune going down with her
  function ending(kind, t) {
    if (kind === 'won') { const b = .62; TUNE[1].forEach(([x, n, len]) => { FORMS.string(n, t + .3 + x * b, len, 1); if (x > 1.9) FORMS.reed(n, t + .3 + x * b, len, .7, b); }); [0, 4, 7].forEach((n, i) => { holdNote('bow', n, t + .3 + (i ? 5 * b : 0), i ? 7 : 10, .7, { octave: i ? 1 : .5, rise: 1.2, fall: 3, pan: (i - 1) * .4 }); strike('rim', n, t + .3 + 10 * b + i * .16, .9, { pan: (i - 1) * .5 }); }); for (let i = 0; i < 5; i++) play('skin', { at: t + .3 + (10 + (i === 4 ? 4.2 : i)) * b * .5, v: i === 4 ? 1 : .5, take: i === 4 ? 2 : 0, rate: i === 4 ? .75 : 1 }); }
    else { [4, 3, 2, 0].forEach((n, i) => strike('string', n, t + 1.6 + i * 1.15, .8 - i * .13, { octave: .5 })); holdNote('bow', 0, t + 1.4, 7, .55, { octave: .5, rise: 1.5, fall: 3 }); holdNote('bow', 2, t + 3, 5.4, .3, { octave: .5, rise: 1.5, fall: 3 }); }
  }
  return {
    log, get heat() { return heat; },
    // o: mood 'free'|'menu'|'voyage'|'won'|'under', heat 0..1, storm 0..1, boss its kind or '', flow which way the witch's water runs, route, still 0..1
    update(o) {
      const t = now(), way = o.mood !== 'free' && o.mood !== 'menu' && WAYS[o.route] || WAYS.shoals; s = o; steps = way[0]; heat += (o.heat - heat) * (o.heat > heat ? .05 : .012);                                    // danger is felt at once and forgotten slowly
      if (o.mood !== mood) { const old = mood; mood = o.mood; if (mood === 'won' || mood === 'under') { if (done !== mood) ending(mood === 'won' ? 'won' : 'under', mood === 'won' ? 2.4 : 0); done = mood; when = t + 12; piece = null; rest = 3; return; } done = ''; if (old && old !== 'free' && mood !== 'menu' || !when) { when = max(when, t + .4); piece = null; rest = mood === 'free' ? 4 : 1; heat = o.heat; } }
      if (mood === 'won' || mood === 'under') return; if (when < t - 1) when = t + .1;
      while (when < t + .35) { const bpm = mood === 'voyage' ? 66 + 34 * heat + way[1] + (COLOUR[o.boss]?.pace || 0) : 58, b = 60 / bpm, at = max(0, when - t); oneBar(at, b, i => (i === 4 ? 4.12 : i) * b); bar++; when += 5 * b; }
    },
  };
}
