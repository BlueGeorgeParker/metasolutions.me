
(function (root) {
'use strict';
const R = root.RAPIER || require('./vendor/rapier.js');
const DT = 1 / 60, G = 15, ROOM = { x: 13, z: 10, h: 10 }, DOOR = { z: 3, w: 1.9, h: 7.5, hall: 6 };
const YOU = { r: 0.34, half: 0.46, eye: 0.62, mass: 60, walk: 4.6, run: 7.4, jump: 6.6, reach: 7, drag: 3300, lift: 1500, step: 1500 };
const JOIN = { string: { limit: 1100, k: 9000, c: 260, turn: 60 }, tape: { limit: 1300, peel: 420, k: 12000, c: 320, turn: 900 }, pin: { limit: 260 }, line: { over: 0.4 } };


const V = (x = 0, y = 0, z = 0) => ({ x, y, z }), add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k), sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z), mul = (a, k) => V(a.x * k, a.y * k, a.z * k), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len = a => Math.hypot(a.x, a.y, a.z), cross = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x), unit = a => mul(a, 1 / (len(a) || 1)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const Q0 = { x: 0, y: 0, z: 0, w: 1 }, axisQ = (a, t) => { const s = Math.sin(t / 2); return { x: a.x * s, y: a.y * s, z: a.z * s, w: Math.cos(t / 2) }; }, qmul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z }), conj = q => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w }), qnorm = q => { const l = Math.hypot(q.x, q.y, q.z, q.w); return { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l }; };
const rot = (q, v) => { const u = V(q.x, q.y, q.z), t = mul(cross(u, v), 2); return add(add(v, t, q.w), cross(u, t)); }, angle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w)));
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1), yawQ = t => axisQ(Y, t), facing = (yaw, pitch) => V(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));


const HOUSE = 1, FURN = 2, PIECE = 4, CORE = 8, STICK = 16, CLOTH = 32, ACTOR = 64, ALL = 127, groups = (is, with_) => ((is << 16) | with_) >>> 0;
const GRP = { house: groups(HOUSE, ALL), furn: groups(FURN, ALL), hard: groups(PIECE, ALL), soft: groups(PIECE, ALL & ~STICK), core: groups(CORE, STICK), stick: groups(STICK, ALL), cloth: groups(CLOTH, ALL & ~CLOTH), actor: groups(ACTOR, ALL), look: groups(ACTOR, HOUSE | FURN | PIECE | STICK | CLOTH) };


const KIND = {
  cushion: { name: 'couch cushion', h: [1.2, 0.3, 1.2], m: 16, fr: 0.95, shell: 0.1 }, backrest: { name: 'back cushion', h: [1.2, 0.95, 0.3], m: 12, fr: 0.95, shell: 0.1 }, pillow: { name: 'pillow', h: [0.9, 0.22, 0.6], m: 3, fr: 0.95, shell: 0.12 },
  book: { name: 'book', h: [0.5, 0.11, 0.38], m: 8, fr: 0.7 }, bigbook: { name: 'big book', h: [0.62, 0.17, 0.47], m: 15, fr: 0.7 },
  broom: { name: 'broomstick', stick: [2.8, 0.065], m: 5, fr: 0.75 }, rod: { name: 'curtain rod', stick: [1.9, 0.06], m: 3.5, fr: 0.75 }, dowel: { name: 'short stick', stick: [1.15, 0.06], m: 2, fr: 0.75 },
  board: { name: 'shelf board', h: [1.8, 0.05, 0.5], m: 8, fr: 0.75 }, card: { name: 'cardboard sheet', h: [1.2, 0.04, 1.0], m: 1.6, fr: 0.75 }, box: { name: 'cardboard box', h: [0.8, 0.8, 0.8], m: 5, fr: 0.75 },
  boot: { name: 'boot', m: 20, fr: 0.9, socket: 1.02, parts: [[0, 0.09, 0, 0.4, 0.09, 0.4], [0, 0.2, 0.55, 0.36, 0.2, 0.42], [0.26, 0.64, 0, 0.14, 0.5, 0.4], [-0.26, 0.64, 0, 0.14, 0.5, 0.4], [0, 0.64, 0.26, 0.13, 0.5, 0.14], [0, 0.64, -0.26, 0.13, 0.5, 0.14]], h: [0.4, 0.57, 0.68], mid: [0, 0.57, 0.285] },
  pot: { name: 'plant pot', m: 30, fr: 0.9, socket: 0.72, parts: [[0, 0.09, 0, 0.5, 0.09, 0.5], [0.31, 0.48, 0, 0.19, 0.38, 0.5], [-0.31, 0.48, 0, 0.19, 0.38, 0.5], [0, 0.48, 0.31, 0.13, 0.38, 0.19], [0, 0.48, -0.31, 0.13, 0.38, 0.19]], h: [0.5, 0.43, 0.5], mid: [0, 0.43, 0] },
  jar: { name: 'candy jar', h: [0.3, 0.38, 0.3], m: 7, fr: 0.9 }, fold: { name: 'blanket', h: [0.75, 0.16, 0.55], m: 6, fr: 0.9, blanket: true },

  couch: { name: 'couch', furn: true, m: 420, parts: [[0, 0.6, 0, 4.2, 0.6, 1.9], [-3.94, 1.85, 0, 0.26, 0.65, 1.9], [3.94, 1.85, 0, 0.26, 0.65, 1.9], [0, 2.35, -1.6, 3.68, 1.15, 0.3]] },
  armchair: { name: 'armchair', furn: true, m: 170, parts: [[0, 0.6, 0, 1.75, 0.6, 1.7], [-1.5, 1.8, 0, 0.25, 0.6, 1.7], [1.5, 1.8, 0, 0.25, 0.6, 1.7], [0, 2.3, -1.42, 1.25, 1.1, 0.28]] },
  table: { name: 'table', furn: true, m: 75, parts: [[0, 2.1, 0, 2.5, 0.09, 1.4], [-2.3, 1.0, -1.2, 0.12, 1.0, 0.12], [2.3, 1.0, -1.2, 0.12, 1.0, 0.12], [-2.3, 1.0, 1.2, 0.12, 1.0, 0.12], [2.3, 1.0, 1.2, 0.12, 1.0, 0.12]] },
  shelf: { name: 'bookshelf', furn: true, m: 260, parts: [[-1.85, 3.2, 0, 0.07, 3.2, 0.65], [1.85, 3.2, 0, 0.07, 3.2, 0.65], [0, 3.2, -0.61, 1.78, 3.2, 0.04], ...[0.1, 1.7, 3.2, 4.7, 6.3].map(y => [0, y, 0.04, 1.78, 0.07, 0.61])] }
};
const BLANKET = { n: 17, size: 5.2, m: 6, r: 0.05, extra: 1 };
const shapeOf = K => K.stick ? new R.Cylinder(K.stick[0], K.stick[1]) : new R.Cuboid(...K.h), halves = K => K.stick ? [K.stick[1], K.stick[0], K.stick[1]] : K.h;
const reachAlong = (K, q, n) => { const l = rot(conj(q), n); if (K.stick) return Math.abs(l.y) * K.stick[0] + K.stick[1] * Math.sqrt(Math.max(0, 1 - l.y * l.y)); return Math.abs(l.x) * K.h[0] + Math.abs(l.y) * K.h[1] + Math.abs(l.z) * K.h[2]; };


