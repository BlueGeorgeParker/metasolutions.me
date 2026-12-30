(function () {
  const L = LEVEL, RD = Math.PI / 180; L.name = 'runfirst'; L.course('Everything');
  const path = (f, [x, y, u], h, legs, o) => {
    const p = [[x, y, u]], b = [legs[0][3]]; for (const [len, k0, k1, b0, b1, up = 0] of legs) { const n = Math.ceil(len / 7), d = len / n; for (let i = 0; i < n; i++) { const m = (i + .5) / n, e = (i + 1) / n, dh = (k0 + (k1 - k0) * m) * d, a = (h + dh / 2) * RD; x -= Math.sin(a) * d; u += Math.cos(a) * d; h += dh; y += up / n; p.push([x, y, u]); b.push(b0 + (b1 - b0) * e); } }
    f.road(p, Object.assign({ bank: b }, o)); f.track = (f.track || []).concat(p.map(q => f.local((o && o.of || f).W(...q)))); return [x, y, u, h]; };
  const tail = (f, e, w, to = 8.2) => { const q = L.frame(f.W(e[0], e[1], e[2]), f.yaw + e[3]); funnel(q, w / 2 - .4, to, -35, 0, 0, 3); };
  const sides = (f, r, u0, u1) => { f.walls(8.2, 0, 2.5, -14, 14); if (r < 8.2) { funnel(f, 8.2, r, u0, u0 + 14, 0, 2.5); u0 += 14; } f.walls(r, 0, 2.5, u0, u1); };
  const bend = (f, from, a, R = 130, lean = 42, o) => { const s = Math.sign(a), k = s / R / RD, e = 65, mid = Math.max(0, Math.abs(a) * RD * R - e); const end = path(f, from, 0, [[e, 0, k, 0, s * lean], ...(mid ? [[mid, k, k, s * lean, s * lean, o && o.up || 0]] : []), [e, k, 0, s * lean, 0], [35, 0, 0, 0, 0]], Object.assign({ width: 18, rail: 'both' }, o)), w = o && o.width || 18; tail(f, end, w, o && o.to); return end; };
  const on = (f, e) => { const end = path(f, e, e[3], [[45, 0, 0, 0, 0]], { width: 20, rail: 'both' }); tail(f, end, 20); return end; };
  const strip = (g, w) => g.slab(-w / 2, w / 2, -4, 0, 0, 'hazard');
  const ramp = (g, run, w) => g.road([[0, -4, -run], [0, -4, -run * .7 - 8], [0, -4, -26], [0, -3.75, -20], [0, -2.9, -13], [0, -1.6, -6.5], [0, 0, 0]], { width: w });
  const funnel = (g, r0, r1, u0, u1, y0, y1) => { const a = Math.atan2(r0 - r1, u1 - u0); for (const e of [-1, 1]) { const q = L.frame(g.W(e * r0, 0, u0), g.yaw + e * a / RD); q.box(e > 0 ? 0 : -.8, e > 0 ? .8 : 0, y0, y1, 0, (u1 - u0) / Math.cos(a)); } };
  const lane = (g, y0, u0, u1, r = 3.4) => { for (const e of [-1, 1]) { const a = e * (r + .4); g.box(a - .4, a + .4, y0 - 1, y0 + 4, u0, u1); const q = L.frame(g.W(a, 0, u0), g.yaw + e * 14); q.box(-.4, .4, y0 - 1, y0 + 4, -14, 0); } };
  L.part('Hurdles', 'Jump (Space) over each barrier', { v: 44, low: -20 }, f => {
    f.slab(-11, 11, 14, 300); for (const u of [70, 175, 280]) f.box(-11, 11, 0, 2.4, u, u + 2, 'hazard');
    f.slab(-11, 11, 300, 345); return bend(f, [0, 0, 345], 60); });
  L.part('Icy hill', 'Too steep and slippery for the wheels. Boost (Shift) up it', { v: 40, low: -20 }, f => {
    const E = 60, P = [[0, 0, 14], [0, 0, 36], [0, 0, E]], a = 65 * RD, R = 70, r = 40; for (let i = 1; i <= 8; i++) P.push([0, R * (1 - Math.cos(a * i / 8)), E + R * Math.sin(a * i / 8)]);
    let [, y, u] = P[P.length - 1]; const top = 118 - r * (1 - Math.cos(a)), y0 = y, u0 = u; for (let i = 1; i <= 5; i++) P.push([0, y = y0 + (top - y0) * i / 5, u = u0 + (y - y0) / Math.tan(a)]);
    for (let i = 1; i <= 6; i++) { const b = a * (1 - i / 6); P.push([0, top + r * (Math.cos(b) - Math.cos(a)), u + r * (Math.sin(a) - Math.sin(b))]); } const e = P[P.length - 1][2]; P.push([0, 118, e + 30], [0, 118, e + 60]); f.iceroad(P, { width: 14, grip: .08 });
    f.slab(-15, 15, e + 60, e + 140, 118);
    f.zone({ at: [0, 210, 250], size: [70, 150, 340], look: 'wind', push: () => [0, -30, 0] }); return [0, 118, e + 140]; });
  L.part('Ice slalom', 'The wheels have no grip. Side jets (4 and 6) push you to each opening, and the opposite one stops you', { v: 40, low: -20, wide: 30 }, f => {
    f.slab(-15, 15, 14, 36); const g = L.frame(f.W(0, 0, 40), f.yaw); strip(g, 30); g.ice(-24, 24, 0, 405);
    [-9, 9, -9, 9].forEach((o, i) => { const u = 65 + i * 100; g.box(-24, o - 7.5, 0, 7, u, u + 2, 'hazard'); g.box(o + 7.5, 24, 0, 7, u, u + 2, 'hazard'); });
    f.slab(-24, 24, 445, 525); f.walls(24, 0, 2.5, 445, 485); funnel(f, 24, 16, 485, 525, 0, 2.5); return bend(f, [0, 0, 525], -65, 130, 42, { width: 32 }); });
  L.part('Dive through the frame', 'The ramp throws your nose up. Push it down (8) so the truck points along its fall and fits through the frame, then level out (5)', { v: 46, low: -30, off: ['jump', 'boost'] }, f => {
    sides(f, 7, 14, 82); const E = 85, R = 32, a = Math.PI / 3, c = Math.SQRT1_2, P = [[0, 0, 14], [0, 0, 28], [0, 0, E]], Q = (p, q, t) => [p, 46.4 + q * c - t * c, E + 104.7 + q * c + t * c]; for (let i = 1; i <= 6; i++) P.push([0, R * (1 - Math.cos(a * i / 6)), E + R * Math.sin(a * i / 6)]); f.road(P);
    f.slab(-22, 22, E + 66, E + 235); funnel(f, 22, 8.2, E + 185, E + 235, 0, 3); const o = { kind: 'hazard', deadly: true };
    const plate = (p0, p1, q0, q1) => { const s = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]], A = s.map(([p, q]) => Q(p, q, 0)), B = s.map(([p, q]) => Q(p, q, 1.5)); f.quad(A, o); f.quad([...B].reverse(), o); for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; f.quad([A[k], A[i], B[i], B[k]], o); } };
    plate(-22, 22, 3.8, 25); plate(-22, 22, -62, -3.8); plate(-22, -6, -3.8, 3.8); plate(6, 22, -3.8, 3.8); return [0, 0, E + 235]; });
  { const E = 60, R = 115, D = -16, G0 = 48, c = Math.cos(60 * RD), n = Math.sin(60 * RD);
    L.part('Land in the bend', 'The bend leans over. Tilt right (1) in the air to match it, and land on your wheels', { arrows: [[4, -16, 136, -10, 26]], v: 46, low: -50, off: ['jump', 'boost'],
      bad: L.grace((x, y, u, k) => { const a = R - x, b = u - E - G0, r = Math.hypot(a, b), q = R - r, t = Math.atan2(b, a), far = (y - D) * c + q * n, U = f0.local(k.A[1].map((v, i) => v + f0.at[i])); return t > -.05 && t < .95 && Math.abs(q) < 5 && far > -1 && far < 2.2 && U[1] * c + (U[0] * a - U[2] * b) / r * n < .7 && 'Lean the way the road leans'; }) }, f => {
      f0 = f; sides(f, 7, 14, 40); f.slab(-7, 7, 14, E - 4); const g = L.frame(f.W(0, 0, E), f.yaw); strip(g, 14); const k = -1 / R / RD; return on(f, path(f, [0, D, E + G0], 0, [[115, k, k, -60, -60], [95, k, 0, -60, 0]], { width: 14 })); }); }
  L.part('Long gap', 'Off the ramp, tilt left onto your side (3), then hold the left jets (4) to stay up', { arrows: [[0, 3, 346, 180, 26, 'board']], v: 44, low: -40, off: ['jump', 'boost'] }, f => {
    sides(f, 7, 14, 32); const g = L.frame(f.W(0, 4, 80), f.yaw); ramp(g, 66, 14); lane(g, -4, -34, 0); g.slab(-24, 24, 170, 275, -1); funnel(g, 24, 8.2, 220, 275, -1, 2); return [0, 3, 355]; });
  L.part('Right-angle streets', 'Slow down (S), turn with the spin (9 + 4 left, 7 + 6 right), then gas', { v: 30, low: -20, off: ['steer'] }, f => {
    const g = L.frame(f.W(0, 0, 60), f.yaw), h = 7, A = -70, B = 30, C = 100; g.slab(-160, 10, -46, 110);
    for (const [x0, x1, u0, u1] of [[h, h + 1, -46, B + h + 1], [-h - 1, -h, -46, B - h], [A + h, h + 1, B + h, B + h + 1], [A - h - 1, -h, B - h - 1, B - h], [A - h - 1, A - h, B - h - 1, C - h], [A + h, A + h + 1, B + h, C + h + 1], [-160, A + h + 1, C + h, C + h + 1], [-160, A - h, C - h - 1, C - h]]) g.box(x0, x1, 0, 7, u0, u1);
    return [-160, 0, 160, 90]; });
  L.part('Stop, then turn', 'Down the ice. Reverse boosters (2) to stop on the stripes, spin right (7 + 6), then boost (Shift) out', { v: 26, low: -55, off: ['jump'] }, f => {
    f.iceroad([[0, 0, 14], [0, 0, 24], [0, -1.5, 36], [0, -6, 50], [0, -14, 68], [0, -22, 86], [0, -28, 102], [0, -30, 116], [0, -30, 130]], { width: 16 }); f.ice(-8, 8, 130, 214, -30); f.slab(-12, 12, 214, 240, -30, 'hazard', { grip: .06 }); f.ice(12, 60, 214, 240, -30); f.slab(60, 110, 214, 240, -30);
    const g = L.frame(f.W(0, -30, 0), f.yaw); lane(g, 0, 118, 214); f.walls(8.4, -34, 14, 15, 118);
    return [110, -30, 227, -90]; });
  const DOOR = L.waitDoor(-9, 3);
  L.part('Wait in the air', 'Roll off the edge slowly, nose straight down (8). The red lights start a 3 second wait: hover on the reverse boosters (2) until the shutter opens, then drop and level out (5)', { arrows: [[0, -26, 194, 180, 28, 'ahead']], v: 20, low: -95, off: ['jump', 'boost', 'side'], bad: (x, y, u, k) => { DOOR.watch(y, k); return false; } }, f => {
    f.slab(-8, 8, 14, 32); const g = L.frame(f.W(0, 0, 50), f.yaw); g.ice(-8, 8, -18, 0);
    g.box(-30, 30, -66, 0, 150, 152); g.box(-31, -30, -100, 0, 0, 152); g.box(30, 31, -100, 0, 0, 152); g.box(-30, 30, -100, -1.1, -1, 0); g.box(-30, 30, -82, -80, 0, 152);
    L.doors = L.doors || {}; L.doors.first = DOOR; for (let u = 12; u < 150; u += 23) g.box(-30, 30, -9.2, -8.8, u, u + .4, 'plain', { color: 0xff3a20, glow: 2, ghost: true });
    for (const e of [-1, 1]) g.mover('shutter' + e, t => ({ p: [e * (15.2 + 29.5 * DOOR.open(t)), -45, 75] }), M => M.box([0, -.8, 0], [30, 1.6, 149], { kind: 'hazard', deadly: true }));
    g.slab(-20, 20, 152, 200, -80); funnel(g, 20, 8.2, 153, 200, -80, -77); return [0, -80, 250]; });
  L.part('Left lean to right lean', 'Hold the bend, fly off its end, tilt right (1) across the gap and land leaning right', { arrows: [[-117, -22, 234, 48, 30]], v: 36, low: -60, off: ['jump', 'boost'], bad: L.grace((x, y, u, k) => y < -15 && k.A[1][1] < .4 && 'Land leaning right') }, f => {
    const k = 1 / 90 / RD, e = path(f, [0, 0, 14], 0, [[36, 0, 0, 0, 0], [60, 0, 0, 0, 45], [90 * Math.PI / 3, k, k, 45, 45]], { width: 18 }), a = e[3] * RD;
    return on(f, path(f, [e[0] - 60 * Math.sin(a), -22, e[2] + 60 * Math.cos(a)], e[3], [[100, -k, -k, -52, -52], [80, -k, 0, -52, 0]], { width: 18 })); });
  L.part('High ledge', 'Off the ramp, tilt left onto your side (3), hold the left jets (4) and climb. Level out (1) over the top', { arrows: [[0, 40, 335, 0, 26, 'ahead'], [3, 58, 420, 0, 50]], v: 44, low: -40, off: ['jump', 'boost'] }, f => {
    sides(f, 10, 14, 80); const g = L.frame(f.W(0, 4, 105), f.yaw); ramp(g, 91, 20); g.box(-24, 24, -20, 53, 235.5, 245); g.slab(-24, 24, 235, 385, 54); funnel(g, 24, 11, 345, 385, 54, 56); g.walls(24, 54, 56, 260, 345); return bend(f, [0, 58, 490], 60, 130, 42, { width: 22 }); });
  L.part('Over, under and across', 'Nose up (5) and boost over the first wall, nose down (8) and boost under the second, then off the ramp on your side (3, hold 4)', { arrows: [[-10, 9, 202, 0, 18, 'ahead'], [0, 2, 370, 180, 14, 'ahead'], [0, -27, 881, 180, 26, 'board']], v: 44, low: -80, off: ['jump'] }, f => {
    sides(f, 9, 14, 54); const g = L.frame(f.W(0, 4, 80), f.yaw); ramp(g, 66, 18); g.slab(-17, 17, 200, 470, -34); funnel(g, 17, 9, 420, 470, -34, -31); f.track = [[0, -30, 280], [0, -30, 400], [0, -30, 500], [0, -30, 650]]; g.box(-80, 80, -40, 15, 128, 132, 'hazard', { deadly: true }); g.box(-80, 80, -10, 90, 296, 300, 'hazard', { deadly: true });
    const h = L.frame(g.W(0, -30, 560), f.yaw); ramp(h, 90, 18); h.slab(-24, 24, 170, 250, -1); return [0, -27, 890]; });
  L.endCourse(); var f0;
})();
