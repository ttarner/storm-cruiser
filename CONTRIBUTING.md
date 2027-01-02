# Contributing to Storm Cruiser

Storm Cruiser is a free game. Bug reports, play tests, translations, ideas and code are all welcome.

- Play it: https://ttarner.github.io/storm-cruiser/
- Read [the concept](docs/design/concept.md), then the page for the part you care about in [docs/design](docs/design/README.md).
- For anything bigger than a small fix, open an issue first, so nobody builds something that does not fit.

Issues are public: leave out names, addresses and anything private. There are forms for a bug, an idea, a play test and a translation.

## First tasks

- **Play three voyages and tell what happened.** The play test form asks the right questions, see [playtest](docs/design/playtest.md).
- **Read the game in your language** and correct what sounds wrong.
- **Try it on an odd phone** and report the device, the browser and whether it ran smoothly.
- **Pick an issue** marked [good first issue](https://github.com/ttarner/storm-cruiser/labels/good%20first%20issue), if there is one. Say there that you are on it.

## Running it

There is nothing to build:

```bash
python3 -m http.server
```

Open http://localhost:8000 in a browser with WebGPU. You need to be online: three.js comes from a CDN.

## Where things are

The sea, the weather, the boats, free sailing, the menu and the settings are in `index.html`. The voyage is in `game/`:

| Files | What they hold |
| --- | --- |
| `route.js`, `run.js`, `storm.js`, `enemies.js`, `hunters.js`, `boss.js`, `bosses.js`, `sea.js`, `spells.js`, `growth.js` | The rules. They run without a browser |
| `harbour.js`, `words.js`, `notes.js` | What stays between voyages, the texts, the notes that teach the first voyage |
| `tongue.js`, `lang/` | The languages |
| `scene.js`, `fleet.js`, `sky.js`, `shapes.js`, `models.js`, `beasts.js`, `giants.js`, `giant-shapes.js`, `ending.js` | Drawing |
| `screen.js`, `port.js`, `chart.js`, `icons.js`, `table.js`, `fit.js` | What the player reads, presses and sets |
| `sound.js`, `synth.js`, `music.js` | Everything heard |
| `voyage.js` | Joins rules, drawing, screen and boat |
| `trial.js` | A test of how many ships a device can draw |

`app/` and `.github/workflows/release.yml` turn the game into apps and releases: [release](docs/release.md).

Rules know nothing about drawing. How it all fits together: [voyage-code](docs/design/voyage-code.md).

## Checks

These need only Node:

| After a change to | Run | Takes about |
| --- | --- | --- |
| Rules, skills, enemies, islands | `node tools/run.js rules` | half a minute |
| Balance | `node tools/run.js 40` | 2 minutes |
| Later routes and bosses | `node tools/whole.js`, `node tools/whole.js tides 40` | 10 seconds, half a minute |
| Routes | `node tools/route.js` | a second |
| Harbour, saving | `node tools/harbour.js` | a second |
| Notes of the first voyage | `node tools/notes.js` | some seconds |
| Words | `node tools/tongues.js` | a second |
| Anything seen or read | `node tools/tells.js` | a second |
| Sails, drag, wind | `node tools/physics.js` | a minute |
| Models | `node tools/models.js check`, `node tools/giants.js check` | a second |

These open the page and need `npm ci --prefix tools` and Playwright with Chromium. Each run takes up to a minute or two:

| After a change to | Run |
| --- | --- |
| Boats | `node tools/sail.js drive yacht` |
| The voyage on the real sea | `node tools/voyage.js start` |
| Screens | `node tools/screen.js`, `node tools/port.js`, `node tools/menu.js flow` |
| The pages in Safari's engine, on Linux | `node tools/safari.js` |
| Sound | `node tools/sound.js`, `node tools/hear.js free after dead`, `node tools/hear.js held switch` |
| The helm, rims and boards at sea | `node tools/hud.js sheet` paints them again, look at `tools/out/hud-sheet.png` |
| The canvas while the resolution changes | `node tools/grain.js` |
| What a picture costs | `node tools/cost.js`: only before against after counts, and never as a frame rate |
| Graphics settings, or what Auto chooses | `node tools/graphics.js change`, `auto`, `limit`, `rest`, `heat` and `parts` |
| The look | `node tools/shoot.js '{"name":"gale","weather":"Gale","boat":"yacht"}'`, then look at `tools/out/gale.png` |

They draw in software, so test speed on a real phone. The first lines of each tool say what else it can do.

## Translating

Each language is one file in `game/lang/`: the English line on the left, yours on the right. To correct a line, change the right side. Then:

```bash
node tools/tongues.js            # nothing missing, nothing our letters cannot draw
node tools/tongues.js todo it    # what Italian still lacks
```

- `{0}` stands for a number or a name and may move. What follows a bar, as in `Again|card`, is never shown.
- Keep it short. German and French are the longest already.
- The log has no "I" and no "we", and one fact in each entry is wrong on purpose. Keep the wrong fact.

A new language takes a few more steps: see *Languages* in [voyage-code](docs/design/voyage-code.md). No code? Use the translation form.

## What a good change looks like

- One thing at a time, the smallest change that does the job.
- Works on a phone, with touch and keyboard, with all ships.
- Models, textures and sounds are made in code. Nothing new is downloaded while playing.
- Player-facing words are plain and short, and go through `tr()`.
- No other game's names, characters or art.

If the change can be seen or read, write a **Concept** line in the issue: what thing of this ship and this sea it is, why it can only be here, and what it leaves out. The [identity review](docs/design/identity-review.md) looks at it before and after it is built. "A nicer panel" is not a concept.

If you used an AI tool, say so, and check its work as if it were your own.

## Licence

The code is under the [MIT licence](LICENSE), and so are the models, textures and sounds, because they are made in code. Drawings, writing or music added later as separate files may get their own licence; ask first.

By contributing you agree that your work is published under the project's licence, and you confirm that you have the right to give it. Anything made by someone else is listed in [CREDITS.md](CREDITS.md) with its author, source and licence, and its licence text goes into `licences/`, in the same change that adds it. That goes for a few copied lines too.
