(function () {
  const L = LEVEL, RD = Math.PI / 180; L.name = 'rundown'; const C = L.course('Downhill', { high: 700 }), W = C.ways = {};
  const LINE = { kind: 'paint', color: 0xff7a08, glow: .9, ghost: true };
  const edges = (f, P, w, bank) => { for (const e of [-1, 1]) L.sweep(P.map(p => f.W(...p)), [[e * (w / 2 - .45) - .4, .05], [e * (w / 2 - .45) + .4, .05]], Object.assign(bank ? { bank } : {}, LINE)); };
  const lay = (f, name, P, width, bank, o = {}) => { W[name] = (o.ice ? f.iceroad : f.road)(P, Object.assign({ width }, bank ? { bank } : {}, o)); W[name].w = width; edges(f, P, width, bank); };
  const over = C.over = (F, k) => { let g = F.frames[0], m = 1e9; for (const f of F.frames) { const d = (f.p[0] - k.p[0]) ** 2 + (f.p[1] - k.p[1]) ** 2 + (f.p[2] - k.p[2]) ** 2; if (d < m) { m = d; g = f; } } const r = k.p.map((x, i) => x - g.p[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return { q: dot(r, g.R), d: dot(r, g.N), e: dot(r, g.T), a: g.u, up: dot(k.A[1], g.N), g }; };
  let left = null;
  const wrong = (name, k, m, least) => { const o = over(W[name], k); return o.a < m && Math.abs(o.e) < 4 && Math.abs(o.q) < W[name].w / 2 && o.d > -1 && (o.d < 2 || k.wheels && o.d < 3.4) && o.up < least; };
  L.part('Over the edge', 'Off the edge, push the nose down (8) to match the steep road and land on your wheels', { wide: 24, v: 46, low: -330, bad: (x, y, u, k) => u > 125 && wrong('face', k, 9999, .88) && 'Point down the slope', arrows: [[0, -105, 230, 0, 60]] }, f => {
    f.slab(-12, 12, 14, 56); f.slab(-12, 12, 56, 60, 0, 'hazard'); const P = [], t = Math.tan(40 * RD), R = 210; let u, y; for (u = 135; u < 350; u += 10) P.push([0, -t * (u - 105), u]);
    u = 350; y = -t * 245; for (let i = 0; i <= 14; i++) { const a = (40 - 40 * i / 14) * RD; P.push([0, y - R * (Math.cos(a) - Math.cos(40 * RD)), u + R * (Math.sin(40 * RD) - Math.sin(a))]); } const e = P[P.length - 1]; P.push([0, e[1], e[2] + 10], [0, e[1], e[2] + 60]); lay(f, 'face', P, 28, null, { kind: 'steel' });
    f.box(-20, 20, -420, -2, 16, 54, 'windows'); return [0, e[1], e[2] + 60]; });
  L.part('Stop in the air', 'A tower stands in the way. Hold the reverse boosters (2) to stop short of it, drop, and drive in at the door', { wide: 24, v: 58, low: -140, ice: true, arrows: [[0, 4, 200, 180, 44, 'ahead'], [0, -110, 170, 0, 24]] }, f => {
    f.ice(-12, 12, 14, 44); f.box(-45, 45, -94, 60, 204, 260, 'windows'); f.box(-45, 45, -94, 60, 202, 204, 'hazard', { deadly: true }); for (const e of [-1, 1]) f.box(e * 33.5 - 11.5, e * 33.5 + 11.5, -160, -94, 204, 260, 'windows');
    f.slab(-22, 22, 60, 300, -110); return [0, -110, 300]; });
  L.part('Out of the shaft', 'Falling down the shaft, spin left (9 + 4) and boost (Shift) out of the big opening', { wide: 24, v: 32, low: -140, bad: (x, y, u, k) => x < -50 && x > -120 && Math.abs(k.A[2].reduce((a, v, i) => a + v * left[i], 0)) < .6 && 'Face left, the way out', arrows: [[0, -14, 186, 90, 34, 'ahead']] }, f => { left = f.dir(1, 0, 0);
    f.slab(-12, 12, 14, 30); const o = 'windows'; f.box(-51, 51, -170, -1.2, 28, 30, o); f.box(-51, 51, -170, 30, 190, 192, o); f.box(50, 51.5, -170, 0, 30, 190, o); f.box(-51.5, -50, -50, 0, 30, 190, o); f.box(-51.5, -50, -170, -50, 30, 46, o); f.box(-51.5, -50, -170, -116.5, 46, 190, o);
    f.box(-49.9, -49.4, -52, -49, 46, 190, 'paint', LINE); f.box(-49.9, -49.4, -115, -52, 45, 47, 'paint', LINE); f.slab(-370, -20, 47.5, 189.5, -115);
    for (const [u, to] of [[189, 135], [48, 105]]) { f.box(-200, -51.5, -115.5, -108, u - .5, u + .5, 'concrete'); const g = L.frame(f.W(-200, -115, u), f.yaw + 90 + Math.atan2(u - to, 170) / RD); g.box(-.5, .5, -.5, 7, 0, Math.hypot(170, u - to), 'concrete'); }
    return [-370, -115, 120, 90]; });
  L.part('Round the tower', 'The road is slippery all the way round. Hold the right jets (6) in short bursts so you do not slide off the outside', { v: 46, low: -90, wide: 32, bad: (x, y, u, k) => { const o = over(W.spiral, k); return u > 20 && Math.abs(o.e) < 40 && (o.d > 14 || Math.abs(o.q) > 24) && 'Keep to the road'; } }, f => {
    const R = 95, P = [], B = [], n = 45, drop = 42, put = (x, y, u, b) => { P.push([x, y, u]); B.push(b); }; for (let i = 0; i <= 6; i++) put(0, 0, 14 + i * 9, 45 * i / 6);
    for (let i = 1; i <= n; i++) { const a = 270 * i / n * RD; put(-R + R * Math.cos(a), -drop * i / n, 68 + R * Math.sin(a), 45); } for (let i = 1; i <= 7; i++) put(-R + i * 9, -drop, 68 - R, 45 - 45 * i / 7); put(-R + 80, -drop, 68 - R, 0);
    lay(f, 'spiral', P, 24, B, { ice: true, grip: .5 }); f.box(-R - 42, -R + 42, -260, 70, 26, 110, 'windows'); return [-R + 80, -drop, 68 - R, -90]; });
  L.part('Steep roofs', 'Right, left, right: in each drop tilt the way the next roof leans (1, then 3, then 1)', { v: 46, low: -170, wide: 24, bad: (x, y, u, k) => ['one', 'two', 'three'].some(n => wrong(n, k, 115, .72)) && 'Lean the way the roof leans' }, f => {
    f.slab(-12, 12, 14, 56); f.slab(-12, 12, 56, 60, 0, 'hazard'); let x = 0, u = 60, y = 0, h = 0; const go = (m, t) => { h += t / 2; x -= Math.sin(h * RD) * m; u += Math.cos(h * RD) * m; h += t / 2; };
    ['one', 'two', 'three'].forEach((name, i) => { const e = i % 2 ? 1 : -1, P = [], B = [], put = b => { P.push([x, y, u]); B.push(e * b); }; go(44, 0); y -= i ? 27 : 25; put(48); for (let a = 0; a < 17; a++) { go(9, e * 3.6); put(48); } if (i > 1) for (let a = 1; a <= 9; a++) { go(9, 0); put(48 * (1 - Math.min(1, a / 7))); } lay(f, name, P, 28, B, { kind: 'steel' }); }); return [x, y, u, h]; });
  L.part('The long drop', 'Down the ramp and off. Hold boost (Shift) to reach the street far below, and land on your wheels', { v: 46, low: -380, wide: 32, arrows: [[0, -332, 1331, 180, 100, 'board']] }, f => {
    const P = [[0, 0, 14], [0, 0, 30], [0, 0, 44]]; let u = 44, y = 0, h = 0; const arc = (to, R) => { const n = Math.ceil(Math.abs(to - h) * RD * R / 9), d = (to - h) / n; for (let i = 0; i < n; i++) { const m = (h + d / 2) * RD, s = R * Math.abs(d) * RD; u += Math.cos(m) * s; y += Math.sin(m) * s; h += d; P.push([0, y, u]); } };
    arc(-36, 210); for (let i = 0; i < 6; i++) { u += 9 * Math.cos(36 * RD); y -= 9 * Math.sin(36 * RD); P.push([0, y, u]); } arc(12, 150); lay(f, 'jump', P, 32, null, { kind: 'steel' }); C.lip = [y, u];
    const a = u + 560, b = a + 450, Y = y - 235; C.street = [Y, a, b]; f.slab(-50, 50, a, b, Y); f.slab(-50, 50, a - 6, a, Y, 'hazard'); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) f.box(e * 78 - 22, e * 78 + 22, Y - 120, Y + 24 + (i * 37 + (e > 0 ? 20 : 0)) % 60, a + 10 + i * 92, a + 82 + i * 92, 'windows');
    return [0, Y, b]; });
  L.endCourse();
})();
