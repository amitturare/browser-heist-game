// Finer people: heads and hands are subdivided along curved patches so outlines stay round, hands learn where each
// finger runs, and hair, beards and brows are grown as thousands of combed strands instead of being painted on.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const FACE = /Head|Neck|Eye|Jaw|Nose|Lip|Mouth|Tongue|Masseter|Cheek|brow|Hand|Finger/i;

// one curved-patch split of every triangle that belongs to a head or a hand. Vertices that share a place share one
// averaged normal, and edges next to unsplit triangles stay straight, so no cracks open.
export function refine(m) {
  const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index.array, n = P.count, fine = m.skeleton.bones.map(b => FACE.test(b.name));
  const w = new Float32Array(n); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) if (fine[SI.getComponent(i, k)]) w[i] += SW.getComponent(i, k);
  const weld = new Map(), id = new Int32Array(n); let c = 0; for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 500)},${Math.round(P.getY(i) * 500)},${Math.round(P.getZ(i) * 500)}`; if (!weld.has(k)) weld.set(k, c++); id[i] = weld.get(k); }
  const A = Array.from({ length: c }, () => V()), sharp = new Float32Array(c).fill(1), t = V(); for (let i = 0; i < n; i++) A[id[i]].add(t.fromBufferAttribute(N, i)); for (const a of A) a.normalize(); for (let i = 0; i < n; i++) sharp[id[i]] = Math.min(sharp[id[i]], t.fromBufferAttribute(N, i).dot(A[id[i]]));
  const on = i => w[I[i]] > 0.5 && w[I[i + 1]] > 0.5 && w[I[i + 2]] > 0.5, key = (a, b) => { const x = id[a], y = id[b]; return x < y ? x * c + y : y * c + x; }, still = new Set(); for (let i = 0; i < I.length; i += 3) if (!on(i)) for (let e = 0; e < 3; e++) still.add(key(I[i + e], I[i + (e + 1) % 3]));
  const pos = [...P.array], nor = [...N.array], uv = [...U.array], si = [...SI.array], sw = [...SW.array], mid = new Map(), a = V(), b = V(), d = V();
  const half = (x, y) => { const k = x < y ? x * n + y : y * n + x; if (mid.has(k)) return mid.get(k); a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y); d.copy(b).sub(a); const p = a.clone().add(b).multiplyScalar(0.5), na = A[id[x]], nb = A[id[y]];
    if (!still.has(key(x, y))) { const s = clamp((Math.min(sharp[id[x]], sharp[id[y]], na.dot(nb) + 0.25) - 0.45) / 0.35, 0, 1); p.addScaledVector(na, -d.dot(na) * 0.125 * s).addScaledVector(nb, d.dot(nb) * 0.125 * s); }
    const o = pos.length / 3; pos.push(p.x, p.y, p.z); a.fromBufferAttribute(N, x).add(b.fromBufferAttribute(N, y)).normalize(); nor.push(a.x, a.y, a.z); uv.push((U.getX(x) + U.getX(y)) / 2, (U.getY(x) + U.getY(y)) / 2);
    const s = {}; for (const v of [x, y]) for (let j = 0; j < 4; j++) { const q = SW.getComponent(v, j); if (q) s[SI.getComponent(v, j)] = (s[SI.getComponent(v, j)] || 0) + q / 2; } const top = Object.entries(s).sort((e, f) => f[1] - e[1]).slice(0, 4), sum = top.reduce((e, f) => e + f[1], 0); for (let j = 0; j < 4; j++) { si.push(top[j] ? +top[j][0] : 0); sw.push(top[j] ? top[j][1] / sum : 0); } mid.set(k, o); return o; };
  const idx = [], groups = []; for (const G of g.groups.length ? g.groups : [{ start: 0, count: I.length, materialIndex: 0 }]) { const start = idx.length; for (let i = G.start; i < G.start + G.count; i += 3) { const [x, y, z] = [I[i], I[i + 1], I[i + 2]]; if (!on(i)) { idx.push(x, y, z); continue; } const p = half(x, y), q = half(y, z), r = half(z, x); idx.push(x, p, r, p, y, q, r, q, z, p, q, r); } groups.push({ start, count: idx.length - start, materialIndex: G.materialIndex }); }
  // the coarse mesh shades in flat-looking wedges: relax the split normals over their neighbours, except across hard edges
  { const c2 = pos.length / 3, wid = new Map(), wi = new Int32Array(c2); let q = 0; for (let i = 0; i < c2; i++) { const k = `${Math.round(pos[i * 3] * 500)},${Math.round(pos[i * 3 + 1] * 500)},${Math.round(pos[i * 3 + 2] * 500)}`; if (!wid.has(k)) wid.set(k, q++); wi[i] = wid.get(k); } let cur = Array.from({ length: q }, () => V()); const free = new Uint8Array(q).fill(1); for (let i = 0; i < c2; i++) cur[wi[i]].add(t.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2])); for (const v of cur) v.normalize(); for (let i = 0; i < c2; i++) if (t.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).dot(cur[wi[i]]) < 0.93 || i < n && w[i] < 0.5) free[wi[i]] = 0;
    for (let it = 0; it < 2; it++) { const nx = cur.map(v => v.clone()); for (let i = 0; i < idx.length; i += 3) for (let e = 0; e < 3; e++) { const x = wi[idx[i + e]], y = wi[idx[i + (e + 1) % 3]]; if (free[x] && free[y] && cur[x].dot(cur[y]) > 0.5) { nx[x].addScaledVector(cur[y], 0.22); nx[y].addScaledVector(cur[x], 0.22); } } for (const v of nx) v.normalize(); cur = nx; } for (let i = 0; i < c2; i++) if (free[wi[i]]) { const v = cur[wi[i]]; nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; } }
  const o = new THREE.BufferGeometry(), f = (x, k) => new THREE.BufferAttribute(new Float32Array(x), k); o.setAttribute('position', f(pos, 3)); o.setAttribute('normal', f(nor, 3)); o.setAttribute('uv', f(uv, 2)); o.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(si), 4)); o.setAttribute('skinWeight', f(sw, 4)); o.setIndex(idx); for (const G of groups) o.addGroup(G.start, G.count, G.materialIndex); m.geometry = o;
}

// per vertex: how much hand it is, how far along its finger (whole numbers are joints), and where round the finger it sits
export function hands(m) {
  const g = m.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, B = m.skeleton.bones, W = m.skeleton.boneInverses.map(x => V().setFromMatrixPosition(x.clone().invert())), at = n => { const i = B.findIndex(b => b.name === 'Bip01_' + n); return i < 0 ? null : W[i]; };
  const out = new Float32Array(P.count * 4), name = B.map(b => (b.name.match(/^Bip01_([LR])_(Hand|Finger(\d)(\d)?)$/) || [])), F = {}; for (const s of ['L', 'R']) { const lat = at(s + '_Finger4').clone().sub(at(s + '_Finger1')).normalize(), h = at(s + '_Hand'), fwd = at(s + '_Finger21').clone().sub(h).normalize(), back = lat.clone().cross(fwd).normalize(); if (back.x * (s === 'L' ? 1 : -1) < 0) back.negate(); for (let f = 0; f < 5; f++) { const j = ['', 1, 2].map(k => at(`${s}_Finger${f}${k}`)); j.push(j[2].clone().add(j[2].clone().sub(j[1]).multiplyScalar(0.9))); F[s + f] = { j, lat, back }; } F[s] = { h, lat, back }; }
  const p = V(), q = V(), bm = m.bindMatrix; for (let i = 0; i < P.count; i++) { let w = 0, best = 0, bn = null; for (let k = 0; k < 4; k++) { const e = name[SI.getComponent(i, k)], v = SW.getComponent(i, k); if (!e[1] || !v) continue; w += v; if (v > best) { best = v; bn = e; } } if (w < 0.05) continue; p.fromBufferAttribute(P, i).applyMatrix4(bm); const s = bn[1]; let u = -1, a, b;
    if (bn[3] !== undefined) { const f = F[s + bn[3]]; let bd = 1e9; for (let k = 0; k < 3; k++) { const d = q.copy(f.j[k + 1]).sub(f.j[k]), L = d.length(); const t = clamp(p.clone().sub(f.j[k]).dot(d) / (L * L), k ? 0 : -0.4, k === 2 ? 1.4 : 1), c = f.j[k].clone().addScaledVector(d, t), e = c.distanceTo(p); if (e < bd) { bd = e; u = k + t; const o = p.clone().sub(c); a = o.dot(f.lat) / 0.9; b = o.dot(f.back) / 0.9; } } }
    else { const f = F[s], o = p.clone().sub(f.h); a = o.dot(f.lat) / 4; b = o.dot(f.back) / 1.4; } out.set([w, u, clamp(a, -1.5, 1.5), clamp(b, -1.5, 1.5)], i * 4); }
  g.setAttribute('aH', new THREE.BufferAttribute(out, 4));
}

// ---------- strands ----------
export const grainV = new (class extends THREE.Vector2 { clone() { return this; } })(); // the same shift, in a form every built-in material shares
export const grain = { value: 0 }; // shifts every dither pattern from frame to frame, so temporal anti-aliasing can average it away
export const hairU = { px: { value: 0.001 } }; // 2 / picture height in pixels
const pix = (A, n, S = 512) => { const c = new OffscreenCanvas(S, S), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(A.img[n], 0, 0, S, S); const d = x.getImageData(0, 0, S, S).data; return (u, v) => { const o = (clamp(Math.floor(v * S), 0, S - 1) * S + clamp(Math.floor(u * S), 0, S - 1)) * 4; return [d[o] / 255, d[o + 1] / 255, d[o + 2] / 255]; }; };
const lum = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const brow = (u, v) => ss(0.10, 0.06, Math.abs(Math.abs(u - 0.5) - 0.075) * 1.6) * ss(0.03, 0.015, Math.abs(v - 0.752));
export function strandMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide, vertexColors: true, alphaTest: 0.5 });
  m.onBeforeCompile = s => {
    s.uniforms.hpx = hairU.px; s.uniforms.nfGr = grain;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aT;attribute vec4 aS;uniform float hpx;varying vec3 vT;varying vec4 vS;')
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nvec3 sT=aT;\n#ifdef USE_SKINNING\nsT=(skinMatrix*vec4(aT,0.)).xyz;\n#endif')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec3 tv=normalize(normalMatrix*sT);vT=tv;float dist=-mvPosition.z,t=aS.y,w=aS.w*.0010*(1.-.75*t*t*t)*(1.+1.6*smoothstep(1.6,4.,dist)),mn=hpx*dist*.95/projectionMatrix[1][1],wd=max(w,mn);vS=vec4(aS.x,t,aS.z,w/wd);
          mvPosition.xyz+=normalize(cross(tv,mvPosition.xyz))*(aS.x-.5)*wd+normalize(-mvPosition.xyz)*.0004;gl_Position=projectionMatrix*mvPosition; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;varying vec4 vS;uniform float nfGr;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      .replace('#include <alphatest_fragment>', 'float cov=vS.w*(1.-smoothstep(.75,1.,vS.y)*.6);\n#ifdef ALPHA_TO_COVERAGE\ndiffuseColor.a=cov;if(cov<.08)discard;\n#else\nif(cov<fract(52.9829*fract(dot(gl_FragCoord.xy+nfGr,vec2(.06711,.00584)))+vS.z*7.))discard;\n#endif')
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + STRAND + `
        void RE_Hair(const in IncidentLight l,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 C,const in PhysicalMaterial m,inout ReflectedLight r){strand(l.color,l.direction,V,N,normalize(vT),m.diffuseColor,vS.z,vS.y,1.,r.directDiffuse,r.directSpecular);}
        #undef RE_Direct
        #define RE_Direct RE_Hair`)
      .replace('#include <lights_fragment_begin>', wrapLights()).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float deep=mix(.42,1.,smoothstep(0.,.55,vS.y));reflectedLight.indirectDiffuse*=deep*.85;reflectedLight.indirectSpecular*=.16*deep;strand(vec3(1.,.84,.68)*(nfIn?1.6:.8),normalize(vec3(-.5,.62,.6)),geometryViewDir,normal,normalize(vT),material.diffuseColor,vS.z,vS.y,1.,reflectedLight.directDiffuse,reflectedLight.directSpecular); }`);
    }; m.customProgramCacheKey = () => 'strand'; return m;
}
// light on a strand: diffuse round the fibre, a white glint off its skin shifted to the root, a tinted one from inside shifted to the tip, and glow when lit from behind
export const STRAND = `void strand(vec3 lc,vec3 L,vec3 V,vec3 N,vec3 T,vec3 col,float seed,float t,float k,inout vec3 dif,inout vec3 spe){lc/=1.+.13*max(lc.r,max(lc.g,lc.b));
  float tl=dot(T,L),nl=dot(N,L),s=sqrt(max(1.-tl*tl,0.)),wr=clamp(nl*.72+.28,0.,1.),dp=mix(.38,1.,smoothstep(0.,.5,t));vec3 H=normalize(L+V);float j=(seed-.5)*.22;
  float a=dot(normalize(T+N*(.09+j)),H),b=dot(normalize(T-N*(.17-j)),H),vis=smoothstep(-.25,.35,nl);
  dif+=lc*col*(.3183*k)*wr*mix(.55,1.,s)*dp;
  float back=pow(clamp(dot(-V,L),0.,1.),6.)*smoothstep(-.4,.1,nl);
  spe+=lc*k*dp*(vis*(.05*pow(sqrt(max(1.-a*a,0.)),90.)+col*.26*pow(sqrt(max(1.-b*b,0.)),22.))+col*.35*back);
}`;
// the scene's light loop, but light just past the horizon still counts (it wraps round fibres and through skin)
export const wrapLights = () => THREE.ShaderChunk.lights_fragment_begin.replaceAll('dot( geometryNormal, directLight.direction ) > 0.0', 'dot( geometryNormal, directLight.direction ) > - 0.5');

const FLOW = {
  tail: () => V(0, -1, 0.05), back: (p, C) => V(p.x * 0.15, 0.1, -1), down: () => V(0, -1, -0.12),
  beard: (p, C) => V(p.x * 0.05, -1, 0.35), tache: (p, C) => V(Math.sign(p.x) * 1.0, -0.55, 0.05), brow: (p, C) => V(Math.sign(p.x), 0.22 - 0.1 * Math.abs(p.x), -0.12),
};
// what grows where. test gets texture position and colour; len and lift in centimetres
const dark = (a, b) => c => ss(b, a, lum(c));
const GROOM = {
  wren: { drop: (u, v) => !(v < 0.13 && u > 0.2) && !(v > 0.18 && v < 0.29 && u > 0.48 && u < 0.6), sets: [
    { n: 11500, len: [6, 12], lift: 0.34, w: 0.72, to: 'bun', wave: 0.28, tint: [1.55, 1.15], test: (u, v, c) => (v > 0.53 ? ss(0.9, 1.12, Math.hypot((u - 0.5) / 0.215, (v - 0.6) / 0.31)) * ss(0.62, 0.68, v + Math.max(0, Math.abs(u - 0.5) - 0.27) * 1.2) : 0) },
    { n: 4600, len: [4, 8], lift: 0.5, w: 0.72, to: 'swirl', wave: 0.45, tint: [1.5, 1.15], test: (u, v) => (u > 0.67 && v < 0.36 ? 1 : 0) },
    { n: 700, len: [1.2, 3.6], lift: 0.5, w: 0.4, to: 'bun', wave: 1.0, tint: [1.6, 1.4], test: (u, v, c) => (v > 0.7 ? ss(0.88, 0.94, Math.hypot((u - 0.5) / 0.215, (v - 0.6) / 0.31)) * ss(1.06, 1.0, Math.hypot((u - 0.5) / 0.215, (v - 0.6) / 0.31)) : 0) },
    { n: 520, len: [2.5, 7], lift: 1.35, w: 0.3, to: 'bun', wave: 1.7, tint: [1.3, 1.1], test: (u, v, c) => (v > 0.62 ? ss(1.0, 1.1, Math.hypot((u - 0.5) / 0.215, (v - 0.6) / 0.31)) : 0) },
    { n: 210, len: [0.4, 0.8], lift: 0.07, w: 0.36, flow: 'brow', tint: [1.25, 1.15], test: (u, v, c) => brow(u, v) * dark(0.36, 0.5)(c) }] },
  moth: { sets: [
    { n: 9000, len: [0.7, 1.9], lift: 0.6, w: 0.55, flow: 'beard', wave: 0.5, tint: [3.2, 1.9], test: (u, v, c) => { const x = Math.abs(u - 0.5); return v > 0.43 && x < 0.25 && v < (x > 0.17 ? 0.72 : 0.655) && !(x < 0.105 && v > 0.592 && v < 0.67) ? dark(0.13, 0.24)(c) : 0; } },
    { n: 1700, len: [0.6, 1.5], lift: 0.42, w: 0.5, flow: 'tache', wave: 0.25, tint: [3.2, 1.9], test: (u, v, c) => (v > 0.612 && v < 0.643 && Math.abs(u - 0.5) < 0.095 && Math.abs(u - 0.5) > 0.002 ? dark(0.14, 0.24)(c) : 0) },
    { n: 2600, len: [1.4, 3.0], lift: 0.35, w: 0.7, flow: 'down', wave: 0.5, tint: [3, 1.9], test: (u, v, c) => (v > 0.5 && v < 0.64 && Math.abs(u - 0.5) > 0.3 ? dark(0.12, 0.2)(c) : 0) },
    { n: 420, len: [0.5, 0.95], lift: 0.12, w: 0.5, flow: 'brow', tint: [1.7, 1.2], test: (u, v, c) => brow(u, v) * dark(0.24, 0.36)(c) }] },
  guardA: { sets: [
    { n: 5600, len: [0.8, 1.7], lift: 0.3, w: 0.55, flow: 'down', wave: 0.3, tint: [1.1, 1.15], test: (u, v, c) => (v > 0.58 && v < 0.8 && Math.abs(u - 0.5) > 0.17 ? ss(0.16, 0.06, c[0] - c[2]) : 0) },
    { n: 300, len: [0.6, 1.1], lift: 0.16, w: 0.42, flow: 'brow', tint: [1.05, 1.1], test: (u, v, c) => brow(u, v) * 0.6 }] },
  guardB: { sets: [
    { n: 8000, len: [6, 12], lift: 0.28, w: 0.7, to: 'bun', wave: 0.2, tint: [1.25, 1.05], test: (u, v, c) => (v > 0.52 && v < 0.77 - 0.25 * Math.max(0, 0.3 - Math.abs(u - 0.5)) ? ss(0.92, 1.12, Math.hypot((u - 0.5) / 0.2, (v - 0.62) / 0.29)) * ss(0.62, 0.68, v + Math.max(0, Math.abs(u - 0.5) - 0.27) * 1.2) : 0) },
    { n: 4200, len: [5, 9], lift: 0.4, w: 0.7, flow: 'tail', wave: 0.5, tint: [1.25, 1.05], test: (u, v) => ((u > 0.66 || (u > 0.48 && v < 0.17)) && v < 0.38 && !(u > 0.7 && u < 0.8 && v > 0.21) && !(u > 0.92 && v > 0.28) ? 1 : 0) },
    { n: 210, len: [0.4, 0.8], lift: 0.07, w: 0.36, flow: 'brow', tint: [1.2, 1.1], test: (u, v, c) => brow(u, v) * dark(0.36, 0.5)(c) }] },
  staffA: { drop: (u, v) => !(u > 0.46 && u < 0.64 && v < 0.26), sets: [
    { n: 9500, len: [5, 10], lift: 0.45, w: 0.7, to: 'bun', wave: 0.22, tint: [4.2, 2.6], test: (u, v, c) => ((v > 0.66 && Math.hypot((u - 0.5) / 0.19, (v - 0.62) / 0.25) > 1) || (u > 0.55 && v < 0.35) ? dark(0.08, 0.15)(c) : 0) },
    { n: 260, len: [0.4, 0.8], lift: 0.07, w: 0.4, flow: 'brow', tint: [1.4, 1.1], test: (u, v, c) => brow(u, v) * dark(0.26, 0.36)(c) }] },
  staffB: { sets: [{ n: 260, len: [0.45, 0.85], lift: 0.1, w: 0.4, flow: 'brow', tint: [1.1, 1.0], test: (u, v, c) => brow(u, v) * dark(0.38, 0.5)(c) }] },
  passer: { sets: [
    { n: 7000, len: [0.9, 2.2], lift: 0.65, w: 0.52, flow: 'beard', wave: 0.6, tint: [1.0, 1.05], test: (u, v, c) => { const x = Math.abs(u - 0.5); return v > 0.42 && v < (x > 0.15 ? 0.67 : 0.6) && x < 0.24 && !(x < 0.07 && v > 0.565) ? ss(0.24, 0.12, c[0] - c[2]) : 0; } },
    { n: 1100, len: [0.6, 1.3], lift: 0.35, w: 0.5, flow: 'tache', wave: 0.2, tint: [1.0, 1.05], test: (u, v, c) => (v > 0.602 && v < 0.632 && Math.abs(u - 0.5) < 0.075 ? ss(0.26, 0.14, c[0] - c[2]) : 0) },
    { n: 5600, len: [1.4, 2.8], lift: 0.6, w: 0.7, flow: 'back', wave: 0.15, tint: [1.8, 1.4], test: (u, v, c) => (v > 0.62 && Math.abs(u - 0.5) > 0.12 ? dark(0.26, 0.4)(c) : 0) },
    { n: 300, len: [0.5, 1.0], lift: 0.12, w: 0.45, flow: 'brow', tint: [1.2, 1.1], test: (u, v, c) => brow(u, v) * dark(0.32, 0.45)(c) }] },
  officer: { sets: [
    { n: 5600, len: [0.7, 1.4], lift: 0.28, w: 0.6, flow: 'down', wave: 0.2, tint: [2.4, 1.4], test: (u, v, c) => (v > 0.58 && v < 0.8 && Math.abs(u - 0.5) > 0.14 ? dark(0.1, 0.2)(c) : 0) },
    { n: 2000, len: [0.5, 1.1], lift: 0.38, w: 0.5, flow: 'beard', wave: 0.3, tint: [2.2, 1.3], test: (u, v, c) => (v > 0.44 && v < 0.6 && Math.abs(u - 0.5) < 0.09 && !(Math.abs(u - 0.5) < 0.055 && v > 0.572) ? dark(0.17, 0.28)(c) : 0) },
    { n: 700, len: [0.5, 1.0], lift: 0.3, w: 0.5, flow: 'tache', wave: 0.2, tint: [2.2, 1.3], test: (u, v, c) => (v > 0.602 && v < 0.632 && Math.abs(u - 0.5) < 0.08 ? dark(0.17, 0.28)(c) : 0) },
    { n: 340, len: [0.5, 0.95], lift: 0.12, w: 0.45, flow: 'brow', tint: [1.6, 1.2], test: (u, v, c) => brow(u, v) * dark(0.28, 0.4)(c) }] },
};

let mat = null;
export function groom(k, root, A) {
  const G = GROOM[k]; if (!G) return; const M = root.getObjectByProperty('isSkinnedMesh', true), g = M.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index.array, mats = [].concat(M.material), rd = rng(k.length * 977 + k.charCodeAt(0)), px = pix(A, k + '_head_c'), bm = M.bindMatrix, bi = bm.clone().invert(), nm = new THREE.Matrix3().getNormalMatrix(bm), sc = bm.getMaxScaleOnAxis();
  const part = i => mats[i]?.userData.part, tris = [], headV = new Uint8Array(P.count), pos = [], nor = []; for (let i = 0; i < P.count; i++) { pos.push(V().fromBufferAttribute(P, i).applyMatrix4(bm)); nor.push(V().fromBufferAttribute(N, i).applyMatrix3(nm).normalize()); }
  if (G.drop) { const idx = [], gs = []; for (const q of g.groups) { const s = idx.length; for (let i = q.start; i < q.start + q.count; i += 3) { if (part(q.materialIndex) === 'opacity') { const u = (U.getX(I[i]) + U.getX(I[i + 1]) + U.getX(I[i + 2])) / 3, v = (U.getY(I[i]) + U.getY(I[i + 1]) + U.getY(I[i + 2])) / 3; if (G.drop(u, v)) continue; } idx.push(I[i], I[i + 1], I[i + 2]); } gs.push([s, idx.length - s, q.materialIndex]); } g.setIndex(idx); g.clearGroups(); for (const q of gs) if (q[1]) g.addGroup(...q); }
  for (const q of g.groups) if (part(q.materialIndex) === 'head') { const J = g.index.array; for (let i = q.start; i < q.start + q.count; i += 3) { tris.push([J[i], J[i + 1], J[i + 2]]); headV[J[i]] = headV[J[i + 1]] = headV[J[i + 2]] = 1; } }
  // nearest-vertex lookup, so strands can be combed over the real surface
  const cell = 0.8, H = new Map(), hk = (x, y, z) => (Math.floor(x / cell) * 73856093) ^ (Math.floor(y / cell) * 19349663) ^ (Math.floor(z / cell) * 83492791); for (let i = 0; i < P.count; i++) if (headV[i] && !(U.getX(i) < 0.36 && U.getY(i) < 0.37)) { const p = pos[i], h = hk(p.x, p.y, p.z); H.has(h) ? H.get(h).push(i) : H.set(h, [i]); }
  const near = (p, last) => { let b = -1, bd = 1e9; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const l = H.get(hk(p.x + x * cell, p.y + y * cell, p.z + z * cell)); if (l) for (const i of l) { const d = pos[i].distanceToSquared(p); if (d < bd) { bd = d; b = i; } } } return b < 0 ? last : b; };
  // where the hair is gathered: middle of the bun patch, or the nape
  const bun = V(); let bc = 0; const patch = { wren: (u, v) => u > 0.67 && v < 0.36, guardB: (u, v) => u > 0.92 && v > 0.28 && v < 0.4, staffA: (u, v) => u > 0.8 && v < 0.33 && v > 0.1 }[k]; if (patch) { for (let i = 0; i < P.count; i++) if (headV[i] && patch(U.getX(i), U.getY(i))) { bun.add(pos[i]); bc++; } bun.divideScalar(bc || 1); } root.userData.bun = bun.toArray();
  // hair stops at ears, eyes and the open face rather than crossing them
  const off = (u, v, set) => { const x = Math.abs(u - 0.5); return (set.to || set.flow === 'down' || set.flow === 'back') && (Math.hypot(x - 0.255, (v - 0.672) * 0.62) < 0.043 || (x < 0.16 && v < 0.79 && v > 0.42)); };
  const S = []; const cum = new Float32Array(tris.length), a = V(), b = V(), c = V();
  for (const set of G.sets) {
    let sum = 0; tris.forEach((t, i) => { const [x, y, z] = t; let w = 0; for (const [r, s] of [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2]]) { const u = U.getX(x) * r + U.getX(y) * s + U.getX(z) * (1 - r - s), v = U.getY(x) * r + U.getY(y) * s + U.getY(z) * (1 - r - s); w += u < 0.36 && v < 0.16 ? 0 : set.test(u, v, px(u, v)); } a.copy(pos[y]).sub(pos[x]); b.copy(pos[z]).sub(pos[x]); sum += w > 0.02 ? a.cross(b).length() * Math.min(w, 1.5) : 0; cum[i] = sum; }); if (!sum) { console.warn('no hair', k); continue; }
    for (let e = 0, tries = 0; e < set.n && tries < set.n * 6; tries++) {
      const r = rd() * sum; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < r ? lo = m + 1 : hi = m; } const [x, y, z] = tris[lo]; let s = rd(), t = rd(); if (s + t > 1) { s = 1 - s; t = 1 - t; } const q = 1 - s - t, u = U.getX(x) * q + U.getX(y) * s + U.getX(z) * t, v = U.getY(x) * q + U.getY(y) * s + U.getY(z) * t, col = px(u, v); const pr = set.test(u, v, col); if (rd() > pr) continue; e++;
      const p = V().addScaledVector(pos[x], q).addScaledVector(pos[y], s).addScaledVector(pos[z], t), n = V().addScaledVector(nor[x], q).addScaledVector(nor[y], s).addScaledVector(nor[z], t).normalize(), len = lerp(set.len[0], set.len[1], rd()) * lerp(0.45, 1, Math.min(pr, 1)), seg = len > 3 ? 7 : len > 1.3 ? 4 : 3, step = len / seg, pts = [p.clone().addScaledVector(n, -0.03)], ns = [n.clone()], ph = rd() * 9, f = V(), jit = V(rd() - 0.5, rd() - 0.5, rd() - 0.5).multiplyScalar(set.to || set.flow === 'back' ? 0.35 : 0.7), /* neighbours keep together in locks: they rise, dip and drift as one */ lk = set.to || set.flow === 'tail' || set.flow === 'back' ? Math.sin(p.x * 3.1 + 1.3 * Math.sin(p.y * 1.3 + p.z)) * Math.sin(p.y * 2.7 - p.z * 2.2 + 1.7 * Math.sin(p.x * 1.1)) : 0, top = set.lift * (0.25 + 0.75 * rd()) * (1 + 0.95 * lk) + (set.to === 'bun' && rd() < 0.05 ? rd() * 0.75 : 0); jit.x += lk * 0.22; jit.y += lk * 0.14; let vi = [x, y, z][q > s && q > t ? 0 : s > t ? 1 : 2], bad = false;
      for (let i = 1; i <= seg; i++) { const w = i / seg;
        if (set.to === 'bun') { f.copy(bun).sub(p); const d = f.length(), fr = ss(bun.z + 5, bun.z + 13, p.z); if (d < 2.6) f.addScaledVector(a.crossVectors(n, f), 1.2); f.normalize().lerp(b.set(clamp(p.x * 0.09, -0.6, 0.6), 0.45, -1), fr).normalize(); } else if (set.to === 'swirl') { f.copy(p).sub(bun); f.crossVectors(b.set(0.25, 0.55, -0.8).normalize(), f).normalize().addScaledVector(b, 0.3 * Math.sin(ph)).addScaledVector(c.copy(bun).addScaledVector(b, 4.5).sub(p).normalize(), 0.42); } else f.copy(FLOW[set.flow](p, bun)).normalize();
        f.add(jit); const wv = set.wave || 0; if (wv) f.addScaledVector(a.crossVectors(n, f).normalize(), 0.45 * wv * Math.sin(ph + p.y * 1.7 + p.x * 1.1 + i * 0.7)); f.addScaledVector(n, -f.dot(n)).normalize(); p.addScaledVector(f, step); vi = near(p, vi); if (off(U.getX(vi), U.getY(vi), set)) { bad = i < 3; while (pts.length <= seg) { pts.push(pts.at(-1).clone().addScaledVector(f, 0.02)); ns.push(ns.at(-1).clone()); } break; } n.lerp(nor[vi], 0.65).normalize(); const h = c.copy(p).sub(pos[vi]).dot(nor[vi]), want = top * Math.sin(Math.min(w * 1.25, 1) * 1.57) * (set.to ? 1 : w); if (Math.abs(want - h) > 1.1) { bad = true; break; } p.addScaledVector(nor[vi], want - h); pts.push(p.clone()); ns.push(n.clone()); }
      if (bad) { e--; continue; }
      S.push({ edge: set.to ? 1 - Math.min(pr, 1) : 0, pts, ns, set, col, v: [x, y, z][q > s && q > t ? 0 : s > t ? 1 : 2], sd: rd(), seg, ends: vi });
    }
  }
  for (let i = S.length - 1; i > 0; i--) { const j = Math.floor(rd() * (i + 1)); [S[i], S[j]] = [S[j], S[i]]; } // shuffled, so any first part of the list is an even thinning
  let nv = 0, ni = 0; for (const s of S) { nv += (s.seg + 1) * 2; ni += s.seg * 6; } const pa = new Float32Array(nv * 3), na = new Int8Array(nv * 4), ta = new Int8Array(nv * 4), ca = new Uint8Array(nv * 4), sa = new Uint8Array(nv * 4), ia = new Uint16Array(nv * 4), wa = new Float32Array(nv * 4), ix = new Uint32Array(ni), cuts = []; let o = 0, w = 0; const bn = new THREE.Matrix3().getNormalMatrix(bi), lin = x => Math.pow(x, 2.2);
  for (const set of G.sets) { const l = S.filter(s => s.set === set), m = [0, 1, 2].map(i => l.reduce((x, s) => x + s.col[i], 0) / (l.length || 1)); for (const s of l) s.col = s.col.map((x, i) => lerp(x, m[i], 0.6)); } // no strand takes the colour of the skin it grows from
  S.forEach((s, si) => { const { pts, ns, seg, set } = s, q0 = pts[0], lock = Math.sin(q0.x * 2.3 + q0.y * 1.1) * Math.sin(q0.y * 2.9 - q0.z * 1.7 + q0.x), sh = 0.72 + s.sd * 0.46 + 0.34 * lock; for (let i = 0; i <= seg; i++) { const T = a.copy(pts[Math.min(i + 1, seg)]).sub(pts[Math.max(i - 1, 0)]).normalize().applyMatrix3(bn).normalize(), Nn = b.copy(ns[i]).applyMatrix3(bn).normalize(), p = c.copy(pts[i]).applyMatrix4(bi), t = i / seg, tint = lerp(set.tint[0], set.tint[1], 1 - t) * sh; const v = s.v;
      for (const side of [0, 1]) { pa.set([p.x, p.y, p.z], o * 3); na.set([Nn.x * 127, Nn.y * 127, Nn.z * 127, 0], o * 4); ta.set([T.x * 127, T.y * 127, T.z * 127, 0], o * 4); ca.set([0, 1, 2].map(q => clamp((lin(s.col[q]) * tint + 0.006) * 255, 0, 255)).concat(255), o * 4); sa.set([side * 255, lerp(s.edge * 0.7, 1, t) * 255, s.sd * 255, set.w * 200 * (1 - 0.45 * s.edge)], o * 4); for (let q = 0; q < 4; q++) { ia[o * 4 + q] = SI.getComponent(v, q); wa[o * 4 + q] = SW.getComponent(v, q); } o++; }
      if (i < seg) { const e = o - 2; ix.set([e, e + 1, e + 2, e + 2, e + 1, e + 3], w); w += 6; } } cuts.push(w); });
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(pa, 3)); h.setAttribute('normal', new THREE.BufferAttribute(na, 4, true)); h.setAttribute('aT', new THREE.BufferAttribute(ta, 4, true)); h.setAttribute('color', new THREE.BufferAttribute(ca, 4, true)); h.setAttribute('aS', new THREE.BufferAttribute(sa, 4, true)); h.setAttribute('skinIndex', new THREE.BufferAttribute(ia, 4)); h.setAttribute('skinWeight', new THREE.BufferAttribute(wa, 4)); h.setIndex(new THREE.BufferAttribute(ix, 1)); h.userData.cuts = cuts;
  const o2 = new THREE.SkinnedMesh(h, mat ||= strandMat()); o2.name = 'strands'; o2.position.copy(M.position); o2.quaternion.copy(M.quaternion); o2.scale.copy(M.scale); o2.bind(M.skeleton, M.bindMatrix); o2.castShadow = false; o2.receiveShadow = true; o2.frustumCulled = false; M.parent.add(o2);
}
const cp = V(), hp = V();
export function thin(r, s, cam) { const g = this.geometry, c = g.userData.cuts, b = this.skeleton.bones[this.headBone ??= this.skeleton.bones.findIndex(x => x.name === 'Bip01_Head')], d = hp.setFromMatrixPosition(b.matrixWorld).distanceTo(cp.setFromMatrixPosition(cam.matrixWorld)), k = clamp(1.2 - d * 0.28, 0.14, 1); g.setDrawRange(0, d > 9 ? 0 : c[Math.floor((c.length - 1) * k)]); }
