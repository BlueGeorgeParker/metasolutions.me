(function () {
  const N = NUM, T = TRACK, P = N.pay, on = (s, off) => ({ s, t: T.lane(s, off), off, h: 0 });
  const STOPS = [
    [{ s: 440, t: -5.6, h: 0, short: 'mall' }, on(362, -8.2)],
    [{ s: 892, t: 5.1, h: 13, short: 'cable' }, on(822, -8.2)],
    [on(1225, -8.2), on(1225, 8.2)],
    [{ s: 1785, t: 0, h: 9, short: 'flyover' }, on(1830, -8.2)],
    [on(2290, 8.2), on(2290, -8.2)] ], WIDE = 3.6, HOME = 24;
  const gateFor = (co, load, i) => STOPS[i][(i + load + co) % 2];
  const send = (k, what, data) => { if (globalThis.BREAK) BREAK.heard(k, what); if (JOB.send) JOB.send(k, what, data || {}); };
  function begin(k) { k.job = { load: 0, next: 0, time: 0, due: 0, calm: 1, done: false, boxes: globalThis.BREAK ? N.breakable.load : undefined }; if (globalThis.BREAK) BREAK.fresh(k); k.run = k.s > T.LEN / 2 ? k.s - T.LEN : k.s; k.ranAt = k.s; k.hard = 0; k.blame = null; leg(k); }
  const gate = k => k.job && !k.job.done && k.job.next < STOPS.length ? gateFor(k.co, k.job.load, k.job.next) : null;
  function leg(k) { const j = k.job, g = gate(k), far = (g ? j.load * T.LEN + g.s : (j.load + 1) * T.LEN + HOME) - k.run; j.due = j.time + far / N.legPace + 1.5; }
  function watch(k, dt) {
    const j = k.job; if (!j || j.done) { k.hard = 0; return; } if (!k.idle) j.time += dt; j.calm -= dt;
    if (!globalThis.BREAK && k.hard > N.loseBox && j.calm < 0) { send(k, 'box', { n: k.hard > N.loseBox * 2.2 ? 3 : k.hard > N.loseBox * 1.5 ? 2 : 1 }); j.calm = 1; } k.hard = 0;
    const g = gate(k); if (g) { const past = k.run - j.load * T.LEN - g.s; if (past < 0) return; const hit = past < 12 && Math.abs(k.t - g.t) < WIDE + .6 && k.h > g.h - .5 && k.h < g.h + 7; k.handed = hit ? { g, late: j.time > j.due } : null; const none = hit && globalThis.BREAK && j.boxes < 1; if (hit && globalThis.BREAK && !none) j.boxes--; if (none) k.handed = null; send(k, none ? 'empty' : hit ? j.time <= j.due ? 'onTime' : 'late' : 'missed', { stop: j.next }); j.next++; leg(k); }
    else if (k.run >= (j.load + 1) * T.LEN + HOME) { j.load++; if (j.load >= N.loads) { j.done = true; send(k, 'back'); } else { j.next = 0; if (globalThis.BREAK) j.boxes = Math.min(N.breakable.carry, j.boxes + N.breakable.load); send(k, 'loaded'); leg(k); } }
  }
  const fell = k => { const b = k.blame; k.blame = null; if (k.job && !k.job.done && b && PHYS.clock - b.at < N.blameFor && b.by.id !== undefined) send(k, 'fell', { by: b.by.id }); };
  const van = (k, co) => { if (k.job && !k.job.done) send(k, co === k.co ? 'ownVan' : 'van'); };
  function books(list) {
    const E = new Map(list.map(p => [p.id, { id: p.id, co: p.co, pay: 0, delivered: 0, knocked: 0, lost: 0, place: undefined }])); let home = 0;
    function apply(id, what, data = {}) {
      const e = E.get(id), out = [], give = (to, n, w, other) => { to.pay += n; out.push({ id: to.id, n, what: w, other, pay: to.pay }); }; if (!e || e.place !== undefined) return out;
      if (what === 'onTime' || what === 'late') { e.delivered++; give(e, P[what], what); }
      else if (what === 'missed' || what === 'loaded' || what === 'empty') give(e, 0, what); else if (what === 'found') give(e, data && data.own ? 0 : N.breakable.found, what);
      else if (what === 'repair') give(e, BREAK.afford(e, data.bill), what, data);
      else if (what === 'box') { const n = Math.max(1, Math.min(3, Math.round(+data.n) || 1)); e.lost += n; give(e, n * P.box, 'box', n); }
      else if (what === 'van' || what === 'ownVan') give(e, P[what], what);
      else if (what === 'fell') { const by = E.get(data.by); if (!by || by === e) return out; const own = by.co === e.co; if (!own) by.knocked++; give(by, own ? P.own : P.rival, own ? 'own' : 'rival', e.id); }
      else if (what === 'back') { e.place = home; give(e, P.back[home] || 0, 'back', home); home++; }
      return out;
    }
    return { apply, list: () => [...E.values()].sort((a, b) => b.pay - a.pay), get: id => E.get(id), drop: id => E.delete(id), all: () => [...E.values()] };
  }
  const inside = (sec, s) => { const u = T.ahead(sec.a, s); return u >= 0 && u <= sec.b - sec.a; };
  function section(s) { return T.SHORT.find(sec => inside(sec, s)); }
  function takes(k, sec) { if (k.route && k.route[sec.name] !== undefined) return k.route[sec.name]; if (!k.job) return false; for (let i = 0; i < STOPS.length; i++) { const g = STOPS[i].find(x => x.short === sec.name); if (g) return gateFor(k.co, k.job.load + (k.job.next > i ? 1 : 0), i) === g; } return false; }
  function onShort(k, s, sec) { return sec && takes(k, sec) && (T.ahead(T.wrap(k.s), sec.turn) > 0 || k.deck && sec.decks.includes(k.deck.name)); }
  function way(k, s, off = -3.2) {
    s = T.wrap(s); const sec = section(s); if (onShort(k, s, sec)) return T.wayAt(sec.way, s); const g = gate(k), far = g && !g.short ? T.ahead(s, g.s) : 999; return T.lane(s, far > 90 || far < -12 ? off : off + (g.off - off) * (1 - T.ease(35, 90, far)));
  }
  const heightAt = (k, s) => { const sec = section(T.wrap(s)); if (!onShort(k, s, sec)) return 0; const g = T.decks.filter(d => sec.decks.includes(d.name) && s >= d.a && s <= d.b); return g.length ? T.edges(g[g.length - 1], s)[2] : 0; };
  globalThis.JOB = { STOPS, WIDE, HOME, gateFor, gate, begin, watch, fell, van, books, way, section, onShort, takes, heightAt, send: null };
})();
