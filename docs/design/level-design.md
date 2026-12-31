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

## The generated route

`game/route.js` makes a route from a seed, `node tools/route.js` checks the rules over 1,000 seeds, and `node tools/route.js show SEED` lists one. All numbers are Proposed.

- 3,780 m, nine minutes at 7 m/s, then an arena 190 m across.
- Special islands at about 9, 23, 37, 49, 65 and 81% of the way. At 49% there are two, left and right, one of them cursed.
- 15 plain islands to steer round, 22 to 29 tentacles, 22 to 26 small finds, 7 galleons.
- The straight way is always free and deep, at least 12 m to each side.
- There are never more than 40 s without something to see, choose or avoid.

## Shape of a route

- **Corridor:** about 120 boat-seconds wide. The screen shows only part of it, so there is something to find to the left and right.
- **Edges:** reefs and fog, never an invisible wall.
- **Direction:** the goal is always up the screen. Nothing needed is ever behind the player.
- **Wind:** blows from the storm towards the goal, with today's slow swings and squalls. The windsurfer gains by zigzagging downwind; the sailing boat does better running straight.

## Islands

**Agreed:** two levels. Small pickups are found in passing and are not marked. Special islands are marked from afar, and each kind has its own silhouette so the player knows what it offers before arriving.

Repairs and shards on islands are Agreed. New skills come from experience, not from islands. The rest is Proposed.

| Kind | Offers | Look | In each route |
| --- | --- | --- | --- |
| Shipyard | Repairs 40 hull | Wrecks used as piers, warm lanterns | 2 |
| Shard island | 12 shards | Pale crystals through a broken hull | 3 to 4 |
| Merchant | Repairs or three cards, for shards | A floating market of tied boats | 0 to 1 |
| Lighthouse, once bought in the harbour | Drives the storm back 120 m | A lamp whose beam turns, and stands on the storm when woken | 1 |
| Cursed island | Strong power with a lasting cost | Black thorns and giant ribs, a bile yellow glow (green is the player's magic) | 1 |

**Visiting:** sail into a ring round the island and stay inside for 2 seconds (Proposed; it was 3 before the ship became faster). No docking, no menu to walk through. Enemies can still attack. The choice itself pauses the game.

**Detour cost:** 1 to 12 seconds each at an even pace, more in a fight. A route offers 7. A ship that visits all of them reaches the arena just ahead of the storm.

**Small pickups:** wreckage with shards, a barrel that repairs 5 hull, a floating charm that halves one recharge. One every 16 to 27 boat-seconds, never on the straightest line.

## Rhythm of a route

| Part of the route | What happens |
| --- | --- |
| 0 to 10% | Calm water, one weak group, a shard island in view |
| 10 to 40% | Waves every 15 to 16 s; the first galleon, met alone |
| 40 to 50% | A quiet stretch with a choice between two islands |
| 50 to 85% | Waves every 12 to 14 s, mixed enemies |
| 85 to 100% | Enemies thin out, the sea changes, the boss is seen ahead |

Nobody should sail more than about 30 seconds with nothing to see, choose or avoid.

## The four routes

**Agreed:** the order in which enemies appear. Names, weather and themes are Proposed. The weathers are presets that already exist.

| Route | Enemies | Boss | Weather |
| --- | --- | --- | --- |
| 1. Lantern Shoals | Longboats, tentacles, ghost galleon | Ghost ship | Trade wind, turning to Rain shower |
| 2. The Turning Tides | Adds rammer and predator pack | Tide witch | Trade wind, turning to Gale |
| 3. The Deep | Adds sea serpent | Leviathan | Giant waves, with a lower swell that rises on the way |
| 4. The Eye | All of them | The storm | Thunderstorm |

**As built (Proposed).** Sinking the ghost ship opens the second and the third route together, so there is a choice at once. Winning both opens the fourth. The route is chosen at the way out on the harbour's chart, or on the last page of the voyage that opened it. Later routes pay 15, 25 and 40 shards on top when won.

- **Currents** cross the way in bands: five in The Turning Tides, three in The Eye. They push sideways at under half the ship's pace, always the same way within a band, and end well before the arena.
- **The storm behind** follows a little more slowly on the later routes, where there is more to steer round, and shows more of a face on each.
- **The numbers** for each route are in `ROUTES` in `game/route.js`. Lantern Shoals has not changed, seed for seed; `node tools/whole.js` guards that.

`node tools/whole.js ROUTE 60` sends automatic players along one route. With a usual hand the first three are won about half the time or more, and The Eye about one time in four; quick hands win it about half the time. People decide in the end.

A tall swell hides low things in the isometric view. On route 3, check that shadows and shots stay readable, and lower the swell before adding interface.

## Making routes

Each voyage is generated from a seed, so it can be repeated and tested. Reject a route when:

- an island cannot be reached because of depth or lack of room to turn;
- two special islands are closer than 30 boat-seconds along the route, unless they form a choice between two;
- there is no shipyard in the first half;
- there is no shard island in the first third;
- the straight line to the goal is blocked;
- islands leave the sailing ship in a wind shadow for more than 8 seconds on the straight line.

Test the rules over at least 1,000 seeds and report the share rejected and the spread of detour costs.

## Guidance (Agreed)

An icon with an arrow at the edge of the screen points to special islands that are out of view. A small chart shows the surroundings. **Proposed:** the distance appears under the icon, and the chart uncovers as you sail. No compass strip.
