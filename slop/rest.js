const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t;
export class Stand {
  constructor(c) { this.flick = [0, 0]; }
  pose(c, p) {
    const { t, dt } = c, slow = 1 - c.dunk, still = (1 - c.w) * slow, breath = Math.sin(t * 1.9) * .5 + .5, sniff = Math.max(0, Math.sin(t * .37 + 1)) ** 6 * slow, fat = 1 + breath * .012;
    p.size('chest', fat, fat, 1); p.size('neck', 1 / fat, 1 / fat, 1);
    p.turn('neck', sniff * .25 + Math.sin(t * .8) * .02 * slow, Math.sin(t * .53) * .08 * still); p.turn('head', sniff * .25 + sniff * Math.sin(t * 17) * .025, Math.sin(t * .53 - .5) * .1 * still, Math.sin(t * .31) * .04 * slow);
    for (let i = 0; i < 2; i++) this.flick[i] = L(this.flick[i], Math.max(0, Math.sin(t * (.9 + i * .23) + i * 2) - .985) * 30, 1 - Math.exp(-dt * 14)); p.turn('earL', this.flick[0] * .5, 0, -this.flick[0]); p.turn('earR', this.flick[1] * .5, 0, this.flick[1]);
    p.turn('tail', .1 * Math.sin(t * 3), Math.sin(t * 4) * .25 * still);
  }
}
