(function () {
  const N = NUM, P = N.pay, L = LEVEL, O = Object.assign({ open: 5, carry: 4, most: 6, seconds: 240, rise: 10, every: 8, rest: 14, gap: 2, near: 15, far: 45 }, N.orders, L.shift || {}), { dot, add } = PHYS, send = (k, what, data) => { if (globalThis.BREAK) BREAK.heard(k, what); if (JOB.send) JOB.send(k, what, data || {}); };
  const WANTS = ['a sofa', 'a vending machine', 'a big plant', 'a neon sign', 'four tyres', 'a crate of bottles', 'six barrels', 'a hard case, no questions', 'a pile of boxes', 'one very heavy crate'];
  let board = null; const rnd = () => { board.seed = (board.seed * 1664525 + 1013904223) >>> 0; return board.seed / 4294967296; };
  const pay = (o, t = board.t) => o.a.pay + Math.min(o.a.pay, Math.floor((t - o.since) / O.every) * O.rise);
  function openOne() {
    let free = L.addresses.filter(a => !board.open.some(o => o.a === a) && !board.last.includes(a)); if (!free.length) free = L.addresses.filter(a => !board.open.some(o => o.a === a)); if (!free.length) return;
    if (globalThis.NAV && free[0].node) { const from = board.last.length ? board.last[board.last.length - 1].at : L.spawns[0].at, T = free.map(a => { const r = NAV.route(from, null, a.node, { most: 200 }); return [a, r ? r.time : 1e9]; }).sort((p, q) => p[1] - q[1]), fit = T.filter(q => q[1] >= O.near && q[1] <= O.far); free = (fit.length > 1 ? fit : T.filter(q => q[1] >= O.near).slice(0, 3)).map(q => q[0]); if (!free.length) free = T.map(q => q[0]); } const far = a => Math.min(60, ...board.open.map(o => Math.hypot(...add(o.a.at, a.at, -1)))); let best = null, s = -1; for (const a of free) { const x = rnd() + far(a) / 60; if (x > s) { s = x; best = a; } } board.open.push({ a: best, since: board.t, want: WANTS[Math.floor(rnd() * WANTS.length)], n: ++board.count }); }
  function start(seed = Math.floor(Math.random() * 1e9)) { board = { t: 0, on: false, over: false, seed, open: [], shut: new Map(), due: [], done: 0, last: [], count: 0 }; for (let i = 0; i < Math.min(O.open, L.addresses.length); i++) openOne(); JOB.board = board; }
  function clock(dt) { if (!board || !board.on || board.over) return; board.t += dt; if (board.due.length && board.due[0] < board.t) { board.due.shift(); openOne(); } if (board.t >= O.seconds) { board.over = true; if (JOB.ended) JOB.ended(); } }
  function begin(k) { k.job = { load: 0, boxes: O.carry, time: 0, calm: 1, done: false, was: null }; if (globalThis.BREAK) BREAK.fresh(k); k.hard = 0; k.blame = null; if (globalThis.POLICE) POLICE.forget(k); }
  function through(g, k) { const d = add(k.p, g.at, -1); if (Math.abs(d[1]) > g.high + 9) return false; const f = L.fwd(g.yaw), r = L.right(g.yaw); return Math.abs(dot(d, f)) < 2.2 && Math.abs(dot(d, r)) < g.wide / 2 + .8 && d[1] > -1 && d[1] < g.high + 1.5; }
  function watch(k, dt) {
    const j = k.job; if (!j || !board || !board.on || board.over || k.lost) { k.hard = 0; return; } j.time += dt; j.calm -= dt; j.rest = (j.rest || 0) - dt;
    if (j.rest < 0 && (j.boxes < O.carry || globalThis.BREAK && BREAK.hurt(k) && !(BREAK.pit && BREAK.pit(k)))) for (const g of L.depots) if (through(g, k)) { j.boxes = Math.max(j.boxes, O.carry); j.load++; j.rest = 2; send(k, 'loaded'); break; }
    if (j.boxes > 0) for (const o of board.open) if (through(o.a, k)) { const n = pay(o); j.boxes--; board.open.splice(board.open.indexOf(o), 1); board.shut.set(o.a.id, board.t + 25); board.due.push(board.t + O.gap); board.last.push(o.a); if (board.last.length > 4) board.last.shift(); board.done++; const right = L.right(k.up && Math.atan2(-k.f.T[0], -k.f.T[2]) * 180 / Math.PI); k.handed = { g: { t: dot(add(o.a.at, k.p, -1), right) > 0 ? 9 : -9 } }; send(k, 'order', { a: o.a.id, pay: n }); break; }
    k.hard = 0;
  }
  function fell(k) { const b = k.blame; k.blame = null; if (!k.job || !board || !board.on || board.over || !b || PHYS.clock - b.at > N.blameFor || b.by === k || b.push < N.shove) return; const by = b.by, own = by.co === k.co; if (!own && k.job.boxes > 0 && by.job && by.job.boxes < O.most) { k.job.boxes--; by.job.boxes++; by.job.took = true; } send(k, 'fell', { by: by.id }); }
  const van = (k, co) => { if (k.job && board && board.on && !board.over) send(k, co === k.co ? 'ownVan' : 'van'); };
  function books(list) {
    const E = new Map(list.map(p => [p.id, { id: p.id, co: p.co, pay: 0, delivered: 0, knocked: 0 }]));
    function apply(id, what, data = {}) { const e = E.get(id), out = [], give = (to, n, w, other) => { to.pay += n; out.push({ id: to.id, n, what: w, other, pay: to.pay }); }; if (!e) return out;
      if (what === 'order') { e.delivered++; give(e, data.pay, 'order', data.a); } else if (what === 'loaded') give(e, 0, 'loaded'); else if (what === 'found') give(e, data && data.own ? 0 : N.breakable.found, what); else if (what === 'van' || what === 'ownVan') give(e, P[what], what); else if (what === 'arrest') give(e, N.police.fine, what); else if (what === 'repair') give(e, BREAK.afford(e, data.bill), what, data);
      else if (what === 'fell') { const by = E.get(data.by); if (!by || by === e) return out; const own = by.co === e.co; if (!own) by.knocked++; give(by, own ? P.own : P.rival, own ? 'own' : 'rival', e.id); } return out; }
    return { apply, list: () => [...E.values()].sort((a, b) => b.pay - a.pay), get: id => E.get(id), all: () => [...E.values()] };
  }
  globalThis.JOB = { arena: true, O, start, clock, begin, watch, fell, van, books, pay, through, send: null, board: null, gate: () => null };
})();
