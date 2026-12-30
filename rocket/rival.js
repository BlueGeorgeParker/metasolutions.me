(function () {
  const N = NUM, T = TRACK, { clamp, dot } = PHYS;
  const between = ([a, b]) => a + Math.random() * (b - a), speedOf = k => Math.hypot(...k.v), mid = (d, u) => { const e = T.edges(d, u); return (e[0] + e[1]) / 2; };
  function make(k, order) { return { k, order, rest: N.rival.firstRest + order * 2.5, phase: 'drive', time: 0, side: null, saveIn: 0, saving: 0, tired: 0, pace: 0, aim: null, limit: 99, need: 0, off: -3.2, look: 0, nudge: 0 }; }
  function wayAt(R, s) { const k = R.k, a = JOB.way(k, s - 6, R.off), b = JOB.way(k, s, R.off), c = JOB.way(k, s + 6, R.off), m = (c - a) / 12; return { t: b, m, bend: (a + c - 2 * b) / 36 / Math.pow(1 + m * m, 1.5) + dot(T.frame(s).K, T.frame(s).R) }; }
  function hold(R, dt) {
    const k = R.k, f = k.f, v = Math.max(5, dot(k.v, f.T)), w = wayAt(R, k.s + v * .12), next = wayAt(R, k.s + v * .3), drift = dot(k.v, f.R), heading = Math.atan2(-dot(k.A[2], f.R), Math.max(.2, -dot(k.A[2], f.T)));
    if (R.aim === null) R.aim = k.t - w.t; R.aim -= clamp(R.aim, -7 * dt, 7 * dt); const goal = w.t + R.aim + R.nudge, miss = goal - k.t - drift * .12 + (w.m * v - drift) * -.25;
    const want = Math.atan(next.m) + clamp((goal - k.t) * .05 - (drift - w.m * v) * .012, -.2, .2), most = PHYS.steerMost(k, next.bend), spin = -dot(k.w, f.N) - w.bend * v; R.miss = goal - k.t; R.slip = drift - w.m * v;
    k.want.steer = clamp((want - heading) * 7 + next.bend * 5.6 / most - spin * .22, -1, 1); return { w, next, v };
  }
  function brakeFor(k, R, v) {
    let most = 99; for (let d = 6; d < 110; d += 13) { const b = Math.abs(wayAt(R, k.s + d).bend); if (b < .004) continue; const fit = Math.sqrt((N.grip * N.gravity * .85 + N.side.thrust * N.rival.nerve * clamp((k.fuel - 10) / 40, 0, 1)) / b); most = Math.min(most, Math.sqrt(fit * fit + 2 * 15 * Math.max(0, d - 8))); } return most;
  }
  function lanes(R, all, dt) {
    const k = R.k; R.look -= dt; if (R.look > 0) return; R.look = .15; if (JOB.onShort(k, k.s, JOB.section(k.s)) && k.deck && !k.deck.street) { R.slow = 99; return; }
    const v = dot(k.v, k.f.T), here = T.offset(k.s, k.t); let best = 1e9, pick = R.off, wait = 99; const cost = off => {
      let sum = Math.abs(off - R.off) * .1 + Math.abs(off - here) * .06 + (off > 0 ? 1.1 : 0) + (off < -9 ? .5 : 0), slow = 99; const see = (s, o, vs, wide, long) => { const g = T.ahead(k.s, s) - long; if (g > 150 || g < -2 * long - 7 || Math.abs(o - off) > wide) return; const rel = v - vs; if (g < 7) { if (Math.abs(g + long) < long + 7) sum += 5; } if (rel <= 0 && g > 9) return; const when = Math.max(0, g - 7) / Math.max(1, rel); if (when < 3.2) sum += (3.2 - when) * 3; if (when < (globalThis.BREAK ? 1.8 : 1.1) && vs > 0 && Math.abs(o - here) < 3) slow = Math.min(slow, vs + Math.max(0, g - 9) * .8); };
      for (const o of TRAFFIC.cars) if (!o.gone && !o.free) see(o.s, o.off, o.vs, 2.9 + (o.size - 1.15), 0); for (const g of TRAFFIC.giants) if (g.way || k.on !== g) { if (g.way && g.kind !== 'stilt') see(g.s, g.off, g.vs, g.half + 1.7, g.long); }
      for (const o of all) if (o !== k && !o.lost && Math.abs(o.h - k.h) < 4) see(o.s, T.offset(o.s, o.t), dot(o.v, o.f.T), 3, 0); return [sum, slow]; };
    for (const off of [-11.2, -8.2, -5.7, -3.2, 0, 3.2, 8.2]) { const [x, y] = cost(off); if (x < best - 1e-6) { best = x; pick = off; wait = y; } } if (pick !== R.off) { R.aim = k.t - JOB.way(k, k.s, pick) - R.nudge; R.off = pick; } R.slow = wait;
  }
  const JUMPS = { 'cable 1': .42, 'flyover 1': .16 };
  function pilot(R, all, dt) {
    const k = R.k, w = k.want, d = k.deck || T.deck('street'), f = k.f; w.left = w.right = w.boost = w.jump = w.noseUp = w.noseDown = false; R.need = 0; lanes(R, all, dt); R.sit = k.wheels === 0 && Math.abs(dot(k.v, f.N)) < 1.5 ? (R.sit || 0) + dt : 0;
    const { w: here, next, v } = hold(R, dt); R.limit = Math.min(brakeFor(k, R, v), R.slow || 99); R.wrong = dot(k.A[2], f.T) > -.25 && k.wheels ? (R.wrong || 0) + dt : 0; if (R.wrong > .8) { PHYS.putBack(k, all); R.wrong = 0; R.aim = null; return true; }
    const air = k.wheels === 0 && R.sit < .6, u = T.along(d, k.s), left = d.street ? 1e9 : d.b - u, g = N.gravity * f.N[1];
    if (!air) {
      const push = v * v * next.bend * .9 + clamp(R.miss * 2 - R.slip * 1.2, -9, 9) * (Math.abs(R.miss) > 1.2 ? 1 : .3), grip = N.grip * N.gravity * .85; R.need = push; if (Math.abs(push) > grip && k.fuel > 6) { if (push > 0) w.left = true; else w.right = true; }
      if (d.name === 'flyover 1' && left < 175 && v < 56 && Math.abs(R.miss) < 3) w.boost = true; if (JUMPS[d.name] && left < v * JUMPS[d.name]) w.jump = true; return left < v * 1.4 && !!JUMPS[d.name] || d.name === 'flyover 1';
    }
    const e = d.street ? d : d.next, eu = T.along(e, k.s), n = T.edges(e, e.street ? k.s + v * .4 : clamp(eu + v * .4, e.a, e.b)), h = k.h - 1.25 - n[2], rise = dot(k.v, f.N), drift = dot(k.v, f.R), fall = (rise + Math.sqrt(Math.max(0, rise ** 2 + 2 * g * h))) / g, reach = e.street ? -1 : (e.a - eu) / v, heading = Math.atan2(-dot(k.A[2], f.R), -dot(k.A[2], f.T));
    w.steer = clamp((Math.atan(next.m) - heading) * 5 + dot(k.w, f.N) * 1.5, -1, 1); const aim = clamp(JOB.way(k, k.s + v * Math.min(.6, fall), R.off), n[0] + 2.4, n[1] - 2.4), slip = drift - next.m * v, miss = aim - k.t - slip * Math.abs(slip) / (2 * N.side.thrust);
    if (dot(k.A[1], f.N) > .3 && (Math.abs(miss) > .6 || Math.abs(slip) > 4)) { if (miss > 0) w.left = true; else w.right = true; }
    if (reach > 0 && fall * v < e.a - eu + 5) { if (rise < 5 && k.jumpLeft <= 0 && !k.jumpHeld && reach < 1.1) w.jump = true; w.boost = v < 62; }
    if (reach <= 0 && !e.street && (k.t < n[0] + .8 || k.t > n[1] - .8) && h < 2.5 && rise < 3 && k.jumpLeft <= 0 && !k.jumpHeld) w.jump = true;
    const nose = Math.asin(clamp(-dot(k.A[2], f.N), -1, 1)), tip = nose + dot(k.w, k.A[0]) * .35; if (tip < -.14) w.noseUp = true; if (tip > .16) w.noseDown = true; return true;
  }
  function throttle(k, pace, limit, coast) { const v = dot(k.v, k.f.T), top = Math.min(pace, limit); k.want.gas = v < top ? 1 : v > limit + 1 || (!coast && v > pace + 3) ? -1 : 0; }
  function drive(R, you, dt, all = [you, R.k]) {
    const k = R.k, w = k.want;
    if (k.lost || k.wrecked) { for (const x of ['left', 'right', 'boost', 'jump', 'noseUp', 'noseDown']) w[x] = false; w.gas = 1; w.steer = 0; R.phase = 'drive'; R.time = 0; R.aim = null; k.warn = null; return; }
    let foe = null, near = 1e9; for (const o of all) if (o !== k && !o.lost && o.co !== k.co) { const m = Math.abs(T.ahead(k.s, o.s)) + Math.abs(o.t - k.t) * .3; if (m < near) { near = m; foe = o; } }
    const gap = foe ? T.ahead(k.s, foe.s) : 999, across = foe ? foe.t - k.t : 0, d = k.deck || T.deck('street'), e = T.edges(d, T.along(d, k.s)), drift = dot(k.v, k.f.R), busy = pilot(R, all, dt), roll = k.roll || 0;
    R.rattled = k.hitBy > .2 ? N.rival.rattled : (R.rattled || 0) - dt; const loose = R.rattled > 0 && (k.wheels === 0 || Math.abs(roll) > .3); if (loose) w.left = w.right = w.boost = w.jump = false;
    const lead = clamp((you === k ? 0 : (you.run || 0) - (k.run || 0)) + [0, 18, -12, 34, -26][R.order % 5], -200, 200), pace = clamp((d.street ? 41 : 48) + lead * .12, N.rival.slowest, 52); R.pace = (busy ? Math.max(40, pace) : pace) - (globalThis.BREAK && !busy ? 5 : 0); throttle(k, R.pace, R.limit, false);
    const calm = !busy && Math.abs(R.need) < 8 && k.wheels > 2 && R.limit > 55; if (lead > 35 && k.fuel > 60 && calm && (R.slow || 99) > 60) w.boost = true;
    R.time -= dt; R.rest -= dt; const mate = all.some(o => o !== k && o.co === k.co && !o.lost && Math.abs(T.ahead(k.s, o.s)) < 9 && Math.abs(o.t - k.t) < 16 && Math.sign(o.t - k.t) === Math.sign(across));
    const beside = foe && Math.abs(gap) < 4.5 && Math.abs(across) > 2.8 && Math.abs(across) < 12 && Math.abs(foe.h - k.h) < 3; R.nudge = foe && R.rest < 1 && calm && Math.abs(gap) < 20 && Math.abs(across) < 14 && Math.abs(foe.h - k.h) < 3 ? clamp(across - Math.sign(across) * 4.5, -1.5, 1.5) : 0;
    if (R.phase === 'drive' && R.rest < 0 && beside && !mate && k.fuel > 40 && calm && !(globalThis.BREAK && BREAK.hurt(k))) { R.phase = 'warn'; R.time = N.rival.warn; R.side = across < 0 ? 'left' : 'right'; }
    else if (R.phase === 'warn' && R.time < 0) { R.phase = mate ? 'drive' : 'fire'; R.time = between(N.rival.burst); }
    else if (R.phase === 'fire' && (R.time < 0 || busy)) { R.phase = 'drive'; R.rest = between(N.rival.rest); }
    if (R.phase === 'fire') w[R.side] = true;
    if (loose || (!d.street && !busy && k.wheels > 0 && Math.abs(R.need) < 10)) {
      const out = k.t + drift * 0.45, danger = out > e[1] - 1.2 ? 1 : out < e[0] + 1.2 ? -1 : 0; R.saveIn = danger ? R.saveIn + dt : 0; R.tired -= dt;
      if (danger && R.saveIn > N.rival.reaction && R.tired < 0) { R.saving += dt; if (R.saving > N.rival.saveFor) { R.saving = 0; R.tired = N.rival.saveRest; } w.left = danger < 0; w.right = danger > 0; if (R.phase === 'fire') { R.phase = 'drive'; R.rest = between(N.rival.rest); } }
    }
    k.warn = R.phase === 'warn' ? R.side : null;
  }
  globalThis.RIVAL = { make, drive, pilot, throttle };
})();
