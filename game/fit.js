// How the ship is fitted out for whoever sails her: text, the side of the helm, movement, flashes, buzz. Kept on the device; until something is chosen it follows the device.
// Everything that moves or flashes asks `calm` and `soft` here, never the device itself.
const KEY = 'storm-cruiser-fit', page = typeof document === 'object', root = page && document.documentElement, quiet = page ? matchMedia('(prefers-reduced-motion:reduce)') : { matches: false };      // tools read files that ask this one without a page
export const fit = { text: 'normal', helm: 'left', calm: null, soft: null, buzz: true };      // null: as the device asks
try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in fit) if (k === 'text' ? ['normal', 'large'].includes(o[k]) : k === 'helm' ? ['left', 'right'].includes(o[k]) : typeof o[k] === 'boolean') fit[k] = o[k]; } catch { /* nothing kept, or storage blocked */ }
export const calm = { get matches() { return fit.calm ?? quiet.matches; } }, soft = { get matches() { return fit.soft ?? quiet.matches; } };
export const canBuzz = page && !!navigator.vibrate && matchMedia('(pointer:coarse)').matches;
export const buzz = ms => { if (canBuzz && fit.buzz) try { navigator.vibrate(ms); } catch { /* not allowed here */ } };
const wear = () => { root.classList.toggle('big', fit.text === 'large'); root.classList.toggle('starboard', fit.helm === 'right'); root.classList.toggle('calm', calm.matches); };
export function refit(k, v) { fit[k] = v; try { localStorage.setItem(KEY, JSON.stringify(fit)); } catch { /* for this visit only */ } wear(); dispatchEvent(new Event('resize')); }
if (page) { quiet.addEventListener('change', wear); wear(); }
