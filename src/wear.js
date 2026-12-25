// Clothes that move: a knitted scarf (sculpted wrap plus two cloth tails), a ribbed beanie, and what boots do to wet ground.
import * as THREE from 'three';
import { wind } from './sky.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = THREE.MathUtils.clamp;

// one stockinette stitch, tiled: rgb = normal, a = height (used to darken the gaps between yarns)
let knitTex = null;
function knit() {
  if (knitTex) return knitTex; const N = 64, h = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { // two leaning teardrop loops make the V
    const u = x / N, v = y / N; let m = 0;
    for (const s of [0, 1]) for (const oy of [-1, 0, 1]) { const px = s ? 1 - u : u, py = v + oy, a = 0.62, cx = px - 0.25, cy = py - 0.5, q = cx * Math.cos(a) + cy * Math.sin(a) * 0.62, r = -cx * Math.sin(a) + cy * Math.cos(a) * 0.62, e = 1 - (q * q) / 0.03 - (r * r) / 0.21; if (e > 0) m = Math.max(m, Math.sqrt(e) * (0.86 + 0.14 * Math.sin((q * 5 + r * 1.6) * 22))); }
    h[y * N + x] = m;
  }
  const at = (x, y) => h[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const n = V((at(x - 1, y) - at(x + 1, y)) * 2.6, (at(x, y - 1) - at(x, y + 1)) * 2.6, 1).normalize(), o = (y * N + x) * 4; d[o] = n.x * 127 + 128; d[o + 1] = n.y * 127 + 128; d[o + 2] = n.z * 127 + 128; d[o + 3] = 255 * at(x, y); }
  const t = knitTex = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// yarn: uv counts stitches. stripes: [colour, colour, rows per repeat, share of the second colour]
function wool(a, b, rows, share, rib = 0) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, normalMap: knit(), normalScale: new THREE.Vector2(1.1, 1.1), side: THREE.DoubleSide }), ca = new THREE.Color(a), cb = new THREE.Color(b);
  m.onBeforeCompile = s => {
    s.uniforms.yA = { value: ca }; s.uniforms.yB = { value: cb };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 yA,yB;float yh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}')
      .replace('#include <color_fragment>', `float yk=texture2D(normalMap,vNormalMapUv).a;vec2 st=floor(vNormalMapUv);float yf=smoothstep(.9,.25,length(fwidth(vNormalMapUv)));
        float band=step(${(1 - share).toFixed(3)},fract((st.y+.5)/${rows.toFixed(1)}));${rib ? `float rb=.5+.5*cos(vNormalMapUv.x/${rib.toFixed(1)}*6.2832);` : 'float rb=1.;'}
        diffuseColor.rgb=mix(yA,yB,band)*(.86+.22*yh(st)*yf)*mix(.8,mix(.32,1.08,yk),yf)*mix(.5,1.,rb);`)
      .replace('#include <opaque_fragment>', 'float rm=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4);outgoingLight+=diffuseColor.rgb*rm*vec3(.45,.58,.80)*(nfIn?.4:.7)*(.55+.45*normal.y);\n#include <opaque_fragment>'); // loose fibres catch the light at the edge
  }; m.customProgramCacheKey = () => `wool${rows}|${share}|${rib}`; return m;
}
function clothed(av, test) { // triangles of the dressed body in its bind pose, in centimetres
  const out = [], m4 = new THREE.Matrix4(); av.group.traverse(m => { if (!m.isSkinnedMesh || m.name === 'strands' || m.name === 'shade') return; const p = m.geometry.attributes.position, ix = m.geometry.index; m4.copy(m.bindMatrix); const vs = []; for (let i = 0; i < p.count; i++) vs.push(V().fromBufferAttribute(p, i).applyMatrix4(m4)); for (let i = 0; i < ix.count; i += 3) { const t = [vs[ix.getX(i)], vs[ix.getX(i + 1)], vs[ix.getX(i + 2)]]; if (test(t[0])) out.push(t); } }); return out;
}
const reach = (tris, o, d, max) => { const r = new THREE.Ray(o, d), h = V(); let b = 0; for (const [p, q, s] of tris) if (r.intersectTriangle(p, q, s, false, h)) { const l = h.distanceTo(o); if (l > b && l < max) b = l; } return b; };
const grid = (P, U, w, close) => { const g = new THREE.BufferGeometry(), idx = [], n = P.length / 3 / w; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); for (let i = 0; i < n - 1; i++) for (let k = 0; k < w - 1; k++) { const o = i * w + k; idx.push(o, o + 1, o + w, o + w, o + 1, o + w + 1); } g.setIndex(idx); g.computeVertexNormals(); if (close) { const N = g.attributes.normal, a = V(), b = V(); for (let i = 0; i < n; i++) { a.fromBufferAttribute(N, i * w); b.fromBufferAttribute(N, i * w + w - 1); a.add(b).normalize(); N.setXYZ(i * w, a.x, a.y, a.z); N.setXYZ(i * w + w - 1, a.x, a.y, a.z); } } return g; };

