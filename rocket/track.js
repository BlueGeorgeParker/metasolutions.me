(function () {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const THICK = 0.7, TOP0 = 60;
  const quarter = R => Math.PI / 2 * R;
  const PLAN = [['s1', 1040, 0], ['t1', quarter(70), 0, 70], ['s2', 140, 0], ['t2', quarter(70), 0, 70], ['s3', 1090, -10], ['t3', quarter(70), 0, 70]];
  let kap = [], climb = [], start = {};
  for (const [name, len, dy, R] of PLAN) { start[name] = kap.length; const n = Math.round(len); for (let i = 0; i < n; i++) { kap.push(R ? len / n / R : 0); climb.push(dy * (ease(0, n, i + 1) - ease(0, n, i))); } }
  start.close = kap.length;
  const blur = (a, w) => a.map((_, i) => { let m = 0; for (let j = -w; j <= w; j++) m += a[clamp(i + j, 0, a.length - 1)]; return m / (2 * w + 1); }); kap = blur(blur(kap, 9), 9);
  const raw = [[0, TOP0, 0]]; let a = 0, p = [0, TOP0, 0];
  kap.forEach((k, i) => { a += k; p = [p[0] - Math.sin(a), p[1] + climb[i], p[2] - Math.cos(a)]; raw.push(p); });
  { const q = p, d0 = [-Math.sin(a), 0, -Math.cos(a)], c0 = Math.abs(q[0]) * .55, c3 = Math.abs(q[2]) * .55, P = [[q[0], q[2]], [q[0] + d0[0] * c0, q[2] + d0[2] * c0], [0, c3], [0, 0]], n = 300;
    for (let i = 1; i < n; i++) { const u = i / n, v = 1 - u, b = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]; raw.push([b.reduce((m, x, j) => m + x * P[j][0], 0), q[1] + (TOP0 - q[1]) * ease(0, 1, u), b.reduce((m, x, j) => m + x * P[j][1], 0)]); } }
  const run = [0]; for (let i = 1; i <= raw.length; i++) { const p = raw[i % raw.length], q = raw[i - 1]; run.push(run[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); }
  const LEN = run[raw.length], M = {}, NF = Math.round(LEN), D = LEN / NF; for (const n in start) M[n] = run[start[n]];
  const pos = []; for (let i = 0, j = 0; i < NF; i++) { const s = i * D; while (run[j + 1] < s) j++; const f = (s - run[j]) / (run[j + 1] - run[j]), p = raw[j], q = raw[(j + 1) % raw.length]; pos.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]); }
  const wrap = s => ((s % LEN) + LEN) % LEN, ahead = (from, to) => { const d = wrap(to - from); return d > LEN / 2 ? d - LEN : d; };
  const lean = () => 0;
  const FT = [], FR = [], FN = [], FK = [];
  for (let i = 0; i < NF; i++) { const T = norm(pos[(i + 2) % NF].map((x, j) => x - pos[(i + NF - 2) % NF][j])), r = norm(cross(T, [0, 1, 0])), n = cross(r, T), b = lean(i * D), c = Math.cos(b), e = Math.sin(b); FT.push(T); FR.push(r.map((x, j) => x * c + n[j] * e)); FN.push(n.map((x, j) => x * c - r[j] * e)); }
  for (let i = 0; i < NF; i++) FK.push(FT[(i + 4) % NF].map((x, j) => (x - FT[(i + NF - 4) % NF][j]) / (8 * D)));
  const mix = (A, i, f) => { const p = A[i], q = A[(i + 1) % NF]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]; };
  function frame(s) { const x = wrap(s) / D, i = Math.floor(x) % NF, f = x - Math.floor(x); return { p: mix(pos, i, f), T: mix(FT, i, f), R: mix(FR, i, f), N: mix(FN, i, f), K: mix(FK, i, f) }; }
  function point(s, t, h = 0) { const f = frame(s); return [0, 1, 2].map(i => f.p[i] + f.R[i] * t + f.N[i] * h); }
  function locate(x, y, z, near) {
    let s = near, f;
    if (s === undefined) { let best = 1e18; for (let i = 0; i < NF; i += 6) { const p = pos[i], d = (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2; if (d < best) { best = d; s = i * D; } } }
    let d; for (let i = 0; i < 6; i++) { f = frame(s); d = [x - f.p[0], y - f.p[1], z - f.p[2]]; const e = dot(d, f.T); if (Math.abs(e) < .004) break; s += clamp(e, -30, 30); }
    return { s: wrap(s), t: dot(d, f.R), h: dot(d, f.N), f };
  }
  const SWING = [[165, 270, 80], [455, 560, -80], [1395, 1500, -72], [1585, 1765, 144], [1880, 1985, -72]], HALF = 13;
  const swung = s => { s = wrap(s); let t = 0; for (const [a, b, d] of SWING) t += d * ease(a, b, s); return t; }, NS = Math.ceil(LEN) + 2, ST = Float64Array.from({ length: NS }, (_, i) => swung(i)), SM = Float64Array.from({ length: NS }, (_, i) => (swung(i + 1) - swung(i - 1)) / 2);
  const read = (A, s) => { s = wrap(s); const i = Math.floor(s); return A[i] + (A[i + 1] - A[i]) * (s - i); }, street = s => read(ST, s), slant = s => read(SM, s), wide = s => Math.hypot(1, slant(s));
  const lane = (s, off) => street(s) + off * wide(s), offset = (s, t) => (t - street(s)) / wide(s);
  const LANES = [-8.2, -3.2, 3.2, 8.2];
  const flat = (a, b, lo, hi, h = 0) => [[a, lo, hi, h], [b, lo, hi, h]];
  const smooth = (a, b, lo, hi, h0, h1) => Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [a + (b - a) * u, lo, hi, h0 + (h1 - h0) * ease(0, 1, u)]; });
  const lip = (a, b, lo, hi, h, up) => Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [a + (b - a) * u, lo, hi, h + up * u * u]; });
  const decks = [
    { name: 'mall', k: flat(172, 568, -12.4, 12.4) },
    { name: 'ramp', k: [[598, -21, -12.8, 0], ...smooth(636, 735, -21, -12.8, 0, 13)] },
    { name: 'cable 1', k: [[735, -21, -13.6, 13], [755, -21, -13.6, 13], [825, -8.6, -1.6, 13], [852, -8.6, -1.6, 13]], cable: true },
    { name: 'cable 2', k: [[838, 1.6, 8.6, 13], [902, 1.6, 8.6, 13], [957, 1.6, 8.6, 5]], cable: true },
    { name: 'flyover 1', k: [[1398, -8, 8, 0], ...smooth(1462, 1562, -8, 8, 0, 11), ...lip(1594, 1636, -8, 8, 11, 3.2)] },
    { name: 'flyover 2', k: [[1700, -8, 8, 9], ...smooth(1838, 1925, -8, 8, 9, 0), [2010, -8, 8, 0]] },
    { name: 'street', k: [[0, -HALF, HALF, 0], [LEN, -HALF, HALF, 0]], street: true },
  ];
  for (const d of decks) { d.a = d.k[0][0]; d.b = d.k[d.k.length - 1][0]; }
  const deck = n => decks.find(d => d.name === n);
  const SHORT = [
    { name: 'mall', word: 'through the mall', a: 172, turn: 214, b: 568, decks: ['mall'], way: [[172, -4], [240, 0], [300, 5.6], [356, 0], [412, -5.6], [445, -5.6], [500, 0], [568, -4]] },
    { name: 'cable', word: 'over the cable car', a: 569, turn: 618, b: 985, decks: ['ramp', 'cable 1', 'cable 2'], way: [[569, -4], [622, -16.9], [752, -17.3], [825, -5.1], [850, -5.1], [868, 5.1], [957, 5.1], [985, 0]] },
    { name: 'flyover', word: 'over the unfinished flyover', a: 1398, turn: 1446, b: 2010, decks: ['flyover 1', 'flyover 2'], way: [[1398, -3], [1460, 0], [1990, 0], [2010, -3]] },
  ];
  const MALL = { a: 268, b: 450, lo: -34, hi: 60, top: 34, low: -90, roof: 11, wall: 13 }, buildings = [MALL], blocks = [];
  blocks.push({ a: MALL.a, b: MALL.b, lo: MALL.lo, hi: -MALL.wall, h0: MALL.low, h1: MALL.top, building: MALL }, { a: MALL.a, b: MALL.b, lo: MALL.wall, hi: MALL.hi, h0: MALL.low, h1: MALL.top, building: MALL }, { a: MALL.a, b: MALL.b, lo: -MALL.wall, hi: MALL.wall, h0: MALL.roof, h1: MALL.top, building: MALL });
  for (const [a, b, lo, hi, h] of [[296, 304, -2.6, 2.6, 3.1], [352, 360, -13, -4.6, 3.1], [352, 360, 4.6, 13, 3.1], [408, 416, -2.6, 2.6, 3.1]]) blocks.push({ a, b, lo, hi, h0: 0, h1: h, kiosk: true });
  const open = (side, s) => decks.some(d => { if (d.street || s < d.a || s > d.b) return false; const e = edges(d, s), t = lane(s, side * HALF); return e[2] < 1.2 && t > e[0] - 2.6 && t < e[1] + 2.6; });
  const bridge = s => (s > 1050 && s < 1395) || (s > 2010 && s < 2480);
  for (const side of [-1, 1]) { let from = null; for (let s = 0; s <= LEN + 4; s += 4) { const u = Math.min(s, LEN), no = s > LEN || open(side, u); if (!no && from === null) from = u; if (from !== null && (no || u - from >= 60)) { const end = no && u < LEN ? u - 4 : u; if (end > from) blocks.push({ a: from, b: end, lo: 0, hi: 0, h0: -THICK, h1: bridge((from + end) / 2) ? .4 : 4.5, rail: true, side, at: x => lane(x, side * (HALF + .2)) }); from = no ? null : u; } } }
  const fixed = (lo, hi, a, b, h = 1) => blocks.push({ a, b, lo, hi, h0: -THICK, h1: h, rail: true, fence: h > 1 }), fork = [172, 568]; while (lane(fork[0], -HALF) < 13.4) fork[0]++; while (lane(fork[1], -HALF) < 13.4) fork[1]--;
  for (const [a, b] of [[176, 268], [450, 562]]) fixed(-12.8, -12.4, a, b, 3.4); fixed(12.4, 12.8, fork[0], 268, 3.4); fixed(12.4, 12.8, 450, fork[1], 3.4); fixed(-21.4, -21, 600, 735);
  const signs = [];
  const along = (d, s) => { const mid = (d.a + d.b) / 2; return s - mid > LEN / 2 ? s - LEN : s - mid < -LEN / 2 ? s + LEN : s; };
  function edges(d, u) {
    if (d.street) { const c = street(u), h = HALF * wide(u); return [c - h, c + h, 0, 0]; } const k = d.k; let i = 1; while (i < k.length - 1 && u > k[i][0]) i++;
    const p = k[i - 1], q = k[i], f = clamp((u - p[0]) / (q[0] - p[0]), 0, 1), m = n => p[n] + (q[n] - p[n]) * f; return [m(1), m(2), m(3), (q[3] - p[3]) / (q[0] - p[0])];
  }
  function under(x, y, z, near) {
    const g = locate(x, y, z, near); let best = null, e = null, top = -1e9;
    for (const d of decks) { const u = along(d, g.s); if (u < d.a || u > d.b) continue; const q = edges(d, u); if (g.t < q[0] || g.t > q[1]) continue; if (q[2] <= g.h + 1.6 && q[2] > top) { top = q[2]; best = d; e = q; } }
    g.road = !!best; g.deck = best; g.top = top; g.n = best && e[3] ? norm([0, 1, 2].map(i => g.f.N[i] - g.f.T[i] * e[3])) : g.f.N; return g;
  }
  function nearest(o, g) {
    const block = o.h0 !== undefined, u = block ? g.s : along(o, g.s); if (u < o.a - 2 || u > o.b + 2) return null; const v = clamp(u, o.a, o.b); let lo, hi, h0, h1;
    if (o.at) {
      const c = o.at(v), m = (o.at(v + 1) - o.at(v - 1)) / 2, off = g.t - c; if (Math.abs(off) > 4 || g.h < o.h0 - 2 || g.h > o.h1 + 2) return null; const on = off * m / (1 + m * m); return point(v + on, c + on * m, clamp(g.h, o.h0, o.h1)); }
    if (block) { lo = o.lo; hi = o.hi; h0 = o.h0; h1 = o.h1; } else { const e = edges(o, v); lo = e[0]; hi = e[1]; h1 = e[2]; h0 = h1 - THICK; }
    if (g.t < lo - 2 || g.t > hi + 2 || g.h < h0 - 2 || g.h > h1 + 2) return null; return point(v, clamp(g.t, lo, hi), clamp(g.h, h0, h1));
  }
  const solids = decks.filter(d => !d.street).concat(blocks);
  function around(s) {
    let lo = 1e9, hi = -1e9, low = 0; for (const d of decks) { const u = along(d, s); if (u < d.a - 75 || u > d.b + 45) continue; const e = edges(d, clamp(u, d.a, d.b)); lo = Math.min(lo, e[0]); hi = Math.max(hi, e[1]); low = Math.min(low, e[2]); } return lo > hi ? [-9, 9, 0] : [lo, hi, low];
  }
  const shut = (from, to, t, h) => blocks.some(b => b.a < to && b.b > from && b.lo < t + 1.45 && b.hi > t - 1.45 && !b.rail && b.h0 < h + 4.3 && b.h1 > h + .4);
  function roof(s, t, h) { let r = 1e9; for (const b of blocks) if (b.a < s + 5 && b.b > s - 3 && b.lo < t && b.hi > t && b.h0 > h) r = Math.min(r, b.h0); return r; }
  const NEXT = { ramp: 'cable 1', 'cable 1': 'cable 2', 'flyover 1': 'flyover 2' }; for (const d of decks) d.next = deck(NEXT[d.name] || 'street');
  function along2(way, s) { let i = 1; while (i < way.length - 1 && s > way[i][0]) i++; const p = way[i - 1], q = way[i]; return p[1] + (q[1] - p[1]) * ease(p[0], q[0], s); }
  globalThis.TRACK = { LEN, bridge, M, HALF, THICK, SWING, LANES, SHORT, MALL, street, slant, wide, lane, offset, wayAt: along2, decks, deck, blocks, buildings, solids, signs, pos, frame, point, locate, under, nearest, edges, along, around, shut, roof, wrap, ahead, dot, cross, norm, ease };
})();
