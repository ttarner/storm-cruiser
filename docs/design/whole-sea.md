# The whole sea

What milestone 5 added: four routes, three new enemies, three new bosses, the galley and the choice of a route. This page is the contract that rules, drawing and sound share. The numbers in the code win over the ones here.

What each enemy and boss does, and which bosses are first and last, is Agreed. Everything else here is Proposed: the order of the middle two, how routes open, every number.

## Routes

| `route.id` | Name | Enemies besides longboats, tentacles and galleons | Boss, `boss.kind` | Sky, first and later | What the water does |
| --- | --- | --- | --- | --- | --- |
| `shoals` | Lantern Shoals | none | Ghost ship, `ghost` | Trade wind, Rain shower | nothing |
| `tides` | The Turning Tides | rammer, pack | Tide witch, `witch` | Trade wind, Gale | bands of current that push sideways |
| `deep` | The Deep | rammer, pack, serpent | Leviathan, `leviathan` | Giant waves, less swell at first | nothing |
| `eye` | The Eye | all | The storm, `face` | Thunderstorm | bands of current, fewer |

- Lantern Shoals stays the route it is today, seed for seed.
- A voyage is one route and always starts with a bare ship. Sinking the ghost ship opens two routes at once, The Turning Tides and The Deep, so there is a real choice of three. Winning both opens The Eye.
- The choice is made on the harbour's chart, at the way out, and on the last page of a voyage that opened something. The game remembers it.
- A later route is harder and pays more: `route.bounty` shards on top when it is won.
- The storm behind the ship shows more of a face from route to route: `route.face` is 0, 1, 2, 3.

## New things in the voyage object

`run.v` is 4. A voyage put aside as version 3 is brought up to date by `mend(run)` and goes on.

```js
run.route = 'shoals'                       // the route's id
run.current = { x: 0, z: 0 }               // metres a second the water carries the ship just now; the boat code moves her by it
run.marks = [{ id, kind, x, z, h, r, long, half, t, aim, harm, by }]
        // a warned blow: it lands when t reaches aim, and only then. long 0: a circle of radius r round x, z.
        // Otherwise a road from x, z along h, long metres and half metres to each side.
        // kind: 'bolt' lightning, 'jaws' something comes up, 'tail' the leviathan's tail comes down along the road
run.tides = [{ id, x, z, h, t, half, speed, life, harm, by, hit }]
        // a wall of water that runs along h, half metres to each side. Ours is ghost green; these are the sea's own, dark, with an ember lip
run.boss = { kind, t, wall, stage, hp, most, sunk, turn, flow, at }
        // flow: metres a second the witch's water runs round her island, + is clockwise on the screen; turn: seconds until it changes.
        // at: the angle on the ring where the storm's face stands, 0 is east, PI / 2 south
```

`route` gets `id, boss, bounty, face, pace, rock,  rammers: [along], packs: [along], serpents: [along], currents: [{ from, to, push }]` (metres along the lane, metres a second across it, + to starboard).

## Foes

Every foe has `x, z, h, hp, state, t, v, r`. `state: 'shadow'` always means below the water: it neither harms nor can be harmed, and only its shadow is seen.

| `kind` | States | Size and what the drawing must show |
| --- | --- | --- |
| `rammer` | `sail`; `aim` 1.2 s along `dir`; `charge`; `spent` 1.6 s | A ship 13 m long that is all bow: an iron beak. `aim` draws the same ember road as a broadside, 5 m wide |
| `pack` | `shadow`, `circle`, `bite` (0.7 s warning, then in), `away` | One animal, 3.4 m long, five together. Only back and fin show when it circles; it leaps when it bites |
| `serpent` | `shadow` swims below to a place ahead of the ship; `rise` 1 s on that spot, a pit of embers; `up` 5 s; `sink` 0.8 s | 3 arches and a head, 18 m along `h`. Head towards `h`; it strikes in the circle of 8 m round `x, z` |
| `witch` | `cast` while something is on its way, else `rule` | She stands on top of the fortress in the middle of the arena, on land of radius 13 m, and never moves |
| `leviathan` | `shadow` 60 m long, follows; `rise` 1.6 s; `up`; `gape` 2.4 s, draws the water into its jaws, which are 17 m ahead of the middle, then bites; `tail` while a mark of that kind is out; `sink` 1.4 s | 44 m along `h` above the water, head at +20 m. It fills much of a phone's screen |
| `face` | `gone`; `come` 1.5 s; `stare`; `aim` along `dir` 1.1 s; `cast` | The storm's face in the wall of cloud at `boss.at`, 34 m wide, looking at the middle. `stage` makes it angrier |

## New events

`current {push}` the ship enters or leaves a band (push 0); `turning {flow}` the witch is about to turn the water, 1.6 s ahead; `turned {flow}`; `mark {kind, x, z}` a warning appears; `strike {kind, x, z, r}` it lands, on the ship or not; `tide {x, z}` a wall of water sets out; `charge {id}` now for rammers too; `fins {id}` a pack appears; `bite {id, x, z}` a pack animal goes in; `dive {id, kind}`; `rise {id, kind}`; `gape {x, z}`; `gone` and `come` the face leaves and arrives; `route {id}` never happens in the rules, it is not needed. `aim`, `broadside`, `stage`, `boss`, `sunk`, `hurt` stay as they are; `boss` now has `kind`.

`cause` gains `rammers`, `pack`, `serpents`, `witch`, `leviathan`, `face`. `storm` stays the storm behind the ship.

## The galley

`craft: 'galley'`. 90 hull. Oars that row by themselves, nobody on board. Only in voyages for now: free sailing keeps its three boats. Her dodge turns her on the spot: `magic.spin(side)` swings the bow 100 degrees to that side in 0.35 s and she goes on at full pace along the new course. The rules let no blow land for 0.6 s. She turns tighter than the sailing ship at all times.

`magic.drift = { x, z }`, metres a second, carries any ship over the ground on top of her own way. Null in free sailing.

## Fair play

As before: a shadow or mark at least 0.9 s before anything from below, at least 1.1 s before a boss's blow; nothing closer than 20 m without one; never more than the limit of foes; lightning never flashes the screen more than three times a second.
