// Draws a voyage: reads the run and its events, and knows no rules. Bodies are in shapes.js; light, smoke and water are painted by small shaders, see fx in fleet.js.
// Danger is ember red and pointed, the player's magic ghost green and round. The camera never turns in a voyage, so a flat card can face it once and for all.
import { soft } from './fit.js';
import { ROUTE, place } from './route.js';
import { SPELLS } from './spells.js';
import { RING } from './run.js';
import { GALLEON } from './enemies.js';
import { BOSS } from './boss.js';
import { MODELS, LAMP } from './models.js';
import { createFleet } from './fleet.js';
import { facets, longboat, tentacle } from './shapes.js';
import { BEASTS } from './beasts.js';
import { PACK, RAMMER, SERPENT } from './hunters.js';
import { createGiants } from './giants.js';
import { createFinale } from './ending.js';

const N = -Math.PI / 2, TAU = Math.PI * 2, W = [1, 1, 1], WIDE = 160, HOOP = 46, DIP = .30, TURN = 1.3;             // half the storm's width; the radius a ring is drawn for, scaled to its island; how fast a lighthouse's beam sinks; how long its one fast turn takes
const GIANT = new Set(['witch', 'leviathan', 'face']), HUNTER = new Set(['rammer', 'pack', 'serpent']);                               // drawn in giants.js; the enemies of the later routes
const KIND = { yard: 0, shards: 1, merchant: 2, cursed: 3, light: 4 }, MARK = { yard: 'shipyard', shards: 'crystals', merchant: 'market', cursed: 'bones', light: 'lighthouse' };
// flat pieces: grid lies on the water, x ahead and z to the side; card faces the camera, 2 wide and 2 high; wall stands upright, facing the ship; disc is round
const grid = (x, X, nx, z, Z, nz) => { const f = [], a = i => x + (X - x) * i / nx, b = j => z + (Z - z) * j / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) f.push([W, [a(i), 0, b(j)], [a(i), 0, b(j + 1)], [a(i + 1), 0, b(j + 1)], [a(i + 1), 0, b(j)]]); return f; };
const card = () => [[W, [-1, -.816, .577], [1, -.816, .577], [1, .816, -.577], [-1, .816, -.577]]];
const wall = (w, h) => [[W, [-w, 0, 0], [w, 0, 0], [w, h, 0], [-w, h, 0]]];
const disc = (r, R, rings, n) => { const f = []; for (let i = 0; i < rings; i++) for (let k = 0; k < n; k++) { const a = r + (R - r) * i / rings, b = r + (R - r) * (i + 1) / rings, at = (q, j) => [Math.cos(j / n * TAU) * q, 0, Math.sin(j / n * TAU) * q]; f.push([W, at(a, k), at(a, k + 1), at(b, k + 1), at(b, k)]); } return f; };
// a wave 26 m wide that curls over, bowed back at the ends
function breaker() {
  const f = [], P = [[-9, 0], [-6, .5], [-3.4, 1.7], [-1.4, 3.3], [.2, 4.5], [1.7, 4.9], [2.9, 4.4], [3.2, 3.5], [2.4, 2.9], [1.7, 1.8], [2.2, .7], [3.4, 0]], n = 26, H = SPELLS.wave.half;
  const at = (p, i) => { const t = i / n * 2 - 1, k = Math.sqrt(Math.max(0, 1 - t * t * .97)); return [p[0] * (.45 + .55 * k) - t * t * 5, p[1] * k * (1 + .08 * Math.sin(i * 1.9)), t * H]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < P.length - 1; j++) f.push([W, at(P[j], i), at(P[j], i + 1), at(P[j + 1], i + 1), at(P[j + 1], i)]); return f;
}

// a wall of water 28 m wide that leans forward, with a skirt of foam before and behind it
function swellWall() { const f = [], P = [[-13, .05], [-8.5, .3], [-5.6, 1.5], [-3, 3.4], [-1.2, 4.7], [.6, 6], [2.2, 6.6], [2, 5.4], [1.3, 3.7], [1.4, 1.8], [2.4, .3], [6.5, .05]], n = 28, at = (p, i) => { const z = i - 14; return [p[0] - z * z * .018, p[1], z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < P.length - 1; j++) f.push([W, at(P[j], i), at(P[j], i + 1), at(P[j + 1], i + 1), at(P[j + 1], i)]); return f; }
// two sheets of water thrown aside from a beak at x = 7.6
function furrow() { const f = [], n = 12, m = 4, at = (i, j, s) => { const u = i / n, v = j / m, H = .3 + 2.1 * Math.sin(Math.PI * u ** .62), lean = Math.sin(Math.PI * Math.min(1, u * 1.2)); return [7.6 - 12.6 * u, H * Math.sin(v * 2.2) * 1.05, s * (.1 + 4.6 * u ** .8 + 3.1 * v ** 1.6 * lean)]; }; for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) f.push([W, at(i, j, s), at(i + 1, j, s), at(i + 1, j + 1, s), at(i, j + 1, s)]); return f; }

