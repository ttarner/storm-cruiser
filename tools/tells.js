// Looks for details that give away a product made without an idea of its own: node tools/tells.js
// It finds slips, it does not judge: see docs/design/identity-review.md. Something kept on purpose goes in KEPT with its reason.
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const KEPT = [                                                               // [file, part of the line, why]
  ['index.html', '<dt>Depth</dt>', 'the dash is an empty reading, before the first sounding'],
];
const files = ['index.html', 'README.md', 'manifest.webmanifest', ...fs.readdirSync(path.join(ROOT, 'game')).filter(f => f.endsWith('.js')).map(f => 'game/' + f)].filter(f => fs.existsSync(path.join(ROOT, f)));
const STOCK = 'embark|unleash|awaits|epic|legendary|destiny|seamless(?:ly)?|immersive|elevate|delve|dive in(?:to)?|breathtaking|stunning|captivating|ultimate|unlock the|step into|brave the|conquer the|forge your|your journey|adventure|get ready|oops|welcome|congratulations|well done|great job|not just|more than just|effortless(?:ly)?|cutting-edge|game-changing|whispers? of|tapestry|testament';
const words = l => (l.match(/>[^<>{}=;]{3,}<|'(?:[^'\\]|\\.){3,}'|"[^"]{3,}"|`[^`]{3,}`/g) || []).filter(s => / /.test(s) || /^>/.test(s)).join('\n');
const CHECKS = [                                                             // [name, what it looks for, only in words]
  ['stock phrase', new RegExp(`\\b(?:${STOCK})\\b`, 'i'), true],
  ['exclamation mark', /[a-z]!(?:\s|['"`<]|$)/, true],
  ['long dash', /[\u2013\u2014]/, true],
  ['emoji', /[\u{1F300}-\u{1FAFF}\u2728\u2B50\u26A1]/u],
  ['blurred glass', /backdrop-filter/],
  ['text filled with a gradient', /background-clip:\s*text/],
  ['violet to blue gradient', /gradient\([^;]*#(?:6366f1|8b5cf6|7c3aed|a855f7|667eea|764ba2|3b82f6)/i],
  ['pill', /border-radius:\s*(?:99+|100)px/],
  ['rounded box', /border-radius:\s*(?:[89]|1\d|2\d)px/],
  ['stock font', /font-family:[^;}]*\b(?:Inter|Poppins|Roboto|Montserrat|Cinzel|Orbitron|system-ui)\b/],
  ['size outside the scale', /font-size:\s*[\d.]+px|font:[^;}]*\s[\d.]+px/],
  ['a face that is not ours', /fonts\.(?:googleapis|gstatic)|font-family:(?!"(?:Storm Log|Alegreya Sans)")/],
  ['small capitals with wide spacing', /letter-spacing:\s*\.?[1-9][^;}]*;[^}]*text-transform:\s*uppercase|text-transform:\s*uppercase[^}]*letter-spacing/],
  ['grows under the pointer', /:hover[^{]*\{[^}]*scale\(1\./],
];
let n = 0;
for (const f of files) read(f).split('\n').forEach((raw, i) => {
  const l = raw.replace(/data:[^)"']{80,}/g, 'data'), md = f.endsWith('.md'), css = !md; if (/^\s*(?:\/\/|\/\*)/.test(l)) return;
  for (const [name, re, text] of CHECKS) {
    if (md && !text && name !== 'emoji') continue; const m = re.exec(text ? md ? l : words(css && f === 'index.html' ? l : l.replace(/\/\/ .*$/, '')) : l); if (!m) continue;
    if (KEPT.some(([kf, part]) => kf === f && l.includes(part))) continue; n++; console.log(`${f}:${i + 1}  ${name}: ${l.slice(Math.max(0, l.indexOf(m[0]) - 40), l.indexOf(m[0]) + 60).trim()}`);
  }
});
// every icon comes from our pen
const own = new Set(Object.keys(JSON.parse(read('tools/icons.json')))); for (const m of read('index.html').matchAll(/<svg class="i"[^>]*>(.*?)<\/svg>/gs)) if (![...m[1].matchAll(/data-i="(\w+)"/g)].some(k => own.has(k[1]))) { n++; console.log(`index.html  icon not from tools/icons.json: ${m[1].slice(0, 80)}`); }
console.log(n ? `\n${n} to look at` : 'No tells a program can find. The rest needs eyes.'); process.exit(n ? 1 : 0);
