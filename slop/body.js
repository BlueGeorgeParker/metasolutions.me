const FEET = { walk: { BL: 0, FL: .34, BR: .5, FR: .84 }, trot: { BL: 0, FL: .49, BR: .5, FR: .99 } };
const STAND = { walk: .52, trot: .30 };
const SINK = [.012, .02],
  HIPS = [.006, -.007], SHOULDERS = [.005, -.009],
  ROLL = [.042, .03], SWAY = [.014, .005],
  SWING = [.04, .03], BEND = [.022, .014];
const HIND = .21, FRONT = .705, FOLDED = .97,
  ROCK = [.03, .026], HOP = .008,
  ARCH = .13, HOLLOW = .05, THROW = .05, LOW = .2, HELD = .3;
const CARRY = [.24, .21], NOD = [.028, .012], NOD_AT = .11,
  LEVEL = .65;
const TIP = .085, TIP_AT = 9,
  LEAN = .14, LEAN_AT = 10,
  LOOK = .2, FOLLOW = .06, RUMP = .045, TURN_AT = 2.2;
const L = (a, b, t) => a + (b - a) * t, T = Math.PI * 2, soft = (x, most) => most * Math.tanh(x / most);
class Spring {
  constructor(beat, calm) { this.x = this.v = this.was = this.speed = 0; this.k = beat * T; this.a = calm * this.k; this.d = this.k * Math.sqrt(1 - calm * calm); }
  to(goal, dt) { const { k, a, d, v } = this, y = this.x - goal, e = Math.exp(-a * dt), c = Math.cos(d * dt), s = Math.sin(d * dt) / d; this.x = goal + e * (y * c + (v + a * y) * s); this.v = e * (v * c - (a * v + k * k * y) * s); return this.x; }
  hang(at, dt, goal = 0) { const s = (at - this.was) / dt; this.v -= s - this.speed; this.was = at; this.speed = s; return this.to(goal, dt); }
}
export class Body {
  constructor(c) {
    const M = c.M, s = this.s = { tip: new Spring(1.7, .42), lean: new Spring(1.5, .55), look: new Spring(2.4, .75), follow: new Spring(1.4, .7), rump: new Spring(1.1, .7),
      sling: new Spring(3.4, .6), wobble: new Spring(2.6, .28), nod: new Spring(2.6, .4), jowl: new Spring(4.2, .26), jowlSide: new Spring(3.4, .24), tailUp: new Spring(3.6, .16), tailSide: new Spring(2.3, .14),
      earL: new Spring(4.3, .45), earR: new Spring(4.7, .45), foldL: new Spring(3.7, .24), foldR: new Spring(4.0, .24) };
    this.go = 0; this.way = 0; this.loud = 1;
    this.long = M.chest[1] - M.hip[1];
    this.ear = [M.ear[0], M.ear[1] - M.neck[0], M.ear[2] - M.neck[1], M.ear[1] - M.hip[0], M.ear[2] - M.hip[1]];
  }
  pose(c, p) {
    const { w, run, go, turn } = c, s = this.s, dt = Math.max(c.dt, .001), mix = q => L(q[0], q[1], run) * w, W = FEET.walk, R = FEET.trot, mid = L(STAND.walk, STAND.trot, run) / 2;
    const at = n => (c.phase - L(W[n], R[n], run) - mid) * T, bl = at('BL'), br = at('BR'), fl = at('FL'), fr = at('FR'), twice = (a, b, o = 0) => (Math.cos(2 * a + o) + Math.cos(2 * b + o)) / 2, side = (a, b) => (Math.cos(a) - Math.cos(b)) / 2, reach = (a, b) => (Math.cos(a + mid * T) - Math.cos(b + mid * T)) / 2;
    const push = (go - this.go) / dt; this.go = go; const tip = s.tip.to(-soft(push * TIP / TIP_AT, TIP), dt);
    const lean = s.lean.to(soft(go * turn * LEAN / LEAN_AT, LEAN), dt), look = s.look.to(Math.tanh(c.turnTo / TURN_AT), dt), follow = s.follow.to(Math.tanh(turn / TURN_AT), dt), rump = s.rump.to(Math.tanh(turn / TURN_AT), dt);
    let back = -mix(SINK) + mix(HIPS) * twice(bl, br), front = -mix(SINK) + mix(SHOULDERS) * twice(fl, fr); front += soft(s.sling.hang(front, dt) * .3, .014);
    this.loud = Math.min(1, Math.max(0, this.loud + (c.leap ? -dt : dt) / .15)); const G = c.gallop * c.gallop * (3 - 2 * c.gallop), g = G * this.loud, trots = 1 - G, wave = (x, k = 1) => Math.cos((c.phase - x) * T * k), f0 = wave(FOLDED), fold = g * (f0 > 0 ? ARCH : HOLLOW) * f0;
    if (G) { back = L(back, -SINK[1] - this.loud * (ROCK[0] * wave(HIND) + HOP * wave((HIND + FRONT) / 2 - .25, 2)), G); front = L(front, -SINK[1] - this.loud * (ROCK[1] * wave(FRONT) + HOP * wave((HIND + FRONT) / 2 - .25, 2)), G); }
    const tilt = (back - front) / this.long, roll = trots * mix(ROLL) * (side(bl, br) * .62 + side(fl, fr) * .38), twist = trots * mix(ROLL) * (side(fl, fr) - side(bl, br)) * .12, sway = trots * mix(SWAY) * (side(bl, br) + side(fl, fr)) / 2 + lean * .3, swing = -trots * mix(SWING) * reach(bl, br), bend = trots * mix(BEND) * (reach(bl, br) - reach(fl, fr)) / 2, late = soft(s.wobble.hang(roll - lean, dt) * .3, .03), rolls = roll - lean + late;
    back += tip * (tip < 0 ? .38 : .12);
    p.shift('hip', sway, back - fold * this.long * .5, tip * .3); p.turn('hip', tilt + tip - fold, swing - RUMP * rump, rolls); p.turn('chest', fold * 1.7, bend + (FOLLOW + RUMP) * follow, twist);
    const high = back - (tilt + tip) * this.long, dip = trots * mix(NOD) * twice(fl, fr, (mid - NOD_AT) * 2 * T) + g * THROW * wave(FRONT + .08), loose = soft(s.nod.hang(-high * 1.6, dt), .1), low = mix(CARRY) + g * LOW, hold = LEVEL + g * HELD, yaw = (swing + bend) * LEVEL, neck = low * .6 + dip * .6 + loose * .6 - (tilt - fold + fold * 1.7 + tip * .5) * hold * .5, head = low * .4 + dip * .4 + loose * .4 - (tilt - fold + fold * 1.7 + tip * .5) * hold * .5;
    const fat = soft(s.jowl.hang(high, dt) * .35, .014), slew = soft(s.jowlSide.hang(sway + swing * .5 + rolls * .1 + look * .1, dt) * .35, .012);
    p.shift('neck', slew, fat); p.shift('head', -slew, -fat); p.turn('neck', neck, LOOK * look - yaw * .5, -rolls * LEVEL * .4 - look * .04); p.turn('head', head, LOOK * look - yaw * .5, -(rolls + twist) * LEVEL * .6 - look * .05);
    this.way += go * dt; const e = this.ear, nods = tilt + tip + neck + head, up = back - (tilt + tip) * e[4] - (neck + head) * e[2], fore = (tilt + tip) * e[3] + (neck + head) * e[1] + tip * .3 + this.way * .5, tips = (rolls + twist) * (1 - LEVEL) * e[0], turns = look * LOOK * 2 * e[0];
    const lf = soft(s.earL.hang((up + tips) * (9 + 7 * run), dt), .5), rf = soft(s.earR.hang((up - tips) * (9 + 7 * run), dt), .5), lb = soft(s.foldL.hang((fore - turns) * 4, dt, -.05 * w * run), .4), rb = soft(s.foldR.hang((fore + turns) * 4, dt, -.05 * w * run), .4);
    p.turn('earL', -lf - lb * .4, -lb * .5, lf * .7); p.turn('earR', -rf - rb * .4, rb * .5, -rf * .7);
    p.turn('tail', soft(s.tailUp.hang((back + tilt * .18) * -7, dt), .45), soft(s.tailSide.hang((sway + (swing - RUMP * rump) * -.3 - rolls * .15) * 14, dt), .6), 0);
  }
}
