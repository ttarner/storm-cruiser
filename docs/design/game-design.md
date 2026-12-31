# Game design

How a voyage plays, with starting numbers. Status words are explained in [concept](concept.md).

## The loop (Agreed)

1. Choose a ship and set sail.
2. Advance at your own pace while enemies arrive in waves.
3. Turn aside to islands for shards, repairs, trade and power. Each detour costs time.
4. Fight the boss at the end of the route.
5. **Proposed:** a win can open new routes, and the next voyage may take any route that is open.
6. When the ship sinks, return to the harbour with your shards and go again.

A voyage is one route. The four routes, in order, are in [level design](level-design.md).

## Reference speed

The ships differ by three times in speed, so distances and enemy speeds are written in units of `Vref`, a ship's normal pace in a voyage. One *boat-second* is the distance covered in one second at `Vref`.

| Ship in the game today | Measured speed | `Vref` (Proposed) |
| --- | --- | --- |
| Sailing boat, wind 11 m/s, 130° off the wind | 7.7 kn, 4.0 m/s | 7 m/s, magic adds the rest (4 felt slow when played) |
| Windsurfer, wind 11 m/s, 130° off the wind | 27.5 kn, 14.1 m/s | 9 m/s |
| Cabin cruiser, flat water, full throttle | 27 kn, 14.0 m/s (from the drag formula) | 10 m/s |

Sail speeds come from `node tools/physics.js`.

**A trap to avoid:** `Vref` has to be progress *towards the goal*, and running straight downwind is slow. At 11 m/s of wind the sailing boat makes 6.4 kn (3.3 m/s) dead downwind, the windsurfer 10.5 kn (5.4 m/s). Light wind is far slower still. **Agreed:** in a voyage, magic may drive the sails harder than the real wind. **Proposed:** tune it so that each ship reaches `Vref` on the straight line, and wind strength changes the feel and the sea more than the pace. Free sailing keeps today's honest physics.

## The storm

**Agreed:** it chases from behind, replaces a countdown, and damages the hull when it reaches you. You are never asked to go back.

**Proposed:** the wind blows from the storm towards the goal. Running ahead is then downwind for the sailing ships, and turning back means fighting the wind, so the world itself says "forward". The real wind model already makes this true: no sail drives a boat within 35° of the wind.

| Value | Start | Range | Too low | Too high |
| --- | --- | --- | --- | --- |
| Route length | 540 boat-seconds | 420 to 660 | No room for choices | Too long for a phone |
| Storm start, behind the ship | 18 boat-seconds (130 m) | 10 to 60 | Panic at once | No threat for minutes |
| Storm speed at the start | 0.86 `Vref` | 0.7 to 0.95 | No pressure | Nobody visits islands |
| Storm speed after 8 minutes | 0.97 `Vref`, rising evenly | 0.85 to 1.0 | The end is slack | Mistakes cannot be recovered |
| Hull damage inside the storm | 4 a second | 2 to 8 | Ignored | Instant loss |

With these values a ship at `Vref` reaches the end of the route in 9 minutes with the storm about 45 seconds behind. Automatic players who visit every island arrive with 10 to 20 seconds left. The fight with the boss takes about a minute and a half more. Check with `node tools/run.js`.

**Built, Proposed:** at the boss the storm stops and closes round the arena, so the fight is not lost to the clock.

## Moving and dodging

**Agreed:** free movement ahead and to the sides, no automatic scrolling, and the sea is wider than the screen. Each ship dodges in its own way.

| Ship | Dodge (Agreed) | Character (Proposed) | In the game today |
| --- | --- | --- | --- |
| Sailing ship | A gust throws it sideways | Balanced, the first ship | Yes, the sailing boat |
| Oared galley | A hard turn on the spot | Nimble, light hull, fires faster | Yes, in voyages only |
| Motor ship | A burst of throttle ahead | Armoured, slow to turn | Yes, the cabin cruiser |

