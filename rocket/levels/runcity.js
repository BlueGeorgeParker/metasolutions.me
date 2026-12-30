(function () {
  const L = LEVEL; L.name = 'runcity'; L.course('Tight corners', { seed: 23, high: 0 });
  const KINDS = ['windows', 'brick', 'windows', 'concrete', 'windows'], TOPS = [38, 46, 34, 52, 42, 58]; let n = 0;
  const house = (f, x0, x1, u0, u1, o = {}) => { n++; f.box(x0, x1, o.low === undefined ? -34 : o.low, o.top === undefined ? TOPS[n % 6] : o.top, u0, u1, o.kind || KINDS[n % 5], { top: 'concrete', bounce: o.bounce }); };
  const SOFT = .8;
  const arch = (f, x0, x1, a, b, u0, u1, o = {}) => { const y = o.y || 0, low = y + (o.low === undefined ? -34 : o.low), top = y + (o.top === undefined ? 40 : o.top), k = o.kind || 'brick'; if (a - x0 > .1) f.box(x0, a, low, top, u0, u1, k, { top: 'concrete' }); if (x1 - b > .1) f.box(b, x1, low, top, u0, u1, k, { top: 'concrete' }); f.box(a, b, y + 8, y + 10, u0, u1, 'hazard'); f.box(a, b, y + 10, top, u0, u1, k, { top: 'concrete' }); if (o.fuel !== false) L.pad(f.W((a + b) / 2, y, u1 + 7), 6); };
  const turned = (f, x, y, u, turn) => L.frame(f.W(x, y, u), f.yaw + turn);
  const strip = (f, x0, x1, u0, u1, y = 0) => f.slab(x0, x1, u0, u1, y, 'hazard', { grip: .06 });
  const turnHere = (f, x, y, u, head, turn, fuel = true) => { const g = turned(f, x, y, u, head); if (fuel) L.pad(g.W(0, 0, 0), 7); };
  const chevrons = (f, x, y, u, head, turn) => f.sign(turn > 0 ? '<<<' : '>>>', [x, y, u], { turn: head, high: 5, color: '#14101a', back: '#ffb640' });
  const wall = (f, [x0, u0], [x1, u1], y0, y1, kind = 'concrete') => { const g = turned(f, x0, 0, u0, Math.atan2(x0 - x1, u1 - u0) * 180 / Math.PI); g.box(-.5, .5, y0, y1, 0, Math.hypot(x1 - x0, u1 - u0), kind); };
  L.part('First corner', 'The street is ice. Spin left (9 + 4), then boost (Shift) out through the archway', { v: 36 }, f => {
    f.ice(-8, 8, 14, 100); f.ice(-52, -8, 84, 100); f.slab(-78, -52, 84, 100);
    house(f, -78, -8, 15, 84); house(f, 8, 26, 15, 118); house(f, -78, 8, 100, 118, { bounce: SOFT });
    turnHere(f, 0, 0, 92, 0, 90); chevrons(f, 0, 8, 99.7, 0, 90); const g = turned(f, 0, 0, 92, 90); arch(g, -8, 8, -.5, 7.8, 24, 32); return [-78, 0, 92, 90];
  });
  L.part('Left, then right', 'No wall to stop you now. Slow down with the reverse boosters (2), then spin (9 + 4 left, 7 + 6 right)', { v: 36 }, f => {
    f.ice(-8, 8, 14, 116); strip(f, -8, 8, 116, 120); house(f, 8, 26, 15, 120); house(f, -74, -8, 15, 80); house(f, -74, -8, 96, 120);
    f.ice(-110, -8, 80, 96); strip(f, -114, -110, 80, 96); turnHere(f, 0, 0, 88, 0, 90); turnHere(f, -82, 0, 88, 90, -90); chevrons(f, 0, 3, 122, 0, 90); chevrons(f, -116, 3, 88, 90, -90); const g = turned(f, 0, 0, 88, 90); arch(g, -8, 8, -4.2, 4.2, 22, 30);
    house(f, -114, -74, 62, 80); f.ice(-90, -74, 96, 136); f.slab(-90, -74, 136, 160); arch(f, -90, -74, -86.2, -77.8, 108, 116); house(f, -74, -56, 120, 160); house(f, -114, -90, 96, 160); return [-82, 0, 160, 0];
  });
  L.part('Car park', 'Down four floors. At each wall, spin left (9 + 4) and boost (Shift)', { v: 32, low: -60 }, f => {
    const S = 50, h = 7, D = 4;
    f.ice(-h, h, 14, S + h); const legs = [[0, S, 90], [-S, S, 180], [-S, 0, 270], [0, 0, 0]];
    legs.forEach(([x, u, t], i) => { const y = -D * i, g = turned(f, x, y, u, t), last = i === 3; turnHere(f, x, y, u, t - 90, 90); const q = turned(f, x, y, u, t - 90); chevrons(q, 0, 7, h - .3, 0, 90); g.ice(-h, h, h, 20); g.ice(-h, h, 20, last ? S + h + 12 : S + h, -D); arch(g, -h, h, -1.7, 6.6, 12, 19, { low: -D - 3, top: 7.9 + (i ? 1 : 6), kind: 'concrete' }); });
    const w = (x0, x1, u0, u1, y0, y1) => f.box(x0, x1, y0, y1, u0, u1, 'concrete', { bounce: SOFT }); w(-S + h, -h, h, S - h, -44, 16);
    w(h, h + 2, 14.5, S + h + 2, -44, 16); w(h, h + 2, -h - 2, 14.5, -44, -1.6); w(-S - h - 2, -S - h, -h - 2, S + h + 2, -44, 16); w(-S - h, h, -h - 2, -h, -44, -1.6); w(-S - h, -h - 2.5, -h - 2, -h, -1.6, 16); w(-S - h, -h, S + h, S + h + 2, -44, 16); w(-h, h, S + h, S + h + 2, -5, 16);
    f.slab(-8, 8, S + h + 12, S + h + 34, -16); return [0, -16, S + h + 34];
  });
  L.part('In one window, out the next', 'Fly in through the window and brake (S), spin right (7 + 6) on the ice and boost (Shift) out of the other one', { v: 40, low: -50 }, f => {
    f.slab(-8, 8, 14, 50); const y = -4, U = 146;
    f.slab(-14, 62, 68, 108, y, 'concrete'); f.ice(-14, 62, 108, U, y);
    arch(f, -14, 62, -7, 7, 66, 68, { y, kind: 'windows', top: 44, fuel: false }); L.pad(f.W(30, y, U - 8), 7); f.box(-16, -14, -44, 40, 66, U + 2, 'brick', { top: 'concrete' }); f.box(-14, 62, -44, 40, U, U + 2, 'windows', { top: 'concrete', bounce: SOFT });
    turnHere(f, 0, y, U - 8, 0, -90); chevrons(f, 0, y + 7, U - .3, 0, -90); const g = turned(f, 62, y, 0, -90); arch(g, -U - 2, -66, -U + .3, -U + 8.7, 0, 2, { kind: 'windows', top: 44, fuel: false }); f.box(-14, 62, y + 14, y + 15, 68, U, 'concrete');
    f.slab(84, 170, U - 24, U + 12, -18); return [170, -18, U - 6, -90];
  });
  L.part('Dead end', 'You drop into a dead end. Back out with the reverse boosters (2), spin left (9 + 4) and boost (Shift) away', { arrows: [[-11, -8, 54, 90, 10, 'ahead']], v: 36, low: -70 }, f => {
    const r = 4.3, D = -14, E = 160, dy = -.14 * (E - 58); f.slab(-8, 8, 14, 60); wall(f, [-8, 18], [-r - .5, 34], 0, 6, 'brick'); wall(f, [8, 18], [r + .5, 34], 0, 6, 'brick'); f.walls(r, 0, 6, 34, 60, 'brick');
    for (const e of [-1, 1]) f.box(Math.min(e * r, e * 24), Math.max(e * r, e * 24), -50, e > 0 ? 34 : 26, 60, E + 16, e > 0 ? 'windows' : 'brick', { top: 'concrete' }); f.box(-r, r, -50, 30, E, E + 16, 'hazard');
    f.iceroad([[0, D, 58], [0, D + dy * .25, 58 + (E - 58) * .25], [0, D + dy * .5, 58 + (E - 58) * .5], [0, D + dy, E]], { width: 2 * r });
    f.ice(-26, 14, 24, 58, D); f.box(14, 16, -50, -1.6, 22, 60, 'concrete'); f.box(-18, 14, -50, -1.6, 22, 24, 'concrete'); f.box(-24, -r, -50, -1.6, 58, 60, 'concrete'); f.box(r, 14, -50, -1.6, 58, 60, 'concrete');
    const g = turned(f, 0, D, 42, 90); L.pad(g.W(0, 0, 0), 7); arch(g, -18, 16, -4.2, 4.2, 18, 26, { top: 12.4 }); g.slab(-8, 8, 26, 62); house(f, -62, -26, 14, 34, { low: -50, top: 10 }); house(f, -62, -26, 50, 70, { low: -50, top: 24 }); return [-62, D, 42, 90];
  });
  L.part('Roof to roof', 'Jump (Space) to each roof, stop on it (S), turn and jump again. Boost (Shift) for the run-up', { arrows: [[9, 3, 122, -90, 16], [62, 5, 122, 0, 16]], v: 34, low: -30 }, f0 => {
    const f = turned(f0, 0, 0, 16, 0), roof = (x0, x1, u0, u1, y, kind = 'windows') => { f.box(x0 + .5, x1 - .5, -70, y - 1, u0 + .5, u1 - .5, kind); f.slab(x0, x1, u0, u1, y, 'concrete'); };
    f.slab(-8, 8, -2, 44); roof(-20, 20, 66, 128, 3); roof(36, 88, 60, 120, 5, 'brick'); roof(42, 82, 136, 190, 7); f.slab(54, 70, 190, 206, 7); L.pad(f.W(0, 3, 98), 8); L.pad(f.W(62, 5, 88), 8); return [62, 7, 222, 0];
  });
  L.part('Side streets', 'Stop beside the opening with the reverse boosters (2), then slide through it sideways with the side jets (4 pushes right, 6 left)', { v: 34 }, f => {
    const r = 4.2, X = 11; f.ice(-r, r, 14, 100); strip(f, -r, r, 100, 104); f.ice(X - r, X + r, 70, 190); strip(f, X - r, X + r, 190, 194); f.ice(-r, r, 160, 236); f.slab(-8, 8, 236, 262);
    f.ice(r, X - r, 76, 100); f.ice(r, X - r, 166, 190); chevrons(f, 0, 3, 107, 0, -90); chevrons(f, X, 3, 197, 0, 90); wall(f, [-8, 15], [-r - .5, 30], 0, 8); wall(f, [8, 15], [r + .5, 30], 0, 8);
    const low = -26; house(f, -22, -r, 30, 236, { low, kind: 'windows' }); house(f, r, X - r, 30, 76, { low, kind: 'brick', top: 30 }); house(f, X - r, X + r + 14, 30, 70, { low }); house(f, X + r, X + r + 14, 70, 206, { low, kind: 'windows' }); house(f, -r, X - r, 112, 160, { low, kind: 'brick', top: 36 }); house(f, r, X - r, 100, 112, { low, kind: 'brick', top: 36 }); house(f, r, X - r, 160, 166, { low, kind: 'brick', top: 36 }); house(f, r, X - r, 190, 236, { low, kind: 'brick' }); house(f, X - r, X + r, 202, 236, { low, kind: 'concrete' });
    return [0, 0, 262, 0];
  });
  L.part('Turn back in the air', 'Leave the ramp slowly, spin right round in the air (9 + 4), nose a little up (5) and boost (Shift) back to the road underneath', { arrows: [[0, -14, 174, 180, 18, 'ahead'], [0, -68, 40, 180, 40]], v: 24, low: -88, off: ['reverse'] }, f => {
    f.kicker(14, 74, 0, 16); house(f, -26, -8, 15, 72, { low: -26, top: 30 }); house(f, 8, 26, 15, 72, { low: -26, top: 36 }); f.slab(-24, 24, -40, 96, -68); f.box(-40, 40, -100, 30, 180, 200, 'windows', { top: 'concrete' }); f.sign('TURN BACK', [0, 4, 179.4], { high: 9, color: '#14101a', back: '#ffb640' }); return [0, -68, -40, 180];
  });
  L.part('Last run', 'Left, right, left. Spin early, boost (Shift) out of every corner and on off the ramp', { arrows: [[-305, -15, 168, 180, 24, 'board', 90]], v: 40, low: -45 }, f => {
    const lo = -30, A = -76, B = 168, D = -8, W = A - 38;
    turnHere(f, 0, 0, 82, 0, 90); turnHere(f, A, 0, 82, 90, -90); turnHere(f, A, 0, B - 24, 0, 90, false); L.pad(f.W(A, D, B), 7); chevrons(f, 0, 8, 89.7, 0, 90); chevrons(f, A - 32, 3, 82, 90, -90); chevrons(f, A, D + 8, B + 7.7, 0, 90);
    f.ice(-8, 8, 14, 90); house(f, 8, 24, 15, 108, { top: 20, low: lo }); house(f, A + 16, -8, 15, 74, { top: 20, low: lo }); house(f, A + 8, 8, 90, 108, { top: 26, low: lo, bounce: SOFT });
    f.ice(A - 26, -8, 74, 90); strip(f, A - 30, A - 26, 74, 90); arch(turned(f, 0, 0, 82, 90), -8, 8, -.5, 7.8, 22, 29, { top: 24, low: lo }); house(f, A - 30, A + 16, 56, 74, { low: lo });
    f.ice(A - 8, A + 8, 90, B - 30); arch(f, A - 8, A + 8, A - 4.2, A + 4.2, 102, 109, { low: lo }); house(f, A + 8, A + 26, 108, B + 26, { low: lo }); house(f, A - 32, A - 8, 90, B - 8, { low: lo });
    f.ice(A - 8, A + 8, B - 30, B + 8, D); f.ice(W, A - 8, B - 8, B + 8, D); house(f, A - 32, A + 8, B + 8, B + 26, { low: lo, bounce: SOFT }); arch(turned(f, A, D, B, 90), -8, 8, -.5, 7.8, 22, 29, { low: lo + 8 });
    const g = turned(f, W, D, B, 90); g.kicker(0, 66, 0, 16); g.slab(-17, 17, 136, 200, -7); return [W - 200, D - 7, B, 90];
  });
  L.endCourse();
})();
