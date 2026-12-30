(function (root) {
'use strict';
const G = 9.81, DT = 1 / 1200, E = 9e9, DEPTH = 12;
const PLACE = root.PLACE || {}, BANKS = PLACE.BANKS || [[-60, 0], [3, 15], [21, 80]], LIPS = PLACE.LIPS || [0, 3, 15, 21], WORN = { x: 0.6, y: 0.24 }, EDGES = [...LIPS.flatMap((x, i) => i % 2 ? [[x + WORN.x, 0], [x, -WORN.y]] : [[x, 0]]), ...BANKS.filter(b => b[2]).flatMap(([a, , up]) => [[a + WORN.x, up, up], [a, up - WORN.y, up]])], SOFT = PLACE.SOFT || [], GIVE = { stone: 12000, wheel: 8000, wood: 4000 };
const PLANK = { L: 4, w: 0.5, h: 0.03, kgm: 6 }, POLE = { L: 3, h: 0.05, kgm: 4.5 }, STONE = { h: 0.22, m: 40 }, GOLD = { shape: 'stone', h: 0.15, m: 25, gold: true }, LUMP = { shape: 'stone', h: 0.3, m: 130, gold: true };
PLANK.EI = E * PLANK.w * Math.pow(2 * PLANK.h, 3) / 12; PLANK.twist = 36000; PLANK.edge = PLANK.w / (2 * PLANK.h);
POLE.EI = E * Math.PI * Math.pow(2 * POLE.h, 4) / 64;
PLANK.snap = 3500; POLE.snap = 2000;
const LOG = { shape: 'pole', round: true, h: 0.3, kgm: 160 }, BEAM = { shape: 'beam', w: 0.2, h: 0.1, kgm: 22 }, GIANT = { shape: 'beam', w: 0.4, h: 0.2, kgm: 90 };
LOG.EI = E * Math.PI * Math.pow(2 * LOG.h, 4) / 64; LOG.snap = 250000; for (const K of [BEAM, GIANT]) { K.EI = E * Math.pow(2 * K.h, 4) / 12; K.snap = 1.17e7 * Math.pow(2 * K.h, 3) / 6; } PLANK.shape = 'plank';
const wheel = (R, h, kg) => ({ shape: 'wheel', R, h, w: R * Math.SQRT2, kgm: kg / (R * Math.SQRT2), kg, EI: 1e6, snap: 1e9 }), WHEEL = wheel(0.3, 0.04, 16), WHEEL2 = wheel(0.5, 0.05, 34), CREAK = 0.015, BOG = 1.4;
 POLE.shape = 'pole'; POLE.round = true; STONE.shape = 'stone';
const NAIL = { pull: 2200, side: 4500, k: 4e5, hits: 3, bend: 200 }, BOLT = { pull: 20000, side: 30000, k: 6e5, bend: 2000 }, STAKE = { pull: 3000, side: 6000, bend: 200 }, POST = { pull: 6000, side: 9000, step: 0.17, hits: 3 };
const ROUND = 0.004;
const KAX = 8e5, KC = 1.2e5, KT = 6e4, CC = 220, SAND = 700, LEGS = 900, MU = 0.6, SLIDE = 0.35, SLICK = 0.12,  ROLL = 0.04, EVERY = 4, PERSON = 80, ARMS = { up: 2400, side: 1200,  end: 3100, whole: 2200 }, WHOLE = 135; let whole = WHOLE;
const g_ = { d: 0, x: 0, y: 1 };
function ground(x, y) {
  g_.d = y + DEPTH; g_.x = 0; g_.y = 1; const wl = Math.hypot(WORN.x, WORN.y);
  for (const [a, b, up = 0] of BANKS) { const Y = y - up; const l = a - x, r = x - b, dx = l > r ? l : r, s = l > r ? -1 : 1; let d, nx = 0, ny = 0; if (dx > 0 && Y > 0) { d = Math.hypot(dx, Y); nx = s * dx / d; ny = Y / d; } else if (dx > Y) { d = dx; nx = s; } else { d = Y; ny = 1; } if (a > -50 && x < a + WORN.x + 0.1) { const wx = -WORN.y / wl, wy = WORN.x / wl, e = (x - a - WORN.x) * wx + Y * wy; if (dx > 0 && Y > -WORN.y) { const p = x - a, q = Y + WORN.y; if (p * wy - q * wx < 0) { d = Math.hypot(p, q); nx = p / d; ny = q / d; } else { d = e; nx = wx; ny = wy; } } else if (e > d || (dx > 0 && Y <= -WORN.y)) { if (dx > 0) { d = dx; nx = -1; ny = 0; } else { d = e; nx = wx; ny = wy; } } } if (d < g_.d) { g_.d = d; g_.x = nx; g_.y = ny; } }
  return g_;
}
const top = x => { let t = -99; for (const [a, b, up = 0] of BANKS) if (x >= a && x <= b) t = Math.max(t, up - Math.max(0, a + WORN.x - x) / WORN.x * WORN.y); return t; }, high = x => BANKS.reduce((m, [a, , up = 0]) => x > a - 0.5 && up > m ? up : m, 0), soft = x => SOFT.some(([a, b]) => x > a && x < b);
const onBank = x => BANKS.some(([a, b]) => x >= a && x <= b);
let tid = 1, sid = 1;
const node = (W, x, y, z, m) => W.N.push({ x, y, z, vx: 0, vy: 0, vz: 0, fx: 0, fy: 0, fz: 0, m: Math.max(3, m) }) - 1;
function world() { return { N: [], T: [], nails: [], stakes: [], jacks: [], cont: new Map(), live: [], step: 0, clock: 0, t: 0, feet: null, hold: null, events: [], lost: 0 }; }
function where(T, s, v = 0.5) {
  if (T.type === 'stone') return { T, n: [T.n[0]], w: [1], s: 0, v, i: 0, t: 0 };
  const c = Math.max(0, Math.min(T.L, s)) / T.seg, i = Math.min(T.rows - 2, Math.floor(c)), t = c - i;
  return T.wide ? { T, n: [T.n[2 * i], T.n[2 * i + 1], T.n[2 * i + 2], T.n[2 * i + 3]], w: [(1 - t) * (1 - v), (1 - t) * v, t * (1 - v), t * v], s, v, i, t } : { T, n: [T.n[i], T.n[i + 1]], w: [1 - t, t], s, v, i, t };
}
function timber(W, type, a, b) {
  const K = KIND[type], T = blank(type); type = K.shape;
  if (type === 'stone') { T.n.push(node(W, a.x, a.y, a.z, K.m)); if (K.gold) T.home = { x: a.x, y: a.y, z: a.z }; }
  else {
    const L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), n = K.R ? 1 : Math.max(2, Math.round(L)), hl = Math.hypot(b.x - a.x, b.z - a.z), px = hl > 1e-6 ? -(b.z - a.z) / hl : 0, pz = hl > 1e-6 ? (b.x - a.x) / hl : 1; T.L = L; T.rows = n + 1; T.seg = L / n;
    for (let i = 0; i <= n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t, m = K.kgm * T.seg * (i && i < n ? 1 : 0.5); if (T.wide) for (const s of [-0.5, 0.5]) T.n.push(node(W, x + px * s * T.w, y, z + pz * s * T.w, m / 2)); else T.n.push(node(W, x, y, z, m)); }
  }
  return finish(W, T);
}
const KIND = { plank: PLANK, pole: POLE, stone: STONE, log: LOG, beam: BEAM, giant: GIANT, gold: GOLD, lump: LUMP, wheel: WHEEL, wheel2: WHEEL2 }, blank = kind => ({ id: tid++, kind, type: KIND[kind].shape, h: KIND[kind].h, w: KIND[kind].w || 0, wide: !!KIND[kind].w, twist: KIND[kind].w ? (kind === 'plank' ? PLANK.twist : KIND[kind].R ? 3e4 : 9e4) : 0, n: [], rows: 1, seg: 1, L: 0, springs: [], bends: [], pts: [], fr: [], sleep: false, box: new Float64Array(6), post: null, strain: 0, fresh: [false, false], spin: 0, turned: 0, twistBy: 0, drag: 0 });
function finish(W, T) {
  const type = T.type, K = KIND[T.kind], n = T.rows - 1, two = T.wide ? 2 : 1, stiff = Math.min(K.EI / two, 2e4 * Math.max(3, K.kgm * T.seg / two) * Math.pow(T.seg, 3)), edge = (stiff + KAX * T.seg * T.w * T.w / 4) / (K.snap / 2 * (K.edge || 1));
  if (type !== 'stone') {
    const long = (p, q) => T.springs.push({ a: p, b: q, L: T.seg }), id = T.n;
    if (T.wide) for (let i = 0; i <= n; i++) { T.springs.push({ a: id[2 * i], b: id[2 * i + 1], L: T.w }); if (i < n) { long(id[2 * i], id[2 * i + 2]); long(id[2 * i + 1], id[2 * i + 3]); for (const [p, q] of [[0, 3], [1, 2]]) T.springs.push({ a: id[2 * i + p], b: id[2 * i + q], L: Math.hypot(T.seg, T.w) }); } if (i && i < n) for (const s of [0, 1]) T.bends.push({ a: id[2 * i - 2 + s], b: id[2 * i + s], c: id[2 * i + 2 + s], i, EI: stiff, most: K.snap / 2, edge: K.edge ? edge : 0, over: 0 }); }
    else for (let i = 0; i <= n; i++) { if (i < n) long(id[i], id[i + 1]); if (i && i < n) T.bends.push({ a: id[i - 1], b: id[i], c: id[i + 1], i, EI: stiff, most: K.snap, over: 0 }); }
  }
  const gap = type === 'plank' ? 0.2 : 0.1, m = Math.max(1, Math.round(T.L / gap)), e = Math.min(ROUND, T.L / 4);
  if (type === 'stone') T.pts.push(where(T, 0)); else if (K.R) for (let i = 0; i < 24; i++) { const a = (i >> 1) * Math.PI / 6, q = plate(T, Math.cos(a) * (K.R - ROUND), Math.sin(a) * (K.R - ROUND), {}); q.o = (i & 1 ? 1 : -1) * (T.h - ROUND); T.pts.push(q); } else for (let i = 0; i <= m; i++) { if (!T.wide) { T.pts.push(where(T, T.L * i / m, 0.5)); continue; } for (const v of [ROUND / T.w, 1 - ROUND / T.w]) for (const o of [-1, 1]) { const q = where(T, e + (T.L - 2 * e) * i / m, v); q.o = o * (T.h - ROUND); q.half = i % 2 === 1; T.pts.push(q); } }
  for (const p of T.pts) p.id = sid++; T.mass = T.n.reduce((q, i) => q + W.N[i].m, 0); W.T.push(T); box(W, T); return T;
}
const plate = (T, x, y, o) => { const t = 0.5 + x / T.L, v = 0.5 + y / T.w; o.T = T; o.n = T.n; (o.w || (o.w = [0, 0, 0, 0])); o.w[0] = (1 - t) * (1 - v); o.w[1] = (1 - t) * v; o.w[2] = t * (1 - v); o.w[3] = t * v; o.s = 0; o.v = v; o.i = 0; o.t = t; return o; };
const fastened = (W, A, B) => W.nails.some(q => (q.A.T === A && q.B.T === B) || (q.A.T === B && q.B.T === A)), upright = (W, T) => T.type === 'wheel' && Math.abs(frame(W, T, 0).ny) < 0.6;
function snap(W, T, i) {
  const kin = sid, k = T.wide ? 2 : 1, parts = [[0, i], [i, T.rows - 1]].map(([a, b], side) => { const P = blank(T.kind); P.rows = b - a + 1; P.seg = T.seg; P.L = (b - a) * T.seg; P.from = a * T.seg; P.kin = (T.kin || []).concat(kin); P.grease = T.grease; P.fresh = side ? [true, T.fresh[1]] : [T.fresh[0], true];
    for (let r = a; r <= b; r++) for (let e = 0; e < k; e++) { const o = W.N[T.n[r * k + e]]; P.n.push(W.N.push(Object.assign({}, o, { m: Math.max(3, r === i ? o.m / 2 : o.m), fx: 0, fy: 0, fz: 0 })) - 1); } return finish(W, P); });
  W.T.splice(W.T.indexOf(T), 1); const to = P => { const Q = P.s <= parts[1].from ? parts[0] : parts[1]; return where(Q, P.s - Q.from, P.v); };
  for (const q of W.nails) { if (q.A.T === T) q.A = to(q.A); if (q.B.T === T) q.B = to(q.B); }
  for (const q of W.stakes) if (q.A.T === T) q.A = to(q.A);
  if (T.post) { const Q = parts[T.post.up ? 0 : 1]; if (Q.L > T.post.deep) { Q.post = T.post; for (const p of Q.post.pins) p.P = to(p.P); } }
  if (W.hold && W.hold.T === T) W.hold = null; if (W.feet && W.feet.T === T) W.feet = null; at(W, where(parts[1], 0), P_); W.events.push({ t: 'snap', x: P_.x, y: P_.y, z: P_.z }); look(W); return parts;
}
function cut(W, T, s) {
  if (T.type === 'stone' || T.type === 'wheel' || s < 0.049 || s > T.L - 0.049) return null; const kgm = KIND[T.kind].kgm, vs = T.wide ? [0, 1] : [0.5], kin = sid;
  const parts = [[0, s], [s, T.L]].map(([a, b], side) => { const Q = blank(T.kind), L = b - a, n = L < 0.75 ? 1 : Math.max(2, Math.floor(L + 0.01)); Q.L = L; Q.rows = n + 1; Q.seg = L / n; Q.from = (T.from || 0) + a; Q.kin = (T.kin || []).concat(kin); Q.grease = T.grease; Q.fresh = side ? [false, T.fresh[1]] : [T.fresh[0], false];
    for (let i = 0; i <= n; i++) for (const v of vs) { const q = at(W, where(T, a + L * i / n, v), {}), k = node(W, q.x, q.y, q.z, kgm * Q.seg * (i && i < n ? 1 : 0.5) / vs.length); Object.assign(W.N[k], { vx: q.vx, vy: q.vy, vz: q.vz }); Q.n.push(k); } return finish(W, Q); });
  stir(W, T); W.T.splice(W.T.indexOf(T), 1); const to = P => P.s <= s ? where(parts[0], P.s, P.v) : where(parts[1], P.s - s, P.v); for (const q of W.nails) { if (q.A.T === T) q.A = to(q.A); if (q.B.T === T) q.B = to(q.B); }
  for (const q of W.stakes) if (q.A.T === T) q.A = to(q.A);
  if (T.post) { const Q = parts[T.post.up ? 0 : 1]; if (Q.L > T.post.deep) { Q.post = T.post; for (const p of Q.post.pins) p.P = to(p.P); } }
  if (W.hold && W.hold.T === T) W.hold = null; if (W.feet && W.feet.T === T) W.feet = null; look(W); return parts;
}
function take(W, T) {
  stir(W, T); W.T.splice(W.T.indexOf(T), 1); for (const q of W.nails.slice()) if (q.A.T === T || q.B.T === T) pullOut(W, q); W.stakes = W.stakes.filter(q => q.A.T !== T); if (W.hold && W.hold.T === T) W.hold = null; if (W.feet && W.feet.T === T) W.feet = null; look(W);
}
function box(W, T) { const b = T.box; b[0] = b[1] = b[2] = 1e9; b[3] = b[4] = b[5] = -1e9; for (const i of T.n) { const n = W.N[i]; b[0] = Math.min(b[0], n.x); b[1] = Math.min(b[1], n.y); b[2] = Math.min(b[2], n.z); b[3] = Math.max(b[3], n.x); b[4] = Math.max(b[4], n.y); b[5] = Math.max(b[5], n.z); } }
function at(W, P, o = {}) { let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; for (let i = 0; i < P.n.length; i++) { const n = W.N[P.n[i]], w = P.w[i]; x += n.x * w; y += n.y * w; z += n.z * w; a += n.vx * w; b += n.vy * w; c += n.vz * w; } o.x = x; o.y = y; o.z = z; o.vx = a; o.vy = b; o.vz = c; return o; }
function push(W, P, fx, fy, fz) { for (let i = 0; i < P.n.length; i++) { const n = W.N[P.n[i]], w = P.w[i]; n.fx += fx * w; n.fy += fy * w; n.fz += fz * w; } }
function frame(W, T, i) {
  const o = T.fr[i] || (T.fr[i] = { clock: -1 }); if (o.clock === W.clock) return o; o.clock = W.clock;
  const N = W.N, a = N[T.n[2 * i]], b = N[T.n[2 * i + 1]], c = N[T.n[2 * i + 2]], d = N[T.n[2 * i + 3]]; o.x = a.x; o.y = a.y; o.z = a.z;
  let ux = (c.x - a.x + d.x - b.x) / 2, uy = (c.y - a.y + d.y - b.y) / 2, uz = (c.z - a.z + d.z - b.z) / 2, vx = (b.x - a.x + d.x - c.x) / 2, vy = (b.y - a.y + d.y - c.y) / 2, vz = (b.z - a.z + d.z - c.z) / 2; const l = o.lu = Math.hypot(ux, uy, uz) || 1, k = o.lv = Math.hypot(vx, vy, vz) || 1;
  o.ux = ux /= l; o.uy = uy /= l; o.uz = uz /= l; o.vx = vx /= k; o.vy = vy /= k; o.vz = vz /= k; let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const m = Math.hypot(nx, ny, nz) || 1; o.nx = nx / m; o.ny = ny / m; o.nz = nz / m; return o;
}
function spotAt(W, P, off, o) {
  at(W, P, o); if (!off) return o; const N = W.N, T = P.T, i = P.i, f = frame(W, T, i), a = N[T.n[2 * i]], b = N[T.n[2 * i + 1]], c = N[T.n[2 * i + 2]], d = N[T.n[2 * i + 3]], A = a.vx * f.nx + a.vy * f.ny + a.vz * f.nz, B = b.vx * f.nx + b.vy * f.ny + b.vz * f.nz, C = c.vx * f.nx + c.vy * f.ny + c.vz * f.nz, D = d.vx * f.nx + d.vy * f.ny + d.vz * f.nz, p = off * (B + D - A - C) / 2 / f.lv, q = off * (C + D - A - B) / 2 / Math.max(f.lu, T.h);
  o.x += off * f.nx; o.y += off * f.ny; o.z += off * f.nz; o.vx -= p * f.vx + q * f.ux; o.vy -= p * f.vy + q * f.uy; o.vz -= p * f.vz + q * f.uz; return o;
}
function placeAt(W, P, off, o) {
  const N = W.N, n = P.n, w = P.w; let x = 0, y = 0, z = 0; for (let i = 0; i < n.length; i++) { const q = N[n[i]], k = w[i]; x += q.x * k; y += q.y * k; z += q.z * k; } if (off) { const f = frame(W, P.T, P.i); x += off * f.nx; y += off * f.ny; z += off * f.nz; } o.x = x; o.y = y; o.z = z; return o;
}
function pushAt(W, P, off, fx, fy, fz) {
  push(W, P, fx, fy, fz); if (!off) return; const N = W.N, T = P.T, i = P.i, f = frame(W, T, i), tx = off * (f.ny * fz - f.nz * fy), ty = off * (f.nz * fx - f.nx * fz), tz = off * (f.nx * fy - f.ny * fx), k = -(tx * f.ux + ty * f.uy + tz * f.uz) / 2 / f.lv, m = (tx * f.vx + ty * f.vy + tz * f.vz) / 2 / Math.max(f.lu, T.h);
  for (let e = 0; e < 4; e++) { const n = N[T.n[2 * i + e]], q = (e & 1 ? k : -k) + (e > 1 ? m : -m); n.fx += q * f.nx; n.fy += q * f.ny; n.fz += q * f.nz; }
}
const half = (W, T) => { if (!T.wide) return T.h; const f = frame(W, T, (T.rows - 1) >> 1); if (T.type === 'wheel') return Math.abs(f.ny) * T.h + Math.sqrt(Math.max(0, 1 - f.ny * f.ny)) * KIND[T.kind].R; return Math.abs(f.ny) * T.h + Math.abs(f.vy) * T.w / 2; };
const span = (W, T) => { if (!T.wide) return 2 * T.h; const f = frame(W, T, (T.rows - 1) >> 1); if (T.type === 'wheel') return 2 * Math.hypot(f.nx, f.nz) * T.h + 2 * Math.abs(f.ny) * KIND[T.kind].R; return 2 * Math.hypot(f.nx, f.nz) * T.h + Math.hypot(f.vx, f.vz) * T.w; };
function topAt(W, T, x, z, pad = 0, slope = 0) {
  let best = null; for (let j = 0; j < T.rows - 1; j++) { const f = frame(W, T, j); let lo = -1e9, hi = 1e9, up = 0; for (const [kx, ky, kz, a, b] of [[f.ux, f.uy, f.uz, 0, f.lu], [f.vx, f.vy, f.vz, 0, T.w], [f.nx, f.ny, f.nz, -T.h, T.h]]) { const c = (x - f.x) * kx - f.y * ky + (z - f.z) * kz, e = (kx === f.ux && kz === f.uz ? 0.01 : pad) * (1 - Math.abs(ky)); if (Math.abs(ky) < 1e-6) { if (c < a - e || c > b + e) { hi = -2e9; break; } continue; } let y0 = (a - e - c) / ky, y1 = (b + e - c) / ky; if (y0 > y1) { const t = y0; y0 = y1; y1 = t; } if (y0 > lo) lo = y0; if (y1 < hi) { hi = y1; up = Math.abs(ky); } }
    if (hi < lo || hi > 1e8 || up < slope || (best && hi <= best.y)) continue; const X = x - f.x, Y = hi - f.y, Z = z - f.z; best = { y: hi, s: (j + cl01((X * f.ux + Y * f.uy + Z * f.uz) / f.lu)) * T.seg, v: cl01((X * f.vx + Y * f.vy + Z * f.vz) / T.w) }; } return best;
}
function rayAt(W, T, o, d, pad = 0.012) {
  if (T.type === 'wheel') { const f = frame(W, T, 0), K = KIND[T.kind], c = at(W, where(T, T.L / 2, 0.5), {}), x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, g = d.x * f.nx + d.y * f.ny + d.z * f.nz, w = x * f.nx + y * f.ny + z * f.nz; let best = null; const see = (t, face) => { if (t < 0 || (best && best.t < t)) return; const X = x + d.x * t, Y = y + d.y * t, Z = z + d.z * t, u = X * f.ux + Y * f.uy + Z * f.uz, v = X * f.vx + Y * f.vy + Z * f.vz, q = X * f.nx + Y * f.ny + Z * f.nz; if (face === 'n' ? Math.hypot(u, v) < K.R : Math.abs(q) < K.h) best = { t, face, s: cl01(0.5 + u / T.L) * T.L, v: cl01(0.5 + v / T.w) }; };
    if (Math.abs(g) > 1e-6) for (const e of [-1, 1]) see((e * K.h - w) / g, 'n'); const ax = d.x - g * f.nx, ay = d.y - g * f.ny, az = d.z - g * f.nz, bx = x - w * f.nx, by = y - w * f.ny, bz = z - w * f.nz, A = ax * ax + ay * ay + az * az, B = ax * bx + ay * by + az * bz, C = bx * bx + by * by + bz * bz - K.R * K.R, D = B * B - A * C; if (A > 1e-9 && D > 0) see((-B - Math.sqrt(D)) / A, 'v'); return best; }
  let best = null; for (let j = 0; j < T.rows - 1; j++) { const f = frame(W, T, j); let lo = 0, hi = 1e9, face = 'n'; for (const [kx, ky, kz, a, b, name] of [[f.ux, f.uy, f.uz, 0, f.lu, 'u'], [f.vx, f.vy, f.vz, 0, T.w, 'v'], [f.nx, f.ny, f.nz, -T.h, T.h, 'n']]) { const c = (o.x - f.x) * kx + (o.y - f.y) * ky + (o.z - f.z) * kz, g = d.x * kx + d.y * ky + d.z * kz; if (Math.abs(g) < 1e-7) { if (c < a - pad || c > b + pad) { hi = -1; break; } continue; } let t0 = (a - pad - c) / g, t1 = (b + pad - c) / g; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > lo) { lo = t0; face = name; } if (t1 < hi) hi = t1; }
    if (hi < lo || (best && lo >= best.t)) continue; const X = o.x + d.x * lo - f.x, Y = o.y + d.y * lo - f.y, Z = o.z + d.z * lo - f.z; best = { t: lo + pad, face, s: (j + cl01((X * f.ux + Y * f.uy + Z * f.uz) / f.lu)) * T.seg, v: cl01((X * f.vx + Y * f.vy + Z * f.vz) / T.w) }; } return best;
}
function seg2(a, b, c, d, o) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = d.x - c.x, vy = d.y - c.y, vz = d.z - c.z, wx = a.x - c.x, wy = a.y - c.y, wz = a.z - c.z, A = ux * ux + uy * uy + uz * uz, B = ux * vx + uy * vy + uz * vz, C = vx * vx + vy * vy + vz * vz, D = ux * wx + uy * wy + uz * wz, F = vx * wx + vy * wy + vz * wz, q = A * C - B * B, cl = x => Math.max(0, Math.min(1, x));
  let s = q > 1e-9 ? cl((B * F - C * D) / q) : 0.5, t = C > 1e-12 ? cl((B * s + F) / C) : 0; s = A > 1e-12 ? cl((B * t - D) / A) : 0; o.s = s; o.t = t; return o;
}
const P_ = {}, Q_ = {}, S_ = {}; let F_ = {};
function look(W) {
  const old = W.cont, M = W.cont = new Map(), T = W.T; W.live = []; for (const A of T) { if (!A.sleep) box(W, A); A.rolls = !!KIND[A.kind].round && !A.post; } for (const q of W.stakes) q.A.T.rolls = false; for (const q of W.nails) q.A.T.rolls = q.B.T.rolls = false; if (W.hold && W.hold.T.mass < 60) W.hold.T.rolls = false; if (W.feet && W.feet.T.mass < 60) W.feet.T.rolls = false;
  const add = (k, make) => { let c = old.get(k); if (!c) c = Object.assign({ x: 0, y: 0, z: 0, on: false, sg: 0, side: 0 }, make()); else if (c.kind === 'slab') c.j = make().j; M.set(k, c); W.live.push(c); };
  for (const A of T) if (!A.sleep) {
    if (upright(W, A)) { if (A.box[1] < high(A.box[3]) + 0.6) for (const e of [0, 1]) add(-(A.id * 256 + e), () => ({ kind: 'tread', A, o: (e ? 1 : -1) * (A.h - ROUND) })); continue; }
    if (A.box[1] < high(A.box[3]) + 0.3) for (const p of A.pts) { if (p.half) continue; placeAt(W, p, p.o, P_); if (!(A.post && p.s * (A.post.up ? 1 : -1) < (A.post.up ? A.post.deep + 0.1 : A.post.deep + 0.1 - A.L)) && ground(P_.x, P_.y).d < (A.wide ? ROUND : A.h) + 0.05) add(p.id * 4, () => ({ kind: 'ground', A, p })); }
    const near = A.wide ? Math.max(A.h, A.w) : 0; if (A.type !== 'stone' && A.type !== 'wheel') for (let l = 0; l < EDGES.length; l++) if (A.box[1] < (EDGES[l][2] || 0) + 0.25 + near && A.box[4] > (EDGES[l][2] || 0) - 1.5 && A.box[0] - near < EDGES[l][0] && A.box[3] + near > EDGES[l][0]) { const [X, Y] = EDGES[l]; for (let v = 0; v < (A.wide ? 4 : 1); v++) add(-(A.id * 256 + l * 32 + v), () => ({ kind: 'lip', A, X, Y, v })); if (A.wide) for (let i = 0; i < A.rows; i++) add(-(A.id * 256 + l * 32 + 4 + i), () => ({ kind: 'across', A, X, Y, i })); }
  }
  for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) {
    const A = T[a], B = T[b]; if (A.sleep && B.sleep) continue; const p = A.box, q = B.box, m = A.h + B.h + 0.04; if (p[0] > q[3] + m || q[0] > p[3] + m || p[1] > q[4] + m || q[1] > p[4] + m || p[2] > q[5] + m || q[2] > p[5] + m) continue;
    if (!A.wide && !B.wide) { round(W, A, B, add, m); continue; }
    if (A.type === 'wheel' || B.type === 'wheel') { if (fastened(W, A, B)) continue; const a = upright(W, A), b = upright(W, B); if (a || b) { if (a && b) continue; const X = a ? A : B, Y = a ? B : A; for (const e of [0, 1]) add(X.pts[e].id * 4 + 2 + 4e6 * Y.id + 9e13, () => ({ kind: 'tread', A: X, B: Y, o: (e ? 1 : -1) * (X.h - ROUND) })); continue; } }
    for (const [X, Y] of [[A, B], [B, A]]) { const R = X.wide ? ROUND : X.h, e = R + 0.03, m = Y.h + e; if (X.seen !== W.step) { X.seen = W.step; const S = X.spots && X.spots.length === 3 * X.pts.length ? X.spots : (X.spots = new Float64Array(3 * X.pts.length)); for (let i = 0; i < X.pts.length; i++) { placeAt(W, X.pts[i], X.pts[i].o, P_); S[3 * i] = P_.x; S[3 * i + 1] = P_.y; S[3 * i + 2] = P_.z; } } for (let si = 0; si < X.pts.length; si++) { const s = X.pts[si]; P_.x = X.spots[3 * si]; P_.y = X.spots[3 * si + 1]; P_.z = X.spots[3 * si + 2]; if (P_.x < Y.box[0] - m || P_.x > Y.box[3] + m || P_.y < Y.box[1] - m || P_.y > Y.box[4] + m || P_.z < Y.box[2] - m || P_.z > Y.box[5] + m) continue;
      if (Y.wide) { let k = -1, D = 1e9; for (let j = 0; j < Y.rows - 1; j++) { F_ = frame(W, Y, j); const x = P_.x - F_.x, y = P_.y - F_.y, z = P_.z - F_.z, u = x * F_.ux + y * F_.uy + z * F_.uz, v = x * F_.vx + y * F_.vy + z * F_.vz, w = x * F_.nx + y * F_.ny + z * F_.nz, d = u < 0 ? -u : u > F_.lu ? u - F_.lu : 0; if (d < e && v > -e && v < Y.w + e && Math.abs(w) < m && d < D) { D = d; k = j; } } if (k >= 0) add(s.id * 4 + 1 + 4e6 * Y.id, () => ({ kind: 'slab', A: X, p: s, B: Y, j: k, many: X.wide && Math.min(X.mass / X.n.length, Y.mass / Y.n.length) < 8 ? 0.5 : 1 }) ); }
      else if (X.wide) for (let j = 0; j < Math.max(1, Y.rows - 1); j++) { const c = W.N[Y.n[j]], d = W.N[Y.n[Math.min(j + 1, Y.rows - 1)]], t = near(P_, c, d); if (Math.hypot(P_.x - c.x - (d.x - c.x) * t, P_.y - c.y - (d.y - c.y) * t, P_.z - c.z - (d.z - c.z) * t) < m) add(s.id * 4 + 2 + 4e6 * Y.id + 1e12 * j, () => ({ kind: 'cap', A: X, p: s, B: Y, j })); } } }
  }
}
function near(p, c, d) { const x = d.x - c.x, y = d.y - c.y, z = d.z - c.z, l = x * x + y * y + z * z; return l < 1e-9 ? 0 : Math.max(0, Math.min(1, ((p.x - c.x) * x + (p.y - c.y) * y + (p.z - c.z) * z) / l)); }
function round(W, A, B, add, m) { const N = W.N, last = T => Math.max(1, T.rows - 1), nd = (T, i) => N[T.n[Math.min(i, T.rows - 1)]]; for (let i = 0; i < last(A); i++) for (let j = 0; j < last(B); j++) { const a = nd(A, i), b = nd(A, i + 1), c = nd(B, j), d = nd(B, j + 1); seg2(a, b, c, d, S_); if (Math.hypot(a.x + (b.x - a.x) * S_.s - c.x - (d.x - c.x) * S_.t, a.y + (b.y - a.y) * S_.s - c.y - (d.y - c.y) * S_.t, a.z + (b.z - a.z) * S_.s - c.z - (d.z - c.z) * S_.t) < m) add(A.id * 4 + 3 + 4e6 * B.id + 1e12 * (i * 16 + j), () => ({ kind: 'round', A, B, i, j })); } }
const spot = (T, j, t, v, o) => { o.T = T; o.i = j; if (T.wide) { o.n[0] = T.n[2 * j]; o.n[1] = T.n[2 * j + 1]; o.n[2] = T.n[2 * j + 2]; o.n[3] = T.n[2 * j + 3]; o.n.length = o.w.length = 4; o.w[0] = (1 - t) * (1 - v); o.w[1] = (1 - t) * v; o.w[2] = t * (1 - v); o.w[3] = t * v; } else { const k = Math.min(j + 1, T.rows - 1); o.n[0] = T.n[Math.min(j, T.rows - 1)]; o.n[1] = T.n[k]; o.n.length = o.w.length = 2; o.w[0] = 1 - t; o.w[1] = t; } return o; };
const SA = { n: [], w: [] }, SB = { n: [], w: [] }, cl01 = x => Math.max(0, Math.min(1, x));
const KNOCK = 400, CARE = { side: 60, lift: 60, turn: 15 };
const tied = (W, c) => !!c.B && W.nails.some(n => (n.A.T === c.A && n.B.T === c.B) || (n.A.T === c.B && n.B.T === c.A));
const harder = H => 1 + 3 * cl01((H.jam || 0) - 0.4);
const fixed = (W, T) => !!T.post || W.nails.some(n => n.A.T === T || n.B.T === T) || W.stakes.some(n => n.A.T === T);
function touch(W, c, pa, pb, pen, nx, ny, nz, oa = 0, ob = 0) {
  const mine = W.hold && W.hold.way && pb && !(W.feet && W.feet.T === W.hold.T) && (c.A === W.hold.T || c.B === W.hold.T); if (mine) { if (W.step % 12 === 0 || c.firm === undefined) c.firm = fixed(W, c.A === W.hold.T ? c.B : c.A); c.was = pen; c.ease = 0; if (pen > 0.025) W.hold.inside = W.t; if (W.hold.free) { if (pen > 0) W.hold.inside = W.t; c.on = false; c.x = c.y = c.z = 0; c.f = 0; return; } } else if (c.was > 0) { c.tied = tied(W, c); c.ease = c.tied ? c.was : Math.max(0, c.was - 0.004); c.was = 0; }
  if (c.ease > 0) { if (W.step % 12 === 0) c.tied = tied(W, c); c.ease = Math.max(0, Math.min(c.ease - (c.tied ? 0 : 0.2 * DT), pen)); pen -= c.ease; }
  if (pen <= 0) { c.on = false; c.x = c.y = c.z = 0; c.f = 0; return; }
  spotAt(W, pa, oa, P_); let vx = P_.vx, vy = P_.vy, vz = P_.vz; if (pb) { spotAt(W, pb, ob, Q_); vx -= Q_.vx; vy -= Q_.vy; vz -= Q_.vz; } const ra = !c.flat && c.A.rolls, rb = !c.flat && c.B && c.B.rolls, ua = ra ? axis(W, c.A, UA) : null, ub = rb ? axis(W, c.B, UB) : null;
  if (ra) { const k = -c.A.h * c.A.spin; vx += k * (ua[1] * nz - ua[2] * ny); vy += k * (ua[2] * nx - ua[0] * nz); vz += k * (ua[0] * ny - ua[1] * nx); } if (rb) { const k = -c.B.h * c.B.spin; vx += k * (ub[1] * nz - ub[2] * ny); vy += k * (ub[2] * nx - ub[0] * nz); vz += k * (ub[0] * ny - ub[1] * nx); }
  const vn = vx * nx + vy * ny + vz * nz, side = mine && (c.A === W.hold.T ? ny < 0.6 : ny > -0.6), f0 = Math.max(0, (c.give ? c.give * Math.min(pen, 0.4) : (c.many || 1) * KC * Math.min(pen, 0.05)) - (pb ? (c.many || 1) * CC * vn : Math.max(-1200, SAND * vn))), atop = mine && !c.firm && (c.A === W.hold.T ? ny < -0.6 : ny > 0.6), hard = mine && !atop, limit = mine ? (hard ? KNOCK * (1 + Math.max(0, pen - 0.006) / 0.004) + (side ? 0 : W.hold.T.mass * G) : Infinity) : 0 , f = hard ? Math.min(f0, limit) * Math.min(1, limit / (W.hold.hit || 1)) : f0; if (atop) W.hold.overs = (W.hold.overs || 0) + f0; if (hard) W.hold.hits = (W.hold.hits || 0) + Math.min(f0, limit); if (side && hard) W.hold.bump = W.t; vx -= vn * nx; vy -= vn * ny; vz -= vn * nz; c.on = true; c.f = f;
  c.x += vx * DT; c.y += vy * DT; c.z += vz * DT; const o = c.x * nx + c.y * ny + c.z * nz; c.x -= o * nx; c.y -= o * ny; c.z -= o * nz;
  let tx = -KT * c.x - 90 * vx, ty = -KT * c.y - 90 * vy, tz = -KT * c.z - 90 * vz; const l = Math.hypot(tx, ty, tz), most = (c.grip || (pb ? SLIDE : MU)) * f * (c.A.grease || (c.B && c.B.grease) ? SLICK : 1); if (l > most) { const k = l ? most / l : 0; tx *= k; ty *= k; tz *= k; c.x = -tx / KT; c.y = -ty / KT; c.z = -tz / KT; }
  if (ra) { c.A.twistBy -= c.A.h * (ua[0] * (ny * tz - nz * ty) + ua[1] * (nz * tx - nx * tz) + ua[2] * (nx * ty - ny * tx)); c.A.drag += f; } if (rb) { c.B.twistBy -= c.B.h * (ub[0] * (ny * tz - nz * ty) + ub[1] * (nz * tx - nx * tz) + ub[2] * (nx * ty - ny * tx)); c.B.drag += f; }
  const fx = f * nx + tx, fy = f * ny + ty, fz = f * nz + tz; pushAt(W, pa, oa, fx, fy, fz); if (pb) pushAt(W, pb, ob, -fx, -fy, -fz);
}
const AX = [0, 0, 0], AY = [0, 0, 0], UA = [0, 0, 0], UB = [0, 0, 0];
function turnRound(T) {
  if (!T.rolls) { T.spin = T.turned = T.twistBy = T.drag = 0; return; } const I = 0.5 * T.mass * T.h * T.h, most = ROLL * T.drag * T.h; T.turned += T.spin * DT; let q = -2 * KT * T.h * T.h * T.turned - 0.2 * Math.sqrt(2 * KT * I) * T.h * T.spin; if (Math.abs(q) > most) { q = Math.sign(q) * most; T.turned = -q / (2 * KT * T.h * T.h); } T.spin = (T.spin + (T.twistBy + q) / I * DT) * 0.9999; T.twistBy = T.drag = 0;
}
function axis(W, T, o) { const a = W.N[T.n[0]], b = W.N[T.n[T.wide ? T.n.length - 2 : T.n.length - 1]], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1; o[0] = x / l; o[1] = y / l; o[2] = z / l; return o; }
const thick = (T, u, x, y, z) => { const k = u[0] * x + u[1] * y + u[2] * z; return T.h * Math.sqrt(Math.max(0, 1 - k * k)); };
function flatEnd(W, B, end, x, y, z, o) {
  const n = W.N[B.n[end ? B.n.length - 1 : 0]], u = axis(W, B, AX), g = end ? 1 : -1, ex = x - n.x, ey = y - n.y, ez = z - n.z, up = (ex * u[0] + ey * u[1] + ez * u[2]) * g; if (up <= 0) return false; let lx = ex - u[0] * g * up, ly = ey - u[1] * g * up, lz = ez - u[2] * g * up; const l = Math.hypot(lx, ly, lz), k = l > B.h ? B.h / l : 1; lx *= k; ly *= k; lz *= k; o.x = ex - lx; o.y = ey - ly; o.z = ez - lz; o.d = Math.hypot(o.x, o.y, o.z) || 1e-6; o.x /= o.d; o.y /= o.d; o.z /= o.d; return true;
}
const E_ = {}, D_ = [9, 0, 0, 0, 0, 0, 0];
function contact(W, c) {
  const N = W.N, A = c.A, B = c.B;
  if (c.kind === 'tread') return tread(W, c);
  if (c.kind === 'ground') { placeAt(W, c.p, c.p.o, P_); ground(P_.x, P_.y); c.give = SOFT.length && soft(P_.x) ? GIVE[A.type] || GIVE.wood : 0; let pen = (A.wide ? ROUND : A.h) - g_.d;
    if (c.deep === undefined) c.deep = pen > 0.03 ? pen : 0; if (c.deep > 0) { c.deep = Math.max(0, Math.min(c.deep - 0.8 * DT, pen)); pen -= c.deep; }
    c.grip = A.type !== 'stone' && A.mass < 130 && !(W.hold && W.hold.T === A) && Math.abs(axis(W, A, AY)[1]) > 0.2 ? 1.3 : c.give ? MU + Math.min(0.5, 2 * Math.max(0, pen)) : 0;
    return touch(W, c, c.p, null, pen, g_.x, g_.y, 0, c.p.o); }
  if (c.kind === 'lip') {
    const v = c.v & 1, o = A.wide ? (c.v & 2 ? A.h : -A.h) : 0; for (let j = 0; j < A.rows - 1; j++) { const a = A.wide ? N[A.n[2 * j + v]] : N[A.n[j]], b = A.wide ? N[A.n[2 * j + 2 + v]] : N[A.n[j + 1]], f = o ? frame(W, A, j) : null, X = c.X - (f ? f.nx * o : 0), Y = c.Y - (f ? f.ny * o : 0); if ((a.x - X) * (b.x - X) >= 0) continue; const t = (X - a.x) / (b.x - a.x), y = a.y + (b.y - a.y) * t, l = Math.hypot(b.x - a.x, b.y - a.y) || 1, s = b.x > a.x ? 1 : -1, nx = -(b.y - a.y) / l * s, ny = (b.x - a.x) / l * s, pen = (o ? 0 : A.h) - (y - Y) * ny; if (pen > 0.2 || (o && Math.abs(b.x - a.x) < 0.2 * A.seg)) continue; return touch(W, c, spot(A, j, t, v, SA), null, pen, nx, ny, 0, o); }
    return touch(W, c, null, null, 0);
  }
  if (c.kind === 'across') {
    const j = Math.min(c.i, A.rows - 2), f = frame(W, A, j), p = N[A.n[2 * c.i]], q = N[A.n[2 * c.i + 1]], K = [[p.x - f.nx * A.h, p.y - f.ny * A.h, 0, -1], [q.x - f.nx * A.h, q.y - f.ny * A.h, 1, -1], [q.x + f.nx * A.h, q.y + f.ny * A.h, 1, 1], [p.x + f.nx * A.h, p.y + f.ny * A.h, 0, 1]]; let e = null, low = 1e9, e2 = 0;
    for (let k = 0; k < 4; k++) { const a = K[k], b = K[(k + 1) % 4]; if ((a[0] - c.X) * (b[0] - c.X) >= 0) continue; const t = (c.X - a[0]) / (b[0] - a[0]), y = a[1] + (b[1] - a[1]) * t; if (y < low) { low = y; e = [a, b]; e2 = t; } }
    if (!e) return touch(W, c, null, null, 0); const [a, b] = e, X = b[0] - a[0], Y = b[1] - a[1], l = Math.hypot(X, Y), s = X > 0 ? 1 : -1, nx = -Y / l * s, ny = X / l * s, pen = (c.Y - low) * ny; if (Math.abs(X) < 0.3 * l || pen > 0.2) return touch(W, c, null, null, 0);
    return touch(W, c, spot(A, j, c.i - j, a[2] + (b[2] - a[2]) * e2, SA), null, pen, nx, ny, 0, A.h * (a[3] + (b[3] - a[3]) * e2));
  }
  if (c.kind === 'slab') {
    placeAt(W, c.p, c.p.o, P_); const f = frame(W, B, c.j), x = P_.x - f.x, y = P_.y - f.y, z = P_.z - f.z, u = x * f.ux + y * f.uy + z * f.uz, v = x * f.vx + y * f.vy + z * f.vz, w = x * f.nx + y * f.ny + z * f.nz, first = c.j === 0, last = c.j === B.rows - 2; if (u < -0.3 || u > f.lu + 0.3) return touch(W, c, null, null, 0);
    const go = A.type !== 'stone' && c.p.s > 0.02 && c.p.s < A.L - 0.02 ? axis(W, A, AX) : null, runs = k => go && Math.abs(k < 3 ? go[0] * f.nx + go[1] * f.ny + go[2] * f.nz : k < 5 ? go[0] * f.vx + go[1] * f.vy + go[2] * f.vz : go[0] * f.ux + go[1] * f.uy + go[2] * f.uz) > 0.7;
    const du = u < 0 && first ? u : u > f.lu && last ? u - f.lu : 0, dv = v < 0 ? v : v > B.w ? v - B.w : 0, dn = w > B.h ? w - B.h : w < -B.h ? w + B.h : 0; let nx, ny, nz, deep;
    if (du || dv || dn) { const D = Math.sqrt(du * du + dv * dv + dn * dn), a = Math.abs(du), b = Math.abs(dv), g = Math.abs(dn); c.face = g >= a && g >= b ? (dn > 0 ? 1 : 2) : b >= a ? (dv > 0 ? 3 : 4) : du > 0 ? 5 : 6; if (runs(c.face)) { c.face = 0; return touch(W, c, null, null, 0); } nx = (du * f.ux + dv * f.vx + dn * f.nx) / D; ny = (du * f.uy + dv * f.vy + dn * f.ny) / D; nz = (du * f.uz + dv * f.vz + dn * f.nz) / D; deep = -D; }
    else { D_[1] = B.h - w; D_[2] = B.h + w; D_[3] = B.w - v; D_[4] = v; D_[5] = last ? f.lu - u : 9; D_[6] = first ? u : 9; for (let i = 1; i < 7; i += 2) if (runs(i)) D_[i] = D_[i + 1] = 9; let k = 1; for (let i = 2; i < 7; i++) if (D_[i] < D_[k]) k = i; if (!c.face && Math.min(D_[1], D_[2]) < 0.03) k = D_[1] < D_[2] ? 1 : 2; if (!c.face || D_[c.face] > 8 || (D_[c.face] > 0.03 && D_[k] < D_[c.face] / 2)) c.face = k; deep = D_[c.face]; const e = c.face & 1 ? 1 : -1; if (c.face < 3) { nx = e * f.nx; ny = e * f.ny; nz = e * f.nz; } else if (c.face < 5) { nx = e * f.vx; ny = e * f.vy; nz = e * f.vz; } else { nx = e * f.ux; ny = e * f.uy; nz = e * f.uz; } }
    const pen = deep + (A.wide ? ROUND : A.type === 'pole' && A.L > 4 * A.h ? thick(A, axis(W, A, AY), nx, ny, nz) : A.h); if (pen <= 0) return touch(W, c, null, null, 0);
    return touch(W, c, c.p, spot(B, c.j, cl01(u / f.lu), cl01(v / B.w), SB), pen, nx, ny, nz, c.p.o, Math.max(-B.h, Math.min(B.h, w)));
  }
  let a, b, s = 0, t; const C = N[B.n[Math.min(c.j, B.rows - 1)]], D = N[B.n[Math.min(c.j + 1, B.rows - 1)]];
  if (c.kind === 'cap') { placeAt(W, c.p, c.p.o, P_); t = near(P_, C, D); a = P_; b = P_; } else { a = N[A.n[Math.min(c.i, A.rows - 1)]]; b = N[A.n[Math.min(c.i + 1, A.rows - 1)]]; seg2(a, b, C, D, S_); s = S_.s; t = S_.t; }
  let nx = a.x + (b.x - a.x) * s - C.x - (D.x - C.x) * t, ny = a.y + (b.y - a.y) * s - C.y - (D.y - C.y) * t, nz = a.z + (b.z - a.z) * s - C.z - (D.z - C.z) * t, d = Math.hypot(nx, ny, nz) || 1e-6; nx /= d; ny /= d; nz /= d;
  let pen, flat = false; const Ah = A.wide ? ROUND : A.h, ax = a.x + (b.x - a.x) * s, ay = a.y + (b.y - a.y) * s, az = a.z + (b.z - a.z) * s;
  const long = (A.type !== 'pole' || A.L > 4 * A.h) && B.L > 4 * B.h, endB = long && B.type === 'pole' && ((c.j === 0 && t <= 0) || (c.j >= B.rows - 2 && t >= 1)), endA = long && c.kind === 'round' && A.type === 'pole' && ((c.i === 0 && s <= 0) || (c.i >= A.rows - 2 && s >= 1)), u = endA && endB ? axis(W, B, AX) : null, v = u ? axis(W, A, AY) : null, g = t >= 1 ? 1 : -1;
  if (u && Math.abs(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) > 0.5) {
    const x = ax - C.x - (D.x - C.x) * t, y = ay - C.y - (D.y - C.y) * t, z = az - C.z - (D.z - C.z) * t, up = (x * u[0] + y * u[1] + z * u[2]) * g, off = Math.sqrt(Math.max(0, x * x + y * y + z * z - up * up)); flat = true; nx = u[0] * g; ny = u[1] * g; nz = u[2] * g; pen = off < A.h + B.h && up > -0.15 ? thick(A, v, nx, ny, nz) - up : 0; }
  else if (endB && flatEnd(W, B, t >= 1, ax, ay, az, E_)) { flat = true; nx = E_.x; ny = E_.y; nz = E_.z; pen = (A.type === 'pole' ? thick(A, axis(W, A, AY), nx, ny, nz) : Ah) - E_.d; }
  else if (endA && flatEnd(W, A, s >= 1, C.x + (D.x - C.x) * t, C.y + (D.y - C.y) * t, C.z + (D.z - C.z) * t, E_)) { flat = true; nx = -E_.x; ny = -E_.y; nz = -E_.z; pen = (B.type === 'pole' ? thick(B, axis(W, B, AY), nx, ny, nz) : B.h) - E_.d; }
  else { if (c.on && !c.flat && nx * c.nx + ny * c.ny + nz * c.nz < 0) { nx = -nx; ny = -ny; nz = -nz; d = -d; } pen = Ah + B.h - d; }
  c.nx = nx; c.ny = ny; c.nz = nz; c.flat = flat;
   if (c.slack === undefined) c.slack = pen > 0 && A.kin && B.kin && A.kin.some(q => B.kin.includes(q)) ? pen : 0; if (c.slack > 0) { c.slack = Math.max(0, Math.min(c.slack, pen)); pen -= c.slack; }
  touch(W, c, c.kind === 'cap' ? c.p : spot(A, c.i, s, 0, SA), spot(B, c.j, t, 0, SB), pen, nx, ny, nz, c.kind === 'cap' ? c.p.o : 0, 0);
}
const TREAD = {}, RIM = { n: [], w: [0, 0, 0, 0] };
function tread(W, c) {
  const A = c.A, B = c.B, K = KIND[A.kind], R = K.R, f = frame(W, A, 0), N = W.N, n = A.n, mx = (N[n[0]].x + N[n[1]].x + N[n[2]].x + N[n[3]].x) / 4, my = (N[n[0]].y + N[n[1]].y + N[n[2]].y + N[n[3]].y) / 4, mz = (N[n[0]].z + N[n[1]].z + N[n[2]].z + N[n[3]].z) / 4, x = mx + f.nx * c.o, y = my + f.ny * c.o, z = mz + f.nz * c.o; let gx, gy, gz = 0, d, pb = null, ob = 0;
  if (!B) { ground(x, y); gx = g_.x; gy = g_.y; d = g_.d; }
  else if (B.wide) { let D = 1e9, j = 0, u = 0, v = 0, w = 0; for (let k = 0; k < B.rows - 1; k++) { const q = frame(W, B, k), X = x - q.x, Y = y - q.y, Z = z - q.z, u1 = Math.max(0, Math.min(q.lu, X * q.ux + Y * q.uy + Z * q.uz)), v1 = Math.max(0, Math.min(B.w, X * q.vx + Y * q.vy + Z * q.vz)), w1 = Math.max(-B.h, Math.min(B.h, X * q.nx + Y * q.ny + Z * q.nz)), ex = X - u1 * q.ux - v1 * q.vx - w1 * q.nx, ey = Y - u1 * q.uy - v1 * q.vy - w1 * q.ny, ez = Z - u1 * q.uz - v1 * q.vz - w1 * q.nz, e = Math.hypot(ex, ey, ez); if (e < D) { D = e; j = k; u = u1 / q.lu; v = v1 / B.w; w = w1; gx = ex; gy = ey; gz = ez; } } if (D > R || D < 1e-4) return touch(W, c, null, null, 0); gx /= D; gy /= D; gz /= D; d = D; pb = spot(B, j, u, v, SB); ob = w; }
  else { let D = 1e9, j = 0, t = 0; for (let k = 0; k < Math.max(1, B.rows - 1); k++) { const p = N[B.n[k]], q = N[B.n[Math.min(k + 1, B.rows - 1)]]; TREAD.x = x; TREAD.y = y; TREAD.z = z; const t1 = near(TREAD, p, q), ex = x - p.x - (q.x - p.x) * t1, ey = y - p.y - (q.y - p.y) * t1, ez = z - p.z - (q.z - p.z) * t1, e = Math.hypot(ex, ey, ez); if (e < D) { D = e; j = k; t = t1; gx = ex; gy = ey; gz = ez; } } if (D > R + B.h || D < 1e-4) return touch(W, c, null, null, 0); gx /= D; gy /= D; gz /= D; d = D - B.h; pb = spot(B, j, t, 0, SB); }
  const k = gx * f.nx + gy * f.ny + gz * f.nz; let dx = gx - k * f.nx, dy = gy - k * f.ny, dz = gz - k * f.nz; const m = Math.hypot(dx, dy, dz); if (m < 0.3) return touch(W, c, null, null, 0); dx /= m; dy /= m; dz /= m; let pen = R - d / m;
  if (c.deep === undefined) c.deep = pen > 0.03 ? pen : 0; if (c.deep > 0) { c.deep = Math.max(0, Math.min(c.deep - 0.5 * DT, pen)); pen -= c.deep; }
  c.give = !B && SOFT.length && soft(x) ? GIVE.wheel : 0; c.grip = MU; const px = -dx * R, py = -dy * R, pz = -dz * R; touch(W, c, plate(A, px * f.ux + py * f.uy + pz * f.uz, px * f.vx + py * f.vy + pz * f.vz, RIM), pb, pen, gx, gy, gz, c.o, ob); if (!c.f) return;
  const rx = f.ny * dz - f.nz * dy, ry = f.nz * dx - f.nx * dz, rz = f.nx * dy - f.ny * dx, v = ((N[n[0]].vx + N[n[1]].vx + N[n[2]].vx + N[n[3]].vx) * rx + (N[n[0]].vy + N[n[1]].vy + N[n[2]].vy + N[n[3]].vy) * ry + (N[n[0]].vz + N[n[1]].vz + N[n[2]].vz + N[n[3]].vz) * rz) / 4, F = -c.f * (CREAK + (c.give ? BOG * Math.sqrt(Math.min(pen, R) / 2 / R) : 0)) * Math.tanh(v / 0.08) / 4; for (const i of n) { N[i].fx += F * rx; N[i].fy += F * ry; N[i].fz += F * rz; }
}
function faceOf(W, q, o) {
  const box = q.A.T.wide ? q.A : q.B && q.B.T.wide ? q.B : null; if (box) { const f = frame(W, box.T, box.i), k = (box === q.A ? q.fa : q.fb) || 'n'; F_ = k === 'n' ? f : k === 'v' ? { nx: f.vx, ny: f.vy, nz: f.vz } : { nx: f.ux, ny: f.uy, nz: f.uz }; }
  else if (q.end) { const u = axis(W, q.end, AX); F_ = { nx: u[0], ny: u[1], nz: u[2] }; }
  else if (q.pin && q.pin.A === q.A.T && q.pin.B === (q.B ? q.B.T : null)) { const a = shaftIn(W, q.A, q.pin.a), b = shaftIn(W, q.B, q.pin.b), x = a[0] + b[0], y = a[1] + b[1], z = a[2] + b[2], m = Math.hypot(x, y, z) || 1; o.nx = x / m; o.ny = y / m; o.nz = z / m; return o; }
  else {
    const N = W.N, d = P => { const a = N[P.n[0]], b = N[P.n[P.n.length - 1]], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, a = d(q.A), b = d(q.B); let x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; const l = Math.hypot(x, y, z); if (q.cross === undefined) q.cross = l > 0.3;
    if (!q.cross || l < 0.1) { if (o.nx === undefined) { at(W, q.A, P_); at(W, q.B, Q_); x = P_.x - Q_.x; y = P_.y - Q_.y; z = P_.z - Q_.z; } else { x = o.nx * q.sg; y = o.ny * q.sg; z = o.nz * q.sg; } const k = x * a[0] + y * a[1] + z * a[2]; x -= k * a[0]; y -= k * a[1]; z -= k * a[2]; }
    const m = Math.hypot(x, y, z) || 1; F_ = { nx: x / m, ny: y / m, nz: z / m }; }
  o.nx = F_.nx * q.sg; o.ny = F_.ny * q.sg; o.nz = F_.nz * q.sg; return o;
}
const NARROW = 0.42, D3 = (F, k) => k === 'n' ? [F.nx, F.ny, F.nz] : k === 'v' ? [F.vx, F.vy, F.vz] : [F.ux, F.uy, F.uz], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function nailSpot(W, T, s, v, only, seen) {
  if (T.type === 'stone') return null; const disc = T.type === 'wheel'; if (disc) { s = T.L / 2; v = 0.5; } const P = where(T, s, v), a0 = at(W, P, {}), ways = [];
  let best = null, score = 0.035;
  if (!T.wide) ways.push({ fa: 'n', h: T.h, P, a: a0 }); else { F_ = frame(W, T, P.i); const n = D3(F_, 'n'); ways.push({ fa: 'n', h: T.h, P, a: a0, d: n }); if (T.w <= NARROW && !disc) for (const e of [0, 1]) { const Q = where(T, s, e); ways.push({ fa: 'v', h: 0, P: Q, a: at(W, Q, {}), d: D3(F_, 'v'), sg: e ? -1 : 1 }); } for (const e of [0, T.L]) if (!disc && Math.abs(s - e) < 0.12) { const Q = where(T, e, 0.5); ways.push({ fa: 'u', h: 0, P: Q, a: at(W, Q, {}), d: D3(frame(W, T, Q.i), 'u'), sg: e ? -1 : 1 }); } }
  for (const B of only ? [only] : W.T) if (B !== T && B.type !== 'stone') {
    const b = B.box, m = 0.24 + B.h; if (B.sleep === false) box(W, B); if (a0.x < b[0] - m || a0.x > b[3] + m || a0.y < b[1] - m || a0.y > b[4] + m || a0.z < b[2] - m || a0.z > b[5] + m) continue;
    if (B.type === 'wheel') { if (disc) continue; const c = at(W, where(B, B.L / 2, 0.5), {}); if (Math.hypot(c.x - a0.x, c.y - a0.y, c.z - a0.z) > 0.3) continue; const q = nailSpot(W, B, 0, 0.5, T); if (q && !best) best = q; continue; }
    const low = -0.045 - (T.wide ? 0 : T.h) - (B.wide ? 0 : B.h);
    for (const y of ways) { const a = y.a, d = y.d; for (let j = 0; j < B.rows - 1; j++) {
      const put = (g, A, bs, bv, sg, fb, off) => { const k = g + (seen && y.fa !== seen ? 0.02 : 0); if (g > low && g < 0.035 && k < score) { score = k; best = { A, B: where(B, bs, bv), sg, fa: y.fa, fb, off }; } };
      if (B.wide) { const f = frame(W, B, j), x = [a.x - f.x, a.y - f.y, a.z - f.z], n = D3(f, 'n'), vv = D3(f, 'v'), uu = D3(f, 'u'), u = dot(x, uu), q = dot(x, vv), w = dot(x, n), r = T.wide ? 0.012 : 0.06, su = (j + cl01(u / f.lu)) * B.seg, sv = cl01(q / B.w), along = u > -0.02 && u < f.lu + 0.02;
        if (along && (!d || Math.abs(dot(d, n)) > 0.9) && q > -r && q < B.w + r) put(Math.abs(w) - y.h - B.h, y.P, su, sv, y.sg || (d ? Math.sign(w * dot(d, n)) : Math.sign(w)) || 1, 'n', y.h + B.h);
        if (along && (B.w <= NARROW || y.fa === 'n') && (!d || Math.abs(dot(d, vv)) > 0.9) && Math.abs(w) < B.h + 0.01) { const e = q > B.w / 2 ? 1 : 0; put((e ? q - B.w : -q) - y.h, y.P, su, e, y.sg || (e ? 1 : -1) * (d ? Math.sign(dot(d, vv)) : 1), 'v', y.h); }
        const e = j === 0 && u < f.lu / 2 ? 0 : j === B.rows - 2 && u > f.lu / 2 ? 1 : -1; if (e >= 0 && y.fa !== 'u' && (!d || Math.abs(dot(d, uu)) > 0.9) && q > 0 && q < B.w && Math.abs(w) < B.h + 0.01) put((e ? u - f.lu : -u) - y.h, y.P, e ? B.L : 0, sv, y.sg || (e ? 1 : -1) * (d ? Math.sign(dot(d, uu)) : 1), 'u', y.h); }
      else { const c = W.N[B.n[j]], e = W.N[B.n[j + 1]]; if (d) { const t = near(a, c, e), x = [a.x - c.x - (e.x - c.x) * t, a.y - c.y - (e.y - c.y) * t, a.z - c.z - (e.z - c.z) * t], w = dot(x, d), off = Math.sqrt(Math.max(0, dot(x, x) - w * w)); if (off < (y.fa === 'n' ? 0.07 : T.h)) put(Math.abs(w) - y.h - B.h, y.P, (j + t) * B.seg, 0.5, y.sg || Math.sign(w) || 1, 'n', y.h + B.h); }
        else { const g = W.N[T.n[P.i]], f = W.N[T.n[P.i + 1]]; seg2(g, f, c, e, S_); let ns = (P.i + S_.s) * T.seg; const cos = Math.abs((f.x - g.x) * (e.x - c.x) + (f.y - g.y) * (e.y - c.y) + (f.z - g.z) * (e.z - c.z)) / T.seg / B.seg; if (cos > 0.97) { S_.s = P.t; S_.t = near(a, c, e); ns = s; } if (Math.abs(ns - s) > 0.14) continue; put(Math.hypot(g.x + (f.x - g.x) * S_.s - c.x - (e.x - c.x) * S_.t, g.y + (f.y - g.y) * S_.s - c.y - (e.y - c.y) * S_.t, g.z + (f.z - g.z) * S_.s - c.z - (e.z - c.z) * S_.t) - T.h - B.h, where(T, ns, v), (j + S_.t) * B.seg, 0.5, 1, 'n', T.h + B.h); } } } }
  }
  return best;
}
function joint(W, T, B) {
  if (T.type !== 'plank' && B.type === 'plank') { const x = T; T = B; B = x; } const hit = [], n = Math.round(T.L / 0.05), vs = T.type === 'plank' ? [0.2, 0.5, 0.8] : [0.5]; for (let i = 0; i <= n; i++) if (vs.some(v => nailSpot(W, T, T.L * i / n, v, B))) hit.push(T.L * i / n); if (!hit.length) return null;
  const a = hit[0], b = hit[hit.length - 1], long = b - a > 0.45 && b - a > 2.6 * (B.type === 'plank' ? 0.25 : B.h), wide = T.type === 'plank', spots = []; const e = Math.min(0.1, (b - a) / 4), mine = W.nails.filter(q => (q.A.T === T && q.B.T === B) || (q.A.T === B && q.B.T === T)).map(q => q.A.T === T ? q.A : q.B), used = new Set();
  for (const s of long ? [a + e, b - e] : [(a + b) / 2]) for (const v of wide ? [0.22, 0.78] : long ? [0.4, 0.6] : [0.5]) { let q = nailSpot(W, T, s, v, B); if (!q && !mine.length) { if (long) continue; const k = hit.find(s2 => nailSpot(W, T, s2, v, B)); if (k === undefined) continue; q = nailSpot(W, T, k, v, B); } spots.push({ P: where(T, s, v), s, v, q }); }
  const far = long ? Math.max(0.2, (b - a) * 0.36) : Math.max(0.35, (b - a) / 2 + 0.1); for (const p of spots) { const i = mine.findIndex((P, k) => !used.has(k) && Math.abs(P.s - p.s) < far && (!wide || (P.v < 0.5) === (p.v < 0.5) || Math.abs(P.v - 0.5) < 0.08)); if (i >= 0) { used.add(i); p.done = true; } }
  return { T, B, spots, done: spots.filter(p => p.done).length, need: spots.length, nails: mine.length };
}
function endOn(W, q) {
  const T = q.A.T, B = q.B.T; if (T.wide || B.wide) return; at(W, q.A, P_); at(W, q.B, Q_); const x = P_.x - Q_.x, y = P_.y - Q_.y, z = P_.z - Q_.z, l = Math.hypot(x, y, z) || 1; for (const [k, S] of [['B', B], ['A', T]]) { const s = q[k].s; if (s > 0.02 && s < S.L - 0.02) continue; const u = axis(W, S, AX), c = (u[0] * x + u[1] * y + u[2] * z) / l; if (Math.abs(c) > 0.8) { q.end = S; q.sg = c > 0 ? 1 : -1; return; } }
}
const boltSpot = (W, q) => { q.bolt = true; return q; };
function nail(W, q) {
  const a = at(W, q.A, {}), b = at(W, q.B, {}); const n = { A: q.A, B: q.B, sg: q.sg || 1, fa: q.fa || 'n', fb: q.fb || 'n', hits: 1, over: 0, f: 0, bolt: !!q.bolt }; endOn(W, n); const F = faceOf(W, n, {}), x = a.x - b.x, y = a.y - b.y, z = a.z - b.z; if (n.fa === 'n' && n.fb === 'n' && x * F.nx + y * F.ny + z * F.nz < 0) { n.sg = -n.sg; F.nx = -F.nx; F.ny = -F.ny; F.nz = -F.nz; }
  n.off = q.off === undefined ? q.A.T.h + q.B.T.h : q.off; n.sx = n.sy = n.sz = 0; n.nx = F.nx; n.ny = F.ny; n.nz = F.nz; W.nails.push(n); stir(W, q.A.T); stir(W, q.B.T); return n;
}
function drive(W, T, up) {
  const N = W.N, lo = at(W, where(T, up ? 0 : T.L), {}), hi = at(W, where(T, up ? T.L : 0), {}), l = Math.hypot(hi.x - lo.x, hi.y - lo.y, hi.z - lo.z), k = POST.step / l; if (T.post && T.post.hits >= POST.hits) return false;
  const dx = (lo.x - hi.x) * k, dy = (lo.y - hi.y) * k, dz = (lo.z - hi.z) * k; for (const i of T.n) { const n = N[i]; n.x += dx; n.y += dy; n.z += dz; n.vx = n.vy = n.vz = 0; } W.clock++;
  const deep = (T.post ? T.post.deep : 0) + POST.step; T.post = { up, deep, hits: (T.post ? T.post.hits : 0) + 1, over: 0, pins: pinsOf(W, T, up, deep) }; stir(W, T); return true;
}
const pinsOf = (W, T, up, deep) => [up ? 0 : T.L, up ? deep : T.L - deep].flatMap(s => (T.wide ? [0, 1] : [0.5]).map(v => { const P = where(T, s, v); return { P, to: at(W, P, {}) }; }));
function stands(W, T) {
  if (T.type !== 'pole' && T.type !== 'beam') return null; const a = at(W, where(T, 0), {}), b = at(W, where(T, T.L), {}), lo = a.y < b.y ? a : b, l = T.L; if (Math.abs(a.y - b.y) / l < 0.6 || !onBank(lo.x) || (!T.post && Math.abs(lo.y - top(lo.x)) > 0.12)) return null; return { up: lo === a };
}
function plumb(W, T, up) {
  const N = W.N, lo = at(W, where(T, up ? 0 : T.L), {}), k = T.wide ? 2 : 1, f = T.wide ? frame(W, T, 0) : null, h = f ? Math.hypot(f.vx, f.vz) || 1 : 1; T.n.forEach((i, q) => { const n = N[i], e = Math.floor(q / k) * T.seg, v = f ? (q % 2 - 0.5) * T.w / h : 0; n.x = lo.x + (f ? f.vx * v : 0); n.z = lo.z + (f ? f.vz * v : 0); n.y = lo.y + (up ? e : T.L - e); n.vx = n.vy = n.vz = 0; }); W.clock++;
}
function stakeSpot(W, T, s, v) {
  const P = where(T, s, v), a = at(W, P, {}); return T.type !== 'stone' && onBank(a.x) && a.y - top(a.x) < half(W, T) + 0.07 && a.y - top(a.x) > -0.1 ? { A: P } : null;
}
function stake(W, q) { const n = { A: q.A, to: at(W, q.A, {}), hits: 1, over: 0, f: 0, ground: true, nx: 0, ny: 1, nz: 0 }; W.stakes.push(n); stir(W, q.A.T); return n; }
function stakeForce(W, q) {
  at(W, q.A, P_); const k = q.hits / NAIL.hits; let fx = -3e5 * (P_.x - q.to.x) - 300 * P_.vx, fy = Math.min(0, -3e5 * (P_.y - q.to.y)) - 300 * P_.vy, fz = -3e5 * (P_.z - q.to.z) - 300 * P_.vz; q.f = Math.hypot(Math.max(0, -fy) / (STAKE.pull * k), Math.hypot(fx, fz) / (STAKE.side * k));
  if (q.f > 1) { const g = 1 - 1 / q.f, dx = -fx * g / 3e5, dy = fy < 0 ? -fy * g / 3e5 : 0, dz = -fz * g / 3e5; fx /= q.f; fz /= q.f; if (fy < 0) fy /= q.f; q.to.x += dx; q.to.y += dy; q.to.z += dz; q.over += Math.hypot(dx, dy, dz); if (q.over > 2 * DRAW) return true; }
  push(W, q.A, fx, fy, fz); shaft(W, q, STAKE.bend * k); return false;
}
const UP = [0, 1, 0];
function pullOut(W, n) { if (n.ground) { W.stakes = W.stakes.filter(q => q !== n); stir(W, n.A.T); return; } const i = W.nails.indexOf(n); if (i >= 0) { W.nails.splice(i, 1); stir(W, n.A.T); stir(W, n.B.T); } }
const O_ = [0, 0, 0];
const DRAW = 0.025;
function offset(W, q, first) {
  let u = axis(W, q.A.T, O_), d = u[0] * q.nx + u[1] * q.ny + u[2] * q.nz; if (first && !q.along) q.along = Math.abs(d) < 0.8 ? 'A' : 'B'; if (q.along === 'B') { u = axis(W, q.B.T, O_); d = u[0] * q.nx + u[1] * q.ny + u[2] * q.nz; }
  let x = u[0] - d * q.nx, y = u[1] - d * q.ny, z = u[2] - d * q.nz; const l = Math.hypot(x, y, z); if (l < 0.1) return; x /= l; y /= l; z /= l; const X = q.ny * z - q.nz * y, Y = q.nz * x - q.nx * z, Z = q.nx * y - q.ny * x;
  if (first || !q.own) { q.own = [q.sx * q.nx + q.sy * q.ny + q.sz * q.nz, q.sx * x + q.sy * y + q.sz * z, q.sx * X + q.sy * Y + q.sz * Z]; return; }
  const [n, m, k] = q.own; q.sx = n * q.nx + m * x + k * X; q.sy = n * q.ny + m * y + k * Y; q.sz = n * q.nz + m * z + k * Z;
}
function swivel(W, q) {
  const side = (P, sg) => { const f = frame(W, P.T, P.i); return (f.nx * q.nx + f.ny * q.ny + f.nz * q.nz) * sg > 0 ? P.T.h : -P.T.h; }; q.oa = q.A.T.wide && q.fa === 'n' ? side(q.A, -1) : 0; q.ob = q.B.T.wide && q.fb === 'n' ? side(q.B, 1) : 0;
  if (q.B.T.wide && q.fb !== 'n') { const a = spotAt(W, q.A, q.oa, {}), b = at(W, q.B, {}), f = frame(W, q.B.T, q.B.i), h = q.B.T.h; q.ob = Math.max(-h, Math.min(h, (a.x - b.x) * f.nx + (a.y - b.y) * f.ny + (a.z - b.z) * f.nz)); }
}
function twist(W, P, x, y, z) {
  const T = P.T, N = W.N; if (!T.wide) { const a = N[P.n[0]], b = N[P.n[P.n.length - 1]], X = b.x - a.x, Y = b.y - a.y, Z = b.z - a.z, l = X * X + Y * Y + Z * Z || 1, fx = (y * Z - z * Y) / l, fy = (z * X - x * Z) / l, fz = (x * Y - y * X) / l; b.fx += fx; b.fy += fy; b.fz += fz; a.fx -= fx; a.fy -= fy; a.fz -= fz; return; }
  const f = frame(W, T, P.i), lu = Math.max(f.lu, 0.02), k = -(x * f.ux + y * f.uy + z * f.uz) / 2 / f.lv, m = (x * f.vx + y * f.vy + z * f.vz) / 2 / lu, r = -(x * f.nx + y * f.ny + z * f.nz) / 2 / lu;
  for (let e = 0; e < 4; e++) { const n = N[T.n[2 * P.i + e]], q = (e & 1 ? k : -k) + (e > 1 ? m : -m), g = e > 1 ? r : -r; n.fx += q * f.nx + g * f.vx; n.fy += q * f.ny + g * f.vy; n.fz += q * f.nz + g * f.vz; }
}
const heft = (W, P) => { const T = P.T, m = P.n.reduce((a, i) => a + W.N[i].m, 0) / P.n.length; return m * (T.wide ? Math.min(f2(W, P), T.w * T.w) : T.seg * T.seg / 2); }, f2 = (W, P) => { const f = frame(W, P.T, P.i); return f.lu * f.lu; };
const R_ = [0, 0, 0];
function sides(W, P) {
  const T = P.T; if (T.wide) return frame(W, T, P.i); const u = axis(W, T, R_); let o = T.round; if (!o) { const x = Math.abs(u[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0]; o = T.round = { vx: x[0], vy: x[1], vz: x[2], off: 0, n: 0, at: -1 }; }
  if (o.at !== W.step) { o.at = W.step; const a = o.n && !T.post ? 0.5 * o.off / o.n : 0; o.off = o.n = 0; let x = o.vx, y = o.vy, z = o.vz; if (a) { const c = Math.cos(a), s = Math.sin(a); [x, y, z] = [x * c + (u[1] * z - u[2] * y) * s, y * c + (u[2] * x - u[0] * z) * s, z * c + (u[0] * y - u[1] * x) * s]; }
    const d = x * u[0] + y * u[1] + z * u[2]; x -= d * u[0]; y -= d * u[1]; z -= d * u[2]; const l = Math.hypot(x, y, z) || 1; o.ux = u[0]; o.uy = u[1]; o.uz = u[2]; o.vx = x / l; o.vy = y / l; o.vz = z / l; o.nx = u[1] * o.vz - u[2] * o.vy; o.ny = u[2] * o.vx - u[0] * o.vz; o.nz = u[0] * o.vy - u[1] * o.vx; }
  return o;
}
function slant(W, P, d) { const f = sides(W, P); return [d[0] * f.ux + d[1] * f.uy + d[2] * f.uz, d[0] * f.vx + d[1] * f.vy + d[2] * f.vz, d[0] * f.nx + d[1] * f.ny + d[2] * f.nz]; }
function shaftIn(W, P, h) { const f = sides(W, P), x = h[0] * f.ux + h[1] * f.vx + h[2] * f.nx, y = h[0] * f.uy + h[1] * f.vy + h[2] * f.ny, z = h[0] * f.uz + h[1] * f.vz + h[2] * f.nz, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
function rolling(P, d, e) {
  const T = P.T; if (T.wide || T.post) return; const o = T.round, a = d[0] * o.vx + d[1] * o.vy + d[2] * o.vz, b = d[0] * o.nx + d[1] * o.ny + d[2] * o.nz, x = e[0] * o.vx + e[1] * o.vy + e[2] * o.vz, y = e[0] * o.nx + e[1] * o.ny + e[2] * o.nz; if (a * a + b * b < 0.04 || x * x + y * y < 0.04) return; o.off += Math.atan2(a * y - b * x, a * x + b * y); o.n++;
}
function setIn(W, q) {
  const A = q.A, B = q.B, free = B ? B.T : null; if (!q.pin || q.pin.A !== A.T || q.pin.B !== free) { const d = [q.nx, q.ny, q.nz], I = B ? Math.min(heft(W, A), heft(W, B)) : heft(W, A); q.pin = { A: A.T, B: free, a: slant(W, A, d), b: B ? slant(W, B, d) : d, s: 0.12 * I / DT / DT, I, n: 0, x: 0, y: 0, z: 0, at: -1 }; }
}
function shaft(W, q, most) {
  const A = q.A, B = q.B; setIn(W, q);
  const p = q.pin; if (!p.n || W.step % 48 === 0) { p.n = (B ? W.nails.filter(o => o.A.T === A.T && o.B.T === B.T || o.A.T === B.T && o.B.T === A.T) : W.stakes.filter(o => o.A.T === A.T)).length || 1; p.k = Math.min(1e5, p.s) / p.n; p.c = 0.5 * Math.sqrt(p.k * p.I / p.n); }
  const d = shaftIn(W, A, p.a), b = B ? shaftIn(W, B, p.b) : p.b, x = d[1] * b[2] - d[2] * b[1], y = d[2] * b[0] - d[0] * b[2], z = d[0] * b[1] - d[1] * b[0], c = p.at === W.step - 1 ? p.c / DT : 0; rolling(A, d, b); if (B) rolling(B, b, d);
  let X = p.k * x + c * (x - p.x), Y = p.k * y + c * (y - p.y), Z = p.k * z + c * (z - p.z); p.x = x; p.y = y; p.z = z; p.at = W.step; const l = Math.hypot(X, Y, Z); if (q.bolt) q.f = Math.max(q.f, l / most);
  if (l > most) { const g = 1 - most / l, e = g * Math.hypot(x, y, z); if (e > 0) { p.a = slant(W, A, [d[0] + (b[0] - d[0]) * g, d[1] + (b[1] - d[1]) * g, d[2] + (b[2] - d[2]) * g]); p.at = -1; if (q.bolt) { q.over += e * 0.1; if (q.over > DRAW) return true; } } X *= most / l; Y *= most / l; Z *= most / l; }
  twist(W, A, X, Y, Z); if (B) twist(W, B, -X, -Y, -Z); return false;
}
function nailForce(W, q) {
  setIn(W, q); if (W.step % EVERY === 0 || !q.set) { faceOf(W, q, q); if (q.set) offset(W, q); } if (!q.set) swivel(W, q); const oa = q.oa || 0, ob = q.ob || 0, off = q.off - Math.abs(oa) - (q.fb === 'n' ? Math.abs(ob) : 0), a = oa ? spotAt(W, q.A, oa, P_) : at(W, q.A, P_), b = ob ? spotAt(W, q.B, ob, Q_) : at(W, q.B, Q_), x = a.x - b.x - q.nx * off, y = a.y - b.y - q.ny * off, z = a.z - b.z - q.nz * off, vx = a.vx - b.vx, vy = a.vy - b.vy, vz = a.vz - b.vz;
  if (!q.set) { q.set = true; q.sx = x; q.sy = y; q.sz = z; offset(W, q, true); }
  const M = q.bolt ? BOLT : NAIL; let fx = -M.k * (x - q.sx) - 300 * vx, fy = -M.k * (y - q.sy) - 300 * vy, fz = -M.k * (z - q.sz) - 300 * vz; const n = fx * q.nx + fy * q.ny + fz * q.nz, side = Math.sqrt(Math.max(0, fx * fx + fy * fy + fz * fz - n * n)), k = q.hits / NAIL.hits;
  q.f = Math.hypot(Math.max(0, -n) / (M.pull * k), side / (M.side * k)); if (q.f > 1) {
    const g = 1 - 1 / q.f, m = Math.min(0, n) - n, tx = fx + m * q.nx, ty = fy + m * q.ny, tz = fz + m * q.nz, dx = -tx * g / M.k, dy = -ty * g / M.k, dz = -tz * g / M.k; fx -= tx * g; fy -= ty * g; fz -= tz * g; q.sx += dx; q.sy += dy; q.sz += dz; offset(W, q, true); q.over += Math.hypot(dx, dy, dz); if (q.over > DRAW) return true; }
  if (oa) pushAt(W, q.A, oa, fx, fy, fz); else push(W, q.A, fx, fy, fz); if (ob) pushAt(W, q.B, ob, -fx, -fy, -fz); else push(W, q.B, -fx, -fy, -fz);
  return shaft(W, q, M.bend * k) && !!q.bolt;
}
function postForce(W, T) {
  const k = T.post.hits / POST.hits, lo = at(W, where(T, T.post.up ? 0 : T.L), {}), hi = at(W, where(T, T.post.up ? T.L : 0), {}), l = Math.hypot(hi.x - lo.x, hi.y - lo.y, hi.z - lo.z), ux = (hi.x - lo.x) / l, uy = (hi.y - lo.y) / l, uz = (hi.z - lo.z) / l; let pull = 0, side = 0; const g = 2 / T.post.pins.length;
  for (const p of T.post.pins) { at(W, p.P, P_); const fx = g * (-4e5 * (P_.x - p.to.x) - 400 * P_.vx), fy = g * (-4e5 * (P_.y - p.to.y) - 400 * P_.vy), fz = g * (-4e5 * (P_.z - p.to.z) - 400 * P_.vz), a = fx * ux + fy * uy + fz * uz; pull -= a; side = Math.max(side, Math.sqrt(Math.max(0, fx * fx + fy * fy + fz * fz - a * a)) / g); push(W, p.P, fx, fy, fz); }
  T.post.f = Math.max(pull / (POST.pull * k), side / (POST.side * k)); if (T.post.f > 1) { T.post.over += DT; if (T.post.over > 0.02) { T.post = null; W.events.push({ t: 'loose', x: lo.x, y: 0, z: lo.z }); } } else if (T.post) T.post.over = 0;
}
const JACK = { high: 0.5, most: 20000, work: 90, stroke: 0.04, up: 0.16, down: 0.12, foot: 0.13, lip: 0.09, k: 3e5, c: 1500, over: 0.07 };
function underAt(W, T, x, z) {
  if (T.type === 'stone' || T.type === 'wheel') return null; let best = null; for (let j = 0; j < Math.max(1, T.rows - 1); j++) {
    if (!T.wide) { const a = W.N[T.n[j]], b = W.N[T.n[j + 1]], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz; if (l < 0.35 * T.seg * T.seg) continue; const t = ((x - a.x) * dx + (z - a.z) * dz) / l; if (t < -0.001 || t > 1.001) continue; const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t); if (d > T.h) continue; const y = a.y + (b.y - a.y) * t - Math.sqrt(T.h * T.h - d * d); if (!best || y < best.y) best = { y, s: (j + t) * T.seg, v: 0.5 }; continue; }
    const f = frame(W, T, j); let lo = -1e9, hi = 1e9; for (const [kx, ky, kz, a, b] of [[f.ux, f.uy, f.uz, 0, f.lu], [f.vx, f.vy, f.vz, 0, T.w], [f.nx, f.ny, f.nz, -T.h, T.h]]) { const c = (x - f.x) * kx - f.y * ky + (z - f.z) * kz; if (Math.abs(ky) < 1e-6) { if (c < a || c > b) { hi = -2e9; break; } continue; } let y0 = (a - c) / ky, y1 = (b - c) / ky; if (y0 > y1) { const t = y0; y0 = y1; y1 = t; } if (y0 > lo) lo = y0; if (y1 < hi) hi = y1; }
    if (hi < lo || lo < -1e8 || (best && lo >= best.y)) continue; const X = x - f.x, Y = lo - f.y, Z = z - f.z; best = { y: lo, s: (j + cl01((X * f.ux + Y * f.uy + Z * f.uz) / f.lu)) * T.seg, v: cl01((X * f.vx + Y * f.vy + Z * f.vz) / T.w) }; } return best;
}
function footing(W, x, z, most, not) {
  const f = { y: onBank(x - JACK.foot) && onBank(x + JACK.foot) ? top(x) : -99, on: null, round: false }; for (const B of W.T) { if (B === not || B.type === 'stone' || x < B.box[0] - 0.1 || x > B.box[3] + 0.1 || z < B.box[2] - 0.1 || z > B.box[5] + 0.1) continue; if (B.sleep === false) box(W, B); if (B.wide) { const q = topAt(W, B, x, z, 0, 0.9); if (q && q.y > f.y && q.y < most) { f.y = q.y; f.round = false; f.on = where(B, q.s, q.v); } } else if (B.box[4] < most && B.box[4] > f.y) { const a = W.N[B.n[0]], b = W.N[B.n[B.n.length - 1]], t = near({ x, y: (a.y + b.y) / 2, z }, a, b); if (Math.hypot(x - a.x - (b.x - a.x) * t, z - a.z - (b.z - a.z) * t) < B.h + 0.06) { f.y = B.box[4]; f.on = null; f.round = true; } } }
  if (f.on) f.dy = f.y - at(W, f.on, {}).y; return f;
}
function jackSpot(W, T, s, px, pz) {
  if (T.type === 'stone' || T.post) return null; const a = at(W, where(T, 0, 0.5), {}), b = at(W, where(T, T.L, 0.5), {}), l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 0.8 * T.L || T.L < 0.3) return null; const ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, d = (px - a.x) * ux + (pz - a.z) * uz, w = (px - a.x) * -uz + (pz - a.z) * ux, end = d < -0.15 ? -1 : d > l + 0.15 ? 1 : 0; s = Math.max(0.12, Math.min(T.L - 0.12, end < 0 ? 0.15 : end ? T.L - 0.15 : s));
  const c = at(W, where(T, s, 0.5), {}), side = w > 0 ? 1 : -1, o = end ? 0.25 : span(W, T) / 2 + 0.1, q = { T, s, x: c.x, z: c.z, dx: end ? ux * end : -uz * side, dz: end ? uz * end : ux * side, reach: o }, u = underAt(W, T, c.x, c.z); if (!u) return null;
  const f = footing(W, q.x, q.z, u.y + 0.02, T); q.y = f.y; q.on = f.on; q.dy = f.dy; q.h = Math.max(0, u.y - f.y); q.no = f.y < -50 ? 'edge' : f.round ? 'round' : q.h > JACK.high - 0.02 ? 'high' : W.jacks.some(J => J.A && J.A.T === T && Math.abs(J.A.s - s) < 0.3) ? 'taken' : null; return q;
}
function setJack(W, q) {
  const J = { id: tid++, x: q.x, z: q.z, y: q.y, on: q.on || null, dy: q.dy || 0, dx: q.dx, dz: q.dz, reach: q.reach || 0.2, h: q.h || 0, to: q.h || 0, sink: false, A: null, f: 0, strokes: 0 }; if (q.home && !W.jackHome) W.jackHome = q.home; W.jacks.push(J); meet(W, J); return J;
}
const jackFoot = (W, J, o) => { if (J.on) { at(W, J.on, o); o.y += J.dy; } else { o.x = J.x; o.y = J.y; o.z = J.z; o.vx = o.vy = o.vz = 0; } return o; };
function meet(W, J) {
  const f = jackFoot(W, J, {}); for (const T of W.T) { if (T.type === 'stone' || T.post || (J.on && J.on.T === T) || f.x < T.box[0] - T.h - T.w || f.x > T.box[3] + T.h + T.w || f.z < T.box[2] - T.h - T.w || f.z > T.box[5] + T.h + T.w) continue; const u = underAt(W, T, f.x, f.z); if (!u || u.y > f.y + J.h + 0.004 || u.y < f.y + J.h - 0.06) continue;
    const P = where(T, u.s, u.v), a = at(W, P, {}); J.A = P; J.ex = a.x - f.x; J.ez = a.z - f.z; J.f = 0; J.at = []; const F = T.wide ? frame(W, T, P.i) : null, put = (Q, off) => { const c = spotAt(W, Q, off, {}), e = underAt(W, T, c.x, c.z), y = e ? e.y : u.y; J.at.push({ P: Q, off, up: c.y - y }); };
    if (!F) put(P, 0); else if (Math.abs(F.ny) > 0.7) { const d = Math.min(JACK.lip, 0.45 * T.w) / T.w, v = Math.max(d, Math.min(1 - d, u.v)); put(where(T, u.s, v - d), 0); put(where(T, u.s, v + d), 0); } else { const d = Math.min(JACK.lip, 0.9 * T.h); put(P, -d); put(P, d); } stir(W, T); return; }
}
function pump(W, J) { if (J.f > JACK.most * 0.98 || J.to >= JACK.high) return false; J.sink = false; J.to = Math.min(JACK.high, Math.max(J.to, J.h) + Math.min(JACK.stroke, JACK.work / Math.max(1, J.f))); J.strokes++; wake(W, J); return true; }
function letDown(W, J) { J.sink = !J.sink; J.to = J.h; wake(W, J); }
const wake = (W, J) => { if (J.A) stir(W, J.A.T); if (J.on) stir(W, J.on.T); };
function takeJack(W, J) { wake(W, J); W.jacks = W.jacks.filter(q => q !== J); }
function topple(W, J) { const f = jackFoot(W, J, {}); wake(W, J); J.A = null; J.f = 0; J.h = J.to = 0; J.sink = false; J.fallen = true; W.events.push({ t: 'loose', x: f.x, y: f.y, z: f.z }); }
function jackForce(W, J) {
  if (J.sink) { J.h = Math.max(0, J.h - JACK.down * DT); J.to = J.h; if (J.h === 0) J.sink = false; wake(W, J); } else if (J.to > J.h) { J.h = Math.min(J.to, J.h + JACK.up * DT); if (J.A) stir(W, J.A.T); }
  if (J.on && !J.on.T.sleep) { const f = frame(W, J.on.T, J.on.i); if (J.on.T.wide && Math.max(Math.abs(f.ny), Math.abs(f.vy)) < 0.9) topple(W, J); }
  if (!J.A) { if (W.step % 12 === 0 && !J.fallen) meet(W, J); return; } if (J.A.T.sleep) return; const f = jackFoot(W, J, {}), n = J.at.length; let near = 9, sum = 0; for (const q of J.at) { const c = spotAt(W, q.P, q.off, P_), gap = c.y - q.up - f.y - J.h; near = Math.min(near, gap); q.f = gap > 0 ? 0 : Math.max(0, (-JACK.k * gap - JACK.c * (c.vy - f.vy)) / n); sum += q.f; } if (near > 0.03) { J.A = null; J.f = 0; return; } J.f = sum; if (sum === 0) return;
  if (sum > JACK.most) { for (const q of J.at) q.f *= JACK.most / sum; J.f = JACK.most; J.h = Math.max(0, J.h - 0.05 * DT); J.to = J.h; }
  const a = at(W, J.A, P_);
  const x = a.x - f.x - J.ex, z = a.z - f.z - J.ez, most = J.f * Math.min(MU, JACK.foot / Math.max(0.05, J.h)); let fx = -KT * x - 300 * (a.vx - f.vx), fz = -KT * z - 300 * (a.vz - f.vz); const l = Math.hypot(fx, fz); if (l > most) { fx *= most / l; fz *= most / l; } if (Math.hypot(x, z) > JACK.over) { if (J.h > 0.05) return topple(W, J); J.A = null; J.f = 0; return; }
  for (const q of J.at) { const k = q.f / J.f; if (q.off) pushAt(W, q.P, q.off, fx * k, q.f, fz * k); else push(W, q.P, fx * k, q.f, fz * k); } if (J.on) { if (J.on.T.sleep) stir(W, J.on.T); push(W, J.on, -fx, -J.f, -fz); }
}
function tidyJacks(W) {
  for (const J of W.jacks) { if (J.A && !W.T.includes(J.A.T)) { J.A = null; J.f = 0; } if (J.on && (!W.T.includes(J.on.T))) { const f = jackFoot(W, J, {}); J.on = null; J.x = f.x; J.z = f.z; J.y = f.y; } if (!J.on && !J.fallen && J.y > top(J.x) + 0.01) topple(W, J); if (J.fallen) { const f = jackFoot(W, J, {}), g = footing(W, f.x, f.z, f.y + 0.05, null); if (g.y < -50) { Object.assign(J, W.jackHome || { x: 0, y: 0, z: 0 }, { on: null, fallen: false }); } else { J.on = g.on; J.dy = g.dy || 0; J.x = f.x; J.z = f.z; J.y = Math.max(g.y, top(f.x)); } } }
}
function stir(W, T) { if (!T.sleep) { T.stillT = -9; T.was = null; return; } for (const X of T.group || [T]) { X.sleep = false; X.was = null; X.stillT = -9; } }
function still(W, T) {
  if (T.fast > 0.15) { T.was = null; return false; } const q = T.was; if (q && W.t - T.wasT < 0.5) return false; let far = 0; const w = T.n.map((i, k) => { const n = W.N[i]; if (q) far = Math.max(far, Math.abs(n.x - q[k][0]), Math.abs(n.y - q[k][1]), Math.abs(n.z - q[k][2])); return [n.x, n.y, n.z]; }); T.was = w; T.wasT = W.t; if (q && far < 0.003) T.stillT = W.t; return false;
}
function rest(W) {
  const up = new Map(), root = T => { while (up.get(T) !== T) T = up.get(T); return T; }, join = (a, b) => { a = root(a); b = root(b); if (a !== b) up.set(a, b); }; for (const T of W.T) up.set(T, T);
  for (const c of W.live) if (c.on && c.B) { if (c.A.sleep !== c.B.sleep) { const S = c.A.sleep ? c.A : c.B, M = c.A.sleep ? c.B : c.A; if (M.fast > 0.05 || c.f > 60) stir(W, S); } join(c.A, c.B); } for (const q of W.nails) join(q.A.T, q.B.T); if (W.jacks.length) { tidyJacks(W); for (const J of W.jacks) if (J.A && J.on) join(J.A.T, J.on.T); }
  for (const T of W.T) { let v = 0; for (const i of T.n) { const n = W.N[i]; v = Math.max(v, n.vx * n.vx + n.vy * n.vy + n.vz * n.vz); } T.fast = Math.sqrt(v); still(W, T); if ((W.feet && W.feet.T === T) || (W.hold && W.hold.T === T)) { stir(W, T); T.stillT = -9; T.was = null; } }
  const G_ = new Map(), stood = new Set(); for (const T of W.T) { const r = root(T); if (!G_.has(r)) G_.set(r, []); G_.get(r).push(T); if (T.post) stood.add(r); }
  for (const c of W.live) if (c.on && !c.B) stood.add(root(c.A)); for (const q of W.stakes) stood.add(root(q.A.T)); for (const J of W.jacks) if (J.A && up.has(J.A.T)) stood.add(root(J.A.T));
  for (const H of [W.hold, W.feet]) if (H && up.has(H.T)) for (const T of G_.get(root(H.T))) { T.stillT = -9; T.was = null; }
  for (const [r, g] of G_) if ((stood.has(r) || g.some(T => T.sleep)) && g.some(T => !T.sleep) && g.every(T => T.sleep || (T.stillT > 0 && W.t - T.stillT < 0.55))) for (const T of g) { T.sleep = true; T.group = g; for (const i of T.n) { const n = W.N[i]; n.vx = n.vy = n.vz = n.fx = n.fy = n.fz = 0; } }
}
const HAND = { up: 1200, down: 500, side: 600, wrist: 30, apart: 0.8 };
function turning(load) {
  return Math.max(0, Math.min(HAND.up - load / 2, HAND.down + load / 2)) * HAND.apart + 2 * HAND.wrist;
}
const armLength = T => T.type === 'stone' ? 0 : Math.max(0, turning(T.mass * G) / (T.mass * G) * 0.9 - 0.02);
function wrists(W, H, hx, hy, hz) {
  const T = H.T, N = W.N, a = N[T.n[0]], b = N[T.n[T.wide ? T.n.length - 2 : T.n.length - 1]]; let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
  let cx = 0, cy = 0, cz = 0, vx = 0, vy = 0, vz = 0, I = 0, wx = 0, wy = 0, wz = 0; for (const i of T.n) { const n = N[i], m = n.m / T.mass; cx += n.x * m; cy += n.y * m; cz += n.z * m; vx += n.vx * m; vy += n.vy * m; vz += n.vz * m; }
  for (const i of T.n) { const n = N[i], x = n.x - cx, y = n.y - cy, z = n.z - cz, u = n.vx - vx, v = n.vy - vy, w = n.vz - vz; I += n.m * (x * x + y * y + z * z); wx += n.m * (y * w - z * v); wy += n.m * (z * u - x * w); wz += n.m * (x * v - y * u); }
  const t = H.way, arm = 1 + T.mass * (T.L / 2 - H.s) * (T.L / 2 - H.s) / I, c = 20 * arm, most = Math.max(2, Math.min(6, Math.sqrt(500 / (T.mass * (Math.abs(T.L / 2 - H.s) + 0.3))))); let ex = dy * t.z - dz * t.y, ey = dz * t.x - dx * t.z, ez = dx * t.y - dy * t.x; const e = Math.hypot(ex, ey, ez) || 1e-9, lift = T.mass * G * Math.abs(T.L / 2 - H.s), room = Math.abs(ey) > 0.7 * e ? HAND.side * HAND.apart + 2 * HAND.wrist : Math.max(40, turning(T.mass * G) - lift), v = Math.min(most, 6 * e, Math.sqrt(1.2 * room / I * Math.asin(Math.min(1, e)))) / e; let ax = c * (ex * v - wx / I), ay = c * (ey * v - wy / I), az = c * (ez * v - wz / I);
  H.off = e; H.spin = Math.hypot(wx, wy, wz) / I; const care = W.t - (H.bump || -9) < 0.1 && H.fling !== 2; if (care) { const q = ax * dx + ay * dy + az * dz, g = Math.hypot(ax - q * dx, ay - q * dy, az - q * dz) * I, top = CARE.turn * harder(H) + (H.over || 0) * 0.5; if (g > top) { const f = top / g; ax *= f; ay *= f; az *= f; } }
  let rx = -cx, ry = -cy, rz = -cz; for (const g of H.grips) { at(W, g.P, P_); rx += P_.x / H.grips.length; ry += P_.y / H.grips.length; rz += P_.z / H.grips.length; } ax -= (ry * hz - rz * hy) / I; ay -= (rz * hx - rx * hz) / I; az -= (rx * hy - ry * hx) / I;
  const q = ax * dx + ay * dy + az * dz; ax -= q * dx; ay -= q * dy; az -= q * dz; const tip = Math.hypot(ax, az) * I, most1 = turning(Math.max(T.mass * G, H.load)), spin = Math.abs(ay) * I, most2 = HAND.side * HAND.apart + 2 * HAND.wrist; if (tip > most1) { ax *= most1 / tip; az *= most1 / tip; } if (spin > most2) ay *= most2 / spin;
  if (T.wide) {
    const p = N[T.n[1]], u = N[T.n[0]], p2 = N[T.n[T.n.length - 1]], u2 = N[T.n[T.n.length - 2]], h = Math.hypot(t.x, t.z) || 1; let sx = p.x - u.x + p2.x - u2.x, sy = p.y - u.y + p2.y - u2.y, sz = p.z - u.z + p2.z - u2.z; const m = Math.hypot(sx, sy, sz) || 1; sx /= m; sy /= m; sz /= m;
    const g0 = -t.z / h, g2 = t.x / h, cr = Math.cos(H.roll || 0), sr = Math.sin(H.roll || 0), gx = cr * g0 - sr * g2 * t.y, gy = sr * (g2 * t.x - g0 * t.z), gz = cr * g2 + sr * g0 * t.y, off = dx * (sy * gz - sz * gy) + dy * (sz * gx - sx * gz) + dz * (sx * gy - sy * gx), J = T.mass * T.w * T.w / 4, now = (wx * dx + wy * dy + wz * dz) / J, top = (HAND.down * T.w + 2 * HAND.wrist) / J, al = Math.max(-top, Math.min(top, 30 * (Math.max(-6, Math.min(6, 8 * off)) - now))); ax += al * dx; ay += al * dy; az += al * dz;
  }
  for (const i of T.n) { const n = N[i], x = n.x - cx, y = n.y - cy, z = n.z - cz; n.fx += n.m * (ay * z - az * y); n.fy += n.m * (az * x - ax * z); n.fz += n.m * (ax * y - ay * x); }
}
function substep(W) {
  const N = W.N; W.step++; W.t += DT; if (W.step % EVERY === 0) look(W); if (W.step % 12 === 0) rest(W);
  let broke = null; for (const T of W.T) if (!T.sleep) {
    let strain = 0; for (const i of T.n) N[i].fy -= N[i].m * G;
    for (const s of T.springs) { const a = N[s.a], b = N[s.b], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, F = (KAX * (l - s.L) + 300 * ((b.vx - a.vx) * dx + (b.vy - a.vy) * dy + (b.vz - a.vz) * dz) / l) / l; a.fx += F * dx; a.fy += F * dy; a.fz += F * dz; b.fx -= F * dx; b.fy -= F * dy; b.fz -= F * dz; }
  const i1 = 1 / T.seg, w = i1 * i1; for (const s of T.bends) { const a = N[s.a], b = N[s.b], c = N[s.c], D = s.EI * 0.004, mx = w * (s.EI * (c.x - 2 * b.x + a.x) + D * (c.vx - 2 * b.vx + a.vx)) * i1, my = w * (s.EI * (c.y - 2 * b.y + a.y) + D * (c.vy - 2 * b.vy + a.vy)) * i1, mz = w * (s.EI * (c.z - 2 * b.z + a.z) + D * (c.vz - 2 * b.vz + a.vz)) * i1; const cx = c.x - 2 * b.x + a.x, cy = c.y - 2 * b.y + a.y, cz = c.z - 2 * b.z + a.z, c2 = cx * cx + cy * cy + cz * cz; let u = w * s.EI * Math.sqrt(c2) / s.most; if (s.edge && u > 0.05) { const f = frame(W, T, Math.min(s.i, T.rows - 2)), e = cx * f.vx + cy * f.vy + cz * f.vz; u = w * Math.hypot(s.EI / s.most * Math.sqrt(Math.max(0, c2 - e * e)), s.edge * e); } if (u > strain) strain = u; if (u > 1) { s.over += DT; if (s.over > (u > 2 ? 0.006 : 0.06) && !broke) broke = [T, s.i]; } else s.over = 0; a.fx -= mx; a.fy -= my; a.fz -= mz; c.fx -= mx; c.fy -= my; c.fz -= mz; b.fx += 2 * mx; b.fy += 2 * my; b.fz += 2 * mz; }
    if (T.wide) for (let i = 0; i < T.rows - 1; i++) { const a = N[T.n[2 * i]], b = N[T.n[2 * i + 1]], c = N[T.n[2 * i + 2]], d = N[T.n[2 * i + 3]], F = frame(W, T, i), q = (a.x - b.x - c.x + d.x) * F.nx + (a.y - b.y - c.y + d.y) * F.ny + (a.z - b.z - c.z + d.z) * F.nz, r = (a.vx - b.vx - c.vx + d.vx) * F.nx + (a.vy - b.vy - c.vy + d.vy) * F.ny + (a.vz - b.vz - c.vz + d.vz) * F.nz, f = T.twist * q + 60 * r; for (const [n, k] of [[a, -f], [b, f], [c, f], [d, -f]]) { n.fx += k * F.nx; n.fy += k * F.ny; n.fz += k * F.nz; } }
    T.strain = strain; if (T.post) postForce(W, T);
  }
  if (W.hold) { W.hold.hit = W.hold.hits; W.hold.hits = 0; W.hold.over = W.hold.overs || 0; W.hold.overs = 0; }
  for (const c of W.live) contact(W, c);
  if (W.nails.length) { let gone = null; for (const q of W.nails) if ((!q.A.T.sleep || !q.B.T.sleep) && nailForce(W, q)) (gone || (gone = [])).push(q); if (gone) for (const q of gone) { at(W, q.A, P_); W.events.push({ t: 'nail', x: P_.x, y: P_.y, z: P_.z }); pullOut(W, q); } }
  if (W.stakes.length) for (const q of W.stakes.slice()) if (!q.A.T.sleep && stakeForce(W, q)) { at(W, q.A, P_); W.events.push({ t: 'nail', x: P_.x, y: P_.y, z: P_.z }); pullOut(W, q); }
  for (const J of W.jacks) jackForce(W, J);
  if (W.more) for (const f of W.more) f(W);
  let hx = 0, hy = 0, hz = 0; const H = W.hold; if (H && !H.limp) {
    if (H.T.sleep) stir(W, H.T); for (const g of H.grips) { at(W, g.P, P_); g.fx = H.k * (g.x - P_.x) - H.c * P_.vx; g.fy = H.k * (g.y - P_.y) - H.c * P_.vy + g.up; g.fz = H.k * (g.z - P_.z) - H.c * P_.vz; hx += g.fx; hy += g.fy; hz += g.fz; }
    if (H.way) {
      let e = 0, v = 0, x = 0, z = 0, vx = 0, vz = 0; const k = 1 / H.grips.length; for (const g of H.grips) { at(W, g.P, P_); e += (g.y - P_.y) * k; v += P_.vy * k; x += (g.x - P_.x) * k; z += (g.z - P_.z) * k; vx += P_.vx * k; vz += P_.vz * k; } const m = H.T.mass + (H.over || 0) / G, fast = H.fling ? throwSpeed(H.T.mass) : 0, to = Math.sign(e) * (fast ? Math.min(14 * Math.abs(e), Math.sqrt(1.6 * (e > 0 ? PERSON * G + m * G : FLING) / m * Math.abs(e))) : Math.min(6 * Math.abs(e), Math.sqrt(1.2 * 200 / m * Math.abs(e))));
      const d = Math.hypot(x, z) || 1e-6, go = fast ? Math.min(14, Math.sqrt(1.6 * FLING / m / d)) : Math.min(12, Math.sqrt(1.8 * (150 + 6 * H.T.mass) / m / d)), top = fast ? Math.min(1, fast / (Math.hypot(to, go * d) || 1e-6)) : 1; hy = m * (G + 25 * (to * top - v)); hx = 25 * m * (go * x * top - vx); hz = 25 * m * (go * z * top - vz);
      H.jam = Math.max(0, Math.min(1.4, (H.jam || 0) + (W.t - (H.bump || -9) < 0.1 && Math.hypot(vx, v, vz) < 0.15 && (H.spin || 0) < 0.3 && (Math.hypot(d, e) > 0.12 || H.off > 0.2) ? DT : -2 * DT))); }
    const l = Math.hypot(hx, hz), soft = H.way && W.t - (H.bump || -9) < 0.1 && H.fling !== 2, fling = H.way && H.fling && !soft, side = fling ? Math.max(FLING, 150 + 6 * H.T.mass) : soft ? Math.min(2 * HAND.side, CARE.side * harder(H) + 2 * SLIDE * (H.over || 0)) : H.way ? Math.min(2 * HAND.side, 150 + 6 * H.T.mass + 2 * SLIDE * (H.over || 0)) : ARMS.side, ks = l > side ? side / l : 1, ex = hx * (1 - ks) / H.grips.length, ez = hz * (1 - ks) / H.grips.length, ey = (hy - Math.max(H.way && !fling ? -100 : -PERSON * G, Math.min(H.lift || (fling ? Math.min(2 * HAND.up, H.T.mass * G + (H.over || 0) + FLING) : H.way ? Math.min(2 * HAND.up, H.T.mass * G + (H.over || 0) + (soft ? Math.min(200, CARE.lift * harder(H)) : 200)) : 2 * HAND.up), hy))) / H.grips.length;
    const n = H.grips.length, mx = hx / n - ex, my = hy / n - ey, mz = hz / n - ez;
    hx = hy = hz = 0; for (const g of H.grips) { let x = mx, y = my, z = mz; if (!H.way) { x = g.fx - ex; y = g.fy - ey; z = g.fz - ez; const m = Math.hypot(x, y, z), cap = H.lift ? 2000 : H.fling ? FLING + H.T.mass * G : 900; if (m > cap) { x *= cap / m; y *= cap / m; z *= cap / m; } } push(W, g.P, x, y, z); hx += x; hy += y; hz += z; } H.load = hy; H.pull = Math.hypot(hx, hz); if (H.way) wrists(W, H, hx, hy, hz);
  }
  if (W.feet) { stir(W, W.feet.T); at(W, W.feet.P, P_);  const me = W.who || W; if (!me.body || W.t - me.body.t > 0.02) me.body = { v: P_.vy, t: 0 }; const legs = Math.max(-PERSON * G, Math.min(PERSON * G, LEGS * (P_.vy - me.body.v))); me.body.v += legs / PERSON * DT; me.body.t = W.t; push(W, W.feet.P, -hx, -Math.max(0, PERSON * G + legs + hy) * (W.feet.share === undefined ? 1 : W.feet.share), -hz); }
  for (const T of W.T) if (!T.sleep) for (const i of T.n) { const n = N[i], k = DT / n.m; n.vx = (n.vx + n.fx * k) * 0.9999; n.vy = (n.vy + n.fy * k) * 0.9999; n.vz = (n.vz + n.fz * k) * 0.9999; n.x += n.vx * DT; n.y += n.vy * DT; n.z += n.vz * DT; n.fx = n.fy = n.fz = 0; } else for (const i of T.n) { const n = N[i]; n.fx = n.fy = n.fz = 0; }
  for (const T of W.T) if (T.rolls || T.spin) { if (T.sleep) T.spin = T.turned = T.twistBy = T.drag = 0; else turnRound(T); }
  W.clock++; if (broke) snap(W, ...broke);
}
function advance(W, dt) {
  W.acc = (W.acc || 0) + dt; while (W.acc >= DT) { W.acc -= DT; substep(W); }
  for (const T of W.T.slice()) { box(W, T); if (T.box[4] < -7 && T.home) { const n = W.N[T.n[0]]; W.events.push({ t: 'lost', x: n.x, y: -7, z: n.z, kind: T.kind }); if (W.hold && W.hold.T === T) W.hold = null; if (W.feet && W.feet.T === T) W.feet = null; Object.assign(n, T.home, { vx: 0, vy: 0, vz: 0 }); T.stillT = -9; T.was = null; box(W, T); continue; }  if (T.box[4] < -7) { W.T.splice(W.T.indexOf(T), 1); for (const q of W.nails.slice()) if (q.A.T === T || q.B.T === T) pullOut(W, q); W.stakes = W.stakes.filter(q => q.A.T !== T); if (W.hold && W.hold.T === T) W.hold = null; if (W.feet && W.feet.T === T) W.feet = null; W.lost++; W.events.push({ t: 'lost', x: (T.box[0] + T.box[3]) / 2, y: -7, z: T.box[2], kind: T.type }); } }
}
function grab(W, T, s) {
  s = Math.max(0, Math.min(T.L, s)); const r = T.type === 'stone' ? 0 : Math.min(0.4, T.L * 0.35), c = Math.max(r, Math.min(T.L - r, s)), g = T.wide ? [[c - r, 0], [c - r, 1], [c + r, 0], [c + r, 1]] : T.L ? [[c - r, 0.5], [c + r, 0.5]] : [[0, 0.5]];
  const o = W.hold && W.hold.T === T ? W.hold : {};
  W.hold = { from: o.from, free: o.free, inside: o.inside, bump: o.bump, since: o.since, jam: o.jam, roll: o.roll, T, s: c, r, k: (T.type === 'stone' ? 6000 : 26000) / g.length, c: (T.type === 'stone' ? 900 : 2200) / g.length, load: 0, grips: g.map(([q, v]) => Object.assign({ P: where(T, q, v), d: q - c, v, up: 0 }, at(W, where(T, q, v), {}))) }; stir(W, T); return W.hold;
}
const THROW = 310;
const FLING = 900;
const throwSpeed = m => Math.min(11, Math.sqrt(2 * THROW / m));
function toss(W, T, x, y, z, own = [0, 0, 0]) {
  const v = throwSpeed(T.mass);
  if (W.hold && W.hold.T === T) W.hold = null; stir(W, T); for (const i of T.n) { const n = W.N[i]; n.vx = x * v + own[0]; n.vy = y * v + own[1]; n.vz = z * v + own[2]; }
}
const byEnd = (W, T) => T.type !== 'stone' && T.mass > whole && !W.nails.some(n => n.A.T === T || n.B.T === T) && !W.stakes.some(n => n.A.T === T);
function liftable(W, T, s) {
  const near = s < T.L / 2, n = Math.max(4, Math.round(T.L / 0.1)); s = near ? Math.max(s, 0.4) : Math.min(s, T.L - 0.4); let far = -1;
  for (let i = 0; i <= n; i++) { const q = T.L * i / n, p = at(W, where(T, q, 0.5), {}), y = p.y - half(W, T); let on = onBank(p.x) && y - top(p.x) < 0.04; if (!on) for (const B of W.T) { if (B === T || p.x < B.box[0] - 0.05 || p.x > B.box[3] + 0.05 || p.z < B.box[2] - 0.05 || p.z > B.box[5] + 0.05) continue; if (Math.abs(B.box[4] - y) < 0.05) { on = true; break; } } if (on) far = Math.max(far, Math.abs(q - s)); }
  for (const J of W.jacks) if (J.A && J.A.T === T) far = Math.max(far, Math.abs(J.A.s - s)); if (far < 0.3) return true; const mid = Math.abs(T.L / 2 - s); return T.mass * G * Math.max(0, far - mid) / far < ARMS.end;
}
function carry(W, c, yaw, tilt, turns, roll = 0, fling = 0) {
  const H = W.hold; if (!H) return; H.roll = roll; H.fling = fling; if (H.free) { if (W.t - (H.inside || -9) > 0.1 && W.t > H.free) H.free = 0; } else if (H.way && W.t - (H.inside || -9) < 0.05) { if (!H.since) H.since = W.t; if (W.t - H.since > 0.25) { H.free = W.t; H.since = 0; } } else H.since = 0;
  const x = Math.cos(tilt) * Math.cos(yaw), y = Math.sin(tilt), z = Math.cos(tilt) * Math.sin(yaw), px = -Math.sin(yaw), pz = Math.cos(yaw);
  const sum = H.T.L && H.T.mass <= Math.min(whole, WHOLE) ? 1 : 0;
  H.way = sum && !W.nails.some(n => n.A.T === H.T || n.B.T === H.T) && !W.stakes.some(n => n.A.T === H.T) ? { x, y, z } : null;
  H.lift = byEnd(W, H.T) ? Math.min(ARMS.end, H.T.mass * G * 0.7) : 0;
  if (Array.isArray(turns) && turns.length === H.grips.length) { H.grips.forEach((g, i) => { at(W, g.P, P_); const x = turns[i][0] - P_.x, y = turns[i][1] - P_.y, z = turns[i][2] - P_.z, k = Math.min(1, 0.3 / (Math.hypot(x, y, z) || 1)); g.x = P_.x + x * k; g.y = P_.y + y * k; g.z = P_.z + z * k; g.up = Math.min(300, H.T.mass * G) / H.grips.length; }); return; }
  if (turns) { let x = 0, y = 0, z = 0; const k = 1 / H.grips.length; for (const g of H.grips) { at(W, g.P, P_); x += P_.x * k; y += P_.y * k; z += P_.z * k; g.x = P_.x; g.y = P_.y; g.z = P_.z; } for (const g of H.grips) { g.x += c.x - x; g.y += c.y - y; g.z += c.z - z; g.up = Math.min(300, H.T.mass * G) * k; } return; }
  for (const g of H.grips) { const e = H.T.wide ? (g.v - 0.5) * H.T.w : 0; const f = e && !H.way ? frame(W, H.T, Math.min(g.P.i, H.T.rows - 2)) : null; g.x = c.x + x * g.d + (f ? f.vx : px) * e; g.y = c.y + y * g.d + (f ? f.vy * e : 0); g.z = c.z + z * g.d + (f ? f.vz : pz) * e; g.up = (H.lift ? Math.min(H.lift, H.T.mass * G * 0.5) : H.T.mass * G) / H.grips.length * 0.9; }
}
const API = { JACK, pinsOf, SOFT, soft, high, upright, fastened, blank, finish, underAt, jackSpot, setJack, jackFoot, footing, pump, letDown, takeJack, G, DT, DEPTH, BANKS, LIPS, PLANK, POLE, STONE, NAIL, BOLT, POST, PERSON, ARMS, WORN, ground, top, onBank, world, timber, where, at, frame, half, span, topAt, rayAt, plumb, axis, faceOf, nailSpot, boltSpot, nail, joint, stakeSpot, stake, pullOut, drive, snap, cut, take, KIND, stands, stir, box, substep, advance, grab, toss, throwSpeed, carry, armLength, near, byEnd, liftable, WHOLE, set whole(kg) { whole = kg; }, get whole() { return whole; }, push, pushAt, spotAt, placeAt, MU, SLIDE, SLICK };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NAILS = API;
})(typeof window !== 'undefined' ? window : globalThis);
