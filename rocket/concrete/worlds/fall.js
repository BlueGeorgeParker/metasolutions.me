



(function () {
  const S0 = 3962, TRIG = 3722, HIT = 4.15;

  const X0 = 16, HB = 10.5, DEEP = 15, FH = 3.4, NLO = 12, NUP = 16, LK = NLO * FH, LEN = LK + NUP * FH;
  const RAD = Math.PI / 180, REST = 70 * RAD, SNAP = 9 * RAD, EDGE = -22, BITE = 1.8, POKE = 1.6;
  const ROOF = HB + (X0 - EDGE) / Math.tan(REST) + BITE, TOUCH = Math.atan2(X0 - EDGE, ROOF - HB);
  const spot = (u, v, th, de) => { if (v > LK) { const y = v - LK, a = u; u = a * Math.cos(de) - y * Math.sin(de); v = LK + a * Math.sin(de) + y * Math.cos(de); } return [X0 + u * Math.cos(th) - v * Math.sin(th), HB + u * Math.sin(th) + v * Math.cos(th)]; };
  const TIP = spot(0, LEN, REST, SNAP), CORE = TIP[0] + POKE;
  const ease = TRACK.ease, STEP = 1 / 240, LEANS = [], SNAPS = [];
  {
    const T1 = .75, jolt = t => (.35 * ease(0, .12, t) + .65 * ease(.5, .62, t)) * 1.3 * RAD, run = (K, keep) => { let th = jolt(T1), w = .055, t = T1; while (th < TOUCH && t < 20) { w += K * Math.sin(th) * STEP; th += w * STEP; t += STEP; if (keep) keep.push(th); } return [t, w]; };
    let a = .05, b = 6; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (run(m)[0] > HIT) a = m; else b = m; }
    for (let t = 0; t < T1; t += STEP) LEANS.push(jolt(t)); let w = run(b, LEANS)[1], th = LEANS[LEANS.length - 1]; const n = LEANS.length; let d = 0, dw = w * .9, hit = false; w *= .24; for (let i = 0; i < n; i++) SNAPS.push(0);
    for (let t = HIT; t < 14; t += STEP) { w += (-81 * (th - REST) - 2 * .2 * 9 * w) * STEP; th += w * STEP; if (!hit) { d += dw * STEP; if (d > SNAP) { hit = true; dw *= .16; } } else { dw += (-150 * (d - SNAP) - 2 * .2 * 12 * dw) * STEP; d += dw * STEP; } LEANS.push(th + .22 * RAD * ease(9.2, 9.5, t)); SNAPS.push(d); }
  }
  const at = (L, t) => { if (t <= 0) return 0; const x = Math.min(L.length - 1.001, t / STEP), i = Math.floor(x); return L[i] + (L[i + 1] - L[i]) * (x - i); };
  const where = (u, v, t) => spot(u, v, at(LEANS, t), at(SNAPS, t));
  const TIPHIT = HIT + SNAPS.slice(Math.round(HIT / STEP)).findIndex(d => d > SNAP) * STEP;
  const outline = [[-15, 4], [-15, 24], [-11, 24], [-11, 28], [11, 28], [11, 24], [15, 24], [15, 4], [11, 4], [11, 0], [-11, 0], [-11, 4]];

  const BLOCKS = [[3768, 3803, 15, 47, -3, 0], [3811, 3846, 17, 52, -9, 3], [3853, 3893, 14.5, 44, -1.5, 0], [3901, 3938, 16, 50, -5, 0], [3990, 4026, 17, 50, 13, 0],
    [3772, 3808, -50, -16, -7, 3], [3816, 3852, -44, -14.5, -1, 0], [3859, 3897, -52, -17, -10, 0], [3904, 3939, -48, -15, -3.5, 0], [3996, 4032, -52, -17, 9, 3]];
  const INK = { wall: 0x9d9284, slab: 0x7c7672, bar: 0x6b3a26, steel: 0x3a3648, dark: 0x1c1926, amber: 0xffa030, red: 0xff2a22 };
  const V3 = (v, a) => v.set(a[0], a[1], a[2]);

  WORLD.add({ name: 'fall', from: 3723, to: 4344, show: 160,
    claim(kit) {
      const out = [], put = (s, t, r) => { const p = kit.square(s)(0, t, 0); out.push([p[0], p[2], r]); };
      for (const t of [30, 62, 0, -30, -62, -92]) put(S0, t, 30); for (let s = 3765; s < 3950; s += 24) for (const t of [32, 58, -32, -58]) put(s, t, 22 - (Math.abs(t) > 50 ? 6 : 0)); for (const s of [4006, 4024]) for (const t of [34, -35]) put(s, t, 24); return out; },

    build(kit) {
      const { V, rnd } = kit, me = this, S = kit.square(S0), many = n => Array.from({ length: n }, (_, i) => i), some = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)], C = x => new THREE.Color(x);
      const uFall = me.uFall = { value: -1 }, NEVER = 1e6;


      const floods = [[[-50, 24, -1], [-6, 26, 48]], [[-46, -22, 0], [-8, 22, 60]], [[-104, 20, 2], [-14, 26, 78]], [[-32, -46, -2], [-6, -24, 24]]].map(([p, q]) => [V(...S(...p)), V(...S(...q))]);
      const uniforms = { uFall, uFl: { value: floods.map(f => f[0]) }, uFa: { value: floods.map(f => f[1].clone().sub(f[0]).normalize()) } };
      const LIGHT = `uniform float uFall; uniform vec3 uFl[4]; uniform vec3 uFa[4]; float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
        vec3 lightAt(vec3 n, vec3 w){ vec3 c=mix(vec3(.30,.17,.19),vec3(.40,.32,.52),n.y*.5+.5)+vec3(1.,.5,.3)*max(0.,dot(n,normalize(uSunDir+vec3(0.,.25,0.))))*.5;
          for(int i=0;i<4;i++){ vec3 l=uFl[i]-w; float d=length(l); l/=d; c+=vec3(.80,.93,1.)*1.05*max(0.,dot(n,l)*.85+.15)*smoothstep(.72,.93,dot(-l,uFa[i]))/(1.+d*d/2600.); } return c; }`;

      const paint = kit.shader(`attribute float glow; varying vec3 w,n,c; varying float g; void main(){ mat4 m=modelMatrix; c=color;
          #ifdef USE_INSTANCING
          m=modelMatrix*instanceMatrix;
          #endif
          #ifdef USE_INSTANCING_COLOR
          c*=instanceColor;
          #endif
          vec4 p=m*vec4(position,1.); w=p.xyz; n=mat3(m)*normal; g=glow; gl_Position=projectionMatrix*viewMatrix*p; }`,
        LIGHT + `varying vec3 w,n,c; varying float g; void main(){ vec3 m=normalize(n); if(dot(m,uCam-w)<0.) m=-m; vec3 o=c*lightAt(m,w)*(.86+.2*noise(w.xz*.9+w.y*.7)); float x=fract(uTime*.8-g);
          o+=c*(g<1.5?g:1.7*smoothstep(0.,.06,x)*(1.-smoothstep(.2,.42,x))); gl_FragColor=vec4(haze(o,w),1.); }`, { uniforms, vertexColors: true, side: THREE.DoubleSide });
      const done = (B, into) => { const m = B.done(); m.material.dispose(); m.material = paint; if (into) into.add(m); return m; };


      const wallMat = kit.shader(`attribute vec3 side,tint; attribute vec2 cell; attribute vec4 info; varying vec3 w,n,tg,up,c; varying vec2 u; varying vec4 k;
          void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; mat3 m=mat3(modelMatrix); n=m*normal; tg=m*side; up=m*vec3(0.,1.,0.); c=tint; u=cell; k=info; gl_Position=projectionMatrix*viewMatrix*p; }`,
        LIGHT + `varying vec3 w,n,tg,up,c; varying vec2 u; varying vec4 k;
        float edge(float a,float b,float x,float s){ return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x)); }
        void main(){ if(uFall>k.y) discard; vec3 v=w-uCam; float far=length(v); vec3 d=v/far, m=normalize(n); vec2 id=floor(u), f=fract(u); float kind=floor(k.w+.5), seed=floor(k.x*1000.+.5), r=hash(id+seed*.097), q=hash(id*1.7+seed*.031);
          float left=k.z-uFall, live=left<0.?0.:left<.9?step(.45,hash(vec2(floor(uTime*17.),r*91.))):1.; vec3 o;
          if(dot(m,d)>0.){ if(kind>.5&&kind<1.5) m=-m; else { o=c*(.13+.10*live); gl_FragColor=vec4(haze(o,w),1.); return; } }
          float grime=.72+.34*noise(vec2(u.x*3.1+seed*.05,u.y*.35))+.16*noise(u*vec2(7.,5.)); vec3 lit=lightAt(m,w), wall=c*lit*grime;
          if(kind>.5&&kind<1.5){ vec3 pap=c*(.8+.2*step(.5,fract(u.x*5.))); o=pap*(lit*.45+vec3(1.,.66,.36)*(.10+.95*live)*(1.15-.8*abs(f.y-.75))); }
          else if(kind>1.5&&kind<2.5) o=wall*(.75+.25*edge(.03,.97,f.x,.02)*edge(.03,.97,f.y,.02));
          else { bool office=kind>2.5; float s=min(.5,fwidth(u.x)+.004), z=min(.5,fwidth(u.y)+.004); float pane=office?edge(.05,.95,f.x,s)*edge(.14,.92,f.y,z):edge(.15,.85,f.x,s)*edge(.27,.84,f.y,z), bar=office?1.:1.-.8*edge(.485,.515,f.x,s)*(1.-smoothstep(120.,260.,far));
            vec3 ray=vec3(dot(d,tg)/2.9,dot(d,up)/3.4,max(.02,-dot(d,m))/4.); vec2 a=ray.xy+vec2(1e-5), e=f-.5, t2=(.5*sign(a)-e)/a; float tz=1./ray.z, t=min(tz,min(t2.x,t2.y)); vec3 h=vec3(e,0.)+ray*t;
            float back=step(tz,t+1e-4), shade=back>.5?.8-.45*step(h.y,-.5+.75*hash(vec2(floor((h.x+.5)*4.),r*70.)))*step(.3,q):t2.y<=t+1e-4?(ray.y>0.?1.05:.34):.55; shade*=1.-.35*h.z;
            float on=step(office?.80:.46,r); vec3 warm=office?mix(vec3(.45,.85,.95),vec3(1.,.8,.55),step(.6,q)):mix(vec3(1.,.67,.34),vec3(1.,.83,.6),q); if(!office&&q>.86) warm=vec3(.45,.6,1.);
            if(office&&hash(vec2(id.y,seed*.013))>.82){ on=1.; warm=vec3(1.,.13,.10)*(.55+.45*sin(uTime*4.+id.y)); }
            vec3 room=warm*shade*on*live*(office?.75:1.35)*(.55+.6*hash(id.yx+3.)); if(!office){ float col=hash(vec2(id.x,seed*.21)); if(f.y<.24&&f.x>.13&&f.x<.87) wall*=col<.3?vec3(.45,.72,.70):col<.55?vec3(1.05,.72,.42):vec3(.92); if(hash(id*2.3+seed*.05)<.09){ wall*=vec3(.95,.70,.46)*(.65+.35*step(.12,fract(f.y*4.))); pane=0.; } } if(!office&&q<.3) room=warm*on*live*(.7+.12*sin(f.x*60.)); float fres=.10+.55*pow(1.-abs(dot(d,m)),3.);
            o=mix(wall*(office?.55:1.),(room+c*.03)*bar+skyAt(reflect(d,m))*fres*(office?.9:.6),pane); }
          gl_FragColor=vec4(haze(o,w),1.); }`, { uniforms, side: THREE.DoubleSide, extensions: { derivatives: true } });
      function walls() {
        const L = { position: [], normal: [], side: [], cell: [], info: [], tint: [] }, idx = [], sub = (a, b) => a.map((x, i) => x - b[i]);
        const W = { put(P, a0, t0, a1, t1, h0, h1, box, kind, seed, color, open = NEVER, dark = NEVER) {
          const q = [P(a0, t0, h0), P(a1, t1, h0), P(a1, t1, h1), P(a0, t0, h1)], x = TRACK.norm(sub(q[1], q[0])), n = TRACK.norm(TRACK.cross(x, sub(q[3], q[0]))), k = L.position.length / 3, c = C(color);
          q.forEach((p, i) => { L.position.push(...p); L.normal.push(...n); L.side.push(...x); L.cell.push(i === 1 || i === 2 ? box[1] : box[0], i > 1 ? box[3] : box[2]); L.info.push(seed, open, dark, kind); L.tint.push(c.r, c.g, c.b); }); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); return W; },
          done(into) { const g = new THREE.BufferGeometry(); for (const n in L) g.setAttribute(n, new THREE.Float32BufferAttribute(L[n], n === 'cell' ? 2 : n === 'info' ? 4 : 3)); g.setIndex(idx); g.computeBoundingSphere(); const m = new THREE.Mesh(g, wallMat); (into || kit.group).add(m); return m; } }; return W;
      }
      const bar = (B, a, b, r, color, glow = 0) => { const d = TRACK.norm(b.map((x, i) => x - a[i])), x = TRACK.norm(TRACK.cross(d, Math.abs(d[1]) > .8 ? [1, 0, 0] : [0, 1, 0])), y = TRACK.cross(d, x), c = many(3).map(i => { const q = i * 2.094; return x.map((e, j) => (e * Math.cos(q) + y[j] * Math.sin(q)) * r); }), p = (o, i) => o.map((e, j) => e + c[i % 3][j]); for (let i = 0; i < 3; i++) B.face([p(a, i), p(a, i + 1), p(b, i + 1), p(b, i)], color, glow); };


      const lost = [];
      function storeys(P, W, B, o) {
        const fh = o.fh, n = o.plan.length;
        o.plan.forEach((p, e) => {
          const q = o.plan[(e + 1) % n], da = q[0] - p[0], dt = q[1] - p[1], len = Math.hypot(da, dt), N = Math.max(1, Math.round(len / 2.9)), A = da / len, D = dt / len, out = [-D, A], X = (x, y) => [p[0] + A * x + out[0] * y, p[1] + D * x + out[1] * y];
          const box = (x0, x1, y0, y1, h0, h1, color, glow, skip) => { const a = X(x0, y0), b = X(x1, y1); B.box(P, Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), h0, h1, color, glow, skip); };
          if (o.open || o.dark) for (let j = o.from; j < o.to; j++) for (let i = 0; i < N; i++) {
            const when = o.open ? o.open(e, i, j, N) : NEVER, a = X(len * i / N, 0), b = X(len * (i + 1) / N, 0), h = o.h0 + j * fh; W.put(P, a[0], a[1], b[0], b[1], h, h + fh, [i, i + 1, j, j + 1], o.kind, o.seed + e * .013, o.color, when, o.dark ? o.dark(e, i, j) : NEVER);
            if (when < NEVER) {
              const deep = len > 5 ? 4.2 : 2.4, c = X(len * i / N, -deep), f = X(len * (i + 1) / N, -deep), pap = pick([0x9a7f68, 0x7d8a80, 0x8d7486, 0xa39068, 0x6f7f94]), off = when + some(.5, 9), B2 = [i, i + 1, j, j + 1];
              W.put(P, c[0], c[1], f[0], f[1], h, h + fh, B2, 1, .3, pap, NEVER, off).put(P, c[0], c[1], a[0], a[1], h, h + fh, B2, 1, .4, pap, NEVER, off).put(P, f[0], f[1], b[0], b[1], h, h + fh, B2, 1, .5, pap, NEVER, off);
              const m = len * (i + .5) / N, g = some(-.8, .5); if (len > 5) { box(m + g - .7, m + g + .7, -3.4, -1.6, h + .15, h + some(.7, 1.1), pick([0x6a4a3a, 0x43506a, 0x7a3a3a, 0x8a8478]), 0, 'u'); if (rnd() < .5) box(m - 1.2, m - .5, -3.9, -3.3, h + .15, h + 2.1, 0x5a4636, 0, 'u'); if (rnd() < .4) box(m - .15, m + .15, -2.2, -1.9, h + fh - .9, h + fh - .6, 0xffc070, 1); }
              for (let r = 0; r < 4; r++) { const x = len * (i + rnd()) / N, y0 = h + (r % 2 ? .1 : fh - .1), k = X(x, -.3), l = X(x + some(-.3, .3), some(.4, 1)), z = X(x + some(-.6, .6), some(.5, 1.3)), y1 = y0 + some(-.5, .2); bar(B, P(k[0], k[1], y0), P(l[0], l[1], y1), .045, INK.bar); bar(B, P(l[0], l[1], y1), P(z[0], z[1], y1 - some(.3, 1.3)), .045, INK.bar); }
              lost.push({ seg: o.seg, a: X(len * (i + .5) / N, .1), h: h + fh / 2, when, out });
            } }
          else { const a = X(0, 0), b = X(len, 0); W.put(P, a[0], a[1], b[0], b[1], o.h0 + o.from * fh, o.h0 + o.to * fh, [0, N, o.from, o.to], o.kind, o.seed + e * .013, o.color); }
          if (o.ledge) for (let j = o.from; j <= o.to; j++) { const h = o.h0 + j * fh; box(-.02, len + .02, 0, o.ledge, h - .22, h + .16, o.ledgeColor || INK.slab, 0, ''); }
          if (o.columns && len > 5) for (let i = 0; i <= N; i += o.columns) { const x = Math.min(len - .28, Math.max(.28, len * i / N)); box(x - .28, x + .28, 0, o.ledge * .8, o.h0 + o.from * fh, o.h0 + o.to * fh, o.ledgeColor || INK.slab, 0, 'u'); }
        });
      }
      const rect = (a0, a1, t0, t1) => [[a0, t0], [a0, t1], [a1, t1], [a1, t0]];


      const base = new THREE.Group(), lo = me.lo = new THREE.Group(), up = me.up = new THREE.Group(); { const o = V(...S(0, X0, HB)), d = (a, t, h) => V(...S(a, X0 + t, HB + h)).sub(o); base.matrixAutoUpdate = false; base.matrix.makeBasis(d(1, 0, 0), d(0, 0, 1), d(0, 1, 0)).setPosition(o); } base.add(lo); lo.add(up); up.position.y = LK; kit.group.add(base);
      const own = (a, u, v) => [a, v, u], upper = (a, u, v) => [a, v - LK, u];
      const blob = (i, j, L) => { for (const [x, y, r, t0, t1] of L) if (Math.hypot(i - x, (j - y) * 1.1) < r + (rnd() - .5) * .9) return some(t0, t1); return NEVER; };
      const HOLES = { 9: [[2, 3.5, 1.7, HIT, HIT + .4], [5.5, 7, 2.1, HIT - .9, HIT + .3], [1.5, 9.5, 1.5, HIT, HIT + .2], [2, 21, 1.6, 3, HIT]], 0: [[1, 5, 1.6, 2.2, HIT + .2], [4.6, 8, 1.7, 2.8, HIT + .3], [2, 11, 2.4, HIT, HIT + .3], [5, 17, 1.6, 3.4, HIT + .3], [1, 20.5, 1.5, TIPHIT, TIPHIT + .3]] };
      const open = (e, i, j) => { if (j === 0 && rnd() < .55) return some(.05, 1.4); if (j === 1 && rnd() < .2) return some(.5, 2); const b = HOLES[e] ? blob(i, j, HOLES[e]) : NEVER; if (b < NEVER) return b; if ((j === NLO - 1 || j === NLO) && rnd() < .5) return some(HIT, HIT + .35); if (j > NLO + NUP - 4 && e > 7 && rnd() < .6) return some(TIPHIT, TIPHIT + .25); return rnd() < .02 ? some(1, 8) : NEVER; };
      const dark = (e, i, j) => rnd() < .07 ? some(8, 26) : .4 + (j + 16) / 44 * 3.6 + some(-.5, .9);
      const flats = (P, W, B, from, to, seg, op) => {
        storeys(P, W, B, { plan: outline, h0: 0, from, to, fh: FH, kind: 0, seed: .21, color: INK.wall, ledge: .4, columns: 2, open: op, dark, seg });
        for (let j = from; j < to; j++) { const h = j * FH;
          B.box(P, -14.8, 14.8, 4.2, 23.8, h - .2, h + .12, 0x77716e, 0, 'fblr'); B.box(P, -10.8, 10.8, .2, 27.8, h - .2, h + .12, 0x77716e, 0, 'fblr');
          for (const [x, y] of [[-1, 0], [-1, 1], [1, 0], [1, 1]]) { const a0 = x < 0 ? -15.5 : 11, a1 = x < 0 ? -11 : 15.5, u0 = y ? 24 : -.5, u1 = y ? 28.5 : 4, ao = x < 0 ? a0 : a1, uo = y ? u1 : u0, solid = rnd() < .45, col = solid ? pick([0x8c6f5c, 0x5f7a78, 0x9a8c78]) : INK.steel; if (rnd() < .06) continue;
            B.box(P, a0, a1, u0, u1, h - .2, h + .1, 0x9d968e); B.box(P, ao - .05, ao + .05, u0, u1, h + (solid ? .1 : .95), h + 1.1, col); B.box(P, a0, a1, uo - .05, uo + .05, h + (solid ? .1 : .95), h + 1.1, col);
            if (!solid) for (let i = 0; i <= 4; i++) { bar(B, P(a0 + (a1 - a0) * i / 4, uo, h), P(a0 + (a1 - a0) * i / 4, uo, h + 1), .035, col); bar(B, P(ao, u0 + (u1 - u0) * i / 4, h), P(ao, u0 + (u1 - u0) * i / 4, h + 1), .035, col); }
            const m = (a0 + a1) / 2, g = (u0 + u1) / 2, z = rnd(); if (z < .22) { bar(B, P(a0 + .2, uo, h + 1.9), P(a1 - .2, uo, h + 1.8), .03, INK.dark); for (let i = 0; i < 4; i++) B.box(P, a0 + .5 + i, a0 + 1.2 + i, uo - .03, uo + .03, h + some(.7, 1.1), h + 1.85, pick([0xc8c0b0, 0x9a4040, 0x40608a, 0xb09a50])); } else if (z < .45) B.box(P, m - .6, m + .6, g - .5, g + .5, h + .1, h + 1, pick([0x6a5a4a, 0xc9c4ba, 0x3f5560])); else if (z < .55) B.box(P, m - .1, m + .1, g - .6, g + .6, h + 3, h + 3.1, 0xffb060, .8); }
          for (const [ao, s] of [[-15, -1], [15, 1]]) for (let i = 0; i < 7; i++) if (rnd() < .16) B.box(P, Math.min(ao, ao + s * .95), Math.max(ao, ao + s * .95), 5 + i * 2.86, 6 + i * 2.86, h + .25, h + .95, 0xb8b4ac);
          if (j > 4) for (let i = 0; i < 7; i++) if (rnd() < .1) { const a = -10 + i * 2.9; B.box(P, a, a + 2.3, -1.2, 0, h - .2, h + .1, 0x9d968e); B.box(P, a, a + 2.3, -1.2, -1.1, h + .1, h + 1, pick([0x8c6f5c, 0x5f7a78])); } }
        for (const [a, u] of [[-15.35, 9.9], [-15.35, 18.4], [-7, -.3], [4.4, -.3], [8, 28.3]]) bar(B, P(a, u, from * FH), P(a, u, to * FH), .17, 0x5d5a66);
      };

      function shards(B, P, h, dir) {
        const inside = (a, u) => a > -14.4 && a < 14.4 && u > .7 && u < 27.3 && !((Math.abs(a) > 10.5) && (u < 4.5 || u > 23.5));
        for (let i = 0; i < 150; i++) { let a = some(-14.4, 14.4), u = some(.7, 27.3); if (i < 110) { if (rnd() < .5) a = Math.sign(a) * some(13.6, 14.3); else u = u < 14 ? some(.8, 1.6) : some(26.4, 27.2); } if (!inside(a, u)) continue; const z = some(.7, 3), w = some(.4, 1.5), l = some(.2, .7), tip = P(a + some(-.4, .4), u + some(-.4, .4), h + dir * z * (u < 5 ? .5 : 1)), q = [P(a - w, u - l, h), P(a + w, u - l, h), P(a + w, u + l, h), P(a - w, u + l, h)]; for (let k = 0; k < 4; k++) B.face([q[k], q[(k + 1) % 4], tip], 0x8a8480); }
        for (let i = 0; i < 90; i++) { let a = some(-14, 14), u = some(1, 27); if (rnd() < .6) a = Math.sign(a) * some(13, 14.2); if (!inside(a, u)) continue; const z = some(1, 2.6) * (u < 5 ? .5 : 1), b = P(a + some(-.3, .3), u + some(-.3, .3), h + dir * z * .6); bar(B, P(a, u, h), b, .05, INK.bar); bar(B, b, P(a + some(-1, 1), u + some(-.9, .5), h + dir * z), .05, INK.bar); }
      }
      { const W = walls(), B = kit.batch(); flats(own, W, B, 0, NLO, 'F', open); shards(B, own, 0, -1); shards(B, own, LK, 1); W.done(lo); done(B, lo); }
      { const W = walls(), B = kit.batch(); flats(upper, W, B, NLO, NLO + NUP, 'F', open); shards(B, upper, LK, -1);

        const R = LEN, P = upper; B.box(P, -14.8, 14.8, 4.2, 23.8, R - .2, R + .2, 0x5a5560, 0, 'u'); B.box(P, -10.8, 10.8, .2, 27.8, R - .2, R + .2, 0x5a5560, 0, 'u');
        for (const [a0, a1, u0, u1] of [[-15.2, -14.8, 4, 24], [14.8, 15.2, 4, 24], [-11, 11, -.1, .3], [-11, 11, 27.7, 28.2]]) B.box(P, a0, a1, u0, u1, R, R + 1.1, INK.slab);
        B.box(P, 2, 9, 15, 23, R, R + 3.6, 0x8f867c); for (const [a, u] of [[-7, 21], [11, 24.5]]) { for (const [x, y] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) bar(B, P(a + x, u + y, R), P(a + x, u + y, R + 2.4), .12, INK.steel); B.geo(new THREE.CylinderGeometry(2, 2, 3, 14), new THREE.Matrix4().setPosition(a, R - LK + 3.9, u), 0x8a5a40); B.geo(new THREE.ConeGeometry(2.2, 1, 14), new THREE.Matrix4().setPosition(a, R - LK + 5.8, u), 0x6a4a3a); }
        for (const [a, u, h] of [[-13, 22, 13], [6, 19, 11], [13, 23, 8]]) { bar(B, P(a, u, R), P(a, u, R + h), .1, INK.steel); B.box(P, a - .25, a + .25, u - .25, u + .25, R + h, R + h + .5, INK.red, 2 + rnd()); }

        for (const u of [.6, 7.4, 14, 20.6, 27.4]) { B.box(P, -17, -16.7, u - .15, u + .15, R - 18.6, R + 1.6, INK.steel); for (const h of [R - 17, R - 9, R - 1]) bar(B, P(-16.8, u, h), P(-15, Math.min(23, Math.max(5, u)), h - 1.2), .09, INK.steel); } for (const h of [R - 18.4, R - 9.1, R + 1.2]) B.box(P, -17, -16.7, -.2, 28.2, h, h + .3, INK.steel);
        W.done(up); done(B, up); }


      { const word = 'ASCENDHOMES', tex = kit.canvas(2048, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.font = '800 236px "Segoe UI",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...word].forEach((l, i) => { x.save(); x.translate((i + .5) * w / 11, h / 2 + 8); x.scale(Math.min(1, 160 / x.measureText(l).width), 1); x.fillStyle = '#f00'; x.fillText(l, 0, 0); x.strokeStyle = '#ff0'; x.lineWidth = 9; x.strokeText(l, 0, 0); x.restore(); }); });
        const pos = [], uv = [], off = [], idx = [], order = [3, 8, 0, 6, 10, 4, 1, 9, 5, 7, 2]; [...word].forEach((l, i) => { const row = i < 6 ? 0 : 1, n = row ? 5 : 6, j = row ? i - 6 : i, w = 27.4 / n, u = .3 + w * j, h = LEN - LK - (row ? 17.9 : 8.6), k = i * 4; pos.push(-17.15, h, u + .1, -17.15, h, u + w - .1, -17.15, h + 9.2, u + w - .1, -17.15, h + 9.2, u + .1); uv.push(i / 11, 0, (i + 1) / 11, 0, (i + 1) / 11, 1, i / 11, 1); const t = .9 + order.indexOf(i) * .62; off.push(t, t, t, t); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('off', new THREE.Float32BufferAttribute(off, 1)); g.setIndex(idx); g.computeVertexNormals();
        up.add(new THREE.Mesh(g, kit.shader('attribute float off; varying vec3 w; varying vec2 u; varying float o; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; u=uv; o=off; gl_Position=projectionMatrix*viewMatrix*p; }',
          `uniform sampler2D map; uniform float uFall; varying vec3 w; varying vec2 u; varying float o; float rough(float x){ return fract(sin(x*91.7)*4375.5); } void main(){ vec2 m=texture2D(map,u).rg; if(m.r<.4) discard; float left=o-uFall, on=left<0.?(left>-.12?2.5:0.):left<.7?step(.5,rough(floor(uTime*22.)+o)):1.; if(uFall<0.&&o>7.) on=step(.12,rough(floor(uTime*9.)));
            vec3 c=mix(vec3(.13,.15,.12),mix(vec3(.45,.95,.25),vec3(.92,1.,.75),m.g*.7)*1.25,min(on,1.))+vec3(on>1.5?1.:0.); gl_FragColor=vec4(haze(c,w),1.); }`, { uniforms: { map: { value: tex }, uFall }, side: THREE.DoubleSide }))); }


      const W = walls(), B = kit.batch(), HIDE = kit.batch(), SHOW = kit.batch();
      const Fp = (a, u, v) => S(a, X0 + u, HB + v), stumpOpen = (e, i, j) => j === -1 && rnd() < .5 ? some(.02, 1.1) : j === -2 && rnd() < .16 ? some(.6, 4) : NEVER;
      flats(Fp, W, B, -13, 0, 'stump', stumpOpen); storeys(Fp, W, B, { plan: outline, h0: 0, from: -110, to: -13, fh: FH, kind: 0, seed: .21, color: INK.wall }); shards(B, Fp, 0, 1); B.box(Fp, -14.8, 14.8, 4.2, 23.8, -.3, .02, 0x6a6460, 0, 'u'); B.box(Fp, -10.8, 10.8, .2, 27.8, -.3, .02, 0x6a6460, 0, 'u');
      for (const h of [-6, -14, -24]) for (const [a0, a1, u0, u1] of [[-15.9, -15.4, -.9, 28.9], [15.4, 15.9, -.9, 28.9], [-15.9, 15.9, -.9, -.4], [-15.9, 15.9, 28.4, 28.9]]) B.box(Fp, a0, a1, u0, u1, h, h + .9, 0xc88a2a);

      {
        const A0 = -13, A1 = 23, fh = 4, n = 7, top = ROOF, hurt = (e, i, j, N) => j >= n - 2 && (e === 1 ? rnd() < (j === n - 1 ? .85 : .4) : (e === 0 && i >= N - 3 || e === 2 && i < 2) && rnd() < .75) ? HIT + some(0, .15) : NEVER;
        const plan = rect(A0, A1, CORE, EDGE), glass = { fh, kind: 3, color: 0x4a5866, ledge: .5, ledgeColor: 0x3b4452, columns: 2 };
        storeys(S, W, B, { ...glass, plan, h0: top - n * fh, from: 0, to: n, seed: .63, open: hurt, seg: 'C' }); storeys(S, W, B, { ...glass, plan, h0: top - n * fh, from: -12, to: 0, seed: .63 }); storeys(S, W, B, { ...glass, plan, h0: top - n * fh, from: -92, to: -12, seed: .63, ledge: 0, columns: 0 });
        const cp = rect(-19, 25, CORE - 32, CORE), smash = (e, i, j, N) => e === 1 && Math.hypot((i - N * .45) * 2.9, (j + .5) * fh + top - TIP[1] - 3) < 9.5 + rnd() * 5 && Math.abs((i + .5) * 2.9 - 19) < 17 ? TIPHIT + some(0, .15) : NEVER;
        storeys(S, W, B, { ...glass, plan: cp, h0: top, from: 0, to: 15, seed: .44, open: smash, seg: 'C' }); storeys(S, W, B, { ...glass, plan: rect(-13, 19, CORE - 28, CORE - 5), h0: top + 60, from: 0, to: 9, seed: .47 }); storeys(S, W, B, { ...glass, plan: cp, h0: top, from: -98, to: 0, seed: .44, ledge: 0, columns: 0 });
        B.box(S, -19, 25, CORE - 32, CORE, top + 59.6, top + 60.2, 0x2c3340); B.box(S, -13, 19, CORE - 28, CORE - 5, top + 95.8, top + 96.4, 0x2c3340); for (let i = 0; i < 9; i++) B.box(S, -13.6, -13, CORE - 27.5 + i * 2.7, CORE - 27.1 + i * 2.7, top + 60, top + 103, 0x596473); bar(B, S(3, CORE - 16, top + 96), S(3, CORE - 16, top + 128), .5, INK.steel); B.box(S, 2.4, 3.6, CORE - 16.6, CORE - 15.4, top + 128, top + 129.2, INK.red, 2.3);
        const Z = EDGE - 9; B.box(S, A0, A1, CORE, Z, top - .4, top, 0x333947, 0, 'u'); HIDE.box(S, A0, A1, Z, EDGE, top - .4, top + .02, 0x333947);
        for (const [a0, a1, t0, t1] of [[A0 - .4, A0, Z, EDGE + .5], [A1, A1 + .4, Z, EDGE + .5], [A0 - .4, A1 + .4, EDGE, EDGE + .5]]) HIDE.box(S, a0, a1, t0, t1, top - .3, top + 1.2, 0x4d5869); for (const [a0, a1, t0, t1] of [[A0 - .4, A0, CORE, Z], [A1, A1 + .4, CORE, Z]]) B.box(S, a0, a1, t0, t1, top - .3, top + 1.2, 0x4d5869);
        for (const h of [top - fh, top - 2 * fh]) B.box(S, A0 + .3, A1 - .3, Z - 4, h === top - fh ? EDGE - 3.4 : EDGE - .3, h - .3, h, 0x59606e);
        for (let i = 0; i < 26; i++) { const a = some(A0 + .5, A1 - 1), t = some(Z, EDGE - .5), l = some(1.5, 4), w = some(1, 2.6), h = top - some(.4, 2.6) - (t > EDGE - 5 ? 2 : 0), y = some(-1.6, .4), q = [S(a, t, h), S(a + l, t, h + some(-.6, .6)), S(a + l, t + w, h + y), S(a, t + w, h + y)], under = q.map(p => [p[0], p[1] - .35, p[2]]); SHOW.face(q, 0x7b8290); SHOW.face(under.slice().reverse(), 0x5b626e); for (let k = 0; k < 4; k++) SHOW.face([q[k], q[(k + 1) % 4], under[(k + 1) % 4], under[k]], 0x6b7280); }
        for (let i = 0; i < 70; i++) { const a = some(A0, A1), t = some(EDGE - 7, EDGE - .1), h = top - some(0, 7), x = some(.3, 1.8), b = S(a - (i % 3 ? 0 : x), t + (i % 3 ? x : 0), h - some(0, .6)); bar(SHOW, S(a, t, h), b, .06, INK.bar); bar(SHOW, b, S(a + some(-1, 1), t + (i % 3 ? x : 0) + .2, h - some(1, 2.4)), .06, INK.bar); }
        for (let i = 0; i < 90; i++) { const r = some(.3, 1.3); SHOW.geo(new THREE.TetrahedronGeometry(r), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)).setPosition(...S(i % 2 ? some(A0 - .2, A0 + 2.5) : some(16, A1 - 1), some(-44, EDGE - 1), top + r * .35)), pick([0x8a8480, 0xa49c94, 0x6e6a70])); }
        for (let i = 0; i < 12; i++) { const a = some(16.5, 20), t = -33 - i * 3.3; B.box(S, a, a + 2.4, t, t + 2.2, top, top + some(1.2, 2.6), 0x596473); }
      }


      BLOCKS.forEach(([s0, s1, t0, t1, roof, kind], n) => {
        const P = kit.square((s0 + s1) / 2), l = (s1 - s0) / 2, plan = rect(-l, l, t0, t1), fh = kind ? 4 : FH, o = { plan, h0: roof, fh, kind, seed: .1 + n * .083, color: kind ? 0x3d4a58 : pick([0x8a7f78, 0x7a7484, 0x94806c]) }, side = t0 > 0 ? 1 : -1, near = side > 0 ? t0 : t1, r = (a, d, w, z, h0, h1, c, g) => { const y = near + side * d; B.box(P, a - w / 2, a + w / 2, Math.min(y, y + side * z), Math.max(y, y + side * z), roof + h0, roof + h1, c, g || 0); };
        storeys(P, W, B, { ...o, from: -9, to: 0, ledge: .45, columns: kind ? 1 : 3, ledgeColor: kind ? 0x39404e : 0x6f6a72 }); storeys(P, W, B, { ...o, from: Math.ceil((-330 - roof) / fh), to: -9 });
        B.box(P, -l, l, t0, t1, roof - .3, roof, 0x4c4456, 0, 'u'); for (const [a0, a1, u0, u1] of [[-l - .3, -l, t0, t1], [l, l + .3, t0, t1], [-l - .3, l + .3, t0 - .3, t0], [-l - .3, l + .3, t1, t1 + .3]]) B.box(P, a0, a1, u0, u1, roof - .3, roof + 1, 0x6b6472);
        if (!kind) for (let j = -6; j < 0; j++) for (let i = 0; i < 5; i++) if (rnd() < .6) { const a = -l + 2 + i * (2 * l - 4) / 4.4, y0 = near - side * 1.5, h = roof + j * fh; B.box(P, a, a + 3.2, Math.min(near, y0), Math.max(near, y0), h - .2, h + .05, 0x8d8680); B.box(P, a, a + 3.2, y0 - .05, y0 + .05, h + .05, h + 1.05, pick([0x7a4a3a, 0x4a6a70, 0x8a8070, INK.steel])); }
        r(l - 6, 14, 5, 6, 0, 3.2, 0x7d7580); r(l - 8.55, 16, .1, 1.4, .1, 2.3, 0xffb060, .7);
        for (let d = 4.5; d < 27; d += 5.6) { r(0, d, 2 * l - 1, .35, .1, .4, 0x5d5668); r(some(-l + 3, l - 3), d - .1, 3.2, 1.8, 0, .9, 0x79727c); } r(-l + 9, 1.6, 2.4, .12, .25, .5, 0xffc070, 1);
        for (let i = 0; i < 20; i++) { const a = some(-l + 2, l - 2), d = some(2, 26); if (rnd() < .4) r(a, d, some(1.2, 2.6), some(1, 2.2), 0, some(.7, 1.6), pick([0x8d8a92, 0x6a6672, 0x59606e])); else r(a, d, .9, 2, .1, .5, pick([0x6a4a4a, 0x47586a, 0x8a7a5a])); }
        for (const [a, d] of n % 2 ? [[-l + 5, 6]] : [[-l + 5, 9], [2, 18]]) { const y = near + side * d, h = P(a, y, roof); for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bar(B, P(a + i * 1.2, y + k * 1.2, roof), P(a + i * 1.2, y + k * 1.2, roof + 2.6), .11, INK.steel); B.geo(new THREE.CylinderGeometry(1.9, 1.9, 2.9, 12), new THREE.Matrix4().setPosition(h[0], h[1] + 4, h[2]), pick([0x7d4f3a, 0x5a6470])); B.geo(new THREE.ConeGeometry(2.1, .9, 12), new THREE.Matrix4().setPosition(h[0], h[1] + 5.9, h[2]), 0x4d3f42); }
        for (let i = 0; i < 2; i++) { const a = some(-l + 3, l - 10), d = some(9, 22), c = pick([0xb8642a, 0xc8c4bc, 0x3f7a78]), g = (x, y, h) => P(a + x, near + side * (d + y), roof + h); B.face([g(-2, -1.6, 0), g(2, -1.6, 0), g(2, 0, 2.2), g(-2, 0, 2.2)], c, .12); B.face([g(-2, 1.6, 0), g(2, 1.6, 0), g(2, 0, 2.2), g(-2, 0, 2.2)], c, .12); }
        for (let i = 0; i * 2.6 < 2 * l - 2; i++) { const a = -l + 1 + i * 2.6, y = near + side * 1.1; B.box(P, a, a + 1.2, y - .06, y + .06, roof + .75, roof + 1.1, 0xf0ece4, .25); B.box(P, a + 1.2, a + 2.4, y - .06, y + .06, roof + .75, roof + 1.1, 0xe0402a, .3); bar(B, P(a, y, roof), P(a, y, roof + 1.1), .05, INK.steel); if (i % 4 === 1) B.box(P, a - .16, a + .16, y - .16, y + .16, roof + 1.1, roof + 1.5, INK.amber, 2 + (s0 + a) % 160 / 160); }
      });

      floods.forEach(([p, q]) => { const d = q.clone().sub(p).normalize(), x = d.clone().cross(V(0, 1, 0)).normalize(), y = x.clone().cross(d), m = new THREE.Matrix4().makeBasis(x, y, d.clone().negate()); for (let i = -1; i < 2; i++) for (let j = 0; j < 2; j++) { const c = p.clone().addScaledVector(x, i * 1.25).addScaledVector(y, j * 1.05); B.geo(new THREE.BoxGeometry(1.1, .9, .5), m.clone().setPosition(c), 0x2a2834); B.geo(new THREE.BoxGeometry(.95, .75, .06), m.clone().setPosition(c.addScaledVector(d, .28)), 0xeaf6ff, 1.4); } for (const i of [-1.3, 1.3]) bar(B, p.clone().addScaledVector(x, i).add(V(0, .8, 0)).toArray(), p.clone().addScaledVector(x, i * 1.4).add(V(0, -5, 0)).toArray(), .1, INK.steel); });

      for (let s = 3778; s < 4050; s += 9) { if (s > S0 - 20 && s < S0 + 22) continue; const P = kit.square(s); for (const x of [-1, 1]) { bar(B, P(0, x * 9.7, -.9), P(0, x * 10.5, .5), .09, INK.steel); B.box(P, -.17, .17, Math.min(x * 10.35, x * 10.7), Math.max(x * 10.35, x * 10.7), .5, .95, s < S0 ? INK.amber : 0x40e0ff, s < S0 ? 2 + (s % 90) / 90 : .35); } }


      { const N = [['CONDEMNED', 'Block 14. Ascend Homes', '#fff4e6', '#a3201a'], ['DO NOT STOP', 'you stop, you stay', '#1a1206', '#ffab2e'], ['EVACUATED', '2,140 tenants moved. Rent continues', '#1c1a22', '#e9e4da'], ['STRUCTURE IS SAFE', 'Ascend Homes, last inspected 31 years ago', '#12240c', '#b8ff5a']];
        const map = kit.canvas(1024, 1024, x => N.forEach(([a, b, ink, back], i) => { const y = i * 256; x.fillStyle = back; x.fillRect(0, y, 1024, 256); x.strokeStyle = ink; x.lineWidth = 10; x.strokeRect(14, y + 14, 996, 228); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = 170; do x.font = `800 ${z -= 4}px "Segoe UI",system-ui,sans-serif`; while (x.measureText(a).width > 930); x.fillText(a, 512, y + 105); x.font = '600 44px "Segoe UI",system-ui,sans-serif'; x.fillText(b, 512, y + 203); }));
        const mat = kit.glow(0xc8c8c8, { map }), make = list => { const p = [], uv = [], ix = []; list.forEach(([q, i], k) => { q.forEach(v => p.push(...v)); uv.push(0, 1 - (i + 1) / 4, 1, 1 - (i + 1) / 4, 1, 1 - i / 4, 0, 1 - i / 4); k *= 4; ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return new THREE.Mesh(g, mat); };
        const still = []; for (const [s, t, h, i, w] of [[3812, -16.5, 6, 1, 11], [3850, 17, 7.5, 2, 12], [3899, -17, 8, 0, 14], [3940.5, 20.5, 6.5, 3, 11]]) { const P = kit.square(s); still.push([[P(0, t - w / 2, h - w / 8), P(0, t + w / 2, h - w / 8), P(0, t + w / 2, h + w / 8), P(0, t - w / 2, h + w / 8)], i]); for (const x of [-.38, .38]) bar(B, P(.15, t + x * w, h + w / 8), P(.15, t + x * w, -14), .14, INK.steel); B.box(P, .03, .25, t - w / 2 - .2, t + w / 2 + .2, h - w / 8 - .2, h + w / 8 + .2, INK.steel); } kit.group.add(make(still));
        const h = 8.2 * FH; up.add(make([[[[-15.75, h, 4.6], [-15.75, h, 23.4], [-15.75, h + 4.7, 23.4], [-15.75, h + 4.7, 4.6]], 0]])); }
      W.done(); done(B); me.hide = done(HIDE); me.wreck = done(SHOW);


      { const G = me.props = new THREE.Group(), Q = kit.batch(), L = 41, p = (a, u, h) => [a, h, u]; for (const u of [-8, 0, 8]) { for (const x of [-.7, .7]) bar(Q, p(0, u + x, 0), p(L, u + x, 0), .22, 0xc88a2a); for (let i = 0; i < 14; i++) bar(Q, p(i * L / 14, u - .7, 0), p((i + 1) * L / 14, u + .7, 0), .1, 0xc88a2a); Q.box(p, L - .6, L + .2, u - 1.2, u + 1.2, -.5, .5, INK.steel); }
        G.matrixAutoUpdate = false; me.propAt = V(...S(-44, X0 + 14, -4.6)); const O = V(...S(0, 0, 0)); me.axes = [V(...S(1, 0, 0)).sub(O), V(0, 1, 0), V(...S(0, 1, 0)).sub(O)]; done(Q, G); kit.group.add(G); me.lean0 = Math.acos((44 - DEEP - .7) / L); me.lean1 = Math.atan2(HB + 4.9, 44 - DEEP - .5); }


      const clean = (p, v, r) => { for (let t = 0; t < 6; t += .04) { const y = p[1] + v[1] * t - 4.9 * t * t, x = p[0] + v[0] * t; if (y < -3) return true; if (Math.abs(x) < 9.6 + r && y < 9.9 + r) return false; } return true; };
      const fly = [], throwOne = (a, onF, u, v, when, size, color, out) => {
        const now = onF ? where(u, v, when) : [u, v], was = onF ? where(u, v, when - .02) : now, r = Math.hypot(...size) / 2; for (let i = 0; i < 24; i++) { const k = 1 + i * .35, w = [some(-1, 1) * 3 * k + (now[0] - was[0]) / .02 * some(.25, .7) + out[1] * 4, some(-1, 3) + (now[1] - was[1]) / .02 * some(.2, .7)]; if (!clean(now, w, r)) continue;
          fly.push({ a, p: now, v: w, va: out[0] * some(2, 8) + some(-3, 3), when, size, color, spin: V(some(-1, 1), some(-1, 1), some(-1, 1)).normalize(), w: some(1, 6) }); return; } };
      for (const c of lost) { const F = c.seg === 'F', [a, t] = c.a, u = c.seg === 'stump' ? X0 + t : t, v = c.seg === 'stump' ? HB + c.h : c.h; throwOne(a, F, u, v, c.when, [some(1.4, 2.7), some(1.6, 3), .4], pick([0x8f867a, 0x7b746c, 0x6c7f7c, 0x9a7a58]), c.out); for (let i = 0; i < 2; i++) throwOne(a + some(-1, 1), F, u, v, c.when + rnd() * .3, [some(.3, 1.2), some(.3, 1), some(.3, .9)], pick([0x9a938c, 0x7d7774, 0x6a4a3c]), c.out); }
      for (let i = 0; i < 130; i++) { const s = some(.3, 1.6); throwOne(some(-15, 20), false, EDGE + some(-3, .5), ROOF + some(-3, 1), HIT + rnd() * .25, [s, s * some(.4, 1), s * some(.5, 1)], pick([0x59606e, 0x6b7280, 0x4d5869, 0x857d74]), [i % 3 ? -1.6 : 0, some(-.6, 1.4)]); }
      for (let i = 0; i < 60; i++) { const s = some(.4, 1.5); throwOne(some(-17, 17), false, TIP[0] + 1.5, TIP[1] + some(-3, 14), TIPHIT + rnd() * .3, [s, s, s * .5], pick([0x59606e, 0x7f929e, 0x857d74]), [-1.4, some(0, 1.6)]); }
      for (let i = 0; i < 40; i++) { const s = some(.2, .8); throwOne(some(-15, 15), true, some(0, 6), some(18, 40), some(5.4, 13), [s, s, s * .6], 0x8c8680, [-1, some(-1, 1)]); }
      { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position, n = p.count, push = (x, y, z, k) => (Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + k * 4.1) * 43758.5 % 1) * .17; for (let i = 0; i < n; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, ...c.map((x, k) => x - Math.sign(x) * Math.abs(push(...c, k)))); } g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(1), 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(new Array(n).fill(0), 1));
        me.fly = fly; me.rubble = kit.many(g, paint, fly.map(f => ({ at: [0, -999, 0], size: .001, color: f.color }))); me.rubble.name = 'rubble';

        me.hang = many(26).map(i => { const v = some(12, 40), a = i % 3 ? some(-15, -8) : some(-8, 14), u = i % 3 ? some(0, 9) : .2, low = where(u, v, 12)[1]; return { a, u, v, long: Math.min(some(1.5, 8), low - 11.4), when: HIT + some(0, 1.6), lump: rnd() < .6 ? some(.3, .9) : 0, w: rnd() * 6 }; }).filter(h => h.long > .5);
        me.cords = kit.many(g, paint, me.hang.flatMap(() => [{ at: [0, -999, 0], size: .001, color: 0x2a2632 }, { at: [0, -999, 0], size: .001, color: 0x9a938c }])); me.cords.name = 'hanging cables'; }
      { const Q = kit.batch(), I = (a, t, h) => [a, h, t]; Q.geo(new THREE.CylinderGeometry(2.7, 2.7, 4.2, 18), new THREE.Matrix4(), 0x8a5a40); Q.geo(new THREE.ConeGeometry(2.9, 1.2, 18), new THREE.Matrix4().setPosition(0, 2.7, 0), 0x6a4a3a); for (const h of [-1.6, 0, 1.6]) Q.geo(new THREE.CylinderGeometry(2.78, 2.78, .16, 18), new THREE.Matrix4().setPosition(0, h, 0), 0x3d3440); for (const [x, y] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) bar(Q, I(x, y, -2), I(x * 1.15, y * 1.15, -4.4), .14, INK.steel); me.tank = done(Q); me.tank.name = 'water tank'; me.tank.matrixAutoUpdate = false; const k = me.tankAt = { a: -10, u: 8.5, v: LEN + 4.6, when: 2.75 }, p = where(k.u, k.v, k.when), q = where(k.u, k.v, k.when - .02); k.p = p; k.vel = [(p[0] - q[0]) / .02 * .8, (p[1] - q[1]) / .02 * .5 + 2, -9]; }


      { const Q = kit.batch(), I = (a, t, h) => [a, h, t]; Q.box(I, -.8, .8, -.55, .55, -.25, .3, 0x2a2834); Q.box(I, .7, .95, -.3, .3, -.2, .15, 0xeaf6ff, 1.3); Q.box(I, -.2, .2, -.12, .12, .3, .5, INK.red, 2.4); for (const [x, y] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) { bar(Q, I(0, 0, .05), I(x, y, .2), .08, INK.steel); Q.geo(new THREE.CylinderGeometry(.75, .75, .07, 10), new THREE.Matrix4().setPosition(x, .28, y), 0x4a4658); } const m = done(Q), g = m.geometry; kit.group.remove(m);
        me.eyes = many(15).map(i => { const near = i < 9; return { a: near ? some(-70, -24) : some(-34, 34), t: (i % 2 ? 1 : -1) * (near ? some(15, 42) : some(46, 70)), h: near ? some(13, 44) : some(50, 92), w: rnd() * 6, aim: [some(0, 22), some(14, 80)] }; }); me.drones = kit.many(g, paint, me.eyes.map(() => ({ at: [0, 0, 0], color: 0xffffff }))); me.drones.name = 'drones';
        const cone = new THREE.CylinderGeometry(.06, 1, 1, 14, 1, true); cone.translate(0, -.5, 0); cone.rotateX(-Math.PI / 2);
        me.beams = kit.many(cone, kit.shader('varying float a; varying vec3 w,n; void main(){ a=clamp(abs(position.z),0.,1.); vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); w=p.xyz; n=mat3(modelMatrix)*mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*p; }',
          'varying float a; varying vec3 w,n; void main(){ float f=pow(abs(dot(normalize(n),normalize(uCam-w))),2.); gl_FragColor=vec4(vec3(.62,.80,1.)*f*(1.-a)*(1.-a)*.20*smoothstep(4.,22.,length(w-uCam)),1.); }', { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), me.eyes.concat(floods).map(() => ({ at: [0, 0, 0] }))); me.beams.userData.thin = true; me.beams.name = 'light beams'; me.floods = floods; me.aims = uniforms.uFa.value; }


      const O = S(0, 0, 0), turned = v => S(v[0], v[1], v[2]).map((x, i) => x - O[i]);
      const cloud = (rows, parts, vertex, fragment, more, name) => { const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; let o = 0; for (const [n, k] of parts) { const from = o; g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(p => p.slice(from, from + k))), k)); o += k; } g.instanceCount = rows.length;
        const m = new THREE.Mesh(g, kit.shader(vertex, fragment, { uniforms, transparent: true, depthWrite: false, ...more })); m.frustumCulled = false; m.renderOrder = 3; m.userData.thin = true; m.name = name; m.visible = false; kit.group.add(m); return m; };
      const puffs = [], puff = (a, p, v, born, life, s0, s1, alpha, loop = 0) => puffs.push([...S(a, p[0], p[1]), born, ...turned(v), life, s0, s1, alpha, loop]);
      const ring = () => rnd() < .6 ? [-15.5, some(0, 28)] : [some(-15, 15), rnd() < .8 ? -.6 : 28.6];
      for (let i = 0; i < 70; i++) { const [a, u] = ring(); puff(a, [X0 + u, HB + some(-1, 1)], [a < -15 ? -some(3, 9) : 0, u < 0 ? -some(2, 5) : some(-2, 2), some(-2, 2)], some(0, .7), some(2, 4), 1, some(5, 9), .55); }
      for (let i = 0; i < 90; i++) { const [a, u] = ring(), t = some(.7, HIT); puff(a, [X0 + u * .5, HB + some(0, 3)], [a < -15 ? -some(2, 6) : 0, some(-3, 3), some(0, 4)], t, some(2.5, 5), 1.5, some(7, 13), .5); }
      for (let i = 0; i < 130; i++) { const t = some(1.6, HIT), v = some(4, LEN), u = some(0, 28), p = where(u, v, t), q = where(u, v, t - .05); puff(-15.5, p, [-some(0, 3), (p[0] - q[0]) / .05 * .35, (p[1] - q[1]) / .05 * .3], t, some(1, 2.6), 3, some(8, 15), .26); }
      for (let i = 0; i < 230; i++) { const b = rnd() * 6.28, z = some(8, 40), near = i % 4; puff(near ? some(-19, -13) : some(-13, 18), [EDGE - some(-3, 10), ROOF + some(-8, 4)], [near ? -some(4, 40) : some(-8, 14), Math.cos(b) * z * .8, Math.sin(b) * z * .6], HIT - .04 + rnd() * .22, some(3, 8), 7, some(16, 28), .6); }
      for (let i = 0; i < 80; i++) puff(some(-20, 17), [TIP[0] + some(-1, 3), TIP[1] + some(-3, 16)], [-some(0, 18), some(2, 16), some(-6, 14)], TIPHIT + rnd() * .3, some(3, 8), 5, some(14, 26), .75);
      for (let i = 0; i < 70; i++) puff(some(-15, 15), where(0, some(8, 44), 6), [some(-2, 1), some(-1, 1), -some(8, 18)], HIT + rnd() * 1.2, some(1.8, 3.4), 1.6, some(6, 10), .42);
      for (let i = 0; i < 80; i++) { const x = rnd() < .5 ? -1 : 1; puff(some(-50, 26), [x * some(13, 24), some(-22, -4)], [some(-16, 3), x * some(0, 6), some(4, 14)], HIT + some(.15, 1.4), some(4, 9), 6, some(14, 24), .5); }
      for (let i = 0; i < 90; i++) { const k = i % 4, p = k === 0 ? where(0, some(6, 44), 6) : k === 1 ? [X0 + some(0, 20), HB + 2] : k === 2 ? [EDGE - some(0, 8), ROOF + 1] : where(some(10, 28), LK, 6), life = some(3, 7); puff(k === 0 ? some(-15, 15) : some(-17, -12), p, [-some(0, 2), some(-1, 1), k ? some(0, 2.5) : -some(2, 5)], some(5, 12), life, .8, k ? some(6, 12) : some(2.5, 5), k ? .3 : .2, life + some(0, 3)); }
      me.dust = cloud(puffs, [['at', 4], ['go', 4], ['how', 4]], `attribute vec4 at,go,how; uniform float uFall; varying vec3 w; varying vec2 u; varying float a,r; void main(){ float t=uFall-at.w; if(how.w>0.&&t>0.) t=mod(t,how.w); r=fract(at.x*.731+at.z*.917+at.w*3.1); float x=t/go.w; if(x<=0.||x>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec3 c=at.xyz+go.xyz*(1.-exp(-1.1*t))/1.1+vec3(1.2,.5,.4)*t; float s=mix(how.x,how.y,1.-pow(1.-x,2.4)); u=position.xy*2.; vec4 p=viewMatrix*vec4(c,1.); float q=r*6.28+t*(r-.5)*.5; p.xy+=mat2(cos(q),sin(q),-sin(q),cos(q))*position.xy*s; w=c; a=how.z*smoothstep(0.,.06,x)*pow(1.-x,1.3)*smoothstep(3.,20.,-p.z); gl_Position=projectionMatrix*p; }`,
        LIGHT + `varying vec3 w; varying vec2 u; varying float a,r; void main(){ float d=length(u), k=noise(u*1.9+r*40.)*.5+noise(u*4.6+r*90.)*.32+noise(u*11.+r*70.)*.18, o=smoothstep(1.,.3,d+k*.9-.33)*a; if(o<.004) discard; float up=.5+.5*normalize(vec3(u,.6)).y*(.6+k); vec3 l=mix(vec3(.27,.19,.23),vec3(.82,.60,.50),up)*(.75+.5*fract(r*7.3)); for(int i=0;i<4;i++){ vec3 q=w-uFl[i]; float e=length(q); l+=vec3(.22,.25,.27)*up*smoothstep(.72,.93,dot(q/e,uFa[i]))/(1.+e*e/2600.); } gl_FragColor=vec4(haze(l*(.6+.7*k),w),o); }`, {}, 'dust');


      const sparks = [], spark = (a, p, v, born, life, loop = 0) => sparks.push([...S(a, p[0], p[1]), born, ...turned(v), life, loop]), wild = z => [some(-1, .5) * z, some(-1, 1) * z, some(-.3, 1) * z];
      for (let i = 0; i < 130; i++) spark(rnd() < .7 ? -15.4 : some(-15, 15), [X0 + some(-.5, 5), HB], wild(some(4, 14)), rnd() < .3 ? some(0, .7) : some(.7, HIT), some(.4, 1.1)); for (let i = 0; i < 420; i++) spark(i % 3 ? -15.6 : some(-15, 15), [EDGE - some(-3, 7), ROOF - some(-2, 4)], wild(some(8, 38)), HIT + rnd() * .25, some(.6, 1.7)); for (let i = 0; i < 90; i++) spark(some(-15.5, 10), [TIP[0] + 1, TIP[1] + some(0, 8)], wild(some(8, 26)), TIPHIT + rnd() * .3, some(.6, 1.6));
      [15, 21, 27, 33, 39, 41].forEach((v, k) => { const p = where(k > 3 ? 14 : 0, v, 12), loop = some(1.3, 2.9); for (let i = 0; i < 26; i++) spark(k % 2 ? -14 : -9, p, wild(some(2, 8)), 4.9 + k * .5 + rnd() * .3, some(.4, 1.1), loop); });
      me.sparks = cloud(sparks, [['at', 4], ['go', 4], ['loop', 1]], `attribute vec4 at,go; attribute float loop; uniform float uFall; uniform vec3 uCam; varying float x,y; void main(){ float t=uFall-at.w; if(loop>0.&&t>0.) t=mod(t,loop); x=t/go.w; y=position.y; if(x<=0.||x>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec3 v=go.xyz-vec3(0.,9.8*t,0.), c=at.xyz+go.xyz*t-vec3(0.,4.9*t*t,0.), d=normalize(v), s=normalize(cross(d,uCam-c)); float far=length(uCam-c); c+=d*position.y*(.4+length(v)*.085)+s*position.x*max(.09,far*.0032); gl_Position=projectionMatrix*viewMatrix*vec4(c,1.); }`,
        'varying float x,y; void main(){ gl_FragColor=vec4(mix(vec3(1.,.9,.65),vec3(1.,.32,.06),x)*(1.-x)*2.4*(y+.6),1.); }', { blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, 'sparks'); me.sparks.renderOrder = 4;

      me.flash = kit.lamp(S(-10, EDGE + 6, ROOF - 6), 0xffa860, 0, 75); me.arc = kit.lamp(S(-9, 2, 13), 0xffc890, 0, 34); kit.lamp(S(-52, 0, 9), 0xcfe6ff, .7, 46); me.warn = kit.lamp(S(-20, 13, 6), 0xff5a20, 1, 34);
      me.S = S; me.clock = -1; me.tmp = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: V(0, 0, 0), s: V(1, 1, 1), b: V(0, 0, 0), ON: V(1, 0, 0), UP: V(0, 1, 0), FAR: V(0, 0, 1) };
    },

    frame(f) {
      const me = this, { m, q, p, s, b, ON, UP, FAR } = me.tmp, S = me.S, was = me.clock, test = WORLD.fallTest;

      const racing = f.all.filter(k => !k.lost && !k.away && k.v && Math.hypot(k.v[0], k.v[1], k.v[2]) > 6), off = k => TRACK.ahead(S0, k.s);
      if (f.time - me.seen > 3) me.clock = -1; me.seen = f.time;
      if (test !== undefined && test !== null) me.clock = test; else if (me.clock < 0) { if (racing.some(k => off(k) >= TRIG - S0 && off(k) < TRIG - S0 + 130)) me.clock = 0; } else { me.clock += f.dt; if (me.clock > 12 && [f.you, ...racing].every(k => off(k) > 420 || off(k) < -560)) me.clock = -1; }
      const t = me.clock, on = t >= 0; me.uFall.value = t;
      me.lo.rotation.x = -at(LEANS, t); me.up.rotation.x = -at(SNAPS, t); me.hide.visible = t < HIT; me.wreck.visible = t >= HIT; me.dust.visible = me.sparks.visible = on;

      const passed = x => was < x && t >= x && t - was < 1.5, far = 1 / (1 + Math.pow(f.eye.distanceTo(V3(p, S(0, 0, 15))) / 170, 2)), boom = passed(0) ? .45 : passed(HIT) ? 1 : passed(TIPHIT) ? .7 : passed(9.2) ? .2 : 0; if (boom) { WORLD.boom = boom; me.boomed = true; } else if (me.boomed) { WORLD.boom = 0; me.boomed = false; }
      const fade = (a, k) => t < a ? 0 : Math.exp(-(t - a) * k), shake = !on ? 0 : Math.min(1, (.35 * fade(0, 4) + .3 * fade(.5, 5) + .16 * ease(.8, HIT, t) * (t < HIT ? 1 : fade(HIT, 2)) + fade(HIT, 1.7) + .5 * fade(TIPHIT, 2.2) + .15 * fade(9.2, 3)) * far * 1.5); if (shake > .002) { WORLD.shake = shake; me.shook = true; } else if (me.shook) { WORLD.shake = 0; me.shook = false; }
      me.flash.strength = 5 * fade(HIT, 3.2); me.arc.strength = t > 4.8 && Math.sin(f.time * 31) * Math.sin(f.time * 7.3) > .35 ? 1.6 : 0; me.warn.strength = f.time * .8 % 1 < .4 ? 1.3 : .2;


      { const [A, U, R] = me.axes, y = Math.max(0, t - 1.5), g = y < 1.1 ? (y / 1.1) ** 2 : 1 - .16 * Math.abs(Math.sin((y - 1.1) * 5)) * Math.exp(-(y - 1.1) * 2.4), a = me.lean0 + (me.lean1 - me.lean0) * g; p.copy(A).multiplyScalar(Math.cos(a)).addScaledVector(U, Math.sin(a)); s.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(A, -Math.sin(a)); me.props.matrix.makeBasis(p, s, R).setPosition(me.propAt); me.props.matrixWorldNeedsUpdate = true; }

      { const k = me.tankAt, x = Math.max(0, t - k.when), h = t > k.when ? [k.p[0] + k.vel[0] * x, k.p[1] + k.vel[1] * x - 4.9 * x * x] : where(k.u, k.v, t), y = Math.min(t, k.when); me.tank.visible = h[1] > -180; q.setFromAxisAngle(me.axes[0], -at(LEANS, y) - at(SNAPS, y) - x * 1.3); me.tank.matrix.compose(V3(p, S(k.a + k.vel[2] * x, h[0], h[1])), q, s.set(1, 1, 1)); me.tank.matrixWorldNeedsUpdate = true; }
      me.rubble.visible = on && t < 20; if (me.rubble.visible) { me.fly.forEach((k, i) => { const x = t - k.when, h = k.p[1] + k.v[1] * x - 4.9 * x * x; if (x < 0 || h < -150) m.makeScale(0, 0, 0).setPosition(0, -999, 0); else m.compose(V3(p, S(k.a + k.va * x, k.p[0] + k.v[0] * x, h)), q.setFromAxisAngle(k.spin, k.w * x), s.set(...k.size)); me.rubble.setMatrixAt(i, m); }); me.rubble.instanceMatrix.needsUpdate = true; }
      me.cords.visible = t > HIT; if (me.cords.visible) { me.hang.forEach((k, i) => { const h = where(k.u, k.v, t), x = t - k.when, long = k.long * ease(0, .5, x) + .01, w = (.05 + .5 * Math.exp(-Math.max(0, x) * .5)) * Math.sin(x * 2.1 + k.w); V3(p, S(k.a, h[0], h[1])); V3(b, S(k.a + long * .3 * w, h[0] + long * w, h[1] - long * Math.cos(w)));
        q.setFromUnitVectors(UP, s.copy(b).sub(p).normalize()); m.compose(p.add(b).multiplyScalar(.5), q, s.set(.09, long, .09)); me.cords.setMatrixAt(i * 2, m); m.compose(b, q, s.set(k.lump + .001, k.lump * .6 + .001, k.lump * 1.3 + .001)); me.cords.setMatrixAt(i * 2 + 1, m); }); me.cords.instanceMatrix.needsUpdate = true; }


      const shy = on ? ease(1, 3, t) * 9 : 0; me.eyes.forEach((k, i) => {
        V3(p, S(k.a + 3 * Math.sin(f.time * .31 + k.w) - shy, k.t + 2.4 * Math.sin(f.time * .43 + k.w * 2) + Math.sign(k.t) * shy * .6, k.h + 1.6 * Math.sin(f.time * .57 + k.w * 3) + shy * .5)); const h = where(k.aim[0] + 4 * Math.sin(f.time * .37 + k.w), k.aim[1] + 9 * Math.sin(f.time * .29 + k.w), t); V3(b, S(-DEEP, h[0], h[1])).sub(p); const l = b.length(); b.divideScalar(l);
        q.setFromUnitVectors(FAR, b); m.compose(p, q, s.set(l * .055, l * .055, l * .95)); me.beams.setMatrixAt(i, m); b.y *= .4; q.setFromUnitVectors(ON, b.normalize()); m.compose(p, q, s.set(1, 1, 1)); me.drones.setMatrixAt(i, m); });
      me.floods.forEach(([o, to], i) => { if (i < 3) V3(b, S(-DEEP, ...where(12, [28, 52, 76][i], Math.max(0, t - .25)))); else b.copy(to); b.sub(o); const l = b.length() * 1.25; me.aims[i].copy(b.normalize()); q.setFromUnitVectors(FAR, b); m.compose(o, q, s.set(l * .16, l * .16, l)); me.beams.setMatrixAt(me.eyes.length + i, m); }); me.drones.instanceMatrix.needsUpdate = me.beams.instanceMatrix.needsUpdate = true;
    } });
})();
