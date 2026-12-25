// Bodies are described as smooth unions of simple solids, then turned into one seamless skinned mesh.
// Load order: three.min.js, sdf.js, look.js, figures.js, camp.js, main.js
var SDF = (function () {
  'use strict';
  function hash(i, j, k) {
    let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function noise(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    let u = x - i, v = y - j, w = z - k;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const a = hash(i, j, k), b = hash(i + 1, j, k), c = hash(i, j + 1, k), d = hash(i + 1, j + 1, k);
    const e = hash(i, j, k + 1), f = hash(i + 1, j, k + 1), g = hash(i, j + 1, k + 1), h = hash(i + 1, j + 1, k + 1);
    const p = a + (b - a) * u, q = c + (d - c) * u, r = e + (f - e) * u, s = g + (h - g) * u;
    const m = p + (q - p) * v, n = r + (s - r) * v;
    return m + (n - m) * w;
  }
  const lin = (function () { // '#rrggbb' -> linear rgb
    const cache = {};
    return function (h) {
      if (Array.isArray(h)) return h;
      if (cache[h]) return cache[h];
      const c = new THREE.Color(h).convertSRGBToLinear();
      return (cache[h] = [c.r, c.g, c.b]);
    };
  })();

  // o: b bone, c colour ('#hex' or function(x,y,z)->'#hex'), k blend width, m material kind, s snow catch, fur tuft length, n [amp,fx,fy,fz]
  function prim(f, bb, o) {
    o = o || {};
    if (o.n) {
      const n = o.n, g = f, a = n[0], fx = n[1], fy = n[2] === undefined ? fx : n[2], fz = n[3] === undefined ? fx : n[3];
      f = (x, y, z) => { const d = g(x, y, z); return d > a * 4 + 0.05 ? d - a : d + (noise(x * fx, y * fy, z * fz) - 0.5) * 2 * a; };
      bb = [bb[0] - a, bb[1] - a, bb[2] - a, bb[3] + a, bb[4] + a, bb[5] + a];
    }
    return { f, bb, b: o.b, c: o.c || '#888888', k: o.k === undefined ? 0.03 : o.k, m: o.m || 0, s: o.s === undefined ? (o.m ? 1 : 0) : o.s, fur: o.fur || 0, op: o.op || 'add', soft: o.soft || 0 };
  }
  const boxOf = (pts, r) => {
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    pts.forEach((p, i) => { const q = Array.isArray(r) ? r[i] : r; for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], p[a] - q); b[a + 3] = Math.max(b[a + 3], p[a] + q); } });
    return b;
  };
  function ball(p, r, o) {
    const [a, b, c] = p;
    return prim((x, y, z) => Math.sqrt((x - a) * (x - a) + (y - b) * (y - b) + (z - c) * (z - c)) - r, boxOf([p], r), o);
  }
  function rotM(e) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(e[0], e[1], e[2])).elements; return m; }
  function egg(p, r, o, e) { // ellipsoid, optional rotation
    const [a, b, c] = p, [rx, ry, rz] = r, m = e ? rotM(e) : null;
    const f = (x, y, z) => {
      x -= a; y -= b; z -= c;
      if (m) { const X = m[0] * x + m[1] * y + m[2] * z, Y = m[4] * x + m[5] * y + m[6] * z, Z = m[8] * x + m[9] * y + m[10] * z; x = X; y = Y; z = Z; }
      const k0 = Math.sqrt(x * x / (rx * rx) + y * y / (ry * ry) + z * z / (rz * rz));
      const k1 = Math.sqrt(x * x / (rx * rx * rx * rx) + y * y / (ry * ry * ry * ry) + z * z / (rz * rz * rz * rz));
      return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
    };
    const R = Math.max(rx, ry, rz);
    return prim(f, e ? boxOf([p], R) : [a - rx, b - ry, c - rz, a + rx, b + ry, c + rz], o);
  }
  function cone(p, q, r1, r2, o) { // tapered capsule
    const [ax, ay, az] = p, bx = q[0] - ax, by = q[1] - ay, bz = q[2] - az, L = bx * bx + by * by + bz * bz || 1e-9;
    return prim((x, y, z) => {
      x -= ax; y -= ay; z -= az;
      let t = (x * bx + y * by + z * bz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const u = x - bx * t, v = y - by * t, w = z - bz * t;
      return Math.sqrt(u * u + v * v + w * w) - (r1 + (r2 - r1) * t);
    }, boxOf([p, q], [r1, r2]), o);
  }
  // smooth curve through points; bones may be one name or a list per control segment
  function tube(pts, rad, o, sub) {
    sub = sub || 3;
    const out = [], n = pts.length - 1;
    const at = (arr, i) => arr[Math.max(0, Math.min(n, i))];
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    let prev = pts[0], pr = rad[0];
    for (let i = 0; i < n; i++) for (let s = 1; s <= sub; s++) {
      const t = s / sub, p = [0, 1, 2].map(a => cr(at(pts, i - 1)[a], pts[i][a], pts[i + 1][a], at(pts, i + 2)[a], t));
      const r = rad[i] + (rad[i + 1] - rad[i]) * t;
      out.push(cone(prev, p, pr, r, Object.assign({}, o, { b: Array.isArray(o.b) ? o.b[Math.min(i, o.b.length - 1)] : o.b })));
      prev = p; pr = r;
    }
    return out;
  }
  function box(p, h, rd, o, e) {
    const [a, b, c] = p, m = e ? rotM(e) : null, hx = h[0] - rd, hy = h[1] - rd, hz = h[2] - rd;
    const f = (x, y, z) => {
      x -= a; y -= b; z -= c;
      if (m) { const X = m[0] * x + m[1] * y + m[2] * z, Y = m[4] * x + m[5] * y + m[6] * z, Z = m[8] * x + m[9] * y + m[10] * z; x = X; y = Y; z = Z; }
      const u = Math.abs(x) - hx, v = Math.abs(y) - hy, w = Math.abs(z) - hz;
      const uu = u > 0 ? u : 0, vv = v > 0 ? v : 0, ww = w > 0 ? w : 0;
      return Math.sqrt(uu * uu + vv * vv + ww * ww) + Math.min(Math.max(u, v, w), 0) - rd;
    };
    return prim(f, e ? boxOf([p], Math.hypot(h[0], h[1], h[2])) : [a - h[0], b - h[1], c - h[2], a + h[0], b + h[1], c + h[2]], o);
  }
  function ring(p, rx, rz, r, o, e) { // hoop lying flat, optional rotation
    const [a, b, c] = p, m = e ? rotM(e) : null, mn = Math.min(rx, rz);
    const f = (x, y, z) => {
      x -= a; y -= b; z -= c;
      if (m) { const X = m[0] * x + m[1] * y + m[2] * z, Y = m[4] * x + m[5] * y + m[6] * z, Z = m[8] * x + m[9] * y + m[10] * z; x = X; y = Y; z = Z; }
      const q = (Math.sqrt(x * x / (rx * rx) + z * z / (rz * rz)) - 1) * mn;
      return Math.sqrt(q * q + y * y) - r;
    };
    const R = Math.max(rx, rz) + r;
    return prim(f, [a - R, b - (e ? R : r), c - R, a + R, b + (e ? R : r), c + R], o);
  }
  // solid turned around an upright axis; profile [[y,r]...]; fold(angle,y) adds to the radius
  function lathe(prof, sx, sz, off, o, fold) {
    const y0 = prof[0][0], y1 = prof[prof.length - 1][0], N = 80, T = new Float32Array(N + 2);
    for (let i = 0; i <= N; i++) {
      const y = y0 + (y1 - y0) * i / N; let j = 0;
      while (j < prof.length - 2 && y > prof[j + 1][0]) j++;
      let t = (y - prof[j][0]) / (prof[j + 1][0] - prof[j][0]); t = t * t * (3 - 2 * t) * 0.6 + t * 0.4;
      T[i] = prof[j][1] + (prof[j + 1][1] - prof[j][1]) * t;
    }
    T[N + 1] = T[N];
    let R = 0; prof.forEach(p => R = Math.max(R, p[1]));
    const mn = Math.min(sx, sz), ox = off[0], oz = off[1];
    const f = (x, y, z) => {
      const X = (x - ox) / sx, Z = (z - oz) / sz;
      const q = Math.max(0, Math.min(N, (y - y0) / (y1 - y0) * N)), i = q | 0;
      let r = T[i] + (T[i + 1] - T[i]) * (q - i);
      if (fold) r += fold(Math.atan2(X, Z), y);
      const d = (Math.sqrt(X * X + Z * Z) - r) * 0.88 * mn, c = Math.max(y0 - y, y - y1);
      return d > 0 && c > 0 ? Math.sqrt(d * d + c * c) : Math.max(d, c);
    };
    R += fold ? 0.04 : 0;
    return prim(f, [ox - R * sx, y0, oz - R * sz, ox + R * sx, y1, oz + R * sz], o);
  }
  const custom = prim;
  // scale and move a list of solids about a pivot
  function moved(list, pivot, s, t) {
    t = t || [0, 0, 0];
    const [a, b, c] = pivot;
    return list.map(p => {
      const g = p.f, q = Object.assign({}, p);
      q.f = (x, y, z) => g((x - a - t[0]) / s + a, (y - b - t[1]) / s + b, (z - c - t[2]) / s + c) * s;
      q.bb = p.bb.map((v, i) => (v - pivot[i % 3]) * s + pivot[i % 3] + t[i % 3]);
      if (typeof p.c === 'function') { const h = p.c; q.c = (x, y, z) => h((x - a - t[0]) / s + a, (y - b - t[1]) / s + b, (z - c - t[2]) / s + c); }
      q.k = p.k * s; q.fur = p.fur * s; return q;
    });
  }

  function field(list) {
    const adds = list.filter(p => p.op !== 'paint'), n = adds.length;
    return function (x, y, z) {
      let d = 1e3;
      for (let i = 0; i < n; i++) {
        const p = adds[i], b = p.bb, k = p.k;
        const u = Math.max(b[0] - x, x - b[3], 0), v = Math.max(b[1] - y, y - b[4], 0), w = Math.max(b[2] - z, z - b[5], 0);
        if (p.op === 'sub') {
          if (u + v + w > 0.03) continue;
          const g = -p.f(x, y, z), h = Math.max(k - Math.abs(d - g), 0);
          d = Math.max(d, g) + (k > 0 ? h * h / (4 * k) : 0); continue;
        }
        const lim = d + k; if (lim > 0 && u * u + v * v + w * w > lim * lim) continue;
        const g = p.f(x, y, z);
        if (k > 0) { const h = Math.max(k - Math.abs(d - g), 0); d = Math.min(d, g) - h * h / (4 * k); }
        else if (g < d) d = g;
      }
      return d;
    };
  }

  // boneIndex: name -> number. opts: cell, tau (weight spread), ao (all solids that shade this one)
  function mesh(list, opts) {
    const cell = opts.cell || 0.014, tau = opts.tau || 0.022, F = field(list), bi = opts.bones || null;
    const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    list.forEach(p => { if (p.op === 'add') for (let a = 0; a < 3; a++) { bb[a] = Math.min(bb[a], p.bb[a]); bb[a + 3] = Math.max(bb[a + 3], p.bb[a + 3]); } });
    const pad = cell * 3, ox = bb[0] - pad, oy = bb[1] - pad, oz = bb[2] - pad, B = 4;
    const nx = Math.ceil((bb[3] - ox + pad) / cell / B) * B + 1, ny = Math.ceil((bb[4] - oy + pad) / cell / B) * B + 1, nz = Math.ceil((bb[5] - oz + pad) / cell / B) * B + 1;
    const bx = (nx - 1) / B, by = (ny - 1) / B, reach = B * cell * 0.87 + 0.16, near = new Map();
    const close = (src, x, y, z) => src.filter(p => { const b = p.bb, u = Math.max(b[0] - x, x - b[3], 0), v = Math.max(b[1] - y, y - b[4], 0), w = Math.max(b[2] - z, z - b[5], 0), r = reach + p.k; return u * u + v * v + w * w < r * r; });
    const local = (i, j, k) => { // field, shading field and solids around one block
      const key = i + (bx + 1) * (j + (by + 1) * k); let e = near.get(key);
      if (!e) { const x = ox + (i + 0.5) * B * cell, y = oy + (j + 0.5) * B * cell, z = oz + (k + 0.5) * B * cell, L = close(list, x, y, z), f = field(L); near.set(key, e = { f, a: opts.ao ? field(close(opts.ao, x, y, z)) : f, L }); }
      return e;
    };
    const V = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), lim = B * cell * 0.87 * 1.9 + cell;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const d = F(ox + (i + B / 2) * cell, oy + (j + B / 2) * cell, oz + (k + B / 2) * cell), far = Math.abs(d) > lim, f = far ? null : local(i / B, j / B, k / B).f;
      for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++)
        V[id(a, b, c)] = far ? d : f(ox + a * cell, oy + b * cell, oz + c * cell);
    }
    const map = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], q = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0;
      for (let c = 0; c < 8; c++) { q[c] = V[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (q[c] < 0) m |= 1 << c; }
      if (m === 0 || m === 255) continue;
      let x = 0, y = 0, z = 0, n = 0;
      for (const [a, b] of E) {
        if ((q[a] < 0) === (q[b] < 0)) continue;
        const t = q[a] / (q[a] - q[b]);
        x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
      }
      map[id(i, j, k)] = P.length / 3;
      P.push(ox + (i + x / n) * cell, oy + (j + y / n) * cell, oz + (k + z / n) * cell);
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = V[id(i, j, k)] < 0;
      if (s !== V[id(i + 1, j, k)] < 0) quad(map[id(i, j - 1, k - 1)], map[id(i, j, k - 1)], map[id(i, j, k)], map[id(i, j - 1, k)], !s);
      if (s !== V[id(i, j + 1, k)] < 0) quad(map[id(i - 1, j, k - 1)], map[id(i - 1, j, k)], map[id(i, j, k)], map[id(i, j, k - 1)], !s);
      if (s !== V[id(i, j, k + 1)] < 0) quad(map[id(i - 1, j - 1, k)], map[id(i, j - 1, k)], map[id(i, j, k)], map[id(i - 1, j, k)], !s);
    }
    const nv = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), fx = new Float32Array(nv * 4);
    const si = bi ? new Uint16Array(nv * 4) : null, sw = bi ? new Float32Array(nv * 4) : null, e = cell * 0.6, fur = new Float32Array(nv);
    const paints = list.filter(p => p.op === 'paint'), cl = (v, m) => Math.max(0, Math.min(m, v));
    const g = [0, 0, 0], grad = (f, x, y, z) => {
      g[0] = f(x + e, y, z) - f(x - e, y, z); g[1] = f(x, y + e, z) - f(x, y - e, z); g[2] = f(x, y, z + e) - f(x, y, z - e);
      const l = Math.hypot(g[0], g[1], g[2]) || 1; const s = l / (2 * e); g[0] /= l; g[1] /= l; g[2] /= l; return s;
    };
    const nb = opts.nb || 0, bd = new Float32Array(nb || 1);
    for (let v = 0; v < nv; v++) {
      let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      const N = local(cl((x - ox) / cell / B | 0, bx - 1), cl((y - oy) / cell / B | 0, by - 1), cl((z - oz) / cell / B | 0, (nz - 1) / B - 1)), F = N.f, Fa = N.a;
      for (let r = 0; r < 1; r++) {
        const s = grad(F, x, y, z); let d = F(x, y, z) / Math.max(s, 0.5); d = Math.max(-cell * 0.5, Math.min(cell * 0.5, d));
        x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
      }
      grad(F, x, y, z);
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nor[v * 3] = g[0]; nor[v * 3 + 1] = g[1]; nor[v * 3 + 2] = g[2];
      let occ = 0, wt = 0;
      for (const h of [0.015, 0.035, 0.07, 0.13]) { const w = 1 / (h + 0.03); occ += w * Math.max(0, Math.min(1, Fa(x + g[0] * h, y + g[1] * h, z + g[2] * h) / h)); wt += w; }
      let best = null, bdist = 1e9; if (bi) bd.fill(1e3);
      for (const p of N.L) { if (p.op !== 'add') continue; const d = p.f(x, y, z); if (d < bdist) { bdist = d; best = p; } if (bi) { const b = bi[p.b]; if (b === undefined) throw new Error('no bone ' + p.b); if (d < bd[b]) bd[b] = d; } }
      for (const p of N.L) if (p.op === 'sub' && p.f(x, y, z) < 0.004 && p.c !== '#888888') best = p;
      let c = lin(typeof best.c === 'function' ? best.c(x, y, z) : best.c), kind = best.m; c = [c[0], c[1], c[2]];
      for (const p of paints) {
        const d = p.f(x, y, z), w = p.soft ? Math.max(0, Math.min(1, 0.5 - d / p.soft)) : d < 0 ? 1 : 0;
        if (w > 0) { const h = lin(typeof p.c === 'function' ? p.c(x, y, z) : p.c); for (let a = 0; a < 3; a++) c[a] += (h[a] - c[a]) * w; if (p.m && w > 0.5) kind = p.m; }
      }
      col.set(c, v * 3); fx.set([Math.min(1, occ / wt), kind, best.s, best.fur], v * 4); fur[v] = best.fur;
      if (bi) {
        const mn = bdist, L = []; for (let b = 0; b < nb; b++) { const w = Math.exp(-(bd[b] - mn) / tau); if (w > 0.02) L.push([w, b]); }
        L.sort((a, b) => b[0] - a[0]); let s = 0; for (let a = 0; a < 4 && a < L.length; a++) s += L[a][0];
        for (let a = 0; a < 4 && a < L.length; a++) { sw[v * 4 + a] = L[a][0] / s; si[v * 4 + a] = L[a][1]; }
      }
    }
    const G = new THREE.BufferGeometry(), at = (n, a, s) => G.setAttribute(n, new THREE.BufferAttribute(a, s));
    at('position', pos, 3); at('normal', nor, 3); at('color', col, 3); at('aFx', fx, 4);
    if (bi) { at('skinIndex', si, 4); at('skinWeight', sw, 4); }
    G.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); G.computeBoundingSphere();
    return G;
  }

  // Locks of hair: thin bent three-sided spikes rooted on a mesh, sharing its bone weights.
  // o: count, len(x,y,z,l), dir(x,y,z,nx,ny,nz)->[..], width, tip (colour multiplier), seed, pick(x,y,z)
  function locks(G, o) {
    const p = G.attributes.position.array, n = G.attributes.normal.array, c = G.attributes.color.array, f = G.attributes.aFx.array;
    const si = G.attributes.skinIndex && G.attributes.skinIndex.array, sw = G.attributes.skinWeight && G.attributes.skinWeight.array;
    const roots = []; for (let v = 0; v < p.length / 3; v++) if (f[v * 4 + 3] > 0 && (!o.pick || o.pick(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]))) roots.push(v);
    let sd = o.seed || 7; const rnd = () => { sd = (Math.imul(sd, 1103515245) + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
    const P = [], N = [], C = [], X = [], SI = [], SW = [], I = [];
    const A = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), n0 = new THREE.Vector3();
    const count = roots.length ? Math.min(o.count, roots.length * 3) : 0;
    for (let i = 0; i < count; i++) {
      const v = roots[(rnd() * roots.length) | 0], x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; n0.set(n[v * 3], n[v * 3 + 1], n[v * 3 + 2]);
      const len = (o.len ? o.len(x, y, z, f[v * 4 + 3]) : f[v * 4 + 3]) * (0.6 + 0.7 * rnd()), w = (o.width || 0.014) * (0.7 + 0.6 * rnd());
      const d = o.dir(x, y, z, n0.x, n0.y, n0.z); T.set(d[0] + (rnd() - 0.5) * 0.45, d[1] + (rnd() - 0.5) * 0.3, d[2] + (rnd() - 0.5) * 0.45).normalize();
      S.crossVectors(n0, T).normalize(); const base = P.length / 3, sh = 0.82 + 0.36 * rnd();
      const row = (t, wd, br) => {
        // leaves the skin along the normal, then lies down along the comb direction
        A.set(x, y, z).addScaledVector(n0, -0.006 + len * 0.55 * t * (1 - 0.55 * t)).addScaledVector(T, len * (0.25 * t + 0.75 * t * t));
        const pts = wd ? [[-1, 0], [1, 0], [0, 1]] : [[0, 0]];
        for (const [a, b] of pts) {
          U.copy(S).multiplyScalar(a).addScaledVector(n0, b * 0.9 + 0.1);
          P.push(A.x + S.x * a * wd + n0.x * b * wd * 0.7, A.y + S.y * a * wd + n0.y * b * wd * 0.7, A.z + S.z * a * wd + n0.z * b * wd * 0.7);
          U.multiplyScalar(0.55).add(n0).normalize(); N.push(U.x, U.y, U.z);
          C.push(c[v * 3] * br * sh, c[v * 3 + 1] * br * sh, c[v * 3 + 2] * br * sh); X.push(Math.min(1, f[v * 4] * (0.55 + 0.6 * t)), f[v * 4 + 1], f[v * 4 + 2] * t, 0);
          if (si) for (let a = 0; a < 4; a++) { SI.push(si[v * 4 + a]); SW.push(sw[v * 4 + a]); }
        }
      };
      const tip = o.tip || 1.25; row(0, w, 0.7); row(0.55, w * 0.75, 1); row(1, 0, tip);
      for (let s = 0; s < 3; s++) { const a = base + s, b = base + (s + 1) % 3; I.push(a, b, a + 3, b, b + 3, a + 3, a + 3, b + 3, base + 6); }
    }
    const H = new THREE.BufferGeometry(), at = (nm, a, s) => H.setAttribute(nm, new THREE.BufferAttribute(a, s));
    at('position', new Float32Array(P), 3); at('normal', new Float32Array(N), 3); at('color', new Float32Array(C), 3); at('aFx', new Float32Array(X), 4);
    if (si) { at('skinIndex', new Uint16Array(SI), 4); at('skinWeight', new Float32Array(SW), 4); }
    H.setIndex(I); H.computeBoundingSphere(); return H;
  }

  // push points onto a body's surface (for straps, buttons, belts)
  function onto(list, pts, lift) {
    const F = field(list);
    return pts.map(p => {
      let [x, y, z] = p;
      for (let i = 0; i < 12; i++) {
        const e = 0.004, a = F(x + e, y, z) - F(x - e, y, z), b = F(x, y + e, z) - F(x, y - e, z), c = F(x, y, z + e) - F(x, y, z - e), l = Math.hypot(a, b, c) || 1, d = (F(x, y, z) - (lift || 0)) * 0.8;
        x -= a / l * d; y -= b / l * d; z -= c / l * d;
      }
      return [x, y, z];
    });
  }
  return { hash, noise, lin, ball, egg, cone, tube, box, ring, lathe, custom, moved, field, mesh, locks, onto, boxOf };
})();
