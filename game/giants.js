// Draws the three great enemies of the later routes, and the face in the storm. Knows no rules: it reads the run and its events, as scene.js does, whose helpers it is given.
// Bodies are in giant-shapes.js, bent here every frame; water and cloud are painted by small shaders, see fx in fleet.js. Marks, walls of water, balls and currents are drawn by scene.js.
import * as G from './giant-shapes.js';
import { ROUTE, place } from './route.js';
import { facets } from './shapes.js';
import { LONG } from './ending.js';

const TAU = Math.PI * 2, W = [1, 1, 1], END = LONG.won, HALF = 27;                                  // seconds each of them takes to go: the moments below are written for that; half the side of the cloud the face is painted on
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = v => { v = clamp(v); return v * v * (3 - 2 * v); }, to = (v, w, d) => v < w ? Math.min(w, v + d) : Math.max(w, v - d), turned = a => Math.atan2(Math.sin(a), Math.cos(a));
const grid = (x, X, nx, z, Z, nz) => { const f = [], a = i => x + (X - x) * i / nx, b = j => z + (Z - z) * j / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) f.push([W, [a(i), 0, b(j)], [a(i), 0, b(j + 1)], [a(i + 1), 0, b(j + 1)], [a(i + 1), 0, b(j)]]); return f; };
const disc = (R, rings, n) => { const f = [], at = (q, j) => [Math.cos(j / n * TAU) * q, 0, Math.sin(j / n * TAU) * q]; for (let i = 0; i < rings; i++) for (let k = 0; k < n; k++) f.push([W, at(R * i / rings, k), at(R * i / rings, k + 1), at(R * (i + 1) / rings, k + 1), at(R * (i + 1) / rings, k)]); return f; };

