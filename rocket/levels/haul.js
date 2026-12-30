(function () {
  const L = LEVEL; L.name = 'haul'; L.title = 'Freighters'; L.low = -30;
  L.slab([[-60, 900], [60, 900], [60, -900], [-60, -900]], 0, { kind: 'tarmac', top: 70 }); L.spawn([0, 0, 40]); L.spawn([6, 0, 40]); L.spawn([-6, 0, 54]); L.spawn([6, 0, 54]);
  L.depot([0, 0, 20], 0); L.address('End', [0, 0, -800], 0); L.line('go', [[0, 0, 60], [0, 0, -850]], { straight: true }); L.line('back', [[10, 0, -850], [10, 0, 60]], { straight: true });
  L.freighter('c', { path: [[-34, 0, 3000], [-34, 0, -3000]], speed: 20, shift: 200, n: 12, size: 7, trailers: [{ kind: 'box', ramp: true, up: true, long: 15 }] });
  L.slab([[-23, -600], [50, -600], [50, -760], [-23, -760]], 27, { kind: 'concrete' });
  L.line('ride', [[0, 0, 40], [-14, 0, 0], [-18, 0, -40, { v: 20 }], [0, 0, 92, { on: 'c*.1', chase: true, gap: 80 }], [0, 8, 50, { on: 'c*.1' }], [0, 8, 40, { on: 'c*.1' }], [0, 28.7, -36, { on: 'c*.1' }], [0, 28.7, -44, { on: 'c*.1' }], [2, 28.7, -46, { on: 'c*.1' }], [-18, 27, -640, { gap: 26, leap: true }], [0, 27, -690], [8, 27, -730]], { kind: 'skill', straight: true });
  L.finish();
})();
