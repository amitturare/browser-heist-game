// repeats the police raid until the physics engine traps, and prints where: node trap.mjs <runs>
import { open } from './shot.mjs';
const { b, g, errs } = await open(); await g.click('#go'); await g.evaluate(() => __g.manual()); let bad = 0;
for (let k = 0; k < +process.argv[2]; k++) {
  const r = await g.evaluate(() => { const G = __g; const hist = []; try { G.S.disarmed = false; const put = (x, z) => { const c = G.me(); c.h.pos.set(x, 0, z); c.rb.setTranslation({ x, y: 0.84, z }); }; if (!G.S.alarm) G.raiseAlarm('t'); for (let i = 0; i < 2700; i++) { if (i === 1980 && !G.me().down) put(-3, 2); if (i % 200 === 0) for (const c of G.crew) hist.push(c.hp | 0); G.lastI = i; G.step(1 / 60); } return 'ok ' + G.S.mode + ' ' + G.npcs.filter(n => n.down).length; } catch (e) { return 'TRAP at ' + G.lastI + ' mode ' + G.S.mode + ' hp ' + hist.slice(-2) + ' down ' + G.crew.map(c => c.down) + '\n' + (e.stack || '').slice(0, 1800); } });
  console.log(k, r); if (r.startsWith('TRAP')) bad++; await g.reload(); await g.waitForFunction('window.__g', { timeout: 60000 }); await g.click('#go'); await g.evaluate(() => __g.manual()); if (bad >= 2) break; }
process.exit();