function create(o = {}) {
  const w = new R.World(V(0, -G, 0)); w.timestep = DT; const S = { w, t: 0, P: [], C: [], J: [], byCol: new Map(), ids: 1, order: 1, events: [], players: [], coins: [], darts: [] };
  const house = S.house = w.createRigidBody(R.RigidBodyDesc.fixed()); S.house.piece = null;
  const wall = (x, y, z, a, b, c) => w.createCollider(R.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setFriction(0.8).setCollisionGroups(GRP.house), house), H = ROOM.h / 2, D = DOOR;
  wall(0, -1, 0, 30, 1, 30); wall(0, ROOM.h + 1, 0, 30, 1, 30); wall(ROOM.x + 1, H, 0, 1, H, 14); wall(0, H, ROOM.z + 1, 20, H, 1); wall(0, H, -ROOM.z - 1, 20, H, 1);
  const lo = D.z - D.w, hi = D.z + D.w; wall(-ROOM.x - 0.3, H, (-ROOM.z + lo) / 2, 0.3, H, (lo + ROOM.z) / 2); wall(-ROOM.x - 0.3, H, (ROOM.z + hi) / 2, 0.3, H, (ROOM.z - hi) / 2); wall(-ROOM.x - 0.3, (D.h + ROOM.h) / 2, D.z, 0.3, (ROOM.h - D.h) / 2, D.w);
  wall(-ROOM.x - D.hall / 2 - 0.6, H, lo - 0.3, D.hall / 2, H, 0.3); wall(-ROOM.x - D.hall / 2 - 0.6, H, hi + 0.3, D.hall / 2, H, 0.3); wall(-ROOM.x - D.hall - 1.2, H, D.z, 0.3, H, 4);
  if (!o.empty) furnish(S); return S;
}
function put(S, kind, p, q = Q0, o = {}) {
  const K = KIND[kind], body = S.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setAngularDamping(K.stick ? 0.8 : 0.3).setLinearDamping(0.05)), T = { id: o.id || S.ids++, kind, K, body, cols: [], order: 0, placed: false, bonds: 0 }; S.ids = Math.max(S.ids, T.id + 1);
  const col = (d, g, m, fr = K.fr || 0.3) => { const c = S.w.createCollider(d.setMass(m).setFriction(fr).setCollisionGroups(g), body); if (K.furn) c.setFrictionCombineRule(R.CoefficientCombineRule.Min); T.cols.push(c); S.byCol.set(c.handle, T); };
  if (K.parts) { const vol = K.parts.reduce((s, b) => s + b[3] * b[4] * b[5], 0); for (const b of K.parts) col(R.ColliderDesc.cuboid(b[3], b[4], b[5]).setTranslation(b[0], b[1], b[2]), K.furn ? GRP.furn : GRP.hard, K.m * b[3] * b[4] * b[5] / vol, K.furn ? 0.3 : K.fr); if (K.furn) for (const c of T.cols) c.setFriction(0.3); }
  else if (K.stick) col(R.ColliderDesc.cylinder(...K.stick), GRP.stick, K.m); else { col(R.ColliderDesc.cuboid(...K.h), K.shell ? GRP.soft : GRP.hard, K.m); if (K.shell) col(R.ColliderDesc.cuboid(...K.h.map(a => a - K.shell)), GRP.core, 0.001); }
  if (K.furn) body.setAdditionalSolverIterations(2); S.P.push(T); return T;
}
function remove(S, T) { unbind(S, T); ungripAll(S, T); for (const c of T.cols) S.byCol.delete(c.handle); S.w.removeRigidBody(T.body); S.P.splice(S.P.indexOf(T), 1); }
function furnish(S) {
  const flat = axisQ(X, Math.PI / 2), P = (k, x, y, z, yaw = 0, q = Q0) => put(S, k, V(x, y, z), qmul(yawQ(yaw), q)), e = 0.004;
  P('couch', 2, e, -7.9); for (const i of [-1, 0, 1]) { P('cushion', 2 + i * 2.43, 1.5 + e, -7.98 + 0.35); P('backrest', 2 + i * 2.43, 2.75 + 3 * e, -8.72 + 0.12); }
  P('armchair', 9.4, e, -4.3, -0.9); { const c = V(0, 1.5 + e, 0.13), q = yawQ(-0.9), at = add(V(9.4, 0, -4.3), rot(q, c)); put(S, 'cushion', at, q); }
  P('table', -4.5, e, -2.5, 0.12); P('shelf', 12.25, e, 3.2, -Math.PI / 2);
  const onShelf = (k, a, y) => { const h = KIND[k].h; P(k, 12.2, y + 0.07 + h[1] + e, 3.2 + a, -Math.PI / 2); };
  for (const [y, n] of [[0.1, 3], [1.7, 3], [3.2, 2]]) for (let i = 0; i < n; i++) for (const a of [-1.1, 0.05, 1.15]) { const k = y < 1 ? 'bigbook' : 'book', h = KIND[k].h[1]; onShelf(k, a * (y < 1 ? 1 : 0.95), y + i * (2 * h + 0.004)); }
  for (let i = 0; i < 3; i++) P('pillow', 0.2 + i * 2.1, 1.85 + 0.22 + 2 * e, -7.2, 0.2 * i); P('pillow', -8, 0.22 + e, 5.5, 0.6); P('pillow', -7.6, 0.66 + 2 * e, 5.4, -0.2); P('pillow', -9.6, 0.22 + e, 4.2, 1.2);
  for (let i = 0; i < 3; i++) P('broom', -11.5 + i * 0.3, 0.07, -5.5, 0, flat); for (let i = 0; i < 4; i++) P('rod', -9.8 + i * 0.3, 0.07, -6.4, 0, flat); for (let i = 0; i < 5; i++) P('dowel', -8 + i * 0.3, 0.07, -7, 0, flat);
  for (let i = 0; i < 4; i++) P('board', 8.6, 0.05 + e + i * 0.104, 7.6, 0.05 * i); for (let i = 0; i < 3; i++) P('card', 4.6, 0.04 + e + i * 0.084, 7.9, 0.1 * i); P('box', 1.6, 0.8 + e, 8.6, 0.1); P('box', -0.3, 0.8 + e, 8.8, -0.1);
  P('boot', -2.6, e, 8.9, Math.PI); P('boot', -3.7, e, 8.8, Math.PI + 0.2); P('pot', -11.8, e, -9); P('pot', -11.8, e, 8.6); P('fold', -5.6, 2.35 + e, -2.6, 0.1); P('fold', -3.4, 2.35 + e, -2.4, 0.3); P('fold', -3.4, 2.67 + 2 * e, -2.4, 0.2); S.jar = P('jar', 1, 0.38 + e, 2); S.jar.candy = 40;
}


