(function () {
  const MASTER = .62, MUSIC = .7, BPM = 112, STEP16 = 60 / BPM / 4, PLACE = ['wires', 'low', 'steel', 'high'], TRIM = { wires: 1.1, low: 1, steel: .7, high: 2.2 };
  let C, master, sfx, amb, music, musicTone, duck, echoShort, echoLong, buf, engine, self, others = [], P = {}, W = { wires: 1, low: 0, steel: 0, high: 0 };
  let on = true, musicOn = true, hidden = false, next = 0, step = 0, lastThump = 0, thumpSize = 0, boomRings = 0, woke = 0;
  try { musicOn = localStorage.getItem('rocket-trucks-music') !== 'off'; } catch (e) {}
  const drive = { sp: 0, boost: 0, s: 0 }, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), R = (a, b) => a + Math.random() * (b - a), hz = n => 440 * Math.pow(2, (n - 69) / 12);
  let vol = { all: .8, music: .8, effects: .8 }, paused = false, bus, sample; try { vol = Object.assign(vol, JSON.parse(localStorage.getItem('rocket-trucks-volume'))); } catch (e) {} const loud = id => (vol[id] / .8) ** 2;
  const to = (p, v, k = .04) => p.setTargetAtTime(v, C.currentTime, k);
  const gain = (v = 0, out) => { const g = C.createGain(); g.gain.value = v; if (out) g.connect(out); return g; };
  const filter = (type, f, q = .7, out) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (out) b.connect(out); return b; };
  const panner = (v, out) => { const p = C.createStereoPanner(); p.pan.value = v; if (out) p.connect(out); return p; };
  const osc = (type, f, out) => { const o = C.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; if (out) o.connect(out); o.start(); return o; };
  const loop = (b, out) => { const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.connect(out); s.start(0, Math.random() * b.duration); return s; };
  function bed(noise, type, f, q, out, pan = 0) { const p = panner(pan, out), g = gain(0, p), b = filter(type, f, q, g); loop(buf[noise], b); return { g: g.gain, f: b.frequency }; }
  function shot(src, chain, out, t, peak, a, d, hold = 0, pan) {
    const g = gain(0), nodes = [src, ...chain, g]; if (pan !== undefined) nodes.push(panner(clamp(pan, -1, 1)));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); if (hold) g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(Math.max(1e-5, peak * .002), t + a + hold + d); g.gain.linearRampToValueAtTime(0, t + a + hold + d + .01);
    for (let i = 0; i + 1 < nodes.length; i++) nodes[i].connect(nodes[i + 1]); nodes[nodes.length - 1].connect(out);
    src.onended = () => nodes.forEach(n => n.disconnect()); if (src.buffer) src.start(t, Math.random() * (src.buffer.duration - .1)); else src.start(t); src.stop(t + a + hold + d + .03);
  }
  function hiss(out, t, { noise = 'white', type = 'bandpass', f0, f1 = f0, q = .8, peak, a = .005, d, hold = 0, pan }) {
    const s = C.createBufferSource(), b = filter(type, f0, q); s.buffer = buf[noise]; s.loop = true; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + hold + d); shot(s, [b], out, t, peak, a, d, hold, pan);
  }
  function tone(out, t, { type = 'sine', f0, f1 = f0, peak, a = .004, d, hold = 0, pan, low }) {
    const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + hold + d); shot(o, low ? [filter('lowpass', low)] : [], out, t, peak, a, d, hold, pan);
  }
  const metal = (out, t, f, peak, d, pan, type = 'sine') => [1, 2.76, 5.4, 8.9].forEach((m, i) => tone(out, t, { type, f0: f * m * R(.99, 1.01), peak: peak / (1 + i * .8), a: .002, d: d / (1 + i * .7), pan }));
  function noises() {
    const n = C.sampleRate * 4, make = fill => { const b = C.createBuffer(1, n, C.sampleRate); fill(b.getChannelData(0)); return b; };
    return {
      white: make(d => { for (let i = 0; i < n; i++) d[i] = R(-1, 1); }),
      brown: make(d => { let v = 0, top = 0; for (let i = 0; i < n; i++) { v = (v + R(-1, 1) * .06) / 1.012; d[i] = v; } const jump = d[n - 1] - d[0]; for (let i = 0; i < n; i++) { d[i] -= jump * i / n; top = Math.max(top, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] /= top; })
    };
  }
  function echo(seconds, soft, slaps, out) {
    const n = Math.floor(C.sampleRate * seconds), b = C.createBuffer(2, n, C.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let v = 0; for (let i = Math.floor(C.sampleRate * .008); i < n; i++) { const x = i / n; v += (R(-1, 1) - v) * (1 - soft * (.5 + x * .5)); d[i] = v * Math.pow(1 - x, 2.5) * Math.exp(-x * 3); } for (const [at, amp] of slaps) { const j = Math.floor((at + c * .004) * C.sampleRate); for (let i = 0; i < 90 && j + i < n; i++) d[j + i] += R(-1, 1) * amp * (1 - i / 90); } }
    const send = gain(0), conv = C.createConvolver(); conv.buffer = b; send.connect(conv); conv.connect(out); return send;
  }
  function makeEngine() {
    const wave = C.createPeriodicWave(new Float32Array(24), Float32Array.from({ length: 24 }, (_, i) => i ? (i % 2 ? 1 : .7) / Math.pow(i, .9) : 0));
    const out = gain(0, sfx), low = filter('lowpass', 300, 1.1, out), chug = gain(.75, low), depth = gain(.3), lfo = osc('sine', 20, depth); depth.connect(chug.gain);
    const a = osc(wave, 40, chug), sub = gain(.4, out), b = osc('sine', 20, sub);
    const wg = gain(0, sfx), w1 = osc('sine', 700, wg), w2 = osc('sine', 1057, gain(.4, wg));
    return { out: out.gain, low: low.frequency, f: a.frequency, sub: b.frequency, lfo: lfo.frequency, depth: depth.gain, wg: wg.gain, w1: w1.frequency, w2: w2.frequency, air: bed('white', 'bandpass', 1400, 1.2, sfx) };
  }
  function makeSelf() {
    const jet = pan => ({ body: bed('white', 'bandpass', 800, .6, sfx, pan), roar: bed('brown', 'lowpass', 420, 1, sfx, pan * .8), on: false });
    const boost = { roar: bed('brown', 'lowpass', 300, 1.4, sfx), air: bed('white', 'bandpass', 600, .5, sfx), on: false }, bg = gain(0, sfx), bl = filter('lowpass', 220, 4, bg);
    boost.sub = [osc('sawtooth', 43, bl), osc('sawtooth', 65.4, bl)]; boost.g = bg.gain; boost.lp = bl.frequency;
    return { L: jet(-.75), R: jet(.75), boost, tilt: bed('white', 'bandpass', 2400, .8, sfx), road: bed('brown', 'lowpass', 160, .9, sfx), tyre: bed('white', 'bandpass', 1100, .6, sfx), windL: bed('white', 'bandpass', 500, .5, sfx, -.6), windR: bed('white', 'bandpass', 640, .5, sfx, .6),
      since: 0, fall: 0, jump: false, places: -1, cars: new Map(), count: 0, done: false };
  }
  function makeOther() {
    const pan = panner(0, sfx), e = gain(0, pan), lp = filter('lowpass', 260, 1, e), j = bed('white', 'bandpass', 750, .7, pan), r = bed('brown', 'lowpass', 400, 1, pan);
    return { pan: pan.pan, e: e.gain, f: osc('sawtooth', 44, lp).frequency, f2: osc('triangle', 22.3, lp).frequency, j: j.g, r: r.g, side: 0, boost: false };
  }
  function blast(t, pan, v) {
    hiss(sfx, t, { f0: 4200, f1: 700, q: .7, peak: 1.1 * v, a: .004, d: .22, pan });
    hiss(sfx, t, { noise: 'brown', type: 'lowpass', f0: 1600, f1: 180, peak: 1.3 * v, a: .006, d: .38, pan: pan * .8 });
    tone(sfx, t, { f0: 170, f1: 46, peak: .55 * v, d: .2, pan: pan * .5 });
  }
  const tail = (t, pan) => hiss(sfx, t, { f0: 1500, f1: 260, q: 1, peak: .18, a: .02, d: .4, pan });
  function puff(t) { hiss(sfx, t, { f0: 260, f1: 2800, q: 1.1, peak: .9, a: .012, d: .24 }); hiss(sfx, t, { noise: 'brown', type: 'lowpass', f0: 900, f1: 120, peak: 1, d: .3 }); tone(sfx, t, { f0: 120, f1: 38, peak: .55, d: .22 }); }
  function thud(t, hard) {
    const v = clamp(hard / 22, .08, 1); tone(sfx, t, { f0: 95 + 30 * v, f1: 30, peak: .8 * v, d: .2 + .25 * v }); hiss(sfx, t, { noise: 'brown', type: 'lowpass', f0: 700, f1: 90, peak: 1.1 * v, d: .18 + .25 * v }); metal(sfx, t + .012, 190, .08 * v, .25, 0, 'triangle'); hiss(sfx, t, { f0: 2600, f1: 1200, peak: .3 * v * v, d: .09 });
  }
  function thump(size) {
    if (!C || hidden || !(size > 0)) return; const t = C.currentTime; if (t - lastThump < .09 && size <= thumpSize * 1.3) return; lastThump = t; thumpSize = size; const v = clamp(size * .09, .08, .85);
    tone(sfx, t, { f0: 130, f1: 36, peak: .75 * v, d: .26 }); hiss(sfx, t, { f0: 1800, f1: 300, peak: .8 * v, d: .16 }); metal(sfx, t, R(230, 320), .14 * v, .35, R(-.3, .3), 'triangle');
  }
  function smash(k) {
    if (!C || hidden) return; const t = C.currentTime, far = self && G.you !== k ? Math.hypot(...k.p.map((x, i) => x - G.you.p[i])) : 0, v = 1 / (1 + far * far / 900); hiss(sfx, t, { type: 'highpass', f0: 3200, f1: 1800, peak: 1.1 * v, a: .002, d: .3 }); hiss(sfx, t, { noise: 'brown', type: 'lowpass', f0: 1200, f1: 120, peak: .9 * v, d: .22 }); for (let i = 0; i < 22; i++) tone(sfx, t + .02 + Math.pow(Math.random(), 1.6) * .9, { f0: R(2400, 7200), peak: R(.02, .09) * v, a: .001, d: R(.05, .22), pan: R(-.8, .8) });
  }
  function pay(n) {
    if (!C || hidden || !n) return; const t = C.currentTime; if (n > 0) [76, 83].forEach((m, i) => { tone(sfx, t + i * .09, { type: 'triangle', f0: hz(m), peak: .2, a: .003, d: .3 }); tone(sfx, t + i * .09, { f0: hz(m + 12), peak: .08, a: .003, d: .4 }); }); else if (n <= -50) [57, 51].forEach((m, i) => tone(sfx, t + i * .16, { type: 'sawtooth', f0: hz(m), peak: .2, a: .01, hold: .08, d: .16, low: 900 })); else tone(sfx, t, { type: 'triangle', f0: hz(60), f1: hz(55), peak: .16, d: .16 });
  }
  function tick() { if (!C || hidden) return; const t = C.currentTime; for (let i = 0; i < 4; i++) hiss(sfx, t + i * .022, { f0: 2600 + i * 260, f1: 1700, q: 2.2, peak: .34, a: .001, d: .018 }); tone(sfx, t, { type: 'square', f0: 190, f1: 120, peak: .05, d: .05, low: 900 }); }
  function clunk(u) { if (!C || hidden) return; const t = C.currentTime; tone(sfx, t, { f0: 210, f1: 70, peak: .5, d: .12 }); hiss(sfx, t, { f0: 2400, f1: 600, q: .9, peak: .6, a: .001, d: .06 }); metal(sfx, t, 420 + 260 * u, .12, .3, 0); tone(sfx, t + .01, { type: 'triangle', f0: hz(69 + Math.round(u * 12)), peak: .16, d: .22 }); }
  function jackpot(n) { if (!C || hidden) return; const t = C.currentTime + .02; [64, 71, 76, 80, 83, 88].forEach((m, i) => { tone(sfx, t + i * .07, { type: 'triangle', f0: hz(m), peak: .2, a: .003, d: .55 }); tone(sfx, t + i * .07, { f0: hz(m + 12), peak: .07, a: .003, d: .6 }); }); for (let i = 0; i < 9; i++) metal(sfx, t + i * .085, i % 2 ? 1180 : 940, .10, .22, .15); const many = Math.min(46, 12 + n / 12); for (let i = 0; i < many; i++) tone(sfx, t + .35 + Math.pow(Math.random(), 1.4) * 1.9, { f0: R(3100, 6400), peak: R(.02, .07), a: .001, d: R(.06, .2), pan: R(-.7, .7) }); }
  function ring() { if (!C || hidden) return; const t = C.currentTime; for (const [i, n] of [76, 81, 88].entries()) tone(sfx, t + i * .11, { f0: hz(n), f1: hz(n), peak: .13, a: .01, d: .22 }); }
  function shout(at, high) {
    if (!C || hidden) return; const t = C.currentTime, y = G.you, d = [at[0] - y.p[0], at[1] - y.p[1], at[2] - y.p[2]], far = Math.hypot(...d), v = 1 / (1 + far * far / 500), pan = clamp(PHYS.dot(d, y.A[0]) / (far + 3), -1, 1), f = (high ? 290 : 165) * R(.9, 1.15); if (v < .03) return;
    for (const [i, len] of [[0, .13], [.17, .24]]) for (const [m, p] of [[1, .13], [2.02, .09], [3.98, .05]]) tone(sfx, t + i, { type: 'sawtooth', f0: f * m * 1.25, f1: f * m * .85, peak: p * v * 1.6, a: .02, hold: len * .4, d: len, pan, low: 1500 });
  }
  let sirenAt = 0; function siren(p) {
    if (!C || hidden || C.currentTime < sirenAt) return; const t = C.currentTime, y = G.you, d = [p[0] - y.p[0], p[1] - y.p[1], p[2] - y.p[2]], far = Math.hypot(...d), v = .11 / (1 + far * far / 1600), pan = clamp(PHYS.dot(d, y.A[0]) / (far + 6), -1, 1); sirenAt = t + .7; tone(sfx, t, { type: 'square', f0: 660, f1: 700, peak: v, a: .02, hold: .27, d: .05, pan, low: 1700 }); tone(sfx, t + .35, { type: 'square', f0: 880, f1: 920, peak: v, a: .02, hold: .27, d: .05, pan, low: 1700 });
  }
  function close() { if (!C || hidden) return; const t = C.currentTime; tone(sfx, t, { f0: hz(71), f1: hz(83), peak: .1, a: .02, d: .18 }); hiss(sfx, t, { f0: 900, f1: 4200, q: 1.4, peak: .3, a: .06, d: .16 }); }
  function whoosh(t, at, v, pan) {
    const a = clamp(at, .04, .25); hiss(sfx, t, { f0: 420, f1: 1500, q: 1.1, peak: .6 * v, a, d: .34, pan }); hiss(sfx, t + a * .7, { noise: 'brown', type: 'lowpass', f0: 700, f1: 160, peak: .65 * v, a: a * .6, d: .3, pan: pan * .7 });
  }
  function boom(size) {
    const t = C.currentTime + .02, v = clamp(size, .1, 1);
    hiss(sfx, t, { type: 'highpass', f0: 1500, f1: 500, q: .5, peak: .7 * v, a: .003, d: .25 }); tone(sfx, t + .03, { f0: 72, f1: 24, peak: .8 * v, a: .02, d: 3.2 });
    hiss(sfx, t + .02, { noise: 'brown', type: 'lowpass', f0: 650, f1: 60, peak: 1.3 * v, a: .06, hold: .5, d: 5 }); hiss(sfx, t + .9, { noise: 'brown', type: 'lowpass', f0: 260, f1: 70, peak: .7 * v, a: .7, d: 3.5 });
    for (let i = 0; i < 34; i++) { const u = .35 + Math.pow(Math.random(), 1.5) * 4.6, x = R(-.9, .9); if (i % 4) hiss(sfx, t + u, { f0: R(400, 3200), q: R(1.5, 5), peak: R(.1, .35) * v * (1 - u / 6), d: R(.04, .18), pan: x }); else metal(sfx, t + u, R(140, 420), .07 * v, R(.2, .7), x, 'triangle'); }
    boomRings = t + 4;
    duck.gain.setTargetAtTime(.25, t, .05); duck.gain.setTargetAtTime(1, t + 2.5, 1.2);
  }
  const beep = (t, f, d, v = .22) => { tone(sfx, t, { type: 'triangle', f0: f, peak: v, a: .006, hold: d, d: .09 }); tone(sfx, t, { f0: f * 2, peak: v * .35, a: .006, hold: d, d: .07 }); };
  const count = n => { if (C && !hidden) beep(C.currentTime, hz(n ? 69 : 81), n ? .16 : .55); }, gate = () => { if (C && !hidden) beep(C.currentTime, hz(76), .05, .1); }, finish = () => { if (C && !hidden) [69, 72, 76, 81].forEach((n, i) => beep(C.currentTime + i * .13, hz(n), i === 3 ? .6 : .1, .18)); };
  function race(t) {
    if (!globalThis.NET || !NET.on || !NET.race) return; const r = NET.race, mine = NET.mine; if (!r.racers || !r.racers.includes(mine)) return;
    if (r.phase === 'count') { const n = Math.ceil(r.at - NET.now()); if (n >= 1 && n <= 3 && n !== self.count) { self.count = n; beep(t, hz(69), .16); } else if (n <= 0 && self.count > 0) { self.count = 0; beep(t, hz(81), .55); } }
    else if (r.phase === 'go' && self.count > 0) { self.count = 0; beep(t, hz(81), .55); }
    const done = !!r.done && r.done[mine] !== undefined; if (done && !self.done) [69, 72, 76, 81].forEach((n, i) => beep(t + i * .13, hz(n), i === 3 ? .6 : .1, .18)); self.done = done;
  }
  const ambience = {
    wires(o) {
      const L = bed('white', 'bandpass', 320, 1.1, o, -.85), Rr = bed('white', 'bandpass', 470, 1.3, o, .85), hum = gain(.06, o), beat = gain(.025), crowd = gain(0, o); beat.connect(hum.gain); osc('sine', .23, beat);
      for (const [f, v] of [[98, .7], [147.3, .45], [196.9, .3], [295, .14]]) osc('triangle', f, gain(v, hum));
      const voices = [[520, -.5], [850, .4], [1250, 0]].map(([f, p]) => bed('white', 'bandpass', f, 2.5, crowd, p));
      return { crowd: crowd.gain, tick(t) {
        if (step % 6 === 0) { to(L.g, R(.2, .5), .5); to(L.f, R(230, 480), .8); to(Rr.g, R(.18, .42), .5); to(Rr.f, R(330, 660), .8); }
        if (step % 2 === 0) for (const v of voices) to(v.g, R(.15, .42), .14);
        if (Math.random() < .032) { const f = R(150, 420), x = R(-.9, .9); tone(o, t, { type: 'sawtooth', f0: f, f1: f * R(.7, 1.35), peak: .06, a: .12, d: R(.3, .8), pan: x, low: 900 }); hiss(o, t, { f0: f * 3, f1: f * 2, q: 14, peak: .18, a: .1, d: .4, pan: x }); }
        if (Math.random() < .014) { const f = R(150, 230), x = R(-.9, .9), d = R(.4, 1.1); for (const m of [1, 1.26]) tone(o, t, { type: 'sawtooth', f0: f * m, peak: .045, a: .08, hold: d, d: .35, pan: x, low: 750 }); }
        if (crowd.gain.value > .2 && Math.random() < .03) hiss(crowd, t, { f0: R(600, 900), f1: R(900, 1500), q: 1.5, peak: .4, a: .5, d: 1.4, pan: R(-.7, .7) });
      } };
    },
    low(o) {
      const rl = bed('white', 'highpass', 2600, .4, o, -.7), rr = bed('white', 'highpass', 3400, .4, o, .7), body = bed('brown', 'lowpass', 1100, .5, o);
      to(body.g, .05, .2);
      const talk = [[310, -.7], [460, .5], [640, -.2], [820, .8]].map(([f, p]) => ({ b: bed('white', 'bandpass', f, 7, o, p), f }));
      const neon = gain(0, o), nb = filter('bandpass', 2300, 1.5, neon); osc('sawtooth', 100, nb); osc('square', 200.6, nb);
      const shops = filter('lowpass', 170, 1, o);
      return { tick(t) {
        for (const v of talk) if (Math.random() < .45) { to(v.b.g, Math.random() < .3 ? 0 : R(.12, .36), .05); to(v.b.f, v.f * R(.8, 1.35), .05); }
        if (step % 3 === 0) to(neon.gain, Math.random() < .12 ? 0 : .024 + .016 * Math.sin(drive.s / 17), .02);
        const near = .25 + .75 * Math.pow(Math.max(0, Math.sin(drive.s * Math.PI / 130)), 2);
        if (step % 4 === 0) tone(shops, t, { f0: 105, f1: 48, peak: .55 * near, a: .008, d: .24 });
        if (step % 16 === 6 || step % 16 === 11) tone(shops, t, { type: 'sawtooth', f0: 55, peak: .45 * near, a: .02, hold: .12, d: .15 });
        if (Math.random() < .2) { const f = R(900, 2200); tone(o, t + R(0, .1), { f0: f, f1: f * 1.7, peak: R(.015, .06), a: .002, d: .07, pan: R(-1, 1) }); }
        if (Math.random() < .013) { const side = Math.random() < .5 ? -1 : 1; hiss(o, t, { noise: 'brown', type: 'lowpass', f0: 300, f1: 200, peak: .5, a: .7, hold: .6, d: 1, pan: side * .5 }); for (let i = 0; i < 16; i++) { const u = .25 + i * .13 + (i % 2) * .04; hiss(o, t + u, { f0: R(1500, 2100), q: 6, peak: .26 * Math.sin((i + 1) / 17 * Math.PI), d: .045, pan: side * (1 - i / 8) }); } if (Math.random() < .5) for (const d of [0, .32]) metal(o, t + .1 + d, 830, .035, .7, side * .6); }
      } };
    },
    steel(o) {
      const fire = bed('brown', 'lowpass', 150, 1.2, o), roar = bed('brown', 'bandpass', 380, .7, o), flame = bed('white', 'bandpass', 900, .5, o); to(flame.g, .03, .3);
      return { tick(t) {
        if (step % 2 === 0) { to(fire.g, R(.45, .65), .2); to(roar.g, R(.18, .34), .25); to(fire.f, R(110, 200), .3); }
        if (step % 16 === 0) { const x = step % 32 ? .45 : -.45; tone(o, t, { f0: 110, f1: 40, peak: .5, d: .4, pan: x }); metal(o, t, step % 32 ? 246 : 196, .2, 1.5, x, 'triangle'); hiss(o, t, { f0: 2200, f1: 900, peak: .45, a: .002, d: .09, pan: x }); }
        if (step % 16 === 3) metal(o, t, 520, .045, .4, step % 32 > 16 ? .6 : -.6);
        if (Math.random() < .05) hiss(o, t, { type: 'highpass', f0: R(2500, 4500), f1: 1800, q: .5, peak: R(.08, .2), a: .05, hold: R(.15, .7), d: .5, pan: R(-1, 1) });
        if (Math.random() < .08) metal(o, t + R(0, .1), R(280, 900), R(.03, .07), R(.12, .5), R(-1, 1), Math.random() < .5 ? 'square' : 'triangle');
      } };
    },
    high(o) {
      const air = bed('white', 'bandpass', 1500, .4, o), wl = bed('white', 'bandpass', 900, 5, o, -.5), wr = bed('white', 'bandpass', 1500, 6, o, .5);
      return { tick(t) {
        if (step % 8 === 0) { to(air.g, R(.014, .034), .9); to(air.f, R(1100, 2100), 1.2); }
        for (const w of [wl, wr]) if (Math.random() < .5) { to(w.f, R(600, 2200), .06); to(w.g, R(.012, .055), .06); }
        if (Math.random() < .13) { const f = R(500, 1400); tone(o, t + R(0, .1), { f0: f, f1: f * R(1.2, 1.8), peak: R(.006, .018), d: .09, pan: R(-.8, .8) }); }
        if (step % 6 === 0 && Math.random() < .32) { const n = [81, 84, 86, 88, 91, 93][Math.floor(R(0, 6))], x = R(-.8, .8); tone(o, t, { f0: hz(n), peak: .055, a: .008, d: 3, pan: x }); tone(o, t, { f0: hz(n) * 2.76, peak: .012, d: 1, pan: x }); }
      } };
    }
  };
  const CHORDS = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]], ARP = [0, 1, 2, 3, 2, 1, 2, 4, 0, 1, 2, 3, 4, 3, 2, 1];
  function play(t) {
    if (!musicOn) return; const bar = Math.floor(step / 16), i = step % 16, chord = CHORDS[Math.floor(bar / 2) % 4], rest = bar % 32 >= 30, later = bar % 64 >= 32;
    const w = W.wires, l = W.low, s = W.steel, h = W.high, out = musicTone, drum = rest ? 0 : 1;
    if (step % 32 === 0) { const len = STEP16 * 32; chord.slice(1).forEach((n, j) => { const x = (j - 1) * .6, v = .055 + .03 * h;
      if (h < .9) tone(out, t, { type: 'sawtooth', f0: hz(n) * 1.003, peak: v * .5 * (1 - h), a: .9, hold: len - .9, d: 1.4, pan: x, low: 700 + 300 * w });
      tone(out, t, { type: 'triangle', f0: hz(n) * .997, peak: v, a: .9, hold: len - .9, d: 1.6, pan: -x });
      if (h > .05) tone(out, t, { f0: hz(n + 12) * 1.002, peak: .06 * h, a: 1.6, hold: len - 1.6, d: 2, pan: x }); }); }
    const bass = l + s * .75 + w * .6;
    if (bass > .05 && i % 2 === 0) tone(out, t, { type: 'sawtooth', f0: hz(chord[0] - 12 + (i === 14 ? 12 : 0)), peak: .16 * bass * (i % 4 ? .75 : 1) * (rest ? .5 : 1), a: .008, hold: .05, d: .15, low: 260 + 220 * drive.sp + 500 * drive.boost + 180 * w });
    const beat = drum * (l * .9 + s * .8 + w * .65); if (beat > .05 && i % 4 === 0) tone(out, t, { f0: 118, f1: 44, peak: .34 * beat, a: .004, d: .2 });
    const hats = drum * (l * .85 + w * .35 + s * .2 + drive.boost * .4 * (1 - h)); if (hats > .05 && (l > .5 || i % 2 === 0 || drive.boost > .5)) hiss(out, t, { type: 'highpass', f0: 7500, q: .7, peak: hats * (i % 4 === 2 ? .12 : .055), a: .002, d: i % 4 === 2 ? .09 : .035, pan: i % 2 ? .3 : -.2 });
    if (s > .05 && drum) { if (i === 4 || i === 12) { hiss(out, t, { f0: 3100, q: 3, peak: .3 * s, d: .11 }); metal(out, t, 410, .045 * s, .22, .25, 'square'); } if (i === 3 || i === 6 || i === 9 || i === 14) metal(out, t, i === 14 ? 880 : 660, .032 * s, .12, i % 2 ? .6 : -.6); }
    if (w > .05 && !rest && (later || i % 2 === 0)) { const k = ARP[i], n = chord[1 + k % 3] + (k >= 3 ? 12 : 0); tone(out, t, { type: 'sawtooth', f0: hz(n), peak: .06 * w * (i % 4 ? .7 : 1), a: .006, d: .24, pan: (i % 4 - 1.5) * .35, low: 1100 + 900 * drive.sp + 700 * drive.boost }); }
  }
  function tick() {
    if (!C || hidden || C.state !== 'running') return; const now = C.currentTime; if (next < now - .05) next = now + .05;
    while (next < now + .2) { play(next); for (const n of PLACE) if (W[n] > .03) P[n].tick(next); next += STEP16; step++; }
  }
  function begin() {
    if (C) { if (C.state === 'suspended' && !hidden) C.resume(); return; }
    C = new (window.AudioContext || window.webkitAudioContext)(); buf = noises();
    const curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return Math.sign(x) * (a < .7 ? a : .7 + .26 * Math.tanh((a - .7) / .26)); });
    const top = C.createWaveShaper(); top.curve = curve; top.connect(C.destination);
    const lim = C.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .18; lim.connect(top);
    master = gain(0, lim); to(master.gain, on ? MASTER * loud('all') : 0, .08);
    const hp = filter('highpass', 26, .7, master); bus = gain(paused ? 0 : loud('effects'), hp); sample = gain(1, hp); sfx = gain(1, bus); amb = gain(1.5, bus);
    echoShort = echo(.5, .15, [[.017, .5], [.031, .35], [.052, .25]], master); echoLong = echo(3, .7, [[.11, .5], [.23, .3], [.37, .18]], master);
    bus.connect(echoShort); bus.connect(echoLong);
    duck = gain(1, master); music = gain(musicOn ? MUSIC * loud('music') : 0, duck); musicTone = filter('lowpass', 3000, .5, music);
    for (const n of PLACE) { const g = gain(n === 'wires' ? 1 : 0, amb); P[n] = Object.assign({ g: g.gain }, ambience[n](g)); }
    engine = makeEngine(); self = makeSelf(); others = [0, 1, 2, 3, 4].map(makeOther);
    setInterval(tick, 50); if (C.state === 'suspended') C.resume();
  }
  function set(all) {
    if (!C || hidden) return;
    if (C.state !== 'running') { if (performance.now() - woke > 2000) { woke = performance.now(); C.resume().catch(() => {}); } return; }
    const t = C.currentTime, y = all[0], J = y.jets, sp = Math.hypot(...y.v), fast = clamp(sp / NUM.topSpeed, 0, 1.3), gas = Math.abs(y.want.gas), down = y.lost ? 0 : y.wheels / 4;
    const at = y.s || 0, open = TRACK.bridge(at) || (y.h || 0) > 9, want = { wires: open ? 1 : .45, low: open ? .1 : .7, steel: at > 1440 && at < 1990 ? .3 : 0, high: 0 }; for (const n of PLACE) W[n] += (want[n] - W[n]) * .04;
    for (const n of PLACE) to(P[n].g, Math.pow(W[n], 1.4) * TRIM[n], .08);
    const s = y.s || 0, past = Math.min(...[20, 225, 505].map(x => Math.abs(TRACK.ahead(s, x)))); to(P.wires.crowd, Math.pow(clamp(1.3 - past / 90, 0, 1), 1.5), .2);
    drive.s = s; drive.sp = fast; drive.boost += ((J.boost ? 1 : 0) - drive.boost) * .08;
    to(musicTone.frequency, 2200 + 2600 * fast + 2500 * drive.boost, .2); if (musicOn) to(music.gain, MUSIC * loud('music') * (.85 + .2 * fast + .15 * drive.boost), .3);
    let roof = 1e9; for (const u of [-3, 2, 7]) roof = Math.min(roof, TRACK.roof(TRACK.wrap(s + u), y.t, .5));
    const under = roof - (y.h || 0) < 30 && !y.lost ? 1 : 0; to(echoShort.gain, under * .8 + W.low * .08, .06); to(echoLong.gain, Math.max(W.steel * (.34 + .15 * under) + W.wires * .05, t < boomRings ? .5 : 0), .12);
    const gear = sp < 12 ? 0 : sp < 23 ? 1 : sp < 34 ? 2 : 3, lo = [0, 12, 23, 34][gear], hi = [12, 23, 34, 50][gear], rev = clamp((sp - lo) / (hi - lo), 0, 1), climb = clamp((y.v[1] || 0) / 8, 0, 1);
    const strain = clamp(gas * (.55 + .45 * (1 - fast)) + climb * .5 + (J.boost ? .3 : 0), 0, 1), f = 34 + sp * .7 + rev * 24 + strain * 5 + (down ? 0 : gas * 14);
    to(engine.f, f, .07); to(engine.sub, f / 2, .07); to(engine.lfo, f / 2, .07); to(engine.depth, .34 - .18 * fast, .1); to(engine.low, 190 + strain * 520 + sp * 4, .08); to(engine.out, .1 + strain * .07, .08);
    const spool = 520 + sp * 30 + strain * 380; to(engine.w1, spool, .25); to(engine.w2, spool * 1.51, .25); to(engine.wg, .004 + .014 * strain * (.3 + fast), .2); to(engine.air.g, .015 + strain * .05, .1); to(engine.air.f, 900 + sp * 25 + strain * 500, .1);
    to(self.road.g, down * Math.min(1, sp / 30) * .19, .035); to(self.road.f, 90 + sp * 4, .1); to(self.tyre.g, down * fast * fast * (.04 + .04 * W.low + .03 * Math.min(1, Math.abs(y.steer || 0) * 8)), .035);
    const wind = fast * fast * (down ? .11 : .23); to(self.windL.g, wind, .15); to(self.windR.g, wind * .85, .15); to(self.windL.f, 260 + sp * 11 + R(-40, 40), .3); to(self.windR.f, 380 + sp * 13 + R(-60, 60), .3);
    for (const [jet, fire, pan] of [[self.L, (J.frontLeft ? .5 : 0) + (J.backLeft ? .5 : 0), -.85], [self.R, (J.frontRight ? .5 : 0) + (J.backRight ? .5 : 0), .85]]) {
      if (fire && !jet.on) blast(t, pan, .65 + .35 * fire); if (!fire && jet.on) tail(t, pan); jet.on = !!fire; const v = fire ? .7 + .3 * fire : 0;
      to(jet.body.g, 1.25 * v, fire ? .015 : .07); to(jet.roar.g, 1.6 * v, fire ? .02 : .12); to(jet.body.f, fire ? 900 + R(-90, 90) : 400, fire ? .03 : .15);
    }
    const burst = J.boost || J.reverse; const B = self.boost; if (burst && !B.on) { tone(sfx, t, { f0: 90, f1: 34, peak: .55, a: .01, d: .45 }); hiss(sfx, t, { noise: 'brown', type: 'lowpass', f0: 200, f1: 1400, peak: .8, a: .15, d: .45 }); }
    if (!burst && B.on) tail(t, 0); B.on = burst;
    to(B.roar.g, burst ? .95 : 0, burst ? .3 : .12); to(B.roar.f, burst ? 620 : 200, burst ? .6 : .2); to(B.air.g, burst ? .3 : 0, burst ? .45 : .09); to(B.air.f, burst ? 1100 : 400, .7); to(B.g, burst ? .15 : 0, burst ? .25 : .1); to(B.lp, burst ? 380 : 120, .5); to(B.sub[0].frequency, burst ? 49 : 36, .8); to(B.sub[1].frequency, burst ? 73.8 : 54, .8);
    to(self.tilt.g, J.noseUp || J.noseDown || J.tiltLeft || J.tiltRight ? .13 : 0, .02);
    if (J.jump && !self.jump) puff(t); self.jump = J.jump;
    if (y.places !== self.places) { self.places = y.places; self.since = 0; self.fall = 0; }
    if (!y.wheels) { if (!self.since) self.since = t; self.fall = y.f ? -PHYS.dot(y.v, y.f.N) : 0; }
    else { if (self.since && t - self.since > .18 && !y.lost) thud(t, Math.max(2, self.fall)); self.since = 0; }
    const right = y.A[0];
    others.forEach((o, i) => {
      const k = all[i + 1]; let v = 0, d = 0, rel; if (k && !k.away) { rel = [k.p[0] - y.p[0], k.p[1] - y.p[1], k.p[2] - y.p[2]]; d = Math.hypot(...rel); v = d < 110 ? 1 / (1 + d * d / 260) : 0; }
      const side = v ? (k.jets.frontLeft || k.jets.backLeft ? 1 : 0) + (k.jets.frontRight || k.jets.backRight ? 1 : 0) : 0, boost = !!(v && (k.jets.boost || k.jets.reverse));
      if (v) { const pan = clamp(PHYS.dot(rel, right) / (d + 3), -1, 1), ks = Math.hypot(...k.v); to(o.pan, pan, .05); to(o.f, 36 + ks * 1.3 + i * 3, .1); to(o.f2, 18.2 + ks * .65 + i * 1.5, .1); if (side && !o.side) blast(t, pan, v * .7); if (boost && !o.boost) tone(sfx, t, { f0: 80, f1: 36, peak: .5 * v, d: .4, pan }); }
      o.side = side; o.boost = boost; to(o.e, v * .1, .08); to(o.j, v * (side ? .9 : v && k.jets.jump ? .6 : 0), .03); to(o.r, v * (boost ? .8 : side ? .6 : 0), .1);
    });
    if (globalThis.TRAFFIC) for (const c of TRAFFIC.cars) {
      if (c.gone || !c.v) continue; const rx = c.p[0] - y.p[0], ry = c.p[1] - y.p[1], rz = c.p[2] - y.p[2]; if (rx * rx + ry * ry + rz * rz > 1600) continue;
      const vx = c.v[0] - y.v[0], vy = c.v[1] - y.v[1], vz = c.v[2] - y.v[2], vv = vx * vx + vy * vy + vz * vz; if (vv < 36) continue; const at = -(rx * vx + ry * vy + rz * vz) / vv; if (at < 0 || at > .2) continue;
      const near = Math.hypot(rx + vx * at, ry + vy * at, rz + vz * at); if (near > 24 || t - (self.cars.get(c.id) || -9) < 1.2) continue; self.cars.set(c.id, t);
      whoosh(t, at, clamp(Math.sqrt(vv) / 28, .25, 1) / (1 + near * near / 140), clamp(((rx + vx * at) * right[0] + (ry + vy * at) * right[1] + (rz + vz * at) * right[2]) / 8, -1, 1));
    }
    if (globalThis.WORLD && WORLD.boom > 0) { boom(WORLD.boom); WORLD.boom = 0; }
    race(t);
  }
  function notice(text) {
    if (!C || !on || hidden) return; const t = C.currentTime + .05; [[659, 0], [523, .45]].forEach(([f, d]) => { tone(amb, t + d, { f0: f, peak: .13, a: .012, d: 1.3 }); tone(amb, t + d, { f0: f * 2, peak: .03, a: .012, d: .7 }); });
    const S = globalThis.speechSynthesis; if (!S) return; const v = S.getVoices().find(v => v.localService && /^en/i.test(v.lang)); if (!v) return; setTimeout(() => { if (!on || hidden) return; S.cancel(); const u = new SpeechSynthesisUtterance(text.toLowerCase()); u.voice = v; u.lang = v.lang; u.rate = .86; u.pitch = .85; u.volume = .45; S.speak(u); }, 1150);
  }
  function water(v, pan = 0) { if (!C) return; const t = C.currentTime; hiss(sfx, t, { f0: 2600, f1: 420, q: .5, peak: .5 * v, a: .03, d: .55, hold: .05, pan }); hiss(sfx, t, { noise: 'brown', type: 'lowpass', f0: 700, f1: 160, peak: .7 * v, a: .01, d: .3, pan }); }
  function dread() { if (!C || !on || hidden) return; const t = C.currentTime + .05; for (const [f, p, a] of [[55, .16, 1.1], [82.4, .09, 1.5], [110.6, .05, 1.9]]) tone(amb, t, { type: 'sawtooth', f0: f, f1: f * .90, peak: p, a, d: 5.5, hold: 1.2, low: 190 }); }
  const level = () => { if (C) to(master.gain, on && !hidden ? MASTER * loud('all') : 0, .03); };
  function toggle() { on = !on; level(); if (!on && globalThis.speechSynthesis) speechSynthesis.cancel(); }
  function hush(h) {
    hidden = !!h; if (!C) return; if (!hidden) C.resume(); level(); if (hidden) setTimeout(() => { if (hidden) C.suspend(); }, 150);
  }
  addEventListener('keydown', e => {
    if (e.code !== 'KeyN' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return;
    musicOn = !musicOn; try { localStorage.setItem('rocket-trucks-music', musicOn ? 'on' : 'off'); } catch (x) {} if (C) to(music.gain, musicOn ? MUSIC * loud('music') : 0, .06);
  });
  const quiet = () => { if (C) to(bus.gain, paused ? 0 : loud('effects'), .05); };
  function volume(id, v) { vol[id] = clamp(v, 0, 1); try { localStorage.setItem('rocket-trucks-volume', JSON.stringify(vol)); } catch (x) {} if (id === 'all' && !on) on = true; if (id === 'music' && !musicOn) { musicOn = true; try { localStorage.setItem('rocket-trucks-music', 'on'); } catch (x) {} } level(); quiet(); if (C) to(music.gain, musicOn ? MUSIC * loud('music') : 0, .05); }
  const clips = new Map(), speaking = new Set();
  function clip(data, v = 1, pan = 0) {
    if (!C || hidden) return null; const p = panner(clamp(pan, -1, 1), sfx), g = gain(v, p); let s = null; const end = () => { h.over = true; speaking.delete(h); setTimeout(() => { g.disconnect(); p.disconnect(); }, 100); };
    const h = { over: false, place(v, x) { to(g.gain, v, .06); to(p.pan, x, .06); }, hold(x) { if (s) s.playbackRate.value = x ? 0 : 1; }, stop() { if (h.over) return; to(g.gain, 0, .012); if (s) s.stop(C.currentTime + .07); end(); } }; speaking.add(h);
    if (!clips.has(data)) clips.set(data, C.decodeAudioData(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer)); clips.get(data).then(b => { if (h.over) return; s = C.createBufferSource(); s.buffer = b; s.connect(g); s.onended = () => { if (!h.over) end(); }; h.hold(paused); s.start(); }); return h;
  }
  const levels = () => Object.assign({ on, musicOn }, vol); function pause(p) { paused = p; quiet(); for (const h of speaking) h.hold(p); if (p && globalThis.speechSynthesis) speechSynthesis.cancel(); }
  function test() { if (!C || hidden) return; const t = C.currentTime + .02, v = loud('effects'); sample.gain.value = v; hiss(sample, t, { f0: 4200, f1: 700, q: .7, peak: .8, a: .004, d: .22 }); hiss(sample, t, { noise: 'brown', type: 'lowpass', f0: 1600, f1: 180, peak: 1, a: .006, d: .38 }); tone(sample, t, { f0: 170, f1: 46, peak: .5, d: .2 }); }
  function offWarn() { if (!C || hidden) return; const t = C.currentTime + .02; sample.gain.value = loud('effects'); for (const d of [0, .2, .4]) tone(sample, t + d, { type: 'square', f0: 620, f1: 460, peak: .22, d: .13 }); }
  globalThis.SOUND = { clip, offWarn, volume, levels, pause, test, count, gate, finish, begin, set, thump, smash, pay, ring, tick, clunk, jackpot, close, shout, siren, notice, water, dread, toggle, hush };
})();
