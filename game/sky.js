// The weather of each route: the sky it sets out under, and the one it sails into. All the numbers are the page's own weathers, here and there with a few of ours over them.
// from, to: the stretch of the way on which the first turns into the later one, as shares of the route. The sun stays where it was, because moving it would draw every island's shadow again; under the later skies it is behind the clouds
export const SKIES = {
  shoals: { first: ['Trade wind'], later: ['Rain shower'], from: .46, to: .72 },
  tides: { first: ['Trade wind'], later: ['Gale', { foam: .9 }], from: .30, to: .62 },
  deep: { first: ['Giant waves', { wind: 17, swell: 4.5, chop: 1.1, foam: .75 }], later: ['Giant waves', { wind: 19, swell: 6.5, chop: 1.1, foam: .7, cloud: .70 }], from: .20, to: .75 },
  eye: { first: ['Thunderstorm', { foam: .9, cloud: .86, rain: .62 }] },                        // a little less rain and cloud than in free sailing, which leaves enough light on dark sails
};
const STEPS = 72, EASED = ['wind', 'swell', 'chop', 'foam', 'cloud', 'rain', 'bolt'];           // a step every two seconds or so at full speed: each is far too small to see, and costs one new sea

export function createSky(host) {
  const now = {}; let sky = null, a = null, b = null, at = -1;
  const of = ([name, own]) => ({ ...host.presets[name], ...own });
  return {
    start(id) { sky = SKIES[id] || SKIES.shoals; a = of(sky.first); b = sky.later && of(sky.later); at = -1; host.setWeather({ ...a, speed: 1 }); },
    // each frame: the share of the route sailed, 0 to 1, and whether she is in the arena, where the later sky always rules
    follow(share, inArena) {
      if (!b) return; const t = inArena ? 1 : Math.min(1, Math.max(0, (share - sky.from) / (sky.to - sky.from))), k = Math.round(t * STEPS); if (k === at) return;
      const first = at < 0, to = first ? k : at + Math.sign(k - at); at = to; if (first && !to) return;                                 // a voyage that is carried on finds its weather already there; otherwise one step at a time
      const w = to / STEPS; for (const n of EASED) now[n] = a[n] + (b[n] - a[n]) * w;
      if (first) host.setWeather(now); else host.easeWeather(now);
    },
  };
}
