// What the player reads and presses in a voyage. It makes its own elements and styles, takes its colours from the page, and knows nothing about the sea.
// draw() runs every frame: it compares whole numbers with what is on the screen, and touches the page only when one of them changed.
import { ROUTE } from './route.js';
import { dodgeCool } from './run.js';
import { SKILLS, TRADES, levelNeed } from './growth.js';

const ICON = {                                                              // 24 x 24, drawn as lines
  wave: 'M2 18c5 0 6-12 13-12 4 0 6 3 6 5.500-2-2-6-2-6 1.500 0 3 3 5 7 5M2 21.500h20',
  shield: 'M12 2.500 20 5.500v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6zM12 7c-2 2.600-3 4-3 5.500a3 3 0 0 0 6 0c0-1.500-1-2.900-3-5.500z',
  lightning: 'M13 2 5 13h6l-2 9 10-13h-6.500z',
  gust: 'M2 8h11a3 3 0 1 0-3-3M2 12h16.500a3 3 0 1 1-3 3M2 16h7a2.500 2.500 0 1 1-2.500 2.500',
  boat: 'M11 2v12H4zM13 5c3 3 5 6 6 9h-6zM3 17h18l-3 5H6z', flag: 'M6 22V3h13l-3.500 4.500L19 12H6',
  storm: 'M6.500 14a4 4 0 0 1 .5-7.500 5.500 5.500 0 0 1 10.500.5 3.700 3.700 0 0 1 0 7M13 9l-4 6h5l-3 6',
  vane: 'M3 12h17M13 5l7 7-7 7', knots: 'M4 18a9 9 0 1 1 16 0M12 14l4-5',
  yard: 'M2 21c3-5 6-6 10-6s7 1 10 6zM12 3v8M8 7h8', shards: 'M9 21 5 13l4-10 4 10-4 8zM13 13l4-6 3 6-4 8H9', merchant: 'M3 9h18l-2-5H5zM5 9v5M19 9v5M2 15h20l-3 6H5z', cursed: 'M12 3a7.500 7.500 0 0 0-4 13.900V20h8v-3.100A7.500 7.500 0 0 0 12 3zM9 11.500v.1M15 11.500v.1M12 20v-3',
  fog: 'M6 13a4 4 0 0 1 .5-7.500 5.500 5.500 0 0 1 10.500.5 3.700 3.700 0 0 1 .5 7M3 17h13M19 17h2M6 21h12', wind: 'M12 2v9M12 11l-4-4M12 11l4-4M4 15c3-3 5 3 8 0s5 3 8 0M4 20c3-3 5 3 8 0s5 3 8 0',
  bolt: 'M4 20 14 10M14 4l6-1-1 6-5 1zM4 15l1 4 4 1', hull: 'M3 12h18l-3 8H6zM12 12V3l6 6', skull: 'M12 3a7.500 7.500 0 0 0-4 13.900V20h8v-3.100A7.500 7.500 0 0 0 12 3zM9 11.500v.1M15 11.500v.1M12 20v-3', none: '',
  pause: 'M8 5v14M16 5v14', keep: 'M4 12.500l5.500 5.500L20 6.500', warn: 'M12 3 22 20.500H2zM12 9.500v5M12 17.500v.1',
};
// [icon, name, what it does]. lose: what giving a skill up costs
const CARD = {
  wave: ['wave', 'Rogue wave', 'A wave rolls ahead, breaks what it meets and pushes boats back.'], shield: ['shield', 'Water shield', 'Water turns round you and takes hits for 4 seconds.'],
  lightning: ['lightning', 'Chain lightning', 'It strikes a ship and jumps to others close by.'], fog: ['fog', 'Fog bank', 'Enemies lose sight of you for 5 seconds.'], wind: ['wind', 'Cursed wind', 'For 6 seconds you sail and shoot faster, but take more harm.'],
  twin: ['bolt', 'Twin bolts', 'Two bolts with every shot.'], quick: ['bolt', 'Quick bolts', 'Bolts come a quarter faster.'], heavy: ['bolt', 'Heavy bolts', 'Bolts do 4 more damage.'],
  astern: ['wave', 'Wave astern', 'A second wave rolls out behind you.'], still: ['wave', 'Dead water', 'Ships the wave strikes lie still for 3 seconds.'],
  thick: ['shield', 'Deep shield', 'The shield takes 50 damage in place of 30.'], burst: ['shield', 'Bursting shield', 'When it breaks, it strikes everything near you.'],
  fork: ['lightning', 'Forked lightning', 'It strikes up to 7 ships in place of 4.'], stun: ['lightning', 'Stunning lightning', 'Ships it strikes lie still for 2 seconds.'],
  dense: ['fog', 'Dense fog', 'The fog lasts 8 seconds.'], choke: ['fog', 'Choking fog', 'Ships inside the fog are worn down.'],
  steady: ['wind', 'Steady hands', 'Cursed wind no longer makes blows worse.'], gale: ['wind', 'Gale', 'Cursed wind first throws everything near you back.'],
  planks: ['hull', 'New planks', '20 more hull, now and for the rest of the voyage.'], nimble: ['gust', 'Nimble', 'Dodge is ready a second sooner.'], wakeful: ['gust', 'Wild gust', 'A dodge also strikes what is near you.'],
  blood: ['skull', 'Blood price', 'All your damage grows by 40%. You lose 25 hull for good.'], hourglass: ['skull', 'Broken hourglass', 'Skills are ready 30% sooner. Every blow hurts 20% more.'], greed: ['skull', 'Greed', 'All shards you find count twice. The storm comes 5% faster.'],
  mend: ['yard', 'Repairs', 'Up to 40 hull.'], lesson: ['bolt', 'A lesson', 'Choose one of three cards.'],
};
const TITLE = { level: ['', 'Choose one.'], replace: ['', 'Both slots are full. You also lose its improvements.'], trade: ['Floating market', 'What will you pay for?'], curse: ['Cursed island', 'Power has a price, for the whole voyage.'] };
const ISLE = { yard: 'Shipyard', skull: 'Ghost ship', shards: 'Shard island', merchant: 'Merchant', cursed: 'Cursed island' };
const CAUSE = { storm: 'The storm broke your ship.', longboats: 'Longboats sank your ship.', tentacles: 'A tentacle dragged your ship down.', rocks: 'Your ship broke on the rocks.', galleons: 'A ghost galleon sank your ship.', ghost: 'The ghost ship took your ship.' };
const WAIT = 400, LOW = 30, BLOW = 1.5;                                     // ms before a panel listens; hull that counts as low; hull lost at once that flashes (the storm takes it little by little)

