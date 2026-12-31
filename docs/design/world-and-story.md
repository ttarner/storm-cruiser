# World and story

## The premise (Agreed)

A cursed sea swallows ships from every age, and the player finds themselves in it. That is why a galley and a motor ship share the same water.

**Agreed:** the storm that chases you is the last boss, and in the end it has a face.

**Proposed:** the storm is what drags ships here. The threat in play and the threat in the story are the same thing.

## Who is the player?

Nobody is ever shown on board, and nobody ever will be. The story should use that instead of hiding it.

**Proposed:** you are the ship. The log writes itself in the first person, and the ship slowly remembers who sailed it. **Open:** the user has not chosen this. The other options are an unseen captain, or a spirit that moves from wreck to wreck, which would also explain why you return after sinking.

## Tone

Quiet dread with warmth in small places: a lantern, a harbour, a joke from the merchant. Never gory, never bleak for its own sake. Short sentences.

## Places (Proposed)

- **The harbour:** wrecks lashed together, the only still water. It grows as things are unlocked.
- **Lantern Shoals:** shallow and golden. Lights that are not all friendly.
- **The Turning Tides:** the water does not go where it should.
- **The Deep:** huge swells, and something under them.
- **The Eye:** the centre of the storm.

## The bosses (Proposed stories)

| Boss | Who it is |
| --- | --- |
| Ghost ship | The first ship to try to leave. It now stops the others |
| Tide witch | She bargained for calm water and got command of it, but cannot leave her island |
| Leviathan | Older than the curse. It is trapped here too |
| The storm | Everything the sea has taken, in one voice |

## Magic

- Magic is the sea and the wind doing what the ship asks. Each spell comes from a wreck that knew it.
- Sanctuaries keep what the drowned ships knew. Shards are pieces of those ships' memory.
- A cursed island gives power at once and takes something for the rest of the voyage. The price is always shown first.

## Telling it

- No cutscenes. The story lives in the log: one or two lines after each voyage, a page after each boss.
- Every sinking adds something: a line, a name, a sketch. Losing moves the story on.
- The log records: a time, a bearing, a depth, a count or a thing, and one fact in it is wrong. It never comments, never says "as if", never gives the sea a mood.
- Lines come from a bag without repeats. Aim for 40 short lines in the first version.
- Text must be ready for translation: keep it in one table, not spread through the code. Built: `game/lang/`, see *Languages* in `voyage-code.md`. A translated log line keeps the rules above: the wrong fact stays, and there is no "I" or "we".

**Built:** 51 lines in `game/words.js`, by how the voyage ended, shown at its end and kept in the harbour's log, with a page for the first ghost ship sunk. Until it is chosen who writes the log, no line says "I", "we" or "my"; `tools/harbour.js` checks it.

Example lines, for tone only:

> The ship's name was called from the water at noon, spelled the old way.

> Four masts on the horizon. None of them cast a shadow.

## Ground rules

Draw on public folklore and myth. Never use names, creatures or places from another game, book or film.
