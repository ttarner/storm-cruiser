// The weather of each route: the sky it sets out under, and the one it sails into. All the numbers are the page's own weathers, here and there with a few of ours over them.
// from, to: the stretch of the way on which the first turns into the later one, as shares of the route. The sun stays where it was, because moving it would draw every island's shadow again; under the later skies it is behind the clouds
export const SKIES = {
  shoals: { first: ['Trade wind'], later: ['Rain shower'], from: .46, to: .72 },
  tides: { first: ['Trade wind'], later: ['Gale', { foam: .9 }], from: .30, to: .62 },
  deep: { first: ['Giant waves', { wind: 17, swell: 4.5, chop: 1.1, foam: .75 }], later: ['Giant waves', { wind: 19, swell: 6.5, chop: 1.1, foam: .7, cloud: .70 }], from: .20, to: .75 },
  eye: { first: ['Thunderstorm', { foam: .9, cloud: .86, rain: .62 }] },                        // a little less rain and cloud than in free sailing, which leaves enough light on dark sails
};
const CLEAR = { wind: 8, swell: 1.6, chop: .9, foam: .35, cloud: .42, rain: 0, bolt: 0 }, CALMS = 20;      // what it eases towards when the last enemy is gone, never to more than there is; in so many steps
const STEPS = 72, EASED = ['wind', 'swell', 'chop', 'foam', 'cloud', 'rain', 'bolt'];           // a step every two seconds or so at full speed: each is far too small to see, and costs one new sea

export function createSky(host) {
  const now = {}, from = {}; let cleared = 0, sky = null, a = null, b = null, at = -1;
  const of = ([name, own]) => ({ ...host.presets[name], ...own });
  return {
    start(id) { sky = SKIES[id] || SKIES.shoals; a = of(sky.first); b = sky.later && of(sky.later); at = -1; cleared = 0; host.setWeather({ ...a, speed: 1 }); },
    // the storm is over. k: how far it has cleared, 0 to 1. A step is one new sea, so there are only a few of them
    clear(k) {
      k = Math.round(Math.min(1, Math.max(0, k)) * CALMS); if (k <= cleared) return; if (!cleared) for (const n of EASED) from[n] = host.S[n]; cleared++;
      const w = cleared / CALMS; for (const n of EASED) now[n] = from[n] + (Math.min(from[n], CLEAR[n]) - from[n]) * w; host.easeWeather(now);
    },
    // each frame: the share of the route sailed, 0 to 1, and whether she is in the arena, where the later sky always rules
    follow(share, inArena) {
      if (!b) return; const t = inArena ? 1 : Math.min(1, Math.max(0, (share - sky.from) / (sky.to - sky.from))), k = Math.round(t * STEPS); if (k === at) return;
      const first = at < 0, to = first ? k : at + Math.sign(k - at); at = to; if (first && !to) return;                                 // a voyage that is carried on finds its weather already there; otherwise one step at a time
      const w = to / STEPS; for (const n of EASED) now[n] = a[n] + (b[n] - a[n]) * w;
      if (first) host.setWeather(now); else host.easeWeather(now);
    },
  };
}
