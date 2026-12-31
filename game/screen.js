// What the player reads and presses in a voyage. It makes its own elements and styles, takes its colours from the page, and knows nothing about the sea.
// draw() runs every frame: it compares whole numbers with what is on the screen, and touches the page only when one of them changed.
import { ROUTE, ROUTES as LAST } from './route.js';
import { dodgeCool } from './run.js';
import { isSkill, TRADES, levelNeed } from './growth.js';
import { ICON } from './icons.js';
import { FIRST, WISH, ROUTES, BOSS } from './words.js';
import { tr, nr, many, all } from './tongue.js';

// [icon, name, what it does]. lose: what giving a skill up costs
const CARD = all({
  wave: ['wave', 'Rogue wave', 'A wave rolls ahead, breaks what it meets and pushes boats back.'], shield: ['shield', 'Standing water', 'Water stands up round you and takes hits for 4 seconds.'],
  lightning: ['lightning', 'St. Elmo\'s fire', 'It strikes a ship and jumps to others close by.'], fog: ['fog', 'Fog bank', 'Enemies lose sight of you for 5 seconds.'], wind: ['wind', 'Borrowed wind', 'For 6 seconds you sail and shoot faster, but take more harm.'],
  whirl: ['whirl', 'Whirlpool', 'It drags ships ahead together and grinds them for 5 seconds.'], phantom: ['phantom', 'Phantom ship', 'A drowned ship fights beside you for 9 seconds.'],
  twin: ['bolt', 'Second bow', 'Two bolts with every shot.'], quick: ['bolt', 'Greased winch', 'Bolts come a quarter faster.'], heavy: ['bolt', 'Lead tips', 'Bolts do 4 more damage.'],
  astern: ['wave', 'Wave astern', 'A second wave rolls out behind you.'], still: ['wave', 'Dead water', 'Ships the wave strikes lie still for 3 seconds.'],
  thick: ['shield', 'Deeper water', 'It takes 50 damage in place of 30.'], burst: ['shield', 'Breaking water', 'When it breaks, it strikes everything near you.'],
  fork: ['lightning', 'Fire on every mast', 'It strikes up to 7 ships in place of 4.'], stun: ['lightning', 'Burnt rigging', 'Ships it strikes lie still for 2 seconds.'],
  dense: ['fog', 'Dense fog', 'The fog lasts 8 seconds.'], choke: ['fog', 'Salt fog', 'Ships inside the fog are worn down.'],
  steady: ['wind', 'Reefed sails', 'Borrowed wind no longer makes blows worse.'], gale: ['wind', 'Squall', 'Borrowed wind first throws everything near you back.'],
  undertow: ['whirl', 'Undertow', 'It drags big ships harder, and they cannot fire.'], geyser: ['whirl', 'Geyser', 'When it closes, it bursts and throws boats back.'],
  guard: ['phantom', 'Close alongside', 'The phantom takes the first blow meant for you.'], ram: ['phantom', 'Ramming course', 'Before it goes, the phantom rams the nearest enemy.'],
  planks: ['hull', 'New planks', '20 more hull, now and for the rest of the voyage.'], nimble: ['gust', 'Light ballast', 'Dodge is ready a second sooner.'], wakeful: ['gust', 'Breaking wake', 'A dodge also strikes what is near you.'],
  blood: ['seams', 'Open seams', 'All your damage grows by 40%. You lose 25 hull for good.'], hourglass: ['glass', 'Fast glass', 'Skills are ready 30% sooner. Every blow hurts 20% more.'], greed: ['hold', 'Heavy hold', 'All shards you find count twice. The storm comes 5% faster.'],
  mend: ['yard', 'Repairs', 'Mends up to 40 hull.'], lesson: ['bolt', 'Loose page', 'Choose one of three.'],
});
const TITLE = all({ level: ['', ''], replace: ['Strike out which?', 'There is room for two. Strike one out for {0}. Its improvements go with it.'], trade: ['Floating market', 'The merchant has these today.'], curse: ['Cursed island', 'You pay for the rest of this voyage.'] });
const ISLE = all({ yard: 'Shipyard', skull: 'Ghost ship', witch: 'Tide witch', leviathan: 'Leviathan', face: 'The storm', shards: 'Shard island', merchant: 'Merchant', cursed: 'Cursed island', light: 'Lighthouse' });
const CAUSE = all({ storm: 'Lost to the storm', longboats: 'Lost to longboats', tentacles: 'Dragged under by tentacles', rocks: 'Lost on the rocks', galleons: 'Lost to a ghost galleon', ghost: 'Lost to the ghost ship', rammers: 'Split by a rammer', pack: 'Torn apart by a pack', serpents: 'Crushed by a sea serpent', witch: 'Lost to the tide witch', leviathan: 'Swallowed by the leviathan', face: 'Lost in the eye of the storm' });
const mended = e => e.amount ? tr('Hull repaired, {0}', Math.round(e.amount)) : tr('Your hull is whole');
const INK = 260;                                                            // ms in which the entry chosen dries and the others are struck out
const WAIT = 400, LOW = 30, BLOW = 1.5;                                     // ms before a panel listens; hull that counts as low; hull lost at once that flashes (the storm takes it little by little)

