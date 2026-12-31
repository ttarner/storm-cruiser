# Play tests

How to find out whether the game works for people who did not make it. **Proposed.** No player's name, voice or face is kept, and the game sends nothing by itself.

## Five people

Five who have never played it, on their own devices. At least three on a phone, and at least two who seldom play games. One at a time, 30 minutes.

1. Say only: "This is a game about a ship. Play as you like and think aloud. I cannot help, and you cannot do anything wrong."
2. Hand over the link. Do not explain, point or answer "What does this do?" Ask back: "What would you expect?"
3. Let them play three voyages, or stop when they want to.
4. Ask the questions below.
5. Let them open Harbour, Log, and press **Copy my log**. Keep the lines in one file for all five, without names.

## Watch for

Write down what they do, with the minute. What they do counts more than what they say.

| Moment | Good | Look closer when |
| --- | --- | --- |
| First minute | Steers without a word from you | They look for a button, or drag the view |
| First wind and sail | Notices that direction matters | They stand still and do not know why |
| First red mark | Turns away or dodges | Hit three times by the same thing |
| First cards | Reads and chooses | Presses the first to be rid of them |
| First island | Decides to go or not | Never notices that it is a choice |
| The storm | Looks back, hurries | Dies in it and asks what that was |
| After sinking | Presses for the next voyage | Closes the page, or asks whether that was all |

## Ask

1. What was that about? Tell it as if to a friend.
2. What sank you the last time? What would you do differently?
3. When was it dull? When was it too much at once?
4. What did you want to do and could not?
5. Would you play again tomorrow? What for?

Do not ask "Did you like it?" People are kind.

## Read the lines

```bash
node tools/logs.js lines.txt          # against the simulated players, about half a minute for each route
node tools/logs.js lines.txt sim=0    # without them, at once
node tools/logs.js check              # its own test
```

One voyage is one line:

```
SC1 n=12 route=shoals ship=yacht how=longboats at=2140 t=388 level=6 sunk=35 isles=2 shards=0 skills=wave+shield dev=touch
```

| Field | Holds |
| --- | --- |
| `n` | Which voyage of that log it was |
| `route`, `ship` | As in `game/route.js` and `game/harbour.js` |
| `how` | `won`, or the cause of loss, as in `CAUSE` in `game/screen.js` |
| `at`, `t` | Metres along the route, 3780 to the boss; seconds |
| `level`, `sunk`, `isles`, `shards` | Reached, sunk, visited, brought home |
| `skills`, `dev` | Skills held at the end; `touch` or `keys` |

Lines may be pasted with text round them. The tool drops copies and what cannot have happened, and takes only known words and numbers. People can still write lines by hand, so an odd result is looked at, not believed.

**The range.** "32% (likely 17 to 52%)" means that with so few voyages the true share may lie anywhere in between. The tool speaks of a difference only when the ranges of players and simulation lie apart. Under 20 voyages on a route the numbers prove little. The five people have told you more by then.

**The simulated players** are the two of `tools/run.js` that visit every island: *casual* takes a third of its chances to dodge and cast, *quick* takes 60%. They steer without error and never misread anything. A person's first voyages should lie below them.

**Who is missing.** Whoever gave up sends no log. Three of five who never finish a first voyage is a result that no line shows.

## What changes when

Starting values. The first test may show better ones.

| Found | Change |
| --- | --- |
| Two of five misread the same thing | That thing, before any number |
| One of five has trouble | Write it down, wait for the next test |
| First three voyages: over half of the losses in the first quarter | The start is too hard: fewer boats there, or a clearer note |
| 20 voyages or more on a route, and players' range below *casual* | Look at where and by what they are lost, and ease that one cause |
| Players' range above *quick* | The route is too easy for people; the tool's players are too weak to tune by |
| One cause takes over half of the losses | Is it seen in time? Only then lower its harm |
| Won voyages outside 10 to 15 minutes | Pace, not strength |
| Touch far below keys | Controls and what a thumb hides |

Change one thing, run `node tools/run.js`, and test with **new** people. Nobody has a first voyage twice.

Results go into an issue: what was seen, how many people, what will change. No names.

## What only a person can check

About half an hour with a phone, in this order. Say which phone it was.

1. **What it can draw.** Low power off, frame rate unlimited. Settings, Graphics, Ship trial: 40 for a minute, then Sea only. Note both readings and the resolution. ([#7](https://github.com/ttarner/storm-cruiser/issues/7))
2. **One whole voyage with sound**, first on the phone's speaker, then with headphones. Is any warning missed? Does a boss sound small? Pause in a full fight and note the reading.
3. **The hand.** Do the boards give way, do the pages lean too much or too little, are the notes there when they are needed?
4. **The language.** Read every page of the harbour and the log in the language you grew up with. ([#74](https://github.com/ttarner/storm-cruiser/issues/74))
5. **On an iPad:** no lines at the edge of a page, no straight end of the storm. ([#60](https://github.com/ttarner/storm-cruiser/issues/60))
6. Harbour, Log, Copy my log, and paste it into a play test report. ([#19](https://github.com/ttarner/storm-cruiser/issues/19))
