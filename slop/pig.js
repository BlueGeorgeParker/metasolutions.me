import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { NAMES, B, skeleton, weigh } from './skin.js?v=fbba197a';
import { Legs } from './legs.js?v=fbba197a';
import { Body } from './body.js?v=fbba197a';
import { Stand } from './rest.js?v=fbba197a';
import { Dunk } from './dunk.js?v=fbba197a';
import { Posture } from './posture.js?v=fbba197a';
import { Emotes } from './emotes.js?v=fbba197a';
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t;
export const noise = (() => { const h = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  return (x, y = 0, z = 0) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), g = (i, j) => L(h(X, Y + i, Z + j), h(X + 1, Y + i, Z + j), a); return L(L(g(0, 0), g(1, 0), b), L(g(0, 1), g(1, 1), b), c); }; })();
export const MARKS = { hip: [.50, -.42], chest: [.50, .16], neck: [.54, .38], head: [.60, .54], snout: [.50, .86], ear: [.10, .74, .56], legTop: .36, knee: .2, front: [.14, .2], back: [.14, -.48], reach: .15, tail: [.58, -.68], share: .22, lean: .05 };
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
let BODY = null;
export async function loadPig() {
  try {
    const marks = await fetch('assets/pig/marks.json?v=fbba197a').then(r => { if (!r.ok) throw 0; return r.json(); }), f = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/pig/pig.glb?v=fbba197a'); let m; f.scene.updateMatrixWorld(true); f.scene.traverse(o => { if (o.isMesh && !m) m = o; });
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld); if (g.attributes.position.normalized || !(g.attributes.position.array instanceof Float32Array)) throw Error('the pig must have plain positions'); BODY = { g, m: m.material, marks, eyes: false };
    for (const t of [BODY.m.map, BODY.m.normalMap]) if (t) t.anisotropy = 8;
  } catch (e) { BODY = standIn(); }
  weigh(BODY.g, BODY.marks); return BODY;
}
const TINT = ['#ffffff', '#f3d9c9', '#e2d3c8', '#ffe9df', '#d8c3b4', '#ffdccf', '#efe6dc', '#dcc9bf'];
const DEEP = .15;
export class Pig {
  constructor(look = 0) {
    const M = this.M = BODY.marks, b = this.b = skeleton(M), m = BODY.m.clone(); m.color.multiply(new THREE.Color(TINT[look % TINT.length]));
    const mesh = this.mesh = new THREE.SkinnedMesh(BODY.g, m); mesh.add(b[0]); mesh.bind(new THREE.Skeleton(b)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    if (BODY.eyes) { const eye = new THREE.SphereGeometry(.0135, 16, 12), mat = new THREE.MeshPhysicalMaterial({ color: '#140c08', roughness: .08, clearcoat: 1 }); for (const s of [1, -1]) { const o = new THREE.Mesh(eye, mat); o.position.set(s * .098, .645 - M.head[0], .672 - M.head[1]); b[B.head].add(o); } }
    this.o = new THREE.Group(); this.o.add(mesh); this.size = 1 + (look * 37 % 10 - 5) * .012; this.o.scale.setScalar(this.size);
    this.c = { M, b, B, o: this.o, size: this.size, look, dt: 0, t: Math.random() * 50, speed: 0, go: 0, turnTo: 0, turn: 0, run: 0, w: 0, gallop: 0, wants: 0, leap: false, phase: Math.random(), dunk: 0, shake: 0, dip: 1, ground: null, act: '', stuck: 0, hold: { FL: 0, FR: 0, BL: 0, BR: 0 } };
    this.legs = new Legs(this.c); this.acts = [new Posture(this.c), new Emotes(this.c)]; this.parts = [new Body(this.c), new Stand(this.c), new Dunk(this.c), ...this.acts]; this.rot = NAMES.map(() => [0, 0, 0]); this.pos = NAMES.map(() => [0, 0, 0]);
    this.pose = { turn: (n, x, y = 0, z = 0) => { const r = this.rot[B[n]]; r[0] += x; r[1] += y; r[2] += z; }, shift: (n, x, y = 0, z = 0) => { const r = this.pos[B[n]]; r[0] += x; r[1] += y; r[2] += z; }, size: (n, x, y, z) => b[B[n]].scale.set(x, y, z) };
    let lo = .2, hi = 1.9; const v = new THREE.Vector3(), c = this.c, was = [c.t, c.phase]; for (let i = 0; i < 14; i++) { c.dip = (lo + hi) / 2; for (let k = 0; k < 3; k++) this.move(.4, 0, 0, 1, 0); this.o.updateMatrixWorld(true); this.snout(v); if (v.y > DEEP) lo = c.dip; else hi = c.dip; } this.off = v.z; for (let k = 0; k < 6; k++) this.move(.4, 0, 0, 0, 0); [c.t, c.phase] = was;
  }
  move(dt, speed, turn, dunk = 0, shake = 0, ground = null, act = '') {
    const c = this.c, b = this.b; c.dt = dt; c.t += dt; c.speed = speed; c.turnTo = turn; c.dunk = dunk; c.shake = shake; c.ground = ground; c.act = act; c.stuck = 0; for (const k in c.hold) c.hold[k] = 0;
    c.go = L(c.go, speed, 1 - Math.exp(-dt * 9)); c.turn = L(c.turn, turn, 1 - Math.exp(-dt * 6)); c.run = S(2.2, 4.2, Math.abs(c.go)); c.wants = c.go > (c.wants ? 2.7 : 3.2) ? 1 : 0; c.gallop = Math.min(1, Math.max(0, c.gallop + (c.wants ? dt : -dt) / .45)); c.w = Math.max(Math.min(1, Math.abs(c.go) / 1.3), Math.min(.5, Math.abs(c.turn) * .25));
    for (const r of this.rot) r[0] = r[1] = r[2] = 0; for (const r of this.pos) r[0] = r[1] = r[2] = 0;
    this.legs.clock(c); for (const p of this.parts) p.pose(c, this.pose);
    for (let i = 0; i < b.length; i++) { const r = this.rot[i], q = this.pos[i], h = b[i].home; b[i].rotation.set(r[0], r[1], r[2]); b[i].position.set(h.x + q[0], h.y + q[1], h.z + q[2]); }
    for (const a of this.acts) if (a.lower) a.lower(c);
    this.o.updateMatrixWorld(true); this.legs.place(c); for (const a of this.acts) a.place(c); this.legs.take(c);
  }
  snout(v) { return this.b[B.head].localToWorld(v.set(0, this.M.snout[0] - this.M.head[0], this.M.snout[1] - this.M.head[1])); }
}
