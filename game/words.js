// Every word of the harbour and the log. The other languages are in game/lang, see game/tongue.js.
// The log never says who writes it: that is still an open question, so no "I", "we" or "my" in any line.

import { all } from './tongue.js';

// what the harbour sells: [icon, name, what it does]
export const GOODS = all({
  cruiser: ['cruiser', 'Motor ship', 'Needs no wind and carries more hull. Slow to turn. Dodges with a burst ahead.'],
  whirl: ['whirl', 'Whirlpool', 'A new skill: it drags ships together and grinds them.'],
  phantom: ['phantom', 'Phantom ship', 'A new skill: a drowned ship fights beside you for a while.'],
  light: ['light', 'Lighthouse', 'A new island on every route. Its light drives the storm back.'],
  planks: ['hull', 'Thicker planks', 'Every voyage starts with 5 more hull.'],
  bolts: ['bolt', 'Keener bolts', 'The bolts that fire by themselves hit 5% harder.'],
});
export const SHIPS = all({
  yacht: ['boat', 'Sailing ship', 'Quick to turn. A gust throws her sideways out of danger.'],
  cruiser: ['cruiser', 'Motor ship', 'Needs no wind and carries more hull. Slow to turn. Dodges with a burst ahead.'],
});
// the same things in the middle of a sentence: 12 shards short of ...
export const WISH = all({ cruiser: 'a motor ship', whirl: 'a whirlpool', phantom: 'a phantom ship', light: 'a lighthouse', planks: 'thicker planks', bolts: 'keener bolts' });
// the places on the harbour's chart: [name, what it says when opened]
export const PLACES = all({
  ships: ['Ships', 'Choose the one that sails next.'],
  skills: ['Skills', 'Learned from the wrecks. Each can then turn up when you gain a level.'],
  isles: ['Islands', 'Marked here, found on every route after.'],
  refit: ['Refit', 'Work done here holds for every voyage.'],
  log: ['Log', 'One line for every voyage.'],
});

// how a voyage ended, for the list in the harbour
export const ENDED = all({
  won: 'The ghost ship sunk', storm: 'Lost to the storm', longboats: 'Lost to longboats', tentacles: 'Lost to tentacles', galleons: 'Lost to a galleon', ghost: 'Lost to the ghost ship', rocks: 'Lost on the rocks', any: 'Lost at sea',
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
  won: [
    'The ghost ship went down upright, lamps lit, at six in the evening.',
    'One hour of ordinary waves, all going the same way.',
    'Her bell rang from under the water until half past seven.',
    'The storm stood still at the edge of the light and looked.',
    'Warm bread on the wind, from no harbour on any chart.',
    'Held north for the way out. Harbour sighted ahead at dawn.',
    'Every lantern in the harbour lit. Wet matches on the quay.',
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
  ghost: 'She was the first ship the storm brought here, and the first to try for the way out. She reached it. The storm left her there to turn the others back. She lies upright now, in forty metres. The way out is open. South of it, the storm has stopped moving.',
});
