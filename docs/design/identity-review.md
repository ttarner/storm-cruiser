# Identity review

Everything a player sees or reads has to belong to this game. A detail that could sit unchanged in another product, above all in the many products made with AI, is a fault and gets fixed like one. **Agreed.**

This applies to all work, old and new: screens, icons, controls, effects, models, words, the README and the page's own title and description.

## The concept in one breath

**A cursed ship's log, kept in one hand, on a sea that takes ships.** When the game waits you hold a page of it. When you sail your hands are on worn timber and rope. Nobody is aboard, and somebody still writes.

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
| **Weight** | Lift it, press it, let go. What does it rest on, and what moved it? | It hangs over nothing, the light disagrees, it moves with no cause, or it looks pressable and is not |
| **Hundredth time** | Imagine it on the hundredth voyage | It gets in the way, or shows off |

One failed test is enough for a finding. Common behaviour is fine, because thumbs already know it; common *form* is not.

## Known tells

A list to start from, not to stop at. New ones are added when a review finds them.

**Shape:** everything in rounded boxes of equal size; a grid of equal cards with icon, title and one line; a pill for every label; thin outline icons from a set; perfect symmetry with nothing in charge; a border, a shadow and a glow on the same thing.

**Type:** a stock sans from a font service; many sizes a pixel or two apart; small capitals with wide spaces above a title; everything centred; a pale caption under every title; bold words scattered in sentences.

**Colour and light:** violet to blue gradients; glow as a sign of quality; blurred glass; a dark ground with one neon accent; the same soft shadow under everything.

**Fantasy by numbers:** parchment with no reason to be paper; gold frames on everything; runes that mean nothing; skulls as decoration; a compass rose because it is a sea game.

**Movement:** everything fades in and rises a little; everything pulses; things that grow under the pointer.

**Flatness and false depth:** one flat dark shape as every main button; depth made only by a soft shadow; bevels lit from different sides; a dashed outline for an empty slot; raised things that cannot be pressed; a wooden sign with a nail in each corner; a column of wooden buttons; every line of a list on its own floating slip; wood grain stretched to fit.

**Movement without a cause:** a page that floats on a sine wave; tilt that follows the pointer; a light sweeping over a button; digits that roll like a counter; a title written anew at every visit; a bounce at the end of a press; the same turn for a small answer and a great loss.

**Words:** embark, unleash, awaits, legendary, epic, journey, destiny; "not just X, but Y"; three nouns in a row for rhythm; an exclamation mark for cheer; a subtitle that repeats the title; explaining a joke; praise for pressing a button; a plain statement followed by a short twist; "as if it knew"; loading texts about the engine.
- **Sound:** a rising chime for every reward; a deep brass blast for every danger; the same whoosh under every movement; drums that are only loud; a loop heard turning round.

**Magic:** an evenly spaced spiral as a spell; an upright glowing ring for "something good happened"; a ghost as one flat tint of see-through mint; speed lines; a straight wall of light as a finish.

**Structure:** a round health ring with a level badge on its corner; a dashed line to an X; the same stain at the same place on every sheet; a heading, a line under it and three choices, on every screen; numbers shown because they exist; a settings page that lists everything; a tab called General; empty states with an apology.

## Type and its place

Text is most of what a player looks at, so it is reviewed as closely as any picture.

