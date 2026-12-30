import * as THREE from 'three';
export const POSTURES = { sit: { stay: true }, lie: { stay: true }, jump: { length: 1.1 } };
const SINK = .008, HEAD_SINK = .006;
const PUSH = .007;
const SLIDE = .05;
const EASE = .03;
const LIFT = .055;
const BODY = ['pitch', 'yaw', 'roll', 'dx', 'dy', 'dz', 'bend', 'twist', 'chestRoll', 'down'], HEAD = ['neck', 'neckYaw', 'neckRoll', 'head', 'headYaw', 'headRoll', 'rest', 'tail', 'ear'], LEG = ['x', 'y', 'z', 'toe', 'flat', 'up', 'swing'], LEGS = ['FL', 'FR', 'BL', 'BR'];
const AT = {}, GROUP = []; let N = 0; const add = (n, g) => { AT[n] = N++; GROUP.push(g); }; BODY.forEach(n => add(n, 0)); HEAD.forEach(n => add(n, 1)); for (const k of LEGS) LEG.forEach(n => add(k + n, k[0] === 'F' ? 2 : 3)); add('hold', 4);
const SHAPES = {
  stand: { front: { flat: 1 }, hind: { flat: 1 } },
  sit: { hold: 1, pitch: -.64, down: 1, bend: 0, neck: .33, head: .2, tail: .5, front: { flat: 1 }, hind: { x: .2, y: .065, z: .0, toe: .5, flat: .3, up: .07 } },
  kneel: { hold: 1, pitch: .36, dy: -.05, dz: .04, bend: -.03, neck: -.12, head: -.05, front: { y: .045, z: .30, toe: .3 }, hind: { flat: 1 } },
  chest: { hold: 1, down: 1, neck: .1, head: .08, tail: .3, front: { x: .16, y: .042, z: .378, toe: .3 }, hind: { x: .22, y: .05, z: -.29, toe: .4, up: .05 } },
  side: { hold: 1, down: 1, roll: .95, dx: -.17, chestRoll: -.2, neck: .3, neckYaw: -.3, head: -.25, neckRoll: .1, headRoll: .12, rest: 1, tail: .3, ear: 1,
    front: { far: { x: .36, y: .05, z: .42, toe: .3 }, near: { x: .24, y: .05, z: .30, toe: .3, up: .03 } }, hind: { far: { x: .36, y: .05, z: -.26, toe: .4 }, near: { x: .24, y: .055, z: -.5, toe: .4, up: .01 } } } };
const WAYS = {
  'stand>sit': [.95, 1, [0, 1], [0, 1], [0, .5], [.12, .8]], 'sit>stand': [.7, 1, [0, 1], [0, .9], [0, .6], [.05, .75]],
  'stand>kneel': [.62, .92, [0, 1], [0, 1], [0, .95], [0, 1]], 'kneel>chest': [.62, .9, [0, 1], [0, 1], [.1, .9], [.1, .9]], 'kneel>stand': [.6, 1, [0, 1], [0, 1], [0, .95], [0, 1]],
  'chest>side': [.95, 1, [0, 1], [.1, 1.2], [.05, 1], [.05, 1]], 'side>chest': [.48, .82, [0, 1], [0, .9], [.05, .95], [.05, .95]],
  'chest>sit': [.56, .9, [.12, .88], [0, 1], [0, .8], [.1, .9]], 'sit>chest': [.9, .92, [.05, .95], [0, 1], [0, .9], [.1, .9]] };
const NEXT = { stand: { sit: 'stand', kneel: 'stand', chest: 'sit', side: 'chest' }, sit: { stand: 'sit', kneel: 'chest', chest: 'sit', side: 'chest' }, lie: { stand: 'kneel', kneel: 'chest', sit: 'chest', chest: 'side' } };
const JUMP = { crouch: .2, frontOff: .27, off: .33, land: .88, hindLand: .95, end: 1.5, mid: [-.03, .33], tuckFront: [.2, .0], tuckHind: [.2, -.04] };
const RISE = [0, 0, 0, .2, -.14, 0, .33, .03, 3.1, .6, .45, 0, .88, .04, -3.0, 1.0, -.13, 0, 1.27, .012, 0, 1.5, 0, 0], TILT = [0, 0, 0, .2, .03, 0, .33, -.27, -1.6, .43, -.33, 0, .85, .25, .6, .92, .24, -1, 1.1, -.04, 0, 1.3, .01, 0, 1.5, 0, 0],
  BACK = [0, 0, 0, .2, .07, 0, .36, -.07, 0, .6, .03, 0, .85, -.03, 0, 1.0, .09, 0, 1.28, -.01, 0, 1.5, 0, 0], NOD = [0, 0, 0, .2, .2, 0, .36, -.2, 0, .6, .05, 0, .86, -.12, 0, 1.04, .36, 0, 1.3, -.04, 0, 1.5, 0, 0];