// the later dangers and skills
const MORE = {
  // where a broadside will go: a road of embers from the ship outwards, filling as the moment comes. flash is how near it is, tall how wide. With seen at 1.2 it does not fade towards its end, because the blow does not either. With seen at 2 the same strip is the pale path of a lighthouse, flash how strong
  aim: `
    if (B.z > 1.5) { let d = p.x/62.0; let q = p.z/B.y/(0.35+0.65*d); let m = fxCloud(vec2f(p.x*0.16+t*0.5, p.z*0.55)); let g = fxNoise(vec2f(p.x*0.45-t*0.7, p.z*1.7)); let a = exp(-q*q*3.2)*smoothstep(0.10, 0.34, d)*smoothstep(1.0, 0.72, d)*B.w; let chop = smoothstep(0.34, 0.66, m*0.65+g*0.35);
      return vec4f(vec3f(1.30,1.02,0.58)*a*(0.16+0.62*chop), a*(0.10+0.32*chop)); }
    let u = p.x/62.0; let z = abs(p.z)/B.y; let n = fxCloud(vec2f(p.x*0.18-t*1.6, p.z*0.35)); let edge = exp(-pow((z-0.93)*13.0, 2.0)); let k = fract(p.x*0.11-t*1.3-z*0.55); let barb = smoothstep(0.62, 0.95, k)*smoothstep(1.0, 0.86, z); let full = smoothstep(B.w+0.03, B.w-0.03, u)*smoothstep(1.0, 0.92, z);
    let fade = smoothstep(0.0, 0.08, u)*select(smoothstep(1.0, 0.80, u), smoothstep(1.0, 0.97, u), B.z > 1.1); let c = vec3f(1.55,0.17,0.028)*(edge*1.1+barb*0.45+full*(0.22+0.35*n)); return vec4f(c, clamp(edge*0.6+barb*0.25+full*0.35, 0.0, 0.8))*fade*(0.6+0.4*B.w);`,
  // a ring of shot is coming: the two dark ways out are along x
  eye: `
    let r = length(p.xz); let a = abs(atan2(p.z, p.x)); let out = min(a, 3.14159-a); let open = smoothstep(0.42, 0.62, out); let e = 44.0*B.w; let n = fxCloud(p.xz*0.12+vec2f(t*0.4, 0.0)); let k = fract(atan2(p.z, p.x)*24.0/6.28318+0.5); let ray = smoothstep(0.30, 0.0, abs(k-0.5));
    let rim = exp(-abs(r-e)*0.55)+exp(-abs(r-44.0)*1.4)*0.55; let c = vec3f(1.55,0.17,0.028)*(rim*0.9+ray*0.30*smoothstep(e+1.0, e-6.0, r)+0.10*n)*open; return vec4f(c, clamp(rim*0.5+ray*0.2+0.18, 0.0, 0.8)*open)*smoothstep(46.0, 43.5, r)*smoothstep(4.0, 9.0, r);`,
  // a splinter of black iron, hot at the back: ours are round, theirs are pointed. flash is the way it flies on the screen
  ball: `
    let u = vec2f(p.x, p.y/0.816); let d = vec2f(cos(B.w), sin(B.w)); let l = dot(u, d); let s = abs(u.x*d.y-u.y*d.x); let n = fxNoise(vec2f(l*5.0+t*14.0, s*9.0+A.x));
    let wide = 0.25*select((0.80-l)/0.95, (l+0.45)/0.30, l < -0.15); let e = s-wide; let core = smoothstep(0.03, -0.03, e); let rim = exp(-abs(e)*13.0)*smoothstep(0.98, 0.78, l)*smoothstep(-0.98, -0.40, l);
    let tail = exp(-s*s*22.0/max(1.15+l*0.9, 0.2))*smoothstep(0.05, -0.55, l)*smoothstep(-1.0, -0.62, l)*(0.6+0.7*n); let hot = core*smoothstep(0.10, -0.42, l);
    return vec4f(vec3f(0.04,0.006,0.004)*core+vec3f(1.9,0.50,0.09)*hot+vec3f(1.9,0.24,0.035)*(rim*0.95+tail*0.85), clamp(core+rim*0.6+tail*0.5, 0.0, 1.0));`,
  // fog called up by the player: pale, green where it is thin, thicker at its edge so that the ship stays clear
  fog: `
    let r = length(p.xz)/33.0; let n = fxCloud(p.xz*0.10+vec2f(t*0.35, -t*0.2)); let m = fxCloud(p.xz*0.23-vec2f(t*0.3, t*0.12)+n*1.5); let a = smoothstep(0.12, 0.60, r)*smoothstep(1.0, 0.74, r+(n-0.5)*0.30)*(0.35+0.75*m); let rim = smoothstep(0.25, 0.05, abs(r+(n-0.5)*0.30-0.86));
    return vec4f(mix(vec3f(0.16,0.24,0.23), vec3f(0.44,0.60,0.55), m)*a+vec3f(0.05,0.55,0.30)*rim*0.28, clamp(a, 0.0, 0.86))*B.z;`,
  // the cursed wind in her sails: torn spray that overtakes the ship
  gustline: `
    let q = vec2f(p.x*0.16-t*2.6, p.z*0.62+0.5*sin(p.x*0.21-t*1.7)); let n = fxCloud(q); let m = fxCloud(q*2.3+vec2f(-t*1.9, 4.0)); let s = smoothstep(0.56, 0.74, n*0.72+m*0.34);
    let fade = smoothstep(17.0, 7.0, abs(p.x))*smoothstep(8.5, 3.5, abs(p.z))*smoothstep(1.6, 3.4, length(p.xz*vec2f(0.45, 1.0))); return vec4f(mix(vec3f(0.05,0.42,0.26), vec3f(0.42,0.95,0.66), m)*s, s*0.55)*fade*B.z;`,
  // a whirlpool of the player's: the sea open down to the ships it took before. One heavy arm and scraps of foam, a black hole, a thin broken lip of ghost light. tall is how open it is; seen fades it. With flash at 2 and more it is the torn ring a geyser leaves, flash - 2 its age
  whirl: `
    let r = length(p.xz); let a = atan2(p.z, p.x); let g = fxCloud(p.xz*0.34+A.xy*0.1);
    if (B.w > 1.5) { let b = B.w-2.0; let e = 25.0*sqrt(b); let d = r-e+(g-0.5)*7.0; let n = fxCloud(vec2f(cos(a), sin(a))*7.0+vec2f(r*0.22-b*3.0, 0.0)); let torn = smoothstep(0.40, 0.58, n+0.16*(1.0-b)); let rim = smoothstep(2.6, 0.2, d)*smoothstep(-6.5*(1.1-b), 0.0, d)*torn; let trough = smoothstep(1.0, -4.0, d)*(1.0-b)*0.45;
      return vec4f(vec3f(0.27,0.50,0.43)*rim*0.85+vec3f(0.01,0.42,0.20)*rim*rim*0.5+vec3f(0.0,0.03,0.03)*trough, clamp(rim*0.8+trough, 0.0, 0.9))*B.z*smoothstep(27.0, 25.0, r); }
    let s = a+3.9*log(r+3.0)-t*1.5; let q = vec2f(cos(s), sin(s)); let n = fxCloud(q*4.2+vec2f(r*0.13, t*0.25)); let u = t*1.5; let v = vec2f(p.x*cos(u)+p.z*sin(u), p.z*cos(u)-p.x*sin(u)); let patch1 = fxCloud(v*0.42+n*1.6); let fine = fxCloud(q*6.0+vec2f(r*0.22, 7.0)+v*0.12); let far = r/26.0;
    let hole = smoothstep(9.3, 8.1, r+(g-0.5)*3.4); let open = smoothstep(0.98, 0.42, far+(g-0.5)*0.30);
    let off = abs(fract(s/6.28318)-0.5); let arm = smoothstep(0.03, -0.05, off-0.115+far*0.055+(n-0.5)*0.16+(patch1-0.5)*0.22)*smoothstep(0.97, 0.80, far+(g-0.5)*0.3)*(0.45+0.75*smoothstep(0.34, 0.60, fine));
    let scrap = smoothstep(0.63, 0.70, patch1*0.7+fine*0.3)*smoothstep(0.92, 0.70, far)*0.8; let foam = clamp(arm+scrap, 0.0, 1.0)*(1.0-hole);
    let lip = exp(-pow((r-9.0+(g-0.5)*3.4)*2.3, 2.0))*smoothstep(0.50, 0.60, fxCloud(q*2.1+vec2f(3.0, t*0.2)));
    let fall = hole*smoothstep(4.2, 8.6, r)*smoothstep(1.5, -5.0, p.z)*smoothstep(0.42, 0.75, fxNoise(vec2f(a*9.0, r*0.5+t*2.2)));
    let c = vec3f(0.002,0.022,0.028)*open*0.75*(1.0-hole)+vec3f(0.23,0.40,0.36)*foam*0.62+vec3f(0.01,0.62,0.28)*lip*0.80+vec3f(0.004,0.075,0.055)*fall;
    let k = B.z; return vec4f(c*k, clamp(max(open*0.62*smoothstep(1.0, 0.35, far)+foam*0.5, hole*0.99), 0.0, 0.99)*k);`,
  // all that is drowned and comes back for the player, see phantom in models.js: black wood and rags the sea shows through, ghost light only in C.w. flash: whole steps of eight are how much water pours off, the rest that she has just fired
  phantom: `
    let wet = floor(B.w)*0.125; let shot = fract(B.w); let x = p.x*1.4+p.z; if (C.x > 1.5) { let n = fxNoise(vec2f(x*3.4, p.y*0.55+t*7.0)); let a = smoothstep(0.50, 0.74, n)*C.y*wet*B.z; return vec4f(vec3f(0.22,0.52,0.42)*a, a*0.6); }
    let n = fxCloud(vec2f(x*0.7, p.y*1.7)); let side = 0.5+0.5*clamp(N.x*0.35+N.y*0.55+N.z*0.65, -1.0, 1.0); let f = pow(1.0-abs(dot(normalize(N), V)), 2.0); let rag = step(0.4, C.x); let run = smoothstep(0.60, 0.80, fxNoise(vec2f(x*2.6, p.y*0.32+t*2.6)))*(0.10+0.90*wet); let g = C.w*(0.86+0.14*sin(t*2.3+p.x));
    let c = mix(mix(vec3f(0.001,0.010,0.012), vec3f(0.008,0.052,0.044), side*side), mix(vec3f(0.005,0.050,0.042), vec3f(0.022,0.165,0.120), side), rag)*(0.55+0.9*n)+vec3f(0.02,0.30,0.16)*f*0.35+vec3f(0.20,0.46,0.38)*run*0.55+vec3f(0.05,1.0,0.46)*g*0.85+vec3f(0.65,0.85,0.70)*max(g-1.25, 0.0)+vec3f(0.3,1.0,0.6)*shot*(0.15+g*0.5);
    let a = clamp(mix(0.90, 0.40+0.45*n, rag)+g*0.2, 0.0, 0.96)*smoothstep(-0.9, 0.7, p.y)*B.z; return vec4f(c*a, a);`,
  // her light on the water, and the track she leaves in it. flash: she runs a foe down, and the sea stays torn open behind her
  haunt: `
    let z = abs(p.z); let n = fxCloud(vec2f(p.x*0.35+t*2.2, p.z*0.6)); let m = fxCloud(p.xz*0.75+vec2f(t*1.4, 0.0)); let edge = smoothstep(9.0, 6.0, abs(p.x+3.5)-5.5)*smoothstep(6.0, 4.6, z); let fade = smoothstep(-15.0, -3.0, p.x);
    if (B.w > 0.5) { let gash = 0.7+max(3.0-p.x, 0.0)*0.16+(m-0.5)*2.4; let d = z-gash; let deep = smoothstep(0.35, -0.5, d)*smoothstep(4.5, 1.5, p.x)*fade; let lip = exp(-abs(d-0.2)*1.9)*smoothstep(0.36, 0.56, n)*smoothstep(6.0, 3.0, p.x)*fade; let glow = exp(-abs(d+0.3)*3.0)*deep;
      return vec4f(vec3f(0.0,0.014,0.016)*deep+vec3f(0.24,0.46,0.38)*lip*0.8+vec3f(0.02,0.80,0.38)*glow*0.55, clamp(deep*0.94+lip*0.6, 0.0, 0.96))*B.z*edge; }
    let hull = length(vec2f((p.x+0.2)/6.4, p.z/2.3)); let shade = smoothstep(1.12, 0.85, hull); let pool = exp(-abs(length(vec2f((p.x+4.2)/3.6, p.z/2.6))-0.95)*3.0)*0.26*(1.0-shade*0.8); let arm = 1.7+max(4.4-p.x, 0.0)*0.17; let v = exp(-abs(z-arm+(m-0.5)*0.9)*2.6)*smoothstep(0.46, 0.62, n)*fade*smoothstep(8.0, 4.0, p.x);
    return vec4f(vec3f(0.03,0.80,0.40)*pool*(0.5+0.8*n)+vec3f(0.25,0.44,0.38)*v*0.75, clamp(shade*0.86+v*0.5, 0.0, 1.0))*B.z*edge;`,
  // the turning light of a lighthouse: two beams from the lamp, sinking to the sea, soft at the sides. flash: how strong; the one behind goes out as it grows
  sweep: `
    let d = abs(p.x); let wide = 0.9+d*0.105; let q = length(vec2f(p.z, (p.y+d*DIP)*1.6))/wide; let n = fxNoise(vec2f(d*0.16-t*1.3, p.z*0.35+A.x)); let core = exp(-q*q*2.4); let a = core*pow(clamp(1.0-d/62.0, 0.0, 1.0), 1.4)*smoothstep(1.2, 3.0, d)*(0.70+0.45*n)*mix(1.0, step(0.0, p.x), B.w);
    return vec4f(vec3f(1.60,0.98,0.34)*a*(0.42+0.75*B.w)+vec3f(1.6,1.35,0.85)*a*a*0.35, a*0.10)*B.z;`.replace('DIP', DIP.toFixed(2)),
  // what swims below. flash: 0 the serpent, a long band that winds; 1 one of a pack; 2 the same with its fin out, and the crease the fin draws. The shape tells which it is; only the water beside it is lighter
  shade: `
    let k = B.w; let n = fxCloud(p.xz*vec2f(0.55, 0.8)+A.w*3.0+vec2f(t*0.7, 0.0)); if (k < 0.5) {
      let u = clamp((p.x+10.5)/21.0, 0.0, 1.0); let mid = sin(p.x*0.68-t*2.4)*1.9*(1.1-u*0.65); let wide = (0.20+0.85*smoothstep(0.0, 0.60, u)+0.65*exp(-pow((u-0.93)*14.0, 2.0)))*smoothstep(0.0, 0.08, u)*smoothstep(1.0, 0.965, u); let d = abs(p.z-mid)-wide+(n-0.5)*0.5;
      let body = smoothstep(0.45, -0.35, d); let edge = exp(-abs(d-0.55)*1.9)*smoothstep(0.44, 0.62, n)*smoothstep(0.0, 0.15, u)*smoothstep(1.0, 0.93, u); let eye = exp(-pow(length(vec2f(p.x-8.7, abs(p.z-mid)-0.75))*2.6, 2.0));
      return vec4f(vec3f(0.20,0.32,0.34)*edge*0.75+vec3f(1.1,0.10,0.015)*eye, clamp(body*0.90+edge*0.45, 0.0, 0.95))*B.z; }
    let bend = sin(p.x*0.9-t*7.0)*0.28*(1.2-p.x*0.3); let q = vec2f(p.x*0.52, (p.z-bend)*1.15/(0.55+0.28*clamp(p.x+1.2, 0.0, 1.8))); let body = smoothstep(1.12, 0.75, length(q)); let tail = smoothstep(0.28, 0.10, abs(abs(p.z-bend)-(-1.6-p.x)*0.55))*step(p.x, -1.5)*step(-2.8, p.x);
    var c = vec3f(0.0); var a = max(body, tail)*0.86; if (k > 1.5) { let arm = 0.25+max(1.1-p.x, 0.0)*0.30; let v = exp(-abs(abs(p.z)-arm)*4.2)*smoothstep(-7.0, -0.5, p.x)*smoothstep(1.7, 0.8, p.x)*smoothstep(0.34, 0.58, n); c = vec3f(0.42,0.52,0.52)*v; a = max(a, v*0.8); }
    return vec4f(c, a)*B.z;`,
  // a warned blow in a circle of radius 1, scaled to what it harms: the rim is where that ends. tall: 0 lightning, barbs of ember that close on the point it will hit; 1 something comes up, teeth on every side that shut, some gone and one of them a broken mast; 3 what is left when it has landed, 4 the same without its embers. flash: how near it is, or how old
  mark: `
    let r = length(p.xz); let a = atan2(p.z, p.x); let R = A.w; let n = fxCloud(p.xz*R*0.30+A.xy+vec2f(t*0.5, 0.0)); let k = B.w; let inside = smoothstep(1.0, 0.985, r);
    if (B.y > 2.5) { let e = 0.45+0.78*sqrt(k); let d = (r-e+(n-0.5)*0.42)*R; let q = fxCloud(p.xz*R*0.42*(1.0-0.35*k)+A.yx+vec2f(0.0, t*0.6))*0.8+fxCloud(vec2f(cos(a), sin(a))*2.4+A.xy)*0.2; let foam = smoothstep(1.3, 0.2, d)*smoothstep(-4.2, -0.2, d)*smoothstep(0.38, 0.56, q); let deep = smoothstep(0.5, -2.0, d)*(1.0-k)*0.70; let spark = smoothstep(0.80, 0.90, fxNoise(p.xz*R*1.1+A.yx))*deep*step(B.y, 3.5);
      return vec4f(vec3f(0.36,0.42,0.43)*foam*0.85+vec3f(1.5,0.20,0.03)*spark, clamp(foam*0.8+deep, 0.0, 0.92))*(1.0-k*k)*smoothstep(1.28, 1.15, r); }
    let rim = exp(-pow((r-0.965)*R*3.0, 2.0))+exp(-abs(r-0.965)*R*0.9)*0.30; let beat = 0.80+0.20*sin(t*9.0+k*14.0); var hit = 0.0; var hole = 0.30; var hot = 0.0;
    if (B.y < 0.5) {
      // seven crooked cracks that run in from the rim, each at its own pace, and fork on the way
      var d = 9.0; for (var i = 0; i < 7; i++) { let h = fxHash(vec2f(f32(i), 5.0)); let g = f32(i)*0.8976+h*0.7; let u = dot(p.xz, vec2f(cos(g), sin(g))); let v = p.z*cos(g)-p.x*sin(g); let much = 1.0-u; let end = (0.16+0.84*k)*(0.70+0.30*h);
        let bend = (fxNoise(vec2f(u*5.0+h*40.0, 1.0))-0.5)*0.42*(1.0-abs(u*2.0-1.0))+(fxNoise(vec2f(u*15.0+h*9.0, 4.0))-0.5)*0.10; let limb = abs(v-bend)-0.085*clamp((end-much)/end, 0.0, 1.0); let fork = abs(v-bend-(0.75-u)*(h-0.45)*1.5)-0.045*clamp((end-much)/end, 0.0, 1.0)*step(u, 0.75); d = min(d, select(9.0, min(limb, select(9.0, fork, u < 0.75)), u > 0.0 && much < end)); }
      hit = smoothstep(0.022, -0.012, d)*inside+exp(-max(d, 0.0)*11.0)*0.35*inside+smoothstep(1.0-0.30*k, 1.0, r+(n-0.5)*0.25)*0.5*inside; hot = exp(-r*R*(2.6-1.7*k))*(0.4+k);
    } else {
      let q = (a+3.14159)*17.0/6.28318; let id = floor(q); let h = fxHash(vec2f(id, 11.0+floor(A.x))); let g = fxHash(vec2f(id, 23.0+floor(A.y))); let c = fract(q)-0.5+(g-0.5)*0.30; let deep = 1.0-r; let long = (0.13+0.74*k*k)*(0.40+0.72*h)*step(0.17, g);
      let bent = c+(h-0.5)*deep*0.9; hit = smoothstep(0.05, -0.03, abs(bent)-0.46*(1.0-deep/max(long, 0.01)))*step(deep, long)*step(0.001, long)*inside;
      let u = 1.0-dot(p.xz, vec2f(0.53, -0.848)); let v = dot(p.xz, vec2f(0.848, 0.53)); let reach = 0.22+0.86*k*k; let pole = max(abs(v)-0.045*(1.2-u/reach), max(u-reach+abs(v+0.02)*2.0, 0.0)); let yard = max(abs(u-reach*0.62-v*0.35)-0.028, abs(v)-0.21); hit = max(hit, smoothstep(0.012, -0.008, min(pole, yard))*inside); hole = 0.42+0.45*smoothstep(0.9, 0.2, r);
    }
    let c = vec3f(1.55,0.17,0.028)*(rim*beat*1.15+hit*(0.42+0.55*n)*(0.65+0.5*k))+vec3f(1.6,0.75,0.25)*hot; return vec4f(c, clamp(max(hole*inside*(0.5+0.5*k), max(rim*0.7, hit*0.72)), 0.0, 0.95))*B.z;`,
  // lightning that comes down on the ship's part of the sea: thin, broken in straight pieces, with limbs that die on the way. It ends on the point the mark was drawn round. tall 1; flash: its number
  stroke: `
    let y = p.y; let s = B.w*13.0; let foot = smoothstep(0.0, 7.0, y); let j = y*0.30+s; let i = floor(j); let f = j-i; let a = mix(fxHash(vec2f(i, 1.0)), fxHash(vec2f(i+1.0, 1.0)), f)-0.5; let j2 = y*1.15+s; let i2 = floor(j2); let b = mix(fxHash(vec2f(i2, 2.0)), fxHash(vec2f(i2+1.0, 2.0)), j2-i2)-0.5; let line = (a*4.6+b*1.3)*foot; let d = abs(p.x-line);
    var limb = 9.0; for (var k = 0; k < 3; k++) { let top = 12.0+f32(k)*9.0+4.0*fxHash(vec2f(s, f32(k)+7.0)); let down = top-y; let way = select(-1.0, 1.0, fract(f32(k)*0.5+s*0.5) < 0.4); if (down > 0.0 && down < 8.5) { limb = min(limb, abs(p.x-line-way*down*0.42-b*1.6*min(down, 1.0))+0.05+down*0.02); } }
    let pool = exp(-length(vec2f(p.x*0.55, y*1.3))*1.1); let up = smoothstep(56.0, 34.0, y); let core = exp(-d*d*16.0); let side = exp(-limb*limb*50.0)*0.75; return vec4f(vec3f(1.12,1.43,1.95)*(core+side)+vec3f(0.22,0.38,0.66)*(exp(-d*1.5)*0.38+exp(-limb*3.0)*0.16)+vec3f(1.6,0.95,0.60)*pool, clamp(core+side*0.6, 0.0, 0.8))*up*smoothstep(7.0, 5.5, abs(p.x))*B.z;`,
  // the water a rammer throws up when it charges: two torn sheets from the beak, lit from below by the iron
  plough: `
    let u = clamp((7.6-p.x)/12.6, 0.0, 1.0); let v = clamp((abs(p.z)-0.1-4.6*pow(u, 0.8))/2.6, 0.0, 1.0); let n = fxCloud(vec2f(u*5.0-t*3.2, v*1.1+sign(p.z)*3.0)); let line = fxCloud(vec2f(p.x*0.9+t*7.0, p.z*0.9));
    let a = smoothstep(0.02, 0.14, n*0.95+line*0.75-v*0.85-0.16-u*0.18)*smoothstep(1.0, 0.72, u); let c = mix(vec3f(0.020,0.045,0.058), vec3f(0.50,0.57,0.58), smoothstep(0.38, 0.66, line*0.6+n*0.45+v*0.12))+vec3f(1.6,0.20,0.03)*exp(-u*4.5)*(0.30+0.5*n)*(1.0-v*0.5); return vec4f(c*a, a*0.95)*B.z;`,
  // a wall of the sea's own water: black, cold as slate, foam drawn up its face in streaks, its crest torn into points that lean forward with a thin lip of embers. flash: metres to each side. Solid, so from behind its back hides what is before it
  surge: `
    let side = B.w-abs(p.z); let n = fxCloud(vec2f(p.z*0.30+A.w, t*0.55)); let m = fxNoise(vec2f(p.z*1.35, t*1.3+7.0)); let end = smoothstep(-0.2, 4.5, side); let j = p.z*0.34+(n-0.5)*1.3; let peak = 1.0-abs(fract(j)*2.0-1.0); let top = 6.1*sqrt(end)*(0.58+0.18*n+0.07*m+(0.16+0.24*fxHash(vec2f(floor(j), 3.0)))*pow(peak, 1.4)); let y = p.y;
    let q = vec2f(p.z*0.55, p.x*0.30+y*0.55); let f = fxCloud(q*vec2f(1.6, 0.8)+vec2f(0.0, t*1.6*sign(p.x-0.6))); let line = fxNoise(vec2f(p.z*2.3+f*2.0, y*0.45+p.x*0.25-t*2.4));
    if (side < 0.0 || y > top) { discard; }
    if (y < 0.55) { let far = max(max(p.x-1.8, -p.x-6.5), 0.0); let froth = fxCloud(vec2f(p.z*0.75+A.w, p.x*0.62-t*1.3)); if (froth < 0.33+far*0.062+0.30*(1.0-end)) { discard; } return vec4f(mix(vec3f(0.09,0.13,0.15), vec3f(0.40,0.46,0.46), smoothstep(0.42, 0.62, froth)), 1.0); }
    let up = fxNoise(vec2f(p.z*1.5+n*3.0+f*1.2, y*0.30+p.x*0.10-t*1.5)); let fine = fxNoise(vec2f(p.z*6.0, y*0.5-t*2.3)); var c = mix(vec3f(0.005,0.034,0.046), vec3f(0.018,0.150,0.185), smoothstep(0.4, 5.0, y)*(0.35+0.85*f)); c = mix(c, vec3f(0.12,0.27,0.31), smoothstep(0.60, 0.88, up*0.80+fine*0.24)*(0.35+0.45*f));
    let lip = top-y; let torn = smoothstep(0.38, 0.60, f*0.6+fine*0.45)*smoothstep(1.0+2.2*step(p.x, 0.6), 0.3, lip); c = mix(c, vec3f(0.42,0.49,0.50), torn*0.85); let hot = smoothstep(0.30, 0.06, lip)*(0.60+0.40*smoothstep(0.35, 0.60, m)); c = mix(c, vec3f(1.75,0.24,0.034), hot); return vec4f(c+vec3f(0.9,0.09,0.01)*exp(-lip*0.9)*0.08, 1.0);`,
};

