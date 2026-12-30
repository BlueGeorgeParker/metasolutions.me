(function () {
  if (!globalThis.BREAK || !globalThis.LEVEL) return; const L = LEVEL, C = NUM.pit, { dot, add } = PHYS, DEPOTS = L.race || L.stops || L.depots.some(d => d.bare) ? [] : L.depots, TRUCKS_ = L.menders ? SOLID.movers.filter(m => /^mender n/.test(m.name)) : [];
  if (!DEPOTS.length && !TRUCKS_.length) return;
  const you = k => !!globalThis.G && G.you === k, step = BREAK.step, heard = BREAK.heard, hints = {};
  BREAK.heard = (k, what) => { if (you(k) && (TRUCKS_.length && what === 'gate' || DEPOTS.length && what === 'loaded')) return; heard(k, what); };
  BREAK.pit = k => DEPOTS.length > 0 && you(k);
  const local = (d, p) => { const v = add(p, d.at, -1); return [dot(v, L.right(d.yaw)), v[1], dot(v, L.fwd(d.yaw))]; };
  const bay = k => DEPOTS.find(d => { const [x, y, z] = local(d, k.p); return Math.abs(x) < d.wide / 2 + 1 && Math.abs(z) < C.long && y > -1 && y < d.high; });
  const aboard = k => TRUCKS_.find(m => { if (!m.p || Math.hypot(m.p[0] - k.p[0], m.p[2] - k.p[2]) > 70) return false; const [x, y, z] = SOLID.toLocal(m, k.p); return Math.abs(x) < 8 && y > 1.5 && y < 12 && z > -43 && z < 43; });
  const hint = (id, text) => { if (hints[id] || !globalThis.HUD) return; hints[id] = true; HUD.say(text, 3); };
  BREAK.step = (all, dt) => {
    step(all, dt); for (const k of all) {
      if (k.lost || k.remote || k.wrecked || !k.job || k.job.done || JOB.board && !JOB.board.on || !BREAK.hurt(k)) { k.mend = 0; k.inPit = null; continue; }
      const d = DEPOTS.length && you(k) && bay(k), at = d ? Math.hypot(...k.v) < C.slow && d : aboard(k) || null; k.inPit = at || null;
      if (you(k)) { if (BREAK.broken(k)) TRUCKS_.length ? hint('truck', 'Get fixed inside a repair truck') : hint('depot', 'Stop at a depot to get fixed'); if (d && !at) hint('stop', 'Stop here to get fixed'); }
      if (!at) { k.mend = 0; continue; } k.mend = (k.mend || 0) + dt; if (k.mend < (d ? C.each : C.rolling)) continue; k.mend = 0; const was = Object.assign({}, BREAK.parts(k)); BREAK.mend(k); const p = BREAK.PARTS.find(p => was[p] < BREAK.parts(k)[p]); PIT.fixed++; if (PIT.told) PIT.told(k, p);
    } };
  const PIT = globalThis.PIT = { depots: DEPOTS, trucks: TRUCKS_, bay, aboard, fixed: 0, told: null };
  if (typeof document === 'undefined') return;
  const AT = { left: [-1.5, .4, .6], right: [1.5, .4, .6], nose: [0, .5, -4.7], tail: [0, .3, 4.6] }, near = (k, l) => [0, 1, 2].map(i => k.p[i] + k.A[0][i] * l[0] + k.A[1][i] * l[1] + k.A[2][i] * l[2]), r = n => (Math.random() - .5) * n;
  const sparks = (k, p, n) => { const at = near(k, AT[p]); for (let i = 0; i < n; i++) FX.puff(at, [k.v[0] + r(12), k.v[1] + 3 + r(8), k.v[2] + r(12)], .5 + Math.random() * .5); };
  PIT.told = (k, p) => { if (DRAW.cam().position.distanceTo(new THREE.Vector3(...k.p)) < 160) sparks(k, p, 26); if (you(k)) SOUND.gate(); };
  L.draw(({ THREE, scene }) => {
    const crew = [], shown = new THREE.Group(), key = new THREE.Vector3(); let here = null; scene.add(shown);
    if (DEPOTS.length) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 704; x.strokeStyle = '#d8a51e'; x.lineWidth = 26; x.setLineDash([64, 30]); x.strokeRect(24, 24, 464, 656); x.setLineDash([]); x.fillStyle = '#e4dcc4'; x.textAlign = 'center'; x.font = '900 118px "Arial Black",Impact,sans-serif'; x.fillText('STOP', 256, 330); x.font = '900 62px "Arial Black",Impact,sans-serif'; x.fillText('FOR REPAIRS', 256, 420, 420); x.globalCompositeOperation = 'destination-out'; let s = 5; const q = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { x.globalAlpha = .25 + q() * .6; x.beginPath(); x.ellipse(q() * 512, q() * 704, 1 + q() * 9, 1 + q() * 4, q() * 3, 0, 7); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); for (const d of DEPOTS) { const p = new THREE.Mesh(new THREE.PlaneGeometry(d.wide - .6, C.long * 2).rotateX(-Math.PI / 2), m); p.position.set(d.at[0], d.at[1] + .06, d.at[2]); p.rotation.y = d.yaw * Math.PI / 180; p.receiveShadow = true; scene.add(p); }
      if (globalThis.FIGURES) for (const [n, e, z] of [[2, -1, 1.6], [3, 1, -1.8]]) { const f = FIGURES.make(THREE, 'driver', n, 1.5); f.g.scale.setScalar(1.25); shown.add(f.g); crew.push({ f, e, z, turn: 0 }); } }
    return () => {
      const cam = DRAW.cam().position, t = SOLID.time, k = G.you; if (k.inPit && Math.random() < .3) { const q = BREAK.parts(k), p = BREAK.PARTS.slice().sort((a, b) => q[a] - q[b])[0]; sparks(k, p, 2); } if (!crew.length) return;
      let best = null, far = 150; for (const d of DEPOTS) { const l = Math.hypot(d.at[0] - cam.x, d.at[1] - cam.y, d.at[2] - cam.z); if (l < far) { far = l; best = d; } } shown.visible = !!best; if (!best) return; if (best !== here) { here = best; shown.position.set(...best.at); shown.rotation.y = best.yaw * Math.PI / 180; }
      key.set(best.at[0] + 3, best.at[1] + 9, best.at[2] + 4); const busy = k.inPit === best, u = local(best, k.p);
      for (const c of crew) { const x = c.e * (best.wide / 2 + 1.7), want = far < 60 ? Math.atan2(-(u[0] - x), u[2] + c.z) : c.e * Math.PI / 2; let d = (want - c.turn + 9 * Math.PI) % (2 * Math.PI) - Math.PI; c.turn += d * .12; c.f.g.position.set(x, 0, c.z); c.f.g.rotation.y = c.turn; c.f.pose({ t: t + c.z, talk: busy ? 1 : 0, eye: cam, key, px: innerHeight }); }
    };
  });
})();