const EAR = .5;
function curve(K, t) { if (t <= K[0]) return K[1]; for (let i = 3; i < K.length; i += 3) if (t < K[i]) { const d = K[i] - K[i - 3], u = (t - K[i - 3]) / d, v = 1 - u; return K[i - 2] * v * v * (1 + 2 * u) + K[i + 1] * u * u * (3 - 2 * u) + (K[i - 1] * v - K[i + 2] * u) * u * v * d; } return K.at(-2); }
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const V = () => new THREE.Vector3(), A = V(), E = V(), K = V(), C = V(), D = V(), n = V(), k0 = V(), k1 = V(), k2 = V(), k3 = V(), side = V(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), q = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), qp = new THREE.Quaternion(), qx = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
const along = (y, out) => { k2.copy(y).normalize().negate(); k3.crossVectors(n, k2); return out.setFromRotationMatrix(m.makeBasis(n, k2, k3)); };
const under = (P, o) => { const u = 2 * (o.x * o.y + o.w * o.z), v = 1 - 2 * (o.x * o.x + o.z * o.z), w = 2 * (o.y * o.z - o.w * o.x); let lo = 9; for (let i = 0; i < P.length; i += 3) lo = Math.min(lo, u * P[i] + v * P[i + 1] + w * P[i + 2]); return lo; };
const TOUCH = new WeakMap();
function touching(c) {
  const mesh = c.o.children.find(o => o.isSkinnedMesh), g = mesh.geometry; if (TOUCH.has(g)) return TOUCH.get(g);
  const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, { B } = c, body = [], head = [], hoof = [[], [], [], []], shin = [[], [], [], []], sole = [9, 9, 9, 9], bones = [B.hip, B.chest, B.neck, B.head], home = c.b.map(b => { const v = V(); for (let o = b; o && o.home; o = o.parent) v.add(o.home); return v; });
  for (let i = 0; i < P.count; i++) {
    const w = [0, 0, 0, 0]; let leg = 0, ear = 0, x = 0;
    for (let j = 0; j < 4; j++) { const b = I.getComponent(i, j), v = W.getComponent(i, j); x = bones.indexOf(b); if (x >= 0) w[x] += v; else if (b === B.FL || b === B.FR) { w[1] += v; leg += v; } else if (b === B.BL || b === B.BR) { w[0] += v; leg += v; } else if (b === B.tail || b === B.earL || b === B.earR) ear += v; else { leg += v; if (v > .5) LEGS.forEach((k, h) => { if (b === B[k + '3']) { sole[h] = Math.min(sole[h], P.getY(i)); hoof[h].push([P.getX(i), P.getY(i), P.getZ(i)]); } else if (b === B[k + '2'] && v > .6) shin[h].push([P.getX(i), P.getY(i), P.getZ(i)]); }); } }
    if (leg > .3 || ear > .1) continue; const s = 1 / (w[0] + w[1] + w[2] + w[3]); (w[2] + w[3] > .9 ? head : body).push({ p: [P.getX(i), P.getY(i), P.getZ(i)], w: w.map(v => v * s) });
  }
  const outer = (all, parts, near, far) => { const keep = new Set(); for (let a = near; a <= far; a += 8) for (let r = -70; r <= 70; r += 7) { const u = a / 57.3, v = r / 57.3, d = [Math.sin(v), -Math.cos(v) * Math.cos(u), -Math.cos(v) * Math.sin(u)], best = Array(parts).fill(-9), who = Array(parts).fill(null); for (const o of all) { const z = clamp(Math.floor((o.p[2] - parts0(all)) * parts), 0, parts - 1), e = o.p[0] * d[0] + o.p[1] * d[1] + o.p[2] * d[2]; if (e > best[z]) { best[z] = e; who[z] = o; } } who.forEach(o => o && keep.add(o)); }
    const out = []; for (const o of keep) for (let j = 0; j < 4; j++) { const h = home[bones[j]]; out.push(o.w[j], o.p[0] - h.x, o.p[1] - h.y, o.p[2] - h.z); } return new Float32Array(out); };
  const edge = (all, bone) => { const keep = new Set(), h = home[bone]; for (let a = -90; a <= 90; a += 22.5) for (const r of [-30, 0, 30]) { const u = a / 57.3, v = r / 57.3; let best = -9, who = null; for (const p of all) { const e = p[0] * Math.sin(v) - p[1] * Math.cos(v) * Math.cos(u) - p[2] * Math.cos(v) * Math.sin(u); if (e > best) { best = e; who = p; } } if (who) keep.add(who); } return new Float32Array([...keep].flatMap(p => [p[0] - h.x, p[1] - h.y, p[2] - h.z])); };
  const parts0 = all => all === body ? -.6 : 0, r = { body: outer(body, 2, -40, 40), head: outer(head, 1, -112, 40), sole, hoof: hoof.map((a, i) => edge(a, B[LEGS[i] + '3'])), shin: shin.map((a, i) => edge(a, B[LEGS[i] + '2'])) }; TOUCH.set(g, r); return r;
}
export class Posture {
  constructor(c) {
    this.touch = touching(c); const hs = this.side = c.look % 2 ? 1 : -1;
    this.rest = LEGS.map((k, i) => { const a = V(); for (let h = c.b[c.B[k + '3']]; h && h.home; h = h.parent) a.add(h.home); return [a.x, a.y - this.touch.sole[i], a.z]; });
    this.shapes = {}; for (const s in SHAPES) { const a = this.shapes[s] = new Float64Array(N), o = SHAPES[s]; for (const k of [...BODY, ...HEAD, 'hold']) a[AT[k]] = (o[k] || 0) * (/roll|dx|yaw|twist/i.test(k) ? hs : 1);
      LEGS.forEach((k, i) => { const u = k[1] === 'L' ? 1 : -1, l = o[k[0] === 'F' ? 'front' : 'hind'], q = l.far ? (u === hs ? l.far : l.near) : l, r = this.rest[i]; for (const e of LEG) a[AT[k + e]] = q[e] || 0; a[AT[k + 'x']] = q.x === undefined ? r[0] : l.far ? q.x * hs : q.x * u; a[AT[k + 'y']] = q.y ?? r[1]; a[AT[k + 'z']] = q.z ?? r[2]; }); }
    this.x = Float64Array.from(this.shapes.stand); this.v = new Float64Array(N); this.a = new Float64Array(N); this.k = new Float64Array(N * 6); this.t0 = new Float64Array(N); this.T = new Float64Array(N).fill(1); this.from = this.to = 'stand'; this.t = 9; this.long = 1; this.clock = 0; this.moving = false;
    this.lay = 0; this.jump = -1; this.hoof = LEGS.map(V); this.lock = LEGS.map(V); this.lock2 = LEGS.map(V); this.start = LEGS.map(V); this.toe = [0, 0, 0, 0]; this.flat = [1, 1, 1, 1]; this.down = [0, 0, 0, 0]; this.planted = [0, 0, 0, 0]; this.tip0 = [0, 0, 0, 0]; this.asked = 0; this.stir = 0; this.goal = 'stand'; this.locked = [0, 0, 0, 0]; this.raise = [0, 0, 0, 0]; this.mesh = c.o.children.find(o => o.isSkinnedMesh);
    this.straight = LEGS.flatMap(k => ['2', '3'].map(e => { n.copy(X); D.copy(c.b[c.B[k + e]].home).normalize(); n.addScaledVector(D, -n.dot(D)).normalize(); return along(D, new THREE.Quaternion()).conjugate(); }));
    this.earA = this.earV = 0; this.wasY = 0;
    this.mats = [0, 0, 0, 0].map(() => new THREE.Matrix4());
  }
  go(to) {
    const w = WAYS[this.to + '>' + to] || WAYS[this.from + '>' + to] || WAYS['sit>stand'], goal = this.shapes[to]; this.from = this.to; this.to = to; this.t = 0; this.long = w[0]; this.turn = w[1]; this.moving = true;
    for (let i = 0; i < N; i++) {
      let [s, l] = GROUP[i] === 4 ? (to === 'stand' ? [.75, .25] : [0, .13]) : w[2 + GROUP[i]]; const x = this.x[i], v = this.v[i], a = this.a[i], K = this.k, j = i * 6; s *= w[0]; let T = l * w[0]; if (Math.abs(v) > 1e-3) { T += s; s = 0; }
      const d = goal[i] - x - v * T - a * T * T / 2, e = -v - a * T, f = -a; this.t0[i] = s; this.T[i] = T; K[j] = x; K[j + 1] = v; K[j + 2] = a / 2; K[j + 3] = (10 * d - 4 * e * T + f * T * T / 2) / T ** 3; K[j + 4] = (-15 * d + 7 * e * T - f * T * T) / T ** 4; K[j + 5] = (6 * d - 3 * e * T + f * T * T / 2) / T ** 5;
    }
  }
  glide(dt) {
    this.t += dt; let busy = false; for (let i = 0; i < N; i++) { const t = clamp(this.t - this.t0[i], 0, this.T[i]), j = i * 6, K = this.k; if (this.t < this.t0[i] + this.T[i]) busy = true; if (t === 0) continue; const [a, b, c, d, e, f] = [K[j], K[j + 1], K[j + 2], K[j + 3], K[j + 4], K[j + 5]]; const end = t === this.T[i]; this.x[i] = a + t * (b + t * (c + t * (d + t * (e + t * f)))); this.v[i] = end ? 0 : b + t * (2 * c + t * (3 * d + t * (4 * e + t * 5 * f))); this.a[i] = end ? 0 : 2 * c + t * (6 * d + t * (12 * e + t * 20 * f)); }
    this.moving = busy;
  }
  steer(act) {
    const goal = act === 'sit' || act === 'lie' ? act : 'stand', end = goal === 'lie' ? 'side' : goal, u = this.t / this.long;
    if (goal !== this.goal) { this.goal = goal; const at = u < .4 ? this.from : this.to, next = at === end ? at : NEXT[goal][at]; if (next !== this.to) { this.from = this.to; this.to = at; this.go(next); } }
    else if (this.to !== end && u >= this.turn) this.go(NEXT[goal][this.to]);
  }
  pose(c, p) {
    const { dt, act } = c, x = this.x, still = this.to === 'stand' && !this.moving;
    if (act !== 'jump') { this.asked = 0; this.did = false; } else this.asked = this.asked + dt;
    if (this.jump < 0 && still && act === 'jump' && (!this.did || this.asked > POSTURES.jump.length + .12)) { this.did = true; this.asked = dt; this.takeOff(c); }
    if (this.jump >= 0) this.leap(c, p, dt);
    else {
      if (still && (act !== 'sit' && act !== 'lie' || Math.abs(c.go) > .5)) this.goal = 'stand'; else { if (still) this.hooves(c); this.steer(act); }
      if (this.moving) this.glide(dt); if (this.goal !== 'stand' || this.moving) this.settle(c, p, dt);
      const h = x[AT.hold]; if (h > .001) for (const k of LEGS) c.hold[k] = h;
      c.stuck = this.to !== 'stand' ? S(0, .15, this.t + (this.from === 'stand' ? 0 : 1)) : this.moving ? 1 - S(.72, 1, this.t / this.long) : 0;
    }
    this.flop(c, p, dt);
  }
  settle(c, p, dt) {
    const x = this.x, g = n => x[AT[n]], hs = this.side, lie = g('rest'), t = this.clock += dt;
    this.lay = lie > .97 ? this.lay + dt : 0; const l = this.lay, sigh = S(.25, 1.1, l) * (1 - S(1.35, 2.9, l)), stir = lie * Math.max(0, Math.sin(t * .71)) ** 14, look = lie * Math.max(0, Math.sin(t * .29 + 2)) ** 10; this.stir = stir;
    p.shift('hip', g('dx'), g('dy'), g('dz')); p.turn('hip', g('pitch'), g('yaw'), g('roll')); p.turn('chest', g('bend') - sigh * .025, g('twist'), g('chestRoll'));
    p.turn('neck', g('neck'), g('neckYaw') + look * .07 * hs, g('neckRoll')); p.turn('head', g('head') - sigh * .05, g('headYaw') + look * .1 * hs + stir * Math.sin(t * 9) * .02, g('headRoll') + stir * .05 * hs); p.turn('tail', g('tail'), stir * Math.sin(t * 11) * .3);
    p.turn(hs > 0 ? 'earR' : 'earL', 0, 0, g('ear') * EAR * hs);
    const f = this.mesh.morphTargetInfluences; if (sigh && f && f.length > 1) { f[0] += sigh * .9; f[1] += sigh * .8; }
  }
  flop(c, p, dt) {
    const y = this.hipY ?? 0, vy = clamp((y - this.wasY) / Math.max(dt, .004), -4, 4); this.wasY = y; const goal = clamp(vy * .16, -.6, .5); let s = dt; while (s > 0) { const h = Math.min(s, .016); this.earV += ((goal - this.earA) * 260 - this.earV * 15) * h; this.earA += this.earV * h; s -= h; }
    if (Math.abs(this.earA) > 1e-4) { p.turn('earL', this.earA * .4, 0, -this.earA); p.turn('earR', this.earA * .4, 0, this.earA); }
  }
  bones(c, from = 0) {
    const { b, B } = c, list = [B.hip, B.chest, B.neck, B.head], M = this.mats; for (let i = from; i < 4; i++) { const o = b[list[i]]; o.updateMatrix(); if (i) M[i].multiplyMatrices(M[i - 1], o.matrix); else { b[0].updateMatrix(); M[0].multiplyMatrices(b[0].matrix, o.matrix); } }
  }
  hooves(c) {
    this.bones(c); LEGS.forEach((k, i) => { const { b, B } = c; m.copy(this.mats[k[0] === 'F' ? 1 : 0]); for (const e of ['', '2', '3']) { const o = b[B[k + e]]; o.updateMatrix(); m.multiply(o.matrix); } this.hoof[i].setFromMatrixPosition(m); const h = this.hoof[i], x = this.x; x[AT[k + 'x']] = h.x; x[AT[k + 'y']] = h.y; x[AT[k + 'z']] = h.z; });
  }
  lowest(points, tail) { const M = this.mats; let lo = 9; for (let i = 0; i < points.length; i += 16) { let y = 0; for (let j = 0; j < 4; j++) { const w = points[i + j * 4]; if (w) { const e = M[j].elements; y += w * (e[1] * points[i + j * 4 + 1] + e[5] * points[i + j * 4 + 2] + e[9] * points[i + j * 4 + 3] + e[13]); } } if (y < lo) lo = y; } return lo; }
  lower(c) {
    const { b, B } = c, x = this.x, leaping = this.jump >= 0, hold = x[AT.hold]; this.idle = false; if (!leaping && hold < .001 && !this.moving) { this.hipY = b[0].position.y + b[B.hip].position.y; this.idle = true; return; }
    this.bones(c);
    if (!leaping) {
      const need = (low, on, sink) => { const d = -sink - low; return on * d + (1 - on) * .5 * (d + Math.sqrt(d * d + .0009)); };
      const up = (need(this.lowest(this.touch.body), x[AT.down], SINK) + clamp(this.mesh.morphTargetInfluences?.[0] || 0, 0, 2) * x[AT.down] * PUSH) * hold; b[0].position.y += up; for (const M of this.mats) M.elements[13] += up;
      const neck = b[B.neck], on = x[AT.rest], low = this.lowest(this.touch.head), want = -HEAD_SINK + this.stir * .02;
      if (on > .001 || low < want) { q.copy(neck.quaternion); n.setFromMatrixColumn(m.copy(this.mats[1]).invert(), 0).normalize(); let lo = -.7, hi = .6, d = 0; for (let i = 0; i < 9; i++) { const y = this.tip(c, neck, d) - want; if (Math.abs(y) < 3e-4) break; if (y > 0) lo = d; else hi = d; const next = d + y / .34; d = next > lo && next < hi ? next : (lo + hi) / 2; } this.tip(c, neck, (d < 0 ? 1 : on) * hold * d); }
    }
    this.hipY = this.mats[0].elements[13];
  }
  place(c) {
    if (this.idle) return; const x = this.x, leaping = this.jump >= 0; if (leaping) this.steps(c);
    for (let i = 0; i < 4; i++) { const k = LEGS[i], h = c.hold[k]; if (h < .001) continue; if (leaping) { C.copy(this.hoof[i]); this.reach(c, i, h, this.toe[i], this.flat[i], 0, 0); } else { const j = AT[k + 'x'], v = Math.hypot(this.v[j], this.v[j + 2]); C.set(x[j], x[j + 1] + Math.min(.06, v * LIFT), x[j + 2]); this.reach(c, i, h, x[j + 3], x[j + 4], x[j + 5], x[j + 6]); } }
  }
  tip(c, neck, d) { neck.quaternion.setFromAxisAngle(n, d).multiply(q); this.bones(c, 2); return this.lowest(this.touch.head); }
  reach(c, i, hold, toe, flat, up, swing) {
    const { b, B } = c, k = LEGS[i], front = i < 2, P = this.mats[front ? 1 : 0], top = b[B[k]], low = b[B[k + '2']], hoof = b[B[k + '3']], l1 = low.home.length(), l2 = hoof.home.length(), full = l1 + l2;
    P.extractBasis(k1, k2, k3); k1.normalize(); k2.crossVectors(k3, k1).normalize(); k3.crossVectors(k1, k2); qp.setFromRotationMatrix(m.makeBasis(k1, k2, k3)); n.copy(k1); k0.copy(k1);
    for (let pass = 0; pass < 3; pass++) {
      A.copy(top.home).applyMatrix4(P); A.y += up + this.raise[i]; D.subVectors(C, A); let d = D.length(); const soft = d > full - EASE ? full - EASE * Math.exp((full - EASE - d) / EASE) : d; if (d > soft) { A.addScaledVector(D, SLIDE * Math.tanh((d - soft) / SLIDE) / d); D.subVectors(C, A); d = Math.min(soft, D.length()); } D.normalize(); d = Math.max(d, Math.abs(l1 - l2) + .012);
    n.addScaledVector(D, -n.dot(D)).normalize(); if (swing) n.applyAxisAngle(D, swing); K.crossVectors(n, D); const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), e = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * (front ? -1 : 1);
    K.multiplyScalar(e).addScaledVector(D, a); along(K, q1).multiply(this.straight[i * 2]); D.multiplyScalar(d).sub(K); along(D, q2).multiply(this.straight[i * 2 + 1]); q3.copy(q2).multiply(qx.setFromAxisAngle(X, toe)); if (flat > .001) { k1.set(n.x, 0, n.z).normalize(); k3.crossVectors(k1, UP); q.setFromRotationMatrix(m.makeBasis(k1, UP, k3)); q3.slerp(q, flat); } if (this.jump >= 0 && this.jump < .15) q3.multiply(qx.setFromAxisAngle(X, this.tip0[i] * (1 - S(0, .15, this.jump))));
      const deep = -.002 - C.y - under(this.touch.hoof[i], q3); if (deep < 5e-4 || C.y > .3) break; n.copy(k0); C.y += deep; }
    const shinLow = A.y + K.y + under(this.touch.shin[i], q2), f = c.dt * 60; this.raise[i] = L(this.raise[i], clamp(this.raise[i] - shinLow - .008, 0, .1), 1 - .65 ** f);
    q3.premultiply(q.copy(q2).conjugate()); q2.premultiply(q.copy(q1).conjugate()); q1.premultiply(qp.conjugate()); A.applyMatrix4(inv.copy(P).invert());
    low.position.lerp(low.home, hold); hoof.position.lerp(hoof.home, hold);
    if (hold > .999) { top.position.copy(A); top.quaternion.copy(q1); low.quaternion.copy(q2); hoof.quaternion.copy(q3); } else { top.position.lerp(A, hold); top.quaternion.slerp(q1, hold); low.quaternion.slerp(q2, hold); hoof.quaternion.slerp(q3, hold); }
  }
  takeOff(c) {
    this.jump = 0; this.hooves(c); const v = this.speed = c.go, fast = S(.3, 1.6, Math.abs(v)), J = JUMP; this.fast = fast; c.o.updateMatrixWorld(true);
    for (let i = 0; i < 4; i++) { const front = i < 2, r = this.rest[i], off = front ? J.frontOff : J.off, down = this.down; down[i] = off - L(off, front ? L(.11, .15, c.gallop) : L(.12, .16, c.gallop), fast); const h = this.hoof[i]; this.planted[i] = c.feet[i].up ? 0 : 1; this.tip0[i] = c.feet[i].tip; this.start[i].copy(h); if (this.planted[i]) this.start[i].applyMatrix4(c.o.matrixWorld); this.lock[i].set(L(h.x, r[0], fast), L(h.y, r[1], S(0, .2, fast)), L(h.z, r[2] + v * (off + down[i]) / 2, fast)).applyMatrix4(c.o.matrixWorld); this.locked[i] = 0; }
  }
  leap(c, p, dt) {
    const J = JUMP, was = this.jump, t = this.jump += dt; if (c.act !== 'jump' && was < J.crouch * .6 && c.act) { this.jump = Math.min(t, J.crouch * .6); }
    if (t > J.off && t < J.land - .1) { this.speed = c.go; this.fast = S(.3, 1.6, Math.abs(c.go)); }
    if (c.leap && t >= J.hindLand && c.gallop > .5) c.phase = .03; c.leap = t < J.hindLand;
    if (t >= J.end) { this.jump = -1; this.x.set(this.shapes.stand); return; }
    const pitch = curve(TILT, t), y = J.mid[0], z = J.mid[1], cs = Math.cos(pitch), sn = Math.sin(pitch), h0 = curve(RISE, t), h = h0 * (1 - .45 * this.fast * S(0, -.09, h0)); p.shift('root', 0, h); p.shift('hip', 0, y - (y * cs - z * sn), z - (y * sn + z * cs)); p.turn('hip', pitch); p.turn('chest', curve(BACK, t)); const nod = curve(NOD, t); p.turn('neck', nod * .6 - pitch * .35); p.turn('head', nod * .4 - pitch * .25); p.turn('tail', -curve(NOD, t - .08) * .7 - S(.25, .5, t) * (1 - S(.8, 1.0, t)) * .2);
    const f = this.fast; for (let i = 0; i < 4; i++) { const front = i < 2, land = front ? J.land : J.hindLand, stay = L(J.end - .14 - land, front ? .1 : .12, f); c.hold[LEGS[i]] = S(0, L(.09, front ? L(.065, .1, c.gallop) : .065, f), t) * (1 - S(land + stay, land + stay + L(.12, .08, f), t)); }
  }
  steps(c) {
    const J = JUMP, t = this.jump, v = this.speed, f = this.fast; inv.copy(c.o.matrixWorld).invert();
    for (let i = 0; i < 4; i++) {
      const front = i < 2, r = this.rest[i], off = front ? J.frontOff : J.off, land = front ? J.land : J.hindLand, o = this.hoof[i], P = this.mats[front ? 1 : 0];
      if (t < land) {
        C.copy(this.lock[i]).applyMatrix4(inv); const d = this.down[i], k = d > .01 ? S(0, d, t) : 1; o.copy(this.start[i]); if (this.planted[i]) o.applyMatrix4(inv); o.lerp(C, k); o.y += Math.sin(Math.PI * k ** .6) * .09 * f;
        const u = S(off - .01, off + (front ? .16 : .24), t), w = S(land - .24, land - .01, t); A.copy(c.b[c.B[LEGS[i]]].home).applyMatrix4(P); const T = front ? J.tuckFront : J.tuckHind; D.set(A.x, A.y - T[0], A.z + T[1]); const u2 = S(off + .015, off + (front ? .18 : .26), t); o.set(L(o.x, D.x, u2), L(o.y, D.y, u), L(o.z, D.z, u2)); if (!this.locked[i]) { this.lock2[i].set(r[0], r[1], r[2] + (front ? .03 : .02) + v * (L(0, front ? .1 : .12, f) / 2 + land - t)).applyMatrix4(c.o.matrixWorld); if (t > land - .1) this.locked[i] = 1; }
        D.copy(this.lock2[i]).applyMatrix4(inv); o.lerp(D, w); this.flat[i] = 1 - S(off - .04, off + .05, t) + S(land - .08, land, t); this.toe[i] = S(off - .04, off + .06, t) * (1 - w) * (front ? .7 : .5);
      } else { o.copy(this.lock2[i]).applyMatrix4(inv); this.flat[i] = 1; this.toe[i] = 0; }
    }
  }
}
