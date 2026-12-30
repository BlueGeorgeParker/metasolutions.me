(function () {
'use strict';
const AT = { stand: { x: -5.5, front: -7.7, wide: 3.3, keeper: 0.88 }, scale: { x: -2.85, z: -7.75, side: 1.2, high: 0.025 }, goods: { x0: -15.5, x1: -0.4, z0: -10.9, z1: -5 }, reach: 2.5, scaleReach: 3 };
const PRICE = { pole: [[3, 4], [5, 7]], plank: [[2, 5], [4, 10], [6, 16]], beam: [[2, 12], [4, 24], [6, 36]] };
const OTHER = [{ kind: 'nails', n: 20, price: 5, name: '20 nails' }, { kind: 'bolts', n: 4, price: 12, name: '4 bolts' }, { kind: 'jack', price: 60, name: 'Jack' }, { kind: 'wheel', price: 20, name: 'Small wheel', size: 0.6 }, { kind: 'wheel2', price: 35, name: 'Large wheel', size: 1 }];
const GOLD_KG = 2, LIES = 0.5, UNDO = 5;
const NAME = { pole: 'Pole', plank: 'Plank', beam: 'Beam' };
let G, P, T3, money = 0, items = [], pick = 0, clock = 0, sold = null, note = '', noteTill = 0, dialKg = -1, dialTex, stand, menu, shown = '', him = null, lamp = null;
const pops = [], lain = new WeakMap();
function worth(kind, L) {
  const q = PRICE[kind]; if (!q) return 0; let a = [0, 0], i = 0; while (i < q.length - 1 && L > q[i][0]) a = q[i++]; const b = q[i]; return a[1] + (b[1] - a[1]) * (L - a[0]) / (b[0] - a[0]);
}
const paysFor = T => Math.floor(worth(T.kind, T.L) / 2 + 1e-6);
const metres = L => +L.toFixed(2) + ' m';
function onScale(T) {
  if (T.theirs || (G.W.hold && G.W.hold.T === T)) return false; const m = P.at(G.W, P.where(T, T.L / 2, 0.5), {}), h = AT.scale.side / 2 + 0.03; return Math.abs(m.x - AT.scale.x) < h && Math.abs(m.z - AT.scale.z) < h && m.y < T.h + 0.6;
}
const loose = T => !T.post && !G.W.nails.some(n => n.A.T === T || n.B.T === T) && !G.W.stakes.some(n => n.A.T === T);
const forSale = () => G.W.T.filter(T => paysFor(T) > 0 && onScale(T) && loose(T));
const sight = () => ({ o: G.cam.position, d: G.V3(0, 0, -1).applyQuaternion(G.cam.quaternion) });
const free = () => !G.W.hold && !G.laying;
function atCounter() {
  if (!free()) return false; const p = G.p, S = AT.stand, x = Math.max(S.x - S.wide / 2, Math.min(S.x + S.wide / 2, p.x)); if (p.z < S.front || Math.hypot(p.x - x, p.z - S.front) > AT.reach) return false;
  const s = sight(); return new T3.Ray(s.o.clone(), s.d).intersectsBox(stand);
}
let talk = null, listing = false, met = false, sum0 = 0, turning = 0; const HELLO = ["What'll it be?", 'Back again.', 'Still in one piece, then.', 'What do you need?'];
const ASKS = [['What have you got?', () => { talk = null; listing = true; }],
  ['What do you buy?', () => speak("Gold, two dollars a kilo. Put it on that scale and it's sold. Wood I take back at half price.")],
  ['How do I get across?', () => speak("First gully's three metres. Lay planks right over it and walk. After the canyon the sand goes soft and wheels sink in, so put planks down there too.")],
  ['Bye.', () => speak('Mind the edge.', [])]];
function speak(line, answers = ASKS) { listing = false; talk = { line, n: 0, answers, pick: 0, done: 0 }; }
function greet() { turning = 0.5; const line = !met ? "Heading out there, are you? You'll want wood. Ask me anything." : money > sum0 + 40 ? "That's good gold you brought. There's more of it further out." : HELLO[Math.floor(clock) % HELLO.length]; met = true; sum0 = money; speak(line); }
function facing() {
  if (!free()) return false; const p = G.p, S = AT.stand, x = Math.max(S.x - S.wide / 2, Math.min(S.x + S.wide / 2, p.x)); if (Math.hypot(p.x - x, p.z - S.front) > AT.reach + 0.3) return false;
  const dx = S.x - p.x, dz = S.front - 0.7 - p.z; return (Math.cos(p.yaw) * dx + Math.sin(p.yaw) * dz) / Math.hypot(dx, dz) > 0.2;
}
const busy = () => !!talk || listing;
function chat(dt) {
  if (busy() && !facing()) { talk = null; listing = false; } if (!talk) { turning = 0; if (him && him.say) him.say(0); return; }
  if (turning > 0) { turning -= dt; const p = G.p, q = him ? him.all.position : G.V3(AT.stand.x, 0, AT.stand.front - 0.7), dx = q.x - p.x, dz = q.z - p.z, k = 1 - Math.exp(-dt * 9), a = Math.atan2(dz, dx) - p.yaw; p.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * k; p.pitch += (Math.atan2(1.55 - 1.62, Math.hypot(dx, dz)) - p.pitch) * k; }
  const was = Math.floor(talk.n), c = talk.line[was - 1] || ' ', slow = '.?!'.includes(c) ? 5 : c === ',' ? 11 : 38; talk.n = Math.min(talk.line.length, talk.n + dt * slow); const now = Math.floor(talk.n);
  if (now > was && now % 3 === 0 && /[a-z]/i.test(talk.line[now - 1])) { const f = 105 + 45 * ((talk.line.charCodeAt(now - 1) * 7) % 10) / 10; G.tone(f, f * 0.86, 0.075, 0.10, 'sawtooth'); }
  if (him && him.say) him.say(talk.n < talk.line.length && slow > 5 ? 1 : 0); if (talk.n >= talk.line.length) { talk.done += dt; if (!talk.answers.length && talk.done > 1.3) talk = null; }
}
function answer() { if (talk.n < talk.line.length) { talk.n = talk.line.length; return; } if (!talk.answers.length) { talk = null; return; } G.burst(1800, 0.03, 0.12); talk.answers[talk.pick][1](); }
function atScale() {
  if (!free()) return null; const p = G.p, S = AT.scale; if (Math.hypot(p.x - S.x, p.z - S.z) > AT.scaleReach) return null;
  const wood = forSale(), s = sight(), X = S.x - s.o.x, Y = 1.05 - s.o.y, Z = S.z - S.side / 2 - 0.05 - s.o.z, u = X * s.d.x + Y * s.d.y + Z * s.d.z, dialed = u > 0 && Math.hypot(X - s.d.x * u, Y - s.d.y * u, Z - s.d.z * u) < 0.32 && !(G.look && G.look.t < u - 0.2);
  if (dialed && wood.length) return { T: wood[wood.length - 1] }; const t = s.d.y > -0.02 ? -1 : (S.high - s.o.y) / s.d.y, h = S.side / 2 + 0.1, plate = t > 0 && Math.abs(s.o.x + s.d.x * t - S.x) < h && Math.abs(s.o.z + s.d.z * t - S.z) < h;
  if (sold && sold.W === G.W && clock - sold.at < UNDO && (dialed || plate) && !G.W.T.some(onScale)) return { undo: true }; return G.look && wood.includes(G.look.T) ? { tell: true } : null;
}
function ring() { [880, 1320].forEach((f, i) => setTimeout(() => G.tone(f, f, 0.18, 0.18), i * 90)); G.burst(5000, 0.08, 0.15, 'highpass'); }
function pop(text) {
  const tex = G.picture(256, 96, g => { g.font = 'bold 66px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#26221c'; g.strokeText(text, 128, 50); g.fillStyle = '#ffe27a'; g.fillText(text, 128, 50); });
  const s = new T3.Sprite(new T3.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(0.8, 0.3, 1); s.position.set(AT.scale.x, 0.7, AT.scale.z); s.renderOrder = 9; G.scene.add(s); pops.push({ s, t: 0, text });
}
function sellGold(dt) {
  for (const T of G.W.T.slice()) {
    if (!P.KIND[T.kind].gold) continue; const n = G.W.N[T.n[0]], still = onScale(T) && Math.hypot(n.vx, n.vy, n.vz) < 0.35, t = still ? (lain.get(T) || 0) + dt : 0; lain.set(T, t); if (t < LIES) continue;
    const sum = Math.round(GOLD_KG * T.mass); P.take(G.W, T); money += sum; ring(); pop('+$' + sum); if (him) him.glad();
  }
}
function sellWood(T) { const sum = paysFor(T); P.take(G.W, T); money += sum; sold = { T, sum, at: clock, W: G.W }; ring(); pop('+$' + sum); }
function undo() {
  if (money < sold.sum) return G.knock(0.7); money -= sold.sum; const T = sold.T; G.W.T.push(T); P.stir(G.W, T); pop('-$' + sold.sum); G.burst(600, 0.08, 0.2); sold = null;
}
function shape(item, x, z) {
  if (PRICE[item.kind]) { const K = P.KIND[item.kind], r = (K.w || 2 * K.h) / 2, n = Math.ceil(item.L / 0.1); return Array.from({ length: n + 1 }, (_, i) => [x - item.L / 2 + item.L * i / n, z, r]); }
  if (item.kind === 'jack') return [[x, z + 0.15, 0.2], [x, z - 0.15, 0.2]];
  return [[x, z, item.size / 2 + 0.05]];
}
function taken() {
  const W = G.W, out = [], line = (a, b, r) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1)); for (let i = 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r]); };
  for (const T of W.T) {
    if (T.type === 'stone') { const n = W.N[T.n[0]]; out.push([n.x, n.z, T.h]); }
    else if (T.type === 'plank' || T.type === 'pole' || T.type === 'beam') { const k = T.wide ? 2 : 1, row = i => { let x = 0, z = 0; for (let e = 0; e < k; e++) { x += W.N[T.n[i * k + e]].x / k; z += W.N[T.n[i * k + e]].z / k; } return [x, z]; }; for (let i = 1; i < T.rows; i++) line(row(i - 1), row(i), T.wide ? T.w / 2 : T.h); }
    else { const b = T.box, r = T.h || 0.3; for (let x = b[0]; x < b[3] + 0.2; x += 0.2) for (let z = b[2]; z < b[5] + 0.2; z += 0.2) out.push([Math.min(x, b[3]), Math.min(z, b[5]), r]); }
  }
  for (const J of W.jacks) line([J.x, J.z], [J.x + J.dx * J.reach, J.z + J.dz * J.reach], 0.18);
  out.push([G.p.x, G.p.z, 0.45]); return out;
}
function kept() {
  const S = AT.stand, C = AT.scale, h = C.side / 2, B = G.BENCH; return [[S.x - S.wide / 2 - 0.15, S.front - 1.3, S.x + S.wide / 2 + 0.15, S.front + 0.9], [C.x - h - 0.1, C.z - h - 0.35, C.x + h + 0.1, C.z + h + 0.9], [B.x - 0.7, B.z - 1.6, B.x + 0.7, B.z + 1.6]];
}
function findSpot(item) {
  const near = new Map(), key = (i, j) => i * 1000 + j; for (const c of taken()) { const k = key(Math.floor(c[0]), Math.floor(c[1])); if (!near.has(k)) near.set(k, []); near.get(k).push(c); }
  const R = AT.goods, rects = kept(), tries = []; for (let x = R.x0; x <= R.x1; x += 0.2) for (let z = R.z0; z <= R.z1; z += 0.1) tries.push([x, z, Math.hypot(x - AT.stand.x, (z - AT.stand.front) * 1.5)]); tries.sort((a, b) => a[2] - b[2]);
  const fits = ([x, y, r]) => {
    if (x - r < R.x0 || x + r > R.x1 || y - r < R.z0 || y + r > R.z1) return false; for (const [a, b, c, d] of rects) if (Math.hypot(x - Math.max(a, Math.min(c, x)), y - Math.max(b, Math.min(d, y))) < r) return false;
    for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) for (const q of near.get(key(i, j)) || []) if (Math.hypot(x - q[0], y - q[1]) < r + q[2] + 0.07) return false; return true;
  };
  for (const [x, z] of tries) if (shape(item, x, z).every(fits)) return { x, z }; return null;
}
function make(item, spot) {
  const W = G.W, K = P.KIND[item.kind];
  if (item.kind === 'jack') return P.setJack(W, { x: spot.x, z: spot.z + 0.15, y: 0, dx: 0, dz: -1, reach: 0.3, h: 0 });
  const L = item.L || K.w, y = K.h;
  return P.timber(W, item.kind, { x: spot.x - L / 2, y, z: spot.z }, { x: spot.x + L / 2, y, z: spot.z });
}
const say = t => { note = t; noteTill = clock + 2.5; };
function buy() {
  const item = items[pick]; if (money < item.price) { say('$' + (item.price - money) + ' short'); return G.knock(0.7); }
  if (item.n) {
    let s = G.slots.find(q => q && q.kind === item.kind); if (!s) { const i = G.slots.findIndex(q => !q); if (i < 0) { say('Your slots are full'); return G.knock(0.7); } s = G.slots[i] = { kind: item.kind, n: 0 }; } s.n += item.n;
  } else { const spot = findSpot(item); if (!spot) { say('No room by the stand'); return G.knock(0.7); } make(item, spot); }
  money -= item.price; if (him) him.nod(); say('Bought: ' + item.name); ring(); G.burst(500, 0.2, 0.25);
}
const move = d => { if (talk) { if (talk.n < talk.line.length || !talk.answers.length) return; talk.pick = (talk.pick + d + talk.answers.length) % talk.answers.length; } else pick = (pick + d + items.length) % items.length; G.burst(2500, 0.02, 0.08); };
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, off = a => (rnd() - 0.5) * a;
function build() {
  const S = AT.stand, C = AT.scale, all = new T3.Group(); G.scene.add(all);
  const grain = G.picture(128, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(110,90,66,${0.15 + rnd() * 0.35})`; g.lineWidth = 0.5 + rnd() * 1.5; const y = rnd() * 128; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y + off(8), 90, y + off(8), 128, y + off(5)); g.stroke(); } });
  const woods = ['#a58a66', '#8f7658', '#b49a74', '#7d6a52', '#9c8a6e'].map(c => G.mat(c, { map: grain }));
  const add = (geo, m, x, y, z, rz = 0, ry = 0, rx = 0) => { const o = new T3.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; all.add(o); return o; };
  const box = (w, h, d, x, y, z, rz, ry, rx, m) => { const g = new T3.BoxGeometry(w, h, d), U = g.attributes.uv; if (!m && h > w) for (let i = 0; i < U.count; i++) U.setXY(i, U.getY(i), U.getX(i) * 0.4); const o = add(g, m || woods[rnd() * woods.length | 0], x, y, z, rz, ry, rx); if (!m) { const v = G.V3(3 + x * 7.3 % 2, 5 + y * 9.1 % 2, 4 + (x + y) * 5.7 % 2); g.translate(v.x, v.y, v.z); o.position.sub(v.applyEuler(o.rotation)); } return o; };
  const f = S.front, back = f - 1, half = S.wide / 2;
  for (let x = -half + 0.14; x < half; x += 0.285) box(0.26, 0.82 + off(0.07), 0.035, S.x + x, 0.42, f - 0.02, off(0.07), off(0.06));
  box(S.wide + 0.14, 0.06, 0.3, S.x, 0.9, f - 0.11, 0.008); box(S.wide + 0.08, 0.05, 0.22, S.x + 0.03, 0.885, f - 0.36, -0.012, 0.01);
  for (const x of [-half - 0.02, half + 0.02]) { box(0.09, 2.3 + off(0.1), 0.09, S.x + x, 1.14, f - 0.1, off(0.05)); box(0.09, 2.55, 0.09, S.x + x, 1.27, back, off(0.04)); box(0.05, 0.8, 0.4, S.x + x, 0.45, f - 0.24, off(0.04)); }
  for (let i = 0; i < 6; i++) box(S.wide + off(0.25), 0.19, 0.03, S.x + off(0.08), 1.02 + i * 0.22, back - 0.04, off(0.035));
  const tin = G.picture(128, 64, g => { for (let x = 0; x < 128; x++) { const v = 150 + Math.sin(x / 128 * Math.PI * 24) * 34 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x, 0, 1, 64); } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(140,78,36,${0.1 + rnd() * 0.3})`; g.beginPath(); g.ellipse(rnd() * 128, rnd() * 64, 2 + rnd() * 8, 2 + rnd() * 10, 0, 0, 7); g.fill(); } });
  for (let i = 0; i < 3; i++) box(S.wide / 3 + 0.1, 0.02, 1.45, S.x + (i - 1) * (S.wide / 3 + 0.02), 2.42 + off(0.04), f - 0.52, off(0.05), off(0.05), 0.17, G.mat('#fff', { map: tin }));
  const flat = (w, h, tex, x, y, z, rz) => { const o = add(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ map: tex, color: '#e8e2d6' }), x, y, z, rz); o.castShadow = false; return o; };
  const sign = G.picture(512, 128, g => { g.fillStyle = '#d8ccae'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#7b2f22'; g.font = 'bold 92px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'STORE'].forEach((c, i) => { g.save(); g.translate(92 + i * 68, 68 + off(9)); g.rotate(i === 3 ? 0.22 : off(0.08)); g.fillText(c, 0, 0); g.restore(); });
    g.strokeStyle = '#3a2c22'; g.lineWidth = 4; g.beginPath(); g.ellipse(456, 62, 30, 17, 0, 0, 7); g.stroke(); g.fillStyle = '#3a2c22'; g.beginPath(); g.arc(466, 62, 9, 0, 7); g.fill(); });
  box(1.56, 0.42, 0.04, S.x, 2.55, f + 0.19, -0.035); flat(1.5, 0.37, sign, S.x, 2.55, f + 0.215, -0.035);
  const rows = [...['pole', 'plank', 'beam'].map(k => [NAME[k].toUpperCase(), PRICE[k].map(([L, d]) => L + 'm $' + d).join('   ')]), ['20 NAILS', '$5'], ['4 BOLTS', '$12'], ['JACK', '$60']];
  const wheels = items.filter(i => i.kind.startsWith('wheel')); if (wheels.length) rows.push(['WHEEL', wheels.map(i => '$' + i.price).join('   ')]);
  const board = G.picture(640, 512, g => { g.fillStyle = '#2c2923'; g.fillRect(0, 0, 640, 512); g.textBaseline = 'middle'; const step = 410 / rows.length; rows.forEach(([a, b], i) => { const y = 8 + step * (i + 0.5); g.fillStyle = '#efe7d4'; g.textAlign = 'left'; g.font = 'bold 40px "Segoe UI", sans-serif'; g.fillText(a, 16, y, 200); g.textAlign = 'right'; g.fillText(b, 624, y, 420); });
    g.fillStyle = '#f0c24a'; g.textAlign = 'center'; g.font = 'bold 40px "Segoe UI", sans-serif'; g.fillText('WE BUY WOOD: HALF', 320, 446, 610); g.fillText('GOLD  $' + GOLD_KG + ' A KILO', 320, 490, 610); });
  box(1.76, 1.42, 0.03, S.x - 0.62, 1.66, back + 0.01, 0.015); flat(1.7, 1.36, board, S.x - 0.62, 1.66, back + 0.035, 0.015);
  if (window.KEEPER) { him = KEEPER.make(); him.all.position.set(S.x + S.keeper, 0, f - 0.70); him.all.rotation.y = -0.12; G.scene.add(him.all); lantern(all, S.x + half - 0.30, 1.86, f - 0.02); }
  const iron = G.mat('#6d6a63'), rim = G.mat('#4c4944'), h = C.side / 2, z = C.z - h - 0.08;
  box(C.side, C.high, C.side, C.x, C.high / 2, C.z, 0, 0, 0, iron).castShadow = false;
  for (const s of [-1, 1]) { box(C.side, 0.012, 0.05, C.x, C.high + 0.004, C.z + s * (h - 0.025), 0, 0, 0, rim); box(0.05, 0.012, C.side, C.x + s * (h - 0.025), C.high + 0.004, C.z, 0, 0, 0, rim); }
  box(0.07, 0.86, 0.07, C.x, 0.43, z, 0, 0, 0, rim); add(new T3.CylinderGeometry(0.25, 0.25, 0.08, 28), rim, C.x, 1.05, z, 0, 0, Math.PI / 2);
  dialTex = G.picture(256, 256, () => {}); add(new T3.CircleGeometry(0.23, 32), new T3.MeshBasicMaterial({ map: dialTex, color: '#ece6da' }), C.x, 1.05, z + 0.045).castShadow = false; dial(0);
  stand = new T3.Box3(G.V3(S.x - half - 0.1, 0, back - 0.1), G.V3(S.x + half + 0.1, 2.75, f + 0.05));
}
function lantern(all, x, y, z) {
  const g = new T3.Group(), add = (geo, m, h) => { const o = new T3.Mesh(geo, m); o.position.y = h; g.add(o); return o; }, iron = G.mat('#4a3c30'), glow = Math.max(0.5, window.LOOK && LOOK.L ? LOOK.L.lamp : 0.5); g.position.set(x, y, z); all.add(g);
  add(new T3.CylinderGeometry(0.075, 0.085, 0.035, 12), iron, 0); add(new T3.CylinderGeometry(0.05, 0.078, 0.05, 12), iron, 0.235); add(new T3.CylinderGeometry(0.03, 0.03, 0.05, 10), iron, 0.28); add(new T3.TorusGeometry(0.085, 0.007, 6, 16), iron, 0.34); add(new T3.CylinderGeometry(0.004, 0.004, 0.2, 4), iron, 0.52); for (let i = 0; i < 4; i++) { const o = add(new T3.CylinderGeometry(0.005, 0.005, 0.2, 5), iron, 0.115); o.position.x = 0.068 * Math.cos(i * 1.57 + 0.6); o.position.z = 0.068 * Math.sin(i * 1.57 + 0.6); }
  add(new T3.CylinderGeometry(0.052, 0.052, 0.18, 12), new T3.MeshBasicMaterial({ color: '#ffb84d', transparent: true, opacity: 0.45 }), 0.12); const flame = add(new T3.SphereGeometry(0.024, 8, 8), new T3.MeshBasicMaterial({ color: '#fff3c0' }), 0.1); flame.scale.y = 1.9;
  if (window.LOOK && LOOK.L && LOOK.L.lamp) { lamp = new T3.PointLight('#ffa850', LOOK.L.lamp, 9, 1.6); lamp.position.set(x - 0.25, y + 0.02, z + 0.35); lamp.userData.I = LOOK.L.lamp; G.scene.add(lamp); }
}
function dial(kg) {
  if (kg === dialKg) return; dialKg = kg; const g = dialTex.image.getContext('2d'), a = q => Math.PI * (0.75 + 1.5 * Math.min(1, q / 300));
  g.fillStyle = '#efe8d8'; g.fillRect(0, 0, 256, 256); g.strokeStyle = g.fillStyle = '#2a251f';
  for (let q = 0; q <= 300; q += 25) { const c = Math.cos(a(q)), s = Math.sin(a(q)), long = q % 100 ? 12 : 24; g.lineWidth = q % 100 ? 3 : 6; g.beginPath(); g.moveTo(128 + c * (120 - long), 128 + s * (120 - long)); g.lineTo(128 + c * 120, 128 + s * 120); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 60px "Segoe UI", sans-serif'; g.fillText(kg, 128, 188); g.font = '26px "Segoe UI", sans-serif'; g.fillText('kg', 128, 230);
  g.strokeStyle = '#a12d1e'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a(kg)) * 98, 128 + Math.sin(a(kg)) * 98); g.stroke(); g.beginPath(); g.arc(128, 128, 10, 0, 7); g.fill(); dialTex.needsUpdate = true;
}
function element(id, css) { const e = document.createElement('div'); e.id = id; e.style.cssText = 'position:fixed;pointer-events:none;color:#fff;border-radius:6px;' + css; document.body.insertBefore(e, document.getElementById('start')); return e; }
let lines, saying = '';
function screen() {
  G.set('money', '$' + money); const open = listing, said = talk ? [talk.line.slice(0, Math.floor(talk.n)), talk.n < talk.line.length ? '' : talk.pick].join('|') : ''; if (said !== saying) { saying = said; document.getElementById('keys').style.visibility = busy() ? 'hidden' : ''; lines.style.display = talk ? 'block' : 'none'; if (talk) lines.innerHTML = '<div class="line">' + talk.line.slice(0, Math.floor(talk.n)) + '</div>' + (talk.n < talk.line.length ? '' : talk.answers.map(([t], i) => '<div class="answer' + (i === talk.pick ? ' on' : '') + '" style="' + (i === talk.pick ? 'color:#ffd84a' : 'opacity:.8') + '">' + t + '</div>').join('')); } if (clock > noteTill) note = '';
  const key = open ? [pick, money, note].join('|') : ''; if (key === shown) return; shown = key; menu.style.display = open ? 'block' : 'none'; if (!open) return;
  menu.innerHTML = '<div style="font:600 19px Georgia,serif;margin-bottom:6px">Store</div>' + items.map((i, k) => `<div class="item${k === pick ? ' on' : ''}" style="display:flex;justify-content:space-between;padding:0 6px;border-radius:4px;${k === pick ? 'background:#efe7d4;color:#26221c' : i.price > money ? 'opacity:.5' : ''}"><span>${i.name}</span><span>$${i.price}</span></div>`).join('') +
    `<div style="margin-top:8px;font-size:14px;opacity:.85">Mouse wheel  choose<br>Click  buy<br>X  back to him</div><div style="min-height:21px;margin-top:4px;color:#f0c24a">${note}</div>`;
}
(window.EXTRAS = window.EXTRAS || []).push({
  name: 'shop',
  keys: [['Click at the store', 'talk, buy'], ['Click the dial', 'sell the wood on the scale']],
  init(GAME) {
    G = GAME; P = window.NAILS; T3 = window.THREE;
    for (const kind of ['pole', 'plank', 'beam']) for (const [L, price] of PRICE[kind]) items.push({ kind, L, price, name: NAME[kind] + ' ' + L + ' m' });
    items.push(...OTHER.filter(i => !i.kind.startsWith('wheel') || P.KIND[i.kind]));
    build();
    element('money', 'right:14px;top:14px;background:#1b1814c4;padding:5px 11px;font-size:17px');
    lines = element('talk', 'left:50%;bottom:112px;transform:translateX(-50%);width:min(640px,80vw);text-align:center;font:21px/1.4 Georgia,serif;text-shadow:0 0 3px #000,0 1px 4px #000,0 0 9px #000;display:none');
    menu = element('shop', 'right:14px;top:56px;width:200px;background:#26221c;padding:12px 14px;display:none');
  },
  reset() { talk = null; listing = met = false; sum0 = 0; money = 0; pick = 0; sold = null; note = ''; noteTill = 0; shown = null; for (const q of pops.splice(0)) G.scene.remove(q.s); },
  step(dt) { clock += dt; sellGold(dt); chat(dt); },
  draw(dt) {
    let kg = 0; for (const T of G.W.T) if (onScale(T)) kg += T.mass; dial(Math.round(kg));
    for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t += dt; q.s.position.y = 0.7 + q.t * 0.45; q.s.material.opacity = Math.min(1, (1.6 - q.t) * 2); if (q.t > 1.6) { G.scene.remove(q.s); q.s.material.map.dispose(); q.s.material.dispose(); pops.splice(i, 1); } }
    if (him) him.step(dt, G.cam.position); if (lamp) lamp.intensity = lamp.userData.I * (0.93 + 0.05 * Math.sin(clock * 11) + 0.04 * Math.sin(clock * 27.3));
    screen();
  },
  key(code) {
    if ((code === 'ArrowUp' || code === 'ArrowDown') && busy()) { move(code === 'ArrowUp' ? -1 : 1); return true; }
    if (code !== 'KeyX') return false; if (listing) { speak('Anything else?'); return true; } if (talk) { talk = null; return true; } const s = atScale(); if (!s || !s.undo) return false; undo(); return true;
  },
  wheel(d) { if (!d || !busy()) return false; move(d); return true; },
  click(e) { if (e.button) return false; if (talk) { answer(); return true; } if (listing) { buy(); return true; } if (atCounter()) { greet(); return true; } const s = atScale(); if (!s || !s.T) return false; sellWood(s.T); return true; },
  words(list) {
    if (busy()) { list.length = 0; return; } if (atCounter()) { list.length = 0; list.push('Click  talk'); return; }
    const s = atScale(); if (s && s.tell) list.push('Click the dial  sell it'); else if (s) list.push(s.undo ? 'X  take the sale back' : 'Click  sell the ' + metres(s.T.L) + ' ' + s.T.kind + ' for $' + paysFor(s.T));
  },
  save() { return { money, met }; },
  load(data) { money = data && +data.money || 0; met = !!(data && data.met); sum0 = money; sold = null; shown = null; }
});
})();
