(function () {
  const $ = id => document.getElementById(id), on = !ALONE && /^http/.test(location.protocol) && !/[?&]level=run/.test(location.search), local = () => performance.now() / 1000;
  let ws = null, shift = 0, best = [], people = new Map(), race = { phase: 'free', racers: [], pay: {}, back: {} }, mine = null, sent = 0, name = '', hostKey = null, ended = false, told = '', wasPhase = 'free', goUntil = 0, tries = 0;
  const now = () => local() + shift, esc = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  if (on) { hostKey = new URLSearchParams(location.search).get('host'); try { name = localStorage.getItem('rocket-trucks-name') || ''; } catch (e) {} }
  function open() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/play'); let beat;
    ws.onopen = () => { tries = 0; best = []; say({ t: 'hi', name, host: hostKey }); const ping = () => say({ t: 'ping', c: local() }); ping(); setTimeout(ping, 150); setTimeout(ping, 350); beat = setInterval(ping, 1000); note(''); };
    ws.onmessage = e => hear(JSON.parse(e.data));
    ws.onclose = () => { clearInterval(beat); for (const p of people.values()) if (p.id !== mine) drop(p); people.clear(); mine = null; if (ended) return; note(tries++ < 3 ? 'Lost the connection. Trying again…' : 'Can’t reach the game. The host may have closed it. Still trying…'); setTimeout(open, Math.min(5000, 700 * tries)); };
  }
  const say = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }, note = t => { $('note').textContent = t; $('note').hidden = !t; };
  const drop = p => { const i = G.all.indexOf(p.k); if (i > 0) { G.all.splice(i, 1); DRAW.removeTruck(i); } };
  function hear(m) {
    if (m.t === 'pong') { const t = local(), trip = t - m.c; best.push([trip, m.now + trip / 2 - t]); best = best.slice(-12); const b = best.reduce((a, c) => c[0] < a[0] ? c : a); if (Math.abs(b[1] - shift) > .25) shift = b[1]; else shift += (b[1] - shift) * .3; }
    else if (m.t === 'full') { ended = true; note('The game is full. It holds four players.'); }
    else if (m.t === 'you') { mine = m.id; G.you.id = m.id; G.you.co = m.slot % 2; G.you.job = null; NET.host = m.host; const [s, t] = REMOTE.spot(m.slot); PHYS.place(G.you, s, t, 0); G.you.idle = true; DRAW.paint(0, m.slot); }
    else if (m.t === 'who') {
      const ids = new Set(m.list.map(p => p.id)); for (const p of [...people.values()]) if (!ids.has(p.id)) { drop(p); people.delete(p.id); }
      for (const p of m.list) { if (people.has(p.id)) continue; p.co = p.slot % 2; if (p.id === mine) p.k = G.you; else { p.k = REMOTE.make(p.name); p.k.id = p.id; p.k.co = p.co; G.all.push(p.k); DRAW.addTruck(p.k, p.slot, p.name); } people.set(p.id, p); } panel(true);
    }
    else if (m.t === 's') { const p = people.get(m.id); if (p && p.id !== mine) REMOTE.take(p.k, m.d, now()); if (m.cars) TRAFFIC.hear(m.cars); }
    else if (m.t === 'b') { for (const [id, d] of m.list) { const p = people.get(id); if (p) REMOTE.take(p.k, d, now()); } if (m.cars) TRAFFIC.hear(m.cars); }
    else if (m.t === 'pay') { for (const o of m.list) { race.pay[o.id] = o.pay; if (o.what === 'back') race.back[o.id] = o.other; HUD.paid(o, mine, id => people.get(id)); } panel(true); }
    else if (m.t === 'link') { NET.link = m.url; NET.word = m.word; panel(true); }
    else if (m.t === 'race') { race = m; if (m.phase === 'count' && wasPhase !== 'count' && m.racers.includes(mine)) { const [s, t] = REMOTE.spot(m.grid[mine]); PHYS.place(G.you, s, t, 0); JOB.begin(G.you); } if (m.phase === 'go' && wasPhase === 'count') { goUntil = local() + 1; G.you.idle = false; } if (m.phase === 'free') G.you.job = null; wasPhase = m.phase; panel(true); }
  }
  const racing = () => race.racers.includes(mine) && race.phase !== 'free', held = () => on && race.phase === 'count' && race.racers.includes(mine) && now() < race.at;
  const order = () => race.racers.map(id => people.get(id)).filter(Boolean).sort((a, b) => (race.pay[b.id] || 0) - (race.pay[a.id] || 0));
  let next = 0;
  function panel(force) {
    if (!on || mine === null || (!force && local() < next)) return; next = local() + .2; const some = race.racers.length, list = (some ? order() : [...people.values()]).map(p => ({ id: p.id, co: p.co, name: p.name, pay: some ? race.pay[p.id] || 0 : undefined })), j = G.you.job;
    const head = racing() ? !j || j.done ? 'Waiting for the others to get back' : `Load ${j.load + 1} of ${NUM.loads}` : race.phase !== 'free' ? 'A shift is on. You’re in the next one.' : some ? list[0].name + (list[0].id === mine ? ', you are' : ' is') + ' employee of the shift' : NET.host ? 'Drive around until everyone is here' : 'Waiting for the host to start the shift';
    HUD.panel(list, head, mine, [race.phase, NET.link, NET.word]); $('host').hidden = !NET.host || race.phase !== 'free'; $('go').textContent = some ? 'Another shift' : 'Start shift'; $('linkrow').hidden = !NET.link; $('link').textContent = NET.link || ''; $('linkword').textContent = NET.link ? 'Send this link to your friends:' : NET.word || ''; $('linkword').hidden = !$('linkword').textContent;
  }
  let counting = '';
  function big() { let t = ''; if (racing()) { const left = race.at - now(); if (race.phase === 'count') t = left > 3 ? 'You work for ' + NUM.firms[G.you.co].name : String(Math.max(1, Math.ceil(left))); else if (local() < goUntil) t = 'Go!'; } if (t !== told) { told = counting = t; $('big').textContent = t; $('big').hidden = !t; } }
  function frame() {
    if (!on || mine === null) return; const t = local(); if (t - sent > .03) { sent = t; const cars = TRAFFIC.news(), m = { t: 's', d: REMOTE.pack(G.you, REMOTE.now) }; if (cars.length) m.cars = cars; say(m); } panel(); big();
  }
  function join() { name = $('name').value.trim().slice(0, 16) || 'Driver'; try { localStorage.setItem('rocket-trucks-name', name); } catch (e) {} $('join').hidden = true; $('name').blur(); SOUND.begin(); open(); }
  function begin() { if (!on) return; JOB.send = (k, what, data) => { if (k === G.you && racing()) say({ t: 'job', what, data }); }; $('join').hidden = false; $('name').value = name; $('name').focus(); $('join').onsubmit = e => { e.preventDefault(); join(); }; $('go').onclick = e => { say({ t: 'start' }); e.target.blur(); }; $('copy').onclick = async e => { const b = e.target; b.blur(); try { await navigator.clipboard.writeText(NET.link); b.textContent = 'Copied'; } catch (x) { const r = document.createRange(); r.selectNodeContents($('link')); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Press Ctrl C'; } setTimeout(() => b.textContent = 'Copy', 1800); }; }
  globalThis.NET = { on, now, held, frame, begin, count: () => counting, host: false, link: null, word: '', get race() { return race; }, get mine() { return mine; }, people, order };
})();
