# Audio

The game already makes every sound in code with Web Audio: sea, surf, wind, rigging, rain, hull, engine, sail, bell and thunder. No recordings. **Proposed:** the roguelite keeps it that way.

## What sound has to do

1. **Say how close the storm is** without looking at the bar.
2. **Warn** before an attack.
3. **Reward** a well-timed spell or dodge.
4. Sound right on a phone speaker, and never be needed: every signal is also visible.

## The storm

| Distance behind | What you hear |
| --- | --- |
| Over 60 boat-seconds | A distant rumble now and then |
| 30 to 60 | Steady low wind, thunder closer |
| 10 to 30 | A deep drone, the rigging whistles |
| Under 10 | Everything else is pushed down; wood creaks |
| Inside | A roar, with a pulse for each hit to the hull |

Today thunder and wind follow the weather. The storm needs a layer of its own, so a calm sea with the storm close behind still sounds dangerous.

## Signals

| Event | Sound |
| --- | --- |
| Monster about to surface | Bubbles and a falling note, at least 0.9 s before |
| Galleon about to fire | A row of clicks along its side |
| Rammer taking aim | A rising creak that stops when it charges |
| Spell ready | One soft chime, a different note for each slot |
| Dodge | A gust, a throttle burst or oars, by ship |
| Hull hit | Dull wood or metal, deeper for bigger hits |
| Hull under 25% | A slow bell |
| Special island in range | Its own short motif |
| Level up | Paper tearing and a chord |

## Spells

Each has a start, a body and an end, and is known with eyes closed. Player magic sounds like glass and water; enemy attacks sound like wood, iron and breath.

## Music (Proposed)

Sparse, and made in code like the rest: low strings, a slow drum, a few notes of a sea song. Layers come in with danger and leave when it is quiet. Each boss adds one instrument. No tune should loop more often than every 90 seconds.

**Open:** if generated music is not good enough, recorded music needs a licence and breaks the rule that nothing is fetched. Ask first.

## Limits

- At most 24 voices at once. When full, drop the quietest, never a warning.
- Swarms share one voice that grows with their number.
- Separate volumes for music, effects and sea. Phones need a tap before any sound; the start button already handles this.
- Keep the two compressor stages in `makeSound`: they stop loud moments from clipping.

The test tools cannot hear. Every change to sound needs a person to listen, on a phone and on headphones.
