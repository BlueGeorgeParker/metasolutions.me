(function () {
  const L = LEVEL; L.name = 'oval'; L.title = 'Test oval'; L.low = -20; L.race = { laps: 3 };
  const P = [[0, 0, 300], [0, 0, 0], [0, 0, -300], [-60, 0, -520], [-200, 0, -600], [-340, 0, -520], [-400, 0, -300], [-400, 0, 0], [-400, 0, 300], [-340, 0, 520], [-200, 0, 600], [-60, 0, 520]];
  L.road(P, { width: 26, ring: true, bank: [0, 0, 0, 28, 32, 28, 0, 0, 0, 28, 32, 28], top: 80, lanes: 3 });
  for (const i of [0, 1, 2, 3, 4, 5]) L.spawn([i % 2 ? 4.5 : -4.5, 0, 225 + (i >> 1) * 15], 0);
  L.gate('Start', [0, 0, 200], 0, { wide: 28 }); L.gate('North bend', [-200, 0, -600], 90, { wide: 30, bare: true }); L.gate('Back straight', [-400, 0, 40], 180, { wide: 60, bare: true }); L.gate('South bend', [-200, 0, 600], -90, { wide: 30, bare: true });
  L.line('ring', P.concat([P[0]]).map(p => p.slice())); L.traffic(P.map(([x, y, z]) => [x * 1.02 + 3, y, z * 1.01]), { n: 14, speed: 22 });
  L.road([[-392, 0, -260], [-374, 0, -200], [-374, 0, -150], [-374, 9, -90]], { width: 9, rail: 'none', straight: true, top: 80 }); L.road([[-374, 6, 0], [-374, 6, 120], [-386, 0, 220]], { width: 11, rail: 'none', straight: true, top: 80 });
  L.line('leap', [[-400, 0, -300], [-392, 0, -260], [-374, 0, -200, { boost: true }], [-374, 0, -150], [-374, 9, -91], [-374, 6, 6, { boost: false }], [-374, 6, 120], [-386, 0, 220], [-396, 0, 280], [-400, 0, 300]], { kind: 'skill', straight: true });
  L.road([[10, 0, 40], [24, 0, -20], [24, 0, -50], [24, 7, -95]], { width: 9, rail: 'none', straight: true, top: 80 }); L.road([[26, 6, -135], [26, 6, -200], [22, 2, -260], [8, 0, -320]], { width: 13, rail: 'none', bank: [60, 60, 30, 0], top: 80 });
  L.line('lean', [[0, 0, 60], [10, 0, 36], [24, 0, -20], [24, 0, -50], [24, 7, -94], [26, 6, -146, { lean: 60, hold: 'left', wall: true }], [26, 6, -200, { wall: true }], [22, 2, -258, { hold: null, lean: 0 }], [8, 0, -318], [0, 0, -345]], { kind: 'skill', straight: true });
  L.slab([[-900, -1000], [500, -1000], [500, 1000], [-900, 1000]], -18, { kind: 'concrete' }); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, h = 40 + L.rnd() * 120; L.box([-200 + Math.cos(a) * 380, -18, Math.sin(a) * 800], [50, h, 50], { kind: 'windows', yaw: L.rnd() * 90 }); }
  L.finish();
})();
