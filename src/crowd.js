// Everyone out for the morning. Each kind of person is posed once by the real skeleton, thinned to a light mesh and drawn many times over;
// walkers carry a whole stride in a texture, so a street full of people costs less than two skinned ones. Clothes are dyed per person.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { Human } from './human.js';
export const crowdReady = MeshoptSimplifier.ready;
const { clamp, lerp } = THREE.MathUtils, { abs, sin, cos, hypot, atan2, floor, max, min, exp, PI } = Math, V = () => new THREE.Vector3(), wrap = a => atan2(sin(a), cos(a));
const LOOKS = ['passer', 'staffA', 'staffB', 'cA', 'cB', 'cC', 'cD'], FRAMES = 20, POSE = { sit: ['scoot', -.36], stand: ['phone', 0], talk: ['hipsHands', 0], lean: ['thumbs', 0], walk: ['idle', 0] }, NEAR = 17, SEE = 104, CAP = 36;
// linear colours of holiday clothes: tops, then trousers and skirts
const c3 = h => new THREE.Color(h).toArray(), TOP = ['#e9e2d2', '#d8dfe4', '#c8553d', '#2f4a66', '#d9a441', '#7a9e7e', '#e3b7a0', '#8fb4c9', '#5c3b3b', '#efe9df', '#38424a', '#b86b77', '#6a7f4f', '#f0d9a8'].map(c3), LEG = ['#cdb893', '#2b3646', '#e6dfd0', '#4d6079', '#5b5147', '#23262c', '#8c7a5c', '#9aa3a8'].map(c3);

