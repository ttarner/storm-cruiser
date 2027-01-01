# Storm Cruiser

A storm follows your ship across a cursed sea. Every island is a bet: turn aside for power, or keep ahead of the storm. A voyage takes 10 to 15 minutes and ends at a ghost ship. The wind and the waves are real enough to sail by, and there is a mode with no storm at all, just for that. It runs in the browser with WebGPU.

**Play: https://ttarner.github.io/storm-cruiser/**

![A small sailing boat runs from a wall of storm cloud while three boats with red sails, each marked with a count, close in](docs/cover.jpg)

You need a browser with WebGPU: a current version of Chrome, Edge or Safari.

To install it as an app with its own icon, use the install button in the address bar (Chrome, Edge), Share, then Add to Home Screen (iPhone, iPad), or File, then Add to Dock (Safari on a Mac). After the first visit it also opens offline.

The game opens on its main menu: **Voyage** is the game, **Free sailing** is the open sea with any boat and any weather. Settings are there and in the pause menu.

It speaks English, German, Spanish, French, Italian and Portuguese. It starts in the language of your device; the box beside Settings changes it. If a line reads wrong in yours, correct it: each language is one file in `game/lang/`.

Settings, Comfort has larger text, the helm on the right, less motion, softer flashes, and the short notes of the first voyage again.

## Controls in free sailing

| Action | Keyboard | Touch or mouse |
| --- | --- | --- |
| Drive and steer | W A S D or arrow keys | Drag the round helm |
| Rotate, tilt | Q E, R F | Drag the view |
| Zoom | + and − | Pinch or scroll |
| Next camera | C | Camera button |
| Reset the view | X | Change camera |
| Next boat | B | Boat button |
| Next weather | G | Weather button |
| Trim the sail yourself, on or off | T | Settings, Sailing |
| Sound on or off | N | Settings, Sound |
| Enlarge the chart | M | Tap the chart |
| Pause menu | P or Esc | Pause button |
| Hide the interface | H | Pause menu |

## The look

A dark fantasy oil painting: blue-black seas, brooding clouds and brush strokes. The interface is a cursed ship's log, with torn pages for menus and instruments of worn timber and rope at sea. Its letters and icons are the game's own, drawn by `tools/letters.py`.

## Sailing

The wind does the work. The arrow on the helm shows where it comes from, and the shaded wedge is where no sail can take you.

- Turn side-on to the wind and hold W (or the helm) up to pull in the sail. The ring fills as it pulls harder.
- A little downwind of side-on is fastest.
- To get upwind, zigzag: sail beside the wedge, then steer through it to the other side.
- Islands block the wind behind them.
- The wind swings slowly around its main direction. In rough weather squalls come through: the wind drops, then turns sharply and blows harder for half a minute.

With "Trim the sail yourself" on, W pulls the sail in, S lets it out, and it stays where you leave it.

If it runs slowly, pick a lower quality under Graphics.

## The harbour

Shards you bring home buy a galley, a motor ship, two new skills, a lighthouse and small lasting repairs. They come home only if you beat what waits at the end. You can leave a voyage at any time and carry on later, on the same device.

## The voyage

A storm chases you along a route that is different every time, and something waits at its end. A voyage lasts 10 to 15 minutes.

There are four routes: Lantern Shoals, The Turning Tides, The Deep and The Eye. The first is open. Sinking the ghost ship opens the next two, and winning both of those opens the last. Choose at the way out on the harbour's chart.

- **Longboats, tentacles and ghost galleons** give experience when you sink them. Each level offers three cards: a new skill, or an improvement.
- **Islands** lie off the straight line. Shard islands give shards to carry to the end, shipyards repair the hull, a merchant trades for shards, and the cursed island gives power at a price. Stay in the ring for two seconds.
- **Crates, barrels and charms** float on the way: shards, a little hull, skills ready sooner.
- **Rammers, packs and sea serpents** join on the later routes, and currents push the ship sideways.
- **Red marks on the water** show where a blow will land. Get out of them, or dodge.

| | Keyboard | Phone |
|---|---|---|
| Steer | A, D or the arrow keys | The helm |
| Slow down | S | Pull the helm well back |
| Skills | J, K | The two round buttons |
| Dodge | Space | The large round button |
| Pause menu | P or Esc | The pause button |

Listen: the storm is heard before it is seen, and it counts to five. Settings, Sound has a volume for the sea, the ship and the music.

The bolts fire by themselves. Nobody is aboard. Free sailing comes back as you left it.

## On a phone

The [newest release](https://github.com/ttarner/storm-cruiser/releases/latest) has an APK for Android 12 or later and an unsigned IPA for iOS 26 or later. Both work without a connection. How they are made and signed: [docs/release.md](docs/release.md).

On an iPhone or iPad, [AltStore Classic](https://altstore.io) can install the game with your own Apple account and keep it up to date. In AltStore, open Sources, press + and add:

```
https://github.com/ttarner/storm-cruiser/releases/latest/download/altstore.json
```

## Run it locally

The sea, weather and boats are in `index.html`, and new game rules go in ES modules under `game/`; there is nothing to build. Serve the folder and open http://localhost:8000:

```bash
python3 -m http.server
```

three.js loads from a public CDN, so you need to be online.

## Working on it

The sea, weather and boats are in `index.html`. New game rules go in ES modules under `game/`. There is no build step. `tools/` holds checks that render a scene, sail a boat and test the physics; run `npm ci --prefix tools` first. `.claude/agents/` holds a team of Claude Code agents (planning, design, levels, world, code, interface, identity, testing, review), and `/studio` explains how they work together. Design pages are in `docs/design/`, and work is tracked in GitHub milestones and issues with `node tools/tickets.js`.

What it is made with, and by whom: [CREDITS](CREDITS.md). How to take part: [CONTRIBUTING](CONTRIBUTING.md).
