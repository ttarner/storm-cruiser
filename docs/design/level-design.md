# Level design

Routes, islands and rhythm. Numbers are Proposed starting values. Timing uses *boat-seconds* from [game design](game-design.md).

## From today's map to a route

Today there is one fixed square of 1024 m with twelve islands. A straight route of 540 boat-seconds needs more:

| Ship | `Vref` | Route length |
| --- | --- | --- |
| Sailing ship | 7 m/s | 3,780 m |
| Windsurfer | 9 m/s | 4,860 m |
| Motor ship | 10 m/s | 5,400 m |

So a route is a corridor, longer than the map in one direction. How to build it is in [technical design](technical-design.md). The first prototype can avoid the problem: with the sailing ship, crossing today's map and a stretch of open sea at each end takes a little over 3 minutes, enough to test whether the chase is fun.

## M1 route

On today's map, in `game/route.js`. `node tools/route.js` checks it on the real sea bed. Numbers are Proposed; lengths in metres, at 7 m/s. The lane is 1,400 m long.

| Place | Along | Across | Purpose |
| --- | --- | --- | --- |
| Tentacle | 220 | 11 | The first, beside the lane |
| Tentacle | 350 | -9 | The same on the other side |
| Tentacle | 485 | 18 | On the way in to the repair |
| Repair island, ring 42 | 548 | 52 | 40 hull; about 1 s extra |
| Tentacle | 635 | -22 | On an early way to the spell |
| Tentacle | 745 | -70 | Before the spell ring |
| Spell island, ring 38 | 805 | -124 | New spell; about 5 s extra aimed for early, 10 s turning off at 45 degrees |
| Tentacle | 872 | -48 | On the way back |
| Tentacle | 1010 | 7 | On the lane, shallows to the left |
| Tentacle | 1140 | -12 | The last stretch, open sea |
| Tentacle | 1265 | 8 | The same on the other side |

The real boat makes about 7.0 m/s, so about 200 s straight and 8 to 10 s more for both islands. The storm (90 m or 13 s behind, at 0.96 rising to 0.98 `Vref`) reaches the goal at about 220 s. That is sailing time only, without fights or mistakes. **To test:** the time may not press at all. On an upright phone both islands are off the screen from the lane, so the arrows must show in time to turn.

## Shape of a route

- **Corridor:** about 120 boat-seconds wide. The screen shows only part of it, so there is something to find to the left and right.
- **Edges:** reefs and fog, never an invisible wall.
- **Direction:** the goal is always up the screen. Nothing needed is ever behind the player.
- **Wind:** blows from the storm towards the goal, with today's slow swings and squalls. The windsurfer gains by zigzagging downwind; the sailing boat does better running straight.

## Islands

**Agreed:** two levels. Small pickups are found in passing and are not marked. Special islands are marked from afar, and each kind has its own silhouette so the player knows what it offers before arriving.

Repairs and new spells on islands are Agreed. The set of kinds and their looks are Proposed.

| Kind | Offers | Look | In each route |
| --- | --- | --- | --- |
| Shipyard | Repairs 40 hull | Wrecks used as piers, warm lanterns | 2 |
| Sanctuary | A new spell, one of two | Drowned ruins, glowing runes | 2 to 3 |
| Merchant | Trades for what you picked up | A floating market of tied boats | 0 to 1 |
| Cursed island | Strong power with a lasting cost | Black rocks like bones, green mist | 1 |

**Visiting:** sail into a ring round the island and stay inside for 2 seconds (Proposed; it was 3 before the ship became faster). No docking, no menu to walk through. Enemies can still attack. The choice itself pauses the game.

**Detour cost:** a special island sits 15 to 25 boat-seconds to one side, so a visit costs about 40 seconds. A route offers 6 to 7, and the time allows about five. Choosing which to skip is the point.

**Small pickups:** wreckage with shards, a barrel that repairs 5 hull, a floating charm that halves one recharge. One every 20 to 30 boat-seconds, never on the straightest line.

## Rhythm of a route

| Part of the route | What happens |
| --- | --- |
| 0 to 10% | Calm water, one weak group, a shipyard or sanctuary in view |
| 10 to 40% | Waves every 25 s; the route's first new enemy, met alone |
| 40 to 50% | A quiet stretch with a choice between two islands |
| 50 to 85% | Waves every 18 s, mixed enemies, the cursed island |
| 85 to 100% | Enemies thin out, the sea changes, the boss is seen ahead |

Nobody should sail more than about 30 seconds with nothing to see, choose or avoid.

## The four routes

**Agreed:** the order in which enemies appear. Names, weather and themes are Proposed. The weathers are presets that already exist.

| Route | Enemies | Boss | Weather |
| --- | --- | --- | --- |
| 1. Lantern Shoals | Longboats, tentacles, ghost galleon | Ghost ship | Golden hour, turning to Rain shower |
| 2. The Turning Tides | Adds rammer and predator pack | Tide witch | Trade wind, turning to Gale |
| 3. The Deep | Adds sea serpent | Leviathan | Giant waves |
| 4. The Eye | All of them | The storm | Thunderstorm |

A tall swell hides low things in the isometric view. On route 3, check that shadows and shots stay readable, and lower the swell before adding interface.

## Making routes

Each voyage is generated from a seed, so it can be repeated and tested. Reject a route when:

- an island cannot be reached because of depth or lack of room to turn;
- two special islands are closer than 30 boat-seconds along the route, unless they form a choice between two;
- there is no shipyard in the first half;
- there is no sanctuary in the first third;
- the straight line to the goal is blocked;
- islands leave the sailing ship in a wind shadow for more than 8 seconds on the straight line.

Test the rules over at least 1,000 seeds and report the share rejected and the spread of detour costs.

## Guidance (Agreed)

An icon with an arrow at the edge of the screen points to special islands that are out of view. A small chart shows the surroundings. **Proposed:** the distance appears under the icon, and the chart uncovers as you sail. No compass strip.