| Look at | Ours | A finding when |
| --- | --- | --- |
| **Face** | Storm Log for names and numbers that count, Alegreya Sans for sentences: both follow a broad pen. Both live inside the page | A third face, a system or stock face, Storm Log used for a sentence, a face that needs the network |
| **Size** | Two sizes for sentences (16, 18), five for Storm Log (22, 26, 30, 34, 44), and the name of the game. Only through `--t-note` to `--t-xxl` | A size of its own, sizes one step apart side by side, text shrunk to fit instead of cut |
| **Weight** | Regular, and bold for what is read in a glance at sea | Bold for emphasis inside a sentence, three weights on a screen |
| **Order** | One thing is read first on every screen, then the choices, then the rest | Two titles, everything the same size, a caption louder than what it explains |
| **Place** | On a page all text starts at the margin line, like handwriting in a log. Names stand under their drawing on a chart. Prices at the right edge, under each other | Centred text on a page, two left edges, text that floats between two things and belongs to neither |
| **Space** | Text sits close to what it belongs to, and further from the next thing | Equal gaps everywhere, text touching a rim or lying on a line |
| **Lines** | Sentences 25 to 60 letters wide. A number stays with its unit | One word alone on the last line, a title broken badly, more than three lines to one choice |
| **Contrast** | At least 4.5 to 1 for sentences, 3 to 1 for Storm Log from 26 up, over black sea and over foam | Faint text that has to be read |
| **Figures** | All of one height; the same width where they change | Figures that jump while they count |
| **Punctuation** | Sentences end with a stop, names and labels do not. No capitals for emphasis | Capitals with wide spaces, long dashes, mixed endings in one list |

Check with the real letters loaded, at 320, 390, 844 and 1280 wide, with the longest text and the largest number a place can get.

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

`node tools/tells.js` looks for the tells that can be found in the files: stock phrases, emoji, blurred glass, violet gradients, pills, sizes outside the scale, faces that are not ours, icons that do not come from our pen. Run it before gate 2. It is a net for slips, not a judge.

## Register

Each thing the player meets, what it is in this world, and its last look review.

| What | The thing it is | Last review | Result |
| --- | --- | --- | --- |
| Main menu | The log lying open over the live sea | Sweep 2 | ours |
| Harbour, chart | A chart being drawn: one coast, inked where something is yours | Sweep 2 | ours |
| Harbour, pages | A bill from the harbour | Sweep 2 | ours |
| Level up, trade, curse | Today's entry, not yet decided | Sweep 2 | ours |
| End of a voyage | The last page, with her real track, wet if the ship sank | Sweep 2 | ours |
| Pause | The same page of the log | Sweep 2 | ours |
| Way out | The fork drawn on the chart, seen close: one inked line down from the quay to each route, crosses where ships were lost | Milestone 5 | ours |
| Last page that opens routes | Her real track, and two faint lines running on from the flag | Milestone 5 | ours |
| Settings | A page of the log | Sweep 2 | ours |
| Instruments in a voyage | Tarred boards in split timber; the hull in section takes in water | The user, after playing: too shiny, apart from the game | six findings, all changed; the owner looks last |
| Helm, skills, dodge | A mended wooden wheel with a bound king spoke and a monkey's fist under the thumb; rope round whatever can be pressed, a bare hole where a skill is missing | the same | six findings, all changed; the owner looks last |
| Free sailing | The same timber and rope, and a chart lashed to its board | the same | six findings, all changed; the owner looks last |
| Curtain while a route rises | The log turned to a new page, one stroke for each voyage | Sweep 1 | ours |
| Icons and letters | One broad pen | Sweep 2 | ours |
| Type | Storm Log for names, Alegreya Sans for sentences, seven sizes | Sweep 1 | ours |
| Sea, storm, sky | Oil painting, dark; the storm's front is weather with embers under it | Sweep 2 | ours |
| Ships, enemies, islands | Ships the storm has taken, and one it has not; each sail carries its own count | Sweep 2 | ours |
| Later enemies and bosses | Ships and beasts grown together with what the sea took: a bell for a head, masts for teeth, wrecks on a back | Milestone 5 | ours |
| Skill effects and warnings | Green and round is ours, red and pointed is theirs; the whirlpool opens on ships already lost | Sweep 2 | ours |
| Words in the game | The log's plain hand | Sweep 1 | ours |
| Log lines | The ship's log: it records, and one fact is wrong | Sweep 1 | ours |
| Page title, description, app icon | The sail with the count, going into the storm | Sweep 2, icon not looked at again | ours |
| End of the route | A chain of mooring buoys: four lanterns burning, the fifth dark | Sweep 2 | ours |
| Everything heard | Wood, iron and breath are theirs, glass and water ours, paper and pen the log's; four strokes and a fifth | #64 | made to this; to be judged by ear |
| Boards and tallies | Name boards of lost ships holding the leaf down; prices on tally sticks, one notch for every five shards | Milestone 6 | ours |
| Movement | The sea leans the page, the lamp swings, a hand writes and turns; after a sinking one stroke more is cut into the wet board | Milestone 6 | ours, the live lamp and lean not seen by the reviewer |
| Notes in the wood | Words scratched beside the thing they concern | Milestone 6 | ours |
| Settings, what can be set | Tongues cut from the leaf, pegs in holes, lifted ends of the leaf | Milestone 6 | ours |
| Credits | The muster roll at the back of the log | Milestone 6 | ours |
| Store page | The notice of a missing ship | Milestone 6 | ours, pictures still to be taken |
| Languages | The code of the language in our letters, in the frame of a button; accents drawn with the same pen | Languages | ours |
| README | What the game is, before how it is made | Sweep 1 | ours |

