import * as THREE from 'three';
import { B } from './skin.js?v=fbba197a';
const IN = .13, OUT = .3;
const BEAT = 60 / 110;
const EAR = { speed: 21, damp: .3, most: .95 };
const FOLD = 2.27;
const HANG = .012;
const WRIST = .056;
const TAKE = .1, GIVE = .2;
const TOE = { FL: [.075, .104], FR: [.075, .062], BL: [.056, .067], BR: [.056, .067] };
export const EMOTES = { yes: { title: 'Yes', length: 1.9 }, no: { title: 'No', length: 1.8 }, wiggle: { title: 'Wiggle', length: 2.4 }, squeal: { title: 'Squeal', length: 2.3 }, bow: { title: 'Bow', length: 2.9 }, wave: { title: 'Wave', length: 3 }, stomp: { title: 'Stomp', length: 3 }, dance: { title: 'Dance', length: 4 } };
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t, sin = Math.sin, TAU = Math.PI * 2;
const hump = (a, b, c, d, t) => S(a, b, t) * (1 - S(c, d, t));
const slope = (a, i) => (a[i + 3] - a[i + 1]) / (a[i + 2] - a[i]), bend = (a, i) => { if (i < 2 || i > a.length - 4) return 0; const p = slope(a, i - 2), q = slope(a, i); return p * q <= 0 ? 0 : 2 * p * q / (p + q); };
function K(a, t) {
  if (t <= a[0]) return a[1]; const n = a.length; if (t >= a[n - 2]) return a[n - 1]; let i = 0; while (t > a[i + 2]) i += 2;
  const h = a[i + 2] - a[i], u = (t - a[i]) / h, v = u * u, w = v * u; return (2 * w - 3 * v + 1) * a[i + 1] + (w - 2 * v + u) * h * bend(a, i) + (3 * v - 2 * w) * a[i + 3] + (w - v) * h * bend(a, i + 2);
}
const NOD = [0, 0, .2, -.26, .42, .5, .64, -.2, .86, .48, 1.08, -.14, 1.3, .36, 1.58, -.03, 1.9, 0];
const HIT = [.52, 1.04, 1.56], PAW = { y: [.12, 0, .4, .15], z: [.12, 0, .4, .12], tip: [.12, 0, .3, .5, .4, .1] };
HIT.forEach((t, i) => { const last = i === 2; PAW.y.push(t, 0, t + .17, 0); PAW.z.push(t, .1, t + .2, -.13); PAW.tip.push(t, 0, t + .1, .05, t + .2, .55); if (last) { PAW.y.push(t + .32, .06, t + .5, 0); PAW.z.push(t + .5, 0); PAW.tip.push(t + .3, .7, t + .48, 0); } else { PAW.y.push(t + .3, .13, t + .41, .15); PAW.z.push(t + .41, .12); PAW.tip.push(t + .28, .95, t + .42, .1); } });
const FIRST = .42, HOPS = 6, DANCE = { x: [0, 0, .2, -.02], y: [0, 0, .17, -.045, .3, 0, .36, .03], nod: [0, 0, .2, .12, .34, -.12], left: [.24, 0, .34, .06], right: [.24, 0, .4, .1] };
for (let n = 0; n < HOPS; n++) { const t = FIRST + n * BEAT, s = n % 2 ? -1 : 1, on = s > 0 ? DANCE.left : DANCE.right;
  DANCE.x.push(t, s * .07, t + .16, s * .1); DANCE.y.push(t, -.012, t + .11, -.045, t + .31, 0, t + .43, .045); DANCE.nod.push(t - .02, -.06, t + .11, .2, t + .37, -.13); on.push(t, 0, t + .31, 0, t + .47, .11); if (n < HOPS - 1) on.push(t + BEAT + .12, .12); }
{ const t = FIRST + HOPS * BEAT; DANCE.x.push(t, 0); DANCE.y.push(t, -.012, t + .1, -.035, t + .28, 0); DANCE.nod.push(t, 0, t + .1, .1, t + .28, 0); DANCE.left.push(t, 0); DANCE.right.push(t, 0); }
const DO = {
  yes(t, w, e) {
    const n = K(NOD, t), late = K(NOD, t - .05), body = K(NOD, t - .03); const lift = hump(0, .25, 1.3, 1.8, t); e.turn('hip', w * (body * .07 - lift * .03)); e.turn('chest', w * (body * .12 - lift * .05)); e.turn('neck', w * (n * .7 - lift * .22)); e.turn('head', w * late * .72);
    e.tail(w * .15, w * hump(.1, .3, 1.4, 1.8, t) * sin(t * 15) * .3);
  },
  no(t, w, e) {
    const go = u => sin((u - .2) * TAU * 2.75) * hump(.2, .42, 1.15, 1.6, u) - .3 * hump(0, .17, .2, .36, u), a = go(t), b = go(t - .035), c = go(t + .03), low = hump(0, .25, 1.3, 1.75, t);
    e.turn('hip', -w * low * .03, -w * c * .08, w * c * .05); e.turn('chest', -w * low * .05, w * c * .14, -w * c * .05); e.turn('neck', -w * low * .24, w * a * .5, -w * a * .1); e.turn('head', -w * low * .1, w * b * .5, w * b * .2);
    e.tail(0, -w * go(t - .1) * .5);
  },
  wiggle(t, w, e) {
    const env = hump(.18, .5, 1.75, 2.2, t), a = sin((t - .2) * TAU * 2.6) * env, b = sin((t - .2) * TAU * 2.6 - .6) * env, up = hump(0, .4, 1.8, 2.35, t);
    e.shift('hip', w * a * .072, -w * up * .012, -w * up * .01); e.turn('hip', w * up * .05, -w * a * .19, -w * b * .1); e.turn('chest', w * up * .02, w * a * .165, w * b * .11);
    e.turn('neck', -w * up * .1, w * (a * .1 + up * .16), 0); e.turn('head', -w * up * .06 + w * env * sin((t - .2) * TAU * 5.2) * .05, w * (b * .12 + up * .2), w * b * .12);
    e.tail(-w * up * .35, w * env * sin(t * TAU * 5.2) * .95);
  },
  squeal(t, w, e) {
    const down = hump(0, .22, .24, .4, t), up = hump(.26, .44, 1.65, 2.2, t), shake = hump(.36, .5, 1.45, 1.85, t), q = sin(t * TAU * 9.3) * shake, r = sin(t * TAU * 7.1 + 1) * shake, puff = up * (.88 + .12 * sin(t * TAU * 1.7));
    e.shift('hip', w * r * .006, -w * (down * .025 + up * .012), w * (-down * .03 - up * .05)); e.turn('hip', w * (down * .05 - puff * .075), w * r * .012, w * q * .036); e.turn('chest', w * (down * .08 - puff * .06), 0, -w * q * .05);
    e.shift('neck', 0, w * up * .012, w * up * .035); e.turn('neck', w * (down * .3 - puff * .3), w * r * .03, w * q * .03); e.turn('head', w * (down * .25 - puff * .36) + w * q * .03, w * r * .045, w * r * .05);
    e.ears(-w * up * .55, w * r * .16); e.tail(-w * up * .4, w * q * .25); e.stuck(w * hump(0, .1, 1.9, 2.3, t));
  },
  bow(t, w, e) {
    const go = K([0, 0, .18, -.12, .62, 1.05, .78, 1, 1.95, 1, 2.1, 1.03, 2.55, -.03, 2.9, 0], t), wag = hump(.75, .95, 1.75, 2.05, t), a = sin((t - .75) * TAU * 2.2) * wag, look = hump(.45, .8, 1.95, 2.4, t);
    e.shift('hip', w * a * .035, 0, w * go * .03); e.turn('hip', w * go * .33, -w * a * .08, -w * a * .06); e.turn('chest', w * go * .05, w * a * .08, w * a * .07);
    e.turn('neck', -w * look * .2 + w * a * .02, w * a * .06); e.turn('head', -w * look * .26, w * a * .06, w * sin((t - .9) * TAU * 1.1) * wag * .16); e.tail(-w * look * .35, w * (wag * sin(t * TAU * 5) * .9));
    e.kneel('FL', w, hump(.1, .16, 2.55, 2.75, t), hump(.32, .6, 2, 2.36, t)); e.kneel('FR', w, hump(.1, .16, 2.55, 2.75, t), hump(.42, .7, 1.93, 2.28, t)); e.stuck(w * hump(0, .1, 2.6, 2.9, t));
  },
  wave(t, w, e) {
    const lean = K([0, 0, .16, -.18, .55, 1, 2.2, 1, 2.75, 0], t), up = hump(.3, .72, 2.1, 2.55, t), env = hump(.62, .8, 1.95, 2.2, t), a = sin((t - .7) * TAU * 2.1) * env, b = sin((t - .7) * TAU * 2.1 - .9) * env;
    e.shift('hip', -w * lean * .05, 0, -w * lean * .035); e.turn('hip', -w * lean * .1 + w * a * .008, w * lean * .05, w * (lean * .07 + b * .012)); e.turn('chest', -w * lean * .02, w * lean * .04, w * (lean * .04 + a * .015));
    e.turn('neck', -w * lean * .06, w * (lean * .12 + b * .03), w * lean * .05); e.turn('head', -w * lean * .05 + w * b * .03, w * (lean * .16 + b * .05), w * lean * .16); e.tail(0, w * env * sin(t * TAU * 3) * .5);
    e.bend('FL', w, hump(.2, .27, 2.5, 2.68, t), up, -1.38 + a * .22, -.85 + a * .3 - b * .65, -.4 + a * .3 - b * 1, .72 + a * .14); e.stuck(w * hump(0, .15, 2.6, 2.95, t));
  },
  stomp(t, w, e) {
    let hit = 0, rake = 0; for (const h of HIT) { hit += hump(h - .03, h + .035, h + .06, h + .26, t); rake += hump(h, h + .2, h + .22, h + .45, t); }
    const low = K([0, 0, .16, -.15, .46, .9, 1.9, 1, 2.08, 1.12, 2.24, -.3, 2.5, .12, 3, 0], t), back = hump(.1, .4, 1.9, 2.3, t), snort = hump(2.1, 2.2, 2.3, 2.7, t), q = sin(t * TAU * 8) * hump(2.14, 2.22, 2.3, 2.62, t);
    e.shift('hip', w * back * .05, -w * (back * .012 + hit * .02), w * (-back * .03 + rake * .035)); e.turn('hip', w * (back * .03 + hit * .055), -w * rake * .05, -w * (back * .05 - hit * .05)); e.turn('chest', w * (low * .07 + hit * .03), w * back * .03, -w * back * .03 + w * q * .02);
    e.turn('neck', w * (low * .38 + hit * .08), w * (rake * .05 - back * .04)); e.turn('head', w * (low * .12 + hit * .12) + w * q * .06, w * q * .07, w * (rake * .07 + q * .1)); e.ears(w * (back * .3 - snort * .5), 0); e.tail(-w * back * .3, w * back * sin(t * TAU * 3.8) * .55);
    e.step('FR', w, hump(.1, .15, 2.06, 2.2, t), -K(PAW.y, t) * .7, K(PAW.y, t), K(PAW.z, t), K(PAW.tip, t)); e.stuck(w * hump(0, .12, 2.5, 2.95, t));
  },
  dance(t, w, e) {
    const x = K(DANCE.x, t), y = K(DANCE.y, t), nod = K(DANCE.nod, t), side = x / .1, late = K(DANCE.x, t - .07) / .1, l = K(DANCE.left, t), r = K(DANCE.right, t), on = hump(.08, .16, 3.92, 4, t), a = .035 * hump(.26, FIRST, FIRST + 4.62 * BEAT, FIRST + 5.9 * BEAT, t), b = .035 * hump(.26, FIRST + .9 * BEAT, FIRST + 5.62 * BEAT, FIRST + 5.98 * BEAT, t);
    e.shift('hip', w * x, w * y, 0); e.hop(w * Math.max(0, y)); e.turn('hip', w * nod * .1, w * side * .05, -w * side * .1); e.turn('chest', -w * nod * .12, -w * side * .09, w * side * .02);
    e.turn('neck', w * nod * .7, w * late * .14, w * late * .06); e.turn('head', w * nod * .85, w * late * .16, w * late * .2); e.tail(-w * on * .3, -w * late * .9);
    e.step('FL', w, on, a + x * l * 4, l, l * .25, l * 5); e.step('BL', w, on, a + x * l * 4, l * .75, l * .2, l * 4); e.step('FR', w, on, x * r * 4 - b, r, r * .25, r * 5); e.step('BR', w, on, x * r * 4 - b, r * .75, r * .2, r * 4); e.stuck(w * hump(0, .1, 3.6, 4, t));
  },
};
const FEET = ['FL', 'FR', 'BL', 'BR'], X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), inv = new THREE.Matrix4(), m = new THREE.Matrix4(), T = new THREE.Vector3(), D = new THREE.Vector3(), one = new THREE.Vector3(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), R = new THREE.Quaternion(), side = new THREE.Quaternion();
const LEGGY = new Set(['bow', 'wave', 'stomp', 'dance']), arc = x => Math.acos(Math.min(1, Math.max(-1, x)));
export class Emotes {
  constructor(c) {
    this.now = ''; this.playing = [0, 1, 2, 3].map(() => ({ name: '', t: 0, w: 0 }));
    this.feet = Object.fromEntries(FEET.map(k => [k, { hold: 0, last: 0, state: 0, mix: 0, fresh: false, turned: false, from: [0, 1, 2].map(() => new THREE.Quaternion()), now: [0, 1, 2].map(() => new THREE.Quaternion()), x: 0, y: 0, z: 0, tip: 0, kneel: 0, bend: 0, a: 0, b: 0, c: 0, out: 0, at: new THREE.Vector3() }]));
    this.nod = this.yaw = 0; this.ear = { nod: 0, yaw: 0, v: 0, u: 0 }; this.was = [0, 0]; this.c = c; this.p = null;
    this.long = ['FL', 'BL'].map(k => c.b[B[k + '2']].home.length() + c.b[B[k + '3']].home.length() - .0005); this.tip = this.twist = this.roll = this.fold = this.right = this.rise = this.ahead = this.free = this.spare = 0; this.spare = Math.max(0, this.reach(c.M.front, c.M.footF, this.long[0], 0), this.reach(c.M.back, c.M.footB, this.long[1], 0));
  }
  turn(n, x, y = 0, z = 0) { this.nod += x; this.yaw += y; if (n === 'hip') { this.tip += x; this.twist += y; this.roll += z; } else if (n === 'chest') this.fold += x; this.p.turn(n, x, y, z); }
  shift(n, x, y, z) { if (n === 'hip') { this.right += x; this.rise += y; this.ahead += z; } this.p.shift(n, x, y, z); }
  tail(up, wag) { this.p.turn('tail', up, wag); }
  ears(down, swing) { this.p.turn('earL', down * .4, swing, -down); this.p.turn('earR', down * .4, swing, down); }
  hop(y) { this.free += y; }
  stuck(x) { this.c.stuck = Math.max(this.c.stuck, x); }
  hold(k, w, on) { const f = this.feet[k], h = Math.min(1, w * 3) * on; f.hold = Math.max(f.hold, h); return f; }
  step(k, w, on, x, y, z, tip) { const f = this.hold(k, w, on); f.x += w * x; f.y += w * y; f.z += w * z; f.tip += w * tip; }
  kneel(k, w, on, down) { const f = this.hold(k, w, on); f.kneel += w * down; }
  bend(k, w, on, how, a, b, c, out) { const f = this.hold(k, w, on), q = w * how; f.bend += q; f.a += q * a; f.b += q * b; f.c += q * c; f.out += q * out; }
  pose(c, p) {
    const { dt, act } = c; this.p = p;
    const wait = this.wait = LEGGY.has(act) && act !== this.now && (Math.abs(c.go) > .3 || c.feet.some(f => f.up || f.err > .08 || c.hold[f.n] > 0));
    if (act !== this.now && !wait) { this.now = act; if (DO[act]) { let s = this.playing[0]; for (const q of this.playing) if (q.w < s.w) s = q; s.name = act; s.t = -dt; s.w = 0; } }
    this.nod = this.yaw = this.tip = this.twist = this.roll = this.fold = this.right = this.rise = this.ahead = this.free = 0; for (const k of FEET) { const f = this.feet[k]; f.hold = f.x = f.y = f.z = f.tip = f.kneel = f.bend = f.a = f.b = f.c = f.out = 0; }
    let newest = null; for (const s of this.playing) if (s.name && s.name === act && (!newest || s.t < newest.t)) newest = s;
    for (const s of this.playing) { if (!s.name) continue; s.t += dt; s.w = s === newest ? Math.min(1, s.w + dt / IN) : s.w - dt / OUT; if (s.w <= 0 || s.t > EMOTES[s.name].length) { s.name = ''; s.w = 0; continue; } DO[s.name](s.t, S(0, 1, s.w), this); }
    const high = Math.max(this.reach(c.M.front, c.M.footF, this.long[0], this.fold), this.reach(c.M.back, c.M.footB, this.long[1], 0)) - this.spare; if (high > 0) p.shift('hip', 0, -high);
    for (const k of FEET) { const f = this.feet[k], mine = f.hold > f.last || f.hold > .99; f.last = f.hold; if (mine ? f.state !== 1 : f.state === 1) { f.fresh = !f.state; f.state = mine ? 1 : 2; f.mix = 0; f.turned = true; } if (!f.state) continue;
      f.mix = Math.min(1, f.mix + dt / (mine ? TAKE : GIVE)); if (!f.fresh) c.hold[k] = Math.max(c.hold[k], mine ? S(0, 1, f.mix) : 1 - S(0, .6, f.mix)); if (!mine && f.mix === 1) f.state = 0; }
    this.swing(c, p);
  }
  reach(top, foot, long, fold) {
    const { M } = this.c, y = M.legTop - M.hip[0], z = top[1] - M.hip[1], a = sin(this.tip), b = Math.cos(this.tip), dx = this.right - y * this.roll + z * this.twist, dz = top[1] - foot[2] + y * a + z * b - z + y * fold + this.ahead, high = M.legTop - foot[1] + (foot === M.footB ? HANG : 0);
    return high + y * b - z * a - y - (top[1] - M.chest[1]) * fold + this.rise - this.free + Math.abs(this.roll) * top[0] - Math.sqrt(Math.max(.01, long * long - dx * dx - dz * dz));
  }
  swing(c, p) {
    const e = this.ear, n = Math.min(60, Math.ceil(c.dt / .006)), h = c.dt / n, k = EAR.speed ** 2, d = 2 * EAR.damp * EAR.speed, [a, b] = this.was;
    for (let i = 1; i <= n; i++) { const x = L(a, this.nod, i / n), y = L(b, this.yaw, i / n); e.v += (k * (x - e.nod) - d * e.v) * h; e.nod += e.v * h; e.u += (k * (y - e.yaw) - d * e.u) * h; e.yaw += e.u * h; }
    this.was[0] = this.nod; this.was[1] = this.yaw; const f = EAR.most * Math.tanh((e.nod - this.nod) * 1.5 / EAR.most), g = EAR.most * Math.tanh((e.yaw - this.yaw) * 1.1 / EAR.most), out = Math.abs(g) * .35;
    p.turn('earL', f * .4, g * .6, -f + out + g * .7); p.turn('earR', f * .4, g * .6, f - out + g * .7);
  }
  place(c) { let any = false; for (const k of FEET) { const f = this.feet[k]; if (!f.state) continue; if (!any) { inv.copy(c.o.matrixWorld).invert(); any = true; } this.leg(c, k, f); } }
  leg(c, k, f) {
    const up = c.b[B[k]], low = c.b[B[k + '2']], foot = c.b[B[k + '3']], u = low.home, v = foot.home, l1 = Math.hypot(u.y, u.z), l2 = Math.hypot(v.y, v.z), front = k[0] === 'F', aside = u.x + v.x, a0 = Math.atan2(-u.z, -u.y), b0 = Math.atan2(-v.z, -v.y);
    if (f.fresh) { up.updateMatrixWorld(true); f.at.setFromMatrixPosition(foot.matrixWorld).applyMatrix4(inv); f.now[0].copy(up.quaternion); f.now[1].copy(low.quaternion); f.now[2].copy(foot.quaternion); f.fresh = false; }
    if (f.turned) { for (let i = 0; i < 3; i++) f.from[i].copy(f.now[i]); f.turned = false; }
    const mix = S(0, 1, f.mix), end = (o, i) => { o.quaternion.slerpQuaternions(f.from[i], R, mix); f.now[i].copy(o.quaternion); };
    const home = f.state === 1 ? mix : 1 - mix; low.position.lerp(low.home, home); foot.position.lerp(foot.home, home);
    if (f.state === 2) { [up, low, foot].forEach((o, i) => { R.copy(o.quaternion); end(o, i); }); return; }
    m.multiplyMatrices(inv, up.parent.matrixWorld).decompose(D, Q0, one); T.copy(up.position).applyMatrix4(m);
    const least = f.tip > 0 ? TOE[k][0] * Math.cos(f.tip) + TOE[k][1] * sin(f.tip) - TOE[k][0] : 0;
    D.set(f.at.x + f.x, f.at.y + Math.max(f.y, least), f.at.z + f.z).sub(T); const wide = Math.hypot(D.x, D.y); let out = Math.atan2(D.x, -D.y) - Math.asin(aside / wide); const down = Math.sqrt(wide * wide - aside * aside), r = Math.min(l1 + l2 - .0003, Math.max(Math.abs(l1 - l2) + .01, Math.hypot(down, D.z))), aim = Math.atan2(-D.z, down), s = front ? 1 : -1;
    let a = aim - s * arc((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r)), b = aim + s * arc((l2 * l2 + r * r - l1 * l1) / (2 * l2 * r)), tip = f.tip;
    const kneel = Math.min(1, f.kneel), bent = Math.min(1, f.bend), q = f.bend || 1;
    if (kneel) {
      a = L(a, -arc((T.y - WRIST) / l1), kneel); tip = L(tip, 2.5, kneel); b = L(b, Math.min(1.5, a + FOLD), kneel); const toe = TOE[k][0] * Math.cos(tip) + TOE[k][1] * sin(tip) - TOE[k][0] + f.at.y;
      b = Math.max(b, Math.min(a + FOLD, arc((T.y - l1 * Math.cos(a) - toe) / l2))); const deep = toe - (T.y - l1 * Math.cos(a) - l2 * Math.cos(b)); if (deep > 0) a = -arc(Math.cos(a) - deep / l1);
    }
    if (bent) { a = L(a, f.a / q, bent); b = L(b, f.b / q, bent); tip = L(tip, f.c / q, bent); out = L(out, f.out / q * Math.sign(up.home.x), bent); }
    side.setFromAxisAngle(Z, out); Q1.setFromAxisAngle(X, a - a0).premultiply(side); Q2.setFromAxisAngle(X, b - b0).premultiply(side); side.setFromAxisAngle(Z, out * Math.max(bent, kneel)); Q3.setFromAxisAngle(X, tip).premultiply(side);
    R.copy(Q0).invert().multiply(Q1); end(up, 0); R.copy(Q1).invert().multiply(Q2); end(low, 1); R.copy(Q2).invert().multiply(Q3); end(foot, 2);
  }
}
