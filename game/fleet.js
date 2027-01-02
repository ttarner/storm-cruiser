// Many things drawn on moving water. The CPU gives each one a place; the vertex shader finds the water there, in the same
// wave textures the sea is drawn from, so nothing here needs a wave probe. One fleet is one instanced draw.

export const WATER = `
// one point of the undisturbed sea and how far the waves carry it, smoothed (l) to the size of what floats and to the sea mesh there
fn fleetWave(d0: texture_2d<f32>, d1: texture_2d<f32>, d2: texture_2d<f32>, sm: sampler, x: vec2f, L: vec4f, h: f32, l: vec3f) -> vec3f {
  return textureSampleLevel(d0, sm, x/L.x+h, l.x).xyz + textureSampleLevel(d1, sm, x/L.y+h, l.y).xyz + textureSampleLevel(d2, sm, x/L.z+h, l.z).xyz;
}
// waves move the water sideways too: search for the point of the sea that ends up at q (as wgsl-probe does)
fn fleetUnder(d0: texture_2d<f32>, d1: texture_2d<f32>, d2: texture_2d<f32>, sm: sampler, q: vec2f, L: vec4f, h: f32, l: vec3f, a: f32) -> vec2f {
  var x = q;
  for (var k = 0; k < 4; k++) { let d = textureSampleLevel(d0, sm, x/L.x+h, l.x).xz + textureSampleLevel(d1, sm, x/L.y+h, l.y).xz; x = mix(x, q-d*a, 0.8); }
  return q - fleetWave(d0, d1, d2, sm, x, L, h, l).xz*a;
}
`;
// A = x, z, heading, size; ride: 0 upright, 1 leans with the waves, 2 every vertex lies on the water. Gives the height, and the water's slope along x and z
export const SEAT = `
fn fleetSeat(d0: texture_2d<f32>, d1: texture_2d<f32>, d2: texture_2d<f32>, land: texture_2d<f32>, rip: texture_2d<f32>, sm: sampler, A: vec4f, p: vec3f, foot: vec2f, ride: f32, L: vec4f, nn: f32, gap: vec2f, shelf: f32, t: f32, off: vec2f, rc: vec2f, lz: f32) -> vec4f {
  let f = vec2f(cos(A.z), sin(A.z)); let s = vec2f(-f.y, f.x); let b = foot*A.w; var q = A.xy; if (ride > 1.5) { q += (f*p.x+s*p.z)*A.w; }
  let sp = max(gap.x*(distance(q, off)+gap.y), b.x*0.4); let l = max(log2(sp*nn/L.xyz), vec3f(0.0)); let h = 0.5/nn;
  var a = 1.0; var swash = 0.0; let lu = q/1024.0;                                                           // waves shrink over the shallows, as in wgsl-vert
  if (max(abs(lu.x), abs(lu.y-lz/1024.0)) < 0.49) { let lo = 0.1*min(1.0, 9.0/shelf); a = lo+(1.0-lo)*smoothstep(0.0, shelf, -textureSampleLevel(land, sm, lu+0.5, 0.0).x); swash = (1.0-a)*0.11*sin(t*0.85+(q.x+q.y)*0.045); }
  let x = fleetUnder(d0, d1, d2, sm, q, L, h, l, a);
  if (ride < 0.5 || ride > 1.5) {
    var y = fleetWave(d0, d1, d2, sm, x, L, h, l).y*a+swash; let u = q-rc;
    if (ride > 1.5 && max(abs(u.x), abs(u.y)) < 63.8) { y += textureSampleLevel(rip, sm, u/128.0+0.5, 0.0).x; }
    return vec4f(y, 0.0, 0.0, 0.0);
  }
  // rest on three points of the water: bow, and both sides of the stern
  let x1 = x+f*b.x; let x2 = x-f*b.x*0.8-s*b.y; let x3 = x-f*b.x*0.8+s*b.y;
  let w1 = fleetWave(d0, d1, d2, sm, x1, L, h, l)*a; let w2 = fleetWave(d0, d1, d2, sm, x2, L, h, l)*a; let w3 = fleetWave(d0, d1, d2, sm, x3, L, h, l)*a;
  let P = vec3f(x1.x+w1.x, w1.y, x1.y+w1.z); let e2 = vec3f(x2.x+w2.x, w2.y, x2.y+w2.z)-P; let e3 = vec3f(x3.x+w3.x, w3.y, x3.y+w3.z)-P;
  var n = cross(e3, e2); if (n.y < 0.0) { n = -n; } let g = -n.xz/max(n.y, 1e-3);
  return vec4f(P.y+dot(g, q-P.xz)+swash, g, 0.0);
}`;
export const PLACE = `
fn fleetPlace(seat: vec4f, A: vec4f, B: vec4f, p: vec3f, ride: f32) -> vec3f {
  let f = vec3f(cos(A.z), 0.0, sin(A.z)); let q = vec3f(p.x, p.y*B.y, p.z)*A.w; let up = normalize(vec3f(-seat.y*0.9, 1.0, -seat.z*0.9)); let F = normalize(f-up*dot(f, up));
  return vec3f(A.x, seat.x+B.x, A.y)+F*q.x+up*q.y+cross(F, up)*q.z;
}`;
const TURN = `
fn fleetTurn(seat: vec4f, A: vec4f, n: vec3f) -> vec3f {
  let f = vec3f(cos(A.z), 0.0, sin(A.z)); let up = normalize(vec3f(-seat.y*0.9, 1.0, -seat.z*0.9)); let F = normalize(f-up*dot(f, up));
  return F*n.x+up*n.y+cross(F, up)*n.z;
}`;
// plain painted lighting, much cheaper than the boat's: these are small and there are many
const COLOR = `
fn fleetColor(n0: vec3f, alb0: vec3f, em: vec3f, flash: f32, wp: vec3f, cam: vec3f, sun: vec3f, fl: vec4f, kz: f32, lens: f32, ink: vec4f) -> vec3f {
  let to = cam-wp; let V = normalize(to); var N = normalize(n0); N *= select(-1.0, 1.0, dot(N, V) > 0.0); let nl = max(dot(N, sun), 0.0); let up = smoothstep(-0.02, 0.04, sun.y);
  let alb = max(mix(vec3f(dot(alb0, vec3f(0.25,0.60,0.15))), alb0, 1.35), vec3f(0.0));
  let c = paintLit(alb, smoothstep(0.0, 0.7, nl*up), ink);
  return mix(seaHaze(c, V, length(to)*lens, kz, fl, ink, sun), vec3f(1.2)*ink.y, flash)+em*ink.y;
}`;

