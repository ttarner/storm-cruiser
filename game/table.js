// The table the log lies on. It leans with the ship on the sea behind the page, and the lamp over it swings by its own weight, so it goes on swinging for a while when the sea stands still.
// In the harbour the water is still: nothing leans there. Only `rotate` and `translate` are written, and only while a page is open. docs/design/weight-and-movement.md

// strokes counted in fives, the fifth across the other four: 44 wide each, 30 high
export const tally = n => { let d = ''; for (let i = 0; i < n; i++) { const g = Math.floor(i / 5) * 44, k = i % 5, a = (i * 7 % 5) - 2; d += k < 4 ? `M${g + 5 + k * 8} ${3 + a / 2}l4-2 ${a / 3} 25-3.500 2z` : `M${g} ${21 + a / 2}l36-15 1.500 3.500L${g + 2} ${25 + a / 2}z`; } return d; };
// the ships lost so far, cut into the end of a board: only the last five, full or not. add: one is being cut now
export function cut(board, lost, add) {
  board.querySelector('.cuts')?.remove(); if (!(lost > 0)) return; const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'svg'), n = (lost - 1) % 5 + 1; g.setAttribute('class', 'cuts'); g.setAttribute('viewBox', '0 0 42 30'); g.setAttribute('aria-hidden', 'true');
  tally(n).split(/(?=M)/).forEach((d, i) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (add && i === n - 1) p.setAttribute('class', 'new'); g.append(p); }); board.append(g);
}

// a price on its tally stick: one notch for every five shards
export function notch(stick, price) {
  const NS = 'http://www.w3.org/2000/svg', n = Math.round(price / 5), g = document.createElementNS(NS, 'svg'); g.setAttribute('class', 'notches'); g.setAttribute('aria-hidden', 'true'); g.setAttribute('viewBox', `0 0 ${n * 8} 8`); g.setAttribute('preserveAspectRatio', 'none'); g.style.width = Math.min(n * 6, 66) + 'px';
  for (const [c, f] of [['#4a2f14', i => `M${i * 8 + 1} 8l2.500-7L${i * 8 + 6} 8z`], ['#f3dca4', i => `M${i * 8 + 3.5} 1L${i * 8 + 6} 8l1.200 0L${i * 8 + 4.2} 1z`]]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('fill', c); p.setAttribute('d', Array.from({ length: n }, (_, i) => f(i)).join('')); g.append(p); }
  stick.append(g);
}

const MOST = 1;                                                             // degrees a page leans at most
export function createTable(lamp, calm) {
  const pages = document.getElementsByClassName('lean'), light = lamp.firstElementChild; let held = false, a = 0, v = 0, lean = 0, x = 0, y = 0, since = 1, open = null, was = null, shown = 0;
  addEventListener('pointerdown', () => { held = true; }, true); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { held = false; }, true);
  const seen = e => e.offsetWidth > 0 && getComputedStyle(e).visibility !== 'hidden';
  // roll and pitch of the ship in radians; moving: the sea is not halted
  return function step(dt, roll, pitch, moving) {
    if ((since += dt) > .2) {
      since = 0; open = null; for (const p of pages) if (seen(p)) open = p; if (!open !== lamp.hidden) lamp.hidden = !open;
      if (open) { const r = open.getBoundingClientRect(); x = r.x + r.width * .44; y = r.y + Math.min(r.height * .4, 260); }
    }
    if (!open) { was = null; return; } const still = calm() || open.classList.contains('still');
    // the lamp: a weight on an arm of about a metre and a half, pushed by the ship's roll
    v += (-6.5 * (a + (moving && !still ? roll : 0)) - .55 * v) * dt; a = still ? 0 : Math.max(-.4, Math.min(.4, a + v * dt));
    light.style.translate = `${(x + a * 420).toFixed(1)}px ${(y + Math.abs(a) * -60 + (still ? 0 : pitch * 120)).toFixed(1)}px`;
    if (still) lean = 0; else if (!held && moving) lean += (Math.max(-MOST, Math.min(MOST, roll * 9)) - lean) * Math.min(1, dt * 3);
    if (open !== was || lean !== shown) { was = open; shown = lean; open.style.rotate = lean.toFixed(3) + 'deg'; open.style.setProperty('--lean', open.style.rotate); }
  };
}
