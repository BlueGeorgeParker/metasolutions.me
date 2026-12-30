const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t;
const LEGS = [['BL', 0, 0], ['FL', .25, .5], ['BR', .5, .5], ['FR', .75, 0]];
export class Legs {
  constructor(c) {}
  clock(c) { c.phase += c.dt * Math.sign(c.go || 1) * L(5.2, 10.5, S(.4, 4.2, Math.abs(c.go))) * Math.max(c.w, Math.abs(c.go) > .05 ? .5 : 0) / .8 / 6.2832; }
  place(c) {
    const { b, B, w, run, dunk: d } = c, r = (n, x) => b[B[n]].rotation.set(x, 0, 0), amp = L(.36, .62, run) * w;
    for (const [leg, walk, trot] of LEGS) { const a = (c.phase + L(walk, trot, run)) * 6.2832, front = leg[0] === 'F', lift = Math.max(0, Math.cos(a)); r(leg, -Math.sin(a) * amp + (front ? d * .42 : d * -.06)); r(leg + '2', lift * amp * 1.5 + (front ? -d * .2 : .02)); r(leg + '3', 0); }
  }
}