const FX = {
  // the leviathan on the water. flash 0: its shadow, 60 m of it, before anything else is seen; 1: the sea torn white round what stands out of it
  shade: `
    let n = fxCloud(p.xz*0.16+vec2f(t*0.12, A.x*0.1)); let m = fxCloud(p.xz*vec2f(0.38, 0.55)+vec2f(t*0.5, -t*0.2)); let k = clamp((p.x+30.0)/60.0, 0.0, 1.0);
    if (B.w > 0.5) { let w = 6.9*smoothstep(-24.0, -4.0, p.x)*mix(1.0, 0.84, smoothstep(2.0, 12.0, p.x))*sqrt(clamp((27.5-p.x)/9.0, 0.0, 1.0)); let d = abs(p.z)-w; let on = smoothstep(-25.0, -18.0, p.x)*smoothstep(30.0, 25.0, p.x);
      let foam = smoothstep(0.42, 0.62, m+0.34*exp(-abs(d-0.5)*0.75)-0.10)*smoothstep(5.5, 0.6, d+(n-0.5)*3.0)*smoothstep(-3.0, -0.6, d)*on; let deep = smoothstep(4.5, -1.0, d)*0.62*on; return vec4f(vec3f(0.34,0.42,0.42)*foam*0.8, clamp(deep+foam*0.7, 0.0, 0.95))*B.z; }
    let z = abs(p.z+sin(p.x*0.11-t*1.5)*2.6*(1.0-k)*(1.0-k)); let body = z-7.4*smoothstep(0.02, 0.60, k)*sqrt(clamp((1.0-k)/0.22, 0.0, 1.0))-0.7; let fin = fxLine(vec2f(p.x, z), vec2f(9.0, 5.0), vec2f(-1.5, 13.0+0.8*sin(t*1.5)))-1.7*smoothstep(15.0, 4.0, z)-0.4; let fluke = fxLine(vec2f(p.x, z), vec2f(-26.0, 0.3), vec2f(-31.0, 7.0))-1.5*smoothstep(8.5, 1.0, z)-0.3;
    let d = min(body, min(fin, fluke))+(n-0.5)*2.4; let a = smoothstep(1.3, -1.6, d); let lip = exp(-pow(abs(d-1.3)*0.75, 2.0))*smoothstep(0.42, 0.70, m); return vec4f(vec3f(0.0,0.004,0.008)*a+vec3f(0.10,0.19,0.20)*lip*0.55, clamp(a*0.88+lip*0.22, 0.0, 0.95))*B.z;`,
  // water running into its open jaws, faster the nearer. flash: how near the bite is; tall 1: with the rim of embers where it lands, points inwards like teeth
  draught: `
    let r = length(p.xz); let a = atan2(p.z, p.x); let s = a+0.55*log(r+1.0); let q = vec2f(cos(s), sin(s)); let run = 26.0/(r+4.0)+t*1.5; let n = fxCloud(q*7.0+vec2f(run*1.1, -run*0.7)); let m = fxCloud(q*3.0+vec2f(-run*0.8, run*0.9)+4.0); let on = smoothstep(27.0, 19.0, r+(m-0.5)*7.0);
    let streak = smoothstep(0.52, 0.72, n*0.7+m*0.35)*smoothstep(1.5, 6.0, r)*on; let deep = smoothstep(17.0, 3.0, r)*0.70; var c = vec3f(0.30,0.40,0.41)*streak*0.75; var cover = clamp(deep+streak*0.55, 0.0, 0.95);
    if (B.y > 0.5) { let k = a*22.0/6.28318; let tri = 1.0-abs(fract(k)*2.0-1.0); let e = 13.0-(1.2+4.6*B.w)*pow(tri, 1.4)*(0.75+0.25*fxHash(vec2f(floor(k), 2.0))); let tooth = smoothstep(e-0.2, e+0.35, r)*smoothstep(13.3, 12.9, r); let line = exp(-pow(abs(r-13.0)*1.7, 2.0)); let hot = tooth*(0.35+0.5*n)+line; c += vec3f(1.55,0.17,0.028)*hot*(0.65+0.35*B.w); cover = clamp(cover+hot*0.5, 0.0, 0.95); }
    return vec4f(c, cover)*B.z;`,
  // the water the witch stands in. It climbs her, with the lines the tides left going round. C: how it turns, how hard it runs, how far it has fallen, stage
  robe: `
    let a = atan2(p.z, p.x); let way = select(1.0, -1.0, C.z > 0.01); let s = a+C.x*(t*2.4-p.y*0.16); let q = vec2f(cos(s), sin(s)); let run = (p.y*0.30-t*(0.75+1.3*C.y+2.5*C.z)*way)+C.x*0.0; let n = fxCloud(vec2f(q.x*4.6+run*0.35, q.y*4.6+run*0.55)); let fine = fxNoise(vec2f(q.x*9.0+run*0.8, q.y*9.0-run*0.9)); let f = pow(1.0-abs(dot(normalize(N), V)), 2.2); let up = clamp(N.y*0.35+N.z*0.45+0.45, 0.0, 1.0);
    let line = max(exp(-pow((p.y-1.7-0.5*sin(a*3.0+t*0.6)-(n-0.5)*1.4)*2.4, 2.0)), max(exp(-pow((p.y-4.6-0.35*sin(a*2.0-t*0.5)-(n-0.5)*1.2)*2.8, 2.0)), exp(-pow((p.y-9.0-0.3*sin(a*3.0+t*0.4)-(n-0.5))*3.2, 2.0))));
    let vein = smoothstep(0.54, 0.74, n*0.55+fine*0.52); let foam = clamp(vein*0.75+line*smoothstep(0.30, 0.55, fine)*0.9+smoothstep(1.4, -0.8, p.y+(n-0.5)*3.0)*0.75, 0.0, 1.0);
    var c = mix(vec3f(0.003,0.013,0.024), vec3f(0.026,0.062,0.085), up*(0.35+0.9*n))+vec3f(0.08,0.14,0.17)*f*0.7; c = mix(c, vec3f(0.30,0.35,0.36)*(0.30+0.70*up), foam*foam*0.85); let hole = smoothstep(C.z*1.25-0.25, C.z*1.25, n+0.12); let k = mix(1.0, hole, step(0.01, C.z)); return vec4f(c, 0.95)*k*B.z;`,
  /* The storm's face: cloud heaped into a head, turned as a ball is turned, so that it can look any way. The brows are two hulls, keel up; the nose a broken mast; the teeth more masts, still with their yards; five more stand for a crown, one across the other four.
     C: how far it looks right, how far up, ember in 20 steps + the lightning, how wide the mouth is. N: where the ship is on the card, and twice the stage + how much of it has gathered. flash: how far it has torn apart at the end */
  visage: `
    let u0 = vec2f(p.x, p.y/0.816); let n = fxCloud(u0*vec2f(2.3, 3.1)+vec2f(t*0.05, -t*0.07)); let m = fxCloud(u0*vec2f(5.2, 7.0)+vec2f(-t*0.06, t*0.05)+n); let stage = floor(N.z*0.5); let gather = N.z-2.0*stage; let ember = floor(C.z)*0.05; let light = fract(C.z); let loose = 0.085+0.30*(1.0-gather); let u = u0+vec2f(n-0.5, m-0.5)*loose;
    let slim = 0.62*(1.0-0.30*smoothstep(0.05, -0.85, u.y)); let q = (u-vec2f(0.0, -0.04))/vec2f(slim, 0.76); let rr = dot(q, q); let z = sqrt(max(0.0, 1.0-rr)); let cy = cos(C.x); let sy = sin(C.x); let cp = cos(C.y); let sp = sin(C.y);
    let z1 = q.x*sy+z*cy; let f = vec2f(q.x*cy-z*sy, q.y*cp-z1*sp); let front = smoothstep(0.02, 0.30, q.y*sp+z1*cp)*smoothstep(1.02, 0.90, rr); let a = vec2f(abs(f.x), f.y); let far = 1.24; let nz = vec2f(q.x*cy-z*sy*far, q.y*cp-z1*sp*far);
    let side = select(-1.0, 1.0, f.x > 0.0); let ang = 0.035*stage;
    // hollows: the eyes, the mouth, the cheeks
    let socket = fxLine(a, vec2f(0.27, 0.11-ang), vec2f(0.47, 0.14+ang))-0.165; let hollow = smoothstep(0.05, -0.06, socket+(m-0.5)*0.07)*front;
    let gape = 0.075+0.045*stage+0.17*C.w; let lip = -0.50-0.42*f.x*f.x+0.03*C.w; let wide = 0.40+0.03*stage; let arch = sqrt(max(0.0, 1.0-pow(f.x/wide, 2.0))); let below = f.y-lip; let mouth = select(-below*mix(1.0, 0.72, C.w), below*mix(1.0, 1.75, C.w), below > 0.0)-gape*arch*(0.52+0.55*fxNoise(vec2f(f.x*10.0, 2.0+5.0*step(0.0, below)))+0.38*fxNoise(vec2f(f.x*31.0, 4.0+5.0*step(0.0, below)))); let maw = smoothstep(0.030, -0.030, mouth+(m-0.5)*0.06)*smoothstep(wide+0.02, wide-0.04, abs(f.x))*front;
    let cheek = smoothstep(0.20, 0.02, fxLine(a, vec2f(0.66, -0.12), vec2f(0.47, -0.55)))*front;
    // cold light from above on what stands out: brow, cheekbone, lip, chin
    var lit = clamp(0.30+0.34*q.y-0.18*q.x+(n-0.5)*0.95+(m-0.5)*0.40, 0.0, 1.0); let bone = smoothstep(0.12, 0.0, abs(socket-0.09))*smoothstep(0.30, 0.02, f.y)*smoothstep(-0.22, -0.05, f.y)*0.42; let chin = smoothstep(0.22, 0.02, length((f-vec2f(0.0, lip-gape-0.16))*vec2f(0.75, 1.3)))*0.40; let upper = smoothstep(0.08, 0.0, abs(f.y-lip-gape*arch-0.07))*smoothstep(wide, wide*0.4, abs(f.x))*0.24; let crease = smoothstep(0.028, 0.004, abs(fxLine(a, vec2f(0.15, -0.20), vec2f(0.47, -0.50))))*0.45*front;
    let folds = smoothstep(0.55, 1.0, sin((f.y-f.x*f.x*0.25+(n-0.5)*0.16)*46.0))*smoothstep(0.36, 0.44, f.y)*smoothstep(0.78, 0.62, f.y)*smoothstep(0.55, 0.25, a.x)*0.35*front;
    lit = clamp((lit+(bone+chin+upper)*front*gather)*(1.0-0.60*cheek)*(1.0-(crease+folds)*gather), 0.0, 1.0); lit = mix(lit, floor(lit*4.0+0.5)/4.0, 0.25);
    var c = mix(vec3f(0.010,0.011,0.024), vec3f(0.165,0.195,0.275), lit*lit*1.2)*mix(0.55, 1.0, gather)*(1.0+1.5*light*smoothstep(1.3, 0.2, rr)); let rim = smoothstep(0.60, 1.0, rr)*smoothstep(1.35, 1.0, rr)*smoothstep(0.0, 0.8, q.y); c += vec3f(0.07,0.09,0.13)*rim*n;
    // the nose: a mast snapped off, wide at its foot
    let nx = nz.x-0.02*sin(nz.y*9.0); let nw = 0.045+0.085*smoothstep(0.20, -0.24, nz.y); let nin = smoothstep(0.26, 0.10, nz.y)*smoothstep(-0.27, -0.21, nz.y)*front*gather; let nose = smoothstep(nw, nw-0.03, abs(nx))*nin; let grain = 0.7+0.5*fxNoise(vec2f(nx*70.0, nz.y*5.0)); c = mix(c, mix(vec3f(0.205,0.215,0.265), vec3f(0.026,0.025,0.042), smoothstep(-0.03, 0.03, nx+0.02))*grain*(1.0+light), nose*0.85); let under = smoothstep(0.045, 0.010, abs(nz.y+0.262+0.12*abs(nz.x)))*smoothstep(0.15, 0.09, abs(nz.x))*front*gather; c = mix(c, vec3f(0.006,0.006,0.012), under*0.9);
    // what looks out of it: lightning held behind the cloud; ember only when it is about to strike
    let glow = mix(vec3f(0.66,0.84,1.15), vec3f(1.65,0.26,0.030), ember); let step5 = floor(t*4.0+side)*3.1; let jag = (fxNoise(vec2f(f.x*13.0, step5))-0.5)*0.17+(fxNoise(vec2f(f.x*37.0, step5+5.0))-0.5)*0.06; let ex = (a.x-0.37)/0.155; let fork = abs(a.y-0.125-(a.x-0.37)*(0.15+ang*3.0)-jag*(1.0-ex*ex*0.5)); let thin = 0.010+0.002*ember; let eye = exp(-pow(fork/thin, 2.0)*0.7)*smoothstep(1.0, 0.72, abs(ex)); let spot = length((a-vec2f(0.37, 0.125))*vec2f(0.75, 1.1)); let heart = exp(-spot*spot*900.0)*0.35; let halo = exp(-length((a-vec2f(0.37, 0.125))*vec2f(0.55, 1.5))*8.0);
    c = mix(c, vec3f(0.003,0.003,0.008)+glow*halo*mix(0.10+0.16*light, 0.04, ember), hollow*gather); c += glow*(eye*0.85+heart*0.9*(1.0-ember))*hollow*gather*(0.70+0.20*stage+0.8*max(ember, light));
    // the mouth: masts of ships it has swallowed, still with their yards, and the same light far down
    let deep = clamp((f.y-lip)/max(gape, 0.01)*0.5+0.5, 0.0, 1.0); let throat = (0.16+0.08*stage+0.20*C.w+0.30*light)*pow(1.0-deep, mix(2.0, 3.2, C.w))*mix(1.0, 0.55, ember)*smoothstep(0.30, 0.72, m*0.6+n*0.5)*mix(1.0, smoothstep(wide*0.95, 0.05, abs(f.x)), C.w); var inner = vec3f(0.004,0.004,0.010)+glow*throat;
    let tk = f.x*11.0+0.5; let ti = floor(tk); let th = fxHash(vec2f(ti, 7.0)); let ty = f.y-lip+gape*mix(1.0, 1.38, C.w); let tx = (fract(tk)-0.5+(th-0.5)*0.35)/11.0-(th-0.5)*ty*0.55; let tall = gape*(0.75+1.15*th); let pole = smoothstep(0.0150, 0.0070, abs(tx)+ty*0.012)*smoothstep(tall, tall-0.02, ty); let yard = min(1.0, smoothstep(0.012, 0.005, abs(ty-tall*0.74+tx*(th-0.5)*1.4))*smoothstep(0.037, 0.031, abs(tx))+smoothstep(0.012, 0.005, abs(ty-tall*0.45-tx*0.3))*smoothstep(0.046, 0.040, abs(tx))*step(0.5, th)); inner = mix(inner, vec3f(0.006,0.005,0.008), max(pole, yard*step(0.09, gape))); c = mix(c, inner, maw*gather);
    // the brows: hulls torn from below, their ribs hanging over the eyes
    let bd = vec2f(0.58, 0.10+ang*3.4); let bl = normalize(bd); let bp = a-vec2f(0.075, 0.250-ang*1.4); let bx = dot(bp, bl)/length(bd); let by = bp.y*bl.x-bp.x*bl.y-0.05*sin(clamp(bx, 0.0, 1.0)*3.14159); let keel = 0.080*pow(max(0.0, 1.0-pow(bx*2.0-1.0, 2.0)), 0.6)+0.006; let gone1 = step(0.42, fxHash(vec2f(floor(bx*11.0), side+3.0))+0.3*step(by, 0.0)); let hull = smoothstep(0.010, -0.010, abs(by-0.012)-keel*0.62)*step(0.0, bx)*step(bx, 1.0)*max(gone1, step(by, 0.035)); let rib = smoothstep(0.28, 0.16, abs(fract(bx*9.0+by*4.0)-0.5))*step(0.04, bx)*step(bx, 0.95)*smoothstep(0.03, -0.01, by)*smoothstep(-0.10-0.07*fxHash(vec2f(floor(bx*9.0), side)), -0.07, by);
    let plank = 0.55+0.65*smoothstep(0.22, 0.45, abs(fract(by*30.0)-0.5))*(0.6+0.6*fxNoise(vec2f(bx*14.0, floor(by*30.0)))); c = mix(c, mix(vec3f(0.012,0.010,0.014), vec3f(0.120,0.110,0.125), smoothstep(-0.02, 0.06, by))*plank*(1.0+1.0*light)+glow*halo*0.07*(1.0-0.8*ember), max(hull, rib*0.92)*front*gather);
    // stage by stage the cloud cracks
    let crack = smoothstep(0.975, 0.998, 1.0-abs(fxCloud(f*2.6+vec2f(7.0, floor(t*1.2)*0.37))*2.0-1.0))*smoothstep(0.3, 1.2, stage)*front*(1.0-hollow)*(1.0-maw); c += glow*crack*(0.07+0.13*stage)*(0.4+light)*smoothstep(0.75, 0.45, rr+0.5*(1.0-smoothstep(0.25, 0.5, a.x)))*gather;
    // it has no edge: the cloud it is made of goes over into the storm on both sides
    let ship = smoothstep(0.20, 0.42, length(u0-N.xy)+(n-0.5)*0.20); let ragged = rr*mix(1.0, 0.62, smoothstep(0.25, 0.9, abs(q.x))*smoothstep(0.75, -0.3, u0.y))+(n-0.5)*1.55+(m-0.5)*0.35; var cover = smoothstep(1.22, 0.74, ragged);
    // four masts and one fallen across them stand for a crown, and lean the way the head is turned. From the south they would stand over open water, so there they are left out
    let w0 = vec2f(u0.x-0.30*sy+(u0.y-0.6)*0.10*sy, u0.y-0.22*sp-0.02); var crown = 9.0; var rag = 0.0; for (var i = 0; i < 4; i++) { let k = f32(i); let h = fxHash(vec2f(k, 5.0)); let x = (k-1.5)*0.20; let foot = vec2f(x*0.80, 0.46); let tip = vec2f(x*1.18+0.07*(h-0.5), 0.76+0.20*h); let d = normalize(tip-foot); let e = w0-foot; let along = dot(e, d)/length(tip-foot); let off = e.x*d.y-e.y*d.x; crown = min(crown, fxLine(w0, foot, tip)-0.015+0.010*along);
      for (var j = 0; j < 2; j++) { let at = 0.90-0.27*f32(j); let half = 0.055+0.030*f32(j); crown = min(crown, max(abs((along-at)*length(tip-foot)+off*(h-0.5)*1.3)-0.0055, abs(off)-half)); let v = (at-along)/0.24; rag = max(rag, step(0.0, v)*step(abs(off), half*0.92)*smoothstep(0.35, 0.45, fxNoise(vec2f(off*34.0+k*5.0, f32(j)*3.0))+0.45-v*0.75)); } }
    crown = min(crown, fxLine(w0, vec2f(-0.40, 0.56), vec2f(0.36, 0.72))-0.014); let above = smoothstep(0.52, 0.68, w0.y+(n-0.5)*0.35)*gather*smoothstep(0.45, 0.39, C.y); let mast = smoothstep(0.006, -0.004, crown)*above; let cloth = rag*above*0.85; c = mix(c, vec3f(0.060,0.066,0.090)*(0.7+0.8*m)*(1.0+1.4*light), cloth*(1.0-mast)); c = mix(c, vec3f(0.018,0.016,0.022)+vec3f(0.05,0.06,0.09)*light, mast); cover = max(cover*mix(0.80, 1.0, gather), max(mast, cloth));
    if (B.w > 0.001) { let tear = B.w*1.35; let torn = fxCloud(u0*vec2f(3.4, 5.0)+vec2f(3.0, -t*0.3))*0.85+m*0.25; let hole = smoothstep(tear-0.30, tear-0.02, torn); let edge = smoothstep(tear+0.12, tear-0.05, torn); c = c+vec3f(0.62,0.70,0.80)*edge*(1.0-B.w)*0.6; cover *= hole; }
    let e1 = B.z*ship*smoothstep(1.0, 0.86, max(abs(u0.x), abs(u0.y)))*smoothstep(0.0, 3.0, w.y); return vec4f(c*cover, cover)*e1;`,
};

