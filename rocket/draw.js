(function () {
  const T = TRACK, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const PAINT = [0xf0782a, 0x2fb8b0, 0xf0762a, 0x2fb6b0];
  let R, scene, cam, free = null; const shown = [];
  function hazy(m, moves) {
    m.onBeforeCompile = s => { Object.assign(s.uniforms, CITY.shared);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 hw,ho;').replace('#include <project_vertex>', '#include <project_vertex>\nho=transformed; vec4 hp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nhp=instanceMatrix*hp;\n#endif\nhw=(modelMatrix*hp).xyz;' + STYLE.corner);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 hw,ho;' + (moves ? CITY.HAZE.split('zflat(w,n)').join('zflat(ho,zown(ho))').split('w.xz*2.1)*.6+zn(w.xz*7.)').join('ho.xz*2.1)*.6+zn(ho.xz*7.)').replace('vec3 zLook(', 'vec3 zown(vec3 p){ return normalize(cross(dFdx(p),dFdy(p))); }\nvec3 zLook(') : CITY.HAZE)).replace('#include <dithering_fragment>', '#include <dithering_fragment>\nzRaw=gl_FragColor.rgb; zGlow=' + (m.isMeshBasicMaterial ? '1.' : '0.') + ';\ngl_FragColor.rgb=haze(zLit(diffuseColor.rgb,gl_FragColor.rgb,hw),hw);'); };
    if (moves) m.customProgramCacheKey = () => 'moves'; return m;
  }
  const mat = (color, more) => hazy(new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .65, metalness: .25 }, more)));
  const tinted = m => { const was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('uniform vec3 diffuse;', '#define Z_ROAD\nuniform vec3 diffuse; uniform vec3 uRoad;').replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse * uRoad, opacity );'); }; m.customProgramCacheKey = () => 'road'; return m; };
  const glow = color => hazy(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  function strip(from, to, a, b, step) {
    const pos = [], uv = [], idx = [], n = Math.ceil((to - from) / step);
    for (let i = 0; i <= n; i++) { const s = from + (to - from) * i / n; for (const e of [a, b]) { const [t, h] = e(T.wrap(s)), p = T.point(s, t, h); pos.push(...p); uv.push(t / 6, s / 6); }
      if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function plates() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#8b86a0'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '20,16,40' : '255,240,255'},${Math.random() * .06})`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 14 + Math.random() * 50); }
    x.fillStyle = '#4a4560'; for (const y of [0, 128]) x.fillRect(0, y, 256, 5); x.fillRect(0, 0, 4, 256);
    x.fillStyle = '#5d5874'; for (const y of [14, 118, 142, 246]) for (let i = 12; i < 256; i += 29) x.fillRect(i, y, 4, 4);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 12; return t;
  }
  const WAY = { flip: false, faces: [] };
  function drawSign(c, sg) {
    const x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(18,8,36,.82)'; x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, 40); x.fill(); x.lineWidth = 9; x.strokeStyle = '#ffb050'; x.stroke();
    const side = sg.go > 0 !== WAY.flip ? '4' : '6';
    const caps = sg.keys.map(k => k === 'jump' ? 'Space' : k === 'boost' ? 'Shift' : side), wide = caps.map(t => t.length > 1 ? 250 : 130), gap = 26, arrows = sg.go ? 210 : 0, total = wide.reduce((p, q) => p + q, 0) + gap * (caps.length - 1);
    if (sg.keys[0] === 'save') { x.fillStyle = '#62f0d8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 124px "Segoe UI",system-ui,sans-serif'; x.fillText('Save jet fuel', W / 2, H / 2 + 4); return; }
    let at = (W - total - arrows) / 2 + (sg.go < 0 ? arrows : 0); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (sg.go) { x.strokeStyle = '#ffb050'; x.lineWidth = 24; x.lineCap = x.lineJoin = 'round'; const m = sg.go < 0 ? at - 120 : at + total + 120; for (const o of [-42, 42]) { x.beginPath(); x.moveTo(m + o - 22 * sg.go, H / 2 - 55); x.lineTo(m + o + 26 * sg.go, H / 2); x.lineTo(m + o - 22 * sg.go, H / 2 + 55); x.stroke(); } }
    caps.forEach((t, i) => { x.fillStyle = '#f7efff'; x.beginPath(); x.roundRect(at, H / 2 - 62, wide[i], 124, 22); x.fill(); x.fillStyle = '#1a0f30'; x.font = `600 ${t.length > 1 ? 74 : 92}px "Segoe UI",system-ui,sans-serif`; x.fillText(t, at + wide[i] / 2, H / 2 + 2); at += wide[i] + gap; });
  }
  function signs(flip) { WAY.flip = flip; for (const f of WAY.faces) { drawSign(f.c, f.sg); f.tex.needsUpdate = true; } }
  function tarmac() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#6b6878'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < .55 ? '20,16,34' : '230,220,240'},${Math.random() * .13})`; x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2 + Math.random() * 3); }
    for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(30,24,44,${.12 + Math.random() * .2})`; x.fillRect(Math.random() * 420, Math.random() * 420, 40 + Math.random() * 110, 30 + Math.random() * 120); } x.strokeStyle = 'rgba(20,14,30,.55)'; x.lineWidth = 2; for (let i = 0; i < 8; i++) { let a = Math.random() * 512, b = Math.random() * 512; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 9; j++) x.lineTo(a += (Math.random() - .5) * 50, b += Math.random() * 34); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 12; return t;
  }
  const guide = { n: 70, mesh: null }; function guideLine() {
    const g = new THREE.BufferGeometry(), idx = []; guide.pos = new Float32Array(guide.n * 6); guide.fade = new Float32Array(guide.n * 2); for (let i = 1; i < guide.n; i++) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } g.setAttribute('position', new THREE.BufferAttribute(guide.pos, 3)); g.setAttribute('fade', new THREE.BufferAttribute(guide.fade, 1)); g.setIndex(idx);
    guide.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: CITY.shared.uTime, col: { value: new THREE.Color(0x4ab8ff) } }, vertexShader: 'attribute float fade; varying float f; void main(){ f=fade; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 col; uniform float uTime; varying float f; void main(){ float d=abs(f), run=.72+.28*step(.5,fract(d*24.-uTime*1.6)); gl_FragColor=vec4(col*1.25,run*smoothstep(0.,.08,d)*(1.-smoothstep(.75,1.,d))*.85); }' })); guide.mesh.frustumCulled = false; guide.mesh.renderOrder = 1; scene.add(guide.mesh);
  }
  function guideFrame(k) { const on = k.job && !k.job.done && !k.lost; guide.mesh.visible = !!on; if (!on) return; const from = k.s + 5, step = 2.9; for (let i = 0; i < guide.n; i++) { const s = from + i * step, t = JOB.way(k, s), h = JOB.heightAt(k, T.wrap(s)) + .1, m = (JOB.way(k, s + 2) - JOB.way(k, s - 2)) / 4, w = .55 * Math.min(3, Math.hypot(1, m)); guide.pos.set([...T.point(s, t - w, h), ...T.point(s, t + w, h)], i * 6); guide.fade[i * 2] = guide.fade[i * 2 + 1] = i / guide.n; } guide.mesh.geometry.attributes.position.needsUpdate = guide.mesh.geometry.attributes.fade.needsUpdate = true; }
  function road() {
    const street = tinted(mat(0x77738a, { map: tarmac(), side: THREE.DoubleSide, roughness: .85, metalness: .05 })), tiles = tinted(mat(0xb8a89c, { map: tarmac(), side: THREE.DoubleSide, roughness: .35, metalness: .1 }));
    const steel = tinted(mat(0x5f5a78, { map: plates(), side: THREE.DoubleSide, roughness: .75 })), dark = mat(0x6a5a70, { side: THREE.DoubleSide, emissive: 0x2a1c30 }), cold = glow(0x7df3ff), hot = glow(0xff5aa8), amber = glow(0xffb050);
    const add = (g, m) => { const x = new THREE.Mesh(g, m); scene.add(x); return x; };
    for (const d of T.decks) {
      const step = 3, E = s => T.edges(d, T.along(d, T.wrap(s))), lo = (o, h) => s => { const e = E(s); return [e[0] + o, e[2] + h]; }, hi = (o, h) => s => { const e = E(s); return [e[1] + o, e[2] + h]; };
      const nudge = .01, a = d.a + nudge, b = d.b - nudge; add(strip(a, b, lo(0, 0), hi(0, 0), step), d.street ? street : d.name === 'mall' ? tiles : steel).receiveShadow = true; if (d.name === 'mall') continue;
      add(strip(a, b, lo(0, -T.THICK), hi(0, -T.THICK), step), dark); add(strip(a, b, lo(0, 0), lo(0, -T.THICK), step), dark); add(strip(a, b, hi(0, 0), hi(0, -T.THICK), step), dark);
      if (d.street) continue; const inner = d.cable; add(strip(a, b, lo(0, .06), lo(.28, .06), step), cold); add(strip(a, b, hi(-.28, .06), hi(0, .06), step), cold);
      const joinsNext = T.decks.some(e => e !== d && Math.abs(T.ahead(d.b, e.a)) < 1 && Math.abs(E(d.b)[2] - e.k[0][3]) < .3 && e.k[0][1] < E(d.b)[1] && e.k[0][2] > E(d.b)[0]), joined = T.decks.some(e => e !== d && Math.abs(T.ahead(e.b, d.a)) < 1 && T.edges(e, e.b)[0] < E(d.a)[1] && T.edges(e, e.b)[1] > E(d.a)[0]);
      if (!joined) { add(strip(a, a + .5, lo(0, .08), hi(0, .08), 1), cold); add(strip(a, a + .02, lo(0, 0), hi(0, 0), 1), dark); }
      if (!joinsNext) add(strip(b - .7, b, lo(0, .08), hi(0, .08), 1), amber);
      if (d.cable) for (const at of [1.5, 4.5]) { const n = Math.max(12, Math.round((b - a) / 8)); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => { const a0 = d.k.length > 2 ? d.k[1][0] : a, s = a0 + (b - a0) * i / (n - 1), e = E(s); return V(...T.point(s, e[0] + at, e[2] - .85)); })), n * 3, .22, 6), dark); }
    }
    { const white = [], yellow = [], q = (out, a, b, o0, o1, h = .05) => { const p = [[a, o0], [b, o0], [b, o1], [a, o1]].map(([s, o]) => T.point(s, T.lane(s, o), h)); for (const i of [0, 1, 2, 0, 2, 3]) out.push(...p[i]); }, clear = s => !T.decks.some(d => !d.street && s > d.a && s < d.b && T.edges(d, s)[2] < .5 && Math.abs((T.edges(d, s)[0] + T.edges(d, s)[1]) / 2 - T.street(s)) < 14);
      for (let s = 0; s < T.LEN - 3; s += 3) { if (!clear(s)) continue; q(yellow, s, s + 3, -.42, -.2); q(yellow, s, s + 3, .2, .42); for (const o of [-10.9, 10.9]) q(white, s, s + 3, o - .1, o + .1); if (s % 12 < 5) for (const o of [-5.7, 5.7]) q(white, s, s + 3, o - .11, o + .11); }
      for (let s = 95; s < T.LEN - 40; s += 163) if (clear(s) && clear(s + 5) && !T.bridge(s)) for (let o = -10.4; o < 10.5; o += 1.3) q(white, s, s + 4, o - .33, o + .33);
      const tri = (s, o, d) => { for (const [a, b] of [[0, -.9], [2.6, 0], [0, .9]]) white.push(...T.point(s + a * d, T.lane(s, o + b), .05)); q(white, s - 3 * d, s, o - .22, o + .22); }; for (let s = 70; s < T.LEN - 30; s += 120) if (clear(s)) { tri(s, -8.2, 1); tri(s, -3.2, 1); tri(s, 3.2, -1); tri(s, 8.2, -1); }
      for (const [p, c] of [[white, 0xcfc6da], [yellow, 0xffb640]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); add(g, glow(c)); } }
    guideLine();
    const post = new THREE.BoxGeometry(1, 1, 1), all = []; for (const n of ['flyover 1', 'flyover 2']) { const d = T.deck(n); for (let s = d.a + 12; s < d.b - 4; s += 26) { const e = T.edges(d, s); if (e[2] < 3) continue; for (const t of [-5.5, 5.5]) { if (Math.abs(T.offset(s, t)) < T.HALF + 1.5) continue; const m = new THREE.Matrix4(), p = V(...T.point(s, t, e[2] - .7)); m.compose(p.clone().setY(p.y - 60), new THREE.Quaternion(), V(1.8, 120, 1.8)); all.push(m); } } }
    const frames = new THREE.InstancedMesh(post, mat(0x8a8494, { metalness: .1 }), all.length); all.forEach((m, i) => frames.setMatrixAt(i, m)); frames.frustumCulled = false; scene.add(frames);
  }
  const sum = (jobs, n) => jobs.slice(0, n).reduce((a, j) => a + j[0], 0);
  async function start(trucks) {
    R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; document.body.prepend(R.domElement);
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(68, 1, .3, 5000); const jobs = [[33, () => CITY.build(scene)], [2, () => PLACES.build(scene, hazy)], ...WORLD.build(scene, hazy), [33, () => { TRUCKS.start(scene, { mat, glow, hazy }); if (globalThis.BREAKSHOW) BREAKSHOW.start(scene, { mat }); if (globalThis.PEOPLESHOW) PEOPLESHOW.start(scene, { hazy, glow }); }], [21, () => { if (!T.arena) road(); }], [1, () => FX.start(R, scene, cam, { mat, glow, hazy })], ...trucks.map(f => [23, f])];
    for (let i = 0; i < jobs.length; i++) { LOAD.at('build', sum(jobs, i), sum(jobs), `Building the city and trucks: ${i} of ${jobs.length}`); await LOAD.shown(); jobs[i][1](); }
    const fit = () => { R.setSize(innerWidth, innerHeight); FX.size(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
  }
  function addTruck(k, i, name) { const c = k.cop ? 0xe6eaf2 : k.color || PAINT[i] || PAINT[i - 2], m = TRUCKS.make(c); scene.add(m.g); shown.push(m); m.k = k; if (name) { m.tag = tag(name, c); scene.add(m.tag); } }
  function removeTruck(n) { const m = shown.splice(n, 1)[0]; TRUCKS.gone(m); scene.remove(m.g); if (m.tag) { scene.remove(m.tag); m.tag.material.map.dispose(); m.tag.material.dispose(); } m.g.traverse(x => { if (x.material && x.material !== FX.flameMat) x.material.dispose(); if (x.geometry) x.geometry.dispose(); }); }
  const dress = (n, color) => shown[n].body.color.setHex(color);
  const paint = (n, slot) => shown[n].body.color.setHex(PAINT[slot]);
  function tag(name, color) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), F = STYLE.bold(600) + ' 60px ' + STYLE.font, L = STYLE.tag; x.font = F; c.width = Math.ceil(x.measureText(name).width) + 60; c.height = 92; x.font = F; x.fillStyle = L ? L.bg : 'rgba(13,8,32,.78)'; x.beginPath(); x.roundRect(L ? 3 : 0, L ? 3 : 0, c.width - (L ? 6 : 0), L ? 86 : 92, L ? 4 : 24); x.fill(); if (L && L.line) { x.lineWidth = 5; x.strokeStyle = L.line; x.stroke(); } x.fillStyle = '#' + color.toString(16).padStart(6, '0'); x.fillRect(L ? 8 : 24, L ? 72 : 78, c.width - (L ? 16 : 48), L ? 12 : 6); x.fillStyle = L ? L.ink : '#fff'; x.textBaseline = 'middle'; x.fillText(name, 30, 42);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: !STYLE.on, alphaTest: STYLE.on ? .5 : 0, depthWrite: STYLE.on })); s.wide = c.width / 92; s.renderOrder = 4; return s;
  }
  const eye = V(0, 0, 0), look = V(0, 0, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), tmp = V(0, 0, 0), look2 = V(0, 0, 0), eye2 = V(0, 0, 0), lean = V(0, 1, 0); let prepared = 0, ready = false, first = null, drawn = 0, roofed = false, going = null, high = 5.6, shake = 0, fov = 68, camFar = 14;
  function prepare() {
    const gl = R.getContext(), par = gl.getExtension('KHR_parallel_shader_compile'), made = [], used = new Set(), marked = STYLE.mark(scene, R), fake = { getProgramParameter: (p, n) => n === gl.LINK_STATUS ? true : 0, getProgramInfoLog: () => '', getShaderInfoLog: () => '', deleteProgram: () => {}, createProgram() { const p = Object.getPrototypeOf(gl).createProgram.call(gl); made.push(p); return p; } };
    if (!par) { LOAD.skip('programs'); prepared = 2; return; } const seen = WORLD.places.map(d => d.group.visible); WORLD.places.forEach(d => d.group.visible = true); Object.assign(gl, fake);
    try { R.compile(scene, cam); scene.traverse(o => { for (const m of [].concat(o.material || [])) used.add(m); }); used.forEach(m => m.dispose()); } finally { for (const k in fake) delete gl[k]; WORLD.places.forEach((d, i) => d.group.visible = seen[i]); }
    const t = performance.now(), wait = () => { const n = made.filter(p => gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)).length; LOAD.at('programs', n, made.length, `Preparing the graphics: ${n} of ${made.length}`); if (performance.now() - t < 20000 && n < made.length) return setTimeout(wait, 20); prepared = 2; setTimeout(() => made.forEach(p => gl.deleteProgram(p)), 3000); }; wait();
  }
  function frame(all, mix, dt, time) {
    if (prepared < 2) { if (!prepared) { prepared = 1; prepare(); } if (prepared < 2) return; }
    CITY.shared.uTime.value = time;
    all.forEach((k, n) => {
      const m = shown[n]; m.g.position.set(...k.p0.map((x, i) => x + (k.p[i] - x) * mix)); m.g.quaternion.copy(qa.set(...k.q0).slerp(qb.set(...k.q), mix));
      const f = -(k.v[0] * k.A[2][0] + k.v[2] * k.A[2][2]);
      for (const w of m.wheels) { const s = k.squash[w.i], y = -.25 - PHYS.REST + s + .5; w.h.position.y += (y - w.h.position.y) * Math.min(1, dt * 25); w.h.rotation.y = w.i < 2 ? -k.steer : 0; w.spin.rotation.x -= f / .5 * dt; }
      for (const e of m.jets) {
        const on = k.jets[e.j.on], warn = e.j.kind === 'side' && k.warn === e.j.side; e.power += ((on ? 1 : 0) - e.power) * Math.min(1, dt * (on ? 30 : 16));
        e.fl.visible = e.power > .03; const j = .93 + Math.random() * .14; e.fl.scale.set(e.power * j, e.power * (.9 + Math.random() * .2), e.power * j);
        const h = warn ? .65 + .35 * Math.sin(time * 40) : e.power; e.ember.material.color.setRGB(h, h * .6, h * .3); e.ember.scale.setScalar((e.j.kind === 'tilt' ? .6 : 1) * (warn ? 2.2 + h : 1));
        e.due = on && !k.hid && e.j.kind !== 'tilt' ? Math.min(3, (e.due || Math.random()) + dt * 75) : 0; while (e.due >= 1) { e.due--; const at = m.g.localToWorld(tmp.set(...e.j.at)).toArray(), d = PHYS.turn(k.A, e.j.dir), sp = 28 + Math.random() * 16, r = () => (Math.random() - .5) * 9; FX.puff(at, [k.v[0] + d[0] * sp + r(), k.v[1] + d[1] * sp + r(), k.v[2] + d[2] * sp + r()], 1.1 + Math.random() * 1.3); }
      }
    });
    for (const m of shown) if (m.tag) { const d = m.g.position.distanceTo(cam.position), z = Math.max(.9, d * .034) * (STYLE.rows ? 1.7 : 1); m.tag.visible = !m.k.away && !m.k.hid && d > 19 && d < 420; m.tag.position.copy(m.g.position).addScaledVector(look2.set(...m.k.f.N), 3.9 + z * .6); m.tag.scale.set(z * m.tag.wide, z, 1); }
    const on = all[0].deck; for (const f of WAY.faces) { const far = cam.position.distanceTo(f.p), left = T.ahead(all[0].s, f.at), show = on === f.sg.deck && !all[0].lost && left > -2 && left < 300 && far > 20 && far < (f.sg.keys[0] === 'save' ? 190 : 250); f.m.visible = show; const z = Math.max(1, far / 40); f.m.scale.setScalar(z); f.m.position.copy(f.p).addScaledVector(f.up, (z - 1) * 2.2); f.m.material.opacity = Math.min(1, (far - 20) / 12); }
    for (const k of all) if (k.sparks) { for (let i = 0; i < 9; i++) FX.puff(k.sparks, k.v.map(x => x * .5 + (Math.random() - .5) * 26), .5 + Math.random() * .7); k.sparks = null; }
    if (!T.arena) guideFrame(all[0]); TRUCKS.frame(shown, all, dt, time); if (globalThis.BREAKSHOW) BREAKSHOW.frame(shown, all, dt, time, cam); if (globalThis.PEOPLESHOW) PEOPLESHOW.frame(shown, all, dt, time, cam);
    if (all.length > 1 && all[1].ghost) { const a = shown[0].g.position; shown.forEach((m, n) => { if (!m.k.ghost) return; const c = cam.position, g = m.g.position, ab = look2.copy(a).sub(c), u = Math.max(0, Math.min(1, tmp.copy(g).sub(c).dot(ab) / (ab.lengthSq() || 1))), d = tmp.copy(c).addScaledVector(ab, u).distanceTo(g); m.k.hid = d < (m.k.hid ? 4.6 : 3.8); m.g.visible = !m.k.hid && !m.k.away; }); }
    shown.forEach((m, n) => { if (!n || m.k.ghost) return; const d = m.g.position.distanceTo(cam.position), o = Math.min(1, Math.max(.16, (d - 7) / 5)); if (o === m.seen) return; m.seen = o; m.g.traverse(x => { if (x.material && x.material !== FX.flameMat) { x.material.transparent = o < 1; x.material.opacity = o; } }); });
    const y = all[0], p = shown[0].g.position, sp = Math.hypot(...y.v), away = 1 - Math.exp(-dt * 5), face = tmp.set(...y.A[2]).negate(); if (globalThis.LEVEL && (LEVEL.practice || LEVEL.calm)) { const v = look2.set(...y.v).divideScalar(sp || 1), much = Math.max(0, Math.min(1, (sp - 6) / 12)); if (v.dot(face) > -.3) face.lerp(v, (y.wheels ? .55 : .9) * much).normalize(); } else if (sp > 6) face.lerp(look2.set(...y.v).divideScalar(sp), y.wheels ? .55 : .9).normalize();
    if (!going || y.moved) { going = V(...y.f.T); lean.set(...y.f.N); y.moved = false; high = 5.6; eye.copy(p).addScaledVector(going, -15).addScaledVector(lean, 6); look.copy(p); }
    if (T.arena && !y.lost) {
      lean.lerp(look2.set(...y.f.N), 1 - Math.exp(-dt * 6)).normalize(); if (LEVEL.practice || LEVEL.calm) { const a = going.angleTo(face), most = dt * 2.4; going.lerp(face, a > .01 ? Math.min(away, most / a) : away); } else going.lerp(face, away); going.addScaledVector(lean, -going.dot(lean)).normalize(); const S = SOLID, up = lean.toArray(), base = p.toArray(), head = S.ray(base, up, 7.5), h = Math.min(5.6, (head ? head.d : 9) - .9), top = p.clone().addScaledVector(lean, Math.max(1.8, h)), back = 13.5 + sp * .045 + (y.jets.boost ? 1.6 : 0), dir = going.clone().negate(); let far = back; for (const o of [0, -1.1, 1.1]) { const a = top.clone().addScaledVector(look2.crossVectors(going, lean), o).toArray(), q = S.ray(a, dir.toArray(), back + 1); if (q) far = Math.min(far, Math.max(3.4, q.d - 1)); }
      camFar += (far - camFar) * (1 - Math.exp(-dt * (far < camFar ? (LEVEL.practice || LEVEL.calm ? 7 : 16) : 2.5))); high += (Math.max(1.8, h) - high) * (1 - Math.exp(-dt * (h < high ? 12 : 3))); eye2.copy(p).addScaledVector(going, -camFar).addScaledVector(lean, high).sub(eye); eye.add(eye2).addScaledVector(lean, -eye2.dot(lean) * Math.exp(-dt * 9)); look.copy(p).addScaledVector(going, 9).addScaledVector(lean, 1.6 - (5.6 - high) * .25 + (STYLE.lift || 0) * Math.max(0, Math.min(1, (high - 3.4) / 2.2))); roofed = !!S.ray(base, [0, 1, 0], 45); T.ceiling = roofed ? (y.h || 0) + 14 : 1e9;
    } else if (!y.lost) {
      lean.lerp(look2.set(...y.f.N), away).normalize(); going.lerp(face, away); going.addScaledVector(lean, -going.dot(lean)).normalize();
      let roof = 99; for (let s = -18; s < 16; s += 4) roof = Math.min(roof, T.roof(T.wrap(y.s + s), y.t, .5), TRAFFIC.ceiling(T.wrap(y.s + s), y.t, y.h - 1)); const room = Math.max(2.4, Math.min(5.6, roof - .8 - y.h)); high += (room - high) * (1 - Math.exp(-dt * (room < high ? 9 : 3)));
      const back = 13.5 + sp * .045 + (y.jets.boost ? 1.6 : 0); eye2.copy(p).addScaledVector(going, -back).addScaledVector(lean, high).sub(eye); eye.add(eye2).addScaledVector(lean, -eye2.dot(lean) * Math.exp(-dt * 7)); look.copy(p).addScaledVector(going, 9).addScaledVector(lean, 1.6 - (5.6 - high) * .25 + (STYLE.lift || 0) * Math.max(0, Math.min(1, (high - 3.4) / 2.2)));
      if (y.deck && y.deck.street) { const g = T.locate(eye.x, eye.y, eye.z, y.s), o = T.offset(g.s, g.t), over = Math.abs(o) - (T.HALF - 1.2); if (over > 0 && over < 30 && g.h < 24 && !T.bridge(g.s)) { const m = -Math.sign(o) * over * T.wide(g.s); eye.x += g.f.R[0] * m; eye.y += g.f.R[1] * m; eye.z += g.f.R[2] * m; } }
      roofed = roof < 40;
    } else { eye.x += y.v[0] * dt * .55; eye.z += y.v[2] * dt * .55; look.lerp(p, 1 - Math.exp(-dt * 6)); lean.lerp(look2.set(0, 1, 0), away).normalize(); }
    CITY.shared.uDrop.value.set(y.v[0] * .012, -.9 + y.v[1] * .012, y.v[2] * .012); PLACES.rain.visible = CITY.shared.uRain.value > .02;
    shake += (((y.jets.boost ? .05 : 0) + (y.jets.frontLeft || y.jets.backLeft || y.jets.frontRight || y.jets.backRight ? .06 : 0) + y.hitBy * .22 + (WORLD.shake || 0) * .9) - shake) * Math.min(1, dt * 12);
    cam.position.copy(eye).add(tmp.set((Math.random() - .5) * shake, (Math.random() - .5) * shake, (Math.random() - .5) * shake)); cam.up.copy(lean); cam.lookAt(look);
    const want = 66 + Math.min(16, sp * .2) + (y.jets.boost ? 7 : 0); fov += (want - fov) * Math.min(1, dt * 4); if (Math.abs(cam.fov - fov) > .02) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (free) { cam.up.set(0, 1, 0); cam.position.set(...free[0]); cam.lookAt(...free[1]); } CITY.shared.uCam.value.copy(cam.position);
    const f = { time, dt, mix, you: y, all, cam, eye: cam.position, p, roofed, shown }; WORLD.frame(f);
    FX.frame(f); if (!ready) { first = first || WORLD.warm(() => FX.render(scene, cam)); if (drawn) first[drawn - 1][1](); LOAD.at('draw', sum(first, drawn), sum(first), `Drawing everything once: ${drawn} of ${first.length}`); if (drawn++ < first.length) return; ready = true; document.getElementById('wait').remove(); } FX.render(scene, cam);
  }
  globalThis.DRAW = { start, signs, addTruck, removeTruck, paint, dress, frame, info: () => R.info.render, cam: () => cam, look: (eye, at) => { free = eye ? [eye, at] : null; } };
})();
