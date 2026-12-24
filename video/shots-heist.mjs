// The run is deterministic (story-film.js, seed 4). Each shot starts a set time after one of the story's marks, so small timing changes in the game never break it.
// A dolly moves at constant speed from a to b while looking from la to lb; the lens stays focused on point f.
const v = a => `G.V(${a})`, dolly = (len, a, b, la, lb, fov, f, ap = .9) => `(G, t) => { const k = t / ${len}, c = G.cam; c.position.copy(${v(a)}).lerp(${v(b)}, k); c.lookAt(${v(la)}.lerp(${v(lb)}, k)); c.fov = ${fov}; G.lens = [${ap}, c.position.distanceTo(${f ? v(f) : v(la)})]; }`;
const C = 2.32, B = 1.94;
// close on a person: which crew member, bone to look at, angle round them and distance easing from a to b
const near = (who, bone, len, a, b, up, r0, r1, fov, ap = .8, dy = .085) => `(G, t) => { const h = G.crew[${who}].h, m = h.av.b['${bone}'].matrixWorld.elements, k = t / ${len}, c = G.cam, w = window, p = G.V(m[12], m[13] + ${dy}, m[14]); if (!t || !w.NP) { w.NP = p.clone(); w.NY = h.yaw; } w.NP.lerp(p, .5); const g = w.NY + ${a} + (${b} - ${a}) * k, r = ${r0} + (${r1} - ${r0}) * k; c.position.set(w.NP.x + Math.sin(g) * r, w.NP.y + ${up} * r, w.NP.z + Math.cos(g) * r); c.lookAt(w.NP); c.fov = ${fov}; G.lens = [${ap}, r]; }`;
export const shots = [
  { name: 'title', at: 0.2, len: C, cam: dolly(C, [-6.2, 1.5, 21.4], [-4.4, 1.45, 19.2], [-1.8, 2.5, 8], [-1.2, 2.5, 8], 50, [-1, 2.5, 10], .5) },
  { name: 'face', after: ['lock', .08], len: C, cam: near(0, 'Head', C, .62, .34, .02, 1.05, .82, 30) },
  { name: 'lock', after: ['lock', .92], len: C, cam: dolly(C, [-6.35, 1.5, -12.0], [-6.75, 1.42, -11.75], [-8.0, 1.2, -10.5], [-8.0, 1.22, -10.5], 34, [-8, 1.2, -10.9]) },
  { name: 'takedown', after: ['sneak', .35], len: C, cam: dolly(C, [-6.1, 1.25, -7.0], [-6.6, 1.3, -6.6], [-8.6, 1.15, -8.1], [-8.8, 1.1, -7.9], 40, [-8.7, 1.2, -7.9], .7) },
  { name: 'vault', solo: 1, after: ['vault', .3], len: C, cam: dolly(C, [6.85, 1.62, -.42], [7.2, 1.55, -.9], [7.5, 1.35, -3.6], [7.5, 1.3, -5], 58, [7.6, 1.35, -2.4], .4) },
  { name: 'star', after: ['at star', .02], len: C, cam: `(G, t) => { const s = G.W.star.getWorldPosition(G.V()), a = .95 - t * .34, r = .62 - t * .045, c = G.cam; c.position.set(s.x + Math.sin(a) * r, s.y + .2 - t * .02, s.z + Math.cos(a) * r); c.lookAt(s); c.fov = 26; G.lens = [1.15, r]; }` },
  { name: 'smash', after: ['smash', .02], len: B, cam: dolly(2 * B, [-6.25, 1.62, 4.4], [-6.05, 1.5, 2.8], [-4.35, 1.12, 3.5], [-4.3, 1.14, 3.5], 40, [-4.5, 1.0, 3.5], .7) },
  { name: 'wren', after: ['smash', .02], len: B, cam: near(0, 'Head', B, .75, .45, .0, 1.0, .85, 30) },
  { name: 'shoot', solo: 1, after: ['fire', 2.6], len: B, hud: 1, cam: dolly(B, [-2.5, 1.62, 1.05], [-2.15, 1.6, 1.3], [-.5, 1.2, 9.4], [-.6, 1.15, 9.4], 46, [-.6, 1.1, 9.2], .35) },
  { name: 'quay', after: ['street', .75], len: B, cam: `(G, t) => { const h = G.crew[0].h.pos, c = G.cam, w = window; if (!t || !w.FL) w.FL = h.clone(); w.FL.lerp(h, .12); c.position.set(10.3 - t * .3, 1.3, 16.5); c.lookAt(w.FL.x, 1.12, w.FL.z); c.fov = 30; G.lens = [.8, c.position.distanceTo(h)]; }` },
  { name: 'boat', after: ['END', .35], len: B },
  { name: 'moth', after: ['END', .02], len: B, cam: near(1, 'Head', B, .55, .35, .02, 1.25, 1.05, 30, .22) },
];
