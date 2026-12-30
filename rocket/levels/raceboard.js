(function () {
  if (!JOB.race) return; const $ = id => document.getElementById(id), el = (id, tag = 'div') => { const e = document.createElement(tag); if (id) e.id = id; return e; }, TH = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th'), time = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  const css = el('', 'style'); css.textContent = '#clock{position:fixed;left:50%;top:22px;transform:translateX(-50%);background:#0b2438e0;border-radius:10px;padding:8px 22px;text-align:center;min-width:230px;font-variant-numeric:tabular-nums}#clock b{font-size:30px;display:block;line-height:1.15}#clock.lost{background:#a2203c}#big{font-size:32px;line-height:1.2;top:120px;left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:46vw;text-align:center}#big.n{font-size:120px;font-weight:700}'; document.head.append(css); const clock = el('clock'), b = el('', 'b'), w = el('', 'span'); clock.append(b, w); document.body.append(clock);
  const B = globalThis.BOARD = { target: null, way: null, at: 0 }; let next = 0, was = -1, best = 0;
  JOB.passed = (k, g) => { if (k !== G.you) return; next = 0; const j = k.job, m = JOB.gates; if (j.done) { SOUND.finish(); HUD.say(`${TH(JOB.order().indexOf(k) + 1)} in ${time(j.finish)}`, 6); return; } if (JOB.O.sprint || j.n < 2 || (j.n - 1) % m) { SOUND.gate(); return; } SOUND.ring(); const t = j.marks[j.n - 1] - j.marks[j.n - 1 - m], lap = (j.n - 1) / m; HUD.say(`Lap ${lap}: ${time(t)}${best && t < best ? ', your best' : ''}${lap === JOB.O.laps - 1 ? '. Last lap' : ''}`, 2.5); best = best ? Math.min(best, t) : t; };
  JOB.threw = (by, k) => { if (by === G.you) HUD.pop('You knocked off ' + k.name, 0, true); else if (k === G.you) HUD.pop(by.name + ' knocked you off', 0, false); };
  HUD.frame = k => {
    HUD.sweep(); const R = JOB.board, j = k.job; if (!R || !j) return; const t = performance.now(), g = JOB.gate(k); if (!R.on) best = 0;
    if (t > next) { next = t + 400; const p = JOB.plan(k, { ok: e => e.kind === 'safe' }); if (p) { B.way = p; B.at = 0; } B.target = g; R.open = g ? [{ a: g }] : []; }
    const n = R.on && R.hold > 0 ? Math.ceil(R.hold) : 0; if (n !== was) { if (n) { SOUND.count(n); HUD.say(String(n), 1.05); } else if (was > 0) { SOUND.count(0); HUD.say('Go', .8); } $('big').className = n ? 'n' : ''; was = n; }
    const all = R.on ? JOB.order() : [], place = all.indexOf(k) + 1, lost = JOB.missed(k); clock.className = lost ? 'lost' : '';
    b.textContent = !place ? L.title : `${TH(place)} of ${all.length}`; w.textContent = j.done ? `${time(j.finish)}. Enter to race again` : !R.on ? `${JOB.O.sprint ? 'One run, top to bottom' : JOB.O.laps + ' laps'}. The countdown starts when you drive` : lost ? 'You missed a gate. R takes you back to it' : `${JOB.O.sprint ? `Gate ${j.n} of ${JOB.gates}` : `Lap ${JOB.lapOf(k)} of ${JOB.O.laps}`}   ${time(R.t)}`;
    let most = 0; HUD.panel(all.map((q, i) => ({ id: q.id, name: q.name, co: q.co, note: q.job.done ? time(q.job.finish) : i ? '+' + (most = Math.max(most, JOB.gap(all[0], q))).toFixed(1) : '' })), all.length ? 'Seconds behind the leader' : 'On the grid', 'you');
  };
  const L = LEVEL;
})();
