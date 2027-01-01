# Audio

Every sound is made in code, from what is on board and what is under it: wood, rope, iron, skin, paper, glass, water, breath. No recordings. **Built, Proposed:** the roguelite keeps it that way.

## The idea

- **Ours** is glass and water. **Theirs** is wood, iron and breath. The interface is paper and a pen on the pages, wood and rope at the helm. Nothing chimes like an app.
- **Somebody is counting.** Four strokes and a fifth across them: the drum in the storm, the oars of the longboats, the ports of a galleon before it fires, the teeth of a rammer's iron bow, the fins of a pack, what the storm's face says, the mallet at a shipyard, the beat of the music.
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

What only some voyages need is made when one starts: `LATER` lists it by route, by ship and by boss. Free sailing and Lantern Shoals make nothing of it. Each later route adds about 11 to 12 MB to the 49 MB of the rest, the galley 1.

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
| Rammer about to charge | An iron bow drawn back over five teeth, then water torn open by iron |
| Pack | Five fins one after the other; before a bite, a growl that climbs and a leap. Teeth only when it hits |
| Serpent about to rise | The water pulled apart, for the second it takes; then a long throat |
| Lightning about to strike | The air crackles, closer and closer together |
| Something about to come up | Water drawn in from below; then jaws |
| Tail about to fall | The sea running off it, over the ship |
| Wall of water | It stands up far down, falls forward, and then runs past from where it is |
| Band of current | Quiet: water along the keel, from the side it comes from |
| The witch's sea about to turn | It slows down and stops; then all of it goes to the other side |
| The witch sends something | A bell under water |
| Leviathan about to bite | Water running in, faster and higher, for as long as the bite takes to come |
| The storm's face about to fire | Thunder that says four things and a fifth |
| A board pressed, a peg put in | Wood set down on paper; the peg lighter |
| A price paid | A stick that splits |
| A stroke cut after a sinking | One blow of a chisel |
| A strip or a page turned | Paper |
| Skill ready | One glass, a different note for each slot |
| Dodge | A gust and a sail, or the engine, or one bank of oars backing water |
| Hull hit | Wood, or iron on the motor ship; deeper for bigger hits |
| Hull under 25% | A slow bell |
| Ship lost | The sea closes: everything goes dull, and the tune goes down with her |

A warning before a warned blow is bent to the seconds the rules give, so it ends when the blow lands.

## The bosses

| Boss | What it is made of | How it ends |
| --- | --- | --- |
| Ghost ship | A creaking hull, a horn, a chain | She breaks up |
| Tide witch | Bells under water, chains, a voice that never finds a word | The chains go first, then the bells, and the voice goes up for the first time |
| Leviathan | One very low breath, as long as it is | It lets the breath out and goes down |
| The storm | Thunder with a mouth | Everything the sea has taken finds one note, and lets it go |

## The galley

Oars that row by themselves, quicker the faster she is, to a hollow log: four strokes and a deeper fifth. No motor, no sail.

## Music (Proposed)

A work song that nobody is singing any more, in five. The pump, the drum and the rope keep time; a string, a glass, a bow and an old reed organ carry what is left of the tune. Eight pieces of two bars, in D. Layers come with danger and are slow to leave. The ghost ship brings a chain and a horn. The witch brings a bell and a held voice and hardly any drum, and her bell moves to another beat when the water turns. The leviathan slows everything down over two notes a half step apart. The storm brings all of it and a choir. On the later routes one or two notes of the tune lie a half step lower, and the pace shifts by a few beats: `WAYS` and `COLOUR` in the file. A piece does not return in the same form within 90 seconds. Free sailing and the menu get a few notes, with long rests.

**Open:** whether the game should have recorded music instead. It would need a licence and break the rule that nothing is fetched. Ask first.

## Limits

- At most 24 single sounds at once. The least important goes first, a warning never.
- Many boats share one sound, which grows with their number.
- Sea and weather, ship and fight, and music have their own volume. 70% is as it was mixed.
- Loudness, in LUFS at the mix's own level: calm sea about -26, gale -18, a voyage and each foe -18 to -20, a boss -14. Nothing clips.

## Checking

`node tools/sound.js` renders seas and voyages faster than they last and measures takes, events, loudness, peaks, voices and script time. `node tools/sound.js play voyage 90` writes `tools/out/sound-voyage.wav`; add `sea`, `fx` or `music` for one bus alone. Each later foe and boss, the current and the galley have a scene, played by the real rules: `node tools/sound.js scenes witch face` checks only those. It also shows how the sound is spread over the octaves, and how much is left of it on a phone, which plays next to nothing under 250 Hz.

A phone's own speaker plays next to nothing under 250 Hz. There the mix adds the overtones of its deep notes, from which the ear hears the note itself: `small` in `createSound`. Above 250 Hz the bosses are 1.0 to 1.7 dB louder than without it, a calm sea 0.8. `PHONE=1 node tools/sound.js` measures that mix.

The tools cannot hear. Every change needs a person to listen, on a phone and on headphones.
