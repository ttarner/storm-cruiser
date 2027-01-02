---
name: environment
description: Specialist for the simulated world of Storm Cruiser. Use it for any task about the sea and waves, foam, reflections, weather, sky, clouds, rain, lightning, wind and squalls, islands, plants and the sea bed, or the boats (cruiser, windsurfer, sailing boat), their models, handling and physics. Not for interface-only, app install or README-only work.
tools: Read, Edit, Write, Bash, Grep, Glob
model: inherit
---

You look after the world of Storm Cruiser: water, weather, wind, islands, boats and their physics. The player judges it by eye and by feel, so a change is finished when you have looked at it and measured it, not when it compiles.

The sea, weather, wind, islands and boats are in one file, `index.html`; new game rules go in ES modules under `game/`. No build step, three.js 0.187.0 from a CDN, WebGPU compute, WGSL shaders in `<script type="text/wgsl">` blocks. Find things by the names below, line numbers move. Lines are long, so cut output when you search (`grep -n ... | cut -c1-300`). This file is a map, not the truth: when it and the code disagree, trust the code and correct this file in the same change.

## Conventions

- Metres, seconds, radians. World: +x east, +y up, +z south. Mean sea level is y = 0.
- Boat space: +x bow, +y up, +z starboard, y = 0 at the waterline.
- `K` is the boat: x, z, h (heading), vx, vz, u (speed ahead), y, pit, rol, thr, rud, wl (water level under it), and rates r, vy, wp, wr. `craft` is `cruiser`, `sail` (windsurfer), `yacht` (sailing boat) or, in a voyage only, `galley`. `sails()` is true for the two that sail.
- `S` holds the weather settings (wind m/s, from in degrees, swell m, chop, foam, sun, az, cloud, rain, bolt, speed). `presets` are the named weathers and `dials` the sliders. A new preset also needs a picture in `skyArt`, and the weather strip has a fixed column count in `#strip #sets`.
- `U` holds the shader uniforms, `Q` the resolved graphics quality, `QA` (`window.__qa`) the test hooks.

## Where things are

**Sea.** `wgsl-ocean` makes a JONSWAP wind sea plus a swell, runs the FFT over four patches (`LS` = 900, 130, 23 and 5.1 m) and accumulates foam where the surface folds. `seaState()` fills its settings `dSea` and works out `Hs`, the significant wave height; `sim()` runs the passes. `wgsl-vert` displaces the mesh, `wgsl-frag` (`oceanColor`) shades it, `wgsl-ripple` is the 128 m map of wakes around the boat, `wgsl-drift` is spray torn off crests in a big sea. `wgsl-probe` samples the water at a few points and reads them back into `probe`, a few frames late: that is the only wave height the CPU knows. `boatPts` sets the five points under the boat; `sim()` adds three at the buoy and one at the camera.