const CSS = `
#vs{inset:0;bottom:calc(0px - var(--gap));z-index:4;pointer-events:none;--bad:#c8330d;--magic:#5cf2a5;--deep:#0f2a33;--pale:#cfe0e2;touch-action:none;-webkit-touch-callout:none}
.night #vs{--bad:#ff5a36}
#vs svg{display:block;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#vs button{pointer-events:auto;touch-action:manipulation}
#vs .curtain{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:#070d12;color:#e8dab8;pointer-events:auto}#vs .curtain p{margin:0;font-family:var(--old);font-size:28px}#vs .curtain[hidden]{display:none}
#vs .edge{position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 60px 14px #ff5a36}
#vs.wet .edge.on{opacity:.55}
#vs .top{position:absolute;left:calc(var(--g) + var(--sl));right:calc(var(--g) + var(--sr));top:calc(var(--g) + var(--st));display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:start}
#vs .hull{width:116px;padding:5px 10px 9px;overflow:hidden}
#vs .hull p{margin:0;display:flex;align-items:center;gap:6px;font-size:15px;line-height:26px;color:var(--soft)}
#vs .hull b{margin-left:auto;font-size:24px;color:var(--ink);font-variant-numeric:tabular-nums}
#vs .hull svg{width:18px;height:18px;flex:none}
#vs .hull .warn{color:var(--bad);display:none}#vs .low .warn{display:block}
#vs .gauge{height:7px;border-radius:4px;background:var(--line);overflow:hidden}
#vs .gauge i{display:block;height:100%;background:var(--ink);transform-origin:0 0}
#vs .low .gauge i{background:var(--bad)}
#vs .hull .in{display:none;margin:8px -10px -9px;padding:0 0 0 7px;gap:4px;background:#b92c0a;color:#fff;font-size:14px;font-weight:700;white-space:nowrap}#vs.wet .hull .in{display:flex}
#vs .line{position:relative;height:48px;width:100%;max-width:560px;justify-self:center}
#vs .track{position:absolute;left:18px;right:20px;top:31px;height:6px;border-radius:3px;background:var(--line)}
#vs .foul{position:absolute;left:-10px;top:-3px;height:12px;border-radius:3px 0 0 3px;background:repeating-linear-gradient(115deg,var(--bad) 0 4px,transparent 4px 7px)}
#vs .track div{position:absolute;top:0;width:0}
#vs .track svg{position:absolute;width:20px;height:20px;left:-10px;top:-25px;overflow:visible}
#vs .track .ship svg{width:24px;height:24px;left:-12px;top:-26px;fill:var(--ink);stroke:var(--paper);stroke-width:2;paint-order:stroke}
#vs .track .ship::after{content:"";position:absolute;left:-2px;top:-3px;width:4px;height:12px;border-radius:2px;background:var(--ink)}
#vs .track .front{color:var(--bad)}#vs.wet .front svg{visibility:hidden}#vs .track .front::after{content:"";position:absolute;left:0;top:-4px;border:7px solid transparent;border-left:8px solid var(--bad);border-right:0}
#vs .track .goal svg{left:-6px;top:-21px;fill:var(--ink);width:18px;height:22px}
#vs .halt{width:50px;height:48px}#vs .halt svg{width:26px;height:26px;margin:auto}
#vs .hull{grid-row:1/3}#vs .dials{grid-column:2/4;justify-self:center;width:100%;max-width:560px;display:flex;gap:6px;margin:-4px 0 0}
#vs .dials p{flex:1;margin:0;height:32px;padding:0 6px;display:flex;align-items:center;justify-content:center;gap:5px;font-size:17px;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}#vs .dials svg{width:19px;height:19px;flex:none}
#vs .grow{grid-column:1/4;justify-self:center;width:100%;max-width:560px;display:flex;gap:6px;margin:-4px 0 0}
#vs .grow p{margin:0;height:30px;padding:0 10px;display:flex;align-items:center;gap:8px;font-size:16px;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}#vs .grow .lv{flex:1}#vs .grow .gauge{flex:1}#vs .grow .gauge i{background:#8a63d2}.night #vs .grow .gauge i{background:#b698ff}
#vs .grow .sh svg{width:18px;height:18px;color:#7a52c7}.night #vs .grow .sh svg{color:#c9b2ff}
#vs .foe{display:none;position:absolute;inset:0;padding:5px 12px;flex-direction:column;justify-content:center;gap:5px;font-size:16px;font-weight:600;line-height:20px}#vs .foe .gauge{flex:none;height:9px}#vs .foe .gauge i{background:var(--bad)}#vs.boss .foe{display:flex}#vs.boss .track{display:none}
#vs .news{position:absolute;left:50%;top:0;transform:translateX(-50%);padding:6px 16px;font-size:18px;font-weight:600;white-space:nowrap;opacity:0;transition:opacity .25s}#vs .news.on{opacity:1}
#vs .pad .none .disc{background:#0f2a3380;outline:2px dashed #cfe0e280;outline-offset:-5px}#vs .pad .none .dial,#vs .pad .none .pic,#vs .pad .none b{display:none}
#vs .pad{position:absolute;right:calc(var(--g) + var(--sr));bottom:calc(var(--g) + var(--sb) + var(--gap));width:158px;height:158px}
#vs .pad button{position:absolute;width:68px;height:68px;padding:4px;border-radius:50%;touch-action:none;color:var(--pale)}
#vs .pad .s0{right:90px;bottom:0}#vs .pad .s1{right:0;bottom:90px}#vs .pad .d{right:0;bottom:0;width:78px;height:78px}
#vs .pad .disc{position:relative;display:block;width:100%;height:100%;border-radius:50%;background:var(--deep)}
#vs .pad .press{transform:scale(.94)}
#vs .pad .dial{position:absolute;inset:0;width:100%;height:100%;stroke-width:6;stroke-linecap:butt}
#vs .pad .dial .bed{stroke:#ffffff2e;stroke-dasharray:3 5}#vs .pad .dial .arc{stroke:var(--pale);stroke-dasharray:100}
#vs .pad .dial .pips{stroke:none;fill:var(--magic);display:none}
#vs .pad .pic{position:absolute;left:32%;top:15%;width:36%;height:36%;opacity:.75}
#vs .pad b{position:absolute;left:0;right:0;bottom:15%;font-size:22px;line-height:1;font-variant-numeric:tabular-nums}
#vs .pad .ready{color:var(--magic)}#vs .pad .ready .pic{left:24%;top:24%;width:52%;height:52%;opacity:1}
#vs .pad .ready .arc{stroke:var(--magic)}#vs .pad .ready .pips{display:block}
#vs .pad kbd{position:absolute;left:-8px;top:-8px;height:24px;min-width:24px;padding:0 5px;margin:0;font-size:14px;background:var(--paper);color:var(--ink);display:none}#vs .pad .d kbd{left:50%;top:auto;bottom:-10px;transform:translateX(-50%)}
#vs .opt kbd{display:none}
@media(hover:hover) and (pointer:fine){#vs .pad kbd,#vs .opt kbd{display:inline-grid}}
@media(max-width:350px){#vs .pad{height:238px;width:78px}#vs .pad .s0{right:5px;bottom:170px}#vs .pad .s1{right:5px;bottom:90px}}
#vs .mark{position:absolute;left:-31px;top:-31px;width:62px;height:62px;border-radius:50%;display:grid;place-content:center;justify-items:center;font-size:14px;line-height:16px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
#vs .mark .pic{width:24px;height:24px;margin-top:2px}
#vs .mark i{position:absolute;inset:0}#vs .mark i::after{content:"";position:absolute;left:calc(100% + 3px);top:50%;margin-top:-9px;border:9px solid transparent;border-left:12px solid var(--ink);border-right:0;filter:drop-shadow(0 0 1px var(--paper)) drop-shadow(0 0 1px var(--paper))}
#vs .veil{position:absolute;inset:0;display:grid;place-items:center;padding:calc(12px + var(--st)) calc(12px + var(--sr)) calc(12px + var(--sb) + var(--gap)) calc(12px + var(--sl));background:#06121873;pointer-events:auto;overflow:auto}
#vs .panel{width:100%;max-width:420px;padding:18px;outline:none;animation:vs-wait ${WAIT}ms steps(1)}
@keyframes vs-wait{from{opacity:.55}to{opacity:1}}
#vs .panel h2{margin:0;font-family:var(--old);font-size:28px;line-height:1.1}#vs .panel>p{margin:4px 0 14px;color:var(--soft)}
#vs .panel .new{display:flex;gap:12px;align-items:center;margin-bottom:14px}#vs .new .sq{flex:none;width:52px;height:52px;border-radius:50%;background:var(--deep);color:var(--magic);display:grid;place-content:center}#vs .new svg{width:30px;height:30px}#vs .new p{margin:2px 0 0;color:var(--soft)}
#vs .opt{display:grid;grid-template-columns:30px 1fr auto;gap:0 12px;align-items:center;width:100%;min-height:68px;margin-top:10px;padding:8px 14px;text-align:left;border:1px solid var(--soft);line-height:1.25}
#vs .opt svg{width:28px;height:28px}#vs .opt b{display:block;font-size:19px}#vs .opt em{font-style:normal;font-size:14px;font-weight:700;color:#7a52c7;margin-left:8px}.night #vs .opt em{color:#c9b2ff}#vs .opt:disabled{opacity:.5}#vs .opt small{font-size:16px;font-weight:400;color:var(--soft)}
#vs dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:14px 0 18px}#vs dt{color:var(--soft)}#vs dd{margin:0;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
#vs .go{display:grid;grid-template-columns:1fr 1fr;gap:12px}#vs .go button{min-height:54px;padding:4px 8px;border:1px solid var(--soft);font-size:19px}#vs .go .main{background:var(--ink);color:var(--paper);border-color:var(--ink)}
@media(hover:hover){#vs .opt:hover,#vs .go button:not(.main):hover,#vs .halt:hover{background:var(--shoal)}}
@media(max-height:480px){#vs .dials{grid-row:2;justify-self:start;max-width:calc(50% - 3px)}#vs .grow{grid-column:2/4;grid-row:2;justify-self:end;max-width:calc(50% - 3px)}#vs .grow p{height:32px}#vs .choice{max-width:760px}#vs .opts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}#vs .opt{margin:0;grid-template-columns:1fr auto;gap:4px 8px;align-content:start}#vs .opt span{grid-column:1/-1}}
`;

