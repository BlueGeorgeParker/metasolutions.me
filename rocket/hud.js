(function () {
  const $ = id => document.getElementById(id), T = TRACK, N = NUM, WORD = ['1st', '2nd', '3rd', '4th'], money = n => (n < 0 ? '−$' : '$') + Math.abs(n), css = c => '#' + c.toString(16).padStart(6, '0'), firm = co => N.firms[co];
  const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  let pops = [], drawn = '', satWas = '', noted = 0, behind = 0, big = { text: '', until: 0 }, bigWas = '';
  function pop(text, n, good) { const e = el('div', '', good ? 'good' : 'bad'); if (n) e.append(el('b', (n > 0 ? '+' : '') + money(n))); e.append(el('span', text)); $('pops').append(e); pops.push({ e, until: performance.now() + 2600 }); while (pops.length > 4) pops.shift().e.remove(); }
  function paid(o, me, who) {
    const other = who(o.other), mine = o.id === me, by = who(o.id);
    if (mine) {
      SOUND.pay(o.n);
      if (o.what === 'onTime') pop('Delivered on time', o.n, true); else if (o.what === 'late') pop('Delivered late', o.n, true); else if (o.what === 'missed') pop('Missed your gate', 0, false); else if (o.what === 'empty') pop('Nothing left to deliver', 0, false); else if (o.what === 'found') pop('Picked up a box', o.n, true);
      else if (o.what === 'box') pop(o.other > 1 ? o.other + ' boxes lost' : 'Box lost', o.n, false); else if (o.what === 'van') pop(firm(1 - G.you.co).name + ' van knocked away', o.n, true); else if (o.what === 'ownVan') pop('That van was one of ours', o.n, false);
      else if (o.what === 'rival') pop('You knocked off ' + (other ? other.name : 'a rival'), o.n, true); else if (o.what === 'own') { pop('You knocked off ' + (other ? other.name : 'a workmate'), o.n, false); say('Wrong company', 2.2); }
      else if (o.what === 'loaded') say('Loaded up again', 1.8); else if (o.what === 'back') { pop('Back at the depot ' + WORD[o.other], o.n, true); say('Shift over', 3); }
    } else if (by && o.what === 'own') pop(by.name + ' fined ' + money(-o.n) + ' for knocking off ' + (o.other === me ? 'you' : other ? other.name : 'a workmate'), 0, false);
    else if (by && o.what === 'rival' && o.other === me) pop(by.name + ' knocked you off', 0, false);
  }
  const say = (text, secs) => { big = { text, until: performance.now() + secs * 1000 }; };
  function satnav(k) {
    const j = k.job; if (!j || j.done) return ['', '']; const g = JOB.gate(k), s = k.s, left = j.due - j.time, time = g ? left >= 0 ? `Due in ${Math.ceil(left)} s` : `${Math.ceil(-left)} s late` : 'Back to the depot';
    if (left < -4 && !behind) { behind = 1; noted = performance.now() + 3500; } if (left > 0) behind = noted = 0;
    const sec = T.SHORT.find(x => { const u = T.ahead(s, x.a); return u > 0 && u < 190 || JOB.section(s) === x; }), on = sec && k.deck && sec.decks.includes(k.deck.name), takes = sec && JOB.takes(k, sec), to = g ? T.ahead(s, g.s) : 999; let line = 'Follow the line';
    if (performance.now() < noted) line = `You are ${Math.ceil(-left)} seconds behind. This has been noted.`;
    else if (g && to < 110 && to > 0) line = 'Deliver at the ' + firm(k.co).name + ' gate';
    else if (sec && takes && !on && T.ahead(s, sec.turn) > 0) line = `Faster route found: ${sec.word}. Not recommended.`;
    else if (sec && takes && on) line = 'You are not on a road'; else { const f = T.SHORT[2], u = T.ahead(s, f.a); if (JOB.takes(k, f) && u > 190 && u < 420) line = 'Save your jet fuel'; else if (sec && !takes && T.ahead(s, sec.turn) > 0) line = 'Stay on the street'; }
    if (globalThis.BREAK && performance.now() >= noted) { if (g && j.boxes < 1) line = 'Truck empty. Pick up a box or drive to the depot'; if (g) return [line, `${time}, ${j.boxes} ${j.boxes === 1 ? 'parcel' : 'parcels'} left`]; } return [line, time];
  }
  function panel(list, head, me, extra) {
    const key = JSON.stringify([list, head, me, extra]); if (key === drawn) return; drawn = key; $('race').hidden = false; $('lap').textContent = head;
    $('places').replaceChildren(...list.map(p => { const r = el('tr', '', p.id === me ? 'me' : ''), dot = el('td', ''), i = el('i', ''); i.style.background = css(firm(p.co).color); dot.append(i); r.append(dot, el('td', p.name), el('td', p.note || (p.pay === undefined ? '' : money(p.pay)))); return r; }));
    const sum = [0, 0]; for (const p of list) sum[p.co] += p.pay || 0; $('firms').hidden = !list.some(p => p.pay !== undefined); $('firms').replaceChildren(...[0, 1].map(c => { const d = el('span', firm(c).name + ' ' + money(sum[c])); d.style.color = css(firm(c).color); return d; }));
  }
  function sweep() { const t = performance.now(); pops = pops.filter(p => t < p.until || (p.e.remove(), false)); const w = t < big.until ? big.text : ''; if (w !== bigWas) { bigWas = w; if (!NET.count()) { $('big').textContent = w; $('big').hidden = !w; } } }
  function frame(k) {
    const t = performance.now(); pops = pops.filter(p => t < p.until || (p.e.remove(), false)); const [a, b] = k.job && !k.idle || k.job && k.job.time ? satnav(k) : k.job ? ['Follow the line', 'Your shift starts when you drive'] : ['', ''], key = a + b;
    if (key !== satWas) { satWas = key; $('sat').hidden = !a; $('satline').textContent = a; $('sattime').textContent = b; $('sat').className = /late/.test(b) ? 'late' : ''; }
    const w = t < big.until ? big.text : ''; if (w !== bigWas) { bigWas = w; if (!NET.count()) { $('big').textContent = w; $('big').hidden = !w; } }
  }
  globalThis.HUD = { sweep, paid, pop, say, panel, frame, money, css };
})();
