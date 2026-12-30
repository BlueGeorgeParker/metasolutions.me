(function () {
  const L = LEVEL; if (!L.stops) return; const N = NUM, C = N.breakable, O = Object.assign({ open: 2, carry: 12, most: 12, group: 6, seconds: 240, rise: 5, every: 8, gap: 2, near: 11, far: 32, slow: 6, wait: 1, calm: 12, soft: 12.5, hard: 16.5, awful: 20, tip: 2, flight: 1.8 }, L.shift || {}), { dot, add } = PHYS, send = (k, what, data) => { if (globalThis.BREAK) BREAK.heard(k, what); if (JOB.send) JOB.send(k, what, data || {}); }, tell = (k, what, x) => { if (JOB.told) JOB.told(k, what, x); };
  Object.assign(C, { spill: 16, carry: O.carry, found: 0 });
  let board = null; const rnd = () => { board.seed = (board.seed * 1664525 + 1013904223) >>> 0; return board.seed / 4294967296; }, pay = o => o.pay + Math.min(o.pay, Math.floor((board.t - o.since) / O.every) * O.rise), five = n => Math.round(n / 5) * 5;
  const drive = (a, b) => { const r = NAV.route(a.at, null, b.node, { most: 80 }); return r ? r.time : 1e9; };
  function openOne() {
    const busy = a => board.open.some(o => o.a === a) || board.last.includes(a), free = L.stops.filter(a => !busy(a)); if (!free.length) return; const a = free[Math.floor(rnd() * free.length)], T = L.stops.filter(b => b !== a).map(b => [b, drive(a, b)]), fit = T.filter(q => q[1] >= O.near && q[1] <= O.far), [to, time] = (fit.length ? fit : T.sort((p, q) => p[1] - q[1]).slice(0, 3))[Math.floor(rnd() * (fit.length || 3))];
    board.open.push({ a, to, n: O.group, pay: five(50 + Math.min(60, time) * 3), since: board.t, id: ++board.count }); board.last.push(a); if (board.last.length > 3) board.last.shift(); show(a, true);
  }
  const TRIP = L.trip, LAST = L.stops[L.stops.length - 1];
  function openTrip(i) { const a = L.stops[i], J = L.stops.slice(i + 1), to = J[Math.floor(rnd() * Math.min(2, J.length))]; board.open.push({ a, to, n: O.group, pay: five(50 + Math.min(80, (to.u - a.u) / 25) * 2), since: board.t, id: ++board.count }); show(a, true); }
  const inLast = k => k.far > LAST.u - 14 - 14 * board.home && Math.abs(k.p[1] - LAST.at[1]) < 6;
  function along(k, dt) {
    const j = k.job; k.far = L.along(k.p); j.scare = Math.max(0, (j.scare || 0) - dt); if (!j.seats.length) { j.passed = k.passed; return; }
    if (k.wheels) { const late = j.seats.filter(r => r.to !== LAST && k.far > r.to.u + 45); if (late.length) { for (const r of late) { r.to = LAST; r.mood = 0; r.since = 0; } tell(k, 'missed', late.length); } }
    if ((k.passed || 0) !== (j.passed || 0)) { j.passed = k.passed; if (!j.scare && Math.hypot(...k.v) > 16) { j.scare = 1.5; for (const r of j.seats) { r.pay += TRIP.thrill; r.glad = 1.4; r.jump = 1.2; } tell(k, 'thrill', TRIP.thrill * j.seats.length); } }
  }
  function home(k) { const j = k.job, place = ++board.home, n = Math.max(0, TRIP.first - TRIP.more * (place - 1)); j.done = true; send(k, 'home', { place, pay: n }); if (board.home > L.bots) { board.over = true; if (JOB.ended) JOB.ended(); } }
  function show(a, on, from = 0) { const P = a.group.people; for (let i = from; i < from + O.group; i++) { const p = P[i]; if (!p) continue; p.shown = on; p.cheer = false; p.free = 0; p.down = 0; p.cross = 0; p.off = [0, 0]; p.y = 0; } }
  function start(seed = Math.floor(Math.random() * 1e9)) { for (const a of L.stops) { show(a, false); show(a, false, O.group); a.gone = 0; } board = { t: 0, on: false, over: false, seed, open: [], due: [], last: [], count: 0, done: 0, home: 0 }; if (TRIP) L.stops.forEach((a, i) => { if (a !== LAST) openTrip(i); }); else for (let i = 0; i < O.open; i++) openOne(); JOB.board = board; }
  function clock(dt) { if (!board || !board.on || board.over) return; board.t += dt; if (TRIP) { if (board.due.length && board.due[0].t < board.t) openTrip(board.due.shift().i); } else if (board.due.length && board.due[0] < board.t) { board.due.shift(); openOne(); } for (const a of L.stops) if (a.gone && board.t > a.gone) { a.gone = 0; show(a, false, O.group); } if (board.t >= O.seconds) { board.over = true; if (JOB.ended) JOB.ended(); } }
  function begin(k) {
    const seats = [], free = () => { for (let i = 0; i < O.carry; i++) if (!seats.some(r => r.n === i)) return i; return 0; };
    k.job = { seats, load: 0, time: 0, done: false, stay: 0, get boxes() { return seats.length; }, set boxes(n) { while (seats.length > n) seats.pop(); }, take(r) { if (seats.length < O.carry) seats.push(Object.assign(r, { n: free(), hop: 0, jump: 0 })); }, out() { let i = 0; seats.forEach((r, j) => { if (r.mood < seats[i].mood) i = j; }); const r = seats.splice(i, 1)[0]; r.mood = 0; r.since = 0; return r; } };
    if (TRIP) { k.far = 0; for (let i = 0; i < O.group; i++) k.job.take({ to: LAST, pay: 45, mood: 2, since: 0, by: k }); }
    if (L.aboard) for (let i = 0; i < L.aboard; i++) k.job.take({ to: LAST, pay: 45, mood: 2, since: 0, by: k });
    if (globalThis.BREAK) BREAK.fresh(k); k.hard = 0; k.blame = null; if (globalThis.POLICE) POLICE.forget(k);
  }
  function upset(k, many, by, kick) {
    const S = k.job.seats; if (!S.length) return 0; for (const r of S) r.jump = kick * (.6 + Math.random() * .7); const list = S.slice().sort((a, b) => b.mood - a.mood || Math.random() - .5).slice(0, Math.ceil(many * S.length)); for (const r of list) { r.mood = Math.max(0, r.mood - by); r.since = 0; } return list.length;
  }
  function knock(k, v) { if (!k.job || !k.job.seats.length || v < C.soft) return; const n = upset(k, v < 8 ? .25 : v < 13 ? .5 : 1, v < C.spill ? 1 : 2, 1.5 + v * .22); JOB.count.knocks++; tell(k, 'knock', n); }
  function touch(k, v, t) {
    const S = k.job.seats; JOB.count.lands++; if (v < O.soft) JOB.count.soft++; if (!S.length) return; if (v >= O.soft) { const n = upset(k, v < O.hard ? .34 : 1, v < O.awful ? 1 : 2, 1 + v * .3); tell(k, v < O.hard ? 'bump' : 'slam', n); return; }
    if (t < O.flight) return; let tip = 0; for (const r of S) { r.pay += O.tip; tip += O.tip; r.glad = 1.6; r.mood = Math.min(2, r.mood + 1); r.jump = 1.6; } tell(k, 'smooth', tip);
  }
  const inBay = (a, k) => { if (TRIP && a === LAST) return inLast(k); const d = add(k.p, a.at, -1); return Math.abs(d[1]) < 4 && Math.abs(dot(d, L.fwd(a.yaw))) < 13 && Math.abs(dot(d, L.right(a.yaw))) < 5.5; };
  function watch(k, dt) {
    k.hard = 0; const j = k.job; if (!j) return; for (const r of j.seats) { r.since = (r.since || 0) + dt; if (r.mood < 2 && r.since > O.calm) { r.mood++; r.since = 0; } }
    if (!k.wheels) { if (!j.air) j.high = k.p[1]; j.air = (j.air || 0) + dt; j.fall = k.v; } else { if (j.air > .25 && !k.lost && !k.wrecked && k.places === j.places) touch(k, -dot(j.fall, k.ground || [0, 1, 0]), j.air); j.air = 0; j.places = k.places; }
    if (k.falls !== j.falls) { if (j.falls !== undefined && k.falls > j.falls && j.seats.length) tell(k, 'fell', upset(k, 1, 2, 3)); j.falls = k.falls; }
    if (!board || !board.on || board.over || k.lost || k.wrecked || j.done) return; if (TRIP) along(k, dt); j.time += dt; const v = Math.hypot(...k.v), a = v < O.slow ? L.stops.find(a => inBay(a, k)) : null; if (!a || !(JOB.serves(k, a) || TRIP && a === LAST)) { j.stay = 0; j.at = null; return; } j.at = a; j.stay += dt; if (j.stay < O.wait) return; j.stay = 0;
    const off = j.seats.filter(r => r.to === a); if (off.length) { let sum = 0; const n = [0, 0, 0]; for (const r of off) { n[r.mood]++; sum += r.pay * r.mood / 2; } j.seats.splice(0, j.seats.length, ...j.seats.filter(r => r.to !== a)); board.done++; JOB.count.carried += off.length; JOB.count.happy += n[2]; JOB.count.angry += n[0]; a.gone = board.t + 5; show(a, false, O.group); off.slice(0, O.group).forEach((r, i) => { const p = a.group.people[O.group + i]; if (p) { p.shown = true; p.cheer = r.mood > 1; } }); send(k, 'order', { a: a.id, pay: Math.round(sum), n }); }
    const o = board.open.find(o => o.a === a); if (o && O.carry - j.seats.length >= o.n) { const each = pay(o) / o.n; for (let i = 0; i < o.n; i++) j.take({ to: o.to, pay: each, mood: 2, since: 0, by: k }); board.open.splice(board.open.indexOf(o), 1); board.due.push(TRIP ? { t: board.t + O.gap, i: L.stops.indexOf(a) } : board.t + O.gap); show(a, false); j.load++; send(k, 'loaded', { a: a.id, to: o.to.id }); }
    if (TRIP && a === LAST) home(k);
  }
  function goals(k) { const j = k.job, out = []; if (!j || !board) return out; for (const a of new Set(j.seats.map(r => r.to))) out.push({ g: a, a, node: a.node, pay: j.seats.reduce((s, r) => s + (r.to === a ? r.pay * Math.max(.5, r.mood / 2) : 0), 0), off: j.seats.filter(r => r.to === a).length }); if (O.carry - j.seats.length >= O.group) for (const o of board.open) out.push({ g: o, a: o.a, node: o.a.node, pay: pay(o) * .8, waiting: o });
    if (!TRIP) return out; if (j.done) return []; if (!out.some(q => q.a === LAST)) out.push({ g: LAST, a: LAST, node: LAST.node, pay: 0, off: 0 }); return out.filter(q => q.a === LAST || q.a.u > (k.far || 0) - 12).sort((p, q) => p.a.u - q.a.u); }
  const serves = (k, a) => k.job.seats.some(r => r.to === a) || board.open.some(o => o.a === a && O.carry - k.job.seats.length >= o.n);
  function books(list) {
    const E = new Map(list.map(p => [p.id, { id: p.id, co: p.co, pay: 0, delivered: 0, knocked: 0 }]));
    function apply(id, what, data = {}) { const e = E.get(id); if (!e) return []; const n = what === 'order' ? data.pay : what === 'home' ? data.pay : what === 'arrest' ? N.police.fine : what === 'repair' ? BREAK.afford(e, data.bill) : what === 'van' || what === 'ownVan' ? 0 : what === 'loaded' || what === 'found' ? 0 : null; if (n === null) return []; e.pay += n; if (what === 'order') e.delivered++; return [{ id: e.id, n, what, other: what === 'repair' ? data : data.a, to: data.to, moods: data.n, place: data.place, pay: e.pay }]; }
    return { apply, list: () => [...E.values()].sort((a, b) => b.pay - a.pay), get: id => E.get(id), all: () => [...E.values()] };
  }
  globalThis.JOB = { arena: true, fares: true, trip: TRIP, O, start, clock, begin, watch, fell() {}, van() {}, books, pay, goals, serves, inBay, knock, through: JOB.through, send: null, told: null, board: null, gate: () => null, count: { knocks: 0, lands: 0, soft: 0, carried: 0, happy: 0, angry: 0 } };
})();
