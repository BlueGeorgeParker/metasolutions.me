(function () {
  const L = LEVEL, N = NUM, { dot, add } = PHYS, groups = L.folk || [], list = [], hyp = Math.hypot, clamp = (x, a, b) => Math.min(b, Math.max(a, x)); let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, UP = [0, 1, 0];
  const REACH = 1.75, HALF = .42;
  for (const g of groups) {
    g.people = []; for (let i = 0; i < g.n; i++) { const p = { id: list.length, g, i, a: rnd(), b: rnd(), c: rnd(), d: rnd(), p: [0, -500, 0], yaw: 0, go: 0, off: [0, 0], free: 0, v: [0, 0, 0], spin: 0, turn: 0, down: 0, cross: 0, shown: true, y: 0 }; list.push(p); g.people.push(p); }
    if (g.kind === 'cross') { const d = [g.b[0] - g.a[0], g.b[2] - g.a[2]], l = hyp(...d); g.len = l; g.dir = [d[0] / l, d[1] / l]; g.mid = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2, (g.a[2] + g.b[2]) / 2]; g.reach = l / 2 + 7; g.busy = 2.2 + (l + 3) / (g.speed * .92); }
    if (g.kind === 'stroll') { const F = g.F; let lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (const f of F.frames) for (const [i, c] of [[0, 0], [1, 2]]) { lo[i] = Math.min(lo[i], f.p[c]); hi[i] = Math.max(hi[i], f.p[c]); } g.mid = [(lo[0] + hi[0]) / 2, F.frames[0].p[1], (lo[1] + hi[1]) / 2]; g.reach = hyp(hi[0] - lo[0], hi[1] - lo[1]) / 2 + 3; }
    if (g.kind === 'mill') { g.mid = g.at; g.reach = g.r + 8; for (const p of g.people) { for (let k = 0; k < 12; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd() * (g.r * g.r - g.r0 * g.r0) + g.r0 * g.r0); p.home = [g.at[0] + Math.cos(a) * r, g.at[2] + Math.sin(a) * r]; if (!g.keep || g.keep(p.home[0], p.home[1])) break; } } }
    if (g.kind === 'wait') { g.mid = g.at; g.reach = 14; for (const p of g.people) p.shown = false; }
  }
  function spot(p, t) {
    const g = p.g; let x, y, z;
    if (g.kind === 'cross') { const u = ((t + g.shift) % (2 * g.every) + 2 * g.every) % (2 * g.every), back = u >= g.every, w = u % g.every, s = clamp((w - p.a * 2.2) * g.speed * (.92 + p.b * .22) / (g.len + 1 + p.c * 2.6), 0, 1), e = back ? 1 - s : s, l = -.5 - p.c * 1.3 + e * (g.len + 1 + p.c * 2.6), o = (p.d - .5) * g.wide; x = g.a[0] + g.dir[0] * l - g.dir[1] * o; z = g.a[2] + g.dir[1] * l + g.dir[0] * o; y = g.a[1] + (g.b[1] - g.a[1]) * e; p.go = s > 0 && s < 1 ? g.speed : 0; const f = back ? -1 : 1; p.yaw = Math.atan2(-g.dir[0] * f, -g.dir[1] * f); }
    else if (g.kind === 'stroll') { const F = g.F, way = p.b < .5 ? 1 : -1, sp = g.speed * (.75 + p.c * .5); let u = p.a * F.length + way * sp * t; const T = F.length * (g.ring ? 1 : 2); u = (u % T + T) % T; let f = way; if (!g.ring && u > F.length) { u = T - u; f = -f; } const A = F.at(u), B = F.at(Math.min(F.length, u + .6)), C = F.at(Math.max(0, u - .6)), d = [B[0] - C[0], B[2] - C[2]], l = hyp(...d) || 1, o = (p.d - .5) * g.wide; x = A[0] - d[1] / l * o; z = A[2] + d[0] / l * o; y = A[1]; p.go = sp; p.yaw = Math.atan2(-d[0] * f, -d[1] * f); }
    else if (g.kind === 'mill') { const r = 1.5 + p.b * 4, w = (p.c < .5 ? 1 : -1) * 1.1 / r, a = p.a * 6.283 + w * t, stop = p.d < .35; x = p.home[0] + (stop ? 0 : Math.cos(a) * r); z = p.home[1] + (stop ? 0 : Math.sin(a) * r); y = g.at[1]; p.go = stop ? 0 : 1.1; p.yaw = stop ? p.a * 6.283 + Math.sin(t * .3 + p.b * 9) * .7 : -a + (w > 0 ? Math.PI : 0); }
    else { const f = L.fwd(g.yaw), r = L.right(g.yaw), a = (p.i % 6 - 2.5) * 1.5 + (p.a - .5) * .6, b = Math.floor(p.i / 6) * 1.2 + (p.b - .5) * .5; x = g.at[0] + f[0] * a + r[0] * b; z = g.at[2] + f[2] * a + r[2] * b; y = g.at[1]; p.go = 0; p.yaw = (g.yaw + 90) * Math.PI / 180 + (p.c - .5); }
    p.base = [x, y, z];
  }
  const settle = p => { p.p = [p.base[0] + p.off[0], p.base[1] + p.y, p.base[2] + p.off[1]]; };
  const wave = (g, t) => { const w = ((t + g.shift) % g.every + g.every) % g.every; return { wait: w > .1 && w < g.busy ? g.busy - w : 0, next: w <= .1 ? .1 - w : g.every - w }; };
  const clear = (g, t, more = 0) => { const s = wave(g, t); return !s.wait && s.next > more; };
  function tumble(p, v, by) {
    p.p = p.p || p.base; p.free = 1e-6; p.v = v; p.spin = 5 + rnd() * 8; p.turn = 0; p.down = 0; p.cross = 0; p.back = false; p.by = by; if (!by || by.cop || by.idle) return; by.people = (by.people || 0) + 1; if (PEOPLE.told) PEOPLE.told(by, 'hit', p); if (globalThis.POLICE) POLICE.report(by);
  }
  function fly(p, dt) {
    p.free += dt; if (!p.down) { p.v = add(p.v, UP, -N.gravity * dt); p.p = add(p.p, p.v, dt); p.turn += p.spin * dt; const h = SOLID.floor([p.p[0], p.p[1] + .5, p.p[2]], 1, .6); if (h && p.p[1] < h.y + .25) { p.p[1] = h.y + .25; if (p.v[1] < 0) p.v[1] *= -.3; p.v[0] *= .8; p.v[2] *= .8; p.spin *= .6; if (hyp(...p.v) < 2.2 || p.free > 3.2) { p.down = p.free; p.p[1] = h.y; } } if (p.p[1] < L.low) { p.p = p.base.slice(); p.down = p.free; } return; }
    const u = p.free - p.down; if (u > .9 && !p.cross) { p.cross = .01; if (PEOPLE.told) PEOPLE.told(p.by, 'shout', p); } if (p.cross) { p.cross += dt; if (p.by) p.yaw = Math.atan2(p.p[0] - p.by.p[0], p.p[2] - p.by.p[2]); }
    if (u > 3.4) { p.free = 0; p.cross = 0; p.down = 0; spot(p, SOLID.time); p.off = [p.p[0] - p.base[0], p.p[2] - p.base[2]]; p.y = p.p[1] - p.base[1]; p.back = true; }
  }
  function step(all, dt) {
    const t = SOLID.time, trucks = all.filter(k => !k.away && !k.lost);
    for (const g of groups) {
      let near = null; for (const k of trucks) if (hyp(k.p[0] - g.mid[0], k.p[2] - g.mid[2]) < g.reach + 34 && Math.abs(k.p[1] - g.mid[1]) < 22 + (g.kind === 'stroll' ? g.reach : 0)) (near || (near = [])).push(k); if (!near && !g.live) { g.fresh = -1; continue; } g.live = false;
      for (const p of g.people) {
        if (!p.shown) continue; if (p.free) { fly(p, dt); g.live = true; if (p.down || !near) continue; } else { spot(p, t); const l = hyp(...p.off); if (l > .02) { g.live = true; const s = Math.min(l, (p.back ? 4.5 : 1.6) * dt) / l; p.off[0] -= p.off[0] * s; p.off[1] -= p.off[1] * s; p.y -= p.y * Math.min(1, s * 1.5 + dt); if (p.back) { p.go = 3; p.yaw = Math.atan2(p.off[0], p.off[1]); } } else { p.off[0] = p.off[1] = 0; p.y = 0; p.back = false; } settle(p); }
        p.dive = Math.max(0, (p.dive || 0) - dt * 2.5); if (near) for (const k of near) meet(p, k, dt);
      }
    }
  }
  function meet(p, k, dt) {
    const dx = p.p[0] - k.p[0], dz = p.p[2] - k.p[2], d = hyp(dx, dz); if (d > 34) return; const dy = p.p[1] + .9 - k.p[1], v = hyp(k.v[0], k.v[2]);
    if (d < 6.5 && Math.abs(dy) < 5) { const q = [dx, dy, dz], x = dot(q, k.A[0]), y = dot(q, k.A[1]), z = dot(q, k.A[2]); if (Math.abs(x) < 1.35 + HALF && Math.abs(z) < 4.5 + HALF && y > -2 && y < 3.7) { if (p.free) return; const rel = hyp(k.v[0], k.v[1], k.v[2]); if (rel > 3.5 && !k.idle && !k.cop) { const s = Math.sign(x) || 1; p.off = [0, 0]; return tumble(p, [k.v[0] * .85 + k.A[0][0] * s * 4, 5 + rel * .13, k.v[2] * .85 + k.A[0][2] * s * 4], k); } const s = Math.sign(x) || 1; if (!p.free) { p.off[0] += k.A[0][0] * s * 7 * dt; p.off[1] += k.A[0][2] * s * 7 * dt; settle(p); } return; } }
    if (p.free) return;
    for (const j of PHYS.JETS) if (k.jets[j.on] && j.kind !== 'tilt' && j.kind !== 'jump' && d < 12) { const e = PHYS.exhaust(k, j, [p.p[0], p.p[1] + .9, p.p[2]], .4); if (e && e.f > 5 && hyp(...add(add(k.p, PHYS.turn(k.A, j.at)), [p.p[0], p.p[1] + .9, p.p[2]], -1)) < 6.5) { p.off = [0, 0]; return tumble(p, [e.dir[0] * 13 + k.v[0] * .3, 6, e.dir[2] * 13 + k.v[2] * .3], k); } }
    if (Math.abs(dy) > 3.2 || k.idle) return; const slow = v < 11, T = v > 2 ? [k.v[0] / v, k.v[2] / v] : [-k.A[2][0], -k.A[2][2]], z = dx * T[0] + dz * T[1], x = dx * -T[1] + dz * T[0], s = Math.sign(x) || 1, ax = Math.abs(x), t = (z - 4.6) / Math.max(4, v), wide = k.cop ? 4 : slow ? 2.9 : 2.6;
    if (z > -5 && t < (k.cop ? 1.5 : slow ? 1.1 : .75) && ax < wide && (k.cop || slow || ax > .85)) { const m = (k.cop ? 8 : slow ? 4.6 : 5.6) * dt; p.off[0] += -T[1] * s * m; p.off[1] += T[0] * s * m; p.dive = slow ? .35 : 1; p.go = 4; p.yaw = Math.atan2(T[1] * s, -T[0] * s); settle(p); if (!slow && !k.cop && ax < REACH + .5 && (p.told || 0) < PHYS.clock) { p.told = PHYS.clock + 3; if (PEOPLE.told) PEOPLE.told(k, 'leapt', p); } }
  }
  const crossings = groups.filter(g => g.kind === 'cross'), on = q => { if (q.over === undefined) { q.over = null; if (!q.on && !q.air) for (const g of crossings) { const dx = q.p[0] - g.mid[0], dz = q.p[2] - g.mid[2]; if (Math.abs(q.p[1] - g.mid[1]) < 2.5 && Math.abs(dx * g.dir[0] + dz * g.dir[1]) < g.len / 2 && Math.abs(-dx * g.dir[1] + dz * g.dir[0]) < 2.2) { q.over = g; break; } } } return q.over; };
  function place(t) { for (const p of list) if (!p.free) { spot(p, t); settle(p); } }
  globalThis.PEOPLE = { list, groups, crossings, step, spot, settle, place, wave, clear, over: on, tumble, told: null, count: () => list.length }; place(0);
})();
