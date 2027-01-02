// Serves the page and the files beside it, opens it in Chromium with software WebGPU, and answers three.js requests from node_modules.
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..'), THREE = path.join(__dirname, 'node_modules/three'), OUT = path.join(__dirname, 'out', process.env.TONGUE || '');
const page = process.env.PAGE || path.join(ROOT, 'index.html');            // PAGE=/path/to/copy.html tests an experiment without touching index.html
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const serve = (q, r) => {
  let f; try { f = decodeURIComponent(q.url.split('?')[0]); } catch { f = '/..'; }
  f = f === '/' || f === '/index.html' ? page : path.join(ROOT, f);
  if (f !== page && !f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.statusCode = 404; return r.end('not found'); }
  r.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f));
};
// TONGUE=it tries any of these tools in another language: the checks of size hold, those that read an English word do not
// the ships go down at once at the end of a voyage, and the page opens; qa ending: null lets them take their time
// offline: true lets the page install its service worker, which is off in the other tests
const open = async ({ width = 640, height = 420, qa = {}, touch = false, offline = false, scale = 1 }) => {
  if (!fs.existsSync(THREE)) { console.error('Run this first: npm ci --prefix tools'); process.exit(1); }
  fs.mkdirSync(OUT, { recursive: true });
  const { chromium } = require('playwright');
  const srv = http.createServer(serve).listen(0, '127.0.0.1');
  await new Promise(r => srv.once('listening', r));
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=vulkan'] });
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: scale, serviceWorkers: offline ? 'allow' : 'block' }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (/error/i.test(m.text()) && !/ERR_FAILED|MIME type/.test(m.text())) errors.push(m.text().slice(0, 600)); });
  await ctx.route(/^https:/, r => { const u = r.request().url(); if (!u.includes('three@0.187.0')) return r.abort(); r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(THREE, u.split('@0.187.0/')[1])) }); });
  await p.addInitScript(o => { window.__qa = { errors: [], mode: 'free', ...o }; }, { tongue: process.env.TONGUE || 'en', ending: 0, ...qa });
  await p.goto(`http://localhost:${srv.address().port}`);
  return { p, ctx, srv, errors, close: async () => { await browser.close(); srv.close(); } };
};
module.exports = { open, OUT, page };
