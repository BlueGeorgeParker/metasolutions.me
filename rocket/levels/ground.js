(function () {
  const { dot, cross, norm, add, sub } = SOLID.v, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, UP = [0, 1, 0];
  const flat = { p: [0, 0, 0], T: [0, 0, -1], R: [1, 0, 0], N: UP, K: [0, 0, 0] };
  function under(x, y, z) { const h = SOLID.floor([x, y, z], 1.5, 4); return { road: !!h, top: h ? h.y : -1e9, h: y, n: h ? h.n : UP, f: flat, s: 0, t: 0, vel: h && h.vel }; }
  globalThis.TRACK = { arena: true, LEN: 1e9, HALF: 13, THICK: .8, decks: [], blocks: [], solids: [], SHORT: [], LANES: [0], signs: [], buildings: [], M: {}, dot, cross, norm, ease, wrap: s => s, ahead: (a, b) => b - a, street: () => 0, slant: () => 0, wide: () => 1, lane: (s, o) => o, offset: (s, t) => t, bridge: () => false, frame: () => flat, point: (s, t, h = 0) => [t, h, -s], edges: () => [0, 0, 0, 0], along: (d, s) => s, deck: () => null, locate: (x, y, z) => ({ s: 0, t: 0, h: y, f: flat }), under, nearest: () => null, around: () => [-9, 9, -1e9], roof: () => TRACK.ceiling, ceiling: 1e9 };
})();
