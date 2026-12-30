const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t;
export class Body {
  constructor(c) { this.bob = 0; this.flap = 0; }
  pose(c, p) {
    const { w, run, turn, dt } = c, a = c.phase * 6.2832, bob = Math.abs(Math.sin(a)) * .012 * w * (1 + run * 1.6), roll = Math.sin(a) * .03 * w, nod = Math.sin(a * 2 + .6) * .045 * w;
    p.shift('hip', 0, bob); p.turn('hip', Math.sin(a * 2) * .012 * w, -turn * .05 + Math.sin(a) * .03 * w, roll); p.turn('chest', Math.sin(a * 2 + 1) * .014 * w, turn * .08 - Math.sin(a) * .035 * w, -roll * 1.3);
    p.turn('neck', nod, turn * .12); p.turn('head', nod * .6, turn * .1);
    const v = (bob - this.bob) / Math.max(dt, .004); this.bob = bob; this.flap = L(this.flap, v * .9, 1 - Math.exp(-dt * 14)); p.turn('earL', this.flap * .5, 0, -this.flap); p.turn('earR', this.flap * .5, 0, this.flap); p.turn('tail', 0, Math.sin(c.t * 8) * .3 * w);
  }
}
