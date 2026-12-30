(function () {
  const C = 6, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const key = (x, y, z) => ((x + 1024) * 2048 + (y + 1024)) * 2048 + z + 1024, cell = x => Math.floor(x / C);
  function pile() {
    const tris = [], grid = new Map(); let stamp = 0;
    function put(a, b, c, surf) {
      const n0 = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n0); if (l < 1e-7) return; const t = { a, b, c, n: [n0[0] / l, n0[1] / l, n0[2] / l], surf, seen: 0 }; tris.push(t);
      const lo = [0, 1, 2].map(i => cell(Math.min(a[i], b[i], c[i]) - .05)), hi = [0, 1, 2].map(i => cell(Math.max(a[i], b[i], c[i]) + .05)), r = C * .87, d0 = dot(t.n, a);
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { if (Math.abs(dot(t.n, [(x + .5) * C, (y + .5) * C, (z + .5) * C]) - d0) > r) continue; const k = key(x, y, z), L = grid.get(k); if (L) L.push(t); else grid.set(k, [t]); }
    }
    function near(lo, hi, fn) { stamp++; for (let x = cell(lo[0]); x <= cell(hi[0]); x++) for (let y = cell(lo[1]); y <= cell(hi[1]); y++) for (let z = cell(lo[2]); z <= cell(hi[2]); z++) { const L = grid.get(key(x, y, z)); if (L) for (const t of L) if (t.seen !== stamp) { t.seen = stamp; fn(t); } } }
    function ray(o, d, len) {
      let best = null, far = len; const parts = Math.max(1, Math.ceil(len / 9));
      for (let p = 0; p < parts && !best; p++) { const u0 = len * p / parts, u1 = len * (p + 1) / parts, A = add(o, d, u0), B = add(o, d, u1); near([Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.min(A[2], B[2])], [Math.max(A[0], B[0]), Math.max(A[1], B[1]), Math.max(A[2], B[2])], t => {
        const e1 = sub(t.b, t.a), e2 = sub(t.c, t.a), q = cross(d, e2), det = dot(e1, q); if (Math.abs(det) < 1e-9) return; const s = sub(o, t.a), u = dot(s, q) / det; if (u < -1e-6 || u > 1.000001) return; const r = cross(s, e1), v = dot(d, r) / det; if (v < -1e-6 || u + v > 1.000001) return; const x = dot(e2, r) / det; if (x < 0 || x > far) return; far = x; best = t; }); }
      return best && { d: far, n: dot(best.n, d) > 0 ? best.n.map(x => -x) : best.n, surf: best.surf };
    }
    function closest(p, t) {
      const ab = sub(t.b, t.a), ac = sub(t.c, t.a), ap = sub(p, t.a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return t.a; const bp = sub(p, t.b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return t.b;
      const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return add(t.a, ab, d1 / (d1 - d3)); const cp = sub(p, t.c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return t.c;
      const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return add(t.a, ac, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return add(t.b, sub(t.c, t.b), (d4 - d3) / (d4 - d3 + d5 - d6)); const k = 1 / (va + vb + vc); return add(add(t.a, ab, vb * k), ac, vc * k);
    }
    function ball(c, r, out) {
      const flat = [], edge = []; near([c[0] - r, c[1] - r, c[2] - r], [c[0] + r, c[1] + r, c[2] + r], t => {
        const p = closest(c, t), d = sub(c, p), l = Math.hypot(...d); if (l >= r) return; const side = dot(sub(c, t.a), t.n);
        if (side < 0 && side > -.6 && l < -side + 1e-3) flat.push({ n: t.n, deep: r + l, p, surf: t.surf }); else if (l > 1e-4) { const n = d.map(x => x / l); (Math.abs(dot(n, t.n)) > .999 ? flat : edge).push({ n, deep: r - l, p, surf: t.surf }); } else flat.push({ n: t.n, deep: r, p, surf: t.surf }); });
      const take = h => { for (const o of out) if (dot(o.n, h.n) > .9) { if (h.deep > o.deep) Object.assign(o, h); return; } out.push(h); };
      for (const h of flat) take(h); for (const h of edge) if (!flat.some(o => Math.abs(dot(sub(h.p, o.p), o.n)) < .06)) take(h);
    }
    return { put, ray, ball, tris, near };
  }
  const still = pile(), movers = [], soft = [];
  const axes = q => { const [x, y, z, w] = q; return [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]]; };
  const out3 = (A, v) => [A[0][0] * v[0] + A[1][0] * v[1] + A[2][0] * v[2], A[0][1] * v[0] + A[1][1] * v[1] + A[2][1] * v[2], A[0][2] * v[0] + A[1][2] * v[1] + A[2][2] * v[2]], in3 = (A, v) => [dot(A[0], v), dot(A[1], v), dot(A[2], v)];
  const toWorld = (M, v) => add(out3(M.A, v), M.p), toLocal = (M, v) => in3(M.A, sub(v, M.p));
  const spin = (yaw = 0, pitch = 0, roll = 0) => { const r = Math.PI / 360, [a, b, c] = [yaw * r, pitch * r, roll * r], [sy, cy, sx, cx, sz, cz] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)]; return [cy * sx * cz + sy * cx * sz, sy * cx * cz - cy * sx * sz, cy * cx * sz - sy * sx * cz, cy * cx * cz + sy * sx * sz]; };
  const fresh = () => { const t = SOLID.time; SOLID.drawing = true; for (const m of movers) if (m.when !== t) { m.when = t; m.rough = true; const o = m.pose(t), q = o.q || spin(o.yaw, o.pitch, o.roll); m.p = o.p; m.q = q; m.A = axes(q); } SOLID.drawing = false; };
  function poseOf(m, t) { const o = m.pose(t); return { p: o.p || [0, 0, 0], A: axes(o.q || spin(o.yaw, o.pitch, o.roll)), q: o.q || spin(o.yaw, o.pitch, o.roll) }; }
  function setTime(t, dt = 1 / 120) { SOLID.time = t; if (SOLID.many && SOLID.eyes && lists && Math.abs(t - made) <= .5) { for (const k of SOLID.eyes) for (const m of around(k.p)) if (m.when !== t || m.rough) { m.was = !m.rough && Math.abs(m.when - t + dt) < 1e-7 ? { p: m.p, A: m.A, q: m.q } : poseOf(m, t - dt); m.when = t; m.rough = false; Object.assign(m, poseOf(m, t)); m.dt = dt; } return; }  for (const m of movers) { m.was = poseOf(m, t - dt); Object.assign(m, poseOf(m, t)); m.dt = dt; } }
  const CELL = 120, none = []; let lists = null, made = -1e9; const around = p => { if (!SOLID.many) return movers; if (!lists || Math.abs(SOLID.time - made) > .5) { made = SOLID.time; fresh(); lists = new Map(); for (const m of movers) { const q = add(m.p, out3(m.A, m.mid)), r = m.reach + 60; for (let x = Math.floor((q[0] - r) / CELL); x <= Math.floor((q[0] + r) / CELL); x++) for (let z = Math.floor((q[2] - r) / CELL); z <= Math.floor((q[2] + r) / CELL); z++) { const k = x * 4096 + z, l = lists.get(k); if (l) l.push(m); else lists.set(k, [m]); } } } return lists.get(Math.floor(p[0] / CELL) * 4096 + Math.floor(p[2] / CELL)) || none; };
  const velAt = (m, w) => { const l = toLocal(m, w), b = add(out3(m.was.A, l), m.was.p); const v = sub(w, b).map(x => x / m.dt); return Math.abs(v[0]) + Math.abs(v[2]) > 400 ? [0, 0, 0] : v; };
  const within = (m, c, r) => { const q = add(m.p, out3(m.A, m.mid)); return Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]) < m.reach + r; };
  const flow = (surf, n) => { if (!surf || !surf.flow) return null; return surf.flow; };
  function ray(o, d, len, skip) {
    let best = still.ray(o, d, len); if (best) best.vel = flow(best.surf); for (const g of soft) { const h = g.ray(o, d, best ? best.d : len); if (h && (!best || h.d < best.d)) best = h; }
    for (const m of around(o)) { if (m === skip || !within(m, o, len)) continue; const h = m.pile.ray(toLocal(m, o), in3(m.A, d), best ? best.d : len); if (h && (!best || h.d < best.d)) { best = { d: h.d, n: out3(m.A, h.n), surf: h.surf, mover: m, vel: velAt(m, add(o, d, h.d)) }; const f = flow(h.surf); if (f) best.vel = add(best.vel, out3(m.A, f)); } }
    return best;
  }
  function ball(c, r) {
    const out = []; still.ball(c, r, out); for (const h of out) h.vel = null; for (const g of soft) g.ball(c, r, out);
    for (const m of around(c)) { if (!within(m, c, r)) continue; const L = []; m.pile.ball(toLocal(m, c), r, L); for (const h of L) { const p = toWorld(m, h.p); out.push({ n: out3(m.A, h.n), deep: h.deep, p, surf: h.surf, mover: m, vel: velAt(m, p) }); } }
    return out;
  }
  const clear = (a, b) => { const d = sub(b, a), l = Math.hypot(...d); return !ray(a, d.map(x => x / l), l); };
  const floor = (p, up = 1.5, down = 60) => { const h = ray([p[0], p[1] + up, p[2]], [0, -1, 0], up + down); return h ? { y: p[1] + up - h.d, n: h.n, surf: h.surf, mover: h.mover, vel: h.vel } : null; };
  globalThis.SOLID = { pile, still, movers, soft, around, ray, ball, clear, floor, setTime, fresh, velAt, toWorld, toLocal, poseOf, spin, axes, out3, in3, time: 0, v: { add, sub, dot, cross, norm } };
})();
