// The first route, on today's map: data and small pure helpers, nothing else. Checked by tools/route.js.
// along = metres from the start towards the goal, across = metres to the right of the lane as seen on screen. x, z are the world's.
export const ROUTE = {
  start: { x: 36, z: 480, h: -Math.PI / 2 },
  length: 960, vref: 4,
  half: 180,                                                                 // the corridor is this wide on each side of the lane
  // r: the island's size in the terrain list. ring: measured from the island's middle, wide enough for a pass in deep water on the lane side
  islands: [{ id: 'repair', x: 88, z: 92, r: 19, ring: 42 }, { id: 'spell', x: -88, z: -165, r: 15, ring: 38 }],
  longboats: { first: 20, every: 25, size: [4, 6] },
  tentacles: [
    { along: 190, across: -9 },                                              // the first one: beside the lane, open water all round
    { along: 325, across: 18 },                                              // on the way in to the repair island
    { along: 475, across: -22 },                                             // on an early way out to the spell island
    { along: 585, across: -70 },                                             // before the spell ring: go round either side
    { along: 712, across: -48 },                                             // on the way back, before the shallows on the left
    { along: 850, across: 7 },                                               // on the lane beside those shallows: steer round, wider on the right
  ],
};
export const alongOf = (x, z) => ROUTE.start.z - z;
export const acrossOf = (x, z) => x - ROUTE.start.x;
export const place = (along, across) => [ROUTE.start.x + across, ROUTE.start.z - along];
