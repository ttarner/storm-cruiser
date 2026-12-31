# Art and interface

## Direction (Agreed)

Soft, rounded shapes and rich colour in the spirit of Sea of Thieves, turned towards dark fantasy: long shadows, something rotten underneath. Original designs only.

The interface is a **cursed ship's log**: worn parchment, tarnished brass, magic that glows a ghostly green. The harbour is a hand-drawn sea chart with routes in ink.

## The three styles that exist

The game has Realistic, Ink and Painted. **Agreed:** Painted, turned to dark fantasy, is the main style, because its blue-black seas, brooding clouds and brush strokes are closest to the direction. It is what a new player starts in, in both modes. The other two stay as options.

**Open:** whether all three must be supported in fights. Each one adds checking to every effect. Recommended: design for Painted, and only require the other two to be readable.

## Colour (Proposed)

| Role | Colour | Use |
| --- | --- | --- |
| Parchment | `#E8D9B5` | Menu and panel backgrounds |
| Ink | `#2A1E17` | Text and drawings |
| Tarnished brass | `#9A7B3F` | Frames, buttons, edges |
| Deep sea | `#0F2A33` | Behind panels |
| Ghost green | `#5CF2A5` | **Only** the player's magic, and spells that are ready |
| Ember red | `#FF5A36` | **Only** enemy shots and danger |

- Green and red are never decoration. In the chaos, colour must say whose shot it is.
- Many people cannot tell green from red. Player shots are also **round**, enemy shots **pointed**.
- Brass is for frames, not small text: it is too faint on parchment.
- The painted style already uses `--paper:#cdb98f` and `--ink:#1d130c`, and at night `#1d1a1c` and `#e6d7b3`. Build on those variables instead of adding a second set.

## Type (Proposed)

- **Titles:** a face with the feel of old print.
- **Text and numbers:** plain and very readable. Today's Sofia Sans Semi Condensed can stay. No handwriting in spell descriptions.

A title face would be one more file to load, which the rules avoid. Draw the few titles as shapes, or ask first.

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
| Main menu (built) | The name over the live sea, one page of the log below it: Voyage, Free sailing, Settings |
| Harbour | A sea chart; each drawn place is a menu entry |
| Choose a ship | A page with a sketch of the ship and its notes |
| Level up | Three torn pages to choose from |
| New spell | A page with a rune, beside the spells you hold |
| Pause (built) | The same page in both modes: Continue, Settings, Main menu |
| Shipwreck | A wet page with the voyage's story and the shards recovered |

Plain words, one short sentence per choice. Say what changes: "The wave leaves calm water behind it."

## During a voyage

Parchment stays out of the fight. Small icons with brass rims on a dark ground, nothing else. The sea belongs to the player.

| Place | Element |
| --- | --- |
| Top | Progress bar: ship, goal and the storm on the same line |
| Top left | Hull |
| Top right | Small chart, pause |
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