The windsurfer also exists in the game. **Open:** whether it becomes a playable ship.

| Dodge value (Proposed) | Start | Range |
| --- | --- | --- |
| Time | 0.35 s | 0.25 to 0.5 |
| Distance | 2 hull lengths | 1.5 to 3 |
| No damage during | 0.3 s | 0.2 to 0.4 |
| Recharge | 4 s | 2.5 to 6 |

The biggest risk in the design is a ship that feels slow and helpless. A dodge must start within 0.1 s of the press, whatever the waves are doing.

## Hull (Agreed)

Hull is the ship's health. Hits, the storm and running aground lower it; islands repair it. There is no mana: spells have recharge times only.

Starting hull, Proposed: 100 for the sailing ship, 90 for the galley, 130 for the motor ship. Passive upgrades and barriers can absorb or reduce damage.

## Attacks and spells

**Agreed:** basic attacks fire by themselves; two or three strong spells are cast by hand; the three families are attack, defence and boost. This split is provisional until it has been played.

**Proposed:** start with **two** spell slots on every platform. Three spells and a dodge make four buttons for one thumb.

The spells below are Proposed. All of them act on wind or water where they can. Damage is in hull points.

| Spell | Family | Effect | Recharge |
| --- | --- | --- | --- |
| Rogue wave | Attack | A wave rolls 96 m ahead: 40 damage, pushes ships back | 12 s |
| St. Elmo's fire | Attack | 25 damage, jumps to 4 ships near each other | 9 s |
| Standing water | Defence | Absorbs 30 damage for up to 4 s | 14 s |
| Fog bank | Defence | Enemies lose their aim for 5 s | 16 s |
| Whirlpool | Attack | Opens on the thickest group ahead: drags ships together and grinds them for 5 s. From the harbour | 13 s |
| Phantom ship | Attack | A drowned ship sails beside you and fires for 9 s. From the harbour | 22 s |
| Borrowed wind | Boost | 6 s: 30% faster ship, 40% faster basic attacks, 25% more damage taken | 18 s |

Basic attack, Proposed: a bolt at the nearest enemy, 10 damage, every 0.9 s, range 70 m.

## Growing during a voyage (Agreed)

1. Beaten enemies give experience. A boat that breaks itself on the ship gives none.
2. Each level offers three cards and the player takes one: a **new skill** or an improvement for what the ship already has.
3. **Experience unlocks skills, islands do not.** Islands give **shards**, to be carried to the end of the voyage.
4. A voyage starts with one skill, rogue wave, and an empty slot. When both slots are full, the player chooses which skill to replace, and loses its improvements. Keeping the old one is always allowed.

**Proposed:** a level needs `8 + 7 × (level − 1)` experience. Aim for 8 to 10 levels in a voyage. The game pauses while the player chooses.

Improvements should change what a skill does, not only its numbers. The list is `CARDS` in `game/growth.js`, its words are in `game/screen.js`.

