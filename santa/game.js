/* The game: what you can do, in what order, and the camera. Movement is in move.js, numbers in numbers.js, pictures in art/. */
(async function () {
  'use strict';
  /* the loading bar: ui.css moves it while the files arrive, then each step of building fills more of what is left. Building blocks the page, so each step lets it draw first. */
  const bar = document.querySelector('#wait i'), had = bar ? new DOMMatrix(getComputedStyle(bar).transform).a : 0, fill = part => new Promise(r => { if (bar) { bar.style.animation = 'none'; bar.style.transform = 'scaleX(' + (had + (1 - had) * part) + ')'; } requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 200); });
  /* ---- when a phone's graphics stop: save and start again once with less to draw (stage.js), then say so instead of leaving a black screen ---- */
  const LIGHT = 'santa-light'; const store = () => matchMedia('(pointer: coarse)').matches ? localStorage : sessionStorage; /* a phone remembers, because after a stop it refuses the graphics until the whole app is closed */
  let light = '', broken = false, ms = 0, part = ''; try { light = store().getItem(LIGHT) || sessionStorage.getItem(LIGHT) || ''; } catch (e) { }
  /* a phone can also close the page without a word: a note kept while playing, taken away when he leaves, says so at the next start */
  const RUN = 'santa-run', coarse = matchMedia('(pointer: coarse)').matches, jot = t => { if (coarse) try { t ? localStorage.setItem(RUN, t) : localStorage.removeItem(RUN); } catch (e) { } };
  try { const t = coarse && localStorage.getItem(RUN); if (t && !light) store().setItem(LIGHT, light = 'page closed at ' + t); } catch (e) { } jot(); G.light = light; addEventListener('pagehide', () => jot()); document.addEventListener('visibilitychange', () => { if (document.hidden) jot(); });
  const where = () => (part || G.game && G.game.mode || 'start') + ' ' + G.stage.time.toFixed(1) + ' s';
  let slow = '', refused = false; const note = (box, t) => { const s = document.createElement('small'); s.textContent = t; box.append(s); };
  const broke = G.broke = why => {
    if (broken) return; broken = true; jot(); const t = G.stage; if (t) why += ' at ' + where() + ', ' + Math.round(ms) + ' ms, ' + t.r.info.programs.length + ', ' + slow; try { save(); } catch (e) { }
    const again = l => { try { l ? store().setItem(LIGHT, l) : store().removeItem(LIGHT); } catch (e) { why += ', no store'; return stopped(); } location.reload(); };
    const stopped = () => { const old = document.getElementById('wait'), w = document.createElement('div'), b = document.createElement('button'); if (old) old.remove(); w.id = 'wait'; w.className = 'stopped'; b.textContent = 'Try again'; b.onclick = () => location.reload(); w.append('The picture stopped', b); if (refused) { b.remove(); note(w, 'Your phone has switched the graphics off for this app. Close the whole app (swipe it away), then open it again.'); w.lastChild.className = 'big'; } note(w, (light ? light + ', then ' : '') + why); document.body.append(w); };
    if (document.hidden) return addEventListener('visibilitychange', () => { if (!document.hidden) again(light); }); /* phones take the graphics away from pages left in the background */
    if (light) stopped(); else setTimeout(() => again(why), 800);
  };
  if (light && bar) note(bar.parentNode.parentNode, 'Starting again: ' + light);
  await fill(.2);
  /* after a stop a phone can refuse the graphics for a few seconds, so ask again for a while */
  if (!G.stage) for (let i = 0; ; i++) try { G.makeStage(); break; } catch (e) { if (i > 4) { refused = true; throw Error('refused'); } await new Promise(r => setTimeout(r, 800)); }
  const N = G.N, D = Math.PI / 180, { clamp, lerp, ss } = G, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), $ = id => document.getElementById(id), KEY = 'santa-game-2', wrap = G.wrap;
  const LOOK = { belly: .55, tall: 1, skin: 1, beard: 0, beardCol: 0, coat: 0 };
  const fresh = () => ({ v: 2, look: Object.assign({}, LOOK), step: 'look', woke: false, gave: 0, first: 0, sparks: 3, ready: 0, hand: 0, got: {}, poured: 0, done: {}, bites: {}, cookies: 0, carrots: 0, lift: 0, seen: {}, sky: -1, at: null, deer: null, trail: null, opts: { mouse: 1, vol: 1 } });
  const read = k => { try { const s = JSON.parse(localStorage.getItem(k)); return s && s.v === 2 ? Object.assign(fresh(), s) : null; } catch (e) { return null; } };
  let S = G.S = read(KEY) || fresh();
  const CAMP = { deer: [-4, -2.2, .9], santa: [-.4, 2.2, Math.PI], elf: [2.5, -.4, -1.9] };
  const T = G.stage, cam = T.cam, U = T.U; await fill(.45); const before = new Set(T.scene.children); G.makeLand(T); U.uFire.value.set(9e3, 0, 9e3);
  { /* inside a house the snow, sky and weather are put away (homes.js calls this) */ const out = T.scene.children.filter(o => !before.has(o) && !o.isLight), was = new Map(); let inn = false; G.land.indoors = on => { if (on === inn) return; inn = on; for (const o of out) if (on) { was.set(o, o.visible); o.visible = false; } else o.visible = was.get(o); }; }
  await fill(.6); const santa = G.makeSanta(S.look), deer = G.makeDeer(), elf = G.makeElf(0), figs = [santa, deer, elf]; let elf2 = null; T.scene.add(santa, deer, elf);
  const far = G.makeFarHomes(G.homes); T.scene.add(far.group);

  /* ---- time: scenes are written as steps that wait on game time ---- */
  let jobs = []; const tween = (s, f) => new Promise(r => jobs.push({ t: 0, s, f, r })), wait = s => tween(s);
  const runJobs = dt => { const j = jobs; jobs = []; for (const q of j) { q.t += dt; const u = clamp(q.t / q.s, 0, 1); if (q.f) q.f(u); if (u >= 1) q.r(); else jobs.push(q); } };
  const act = (f, n, o) => new Promise(r => f.act(n, Object.assign({ done: r }, o)));

  /* ---- keys and mouse ---- */
  const held = {}, hit = {}; let locked = false, paused = false, yaw = Math.PI, pitch = -.16; const codes = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', Space: 'space', KeyE: 'e', ShiftLeft: 'shift', ShiftRight: 'shift' };
  addEventListener('keydown', e => { const k = codes[e.code]; if (!k) return; if (k === 'space' || e.code.startsWith('Arrow')) e.preventDefault(); G.sound.start(); if (!held[k]) hit[k] = true; held[k] = true; }); addEventListener('keyup', e => { const k = codes[e.code]; if (k) held[k] = false; }); addEventListener('blur', () => { for (const k in held) held[k] = false; });
  const canvas = T.r.domElement; canvas.addEventListener('click', () => { G.sound.start(); if (!touch.on && S.step !== 'look' && !locked && canvas.requestPointerLock) { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } });
  document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && S.step !== 'look') pause(true); if (locked) pause(false); });
  addEventListener('mousemove', e => { if (touch.on || !locked && !(e.buttons & 1) || paused) return; const k = .0023 * S.opts.mouse; yaw = wrap(yaw - clamp(e.movementX, -300, 300) * k); pitch = clamp(pitch - clamp(e.movementY, -300, 300) * k, -1.25, 1.0); });

  /* ---- a phone: left thumb steers, right thumb looks, two buttons stand in for E and Space ---- */
  const touch = { on: T.phone, x: 0, y: 0, stick: null, look: null, lookT: 9 }, stickEl = $('stick'), btnE = $('btne'), btnS = $('btns');
  if (touch.on) {
    document.body.className = 'touch'; const lim = 52, off = () => { touch.stick = null; touch.x = touch.y = 0; stickEl.className = ''; };
    canvas.addEventListener('pointerdown', e => { G.sound.start(); if (paused || S.step === 'look') return; e.preventDefault(); if (e.clientX < innerWidth * .45 && !touch.stick) { touch.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px'; stickEl.firstChild.style.transform = ''; stickEl.className = 'on'; } else if (!touch.look) touch.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    addEventListener('pointermove', e => { const a = touch.stick, b = touch.look; if (a && e.pointerId === a.id) { let x = e.clientX - a.x, y = e.clientY - a.y; const l = Math.hypot(x, y); if (l > lim) { x *= lim / l; y *= lim / l; } touch.x = x / lim; touch.y = y / lim; stickEl.firstChild.style.transform = `translate(${x}px,${y}px)`; } if (b && e.pointerId === b.id) { const k = .0062 * S.opts.mouse; yaw = wrap(yaw - (e.clientX - b.x) * k); pitch = clamp(pitch - (e.clientY - b.y) * k, -1.25, 1.0); b.x = e.clientX; b.y = e.clientY; touch.lookT = 0; } });
    const up = e => { if (touch.stick && e.pointerId === touch.stick.id) off(); if (touch.look && e.pointerId === touch.look.id) touch.look = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', () => { off(); touch.look = null; });
    for (const [el, k] of [[btnE, 'e'], [btnS, 'space']]) { el.addEventListener('pointerdown', e => { e.preventDefault(); G.sound.start(); hit[k] = held[k] = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, () => { held[k] = false; }); }
    $('stop').addEventListener('click', () => pause(true)); document.addEventListener('contextmenu', e => e.preventDefault());
  }
  /* turn the stick into the same wishes the keys make */
  const thumb = (key, dt) => { if (!touch.on) return; touch.lookT += dt; const l = Math.hypot(touch.x, touch.y); if (l < .16) return; if (mode === 'ride') { key.side = Math.abs(touch.x) > .14 ? -touch.x : 0; key.w = touch.y < .45; key.s = touch.y > .6; if (key.s) key.side *= .6; } else { key.push = -touch.y || 1e-6; key.side = -touch.x || 1e-6; key.shift = l > .92; } };
  const follow = dt => { if (!touch.on || touch.lookT < .7 || touch.look) return; /* the view swings round behind you by itself */ const l = Math.hypot(touch.x, touch.y); if (mode === 'ride' && dee.v > 2) yaw = wrap(yaw + wrap(dee.yaw - yaw) * Math.min(1, dt * 2.6)); else if ((mode === 'foot' || mode === 'room') && l > .3) yaw = wrap(yaw - touch.x * dt * 1.5); };
  const buttons = list => { if (!touch.on) return; const e = list.find(q => q.key === 'e'), sp = list.find(q => q.key === 'space'), play = mode === 'foot' || mode === 'ride' || mode === 'room'; const a = play && e ? e.word : '', b = play ? sp ? sp.word : mode === 'ride' ? dee.mode === 'ground' ? canFly() ? 'fly' : 'leap' : '' : mode === 'foot' ? 'jump' : '' : ''; if (btnE.textContent !== a) btnE.textContent = a; if (btnS.textContent !== b) btnS.textContent = b; btnE.className = a ? 'on' : ''; btnS.className = b ? 'on' : ''; };

  const grab = () => { const p = touch.on ? document.documentElement.requestFullscreen && !document.fullscreenElement && document.documentElement.requestFullscreen({ navigationUI: 'hide' }) : canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); };

  /* ---- where everyone is ---- */
  const place = (f, x, z, y, r) => { f.position.set(x, y === undefined ? G.ground.h(x, z) : y, z); if (r !== undefined) f.rotation.y = r; };
  let man, dee, mode; /* mode: look, foot, ride, room, scene */
  const elfAt = { x: CAMP.elf[0], z: CAMP.elf[1], yaw: CAMP.elf[2], to: null, busy: false };
  const home = { now: null }, live = {}, bears = [], things = {}, given = {}; let sceneCam = null, eyeAt = V(), look = V(), shake = 0, inRoom = null, room = null;
  const doneN = () => G.countDone(), cap = () => S.got.post ? N.bag : 1, canFly = () => !!S.got.rack || S.lift > 0, waiting = () => S.got.table2 ? 8 : S.got.table ? 4 : 1;
  const bear = () => { const b = G.makeBear(); T.scene.add(b); return b; }; let carried = null;
  const setHand = () => { if (S.hand > 0 && !carried) { carried = bear(); santa.hold(carried); } if (!S.hand && carried) { santa.hold(null); if (carried.parent) carried.parent.remove(carried); carried = null; } if (santa.sack) santa.sack(S.got.post ? Math.max(0, S.hand - 1) / (N.bag - 1) : -1); };

  /* ---- lights that call you ---- */
  const shownFor = n => n < 1 ? 1 : n < 3 ? 3 : n < 5 ? 5 : n < 6 ? 6 : n < 9 ? 10 : n < 14 ? 14 : G.homes.length; let shown = 0;
  const showLights = loud => { const n = shownFor(doneN()); for (let i = shown; i < n; i++) { G.land.lights.show(G.homes[i].id, true); } if (loud && n > shown) for (let i = 0; i < Math.min(3, n - shown); i++) setTimeout(() => G.sound.play('light'), 300 + i * 420); shown = n; };

  /* ---- words on the screen ---- */
  const tip = $('tip'), purse = $('purse'), sky = $('sky'); let purseT = 0, tipFor = '', tipT = 0, skyT = 0; const showPurse = s => { purseT = Math.max(purseT, s || 3); purse.lastChild.textContent = S.sparks; };
  const scr = V(), toScreen = p => { scr.copy(p).project(cam); return scr.z < 1 && Math.abs(scr.x) < .98 && Math.abs(scr.y) < .98 ? [(scr.x + 1) / 2 * innerWidth, (1 - scr.y) / 2 * innerHeight] : null; };
  const tipKey = a => a.key + a.word;
  const drawTip = (a, dt) => { if (!a) { tip.className = ''; tipFor = ''; return; } const k = tipKey(a); if (k !== tipFor) { tipFor = k; tipT = 0; } tipT += dt; const known = (S.seen[k] || 0) >= 3; const q = (!known || tipT > 3) && toScreen(a.at); if (!q) { tip.className = ''; return; } tip.firstChild.textContent = touch.on ? '' : a.key === 'e' ? 'E' : a.key === 'space' ? 'Space' : a.key.toUpperCase(); tip.lastChild.textContent = a.word; tip.className = 'on'; tip.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-100%)`; };
  const learn = a => { S.seen[tipKey(a)] = (S.seen[tipKey(a)] || 0) + 1; };

  /* ---- sparks of cheer flying about ---- */
  const SP = [], sparkM = () => { const m = G.makeThing('spark'); m.visible = false; T.scene.add(m); return m; }; for (let i = 0; i < 14; i++) SP.push({ m: sparkM(), on: false });
  const fly = (from, to, s, high, end) => { const p = SP.find(q => !q.on); if (!p) { if (end) end(); return; } p.on = true; p.m.visible = true; const a = from.clone(), k = Math.random() * 6; tween(s, u => { const b = to(); const e = u * u * (3 - 2 * u); p.m.position.set(lerp(a.x, b.x, e) + Math.sin(k + u * 5) * .3 * (1 - u) * u * 4, lerp(a.y, b.y, e) + Math.sin(u * Math.PI) * high, lerp(a.z, b.z, e) + Math.cos(k + u * 5) * .3 * (1 - u) * u * 4); if (p.m.pose) p.m.pose(T.time + k); }).then(() => { p.on = false; p.m.visible = false; if (end) end(); }); };
  const chest = () => santa.localToWorld(V(0, 1.1, .3));
  const pay = async (from, n) => { for (let i = 0; i < n; i++) { fly(from, chest, .8, 1.2, () => { S.sparks++; G.sound.play('spark', i); showPurse(4); }); await wait(.13); } };

  /* ---- homes near you are built whole; the rest are one cheap mesh ---- */
  let buildT = 0; const w3 = (H, p) => H.group.localToWorld(V(p.x, p.y, p.z));
  const nearHomes = (p, dt) => { buildT -= dt; if (buildT > 0) return; buildT = .1; let b = null, bd = 75; for (const h of G.homes) { const q = Math.hypot(h.x - p.x, h.z - p.z), L = live[h.id]; if (!L && q < bd) { b = h; bd = q; } else if (L && q > 110 && L !== inRoom) { T.scene.remove(L.group); G.solids.splice(G.solids.indexOf(L.solid), 1); L.dispose(); delete live[h.id]; far.hide(h.id, false); } } if (b) build(b); };
  const build = h => { const L = live[h.id] = G.makeHome(h); L.home = h; T.scene.add(L.group); G.solids.push(L.solid); if (L.solid.roofY === undefined) L.solid.roofY = G.ground.pad(h) + 4; L.setDone(G.isDone(h.id), true); if (L.lightTree) L.lightTree(G.isDone(h.id) ? 1 : 0); L.cookie(S.bites[h.id] || 0); far.hide(h.id, true); if (G.isDone(h.id)) giftIn(L); return L; };
  const giftIn = L => { const b = G.makeBear(), g = L.at.gift; b.position.set(g.x, g.y, g.z); b.rotation.y = g.yaw || 0; (L.room || L.group).add(b); L.bear = b; };

  /* ---- down the chimney and back ---- */
  const goIn = async L => {
    const from = mode === 'ride' ? santa.getWorldPosition(V()) : santa.position.clone(), top = w3(L, L.at.chimney), h = L.home, n = Object.keys(S.bites).length, full = doneN() < 3; if (mode === 'ride') { T.scene.attach(santa); dee.v = 0; deer.act('stand'); } mode = 'scene'; inRoom = L; santa.rotation.set(0, santa.rotation.y, 0);
    const r0 = santa.rotation.y; sceneCam = { d: 4.6, up: 1.5, at: V(), k: 9 }; santa.act('leap', {}); G.sound.play('leap'); const inn = top.clone(); inn.y -= .75;
    await tween(.42, u => { santa.position.lerpVectors(from, inn, u); santa.position.y += Math.sin(u * Math.PI) * 1.1; }); shake = .12; G.sound.play('bump'); G.land.puff(top.x, top.y, top.z, .5, 1); santa.act('stuck');
    const y1 = inn.y; if (full) { for (let i = 0; i < 2; i++) { await wait(.42); G.sound.play('squeak'); await tween(.12, u => { santa.position.y = y1 - .06 * (i + 1) * u; }); } } await wait(full ? .3 : .16);
    const hearth = w3(L, L.at.hearth), y0 = santa.position.y; santa.act('fall'); G.sound.play('fall'); let swapped = false; const toRoom = L.group.rotation.y + Math.atan2(-L.at.hearth.x, -L.at.hearth.z);
    sceneCam.fall = true; await tween(.7, u => { const e = u * u; if (u < .45) { santa.position.set(top.x, lerp(y0, y0 - 3, u / .45 * u / .45), top.z); } else { if (!swapped) { swapped = true; L.inside(true); yaw = wrap(toRoom + Math.PI); pitch = -.12; sceneCam = { d: 3, up: 1.1, snap: true, fix: true }; santa.rotation.y = toRoom; } const q = (u - .45) / .55; santa.position.set(hearth.x, hearth.y + (1 - q * q) * 2.2, hearth.z); } });
    santa.position.copy(hearth); G.sound.play('thud'); shake = .25; if (L.soot) L.soot(); man = G.newWalker(hearth.x, hearth.z, toRoom); man.y = hearth.y; room = Object.assign({ floor: hearth.y, home: { x: L.group.position.x, z: L.group.position.z, yaw: L.group.rotation.y }, blocks: L.at.blocks || [] }, L.at.walls);
    const up = act(santa, 'thud'); await wait(full ? 1.0 : .45); const y2 = yaw; await tween(.7, u => { const e = u * u * (3 - 2 * u); yaw = wrap(y2 + Math.PI * e); }); if (full) await Promise.race([up, wait(1.2)]); santa.act('tiptoe', { speed: 0 }); sceneCam = null; mode = 'room';
  };
  const goUp = async L => {
    mode = 'scene'; const h = w3(L, L.at.hearth), top = w3(L, L.at.chimney), a = santa.position.clone(); santa.act('leap', {}); await tween(.25, u => santa.position.lerpVectors(a, h, u)); G.sound.play('up'); santa.act('fall', { up: true }); sceneCam = { d: 3, up: 1, k: 6 };
    await tween(.28, u => { santa.position.y = h.y + u * u * 2.6; }); L.inside(false); room = null; inRoom = null; const onRoof = dee.on === L.solid && Math.hypot(dee.x - top.x, dee.z - top.z) < 11; yaw = onRoof ? dee.yaw : yaw; pitch = -.3; sceneCam = { d: 5.5, up: 1.6, snap: true };
    G.land.puff(top.x, top.y + .3, top.z, .7, 2.5); shake = .1; const to = V(); let land = null; if (onRoof) { deer.saddle.getWorldPosition(to); to.y -= .55; } else { for (const [x, z] of [[-1.5, 0], [1.5, 0], [0, 1.5], [0, -1.5]]) { const [X, Z] = G.toWorld(L.solid, L.at.chimney.x + x, L.at.chimney.z + z), s = G.surface(X, Z, 1e4, 0); if (s.solid) { land = V(X, s.h, Z); break; } } if (!land) land = V(top.x + 4, G.ground.h(top.x + 4, top.z), top.z); to.copy(land); }
    const s = top.clone(); s.y -= .6; await tween(.62, u => { santa.position.lerpVectors(s, to, ss(0, 1, u)); santa.position.y += Math.sin(u * Math.PI) * 2.0; }); sceneCam = null;
    if (onRoof) seat(); else { man = G.newWalker(to.x, to.z, yaw); man.y = to.y; man.on = L.solid; santa.act('stand'); mode = 'foot'; } G.sound.play('land', .5); showLights(true); save();
  };
  const leave = async L => { mode = 'scene'; const g = L.at.gift, p = w3(L, g), t = w3(L, L.at.tree); const d0 = Math.atan2(p.x - santa.position.x, p.z - santa.position.z), r = santa.rotation.y; tween(.2, u => { santa.rotation.y = r + wrap(d0 - r) * u; }); man.yaw = d0; await act(santa, 'setDown'); S.hand--; setHand(); G.sound.play('take'); giftIn(L); G.markDone(L.home.id, { toy: 'bear', by: 'santa', way: 'chimney' }); G.land.lights.done(L.home.id, true); far.done(L.home.id, true);
    await wait(.3); G.sound.play('tree'); let lit = -1; tween(1.9, u => { L.lightTree(u); const k = Math.floor(u * 9); if (k !== lit) { lit = k; G.sound.play('bulb', k); } }).then(() => {}); wait(.9).then(() => L.setDone(true)); mode = 'room'; santa.act('tiptoe', { speed: 0 }); await wait(1.0); t.y += 1.3; pay(t, N.pay.bear); save(); };
  const bite = async L => { mode = 'scene'; const id = L.home.id; S.bites[id] = (S.bites[id] || 0) + 1; G.sound.play('bite'); L.cookie(S.bites[id]); await Promise.race([act(santa, 'bite', { thing: 'cookie' }), wait(.8)]); if (S.bites[id] === 3) S.cookies++; mode = 'room'; santa.act('tiptoe', { speed: 0 }); };

  /* ---- on and off the reindeer ---- */
  const seat = () => { deer.saddle.add(santa); santa.position.set(0, 0, 0); santa.rotation.set(0, 0, 0); santa.act('ride'); mode = 'ride'; dee.stun = 0; };
  const mount = async () => { mode = 'scene'; const a = santa.position.clone(), b = V(), r = santa.rotation.y; santa.act('mount'); G.sound.play('take'); await tween(.38, u => { deer.saddle.getWorldPosition(b); santa.position.lerpVectors(a, b, u); santa.position.y += Math.sin(u * Math.PI) * .7 - .5 * (1 - u) * u; santa.rotation.y = r + wrap(dee.yaw - r) * u; }); seat(); G.sound.play('bell'); };
  const getOff = async () => { mode = 'scene'; T.scene.attach(santa); const a = santa.position.clone(), sx = Math.cos(dee.yaw), sz = -Math.sin(dee.yaw); let x = dee.x + sx * 1.15, z = dee.z + sz * 1.15, s = G.surface(x, z, dee.y, 1); if (Math.abs(s.h - dee.y) > 1) { x = dee.x - sx * 1.15; z = dee.z - sz * 1.15; s = G.surface(x, z, dee.y, 1); } const to = V(x, s.h, z), on = s.solid; santa.act('dismount'); santa.rotation.set(0, dee.yaw, 0); await tween(.34, u => { santa.position.lerpVectors(a, to, u); santa.position.y += Math.sin(u * Math.PI) * .4; }); man = G.newWalker(x, z, dee.yaw); man.y = to.y; man.on = on; mode = 'foot'; santa.act('stand'); G.sound.play('step'); };

  /* ---- the camp ---- */
  let elfT = 0, elf2T = 0, stitch = 0; const elfDo = (n, o) => { if (elfAt.doing !== n) { elfAt.doing = n; elf.act(n, o); } };
  const bearSpot = i => S.got.table2 && i >= 4 ? [things.table2, [-.3 + (i - 4) * .2, .512, .02]] : [things.table, [-.3 + i * .2, .512, .02]];
  const layBears = () => { while (bears.length < S.ready) bears.push(bear()); while (bears.length > S.ready) { const b = bears.pop(); if (b.parent) b.parent.remove(b); } if (!S.got.table) { elf.hold && elf.hold(bears[0] || null); return; } if (elf.hold) elf.hold(null); bears.forEach((b, i) => { const [t, p] = bearSpot(i); (t || things.table).add(b); b.position.set(...p); b.rotation.set(0, (i * 1.7) % .8 - .4, 0); }); };
  const nextBuy = () => { for (const b of N.buys) if (!S.got[b.id]) return doneN() >= b.after ? b : null; return null; }; let outline = null, drawing = false, pourT = 0;
  const elfGo = async (x, z) => { const a = [elfAt.x, elfAt.z], q = Math.hypot(x - a[0], z - a[1]); if (q > .05) { elfAt.yaw = Math.atan2(x - a[0], z - a[1]); elfAt.doing = ''; elf.act('walk', { speed: 1.6 }); await tween(q / 1.6, u => { elfAt.x = lerp(a[0], x, u); elfAt.z = lerp(a[1], z, u); }); } };
  const post = () => S.got.table ? [N.buys[0].x, N.buys[0].z - .52, 0] : CAMP.elf;
  const drawNext = async b => { drawing = true; elfAt.busy = true; const [hx, hz, hr] = post(); await elfGo(b.x, b.z + 1.15); elfAt.yaw = Math.PI; elfAt.doing = ''; elf.act('scratch'); for (let i = 0; i < 4; i++) { G.sound.play('scratch'); await wait(.4); } outline = b; G.land.outline(b.id, b.x, b.z, 2.2, 1.7, b.price); G.land.outlineFill(b.id, S.poured / b.price); await elfGo(hx, hz); elfAt.yaw = hr; elfAt.doing = ''; elfAt.busy = false; drawing = false; };
  const raise = (id, quick) => { const b = N.buys.find(q => q.id === id), t = things[id] = G.makeThing(id); t.position.set(b.x, G.ground.h(b.x, b.z), b.z); T.scene.add(t); if (quick) { t.grow(1); return; } t.grow(0); tween(.9, u => t.grow(u)); };
  const settle = id => { if (id === 'table') { [elfAt.x, elfAt.z, elfAt.yaw] = post(); elfAt.doing = ''; } if (id === 'table2') { const b = N.buys[3]; elf2 = G.makeElf(1); figs.push(elf2); T.scene.add(elf2); place(elf2, b.x, b.z - .52, undefined, 0); elf2.act('work'); } if (id === 'post') setHand(); layBears(); };
  const bought = async b => { S.got[b.id] = 1; S.poured = 0; outline = null; G.land.outlineGone(b.id); G.sound.play('burst'); shake = .3; G.land.puff(b.x, G.ground.h(b.x, b.z), b.z, 2.2, 5); const dx = man.x - b.x, dz = man.z - b.z, q = Math.hypot(dx, dz) || 1; man.vx = dx / q * 5; man.vz = dz / q * 5 + .5; man.vy = 2.5; man.air = true; raise(b.id); settle(b.id); elfAt.doing = ''; elfAt.busy = true; elf.act('cheer'); save(); await wait(1.6); elfAt.busy = false; };
  const camp = (dt, near) => {
    if (!S.gave) return; const full = S.ready >= waiting();
    if (S.first) { elfT += dt / (S.got.table ? N.bearSecs.table : S.first === 1 ? 15 : N.bearSecs.bare); if (full) elfT = 0; if (elfT >= 1) { elfT = 0; S.ready++; if (S.first === 1) S.first = 2; layBears(); if (near) G.sound.play('take'); } if (S.got.table2) { elf2T += dt / N.bearSecs.table; if (S.ready >= waiting()) elf2T = 0; if (elf2T >= 1) { elf2T = 0; S.ready++; layBears(); } } }
    if (near && (stitch -= dt) < 0 && S.ready < waiting()) { stitch = .5 + Math.random() * .5; G.sound.play('stitch'); }
    if (!elfAt.busy) { if (S.got.table) elfDo(S.ready >= waiting() ? 'wave' : 'work'); else elfDo(S.ready ? 'give' : 'workGround'); }
    const b = nextBuy(); if (b && !outline && !drawing && near && !elfAt.busy) drawNext(b);
  };

  /* ---- what you can do right now: the nearest thing wins ---- */
  const choices = () => {
    const L = [], add = (key, word, at, r, run, hold) => { const p = mode === 'ride' ? V(dee.x, dee.y, dee.z) : santa.position; const q = Math.hypot(at.x - p.x, at.z - p.z); if (q < r) L.push({ key, word, at, q, run, hold }); };
    if (mode === 'foot') {
      const dp = V(dee.x, dee.y + 1.9, dee.z); if (!S.woke) add('e', 'wake', dp, 2.4, wake); else if (Math.abs(dee.y - man.y) < 2) { if (S.carrots && !S.got.rack) add('e', 'carrot', dp, 2.6, feed); else add('e', 'ride', dp, 2.6, mount); }
      const ep = V(elfAt.x, elf.position.y + 1.35, elfAt.z); if (!S.gave && S.woke) add('e', 'give cheer', ep, 2.1, giveFirst); else if (S.ready && S.hand < cap() && !(elfAt.busy && !S.got.table)) add('e', 'take', S.got.table ? V(things.table.position.x, things.table.position.y + 1.1, things.table.position.z) : ep, 2.4, take); if (S.got.table2 && S.ready > 4 && S.hand < cap()) add('e', 'take', V(things.table2.position.x, things.table2.position.y + 1.1, things.table2.position.z), 2, take);
      if (outline && S.sparks) add('e', 'pour', V(outline.x, G.ground.h(outline.x, outline.z) + .5, outline.z), 1.5, null, true);
    }
    if (mode === 'foot' && man.on || mode === 'ride' && dee.on && dee.v < 3.5) { const h = mode === 'ride' ? dee.on : man.on, l = Object.values(live).find(q => q.solid === h), i = l && l.home.id; /* nothing left inside: Space takes off instead */ if (l && (!G.isDone(i) || (S.bites[i] || 0) < 3 || l.home.carrot && !S.got.rack && !S.carrots && !S.lift)) { const c = w3(l, l.at.chimney); c.y += .7; add('space', 'down', c, mode === 'ride' ? 6 : 2, () => goIn(l)); } }
    if (mode === 'ride' && dee.mode === 'ground' && dee.v < 3 && S.carrots && !S.got.rack && !S.lift) L.push({ key: 'e', word: 'carrot', at: V(dee.x + Math.sin(dee.yaw), dee.y + 2.3, dee.z + Math.cos(dee.yaw)), q: 1, run: feed });
    if (mode === 'ride' && dee.mode === 'ground' && dee.v < 2.5 && !L.length) L.push({ key: 'e', word: 'get off', at: V(dee.x, dee.y + 2.9, dee.z), q: 9, run: getOff, quiet: Math.hypot(dee.x, dee.z) > 25 && !dee.on });
    if (mode === 'room') { const l = inRoom, id = l.home.id; if (S.hand && !G.isDone(id)) { add('e', 'leave it', V().copy(w3(l, l.at.gift)).add(V(0, .7, 0)), 1.6, () => leave(l)); if (L.length) L[L.length - 1].q -= 2; } /* the present comes before the cookie */ if ((S.bites[id] || 0) < 3) add('e', 'eat', V().copy(w3(l, l.at.plate)).add(V(0, .35, 0)), 1.35, () => bite(l)); if (l.home.carrot && !S.carrots && !S.lift && !S.got.rack) add('e', 'carrot', V().copy(w3(l, l.at.carrot || l.at.plate)).add(V(0, .35, 0)), 1.5, () => { S.carrots = 1; l.carrot(false); G.sound.play('take'); }); add('space', 'up', V().copy(w3(l, l.at.hearth)).add(V(0, 1.5, 0)), 1.5, () => goUp(l)); }
    return L.sort((a, b) => a.q - b.q);
  };
  const sideView = at => { const a = Math.atan2(at.x - santa.position.x, at.z - santa.position.z), y = yaw, t = [a + .95, a - .95].sort((p, q) => Math.abs(wrap(p - y)) - Math.abs(wrap(q - y)))[0], p0 = pitch; tween(.8, u => { const e = ss(0, 1, u); yaw = wrap(y + wrap(t - y) * e); pitch = lerp(p0, -.2, e); }); };
  const wake = async () => { S.woke = true; mode = 'scene'; sideView(dee); santa.act('shoo'); G.sound.play('snort'); G.land.puff(dee.x, dee.y + .3, dee.z, 1.4, 2.5); await wait(.35); mode = 'foot'; santa.act('stand'); await act(deer, 'rise'); G.sound.play('bell'); deer.act('stand'); save(); };
  const giveFirst = async () => { S.gave = 1; mode = 'scene'; sideView(elfAt); elfAt.busy = true; elf.act('stir'); santa.act('pour'); for (let i = 0; i < 3; i++) { S.sparks--; showPurse(3); G.sound.play('pour', i); fly(chest(), () => V(elfAt.x, elf.position.y + .7, elfAt.z), .7, .5); await wait(.35); } await wait(.6); mode = 'foot'; santa.act('stand'); S.first = 1; elfAt.busy = false; save(); };
  const take = async () => { const k = Math.min(S.ready, cap() - S.hand), one = !S.got.table; S.ready -= k; layBears(); for (let i = 0; i < k; i++) { S.hand++; setHand(); G.sound.play('take'); await wait(.14); } if (one && !doneN()) { elfAt.busy = true; const h = G.homes[0]; elfAt.doing = ''; elf.act('point', { yaw: Math.atan2(h.x - elfAt.x, h.z - elfAt.z) }); await wait(3); elfAt.busy = false; } save(); };
  const feed = async () => { const was = mode; S.carrots = 0; S.lift = N.ride.carrotSecs; deer.act('eat'); G.sound.play('bite'); mode = 'scene'; dee.v = 0; await wait(.8); mode = was; G.sound.play('bell'); deer.act('stand'); gait = 'stand'; if (deer.glow) deer.glow(1); };

  /* ---- each step of play ---- */
  let trailD = 0, bellT = 0, gait = '', wgait = ''; const gaitDo = (n, o) => { if (gait !== n) { gait = n; deer.act(n, o); } }, walkDo = n => { if (wgait !== n) { wgait = n; santa.act(n); } };
  const mark = (x, z, r, k, y) => { const g = G.ground.h(x, z); if (Math.abs(g - y) < .6 && G.ground.kind(x, z) === 'snow') G.land.print(x, z, r, k); };
  santa.foot = (s, x, z, r) => { if (mode === 'room') return G.sound.play('stepIn'); if (mode !== 'foot' || man.air) return; if (man.on) return G.sound.play('stepRoof'); mark(x, z, r, 'boot', man.y); G.sound.play('step', .8); if (G.land.trod(x, z) < .5) G.land.puff(x, man.y, z, .16, .6); };
  deer.foot = (s, x, z, r) => { if (dee.mode !== 'ground') return; if (dee.on) return G.sound.play('stepRoof'); mark(x, z, r, 'hoof', dee.y); G.sound.play('hoof', clamp(dee.v / 12, .3, 1)); if (dee.v > 6) G.land.puff(x, dee.y, z, .12 + dee.v * .022, 1 + dee.v * .12); };
  const deerTold = ev => { for (const { n, k } of ev) {
    const p = [dee.x, dee.y, dee.z]; if (n === 'leap') { deer.act('leap'); gait = 'leap'; G.sound.play('leap'); G.sound.play('snort'); G.land.puff(...p, .8, 3); } if (n === 'hop') { deer.act('leap'); gait = 'leap'; }
    if (n === 'land') { G.sound.play('land', clamp(k / 5, .3, 1)); shake = Math.min(.2, k * .035); G.land.puff(...p, .5 + k * .12, 1.5 + k * .3); gait = ''; } if (n === 'splay') { deer.act('splay'); gait = 'splay'; G.sound.play('skid'); G.sound.play('land', 1); shake = .3; G.land.puff(...p, 1.6, 4); mark(p[0], p[2], dee.yaw, 'skid', p[1]); }
    if (n === 'flop') { deer.act('splay'); gait = 'splay'; G.sound.play('flop'); shake = .25; G.land.puff(...p, 1.5, 2.5); mark(p[0], p[2], dee.yaw, 'belly', p[1]); } if (n === 'wipe') tumble(); if (n === 'balk') { deer.act('splay'); gait = 'splay'; G.sound.play('skid'); G.sound.play('snort'); shake = .15; }
    if (n === 'bump') { G.sound.play('bump'); shake = .18; } if (n === 'roof') { const L = Object.values(live).find(q => q.solid === dee.on); if (L && L.snowSlide && k > .5) { L.snowSlide(); G.sound.play('slab'); } } if (n === 'fly') { gaitDo('fly'); G.sound.play('bell', 2); } if (n === 'splash') { G.sound.play('splash'); G.land.puff(...p, 2.4, 6); } if (n === 'sinks') { G.sound.play('snort'); if (deer.glow) deer.glow(0); } } };
  const tumble = async () => { mode = 'scene'; shake = .55; G.sound.play('wipe'); deer.act('splay'); gait = 'splay'; G.land.puff(dee.x, dee.y, dee.z, 2.6, 6); T.scene.attach(santa); const a = santa.position.clone(), x = dee.x + Math.sin(dee.yaw) * 4, z = dee.z + Math.cos(dee.yaw) * 4, s = G.surface(x, z, dee.y + 3, .5), b = V(x, s.h, z), on = s.solid; santa.rotation.set(0, dee.yaw, 0); santa.act('facedown'); await tween(.4, u => { santa.position.lerpVectors(a, b, u); santa.position.y += Math.sin(u * Math.PI) * 1.2; }); G.sound.play('flop'); G.land.puff(b.x, b.y, b.z, 1.5, 3); if (!on) G.land.print(b.x, b.z, dee.yaw, 'belly'); dee.v = 0; await wait(.35); man = G.newWalker(b.x, b.z, dee.yaw); man.y = b.y; man.on = on; await Promise.race([act(santa, 'getUp'), wait(.5)]); G.sound.play('hmph'); mode = 'foot'; wgait = ''; };
  const step = dt => {
    const key = { w: held.w, s: held.s, a: held.a, d: held.d, shift: held.shift, space: hit.space, yaw, pitch, canFly: canFly() }; thumb(key, dt); follow(dt);
    const list = mode === 'foot' || mode === 'ride' || mode === 'room' ? choices() : [], e = list.find(q => q.key === 'e'), sp = list.find(q => q.key === 'space'); if (sp && hit.space) { key.space = false; learn(sp); sp.run(); } else if (e && hit.e && e.run) { learn(e); e.run(); } else if (hit.e && mode === 'ride' && dee.v > 2.5) { /* E while moving slows first */ }
    buttons(list); const now = list.find(q => !q.quiet && (q.key === 'e' || q.key === 'space')) || teach(); step.tip = now;
    if (e && e.hold && held.e && S.sparks && outline) { if ((pourT -= dt) < 0) { pourT = .11; S.sparks--; S.poured++; const b = outline; showPurse(4); G.sound.play('pour', S.poured); fly(chest(), () => V(b.x, G.ground.h(b.x, b.z) + .05, b.z), .4, .5, () => { if (outline === b) G.land.outlineFill(b.id, S.poured / b.price); }); if (wgait !== 'pour') { wgait = 'pour'; santa.act('pour'); } if (S.poured >= b.price) { outline = null; drawing = true; S.seen[tipKey(e)] = 3; wait(.45).then(() => { drawing = false; bought(b); }); } } key.w = key.a = key.s = key.d = key.side = key.push = 0; }
    if (mode === 'ride') {
      const ev = G.stepDeer(dee, key, dt); if (S.lift > 0 && !S.got.rack && dee.mode === 'fly') S.lift = Math.max(0, S.lift - dt); place(deer, dee.x, dee.z, dee.y); deer.rotation.set(0, dee.yaw, 0); deerTold(ev);
      if (mode === 'ride') { if (dee.mode === 'ground' && dee.stun <= 0) gaitDo(Math.abs(dee.v) > 5.5 ? 'gallop' : Math.abs(dee.v) > .15 ? 'walk' : 'stand', { speed: dee.v }); if (dee.mode === 'fly') gaitDo(key.s ? 'flare' : 'fly'); if (dee.mode === 'swim') gaitDo('walk'); santa.drive({ speed: dee.v, turn: dee.turn, lean: dee.bank, climb: dee.climb, lookYaw: wrap(yaw - dee.yaw), lookPitch: pitch }); }
      if (dee.mode === 'ground' && !dee.on) { trailD += Math.abs(dee.v) * dt; if (trailD > .5) { trailD = 0; G.land.trail(dee.x, dee.z, dee.yaw); } } if ((bellT -= dt * (1 + dee.v * .3)) < 0) { bellT = 1.2; if (dee.v > 2) G.sound.play('bell'); }
    } else { /* the reindeer waits, and plods after you over open ground when you walk far */
      if (S.woke && mode === 'foot' && !dee.on && dee.mode === 'ground' && !man.on) { const q = Math.hypot(man.x - dee.x, man.z - dee.z); if (q > 60) dee.follow = true; if (q < 7) dee.follow = false; const ev = G.stepDeer(dee, { w: dee.follow && dee.v < 6, yaw: Math.atan2(man.x - dee.x, man.z - dee.z) }, dt); deerTold(ev); place(deer, dee.x, dee.z, dee.y, dee.yaw); if (dee.stun <= 0) gaitDo(dee.v > .2 ? 'walk' : 'stand', { speed: dee.v }); }
      else if (dee.mode !== 'ground' || dee.v) { const ev = G.stepDeer(dee, { yaw: dee.yaw }, dt); for (const q of ev) if (q.n === 'wipe') q.n = 'splay'; deerTold(ev); place(deer, dee.x, dee.z, dee.y, dee.yaw); }
      if (gait === 'splay' && dee.stun <= 0 && dee.mode === 'ground') gaitDo('stand');
    }
    deer.drive({ speed: dee.v, turn: dee.turn, lean: dee.bank, climb: dee.climb, lookYaw: mode === 'ride' ? wrap(yaw - dee.yaw) : 0, lookPitch: mode === 'ride' ? pitch : 0 });
    if (mode === 'foot' || mode === 'room') {
      const ev = G.stepWalker(man, key, dt, mode === 'room' ? room : null); place(santa, man.x, man.z, man.y, man.yaw); for (const q of ev) { if (q.n === 'jump') { G.sound.play('hmph'); wgait = 'leap'; santa.act('leap', {}); } if (q.n === 'land') { G.sound.play('land', clamp(q.k / 8, .15, .7)); wgait = ''; } if (q.n === 'flat') { G.sound.play('flop'); santa.act('facedown'); wgait = 'flat'; shake = .3; G.land.puff(man.x, man.y, man.z, 1.4, 3); if (!man.on) G.land.print(man.x, man.z, man.yaw, 'belly'); wait(.6).then(() => santa.act('getUp')); } }
      if (man.stun <= 0 && !man.air && !(wgait === 'pour' && held.e)) walkDo(mode === 'room' ? 'tiptoe' : man.v > .15 ? 'walk' : 'stand'); santa.drive({ speed: man.v, turn: 0, lean: 0, climb: 0, lookYaw: clamp(wrap(yaw - man.yaw), -1, 1), lookPitch: pitch }); if (!S.gave || elfAt.busy) {} } else if (mode === 'scene') { wgait = ''; }
    /* rising through the cloud */
    if (mode === 'ride') { const u = ss(N.ride.cloud - 5, N.ride.cloud + 45, dee.y); if (u !== step.u) { step.u = u; G.land.billion(u); } if (u > .35 && S.sky !== doneN()) { S.sky = doneN(); sky.textContent = doneN().toLocaleString('en-AU') + ' of 1,000,000,000'; skyT = 9; G.sound.play('sky'); } }
    const p = who(); nearHomes(p, dt); camp(dt, Math.hypot(p.x, p.z) < 16 && mode !== 'room'); for (const id in live) live[id].pose(T.time, cam);
    place(elf, elfAt.x, elfAt.z, undefined, elfAt.yaw); if (drawing || elfAt.busy) {} hit.space = hit.e = false;
  };
  const who = () => mode === 'ride' ? dee : santa.parent === T.scene ? santa.position : dee;
  /* the few keys nobody could guess, shown by the reindeer's head until used */
  const teach = () => { if (mode !== 'ride') return null; const at = V(dee.x + Math.sin(dee.yaw) * .6, dee.y + 3, dee.z + Math.cos(dee.yaw) * .6); if (!S.seen.wgo) { if (dee.v > 6) S.seen.wgo = 1; else return { key: 'w', word: touch.on ? 'left thumb' : 'go', at }; } if (!S.seen.leapt) { if (dee.mode !== 'ground' && dee.v > 8) { S.seen.leapt = 1; return null; } const c = G.MAP.crack; if (dee.v > 9 && dee.z > c.z && dee.z < c.z + 40) return { key: 'space', word: 'leap', at }; } if (canFly() && !S.seen.flown) { if (dee.mode === 'fly') S.seen.flown = 1; else if (dee.v > 9) return { key: 'space', word: 'fly', at }; } return null; };

  /* ---- the camera ---- */
  const piv = V(), want = V(), dir = V(); let dist = 5, high = 1.6, fov = 55, snap = true, sideways = 0;
  const camera = dt => {
    const c = sceneCam, riding = mode === 'ride', sp = riding ? dee.v : 0; let d = riding ? 6.2 + sp * .07 : mode === 'room' ? 2.9 : 4.3, h = riding ? 1.35 : 1.45, tau = riding ? .11 : .07; if (c) { d = c.d; h = c.up; tau = .1; }
    if (riding) d += 7 * (step.u || 0); if (riding) want.set(dee.x, dee.y + h + .6, dee.z); else { santa.getWorldPosition(want); want.y += h; }
    if (snap || c && c.snap) { piv.copy(want); dist = d; if (c) c.snap = false; snap = false; } if (c && c.fix) { want.y = Math.min(want.y, room ? room.floor + h : piv.y); piv.y = lerp(piv.y, want.y, 1 - Math.exp(-dt / .08)); piv.x = want.x; piv.z = want.z; } else { piv.x = lerp(piv.x, want.x, 1 - Math.exp(-dt / tau)); piv.z = lerp(piv.z, want.z, 1 - Math.exp(-dt / tau)); piv.y = lerp(piv.y, want.y, 1 - Math.exp(-dt / (tau + .05))); }
    dist = lerp(dist, d, 1 - Math.exp(-dt / .25)); fov = lerp(fov, (cam.aspect < 1 ? 72 : 55) + clamp((sp - 5) / 17, 0, 1) * 13, 1 - Math.exp(-dt / .3)); const cp = Math.cos(pitch); dir.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
    cam.position.copy(piv).addScaledVector(dir, -dist); if (room) { cam.position.y = Math.max(cam.position.y, room.floor + .35); } else { const s = G.surface(cam.position.x, cam.position.z, 1e5, 0); cam.position.y = Math.max(cam.position.y, s.h + .45); }
    sideways = lerp(sideways, c && !c.side ? 0 : riding ? .35 : mode === 'room' ? .75 : .95, 1 - Math.exp(-dt / .3)); const rx = -Math.cos(yaw) * sideways, rz = Math.sin(yaw) * sideways; if (!room) { cam.position.x += rx; cam.position.z += rz; }
    look.copy(piv).addScaledVector(dir, riding ? 6 : 3); look.x += rx; look.z += rz; look.y += riding ? .5 : .15; shake *= Math.pow(.0015, dt); if (shake > .004) { const t = T.time * 47; cam.position.x += Math.sin(t) * shake * .3; cam.position.y += Math.sin(t * 1.3 + 1) * shake * .4; } cam.up.set(0, 1, 0); cam.lookAt(look); if (riding && dee.mode === 'fly') cam.rotateZ(-dee.bank * .22); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  };

  /* ---- choosing how he looks, sat in the snow ---- */
  const ROWS = [['Belly', 'belly', [.15, .55, 1]], ['Height', 'tall', [.92, 1, 1.08]], ['Skin', 'skin', [0, 1, 2, 3, 4, 5]], ['Beard', 'beard', [0, 1, 2, 3]], ['Hair', 'beardCol', [0, 1, 2, 3]], ['Coat', 'coat', [0, 1, 2, 3, 4, 5]]];
  const looks = $('looks'); for (const [name, k, list] of ROWS) { const row = document.createElement('div'); row.innerHTML = `<button aria-label="${name} back">‹</button><span>${name}</span><button aria-label="${name} next">›</button>`; const turn = s => { const i = list.indexOf(S.look[k]); S.look[k] = list[(Math.max(0, i) + s + list.length) % list.length]; santa.look(S.look); G.sound.start(); G.sound.play('take'); }; row.children[0].onclick = () => turn(-1); row.children[2].onclick = () => turn(1); looks.insertBefore(row, $('standup')); }
  const opening = async () => { mode = 'look'; santa.act('buried'); man.yaw = santa.rotation.y = -.75; yaw = wrap(-.75 + Math.PI + .3); pitch = -.05; snap = true; sceneCam = { d: 7, up: 1.0, snap: true }; await wait(1.6); G.sound.play('slab'); G.land.puff(santa.position.x, santa.position.y + .5, santa.position.z, 1.8, 3); sceneCam.d = 3.7; await act(santa, 'sitUp'); looks.className = 'on'; };
  $('standup').onclick = async () => { looks.className = ''; S.step = 'play'; part = 'standing up'; jot(where()); grab(); G.sound.start(); G.sound.play('hmph'); santa.act('getUp'); const y = yaw; await tween(1.1, u => { const e = ss(0, 1, u); yaw = wrap(y + wrap(Math.PI - y) * e); santa.rotation.y = -.75 + wrap(Math.PI + .75) * e; pitch = lerp(-.05, -.16, u); }); sceneCam = null; man = G.newWalker(santa.position.x, santa.position.z, Math.PI); santa.act('stand'); mode = 'foot'; part = ''; save(); };

  /* ---- stopping, saving, starting again ---- */
  const save = G.save = () => { if (S.step === 'look') return; const p = inRoom ? { x: dee.x + 2, z: dee.z } : who(); S.at = [p.x, p.z, yaw]; S.deer = [dee.x, dee.z, dee.yaw]; S.trail = G.land.saveTrail(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const pause = v => { paused = v; $('pause').className = v ? 'on' : ''; if (v) save(); $('undo').style.display = localStorage.getItem(KEY + '-before') ? '' : 'none'; };
  $('go').onclick = () => { grab(); pause(false); }; $('vol').value = S.opts.vol; $('mouse').value = S.opts.mouse; $('vol').oninput = e => { S.opts.vol = +e.target.value; G.sound.volume(S.opts.vol); }; $('mouse').oninput = e => { S.opts.mouse = +e.target.value; }; G.sound.volume(S.opts.vol);
  $('dots').onclick = () => { $('more').className = $('more').className ? '' : 'on'; $('again').textContent = 'Start again'; }; let sure = false; $('again').onclick = () => { if (!sure) { sure = true; $('again').textContent = 'Click again to start again'; return; } save(); localStorage.setItem(KEY + '-before', localStorage.getItem(KEY) || ''); localStorage.removeItem(KEY); S.step = 'look'; location.reload(); }; $('undo').onclick = () => { localStorage.setItem(KEY, localStorage.getItem(KEY + '-before')); localStorage.removeItem(KEY + '-before'); S.step = 'look'; location.reload(); };
  addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('beforeunload', save); setInterval(() => { if (!paused) save(); }, 8000);

  /* ---- begin ---- */
  { const [dx, dz, dr] = S.deer || CAMP.deer; dee = G.newDeer(dx, dz, dr); place(deer, dx, dz, undefined, dr); deer.act(S.woke ? 'stand' : 'buried'); place(elf, elfAt.x, elfAt.z, undefined, elfAt.yaw); if (!S.gave) elfDo('hug'); const [x, z, y] = S.at || CAMP.santa; let sx = x, sz = z; for (const h of G.homes) if (Math.hypot(h.x - x, h.z - z) < 6) { sx = h.x; sz = h.z + 9; } man = G.newWalker(sx, sz, y); place(santa, sx, sz, undefined, y); yaw = y; if (S.trail) G.land.loadTrail(S.trail); for (const h of G.homes) if (G.isDone(h.id)) { G.land.lights.done(h.id, true); far.done(h.id, true); } showLights(false); for (const b of N.buys) if (S.got[b.id]) { raise(b.id, true); } for (const b of N.buys) if (S.got[b.id]) settle(b.id); setHand(); layBears(); if (S.gave && !S.first) S.first = 1; }
  if (S.step === 'look') opening(); else { mode = 'foot'; santa.act('stand'); snap = true; }

  let poseDt = 0; const frame = dt => {
    dt = Math.min(dt, .05); if (paused) dt = 0; T.tick(dt); poseDt += dt; if (dt) { runJobs(dt); if (mode !== 'look') step(dt); else place(elf, elfAt.x, elfAt.z, undefined, elfAt.yaw); } if (T.posed) { for (const f of figs) f.pose(poseDt); for (const id in things) if (things[id].pose) things[id].pose(T.time); poseDt = 0; }
    camera(dt); const p = who(); if (!room) G.land.update(cam.position, V(p.x, p.y, p.z), dt); G.sound.air(mode === 'ride' ? dee.v : 0, step.u || 0, !!room, dt);
    for (const f of figs) if (f.userData.furAt) f.userData.furAt(cam.position.distanceTo(f === santa ? santa.getWorldPosition(scr) : f.position)); const up = (x, z, y) => Math.abs(y - G.ground.h(x, z)) < .5; T.sit(0, santa.position.x, santa.position.z, mode === 'foot' && up(man.x, man.z, man.y) ? .45 : .01); const s = Math.sin(dee.yaw) * .4, c = Math.cos(dee.yaw) * .4, on = up(dee.x, dee.z, dee.y); T.sit(1, dee.x + s, dee.z + c, on ? .42 : .01); T.sit(2, dee.x - s, dee.z - c, on ? .42 : .01); T.sit(3, elfAt.x, elfAt.z, .32); T.shadowAt(p, room ? 5 : mode === 'ride' ? 11 : 8);
    purseT -= dt; if (outline && mode === 'foot' && Math.hypot(man.x - outline.x, man.z - outline.z) < 3) purseT = Math.max(purseT, .5); purse.className = purseT > 0 ? 'on' : ''; skyT -= dt; sky.className = skyT > 0 ? 'on' : ''; drawTip(paused || mode === 'scene' || mode === 'look' ? null : step.tip, dt);
    if (!G.game || !G.game.skip) T.draw();
  };
  G.game = { frame, get S() { return S; }, get mode() { return mode; }, get deer() { return dee; }, get man() { return man; }, get room() { return inRoom; }, live, things, held, hit, cam, step, set yaw(v) { yaw = v; }, get yaw() { return yaw; }, set pitch(v) { pitch = v; }, get pitch() { return pitch; }, elfAt, choices, get outline() { return outline; }, manual: false, figs, santa, elf, deerFig: deer };
  T.r.domElement.addEventListener('webglcontextlost', () => broke('lost'));
  /* on phones the houses' warm-up (art/homes.js) must not run while he plays: it is all done behind the loading bar, in warmUp */
  const HL = G.homeLights; if (T.phone && HL && !HL.user) HL.user = 'wait';
  const allBlack = () => { const g = T.r.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 60) return false; return true; }, looks4 = T.phone ? [.5, 2, 5] : [];
  /* on a phone the snow's own pictures are always worked out in thin strips, and the first picture is drawn one part at a time, each finished before the next: a long job makes an iPhone stop the graphics */
  const gl = T.r.getContext(), whole = T.r.render, one = new Uint8Array(4), oneF = new Float32Array(4), names = new Map([[santa, 'santa'], [deer, 'reindeer'], [elf, 'elf'], [far.group, 'far homes'], [G.land.sky, 'sky'], [G.land.fall, 'falling snow']]);
  const done = () => { const rt = T.r.getRenderTarget(), f = rt && rt.texture.type === THREE.HalfFloatType; gl.readPixels(0, 0, 1, 1, gl.RGBA, f ? gl.FLOAT : gl.UNSIGNED_BYTE, f ? oneF : one); if (gl.isContextLost()) throw Error('lost'); };
  let most = 0, starting = T.phone; const timed = (n, f) => { part = n; const t = performance.now(); f(); done(); ms = performance.now() - t; if (ms > most) { most = ms; slow = 'most ' + n + ' ' + Math.round(ms); } };
  if (T.phone) { let k = 0; T.r.render = (s, c) => { const rt = T.r.getRenderTarget(); if (!rt || !rt.scissorTest || rt.width < 100) return whole.call(T.r, s, c); const q = rt.scissor.clone(); for (let y = 0; y < q.w; y += 64) { rt.scissor.set(q.x, q.y + y, q.z, Math.min(64, q.w - y)); T.r.setRenderTarget(rt); const go = () => whole.call(T.r, s, c); starting ? timed('snow map ' + ++k, go) : (go(), gl.finish()); } rt.scissor.copy(q); T.r.setRenderTarget(rt); }; }
  /* after a stop the shapes are still made but nothing is drawn, so each drawing program is made when it is first seen */
  const warmUp = () => { if (!HL || HL.user !== 'wait') return; const was = T.r.render; let k = 0; T.r.render = (s, c) => { if (!light) timed('house ' + ++k, () => whole.call(T.r, s, c)); }; try { HL.warmAll(); } finally { T.r.render = was; } HL.user = null; HL.rest(); };
  const firstPicture = async () => {
    if (!T.phone) return frame(1 / 60); const draw = T.draw; T.draw = () => {}; frame(1 / 60); T.draw = draw; await fill(.8);
    const kids = T.scene.children.filter(o => o.visible && !o.isLight); kids.forEach(o => { o.visible = false; });
    try { for (let i = 0; i < kids.length; i++) { kids[i].visible = true; timed(names.get(kids[i]) || (i === 1 ? 'snow' : 'part ' + i), () => { draw(); T.r.setRenderTarget(null); }); kids[i].visible = false; await fill(.8 + .18 * i / kids.length); } } finally { kids.forEach(o => { o.visible = true; }); }
    timed('all', draw); await fill(.99); timed('all again', draw); warmUp(); part = ''; starting = false;
  };
  await fill(.75); let pt = performance.now(), noted = 0; const loop = n => { requestAnimationFrame(loop); if (light && n - pt < 30) return; const d = (n - pt) / 1000; pt = n; if (G.game.manual || broken) return; const t0 = performance.now(); try { frame(Math.max(0, d)); } catch (e) { if (T.phone) broke('error ' + e.message); throw e; } if (T.phone) { T.r.getContext().finish(); /* never let pictures pile up */ ms += (performance.now() - t0 - ms) * .2; if (n > noted + 500 && !document.hidden && !broken) { noted = n; jot(where()); } } if (T.time > looks4[0] && !document.hidden) { looks4.shift(); if (allBlack()) broke('black'); } }; await firstPicture(); await fill(1); pt = performance.now(); const w = $('wait'); if (w) w.remove(); requestAnimationFrame(loop); window.READY = performance.now();
})().catch(e => { if (G.broke) G.broke(G.stage && G.stage.r.getContext().isContextLost() ? 'lost' : 'error ' + e.message); throw e; });
