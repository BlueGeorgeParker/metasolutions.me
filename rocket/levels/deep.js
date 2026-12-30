(function () {
  const L = LEVEL, BOT = -620, STEP = 96, WALL = [0x4c4858, 0x5a4652, 0x44505e, 0x584c44, 0x6a5048]; L.deep = { BOT, STEP };
  L.deepBox = (at, size, o = {}) => { L.box(at, size, Object.assign({}, o, { ghost: true })); const a = Math.max(at[1], L.low - 15), b = Math.min(at[1] + size[1], 130); if (b > a) L.box([at[0], a, at[2]], [size[0], b - a, size[2]], Object.assign({}, o, { hidden: true, skip: (o.skip || '') + 'u' + (b < at[1] + size[1] ? 't' : '') })); };
  L.deepTower = (x, z, yaw, w, l, top, c = 0, o = {}) => {
    const col = WALL[c % WALL.length], tall = top - BOT, cut = tall > 500 ? [[1, BOT, BOT + tall * .62], [.8, BOT + tall * .62, BOT + tall * .86], [.56, BOT + tall * .86, top]] : [[1, BOT, top]];
    for (const [k, a, b] of cut) L.deepBox([x, a, z], [w * k, b - a, l * k], Object.assign({ yaw, kind: 'windows', color: col, top: 'concrete' }, o));
    for (let y = -STEP; y > -STEP * 5; y -= STEP) if (y < top - 20) L.box([x, y, z], [w + 5, 1.6, l + 5], { ghost: true, yaw, kind: 'concrete', color: 0x7a7078, skip: 'd' });
  };
  L.deepLane = (at, len, o = {}) => { const w = o.width || 22, step = o.step || 60, n = Math.round(len / step), P = i => { const q = at(i * len / n), r = [-q[4], q[3]]; return [[q[0] - r[0] * w / 2, q[1], q[2] - r[1] * w / 2], [q[0] + r[0] * w / 2, q[1], q[2] + r[1] * w / 2]]; };
    for (let i = 0; i < n; i++) { const [a, b] = P(i), [c, d] = P(i + 1); L.quad([a, b, d, c], { kind: 'tarmac', color: 0x5a5262, ghost: true }); if (i % 2 === 0) { const q = at((i + .5) * len / n), yaw = Math.atan2(-q[3], -q[4]) * 180 / Math.PI; L.box([q[0], q[1] + .1, q[2]], [1.2, .8, step * .5], { yaw, color: 0xffc888, glow: 1.6, ghost: true }); } }
    for (const d of [1, -1]) L.lanes.push({ F: { length: len, ring: true }, n: o.n || 10, speed: 24 + L.rnd() * 8, kinds: [0, 1, 2, 3, 4, 5, 9], where: u => { const q = at(d > 0 ? u : len - u), T = [q[3] * d, 0, q[4] * d], R = [-T[2], 0, T[0]]; return { p: [q[0] + R[0] * w * .24, q[1] + .02, q[2] + R[2] * w * .24], T, N: [0, 1, 0], R }; } }); };
})();
