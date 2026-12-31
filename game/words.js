// Every word of the harbour and the log, in one table, ready for translation.
// The log never says who writes it: that is still an open question, so no "I", "we" or "my" in any line.

// what the harbour sells: [icon, name, what it does]
export const GOODS = {
  cruiser: ['cruiser', 'Motor ship', 'Needs no wind and carries more hull. Slow to turn. Dodges with a burst ahead.'],
  whirl: ['whirl', 'Whirlpool', 'A new skill on the cards: it drags ships together and grinds them.'],
  phantom: ['phantom', 'Phantom ship', 'A new skill on the cards: a drowned ship fights beside you for a while.'],
  light: ['light', 'Lighthouse', 'A new island on every route. Its light drives the storm back.'],
  planks: ['hull', 'Thicker planks', 'Every voyage starts with 5 more hull.'],
  bolts: ['bolt', 'Keener bolts', 'The bolts that fire by themselves hit 5% harder.'],
};
export const SHIPS = {
  yacht: ['boat', 'Sailing ship', 'Quick to turn. A gust throws her sideways out of danger.'],
  cruiser: GOODS.cruiser,
};
// the places on the harbour's chart: [name, what it says when opened]
export const PLACES = {
  ships: ['Ships', 'Choose the one that sails next.'],
  skills: ['Skills', 'What the wrecks still know. Once learned, it can turn up on the cards.'],
  isles: ['Islands', 'Marked here, found on every route after.'],
  refit: ['Refit', 'Small and lasting. They add up.'],
  log: ['Log', 'One line for every voyage.'],
};

// how a voyage ended, for the list in the harbour
export const ENDED = {
  won: 'The ghost ship sunk', storm: 'Lost to the storm', longboats: 'Lost to longboats', tentacles: 'Lost to tentacles', galleons: 'Lost to a galleon', ghost: 'Lost to the ghost ship', rocks: 'Lost on the rocks', any: 'Lost at sea',
};

// one line for each voyage, by how it ended. New ones go at the end of a list: a line is remembered by its place
export const LOG = {
  storm: [
    'The storm did not hurry. It has never needed to.',
    'Rain that fell upwards, for a while. Then everything did.',
    'The barometer gave up an hour before the hull.',
    'There was a voice in the wind. It was counting.',
    'Black cloud from the keel to the stars, and one lamp still lit inside it.',
    'The thunder came first and the lightning after, as if it had changed its mind.',
    'Every storm ends somewhere. This one was not told.',
  ],
  longboats: [
    'Six longboats, no oars. They rowed all the same.',
    'The drums stopped just before they struck. That was the kind part.',
    'Red sails at dusk. The dusk stayed, the sails came closer.',
    'They do not board. They only want company down there.',
    'One of the longboats carried this ship\'s name.',
    'So many small boats, for one small hole.',
  ],
  tentacles: [
    'A shadow under the keel, the size of a church.',
    'It was gentle at first. That is how it knows a hull is hollow.',
    'The sounding line came back up with a knot in it.',
    'Something below was holding on, and would not be told.',
    'Eight arms. The ninth was a surprise.',
    'The water went smooth, and nothing smooth out here is safe.',
  ],
  galleons: [
    'Four masts on the horizon. None of them cast a shadow.',
    'The galleon fired a salute. It had simply forgotten to leave out the shot.',
    'Her gun ports opened like eyes that had been waiting.',
    'She flew the flag of a country that sank.',
    'A broadside, very neat, in the old manner.',
    'Her decks were empty and swept clean.',
  ],
  ghost: [
    'The ghost ship lowered her flag afterwards. An old courtesy.',
    'She was the first who tried to leave. She has not forgiven anyone since.',
    'Her figurehead turned to watch the water close.',
    'So near the way out that the air smelled of land.',
    'There were lanterns behind her ribs, and one place left empty.',
    'She knows every way of leaving. She has closed them all.',
  ],
  rocks: [
    'The rocks were on the chart. The chart was right to mention it.',
    'A gull laughed. In fairness, it was a large island.',
    'The shallows kept the keel, as a keepsake.',
    'Stone does not chase anyone. It has patience instead.',
  ],
  won: [
    'The ghost ship went down slowly, like someone sitting after a long day.',
    'For one hour the sea was only a sea.',
    'Her bell rang once from under the water, and it sounded like thanks.',
    'The storm stood still at the edge of the light and looked.',
    'Warm bread on the wind, from no harbour on any chart.',
    'The way out was there. Then the tide turned, and it was here again.',
    'Every lantern in the harbour was lit. Nobody would say by whom.',
  ],
  any: [
    'The harbour had kept the mooring free, as if it knew.',
    'The wind knew the ship\'s name today. No one had told it.',
    'The merchant asks after the hull, and then after the shards. In that order, which is kind.',
    'New planks, old nails. The nails remember the way.',
    'The wrecks in the harbour leaned a little closer to listen.',
    'A bottle came in with the tide. The note inside was a bill from the merchant.',
    'No stars tonight, only their reflections.',
    'The tide brought back a boot, a lamp and most of a song.',
    'The kettle on the quay was already warm.',
  ],
};
// a page for the first time a boss goes down
export const FIRST = {
  ghost: 'She was the first ship the storm brought here, and the first that tried to leave. It let her almost reach the edge, then gave her the edge to keep. Now she is at the bottom, where it is quiet. The way out stands open, and the storm has noticed.',
};
