(function () {
  const ON = true, L = globalThis.LEVEL, base = !!globalThis.BASE; if (!ON || new URLSearchParams(location.search).get('voices') === '0' || !L) return;
  const race = !!(L.race && globalThis.JOB && JOB.race && !L.run && !L.practice && !base); if (!base && !race) return;
  const TALK = 1.5, SHOUT = 3.2, APART = 14, AGAIN = 45, HELD = 1.2, SOON = 8, NEAR = 70;
  let now = null, want = null, who = '', ready = false;
  const clip = (who, words) => ((globalThis.VOICELINES || {})[who] || {})[words];
  function stop() { if (now) now.stop(); now = want = null; }
  function say(w, words) { stop(); who = w; if (!ready) { want = [w, words]; return; } const c = clip(w, words); if (!c) { VOICE.missing.push(w + ': ' + words); return; } SOUND.begin(); now = SOUND.clip(c, TALK); }
  globalThis.VOICE = { say, stop, get talking() { return !!(now && !now.over); }, get who() { return who; }, get ready() { return ready; }, said: [], missing: [] };
  (function wait() { if (!globalThis.G || document.getElementById('wait')) return setTimeout(wait, 100); const files = base ? ['voicelines', 'voiceroom'] : ['voicelines']; let n = 0; for (const f of files) { const s = document.createElement('script'); s.src = `levels/${f}.js`; s.async = false; s.onload = () => { if (++n < files.length) return; ready = true; if (want) say(...want); }; document.body.append(s); } })();
  if (!race) return;
  let run = null, ahead = null, since = 0, last = -99, off = false, blamed = false, done = false; const kinds = {}, turn = {};
  const far = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
  function where(d, k, least) { const m = far(d, k), side = m > 1 ? PHYS.dot(d.p.map((x, i) => x - k.p[i]), k.A[0]) / (m + 3) : 0; return [SHOUT * Math.max(least, 1 / (1 + m * m / 900)), Math.max(-1, Math.min(1, side))]; }
  function shout(kind, d, k, t, least = 0) {
    const L3 = (globalThis.VOICELINES || {}).shouts, list = L3 && L3[kind]; if (!list) return; if (!least && (t - last < APART || t - (kinds[kind] === undefined ? -99 : kinds[kind]) < AGAIN)) return;
    turn[kind] = turn[kind] === undefined ? Math.floor(Math.random() * list.length) : (turn[kind] + 1) % list.length; const words = list[turn[kind]]; stop(); now = SOUND.clip(clip('dino', words), ...where(d, k, least)); if (now) now.least = least; last = kinds[kind] = t; VOICE.said.push([kind, words, Math.round(t)]);
  }
  function watch(k) {
    const b = JOB.board, d = G.all.find(x => x.name === 'Dino'); if (!d || !b || !b.on || !k.job || !d.job) return;
    if (run !== b) { run = b; ahead = null; since = 0; last = -99; off = done = false; for (const x in kinds) delete kinds[x]; stop(); } if (b.hold > 0) return; const t = b.t;
    if (now && !now.over) now.place(...where(d, k, now.least || 0));
    if (k.job.done) { if (!done) { done = true; const O = JOB.order(); shout(O.indexOf(d) < O.indexOf(k) ? 'win' : 'lose', d, k, t, .5); } return; }
    const down = !!(d.lost || d.wrecked); if (down && !off && far(d, k) < 130 && !d.job.done) shout(blamed ? 'off' : 'fell', d, k, t); off = down; blamed = !!(d.blame && d.blame.by !== d && PHYS.clock - d.blame.at < NUM.blameFor);
    const O = JOB.order(), i = O.indexOf(d), j = O.indexOf(k); if (i < 0 || j < 0 || d.job.done) return; const first = i < j;
    if (ahead === null || t < SOON) { ahead = first; since = t; } else if (first === ahead) since = t; else if (t - since > HELD) { ahead = first; since = t; if (!d.lost && !k.lost && far(d, k) < NEAR) shout(first ? 'pass' : 'passed', d, k, t); }
  }
  const frame = HUD.frame; HUD.frame = k => { frame(k); watch(k); };
})();
