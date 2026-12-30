(function () {
  const C = NUM.police, { dot, add } = PHYS, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), cops = [], tell = (k, what, x) => { if (POLICE.told) POLICE.told(k, what, x); };
  function make(i) { const k = PHYS.make('Police ' + (i + 1)); k.id = 'police' + i; k.cop = true; k.co = 2; k.idle = false; const c = { k, R: RIVAL.make(k, i), after: null, wait: 0, i }; cops.push(c); hide(c); return k; }
  function hide(c) { const k = c.k; k.away = true; k.lost = false; k.p = k.p0 = [0, -900 - c.i * 30, 0]; k.v = [0, 0, 0]; k.w = [0, 0, 0]; k.q = k.q0 = [0, 0, 0, 1]; k.A = PHYS.axes(k.q); k.f = k.f || { p: k.p, T: [0, 0, -1], R: [1, 0, 0], N: [0, 1, 0], K: [0, 0, 0] }; for (const j in k.jets) k.jets[j] = false; for (const w in k.want) k.want[w] = typeof k.want[w] === 'number' ? 0 : false; c.after = null; c.R.pts = null; }
  function report(k) { if (k.cop) return; const was = k.wanted || 0; k.wanted = Math.min(C.most, was > 0 ? was + C.more : C.first); k.crimes = (k.crimes || 0) + 1; if (!was) k.lead = 0; tell(k, was > 0 ? 'more' : 'wanted'); }
  function trail(k) { const P = k.trail || (k.trail = []), l = P[P.length - 1]; if (k.places !== k.trailAt) { k.trailAt = k.places; P.length = 0; } const h = k.wheels ? 0 : 1, d = l && P.length ? far(l.at, k.p) : 9; if (d > 3) { const y = k.p[1] - (h ? 1.2 : 1.3); P.push({ p: [k.p[0], y, k.p[2]], at: k.p, do: {}, air: !!h, v: Math.hypot(...k.v), n: k.up }); if (P.length > 90) P.shift(); } }
  function call(c, k) {
    const P = k.trail || []; let i = Math.max(0, P.length - 34); for (; i < P.length - 9; i++) if (!P[i].air && !P[i + 1].air && P[i].n[1] > .85 && !cops.some(o => o !== c && !o.k.away && far(o.k.p, P[i].at) < 12)) break; if (i >= P.length - 9) return false;
    const a = P[i].p, b = P[i + 2].p; PHYS.set(c.k, a, Math.atan2(a[0] - b[0], a[2] - b[2]) * 180 / Math.PI, Math.max(18, Math.min(40, P[i].v))); c.k.away = false; c.k.fuel = 100; c.k.p0 = c.k.p; c.k.q0 = c.k.q; c.after = k; c.R = RIVAL.make(c.k, c.i); c.stuck = 0; c.slow = 0; tell(k, 'coming', c); return true;
  }
  function step(all, dt) {
    const bad = all.filter(k => !k.cop && (k.wanted || 0) > 0 && !k.idle); for (const k of all) if (!k.cop) { trail(k); if (k.wanted > 0) { k.wanted -= dt; if (k.wanted <= 0) { k.wanted = 0; k.caught = 0; tell(k, 'lost'); } } }
    for (const c of cops) {
      c.wait -= dt; if (c.after && (!(c.after.wanted > 0) || c.after.job && c.after.job.done)) { if (!c.leave) c.leave = 3; } if (c.leave) { c.leave -= dt; if (c.leave <= 0) { c.leave = 0; hide(c); c.wait = 1; } }
      if (c.k.away) { if (c.wait < 0 && bad.length) { const k = bad.slice().sort((a, b) => (b.id === 'you') - (a.id === 'you') || cops.filter(o => o.after === a).length - cops.filter(o => o.after === b).length || b.wanted - a.wanted)[0]; if (!k.lost && !k.wrecked && !(c.i && k.wanted > C.first - 2.5 && k.crimes < 2)) call(c, k); c.wait = .6; } continue; }
      chase(c, all, dt);
    }
    for (const k of bad) { const by = cops.find(c => !c.k.away && c.after === k && far(c.k.p, k.p) < 9.5); k.caught = by && Math.hypot(...k.v) < 5 && !k.wrecked && !k.lost ? (k.caught || 0) + dt : Math.max(0, (k.caught || 0) - dt * 2); if (k.caught > C.hold) { k.caught = 0; k.wanted = 0; tell(k, 'arrest'); if (JOB.send) JOB.send(k, 'arrest'); if (k.job) k.job.boxes = 0; k.crimes = 0; if (globalThis.BREAK) BREAK.fresh(k); } }
  }
  function chase(c, all, dt) {
    const k = c.k, t = c.after, R = c.R, w = k.want; if (!t || k.lost) { if (k.lost) { hide(c); c.wait = 1.2; } return; } const P = t.trail || [], d = far(k.p, t.p); c.slow = Math.hypot(...k.v) < 4 && d > 9 ? c.slow + dt : 0;
    if ((d > 170 || c.slow > 1.6 || t.lost && d > 60) && !c.leave) { hide(c); c.wait = d > 170 ? .1 : .7; return; }
    let i = 0, b = 1e9; P.forEach((q, n) => { const x = far(q.at, k.p); if (x < b) { b = x; i = n; } }); const lead = Math.min(.8, d / 45), at = add(t.p, t.v, lead), open = d < 34 && Math.abs(t.p[1] - k.p[1]) < 2.5 && SOLID.clear(add(k.p, [0, 1, 0]), add(t.p, [0, 1, 0]));
    const pts = open ? [] : P.slice(i); if (open) { const n = Math.max(2, Math.ceil(d / 3)), a = [k.p[0], k.p[1] - 1.3, k.p[2]]; for (let j = 0; j <= n; j++) pts.push({ p: add(a, add([at[0], t.p[1] - 1.3, at[2]], a, -1), j / n), do: {} }); }
    if (pts.length < 3) { const f = k.A[2].map(x => -x), a = [k.p[0], k.p[1] - 1.3, k.p[2]]; pts.length = 0; for (let j = 0; j < 5; j++) pts.push({ p: add(a, f, j * 3), do: {} }); } RIVAL.follow(R, pts); R.pace = Math.max(16, Math.hypot(...t.v) + (d > 40 ? 16 : d > 16 ? 9 : 5)); RIVAL.steer(R, all, dt); if (c.leave) { w.gas = -1; w.boost = false; return; }
    if (k.wheels > 2 && Math.abs(w.steer) < .35 && (d > 32 || d < 22 && open) && k.fuel > 30 && Math.hypot(...k.v) < R.pace) w.boost = true;
    if (open && Math.abs(t.f.T[0] * k.f.T[0] + t.f.T[2] * k.f.T[2]) > .7) { const e = add(t.p, k.p, -1), x = dot(e, k.f.R), z = dot(e, k.f.T); if (Math.abs(z) < 5 && Math.abs(x) < 6 && k.fuel > 40) w[x > 0 ? 'left' : 'right'] = true; }
  }
  globalThis.POLICE = { cops, make, report, step, out: all => all.filter(k => !k.away), clear() { for (const c of cops) { hide(c); c.wait = 0; c.leave = 0; } }, forget(k) { k.wanted = 0; k.caught = 0; k.crimes = 0; k.people = 0; k.trail = []; }, told: null };
})();
