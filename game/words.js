// Every word of the harbour and the log. The other languages are in game/lang, see game/tongue.js.
// The log never says who writes it: that is still an open question, so no "I", "we" or "my" in any line.

import { all, keyed } from './tongue.js';

// what the harbour sells: [icon, name, what it does]
export const GOODS = all({
  cruiser: ['cruiser', 'Motor ship', 'Needs no wind and carries more hull. Slow to turn. Dodges with a burst ahead.'],
  galley: ['galley', 'Galley', 'Light hull, turns in her own length and fires faster. Dodges by swinging the bow hard round.'],
  whirl: ['whirl', 'Whirlpool', 'A new skill: it drags ships together and grinds them.'],
  phantom: ['phantom', 'Phantom ship', 'A new skill: a drowned ship fights beside you for a while.'],
  light: ['light', 'Lighthouse', 'A new island on every route. Its light drives the storm back.'],
  planks: ['hull', 'Thicker planks', 'Every voyage starts with 5 more hull.'],
  bolts: ['bolt', 'Keener bolts', 'The bolts that fire by themselves hit 5% harder.'],
});
export const SHIPS = all({
  yacht: ['boat', 'Sailing ship', 'Quick to turn. A gust throws her sideways out of danger.'],
  cruiser: ['cruiser', 'Motor ship', 'Needs no wind and carries more hull. Slow to turn. Dodges with a burst ahead.'],
  galley: ['galley', 'Galley', 'Light hull, turns in her own length and fires faster. Dodges by swinging the bow hard round.'],
});
// the same things in the middle of a sentence: 12 shards short of ...
export const WISH = all({ cruiser: 'a motor ship', galley: 'a galley', whirl: 'a whirlpool', phantom: 'a phantom ship', light: 'a lighthouse', planks: 'thicker planks', bolts: 'keener bolts' });
// the places on the harbour's chart: [name, what it says when opened]
export const PLACES = all({
  ships: ['Ships', 'Choose the one that sails next.'],
  skills: ['Skills', 'Learned from the wrecks. Each can then turn up when you gain a level.'],
  isles: ['Islands', 'Marked here, found on every route after.'],
  refit: ['Refit', 'Work done here holds for every voyage.'],
  log: ['Log', 'One line for every voyage.'],
  way: ['Way out', 'Four waters lie between the harbour and the way out. Choose where the next voyage goes.'],
});
// the four routes: [the icon of who waits at the end, name, what the water is like, how it opens]
export const ROUTES = all({
  shoals: ['skull', 'Lantern Shoals', 'Known water. Longboats and galleons, and the ghost ship at the end.', ''],
  tides: ['witch', 'The Turning Tides', 'Currents run across the way, rammers wait in them. The tide witch is at the far end.', 'Opens when the ghost ship has been sunk.'],
  deep: ['leviathan', 'The Deep', 'High swell, sea serpents under it, and the leviathan.', 'Opens when the ghost ship has been sunk.'],
  eye: ['face', 'The Eye', 'Thunder, currents and everything from the other waters. The storm itself is at the end.', 'Opens when the tide witch and the leviathan have both been beaten.'],
});
// who waits at the end: [name at the start of a sentence, title when beaten, for the list in the harbour, how the last voyage went]
export const BOSS = all({
  ghost: ['The ghost ship', 'The ghost ship is sunk', 'The ghost ship sunk', 'The last one sank the ghost ship.'],
  witch: ['The tide witch', 'The tide witch is silent', 'The tide witch beaten', 'The last one beat the tide witch.'],
  leviathan: ['The leviathan', 'The leviathan has gone down', 'The leviathan beaten', 'The last one beat the leviathan.'],
  face: ['The storm', 'The storm has blown out', 'The storm beaten', 'The last one beat the storm.'],
});

// how a voyage ended, for the list in the harbour
export const ENDED = all({
  storm: 'Lost to the storm', longboats: 'Lost to longboats', tentacles: 'Lost to tentacles', galleons: 'Lost to a galleon', ghost: 'Lost to the ghost ship', rocks: 'Lost on the rocks', rammers: 'Lost to a rammer', pack: 'Lost to a pack', serpents: 'Lost to a sea serpent', witch: 'Lost to the tide witch', leviathan: 'Lost to the leviathan', face: 'Lost in the eye of the storm', any: 'Lost at sea',
});

