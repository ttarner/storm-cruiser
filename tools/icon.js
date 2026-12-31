// The app's icons as pictures, from icons/icon.svg: node tools/icon.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '..', 'icons');
(async () => {
  const svg = fs.readFileSync(path.join(DIR, 'icon.svg'), 'utf8'), b = await chromium.launch(), p = await b.newPage();
  // [file, size, full square for systems that cut their own corners, how much smaller the drawing is there]
  for (const [f, n, square, keep] of [['favicon-32.png', 32, 0, 1], ['icon-192.png', 192, 0, 1], ['icon-512.png', 512, 0, 1], ['apple-touch-icon.png', 180, 1, 1], ['icon-maskable-512.png', 512, 1, .84]]) {
    await p.setViewportSize({ width: n, height: n }); const s = square ? svg.replace('rx="112"', '').replace('scale(.95)', `scale(${.95 * keep})`) : svg;
    await p.setContent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>` + s); await p.screenshot({ path: path.join(DIR, f), omitBackground: true }); console.log(f);
  }
  await b.close();
})();
