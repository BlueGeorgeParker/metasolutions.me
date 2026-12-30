(function () {
  const N = NUM, T = TRACK, { dot, clamp, axes } = PHYS, JET = ['frontLeft', 'backLeft', 'frontRight', 'backRight', 'boost', 'jump', 'noseUp', 'noseDown'], NEW = ['reverse', 'tiltLeft', 'tiltRight'], LATE = .4, GONE = 1.5;
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], back = q => [-q[0], -q[1], -q[2], q[3]];
  const roadTurn = f => PHYS.turnOf(f.R, f.N, f.T.map(x => -x)), r3 = x => Math.round(x * 1000) / 1000;
  function pack(k, time) {
    let bits = 0; JET.forEach((j, i) => { if (k.jets[j]) bits |= 1 << i; }); NEW.forEach((j, i) => { if (k.jets[j]) bits |= 1 << 14 + i; }); if (k.lost) bits |= 256; if (k.warn === 'left') bits |= 512; if (k.warn === 'right') bits |= 1024; bits |= ((k.places || 0) % 8) << 11;
    return [time, k.s, k.t, k.h, dot(k.v, k.f.T), dot(k.v, k.f.R), dot(k.v, k.f.N), ...mul(back(roadTurn(k.f)), k.q), bits, k.wheels, k.steer, k.run || 0].map(r3);
  }
  const fine = d => Array.isArray(d) && d.length === 15 && d.every(x => typeof x === 'number' && isFinite(x) && Math.abs(x) < 1e7);
  function guess(m, now) {
    const age = clamp(now - m[0], 0, LATE), f = T.frame(m[1]), air = m[12] === 0, s = m[1] + m[4] * age / Math.max(.3, 1 - m[2] * dot(f.K, f.R)); return [s, m[2] + m[5] * age, m[3] + (air ? m[6] * age - N.gravity / 2 * age * age : 0)];
  }
  function take(k, m, now) {
    if (k.last && m[0] <= k.last[0]) return; const jumped = !k.last || (k.last[11] >> 11) !== (m[11] >> 11) || k.away, was = [k.s, k.t, k.h]; k.last = m; k.away = false; const g = guess(m, now);
    k.off = jumped ? [0, 0, 0] : [T.ahead(T.wrap(g[0]), was[0]), was[1] - g[1], was[2] - g[2]]; if (Math.hypot(...k.off) > 14) k.off = [0, 0, 0]; if (jumped) k.turned = null;
    JET.forEach((j, i) => { k.jets[j] = !!(m[11] & 1 << i); }); NEW.forEach((j, i) => { k.jets[j] = !!(m[11] & 1 << 14 + i); }); k.lost = !!(m[11] & 256); k.warn = m[11] & 512 ? 'left' : m[11] & 1024 ? 'right' : null; k.wheels = m[12]; k.steer = m[13]; k.squash = m[12] ? [.11, .11, .11, .11] : [0, 0, 0, 0]; k.run = m[14]; carry(k, now, 0);
  }
  function carry(k, now, dt) {
    if (!k.last || now - k.last[0] > GONE) { k.away = true; k.p = [0, -9000, 0]; k.v = [0, 0, 0]; k.lost = true; for (const j of [...JET, ...NEW]) k.jets[j] = false; k.warn = null; return; }
    const m = k.last, g = guess(m, now), fade = Math.exp(-dt * 9); k.off = k.off.map(x => x * fade); let s = T.wrap(g[0] + k.off[0]), t = g[1] + k.off[1], h = g[2] + k.off[2]; const f = T.frame(s), road = T.under(...T.point(s, t, h + .3), s);
    if (road.road && !k.lost && m[12] === 0 && h < road.top + 1.1 && h > road.top - 1) h = road.top + 1.1;
    k.s = s; k.t = t; k.h = h; k.f = f; if (road.deck) k.deck = road.deck; k.p = T.point(s, t, h); k.v = [0, 1, 2].map(i => f.T[i] * m[4] + f.R[i] * m[5] + f.N[i] * (m[12] ? m[6] : m[6] - N.gravity * clamp(now - m[0], 0, LATE)));
    const want = [m[7], m[8], m[9], m[10]]; if (!k.turned) k.turned = want; else { const c = 1 - Math.exp(-dt * 18), side = k.turned.reduce((a, x, i) => a + x * want[i], 0) < 0 ? -1 : 1, q = k.turned.map((x, i) => x + (want[i] * side - x) * c), l = Math.hypot(...q) || 1; k.turned = q.map(x => x / l); }
    k.q = mul(roadTurn(f), k.turned); k.A = axes(k.q); k.w = [0, 0, 0];
  }
  function make(name) { const k = PHYS.make(name); k.remote = true; k.away = true; k.lost = true; k.f = T.frame(0); k.A = axes(k.q); k.off = [0, 0, 0]; k.p = [0, -9000, 0]; k.p0 = k.p; k.q0 = k.q; return k; }
  const LINE = 40, spot = i => [32 - Math.floor(i / 2) * 14, i % 2 ? 3.2 : -5.2];
  globalThis.REMOTE = { pack, fine, take, carry, make, LINE, spot, now: 0 };
})();
