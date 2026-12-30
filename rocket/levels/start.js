(function () {
  const L = LEVEL; L.name = 'start'; L.title = 'Rocket Delivery Service'; L.low = -200; L.bots = 0; L.race = { sprint: true, count: 0 }; L.calm = L.startmenu = true; L.seed(9); L.look = { fog: .0011 };
  const box = (x0, x1, y0, y1, z0, z1, kind = 'concrete', o = {}) => L.box([(x0 + x1) / 2, y0, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], Object.assign({ kind }, o));
  L.eye = [5.6, 1.7, -9.4]; L.spawn([0, 0, 0], 0);
  L.slab([[-15, 36], [46, 36], [46, -90], [-15, -90]], 0, { thick: 2, kind: 'tarmac' }); box(-14, 45, -300, -2.1, -89, 35, 'windows'); box(-15, 46, 0, 1.2, 35, 36); box(-15, -14.2, 0, 1.2, -20, 35);
  for (const e of [-1, 1]) box(e * 3.9 - .2, e * 3.9 + .2, 0, .05, -5, 9, 'hazard', { ghost: true });
  box(-4.4, 4.4, 0, 1.1, 11, 12.6); L.box([0, .7, 11.6], [8.8, 3.6, .7], { pitch: -24, kind: 'steel' }); box(-4.4, 4.4, 3.9, 4.4, 12.2, 12.9, 'hazard');
  box(-13, -6.5, 0, 2.9, 16, 29, 'container', { color: 0x9c4a3a }); box(-12.6, -6.4, 2.9, 5.8, 17, 29, 'container', { color: 0x4a6a78 }); box(-13, -10.4, 0, 2.6, 5, 10, 'container', { color: 0x6a6f50 });
  for (const [x, z] of [[-9, 13.5], [30, 6]]) { box(x - .2, x + .2, 0, 9, z - .2, z + .2, 'steel'); box(x - 1, x + 1, 9, 9.4, z - .5, z + .5, 'steel'); L.lamp([x, 8.8, z], 0xffe0b0, 1.7, 46); }
  L.lamp([11, 6, -13], 0xffe8c8, 1.3, 30);
  L.signAt = { p: [14.6, 10.05, 25], w: 30, h: 14.6, turn: Math.PI + .03, sag: -.022 };
  L.road([[-260, -9, 92], [260, -9, 92]], { width: 16 }); L.traffic([[-250, -9, 88], [250, -9, 88]], { ring: false, n: 11, speed: 24 }); L.traffic([[250, -9, 96], [-250, -9, 96]], { ring: false, n: 11, speed: 21 }); for (const x of [-120, 0, 120]) box(x - 4, x + 4, -300, -10.2, 88, 96);
  for (let x = -250, i = 0; x < 260; x += 52, i++) for (let r = 0; r < 3; r++) { const w = 34 + L.rnd() * 14, h = [10, 46, 84][r] + L.rnd() * [40, 80, 110][r] - (r === 0 && Math.abs(x - 20) < 60 ? 28 : 0), z = 120 + r * 84 + L.rnd() * 22; box(x + r * 17, x + r * 17 + w, -300, h, z, z + 36, 'windows', { top: 'concrete' }); }
  for (const [x, z, h] of [[-66, 40, 60], [-60, -16, 34], [78, 30, 66], [90, 74, 30], [-104, 70, 96]]) box(x - 17, x + 17, -300, h, z - 16, z + 16, 'windows', { top: 'concrete' });
  L.finish();
})();