function spread(S, c, yaw, o = {}) {
  const n = BLANKET.n, d = BLANKET.size / (n - 1), q = yawQ(yaw), dx = rot(q, V(d)), dz = rot(q, V(0, 0, d)), at = add(add(c, dx, -(n - 1) / 2), dz, -(n - 1) / 2);
  const M = new R.SoftBodyMaterial(); M.edgeSoftness = { naturalFrequency: 30, dampingRatio: 1 }; M.bendSoftness = { naturalFrequency: 1.2, dampingRatio: 1 };
  const desc = R.SoftBodyDesc.cloth(at, dx, dz, n, n).setMass(BLANKET.m).setMaterial(M).setParticleRadius(BLANKET.r).setLinearDamping(0.6).setAdditionalPgsIterations(BLANKET.extra).setSurfaceCollider(R.ColliderDesc.ball(BLANKET.r).setFriction(0.9).setCollisionGroups(GRP.cloth));
  const soft = S.w.createSoftBody(desc), C = { id: o.id || S.ids++, kind: 'cloth', soft, order: S.order++, placed: true, pins: [], hue: o.hue || 0, held: null, still: 0, near: null }; S.ids = Math.max(S.ids, C.id + 1); C.col = soft.meshCollider(0); if (C.col) S.byCol.set(C.col.handle, C); if (o.at) drape(C, o.at); S.C.push(C); return C;
}
function drape(C, at) { for (let i = 0; i < at.length / 3; i++) { C.soft.setParticlePosition(i, V(at[3 * i], at[3 * i + 1], at[3 * i + 2])); C.soft.setParticleVelocity(i, V()); } }
function unspread(S, C) { if (C.col) S.byCol.delete(C.col.handle); for (const p of S.players) if (p.tug && p.tug.C === C) p.tug = null; S.w.removeSoftBody(C.soft); S.C.splice(S.C.indexOf(C), 1); }
function nearest(C, p) { const a = C.soft.particlePositions(); let b = 0, d = 1e9; for (let i = 0; i < a.length / 3; i++) { const e = (a[3 * i] - p.x) ** 2 + (a[3 * i + 1] - p.y) ** 2 + (a[3 * i + 2] - p.z) ** 2; if (e < d) { d = e; b = i; } } return { i: b, d: Math.sqrt(d) }; }
function links(C) {
  if (C.near) return C.near; const e = C.soft.edges(), n = C.near = Array.from({ length: C.soft.numParticles() }, () => []); for (let i = 0; i < e.length / 2; i++) if (!C.soft.isEdgeBend(i)) { n[e[2 * i]].push([i, e[2 * i + 1]]); n[e[2 * i + 1]].push([i, e[2 * i]]); } return n;
}
function pull(C, i) { const p = C.soft.particlePosition(i); let f = V(); for (const [e, j] of links(C)[i]) { const L = C.soft.edgeRestLength(e), d = sub(C.soft.particlePosition(j), p), l = len(d); if (l > L) f = add(f, d, C.soft.edgeImpulse(e) / DT / l * -1); } return len(f); }
function pin(S, C, p) {
  const { i, d } = nearest(C, p); if (C.pins.some(q => q.i === i)) return null; const at = C.soft.particlePosition(i); let best = null; S.w.intersectionsWithShape(at, Q0, new R.Ball(0.3), c => { const T = S.byCol.get(c.handle); if (T && T.kind !== 'cloth') { best = T; return false; } return true; }, undefined, groups(ACTOR, FURN | PIECE | STICK)); if (!best || d > 0.6) return null;
  C.soft.attachParticle(i, best.body); const q = { i, T: best, hard: 0 }; C.pins.push(q); C.order = Math.max(C.order, S.order++); return q;
}
function unpin(C, q) { C.soft.detachParticle(q.i); C.pins.splice(C.pins.indexOf(q), 1); }


const motor = (S, j, axis, k, c) => R.SphericalImpulseJoint.prototype.configureMotor.call(j, axis, 0, 0, k, c), force = (j, axis) => R.SphericalImpulseJoint.prototype.configureMotorModel.call(j, axis, R.MotorModel.ForceBased);
const localTo = (b, p) => rot(conj(b.rotation()), sub(p, b.translation())), worldOf = (b, l) => add(b.translation(), rot(b.rotation(), l));
function bind(S, type, A, B, pa, pb = pa) {
  const a = A.body, b = B ? B.body : S.house, la = localTo(a, pa), lb = localTo(b, pb), q = qmul(conj(b.rotation()), a.rotation()), J = { id: S.ids++, type, A, B, la, lb, q, peel: 0, order: S.order++, hard: 0 };
  if (type === 'line') { J.L = Math.max(0.2, len(sub(pa, pb)) * 0.992); J.joint = S.w.createImpulseJoint(R.JointData.rope(J.L, la, lb), a, b, true); }
  else { const T = JOIN[type]; J.joint = S.w.createImpulseJoint(R.JointData.generic(la, lb, X, 0), a, b, true); J.joint.setFrameX1(Q0); J.joint.setFrameX2(q); for (const x of [0, 1, 2]) { force(J.joint, x); motor(S, J.joint, x, T.k, T.c); } for (const x of [3, 4, 5]) { force(J.joint, x); motor(S, J.joint, x, T.turn, T.turn * 0.08); } }
  A.bonds++; if (B) B.bonds++; S.J.push(J); return J;
}
function unbindOne(S, J) { if (J.joint.isValid()) S.w.removeImpulseJoint(J.joint, true); J.A.bonds--; if (J.B) J.B.bonds--; S.J.splice(S.J.indexOf(J), 1); }
function unbind(S, T) { for (const J of S.J.slice()) if (J.A === T || J.B === T) unbindOne(S, J); for (const C of S.C) for (const q of C.pins.slice()) if (q.T === T) unpin(C, q); }
const ends = (S, J) => [worldOf(J.A.body, J.la), worldOf(J.B ? J.B.body : S.house, J.lb)];
function strain(S) {
  for (const J of S.J.slice()) { const [a, b] = ends(S, J), d = len(sub(a, b)); if (J.type === 'line') { J.tight = d > J.L * 0.985; if (d > J.L + JOIN.line.over) { S.events.push({ t: 'snap', p: a }); unbindOne(S, J); } continue; }
    const T = JOIN[J.type], f = J.f = d * T.k; J.hard = f > T.limit ? J.hard + 1 : 0; if (T.peel && f > T.peel) { if (!J.peel) S.events.push({ t: 'peel', p: a }); J.peel += (f - T.peel) / T.peel * DT / 6; } if (J.hard > 4 || J.peel > 1) { S.events.push({ t: J.type === 'tape' ? 'rip' : 'snap', p: a }); unbindOne(S, J); } }
  for (const C of S.C) for (const q of C.pins.slice()) { q.f = pull(C, q.i); q.hard = q.f > JOIN.pin.limit ? q.hard + q.f / JOIN.pin.limit : Math.max(0, q.hard - 0.25); if (q.hard > 6) { S.events.push({ t: 'ping', p: C.soft.particlePosition(q.i) }); unpin(C, q); } }
}


