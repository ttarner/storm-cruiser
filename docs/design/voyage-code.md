# How the voyage code fits together

For milestone M1. Rules know nothing about drawing, drawing knows nothing about rules, and free sailing never loads more than it needs.

| File | Holds | May use |
| --- | --- | --- |
| `game/route.js` | Lane, finish, islands and rings, where danger waits | nothing |
| `game/run.js` | The voyage object and `runStep`; brings the rule files together | the rule files |
| `game/storm.js`, `enemies.js`, `spells.js` | Pure rules, one subject each | `route.js` |
| `game/fleet.js` | Many things drawn on moving water with instancing | `host` |
| `game/trial.js` | The ship trial | `fleet.js`, `host` |
| `game/scene.js` | Draws the voyage: foes, bolts, spells, rings, finish, storm. Knows no rules | `fleet.js`, `host` |
| `game/voyage.js` | Joins rules, drawing, screen and boat | everything above |
| `index.html` | Sea, weather, boats, and the small `host` object | loads `game/` files only when they are needed |

## Directions and units

- Metres and seconds. The boat's heading `h`: ahead is `(cos h, sin h)` in x, z.
- The lane runs north along `x = 36`, from `z = 640` to `z = -760`. So `along = 640 - z` (0 to 1400) and `across = x - 36`, positive to the right on the screen. The boat starts at `h = -PI / 2`. Start and finish lie outside the 1024 m terrain, in open sea 30 m deep.
- The wind blows from the storm to the goal, so also at angle `-PI / 2`.
- `Vref` is 7 m/s over the ground. The storm's front is a value of `along`, starting at -90.

## The voyage object

Plain data, no functions, so it can be copied, compared and saved later.

```js
run = {
  v: 1, seed, t, phase,                 // 'sailing' | 'choosing' | 'sunk' | 'won'
  ship: { x, z, h, vx, vz, u }, along, storm,
  hull: 100, hullMax: 100, inStorm: false, cause: '',        // cause: 'storm' | 'longboats' | 'tentacles' | 'rocks'
  dodge: { cool, safe }, shield: { hp, left }, shot: { cool },
  spells: [{ id: 'wave', cool }, { id: 'shield', cool }],    // the third is 'lightning'
  foes:  [{ id, kind, x, z, h, hp, state, t }],              // kind: 'longboat' | 'tentacle'; a tentacle's state: 'shadow' | 'up'
  shots: [{ x, z, vx, vz, left }], waves: [{ x, z, h, t }],
  islands: [{ id, stay, done }], visited: [], offer: null,   // offer: 'lightning' while choosing
  events: [],                                                // what happened in this step, for effects: { type, ... }
}
```

- `newRun(seed, { limit = 40 })` makes one. `limit` is the most foes alive at once.
- `runStep(run, input, dt, rnd)` moves it on by a fixed 1/60 s and clears `events` first. `rnd` is a seeded function returning 0 to 1; `makeRnd(seed)` is in `run.js`.
- `input = { x, z, h, vx, vz, u, aground, dodge, cast, pick }`. The boat moves in `index.html`; the rules only read where it is. `dodge` is -1, 0 or 1, the side to go to (negative is to port, the boat's left). `cast` is -1 or the slot, 0 or 1. `pick` is null, 0 or 1 (the slot to replace), or `'keep'`.
- Events: `dodge {side}`, `shot`, `hit {id, x, z}`, `sunk {id, kind, x, z}`, `hurt {by, amount}`, `wave`, `shield`, `shieldBroke`, `lightning {points: [[x, z], ...]}`, `shadow {id}`, `rise {id}`, `visit {id}`, `repair {amount}`, `offer`, `taken {id}`, `won`, `lost {cause}`.

## What `index.html` offers

`host` holds what the game files need and nothing more: three.js (`T`, `tsl`), `scene`, `camera`, the boat `K`, the sea textures and uniforms used by `fleet.js`, `groundAt`, and small functions to change craft, weather, view, quality and frame hook. For the boat in a voyage:

```js
magic = { pace: 0, boost: 1, wind: null, idle: false, gust(side) }
```

- `pace`: 0 in free sailing, which leaves every speed exactly as it is. In a voyage it is 4, and the sails are driven so the boat makes 4 m/s through the water straight downwind.
- `boost`: how much faster she moves over the ground than through the water; 1 in free sailing, `Vref / 4` in a voyage. `K.vx`, `K.vz` and `K.u` stay the speed through the water. The rules, the wake, the spray and the sound use them times `boost`. The helm answers faster with it, which keeps her turning circle about 6 m in radius.
- `wind`: null, or the angle the wind must blow towards. Set to null, the wind goes back to its own ways.
- `gust(side)`: throws the boat sideways once. The recharge is a rule, so it is not checked here. `gust(0)` ends a throw at once.
- `idle`: true lets go of the helm, once the voyage has ended. With a `pace`, the power is full unless the helm is pulled well back.

Also on `host`: `borrowView(view, tall, lead)` and `borrowQuality(level)` change the view or graphics for a while and return the function that gives the player's own back; with `lead` the game file places the camera itself, through `aim` and `camera`, and no gesture or key moves it. `still` stops everything but the drawing, `pause()` is the page's own pause, `place()` puts the boat where `K` says. `K.side` is the helm, `K.aground` whether the boat touches the ground.

## The screen

`game/screen.js` builds everything the player reads and presses in a voyage. It makes its own elements and styles, so `index.html` stays as it is, and it knows nothing about the sea.

```js
screen = createScreen(document.getElementById('ui'), { again(), leave(), pause() })   // the pause menu itself belongs to the page
screen.show() / screen.hide()                 // hide removes every trace
screen.input()                                // { dodge: -1|0|1, cast: -1|0|1, pick }, presses since the last call; same object each time
screen.draw(run, dt, points, read)            // each frame; read: { knots, wind, from, turn } for the instruments; points: [{ id, x, y, on, metres }], islands in screen pixels, on = in view
```

`dodge` is 1 or -1 for a press; the side comes from the helm in `voyage.js`, so the screen may always give 1. The choice and end panels open and close from `run.phase`.
