# Storm Cruiser

Drive a cabin cruiser, or sail a windsurfer or a sloop, across a real-time 3D ocean, through calm dawns, gales, thunderstorms and a 13 m swell, around islands you can beach on. It runs in the browser with WebGPU and three.js.

**Play: https://ttarner.github.io/storm-cruiser/**

You need a browser with WebGPU: a current version of Chrome, Edge or Safari.

To install it as an app with its own icon, use the install button in the address bar (Chrome, Edge), Share, then Add to Home Screen (iPhone, iPad), or File, then Add to Dock (Safari on a Mac). After the first visit it also opens offline.

## Controls

| Action | Keyboard | Touch or mouse |
| --- | --- | --- |
| Drive and steer | W A S D or arrow keys | Drag the round helm |
| Rotate, tilt | Q E, R F | Drag the view |
| Zoom | + and − | Pinch, scroll or the buttons |
| Next camera | C | Camera buttons, top right |
| Reset the view | X | Frame button, bottom right |
| Switch boat | B | Boat button, or Settings, Boat |
| Trim the sail yourself, on or off | T | Settings, Boat |
| Sound on or off | N | Speaker button, or Settings, Look |
| Switch art style | V | Brush button, or Settings, Look |
| Enlarge the chart | M | Tap the chart |
| Pause | P | Pause button |
| Hide the interface | H | Settings, Look |

## Art styles

Realistic, Ink (bold comic outlines and flat colour) and Painted (a dark fantasy oil painting: blue-black seas, brooding clouds and brush strokes, the one you start in). Switch at any time.

## Sailing

The wind does the work. The arrow on the helm shows where it comes from, and the shaded wedge is where no sail can take you.

- Turn side-on to the wind and hold W (or the helm) up to pull in the sail. The ring fills as it pulls harder.
- A little downwind of side-on is fastest.
- To get upwind, zigzag: sail beside the wedge, then steer through it to the other side.
- Islands block the wind behind them.
- The wind swings slowly around its main direction, which you can set in Settings, Weather. In rough weather squalls come through: the wind drops, then turns sharply and blows harder for half a minute.

With "Trim the sail yourself" on, W pulls the sail in, S lets it out, and it stays where you leave it.

Weather, art style and graphics quality are in the settings panel, top right. If it runs slowly, pick a lower quality under Graphics.

## The voyage

**Start a voyage** is the first playable version of the game. Sail to the goal before the storm behind you catches up. Longboats and tentacles stand in the way, and two islands off the straight line repair your ship or offer a new spell, if you dare to turn aside.

| | Keyboard | Phone |
|---|---|---|
| Steer | A, D or the arrow keys | The helm |
| Slow down | S | Pull the helm well back |
| Spells | J, K | The two round buttons |
| Dodge | Space | The large round button |
| Pause, or leave | P | The pause button |

Your ship's crew fires by itself. Free sailing comes back as you left it.

## Run it locally

The sea, weather and boats are in `index.html`, and new game rules go in ES modules under `game/`; there is nothing to build. Serve the folder and open http://localhost:8000:

```bash
python3 -m http.server
```

three.js and the typeface load from public CDNs, so you need to be online.

## Working on it

The sea, weather and boats are in `index.html`. New game rules go in ES modules under `game/`. There is no build step. `tools/` holds checks that render a scene, sail a boat and test the physics; run `npm ci --prefix tools` first. `.claude/agents/` holds a team of Claude Code agents (planning, design, levels, world, code, interface, testing, review), and `/studio` explains how they work together. Design pages are in `docs/design/`, and work is tracked in GitHub milestones and issues with `node tools/tickets.js`.
