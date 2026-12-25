// Every sound is synthesised; the score is generated live and follows tension.
let ctx, master, fxBus, noiseBuf, musicBus, sirenGain, tension = 0, started = false, cur = null; const LOUD = 1.05;
const now = () => ctx.currentTime;
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function noise({ f = 1000, q = 1, type = 'bandpass', a = 0.002, d = 0.1, v = 0.2, when = 0, to = null, bus = cur || fxBus }) {
  const t = now() + when, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; env(g, t, a, v, d); s.connect(b).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + a + d + 0.05);
}
function tone({ f = 440, to = null, type = 'sine', a = 0.004, d = 0.2, v = 0.15, when = 0, bus = cur || fxBus }) {
  const t = now() + when, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, a, v, d); o.connect(g).connect(bus); o.start(t); o.stop(t + a + d + 0.05);
}
export const sfx = {
  start() {
    if (started) return void ctx.resume(); started = true;
    ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = LOUD; const c = ctx.createDynamicsCompressor(); master.connect(c).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const r = ctx.createBufferSource(), rf = ctx.createBiquadFilter(); this.rain = ctx.createGain(); r.buffer = noiseBuf; r.loop = true; rf.type = 'lowpass'; rf.frequency.value = 2600; this.rainF = rf; this.rain.gain.value = 0.05; r.connect(rf).connect(this.rain).connect(master); r.start();
    const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(); sirenGain = ctx.createGain(); sirenGain.gain.value = 0; o.type = 'square'; o.frequency.value = 720; l.type = 'square'; l.frequency.value = 1.6; lg.gain.value = 130; l.connect(lg).connect(o.frequency); const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 1500; o.connect(sf).connect(sirenGain).connect(master); o.start(); l.start();
    musicBus = ctx.createGain(); musicBus.gain.value = 0.85; musicBus.connect(master);
    // one synthetic room for everything: a short, dark tail
    const N = ctx.sampleRate * 1.7 | 0, ir = ctx.createBuffer(2, N, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let y = 0; for (let i = 0; i < N; i++) { const t = i / N; y += (Math.random() * 2 - 1 - y) * (0.55 - 0.42 * t); q[i] = y * (1 - t) ** 3.2; } } const room = ctx.createConvolver(), wet = ctx.createGain(), send = ctx.createGain(); room.buffer = ir; wet.gain.value = 0.5; send.gain.value = 0.55; musicBus.connect(send).connect(room); fxBus = ctx.createGain(); fxBus.connect(master); const fs = ctx.createGain(); fs.gain.value = 0.3; fxBus.connect(fs).connect(room); room.connect(wet).connect(master); this.score();
  },
  // D minor, two moods from one clock: a held breath for the job, a driving synth line with drums once the tension is up
  score() {
    let step = 0, next = now() + 0.2; const roots = [38, 38, 34, 41, 38, 38, 43, 45], chords = [[62, 65, 69], [62, 65, 69], [62, 65, 70], [60, 65, 69], [62, 65, 69], [62, 67, 69], [62, 67, 70], [61, 64, 69]], mel = [74, 0, 0, 77, 0, 72, 0, 0, 69, 0, 0, 0, 76, 0, 74, 0], lead = [81, 0, 0, 77, 0, 0, 79, 0, 76, 0, 0, 74, 0, 0, 0, 0], hz = n => 440 * 2 ** ((n - 69) / 12);
    const voice = ({ f, w, d, v, cut, to = cut * 0.35, q = 3, a = 0.004, type = 'sawtooth', det = 0, pan = 0 }) => { const t = now() + w, o = ctx.createOscillator(), l = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = type; o.frequency.value = f; o.detune.value = det; l.type = 'lowpass'; l.Q.value = q; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(to, t + a + d); env(g, t, a, v, d); p.pan.value = pan; o.connect(l).connect(g).connect(p).connect(musicBus); o.start(t); o.stop(t + a + d + 0.05); };
    setInterval(() => {
      if (ctx.state !== 'running') { next = now() + 0.1; return; } const T = tension, hot = T > 0.55, len = 60 / (92 + T * 34) / 4;
      while (next < now() + 0.25) {
        const w = Math.max(next - now(), 0), i = step % 16, bar = Math.floor(step / 16) % 8, root = roots[bar], ch = chords[bar], bus = musicBus;
        if (i === 0) for (const [k, n] of ch.entries()) for (const det of [-9, 8]) voice({ f: hz(n - 12), w, a: 0.35, d: len * 17, v: 0.02 + T * 0.016, cut: 520 + T * 900, to: 380 + T * 500, q: 0.7, det, pan: (k - 1) * 0.5 + det * 0.02 });
        if (hot) { // the chase
          if (i % 4 === 0) { tone({ f: 150, to: 44, d: 0.2, v: 0.5, when: w, bus }); noise({ f: 3800, d: 0.012, v: 0.12, when: w, bus }); }
          if (i % 8 === 4) { noise({ f: 1900, q: 0.6, d: 0.15, v: 0.2, when: w, bus }); tone({ f: 210, to: 150, d: 0.09, v: 0.16, when: w, bus }); }
          noise({ f: 9000, type: 'highpass', d: i % 4 === 2 ? 0.09 : 0.028, v: i % 4 === 2 ? 0.055 : 0.03, when: w, bus });
          if (i % 4) voice({ f: hz(root - (i % 8 === 7 ? -12 : 0)), w, d: len * 0.85, v: 0.34, cut: 900 + 600 * Math.sin(step / 41), to: 190, q: 6 }); // off the kick, so both read
          voice({ f: hz(ch[[0, 1, 2, 1][i % 4]] + (i % 8 > 3 ? 12 : 0)), w, d: len * 1.3, v: 0.06, cut: 2100 + 1100 * Math.sin(step / 53), to: 600, q: 4, type: 'square', pan: Math.sin(step * 0.7) * 0.6 });
          const l = lead[i]; if (l && bar % 4 > 1) for (const det of [-6, 7]) voice({ f: hz(l + (bar === 7 && i > 7 ? -1 : 0)), w, a: 0.015, d: len * 3.2, v: 0.05, cut: 3400, to: 1200, q: 1, det, pan: det * 0.03 });
        } else {
          if (i % 4 === 0) tone({ f: hz(root), type: 'triangle', d: 0.24, v: 0.2, when: w, bus }); if (i % 8 === 0) tone({ f: 95, to: 42, d: 0.2, v: 0.2 + T * 0.15, when: w, bus }); if (T > 0.25 && i % 2 === 1) noise({ f: 8000, type: 'highpass', d: 0.035, v: 0.03 * T, when: w, bus });
          const n = mel[(i + bar * 5) % 16]; if (n && bar % 2 === 0) { tone({ f: hz(n - 12), type: 'sine', d: 0.9, v: 0.05, when: w, bus }); tone({ f: hz(n), type: 'triangle', d: 0.35, v: 0.024, when: w, bus }); }
        }
        next += len; step++;
      }
    }, 80);
  },
  tension(v) { tension += (v - tension) * 0.03; }, indoors(v) { if (started) { this.rainF.frequency.setTargetAtTime(v ? 480 : 2600, now(), 0.3); this.rain.gain.setTargetAtTime(v ? 0.03 : 0.055, now(), 0.3); } },
  // the electric car: motor whine, road roar, tyres, and the pursuit's sirens by distance
  drive({ v = 0, thr = 0, slip = 0, boost = 0, siren = 99, on = true, slow = 1, rain = 0, side = 0, sea = 0, wood = 0 }) {
    if (!started) return; if (!this.car) { if (!on) return; const o = (type, f, bus) => { const n = ctx.createOscillator(); n.type = type; n.frequency.value = f; n.connect(bus); n.start(); return n; }, G = (v = 0, to = master) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, nz = (type, f, q, to) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(to); s.start(0, Math.random()); return b; };
      const P = p => { const q = ctx.createStereoPanner(); q.pan.value = p; q.connect(master); return q; }; const c = this.car = { mg: G(), rg: G(), tg: G(), sp: P(0) }; c.sg = G(0, c.sp); /* wind past each ear, surf on the right */ c.wg = G(0, P(-0.75)); c.wg2 = G(0, P(0.75)); c.eg = G(0, P(0.6)); c.wf2 = nz('bandpass', 1100, 0.5, c.wg2); c.ef = nz('lowpass', 900, 0.4, c.eg); { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = 0.13; a.gain.value = 420; l.connect(a).connect(c.ef.frequency); l.start(); } c.m1 = o('triangle', 120, c.mg); const g2 = G(0.35, c.mg); c.m2 = o('sine', 360, g2); const g3 = G(0.12, c.mg); c.m3 = o('sawtooth', 60, g3); c.rf = nz('lowpass', 220, 0.6, c.rg); c.wf = nz('bandpass', 900, 0.5, c.wg); c.tf = nz('bandpass', 1500, 5, c.tg); const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 1900; sf.connect(c.sg); c.s1 = o('sawtooth', 700, sf); const l = ctx.createOscillator(), lg = ctx.createGain(); l.type = 'sine'; l.frequency.value = 0.32; lg.gain.value = 330; l.connect(lg).connect(c.s1.frequency); l.start(); }
    this.rain.gain.setTargetAtTime(0.006 + 0.075 * rain, now(), 0.5); const c = this.car, t = now(), k = 0.05, r = v / 50; if (!on) { for (const g of ['mg', 'rg', 'wg', 'wg2', 'tg', 'sg', 'eg']) c[g].gain.setTargetAtTime(0, t, 0.15); return; } const f = (90 + v * 21 + boost * 90) * (0.6 + 0.4 * slow); c.m1.frequency.setTargetAtTime(f, t, k); c.m2.frequency.setTargetAtTime(f * 3.02, t, k); c.m3.frequency.setTargetAtTime(f * 0.5, t, k); c.mg.gain.setTargetAtTime((0.014 + 0.036 * thr + 0.045 * boost) * Math.min(1, 0.3 + r * 2), t, 0.08); c.rf.frequency.setTargetAtTime(160 + r * 620, t, k); c.rg.gain.setTargetAtTime(Math.min(0.13, r * 0.14), t, 0.08); c.wf.frequency.setTargetAtTime((500 + r * 1500) * (0.5 + 0.5 * slow), t, k); { const w = Math.min(0.12, r * r * 0.11), g = Math.sin(t * 0.9) * 0.25; c.wg.gain.setTargetAtTime(w * (1 + g), t, 0.08); c.wg2.gain.setTargetAtTime(w * (1 - g), t, 0.08); c.wf2.frequency.setTargetAtTime((620 + r * 1700) * (0.5 + 0.5 * slow), t, k); } c.eg.gain.setTargetAtTime(0.075 * sea, t, 0.6); c.sp.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, side)), t, 0.1); if (Math.random() < 0.010 * wood) play('bird', 0.6 + Math.random() * 0.6, Math.random() * 1.8 - 0.9); if (Math.random() < 0.004 * sea) play('gull', 0.5 + Math.random() * 0.5, 0.3 + Math.random() * 0.6); c.tg.gain.setTargetAtTime(Math.min(0.2, Math.max(0, slip - 1.4) * 0.04), t, 0.04); c.tf.frequency.setTargetAtTime(1100 + Math.min(slip, 9) * 80, t, 0.05); c.sg.gain.setTargetAtTime(siren < 120 ? 0.12 / (1 + (siren / 14) ** 1.6) : 0, t, 0.12);
  },
  alarm(on) { if (started) sirenGain.gain.setTargetAtTime(on ? 0.045 : 0, now(), 0.1); },
  music(v) { musicBus.gain.value = v; }, rush(v) { tension = v; },
  mute(m) { if (started) master.gain.setTargetAtTime(m ? 0 : LOUD, now(), 0.05); },
};
const S = {
  step: v => noise({ f: 260 + Math.random() * 120, q: 0.8, d: 0.07, v: 0.1 * v }), puff: () => { noise({ f: 1800, to: 300, d: 0.11, v: 0.32 }); tone({ f: 300, to: 90, d: 0.06, v: 0.14 }); }, dry: () => tone({ f: 1500, type: 'square', d: 0.02, v: 0.04 }),
  hit: () => { tone({ f: 150, to: 55, d: 0.13, v: 0.35 }); noise({ f: 500, d: 0.07, v: 0.16 }); }, thud: () => { tone({ f: 90, to: 38, d: 0.2, v: 0.4 }); noise({ f: 200, d: 0.12, v: 0.16 }); },
  glass: () => { noise({ f: 5200, type: 'highpass', d: 0.32, v: 0.36 }); for (let i = 0; i < 14; i++) tone({ f: 2200 + Math.random() * 5200, d: 0.08 + Math.random() * 0.25, v: 0.045, when: Math.random() * 0.45 }); }, cut: () => tone({ f: 3100 + Math.random() * 300, type: 'sawtooth', d: 0.05, v: 0.009 }),
  loot: () => { for (let i = 0; i < 4; i++) tone({ f: 1500 * [1, 1.25, 1.5, 2][i], d: 0.2, v: 0.05, when: i * 0.045 }); }, tick: () => tone({ f: 1900, type: 'square', d: 0.012, v: 0.035 }), clunk: () => { tone({ f: 170, to: 80, d: 0.09, v: 0.35 }); noise({ f: 900, d: 0.04, v: 0.12 }); },
  bad: () => tone({ f: 170, type: 'sawtooth', to: 110, d: 0.2, v: 0.07 }), ok: () => { tone({ f: 660, d: 0.1, v: 0.09 }); tone({ f: 990, d: 0.2, v: 0.09, when: 0.08 }); }, spot: () => { tone({ f: 520, type: 'triangle', d: 0.13, v: 0.13 }); tone({ f: 740, type: 'triangle', d: 0.3, v: 0.13, when: 0.09 }); }, huh: () => tone({ f: 370, to: 430, type: 'triangle', d: 0.16, v: 0.1 }),
  zap: () => { for (let i = 0; i < 5; i++) noise({ f: 3000 + Math.random() * 2000, q: 4, d: 0.03, v: 0.22, when: i * 0.028 }); }, radio: () => { for (let i = 0; i < 7; i++) noise({ f: 1100 + Math.random() * 900, q: 7, d: 0.06, v: 0.13, when: i * 0.09 }); }, door: () => { noise({ f: 330, q: 3, d: 0.2, v: 0.08 }); tone({ f: 130, d: 0.06, v: 0.1, when: 0.14 }); }, vault: () => { for (let i = 0; i < 5; i++) tone({ f: 85 - i * 5, type: 'sawtooth', d: 0.3, v: 0.09, when: i * 0.22 }); noise({ f: 180, d: 1.4, v: 0.16 }); },
  ricochet: () => { tone({ f: 3400, to: 2100, d: 0.09, v: 0.16 }); noise({ f: 5200, q: 6, d: 0.05, v: 0.28 }); tone({ f: 5900, d: 0.16, v: 0.05, when: 0.01 }); },
  crash: v => { noise({ f: 900, q: 0.5, type: 'lowpass', d: 0.3, v: 0.75 * v }); tone({ f: 120, to: 34, d: 0.32, v: 0.7 * v }); noise({ f: 3600, q: 0.8, d: 0.22, v: 0.4 * v }); for (let i = 0; i < 9; i++) { noise({ f: 1800 + Math.random() * 4200, q: 9, d: 0.05 + Math.random() * 0.1, v: 0.34 * v, when: 0.03 + Math.random() * 0.4 }); tone({ f: 260 + Math.random() * 900, type: 'square', d: 0.05, v: 0.035 * v, when: Math.random() * 0.2 }); } },
  bump: v => { tone({ f: 105, to: 44, d: 0.14, v: 0.55 * v }); noise({ f: 700, q: 0.6, d: 0.09, v: 0.35 * v }); noise({ f: 2600, q: 3, d: 0.06, v: 0.14 * v, when: 0.02 }); },
  thunder: () => { noise({ f: 260, to: 70, q: 0.3, a: 0.05, d: 3.6, v: 0.55 }); noise({ f: 120, to: 45, q: 0.4, a: 0.5, d: 4.4, v: 0.6, when: 0.4 }); noise({ f: 900, to: 200, q: 0.3, a: 0.01, d: 0.7, v: 0.16 }); },
  splash: () => { noise({ f: 1400, to: 260, q: 0.4, a: 0.02, d: 1.3, v: 0.8 }); noise({ f: 5200, q: 0.5, a: 0.05, d: 0.9, v: 0.35, when: 0.1 }); tone({ f: 70, to: 30, d: 0.5, v: 0.6 }); },
  puddle: v => { noise({ f: 2400, to: 700, q: 0.4, a: 0.01, d: 0.42, v: 0.42 * v }); noise({ f: 6200, q: 0.5, a: 0.02, d: 0.3, v: 0.16 * v }); },
  wings: v => { for (let i = 0; i < 22; i++) noise({ f: 900 + Math.random() * 900, q: 1.4, d: 0.03, v: 0.13 * v * (1 - i / 26), when: i * 0.032 + Math.random() * 0.02 }); },
  // a car going by: a rush of air that drops in pitch, and its engine
  pass: v => { noise({ f: 1500, to: 380, q: 0.5, a: 0.07, d: 0.42, v: 0.5 * v }); noise({ f: 420, to: 140, q: 0.7, a: 0.06, d: 0.5, v: 0.5 * v }); tone({ f: 190, to: 118, type: 'sawtooth', a: 0.08, d: 0.4, v: 0.035 * v }); },
  bang: v => { tone({ f: 190, to: 40, d: 0.2, v: 0.8 * v }); noise({ f: 1800, q: 0.4, d: 0.12, v: 0.8 * v }); for (let i = 0; i < 14; i++) noise({ f: 500, q: 2, d: 0.05, v: 0.22 * v * (1 - i / 16), when: 0.12 + i * 0.07 }); },
  hoot: v => { for (const f of [392, 494]) { tone({ f, type: 'square', a: 0.02, d: 0.34, v: 0.05 * v }); tone({ f, type: 'square', a: 0.02, d: 0.5, v: 0.05 * v, when: 0.42 }); } },
  bird: v => { const f = 2300 + Math.random() * 2400, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) tone({ f: f * (1 + Math.random() * 0.25), to: f * (0.75 + Math.random() * 0.5), a: 0.012, d: 0.07 + Math.random() * 0.06, v: 0.05 * v, when: i * (0.09 + Math.random() * 0.05) }); },
  gull: v => { for (let i = 0; i < 3; i++) tone({ f: 1250 + Math.random() * 200, to: 820, type: 'triangle', a: 0.03, d: 0.22, v: 0.06 * v, when: i * 0.3 }); },
  boat: () => { for (let i = 0; i < 60; i++) tone({ f: 62 + (i % 2) * 6 + i * 0.4, type: 'sawtooth', d: 0.09, v: 0.07, when: i * 0.07 }); },
};
// pan: -1 left, 1 right
export const play = (n, v = 1, pan = 0) => { if (!started || ctx.state !== 'running') return; if (pan) { cur = ctx.createStereoPanner(); cur.pan.value = Math.max(-1, Math.min(1, pan)); cur.connect(fxBus); } S[n](v); cur = null; };
