(async function () {
  const $ = id => document.getElementById(id), keys = {}, STEP = 1 / 120;
  let pushMode = false; try { pushMode = localStorage.getItem('rocket-trucks-jets') === 'push'; } catch (e) {}
  const you = PHYS.make('you'); you.idle = true; you.name = 'You'; you.id = 'you'; you.co = 0; const all = [you], rivals = [];
  if (!NET.on) for (let i = 0; i < NUM.rivals; i++) { const k = PHYS.make(NUM.firms[(i + 1) % 2].name + ' bot ' + (i > 1 ? 2 : 1)); k.id = 'bot' + i; k.co = (i + 1) % 2; k.idle = true; if (i === 1) k.name = 'Vantor Freight bot'; all.push(k); rivals.push(RIVAL.make(k, i)); }
  all.forEach((k, i) => { PHYS.place(k, 30 - Math.floor(i / 2) * 14, i % 2 ? -4.5 : 4.5, 0); k.fuel = NUM.tank; k.p0 = k.p; k.q0 = k.q; }); await DRAW.start(all.map((k, i) => () => DRAW.addTruck(k, i, i ? k.name : undefined)));
  let left = 0, last = 0, time = 0, bonus = 0, why = '', passes = 0;
  const sayFlip = () => { $('flip').textContent = pushMode ? '4 and 6 push you that way' : '4 and 6 fire that way'; DRAW.signs(pushMode);
    for (const [n, a, b] of [[7, 'front left jet', 'push nose left'], [9, 'front right jet', 'push nose right'], [4, 'left jets', 'push left'], [6, 'right jets', 'push right']]) $('pad' + n).textContent = pushMode ? b : a; $('spin').textContent = pushMode ? 'spin right, spin left' : 'spin left, spin right'; };
  const flip = () => { pushMode = !pushMode; sayFlip(); try { localStorage.setItem('rocket-trucks-jets', pushMode ? 'push' : 'fire'); } catch (e) {} }; sayFlip(); $('flip').onclick = e => { flip(); e.target.blur(); };
  const OURS = /^(Arrow|Space|Shift|PageDown|Numpad[1-9]$|Key[WASDRMHFL]$)/, down = (...codes) => codes.some(c => keys[c]);
  let letGo = 0, faked = false; const padDown = () => Object.keys(keys).some(c => /^Numpad[1-9]$/.test(c) && keys[c]), dropShift = () => { letGo = 0; faked = false; keys.ShiftLeft = keys.ShiftRight = false; };
  let books = null; const person = id => all.find(k => k.id === id); if (!NET.on) JOB.send = (k, what, data) => { for (const o of books.apply(k.id, what, data)) HUD.paid(o, 'you', person); };
  function shift() { all.forEach((k, i) => { const [s, t] = REMOTE.spot(i); PHYS.place(k, s, t, 0); k.p0 = k.p; k.q0 = k.q; k.falls = 0; k.idle = true; JOB.begin(k); }); rivals.forEach((R, i) => { rivals[i] = RIVAL.make(R.k, i); }); books = JOB.books(all.map(k => ({ id: k.id, co: k.co }))); }
  if (!NET.on) shift(); let said = 0; function mine() { if (NET.on || time < said) return; said = time + .2; const L = books.list().map(e => ({ id: e.id, co: e.co, pay: e.pay, name: person(e.id).name })), j = you.job; HUD.panel(L, j.done ? L[0].id === 'you' ? 'You are employee of the shift. Enter for another.' : L[0].name + ' is employee of the shift. Enter for another.' : `Load ${j.load + 1} of ${NUM.loads}`, 'you'); }
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.ctrlKey && !/Arrow|Space|Page|Numpad[1-9]/.test(e.code) || e.metaKey || e.altKey) return; if (OURS.test(e.code)) e.preventDefault(); SOUND.begin(); if (/^Shift/.test(e.code)) { clearTimeout(letGo); letGo = 0; faked = false; } if (e.repeat) return; if (/^Numpad[1-9]$/.test(e.code) && letGo) { clearTimeout(letGo); letGo = 0; faked = true; } keys[e.code] = true;
    if (e.code === 'Enter' && !NET.on && you.job && you.job.done) shift(); if (e.code === 'KeyM') SOUND.toggle(); if (e.code === 'KeyH') $('keys').hidden = !$('keys').hidden; if (e.code === 'KeyR' && !NET.held()) PHYS.putBack(you, all);
  });
  addEventListener('keyup', e => {
    if (/^Shift/.test(e.code)) { if (e.getModifierState('NumLock')) { clearTimeout(letGo); letGo = setTimeout(dropShift, 40); } else if (!e.shiftKey) dropShift(); else keys[e.code] = false; return; }
    keys[e.code] = false; if (faked && !padDown()) setTimeout(() => { if (faked && !padDown()) dropShift(); }, 60);
  }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  document.addEventListener('visibilitychange', () => { SOUND.hush(document.hidden); if (!document.hidden) fresh(); });
  const running = VERSION; function fresh() { if (NET.on) return; const s = document.createElement('script'); s.src = 'version.js?' + Date.now(); s.onload = () => { s.remove(); if (VERSION !== running) location.reload(); }; document.head.append(s); }
  addEventListener('focus', fresh);
  function listen() {
    if (NET.held()) { for (const x in you.want) you.want[x] = 0; return; }
    if (G.pilot) { you.idle = false; you.want.gas = 1; if (!you.lost) G.pilot(); return; }
    const w = you.want, l = down('Numpad4', 'ArrowLeft'), r = down('Numpad6', 'ArrowRight'); w.gas = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0); w.steer = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const fl = down('Numpad7', 'ShiftRight'), fr = down('Numpad9', 'PageDown'), alone = fl || fr, A = pushMode ? ['Right', 'Left'] : ['Left', 'Right'];
    w.left = w.right = false; w['front' + A[0]] = fl || (l && !alone); w['back' + A[0]] = l; w['front' + A[1]] = fr || (r && !alone); w['back' + A[1]] = r;
    w.noseUp = down('Numpad5', 'ArrowDown'); w.noseDown = down('Numpad8', 'ArrowUp'); w.reverse = down('Numpad2'); w.tiltLeft = down('Numpad3'); w.tiltRight = down('Numpad1'); w.jump = !!keys.Space; w.boost = !!keys.ShiftLeft; if (w.gas > 0 || w.boost || w.reverse) you.idle = false;
  }
  function advance(dt) {
    left += dt; const clock = NET.on ? NET.now() : 0; while (left >= STEP) { left -= STEP; if (NET.on) { REMOTE.now = clock - left; TRAFFIC.time = REMOTE.now - STEP; } listen(); if (!you.idle) for (const R of rivals) { R.k.idle = false; RIVAL.drive(R, you, STEP, all); } for (const k of all) { k.p0 = k.p; k.q0 = k.q; } PHYS.step(all, STEP); for (const k of all) if (Math.hypot(k.p[0] - k.p0[0], k.p[1] - k.p0[1], k.p[2] - k.p0[2]) > 3) { k.p0 = k.p; k.q0 = k.q; } }
    time += dt; if (you.bumped) { SOUND.thump(you.bumped); you.bumped = 0; }
    NET.frame(); mine(); HUD.frame(you); DRAW.frame(all, left / STEP, dt, time); SOUND.set(all);
    const f = $('fuel'); f.className = you.dry ? 'dry' : bonus > 0 || you.near ? 'near' : ''; f.querySelector('i').style.width = you.fuel / NUM.tank * 100 + '%'; if (you.landed) { you.landed = 0; bonus = 1.1; why = 'Landed! Fuel topped up'; } if ((you.passed || 0) !== passes) { passes = you.passed || 0; bonus = 1.1; why = 'Close! Fuel topped up'; SOUND.close(); } bonus -= dt; const word = bonus > 0 ? why : you.dry ? 'Out of jet fuel, refilling' : you.near ? 'Jet fuel, filling faster beside another truck' : 'Jet fuel'; if ($('fuelword').textContent !== word) $('fuelword').textContent = word;
  }
  globalThis.G = { draw: () => DRAW.frame(all, left / STEP, 0, time), you, all, rivals, keys, advance, shift, get books() { return books; }, manual: false }; NET.begin();
  function tick(now) { requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!G.manual && !(globalThis.MENU && MENU.paused)) advance(dt); } requestAnimationFrame(tick);
})();
