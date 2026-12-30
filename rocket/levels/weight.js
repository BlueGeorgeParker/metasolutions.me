(function () {
  const OF = { bikes: .4, pods: .7, bendy: .8, fire: .8, lorry: 1, tipper: 1.2, tanker: 1.3, carrier: 1.6, wide: 2.2, train: 2.6, pipe: 3, silos: 4, sleeper: 7 };
  const FAR = 13, SIDE = 4, TURN = 24, G = 15, E = Math.E;
  const now = (x, v, w, u) => { const k = Math.exp(-w * u), b = v + w * x; return [(x + b * u) * k, (b - w * (x + b * u)) * k]; };
  const rate = (v, most, least) => Math.max(least, Math.abs(v) / (E * most));
  function state(s, t) { const u = Math.max(-.02, t - s.t), a = now(s.x[0], s.v[0], s.w[0], u), b = now(s.x[1], s.v[1], s.w[1], u), c = now(s.x[2], s.v[2], s.w[2], u), h = s.y + s.up * u - G * u * u / 2; return { a, b, c, h: Math.max(0, h), up: h > 0 || u < 1e-6 ? s.up - G * u : 0 }; }
  function give(m, kind) {
    const weight = OF[kind]; if (!weight) return m; const plain = m.pose; m.weight = weight; m.shove = null;
    m.pose = t => { const o = plain(t), s = m.shove; if (!s) return o; if (t - s.t > 12) { m.shove = null; return o; } const q = state(s, t), y = (o.yaw || 0) * Math.PI / 180, f = [-Math.sin(y), -Math.cos(y)], r = [-f[1], f[0]]; return Object.assign({}, o, { p: [o.p[0] + f[0] * q.a[0] + r[0] * q.b[0], o.p[1] + q.h, o.p[2] + f[1] * q.a[0] + r[1] * q.b[0]], yaw: (o.yaw || 0) + q.c[0] }); };
    return m;
  }
  function push(m, F, at, dt) {
    const t = SOLID.time, q = m.shove ? state(m.shove, t) : { a: [0, 0], b: [0, 0], c: [0, 0], h: 0, up: 0 }, A = m.A, k = dt / m.weight, f = [-A[2][0], -A[2][2]], r = [A[0][0], A[0][2]], along = (F[0] * f[0] + F[2] * f[1]) * k, across = (F[0] * r[0] + F[2] * r[1]) * k * .6; if (Math.abs(along) + Math.abs(across) < 1e-4) return;
    const l = SOLID.toLocal(m, at), long = Math.max(8, m.reach * 2), spin = (across / .6 * l[2] + along * l[0]) * 12 / (long * long) * 180 / Math.PI * .7;
    const v = [q.a[1] + along, q.b[1] + across, q.c[1] + spin], up = q.up + Math.min(5, Math.hypot(along, across) * .22 / Math.max(.6, m.weight)); m.shove = { t, x: [q.a[0], q.b[0], q.c[0]], v, w: [rate(v[0], Math.max(5, FAR - Math.abs(q.a[0])), .5), rate(v[1], Math.max(2, SIDE - Math.abs(q.b[0])), .8), rate(v[2], Math.max(8, TURN - Math.abs(q.c[0])), .9)], y: q.h, up: Math.min(6, up) };
  }
  const share = m => m && m.weight ? m.weight / (1 + m.weight) : 1;
  globalThis.WEIGHT = { of: OF, give, push, share };
})();
