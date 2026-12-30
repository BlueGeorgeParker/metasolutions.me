(function () {
  const L = LEVEL, { part, course, endCourse } = L, run = (L.name = 'runcut', L.course('Buttons cut out', { high: 60 })), held = {}; let from = '';
  L.course = (title, o = {}) => run; L.endCourse = () => {}; L.part = (...a) => { held[from + ' ' + a[0]] = a; };
  from = 'runair';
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
  from = 'runice';
(function () {
  const L = LEVEL, RD = Math.PI / 180; L.name = 'runice'; L.course('Ice', { look: { fog: .0006 } }); const WAY = L.iceways = {};
  const line = (from, list) => {
    let p = from.slice(), h = 0, g = 0, b = 0, s = 0; const all = [{ s, p, h, g, b }];
    for (const [m, turn, slope, lean] of list) { const n = Math.max(1, Math.ceil(m / 7)), g0 = g, b0 = b, d = m / n; for (let i = 1; i <= n; i++) { const e = i / n, q = e * e * (3 - 2 * e), g1 = g0 + (slope - g0) * q, hm = h + turn / n / 2, gm = (g + g1) / 2; p = [p[0] - Math.sin(hm * RD) * Math.cos(gm * RD) * d, p[1] + Math.sin(gm * RD) * d, p[2] + Math.cos(hm * RD) * Math.cos(gm * RD) * d]; h += turn / n; g = g1; b = b0 + (lean - b0) * q; s += d; all.push({ s, p, h, g, b }); } }
    const at = s => { let i = 0; while (i < all.length - 2 && all[i + 1].s < s) i++; const A = all[i], B = all[i + 1], x = (s - A.s) / (B.s - A.s), m = k => A[k] + (B[k] - A[k]) * x; return { p: A.p.map((v, j) => v + (B.p[j] - v) * x), h: m('h'), g: m('g'), b: m('b') }; }, e = all[all.length - 1];
    return { all, at, pts: all.map(q => q.p), bank: all.map(q => q.b), long: s, end: [...e.p, e.h] };
  };
  const wall = (f, P, s, a, b, h = 9, low = -1) => {
    const q = P.at(s), sh = Math.sin(q.h * RD), ch = Math.cos(q.h * RD), sg = Math.sin(q.g * RD), cg = Math.cos(q.g * RD), T = [-sh * cg, sg, ch * cg], R0 = [ch, 0, sh], N0 = [sh * sg, cg, -ch * sg], sb = Math.sin(q.b * RD), cb = Math.cos(q.b * RD), R = R0.map((v, i) => v * cb + N0[i] * sb), N = N0.map((v, i) => v * cb - R0[i] * sb), V = (x, y, t) => q.p.map((v, i) => v + R[i] * x + N[i] * y + T[i] * t);
    block(f, [V(a, low, 0), V(b, low, 0), V(b, h, 0), V(a, h, 0)], [V(a, low, 2), V(b, low, 2), V(b, h, 2), V(a, h, 2)]);
  };
  const block = (f, A, B) => { const o = { kind: 'hazard', deadly: true }; f.quad(A, o); f.quad([B[1], B[0], B[3], B[2]], o); for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; f.quad([A[k], A[i], B[i], B[k]], o); } };
  L.part('Ice slalom', 'The wheels have no grip. The side jets (4 and 6) push you to each opening, and the opposite one stops you', { v: 40, low: -20 }, f => {
    f.ice(-26, 26, 14, 375); [[90, -8], [190, 8], [290, -8]].forEach(([u, o]) => { f.box(-26, o - 8, 0, 9, u, u + 2, 'hazard', { deadly: true }); f.box(o + 8, 26, 0, 9, u, u + 2, 'hazard', { deadly: true }); }); return [-8, 0, 375]; });
  L.part('Long ice bend', 'Turn into the bend with D, and hold the left jets (4) all the way round', { v: 42, low: -45, wide: 24 }, f => {
    const P = WAY['Long ice bend'] = line([0, 0, 14], [[42, 0, -2, -25], [150, -70, -2, -25], [150, -70, -2, -17], [40, 0, 0, 0]]); f.iceroad(P.pts, { width: 26, bank: P.bank }); return P.end; });
  L.part('Stop and sidestep', 'Stop with the reverse boosters (2) before the end wall, slide out to the left with the right jets (6), then down the hill', { arrows: [[-4, 12, 80, 90, 16, 'ahead']], v: 42, low: -55, wide: 24, via: [[0, 0, 66], [-42, 0, 66]] }, f => {
    f.ice(-12, 12, 14, 84); f.ice(-58, -12, 56, 84); f.walls(12, 0, 8, 14, 56); f.box(12, 12.8, 0, 8, 56, 84); f.box(-58.8, -58, 0, 6, 55, 86); f.box(-58, -12.8, 0, 6, 55, 56); f.box(-26, 12.8, 0, 26, 84, 86, 'hazard', { deadly: true });
    const P = WAY['Stop and sidestep'] = line([-42, 0, 84], [[40, 0, -28, 0], [35, 0, -28, 0], [50, 0, 0, 0], [20, 0, 0, 0]]); f.iceroad(P.pts, { width: 32, rail: 'both', railHigh: 1.3 }); return P.end; });
  L.part('Ice pipe', 'Swing up the right side past the first wall, the left side past the second, then right again. The side jets (4 and 6) help you up', { v: 42, low: -30, wide: 22 }, f => {
    const r = 20, U = 450, D = -3.6; L.pipe([f.W(0, D, 14), f.W(0, D, U)], r, { kind: 'glass', grip: .06, from: -84, to: 84, straight: true }); const at = (a, q, u) => [Math.sin(a * RD) * q, D + r - Math.cos(a * RD) * q, u];
    [[110, 1], [230, -1], [350, 1]].forEach(([u, side]) => { const n = 8; for (let i = 0; i < n; i++) { let a = (-84 + i * 96 / n) * side, b = (-84 + (i + 1) * 96 / n) * side; if (side < 0) [a, b] = [b, a]; block(f, [at(a, r + .3, u), at(b, r + .3, u), at(b, r - 9, u), at(a, r - 9, u)], [at(a, r + .3, u + 2), at(b, r + .3, u + 2), at(b, r - 9, u + 2), at(a, r - 9, u + 2)]); } });
    f.ice(-24, 24, U, U + 105, D - .3); f.walls(23, D - .3, D + 5, U + 1, U + 103); return [0, D - .3, U + 105]; });
  L.part('Icy hill', 'Boost (Shift) up the hill, just enough to get over it, then side jets (4 and 6) to the openings on the way down', { v: 45, low: -20, wide: 30 }, f => {
    const P = WAY['Icy hill'] = line([0, 0, 14], [[60, 0, 48, 0], [183, 0, 48, 0], [150, 0, 0, 0], [70, 0, -24, 0], [220, 0, -24, 0], [60, 0, 0, 0], [50, 0, 14, 0], [50, 0, 0, 0], [15, 0, 0, 0]]); f.iceroad(P.pts, { width: 40, rail: 'both', railHigh: 1.3 }); for (const [s, o] of [[560, -8], [664, 8]]) { wall(f, P, s, -20, o - 7, 10); wall(f, P, s, o + 7, 20, 10); } return P.end; });
  L.part('Slide the corner', 'Spin left (4 and 9) until you face half backwards, then boost (Shift): it stops you and throws you out along the road on the left', { v: 49, low: -30, off: ['reverse'], wide: 30, via: [[-14, 0, 116]] }, f => {
    f.ice(-18, 18, 14, 92); f.box(-18.8, -18, 0, 9, 14, 92); f.ice(-120, 18, 92, 152); f.box(-90, 18, 0, 4, 152, 154, 'hazard', { deadly: true }); return [-120, 0, 130, 90]; });
  L.part('Ice floes', 'Jump (Space) from floe to floe, and use the side jets (4 and 6) to stay over them', { v: 34, low: -50, wide: 40 }, f => {
    const P = line([0, 0, 14], [[36, 0, -26, 0], [16, 0, -26, 0], [40, 0, 0, 0], [30, 0, 0, 0]]), y = P.end[1] - 1, E = P.end[2]; WAY['Ice floes'] = { E, y }; f.iceroad(P.pts, { width: 40 }); [38, 156, 274].forEach((d, i) => f.mover('floe' + i, t => ({ p: [10 * Math.sin((t / 11 + i * .37) * 2 * Math.PI), y, E + d + 42] }), M => { M.box([0, -2, 0], [36, 2, 84], { kind: 'glass', grip: .06 }); })); f.ice(-20, 20, E + 392, E + 480, y); return [0, y, E + 480]; });
  L.part('Leaning away', 'The road leans away from the bend. Hold the right jets (6) to stay up on it, and turn with A', { v: 42, low: -45, wide: 26 }, f => {
    const P = WAY['Leaning away'] = line([0, 0, 14], [[45, 0, -2, -26], [220, 48, -2, -26], [45, 0, 0, 0]]); f.iceroad(P.pts, { width: 26, bank: P.bank }); return P.end; });
  L.part('Long slide', 'All of it, faster: hold the left jets (4) round the bend, line up for the two openings, then boost (Shift) over the gap', { arrows: [[715, -132, 262, 180, 26, 'board', -90]], v: 42, low: -170, wide: 26 }, f => {
    const P = WAY['Long slide'] = line([0, 0, 14], [[50, 0, -18, 0], [70, 0, -18, -36], [215, -90, -8, -36], [60, 0, -10, 0], [220, 0, -10, 0], [50, 0, 0, 0], [35, 0, 12, 0]]); f.iceroad(P.pts, { width: 30, bank: P.bank }); for (const [s, o] of [[450, 8], [550, -8]]) { wall(f, P, s, -15, o - 6.5, 10); wall(f, P, s, o + 6.5, 15, 10); }
    const e = P.at(P.long), g = L.frame(f.W(...e.p), f.yaw + e.h), G = 100; g.ice(-20, 20, G, G + 130, -6); return [...f.local(g.W(0, -6, G + 130)), e.h]; });
  L.endCourse();
})();
  from = 'runworks';
(function () {
  const L = LEVEL; L.name = 'runworks'; L.course('Machines'); const D = { kind: 'hazard', deadly: true }, S = { kind: 'steel' }, W = L.works = {}, { sin, cos, PI } = Math, TAU = PI * 2;
  const press = (f, u, r, shift, y0 = 0) => { const y = t => .4 + 8 * L.cycle(t, [[1.6, 1], [.35, 0], [.55, 0], [.7, 1]], shift); f.mover('press' + u, t => ({ p: [0, y0 + y(t), u] }), M => { M.box([0, 0, 0], [2 * r - 1, 3, 10], D); M.box([0, 3, 0], [2 * r - 5, 34, 7], S); });
    for (const e of [-1, 1]) f.box(e * (r + 2.8) - 2, e * (r + 2.8) + 2, y0 - 12, y0 + 50, u - 5, u + 5, 'steel'); f.box(-r - 4.8, r + 4.8, y0 + 50, y0 + 54, u - 5, u + 5, 'hazard'); return { u, y }; };
  const hammer = (f, u, shift, T = 4, y0 = 0) => { const x = t => 15 * sin((t + shift) / T * TAU); f.mover('hammer' + u, t => ({ p: [0, y0 + 60, u], roll: Math.asin(x(t) / 56) * 180 / PI }), M => { M.box([0, -59.2, 0], [11, 8, 5], D); M.box([0, -51.2, 0], [2, 51, 2], S); });
    for (const e of [-1, 1]) f.box(e * 27 - 1.5, e * 27 + 1.5, y0 - 60, y0 + 62, u - 2, u + 2, 'steel'); f.box(-28.5, 28.5, y0 + 62, y0 + 65, u - 2, u + 2, 'steel'); return { u, x }; };
  const wheel = (f, u, y0, shift, way, R, low, up = R + 20, big = 20) => { const a = t => way * (t + shift) * 40, n = R - 6; f.mover('wheel' + u, t => ({ p: [0, y0, u], roll: a(t) % 360 }), M => { M.box([0, -4.5, 0], [9, 9, 4], D); for (let i = 0; i < 3; i++) { const b = i * TAU / 3, q = 4 + n / 2; M.box([cos(b) * q + sin(b) * 1.25, sin(b) * q - cos(b) * 1.25, 0], [n, 2.5, 3], { ...D, roll: i * 120 }); } });
    for (const e of [-1, 1]) f.box(Math.min(e * R, e * (R + big)), Math.max(e * R, e * (R + big)), y0 - low, y0 + up, u - 1.5, u + 1.5, 'hazard', { deadly: true }); f.box(-R, R, y0 + R, y0 + up, u - 1.5, u + 1.5, 'hazard', { deadly: true }); return { u, y0, a }; };
  const launch = (f, u0, u1, w, y = 0, h = 4.5, up = 36, ice) => { const p = [[0, y, u0]]; if (u1 - up > u0 + 1) p.push([0, y, u1 - up]); for (let i = 1; i <= 7; i++) p.push([0, y + h * (i / 7) ** 2, u1 - up + up * i / 7]); ice ? f.iceroad(p, { width: w }) : f.road(p, { width: w }); };
  const wind = (f, u0, u1, r, y, top) => { const d = f.dir(0, 0, 1); f.zone({ at: [0, y + 5, (u0 + u1) / 2], size: [2 * r, 12, u1 - u0], look: 'wind', push: (p, v) => { const a = v[0] * d[0] + v[2] * d[2] < top ? 21 : 0; return [d[0] * a, 0, d[2] * a]; } }); };
  L.part('Presses', 'The floor is ice. Boost (Shift) or slow down with the reverse boosters (2) to go under each press while it is up', { v: 40, wide: 18 }, f => { f.ice(-9, 9, 14, 330); f.walls(9, -1, 7, 14, 330); f.slab(-15, 15, 330, 400);
    W.presses = [[110, 0], [200, 1.07], [290, 2.13]].map(([u, k]) => press(f, u, 9.8, k - u / 40)); return [0, 0, 400]; });
  L.part('Hammers', 'Ice again. Side jets (4 and 6) push you to the side each hammer has just left', { v: 40, wide: 30, ice: true }, f => { f.ice(-16.5, 16.5, 14, 480); W.hammers = [0, 1, 2, 3].map(i => hammer(f, 105 + i * 107, i * 1.3 - (105 + i * 107) / 40)); for (const [a, b] of [[14, 99], [111, 206], [218, 313], [325, 420], [432, 540]]) f.walls(16.5, -1, 2, a, b); f.slab(-16.5, 16.5, 480, 540); return [0, 0, 540]; });
  L.part('Fan', 'Reverse boosters (2) to stay over the fan while it lifts you. At the top turn right (7 + 6) and boost out of the opening', { arrows: [[0, 34, 118, 0, 24, 'ahead'], [8, 60, 118, -90, 18, 'ahead']], v: 36, low: -34 }, f => { const o = 'concrete', y1 = 76; f.slab(-8, 8, 14, 60); f.walls(8, -1, 5, 14, 58);
    f.box(-25, 25, -40, -1, 58.5, 60, o); f.box(-25, -9, -1, y1, 58.5, 60, o); f.box(9, 25, -1, y1, 58.5, 60, o); f.box(-9, 9, 10, y1, 58.5, 60, o); f.box(-25, 25, -40, y1, 122, 123.5, o); f.box(-26.5, -25, -40, y1, 58.5, 123.5, o);
    f.box(25, 26.5, -40, 39, 58.5, 123.5, o); f.box(25, 26.5, 39, 60, 58.5, 74, 'hazard'); f.box(25, 26.5, 39, 60, 108, 123.5, 'hazard'); f.box(25, 26.5, 60, y1, 58.5, 123.5, 'hazard'); f.box(-25, 25, -41, -38, 60, 122, 'steel');
    f.mover('blades', t => ({ p: [0, -30, 91], yaw: t * 150 % 360 }), M => { M.box([0, -2, 0], [8, 5, 8], S); M.box([0, 0, 0], [46, 1, 6], D); M.box([0, 0, 0], [6, 1, 46], D); });
    const top = f.at[1] + 47; f.zone({ at: [0, 18, 91], size: [50, 96, 61], look: 'wind', push: (p, v) => { const want = Math.max(-8, Math.min(15, (top - p[1]) * .9)); return [-v[0] * .15, Math.max(0, Math.min(45, 15 + (want - v[1]) * 2.5)), -v[2] * .15]; } });
    f.slab(26.5, 120, 74, 108, 39); return [120, 39, 91, -90]; });
  L.part('Rising floors', 'Each floor goes up and down. Jump (Space) from one to the next, and boost with your nose up (5) when the next one is high', { v: 40, wide: 20 }, f => { f.slab(-10, 10, 14, 60); W.floors = [0, 1, 2].map(i => { const u0 = 100 + i * 90, y = t => 3.8 * sin((t / 5 + i / 3) * TAU); f.mover('floor' + i, t => ({ p: [0, y(t), u0 + 26] }), M => { M.box([0, -1.5, 0], [24, 1.5, 52], S); M.box([0, -2 - 1.2 * cos(.313), 32.2 - 1.2 * sin(.313)], [24, 1.2, 13], { kind: 'hazard', pitch: 17.9 }); M.box([0, -60, 0], [9, 58.5, 9], S); }); return { u0, u1: u0 + 52, y }; }); f.road([[0, -4, 358], [0, 0, 370]], { width: 30, straight: true, kind: 'hazard' }); f.slab(-15, 15, 370, 460); return [0, 0, 460]; });
  L.part('Wind tunnel', 'The wind throws you off the ramp. Side jets (4 or 6) past the hanging weight, on the side it is not', { arrows: [[0, -8, 590, 180, 34, 'board']], v: 44, low: -60 }, f => { f.slab(-8, 8, 14, 150); f.walls(8, -1, 9, 14, 150, 'steel'); wind(f, 15, 149, 8, 0, 80); launch(f, 150, 220, 16, 0, 7, 60);
    const at = 318, x = t => 11 * sin(t / 5 * TAU); f.mover('weight', t => ({ p: [0, 76, at], roll: Math.asin(x(t) / 70) * 180 / PI }), M => { M.box([0, -90, 0], [22, 40, 8], D); M.box([0, -50, 0], [2, 50, 2], S); }); for (const e of [-1, 1]) f.box(e * 50 - 2, e * 50 + 2, -80, 78, at - 3, at + 3, 'steel'); f.box(-52, 52, 78, 82, at - 3, at + 3, 'steel'); W.weight = { u: at, x };
    f.slab(-24, 24, 370, 600, -8); return [0, -8, 600]; });
  L.part('Turntable', 'Down onto the ice. Reverse boosters (2) to stop, then the right jets (6), or a spin left (9 + 4) and boost, to leave on the left', { arrows: [[0, -1, 178, 90, 15, 'ahead']], v: 38, low: -30 }, f => { const c = 116, y = -6; f.slab(-8, 8, 14, 50); const ring = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU; return [65 * cos(a), 65 * sin(a)]; });
    f.mover('table', t => ({ p: [0, y, c], yaw: -t * 20 % 360 }), M => { M.slab(ring, 0, { kind: 'glass', grip: .06, thick: 2 }); M.box([0, 0, 0], [6, 6, 6], { kind: 'hazard' }); for (let i = 0; i < 4; i++) { const a = i * PI / 2; M.box([36 * cos(a), 0, 36 * sin(a)], i % 2 ? [2, 2.4, 52] : [52, 2.4, 2], { kind: 'hazard' }); } });
    for (let i = 0; i < 28; i++) { const a = (i + .5) / 28 * TAU, x = sin(a), z = -cos(a); if (x < -.96) continue; const p = [67 * x, 67 * z], w = 15.6, south = z < -.97; L.box(f.W(p[0], y - 3, c + p[1]), [w, south ? 5 : 12, 2], { yaw: f.yaw - Math.atan2(p[0], p[1]) * 180 / PI, kind: 'concrete' }); }
    f.slab(-180, -66, c - 17, c + 17, y); for (const e of [-1, 1]) f.box(-180, -68, y - 1, y + 2.5, c + e * 17.4 - .4, c + e * 17.4 + .4, 'concrete'); return [-180, y, c, 90]; });
  L.part('Wheels', 'Go past the middle on the side where no arm is coming, with the side jets (4 and 6)', { v: 40, wide: 30, ice: true, low: -50 }, f => { f.ice(-17, 17, 14, 118); f.ice(-17, 17, 122, 180); W.wheel1 = wheel(f, 120, 3, 0, 1, 19, 40); launch(f, 180, 226, 34, 0, 4.5, 36, true); W.wheel2 = wheel(f, 258, 9.5, 2, -1, 26, 60); f.slab(-22, 22, 272, 380, -4); return [0, -4, 380]; });
  L.part('Oncoming walls', 'The walls come at you over the ice. Side jets (4 and 6) to the open side, Space over the low one', { v: 40, wide: 30, ice: true }, f => { f.ice(-15, 15, 14, 420); f.walls(15, -1, 15, 14, 420); f.walls(15, -1, 6, 420, 520); f.box(-15.8, 15.8, 15, 16, 84, 372, 'steel'); const V = 22, N = 3, G = 130, U = 460;
    W.walls = [0, 1, 2].map(i => { const at = t => U - ((t * V + i * G) % (N * G) + N * G) % (N * G), lift = t => { const u = at(t); return u < 64 ? Math.min(1, (64 - u) / 18) * 20 : u > 410 ? (u - 410) * .6 : 0; }; f.mover('wall' + i, t => ({ p: [0, lift(t), at(t)] }), M => { if (i === 0) M.box([5.8, .3, 0], [17.6, 14, 3], D); if (i === 2) M.box([-5.8, .3, 0], [17.6, 14, 3], D); if (i === 1) { M.box([0, .3, 0], [29.2, 1.8, 3], D); M.box([0, 10.3, 0], [29.2, 4, 3], D); } }); return { at, i }; });
    f.slab(-15, 15, 420, 520); return [0, 0, 520]; });
  L.part('The whole works', 'Under the press, past the wheel, past two hammers, then the wind throws you past the last wheel', { arrows: [[0, -8, 1000, 180, 26, 'board']], v: 44, wide: 20, low: -60 }, f => { f.slab(-10, 10, 14, 100, 0, 'belt', { flow: f.dir(0, 0, 12) }); f.slab(-10, 10, 100, 152); f.walls(10, -1, 7, 14, 150); W.press9 = press(f, 140, 10.8, 0);
    f.ice(-17, 17, 152, 196); launch(f, 196, 240, 34, 0, 4.5, 36, true); W.wheel9 = wheel(f, 272, 9.5, 0, 1, 26, 60); f.ice(-17, 17, 288, 590, -4); W.hammers9 = [0, 1].map(i => hammer(f, 440 + i * 95, i * 1.6, 4, -4)); for (const [a, b] of [[300, 434], [446, 529], [541, 650]]) f.walls(17, -5, -2, a, b); wind(f, 565, 650, 17, -4, 72); launch(f, 590, 710, 34, -4, 7, 60, true); W.wheel10 = wheel(f, 772, 13, 3, -1, 26, 60); f.slab(-24, 24, 820, 1010, -8); return [0, -8, 1010]; });
  L.endCourse();
})();
  from = 'runcity';