// Light and smoke painted by a small piece of WGSL. It sees: p the point on the shape in metres before size, turn and lift; A = x, z, heading, size; B = up, tall, seen, flash;
// w the point in the world; N its normal, V the way to the eye; t seconds (starts again every ten minutes). It returns light already times its cover, and the cover: cover 0 is pure light
const NOISE = `
fn fxHash(p: vec2f) -> f32 { var q = fract(vec3f(p.xyx)*0.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
fn fxNoise(p: vec2f) -> f32 { let i = floor(p); let f = p-i; let u = f*f*(3.0-2.0*f); return mix(mix(fxHash(i), fxHash(i+vec2f(1.0,0.0)), u.x), mix(fxHash(i+vec2f(0.0,1.0)), fxHash(i+1.0), u.x), u.y); }
fn fxCloud(p: vec2f) -> f32 { return fxNoise(p)*0.55+fxNoise(p*2.13+17.7)*0.29+fxNoise(p*4.31+5.2)*0.16; }
fn ringColor(k: f32) -> vec3f { if (k < 0.5) { return vec3f(1.15,0.62,0.16); } if (k < 1.5) { return vec3f(0.62,0.40,1.45); } if (k < 2.5) { return vec3f(0.12,0.80,0.75); } if (k < 3.5) { return vec3f(0.62,0.85,0.06); } return vec3f(1.30,0.88,0.34); }
fn fxLine(p: vec2f, a: vec2f, b: vec2f) -> f32 { let q = p-a; let d = b-a; return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-5), 0.0, 1.0)); }
`;
const LEAN = 'fn fleetLean(p: vec3f, a: vec2f) -> vec3f { let c = cos(a); let s = sin(a); let q = vec3f(p.x, p.y*c.y-p.z*s.y, p.y*s.y+p.z*c.y); return vec3f(q.x*c.x-q.y*s.x, q.x*s.x+q.y*c.x, q.z); }';
const SWAY = 'fn fleetSway(p: vec3f, A: vec4f, t: f32, much: f32) -> vec3f { let k = max(p.y, 0.0); let s = much*k*k*0.012; let q = t*1.9+A.x*0.7+atan2(p.z, p.x)*1.3-k*0.35; return p+vec3f(sin(q)*s, sin(q*0.7)*s*0.35, cos(q*0.83)*s); }';
let noise = null;

