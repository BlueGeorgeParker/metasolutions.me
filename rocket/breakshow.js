(function () {
  if (!globalThis.BREAK) return; const V = (x, y, z) => new THREE.Vector3(x, y, z), MOST = NUM.breakable.most, r = n => (Math.random() - .5) * n, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), one = V(1, 1, 1), AT = { left: [-1.5, .4, .6], right: [1.5, .4, .6], nose: [0, .5, -4.7], tail: [0, .3, 4.6] }; let boxes, beams, scorched = new Map();
  const place = (k, l) => [0, 1, 2].map(i => k.p[i] + k.A[0][i] * l[0] + k.A[1][i] * l[1] + k.A[2][i] * l[2]), NAME = { left: 'Left jets broken', right: 'Right jets broken', tail: 'Rocket boosters broken' }, FIXED = { left: 'Left jets fixed', right: 'Right jets fixed', nose: 'Nose fixed', tail: 'Rocket boosters fixed' };
  function card() {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; x.fillStyle = '#c08a50'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#ecd9a8'; x.fillRect(50, 0, 28, 128); x.strokeStyle = '#7c5228'; x.lineWidth = 7; x.strokeRect(3, 3, 122, 122); x.fillStyle = '#5c3a1c'; x.beginPath(); x.moveTo(104, 78); x.lineTo(116, 96); x.lineTo(92, 96); x.fill(); x.fillRect(100, 96, 8, 16); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function start(scene, { mat }) {
    const h = NUM.breakable.half, g = new THREE.BoxGeometry(h * 2, h * 2, h * 2); boxes = new THREE.InstancedMesh(g, mat(0xffffff, { map: card(), emissive: 0xffa040, emissiveIntensity: .28 }), MOST); boxes.castShadow = true;
    const c = new THREE.CylinderGeometry(.22, .3, 16, 8, 1, true), col = []; c.translate(0, 8, 0); for (let i = 0; i < c.attributes.position.count; i++) { const f = Math.pow(1 - c.attributes.position.getY(i) / 16, 1.5) * .55; col.push(f, f * .72, f * .25); } c.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); beams = new THREE.InstancedMesh(c, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), MOST); beams.renderOrder = 3;
    for (const x of [boxes, beams]) { x.frustumCulled = false; for (let i = 0; i < MOST; i++) x.setMatrixAt(i, m4.makeScale(0, 0, 0)); scene.add(x); }
    const d = document.createElement('div'); d.id = 'harm'; d.innerHTML = '<svg viewBox="0 0 43 86"><g transform="translate(43,0) rotate(90)"><path data-p="nose" d="M20 6H12Q4 6 4 14V29Q4 37 12 37H20Z"/><path data-p="left" d="M23 25H62V37H23Z"/><path data-p="right" d="M23 6H62V18H23Z"/><path data-p="tail" d="M65 6H74V11H82V18H74V25H82V32H74V37H65Z"/></g></svg>'; document.body.append(d);
    BREAK.told = told; const paid = HUD.paid; HUD.paid = (o, me, who) => o.what === 'repair' ? o.id === me && bill(o) : paid(o, me, who);
  }
  function told(k, what, x) {
    const mine = k === G.you, c = DRAW.cam().position, near = Math.hypot(k.p[0] - c.x, k.p[1] - c.y, k.p[2] - c.z) < 260;
    if (near && what === 'broke') { const p = place(k, AT[x]); for (let i = 0; i < 7; i++) FX.black(p, [k.v[0] * .6 + r(9), k.v[1] * .6 + 3 + r(5), k.v[2] * .6 + r(9)], .9 + Math.random() * .8, 1.5); for (let i = 0; i < 26; i++) FX.puff(p, [k.v[0] * .7 + r(24), k.v[1] + 5 + r(14), k.v[2] * .7 + r(24)], .8); SOUND.smash(k); }
    if (near && what === 'wreck') { for (let i = 0; i < 34; i++) FX.black(place(k, [r(3), r(3), r(9)]), [k.v[0] * .5 + r(20), 5 + Math.random() * 12, k.v[2] * .5 + r(20)], 1.2 + Math.random() * 1.6, 2.6 + Math.random() * 2); for (let i = 0; i < 90; i++) FX.puff(place(k, [r(3), r(3), r(9)]), [k.v[0] * .5 + r(34), 6 + Math.random() * 18, k.v[2] * .5 + r(34)], i % 3 ? .9 : 2.4); SOUND.smash(k); }
    if (!mine) return;
    if (what === 'broke') HUD.pop(x === 'nose' ? `Nose bent: it pulls ${k.pull < 0 ? 'left' : 'right'}` : NAME[x], 0, false); if (what === 'spilt') HUD.pop(LEVEL_BUS() ? x > 1 ? x + ' passengers fell out' : 'A passenger fell out' : x > 1 ? x + ' boxes fell out' : 'A box fell out', 0, false); if (what === 'wreck') { SOUND.thump(12); HUD.say('Wrecked', 2.4); } if (what === 'fixed' && x !== 'new' && JOB.race) HUD.pop(x === 'all' ? 'Truck repaired' : FIXED[x], 0, true);
  }
  function bill(o) {
    const d = o.other, name = d.part === 'new' ? 'New truck' : d.part === 'all' ? 'Truck repaired' : FIXED[d.part]; if (o.n) SOUND.pay(o.n);
    HUD.pop(name + (!d.bill ? d.insured ? ': insurance paid' : '' : -o.n < d.bill ? o.n ? ': that was all you had' : ': free, you have no money' : d.insured ? ': insurance paid the rest' : ''), o.n, !o.n);
  }
  const LEVEL_BUS = () => !!(globalThis.JOB && JOB.fares);
  const tint = v => v <= 0 ? '#ff4a66' : v > .99 ? '#7dffb0' : v > .5 ? '#ffe08a' : '#ff9a4a';
  function frame(shown, all, dt, time, cam) {
    const L = LEVEL_BUS() ? [] : BREAK.items; for (let i = 0; i < MOST; i++) { const o = L[i]; if (!o) { if (i >= (frame.last || 0)) break; boxes.setMatrixAt(i, m4.makeScale(0, 0, 0)); beams.setMatrixAt(i, m4); continue; } const p = V(...o.p), left = Math.min(1, (NUM.breakable.lie - o.age) * .5); boxes.setMatrixAt(i, m4.compose(p, q.setFromAxisAngle(up, o.turn), V(left, left, left))); beams.setMatrixAt(i, m4.compose(p, q, V(1, o.still ? 1 : .35, 1))); } if (frame.last || L.length) boxes.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true; frame.last = L.length;
    shown.forEach((m, n) => {
      const k = all[n]; if (!k || k.away) return; const burnt = !!k.wrecked; if (burnt !== !!scorched.get(m)) { scorched.set(m, burnt); m.body.color.setHex(burnt ? 0x1a1518 : m.hex); } const parts = BREAK.parts(k); for (const g of m.gimbals) g.visible = parts.tail > 0;
      if (m.g.position.distanceTo(cam.position) > 260) return; const puff = (l, rate, size) => { if (Math.random() < rate * dt) FX.black(place(k, l), [k.v[0] * .8 + r(2), k.v[1] * .8 + 2.5, k.v[2] * .8 + r(2)], .8 + Math.random() * .7, size); };
      if (burnt) { puff([r(2), 1, r(8)], 38, 2.6); if (Math.random() < 30 * dt) FX.puff(place(k, [r(3), 1, r(8)]), [r(6), 7, r(6)], 2); } else for (const p of BREAK.PARTS) if (parts[p] <= 0) { puff(AT[p], 13, 1.25); if (Math.random() < 5 * dt) FX.puff(place(k, AT[p]), [k.v[0] + r(9), k.v[1] + 3, k.v[2] + r(9)], .8); } else if (parts[p] < .5) puff(AT[p], 4, .8);
    });
    const y = BREAK.parts(all[0]); for (const e of document.querySelectorAll('#harm path')) { const v = y[e.dataset.p], c = tint(v); if (e.dataset.c !== c) { e.dataset.c = c; e.style.fill = c; e.setAttribute('class', v <= 0 ? 'gone' : ''); } }
  }
  globalThis.BREAKSHOW = { start, frame };
})();
