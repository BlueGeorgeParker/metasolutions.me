(function () {
  const L = LEVEL, RD = Math.PI / 180; L.name = 'runair'; L.course('Air');
  const frame = (f, { p, w, h, turn = 0, down = 0, b = 3 }) => {
    const s = Math.sin(turn * RD), c = Math.cos(turn * RD), S = Math.sin(down * RD), C = Math.cos(down * RD), n = [-s * C, -S, c * C], q = [-s * S, C, c * S], r = [c, 0, s];
    const Q = (a, e, t) => p.map((v, i) => v + r[i] * a + q[i] * e + n[i] * t), o = { kind: 'hazard', deadly: true }, W = w / 2, H = h / 2;
    const plate = (p0, p1, q0, q1) => { const k = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]], A = k.map(([a, e]) => Q(a, e, -.75)), B = k.map(([a, e]) => Q(a, e, .75)); f.quad(A, o); f.quad([...B].reverse(), o); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f.quad([A[j], A[i], B[i], B[j]], o); } };
    plate(-W - b, W + b, H, H + b); plate(-W - b, W + b, -H - b, -H); plate(-W - b, -W, -H, H); plate(W, W + b, -H, H);
    return (x, y, u) => { const d = [x - p[0], y - p[1], u - p[2]], dot = v => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], t = dot(n); return Math.abs(t) < 1.6 && Math.abs(dot(r)) < 90 && Math.abs(dot(q)) < 90 && (Math.abs(dot(r)) > W || Math.abs(dot(q)) > H); };
  };
  const missed = list => (x, y, u) => list.some(g => g(x, y, u)) && 'Through every frame';
  L.part('Over the wall', 'Off the ramp, nose nearly straight up (5) and boost (Shift) over the wall', { v: 44, arrows: [[0, 5, 234, 0, 26, 'ahead'], [0, 0, 431, 180, 36, 'board']] }, f => {
    f.kicker(14, 84, 0, 16); f.box(-70, 70, -40, 21, 236, 240, 'hazard', { deadly: true }); f.slab(-18, 18, 262, 440, 0); return [0, 0, 440]; });
  const falls = [];
  L.part('Dive', 'The ramp throws your nose up. Push it down (8) so you point along your fall, through every frame, then level out (5)', { wide: 24, v: 46, low: -130, bad: (x, y, u) => missed(falls)(x, y, u), arrows: [[0, -96, 345, 0, 64]] }, f => {
    f.kicker(14, 84, 0, 24); for (const [t, h] of [[2, 10], [2.9, 8.5], [3.7, 8.5]]) { const v = 44, vy = 11; falls.push(frame(f, { p: [0, 1 + vy * t - 7.5 * t * t, 84 + v * t], w: 14, h, down: Math.atan2(15 * t - vy, v) / RD })); }
    f.slab(-18, 18, 262, 385, -96); return [0, -96, 385]; });
  L.part('Islands', 'Jump (Space), nose up (5) and boost (Shift) to climb from one to the next', { wide: 24, v: 44, arrows: [[0, 9, 290, 180, 26, 'board'], [0, -5, 502, 0, 56], [0, 4, 725, 0, 60]] }, f => {
    f.slab(-12, 12, 14, 50); let u = 50, y = 0; for (const [gap, up, len] of [[100, 9, 160], [110, -14, 120], [90, 9, 145]]) { u += gap; y += up; f.slab(-14, 14, u, u + len, y); u += len; } return [0, y, u]; });
  let left = null;
  L.part('Turn in the air', 'The ice below runs left. Off the ramp, spin left (9 + 4), then hold the right jets (6) to stop drifting, and boost (Shift) away', { v: 44, low: -60, bad: L.grace((x, y, u, k) => x < -60 && x > -130 && k.A[2].reduce((a, v, i) => a - v * left[i], 0) < .2 && 'Face left, the way the road goes', .7), arrows: [[-25, -18, 150, 90, 44]] }, f => { left = f.dir(-1, 0, 0);
    f.kicker(14, 74, 0, 16); f.ice(-90, 40, 122, 198, -18); f.slab(-170, -90, 122, 198, -18); return [-170, -18, 155, 90]; });
  const DOOR = L.waitDoor(-9, 3);
  L.part('Wait for the shutter', 'Off the edge, nose straight down (8). The red lights start a 3 second wait: hover on the reverse boosters (2) until the shutter opens, then drop and level out (5)', { wide: 24, v: 30, low: -125, ice: true, bad: (x, y, u, k) => { DOOR.watch(y, k); return false; }, arrows: [[0, -30, 198, 180, 30, 'ahead']] }, f => {
    L.doors = L.doors || {}; L.doors.air = DOOR; for (let u = 26; u < 204; u += 26) f.box(-30, 30, -9.2, -8.8, u, u + .4, 'plain', { color: 0xff3a20, glow: 2, ghost: true });
    f.box(-30, 30, -120, -1, 13, 14); f.box(-31, -30, -120, 0, 13, 204); f.box(30, 31, -120, 0, 13, 204); f.box(-31, 31, -76, 0, 204, 206); f.slab(-30, 30, 14, 220, -100);
    for (const e of [-1, 1]) f.mover('shutter' + e, t => ({ p: [e * (15.2 + 29.5 * DOOR.open(t)), -54, 109] }), M => M.box([0, -.8, 0], [30, 1.6, 189], { kind: 'hazard', deadly: true }));
    f.slab(-20, 20, 220, 270, -100); return [0, -100, 270]; });
  L.part('Up the tower', 'Boost (Shift) straight up the wall. Past the top, nose down (8) and fly onto the roof', { wide: 24, v: 46, arrows: [[0, 205, 298, 0, 60]] }, f => {
    const P = [[0, 0, 14], [0, 0, 40], [0, 0, 60]], R = 60, A = 84, H = 205; for (let i = 1; i <= 12; i++) { const a = A * RD * i / 12; P.push([0, R * (1 - Math.cos(a)), 60 + R * Math.sin(a)]); } const e = P[P.length - 1], n = 6, k = Math.tan((90 - A) * RD), y0 = e[1], u0 = e[2]; for (let i = 1; i <= n; i++) { const y = y0 + (H - y0) * i / n; P.push([0, y, u0 + (y - y0) * k]); }
    f.road(P, { width: 24, kind: 'steel' }); const u = P[P.length - 1][2] + 2; f.box(-24, 24, -60, H - 1, u + 1, u + 30, 'windows'); f.slab(-24, 24, u, u + 195, H); return [0, H, u + 195]; });
  const bend = [];
  L.part('Bend in the air', 'The frames bend left. Off the edge, tap the right jets (6) to be pushed after them, and turn left (9 + 4) to land', { v: 46, low: -190, bad: (x, y, u) => missed(bend)(x, y, u), arrows: [[-127, -125, 322, 38, 60]] }, f => {
    f.slab(-8, 8, 14, 60); const a = 11, v = 46; for (const t of [1.2, 2, 2.8, 3.5]) { const q = t - .3; bend.push(frame(f, { p: [-a * q * q / 2, -7.5 * t * t + 1.3, 60 + 45.4 * t - .2 * t * t], w: 18, h: 16, turn: Math.atan2(a * q, v) / RD, down: Math.atan2(15 * t, v) / RD * .6 })); }
    const g = L.frame(f.W(-82, -125, 250), f.yaw + 38); g.slab(-25, 25, -50, 150, 0); const e = f.local(g.W(0, 0, 150)); return [...e, 38]; });
  L.part('Backwards', 'Off the ramp, spin to face backwards (9 + 4), nose down (8) and fly on the reverse boosters (2). Spin back to land', { wide: 24, v: 46, low: -100, off: ['boost'], arrows: [[0, -62, 576, 180, 64, 'board']] }, f => {
    f.kicker(14, 84, 0, 24); f.slab(-26, 26, 340, 585, -62); return [0, -62, 585]; });
  const far = [];
  L.part('The long flight', 'Boost (Shift) and steer with the nose (5 and 8) and side jets (4 and 6) through every frame, down to the road far below', { wide: 36, v: 46, low: -310, bad: (x, y, u) => missed(far)(x, y, u), arrows: [[50, -255, 821, 180, 90, 'board']] }, f => {
    f.slab(-18, 18, 14, 40); f.kicker(40, 94, 0, 36); for (const [x, y, u, down, h] of [[0, 26, 230, 0, 36], [24, -22, 430, 15, 50], [36, -102, 536, 35, 52], [45, -188, 622, 45, 66]]) far.push(frame(f, { p: [x, y, u], w: 38, h, b: 6, down }));
    f.slab(10, 95, 625, 830, -255); return [50, -255, 830]; });
  L.endCourse();
})();
