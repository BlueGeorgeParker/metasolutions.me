const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t, fall = (a, b, n, x) => Math.min(1, Math.max(0, (x - a) / (b - a))) ** n, R = (a, b) => L(a, b, Math.random());
const STEP = 1 / 120;
const HIP = .045, CHEST = 0, SINK = .008, AHEAD = .17, RISE = .01;
const NECK = .62, REACH = .03;
const THUD = .022;
const BITE = .095, EARS = [-.5, .3];
const LIFT = .11;
const UP = .6;
const SPRING = { chest: [15, .55], neck: [21, .5], head: [25, .5], lift: [20, .8], thud: [22, .5], push: [15, .7], deep: [19, .75], heave: [15, .55], side: [17, .62], roll: [18, .5], nod: [18, .65], bite: [12, 1], wag: [6, 1], earX: [15, .28], earLz: [17, .24], earRz: [19, .24] };
const N = Object.fromEntries(Object.keys(SPRING).map((k, i) => [k, i])), K = Object.values(SPRING);
const ACTS = {
  gobble: { s: [.35, .75], push: .008, deep: -.02, heave: 0, nod: .07, side: .1, roll: .1, bite: 1, flip: 0 },
  shove: { s: [.28, .45], push: .05, deep: -.045, heave: -.018, nod: -.1, side: .12, roll: .12, bite: .4, flip: 0 },
  drag: { s: [.45, .75], push: .025, deep: -.035, heave: -.01, nod: .03, side: .36, roll: -.22, bite: .55, flip: 1 },
  toss: { s: [.28, .4], push: 0, deep: -.008, heave: .02, nod: -.16, side: .34, roll: .55, bite: .15, flip: 1 },
  swallow: { s: [.35, .6], push: -.004, deep: -.004, heave: .012, nod: -.04, side: .02, roll: 0, bite: 0, flip: 0 } };