const FX = {
  // the pit a tentacle comes from: water sinking in a spiral, foam drawn into it, a rim of embers with 12 points over the 6 m that hurt. tall: 0 while it is only a warning, 1 when it is up
  pit: `
    let r = length(p.xz); let a = atan2(p.z, p.x); let s = a+9.0/(r+1.6)-t*(0.8+B.y); let q = vec2f(cos(s), sin(s))*r*0.55; let n = fxCloud(q+A.xy);
    let hole = smoothstep(7.4, 3.4, r+(n-0.5)*3.0); let arms = smoothstep(0.50, 0.95, 0.5+0.5*sin(s*3.0+n*4.0))*smoothstep(1.0, 3.5, r)*smoothstep(8.6, 5.0, r);
    let k = (a+t*0.22)*12.0/6.28318; let tri = 1.0-abs(fract(k)*2.0-1.0); let e = 5.9+3.3*pow(tri, 2.3)*(0.8+0.35*fxHash(vec2f(floor(k), 3.0)));
    let rim = smoothstep(e, e-0.45, r)*smoothstep(4.7, 6.4, r+(n-0.5)*1.4); let beat = mix(0.70+0.30*sin(t*5.0), 0.85, B.y);
    let glow = exp(-abs(r-6.1)*0.9)*0.35; let c = vec3f(0.12,0.20,0.20)*arms*0.5+vec3f(1.45,0.11,0.018)*rim*beat*(0.55+0.8*n)+vec3f(0.9,0.09,0.01)*glow*beat;
    return vec4f(c, clamp(max(hole*0.94, max(rim*0.9, arms*0.5)), 0.0, 1.0))*B.z;`,
  // round a longboat: shadow on the water, fire shining through the planks, a white V behind
  wake: `
    let z = abs(p.z); let n = fxCloud(vec2f(p.x*0.9+t*6.0, p.z*1.3)+A.w*7.0); let hull = length(vec2f(p.x/4.9, p.z/1.9)); let shade = smoothstep(1.35, 0.7, hull);
    let arm = 0.9+max(3.4-p.x, 0.0)*0.17; let fade = smoothstep(-10.0, 0.5, p.x)*smoothstep(4.6, 3.0, p.x); let v = exp(-abs(z-arm)*3.4)*smoothstep(0.42, 0.66, n);
    let churn = smoothstep(1.3, 0.2, z)*smoothstep(-3.0, -4.6, p.x)*smoothstep(0.42, 0.66, n); let foam = clamp((v+churn*0.8)*fade, 0.0, 1.0); let fire = exp(-max(hull-0.8, 0.0)*2.6)*(0.75+0.25*sin(t*3.1+A.w*9.0+p.x*0.3))*smoothstep(5.0, 3.0, abs(p.x))*smoothstep(5.0, 2.5, z);
    return vec4f(vec3f(0.34,0.44,0.43)*foam*0.75+vec3f(0.85,0.10,0.012)*fire*0.50, clamp(shade*0.80+foam*0.6, 0.0, 1.0));`,
  // the ship's own shot: a small spirit with a tail
  spirit: `
    let k = clamp((p.x+7.5)/8.0, 0.0, 1.0); let n = fxNoise(vec2f(p.x*1.1+t*16.0, p.z*1.5)); let z = p.z+sin(p.x*1.5+t*14.0)*0.22*(1.0-k); let thick = 0.10+0.62*k*k;
    let tail = exp(-z*z/(thick*thick))*k*k*(0.45+0.9*n)*smoothstep(1.0, 0.3, p.x); let head = exp(-dot(p.xz, p.xz)*2.6); let halo = exp(-length(p.xz)*1.5)*0.45;
    return vec4f(vec3f(0.10,1.05,0.46)*(tail+halo)+vec3f(0.75,1.30,0.95)*head*1.3, clamp(tail*0.35+head*0.8, 0.0, 1.0))*smoothstep(1.9, 1.0, abs(p.z))*smoothstep(1.9, 1.0, p.x);`,
  // the rogue wave: dark glass below, ghost light where it is thin, foam torn off the crest, faces of streaming water
  wave: `
    let y = p.y/4.9; let run = p.x*0.35+p.y; let n = fxCloud(vec2f(p.z*0.55, run*0.55-t*2.6)); let line = fxNoise(vec2f(p.z*2.6+n*2.0, run*0.35-t*3.4)); let back = smoothstep(-2.0, -9.0, p.x);
    var c = mix(vec3f(0.004,0.055,0.060), vec3f(0.02,0.42,0.30), smoothstep(0.05, 0.85, y+(n-0.5)*0.35)); c += vec3f(0.05,0.95,0.52)*pow(clamp(y, 0.0, 1.0), 2.0)*(0.35+0.5*n);
    c = mix(c, c*0.45, smoothstep(0.62, 0.40, line)*0.55); let foam = smoothstep(0.50, 0.62, n*0.62+y*0.52-0.05)+smoothstep(0.62, 0.78, n)*back*0.8; let lit = 0.55+0.45*clamp(N.y+N.z*0.4, 0.0, 1.0); c = mix(c, vec3f(0.80,1.10,0.95)*lit, clamp(foam, 0.0, 1.0));
    let a = smoothstep(13.0, 10.0, abs(p.z))*smoothstep(0.0, 0.10, y+0.02+back*0.0)*mix(0.96, 0.35, back)*B.z; return vec4f(c*a, a);`,
  // what the wave leaves behind it
  froth: `
    let n = fxCloud(vec2f(p.x*0.55+t*1.2, p.z*0.7)); let old = clamp((4.0-p.x)/24.0, 0.0, 1.0); let side = abs(p.z)+(1.0-old)*0.0; let bow = p.x+side*side*0.030; let a = smoothstep(0.38+old*0.32, 0.56+old*0.34, n+0.10)*smoothstep(4.5, 2.5, bow)*smoothstep(13.0, 9.0, side)*(1.0-old)*B.z;
    let g = exp(-abs(bow-3.0)*0.35)*smoothstep(14.0, 8.0, side)*0.35*B.z; return vec4f(vec3f(0.26,0.66,0.52)*a*0.8+vec3f(0.03,0.75,0.40)*g, a*0.8);`,
  // water turning round the ship: bright at its edge, thin currents over it, whiter when it is struck
  shield: `
    let f = pow(1.0-abs(dot(normalize(N), V)), 2.4); let s = p.xz/(1.15+p.y)*2.4; let u = t*0.55; let q = vec2f(s.x*cos(u)-s.y*sin(u), s.x*sin(u)+s.y*cos(u)); let n = fxCloud(q*1.3+vec2f(0.0, t*0.35)); let ridge = 1.0-abs(n*2.0-1.0); let line = smoothstep(0.86, 0.985, ridge);
    let foot = exp(-max(p.y, 0.0)*7.0); let on = B.z; let c = vec3f(0.05,0.85,0.45)*(f*1.15+line*0.55+foot*0.55)+vec3f(0.65,1.10,0.90)*(line*line*0.45+f*f*0.5)+vec3f(1.0,1.2,1.1)*B.w*(0.25+f); return vec4f(c, 0.10+0.25*f+0.25*line)*on*smoothstep(-0.12, 0.02, p.y);`,
  // one leap of the lightning. The card is as long as the leap, so A.w turns it into metres; tall is its number
  chain: `
    let L = A.w; let u = p.x+0.5; let x = u*L; let pin = sin(clamp(u, 0.0, 1.0)*3.14159); let j = floor(t*9.0)*3.7+B.y*11.0; let z = p.z*L;
    let path = ((fxNoise(vec2f(x*0.30, j))-0.5)*5.0+(fxNoise(vec2f(x*1.1, j+5.0))-0.5)*2.2+(fxNoise(vec2f(x*3.4, j+9.0))-0.5)*0.7)*min(pin*1.6, 1.0); let path2 = path+((fxNoise(vec2f(x*0.45, j+20.0))-0.5)*5.0+(fxNoise(vec2f(x*2.0, j+31.0))-0.5)*1.4)*pin;
    let d = abs(z-path); let d2 = abs(z-path2); let inside = step(abs(p.x), 0.5); let core = exp(-d*d*26.0); let thin = exp(-d2*d2*60.0)*0.6; let halo = exp(-d*1.15)*0.55+exp(-d2*2.2)*0.16;
    return vec4f(vec3f(0.95,1.35,1.15)*(core*1.5+thin)+vec3f(0.06,0.95,0.50)*halo, clamp(core*0.8+halo*0.25, 0.0, 1.0))*B.z*inside*smoothstep(0.5, 0.40, abs(p.z));`,
  // short lights, by kind: 0 struck, red and pointed; 1 a hit of the player's, a round blot that breaks into drops; 2 something sinks; 5 a geyser; 6 the same of black water, theirs. seen fades it, flash is kind + age
  burst: `
    let kind = floor(B.w); let a = fract(B.w); let u = vec2f(p.x, p.y/0.816); let r = length(u); let g = atan2(u.y, u.x); let edge = smoothstep(1.0, 0.8, r); let n = fxCloud(u*2.6+A.xy*0.3+vec2f(0.0, -a*1.5));
    if (kind < 0.5) { let k = g*11.0/6.28318+A.x; let tri = 1.0-abs(fract(k)*2.0-1.0); let e = sqrt(a)*(0.40+0.60*pow(tri, 1.5)*(0.6+0.4*fxHash(vec2f(floor(k), 1.0)))); let s = smoothstep(e, e-0.10, r)*smoothstep(a*0.75-0.05, a*0.75+0.20, r+(1.0-a)*0.2); return vec4f(mix(vec3f(1.7,0.16,0.03), vec3f(1.8,0.95,0.35), smoothstep(e*0.7, 0.0, r))*s, s*0.8)*B.z*edge; }
    if (kind < 1.5) { let q = sqrt(a); var d = r-0.44*(1.0-0.9*a)*smoothstep(-0.12, 0.10, a)-(n-0.5)*0.16; for (var i = 0; i < 5; i++) { let h = fxHash(vec2f(f32(i), floor(A.x))); let w = f32(i)*1.2566+h*0.9+A.y; d = min(d, length(u-vec2f(cos(w), sin(w)*0.8+0.25-0.55*a)*q*(0.50+0.32*h))-(0.17-0.09*h)*(1.05-a)); }
      let blot = smoothstep(0.03, -0.03, d); let deep = smoothstep(0.0, -0.22, d); return vec4f(mix(vec3f(0.01,0.24,0.10), vec3f(0.03,0.58,0.25), deep)*blot+vec3f(0.02,0.50,0.24)*exp(-max(d, 0.0)*9.0)*0.30, blot*0.85)*B.z*edge; }
    if (kind < 2.5) { let up = vec2f(u.x, u.y-a*0.35); let q = length(up); let smoke = smoothstep(0.35+0.55*a, 0.10+0.35*a, q+(n-0.5)*0.75)*0.85; let spit = smoothstep(0.80, 0.90, fxNoise(vec2f(g*7.0, r*7.0-a*9.0)))*smoothstep(0.95*sqrt(a)+0.05, 0.30, r); let w = length(vec2f(u.x, (u.y+0.12)*1.75)); let ring = smoothstep(0.16, 0.0, abs(w-0.25-0.60*sqrt(a)))*smoothstep(0.35, 0.62, n+0.12);
      let hot = exp(-q*q*16.0)*(1.0-a); return vec4f(vec3f(0.035,0.028,0.045)*smoke+vec3f(1.6,0.42,0.08)*(spit+hot*1.2)+vec3f(0.62,0.74,0.72)*ring*0.8, clamp(smoke+ring*0.7+spit*0.5, 0.0, 1.0))*B.z*edge; }
    if (kind > 4.5) { let h = (u.y+0.60)/(0.30+1.25*sqrt(a)); let jet = fxCloud(vec2f(u.x*(15.0-7.0*clamp(h, 0.0, 1.0))+A.x, u.y*2.2-a*7.0)); let wide = 0.085+0.20*h*h+0.05*a; let body = 1.0-abs(u.x+(jet-0.5)*0.05)/wide; let fall = 1.0-smoothstep(0.45, 1.0, a);
      let col = smoothstep(0.0, 0.35, body+(jet-0.5)*1.5)*smoothstep(1.0, 0.80, h+0.45*u.x*u.x/(wide*wide)+(jet-0.5)*1.1)*smoothstep(-0.02, 0.05, h+(n-0.5)*0.08)*fall; let pale = clamp((jet-0.42)*2.6, 0.0, 1.0)*smoothstep(-0.05, 0.45, h);
      let foul = step(5.5, kind); let glass = mix(mix(vec3f(0.003,0.110,0.075), vec3f(0.01,0.34,0.21), smoothstep(0.0, 0.9, h)*(0.4+0.9*jet)), mix(vec3f(0.42,0.042,0.008), vec3f(0.050,0.066,0.085), smoothstep(-0.10, 0.16, h))*(0.4+0.9*jet), foul);
      return vec4f((glass+mix(vec3f(0.36,0.60,0.49), vec3f(0.46,0.52,0.53), foul)*pale)*col, col*0.92)*B.z*smoothstep(1.0, 0.85, max(abs(u.x), abs(u.y))); }
    return vec4f(0.0);`,
  // the same lights, but they run over the water and lie on it: 3 the gust, 4 the shield breaks and every spell that goes out from the ship
  hoop: `
    let kind = floor(B.w); let a = fract(B.w); let u = p.xz; let r = length(u); let g = atan2(u.y, u.x); let edge = smoothstep(1.0, 0.8, r); let n = fxCloud(u*2.6+A.xy*0.3+vec2f(0.0, -a*1.5));
    if (kind < 3.5) { let s = g+r*4.5-a*7.0; let arc = pow(0.5+0.5*sin(s*2.0), 9.0)*smoothstep(0.05, 0.35, r)*smoothstep(0.25, 0.60, n+0.12); return vec4f(vec3f(0.42,1.05,0.78)*arc, arc*0.35)*B.z*edge; }
    let e = 0.25+0.70*sqrt(a); let k = g*9.0/6.28318; let gap = smoothstep(0.10, 0.25, abs(fract(k)*2.0-1.0)); let ring = smoothstep(0.14, 0.0, abs(r-e))*gap; return vec4f(vec3f(0.10,0.95,0.55)*ring*1.4+vec3f(0.6,1.1,0.9)*ring*ring, ring*0.6)*B.z*edge;`,
  // the foot of the storm on the water, in lengths of 99 m one behind the other, B.w how far back this one lies. d: metres ahead of the line where the harm begins.
  // Cloud rolls out over that line, further here and less there; where it draws back, the line shows: torn foam, and now and then embers. Rain is flung out ahead of it, black water lies behind.
  // All of it is painted flat, so whatever sails ahead of the storm stands in front of it. g: the cloud travels with the storm, only the black water stays where it is; g is slanted, or the noise would lie along the edge and draw it straight
  storm: `
    let d = p.x-B.w; let g = vec2f(w.x+0.2*d, 0.45*w.x-d+47.0); if (d > 8.9) { return vec4f(0.0); }
    let q = g+vec2f(2.2*sin(g.y*0.16+t*0.20), 1.8*sin(w.x*0.21-t*0.15)); let n = fxCloud(q*vec2f(0.14, 0.21)+vec2f(-t*0.03, t*0.07)); let foot = d-(n-0.5)*4.5-1.7*sin(w.x*0.17+g.y*0.12+1.4*sin(w.x*0.063+t*0.05)); let inside = smoothstep(0.45, -0.45, foot);
    var c = vec3f(0.0); var a = 0.0;
    if (d < 0.5) { let foul = fxCloud(vec2f(w.x*0.060+n*1.3+t*0.05, w.z*0.15-t*0.10)); let streak = smoothstep(0.86, 0.99, 1.0-abs(foul*2.0-1.0)); c = (vec3f(0.006,0.007,0.016)*(0.5+n)+vec3f(0.028,0.036,0.055)*streak*n)*inside; a = 0.96*inside; }
    if (d > -16.0) {
      let big = fxCloud(g*vec2f(0.075, 0.030)+vec2f(t*0.030, t*0.045)); let o = vec2f(t*0.05, t*0.09); let puff = abs(fxNoise(q*vec2f(0.10, 0.17)+o)*2.0-1.0); let bud = abs(fxNoise(q*vec2f(0.30, 0.50)+o*1.7+7.0)*2.0-1.0);
      let e0 = -11.0+15.0*smoothstep(0.36, 0.64, big)+6.5*puff+3.0*bud+6.0*(n-0.5); let e = e0-0.60*max(e0-4.0, 0.0); let far = max(d-e, 0.0); let tear = fxNoise(vec2f(w.x*0.95+g.y*0.36+big*5.0, g.y*0.13+t*1.5)); let gust = fxNoise(vec2f(w.x*0.16-t*0.2, g.y*0.10+t*0.5));
      let rain = smoothstep(0.48, 0.90, tear)*smoothstep(0.30, 0.70, gust)*smoothstep(1.0+9.0*gust*gust, 0.0, max(min(far, d), 0.0))*smoothstep(8.8, 6.0, d)*smoothstep(-5.0, -1.0, d); let shade = 0.80*exp(-max(min(far, d), 0.0)*0.42)*smoothstep(8.8, 5.0, d)*(1.0-inside);
      c += vec3f(0.17,0.22,0.27)*rain*0.75; a = clamp(a+shade+rain*0.35, 0.0, 1.0);
      let lip = exp(-pow(foot*1.25, 2.0)); let foam = lip*smoothstep(0.34, 0.62, tear*0.5+n*0.55); c = mix(c, vec3f(0.30,0.37,0.42), foam*0.75); a = max(a, foam*0.75);
      let hot = smoothstep(0.54, 0.72, fxNoise(vec2f(w.x*0.24+t*0.05, g.y*0.24+4.0))); let slit = exp(-pow((foot+0.4+1.4*(bud-0.4))*1.1, 2.0))*smoothstep(0.32, 0.62, tear*0.6+n*0.4); let ember = vec3f(1.60,0.26,0.04)*slit*hot;
      let m = fxCloud(q*vec2f(0.14, 0.21)+vec2f(-t*0.03-0.08, t*0.07-0.26)); let roll = smoothstep(0.7, -1.2, d-e+(tear-0.5)*1.6)*smoothstep(-15.0, -7.0, d); let lump = clamp(0.66+0.18*puff+(n-m)*1.1+(n-0.5)*0.9-0.080*(e-d), 0.0, 1.0); let top = exp(-abs(d-e+0.8)*0.9);
      let cloud = mix(vec3f(0.007,0.007,0.017), vec3f(0.070,0.088,0.130), mix(lump*lump, floor(lump*4.0+0.5)/4.0, 0.15)*1.15)+vec3f(0.08,0.11,0.15)*top*lump+vec3f(0.070,0.090,0.110)*smoothstep(0.42, 0.90, tear)*smoothstep(0.30, 0.65, gust);
      c = mix(c+ember, cloud+ember*0.50, roll); a = max(a, max(roll*0.97, slit*hot*0.6));
    }
    return vec4f(c, a);`,
  // one cloud of the storm: a lump shaped by light, cold on top, black below. flash is its number + the lightning, from 256 on it stands in a high sea and fades sooner towards it, and for that moment some of them show what is behind: the masts of ships it has taken
  cloud: `
    let u = vec2f(p.x, p.y/0.816); let id = floor(B.w); let bolt = fract(B.w); let o = vec2f(id*3.7, id*1.9+t*0.07); let n = fxCloud(u*vec2f(1.25, 2.0)+o); let r = length(u)+(n-0.5)*0.85; let a = smoothstep(0.88, 0.45, r)*smoothstep(1.0, 0.8, max(abs(u.x), abs(u.y)))*select(smoothstep(0.2, 2.4, w.y), smoothstep(2.0, 7.5, w.y), id > 255.5); if (a <= 0.0) { return vec4f(0.0); }
    let n2 = fxCloud(u*vec2f(1.25, 2.0)+o+vec2f(-0.08, 0.26)); let lump = clamp(0.34+0.80*u.y-0.12*u.x+(n-n2)*0.9, 0.0, 1.0); let step3 = mix(lump, floor(lump*4.0+0.5)/4.0, 0.15); let rim = smoothstep(0.45, 0.80, r)*smoothstep(0.0, 0.7, u.y+u.x*-0.2);
    var c = mix(vec3f(0.006,0.006,0.015), vec3f(0.068,0.081,0.122), step3*step3)+vec3f(0.12,0.16,0.23)*rim*0.7;
    if (bolt > 0.03) {
      var mast = 0.0; if (B.y > 0.9 && fract(id*0.2+0.85) < 0.1) { let v = vec2f(u.x-u.y*0.20, u.y-0.10); let pole = fxLine(v, vec2f(0.0, -0.7), vec2f(0.0, 0.52))-0.012+0.020*v.y; let yard = min(fxLine(v, vec2f(-0.19, 0.27), vec2f(0.17, 0.33)), fxLine(v, vec2f(-0.31, -0.06), vec2f(0.28, 0.02)));
        let rag = smoothstep(0.02, -0.02, abs(v.x+0.03)-0.25+0.28*(v.y+0.02))*smoothstep(-0.36, -0.30, v.y-(n-0.5)*0.9)*smoothstep(0.31, 0.28, v.y-v.x*0.16)*smoothstep(0.34, 0.44, n); mast = max(smoothstep(0.022, 0.004, min(pole, yard-0.008)), rag*0.75); }
      c += vec3f(0.62,0.70,1.05)*bolt*smoothstep(0.95, 0.1, length(u-vec2f(0.05, 0.0)))*(0.4+1.1*n)*(1.0-0.92*mast);
    }
    return vec4f(c*a, a)*B.z;`,
  // lightning from the storm down to the water; tall is its number
  fork: `
    let y = p.y/16.0; let s = B.y*17.0; let x = p.x-((fxNoise(vec2f(p.y*0.35, s))-0.5)*5.0+(fxNoise(vec2f(p.y*1.2, s+4.0))-0.5)*2.0)*smoothstep(0.0, 0.25, y); let x2 = p.x-((fxNoise(vec2f(p.y*0.45, s+8.0))-0.5)*9.0)*smoothstep(0.75, 0.2, y)-((fxNoise(vec2f(p.y*0.35, s))-0.5)*5.0); let d = abs(x); let core = exp(-d*d*9.0); let side = exp(-x2*x2*24.0)*0.5*smoothstep(0.8, 0.6, y);
    let e = smoothstep(1.0, 0.75, y)*smoothstep(0.01, 0.2, y); return vec4f(vec3f(1.12,1.43,1.95)*(core+side)+vec3f(0.30,0.48,0.80)*exp(-d*0.8)*0.45, core*0.5)*e*B.z;`,
  // the light of one mooring buoy, and its chain to the next. seen is how far along x the next one lies, below zero where the lantern is dark; flash how far along z; tall falls to 0 as the chain goes under
  mooring: `
    let lit = step(0.0, B.z); let burn = 0.86+0.14*sin(t*5.3+A.x)*sin(t*3.1+A.x*1.7);
    if (p.y > 0.5) { let u = vec2f(p.x-0.2, (p.y-4.10)/0.816); let q = dot(u, u); let edge = smoothstep(2.3, 1.2, length(u)); let core = exp(-q*7.5); let halo = exp(-length(u)*1.9)*0.75*edge; return vec4f(vec3f(1.55,1.02,0.42)*core+vec3f(1.20,0.62,0.15)*halo, core*0.75+halo*0.12)*lit*burn*B.y; }
    let n = fxCloud(vec2f(w.x*0.17-t*0.10, w.z*0.30+t*0.06)); let rip = fxNoise(vec2f(w.x*0.8+t*0.5, w.z*2.1-t*1.1)); let wide = 0.45+0.13*max(p.z, 0.0); let x = (p.x-0.2+(rip-0.5)*0.9)/wide;
    let glint = exp(-x*x)*smoothstep(0.6, 1.6, p.z)*smoothstep(8.6, 2.5, p.z)*smoothstep(0.34, 0.60, rip); let haze = exp(-p.x*p.x*0.055-p.z*p.z*0.10)*smoothstep(0.34, 0.68, n)*smoothstep(7.0, 5.0, max(abs(p.x), abs(p.z)-2.0)); let warm = vec3f(1.25,0.66,0.17)*(glint*0.75+haze*0.13)*lit*burn;
    let L = abs(B.z); let k = p.x/L; let hang = 4.0*k*(1.0-k); let z = p.z-B.w*k-hang*2.0; let there = smoothstep(0.0, 0.05, k)*smoothstep(1.0, 0.95, k)*(1.0-smoothstep(0.65, 1.10, hang+(n-0.5)*0.8)); let link = smoothstep(0.34, 0.18, abs(z))*(0.55+0.45*smoothstep(-0.2, 0.5, sin(p.x*6.5)))*there;
    return vec4f(warm+(vec3f(0.26,0.19,0.12)+vec3f(0.45,0.23,0.06)*lit*exp(-p.x*0.8))*link, clamp(link*0.9+glint*0.25*lit, 0.0, 1.0))*B.y;`,
  beam: `
    let y = p.y/44.0; let n = fxNoise(vec2f(p.x*1.4, p.y*0.22-t*1.6)); let x = p.x*(1.0+y*0.3); let c = exp(-x*x*0.9)+exp(-abs(x)*0.9)*0.35; let a = c*(0.45+0.75*n)*pow(max(1.0-y, 0.0), 1.3)*smoothstep(0.0, 0.04, y)*smoothstep(4.0, 2.6, abs(p.x)); return vec4f(ringColor(B.w)*a*0.85, a*0.06)*B.z;`,
  ...MORE,
};
// a count kept in a circle on the water. flash is how much of it is claimed, 0 to 1: that part burns brighter. tall is the kind of island. From 2 on a beam goes round over it: flash - 2 is how far, each bundle flares as it passes and then goes out
const RINGS = `
    let r = length(p.xz)-${HOOP.toFixed(1)}; let a = (atan2(p.z, p.x)+3.14159)/6.28318; let k = a*36.0; let id = floor(k); let c = vec2f((fract(k)-0.5)*${(TAU * (HOOP - 3.2) / 36).toFixed(3)}, r+3.2);
    let on = select(0.0, 1.0, a < B.w); let turn = B.w > 1.5; let gone = B.w-2.0-(id+0.5)/36.0; let beam = B.w-2.0-a; let lit = select(1.0, select(1.0+1.5*smoothstep(-0.04, 0.0, gone), 0.05+3.8*exp(-gone*12.0), gone > 0.0), turn); let rim = select(1.0, select(1.0, 0.05+0.95*exp(-beam*12.0), beam > 0.0), turn);
    let line = exp(-pow(abs(r+0.35)*2.6, 2.0))+0.6*exp(-pow(abs(r+6.1)*3.4, 2.0))+0.35*exp(-pow(abs(r+6.9)*5.0, 2.0)); var d = 9.0; let q = abs(c);
    // strokes counted in fives: four, and one across. They burn in one after another while you stay
    for (var i = 0; i < 4; i++) { let h = fxHash(vec2f(id, f32(i)))-0.5; let x = (f32(i)-1.5)*0.72; d = min(d, fxLine(c, vec2f(x-0.10+h*0.2, -1.20+h*0.3), vec2f(x+0.12, 1.20-h*0.3))); }
    d = min(d, fxLine(c, vec2f(-1.55, -0.75), vec2f(1.55, 0.70))); d = max(d-0.10, 0.0);
    let rune = exp(-d*d*30.0)+exp(-d*2.6)*0.30/max(lit, 1.0); let mist = fxCloud(p.xz*0.16+vec2f(t*0.10, -t*0.07)); let haze = smoothstep(-15.0, -1.0, r)*smoothstep(1.4, 0.0, r)*mist*0.28; let near = smoothstep(1.8, 0.4, r);
    let much = (line*rim+rune*0.95*lit)*(0.62+0.38*mist+1.0*on)+haze*(1.0+2.0*on)*rim; return vec4f(ringColor(B.y)*much+vec3f(0.8,0.95,0.85)*pow(clamp(line*rim+rune*lit, 0.0, 1.0), 4.0)*(0.05+0.6*on), clamp(much*0.35, 0.0, 0.8))*B.z*near;`;

