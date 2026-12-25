/* The homes, the room inside, the far village, and the camp things that burst out of the snow.
   Shapes are built once by homes_bake.js and stored in homes_baked.js (run art/homes_bake.py after changing them). Every home shares them.
   Homes differ by which of three houses, mirrored or not, how far they lean, and their colours. All from home.seed. */
(function () {
  'use strict';
  const lin = SDF.lin, U = LOOK.U, { clamp, lerp, ss: smooth } = G, n2 = (x, y) => SDF.noise(x, y, 3.7);
  const H = G.HOME = { W: 3.6, D: 3.1, IX: 3.4, IZ: 2.9, FLOOR: .12, CEIL: 2.72, CX: -.6, CZ: -2.0, CR: .475, CO: .72, CTOP: 5.80, HX: 3.98, HZ: 3.46, RIDGE: -.9 };

  /* how dark the snow is, against (.60,.68,.82): at the foot of a wall it matches the land's snow, on a roof it is lighter so a home shows from afar */
  const LOW = [.32, .36, .56], ROOF = [.60, .64, .78], glv = a => 'vec3(' + a.map(v => v.toFixed(3)).join(',') + ')';

  /* ---- the snow on the roof. One function draws it and tells the feet where it is. v = which house, before mirroring and leaning ---- */
  const inset = H.inset = (v, x, z) => { const r = .45, a = Math.abs(x) - H.HX + r, b = Math.abs(z) - H.HZ + r; return -(Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r) + (n2(x * 1.1 + v * 7 + 3, z * 1.1 + 5) - .5) * .20 * (z > 2.6 ? .35 : 1); };
  const slab = H.slab = (x, z) => { const a = Math.min(x - .95, 3.15 - x), b = Math.min(z - .55, 2.55 - z); return .20 * smooth(0, .34, a + (n2(x * 2, z * 2) - .5) * .2) * smooth(0, .34, b + (n2(x * 2 + 9, z * 2) - .5) * .2); };
  const roofUnder = H.under = (v, x, z) => { /* the boards under the snow */ const sag = .16 * Math.pow(Math.abs(x) / 3.9, 2) - .06, f = 2.90 + (3.42 - z) * .532, b = 2.92 + (3.44 + z) * .915, k = .42, h = Math.max(k - Math.abs(f - b), 0) / k; return Math.min(f, b) - h * h * k * .25 + sag * smooth(3.3, .5, Math.abs(z - H.RIDGE)); };
  const snowTop = H.snow = (v, x, z) => {
    const e = inset(v, x, z); if (e < -.001) return null; const r = .24; let y = roofUnder(v, x, z);
    const calm = z > 2.5 ? smooth(3.45, 2.5, z) : 1; y += ((n2(x * .75 + v * 11, z * .75 + 2) - .5) * .26 + (n2(x * 2.1 + 4, z * 2.1 + v) - .5) * .07) * calm;
    const d = Math.hypot(x - H.CX, z - H.CZ) - H.CO; y += .17 * Math.exp(-Math.max(d, 0) / .22); /* banked round the chimney */
    if (e < r) y -= r - Math.sqrt(Math.max(0, r * r - (r - e) * (r - e))); return y;
  };

  /* ---- which house, which colours ---- */
  const WALLS = ['#9c3b34', '#3f7282', '#c08a3c', '#5d7a44', '#a9a294', '#7a4a6e', '#38705e', '#b5603c'], TRIM = ['#e4dac2', '#e4dac2', '#3a2620', '#c9b48c'], ACC = ['#a3302c', '#2f6f6c', '#c08a30', '#3f6a35', '#3a5688'];
  const kindOf = home => {
    const s = home.seed | 0, h = k => G.hash(s, k, 31), v = Math.floor(h(1) * 3), pick = (a, k) => a[Math.floor(h(k) * a.length)];
    return { v, m: h(2) < .5 ? -1 : 1, lx: (h(3) - .5) * .085, lz: (h(4) - .5) * .03, room: Math.floor(h(5) * 2), wall: lin(v === 1 ? pick(['#8a6242', '#6d4a34', '#96764f'], 6) : v === 2 ? pick(['#d6ccb4', '#d0b184', '#a9b8bc', '#cf9a7c'], 6) : pick(WALLS, 6)), trim: lin(v === 2 ? pick(['#4a2f22', '#5b3524', '#33262a'], 7) : pick(TRIM, 7)), acc: lin(pick(ACC, 8)), acc2: lin(pick(ACC, 9)), felt: lin(pick(['#3f6a70', '#5a7050', '#6a4a72', '#46628a'], 10)) };
  };

  /* ---- unpack the baked shapes: undo the squeezing (plain deflate), then the column of differences ---- */
  const huff = L => { const cnt = new Uint16Array(16), nx = new Uint16Array(16); let mx = 0; for (const l of L) { cnt[l]++; if (l > mx) mx = l; } cnt[0] = 0; for (let i = 1, c = 0; i < 16; i++) { c = (c + cnt[i - 1]) << 1; nx[i] = c; } const T = new Uint16Array(1 << mx); for (let s = 0; s < L.length; s++) { const l = L[s]; if (!l) continue; let c = nx[l]++, r = 0; for (let i = 0; i < l; i++) { r = r << 1 | c & 1; c >>= 1; } for (; r < T.length; r += 1 << l) T[r] = s << 4 | l; } return { T, mx }; };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], CO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  const inflate = (src, size) => {
    const out = new Uint8Array(size); let o = 0, p = 0, b = 0, n = 0, last = 0; const need = k => { while (n < k) { b |= (src[p++] || 0) << n; n += 8; } }, bits = k => { if (!k) return 0; need(k); const v = b & (1 << k) - 1; b >>>= k; n -= k; return v; }, sym = h => { need(h.mx); const e = h.T[b & (1 << h.mx) - 1], l = e & 15; b >>>= l; n -= l; return e >> 4; };
    while (!last) {
      last = bits(1); const t = bits(2); let hl, hd; if (t === 0) { b = 0; p -= n >> 3; n = 0; const l = src[p] | src[p + 1] << 8; p += 4; out.set(src.subarray(p, p + l), o); o += l; p += l; continue; }
      if (t === 1) { const L = new Uint8Array(288).fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280); hl = huff(L); hd = huff(new Uint8Array(30).fill(5)); } else { const a = bits(5) + 257, d = bits(5) + 1, c = bits(4) + 4, q = new Uint8Array(19); for (let i = 0; i < c; i++) q[CO[i]] = bits(3); const hc = huff(q), L = new Uint8Array(a + d); for (let i = 0; i < a + d;) { const s = sym(hc); if (s < 16) L[i++] = s; else { const v = s === 16 ? L[i - 1] : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) L[i++] = v; } } hl = huff(L.subarray(0, a)); hd = huff(L.subarray(a)); }
      for (;;) { const s = sym(hl); if (s < 256) { out[o++] = s; continue; } if (s === 256) break; const l = LB[s - 257] + bits(LE[s - 257]), e = sym(hd), d = DB[e] + bits(e < 4 ? 0 : (e >> 1) - 1); for (let i = 0; i < l; i++, o++) out[o] = out[o - d]; }
    } return out;
  };
  const geos = {}, F32 = (a, n) => new THREE.BufferAttribute(a, n);
  const geo = H.geo = name => {
    if (geos[name]) return geos[name]; const b = (G.HOMES_BAKED || {})[name]; if (!b) { console.warn('homes: no baked shape', name); return geos[name] = new THREE.BufferGeometry(); }
    const s = atob(b.d), n = b.n, z = new Uint8Array(s.length); for (let i = 0; i < z.length; i++) z[i] = s.charCodeAt(i); const u = inflate(z, b.r); let o = 0;
    const two = (c, f) => { let a = 0; for (let i = 0; i < c; i++) { const v = u[o + i] | u[o + c + i] << 8; a += v & 1 ? -(v + 1) / 2 : v / 2; f(i, a); } o += c * 2; }, one = f => { let a = 0; for (let i = 0; i < n; i++) { a = a + u[o + i] & 255; f(i, a); } o += n; }, sg = a => a > 127 ? a - 256 : a;
    const I = new Uint16Array(b.i), p = new Float32Array(n * 3), N = new Int8Array(n * 3), c = new Uint8Array(n * 3), m = new Float32Array(n * 4), w = new Float32Array(n * 2), X = new Uint8Array(n * 4), B = new Uint8Array(n * 4);
    two(b.i, (i, a) => { I[i] = a; }); for (let k = 0; k < 3; k++) two(n, (i, a) => { p[i * 3 + k] = b.lo[k] + a / 4095 * (b.hi[k] - b.lo[k]); }); for (let k = 0; k < 3; k++) one((i, a) => { N[i * 3 + k] = Math.round(sg(a) * 127 / 31); }); for (let k = 0; k < 3; k++) one((i, a) => { c[i * 3 + k] = a * 2; }); one((i, a) => { m[i * 4 + 1] = a; }); one((i, a) => { m[i * 4] = a / 31; }); one((i, a) => { m[i * 4 + 2] = a / 15; }); for (let k = 0; k < 2; k++) one((i, a) => { w[i * 2 + k] = sg(a) / 100; });
    one((i, a) => { X[i * 4] = a; }); one((i, a) => { X[i * 4 + 1] = a; }); one((i, a) => { X[i * 4 + 2] = a; }); one((i, a) => { X[i * 4 + 3] = a * 8; }); for (let k = 0; k < 4; k++) one((i, a) => { B[i * 4 + k] = Math.round(a * a / 3969 * 255); });
    const cf = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const q = c[i] / 254; cf[i] = q * q; }
    const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setAttribute('position', F32(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', F32(cf, 3)); g.setAttribute('aFx', F32(m, 4)); g.setAttribute('aWin', F32(w, 2)); g.setAttribute('aExt', new THREE.BufferAttribute(X, 4, false)); g.setAttribute('aBake', new THREE.BufferAttribute(B, 4, true));
    g.computeBoundingSphere(); g.userData.meta = b.meta || {}; return geos[name] = g;
  };

  /* ---- one material for all of it: the figures' own (LOOK.material), plus tints, glowing windows and wool bulbs, and light worked out beforehand ----
     aFx: how open, what it is made of, how much snow settles. Made of: LOOK's kinds, and 9 snow, 10 stone, 11 plaster, 12 wood with its grain along z.
     aExt: kind, glow or order, wall it hangs on, how much it moves. aBake: outside = window light in x; room = window, low bulbs, middle bulbs, high bulbs.
     kinds: 0 plain, 1 wall, 2 trim, 3 and 4 cloth colours, 5 room wall, 8 window pane, 9 wool bulb, 10 flame, 11 lamp glass */
  const swap = (s, a, b) => { if (typeof a === 'string' ? s.indexOf(a) < 0 : !a.test(s)) console.warn('homes: shader text not found:', String(a).slice(0, 60)); return s.replace(a, () => b); };
  const makeMat = (room, u) => {
    const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 9, specular: 0x141414, fog: !room });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, u);
      s.vertexShader = swap(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aFx,aExt,aBake; attribute vec2 aWin; varying vec4 vFx,vX,vB; varying vec2 vQ; varying vec3 vO; uniform float uT;');
      s.vertexShader = swap(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
        vFx=aFx; vO=position; vX=aExt; vB=aBake; vQ=aWin;
        ${room ? `transformed.y+=aExt.w/255.*.030*sin(uT*1.5);
        { vec3 cl=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; float w=aExt.z; bool off=(w>.5&&w<1.5&&cl.x>${(H.IX - .02).toFixed(2)})||(w>1.5&&w<2.5&&cl.x<-${(H.IX - .02).toFixed(2)})||(w>2.5&&w<3.5&&cl.z>${(H.IZ - .02).toFixed(2)})||(w>3.5&&w<4.5&&cl.z<-${(H.IZ - .02).toFixed(2)})||(w>5.5&&cl.z<-1.32)||(w>4.5&&w<5.5&&cl.y>${(H.CEIL - .12).toFixed(2)}); if(off) transformed=vec3(0.,-50.,0.); }` : ''}`);
      let f = swap(s.fragmentShader, '#include <common>', '#include <common>\nuniform float uT,uTree,uGold,uSelf; uniform vec3 uTint[5]; varying vec4 vFx,vX,vB; varying vec2 vQ; varying vec3 vO;' + LOOK.NOISE);
      f = swap(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float hk=vFx.y, hao=vFx.x; int kd=int(vX.x+.5); vec3 hc=diffuseColor.rgb; if(kd>0&&kd<6) hc*=uTint[kd-1]; vec3 hup=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
        {
          /* grain: two noises for every stuff, each with its own stretch. (One pair, not one per stuff: that halves the time the shader takes to build.) */
          vec3 g1=vec3(13.), g2=vec3(40.), gk=vec3(.90,.20,.0);
          if(hk<.5){ } else if(hk<1.5) gk=vec3(.74,.36,.16); else if(hk<2.5){ g1=vec3(50.,9.,50.); gk=vec3(.62,.7,0.); } else if(hk<3.5) gk=vec3(.7,.6,0.); else if(hk<4.5){ g1=vec3(4.,50.,50.); g2=vec3(2.,18.,18.); gk=vec3(.56,.52,.36); } else if(hk<5.5) gk=vec3(.8,.4,0.);
          else if(hk<6.5){ g1=vec3(45.,3.5,45.); gk=vec3(.56,.88,0.); } else if(hk<8.5) gk=vec3(1.,0.,0.); else if(hk<9.5){ g2=vec3(3.1); gk=vec3(.90,.06,.16); } else if(hk<10.5){ g2=vec3(7.); gk=vec3(.62,.36,.5); } else if(hk<11.5){ g2=vec3(3.); gk=vec3(.80,.12,.30); } else { g1=vec3(50.,50.,4.); g2=vec3(18.,18.,2.); gk=vec3(.56,.52,.36); }
          hc*=gk.x+gk.y*n3(vO*g1)+gk.z*n3(vO*g2);
          ${room ? '' : `if(hk>8.5&&hk<9.5) hc*=mix(${glv(LOW)},${glv(ROOF)},smoothstep(.5,2.4,vO.y));`}
          hc*=mix(.30,1.,hk>8.5&&hk<9.5?.5+.5*hao:hao);
          ${room ? '' : `float sn=smoothstep(.50,.80,dot(normal,hup)+(n3(vO*vec3(19.))-.5)*.7)*vFx.z*smoothstep(.45,.9,hao); hc=mix(hc,vec3(.62,.70,.82)*${glv(ROOF)},sn*.92);`}
          float ho=vX.y/255., ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          ${room ? '' : `float rim=pow(1.-ndv,2.6)*(.45+.55*dot(normal,hup)); totalEmissiveRadiance+=vec3(.07,.17,.20)*max(rim,0.)*hao*(hk>8.5&&hk<9.5?.35:1.)+hc*vec3(.115,.075,.095)*hao*(.6+.4*dot(normal,hup));
          totalEmissiveRadiance+=hc*mix(vec3(.28,.62,1.25),vec3(2.7,1.36,.48),uGold)*uSelf*vB.x*1.7;`}
          if(kd==8){ float ed=smoothstep(.30,1.1,max(abs(vQ.x),abs(vQ.y))+(n3(vO*vec3(9.))-.5)*.75), fr=n3(vO*vec3(6.,15.,6.));
            ${room ? 'vec3 c=mix(vec3(.16,.40,.86),vec3(.62,1.0,1.5),ed)*(.75+.5*fr); c*=mix(1.,.42,smoothstep(.15,1.,uTree));' : 'vec3 c=mix(mix(vec3(.30,.66,1.25),vec3(.85,1.25,1.65),ed),mix(vec3(2.9,1.75,.62),vec3(1.9,.74,.16),ed),uGold)*(.80+.35*fr)*uSelf;'}
            totalEmissiveRadiance+=c; hc*=.12; }
          else if(kd==9){ float k=uTree*1.07, on=smoothstep(ho-.05,ho+.01,k), pop=1.+1.5*smoothstep(.10,.0,abs(k-ho-.03))*step(uTree,.985); vec3 c=hc/max(max(hc.r,max(hc.g,hc.b)),.02); totalEmissiveRadiance+=(c*c*1.7+vec3(.14,.09,.05)+vec3(.9,.8,.6)*pow(ndv,9.))*on*pop; }
          else if(kd==10){ totalEmissiveRadiance+=mix(vec3(3.,2.3,.95),vec3(2.0,.55,.05),smoothstep(.25,.95,ho))*uTree; hc*=0.; }
          else if(kd==11){ totalEmissiveRadiance+=mix(vec3(1.5,.62,.12),vec3(3.,2.1,.8),pow(ndv,2.))*uTree; }
          diffuseColor.rgb=hc;
        }`);
      f = swap(f, /vec3 outgoingLight\s*=/, room ? `
        { float k=uTree, nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          vec3 cold=vec3(.20,.50,1.05)*vB.x*2.4*(1.-.86*smoothstep(.25,1.,k)); vec3 warm=vec3(1.40,.93,.52)*(vB.y*smoothstep(0.,.42,k)+vB.z*smoothstep(.22,.74,k)+vB.w*smoothstep(.52,1.,k))*3.1;
          vec3 amb=mix(vec3(.020,.034,.085),vec3(.150,.092,.078),smoothstep(.15,1.,k))*(.35+.65*hao);
          reflectedLight.indirectDiffuse=diffuseColor.rgb*(cold+warm+amb)+(cold+warm)*pow(1.-nv,3.)*.05*hao; }
        vec3 outgoingLight =` : 'vec3 outgoingLight =');
      if (room) f = swap(f, '#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_DIR_LIGHTS > 0/g, '0 > 1').replace(/NUM_POINT_LIGHTS > 0/g, '0 > 1'));
      s.fragmentShader = f;
    };
    m.customProgramCacheKey = () => room ? 'lofiroom' : 'lofihome'; return m;
  };
  const five = k => [k.wall, k.trim, k.acc, k.acc2, k.felt].map(c => new THREE.Vector3(c[0], c[1], c[2]));
  const uni = k => ({ uTint: { value: five(k) }, uTree: { value: 0 }, uGold: { value: 0 }, uSelf: { value: 1 }, uWin: { value: new THREE.Vector3() }, uBreath: { value: 0 } });

  /* ---- soft glows: little camera-facing puffs, one draw for a whole list of [x, y, z, size, r, g, b, order] ---- */
  const quadG = new THREE.PlaneGeometry(1, 1);
  const glows = (list, tree) => {
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(quadG.index); g.setAttribute('position', quadG.attributes.position); const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4); list.forEach((p, i) => { a.set(p.slice(0, 4), i * 4); b.set(p.slice(4, 8), i * 4); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = list.length;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTree: tree, uT: U.uT }, vertexShader: `attribute vec4 aP,aC; uniform float uTree,uT; varying vec2 vQ; varying vec3 vC; void main(){ float od=aC.w>5.?aC.w-10.:aC.w, k=uTree*1.07, on=smoothstep(od-.05,od+.01,k), pop=smoothstep(.14,.0,abs(k-od-.04))*step(uTree,.985); vec4 mv=modelViewMatrix*vec4(aP.xyz,1.); mv.xyz*=1.-.10/max(.5,-mv.z); mv.xy+=position.xy*aP.w*(1.+pop*1.2)*(.94+.06*sin(uT*9.+aP.x*40.)); vQ=position.xy*2.; vC=aC.rgb*on*(1.+pop*1.5); if(on<.003||(aC.w>5.&&(inverse(modelMatrix)*vec4(cameraPosition,1.)).z<-1.32)) mv.z=10.; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: 'varying vec2 vQ; varying vec3 vC; void main(){ float r=length(vQ); if(r>1.) discard; float a=pow(1.-r,2.7); gl_FragColor=vec4(vC*a,1.); }' });
    const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.renderOrder = 6; return s;
  };

  /* ---- chimney smoke: cotton wool, as over the camp fire ---- */
  let smokeG = null; const smokeMat = far => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uGold: { value: 0 } }, vertexShader: `attribute vec4 aS; ${far ? 'attribute vec4 aH;' : 'uniform float uGold;'} uniform float uT; varying vec2 vQ; varying float vL,vR,vA; void main(){ float l=fract(uT*.055+aS.y+${far ? 'aH.x*.37' : '0.'}); vL=l; vR=aS.x; vA=${far ? 'aH.w' : 'uGold'}; vec3 p=vec3(l*l*2.6+l*.3,l*4.2,l*l*1.2); p.x+=sin(l*7.+aS.z*9.)*.22*l; p.z+=cos(l*6.+aS.x*9.)*.22*l; ${far ? 'vec4 mv=viewMatrix*vec4(p+aH.xyz,1.);' : 'vec4 mv=viewMatrix*vec4(modelMatrix[3].xyz+p,1.);'} mv.xy+=position.xy*(.55+l*1.7)*step(.004,vA); vQ=position.xy; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uT; varying vec2 vQ; varying float vL,vR,vA; ${LOOK.NOISE} void main(){ float r=length(vQ)*2.; float n=n2(vQ*3.2+vR*31.+vec2(0.,uT*.25)); float a=smoothstep(1.,.35,r+(n-.4)*1.1)*smoothstep(0.,.08,vL)*pow(1.-vL,1.2)*.62*vA; if(a<.01) discard; vec3 c=mix(vec3(.72,.44,.24),vec3(.15,.19,.33),smoothstep(0.,.26,vL)); gl_FragColor=vec4(c*(.65+.7*n),a); }` });
  const smokeGeo = n => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(quadG.index); g.setAttribute('position', quadG.attributes.position); const r = G.rng(5), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([r(), (i + r() * .5) / n, r(), r()], i * 4); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; return g; };

  /* ---- the dark round a cut-away room: everything whose line of sight misses the room goes dark, softly at the edge ---- */
  let maskG = null; const maskMat = u => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: u, vertexShader: `varying vec3 vO,vV; void main(){ gl_Position=vec4(position.xy*2.,0.,1.); mat4 im=inverse(modelMatrix), iv=inverse(viewMatrix); vec4 e=inverse(projectionMatrix)*vec4(position.xy*2.,1.,1.); vec3 w=(iv*vec4(e.xyz/e.w,0.)).xyz; vO=(im*vec4(cameraPosition,1.)).xyz; vV=(im*vec4(w,0.)).xyz; }`,
    fragmentShader: `varying vec3 vO,vV; uniform float uTree; void main(){ vec3 d=normalize(vV); d+=vec3(1e-5); vec3 lo=vec3(-${H.IX.toFixed(2)},.0,-${H.IZ.toFixed(2)}), hi=vec3(${H.IX.toFixed(2)},${H.CEIL.toFixed(2)},${H.IZ.toFixed(2)}); vec3 a=(lo-vO)/d, b=(hi-vO)/d, n=min(a,b), f=max(a,b); float t0=max(max(n.x,n.y),n.z), t1=min(min(f.x,f.y),f.z); vec3 q=min(vO-lo,hi-vO); float in0=step(.03,min(q.x,q.z))*step(.13,q.y); float c=t1-max(t0,0.); float al=mix(1.-smoothstep(.0,.30,c),0.,in0); if(t1<0.) al=1.; if(al<.004) discard; gl_FragColor=vec4(mix(vec3(.0035,.007,.016),vec3(.012,.006,.005),uTree),al); }` });

  /* ---- light thrown on the snow in front of the windows ---- */
  let spillG = null; const spillGeo = () => {
    if (spillG) return spillG; const P = [], Q = [], I = []; const add = (x, z, a, w, L, front) => { const c = Math.cos(a), s = Math.sin(a), b = P.length / 3; [[-w, 0, -1, 0], [w, 0, 1, 0], [w * 2.3, L, 1, 1], [-w * 2.3, L, -1, 1]].forEach(([u, o, q, r]) => { P.push(x + u * c + o * s, .07, z - u * s + o * c); Q.push(q, r, front, 1); }); I.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    add(-2.15, 3.12, 0, .62, 3.6, 1); add(2.15, 3.12, 0, .62, 3.6, 1); add(3.62, .4, Math.PI / 2, .62, 3.6, 0); add(-3.62, .6, -Math.PI / 2, .62, 3.6, 0); add(2.05, -3.12, Math.PI, .6, 3.2, 0);
    spillG = new THREE.BufferGeometry(); spillG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); spillG.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4)); spillG.setIndex(I); return spillG;
  };
  const spillMat = (u, buried) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { uGold: u.uGold, uSelf: u.uSelf, uBur: { value: buried ? 1 : 0 } }, vertexShader: 'attribute vec4 aQ; uniform float uBur; varying vec4 vQ; varying vec3 vW; void main(){ vQ=aQ; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; if(uBur*aQ.z>.5) gl_Position=vec4(2.,2.,2.,1.); }',
    fragmentShader: `uniform float uGold,uSelf; varying vec4 vQ; varying vec3 vW; ${LOOK.NOISE} void main(){ float x=abs(vQ.x), a=smoothstep(1.,.45,x)*pow(1.-vQ.y,1.4)*smoothstep(0.,.05,vQ.y); a*=1.-.45*smoothstep(.10,.04,x)*smoothstep(.7,.2,vQ.y); vec3 c=mix(vec3(.05,.13,.30),vec3(.86,.48,.19),uGold)*uSelf; gl_FragColor=vec4(c*a*(.75+.5*n2(vW.xz*vec2(2.,5.)))*.8,1.); }` });

  /* ---- the only two real lights of this file. They are always in the scene (so no shader is ever rebuilt) and rest at zero.
     cold: moonlight through the back window, then the soft fill once the tree is lit. warm: the tree itself, or a lantern lent to a camp thing. ---- */
  const makeLights = scene => {
    if (G.homeLights) return G.homeLights; const mk = (r, g, b) => { const l = new THREE.SpotLight(0xffffff, 0, 12, 1.2, .5, 1.4); l.color.setRGB(r, g, b); const ph = G.stage && G.stage.phone; l.castShadow = !(ph && b > .9); l.shadow.mapSize.set(ph ? 512 : 1024, ph ? 512 : 1024); l.shadow.camera.near = .12; l.shadow.camera.far = 14; l.shadow.bias = -.0012; l.shadow.normalBias = .02; l.shadow.radius = 5; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; l.position.set(0, -900, 0); l.target.position.set(0, -910, 0); scene.add(l, l.target); return l; };
    const L = G.homeLights = { cold: mk(.34, .60, 1), warm: mk(1, .60, .31), user: null, lent: null };
    const rest = l => { l.intensity = 0; l.shadow.autoUpdate = false; l.position.set(0, -900, 0); l.target.position.set(0, -910, 0); };
    const set = L.set = (l, p, t, I, ang, pen, dist) => { l.position.copy(p); l.target.position.copy(t); l.intensity = I; l.angle = ang; l.penumbra = pen; l.distance = dist || 12; l.shadow.autoUpdate = I > .001 && l.castShadow; };
    L.rest = () => { rest(L.cold); rest(L.warm); if (L.lent) L.lend(L.lent); };
    /* give the warm light to a camp thing with a flame (canvas, table). null takes it back. A room takes it over while it is open */
    L.lend = o => { L.lent = o; if (L.user) return; if (!o) { rest(L.warm); return; } o.updateWorldMatrix(true, false); const p = new THREE.Vector3(...(o.lightAt || [0, 1, 0])).applyMatrix4(o.matrixWorld), t = p.clone(); t.y -= 1; t.x += .001; set(L.warm, p, t, o.lightPower || 3, 1.32, .55, 7); };
    return L;
  };

  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  G.makeHome = home => {
    const K = kindOf(home), g = new THREE.Group(), u = uni(K), pad = G.ground && G.ground.pad ? G.ground.pad(home) : 0, mx = K.m; g.position.set(home.x, pad, home.z); g.rotation.y = home.yaw; g.updateMatrixWorld(true);
    /* outside */
    const out = new THREE.Group(), lean = new THREE.Matrix4().set(mx, K.lx, 0, 0, 0, 1, 0, 0, 0, K.lz, 1, 0, 0, 0, 0, 1); out.matrixAutoUpdate = false; out.matrix.copy(lean); g.add(out);
    const om = makeMat(false, u), body = new THREE.Mesh(geo('house' + K.v), om); body.castShadow = body.receiveShadow = true; out.add(body);
    const slip = new THREE.Mesh(geo('slab' + K.v), om); slip.castShadow = slip.receiveShadow = true; out.add(slip); const dep = slip; let slid = 0, slideT = -1;
    const spill = new THREE.Mesh(spillGeo(), spillMat(u, home.buried)); spill.renderOrder = 2; out.add(spill);
    const smoke = new THREE.Mesh(smokeG || (smokeG = smokeGeo(14)), smokeMat(false)); smoke.frustumCulled = false; smoke.renderOrder = 4; smoke.visible = false; smoke.position.set(mx * H.CX + K.lx * H.CTOP, H.CTOP - .1, H.CZ + K.lz * H.CTOP); g.add(smoke);
    /* inside, made the first time it is opened */
    const inn = new THREE.Group(); inn.visible = false; g.add(inn); let room = null, isIn = false, tree = 0, bites = 0, hasCarrot = !!home.carrot, gold = 0, goal = 0, last = null; const U2 = Object.assign({}, u, { uTree: { value: 0 } });
    const makeRoom = () => {
      room = new THREE.Group(); room.scale.x = mx; inn.add(room); const rm = makeMat(true, U2), add = n => { const m = new THREE.Mesh(geo(n), rm); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; room.add(m); return m; };
      room.userData = { shell: add('room'), extra: add(K.room ? 'chair' : 'bed'), pane: add('panes'), cookies: [0, 1, 2, 3].map(i => add('cookie' + i)), carrot: add('carrotroom'), mat: rm }; room.userData.pane.castShadow = false;
      const M = geo('room').userData.meta; room.add(room.userData.glow = glows(M.glows || [], U2.uTree)); const mask = new THREE.Mesh(quadG, maskMat({ uTree: U2.uTree })); mask.frustumCulled = false; mask.renderOrder = 40; room.add(mask); room.userData.mask = mask; dress();
    };
    const dress = () => { if (!room) return; room.userData.cookies.forEach((c, i) => { c.visible = i === bites; }); room.userData.carrot.visible = hasCarrot; };
    const w = (x, y, z) => g.localToWorld(v3(mx * x, y, z));
    const lights = () => {
      const L = G.homeLights; if (!L || L.user !== api) return; const k = tree, f = 1 + .04 * Math.sin(U.uT.value * 11) + .03 * Math.sin(U.uT.value * 7.3), swapAt = .62;
      if (k < swapAt) L.set(L.cold, w(2.35, 3.05, -4.9), w(1.55, .2, -.6), 3.6 * (1 - smooth(.2, swapAt, k)), .34, .25, 0); else L.set(L.cold, w(-1.6, 2.5, 2.5), w(.8, .5, -1.4), 1.9 * smooth(swapAt, 1, k) * f, 1.15, .9, 11);
      if (k < swapAt) L.cold.color.setRGB(.34, .60, 1); else L.cold.color.setRGB(1, .56, .26);
      L.set(L.warm, w(2.02, .45 + .75 * smooth(0, 1, k), -1.62), w(.55, .55, 1.3), 3.9 * smooth(.02, .95, k) * f, 1.38, .5, 9);
    };
    const leanY = (lx, lz) => { let y = 4, x = 0, z = 0; for (let i = 0; i < 4; i++) { x = mx * (lx - K.lx * y); z = lz - K.lz * y; const t = snowTop(K.v, x, z); if (t === null) return [null, x, z]; y = t + (slid ? 0 : slab(x, z)); } return [y, x, z]; };
    const at = {
      chimney: { x: mx * H.CX + K.lx * H.CTOP, y: H.CTOP, z: H.CZ + K.lz * H.CTOP, r: H.CR }, hearth: { x: mx * H.CX, y: H.FLOOR, z: -1.95 }, tree: { x: mx * 2.3, y: H.FLOOR, z: -1.95 }, gift: { x: mx * 1.62, y: H.FLOOR, z: -.98, yaw: mx * -.35 }, plate: { x: mx * .86, y: .60, z: -1.42 }, carrot: { x: mx * 1.10, y: .60, z: -1.20 },
      floor: H.FLOOR, walls: { x0: -H.IX + .1, x1: H.IX - .1, z0: -H.IZ + .1, z1: H.IZ - .1 },
      blocks: [[2.35, -2.0, .5], [.93, -1.38, .32], [-1.55, -1.55, .3], [.35, -1.55, .3], [-1.6, -2.4, .4], [.4, -2.4, .4], [-2.4, -2.25, .55], [2.65, 1.05, .25]].concat(K.room ? [[-2.55, .5, .62]] : [[-2.85, -.35, .5], [-2.85, .45, .5], [-2.85, 1.15, .5]]).map(b => ({ x: mx * b[0], z: b[1], r: b[2] }))
    };
    const solid = { x: home.x, z: home.z, yaw: home.yaw, w: H.HX * 2 + .3, d: H.HZ * 2 + .1, home, roofY: pad + 4.1, top(lx, lz) { const c = Math.hypot(lx - at.chimney.x, lz - at.chimney.z); if (c < H.CR) return null; if (c < H.CO - .03) return pad + H.CTOP; const y = leanY(lx, lz)[0]; return y === null ? null : pad + y; } };
    const api = {
      group: g, room: inn, solid, at, kind: K, home,
      setDone(done, instant) { goal = done ? 1 : 0; if (instant) { gold = goal; if (done) { tree = 1; } } api.pose(last || 0, true); },
      /* walk in or out. The game should hide its land, sky and falling snow while inside */
      inside(on) { if (on && !room) makeRoom(); isIn = !!on; out.visible = !on; inn.visible = isIn; smoke.visible = !on && gold > .01; if (home.id !== -1 && G.land && G.land.indoors) G.land.indoors(isIn); const L = G.homeLights; if (L) { if (on) { L.user = api; } else if (L.user === api) { L.user = null; L.rest(); } } if (on) { U2.uTree.value = tree; lights(); } },
      lightTree(k) { tree = clamp(k, 0, 1); U2.uTree.value = tree; if (tree >= 1 && goal < 1) goal = 1; if (isIn) lights(); },
      cookie(n) { bites = clamp(n | 0, 0, 3); dress(); }, carrot(on) { hasCarrot = !!on; dress(); },
      /* a slab of roof snow lets go and slides off the front. The roof under it is lower afterwards, and solid.top knows */
      snowSlide() { if (slid) return false; slid = 1; slideT = 0; return true; },
      pose(t, jump) {
        const dt = last === null || jump === true ? 0 : clamp(t - last, 0, .1); last = t; if (gold !== goal) { gold = goal > gold ? Math.min(goal, gold + dt / 2.6) : Math.max(goal, gold - dt / 2.6); } const e = smooth(0, 1, gold); u.uGold.value = e; u.uSelf.value = 1 + e * .06 * Math.sin(U.uT.value * 9 + home.x); smoke.material.uniforms.uGold.value = e; if (!isIn) smoke.visible = e > .01;
        if (slideT >= 0) { slideT += dt; const q = slideT, s = Math.min(1.45, .9 * q * q * q + .25 * q * q), over = Math.max(0, q - 1.12); let y = -.532 * s * .883, z = s * .883; if (over > 0) { z += over * 1.1; y -= over * .6 + 4.9 * over * over; } const fl = home.buried ? -.9 : -3.0, gone = y < fl; slip.position.set(0, Math.max(y, fl), z); slip.rotation.x = Math.min(.55, over * .9); if (gone) { const p = Math.min(1, (q - 1.12) / .85); slip.scale.set(1 + .25 * p, Math.max(.02, 1 - p), 1 + .2 * p); if (!slip.userData.puffed && G.land && G.land.puff) { slip.userData.puffed = 1; for (let i = -1; i < 2; i++) { const a = g.localToWorld(v3(mx * 2 + i * .7, .4, 3.9)); G.land.puff(a.x, a.y, a.z, 1.2, 1.6); } } } if (q > 2.4) { slideT = -1; slip.visible = false; } }
        if (isIn) lights();
      },
      dispose() { if (isIn) api.inside(false); if (g.parent) g.parent.remove(g); om.dispose(); spill.material.dispose(); smoke.material.dispose(); if (room) { room.userData.mat.dispose(); room.userData.glow.geometry.dispose(); room.userData.glow.material.dispose(); room.userData.mask.material.dispose(); } }
    };
    if (home.id !== -1 && G.isDone && G.S && G.isDone(home.id)) api.setDone(true, true); dress(); return api;
  };

  /* ---- the far village: one mesh for every home, no inside ---- */
  let farG = null; const farGeo = () => {
    if (farG) return farG; const P = [], N = [], C = [], X = [], I = [];
    const quad = (a, b, c, d, col, kind) => { const o = P.length / 3, e1 = b.map((v, i) => v - a[i]), e2 = d.map((v, i) => v - a[i]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1; [a, b, c, d].forEach(p => { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); C.push(...col); X.push(kind || 0, 0); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const wall = [1, 1, 1], snow = [.60, .68, .82].map((v, i) => v * ROOF[i]), low = [.60, .68, .82].map((v, i) => v * LOW[i]), w = H.W, d = H.D, e = 2.62; const yf = z => roofUnder(0, 0, z) - .3;
    quad([-w, 0, d], [w, 0, d], [w, e, d], [-w, e, d], wall, 1); quad([w, 0, -d], [-w, 0, -d], [-w, e, -d], [w, e, -d], wall, 1);
    [1, -1].forEach(s => { const zs = [-d, H.RIDGE, d]; for (let i = 0; i < 2; i++) { const a = [s * w, 0, zs[i]], b = [s * w, 0, zs[i + 1]], c = [s * w, yf(zs[i + 1]), zs[i + 1]], q = [s * w, yf(zs[i]), zs[i]]; s > 0 ? quad(b, a, q, c, wall, 1) : quad(a, b, c, q, wall, 1); } });
    /* roof snow from the true function, coarse */
    const nx = 8, nz = 8, o = P.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const m = t => Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.25)), a = m(i / nx * 2 - 1), b = m(j / nz * 2 - 1); let x = a * (H.HX - .14), z = b * (H.HZ - .1); if (Math.abs(a) > .9 && Math.abs(b) > .9) { x *= .96; z *= .96; } const lip = i === 0 || j === 0 || i === nx || j === nz, y = (snowTop(0, x * .99, z * .99) || 2.8) - (lip ? .42 : 0); P.push(x, y, z); const h = (p, q) => snowTop(0, clamp(p, -3.6, 3.6), clamp(q, -3.1, 3.1)) || 3, gx = h(x - .2, z) - h(x + .2, z), gz = h(x, z - .2) - h(x, z + .2), l = Math.hypot(gx, .4, gz); N.push(gx / l, .4 / l, gz / l); C.push(...snow); X.push(3, 0); if (i < nx && j < nz) { const q = o + i + j * (nx + 1); I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); } }
    /* chimney */
    { const q0 = (i, r, y) => [H.CX + Math.sin(i * 1.5708 + .5) * r, y, H.CZ + Math.cos(i * 1.5708 + .5) * r], c = [.19, .17, .20], n = 6, y0 = 3.4; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, q = (t, r, y) => [H.CX + Math.sin(t) * r, y, H.CZ + Math.cos(t) * r]; quad(q(a, .74, y0), q(b, .74, y0), q(b, .70, H.CTOP), q(a, .70, H.CTOP), c); quad(q(a, .70, H.CTOP), q(b, .70, H.CTOP), q(b, .475, H.CTOP), q(a, .475, H.CTOP), snow, 3); } quad(q0(0, .5, H.CTOP - .04), q0(1, .5, H.CTOP - .04), q0(2, .5, H.CTOP - .04), q0(3, .5, H.CTOP - .04), [.004, .004, .005]); }
    /* windows and door */
    const win = (th, u, y, hw, hh) => { const D = Math.abs(Math.sin(th)) > .5 ? w : d, c = Math.cos(th), s = Math.sin(th), p = (a, b, o) => [a * c + (D + o) * s, b, -a * s + (D + o) * c]; quad(p(u - hw - .1, y - hh - .1, .04), p(u + hw + .1, y - hh - .1, .04), p(u + hw + .1, y + hh + .1, .04), p(u - hw - .1, y + hh + .1, .04), wall, 2); quad(p(u - hw, y - hh, .07), p(u + hw, y - hh, .07), p(u + hw, y + hh, .07), p(u - hw, y + hh, .07), wall, 8); quad(p(u - .03, y - hh, .09), p(u + .03, y - hh, .09), p(u + .03, y + hh, .09), p(u - .03, y + hh, .09), wall, 2); };
    win(0, -2.15, 1.62, .56, .6); win(0, 2.15, 1.62, .56, .6); win(Math.PI / 2, -.4, 1.62, .56, .6); win(-Math.PI / 2, .6, 1.62, .56, .6); win(Math.PI, -2.05, 1.62, .56, .6); win(Math.PI / 2, .6, 3.55, .22, .22); win(-Math.PI / 2, -.6, 3.55, .22, .22);
    [[-2.15, d], [2.15, d]].forEach(([u]) => [-1, 1].forEach(s => { const a = u + s * .72, b = u + s * 1.06; quad([Math.min(a, b), .98, d + .06], [Math.max(a, b), .98, d + .06], [Math.max(a, b), 2.26, d + .06], [Math.min(a, b), 2.26, d + .06], wall, 4); }));
    { const o = .55, h = .42; [[[-w - o, -.05, d + o], [w + o, -.05, d + o], [w, h, d], [-w, h, d]], [[w + o, -.05, -d - o], [-w - o, -.05, -d - o], [-w, h, -d], [w, h, -d]], [[w + o, -.05, d + o], [w + o, -.05, -d - o], [w, h, -d], [w, h, d]], [[-w - o, -.05, -d - o], [-w - o, -.05, d + o], [-w, h, d], [-w, h, -d]]].forEach(q => quad(...q, low, 3)); }
    quad([-.52, .1, d + .05], [.52, .1, d + .05], [.52, 2.2, d + .05], [-.52, 2.2, d + .05], wall, 4);
    farG = new THREE.InstancedBufferGeometry(); farG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); farG.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); farG.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); farG.setAttribute('aK', new THREE.Float32BufferAttribute(X, 2)); farG.setIndex(I); return farG;
  };
  G.makeFarHomes = homes => {
    if (!G.homeLights && G.stage) G.initHomes(G.stage);
    const n = homes.length, group = new THREE.Group(), g = farGeo().clone(), im = new THREE.InstancedMesh(g, null, n), A = {}, at = {}, lit = new Set(), M = new THREE.Matrix4(), L = new THREE.Matrix4(), hid = {}, gone = new THREE.Matrix4().makeScale(0, 0, 0); const base = [];
    ['aW', 'aT', 'aA'].forEach(k => { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute(k, A[k]); }); A.aO = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aO', A.aO);
    const sg = smokeGeo(5 * n), sh = new THREE.InstancedBufferAttribute(new Float32Array(5 * n * 4), 4); sg.setAttribute('aH', sh);
    homes.forEach((h, i) => { const K = kindOf(h), pad = G.ground && G.ground.pad ? G.ground.pad(h) : 0; at[h.id] = i; M.makeRotationY(h.yaw).setPosition(h.x, pad, h.z); L.set(1, K.lx, 0, 0, 0, 1, 0, 0, 0, K.lz, 1, 0, 0, 0, 0, 1); base[i] = M.multiply(L).clone(); im.setMatrixAt(i, base[i]); A.aW.setXYZ(i, ...K.wall); A.aT.setXYZ(i, ...K.trim); A.aA.setXYZ(i, ...K.acc); A.aO.setXY(i, K.m, 0); const p = v3(K.m * H.CX, H.CTOP, H.CZ).applyMatrix4(base[i]); for (let j = 0; j < 5; j++) sh.setXYZW(i * 5 + j, p.x, p.y, p.z, 0); });
    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 5, specular: 0x0a0a0a, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = swap(s.vertexShader, '#include <common>', '#include <common>\nattribute vec2 aK,aO; attribute vec3 aW,aT,aA; varying float vK,vG;');
      s.vertexShader = swap(s.vertexShader, '#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(normal.x*aO.x,normal.yz);'); s.vertexShader = swap(s.vertexShader, '#include <color_vertex>', 'vColor=color; vK=aK.x; vG=aO.y; if(aK.x>.5&&aK.x<1.5) vColor*=aW*mix(.62,.40,smoothstep(1.2,2.9,position.y)); else if(aK.x>1.5&&aK.x<2.5) vColor*=aT*.8; else if(aK.x>3.5&&aK.x<4.5) vColor*=aA*.7;');
      s.vertexShader = swap(s.vertexShader, '#include <begin_vertex>', 'vec3 transformed=vec3(position.x*aO.x,position.yz);');
      let f = swap(s.fragmentShader, '#include <common>', '#include <common>\nvarying float vK,vG;'); f = swap(f, '#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 geometryNormal=normal;');
      f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.115,.075,.095); if(vK>7.5){ totalEmissiveRadiance+=mix(vec3(.55,.95,1.45),vec3(2.6,1.35,.42),vG); diffuseColor.rgb*=.12; }'); s.fragmentShader = f;
    };
    mat.customProgramCacheKey = () => 'lofifar'; im.material = mat; im.frustumCulled = false; im.receiveShadow = false; group.add(im); const sm = new THREE.Mesh(sg, smokeMat(true)); sm.frustumCulled = false; sm.renderOrder = 4; group.add(sm); sm.visible = false;
    const api = { group, hide(id, on) { const i = at[id]; if (i === undefined) return; hid[id] = !!on; im.setMatrixAt(i, on ? gone : base[i]); im.instanceMatrix.needsUpdate = true; smoke(i, id); }, done(id, on) { const i = at[id]; if (i === undefined) return; on ? lit.add(id) : lit.delete(id); A.aO.setY(i, on ? 1 : 0); A.aO.needsUpdate = true; smoke(i, id); }, dispose() { g.dispose(); mat.dispose(); sg.dispose(); sm.material.dispose(); if (group.parent) group.parent.remove(group); } };
    const smoke = (i, id) => { const k = lit.has(id) && !hid[id] ? 1 : 0; for (let j = 0; j < 5; j++) sh.setW(i * 5 + j, k); sh.needsUpdate = true; sm.visible = lit.size > 0; };
    if (G.S && G.isDone) homes.forEach(h => { if (G.isDone(h.id)) api.done(h.id, true); }); return api;
  };

  /* ---- camp things: bursting up out of the snow ---- */
  const THINGS = { table: { geo: 'table', h: 1.0, r: .62, light: [.10, .74, -.05], power: 1.5 }, table2: { geo: 'table2', h: 1.0, r: .62, light: [-.2, .74, .02], power: 1.5 }, post: { geo: 'post', h: 1.95, r: .4 }, rack: { geo: 'rack', h: 1.35, r: .75 }, canvas: { geo: 'canvas', h: 2.75, r: 1.9, light: [.1, 1.50, 0], power: 4.0 }, cookie: { geo: 'cookie', h: .05, r: .06, small: 1 }, carrot: { geo: 'carrot', h: .06, r: .1, small: 1 }, spark: { small: 1, h: .1, r: .05 } };
  const campK = { wall: lin('#8a6844'), trim: lin('#6f5134'), acc: lin('#a3302c'), acc2: lin('#2f6f6c'), felt: lin('#c08a30') }; let campU = null, campM = null, chunkG = null, sparkG = null;
  G.makeThing = id => {
    const T = THINGS[id]; if (!T) throw new Error('no such thing: ' + id); if (!campM) { campU = uni(campK); campU.uTree.value = 1; campM = makeMat(false, campU); } const g = new THREE.Group(), it = new THREE.Group(); g.add(it); g.userData.id = id;
    if (id === 'spark') {
      if (!sparkG) sparkG = geo('spark'); const m = new THREE.Mesh(sparkG, campM); it.add(m, glows([[0, 0, 0, .34, .95, .42, .10, 0], [0, 0, 0, .12, 1.2, .9, .4, 0]], { value: 1 })); const o = G.hash((spk++) | 0, 3, 7) * 9; g.pose = t => { const s = t + o; it.position.y = .02 * Math.sin(s * 2.3); m.rotation.set(s * 1.1, s * 1.7, 0); m.scale.setScalar(.92 + .16 * Math.sin(s * 5)); }; g.grow = k => { it.scale.setScalar(Math.max(.001, k)); }; g.pose(0); return g;
    }
    const m = new THREE.Mesh(geo(T.geo), campM); m.castShadow = m.receiveShadow = true; it.add(m); const meta = geo(T.geo).userData.meta; if (meta.glows) it.add(glows(meta.glows, { value: 1 })); g.lightAt = T.light; g.lightPower = T.power;
    if (id === 'cookie') { const all = [m]; [1, 2].forEach(i => { const q = new THREE.Mesh(geo('cookiebit' + i), campM); q.castShadow = true; q.visible = false; it.add(q); all.push(q); }); g.bite = n => all.forEach((q, i) => { q.visible = i === n; }); }
    g.pose = t => { if (id === 'canvas') it.rotation.z = .004 * Math.sin(t * 1.3); }; let k1 = 1;
    if (T.small) { g.grow = k => it.scale.setScalar(Math.max(.001, k < 1 ? k * (1 + .5 * Math.sin(k * Math.PI)) : 1)); return g; }
    /* lumps of snow that ride up on it and are thrown off. All of it follows from the one number, so it can be played at any speed */
    const n = 34, r = G.rng(T.h * 1000 | 0), L = []; let lumps = null; for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()); L.push({ x: Math.sin(a) * q * T.r * (id === 'canvas' ? 1.2 : 1), z: Math.cos(a) * q * T.r, y: T.h * (.35 + .65 * r()), s: (.05 + .13 * r() * r()) * (id === 'canvas' ? 1.7 : 1), vx: Math.sin(a) * (.5 + 1.5 * r()), vz: Math.cos(a) * (.5 + 1.5 * r()), vy: 1.2 + 2.4 * r(), t0: .26 + .20 * r(), w: r() * 6 }); }
    const mat = new THREE.Matrix4(), qn = new THREE.Quaternion(), eu = new THREE.Euler();
    g.grow = k => {
      k = clamp(k, 0, 1); k1 = k; if (k === 1 && T.light && g.parent && G.homeLights) { const o = G.homeLights.lent; if (!o || !o.parent || o === g || (T.power > (o.lightPower || 0))) G.homeLights.lend(g); } /* its flame gets the real light, the brightest thing first */ const T1 = k * 1.5, a = clamp(T1 / .34, 0, 1), rise = a < 1 ? a * a * (2.2 - 1.2 * a) : 1 + .20 * Math.exp(-(T1 - .34) * 4.6) * Math.sin((T1 - .34) * 15), sq = a < 1 ? .16 * (1 - a) : .13 * Math.exp(-(T1 - .34) * 4.6) * Math.cos((T1 - .34) * 15); it.position.y = -(T.h + .12) * (1 - rise); it.scale.set(1 - sq * .55, 1 + sq, 1 - sq * .55); it.visible = k > 0; it.rotation.y = .10 * Math.exp(-T1 * 3) * Math.sin(T1 * 11);
      if (k > 0 && k < 1) { if (!lumps) { chunkG = chunkG || geo('lump'); lumps = new THREE.InstancedMesh(chunkG, lumpMat(), n); lumps.castShadow = true; lumps.frustumCulled = false; g.add(lumps); } lumps.visible = true; L.forEach((l, i) => { const f = Math.max(0, T1 - l.t0), top = it.position.y + l.y * (1 + sq); let y = top + l.vy * f - 5.2 * f * f, s = l.s; if (y < .02) { s *= clamp(1 + (y + .02) * 1.6, 0, 1); y = Math.max(y, -.04); } s *= smooth(0, .06, T1) * smooth(1.5, 1.2, T1); mat.compose(v3(l.x + l.vx * f, y, l.z + l.vz * f), qn.setFromEuler(eu.set(l.w + f * 5, l.w * 2, f * 4)), v3(s, s * .85, s)); lumps.setMatrixAt(i, mat); }); lumps.instanceMatrix.needsUpdate = true; } else if (lumps) lumps.visible = false;
    };
    return g;
  };
  let spk = 1, lumpM = null; const lumpMat = () => lumpM || (lumpM = new THREE.MeshPhongMaterial({ color: new THREE.Color(.60 * LOW[0] * 1.3, .68 * LOW[1] * 1.3, .82 * LOW[2] * 1.3), shininess: 14, specular: 0x10151c }));

  /* call once while loading (makeFarHomes does it): puts the two lights in the scene at once. Then, in small steps while the player is still choosing his looks,
     unpacks every shape and has the graphics card take in every shader, so nothing stutters later. L.warmAll() does all that is left of it now.
     Each step draws only things of this file. What was drawn is kept: a shader is thrown away when the last thing using it goes. */
  const kept = [];
  G.initHomes = stage => {
    const S = stage || G.stage, had = G.homeLights, L = makeLights(S.scene); if (had) return L; const T = new THREE.WebGLRenderTarget(16, 16), c = new THREE.PerspectiveCamera(60, 1, .1, 60); c.position.set(0, -498, 12); c.lookAt(0, -498, 0); c.updateMatrixWorld(true);
    const draw = o => { const off = []; S.scene.children.forEach(q => { if (q.visible && !q.isLight && q !== o) { off.push(q); q.visible = false; } }); const cull = []; o.position.y = -500; S.scene.add(o); o.traverse(q => { if (q.frustumCulled) { q.frustumCulled = false; cull.push(q); } }); const r = S.r, t = r.getRenderTarget(); r.setRenderTarget(T); r.render(S.scene, c); r.setRenderTarget(t); S.scene.remove(o); cull.forEach(q => { q.frustumCulled = true; }); off.forEach(q => { q.visible = true; }); };
    const thing = k => () => { const t = G.makeThing(k); t.grow(.4); draw(t); }, make = (f, v) => { let s = 1; while (kindOf({ seed: s })[f] !== v) s++; const h = G.makeHome({ id: -1, x: 0, z: 0, yaw: 0, seed: s, carrot: true }); kept.push(h); return h; };
    const steps = [thing('spark'), ...[0, 1, 2].map(v => () => { const h = make('v', v); h.setDone(true, true); draw(h.group); }), ...['room', 'bed', 'chair', 'panes', 'cookie1', 'cookie2', 'cookie3'].map(k => () => geo(k)), ...[0, 1].map(v => () => { const h = make('room', v); h.inside(true); draw(h.group); h.inside(false); }), ...['table', 'table2', 'post', 'rack', 'canvas', 'cookie', 'carrot'].map(thing)];
    const step = () => { const f = steps.shift(); if (f) f(); if (!steps.length) T.dispose(); }, next = () => { if (!steps.length) return; if (!L.user) step(); setTimeout(next, 50); }; setTimeout(next, 250);
    L.warmAll = () => { const t = performance.now(); while (steps.length) step(); return performance.now() - t; }; return L;
  };
  H.kindOf = kindOf; H.makeMat = makeMat; H.far = farGeo;
})();
