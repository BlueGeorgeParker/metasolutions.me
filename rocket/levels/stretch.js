(function () {
  const L = LEVEL; L.name = 'stretch'; L.title = 'Traffic Test Stretch'; L.low = -90; L.race = { sprint: true }; L.seed(21); L.look = { fog: .0008 }; L.sight = 1150; L.sightSmall = 270; L.shadeSmall = false;
  const Q = L.highway({ start: [0, 2800], seed: 77, half: 54, bend: 2000, tunnel: { low: 22, half: 27, high: 53 }, rivers: [{ w: 104, speed: 27, big: .9, room: 26 }], sections: [['loose', 300], ['tight', 430], ['loose', 130], ['shut'], ['loose', 170], ['shut'], ['loose', 260], ['tight', 330], ['loose', 110], ['shut']],
    lit: [[0, 0xffb040], [1900, 0x58c8e0], [3500, 0x60ffa0], [4600, 0xff6ad0]], pieces: [[1500], [-22, 2000], [1500], [24, 2000], [1500]], hump: (m, LEN) => [[0, 60], [600, 60], [1500, 36], [2000, 36], [3600, 36], [4400, 0], [LEN, 0]] });
  const { P, lay, LEN } = Q, FIN = LEN - 430;
  lay(-420, LEN + 290); Q.slip(0); Q.hall(-90, -1); Q.hall(LEN - 60, 1); Q.tunnel(1900, 3300);
  Q.traffic(-390, LEN + 260); Q.lanes(300, LEN - 80, [-44, -26, -9, 9, 26, 42], 0);
  Q.city(); Q.gate('Start', 200); Q.gate('Tunnel', 1880); Q.gate('Tunnel end', 3340); Q.gate('Last bend', 4500); Q.start(FIN, 'FINISH'); Q.gate('Finish', FIN);
  L.finish();
})();
