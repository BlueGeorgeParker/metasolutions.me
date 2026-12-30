/* The pig: its body, the bones put into it, and how it moves.
   The body is assets/pig/pig.glb when that file is there (made by tools/prepare_pig.mjs); until then a stand-in shaped here.
   Either way it faces +z, stands on y = 0 and is about 1.5 m long, and the same bones go in. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t;
export const noise = (() => { const h = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  return (x, y = 0, z = 0) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), g = (i, j) => L(h(X, Y + i, Z + j), h(X + 1, Y + i, Z + j), a); return L(L(g(0, 0), g(1, 0), b), L(g(0, 1), g(1, 1), b), c); }; })();

/* where the joints are, in metres. MARKS fits the stand-in; the prepared pig brings its own in assets/pig/marks.json */
export const MARKS = { hip: [.50, -.42], chest: [.50, .16], neck: [.54, .38], head: [.60, .54], snout: [.50, .86], ear: [.10, .74, .56], legTop: .36, knee: .2, front: [.14, .2], back: [.14, -.48], reach: .15, tail: [.58, -.68], share: .22, lean: .05 };

/* ---------- the stand-in body: one smooth skin round a set of rounded shapes ---------- */
function standIn() {
  const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.hypot(a, b, d); return (k - 1) * Math.min(...r); };
  const cap = (x, y, z, a, b, r, s) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.min(1, Math.max(0, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - L(r, s, t); };
  const mix = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
  const F = (X, y, z) => { const x = Math.abs(X); let d = ell(x, y, z, [0, .5, -.16], [.235, .235, .5]); d = mix(d, ell(x, y, z, [0, .52, -.42], [.215, .225, .26]), .1); d = mix(d, ell(x, y, z, [0, .51, .2], [.215, .235, .28]), .12);
    d = mix(d, cap(x, y, z, [0, .54, .34], [0, .59, .52], .185, .15), .1); d = mix(d, ell(x, y, z, [0, .6, .57], [.135, .145, .16]), .06); d = mix(d, cap(x, y, z, [0, .56, .66], [0, .505, .84], .085, .062), .07); d = mix(d, ell(x, y, z, [.07, .5, .58], [.07, .08, .11]), .06);
    d = mix(d, cap(x, y, z, [0, .507, .845], [0, .503, .868], .066, .064), .012); d = Math.max(d, -(ell(x, y, z, [.024, .51, .935], [.013, .018, .03]))); d = Math.max(d, z - .905);
    d = mix(d, cap(x, y, z, [.13, .42, .2], [.135, .2, .21], .095, .05), .08); d = mix(d, cap(x, y, z, [.135, .2, .21], [.135, .05, .2], .046, .04), .03);
    d = mix(d, cap(x, y, z, [.12, .44, -.46], [.135, .24, -.52], .135, .06), .09); d = mix(d, cap(x, y, z, [.135, .24, -.52], [.135, .05, -.48], .05, .04), .03);
    for (const f of [.2, -.475]) d = mix(d, Math.max(ell(x, y, z, [.135, .03, f + .015], [.05, .055, .062]), -y), .015);
    { const ex = x - .125, ey = y - .72, ez = z - .6, a = .55, u = ex * Math.cos(a) + ey * Math.sin(a), v = -ex * Math.sin(a) + ey * Math.cos(a); d = mix(d, ell(u, v + .02, ez - .02 + v * .5, [.0, .03, .0], [.066, .105, .021]), .02); }
    return d + (noise(X * 26, y * 26, z * 26) - .5) * .004 + (noise(X * 9, y * 9 + 5, z * 9) - .5) * .008; };
  const s = .0135, lo = [-.31, -.02, -.78], n = [47, 66, 128], at = (i, j, k) => i + n[0] * (j + n[1] * k), V = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) V[at(i, j, k)] = F(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const pos = [], idx = [], id = new Int32Array(V.length).fill(-1);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { let c = 0, x = 0, y = 0, z = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a = [0, 0, 0]; a[(ax + 1) % 3] = u; a[(ax + 2) % 3] = v; const b = [...a]; b[ax] = 1; const p = V[at(i + a[0], j + a[1], k + a[2])], q = V[at(i + b[0], j + b[1], k + b[2])]; if (p < 0 === q < 0) continue; const t = p / (p - q); a[ax] = t; x += a[0]; y += a[1]; z += a[2]; c++; } if (c) { id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s); } }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let ax = 0; ax < 3; ax++) { const o = [i, j, k], u = [0, 0, 0], v = [0, 0, 0], w = [i, j, k]; w[ax]++; const p = V[at(...o)], q = V[at(...w)]; if (p < 0 === q < 0) continue; u[(ax + 1) % 3] = 1; v[(ax + 2) % 3] = 1; const a = id[at(i - u[0] - v[0], j - u[1] - v[1], k - u[2] - v[2])], b = id[at(i - v[0], j - v[1], k - v[2])], c = id[at(i, j, k)], d = id[at(i - u[0], j - u[1], k - u[2])]; p < 0 ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const col = [], c = new THREE.Color(), pink = new THREE.Color('#d9a08c'), dark = new THREE.Color('#6d4a3c'), red = new THREE.Color('#c97868'), mud = new THREE.Color('#4a3a2c');
  for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], m = noise(x * 5 + 3, y * 5, z * 5), f = noise(x * 60, y * 60, z * 60); c.copy(pink).lerp(red, .35 * S(.76, .9, z) + .3 * S(.66, .74, y) + .12 * f); c.lerp(dark, .5 * S(.58, .72, m)); c.lerp(mud, S(.34, .08, y + (m - .5) * .3) * .85); if (y < .05) c.lerp(new THREE.Color('#2a211b'), .7); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return { g, m: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .62, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color('#ffd9c4') }), marks: MARKS, eyes: true };
}