export class Crowd {
  constructor({ scene, env, u, cz, town, solids }) {
    Object.assign(this, { scene, env, u, cz, town }); this.kinds = {}; this.still = []; this.walkers = []; this.meshes = []; this.seed = 41; this.lastX = 1e9;
    this.grid = {}; for (const s of solids) for (const k of [-1, 0, 1]) (this.grid[floor(s.x / 6) + k] ||= []).push(s);
    for (const l of LOOKS) { const h = new Human(l, {}); for (const p of Object.keys(POSE)) this.bake(l, p, h); }
  }
  rnd(a = 1, b) { this.seed = this.seed * 16807 % 2147483647; const r = this.seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); }
  dress() { const t = TOP[floor(this.rnd(TOP.length))], b = LEG[floor(this.rnd(LEG.length))], k = this.rnd(.8, 1.1); return { t: t.map(v => v * k), b, s: this.rnd(.93, 1.05) }; }

  // ---------- from skeleton to light mesh ----------
  bake(look, pose, h) {
    const [p, sink] = POSE[pose], walk = pose === 'walk', v = V(), n = V(), e = V(), v0 = 1.3; h.setPose(p); h.yaw = 0; h.pos.set(0, 0, 0); h.vel.set(0, 0, walk ? v0 : 0); h.lookYawT = walk ? 0 : look === 'passer' ? -.4 : .5;
    const go = dt => { if (walk) h.pos.z += v0 * dt; h.update(dt); }; for (let i = 0; i < (walk ? 150 : 45); i++) go(1 / 30);
    let len = 1.4; if (walk) { const a = h.av.phase; for (let i = 0; i < 30; i++) go(1 / 60); len = v0 * .5 / (h.av.phase - a); }
    const parts = []; h.root.updateMatrixWorld(true); h.root.traverse(o => {
      if (!o.isSkinnedMesh || o.name === 'strands' || o.name === 'shade' || !o.visible) return; const g = o.geometry, I = g.index.array, ms = [].concat(o.material), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, P = g.attributes.position, N = P.count, zone = new Float32Array(N * 2), B = o.skeleton.bones.map(b => /Thigh|Calf|Pelvis/.test(b.name) ? 2 : /Spine|Clavicle|UpperArm|Forearm/.test(b.name) ? 1 : 0);
      const raw = new Float32Array(N * 3); for (let i = 0; i < N; i++) { v.fromBufferAttribute(P, i); raw.set([v.x, v.y, v.z], i * 3); for (let k = 0; k < 4; k++) { const z = B[si.getComponent(i, k)]; if (z) zone[i * 2 + z - 1] += sw.getComponent(i, k); } }
      for (const G of g.groups.length ? g.groups : [{ start: 0, count: I.length, materialIndex: 0 }]) { const m = ms[G.materialIndex]; if (!m?.map || m.transparent || m.alphaTest > .3 && G.count < 3000 || G.count < 150) continue;
        const ix = new Uint32Array(I.slice(G.start, G.start + G.count)), thin = (from, t, err) => MeshoptSimplifier.simplify(from, raw, 3, floor(t * ix.length / 3) * 3, err, ['LockBorder'])[0], hi = thin(ix, .72, .003), lo = thin(hi, .10, .03);
        const at = new Map(), all = [], small = f => Uint32Array.from(f, i => { let k = at.get(i); if (k === undefined) { at.set(i, k = all.length); all.push(i); } return k; }); // the lighter mesh stands on corners of the finer one
        parts.push({ o, m, all, zone, hi: small(hi), lo: small(lo) }); } });
    const shot = q => { const { o, all } = q, g = o.geometry, pos = new Float32Array(all.length * 3), nor = new Float32Array(all.length * 3); o.skeleton.update(); all.forEach((i, k) => { v.fromBufferAttribute(g.attributes.position, i); n.fromBufferAttribute(g.attributes.normal, i); const s = .01 / (n.length() || 1); e.copy(v).addScaledVector(n, s); o.applyBoneTransform(i, v); o.applyBoneTransform(i, e); v.applyMatrix4(o.matrixWorld); e.applyMatrix4(o.matrixWorld).sub(v).normalize(); pos.set([v.x - h.pos.x, v.y + sink, v.z - h.pos.z], k * 3); nor.set([e.x, e.y, e.z], k * 3); }); return [pos, nor]; };
    const reel = parts.map(() => []), F = walk ? FRAMES : 1; for (let f = 0; f < F; f++) { if (f) for (let k = 0; k < 3; k++) go(len / v0 / F / 3); h.root.updateMatrixWorld(true); parts.forEach((q, i) => reel[i].push(shot(q))); }
    this.kinds[look + pose] = { len, tiers: [0, 1].map(t => parts.map((q, i) => this.mesh(q, reel[i], t, walk, pose, look))), n: [0, 0] };
  }
  // how bright the cloth is to begin with, so a dye lands at the shade it names
  shade(q, z) {
    const c = q.m.userData.pix ||= (() => { try { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(q.m.map.image, 0, 0, 128, 128); return x.getImageData(0, 0, 128, 128).data; } catch { return []; } })(), uv = q.o.geometry.attributes.uv, L = [];
    if (c.length) for (const i of q.all) if (q.zone[i * 2 + z] > .7) { const u = ((uv.getX(i) % 1) + 1) % 1, w = ((uv.getY(i) % 1) + 1) % 1, k = (floor((q.m.map.flipY ? 1 - w : w) * 127) * 128 + floor(u * 127)) * 4, [r, g, b] = [0, 1, 2].map(j => (c[k + j] / 255) ** 2.2); if (!(r > g * 1.35 && g > b * 1.1 && r > .06)) L.push(.3 * r + .6 * g + .1 * b); } L.sort((a, b) => a - b); return L.length ? max(.004, L[floor(L.length * .6)]) : .1;
  }
  mesh(q, reel, t, walk, pose, look) {
    const { o, m, all, zone } = q, src = o.geometry, n = all.length, G = q.geo ||= {}, uv = G.uv ||= new THREE.BufferAttribute(new Float32Array(n * 2), 2), zo = G.zo ||= new THREE.BufferAttribute(new Float32Array(n * 2), 2);
    if (!G.done) { G.done = 1; all.forEach((i, k) => { uv.setXY(k, src.attributes.uv.getX(i), src.attributes.uv.getY(i)); zo.setXY(k, zone[i * 2], zone[i * 2 + 1]); }); G.pos = new THREE.BufferAttribute(reel[0][0], 3); G.nor = new THREE.BufferAttribute(reel[0][1], 3); G.mat = this.cloth(q, reel, walk, pose, n, look); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', G.pos); g.setAttribute('normal', G.nor); g.setAttribute('uv', uv); g.setAttribute('zone', zo); g.setIndex(new THREE.BufferAttribute(n > 65535 ? q[t ? 'lo' : 'hi'] : new Uint16Array(q[t ? 'lo' : 'hi']), 1));
    const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); g.setAttribute('iT', a); g.setAttribute('iB', b); for (const e of [a, b]) e.setUsage(THREE.DynamicDrawUsage);
    const w = new THREE.InstancedMesh(g, G.mat.m, CAP); w.instanceMatrix.setUsage(THREE.DynamicDrawUsage); w.count = 0; w.frustumCulled = false; w.receiveShadow = true; w.castShadow = !t; w.customDepthMaterial = G.mat.d; w.layers.set(1); w.layers.enable(3); w.name = 'crowd'; this.scene.add(w); this.meshes.push(w); return w;
  }
  cloth(q, reel, walk, pose, n, look) {
    const un = { tS: this.u.t, sh: { value: new THREE.Vector3(this.shade(q, 0), this.shade(q, 1), /staffA|cA|cC/.test(look) ? 1 : 0) } }; // only these outfits show skin between the seams
    if (walk) { const p = new Uint16Array(n * FRAMES * 4), r = new Uint8Array(n * FRAMES * 4), H = THREE.DataUtils.toHalfFloat; reel.forEach(([a, b], f) => { for (let i = 0; i < n; i++) { const k = (f * n + i) * 4; for (let j = 0; j < 3; j++) { p[k + j] = H(a[i * 3 + j]); r[k + j] = b[i * 3 + j] * 127 + 128; } } }); un.vP = { value: new THREE.DataTexture(p, n, FRAMES, THREE.RGBAFormat, THREE.HalfFloatType) }; un.vN = { value: new THREE.DataTexture(r, n, FRAMES) }; for (const t of [un.vP.value, un.vN.value]) t.needsUpdate = true; }
    const head = 'attribute vec4 iT,iB;uniform float tS;' + (walk ? `uniform sampler2D vP,vN;vec4 reel(sampler2D s){float f=fract(iT.w)*${FRAMES}.;int a=int(f);return mix(texelFetch(s,ivec2(gl_VertexID,a),0),texelFetch(s,ivec2(gl_VertexID,(a+1)%${FRAMES}),0),fract(f));}` : '');
    // people who stay put still shift their weight and look about
    const pos = walk ? 'vec3 transformed=reel(vP).xyz;' : pose === 'sit' ? '#include <begin_vertex>' : `#include <begin_vertex>
{float ph=iT.w*6.28,h=smoothstep(.15,1.7,transformed.y);transformed.x+=h*(.035*sin(tS*.83+ph)+.018*sin(tS*2.1+ph*1.7));transformed.z+=h*.028*sin(tS*.61+ph*1.3);float a=.22*sin(tS*.47+ph)*smoothstep(1.35,1.6,transformed.y),c=cos(a),n=sin(a);transformed.xz=mat2(c,n,-n,c)*transformed.xz;}`;
    const patch = (mat, dye) => { mat.onBeforeCompile = s => { Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head + (dye ? 'attribute vec2 zone;varying vec2 vZ;varying vec3 vTo,vBo;' : '')).replace('#include <begin_vertex>', pos + (dye ? '\nvZ=zone;vTo=iT.xyz;vBo=iB.xyz;' : '')); if (walk) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(reel(vN).xyz*2.-1.004);');
      if (dye) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ;varying vec3 vTo,vBo;uniform vec3 sh;').replace('#include <map_fragment>', `#include <map_fragment>
{vec3 c=diffuseColor.rgb;float L=dot(c,vec3(.3,.6,.1)),skin=smoothstep(1.22,1.5,c.r/max(c.g,.002))*smoothstep(1.02,1.2,c.g/max(c.b,.002))*smoothstep(.03,.09,c.r),z=max(vZ.x,vZ.y);bool top=vZ.x>vZ.y;float k=clamp(pow(L/(top?sh.x:sh.y),.55),.3,1.35);diffuseColor.rgb=mix(c,(top?vTo:vBo)*k,smoothstep(.35,.6,z)*(1.-skin*sh.z));}`); }; mat.customProgramCacheKey = () => 'crowd' + (walk ? 'w' : pose === 'sit' ? 's' : 'i') + (dye ? 1 : 0); return mat; };
    return { m: patch(new THREE.MeshStandardMaterial({ map: q.m.map, roughness: .84, envMap: this.env, envMapIntensity: 1.05 }), 1), d: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 0) };
  }

  // ---------- who is where ----------
  put(pose, x, y, z, a) { this.still.push({ look: LOOKS[floor(this.rnd(LOOKS.length))], pose, x, y, z, a, ph: this.rnd(), ...this.dress() }); }
  stroll(spans) {
    for (const [a, b] of spans) for (const side of [1, -1]) for (let x = a + this.rnd(4); x < b;) { const dir = this.rnd() < .5 ? 1 : -1, v = this.rnd(1, 1.55), d = side > 0 ? this.rnd(10.3, 13.9) : -this.rnd(10.6, 13.9), pair = this.rnd() < .38; for (let k = 0; k <= +pair; k++) { const at = d + k * .68 * (d > 12.2 || d < -12.2 ? -1 : 1) * 1; this.walkers.push({ look: LOOKS[floor(this.rnd(LOOKS.length))], x: x + k * .1, x0: x, d: at, d0: at, a, b, dir, v, vv: v, ph: this.rnd(), yaw: dir > 0 ? PI / 2 : -PI / 2, st: 0, nerve: this.rnd(), ...this.dress() }); } x += this.rnd(1.6, 6.2); }
    for (const w of this.walkers) w.home = [w.x, w.dir];
  }
  reset() { for (const w of this.walkers) { [w.x, w.dir] = w.home; w.d = w.d0; w.st = 0; w.vv = w.v; } this.lastX = 1e9; }

  // one step of everyone near enough to matter: round benches and bins, out of the way of cars, a stop and a stare at trouble
  step(dt, P, cars, camX) {
    const pv = hypot(P.vx, P.vz), pd = P.z - this.cz(P.x);
    for (const w of this.walkers) { if (abs(w.x - camX) > SEE + 30) continue; const dx = w.x - P.x, dd = w.d - pd; let push = (w.d0 - w.d) * .5, v = w.v;
      if (w.st) { w.st -= dt; v = 0; if (w.st <= 0) w.st = 0; } else {
        for (const s of this.grid[floor(w.x / 6)] || []) { const ax = (s.x - w.x) * w.dir, ad = w.d - (s.z - this.cz(s.x)), r = (s.r || .4) + .42; if (ax > -r && ax < 2.6 && abs(ad) < r) push += (ad >= 0 ? 1 : -1) * (r - abs(ad) + .12) * 2.6; }
        if (dx > -2 && dx < 16 && abs(dd) < 9 && pv > 17 && w.nerve < .4) { w.st = 3 + w.nerve * 8; } }
      for (const c of cars) { const cx = w.x - c.x, cv = hypot(c.vx, c.vz), cd = c.z - this.cz(c.x), near = w.d - cd; if (cv > 4 && abs(cd) > 6.8 && cd * w.d > 0 && cx * (c.vx > 0 ? 1 : -1) > -3 && abs(cx) < 7 + cv * .7 && abs(near) < 2.7) { push += (abs(cd) > 11.8 ? (w.d > 0 ? -1 : 1) : (w.d > 0 ? 1 : -1)) * 5.5; v = 2.4; w.st = 0; w.run = .6; } if (abs(cx) < 2.5 && abs(near) < c.W + .4 && abs(cd) > 6.8) w.d = cd + (near >= 0 ? 1 : -1) * (c.W + .45); }
      w.run = max(0, (w.run || 0) - dt); push = clamp(push, w.run ? -5 : -.7, w.run ? 5 : .7); w.vv = lerp(w.vv, v, 1 - exp(-6 * dt)); w.vd = lerp(w.vd || 0, push, 1 - exp(-7 * dt)); w.d += w.vd * dt; w.d = w.d > 0 ? clamp(w.d, 9.3, 14.5) : clamp(w.d, -14.5, -9.3); w.x += w.dir * w.vv * dt; if (w.x > w.b) w.dir = -1; else if (w.x < w.a) w.dir = 1;
      const want = w.st ? atan2(P.x - w.x, P.z - this.cz(w.x) - w.d) : atan2(w.dir * max(w.vv, .3), w.vd + w.dir * w.vv * (this.cz(w.x + .5) - this.cz(w.x - .5))); w.yaw += wrap(want - w.yaw) * (1 - exp(-(w.run ? 11 : 5) * dt)); w.ph += dt * hypot(w.vv, w.vd) / this.kinds[w.look + 'walk'].len; }
  }
  show(cam, on = true) {
    for (const k in this.kinds) this.kinds[k].n[0] = this.kinds[k].n[1] = 0; if (on) { const f = cam.getWorldDirection(this.f ||= V()), cx = cam.position.x, czz = cam.position.z, M = this.M ||= new THREE.Matrix4();
      const add = (w, pose, x, y, z, a, ph) => { const dx = x - cx, dz = z - czz, along = dx * f.x + dz * f.z, r = hypot(dx, dz); if (r > SEE || along < -9 && r > 9) return; const K = this.kinds[w.look + pose], t = r < NEAR && K.n[0] < CAP ? 0 : 1, i = K.n[t]; if (i >= CAP) return; K.n[t]++; const c = cos(a) * w.s, s = sin(a) * w.s; M.set(c, 0, s, x, 0, w.s, 0, y, -s, 0, c, z, 0, 0, 0, 1); for (const o of K.tiers[t]) { o.setMatrixAt(i, M); const A = o.geometry.attributes; A.iT.setXYZW(i, w.t[0], w.t[1], w.t[2], ph % 1); A.iB.setXYZW(i, w.b[0], w.b[1], w.b[2], 0); } };
      for (const w of this.still) if (abs(w.x - cx) < SEE) add(w, w.pose, w.x, w.y, w.z, w.a, w.ph); for (const w of this.riders || []) if (w.on && abs(w.x - cx) < SEE) add(w, 'sit', w.x - cos(w.h) * .28, .36 + w.y, w.z - sin(w.h) * .28, PI / 2 - w.h, w.ph); for (const w of this.walkers) if (abs(w.x - cx) < SEE) add(w, w.st && w.vv < .25 ? w.nerve < .16 ? 'talk' : 'stand' : 'walk', w.x, .14, this.cz(w.x) + w.d, w.yaw, w.ph); }
    for (const k in this.kinds) for (const t of [0, 1]) for (const o of this.kinds[k].tiers[t]) { const n = this.kinds[k].n[t], was = o.count; o.count = n; o.visible = n > 0; if (n) for (const a of [o.instanceMatrix, o.geometry.attributes.iT, o.geometry.attributes.iB]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
  }
}
