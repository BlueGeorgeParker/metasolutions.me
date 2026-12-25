/* Every sound is made here in the browser, nothing is loaded. The tunes are old carols nobody owns. */
(function () {
  'use strict';
  let ac, out, wind, windF, windG, hush, last = {}; const buf = {};
  const S = G.sound = {
    vol: 1,
    start() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new AudioContext(); } catch (e) { return; }
      out = ac.createGain(); out.gain.value = .7 * S.vol; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
      hush = ac.createBiquadFilter(); hush.type = 'lowpass'; hush.frequency.value = 9000; hush.connect(out);
      wind = ac.createBufferSource(); wind.buffer = S._noise(4); wind.loop = true; windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 260; windF.Q.value = .8; windG = ac.createGain(); windG.gain.value = .05; wind.connect(windF); windF.connect(windG); windG.connect(hush); wind.start(); },
    volume(v) { S.vol = v; if (out) out.gain.value = .7 * v; },
    _noise(s) { const k = 'n' + s; if (buf[k]) return buf[k]; const n = Math.floor(ac.sampleRate * s), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return buf[k] = b; },
    /* wind follows speed and height; indoors everything outside goes dull */
    air(speed, high, inside, dt) { if (!ac) return; const t = ac.currentTime, g = inside ? .015 : .045 + Math.min(.34, speed * speed * .0011) + high * .05; windG.gain.setTargetAtTime(g * (.85 + .15 * Math.sin(t * .7) * Math.sin(t * .23)), t, .12); windF.frequency.setTargetAtTime(inside ? 160 : 230 + speed * 34 + 60 * Math.sin(t * .5), t, .15); hush.frequency.setTargetAtTime(inside ? 500 : 9000, t, .1); },
    hiss(len, vol, f0, f1, q, delay, type) { if (!ac) return; const t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = S._noise(1); s.loop = true; f.type = type || 'bandpass'; f.Q.value = q || .7; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.012, len * .2)); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .7); s.stop(t + len + .02); },
    ring(f, len, vol, type, delay, slide) { if (!ac) return; const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); },
    music(list, beat, vol, oct) { let d = 0; for (const [f, b] of list) { S.ring(f * (oct || 2), beat * b + .9, vol, 'sine', d); S.ring(f * (oct || 2) * 2, .5, vol * .3, 'sine', d); S.ring(f * (oct || 2) * 3.01, .18, vol * .12, 'triangle', d); d += beat * b; } },
    play(k, x) {
      if (!ac) return; const now = ac.currentTime; if (last[k] && now - last[k] < .03) return; last[k] = now; const r = .9 + Math.random() * .2; x = x === undefined ? 1 : x;
      const K = {
        step: () => { S.hiss(.13, .13 * x, 1500 * r, 700, .9); S.hiss(.07, .10 * x, 3400 * r, 2200, 1.4, .03); }, stepRoof: () => { S.hiss(.1, .1, 900 * r, 400); S.ring(130 * r, .07, .1, 'sine', 0, 80); }, stepIn: () => { S.ring(150 * r, .06, .07, 'triangle', 0, 90); if (Math.random() < .2) S.ring(340 * r, .16, .018, 'sawtooth', 0, 300); },
        hoof: () => { S.ring(92 * r, .11, .22 * x, 'sine', 0, 46); S.hiss(.1, .12 * x, 1100 * r, 500); }, bell: () => { S.ring(2350 * r, .25, .018 * x); S.ring(3170 * r, .2, .012 * x); },
        leap: () => S.hiss(.45, .22, 500, 1700, .6), land: () => { S.ring(80, .2, .4 * x, 'sine', 0, 38); S.hiss(.35, .3 * x, 1400, 260); }, flop: () => { S.ring(105, .3, .45, 'sine', 0, 40); S.hiss(.5, .35, 1200, 200); S.ring(210, .22, .08, 'sawtooth', .08, 120); },
        wipe: () => { S.ring(70, .35, .55, 'sine', 0, 32); S.hiss(.8, .45, 1700, 160); }, skid: () => S.hiss(.6, .25, 1900, 420, .8), bump: () => { S.ring(140, .14, .35, 'triangle', 0, 60); S.hiss(.12, .15, 700, 300); }, slab: () => { S.hiss(.9, .3, 420, 130, .6); S.ring(60, .3, .35, 'sine', .75, 30); },
        snort: () => S.hiss(.28, .14, 700 * r, 380, 1.6), hmph: () => S.ring(170 * r, .2, .12, 'sawtooth', 0, 120), squeak: () => { S.ring(520, .12, .05, 'triangle', 0, 760); S.ring(700, .1, .04, 'triangle', .13, 480); }, fall: () => { S.hiss(.7, .3, 1500, 260); S.ring(520, .7, .07, 'triangle', 0, 120); }, thud: () => { S.ring(62, .4, .7, 'sine', 0, 30); S.hiss(.5, .3, 600, 120); S.ring(190, .2, .1, 'sawtooth', .1, 90); },
        up: () => { S.hiss(.6, .3, 300, 2200); S.ring(140, .55, .1, 'triangle', 0, 620); }, spark: () => { const f = [523, 587, 659, 784, 880, 1047, 1175, 1319][Math.floor(x) % 8]; S.ring(f * 2, .5, .07); S.ring(f * 4, .3, .02); }, pour: () => S.ring([392, 440, 523, 587, 659, 784][Math.floor(x) % 6] * 2, .28, .055, 'triangle'),
        bulb: () => S.ring([523, 659, 784, 1047, 1319, 1568][Math.floor(x) % 6], .8, .06), bite: () => { for (const d of [0, .06, .13]) S.hiss(.05, .3, 2600 * r, 1400, 1.5, d); }, burst: () => { S.ring(70, .4, .5, 'sine', 0, 36); S.hiss(.7, .4, 900, 220); [392, 523, 659, 784].forEach((f, i) => S.ring(f, .8, .09, 'triangle', .12 + i * .07)); },
        take: () => { S.ring(420, .1, .1, 'triangle', 0, 620); S.hiss(.12, .06, 2500, 1500); }, stitch: () => S.hiss(.05, .03, 3500 * r, 2500, 2), light: () => { S.ring(988, 1.6, .05); S.ring(1480, 1.2, .025, 'sine', .12); }, scratch: () => S.hiss(.35, .1, 2400 * r, 1500, 1.4), splash: () => { S.hiss(.9, .5, 900, 200); S.ring(90, .4, .4, 'sine', 0, 40); }, creak: () => S.ring(260 * r, .3, .025, 'sawtooth', 0, 210),
        /* Silent Night, first line */ tree: () => S.music([[392, 1.5], [440, .5], [392, 1], [329.6, 3], [392, 1.5], [440, .5], [392, 1], [329.6, 3]], .42, .05), /* O Come All Ye Faithful, slowly */ sky: () => { S.music([[392, 1], [392, 2], [293.7, 1], [392, 1], [440, 2], [293.7, 2], [493.9, 1], [440, 1], [493.9, 1], [523.3, 1], [493.9, 2], [440, 1], [392, 1], [392, 4]], .62, .055, 1); [98, 147, 196].forEach(f => S.ring(f, 12, .06)); }
      }; if (K[k]) K[k]();
    }
  };
})();