## Kept on purpose

| What | Why | Decided by |
| --- | --- | --- |
| Pause, tick, slider, arrow | Known at a glance; the form is ours | Team |
| Strokes counted in fives | The game's motif: somebody is counting | User |
| Speed and wind in a voyage | Asked for; the sailing is real | User |

## History

What each sweep found and what was done about it, newest first.

**All open tickets gone through.** Seen in Safari's engine for the first time: no stray lines. Changed: the water line on the board after a sinking stood 15 px above the one on its page; island arrows lay on the storm's flag and on notes on a tablet; prices on the chart stood in the shadow of their strip; key names were wrong on a French keyboard; about thirty lines in five languages.

**Milestone 6, weight and movement.** The user found the interface flat and without a soul. The first plan, a wooden sign with nails, was turned down as the board of every fantasy tavern; the name boards of lost ships came out of that. Then two rounds on what was built. Changed before going live: a scrap of an old letter that read as a 1, a cut nobody noticed because three other things moved at once, a waterline that leaned with the page, black tabs, broken ends on every small board, a wall of planks in the settings, notes that pointed at the wrong button and looked like planks themselves, notches that counted nothing.

**Milestone 5, what is drawn.** The tide witch, the leviathan, the serpent, the galley and the currents passed at once. Changed before going live: a wall of water that read as lava, the storm's ring ending in a clean edge with calm sea behind it, a leviathan's tail lying apart from its animal, the storm's face lit up like a carved pumpkin when it strikes, and a galley's icon that was a bird. New tells: ember where nothing burns; any curl at one end of a small icon makes it an animal.

**Milestone 5, pages and words.** The three new story pages were one page written three times, about twenty of the new log lines ended on the same small twist, and one free berth turned up five times. All were rewritten; the storm is now made of counted ships. The rams were named after their beaks in four languages, and the Portuguese was half European: put right. Three icons were changed: a skull for the storm became a cloud with eyes and rain, an occult sign for the witch became her tower with its bell, and a galley like a scorpion got a deck and five oars. The page of the routes was the shop's list and is now the drawn fork. New tells: a past, a "Now", and a last sentence that leaves something open; one more place left free.

**Sweep 2, end of Milestone 4.** Two rounds on the skill effects and the storm's front. Round 1 found five: a whirlpool like a galaxy symbol, a geyser's ring cut off, a glowing hoop round the lighthouse, a phantom ship like frosted glass, a count on the sails that read as letters. All were remade. The sweep then found four small ones: a settings tab called General that held only sound, a tornado as the whirlpool's icon, a count of seven that ran together on wide screens, edge markers lying over ships. All changed. New tells: an evenly spaced spiral as a spell, an upright glowing ring for "something good happened", a ghost as one flat tint of see-through mint, speed lines, a tab called General.

**Sweep 1, before Milestone 3 went live.** 18 findings in everything built so far. The heaviest: a clean white motor yacht behind the menu, level up as three cards, parchment without a reason, log lines as wit. All changed, except the edge of the storm's front, which has its own ticket. A second look found seven more, five of them in the type: figures of uneven height, prices too faint to read, text squeezed into a narrow column. New tells: the same stain at the same place on every sheet, paper torn on all four sides, a round health ring with a level badge on its corner, a dashed line to an X, a plain statement followed by a short twist, loading texts about the engine.
