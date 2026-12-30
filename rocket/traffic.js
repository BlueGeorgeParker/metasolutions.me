(function () {
  const N = NUM, T = TRACK, { dot, add, turn, clamp } = PHYS, L = T.LEN, cars = [], giants = []; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const JAM = [650, 960], bend = s => Math.max(T.ease(1010, 1060, s) * (1 - T.ease(1130, 1170, s)), T.ease(1260, 1310, s) * (1 - T.ease(1380, 1420, s)), T.ease(2460, 2510, s) * (1 - T.ease(2820, 2860, s)));
  const RAW = [s => (18 - 4 * bend(s)) * (1 - (1 - 6 / 18) * T.ease(JAM[0] - 60, JAM[0] + 20, s) * (1 - T.ease(JAM[1] - 10, JAM[1] + 60, s))), s => 23 - 6 * bend(s)], PACE = RAW.map(v => s => (v(s) - 26 * Math.min(.3, Math.abs(PHYS.winds(s)) * 6)) / T.wide(s));
  const TABLE = PACE.map(v => { const at = [0], step = 4, n = Math.ceil(L / step); for (let i = 0; i < n; i++) at.push(at[i] + L / n / v((i + .5) * L / n)); return { at, n, total: at[n] }; });
  function where(way, time) { const { at, n, total } = TABLE[way]; let x = (time % total + total) % total, a = 0, b = n; while (b - a > 1) { const m = a + b >> 1; if (at[m] <= x) a = m; else b = m; } const s = (a + (x - at[a]) / (at[b] - at[a])) * L / n; return way ? L - s : s; }
  const paceAt = (way, s) => PACE[way](way ? T.wrap(s) : s), trips = (way, time) => Math.floor(time / TABLE[way].total);
  const KINDS = [0, 1, 2, 3, 4, 5, 0, 3, 5, 4, 6, 7, 8, 9, 6, 7, 10, 11, 8, 9];
  const BIG = [[{ at: 14, kind: 'hauler' }, { at: 47, kind: 'hauler' }, { at: 75, kind: 'hauler' }], [{ at: 12, kind: 'stilt' }, { at: 33, kind: 'hauler' }]], TURNS = [84, 46];
  TURNS.forEach((n, way) => { const gap = TABLE[way].total / n; for (let i = 0; i < n; i++) {
    const g = BIG[way].find(b => Math.abs(i - b.at) <= (way ? 1 : 3)); if (g) { if (g.at === i) giants.push({ id: giants.length, giant: true, kind: g.kind, way, base: i * gap, off: way ? 5.7 : -5.7, half: g.kind === 'stilt' ? 5 : 4.2, long: g.kind === 'stilt' ? 26 : 36, top: g.kind === 'stilt' ? 9.4 : 6.2, under: g.kind === 'stilt' ? 5.3 : 0, slope: 21 }); continue; }
    const kind = KINDS[Math.floor(rnd() * KINDS.length)], lane = way ? (rnd() < .5 ? 2 : 3) : (rnd() < .5 ? 0 : 1); cars.push({ id: cars.length, look: kind, co: kind === 6 ? 0 : kind === 7 ? 1 : undefined, way, lane, off: T.LANES[lane], base: (i + (rnd() - .5) * .5) * gap, free: 0, gone: false, mine: false, size: kind === 9 ? 1.5 : 1.15, p: [0, 0, 0], v: [0, 0, 0], spin: 0, trip: 0 }); } });
  function ride(c, h) {
    c.s = where(c.way, c.base + TRAFFIC.time); const f = T.frame(c.s), m = T.slant(c.s), l = Math.hypot(1, m), d = c.way ? -1 : 1, F = f.T.map((x, i) => (x + f.R[i] * m) / l * d); c.t = T.lane(c.s, c.off); c.speed = paceAt(c.way, c.s); c.p = T.point(c.s, c.t, h); c.f = { T: F, N: f.N, R: T.cross(F, f.N) }; c.v = F.map(x => x * c.speed * l); c.vs = c.speed * d;
  }
  const drive = c => { const trip = trips(c.way, c.base + TRAFFIC.time); c.gone = c.gone && trip === c.trip; if (!c.gone) c.trip = trip; if (c.gone) return; ride(c, .75); c.axis = [0, 1, 0]; c.angle = 0; };
  function knock(c, v, mine, by) { if (!c.free) { c.free = 1e-6; const r = [rnd() - .5, rnd() - .5, rnd() - .5], l = Math.hypot(...r); c.axis = r.map(x => x / l); c.angle = 0; if (by && !by.remote && c.co !== undefined && globalThis.JOB) JOB.van(by, c.co); } c.v = v; c.spin = Math.min(11, 2 + Math.hypot(...v) * .12); c.mine = mine; if (mine) { c.told = false; c.by = by; } }
  function step(all, dt) {
    TRAFFIC.time += dt; for (const g of giants) ride(g, 0); const near = all.filter(k => !k.away);
    for (const c of cars) {
      if (!c.free) { drive(c); if (c.gone) continue; }
      else {
        c.free += dt; c.v = add(c.v, [0, -N.gravity, 0], dt); c.p = add(c.p, c.v, dt); c.angle += c.spin * dt; const g = T.under(...c.p, c.s); c.s = g.s;
        if (g.road && g.h < g.top + .7 && g.h > g.top - 1.5) { const vn = dot(c.v, g.f.N); if (vn < 0) { c.v = add(c.v, g.f.N, -1.35 * vn); c.v = c.v.map(x => x * .93); c.spin *= .7; } c.p = add(c.p, g.f.N, g.top + .7 - g.h); c.v = c.v.map(x => x * Math.exp(-1.1 * dt)); }
        if (c.free > 5) { c.free = 0; c.gone = true; c.trip = trips(c.way, c.base + TRAFFIC.time); continue; }
        if (c.mine) for (const o of cars) if (o !== c && !o.free && !o.gone && Math.abs(T.ahead(o.s, c.s)) < 3 && Math.hypot(...add(o.p, c.p, -1)) < 2.4) knock(o, add(add(o.v, c.v, .5), [0, 3, 0]), true, c.by);
      }
      for (const k of near) {
        const r0 = add(k.p, c.p, -1), d0 = Math.hypot(...r0); if (d0 > 24) continue;
        if (!k.remote) close(k, c, d0);
        if (d0 < 8) for (const ball of PHYS.BALLS) {
          const b = add(k.p, turn(k.A, ball)), low = add(b, k.A[1], -.7), r = add(c.p, low, -1), l = Math.hypot(...r); if (l > PHYS.BALL + c.size || l < 1e-3) continue; const n = r.map(x => x / l), rel = dot(add(c.v, k.v, -1), n); if (rel > -1 && c.free) continue;
          knock(c, add(add(c.v, n, Math.max(3, -rel * 1.25)), [0, 4 + Math.min(7, -rel * .3), 0]), !k.remote, k); k.sparks = c.p; if (!k.remote) { k.v = add(k.v, n, Math.max(-3.5, rel * N.ram)); k.bumped = Math.max(k.bumped || 0, Math.min(9, -rel * .4)); k.rammed = (k.rammed || 0) + 1; k.hard = Math.max(k.hard || 0, -rel); if (globalThis.BREAK) BREAK.hit(k, n.map(x => -x), Math.min(27, -rel * NUM.breakable.car), c.p, 'car'); if (k.by2) k.by2.delete(c.id); } break;
        }
        for (const j of PHYS.JETS) { if (!k.jets[j.on] || j.kind === 'tilt') continue; const e = PHYS.exhaust(k, j, c.p, c.size); if (e && e.f > .8) knock(c, add(add(c.v, e.dir, e.f * 9 * dt), [0, c.free ? 5 * dt : 2.5, 0]), !k.remote, k); }
      }
    }
  }
  function close(k, c, d) {
    const M = k.by2 || (k.by2 = new Map()), was = M.get(c.id); if (c.free || k.lost) { M.delete(c.id); return; } const fast = Math.abs(dot(add(c.v, k.v, -1), k.f.T));
    if (d < 9 && (was === undefined || d < was)) M.set(c.id, d); else if (was !== undefined && d > was + 3) { M.delete(c.id); if (was < 1.35 + 1 + N.close.gap && fast > N.close.speed && Math.abs(k.h - 1.2) < 2.5) { k.fuel = Math.min(k.tank || N.tank, k.fuel + N.close.fuel); k.passed = (k.passed || 0) + 1; } }
  }
  const roofAt = (g, u) => g.kind === 'stilt' ? g.top : g.top * clamp((g.long - Math.abs(u)) / g.slope, 0, 1);
  function over(q) {
    for (const g of giants) { const u = T.ahead(g.s, q.s); if (Math.abs(u) > g.long) continue; const off = T.offset(q.s, q.t) - g.off; if (Math.abs(off) > g.half) continue; const top = roofAt(g, u); if (top > q.h + 1.6 || q.road && top <= q.top) continue;
      const m = g.kind === 'stilt' || g.long - Math.abs(u) > g.slope ? 0 : -Math.sign(u) * g.top / g.slope; q.road = true; q.top = top; q.vel = g.v; q.giant = g; q.n = m ? T.norm([0, 1, 2].map(i => q.f.N[i] - q.f.T[i] * m)) : q.f.N; } return q;
  }
  function press(k, ball, c, q) {
    for (const g of giants) { const u = T.ahead(g.s, q.s); if (Math.abs(u) > g.long + .5) continue; const off = T.offset(q.s, q.t) - g.off, side = Math.sign(off) || 1, R = g.f.R.map(x => x * (g.way ? -1 : 1)); let n = null, deep = 0;
      if (g.kind === 'stilt') { const leg = Math.abs(off) - (g.half - .4), way = Math.sign(leg) || 1; if (q.h < g.under && Math.abs(leg) < .4 + PHYS.BALL) { n = R.map(x => x * side * way); deep = .4 + PHYS.BALL - Math.abs(leg); } else if (Math.abs(off) < g.half + .5 && q.h > g.under - PHYS.BALL && q.h < g.under + 1.5) { n = q.f.N.map(x => -x); deep = q.h - g.under + PHYS.BALL; } }
      else if (Math.abs(off) < g.half + PHYS.BALL && q.h < roofAt(g, u) - .2 && Math.abs(off) > g.half - 2 && Math.abs(T.offset(k.s, k.t) - g.off) > g.half - .4) { n = R.map(x => x * side); deep = g.half + PHYS.BALL - Math.abs(off); }
      if (!n) continue; const at = add(c, n, -PHYS.BALL), vn = dot(add(PHYS.speedAt(k, at), g.v, -1), n); PHYS.push(k, n.map(x => x * Math.max(0, 200 * Math.min(deep, .3) - 30 * Math.min(0, vn) - 4 * Math.max(0, vn))), at); if (vn < -4) { k.bumped = Math.max(k.bumped || 0, Math.min(9, -vn * .5)); k.hard = Math.max(k.hard || 0, -vn); k.sparks = at; if (globalThis.BREAK) BREAK.hit(k, n, -vn, at, true); } }
  }
  function ceiling(s, t, h) { let r = 1e9; for (const g of giants) if (g.kind === 'stilt' && g.under > h && Math.abs(T.ahead(g.s, s)) < g.long + 4 && Math.abs(T.offset(s, t) - g.off) < g.half) r = g.under; return r; }
  const r2 = x => Math.round(x * 100) / 100;
  function news() { const out = []; for (const c of cars) if (c.mine && c.free && !c.told) { c.told = true; out.push([c.id, ...c.p, ...c.v, ...c.axis, c.spin].map(r2)); } return out; }
  function hear(list) { if (!Array.isArray(list)) return; for (const m of list.slice(0, 40)) { const c = Array.isArray(m) && m.length === 11 && m.every(x => typeof x === 'number' && isFinite(x) && Math.abs(x) < 1e5) && cars[m[0]]; if (!c) continue; if (!c.free) { c.free = 1e-6; c.angle = 0; c.s = T.locate(m[1], m[2], m[3], c.s).s; } c.gone = false; c.p = m.slice(1, 4); c.v = m.slice(4, 7); c.axis = m.slice(7, 10); c.spin = m[10]; c.mine = false; } }
  globalThis.TRAFFIC = { cars, giants, step, over, press, ceiling, roofAt, JAM, time: 0, news, hear }; cars.forEach(drive); giants.forEach(g => ride(g, 0));
})();