// a hotel porter's pillbox cap: red felt, gold braid round it, a button on top, worn at an angle with a strap under the chin
export function pillbox(av) {
  const head = av.mount('Head'), c = av.bindPos('Head').add(V(0, 8, 1.5)), g = new THREE.Group(), felt = new THREE.MeshStandardMaterial({ color: 0x8e1016, roughness: .92 }), gold = new THREE.MeshStandardMaterial({ color: 0xc89a3c, roughness: .35, metalness: .85 });
  const cap = new THREE.Mesh(new THREE.LatheGeometry([[0, 7.4], [6.6, 7.3], [8.3, 7.0], [8.75, 6.4], [8.7, .4], [8.5, 0], [8.1, 0], [8.1, 1]].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 40), felt); g.add(cap); for (const y of [.8, 5.6]) { const t = new THREE.Mesh(new THREE.TorusGeometry(8.82, .28, 8, 48).rotateX(PI / 2), gold); t.position.y = y; g.add(t); } const b = new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 8), gold); b.position.y = 7.5; g.add(b);
  const st = new THREE.Mesh(new THREE.TorusGeometry(9.0, .22, 6, 40, PI), new THREE.MeshStandardMaterial({ color: 0x15110e, roughness: .6 })); st.rotation.set(0, 0, PI); st.scale.set(.93, 1.95, 1); st.position.set(0, .6, 1.6); g.add(st);
  g.position.set(c.x, c.y + 9.0, c.z - .9); g.rotation.set(-.10, 0, .16); g.traverse(o => { o.frustumCulled = false; if (o.isMesh) o.castShadow = o.receiveShadow = true; }); head.add(g); return g;
}
export function beanie(av, a, b) {
  const head = av.mount('Head'), c = av.bindPos('Head').add(V(0, 8, 1.5)), tris = clothed(av, p => p.y > c.y - 14), P = [], U = [], R = 64, rows = 15, up = V(0, 1, -0.24).normalize(), fw = V(0, 0.24, 1).normalize();
  const rad = []; for (let i = 0; i <= rows; i++) { const row = []; for (let k = 0; k < R; k++) { const t = k / R * PI * 2, lo = 0.06 + 0.3 * Math.max(Math.cos(t), 0) - 0.12 * Math.max(-Math.cos(t), 0), e = lo + (i / rows) * (PI / 2 - lo), d = V(Math.sin(t) * Math.cos(e), 0, 0).addScaledVector(fw, Math.cos(t) * Math.cos(e)).addScaledVector(up, Math.sin(e)).normalize(); row.push([reach(tris, c, d, 19) || 10, d]); } rad.push(row); }
  const sm = (i, k) => { let s = 0, n = 0; for (let y = -1; y <= 1; y++) for (let x = -3; x <= 3; x++) { const q = rad[clamp(i + y, 0, rows)][(k + x + R) % R][0]; s += q; n++; } return Math.max(s / n, rad[i][k][0] - 0.25); };
  const put = (i, k, out, v, slump = 0) => { const f = rad[i][k % R], r = sm(i, k % R) + out, p = c.clone().addScaledVector(f[1], r); p.z -= slump; P.push(p.x, p.y, p.z); U.push(k / R * 96, v); };
  // folded cuff first (up the outside, over, down behind), then the crown with a slouch at the back
  for (const [i, o, v] of [[0, 0.5, 0], [0, 1.35, 1], [1, 1.6, 4], [2, 1.65, 7], [3, 1.6, 10], [4, 1.35, 12], [4, 0.75, 13]]) for (let k = 0; k <= R; k++) put(i, k, o, v);
  for (let i = 4; i <= rows; i++) for (let k = 0; k <= R; k++) { const q = (i - 4) / (rows - 4); put(i, k, 0.75 + 0.35 * Math.sin(q * PI * 0.5) + 0.12 * Math.sin(k / R * PI * 14 + i) * (1 - q), 13 + i * 2.6, 1.4 * q * q); }
  const o = new THREE.Mesh(grid(P, U, R + 1, true), wool(a, b, 60, 0.12, 4)); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; head.add(o);
}

