var KEEPER = (function () {
'use strict';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SKIN = '#dba27c', BURNT = '#cc7a58', NOSE = '#c4503c', HAIR = '#b9ad98', HAIR2 = '#ddd2bb', SHIRT = '#e4d8bd', VEST = '#2f6158', BACK = '#8c5a3a', TROU = '#5a4a3e', BOOT = '#3b2a20', HAT = '#6b4c34', BAND = '#8f2a2b', BRASS = '#d6a63e', TIE = '#a5302c';
const BONES = {
  root: [null, 0, 0, 0], legs: ['root', 0, 0.8, -0.05], chest: ['root', 0, 0.95, -0.05], head: ['chest', 0, 1.43, 0.08], tash: ['head', 0, 1.53, 0.30], browL: ['head', 0.06, 1.78, 0.24], browR: ['head', -0.06, 1.78, 0.24], hat: ['head', 0, 1.83, 0.07],
  armL: ['chest', 0.19, 1.34, 0.02], armR: ['chest', -0.19, 1.34, 0.02], handL: ['root', 0.37, 1.0, 0.36], handR: ['root', -0.37, 1.0, 0.36]
};
const HEAD = [0, 1.42, 0.09], BIG = 1.34;
const NAMES = Object.keys(BONES), IDX = {}; NAMES.forEach((n, i) => { IDX[n] = i; });
function sculpt() {
  const { ball, egg, cone, tube, box, ring, custom, moved, mesh, locks, onto } = SDF, out = [];
  const add = (list, cell, o) => { const g = mesh(list, Object.assign({ cell: cell * 1.35, bones: IDX, nb: NAMES.length, tau: 0.04 }, o)); out.push(g); for (const h of (o && o.hair) || []) out.push(locks(g, h)); return g; };
  const hs = l => moved(l, [0, 0, 0], BIG, HEAD);
  const body = [
    ...tube([[0, 0.80, -0.07], [0, 0.98, -0.065], [0, 1.18, -0.03], [0, 1.33, 0.02]], [0.15, 0.158, 0.160, 0.115], { b: 'chest', c: VEST, m: 1, k: 0.05, n: [0.005, 14] }),
    egg([0, 1.0, 0.02], [0.155, 0.14, 0.135], { b: 'chest', c: VEST, m: 1, k: 0.07 }),
    cone([-0.165, 1.345, 0.01], [0.165, 1.345, 0.01], 0.066, 0.066, { b: 'chest', c: SHIRT, m: 1, k: 0.05 }),
    ring([0, 1.40, 0.055], 0.078, 0.075, 0.024, { b: 'chest', c: SHIRT, m: 1, k: 0.02 }, [0.35, 0, 0])
  ];
  const arm = s => { const L = s > 0 ? 'L' : 'R'; return [
    ...tube([[0.19 * s, 1.335, 0.01], [0.32 * s, 1.24, -0.01], [0.415 * s, 1.11, 0.01]], [0.076, 0.068, 0.062], { b: 'arm' + L, c: SHIRT, m: 1, k: 0.04, n: [0.009, 15] }),
    ...tube([[0.415 * s, 1.11, 0.01], [0.415 * s, 1.05, 0.17], [0.38 * s, 1.0, 0.345]], [0.062, 0.062, 0.058], { b: ['arm' + L, 'hand' + L], c: SHIRT, m: 1, k: 0.03, n: [0.009, 15] }),
    cone([0.325 * s, 1.236, -0.01], [0.342 * s, 1.215, -0.008], 0.077, 0.075, { b: 'arm' + L, c: BAND, m: 1, k: 0.006 }),
    cone([0.383 * s, 1.0, 0.335], [0.376 * s, 0.99, 0.375], 0.062, 0.060, { b: 'hand' + L, c: '#f3ead2', m: 1, k: 0.004 })
  ]; };
  const hand = s => { const L = s > 0 ? 'L' : 'R', o = { b: 'hand' + L, c: SKIN, k: 0.022 }, P = [
    cone([0.375 * s, 0.995, 0.37], [0.37 * s, 0.985, 0.43], 0.036, 0.044, o), egg([0.365 * s, 0.975, 0.47], [0.062, 0.036, 0.068], o)];
    for (const [a, b, z] of [[-0.045, -0.075, 0.585], [-0.016, -0.027, 0.612], [0.016, 0.026, 0.606], [0.044, 0.072, 0.575]]) P.push(...tube([[(0.365 - a) * s, 0.980, 0.51], [(0.365 - (a + b) / 2) * s, 0.985, (0.51 + z) / 2 + 0.01], [(0.365 - b) * s, 0.950, z]], [0.021, 0.021, 0.019], Object.assign({}, o, { k: 0.010 }), 2), ball([(0.365 - b) * s, 0.949, z + 0.003], 0.0195, Object.assign({}, o, { c: BURNT, k: 0.012 })));
    P.push(...tube([[0.32 * s, 0.97, 0.45], [0.275 * s, 0.968, 0.475], [0.25 * s, 0.952, 0.525]], [0.028, 0.024, 0.021], o, 2)); return P; };
  const paints = [
    custom((x, y, z) => z < 0 ? 1 : Math.max(Math.abs(x) - Math.max(0, y - 1.15) * 0.42, 1.15 - y), [-0.2, 1.1, 0, 0.2, 1.5, 0.4], { op: 'paint', c: SHIRT, m: 1 }),
    box([0, 1.0, 0.2], [0.005, 0.17, 0.2], 0.002, { op: 'paint', c: '#173630', m: 1 }),
    custom((x, y, z) => z > -0.05 ? 1 : Math.abs(x) - 0.17, [-0.2, 0.7, -0.4, 0.2, 1.4, -0.05], { op: 'paint', c: BACK, m: 1 }),
    box([0.085, 1.06, 0.2], [0.042, 0.008, 0.2], 0.003, { op: 'paint', c: '#173630', m: 1 }, [0, 0, 0.12]), box([-0.085, 1.06, 0.2], [0.042, 0.008, 0.2], 0.003, { op: 'paint', c: '#173630', m: 1 }, [0, 0, -0.12])
  ];
  add([...body, ...arm(1), ...arm(-1), ...paints], 0.017); add([...hand(1), ...hand(-1)], 0.0085);
  const legs = []; for (const s of [1, -1]) legs.push(...tube([[0.08 * s, 0.84, -0.07], [0.10 * s, 0.5, -0.03], [0.11 * s, 0.16, -0.06]], [0.098, 0.076, 0.07], { b: 'legs', c: TROU, m: 1, k: 0.02, n: [0.007, 16] }), cone([0.11 * s, 0.26, -0.06], [0.11 * s, 0.08, -0.06], 0.08, 0.075, { b: 'root', c: BOOT, m: 3, k: 0.006 }), cone([0.11 * s, 0.065, -0.05], [0.125 * s, 0.055, 0.12], 0.065, 0.055, { b: 'root', c: BOOT, m: 3, k: 0.04 })); add(legs, 0.022);
  const bits = onto(body, [[0, 1.10, 0.4], [0, 1.02, 0.4], [0, 0.94, 0.4], [0, 0.87, 0.4]], 0.004).map(p => ball(p, 0.014, { b: 'chest', c: BRASS, m: 5, k: 0 }));
  bits.push(...tube(onto(body, [[0.005, 1.02, 0.4], [0.045, 0.975, 0.4], [0.09, 0.985, 0.4], [0.115, 1.055, 0.4]], 0.007), [0.0075, 0.0075, 0.0075, 0.0075], { b: 'chest', c: '#f0c24a', m: 5, k: 0.002 }));
  const t = onto(body, [[0, 1.335, 0.5]], 0.018)[0]; for (const s of [1, -1]) bits.push(egg([t[0] + 0.052 * s, t[1] + 0.004, t[2] + 0.004], [0.052, 0.025, 0.016], { b: 'chest', c: TIE, m: 1, k: 0.006 }, [0, 0.35 * s, 0.22 * s]), ...tube([[t[0], t[1], t[2]], [t[0] + 0.022 * s, t[1] - 0.05, t[2] + 0.012], [t[0] + 0.03 * s, t[1] - 0.105, t[2] + 0.004]], [0.011, 0.012, 0.015], { b: 'chest', c: TIE, m: 1, k: 0.004 }, 2)); bits.push(ball(t, 0.021, { b: 'chest', c: TIE, m: 1, k: 0.004 }));
  add(bits, 0.0075, { ao: body });
  const H = { b: 'head', c: SKIN, k: 0.05 }, both = f => [f(1), f(-1)];
  const skull = hs([
    cone([0, -0.09, -0.045], [0, 0.03, -0.01], 0.05, 0.052, { b: 'head', c: BURNT, k: 0.03 }), ball([0, -0.05, 0.012], 0.019, { b: 'head', c: BURNT, k: 0.02 }),
    egg([0, 0.185, 0], [0.108, 0.155, 0.122], H), egg([0, 0.055, 0.040], [0.088, 0.070, 0.085], Object.assign({}, H, { k: 0.06 })), egg([0, 0.004, 0.108], [0.044, 0.034, 0.034], Object.assign({}, H, { k: 0.035 })),
    ...both(s => egg([0.070 * s, 0.128, 0.082], [0.042, 0.036, 0.042], { b: 'head', c: BURNT, k: 0.05 })),
    cone([-0.07, 0.232, 0.092], [0.07, 0.236, 0.092], 0.025, 0.025, Object.assign({}, H, { k: 0.035 })),
    cone([0, 0.205, 0.118], [0.004, 0.135, 0.195], 0.019, 0.034, { b: 'head', c: BURNT, k: 0.03 }), egg([0.006, 0.102, 0.222], [0.060, 0.052, 0.056], { b: 'head', c: NOSE, k: 0.034 }),
    ...both(s => ball([0.047 * s, 0.098, 0.182], 0.027, { b: 'head', c: NOSE, k: 0.024 })),
    ...both(s => egg([0.128 * s, 0.150, -0.012], [0.020, 0.056, 0.040], { b: 'head', c: BURNT, k: 0.016 }, [0, 0.55 * s, -0.2 * s])),
    ...both(s => ball([0.047 * s, 0.188, 0.142], 0.034, { op: 'sub', b: 'head', k: 0.024 })),
    ...both(s => egg([0.05 * s, 0.150, 0.12], [0.036, 0.011, 0.05], { op: 'paint', c: '#b0604a', soft: 0.02 })),
    egg([0, 0.040, 0.125], [0.034, 0.011, 0.045], { op: 'paint', c: '#3a1618', soft: 0.003 }), cone([-0.024, 0.026, 0.128], [0.024, 0.026, 0.128], 0.011, 0.011, { b: 'head', c: '#b9604c', k: 0.008 }),
    egg([0, -0.012, 0.142], [0.005, 0.016, 0.02], { op: 'paint', c: '#a4664c', soft: 0.008 })
  ]);
  add(skull, 0.0125);
  const strand = [0.010, 60, 8, 60], F = { m: 2, k: 0.03, n: strand };
  const chops = hs([
    egg([0, 0.13, -0.062], [0.116, 0.115, 0.082], { b: 'head', c: HAIR, fur: 0.055, ...F }),
    ...both(s => cone([0.112 * s, 0.175, 0.022], [0.096 * s, 0.050, 0.070], 0.022, 0.044, { b: 'head', c: s > 0 ? HAIR : HAIR2, fur: 0.055, ...F }))
  ]);
  add(chops, 0.015, { ao: [...chops, ...skull], hair: [{ count: 700, seed: 11, width: 0.017, tip: 1.2, dir: (x, y, z, a, b, c) => [a * 1.0, -0.75, c * 0.4 - 0.15] }] });
  const tash = hs([
    ...tube([[0.006, 0.070, 0.205], [0.075, 0.052, 0.198], [0.140, 0.030, 0.150], [0.200, 0.055, 0.125], [0.214, 0.110, 0.125], [0.182, 0.130, 0.130]], [0.022, 0.036, 0.028, 0.016, 0.010, 0.005], { b: 'tash', c: HAIR2, m: 2, k: 0.018, n: [0.006, 50, 14, 50] }, 4),
    ...tube([[-0.006, 0.070, 0.205], [-0.075, 0.050, 0.198], [-0.140, 0.024, 0.150], [-0.202, 0.044, 0.125], [-0.220, 0.098, 0.125], [-0.190, 0.122, 0.130]], [0.022, 0.036, 0.028, 0.016, 0.010, 0.005], { b: 'tash', c: HAIR2, m: 2, k: 0.018, n: [0.006, 50, 14, 50] }, 4),
    ...tube([[0.020, 0.236, 0.128], [0.058, 0.268, 0.124], [0.108, 0.246, 0.090]], [0.013, 0.022, 0.009], { b: 'browL', c: HAIR, m: 2, k: 0.012, n: [0.006, 50] }),
    ...tube([[-0.018, 0.222, 0.134], [-0.058, 0.234, 0.130], [-0.108, 0.224, 0.092]], [0.014, 0.024, 0.010], { b: 'browR', c: HAIR, m: 2, k: 0.012, n: [0.006, 50] })
  ]);
  add(tash, 0.0105, { ao: [...tash, ...skull] });
  const y0 = 0.268, wave = (x, z) => { const a = Math.atan2(x, z), q = Math.hypot(x, z); return Math.max(0, q - 0.11) * (0.34 * Math.cos(2 * a + 1.45) + 0.16 * Math.sin(3 * a) + 0.12); };
  const hat = hs([
    custom((x, y, z) => { const q = Math.hypot(x, z) - 0.245, h = Math.abs(y - y0 - wave(x, z)) - 0.002; return (Math.hypot(Math.max(q, 0), Math.max(h, 0)) - 0.010) * 0.8; }, [-0.27, 0.18, -0.27, 0.27, 0.40, 0.27], { b: 'hat', c: HAT, m: 3, k: 0.02 }),
    ...tube([[0, y0 + 0.01, -0.005], [0.004, y0 + 0.08, -0.008], [0.016, y0 + 0.15, -0.016], [0.030, y0 + 0.200, -0.026]], [0.120, 0.112, 0.103, 0.088], { b: 'hat', c: HAT, m: 3, k: 0.02, n: [0.008, 14] }),
    egg([0.03, y0 + 0.300, -0.02], [0.035, 0.055, 0.115], { op: 'sub', b: 'hat', c: '#4c3524', k: 0.05 }),
    ring([0.001, y0 + 0.040, -0.006], 0.113, 0.113, 0.018, { b: 'hat', c: BAND, m: 1, k: 0.004, n: [0.003, 24] }),
    ball([-0.055, y0 + 0.125, 0.09], 0.017, { op: 'paint', c: '#20140e' })
  ]);
  add(hat, 0.0125, { ao: [...hat, ...skull] });
  const lens = hs([
    cone([-0.047, 0.188, 0.120], [-0.050, 0.186, 0.160], 0.036, 0.034, { b: 'head', c: '#5a3a22', m: 3, k: 0.004 }), cone([-0.050, 0.186, 0.165], [-0.053, 0.184, 0.205], 0.028, 0.031, { b: 'head', c: BRASS, m: 5, k: 0.004 }),
    cone([-0.053, 0.184, 0.226], [-0.054, 0.1838, 0.26], 0.022, 0.022, { op: 'sub', b: 'head', c: '#2c5a60', k: 0.002 }), ring([-0.053, 0.184, 0.212], 0.030, 0.030, 0.009, { b: 'head', c: '#f0c24a', m: 5, k: 0.003 }, [1.57, 0, 0]), ring([0, 0.205, 0.0], 0.115, 0.128, 0.007, { b: 'head', c: '#4a2f1e', m: 3, k: 0.002 }, [0.05, 0, 0])
  ]);
  add(lens, 0.0085, { ao: [...lens, ...skull] });
  return join(out);
}
function join(list) {
  const n = list.reduce((a, g) => a + g.attributes.position.count, 0), G = {}, I = []; for (const [k, s, T] of [['position', 3, Float32Array], ['normal', 3, Float32Array], ['color', 3, Float32Array], ['aFx', 4, Float32Array], ['skinIndex', 4, Uint16Array], ['skinWeight', 4, Float32Array]]) { const a = new T(n * s); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } G[k] = [a, s]; } let o = 0; for (const g of list) { for (const i of g.index.array) I.push(i + o); o += g.attributes.position.count; } return { G, I: Uint32Array.from(I) };
}
function eye(p, r, shut) {
  const g = new THREE.Group(), t = LOOK.tint, white = new THREE.Mesh(t(new THREE.SphereGeometry(r, 14, 10), '#f3ecd8', 8), LOOK.solid), pupil = new THREE.Mesh(t(new THREE.SphereGeometry(r * 0.40, 8, 6), '#08070a', 5), LOOK.solid), turn = new THREE.Group(), lid = t(new THREE.SphereGeometry(r * 1.14, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#c98a68', 0), up = new THREE.Mesh(lid, LOOK.solid), low = new THREE.Mesh(lid, LOOK.solid);
  pupil.scale.z = 0.4; pupil.position.z = r * 0.9; turn.add(white, pupil); low.scale.y = -1; g.add(turn, up, low); g.position.set(...p); g.userData = { look(x, y, s) { turn.rotation.set(-y, x, 0); const o = shut * (1 - s); up.rotation.x = 1.25 - 2.5 * o; low.rotation.x = 0.55 - 0.85 * s; } }; return g;
}
function make() {
  const D = window.KEEPER_BAKED ? unpack(KEEPER_BAKED) : sculpt(), g = new THREE.BufferGeometry(); for (const k in D.G) g.setAttribute(k, new THREE.BufferAttribute(D.G[k][0], D.G[k][1])); g.setIndex(new THREE.BufferAttribute(D.I, 1));
  const bones = NAMES.map(n => { const b = new THREE.Bone(); b.name = n; return b; }), B = {}; NAMES.forEach((n, i) => { const [up, x, y, z] = BONES[n]; B[n] = bones[i]; if (up) { const q = BONES[up]; bones[IDX[up]].add(bones[i]); bones[i].position.set(x - q[1], y - q[2], z - q[3]); } });
  const m = new THREE.SkinnedMesh(g, LOOK.skin), all = new THREE.Group(); m.add(B.root); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; all.add(m);
  const at = (x, y, z) => [x * BIG + HEAD[0] - BONES.head[1], y * BIG + HEAD[1] - BONES.head[2], z * BIG + HEAD[2] - BONES.head[3]], e = eye(at(0.047, 0.187, 0.126), 0.031 * BIG, 0.60); B.head.add(e);
  let t = 0, yaw = 0, tilt = 0, blink = 2, glad = 0, nod = 0, say = 0, mouth = 0; const v = V(), near = (a, b, k) => a + (b - a) * k;
  const him = { all, B, glad(s = 1) { glad = s; }, nod() { nod = 1; }, say(s) { say = s; },
    step(dt, who) {
      t += dt; glad = Math.max(0, glad - dt * 0.7); nod = Math.max(0, nod - dt * 1.6); blink -= dt; if (blink < -0.16) blink = 1.5 + 4 * Math.abs(Math.sin(t * 7.3)); const k = 1 - Math.exp(-dt * 3.5);
      all.updateMatrixWorld(); v.copy(who); all.worldToLocal(v); v.y -= 1.68; v.z -= 0.2; const far = Math.hypot(v.x, v.z), a = Math.atan2(v.x, v.z), seen = Math.abs(a) < 1.9 && far < 14, y = seen ? Math.max(-0.95, Math.min(0.95, a)) : 0.5 * Math.sin(t * 0.23), p = seen ? Math.max(-0.35, Math.min(0.4, Math.atan2(v.y, far))) : -0.12;
      yaw = near(yaw, y, k); tilt = near(tilt, p, k); const breath = Math.sin(t * 1.7);
      B.chest.rotation.set(0.012 * breath, yaw * 0.12, 0.012 * Math.sin(t * 0.6)); B.chest.position.y = BONES.chest[2] + 0.004 * breath;
      B.head.rotation.set(0.06 - tilt + 0.22 * Math.sin(nod * Math.PI * 2) * nod, yaw * 0.85, 0.07 + 0.05 * Math.sin(t * 0.37) + 0.1 * yaw); B.hat.rotation.set(-0.13 - 0.25 * glad, 0, -0.10); B.hat.position.y = BONES.hat[2] - BONES.head[2] + 0.05 * glad;
      B.tash.rotation.set(0, 0, 0.05 * Math.sin(t * 1.1) * Math.sin(t * 0.31) + 0.12 * glad * Math.sin(t * 19) + 0.10 * mouth * Math.sin(t * 13)); mouth = near(mouth, say, 1 - Math.exp(-dt * 14)); B.tash.position.y = BONES.tash[2] - BONES.head[2] + 0.020 * mouth * Math.sin(t * 23) * Math.sin(t * 9.1 + 1); B.head.rotation.x += 0.05 * mouth * Math.sin(t * 6.3);  B.browL.position.y = BONES.browL[2] - BONES.head[2] + 0.012 * Math.max(0, Math.sin(t * 0.5)) + 0.03 * glad; B.browR.position.y = BONES.browR[2] - BONES.head[2] + 0.02 * glad;
      e.userData.look(Math.max(-0.5, Math.min(0.5, (seen ? a : y) - yaw * 0.97)), 0.1 * Math.sin(t * 0.9), blink < 0 ? 1 : 0);
    } }; him.step(0.001, V(0, 1.7, 4)); return him;
}
const KEEP = { position: [Int16Array, 8000], normal: [Int8Array, 127], color: [Uint8Array, 255], aFx: [Uint8Array, 28], skinIndex: [Uint8Array, 1], skinWeight: [Uint8Array, 255] };
const text = a => { const b = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
function pack(D) { const o = { I: text(D.I) }; for (const k in KEEP) { const [T, m] = KEEP[k], a = D.G[k][0], b = new T(a.length); for (let i = 0; i < a.length; i++) b[i] = Math.round(a[i] * m); o[k] = text(b); } return o; }
function unpack(o) { const G = {}; for (const k in KEEP) { const [T, m] = KEEP[k], a = new T(bytes(o[k])), s = k === 'position' || k === 'normal' || k === 'color' ? 3 : 4; G[k] = [k === 'skinIndex' ? new Uint16Array(a) : Float32Array.from(a, x => x / m), s]; } const w = G.skinWeight[0]; for (let i = 0; i < w.length; i += 4) { const t = w[i] + w[i + 1] + w[i + 2] + w[i + 3] || 1; for (let j = 0; j < 4; j++) w[i + j] /= t; } return { G, I: new Uint32Array(bytes(o.I)) }; }
return { make, sculpt, pack, BONES };
})();
