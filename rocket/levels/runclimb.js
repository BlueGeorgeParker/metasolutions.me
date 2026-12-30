(function () {
  const L = LEVEL, RD = Math.PI / 180; L.name = 'runclimb'; const C = L.course('Climb'), W = C.ways = {};
  const LINE = { kind: 'paint', color: 0xff7a08, glow: .9, ghost: true };
  C.over = (F, p) => { let g = F.frames[0], m = 1e9; for (const f of F.frames) { const d = (f.p[0] - p[0]) ** 2 + (f.p[1] - p[1]) ** 2 + (f.p[2] - p[2]) ** 2; if (d < m) { m = d; g = f; } } const r = [p[0] - g.p[0], p[1] - g.p[1], p[2] - g.p[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return { q: dot(r, g.R), d: dot(r, g.N), e: dot(r, g.T), a: g.u, g }; };
  const lip = (f, x0, x1, u, y) => f.box(x0, x1, y - .9, y - .1, u - .4, u - .2, 'paint', LINE);
  L.part('Roof steps', 'Each roof is higher than the last. Jump (Space) before every gap', { v: 44, low: -14, wide: 20 }, f => {
    f.slab(-10, 10, 14, 80); W.steps = [80]; let u = 80, y = 0; for (let i = 0; i < 4; i++) { u += 24; y += 3.6; f.box(-13, 13, y - 30, y - 1, u + .2, u + 91, 'windows'); f.slab(-13, 13, u, u + 92, y); lip(f, -13, 13, u, y); u += 92; W.steps.push(u); } W.steps.pop(); return [0, y, u]; });
  L.part('Up and over', 'Boost (Shift) up the wall until you are upside down, then hold tilt (1) to roll upright and land', { v: 44, low: -30, wide: 24, arrows: [[0, 42, -108, 180, 50]] }, f => {
    const R = 32, u0 = 74, P = [[0, 0, 14], [0, 0, 44], [0, 0, u0]]; for (let i = 1; i <= 18; i++) { const a = i * 10 * RD; P.push([0, R * (1 - Math.cos(a)), u0 + R * Math.sin(a)]); } P.push([0, 2 * R, u0 - 8]);
    f.road(P, { width: 24, kind: 'steel', carry: true }); const y = 2 * R - 22; f.slab(-30, 30, -190, 46, y); return [0, y, -190, 180]; });
  L.part('Thrown up', 'Stop on the lift (S) and it throws you up. Boost (Shift) onto the roof in front', { v: 44, low: -50, wide: 24, arrows: [[0, 24, 150, 0, 22, 'ahead']] }, f => {
    const T = 5.6, H = 22, A = 30, up = Math.sqrt(2 * H / A), y = t => { t = (t % T + T) % T; if (t < 2.4) return 0; t -= 2.4; if (t < up) return A * t * t / 2; t -= up; if (t < .3) return H; t = Math.min(1, (t - .3) / 1.5); return H * (1 + Math.cos(Math.PI * t)) / 2; };
    W.lift = { T, u0: 90, u1: 152, y: 40 }; f.slab(-12, 12, 14, 89); f.mover('lift', t => ({ p: [0, y(t), 121] }), M => { M.box([0, -1.5, 0], [30, 1.5, 62], { kind: 'steel' }); for (const e of [-1, 1]) { M.box([e * 14.6, 0, 0], [.8, 2.5, 62], { kind: 'hazard' }); } M.box([0, -21, 0], [10, 19.5, 10], { kind: 'steel' }); });
    f.box(-24, 24, -18, 39, 156.2, 340, 'windows'); f.slab(-24, 24, 156, 340, 40); lip(f, -24, 24, 156, 40); return [0, 40, 340]; });
  L.part('Rising wind', 'Off the edge the wind lifts you. It bends right, then back: stay inside the orange frames with the side jets (4, then 6)', { v: 40, low: -30, wide: 24, off: ['boost'] }, f => {
    f.slab(-12, 12, 14, 60); const N = 8, len = 36, top = f.at[1] + 50, X = u => 20 * (1 - Math.cos(2 * Math.PI * Math.max(0, Math.min(1, (u - 60) / (N * len))))); W.wind = X;
    for (let i = 0; i < N; i++) f.zone({ at: [X(60 + (i + .5) * len), 25, 60 + (i + .5) * len], size: [40, 100, len], look: 'wind', push: (p, v) => { const want = Math.max(-8, Math.min(14, (top - p[1]) * .9)); return [0, Math.max(0, Math.min(45, 15 + (want - v[1]) * 2.5)), 0]; } });
    for (let u = 100; u < 340; u += 38) { const x = X(u), y = Math.min(44, 2 + (u - 66) * .29), g = (x0, x1, y0, y1) => f.box(x + x0, x + x1, y + y0, y + y1, u - .5, u + .5, 'paint', LINE); g(-18, 18, 13, 14); g(-18, 18, -14, -13); g(-18, -17, -13, 13); g(17, 18, -13, 13); }
    f.box(-24, 24, -40, 39, 360.2, 470, 'windows'); f.slab(-24, 24, 360, 470, 40); lip(f, -24, 24, 360, 40); return [0, 40, 470]; });
  L.part('Ice round the tower', 'The road is ice and winds up to the right. Boost (Shift) to climb and hold the left jets (4) to stay on it', { v: 44, low: -30, wide: 28 }, f => {
    const R = 100, n = 28, D = 240, up = 62, P = [[0, 0, 14], [0, 0, 32], [0, 0, 50]], B = [0, -14, -26]; for (let i = 1; i <= n; i++) { const a = D * RD * i / n; P.push([R * (1 - Math.cos(a)), up * i / n, 50 + R * Math.sin(a)]); B.push(-38); }
    const h = D * RD, q = P[P.length - 1]; for (const [m, b] of [[12, 32], [25, 21], [38, 9], [51, 0], [64, 0], [80, 0]]) P.push([q[0] + Math.sin(h) * m, up, q[2] + Math.cos(h) * m]), B.push(-b); W.ice = f.iceroad(P, { width: 32, bank: B }); W.ice.w = 32; f.box(R - 28, R + 28, -160, up + 60, 22, 78, 'windows', { yaw: f.yaw }); const e = P[P.length - 1]; return [...e, -D]; });
  L.part('Through the roof', 'Boost (Shift) all the way up the ramp and through the hole in the roof. Then nose down (8) and land on top', { v: 44, low: -40, wide: 28, via: [[0, 225, 165]], arrows: [[0, 225, 367, 0, 60]] }, f => {
    const R = 60, u0 = 60, A = 78, P = [[0, 0, 14], [0, 0, 36], [0, 0, u0]]; for (let i = 1; i <= 13; i++) { const a = A * RD * i / 13; P.push([0, R * (1 - Math.cos(a)), u0 + R * Math.sin(a)]); } f.road(P, { width: 28, kind: 'steel' });
    const Y = W.roof = 225, a = 130, b = 208; f.slab(-70, -20, 70, 400, Y); f.slab(20, 70, 70, 400, Y); f.slab(-20, 20, 70, a, Y); f.slab(-20, 20, b, 400, Y); for (const e of [-1, 1]) f.box(e * 20.5 - .5, e * 20.5 + .5, Y - 5, Y - 1.1, a, b, 'hazard', { glow: .3 }); for (const u of [a - .5, b + .5]) f.box(-21, 21, Y - 5, Y - 1.1, u - .5, u + .5, 'hazard', { glow: .3 }); return [0, Y, 400]; });
  L.endCourse();
})();
