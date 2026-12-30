(function () {
  const L = LEVEL; L.name = 'around'; L.title = 'Round the City'; L.low = -70; L.race = { laps: 2 }; L.seed(14); L.look = { fog: .0008 }; L.sight = 1150; L.sightSmall = 270; L.shadeSmall = false;
  const Q = L.highway({ start: [0, 900], seed: 57, half: 64, ring: true, close: [0, 2], rivers: [{ w: 43, speed: 24, dir: -1, big: .85, room: 56 }, { w: 80, speed: 29, big: .9, room: 38 }],
    lit: [[m => m[1].a, 0xffb040], [m => m[3].a, 0x60ffa0], [m => m[5].a, 0xff6ad0], [m => m[7].a, 0xffb040]], pieces: [[1222], [65, 820], [365], [130, 720], [500], [-30, 760], [400], [130, 720], [400], [65, 720]],
    hump: (m, LEN) => { const at = k => LEN * k; return [[0, 0], [at(.06), 0], [at(.18), 58], [at(.23), 58], [at(.35), 4], [at(.4), 4], [at(.47), 26], [at(.6), -30], [at(.65), -30], [at(.77), 34], [at(.82), 34], [at(.93), 0], [LEN, 0]]; } });
  const { lay, marks, LEN } = Q; lay(0, LEN + .5); Q.slip(60);
  for (const m of marks) if (m.turn && m.a > 500) Q.wall(m.a - 40, m.b + 40 > LEN ? LEN - 4 : m.b + 40, m.turn > 0 ? 1 : -1);
  Q.traffic(0, LEN); Q.lanes(2, LEN + 2, [-50, -30, -10, 10, 28, 46], 60);
  Q.city(); Q.start(250, 'START AND FINISH'); Q.gate('Start and finish', 252); marks.forEach((m, i) => { if (m.turn) Q.gate('Into bend ' + (i + 1) / 2, m.a + 200); if (m.turn && i < marks.length - 1) Q.gate('Out of bend ' + (i + 1) / 2, m.b + 20); });
  L.finish();
})();
