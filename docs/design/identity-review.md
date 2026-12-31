# Identity review

Everything a player sees or reads has to belong to this game. A detail that could sit unchanged in another product, above all in the many products made with AI, is a fault and gets fixed like one. **Agreed.**

This applies to all work, old and new: screens, icons, controls, effects, models, words, the README and the page's own title and description.

## The concept in one breath

**A cursed ship's log, kept in one hand, on a sea that takes ships.** When the game waits you hold a page of it. When you sail you read brass instruments in the dark. Nobody is aboard, and somebody still writes.

Everything visible answers one question: *what is this thing, on this ship?*

## The tests

| Test | Ask | It fails when |
| --- | --- | --- |
| **Swap** | Cover the name. Whose is it? | Another game, app or web page could use it as it is |
| **Thing** | Which object of this world is it? | The answer is "a panel", "a card", "a badge" |
| **Reason** | Why this shape, place, colour, word? | The answer is "it looks good" or "it is usual" |
| **One hand** | Lay it beside three other screens | Another pen, another material, another voice |
| **Loss** | Take it away | Nothing is missed |
| **Voice** | Read the words aloud | It could be an advert, a manual or an assistant |
| **Hundredth time** | Imagine it on the hundredth voyage | It gets in the way, or shows off |

One failed test is enough for a finding. Common behaviour is fine, because thumbs already know it; common *form* is not.

## Known tells

A list to start from, not to stop at. New ones are added when a review finds them.

**Shape:** everything in rounded boxes of equal size; a grid of equal cards with icon, title and one line; a pill for every label; thin outline icons from a set; perfect symmetry with nothing in charge; a border, a shadow and a glow on the same thing.

**Colour and light:** violet to blue gradients; glow as a sign of quality; blurred glass; a dark ground with one neon accent; the same soft shadow under everything.

**Fantasy by numbers:** parchment with no reason to be paper; gold frames on everything; runes that mean nothing; skulls as decoration; a compass rose because it is a sea game.

**Movement:** everything fades in and rises a little; everything pulses; things that grow under the pointer.

**Words:** embark, unleash, awaits, legendary, epic, journey, destiny; "not just X, but Y"; three nouns in a row for rhythm; an exclamation mark for cheer; a subtitle that repeats the title; explaining a joke; praise for pressing a button.

**Structure:** a heading, a line under it and three choices, on every screen; numbers shown because they exist; a settings page that lists everything; empty states with an apology.

## The three gates

| Gate | When | Who | Result |
| --- | --- | --- | --- |
| **1. Concept** | Before a visible ticket becomes `ready` | identity-reviewer reads the **Concept** line | clear, or two other ideas |
| **2. Look** | After it is built, before `testing` | identity-reviewer looks at pictures in every state | ours, or findings |
| **3. Sweep** | At the end of each milestone, and when the user asks | Every line of the register, side by side | findings become tickets |

**The Concept line.** Every ticket that changes what is seen or read has one: *what thing of this world it is, why it can only be here, and what it leaves out.*

> Good: "The harbour is a chart being drawn. What you own is inked in, the rest is a faint sketch, so the shop and the progress screen are the same picture."
>
> Not enough: "A shop in the parchment style with cards for each upgrade."

**The label.** Such a ticket carries `look:due` until gate 2 says **ours**, then `look:passed`. `node tools/tickets.js look NUMBER due|passed` sets it, and `move NUMBER done` refuses a ticket that is still due.

**Findings are fixed, not discussed away.** The builder changes it, or shows that it passes the tests. After two rounds the user decides. A small finding is fixed in the same ticket; one that needs a new idea becomes its own ticket with its own Concept line.

**Kept on purpose** is the only way for a finding to stay, with the reason and who decided.

## What a program can check

`node tools/tells.js` looks for the tells that can be found in the files: stock phrases, emoji, blurred glass, violet gradients, pills, fallback fonts in titles, icons that do not come from our pen. Run it before gate 2. It is a net for slips, not a judge.

## Register

Each thing the player meets, what it is in this world, and its last look review.

| What | The thing it is | Last review | Result |
| --- | --- | --- | --- |
| Main menu | The log lying open over the live sea | - | due |
| Harbour, chart | A chart being drawn | - | due |
| Harbour, pages | Notes pinned to the chart | - | due |
| Level up, trade, curse | Torn pages to pick from | - | due |
| End of a voyage | The last page, wet if the ship sank | - | due |
| Pause | The same page of the log | - | due |
| Settings | A page of the log | - | due |
| Instruments in a voyage | Brass at the helm | - | due |
| Helm, skills, dodge | A ship's wheel and brass buttons | - | due |
| Free sailing | The same brass, and a chart | - | due |
| Curtain while a route rises | - | - | due |
| Icons and letters | One broad pen | - | due |
| Sea, storm, sky | Oil painting, dark | - | due |
| Ships, enemies, islands | - | - | due |
| Skill effects and warnings | Green is ours, red is theirs | - | due |
| Words in the game | - | - | due |
| Log lines | The ship's log | - | due |
| Page title, description, app icon | - | - | due |
| README | - | - | due |

## Kept on purpose

| What | Why | Decided by |
| --- | --- | --- |
| Pause, tick, slider, arrow | Known at a glance; the form is ours | Team |

## History

What each sweep found and what was done about it, newest first.
