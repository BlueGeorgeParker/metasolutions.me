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
