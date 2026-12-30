import * as THREE from 'three';
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), soft = (x, m) => m * Math.tanh(x / m), frac = x => x - Math.floor(x), { sin, cos, atan2, hypot, abs, sqrt, acos, asin, PI } = Math;
const GAIT = [
  [0, .5, .70, .68, .25], [.6, .66, .66, .63, .245], [.9, .74, .62, .60, .23], [1.3, .83, .575, .55, .195], [1.75, .87, .53, .50, .16], [2.4, 1.03, .44, .42, .08], [3.2, 1.23, .37, .35, .03], [4.4, 1.52, .30, .29, .01]];
const GALLOP = { lands: { BL: 0, BR: .10, FR: .50, FL: .62 }, front: .29, hind: .32, beat: 2.7, at: 4.4, lift: .085, fold: 1.35, early: .08 };
const LIFT = [.030, .055], FOLD = [.75, 1.0];
const ROLL = [.58, .42];
const STRETCH = [.02, .025];
const NARROW = .16;
const FRONT = { knee: .015, swing: .43, side: .038, up: .075, share: .92, fold: [1.0, 1.25], down: .24, ahead: .47, longer: 0, give: .001 };
const HIND = { knee: 0, swing: .33, side: .034, up: .06, share: .80, fold: [1.2, 1.4], down: .5, ahead: .52, longer: .022, give: .006 };
const LEGS = [['FL', .5, 1], ['FR', 1, 1], ['BL', 0, 0], ['BR', .5, 0]];
const v = new THREE.Vector3(), w = new THREE.Vector3(), M4 = new THREE.Matrix4(), qc = new THREE.Quaternion(), qh = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const SOLES = new WeakMap();
function soles(c) {
  const g = c.o.children[0].geometry; if (SOLES.has(g)) return SOLES.get(g); const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, out = {};
  for (const [n] of LEGS) { const h = joint(c, n), k = c.B[n + '3'], all = []; let low = 9; for (let i = 0; i < P.count; i++) if (P.getY(i) < .07) for (let j = 0; j < 4; j++) if (I.getComponent(i, j) === k && W.getComponent(i, j) > .5) { all.push([P.getX(i) - h[0], P.getY(i) - h[1], P.getZ(i) - h[2]]); low = Math.min(low, P.getY(i) - h[1]); }
    const flat = all.filter(p => p[1] < low + .012), pts = []; for (let a = 0; a < 6; a++) for (const s of [1, -1]) { let best = null, m = -9; for (const p of all) { const d = p[2] * sin(a * .3) - p[1] * cos(a * .3) + s * p[0] * .05; if (d > m) { m = d; best = p; } } if (best && !pts.includes(best)) pts.push(best); }
    let back = null; for (const p of flat) if (!back || p[2] < back[2]) back = p; if (back) pts.push(back); const tip = flat.reduce((a, p) => Math.max(a, p[2]), -9), mid = flat.reduce((a, p) => a + p[0], 0) / Math.max(1, flat.length);
    out[n] = flat.length ? { pts, low, tip: tip - .008, mid } : { pts: [[0, -.06, 0]], low: -.06, tip: .03, mid: 0 }; }
  SOLES.set(g, out); return out;
}
const joint = (c, n) => { const a = c.b[c.B[n]].home, b = c.b[c.B[n + '2']].home, d = c.b[c.B[n + '3']].home, p = c.b[c.B[n]].parent, q = [a.x + b.x + d.x, a.y + b.y + d.y, a.z + b.z + d.z]; for (let o = p; o && o.home; o = o.parent) { q[0] += o.home.x; q[1] += o.home.y; q[2] += o.home.z; } return q; };
export class Legs {
  constructor(c) {
    this.g = { stride: .6, front: .66, hind: .63, lag: .25, f: 1 }; this.x = this.z = this.yaw = 0; this.vx = this.vz = this.om = 0; this.slow = this.haste = this.gal = 0; this.fresh = true; this.moving = false; const sole = soles(c);
    c.feet = this.feet = LEGS.map(([n, lands, front]) => { const b = [n, n + '2', n + '3'].map(k => c.b[c.B[k]]), T = front ? FRONT : HIND, p1 = b[1].home, p2 = b[2].home, h = joint(c, n), y1 = p1.y, z1 = p1.z + T.knee, y2 = p2.y - T.longer, z2 = p2.z - T.knee, A = hypot(y1, z1), D = hypot(y2, z2), bend = atan2(z1, -y1) - atan2(z2, -y2), k0 = abs(bend);
      return { n, lands, front, b, T, p1, p2, y1, z1, y2, z2, X0: p1.x + p2.x, Y0: y1 + y2, Z0: z1 + z2, A, D, k0, sg: Math.sign(bend) || 1, rest: hypot(p1.x + p2.x, y1 + y2, z1 + z2), long: sqrt(A * A + D * D + 2 * A * D * cos(.07)), sole: sole[n], home: [h[0] + sole[n].mid, h[2] + sole[n].tip],
        up: 0, done: false, u: 0, T: .3, held: false, cap: 1, was: 0, eased: false, load: 1, since: 9, k: k0, k1: k0, want: k0, x: 0, z: 0, yaw: 0, y: 0, tip: 0, x0: 0, z0: 0, yaw0: 0, y0: 0, tip0: 0, tx: 0, tz: 0, tyaw: 0, h: .03 }; });
  }
  spot(c, f, t, out) {
    const s = c.size, a = this.yaw + this.om * t * .5, e = this.yaw + this.om * t, j = t / (1 + .7 * this.slow * t), x = this.x + (this.vx * cos(a) + this.vz * sin(a)) * j, z = this.z + (this.vz * cos(a) - this.vx * sin(a)) * j, br = f.front ? S(.05, .5, c.dunk) : 0, hx = (f.home[0] * (1 - NARROW * S(.3, 1.8, abs(this.vz)) * (1 - S(.3, 1.2, abs(this.om)))) + Math.sign(f.home[0]) * br * .03) * s, hz = (f.home[1] + br * .035) * s;
    out.x = x + hx * cos(e) + hz * sin(e); out.z = z + hz * cos(e) - hx * sin(e); out.yaw = e;
  }
  clock(c) {
    const o = c.o, dt = Math.max(c.dt, .001), yaw = atan2(2 * (o.quaternion.w * o.quaternion.y + o.quaternion.x * o.quaternion.z), 1 - 2 * (o.quaternion.y ** 2 + o.quaternion.x ** 2)), dx = o.position.x - this.x, dz = o.position.z - this.z, dy = atan2(sin(yaw - this.yaw), cos(yaw - this.yaw)), s = c.size;
    this.x = o.position.x; this.z = o.position.z; this.yaw += dy;
    if (this.fresh || hypot(dx, dz) > .5 || abs(dy) > 1.2) { this.fresh = false; this.vx = this.vz = this.om = this.slow = this.haste = 0; for (const f of this.feet) { this.spot(c, f, 0, f); f.up = 0; f.done = false; f.since = 9; f.load = 1; f.tip = 0; f.y = 0; } }
    else { const k = 1 - Math.exp(-dt / .045), was = hypot(this.vx, this.vz); this.vx = L(this.vx, (dx * cos(yaw) - dz * sin(yaw)) / dt, k); this.vz = L(this.vz, (dx * sin(yaw) + dz * cos(yaw)) / dt, k); this.om = L(this.om, dy / dt, k); const gain = (hypot(this.vx, this.vz) - was) / dt; this.slow = L(this.slow, clamp(-gain / Math.max(was, .3), 0, 8), k); this.haste = L(this.haste, S(1, 6, gain), 1 - Math.exp(-dt / .1)); }
    const g = this.g, V = hypot(this.vx, this.vz) / sqrt(s), W = abs(this.om), sp = Math.min(4.6, V); let i = 1; while (i < GAIT.length - 1 && GAIT[i][0] < sp) i++; const p = GAIT[i - 1], q = GAIT[i], t = (sp - p[0]) / (q[0] - p[0]);
    g.stride = L(p[1], q[1], t); g.front = L(p[2], q[2], t); g.hind = L(p[3], q[3], t); g.lag = L(p[4], q[4], t); if (this.vz < 0) { const k = S(0, .4, -this.vz); g.lag = L(g.lag, .12, k); g.stride *= L(1, .72, k); }
    const G = this.gal = c.gallop * c.gallop * (3 - 2 * c.gallop); if (G) { g.stride = L(g.stride, GALLOP.at / GALLOP.beat * (Math.max(V, 2) / GALLOP.at) ** .6, G); g.front = L(g.front, GALLOP.front, G); g.hind = L(g.hind, GALLOP.hind, G); }
    const turn = W > .1 ? 1.25 + .42 * W : 0, ft = turn * (1 - S(.8, 2.6, V)); g.f = Math.max(V / g.stride / sqrt(s), ft); const spin = ft > 0 ? S(.2, 1, ft * g.stride / Math.max(V, .05) - 1) : 0; g.front = L(g.front, .60, spin); g.hind = L(g.hind, .58, spin);
    let off = 0; for (const f of this.feet) { this.spot(c, f, 0, w0); f.err = hypot(f.x - w0.x, f.z - w0.z) / s + abs(atan2(sin(f.yaw - w0.yaw), cos(f.yaw - w0.yaw))) * .12; if (!f.held && (f.up || f.err > .022)) off = Math.max(off, f.err, f.up ? .03 : 0); }
    const go = V > .06 || W > .12; if (go && !this.moving && !off) { let best = 1; for (const f of this.feet) { const a = frac(this.mid(f) - (1 - (f.front ? g.front : g.hind)) / 2 - c.phase); best = Math.min(best, a); } c.phase += best + .001; } this.moving = go;
    if (off && !(V > .5)) g.f = Math.max(g.f, 1.55); g.f += this.haste * .7; this.step = go || off ? g.f * dt : 0; c.phase += this.step;
  }
  mid(f) { const D = f.front ? this.g.front : this.g.hind, at = f.front ? f.lands - this.g.lag : f.lands; return L(at, GALLOP.lands[f.n], this.gal) - (1 - D) / 2; }
  lift(c, f, T, h, u = 0) { f.up = 1; f.u = u; f.now = true; f.T = T; f.x0 = f.x; f.z0 = f.z; f.yaw0 = f.yaw; f.y0 = f.y; f.tip0 = f.tip; f.k1 = f.k; f.h = h; this.spot(c, f, T, w0); f.tx = w0.x; f.tz = w0.z; f.tyaw = w0.yaw; }
  place(c) {
    const { dt, size: s, o } = c, g = this.g, G = this.gal, more = L(1, GALLOP.fold, G), V = hypot(this.vx, this.vz), run = S(2, 4, V), going = V > .06 || abs(this.om) > .12;
    for (let i = 0; i < 4; i++) {
      const f = this.feet[i], set = f.front ? FRONT : HIND, D = f.front ? g.front : g.hind, air = 1 - D, par = f.b[0].parent;
      const l = frac(c.phase - this.mid(f) + .5) - .5; const into = l + air / 2, left = air / 2 - l, inside = into >= 0 && left > 0; if (!inside) f.done = false;
      if (i === 0 || i === 2) { M4.copy(par.matrixWorld).invert(); qc.copy(o.quaternion); if (par.parent && par.parent.home) { if (par.parent.parent && par.parent.parent.home) qc.multiply(par.parent.parent.quaternion); qc.multiply(par.parent.quaternion); } qc.multiply(par.quaternion); }
      const ask = c.hold[f.n]; f.cap = ask <= 0 ? 1 : f.held && ask < .999 || f.cap < 1 && ask < f.was ? 0 : Math.min(1, f.cap + dt / .12); f.was = ask; const hold = c.hold[f.n] = Math.min(ask, f.cap); if (hold > .999) { f.held = true; continue; }
      if (f.held) { f.held = false; if (f.y > .012 || going && f.err > .15) { this.lift(c, f, clamp(.12 + f.y * .9 + f.err * .3, .12, .34), going ? .02 : .012); f.done = true; f.free = true; } else { f.up = 0; f.y = 0; f.since = 9; f.done = false; } f.want = f.k; f.load = 0; f.eased = true; }
      const beyond = !f.up && f.err > .29 + V * dt, late = beyond && left < .16 * g.f;
      if (!f.up && !f.done && (beyond || inside && into < air * .45 && (going || f.err > .022))) { const far = going ? 1 : S(0, .22, f.err); this.lift(c, f, clamp(late ? .22 : Math.max(air, left) / Math.max(g.f, .5), .12, .42), L(L(L(.014, LIFT[0], far), LIFT[1], run), GALLOP.lift, G), inside ? clamp(into / air, 0, .08) : 0); f.free = late; f.done = true; }
      if (f.up) {
        const rate = f.free || !this.step ? dt / f.T : left <= 0 ? dt / .06 : clamp((1 - f.u) * this.step / Math.max(left + this.step, 1e-4), dt / .45, dt / .11); if (!f.now || f.free) f.u = Math.min(1, f.u + rate); f.now = false; const u = f.u, rest = f.free || !(left > 0) || !this.step ? (1 - u) * f.T : Math.min(f.T, left / Math.max(g.f, .5)), stand = going ? D / Math.max(g.f, .5) : 0;
        if (u < .86) { this.spot(c, f, rest + stand * (this.vz < 0 ? 1 - set.ahead : set.ahead), w0); const k = f.u < .5 ? 1 : 1 - Math.exp(-dt * 40 * (1 - S(.5, .86, u))); f.tx = L(f.tx, w0.x, k); f.tz = L(f.tz, w0.z, k); f.tyaw = L(f.tyaw, w0.yaw, k); }
        const m0 = clamp((u - .02) / L(.93, .97, run), 0, 1), m = f.front && G ? m0 + GALLOP.early * G * sin(PI * m0) : m0, k = L(m * m * (3 - 2 * m), m, .33 * run), up = sin(PI * u ** .88) ** L(1, .7, run);
        f.x = L(f.x0, f.tx, k); f.z = L(f.z0, f.tz, k); f.yaw = L(f.yaw0, f.tyaw, k); f.y = f.h * s * up + f.y0 * (1 - S(0, 1, u)); const big = clamp(f.h / LIFT[0], 0, 1), fold = L(FOLD[0], FOLD[1], run) * big; f.tip = L(f.tip0, fold, S(0, .34, u)) * (1 - S(.36, .93, u)); f.want = u < .47 ? L(f.k1, L(f.k0, L(set.fold[0], set.fold[1], run) * more, big), S(0, .47, u)) : L(L(f.k0, L(set.fold[0], set.fold[1], run) * more, big), set.down, S(.47, .97, u)); f.load = L(f.load, 0, 1 - Math.exp(-dt * 30)); f.since = 0; f.stand = Math.max(.12, stand || .4);
        if (u >= 1) { f.up = 0; f.y = 0; f.tip = 0; f.free = false; }
      } else {
        const ax = f.x - this.x, az = f.z - this.z, back = f.home[1] - (ax * sin(this.yaw) + az * cos(this.yaw)) / s; f.since += dt; f.load = L(f.load, 1, 1 - Math.exp(-dt * (f.eased ? 9 : 22))); if (f.load > .96) f.eased = false; f.tip = L(f.tip, L(ROLL[0], ROLL[1], run) * S(.11, .30, back), 1 - Math.exp(-dt * 40)); f.y = 0;
      }
      qh.setFromAxisAngle(Y, f.yaw).multiply(qa.setFromAxisAngle(X, f.tip)); let low = 9; for (const p of f.sole.pts) { const y = p[1] * cos(f.tip) - p[2] * sin(f.tip); if (y < low) low = y; }
      v.set(f.sole.mid, f.sole.low, f.sole.tip).applyQuaternion(qh).multiplyScalar(-s); v.x += f.x; v.z += f.z; v.y = this.floor(c, f.x, f.z) + f.y - low * s; this.reach(f, v, set);
    }
  }
  take(c) {
    if (!this.feet.some(f => f.held)) return; c.o.updateMatrixWorld(true); for (const f of this.feet) if (f.held) {
      const e = f.b[2].matrixWorld; f.b[2].getWorldQuaternion(qh); v.set(0, 0, 1).applyQuaternion(qh); const yaw = atan2(v.x, v.z); f.yaw = this.yaw + atan2(sin(yaw - this.yaw), cos(yaw - this.yaw)); f.tip = asin(clamp(-v.y, -1, 1));
      w.set(f.sole.mid, f.sole.low, f.sole.tip).applyMatrix4(e); f.x = w.x; f.z = w.z; let low = 9; for (const p of f.sole.pts) low = Math.min(low, v.fromArray(p).applyMatrix4(e).y); f.y = Math.max(0, low - this.floor(c, f.x, f.z)); const q = f.b[1].quaternion; f.k = f.k0 + f.sg * 2 * atan2(q.x, q.w); f.up = 0; }
  }
  floor(c, x, z) { return c.ground ? c.ground(x, z) : 0; }
  reach(f, p, T) {
    const [b1, b2, b3] = f.b, h = b1.home, { A, D, y1, z1, y2, z2, X0, sg, k0, rest, long } = f; w.copy(p).applyMatrix4(M4); let x = w.x - h.x, y = w.y - h.y, z = w.z - h.z;
    const sx = soft((x - X0) * T.swing * .5, .02), sz = soft((z - f.Z0) * T.swing, T.side); x -= sx; z -= sz; const r = hypot(x, y, z) || .01, most = hypot(long, X0) - .0015;
    const push = f.load * T.give * sin(PI * clamp(f.since / (f.stand || 1) / .7, 0, 1)); let up = L(soft(sqrt(A * A + D * D + 2 * A * D * cos(f.want) + X0 * X0) - r, T.up), soft((rest - r) * T.share, T.up) - push, f.load);
    let len = r + up; const q = (len - most) / .003; len = q > 30 ? most : len - .003 * Math.log1p(Math.exp(Math.max(q, -30))); len = Math.max(len, .12); up = len - r;
    const st = soft(Math.max(0, -up - STRETCH[0]) * .6, STRETCH[1]), by = 1 + st / rest; up += st; const ux = -x / r * up, uy = -y / r * up, uz = -z / r * up; x -= ux; y -= uy; z -= uz;
    b1.position.set(h.x + sx + ux, h.y + uy, h.z + sz + uz); const l = sqrt(Math.max(1e-4, len * len - X0 * X0));
    const k = acos(clamp((l * l - A * A - D * D) / (2 * A * D), -1, 1)); f.k = k; const k2 = sg * (k - k0), ck = cos(k2), sk = sin(k2), e = T.knee;
    const vy = y1 + y2 * ck - z2 * sk, vz = z1 + y2 * sk + z2 * ck, qrel = qb.copy(qc).invert().multiply(qh), twist = clamp(2 * atan2(qrel.y, qrel.w), -.7, .7) * .5, wx = X0 * cos(twist) + vz * sin(twist), wz = vz * cos(twist) - X0 * sin(twist), m = hypot(wx, vy), roll = asin(clamp(x / m / by, -1, 1)) - atan2(wx, -vy), yy = wx * sin(roll) + vy * cos(roll), pitch = atan2(wz, -yy) - atan2(z, -y);
    qa.setFromAxisAngle(X, pitch); qa.multiply(Q1.setFromAxisAngle(Z, roll)).multiply(Q1.setFromAxisAngle(Y, twist)); b1.quaternion.copy(qa); b2.rotation.set(k2, 0, 0); b2.position.set(f.p1.x * by, (f.p1.y + e * sk) * by, (f.p1.z + e - e * ck) * by); b3.position.set(f.p2.x * by, y2 * by, f.p2.z * by);
    qc2.copy(qc).multiply(qa).multiply(b2.quaternion).invert(); b3.quaternion.copy(qc2.multiply(qh));
  }
}
const w0 = { x: 0, z: 0, yaw: 0 }, Q1 = new THREE.Quaternion(), qc2 = new THREE.Quaternion();
