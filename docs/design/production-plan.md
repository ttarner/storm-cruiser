# Production plan

Six milestones, each one something a player would notice. No dates. A milestone is finished when its goal is true in the live game, not when its tickets are closed.

This is a plan to agree on. Create it on the board only after the user says yes, as `/studio` describes.

## M1. The chase

**Goal: a rough voyage answers whether turning aside with the storm behind you is fun.**

- Today's map, the sailing boat, the isometric camera, simple shapes for everything new.
- The storm behind, the goal ahead, the progress bar.
- A dodge. One automatic attack. Two spells: rogue wave and water shield.
- Two enemies, one from each family: longboats and tentacles.
- Two islands: one repairs, one gives a spell. To test the choice without slots, the spell island offers chain lightning in place of one you hold.
- Losing and starting again within 3 seconds.

**Left out:** boss, harbour, saving, unlocks, levels, final art, new sounds.

**Done when:** it runs on a real phone at 30 frames a second or more; five people have each played three voyages; and the answers below are written down.

| Question | Good sign | Bad sign |
| --- | --- | --- |
| Do they choose islands differently each time? | At least one detour taken and one skipped in most voyages | Always all or always none |
| Do they feel in control? | Hits are blamed on themselves | "I could not avoid it" |
| Do they start again unasked? | Most do | They put the phone down |

**If the answer is no, stop and change the design.** Do not go on to M2 to rescue it with content.

## M2. A whole voyage

**Goal: a full 10 to 15 minute route, different each time, ending in the ghost ship.**

Long generated route, experience that unlocks skills, one of three cards a level, two slots with replacement, shard islands, the ghost galleon, special islands and pickups, the ghost ship boss, `tools/run.js` and `tools/route.js`.

## M3. A reason to return

**Goal: sinking leaves you with something, and the harbour gives you a next aim.**

Shards, harbour, unlocks, saving, the motor ship as a second playable ship with its own dodge, first lines of the log. Built; to be confirmed by playing.

## M4. The look and sound

**Goal: a stranger recognises the game from one picture.**

The cursed log interface, ship and enemy models, the storm's wall of cloud, spell effects, warnings, storm sound, first music. One painted style (Agreed). Built, and approved by ear and on a phone.

## Before M5. Languages

**Goal: a player reads the game in their own language.**

English, German, Spanish, French, Italian and Portuguese (Brazil), chosen on the main menu or taken from the device. Built. Each of the five translations still needs a reading by somebody who grew up with it. A language in another script needs letters of our own first.

## M5. The whole sea

**Goal: all four routes, all six enemies, all four bosses.**

Rammer, predator pack and sea serpent; tide witch, leviathan and the storm; the galley; the choice between routes. Built, see [the whole sea](whole-sea.md); to be confirmed by playing, on a phone and by ear.

## M6. Open to everyone

**Goal: a stranger can play it, understand it and help build it.**

Weight and movement for the whole interface, teaching the first voyage without a wall of text, balance from real players, accessibility, credits, contributor guide, store and trade mark check of the name.

Built. The name stays Storm Cruiser. Two things still need people: logs of real players, read as in [playtest](playtest.md), and a search by hand in the trade mark registers, see [name-check](../store/name-check.md).

## M7. On the phone

**Goal: a player installs the game on a phone from a release page, and every build says which one it is.**

A version from the date and the commit, an APK and an IPA built by GitHub, and a release for each change of the game. How it works is in [release](../release.md).

## Order of the first tickets

1. A phone trial: 40 moving instanced ships on the sea at low quality. Report frame rate and device. (game-developer)
2. Voyage state and restart. (game-developer)
3. Storm and progress bar. (environment, then ui-designer)
4. Dodge for the sailing boat. (environment)
5. Automatic attack, damage, longboats. (game-developer)
6. Two spells with touch buttons. (game-developer, then ui-designer)
7. Tentacles with a warning shadow. (game-developer)
8. Two islands with a ring to stay in. (level-designer, then game-developer)
9. Play test and tuning. (tester, then game-designer)

Ticket 1 comes first because its answer can change the design of everything after it.

## Risks

| Risk | Found by | Fallback |
| --- | --- | --- |
| Phones cannot draw it | Ticket 1 | Fewer, larger enemies; calmer sea |
| Ships feel slow in a fight | M1 play test | A simpler handling model in voyages |
| Too much for a free-time project | Any milestone that grows | Cut M5 to two routes; M3 is already a complete game |
| Art takes over | M1 to M3 | No final art before M4 |
