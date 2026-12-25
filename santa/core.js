/* Shared by every part: seeds, the billion homes, what is done, and what the feet stand on. No drawing in here. */
(function () {
  'use strict';
  const rng = G.rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = G.hash = (a, b, c) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  G.clamp = (x, a, b) => x < a ? a : x > b ? b : x; G.lerp = (a, b, t) => a + (b - a) * t; G.ss = (a, b, x) => { x = G.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  /* events: G.on('landed', fn), G.emit('landed', data) */
  const ears = {}; G.on = (k, f) => { (ears[k] = ears[k] || []).push(f); }; G.emit = (k, d) => { (ears[k] || []).forEach(f => f(d)); };

  /* ---- a billion homes ----
     The world is 2048 x 2048 squares of 1 km. The billion is split downwards, quarter by quarter, in whole numbers, so the squares add up exactly.
     A home is its square plus its place in the square's list: id = square * 1048576 + place. The seed of everything about it is its id. */
  const L = 11, SIDE = 2048, CX = 1024, CZ = 40; /* the camp's square: far north */
  const PIN = {}; /* squares near camp with homes placed by hand */
  const sq = (cx, cz) => cz * SIDE + cx;
  G.squareAt = (x, z) => [CX + Math.floor(x / 1000 + .5), CZ + Math.floor(z / 1000 + .5)];
  G.MAP.homes.forEach(h => { const [a, b] = G.squareAt(h.x, h.z), k = sq(a, b); (PIN[k] = PIN[k] || []).push(h); });
  { const v = G.MAP.village, r = rng(77), list = []; let t = 0; while (list.length < v.n && t++ < 60000) { const a = r() * 6.283, d = Math.sqrt(r()) * v.r, x = v.x + Math.sin(a) * d, z = v.z + Math.cos(a) * d; if (list.some(q => Math.hypot(q.x - x, q.z - z) < 21)) continue; list.push({ x, z, yaw: a + Math.PI + (r() - .5) * .8 }); } list.forEach(h => { const [a, b] = G.squareAt(h.x, h.z), k = sq(a, b); (PIN[k] = PIN[k] || []).push(h); }); }
  const pinned = Object.values(PIN).reduce((a, l) => a + l.length, 0), near = (cx, cz) => Math.abs(cx - CX) <= 4 && Math.abs(cz - CZ) <= 4;
  const weight = (lv, x, z) => { const n = 1 << lv, u = hash(x, z, lv + 3), north = G.ss(0, .16, (z + .5) / n); return (.12 + Math.pow(u, 2.4) * 2.2) * (.02 + .98 * north) + 1e-4; };
  const seen = {};
  function inBox(lv, x, z) { if (!lv) return G.N.HOMES - pinned; const k = lv + '_' + x + '_' + z; if (k in seen) return seen[k]; const px = x >> 1, pz = z >> 1, all = inBox(lv - 1, px, pz), w = [0, 1, 2, 3].map(i => weight(lv, px * 2 + (i & 1), pz * 2 + (i >> 1))), s = w[0] + w[1] + w[2] + w[3]; let left = all; for (let i = 0; i < 4; i++) { const n = i === 3 ? left : Math.min(left, Math.floor(all * w[i] / s)); left -= n; seen[lv + '_' + (px * 2 + (i & 1)) + '_' + (pz * 2 + (i >> 1))] = n; } return seen[k]; }
  /* how many homes stand in a square. Squares round the camp hold only the hand-placed ones; theirs are added to the last square in their row, so the total stays exact. */
  G.homesIn = (cx, cz) => { if (cx < 0 || cz < 0 || cx >= SIDE || cz >= SIDE) return 0; if (near(cx, cz)) return (PIN[sq(cx, cz)] || []).length; let n = inBox(L, cx, cz); if (Math.abs(cz - CZ) <= 4 && cx === CX + 5) for (let i = CX - 4; i <= CX + 4; i++) n += inBox(L, i, cz); return n; };
  G.homesInAll = () => { let t = 0; for (let z = 0; z < SIDE; z++) for (let x = 0; x < SIDE; x++) t += G.homesIn(x, z); return t; };
  const KIDS = ['Mila', 'Noah', 'Aiko', 'Omar', 'Lucia', 'Finn', 'Zara', 'Leo', 'Nina', 'Kofi', 'Ivy', 'Mateo', 'Sana', 'Oskar', 'Lily', 'Ravi', 'Freya', 'Amir', 'Rosa', 'Theo'];
  /* the homes you can really visit: all pinned ones. {id, x, z, yaw, seed, order, kid, buried, carrot} */
  G.homes = []; G.homeById = {};
  Object.keys(PIN).forEach(k => PIN[k].forEach((h, i) => { const id = +k * 1048576 + i, first = G.MAP.homes.indexOf(h), H = Object.assign({ id, order: first < 0 ? 1000 + G.homes.length : first, seed: Math.floor(hash(+k, i, 9) * 1e9) }, h); H.kid = KIDS[Math.floor(hash(H.seed, 1, 1) * KIDS.length)]; G.homes.push(H); G.homeById[id] = H; }));
  G.homes.sort((a, b) => a.order - b.order);

  /* ---- what is done: these three are the only way to ask or change it ---- */
  G.S = null; /* the saved state, made in game.js */
  G.isDone = id => !!G.S.done[id];
  G.markDone = (id, how) => { if (G.S.done[id]) return false; G.S.done[id] = how || { toy: 'bear', by: 'santa', way: 'chimney' }; return true; };
  G.countDone = () => Object.keys(G.S.done).length;

  /* ---- what is underfoot ----
     G.solids: things you can stand on. {x, z, yaw, w, d, top(lx, lz)} where lx, lz are metres in the thing's own frame and top gives height above sea level, or null for a hole. */
  G.solids = [];
  G.toLocal = (o, x, z) => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [dx * c - dz * s, dz * c + dx * s]; };
  G.toWorld = (o, lx, lz) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; };
  /* highest surface at x,z that is not above y + step. Returns {h, solid, kind} */
  const out = {}, topOf = (o, u, v) => { const t = o.top(u, v); if (t !== null) return t; const a = o.top(u + .75, v); return a !== null ? a : o.top(u - .75, v); }; /* nobody falls down a chimney by accident: only going in on purpose does that */
  G.surface = (x, z, y, step) => { out.h = G.ground.h(x, z); out.solid = null; out.kind = G.ground.kind(x, z); for (const o of G.solids) { const r = (o.w + o.d) * .6; if (Math.abs(x - o.x) > r || Math.abs(z - o.z) > r) continue; const [u, v] = G.toLocal(o, x, z); if (Math.abs(u) > o.w / 2 || Math.abs(v) > o.d / 2) continue; const t = topOf(o, u, v); if (t !== null && t > out.h && t <= y + step) { out.h = t; out.solid = o; out.kind = 'roof'; } } return out; };
  /* is x,z inside a wall at height y (a solid whose top is above y + step)? */
  G.blocked = (x, z, y, step) => { for (const o of G.solids) { const r = (o.w + o.d) * .6; if (Math.abs(x - o.x) > r || Math.abs(z - o.z) > r) continue; const [u, v] = G.toLocal(o, x, z); if (Math.abs(u) > o.w / 2 || Math.abs(v) > o.d / 2) continue; const t = topOf(o, u, v); if (t !== null && t > y + step) return o; } return null; };
})();
