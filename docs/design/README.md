# Game design

What the game is, what has been decided, and what is still open. One page per system sits beside this file. Read this first, then only the pages your task needs.

## The game today

An open sea you can sail freely, in a browser or installed as an app. Three boats (cabin cruiser, windsurfer, sailing boat) with their own handling, wind that shifts and gusts, seven kinds of weather up to a 13 m swell, twelve islands, one painted style, sound. Beside it the voyage: a storm behind, four routes, six kinds of enemies, four bosses, three ships, a harbour that keeps what you bring home, in six languages.

## What it becomes

A roguelite of ships and magic. You cross a cursed sea with a storm at your back, and every island is a bet between power and time.

## How to read these pages

- **Agreed:** decided by the user. Build on it.
- **Proposed:** a suggestion. Fine for a prototype; ask before treating it as final.
- **Open:** ask the user first.
- Numbers are starting values to tune by playing, unless a page says they were measured.

## Pages

| Page | Read it for |
| --- | --- |
| [concept](concept.md) | The game in one page, and the pillars |
| [game-design](game-design.md) | Rules and numbers: storm, dodge, spells, enemies, bosses, progress |
| [level-design](level-design.md) | Routes, islands, rhythm, generation |
| [technical-design](technical-design.md) | What exists, what must change, performance |
| [art-and-ui](art-and-ui.md) | Style, colour, screens, controls |
| [identity-review](identity-review.md) | How everything seen or read is kept ours: tests, gates, register |
| [whole-sea](whole-sea.md) | The four routes, the later enemies and bosses, the galley: what rules, drawing and sound share |
| [voyage-code](voyage-code.md) | How the voyage's files fit together |
| [world-and-story](world-and-story.md) | Premise, places, tone, the log |
| [weight-and-movement](weight-and-movement.md) | What gives the interface depth, and the three things that may move it |
| [audio](audio.md) | Storm, warnings, spells, music |
| [production-plan](production-plan.md) | Milestones and first tickets |
| [playtest](playtest.md) | How to run a play test, read the logs of players and decide what changes |
| [name-check](../store/name-check.md), [store-page](../store/store-page.md) | What is known about the name; texts and pictures for a store |

How to take part, and the licence, are in [CONTRIBUTING](../../CONTRIBUTING.md).

## Decided

- The boats sail by the real wind: no drive within about 35 degrees of it, full drive from 45.
- Nobody is shown on board.
- It has to work well on a phone.
- It is a roguelite with magic, on phone and desktop. The name is Storm Cruiser.
- Isometric view, moving up the screen. The player decides when to advance.
- A storm chases from behind instead of a countdown.
- Basic attacks are automatic; two or three strong spells are cast by hand (to confirm by playing). No mana, only recharge times.
- Health is the ship's hull, repaired at islands. Each ship has its own dodge.
- Levels improve what you have; new skills come from levels too, and replace one when the slots are full. Islands give shards.
- A voyage lasts 10 to 15 minutes, boss included.
- Six enemies in two families, four bosses, ending with the storm itself.
- Sinking loses skills, levels and the shards on board. Shards brought home mostly unlock things; permanent power stays small.
- Dark fantasy with soft, rich shapes. The interface is a cursed ship's log.
- Special islands are shown by icons at the screen edge, with a small chart. No compass strip.
- Free, open source, no ads, no purchases.
- In a voyage the camera is fixed: one thumb steers, the other uses spells and dodge. Free sailing keeps the view under the second thumb.
- In a voyage, magic may drive the sails harder than the real wind. Free sailing keeps the real physics.
- New game rules live in ES modules under `game/`, with no build step. The sea, weather and boats stay in `index.html`.
- The code is under the MIT licence.
- Work is planned as milestones, then tasks, then tickets.
- Nothing seen or read may look like the many products made with AI. Each visible change passes the [identity review](identity-review.md); what fails is changed.

## Open

Ordered by what blocks work first. None of these blocks milestone M1.

1. **Free sailing:** how much it should share with the voyage. It stays a mode of its own, with the sailing boat as the first boat (Agreed).
2. **Windsurfer:** playable, a secret unlock, or only in free sailing?
3. **Who the player is:** the ship itself, an unseen captain, or a spirit?
