import * as THREE from 'three';
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t;
const FOOT = .06,
  BEND = { wrist: .05, hock: .05, foot: .024 },
  SHOULDER = .34, HAM = .30, BELLY = .12,
  EAR = [-.018, .03], TAIL = [-.03, .02],
  SMOOTH = 6;
export const NAMES = ['root', 'hip', 'chest', 'neck', 'head', 'earL', 'earR', 'tail', 'FL', 'FL2', 'FL3', 'FR', 'FR2', 'FR3', 'BL', 'BL2', 'BL3', 'BR', 'BR2', 'BR3'],
  B = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const joints = (M, front) => { const [x, z] = front ? M.front : M.back, two = front ? M.wrist : M.hockAt, three = front ? M.footF : M.footB; return [[x, M.legTop, z], two || [x, !front && M.hock || M.knee, z], three || [x, FOOT, z]]; };
const other = M => M.earR || [-M.ear[0], M.ear[1], M.ear[2]];
export function skeleton(M) {
  const at = { root: [0, 0, 0], hip: [0, ...M.hip], chest: [0, ...M.chest], neck: [0, ...M.neck], head: [0, ...M.head], earL: M.ear, earR: other(M), tail: [0, ...M.tail] };
  for (const n of ['FL', 'FR', 'BL', 'BR']) joints(M, n[0] === 'F').forEach((p, i) => { at[n + (i ? i + 1 : '')] = [n[1] === 'L' ? p[0] : -p[0], p[1], p[2]]; });
  const up = { hip: 'root', chest: 'hip', neck: 'chest', head: 'neck', earL: 'head', earR: 'head', tail: 'hip', FL: 'chest', FR: 'chest', BL: 'hip', BR: 'hip', FL2: 'FL', FR2: 'FR', BL2: 'BL', BR2: 'BR', FL3: 'FL2', FR3: 'FR2', BL3: 'BL2', BR3: 'BR2' };
  const b = NAMES.map(n => { const o = new THREE.Bone(); o.name = n; return o; }); NAMES.forEach((n, i) => { const p = up[n], a = at[n], q = p ? at[p] : [0, 0, 0]; b[i].position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); b[i].home = b[i].position.clone(); if (p) b[B[p]].add(b[i]); }); return b;
}
function net(g) {
  const P = g.attributes.position, T = g.index.array, knot = new Int32Array(P.count), seen = new Map(), xyz = []; let n = 0;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = (Math.round(x * 5e4) + 65536) * 17179869184 + (Math.round(y * 5e4) + 65536) * 131072 + Math.round(z * 5e4) + 65536; let j = seen.get(k); if (j === undefined) { seen.set(k, j = n++); xyz.push(x, y, z); } knot[i] = j; }
  const from = new Int32Array(n + 1), e = (f) => { for (let t = 0; t < T.length; t += 3) { const a = knot[T[t]], b = knot[T[t + 1]], c = knot[T[t + 2]]; f(a, b); f(b, c); f(c, a); } };
  e(a => from[a + 1]++); for (let i = 0; i < n; i++) from[i + 1] += from[i]; const to = new Int32Array(from[n]), far = new Float32Array(from[n]), next = from.slice();
  e((a, b) => { const k = next[a]++; to[k] = b; far[k] = Math.hypot(xyz[a * 3] - xyz[b * 3], xyz[a * 3 + 1] - xyz[b * 3 + 1], xyz[a * 3 + 2] - xyz[b * 3 + 2]); });
  return { n, knot, xyz, from, to, far };
}
function piece({ n, xyz, from, to }, seed, inside) {
  const on = new Uint8Array(n), todo = [], ok = (f, i) => f(xyz[i * 3], xyz[i * 3 + 1], xyz[i * 3 + 2]); for (let i = 0; i < n; i++) if (ok(seed, i)) { on[i] = 1; todo.push(i); }
  while (todo.length) { const i = todo.pop(); for (let k = from[i]; k < from[i + 1]; k++) { const j = to[k]; if (!on[j] && ok(inside, j)) { on[j] = 1; todo.push(j); } } } return on;
}
function walk({ n, from, to, far }, on, most, within = false) {
  const d = new Float32Array(n).fill(most), q = [], wait = new Uint8Array(n), start = within ? 0 : 1; for (let i = 0; i < n; i++) if (on[i] === start) { d[i] = 0; for (let k = from[i]; k < from[i + 1]; k++) if (on[to[k]] !== start) { q.push(i); break; } }
  for (let h = 0; h < q.length; h++) { const i = q[h]; wait[i] = 0; for (let k = from[i]; k < from[i + 1]; k++) { const j = to[k], v = d[i] + far[k]; if (v < d[j] - 1e-6) { d[j] = v; if (!wait[j]) { wait[j] = 1; q.push(j); } } } } return d;
}
export function weigh(g, M) {
  const N = net(g), { n, xyz, from, to, far, knot } = N, K = NAMES.length, F = 6, mid = (M.front[1] + M.back[1]) / 2; let hold = new Float32Array(n * F);
  const legs = ['FL', 'FR', 'BL', 'BR'].map(name => ({ front: name[0] === 'F', s: name[1] === 'L' ? 1 : -1, J: joints(M, name[0] === 'F'), bone: B[name] }));
  legs.forEach(({ front, s, J }, f) => {
    const free = (front ? M.freeF : M.freeB) || M.legTop - .12, d = walk(N, piece(N, (x, y, z) => y < J[2][1] && x * s > 0 && z > mid === front, (x, y, z) => y < free && x * s > 0 && z > mid === front), .4), top = J[0];
    for (let i = 0; i < n; i++) if (d[i] < .4) { const x = xyz[i * 3] * s, y = xyz[i * 3 + 1], z = xyz[i * 3 + 2], outer = S(.04, .16, x) * S(top[1] - .085, top[1] + .055, y) * (front ? S(top[2] - .2, top[2] - .08, z) : S(top[2] + .27, top[2] + .07, z)); hold[i * F + f] = 1 - S(0, L(BELLY, front ? SHOULDER : HAM, outer), d[i]); }
  });
  for (const [ex, ey, ez] of [M.ear, other(M)]) { const s = Math.sign(ex), root = (x, y, z) => (x - ex) * s + .5 * (y - ey) + .3 * (z - ez), on = piece(N, (x, y, z) => root(x, y, z) > .02 && y > ey - .1 && z > M.neck[1], (x, y, z) => root(x, y, z) > 0 && y > ey - .16 && z > M.neck[1]), out = walk(N, on, .06), deep = walk(N, on, .06, true); for (let i = 0; i < n; i++) hold[i * F + 4] += S(...EAR, deep[i] - out[i]); }
  { const [y0, z0] = M.tail, on = piece(N, (x, y, z) => z < z0 - .045 && y > y0 - .035 && Math.abs(x) < .06, (x, y, z) => z < z0 - .025 && y > y0 - .048 && Math.abs(x) < .06), out = walk(N, on, .05), deep = walk(N, on, .05, true); for (let i = 0; i < n; i++) hold[i * F + 5] = S(...TAIL, deep[i] - out[i]); }
  { let next = new Float32Array(n * F); const near = far.map(d => 1 / (d + .003)), a = new Float64Array(F); for (let r = 0; r < SMOOTH; r++) { for (let i = 0; i < n; i++) { let sum = 0; a.fill(0); for (let k = from[i]; k < from[i + 1]; k++) { const v = near[k], q = to[k] * F; sum += v; for (let f = 0; f < F; f++) a[f] += hold[q + f] * v; } for (let f = 0; f < F; f++) next[i * F + f] = hold[i * F + f] * .4 + a[f] / sum * .6; } [hold, next] = [next, hold]; } }
  const I4 = new Uint16Array(n * 4), W4 = new Float32Array(n * 4), w = new Float64Array(K);
  for (let i = 0; i < n; i++) {
    const x = xyz[i * 3], y = xyz[i * 3 + 1], z = xyz[i * 3 + 2], h = i * F; let left = 1; w.fill(0);
    for (let f = 0; f < 4; f++) { const v = hold[h + f]; if (v < .001) continue; const { front, J: [, two, three], bone } = legs[f], b = front ? BEND.wrist : BEND.hock, k = S(two[1] + b, two[1] - b, front ? y : y + .5 * (z - two[2])), t = S(three[1] + BEND.foot, three[1] - BEND.foot, y); w[bone] = v * (1 - k); w[bone + 1] = v * k * (1 - t); w[bone + 2] = v * k * t; left -= v; }
    left = Math.max(0, left); const t = hold[h + 5], e = hold[h + 4], high = S(.4, .85, y), c = S(M.chest[1] - .24, M.chest[1] + .22, z), nk = S(M.neck[1] - L(.10, .32, high), M.neck[1] + .12, z), hd = S(M.head[1] - L(.09, .17, high), M.head[1] + .06, z);
    w[B.tail] = left * t; left *= 1 - t; w[B.hip] = left * (1 - c); left *= c; w[B.chest] = left * (1 - nk); left *= nk; w[B.neck] = left * (1 - hd); left *= hd; w[B.head] = left * (1 - e); w[x > 0 ? B.earL : B.earR] = left * e;
    let sum = 0; for (let j = 0; j < 4; j++) { let best = 0, v = 1e-3; for (let b = 1; b < K; b++) if (w[b] > v) v = w[best = b]; if (!best) break; w[best] = 0; I4[i * 4 + j] = best; W4[i * 4 + j] = v; sum += v; } for (let j = 0; j < 4; j++) W4[i * 4 + j] /= sum || 1;
  }
  const I = new Uint16Array(knot.length * 4), W = new Float32Array(knot.length * 4); for (let i = 0; i < knot.length; i++) for (let j = 0; j < 4; j++) { I[i * 4 + j] = I4[knot[i] * 4 + j]; W[i * 4 + j] = W4[knot[i] * 4 + j]; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
}
