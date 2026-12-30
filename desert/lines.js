(function () {
'use strict';
const WIDE = 0.04, LIFT = 0.006, BAR = 0.16, FAR = 8, LONGEST = 25, TAP = 0.15, NEAR = 0.2, RUB = 0.15, CATCH = 6, UNDO = 5000, R = Math.PI / 180;
const NAMES = { plank: 'Plank', beam: 'Beam', pole: 'Pole', log: 'Log', giant: 'Giant beam' };
let G, lines = [], drag = null, gone = null;
const turn = d => ((d % 360) + 360) % 360;
function bearing(deg) {
  const m = ((deg % 90) + 90) % 90, off = Math.min(m, 90 - m), axis = Math.round(deg / 90) % 2 ? 'east-west' : 'north-south';
  return off < 0.1 ? 'exactly ' + axis : (off < 0.95 ? off.toFixed(1) : Math.round(off)) + '° off ' + axis;
}
function wayOf(a, b) {
  const deg = turn(Math.atan2(b.z - a.z, b.x - a.x) / R), eighth = Math.round(deg / 45);
  if (Math.abs(deg - eighth * 45) < 0.1 && eighth % 2) return eighth % 4 === 1 ? 'north-east to south-west' : 'north-west to south-east';
  return bearing(deg).replace('exactly ', '');
}
const W_ = 360, H_ = 34, PX = 3;
let strip, pen, note, shown = '';
function makeStrip() {
  const before = document.getElementById('keys'), k = Math.min(2, window.devicePixelRatio || 1);
  strip = document.createElement('canvas'); strip.id = 'compass'; strip.width = W_ * k; strip.height = H_ * k;
  strip.style.cssText = 'position:fixed;left:50%;top:54px;transform:translateX(-50%);width:' + W_ + 'px;height:' + H_ + 'px;background:#1b1814c4;border-radius:6px;pointer-events:none';
  note = document.createElement('div'); note.id = 'compass-words'; note.className = 't';
  note.style.cssText = 'left:50%;top:92px;transform:translateX(-50%);white-space:pre;font-size:14px;background:#1b1814c4;border-radius:6px;padding:2px 9px';
  document.body.insertBefore(strip, before); document.body.insertBefore(note, before);
  pen = strip.getContext('2d'); pen.scale(k, k); pen.textAlign = 'center';
}
function drawStrip(head, mark) {
  const key = head.toFixed(1) + '/' + (mark === null ? '' : mark.toFixed(1)); if (key === shown) return; shown = key;
  pen.clearRect(0, 0, W_, H_);
  for (let d = Math.ceil((head - W_ / 2 / PX) / 15) * 15; d <= head + W_ / 2 / PX; d += 15) {
    const x = W_ / 2 + (d - head) * PX, a = turn(d);
    pen.globalAlpha = Math.min(1, Math.max(0, (W_ / 2 - Math.abs(x - W_ / 2)) / 30));
    pen.fillStyle = '#fff';
    if (a % 45) pen.fillRect(x - 0.5, 5, 1, 6);
    else { pen.font = (a % 90 ? '12px' : '600 15px') + ' "Segoe UI", sans-serif'; if (a === 0) pen.fillStyle = '#ffd84a'; pen.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][a / 45], x, 15); }
  }
  pen.globalAlpha = 1; pen.fillStyle = '#fff'; pen.fillRect(W_ / 2 - 1, 17, 2, 3);
  pen.font = '12px "Segoe UI", sans-serif'; pen.fillText(Math.round(head) % 360 + '°', W_ / 2, 32);
  if (mark !== null) {
    const off = turn(mark - head + 180) - 180, x = Math.max(7, Math.min(W_ - 7, W_ / 2 + off * PX));
    pen.fillStyle = '#ffa726'; pen.beginPath(); pen.moveTo(x, 18); pen.lineTo(x + 6, 27); pen.lineTo(x - 6, 27); pen.fill();
  }
}
function compass() {
  const head = turn(G.p.yaw / R), H = G.W.hold, T = H ? H.T : G.look && G.look.T; let mark = null, say = '';
  if (T && NAMES[T.kind]) { const l = G.lies(T); if (Math.abs(l.tilt) < 1.2) {
    const deg = turn(l.yaw / R); mark = Math.abs(turn(deg - head + 180) - 180) > 90 ? turn(deg + 180) : deg;
    say = NAMES[T.kind] + ': ' + bearing(deg);
  } }
  drawStrip(head, mark); G.set('compass-words', say);
}
function spot() {
  const P = window.NAILS, o = G.cam.position, d = G.V3(0, 0, -1).applyQuaternion(G.cam.quaternion); if (d.y > -0.02) return null;
  const under = t => { const x = o.x + d.x * t; if (!P.onBank(x)) return false; const deep = P.top(x) - (o.y + d.y * t); return deep >= 0 && deep < 1; };
  const flat = Math.hypot(d.x, d.z), most = Math.min(30, FAR / Math.max(flat, 1e-3));
  for (let last = 0; last < most; last += 0.2) {
    const t = last + 0.2; if (!under(t)) continue;
    let lo = last, hi = t; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (under(m)) hi = m; else lo = m; }
    const x = o.x + d.x * hi; if (P.top(x) - (o.y + d.y * hi) > 0.02) return null;
    return hi * flat <= FAR ? { x, z: o.z + d.z * hi } : null;
  }
  return null;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function fromLine(q, L) { const x = L.b.x - L.a.x, z = L.b.z - L.a.z, t = Math.max(0, Math.min(1, ((q.x - L.a.x) * x + (q.z - L.a.z) * z) / (x * x + z * z || 1))); return Math.hypot(q.x - L.a.x - x * t, q.z - L.a.z - z * t); }