export function createGiants({ host, F: all = {}, add, one, gush, calm }) {
  const { T, K } = host, V = [0, 0, 0], R = {}, F = {}, F0 = all, body = (k, r, o) => { R[k] = r; F[k] = add('giant-' + k, r.geometry, { max: 1, ...o }); };
  const paint = (k, faces, o) => { F[k] = add('giant-' + k, faces, { fx: FX[k], ride: 'drape', max: 1, ...o }); };
  body('leviathan', G.leviathan(T), { length: 40, width: 14 }); body('tail', G.tail(T), { ride: 'up' }); body('fortress', G.fortress(T), { ride: 'up' }); body('fetters', G.fetters(T), { ride: 'up' }); body('witch', G.witch(T), { ride: 'up' });
  paint('shade', grid(-35, 33, 34, -16, 16, 12), { max: 4, lift: .35 }); paint('draught', disc(28, 7, 40), { lift: .45 }); body('robe', G.robe(T), { ride: 'up', fx: FX.robe, tint: true, front: true, depth: true });                                                    // it hides what is behind it, as a solid thing does
  const card = [[W, [-1, -.816, .577], [1, -.816, .577], [1, .816, -.577], [-1, .816, -.577]]]; const mask = facets(T, card); paint('visage', mask, { ride: 'up', tint: true });
  const FLEETS = { witch: ['fortress', 'fetters', 'witch', 'robe'], leviathan: ['leviathan', 'tail', 'shade', 'draught'], face: ['visage'] };
  // numbers for a whole shape ride in its colours and normals
  const tell = (g, k, n, ...v) => { const a = g.attributes[k], P = a.array; for (let i = 0; i < P.length; i += n) for (let j = 0; j < n; j++) P[i + j] = v[j]; a.needsUpdate = true; };
  let warm = true, stage = -1; const gone = { t: 9, kind: '', x: 0, z: 0, h: 0 };                                                    // the one that has just been beaten

  // ---- the leviathan ----
  const N = G.SPINE, Y = new Float32Array(N), Z = new Float32Array(N), lev = { gape: 0, rear: 0, broke: [9, 9], hung: 0 }, lash = { up: 0, r: 9, h: 0, x: 0, z: 0, lie: 9 };
  const follow = (b, s, y, z, roll, pitch) => { R.leviathan.point(s, 0, y, z, V); R.leviathan.put(b, V[0], V[1], V[2], Math.atan2(R.leviathan.at[s * 12 + 5], R.leviathan.at[s * 12 + 3]), pitch, roll); };
  // rise and sink go from 0 to 1, head first
  function bend(now, rise, sink, tail) {
    const L = R.leviathan, g = lev.gape;
    for (let i = 0; i < N; i++) { const u = i / (N - 1), up = ss(rise * 1.7 - (1 - u) * .7), down = ss(sink * 1.7 - (1 - u) * .7), neck = Math.max(0, u - .62) / .38; Y[i] = Math.sin(now * .9 - i * .4) * .22 * (2.4 - 1.4 * u) + neck * neck * (1.3 + 3.2 * g + 7.5 * lev.rear) - 14 * (1 - up) - 17 * down + 5.5 * Math.sin(Math.min(1, sink * 1.6) * Math.PI) * (1 - u) * (sink > 0 ? 1 : 0) - 3.5 * tail * Math.max(0, .4 - u) / .4; Z[i] = Math.sin(now * .65 - i * .33) * (1.9 - 1.5 * u); }
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), l = (b - a) * G.STEP, p = Math.atan2(Y[b] - Y[a], l); L.put(i, G.REAR + i * G.STEP, Y[i], Z[i], Math.atan2(Z[b] - Z[a], l), p); }
    const e = N - 1, p = Math.atan2(Y[e] - Y[e - 1], G.STEP), breath = .035 * (1 + Math.sin(now * 1.1)); L.point(e, -1.8, 3, 0, V); L.put(G.SKULL, V[0], V[1], V[2], 0, p * .6 + .62 * g + breath * .5); L.point(e, -2, 1, 0, V); L.put(G.JAW, V[0], V[1] - .3 * g, V[2], 0, p * .5 - .30 * g - breath);
    // chains and masts go one after another as it is hurt
    for (let k = 0; k < 2; k++) { const q = Math.min(1, lev.broke[k] / 1.1); follow(G.GIRDLE + k, k ? 7 : 13, 0, 0, 0, 0); if (q > 0) { const o = (G.GIRDLE + k) * 12; L.at[o + 1] -= 13 * q * q; } follow(G.MASTS + k, k ? 10 : 5, k ? 6 : 5, k ? .5 : 0, .04 * Math.sin(now * .8 + k) + 1.75 * ss(q) * (k ? -1 : 1), 0); if (q >= 1) L.put(G.MASTS + k, 0, -30, 0, 0, 0, 0, 0); }
    L.done();
  }
  function leviathan(run, dt, now, f) {
    const b = run.boss, below = f.state === 'shadow', k = f.state === 'rise' ? f.t / 1.6 : f.state === 'sink' ? f.t / 1.4 : 0, up = !below && f.state !== 'rise' && f.state !== 'sink'; for (let i = 0; i < 2; i++) lev.broke[i] += b.stage > i ? dt : 0;
    lev.gape = f.state === 'gape' ? to(lev.gape, 1, dt / .8) : to(lev.gape, 0, dt / .14); lev.hung = to(lev.hung, f.state === 'tail' ? 1 : 0, dt / .5);
    const dark = below ? Math.min(1, f.t / .8) : f.state === 'rise' ? 1 - ss(k * 1.5) : f.state === 'sink' ? ss(k * 2 - 1) : 0; if (dark > 0) one(F.shade, f.x, f.z, f.h, 1, 0, 1, dark, 0); lev.rear = 0;
    if (!below) { bend(now, f.state === 'rise' ? k : 1, f.state === 'sink' ? k : 0, lev.hung); one(F.leviathan, f.x, f.z, f.h, 1); const foam = f.state === 'rise' ? ss(k * 2 - .5) : f.state === 'sink' ? 1 - ss(k * 1.6 - .6) : 1; if (foam > 0) one(F.shade, f.x, f.z, f.h, 1, 0, 1, foam, 1); }
    if (f.state === 'gape' || lev.gape > 0) { const x = f.x + Math.cos(f.h) * 17, z = f.z + Math.sin(f.h) * 17; let told = false; for (const m of run.marks || []) if (m.kind === 'jaws' && Math.hypot(m.x - x, m.z - z) < 4) told = true; one(F.draught, x, z, 0, 1, 0, told || f.state !== 'gape' ? 0 : 1, f.state === 'gape' ? ss(f.t / .5) : lev.gape, clamp(f.t / 2.4)); }        // scene.js draws the rim itself when there is a mark
  }
  // the tail stands up out of the water behind it, leans back, and comes down along the mark. If a second one waits it is lifted again at once
  function tail(run, dt, now) {
    let m = null; for (const q of run.marks || []) if (q.kind === 'tail' && (!m || q.aim - q.t < m.aim - m.t)) m = q; const L = R.tail, n = G.TAIL, step = G.REACH / (n - 1);
    if (m) { lash.x = m.x; lash.z = m.z; lash.r = m.aim - m.t; if (lash.up < .05) lash.h = m.h; else lash.h += turned(m.h - lash.h) * Math.min(1, dt * 9); lash.up = to(lash.up, 1, dt / .5); lash.lie = 0; } else { lash.r = 0; lash.lie += dt; if (lash.lie > .5) lash.up = to(lash.up, 0, dt / .6); }
    if (lash.up <= 0 || lash.lie > 3) { lash.up = 0; return; }
    const r = lash.r, fall = 1 - ss(r / .26), back = ss((1.0 - r) / .7) * (1 - fall), rise = ss(lash.up), lying = !m, sway = Math.sin(now * 1.7) * .10; let x = 0, y = -5 - (lying ? 8 : 44 * (1 - fall)) * (1 - rise), z = 0;                       // its root stays 5 m down, so it always comes up out of the water
    for (let i = 0; i < n; i++) { const u = i / (n - 1), arch = i < 4 ? [1.0, .62, .20, -.10][i] : -.035, a = lying ? arch + .05 * Math.sin(u * 7 - lash.lie * 9) * Math.max(0, 1 - lash.lie * 2) * u : mix(1.62 + .30 * back + sway * u - (1.15 - .35 * back) * u * u, .95 * u * (1 - fall) + arch, fall); L.put(i, x, y, z, 0, a); x += Math.cos(a) * step; y += Math.sin(a) * step; }
    L.done(); one(F.tail, lash.x, lash.z, lash.h, 1.05); const out = 1 + 3.5 * fall; one(F.shade, lash.x + Math.cos(lash.h) * out, lash.z + Math.sin(lash.h) * out, lash.h, .36, 0, 1, rise, 1);
  }

  // ---- the tide witch ----
  const hag = { cast: 0, turn: 0, way: 1, left: 0, snap: [9, 9], h: 0 }; let ground = 5;
  function hagPose(now, end) {
    const L = R.witch, c = ss(hag.cast), w = ss(hag.turn), d = hag.way, limp = ss(end / .9), k = 1 - limp, sag = 9 * ss((end - .35) / 1.1), breath = Math.sin(now * .8) * .15, lean = .05 + .11 * c * k - .25 * limp, twist = .55 * d * w + .05 * Math.sin(now * .5);
    L.put(0, 0, 0, 0); L.put(1, 0, 6.5 + breath * .4 - sag * .7, 0, twist * .5, lean * .5); L.put(2, -.3 * c, 10.4 + breath - sag, 0, twist, lean); const wash = 1 - ss((end - 1.5) / .8);
    // the bell looks down at the ship, up when she calls. At the end nothing holds it: it drops on the stones, falls over and stays there
    const drop = Math.max(0, end - .45), hit = Math.sqrt(2 * (G.HEAD - .2) / 22), y = drop < hit ? G.HEAD - 11 * drop * drop : .2 + 1.0 * Math.abs(Math.sin((drop - hit) * 6)) * Math.exp(-(drop - hit) * 4), topple = ss((drop - hit) / .7);
    if (end > .45) { L.put(3, 1.2 * topple, y + 1.9 * topple, .6 * topple, twist, .1 - 1.25 * topple, .25 * topple); L.put(4, 1.2 * topple, y + 1.9 * topple, 0, 0, 0, 0, 0); } else { L.point(2, .1, 2.9, 0, V); const p = -.16 + .34 * c + .03 * Math.sin(now * 1.1), q = .05 * Math.sin(now * .9) + .10 * w * d; L.put(3, V[0], V[1], V[2], twist * .8, p, q); L.point(3, 0, 1.6, 0, V); L.put(4, V[0], V[1], V[2], twist, .20 * Math.sin(now * 1.1 + .6) * (1 + c), .20 * Math.sin(now * (1.0 + 5 * c))); }
    L.at.copyWithin(G.EMBER * 12, 36, 48); const hot = clamp(hag.cast * 3) * (end > 0 ? 0 : 1); for (let i = 3; i < 12; i++) L.at[G.EMBER * 12 + i] *= hot * 1.01;
    for (let s = 0; s < 2; s++) {
      const e = s ? 1 : -1, b = 5 + s * 3, wave = Math.sin(now * .7 + s * 2.1), y1 = twist + e * mix(1.0, 1.32, c) + d * .45 * w, p1 = mix(mix(-.52 + .05 * wave, .72 + .05 * wave, c), .22 + .22 * e * d, w) * k - 1.2 * limp, y2 = twist + e * mix(.30, 1.05, c) * (1 - w) + w * (e * 1.25 + d * .95), p2 = mix(mix(-.10 + .08 * wave, 1.18, c), .15 + .15 * e * d, w) * k - 1.4 * limp, p3 = mix(-.35 + .15 * wave, .75 + .25 * Math.sin(now * 5 + s), c) * k - 1.4 * limp;
      L.point(2, 0, 1.5, 2.1 * e, V); L.put(b, V[0], V[1], V[2], y1, p1, 0, Math.max(.001, wash)); L.point(b, G.UPPER, 0, 0, V); L.put(b + 1, V[0], V[1], V[2], y2, p2, 0, Math.max(.001, wash)); L.point(b + 1, G.LOWER, 0, 0, V); L.put(b + 2, V[0], V[1], V[2], y2, p3, 0, Math.max(.001, wash));
      for (let i = 0; i < G.STRIPS; i++) { const at = 1.0 + i * 1.62, low = at > G.UPPER; L.point(low ? b + 1 : b, low ? at - G.UPPER : at, -.2, 0, V); L.put(G.SLEEVE + s * G.STRIPS + i, V[0], V[1], V[2], low ? y2 : y1, .10 * Math.sin(now * 1.3 + i * .7), .16 * Math.sin(now * 1.6 + i + s) - .5 * d * w, Math.max(.001, wash)); }
    }
    for (let i = 0; i < G.STRANDS; i++) { const a = 1.25 + i / (G.STRANDS - 1) * (TAU - 2.5), o = G.HAIR + i * 3; L.point(3, Math.cos(a) * 2.35, .25, Math.sin(a) * 2.35, V); let x = V[0], y = V[1], z = V[2]; const A = a + twist; for (let j = 0; j < 3; j++) { const out = .10 + .10 * j + .10 * Math.sin(now * 1.1 + i * 1.7 - j * .8) + .30 * c, side = -.55 * d * w * (j + 1) * .5 + .10 * Math.sin(now * .9 + i - j); L.put(o + j, x, y, z, A, out, side, Math.max(.001, wash)); x += (Math.cos(A) * Math.sin(out) * 3 + Math.sin(A) * side * 1.5) * wash; z += (Math.sin(A) * Math.sin(out) * 3 - Math.cos(A) * side * 1.5) * wash; y -= Math.cos(out) * 3 * wash; } }
    L.done(); const S = R.robe; for (let b = 0; b < 3; b++) for (let i = 0; i < 12; i++) S.at[b * 12 + i] = L.at[b * 12 + i]; S.done(); tell(S.geometry, 'color', 3, d * w, Math.max(c, w), Math.min(1, end / 1.6)); tell(S.geometry, 'glow', 1, Math.max(0, stage));
  }
  // end: the script of her end runs slower than it was written, and starts when the water lets go of her
  function witch(run, dt, now, f, x, z, end, e) {
    const b = run.boss, calls = end > 0 && end < 1.6 && !e?.still, down = e?.still ? 15 * e.share ** 2 : 0, chains = end; if (end) end = e?.still ? 1e-3 : Math.max(1e-3, (end - 1.6) * .66); hag.left -= dt; hag.cast = to(hag.cast, f?.state === 'cast' || calls ? 1 : 0, dt / (calls ? .8 : .4)); hag.turn = to(hag.turn, hag.left > 0 ? 1 : 0, dt / .5); if (f) hag.h = f.h; for (let i = 0; i < 2; i++) hag.snap[i] += b.stage > i ? dt : 0;
    one(F.fortress, x, z, 0, 1, ground); const L = R.fetters; for (let i = 0; i < 4; i++) { const free = chains > 0 ? ss(chains / .8) : i % 2 ? 0 : ss(hag.snap[i >> 1] / .7), [a, d, h] = G.TOWERS[i]; L.put(i, Math.cos(a) * (d - 1.4), h - .8, Math.sin(a) * (d - 1.4), 0, 0, 0, free > .99 ? 0 : 1); if (free > 0 && free <= .99) { const o = i * 12, q = free * free; L.at[o + 1] -= 7 * q; } }
    for (let i = 0; i < 3; i++) { const [a, d, y] = G.BELLS[i], swing = (.10 + .55 * Math.max(hag.cast, hag.turn)) * Math.sin(now * 3.1 + i * 1.3); L.put(4 + i, Math.cos(a) * d, y, Math.sin(a) * d, 0, swing); } L.put(7, 0, 0, 0); L.done(); one(F.fetters, x, z, 0, 1, ground);
    hagPose(now, end); const big = 1.2 + .06 * Math.max(0, stage); if (down < 15) one(F.witch, x, z, hag.h, big, ground + G.KEEP - down); if (end < 1.9 && down < 15) one(F.robe, x, z, hag.h, big, ground + G.KEEP - down, end ? Math.max(.05, 1 - ss((end - .2) / 1.5)) : 1, end ? 1 - ss((end - 1.1) / .7) : 1);
  }

  // ---- the storm's face ----
  const sky = { t: 9, next: 2, from: 0 }, vis = { yaw: 0, up: 0, ember: 0, open: 0, seen: 0, x: 0, at: 0, dim: 1 };
  // lightning inside it: at least 1.7 s apart, so with the storm's own never more than two in a second. With reduced motion it only glows, slowly
  function bolt(dt, now) { sky.t += dt; if (now > sky.next) { sky.next = now + 1.7 + 1.5 * Math.abs(Math.sin(now * 5.3)); sky.t = 0; } return calm.matches ? .25 + .2 * Math.sin(now * .8) : Math.max(0, 1 - sky.t / .6) ** 1.5; }
  function look(x, z, up, size, seen, light, gather, torn) { const g = mask; tell(g, 'color', 3, vis.yaw, vis.up, Math.round(vis.ember * 20) + .01 + .97 * clamp(light)); tell(g, 'glow', 1, vis.open); tell(g, 'normal', 3, (K.x - x) / size, ((2 - up) * .816 - (K.z - z) * .577) / size, 2 * Math.max(0, stage) + .001 + .998 * clamp(gather)); one(F.visage, x, z, 0, size, up, 1, seen, torn); }
  // its end: the mouth opens on nothing, the lightning in it goes out, and the cloud comes apart from the middle, rising, until it is weather like any other
  function face(run, dt, now, f, x, z, end, e) {
    const at = run.boss.at, s = f?.state || 'end', on = f ? s === 'gone' ? 0 : s === 'come' ? ss(f.t / 1.5) : 1 : 1; vis.seen = s === 'gone' ? to(vis.seen, 0, dt / .7) : on; if (s !== 'gone') vis.at = at; if (vis.seen <= 0) return;
    // it looks towards the middle: turned to the side from east and west, thrown back when it stands south
    vis.yaw = -Math.cos(vis.at) * .78 + .05 * Math.sin(now * .5); vis.up = Math.max(-.12, Math.sin(vis.at) * .50) + .03 * Math.sin(now * .7) + (s === 'cast' ? .10 * Math.sin(Math.min(1, f.t) * Math.PI) : 0);
    vis.ember = to(vis.ember, s === 'aim' ? 1 : s === 'cast' && f.t < 1.1 ? .85 : 0, dt / .3); vis.open = to(vis.open, s === 'cast' ? 1 : s === 'aim' ? .35 + .5 * f.t / 1.1 : end ? 1 : .10 + .05 * Math.sin(now * .9), dt / .35);
    const light = end ? .5 * (1 - ss(end / 1.6)) : bolt(dt, now), torn = e?.still ? 0 : clamp((end - 1.1) / 4.2) ** 1.25 * .76 + .2 * clamp(end - 5.2), fade = e?.still ? 1 - e.share : 1; if (end) { x = gone.x; z = gone.z; } look(x + 3 * Math.cos(vis.at), z + 41 * ss(Math.sin(vis.at) * 1.6 - .5), 19 + 9 * torn * torn, HALF * (1 + .03 * Math.max(0, stage) + .30 * torn * torn), (s === 'come' ? Math.min(1, f.t / .5) : 1) * (s === 'gone' ? vis.seen : 1) * fade, light, vis.seen * (s === 'gone' ? vis.seen : 1), torn);
  }
  // the storm behind the ship lets it show, and draws it back at once where there is anything to look out for: once in a while when lightning lights the cloud; then for some seconds; then nearly always
  function behind(run, dt, now, x, much) {
    const light = bolt(dt, now), turn = (now + 4) % [1, 13, 9, 11][much], stay = [0, .8, 4.2, 9.6][much]; if (turn < dt * 1.5) sky.t = Math.min(sky.t, 0);
    const k = ss(turn / (much > 1 ? .9 : .10)) * ss((stay - turn) / (much > 1 ? 1.1 : .6)); vis.at = Math.PI / 2; if (k <= 0) { vis.x = x; return; }
    vis.x += (x - vis.x) * Math.min(1, dt * .5); vis.yaw = clamp((K.x - vis.x) / 40, -.5, .5) + .06 * Math.sin(now * .4); vis.up = .34 + .04 * Math.sin(now * .6); vis.ember = 0; let clear = 1; for (const L of [run.marks, run.balls, run.foes]) for (const o of L || []) if (o.z > sky.z - 30 && o.z < sky.z + 12 && Math.abs(o.x - vis.x) < 24) clear = 0; vis.dim = to(vis.dim, clear ? 1 : .12, dt * (clear ? .8 : 5)); vis.open = to(vis.open, .12 * much + .10 * Math.sin(now * .7), dt);
    look(vis.x, sky.z + 29, 7 + 1.2 * Math.sin(now * .5), 21 + 2 * much, k * vis.dim * [0, .75, .88, .95][much], light, k * (.62 + .12 * much), 0);
  }

  return {
    reset(route) { warm = true; gone.t = 9; gone.kind = ''; stage = -1; lash.up = 0; lash.lie = 9; lev.gape = lev.hung = 0; hag.cast = hag.turn = hag.left = 0; vis.seen = vis.ember = 0; sky.next = 2; sky.t = 9; sky.z = 1e9; vis.x = K.x; ground = route.rock ? Math.max(.4, host.groundAt(route.rock.x, route.rock.z)) : 5; },
    hide() {},
    event(e, run) {
      if (e.type === 'turning') { hag.left = 1.9; hag.way = e.flow > 0 ? 1 : -1; }
      else if (e.type === 'sunk' && FLEETS[e.kind]) { gone.t = 0; gone.kind = e.kind; gone.x = e.x; gone.z = e.z; gone.h = e.h; gone.n = 0; }
    },
    draw(run, dt, now, x, route, e = null) {
      const b = run.boss, f = b && run.foes.find(f => f.kind === b.kind);
      if (warm) { warm = false; F.shade.mesh.renderOrder = .95; F.draught.mesh.renderOrder = .96; F.robe.mesh.renderOrder = .97; if (all?.burst) F.visage.mesh.renderOrder = all.burst.mesh.renderOrder - .05; for (const k of [...FLEETS[route.boss] || [], ...(route.face ? ['visage'] : [])]) one(F[k], K.x, K.z, 0, 0, 0, 1, 1, 0); }          // what this route needs, at no size, so that it is ready before the fight. Its water lies under every warning
      if (!b || !FLEETS[b.kind]) { if (route.face && !b) { const front = ROUTE.start.z - run.storm; sky.z = sky.z > 1e8 || front < sky.z ? front : Math.min(front, sky.z + dt * 95); behind(run, dt, now, x, route.face); } return; }
      if (stage !== b.stage) { const from = stage < 0 || stage > 2; stage = b.stage; for (let i = 0; i < 2; i++) { if (from || stage <= i) lev.broke[i] = hag.snap[i] = stage > i ? 9 : 0; } }
      const end = gone.kind === b.kind && (gone.t < 9) ? gone.t = (e ? e.s * (e.still ? END / LONG.still : 1) : Math.min(END, gone.t + dt)) || 1e-3 : 0, [cx, cz] = place(route.arena.along, route.arena.across);
      if (b.kind === 'witch') if (end) unspell(run, dt, now, cx, cz, end, e); else witch(run, dt, now, f, cx, cz, 0);
      else if (b.kind === 'leviathan') { if (f) { leviathan(run, dt, now, f); tail(run, dt, now); } else if (end) farewell(run, dt, now, end, e); }
      else if (f) face(run, dt, now, f, f.x, f.z, 0); else if (end && end < END) face(run, dt, now, null, gone.x, gone.z, end, e);
    },
  };
  /* The chains are off it. It lifts its head out of the sea as it has not done for a long time, and what was lashed to it slides off; it goes down of its own will, in one long arch; the tail stands up behind it, and comes down */
  function farewell(run, dt, now, end, e) {
    const at = d => [gone.x + Math.cos(gone.h) * d, gone.z + Math.sin(gone.h) * d];
    if (e?.still) { lev.gape = lev.rear = 0; if (e.share < 1) { bend(now, 1, 0, 0); one(F.leviathan, gone.x, gone.z, gone.h, 1, -19 * e.share ** 2); } one(F.shade, gone.x, gone.z, gone.h, 1, 0, 1, 1 - ss(e.share * 2 - 1), 1); return; }
    lev.broke[0] += dt * .7; if (end > .5) lev.broke[1] += dt * .7; lev.rear = ss(end / 1.5) * (1 - ss((end - 1.9) / 1.3)); lev.gape = .75 * ss((end - .2) / .9) * (1 - ss((end - 1.7) / .7)); const k = clamp((end - 1.8) / 2.3);
    while (gone.n < 5 && end > [.3, 1.0, 2.5, 3.2, 5.15][gone.n]) { const n = gone.n++; if (!e?.skip) gush(...at([13, -6, 15, 4, -17][n]), [14, 12, 17, 15, 21][n]); }
    if (k < 1) { bend(now, 1, k, 0); one(F.leviathan, gone.x, gone.z, gone.h, 1); } const left = 1 - ss((end - 3.5) / 1.1); if (left > 0) one(F.shade, gone.x, gone.z, gone.h, 1, 0, 1, left, 1);
    const go = 16 * k + 7 * clamp(end - 4.1, 0, 2.1), dark = ss((end - 2.9) / .8) * (1 - ss((end - 4.9) / 1.2)); if (dark > 0) one(F.shade, ...at(go), gone.h, 1 - .35 * ss((end - 3.6) / 2.4), 0, 1, dark, 0);
    // the tail: up, held against the sky, over and down
    const q = clamp((end - 3.3) / 2.1); if (q > 0 && q < 1) { const L = R.tail, n = G.TAIL, step = G.REACH / (n - 1), up = ss(q / .42) * (1 - ss((q - .66) / .34)), over = ss((q - .5) / .5), [X, Z] = at(-15 + 7 * q); let x = 0, y = -41 + 27 * up; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = 1.5 + (.5 - 1.5 * over) * u * u + .05 * Math.sin(now * 2 - u * 3) * u; L.put(i, x, y, 0, 0, a); x += Math.cos(a) * step; y += Math.sin(a) * step; } L.done(); one(F.tail, X, Z, gone.h, 1.1); one(F.shade, X, Z, gone.h, .36, 0, 1, Math.min(1, 3 * up), 1); }
    for (const [from, d, size] of [[2.6, 8, 2.2], [5.1, -13, 1.9]]) if (end > from && F0.grave) one(F0.grave, ...at(d), gone.h, size, 0, 1, Math.min(1, (end - from) * 3) * (1 - .6 * ss((e?.after || 0) / 8)), .5 + .5 * clamp((end + (e?.after || 0) - from) / 2.4));
  }
  // She reaches up once more, and the tide comes up with her. Then it lets go of her: the water falls back down the rock in one wave that runs out on all sides, and the bell, with nobody under it, drops on the stones
  function unspell(run, dt, now, x, z, end, e) {
    while (gone.n < 6 && end > [1.75, 1.95, 2.2, 2.4, 2.9, 3.3][gone.n]) { const a = gone.n++ * 1.7 + .6; if (!e?.skip && !e?.still) gush(x + Math.cos(a) * 15, z + Math.sin(a) * 15, 19 - gone.n); }
    if (!e?.still && F0.mark) for (const [from, size] of [[1.9, 38], [2.7, 30], [3.7, 34]]) { const k = (end + (e?.after || 0) - from) / 2.6; if (k > 0 && k < 1) one(F0.mark, x, z, 0, size, 0, 4, .95, k); }
    witch(run, dt, now, null, x, z, end, e);
  }
}
