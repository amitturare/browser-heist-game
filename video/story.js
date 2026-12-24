window.STORY = function* ({ G, P, key, up, mouse, wait, tap, face, walk, hold, shootAt, sneak, pick, dial, mark, threats, guard }) {
  const N = G.npcs, C = G.W.cases, S = G.S;
  yield* wait(50); yield* walk(-8, -10.95, { r: 0.35 }); yield* hold(/Pick/, -8, -10); yield* pick(); mark('door open');
  yield* wait(12); yield* tap('KeyG'); yield* wait(10); yield* walk(-8, -9.1, { r: 0.4 });
  yield* sneak(N[0]); mark('guard A'); // drag him out of sight
  yield* tap('KeyC'); if (N[0].down) { const t = N[0].h.ragdoll.bodies.chest.translation(); face(t.x, t.z, 0.4); yield* wait(14); yield* tap('KeyX'); if (G.drag) { key('KeyS', 1); yield* wait(95); key('KeyS', 0); yield* tap('KeyX'); } } mark('dragged');
  const n = G.W.note.position; if (n.z < -3 && n.x < -5) { yield* walk(n.x + 1, n.z, { r: 0.45 }); yield* hold(/code card/, n.x, n.z, n.y); mark('code'); }
  yield* tap('KeyG'); yield* walk(-11, -1.75, { r: 0.4 }); yield* hold(/Disarm/, -11.8, -1.75, 1.5); mark('disarmed');
  yield* guard(); yield* walk(7.5, -1.85, { r: 0.35, run: true }); yield* guard(); yield* hold(/dial/, 7.5, -3, 1.2); yield* dial(); mark('vault'); face(7.5, -7, 1.2); yield* wait(75);
  yield* walk(7.5, -6.5, { r: 0.4 }); yield* hold(/Tidal/, 7.5, -7.6, 1.2); mark('star'); yield* wait(30); yield* walk(10.4, -6.5, { r: 0.45 }); yield* hold(/drawer/, 11.4, -6.5, 1.0); mark('drawer');
  yield* walk(9, -1.6, { r: 0.4 }); yield* guard(); yield* walk(9, 0.5, { r: 0.4 }); mark('showroom'); { const t = threats(12); for (const q of t.slice(0, 2)) yield* shootAt(q); }
  { const k = C[3]; yield* walk(k.x, k.z - 0.85, { r: 0.3 }); yield* hold(/Cut/, k.x, k.z, 1); yield* hold(/Take/, k.x, k.z, 1); mark('case cut'); } yield* guard();
  yield* tap('KeyQ'); yield* wait(25); { const k = C[8]; yield* walk(k.x - 0.85, k.z, { r: 0.3 }); face(k.x, k.z, 1); yield* wait(18); yield* tap('KeyF'); yield* wait(60); yield* guard(); yield* hold(/Take/, k.x, k.z, 1); mark('case smashed'); } yield* guard();
  { const k = C[6]; yield* walk(k.x + 0.85, k.z, { r: 0.3 }); face(k.x, k.z, 1); yield* wait(18); yield* tap('KeyF'); yield* wait(40); yield* guard(); yield* hold(/Take/, k.x, k.z, 1); mark('second smash'); } yield* guard();
  if (G.W.doors.find(d => d.id === 'front').locked) { yield* walk(0, 9, { r: 0.4, run: true }); if (G.W.doors.find(d => d.id === 'front').locked) yield* hold(/Unbolt/, 0, 10, 1.1); } yield* walk(0, 11.4, { r: 0.5, run: true }); yield* guard(); yield* walk(6.9, 15, { r: 0.4, run: true }); mark('at boat'); yield* wait(20); for (let i = 0; i < 6 && S.mode === 'play'; i++) { yield* guard(); yield* hold(/cast off/, 6.9, 15.8, 0.6); yield* wait(40); } mark('gone');
};