/* host: see index.html. Metres and radians; a shape's +x is ahead, +y up, +z starboard, and y = 0 is the waterline.
   geometry  a BufferGeometry with normals; a 'color' attribute, if it has one, multiplies color
   color     [r, g, b], linear light, 0 to 1      emissive  [r, g, b], light of its own, 1 is bright by day and by night
   max       the most at once                     opacity   below 1 it is drawn see-through
   ride      'tilt' leans with the waves (ships), 'up' only rises and falls (tentacles, shots), 'drape' lies on the water vertex by vertex (shadows, rings, the rogue wave)
   fx        WGSL that paints the shape itself instead of color and emissive, see NOISE   front  true draws only the side that faces the eye   sway  how much it writhes, more the higher up
   tint      true hands fx the shape's own colour too, as C: red, green, blue, glow. A geometry with a 'pick' attribute draws each part marked 0, and of the others only those whose number is this one's seen
   lean   true lets each one pitch and roll by itself, see set, and lets a flash below zero put out its glow: for wrecks
   depth  true for an fx that is solid: it hides what is behind it, and leaves a gap with discard instead of cover 0
   length, width  how much water a tilting thing rests on   lift  metres added to every height */
export function createFleet(host, { geometry, color = [1, 1, 1], emissive = [0, 0, 0], max = 40, ride = 'tilt', length = 6, width = 2, lift = 0, opacity = 1, fx = '', front = false, sway = 0, tint = false, lean = false, depth = !fx && opacity === 1 }) {
  const { T, tsl, U, scene } = host, { attribute, wgslFn, wgsl, varying, vec2, vec3, float, positionWorld, cameraPosition } = tsl;
  const g = new T.InstancedBufferGeometry(); for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]); if (geometry.index) g.setIndex(geometry.index);
  const W = lean ? 12 : 8, data = new Float32Array(max * W), buf = new T.InstancedInterleavedBuffer(data, W); buf.setUsage(T.DynamicDrawUsage);
  g.setAttribute('iA', new T.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iB', new T.InterleavedBufferAttribute(buf, 4, 4)); if (lean) g.setAttribute('iC', new T.InterleavedBufferAttribute(buf, 2, 8)); g.instanceCount = 0;
  const A = attribute('iA', 'vec4'), B = attribute('iB', 'vec4'), tip = v => lean ? wgslFn(LEAN)({ p: v, a: attribute('iC', 'vec2') }) : v, p = tip(attribute('position', 'vec3')), mode = float(['up', 'tilt', 'drape'].indexOf(ride));
  const body = sway ? wgslFn(SWAY)({ p, A, t: U.W.y, much: float(sway) }).toVar() : 'pick' in geometry.attributes ? p.mul(tsl.select(attribute('pick', 'float').mul(attribute('pick', 'float').sub(B.z)).abs().lessThan(.1), 1, 0)) : p;
  const seat = seatOf(host, A, p, vec2(length / 2, width / 2), mode).toVar();                                    // kept, so that the waves are read once per vertex
  const m = new T.MeshBasicNodeMaterial({ side: front ? T.FrontSide : T.DoubleSide, transparent: !!fx || opacity < 1, depthWrite: depth }); m.fog = false;
  // a draped shape has its x and z in the seat already; the rest of it is the same
  m.positionNode = wgslFn(PLACE)({ seat, A, B, p: body, ride: mode });
  const alb = 'color' in geometry.attributes ? varying(attribute('color', 'vec3')).mul(vec3(...color)) : vec3(...color), b = varying(B);
  if (fx) {
    noise ??= wgsl(NOISE); m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor;
    const f = wgslFn(`fn fleetFx(p: vec3f, A: vec4f, B: vec4f, w: vec3f, N: vec3f, V: vec3f, t: f32${tint ? ', C: vec4f' : ''}) -> vec4f {${fx}}`, [noise])({ p: varying(p), A: varying(A), B: b, w: positionWorld, N: varying(wgslFn(TURN)({ seat, A, n: attribute('normal', 'vec3') })), V: cameraPosition.sub(positionWorld).normalize(), t: U.W.y, ...(tint ? { C: varying(tsl.vec4(attribute('color', 'vec3'), attribute('glow', 'float'))) } : {}) }).toVar();
    m.outputNode = tsl.vec4(f.xyz.clamp(0, 64).mul(U.ink.y), f.w.clamp(0, 1));       // the glow spreads one dot that is no number over the whole picture, and it goes black
  } else m.colorNode = wgslFn(COLOR, [host.lib, wgsl(host.src('wgsl-haze'))])({ n0: varying(wgslFn(TURN)({ seat, A, n: tip(attribute('normal', 'vec3')) })), alb0: alb, em: 'glow' in geometry.attributes ? vec3(...emissive).add(alb.mul(lean ? varying(attribute('glow', 'float')).mul(b.w.add(1).clamp(0, 1)) : varying(attribute('glow', 'float')))) : vec3(...emissive), flash: lean ? b.w.max(0) : b.w, wp: positionWorld, cam: cameraPosition, sun: U.sun, fl: U.fl, kz: U.k.z, lens: U.lens, ink: U.ink });
  if (!fx && opacity < 1) m.opacityNode = b.z.mul(opacity);
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);               // not on the mirror's layer, so never drawn twice
  return {
    mesh, max, count: 0,
    // place number i. size scales it all; tall its height alone; up lifts it; seen fades it if it is see-through; flash turns it white (0 to 1). pitch, bow up, and roll, to starboard, are for those that lean
    set(i, x, z, h = 0, size = 1, up = 0, tall = 1, seen = 1, flash = 0, pitch = 0, roll = 0) { if (i >= max) return; const o = i * W; if (lean) { data[o + 8] = pitch; data[o + 9] = roll; } data[o] = x; data[o + 1] = z; data[o + 2] = h; data[o + 3] = size; data[o + 4] = up + lift; data[o + 5] = tall; data[o + 6] = seen; data[o + 7] = flash; },
    // after the places of a frame are set, and count is how many to draw
    commit() { const n = Math.min(this.count, max); g.instanceCount = n; mesh.visible = n > 0; if (n) buf.needsUpdate = true; },
    dispose() { scene.remove(mesh); g.dispose(); m.dispose(); },
  };
}
let water = null; export const waterOf = tsl => water ??= tsl.wgsl(WATER);                                          // one node, or a shader that uses it twice declares it twice
export const seatOf = ({ tsl, U, sea }, A, p, foot, ride) => tsl.wgslFn(SEAT, [waterOf(tsl)])({ d0: sea.d[0], d1: sea.d[1], d2: sea.d[2], land: sea.land, rip: sea.wakes, sm: tsl.sampler(sea.d[0]), A, p, foot, ride, L: U.L, nn: U.nn, gap: U.gap, shelf: U.shelf, t: U.W.y, off: U.off, rc: U.rc, lz: U.lz });
