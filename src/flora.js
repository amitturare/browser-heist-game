// Everything that grows beside the road. Plants are cards cut from CC0 scans (blender/flora.py, pack-flora.mjs) set on grown skeletons:
// near trees are real geometry, far ones are pictures of those same trees taken at load, relit by the same sun and shadow map.
import * as THREE from 'three';
import { grain } from './groom.js';
import { SUND, SUNC, SUNI, FAR, ZONES } from './golden.js';
import { LIE } from './lie.js';
const CELLS = ['oak0', 'oak1', 'oak2', 'oak3', 'olive0', 'olive1', 'olive2', 'pine0', 'pine1', 'pine2', 'fir0', 'fir1', 'fir2', 'fern0', 'fern1', 'fern2', 'shrub0', 'shrub1', 'shrub2', 'sear0', 'sear1', 'sear2', 'dry0', 'dry1', 'dry2', 'grass0', 'grass1', 'grass2', 'peri0', 'peri1', 'leafy0', 'leafy1'], ID = Object.fromEntries(CELLS.map((n, i) => [n, i]));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), f3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`, UP = V(0, 1, 0);
const BOX = CELLS.map(() => [0, 1, 1]); // the part of each cell that holds leaves: left, right, top
let seed = 11; const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); }, pick = a => a[Math.floor(rnd(a.length))];

// ---------- building ----------
class Build {
  constructor() { this.p = []; this.n = []; this.u = []; this.a = []; this.i = []; }
  v(p, n, u, v, ao, wind, kind) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.a.push(ao, wind, kind); return this.p.length / 3 - 1; }
  // a square card standing on its bottom edge at b, growing along `up`; its normals lean out of the crown so many cards shade as one body
  card(name, b, up, side, size, c, { ao = () => 1, wind = .5, lean = .72, flip = rnd() < .5, w = 1 } = {}) { const id = ID[name], cx = id % 8, cy = Math.floor(id / 8), fn = V().crossVectors(side, up).normalize(), q = []; for (const [x0, y0] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const bx = BOX[id], x = flip ? 1 - THREE.MathUtils.lerp(bx[0], bx[1], 1 - x0) : THREE.MathUtils.lerp(bx[0], bx[1], x0), y = y0 * bx[2], p = b.clone().addScaledVector(up, y * size).addScaledVector(side, (x - .5) * size * w), o = c ? p.clone().sub(c).normalize() : UP; const n = fn.clone().multiplyScalar(Math.sign(fn.dot(o)) || 1).multiplyScalar(1 - lean).addScaledVector(o, lean).normalize(), uu = flip ? 1 - x : x; q.push(this.v(p, n, (cx + .006 + uu * .988) / 8, 1 - (cy + 1 - (.006 + y * .988)) / 4, ao(p), wind * (.35 + .65 * y), 0)); } this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  // tapered limb through a list of points
  limb(pts, r0, r1, sides, kind, wind = 0) { const cv = new THREE.CatmullRomCurve3(pts), m = Math.max(2, Math.round(cv.getLength() / (r0 > .1 ? 1.1 : .7))), fr = cv.computeFrenetFrames(m), L = cv.getLength(); let prev = null; for (let j = 0; j <= m; j++) { const t = j / m, c = cv.getPointAt(t), r = THREE.MathUtils.lerp(r0, r1, Math.pow(t, .8)) * (j || r0 < .1 ? 1 : 1.35), row = []; for (let k = 0; k <= sides; k++) { const a = k / sides * 6.2832, n = fr.normals[j].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[j], Math.sin(a)); row.push(this.v(c.clone().addScaledVector(n, r), n, k / sides * Math.max(1, Math.round(r0 * 5)), t * L * .55, 1, wind * t, kind)); } if (prev) for (let k = 0; k < sides; k++) this.i.push(prev[k], prev[k + 1], row[k], row[k], prev[k + 1], row[k + 1]); prev = row; } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aux', new THREE.Float32BufferAttribute(this.a, 3)); g.setIndex(this.i); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }
}
const perp = d => V().crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : UP).normalize();
function pine(H) { // coast pine: long bare trunk, the crown spread out on top
  const b = new Build(), a = rnd(6.28), ln = rnd(.4, 1.3), P = t => V(Math.cos(a) * ln * t * t + Math.sin(t * 5 + a) * .12, H * t, Math.sin(a) * ln * t * t), c = P(.80); b.limb([0, .25, .5, .75, .97].map(P), H * .0175, H * .006, 9, 1); const R = H * .27, ao = p => { const y = (p.y - H * .6) / (H * .45), q = Math.hypot(p.x - c.x, p.z - c.z) / R; return THREE.MathUtils.clamp(.30 + .45 * y + .35 * q, .22, 1); };
  for (let i = 0; i < 6; i++) { const t = rnd(.30, .56), p = P(t), d = V(Math.cos(i * 2.4), rnd(-.05, .2), Math.sin(i * 2.4)); b.limb([p, p.clone().addScaledVector(d, rnd(.3, .9))], .035, .012, 4, 1); }
  const n = 22; for (let i = 0; i < n; i++) { const t = .60 + .38 * (i / n), k = i * 2.399 + a, p = P(t), out = R * (1.15 - .75 * Math.pow(i / n, 1.7)) * rnd(.75, 1.1), rise = .25 + .55 * (i / n), d = V(Math.cos(k), rise, Math.sin(k)).normalize(), q = p.clone().addScaledVector(d, out * .5).add(V(0, -.12, 0)), e = p.clone().addScaledVector(d, out).add(V(0, .28, 0)); b.limb([p, q, e], .055 + .03 * (1 - t), .016, 5, 1, .15);
    for (const u of [.42, .66, .86, 1]) { const at = p.clone().lerp(e, u).add(V(0, -.05, 0)); for (let j = 0; j < (u > .8 ? 2 : 1); j++) { const up = d.clone().multiplyScalar(.55).add(V(rnd(-.55, .55), rnd(.45, 1), rnd(-.55, .55))).normalize(), s = perp(up).applyAxisAngle(up, rnd(3.14)), z = rnd(1.25, 1.85) * H / 13; b.card(pick(['pine0', 'pine1', 'pine2']), at, up, s, z, c, { ao, wind: .5 }); b.card(pick(['pine0', 'pine1', 'pine2']), at, up, s.clone().applyAxisAngle(up, 1.57), z, c, { ao, wind: .5 }); } } }
  return b.geo();
}
function broad(H, set, spread = .36, kind = 2, sz = 1, dens = 1) { // broadleaf: limbs climb out of a forking stem and end in rounded clumps of leaf sprays, with sky between the clumps
  const b = new Build(), a0 = rnd(6.28), ln = rnd(.3, .9), P = t => V(Math.cos(a0) * ln * t * t + Math.sin(t * 6 + a0) * .16, H * t, Math.sin(a0) * ln * t * t + Math.cos(t * 5) * .10), R = H * spread, c = P(.60); b.limb([0, .22, .45, .7, .93].map(P), H * .023, H * .004, 10, kind);
  const shade = (p, at, r) => { const q = Math.hypot(p.x - c.x, p.z - c.z) / R, y = (p.y - H * .3) / (H * .7), k = Math.min(1, p.distanceTo(at) / (r * 1.25)); return THREE.MathUtils.clamp((.16 + .34 * y + .40 * q * q) * (.45 + .75 * k) + .12 * Math.max(0, p.y - at.y) / r, .10, 1); };
  const clump = (at, r, n0) => { const n = Math.round(n0 * 4.0); /* many small sprays: a leaf is a hand long, not an arm */ for (let j = 0; j < n; j++) { const y = 1 - 2 * (j + .5) / n, k = j * 2.399 + at.x * 3, q = Math.sqrt(1 - y * y), d = V(Math.cos(k) * q, y * .72 + .10, Math.sin(k) * q).normalize(), out = V(at.x - c.x, 0, at.z - c.z).normalize(), up = d.clone().addScaledVector(out, .35).add(V(rnd(-.25, .25), rnd(-.22, .18), rnd(-.25, .25))).normalize(), s = perp(up).applyAxisAngle(up, rnd(3.14)), z = r * rnd(.44, .66) * sz; b.card(pick(set), at.clone().addScaledVector(d, r * (.12 + .66 * Math.sqrt(rnd()))), up, s, z, at.clone().add(V(0, -.35 * r, 0)), { ao: p => shade(p, at, r), wind: .8, lean: .55 }); } };
  const n = Math.round(13 * dens); for (let i = 0; i < n; i++) { const t = .30 + .60 * Math.pow(i / (n - 1), .85), k = i * 2.399 + a0 + rnd(-.3, .3), p = P(t), L = R * (1.12 * Math.pow(Math.sin(Math.min(1, (t - .12) / .88) * 2.7), .7) + .14) * rnd(.62, 1.22), rise = lerpN(.28, 1.25, (t - .3) / .6), d = V(Math.cos(k), rise, Math.sin(k)).normalize(), m = p.clone().addScaledVector(d, L * .55).add(V(rnd(-.2, .2), -.05 * L, rnd(-.2, .2))), e = p.clone().addScaledVector(d, L).add(V(0, .05 * L, 0)); b.limb([p, m, e], H * .0085 * (1.25 - t), .016, 5, kind, .1);
    clump(e, H * rnd(.085, .118), 11); if (L > R * .55) { const w = m.clone().add(V(rnd(-.7, .7), rnd(.1, .7), rnd(-.7, .7))); b.limb([m, w], .03, .012, 4, kind, .1); clump(w, H * rnd(.066, .092), 8); } if (rnd() < .5) { const g = k + (rnd() < .5 ? -1 : 1) * rnd(.6, 1), w = m.clone().add(V(Math.cos(g) * L * .42, L * rnd(.05, .3), Math.sin(g) * L * .42)); b.limb([m, w], .035, .012, 4, kind, .1); clump(w, H * rnd(.066, .095), 8); } }
  clump(P(.95), H * .10, 11); return b.geo();
}
const lerpN = (a, b, t) => a + (b - a) * t;
function fir(H) { const b = new Build(), S = ['fir0', 'fir1', 'fir2']; b.limb([V(), V(.05, H * .5, 0), V(0, H, .04)], H * .015, .015, 8, 1); const R = H * .17; for (let y = H * .14, i = 0; y < H * .97; y += .30 + .012 * H, i++) { const t = y / H, L = R * Math.pow(1 - t, .75) * 1.15 + .25, n = t > .85 ? 3 : 5; for (let k = 0; k < n; k++) { const a = i * 1.1 + k / n * 6.283 + rnd(-.3, .3), l = L * rnd(.75, 1.12), dr = -.34 + .75 * t, up = V(Math.cos(a), dr, Math.sin(a)).normalize(), s = V(-Math.sin(a), 0, Math.cos(a)), c = V(0, y - .4, 0), ao = p => THREE.MathUtils.clamp(.22 + .78 * Math.hypot(p.x, p.z) / (L + .01), .2, 1); b.card(pick(S), V(Math.cos(a) * .06, y, Math.sin(a) * .06), up, s, l * 1.25, c, { ao, wind: .35, lean: .55 }); if (k % 2) b.card(pick(S), V(Math.cos(a) * .1, y - .15 * l, Math.sin(a) * .1), up, V().crossVectors(up, s), l * 1.05, c, { ao, wind: .35, lean: .5 }); } }
  b.card('fir0', V(0, H * .90, 0), UP, V(1, 0, 0), H * .12, null); b.card('fir1', V(0, H * .90, 0), UP, V(0, 0, 1), H * .12, null); return b.geo(); }
function tuft(set, n, size, { tilt = .12, w = 1, lean = .85, wind = .5, spread = .12 } = {}) { const b = new Build(), c = V(0, -size * .35, 0), ao = p => .30 + .70 * Math.min(1, p.y / (size * .55)); for (let i = 0; i < n; i++) { const a = i / n * 3.1416 + rnd(-.25, .25), s = V(Math.cos(a), 0, Math.sin(a)), f = V(-Math.sin(a), 0, Math.cos(a)), up = UP.clone().addScaledVector(f, rnd(-tilt, tilt)).normalize(), z = size * rnd(.82, 1.1); b.card(pick(set), V(rnd(-spread, spread) * size, -.03 * size, rnd(-spread, spread) * size), up, s, z, c, { ao, wind, lean, w }); } return b.geo(); }

function sward(set, tufts, R, size) { // a patch of standing grass rather than a single tuft
  const b = new Build(); for (let i = 0; i < tufts; i++) { const a = i * 2.4, r = R * Math.sqrt((i + .5) / tufts), z = size * rnd(.65, 1.15), at = V(Math.cos(a) * r, -.03 * z, Math.sin(a) * r), ao = p => .28 + .72 * Math.min(1, p.y / (size * .5)); for (let k = 0; k < 2; k++) { const y = a + k * 1.57 + rnd(-.4, .4), s = V(Math.cos(y), 0, Math.sin(y)), up = V(rnd(-.25, .25), 1, rnd(-.25, .25)).normalize(); b.card(pick(set), at, up, s, z, V(at.x, -size, at.z), { ao, wind: 1, lean: .85 }); } } return b.geo(); }

// ---------- one shader for all of it ----------
export class Flora {
  constructor(renderer, A, scene, sun, env, noMirror) {
    this.r = renderer; this.scene = scene; this.sun = sun; const W = 4096, H = 2048, cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(A.img.flora_a, 0, 0); const al = g.getImageData(0, 0, W, H).data; g.drawImage(A.img.flora_c, 0, 0); const px = g.getImageData(0, 0, W, H); for (let i = 0; i < al.length; i += 4) px.data[i + 3] = al[i]; for (let c = 0; c < 32; c++) { let l = 512, r = 0, h = 0; for (let y = 0; y < 512; y += 3) for (let x = 0; x < 512; x += 3) { const Y = H - 1 - ((c >> 3) * 512 + 511 - y) , X = c % 8 * 512 + x; if (px.data[(Y * W + X) * 4 + 3] > 60) { if (x < l) l = x; if (x > r) r = x; if (y > h) h = y; } } BOX[c] = [Math.max(0, l - 6) / 512, Math.min(512, r + 7) / 512, Math.min(512, h + 7) / 512]; }
    A.img.flora_a.close(); A.img.flora_c.close();
    const t = this.map = new THREE.DataTexture(px.data, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };
    const S = sun.shadow; this.u = { cA: { value: t }, nA: { value: A.tex('flora_n', false) }, b1: { value: A.tex('g_bark_d', false) }, b2: { value: A.tex('g_oak_d', false) }, n1: { value: A.tex('g_bark_n', false) }, n2: { value: A.tex('g_oak_n', false) }, iC: { value: null }, iN: { value: null }, sS: { value: null }, sM: { value: S.matrix }, t: { value: 0 }, eye: { value: V() }, near: { value: 46 }, nfGr: grain, amb: { value: 1 }, car: { value: new THREE.Vector4(-999, 0, 1, 0) }, cv: { value: 0 } };
    for (const k of ['nA', 'b1', 'b2', 'n1', 'n2']) this.u[k].value.generateMipmaps = true, this.u[k].value.minFilter = THREE.LinearMipmapLinearFilter;
    this.near = []; this.cells = []; this.noMirror = noMirror; this.shots();
  }
  // mode: hi (near tree), lo (picture of a tree), low (ground plants), shot (taking the pictures)
  mat(mode, shadow = false) {
    const D = `#define ${mode.toUpperCase()}\n${shadow ? '#define SHADOW\n' : ''}`;
    return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: mode === 'shot' ? { ...this.u, out1: { value: 0 } } : this.u, vertexShader: `${D}${LIE}attribute vec3 aux;attribute vec4 tone;varying vec3 vW,vN;varying vec2 vU;varying vec3 vA;varying vec4 vT;varying float vD;uniform float t,near,cv;uniform vec3 eye;uniform vec4 car;
      #ifdef LO
      varying vec3 vR,vF;varying float vS;
      #endif
      void main(){vU=uv;vA=aux;vT=tone;
      #ifdef SHOT
      vec4 w=modelMatrix*vec4(position,1.);vN=normal;vD=0.;vT=vec4(1.);
      #else
      vec3 o=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;vD=distance(o.xz,eye.xz);
      #ifdef LO
      float s=length(instanceMatrix[1].xyz);vec3 to=${shadow ? f3(SUND) : 'normalize(vec3(eye.x-o.x,0.,eye.z-o.z))'};vec3 fl=normalize(vec3(to.x,0.,to.z)),r=vec3(fl.z,0.,-fl.x);r*=tone.w>.5?-1.:1.;vec4 w=vec4(o+r*position.x*s+vec3(0.,position.y*s,0.),1.);w.x+=position.y*position.y*s*.022*(sin(t*.9+o.x*.4+o.z*.3)+.4*sin(t*2.3+o.z));vR=r;vF=fl;vS=s;vN=fl;{float i=floor(tone.x+.5);vU=vec2((mod(i,4.)+uv.x)*.25,(floor(i*.25)+uv.y)*.5);}
      #else
      vec3 pp=position;
      #ifdef LOW
      {float hh=fract(sin(dot(o.xz,vec2(12.9898,78.233)))*43758.5453),kp=mix(1.,.30,smoothstep(9.,34.,vD));if(hh>kp){gl_Position=vec4(2.,2.,2.,1.);return;}
      #ifndef SHADOW
      if(vD<3.2+2.*hh){gl_Position=vec4(2.,2.,2.,1.);return;} /* nothing grows right in front of the lens */
      #endif
      pp*=mix(1.,1.38,smoothstep(9.,34.,vD));} /* further off, fewer and wider plants cover the same ground */
      #endif
      vec4 w=modelMatrix*instanceMatrix*vec4(pp,1.);vN=normalize(mat3(instanceMatrix)*normal);
      #ifndef SHADOW
      float k=aux.y*.16;w.x+=k*(sin(t*1.3+w.x*.35+w.z*.5)+.45*sin(t*3.1+position.x*3.+w.z));w.z+=k*.8*(sin(t*1.1+w.z*.4+w.x*.3+2.)+.4*sin(t*2.7+position.z*3.));w.y+=k*.25*sin(t*3.7+w.x*2.+position.y);
      #ifdef LOW
      {vec2 q=o.xz-car.xy;float al=dot(q,car.zw),sd=dot(q,vec2(-car.w,car.z)),g=cv*.022*aux.y*exp(-max(abs(sd)-1.,0.)*.42)*smoothstep(3.5,1.,al)*exp(-max(-al-2.,0.)*.09);/* the car's wind lays them over, and they whip back behind it */w.xz+=(vec2(-car.w,car.z)*sign(sd)*.55-car.zw*.35)*g*(1.+.5*sin(al*1.1+t*11.+o.x*3.));w.y-=g*.22;}
      #endif
      #endif
      #endif
      #endif
      #ifndef SHOT
      w.y+=hE(w.xz);
      #endif
      vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `${D}precision highp sampler2DShadow;varying vec3 vW,vN;varying vec2 vU;varying vec3 vA;varying vec4 vT;varying float vD;uniform float t,near,amb,out1,nfGr;uniform vec3 eye;uniform sampler2D cA,nA,b1,b2,n1,n2,iC,iN;uniform sampler2DShadow sS;uniform mat4 sM;
      #ifdef LO
      varying vec3 vR,vF;varying float vS;
      #endif
      ${ZONES}${FAR}
      float dz;float cut(vec2 u,vec2 s,float a){vec2 f=fwidth(u*s);float l=max(0.,log2(max(f.x,f.y)));
      #ifdef SHOT
      return a+(gfN(u*s*.16)-.5)*.35-.40;
      #endif
      a=min(a*(1.+.10*l),1.); /* crowns stay feathery when single needles are too small to draw */return a-mix(.45,.10+.80*dz,smoothstep(.2,1.4,l));}
      float sunAt(vec3 w,vec3 n){vec4 m=sM*vec4(w+n*.05,1.);vec2 e=abs(m.xy-.5);float far=smoothstep(.42,.5,max(e.x,e.y)),l=0.;if(far<1.){float a=6.283*fract(52.98*fract(dot(gl_FragCoord.xy+nfGr,vec2(.0671,.00584))));vec2 r=vec2(cos(a),sin(a))*1.1/2048.;l=(texture(sS,vec3(m.xy+r,m.z-.0012))+texture(sS,vec3(m.xy-r,m.z-.0012)))*.5;}return mix(l,.30+.70*canopy(w),far);}
      void main(){
      #ifdef SHADOW
      dz=.5; /* a shadow map keeps its holes still, so no dither here */
      #else
      dz=fract(52.98*fract(dot(gl_FragCoord.xy+nfGr,vec2(.0671,.00584))));
      #endif
      vec3 al,n=normalize(vN);float ao,leaf=1.;
      #ifdef LO
      
      #ifndef SHADOW
      if(vD<near-1.5+3.*dz)discard;
      #endif
      
      #ifdef SHADOW
      {float al0=texture2D(iC,vU).a;if(al0<.42)discard;vec2 l=vec2(fract(vU.x*4.),fract(vU.y*2.));if(l.y>.40&&gfN(l*17.+vT.y*37.)<.52)discard;gl_FragColor=vec4(1.);return;} /* a real crown is mostly gaps: the sun gets through in patches */
      #endif
      vec4 tc=texture2D(iC,vU,-1.4);if(cut(vU,vec2(4096.,2048.),tc.a)<0.)discard;
      al=tc.rgb*tc.rgb;vec4 q=texture2D(iN,vU,-1.4);vec3 l=q.xyz*2.-1.;l.z=abs(l.z)*.8+.15;n=normalize(vR*l.x+vec3(0.,1.,0.)*l.y+vF*l.z);ao=q.a;
      #else
      #ifdef HI
      if(vD>near-1.5+3.*dz)discard;
      #endif
      #ifdef LOW
      if(vD>mix(46.,74.,zC(vW.x))-12.*dz)discard;
      #endif
      ao=vA.x;
      if(vA.z>.5){leaf=0.;
        #ifndef SHADOW
        vec3 b=vA.z>1.5?texture2D(b2,vU).rgb:texture2D(b1,vU).rgb;vec3 q=(vA.z>1.5?texture2D(n2,vU).rgb:texture2D(n1,vU).rgb)*2.-1.;al=pow(b,vec3(2.2))*(vA.z>1.5?vec3(.9,.95,.95):vec3(1.05,.9,.8));vec3 T=normalize(cross(vec3(0.,1.,0.),n)+1e-4);n=normalize(n+T*q.x*1.1+vec3(0.,1.,0.)*q.y*.8);ao*=.55+.45*smoothstep(-.9,.4,q.x+q.y+.4);
        #endif
      }else{vec4 c=texture2D(cA,vU,-1.4);if(cut(vU,vec2(4096.,2048.),c.a)<0.)discard;
        #ifdef HI
        {float ed=abs(dot(normalize(cross(dFdx(vW),dFdy(vW))),normalize(cameraPosition-vW)));if(ed<.10+.20*dz)discard;}
        #endif
        #ifndef SHADOW
        al=pow(c.rgb,vec3(2.2));vec3 q=texture2D(nA,vU,-1.4).xyz;ao*=mix(.10,1.,q.z*q.z);vec2 d=(q.xy*2.-1.)*1.35;vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 du1=dFdx(vU),du2=dFdy(vU);vec3 a2=cross(dp2,n),a1=cross(n,dp1),T=a2*du1.x+a1*du2.x,B=a2*du1.y+a1*du2.y;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));n=normalize(n+(T*d.x+B*d.y)*iv*.75);
        #endif
      }
      #endif
      #ifdef SHADOW
      gl_FragColor=vec4(1.);
      #else
      #ifdef SHOT
      if(out1<.5)gl_FragColor=vec4(sqrt(al),1.);else gl_FragColor=vec4(n*.5+.5,ao);
      #else
      #ifndef LO
      al*=vT.rgb;if(leaf>.5&&vT.w>0.)al=mix(al,mix(vec3(.62,.085,.018),vec3(.70,.25,.03),fract(vT.r*37.))*dot(al,vec3(1.1,1.5,.6)),vT.w);
      #else
      float hu=fract(vT.x*7.13+vT.y);al*=mix(vec3(.66,.84,.66),vec3(1.06,1.08,.76),vT.y);
      leaf=step(al.r*1.02,al.g);if(leaf>.5&&vT.z>0.)al=mix(al,mix(vec3(.62,.085,.018),vec3(.70,.25,.03),hu)*dot(al,vec3(1.1,1.5,.6)),vT.z);
      #endif
      vec3 V=normalize(cameraPosition-vW),S=${f3(SUND)};
      #ifdef LO
      float s=sunAt(vW+S*vS*.30+vF*n.z*vS*.1,vec3(0.));
      #else
      float s=sunAt(vW,n);
      #endif
      float nl=dot(n,S),wr=max(0.,(nl+.30)/1.30),bk=pow(max(dot(-V,S),0.),3.);
      vec3 sun=vec3(${[SUNC.r, SUNC.g, SUNC.b].map(x => (x * SUNI / Math.PI).toFixed(4)).join()})*s;float open=1.+.35*zF(vW.x)-.45*zF(vW.x)*(1.-.5*smoothstep(18.,9.,abs(vW.z)));
      vec3 am=mix(vec3(.30,.25,.15),vec3(.58,.64,.76),n.y*.5+.5)*ao*amb*.62*(.55+.45*open)+vec3(.30,.19,.08)*ao*max(dot(n,normalize(vec3(S.x,.05,S.z))),0.)*.5;
      vec3 c=al*(sun*mix(max(nl,0.),wr,leaf)*mix(.55,1.,ao)+am);
      c+=leaf*pow(al,vec3(.80))*vec3(.86,1.10,.42)*vec3(${[SUNC.r, SUNC.g, SUNC.b].map(x => (x * SUNI / Math.PI).toFixed(4)).join()})*mix(.16,1.,s)*(.05+1.05*bk)*mix(.3,1.,ao); /* light coming through the leaf */
      vec3 nf=dot(n,V)<0.?-n:n;c+=leaf*pow(al,vec3(.70))*vec3(.86,1.20,.34)*sun*max(-dot(nf,S)+.12,0.)*.62*mix(.35,1.,ao);
      vec3 h=normalize(V+S);c+=leaf*sun*.05*pow(max(dot(n,h),0.),18.)*ao;
      gl_FragColor=vec4(c,1.);
      #endif
      #endif
      }` });
  }
  shots() { // eight species portraits, colour in one sheet and normal + shade in the other
    this.kinds = [['pine', () => pine(13.5)], ['pine2', () => pine(11.5)], ['pine3', () => pine(15)], ['oak', () => broad(13, ['oak0', 'oak1', 'oak2', 'oak3'])], ['oak2', () => broad(11, ['oak0', 'oak1', 'oak2', 'oak3'], .38)], ['olive', () => broad(6.4, ['olive0', 'olive1', 'olive2'], .46, 2, 1.45, 1.5)], ['fir', () => fir(16)], ['fir2', () => fir(12.5)]].map(([n, f], i) => { seed = 97 + i * 31; const geo = f(), b = geo.boundingBox, s = Math.max(b.max.y, 2 * Math.max(-b.min.x, b.max.x)) * 1.02; return { n, geo, s, i }; });
    const mk = () => new THREE.WebGLRenderTarget(4096, 2048, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, colorSpace: THREE.NoColorSpace }), T = [mk(), mk()], m = this.mat('shot'), sc = new THREE.Scene(), o = new THREE.Mesh(this.kinds[0].geo, m), cam = new THREE.OrthographicCamera(-.5, .5, 1, 0, 0, 200); sc.add(o); o.frustumCulled = false; const r = this.r, old = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), tm = r.toneMapping, ac = r.autoClear; r.toneMapping = THREE.NoToneMapping; r.autoClear = false;
    T.forEach((t, k) => { m.uniforms.out1.value = k; t.viewport.set(0, 0, 4096, 2048); t.scissorTest = false; r.setRenderTarget(t); r.setClearColor(k ? 0x8080ff : 0x46502a, 0); r.clear(); for (const K of this.kinds) { o.geometry = K.geo; cam.left = -K.s / 2; cam.right = K.s / 2; cam.top = K.s; cam.bottom = 0; cam.position.set(0, 0, 60); cam.updateProjectionMatrix(); t.viewport.set(K.i % 4 * 1024, (K.i >> 2) * 1024, 1024, 1024); r.setRenderTarget(t); r.render(sc, cam); } }); r.setRenderTarget(old); r.setClearColor(cc, ca); r.toneMapping = tm; r.autoClear = ac; m.dispose(); this.u.iC.value = T[0].texture; this.u.iN.value = T[1].texture;
    this.byName = Object.fromEntries(this.kinds.map(k => [k.n, k]));
  }
  // trees: list of { k: kind name, x, y, z, s, yaw }
  trees(list) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(); this.list = list; const hi = this.mat('hi'), lo = this.mat('lo'), ld = this.mat('lo', true), quad = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0); quad.setAttribute('aux', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], 3));
    for (const e of list) { const v = rnd(.72, 1.2); e.tone = [v * rnd(.92, 1.15), v, v * rnd(.8, 1.05), e.red || 0]; e.K = this.byName[e.k]; e.m = new THREE.Matrix4().compose(P.set(e.x, e.y, e.z), Q.setFromAxisAngle(UP, e.yaw), S.setScalar(e.s)); }
    for (const K of this.kinds) { const of = list.filter(e => e.K === K); if (!of.length) continue; const cap = Math.min(of.length, 170), o = new THREE.InstancedMesh(K.geo.clone(), hi, cap); o.geometry.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4)); o.castShadow = false; /* every tree casts through its picture, turned to face the sun: same outline, two triangles */ o.frustumCulled = false; o.count = 0; this.scene.add(o); this.near.push({ o, of, cap }); }
    for (const c of Object.values(Object.groupBy(list, e => Math.floor(e.x / 48) + (e.deep ? 'd' : '')))) { const g = quad.clone(), o = new THREE.InstancedMesh(g, lo, c.length), tn = new Float32Array(c.length * 4); c.forEach((e, i) => { o.setMatrixAt(i, M.compose(P.set(e.x, e.y - .05, e.z), Q.identity(), S.setScalar(e.s * e.K.s))); tn.set([e.K.i, rnd(), e.red || 0, rnd() < .5 ? 1 : 0], i * 4); }); g.setAttribute('tone', new THREE.InstancedBufferAttribute(tn, 4)); o.customDepthMaterial = ld; o.castShadow = !c[0].deep; if (!c[0].deep) o.layers.enable(2); o.computeBoundingSphere(); o.boundingSphere.radius += 9; this.scene.add(o); this.cells.push({ o, x: c.reduce((a, e) => a + e.x, 0) / c.length, far: 620 }); }
  }
  // ground plants: name -> list of { x, y, z, s, yaw, c }
  plants(sets) {
    const G = { fern: tuft(['fern0', 'fern1', 'fern2'], 3, 1, { tilt: .45, w: 1, lean: .9 }), shrub: tuft(['shrub0', 'shrub1', 'shrub2'], 3, 1), bush: tuft(['sear0', 'sear1', 'sear2'], 3, 1, { tilt: .2 }), dry: tuft(['dry0', 'dry1', 'dry2'], 3, 1), grass: sward(['grass0', 'grass1', 'grass2'], 11, .85, 1), peri: tuft(['peri0', 'peri1'], 3, 1), leafy: tuft(['leafy0', 'leafy1'], 3, 1), oakling: tuft(['oak0', 'oak2', 'oak3'], 3, 1, { tilt: .4 }) }, m = this.mat('low'), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V();
    for (const [n, list] of Object.entries(sets)) for (const c of Object.values(Object.groupBy(list, e => Math.floor(e.x / 26)))) { const g = G[n].clone(), o = new THREE.InstancedMesh(g, m, c.length), tn = new Float32Array(c.length * 4); c.forEach((e, i) => { o.setMatrixAt(i, M.compose(P.set(e.x, e.y, e.z), Q.setFromAxisAngle(UP, e.yaw ?? rnd(6.28)), S.set(e.s, e.s * (e.h ?? rnd(.85, 1.2)), e.s))); const v = rnd(.75, 1.2), t = e.c || [1, 1, 1]; tn.set([t[0] * v, t[1] * v, t[2] * v, 0], i * 4); }); g.setAttribute('tone', new THREE.InstancedBufferAttribute(tn, 4)); o.computeBoundingSphere(); o.layers.set(1); this.scene.add(o); this.cells.push({ o, x: c.reduce((a, e) => a + e.x, 0) / c.length, far: c[0].x > 1015 && c[0].x < 1325 ? 70 : 42, low: 1 }); }
  }
  // which trees stand as geometry, which cells are worth drawing
  update(cam, t, q) {
    const c = cam.position; this.u.t.value = t; this.u.eye.value.copy(c); this.u.near.value = this.R0 = q === 2 ? 34 : q ? 26 : 21; this.u.sS.value = this.sun.shadow.map ? this.sun.shadow.map.depthTexture : null; const R = this.u.near.value + 4;
    if (Math.hypot(c.x - (this.lx ?? 1e9), c.z - (this.lz ?? 1e9)) > 2.5) { this.lx = c.x; this.lz = c.z; for (const N of this.near) { let n = 0; const T = N.o.geometry.attributes.tone; for (const e of N.of) { const dx = e.x - c.x, dz = e.z - c.z; if (dx * dx + dz * dz > (R + 3) ** 2 || n >= N.cap) continue; N.o.setMatrixAt(n, e.m); T.array.set(e.tone, n * 4); n++; } N.o.count = n; N.o.visible = n > 0; N.o.instanceMatrix.needsUpdate = T.needsUpdate = true; } for (const N of this.near) N.o.renderOrder = 1; for (const k of this.cells) { const d = Math.abs(k.x - c.x); k.o.visible = d < k.far * (k.low && !q ? .6 : 1) + 24; k.o.renderOrder = Math.min(40, (k.low ? 2 : 4) + Math.floor(d / 14)); } } /* nearest first: what stands in front saves the work of drawing what is behind it */
  }
}