// The log records: a time, a bearing, a depth, a count or a thing, and one fact in it is wrong. It never comments, never says "as if", never gives the sea a mood.
// one line for each voyage, by how it ended. New ones go at the end of a list: a line is remembered by its place
export const LOG = all({
  storm: [
    'South wind all day. By evening it blew south from every side.',
    'Rain came up through the deck. It was warm.',
    'The barometer went lower than its scale. The needle is still down there.',
    'A voice in the wind, counting. It had reached four hundred and six.',
    'Black cloud from the keel to the stars, and one lamp still lit inside it.',
    'Thunder at nine. The lightning for it came at ten past.',
    'Lightning showed the masts of the last ship it took, still standing in the cloud.',
  ],
  longboats: [
    'Six longboats rowing, and no oars in any of them.',
    'Drums from the longboats until midnight, in time with this ship\'s pumps.',
    'Red sails astern at dusk. Dusk lasted four hours.',
    'They threw lines across and made fast. Nobody came over.',
    'One of the longboats carried this ship\'s name.',
    'One plank gone at the bow. The nearest longboat has it for a rudder.',
  ],
  tentacles: [
    'Shadow under the keel at dawn. It took until noon to pass.',
    'Knocking on the hull at night, from the bow aft, one plank at a time.',
    'The sounding line came back up with a knot in it.',
    'The anchor came up polished.',
    'Eight arms counted to port. The count stops there, in a blot.',
    'Flat water in a gale, round as a plate, with the ship in the middle.',
  ],
  galleons: [
    'Four masts on the horizon. None of them cast a shadow.',
    'Salute of seven guns from the galleon, all of them loaded.',
    'Her gun ports opened one by one from the bow, the last of them under water.',
    'Her flag is not in the signal book. The page where it would be is cut out.',
    'A broadside, very neat, in the old manner.',
    'Her decks were empty and swept clean.',
  ],
  ghost: [
    'The ghost ship lowered her flag afterwards and raised this ship\'s.',
    'Her log hung open at the rail. The last entry has today\'s date.',
    'Her figurehead turned to watch the water close.',
    'So near the way out that the air smelled of land.',
    'There were lanterns behind her ribs, and one place left empty.',
    'She came up against the wind with every sail full.',
  ],
  rocks: [
    'Added to the chart: rocks, one mast showing at low water.',
    'Soundings: nine metres, six, six, two.',
    'The keel is on the shoal, upright, beside four others.',
    'The gulls on the rocks moved over just before the ship struck.',
  ],
  rammers: [
    'Iron on the bow of the rammer, polished, with a dent the shape of this keel.',
    'She came straight on for a mile and passed clean through. The hole is on the far side.',
    'Rammer astern at ten knots, no sail set and her anchor down.',
    'The rammer struck at noon. The blow was heard at breakfast.',
    'Nine keels chalked on her beak, this one already crossed out.',
  ],
  pack: [
    'Five fins to starboard, evenly spaced. Later five to port, and five still to starboard.',
    'Teeth marks in the rudder, all of the same tooth.',
    'They left the bait and took the hook, the line and the rail.',
    'Fins in the harbour water this morning, pointing the way out.',
  ],
  serpents: [
    'Three arches ahead, high enough to sail under. The fourth one closed.',
    'Measured with the log line: ninety metres going ahead, sixty coming back.',
    'Scales on the deck in the morning, dry, each the size of a hatch.',
    'It rose ahead, looked, and went down again without making a ring.',
  ],
  witch: [
    'High water at four, at five and at ten past five.',
    'The tide went out sideways. By noon the lead showed four metres to port and forty to starboard.',
    'Bells under the keel struck eight, nine and eight.',
    'Anchor down all night, and the same harbour passed to port twice.',
    'Kelp on her steps, combed.',
  ],
  leviathan: [
    'Land sighted where no chart has any. It breathed out.',
    'The lead found bottom at eleven metres, then at nine, then at the rail.',
    'Harpoons in its side, the oldest of bone, the newest dated next spring.',
    'One eye, level with the masthead. The ship was in it, already sinking.',
  ],
  face: [
    'The eye of the storm was blue. It blinked at a quarter to three.',
    'Four thousand and ten lamps in the cloud at dusk, four thousand and eleven at dawn.',
    'Roll call from the cloud, ship by ship, and an answer to every name.',
    'No wind at all in the middle. The flag flew straight out.',
  ],
  won: [
    'The ghost ship went down upright, lamps lit, at six in the evening.',
    'One hour of ordinary waves, all going the same way.',
    'Her bell rang from under the water until half past seven.',
    'The storm stood still at the edge of the light and looked.',
    'Warm bread on the wind, from no harbour on any chart.',
    'Held north for the way out. Harbour sighted ahead at dawn.',
    'Every lantern in the harbour lit. Wet matches on the quay.',
  ],
  wonwitch: [
    'Low water at six, to the minute, by a tide table printed for a lake.',
    'The fortress is dry to the cellar. Every door in it opens outward, to the sea.',
    'Slack water for one whole hour. The gulls sat down on it.',
    'Her bells still ring for the turn of the tide, now eleven minutes early.',
  ],
  wonleviathan: [
    'It went down slowly, and the sea level fell by a hand.',
    'Forty harpoons floated up afterwards, clean and sorted by length.',
    'Flat water by evening, and the ship still rose and fell every nine seconds.',
    'A lane of flat water leads north: fourteen miles sailed, eleven on the chart.',
  ],
  wonface: [
    'Clear sky at noon, the first in the log. The page before says the same.',
    'Rain until six. Fresh water in one barrel only, the one with the lid on.',
    'Lamps on the water counted: four thousand and eleven, this ship\'s own twice.',
    'Flat calm by evening. The barometer reads fair, and hangs on the wrong wall.',
  ],
  any: [
    'The mooring was free, and a line was already on the bollard.',
    'The ship\'s name was called from the water at noon, spelled the old way.',
    'The merchant measured the hull while the ship was still tying up.',
    'New planks fitted. The old nails had all turned to point at the sea.',
    'One more wreck in the harbour this morning, with weed already grown on it.',
    'A bottle came in with the tide. The note inside was a bill from the merchant.',
    'Stars in the water and none above. Course set by the ones in the water.',
    'The tide brought back a boot, a lamp and last voyage\'s rudder.',
    'The kettle on the quay was already warm.',
  ],
});
// a page for the first time a boss goes down
export const FIRST = all({
  ghost: 'She was the first ship the storm brought here, and the first to try for the way out. She reached it. The storm left her there to turn the others back. She lies upright now, in forty metres. Behind her there is no land yet, only more water, and it parts in two. South of her, the storm has stopped moving.',
  witch: 'She asked the sea for one calm night, so that a ship could come in. It came in. Since then every tide has waited for her word, and she has gone no further than the lowest step. At six this evening the water was gone from there. Footprints lead out across the sand. The ship she asked for is tied up behind the tower.',
  leviathan: 'It was here when there was only deep water. Then the storm closed the sea, and it went on growing inside, until it could not turn round without breaking ships. Tonight it dived where the chart says ninety metres. Four hundred metres of line went down after it and touched nothing.',
  face: 'The storm was ships. Four thousand and eleven of them, by this count, wound together with their lamps lit and all pulling south. At noon it let go. They came down on the water one after another, the right way up, and some have set sail. North of here the chart is blank paper.',
});

// what is scratched into the brass beside the thing it concerns, by the rules in notes.js: [with keys, with a thumb], or one for both. Useful first: nothing here is wrong. No full stop: a nail makes none. 40 letters at most, 48 in the other languages; each must stand alone
export const NOTES = all({
  helm: ['Steer with A and D, or the arrows', 'Drag the wheel to steer'],
  bolts: ['The bolts fire by themselves'],
  skill: ['Foes ahead: J is the first skill', 'Foes ahead: tap the first skill'],
  second: ['K is the second skill', 'Foes ahead: tap the second skill'],
  dodge: ['Space to dodge: the blow goes past', 'Tap dodge, and the blow goes past'],
  ring: ['Stay in the ring for two seconds'],
  level: ['Ships sunk fill the rim: then a level'],
  shards: ['If the ship sinks, the shards go too'],
  storm: ['Keep ahead of the storm: it eats hull'],
  aground: ['Aground: turn to open water'],
});
export const noteOf = (id, touch) => { const n = Object.hasOwn(NOTES, id) ? NOTES[id] : ['']; return touch && n[1] || keyed(n[0], 'ADJK'); };