const FIRST = ['gobble', 'toss', 'shove', 'gobble', 'drag', 'swallow'], THEN = ['gobble', 'gobble', 'shove', 'shove', 'drag', 'drag', 'toss', 'swallow'];
export class Dunk {
  constructor(c) { this.x = new Float64Array(K.length); this.v = new Float64Array(K.length); this.to = new Float64Array(K.length); this.was = new Float64Array(K.length); this.u = 0; this.jaw = 0; this.quiet = true; this.start(); }
  start() { this.n = 0; this.left = 0; this.act = ACTS.gobble; this.hand = 1; this.chew = 0; this.rate = 4.5; this.hard = 1; this.aim = this.lean = 0; this.gulp = 9; this.k = 1; this.half = -1; }
  next() {
    let name = this.n < FIRST.length ? FIRST[this.n] : THEN[Math.random() * THEN.length | 0]; if (ACTS[name] === this.act && name !== 'gobble') name = 'gobble'; const a = ACTS[name]; this.n++;
    this.act = a; this.half = this.n <= FIRST.length ? L(a.s[0], a.s[1], R(0, .4)) : R(a.s[0], a.s[1]); this.left += this.half; this.half = a.flip ? this.half * R(.4, .55) : -1; if (name === 'toss' || name === 'drag' || Math.random() < .5) this.hand = -this.hand;
    this.k = R(.7, 1.1); this.rate = R(4, 5.6); if (name === 'swallow') this.gulp = -.1;
  }
  pose(c, p) {
    const { t, dt, M } = c, { x, v, to, was } = this;
    if (!c.dunk && this.quiet) return;
    const u = .5 - Math.sin(Math.asin(Math.max(-1, Math.min(1, 1 - 2 * c.dunk))) / 3); this.u = Math.max(u, this.u - dt / UP); const q = this.u, eat = c.shake;
    was.set(to);
    to[N.lift] = S(0, .2, q) * (1 - S(.18, .42, q)); to[N.chest] = fall(.1, .72, 1.7, q); to[N.neck] = fall(.2, .77, 1.8, q); to[N.head] = fall(.3, .82, 2, q);
    to[N.thud] = S(.4, .75, q) * (1 - S(.8, 1, q));
    if (eat) { this.left -= dt; while (this.left <= 0) this.next(); } else if (this.n) this.start();
    const a = this.act, k = this.k * eat, s = (this.left < this.half ? -1 : 1) * this.hand * k; to[N.push] = a.push * k; to[N.deep] = a.deep * k; to[N.heave] = a.heave * k; to[N.nod] = a.nod * k; to[N.side] = a.side * s + this.aim * a.bite * eat * .13; to[N.roll] = a.roll * s + this.lean * a.bite * eat * .16; to[N.bite] = a.bite * eat; to[N.wag] = eat * (a.bite * .6 + .4);
    const pitch = x[N.chest] * (HIP + CHEST) + (x[N.neck] * NECK + x[N.head] * (1 - NECK)) * c.dip + x[N.nod] + this.jaw * 1.2, tilt = x[N.roll] + x[N.side] * .5; to[N.earX] = pitch; to[N.earLz] = tilt; to[N.earRz] = tilt;
    const n = Math.max(1, Math.ceil(dt / STEP - 1e-6)), h = dt / n; let most = 0;
    for (let i = 0; i < K.length; i++) { const w = K[i][0], z = 2 * K[i][1] * w; for (let j = 1; j <= n; j++) { v[i] = (v[i] + h * w * w * (L(was[i], to[i], j / n) - x[i])) / (1 + h * z); x[i] += v[i] * h; } most = Math.max(most, Math.abs(x[i]) + Math.abs(v[i]) * .1); }
    this.quiet = !c.dunk && !this.u && most < 1e-4; if (this.quiet) { x.fill(0); v.fill(0); to.fill(0); this.jaw = 0; }
    this.chew += dt * this.rate; if (this.chew >= 1) { this.chew %= 1; this.hard = R(.55, 1.2); this.aim = R(-1, 1); this.lean = R(-1, 1); } this.gulp += dt; const g = this.gulp / .3, gulp = g > 0 && g < 1 ? Math.sin(g * Math.PI) ** 2 * eat : 0;
    const ph = this.chew * 6.2832, bite = this.jaw = Math.sin(ph + .6 * Math.sin(ph)) * x[N.bite] * this.hard * BITE;
    const A = HIP + CHEST, tn = A + c.dip * NECK, th = A + c.dip, turnY = (y, z, r) => y * Math.cos(r) - z * Math.sin(r), turnZ = (y, z, r) => y * Math.sin(r) + z * Math.cos(r);
    const nz = Math.max(.08, turnZ(M.head[0] - M.neck[0], M.head[1] - M.neck[1], tn)), ry = turnY(M.snout[0] - M.head[0], M.snout[1] - M.head[1], th), rz = turnZ(M.snout[0] - M.head[0], M.snout[1] - M.head[1], th);
    const nod = x[N.nod] + bite - gulp * .1, sy = x[N.deep] - Math.max(0, bite) * .12, heave = x[N.heave] + bite * .05, neck = -(sy - heave + nod * rz) / nz, push = x[N.push] + bite * .12 - x[N.nod] * ry * .6;
    const sway = x[N.wag] * (Math.sin(t * 5.3) * .6 + Math.sin(t * 8.9 + 1) * .4), side = x[N.side], roll = x[N.roll], lift = x[N.lift], C = x[N.chest];
    p.shift('hip', sway * .013, C * RISE + lift * .003, C * AHEAD - lift * .01 + push * .45); p.shift('chest', side * .02, -C * SINK - x[N.thud] * THUD + heave, push * .55);
    p.turn('hip', C * HIP - lift * .012, sway * .05 - side * .06, sway * .045); p.turn('chest', C * CHEST - lift * .025 + gulp * .012, -sway * .06 + side * .16, -sway * .048 + roll * .1);
    p.shift('head', 0, 0, x[N.neck] * REACH); p.turn('neck', x[N.neck] * c.dip * NECK - lift * LIFT * .6 + neck, side * .4, roll * .25); p.turn('head', x[N.head] * c.dip * (1 - NECK) - lift * LIFT * .6 + nod - neck, side * .45, roll * .65);
    const far = q => .95 * Math.tanh(q / .95), ex = far((x[N.earX] - pitch) * 1.1), l = far((x[N.earLz] - tilt) * 1.5), r = far((x[N.earRz] - tilt) * 1.5), out = Math.abs(ex) * .35 + C * EARS[1];
    p.turn('earL', ex + C * EARS[0], 0, l + out); p.turn('earR', ex + C * EARS[0], 0, r - out);
    const mad = x[N.wag] * (.7 + .3 * Math.sin(t * 2.7)); p.turn('tail', Math.sin(t * 13 + 2 * Math.sin(t * 2.3)) * .2 * mad, Math.sin(t * 21 + 1.5 * Math.sin(t * 3.1)) * .6 * mad, Math.sin(t * 21 - .9 + 1.5 * Math.sin(t * 3.1)) * .3 * mad);
  }
}
