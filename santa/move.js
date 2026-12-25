/* How the reindeer and Santa move. No drawing: takes keys and time, changes positions, returns a list of what happened. */
(function () {
  'use strict';
  const { clamp, lerp } = G, D = Math.PI / 180, wrap = G.wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), N = G.N;
  /* move, or slide along whatever is in the way at whatever angle it stands. 0 = clear, 1 = slid, 2 = could not move */
  const walls = (x, z, y, step, nx, nz) => { if (!G.blocked(nx, nz, y, step)) return [nx, nz, 0]; const dx = nx - x, dz = nz - z; for (const a of [.4, .8, 1.2, 1.5, 1.75]) for (const s of [1, -1]) { const c = Math.cos(a), q = Math.sin(a) * s, k = Math.max(.25, c), X = x + (dx * c - dz * q) * k, Z = z + (dz * c + dx * q) * k; if (!G.blocked(X, Z, y, step)) return [X, Z, 1]; } return [x, z, 2]; };
  const WATER = -.35;

  /* ---- the reindeer ----  mode: ground, air (falling or leaping), fly, swim */
  G.newDeer = (x, z, yaw) => ({ x, z, y: G.ground.h(x, z), yaw: yaw || 0, v: 0, vy: 0, turn: 0, bank: 0, climb: 0, mode: 'ground', stun: 0, airT: 0, flop: false, on: null, bumpT: 0, wind: 1, spent: false, fast: false });
  /* i: { leap (0 to 2, how well he leaps), w, s, a, d, shift (boost), space (just pressed), yaw, pitch (camera, radians), canFly } */
  G.stepDeer = (d, i, dt) => {
    const R = N.ride, ev = [], say = (n, k) => ev.push({ n, k }); d.bumpT -= dt; d.buf = i.space ? .28 : (d.buf || 0) - dt; const leapNow = d.buf > 0 && (d.mode === 'ground' && d.stun <= 0 || d.mode === 'air' && d.free && d.airT < .4);
    if (leapNow && d.mode === 'air') { d.mode = 'ground'; d.free = false; }
    /* boost: a few seconds of breath, then he needs to get it back */
    const fast = !!i.shift && !!i.w && !d.spent && d.stun <= 0 && !d.on && (d.mode === 'fly' || d.mode === 'ground' && d.v > 2 || d.mode === 'air' && d.fast); if (fast && !d.fast) say('boost'); d.fast = fast;
    d.wind = clamp(d.wind + (fast ? -dt / R.boostSecs : dt / R.boostRest), 0, 1); if (d.wind <= 0 && !d.spent) { d.spent = true; say('puffed'); } if (d.spent && d.wind > .4 && !i.shift) d.spent = false;
    const side = i.side || (i.a ? 1 : 0) - (i.d ? 1 : 0), want = wrap(i.yaw + side * 1.15 - d.yaw);
    const steer = (max, on) => { const w = on ? clamp(want * 3.6, -max * D, max * D) : 0; d.turn += (w - d.turn) * Math.min(1, dt * 7); d.yaw = wrap(d.yaw + d.turn * dt); };
    const land = (sink, s) => {
      d.on = s.solid; d.y = s.h; d.vy = 0; d.climb = 0; d.airT = 0; d.mode = 'ground';
      if (d.flop) { d.flop = false; d.stun = .55; d.v *= .4; say('flop', sink); }
      else if (sink < (d.fromFly ? 3 : 6.4 + 3.2 * (i.leap || 0))) say('land', sink); else if (sink < (d.fromFly ? 9.5 : 11 + 4 * (i.leap || 0))) { /* the better he leaps, the harder he can land */ d.stun = .42; d.v *= .62; say('splay', sink); } else { d.stun = .75; d.v *= .2; say('wipe', sink); }
      d.fromFly = false; if (s.solid) { d.v = Math.min(d.v, 7); say('roof', sink); }
    };
    if (d.mode === 'swim') { const W = G.MAP.water, a = d.x - W.x0, b = W.x1 - d.x, t = d.shore || (d.shore = a < b ? -1 : 1); d.yaw = wrap(d.yaw + wrap(t * Math.PI / 2 - d.yaw) * Math.min(1, dt * 2)); d.v = 4.2; d.x += t * d.v * dt; d.y = WATER; if (G.ground.kind(d.x, d.z) !== 'water') { d.mode = 'ground'; d.shore = 0; d.y = G.ground.h(d.x, d.z); say('ashore'); } return ev; }
    if (d.mode === 'ground') {
      if (d.stun > 0) { d.stun -= dt; d.v = Math.max(0, d.v - 7 * dt); steer(20, false); if (d.stun <= 0) say('up'); }
      else {
        steer(lerp(125, 62, clamp(d.v / R.top, 0, 1)), i.w || side || d.v > 1.5);
        const fx = Math.sin(d.yaw), fz = Math.cos(d.yaw), sl = d.on ? 0 : clamp((G.ground.h(d.x + fx, d.z + fz) - G.ground.h(d.x - fx, d.z - fz)) / 2, -1, 1), top = d.on ? 4.5 : lerp(R.top, R.topTrail, G.land.trod(d.x, d.z)) + (fast ? R.boostTop : 0);
        let a = -9.8 * sl / Math.hypot(1, sl) * .4; if (i.w) { if (d.v < R.first) d.v = R.first; a += d.v < top ? R.accel * (fast ? R.boostAccel : 1) * (1.12 - Math.pow(d.v / top, 3)) : -4; } else a -= d.v > 0 ? 1.6 + .14 * d.v : 0; if (d.on && d.v > top) a -= 16;
        if (i.s) { if (d.v > .2) a -= 15; else a -= 5; } d.v = clamp(d.v + a * dt, i.s ? -1.7 : 0, 22); if (!i.s && !i.w && d.v < .25) d.v = 0;
        if (leapNow && d.v < 0) d.v = 0;
        if (leapNow) { d.airT = 0; d.buf = 0; d.free = false; if (d.v >= R.leapNeeds || i.canFly) { d.mode = 'air'; if (i.canFly) d.v = Math.max(d.v, d.on ? 9 : 7.5); d.vy = R.leapUp[i.leap || 0] + Math.max(0, d.vy) * .5; if (!i.canFly) d.v = Math.min(24, d.v + R.leapFast[i.leap || 0]); d.on = null; say('leap'); } else { d.mode = 'air'; d.flop = true; d.vy = 2.7; d.v = Math.max(d.v, 2.6); d.on = null; say('hop'); } }
      }
    }
    if (d.mode === 'ground') {
      const st = 1.5, fx = Math.sin(d.yaw) * d.v * dt, fz = Math.cos(d.yaw) * d.v * dt; let [nx, nz, hit] = walls(d.x, d.z, d.y, st, d.x + fx, d.z + fz);
      if (hit) { if (hit > 1 || d.v > 3) { if (d.v > 4 && d.bumpT < 0) { say('bump', d.v); d.bumpT = .5; } d.v *= hit > 1 ? .2 : Math.pow(.05, dt); } }
      if (G.ground.kind(nx, nz) === 'water' && !(d.on)) { if (d.v > 4) { d.stun = .5; say('balk', d.v); } d.v = 0; nx = d.x; nz = d.z; }
      const s = G.surface(nx, nz, d.y, st + .1), was = d.on; d.x = nx; d.z = nz; const r = (s.h - d.y) / dt, drop = d.y + d.vy * dt - s.h;
      if ((drop > .3 && d.vy > 1.8 && d.v > 8) || d.y - s.h > .75) { d.mode = 'air'; d.free = true; d.airT = 0; d.on = null; d.y += d.vy * dt; d.vy = Math.min(d.vy, 7); say('hopoff'); }
      else { d.vy += (clamp(r, -9, 9) - d.vy) * Math.min(1, dt * 14); d.y = d.y - s.h > .02 ? Math.max(s.h, d.y - 9 * dt) : lerp(d.y, s.h, Math.min(1, dt * 26)); d.on = s.solid; if (s.solid && !was) { d.v = Math.min(d.v, 7); say('roof', 0); } }
      d.bank += (clamp(-d.turn * .28 * clamp(d.v / 12, 0, 1), -.3, .3) - d.bank) * Math.min(1, dt * 8); return ev;
    }
    /* off the ground */
    d.airT += dt; let dx, dz;
    if (d.mode === 'air' && i.canFly && !d.flop && d.airT > .3) { d.mode = 'fly'; d.fromFly = true; d.climb = Math.atan2(d.vy, Math.max(d.v, 6)) / D; say('fly'); }
    if (d.mode === 'fly' && !i.canFly) { d.mode = 'air'; say('sinks'); }
    if (d.mode === 'fly') {
      steer(i.s ? 80 : 66, true); let t = clamp(i.pitch / D + 11, R.climbMin, R.climbMax); if (i.s) t = Math.min(t, 0) * .7 + 5; else if (d.v < R.stall) t = Math.min(t, -8 - (R.stall - d.v) * 7); if (d.y > R.ceiling) t = Math.min(t, (R.ceiling - d.y) * .5);
      d.climb += clamp((t - d.climb) * 4.5, -95, 70) * dt; const c = d.climb * D; d.v = clamp(d.v + ((i.w ? R.push + (fast ? R.boostPush : 0) : 0) - R.drag * d.v * d.v - R.g * Math.sin(c) - (i.s ? 9 : 0)) * dt, i.s ? Math.min(d.v, 1.4) : 3, 32);
      d.vy = d.v * Math.sin(c) - (i.s ? 2.5 : 0); const h = d.v * Math.cos(c); dx = Math.sin(d.yaw) * h * dt; dz = Math.cos(d.yaw) * h * dt;
      /* a gentle hand towards the roof you are coming down on */
      if (d.climb < 2 || i.s) for (const o of G.solids) { const ox = o.x - d.x, oz = o.z - d.z, q = Math.hypot(ox, oz); if (q > 14 || q < 1) continue; const up = d.y - (o.roofY === undefined ? d.y : o.roofY); if (up < 0 || up > 11) continue; const along = (ox * dx + oz * dz) / (Math.hypot(dx, dz) || 1); if (along < 0) continue; const sx = ox - dx / (Math.hypot(dx, dz) || 1) * along, sz = oz - dz / (Math.hypot(dx, dz) || 1) * along, sl = Math.hypot(sx, sz) || 1, p = Math.min(1.5, sl) * dt; dx += sx / sl * p; dz += sz / sl * p; }
      d.bank += (clamp(-d.turn / (62 * D) * 35 * D, -.62, .62) - d.bank) * Math.min(1, dt * 5);
    } else { steer(28, true); if (d.fromFly) d.vy = d.vy < -5 ? Math.min(-5, d.vy + 12 * dt) : Math.max(-5, d.vy - 6 * dt); /* the lift wears off softly */ else d.vy -= R.gravity * dt; dx = Math.sin(d.yaw) * d.v * dt; dz = Math.cos(d.yaw) * d.v * dt; d.climb += (clamp(Math.atan2(d.vy, Math.max(d.v, 4)) / D, -35, 30) - d.climb) * Math.min(1, dt * 8); d.bank *= Math.pow(.02, dt); }
    const [nx, nz, hit] = walls(d.x, d.z, d.y + Math.min(0, d.vy * dt), 1.5, d.x + dx, d.z + dz); if (hit && d.bumpT < 0) { say('bump', d.v); d.bumpT = .5; d.v *= hit > 1 ? .25 : .7; if (hit > 1 && d.mode === 'fly') { d.mode = 'air'; d.vy = 1; } }
    d.x = nx; d.z = nz; d.y += d.vy * dt; const s = G.surface(nx, nz, d.y, 1.7), over = G.ground.kind(nx, nz) === 'water' && !s.solid;
    if (over) { if (d.y <= WATER) { d.mode = 'swim'; d.y = WATER; d.shore = 0; d.climb = 0; d.bank = 0; say('splash', -d.vy); } }
    else if (d.y <= s.h) { const e = .8, up = s.solid ? 0 : (G.ground.h(nx + Math.sin(d.yaw) * e, nz + Math.cos(d.yaw) * e) - G.ground.h(nx, nz)) / e; const hard = Math.max(0, -d.vy); /* flying into a slope makes you skid, only a real drop throws you off */ land(hard < 9.4 && d.fromFly ? Math.min(9.4, hard + Math.max(0, clamp(up, -1, 1)) * d.v * .3) : Math.max(0, hard + clamp(up, -1.2, 0) * d.v * .9), { /* coming down along a downhill slope is soft */  h: s.h, solid: s.solid }); }
    return ev;
  };

  /* ---- Santa on foot ----  i: { w, s, a, d, shift, space, yaw } ; room: { floor, x0, x1, z0, z1, blocks, home } when indoors */
  G.newWalker = (x, z, yaw) => ({ x, z, y: G.ground.h(x, z), yaw: yaw || 0, vx: 0, vz: 0, vy: 0, v: 0, air: false, stun: 0, on: null });
  G.stepWalker = (p, i, dt, room) => {
    const F = N.foot, ev = [], say = (n, k) => ev.push({ n, k }); if (p.stun > 0) { p.stun -= dt; p.vx = p.vz = 0; if (p.stun <= 0) say('up'); }
    let fx = i.push || (i.w ? 1 : 0) - (i.s ? 1 : 0), sx = i.side || (i.a ? 1 : 0) - (i.d ? 1 : 0), l = Math.hypot(fx, sx), tx = 0, tz = 0;
    if (l && p.stun <= 0) { const y = i.yaw + Math.atan2(sx, fx), k = room ? 1 : p.on ? .7 : G.land.trod(p.x, p.z), sp = room ? (i.shift ? F.roomFast : F.room) : i.shift ? lerp(F.freshFast, F.trodFast, k) : lerp(F.fresh, F.trod, k); tx = Math.sin(y) * sp; tz = Math.cos(y) * sp; p.yaw = wrap(p.yaw + clamp(wrap(y - p.yaw) * 12, -10, 10) * dt); }
    const g = p.air ? 3 : l ? 14 : 18, m = Math.min(1, g * dt / 2.2 + (p.air ? 0 : .02)); p.vx += (tx - p.vx) * m; p.vz += (tz - p.vz) * m; p.v = Math.hypot(p.vx, p.vz); if (!l && p.v < .08) p.vx = p.vz = p.v = 0;
    if (room) { let [lx, lz] = G.toLocal(room.home, p.x + p.vx * dt, p.z + p.vz * dt); lx = clamp(lx, room.x0, room.x1); lz = clamp(lz, room.z0, room.z1); for (const b of room.blocks) { const dx = lx - b.x, dz = lz - b.z, q = Math.hypot(dx, dz); if (q < b.r && q > 0) { lx = b.x + dx / q * b.r; lz = b.z + dz / q * b.r; } } [p.x, p.z] = G.toWorld(room.home, lx, lz); p.y = room.floor; return ev; }
    if (i.space && !p.air && p.stun <= 0) { p.vy = F.jump; p.air = true; p.on = null; say('jump'); }
    let [nx, nz] = walls(p.x, p.z, p.y, .6, p.x + p.vx * dt, p.z + p.vz * dt); if (G.ground.kind(nx, nz) === 'water') { nx = p.x; nz = p.z; } p.x = nx; p.z = nz;
    if (p.air) p.y += p.vy * dt; const s = G.surface(nx, nz, p.y, .6);
    if (p.air) { p.vy -= 14 * dt; if (p.y <= s.h && p.vy < 0) { p.air = false; p.y = s.h; p.on = s.solid; if (p.vy < -8) { p.stun = 1; say('flat', -p.vy); } else say('land', -p.vy); p.vy = 0; } }
    else if (p.y - s.h > .5) { p.air = true; p.vy = 0; p.on = null; } else { p.y += (s.h - p.y) * Math.min(1, dt * 18); p.on = s.solid; }
    return ev;
  };
})();
