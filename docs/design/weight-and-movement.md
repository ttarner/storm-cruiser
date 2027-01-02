# Weight and movement

The interface used to be flat ink that appeared and vanished. A log on a ship's table is a heavy thing in a moving room. This page says what gives it weight and what moves it, so that every screen does it the same way.

## Weight

| Thing | What it is | How it is built |
| --- | --- | --- |
| **Main button** | The name board of a ship the storm has taken. It lies on the leaf and holds it down: tarred, snapped along the grain on the right, one rusted nail stub, one empty hole, the tail of a letter nobody can read any more. The word is cut into it | `.main`, one to a screen. A face, a wall under it 6 px thick, a shadow on the page. Never stretched: the ends stay as they are |
| **Its strokes** | One for every ship lost, cut at the snapped end. The last unfinished five is shown | `cut()` in `game/table.js` |
| **Other buttons that act** | Bare timber without tar | `.board`, 4 px thick, at most one or two to a screen |
| **Prices** | A tally stick with one notch for every five shards, split when it is paid: one half falls, the other stays with the harbour. Too dear is only drawn, not lying there | `.tally` |
| **Entries of a list, a choice from a list** | One leaf, cut between the lines and still held at the binding, so the free right corner lifts | `.strip`, `.pull`. Not separate slips |
| **The list behind such a choice** | The leaf unfolds from under the strip, cut between its lines, the one that holds underlined in ink as on the tongues of the settings | `#leaf`, laid by `leafs()` over every `select`. Never the device's own list: it belongs to another world |
| **Switches and steps** | Holes bored in the page's board with a treenail in one of them, as on a traverse board | Dark hole with a rim, pale peg, and the word On or Off beside a switch. Drawn next to the box of the browser, never on it: iOS 26 leaves that blank |
| **Work that takes a moment** | The sea is painted again | At the foot of the page a wet stroke of ink grows with the work |
| **Sliders** | A brass knob in a groove | |
| **Pages of the settings** | Tongues cut from the top of the leaf. The open one lies flat, the others stand up a little | `#tabs` |
| **Pages** | The top leaf of a bound stack | Leaves showing below and at the right edge, a shadow in the gutter |
| **Buttons at sea** | A wooden block with a rope strop round it | Rope means: a hand goes here. A skill that is not ready stays down in its rim |
| **Plates and arrows at sea** | A reading on a tarred board, or in a bare wooden rim | No rope. Sunk, never raised: they cannot be pressed |

**One rule for the thumb:** what stands up can be pressed, what lies flat or is sunk cannot. A pressed thing goes down by its own thickness and loses its shadow. It never grows, glows or changes colour instead.

**One light.** The lamp hangs above, a little to the left. Upper edges are lit, lower edges dark, everywhere.

## Movement

Only three things may move something. If none of them did it, it stays still.

| Mover | What it moves | Where |
| --- | --- | --- |
| **The sea** | The page leans with the real roll of the boat behind it, at most one degree, and lies still while a finger is on it. The water in the hull stays level and slops when the ship is struck. In the harbour the water is still, so those pages do not lean | Menus and pages; the hull |
| **The lamp** | Its pool of light crosses the page as the ship leans, the other way | Menus and pages |
| **A hand** | Turns a page on its binding, writes a title, draws the track, strikes something out, presses a board. It writes only what is new: today's title, the track, a purchase. An old sum is struck out and the new one stands beside it; no digit rolls | Wherever something is opened, chosen or changed |

**The one moment to remember.** After a sinking the board that says "Again" lies there wet, and one more stroke is cut into it, with a single knock. It comes last and alone: first the track, then the cross, then the shards struck out. A win cuts nothing.

At sea an instrument moves **only because something happened**: struck, repaired, a level, a skill that is ready again. Nothing there moves by itself, because the eye takes every movement for danger.

## Notes in the wood

What the first voyage teaches is scratched into the wood beside the thing it is about: a few words, by nobody named, when the moment comes. The strip bears the sign of its thing and is tucked under it, or keeps clear of anything else. Once it is done the scratch is worn smooth. All of them can be read again on the last leaf of the log. `game/notes.js` knows when, `game/words.js` what.

## Limits

- A page can be used while it is still turning. Nothing waits for a movement except the short pause that already keeps a stray thumb from choosing.
- Turning 260 ms, turning away 180, writing 420, pressing 70 down and 160 back.
- While the sea is drawn only `transform` and `opacity` run, on few layers. Nothing is blurred on the move.
- Less motion, set in the game or by the device: the page is simply there, the lamp hangs still. Pressing still goes down, because that is an answer and not a show.

## What it must not become

Shine that runs over a button, breathing buttons, things that grow under the pointer, everything fading in and rising, parts that arrive one after another, sparks, a wooden sign from a fantasy tavern with ropes and rivets all round.