const CSS = `
#vs{inset:0;bottom:calc(0px - var(--gap));z-index:4;pointer-events:none;--bad:#ff5a36;--magic:#5cf2a5;--shard:#bba2ff;color:var(--bone);touch-action:none;-webkit-touch-callout:none}
#vs svg{display:block}#vs .pic{fill:currentColor}
#vs button{pointer-events:auto;touch-action:manipulation}
#vs .curtain{position:absolute;inset:0;z-index:5;display:grid;place-content:center;justify-items:center;gap:22px;background:radial-gradient(120% 70% at 50% 100%,#12333a,#050d12 75%);pointer-events:auto}#vs .curtain[hidden]{display:none}
#vs .curtain .page{min-width:300px}#vs .curtain b{display:block;font:400 var(--t-xxl)/1 var(--old)}#vs .curtain p{margin:6px 0 0;font:inherit;font-size:var(--t-text);color:var(--soft)}#vs .curtain svg{height:34px;margin:0 0 14px;fill:var(--ink)}
#vs .edge{position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 60px 14px #ff5a36}
#vs.wet .edge.on{opacity:.55}

/* instruments: the hull as a section with the water that has come in, and round it what is still missing to the next level; the way to the goal, pause; below them speed, wind and shards */
#vs .top{position:absolute;left:calc(var(--g) + var(--sl));right:calc(var(--g) + var(--sr));top:calc(var(--g) + var(--st));display:grid;grid-template-columns:auto minmax(0,560px) auto;justify-content:space-between;gap:6px 10px;align-items:start}
#vs .hull{position:relative;width:88px;height:88px;grid-row:1/3}
#vs .ring{position:absolute;inset:0;width:100%;height:100%;fill:none;transform:rotate(-90deg)}#vs .ring .bed{stroke:#ecdfbf26}#vs .ring .arc{stroke:var(--bone);stroke-dasharray:100}
#vs .hull .ring{transform:none}#vs .hull .ring .arc{transform:rotate(-90deg);transform-origin:50% 50%;stroke:var(--shard)}
#vs .hull .side{fill:none;stroke:var(--bone);stroke-width:3;stroke-linejoin:bevel}#vs .hull .water{fill:#2f7f8c;transition:transform .3s}#vs .low .water{fill:#c93a1c}#vs .low .side{stroke:#ff8a6b}
#vs .hull .val{position:absolute;inset:0;margin:0;display:grid;place-content:center;justify-items:center;padding-top:10px}#vs .hull b{font:400 var(--t-m)/.9 var(--old);text-shadow:0 0 3px #0b1519,0 0 3px #0b1519,0 0 5px #0b1519}
#vs .hull .warn{display:none;position:absolute;left:50%;top:9px;margin-left:-9px;width:18px;height:18px}#vs .low .warn{display:block;color:var(--bad)}
#vs .line{position:relative;height:50px;width:100%}
#vs .track{position:absolute;left:10px;right:14px;top:21px;height:4px;background:#ecdfbf40}
#vs .foul{position:absolute;left:-10px;top:-4px;height:12px;background:repeating-linear-gradient(115deg,var(--bad) 0 4px,transparent 4px 7px)}
#vs .track div{position:absolute;top:0;width:0}
#vs .track svg{position:absolute;width:22px;height:22px;left:-11px;top:-23px;overflow:visible}
#vs .track .ship svg{width:26px;height:26px;left:-13px;top:-26px}#vs .track .ship path{stroke:#0d191e;stroke-width:2;paint-order:stroke}
#vs .track .ship::after{content:"";position:absolute;left:-5px;top:-3px;width:10px;height:10px;background:var(--bone);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
#vs .track .front{color:var(--bad)}#vs.wet .front svg{visibility:hidden}#vs .track .front::after{content:"";position:absolute;left:0;top:-5px;border:7px solid transparent;border-left:8px solid var(--bad);border-right:0}
#vs .track .goal svg{left:-7px;top:-22px;color:var(--brass)}
#vs .foe{display:none;position:absolute;inset:-9px;padding:4px 14px;flex-direction:column;justify-content:center;gap:4px;font:400 var(--t-s)/22px var(--old)}#vs .foe .gauge{height:8px;background:#ecdfbf26;overflow:hidden}#vs .foe .gauge i{display:block;height:100%;background:var(--bad);transform-origin:0 0}#vs.boss .foe{display:flex}#vs.boss .track{display:none}
#vs .halt .pic{width:26px;height:26px;margin:auto}
#vs .low3{grid-column:2/4;display:flex;gap:6px}#vs .low3>*{display:flex;gap:6px}#vs .dials{flex:3}#vs .grow{flex:1}
#vs .low3 p{flex:1;margin:0;height:36px;border-width:6px;display:flex;align-items:center;justify-content:center;gap:5px;font-size:var(--t-text);font-weight:700;white-space:nowrap;font-variant-numeric:lining-nums tabular-nums}#vs .low3 svg{width:19px;height:19px;flex:none}#vs .grow svg{color:var(--shard)}
#vs .in{position:absolute;left:0;top:calc(100% + 12px);margin:0;display:none;gap:6px;align-items:center;padding:3px 12px 3px 8px;background:#a3270a;color:#fff;font-size:var(--t-note);font-weight:700;white-space:nowrap;clip-path:polygon(0 0,100% 0,calc(100% - 8px) 50%,100% 100%,0 100%)}#vs .in svg{width:19px;height:19px}#vs.wet .in{display:flex}
#vs .news{position:absolute;left:50%;top:0;transform:translateX(-50%);padding:0 12px;font:400 var(--t-m)/1.2 var(--old);white-space:nowrap;opacity:0;transition:opacity .25s}#vs .news.on{opacity:1}

/* skills and dodge */
#vs .pad{position:absolute;right:calc(var(--g) + var(--sr));bottom:calc(var(--g) + var(--sb) + var(--gap));width:162px;height:162px}
#vs .pad button{position:absolute;width:70px;height:70px;padding:0;touch-action:none;color:#d6dcd0}
#vs .pad .s0{right:92px;bottom:0}#vs .pad .s1{right:0;bottom:92px}#vs .pad .d{right:0;bottom:0;width:80px;height:80px}
#vs .pad .disc{position:relative;display:block;width:100%;height:100%;border-radius:50%}
#vs .pad .press{transform:scale(.94)}
#vs .pad .dial{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke-width:5}
#vs .pad .dial .bed{stroke:#ffffff24;stroke-dasharray:3 5}#vs .pad .dial .arc{stroke:#cfe0e2;stroke-dasharray:100}
#vs .pad .dial .pips{stroke:none;fill:var(--magic);display:none}
#vs .pad .pic{position:absolute;left:31%;top:14%;width:38%;height:38%;opacity:.7}
#vs .pad b{position:absolute;left:0;right:0;bottom:13%;font:400 var(--t-m)/1 var(--old)}
#vs .pad .ready{color:var(--magic);background:radial-gradient(circle at 50% 44%,#14523d,#08201c 70%) padding-box,var(--rim) border-box}#vs .pad .ready .pic{left:21%;top:21%;width:58%;height:58%;opacity:1;filter:drop-shadow(0 0 5px #5cf2a59c)}
#vs .pad .ready .arc{stroke:var(--magic)}#vs .pad .ready .pips{display:block}
#vs .pad .none{opacity:.72}#vs .pad .none .disc{outline:2px dashed #ecdfbf5c;outline-offset:-9px}#vs .pad .none .dial,#vs .pad .none .pic,#vs .pad .none b{display:none}#vs .pad .none{background:#0b1519b3 padding-box,var(--rim) border-box}
#vs .pad kbd{position:absolute;left:-10px;top:-8px;height:24px;min-width:24px;padding:0 5px;margin:0;font-size:var(--t-note);background:var(--brass);color:#1d120a;border:0;display:none}#vs .pad .d kbd{left:50%;top:auto;bottom:-12px;transform:translateX(-50%)}
#vs .opt kbd{display:none}
@media(hover:hover) and (pointer:fine){#vs .pad kbd,#vs .opt kbd{display:inline-grid}}
@media(max-width:350px){#vs .pad{height:246px;width:80px}#vs .pad .s0{right:5px;bottom:176px}#vs .pad .s1{right:5px;bottom:93px}#vs .low3 p{gap:3px;font-size:var(--t-note)}#vs .low3 svg{width:17px;height:17px}}
@media(min-width:641px){#vs .low3{grid-column:2}}
#vs .mark{position:absolute;left:-31px;top:-31px;width:62px;height:62px;border-width:3px;display:grid;place-content:center;justify-items:center;font-size:var(--t-note);line-height:15px;font-weight:700;font-variant-numeric:lining-nums tabular-nums;white-space:nowrap}
#vs .mark{transition:opacity .2s}#vs .mark.faint{opacity:.35}#vs .mark .pic{width:26px;height:26px}
#vs .mark i{position:absolute;inset:-3px}#vs .mark i::after{content:"";position:absolute;left:calc(100% + 1px);top:50%;margin-top:-10px;width:13px;height:20px;background:#e6c988;clip-path:polygon(0 0,100% 50%,0 100%,30% 50%)}

/* pages: three torn ones to choose from, one for the end of a voyage */
#vs .veil{position:absolute;inset:0;display:grid;place-items:center;padding:calc(12px + var(--st)) calc(12px + var(--sr)) calc(12px + var(--sb) + var(--gap)) calc(12px + var(--sl));background:#03090da6;pointer-events:auto;overflow:auto}
#vs .panel{width:100%;max-width:430px;outline:none;animation:vs-wait ${WAIT}ms steps(1)}
@keyframes vs-wait{from{opacity:.55}to{opacity:1}}
#vs .panel h2{margin:0;text-wrap:balance;font:400 var(--t-xxl)/.95 var(--old)}#vs .panel>p{margin:8px 0 14px;font-size:var(--t-text)}
#vs .choice{max-width:470px}#vs .page.panel{--focus:#2a1e17;transform:rotate(-.4deg)}#vs .choice>*>p{margin:4px 0 12px;color:var(--soft)}
#vs .opt{position:relative;display:grid;grid-template-columns:32px 1fr auto auto;gap:0 12px;align-items:center;width:100%;min-height:92px;padding:10px 4px 10px 0;line-height:1.25;text-align:left;border-top:2px solid var(--line);color:var(--soft)}
#vs .opt:not(.keep){align-content:center}#vs .opt>svg{grid-row:1/3}#vs .opt:not(.keep)>span{display:contents}#vs .opt:not(.keep) small{grid-area:2/2/3/-1}#vs .opt kbd{grid-area:1/4}#vs .opt.keep kbd{grid-area:1/3}#vs .opt.keep em{display:none}#vs .opt svg{width:32px;height:32px}#vs .opt b{display:block;font:400 var(--t-l)/1 var(--old)}#vs .opt small{display:block;margin-top:4px;font-size:var(--t-text);font-weight:400;line-height:1.2;text-wrap:pretty}
#vs .opt em{display:flex;align-items:center;gap:4px;font:400 var(--t-m)/1 var(--old);color:#5b3494}#vs .opt em svg{width:22px;height:22px}#vs .opt em.word{white-space:nowrap;font:700 var(--t-note)/1 var(--plain)}#vs .opt:disabled{cursor:default}#vs .opt:disabled>svg{opacity:.4}#vs .opt em{flex-wrap:wrap;justify-content:flex-end}#vs .opt em i{font:var(--t-note)/1.1 var(--plain);text-align:right;color:var(--soft)}
#vs .opt.keep{min-height:56px;grid-template-columns:32px 1fr auto}#vs .keep b{font-size:var(--t-m)}#vs .keep svg{width:24px;height:24px}#vs .keep small{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
/* what was chosen is written in full ink, the rest is struck out */
#vs .opt.ink{color:#160c06}#vs .opt.out :is(b,small){text-decoration:line-through 2px}#vs .opt.out{opacity:.7}
#vs .end>p{color:var(--soft)}
/* the last page of a ship that sank stood in water */
#vs .lost::after{content:"";position:absolute;inset:auto -22px -22px calc(6px - var(--l,34px));height:36%;transform:rotate(.4deg);transform-origin:50% 0;z-index:-1;pointer-events:none;background:var(--wet) 0 0/100% 100% no-repeat}
#vs .way{display:block;width:100%;height:auto;margin:4px 0 2px}#vs .way .shore{fill:none;stroke:var(--line);stroke-width:1.500}#vs .way .foulsea{stroke:#8c3a22;stroke-width:1.300;opacity:.55}#vs .way .went{fill:none;stroke:var(--ink);stroke-width:2.600;stroke-linejoin:bevel}#vs .way .mark{fill:none;stroke:var(--ink);stroke-width:2.200}
#vs .lost .gone{text-decoration:line-through 2px}#vs .end .haul{display:flex;align-items:center;gap:6px;margin:4px 0 8px;font:400 var(--t-m)/1 var(--old);color:#5b3494}#vs .haul svg{width:22px;height:22px}
#vs .tale{margin:0 0 14px;font-size:var(--t-text);line-height:1.3;font-style:italic;text-wrap:pretty}#vs .tale.first{font-style:normal;font-size:var(--t-text)}
#vs .go{display:grid;grid-template-columns:1fr 1fr;gap:6px 18px;align-items:start}#vs .go button:not(.main){padding-top:12px;align-self:start}#vs .lost .go button:not(.main) small{color:var(--ink)}#vs .end>p{text-wrap:pretty}#vs .go button{min-height:56px;padding:0;text-align:left;font:400 var(--t-m)/1 var(--old)}#vs .go .main{padding:0 10px;grid-column:1/-1;min-height:68px;font-size:var(--t-l)}#vs .go small{display:block;font:400 var(--t-note)/1.2 var(--plain);color:var(--soft)}#vs .go .main small{color:#dccba2}
#vs .go .fork{grid-column:1/-1;margin:0;font:400 var(--t-m)/1 var(--old);color:var(--ink)}#vs .go .route{position:relative;padding:8px 0 8px 46px;border-top:2px solid var(--line)}#vs .route svg{position:absolute;left:0;top:12px;width:36px;height:36px;fill:currentColor}#vs .way .ahead{fill:none;stroke:var(--ink);stroke-width:2;opacity:.42}#vs .way .aim{fill:var(--ink)}#vs .ways>p:not(.haul,.tale){display:none}#vs .ways .way{margin-top:0}#vs .ways .go button:not(.route){font-size:var(--t-s)}
@media(max-width:430px){#vs .ways .tale{margin-bottom:8px;line-height:1.24}#vs .ways>p{margin-bottom:8px}#vs .ways .go{gap:4px 14px}#vs .ways .go{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}#vs .ways .go .route{padding-left:38px;font-size:var(--t-s)}#vs .ways .route svg{width:32px;height:32px}}
@media(max-height:700px){#vs .ways>.way{display:none}#vs .ways .haul{margin:0 0 4px}#vs .ways .tale{line-height:1.18}#vs .ways .go .route{padding:6px 0 0 38px;font-size:var(--t-s)}#vs .ways .route svg{width:30px;height:30px}#vs .ways .go{gap:4px 14px}}
@media(hover:hover){#vs .opt:not(:disabled):hover{color:var(--ink);background:var(--hover)}#vs .go button:not(.main):hover{background:var(--hover)}#vs .halt:hover{filter:brightness(1.3)}}
@media(max-height:700px){#vs .opt{min-height:80px}}
@media(max-width:350px){#vs .opt{grid-template-columns:26px 1fr auto auto;gap:0 8px}#vs .opt svg{width:26px;height:26px}#vs .opt small{font-size:var(--t-note)}#vs .opt b{font-size:var(--t-m)}#vs .panel h2{font-size:var(--t-l)}#vs .choice>*>p{margin:2px 0 6px;font-size:var(--t-note)}}
@media(max-height:700px) and (min-height:481px){#vs .end h2{font-size:var(--t-l)}#vs .tale{margin-bottom:8px;font-size:var(--t-text);line-height:1.22}#vs .tale.first{font-size:var(--t-note)}#vs .go .main{min-height:58px}#vs .go button{min-height:50px}}
@media(max-height:600px) and (max-width:430px){#vs .ways h2{font-size:var(--t-l);line-height:1}#vs .ways .fork{font-size:var(--t-s)}#vs .ways .route small,#vs .ways .go small{display:none}#vs .ways .tale{font-size:var(--t-note)}#vs .ways .go button{min-height:46px;padding-top:2px;padding-bottom:2px}}
@media(max-height:480px){#vs .low3{max-width:340px}#vs .hull{width:80px;height:80px}#vs .panel h2{font-size:var(--t-xl)}#vs .panel>p{margin:2px 0 8px}#vs .choice{max-width:760px;display:grid;grid-template-columns:190px 1fr;gap:0 22px;align-items:start}#vs .opt{min-height:60px;padding:5px 4px 5px 0}#vs .opt:first-child{border-top:0}#vs .opt b{font-size:var(--t-m)}#vs .opt small{margin-top:1px;font-size:var(--t-note)}#vs .opt.keep{min-height:46px}#vs .end{max-width:600px}#vs .way{height:52px}#vs .tale{margin-bottom:6px;font-size:var(--t-note);line-height:1.2}#vs .go{grid-template-columns:repeat(3,1fr);gap:18px}#vs .go .main{grid-column:auto;min-height:52px;font-size:var(--t-m)}#vs .go button{min-height:48px;font-size:var(--t-s)}#vs .ways .go{grid-template-columns:1.5fr 1.1fr 1fr 1fr;gap:4px 14px}#vs .ways .go button{padding-top:8px}}
`;

