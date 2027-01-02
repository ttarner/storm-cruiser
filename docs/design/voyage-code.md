# How the voyage code fits together

Rules know nothing about drawing, drawing knows nothing about rules, and free sailing never loads more than it needs.

| File | Holds | May use |
| --- | --- | --- |
| `game/route.js` | The lane, and `makeRoute`, which makes islands, rings, dangers, currents and finds from a seed. `ROUTES`: the four routes | nothing |
| `game/shapes.js`, `models.js` | Bodies as plain geometry | three.js |
| `game/run.js` | The voyage object and `runStep`; brings the rule files together | the rule files |
| `game/storm.js`, `enemies.js`, `hunters.js`, `boss.js`, `bosses.js`, `sea.js`, `spells.js`, `growth.js` | Pure rules, one subject each. `hunters.js`: rammer, pack, serpent. `boss.js`: the arena and the ghost ship; `bosses.js`: the other three. `sea.js`: marked blows, walls of water, currents. `growth.js`: experience, cards, islands, shards, finds | `route.js`, each other |
| `game/fleet.js` | Many things drawn on moving water with instancing | `host` |
| `game/trial.js` | The ship trial | `fleet.js`, `host` |
| `game/scene.js` | Draws the voyage: foes, bolts, spells, rings, finish, storm. Knows no rules | `fleet.js`, `host` |
| `game/beasts.js`, `giants.js`, `giant-shapes.js` | Bodies and movements of the later enemies and of the three later bosses, used by the scene | `fleet.js`, `host` |
| `game/ending.js` | The end of a voyage: how the player's ship goes down, how the last enemy does, where the camera looks meanwhile | `models.js`, `fit.js`, `host` |
| `game/sky.js` | The weather of each route, first and later, eased in along the way, and the clearing after a win | `host` |
| `game/harbour.js`, `words.js` | What stays between voyages: prices, buying, the log, saving. Pure rules and the texts | nothing |
| `game/fit.js` | How the ship is fitted out for whoever sails her: text, side of the helm, movement, flashes, buzz. Whatever moves or flashes asks it | |
| `game/table.js` | The table the pages lie on: lean, lamp, strokes cut into a board | |
| `game/notes.js` | When a note of the first voyage is due, and when it has been learned | |
| `game/port.js` | Draws the harbour from `chart.js`, `icons.js` and `words.js` | `harbour.js` |
| `game/synth.js`, `sound.js`, `music.js` | Everything heard, see [audio](audio.md). Knows events, not rules | nothing |
| `game/voyage.js` | Joins rules, drawing, screen and boat | everything above |
| `index.html` | Sea, weather, boats, and the small `host` object | loads `game/` files only when they are needed |

## Directions and units

- Metres and seconds. The boat's heading `h`: ahead is `(cos h, sin h)` in x, z.
- The lane runs north along `x = 36`, from `z = 640` to `z = -3140`, and the arena lies beyond. So `along = 640 - z` (0 to 3780) and `across = x - 36`, positive to the right on the screen. The boat starts at `h = -PI / 2`. The land is a window that follows the ship, see `host.land`.
- The wind blows from the storm to the goal, so also at angle `-PI / 2`.
- `Vref` is 7 m/s over the ground. The storm's front is a value of `along`, starting at -130.

## The voyage object

Plain data, no functions, so it can be copied, compared and saved later.

```js
run = {
  v: 4, seed, route: 'shoals', t, phase,                 // 'sailing' | 'choosing' | 'sunk' | 'won'
  ship: { x, z, h, vx, vz, u }, along, storm,
  hull: 100, hullMax: 100, inStorm: false, cause: '',        // cause: 'storm' | 'longboats' | 'tentacles' | 'galleons' | 'ghost' | 'rocks' | 'rammers' | 'pack' | 'serpents' | 'witch' | 'leviathan' | 'face'
  craft: 'yacht', planks: 0, bolts: 0, know: [],              // what the harbour gave; know: bought skills that may come up on the cards
  dodge: { cool, safe }, shield: { hp, left }, fog: { left }, wind: { left }, shot: { cool },
  spells: [{ id: 'wave', cool, max }, null],                 // two slots, null is empty: 'wave' | 'shield' | 'lightning' | 'fog' | 'wind' | 'whirl' | 'phantom'
  xp, level, due, up: { twin: 1 }, shards, sunk: { longboat: 3 },   // due: levels whose cards are still to come; up: cards taken
  foes:  [{ id, kind, x, z, h, hp, state, t }],              // also 'galleon', 'ghost', 'rammer', 'pack', 'serpent', 'witch', 'leviathan', 'face'
  shots: [{ x, z, vx, vz, left }], waves: [{ x, z, h, t }], balls: [{ x, z, vx, vz, left, harm, by }],
  loot: [{ id, kind, x, z }], islands: [{ id, kind, stay, done }], visited: [],
  whirls: [{ x, z, t }], phantom: { left, ram, x, z, h, side, cool, guard },
  marks: [{ kind, x, z, h, r, long, half, t, aim, harm, by }], tides: [{ x, z, h, t, half, speed, life, harm, by }], current: { x, z },   // see whole-sea.md
  offer: null,                                               // { kind: 'level' | 'replace' | 'trade' | 'curse', cards: [...] } while choosing
  boss: null,                                                // { kind, t, wall, stage, hp, most, flow, at, ... } in the arena; wall: how far the storm stands from its middle
  events: [],                                                // what happened in this step, for effects: { type, ... }
}
```