/* ---------- bones ---------- */
const NAMES = ['root', 'hip', 'chest', 'neck', 'head', 'earL', 'earR', 'tail', 'FL', 'FL2', 'FR', 'FR2', 'BL', 'BL2', 'BR', 'BR2'], B = Object.fromEntries(NAMES.map((n, i) => [n, i]));
function skeleton(M) {
  const at = { root: [0, 0, 0], hip: [0, ...M.hip], chest: [0, ...M.chest], neck: [0, ...M.neck], head: [0, ...M.head], earL: M.ear, earR: [-M.ear[0], M.ear[1], M.ear[2]], tail: [0, ...M.tail], ...Object.fromEntries([['FL', 1, M.front], ['FR', -1, M.front], ['BL', 1, M.back], ['BR', -1, M.back]].flatMap(([n, s, p]) => [[n, [s * p[0], M.legTop, p[1]]], [n + '2', [s * p[0], n[0] === 'B' && M.hock || M.knee, p[1]]]])) };
  const up = { hip: 'root', chest: 'hip', neck: 'chest', head: 'neck', earL: 'head', earR: 'head', tail: 'hip', FL: 'chest', FR: 'chest', BL: 'hip', BR: 'hip', FL2: 'FL', FR2: 'FR', BL2: 'BL', BR2: 'BR' };
  const b = NAMES.map(n => { const o = new THREE.Bone(); o.name = n; return o; }); NAMES.forEach((n, i) => { const p = up[n], a = at[n], q = p ? at[p] : [0, 0, 0]; b[i].position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); b[i].home = b[i].position.clone(); if (p) b[B[p]].add(b[i]); }); return b;
}
function weigh(g, M) {                                     // how much of each bone every bit of skin follows: soft bands along the body, soft columns down the legs
  const P = g.attributes.position, I = new Uint16Array(P.count * 4), W = new Float32Array(P.count * 4), mid = (M.hip[1] + M.chest[1]) / 2, r = M.reach;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = new Map(), add = (n, v) => v > .001 && w.set(n, (w.get(n) || 0) + v);
    const c = S(mid - .22, mid + .22, z), n = S(M.neck[1] - .13, M.neck[1] + .09, z), h = S(M.head[1] - .12, M.head[1] + .06, z);
    let leg = 0; if (z < M.neck[1] + .12) { const f = z > (M.front[1] + M.back[1]) / 2, p = f ? M.front : M.back, side = x > 0, d = Math.hypot(Math.abs(x) - p[0], (z - p[1]) * .8), name = (f ? 'F' : 'B') + (side ? 'L' : 'R'), bend = !f && M.hock || M.knee; leg = S(M.legTop + .1, M.legTop - .06, y) * Math.max(S(r * 1.35, r * .7, d), S(bend + .06, bend, y)) * S(p[0] * .4, p[0] * .68, Math.abs(x)); const k = S(bend + .05, bend - .05, y); add(B[name], leg * (1 - k)); add(B[name + '2'], leg * k); }
    const e = M.earOut ? S(...M.earOut, Math.abs(x)) * S(...M.earLow, y) * S(M.earBack, M.earBack + .05, z) : z > M.neck[1] ? S(.55, 1, (Math.abs(x) / M.ear[0])) * S(M.ear[1] - .035, M.ear[1] + .05, y) : 0, t = S(M.tail[1] + .03, M.tail[1] - .02, z) * S(M.tail[0] - .14, M.tail[0] - .06, y), k = 1 - leg;
    add(B.hip, k * (1 - c) * (1 - t)); add(B.tail, k * (1 - c) * t); add(B.chest, k * c * (1 - n)); add(B.neck, k * c * n * (1 - h)); add(B.head, k * c * n * h * (1 - e)); add(x > 0 ? B.earL : B.earR, k * c * n * h * e);
    const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, q) => a + q[1], 0) || 1; top.forEach(([b, v], j) => { I[i * 4 + j] = b; W[i * 4 + j] = v / sum; });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
}

