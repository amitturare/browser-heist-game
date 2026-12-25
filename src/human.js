// Character rig: 15 driver bones with foot-planting gait, arm/leg IK poses and ragdoll.
// avatar.js skins it with a realistic model and blends in captured motion.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Avatar } from './avatar.js';
import { Scarf, beanie } from './wear.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const rx = a => Q().setFromAxisAngle(X, a);
const eul = (x, y, z) => Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

const A = 0.7; // bind-pose arm angle away from the body
const DIR = s => V(s * Math.sin(A), -Math.cos(A), 0);
const UA = 0.285, FA = 0.25, TH = 0.41, SH = 0.41, ANKLE = 0.09;
const HANG = { L: Q().setFromAxisAngle(Z, -A), R: Q().setFromAxisAngle(Z, A) };
const HANGI = { L: HANG.L.clone().invert(), R: HANG.R.clone().invert() };

const BIND = {};
{
  BIND.hips = V(0, 0.95, 0); BIND.spine = V(0, 1.08, 0); BIND.chest = V(0, 1.25, 0); BIND.head = V(0, 1.53, 0.005);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    BIND['arm' + n] = V(s * 0.178, 1.415, 0);
    BIND['fore' + n] = BIND['arm' + n].clone().addScaledVector(DIR(s), UA);
    BIND['hand' + n] = BIND['fore' + n].clone().addScaledVector(DIR(s), FA);
    BIND['thigh' + n] = V(s * 0.095, 0.91, 0);
    BIND['shin' + n] = V(s * 0.095, 0.5, 0);
    BIND['foot' + n] = V(s * 0.095, ANKLE, 0);
  }
}
const PARENT = { spine: 'hips', chest: 'spine', head: 'chest', armL: 'chest', foreL: 'armL', handL: 'foreL', armR: 'chest', foreR: 'armR', handR: 'foreR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR' };
const NAMES = ['hips', ...Object.keys(PARENT)];

