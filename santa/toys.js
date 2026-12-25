/* Toys that are not in anyone's hands: thrown, dropped, rolling, lying in the snow or on a floor. Numbers are in numbers.js (N.toss). */
(function () {
  'use strict';
  const N = G.N, kindOf = k => N.toys[k] ? k : 'blocks'; G.makeToy = k => { const m = kindOf(k) === 'bear' ? G.makeBear() : G.makeBlocks(); m.kind = kindOf(k); return m; };
  /* the reindeer's jumps at camp: two posts and striped poles */
  G.makeJump = high => { const g = new THREE.Group(), it = new THREE.Group(); g.add(it); const bit = (geo, c, x, y, z) => { const m = new THREE.Mesh(LOOK.tint(geo, c, 4, 1), LOOK.solid); m.position.set(x, y, z || 0); m.castShadow = m.receiveShadow = true; it.add(m); }; const top = high ? 2.1 : 1.05; for (const s of [-1, 1]) { bit(new THREE.BoxGeometry(.13, top + .25, .13), '#8a6844', s * 1.15, (top + .25) / 2); bit(new THREE.BoxGeometry(.11, .10, .8), '#6f5134', s * 1.15, .05); } for (let y = top; y > .4; y -= .5) for (let i = 0; i < 6; i++) bit(new THREE.BoxGeometry(.385, .10, .10), i % 2 ? '#efe6d0' : '#c2412f', -.96 + i * .385, y, .1); g.grow = k => it.scale.setScalar(Math.max(.001, k * (1 + .3 * Math.sin(k * Math.PI)))); g.pose = () => { }; return g; };
  /* o: { scene, list (saved: [{k, x, y, z, r, h}], h = the home it lies in), room() -> { id, floor, home, x0, x1, z0, z1, blocks } or null, chimneys() -> [{x, y, z, r}], told(what, toy, how hard), me() -> this player's number, cap() -> may this one clear old toys away } */
  G.makeLoose = o => {
    const all = [], show = (t, on) => { if (t.m.visible !== on) t.m.visible = on; }, rnd = () => Math.random() - .5;
    let n = 0; const put = (k, x, y, z, v, h, id, by) => { const t = { id: id || o.me() + ':' + Date.now().toString(36) + (n++), by: by === undefined ? o.me() : by, k: kindOf(k), x, y, z, vx: v ? v[0] : 0, vy: v ? v[1] : 0, vz: v ? v[2] : 0, r: Math.random() * 6.28, h: h === undefined ? null : h, a: 0, spin: 0, still: !v, m: G.makeToy(k) }; t.m.scale.setScalar(1.5); t.spin = v ? 4 + Math.hypot(...v) * .7 : 0; o.scene.add(t.m); all.push(t); if (t.still) lay(t); if (all.length > N.toss.most && o.cap()) { o.told('old', all[0]); gone(all[0]); } return t; };
    const lay = t => { t.a = t.k === 'bear' ? -1.35 : Math.PI / 2; pose(t); }, pose = t => { t.m.position.set(t.x, t.y + (t.still ? .07 : .12), t.z); t.m.rotation.set(t.k === 'bear' ? t.a : 0, t.r, t.k === 'bear' ? 0 : t.a, 'YXZ'); };
    const gone = t => { const i = all.indexOf(t); if (i >= 0) all.splice(i, 1); o.scene.remove(t.m); }, stop = t => { t.still = true; t.vx = t.vy = t.vz = 0; lay(t); if (t.by === o.me()) o.told('lie', t, 0); };
    const bounce = (t, h, up, keep) => { const hard = -t.vy; t.y = h; if (hard > 1.6) { o.told('hit', t, hard); t.vy = hard * up; t.vx *= keep; t.vz *= keep; t.spin *= .6; } else { t.vy = 0; return true; } return false; };
    const indoors = (t, R, dt) => {
      let [x, z] = G.toLocal(R.home, t.x + t.vx * dt, t.z + t.vz * dt), [vx, vz] = G.toLocal({ x: 0, z: 0, yaw: R.home.yaw }, t.vx, t.vz), hit = false; if (x < R.x0 || x > R.x1) { x = G.clamp(x, R.x0, R.x1); vx *= -.5; hit = true; } if (z < R.z0 || z > R.z1) { z = G.clamp(z, R.z0, R.z1); vz *= -.5; hit = true; } if (hit && Math.hypot(vx, vz) > 1.5) o.told('hit', t, 3);
      [t.x, t.z] = G.toWorld(R.home, x, z); [t.vx, t.vz] = G.toWorld({ x: 0, z: 0, yaw: R.home.yaw }, vx, vz); t.vy -= 14 * dt; t.y += t.vy * dt; if (t.y > R.floor + 2.2) { t.y = R.floor + 2.2; t.vy = Math.min(0, t.vy); }
      if (t.y <= R.floor && bounce(t, R.floor, .42, .65)) { const k = Math.pow(.02, dt); t.vx *= k; t.vz *= k; if (Math.hypot(t.vx, t.vz) < .25) stop(t); }
    };
    const outdoors = (t, dt) => {
      let nx = t.x + t.vx * dt, nz = t.z + t.vz * dt; const w = G.blocked(nx, nz, t.y, .35);
      if (w) { const [u] = G.toLocal(w, t.x, t.z), f = { x: 0, z: 0, yaw: w.yaw }, q = G.toLocal(f, t.vx, t.vz); if (Math.abs(u) > w.w / 2) q[0] *= -.45; else q[1] *= -.45; [t.vx, t.vz] = G.toWorld(f, ...q); if (Math.hypot(...q) > 1) o.told('hit', t, 4); nx = t.x; nz = t.z; }
      t.vy -= 14 * dt; t.x = nx; t.z = nz; t.y += t.vy * dt; if (t.vy < 0) for (const c of o.chimneys()) if (Math.hypot(t.x - c.x, t.z - c.z) < c.r && t.y < c.y + .15 && t.y > c.y - 1.4) { /* the chimney coughs it back out */ const a = Math.random() * 6.28; t.x = c.x; t.z = c.z; t.y = c.y + .3; t.vx = Math.sin(a) * 3.2; t.vz = Math.cos(a) * 3.2; t.vy = 6.5; t.spin = 14; o.told('cough', t, 5); return; }
      if (G.ground.kind(t.x, t.z) === 'water' && t.y < 0) { /* floats back to the nearer bank */ const W = G.MAP.water, s = t.x - W.x0 < W.x1 - t.x ? -1 : 1; if (t.vy < -2) o.told('splash', t, 4); t.y = -.3; t.vy = 0; t.vx = s * 1.6; t.vz = 0; t.spin = 0; return; }
      const s = G.surface(t.x, t.z, t.y - t.vy * dt, .4); if (t.y > s.h) return; const h = s.h, roof = !!s.solid;
      if (bounce(t, h, roof ? .34 : .16, roof ? .8 : .45)) { const e = .3, gx = (G.surface(t.x + e, t.z, t.y, 1).h - G.surface(t.x - e, t.z, t.y, 1).h) / (2 * e), gz = (G.surface(t.x, t.z + e, t.y, 1).h - G.surface(t.x, t.z - e, t.y, 1).h) / (2 * e), k = Math.pow(roof ? .35 : .01, dt), g = Math.hypot(gx, gz); if (roof && g > .3 && g < 4) { t.vx -= gx * 6 * dt; t.vz -= gz * 6 * dt; } t.vx *= k; t.vz *= k; t.spin = Math.hypot(t.vx, t.vz) * 3; if (Math.hypot(t.vx, t.vz) < .3 && !(roof && g > .3)) stop(t); else if (roof && (t.slid = (t.slid || 0) + dt) > 9) stop(t); }
    };
    for (const q of o.list || []) { const t = put(q.k, q.x, q.y, q.z, null, q.h); t.r = q.r; lay(t); }
    return {
      all, put, gone, find: id => all.find(t => t.id === id), settle(t, x, y, z, r) { t.x = x; t.y = y; t.z = z; t.r = r; t.vx = t.vy = t.vz = 0; t.still = true; lay(t); },
      step(dt, eye) { const R = o.room(), id = R ? R.id : null; for (const t of all.slice()) { const here = t.h === id; show(t, here && Math.hypot(t.x - eye.x, t.z - eye.z) < 160); if (t.still || !here) continue; for (let left = dt; left > 1e-5 && !t.still; left -= .012) { const d = Math.min(left, .012); R ? indoors(t, R, d) : outdoors(t, d); } if (!t.still) { t.a += t.spin * dt; pose(t); } } },
      near(x, y, z, r) { const R = o.room(), id = R ? R.id : null; let b = null, bd = r; for (const t of all) { const q = Math.hypot(t.x - x, t.z - z); if (t.still && t.h === id && q < bd && Math.abs(t.y - y) < 1.8) { b = t; bd = q; } } return b; },
      saved() { return all.map(t => { let y = t.y; if (!t.still && t.h === null) y = G.surface(t.x, t.z, t.y, .4).h; return { k: t.k, x: +t.x.toFixed(2), y: +y.toFixed(2), z: +t.z.toFixed(2), r: +t.r.toFixed(2), h: t.h }; }); }
    };
  };
})();