const SOFT = { k: 2200, c: 40, mu: 1.0, gap: 0.2, hold: 14000, turn: 2500 };
function grip(S) {
  const soft = S.P.filter(T => T.K.shell && T.body.isEnabled()); for (const A of S.P) { if (!A.K.stick || !A.body.isEnabled()) continue; const [L, r] = A.K.stick, a = A.body, pa = a.translation(); let ax = null;
    for (const B of soft) { const b = B.body, pb = b.translation(), h = B.K.h, sh = B.K.shell, far = L + r + Math.hypot(...h), old = A.grip && A.grip.get(B.id); if (!old && (pa.x - pb.x) ** 2 + (pa.y - pb.y) ** 2 + (pa.z - pb.z) ** 2 > far * far) continue; if (a.isSleeping() && b.isSleeping()) continue; ax = ax || rot(a.rotation(), Y);
      const qb = b.rotation(), iq = conj(qb), n = Math.max(2, Math.round(2 * L / SOFT.gap)), l0 = rot(iq, sub(pa, pb)), la = rot(iq, ax), va = a.linvel(), wa = a.angvel(), vb = b.linvel(), wb = b.angvel(); let sum = 0, mid = 0, s0 = 9, s1 = -9, F = V(), Ma = V(), Mb = V();
      for (let i = 0; i <= n; i++) { const s = -L + 2 * L * i / n, x = l0.x + la.x * s, y = l0.y + la.y * s, z = l0.z + la.z * s, dx = x - clamp(x, sh - h[0], h[0] - sh), dy = y - clamp(y, sh - h[1], h[1] - sh), dz = z - clamp(z, sh - h[2], h[2] - sh), d = Math.hypot(dx, dy, dz), pen = sh + r - d; if (pen <= 0 || d < 1e-5) continue;
        const nw = rot(qb, V(dx / d, dy / d, dz / d)), pw = rot(qb, V(x, y, z)), ra = mul(ax, s), vn = dot(sub(add(va, cross(wa, ra)), add(vb, cross(wb, pw))), nw), N = Math.max(0, (SOFT.k * pen - SOFT.c * vn) * (i && i < n ? 1 : 0.5) * SOFT.gap), f = mul(nw, N); sum += N; mid += N * s; s0 = Math.min(s0, s); s1 = Math.max(s1, s); F = add(F, f); Ma = add(Ma, cross(ra, f)); Mb = add(Mb, cross(pw, f), -1); }
      if (sum < 0.5) { if (old) ungrip(S, A, B.id); continue; }
      a.applyImpulse(mul(F, DT), false); a.applyTorqueImpulse(mul(Ma, DT), false); b.applyImpulse(mul(F, -DT), false); b.applyTorqueImpulse(mul(Mb, DT), false);
      const most = SOFT.mu * sum, twist = most * ((s1 - s0) / 3 + 0.05); let g = old; if (!g) { const at = add(pa, ax, mid / sum); g = { B, la: localTo(a, at), lb: localTo(b, at), q: qmul(iq, a.rotation()) }; g.j = S.w.createImpulseJoint(R.JointData.generic(g.la, g.lb, X, 0), a, b, false); g.j.setFrameX1(Q0); g.j.setFrameX2(g.q); for (const e of [0, 1, 2, 3, 4, 5]) { force(g.j, e); motor(S, g.j, e, e < 3 ? SOFT.hold : SOFT.turn, e < 3 ? 260 : 60); } if (!A.grip) A.grip = new Map(); A.grip.set(B.id, g); }
      for (const e of [0, 1, 2, 3, 4, 5]) most_(g.j, e, e < 3 ? most : twist);
      const wa_ = worldOf(a, g.la), wb_ = worldOf(b, g.lb), e = sub(wa_, wb_), l = len(e), lim = most * 1.1 / SOFT.hold; if (l > lim) { g.lb = localTo(b, add(wb_, e, (l - lim) / l)); g.j.setAnchor2(g.lb); }
      const now = qmul(iq, a.rotation()), t = angle(now, g.q), tl = twist * 1.1 / SOFT.turn; if (t > tl) { g.q = mix(g.q, now, (t - tl) / t); g.j.setFrameX2(g.q); } } }
}
const most_ = (j, axis, f) => R.SphericalImpulseJoint.prototype.setMotorMaxForce.call(j, axis, f), mix = (a, b, t) => { const s = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1; return qnorm({ x: a.x + (b.x * s - a.x) * t, y: a.y + (b.y * s - a.y) * t, z: a.z + (b.z * s - a.z) * t, w: a.w + (b.w * s - a.w) * t }); };
function ungrip(S, A, id) { const g = A.grip && A.grip.get(id); if (!g) return; if (g.j.isValid()) S.w.removeImpulseJoint(g.j, true); A.grip.delete(id); }
function ungripAll(S, T) { if (T.grip) for (const id of [...T.grip.keys()]) ungrip(S, T, id); for (const A of S.P) if (A.grip && A.grip.has(T.id)) ungrip(S, A, T.id); }
const gripped = T => T.grip ? T.grip.size : 0;