const cache = new Map();
const cached = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
// Both sidearms: a bevelled side profile, a stippled grip and real fittings. Origin is the middle of the grip, barrel along +z.
const slab = (pts, w, bevel = 0.0025) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(-Math.PI / 2); g.scale(-1, 1, 1); g.index || 0; const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } g.computeVertexNormals(); return g; };
const stipple = col => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }); m.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oP;').replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 oP;').replace('#include <color_fragment>', '#include <color_fragment>\nvec2 sv=vec2(oP.y+oP.z,oP.y-oP.z)*1100.;float sf=smoothstep(2.5,.6,length(fwidth(sv)));diffuseColor.rgb*=1.-.55*sf*smoothstep(.2,.9,max(sin(sv.x),sin(sv.y)));'); }; m.customProgramCacheKey = () => 'stipple'; return m; };
const GRIP = [[-0.022, 0.03], [0.02, 0.03], [0.013, -0.015], [0.004, -0.058], [-0.036, -0.058], [-0.03, -0.012]];
function sidearm(key, build) { return cached(key, () => { const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.castShadow = o.receiveShadow = true; g.add(o); return o; }; build(add); return g; }).clone(); }
function dartGun() {
  return sidearm('gun', add => {
    const steel = new THREE.MeshStandardMaterial({ color: 0x3a3e43, metalness: 0.92, roughness: 0.36 }), dark = new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.5, roughness: 0.5 }), brass = new THREE.MeshStandardMaterial({ color: 0xa97c38, metalness: 1, roughness: 0.3 }), hold = stipple(0x1c1a19), H = Math.PI / 2;
    add(slab(GRIP, 0.027, 0.005), hold); add(slab([[-0.03, 0.028], [0.075, 0.028], [0.08, 0.034], [0.08, 0.043], [-0.036, 0.043]], 0.021), dark);
    add(slab([[-0.04, 0.043], [0.094, 0.043], [0.094, 0.062], [0.088, 0.067], [-0.034, 0.067], [-0.04, 0.06]], 0.0235, 0.003), steel); for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.0245, 0.016, 0.0016), dark, 0, 0.055, -0.034 + i * 0.0042);
    add(new THREE.BoxGeometry(0.0248, 0.009, 0.026), dark, 0, 0.0605, 0.024); add(new THREE.CylinderGeometry(0.0062, 0.0062, 0.021, 18), brass, 0, 0.0605, 0.024, H); // chambered dart
    add(new THREE.CylinderGeometry(0.0135, 0.0135, 0.088, 28), dark, 0, 0.0545, 0.137, H); for (const z of [0.096, 0.179]) add(new THREE.CylinderGeometry(0.0139, 0.0139, 0.0035, 28), steel, 0, 0.0545, z, H); add(new THREE.CylinderGeometry(0.0052, 0.0052, 0.002, 18), new THREE.MeshBasicMaterial({ color: 0 }), 0, 0.0545, 0.1815, H);
    add(new THREE.TorusGeometry(0.0165, 0.0022, 8, 24, Math.PI * 1.15), dark, 0, 0.026, 0.037, 0, H).rotation.set(0, H, Math.PI * 0.93, 'YXZ'); add(new THREE.TorusGeometry(0.011, 0.0021, 8, 12, 1.3), steel, 0, 0.027, 0.024, 0, H).rotation.set(0, H, Math.PI * 1.3, 'YXZ');
    add(new THREE.BoxGeometry(0.004, 0.005, 0.006), dark, 0, 0.0695, 0.086); for (const x of [-0.006, 0.006]) add(new THREE.BoxGeometry(0.005, 0.006, 0.006), dark, x, 0.0695, -0.03);
  });
}
function stunner() {
  return sidearm('stun', add => {
    const body = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.55 }), trim = new THREE.MeshStandardMaterial({ color: 0xc9a21c, roughness: 0.5 }), glow = new THREE.MeshStandardMaterial({ color: 0x4fd2e8, emissive: 0x2aa7c4, emissiveIntensity: 1.2 }), hold = stipple(0x1a1c1f), H = Math.PI / 2;
    add(slab(GRIP, 0.029, 0.006), hold); add(slab([[-0.036, 0.028], [0.085, 0.028], [0.098, 0.036], [0.098, 0.066], [0.06, 0.071], [-0.028, 0.071], [-0.038, 0.06]], 0.03, 0.005), body);
    add(slab([[0.05, 0.034], [0.086, 0.034], [0.09, 0.04], [0.09, 0.063], [0.05, 0.063]], 0.0315, 0.002), trim); for (const y of [0.044, 0.057]) add(new THREE.CylinderGeometry(0.0042, 0.0042, 0.006, 14), glow, 0, y, 0.101, H);
    add(new THREE.TorusGeometry(0.0165, 0.0024, 8, 24, Math.PI * 1.15), body, 0, 0.026, 0.037).rotation.set(0, H, Math.PI * 0.93, 'YXZ'); add(new THREE.BoxGeometry(0.012, 0.0015, 0.02), glow, 0, 0.0715, -0.012);
  });
}
function dufflebag(col) { // slumped canvas duffel: rounded-box profile, sagging folds, straps, zip and end pockets
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 }), s = new THREE.MeshStandardMaterial({ color: 0x14110f, roughness: 0.75, side: THREE.DoubleSide }), z = new THREE.MeshStandardMaterial({ color: 0xa08a5a, roughness: 0.35, metalness: 0.9 });
  m.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oP;').replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 oP;').replace('#include <color_fragment>', '#include <color_fragment>\nvec2 wv=vec2(oP.x,atan(oP.y,oP.z)*.11)*900.;float fw=smoothstep(3.,.6,length(fwidth(wv)));diffuseColor.rgb*=.82+.18*mix(.5,.5+.5*sin(wv.x)*sin(wv.y),fw)+.14*sin(oP.x*31.+sin(oP.y*40.)*2.);'); };
  const sk = (a, l, grow = 0) => { const p = []; const N = 40, R = 36, idx = []; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 9)), 0.33); for (let k = 0; k <= R; k++) { const t = k / R * Math.PI * 2, c = Math.cos(t), n = Math.sin(t), q = Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(n), 3.2), -1 / 3.2); const fold = 1 + 0.035 * Math.sin(u * 13 + n * 3) * (1 - n) * 0.6 - (n > 0 ? 0.1 * n * (1 - u * u) : 0); p.push(u * l, n * q * e * a * 0.95 * fold + grow * n, c * q * e * a * 0.8 * fold + grow * c); if (i < N && k < R) { const o = i * (R + 1) + k; idx.push(o, o + R + 1, o + 1, o + 1, o + R + 1, o + R + 2); } } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(idx); o.computeVertexNormals(); return o; };
  const add = (geo, mat, x = 0, y = 0, zz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, zz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  m.side = THREE.DoubleSide; add(sk(0.105, 0.225), m); for (const x of [-0.105, 0.105]) add(new THREE.BoxGeometry(0.026, 0.2, 0.172), s, x, -0.004, 0).geometry = strapLoop(0.1, 0.013);
  add(new THREE.BoxGeometry(0.33, 0.004, 0.012), s, 0, 0.09, 0); add(new THREE.BoxGeometry(0.014, 0.007, 0.022), z, 0.14, 0.094, 0);
  for (const zz of [-0.03, 0.03]) { const h = add(new THREE.TorusGeometry(0.075, 0.007, 6, 20, Math.PI), s, 0, 0.085, zz); h.scale.y = 0.75; h.rotation.x = zz * 14; }
  return g;
}
function strapLoop(a, w) { const p = [], idx = [], R = 40; for (let k = 0; k <= R; k++) { const t = k / R * Math.PI * 2, c = Math.cos(t), n = Math.sin(t), q = Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(n), 3.2), -1 / 3.2), f = n > 0 ? 1 - 0.07 * n : 1; for (const x of [-w, w]) p.push(x, n * q * a * 1.04 * f, c * q * a * 0.88); if (k < R) { const o = k * 2; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(idx); o.computeVertexNormals(); return o; }

export const LOOKS = { wren: { bag: 0x5b2f22, scarf: [0x0f5a5c, 0xe3d3ae] }, moth: { bag: 0x39422f, hat: [0x3b4352, 0xc08a35] }, guardA: {}, guardB: {}, staffA: {}, staffB: {}, passer: {}, officer: {}, cA: {}, cB: {}, cC: {}, cD: {} };