- `routeOf(seed, { light, id })` makes the route, `id` one of `ROUTES`, `newRun(seed, route, { limit = 40, craft, planks, bolts, know })` the voyage. `limit` is the most foes alive at once.
- `await host.land.set(landOf(route))` raises the islands, `host.land.follow(z)` keeps their map round the ship each frame, `host.land.free()` gives free sailing its own islands back. The buoy is away meanwhile.
- `runStep(run, input, dt, rnd, route)` moves it on by a fixed 1/60 s and clears `events` first. `rnd` is a seeded function returning 0 to 1; `makeRnd(seed)` is in `run.js`.
- `input = { x, z, h, vx, vz, u, aground, dodge, cast, pick }`. The boat moves in `index.html`; the rules only read where it is. `dodge` is -1, 0 or 1, the side to go to (negative is to port, the boat's left). `cast` is -1 or the slot, 0 or 1. `pick` is null, the number of a card, or `'keep'`.
- Events: `dodge {side}`, `shot`, `hit {id, x, z}`, `sunk {id, kind, x, z}`, `hurt {by, amount}`, `wave`, `shield`, `shieldBroke`, `lightning {points: [[x, z], ...]}`, `shadow {id}`, `rise {id}`, `visit {id}`, `shards {amount}`, `loot {kind, amount, x, z}`, `repair {amount}`, `offer {kind}`, `taken {id}`, `aim {id}`, `broadside {x, z}`, `charge`, `galleon`, `boss`, `stage {stage}`, `blast {r}`, `fog`, `wind`, `whirl`, `geyser`, `phantom`, `phantomShot`, `phantomGone`, `guard`, `ram` (these seven with x, z), `light {amount}`, `won`, `lost {cause}`. Those of the later routes are in [the whole sea](whole-sea.md).

## The end of a voyage

When `phase` becomes `'sunk'` or `'won'` the rules stop, and `game/ending.js` plays what is left to see before the log opens. `voyage.js` hands the screen two functions: `ended()` is true once the page may open, and `hurry()`, for a tap, jumps to the last moment.

- `createEnding(host)` is the clock and the player's boat. `LONG` has the seconds: 4.6 when she sinks, 6.2 after a win, 1.5 for either with less movement, which also keeps the camera still. `step(dt)` moves the time on, `pose()` puts the boat over where the waves have her (`HULL`: how each craft lists, hangs and slides under), `view()` says where the camera looks and how much of the way there it has gone. From a shore she first slides to the nearest deep water.
- After the last moment the scene goes on behind the page: `s` stays at its end and `after` counts on.
- `disperse` clears the sea of blows and lets the other enemies go: one after another under, after a win; away, when the player has sunk.
- `createFinale` holds the fleets that only an ending draws: foam that closes over a ship, the two halves of the ghost ship, those she held. The witch, the leviathan and the face say farewell in `giants.js`.
- After a win the storm draws off (`arena` in `scene.js`) and the weather clears in 20 steps (`clear` in `sky.js`).
- `ending.stop()` in `begin` and `leave` gives the boat back at any moment of it.
- `__qa.ending` is another length in seconds; 0 opens the page at once.
- `tools/shoot.js` makes pictures of any second: `"voyage":"down"` or `"won"` with `"at"`, see the top of that file.

## What `index.html` offers

`host` holds what the game files need and nothing more: three.js (`T`, `tsl`), `scene`, `camera`, the boat `K`, the sea textures and uniforms used by `fleet.js`, `groundAt`, and small functions to change craft, weather, view, quality and frame hook. For the boat in a voyage:

```js
magic = { pace: 0, boost: 1, wind: null, drift: null, idle: false, gust(side), burst(), spin(side) }
```

- `pace`: 0 in free sailing, which leaves every speed exactly as it is. In a voyage it is 4, and the sails are driven so the boat makes 4 m/s through the water straight downwind. The motor ship (craft `cruiser`) needs no wind: her engine gives 4 m/s on every course.
- `boost`: how much faster she moves over the ground than through the water; 1 in free sailing, `Vref / 4` in a voyage. `K.vx`, `K.vz` and `K.u` stay the speed through the water. The rules, the wake, the spray and the sound use them times `boost`. The helm answers faster with it, which keeps her turning circle about 6 m in radius, and the motor ship's about 9 m.
- `wind`: null, or the angle the wind must blow towards. Set to null, the wind goes back to its own ways.
- `gust(side)`: throws the boat sideways once. The recharge is a rule, so it is not checked here. `gust(0)` ends a throw or a burst at once. Only for the sailing boat.
- `burst()`: the motor ship's dodge, only for her: throws her ahead once, where the bow points, 17 m on top of her own way, in 0.35 s. Like `gust` it stops short of land, shoals and the buoy, leaves her speed as it was, and returns false if it could not start.
- `spin(side)`: the galley's dodge, only for her: swings the bow 100 degrees to that side on the spot, and she goes on at full pace along the new course.
- `drift`: null, or `{ x, z }`, the metres a second the water itself carries her over the ground. It stops at land like everything else.
- `idle`: true lets go of the helm, once the voyage has ended. With a `pace`, the power is full unless the helm is pulled well back.

Also on `host`: `borrowView(view, tall, lead)` and `borrowQuality(level)` change the view or graphics for a while and return the function that gives the player's own back; with `lead` the game file places the camera itself, through `aim` and `camera`, and no gesture or key moves it. `still` stops everything but the drawing, `pause()` is the page's own pause, `place()` puts the boat where `K` says. `K.side` is the helm, `K.aground` whether the boat touches the ground.

## Before and after a voyage

`harbour = createHarbour(localStorage)` is made once by the page. `harbour.fleet()` is what `newRun` and `routeOf` start from: `{ craft, planks, bolts, know, light, route }`; a test can put `__qa.fleet` in its place. `harbour.bank(run)` takes a voyage that has ended, once. `harbour.aside({ run, light, K, left })` keeps one that has not; `harbour.kept()` gives it back or null, and `voyage.start(kept)` goes on with it. One kept by an older game is brought up to date by `mend(run)` in `route.js`. `harbour.ways` lists the routes with `open`, `on` and how often each was won; `harbour.pickRoute(id)` chooses.

## Languages

English stands in the code and is the key: `tr('Pause')`. `{0}`, `{1}` are filled in and may move in a translation; `many(n, one, more, ...)` picks the form for a number, which is always `{0}`; `all(table)` turns a whole table of words. A word that English uses twice for two things gets a mark that is never shown: `'Again|card'`. All of it is in `game/tongue.js`, and each other language is one file in `game/lang/`. A missing line shows in English.

The page chooses the language before it loads any other file with words, because their tables are filled as they load. That is why a change on the main menu loads the page again. The order is `?lang=it`, then the choice kept in the browser, then the languages of the device, then English.

Keys go by their place, so on a French keyboard W is printed Z. `cap('W')` gives what is printed, `keyed(text, 'AD')` puts it into a line.

After any change to words run `node tools/tongues.js`: it finds missing and left over lines, marks that do not agree, characters our letters cannot draw, and "I" or "we" in the log. `TONGUE=it` in front of `tools/screen.js`, `tools/port.js` and `tools/menu.js pictures` checks that the words fit, and `node tools/tongues.js pages it` does it for the settings. German and French are the longest.

To add a language: a file in `game/lang/`, its name in `TONGUES` and `LOCALE` in `game/tongue.js`, its path in `sw.js` with a new version there, and its words for "I" in `tools/tongues.js`.

## The screen

`game/screen.js` builds everything the player reads and presses in a voyage. It makes its own elements and styles, taking only the shared pages, plates and coins from `index.html` and the shapes in `game/icons.js`, and it knows nothing about the sea.

```js
screen = createScreen(document.getElementById('ui'), { again(), leave(), pause(), dock(), end(run) })   // the pause menu itself belongs to the page; end gives the harbour's answer: { line, first, total, aim }
screen.show() / screen.hide()                 // hide removes every trace
screen.event(e)                               // short news: shards, repairs, finds
screen.wait(on, text)                         // the curtain while a route rises
screen.input()                                // { dodge: -1|0|1, cast: -1|0|1, pick }, presses since the last call; same object each time
screen.draw(run, dt, points, read)            // each frame; read: { knots, wind, from, turn } for the instruments; points: [{ id, x, y, on, metres }], islands in screen pixels, on = in view
```

`dodge` is 1 or -1 for a press; the side comes from the helm in `voyage.js`, so the screen may always give 1. The choice and end panels open and close from `run.phase`.
