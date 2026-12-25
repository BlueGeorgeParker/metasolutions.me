// What Santa, the elf, the reindeer and the bear are made of. Every figure faces +z with its feet at y = 0; its left is +x. Metres.
// SHAPES.x() sculpts one in a neutral pose (arms out, legs straight). That is slow, so the finished meshes are kept in art/baked.js:
// after ANY change in this file run   python art/bake.py
// How they move is in art/act.js.
var FIGURES = (function () {
  'use strict';
  const { ball, egg, cone, tube, box, ring, lathe, custom, moved, mesh, onto, noise, lin } = SDF;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const COARSE = 1.9; // size of the mesh cells against the numbers below. The picture is about 500 x 283 big pixels, and the file must stay under 3 MB

  // Locks of hair, three thin triangles each. o: count, len, dir, width, tip, seed, pick, as in SDF.locks
  function locks(G, o) {
    const A = G.attributes, p = A.position.array, n = A.normal.array, c = A.color.array, f = A.aFx.array, si = A.skinIndex && A.skinIndex.array, sw = A.skinWeight && A.skinWeight.array, roots = []; for (let v = 0; v < p.length / 3; v++) if (f[v * 4 + 3] > 0 && (!o.pick || o.pick(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]))) roots.push(v);
    let sd = o.seed || 7; const rnd = () => { sd = (Math.imul(sd, 1103515245) + 12345) & 0x7fffffff; return sd / 0x7fffffff; }, P = [], N = [], C = [], Q = [], SI = [], SW = [], I = [], T = V(), S = V(), U = V(), M = V(), n0 = V(), deck = []; while (roots.length && deck.length < o.count) { const l = roots.slice(); for (let i = l.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } deck.push(...l); } deck.length = Math.min(deck.length, o.count);
    for (const v of deck) {
      const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; n0.set(n[v * 3], n[v * 3 + 1], n[v * 3 + 2]); const len = (o.len ? o.len(x, y, z, f[v * 4 + 3]) : f[v * 4 + 3]) * (.75 + .6 * rnd()), w = (o.width || .014) * (.95 + .6 * rnd()), d = o.dir(x, y, z, n0.x, n0.y, n0.z); T.set(d[0] + (rnd() - .5) * .45, d[1] + (rnd() - .5) * .3, d[2] + (rnd() - .5) * .45).normalize(); S.crossVectors(n0, T).normalize(); const b = P.length / 3, sh = .82 + .36 * rnd(), tip = o.tip || 1.25;
      const put = (a, k, t, br) => { M.set(x, y, z).addScaledVector(n0, -.008 + len * .28 * t + k * w * .8).addScaledVector(T, len * t).addScaledVector(S, a * w); P.push(M.x, M.y, M.z); U.copy(S).multiplyScalar(a * .55).addScaledVector(n0, 1).normalize(); N.push(U.x, U.y, U.z); C.push(c[v * 3] * br * sh, c[v * 3 + 1] * br * sh, c[v * 3 + 2] * br * sh); Q.push(Math.min(1, f[v * 4] * (.6 + .55 * t)), f[v * 4 + 1], f[v * 4 + 2] * t, 0); if (si) for (let q = 0; q < 4; q++) { SI.push(si[v * 4 + q]); SW.push(sw[v * 4 + q]); } };
      put(-1, 0, 0, .75); put(1, 0, 0, .75); put(0, 1, .12, .95); put(0, 0, 1, tip); I.push(b, b + 2, b + 3, b + 2, b + 1, b + 3, b + 1, b, b + 3);
    }
    const H = new THREE.BufferGeometry(), at = (k, a, q) => H.setAttribute(k, new THREE.BufferAttribute(a, q)); at('position', new Float32Array(P), 3); at('normal', new Float32Array(N), 3); at('color', new Float32Array(C), 3); at('aFx', new Float32Array(Q), 4); if (si) { at('skinIndex', new Uint16Array(SI), 4); at('skinWeight', new Float32Array(SW), 4); } H.setIndex(I); return H;
  }

  // collects solids by bone, turns them into one skinned mesh of plain numbers
  class Body {
    constructor(defs) { this.defs = defs; this.names = Object.keys(defs); this.idx = {}; this.names.forEach((n, i) => { this.idx[n] = i; }); this.geos = []; }
    /* o.tag: which colour group ('coat', 'skin', 'beard'), or a list of [colour, group]. o.wt(x, y, z, weights): change how the points follow the bones */
    add(list, o) { o = Object.assign({}, o); o.cell = (o.cell || .014) * (o.fine || COARSE); const G = mesh(list, Object.assign({ bones: this.idx, nb: this.names.length }, o)); this.geos.push([G, o]); (o.hair || []).forEach(h => this.geos.push([locks(G, h), o])); return G; }
    // throw away the faces of G that lie well inside other solids on the same bone: nobody can see them
    hide(G, list) { const f = SDF.field(list.filter(p => p.op === 'add')), p = G.attributes.position.array, n = p.length / 3, inn = new Uint8Array(n), old = G.index.array, I = []; for (let i = 0; i < n; i++) inn[i] = f(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]) < -.022 ? 1 : 0; for (let t = 0; t < old.length; t += 3) if (!(inn[old[t]] && inn[old[t + 1]] && inn[old[t + 2]])) I.push(old[t], old[t + 1], old[t + 2]); const map = new Int32Array(n).fill(-1); let k = 0; for (const i of I) if (map[i] < 0) map[i] = k++; for (const key in G.attributes) { const a = G.attributes[key], q = a.itemSize, b = new a.array.constructor(k * q); for (let i = 0; i < n; i++) if (map[i] >= 0) for (let e = 0; e < q; e++) b[map[i] * q + e] = a.array[i * q + e]; G.setAttribute(key, new THREE.BufferAttribute(b, q)); } G.setIndex(new THREE.BufferAttribute(Uint32Array.from(I, i => map[i]), 1)); }
    raw(lift) { // lift(p): last change to every point and bone
      const TAG = { coat: 1, skin: 2, beard: 3 }, N = this.geos.reduce((a, g) => a + g[0].attributes.position.count, 0), R = { def: this.names.map(n => { const d = this.defs[n], p = [d[1], d[2], d[3]]; if (lift) lift(p); return [n, d[0] === null ? -1 : this.idx[d[0]], p]; }), n: N, pos: new Float32Array(N * 3), nor: new Float32Array(N * 3), col: new Float32Array(N * 3), fx: new Float32Array(N * 3), tag: new Uint8Array(N), si: new Uint8Array(N * 4), sw: new Float32Array(N * 4) }, I = []; let o = 0;
      const same = (c, i, h) => { const q = lin(h), l = Math.hypot(...q), m = Math.hypot(c[i], c[i + 1], c[i + 2]) || 1; return Math.abs(c[i] / m - q[0] / l) + Math.abs(c[i + 1] / m - q[1] / l) + Math.abs(c[i + 2] / m - q[2] / l) < .012; };
      for (const [G, op] of this.geos) {
        const A = G.attributes, n = A.position.count, p = A.position.array, c = A.color.array, f = A.aFx.array, si = A.skinIndex.array, sw = A.skinWeight.array;
        for (let i = 0; i < n; i++) {
          const v = o + i, P = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]; let W = {}; for (let k = 0; k < 4; k++) if (sw[i * 4 + k]) { const b = this.names[si[i * 4 + k]]; W[b] = (W[b] || 0) + sw[i * 4 + k]; } if (op.wt) W = op.wt(P[0], P[1], P[2], W) || W;
          const L = Object.entries(W).filter(e => e[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4), t = L.reduce((a, e) => a + e[1], 0); L.forEach((e, k) => { if (this.idx[e[0]] === undefined) throw new Error('no bone ' + e[0]); R.si[v * 4 + k] = this.idx[e[0]]; R.sw[v * 4 + k] = e[1] / t; });
          if (lift) lift(P); R.pos.set(P, v * 3); for (let k = 0; k < 3; k++) { R.nor[v * 3 + k] = A.normal.array[i * 3 + k]; R.col[v * 3 + k] = c[i * 3 + k]; R.fx[v * 3 + k] = f[i * 4 + k]; } if (op.light) R.fx[v * 3] = Math.max(op.light, R.fx[v * 3]);
          R.tag[v] = typeof op.tag === 'string' ? TAG[op.tag] : (op.tag || []).reduce((a, [h, g]) => a || (same(c, i * 3, h) ? TAG[g] : 0), 0);
        }
        for (const i of G.index.array) I.push(i + o); o += n;
      }
      R.idx = Uint32Array.from(I); return R;
    }
  }
  // the same for a thing with no bones
  const still = (list, cell, hair) => { const G = mesh(list, { cell }), b = new Body({ root: [null, 0, 0, 0] }); const dress = g => { const n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4), 4)); const w = new Float32Array(n * 4); for (let i = 0; i < n; i++) w[i * 4] = 1; g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); return g; }; b.geos.push([dress(G), {}]); (hair || []).forEach(h => b.geos.push([dress(locks(G, h)), {}])); const R = b.raw(); R.still = true; return R; };

  // small wet eyeball with a pinprick pupil and a heavy lid
  function eye(hang, bone, p, r, o) {
    const g = new THREE.Group(), tint = LOOK.tint, ball3 = new THREE.Group();
    const w = new THREE.Mesh(tint(new THREE.SphereGeometry(r, 12, 8), o.white || '#f3ecd8', 8, 0), LOOK.solid);
    const pu = new THREE.Mesh(tint(new THREE.SphereGeometry(r * (o.pupil || 0.42), 8, 6), '#08070a', 5, 0), LOOK.solid); pu.scale.z = 0.4; pu.position.z = r * 0.9;
    const gl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 6, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.5) })); gl.position.set(r * 0.22, r * 0.3, r * 0.98);
    ball3.add(w, pu); g.add(ball3, gl);
    const lidG = tint(new THREE.SphereGeometry(r * 1.13, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), o.lid, 0, 0);
    const up = new THREE.Mesh(lidG, LOOK.solid), lo = new THREE.Mesh(lidG, LOOK.solid); g.add(up, lo); lo.scale.y = -1;
    [w, up].forEach(m => { m.receiveShadow = true; });
    hang(bone, g, p[0], p[1], p[2]); g.rotation.y = o.turn || 0;
    const e = { g, lids: [up, lo], open: o.open === undefined ? 0.6 : o.open, roll: o.roll || 0, low: o.low || 0.15 };
    e.set = (x, y, shut) => { // look right/up in radians; shut 0..1
      ball3.rotation.set(-y, x, 0); const op = e.open * (1 - shut);
      up.rotation.set(1.25 - 2.5 * op, 0, e.roll); lo.rotation.set(0.55 - 0.85 * shut, 0, -e.roll * 0.4);
    };
    e.set(0, 0, 0); return e;
  }
  const rigid = (list, cell, o) => { const m = new THREE.Mesh(mesh(list, Object.assign({ cell }, o || {})), LOOK.solid); m.castShadow = m.receiveShadow = true; return m; };

  const SHAPES = {};
  // how each figure's left hand was sculpted: the way the fingers point and the way the thumb points
  const HANDS = { santa: { along: [.70, -.72, .10], thumb: [.1, -.1, 1] }, elf: { along: [.72, -.66, .06], thumb: [.1, .0, 1] } };

  // ------------------------------------------------------------------ Santa
  SHAPES.santa = () => {
    const defs = {
      root: [null, 0, 0, 0], hips: ['root', 0, 0.86, 0], hipS: ['hips', 0, 0.66, 0], spine: ['hips', 0, 1.0, 0], spiS: ['spine', 0, 1.0, 0], belly: ['hips', 0, 0.98, 0.14], chest: ['spine', 0, 1.24, -0.01], chS: ['chest', 0, 1.24, -0.01],
      head: ['chest', 0, 1.50, 0.02], beard: ['head', 0, 1.56, 0.14], beard2: ['beard', 0.01, 1.36, 0.22], browL: ['head', 0.075, 1.85, 0.21], browR: ['head', -0.075, 1.83, 0.21],
      hat1: ['head', 0, 1.95, 0.0], hat2: ['hat1', -0.06, 2.19, -0.05], hat3: ['hat2', -0.22, 2.25, -0.09],
      sc1: ['chest', -0.05, 1.43, -0.12], sc2: ['sc1', -0.04, 1.43, -0.30], sc3: ['sc2', -0.02, 1.43, -0.47], sc4: ['sc3', 0, 1.43, -0.63], sack: ['chest', -0.05, 1.30, -0.24]
    };
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) Object.assign(defs, { ['skF' + n]: ['hips', .13 * s, .84, .13], ['skB' + n]: ['hips', .13 * s, .84, -.13], ['arm' + n]: ['chest', .19 * s, 1.36, 0], ['fore' + n]: ['arm' + n, .43 * s, 1.10, -.01], ['hand' + n]: ['fore' + n, .64 * s, .85, .02], ['leg' + n]: ['hips', .10 * s, .80, 0], ['shin' + n]: ['leg' + n, .13 * s, .46, .03], ['foot' + n]: ['shin' + n, .14 * s, .13, 0] });
    const F = new Body(defs), BAG = new Body(defs);
    // hips, back, belly and the four flaps of the skirt share the coat between them; arms keep what they have
    const TORSO = ['hips', 'spine', 'chest', 'belly'], torso = (x, y, z) => { const a = sm(.82, 1.02, y), b = sm(1.02, 1.26, y), sk = .92 * sm(.86, .68, y), be = .60 * Math.exp(-Math.pow((y - .98) / .17, 2)) * sm(0, .22, z), L = sm(-.10, .10, x), f = sm(-.12, .12, z), r = 1 - be; return { belly: be, hipS: (1 - a) * (1 - sk) * r, spiS: Math.max(0, a - b) * r, chS: b * r, skFL: sk * L * f, skFR: sk * (1 - L) * f, skBL: sk * L * (1 - f), skBR: sk * (1 - L) * (1 - f) }; };
    const wt = (x, y, z, W) => { let t = 0; const o = {}; for (const k in W) if (TORSO.includes(k)) t += W[k]; else o[k] = W[k]; if (t) { const q = torso(x, y, z); for (const k in q) o[k] = (o[k] || 0) + q[k] * t; } return o; };
    const RED = '#c4332c', RED2 = '#b32c2e', FURC = '#cfc0a0', SKIN = '#e6b49a', NOSE = '#b52a3c', WOOL = '#e6e0cf', BOOT = '#46332a', TROU = '#3d3a52', MIT = '#5f6f52';
    const fold = (a, y) => { const w = Math.max(0, Math.min(1, (0.98 - y) / 0.4)); return w * (0.02 * Math.sin(a * 6 + 1.3) + 0.013 * Math.sin(a * 11 + y * 5) + 0.012 * Math.sin(a * 3 - 0.6)) + 0.007 * Math.sin(y * 34 + 3 * Math.sin(a * 2)) * (y > 1.0 ? 1 : 0.2); };
    const coat = [
      lathe([[0.64, 0.305], [0.72, 0.275], [0.82, 0.242], [0.88, 0.23], [0.98, 0.25]], 1, 0.9, [0, 0], { b: 'hips', c: RED, m: 1, k: 0.03 }, fold),
      lathe([[0.9, 0.236], [1.0, 0.245], [1.12, 0.228], [1.26, 0.19], [1.38, 0.13], [1.47, 0.08]], 1, 0.86, [0, -0.005], { b: 'chest', c: RED, m: 1, k: 0.09 }, fold),
      egg([0, 1.0, 0.085], [0.225, 0.18, 0.205], { b: 'belly', c: RED, m: 1, k: 0.06 }),
      cone([-0.15, 1.37, -0.01], [0.15, 1.37, -0.01], 0.085, 0.085, { b: 'chest', c: RED, m: 1, k: 0.07 })
    ];
    const arm = s => [
      ...tube([[0.17 * s, 1.37, -0.005], [0.31 * s, 1.24, -0.01], [0.43 * s, 1.10, -0.01]], [0.083, 0.073, 0.07], { b: s > 0 ? 'armL' : 'armR', c: RED, m: 1, k: 0.05, n: [0.007, 16] }),
      ...tube([[0.43 * s, 1.10, -0.01], [0.53 * s, 0.98, 0.0], [0.625 * s, 0.868, 0.018]], [0.07, 0.069, 0.076], { b: s > 0 ? 'foreL' : 'foreR', c: RED, m: 1, k: 0.03, n: [0.007, 16] }),
      cone([0.612 * s, 0.884, 0.016], [0.642 * s, 0.846, 0.02], 0.085, 0.085, { b: s > 0 ? 'foreL' : 'foreR', c: FURC, m: 2, k: 0.008, fur: 0.045, n: [0.01, 24] }),
      egg([0.72 * s, 0.745, 0.035], [0.082, 0.118, 0.066], { b: s > 0 ? 'handL' : 'handR', c: MIT, m: 1, k: 0.02, n: [0.004, 30] }, [0, 0, 0.7 * s]),
      cone([0.67 * s, 0.79, 0.075], [0.71 * s, 0.725, 0.15], 0.036, 0.04, { b: s > 0 ? 'handL' : 'handR', c: MIT, m: 1, k: 0.025 })
    ];
    const leg = s => {
      const L = s > 0 ? 'L' : 'R', out = 0.035 * s;
      return [
        ...tube([[0.09 * s, 0.84, 0], [0.12 * s, 0.63, 0.015], [0.13 * s, 0.46, 0.03]], [0.10, 0.080, 0.070], { b: 'leg' + L, c: TROU, m: 1, k: 0.03, n: [0.006, 18] }),
        cone([0.13 * s, 0.46, 0.03], [0.14 * s, 0.27, 0.01], 0.070, 0.074, { b: 'shin' + L, c: TROU, m: 1, k: 0.02, n: [0.007, 18] }),
        cone([0.14 * s, 0.315, 0.008], [0.14 * s, 0.13, 0], 0.102, 0.090, { b: 'shin' + L, c: BOOT, m: 3, k: 0.004, n: [0.008, 14], s: 0.6 }),
        ring([0.14 * s, 0.325, 0.008], 0.092, 0.092, 0.028, { b: 'shin' + L, c: '#5b4330', m: 3, k: 0.01, n: [0.008, 20] }),
        ...tube([[0.14 * s, 0.10, -0.03], [0.15 * s + out * 0.5, 0.09, 0.08], [0.16 * s + out, 0.10, 0.2]], [0.085, 0.082, 0.102], { b: 'foot' + L, c: BOOT, m: 3, k: 0.04, s: 0.9 }),
        ...tube([[0.14 * s, 0.022, -0.05], [0.15 * s + out * 0.5, 0.02, 0.08], [0.16 * s + out, 0.025, 0.21]], [0.088, 0.085, 0.104], { b: 'foot' + L, c: '#1b1413', m: 3, k: 0.006 })
      ].map(p => { if (p.f && p.c === '#1b1413') { const g = p.f; p.f = (x, y, z) => Math.max(g(x, y, z), Math.abs(y - 0.02) - 0.024); } return p; });
    };
    const hem = custom((x, y, z) => { const a = Math.atan2(x, z / 0.9), r = 0.305 + fold(a, 0.64), q = Math.hypot(x, z / 0.9) - r, h = y - 0.645; return Math.hypot(q, h) * 0.93 - 0.050; },
      [-0.42, 0.57, -0.38, 0.42, 0.72, 0.38], { b: 'hips', c: FURC, m: 2, k: 0.008, fur: 0.055, n: [0.012, 22] });
    const patches = [
      box([0.17, 0.70, 0.16], [0.062, 0.07, 0.12], 0.01, { op: 'paint', c: '#b07a35', m: 1 }, [0, 0.6, 0.14]),
      box([-0.19, 0.93, 0.13], [0.07, 0.05, 0.12], 0.01, { op: 'paint', c: '#56607a', m: 1 }, [0, -0.7, -0.2]),
      box([-0.15, 0.755, -0.24], [0.062, 0.055, 0.1], 0.01, { op: 'paint', c: '#56607a', m: 1 }, [0, 0.4, 0.2]),
      // the back, which is what you see most: a big mustard patch
      box([-0.03, 1.135, -0.24], [0.095, 0.085, 0.12], 0.01, { op: 'paint', c: '#c9923a', m: 1 }, [0, 0, 0.12]),
      box([0.43, 1.10, -0.06], [0.055, 0.06, 0.07], 0.01, { op: 'paint', c: '#b07a35', m: 1 }, [0, 0, 0.8]),
      box([0, 0.77, 0.3], [0.009, 0.28, 0.2], 0.003, { op: 'paint', c: '#4b1218', m: 1 }),
      box([0, 1.2, 0.3], [0.009, 0.2, 0.2], 0.003, { op: 'paint', c: '#4b1218', m: 1 })
    ];
    const vent = tube([[0.0, 0.66, -0.292], [0.004, 0.75, -0.25], [0.0, 0.835, -0.222]], [0.036, 0.032, 0.026], { b: 'hips', c: FURC, m: 2, k: 0.008, fur: 0.04, n: [0.01, 24] }), ruff = ring([0, 1.395, -0.015], 0.175, 0.150, 0.046, { b: 'chest', c: FURC, m: 2, k: 0.01, fur: 0.05, n: [0.012, 22] }, [-0.10, 0, 0]);
    const bodyAll = [...coat, hem, ...vent, ruff, ...arm(1), ...arm(-1)], cuffHair = { dir: (x, y, z, a, b, c) => [a + 0.25, b - 0.35, c], width: 0.013, tip: 1.2 };
    F.add([...bodyAll, ...patches], { cell: 0.0145, tau: 0.034, wt, tag: [[RED, 'coat']], hair: [Object.assign({ count: 850, seed: 3 }, cuffHair, { width: .018 })] });
    F.add([...leg(1), ...leg(-1)], { cell: 0.0155, tau: 0.03, light: .5 });

    // belt, buckle, toggles, strap
    const beltPts = [], n = 26; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; beltPts.push([Math.sin(a) * 0.3, 0.885 - 0.03 * Math.cos(a) + 0.012 * Math.sin(a), Math.cos(a) * 0.3]); }
    const B0 = [...coat], bp = onto(B0, beltPts, 0.004), strapPts = [[0.13, 1.40, 0.14], [0.08, 1.27, 0.3], [0, 1.13, 0.32], [-0.1, 1.0, 0.3], [-0.2, 0.93, 0.2], [-0.28, 0.92, 0.02], [-0.22, 0.97, -0.2], [-0.12, 1.02, -0.3], [-0.02, 1.2, -0.3], [0.08, 1.36, -0.16], [0.13, 1.42, 0.0], [0.13, 1.40, 0.14]], strap = onto(B0, strapPts, 0.004);
    const flat = (pts, r, o) => tube(pts, pts.map(() => r), o, 1);
    const belt = [...flat(bp, 0.031, { b: 'hips', c: '#5a3a22', m: 3, k: 0.012, s: 0.2 })]; BAG.add(flat(strap, 0.021, { b: 'chest', c: '#8a643c', m: 3, k: 0.01, s: 0.2 }), { cell: 0.0115, tau: 0.05, ao: B0, wt });
    const bk = onto(B0, [[0.015, 0.845, 0.4]], 0.012)[0];
    belt.push(box([bk[0], bk[1], bk[2] + 0.012], [0.058, 0.046, 0.013], 0.008, { b: 'hips', c: '#c79a45', m: 5, k: 0.002 }, [0, 0, -0.14]));
    belt.push(box([bk[0], bk[1], bk[2] + 0.03], [0.034, 0.024, 0.012], 0.006, { b: 'hips', op: 'sub', c: '#2a1a12', k: 0.002 }, [0, 0, -0.14]));
    onto(B0, [[0.01, 1.09, 0.4], [-0.005, 1.19, 0.4], [0.008, 0.76, 0.4], [-0.004, 0.67, 0.4]], 0.012).forEach((p, i) => belt.push(cone([p[0] - 0.036, p[1] + 0.006 * (i - 1), p[2]], [p[0] + 0.036, p[1] - 0.006, p[2]], 0.017, 0.018, { b: i < 2 ? 'spine' : 'hips', c: '#c39a64', m: 5, k: 0 })));
    for (const s of [1, -1]) { const q = onto(B0, [[0.085 * s, 0.90, -0.4]], 0.014)[0]; belt.push(ball(q, 0.029, { b: 'hips', c: '#d9ac50', m: 5, k: 0.002, s: 0 })); }
    F.add(belt, { cell: 0.0105, tau: 0.05, ao: B0, wt });

    // head: long, jowly, with an enormous cold nose
    const hs = l => moved(l, [0, 1.52, 0.03], 1.24);
    const skull = hs([
      egg([0, 1.665, 0.02], [0.132, 0.165, 0.135], { b: 'head', c: SKIN, k: 0.05 }),
      egg([0.08, 1.635, 0.105], [0.052, 0.06, 0.055], { b: 'head', c: '#d98a80', k: 0.07 }), egg([-0.08, 1.632, 0.105], [0.054, 0.062, 0.056], { b: 'head', c: '#d98a80', k: 0.07 }),
      cone([-0.075, 1.775, 0.11], [0.075, 1.78, 0.11], 0.026, 0.026, { b: 'head', c: SKIN, k: 0.04 }),
      cone([0, 1.70, 0.15], [0.008, 1.64, 0.215], 0.02, 0.042, { b: 'head', c: '#cf5f5c', k: 0.03 }),
      egg([0.013, 1.618, 0.262], [0.071, 0.062, 0.066], { b: 'head', c: NOSE, k: 0.035 }),
      ball([0.062, 1.618, 0.213], 0.03, { b: 'head', c: NOSE, k: 0.025 }), ball([-0.045, 1.614, 0.213], 0.031, { b: 'head', c: NOSE, k: 0.025 }),
      egg([0.146, 1.655, 0.01], [0.026, 0.06, 0.042], { b: 'head', c: '#d07a72', k: 0.02 }, [0, 0.5, -0.2]), egg([-0.146, 1.655, 0.01], [0.026, 0.06, 0.042], { b: 'head', c: '#d07a72', k: 0.02 }, [0, -0.5, 0.2]),
      ball([0.046, 1.728, 0.175], 0.034, { op: 'sub', b: 'head', k: 0.025 }), ball([-0.046, 1.724, 0.175], 0.034, { op: 'sub', b: 'head', k: 0.025 }),
      egg([0.05, 1.676, 0.15], [0.036, 0.012, 0.05], { op: 'paint', c: '#b5604f', soft: 0.02 }), egg([-0.05, 1.672, 0.15], [0.034, 0.012, 0.05], { op: 'paint', c: '#c4735f', soft: 0.02 })
    ]);
    const gSkull = F.add(skull, { cell: 0.0095, fine: 1.6, tau: 0.04, tag: 'skin' });
    const strand = [0.013, 60, 6, 60];
    const beard = hs([
      egg([0, 1.66, -0.05], [0.14, 0.15, 0.115], { b: 'head', c: WOOL, m: 2, k: 0.04, fur: 0.07, n: strand }), egg([0, 1.55, -0.03], [0.12, 0.08, 0.10], { b: 'head', c: WOOL, m: 2, k: 0.04, fur: 0.07, n: strand }),
      egg([0, 1.49, 0.125], [0.152, 0.13, 0.098], { b: 'beard', c: WOOL, m: 2, k: 0.05, fur: 0.1, n: strand }),
      ...tube([[0, 1.46, 0.15], [0.01, 1.32, 0.205], [0.035, 1.19, 0.215]], [0.135, 0.092, 0.03], { b: ['beard', 'beard2'], c: WOOL, m: 2, k: 0.05, fur: 0.13, n: strand }),
      cone([0.135, 1.70, 0.045], [0.12, 1.53, 0.08], 0.032, 0.055, { b: 'head', c: WOOL, m: 2, k: 0.04, fur: 0.05, n: strand }), cone([-0.135, 1.70, 0.045], [-0.12, 1.53, 0.08], 0.032, 0.055, { b: 'head', c: WOOL, m: 2, k: 0.04, fur: 0.05, n: strand }),
      egg([0.0, 1.522, 0.232], [0.036, 0.02, 0.03], { op: 'paint', c: '#3a1218', soft: 0.004 }),
      cone([-0.026, 1.497, 0.222], [0.026, 1.497, 0.222], 0.014, 0.014, { b: 'beard', c: '#cf6a5c', k: 0.008 })
    ]);
    const gBeard = F.add(beard, { cell: 0.0140, tau: 0.05, tag: 'beard', ao: [...beard, ...skull, ...coat], hair: [{ count: 900, seed: 11, width: 0.021, tip: 1.12, pick: (x, y, z) => !(Math.abs(x) < 0.07 && y > 1.5 && z > 0.2), dir: (x, y, z, a, b, c) => [a * 0.5 + 0.1 - x * 0.6, -1.1, c * 0.35] }] });
    const tash = hs([
      ...tube([[0.012, 1.578, 0.225], [0.085, 1.556, 0.22], [0.15, 1.535, 0.17], [0.215, 1.575, 0.15]], [0.026, 0.037, 0.028, 0.005], { b: 'head', c: '#fbf6e8', m: 2, k: 0.02, n: strand }),
      ...tube([[-0.005, 1.578, 0.225], [-0.075, 1.545, 0.222], [-0.13, 1.485, 0.18], [-0.165, 1.41, 0.175]], [0.026, 0.037, 0.028, 0.005], { b: 'head', c: '#f2ecdc', m: 2, k: 0.03, n: strand }),
      ...tube([[0.024, 1.782, 0.19], [0.062, 1.812, 0.18], [0.125, 1.785, 0.14]], [0.014, 0.027, 0.009], { b: 'browL', c: '#f2ecdc', m: 2, k: 0.012, n: [0.006, 50] }),
      ...tube([[-0.022, 1.765, 0.195], [-0.062, 1.777, 0.19], [-0.125, 1.745, 0.14]], [0.015, 0.028, 0.010], { b: 'browR', c: '#f2ecdc', m: 2, k: 0.012, n: [0.006, 50] })
    ]);
    F.add(tash, { cell: 0.0095, tau: 0.05, tag: 'beard', ao: [...tash, ...skull] });

    // hat, slumped to one side
    const hat = hs([
      ...tube([[0, 1.835, -0.01], [-0.01, 1.935, -0.03], [-0.05, 2.06, -0.05], [-0.15, 2.11, -0.07], [-0.25, 2.03, -0.08], [-0.30, 1.90, -0.08]], [0.15, 0.125, 0.085, 0.062, 0.045, 0.03], { b: ['head', 'hat1', 'hat2', 'hat3', 'hat3'], c: RED2, m: 1, k: 0.04, n: [0.011, 13] }),
      ring([0, 1.845, -0.008], 0.136, 0.14, 0.040, { b: 'head', c: FURC, m: 2, k: 0.008, fur: 0.045, n: [0.012, 22] }, [-0.24, 0, -0.09]),
      ball([-0.31, 1.85, -0.08], 0.057, { b: 'hat3', c: '#e4dac0', m: 2, k: 0.004, fur: 0.05, n: [0.012, 26] }),
      box([0.06, 1.95, 0.08], [0.045, 0.035, 0.09], 0.01, { op: 'paint', c: '#b07a35', m: 1 }, [0, 0.4, 0.4])
    ]);
    const gHat = F.add(hat, { cell: 0.0145, tau: 0.045, tag: [[RED2, 'coat']], hair: [Object.assign({ count: 480, seed: 5 }, cuffHair, { width: .018, dir: (x, y, z, a, b, c) => [a + 0.3, b * 0.6 - 0.1, c] })] });
    // scarf with a long tail for the wind to take
    const stripes = (x, y, z) => Math.sin(z * 58) > 0.55 ? '#6d2f2c' : '#d9a13a';
    const flatTail = [...tube([[-0.05, 1.43, -0.08], [-0.045, 1.43, -0.2], [-0.03, 1.43, -0.38], [-0.01, 1.43, -0.55], [0, 1.43, -0.74]], [0.05, 0.056, 0.062, 0.068, 0.074], { b: ['sc1', 'sc1', 'sc2', 'sc3', 'sc4'], c: stripes, m: 1, s: 0.15, k: 0.02 }),
      ...[-0.052, -0.018, 0.018, 0.052].map((q, i) => cone([q, 1.43, -0.78], [q * 1.25, 1.43, -0.89 - 0.025 * (i % 2)], 0.017, 0.012, { b: 'sc4', c: '#c08f35', m: 1, k: 0.006 }))];
    const scarf = [
      ring([0, 1.455, 0.005], 0.150, 0.140, 0.05, { b: 'chS', c: '#d9a13a', m: 1, s: 0.5, k: 0.03, n: [0.009, 20] }, [0.12, 0, 0.05]),
      ...flatTail.map(p => { const f = p.f; p.f = (x, y, z) => f(x, (y - 1.43 - 0.012 * Math.sin(x * 38)) / 0.42 + 1.43, z) * 0.55; return p; })
    ];
    F.add(scarf, { cell: 0.0120, tau: 0.06, ao: [...scarf, ...coat] });

    // the sack: one toy's worth, much mended
    const sack = [
      egg([-0.03, 1.03, -0.345], [0.185, 0.2, 0.145], { b: 'sack', c: '#a39a78', m: 1, k: 0.06, n: [0.016, 9] }), egg([0.02, 0.92, -0.35], [0.16, 0.12, 0.135], { b: 'sack', c: '#a39a78', m: 1, k: 0.07, n: [0.012, 12] }),
      cone([-0.05, 1.2, -0.30], [-0.06, 1.30, -0.265], 0.05, 0.036, { b: 'sack', c: '#a39a78', m: 1, k: 0.06, n: [0.012, 25] }), ball([-0.065, 1.335, -0.265], 0.058, { b: 'sack', c: '#a39a78', m: 1, k: 0.02, n: [0.02, 26] }),
      ring([-0.06, 1.285, -0.27], 0.042, 0.042, 0.014, { b: 'sack', c: '#c9ab74', m: 1, k: 0.004 }, [0.2, 0, 0.1]),
      box([0.06, 1.0, -0.5], [0.06, 0.065, 0.08], 0.01, { op: 'paint', c: '#8d3230', m: 1 }, [0, 0, 0.25]), box([-0.13, 0.93, -0.47], [0.05, 0.045, 0.1], 0.01, { op: 'paint', c: '#56607a', m: 1 }, [0, 0, -0.2])
    ];
    BAG.add(sack, { cell: 0.016, tau: 0.05, ao: [...sack, ...coat] });

    F.hide(gSkull, [...beard, ...hat, ...tash]); F.hide(gBeard, [...skull, ...hat]); F.hide(gHat, [...skull, ...beard]);
    return { santa: F.raw(), bag: BAG.raw() };
  };

  // ------------------------------------------------------------------ the elf
  /* sculpted with the hips at .42 and the legs hanging straight, then lifted so his soles touch the ground */
  const LIFT = .32;
  SHAPES.elf = () => {
    const defs = {
      root: [null, 0, -LIFT, 0], hips: ['root', 0, 0.42, 0], hipS: ['hips', 0, 0.34, 0], spine: ['hips', 0, 0.56, -0.02], chest: ['spine', 0, 0.72, 0.01], head: ['chest', 0, 0.87, 0.12],
      earL: ['head', 0.15, 0.97, 0.16], earL2: ['earL', 0.29, 1.0, 0.13], earR: ['head', -0.15, 0.97, 0.16], earR2: ['earR', -0.29, 1.0, 0.13], hat1: ['head', 0, 1.13, 0.11], hat2: ['hat1', -0.03, 1.27, -0.01], hat3: ['hat2', -0.10, 1.29, -0.15], nose: ['head', 0, 0.97, 0.31]
    };
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) Object.assign(defs, { ['arm' + n]: ['chest', .13 * s, .78, .05], ['fore' + n]: ['arm' + n, .32 * s, .65, .05], ['hand' + n]: ['fore' + n, .51 * s, .52, .05], ['leg' + n]: ['hips', .085 * s, .40, .01], ['shin' + n]: ['leg' + n, .10 * s, .09, .035], ['foot' + n]: ['shin' + n, .105 * s, -.235, .0] });
    const F = new Body(defs);
    const GRN = '#6f7a34', SKIN = '#dcb699', NOSE = '#bf5566', SHAWL = '#6f5b86', HAT = '#43716f', sock = (x, y, z) => Math.sin(y * 48) > 0 ? '#c9b48c' : '#8e3a35';
    const torso = [
      ...tube([[0, 0.43, -0.01], [0, 0.6, -0.045], [0, 0.74, -0.01], [0, 0.84, 0.07]], [0.155, 0.14, 0.12, 0.07], { b: ['hipS', 'spine', 'chest'], c: GRN, m: 1, k: 0.05, n: [0.008, 14] }),
    ];
    const mantle = custom((x, y, z) => { const q = (y - 0.86) / 0.24, r = 0.07 + 0.15 * Math.sqrt(Math.max(0, -q)), a = Math.atan2(x, z); const d = Math.hypot(x / 1.12, z - 0.035 + (y - 0.8) * -0.25) - r - 0.012 * Math.sin(a * 7) * -q, low = 0.655 + 0.03 * Math.sin(a * 5 + 1) + 0.02 * Math.sin(a * 9) + 0.05 * Math.max(0, Math.cos(a)); return Math.max(d * 0.8, low - y, y - 0.87); },
      [-0.3, 0.58, -0.25, 0.3, 0.89, 0.3], { b: 'chest', c: SHAWL, m: 1, k: 0.02, fur: 0.02, n: [0.007, 18] });
    const leg = s => { const L = s > 0 ? 'L' : 'R', x = .105 * s; return [
      ...tube([[0.075 * s, 0.43, 0.0], [0.09 * s, 0.25, 0.025], [0.10 * s, 0.09, 0.035]], [0.085, 0.062, 0.054], { b: 'leg' + L, c: '#4b4a5c', m: 1, k: 0.03, n: [0.006, 20] }),
      cone([0.10 * s, 0.09, 0.035], [x, -0.20, 0.0], 0.050, 0.042, { b: 'shin' + L, c: sock, m: 1, k: 0.02 }),
      ...tube([[x, -0.20, -0.01], [x, -0.265, 0.0], [x * 1.12, -0.265, 0.13], [x * 1.2, -0.23, 0.22], [x * 1.2, -0.14, 0.24], [x * 1.18, -0.13, 0.19]], [0.056, 0.060, 0.062, 0.042, 0.026, 0.016], { b: 'foot' + L, c: '#6b4128', m: 3, k: 0.025, s: 1 }) ]; };
    const arm = s => { const L = s > 0 ? 'L' : 'R', h = 'hand' + L; const fin = (a, b, r) => cone([a[0] * s, a[1], a[2]], [b[0] * s, b[1], b[2]], r, r * 1.05, { b: h, c: SKIN, k: 0.014 }); return [
      ...tube([[0.12 * s, 0.78, 0.05], [0.22 * s, 0.73, 0.045], [0.32 * s, 0.65, 0.05]], [0.058, 0.048, 0.046], { b: 'arm' + L, c: GRN, m: 1, k: 0.03, n: [0.006, 22] }),
      ...tube([[0.32 * s, 0.65, 0.05], [0.41 * s, 0.59, 0.05], [0.475 * s, 0.545, 0.05]], [0.046, 0.046, 0.055], { b: 'fore' + L, c: GRN, m: 1, k: 0.02, n: [0.006, 22] }),
      cone([0.47 * s, 0.548, 0.05], [0.505 * s, 0.523, 0.05], 0.034, 0.03, { b: 'fore' + L, c: SKIN, k: 0.006 }),
      egg([0.55 * s, 0.49, 0.05], [0.052, 0.046, 0.044], { b: h, c: SKIN, k: 0.02 }), fin([0.57, 0.485, 0.085], [0.625, 0.44, 0.10], 0.021), fin([0.585, 0.475, 0.05], [0.65, 0.425, 0.05], 0.022), fin([0.57, 0.465, 0.02], [0.62, 0.42, 0.005], 0.021), fin([0.525, 0.49, 0.085], [0.545, 0.46, 0.135], 0.021) ]; };
    const skirt = custom((x, y, z) => { const a = Math.atan2(x, z), r = .165 + (.42 - y) * .42 + .010 * Math.sin(a * 6); return Math.max((Math.hypot(x, z + .005) - r) * .85, .275 + .018 * Math.sin(a * 5 + 1) + .012 * Math.sin(a * 11) - y, y - .47); }, [-.27, .24, -.27, .27, .48, .27], { b: 'hipS', c: GRN, m: 1, k: .04, n: [.007, 16] }), bodyAll = [...torso, skirt, mantle], wt = (x, y, z, W) => { if (W.hipS && y < .43) { const l = .70 * sm(.42, .29, y) * sm(-.14, .08, z), L = sm(-.07, .07, x), h = W.hipS; W.hipS = h * (1 - l); W.legL = h * l * L; W.legR = h * l * (1 - L); } return W; };
    F.add([...bodyAll, box([0.05, 0.75, -0.2], [0.05, 0.045, 0.12], 0.01, { op: 'paint', c: '#b5852e', m: 1 }, [0, 0, 0.3])], { cell: 0.0130, tau: 0.035, wt, tag: [[GRN, 'coat']], hair: [{ count: 130, seed: 9, width: 0.012, pick: (x, y) => y < 0.70 && y > .5, dir: (x, y, z, a, b, c) => [a * 0.4, -1, c * 0.4], len: () => 0.04 }] });
    F.add([...arm(1), ...arm(-1)], { cell: 0.0095, tau: 0.03, tag: [[GRN, 'coat']] }); F.add([...leg(1), ...leg(-1)], { cell: 0.0130, tau: 0.03, light: .5 });

    const flatEar = s => { const L = s > 0 ? 'L' : 'R'; const g = tube([[0.12 * s, 0.955, 0], [0.2 * s, 0.985, 0], [0.30 * s, 0.985, 0], [0.40 * s, 0.93, 0], [0.47 * s, 0.85, 0]], [0.036, 0.062, 0.058, 0.034, 0.008], { b: ['head', 'ear' + L, 'ear' + L + '2', 'ear' + L + '2'], c: SKIN, k: 0.03, s: 0.6 });
      const inn = tube([[0.18 * s, 0.972, 0.05], [0.30 * s, 0.98, 0.05], [0.40 * s, 0.92, 0.035]], [0.030, 0.042, 0.018], { op: 'paint', b: 'ear' + L, c: '#b9564c', soft: 0.02 });
      const z0 = q => 0.16 - 0.25 * (Math.abs(q) - 0.12); [...g, ...inn].forEach(p => { const f = p.f; p.f = (x, y, z) => f(x, y, (z - z0(x)) / 0.42) * 0.62; p.bb = [p.bb[0], p.bb[1], -0.02, p.bb[3], p.bb[4], 0.24]; }); return [...g, ...inn]; };
    const skull = [
      egg([0, 0.965, 0.18], [0.158, 0.132, 0.148], { b: 'head', c: SKIN, k: 0.04 }), egg([0, 0.885, 0.23], [0.085, 0.055, 0.075], { b: 'head', c: SKIN, k: 0.05 }),
      ball([0.095, 0.925, 0.265], 0.045, { b: 'head', c: '#cf8279', k: 0.045 }), ball([-0.095, 0.925, 0.265], 0.045, { b: 'head', c: '#cf8279', k: 0.045 }),
      ...tube([[0, 1.0, 0.31], [0.0, 0.985, 0.40], [0.006, 0.93, 0.475], [0.012, 0.875, 0.485]], [0.03, 0.043, 0.056, 0.063], { b: ['head', 'nose', 'nose'], c: NOSE, k: 0.03 }),
      ball([0.045, 0.95, 0.40], 0.025, { b: 'nose', c: NOSE, k: 0.02 }), ball([-0.045, 0.95, 0.40], 0.025, { b: 'nose', c: NOSE, k: 0.02 }),
      ...tube([[-0.075, 0.892, 0.292], [0.0, 0.868, 0.318], [0.075, 0.898, 0.29]], [0.007, 0.011, 0.007], { op: 'sub', b: 'head', c: '#3a1016', k: 0.008 }),
      ball([0.052, 1.0, 0.325], 0.03, { op: 'sub', b: 'head', k: 0.02 }), ball([-0.052, 0.998, 0.325], 0.03, { op: 'sub', b: 'head', k: 0.02 })
    ];
    const gSkull = F.add([...skull, ...flatEar(1), ...flatEar(-1)], { cell: 0.0098, fine: 1.65, tau: 0.03 });
    const bits = [
      egg([0.045, 0.868, 0.322], [0.021, 0.013, 0.034], { b: 'head', c: '#e0566a', k: 0.004 }, [0.5, 0, 0]), box([-0.022, 0.872, 0.315], [0.013, 0.014, 0.008], 0.004, { b: 'head', c: '#efe3bd', k: 0 }),
      ...tube([[0.02, 1.045, 0.328], [0.065, 1.062, 0.318], [0.115, 1.04, 0.28]], [0.009, 0.014, 0.006], { b: 'head', c: '#7a5a3a', m: 2, k: 0.01, n: [0.004, 60] }), ...tube([[-0.02, 1.05, 0.33], [-0.065, 1.085, 0.31], [-0.115, 1.07, 0.27]], [0.009, 0.014, 0.006], { b: 'head', c: '#7a5a3a', m: 2, k: 0.01, n: [0.004, 60] })
    ];
    F.add(bits, { cell: 0.0062, tau: 0.04 });
    const hat = [
      ...tube([[0, 1.05, 0.145], [0, 1.13, 0.10], [-0.02, 1.24, 0.03], [-0.07, 1.30, -0.09], [-0.13, 1.24, -0.21], [-0.15, 1.13, -0.27]], [0.148, 0.12, 0.085, 0.06, 0.042, 0.02], { b: ['head', 'hat1', 'hat2', 'hat3', 'hat3'], c: HAT, m: 1, k: 0.035, n: [0.01, 15] }),
      ring([0, 1.055, 0.15], 0.148, 0.146, 0.033, { b: 'head', c: '#35565a', m: 1, k: 0.012, n: [0.007, 26] }, [-0.22, 0, 0.04]),
      box([0.08, 1.16, 0.2], [0.04, 0.035, 0.1], 0.01, { op: 'paint', c: '#c0913c', m: 1 }, [0, 0, 0.3]), ball([-0.153, 1.10, -0.28], 0.032, { b: 'hat3', c: '#d9b24e', m: 5, k: 0.002, s: 0.2 })
    ];
    const gHat = F.add(hat, { cell: 0.0135, tau: 0.045, tag: [[HAT, 'coat']] });
    // a jeweller's glass over one eye makes that eye huge
    const bandPts = onto(skull.slice(0, 1), [[-0.10, 1.01, 0.32], [-0.17, 1.02, 0.2], [-0.12, 1.03, 0.05], [0.05, 1.03, 0.0], [0.17, 1.02, 0.15], [0.11, 1.03, 0.30], [0.0, 1.035, 0.34], [-0.05, 1.04, 0.33]], 0.004);
    F.add(tube(bandPts, bandPts.map(() => 0.013), { b: 'head', c: '#4a3220', m: 3, k: 0 }, 1), { cell: 0.0085 });

    F.hide(gSkull, hat); F.hide(gHat, skull);
    return { elf: F.raw(p => { p[1] += LIFT; }) };
  };

  // ------------------------------------------------------------------ the reindeer
  SHAPES.deer = () => {
    const defs = { root: [null, 0, 0, 0], body: ['root', 0, 1.02, -0.05], bodS: ['body', 0, 1.02, -0.05], rump: ['body', 0, 1.08, -0.24], rumS: ['rump', 0, 1.06, -0.4], chest: ['body', 0, 1.05, 0.20], cheS: ['chest', 0, 1.05, 0.32], neck1: ['chest', 0, 1.14, 0.48], neck2: ['neck1', 0, 1.33, 0.74], head: ['neck2', 0, 1.46, 0.92], jaw: ['head', 0, 1.40, 1.03], tail: ['rump', 0, 1.2, -0.66], mane: ['neck1', 0, 1.16, 0.64] };
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) Object.assign(defs, { ['ear' + n]: ['head', .11 * s, 1.57, .87], ['ear' + n + '2']: ['ear' + n, .24 * s, 1.60, .84], ['f1' + n]: ['chest', .15 * s, .95, .36], ['f2' + n]: ['f1' + n, .165 * s, .53, .39], ['f3' + n]: ['f2' + n, .165 * s, .13, .35], ['b1' + n]: ['rump', .15 * s, .95, -.44], ['b2' + n]: ['b1' + n, .17 * s, .50, -.64], ['b3' + n]: ['b2' + n, .17 * s, .12, -.56] });
    const F = new Body(defs), wt = (x, y, z, W) => { let t = 0; const o = {}; for (const k in W) if (k === 'body' || k === 'chest' || k === 'rump') t += W[k]; else o[k] = W[k]; if (t) { const r = sm(-.12, -.42, z), c = sm(.06, .34, z); o.rumS = r * t; o.cheS = c * t; o.bodS = (1 - r - c) * t; } return o; };
    const COAT = '#77573f', DARK = '#4a3428', PALE = '#c8b28e', LEG = '#4d382c', bodyC = (x, y, z) => { const q = noise(x * 5, y * 5, z * 5) * 0.12; return y < 0.86 + q ? PALE : z < -0.62 ? PALE : COAT; };
    const FN = [0.016, 26, 9, 26];
    const trunk = [
      egg([0, 1.03, -0.06], [0.285, 0.30, 0.50], { b: 'body', c: bodyC, m: 2, k: 0.08, fur: 0.085, n: FN }), egg([0, 1.09, 0.34], [0.215, 0.27, 0.25], { b: 'chest', c: bodyC, m: 2, k: 0.1, fur: 0.10, n: FN }), egg([0, 1.10, -0.44], [0.235, 0.24, 0.25], { b: 'rump', c: bodyC, m: 2, k: 0.1, fur: 0.08, n: FN }),
      egg([0, 1.26, 0.22], [0.12, 0.10, 0.2], { b: 'chest', c: COAT, m: 2, k: 0.1, fur: 0.09, n: FN })
    ];
    const neck = [...tube([[0, 1.12, 0.42], [0, 1.20, 0.62], [0, 1.34, 0.78], [0, 1.46, 0.90]], [0.215, 0.185, 0.14, 0.115], { b: ['chest', 'neck1', 'neck2'], c: PALE, m: 2, k: 0.07, fur: 0.13, n: FN }),
      egg([0, 1.03, 0.68], [0.10, 0.17, 0.10], { b: 'mane', c: '#d9c8a6', m: 2, k: 0.08, fur: 0.17, n: FN }, [0.35, 0, 0])];
    const fore = s => { const n = s > 0 ? 'L' : 'R'; return [
      cone([0.14 * s, 1.0, 0.34], [0.165 * s, 0.53, 0.39], 0.12, 0.05, { b: 'f1' + n, c: COAT, m: 2, k: 0.06, fur: 0.05, n: FN }), ball([0.165 * s, 0.53, 0.40], 0.062, { b: 'f2' + n, c: LEG, m: 2, k: 0.03 }),
      cone([0.165 * s, 0.53, 0.39], [0.165 * s, 0.15, 0.35], 0.05, 0.037, { b: 'f2' + n, c: LEG, m: 2, k: 0.03, n: [0.006, 30] }), ball([0.165 * s, 0.145, 0.355], 0.058, { b: 'f3' + n, c: PALE, m: 2, k: 0.025, fur: 0.04 }), ...hoof(0.165 * s, 0.36, 'f3' + n) ]; };
    const hind = s => { const n = s > 0 ? 'L' : 'R'; return [
      cone([0.13 * s, 1.03, -0.42], [0.165 * s, 0.73, -0.42], 0.17, 0.10, { b: 'b1' + n, c: COAT, m: 2, k: 0.07, fur: 0.07, n: FN }), cone([0.165 * s, 0.74, -0.42], [0.17 * s, 0.50, -0.63], 0.095, 0.052, { b: 'b1' + n, c: COAT, m: 2, k: 0.05, fur: 0.04, n: FN }),
      ball([0.17 * s, 0.50, -0.645], 0.056, { b: 'b2' + n, c: LEG, m: 2, k: 0.03 }), cone([0.17 * s, 0.50, -0.635], [0.17 * s, 0.14, -0.56], 0.048, 0.038, { b: 'b2' + n, c: LEG, m: 2, k: 0.03, n: [0.006, 30] }), ball([0.17 * s, 0.14, -0.555], 0.058, { b: 'b3' + n, c: PALE, m: 2, k: 0.025, fur: 0.04 }), ...hoof(0.17 * s, -0.55, 'b3' + n) ]; };
    const hoof = (x, z, b) => [1, -1].map(d => egg([x + 0.036 * d, 0.045, z + 0.045], [0.043, 0.055, 0.085], { b, c: '#201816', m: 3, k: 0.012, s: 0.7 }, [0, 0.2 * d, 0]));
    const tail = [egg([0, 1.18, -0.70], [0.055, 0.11, 0.06], { b: 'tail', c: '#e4d6b8', m: 2, k: 0.04, fur: 0.09 }, [0.6, 0, 0])];
    const blanket = custom((x, y, z) => { const lo = 0.93 + 0.02 * Math.sin(z * 23); let d = Math.hypot(x / 1.0, (y - 1.05) / 1.0) - 0.302 - 0.055 * Math.max(0, 1 - Math.abs(z - 0.02) * 1.6) * (y > 1.05 ? 1 : 0.7); return Math.max(d * 0.85, Math.abs(z - 0.0 - 0.02 * Math.sin(y * 20)) - 0.235, lo - y); },
      [-0.42, 0.88, -0.28, 0.42, 1.48, 0.28], { b: 'body', c: (x, y, z) => { const u = Math.abs(z) / 0.235; return u > 0.86 ? '#c69340' : u > 0.55 ? '#8d2f2d' : u > 0.45 ? '#c69340' : Math.sin(y * 42 + 0.6) > 0.72 ? '#c9b48c' : '#3f5a5c'; }, m: 1, k: 0.0, s: 0.5, n: [0.01, 9] });
    const coarse = (x, y, z, a, b, c) => [a * 0.35, b * 0.2 - 0.85, c * 0.3 - 0.35];
    F.add([...trunk, ...neck, ...fore(1), ...fore(-1), ...hind(1), ...hind(-1), ...tail], { cell: 0.0185, tau: 0.05, wt, hair: [
      { count: 2300, seed: 21, width: 0.027, tip: 1.3, dir: coarse, pick: (x, y, z) => y > 0.6 && !(Math.abs(z) < 0.22 && y > 0.93 && z < 0.4) && !(z > 0.2 && z < 0.34 && y > 0.98) }, { count: 480, seed: 31, width: 0.026, tip: 1.25, pick: (x, y, z) => y < 1.02 && z > 0.55, dir: (x, y, z, a, b, c) => [a * 0.3 + 0.12, -1.2, c * 0.2] },
      { count: 360, seed: 41, width: 0.024, tip: 1.2, pick: (x, y, z) => y < 0.92 && Math.abs(z) < 0.5, len: () => 0.12, dir: (x, y, z, a, b, c) => [a * 0.3 + 0.12, -1.2, -0.1] }, { count: 120, seed: 51, width: 0.018, pick: (x, y) => y < 0.25, dir: (x, y, z, a, b, c) => [a, -0.7, c] }] });
    F.add([blanket, box([0.15, 1.25, 0.06], [0.2, 0.06, 0.06], 0.01, { op: 'paint', c: '#7a6a8c', m: 1 }, [0, 0, -0.6])], { cell: 0.0165, tau: 0.1, ao: [blanket, ...trunk], wt });
    const gp = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * 6.2832; gp.push([Math.sin(a) * 0.42, 1.05 + Math.cos(a) * 0.45, 0.12]); }
    const girth = onto([...trunk, blanket], gp, 0.012), cp = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.2832; cp.push([Math.sin(a) * 0.3, 1.19 - 0.17 * Math.cos(a), 0.60 + 0.13 * Math.cos(a)]); }
    const collar = onto(neck.slice(0, 9), cp, 0.08), bell = collar[0];
    F.add([...tube(girth, girth.map(() => 0.018), { b: 'body', c: '#3a2719', m: 3, k: 0.005, s: 0.2 }, 1), ...tube(collar, collar.map(() => 0.026), { b: 'neck1', c: '#8f2f2a', m: 3, k: 0.005, s: 0.2 }, 1), ball([bell[0], bell[1] - 0.075, bell[2] + 0.02], 0.05, { b: 'mane', c: '#d9a94a', m: 5, k: 0.004, s: 0.2 }), box([bell[0], bell[1] - 0.10, bell[2] + 0.04], [0.04, 0.005, 0.05], 0.002, { op: 'sub', b: 'mane', c: '#2a1a12', k: 0 })], { cell: 0.0125, tau: 0.08, wt });

    // head: a great soft muzzle, small worried eyes far apart
    const FACE = '#6d4f3a';
    const skull = [
      egg([0, 1.505, 0.93], [0.122, 0.125, 0.165], { b: 'head', c: FACE, m: 2, k: 0.05, fur: 0.04, n: [0.006, 26] }), ...tube([[0, 1.50, 0.98], [0, 1.445, 1.14], [0, 1.40, 1.27]], [0.105, 0.09, 0.105], { b: 'head', c: (x, y, z) => z > 1.17 + 0.03 * noise(x * 20, y * 20, 0) ? '#a58a68' : FACE, m: 2, k: 0.06, n: [0.004, 30] }),
      egg([0.05, 1.355, 1.30], [0.062, 0.062, 0.075], { b: 'head', c: '#a58a68', m: 2, k: 0.03 }), egg([-0.05, 1.355, 1.30], [0.062, 0.062, 0.075], { b: 'head', c: '#a58a68', m: 2, k: 0.03 }),
      egg([0, 1.435, 1.345], [0.092, 0.066, 0.058], { b: 'head', c: '#2b1c1c', m: 0, k: 0.02, s: 0 }), ball([0.052, 1.43, 1.405], 0.02, { op: 'sub', b: 'head', c: '#0c0708', k: 0.012 }), ball([-0.052, 1.43, 1.405], 0.02, { op: 'sub', b: 'head', c: '#0c0708', k: 0.012 }),
      cone([0.075, 1.585, 0.985], [0.115, 1.55, 1.0], 0.034, 0.03, { b: 'head', c: FACE, m: 2, k: 0.04 }), cone([-0.075, 1.585, 0.985], [-0.115, 1.55, 1.0], 0.034, 0.03, { b: 'head', c: FACE, m: 2, k: 0.04 }),
      ball([0.118, 1.525, 1.045], 0.034, { op: 'sub', b: 'head', k: 0.025 }), ball([-0.118, 1.525, 1.045], 0.034, { op: 'sub', b: 'head', k: 0.025 })
    ];
    const jaw = [...tube([[0, 1.40, 1.02], [0, 1.335, 1.14], [0, 1.30, 1.27]], [0.075, 0.062, 0.058], { b: 'jaw', c: '#a58a68', m: 2, k: 0.04, fur: 0.05, n: [0.004, 30] })];
    const teeth = [-0.026, 0, 0.027].map((q, i) => box([q, 1.355 + 0.004 * i, 1.345 - Math.abs(q) * 0.5], [0.0125, 0.02, 0.009], 0.004, { b: 'jaw', c: '#efe3bd', k: 0 }, [0, 0, 0.12 * (i - 1)]));
    const ear = s => { const g = tube([[0.10 * s, 1.57, 0.87], [0.20 * s, 1.60, 0.85], [0.29 * s, 1.59, 0.83], [0.36 * s, 1.545, 0.82]], [0.035, 0.058, 0.045, 0.008], { b: s > 0 ? ['earL', 'earL2'] : ['earR', 'earR2'], c: FACE, m: 2, k: 0.03, fur: 0.05 }), h = [cone([0.18 * s, 1.59, 0.905], [0.30 * s, 1.58, 0.88], 0.03, 0.018, { op: 'sub', b: 'head', c: '#b07060', k: 0.012 })]; return [...g, ...h]; };
    F.add([...skull, ...jaw, ...ear(1), ...ear(-1)], { cell: 0.0105, tau: 0.03, ao: [...skull, ...jaw, ...neck], hair: [{ count: 240, seed: 61, width: 0.017, tip: 1.25, pick: (x, y, z) => z < 1.0 || y < 1.33, dir: (x, y, z, a, b, c) => [a * 0.5, -0.5 + b * 0.3, -0.6] }, { count: 60, seed: 62, width: 0.018, tip: 1.4, len: () => 0.12, pick: (x, y, z) => Math.abs(x) < 0.05 && y > 1.6, dir: (x, y, z) => [0.35, 0.15, 0.9] }] });
    F.add(teeth, { cell: 0.006 });
    // one antler whole, the other snapped
    const HORN = { b: 'head', c: '#b79a72', m: 6, k: 0.02, s: 1.2, n: [0.004, 30] }, T = (p, r) => tube(p, r, HORN);
    const antlers = [
      ...T([[0.055, 1.60, 0.88], [0.14, 1.74, 0.76], [0.29, 1.90, 0.68], [0.40, 2.10, 0.72], [0.40, 2.30, 0.86], [0.31, 2.42, 1.00]], [0.036, 0.032, 0.028, 0.026, 0.022, 0.01]), ...T([[0.07, 1.66, 0.85], [0.085, 1.72, 1.0], [0.07, 1.80, 1.12]], [0.026, 0.024, 0.009]), ...T([[0.08, 1.74, 1.02], [0.13, 1.79, 1.10]], [0.02, 0.008]),
      ...T([[0.22, 1.82, 0.71], [0.27, 1.92, 0.85], [0.27, 2.02, 0.95]], [0.024, 0.019, 0.007]), ...T([[0.39, 2.06, 0.71], [0.50, 2.16, 0.62], [0.54, 2.28, 0.60]], [0.024, 0.018, 0.006]), ...T([[0.41, 2.24, 0.82], [0.52, 2.38, 0.84], [0.55, 2.49, 0.90]], [0.022, 0.017, 0.006]), ...T([[0.38, 2.34, 0.90], [0.40, 2.48, 0.98]], [0.018, 0.006]),
      ...T([[-0.055, 1.60, 0.88], [-0.15, 1.73, 0.77], [-0.28, 1.86, 0.70], [-0.35, 1.98, 0.70]], [0.036, 0.032, 0.029, 0.027]), ...T([[-0.07, 1.66, 0.85], [-0.10, 1.71, 0.98], [-0.13, 1.71, 1.08]], [0.026, 0.02, 0.008]), ...T([[-0.23, 1.80, 0.72], [-0.34, 1.80, 0.80], [-0.43, 1.87, 0.86]], [0.023, 0.018, 0.007]),
      box([-0.39, 2.045, 0.70], [0.06, 0.03, 0.06], 0.004, { op: 'sub', b: 'head', c: '#e8d9b4', k: 0.0 }, [0.3, 0, 0.7])
    ];
    F.add(antlers, { cell: 0.0105, tau: 0.05 });
    const halter = onto(skull, [[0.0, 1.55, 1.10], [0.09, 1.50, 1.11], [0.12, 1.44, 1.11], [0.09, 1.36, 1.10], [0, 1.30, 1.1], [-0.09, 1.36, 1.10], [-0.12, 1.44, 1.11], [-0.09, 1.5, 1.11], [0, 1.55, 1.10]], 0.008), h2 = s => onto(skull, [[0.12 * s, 1.44, 1.11], [0.14 * s, 1.44, 1.0], [0.14 * s, 1.47, 0.9], [0.1 * s, 1.42, 0.82]], 0.012);
    F.add([halter, h2(1), h2(-1)].flatMap(q => tube(q, q.map(() => 0.017), { b: 'head', c: '#a8332c', m: 1, k: 0.004 }, 1)), { cell: 0.0105 });
    return { deer: F.raw() };
  };

  // ------------------------------------------------------------------ the bear: scraps and snow-cold fingers. Pale oat, one blue sleeve, a red bow, so he never melts into a coat, a nose or a fire
  SHAPES.bear = () => {
    const C = '#cbb98c', C2 = '#efe6cc', o = { c: C, m: 2, k: 0.02, s: 0, n: [0.006, 34], fur: 0.012 }, sleeve = Object.assign({}, o, { c: '#4c6c8c', m: 1, fur: 0 });
    const b = [egg([0, 0.085, 0], [0.078, 0.09, 0.068], o), ball([0.004, 0.215, 0.012], 0.072, o), ball([0.062, 0.275, 0], 0.027, o), ball([-0.055, 0.282, 0], 0.03, o),
      cone([0.05, 0.04, 0.03], [0.085, 0.03, 0.12], 0.036, 0.036, o), cone([-0.05, 0.04, 0.03], [-0.09, 0.03, 0.115], 0.036, 0.039, o), cone([0.06, 0.14, 0.01], [0.115, 0.085, 0.055], 0.027, 0.031, o), cone([-0.058, 0.142, 0.01], [-0.118, 0.098, 0.050], 0.030, 0.035, sleeve), ball([0.030, 0.062, 0.042], 0.040, o), egg([0.028, 0.140, 0.062], [0.032, 0.021, 0.013], { c: '#b32a30', m: 1, k: 0.002, s: 0 }, [0, 0, 0.5]), egg([-0.026, 0.140, 0.062], [0.032, 0.021, 0.013], { c: '#b32a30', m: 1, k: 0.002, s: 0 }, [0, 0, -0.45]), ball([0.001, 0.139, 0.072], 0.013, { c: '#b32a30', m: 1, k: 0, s: 0 }),
      egg([0.002, 0.20, 0.072], [0.036, 0.028, 0.03], Object.assign({}, o, { c: C2, k: 0.008 })), egg([0.002, 0.212, 0.10], [0.015, 0.011, 0.01], { c: '#1d1214', m: 0, k: 0.003, s: 0 }),
      ball([0.031, 0.236, 0.074], 0.0125, { c: '#0c0a0d', m: 5, k: 0, s: 0 }), ball([-0.029, 0.232, 0.074], 0.0155, { c: '#33566b', m: 5, k: 0, s: 0 }),
      box([0.02, 0.09, 0.07], [0.034, 0.034, 0.05], 0.006, { op: 'paint', c: '#7a5a86', m: 1 }, [0, 0, 0.3]), ball([0.085, 0.03, 0.15], 0.028, { op: 'paint', c: C2, m: 2 }), ball([-0.092, 0.03, 0.148], 0.03, { op: 'paint', c: C2, m: 2 })];
    return { bear: still(b, 0.0092, [{ count: 260, width: 0.009, tip: 1.2, seed: 77, dir: (x, y, z, a, q, c) => [a, q - 0.7, c] }]) };
  };

  // ------------------------------------------------------------------ small things: a lump of snow to shake off, the elf's stick, his eyeglass
  SHAPES.bits = () => {
    const sn = { c: '#dbe6f2', m: 1, k: 0.05, s: 1, n: [0.014, 14] }, wood = { c: '#a07c50', m: 6, k: 0.012, s: 0, n: [0.006, 24] };
    return {
      snow: still([egg([0, .012, 0], [.10, .046, .085], sn), egg([.055, .030, .02], [.055, .040, .055], sn), egg([-.045, .030, -.02], [.060, .042, .050], sn)], .026),
      stick: still([...tube([[0, .10, 0], [.008, -.12, .010], [-.012, -.42, .004], [.004, -.72, .02]], [.020, .023, .020, .013], wood), ...tube([[.004, -.20, .008], [.052, -.26, .02], [.072, -.31, .018]], [.015, .013, .009], wood)], .0135),
      glass: still([...tube([[0, 0, 0], [0, 0, 0.045]], [0.054, 0.060], { c: '#c79a45', m: 5, k: 0, s: 0 }, 1), cone([0, 0, 0.02], [0, 0, 0.2], 0.043, 0.047, { op: 'sub', c: '#5a4220', k: 0.003 }), cone([0, 0, -0.2], [0, 0, 0.02], 0.043, 0.043, { op: 'sub', c: '#5a4220', k: 0 })], .0095)
    };
  };

  // eyes are made on the spot. hang(bone, thing, x, y, z)
  const EYES = {
    santa: h => [eye(h, 'head', [0.055, 1.782, 0.212], 0.043, { lid: '#d29a86', open: 0.66, roll: -0.14, turn: 0.1, pupil: 0.36 }), eye(h, 'head', [-0.055, 1.776, 0.212], 0.043, { lid: '#d29a86', open: 0.58, roll: 0.22, turn: -0.1, pupil: 0.36 })],
    elf: h => [eye(h, 'head', [0.056, 0.998 + LIFT, 0.318], 0.030, { lid: '#c9a088', open: 0.62, roll: 0.2, turn: 0.1, pupil: 0.4 }), eye(h, 'head', [-0.06, 1.0 + LIFT, 0.322], 0.041, { lid: '#c9a088', open: 1.0, turn: -0.1, pupil: 0.3 })],
    deer: h => [eye(h, 'head', [0.112, 1.535, 1.018], 0.036, { lid: '#5c4231', open: 0.66, roll: -0.3, turn: 0.75, pupil: 0.45 }), eye(h, 'head', [-0.112, 1.535, 1.018], 0.036, { lid: '#5c4231', open: 0.8, roll: 0.25, turn: -0.75, pupil: 0.45 })]
  };

  // ------------------------------------------------------------------ keeping and fetching the finished meshes
  const pack = R => {
    const parts = [], n = R.n, put = (T, a, f) => parts.push(new Uint8Array((f ? T.from(a, f) : T.from(a)).buffer)), cl = (v, a, b) => Math.max(a, Math.min(b, Math.round(v))); if (n >= 65536) throw new Error('too many points');
    /* 19 bytes a point: place 6, normal 3, colour 2 (5-6-5 bits), light 1, material and tag 1, snow 1, two bones after the first 2 + 2 */
    const u8 = (k, f) => { const a = new Uint8Array(n * k); for (let i = 0; i < n; i++) f(i, a, i * k); parts.push(a); }, q = v => Math.sqrt(Math.max(0, Math.min(1, v)));
    put(Int16Array, R.pos, v => cl(v * 8000, -32767, 32767)); put(Uint16Array, R.idx); const c = new Uint16Array(n); for (let i = 0; i < n; i++) c[i] = Math.round(q(R.col[i * 3]) * 31) << 11 | Math.round(q(R.col[i * 3 + 1]) * 63) << 5 | Math.round(q(R.col[i * 3 + 2]) * 31); parts.push(new Uint8Array(c.buffer));
    put(Int8Array, R.nor, v => cl(v * 127, -127, 127)); u8(1, (i, a, o) => { a[o] = cl(R.fx[i * 3] * 200, 0, 255); }); u8(1, (i, a, o) => { a[o] = Math.round(R.fx[i * 3 + 1]) | R.tag[i] << 4; }); u8(1, (i, a, o) => { a[o] = cl(R.fx[i * 3 + 2] * 200, 0, 255); });
    if (!R.still) { u8(3, (i, a, o) => { for (let k = 0; k < 3; k++) a[o + k] = R.si[i * 4 + k]; }); u8(2, (i, a, o) => { const w = R.sw, t = w[i * 4] + w[i * 4 + 1] + w[i * 4 + 2]; a[o] = Math.round(w[i * 4 + 1] / t * 255); a[o + 1] = Math.round(w[i * 4 + 2] / t * 255); }); }
    let L = 0; for (const p of parts) L += p.length; const all = new Uint8Array(L); L = 0; for (const p of parts) { all.set(p, L); L += p.length; } return [{ def: R.def.map(d => [d[0], d[1], d[2].map(v => +v.toFixed(5))]), n, t: R.idx.length, still: R.still ? 1 : 0 }, all];
  };
  const unpack = (H, u) => {
    const n = H.n, R = { def: H.def, n, still: !!H.still }; let o = 0; const take = (T, k) => { const b = k * T.BYTES_PER_ELEMENT, a = new T(u.buffer.slice(u.byteOffset + o, u.byteOffset + o + b)); o += b; return a; };
    const p = take(Int16Array, n * 3); R.pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) R.pos[i] = p[i] / 8000; R.idx = take(Uint16Array, H.t); const c = take(Uint16Array, n); R.col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = c[i], r = (v >> 11) / 31, g = (v >> 5 & 63) / 63, b = (v & 31) / 31; R.col[i * 3] = r * r; R.col[i * 3 + 1] = g * g; R.col[i * 3 + 2] = b * b; }
    R.nor = take(Int8Array, n * 3); const f = take(Uint8Array, n), kt = take(Uint8Array, n), sn = take(Uint8Array, n); R.fx = new Float32Array(n * 4); R.tag = new Uint8Array(n); for (let i = 0; i < n; i++) { R.fx[i * 4] = f[i] / 200; R.fx[i * 4 + 1] = kt[i] & 15; R.fx[i * 4 + 2] = sn[i] / 200; R.tag[i] = kt[i] >> 4; }
    if (!H.still) { const si = take(Uint8Array, n * 3), sw = take(Uint8Array, n * 2); R.si = new Uint8Array(n * 4); R.sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { R.si[i * 4] = si[i * 3]; R.si[i * 4 + 1] = si[i * 3 + 1]; R.si[i * 4 + 2] = si[i * 3 + 2]; R.sw[i * 4 + 1] = sw[i * 2]; R.sw[i * 4 + 2] = sw[i * 2 + 1]; R.sw[i * 4] = 255 - sw[i * 2] - sw[i * 2 + 1]; } } return R;
  };
  const store = {}, OF = { santa: 'santa', bag: 'santa', elf: 'elf', deer: 'deer', bear: 'bear', snow: 'bits', stick: 'bits', glass: 'bits' };
  const raw = name => {
    if (store[name]) return store[name]; const B = FIGURES.BAKED && FIGURES.BAKED[name];
    if (B) { const s = atob(B[1]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); B[1] = null; return store[name] = unpack(B[0], u); }
    const all = SHAPES[OF[name]](); for (const k in all) store[k] = unpack(...pack(all[k])); return store[name];
  };
  // numbers -> a thing in the scene. wear: hang it on bones that are there already (the sack wears Santa's)
  const assemble = (name, wear) => {
    const R = raw(name), A = (a, n, q) => new THREE.BufferAttribute(a, n, !!q), group = new THREE.Group(), sh = R.shared || (R.shared = { nor: A(R.nor, 3, 1), fx: A(R.fx, 4), idx: A(R.idx, 1), si: R.si && A(R.si, 4), sw: R.sw && A(R.sw, 4, 1), pos: A(R.pos, 3), col: A(R.col, 3) });
    const g = new THREE.BufferGeometry(), own = name === 'santa' || name === 'bag', pos = own ? A(R.pos.slice(), 3) : sh.pos, col = own ? A(R.col.slice(), 3) : sh.col; g.setAttribute('position', pos); g.setAttribute('normal', sh.nor); g.setAttribute('color', col); g.setAttribute('aFx', sh.fx); g.setIndex(sh.idx); if (R.still) g.computeBoundingSphere(); else { g.setAttribute('skinIndex', sh.si); g.setAttribute('skinWeight', sh.sw); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3.4); }
    let bones = null, skel = null, m; if (R.still) m = new THREE.Mesh(g, LOOK.solid); else { if (wear) { bones = wear.bones; skel = wear.skel; } else { bones = {}; const list = R.def.map(([n, p, c]) => { const b = new THREE.Bone(), q = p < 0 ? [0, 0, 0] : R.def[p][2]; b.name = n; b.position.set(c[0] - q[0], c[1] - q[1], c[2] - q[2]); b.userData.at = c; bones[n] = b; if (p >= 0) bones[R.def[p][0]].add(b); return b; }); group.add(list[0]); group.updateMatrixWorld(true); skel = new THREE.Skeleton(list); } m = new THREE.SkinnedMesh(g, LOOK.skin); m.bind(skel, new THREE.Matrix4()); }
    m.castShadow = m.receiveShadow = true; group.add(m); return { name, R, group, mesh: m, bones, skel, pos, col };
  };
  return { Body, SHAPES, EYES, HANDS, LIFT, rigid, pack, assemble };
})();
