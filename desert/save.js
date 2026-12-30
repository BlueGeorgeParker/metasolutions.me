(function () {
  const r = (x, k = 1e5) => Math.round(x * k) / k, P = window.NAILS;
  function take(GAME) {
    const W = GAME.W, id = new Map(W.T.map((T, i) => [T, i])), groups = new Map(), asleep = T => { if (!T.sleep) return undefined; const g = T.group || [T]; if (!groups.has(g)) groups.set(g, groups.size); return groups.get(g); }, at = q => q && id.has(q.T) ? [id.get(q.T), r(q.s), r(q.v)] : null, H = W.hold, L = GAME.look, say = document.getElementById('say');
    return { version: 1, place: (window.PLACE || {}).build, saved: new Date().toISOString(), t: r(W.t, 100), played: r(GAME.played, 100), falls: GAME.falls, me: { x: r(GAME.p.x), y: r(GAME.p.y), z: r(GAME.p.z), yaw: r(GAME.p.yaw), pitch: r(GAME.p.pitch) }, slots: GAME.slots.map(q => q && Object.assign({}, q)), sel: GAME.sel,
      says: say ? say.textContent : '', hold: H && id.has(H.T) ? { piece: id.get(H.T), s: r(H.s), newtons: Math.round(H.load || 0), tilt: r(GAME.tilt) } : null, looksAt: L && id.has(L.T) ? { piece: id.get(L.T), s: r(L.s), v: r(L.v) } : null,
      T: W.T.map(T => ({ kind: T.kind, L: T.L, rows: T.rows, seg: T.seg, from: T.from, kin: T.kin, fresh: T.fresh, home: T.home, round: T.round && [T.round.vx, T.round.vy, T.round.vz], lies: asleep(T), strain: r(T.strain, 1000), m: T.n.map(i => W.N[i].m), pos: T.n.flatMap(i => [r(W.N[i].x), r(W.N[i].y), r(W.N[i].z)]), post: T.post ? { up: T.post.up, deep: T.post.deep, hits: T.post.hits, to: T.post.pins.map(p => [p.to.x, p.to.y, p.to.z]) } : null })),
      nails: W.nails.concat(W.stakes).filter(n => at(n.A) && (!n.B || at(n.B))).map(n => ({ A: at(n.A), B: at(n.B), ground: !!n.ground, bolt: !!n.bolt, sg: n.sg, fa: n.fa, fb: n.fb, off: n.off, cross: n.cross, end: n.end && id.has(n.end) ? id.get(n.end) : undefined, hits: n.hits, n: [n.nx, n.ny, n.nz], slid: [n.sx || 0, n.sy || 0, n.sz || 0], over: r(n.over || 0), used: r(n.f || 0, 1000), to: n.to, tight: n.pin ? { set: !!n.set, own: n.own, along: n.along, oa: n.oa, ob: n.ob, a: n.pin.a, b: n.pin.b, s: n.pin.s, I: n.pin.I } : undefined })),
      jacks: W.jacks.map(J => ({ x: J.x, y: J.y, z: J.z, dx: J.dx, dy: J.dy, dz: J.dz, reach: J.reach, h: J.h, to: J.to, sink: J.sink, strokes: J.strokes, fallen: !!J.fallen, f: Math.round(J.f || 0), home: J.home, A: at(J.A), on: at(J.on) })),
      extras: Object.fromEntries((window.EXTRAS || []).filter(e => e.save).map(e => [e.name, e.save()])) };
  }
  function put(GAME, d) {
    const W = GAME.W; W.hold = W.feet = null; W.T.length = W.N.length = W.nails.length = W.stakes.length = W.jacks.length = 0; W.live.length = 0; W.cont.clear(); W.events.length = 0;
    for (const q of d.T) {
      const T = Object.assign(P.blank(q.kind), { L: q.L, rows: q.rows, seg: q.seg, fresh: q.fresh || [false, false], strain: 0 }); for (const k of ['from', 'kin', 'home']) if (q[k] !== undefined) T[k] = q[k];
      q.m.forEach((m, k) => T.n.push(W.N.push({ x: q.pos[3 * k], y: q.pos[3 * k + 1], z: q.pos[3 * k + 2], vx: 0, vy: 0, vz: 0, fx: 0, fy: 0, fz: 0, m }) - 1)); P.finish(W, T); if (!W.T.includes(T)) W.T.push(T); if (q.round) T.round = { vx: q.round[0], vy: q.round[1], vz: q.round[2], off: 0, n: 0, at: -1 };
      if (q.post) { const { up, deep, hits, to } = q.post, pins = P.pinsOf(W, T, up, deep); if (to) pins.forEach((p, i) => { p.to = { x: to[i][0], y: to[i][1], z: to[i][2] }; }); T.post = { over: 0, pins, up, deep, hits }; }
    }
    const at = a => a && P.where(W.T[a[0]], a[1], a[2]);
    for (const q of d.nails) { const n = { A: at(q.A), sg: q.sg, fa: q.fa, fb: q.fb, off: q.off, cross: q.cross, hits: q.hits, bolt: q.bolt, ground: q.ground, nx: q.n[0], ny: q.n[1], nz: q.n[2], sx: q.slid[0], sy: q.slid[1], sz: q.slid[2], over: q.over, f: 0 }; if (q.B) n.B = at(q.B); if (q.end !== undefined) n.end = W.T[q.end]; if (q.tight) { const t = q.tight; Object.assign(n, { set: t.set, own: t.own, along: t.along, oa: t.oa, ob: t.ob, pin: { A: n.A.T, B: n.B ? n.B.T : null, a: t.a, b: t.b, s: t.s, I: t.I, n: 0, x: 0, y: 0, z: 0, at: -1 } }); }  if (q.ground) { n.to = q.to; W.stakes.push(n); } else W.nails.push(n); }
    for (const q of d.jacks) { const J = P.setJack(W, Object.assign({}, q, { on: at(q.on) })); Object.assign(J, { to: q.to, sink: q.sink, strokes: q.strokes, fallen: q.fallen, A: at(q.A) }); if (q.home) J.home = q.home; }
    W.t = d.t; W.clock++; d.slots.forEach((q, i) => { GAME.slots[i] = q; }); Object.assign(GAME.p, d.me, { vx: 0, vz: 0 }); GAME.played = d.played; GAME.falls = d.falls; for (const e of window.EXTRAS || []) if (e.load && d.extras && d.extras[e.name] !== undefined) e.load(d.extras[e.name]);
    const lie = new Map(); d.T.forEach((q, i) => { if (q.lies === undefined) return; const T = W.T[i]; if (!T || T.kind !== q.kind) return; if (!lie.has(q.lies)) lie.set(q.lies, []); const g = lie.get(q.lies); g.push(T); T.group = g; T.sleep = true; T.strain = q.strain || 0; P.box(W, T); });
  }
  window.SAVE = { take, put };
  if (location.protocol === 'file:' || window.ONLINE || !window.GAME) return;
  let told = '', ready = false; const G = window.GAME, HOME = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), KEEP = 'cross-the-desert-2';
  (HOME ? fetch('state').then(q => q.status === 200 ? q.json() : null) : Promise.resolve().then(() => JSON.parse(localStorage.getItem(KEEP)))).then(d => { if (d && d.place === (window.PLACE || {}).build) try { put(G, d); } catch (e) { console.error('the saved yard could not be put back', e); G.reset(); } }).catch(() => {}).finally(() => { ready = true; });
  async function send() { if (!ready || G.manual) return; const d = take(G), key = JSON.stringify(Object.assign({}, d, { saved: 0, t: 0, played: 0 })); if (key === told) return; if (!HOME) { try { localStorage.setItem(KEEP, JSON.stringify(d)); told = key; } catch (e) {} return; } try { if ((await fetch('state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d), keepalive: false })).ok) told = key; } catch (e) {} }
  setInterval(send, 2000); window.addEventListener('blur', send); document.addEventListener('visibilitychange', send);
})();