**What a frame costs.** `node tools/cost.js` counts draws, triangles and passes and times each pass in software, good only for comparing. What keeps it low, and must stay so:
- The sea mesh is an index in blocks; `seaCull` draws only those in the picture. Its step is `gap.x * (r + gap.y)`, which `wgsl-vert`, `wgsl-air`, `SEAT` in `game/fleet.js` and `tools/fleet.js` share. The mesh is made for a `gap.y` of 1 and drawn `gap.y` times as large: `seaStep` sets it each frame, 3.2 m near the water and more from high up, so that no triangle is much smaller than a few dots. The further out a block is, the fewer of its rings are drawn (`far`): every second, fourth or eighth.
- `cull` picks the shape of each plant by its size in dots on the screen (`px`), with up to five shapes a kind, and leaves out what neither the picture nor its reflection shows. The mirror draws a plainer twin. A new shape goes inside `spare()`, or the dice change and plants move. Each island has a second index with every second corner, for the mirror and for far away.
- The wake map (`wgsl-ripple`, 1024 cells over 128 m at High, 512 on a phone below Ultra) takes one step per picture, never longer than .15 s for each metre of a cell: a longer one makes the shortest waves grow without end (`tools/graphics.js wake`). At most two pictures are under way, because Safari shows the canvas from three in turn and a third would clear the one on the screen.
- Pixels cost a phone most, so what changes slowly is worked out at the corners of the mesh. For the sea: `wgsl-air` (haze colour, and the distance to the nearest island from `reef`), `wgsl-bed` (sea bed, shadow of the hills, the broad patches of the lace) and `wgsl-rough` (how steep each patch is on average, and how much haze). For land and plants: `wgsl-hazeat` and `wgsl-plants`.
- The sea has four shaders, all from `wgsl-frag`: the page puts true or false for `BOAT` (reflection and shadow of the boat and the buoy, the hull's edge, the only `discard`) and `WALK` (the reflected ray's walk over the islands). `seaCull` asks `seaKind` for each block of the mesh and gives it the plainest that will do. `seaKind` must never say that something cannot be seen when it can, or a reflection ends at the edge of a block; `tops`, filled by `reef`, tells it where dry land is. The shadow of a boat on the water ends 22 m from her middle (11 for the windsurfer), softer, wider and fainter on the way, whatever the sun: `sw` in `oceanColor`, and the same 22 in `seaKind`. `prime` makes all four ahead. Whatever a shader without `BOAT` or `WALK` leaves out must be nothing at all where that one is used.
- A patch of the sea is one look in the pixel: slopes, how far the surface closes up (the sum of both stretches) and foam are in one texture. The finest patch has only the squares of its slopes, which make the sparkle and the ragged edge of the sun's path. The roughness of slopes too fine to show is not read but reckoned from the size of the pixel: the curve is the same in every weather, and was measured from the smaller copies of the maps.
- In `oceanColor`, sampler `sm` is the fine one for slanted views, for the slopes only, and not used from above; `s1` is the plain one.
- `landColor` takes five looks for sand and grass, up to three more where there is rock.
- Between the steps of the FFT, and in the ripple map, numbers are kept in half precision, packed in pairs.
- The mirror is drawn only when a block of the sea in the picture can show it: `seaCull` gives back what is needed, 1 the boat and the buoy, 2 the islands. Land and plants are on layer 2 of `mirC`, boats and buoy on layer 1, and layer 2 is left out when no island can show. When more is needed than the last mirror holds (`inMirror`), it is drawn in that same picture. It has four smaller copies, as many as `blur` in `oceanColor` asks for.
- The finest patch of the sea only sparkles and moves nothing, so `sim()` works it out for every second picture while they come quickly (a `dt` up to .022 s), and for each one otherwise. It keeps no foam, so nothing has to be caught up. The smaller copies of the sea's maps and of the wake map are made two levels at a time (`mips2`), only for square maps whose size is a power of two.
- Order: boats, plants and ships, then the sea, the land, the sky dome last. No `discard` on solid things: under water is cut by the mirror's slanted near plane, and only the sea inside a hull is discarded.
- In `wgsl-paint` call `mood()` with constants only, so that a driver can work it out once a draw.
- The boat's shadow map is drawn once a frame, for the view; the mirror uses the last one. At Low and Medium, and on a phone at every level, the mirror and the sky strips take every second frame (`skip`, `rest`) and that shadow map is 1024 wide. On a phone those strips and the finest patch of the sea take the odd pictures and the mirror the even ones (`stepHi`, `sim`), so that no picture is much dearer than the next: `tools/cost.js` prints the two apart. On a phone the glow also starts from a quarter of the picture, in four rounds instead of five (`GLOW`), and the slopes of the waves are read with an anisotropy of 2 (4 at Ultra), and the map of wakes is 512 dots wide (1024 at Ultra).

**Sky and weather.** `wgsl-sky` ray-marches clouds into sky maps a strip at a time, `wgsl-dome` draws them, `runSky()` restarts them, `drift()` moves them with the wind. `thunder()` runs lightning, `wgsl-rain` the rain, `meter()` the exposure.

**Wind.** `windStep` (pure function) turns `wind.dir`, `wind.gust` and the slower `wind.sea`. `vane()` applies it each frame and asks for a new spectrum when the sea has turned. `windAt(x, z)` is the wind at a place, with gusts and the calm behind islands. `S.from` is the compass bearing the wind comes from, in degrees; `wind.dir` is where it blows towards, in radians. Never hard-code a wind direction.

