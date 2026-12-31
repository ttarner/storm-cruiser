// The rules of the harbour, without a browser: node tools/harbour.js
const path = require('path'), url = f => 'file://' + path.join(__dirname, '..', 'game', f + '.js');
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log((ok ? 'ok    ' : 'FAILED ') + what); };
(async () => {
  const H = await import(url('harbour')), W = await import(url('words')), P = H.createHarbour, rnd = (a => () => (a = a * 16807 % 2147483647) / 2147483647)(7);
  const box = (o = {}) => ({ o, getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; } }), blocked = { getItem() { throw Error(); }, setItem() { throw Error(); }, removeItem() { throw Error(); } };
  const end = (phase, cause, shards = 30) => ({ phase, cause, shards, along: 1234.5 });

  const fresh = JSON.stringify(H.readSave(null));
  check(['', '{', 'null', '[]', '5', '{"v":9,"shards":50}', '{"shards":50}'].every(t => JSON.stringify(H.readSave(t)) === fresh), 'missing, old or damaged data is a fresh start');
  const odd = H.readSave('{"v":1,"shards":-5,"got":{"planks":99,"nonsense":3,"cruiser":"yes"},"ship":"cruiser","log":[null,{"id":"zzz"},{"id":"storm0","n":2,"how":"storm"},{"id":"constructor0"}],"seen":"x","best":1e99,"voyages":null}');
  check(odd.shards === 0 && odd.got.planks === 3 && !odd.got.cruiser && !('nonsense' in odd.got) && odd.ship === 'yacht' && odd.log.length === 1 && odd.voyages === 0, 'single damaged values are put right, the rest is kept');

  let b = box(), h = P(b); const first = h.bank(end('sunk', 'storm'), rnd); check(h.save.shards === 0 && h.save.voyages === 1 && first.line && W.LOG.storm.concat(W.LOG.any).includes(first.line), 'a lost voyage brings no shards but leaves a line: ' + first.line);
  const won = h.bank(end('won', ''), rnd); check(h.save.shards === 30 && won.first && !h.bank(end('won', ''), rnd).first && h.save.won === 2, 'a win brings its shards home, and only the first is the first');
  check(H.createHarbour(b).save.shards === 60 && P(b).save.log.length === 3, 'it is all there after closing the game');
  check(!h.buy('phantom!') && !h.buy('toString') && h.pickShip('cruiser') === false, 'nothing that does not exist or is not owned');
  check(h.buy('cruiser') && h.save.shards === 0 && h.save.ship === 'cruiser' && !h.buy('cruiser') && !h.buy('planks') && P(b).save.ship === 'cruiser', 'the motor ship costs 60, is chosen at once, and is bought once');
  check(h.pickShip('yacht') && h.fleet().craft === 'yacht', 'and the first ship can be chosen again');
  h.save.shards = 1e4; for (const id in H.GOODS) while (h.buy(id)); check(Object.keys(H.GOODS).every(id => H.priceOf(h.save, id) === null) && H.nextAim(h.save) === null, 'everything can be bought, ' + Object.values(H.GOODS).flatMap(g => g.price).reduce((a, c) => a + c) + ' shards in all');
  const f = h.fleet(); check(f.planks === 3 && f.bolts === 2 && f.know.join() === 'whirl,phantom' && f.light, 'and a voyage starts with all of it');
  const aim = H.nextAim(H.readSave('{"v":1,"shards":9}')); check(aim.short === aim.price - 9, `the next aim from nothing: ${aim.id} for ${aim.price}`);

  // the log
  const all = Object.values(W.LOG).flat(); check(all.length >= 40 && new Set(all).size === all.length, all.length + ' different lines');
  check(all.concat(W.FIRST.ghost).every(l => !/\b(I|me|my|mine|we|us|our|ours)\b/.test(l)), 'none says who writes the log'); check(all.every(l => l.length <= 100 && /[.?!]$/.test(l)), 'none longer than 100 letters: ' + Math.max(...all.map(l => l.length)));
  const s = H.readSave(null), got = []; for (let i = 0; i < 16; i++) got.push(H.pickLine(s, 'storm', rnd)); check(new Set(got).size === 16, 'no line comes back while there are new ones');
  let twice = 0; for (let i = 0; i < 3000; i++) { const id = H.pickLine(s, ['storm', 'rocks', 'won', 'ghost', 'zzz'][i % 5], rnd); if (!H.lineOf(id) || id === got.at(-1)) twice++; got.push(id); } check(!twice, 'and never the same twice in a row after that');
  for (let i = 0; i < 300; i++) h.bank(end('sunk', 'rocks'), rnd); check(h.save.log.length === H.PAGES && b.o[H.KEY].length < 3e4, `the log keeps ${H.PAGES} voyages, ${(b.o[H.KEY].length / 1024).toFixed(0)} KB`);

  // a voyage put aside
  const K = { x: 1, z: 2, h: 3, u: 4, vx: 0, vz: 0 }, run = { v: 3, seed: 5, along: 900, phase: 'sailing', hull: 50 }; check(!h.kept(), 'no voyage waits at first'); h.aside({ run, K }); check(P(b).kept()?.run.along === 900, 'a voyage put aside is still there after closing the game');
  check(!h.kept(5), 'but not when the rules have changed'); for (const o of [{ run: { ...run, hull: 0 }, K }, { run: { ...run, phase: 'won' }, K }, { run, K: { ...K, x: null } }, { run }, {}]) { h.aside(o); if (h.kept()) check(false, 'a damaged one is taken: ' + JSON.stringify(o)); } h.aside({ run, K }); h.bank(end('sunk', 'storm'), rnd); check(!h.kept(), 'and the end of a voyage takes it away');
  const q = P(blocked); q.bank(end('won', ''), rnd); q.aside({ run, K }); check(q.save.shards === 30 || q.save.shards === 0, 'blocked storage is no error'); check(q.kept()?.run.along === 900 && q.save.shards === 30, 'and all of it lasts for the visit');
  const { SKILLS, RARE } = await import(url('growth')); check(!RARE || RARE.every(id => id in H.GOODS && !SKILLS.includes(id)), 'the skills for sale are the ones the rules know');
  { // the lines a player may copy: tools/logs.js reads each of them, and nothing in them says who or when
    const b2 = box(), h2 = P(b2), text = (() => { const r = {}; r.phase = 'sunk'; r.cause = 'longboats'; r.along = 2140; r.t = 388; r.level = 6; r.shards = 0; r.route = 'shoals'; r.craft = 'yacht'; r.spells = [{ id: 'wave' }, null]; r.visited = ['a', 'b']; r.sunk = { longboat: 35 }; h2.bank(r); return h2.lines('touch'); })();
    check(/^SC1 n=1 route=shoals ship=yacht how=longboats at=2140 t=388 level=6 sunk=35 isles=2 shards=0 skills=\S* dev=touch$/.test(text), 'a voyage as a line to copy: ' + text);
    h2.learned({ done: ['helm'], shown: { helm: 1 } }); check(P(b2).save.notes.done.join() === 'helm', 'what was learned from the notes is kept');
  }
  console.log(bad ? `\n${bad} failed` : '\nAll good'); process.exit(bad ? 1 : 0);
})();