const IDQ = new THREE.Quaternion();
// ---------- the character ----------
export class Human {
  constructor(lookId, { gun = null, bag = false } = {}) {
    const s = this.spec = LOOKS[lookId]; this.look0 = lookId;
    this.root = new THREE.Group(); 
    this.b = {}; this.t = {};
    for (const n of NAMES) {
      const b = this.b[n] = new THREE.Bone(); b.name = n; this.t[n] = Q();
      const p = PARENT[n]; b.position.copy(BIND[n]); if (p) { b.position.sub(BIND[p]); this.b[p].add(b); } else this.root.add(b);
    }
    this.av = new Avatar(lookId, this, BIND, DIR); this.scale = this.av.S; this.root.scale.setScalar(this.scale); this.root.add(this.av.group);
    this.expr = { blink: 0, fear: 0, anger: 0, mouth: 0, dart: 0 };
    if (gun) {
      this.gun = gun === 'dart' ? dartGun() : stunner();
      this.gun.position.copy(this.av.hold); this.gun.quaternion.copy(HANGI.R).multiply(rx(Math.PI / 2)); this.av.grip.add(this.gun);
    }
    if (bag) { this.bag = dufflebag(s.bag); const at = this.av.strap(new THREE.MeshStandardMaterial({ color: 0x1b1613, roughness: 0.8, side: THREE.DoubleSide })), hold = new THREE.Group(); hold.scale.setScalar(100); hold.position.set(2, at.y - 7, at.z - 7); this.av.back.add(hold); this.bag.rotation.set(0.1, 0, -0.5); hold.add(this.bag); this.bagT = 0; }
    if (s.hat) beanie(this.av, ...s.hat); if (s.scarf) this.scarf = new Scarf(this, ...s.scarf);
    // animation state
    this.vel = V(); this.phase = Math.random(); this.pose = 'idle'; this.crouch = 0; this.crouchT = 0; this.aim = 0; this.aimT = 0; this.aimPitch = 0;
    this.lookYaw = 0; this.lookPitch = 0; this.lookYawT = 0; this.lookPitchT = 0; this.time = Math.random() * 99; this.recoil = 0; this.hipY = 0.95; this.move = 0; this.mood = 'calm'; this.poseT = 0; this.flinch = 0; this.moveDir = V(); this.blink = 2;
    this.ragdoll = null; this.onStep = null; this.lastFoot = 0;
  }
  get pos() { return this.root.position; }
  get yaw() { return this.root.rotation.y; }
  set yaw(v) { this.root.rotation.y = v; }
  setPose(p) { if (p !== this.pose) { this.pose = p; this.poseT = 0; } }