function join(S, x = -1, z = 5.5) {
  const body = S.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, YOU.half + YOU.r + 0.02, z).lockRotations().setCanSleep(false).setLinearDamping(0)), col = S.w.createCollider(R.ColliderDesc.capsule(YOU.half, YOU.r).setMass(YOU.mass).setFriction(0).setFrictionCombineRule(R.CoefficientCombineRule.Min).setCollisionGroups(GRP.actor), body);
  const p = { body, col, yaw: 0, pitch: 0, in: { x: 0, z: 0, run: false, jump: false }, hold: null, drag: null, tug: null, mark: null, ground: false, down: 0, slots: [{ tool: 'gun', n: 12 }, { tool: 'string', n: 12 }, { tool: 'tape', n: 8 }, { tool: 'pins', n: 20 }, null, null, null, null], out: -1, coins: 0 }; S.players.push(p); return p;
}
const eye = p => add(p.body.translation(), V(0, YOU.eye, 0)), dirOf = p => facing(p.yaw, p.pitch);
function under(S, p) {
  const t = p.body.translation(), h = S.w.castShape(t, Q0, V(0, -1, 0), new R.Ball(YOU.r * 0.92), 0, YOU.half + 0.16, true, undefined, groups(ACTOR, ALL & ~CLOTH & ~CORE), p.col, p.body); return h;
}
function walk(S, p) {
  const b = p.body, v = b.linvel(), h = under(S, p), I = p.in; p.ground = !!h; p.down = Math.max(0, p.down - DT); let gv = V(); if (h) { const T = S.byCol.get(h.collider.handle); if (T && T.body && !T.K.stick) gv = T.body.linvel(); }
  let sp = p.drag ? 1.5 : I.run ? YOU.run : YOU.walk; if (p.down) sp = 0; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), l = Math.hypot(I.x, I.z) || 1, k = sp / Math.max(1, l), tx = (I.x * c + I.z * s) * k + gv.x, tz = (-I.x * s + I.z * c) * k + gv.z, most = YOU.step * (p.ground ? 1 : 0.3) * DT, fx = (tx - v.x) * YOU.mass * 0.35, fz = (tz - v.z) * YOU.mass * 0.35, m = Math.hypot(fx, fz), q = m > most ? most / m : 1; b.applyImpulse(V(fx * q, 0, fz * q), true);
  if (I.jump && p.ground && v.y < 1.5 && !p.down) { b.setLinvel(V(v.x, YOU.jump, v.z), true); S.events.push({ t: 'jump', p: b.translation() }); I.jump = false; }
  if (p.ground && (I.x || I.z)) {
    const d = unit(V(tx - gv.x, 0, tz - gv.z)), t = b.translation(), low = y => S.w.castRay(new R.Ray(V(t.x, t.y - YOU.half - YOU.r + y, t.z), d), YOU.r + 0.2, true, undefined, groups(ACTOR, ALL & ~CLOTH & ~CORE), p.col, p.body); if (low(0.08) && !low(0.5) && v.y < 2) b.applyImpulse(V(0, YOU.mass * 1.1, 0), true); }
  if (b.translation().y < -3) b.setTranslation(V(0, 3, 4), true);
}
function lookAt(S, p, far = YOU.reach) {
  const o = eye(p), d = dirOf(p), ex = p.hold && p.hold.T ? p.hold.T.body : p.body, h = S.w.castRayAndGetNormal(new R.Ray(o, d), far, true, undefined, GRP.look, p.col, ex, c => S.players.every(q => q.col !== c)); if (!h) return null; const T = S.byCol.get(h.collider.handle) || null, hit = { T, d: h.timeOfImpact, p: add(o, d, h.timeOfImpact), n: h.normal, col: h.collider };
  if (dot(hit.n, d) > 0) hit.n = mul(hit.n, -1); return hit;
}
function heavy(T) { return T.K.furn || T.bonds > 0; }
function take(S, p, T) { p.hold = { T, kind: T.kind, q: poseOf(T, p), far: 3.2 }; ungripAll(S, T); T.body.setEnabled(false); T.placed = false; wakeNear(S, T.body.translation(), 4); S.events.push({ t: 'take', p: T.body.translation(), kind: T.kind }); }
function wakeNear(S, c, r) { for (const T of S.P) if (T.body.isEnabled() && T.body.isSleeping()) { const d = sub(T.body.translation(), c), K = T.K; if (len(d) < r + (K.furn ? 3 : 0)) T.body.wakeUp(); } for (const C of S.C) C.soft.wakeUp(); }
function poseOf(T, p) {
  const q = qmul(yawQ(-p.yaw), T.body.rotation()); if (T.K.stick) { const a = rot(q, Y); if (Math.abs(a.y) > 0.75) return Q0; return qmul(yawQ(Math.round(Math.atan2(a.x, a.z) / (Math.PI / 4)) * Math.PI / 4), axisQ(X, Math.PI / 2)); }
  let best = Q0, bd = 9; for (const q1 of UP24) { const d = angle(q, q1); if (d < bd) { bd = d; best = q1; } } return best;
}
const UP24 = []; for (const a of [Q0, axisQ(X, Math.PI / 2), axisQ(X, -Math.PI / 2), axisQ(X, Math.PI), axisQ(Z, Math.PI / 2), axisQ(Z, -Math.PI / 2)]) for (let i = 0; i < 4; i++) UP24.push(qmul(yawQ(i * Math.PI / 2), a));
const canHold = c => c.collisionGroups() >>> 16 !== CLOTH;
function blocked(S, K, pos, q, body, slack = 0.035) {
  const h = halves(K), g = K.stick ? GRP.stick : K.shell ? GRP.soft : GRP.hard, sh = K.stick ? new R.Cylinder(Math.max(0.01, K.stick[0] - slack), Math.max(0.01, K.stick[1] - Math.min(slack, 0.025))) : new R.Cuboid(...h.map(a => Math.max(0.008, a - Math.min(slack, a * 0.7)))), c = K.mid ? add(pos, rot(q, V(...K.mid))) : pos; return S.w.intersectionWithShape(c, q, sh, undefined, groups(g >>> 16, (g & 65535) & ~CLOTH & ~ACTOR), undefined, body, canHold);
}
function dropTo(S, K, pos, q, body, far = 9) { const g = K.stick ? GRP.stick : K.shell ? GRP.soft : GRP.hard, c = K.mid ? add(pos, rot(q, V(...K.mid))) : pos, h = S.w.castShape(c, q, V(0, -1, 0), shapeOf(K), 0.002, far, true, undefined, groups(g >>> 16, (g & 65535) & ~CLOTH & ~ACTOR), undefined, body, canHold); return h ? h.time_of_impact !== undefined ? h.time_of_impact : h.timeOfImpact : null; }
function aim(S, p, exact = false) {
  const H = p.hold, K = KIND[H.kind], hit = lookAt(S, p), body = H.T && H.T.body; if (K.blanket) return aimBlanket(S, p, hit, H); let q = qnorm(qmul(yawQ(p.yaw), H.q)), at = hit && hit.d < (H.wheel ? H.far : 9) ? hit : { p: add(eye(p), dirOf(p), H.far), n: null, T: null };
  const upright = K.stick && Math.abs(rot(q, Y).y) > 0.97, boxy = !K.stick;
  if (!exact && at.n) {
    let by = at.T && at.T.body ? at.T : null, lim = 0.28; if (!by && boxy) { let m = 3; for (const T of S.P) { if (T === H.T || T.K.stick || !T.body.isEnabled()) continue; const c = T.body.translation(), l = Math.hypot(c.x - at.p.x, c.z - at.p.z) - (T.K.furn ? 1.5 : 0); if (l < m && Math.abs(c.y - at.p.y) < 1.6) { m = l; by = T; lim = 0.5; } } }
    const base = by ? yawOf(by.body.rotation()) : 0, a = K.stick ? rot(q, Y) : flatAxis(q), my = Math.atan2(a.x, a.z), d = wrap4(my - base); if (Math.hypot(a.x, a.z) > 0.5 && Math.abs(d) < lim) q = qmul(yawQ(-d), q); }
  if (K.stick && !upright && !exact && at.n && at.T && at.T.K.stick) { const c = across(S, p, K, at, q, H.T); if (c && !blocked(S, K, c.pos, c.q, body)) return { pos: c.pos, q: c.q, ok: true, on: hit, tie: c.tie }; }
  const mid = K.mid ? rot(q, V(...K.mid)) : V(), n = at.n || V(0, 1, 0); let pos = at.n ? sub(add(at.p, n, reachAlong(K, q, n) + 0.006), mid) : sub(at.p, mid);
  if (!exact && at.n && at.n.y > 0.9 && at.T && at.T.K && !at.T.K.furn && boxy && !at.T.K.stick && !at.T.K.parts) pos = flush(at.T, K, pos, q);
  if (upright && !exact && Math.abs(n.y) < 0.9) pos = V(pos.x, Math.min(ROOM.h - K.stick[0] - 0.4, Math.max(pos.y, at.p.y + K.stick[0] + 0.02)), pos.z);
  if (upright && !exact) { const c = crack(S, K, pos, q, body); if (c) return { pos: c, q, ok: true, sunk: true, on: hit }; }
  const p0 = pos; for (let i = 0; i < 12 && blocked(S, K, pos, q, body); i++) pos = add(pos, n, 0.1); if (n.y < 0.9 && blocked(S, K, pos, q, body)) { pos = p0; for (let i = 0; i < 22 && blocked(S, K, pos, q, body); i++) pos = add(pos, V(0, 1, 0), 0.12); } if (blocked(S, K, pos, q, body)) return { pos, q, ok: false, why: 'No room there', on: hit };
  if (!exact || !at.n) { const f = dropTo(S, K, pos, q, body); if (f !== null && f > 0.004) pos = V(pos.x, pos.y - f, pos.z); }
  if (!exact && boxy && !K.mid) pos = beside(S, K, pos, q, body); return { pos, q, ok: true, on: hit };
}
function across(S, p, K, at, q, own) {
  const T = at.T, L = K.stick[0], a = rot(q, Y), up = U => Math.abs(rot(U.body.rotation(), Y).y) > 0.94, on = U => { const c = U.body.translation(), e = rot(U.body.rotation(), Y); return add(c, e, (at.p.y - c.y) / e.y); }; if (!up(T) || Math.hypot(a.x, a.z) < 0.5) return null; const t = on(T); let best = null, m = 0.6;
  for (const U of S.P) { if (U === T || U === own || !U.K.stick || !U.body.isEnabled() || !up(U)) continue; const u = on(U), d = Math.hypot(u.x - t.x, u.z - t.z); if (d < 0.4 || d > 2 * L - 0.25 || len(sub(u, U.body.translation())) > U.K.stick[0] - 0.1) continue; const off = Math.acos(Math.min(1, Math.abs((u.x - t.x) * a.x + (u.z - t.z) * a.z) / d / Math.hypot(a.x, a.z))); if (off < m) { m = off; best = { U, u, d }; } }
  if (!best) return null; const { U, u, d } = best, e = V((u.x - t.x) / d, 0, (u.z - t.z) / d), o = eye(p); let s = V(-e.z, 0, e.x); if (dot(s, sub(o, t)) < 0) s = mul(s, -1); const r = Math.max(T.K.stick[1], U.K.stick[1]) + K.stick[1] + 0.01, c = add(mul(add(t, u), 0.5), s, r);
  return { pos: V(c.x, at.p.y, c.z), q: qmul(yawQ(Math.atan2(e.x, e.z)), axisQ(X, Math.PI / 2)), tie: { T: U, p: add(u, s, U.K.stick[1]) } };
}
const yawOf = q => { const a = flatAxis(q); return Math.atan2(a.x, a.z); }, wrap4 = a => a - Math.round(a / (Math.PI / 2)) * Math.PI / 2;
function flatAxis(q) { let b = V(0, 0, 1), m = -1; for (const e of [Z, X, Y]) { const a = rot(q, e), l = Math.hypot(a.x, a.z); if (l > m + 0.01) { m = l; b = a; } } return b; }
function flush(T, K, pos, q) {
  const b = T.body, bq = b.rotation(), axes = [X, Y, Z].map(e => rot(bq, e)), d = sub(pos, b.translation()); let out = pos; axes.forEach((a, i) => { if (Math.abs(a.y) > 0.3) return; const cur = dot(d, a), e = T.K.h[i] - reachAlong(K, q, a); let best = 0, m = 0.3; for (const c of [e, -e, 0]) if (Math.abs(c - cur) < m) { m = Math.abs(c - cur); best = c - cur; } if (m < 0.3) out = add(out, a, best); }); return out;
}
function beside(S, K, pos, q, body) {
  const g = K.shell ? GRP.soft : GRP.hard, f = groups(g >>> 16, (g & 65535) & ~CLOTH & ~ACTOR); let out = pos; for (const e of [X, Z, Y]) { const a = rot(q, e); if (Math.abs(a.y) > 0.3) continue; let best = null; for (const s of [1, -1]) { const h = S.w.castShape(add(out, V(0, 0.03, 0)), q, mul(a, s), shapeOf(K), 0.004, 0.3, true, undefined, f, undefined, body, canHold); if (h) { const t = h.time_of_impact !== undefined ? h.time_of_impact : h.timeOfImpact; if (t > 0.003 && (!best || t < best.t)) best = { t, s }; else if (t <= 0.003) { best = null; break; } } } if (best) { const to = add(out, a, best.s * best.t); if (!blocked(S, K, to, q, body)) out = to; } } return out;
}
function crack(S, K, pos, q, body) {
  const L = K.stick[0], tip = pos.y - L; let best = null, low = tip - 0.28; const at = (x, z, y0 = pos.y + 0.35) => { const from = V(x, y0, z); if (blocked(S, K, from, q, body)) return; const f = dropTo(S, K, from, q, body); if (f === null) return; const y = from.y - f, t = y - L; if (t < low) { low = t + 0.02; best = V(x, y, z); } };
  for (const T of S.P) if (T.K.socket && T.body.isEnabled()) { const c = T.body.translation(), up = rot(T.body.rotation(), Y); if (up.y > 0.96 && Math.hypot(c.x - pos.x, c.z - pos.z) < 0.8 && Math.abs(c.y + 1 - tip) < 1.8) { low = 99; at(c.x, c.z, c.y + 2 * T.K.h[1] + L + 0.1); if (best) return best; } }
  low = tip - 0.28; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) at(pos.x + i * 0.08, pos.z + j * 0.08); return best;
}
function aimBlanket(S, p, hit, H) {
  const c = hit ? hit.p : add(eye(p), dirOf(p), H.far + 1), yaw = p.yaw + (H.turn || 0), s = BLANKET.size / 2, q = yawQ(yaw); let top = -1; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const o = add(c, rot(q, V(i * s / 3, 0, j * s / 3))), from = Math.min(ROOM.h - 0.1, c.y + 2.6), h = S.w.castRay(new R.Ray(V(o.x, from, o.z), V(0, -1, 0)), 12, true, undefined, groups(ACTOR, HOUSE | FURN | PIECE | STICK), undefined, undefined, canHold); if (h) top = Math.max(top, from - h.timeOfImpact); }
  return { pos: V(c.x, Math.min(ROOM.h - 0.3, top + 0.22), c.z), yaw, blanket: true, ok: true, on: hit };
}
function lay(S, p, exact, A = aim(S, p, exact)) {
  if (!A.ok) return null; const H = p.hold; p.hold = null; if (A.blanket) { if (H.T) remove(S, H.T); const C = spread(S, A.pos, A.yaw, { hue: H.hue || (S.ids % 3) }); S.events.push({ t: 'lay', p: A.pos, kind: 'fold' }); return C; }
  const T = H.T; T.body.setEnabled(true); T.body.setTranslation(A.pos, true); T.body.setRotation(A.q, true); T.body.setLinvel(V(), true); T.body.setAngvel(V(), true); T.order = S.order++; T.placed = true; wakeNear(S, A.pos, 3); S.events.push({ t: 'lay', p: A.pos, kind: T.kind }); return T;
}
function toss(S, p) { const H = p.hold; if (!H || !H.T || KIND[H.kind].blanket) return null; const T = H.T, d = dirOf(p), v = clamp(26 / Math.pow(T.K.m, 0.42), 5, 15), q = qmul(yawQ(p.yaw), H.q); let at = null; for (const f of [1.9, 1.5, 2.4, 1.1]) { const c = add(add(eye(p), d, f), V(0, 0.1, 0)); if (!blocked(S, T.K, c, q, T.body)) { at = c; break; } } if (!at) return null; p.hold = null; T.body.setEnabled(true); T.body.setTranslation(at, true); T.body.setRotation(q, true); T.body.setLinvel(add(mul(d, v), V(0, 1.5, 0)), true); T.body.setAngvel(V(), true); T.thrown = S.t; T.placed = false; S.events.push({ t: 'throw', p: at }); return T; }
function stow(S, p) {
  const H = p.hold; if (!H || H.kind === 'jar') return false; let i = p.slots.findIndex(s => s && s.kind === H.kind); if (i < 0) i = p.slots.findIndex(s => !s); if (i < 0) return false; const s = p.slots[i] || (p.slots[i] = { kind: H.kind, n: 0, ids: [] }); s.n++; s.ids.push(H.T ? H.T.id : 0); if (H.T) remove(S, H.T); p.hold = null; S.events.push({ t: 'take', p: p.body.translation(), kind: H.kind }); return true;
}
function draw(S, p, i) {
  const s = p.slots[i]; if (!s || !s.kind || p.hold) return false; s.n--; const id = s.ids.pop(); if (!s.n) p.slots[i] = null; const t = eye(p), T = put(S, s.kind, V(t.x, 60, t.z), Q0, { id: id || undefined }); p.hold = { T, kind: s.kind, q: KIND[s.kind].stick ? axisQ(X, Math.PI / 2) : Q0, far: 3.2, slot: i }; T.body.setEnabled(false); return true;
}
function fold(S, p, C) { const hue = C.hue; const at = nearest(C, eye(p)), q = C.soft.particlePosition(at.i), back = C.pins.length; unspread(S, C); const T = put(S, 'fold', V(q.x, q.y + 60, q.z)); T.body.setEnabled(false); p.hold = { T, kind: 'fold', q: Q0, far: 3.2, hue }; wakeNear(S, q, 5); const s = p.slots.find(s => s && s.tool === 'pins'); if (s) s.n += back; }
function pull2(S, p) {
  const D = p.drag; if (D) { if (!S.P.includes(D.T) || (!D.T.K.furn && !D.T.bonds)) { p.drag = null; return; } const b = D.T.body, g = worldOf(b, D.l), o = eye(p), d = dirOf(p), want = add(o, unit(V(d.x, 0, d.z)), D.d), e = sub(want, g), v = b.velocityAtPoint(g), m = b.mass(), sp = clamp(3.2 - m / 240, 0.9, 2.6); if (Math.hypot(e.x, e.z) > 2.6 + D.d * 0.6) { p.drag = null; return; }
    let x = e.x * 6, z = e.z * 6; const l = Math.hypot(x, z); if (l > sp) { x *= sp / l; z *= sp / l; } let fx = (x - v.x) * m * 9, fz = (z - v.z) * m * 9; const f = Math.hypot(fx, fz), most = l < 0.25 ? 0 : YOU.drag; if (f > most) { fx *= most / (f || 1); fz *= most / (f || 1); }
    const up = Math.tan(clamp(p.pitch, -1.2, 1.2)) * D.d - Math.tan(clamp(D.pitch, -1.2, 1.2)) * D.d; let fy = 0; if (up > 0.12) { const y = D.y + up, vy = clamp((y - g.y) * 4, -1.5, 1.6); fy = clamp((vy - v.y) * m * 5 + m * G * 0.5, 0, YOU.lift); } b.applyImpulseAtPoint(V(fx * DT, fy * DT, fz * DT), g, true); D.f = Math.hypot(fx, fz); }
  const U = p.tug; if (U) { const want = add(eye(p), dirOf(p), U.d), at = U.C.soft.particlePosition(U.i), e = sub(want, at), l = len(e); U.far = l > 2.2 ? (U.far || 0) + DT : 0; const step = Math.min(l, 7 * DT); if (U.far > 0.5 || pull(U.C, U.i) > 700) { let_(S, p); return; } U.C.soft.setParticleKinematicTarget(U.i, l > 1e-4 ? add(at, e, step / l) : at); }
}
function grab(S, p, hit) {
  const T = hit.T; if (T.kind === 'cloth') { const { i } = nearest(T, hit.p), q = T.pins.find(q => q.i === i); if (q) unpin(T, q); T.soft.setParticlePinned(i, true); T.soft.wakeUp(); p.tug = { C: T, i, d: Math.max(1, hit.d) }; return; }
  const t = eye(p); p.drag = { T, l: localTo(T.body, hit.p), d: Math.max(0.9, Math.hypot(hit.p.x - t.x, hit.p.z - t.z)), pitch: p.pitch, y: hit.p.y }; T.body.wakeUp();
}
function let_(S, p) { if (p.tug) { const U = p.tug; p.tug = null; if (S.C.includes(U.C)) { U.C.soft.setParticlePinned(U.i, false); U.C.soft.setParticleVelocity(U.i, V()); U.C.order = S.order++; } } p.drag = null; }
const slotOf = (p, tool) => p.slots.find(s => s && s.tool === tool);
function touching(S, T, at, r) {
  let best, d = 9; S.w.intersectionsWithShape(at, Q0, new R.Ball(r), c => { const U = S.byCol.get(c.handle); if (U === T || (U && U.kind === 'cloth')) return true; const q = c.projectPoint(at, true); const e = q ? len(sub(q.point, at)) : 0; if (e < d) { d = e; best = U || null; } return true; }, undefined, groups(ACTOR, HOUSE | FURN | PIECE | STICK)); return best;
}
function fasten(S, p, tool, exact) {
  const s = slotOf(p, tool); if (!s || s.n < 1) return 'None left'; let hit = lookAt(S, p); if (p.hold && p.hold.T && !KIND[p.hold.kind].blanket) {
    const A = aim(S, p, exact); if (!A.ok) return A.why; const T = p.hold.T, near = hit && hit.T !== T ? hit : null; if (!near) return 'Hold it against something first'; if (tool === 'pins') return 'Clothespins only hold blankets'; lay(S, p, exact, A); S.w.propagateModifiedBodyPositionsToColliders(); bind(S, tool, T, near.T && near.T.kind !== 'cloth' ? near.T : null, near.p); s.n--; if (A.tie && s.n > 0) { bind(S, tool, T, A.tie.T, A.tie.p); s.n--; } S.events.push({ t: tool, p: near.p }); return null; }
  if (tool === 'pins') { if (!hit || !hit.T) return 'Look at a blanket'; const C = hit.T.kind === 'cloth' ? hit.T : S.C.find(C => nearest(C, hit.p).d < 0.35); if (!C) return 'Look at a blanket'; if (p.tug && p.tug.C === C) let_(S, p); const q = pin(S, C, hit.p); if (!q) return 'There is nothing behind the blanket here to clip it to'; s.n--; S.events.push({ t: 'pin', p: hit.p }); return null; }
  if (!hit) return 'Look at something'; if (hit.T && hit.T.kind === 'cloth') return 'Use a clothespin for a blanket';
  if (tool === 'string' && p.mark) { const M = p.mark; p.mark = null; if (M.T && !S.P.includes(M.T)) return 'The other end is gone'; const a = M.T ? worldOf(M.T.body, M.l) : M.p; if (M.T === hit.T) return 'Both ends are on the same thing'; const L = len(sub(a, hit.p)); if (L > 12) return 'The string is not that long'; if (M.T) bind(S, 'line', M.T, hit.T, a, hit.p); else if (hit.T) bind(S, 'line', hit.T, null, hit.p, a); else return 'One end has to be on something loose'; s.n--; S.events.push({ t: 'string', p: hit.p }); return null; }
  const T = hit.T, U = T ? touching(S, T, hit.p, T.K.stick ? 0.32 : 0.22) : undefined; if (T && U !== undefined && !(tool === 'string' && U === null)) { if (S.J.some(J => J.type === tool && ((J.A === T && J.B === U) || (J.A === U && J.B === T)) && len(sub(ends(S, J)[0], hit.p)) < 0.3)) return 'Already fastened here'; bind(S, tool, T, U, hit.p); s.n--; T.order = T.order || S.order++; S.events.push({ t: tool, p: hit.p }); return null; }
  if (tool === 'string') { p.mark = { T, l: T ? localTo(T.body, hit.p) : null, p: hit.p }; return 'Now look at where the other end goes, and press F'; } return 'Look at a place where two things touch';
}
function loosen(S, p) {
  const o = eye(p), d = dirOf(p); let best = null, m = 0.3; const near = (a, f) => { const t = clamp(dot(sub(a, o), d), 0, YOU.reach), e = len(sub(a, add(o, d, t))); if (e < m) { m = e; best = f; } };
  for (const J of S.J) { const [a, b] = ends(S, J), f = () => { if (J.type !== 'tape') slotOf(p, 'string').n++; unbindOne(S, J); }; if (J.type === 'line') for (let i = 0; i <= 12; i++) near(add(a, sub(b, a), i / 12), f); else near(a, f); } for (const C of S.C) for (const q of C.pins) near(C.soft.particlePosition(q.i), () => { unpin(C, q); slotOf(p, 'pins').n++; }); if (best) { best(); S.events.push({ t: 'ping', p: o }); } return !!best;
}

