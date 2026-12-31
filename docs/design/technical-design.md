# Technical design

What exists, what the roguelite needs, and where it will hurt. Read from the code at commit `9e83f5a`. For a map of the code see `.claude/agents/environment.md`; when a page and the code disagree, trust the code.

## What exists

- One file, `index.html` (about 270 KB), no build step. three.js 0.187.0 from a CDN, WebGPU, WGSL compute shaders.
- An FFT ocean, wakes, foam, ray-marched clouds, rain, lightning, wind with squalls, seven weather presets.
- Three craft: `cruiser`, `sail` (windsurfer), `yacht` (sailing boat).
- Twelve islands on a fixed 1024 m map, with grounding, plants and shadows.
- Three cameras, with a **true isometric one already built** (35.26° above the horizon).
- One painted style, sound made in code, a chart, touch and keyboard controls, install and offline use.
- Quality levels from low to ultra that step down by themselves. Phones start on low.
- Tools: `physics.js`, `shoot.js`, `sail.js`, `tickets.js`.

The voyage is described in [voyage code](voyage-code.md), saved progress below.

## Rules that stay

- Runs on a phone and in a desktop browser with WebGPU.
- Models, textures and sounds are made in code. Nothing new is fetched at run time.
- Rules live in small pure functions with no drawing in them, as `sailStep` and `windStep` do, so they can be tested without a browser.
- Chance comes from a seeded source passed in as an argument.
- Nothing new is allocated per frame.

## What the design asks for

### 1. A world longer than the map

The height map is 1024 m square and is built once at start. Islands are listed twice, in the shader and in JavaScript, with the count written into the shader. A route needs 2 to 5 km.

| Option | For | Against |
| --- | --- | --- |
| A. Moving window: rebuild the height map ahead as the ship advances | True continuous route | The rebuild also touches meshes, plants, shadows and the chart, and must not stutter |
| B. A chain of 1024 m charts with a short passage between them | Uses today's code almost as it is | Breaks the chase unless the passage is hidden in fog |
| C. One larger map at coarser detail | Simple | More memory, blurrier shores |

**Proposed: A,** after a measured trial on a real phone. B is the fallback. Either way, first move the islands into **one list** sent to the shader as a buffer, so that they can change between voyages.

### 2. Many ships on moving water

The CPU only knows the wave height at nine probe points, all used by the buoy, the camera and the player's boat, and a few frames late.

**Proposed:** fight in two dimensions. Position, hits and ranges use x and z only. Enemies and shots are drawn as instanced meshes whose height and tilt come from the wave textures **in the vertex shader**, as the sea mesh does. The CPU then never needs their height. Do not add a probe per enemy.

### 3. Run state

One plain object holds the whole voyage, separate from `K` (the boat) and `S` (the weather). In short (the full shape is in [voyage-code.md](voyage-code.md)):

```js
run = { v: 2, seed, ship, t, along, storm, hull, xp, level, spells: [], up: {}, shards, boss, phase }
```

`phase` is one of `sailing`, `choosing`, `sunk`, `won`. A pure `runStep(run, input, dt, rnd, route)` advances it. It must survive a pause, a hidden tab and a change of quality. Fixed steps of 1/60 s keep fights the same at any frame rate.

### 4. Saving

`localStorage`, key `storm-cruiser-save`, inside `try`, with a version number: shards, what was bought, the ship chosen, results and the last 200 lines of the log. Missing, old or damaged data gives a fresh start, never an error. The settings keys in use today begin with `open-ocean-`; leave them alone. A voyage in progress has its own key, `storm-cruiser-voyage`: written after each choice, when the page is hidden and when the player leaves, and taken away when the voyage ends. It holds the voyage object and the boat; the route comes back from its seed. A voyage whose `v` is not today's is dropped, so raise `v` in `game/run.js` when the object changes shape or the same seed would give another route. The rules are in `game/harbour.js`, tested by `tools/harbour.js`.

### 5. Code layout

Only one ticket at a time can change `index.html`. The roguelite will add a lot of code.

**Agreed:** new game rules go in plain ES modules under `game/` (`run.js`, `storm.js`, `enemies.js`, `spells.js`, `route.js`, `harbour.js`), loaded without a build step, and leave the sea and ships where they are. This lets rules be tested in Node directly and several agents work side by side. File names are Proposed. `sw.js` must also save these files for offline play.

## Performance targets (Proposed)

| | Phone, low quality | Desktop, high quality |
| --- | --- | --- |
| Frame rate | 30 at least, 60 preferred | 60 |
| Active enemies | 40 | 80 |
| Shots in flight | 100 | 250 |
| Game rules per frame | under 2 ms | under 2 ms |
| Extra draw calls for a fight | under 20 | under 40 |

The tools render in software and say nothing about frame rate. These numbers can only be checked on real devices; write down the device with each result.

## Isometric view in a voyage

- Follows the ship, with the route pointing up the screen and the ship at about one third from the bottom, so there is more to see ahead.
- The player does not rotate it. Free sailing keeps today's camera controls.
- Today it shows about 40 m of height in landscape and 64 m upright, and it can zoom to 170 m. Fights need roughly 90 to 110 m. Check that ships still read at that distance on a phone.
- From high up, effects coloured by wave height look like clouds on the water. `high` in `oceanColor` already fades them.

## New tests

- `tools/run.js`: plays thousands of voyages in Node with simple players (straight ahead, every island, waits for experience) and reports length, islands visited, level reached and cause of loss.
- `tools/route.js`: builds 1,000 seeds and counts rejected routes.
- `tools/shoot.js`: gains a scene with enemies, shots and the storm, so readability can be checked.

## Risks, worst first

1. Phone performance with the sea, 40 enemies and effects together.
2. The moving height map causing a stutter.
3. Realistic boat handling feeling slow in a fight.
4. Two agents changing `index.html` at once.
