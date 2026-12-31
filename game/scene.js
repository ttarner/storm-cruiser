// Draws a voyage: reads the run and its events, and knows no rules. Bodies are in shapes.js; light, smoke and water are painted by small shaders, see fx in fleet.js.
// Danger is ember red and pointed, the player's magic ghost green and round. The camera never turns in a voyage, so a flat card can face it once and for all.
import { ROUTE, place } from './route.js';
import { SPELLS } from './spells.js';
import { RING } from './run.js';
import { GALLEON } from './enemies.js';
import { BOSS } from './boss.js';
import { MODELS, LAMP } from './models.js';
import { createFleet } from './fleet.js';
import { facets, longboat, tentacle } from './shapes.js';

const N = -Math.PI / 2, TAU = Math.PI * 2, W = [1, 1, 1], WIDE = 160, HOOP = 46;             // half the storm's width; the radius a ring is drawn for, scaled to its island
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

// the later dangers and skills
const MORE = {
  // where a broadside will go: a road of embers from the ship outwards, filling as the moment comes. flash is how near it is, tall how wide
  aim: `
    let u = p.x/62.0; let z = abs(p.z)/B.y; let n = fxCloud(vec2f(p.x*0.18-t*1.6, p.z*0.35)); let edge = exp(-pow((z-0.93)*13.0, 2.0)); let k = fract(p.x*0.11-t*1.3-z*0.55); let barb = smoothstep(0.62, 0.95, k)*smoothstep(1.0, 0.86, z); let full = smoothstep(B.w+0.03, B.w-0.03, u)*smoothstep(1.0, 0.92, z);
    let fade = smoothstep(0.0, 0.08, u)*smoothstep(1.0, 0.80, u); let c = vec3f(1.55,0.17,0.028)*(edge*1.1+barb*0.45+full*(0.22+0.35*n)); return vec4f(c, clamp(edge*0.6+barb*0.25+full*0.35, 0.0, 0.8))*fade*(0.6+0.4*B.w);`,
  // a ring of shot is coming: the two dark ways out are along x
  eye: `
    let r = length(p.xz); let a = abs(atan2(p.z, p.x)); let out = min(a, 3.14159-a); let open = smoothstep(0.42, 0.62, out); let e = 44.0*B.w; let n = fxCloud(p.xz*0.12+vec2f(t*0.4, 0.0)); let k = fract(atan2(p.z, p.x)*24.0/6.28318+0.5); let ray = smoothstep(0.30, 0.0, abs(k-0.5));
    let rim = exp(-abs(r-e)*0.55)+exp(-abs(r-44.0)*1.4)*0.55; let c = vec3f(1.55,0.17,0.028)*(rim*0.9+ray*0.30*smoothstep(e+1.0, e-6.0, r)+0.10*n)*open; return vec4f(c, clamp(rim*0.5+ray*0.2+0.18, 0.0, 0.8)*open)*smoothstep(46.0, 43.5, r)*smoothstep(4.0, 9.0, r);`,
  // a cannonball of ember
  ball: `
    let u = vec2f(p.x, p.y/0.816); let r = length(u); let n = fxNoise(vec2f(atan2(u.y, u.x)*3.0, t*9.0+A.x)); let core = smoothstep(0.52, 0.36, r); let rim = exp(-abs(r-0.46)*9.0); let halo = exp(-r*3.2)*smoothstep(1.0, 0.7, r)*(0.7+0.5*n);
    return vec4f(vec3f(0.05,0.008,0.004)*core+vec3f(1.9,0.55,0.10)*core*smoothstep(0.34, 0.0, r)+vec3f(1.9,0.24,0.035)*(rim*0.95+halo*0.6), clamp(core+rim*0.6+halo*0.2, 0.0, 1.0));`,
  // fog called up by the player: pale, green where it is thin, thicker at its edge so that the ship stays clear
  fog: `
    let r = length(p.xz)/33.0; let n = fxCloud(p.xz*0.10+vec2f(t*0.35, -t*0.2)); let m = fxCloud(p.xz*0.23-vec2f(t*0.3, t*0.12)+n*1.5); let a = smoothstep(0.12, 0.60, r)*smoothstep(1.0, 0.74, r+(n-0.5)*0.30)*(0.35+0.75*m); let rim = smoothstep(0.25, 0.05, abs(r+(n-0.5)*0.30-0.86));
    return vec4f(mix(vec3f(0.16,0.24,0.23), vec3f(0.44,0.60,0.55), m)*a+vec3f(0.05,0.55,0.30)*rim*0.28, clamp(a, 0.0, 0.86))*B.z;`,
  // the cursed wind in her sails: long streaks that overtake the ship
  gustline: `
    let z = p.z; let id = floor(z*0.9); let h = fxHash(vec2f(id, 3.0)); let y = abs(fract(z*0.9)-0.5+0.25*sin(p.x*0.25+h*6.0+t*3.0)); let x = fract(p.x*0.035-t*(1.5+h)+h*7.0); let s = smoothstep(0.16, 0.02, y)*smoothstep(0.0, 0.55, x)*smoothstep(1.0, 0.85, x)*step(0.35, h);
    let fade = smoothstep(17.0, 8.0, abs(p.x))*smoothstep(8.5, 5.0, abs(z)); return vec4f(mix(vec3f(0.10,1.05,0.55), vec3f(0.55,0.30,1.3), h)*s*1.1, s*0.25)*fade*B.z;`,
  // a whirlpool of the player's: dark water falling away in the middle, arms of foam and ghost light wound into it. tall is how open it is; seen fades it
  whirl: `
    let r = length(p.xz); let a = atan2(p.z, p.x); let R = 26.0; let s = a+5.2*log(r+3.0)-t*2.6-B.y*2.0; let q = vec2f(cos(s), sin(s))*(1.2+r*0.10); let n = fxCloud(q*1.7+vec2f(r*0.16+t*0.9, 0.0)); let m = fxCloud(p.xz*0.30+vec2f(t*0.7, -t*0.4)); let far = r/R;
    let out = smoothstep(1.0, 0.66, far+(m-0.5)*0.45); let wave = 0.5+0.5*sin(s*3.0+(n-0.5)*4.5); let arm = smoothstep(0.55, 0.95, wave)*smoothstep(0.36, 0.60, n+0.10)*smoothstep(3.0, 6.5, r); let tear = smoothstep(0.60, 0.72, fxNoise(vec2f(s*4.0, r*0.55+t*1.5)))*smoothstep(4.0, 9.0, r)*smoothstep(1.0, 0.5, far)*0.55;
    let hole = smoothstep(8.5, 2.5, r+(n-0.5)*4.0); let wall = smoothstep(0.95, 0.15, far); let lip = exp(-abs(r-7.6+(n-0.5)*4.0)*0.75);
    var c = mix(vec3f(0.012,0.120,0.120), vec3f(0.002,0.020,0.028), wall)*(0.55+0.7*n); let foam = clamp(arm*(0.55+0.6*n)+tear, 0.0, 1.0); c = mix(c, vec3f(0.42,0.74,0.62)*(1.0-0.45*wall), foam*0.80); c += vec3f(0.03,0.95,0.48)*(wave*wave*wall*0.20+arm*(0.10+0.30*wall)+lip*0.45); c = mix(c, vec3f(0.001,0.006,0.009), hole);
    let k = out*B.z; return vec4f(c*k, clamp(0.35+0.50*wall+foam*0.4+hole, 0.0, 0.97)*k);`,
  // the phantom ship: only light, brightest along her edges, thinner towards the water, eaten by holes that drift upwards. flash: she has just fired
  phantom: `
    let f = pow(1.0-abs(dot(normalize(N), V)), 1.6); let n = fxCloud(vec2f(p.x*0.7+p.z*0.5, p.y*0.55-t*0.9)); let up = clamp(p.y/9.0, 0.0, 1.0); let holes = smoothstep(0.24, 0.46, n+0.10*up); let seam = 1.0-smoothstep(0.0, 0.14, abs(n-0.38)); let side = 0.5+0.5*clamp(N.x*0.35+N.y*0.55+N.z*0.65, -1.0, 1.0);
    let c = mix(vec3f(0.02,0.30,0.20), vec3f(0.24,0.95,0.62), side*side)*(0.45+0.5*n)+vec3f(0.35,1.05,0.75)*(f*0.55+seam*0.35)+vec3f(0.6,1.1,0.9)*B.w*(0.3+f); let a = clamp(0.42+0.34*side+0.2*f, 0.0, 0.85)*holes*smoothstep(-0.5, 0.9, p.y); return vec4f(c*a*1.15, a*0.72)*B.z;`,
  // her light on the water, and the track she leaves in it
  haunt: `
    let z = abs(p.z); let n = fxCloud(vec2f(p.x*0.35+t*2.2, p.z*0.6)); let hull = length(vec2f((p.x-0.5)/8.5, p.z/3.6)); let pool = exp(-hull*hull*1.6)*0.55; let arm = 1.6+max(5.0-p.x, 0.0)*0.17; let fade = smoothstep(-15.0, 0.0, p.x)*smoothstep(8.0, 5.0, p.x); let v = exp(-abs(z-arm)*2.0)*smoothstep(0.36, 0.62, n)*fade;
    let edge = smoothstep(9.0, 6.0, abs(p.x+3.5)-5.5)*smoothstep(6.0, 4.0, z); return vec4f(vec3f(0.05,0.85,0.48)*pool*(0.6+0.6*n)+vec3f(0.35,0.85,0.65)*v*0.8, clamp(v*0.5+pool*0.25, 0.0, 1.0))*B.z*edge;`,
  // the turning light of a lighthouse: two beams from the lamp, soft at the sides. flash: how strong
  sweep: `
    let d = abs(p.x); let wide = 0.9+d*0.105; let q = length(vec2f(p.z, p.y*1.6))/wide; let n = fxNoise(vec2f(d*0.16-t*1.3, p.z*0.35+A.x)); let core = exp(-q*q*2.4); let a = core*pow(clamp(1.0-d/62.0, 0.0, 1.0), 1.4)*smoothstep(1.2, 3.0, d)*(0.70+0.45*n);
    return vec4f(vec3f(1.60,0.98,0.34)*a*(0.42+0.75*B.w)+vec3f(1.6,1.35,0.85)*a*a*0.35, a*0.10)*B.z;`,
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
  // short lights, by kind: 0 struck, red and pointed; 1 a hit of the player's; 2 something sinks; 3 the gust; 4 the shield breaks; 5 a geyser; 6 the lighthouse flares. seen fades it, flash is kind + age
  burst: `
    let kind = floor(B.w); let a = fract(B.w); let u = vec2f(p.x, p.y/0.816); let r = length(u); let g = atan2(u.y, u.x); let edge = smoothstep(1.0, 0.8, r); let n = fxCloud(u*2.6+A.xy*0.3+vec2f(0.0, -a*1.5));
    if (kind < 0.5) { let k = g*11.0/6.28318+A.x; let tri = 1.0-abs(fract(k)*2.0-1.0); let e = sqrt(a)*(0.40+0.60*pow(tri, 1.5)*(0.6+0.4*fxHash(vec2f(floor(k), 1.0)))); let s = smoothstep(e, e-0.10, r)*smoothstep(a*0.75-0.05, a*0.75+0.20, r+(1.0-a)*0.2); return vec4f(mix(vec3f(1.7,0.16,0.03), vec3f(1.8,0.95,0.35), smoothstep(e*0.7, 0.0, r))*s, s*0.8)*B.z*edge; }
    if (kind < 1.5) { let k = g*13.0/6.28318+A.x; let h = fxHash(vec2f(floor(k), 2.0)); let ray = pow(1.0-abs(fract(k)*2.0-1.0), 5.0)*smoothstep(0.30, 0.0, abs(r-sqrt(a)*(0.45+0.5*h))); let core = exp(-r*r*(9.0+50.0*a)); return vec4f(vec3f(0.12,1.10,0.52)*(ray*1.6+core*0.8)+vec3f(0.9,1.2,1.0)*(core*0.9+ray*0.5), core*0.5+ray*0.4)*B.z*edge; }
    if (kind < 2.5) { let up = vec2f(u.x, u.y-a*0.35); let q = length(up); let smoke = smoothstep(0.35+0.55*a, 0.10+0.35*a, q+(n-0.5)*0.75)*0.85; let spit = smoothstep(0.80, 0.90, fxNoise(vec2f(g*7.0, r*7.0-a*9.0)))*smoothstep(0.95*sqrt(a)+0.05, 0.30, r); let w = length(vec2f(u.x, (u.y+0.12)*1.75)); let ring = smoothstep(0.16, 0.0, abs(w-0.25-0.60*sqrt(a)))*smoothstep(0.35, 0.62, n+0.12);
      let hot = exp(-q*q*16.0)*(1.0-a); return vec4f(vec3f(0.035,0.028,0.045)*smoke+vec3f(1.6,0.42,0.08)*(spit+hot*1.2)+vec3f(0.62,0.74,0.72)*ring*0.8, clamp(smoke+ring*0.7+spit*0.5, 0.0, 1.0))*B.z*edge; }
    if (kind < 3.5) { let s = g+r*4.5-a*7.0; let arc = pow(0.5+0.5*sin(s*2.0), 9.0)*smoothstep(0.05, 0.35, r)*smoothstep(0.25, 0.60, n+0.12); return vec4f(vec3f(0.42,1.05,0.78)*arc, arc*0.35)*B.z*edge; }
    if (kind > 5.5) { let q = length(u); let halo = exp(-q*q*7.0)*(1.0-a)+exp(-abs(q-0.95*sqrt(a))*9.0)*0.7*smoothstep(1.0, 0.85, q); return vec4f(vec3f(1.5,1.05,0.48)*halo, halo*0.25)*B.z*edge; }
    if (kind > 4.5) { let h = (u.y+0.62)/(0.30+1.30*sqrt(a)); let v = u.x/(0.55+0.75*max(h, 0.0)); let jet = fxCloud(vec2f(v*6.0+u.y*1.3+A.x, u.y*2.4-v*0.9-a*6.0)); let drop = fxNoise(vec2f(v*17.0+u.y*7.0, u.y*21.0-v*9.0-a*20.0+A.y)); let wide = 0.13+0.34*h*h+0.10*a; let body = 1.0-abs(u.x)/wide; let top = 1.0-0.55*abs(u.x)/0.6; let fall = 1.0-smoothstep(0.35, 1.0, a);
      let col = smoothstep(0.0, 0.5, body+(jet-0.5)*1.9)*smoothstep(top, top-0.5, h+(jet-0.45)*1.1); let spray = smoothstep(0.78, 0.86, drop)*smoothstep(-0.9, 0.1, body)*smoothstep(1.25, 0.7, h); let base = length(vec2f(u.x, (u.y+0.60)*1.75)); let ring = smoothstep(0.16, 0.0, abs(base-0.85*sqrt(a)))*smoothstep(0.30, 0.55, n+0.1); let foot = smoothstep(0.42, 0.10, base)*fall; let m = clamp((col*fall+spray*0.8)*smoothstep(-0.10, 0.06, h)+ring*0.9+foot*0.8, 0.0, 1.0);
      return vec4f((mix(vec3f(0.02,0.40,0.27), vec3f(0.78,1.12,0.96), clamp(jet*1.25-0.12, 0.0, 1.0))+vec3f(0.02,0.55,0.28)*exp(-abs(u.x)*7.0)*fall)*m, m*0.88)*B.z*smoothstep(1.0, 0.85, max(abs(u.x), abs(u.y))); }
    let e = 0.25+0.70*sqrt(a); let k = g*9.0/6.28318; let gap = smoothstep(0.10, 0.25, abs(fract(k)*2.0-1.0)); let ring = smoothstep(0.14, 0.0, abs(r-e))*gap; return vec4f(vec3f(0.10,0.95,0.55)*ring*1.4+vec3f(0.6,1.1,0.9)*ring*ring, ring*0.6)*B.z*edge;`,
  // storm water, in lengths of 99 m one behind the other, B.w how far back this one lies: black, veined with embers, with torn red points along its front, which is where the harm begins
  storm: `
    let n = fxCloud(vec2f(w.x*0.09, w.z*0.09+t*0.12)); let k = w.x*0.105+fxNoise(vec2f(w.x*0.05, t*0.15))*1.4; let tri = 1.0-abs(fract(k)*2.0-1.0); let e = -2.5+4.0*(n-0.5)+pow(tri, 2.0)*(4.0+6.5*fxHash(vec2f(floor(k), 7.0))+2.5*sin(t*1.6+floor(k)*2.4)); let d = (p.x-B.w)-e;
    let inside = smoothstep(0.35, -0.9, d); let vein = fxCloud(vec2f(w.x*0.23+n*2.0, w.z*0.23-t*0.25)); let crack = smoothstep(0.90, 0.99, 1.0-abs(vein*2.0-1.0))*smoothstep(-24.0, -3.0, p.x-B.w); let foul = fxCloud(vec2f(w.x*0.055+n*1.6+t*0.05, w.z*0.12-t*0.10)); let spume = smoothstep(0.88, 0.99, 1.0-abs(foul*2.0-1.0))*(0.35+vein);
    let rim = exp(-abs(d+0.35)*2.2)*(0.65+0.7*vein); let out = exp(-max(d, 0.0)*0.55)*0.16*step(0.0, d); let c = vec3f(1.65,0.22,0.035)*(rim*1.15+crack*0.65*inside)+vec3f(0.9,0.09,0.01)*out+(vec3f(0.020,0.016,0.034)*(0.4+n)+vec3f(0.010,0.009,0.021)*smoothstep(0.45, 0.75, foul)+vec3f(0.030,0.036,0.060)*spume)*inside;
    return vec4f(c, clamp(inside*0.95+rim*0.7, 0.0, 1.0));`,
  // one cloud of the storm: a lump shaped by light, cold on top, embers below, lit from within when lightning runs through it. flash is its number + the lightning
  cloud: `
    let u = vec2f(p.x, p.y/0.816); let id = floor(B.w); let bolt = fract(B.w); let o = vec2f(id*3.7, id*1.9+t*0.07); let n = fxCloud(u*1.9+o); let r = length(u)+(n-0.5)*0.55; let a = smoothstep(0.86, 0.60, r);
    let n2 = fxCloud(u*1.9+o+vec2f(-0.08, 0.22)); let lump = clamp(0.30+0.62*u.y-0.12*u.x+(n-n2)*1.3, 0.0, 1.0); let step3 = mix(lump, floor(lump*4.0+0.5)/4.0, 0.35); let rim = smoothstep(0.45, 0.80, r)*smoothstep(0.0, 0.7, u.y+u.x*-0.2);
    var c = mix(vec3f(0.006,0.005,0.014), vec3f(0.085,0.078,0.135), step3*step3)+vec3f(0.13,0.17,0.25)*rim*0.8; c += vec3f(0.80,0.10,0.02)*smoothstep(0.15, -0.85, u.y)*(0.25+0.75*n)*B.y*0.95; c += vec3f(0.85,0.72,1.25)*bolt*smoothstep(0.95, 0.1, length(u-vec2f(0.15, -0.1)))*(0.4+1.1*n);
    return vec4f(c*a, a)*B.z;`,
  // lightning from the storm down to the water; tall is its number
  fork: `
    let y = p.y/16.0; let s = B.y*17.0; let x = p.x-((fxNoise(vec2f(p.y*0.35, s))-0.5)*5.0+(fxNoise(vec2f(p.y*1.2, s+4.0))-0.5)*2.0)*smoothstep(0.0, 0.25, y); let x2 = p.x-((fxNoise(vec2f(p.y*0.45, s+8.0))-0.5)*9.0)*smoothstep(0.75, 0.2, y)-((fxNoise(vec2f(p.y*0.35, s))-0.5)*5.0); let d = abs(x); let core = exp(-d*d*9.0); let side = exp(-x2*x2*24.0)*0.5*smoothstep(0.8, 0.6, y);
    let e = smoothstep(1.0, 0.75, y); return vec4f(vec3f(1.5,1.25,1.9)*(core+side)+vec3f(0.55,0.30,1.0)*exp(-d*0.8)*0.45, core*0.5)*e*B.z;`,
  // the way out of the storm: a curtain of pale gold light on the water
  dawn: `
    let y = p.y/18.0; let n = fxNoise(vec2f(w.x*0.33+t*0.10, t*0.25)); let m = fxNoise(vec2f(w.x*1.1-t*0.2, 3.0+t*0.2)); let ray = 0.35+0.9*n*n+0.45*m*n; let a = pow(max(1.0-y, 0.0), 2.2)*ray; let foot = exp(-p.y*1.1);
    return vec4f(vec3f(1.15,0.56,0.12)*a*0.85+vec3f(1.35,0.90,0.38)*foot*0.55, clamp(a*0.45, 0.0, 0.7));`,
  gate: `
    let n = fxCloud(vec2f(w.x*0.25, w.z*0.5-t*0.5)); let a = exp(-abs(p.x)*1.5); let b = exp(-abs(p.x-3.2)*2.6)*step(0.35, fract(w.x*0.25)); let sea = exp(-abs(p.x)*0.22)*n*0.35; return vec4f(vec3f(1.35,0.78,0.22)*(a+b*0.7+sea), a*0.6+b*0.4+sea*0.3);`,
  beam: `
    let y = p.y/44.0; let n = fxNoise(vec2f(p.x*1.4, p.y*0.22-t*1.6)); let x = p.x*(1.0+y*0.3); let c = exp(-x*x*0.9)+exp(-abs(x)*0.9)*0.35; let a = c*(0.45+0.75*n)*pow(max(1.0-y, 0.0), 1.3)*smoothstep(0.0, 0.04, y)*smoothstep(4.0, 2.6, abs(p.x)); return vec4f(ringColor(B.w)*a*0.85, a*0.06)*B.z;`,
  ...MORE,
};
// a circle of runes on the water. flash is how much of it is claimed, 0 to 1: that part burns brighter. tall is the kind of island
const RINGS = `
    let r = length(p.xz)-${HOOP.toFixed(1)}; let a = (atan2(p.z, p.x)+3.14159)/6.28318; let k = a*36.0; let id = floor(k); let c = vec2f((fract(k)-0.5)*${(TAU * (HOOP - 3.2) / 36).toFixed(3)}, r+3.2);
    let on = select(0.0, 1.0, a < B.w); let line = exp(-pow(abs(r+0.35)*2.6, 2.0))+0.6*exp(-pow(abs(r+6.1)*3.4, 2.0))+0.35*exp(-pow(abs(r+6.9)*5.0, 2.0)); var d = 9.0; let q = abs(c);
    if (id%3.0 == 0.0) { if (B.y < 0.5) { d = max(min(max(q.x-0.45, q.y-1.55), max(q.y-0.45, q.x-1.55)), 0.0); } else if (B.y > 3.5) { let v = c*0.95; let g = atan2(v.y, v.x)*8.0/6.28318; d = min(max(length(v)-0.55, 0.0), max(max(abs(fract(g)-0.5)*length(v)*0.79-0.13, 0.95-length(v)), length(v)-1.6)); d = max(d, 0.0); } else if (B.y > 2.5) { d = max(max(q.x*1.7+c.y*0.9-1.0, -c.y-1.4), 0.0); } else { d = max(min(max(q.x*2.4+q.y, 0.0), q.x+q.y*2.4)-0.95, 0.0); } }
    else { let h = vec3f(fxHash(vec2f(id, 1.0)), fxHash(vec2f(id, 2.0)), fxHash(vec2f(id, 3.0))); d = fxLine(c, vec2f(0.0, -1.25), vec2f(0.0, 1.25)); d = min(d, fxLine(c, vec2f(0.0, floor(h.x*3.0)-1.0), vec2f(select(-0.8, 0.8, h.y > 0.5), floor(h.z*3.0)-1.0))); if (h.z > 0.35) { d = min(d, fxLine(c, vec2f(0.0, floor(h.y*3.0)-1.0), vec2f(select(-0.8, 0.8, h.x > 0.5), floor(h.y*2.0)))); } d = max(d-0.12, 0.0); }
    let rune = exp(-d*d*30.0)+exp(-d*2.6)*0.30; let mist = fxCloud(p.xz*0.16+vec2f(t*0.10, -t*0.07)); let haze = smoothstep(-15.0, -1.0, r)*smoothstep(1.4, 0.0, r)*mist*0.28; let near = smoothstep(1.8, 0.4, r);
    let much = (line+rune*0.95)*(0.62+0.38*mist+1.0*on)+haze*(1.0+2.0*on); return vec4f(ringColor(B.y)*much+vec3f(0.8,0.95,0.85)*pow(clamp(line+rune, 0.0, 1.0), 4.0)*(0.05+0.6*on), clamp(much*0.35, 0.0, 0.8))*B.z*near;`;

