// A list too long for its page is split over several leaves that are turned, instead of scrolled: iOS 26 forgets to draw what has a layer of its own inside a part that scrolls, so a switch was there for the finger and not for the eye.
//   const l = leaves(box, turn, name)   box: shows one leaf; turn: the empty element that gets the two boards and the tally; name(n): what the two say, 0 back, 1 on
//   l.fold(first)                       after anything in it has changed; first: start again at the first leaf
const NS = 'http://www.w3.org/2000/svg', HOLD = 'h2,p,li,button,input,.row,.good';
export function leaves(box, turn, name) {
  let at = 0, all = [], due = 0, startY = null, startX = 0;
  const arrow = way => { const b = document.createElement('button'), s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); b.type = 'button'; b.className = 'board'; s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', way < 0 ? 'M15.5 3.500L6 12.200L15 20.500L17.500 18L11 12L18 6z' : 'M8.500 3.500L18 12.200L9 20.500L6.500 18L13 12L6 6z'); s.append(p); b.append(s); b.onclick = () => go(at + way); return b; };
  const back = arrow(-1), on = arrow(1), tally = document.createElement('span'); turn.append(back, tally, on); turn.hidden = true;
  // what can stand on a leaf, in its order; a word and its meaning go together
  function parts() { const out = []; (function walk(e) { for (const c of e.children) { if (c.matches(HOLD)) out.push([c]); else if (c.tagName === 'DT') out.push([c]); else if (c.tagName === 'DD') out.at(-1).push(c); else walk(c); } })(box()); return out.filter(g => g.some(e => e.offsetWidth)); }
  const show = (g, yes) => { for (const e of g) e.classList.toggle('away', !yes); }, full = () => { const b = box(); return b.scrollHeight > b.clientHeight + 1; };
  function fold(first) {
    const b = box(); if (!b || !b.offsetWidth) return; if (first) at = 0; for (const e of b.querySelectorAll('.away')) e.classList.remove('away'); turn.hidden = true; b.classList.remove('split'); all = []; if (!full()) return;
    turn.hidden = false; b.classList.add('split'); const list = parts(); for (const g of list) show(g, false); let now = [];
    for (const g of list) { show(g, true); if (now.length && full()) { const head = now.at(-1)[0].tagName === 'H2' && now.length > 1 ? [now.pop()] : []; for (const k of now) show(k, false); all.push(now); now = head; } now.push(g); }      // a heading goes with what stands under it
    for (const k of now) show(k, false); if (now.length) all.push(now); at = Math.min(at, all.length - 1); paint();
  }
  function paint() { all.forEach((l, i) => l.forEach(g => show(g, i === at))); back.disabled = at === 0; on.disabled = at === all.length - 1; back.ariaLabel = name(0); on.ariaLabel = name(1); tally.textContent = ''; for (let i = 0; i < all.length; i++) { const s = document.createElement('i'); if (i === at) s.className = 'now'; tally.append(s); } tally.setAttribute('role', 'img'); tally.ariaLabel = `${at + 1} / ${all.length}`; }
  function go(i) { if (i < 0 || i >= all.length || i === at) return; const held = document.activeElement; at = i; paint(); if (held === back && back.disabled) on.focus({ preventScroll: true }); else if (held === on && on.disabled) back.focus({ preventScroll: true }); }
  // the finger still does what it did on a list that scrolls; a slider keeps its own
  const home = turn.parentNode, inside = e => all.length && box()?.contains(e.target) && !e.target.matches('input[type=range]');
  home.addEventListener('touchstart', e => { startY = inside(e) && e.touches.length === 1 ? e.touches[0].clientY : null; startX = e.touches[0].clientX; }, { passive: true });
  home.addEventListener('touchend', e => { if (startY === null) return; const y = e.changedTouches[0].clientY - startY, x = e.changedTouches[0].clientX - startX, d = Math.abs(y) > Math.abs(x) ? y : x; startY = null; if (Math.abs(d) > 36) go(at + (d < 0 ? 1 : -1)); }, { passive: true });
  home.addEventListener('wheel', e => { if (!inside(e) || Math.abs(e.deltaY) < 8 || e.timeStamp < due) return; due = e.timeStamp + 350; go(at + Math.sign(e.deltaY)); }, { passive: true });
  return { fold, go, get count() { return all.length || 1; }, get at() { return at; } };
}
