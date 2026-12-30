(function () {
  const L = LEVEL, RD = Math.PI / 180; L.name = 'runglide'; L.course('Ice, harder', { look: { fog: .0006 } }); const WAY = L.glideways = {};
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
  L.part('Broken ice road', 'Each strip of ice ends. Slide across to the next one with the side jets (4 and 6), and stop on it with the opposite one', { v: 42, low: -25 }, f => {
    [[0, 14, 150, 0], [19, 66, 300, -3], [0, 216, 450, -6], [-19, 366, 500, -9]].forEach(([x, a, b, y]) => f.ice(x - 8, x + 8, a, b, y)); return [-19, -9, 500]; });
  L.part('Sliding jump', 'Slide to the right with the left jets (4), and jump (Space) at the edge while you are still sliding', { v: 42, low: -25 }, f => {
    f.ice(-12, 30, 14, 130); f.ice(36, 94, 172, 340, 2.5); return [62, 2.5, 340]; });
  L.part('Backwards up the hill', 'Spin round (4 and 9) until you face backwards, then hold the reverse boosters (2) to climb the hill', { v: 44, low: -20, wide: 30, off: ['boost'] }, f => {
    const P = WAY['Backwards up the hill'] = line([0, 0, 14], [[80, 0, 0, 0], [50, 0, 36, 0], [95, 0, 36, 0], [170, 0, 0, 0], [80, 0, 0, 0]]); f.iceroad(P.pts, { width: 40, rail: 'both', railHigh: 1.3 }); return P.end; });
  L.part('Ice wall', 'Pick up speed down the hill (boost with Shift), then turn with D and stay on the leaning wall with the side jets (4 and 6)', { v: 40, low: -60, wide: 30 }, f => {
    const P = WAY['Ice wall'] = line([0, 0, 14], [[50, 0, -16, 0], [50, 0, -12, 0], [70, -25, -5, -52], [180, -135, -4, -56], [70, -20, -2, 0], [40, 0, 0, 0]]); f.iceroad(P.pts, { width: 34, bank: P.bank }); return P.end; });
  L.part('Half a pipe', 'Only one side of the pipe is left: first the right side, then the left, then the right. Swing up with the side jets (4 and 6)', { v: 42, low: -30, wide: 22 }, f => {
    const r = 20, D = -3.6, U = 480; [[14, 90, -84, 84], [90, 145, 14, 84], [145, 210, -84, 84], [210, 265, -84, -14], [265, 330, -84, 84], [330, 385, 14, 84], [385, U, -84, 84]].forEach(([a, b, from, to]) => L.pipe([f.W(0, D, a), f.W(0, D, b)], r, { kind: 'glass', grip: .06, from, to, straight: true }));
    f.ice(-24, 24, U, U + 105, D - .3); f.walls(23, D - .3, D + 14, U + 1, U + 103, 'glass'); return [0, D - .3, U + 105]; });
  L.part('The big drop', 'Down the ice and through the two openings with the side jets (4 and 6), then off the ramp and across to the right in the air with the left jets (4)', { v: 42, low: -330, wide: 30, arrows: [[32, -253, 964, 180, 70, 'board']] }, f => {
    const P = WAY['The big drop'] = line([0, 0, 14], [[160, 0, -34, 0], [230, 0, -34, 0], [130, 0, 0, 0], [60, 0, 12, 0]]); f.iceroad(P.pts, { width: 40, rail: 'both', railHigh: 1.3 }); for (const [s, o] of [[210, -7], [355, 7]]) { wall(f, P, s, -20, o - 8, 10); wall(f, P, s, o + 8, 20, 10); }
    const e = P.end, Q = line([32, e[1] - 16, e[2] + 120], [[190, 0, -14, 0], [70, 0, 0, 0], [60, 0, 0, 0]]); f.iceroad(Q.pts, { width: 64, rail: 'both', railHigh: 1.3 }); return Q.end; });
  L.endCourse();
})();
