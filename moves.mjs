// Movement audit through real keys: node moves.mjs <outdir> [names] [nopics]. Per move: foot slide while planted (cm/s), pose pops (deg/frame² of the worst bone), feet below ground.
import { open } from './shot.mjs'; import { writeFileSync } from 'fs'; import { execFileSync } from 'child_process';
const [, , out, only, nopics] = process.argv, { b, g, errs } = await open(); await g.click('#go');
await g.evaluate(() => { const G = __g; G.manual(); window.key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })); G.npcs.forEach((n, i) => { n.h.pos.set(-15, 0, -20 + i); n.route = [[-15, -20 + i, 0, 99]]; n.path = null; n.aware = 0; }); G.crew[1].hold = true; G.crew[1].h.pos.set(14, 0, 13); G.crew[1].rb.setTranslation({ x: 14, y: .84, z: 13 }, true); document.getElementById('hud').style.opacity = 0; });
// [frame, key, down] lists; yaw changes as [frame, 'yaw', value]
const M = {
  start_walk_stop: [130, [[10, 'KeyW', 1], [85, 'KeyW', 0]]],
  run_stop: [150, [[5, 'ShiftLeft', 1], [5, 'KeyW', 1], [80, 'KeyW', 0], [80, 'ShiftLeft', 0]]],
  walk_to_run: [150, [[5, 'KeyW', 1], [50, 'ShiftLeft', 1], [100, 'ShiftLeft', 0], [130, 'KeyW', 0]]],
  about_turn: [150, [[5, 'KeyW', 1], [60, 'KeyW', 0], [60, 'KeyS', 1], [120, 'KeyS', 0]]],
  run_about: [160, [[5, 'KeyW', 1], [5, 'ShiftLeft', 1], [70, 'KeyW', 0], [70, 'KeyS', 1], [130, 'KeyS', 0], [130, 'ShiftLeft', 0]]],
  corner: [150, [[5, 'KeyW', 1], [55, 'KeyA', 1], [55, 'KeyW', 0], [100, 'KeyW', 1], [100, 'KeyA', 0], [140, 'KeyW', 0]]],
  crouch_walk: [170, [[5, 'KeyC', 1], [6, 'KeyC', 0], [35, 'KeyW', 1], [110, 'KeyW', 0], [135, 'KeyC', 1], [136, 'KeyC', 0]]],
  aim_strafe: [170, [[5, 'aim', 1], [35, 'KeyA', 1], [80, 'KeyA', 0], [80, 'KeyS', 1], [120, 'KeyS', 0], [120, 'KeyW', 1], [150, 'KeyW', 0], [155, 'aim', 0]]],
  look_turn: [150, [[10, 'yaw', 1.6], [60, 'yaw', 3.1], [100, 'yaw', -1]]],
};
for (const [n, [len, ev]] of Object.entries(M)) { if (only && only !== 'all' && !only.split(',').includes(n)) continue;
  await g.evaluate(() => { const G = __g, c = G.me(); c.h.pos.set(-13, 0, 13.4); c.h.vel.set(0, 0, 0); c.h.yaw = 1.57; c.h.crouchT = 0; G.input.yaw = 1.57; G.input.pitch = 0; c.rb.setTranslation({ x: -13, y: .84, z: 13.4 }, true); for (let i = 0; i < 60; i++) G.step(1 / 60); window.R = { prev: {}, pv: {}, slide: [], pop: [], low: 0, p0: null }; });
  let k = 0; for (let f = 0; f < len; f++) {
    await g.evaluate((f, ev) => { const G = __g, h = G.me().h, w = G.V(); for (const [t, c, v] of ev) if (t === f) { if (c === 'yaw') { window.yawT = v; } else if (c === 'aim') G.input.aim = !!v; else key(c, v); } if (window.yawT !== undefined && ev.some(e => e[1] === 'yaw')) G.input.yaw += (yawT - G.input.yaw) * .12; G.step(1 / 60); h.root.updateMatrixWorld(true);
      for (const l of ['L', 'R']) for (const j of ['Toe0', 'Foot']) { const id = l + j; w.setFromMatrixPosition(h.av.b[l + '_' + j].matrixWorld); const q = R.prev[id], low = j === 'Toe0' ? .045 : .11; if (q && w.y < low && q.y < low && (j === 'Toe0' || h.vel.length() < .3)) R.slide.push([Math.hypot(w.x - q.x, w.z - q.z) * 6000, f, id]); if (w.y < (j === 'Toe0' ? .0 : .05)) R.low++; R.prev[id] = w.clone(); }
      for (const i of h.av.info) { const q = i.b.quaternion, p = R.pv[i.n]; if (p) { const a = q.angleTo(p.q) * 57.3; if (p.a !== undefined) R.pop.push([Math.abs(a - p.a), f, i.n]); p.a = a; p.q.copy(q); } else R.pv[i.n] = { q: q.clone() }; } }, f, ev);
    if (!nopics && f % 7 === 0) { await g.evaluate(() => { const G = __g, p = G.me().h.pos, v = G.W, c = { p: G.cam.position.clone(), q: G.cam.quaternion.clone(), f: G.cam.fov }; G.cam.fov = 30; G.cam.near = 3.3; G.cam.aspect = 1280 / 720; G.cam.updateProjectionMatrix(); G.cam.position.set(p.x + .3, 1.2, p.z + 4.6); G.cam.lookAt(p.x, .9, p.z); G.cam.updateMatrixWorld(); G.scene.traverse(o => { if (o.isInstancedMesh && !o.hid) o.hid = 1; }); G.draw(); G.cam.position.copy(c.p); G.cam.quaternion.copy(c.q); G.cam.fov = c.f; G.cam.near = .05; G.cam.updateProjectionMatrix(); }); await g.screenshot({ path: `${out}/${n}_${String(k++).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 80, clip: { x: 390, y: 20, width: 500, height: 690 } }); } }
  const r = await g.evaluate(() => { const s = R.slide.map(x => x[0]).sort((a, b) => a - b), t = R.pop.sort((a, b) => b[0] - a[0]).slice(0, 4).map(x => x[0].toFixed(0) + '@' + x[1] + x[2]); return { slide50: s[s.length >> 1]?.toFixed(0), slide90: s[s.length * .9 | 0]?.toFixed(0), pops: R.pop.filter(x => x[0] > 6).length, worst: t.join(' '), under: R.low }; });
  console.log(n.padEnd(16), JSON.stringify(r)); if (k) { execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${out}/${n}_%02d.jpg`, '-vf', 'scale=200:-1,tile=12x2', '-frames:v', '1', `${out}/${n}.jpg`]); } }
console.log(errs); await b.close();