let BODY = null;
export async function loadPig() {
  try {
    const marks = await fetch('assets/pig/marks.json').then(r => { if (!r.ok) throw 0; return r.json(); }), f = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/pig/pig.glb'); let m; f.scene.updateMatrixWorld(true); f.scene.traverse(o => { if (o.isMesh && !m) m = o; });
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld); if (g.attributes.position.normalized || !(g.attributes.position.array instanceof Float32Array)) throw Error('the pig must have plain positions'); BODY = { g, m: m.material, marks, eyes: false };
    for (const t of [BODY.m.map, BODY.m.normalMap]) if (t) t.anisotropy = 8;
  } catch (e) { BODY = standIn(); }
  weigh(BODY.g, BODY.marks); return BODY;
}

/* ---------- one pig ---------- */
const TINT = ['#ffffff', '#f3d9c9', '#e2d3c8', '#ffe9df', '#d8c3b4', '#ffdccf', '#efe6dc', '#dcc9bf'];
const SLOP = .22;                                           // the height of the slop above the ground
export class Pig {
  constructor(look = 0) {
    const M = this.M = BODY.marks, b = this.b = skeleton(M), m = BODY.m.clone(); m.color.multiply(new THREE.Color(TINT[look % TINT.length]));
    const mesh = this.mesh = new THREE.SkinnedMesh(BODY.g, m); mesh.add(b[0]); mesh.bind(new THREE.Skeleton(b)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    if (BODY.eyes) { const eye = new THREE.SphereGeometry(.0135, 16, 12), mat = new THREE.MeshPhysicalMaterial({ color: '#140c08', roughness: .08, clearcoat: 1 }); for (const s of [1, -1]) { const o = new THREE.Mesh(eye, mat); o.position.set(s * .098, .645 - M.head[0], .672 - M.head[1]); b[B.head].add(o); } }
    this.o = new THREE.Group(); this.o.add(mesh); this.size = 1 + (look * 37 % 10 - 5) * .012; this.o.scale.setScalar(this.size);
    this.step = Math.random() * 6; this.go = 0; this.t = Math.random() * 50; this.turn = 0; this.yaw = 0; this.flap = [0, 0]; this.dunk = 0; this.lastBob = 0; this.dip = 1;
    /* how far to bend so the snout ends in the slop, and how far off the trough to stand for it */
    let lo = .2, hi = 1.9; const v = new THREE.Vector3(); for (let i = 0; i < 14; i++) { this.dip = (lo + hi) / 2; this.go = 0; this.move(0, 0, 0, 1, 0); this.o.updateMatrixWorld(true); this.snout(v); if (v.y > SLOP) lo = this.dip; else hi = this.dip; } this.off = v.z;
  }
  /* speed in m/s, turn in radians a second, dunk 0 to 1 how far the head is down, shake how wildly it roots about, lift how high the trough is under the head */
  move(dt, speed, turn, dunk = 0, shake = 0) {
    const b = this.b, t = this.t += dt, k = 1 - Math.exp(-dt * 9), go = this.go = L(this.go, speed, k), n = Math.min(1, Math.abs(go) / 1.3), run = S(2.2, 4.2, Math.abs(go)); this.turn = L(this.turn, turn, 1 - Math.exp(-dt * 6)); const w = Math.max(n, Math.min(.5, Math.abs(this.turn) * .25));
    this.step += dt * (go >= 0 ? 1 : -1) * L(5.2, 10.5, S(.4, 4.2, Math.abs(go))) * Math.max(w, Math.abs(go) > .05 ? .5 : 0) / Math.max(.5, .8); const p = this.step, r = (i, x, y = 0, z = 0) => b[B[i]].rotation.set(x, y, z), d = S(0, 1, dunk), slow = 1 - d;
    const breath = Math.sin(t * 1.9) * .5 + .5, sniff = Math.max(0, Math.sin(t * .37 + 1)) ** 6, amp = L(.36, .62, run) * w;
    /* walking puts the feet down one after another; trotting pairs them across the body */
    for (const [leg, walk, trot] of [['BL', 0, 0], ['FL', 1.57, 3.14], ['BR', 3.14, 3.14], ['FR', 4.71, 0]]) { const a = p + L(walk, trot, run), front = leg[0] === 'F', swing = Math.sin(a), lift = Math.max(0, Math.cos(a)); r(leg, -swing * amp + (front ? d * .42 : d * -.06), 0, 0); r(leg + '2', (front ? 1 : 1) * lift * amp * 1.5 + (front ? -d * .2 : 0) + (front ? 0 : .02)); }
    const bob = Math.abs(Math.sin(p)) * .012 * w * (1 + run * 1.6), roll = Math.sin(p) * .03 * w; b[B.root].position.y = 0; b[B.hip].position.y = b[B.hip].home.y + bob;
    r('hip', d * this.M.lean + Math.sin(p * 2) * .012 * w, -this.turn * .05 + Math.sin(p) * .03 * w, roll); r('chest', Math.sin(p * 2 + 1) * .014 * w, this.turn * .08 - Math.sin(p) * .035 * w, -roll * 1.3); const fat = 1 + breath * .012; b[B.chest].scale.set(fat, fat, 1); b[B.neck].scale.set(1 / fat, 1 / fat, 1);
    const root = shake * d, nod = Math.sin(p * 2 + .6) * .045 * w; r('neck', nod + d * this.dip * this.M.share + slow * (sniff * .25 + Math.sin(t * .8) * .02), this.turn * .12 + Math.sin(t * .53) * .08 * (1 - w) * slow + root * Math.sin(t * 13) * .12, 0); r('head', nod * .6 + d * this.dip * (1 - this.M.share) + slow * (sniff * .25 + sniff * Math.sin(t * 17) * .025) + root * Math.sin(t * 19) * .1, this.turn * .1 + Math.sin(t * .53 - .5) * .1 * (1 - w) * slow + root * Math.sin(t * 15 + 1) * .2, Math.sin(t * .31) * .04 * slow + root * Math.sin(t * 11) * .16);
    const v = (bob - this.lastBob) / Math.max(dt, .004); this.lastBob = bob; for (let i = 0; i < 2; i++) { const want = v * .9 + Math.max(0, Math.sin(t * (.9 + i * .23) + i * 2) - .985) * 30 + root * Math.sin(t * 21 + i * 2) * .5; this.flap[i] = L(this.flap[i], want, 1 - Math.exp(-dt * 14)); } r('earL', this.flap[0] * .5, 0, -this.flap[0]); r('earR', this.flap[1] * .5, 0, this.flap[1]);
    r('tail', .1 * Math.sin(t * 3), Math.sin(t * (4 + 7 * d + 4 * w)) * (.25 + .3 * w + .5 * d), 0);
  }
  snout(v) { return this.b[B.head].localToWorld(v.set(0, this.M.snout[0] - this.M.head[0], this.M.snout[1] - this.M.head[1])); }
}
