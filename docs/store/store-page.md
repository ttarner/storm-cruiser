# Store page

Texts, pictures and facts for a page on itch.io or elsewhere. Nothing has been posted and no account opened. The [name](name-check.md) stays; the search by hand in the registers comes before any store page opens.

**Concept:** the notice of a missing ship, as it hangs in a harbour office: what she was, where she was last seen, how many before her. It can only be here because in this game the ships are lost, counted, and sent out again. It leaves out praise, lists of features and any promise of how it feels. Who counts and who the player is are open questions, so the page names neither.

## Short text

For the line under the title:

> Missing: one sailing ship, nobody aboard. Last seen off Lantern Shoals with a storm behind her.

Where a list shows only one line and it has to say what one does:

> A ship is missing. Steer the next one: outrun a storm, stop at islands, sink what comes. Free, in the browser.

## Long text

> **MISSING**
>
> **One sailing ship.** White sail with two patches, wooden deck, sound hull when she left. Nobody aboard.
>
> **Last seen** off Lantern Shoals, 2,140 metres out, steering north. Wind from the south. The storm was 100 metres behind her and closing.
>
> **Missing before her:** four hundred and six.
>
> **The next one sails today.** Steer her with one thumb, or with the keys. The bolts fire by themselves. The skills are cast by hand: a rogue wave, a shield of water, chain lightning, fog, a cursed wind.
>
> Islands lie to both sides of the way. A shipyard mends the hull, a merchant trades, a cursed island gives power and takes something for it. Every stop lets the storm come nearer.
>
> Red marks on the water show where a blow will land.
>
> **The way** takes 10 to 15 minutes, if she gets that far. There are four routes, and something waits at the end of each. What she brings home buys the next ship, new skills and a lighthouse. What she loses stays down there.
>
> **For those who only want to sail:** there is a sea without the storm. Three boats, wind that shifts, swell up to 13 metres, no enemies.
>
> **Needed:** a browser with WebGPU. A current Chrome, Edge or Safari, on a computer or a phone.
>
> No price, no ads, no account. The code is open. In English, German, Spanish, French, Italian and Portuguese.

Before it goes up: hold the ship's description against the picture used beside it, and read both aloud. It fails if a sentence could stand on another game's page.

## Tags

`roguelite`, `sailing`, `ships`, `sea`, `dark-fantasy`, `action`, `singleplayer`, `isometric`, `touch-friendly`, `open-source`

Genre: Action. Price: free, donations off unless the owner wants them. Not "horror": it is uneasy, not frightening. Not "multiplayer", not "pirates".

## What it needs

| | |
| --- | --- |
| Browser | WebGPU. Chrome or Edge, Safari 26 or later. Firefox only on some systems, and not tried |
| Phone | Android 12 or later with a Qualcomm or ARM graphics chip; iOS 26 or later |
| Network | At the first visit, for three.js. After that it also opens offline |
| Controls | Touch, or keyboard and mouse |
| Saved | In the browser, on that device. Nothing is sent |

The versions come from [a summary by web.dev](https://web.dev/blog/webgpu-supported-major-browsers). Look again before posting.

**For itch.io:** kind of project HTML, a zip with `index.html` at its root, together with `game/`, `icons/`, `sw.js`, `manifest.webmanifest`, `LICENSE`, `CREDITS.md` and `licences/`. The licence texts must go along. Not tried yet, and to be tried in a draft first: WebGPU, sound, saving and full screen inside the frame of the page. If one fails, link to the game instead.

**AI:** itch.io asks whether a project holds content made with generative AI. The repository shows that AI agents worked on it, so the honest answer is yes: code, and the texts and pictures made through it. The owner fills it in.

## Pictures

Real pictures of the game, from `node tools/shoot.js` or a real device, without words laid over them and without frames. The interface stays in, except in the cover. English, high quality.

| # | Shows | Size |
| --- | --- | --- |
| Cover | The small white sail, the front of the storm close behind it with embers in it. Readable at 315 x 250 | 630 x 500 |
| 1 | The storm close behind, longboats ahead with the count on their sails | 1920 x 1080 |
| 2 | An island to one side, its ring, the storm in the same picture: the bet | 1920 x 1080 |
| 3 | Red marks on the water and the ship getting out of them | 1920 x 1080 |
| 4 | Today's entry: the three choices of a level | 1920 x 1080 |
| 5 | The ghost ship in the last fight, the storm standing round | 1920 x 1080 |
| 6 | The harbour's chart, half inked | 1920 x 1080 |
| 7 | A voyage on an upright phone, with the helm and the skills | 1080 x 1920 |
| 8 | The last page of a lost ship, with her track | 1080 x 1920 |
| 9 | Free sailing in high swell, no enemy in sight | 1920 x 1080 |
| Moving | 6 to 10 seconds: a blow is shown, the ship dodges, it lands beside her. No text | 630 x 500, under 3 MB |

itch.io shows the cover small in its lists: 630 x 500 is the size it advises, 315 x 250 the smallest, 3 MB the limit, going by [a guide on itch.io](https://hedgiespresso.itch.io/itch-page-image-templates). Three to five pictures are enough for the page: take 1, 2, 4, 6 and 7 first. The later bosses are not shown, so that they stay a find.

## Age

itch.io asks only whether a page is for adults: no. Stores that need a rating send a form. The answers:

| Asked | Answer |
| --- | --- |
| Violence | Ships and sea monsters are hit and sink. No people, no blood, no wounds |
| Fear | A storm, tentacles, ghost ships, a drowned witch, a face in a cloud. Dark, not gory |
| Language, sex, drugs | None |
| Gambling | None. The cards are a choice of three skills, never bought with money |
| Purchases, ads | None. Shards are found while sailing and cannot be bought |
| Contact with others | None. No chat, no accounts |
| Data | None sent. The voyages stay on the device; a player can copy the log by hand |
| Flashing light | Lightning and hits flash. Settings has "Softer flashes" and "Less motion" |

A guess, not a rating: about 7 and up, perhaps 10 for the monsters. Say on the page that the game has flashes of lightning.
