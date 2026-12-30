// Serves the page, opens it in Chromium with software WebGPU, and answers three.js requests from node_modules.
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..'), THREE = path.join(__dirname, 'node_modules/three'), OUT = path.join(__dirname, 'out');
const page = process.env.PAGE || path.join(ROOT, 'index.html');            // PAGE=/path/to/copy.html tests an experiment without touching index.html
const open = async ({ width = 640, height = 420, qa = {}, touch = false }) => {
  if (!fs.existsSync(THREE)) { console.error('Run this first: npm ci --prefix tools'); process.exit(1); }
  fs.mkdirSync(OUT, { recursive: true });
  const { chromium } = require('playwright');
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(page)); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.once('listening', r));
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=vulkan'] });
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (/error/i.test(m.text()) && !/ERR_FAILED|MIME type/.test(m.text())) errors.push(m.text().slice(0, 600)); });
  await p.route(/^https:/, r => { const u = r.request().url(); if (!u.includes('three@0.187.0')) return r.abort(); r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(THREE, u.split('@0.187.0/')[1])) }); });
  await p.addInitScript(o => { window.__qa = { errors: [], ...o }; }, qa);
  await p.goto(`http://localhost:${srv.address().port}`);
  return { p, errors, close: async () => { await browser.close(); srv.close(); } };
};
module.exports = { open, OUT, page };