// Water that goes somewhere. Weed as long as a ship holds on to the bottom, and its tails show which way the water runs and how hard, as they do in any strait; foam lies in lines and goes along with it, and the wreckage is in draw. Nothing here glows
const STREAM = `
    let run = clamp(mag/3.0, 0.0, 1.2); let slack = smoothstep(1.3, 0.2, mag); let h1 = fxHash(vec2f(lane, cell)); let h2 = fxHash(vec2f(cell, lane+9.0)); let n = fxCloud(vec2f(ua*0.22, v*0.55+lane*5.0)); let rough = fxNoise(vec2f(ua*0.8, v*1.7+lane*3.0));
    let vc = v-(h1-0.5)*2.2; let d = (x-select(23.0, 7.0, way > 0.0))*way; let L = 3.0+6.6*mag*(0.75+0.5*h2); let g = clamp(d/L, 0.0, 1.0); let wave = sin(d*0.55-t*(1.0+mag)+h1*9.0)*0.075*d; let there = step(h2, 0.50);
    let s1 = abs(vc-wave); let s2 = abs(vc-wave*1.6-1.15*(1.0-exp(-d*0.35))); let s3 = abs(vc-wave*0.5+1.25*(1.0-exp(-d*0.3))); let thin = 0.44*(1.0-g*0.90)+0.05; let on = step(0.0, d)*step(d, L); let on2 = step(0.0, d)*step(d, L*0.74);
    let weed = max(smoothstep(thin, thin-0.22, s1)*on, max(smoothstep(thin, thin-0.22, s2), smoothstep(thin, thin-0.22, s3))*on2)*there; let knot = smoothstep(1.35, 0.95, length(vec2f(d*0.75, vc))+(rough-0.5)*0.6)*there;
    let arm = abs(vc)-(1.4+max(d, 0.0)*0.15); let vee = exp(-arm*arm*7.0)*step(-1.4, d)*smoothstep(L*1.05, 1.0, d)*smoothstep(0.40, 0.66, rough)*run*there*0.8+exp(-pow(length(vec2f(d+0.3, vc))-1.75, 2.0)*5.0)*step(d, 0.2)*smoothstep(0.15, 0.50, rough)*run*there;
    let l1 = abs(v-(h3-0.5)*3.0+(fxNoise(vec2f(ua*0.11, lane*3.1))-0.5)*4.6+(rough-0.5)*0.9); let lines = smoothstep(0.62, 0.10, l1)*smoothstep(0.50, 0.66, fxNoise(vec2f(ua*0.13, lane*7.3))*0.6+fxNoise(vec2f(ua*0.75, v*1.1+lane*2.0))*0.4)*run; let boil = smoothstep(0.60, 0.72, fxCloud(vec2f(ua*0.20, v*0.30+lane*1.95)+vec2f(0.0, t*0.35)))*slack*0.8;
    let foam = clamp(vee+lines+boil+rip, 0.0, 1.0); let body = 0.30*soft*(0.55+0.9*n); let plant = max(weed, knot); var c = vec3f(0.060,0.088,0.108)*body*2.0; var a = body; c = mix(c, vec3f(0.40,0.47,0.47), foam*0.72); a = max(a, foam*0.72);
    let leaf = mix(vec3f(0.030,0.018,0.007), vec3f(0.215,0.125,0.036), smoothstep(0.30, 0.75, rough*0.7+0.3*(1.0-s1))); c = mix(c, leaf, plant*0.94); a = max(a, plant*0.94); return vec4f(c, a)*soft;`;
