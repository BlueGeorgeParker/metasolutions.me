(function () {
  const C = 40, grid = new Map(), list = [], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], key = (x, z) => x * 4096 + z; let stamp = 0;
  function put(mid, axes, half) {
    const b = { mid, A: axes, half, seen: 0 }; list.push(b); const rx = [0, 1, 2].reduce((m, i) => m + Math.abs(axes[i][0]) * half[i], 0), rz = [0, 1, 2].reduce((m, i) => m + Math.abs(axes[i][2]) * half[i], 0); b.top = mid[1] + [0, 1, 2].reduce((m, i) => m + Math.abs(axes[i][1]) * half[i], 0); b.low = 2 * mid[1] - b.top;
    for (let x = Math.floor((mid[0] - rx) / C); x <= Math.floor((mid[0] + rx) / C); x++) for (let z = Math.floor((mid[2] - rz) / C); z <= Math.floor((mid[2] + rz) / C); z++) { const k = key(x, z), L = grid.get(k); if (L) L.push(b); else grid.set(k, [b]); }
  }
  function box(P, a0, a1, t0, t1, h0, h1) {
    const a = (a0 + a1) / 2, t = (t0 + t1) / 2, h = (h0 + h1) / 2, ends = [[P(a0, t, h), P(a1, t, h)], [P(a, t0, h), P(a, t1, h)], [P(a, t, h0), P(a, t, h1)]], axes = [], half = []; for (const [p, q] of ends) { const d = sub(q, p), l = Math.hypot(...d); if (l < .02) return; axes.push(d.map(x => x / l)); half.push(l / 2); } put(P(a, t, h), axes, half);
  }
  const near = p => grid.get(key(Math.floor(p[0] / C), Math.floor(p[2] / C))) || [];
  function ball(c, r) {
    const out = []; for (const b of near(c)) { if (c[1] - r > b.top || c[1] + r < b.low) continue; const d = sub(c, b.mid), q = b.A.map(a => dot(d, a)); if (q.some((x, i) => Math.abs(x) > b.half[i] + r)) continue; const e = q.map((x, i) => Math.min(b.half[i], Math.max(-b.half[i], x))); let v = q.map((x, i) => x - e[i]), l = Math.hypot(...v), deep;
      if (l > 1e-4) { if (l >= r) continue; deep = r - l; v = v.map(x => x / l); } else { let i = 0; for (const j of [1, 2]) if (b.half[j] - Math.abs(q[j]) < b.half[i] - Math.abs(q[i])) i = j; deep = r + Math.min(.6, b.half[i] - Math.abs(q[i])); v = [0, 0, 0]; v[i] = Math.sign(q[i]) || 1; e[i] = v[i] * b.half[i]; }
      const w = (v, o) => [0, 1, 2].map(k => (o ? o[k] : 0) + b.A[0][k] * v[0] + b.A[1][k] * v[1] + b.A[2][k] * v[2]); out.push({ n: w(v), deep, p: w(e, b.mid) }); } return out;
  }
  function ray(o, d, len) {
    let best = null; for (const b of near(o)) { if (o[1] - len > b.top || o[1] + len < b.low) continue; const s = sub(o, b.mid); let t0 = 0, t1 = best ? best.d : len, ax = -1, sg = 0; for (let i = 0; i < 3 && t0 <= t1; i++) { const p = dot(s, b.A[i]), v = dot(d, b.A[i]); if (Math.abs(v) < 1e-9) { if (Math.abs(p) > b.half[i]) t1 = -1; continue; } let u = (-b.half[i] - p) / v, w = (b.half[i] - p) / v; if (u > w) [u, w] = [w, u]; if (u > t0) { t0 = u; ax = i; sg = -Math.sign(v); } t1 = Math.min(t1, w); } if (t0 <= t1 && ax >= 0) best = { d: t0, n: b.A[ax].map(x => x * sg) }; } return best;
  }
  globalThis.SCENERY = { put, box, ball, ray, list };
})();
