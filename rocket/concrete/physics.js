(function () {
  const N = NUM, T = TRACK;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const W = 2.7, H = 3.4, LONG = 9;
  const INERTIA = [(H * H + LONG * LONG) / 12, (W * W + LONG * LONG) / 12, (W * W + H * H) / 12 * 1.5];
  const WHEELS = [[-1.2, -0.25, -3.1], [1.2, -0.25, -3.1], [-1.2, -0.25, 3.1], [1.2, -0.25, 3.1]];
  const REST = 1.12, SPRING = 34, DAMP = 3.4;
  const HULL = []; for (const x of [-1.3, 1.3]) for (const y of [-0.62, 2.8]) for (const z of [-4.4, 4.4]) HULL.push([x, y, z]);
  const BALLS = []; for (const y of [0.7, 1.5]) for (const z of [-3.1, 0, 3.1]) BALLS.push([0, y, z]);
  const BALL = 1.35;
  const JETS = [
    { on: 'frontLeft',  side: 'left',  kind: 'side', at: [-1.4, 0.35, -2.4], dir: [-1, 0, 0], share: 0.5 },
    { on: 'backLeft',   side: 'left',  kind: 'side', at: [-1.4, 0.35, 2.4],  dir: [-1, 0, 0], share: 0.5 },
    { on: 'frontRight', side: 'right', kind: 'side', at: [1.4, 0.35, -2.4],  dir: [1, 0, 0],  share: 0.5 },
    { on: 'backRight',  side: 'right', kind: 'side', at: [1.4, 0.35, 2.4],   dir: [1, 0, 0],  share: 0.5 },
    { on: 'boost', kind: 'boost', at: [-0.7, 0.1, 4.6],   dir: [0, 0, 1],  share: 0.5 },
    { on: 'boost', kind: 'boost', at: [0.7, 0.1, 4.6],    dir: [0, 0, 1],  share: 0.5 },
    { on: 'jump',  kind: 'jump',  at: [0, -0.6, -2.8],    dir: [0, -1, 0], share: 0.5 },
    { on: 'jump',  kind: 'jump',  at: [0, -0.6, 2.8],     dir: [0, -1, 0], share: 0.5 },
    { on: 'noseUp',   kind: 'tilt', at: [0, -0.5, -4.2], dir: [0, -1, 0] },
    { on: 'noseUp',   kind: 'tilt', at: [0, 2.8, 4.2],   dir: [0, 1, 0] },
    { on: 'noseDown', kind: 'tilt', at: [0, 2.0, -4.2],  dir: [0, 1, 0] },
    { on: 'noseDown', kind: 'tilt', at: [0, -0.5, 4.2],  dir: [0, -1, 0] },
    { on: 'reverse', kind: 'reverse', at: [-1.0, 0.12, -4.62], dir: [-0.5, 0, -0.866], share: 0.5 },
    { on: 'reverse', kind: 'reverse', at: [1.0, 0.12, -4.62],  dir: [0.5, 0, -0.866], share: 0.5 },
    { on: 'tiltLeft',  kind: 'tilt', at: [1.3, -0.5, 0],  dir: [0, -1, 0] },
    { on: 'tiltLeft',  kind: 'tilt', at: [-1.2, 2.8, 0],  dir: [0, 1, 0] },
    { on: 'tiltRight', kind: 'tilt', at: [-1.3, -0.5, 0], dir: [0, -1, 0] },
    { on: 'tiltRight', kind: 'tilt', at: [1.2, 2.8, 0],   dir: [0, 1, 0] },
  ];
  const NOZZLES = JETS.filter(j => j.kind === 'side').map(j => [j.on, j.side]);
  function axes(q) {
    const [x, y, z, w] = q;
    return [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
            [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
            [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]];
  }
  const turn = (A, v) => [A[0][0] * v[0] + A[1][0] * v[1] + A[2][0] * v[2], A[0][1] * v[0] + A[1][1] * v[1] + A[2][1] * v[2], A[0][2] * v[0] + A[1][2] * v[1] + A[2][2] * v[2]];
  function make(name) {
    return { name, p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], F: [0, 0, 0], M: [0, 0, 0], A: null,
      want: { gas: 0, steer: 0, left: false, right: false, frontLeft: false, backLeft: false, frontRight: false, backRight: false,
        boost: false, reverse: false, jump: false, noseUp: false, noseDown: false, tiltLeft: false, tiltRight: false },
      jets: { frontLeft: false, backLeft: false, frontRight: false, backRight: false, boost: false, reverse: false, jump: false, noseUp: false, noseDown: false, tiltLeft: false, tiltRight: false },
      steer: 0, fuel: N.tank, dry: false, jumpLeft: 0, jumpHeld: false, wheels: 0, squash: [0, 0, 0, 0], s: 0, t: 0, h: 0, f: null, lane: 1, lastS: 0, falls: 0, gone: 0, stuck: 0, upsideDown: 0, near: false, hitBy: 0, lost: false };
  }
  function turnOf(X, Y, Z) {
    const m = X[0] + Y[1] + Z[2]; let q;
    if (m > 0) { const r = Math.sqrt(m + 1) * 2; q = [(Y[2] - Z[1]) / r, (Z[0] - X[2]) / r, (X[1] - Y[0]) / r, r / 4]; }
    else if (X[0] > Y[1] && X[0] > Z[2]) { const r = Math.sqrt(1 + X[0] - Y[1] - Z[2]) * 2; q = [r / 4, (Y[0] + X[1]) / r, (Z[0] + X[2]) / r, (Y[2] - Z[1]) / r]; }
    else if (Y[1] > Z[2]) { const r = Math.sqrt(1 + Y[1] - X[0] - Z[2]) * 2; q = [(Y[0] + X[1]) / r, r / 4, (Z[1] + Y[2]) / r, (Z[0] - X[2]) / r]; }
    else { const r = Math.sqrt(1 + Z[2] - X[0] - Y[1]) * 2; q = [(Z[0] + X[2]) / r, (Z[1] + Y[2]) / r, r / 4, (X[1] - Y[0]) / r]; }
    return q;
  }
  function place(k, s, t, speed) {
    const f = T.frame(s), h = T.under(...T.point(s, t, .5), s); k.deck = h.deck || k.deck || T.deck('street'); k.p = T.point(s, t, (h.road ? h.top : 0) + 1.3); const m = k.deck.street ? T.slant(s) : 0, F = T.norm(f.T.map((x, i) => x + f.R[i] * m));
    const q = turnOf(T.cross(F, f.N), f.N, F.map(x => -x)); k.places = (k.places || 0) + 1;
    k.q = q; k.A = axes(q); k.v = F.map(x => x * speed); k.w = [0, 0, 0]; k.s = T.wrap(s); k.t = t; k.h = 1.3; k.f = f; k.lastS = k.s; k.lane = t; k.steer = 0; k.upsideDown = k.stuck = k.gone = k.jumpLeft = 0; k.lost = false; k.wheels = 4; k.fuel = N.tank; k.flew = false; k.moved = true; k.on = null; k.blame = null; k.by2 = null;
  }
  function putBack(k, all) { k.backs = (k.backs || 0) + 1;
    let s = T.wrap(k.lastS - 10), t = 0; const busy = (s, t) => all.some(o => o !== k && !o.lost && Math.abs(T.ahead(o.s, s)) < 13 && Math.abs(o.t - t) < 3.4) || globalThis.TRAFFIC && (TRAFFIC.cars.some(c => !c.gone && Math.abs(T.ahead(c.s, s) + (c.vs || 0) * -.4) < 16 && Math.abs((c.t || 0) - t) < 3.2) || TRAFFIC.giants.some(g => Math.abs(T.ahead(g.s, s)) < g.long + 14 && Math.abs(g.t - t) < g.half + 2.5));
    find: for (let i = 0; i < 14; i++) { for (const off of [-3.2, -8.2, 0, -11]) { t = T.lane(s, off); if (!busy(s, t)) break find; } s = T.wrap(s - 9); }
    place(k, s, t, N.backSpeed);
  }
  function push(k, f, at) { k.F = add(k.F, f); const m = cross(add(at, k.p, -1), f); k.M = add(k.M, m); }
  const speedAt = (k, at) => add(k.v, cross(k.w, add(at, k.p, -1)));
  const winds = s => (T.slant(s + 4) - T.slant(s - 4)) / 8 / Math.pow(T.wide(s), 3);
  const bendAt = k => dot(k.f.K, k.f.R) + (k.deck && k.deck.street ? winds(k.s) : 0);
  function steerMost(k, way) {
    const bend = bendAt(k); return N.steerMax + (N.steerFast - N.steerMax) * Math.pow(clamp(Math.hypot(k.v[0], k.v[2]) / N.topSpeed, 0, 1), 0.55) + (way * bend > 0 ? Math.abs(bend) * N.steerBend : 0);
  }
  function decide(k, all, dt) {
    const w = k.want, j = k.jets;
    if (k.fuel <= 0) k.dry = true; if (k.fuel > 12) k.dry = false;
    if (w.jump && !k.jumpHeld && k.fuel > 8 && k.jumpLeft <= 0) k.jumpLeft = N.jump.time;
    k.jumpHeld = w.jump; k.jumpLeft -= dt;
    const ok = !k.dry; for (const [n, side] of NOZZLES) j[n] = (w[n] || w[side]) && ok; j.boost = w.boost && ok; j.jump = k.jumpLeft > 0; j.noseUp = w.noseUp && ok; j.noseDown = w.noseDown && ok; j.reverse = w.reverse && ok; j.tiltLeft = w.tiltLeft && ok; j.tiltRight = w.tiltRight && ok;
    let burn = 0; for (const [n] of NOZZLES) if (j[n]) burn += N.side.fuel / 2; if (j.boost) burn += N.boost.fuel * (1 + N.boost.upFuel * steep(k)); if (j.jump) burn += N.jump.fuel; if (j.reverse) burn += N.reverse.fuel; if (j.noseUp || j.noseDown) burn += N.tilt.fuel; if (j.tiltLeft || j.tiltRight) burn += N.tilt.fuel;
    k.near = !k.lost && all.some(o => o !== k && !o.lost && Math.hypot(o.p[0] - k.p[0], o.p[1] - k.p[1], o.p[2] - k.p[2]) < N.nearDistance);
    k.fuel = clamp(k.fuel + (burn ? -burn : k.near ? N.refillNear : N.refill) * dt, 0, N.tank);
    const most = steerMost(k, w.steer);
    k.steer += clamp(w.steer * most - k.steer, -dt * 1.6 * (0.25 + most), dt * 1.6 * (0.25 + most));
  }
  const under = (x, y, z, s) => { const g = T.under(x, y, z, s); return globalThis.TRAFFIC ? TRAFFIC.over(g) : g; };
  function wheels(k) {
    const [r, u, b] = k.A, f = [-b[0], -b[1], -b[2]]; k.wheels = 0;
    k.on = null; let along = dot(k.v, f);
    WHEELS.forEach((local, i) => {
      const m = add(k.p, turn(k.A, local)), g = under(...m, k.s); k.squash[i] = 0;
      if (!g.road) return; const face = dot(u, g.n); if (face < 0.35) return;
      const d = (g.h - g.top) * dot(g.f.N, g.n) / face; if (d > REST || d < -0.7) return;
      if (g.giant && !k.on) { k.on = g.giant; along = dot(add(k.v, g.vel, -1), f); } const c = add(m, u, -d), vc = g.vel ? add(speedAt(k, c), g.vel, -1) : speedAt(k, c), sq = Math.min(REST - d, 0.75);
      const load = Math.max(0, SPRING * sq + (sq > 0.5 ? 140 * (sq - 0.5) : 0) - DAMP * dot(vc, g.n)); k.wheels++; k.squash[i] = sq;
      push(k, g.n.map(x => x * load), c);
      const a = i < 2 ? k.steer : 0, fw = add([f[0] * Math.cos(a), f[1] * Math.cos(a), f[2] * Math.cos(a)], r, Math.sin(a));
      let side = cross(fw, g.n); const sl = Math.hypot(...side) || 1; side = side.map(x => x / sl); const go = cross(g.n, side);
      const slip = dot(vc, side), grip = N.grip * load * (i < 2 ? 1 : N.backGrip), hold = clamp(-slip * 3.6, -grip, grip);
      let drive = 0; const gas = k.want.gas;
      if (gas > 0) drive = along < N.topSpeed ? N.engine * (1 - 0.6 * Math.max(0, along) / N.topSpeed) : 0;
      else if (gas < 0) drive = along > 1 ? -N.brake : along > -N.reverseSpeed ? -7 : 0;
      else drive = -clamp(along, -1, 1) * 1.5;
      if (along > N.topSpeed) drive -= (along - N.topSpeed) * 0.35;
      push(k, side.map((x, n) => x * hold + go[n] * drive / 4), add(c, u, 0.7));
    });
  }
  function hull(k) {
    for (const local of HULL) {
      const c = add(k.p, turn(k.A, local)), g = under(...c, k.s); if (!g.road) continue;
      const deep = g.top - g.h; if (deep <= 0 || deep > 1.6) continue;
      const vc = g.vel ? add(speedAt(k, c), g.vel, -1) : speedAt(k, c), vn = dot(vc, g.n), press = Math.max(0, 130 * deep - 5 * vn), slide = add(vc, g.n, -vn), sp = Math.hypot(...slide) || 1;
      push(k, g.n.map((x, i) => x * press - slide[i] / sp * Math.min(press * 0.45, sp * 4)), c);
    }
  }
  function solid(k) {
    for (const ball of BALLS) {
      const c = add(k.p, turn(k.A, ball)), g = T.locate(...c, k.s); if (globalThis.TRAFFIC) TRAFFIC.press(k, ball, c, g);
      for (const o of T.solids) {
        const p = T.nearest(o, g); if (!p) continue; let r = add(c, p, -1), l = Math.hypot(...r); if (l >= BALL) continue;
        if (l < 1e-3) { r = g.f.T.map(x => -x); l = 1; }
        const n = r.map(x => x / l), deep = l === 1 && r[0] === -g.f.T[0] ? BALL : BALL - l, vn = dot(speedAt(k, p), n), wall = o.h0 !== undefined;
        push(k, n.map(x => x * (wall ? Math.max(0, 260 * deep - 34 * Math.min(0, vn) - 4 * Math.max(0, vn)) : Math.min(260, Math.max(0, 110 * deep - 5 * vn)))), p);
        if (vn < -4) { k.bumped = Math.max(k.bumped || 0, -vn * .5); k.hard = Math.max(k.hard || 0, -vn); k.sparks = p; }
      }
    }
  }
  function exhaust(k, j, c, size) {
    const J = N[j.kind], dir = turn(k.A, j.dir), from = add(k.p, turn(k.A, j.at)), rel = add(c, from, -1), far = dot(rel, dir); if (far < 0 || far > J.reach) return null;
    const off = Math.hypot(...add(rel, dir, -far)), wide = size + 0.5 + (J.wide - 0.5) * far / J.reach; return off > wide ? null : { dir, f: J.thrust * j.share * J.hit * 0.36 * (1 - (far / J.reach) ** 2) * (1 - (off / wide) ** 2) };
  }
  const steep = k => Math.max(0, -k.A[2][1]);
  function jets(k, all) {
    k.jets.any = false;
    for (const j of JETS) {
      if (!k.jets[j.on]) continue; k.jets.any = true; if (j.kind === 'tilt') continue;
      const J = N[j.kind], dir = turn(k.A, j.dir), from = add(k.p, turn(k.A, j.at)), thrust = J.thrust * j.share * (j.kind === 'boost' ? 1 + J.up * steep(k) : 1);
      k.F = add(k.F, dir, -thrust);
      if (j.kind === 'side') k.M = add(k.M, k.A[1], j.at[2] * -j.dir[0] * thrust * N.side.spin);
      for (const o of all) {
        if (o === k || Math.hypot(...add(o.p, k.p, -1)) > J.reach + 9) continue;
        for (const ball of BALLS) { const c = add(o.p, turn(o.A, ball)), e = exhaust(k, j, c, BALL); if (e) { push(o, e.dir.map(x => x * e.f), c); if (e.f > .8) o.blame = { by: k, at: PHYS.clock }; o.hitBy = Math.min(1, o.hitBy + e.f * 0.004); } }
      }
    }
    if (k.jets.noseUp || k.jets.noseDown) k.M = add(k.M, k.A[0], (k.jets.noseUp ? 1 : 0) * N.tilt.turn * INERTIA[0] - (k.jets.noseDown ? 1 : 0) * N.tilt.turn * INERTIA[0]);
    if (k.jets.tiltLeft !== k.jets.tiltRight) k.M = add(k.M, k.A[2], (k.jets.tiltLeft ? 1 : -1) * N.tilt.side * INERTIA[2]);
  }
  function bump(a, b) {
    if (Math.hypot(...add(a.p, b.p, -1)) > 11) return;
    let worst = 0;
    for (const i of BALLS) for (const j of BALLS) {
      const ca = add(a.p, turn(a.A, i)), cb = add(b.p, turn(b.A, j)), d = add(cb, ca, -1), l = Math.hypot(...d); if (l >= BALL * 2 || l < 1e-4) continue;
      const n = d.map(x => x / l), c = add(ca, d, 0.5), vn = dot(add(speedAt(b, c), speedAt(a, c), -1), n), deep = BALL * 2 - l;
      const f = Math.max(0, 90 * deep - 5 * vn); push(b, n.map(x => x * f), c); push(a, n.map(x => -x * f), c); worst = Math.max(worst, -vn);
    }
    if (worst > 2) { a.blame = { by: b, at: PHYS.clock }; b.blame = { by: a, at: PHYS.clock }; a.hard = Math.max(a.hard || 0, worst); b.hard = Math.max(b.hard || 0, worst); }
    if (worst > 1.5) { a.bumped = Math.max(a.bumped || 0, worst); b.bumped = Math.max(b.bumped || 0, worst); }
  }
  function move(k, dt) {
    const A = k.A, air = k.wheels === 0;
    const U = k.f.N, roll = Math.atan2(dot(A[0], U), dot(A[1], U));
    k.roll = roll; if (!k.lost) k.M = add(k.M, A[2], -(k.jets.tiltLeft !== k.jets.tiltRight ? 0 : clamp(roll * 9, -3.2, 3.2)) * INERTIA[2] - dot(k.w, A[2]) * 1.4 * INERTIA[2]);
    const free = k.lost ? 0 : air ? 1 : clamp((Math.abs(k.f.R[1]) - .35) / .35, 0, 1), bend = air ? 0 : dot(k.f.K, k.f.R) * dot(k.v, k.f.T);
    if (free) k.M = add(k.M, A[1], free * (-k.want.steer * N.airTurn - (dot(k.w, A[1]) + bend) * 3) * INERTIA[1]);
    k.v = add(k.v, k.F, dt);
    const L = [0, 1, 2].map(i => dot(k.M, A[i]) / INERTIA[i]);
    for (let i = 0; i < 3; i++) k.w = add(k.w, A[i], L[i] * dt);
    const slow = Math.exp(-(air ? 1.1 : 0.5) * dt); k.w = k.w.map(x => x * slow);
    const drag = Math.exp(-0.02 * dt); k.v = [k.v[0] * drag, k.v[1], k.v[2] * drag];
    k.p = add(k.p, k.v, dt);
    const [x, y, z, w] = k.q, [a, b, c] = k.w, h = dt / 2;
    const q = [x + h * (a * w + b * z - c * y), y + h * (b * w + c * x - a * z), z + h * (c * w + a * y - b * x), w - h * (a * x + b * y + c * z)], l = Math.hypot(...q);
    k.q = q.map(n => n / l); k.A = axes(k.q);
  }
  function step(all, dt) {
    PHYS.clock += dt;
    for (const k of all) { k.F = [0, -N.gravity, 0]; k.M = [0, 0, 0]; k.hitBy = Math.max(0, k.hitBy - dt * 2.5); if (k.remote) REMOTE.carry(k, REMOTE.now, dt); else decide(k, all, dt); }
    for (const k of all) { if (!k.remote) { wheels(k); hull(k); solid(k); } if (!k.away) jets(k, all); }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) bump(all[i], all[j]);
    if (globalThis.TRAFFIC) TRAFFIC.step(all, dt);
    for (const k of all) {
      if (k.remote) continue;
      move(k, dt); const g = T.under(...k.p, k.s), lim = T.around(g.s); k.s = g.s; k.t = g.t; k.h = g.h; k.f = g.f;
      if (k.wheels === 0) k.flew = true;
      if (!k.lost && (k.h < lim[2] - 5 || k.t < lim[0] - 14 || k.t > lim[1] + 14)) { k.lost = true; k.falls++; k.gone = 0; if (globalThis.JOB) JOB.fell(k); }
      if (!k.lost && k.wheels > 1 && g.deck) { if ((g.deck !== k.deck || k.on !== k.was) && k.flew) { k.fuel = Math.min(N.tank, k.fuel + N.landing); k.landed = 1; } k.flew = false; k.deck = g.deck; k.was = k.on; k.lastS = g.s; k.lane = g.t; }
      const speed = Math.hypot(...k.v); if (k.lost) k.gone += dt;
      k.upsideDown = dot(k.A[1], k.f.N) < 0.45 && !k.lost && speed < 14 ? k.upsideDown + dt : 0;
      k.stuck = k.want.gas > 0 && speed < 2.5 && !k.lost ? k.stuck + dt : 0;
      if (k.gone > N.fallTime && k.lost || k.upsideDown > 1.6 || k.stuck > 1.5) { if (k.upsideDown > 1.6 && globalThis.JOB) JOB.fell(k); putBack(k, all); }
      if (k.ranAt !== undefined) k.run = (k.run || 0) + T.ahead(k.ranAt, k.s); k.ranAt = k.s;
      if (globalThis.JOB) JOB.watch(k, dt);
    }
  }
  globalThis.PHYS = { make, place, putBack, step, axes, turn, JETS, WHEELS, REST, BALLS, BALL, dot, add, clamp, cross, push, speedAt, exhaust, steerMost, bendAt, winds, turnOf, clock: 0 };
})();