function step(S) { S.t += DT; for (const p of S.players) { walk(S, p); pull2(S, p); } grip(S); S.w.step(); strain(S); for (const T of S.P) { const b = T.body; if (T.K.stick && b.isEnabled() && !b.isSleeping() && b.translation().y < 0.3) { const v = b.linvel(), w = b.angvel(); if (Math.hypot(v.x, v.y, v.z) < 0.5) { b.setLinvel(V(v.x * 0.9, v.y, v.z * 0.9), false); b.setAngvel(mul(V(w.x, w.y, w.z), 0.9), false); } }
  if (b.isEnabled() && b.translation().y < -4) { b.setTranslation(V(0, 4, 0), true); b.setLinvel(V(), true); } } }


const r3 = x => Math.round(x * 1e4) / 1e4, pv = v => [r3(v.x), r3(v.y), r3(v.z)], pq = q => [r3(q.x), r3(q.y), r3(q.z), r3(q.w)], uv = a => V(a[0], a[1], a[2]), uq = a => ({ x: a[0], y: a[1], z: a[2], w: a[3] });
function save(S) {
  const held = new Set(S.players.map(p => p.hold && p.hold.T && p.hold.T.id)); return { version: 1, ids: S.ids, order: S.order, t: S.t, P: S.P.map(T => ({ id: T.id, kind: T.kind, p: pv(held.has(T.id) ? V(0, 2, 5) : T.body.translation()), q: pq(T.body.rotation()), order: T.order, placed: T.placed, candy: T.candy })), C: S.C.map(C => ({ id: C.id, hue: C.hue, order: C.order, at: Array.from(C.soft.particlePositions(), r3), pins: C.pins.map(q => [q.i, q.T.id]) })), J: S.J.map(J => ({ type: J.type, A: J.A.id, B: J.B ? J.B.id : 0, la: pv(J.la), lb: pv(J.lb), peel: r3(J.peel), order: J.order })), you: S.players.map(p => ({ p: pv(p.body.translation()), yaw: r3(p.yaw), pitch: r3(p.pitch), slots: p.slots, coins: p.coins })) };
}
function load(D) {
  const S = create({ empty: true }), by = new Map(); for (const d of D.P) { const T = put(S, d.kind, uv(d.p), qnorm(uq(d.q)), { id: d.id }); T.order = d.order; T.placed = d.placed; if (d.kind === 'jar') { S.jar = T; T.candy = d.candy; } by.set(d.id, T); } for (const d of D.C) { const C = spread(S, V(0, 5, 0), 0, { id: d.id, hue: d.hue, at: d.at }); C.order = d.order; for (const [i, id] of d.pins) if (by.get(id)) { C.soft.attachParticle(i, by.get(id).body); C.pins.push({ i, T: by.get(id), hard: 0 }); } }
  for (const d of D.J) { const A = by.get(d.A), B = by.get(d.B) || null; if (!A || (d.B && !B)) continue; const J = bind(S, d.type, A, B, worldOf(A.body, uv(d.la)), worldOf(B ? B.body : S.house, uv(d.lb))); J.peel = d.peel; J.order = d.order; } S.ids = D.ids; S.order = D.order; S.t = D.t; for (const y of D.you) { const p = join(S, y.p[0], y.p[2]); p.body.setTranslation(uv(y.p), true); p.yaw = y.yaw; p.pitch = y.pitch; p.slots = y.slots; p.coins = y.coins; } return S;
}
root.SIM = { R, init: () => R.init(), create, put, remove, spread, unspread, drape, nearest, pin, unpin, bind, unbind, unbindOne, ends, join, eye, dirOf, lookAt, take, grab, let_, heavy, aim, lay, toss, stow, draw, fold, fasten, loosen, step, save, load, blocked, dropTo, wakeNear, gripped, ungripAll, slotOf, worldOf, localTo, touching, canHold, groups, halves, KIND, ROOM, DOOR, YOU, JOIN, BLANKET, GRP, DT, G, M: { V, add, sub, mul, dot, len, cross, unit, clamp, rot, qmul, conj, qnorm, axisQ, yawQ, angle, X, Y, Z, Q0 }, BITS: { HOUSE, FURN, PIECE, CORE, STICK, CLOTH, ACTOR, ALL } };
if (typeof module !== 'undefined') module.exports = root.SIM;
})(typeof window !== 'undefined' ? window : globalThis);
