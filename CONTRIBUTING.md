# Contributing to Storm Cruiser

Storm Cruiser is a free game. Bug reports, ideas, tests on odd phones and code are all welcome.

## Before you start

- Play it: https://ttarner.github.io/storm-cruiser/
- Read [the concept](docs/design/concept.md), then the page for the part you care about in [docs/design](docs/design/README.md).
- For anything bigger than a small fix, open an issue first, so nobody builds something that does not fit.

## Reporting a bug

Say what happened, what you expected, the steps, and how often. Add the device, browser, art style, graphics quality and boat. A picture helps. Issues are public, so leave out private details.

## Running it

There is nothing to build:

```bash
python3 -m http.server
```

Open http://localhost:8000 in a browser with WebGPU.

## Checks

```bash
npm ci --prefix tools
node tools/physics.js
node tools/sail.js drive cruiser
node tools/shoot.js '{"name":"gale","weather":"Gale","boat":"yacht"}'
```

Run `physics.js` after any change to sails, drag or wind. Look at the pictures `shoot.js` makes. It draws in software, so test speed on a real phone.

## What a good change looks like

- One thing at a time, the smallest change that does the job.
- Works on a phone, with touch and keyboard, with all boats.
- Models, textures and sounds are made in code. Nothing new is downloaded while playing.
- Player-facing words are plain and short.
- No other game's names, characters or art.

If you used an AI tool, say so, and check its work as if it were your own.

## Licence

The code is under the [MIT licence](LICENSE), and so are the models, textures and sounds, because they are made in code. Drawings, writing or music added later as separate files may get their own licence; ask first.

By contributing you agree that your work is published under the project's licence, and you confirm that you have the right to give it. Anything made by someone else is listed in `CREDITS.md` with its author, source and licence, in the same change that adds it.
