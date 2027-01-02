// What one frame costs, pass by pass: draw calls, triangles and dispatches (exact), and milliseconds of the software renderer, which only mean something against another run of the same scene on the same machine, never as a phone's speed. About 30 to 60 seconds: node tools/cost.js '{"quality":"medium","view":"chase"}', and PAGE=/path/old.html for the other one
// quality low|medium|high; view chase|iso|deck; weather, at [x, z, heading], boat, sea, zoom as in shoot.js; w, h in real pixels; n = frames measured (even, because Low draws the mirror every second one)
const { open } = require('./lib');
(async () => {
  const o = { weather: 'Trade wind', at: [110, -90, -.5], boat: 'yacht', view: 'chase', quality: 'medium', w: 402, h: 874, n: 6, warm: 3, sea: {}, ...JSON.parse(process.argv[2] || '{}') };
  const g = await open({ width: o.w, height: o.h, qa: { manual: true, dpr: 1, vol: 32, steps: 16, dt: .1, craft: o.boat, warm: o.warm, zoom: o.zoom, gfxSet: { quality: o.quality } } });
  await g.ctx.addInitScript(() => {                                           // every pass gets a clock at its start and end, every draw is counted
    const cost = window.__cost = { on: false, list: [] }, patch = (c, k, f) => { const was = c.prototype[k]; c.prototype[k] = function (...a) { return f.call(this, was, ...a); }; }, seen = new WeakMap(), now = new WeakMap(); let set, out, back, dev;
    patch(GPUAdapter, 'requestDevice', async function (was, d = {}) { const ok = this.features.has('timestamp-query'); dev = await was.call(this, ok ? { ...d, requiredFeatures: [...d.requiredFeatures || [], 'timestamp-query'] } : d); if (ok) { set = dev.createQuerySet({ type: 'timestamp', count: 512 }); out = dev.createBuffer({ size: 4096, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC }); back = dev.createBuffer({ size: 4096, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }); } return dev; });
    patch(GPUTexture, 'createView', function (was, ...a) { const v = was.apply(this, a); seen.set(v, [this, a[0]?.baseMipLevel || 0]); return v; });
    const tex = v => v instanceof GPUTexture ? [v, 0] : seen.get(v) || [], begin = (kind, size) => function (was, d = {}) {
      if (!cost.on) return was.call(this, d); const i = cost.list.length, p = { kind, draws: 0, tris: 0, size: size?.(d) }, e = was.call(this, set && i < 256 ? { ...d, timestampWrites: { querySet: set, beginningOfPassWriteIndex: i * 2, endOfPassWriteIndex: i * 2 + 1 } } : d); cost.list.push(p); now.set(e, p); return e;
    };
    patch(GPUCommandEncoder, 'beginComputePass', begin('compute')); patch(GPUCommandEncoder, 'beginRenderPass', begin('render', d => { const c = [...d.colorAttachments || []].find(Boolean), [t, l] = tex(c?.view || d.depthStencilAttachment?.view); return { w: t?.width >> l, h: t?.height >> l, mips: t?.mipLevelCount, samples: t?.sampleCount, color: !!c, depth: !!d.depthStencilAttachment }; }));
    const count = (k, c, f) => patch(c, k, function (was, ...a) { const p = now.get(this); if (p) { p.draws++; p.tris += f(...a) || 0; } return was.apply(this, a); });
    count('drawIndexed', GPURenderPassEncoder, (n, i = 1) => n * i / 3); count('draw', GPURenderPassEncoder, (n, i = 1) => n * i / 3); count('dispatchWorkgroups', GPUComputePassEncoder, () => 0);
    cost.read = async () => { const l = cost.list; cost.list = []; if (!set || !l.length) return l; const n = Math.min(256, l.length), e = dev.createCommandEncoder(); e.resolveQuerySet(set, 0, n * 2, out, 0); e.copyBufferToBuffer(out, 0, back, 0, n * 16); dev.queue.submit([e.finish()]); await back.mapAsync(GPUMapMode.READ); const t = new BigInt64Array(back.getMappedRange()); for (let i = 0; i < n; i++) l[i].ms = Number(t[i * 2 + 1] - t[i * 2]) / 1e6; back.unmap(); return l; };
  });
  await g.p.reload(); await g.p.waitForFunction(() => __qa.shoot || __qa.errors.length, null, { timeout: 45000, polling: 100 });
  const r = await g.p.evaluate(async o => {
    await __qa.shoot({ ...__qa.presets[o.weather], ...o.sea }, o.at, o.view); const all = [], idle = async () => { await __qa.renderer.backend.device.queue.onSubmittedWorkDone(); await new Promise(r => setTimeout(r, 60)); }; await idle(); __cost.on = true;
    for (let i = 0; i < o.n; i++) { __cost.list = []; __qa.again(); await idle(); all.push(await __cost.read()); }
    return { all, kinds: __qa.kinds() };
  }, o);
  const square = p => p.size.w === p.size.h && p.size.w >= 512, big = Math.max(...r.all.flat().filter(p => p.size?.color && p.size.depth && !square(p)).map(p => p.size.w * p.size.h)), name = p => p.kind === 'compute' ? (p.draws > 12 ? 'sea and wakes' : 'sky and maps') : !p.size.color || square(p) ? 'shadow map' : p.size.depth ? (p.size.w * p.size.h === big ? 'the view' : 'mirror') : p.size.mips > 1 ? 'mirror, smaller copies' : 'brush and paper';
  const rows = new Map(), mid = a => a.sort((x, y) => x - y)[a.length >> 1];
  for (const p of r.all.flat()) { const k = name(p), q = rows.get(k) || { n: 0, draws: 0, tris: 0, ms: [], size: '' }; q.n++; q.draws += p.draws; q.tris += p.tris; if (p.ms !== undefined) q.ms.push(p.ms); if (p.size && p.size.w >= (q.w || 0)) { q.w = p.size.w; q.size = `${p.size.w}x${p.size.h}${p.size.samples > 1 ? ' x' + p.size.samples : ''}`; } rows.set(k, q); }
  console.log(`${o.quality}, ${o.view}, ${o.weather}, ${o.boat}, ${o.w}x${o.h}. Each figure is for one frame; ms of the software renderer, compare only with the same scene`);
  console.log('pass'.padEnd(24), 'passes'.padStart(7), 'draws'.padStart(7), 'triangles'.padStart(10), 'ms'.padStart(8), '  size'); let sum = 0;
  for (const [k, q] of rows) { const few = q.n / o.n <= 2, ms = few ? mid(q.ms) * q.n / o.n : q.ms.reduce((a, b) => a + b, 0) / o.n; sum += ms || 0; console.log(k.padEnd(24), (q.n / o.n).toFixed(1).padStart(7), (q.draws / o.n).toFixed(1).padStart(7), String(Math.round(q.tris / o.n)).padStart(10), (ms ? ms.toFixed(1) : '-').padStart(8), ' ', q.size); }      // the middle of the runs, unless a frame has many such passes
  console.log('all'.padEnd(50), sum.toFixed(1).padStart(8)); console.log('plants in view, from the finest shape to the plainest:', r.kinds.map(([k, , ...l]) => `${k} ${l.map(x => x[0] ?? 0).join(' ')}`).join(', '));
  const bad = [...g.errors, ...await g.p.evaluate(() => __qa.errors.map(String))]; if (bad.length) console.error(bad[0]); await g.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e.message.slice(0, 500)); process.exit(1); });