**Shards (Agreed: carried to the end of the voyage).** 12 on a shard island, 3 in a crate. They count only when the ghost ship is sunk, and are lost with the ship. Proposed: they can also be spent on the way: a merchant repairs 40 hull for 8 or sells three cards for 12. What they buy between voyages is under [Between voyages](#between-voyages-agreed).

**Curses (Proposed).** The cursed island offers two of three, for the whole voyage: 40% more damage for 25 hull; skills 30% sooner for blows 20% harder; shards twice for a storm 5% faster.

## Enemies

**Agreed:** six enemies in two families. Ships stay on the surface, are seen coming and attack from a distance. Monsters come up from the water, sometimes close, and attack at short range. Behaviour and order of appearance are Agreed; numbers are Proposed.

| Enemy | Family | Behaviour | Hull | Damage | Speed | Experience |
| --- | --- | --- | --- | --- | --- | --- |
| Damned longboats | Ship | Come in groups of 4 to 6, straight at you | 15 | 10 on contact | 0.9 `Vref` | 1 |
| Ghost galleon | Ship | Keeps its distance, fires broadsides | 100 | 4 a ball, 5 balls | 0.6 `Vref` | 8 |
| Rammer | Ship | Takes aim for 1.2 s, then charges in a line | 50 | 20 | 1.8 `Vref` in a charge | 4 |
| Predator pack | Monster | Circles, then bites the sides | 12 each, 5 in a pack | 5 a bite | 1.2 `Vref` | 1 each |
| Tentacles | Monster | Rise from a shadow and block the way | 40 | 12 | Fixed | 3 |
| Sea serpent | Monster | Dives and comes up ahead of you | 120 | 18 | 1.1 `Vref` | 10 |

**The later three as built (Proposed).** A rammer aims along a marked road, and is easy to sink while it lies spent. A pack bites one animal at a time, each 0.7 s after it turns in, and gives up after half a minute. A serpent comes up five times, a second after its place is shown. They steer round islands, and fog blinds them.

Hull grows along the route: `toughAt` in `game/route.js` multiplies it by 1 at the start and 3.8 at the end, because the player's damage grows too.

Rules for fairness (Proposed):

- Anything that comes up from below shows a shadow for at least 0.9 s first.
- Enemy shots travel no faster than 2.5 `Vref`, so they can be dodged.
- Nothing appears on screen without a warning or closer than 20 m.
- At most 40 enemies are active on a phone. See [technical design](technical-design.md).

## Bosses

**Agreed:** four bosses, one at the end of each route, starting with the ghost ship and ending with the storm itself. The order of the middle two and the fight details are Proposed.

| Order | Boss | The fight | What it tests |
| --- | --- | --- | --- |
| 1 | Ghost ship | Moves like you and fires broadsides | Reading shots and dodging |
| 2 | Tide witch | Stays on a fortress island, raises waves and turns the currents | Holding a course |
| 3 | Leviathan | Dives, surfaces, fills much of the screen | Position and spell timing |
| 4 | The storm | Takes a face and strikes from every side | Everything learned so far |

**The ghost ship as built (Proposed).** 4,600 hull, in an arena 190 m across. It circles the player and fires 7 balls. It braces and charges along a marked road. After a third of its hull is gone it also throws rings of shot with two ways out, and calls longboats; after two thirds everything comes faster. Every attack is shown on the water at least 1.1 s before. In the arena the wind is always behind the player, so that the ship can turn anywhere.

**The tide witch as built (Proposed).** 4,300 hull, on a rock in the middle of the arena. The water runs round her at 2.2 to 3.2 m/s and turns every 9 to 14 s, which she shows 1.6 s before. She sends walls of water across the arena, balls and, close to her rock, something from below.

**The leviathan as built (Proposed).** 4,900 hull. It rises through the water, brings its tail down along a marked road, and draws the ship towards its open jaws for 2.4 s before it bites. It can be hurt only while it is up, for about 11 s at a time.

**The storm as built (Proposed).** 1,800 hull, because it stands far off in the wall of cloud and most bolts have a long way to go. It leaves and comes back on another side. Marked lightning, fans of balls, walls of water and gusts, and the arena grows smaller by a third and two thirds of its hull.

All three change at one third and two thirds, like the ghost ship, and show every blow at least 1.1 s before it lands. `node tools/whole.js` checks this.

The storm cannot be fought before the last route. Until then it can only be outrun.

## Learning by sailing (Proposed)

There is no tutorial. Short words are scratched with a nail into the brass beside the thing they concern, by nobody named. They show only while that thing is in front of the ship, and once it has been done the scratch is worn smooth. Rules: `game/notes.js`. Words: `NOTES` in `game/words.js`, at most 40 letters in English and 48 elsewhere, and each must stand alone.

| Note | When | Learned by |
| --- | --- | --- |
| Helm | 2 s without steering | Turning |
| Bolts | The first foes within 95 m | Two sunk |
| First, second skill | Ready, with two boats or one big ship ahead | Casting it |
| Dodge | A blow on its way, and the dodge ready | Dodging |
| Ring | An island within 60 m of its ring that this course would miss | A visit |
| Level | The first experience, no fight close by | Taking a card |
| Shards | Shards aboard, no fight close by | A voyage ending with some, landed or lost |
| Storm | Less than 70 m behind | Drawing 12 m ahead again |
| Aground | 0.8 s on the rocks | Getting off |

- One at a time, 6 s clear between two, 8 s at most. Never while a card is chosen.
- One that is not heeded returns after 45 s, at most three times in a voyage and six times ever.
- Doing it first means the note never comes. Whoever steers, casts and dodges unprompted is also spared bolts, level and shards.
- Currents and repair have no note: the drift is seen, and the ring already teaches the shipyard.

`node tools/notes.js` checks this with automatic players: a new hand sees 7 to 9 notes in a first voyage, one who knows the ship usually sees one.

## Between voyages (Agreed)

Sinking loses the voyage's skills and levels. **Shards** brought to the end of a voyage are spent at the harbour. **Agreed:** if the ship sinks, all of them are lost.

- **Mostly unlocks:** ships, skills that can then appear on the cards, new kinds of island.
- **A few small permanent upgrades,** such as a little more hull. Players should win because they got better, not because they played longer.

**Proposed:** all permanent upgrades together never add more than 20% hull or 10% damage. The first win earns enough for one unlock.

**The harbour as built (Proposed prices, in shards).** A sea chart with six places, from the main menu and from the end of a voyage. What is bought is inked in, the rest is a faint sketch. Every price and effect is shown before paying, and the chart always names the next aim.

| Place | What it sells | Price |
| --- | --- | --- |
| Ships | Galley, motor ship | 45, 60 |
| Skills | Whirlpool, phantom ship: from then on they can appear on the cards | 20, 35 |
| Islands | Lighthouse: one on every route, drives the storm back | 30 |
| Refit | Thicker planks, 5 hull each, three times | 15, 25, 40 |
| Refit | Keener bolts, 5% each, twice | 20, 35 |
| Log | One line for each voyage | |
| Way out | The route of the next voyage. Nothing is sold | |

Everything together costs 280. Prices are `GOODS` in `game/harbour.js`, words are in `game/words.js`.

**Ships (Proposed numbers).** `SHIPS` in `game/run.js`. The motor ship has 130 hull instead of 100, fires 15% more slowly, dodges every 5 s with a 19 m burst ahead, and turns in 9 m instead of 6.

**Measured** with an automatic player, 300 voyages each, visiting every island: the sailing ship wins 53%, the motor ship 68%, the sailing ship with everything bought 72%. A winner brings home about 33 shards, or 15 without islands. It is a guide to balance, not proof of fun.

**A voyage put aside (Proposed).** Leaving to the main menu or closing the game keeps the voyage. The main menu then offers Carry on, or New voyage, which gives it up.

## Ways it can go wrong

| Risk | Sign | First thing to try |
| --- | --- | --- |
| The ship feels heavy | Players take hits they saw coming | Faster dodge, less inertia in a voyage |
| Islands ignored | Fewer than 2 visits a voyage | Slower storm, better rewards |
| Islands automatic | Every island visited, every time | Faster storm, islands further apart |
| Waiting for experience | Players hover in front of the storm | Fewer enemies near the storm |
| Unreadable screen | Hits from things not noticed | Fewer enemies, stronger shot colour |

## Modes (Agreed)

Voyage is the game. Free sailing is a mode of its own in the main menu: boat, camera and weather buttons, no enemies.

## Open

- Is the windsurfer a playable ship, a secret unlock, or only in free sailing?
