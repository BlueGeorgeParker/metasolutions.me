/* The place: ground, sky, fence, gate, troughs, shelter, grass and straw. Everything is in metres. The gate stands at z = 0 and the sty runs back to z = -30. */
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise } from './pig.js?v=c546731e';

const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, t) => a + (b - a) * t;
let seed = 7; const R = (a = 1, b) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const r = seed / 4294967296; return b === undefined ? r * a : a + r * (b - a); };
export const STY = { w: 11, back: -30, gate: 2.6, water: -.085 };
const TURN = 3.927, AT = .6309 - TURN, SUN = new THREE.Vector3(Math.cos(AT) * Math.cos(.3758), Math.sin(.3758), Math.sin(AT) * Math.cos(.3758));    // the sky picture is turned so open sky is behind the gate; the light comes from where the sun is in it

/* ---------- the lie of the ground ---------- */
const inside = (x, z) => S(1.2, -.6, Math.max(Math.abs(x) - STY.w, z, STY.back - z)), path = (x, z) => S(2.6, 1.1, Math.abs(x - Math.sin(z * .22) * .7 * S(0, 8, z))) * S(-1, 1, z);
export const muddy = (x, z) => Math.min(1, Math.max(inside(x, z), path(x, z)) * (.75 + .5 * noise(x * .7, z * .7)));
export function ground(x, z) {
  const m = Math.max(inside(x, z), path(x, z)), f = noise(x * .11 + 9, z * .11) * .5 + noise(x * .3, z * .3 + 4) * .28, lumps = noise(x * 1.1, z * 1.1) * .11 + noise(x * 2.7 + 3, z * 2.7) * .055 + noise(x * 6.3, z * 6.3) * .02;
  const ruts = path(x, z) * -.07 * (S(.35, .1, Math.abs(Math.abs(x - Math.sin(z * .22) * .7 * S(0, 8, z)) - .75)));
  return L(f * .5 - .2, f * .2 - .155 + ruts, m) + lumps * L(.45, 1, m);
}