// the same water, bent into a ring: px is how far inside the edge, and the points go round a whole number of times
FX.maw = FX.storm.replace('let k = w.x*0.105', 'let px = 95.0-length(p.xz); let k = (atan2(p.z, p.x)+3.14159)*63.0/6.28318').replace('(p.x-B.w)-e', 'px*A.w-e').replace('p.x-B.w', 'px');
export function createScene(host) {
  const { T, K } = host, F = {}, calm = matchMedia('(prefers-reduced-motion:reduce)'), add = (k, geometry, o) => { F[k] = createFleet(host, { geometry: Array.isArray(geometry) ? facets(T, geometry, o.smooth) : geometry, length: 2, width: 2, ...o }); };
  const fx = (k, faces, o) => add(k, faces, { fx: FX[k], ride: 'drape', ...o }), model = (k, max, o) => add(k, MODELS[k].make(T), { max, length: MODELS[k].size[0], width: MODELS[k].size[0] / 3, ...o }); let route = null, ground = [];
  add('boat', longboat(T), { max: 56, length: 7 });
  add('arms', tentacle(T), { max: 14, ride: 'up', sway: 1 });
  model('galleon', 5); model('ghostship', 1); for (const k of Object.values(MARK)) model(k, 2, { ride: 'up' }); for (const k of ['crate', 'barrel', 'charm']) model(k, 5); const solid = Object.keys(F).length;
  // blended things, in the order they lie above the water
  fx('gate', grid(-8, 8, 6, -WIDE, WIDE, 60), { max: 1, lift: .4 });
  fx('ring', disc(HOOP - 16, HOOP + 2, 4, 120), { fx: RINGS, max: 4, lift: .45 });
  fx('fog', disc(3, 34, 6, 40), { max: 1, lift: .5 });
  fx('wake', grid(-15, 5, 8, -5, 5, 5), { max: 60, lift: .22 });
  fx('aim', grid(0, 62, 16, -1, 1, 6).map(([w, ...q]) => [w, ...q.map(([x, y, z]) => [x, y, z * 12])]), { max: 4, lift: .5 }); fx('eye', disc(3, 46, 8, 60), { max: 1, lift: .5 });
  fx('whirl', disc(0, 27, 9, 40), { max: 2, lift: .4 });
  fx('haunt', grid(-15, 8, 8, -6, 6, 4), { max: 2, lift: .3 });
  fx('pit', disc(0, 10, 5, 30), { max: 12, lift: .35 });
  fx('froth', grid(-20, 5, 8, -13, 13, 10), { max: 4, lift: .3 });
  fx('storm', grid(-90, 9, 24, -WIDE, WIDE, 60), { max: 4, lift: .7 });
  fx('maw', disc(82, 178, 16, 120), { max: 1, lift: .7 });
  fx('wave', breaker(), { max: 4, smooth: true });
  fx('beam', wall(4, 44), { max: 4, ride: 'up' });
  fx('sweep', [...grid(-62, 62, 2, -8, 8, 1), [W, [-62, -4, 0], [62, -4, 0], [62, 4, 0], [-62, 4, 0]]], { max: 2, ride: 'up' });
  fx('dawn', wall(WIDE, 18), { max: 1, ride: 'up' });
  add('phantom', MODELS.phantom.make(T), { fx: FX.phantom, max: 2, length: 11, width: 4 });
  fx('gustline', grid(-18, 18, 8, -9, 9, 6), { max: 2, lift: 1.2 });
  fx('ball', card(), { max: 48, ride: 'up', lift: 2 });
  fx('spirit', grid(-7.5, 2, 1, -2, 2, 1), { max: 32, ride: 'up', lift: 2 });
  fx('chain', grid(-.5, .5, 1, -.5, .5, 1), { max: 8, ride: 'up', lift: 3 });
  fx('shield', new T.SphereGeometry(1, 28, 12, 0, TAU, 0, 1.7), { max: 1, ride: 'up', front: true });
  fx('fork', wall(6, 16), { max: 2, ride: 'up' });
  fx('cloud', card(), { max: 72, ride: 'up' });
  fx('burst', card(), { max: 24, ride: 'up', lift: 2 });
  const all = Object.values(F); all.forEach((f, i) => { f.mesh.renderOrder = i < solid ? 0 : 1 + i * .1; });
  const pool = n => Array.from({ length: n }, () => ({ t: 9, x: 0, y: 0, z: 0, h: 0, size: 1, kind: 0 }));
  const sunk = pool(14), souls = pool(20), bursts = pool(24), arc = { t: 9, n: 0, x: new Float32Array(8), z: new Float32Array(8), h: new Float32Array(8), l: new Float32Array(8) }, sky = { t: 9, next: 1, x: 0, n: 0 }; let now = 0, nSunk = 0, nSoul = 0, nBurst = 0, struck = 9, warm = true, front = 0, fired = 9; const spook = { t: 9, up: 0, x: 0, z: 0, h: 0 }, flare = { t: 9, x: 0, z: 0 };               // front: where the storm is drawn, which takes a moment to fall back; spook: the phantom ship coming up and going under
  const burst = (x, z, size, kind) => { const b = bursts[nBurst++ % 24]; b.t = b.y = 0; b.x = x; b.z = z; b.size = size; b.kind = kind; };
  const spout = (x, z, size) => { burst(x, z - size * .34, size, 5); bursts[(nBurst + 23) % 24].y = size * .5; };       // its foot is on the water, not its middle
  const zero = () => { for (const f of all) f.count = 0; };
  const one = (f, x, z, h, size, up, tall, seen, flash) => { if (f.count < f.max) f.set(f.count++, x, z, h, size, up, tall, seen, flash); };
  function bolt(points) {
    let n = 0; for (let i = 1; i < points.length && n < 8; i++, n++) { const [x, z] = points[i - 1], [X, Z] = points[i]; arc.x[n] = (x + X) / 2; arc.z[n] = (z + Z) / 2; arc.h[n] = Math.atan2(Z - z, X - x); arc.l[n] = Math.hypot(X - x, Z - z) || 1; burst(X, Z, 6, 1); }
    arc.n = n; arc.t = 0;
  }
  // the storm stands round the ghost ship and the player: a ring of burning water, and clouds behind it wherever the screen shows them
  function arena(run, dt) {
    const [cx, cz] = place(route.arena.along, route.arena.across), R = run.boss.wall, side = 55 * host.camera.aspect + 14; one(F.maw, cx, cz, 0, R / route.arena.r); sky.t += dt; if (now > sky.next) { sky.next = now + 1.7 + 1.6 * Math.abs(Math.sin(now * 7.7)); sky.t = 0; sky.n = (sky.n + 7) % 50; }
    const lit = calm.matches ? 0 : Math.max(0, 1 - sky.t / .55); if (lit > .25) { const a = sky.n * 2.1; one(F.fork, cx + Math.cos(a) * (R + 9), cz + Math.sin(a) * (R + 9), 0, 1, -.5, sky.n, Math.min(1, lit * 1.4)); }
    for (let row = 0; row < 3; row++) { const r = R + 15 + row * 11, n = Math.round(r * TAU / 9.5); for (let i = 0; i < n; i++) {
      const a = (i + row * .5) / n * TAU, k = i + row * 131, s = Math.sin(k * 5.1), X = cx + Math.cos(a) * (r + 2 * s), Z = cz + Math.sin(a) * (r + 2 * s); if (Math.abs(X - K.x) > side || Z - K.z > 72 || K.z - Z > 120) continue;
      const up = 1.5 + row * 3.2 + .5 * Math.sin(now * .6 + k), dx = X - K.x, dy = (Z - K.z) * .577 - (up - 3) * .816, clear = Math.min(1, Math.max(.10, (Math.hypot(dx, dy) - 9) / 9)); one(F.cloud, X, Z, 0, 8.6 + 2.2 * s + row * 2, up, row ? .25 : 1, clear, (k & 255) + .005 + .98 * Math.min(1, lit * .5));
    } }
  }
  // the phantom ship comes up out of the water beside the player, and goes under again where she ends
  let hp = 0;
  function haunt(run, dt) {
    const g = run.phantom; fired += dt; spook.up += dt; spook.t += dt;
    if (g.left > 0 || g.ram > 0) {
      const k = Math.min(1, spook.up / .8), up = k * (2 - k), seen = up * (g.ram > 0 || run.up.ram ? 1 : Math.min(1, g.left / .5 + .35)); hp = g.h; one(F.phantom, g.x, g.z, g.h, 1, (up - 1) * 7, 1, seen, Math.max(0, 1 - fired / .25) * (calm.matches ? .3 : 1)); one(F.haunt, g.x, g.z, g.h, 1, 0, 1, seen);
      if (g.ram > 0) one(F.gustline, g.x, g.z, g.h, .8, 1, 1, 1);
    } else if (spook.t < .8) { const k = spook.t / .8; one(F.phantom, spook.x, spook.z, spook.h, 1, -7 * k * k, 1, 1 - k); one(F.haunt, spook.x, spook.z, spook.h, 1, 0, 1, 1 - k); }
  }
  // the light of a lighthouse goes round. Once the ship has woken it, it turns on the storm for three seconds, then goes round again, fainter
  function lamp(r, i, s, dt) {
    flare.t += dt; const on = flare.t < 3 && s.done, k = on ? Math.min(1, flare.t / .4, (3 - flare.t) / .6) : 0; one(F.sweep, r.x + LAMP[0], r.z + LAMP[2], on ? Math.PI / 2 + .25 * Math.sin(flare.t * 3) : now * .55 + r.x, 1 + .15 * k, ground[i] + LAMP[1], 1, s.done && !on ? .55 : 1, k);
  }
  return {
    fleets: F,
    get draws() { let n = 0; for (const f of all) if (f.mesh.visible) n++; return n; },
    reset(r) { route = r; ground = r.islands.map(i => i.kind === 'merchant' ? 0 : Math.max(.4, host.groundAt(i.x, i.z))); for (const s of souls) s.t = 9; for (const s of sunk) s.t = 9; for (const b of bursts) b.t = 9; arc.t = sky.t = struck = 9; sky.next = 1; now = 0; warm = true; front = -1e9; fired = spook.t = flare.t = 9; spook.up = 9; },
    hide() { zero(); for (const f of all) f.commit(); },
    event(e) {
      if (e.type === 'hit') burst(e.x, e.z, 4, 1);
      else if (e.type === 'sunk') { const s = sunk[nSunk++ % 14]; s.t = 0; s.x = e.x; s.z = e.z; s.kind = e.kind; s.h = e.kind === 'longboat' ? Math.atan2(K.z - e.z, K.x - e.x) : e.h; const big = e.kind === 'ghost' ? 30 : e.kind === 'longboat' ? 8.5 : e.kind === 'galleon' ? 17 : 12; burst(e.x, e.z, big, 2); if (big > 13) for (const d of [-6, 6]) burst(e.x + Math.cos(e.h) * d, e.z + Math.sin(e.h) * d, big * .6, 2);
        for (let i = 0; i < (e.xp || 0) && i < 5; i++) { const q = souls[nSoul++ % 20]; q.t = -i * .09; q.x = e.x + Math.sin(i * 2.4) * 3; q.z = e.z + Math.cos(i * 2.4) * 3; } }
      else if (e.type === 'broadside') burst(e.x, e.z, 7, 0);
      else if (e.type === 'blast') burst(K.x, K.z, e.r, 4);
      else if (e.type === 'whirl') burst(e.x, e.z, 16, 4);
      else if (e.type === 'geyser') spout(e.x, e.z, 21);
      else if (e.type === 'phantom') { spook.up = 0; spook.t = 9; burst(e.x, e.z, 11, 4); }
      else if (e.type === 'phantomShot') fired = 0;
      else if (e.type === 'phantomGone') { spook.t = 0; spook.x = e.x; spook.z = e.z; spook.h = hp; }
      else if (e.type === 'guard') burst(e.x, e.z, 10, 4);
      else if (e.type === 'ram') { spout(e.x, e.z, 13); burst(e.x, e.z, 12, 4); }
      else if (e.type === 'visit' && e.kind === 'light') { const i = route.islands.findIndex(i => i.id === e.id), o = route.islands[i]; flare.t = 0; burst(o.x + LAMP[0], o.z - 1, 26, 6); bursts[(nBurst + 23) % 24].y = ground[i] + LAMP[1] - 2; }
      else if (e.type === 'loot') burst(e.x, e.z, 6, 1);
      else if (e.type === 'stage') { const b = [K.x, ROUTE.start.z - route.arena.along]; burst(b[0], b[1], 40, 4); }
      else if (e.type === 'hurt' && e.x !== undefined) { if (e.amount) burst((e.x + K.x) / 2, (e.z + K.z) / 2, 8, 0); else struck = 0; }
      else if (e.type === 'hurt' && e.by === 'rocks') burst(K.x, K.z, 8, 0);
      else if (e.type === 'shieldBroke') burst(K.x, K.z, 13, 4);
      else if (e.type === 'dodge') burst(K.x, K.z, 9, 3);
      else if (e.type === 'lightning') bolt(e.points);
    },
    // x: the middle of the screen, which the storm and the finish follow
    draw(run, dt, x) {
      zero(); now += dt; struck += dt;
      if (warm) { warm = false; for (const f of all) one(f, K.x, K.z, 0, 0, 0, 1, 1, 0); }                     // one of everything at no size, so the graphics are ready before the first fight
      for (const f of run.foes) {
        if (f.kind === 'longboat') { one(F.boat, f.x, f.z, f.h, 1.12); one(F.wake, f.x, f.z, f.h, 1.12); continue; }
        if (f.kind === 'galleon' || f.kind === 'ghost') {
          const big = f.kind === 'ghost', near = f.state === 'brace' ? BOSS.ram.aim : f.state === 'eye' ? BOSS.ring.aim : big ? BOSS.aim : GALLEON.aim, k = Math.min(1, f.t / near); one(big ? F.ghostship : F.galleon, f.x, f.z, f.h, 1); one(F.wake, f.x, f.z, f.h, big ? 3.6 : 2.2);
          if (f.state === 'aim' || f.state === 'brace') one(F.aim, f.x, f.z, f.dir, 1, 0, f.state === 'brace' ? 6 : big ? 11 : 8, 1, k); else if (f.state === 'eye') one(F.eye, f.x, f.z, f.dir, 1, 0, 1, 1, k); continue;
        }
        const up = f.state === 'up', s = Math.min(1, f.t / .8);
        one(F.pit, f.x, f.z, 0, up ? 1 : .35 + .65 * s, 0, up ? 1 : 0, up ? 1 : s);
        if (up) { const r = Math.min(1, f.t / .6), k = r * r * (3 - 2 * r); one(F.arms, f.x, f.z, f.id, .85 + .2 * k, (k - 1) * 11); }
      }
      for (const s of sunk) if (s.t < 1.8) { s.t += dt; const d = s.t / 1.8; if (s.kind === 'tentacle') one(F.arms, s.x, s.z, s.x, 1 - .25 * d, -11 * d * d); else if (s.kind !== 'longboat') one(s.kind === 'ghost' ? F.ghostship : F.galleon, s.x, s.z, s.h + d * .3, 1, -(s.kind === 'ghost' ? 22 : 15) * d * d); else one(F.boat, s.x, s.z, s.h + d * .7, 1.12, -6.5 * d * d); }
      for (const w of run.whirls) { const a = Math.min(1, w.t / .6), l = Math.min(1, (SPELLS.whirl.life - w.t) / .5); one(F.whirl, w.x, w.z, 0, SPELLS.whirl.r / 26 * (.35 + .65 * a * (2 - a)), 0, a, Math.max(0, Math.min(a * 1.6, l))); }
      haunt(run, dt);
      for (const b of run.shots) one(F.spirit, b.x, b.z, Math.atan2(b.vz, b.vx), b.by ? .85 : 1);
      for (const b of run.balls) one(F.ball, b.x, b.z, 0, 1.75);
      for (const q of souls) if (q.t < .7) { q.t += dt; if (q.t < 0) continue; const k = (q.t / .7) ** 2; one(F.spirit, q.x + (K.x - q.x) * k, q.z + (K.z - q.z) * k, Math.atan2(K.z - q.z, K.x - q.x), .7, 1); }
      for (const l of run.loot) if (Math.abs(l.z - K.z) < 130) one(F[l.kind], l.x, l.z, .35 * Math.sin(now * .7 + l.id), 1.15, l.kind === 'charm' ? .4 + .4 * Math.sin(now * 1.6 + l.id) : 0);
      if (run.fog.left > 0) one(F.fog, K.x, K.z, 0, 1, 0, 1, Math.min(1, run.fog.left / .8)); if (run.wind.left > 0) one(F.gustline, K.x, K.z, K.h, 1, 0, 1, Math.min(1, run.wind.left / .6));
      for (const w of run.waves) { const a = Math.min(1, w.t / .4), l = Math.max(0, Math.min(1, (SPELLS.wave.life - w.t) / .7)); one(F.froth, w.x, w.z, w.h, .55 + .45 * a, 0, 1, l * a); one(F.wave, w.x, w.z, w.h, .55 + .45 * a, 0, Math.max(.05, a * l) * (1 + .06 * Math.sin(now * 7)), l); }
      for (let i = 0; i < run.islands.length; i++) {
        const s = run.islands[i], r = route.islands[i], k = KIND[r.kind]; if (Math.abs(r.z - K.z) > 220) continue;
        one(F[MARK[r.kind]], r.x, r.z, 0, 1, ground[i]); one(F.ring, r.x, r.z, s.done ? 0 : now * .04, r.ring / HOOP, 0, k, s.done ? .14 : 1, s.done ? 0 : s.stay / RING.stay); if (k === 4) { lamp(r, i, s, dt); continue; } if (!s.done) one(F.beam, r.x, r.z, 0, 1, 2, 1, 1, k);
      }
      if (run.shield.left > 0) { const l = run.shield.left, a = Math.min(1, (SPELLS.shield.life - l) / .2, l / .25); one(F.shield, K.x, K.z, 0, 7 * (.6 + .4 * a), 0, 1, a * (.6 + .4 * run.shield.hp / SPELLS.shield.hp), Math.max(0, 1 - struck / .35) * (calm.matches ? .3 : 1)); }
      if (arc.t < .45) { const seen = (calm.matches ? .5 : 1) * Math.min(1, 1.6 * (1 - arc.t / .45)); arc.t += dt; for (let i = 0; i < arc.n; i++) one(F.chain, arc.x[i], arc.z[i], arc.h[i], arc.l[i], 0, i + 1, seen); }
      for (const b of bursts) { const life = b.kind === 2 || b.kind === 5 ? .9 : b.kind === 6 ? 1.2 : b.kind === 3 ? .6 : .45; if (b.t < life) { b.t += dt; const a = Math.min(.985, b.t / life); one(F.burst, b.x, b.z, 0, b.size, b.y, 1, 1 - a * a, b.kind + .005 + a * .985); } }
      // the way in to the ghost ship
      const goal = ROUTE.start.z - route.length; if (!run.boss) { one(F.gate, x, goal, N); one(F.dawn, x, goal, 0); }
      // the storm: burning water in front, and behind it rows of cloud that climb towards the eye. A bolt runs through it every two seconds or so, never faster
      if (run.boss) arena(run, dt); else {
      front = run.storm < front - .5 ? Math.max(run.storm, front - dt * 95) : run.storm; const z = ROUTE.start.z - front; for (let k = Math.max(0, Math.floor((K.z - z - 150) / 99)); k * 99 < K.z - z + 85 || k === 0; k++) one(F.storm, x, z + k * 99, N, 1, 0, 1, 1, k * 99);        // from the front, or the top of the screen, to well below its bottom
      if (now > sky.next) { sky.next = now + 1.7 + 1.6 * Math.abs(Math.sin(now * 7.7)); sky.t = 0; sky.n = (sky.n + 1) % 50; sky.x = x + 26 * Math.sin(now * 13.1); } sky.t += dt;
      const lit = calm.matches ? 0 : Math.max(0, 1 - sky.t / .55); if (lit > .25) one(F.fork, sky.x, z + 5, 0, 1, -.5, sky.n, Math.min(1, lit * 1.4));
      const wide = Math.min(24, Math.ceil(host.camera.aspect * 11) + 4), rows = Math.min(7, 72 / wide | 0), near = Math.round(x / 9) * 9; for (let i = 0; i < wide * rows; i++) {
        const row = i / wide | 0, a = near + (i % wide - (wide - 1) / 2) * 9 + (row % 2) * 4.5, k = Math.round(a / 4.5) + row * 131, s = Math.sin(k * 5.1), glow = lit * Math.max(0, 1 - Math.abs(a - sky.x) / 17), up = 1.5 + Math.min(row, 2) * 3.2 + .5 * Math.sin(now * .6 + k), cz = z + 14 + row * 10 + 2 * s;
        const dx = a - K.x, dy = (cz - K.z) * .577 - (up - 3) * .816, open = Math.min(1, Math.max(.10, (Math.hypot(dx, dy) - 9) / 9));                          // clouds part round the ship, so she can be steered inside too
        one(F.cloud, a + 1.2 * Math.sin(now * .35 + k), cz, 0, 8.6 + 2.2 * s + Math.min(row, 2) * 2, up, row ? .25 : 1, open, (k & 255) + .005 + .98 * Math.min(1, glow));
      }
      }
      for (const f of all) f.commit();
    },
  };
}
