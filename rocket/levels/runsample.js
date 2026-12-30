(function () {
  const L = LEVEL; L.name = 'runsample'; L.course('Sample course');
  L.part('Hurdle', 'Jump (Space) over the barrier', { v: 44 }, f => { f.slab(-8, 8, 14, 150); f.box(-8, 8, 0, 2.4, 70, 72, 'hazard'); return [0, 0, 150]; });
  L.part('Ice corner', 'The bend is ice. Hold the left jets (4) to be pushed round it to the right', { v: 40 }, f => { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI / 2; p.push([120 - 120 * Math.cos(t), 0, 14 + 120 * Math.sin(t)]); } f.iceroad(p, { width: 26 }); return [120, 0, 134, -90]; });
  L.part('Gap', 'Boost (Shift) off the ramp', { arrows: [[0, 0, 251, 180, 20, 'board']], v: 44 }, f => { f.kicker(14, 74, 0, 14); f.slab(-12, 12, 190, 260, 0); return [0, 0, 260]; });
  L.endCourse();
})();