const el = (tag, cls, into, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; into?.append(e); return e; };
const sv = (tag, at, into) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); into?.append(e); return e; };
const pic = (d, into) => sv('path', { d }, sv('svg', { viewBox: '0 0 24 24', class: 'pic', 'aria-hidden': 'true' }, into));
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export function createScreen(ui, hooks) {
  const out = { dodge: 0, cast: -1, pick: null }, next = { dodge: 0, pick: null }, casts = [], calm = matchMedia('(prefers-reduced-motion:reduce)');
  let shown = false, paused = false, phase = '', openAt = 0, answered = false, last = null, was = 0, flashAt = -1e9, fresh = true;
  const root = el('div'), sheet = el('style'); root.id = 'vs'; sheet.textContent = CSS;

  // a press counts when the finger lands. A click without one comes from a keyboard or a screen reader
  function onPress(b, f) {
    let touched = false;
    b.type = 'button';
    b.addEventListener('pointerdown', e => { if (e.button) return; touched = true; b.classList.add('press'); f(); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => { b.classList.remove('press'); setTimeout(() => { touched = false; }, 400); });
    b.addEventListener('click', () => { if (!touched) f(); touched = false; });
    b.addEventListener('mousedown', e => e.preventDefault());                // keep the keyboard where it is, so Space never presses a button used before
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const free = () => phase === 'sailing' && !paused;
  const press = slot => { if (free() && !casts.includes(slot)) casts.push(slot); }, jump = () => { if (free()) next.dodge = 1; };
  const awake = () => !answered && performance.now() - openAt >= WAIT;

  const curtain = el('div', 'curtain', root); el('p', '', curtain, 'Charting a new route'); curtain.setAttribute('role', 'status'); curtain.hidden = true;
  const wetEdge = el('div', 'edge on', root), flash = el('div', 'edge', root); wetEdge.ariaHidden = flash.ariaHidden = 'true';

  // top: hull, the line, pause
  const top = el('div', 'top', root), hull = el('div', 'hull card', top), row = el('p', '', hull);
  el('span', '', row, 'Hull'); pic(ICON.warn, row).parentNode.classList.add('warn'); const hullNum = el('b', '', row), hullBar = el('i', '', el('div', 'gauge', hull));
  const wetSign = el('p', 'in', hull); pic(ICON.storm, wetSign); el('span', '', wetSign, 'In the storm');
  const line = el('div', 'line card', top), track = el('div', 'track', line); line.setAttribute('role', 'img');
  const foul = el('i', 'foul', track), goal = el('div', 'goal', track), front = el('div', 'front', track), ship = el('div', 'ship', track);
  const foe = el('div', 'foe', line); el('span', '', foe, 'Ghost ship'); const foeBar = el('i', '', el('div', 'gauge', foe));
  goal.style.left = '100%'; pic(ICON.flag, goal); pic(ICON.storm, front); pic(ICON.boat, ship);
  const halt = el('button', 'halt card', top); pic(ICON.pause, halt); onPress(halt, () => hooks.pause()); halt.ariaLabel = 'Pause';
  const dials = el('div', 'dials', top), speed = el('p', 'card', dials), breeze = el('p', 'card', dials); for (const [e, d, t] of [[speed, ICON.knots, 'Speed'], [breeze, ICON.vane, 'Wind']]) { e.setAttribute('role', 'img'); e.ariaLabel = t; pic(d, e); }
  const speedNum = el('span', '', speed), breezeNum = el('span', '', breeze), vane = breeze.querySelector('path');
  const grow = el('div', 'grow', top), lv = el('p', 'card lv', grow), lvNum = el('span', '', lv), lvBar = el('i', '', el('div', 'gauge', lv)), sh = el('p', 'card sh', grow); pic(ICON.shards, sh); sh.setAttribute('role', 'img'); const shNum = el('span', '', sh);
  const news = el('div', 'news card', root); news.setAttribute('role', 'status'); let newsAt = 0;
  function tell(text) { news.textContent = text; news.style.top = Math.round(top.getBoundingClientRect().bottom - root.getBoundingClientRect().top + 10) + 'px'; news.classList.add('on'); clearTimeout(newsAt); newsAt = setTimeout(() => news.classList.remove('on'), 2200); }

  // spells and dodge
  const pad = el('div', 'pad', root);
  function button(cls, key, f) {
    const b = el('button', cls + ' card', pad), disc = el('span', 'disc', b), dial = sv('svg', { viewBox: '0 0 64 64', class: 'dial', 'aria-hidden': 'true' }, disc);
    sv('circle', { class: 'bed', cx: 32, cy: 32, r: 28 }, dial); const arc = sv('circle', { class: 'arc', cx: 32, cy: 32, r: 28, pathLength: 100, transform: 'rotate(-90 32 32)' }, dial);
    sv('path', { class: 'pips', d: 'M32 0l5 7-5 7-5-7zM32 50l5 7-5 7-5-7zM0 32l7-5 7 5-7 5zM50 32l7-5 7 5-7 5z' }, dial);      // four points round the rim: ready
    const icon = pic('', disc), num = el('b', '', disc); el('kbd', '', b, key).ariaHidden = 'true'; onPress(b, f);
    return { b, arc, icon, num, id: '', full: -1, secs: -1, ready: null };
  }
  const slots = [button('s0', 'J', () => press(0)), button('s1', 'K', () => press(1))], gust = button('d', 'Space', jump);
  gust.icon.setAttribute('d', ICON.gust); gust.b.ariaLabel = 'Dodge';
  function fill(s, cool, max) {
    const left = cool > 0 ? Math.min(100, Math.ceil(cool / max * 100)) : 0, secs = cool > 0 ? Math.ceil(cool) : 0, ready = left === 0;
    if (left !== s.full) { s.full = left; s.arc.style.strokeDashoffset = left; }
    if (secs !== s.secs) { s.secs = secs; s.num.textContent = secs || ''; }
    if (ready !== s.ready) { s.ready = ready; s.b.classList.toggle('ready', ready); s.b.ariaDisabled = String(!ready); }
  }

  // arrows to islands out of view
  const marks = [], area = { l: 0, r: 0, t: 0, b: 0, helm: 0, helmTop: 0, pad: 0, padTop: 0 };         // b is lower between the helm and the buttons than above them
  function mark() { const e = el('div', 'mark card', root), m = { e, tip: el('i', '', e), icon: pic('', e), num: el('span', '', e), id: '', x: -1, y: -1, a: -1, metres: -1, on: false }; e.setAttribute('role', 'img'); e.hidden = true; root.insertBefore(e, pad); marks.push(m); return m; }
  function measure() {
    fresh = false; const w = root.getBoundingClientRect(), t = top.getBoundingClientRect(), p = pad.getBoundingClientRect(), h = document.getElementById('stick')?.getBoundingClientRect();
    area.l = w.left + 50; area.r = w.right - 50; area.b = w.bottom - 60; area.t = Math.max(t.bottom, t.top + 80) + 44;
    area.helm = h?.width ? h.right + 44 : -1e9; area.helmTop = Math.max(area.t, (h?.top ?? 0) - 40); area.pad = p.left - 44; area.padTop = Math.max(area.t, p.top - 40);
  }
  const floor = x => x < area.helm ? area.helmTop : x > area.pad ? area.padTop : area.b;
  const done = (run, id) => { for (let i = 0; i < run.islands.length; i++) if (run.islands[i].id === id) return run.islands[i].done; return false; };
  function point(run, points) {
    const n = points ? points.length : 0, cx = (area.l + area.r) / 2, cy = (area.t + area.b) / 2;
    for (let i = 0; i < n || i < marks.length; i++) {
      const p = i < n ? points[i] : null, m = marks[i] || mark(), on = !!p && !p.on && run.phase === 'sailing' && !done(run, p.id);
      if (on !== m.on) { m.on = on; m.e.hidden = !on; } if (!on) continue;
      const dx = p.x - cx, dy = p.y - cy || 1, wide = area.r - area.l > (area.b - area.t) * 1.5, k = Math.min((area.r - area.l) / 2 / (Math.abs(dx) || 1e-6), (area.b - area.t) / 2 / Math.abs(dy)), side = wide || k * Math.abs(dy) < (area.b - area.t) / 2 - 1;     // out along a line from the middle until it meets the edge
      let x = Math.round(wide ? (dx < 0 ? area.l : area.r) : cx + dx * k), y = Math.round(Math.min(cy + dy * k, floor(x)));   // on a wide screen always at the sides: the middle is where the ships come from
      for (let j = 0; j < i; j++) { const o = marks[j]; if (!o.on || Math.abs(o.x - x) >= 68 || Math.abs(o.y - y) >= 68) continue; const up = o.y - 68, down = o.y + 68; if (side && down <= floor(x)) y = down; else if (side && up >= area.t) y = up; else { x = o.x + (o.x > cx ? -68 : 68); y = Math.min(y, floor(x)); } }
      const a = Math.round(Math.atan2(dy, dx) * 180 / Math.PI), metres = Math.max(5, Math.round(p.metres / 5) * 5);
      if (p.id !== m.id) { m.id = p.id; m.icon.setAttribute('d', ICON[p.kind] || ICON.yard); m.e.ariaLabel = ISLE[p.kind] || 'Island'; }
      if (x !== m.x || y !== m.y) { m.x = x; m.y = y; m.e.style.transform = `translate(${x}px,${y}px)`; }
      if (a !== m.a) { m.a = a; m.tip.style.transform = `rotate(${a}deg)`; }
      if (metres !== m.metres) { m.metres = metres; m.num.textContent = metres + ' m'; }
    }
  }

  // panels for the choice and the end, made when they open
  let veil = null, opts = [], shownOffer = null;
  function panel(name, label) { veil = el('div', 'veil', root); const p = el('section', name + ' panel card', veil); p.setAttribute('role', 'dialog'); p.ariaModal = 'true'; p.ariaLabel = label; p.tabIndex = -1; openAt = performance.now(); answered = false; return p; }
  function shut() { veil?.remove(); veil = null; opts = []; }
  const choose = v => { if (!awake()) return; answered = true; next.pick = v; };
  function offer(run) {
    const o = shownOffer = run.offer, [head, line] = TITLE[o.kind], title = o.kind === 'level' ? `Level ${run.level - run.due}` : o.kind === 'replace' ? `${CARD[o.id][1]}: replace which skill?` : head, p = panel('choice', title);
    el('h2', '', p, title); el('p', '', p, line);
    const list = el('div', 'opts', p), small = matchMedia('(max-height:480px)').matches, add = (icon, name, text, v, tag, off) => {
      const b = el('button', 'opt', list), n = opts.length + 1; pic(icon, b); const s = el('span'), t = el('b', '', s, name); if (tag) el('em', '', t, tag); el('small', '', s, text); if (small) b.append(el('kbd', '', null, n), s); else b.append(s, el('kbd', '', null, n));
      onPress(b, () => { if (!off) choose(v); }); b.disabled = !!off; opts.push(off ? null : v);
    };
    o.cards.forEach((id, i) => { const [icon, name, text] = CARD[id], had = run.up[id];
      if (o.kind === 'replace') add(ICON[icon], 'Give up ' + name.toLowerCase(), text, i);
      else if (o.kind === 'trade') add(ICON[icon], name, text, i, `${TRADES[id]} shards`, run.shards < TRADES[id]);
      else add(ICON[icon], name, text, i, SKILLS.includes(id) ? 'New skill' : had ? 'Again' : ''); });
    if (o.kind === 'replace') add(ICON.keep, 'Keep both', 'Back to the cards.', 'keep'); else if (o.kind !== 'level') add(ICON.keep, 'Sail on', 'Take nothing.', 'keep');
    p.focus({ preventScroll: true });
  }
  function end(run) {
    const won = run.phase === 'won', title = won ? 'The ghost ship is sunk' : 'Your ship is lost', p = panel('end', title); el('h2', '', p, title);
    el('p', '', p, won ? 'The storm lets you go.' : CAUSE[run.cause] || 'The sea took your ship.');
    const d = el('dl', '', p); el('dt', '', d, 'Time'); el('dd', '', d, clock(run.t)); const put = (k, v) => { el('dt', '', d, k); el('dd', '', d, v); }, n = Object.values(run.sunk).reduce((a, b) => a + b, 0);
    put('Level', run.level); put('Enemies sunk', n); put('Islands visited', run.visited.length); put(won ? 'Shards brought home' : 'Shards lost at sea', run.shards);
    const go = el('div', 'go', p), act = f => () => { if (awake()) { answered = true; f(); } };
    onPress(el('button', 'main', go, 'Again'), act(() => hooks.again())); onPress(el('button', '', go, 'Main menu'), act(() => hooks.leave())); p.focus({ preventScroll: true });
  }

  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, inPanel = veil && e.target.tagName === 'BUTTON' && veil.contains(e.target);
    if (c === 'Space' && !inPanel) e.preventDefault();
    if (e.type === 'keyup' || e.repeat) { if (e.repeat && inPanel && (c === 'Space' || c === 'Enter')) e.preventDefault(); return; }
    if (c === 'KeyJ') press(0); else if (c === 'KeyK') press(1); else if (c === 'Space') jump();
    else if (opts.length) { const n = c === 'Digit1' || c === 'Numpad1' ? 0 : c === 'Digit2' || c === 'Numpad2' ? 1 : c === 'Digit3' || c === 'Numpad3' ? 2 : -1; if (n >= 0 && n < opts.length && opts[n] !== null) choose(opts[n]); }
  }
  const clear = () => { next.dodge = 0; next.pick = null; casts.length = 0; };
  const seen = new ResizeObserver(() => { fresh = true; }), stale = () => { fresh = true; };
  let glow = null;
  function hurtFlash() {                                                     // at most two a second; softer and still when the device asks for less motion
    const now = performance.now(); if (now - flashAt < 500) return; flashAt = now; glow?.cancel();
    glow = flash.animate(calm.matches ? { opacity: [.45, .45] } : { opacity: [.95, 0] }, { duration: calm.matches ? 350 : 480, easing: 'ease-out' });
  }

  let nHull = -1, nBar = -1, low = null, wet = null, nShip = -1, nStorm = -1, nSay = -1, nKn = -1, nWind = -1, nTurn = -1, nFrom = '', nLv = -1, nXp = -1, nSh = -1, nFoe = -1, isBoss = null;
  return {
    show() {
      if (shown) return; shown = true; phase = ''; last = null; clear(); document.head.append(sheet); ui.append(root); fresh = true;
      addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('resize', stale); seen.observe(root); seen.observe(top);
    },
    hide() {
      if (!shown) return; shown = false; shut(); clear(); glow?.cancel(); glow = null; seen.disconnect();
      removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('resize', stale); root.remove(); sheet.remove();
    },
    // the curtain while the islands of a new route rise
    wait(on) { curtain.hidden = !on; },
    // short news of what was found or gained
    event(e) {
      if (e.type === 'shards') tell(`${e.amount} shards`); else if (e.type === 'repair') tell(e.amount ? `Hull repaired, ${Math.round(e.amount)}` : 'Your hull is whole'); else if (e.type === 'boss') tell('The ghost ship');
      else if (e.type === 'loot') tell(e.kind === 'crate' ? `${e.amount} shards` : e.kind === 'barrel' ? (e.amount ? `Hull repaired, ${Math.round(e.amount)}` : 'Your hull is whole') : 'Skills ready sooner');
    },
    input() { out.dodge = next.dodge; out.pick = next.pick; out.cast = casts.length ? casts.shift() : -1; next.dodge = 0; next.pick = null; return out; },
    draw(run, dt, points, read) {
      if (!shown) return;
      if (run !== last) { last = run; was = run.hull; phase = ''; }
      if (run.phase !== phase) { phase = run.phase; shut(); clear(); shownOffer = null; if (phase === 'choosing') offer(run); else if (phase === 'won' || phase === 'sunk') end(run); }
      if (phase === 'choosing' && run.offer && run.offer !== shownOffer) { shut(); clear(); offer(run); }
      const halted = dt === 0 && phase === 'sailing';
      if (halted !== paused) { paused = halted; if (halted) clear(); }        // the page has the pause menu
      if (was - run.hull >= BLOW) hurtFlash(); was = run.hull;

      const h = Math.ceil(run.hull), bar = Math.round(run.hull / run.hullMax * 200), l = h <= LOW;
      if (h !== nHull) { nHull = h; hullNum.textContent = h; }
      if (bar !== nBar) { nBar = bar; hullBar.style.transform = `scaleX(${bar / 200})`; }
      if (l !== low) { low = l; hull.classList.toggle('low', l); }
      if (run.inStorm !== wet) { wet = run.inStorm; root.classList.toggle('wet', wet); }

      const xp = Math.round(run.xp / levelNeed(run.level) * 100), b = run.boss ? Math.round(Math.max(0, run.boss.hp) / run.boss.most * 200) : -1;
      if (run.level !== nLv) { nLv = run.level; lvNum.textContent = 'Level ' + nLv; } if (xp !== nXp) { nXp = xp; lvBar.style.transform = `scaleX(${xp / 100})`; }
      if (run.shards !== nSh) { nSh = run.shards; shNum.textContent = nSh; sh.ariaLabel = `${nSh} shards`; }
      if (!!run.boss !== isBoss) { isBoss = !!run.boss; root.classList.toggle('boss', isBoss); } if (b >= 0 && b !== nFoe) { nFoe = b; foeBar.style.transform = `scaleX(${b / 200})`; line.ariaLabel = `Ghost ship, ${Math.round(b / 2)}% left`; nSay = -1; }
      const at = Math.round(Math.min(1, Math.max(0, run.along / ROUTE.length)) * 1000), st = Math.round(Math.min(1, Math.max(0, run.storm / ROUTE.length)) * 1000);
      if (at !== nShip) { nShip = at; ship.style.left = at / 10 + '%'; }
      if (st !== nStorm) { nStorm = st; front.style.left = st / 10 + '%'; foul.style.width = `calc(${st / 10}% + 10px)`; }
      const say = Math.floor(at / 100) * 11 + Math.floor(st / 100); if (say !== nSay && !run.boss) { nSay = say; line.ariaLabel = `Way to the goal: ship ${Math.floor(at / 100) * 10}%, storm ${Math.floor(st / 100) * 10}%`; }

      if (read) {
        const k = Math.round(read.knots), w = Math.round(read.wind), a = Math.round(read.turn);
        if (k !== nKn) { nKn = k; speedNum.textContent = k + ' kn'; }
        if (w !== nWind || read.from !== nFrom) { nWind = w; nFrom = read.from; breezeNum.textContent = `${w} kn ${read.from}`; }
        if (a !== nTurn) { nTurn = a; vane.setAttribute('transform', `rotate(${a} 12 12)`); }
      }
      for (let i = 0; i < 2; i++) { const s = slots[i], q = run.spells[i]; const id = q ? q.id : ''; if (id !== s.id || s.id === '' && s.ready === null) { s.id = id; s.icon.setAttribute('d', ICON[id || 'none']); s.b.ariaLabel = q ? CARD[id][1] : 'Empty slot'; s.b.classList.toggle('none', !q); } fill(s, q ? q.cool : 0, q ? q.max : 1); }
      fill(gust, run.dodge.cool, dodgeCool(run));
      if (fresh) measure(); point(run, points);
    },
  };
}