Object.assign(FX, {
  // a band across the way. tall: metres a second to starboard; seen, flash: metres from the middle of this piece back to where the band begins, and on to where it ends
  stream: `
    let near = B.z-p.z; let past = B.w+p.z; let e = min(near, past); let wob = (fxCloud(vec2f(w.x*0.07, step(near, past)*9.0+t*0.05))-0.5)*9.0; let soft = smoothstep(-1.0, 7.0, e+wob); if (soft <= 0.0) { return vec4f(0.0); }
    let way = sign(B.y); let mag = abs(B.y); let y = w.z/6.5; let lane = floor(y); let v = (y-lane-0.5)*6.5; let h3 = fxHash(vec2f(lane, 3.0)); let u = w.x/30.0+h3; let cell = floor(u); let x = (u-cell)*30.0; let ua = w.x-B.y*t*(0.9+0.25*h3); let tear = fxNoise(vec2f(ua*0.35, w.z*0.9));
    let rip = exp(-pow((e+wob-2.6)*0.55, 2.0))*smoothstep(0.36, 0.62, tear);` + STREAM,
  // the same round the witch's island. tall: metres a second, + clockwise on the screen; flash: how far it has run so far
  swirl: `
    let r = length(p.xz); let q = (r-15.0)/6.5; let lane = floor(q); let v = (q-lane-0.5)*6.5; let rc = 15.0+(lane+0.5)*6.5; let h3 = fxHash(vec2f(lane, 3.0)); let at = atan2(p.z, p.x)/6.28318; let many = floor(6.28318*rc/30.0); let u = (at+1.0+h3)*many; let whole = floor(u); let cell = whole-many*floor(whole/many); let x = (u-whole)*30.0;
    let way = select(-1.0, 1.0, B.y >= 0.0); let mag = abs(B.y)*min(1.0, r/30.0); let off = at-B.w/(6.28318*rc)+h3; let ua = abs(fract(off)-0.5)*6.28318*rc; let soft = smoothstep(15.0, 19.0, r)*smoothstep(97.0, 86.0, r)*B.z; let rip = 0.0;` + STREAM,
});
// the same storm, bent into a ring with the calm inside it
FX.maw = FX.storm.replace('p.x-B.w', '(95.0-length(p.xz))*A.w').replace('vec2f(w.x+0.2*d, 0.45*w.x-d+47.0)', 'w.xz');
export function createScene(host) {
  const { T, K } = host, F = {}, add = (k, geometry, o) => F[k] = createFleet(host, { geometry: Array.isArray(geometry) ? facets(T, geometry, o.smooth) : geometry, length: 2, width: 2, ...o });
  const fx = (k, faces, o) => add(k, faces, { fx: FX[k], ride: 'drape', ...o }), model = (k, max, o) => { const m = MODELS[k] || BEASTS[k]; return add(k, m.make(T), { max, length: m.size[0], width: m.size[0] / 3, ...o }); }; let route = null, ground = [];
  add('boat', longboat(T), { max: 56, length: 7 });
  add('arms', tentacle(T), { max: 14, ride: 'up', sway: 1 });
  model('galleon', 5); model('ghostship', 1); model('buoy', 48); model('flotsam', 16, { ride: 'up' }); for (const k of Object.values(MARK)) model(k, 2, { ride: 'up' }); for (const k of ['crate', 'barrel', 'charm']) model(k, 5);
  model('rammer', 5); model('hound', 24); model('wrack', 16, { ride: 'up' }); model('serpent', 3, { ride: 'up', sway: .35 });
  // blended things, in the order they lie above the water
  fx('mooring', [...grid(-7, 13, 5, -7, 9, 4), [W, [-2.1, 2.23, 2.39], [2.5, 2.23, 2.39], [2.5, 5.97, -.27], [-2.1, 5.97, -.27]]], { max: 48, lift: .3 });
  fx('storm', grid(-90, 9, 24, -WIDE, WIDE, 60), { max: 4, lift: .7 });                       // under every warning: no storm hides one
  fx('maw', [...disc(82, 178, 16, 120), ...disc(178, 400, 18, 120)], { max: 1, lift: .7 });
  fx('ring', disc(HOOP - 16, HOOP + 2, 4, 120), { fx: RINGS, max: 4, lift: .45 });
  fx('fog', disc(3, 34, 6, 40), { max: 1, lift: .5 });
  fx('stream', grid(-WIDE, WIDE, 72, -30, 30, 16), { max: 6, lift: .6 }); fx('swirl', disc(15, 97, 20, 120), { max: 1, lift: .6 });      // fine enough that no wave comes through
  fx('shade', grid(-11, 11, 14, -5, 5, 6), { max: 28, lift: .2 });
  fx('wake', grid(-15, 5, 8, -5, 5, 5), { max: 60, lift: .22 });
  fx('aim', grid(0, 62, 16, -1, 1, 6).map(([w, ...q]) => [w, ...q.map(([x, y, z]) => [x, y, z * 12])]), { max: 16, lift: .5 }); fx('mark', disc(0, 1.28, 6, 36), { max: 24, lift: .5 }); fx('eye', disc(3, 46, 8, 60), { max: 1, lift: .5 });
  fx('whirl', disc(0, 27, 9, 40), { max: 5, lift: .4 });
  fx('haunt', grid(-15, 8, 8, -6, 6, 4), { max: 2, lift: .3 });
  fx('pit', disc(0, 10, 5, 30), { max: 12, lift: .35 });
  const finale = createFinale({ host, F, add, grid: disc(0, 12, 9, 44), card: card(), one: (...a) => one(...a), burst: (...a) => burst(...a), gush: (...a) => gush(...a), soft });       // what an ending leaves on the water lies under what flies
  fx('froth', grid(-20, 5, 8, -13, 13, 10), { max: 4, lift: .3 });
  fx('wave', breaker(), { max: 4, smooth: true });
  fx('surge', swellWall(), { max: 12, depth: true }); fx('plough', furrow(), { max: 5 });
  fx('beam', wall(4, 44), { max: 4, ride: 'up' });
  fx('sweep', [...grid(-62, 62, 2, -8, 8, 1), ...[-62, 0].map(x => [W, [x, -4, 0], [x + 62, -4, 0], [x + 62, 4, 0], [x, 4, 0]])].map(([w, ...q]) => [w, ...q.map(([x, y, z]) => [x, y - Math.abs(x) * DIP, z])]), { max: 2, ride: 'up' });
  add('phantom', MODELS.phantom.make(T), { fx: FX.phantom, max: 2, length: 11, width: 4, tint: true }); add('lost', MODELS.lost.make(T), { fx: FX.phantom, max: 2, ride: 'up', tint: true });
  fx('gustline', grid(-18, 18, 8, -9, 9, 6), { max: 2, lift: 1.2 });
  fx('ball', card(), { max: 48, ride: 'up', lift: 2 });
  fx('spirit', grid(-7.5, 2, 1, -2, 2, 1), { max: 32, ride: 'up', lift: 2 });
  fx('chain', grid(-.5, .5, 1, -.5, .5, 1), { max: 8, ride: 'up', lift: 3 });
  fx('shield', new T.SphereGeometry(1, 28, 12, 0, TAU, 0, 1.7), { max: 1, ride: 'up', front: true });
  fx('fork', wall(6, 16), { max: 2, ride: 'up' }); fx('stroke', wall(7, 56), { max: 8, ride: 'up' });
  fx('cloud', card(), { max: 72, ride: 'up' });
  fx('burst', card(), { max: 24, ride: 'up', lift: 2 }); fx('hoop', disc(0, 1, 9, 40), { max: 8, lift: .5 });
  const pool = n => Array.from({ length: n }, () => ({ t: 9, x: 0, y: 0, z: 0, h: 0, size: 1, kind: 0 }));
  const sunk = pool(14), souls = pool(20), bursts = pool(24), wreck = pool(16), arc = { t: 9, n: 0, x: new Float32Array(8), z: new Float32Array(8), h: new Float32Array(8), l: new Float32Array(8) }, sky = { t: 9, next: 1, x: 0, n: 0 }; let now = 0, nSunk = 0, nSoul = 0, nBurst = 0, nWreck = 0, struck = 9, warm = true, front = 0, fired = 9; const spook = { t: 9, up: 0, x: 0, z: 0, h: 0 }, flare = { t: 9, id: -1, from: 0, by: 0, ring: 0, off: 0 };               // front: where the storm is drawn, which takes a moment to fall back; spook: the phantom ship coming up and going under; flare: a lighthouse just woken, the angle its beam starts at and how far it goes, how its ring lies
  const burst = (x, z, size, kind) => { const b = bursts[nBurst++ % 24]; b.t = b.y = 0; b.x = x; b.z = z; b.size = size; b.kind = kind; };
  const spout = (x, z, size) => { burst(x, z - size * .34, size, 5); bursts[(nBurst + 23) % 24].y = size * .5;       // its foot is on the water, not its middle
    for (let i = 0; i < size / 3; i++) { const w = wreck[nWreck++ % 16], q = nWreck * 2.4, v = size * (.28 + .1 * Math.sin(nWreck * 5.3)); w.t = 0; w.x = x + Math.cos(q); w.z = z + Math.sin(q); w.y = q; w.h = v; w.size = size / 21; w.kind = nWreck % 7 === 3 ? 3 : 1 + nWreck % 2; } };        // y: the way it flies, h: how fast, both ways
  const zero = () => { for (const f of all) f.count = 0; };
  const one = (f, ...v) => { if (f.count < f.max) f.set(f.count++, ...v); };
  // black water thrown up: theirs, where spout is the player's
  const gush = (x, z, size) => { burst(x, z - size * .34, size, 6); bursts[(nBurst + 23) % 24].y = size * .5; };
  const giants = createGiants({ host, F, add, fx, model, one, burst, spout, gush, calm: soft }), all = Object.values(F), late = new Set([F.stroke, F.wrack, F.rammer, F.hound, F.serpent, F.stream, F.swirl, F.shade, F.mark, F.surge, F.plough, ...all.slice(all.indexOf(F.burst) + 1)]);      // late: what the first route never shows, so it need not wait for it
  all.forEach((f, i) => { f.mesh.renderOrder = f.mesh.material.transparent ? 1 + i * .1 : 0; });
  // the warned blows as they were last drawn, because the news that one has landed comes when it is gone; and what is still to be seen of those that landed
  const marks = Array.from({ length: 24 }, () => ({ kind: '', x: 0, z: 0, h: 0, r: 0, long: 0, half: 0 })), blows = Array.from({ length: 16 }, () => ({ t: 9, bolt: false, x: 0, z: 0, r: 1, n: 0, dim: 1 })); let nMarks = 0, nBlow = 0, lastBolt = 9, shown = 0, spun = 0, slack = 0, fresh = true, last = null;
  const blow = (x, z, r, bolt) => { const b = blows[nBlow++ % 16]; b.t = 0; b.x = x; b.z = z; b.r = r; b.bolt = bolt; b.n = nBlow; if (bolt) { b.dim = lastBolt < 1 ? .35 : 1; if (b.dim === 1) lastBolt = 0; } };      // one bright one a second: with the lightning of the sky and of the face that is never more than three
  function landed(e) {
    if (e.kind === 'bolt') { blow(e.x, e.z, e.r, true); burst(e.x, e.z, e.r * 1.5, 0); return; }
    let m = null; for (let i = 0; i < nMarks; i++) if (marks[i].kind === e.kind && Math.abs(marks[i].x - e.x) + Math.abs(marks[i].z - e.z) < 1) m = marks[i];
    if (!m || !m.long) { blow(e.x, e.z, e.r, false); gush(e.x, e.z, Math.min(26, e.r * 2)); return; }
    for (let i = 0; i < 4; i++) { const d = m.long * (.16 + i * .235), x = m.x + Math.cos(m.h) * d, z = m.z + Math.sin(m.h) * d; blow(x, z, m.half * 1.5, false); gush(x, z, m.half * 2.6); }
  }
  // a road whose blow falls at its end as hard as at its start
  const road = (x, z, h, long, half, k) => one(F.aim, x, z, h, long / 62, 0, half * 62 / long, 1.2, k);
  function warned(run, dt) {
    nMarks = 0; lastBolt += dt; for (const m of run.marks) {
      if (nMarks < 24) { const c = marks[nMarks++]; c.kind = m.kind; c.x = m.x; c.z = m.z; c.h = m.h; c.r = m.r; c.long = m.long; c.half = m.half; } const k = Math.min(1, m.t / m.aim);
      if (m.kind === 'tide') { const L = Math.min(m.long, 70); one(F.aim, m.x, m.z, m.h, L / 62, 0, m.half * 62 / L, 1, k); one(F.surge, m.x, m.z, m.h, 1, 0, .12 + .5 * k * k, 1, m.half * (.4 + .6 * k)); }                // the water gathers where the wall will start
      else if (m.long) road(m.x, m.z, m.h, m.long, m.half, k); else one(F.mark, m.x, m.z, 0, m.r, 0, m.kind === 'bolt' ? 0 : 1, m.harm ? Math.min(1, m.t / .15) : .45, k);
    }
    for (const w of run.tides) { const a = Math.min(1, w.t / .35), l = Math.max(0, Math.min(1, (w.life - w.t) / .8)); one(F.surge, w.x, w.z, w.h, 1, 0, (.62 + .38 * a) * (.04 + .96 * l) * (1 + .05 * Math.sin(now * 6 + w.id)), 1, w.half); }
    for (const b of blows) if (b.t < 1.1) { b.t += dt; const k = Math.min(1, b.t / 1.1); one(F.mark, b.x, b.z, 0, b.r, 0, 3, 1, k); if (b.bolt && b.t < .36) one(F.stroke, b.x, b.z, 0, 1, 0, 1, (1 - b.t / .36) * b.dim * (soft.matches ? .4 : 1), b.n % 40); }
  }
  // the wreckage that goes with the water: always the same pieces, that come in on one side when they leave on the other
  const drift = (x, z, i) => one(F.wrack, x, z, i * 2.3 + now * .12 * Math.sin(i * 5.1), .95 + .25 * Math.sin(i * 3.3), 0, 1, 1 + i % 3);
  function water(run, dt, x, e) {
    if (run.boss) {
      if (run.boss.kind !== 'witch' || !route.rock) return; const calmed = e?.won ? 1 - Math.min(1, Math.max(0, e.s + e.after - 2.2) / 3.5) : 1;       /* her tide runs out with her */ const { x: X, z: Z } = route.rock; slack -= dt; if (fresh) { fresh = false; shown = run.boss.flow; } shown += ((slack > 0 ? 0 : run.boss.flow * calmed) - shown) * Math.min(1, dt * 2.6); spun += shown * dt; one(F.swirl, X, Z, 0, 1, 0, shown, Math.min(1, run.boss.t / 2) * calmed, spun);
      for (let i = 0; i < 12; i++) { const r = 27 + (i * 23) % 58, a = i * 2.4 + spun / r; drift(X + Math.cos(a) * r, Z + Math.sin(a) * r, i); } return;
    }
    if (route.currents) for (const b of route.currents) {
      const from = Math.max(b.from, run.along - 62), to = Math.min(b.to, run.along + 132); if (from >= to) continue; const wide = 2 * (55 * host.camera.aspect + 16);
      for (let a = b.from + Math.floor((from - b.from + 6) / 60) * 60 + 24; a - 30 < to + 6; a += 60) one(F.stream, x, ROUTE.start.z - a, 0, 1, 0, b.push, a - b.from, b.to - a);
      const n = Math.round((b.to - b.from) / 15); for (let i = 0; i < n; i++) { const a = b.from + (i + .5) * (b.to - b.from) / n; if (a < from || a > to) continue; const q = i * 37.7 + b.push * now - x + wide / 2; drift(x - wide / 2 + q - Math.floor(q / wide) * wide, ROUTE.start.z - a + 4 * Math.sin(i * 4.7), i); }
    }
  }
  // the hunters of the later routes, see hunters.js
  function hunter(f, dt) {
    if (f.kind === 'rammer') {
      const hot = f.state === 'aim' ? Math.min(1, f.t / RAMMER.aim) : 0, go = f.state === 'charge', spent = f.state === 'spent' ? Math.min(1, f.t / .5, Math.max(0, (RAMMER.spent - f.t) / .4)) : 0, c = Math.cos(f.h), s = Math.sin(f.h);
      one(F.rammer, f.x, f.z, f.h + .06 * spent * Math.sin(now * 3), 1, go ? .35 : -.75 * spent, 1, hot > .15 || go ? 2 : 1); one(F.wake, f.x, f.z, f.h, go ? 2.1 : 1.55);
      if (f.state === 'aim') road(f.x + Math.cos(f.dir) * 5, f.z + Math.sin(f.dir) * 5, f.dir, RAMMER.charge * 7 * RAMMER.time, 2.5, hot);
      if (go) one(F.plough, f.x + c * .9, f.z + s * .9, f.h, 1.05, 0, .8 + .4 * Math.min(1, f.t / .3) + .08 * Math.sin(now * 17), 1); else if (spent) one(F.plough, f.x, f.z, f.h, 1, 0, .5 * (1 - spent), 1 - spent);
    } else if (f.kind === 'pack') {
      const wag = f.h + .16 * Math.sin(now * 7 + f.id * 1.7), bite = f.state === 'bite', r = bite ? f.t - PACK.warn : -1;
      if (f.state === 'shadow') { one(F.shade, f.x, f.z, wag, 1.15, 0, 1, Math.min(1, f.t / .5, f.age / .5), 1); return; }
      // it shows its back when it circles, stands higher before it goes in, and leaps once on its way
      const leap = r > .45 && r < 1.15 ? Math.sin((r - .45) / .7 * Math.PI) : 0, up = leap ? leap * 3.1 - .2 : bite ? -.15 : f.state === 'away' ? -.7 : -.25; one(F.hound, f.x, f.z, bite ? f.h : wag, 1.45, up); if (leap < .3) one(F.shade, f.x, f.z, wag, 1.15, 0, 1, 1, 2);
      if (bite && r < .2) road(f.x, f.z, f.dir, PACK.rush * 7 * PACK.time, 1.8, Math.min(1, f.t / PACK.warn)); for (const w of [.45, 1.15]) if (r >= w && r - dt < w) burst(f.x, f.z - 1, 5, 6);
    } else {
      if (f.state === 'shadow') { one(F.shade, f.x, f.z, f.h, 1, 0, 1, Math.min(1, f.t / .5), 0); return; }
      const rise = f.state === 'rise', sink = f.state === 'sink' ? Math.min(1, f.t / SERPENT.sink) : 0, k = Math.min(1, f.t / .45), up = rise ? -99 : sink ? -12 * sink * sink : (k * (2 - k) - 1) * 12; one(F.pit, f.x, f.z, 0, SERPENT.r / 6, 0, rise ? 0 : 1, rise ? Math.min(1, f.t / .2) : .85 * (1 - sink));
      if (!rise) one(F.serpent, f.x, f.z, f.h + .05 * Math.sin(now * 1.3 + f.id), 1.15, up + .25 * Math.sin(now * 2.1)); else one(F.shade, f.x, f.z, f.h, 1, 0, 1, Math.max(0, 1 - f.t / .4), 0);
    }
  }
  function bolt(points) {
    let n = 0; for (let i = 1; i < points.length && n < 8; i++, n++) { const [x, z] = points[i - 1], [X, Z] = points[i]; arc.x[n] = (x + X) / 2; arc.z[n] = (z + Z) / 2; arc.h[n] = Math.atan2(Z - z, X - x); arc.l[n] = Math.hypot(X - x, Z - z) || 1; burst(X, Z, 6, 1); }
    arc.n = n; arc.t = 0;
  }
  // the storm stands round the ghost ship and the player: a ring of burning water, and clouds behind it wherever the screen shows them. Once it is beaten itself, it draws off
  function arena(run, dt, e) {
    const over = e?.won ? Math.max(0, e.s + e.after - (e.still ? 0 : run.boss.kind === 'face' ? 2.6 : 3.6)) : 0, [cx, cz] = place(route.arena.along, route.arena.across), R = run.boss.wall + over ** 2 * 6, side = (e?.mid ? e.mid.tall * .55 : 55) * host.camera.aspect + 14, { x: X0, z: Z0 } = e?.mid || K; if (over > 9) return; one(F.maw, cx, cz, 0, R / route.arena.r); sky.t += e?.won ? 9 : dt; if (now > sky.next) { sky.next = now + 1.7 + 1.6 * Math.abs(Math.sin(now * 7.7)); sky.t = 0; sky.n = (sky.n + 7) % 50; }
    const lit = soft.matches ? 0 : Math.max(0, 1 - sky.t / .55); if (lit > .25) { const a = sky.n * 2.1; one(F.fork, cx + Math.cos(a) * (R + 9), cz + Math.sin(a) * (R + 9), 0, 1, -.5, sky.n, Math.min(1, lit * 1.4)); }
    for (let row = 0; row < 3; row++) { const r = R + 15 + row * 11, n = Math.round(r * TAU / 9.5); for (let i = 0; i < n; i++) {
      const a = (i + row * .5) / n * TAU, k = i + row * 131, s = Math.sin(k * 5.1), X = cx + Math.cos(a) * (r + 2 * s), Z = cz + Math.sin(a) * (r + 2 * s); if (Math.abs(X - X0) > side || Z - Z0 > 72 || Z0 - Z > 120) continue;
      const up = 1.5 + row * 3.2 + .5 * Math.sin(now * .6 + k), dx = X - K.x, dy = (Z - K.z) * .577 - (up - 3) * .816, clear = Math.min(1, Math.max(.10, (Math.hypot(dx, dy) - 9) / 9)); one(F.cloud, X, Z, 0, 8.6 + 2.2 * s + row * 2, up, row ? .3 : 1, clear, (k & 255) + (run.boss.kind === 'ghost' ? 0 : 260) + .005 + .98 * Math.min(1, lit * .5));
    } }
  }
  // an old mooring chain across the lane: somebody counted how many got this far, in fives, four lanterns lit and the fifth dark. Nothing here stops a boat
  const buoyX = i => Math.floor(i / 5) * 31 + (i - Math.floor(i / 5) * 5) * 4.9 + .8 * Math.sin(i * 2.4), buoyZ = i => 2.2 * Math.sin(i * .83 + 1) + 1.3 * Math.sin(i * 2.7) + .5 * Math.sin(now * .35 + i * 1.9), goalOf = r => ROUTE.start.z - r.length;
  function mooring(x, z, up) {
    const side = 55 * host.camera.aspect + 14, last = Math.floor((x + side) / 31) * 5 + 4; let n = 0;
    for (let i = Math.floor((x - side) / 31) * 5; i <= last && n < 48; i++) {
      const X = buoyX(i), Z = buoyZ(i); if (Math.abs(X - x) > side) continue; n++;
      const dark = i - Math.floor(i / 5) * 5 === 4; one(F.buoy, X, z + Z, i * 2.1, .97 + .04 * Math.sin(i * 4.3), (up - 1) * 5); one(F.mooring, X, z + Z, 0, 1, 0, up, (buoyX(i + 1) - X) * (dark ? -1 : 1), buoyZ(i + 1) - Z);
    }
  }
  // the phantom ship comes up out of the water beside the player, and goes under again where she ends
  let hp = 0;
  function haunt(run, dt) {
    const g = run.phantom; fired += dt; spook.up += dt; spook.t += dt;
    if (g.left > 0 || g.ram > 0) {
      const k = Math.min(1, spook.up / .8), up = k * (2 - k), seen = up * (g.ram > 0 || run.up.ram ? 1 : Math.min(1, g.left / .5 + .35)); hp = g.h; one(F.phantom, g.x, g.z, g.h, 1, (up - 1) * 7, 1, seen, Math.round(8 * Math.max(0, Math.min(1, 1.5 - spook.up * .5))) + .98 * Math.max(0, 1 - fired / .25) * (soft.matches ? .3 : 1)); one(F.haunt, g.x, g.z, g.h, g.ram > 0 ? 1.6 : 1, 0, 1, seen, g.ram > 0 ? 1 : 0);
      if (g.ram > 0) one(F.wave, g.x + Math.cos(g.h) * 5, g.z + Math.sin(g.h) * 5, g.h, .42, 0, 1.25 + .1 * Math.sin(now * 11), 1);                      // the sea she pushes before her
    } else if (spook.t < .8) { const k = spook.t / .8; one(F.phantom, spook.x, spook.z, spook.h, 1, -7 * k * k, 1, 1 - k, 0); one(F.haunt, spook.x, spook.z, spook.h, 1, 0, 1, 1 - k); }
  }
  // the light of a lighthouse goes round. Once the ship has woken it, it makes one fast turn that settles the count, stands on the storm for three seconds, then goes round again, fainter
  const idle = r => now * .55 + r.x, still = TURN + 3;
  function lamp(r, i, s, dt) {
    const on = s.done && flare.id === i && flare.t < still; if (on) flare.t += dt; const f = Math.min(1, flare.t / TURN), k = on ? Math.min(1, flare.t / .15, (still - flare.t) / .6) : 0;
    const h = !on ? idle(r) + (flare.id === i ? flare.off : 0) : f < 1 ? flare.from + flare.by * f * (1.5 - .5 * f) : Math.PI / 2 + .2 * Math.sin((flare.t - TURN) / 3 * TAU); one(F.sweep, r.x + LAMP[0], r.z + LAMP[2], h, 1 + .15 * k, ground[i] + LAMP[1], 1, s.done && !on ? .55 : 1, k);
    if (on) one(F.aim, r.x + LAMP[0], r.z + LAMP[2], h, 1, 0, 9, 2, k);
    return on ? 2 + flare.by * f * (1.5 - .5 * f) / TAU + Math.max(0, flare.t - TURN) * .6 : 0;
  }
  // the turn starts where the beam is, and the ring is laid so that its count starts there too: a whole number of bundles further, which nobody sees
  function wake(i) {
    const r = route.islands[i], step = TAU / 36, from = idle(r), at = now * .04; flare.t = 0; flare.id = i; flare.from = from; flare.by = TAU + ((Math.PI / 2 - from) % TAU + TAU) % TAU; if (flare.by > TAU * 1.5) { flare.from += Math.PI; flare.by -= Math.PI; }
    flare.ring = at + Math.round((flare.from + Math.PI - at) / step) * step; flare.off = Math.PI / 2 - (now + still) * .55 - r.x;
  }
  const goes = e => { const s = sunk[nSunk++ % 14]; s.t = 0; s.x = e.x; s.z = e.z; s.kind = e.kind; s.size = 1 + e.id % 3; s.h = e.h; };
  return {
    fleets: F,
    get draws() { let n = 0; for (const f of all) if (f.mesh.visible) n++; return n; },
    reset(r) { route = r; ground = r.islands.map(i => i.kind === 'merchant' ? 0 : Math.max(.4, host.groundAt(i.x, i.z))); for (const s of souls) s.t = 9; for (const s of sunk) s.t = 9; for (const b of bursts) b.t = 9; for (const w of wreck) w.t = 9; flare.id = -1; arc.t = sky.t = struck = 9; sky.next = 1; now = 0; warm = true; front = -1e9; fired = spook.t = flare.t = 9; spook.up = 9; for (const b of blows) b.t = 9; nMarks = 0; lastBolt = 9; shown = spun = slack = 0; fresh = true; last = null; giants.reset(r); finale.reset(); },
    hide() { zero(); giants.hide(); for (const f of all) f.commit(); },
    event(e) {
      giants.event(e, last);
      if (e.type === 'hit') burst(e.x, e.z, 4, 1);
      else if (e.type === 'strike') landed(e);
      else if (e.type === 'turning') slack = 1.75; else if (e.type === 'turned') slack = 0;
      else if (e.type === 'rise' && e.kind === 'serpent') { for (const f of last?.foes || []) if (f.id === e.id) gush(f.x, f.z, 15); }
      else if (e.type === 'sunk') { if (GIANT.has(e.kind) || e.kind === 'ghost') return; goes(e.kind === 'longboat' ? { ...e, h: Math.atan2(K.z - e.z, K.x - e.x) } : e); const big = e.kind === 'longboat' ? 8.5 : e.kind === 'galleon' || e.kind === 'serpent' ? 17 : e.kind === 'pack' ? 5 : 12; burst(e.x, e.z, big, 2); if (big > 13) for (const d of [-6, 6]) burst(e.x + Math.cos(e.h) * d, e.z + Math.sin(e.h) * d, big * .6, 2);
        for (let i = 0; i < (e.xp || 0) && i < 5; i++) { const q = souls[nSoul++ % 20]; q.t = -i * .09; q.x = e.x + Math.sin(i * 2.4) * 3; q.z = e.z + Math.cos(i * 2.4) * 3; } }
      else if (e.type === 'founder') goes(e);
      else if (e.type === 'broadside') burst(e.x, e.z, 7, 0);
      else if (e.type === 'blast') burst(K.x, K.z, e.r, 4);
      else if (e.type === 'whirl') burst(e.x, e.z, 16, 4);
      else if (e.type === 'geyser') spout(e.x, e.z, 21);
      else if (e.type === 'phantom') { spook.up = 0; spook.t = 9; burst(e.x, e.z, 11, 4); }
      else if (e.type === 'phantomShot') fired = 0;
      else if (e.type === 'phantomGone') { spook.t = 0; spook.x = e.x; spook.z = e.z; spook.h = hp; }
      else if (e.type === 'guard') burst(e.x, e.z, 10, 4);
      else if (e.type === 'ram') { spout(e.x, e.z, 13); burst(e.x, e.z, 12, 4); }
      else if (e.type === 'visit' && e.kind === 'light') wake(route.islands.findIndex(i => i.id === e.id));
      else if (e.type === 'loot') burst(e.x, e.z, 6, 1);
      else if (e.type === 'stage' && last?.boss?.kind === 'ghost') { const b = [K.x, ROUTE.start.z - route.arena.along]; burst(b[0], b[1], 40, 4); }
      else if (e.type === 'hurt' && e.x !== undefined) { if (e.amount) burst((e.x + K.x) / 2, (e.z + K.z) / 2, 8, 0); else struck = 0; }
      else if (e.type === 'hurt' && e.by === 'rocks') burst(K.x, K.z, 8, 0);
      else if (e.type === 'shieldBroke') burst(K.x, K.z, 13, 4);
      else if (e.type === 'dodge') burst(K.x, K.z, 9, 3);
      else if (e.type === 'lightning') bolt(e.points);
    },
    // x: the middle of the screen, which the storm and the finish follow
    // e: how it ends, see ending.js, or nothing
    draw(run, dt, x, e = null) {
      zero(); now += dt; struck += dt; last = run;
      if (warm) { warm = false; for (const f of all) if (route.id !== 'shoals' || !late.has(f)) one(f, K.x, K.z, 0, 0, 0, 1, 1, 0); }                     // one of everything at no size, so the graphics are ready before the first fight
      water(run, dt, x, e); warned(run, dt); giants.draw(run, dt, now, x, route, e); if (e) finale.draw(run, now, e);
      for (const f of run.foes) {
        if (GIANT.has(f.kind)) continue; if (HUNTER.has(f.kind)) { hunter(f, dt); continue; }
        if (f.kind === 'longboat') { one(F.boat, f.x, f.z, f.h, 1.12, 0, 1, 1 + f.id % 3); one(F.wake, f.x, f.z, f.h, 1.12); continue; }
        if (f.kind === 'galleon' || f.kind === 'ghost') {
          const big = f.kind === 'ghost', near = f.state === 'brace' ? BOSS.ram.aim : f.state === 'eye' ? BOSS.ring.aim : big ? BOSS.aim : GALLEON.aim, k = Math.min(1, f.t / near); one(big ? F.ghostship : F.galleon, f.x, f.z, f.h, 1); one(F.wake, f.x, f.z, f.h, big ? 3.6 : 2.2);
          if (f.state === 'aim' || f.state === 'brace') one(F.aim, f.x, f.z, f.dir, 1, 0, f.state === 'brace' ? 6 : big ? 11 : 8, 1, k); else if (f.state === 'eye') one(F.eye, f.x, f.z, f.dir, 1, 0, 1, 1, k); continue;
        }
        const up = f.state === 'up', s = Math.min(1, f.t / .8);
        one(F.pit, f.x, f.z, 0, up ? 1 : .35 + .65 * s, 0, up ? 1 : 0, up ? 1 : s);
        if (up) { const r = Math.min(1, f.t / .6), k = r * r * (3 - 2 * r); one(F.arms, f.x, f.z, f.id, .85 + .2 * k, (k - 1) * 11); }
      }
      for (const s of sunk) if (s.t < 1.8) { s.t += dt; const d = s.t / 1.8; if (s.kind === 'tentacle') one(F.arms, s.x, s.z, s.x, 1 - .25 * d, -11 * d * d); else if (HUNTER.has(s.kind)) one(s.kind === 'pack' ? F.hound : F[s.kind], s.x, s.z, s.h + d * (s.kind === 'pack' ? 1.5 : .4), 1.1, -(s.kind === 'pack' ? 3 : 12) * d * d); else if (s.kind !== 'longboat') one(F.galleon, s.x, s.z, s.h + d * .3, 1, -15 * d * d); else one(F.boat, s.x, s.z, s.h + d * .7, 1.12, -6.5 * d * d, 1, s.size); }
      for (const w of run.whirls) { const a = Math.min(1, w.t / .6), l = Math.min(1, (SPELLS.whirl.life - w.t) / .5); one(F.whirl, w.x, w.z, 0, SPELLS.whirl.r / 26 * (.35 + .65 * a * (2 - a)), 0, a, Math.max(0, Math.min(a * 1.6, l))); one(F.lost, w.x, w.z, w.t * 1.5, 1, 7 * (Math.min(a, l) - 1), 1, l, 1); }
      haunt(run, dt);
      for (const b of run.shots) one(F.spirit, b.x, b.z, Math.atan2(b.vz, b.vx), (b.by ? .85 : 1) * (b.dim ?? 1));
      for (const b of run.balls) one(F.ball, b.x, b.z, 0, 2.1 * (b.dim ?? 1), 0, 1, 1, Math.atan2(-b.vz * .577, b.vx));
      for (const q of souls) if (q.t < .7) { q.t += dt; if (q.t < 0) continue; const k = (q.t / .7) ** 2; one(F.spirit, q.x + (K.x - q.x) * k, q.z + (K.z - q.z) * k, Math.atan2(K.z - q.z, K.x - q.x), .7, 1); }
      for (const l of run.loot) if (Math.abs(l.z - K.z) < 130) one(F[l.kind], l.x, l.z, .35 * Math.sin(now * .7 + l.id), 1.15, l.kind === 'charm' ? .4 + .4 * Math.sin(now * 1.6 + l.id) : 0);
      if (run.fog.left > 0) one(F.fog, K.x, K.z, 0, 1, 0, 1, Math.min(1, run.fog.left / .8)); if (run.wind.left > 0) one(F.gustline, K.x, K.z, K.h, 1, 0, 1, Math.min(1, run.wind.left / .6));
      for (const w of run.waves) { const a = Math.min(1, w.t / .4), l = Math.max(0, Math.min(1, (SPELLS.wave.life - w.t) / .7)); one(F.froth, w.x, w.z, w.h, .55 + .45 * a, 0, 1, l * a); one(F.wave, w.x, w.z, w.h, .55 + .45 * a, 0, Math.max(.05, a * l) * (1 + .06 * Math.sin(now * 7)), l); }
      for (let i = 0; i < run.islands.length; i++) {
        const s = run.islands[i], r = route.islands[i], k = KIND[r.kind]; if (Math.abs(r.z - K.z) > 220) continue;
        one(F[MARK[r.kind]], r.x, r.z, 0, 1, ground[i]); const pass = k === 4 ? lamp(r, i, s, dt) : 0; one(F.ring, r.x, r.z, k === 4 && flare.id === i ? flare.ring : s.done ? 0 : now * .04, r.ring / HOOP, 0, k, s.done && !pass ? k === 4 ? .05 : .14 : 1, pass || (s.done ? 0 : s.stay / RING.stay)); if (k === 4) continue; if (!s.done) one(F.beam, r.x, r.z, 0, 1, 2, 1, 1, k);
      }
      if (run.shield.left > 0) { const l = run.shield.left, a = Math.min(1, (SPELLS.shield.life - l) / .2, l / .25); one(F.shield, K.x, K.z, 0, 7 * (.6 + .4 * a), 0, 1, a * (.6 + .4 * run.shield.hp / SPELLS.shield.hp), Math.max(0, 1 - struck / .35) * (soft.matches ? .3 : 1)); }
      if (arc.t < .45) { const seen = (soft.matches ? .5 : 1) * Math.min(1, 1.6 * (1 - arc.t / .45)); arc.t += dt; for (let i = 0; i < arc.n; i++) one(F.chain, arc.x[i], arc.z[i], arc.h[i], arc.l[i], 0, i + 1, seen); }
      for (const b of bursts) { const life = b.kind === 2 || b.kind > 4 ? .9 : b.kind === 3 ? .6 : .45; if (b.t < life) { b.t += dt; const a = Math.min(.985, b.t / life); one(b.kind === 3 || b.kind === 4 ? F.hoop : F.burst, b.x, b.z, 0, b.size, b.y, 1, 1 - a * a, b.kind + .005 + a * .985); if (b.kind === 5) one(F.whirl, b.x, b.z + b.size * .34, 0, b.size * .8 / 26, 0, 1, 1 - a * a, 2 + a); } }
      for (const w of wreck) if (w.t < 2) { w.t += dt; const y = w.t * (w.h * 5 - 17 * w.t); if (y > -1.5) one(F.flotsam, w.x + Math.cos(w.y) * w.h * .8 * w.t, w.z + Math.sin(w.y) * w.h * .8 * w.t, w.y * 3 + w.t, w.size * 1.25, y, Math.cos(w.y + w.t * 7), w.kind); }
      // where the ghost ship's waters begin. The chain goes under once she has passed
      const open = run.boss ? 1 - (run.boss.t - 1) / 2.5 : 1; if (open > 0 && K.z - goalOf(route) < 150) mooring(x, goalOf(route), Math.min(1, open));
      // the storm: burning water in front, and behind it rows of cloud that climb towards the eye. A bolt runs through it every two seconds or so, never faster
      if (run.boss) arena(run, dt, e); else {
      const at = run.storm + (e && !e.won ? Math.min(60, 6 * (e.s + e.after)) : 0); front = at < front - .5 ? Math.max(at, front - dt * 95) : at;          // and it goes on over the place where she went down
      const z = ROUTE.start.z - front; for (let k = Math.max(0, Math.floor((K.z - z - 150) / 99)); k * 99 < K.z - z + 85 || k === 0; k++) one(F.storm, x, z + k * 99, N, 1, 0, 1, 1, k * 99);        // from the front, or the top of the screen, to well below its bottom
      if (now > sky.next) { sky.next = now + 1.7 + 1.6 * Math.abs(Math.sin(now * 7.7)); sky.t = 0; sky.n = (sky.n + 1) % 50; sky.x = x + 26 * Math.sin(now * 13.1); } sky.t += dt;
      const lit = soft.matches ? 0 : Math.max(0, 1 - sky.t / .55); if (lit > .25) one(F.fork, sky.x, z + 5, 0, 1, -.5, sky.n, Math.min(1, lit * 1.4));
      const wide = Math.min(24, Math.ceil(host.camera.aspect * 11) + 4), rows = Math.min(7, 72 / wide | 0), near = Math.round(x / 9) * 9; for (let i = 0; i < wide * rows; i++) {
        const row = i / wide | 0, a = near + (i % wide - (wide - 1) / 2) * 9 + (row % 2) * 4.5, k = Math.round(a / 4.5) + row * 131, s = Math.sin(k * 5.1), glow = lit * Math.max(0, 1 - Math.abs(a - sky.x) / 17), up = 1.5 + Math.min(row, 2) * 3.2 + .5 * Math.sin(now * .6 + k), cz = z + 15.5 + row * 10 + 2 * s + 2.5 * Math.sin(k * 2.3);
        const dx = a - K.x, dy = (cz - K.z) * .577 - (up - 3) * .816, open = Math.min(1, Math.max(.10, (Math.hypot(dx, dy) - 9) / 9));                          // clouds part round the ship, so she can be steered inside too
        one(F.cloud, a + 1.2 * Math.sin(now * .35 + k), cz, 0, 8.6 + 2.2 * s + Math.min(row, 2) * 2, up, row ? .3 : 1, open, (k & 255) + .005 + .98 * Math.min(1, glow));
      }
      }
      for (const f of all) f.commit();
    },
  };
}
