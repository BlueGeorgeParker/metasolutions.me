/* Slop Central: walking about, the dunk, the way through the slop, and the other pigs. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { makeWorld, ground, STY } from './world.js?v=c546731e';
import { loadPig, Pig } from './pig.js?v=c546731e';
import { GAMES } from './games.js?v=c546731e';
import { Sty, word } from './net.js?v=c546731e';

const $ = id => document.getElementById(id), S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t, v3 = (x, y, z) => new THREE.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), near = (a, b, d) => a + wrap(b - a) * d;
const HOME = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), SITE = 'https://rogueacademia.net/slop/', store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.6;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, .05, 700), clock = { last: performance.now(), elapsedTime: 0, getDelta() { const n = performance.now(), d = (n - this.last) / 1000; this.last = n; this.elapsedTime += d; return d; } };
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 })); composer.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(8, 8), .14, .6, .95); composer.addPass(bloom); composer.addPass(new OutputPass());
/* the last pass: a little lens darkening and grain, and the tunnel of slop you go down */
const tunnel = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, cover: { value: 0 }, deep: { value: 0 }, light: { value: 0 }, size: { value: new THREE.Vector2(1, 1) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
  uniform sampler2D tDiffuse; uniform float t, cover, deep, light; uniform vec2 size; varying vec2 u;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float f(vec2 p){ float a = 0., k = .5; for (int i = 0; i < 5; i++) { a += k * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; k *= .5; } return a; }
  float wall(vec2 q){ float r = max(length(q), .001), a = atan(q.y, q.x) + .7 / (r + .25) + t * .5, z = .55 / r + t * 2.6; vec2 c = vec2(cos(a), sin(a)) * 1.7; return f(c + z * .8) * .62 + f(c * 2.3 - z * 1.3 + 9.) * .38; }
  void main(){
    vec3 c = texture2D(tDiffuse, u).rgb; vec2 q = (u - .5) * vec2(size.x / size.y, 1.);
    if (cover > 0.) { float e = .006, w = wall(q), dx = wall(q + vec2(e, 0.)) - w, dy = wall(q + vec2(0., e)) - w, r = length(q); vec3 N = normalize(vec3(-dx, -dy, e * 2.2)); float s = pow(max(dot(N, normalize(vec3(.35, .6, .75))), 0.), 26.);
      vec3 k = mix(vec3(.13, .1, .03), vec3(.43, .33, .12), smoothstep(.3, .62, w)); k = mix(k, vec3(.25, .29, .08), smoothstep(.5, .7, f(q * 3. + t)) * .6); k = mix(k, vec3(.7, .5, .2), smoothstep(.62, .75, w)); k *= .35 + .8 * max(dot(N, normalize(vec3(-.4, .5, .8))), 0.); k += s * vec3(1., .93, .75) * .55; k *= smoothstep(.0, .5, r + .12 * (1. - deep));
      k += light * vec3(1., .9, .66) * (smoothstep(.75 * light, 0., r) * 1.6 + light * light * 1.1);
      float edge = smoothstep(cover - .12, cover + .02, .62 * (r / 1.02) * .0 + f(q * 4. + vec2(0., -t * .8)) * .75 + .12 + (.5 - u.y) * -.18); c = mix(k, c, clamp(edge * step(cover, .999), 0., 1.)); }
    float d = length((u - .5) * vec2(1.05, .95)); c *= 1. - .34 * smoothstep(.35, .85, d); c += (h(u * size + fract(t) * 91.) - .5) * .018; gl_FragColor = vec4(c, 1.); }` }); composer.addPass(tunnel);
function fit() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, 1.5); renderer.setPixelRatio(d); renderer.setSize(w, h, false); composer.setPixelRatio(d); composer.setSize(w, h); tunnel.uniforms.size.value.set(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', fit); fit();

/* ---------- loading ---------- */
let world, me = null, mode = 'door', dunk = null; const pigs = new Map(), keys = new Set(), look = { yaw: 0, pitch: .2, far: 3.3 }, P = { x: .4, z: 13.5, yaw: Math.PI, v: 0, turn: 0 }, LOOK = +(store.get('slop-look') ?? Math.floor(Math.random() * 8)); store.set('slop-look', LOOK);
$('name').value = store.get('slop-name') || '';
[world] = await Promise.all([makeWorld(scene, renderer, GAMES), loadPig()]); me = new Pig(LOOK); scene.add(me.o); $('enter').disabled = false; $('enter').textContent = 'Walk in';

/* ---------- going in, and friends ---------- */
let code = (location.hash.match(/^#sty=([a-z0-9]{6,20})$/) || [])[1], sty = null, open = {}, sent = 0, doing = null; if (!code) { code = store.get('slop-sty') || word(9); store.set('slop-sty', code); history.replaceState(null, '', location.pathname + location.search + '#sty=' + code); }
addEventListener('hashchange', () => location.reload());
const myName = () => $('name').value.trim() || 'Pig', tidy = m => m && typeof m === 'object' ? m : {};
$('door').firstElementChild.onsubmit = e => { e.preventDefault(); if (!world || mode !== 'door') return; mode = 'walk'; store.set('slop-name', $('name').value.trim()); $('door').classList.add('shut'); $('name').blur(); $('side').classList.add('on'); grab();
  sty = new Sty(code, () => ({ name: myName(), look: LOOK }), { came(id, w) { if (pigs.has(id) || id === sty.me) return; const p = { pig: new Pig(Math.abs(+w.look || 0) % 8), rows: [], tag: document.createElement('span'), x: 0, z: 13, yaw: Math.PI, v: 0, turn: 0, dunk: 0, shake: 0 }; p.tag.textContent = String(w.name || 'Pig').slice(0, 16); p.pig.o.visible = false; scene.add(p.pig.o); $('names').append(p.tag); pigs.set(id, p); }, left(id) { const p = pigs.get(id); if (!p) return; scene.remove(p.pig.o); p.tag.remove(); pigs.delete(id); }, clear() { for (const id of [...pigs.keys()]) this.left(id); },
    said(id, m) { const p = pigs.get(id); if (!p) return; if (m.t === 's' && Array.isArray(m.d) && m.d.length === 5 && m.d.every(Number.isFinite)) { p.rows.push([performance.now(), ...m.d]); if (p.rows.length > 12) p.rows.shift(); } else if (m.t === 'dunk' && world.spots[m.k]) p.going = { k: m.k, at: performance.now() / 1000 }; },
    open(o) { open = tidy(o); }, openNow: () => open, ask(id, m, reply) { reply({ t: 'answer', ...seat(m.k) }); }, state(s) { doing = s; if (s === 'full') say('This sty is full. Twelve pigs fit.', 5); if (s === 'version') say('Your friend has a different version. Both of you: load the page again.', 8); } }); };
/* the first pig into a trough opens the game and the others follow it in, for as long as that game can still be going */
function seat(k) { const g = GAMES[k]; if (!g) return {}; const o = open[g.id], fresh = o && Date.now() - o.at < 3 * 3600e3; if (fresh) return { code: o.code, first: false }; open = { ...open, [g.id]: { code: word(9), at: Date.now() } }; if (sty.role === 'host') sty.tell({ t: 'open', open }); return { code: open[g.id].code, first: true }; }
function together(g, url, s) {                             // the address that lands this pig in the same game as the others at this trough
  if (g.join === 'santa' && !HOME && s && s.code) { try { if (s.first) sessionStorage.setItem('santa-room', s.code); else { sessionStorage.setItem('santa-again', '1'); return url + '#with=' + s.code; } } catch (e) {} } return url;
}
$('invite').onclick = async () => { const link = (HOME ? SITE : location.origin + location.pathname) + '#sty=' + code; try { await navigator.clipboard.writeText(link); $('invite').textContent = 'Copied'; } catch (e) { prompt('Link for friends', link); } setTimeout(() => { $('invite').textContent = 'Copy link for friends'; }, 1800); };

/* ---------- hands on the keys ---------- */
const grab = () => { const p = $('view').requestPointerLock && $('view').requestPointerLock(); if (p && p.catch) p.catch(() => {}); };
$('view').addEventListener('click', () => mode === 'walk' && grab()); addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.code === 'KeyE' && !e.repeat) tryDunk(); keys.add(e.code); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
addEventListener('mousemove', e => { if (document.pointerLockElement !== $('view') || mode !== 'walk') return; look.yaw -= e.movementX * .0024; look.pitch = Math.min(1.05, Math.max(-.32, look.pitch + e.movementY * .002)); }); addEventListener('wheel', e => { look.far = Math.min(6, Math.max(1.7, look.far * (1 + e.deltaY * .0008))); }, { passive: true });
let told = 0; const say = (t, s = 0, key) => { const a = $('ask'); a.textContent = ''; if (key) { const b = document.createElement('b'); b.textContent = key; a.append(b); } a.append(t); a.classList.add('on'); told = s ? performance.now() + s * 1000 : 0; }, hush = () => { if (told < performance.now()) $('ask').classList.remove('on'); };

/* ---------- walking ---------- */
function blocked(p) {                                      // keep a pig out of the fence, the posts and the troughs
  const r = .36; for (let n = 0; n < 2; n++) { for (const [ax, az, bx, bz] of world.walls) { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz))), qx = p.x - ax - dx * t, qz = p.z - az - dz * t, d = Math.hypot(qx, qz); if (d < r && d > 1e-5) { p.x += qx / d * (r - d); p.z += qz / d * (r - d); } }
    for (const s of world.spots) { const c = Math.cos(s.turn), k = Math.sin(s.turn), X = p.x - s.x, Z = p.z - s.z; let a = X * c - Z * k, b = X * k + Z * c; const A = 1.16, F = .3, B = .56, ca = Math.max(-A, Math.min(A, a)), cb = Math.max(-B, Math.min(F, b)), d = Math.hypot(a - ca, b - cb), q = .5; if (d < q) { if (d > 1e-4) { a = ca + (a - ca) / d * q; b = cb + (b - cb) / d * q; } else b = F + q; p.x = s.x + a * c + b * k; p.z = s.z - a * k + b * c; } } }
  const e = Math.hypot(p.x, p.z + 6); if (e > 34) { p.x *= 34 / e; p.z = (p.z + 6) * 34 / e - 6; }
}
function walk(dt) {
  const f = (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown')), s = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft')), any = f || s, top = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4.4 : 1.75; let turn = 0;
  if (any) { const want = look.yaw + Math.PI + Math.atan2(-s, f), d = wrap(want - P.yaw); turn = Math.max(-3.4, Math.min(3.4, d * 5)); P.yaw += turn * dt; P.v = L(P.v, top * Math.max(.15, Math.cos(Math.min(1.5, Math.abs(d)))), 1 - Math.exp(-dt * 4.5)); } else P.v = L(P.v, 0, 1 - Math.exp(-dt * 7)); P.turn = turn;
  const ox = P.x, oz = P.z; P.x += Math.sin(P.yaw) * P.v * dt; P.z += Math.cos(P.yaw) * P.v * dt; blocked(P); const went = Math.hypot(P.x - ox, P.z - oz) / Math.max(dt, .001); if (went < P.v * .5) P.v = L(P.v, went, 1 - Math.exp(-dt * 10));
}
function stand(pig, x, z, yaw, dt, k = 1 - Math.exp(-dt * 12)) {   // on the lumps of the mud, tipped the way the ground goes
  const s = Math.sin(yaw), c = Math.cos(yaw), wet = STY.water - .05, h = (a, b) => Math.max(ground(x + a, z + b), wet), f = h(s * .4, c * .4), b = h(-s * .5, -c * .5), l = h(c * .16, -s * .16), r = h(-c * .16, s * .16), o = pig.o; o.position.set(x, L(o.position.y, (f + b) / 2 - .012, o.placed ? k : 1), z); o.placed = true; o.rotation.set(L(o.rotation.x, -Math.atan2(f - b, .9), k), yaw, L(o.rotation.z, Math.atan2(l - r, .32) * .4, k), 'YXZ');
}
const nearest = () => { let best = null; for (const s of world.spots) { const x = P.x - s.x, z = P.z - s.z, d = Math.hypot(x, z), front = x * s.front.x + z * s.front.z; if (d < 2 && front > .25 && (!best || d < best.d)) best = { s, d }; } return best && best.s; };

/* ---------- the dunk ---------- */
const DUNK = { walk: .55, down: 1.05, root: 2.15, dive: 2.75, end: 4.7 };
function tryDunk() { if (mode !== 'walk') return; const s = nearest(); if (!s) return; const g = s.game, url = HOME ? g.local : g.web; if (!url) { say(s.full ? 'This one isn’t on the website yet.' : 'Nothing in this one yet.', 2.5); return; } const k = world.spots.indexOf(s); mode = 'dunk'; P.v = 0;
  const x = P.x - s.x, z = P.z - s.z, along = Math.max(-.8, Math.min(.8, x * Math.cos(s.turn) - z * Math.sin(s.turn))), out = me.off; dunk = { s, k, url, at: 0, from: { ...P }, to: { x: s.x + Math.cos(s.turn) * along + s.front.x * out, z: s.z - Math.sin(s.turn) * along + s.front.z * out, yaw: s.turn + Math.PI }, eye: cam.position.clone(), aim: aim.clone(), ready: HOME && !/^https/.test(url) ? fetch('start/' + g.id, { method: 'POST' }).then(r => r.ok, () => false) : Promise.resolve(true), seat: null };
  $('ask').classList.remove('on'); if (sty) { sty.say({ t: 'dunk', k }); if (g.join) (sty.role === 'guest' ? sty.ask({ k }) : Promise.resolve(sty.role === 'host' ? seat(k) : null)).then(a => { dunk && (dunk.seat = a); }); } }
const drops = (() => { const n = 260, g = new THREE.IcosahedronGeometry(1, 1), I = new THREE.InstancedMesh(g, new THREE.MeshPhysicalMaterial({ color: '#54431f', roughness: .3, clearcoat: 1 }), n), M = new THREE.Matrix4(), q = Array.from({ length: n }, () => ({ s: 0 })); I.frustumCulled = false; I.castShadow = true; let k = 0; scene.add(I);
  return { burst(at, many, hard) { for (let i = 0; i < many; i++) { const p = q[k++ % n], a = Math.random() * 6.28, r = Math.random(); Object.assign(p, { x: at.x + Math.cos(a) * .1, y: at.y, z: at.z + Math.sin(a) * .1, vx: Math.cos(a) * r * hard * .8, vy: hard * (.5 + Math.random() * .9), vz: Math.sin(a) * r * hard * .8, s: .0025 + Math.random() ** 3 * .011 }); } }, step(dt) { for (let i = 0; i < n; i++) { const p = q[i]; if (p.s) { p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < ground(p.x, p.z)) p.s = 0; } const v = p.s ? Math.min(2.2, 1 + Math.hypot(p.vx, p.vy, p.vz) * .3) : 1; M.makeScale(p.s, p.s * v, p.s).setPosition(p.x || 0, p.y || -5, p.z || 0); I.setMatrixAt(i, M); } I.instanceMatrix.needsUpdate = true; } }; })();
const lowered = t => S(DUNK.walk, DUNK.down, t), rooting = t => S(DUNK.down, DUNK.down + .15, t), splash = (o, t, s, sn) => { if (t > DUNK.down - .1 && !o.hit) { o.hit = 1; drops.burst(sn, 90, 2.3); } if (t > DUNK.down && Math.floor(t * 9) !== o.last) { o.last = Math.floor(t * 9); drops.burst(sn, 9, 1.5); } }, sn = v3(0, 0, 0), aim = v3(0, 1, 0), eye = v3(0, 0, 0), tmp = v3(0, 0, 0);
function stepDunk(dt) {
  const d = dunk, t = d.at += dt, k = S(0, DUNK.walk, t), u = tunnel.uniforms; P.x = L(d.from.x, d.to.x, k); P.z = L(d.from.z, d.to.z, k); P.yaw = near(d.from.yaw, d.to.yaw, k); P.v = 0; stand(me, P.x, P.z, P.yaw, dt); const walking = Math.hypot(d.to.x - d.from.x, d.to.z - d.from.z) / DUNK.walk; me.move(dt, t < DUNK.walk * .85 ? Math.min(1.6, walking) : 0, 0, lowered(t), rooting(t)); me.o.updateMatrixWorld(true); me.snout(sn); sn.y = Math.max(sn.y, d.s.y + .33); splash(d, t, d.s, sn);
  /* the camera comes round beside the head, then goes in after it */
  const f = d.s.front, side = v3(f.z, 0, -f.x), a = S(0, DUNK.down, t), b = S(DUNK.root - .1, DUNK.dive, t), slop = v3(d.to.x, d.s.y + .33, d.to.z).addScaledVector(f, -.9); eye.copy(slop).addScaledVector(side, 1.0).addScaledVector(f, .95); eye.y += .62; tmp.copy(slop).addScaledVector(side, .16); tmp.y += .05; cam.position.lerpVectors(d.eye, eye, a).lerp(tmp, b * b); aim.lerpVectors(d.aim, slop.clone().addScaledVector(f, .12).setY(d.s.y + .42), a); aim.lerp(slop.clone().setY(d.s.y - .3), b); cam.lookAt(aim); cam.fov = L(52, 75, b); cam.updateProjectionMatrix();
  u.cover.value = S(DUNK.dive - .32, DUNK.dive + .12, t) * 1.15; u.deep.value = S(DUNK.dive, DUNK.end, t); u.light.value = S(DUNK.end - .95, DUNK.end, t); $('black').style.opacity = S(DUNK.end - .12, DUNK.end + .3, t);
  if (t > DUNK.end + .35 && !d.gone) { d.gone = true; d.ready.then(ok => { if (!ok) return comeBack('That game didn’t start.'); const url = together(d.s.game, d.url, d.seat); if (window.SLOP.stay) { window.SLOP.went = url; return; } location.href = url; }); }
}
function comeBack(why) { dunk = null; mode = 'walk'; tunnel.uniforms.cover.value = tunnel.uniforms.light.value = 0; $('black').style.opacity = 0; cam.fov = 52; cam.updateProjectionMatrix(); if (why) say(why, 4); }
addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); addEventListener('pagehide', () => sty && sty.leave());

/* ---------- the other pigs ---------- */
function others(dt) {
  const at = performance.now() - 130; for (const p of pigs.values()) {
    if (p.rows.length) { let i = p.rows.length - 1; while (i > 0 && p.rows[i][0] > at) i--; const a = p.rows[i], b = p.rows[i + 1] || a, k = b === a ? 0 : Math.min(1, Math.max(0, (at - a[0]) / (b[0] - a[0] || 1))); p.x = L(a[1], b[1], k); p.z = L(a[2], b[2], k); p.yaw = near(a[3], b[3], k); p.v = L(a[4], b[4], k); p.turn = L(a[5], b[5], k); p.pig.o.visible = true; stand(p.pig, p.x, p.z, p.yaw, dt); }
    const t = p.going ? performance.now() / 1000 - p.going.at : 0; p.pig.move(dt, p.v, p.turn, lowered(t), rooting(t)); if (p.going) { p.pig.o.updateMatrixWorld(true); p.pig.snout(sn); sn.y = Math.max(sn.y, world.spots[p.going.k].y + .33); splash(p.going, t, 0, sn); if (t > 12) p.going = null; }
    tmp.copy(p.pig.o.position); tmp.y += 1.05; const far = tmp.distanceTo(cam.position); tmp.project(cam); const on = p.pig.o.visible && tmp.z < 1 && far < 26 && mode !== 'dunk'; p.tag.style.display = on ? '' : 'none'; if (on) p.tag.style.transform = `translate(${(tmp.x * .5 + .5) * innerWidth}px,${(-tmp.y * .5 + .5) * innerHeight}px) translate(-50%,-100%)`;
  }
  if (sty && performance.now() - sent > 66) { sent = performance.now(); const r = v => +v.toFixed(3); sty.say({ t: 's', d: [r(P.x), r(P.z), r(P.yaw), r(P.v), r(P.turn)] }, true); }
}
function follow(dt) {                                      // behind and above the pig, never under the ground
  const y = me.o.position.y; if (mode === 'door') { const t = clock.elapsedTime; look.yaw = Math.sin(t * .09) * .1; } const p = look.pitch, d = look.far, hx = Math.sin(look.yaw), hz = Math.cos(look.yaw); tmp.set(P.x - hx * .3, y + .62, P.z - hz * .3); aim.lerp(tmp, aim.set0 ? 1 - Math.exp(-dt * 14) : 1); aim.set0 = true; eye.set(aim.x + hx * Math.cos(p) * d, aim.y + Math.sin(p) * d + .1, aim.z + hz * Math.cos(p) * d); eye.y = Math.max(eye.y, ground(eye.x, eye.z) + .16); cam.position.copy(eye); tmp.copy(aim); tmp.y += .1; cam.lookAt(tmp);
}

let slow = 0, seen = 0, quality = 1; function frame() {
  const dt = Math.min(.05, clock.getDelta()); if (mode === 'dunk') stepDunk(dt); else { if (mode === 'walk') walk(dt); stand(me, P.x, P.z, P.yaw, dt); me.move(dt, P.v, P.turn); follow(dt); const s = mode === 'walk' && nearest(); if (s && told < performance.now()) { if (HOME ? s.game.local : s.game.web) say('Dunk your head: ' + s.game.title, 0, 'E'); else say(s.full ? 'This one isn’t on the website yet.' : 'Nothing in this one yet.'); } else if (!s) hush(); }
  others(dt); drops.step(dt); world.follow(P); tunnel.uniforms.t.value += dt; composer.render(dt);
  /* on a slow computer, draw fewer dots */
  seen++; slow += dt; if (slow > 2) { const fps = seen / slow; window.SLOP.fps = fps; if (fps < 38 && quality > .55 && !window.SLOP.still && document.visibilityState === 'visible') { quality *= .82; const d = Math.min(devicePixelRatio, 1.5) * quality; renderer.setPixelRatio(d); composer.setPixelRatio(d); } seen = slow = 0; }
}
window.SLOP = { P, look, cam, scene, renderer, world, pigs, tryDunk, me, get mode() { return mode; }, get sty() { return sty; }, get dunk() { return dunk; }, get open() { return open; }, frame, stay: false, still: false }; renderer.setAnimationLoop(() => { if (!window.SLOP.still) frame(); });
