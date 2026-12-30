(function () {
  const T = TRACK, M = T.M, UP = [0, 1, 0], add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
  function square(s) { const f = T.frame(s), R = T.norm(T.cross(f.T, UP)), F = T.norm([f.T[0], 0, f.T[2]]); return (a, t, h) => add(add(add(f.p, F, a), R, t), UP, h); }
  const material = () => new THREE.ShaderMaterial({ uniforms: CITY.shared, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 at; attribute vec4 info; attribute vec3 nor; varying vec3 w,n; varying vec2 u; varying vec4 k; void main(){ w=position; n=nor; u=at; k=info; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: CITY.HAZE + `varying vec3 w,n; varying vec2 u; varying vec4 k; float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      void main(){ float r=k.y; vec3 c; vec3 neon=r<.33?vec3(1.,.22,.55):r<.66?vec3(.2,.9,1.):vec3(1.,.6,.2); float near=1.-smoothstep(160.,600.,length(w-uCam));
        neon*=uLit*(1.-uDay); if(k.x<.5){ vec3 base=mix(mix(vec3(.15,.12,.23),vec3(.24,.19,.31),r),vec3(.84,.85,.88),uDay); base=zWall(base,r); c=base*(.6+.5*max(0.,n.y))+uSunCol*vec3(.75,.6,.8)*max(0.,dot(n,normalize(uSunDir+vec3(0.,.23,0.))))*.4; c=zFar(base,c,n);
          if(abs(n.y)<.5){ vec2 q=vec2(u.x/2.2,u.y/3.4), id=floor(q), f=fract(q); float band=hash(vec2(floor(id.y/5.),floor(r*577.))), lit=step(.62-.3*band,hash(id+floor(r*991.)))*step(.14,f.x)*step(f.x,.86)*step(.22,f.y)*step(f.y,.8);
            vec3 warm=mix(vec3(1.,.72,.38),vec3(.45,.85,1.),step(.7,hash(id.yy+r*31.))); float pane=1.-.45*step(.47,f.x)*step(f.x,.53)-.3*step(f.y,.42); c*=.82+.18*step(.06,f.x)*step(.05,f.y); c=mix(c,skyAt(reflect(normalize(w-uCam),n))*vec3(.55,.72,.85),uDay*.7*step(.12,f.x)*step(.2,f.y)*step(f.y,.84)*near); c+=warm*uLit*(1.-uDay)*mix(.12,lit*(.3+.6*hash(id*1.7))*pane,near); c=zWin(c,step(.12,f.x)*step(.2,f.y)*step(f.y,.84),near,hash(id+4.));
            c*=1.-.4*smoothstep(k.w*.5-1.2,k.w*.5-.9,abs(u.x)); c+=neon*(1.-smoothstep(0.,.8,abs(k.z-1.5-u.y))); } }
        else if(k.x<1.5){ float seam=step(.03,fract(u.x/3.))*step(.04,fract(u.y/2.4)); c=vec3(.17,.15,.22)*(.7+.3*seam)*(.85+.3*hash(floor(vec2(u.x*3.,u.y*.7)))); c+=vec3(1.,.72,.42)*.5*exp(-abs(fract(u.x/9.)-.5)*9.)*.8; }
        else if(k.x<2.5){ float l=step(.42,fract(u.x/9.))*step(fract(u.x/9.),.58); c=mix(vec3(.12,.1,.17),vec3(1.,.86,.66)*1.15,l*step(abs(u.y),.9)); c+=vec3(1.,.75,.45)*.28*exp(-abs(u.y)*.35); c=zHall(c); }
        else { vec2 q=vec2(u.x/6.,u.y/4.6), id=floor(q), f=fract(q); float a=hash(id+.37), open=step(.2,a); vec3 shop=a<.4?vec3(1.,.36,.5):a<.6?vec3(.4,.85,1.):a<.8?vec3(1.,.74,.4):vec3(.66,1.,.62);
          float pane=step(.05,f.x)*step(f.x,.95)*step(.09,f.y)*step(f.y,.72), bars=step(.03,abs(fract(f.x*3.)-.5))*1., shelf=step(.12,fract(f.y*7.)), item=hash(floor(vec2(u.x*3.6,f.y*7.))+id*7.), tall=step(fract(f.y*7.),.25+.7*item);
          vec3 inside=shop*(.22+.5*smoothstep(.0,.72,f.y))*(.55+.45*shelf)+mix(shop,vec3(1.,.9,.75),.5)*tall*shelf*step(.35,item)*(.12+.3*item)*step(f.y,.6);
          float slat=.75+.25*step(.3,fract(u.y*3.)); vec3 shutter=vec3(.16,.15,.2)*slat; c=vec3(.09,.075,.125); c=mix(c,open>.5?inside*(.7+.3*bars):shutter,pane);
          float board=step(.08,f.x)*step(f.x,.92)*step(.77,f.y)*step(f.y,.94), glyph=step(.3,hash(floor(vec2(u.x*3.4,u.y*4.2))))*step(.8,f.y)*step(f.y,.91)*step(.16,f.x)*step(f.x,.16+.7*fract(a*9.7)+.1); c=mix(c,shop*.16+shop*1.15*glyph,board*open); c+=shop*.1*open*(1.-smoothstep(0.,.25,abs(f.y-.85))); c=zHall(c); }
        gl_FragColor=vec4(haze(c,w),1.); }` });
  function maker() {
    const pos = [], nor = [], at = [], info = [], idx = [];
    function face(p, n, uv, kind, r, top, wide) { const k = pos.length / 3; p.forEach((q, i) => { pos.push(...q); nor.push(...n); at.push(...uv[i]); info.push(kind, r, top, wide); }); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    function box(P, a, b, lo, hi, h0, h1, r, top, kinds) {
      const mid = (lo + hi) / 2, half = (a + b) / 2, dir = (p, q) => T.norm(add(q, p, -1)), F = dir(P(a, mid, h0), P(b, mid, h0)), R = dir(P(half, lo, h0), P(half, hi, h0)), U = dir(P(half, mid, h0), P(half, mid, h1)), neg = v => v.map(x => -x), W = hi - lo, L = b - a, cx = kinds.cx === undefined ? mid : kinds.cx, cw = kinds.cw || W;
      for (const [s, n] of [[a, neg(F)], [b, F]]) face([P(s, lo, h0), P(s, hi, h0), P(s, hi, h1), P(s, lo, h1)], n, [[lo - cx, h0], [hi - cx, h0], [hi - cx, h1], [lo - cx, h1]], kinds.front || 0, r, top, cw);
      for (const [t, n, k] of [[lo, neg(R), kinds.left || 0], [hi, R, kinds.right || 0]]) face([P(a, t, h0), P(b, t, h0), P(b, t, h1), P(a, t, h1)], n, [[-L / 2, h0], [L / 2, h0], [L / 2, h1], [-L / 2, h1]], k, r, top, L);
      face([P(a, lo, h1), P(b, lo, h1), P(b, hi, h1), P(a, hi, h1)], U, [[0, 0], [L, 0], [L, W], [0, W]], kinds.top || 0, r, top, W);
      face([P(a, lo, h0), P(b, lo, h0), P(b, hi, h0), P(a, hi, h0)], neg(U), [[0, -W / 2], [L, -W / 2], [L, W / 2], [0, W / 2]], kinds.under || 0, r, top, W);
    }
    const mesh = scene => { const g = new THREE.BufferGeometry(); [['position', pos, 3], ['nor', nor, 3], ['at', at, 2], ['info', info, 4]].forEach(([n, a, k]) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k))); g.setIndex(idx); const m = new THREE.Mesh(g, material()); m.frustumCulled = false; scene.add(m); };
    return { box, mesh };
  }
  const ADS = [['AIR', 'from 4.99 an hour', '#3fe0d0', '#07222c'], ['SLEEP IS UNPAID', 'Vantor Freight is hiring', '#ffb050', '#2a0f14'], ['YOUR DEBT MISSES YOU', 'come home to Halcyon Bank', '#ff5a86', '#200a24'], ['REPORT A NEIGHBOUR', 'win a week of clean water', '#e8e4ff', '#5a1024'], ['SMILE', 'the cameras pay for it', '#ffe14a', '#1a1030'],
    ['RENT A WINDOW', 'real sun, by the minute', '#ffc27a', '#40142e'], ['DROPPED CARGO IS STOLEN CARGO', 'Vantor Freight', '#ff6a4a', '#170d1e'], ['BORN OWING?', 'ask about your children’s rates', '#7df3ff', '#141040'], ['THE GROUND IS A MYTH', 'live higher with Ascend Homes', '#c7ff6a', '#0d2020']];
  function advert([big, small, ink, back]) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 1024, 512); g.addColorStop(0, back); g.addColorStop(1, '#05030a'); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; const words = big.split(' '), lines = []; let size = 220; const font = s => x.font = `800 ${s}px "Segoe UI",system-ui,sans-serif`;
    const wrap = () => { font(size); lines.length = 0; let l = ''; for (const w of words) { const n = l ? l + ' ' + w : w; if (l && x.measureText(n).width > 940) { lines.push(l); l = w; } else l = n; } lines.push(l); return lines.length * size * 1.02 > 350 || lines.some(q => x.measureText(q).width > 950); }; while (wrap()) size -= 8;
    lines.forEach((l, i) => x.fillText(l, 512, 205 + (i - (lines.length - 1) / 2) * size * 1.02)); x.globalAlpha = .85; x.font = '500 50px "Segoe UI",system-ui,sans-serif'; x.fillText(small, 512, 440); x.globalAlpha = .16; x.fillStyle = '#000'; for (let y = 0; y < 512; y += 6) x.fillRect(0, y, 1024, 2);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 12; return t;
  }
  function build(scene, hazy) {
    const m = maker(), roadP = T.point, DEEP = -330;
    for (const b of T.blocks) {
      if (b.rail) { if (b.at) { if (b.h1 > 1) continue; for (let s = b.a; s < b.b - .1; s += 6) { const e = Math.min(b.b, s + 6); m.box((a, t, h) => roadP(a, b.at(a) + t, h), s, e, -.25, .25, b.h0, b.h1, .5, 99, { front: 1, left: 1, right: 1, top: 1, under: 1 }); } } else m.box(roadP, b.a, b.b, b.lo, b.hi, b.h0, b.fence ? .8 : b.h1, .5, 99, { front: 1, left: 1, right: 1, top: 1, under: 1 }); continue; }
      if (b.kiosk) continue; const B = b.building; m.box(roadP, b.a, b.b, b.lo, b.hi, b.h0 <= B.low ? DEEP : b.h0, b.h1, .62, B.top, { left: b.lo > B.lo + .1 ? 3 : 0, right: b.hi < B.hi - .1 ? 3 : 0, under: 2, cx: (B.lo + B.hi) / 2, cw: B.hi - B.lo });
    }
    m.mesh(scene);
    const N = 2600, seed = [], end = []; for (let i = 0; i < N; i++) { const s = [Math.random(), Math.random(), Math.random()]; seed.push(...s, ...s); end.push(0, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(seed, 3)); g.setAttribute('end', new THREE.Float32BufferAttribute(end, 1));
    const rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: CITY.shared, vertexShader: 'attribute float end; uniform vec3 uCam,uDrop; uniform float uTime; varying float a; void main(){ vec3 box=vec3(70.,46.,70.); vec3 p=mod(position*box+vec3(uTime*4.,-uTime*52.,0.)-uCam,box)-box*.5; a=1.-end; p-=end*uDrop; gl_Position=projectionMatrix*viewMatrix*vec4(p+uCam,1.); }',
      fragmentShader: 'uniform float uRain; varying float a; void main(){ gl_FragColor=vec4(.72,.82,1.,uRain*(.12+.3*a)); }' })); rain.frustumCulled = false; rain.renderOrder = 2; scene.add(rain); PLACES.rain = rain;
  }
  const claimed = () => [];
  globalThis.PLACES = { build, claimed, square, ADS, advert };
})();
