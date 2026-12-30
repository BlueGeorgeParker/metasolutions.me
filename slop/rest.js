const OUT = .3;
const BREATHS = .34, PUFFED = 1.15;
const FLANK = .018, RIBS = .008;
const LOOK = .62;
const NOSE = .035;
const GAP = 1.6;
const CHANCE = { look: 5, sniff: 2, root: 2.4, shake: .7, sigh: .6 };
const SINK = -.01, HIP = .05, CHEST = .15, HEAD = .35, SLIDE = [-.08, .045], REACH = .045;
const CH = ['hipX', 'hipY', 'hipZ', 'hipRoll', 'neckX', 'neckY', 'headX', 'headY', 'headZ', 'down', 'push', 'twitch', 'shake', 'wag', 'tailX', 'tailY', 'deep', 'flickL', 'turnL', 'flickR', 'turnR'], K = Object.fromEntries(CH.map((n, i) => [n, i])), N = CH.length, EARS = K.flickL;
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t, clamp = (a, b, x) => Math.min(b, Math.max(a, x)), { sin, cos, PI } = Math;
function shapes(c) {
  const mesh = c.o.children.find(o => o.isSkinnedMesh), g = mesh && mesh.geometry; if (!g || !g.attributes.skinWeight) return null;
  if (!g.morphAttributes.position) {
    const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, n = P.count, M = c.M, legs = new Set(['FL', 'FR', 'BL', 'BR'].flatMap(k => [c.B[k], c.B[k + '2'], c.B[k + '3']])), was = g.clone().deleteAttribute('normal'); was.computeVertexNormals();
    const make = f => { const d = new Float32Array(n * 3), moved = P.array.slice(), v = [0, 0, 0]; for (let i = 0; i < n; i++) { let k = 1; for (let j = 0; j < 4; j++) if (legs.has(I.getComponent(i, j))) k -= W.getComponent(i, j); v[0] = v[1] = v[2] = 0; f(P.getX(i), P.getY(i), P.getZ(i), Math.max(0, k), v); for (let j = 0; j < 3; j++) moved[i * 3 + j] += d[i * 3 + j] = v[j]; }
      const m = was.clone(); m.attributes.position.array.set(moved); m.computeVertexNormals(); const q = m.attributes.normal.array, o = was.attributes.normal.array; for (let i = 0; i < q.length; i++) q[i] -= o[i]; m.dispose(); return [new P.constructor(d, 3), new P.constructor(q, 3)]; };
    const mid = (M.hip[1] + M.chest[1]) / 2, y0 = M.hip[0] - .06, out = (z0, wide, size, low) => (x, y, z, k, v) => { const a = k * Math.exp(-(((z - z0) / wide) ** 2)) * S(M.hip[0] + .17, y0 - .02, y) * size, r = Math.hypot(x, (y - y0) * .8) || 1; v[0] = a * x / r; v[1] = a * (y - y0) / r * low; };
    const all = [make(out(mid - .02, .17, FLANK, .55)), make(out(M.chest[1] - .06, .16, RIBS, .3)), make((x, y, z, k, v) => { const a = S(M.snout[1] - .075, M.snout[1] - .012, z); v[1] = a * .01; v[2] = a * .002; })];
    g.morphTargetsRelative = true; g.morphAttributes.position = all.map(a => a[0]); g.morphAttributes.normal = all.map(a => a[1]); was.dispose();
  }
  mesh.updateMorphTargets(); return mesh.morphTargetInfluences;
}
export class Stand {
  constructor(c) {
    this.shape = shapes(c); this.x = new Float64Array(N); this.v = new Float64Array(N); this.a = new Float64Array(N); this.to = new Float64Array(N); this.k = new Float64Array(N * 6); this.T = new Float64Array(N); this.e = new Float64Array(N); this.keys = [];
    let lo = 0, hi = 1.1; for (let i = 0; i < 20; i++) { this.bend = (lo + hi) / 2; if (this.height(c.M, 1) > NOSE) lo = this.bend; else hi = this.bend; }
    this.last = NaN; this.puff = 0; this.wake(c);
  }
  height(M, d) { let a = 0, y = M.hip[0] + SINK * d; const add = (p, q, turn, up = 0, on = 0) => { a += turn; y += (q[0] - p[0] + up) * cos(a) - (q[1] - p[1] + on) * sin(a); }; add(M.hip, M.chest, HIP * d); add(M.chest, M.neck, CHEST * d, SLIDE[0] * d, SLIDE[1] * d); add(M.neck, M.head, this.bend * d, 0, REACH * d); add(M.head, M.snout, HEAD * d); return y; }
  wake(c) { this.seed = (c.look * 7919 + Math.floor(c.t * 997) * 31 + 17) | 0; const r = () => this.lot(); for (let i = 0; i < 5; i++) r(); this.x.fill(0); this.v.fill(0); this.a.fill(0); this.to.fill(0); this.T.fill(0); this.keys.length = 0; this.rate = BREATHS * (.85 + .3 * r()); this.keen = .75 + .6 * r(); this.chance = Object.entries(CHANCE).map(([n, w]) => [n, w * (.6 + .8 * r())]);
    this.breath = r(); this.ph = r() * 6; this.sh = 0; this.wg = 0; this.free = 0; this.level = -1; this.did = ''; this.side = r() < .5 ? 1 : -1; this.next = { head: .4 + 1.5 * r(), weight: 2 + 4 * r(), tail: 1 + 3 * r(), L: 1 + 4 * r(), R: 1 + 5 * r() }; }
  lot() { let t = this.seed = (this.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  from(a, b) { return a + (b - a) * this.lot(); }
  gap(mean) { return Math.min(mean * 3.2, mean * .25 - mean * .75 * Math.log(1 - this.lot())); }
  go(i, to, T) { const k = this.k, j = i * 6, x = this.x[i], v = this.v[i] * T, a = this.a[i] * T * T, h = to - x; k[j] = x; k[j + 1] = v; k[j + 2] = a / 2; k[j + 3] = 10 * h - 6 * v - 1.5 * a; k[j + 4] = -15 * h + 8 * v + 1.5 * a; k[j + 5] = 6 * h - 3 * v - .5 * a; this.T[i] = T; this.e[i] = 0; this.to[i] = to; }
  key(at, T, ...pairs) { for (let i = 0; i < pairs.length; i += 2) this.keys.push({ at, T, i: K[pairs[i]], to: pairs[i + 1] }); }
  run(dt) {
    const q = this.keys; let n = 0; for (let i = 0; i < q.length; i++) { const o = q[i]; o.at -= dt; if (o.at <= 0) this.go(o.i, o.to, o.T); else q[n++] = o; } q.length = n;
    for (let i = 0; i < N; i++) { const T = this.T[i]; if (!T) continue; const s = Math.min(1, (this.e[i] += dt) / T), j = i * 6, k = this.k, a = k[j], b = k[j + 1], c = k[j + 2], d = k[j + 3], e = k[j + 4], f = k[j + 5];
      if (s === 1) { this.x[i] = this.to[i]; this.v[i] = this.a[i] = this.T[i] = 0; } else { this.x[i] = a + s * (b + s * (c + s * (d + s * (e + s * f)))); this.v[i] = (b + s * (2 * c + s * (3 * d + s * (4 * e + s * 5 * f)))) / T; this.a[i] = (2 * c + s * (6 * d + s * (12 * e + s * 20 * f))) / T / T; } }
  }
  drop(T) { this.keys = this.keys.filter(o => o.i >= EARS); for (let i = 0; i < EARS; i++) if (this.x[i] || this.T[i]) this.go(i, 0, T); }
  gaze(at, y, x, T, z = 0) {
    this.key(at, T, 'headY', y * .6, 'headZ', z); this.key(at + T * .12, T * 1.25, 'neckY', y * .43); this.key(at, T * .5, 'headX', x * .55 + .035); this.key(at + T * .5, T * .8, 'headX', x * .55); this.key(at, T * 1.2, 'neckX', x * .45); this.key(at + T, .28, 'headY', y * .55); }
  idle(at, T) { this.gaze(at, this.from(-.12, .12), this.from(.1, .34), T); }
  look(small) {
    const was = this.x[K.neckY] + this.x[K.headY], side = Math.abs(was) > .15 && this.lot() < .7 ? -Math.sign(was) : this.lot() < .5 ? -1 : 1, y = side * this.from(.35, 1) * LOOK * small, T = this.from(.2, .27) + Math.abs(y - was) * .22, x = this.from(-.06, .3) * small;
    this.key(0, .12, 'headY', this.x[K.headY] - (y - was) * .05); this.gaze(.1, y, x, T, side * this.from(-.05, .09) * small); let t = .1 + T; const near = side > 0 ? 'L' : 'R', s = near === 'L' ? -1 : 1;
    this.key(.02, .16, 'turn' + near, s * .3); this.key(t + this.from(.3, 1.4), .3, 'turn' + near, 0);
    t += this.from(.7, 3.2); if (this.lot() < .5) { const b = this.from(-.16, .16) * small; this.gaze(t, clamp(-LOOK, LOOK, y + b), x + this.from(-.1, .1), .17); t += this.from(.5, 2); }
    if (this.lot() < .6) { this.idle(t, .42); t += .5; } return t; }
  sniff() {
    const y = this.from(-.3, .3); this.key(0, .16, 'headX', this.x[K.headX] + .06); this.gaze(.13, y, -.13, .3); let t = .5; const n = 2 + (this.lot() * 3 | 0);
    for (let i = 0; i < n; i++) { const d = this.from(.35, .8); this.key(t, .07, 'twitch', this.from(.7, 1)); this.key(t + d, .1, 'twitch', 0); if (i) this.key(t, .2, 'headY', y * .55 + this.from(-.12, .12), 'headX', this.from(-.12, .0)); t += d + this.from(.12, .5); }
    this.idle(t, .5); return t + .6; }
  root() {
    const n = 3 + (this.lot() * 6 | 0); let y = this.from(-.2, .2), t = .72; this.key(0, .2, 'neckX', this.x[K.neckX] - .05, 'headX', this.x[K.headX] + .1); this.key(.14, .62, 'down', 1, 'neckX', 0, 'headX', 0, 'headZ', 0); this.key(.14, .5, 'headY', y * .5, 'neckY', y * .5); this.key(.5, .3, 'twitch', .5);
    this.key(t, .1, 'twitch', .8); this.key(t + .3, .15, 'twitch', .25); t += this.from(.3, .6);
    for (let i = 0; i < n; i++) { const f = this.from(.6, 1.05), T = this.from(.17, .24); this.key(t, .1, 'push', -.16); this.key(t + .09, T, 'push', f); this.key(t + .06, T + .06, 'hipZ', .016 * f); this.key(t + .09 + T + .04, .27, 'push', 0, 'hipZ', 0); t += T + this.from(.38, .55);
      if (this.lot() < .45) { y = clamp(-.3, .3, y + this.from(-.22, .22)); this.key(t - .22, .3, 'headY', y * .5, 'neckY', y * .5, 'headZ', this.from(-.09, .09)); } if (this.lot() < .3) { this.key(t, .08, 'twitch', .9); this.key(t + .35, .1, 'twitch', .25); t += this.from(.4, .9); } }
    this.key(t, .15, 'twitch', 0); this.key(t, .7, 'down', 0); this.idle(t + .2, .55); return t + .9; }
  shakeHead() { this.key(0, .24, 'headX', .3, 'neckX', .14); this.key(0, .25, 'headY', 0, 'neckY', 0); const d = this.from(.55, .8); this.key(.17, .16, 'shake', 1); this.key(.17 + d, .34, 'shake', 0); this.idle(.4 + d, .4); return 1 + d; }
  sigh() { this.key(0, 1.1, 'deep', 1, 'headX', -.03); this.key(1.25, .75, 'deep', 0, 'hipY', -.006, 'neckX', .2, 'headX', .22); this.key(2.4, .8, 'hipY', 0); return 3; }
  shiftWeight() { const s = this.side = this.x[K.hipX] ? -Math.sign(this.x[K.hipX]) : this.side, f = this.lot() < .25 ? 0 : this.from(.6, 1), T = this.from(.5, .75); this.key(0, .22, 'hipX', this.x[K.hipX] - s * .004); this.key(.18, T, 'hipX', s * .026 * f, 'hipRoll', s * .032 * f); this.key(.18, T * .5, 'hipY', .003); this.key(.18 + T * .5, T * .7, 'hipY', -.004 * f); }
  swish() { const n = this.from(.5, 1.8); if (this.lot() < .65) { this.key(0, .18, 'wag', this.from(.5, 1)); this.key(n, .4, 'wag', 0); } this.key(0, .35, 'tailX', this.from(-.35, .3), 'tailY', this.from(-.25, .25)); }
  flick(ear) { const f = 'flick' + ear; let t = 0; for (let i = this.lot() < .4 ? 2 : 1; i--; t += this.from(.2, .28)) { const h = this.from(.45, .85); this.key(t, .075, f, h); this.key(t + .08, .13, f, -h * .16); this.key(t + .21, .16, f, 0); } if (this.lot() < .4) { const s = ear === 'L' ? 1 : -1; this.key(t, .2, 'turn' + ear, s * this.from(-.3, .3)); this.key(t + this.from(1, 4), .35, 'turn' + ear, 0); } }
  pose(c, p) {
    const { dt, t } = c; if (!(Math.abs(t - this.last - dt) < 1)) this.wake(c); this.last = t;
    const calm = c.act === 'sit' || c.act === 'lie', level = c.w > .05 || c.dunk > .01 || c.act && !calm ? 0 : calm ? 1 : 2, n = this.next, x = this.x;
    if (level !== this.level) { if (level < this.level || level === 1) this.drop(level ? .5 : OUT + .08 * this.x[K.down]); this.level = level; this.free = 0; n.head = Math.max(Math.min(n.head, 2), level && .4); this.up = false; }
    this.free += dt;
    if (level) {
      if (!this.up && this.free > OUT) { this.up = true; if (level === 2) this.idle(0, .8); n.head = Math.max(n.head, .9); }
      if ((n.head -= dt) < 0) { let w = 0, k = 'look'; if (level === 2) { for (const [m, v] of this.chance) w += m === this.did && m !== 'look' ? 0 : v; w *= this.lot(); for (const [m, v] of this.chance) if (!(m === this.did && m !== 'look') && (w -= v) <= 0) { k = m; break; } } this.did = k; n.head = (k === 'shake' ? this.shakeHead() : this[k](level === 2 ? 1 : .5)) + this.gap(GAP / this.keen) * (level === 2 ? 1 : 2); }
      if (level === 2 && (n.weight -= dt) < 0) { this.shiftWeight(); n.weight = 1.5 + this.gap(5); }
      if ((n.tail -= dt) < 0) { if (level === 2) this.swish(); n.tail = 1.5 + this.gap(3.5); }
    }
    if ((n.L -= dt) < 0) { this.flick('L'); n.L = 1 + this.gap(4.5) * (level ? 1 : 1.6); if (this.lot() < .15) n.R = Math.min(n.R, .12); } if ((n.R -= dt) < 0) { this.flick('R'); n.R = 1 + this.gap(5) * (level ? 1 : 1.6); }
    this.run(dt);
    this.puff = L(this.puff, c.run, 1 - Math.exp(-dt / (c.run > this.puff ? 5 : 10))); const e = this.puff, tw = x[K.twitch], deep = x[K.deep]; this.breath = (this.breath + dt * L(this.rate, PUFFED, e) * (1 + tw * .6) * (1 - .8 * S(0, .5, deep))) % 1;
    const b = this.breath, wave = b => S(0, .4, b) * (1 - S(.42, L(.82, 1, e), b)), air = Math.max(wave(b) * (1 + e * .5) * (1 - tw * .4), deep * 1.7), ribs = Math.max(wave((b + .93) % 1), deep * 1.6), s = this.shape;
    if (s) { s[0] = air; s[1] = ribs; } p.turn('neck', -air * .008); p.turn('head', air * .004);
    this.ph = (this.ph + dt * 41) % (2 * PI); this.wg = (this.wg + dt * 17) % (2 * PI); const shake = x[K.shake]; this.sh = shake ? this.sh + dt * 32 : 0;
    const d = x[K.down], push = x[K.push], sway = level ? sin(t * .9 + c.look) * .0016 : 0, wob = sin(this.ph) + .5 * sin(this.ph * 2 + 1), roll = shake * sin(this.sh), late = shake * sin(this.sh - 1.2);
    if (s) s[2] = tw * wob * .8 + push * .5;
    let lift = 0; if (d > 0 && c.ground) { const o = c.o, a = o.rotation.y; lift = clamp(-.08, .1, c.ground(o.position.x + sin(a) * .5, o.position.z + cos(a) * .5) - o.position.y) * d * 5; }
    p.shift('hip', x[K.hipX] + sway, x[K.hipY] + SINK * d, x[K.hipZ]); p.turn('hip', HIP * d, 0, x[K.hipRoll]); p.turn('chest', CHEST * d + push * .015, (x[K.neckY]) * .12, -x[K.hipRoll] * .7 + roll * .02);
    p.shift('neck', 0, SLIDE[0] * d + push * .012, SLIDE[1] * d + push * .02); p.shift('head', 0, 0, REACH * d);
    p.turn('neck', x[K.neckX] + this.bend * d - push * .13 - lift, x[K.neckY], roll * .1); p.turn('head', x[K.headX] + HEAD * d - push * .27 + tw * sin(this.ph) * .012, x[K.headY] + shake * cos(this.sh) * .06, x[K.headZ] + roll * .24);
    const fl = x[K.flickL], fr = x[K.flickR]; p.turn('earL', fl * .45 + Math.abs(late) * .2, x[K.turnL], -fl + late * .75); p.turn('earR', fr * .45 + Math.abs(late) * .2, x[K.turnR], fr + late * .75);
    p.turn('tail', x[K.tailX], x[K.tailY] + x[K.wag] * sin(this.wg) * .55 + late * .3, x[K.wag] * cos(this.wg) * .15);
  }
}