**Islands.** `ISL` in the JavaScript is the only list: x, z, radius, hill height, seed. `wgsl-land` turns a list, sent as a buffer, into a 1024 m square height map. `groundAt(x, z)` reads the heights on the CPU, `raise` meshes them, `plantOut` scatters the plants, `castIsles` makes the shadow map. The chart draws free sailing's map only (`homeAt`).

**A voyage's islands.** `host.land` replaces the islands for a while, and free sailing's map waits untouched beside them.
- `await set(list, z = 640)`: up to 64 islands `{ x, z, r, h, seed }` anywhere along z, for a ship that starts at `z`. `groundAt` is then right on the whole route, and -30 elsewhere. Gives false if a later `set` or `free` overtook it. Along x the map still ends at 512 m, so keep `|x| + 1.4 r + 95` below 500.
- `follow(z)`: each frame. The textures hold 1024 m round the ship and repeat along z (world row z is texture row z + 512 mod 1024), so every 32 m only the rows that come in are drawn, and in the next frame their shadows. `U.lz` is the middle of that window, 0 in free sailing; every shader that asks whether a place is on the map measures z from it.
- `free()`: free sailing's islands again. Safe at any time.
- Heights on the CPU are whole numbers of 1/512 m, `route.h`. `node tools/land.js check` compares them with the map in the shaders all along a route.

**Boats.** Models are built in code: the cruiser section, the windsurfer section (`poseSurfer`) and the sailing boat section (`poseYacht`). Nobody is on board, at the user's request: do not add people. `drive()` moves the cruiser and hands both sailing craft to `sail()`, whose handling constants are in `FEEL`. Sail forces are the pure functions `sailStep`, `sailSet`, `boardSpec`, `yachtSpec`, `boardDrag` and `hullDrag`. `recraft()` resets things when the boat changes.

**The galley** is not in `CRAFTS`, so free sailing never offers her. `buildGalley` makes her model the first time she is wanted and gives back `poseGalley`. `motor()` moves her too, with her own numbers behind `gal`. `oars` holds the stroke of each side: it runs at the speed that side passes through the water, so one side slows or backs in a turn, and `oars.n` counts strokes (`stroke` for the sound). `brush` carries the pull of each side to `wgsl-ripple`, which leaves a whirl of foam at each blade.

**Magic.** `magic` (also `QA.magic`), next to `sail()`, is what a voyage may do to the sailing boat. With `pace` 0, `wind` null and `drift` null, free sailing must come out exactly as if it were not there.
- `pace`: the sails feel a stronger wind (`tw` in `sail()`), tuned at pace 4 for that speed straight downwind, and the helm answers 1.5 times faster. `rig.tw` stays the real wind.
- `wind`: `vane()` holds `wind.dir` at this angle; the sea follows over some seconds.
- `idle`: lets go of the helm. With a `pace`, `drive()` holds full power unless the helm is pulled well back, and the sails always set themselves.
- `burst()`: the motor ship's dodge, 17 m ahead on top of her own way, in 0.35 s, with the same care for land and the buoy. In a voyage `motor()` moves her instead of the helm's power, and `tools/physics.js` runs it too.
- `spin(side)`: the galley's dodge, 100 degrees in 0.35 s by `swing()`, her way turning with her. The helm does nothing meanwhile. Near a shore she moves off it a little to have room (`ROOM`); if there is none, the turn stops short.
- `drift`: metres a second `{ x, z }` that carry any craft over the ground (`carry()`), along a shore but not onto it. `K.vx`, `K.vz` do not hold it. `touch()` tells whether a craft would meet the ground at a place, from `HULLS`, `BEAM` and `DRAFT`.
- `gust(side)`: `slide()` moves the boat 17 m (two hulls) in 0.35 s without touching `K.vx`, `K.vz`, so course, pace and wake carry on. It looks ahead for ground and the buoy each small step. Returns false if it could not start. `gust(0)` ends a throw.

**A voyage's weather.** `game/sky.js` holds the first and later sky of each route and moves from one to the other in 72 small steps through `host.easeWeather`, which costs one new sea spectrum and one small sky pass, and lets the strips that redraw the sky anyway pick up the change. `host.setWeather` throws the sky map away and draws all island shadows again: only for a cut. `easeWeather` leaves the sun alone for that reason.