/* ---------- pictures for the materials ---------- */
const T = new THREE.TextureLoader(), pic = (f, colour) => { const t = T.load('assets/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };

function groundStuff(fades) {
  const m = new THREE.MeshStandardMaterial({ map: pic('mud/diff.webp', true), normalMap: pic('mud/nor.webp'), roughness: .95, metalness: 0, transparent: !!fades }), leaf = pic('leaves/diff.webp', true), leafN = pic('leaves/nor.webp');
  m.onBeforeCompile = s => {
    s.uniforms.leaf = { value: leaf }; s.uniforms.leafN = { value: leafN }; s.uniforms.water = { value: STY.water };
    s.vertexShader = 'attribute float mud; varying float vMud; varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMud = mud; vAt = position;');
    s.fragmentShader = 'uniform sampler2D leaf, leafN; uniform float water; varying float vMud; varying vec3 vAt; float gMud, gWet;\nfloat hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }\nvec3 two(sampler2D t, vec2 u){ float k = smoothstep(.35, .65, ns(u * .9 + 3.)); vec2 v = mat2(.8, .6, -.6, .8) * u * .83 + 7.3; return mix(texture2D(t, u).rgb, texture2D(t, v).rgb, k); }\n' + s.fragmentShader
      .replace('#include <map_fragment>', `vec2 U = vAt.xz / 2.3, G = vAt.xz / 2.9; vec3 A = two(map, U), C = two(leaf, G); float green = clamp((C.g - max(C.r, C.b) * .97) * 22., 0., 1.); vec3 soil = mix(vec3(dot(C, vec3(.33))), C, .35) * vec3(.95, .86, .55); C = mix(soil, C * vec3(1.05, 1.05, .6), green); C = mix(C, vec3(.2, .19, .07) * (.6 + .8 * ns(vAt.xz * 9.)), .45);
        gMud = smoothstep(.35, .62, vMud + (ns(vAt.xz * 5.) - .5) * .35 - green * .12); gWet = smoothstep(.1, .0, vAt.y - water + (ns(vAt.xz * 3.1) - .5) * .05) * gMud; gWet = max(gWet, gMud * .45 * smoothstep(.5, .8, ns(vAt.xz * .45 + 5.)));
        vec3 D = mix(C, A * vec3(1.02, .88, .72), gMud) * (.82 + .36 * ns(vAt.xz * .3)); diffuseColor.rgb *= D * mix(1., .5, gWet); ${fades ? 'diffuseColor.a = smoothstep(74., 30., length(vAt.xz - vec2(0., -6.)));' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .3, gWet * .95);')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN = mix(two(leafN, G), two(normalMap, U), gMud) * 2. - 1.; mapN.xy *= normalScale * mix(1.25, .7, gWet); normal = normalize(tbn * mapN);');
  }; m.customProgramCacheKey = () => fades ? 'far' : 'near'; m.normalScale.set(1.25, 1.25); return m;
}
function makeGround(scene) {
  const stuff = groundStuff(), far = groundStuff(true), lay = (x0, x1, z0, z1, step, drop, edge) => { const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), p = g.attributes.position, mud = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, ground(x, z) - (drop ? drop(x, z) : 0)); mud[i] = Math.max(inside(x, z), path(x, z)); } g.setAttribute('mud', new THREE.BufferAttribute(mud, 1)); g.computeVertexNormals(); const o = new THREE.Mesh(g, edge ? far : stuff); o.receiveShadow = true; if (edge) o.renderOrder = -1; scene.add(o); };
  lay(-20, 20, -38, 26, .16); lay(-90, 90, -96, 84, 1.5, (x, z) => Math.abs(x) < 18 && z > -36 && z < 24 ? 1.2 : 0, true);
  const w = new THREE.Mesh(new THREE.PlaneGeometry(40, 64).rotateX(-Math.PI / 2).translate(0, STY.water, -6), new THREE.MeshPhysicalMaterial({ color: '#2b2118', roughness: .06, metalness: 0, transparent: true, opacity: .86, normalMap: pic('mud/nor.webp'), normalScale: new THREE.Vector2(.02, .02) })); w.receiveShadow = true; scene.add(w);
}

/* ---------- timber: every board is cut from one board of the scanned wall, so the grain runs along it ---------- */
const EDGE = [.0, .118, .235, .352, .463, .578, .694, .81, .925];
function board(w, h, l, place, { sag = 0, rough = .006, tone = 1, taper = 0 } = {}) {                       // w across, h thick, l long (along z before placing)
  const n = Math.max(1, Math.round(l / .35)), g = new THREE.BoxGeometry(w, h, l, 2, 1, n), p = g.attributes.position, N = g.attributes.normal, u = g.attributes.uv, k = Math.floor(R(8)), a = EDGE[k] + .012, b = EDGE[k + 1] - .012, off = R(1), s = R(100), c = new Float32Array(p.count * 3), t = tone * R(.8, 1.12), warm = R(-.03, .05), flip = R() < .5;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), across = ny > .5 ? x / w + .5 : nx > .5 ? y / h + .5 : x / w + .5, q = flip ? 1 - across : across, wide = nx > .5 ? Math.min(1, h / .13) : Math.min(1, w / .13);
    u.setXY(i, L(a, b, .5 + (q - .5) * wide), off + (Math.abs(N.getZ(i)) > .5 ? y * .8 : z / 1.25)); const e = 1 - taper * (z / l + .5);
    x = x * e + (noise(z * 2.3 + s, 1) - .5) * rough * 3 + Math.sign(x) * (noise(z * 9 + s, x > 0 ? 3 : 7) - .5) * rough * 1.4; y = y * e + (noise(z * 1.7 + s, 5) - .5) * rough * 3 - sag * (1 - (2 * z / l) ** 2); p.setXYZ(i, x, y, z);
    const dirt = 1 - .28 * Math.max(0, noise(z * 3 + s, x * 8, 2) - .45); c.set([t * dirt * (1 + warm), t * dirt, t * dirt * (1 - warm * 1.4)], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.applyMatrix4(place); g.computeVertexNormals(); return g;
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), put = (x, y, z, rx = 0, ry = 0, rz = 0, order = 'YXZ') => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, order)), ONE), UP = -Math.PI / 2;
const span = (a, b, roll = 0) => { const d = b.clone().sub(a), m = put(0, 0, 0, -Math.asin(d.y / d.length()), Math.atan2(d.x, d.z), roll); return m.setPosition(a.clone().add(b).multiplyScalar(.5)); }, len = (a, b) => a.distanceTo(b), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const post = (x, z, h, w, sink = .3, lean = .03, o) => board(w, w * R(.9, 1.1), h + sink, put(x, ground(x, z) + (h - sink) / 2, z, UP + R(-lean, lean), 0, R(-lean, lean), 'XYZ'), { rough: .012, ...o });

/* rust: flat pieces with the scan spread over them by size */
const iron = (g, s = 1.6) => { const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2), o = R(1); for (let i = 0; i < p.count; i++) { const X = Math.abs(n.getX(i)), Y = Math.abs(n.getY(i)), Z = Math.abs(n.getZ(i)); u.set(Y > X && Y > Z ? [p.getX(i) / s, p.getZ(i) / s] : X > Z ? [p.getZ(i) / s, p.getY(i) / s] : [p.getX(i) / s, p.getY(i) / s], i * 2); u[i * 2] += o; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };

/* ---------- writing ---------- */
async function letters(text, w, h, font, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x, text, font); const t = new THREE.CanvasTexture(c); t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; return t; }
const FONT = 'Stencil, "Stencil Std", Impact, "Arial Black", sans-serif';

/* the sign over the gate: a curved band of rusted iron with the letters cut right through, so the sky shows in them */
async function makeSign(scene, rust) {
  const half = STY.gate + .42, low = 3.42, rise = 1.0, front = .2, R0 = (half * half + rise * rise) / (2 * rise), cy = low + rise - R0, A = Math.asin(half / R0), H = .82, seg = 80, cut = await T.loadAsync('assets/sign.png'); cut.anisotropy = 16;
  const shell = z => { const p = [], u = [], q = [], i = []; for (let a = 0; a <= seg; a++) for (let b = 0; b <= 1; b++) { const t = L(-A, A, a / seg), r = R0 + b * H; p.push(Math.sin(t) * r, cy + Math.cos(t) * r, z); u.push(a / seg, b); q.push(t * R0 / 1.6 + .2, b * H / 1.6 + .1); } for (let a = 0; a < seg; a++) { const k = a * 2; i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); g.computeVertexNormals(); return g; };
  cut.channel = 1; const m = rust.clone(); m.alphaMap = cut; m.alphaTest = .5; m.side = THREE.DoubleSide; m.color.set('#b98a6c'); const g = mergeGeometries([0, 1, 2, 3, 4, 5, 6].map(k => shell(-.012 + k * .004))), band = new THREE.Mesh(g, m); band.position.z = front; band.castShadow = band.receiveShadow = true; scene.add(band);
  const rods = [0, H].map(e => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, a) => { const t = L(-A * 1.01, A * 1.01, a / 24); return v3(Math.sin(t) * (R0 + e), cy + Math.cos(t) * (R0 + e), 0); })); return iron(new THREE.TubeGeometry(c, 90, .026, 8)); }); const rod = new THREE.Mesh(mergeGeometries(rods), rust); rod.position.z = front; rod.castShadow = true; scene.add(rod);
}

/* ---------- one trough with its board ---------- */
const TR = { l: 2.3, top: .4, w: .3 };
async function makeTrough(scene, wood, rust, game, x, z, turn, slops) {
  const y = ground(x, z) - .02, at = put(x, y, z, 0, turn), W = [], put2 = (...a) => at.clone().multiply(put(...a)), ALONG = Math.PI / 2, { l, top, w } = TR, B = (a, b, c, ...p) => W.push(board(a, b, c, put2(...p), { rough: .004 })), slab = (wd, th, ln, X, Y, Z, tilt) => W.push(board(wd, th, ln, at.clone().multiply(new THREE.Matrix4().makeTranslation(X, Y, Z)).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeRotationY(ALONG)), { rough: .004 }));
  slab(.36, .035, l, 0, .1, 0, 0); for (const s of [1, -1]) { slab(.18, .036, l, 0, .185, s * .222, -s * 1.28); slab(.18, .036, l, 0, .345, s * .272, -s * 1.28); for (const e of [-1, 1]) B(.09, .07, .5, e * (l / 2 - .2), .2, s * .325, UP + s * .16, 0, 0); }
  for (const e of [-1, 1]) for (let k = 0; k < 2; k++) slab(.17, .04, .6 - .06 * (1 - k), e * (l / 2 - .01), .175 + k * .165, 0, 0), W.pop(), W.push(board(.17, .04, .52 + .06 * k, at.clone().multiply(put(e * (l / 2 - .01), .175 + k * .165, 0, 0, 0, Math.PI / 2)), { rough: .004 }));
  for (const e of [-1, 1]) B(.12, .1, .74, e * (l / 2 - .32), .045, 0, 0, 0, 0);
  const pw = 1.12, py = 1.78; for (const e of [-1, 1]) W.push(board(.105, .1, 2.5, put2(e * pw, .95, -.52, UP + R(-.015, .015), 0, R(-.015, .015), 'XYZ'), { rough: .01 }));
  for (let k = 0; k < 3; k++) slab(.205, .03, 2.52 + R(-.08, .08), R(-.03, .03), py - .21 + k * .212, -.455 + R(-.004, .004), Math.PI / 2 + R(-.01, .01));
  const m = new THREE.Mesh(mergeGeometries(W), wood); m.castShadow = m.receiveShadow = true; scene.add(m);
  const straps = []; for (const e of [-.62, .62]) for (const s of [1, -1]) straps.push(iron(new THREE.BoxGeometry(.045, .36, .006).rotateX(s * .29).translate(e, .27, s * .277))); const st = new THREE.Mesh(mergeGeometries(straps), rust); st.applyMatrix4(at); st.castShadow = true; scene.add(st);
  const sign = await letters(game.title.toUpperCase(), 2048, 512, FONT, (c, t, f) => { let s = 250; const words = t.split(' '); let rows = [t]; c.font = `${s}px ${f}`; if (c.measureText(t).width > 2300) { let best = 1e9; for (let i = 1; i < words.length; i++) { const a = [words.slice(0, i).join(' '), words.slice(i).join(' ')], q = Math.max(...a.map(r => c.measureText(r).width)); if (q < best) { best = q; rows = a; } } s = 205; } c.font = `${s}px ${f}`; const wide = Math.max(...rows.map(r => c.measureText(r).width)); if (wide > 1880) { s *= 1880 / wide; c.font = `${s}px ${f}`; }
    c.fillStyle = '#e9e0cb'; rows.forEach((r, i) => c.fillText(r, 1024, 262 + (i - (rows.length - 1) / 2) * s * 1.02)); const d = c.getImageData(0, 0, 2048, 512); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3]) { const px = i / 4 % 2048, py = i / 4 / 2048 | 0, n = noise(px * .008, py * .11) * .55 + noise(px * .05, py * .05, 3) * .45; d.data[i + 3] *= S(.2, .36, n) * L(.8, 1, noise(px * .3, py * .3)); } c.putImageData(d, 0, 0); });
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(2.46, .615), new THREE.MeshStandardMaterial({ map: sign, transparent: true, roughness: .8, normalMap: wood.normalMap, normalScale: new THREE.Vector2(.5, .5), polygonOffset: true, polygonOffsetFactor: -4 })); paint.applyMatrix4(put2(0, py + .003, -.432)); paint.receiveShadow = true; scene.add(paint);
  const full = game.local || game.web, spot = { game, x, z, turn, y, full, front: v3(0, 0, 1).applyAxisAngle(v3(0, 1, 0), turn), middle: v3(x, y + .3, z) };
  if (full) spot.slop = makeSlop(scene, at, slops); return spot;
}

/* the slop: a thick wet porridge with bits of vegetable in it */
function makeSlop(scene, at, mat) {
  const l = TR.l - .1, w = .52, g = new THREE.PlaneGeometry(l, w, 110, 28).rotateX(-Math.PI / 2), p = g.attributes.position, c = [], s = R(50), col = new THREE.Color(), a = new THREE.Color('#6f5a2c'), b = new THREE.Color('#4a4a1e'), d = new THREE.Color('#a8874a'), H = (x, z) => .315 + (noise(x * 3 + s, z * 5) - .5) * .05 + (noise(x * 11 + s, z * 12, 2) - .5) * .034 + (noise(x * 34 + s, z * 34, 4) - .5) * .011;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z)); col.copy(a).lerp(b, S(.4, .7, noise(x * 4 + s, z * 6, 7))).lerp(d, S(.6, .8, noise(x * 17 + s, z * 17, 9)) * .8).multiplyScalar(L(.6, 1.1, noise(x * 30, z * 30, s))); c.push(col.r, col.g, col.b); }
  { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / .8 + s, p.getZ(i) / .8); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat.slop); m.applyMatrix4(at); m.receiveShadow = true; scene.add(m);
  for (const [geo, stuff, n, sz, lift] of mat.bits) { const I = new THREE.InstancedMesh(geo, stuff, n), M = new THREE.Matrix4(), k = new THREE.Color(); for (let i = 0; i < n; i++) { const x = R(-l / 2 + .05, l / 2 - .05), z = R(-w / 2 + .04, w / 2 - .04), q = R(.7, 1.3) * sz; M.compose(v3(x, H(x, z) + lift * R(-1.1, .55), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-.7, .7), R(6.3), R(-.7, .7))), v3(q, q, q)); I.setMatrixAt(i, at.clone().multiply(M)); I.setColorAt(i, k.set('#ffffff').lerp(new THREE.Color('#5c4a22'), R(.25, .8)).multiplyScalar(R(.6, 1))); } I.castShadow = I.receiveShadow = true; scene.add(I); }
  return { mesh: m, H };
}
function slopStuff() {
  const wet = (color, o) => new THREE.MeshPhysicalMaterial({ color, roughness: .5, clearcoat: .6, clearcoatRoughness: .3, envMapIntensity: .5, ...o }), leaf = new THREE.PlaneGeometry(1, .7, 6, 5), p = leaf.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (noise(p.getX(i) * 4 + 9, p.getY(i) * 4) - .5) * .7); leaf.computeVertexNormals();
  const peel = new THREE.TorusGeometry(.5, .1, 5, 16, 3.6).scale(1, 1, 2.2), apple = new THREE.SphereGeometry(.5, 12, 8, 0, 2.2);
  return { slop: new THREE.MeshPhysicalMaterial({ vertexColors: true, color: '#e2cda6', roughness: .5, specularIntensity: .5, clearcoat: .22, clearcoatRoughness: .3, normalMap: pic('mud/nor.webp'), normalScale: new THREE.Vector2(.5, .5) }), bits: [[new THREE.CylinderGeometry(.5, .46, .22, 14), wet('#c8601c'), 26, .042, .008], [new THREE.SphereGeometry(.5, 8, 6).scale(1, .7, .8), wet('#d9ae3c'), 120, .0135, .003], [leaf, wet('#5d7a2c', { side: THREE.DoubleSide }), 26, .07, .01], [peel, wet('#8f6b43', { side: THREE.DoubleSide }), 22, .055, .008], [apple, wet('#a8352a', { side: THREE.DoubleSide }), 9, .062, .008]] };
}

/* ---------- all of it ---------- */
export async function makeWorld(scene, renderer, games) {
  const hdr = new HDRLoader().setDataType(THREE.FloatType).loadAsync('assets/sky/belfast_farmhouse_2k.hdr').then(t => { t.mapping = THREE.EquirectangularReflectionMapping; scene.background = t; scene.backgroundIntensity = .8; scene.backgroundRotation.y = scene.environmentRotation.y = TURN; const e = t.clone(); e.image = { ...t.image, data: t.image.data.map(v => Math.min(v, 14)) }; e.needsUpdate = true; const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(e).texture; scene.environmentIntensity = .85; e.dispose(); });
  const sun = new THREE.DirectionalLight('#ffe2bd', 4.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; sun.shadow.radius = 2.5; scene.add(sun, sun.target); scene.fog = new THREE.FogExp2('#9aa08c', .0025);
  makeGround(scene);
  const wood = new THREE.MeshStandardMaterial({ map: pic('planks/diff.webp', true), normalMap: pic('planks/nor.webp'), roughnessMap: pic('planks/rough.webp'), vertexColors: true, color: '#d8c7b2' }); wood.normalScale.set(1.3, 1.3);
  const arm = pic('rust/arm.webp'), rust = new THREE.MeshStandardMaterial({ map: pic('rust/diff.webp', true), normalMap: pic('rust/nor.webp'), roughnessMap: arm, metalnessMap: arm, metalness: .55, color: '#c79a7c' });
  const W = [], walls = [], { w, back, gate } = STY, wall = (a, b) => walls.push([a[0], a[1], b[0], b[1]]);
  /* the fence: posts in the ground, four boards between them, none quite straight */
  const run = (ax, az, bx, bz) => { const D = Math.hypot(bx - ax, bz - az), n = Math.round(D / 2.3), ox = -(bz - az) / D * .085, oz = (bx - ax) / D * .085; wall([ax, az], [bx, bz]); for (let i = 0; i <= n; i++) { const x = L(ax, bx, i / n), z = L(az, bz, i / n); if (i) W.push(post(x, z, R(1.32, 1.5), .13)); if (i < n) { const X = L(ax, bx, (i + 1) / n), Z = L(az, bz, (i + 1) / n); for (let k = 0; k < 4; k++) { const h = .2 + k * .315, broken = R() < .035, a = v3(x + ox, ground(x, z) + h + R(-.035, .035), z + oz), b = v3(X + ox, ground(X, Z) + h + R(-.035, .035) - (broken ? .34 : 0), Z + oz), e = b.clone().sub(a).normalize().multiplyScalar(R(.03, .1)); a.sub(e); b.add(e); W.push(board(R(.135, .175), .026, len(a, b), span(a, b, Math.PI / 2 + R(-.05, .05)), { sag: 0 })); } } } };
  W.push(post(-w, 0, 1.5, .15)); run(-w, 0, -gate, 0); run(gate, 0, w, 0); W.push(post(w, 0, 1.5, .15)); run(w, 0, w, back); run(w, back, -w, back); run(-w, back, -w, 0);
  /* the two gate posts, with a brace each side */
  for (const s of [1, -1]) { const x = s * (gate + .16); W.push(board(.34, .32, 4.75, put(x, ground(x, 0) + 1.95, 0, UP, 0, 0, 'XYZ'), { rough: .016 })); W.push(board(.42, .07, .4, put(x, ground(x, 0) + 4.34, 0), {})); const a = v3(s * (gate + 1.5), ground(s * (gate + 1.5), 0) - .1, .0), b = v3(s * (gate + .3), 2.0, 0); W.push(board(.14, .13, len(a, b), span(a, b))); }
  /* the shelter at the back */
  const sx = 5.2, z0 = back + 1, z1 = back + 5; for (const x of [-sx, 0, sx]) { W.push(post(x, z1, 2.65, .17)); W.push(post(x, z0, 2.05, .17)); const a = v3(x, ground(x, z0) + 2.0, z0 - .2), b = v3(x, ground(x, z1) + 2.6, z1 + .3); W.push(board(.1, .15, len(a, b), span(a, b))); wall([x - .12, z1], [x + .12, z1]); }
  for (let k = 0; k < 11; k++) W.push(board(.19, .025, sx * 2 + R(.1, .4), put(R(-.05, .05), ground(0, z0) + .16 + k * .196, z0 - .1, 0, Math.PI / 2, Math.PI / 2, 'YXZ'), {})); for (const s of [1, -1]) for (let k = 0; k < 10; k++) W.push(board(.19, .025, R(2.3, 2.6), put(s * (sx + .1), ground(s * sx, z0) + .16 + k * .196, z0 + 1.2, 0, 0, Math.PI / 2, 'YXZ'), {})); wall([-sx, z0], [sx, z0]); for (const s of [1, -1]) wall([s * sx, z0], [s * sx, z0 + 2.4]);
  const roof = []; for (let i = 0; i < 6; i++) { const g = new THREE.PlaneGeometry(2.0, 4.9, 84, 8).rotateX(-Math.PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, Math.sin(p.getX(k) * 2 * Math.PI / .095) * .013 + (noise(p.getX(k) * 2 + i * 7, p.getZ(k) * 1.4) - .5) * .05); g.computeVertexNormals(); iron(g, 2.1); g.applyMatrix4(put(-4.75 + i * 1.9, 2.36 + (i % 2) * .014, (z0 + z1) / 2, .146 * -1 + R(-.008, .008), R(-.015, .015), 0)); roof.push(g); } const tin = rust.clone(); tin.side = THREE.DoubleSide; tin.color.set('#cfa98f'); const rf = new THREE.Mesh(mergeGeometries(roof), tin); rf.castShadow = rf.receiveShadow = true; scene.add(rf);
  const timber = new THREE.Mesh(mergeGeometries(W), wood); timber.castShadow = timber.receiveShadow = true; scene.add(timber);
  const slops = slopStuff(), spots = await Promise.all(games.map((g, i) => makeTrough(scene, wood, rust, g, i % 2 ? 4.7 : -4.7, -6.2 - (i >> 1) * 6.4, i % 2 ? -.62 : .62, slops)));
  tufts(scene); await Promise.all([hdr, makeSign(scene, rust), growGrass(scene, renderer)]); strew(scene, z0, z1, sx);
  return { sun, walls, spots, follow(p) { sun.target.position.set(Math.round(p.x), 0, Math.round(p.z - 3)); sun.position.copy(sun.target.position).addScaledVector(SUN, 45); } };
}

async function growGrass(scene) {
  const f = await new GLTFLoader().loadAsync('assets/grass/grass_medium_01.gltf'), kinds = []; f.scene.traverse(o => { if (o.isMesh) kinds.push(o); }); const m = kinds[0].material; Object.assign(m, { transparent: false, alphaTest: .42, depthWrite: true, side: THREE.DoubleSide, roughness: .85 }); m.color.set('#b9b98a'); m.normalScale.set(.6, .6);
  const spots = new Map(kinds.map(k => [k, []])), small = kinds.filter(k => /tall|small|tiny|mid_c/.test(k.name)), mids = kinds.filter(k => /mid_b|small_b|large_a/.test(k.name));
  const grow = (x, z) => { const mud = muddy(x, z), d = Math.hypot(x, z - 8), near = d < 13; if (R() < mud * 1.25) return; const list = near && R() < .3 ? mids : small, k = list[Math.floor(R(list.length))], s = R(.9, 1.7) * (near ? 1 : 1.35); spots.get(k).push(new THREE.Matrix4().compose(v3(x, ground(x, z) - .015, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-.12, .12), R(6.3), R(-.12, .12))), v3(s, s * R(.8, 1.35), s))); };
  for (let i = 0; i < 5200; i++) { const a = R(6.283), r = 2 + 26 * Math.sqrt(R()), x = Math.cos(a) * r, z = 8 + Math.sin(a) * r; if (inside(x, z) < .4 && z < 27) grow(x, z); }
  for (let i = 0; i < 1500; i++) { const e = R(4), t = R(), [x, z] = e < 1 ? [L(-11, 11, t), .3] : e < 2 ? [11.3, L(0, -30, t)] : e < 3 ? [-11.3, L(0, -30, t)] : [L(-11, 11, t), -30.3]; if (Math.abs(x) > 2.9 || z < -1) grow(x + R(-.35, .5) * Math.sign(x), z + (e < 1 ? R(-.4, .6) : R(-.3, .3))); }
  for (const [k, list] of spots) if (list.length) { const I = new THREE.InstancedMesh(k.geometry, m, list.length); list.forEach((q, i) => { I.setMatrixAt(i, q); }); I.receiveShadow = true; I.castShadow = list.length < 900; scene.add(I); }
}
function tufts(scene) {                                    // the short field grass: tufts of bent blades, thick near where pigs walk
  const p = [], c = [], N = [], ix = []; for (let b = 0; b < 11; b++) { const a = R(6.283), r = R(.09), h = R(.05, .15), lean = R(.02, .09), w = R(.0025, .0045), x = Math.cos(a * 3.7) * r, z = Math.sin(a * 3.7) * r, dx = Math.cos(a), dz = Math.sin(a), o = p.length / 3; for (const [t, k] of [[0, 1], [.5, .8], [1, 0]]) for (const s of k ? [-1, 1] : [0]) { p.push(x + dx * lean * t * t - dz * w * k * s, h * t * (1 - .12 * t), z + dz * lean * t * t + dx * w * k * s); N.push(dx * .25, 1, dz * .25); const q = .35 + .75 * t; c.push(q, q, q); } ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  const at = []; for (let i = 0; i < 90000 && at.length < 30000; i++) { const a = R(6.283), r = 1 + 31 * R() ** .75, x = Math.cos(a) * r, z = 7 + Math.sin(a) * r; if (z > 27 || R() < muddy(x, z) * 1.7 || R() < S(.62, .42, noise(x * .55 + 40, z * .55)) * .55) continue; at.push([x, z]); }
  const I = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }), at.length), M = new THREE.Matrix4(), k = new THREE.Color(); at.forEach(([x, z], i) => { const s = R(.75, 1.5), dry = noise(x * .3, z * .3, 8) * .6 + R(.4); M.compose(v3(x, ground(x, z) - .008, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R(6.283), 0)), v3(s, s * R(.7, 1.25), s)); I.setMatrixAt(i, M); I.setColorAt(i, k.set('#6f8a35').lerp(new THREE.Color('#b8a65c'), dry).multiplyScalar(R(.75, 1.1))); }); I.receiveShadow = true; scene.add(I);
}
function strew(scene, z0, z1, sx) {                        // straw: thick under the shelter, trodden about elsewhere
  const g = new THREE.BoxGeometry(.0045, .0025, .26, 1, 1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getZ(i) / .13) ** 2 * .012); g.computeVertexNormals(); const n = 15000, I = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#c9a961', roughness: .75 }), n), M = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const deep = i < 10500; let x, z; if (deep) { x = R(-sx, sx); z = R(z0, z1 + 1.4 * R()); } else { do { x = R(-10.5, 10.5); z = R(-29, -1); } while (noise(x * .5 + 2, z * .5) < .52); } const pile = deep ? .1 * noise(x * .9, z * .9) * S(sx, sx - .6, Math.abs(x)) : 0; M.compose(v3(x, Math.max(ground(x, z), deep ? -.05 : -1) + .012 + pile * R(), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-.3, .3), R(6.3), R(-.3, .3))), v3(1, 1, R(.5, 1.4))); I.setMatrixAt(i, M); I.setColorAt(i, c.setHSL(R(.1, .135), R(.35, .6), R(.32, .72))); } I.castShadow = I.receiveShadow = true; scene.add(I);
}