// strokes counted in fives, the fifth across the other four: 44 wide each, 30 high
const tally = n => { let d = ''; for (let i = 0; i < n; i++) { const g = Math.floor(i / 5) * 44, k = i % 5, a = (i * 7 % 5) - 2; d += k < 4 ? `M${g + 5 + k * 8} ${3 + a / 2}l4-2 ${a / 3} 25-3.500 2z` : `M${g} ${21 + a / 2}l36-15 1.500 3.500L${g + 2} ${25 + a / 2}z`; } return d; };
const el = (tag, cls, into, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; into?.append(e); return e; };
const sv = (tag, at, into) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); into?.append(e); return e; };
const pic = (d, into) => sv('path', { d }, sv('svg', { viewBox: '0 0 24 24', class: 'pic', 'aria-hidden': 'true' }, into));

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

  // while a route rises: the log turned to a new page, with one stroke for every voyage
  const curtain = el('div', 'curtain', root), leaf = el('div', 'page', curtain), count = sv('svg', { 'aria-hidden': 'true' }, leaf), strokes = sv('path', {}, count), nth = el('b', '', leaf), lastOne = el('p', '', leaf); curtain.setAttribute('role', 'status'); curtain.hidden = true;
  const wetEdge = el('div', 'edge on', root), flash = el('div', 'edge', root); wetEdge.ariaHidden = flash.ariaHidden = 'true';

  // top: hull, the line, pause
  const ring = (into, r, w) => { const g = sv('svg', { viewBox: '0 0 64 64', class: 'ring', 'aria-hidden': 'true' }, into); sv('circle', { class: 'bed', cx: 32, cy: 32, r, 'stroke-width': w }, g); return sv('circle', { class: 'arc', cx: 32, cy: 32, r, 'stroke-width': w, pathLength: 100 }, g); };
  const top = el('div', 'top', root), hull = el('div', 'hull coin', top), xpBar = ring(hull, 29, 3), row = el('p', 'val', hull);
  const cut = xpBar.parentNode; { const c = sv('clipPath', { id: 'vs-hull' }, cut), d = 'M13 24C14 40 22 50 32 51.500 42 50 50 40 51 24z'; sv('path', { d }, c); } const wetIn = sv('g', { 'clip-path': 'url(#vs-hull)' }, cut), water = sv('rect', { class: 'water', x: 8, y: 52, width: 48, height: 30 }, wetIn); sv('path', { class: 'side', d: 'M9 23H55M13 24C14 40 22 50 32 51.500 42 50 50 40 51 24' }, cut);
  pic(ICON.warn, hull).parentNode.classList.add('warn'); const hullNum = el('b', '', row); hull.setAttribute('role', 'img');
  const wetSign = el('p', 'in', hull); pic(ICON.storm, wetSign); el('span', '', wetSign, tr('In the storm'));
  const line = el('div', 'line plate', top), track = el('div', 'track', line); line.setAttribute('role', 'img');
  const foul = el('i', 'foul', track), goal = el('div', 'goal', track), front = el('div', 'front', track), ship = el('div', 'ship', track);
  const foe = el('div', 'foe', line), foeName = el('span', '', foe); const foeBar = el('i', '', el('div', 'gauge', foe));
  goal.style.left = '100%'; pic(ICON.flag, goal); pic(ICON.storm, front); const own = pic(ICON.boat, ship);
  const halt = el('button', 'halt coin', top); pic(ICON.pause, halt); onPress(halt, () => hooks.pause()); halt.ariaLabel = tr('Pause');
  const under = el('div', 'low3', top), dials = el('div', 'dials', under), speed = el('p', 'plate', dials), breeze = el('p', 'plate', dials); for (const [e, d, t] of [[speed, ICON.knots, tr('Speed')], [breeze, ICON.vane, tr('Wind')]]) { e.setAttribute('role', 'img'); e.ariaLabel = t; pic(d, e); }
  const speedNum = el('span', '', speed), breezeNum = el('span', '', breeze), vane = breeze.querySelector('path');
  const grow = el('div', 'grow', under), sh = el('p', 'plate sh', grow); pic(ICON.shards, sh); sh.setAttribute('role', 'img'); const shNum = el('span', '', sh);
  const news = el('div', 'news plate', root); news.setAttribute('role', 'status'); let newsAt = 0;
  function tell(text) { news.textContent = text; news.style.top = Math.round(top.getBoundingClientRect().bottom - root.getBoundingClientRect().top + 10) + 'px'; news.classList.add('on'); clearTimeout(newsAt); newsAt = setTimeout(() => news.classList.remove('on'), 2200); }

  // spells and dodge
  const pad = el('div', 'pad', root);
  function button(cls, key, f) {
    const b = el('button', cls + ' coin', pad), disc = el('span', 'disc', b), dial = sv('svg', { viewBox: '0 0 64 64', class: 'dial', 'aria-hidden': 'true' }, disc);
    sv('circle', { class: 'bed', cx: 32, cy: 32, r: 28 }, dial); const arc = sv('circle', { class: 'arc', cx: 32, cy: 32, r: 28, pathLength: 100, transform: 'rotate(-90 32 32)' }, dial);
    sv('path', { class: 'pips', d: 'M32 0l5 7-5 7-5-7zM32 50l5 7-5 7-5-7zM0 32l7-5 7 5-7 5zM50 32l7-5 7 5-7 5z' }, dial);      // four points round the rim: ready
    const icon = pic('', disc), num = el('b', '', disc); el('kbd', '', b, key).ariaHidden = 'true'; onPress(b, f);
    return { b, arc, icon, num, id: '', full: -1, secs: -1, ready: null };
  }
  const slots = [button('s0', 'J', () => press(0)), button('s1', 'K', () => press(1))], gust = button('d', tr('Space'), jump);
  gust.icon.setAttribute('d', ICON.gust); gust.b.ariaLabel = tr('Dodge');
  function fill(s, cool, max) {
    const left = cool > 0 ? Math.min(100, Math.ceil(cool / max * 100)) : 0, secs = cool > 0 ? Math.ceil(cool) : 0, ready = left === 0;
    if (left !== s.full) { s.full = left; s.arc.style.strokeDashoffset = left; }
    if (secs !== s.secs) { s.secs = secs; s.num.textContent = secs || ''; }
    if (ready !== s.ready) { s.ready = ready; s.b.classList.toggle('ready', ready); s.b.ariaDisabled = String(!ready); }
  }

  // arrows to islands out of view
  const NONE = [], marks = [], area = { l: 0, r: 0, t: 0, b: 0, helm: 0, helmTop: 0, pad: 0, padTop: 0 };         // b is lower between the helm and the buttons than above them
  function mark() { const e = el('div', 'mark coin', root), m = { e, tip: el('i', '', e), icon: pic('', e), num: el('span', '', e), id: '', x: -1, y: -1, a: -1, metres: -1, on: false, over: false }; e.setAttribute('role', 'img'); e.hidden = true; root.insertBefore(e, pad); marks.push(m); return m; }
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
      const S = points.ships || NONE; for (const s of S) { const r = s.r + 31; if (Math.abs(s.x - x) >= r || Math.abs(s.y - y) >= r) continue; if (side) { const to = Math.round(y < s.y ? s.y - r : s.y + r); if (to >= area.t && to <= floor(x)) y = to; } else { const to = Math.round(x < s.x ? s.x - r : s.x + r); if (to >= area.l && to <= area.r) x = to; } }      // beside a ship, not on it
      for (let j = 0; j < i; j++) { const o = marks[j]; if (!o.on || Math.abs(o.x - x) >= 68 || Math.abs(o.y - y) >= 68) continue; const up = o.y - 68, down = o.y + 68; if (side && down <= floor(x)) y = down; else if (side && up >= area.t) y = up; else { x = o.x + (o.x > cx ? -68 : 68); y = Math.min(y, floor(x)); } }
      let over = false; for (const s of S) if (Math.abs(s.x - x) < s.r + 30 && Math.abs(s.y - y) < s.r + 30) over = true; if (over !== m.over) { m.over = over; m.e.classList.toggle('faint', over); }      // where there is no room, faint
      const a = Math.round(Math.atan2(dy, dx) * 180 / Math.PI), metres = Math.max(5, Math.round(p.metres / 5) * 5);
      if (p.id !== m.id) { m.id = p.id; m.icon.setAttribute('d', ICON[p.kind] || ICON.yard); m.e.ariaLabel = ISLE[p.kind] || tr('Island'); }
      if (x !== m.x || y !== m.y) { m.x = x; m.y = y; m.e.style.transform = `translate(${x}px,${y}px)`; }
      if (a !== m.a) { m.a = a; m.tip.style.transform = `rotate(${a}deg)`; }
      if (metres !== m.metres) { m.metres = metres; m.num.textContent = metres + ' m'; }
    }
  }

  // panels for the choice and the end, made when they open
  let veil = null, opts = [], shownOffer = null;
  function panel(name, label) { veil = el('div', 'veil', root); const p = el('section', name + ' panel', veil); p.setAttribute('role', 'dialog'); p.ariaModal = 'true'; p.ariaLabel = label; p.tabIndex = -1; openAt = performance.now(); answered = false; return p; }
  function shut() { veil?.remove(); veil = null; opts = []; }
  // the entry chosen dries before the page is turned
  function choose(v) {
    if (!awake()) return; answered = true; const mine = veil, swap = shownOffer?.kind === 'replace' && v !== 'keep';
    for (const b of veil.querySelectorAll('.opt')) { const me = b.v === v; if (swap) b.classList.toggle('out', me); else b.classList.add(me ? 'ink' : 'out'); }
    setTimeout(() => { if (veil === mine) next.pick = v; }, INK);
  }
  function offer(run) {
    const o = shownOffer = run.offer, [head, line] = TITLE[o.kind], title = head || tr('Level {0}', run.level - run.due), p = panel('choice page', title), lead = el('div', '', p);
    el('h2', '', lead, title); el('p', '', lead, o.kind === 'replace' ? line.replace('{0}', () => CARD[o.id][1]) : line || tr('Voyage {0}, {1} m out.', hooks.nth?.() ?? 1, nr(Math.max(0, Math.round(run.along)))));
    const list = el('div', 'opts', p), add = (icon, name, text, v, price, off) => {
      const b = el('button', v === 'keep' ? 'opt keep' : 'opt', list), n = opts.length + 1; pic(icon, b); const s = el('span', '', b); el('b', '', s, name); el('small', '', s, text); b.v = v;
      const e = el('em', typeof price === 'string' ? 'word' : '', b); if (price) { if (typeof price === 'number') { pic(ICON.shards, e); e.setAttribute('role', 'img'); e.ariaLabel = many(price, '{0} shard', '{0} shards'); } e.append(String(price)); if (off) el('i', '', e, tr('{0} short', price - run.shards)); } el('kbd', '', b, n);
      onPress(b, () => { if (!off) choose(v); }); b.disabled = !!off; opts.push(off ? null : v);
    };
    o.cards.forEach((id, i) => { const [icon, name, text] = CARD[id], had = run.up[id];
      if (o.kind === 'trade') add(ICON[icon], name, text, i, TRADES[id], run.shards < TRADES[id]);
      else add(ICON[icon], name, text, i, o.kind === 'replace' ? '' : isSkill(id) ? tr('New skill') : had ? tr('Again|card') : ''); });
    if (o.kind === 'replace') add(ICON.keep, tr('Keep both'), tr('Back to the page before.'), 'keep'); else if (o.kind !== 'level') add(ICON.keep, tr('Sail on'), tr('Take nothing.'), 'keep');
    p.focus({ preventScroll: true });
  }
  // the way she went, as it would be pricked on a chart: from the start on the left to the flag, with the storm's reach behind her
  // on: routes this voyage opened. Their lines run on from her flag, still faint
  function chartOf(run, won, on = []) {
    const w = on.length ? 190 : 282, X = a => 8 + Math.min(1, Math.max(0, a / ROUTE.length)) * w, Y = x => 34 + Math.max(-26, Math.min(26, x * .16)), g = sv('svg', { class: 'way', viewBox: '0 0 304 66', preserveAspectRatio: 'xMinYMid meet', 'aria-hidden': 'true' }), k = run.track || [], end = [run.along, k.length ? run.ship.x - ROUTE.start.x : 0];
    sv('path', { class: 'shore', d: `M8 6V62M${8 + w} 6V62` }, g); let d = ''; for (let x = 8; x < X(run.storm) - 3; x += 6) d += `M${x} 62L${Math.min(x + 9, X(run.storm)).toFixed(1)} 6`; if (d) sv('path', { class: 'foulsea', d }, g);
    const pts = [[0, 0], ...k, run.boss ? [ROUTE.length, k.at(-1)?.[1] || 0] : end], at = p => `${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`; sv('path', { class: 'went', d: 'M' + pts.map(at).join('L') }, g);
    for (const p of k) if (p[2]) sv('path', { class: 'mark', d: `M${at(p)}m-5 0l5-5 5 5-5 5z` }, g);
    const e = pts.at(-1), [x, y] = [X(e[0]), Y(e[1])]; sv('path', { class: 'mark', d: won ? `M${x} ${y}V${y - 22}l-12 5 12 5` : `M${x - 6} ${y - 6}l12 12m0-12l-12 12` }, g);
    on.forEach((id, i) => { const Q = on.length > 1 ? 15 + i * 36 : y; sv('path', { class: 'ahead', d: `M${x + 5} ${y}C${x + 34} ${y} ${x + 34} ${Q} 268 ${Q}` }, g); sv('path', { class: 'aim', d: ICON[ROUTES[id][0]] || ICON.skull, transform: `translate(271 ${Q - 14}) scale(1.2)` }, g); }); return g;
  }
  const tale0 = run => run.boss?.kind || 'ghost';
  function end(run) {
    const won = run.phase === 'won', title = (won ? BOSS[tale0(run)][1] : CAUSE[run.cause]) || tr('Lost at sea'), p = panel(won ? 'end page' : 'end page lost', title), tale = hooks.end?.(run), n = Object.values(run.sunk).reduce((a, b) => a + b, 0), l = run.visited.length, s = Math.floor(run.t); el('h2', '', p, title);
    el('p', '', p, tr('Voyage {0}. Afloat for {1} min {2} s. {3} sunk, {4}.', tale?.n ?? 1, Math.floor(s / 60), s % 60, n, l ? many(l, '{0} island', '{0} islands') : tr('no islands')).replace(/(\d) (?=\D)/g, '$1\u00a0')); p.append(chartOf(run, won, won ? tale?.opened : []));
    if (run.shards) { const e = el('p', 'haul', p); pic(ICON.shards, e); el('span', won ? '' : 'gone', e, won ? many(run.shards, '{0} shard landed', '{0} shards landed') : many(run.shards, '{0} shard aboard', '{0} shards aboard')); }
    if (tale) { if (tale.first) el('p', 'tale first', p, FIRST[tale.boss]); else el('p', 'tale', p, tale.line); }
    const go = el('div', 'go', p), act = f => () => { if (awake()) { answered = true; f(); } }, a = tale?.aim, buys = a && !a.short;
    const add = (name, small, f, main) => { const b = el('button', main ? 'main' : '', go, name); if (small) el('small', '', b, small); onPress(b, act(f)); };
    const dock = [tr('Harbour'), !a ? '' : buys ? many(tale.total, '{0} shard to spend', '{0} shards to spend') : many(a.short, '{0} shard short of {1}', '{0} shards short of {1}', WISH[a.id]), () => hooks.dock?.()];
    // a win that opened a route asks at once which way to go on
    const on = won && tale?.opened?.length ? tale.opened : [], again = main => add(tr('Again'), tale?.ways > 1 ? ROUTES[tale.route][1] : '', () => hooks.again(), main);
    if (on.length) { p.classList.add('ways'); el('p', 'fork', go, on.length > 1 ? tr('Two more ways are open') : tr('The last way is open')); on.forEach(id => { add(ROUTES[id][1], BOSS[LAST[id].boss][0], () => hooks.again(id)); const b = go.lastChild; b.className = 'route'; pic(ICON[ROUTES[id][0]] || ICON.skull, b); }); add(...dock); }
    else if (won && buys) { add(...dock, true); again(); } else { again(true); add(...dock); } add(tr('Main menu'), '', () => hooks.leave()); p.focus({ preventScroll: true });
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
    wait(on, n, line, where) { curtain.hidden = !on; if (!on) return; const k = Math.min(n, 40); strokes.setAttribute('d', tally(k)); const w = Math.ceil(k / 5) * 44; count.setAttribute('viewBox', `0 0 ${w} 30`); count.style.maxWidth = '100%'; nth.textContent = tr('Voyage {0}', n) + (where ? `. ${ROUTES[where][1]}` : ''); lastOne.textContent = line; },
    // short news of what was found or gained
    event(e) {
      if (e.type === 'shards') tell(many(e.amount, '{0} shard', '{0} shards')); else if (e.type === 'repair') tell(mended(e)); else if (e.type === 'light') tell(e.amount >= 1 ? tr('Storm driven back {0} m', Math.round(e.amount)) : tr('The light holds the storm back')); else if (e.type === 'boss') tell(BOSS[e.kind || 'ghost'][0]);
      else if (e.type === 'loot') tell(e.kind === 'crate' ? many(e.amount, '{0} shard', '{0} shards') : e.kind === 'barrel' ? mended(e) : tr('Skills ready sooner'));
    },
    input() { out.dodge = next.dodge; out.pick = next.pick; out.cast = casts.length ? casts.shift() : -1; next.dodge = 0; next.pick = null; return out; },
    draw(run, dt, points, read) {
      if (!shown) return;
      if (run !== last) { last = run; was = run.hull; phase = ''; own.setAttribute('d', ICON[run.craft] || ICON.boat); }
      if (run.phase !== phase) { phase = run.phase; shut(); clear(); shownOffer = null; if (phase === 'choosing') offer(run); else if (phase === 'won' || phase === 'sunk') end(run); }
      if (phase === 'choosing' && run.offer && run.offer !== shownOffer) { shut(); clear(); offer(run); }
      const halted = dt === 0 && phase === 'sailing';
      if (halted !== paused) { paused = halted; if (halted) clear(); }        // the page has the pause menu
      if (was - run.hull >= BLOW) hurtFlash(); was = run.hull;

      const h = Math.ceil(run.hull), bar = Math.round(run.hull / run.hullMax * 100), l = h <= LOW;
      if (h !== nHull) { nHull = h; hullNum.textContent = h; hull.ariaLabel = tr('Hull {0}, level {1}', h, run.level); }
      if (bar !== nBar) { nBar = bar; water.style.transform = `translateY(${(bar - 100) * .28}px)`; }
      if (l !== low) { low = l; hull.classList.toggle('low', l); }
      if (run.inStorm !== wet) { wet = run.inStorm; root.classList.toggle('wet', wet); }

      const xp = Math.round(run.xp / levelNeed(run.level) * 100), b = run.boss ? Math.round(Math.max(0, run.boss.hp) / run.boss.most * 200) : -1;
      if (run.level !== nLv) { nLv = run.level; hull.ariaLabel = tr('Hull {0}, level {1}', h, nLv); } if (xp !== nXp) { nXp = xp; xpBar.style.strokeDashoffset = 100 - xp; }
      if (run.shards !== nSh) { nSh = run.shards; shNum.textContent = nSh; sh.ariaLabel = many(nSh, '{0} shard', '{0} shards'); }
      if (!!run.boss !== isBoss) { isBoss = !!run.boss; root.classList.toggle('boss', isBoss); if (isBoss) foeName.textContent = BOSS[run.boss.kind || 'ghost'][0]; } if (b >= 0 && b !== nFoe) { nFoe = b; foeBar.style.transform = `scaleX(${b / 200})`; line.ariaLabel = tr('{0}, {1}% left', BOSS[run.boss.kind || 'ghost'][0], Math.round(b / 2)); nSay = -1; }
      const at = Math.round(Math.min(1, Math.max(0, run.along / ROUTE.length)) * 1000), st = Math.round(Math.min(1, Math.max(0, run.storm / ROUTE.length)) * 1000);
      if (at !== nShip) { nShip = at; ship.style.left = at / 10 + '%'; }
      if (st !== nStorm) { nStorm = st; front.style.left = st / 10 + '%'; foul.style.width = `calc(${st / 10}% + 10px)`; }
      const say = Math.floor(at / 100) * 11 + Math.floor(st / 100); if (say !== nSay && !run.boss) { nSay = say; line.ariaLabel = tr('Way to the goal: ship {0}%, storm {1}%', Math.floor(at / 100) * 10, Math.floor(st / 100) * 10); }

      if (read) {
        const k = Math.round(read.knots), w = Math.round(read.wind), a = Math.round(read.turn);
        if (k !== nKn) { nKn = k; speedNum.textContent = k + ' kn'; }
        if (w !== nWind || read.from !== nFrom) { nWind = w; nFrom = read.from; breezeNum.textContent = `${w} kn ${read.from}`; }
        if (a !== nTurn) { nTurn = a; vane.setAttribute('transform', `rotate(${a} 12 12)`); }
      }
      for (let i = 0; i < 2; i++) { const s = slots[i], q = run.spells[i]; const id = q ? q.id : ''; if (id !== s.id || s.id === '' && s.ready === null) { s.id = id; s.icon.setAttribute('d', ICON[id || 'none']); s.b.ariaLabel = q ? CARD[id][1] : tr('Empty slot'); s.b.classList.toggle('none', !q); } fill(s, q ? q.cool : 0, q ? q.max : 1); }
      fill(gust, run.dodge.cool, dodgeCool(run));
      if (fresh) measure(); point(run, points);
    },
  };
}
