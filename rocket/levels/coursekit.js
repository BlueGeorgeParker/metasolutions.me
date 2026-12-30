(function () {
  const L = LEVEL, RD = Math.PI / 180; let at = [0, 0, 0], yaw = 0, C = null; const seen = [];
  const frame = (at, yaw) => {
    const s = Math.sin(yaw * RD), c = Math.cos(yaw * RD), W = (x, y, u) => [at[0] + c * x - s * u, at[1] + y, at[2] - s * x - c * u], keep = p => { seen.push(p); return p; };
    const f = {
      at, yaw, W, dir: (x, y, u) => [c * x - s * u, y, -s * x - c * u], local: p => { const a = p[0] - at[0], b = p[2] - at[2]; return [c * a - s * b, p[1] - at[1], -s * a - c * b]; },
      box: (x0, x1, y0, y1, u0, u1, kind = 'concrete', o = {}) => { keep(W(x0, y0, u0)); keep(W(x1, y1, u1)); return L.box(W((x0 + x1) / 2, y0, (u0 + u1) / 2), [x1 - x0, y1 - y0, u1 - u0], Object.assign({ yaw, kind }, o)); },
      slab: (x0, x1, u0, u1, y = 0, kind = 'tarmac', o = {}) => L.slab([[x0, u0], [x1, u0], [x1, u1], [x0, u1]].map(([x, u]) => { const p = keep(W(x, y, u)); return [p[0], p[2]]; }), at[1] + y, Object.assign({ thick: 1, kind }, o)),
      ice: (x0, x1, u0, u1, y = 0, o = {}) => f.slab(x0, x1, u0, u1, y, 'glass', Object.assign({ grip: .06 }, o)),
      road: (pts, o = {}) => L.road(pts.map(p => keep(W(...p))), Object.assign({ width: 14, rail: 'none', kind: 'tarmac', lines: false }, o)),
      iceroad: (pts, o = {}) => f.road(pts, Object.assign({ kind: 'glass', grip: .06 }, o)),
      quad: (corners, o = {}) => L.quad(corners.map(p => keep(W(...p))), o),
      kicker: (u0, u1, y = 0, w = 14, d = 4, o = {}) => f.road([[0, y, u0], [0, y - d, u0 + (u1 - u0) * .3], [0, y - d, u1 - 26], [0, y - d * .94, u1 - 20], [0, y - d * .73, u1 - 13], [0, y - d * .4, u1 - 6.5], [0, y, u1]], Object.assign({ width: w }, o)),
      walls: (r, y0, y1, u0, u1, kind = 'concrete', o) => { for (const e of [-1, 1]) f.box(Math.min(e * r, e * (r + .8)), Math.max(e * r, e * (r + .8)), y0, y1, u0, u1, kind, o); },
      mover: (name, pose, build, o) => L.mover(C.key + parts.length + name, t => { const q = pose(t); return Object.assign({}, q, { p: W(...q.p), yaw: yaw + (q.yaw || 0) }); }, build, o),
      zone: o => L.zone(Object.assign({}, o, { at: keep(W(...o.at)), yaw: yaw + (o.yaw || 0) })), sign: (text, p, o) => L.sign(text, W(...p), yaw + (o && o.turn || 0), o), arrow: (p, turn = 0, o) => L.arrow(W(...p), yaw + turn, o)
    }; return f;
  };
  L.frame = frame; const parts = [];
  L.course = (title, o = {}) => { C = L.run = Object.assign({ title, parts, key: L.name || title }, o); L.title = title; L.low = -1e6; L.race = { sprint: true, count: 0 }; L.bots = 0; L.calm = true; L.seed(o.seed || 7); L.look = Object.assign({ fog: .0007 }, o.look); at = [0, o.high || 0, 0]; yaw = o.yaw || 0; return C; };
  L.part = (name, how, o, build) => {
    const f = frame(at, yaw), w = o.wide || 16, q = Object.assign({ v: 40, low: -40, off: [] }, o, { name, how, f, at, yaw, wide: w, off: ['air jump', ...(o.off || [])] }); parts.push(q); L.spawn(f.W(0, 0, 0), yaw);
    if (o.ice) f.ice(-w / 2, w / 2, -14, 14); else f.slab(-w / 2, w / 2, -14, 14); for (const e of [-1, 1]) f.box(e * (w / 2 + .8) - .5, e * (w / 2 + .8) + .5, -1, 9, -.5, .5, 'hazard'); f.box(-w / 2 - 1.3, w / 2 + 1.3, 9, 10, -.5, .5, 'hazard');
    const e = build(f) || [0, 0, 14]; for (const [x, y, u, , size = 14, on, face = 0] of q.arrows || []) if (on === 'board') { const g = frame(f.W(x, y, u), yaw + face), b = size * .36, y1 = 15 + size * 1.2, road = s => { let d = 6; while (d < 26 && [0, 1, 2].some(k => SOLID.still.ray(g.W(s * (d + k), 9, 0), [0, -1, 0], 13))) d++; return d + 1; }, half = [road(-1), road(1)]; g.box(-b, b, 15, y1, 0, .8, 'steel'); for (const h of [16, y1 - 2]) g.box(-half[0], half[1], h, h + 1, .8, 1.6, 'steel'); for (const x of [-half[0], half[1]]) g.box(x - .8, x + .8, -14, y1 + 1.5, .2, 1.8, 'concrete'); }
    const turn = e[3] || 0, g = frame(f.W(e[0], e[1], e[2]), yaw + turn); q.exit = g; at = g.W(0, 0, 14); yaw += turn; return q;
  };
  L.endCourse = () => {
    const f = frame(at, yaw); C.end = { f, at, yaw, wide: 30, name: 'Finish' }; f.slab(-15, 15, -14, 150); f.box(-16.5, -15.5, -1, 12, -.5, .5, 'hazard'); f.box(15.5, 16.5, -1, 12, -.5, .5, 'hazard'); f.box(-16.5, 16.5, 12, 14, -.5, .5, 'hazard'); f.walls(15, 0, 3, -14, 150); f.box(-15.8, 15.8, 0, 4, 150, 151, 'hazard');
    if (!globalThis.BARE) {
      const X = seen.map(p => p[0]), Z = seen.map(p => p[2]), Y = seen.map(p => p[1]), lo = Math.min(...Y), LO = lo - 230, x0 = Math.min(...X) - 380, x1 = Math.max(...X) + 380, z0 = Math.min(...Z) - 380, z1 = Math.max(...Z) + 380; L.slab([[x0 - 200, z1 + 200], [x1 + 200, z1 + 200], [x1 + 200, z0 - 200], [x0 - 200, z0 - 200]], LO, { kind: 'concrete' });
      const cells = new Map(); for (let i = 0; i < seen.length; i++) { const k = Math.floor(X[i] / 120) + ',' + Math.floor(Z[i] / 120); (cells.get(k) || cells.set(k, []).get(k)).push(i); } const gates = [...parts, C.end];
      for (let x = x0, n = 0; x < x1; x += 104) for (let z = z0; z < z1; z += 112) { let d = 1e9, y = 1e9; const cx = Math.floor(x / 120), cz = Math.floor(z / 120); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const i of cells.get((cx + a) + ',' + (cz + b)) || []) { const q = Math.hypot(X[i] - x, Z[i] - z); if (q < d) d = q; if (q < 130) y = Math.min(y, Y[i]); } for (let i = 1; i < gates.length; i++) { const A = gates[i - 1].at, B = gates[i].at, m = Math.max(1, Math.ceil(Math.hypot(A[0] - B[0], A[2] - B[2]) / 30)); for (let j = 0; j <= m; j++) { const q = Math.hypot(A[0] + (B[0] - A[0]) * j / m - x, A[2] + (B[2] - A[2]) * j / m - z); if (q < d) d = q; } }
        const w = 58 + L.rnd() * 26, dd = 62 + L.rnd() * 30, r = L.rnd(), top = d > 105 ? lo - 40 + r * 330 : (y < 1e8 ? y : lo) - 70 - r * 90; if (top > LO + 12) L.box([x + L.rnd() * 12, LO, z + L.rnd() * 12], [w, top - LO, dd], { kind: 'windows', top: 'concrete' }); }
    }
    L.draw(arrows); L.finish();
  };
  const arrows = ({ THREE, scene, glowing }) => {
    const { add, sub, dot, cross, norm } = SOLID.v, pos = [], ix = [], NX = 4;
    for (const s of parts) for (let [x, y, u, turn = 0, size = 14, on, face = 0] of s.arrows || []) {
      let f = s.f; if (on === 'board') { f = frame(f.W(x, y, u), f.yaw + face); [x, y, u, on] = [0, 15 + size * .6, -3, 'ahead']; } const a = turn * RD, look = on ? f.dir(...{ ahead: [0, 0, 1], behind: [0, 0, -1], left: [-1, 0, 0], right: [1, 0, 0] }[on]) : [0, -1, 0], from = add(f.W(x, y, u), look, -4), hit = SOLID.still.ray(from, look, 40); if (!hit) { console.warn(s.name + ': no surface for the arrow at ' + [x, y, u]); continue; }
      const p = add(from, look, hit.d), N = hit.n, up = on ? [0, 1, 0] : f.dir(0, 0, 1), U = norm(sub(up, N.map(v => v * dot(up, N)))), R = cross(U, N), d = add(U.map(v => v * Math.cos(a)), R, -Math.sin(a)), r = cross(d, N);
      const rows = []; for (let k = 0; k <= 8; k++) rows.push([k / 8 * .58 - .5, .075]); for (let k = 0; k <= 7; k++) rows.push([.08 + k / 7 * .42, .23 * (1 - k / 7)]);
      rows.forEach(([t, w], k) => { for (let c = 0; c <= NX; c++) { const q = add(add(p, d, t * size), r, (c / NX * 2 - 1) * w * size), o = add(q, N, 3), h = SOLID.still.ray(o, N.map(v => -v), 6); pos.push(...add(h && dot(h.n, N) > .5 ? add(o, N, -h.d) : q, N, .09)); if (k && k !== 9 && c) { const e = pos.length / 3 - 1, b = e - NX - 1; ix.push(b - 1, b, e, b - 1, e, e - 1); } } });
    }
    if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, glowing({ color: new THREE.Color(1.5, 1.47, 1.4), opacity: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 1; scene.add(m);
  };
  L.allow = (s, k, w) => { const no = m => s.off.includes(m); if (no('jump') || no('air jump') && !k.wheels) w.jump = false; if (no('boost')) w.boost = false; if (no('reverse')) w.reverse = false; if (no('nose')) w.noseUp = w.noseDown = false; if (no('tilt')) w.tiltLeft = w.tiltRight = false; if (no('side')) w.left = w.right = w.frontLeft = w.backLeft = w.frontRight = w.backRight = false; if (no('steer')) w.steer = 0; };
})();