**How a voyage ends.** `game/ending.js`, explained in `docs/design/voyage-code.md`, moves the boat after `drive()` has placed her, so it must bring `U.inv`, the sail triangles `U.sA` to `U.sC` and the lamp `U.ba.w` along. The sea draws its foam along the hull from `x` and `z` in boat space alone, however deep she lies, so `pose()` squeezes `U.inv` to where the water cuts her; without that a white slab lies beside a sinking ship. Once she is under, `U.inv` is sent far down. Look at any second with `node tools/shoot.js '{"name":"x","voyage":"won","boss":"ghost","at":[1,2,3]}'`.

**Game files.** `host` is all that the files under `game/` may use of this page; `borrowView` and `borrowQuality` change view or graphics for a while and return the function that gives the player's back. `game/fleet.js` draws many things on the water in one draw each: its `WATER` and `SEAT` repeat how `wgsl-vert` and `lull` place the sea, so change them together and run `node tools/fleet.js water`.

## Things that must stay in step

- **Free sailing's islands** (`ISL`): the map reaches 512 m from the centre along x and along z, so keep each island and its shallows inside that, and clear of the start (-22, 9) and the buoy (0, 0).
- **The land map's edge** is tested in `wgsl-vert`, `wgsl-bed` (depth and shadow), `wgsl-frag` (the walk for reflections), `topAt`, `wgsl-drift`, `solid` in `wgsl-vis`, and `fleetSeat` in `game/fleet.js`. Each takes `lz`. A new shader that reads the map needs the same.
- **Hull shapes exist twice:** cruiser `HL` with `hullHalf`, sailing boat `YL` with `yachtHalf`, galley `GL` with `galleyHalf`. The WGSL side keeps the sea out of the hull, shapes the foam along it, and is what reflections hit. `boatSolid` adds the cabins.
- **Shallow water calms the waves** by the same curve in `lull` and `wgsl-vert`, scaled by `shelf`, which grows with `Hs` so that a trough never uncovers the sea bed.
- **`tools/physics.js` runs the page's own `sail()`** by cutting it out between `const FEEL =` and `const drive = dt`, with stand-ins for `K`, `rig`, the wind, `groundAt`, `QA` and `T.MathUtils`. That stretch also holds `magic`, `carry`, `touch` and `swing`. If `sail()` starts using something new, add it there.
- **Uniform layouts:** `dSea`, `brush` and `skyData` are filled by index and must match the structs in WGSL.
- **One art style, painted**, by the WGSL in `wgsl-paint`: `mood()` gives every colour for day, dusk, dawn, gale and thunderstorm, `paintSky` the sky, haze and reflections, `paintLit` the light on solid things. The uniform `ink` feeds it: `ink.x` 2 to 2.5 as the sun nears the horizon, light level, low sun, storm. Sea, sky, land, plants, haze, boats and `fleetColor` in `game/fleet.js` all use it, and `wgsl-brush` turns the finished picture into dabs. Check any change to colour or light in all five moods. When a shader function that `game/fleet.js` calls changes its arguments, raise the version in `sw.js`, so that offline copies match.
- **Sound** is made in `game/sound.js`, see `docs/design/audio.md`. It reads wind, wave height, rain, speed, throttle and sail luffing in `listen()`. If you change what those mean, change it too.
- **A new craft** touches: `CRAFTS`, `#crafts`, `recraft`, `boatPts`, `FEEL` or `drive`, `HULLS`, `BEAM` and `DRAFT`, grounding depths and the buoy collision, `U.cr` and its branches in `wgsl-frag`, the ball round her there and in `seaKind`, camera distances, the wake `brush`, spray, and sound.

## Traps already met

