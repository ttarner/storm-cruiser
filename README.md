# Storm Cruiser

A storm follows a ship across a cursed sea, and the ship has nobody aboard. Every island on the way is a bet: turn aside for what it holds and let the storm come nearer, or sail on without it.

**[Play it in the browser](https://ttarner.github.io/storm-cruiser/)**, free, with no account and nothing to install. Or take it [to your phone](#on-a-phone).

![Seen from above, a small sailing boat under fire from two burning galleons, with a pack of longboats ahead, tentacles beside it, an island to starboard and a wall of storm cloud close behind](docs/cover.jpg)

You need a browser with WebGPU, which current versions of Chrome, Edge and Safari have. After the first visit it also opens offline.

## A voyage

Ten to fifteen minutes, if she gets that far. The route is different every time, and something waits at the end of it.

The bolts fire by themselves. You steer, dodge and cast two skills. **Red marks on the water show where a blow will land.** Sinking enemies gives experience, and each level offers three cards to choose from.

| | | |
| :---: | :---: | :---: |
| ![A page of the log offering three cards: St. Elmo's fire, Borrowed wind and New planks](docs/level.jpg) | ![The ship inside the glowing ring of an island covered in violet crystals](docs/island.jpg) | ![The harbour drawn as a sea chart, with ships, skills, islands and refits to buy](docs/harbour.jpg) |
| A level: take one of three | An island: stay two seconds in its ring | The harbour: spend what came home |

**On the way**
- **Shard islands** give shards to carry to the end. **Shipyards** mend the hull, **merchants** trade for shards, and the **cursed island** gives power at a price.
- **Longboats, tentacles and galleons** hunt her. Rammers, packs and sea serpents join them on the later routes, where currents push her sideways.
- **Crates, barrels and charms** float past: a few shards, a little hull, skills ready sooner.

**At the end** waits a ghost ship. Sink it and two more routes open. Win both of those and the last one opens.

![The ghost ship, burning from within behind ribs of bone, fires a row of shots at a small sailing boat](docs/ghost-ship.jpg)

**Shards come home only with a win.** In the harbour they buy a galley, a motor ship, two new skills, a lighthouse and lasting repairs. You can leave a voyage at any time and carry on later on the same device.

### Controls

| | Keyboard | Touch |
| --- | --- | --- |
| Steer | A, D or the arrow keys | The helm |
| Slow down | S | Pull the helm well back |
| Skills | J, K | The two smaller round buttons |
| Dodge | Space | The large round button |
| Pause | P or Esc | The pause button |

## Free sailing

![A sailing boat with a patched sail at sunset, two dark islands on the horizon](docs/free-sailing.jpg)

The same sea without the storm and without enemies: a sailing boat, a windsurfer or a motor cruiser, seven kinds of weather, from a glassy dawn to giant waves, and islands to go round.

The wind does the work. The arrow on the helm shows where it comes from, and the shaded wedge is where no sail can take you.

- Turn side-on to the wind and hold the helm up to pull in the sail. The ring fills as it pulls harder; a little downwind of side-on is fastest.
- To get upwind, zigzag: sail beside the wedge, then steer through it to the other side.
- Islands block the wind behind them. In rough weather squalls come through: the wind drops, then turns sharply and blows harder for half a minute.

<details>
<summary>All controls of free sailing</summary>

| | Keyboard | Touch or mouse |
| --- | --- | --- |
| Sail and steer | W A S D or the arrow keys | Drag the helm |
| Turn and tilt the view | Q E, R F | Drag the view |
| Zoom | + and − | Pinch or scroll |
| Next camera | C | Camera button |
| Reset the view | X | Change camera |
| Next boat | B | Boat button |
| Next weather | G | Weather button |
| Enlarge the chart | M | Tap the chart |
| Trim the sail yourself | T, then W pulls in and S lets out | Settings, Sailing |
| Sound on or off | N | Settings, Sound |
| Hide the interface | H | Pause menu |
| Pause | P or Esc | Pause button |

</details>

## On a phone

**iPhone and iPad** (iOS 26 or later). Either open the page in Safari and choose Share, then Add to Home Screen, or install the app with [AltStore Classic](https://altstore.io) and your own Apple account. In AltStore open Sources, press + and add this address; it also brings the updates:

```
https://github.com/ttarner/storm-cruiser/releases/latest/download/altstore.json
```

**Android** (12 or later). Take the APK from the [newest release](https://github.com/ttarner/storm-cruiser/releases/latest).

Both apps work without a connection. [How they are made and signed](docs/release.md).

## Settings worth knowing

- **Graphics:** if it runs slowly, pick a lower quality. Auto finds one for your device.
- **Comfort:** larger text, the helm on the right, less motion, softer flashes, and the short notes of the first voyage again.
- **Language:** English, German, Spanish, French, Italian and Portuguese. It starts in the language of your device. If a line reads wrong in yours, correct it: each language is one file in [`game/lang/`](game/lang).
- **Sound:** the storm is heard before it is seen. The sea, the ship and the music each have a volume.

## For developers

There is nothing to build. Serve the folder and open http://localhost:8000. three.js comes from a public CDN, so you need to be online.

```bash
python3 -m http.server
```

| Where | What |
| --- | --- |
| `index.html` | The sea, weather, islands, boats and free sailing |
| `game/` | The voyage: rules, enemies, bosses, harbour, screen, sound, languages |
| `tools/` | Checks and pictures of a scene; `npm ci --prefix tools` first |
| `app/` | What turns the page into the phone apps |
| `docs/design/` | Why it is as it is |
| `.claude/agents/` | The team of Claude Code agents that works on it |

Work is tracked in [milestones](https://github.com/ttarner/storm-cruiser/milestones) and [issues](https://github.com/ttarner/storm-cruiser/issues). How to take part: [CONTRIBUTING](CONTRIBUTING.md). What it is made with, and by whom: [CREDITS](CREDITS.md). Licence: [LICENSE](LICENSE).