(function () {
  const L = LEVEL; L.name = 'runcity'; L.course('Tight corners', { seed: 23, high: 0 });
  const KINDS = ['windows', 'brick', 'windows', 'concrete', 'windows'], TOPS = [38, 46, 34, 52, 42, 58]; let n = 0;
  const house = (f, x0, x1, u0, u1, o = {}) => { n++; f.box(x0, x1, o.low === undefined ? -34 : o.low, o.top === undefined ? TOPS[n % 6] : o.top, u0, u1, o.kind || KINDS[n % 5], { top: 'concrete', bounce: o.bounce }); };
  const SOFT = .8;
  const arch = (f, x0, x1, a, b, u0, u1, o = {}) => { const y = o.y || 0, low = y + (o.low === undefined ? -34 : o.low), top = y + (o.top === undefined ? 40 : o.top), k = o.kind || 'brick'; if (a - x0 > .1) f.box(x0, a, low, top, u0, u1, k, { top: 'concrete' }); if (x1 - b > .1) f.box(b, x1, low, top, u0, u1, k, { top: 'concrete' }); f.box(a, b, y + 8, y + 10, u0, u1, 'hazard'); f.box(a, b, y + 10, top, u0, u1, k, { top: 'concrete' }); if (o.fuel !== false) L.pad(f.W((a + b) / 2, y, u1 + 7), 6); };
  const turned = (f, x, y, u, turn) => L.frame(f.W(x, y, u), f.yaw + turn);
  const strip = (f, x0, x1, u0, u1, y = 0) => f.slab(x0, x1, u0, u1, y, 'hazard', { grip: .06 });
  const turnHere = (f, x, y, u, head, turn, fuel = true) => { const g = turned(f, x, y, u, head); if (fuel) L.pad(g.W(0, 0, 0), 7); };
  const chevrons = (f, x, y, u, head, turn) => f.sign(turn > 0 ? '<<<' : '>>>', [x, y, u], { turn: head, high: 5, color: '#14101a', back: '#ffb640' });
  const wall = (f, [x0, u0], [x1, u1], y0, y1, kind = 'concrete') => { const g = turned(f, x0, 0, u0, Math.atan2(x0 - x1, u1 - u0) * 180 / Math.PI); g.box(-.5, .5, y0, y1, 0, Math.hypot(x1 - x0, u1 - u0), kind); };
  L.part('First corner', 'The street is ice. Spin left (9 + 4), then boost (Shift) out through the archway', { v: 36 }, f => {
    f.ice(-8, 8, 14, 100); f.ice(-52, -8, 84, 100); f.slab(-78, -52, 84, 100);
    house(f, -78, -8, 15, 84); house(f, 8, 26, 15, 118); house(f, -78, 8, 100, 118, { bounce: SOFT });
    turnHere(f, 0, 0, 92, 0, 90); chevrons(f, 0, 8, 99.7, 0, 90); const g = turned(f, 0, 0, 92, 90); arch(g, -8, 8, -.5, 7.8, 24, 32); return [-78, 0, 92, 90];
  });
  L.part('Left, then right', 'No wall to stop you now. Slow down with the reverse boosters (2), then spin (9 + 4 left, 7 + 6 right)', { v: 36 }, f => {
    f.ice(-8, 8, 14, 116); strip(f, -8, 8, 116, 120); house(f, 8, 26, 15, 120); house(f, -74, -8, 15, 80); house(f, -74, -8, 96, 120);
    f.ice(-110, -8, 80, 96); strip(f, -114, -110, 80, 96); turnHere(f, 0, 0, 88, 0, 90); turnHere(f, -82, 0, 88, 90, -90); chevrons(f, 0, 3, 122, 0, 90); chevrons(f, -116, 3, 88, 90, -90); const g = turned(f, 0, 0, 88, 90); arch(g, -8, 8, -4.2, 4.2, 22, 30);
    house(f, -114, -74, 62, 80); f.ice(-90, -74, 96, 136); f.slab(-90, -74, 136, 160); arch(f, -90, -74, -86.2, -77.8, 108, 116); house(f, -74, -56, 120, 160); house(f, -114, -90, 96, 160); return [-82, 0, 160, 0];
  });
  L.part('Car park', 'Down four floors. At each wall, spin left (9 + 4) and boost (Shift)', { v: 32, low: -60 }, f => {
    const S = 50, h = 7, D = 4;
    f.ice(-h, h, 14, S + h); const legs = [[0, S, 90], [-S, S, 180], [-S, 0, 270], [0, 0, 0]];
    legs.forEach(([x, u, t], i) => { const y = -D * i, g = turned(f, x, y, u, t), last = i === 3; turnHere(f, x, y, u, t - 90, 90); const q = turned(f, x, y, u, t - 90); chevrons(q, 0, 7, h - .3, 0, 90); g.ice(-h, h, h, 20); g.ice(-h, h, 20, last ? S + h + 12 : S + h, -D); arch(g, -h, h, -1.7, 6.6, 12, 19, { low: -D - 3, top: 7.9 + (i ? 1 : 6), kind: 'concrete' }); });
    const w = (x0, x1, u0, u1, y0, y1) => f.box(x0, x1, y0, y1, u0, u1, 'concrete', { bounce: SOFT }); w(-S + h, -h, h, S - h, -44, 16);
    w(h, h + 2, 14.5, S + h + 2, -44, 16); w(h, h + 2, -h - 2, 14.5, -44, -1.6); w(-S - h - 2, -S - h, -h - 2, S + h + 2, -44, 16); w(-S - h, h, -h - 2, -h, -44, -1.6); w(-S - h, -h - 2.5, -h - 2, -h, -1.6, 16); w(-S - h, -h, S + h, S + h + 2, -44, 16); w(-h, h, S + h, S + h + 2, -5, 16);
    f.slab(-8, 8, S + h + 12, S + h + 34, -16); return [0, -16, S + h + 34];
  });
  L.part('In one window, out the next', 'Fly in through the window and brake (S), spin right (7 + 6) on the ice and boost (Shift) out of the other one', { v: 40, low: -50 }, f => {
    f.slab(-8, 8, 14, 50); const y = -4, U = 146;
    f.slab(-14, 62, 68, 108, y, 'concrete'); f.ice(-14, 62, 108, U, y);
    arch(f, -14, 62, -7, 7, 66, 68, { y, kind: 'windows', top: 44, fuel: false }); L.pad(f.W(30, y, U - 8), 7); f.box(-16, -14, -44, 40, 66, U + 2, 'brick', { top: 'concrete' }); f.box(-14, 62, -44, 40, U, U + 2, 'windows', { top: 'concrete', bounce: SOFT });
    turnHere(f, 0, y, U - 8, 0, -90); chevrons(f, 0, y + 7, U - .3, 0, -90); const g = turned(f, 62, y, 0, -90); arch(g, -U - 2, -66, -U + .3, -U + 8.7, 0, 2, { kind: 'windows', top: 44, fuel: false }); f.box(-14, 62, y + 14, y + 15, 68, U, 'concrete');
    f.slab(84, 170, U - 24, U + 12, -18); return [170, -18, U - 6, -90];
  });
  L.part('Dead end', 'You drop into a dead end. Back out with the reverse boosters (2), spin left (9 + 4) and boost (Shift) away', { arrows: [[-11, -8, 54, 90, 10, 'ahead']], v: 36, low: -70 }, f => {
    const r = 4.3, D = -14, E = 160, dy = -.14 * (E - 58); f.slab(-8, 8, 14, 60); wall(f, [-8, 18], [-r - .5, 34], 0, 6, 'brick'); wall(f, [8, 18], [r + .5, 34], 0, 6, 'brick'); f.walls(r, 0, 6, 34, 60, 'brick');
    for (const e of [-1, 1]) f.box(Math.min(e * r, e * 24), Math.max(e * r, e * 24), -50, e > 0 ? 34 : 26, 60, E + 16, e > 0 ? 'windows' : 'brick', { top: 'concrete' }); f.box(-r, r, -50, 30, E, E + 16, 'hazard');
    f.iceroad([[0, D, 58], [0, D + dy * .25, 58 + (E - 58) * .25], [0, D + dy * .5, 58 + (E - 58) * .5], [0, D + dy, E]], { width: 2 * r });
    f.ice(-26, 14, 24, 58, D); f.box(14, 16, -50, -1.6, 22, 60, 'concrete'); f.box(-18, 14, -50, -1.6, 22, 24, 'concrete'); f.box(-24, -r, -50, -1.6, 58, 60, 'concrete'); f.box(r, 14, -50, -1.6, 58, 60, 'concrete');
    const g = turned(f, 0, D, 42, 90); L.pad(g.W(0, 0, 0), 7); arch(g, -18, 16, -4.2, 4.2, 18, 26, { top: 12.4 }); g.slab(-8, 8, 26, 62); house(f, -62, -26, 14, 34, { low: -50, top: 10 }); house(f, -62, -26, 50, 70, { low: -50, top: 24 }); return [-62, D, 42, 90];
  });
  L.part('Roof to roof', 'Jump (Space) to each roof, stop on it (S), turn and jump again. Boost (Shift) for the run-up', { arrows: [[9, 3, 122, -90, 16], [62, 5, 122, 0, 16]], v: 34, low: -30 }, f0 => {
    const f = turned(f0, 0, 0, 16, 0), roof = (x0, x1, u0, u1, y, kind = 'windows') => { f.box(x0 + .5, x1 - .5, -70, y - 1, u0 + .5, u1 - .5, kind); f.slab(x0, x1, u0, u1, y, 'concrete'); };
    f.slab(-8, 8, -2, 44); roof(-20, 20, 66, 128, 3); roof(36, 88, 60, 120, 5, 'brick'); roof(42, 82, 136, 190, 7); f.slab(54, 70, 190, 206, 7); L.pad(f.W(0, 3, 98), 8); L.pad(f.W(62, 5, 88), 8); return [62, 7, 222, 0];
  });
  L.part('Side streets', 'Stop beside the opening with the reverse boosters (2), then slide through it sideways with the side jets (4 pushes right, 6 left)', { v: 34 }, f => {
    const r = 4.2, X = 11; f.ice(-r, r, 14, 100); strip(f, -r, r, 100, 104); f.ice(X - r, X + r, 70, 190); strip(f, X - r, X + r, 190, 194); f.ice(-r, r, 160, 236); f.slab(-8, 8, 236, 262);
    f.ice(r, X - r, 76, 100); f.ice(r, X - r, 166, 190); chevrons(f, 0, 3, 107, 0, -90); chevrons(f, X, 3, 197, 0, 90); wall(f, [-8, 15], [-r - .5, 30], 0, 8); wall(f, [8, 15], [r + .5, 30], 0, 8);
    const low = -26; house(f, -22, -r, 30, 236, { low, kind: 'windows' }); house(f, r, X - r, 30, 76, { low, kind: 'brick', top: 30 }); house(f, X - r, X + r + 14, 30, 70, { low }); house(f, X + r, X + r + 14, 70, 206, { low, kind: 'windows' }); house(f, -r, X - r, 112, 160, { low, kind: 'brick', top: 36 }); house(f, r, X - r, 100, 112, { low, kind: 'brick', top: 36 }); house(f, r, X - r, 160, 166, { low, kind: 'brick', top: 36 }); house(f, r, X - r, 190, 236, { low, kind: 'brick' }); house(f, X - r, X + r, 202, 236, { low, kind: 'concrete' });
    return [0, 0, 262, 0];
  });
  L.part('Turn back in the air', 'Leave the ramp slowly, spin right round in the air (9 + 4), nose a little up (5) and boost (Shift) back to the road underneath', { arrows: [[0, -14, 174, 180, 18, 'ahead'], [0, -68, 40, 180, 40]], v: 24, low: -88, off: ['reverse'] }, f => {
    f.kicker(14, 74, 0, 16); house(f, -26, -8, 15, 72, { low: -26, top: 30 }); house(f, 8, 26, 15, 72, { low: -26, top: 36 }); f.slab(-24, 24, -40, 96, -68); f.box(-40, 40, -100, 30, 180, 200, 'windows', { top: 'concrete' }); f.sign('TURN BACK', [0, 4, 179.4], { high: 9, color: '#14101a', back: '#ffb640' }); return [0, -68, -40, 180];
  });
  L.part('Last run', 'Left, right, left. Spin early, boost (Shift) out of every corner and on off the ramp', { arrows: [[-305, -15, 168, 180, 24, 'board', 90]], v: 40, low: -45 }, f => {
    const lo = -30, A = -76, B = 168, D = -8, W = A - 38;
    turnHere(f, 0, 0, 82, 0, 90); turnHere(f, A, 0, 82, 90, -90); turnHere(f, A, 0, B - 24, 0, 90, false); L.pad(f.W(A, D, B), 7); chevrons(f, 0, 8, 89.7, 0, 90); chevrons(f, A - 32, 3, 82, 90, -90); chevrons(f, A, D + 8, B + 7.7, 0, 90);
    f.ice(-8, 8, 14, 90); house(f, 8, 24, 15, 108, { top: 20, low: lo }); house(f, A + 16, -8, 15, 74, { top: 20, low: lo }); house(f, A + 8, 8, 90, 108, { top: 26, low: lo, bounce: SOFT });
    f.ice(A - 26, -8, 74, 90); strip(f, A - 30, A - 26, 74, 90); arch(turned(f, 0, 0, 82, 90), -8, 8, -.5, 7.8, 22, 29, { top: 24, low: lo }); house(f, A - 30, A + 16, 56, 74, { low: lo });
    f.ice(A - 8, A + 8, 90, B - 30); arch(f, A - 8, A + 8, A - 4.2, A + 4.2, 102, 109, { low: lo }); house(f, A + 8, A + 26, 108, B + 26, { low: lo }); house(f, A - 32, A - 8, 90, B - 8, { low: lo });
    f.ice(A - 8, A + 8, B - 30, B + 8, D); f.ice(W, A - 8, B - 8, B + 8, D); house(f, A - 32, A + 8, B + 8, B + 26, { low: lo, bounce: SOFT }); arch(turned(f, A, D, B, 90), -8, 8, -.5, 7.8, 22, 29, { low: lo + 8 });
    const g = turned(f, W, D, B, 90); g.kicker(0, 66, 0, 16); g.slab(-17, 17, 136, 200, -7); return [W - 200, D - 7, B, 90];
  });
  L.endCourse();
})();
  from = 'runlean';
