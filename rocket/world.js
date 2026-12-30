(function () {
  const T = TRACK, V = (x, y, z) => new THREE.Vector3(x, y, z), defs = [], ONLY = (new URLSearchParams(location.search).get('only') || '').split(',').filter(Boolean);
  const BASE = {
    low: [.98, .42, .36], mid: [.52, .23, .52], top: [.085, .07, .22], deep: [.16, .09, .27],
    sun: [-.35, .07, -.93], sunCol: [1, .55, .25],
    fog: .00105, sink: 1,
    day: 0, lit: 1,
    sky: [.85, .72, 1], ground: [.69, .38, .31], fill: .95, light: [1, .82, .65], strength: 1.25, from: [-20, 75, -34],
    road: [1, 1, 1], rain: 0, bloom: .6 };
  const KEYS = Object.keys(BASE), S = () => CITY.shared; let hemi, sun, pool = [], scene; const lamps = [], now = {};
  const near = (d, s) => { const inside = T.wrap(s - d.from) <= T.wrap(d.to - d.from); return inside ? 0 : Math.min(Math.abs(T.ahead(s, d.from)), Math.abs(T.ahead(s, d.to))); };
  function weigh(s) {
    const L = defs.filter(d => d.look), inside = d => T.wrap(s - d.from) < T.wrap(d.to - d.from), here = L.find(inside) || L[0]; if (!here) return [];
    const at = (x, l) => L.find(e => e !== here && Math.abs(T.ahead(e[l], x)) < 2), prev = at(here.from, 'to'), next = at(here.to, 'from'), w = new Map([[here, 1]]), fi = (here.fade || 120) / 2, u = T.ahead(here.from, s), v = T.ahead(s, here.to);
    if (prev && Math.abs(u) < fi) { const x = T.ease(-fi, fi, u); w.set(here, x); w.set(prev, 1 - x); } else if (next) { const fo = (next.fade || 120) / 2; if (Math.abs(v) < fo) { const x = T.ease(-fo, fo, -v); w.set(here, 1 - x); w.set(next, x); } }
    return L.map(d => [d, w.get(d) || 0]);
  }
  function lookAt(s) { const w = weigh(s); for (const k of KEYS) { const b = BASE[k], many = Array.isArray(b); let v = many ? [0, 0, 0] : 0, sum = 0; for (const [d, x] of w) if (x) { const q = d.look[k] === undefined ? b : d.look[k]; sum += x; if (many) v = v.map((c, i) => c + q[i] * x); else v += q * x; } now[k] = sum ? v : b; } STYLE.look(now); return w; }
  function seeded(n) { let z = n; return () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; }; }
  function shine(m) {
    m.onBeforeCompile = s => { Object.assign(s.uniforms, S());
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vg; varying vec3 hw;').replace('#include <project_vertex>', '#include <project_vertex>\nvg=glow; vec4 hp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nhp=instanceMatrix*hp;\n#endif\nhw=(modelMatrix*hp).xyz;' + STYLE.corner);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vg; varying vec3 hw;' + CITY.HAZE).replace('#include <dithering_fragment>', '#include <dithering_fragment>\nzRaw=gl_FragColor.rgb; zGlow=vg; gl_FragColor.rgb=haze(zLit(diffuseColor.rgb,gl_FragColor.rgb+vColor*vg,hw),hw);'); }; return m;
  }
  function kitFor(def, group, hazy, seed) {
    const kit = { T, V, THREE, group, name: def.name, rnd: seeded(seed), hazy, HAZE: () => CITY.HAZE, shared: CITY.shared,
      point: (s, t, h = 0) => T.point(s, t, h),
      square: s => PLACES.square(s),
      add(o) { group.add(o); return o; },
      lit: (color, more) => hazy(new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .7, metalness: .1 }, more))),
      glow: (color, more) => hazy(new THREE.MeshBasicMaterial(Object.assign({ color, side: THREE.DoubleSide }, more))),
      shader: (vertex, fragment, more = {}) => { const { uniforms, ...rest } = more; return new THREE.ShaderMaterial({ uniforms: Object.assign({}, CITY.shared, uniforms), vertexShader: vertex, fragmentShader: CITY.HAZE + fragment, ...rest }); },
      canvas(w, h, draw, more) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return Object.assign(t, more); },
      many(geo, material, list) { const q = new THREE.InstancedMesh(geo, material, list.length), m = new THREE.Matrix4(), one = new THREE.Quaternion(), c = new THREE.Color(); list.forEach((e, i) => { if (e.isMatrix4) return q.setMatrixAt(i, e); const z = e.size === undefined ? 1 : e.size; m.compose(V(...e.at), e.turn || one, Array.isArray(z) ? V(...z) : V(z, z, z)); q.setMatrixAt(i, m); if (e.color !== undefined) q.setColorAt(i, c.set(e.color)); }); q.frustumCulled = false; group.add(q); return q; },
      lamp(at, color, strength = 1.5, reach = 40) { const l = { at: V(...at), color: new THREE.Color(color), strength, reach, def }; lamps.push(l); return l; },
      batch: () => batch(group)
    }; return kit;
  }
  function batch(group) {
    const pos = [], nor = [], col = [], gl = [], idx = [], c = new THREE.Color(), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const B = {
      face(p, color, glow = 0) { const n = T.norm(T.cross(sub(p[1], p[0]), sub(p[2], p[0]))), k = pos.length / 3; c.set(color); for (const q of p) { pos.push(q[0], q[1], q[2]); nor.push(...n); col.push(c.r, c.g, c.b); gl.push(glow); } for (let i = 2; i < p.length; i++) idx.push(k, k + i - 1, k + i); return B; },
      box(P, a0, a1, t0, t1, h0, h1, color, glow = 0, skip = '') { const big = [Math.abs(a1 - a0), Math.abs(t1 - t0), Math.abs(h1 - h0)].sort((x, y) => x - y); if (big[0] > 2.4 || big[0] > .25 && big[1] > 4 && big[2] > 8) SCENERY.box(P, a0, a1, t0, t1, h0, h1); const q = (a, t, h) => P(a, t, h), A = q(a0, t0, h0), C = q(a0, t1, h0), D = q(a0, t1, h1), E = q(a0, t0, h1), F = q(a1, t0, h0), I = q(a1, t1, h0), J = q(a1, t1, h1), K = q(a1, t0, h1);
        if (!skip.includes('f')) B.face([A, C, D, E], color, glow); if (!skip.includes('b')) B.face([I, F, K, J], color, glow); if (!skip.includes('l')) B.face([F, A, E, K], color, glow); if (!skip.includes('r')) B.face([C, I, J, D], color, glow); if (!skip.includes('t')) B.face([E, D, J, K], color, glow); if (!skip.includes('u')) B.face([F, I, C, A], color, glow); return B; },
      geo(g, matrix, color, glow = 0) { const k = pos.length / 3, p = g.attributes.position, n = g.attributes.normal, v = V(0, 0, 0), nm = new THREE.Matrix3().getNormalMatrix(matrix); c.set(color); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(matrix); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); gl.push(glow); } if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(k + g.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(k + i); return B; },
      rod(a, b, r, color, glow = 0, sides = 6) { const A = V(...a), d = V(...b).sub(A), l = d.length(); return B.geo(new THREE.CylinderGeometry(r, r, l, sides, 1), new THREE.Matrix4().compose(A.addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)), color, glow); },
      done(more = {}) { const { shadow, ...rest } = more, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(gl, 1)); g.setIndex(idx); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, shine(new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide }, rest)))); if (shadow) m.castShadow = m.receiveShadow = true; group.add(m); return m; }
    }; return B;
  }
  function add(d) { if (ONLY.length && !ONLY.includes(d.name)) { if (d.look) defs.push({ name: d.name, from: d.from, to: d.to, fade: d.fade, look: d.look, bare: true }); return; } defs.push(d); }
  const COST = { sunset: [250, 40], depot: [90, 15], mall: [120, 15], cable: [90, 15], 'bridge 1': [30, 8], flyover: [120, 15], 'bridge 2': [60, 10], gates: [10, 5], giants: [40, 10], level: [220, 60] };
  function build(sc, hazy) {
    scene = sc; hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; const wide = T.arena ? 62 : 34; c.left = c.bottom = -wide; c.right = c.top = wide; c.near = 1; c.far = T.arena ? 260 : 160; sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(hemi, sun, sun.target);
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffffff, 0, 40); pool.push(l); scene.add(l); }
    return defs.map((d, i) => [d.bare || !d.build ? 1 : (COST[d.name] || [150])[0], () => { d.group = new THREE.Group(); d.group.name = d.name; scene.add(d.group); if (d.bare || !d.build) return; try { d.build(d.kit = kitFor(d, d.group, hazy, 100 + i * 37)); } catch (e) { console.error('place ' + d.name + ' failed to build: ' + (e.stack || e)); } }]);
  }
  const claims = () => defs.flatMap(d => { if (!d.claim) return []; try { return d.claim({ T, square: PLACES.square, point: T.point }); } catch (e) { console.error('place ' + d.name + ' claim: ' + (e.stack || e)); return []; } }), owned = n => defs.some(d => (d.owns || []).includes(n));
  function frame(f) {
    const w = lookAt(f.you.s), u = CITY.shared, set = (k, v) => u[k].value.set(...v); WORLD.weights = Object.fromEntries(w.map(([d, x]) => [d.name, x]));
    set('uSkyLow', now.low); set('uSkyMid', now.mid); set('uSkyTop', now.top); set('uSkyDeep', now.deep); set('uSunCol', now.sunCol); u.uSunDir.value.set(...now.sun).normalize(); u.uFog.value = now.fog; u.uSink.value = now.sink; u.uDay.value = now.day; u.uLit.value = now.lit; set('uRoad', now.road);
    u.uRain.value += ((f.roofed ? 0 : now.rain) - u.uRain.value) * Math.min(1, f.dt * 5);
    hemi.color.setRGB(...now.sky); hemi.groundColor.setRGB(...now.ground); hemi.intensity = now.fill; sun.color.setRGB(...now.light); sun.intensity = now.strength; sun.position.copy(f.p).add(V(...now.from).multiplyScalar(T.arena ? 1.6 : 1)); sun.target.position.copy(f.p); sun.target.updateMatrixWorld();
    for (const d of defs) { const far = near(d, f.you.s), on = far < (d.show || 450); d.group.visible = on; if (on && d.frame && !d.bare) try { d.frame(Object.assign({ near: d.look ? WORLD.weights[d.name] : far ? 0 : 1 }, f)); } catch (e) { if (!d.broke) { d.broke = true; console.error('place ' + d.name + ' frame: ' + (e.stack || e)); } } }
    const best = lamps.filter(l => l.def.group.visible).map(l => [l.strength * Math.max(0, 1 - l.at.distanceTo(f.p) / l.reach), l]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 4);
    pool.forEach((q, i) => { const b = best[i]; if (!b) { q.intensity = 0; return; } q.position.copy(b[1].at); q.color.copy(b[1].color); q.distance = b[1].reach * 1.6; q.intensity = b[0] * STYLE.lampK; });
  }
  function warm(draw) {
    return [null, ...defs].map(one => [one ? (COST[one.name] || [0, 25])[1] : 165, () => { const cut = []; for (const d of defs) d.group.visible = d === one; if (one) one.group.traverse(m => { if (m.frustumCulled) { m.frustumCulled = false; cut.push(m); } }); draw(); cut.forEach(m => m.frustumCulled = true); }]);
  }
  function check(name) {
    const C = 5, cells = new Map(), key = (x, y, z) => Math.floor(x / C) + ',' + Math.floor(y / C) + ',' + Math.floor(z / C), out = new Map();
    const near0 = (s, t, h) => { const p = T.point(s, t, h), k = key(...p); if (!cells.has(k)) cells.set(k, s); }; for (const d of T.decks) for (let u = d.a; u <= d.b; u += 2.5) { const e = T.edges(d, u); for (let t = e[0] - .2; t <= e[1] + 2.4; t += 2.5) for (let h = e[2]; h < e[2] + 11.5; h += 2.5) near0(u, Math.min(t, e[1] + .2), h); }
    const test = (x, y, z) => { const s0 = cells.get(key(x, y, z)); if (s0 === undefined) return null; const g = T.locate(x, y, z, s0); let bad = null; for (const d of T.decks) { if (d.skip) continue; const u = T.along(d, g.s); if (u < d.a || u > d.b) continue; const e = T.edges(d, u), wide = d.street ? -.5 * T.wide(g.s) : .2; if (g.t > e[0] - wide && g.t < e[1] + wide && g.h > e[2] + .25 && g.h < Math.min(e[2] + 9.2, T.roof(g.s, g.t, e[2] + 1) - .15)) bad = d.name; }
      if (bad && T.blocks.some(b => g.s > b.a - .3 && g.s < b.b + .3 && g.t > b.lo - .3 && g.t < b.hi + .3 && g.h > b.h0 - .3 && g.h < b.h1 + .3)) bad = null; return bad && [bad, g.s, g.t, g.h]; };
    const mark = (m, r) => { const k = r[0] + ' near ' + Math.round(r[1] / 10) * 10 + ' m', o = out.get(k) || { n: 0, t: [9e9, -9e9], h: [9e9, -9e9], m: new Set() }; o.n++; o.t = [Math.min(o.t[0], r[2]), Math.max(o.t[1], r[2])]; o.h = [Math.min(o.h[0], r[3]), Math.max(o.h[1], r[3])]; o.m.add(m.name || m.type); out.set(k, o); };
    const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), mm = new THREE.Matrix4(), im = new THREE.Matrix4(), t0 = performance.now(); let tris = 0, meshes = 0;
    const scan = m => { const g = m.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, copies = m.isInstancedMesh ? m.count : 1; for (let q = 0; q < copies; q++) { mm.copy(m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(q, im); mm.multiply(im); } for (let i = 0; i + 2 < n; i += 3) { const at = (v, j) => v.fromBufferAttribute(p, ix ? ix.getX(j) : j).applyMatrix4(mm); at(a, i); at(b, i + 1); at(c, i + 2); const long = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), k = Math.min(80, Math.max(1, Math.ceil(long / 1.3))); for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { const x = u / k, y = v / k, z = 1 - x - y, r = test(a.x * z + b.x * x + c.x * y, a.y * z + b.y * x + c.y * y, a.z * z + b.z * x + c.z * y); if (r) mark(m, r); } } } };
    const sig = m => m.matrixWorld.elements.join() + (m.instanceMatrix ? m.instanceMatrix.version : '') + (m.geometry.attributes.position ? m.geometry.attributes.position.version : ''), d = defs.find(x => x.name === name), list = []; d.group.updateMatrixWorld(true);
    const heavy = m => m.isMesh && m.geometry.attributes.position && !m.geometry.isInstancedBufferGeometry && !m.userData.thin; d.group.traverse(m => { if (m.isMesh || m.isPoints || m.isLine) meshes++; if (m.isMesh) { const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : g.isInstancedBufferGeometry ? g.instanceCount : 1); } if (heavy(m)) { list.push([m, sig(m)]); scan(m); } });
    if (d.frame) for (const t of [1.7, 4.1, 7.7, 13.3, 21.9]) { d.frame({ time: t, dt: .016, near: 1, you: G.you, all: G.all, cam: DRAW.cam(), eye: DRAW.cam().position, p: V(...G.you.p) }); d.group.updateMatrixWorld(true); for (const e of list) { const k = sig(e[0]); if (k !== e[1]) { e[1] = k; scan(e[0]); } } }
    return { inTheWay: [...out].map(([k, o]) => `${k}: ${o.n} points, t ${o.t.map(x => x.toFixed(1)).join(' to ')}, h ${o.h.map(x => x.toFixed(1)).join(' to ')}, in ${[...o.m].join(', ')}`), triangles: Math.round(tris), drawCalls: meshes, took: Math.round(performance.now() - t0) + ' ms' };
  }
  globalThis.WORLD = { add, build, frame, warm, claims, owned, check, lamps, places: defs, now, weights: {}, BASE, weigh };
})();
