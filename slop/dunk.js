const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t;
export class Dunk {
  constructor(c) {}
  pose(c, p) {
    const { t, M } = c, d = S(0, 1, c.dunk), root = c.shake * d; if (!d) return;
    p.turn('hip', d * M.lean); p.turn('neck', d * c.dip * M.share, root * Math.sin(t * 13) * .12); p.turn('head', d * c.dip * (1 - M.share) + root * Math.sin(t * 19) * .1, root * Math.sin(t * 15 + 1) * .2, root * Math.sin(t * 11) * .16);
    const flap = root * Math.sin(t * 21) * .5; p.turn('earL', flap * .5, 0, -flap); p.turn('earR', flap * .5, 0, flap); p.turn('tail', 0, Math.sin(t * 11) * .5 * d);
  }
}
