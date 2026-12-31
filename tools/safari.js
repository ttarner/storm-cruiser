// Looks at the pages of the log with WebKit, the engine of Safari, where torn edges and rough strokes have gone wrong before.
//   apt-get install webkit2gtk-driver xvfb      once, on Linux
//   node tools/safari.js [widths]               tools/out/safari-*.png, and a check that no word is cut off. TONGUE=de works too
// The sea needs WebGPU, which this engine does not have here, so the harbour and the voyage's pages are shown without it. An iPad still has the last word.
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), OUT = path.join(__dirname, 'out', process.env.TONGUE || ''), WIDE = process.argv.slice(2).map(Number);
const SIZES = [[390, 844], [844, 390], [820, 1180], [1180, 820]].filter(([w]) => !WIDE.length || WIDE.includes(w)), sleep = ms => new Promise(r => setTimeout(r, ms)), kids = [];
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log((ok ? 'ok     ' : 'FAILED ') + what); };
const run = (cmd, args, env = {}) => { const k = spawn(cmd, args, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'ignore'] }); kids.push(k); return k; };
const site = tool => new Promise(done => run('node', [path.join(__dirname, tool), 'serve']).stdout.once('data', d => done(String(d).trim())));
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const at = 40 + process.pid % 900, PORT = 20000 + process.pid % 9000;
  run('Xvfb', [':' + at, '-screen', '0', '1400x1300x24']); await sleep(800); run('WebKitWebDriver', ['--port=' + PORT], { DISPLAY: ':' + at, LIBGL_ALWAYS_SOFTWARE: '1' }); await sleep(800);
  const call = async (method, url, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${url}`, { method, body: body && JSON.stringify(body) }), v = (await r.json()).value; if (v?.error) throw new Error(`${v.error}: ${v.message}`); return v; };
  const bin = fs.readdirSync('/usr/lib', { withFileTypes: true }).filter(d => d.isDirectory()).flatMap(d => ['4.1', '6.0'].map(v => `/usr/lib/${d.name}/webkit2gtk-${v}/MiniBrowser`)).find(f => fs.existsSync(f));
  const s = await call('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: bin, args: ['--automation'] } } } }), at$ = '/session/' + s.sessionId, js = (script, ...args) => call('POST', at$ + '/execute/sync', { script, args });
  console.log(`WebKit ${s.capabilities.browserVersion}`);
  const until = async (test, n = 100) => { while (n--) { if (await js('return !!(' + test + ')')) return; await sleep(100); } throw new Error('waited in vain for ' + test); };
  const shot = async name => { await until('!document.getAnimations().some(a => a.effect.getTiming().iterations !== Infinity && a.playState === "running")'); await sleep(150); fs.writeFileSync(path.join(OUT, `safari-${name}.png`), Buffer.from(await call('GET', at$ + '/screenshot'), 'base64')); };
  const cut = top => js(`const top = document.querySelector(arguments[0]); return [...top.querySelectorAll('h2,h3,b,p,small,button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth + 1); }).map(e => e.textContent.trim().slice(0, 30))`, top);
  const [port, screen] = await Promise.all([site('port.js'), site('screen.js')]);
  for (const [w, h] of SIZES) {
    await call('POST', at$ + '/window/rect', { x: 0, y: 0, width: w, height: h }); const [iw, ih] = await js('return [innerWidth, innerHeight]'); if (iw !== w || ih !== h) await call('POST', at$ + '/window/rect', { x: 0, y: 0, width: w * 2 - iw, height: h * 2 - ih }); await sleep(300); const real = await js('return innerWidth + " x " + innerHeight');
    await call('POST', at$ + '/url', { url: port }); await until('window.up'); await js('play()'); await shot(`${w}-chart`); let c = await cut('#port .chart'); check(!c.length, `${real}: the chart ${c}`);
    for (const k of ['ships', 'skills', 'log']) { await js('document.querySelector(`[data-key=${arguments[0]}]`).click()', k); await shot(`${w}-${k}`); c = await cut('#port .over'); check(!c.length, `${real}: ${k} ${c}`); await js('document.querySelector("[data-key=back]").click()'); }
    await call('POST', at$ + '/url', { url: screen }); await until('window.up');
    for (const [name, o] of Object.entries({ fight: { hull: 74 }, level: { phase: 'choosing', offer: { kind: 'level', cards: ['wind', 'still', 'planks'] } }, sunk: { phase: 'sunk', cause: 'galleons', hull: 0, t: 387, visited: ['yard1'], sunk: { longboat: 31, tentacle: 4 } } })) { await js('window.run = make(arguments[0])', o); await sleep(name === 'sunk' ? 2600 : 900); await shot(`${w}-${name}`); c = await cut('#vs'); check(!c.length, `${real}: ${name} ${c}`); }
  }
  await call('DELETE', at$); console.log(bad ? `\n${bad} failed` : '\nAll good');
})().catch(e => { bad++; console.log('FAILED ' + e.message); }).finally(() => { for (const k of kids) k.kill(); process.exit(bad ? 1 : 0); });
