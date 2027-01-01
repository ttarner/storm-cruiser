// Asks the page inside the running Android app how it is, through the WebView's own inspector on port 9222. Used by try-android.sh.
// It fails when the page does not come up, has no version or asks another address. The back button is only reported:
// the emulator draws so slowly that Android at times takes the app for hung and closes it.
const { execFileSync } = require('child_process'), fs = require('fs'), wait = s => new Promise(r => setTimeout(r, s * 1000));
const adb = (...a) => execFileSync('adb', a, { timeout: 30000, encoding: 'utf8' });
let up = false;
(async () => {
  let page; for (let i = 0; i < 30 && !page; i++) { page = await fetch('http://127.0.0.1:9222/json').then(r => r.json()).then(l => l.find(p => p.type === 'page')).catch(() => null); if (!page) await wait(2); }
  if (!page) throw new Error('The page does not answer');
  const s = new WebSocket(page.webSocketDebuggerUrl), open = new Map(); let n = 0; await new Promise((ok, no) => { s.onopen = ok; s.onerror = () => no(new Error('The inspector does not answer')); });
  s.onmessage = e => { const m = JSON.parse(e.data); open.get(m.id)?.(m.result); open.delete(m.id); };
  let gone = false; s.onclose = () => { gone = true; for (const ok of open.values()) ok({}); };
  const call = (method, params = {}) => new Promise((ok, no) => { if (gone) return no(new Error('The page is gone')); open.set(++n, ok); s.send(JSON.stringify({ id: n, method, params })); setTimeout(() => no(new Error(method + ' took too long')), 60000); });
  const ask = async f => (await call('Runtime.evaluate', { expression: `(${f})()`, returnByValue: true, awaitPromise: true })).result?.value;
  const state = () => ask(() => ({ at: location.href, ready: document.documentElement.classList.contains('ready'), version: document.documentElement.dataset.version, says: document.getElementById('msg').checkVisibility() ? document.getElementById('msg').textContent.trim().slice(0, 300) : '', outside: performance.getEntriesByType('resource').filter(e => !e.name.startsWith(location.origin)).map(e => e.name) }));
  let now; for (let i = 0; i < 60; i++) { now = await state(); if (now.version && (now.ready || /cannot draw|could not start|found no/.test(now.says))) break; await wait(3); }      // the page fetches its version, which can come after the message
  console.log(now); if (!now.version) throw new Error('No version'); if (now.outside.length) throw new Error('It asked another address');
  if (!now.ready) { if (!/cannot draw/.test(now.says)) throw new Error('The game did not come up'); console.log('::warning::The app runs, but this emulator has no graphics card for WebGPU, so the sea was not drawn'); }
  fs.writeFileSync('pictures/android.png', execFileSync('adb', ['exec-out', 'screencap', '-p'], { timeout: 60000, maxBuffer: 5e7 })); console.log('ok the page is up'); up = true;
  const shown = i => ask(`() => !document.getElementById('${i}').hidden`), until = async (f, t) => { for (let i = 0; i < 20; i++) { if (await f()) return console.log('ok', t); await wait(1); } throw new Error('Not so: ' + t); };
  if (now.ready) { await ask(() => document.getElementById('set1').click()); await until(() => shown('sheet'), 'the settings open'); adb('shell', 'input', 'keyevent', 'BACK'); await until(async () => !await shown('sheet'), 'back closes the settings'); }
  else {                                   // the game's own pages need the sea, so only look at what the button sends
    await ask(() => { const c = document.documentElement.classList; c.add('ready'); c.remove('title'); addEventListener('keydown', e => { window.sent = e.key; }, { once: true, capture: true }); }); adb('shell', 'input', 'keyevent', 'BACK'); await until(async () => await ask(() => window.sent) === 'Escape', 'back sends Escape to the page');
    await ask(() => { const c = document.documentElement.classList; c.add('title'); c.remove('ready'); });
  }
  const front = () => /mCurrentFocus.*stormcruiser|topResumedActivity.*stormcruiser/.test(adb('shell', 'dumpsys activity activities; dumpsys window')); if (!front()) throw new Error('The app is not in front'); adb('shell', 'input', 'keyevent', 'BACK'); await until(async () => !front(), 'back leaves from the main menu');
  adb('shell', 'am', 'start', '-n', 'io.github.ttarner.stormcruiser/.MainActivity'); await until(async () => front() && (await state()).version === now.version, 'and it comes back as it was'); await wait(10);
})().then(() => process.exit(), e => { console.log((up ? '::warning::Back button: ' : '') + e.message); process.exit(up ? 0 : 1); });