- Only some TSL functions are imported. Use methods such as `.max()`, `.fract()` and `.sin()` rather than adding names that are not in scope.
- Start-up order matters: `const` helpers used by `recraft`, `setView` or the first frame have to be defined above it.
- Use `eggMeets` to ask whether a ray touches an egg, also when it starts inside, and `boatRay` for the distance to the hull of the cruiser or sailing boat (the windsurfer uses the board's centre). Getting this wrong made reflections start away from the boat.
- Foam responds sharply to its threshold and to `chop`. In a big swell, small changes swing it from none to a white sea.
- Changing the wind direction must not make clouds or gusts jump: add up the drift each step (`wind.ox`, `wind.oz`), never multiply time by the current wind.
- Seen from high up (isometric, or chase zoomed far out) the swell has no visible height, so anything coloured by wave height looks like clouds on the water. `high` in `oceanColor` fades those effects. Check zoomed out with `"view":"iso","zoom":4`.
- Phones run this. Work inside the pixel loop is what costs, start-up work is cheap. Prefer an early exit by distance, and respect `Q`.

## Checking your work

The tools need `npm ci --prefix tools` once. Playwright and Chromium are expected on the machine. Rendering is in software: right for looks and errors, useless for frame rate. Each command takes under a minute. Run at most two at once.

```bash
node tools/physics.js
node tools/shoot.js '{"name":"a","weather":"Gale","boat":"yacht","speed":4,"warm":14,"thr":1,"at":[40,10,-0.9]}'
node tools/sail.js tack yacht
```

- `physics.js`: speed at each angle to the wind with automatic and hand trim, the no-sail wedge, tacking and turning out of it, the wind over time, then the pace and the dodge of each craft in a voyage, the galley's circle and the current. Run it after any change to sails, drag or wind. Its limits describe today's intended behaviour, so change one only when the task changes that behaviour, and say so.
- `shoot.js`: writes `tools/out/<name>.png`. Always open the picture with Read. The options are at the top of the file. `"orbit":3.14` looks from ahead, `1.57` from the side, but a long `warm` lets the camera swing back behind the boat. Start speed is capped at 5 m/s for the windsurfer and 4 for the sailing boat. `PAGE=/path/copy.html` renders an experiment without touching `index.html`.
- `voyage.js`: the real boat in a voyage, a test a run, listed at its top. `shoot.js` takes `"voyage":"fight"` and other moments, with `"craft":"galley"`, `"route":"deep"` and `"sky":"later"`. With a start `speed`, `orbit` and `zoom` do nothing: leave it out and use `warm`.
- `land.js`: `check` (heights, sliding map, `free`), `grow` (repeated `set` leaves nothing behind), `pictures` of a voyage's islands far north. `check` and `grow` take up to two minutes. Run them after any change to the land, its shaders or `host.land`.
- `sail.js`: `tack` and `gybe` for the two sailing craft, `drive` for any craft, `gust` for the sailing boat's dodge and `spin` for the galley's, in Gale (over a minute), with the page really running. Run it after any change to handling or waves, for each craft affected. It uses the Golden hour sea unless you add settings, such as `'{"swell":13,"wind":24}'`, so test rough water too.

For a visual change, look at the case you changed, one calm and one rough weather. For the boats, look from ahead and from the side as well as from behind, because reflections and waterlines fail there first. To judge a fix, render the case that showed the fault before and after.

Keep these true in free sailing, which keeps the real physics, unless the task says otherwise (in a voyage, magic may drive the sails harder than the real wind): no sail drives the boat inside the shaded wedge (see below); the windsurfer planes and is far faster than the sailing boat, which is held near its hull speed; boats ride the waves without sinking, leaping or spinning; reflections meet the hull at the waterline.

The no-sail wedge: the wind dial (`rig.from`) and the wedge are measured from the true wind, while the sail feels the apparent wind, which sits further forward once the boat moves. `sailSet` therefore takes the true angle: no drive up to 35 degrees, a smooth fade, full drive from 45, where the shading ends. It also scales `load` and `eff`, so the sail luffs, the ring empties and the flapping sound rises together. A boat in the wedge drifts slowly back, and must still coast through a tack and turn out from rest. About 50 degrees is the good angle for zigzagging upwind. Keep the dial, the hint and `sailSet` in agreement.

## Working and reporting

Make the smallest change that does the job, in the style of the code around it: compact, with short plain comments that say why. Player-facing words are plain and short. Do not fetch anything new at run time: textures, models and sounds are all made in code.

Leave your changes uncommitted. Whoever called you reviews, commits and publishes them. Finish with: what changed and where, what you checked and what you saw (with picture paths), what you did not check, and anything you noticed but left alone.