const COLS = 5, ROWS = 13, SEG = 0.052, WID = 0.036, tmp = V(), tm2 = V(), inv = new THREE.Matrix4(), cp = V();
export class Scarf {
  constructor(human, a, b) {
    this.h = human; const av = this.av = human.av, mat = this.mat = wool(a, b, 14, 0.36), neck = av.bindPos('Neck'), chest = this.chest = av.mount('Spine2'), tris = clothed(av, p => Math.abs(p.y - neck.y) < 16 && Math.hypot(p.x, p.z - neck.z) < 17);
    // the wrap: two turns of a flattened, creased tube laid on whatever the collar is doing
    const T = 128, K = 20, P = [], U = [], turns = 2.15, N = 48, prof = []; const cy = neck.y + 1.5, cz = neck.z + 1; for (let k = 0; k < N; k++) { const t = k / N * PI * 2; let r = 0; for (const y of [-2, 0.5, 3]) r = Math.max(r, reach(tris, V(0, cy + y, cz), V(Math.sin(t), 0, Math.cos(t)), 11.5)); prof.push(r || 8); }
    const pr = t => { const f = ((t / (PI * 2)) % 1 + 1) % 1 * N, i = Math.floor(f); let s = 0; for (let k = -3; k <= 3; k++) s += prof[(i + k + N) % N]; return s / 7; };
    for (let i = 0; i <= T; i++) { const q = i / T, t = 0.5 + q * turns * PI * 2, r = pr(t) + 1.5 + q * 1.1 + 0.4 * Math.sin(t * 3.3), ct = Math.cos(t), y = cy + 0.4 + (q < 0.5 ? 2.3 - q * 2.6 : 1 - q * 2.6) - 2.3 * Math.max(ct, 0) + 0.9 * Math.max(-ct, 0), end = Math.min(1, q * 14 + 0.35, (1 - q) * 14 + 0.35);
      for (let k = 0; k <= K; k++) { const w = k / K * PI * 2, crease = 1 + 0.12 * Math.sin(w * 3 + t * 2.1) + 0.07 * Math.sin(w * 5 - t * 5.3) + 0.05 * Math.sin(t * 17 + w), rx = 1.75 * crease * end, ry = 3.1 * crease * end, rr = r + Math.cos(w) * rx + Math.sin(w) * -0.9; P.push(Math.sin(t) * rr, y + Math.sin(w) * ry, cz + ct * rr); U.push(k / K * 26, q * 190); } }
    const o = new THREE.Mesh(grid(P, U, K + 1, true), mat); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; chest.add(o);
    // tails: anchor in bind-pose centimetres, direction the strip leaves the wrap, length in rows
    const rf = pr(0.55), rb = pr(PI - 0.75); this.tails = [this.tail(V(Math.sin(0.55) * (rf + 2.6), cy + 0.8, cz + Math.cos(0.55) * (rf + 1.9)), 0.55, ROWS - 2), this.tail(V(Math.sin(PI - 0.75) * (rb + 3), cy - 1.2, cz + Math.cos(PI - 0.75) * (rb + 3)), PI - 0.75, ROWS)];
    this.bones = ['L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'Pelvis', 'Spine2', 'Neck', 'L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'Head', 'L_Hand', 'R_Hand'].map(n => [n, av.b[n]]); this.at = Object.fromEntries(this.bones.map(([n]) => [n, V()])); this.bagAt = V(); this.acc = 0; this.live = false; this.seed = Math.random() * 9;
  }
  tail(at, ang, rows) {
    const n = COLS * rows, side = V(Math.cos(ang), 0, -Math.sin(ang)), t = { at, side, rows, p: new Float32Array(n * 3), q: new Float32Array(n * 3), c: [] };
    const link = (a, b, l, k) => t.c.push(a, b, l, k); for (let i = 0; i < rows; i++) for (let k = 0; k < COLS; k++) { const o = i * COLS + k; if (k < COLS - 1) link(o, o + 1, WID, 1); if (i < rows - 1) { link(o, o + COLS, SEG, 1); if (k < COLS - 1) { const d = Math.hypot(SEG, WID); link(o, o + COLS + 1, d, 0.6); link(o + 1, o + COLS, d, 0.6); } } if (i < rows - 2) link(o, o + COLS * 2, SEG * 2, 0.18); if (k < COLS - 2) link(o, o + 2, WID * 2, 0.35); }
    // drawn as a closed, padded strip, smoothed between the simulated points; the last rows become a fringe
    const R = (rows - 1) * 3 + 1, C = 9, ring = C * 2; t.R = R; t.C = C; const pos = new Float32Array((R * ring + 14 * 4) * 3), uv = [], idx = []; for (let i = 0; i < R; i++) for (let k = 0; k < ring; k++) uv.push((k < C ? k : ring - 1 - k) / (C - 1) * 22, i * 2.35); for (let i = 0; i < R - 1; i++) for (let k = 0; k < ring; k++) { const o = i * ring + k, e = i * ring + (k + 1) % ring; idx.push(o, o + ring, e, e, o + ring, e + ring); }
    for (let f = 0; f < 14; f++) { const o = R * ring + f * 4; for (const [u, v] of [[0, 0], [1, 0], [0, 9], [1, 9]]) uv.push(u + f, R * 2.35 + v); idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); t.mesh = new THREE.Mesh(g, this.mat); t.mesh.castShadow = t.mesh.receiveShadow = true; t.mesh.frustumCulled = false; this.h.root.add(t.mesh); return t;
  }
  collide(p, o, a, b, r) { const x = p[o], y = p[o + 1], z = p[o + 2], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, u = clamp(((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz + 1e-6), 0, 1), ex = x - a.x - dx * u, ey = y - a.y - dy * u, ez = z - a.z - dz * u, l = ex * ex + ey * ey + ez * ez; if (l < r * r && l > 1e-8) { const k = r / Math.sqrt(l) - 1; p[o] += ex * k; p[o + 1] += ey * k; p[o + 2] += ez * k; } }
  update(dt) {
    const h = this.h; if (h.hide) { this.live = false; return; } h.root.updateWorldMatrix(true, true); const A = this.at, s = h.scale; for (const [n, b] of this.bones) A[n].setFromMatrixPosition(b.matrixWorld); if (h.bag) { const e = h.bag.matrixWorld.elements, l = Math.hypot(e[0], e[1], e[2]) || 1, w = 0.13 * s / l; this.bagAt.setFromMatrixPosition(h.bag.matrixWorld); this.bagB ||= V(); this.bagB.copy(this.bagAt).addScaledVector(cp.set(e[0], e[1], e[2]), w); this.bagAt.addScaledVector(cp, -w); }
    const inside = Math.abs(h.pos.x) < 12 && Math.abs(h.pos.z) < 10, t = wind.value + this.seed, gust = inside ? 0.12 : 1.5 + 1.3 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1) + 0.6 * Math.sin(t * 2.3); let wx = gust * 1.3, wz = gust * 0.5, flap = 1; if (inside && !h.air) { wx += h.vel.x * .7; wz += h.vel.z * .7; } /* indoors the air goes along with whoever walks through it */ if (h.air) { wx = h.air.x; wz = h.air.z; flap = 1 + Math.hypot(wx, wz) * 1.1; } const M = this.chest.matrixWorld;
    if (h.frame) { // riding in something: the cloth is carried along, and only feels the air going past
      const F = this.fr ||= { last: h.frame.clone(), d: new THREE.Matrix4() }; F.d.copy(F.last).invert().premultiply(h.frame); F.last.copy(h.frame); if (this.live) for (const T of this.tails) for (const a of [T.p, T.q]) for (let i = 0; i < a.length; i += 3) { cp.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(F.d); a[i] = cp.x; a[i + 1] = cp.y; a[i + 2] = cp.z; } if (this.last) this.last.applyMatrix4(F.d); }
    else if (this.live) { let dy = h.yaw - (this.yw ?? h.yaw); dy = Math.atan2(Math.sin(dy), Math.cos(dy)) * .82; if (Math.abs(dy) > 1e-4) { const c = Math.cos(dy), s1 = Math.sin(dy), X = h.pos.x, Z = h.pos.z; for (const T of this.tails) for (const a of [T.p, T.q]) for (let i = 0; i < a.length; i += 3) { const x = a[i] - X, z = a[i + 2] - Z; a[i] = X + x * c + z * s1; a[i + 2] = Z - x * s1 + z * c; } } } this.yw = h.yaw; // most of a turn is taken by the body it hangs on, the rest is swing
    if (tmp.setFromMatrixPosition(M).distanceTo(this.last ||= tmp.clone()) > 0.7) this.live = false; this.last.copy(tmp); inv.copy(h.root.matrixWorld).invert();
    const steps = clamp(Math.round(dt * 120), 1, 5), k = dt / steps, k2 = k * k;
    for (const T of this.tails) { const { p, q, c, rows } = T, n = COLS * rows, pins = []; for (let j = 0; j < COLS; j++) { const u = (j / (COLS - 1) - 0.5) * 6; pins.push(V(T.at.x + T.side.x * u, T.at.y + 2.2, T.at.z + T.side.z * u - Math.sign(T.at.z) * 1).applyMatrix4(M), V(T.at.x + T.side.x * u * 1.45, T.at.y - 2.6, T.at.z + T.side.z * u * 1.45).applyMatrix4(M)); }
      if (!this.live) for (let i = 0; i < n; i++) { const g = pins[(i % COLS) * 2], r = Math.floor(i / COLS), o = i * 3; p[o] = q[o] = g.x; p[o + 1] = q[o + 1] = g.y - r * SEG; p[o + 2] = q[o + 2] = g.z; }
      for (let z = 0; z < steps; z++) {
        for (let i = 0; i < n; i++) { const o = i * 3, r = Math.floor(i / COLS), fl = Math.sin(t * 9 - r * 0.8 + (i % COLS) * 0.5) * 0.35 * gust * flap; const vx = (p[o] - q[o]) / k, vy = (p[o + 1] - q[o + 1]) / k, vz = (p[o + 2] - q[o + 2]) / k, D = h.air ? 3.1 : inside ? 5.5 : 2.2; // air drags the cloth towards the wind's own speed
          q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2]; const m = clamp(8 / Math.hypot(vx, vy, vz), 0, 1); p[o] += vx * m * k + (wx - fl * 0.6 - vx) * D * k2; p[o + 1] += vy * m * k + (-9.8 - vy * D * 0.7 + fl) * k2; p[o + 2] += vz * m * k + (wz + fl - vz) * D * k2; }
        for (let it = 0; it < 5; it++) { for (let i = 0; i < c.length; i += 4) { const a = c[i] * 3, b = c[i + 1] * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], l = Math.hypot(dx, dy, dz) || 1e-6, f = (l - c[i + 2]) / l * 0.5 * c[i + 3]; p[a] += dx * f; p[a + 1] += dy * f; p[a + 2] += dz * f; p[b] -= dx * f; p[b + 1] -= dy * f; p[b + 2] -= dz * f; }
          for (let j = 0; j < COLS; j++) for (const r of [0, 1]) { const g = pins[j * 2 + r], o = (r * COLS + j) * 3; p[o] = g.x; p[o + 1] = g.y; p[o + 2] = g.z; } }
        for (let i = COLS * 2; i < n; i++) { const o = i * 3; this.collide(p, o, A.L_UpperArm, A.R_UpperArm, 0.128 * s); this.collide(p, o, A.Pelvis, A.Neck, 0.162 * s); this.collide(p, o, A.L_UpperArm, A.L_Forearm, 0.07 * s); this.collide(p, o, A.R_UpperArm, A.R_Forearm, 0.07 * s); this.collide(p, o, A.L_Forearm, A.L_Hand, 0.055 * s); this.collide(p, o, A.R_Forearm, A.R_Hand, 0.055 * s); this.collide(p, o, A.L_Thigh, A.L_Calf, 0.1 * s); this.collide(p, o, A.R_Thigh, A.R_Calf, 0.1 * s); if (h.bag) this.collide(p, o, this.bagAt, this.bagB, 0.135 * s); if (p[o + 1] < 0.03 && !h.aboard) p[o + 1] = 0.03; }
      }
      if (!h.air && this.live) { const lim = inside ? .30 : .42; for (let i = COLS * 2; i < n; i++) { const o = i * 3, x = p[o] - h.pos.x, z = p[o + 2] - h.pos.z, l = Math.hypot(x, z); if (l <= lim) continue; const e = (l - lim) * (1 - Math.exp(-dt * 26)) / l; for (const a of [p, q]) { a[o] -= x * e; a[o + 2] -= z * e; } } } // wool is heavy: on foot it never stands straight out
      this.skin(T);
    } this.live = true;
  }
  skin(T) { // Catmull-Rom along and linear across, padded to a real thickness, written in the body's own space
    const { p, rows, R, C } = T, ring = C * 2, a = T.mesh.geometry.attributes.position, S = [], e = inv.elements, cr = (a0, a1, a2, a3, t) => 0.5 * (2 * a1 + (a2 - a0) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t * t + (3 * a1 - a0 - 3 * a2 + a3) * t * t * t);
    for (let i = 0; i < R; i++) { const f = i / 3, r = Math.min(Math.floor(f), rows - 2), t = f - r; for (let k = 0; k < C; k++) { const g = k / (C - 1) * (COLS - 1), j = Math.min(Math.floor(g), COLS - 2), u = g - j; for (let x = 0; x < 3; x++) { const at = y => { const o = clamp(y, 0, rows - 1) * COLS + j; return p[o * 3 + x] * (1 - u) + p[(o + 1) * 3 + x] * u; }; S.push(cr(at(r - 1), at(r), at(r + 1), at(r + 2), t)); } } }
    const g = (i, k, v) => { const o = (clamp(i, 0, R - 1) * C + clamp(k, 0, C - 1)) * 3; return v.set(S[o], S[o + 1], S[o + 2]); }, d1 = V(), d2 = V(), n = V(), q = V(), w = (o, v) => { const x = v.x, y = v.y, z = v.z; a.setXYZ(o, e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); };
    for (let i = 0; i < R; i++) for (let k = 0; k < C; k++) { g(i, k + 1, d1).sub(g(i, k - 1, tm2)); g(i + 1, k, d2).sub(g(i - 1, k, tm2)); n.crossVectors(d1, d2).normalize(); const th = 0.0065 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k / (C - 1) * 2 - 1), 4)), 0.5) + 0.0012; g(i, k, q); w(i * ring + k, cp.copy(q).addScaledVector(n, th)); w(i * ring + ring - 1 - k, cp.copy(q).addScaledVector(n, -th)); }
    g(R - 1, 0, d1).sub(g(R - 4, 0, tm2)).normalize(); g(R - 1, C - 1, d2).sub(g(R - 1, 0, tm2)); for (let f = 0; f < 14; f++) { const o = R * ring + f * 4, u = (f + 0.18) / 14, l = 0.055 + 0.012 * Math.sin(f * 7.3), b = g(R - 1, 0, q); w(o, cp.copy(b).addScaledVector(d2, u)); w(o + 1, cp.copy(b).addScaledVector(d2, u + 0.05)); const sp = Math.sin(f * 3.1) * 0.03; w(o + 2, cp.copy(b).addScaledVector(d2, u + sp).addScaledVector(d1, l)); w(o + 3, cp.copy(b).addScaledVector(d2, u + 0.035 + sp).addScaledVector(d1, l)); }
    a.needsUpdate = true; T.mesh.geometry.computeVertexNormals();
  }
}