function lineAt(q) { let best = null, D = RUB; for (const L of lines) { const d = fromLine(q, L); if (d <= D) { D = d; best = L; } } return best; }
function endNear(q) { let best = null, D = NEAR; for (const L of lines) for (const e of [L.a, L.b]) { const d = dist(q, e); if (d <= D) { D = d; best = e; } } return best; }
const free = () => !(G.keys.ShiftLeft || G.keys.ShiftRight);
function ends() {
  const raw = drag.to, a = free() && endNear(drag.from) || drag.from; let b = raw;
  if (free()) {
    const x = raw.x - a.x, z = raw.z - a.z, deg = Math.atan2(z, x) / R, to = Math.round(deg / 45) * 45;
    if (Math.abs(deg - to) <= CATCH) { const c = Math.round(Math.cos(to * R) * 1e9) / 1e9, s = Math.round(Math.sin(to * R) * 1e9) / 1e9, l = (x * c + z * s) / (c * c + s * s); b = { x: a.x + c * l, z: a.z + s * l }; }
    const e = endNear(raw); if (e && dist(e, a) >= TAP) b = e;
  }
  const l = dist(a, b); if (l > LONGEST) b = { x: a.x + (b.x - a.x) * LONGEST / l, z: a.z + (b.z - a.z) * LONGEST / l };
  return { a: { x: a.x, z: a.z }, b: { x: b.x, z: b.z } };
}
function follow() { if (!drag || !drag.from) return; const q = spot(); if (q) drag.to = q; }
let dark, hair, amber, amberHair, ghost = null, ghostKey = '';
function picture(a, b, fill, thin) {
  const P = window.NAILS, pos = [], mid = [], len = dist(a, b) || 1, ux = (b.x - a.x) / len, uz = (b.z - a.z) / len;
  const y = x => P.top(x) + LIFT;
  const quad = (p, q) => {
    const l = dist(p, q) || 1, nx = -(q.z - p.z) / l * WIDE / 2, nz = (q.x - p.x) / l * WIDE / 2, c = [[p.x + nx, p.z + nz], [p.x - nx, p.z - nz], [q.x + nx, q.z + nz], [q.x - nx, q.z - nz]];
    if (c.some(([x]) => !P.onBank(x))) return false;
    for (const i of [0, 2, 1, 1, 2, 3]) pos.push(c[i][0], y(c[i][0]), c[i][1]); return true;
  };
  const n = Math.max(1, Math.ceil(len / 0.2)), at = i => ({ x: a.x + ux * len * i / n, z: a.z + uz * len * i / n });
  for (let i = 0; i < n; i++) { const p = at(i), q = at(i + 1); if (quad(p, q)) mid.push(p.x, y(p.x) + 0.001, p.z, q.x, y(q.x) + 0.001, q.z); }
  for (const e of [a, b]) quad({ x: e.x + uz * BAR / 2, z: e.z - ux * BAR / 2 }, { x: e.x - uz * BAR / 2, z: e.z + ux * BAR / 2 });
  const geo = v => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g; };
  const o = new THREE.Group(); o.add(new THREE.Mesh(geo(pos), fill), new THREE.LineSegments(geo(mid), thin)); G.scene.add(o); return o;
}
const drop = o => { if (!o) return; G.scene.remove(o); for (const c of o.children) c.geometry.dispose(); };
function add(a, b) { lines.push({ a, b, o: picture(a, b, dark, hair) }); }
function preview() {
  const e = drag && drag.from && dist(drag.from, drag.to) >= TAP ? ends() : null, key = e ? [e.a.x, e.a.z, e.b.x, e.b.z].map(v => v.toFixed(3)).join() : '';
  if (key === ghostKey) return; ghostKey = key; drop(ghost); ghost = e ? picture(e.a, e.b, amber, amberHair) : null;
}
const fresh = () => gone && performance.now() - gone.at < UNDO;
function tap(q) {
  const L = q && lineAt(q);
  if (fresh() && (!L || fromLine(q, gone) <= RUB)) { add(gone.a, gone.b); gone = null; G.burst(700, 0.1, 0.1); return; }
  if (!L) return;
  drop(L.o); lines.splice(lines.indexOf(L), 1); gone = { a: L.a, b: L.b, at: performance.now() }; G.burst(500, 0.15, 0.15);
}
(window.EXTRAS = window.EXTRAS || []).push({
  name: 'lines',
  keys: [['Tap G at a line', 'rub it out'], ['Shift with G', 'draw with no catching']],
  init(game) {
    G = game; makeStrip();
    const flat = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    dark = flat('#4a3d2c'); amber = flat('#ffc21c'); hair = new THREE.LineBasicMaterial({ color: '#4a3d2c' }); amberHair = new THREE.LineBasicMaterial({ color: '#ffc21c' });
  },
  reset() { for (const L of lines) drop(L.o); lines = []; drag = gone = null; preview(); },
  key(code) {
    if (code !== 'KeyG' || (G.hands && G.hands() === 'saw' && !G.W.hold)) return false;
    const q = spot(); drag = { from: q, to: q }; if (!q && !fresh()) G.knock(0.6); return true;
  },
  keyUp(code) {
    if (code !== 'KeyG' || !drag) return;
    follow();
    if (!drag.from || dist(drag.from, drag.to) < TAP) tap(drag.from);
    else { const e = ends(); if (dist(e.a, e.b) >= TAP) { add(e.a, e.b); gone = null; G.burst(300, 0.2, 0.2); } }
    drag = null; preview();
  },
  words(list) {
    if (drag && drag.from) { follow(); if (dist(drag.from, drag.to) >= TAP) { const e = ends(); list.push(dist(e.a, e.b).toFixed(2) + ' m   ' + wayOf(e.a, e.b)); } return; }
    if (G.W.hold || G.look || !lines.length) return;
    const q = spot(); if (!q) return;
    if (fresh() && fromLine(q, gone) <= RUB) list.push('G  put the line back'); else if (lineAt(q)) list.push('G  rub out the line');
  },
  draw() {
    if (drag && !G.keys.KeyG) drag = null;
    follow(); preview(); compass();
  },
  save() { const r = v => Math.round(v * 1000) / 1000; return lines.map(L => [r(L.a.x), r(L.a.z), r(L.b.x), r(L.b.z)]); },
  load(data) { this.reset(); if (Array.isArray(data)) for (const [x, z, X, Z] of data) add({ x, z }, { x: X, z: Z }); }
});
})();
