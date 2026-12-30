(function () {
  if (!globalThis.BREAKABLE && !(globalThis.location && new URLSearchParams(location.search).get('breakable') === '1')) return;
  const N = NUM, C = N.breakable, T = TRACK, AR = !!T.arena, { dot, add } = PHYS, PARTS = ['left', 'right', 'nose', 'tail'], items = [], tell = (k, what, x) => { if (BREAK.told) BREAK.told(k, what, x); };
  const whole = k => { k.parts = { left: 1, right: 1, nose: 1, tail: 1 }; k.owes = { left: 0, right: 0, nose: 0, tail: 0 }; k.insured = {}; k.pull = 0; k.blow = null; }, parts = k => k.parts || (whole(k), k.parts), broken = k => PARTS.filter(p => parts(k)[p] <= 0).length, hurt = k => PARTS.some(p => parts(k)[p] < 1);
  const working = k => !k.idle && !k.lost && !k.remote && !k.wrecked && k.job && !k.job.done && (!JOB.board || JOB.board.on);
  function hit(k, n, v, at, wall) {
    if (v < C.soft || !working(k) || (k.spared || 0) > PHYS.clock) return; const x = -dot(n, k.A[0]), y = -dot(n, k.A[1]), z = -dot(n, k.A[2]); if (y < -.7) return;
    const part = y > .7 ? 'roof' : Math.abs(x) > Math.abs(z) ? x < 0 ? 'left' : 'right' : z < 0 ? 'nose' : 'tail', b = k.blow; if (b && b.v >= v) return; k.blow = { v, part, n, wall, side: at ? Math.sign(dot(add(at, k.p, -1), k.A[0])) || 1 : 1, ends: b ? b.ends : PHYS.clock + .12 };
  }
  const covered = (k, b) => { const s = k.blame; return b.wall === 'truck' || !!s && s.by !== k && s.push >= N.shove && PHYS.clock - s.at < N.blameFor; };
  function harmed(k, p, to, free) { const q = parts(k), was = q[p]; q[p] = Math.max(0, to); if (free) k.insured[p] = k.insured[p] || q[p] < was; else k.owes[p] += was - q[p]; }
  function charge(k, list, what) { const b = k.bill || { sum: 0, insured: false, what }; if (k.bill) b.what = 'all'; for (const p of list) { b.sum += k.owes[p] * C.repair; b.insured = b.insured || !!k.insured[p]; k.owes[p] = 0; k.insured[p] = false; } k.bill = b; }
  function present(k) { const b = k.bill; k.bill = null; if (!JOB.race && JOB.send && !(JOB.board && JOB.board.over)) JOB.send(k, 'repair', { bill: Math.round(b.sum / 5) * 5, insured: b.insured, part: b.what }); }
  const afford = (e, bill) => -Math.min(bill, Math.max(0, e.pay)) || 0;
  function land(k) {
    if (JOB.fares) JOB.knock(k, k.blow.v);
    const b = k.blow, q = parts(k), was = PARTS.filter(p => q[p] <= 0), harm = (b.v - C.soft) / (C.breaks - C.soft); k.blow = null; for (const p of b.part === 'roof' ? ['left', 'right'] : [b.part]) harmed(k, p, q[p] - harm * (b.part === 'roof' ? .6 : 1), covered(k, b)); BREAK.count.hits++; if (BREAK.log) BREAK.log(k, b);
    if (b.part === 'nose' && q.nose <= 0 && !k.pull) k.pull = b.side; for (const p of PARTS) if (q[p] <= 0 && !was.includes(p)) { BREAK.count[p] = (BREAK.count[p] || 0) + 1; tell(k, 'broke', p); }
    if (b.wall === true && b.v > C.wreck || broken(k) === 4) return wreck(k, covered(k, b)); if (b.v > C.spill) spill(k, b.v > C.spill * 2 ? 2 : 1, b.n); else tell(k, 'knock', harm);
  }
  function spill(k, n, way = [0, 0, 0]) {
    if (JOB.race) return; n = Math.min(n, k.job.boxes || 0); if (!n) return; if (!k.job.out) k.job.boxes -= n; BREAK.count.spilt += n; const r = () => Math.random() - .5;
    for (let i = 0; i < n; i++) { if (items.length >= C.most) items.shift(); items.push({ p: add(k.p, k.A[1], 2.6), v: [k.v[0] * .55 + way[0] * 5 + r() * 9, Math.max(0, k.v[1]) * .5 + 6 + r() * 3, k.v[2] * .55 + way[2] * 5 + r() * 9], by: k, age: 0, turn: Math.random() * 6, spin: r() * 9, s: k.s, still: false, who: k.job.out && k.job.out() }); } tell(k, 'spilt', n);
  }
  function wreck(k, free) { for (const p of PARTS) harmed(k, p, 0, free); BREAK.count.wrecks++; spill(k, 99); k.wrecked = C.out; k.placed = k.places; k.v = add(k.v.map(x => x * .5), [0, 1, 0], 7); k.w = k.w.map(x => x + (Math.random() - .5) * 5); tell(k, 'wreck'); if (JOB.fell) JOB.fell(k); }
  const fix = k => { if (!hurt(k)) return; charge(k, PARTS, 'all'); whole(k); tell(k, 'fixed', 'all'); };
  function mend(k) { const q = parts(k), p = PARTS.slice().sort((a, b) => q[a] - q[b])[0]; if (q[p] >= 1) return; charge(k, [p], p); q[p] = 1; if (p === 'nose') k.pull = 0; tell(k, 'fixed', p); }
  function heard(k, what) { if (what === 'loaded' || what === 'back') fix(k); else if (what === 'order' || what === 'onTime' || what === 'late' || what === 'gate' || what === 'empty') mend(k); }
  function fresh(k) { whole(k); k.bill = null; k.wrecked = 0; k.spared = 0; k.placed = k.places; }
  function limit(k, j) { const q = parts(k); if (q.left <= 0) j.frontLeft = j.backLeft = false; if (q.right <= 0) j.frontRight = j.backRight = false; if (q.nose <= 0) j.reverse = false; if (q.tail <= 0) j.boost = false; }
  const pull = k => k.pull ? k.pull * C.pull : 0;
  const ground = o => { if (AR) { const h = SOLID.floor(o.p, 1.2, .3); return h && { y: h.y, n: h.n, vel: h.vel }; } const g = T.under(...o.p, o.s); o.s = g.s; return g.road && g.h < g.top + .3 && g.h > g.top - 2 ? { y: o.p[1] + g.top - g.h, n: g.n || g.f.N, vel: g.vel } : null; };
  function step(all, dt) {
    for (const k of all) { if (k.bill) present(k); if (k.blow && PHYS.clock > k.blow.ends) { if (working(k)) land(k); else k.blow = null; }
      if (k.wrecked) { k.wrecked -= dt; if (k.wrecked <= 0 || k.places !== k.placed) { const moved = k.places !== k.placed; k.wrecked = 0; if (!moved) PHYS.putBack(k, all); charge(k, PARTS, 'new'); whole(k); tell(k, 'fixed', 'new'); } } if (k.places !== k.placed) { k.placed = k.places; k.spared = PHYS.clock + 1.2; } }
    for (let i = items.length - 1; i >= 0; i--) { const o = items[i]; o.age += dt; if (o.age > C.lie || o.p[1] < (AR ? LEVEL.low : -400)) { items.splice(i, 1); continue; }
      if (!o.still || (o.look = (o.look || 0) + 1) % 12 === 0) { const g = ground(o); if (!g) o.still = false; else { const y = g.y + C.half; if (o.p[1] < y) { const vn = dot(o.v, g.n); o.p = [o.p[0], y, o.p[2]]; if (vn < 0) o.v = add(o.v, g.n, -1.3 * vn); o.v = o.v.map(x => x * Math.exp(-3.2 * dt)); o.spin *= Math.exp(-3 * dt); if (g.vel) o.p = add(o.p, g.vel, dt * (o.still ? 12 : 1)); o.still = Math.hypot(...o.v) < .6; } } }
      if (!o.still) { o.v = add(o.v, [0, -N.gravity, 0], dt); o.p = add(o.p, o.v, dt); o.turn += o.spin * dt; }
      if (o.age > .9) for (const k of all) { if (!working(k) || k === o.by && o.age < 1.4 || k.job.boxes >= C.carry || Math.abs(k.p[1] - o.p[1]) > 4 || o.who && Math.hypot(...k.v) > 14) continue; const d = add(o.p, k.p, -1); if (Math.abs(dot(d, k.A[0])) < 2.9 && Math.abs(dot(d, k.A[2])) < 5.6) { items.splice(i, 1); if (o.who) k.job.take(o.who); else k.job.boxes++; BREAK.count.taken++; if (JOB.send) JOB.send(k, 'found', { own: k === o.by }); tell(k, 'found', o.by); break; } } }
  }
  globalThis.BREAK = { PARTS, items, hit, step, heard, mend, limit, pull, hurt, broken, fresh, wreck, spill, parts, afford, bad: k => broken(k) > 1, told: null, count: { hits: 0, spilt: 0, taken: 0, wrecks: 0 }, clear() { items.length = 0; } };
})();