// boots on wet stone: droplets, spreading rings, and prints that dry out on the marble
export function wetSteps(scene) {
  const ND = 120, NR = 20, NP = 40, m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(), Z = V(0, 0, 1);
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x9fb0ba, roughness: 0.04, metalness: 0.4, transparent: true, opacity: 0.5, envMapIntensity: 1.3 }), ND);
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), decal = (n, frag, extra = {}) => { const g = flat.clone(), a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('age', a); const o = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute float age;varying float a;varying vec2 u;void main(){a=age;u=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: `varying float a;varying vec2 u;void main(){${frag}}`, ...extra }), n); o.age = a; return o; };
  const rings = decal(NR, 'float r=length(u),w=.05+.05*a,k=smoothstep(w,0.,abs(r-a*.92))+.5*smoothstep(w,0.,abs(r-a*.6));gl_FragColor=vec4(vec3(1.,.86,.68)*.75,k*(1.-a)*.42);');
  const prints = decal(NP, 'vec2 p=u;p.x*=1.+.25*smoothstep(.1,-.4,p.y);float sole=smoothstep(.08,-.06,length((p-vec2(0.,-.32))/vec2(.62,.62))-1.),heel=smoothstep(.08,-.06,length((p-vec2(0.,.72))/vec2(.5,.26))-1.);float tr=.55+.45*step(.35,fract(u.y*6.5));gl_FragColor=vec4(.02,.025,.03,max(sole,heel)*tr*(1.-a)*.72);');
  const all = [drops, rings, prints]; for (const o of all) { o.frustumCulled = false; o.castShadow = false; o.renderOrder = 3; m.makeScale(0, 0, 0); for (let i = 0; i < o.count; i++) o.setMatrixAt(i, m); scene.add(o); }
  const D = Array.from({ length: ND }, () => ({ t: 0 })), RR = Array.from({ length: NR }, () => ({ t: 1 })), PP = Array.from({ length: NP }, () => ({ t: 1 })); let di = 0, ri = 0, pi = 0; const a = V(), b = V();
  const sprinkle = (x, z, vx, vz, n, up) => { for (let i = 0; i < n; i++) { const d = D[di = (di + 1) % ND], g = Math.random() * PI * 2, k = 0.35 + Math.random() * 0.9; d.t = d.l = 0.6; d.x = x; d.y = 0.02; d.z = z; d.vx = Math.cos(g) * k * 0.7 + vx * 0.32; d.vz = Math.sin(g) * k * 0.7 + vz * 0.32; d.vy = up * (0.5 + Math.random() * 0.8); d.r = 0.002 + Math.random() * 0.0045; } };
  const inside = (x, z) => Math.abs(x) < 12 && Math.abs(z) < 10;
  return {
    step(h, foot, toe, first) { // called when a boot really lands
      const x = foot.x * 0.4 + toe.x * 0.6, z = foot.z * 0.4 + toe.z * 0.6, sp = Math.hypot(h.vel.x, h.vel.z); h.wet ??= 1;
      if (!inside(x, z)) { h.wet = 1; if (z > 21) return; const r = RR[ri = (ri + 1) % NR]; r.t = 0; r.x = x; r.z = z; r.s = 0.32 + sp * 0.07; sprinkle(x, z, h.vel.x, h.vel.z, Math.min(4 + Math.round(sp * 3), 18), 0.9 + sp * 0.28); }
      else if (h.wet > 0.06) { const p = PP[pi = (pi + 1) % NP]; p.t = 0; p.k = h.wet; p.x = x; p.z = z; p.a = Math.atan2(toe.x - foot.x, toe.z - foot.z); h.wet *= 0.89; }
    },
    watch(h) { // landing = the ankle stops falling close to the floor
      if (h.hide || h.ragdoll || !h.root.visible) return; const B = h.av.b, sp = Math.hypot(h.vel.x, h.vel.z); for (const l of ['L', 'R']) { const f = h['ft' + l] ||= { y: 0, v: 0, up: false }; a.setFromMatrixPosition(B[l + '_Foot'].matrixWorld); const y = a.y, v = y - f.y; if (y > (f.lo ??= y) + 0.035) f.up = true; f.lo = Math.min(f.lo + 0.0004, y); if (f.up && v > -0.0025 && f.v <= -0.0025 && y < f.lo + 0.05) { f.up = false; if (sp > 0.35) this.step(h, a, b.setFromMatrixPosition(B[l + '_Toe0'].matrixWorld)); } f.y = y; f.v = v; }
    },
    update(dt) {
      let on = false; for (let i = 0; i < ND; i++) { const d = D[i]; if (d.t <= 0) { if (d.t === 0) { d.t = -1; m.makeScale(0, 0, 0); drops.setMatrixAt(i, m); on = true; } continue; } d.t = Math.max(0, d.t - dt); d.vy -= 9.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < 0) d.t = 0; const v = a.set(d.vx, d.vy, d.vz), l = v.length(); q.setFromUnitVectors(Z, v.divideScalar(l || 1)); m.compose(b.set(d.x, d.y, d.z), q, s.set(d.r, d.r, d.r * (1 + l * 0.9))); drops.setMatrixAt(i, m); if (d.t === 0) d.t = 1e-9; on = true; } drops.visible = on; if (on) drops.instanceMatrix.needsUpdate = true;
      for (const [L, o, life, size] of [[RR, rings, 0.75, 0], [PP, prints, 34, 1]]) { let any = false; for (let i = 0; i < L.length; i++) { const r = L[i]; if (r.t >= 1) continue; any = true; r.t = Math.min(1, r.t + dt / life); o.age.setX(i, size ? 1 - (1 - r.t) * r.k : r.t); q.setFromAxisAngle(a.set(0, 1, 0), size ? r.a : 0); m.compose(b.set(r.x, 0.012, r.z), q, size ? s.set(0.115, 1, 0.3) : s.set(r.s, 1, r.s)); o.setMatrixAt(i, m); } o.visible = any; if (any) { o.instanceMatrix.needsUpdate = true; o.age.needsUpdate = true; } }
    },
  };
}
