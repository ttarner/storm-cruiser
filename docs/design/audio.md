# Audio

Every sound is made in code, from what is on board and what is under it: wood, rope, iron, skin, paper, glass, water, breath. No recordings. **Built, Proposed:** the roguelite keeps it that way.

## The idea

- **Ours** is glass and water. **Theirs** is wood, iron and breath. The interface is paper and a pen on the pages, brass at the helm. Nothing chimes like an app.
- **Somebody is counting.** Four strokes and a fifth across them: the drum in the storm, the oars of the longboats, the ports of a galleon before it fires, the mallet at a shipyard, the beat of the music.
- **You sit on an old ship.** Waves come one by one and pass from side to side, timber creaks when she really rolls, each boat has a voice of her own.
- Every signal is also visible. The game can be played without sound.

## How it is built

| File | Holds |
| --- | --- |
| `game/synth.js` | The takes: each sound as numbers, from bubbles, struck wood and iron, sticking joints, throats, strings. Pure, made once in a worker |
| `game/sound.js` | The mix: three buses, the space they share, beds, voices, what each event sounds like. `MIX` is the whole balance in one table |
| `game/music.js` | The song: time, bass, tune, layers, endings |
| `index.html` | Turns it on at the first touch, and tells it ten times a second how sea, wind and boat are |

`host.hear(event, run, mid)` sends an event of a voyage, `voyage.story()` gives the storm's distance. An event without a sound must be in `SILENT`; the tool checks it.

## The storm

| Distance behind | What you hear |
| --- | --- |
| Over 36 boat-seconds | Thunder far off, now and then |
| 14 to 36 | A low roar, many throats near one note, and the count: slow and dull |
| 3 to 14 | The count is quick and clear, the sea and the wind are pushed down |
| Inside | The roar opens, thunder overhead, a blow against the hull for each point it takes |

## Signals

| Event | Sound |
| --- | --- |
| Tentacle about to rise | Bubbles and a falling note, when the ship is 32 m away |
| Galleon about to fire | Four ports swing up and a fifth, louder |
| Ghost ship about to charge | A creak that rises and stops |
| Ghost ship about to fire all round | A breath drawn in |
| Skill ready | One glass, a different note for each slot |
| Dodge | A gust and a sail, or the engine |
| Hull hit | Wood, or iron on the motor ship; deeper for bigger hits |
| Hull under 25% | A slow bell |
| Ship lost | The sea closes: everything goes dull, and the tune goes down with her |

## Music (Proposed)

A work song that nobody is singing any more, in five. The pump, the drum and the rope keep time; a string, a glass, a bow and an old reed organ carry what is left of the tune. Eight pieces of two bars, in D. Layers come with danger and are slow to leave. The ghost ship brings a chain and a horn. A piece does not return in the same form within 90 seconds. Free sailing and the menu get a few notes, with long rests.

**Open:** whether the game should have recorded music instead. It would need a licence and break the rule that nothing is fetched. Ask first.

## Limits

- At most 24 single sounds at once. The least important goes first, a warning never.
- Many boats share one sound, which grows with their number.
- Sea and weather, ship and fight, and music have their own volume. 70% is as it was mixed.
- Loudness, in LUFS at the mix's own level: calm sea about -26, gale -18, a voyage -18, the ghost ship -14. Nothing clips.

## Checking

`node tools/sound.js` renders seas and voyages faster than they last and measures takes, events, loudness, peaks, voices and script time. `node tools/sound.js play voyage 90` writes `tools/out/sound-voyage.wav`; add `sea`, `fx` or `music` for one bus alone.

The tools cannot hear. Every change needs a person to listen, on a phone and on headphones.
