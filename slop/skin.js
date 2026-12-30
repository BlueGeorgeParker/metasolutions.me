import * as THREE from 'three';
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const FOOT = .06;
export const NAMES = ['root', 'hip', 'chest', 'neck', 'head', 'earL', 'earR', 'tail', 'FL', 'FL2', 'FL3', 'FR', 'FR2', 'FR3', 'BL', 'BL2', 'BL3', 'BR', 'BR2', 'BR3'],
  B = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export function skeleton(M) {
  const at = { root: [0, 0, 0], hip: [0, ...M.hip], chest: [0, ...M.chest], neck: [0, ...M.neck], head: [0, ...M.head], earL: M.ear, earR: [-M.ear[0], M.ear[1], M.ear[2]], tail: [0, ...M.tail], ...Object.fromEntries([['FL', 1, M.front], ['FR', -1, M.front], ['BL', 1, M.back], ['BR', -1, M.back]].flatMap(([n, s, p]) => [[n, [s * p[0], M.legTop, p[1]]], [n + '2', [s * p[0], n[0] === 'B' && M.hock || M.knee, p[1]]], [n + '3', [s * p[0], FOOT, p[1]]]])) };
  const up = { hip: 'root', chest: 'hip', neck: 'chest', head: 'neck', earL: 'head', earR: 'head', tail: 'hip', FL: 'chest', FR: 'chest', BL: 'hip', BR: 'hip', FL2: 'FL', FR2: 'FR', BL2: 'BL', BR2: 'BR', FL3: 'FL2', FR3: 'FR2', BL3: 'BL2', BR3: 'BR2' };
  const b = NAMES.map(n => { const o = new THREE.Bone(); o.name = n; return o; }); NAMES.forEach((n, i) => { const p = up[n], a = at[n], q = p ? at[p] : [0, 0, 0]; b[i].position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); b[i].home = b[i].position.clone(); if (p) b[B[p]].add(b[i]); }); return b;
}
export function weigh(g, M) {
  const P = g.attributes.position, I = new Uint16Array(P.count * 4), W = new Float32Array(P.count * 4), mid = (M.hip[1] + M.chest[1]) / 2, r = M.reach;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = new Map(), add = (n, v) => v > .001 && w.set(n, (w.get(n) || 0) + v);
    const c = S(mid - .22, mid + .22, z), n = S(M.neck[1] - .13, M.neck[1] + .09, z), h = S(M.head[1] - .12, M.head[1] + .06, z);
    let leg = 0; if (z < M.neck[1] + .12) { const f = z > (M.front[1] + M.back[1]) / 2, p = f ? M.front : M.back, side = x > 0, d = Math.hypot(Math.abs(x) - p[0], (z - p[1]) * .8), name = (f ? 'F' : 'B') + (side ? 'L' : 'R'), bend = !f && M.hock || M.knee; leg = S(M.legTop + .1, M.legTop - .06, y) * Math.max(S(r * 1.35, r * .7, d), S(bend + .06, bend, y)) * S(p[0] * .4, p[0] * .68, Math.abs(x)); const k = S(bend + .05, bend - .05, y); const h = S(FOOT + .025, FOOT - .015, y); add(B[name], leg * (1 - k)); add(B[name + '2'], leg * k * (1 - h)); add(B[name + '3'], leg * k * h); }
    const e = M.earOut ? S(...M.earOut, Math.abs(x)) * S(...M.earLow, y) * S(M.earBack, M.earBack + .05, z) : z > M.neck[1] ? S(.55, 1, (Math.abs(x) / M.ear[0])) * S(M.ear[1] - .035, M.ear[1] + .05, y) : 0, t = S(M.tail[1] + .03, M.tail[1] - .02, z) * S(M.tail[0] - .14, M.tail[0] - .06, y), k = 1 - leg;
    add(B.hip, k * (1 - c) * (1 - t)); add(B.tail, k * (1 - c) * t); add(B.chest, k * c * (1 - n)); add(B.neck, k * c * n * (1 - h)); add(B.head, k * c * n * h * (1 - e)); add(x > 0 ? B.earL : B.earR, k * c * n * h * e);
    const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, q) => a + q[1], 0) || 1; top.forEach(([b, v], j) => { I[i * 4 + j] = b; W[i * 4 + j] = v / sum; });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
}