(function () {
  const L = LEVEL, RD = Math.PI / 180; L.name = 'runlean'; const C = L.course('Leaning', { high: 60 }), W = C.ways = {};
  const LINE = { kind: 'paint', color: 0xff7a08, glow: .9, ghost: true };
  const pen = (f, u = 14, x = 0, y = 0) => {
    const q = { x, y, u, h: 0, b: 0 }; let P = [], B = []; const mark = () => { P.push([q.x, q.y, q.u]); B.push(q.b); }, go = (n, step, drop, lean, turn) => { if (!P.length) mark(); const b = q.b, y = q.y; for (let i = 1; i <= n; i++) { const h = q.h + turn / 2; q.x -= Math.sin(h * RD) * step; q.u += Math.cos(h * RD) * step; q.h += turn; q.y = y - drop * i / n; q.b = b + (lean - b) * i / n; mark(); } return p; };
    const p = { q, line: (m, lean = q.b, drop = 0) => { const n = Math.ceil(m / 9); return go(n, m / n, drop, lean, 0); }, arc: (deg, R, lean = q.b, drop = 0) => { const n = Math.ceil(Math.abs(deg) * RD * R / 9), t = deg / n; return go(n, 2 * R * Math.sin(Math.abs(t) / 2 * RD), drop, lean, t); },
      hop: (m, drop, lean, side = 0) => { const h = q.h * RD; q.x += -Math.sin(h) * m + Math.cos(h) * side; q.u += Math.cos(h) * m + Math.sin(h) * side; q.y -= drop; q.b = lean; return p; },
      road: (name, width, o = {}) => { W[name] = (o.ice ? f.iceroad : f.road)(P, Object.assign({ width, bank: B }, o)); W[name].w = width; for (const e of [-1, 1]) L.sweep(P.map(p => f.W(...p)), [[e * (width / 2 - .45) - .4, .05], [e * (width / 2 - .45) + .4, .05]], Object.assign({ bank: B }, LINE)); P = []; B = []; return p; }, end: () => [q.x, q.y, q.u, q.h] }; return p;
  };
  const over = C.over = (F, p) => { let g = F.frames[0], m = 1e9; for (const f of F.frames) { const d = (f.p[0] - p[0]) ** 2 + (f.p[1] - p[1]) ** 2 + (f.p[2] - p[2]) ** 2; if (d < m) { m = d; g = f; } } const r = [p[0] - g.p[0], p[1] - g.p[1], p[2] - g.p[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return { q: dot(r, g.R), d: dot(r, g.N), e: dot(r, g.T), a: g.u, g }; };
  const flat = (names, m, least = .74) => L.grace((x, y, u, k) => { for (const n of names) { const F = W[n], o = over(F, k.p); if (o.a < m && Math.abs(o.e) < 3 && Math.abs(o.q) < F.w / 2 && o.d > -1 && (o.d < 2 || k.wheels && o.d < 3.4) && k.A[1][0] * o.g.N[0] + k.A[1][1] * o.g.N[1] + k.A[1][2] * o.g.N[2] < least) return 'Lean the way the road leans'; } return false; });
  const keep = (names, from, look) => (x, y, u, k) => { for (const n of names) { const F = W[n], o = over(F, k.p); if (o.a > from && u > 20 && Math.abs(o.e) < 40 && (o.d > 15 || Math.abs(o.q) > F.w / 2 + 12)) return 'Keep to the road'; } return look && look(x, y, u, k); };
  const block = (F, a, q0, q1, h, long = 2) => { const g = F.frames.reduce((s, f) => Math.abs(f.u - a) < Math.abs(s.u - a) ? f : s), at = (q, y, t) => [0, 1, 2].map(i => g.p[i] + g.R[i] * q + g.N[i] * y + g.T[i] * t), o = { kind: 'hazard', deadly: true, glow: .3 }, c = [[q0, -.4], [q1, -.4], [q1, h], [q0, h]], A = c.map(([q, y]) => at(q, y, 0)), B = c.map(([q, y]) => at(q, y, long)); L.quad(A, o); L.quad([...B].reverse(), o); for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; L.quad([A[k], A[i], B[i], B[k]], o); } };
  const edge = (f, u, w, y = 0) => f.slab(-w, w, u - 4, u, y, 'hazard');
  L.part('Land in the lean', 'The bend below leans right. Off the edge, tilt right (1) to match it and land on your wheels', { v: 44, low: -60, bad: keep(['drop'], 70, flat(['drop'], 120)) }, f => {
    f.slab(-8, 8, 14, 56); edge(f, 60, 8); const p = pen(f, 60); p.hop(38, 17, -52); p.arc(-62, 120).arc(-14, 120, -20).line(40, 0).road('drop', 22); return p.end(); });
  L.part('Left lean, right lean', 'Hold the left bend, fly off its end, tilt right (1) and land leaning right', { v: 42, low: -70, wide: 22, bad: keep(['right'], 70, flat(['right'], 112)) }, f => {
    const p = pen(f); p.line(45, 45).arc(58, 95).road('left', 18); p.hop(48, 20, -52).arc(-70, 100).arc(-14, 100, -20).line(40, 0).road('right', 20); return p.end(); });
  L.part('Gap on your side', 'Off the ramp, tilt left onto your side (3), then hold the left jets (4) to stay up. Level out (1) to land', { arrows: [[6, -1, 376, 180, 26, 'board']], v: 44, off: ['jump', 'boost'] }, f => {
    f.kicker(14, 94, 0, 15); f.walls(7, -5, 3, 40, 92); f.slab(-20, 32, 266, 385, -1); f.box(-20, 32, -1.9, -1.1, 265.6, 265.8, 'paint', LINE); return [6, -1, 385]; });
  L.part('Lean and hop', 'Each road leans towards the next. Jump (Space) and it throws you across, then tilt the other way (3, then 1, then 3)', { v: 42, low: -45, wide: 24, bad: flat(['hop2', 'hop3', 'hop4'], 400, .8) }, f => {
    f.slab(-12, 12, 14, 44); let p = pen(f, 44); p.line(45, -38).line(85).road('hop1', 14); for (let i = 2; i < 5; i++) { const e = i % 2 ? -1 : 1; p.hop(-25, 3, e * 38, e * 12.6); p.line(i < 4 ? 130 : 110); if (i > 3) p.line(45, 0); p.road('hop' + i, 16); } return p.end(); });
  L.part('Leaning ice', 'Ice, but it leans into every bend. Keep your speed (Shift) and use the side jets (4 and 6) to stay in the middle', { v: 44, low: -70, wide: 20 }, f => {
    const p = pen(f); p.line(45, 48).arc(75, 115, 48, 4).line(60, -48, 3).arc(-85, 115, -48, 4).line(50, 0).road('ice', 20, { ice: true }); return p.end(); });
  L.part('Along the wall', 'The road turns into a wall. Hold the right jets (6) to climb it, let go to slide down, and pass the striped blocks', { v: 44, low: -50, wide: 22 }, f => {
    const p = pen(f); p.line(75, -68).line(290).line(75, 0).line(40).road('wall', 28); block(W.wall, 130, -1, 14, 8); block(W.wall, 235, -14, 1, 8); block(W.wall, 340, -1, 14, 8); return p.end(); });
  L.part('High ledge', 'Off the ramp, tilt right onto your side (1), hold the right jets (6) and climb. Level out (3) over the top', { arrows: [[-5, 30, 340, 0, 24, 'ahead']], v: 44, wide: 24, off: ['jump', 'boost'] }, f => {
    f.slab(-12, 12, 14, 40); f.kicker(40, 120, 0, 15); f.walls(7, -5, 3, 72, 118); f.box(-30, 20, 10, 49, 344, 354); f.slab(-30, 20, 344, 475, 50); f.box(-30, 20, 48.2, 49.6, 343.6, 343.8, 'paint', LINE); return [-5, 50, 475]; });
  L.part('Wall to wall', 'Stay up on the wall with the right jets (6). Jump off it (Space), tilt left (3) and land on the other wall', { arrows: [[14, -12, 232, 0, 30]], wide: 28, v: 44, low: -70, bad: keep(['far'], 100, flat(['far'], 170)) }, f => {
    f.slab(-14, 14, 14, 50); const p = pen(f, 50); p.line(70, -74).line(80).road('near', 20); p.hop(-45, 12, 58, 19).line(60).arc(75, 90).line(60, 0).road('far', 28); return p.end(); });
  L.part('Three leans', 'Right, left, right: tilt across each gap (1, then 3, then 1) and never lift off the gas', { v: 44, low: -110, wide: 24, bad: keep(['one', 'two', 'three'], 60, flat(['one', 'two', 'three'], 105)) }, f => {
    f.slab(-12, 12, 14, 56); edge(f, 60, 12); const p = pen(f, 60); p.hop(38, 17, -52).arc(-60, 110).road('one', 20); p.hop(48, 20, 52).arc(75, 110).road('two', 20); p.hop(48, 20, -52).arc(-75, 110).arc(-12, 110, -20).line(45, 0).road('three', 22); return p.end(); });
  L.endCourse();
})();
  from = 'runfirst';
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
  Object.assign(L, { part, course, endCourse, name: 'runcut', title: 'Buttons cut out' }); const OFFS = {"runair Over the wall":["jump","side"],"runice Ice slalom":["steer","reverse"],"runworks Hammers":["boost","reverse"],"runcity Car park":["steer"],"runlean Land in the lean":["side","jump"],"runworks Presses":["side","steer"],"runice Ice floes":["boost","side"],"runair Bend in the air":["boost","nose"],"runcity Dead end":["steer","jump"],"runworks Wind tunnel":["boost","steer"],"runfirst Icy hill":["side","steer"],"runair The long flight":["steer","reverse"]}; for (const k of ["runair Over the wall","runice Ice slalom","runworks Hammers","runcity Car park","runlean Land in the lean","runworks Presses","runice Ice floes","runair Bend in the air","runcity Dead end","runworks Wind tunnel","runfirst Icy hill","runair The long flight"]) { const [n, how, o, build] = held[k]; L.part(n, how, OFFS[k] ? { ...o, off: [...new Set([...(o.off || []), ...OFFS[k]])] } : o, build); }
  L.endCourse();
})();