  limb(root, target, pole, l1, l2, sign) { // analytic two-bone IK in the parent's space -> joint frames
    const u = target.clone().sub(root), d = clamp(u.length(), 0.08, l1 + l2 - 0.004); u.normalize();
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
    const p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
    const mid = root.clone().addScaledVector(u, a).addScaledVector(p, h), end = root.clone().addScaledVector(u, d);
    const n = u.clone().cross(p).multiplyScalar(sign).normalize();
    const basis = dir => { const y = dir.clone().negate(), z = n.clone().cross(y); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(n, y, z)); };
    return [basis(mid.clone().sub(root).normalize()), basis(end.clone().sub(mid).normalize())];
  }
  arm(s, Ra, Rf, Rh = Rf) { const h = HANG[s], hi = HANGI[s]; this.t['arm' + s].copy(Ra).multiply(h); this.t['fore' + s].copy(hi).multiply(Ra.clone().invert()).multiply(Rf).multiply(h); this.t['hand' + s].copy(hi).multiply(Rf.clone().invert()).multiply(Rh).multiply(h); }
  armTo(s, x, y, z, pole, Rh) { const q = s === 'L' ? 1 : -1, sh = BIND['arm' + s].clone().sub(BIND.chest), [a, f] = this.limb(sh, V(x * q, y, z), pole || V(q * 0.45, -0.7, -0.5), UA, FA, 1); this.arm(s, a, f, Rh || f); }
  armAng(s, fwd, out, bend, twist = 0) { const q = s === 'L' ? 1 : -1, a = eul(-fwd, twist * q, out * q); this.arm(s, a, a.clone().multiply(rx(-bend)), a.clone().multiply(rx(-bend - 0.1))); }

  update(dt) {
    if (this.ragdoll) { this.muscles(dt); this.poseFromRagdoll(); if (!this.hide) this.av.sync(dt); this.scarf?.update(dt); return; }
    const T = this.t, k = 1 - Math.exp(-dt * 11), kl = 1 - Math.exp(-dt * 26); this.time += dt; this.poseT += dt; const t = this.time;
    this.crouch0 = (this.crouch0 || 0) + (this.crouchT - (this.crouch0 || 0)) * k; this.crouch += (this.crouch0 - this.crouch) * (1 - Math.exp(-dt * 16)); this.aim += (this.aimT - this.aim) * (1 - Math.exp(-dt * 14)); this.recoil *= Math.exp(-dt * 9); this.flinch *= Math.exp(-dt * 6);
    this.lookYaw += (clamp(this.lookYawT, -1.15, 1.15) - this.lookYaw) * (1 - Math.exp(-dt * 7)); this.lookPitch += (clamp(this.lookPitchT, -0.6, 0.6) - this.lookPitch) * k;
    const lv = this.vel.clone().applyAxisAngle(Y, -this.yaw).divideScalar(this.scale), sp = Math.hypot(lv.x, lv.z);
    this.move += (Math.min(sp / 1.2, 1) - this.move) * k; if (sp > 0.05) this.moveDir.lerp(lv.clone().setY(0).normalize(), k);
    const run = clamp((sp - 2.2) / 2.4, 0, 1), m = this.move, c = this.crouch;
    // gait: stance foot travels exactly -velocity, so feet never skate
    const duty = lerp(0.62, 0.36, run), stride = lerp(0.62, 1.05, clamp(sp / 5, 0, 1)) * lerp(1, 0.75, c);
    const rate = sp > 0.05 ? sp * duty / (stride * lerp(1, 0.75, run)) : 0; this.phase = (this.phase + rate * dt) % 1;
    const span = sp > 0.05 ? sp * duty / Math.max(rate, 0.01) : 0;
    const kneel = this.pose === 'kneel' || this.pose === 'cling' ? 1 : 0;
    const bob = Math.sin(this.phase * Math.PI * 4 + (run > 0.5 ? 0.6 : 2.4)) * lerp(0.014, 0.04, run) * m, breath = Math.sin(t * 1.7);
    const scoot = this.pose === 'scoot', seat = this.pose === 'drive' || this.pose === 'ride' || scoot ? 1 : 0; const hang = this.pose === 'hang' ? 1 : 0, fly = this.fly = lerp(this.fly || 0, this.flyT || 0, 1 - Math.exp(-dt * 7)); /* flat on a boot lid, holding on; fly: how weightless */ let hipY = hang ? (0.13 + 0.09 * fly) / this.scale : scoot ? 0.79 / this.scale : seat ? 0.31 / this.scale + (this.seatY || 0) : kneel ? 0.5 : 0.945 - 0.02 * m - 0.03 * run - c * 0.27 + bob + (this.pose === 'cower' ? -0.42 : 0) + breath * 0.002;
    this.hipY += (hipY - this.hipY) * (1 - Math.exp(-dt * 18));
    const sway = Math.sin(this.phase * Math.PI * 2) * 0.022 * m * (1 - run), idleShift = (1 - m) * Math.sin(t * 0.45) * 0.018;
    this.b.hips.position.set(sway + idleShift, this.hipY, -c * 0.05);
    const pelvisYaw = Math.sin(this.phase * Math.PI * 2) * lerp(0.07, 0.16, run) * m * (this.moveDir.z >= 0 ? 1 : -1);
    const cower = this.pose === 'cower' ? 1 : 0;
    const lean = lerp(0.02, 0.2, run) * m * this.moveDir.z + c * 0.3 + cower * 0.55 + this.flinch * 0.4;
    T.hips.copy(hang ? eul(1.34 - 0.30 * fly + Math.sin(t * 9) * 0.03, Math.sin(t * 2.6) * 0.08 + (this.g?.[1] || 0) * 3, Math.sin(t * 3.7) * 0.07) : eul(scoot ? 0.05 : seat ? -0.40 : this.pose === 'cling' ? 0.30 : lean * 0.45, pelvisYaw, -this.moveDir.x * 0.06 * m + idleShift * 1.5));
    const aimYaw = this.aim * 0.32; // bladed stance
    T.spine.copy(eul(lean * 0.3 + breath * 0.006 - this.aimPitch * this.aim * 0.25, -pelvisYaw * 0.9 + aimYaw * 0.5, -idleShift * 1.2));
    T.chest.copy(eul(lean * 0.25 + breath * 0.012 - this.aimPitch * this.aim * 0.25, -pelvisYaw * 1.1 + aimYaw * 0.5 + this.lookYaw * 0.18, 0));
    // legs
    const hipQi = T.hips.clone().invert();
    for (const [s, q, o] of [['L', 1, 0], ['R', -1, 0.5]]) {
      const ph = (this.phase + o) % 1, st = ph < duty; let fz, lift = 0, toe = 0;
      if (st) { const u = ph / duty; fz = 0.5 - u; toe = u > 0.72 ? (u - 0.72) * 2.2 : u < 0.14 ? (u - 0.14) * 2 : 0; }
      else { const u = (ph - duty) / (1 - duty), e = u * u * (3 - 2 * u); fz = -0.5 + e; lift = Math.sin(u * Math.PI) * lerp(0.07, 0.24, run); toe = lerp(0.6 + run * 0.5, -0.28, e); }
      const wide = 0.095 + (1 - m) * 0.025 + c * 0.05 + this.aim * 0.03, stag = (1 - m) * (this.aim * 0.13 + c * 0.14 + 0.02) * q;
      let ft = V(q * wide + this.moveDir.x * fz * span * m, ANKLE + lift * m + Math.max(toe, 0) * 0.07 * m, stag + this.moveDir.z * fz * span * m);
      let pitch = toe * m, pole = V(q * (0.12 + c * 0.3), 0, 1);
      if (kneel) { ft = V(q * 0.13, 0.1, -0.4); pitch = 1.35; pole = V(q * 0.15, -0.6, 1); }
      if (seat) { ft = V(q * 0.10, (this.pose === 'drive' && q < 0 ? 0.33 : 0.32), 0.70); pitch = -0.55; pole = V(q * 0.25, 1, 0.35); if (scoot) { ft = V(q * 0.13, 0.36, 0.36); pitch = 0; pole = V(q * 0.3, 0.5, 1); } } const rel = ft.sub(this.b.hips.position).applyQuaternion(hipQi), hj = BIND['thigh' + s].clone().sub(BIND.hips);
      if (hang) { const kick = Math.sin(t * (6 + 3 * fly) + q * 1.4), side = Math.sin(t * 2.6) * 0.10 - (this.g?.[1] || 0) * 2.5; ft = V(q * (0.13 + 0.05 * fly) + side, 0.10 + 0.07 * kick + fly * (0.42 + 0.20 * kick), -0.74 + 0.05 * Math.cos(t * 7 + q)); pitch = 1.45; pole = V(q * 0.5, -1, 0.1); rel.copy(ft.sub(this.b.hips.position).applyQuaternion(hipQi)); }
      const [a, b] = this.limb(hj, rel, pole.applyQuaternion(hipQi), TH, SH, -1);
      T['thigh' + s].copy(a); T['shin' + s].copy(a.clone().invert().multiply(b));
      T['foot' + s].copy(b.clone().invert().multiply(hipQi).multiply(eul(pitch, q * (0.13 * (1 - run)), 0)));
      if (st !== this['st' + s]) { this['st' + s] = st; if (st && sp > 0.4 && this.onStep && (this.hide || this.av.wLeg < 0.5)) this.onStep(sp, c); }
    }
    // arms: relaxed counter-swing, then pose overrides
    const sw = Math.sin(this.phase * Math.PI * 2 + 0.5) * m * (this.moveDir.z >= -0.2 ? 1 : -1);
    const amp = lerp(0.34, 0.95, run), bend = lerp(0.16, 1.45, run) + c * 0.7;
    this.armAng('L', -sw * amp + 0.03 + c * 0.35, 0.1 + 0.05 * run, bend + Math.max(-sw, 0) * 0.35 + 0.03 * breath);
    this.armAng('R', sw * amp + 0.03 + c * 0.35, 0.1 + 0.05 * run, bend + Math.max(sw, 0) * 0.35 + 0.03 * breath);
    let hx = this.lookPitch, hz = 0, hy = this.lookYaw * 0.82, brow = 0, browUp = 0, mouth = 0;
    const P = this.pose, pt = this.poseT, trem = Math.sin(t * 31) * 0.006 + Math.sin(t * 23) * 0.005;
    if (P === 'interact') { const w = Math.sin(t * 9) * 0.02; this.armTo('L', 0.1, 0.0 + w, 0.4); this.armTo('R', 0.07 + Math.sin(t * 6) * 0.03, 0.02 - w, 0.42); hx = 0.32; T.chest.multiply(rx(0.15)); }
    if (P === 'loot') { const a = (t * 2.1) % 1, r = Math.sin(a * Math.PI), a2 = (a + 0.5) % 1, r2 = Math.sin(a2 * Math.PI); T.spine.multiply(rx(0.22)); T.chest.multiply(rx(0.16)); this.armTo('R', 0.12, -0.12 + 0.04 * r, 0.22 + 0.3 * r); this.armTo('L', 0.1, -0.12 + 0.04 * r2, 0.22 + 0.3 * r2); hx = 0.45; hy += Math.sin(t * 1.1) * 0.15; }
    if (P === 'smash') { const u = clamp(pt / 0.42, 0, 1), up = u < 0.45 ? u / 0.45 : 1 - (u - 0.45) / 0.2; const e = clamp(up, 0, 1); this.armTo('R', 0.12, lerp(-0.1, 0.42, e), lerp(0.5, 0.08, e)); this.armTo('L', 0.2, 0.18, 0.2); T.chest.multiply(eul(lerp(0.4, -0.2, e), lerp(0.25, -0.3, e), 0)); }
    if (P === 'takedown') { const u = clamp(pt / 0.5, 0, 1); this.armTo('R', lerp(0.2, -0.08, u), 0.24, lerp(0.5, 0.34, u)); this.armTo('L', lerp(0.2, 0.02, u), 0.2, lerp(0.5, 0.3, u)); T.chest.multiply(eul(0.1 - u * 0.3, 0.3 * u, 0)); }
    if (P === 'handsup' || P === 'kneel') { this.armTo('L', 0.33, 0.42 + trem, 0.1 + trem, V(1, -0.5, 0)); this.armTo('R', 0.33, 0.43 - trem, 0.1, V(-1, -0.5, 0)); hx = 0.1 + trem * 3; browUp = 1; mouth = 0.35; }
    if (P === 'tied') { this.armTo('L', -0.02, -0.22, -0.19, V(1, 0, -1)); this.armTo('R', -0.02, -0.22, -0.19, V(-1, 0, -1)); hx = 0.35; browUp = 0.7; }
    if (P === 'cower') { this.armTo('L', 0.09, 0.3 + trem, 0.17, V(1, -0.2, 0.4)); this.armTo('R', 0.09, 0.31 - trem, 0.16, V(-1, -0.2, 0.4)); hx = 0.55; browUp = 1; mouth = 0.5; }
    if (P === 'panic') { this.armAng('L', 0.9 - sw * 0.6, 0.5, 1.7); this.armAng('R', 0.9 + sw * 0.6, 0.5, 1.7); browUp = 1; mouth = 1; }
    if (P === 'phone') { this.armTo('L', 0.05, 0.24 + trem * 0.4, 0.34, V(0.6, -1, 0)); this.armTo('R', 0.02, 0.23, 0.33, V(-0.6, -1, 0)); browUp = 0.8; }
    if (P === 'radio') { this.armTo('L', 0.09, 0.235, 0.14, V(0.8, -0.8, 0.2)); hz = 0.14; hy += 0.18; mouth = 0.3 * Math.abs(Math.sin(t * 9)); }
    if (P === 'suspicious') { this.armTo('L', 0.07, 0.34, 0.16, V(1, -0.1, 0.4)); hz = 0.08; hx = 0.05; brow = 0.6; T.chest.multiply(rx(0.08)); }
    if (P === 'hipsHands') { this.armTo('L', 0.19, -0.24, 0.07, V(1, 0, -0.5)); this.armTo('R', 0.19, -0.24, 0.07, V(-1, 0, -0.5)); T.chest.multiply(rx(-0.04)); }
    if (P === 'thumbs') { this.armTo('L', 0.13, -0.16, 0.12, V(1, 0, -0.6)); this.armTo('R', 0.13, -0.17, 0.12, V(-1, 0, -0.6)); }
    if (P === 'polish') { this.armTo('L', 0.06, -0.08, 0.32); this.armTo('R', 0.04 + Math.sin(t * 5) * 0.05, -0.06 + Math.cos(t * 5) * 0.02, 0.36); hx = 0.5; T.chest.multiply(rx(0.12)); }
    if (P === 'carry') { this.armTo('L', 0.08, -0.22, 0.3); this.armTo('R', 0.08, -0.22, 0.3); T.spine.multiply(rx(0.35)); T.chest.multiply(rx(0.2)); hx = -0.2; }
    if (P === 'steer') { const w = Math.sin(t * 0.8) * 0.035; this.armTo('L', 0.15, -0.2 + w, 0.33, V(0.8, -1, -0.3)); this.armTo('R', 0.15, -0.2 - w, 0.33, V(-0.8, -1, -0.3)); T.chest.multiply(rx(0.05)); }
    if (seat) { const s = this.steer || 0, g = this.g || [0, 0]; const jl = Math.sin(t * 17) * Math.sin(t * 5.3) * (this.rough || 0); T.spine.copy(eul(0.10 - clamp(g[0] * 0.011, -0.2, 0.2) + jl, 0, g[1] * 2.6)); T.chest.copy(eul(0.14 - clamp(g[0] * 0.011, -0.2, 0.2) + breath * 0.012 - jl, this.lookYaw * 0.28, g[1] * 2.8)); hx = 0.12 + this.lookPitch - clamp(g[0] * 0.010, -0.16, 0.16) + jl; hz = -g[1] * 2.2;
      if (scoot) { T.spine.copy(eul(0.12, 0, 0)); T.chest.copy(eul(0.16, this.lookYaw * 0.4, 0)); this.armTo('L', 0.27, -0.17, 0.40, V(0.8, -1, -0.2)); if (this.wave) this.armTo('R', 0.24, 0.42 + Math.sin(t * 13) * 0.05, 0.20 + Math.sin(t * 13) * 0.09, V(-1, -0.4, 0)); else this.armTo('R', 0.27, -0.17, 0.40, V(-0.8, -1, -0.2)); mouth = this.wave ? 0.5 + 0.5 * Math.sin(t * 15) : mouth; brow = 1; }
      else if (P === 'drive') { const a = s * 2.2, w = (k, r) => V(k * r * Math.cos(a), 0.055 + k * r * Math.sin(a) * -1, 0.44); const l = w(0.17, 1), rr = w(0.17, -1); this.armTo('L', l.x, l.y, l.z, V(0.7, -1, -0.2)); this.armTo('R', 0.17 * Math.cos(a), rr.y, rr.z, V(-0.7, -1, -0.2)); }
      else { this.armTo('R', 0.36, -0.02, 0.24, V(-1, -0.5, -0.4)); this.armTo('L', 0.13, -0.27, 0.26 + Math.sin(t * 0.7) * 0.02, V(0.6, -1, -0.4)); }
      if (!scoot && fly > 0.01) { hx -= 0.16 * fly; browUp = fly; mouth = Math.max(mouth, fly * (0.75 + 0.25 * Math.sin(t * 11 + s))); T.chest.multiply(rx(-0.12 * fly)); if (P === 'ride') for (const [n, q] of [['L', 1], ['R', -1]]) { const old = ['arm', 'fore', 'hand'].map(k => T[k + n].clone()); this.armTo(n, 0.27 + 0.04 * Math.sin(t * 9 + q), 0.44 + 0.04 * Math.sin(t * 8 + q * 2), 0.12, V(q, -0.2, -0.2)); ['arm', 'fore', 'hand'].forEach((k, i) => T[k + n].copy(old[i].slerp(T[k + n], fly))); } } }
    if (hang) { const w = this.wave ? 1 : 0; T.spine.copy(eul(-0.30 + 0.16 * fly, 0, 0)); T.chest.copy(eul(-0.34, this.lookYaw * 0.3, 0)); this.armTo('L', 0.24, 0.20 - 0.17 * fly + trem, 0.45 + 0.05 * fly, V(1, -0.2, 0)); if (w) this.armTo('R', 0.30, 0.44 + Math.sin(t * 12) * 0.05, 0.10 + Math.sin(t * 12) * 0.06, V(-1, 0, -0.3)); else this.armTo('R', 0.24, 0.20 - 0.17 * fly - trem, 0.45 + 0.05 * fly, V(-1, -0.2, 0)); hx = -0.62 + this.lookPitch; browUp = 1; mouth = Math.max(w ? 0.5 + 0.5 * Math.sin(t * 14) : 0.2, fly); }
    if (P === 'cling') { const g = this.g || [0, 0], w = this.wave ? 1 : 0; T.spine.copy(eul(0.34, 0, g[1] * 2.5)); T.chest.copy(eul(0.30, this.lookYaw * 0.3, g[1] * 2.5)); this.armTo('L', 0.23, -0.16 + trem, 0.44, V(1, -0.7, 0)); if (w) this.armTo('R', 0.26, 0.40 + Math.sin(t * 12) * 0.05, 0.22, V(-1, -0.4, 0)); else this.armTo('R', 0.23, -0.16 - trem, 0.44, V(-1, -0.7, 0)); hx = -0.42 + this.lookPitch; browUp = 1; mouth = w ? 0.5 + 0.5 * Math.sin(t * 14) : 0.25; }
    if (this.aim > 0.02) { // both hands on the grip, sight line follows pitch
      const p = this.aimPitch * 0.55, rc = this.recoil, saveA = ['armL', 'foreL', 'handL', 'armR', 'foreR', 'handR'].map(n => T[n].clone());
      const at = (x, y, z) => V(x, y, z).sub(V(0, 0.17, 0)).applyAxisAngle(X, -p).applyAxisAngle(Y, -aimYaw).add(V(0, 0.17, 0));
      const g = at(-0.03, 0.245 + rc * 0.07, 0.43 - rc * 0.09), hq = eul(-Math.PI / 2 - p - rc * 0.5, -aimYaw, 0);
      const hqr = Q().setFromAxisAngle(Y, -aimYaw).multiply(rx(-Math.PI / 2 - p - rc * 0.45));
      this.armTo('R', -g.x, g.y, g.z, V(-0.7, -1, 0), hqr); const l = at(0.0, 0.225 + rc * 0.06, 0.41 - rc * 0.09); this.armTo('L', l.x, l.y, l.z, V(0.7, -1, 0), hqr.clone().multiply(eul(0, 0, 0.5)));
      ['armL', 'foreL', 'handL', 'armR', 'foreR', 'handR'].forEach((n, i) => T[n].copy(saveA[i].slerp(T[n], this.aim)));
      hx = lerp(hx, -this.aimPitch * 0.4, this.aim); hz = 0.07 * this.aim; hy = lerp(hy, -aimYaw * 0.4 + this.lookYaw * 0.4, this.aim); brow = Math.max(brow, this.aim);
    }
    T.head.copy(eul(hx - lean * 0.75, hy, hz));
    for (const n of NAMES) this.b[n].quaternion.slerp(T[n], n.startsWith('thigh') || n.startsWith('shin') || n.startsWith('foot') ? kl : P === 'smash' || P === 'takedown' ? 1 - Math.exp(-dt * 24) : k);
    if (this.talk > 0) { this.talk -= dt; mouth = Math.max(mouth, 0.18 + 0.62 * Math.abs(Math.sin(t * 10.7) * Math.sin(t * 4.3 + 1))); } if (this.mood === 'angry') { brow = 1; mouth = Math.max(mouth, 0.25); } if (this.mood === 'afraid') browUp = 1;
    // face
    this.blink -= dt; if (this.blink < -0.16) this.blink = 1.4 + Math.random() * 4; const E = this.expr, kf = 1 - Math.exp(-dt * 10); E.blink = this.blink < 0 ? Math.sin(clamp(-this.blink / 0.16, 0, 1) * Math.PI) : 0; E.fear += (browUp - E.fear) * kf; E.anger += (brow - E.anger) * kf; E.mouth += (mouth - E.mouth) * kf; E.dart += ((Math.sin(t * 0.9) + Math.sin(t * 2.3 + 1) > 1.1 ? 0.14 : 0) - E.dart) * (1 - Math.exp(-dt * 25));
    if (!this.hide) this.av.sync(dt); this.scarf?.update(dt);
    if (this.bag) { this.bagT += (sp * 0.03 - this.bagT) * k; this.bag.rotation.x = 0.1 + Math.sin(this.phase * Math.PI * 4) * 0.08 * m - this.bagT; this.bag.position.y = Math.sin(this.phase * Math.PI * 4 + 1) * 0.012 * m; }
  }
  setBagFill(f) { if (this.bag) { const s = 0.72 + f * 0.5; this.bag.scale.set(0.9 + f * 0.25, s, s); } }

  goRagdoll(world, groups, impulse, hitBone = 'chest') {
    if (this.ragdoll) return; this.root.updateMatrixWorld(true);
    const S = this.scale, R = { bodies: {}, joints: [] }, wp = V(), wq = Q();
    const cap = (n, a, b, r) => {
      const d = b.clone().sub(a), l = d.length(), mid = a.clone().add(b).multiplyScalar(0.5 * S), q = Q().setFromUnitVectors(Y, d.normalize());
      this.b[n].getWorldPosition(wp); this.b[n].getWorldQuaternion(wq);
      const rb = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(wp.x, wp.y, wp.z).setRotation(wq).setLinvel(this.vel.x, 0, this.vel.z).setAngularDamping(3.2).setLinearDamping(0.25).setCcdEnabled(n === 'hips' || n === 'chest'));
      world.createCollider(RAPIER.ColliderDesc.capsule(Math.max(l / 2 - r * 0.3, 0.02) * S, r * S).setTranslation(mid.x, mid.y, mid.z).setRotation(q).setDensity(900).setFriction(0.9).setRestitution(0.05).setCollisionGroups(groups), rb);
      R.bodies[n] = rb; return rb;
    };
    cap('hips', V(-0.05, 0.02, 0), V(0.05, 0.02, 0), 0.1); cap('chest', V(0, -0.06, 0), V(0, 0.12, 0), 0.125); cap('head', V(0, 0.07, 0), V(0, 0.16, 0), 0.078);
    for (const [s, q] of [['L', 1], ['R', -1]]) { const D = DIR(q); cap('arm' + s, V(), D.clone().multiplyScalar(UA), 0.043); cap('fore' + s, V(), D.clone().multiplyScalar(FA + 0.09), 0.034); cap('thigh' + s, V(), V(0, -TH, 0), 0.066); cap('shin' + s, V(), V(0, -SH - 0.03, 0.01), 0.048); }
    const ball = (p, c, at) => R.joints.push(world.createImpulseJoint(RAPIER.JointData.spherical(at.clone().sub(BIND[p]).multiplyScalar(S), at.clone().sub(BIND[c]).multiplyScalar(S)), R.bodies[p], R.bodies[c], true));
    ball('hips', 'chest', V(0, 1.13, 0)); ball('chest', 'head', BIND.head);
    for (const s of ['L', 'R']) {
      ball('chest', 'arm' + s, BIND['arm' + s]); ball('hips', 'thigh' + s, BIND['thigh' + s]);
      for (const [p, c, ax, lo, hi] of [['thigh' + s, 'shin' + s, X.clone(), 0, 2.2], ['arm' + s, 'fore' + s, X.clone().applyQuaternion(HANGI[s]), -2.3, 0]]) { const j = world.createImpulseJoint(RAPIER.JointData.revolute(BIND[c].clone().sub(BIND[p]).multiplyScalar(S), V(), ax), R.bodies[p], R.bodies[c], true); j.setLimits(lo, hi); R.joints.push(j); }
    }
    if (impulse) { R.bodies[hitBone].applyImpulse(impulse, true); R.bodies.hips.applyImpulse(impulse.clone().multiplyScalar(0.35), true); }
    for (const [p, c, k] of [['hips', 'chest', 1], ['chest', 'head', 1], ...['L', 'R'].flatMap(s => [['chest', 'arm' + s, 0.35], ['arm' + s, 'fore' + s, 0.4], ['hips', 'thigh' + s, 0.8], ['thigh' + s, 'shin' + s, 0.8]])]) { const q = n => { const r = R.bodies[n].rotation(); return Q().set(r.x, r.y, r.z, r.w); }; (R.muscles ||= []).push({ p: R.bodies[p], c: R.bodies[c], k, from: q(p).invert().multiply(q(c)) }); } R.t = 0;
    this.ragdoll = R; for (const m of this.av.skins) m.frustumCulled = false;
    if (this.gun) this.gun.visible = false;
  }
  // fading muscle tone: joints resist folding, so a body buckles and slumps instead of crumpling
  muscles(dt) {
    const R = this.ragdoll; R.t += dt; if (R.bodies.hips.isSleeping()) return; const tone = 0.1 + 0.4 * Math.exp(-R.t * 1.5), q = (b, o) => { const r = b.rotation(); return o.set(r.x, r.y, r.z, r.w); }, qp = Q(), qc = Q(), e = Q(), rest = Q();
    for (const m of R.muscles) { q(m.p, qp); q(m.c, qc); e.copy(qp).multiply(rest.copy(m.from).slerp(IDQ, Math.min(1, R.t * 1.2))).multiply(qc.invert()); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); const wp = m.p.angvel(), wc = m.c.angvel(), g = tone * m.k * 0.5, I = Math.min(m.p.mass(), m.c.mass()) * 0.012, f = 14; const t = { x: I * g * (e.x * f - (wc.x - wp.x)), y: I * g * (e.y * f - (wc.y - wp.y)), z: I * g * (e.z * f - (wc.z - wp.z)) }; m.c.applyTorqueImpulse(t, false); m.p.applyTorqueImpulse({ x: -t.x, y: -t.y, z: -t.z }, false); }
  }
  poseFromRagdoll() {
    const B = this.ragdoll.bodies, rootQi = this.root.quaternion.clone().invert(), world = {};
    const h = B.hips.translation(), S = this.scale;
    this.b.hips.position.copy(V(h.x, h.y, h.z).sub(this.root.position).applyQuaternion(rootQi).divideScalar(S));
    for (const n of NAMES) {
      const b = B[n]; let w;
      const pq = PARENT[n] ? world[PARENT[n]] : this.root.quaternion;
      if (b) { const r = b.rotation(); w = Q().set(r.x, r.y, r.z, r.w); }
      else if (n === 'spine') { const r = B.chest.rotation(); w = world.hips.clone().slerp(Q().set(r.x, r.y, r.z, r.w), 0.5); }
      else if (n.startsWith('foot')) w = pq.clone().multiply(rx(0.55)); else w = pq.clone().multiply(this.b[n].quaternion);
      world[n] = w; this.b[n].quaternion.copy(pq.clone().invert().multiply(w));
    }
  }
}
