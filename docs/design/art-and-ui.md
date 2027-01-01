# Art and interface

## Direction (Agreed)

Soft, rounded shapes and rich colour in the spirit of Sea of Thieves, turned towards dark fantasy: long shadows, something rotten underneath. Original designs only.

The interface is a **cursed ship's log**: worn parchment, tarnished brass, magic that glows a ghostly green. The harbour is a hand-drawn sea chart with routes in ink.

## One style (Agreed)

The game has one style, Painted, turned to dark fantasy: blue-black seas, brooding clouds and brush strokes, in both modes. There is no way to change it. Realistic and Ink are gone.

## Colour (Proposed)

| Role | Colour | Use |
| --- | --- | --- |
| Paper | `#DFCDA4` | Menu and panel backgrounds |
| Ink | `#2A1E17` | Text and drawings |
| Tarnished brass | `#9A7B3F` | Small fittings and marks, never a shine |
| Deep sea | `#0F2A33` | Behind panels |
| Ghost green | `#5CF2A5` | **Only** the player's magic, and spells that are ready |
| Ember red | `#FF5A36` | **Only** enemy shots and danger |

- Green and red are never decoration. In the chaos, colour must say whose shot it is.
- Many people cannot tell green from red. Player shots are also **round**, enemy shots **pointed**.
- Brass is for frames, not small text: it is too faint on parchment.
- Shards and experience are violet: `#BBA2FF` on dark, `#5B3494` on parchment.
- All of these are variables or plain values at the top of the stylesheet in `index.html`, and in `game/screen.js`.

## One hand draws everything (built)

A broad pen, cut straight at both ends as if with a knife. The letters, the icons and the edges of the frames all come from it, which is what makes a screen of this game known at a glance.

- **Storm Log** is our own typeface, 4 KB inside the page. For titles, menu entries, buttons and large numbers, never for a sentence.
- **Text:** Alegreya Sans, a plain and very readable face that follows a broad pen too, also inside the page. No handwriting in descriptions. Sizes, places and spacing: [identity review](identity-review.md).
- **Icons** are filled shapes on a grid of 24, never thin outlines.
- `tools/letters.py` draws all of it from the lines in that file and in `tools/icons.json`, and writes the results into `index.html`, `game/icons.js` and `icons/icon.svg`. Change the lines, never the results. `python3 tools/letters.py sheet` shows everything on one page; `node tools/icon.js` makes the app's icons.

## Two materials (built)

| Material | Where | Made of |
| --- | --- | --- |
| **Pages** (`.page`) | When the game waits: menus, settings, choices, the end of a voyage | A leaf of a bound log: torn on the left with its stitch holes, cut straight on the other sides, a margin line, ink. The main choice is the name board of a lost ship, lying on the leaf; see [weight-and-movement](weight-and-movement.md) |
| **Instruments** (`.plate`, `.coin`) | At sea, in both modes | Pieces of the ship, painted like the sea: split timber round a tarred board for readings, a turned wooden rim for round ones. What the hand takes hold of is bound with rope |

The helm is a wooden ship's wheel that turns with the thumb: a rim of eight pieces, lashed where it once split, and a king spoke bound so that a hand finds it in the dark. The thumb drags a monkey's fist, the knot sailors tie round a weight. `node tools/hud.js` paints all of it into `game/hud/` with the same brush that goes over the sea. Nothing at sea shines: no gradients, no highlights, no glow. A page never covers a fight, and an instrument never appears on a page.

One motif runs through everything: **somebody is counting** (Agreed). Who counts, and what for, is Open. Strokes in fives stand on the damned sails, in the rings round the islands, on the page while a route rises and on the app's icon.

## Shapes

- **Ships:** real vessels of different ages, exaggerated: heavier bows, taller masts, fewer and larger parts. Each must be known by its outline alone at 40 pixels.
- **Damned ships:** broken outlines, torn sails, pale light inside the hull.
- **Monsters:** one clear shape each. The shadow under the water already tells you which one is coming.
- **Islands:** one landmark per kind, taller than everything round it.
- **The storm:** a wall of cloud across the bottom of the screen, lit from within. It shows more of a face from route to route, until the last boss.
- **No people on board (Agreed).** Ships are steered by nobody. The [story](world-and-story.md) uses this.

## Screens (Proposed looks)

| Screen | Look |
| --- | --- |
| Main menu (built) | The name over the live sea, one page of the log below it: Voyage (or Carry on and New voyage), Harbour, Free sailing, Settings |
| Harbour (built) | A sea chart; each of five drawn places on one coast opens a page. The shore is inked firmly where something is yours, and beside it the way out has a cross for every ship lost. Bought: full ink. Not yet: a faint sketch. The drawings are in `tools/chart.json` |
| Choose a ship | A page with a sketch of the ship and its notes |
| Level up, trade, curse (built) | One page of the log with the next entry not yet decided: ruled lines in faint ink. The one chosen dries to full ink, the others are struck out. A bill at the market, with prices on the right |
| Pause (built) | The same page in both modes: Continue, Settings, Main menu |
| Shipwreck (built) | How she was lost as the title, one entry, her real track on a strip of chart, the shards struck out. The page stood in water |

Plain words, one short sentence per choice. Say what changes: "The wave leaves calm water behind it."

## During a voyage

Parchment stays out of the fight. Small icons on dark wood, nothing else. The sea belongs to the player.

| Place | Element |
| --- | --- |
| Top | Progress bar: ship, goal and the storm on the same line |
| Top left | The hull in section, with the water that has come in, and the number. The rim round it fills towards the next level |
| Top right | Pause |
| Under the bar | Speed, wind and shards |
| Bottom left | Helm |
| Bottom right | Two spells and the dodge, each filling as it recharges |
| Screen edge | Icon and arrow for special islands out of view, with distance |

The progress bar, chart and edge icons are Agreed. Positions are Proposed.

## Touch

- **Agreed:** in a voyage the camera is fixed; one thumb is on the helm, the other on spells and dodge. Free sailing keeps today's controls, with the second thumb on the view.
- The rest is Proposed. Phone upright, helm on the left.
- Targets at least 44 px, spells 64 px, at least 12 px apart. Two fingers always work at once.
- Spells aim by themselves at the best target ahead. No aiming on a phone in the first version.
- A short buzz when a spell is ready, where the device allows it, and a setting to turn it off.

## Keyboard and controller (Proposed)

| Action | Keyboard | Controller |
| --- | --- | --- |
| Steer | W A S D or arrows | Left stick |
| Spell 1, spell 2 | J, K | X, Y |
| Dodge | Space | A |
| Pause | P | Start |

J, K and Space are free today. The game already uses B, C, E, F, H, M, N, P, Q, R, T, V and X.

## Accessibility

Shape as well as colour for every signal. Settings for screen shake, flashes and text size. Lightning never flashes more than three times a second. Honour reduced motion. Labels for screen readers on every icon.
