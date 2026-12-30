(function () {
  const L = LEVEL; L.name = 'across'; L.title = 'Across the City'; L.low = -125; L.race = { sprint: true }; L.seed(12); L.look = { fog: .0008 }; L.sight = 1150; L.sightSmall = 270; L.shadeSmall = false;
  const Q = L.highway({ start: [-300, 3200], seed: 41, half: 55, rivers: [{ w: 106, speed: 29, big: .9, room: 38 }],
    lit: [[m => m[1].a, 0xffb040], [m => m[3].a, 0x60ffa0], [m => m[5].a, 0xff6ad0], [m => m[7].a, 0x58c8e0], [m => m[9].a, 0xffb040]], pieces: [[1300], [-55, 800], [700], [60, 750], [800], [-70, 750], [700], [50, 850], [700], [-45, 850], [1500]],
    hump: (m, LEN) => { const at = k => LEN * k; return [[0, 140], [at(.07), 140], [at(.19), 78], [at(.25), 78], [at(.31), 96], [at(.43), 34], [at(.49), 34], [at(.55), 52], [at(.67), -14], [at(.73), -14], [at(.785), 0], [at(.9), -60], [LEN, -60]]; } });
  const { P, lay, marks, LEN, HALF } = Q, FIN = LEN - 430;
  lay(-420, LEN + 290); Q.slip(0); Q.hall(-90, -1); Q.hall(LEN - 60, 1);
  for (const [i, m] of marks.entries()) if (m.turn && i > 1) Q.wall(m.a - 40, m.b + 40, m.turn > 0 ? 1 : -1);
  Q.traffic(-390, LEN + 260); Q.lanes(300, LEN - 80, [-44, -26, -9, 9, 26, 42], 0);
  Q.city(); Q.gate('Start', 200); marks.forEach((m, i) => { if (m.turn) Q.gate('Bend ' + (i + 1) / 2, m.b + 20); }); Q.start(FIN, 'FINISH'); Q.gate('Finish', FIN);
  L.finish();
})();
