/* The land: snow you can press prints into, sky, falling snow, the crack, the black water, the ridge, lights far off, and the billion homes from above the cloud.
   How it works: the shape of the ground is one piece of text (SHAPE) turned into both a graphics program and a JS function, so G.ground.h and the picture agree.
   The graphics card keeps five squares of ground round the player (24 m to 12 km wide), each as two pictures: height (A) and shading (N). They scroll: moving only
   redraws the thin strip that came into view, and never more than one picture is drawn in a frame. Prints and the trail are lists, stamped again whenever their strip comes back.
   Colour: snow is worked out as one number, dark to light, and looked up on the blue run of LOOK.PALETTE, so the checkering only ever mixes neighbouring blues. */
(function () {
  'use strict';
  const M = G.MAP, FLAT = 9, EAVES = 2.9, PI = Math.PI, clamp = G.clamp, lerp = G.lerp, ss = G.ss, f = v => { const s = String(+(+v).toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };

  /* ================================================================ the shape of the ground */
  const W = M.water, K = M.crack, R = M.ridge, WL = -1.6, homes = G.homes, buried = homes.filter(h => h.buried), first = homes[0]; // WL: height of the black water
  const SHAPE = `
  float mIce=0.; float mCrack=0.; float mWater=0.; float gSd=99.;
  float ss(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
  float band(float l,float c){ return 1.-ss(l*.30,l*.62,c); }
  float cr(float v,float e){ v=2.*v-1.; return 1.+e-sqrt(v*v+e*e); } // 1 along a crest, rounded over a width e so the net can follow it
  float shore(float x,float z){
    float dx=abs(x-(${f((W.x0 + W.x1) / 2)}))-${f((W.x1 - W.x0) / 2)}; float dz=abs(z-(${f((W.z0 + W.z1) / 2)}))-${f((W.z1 - W.z0) / 2)};
    float ox=max(dx,0.); float oz=max(dz,0.); float d=sqrt(ox*ox+oz*oz)+min(max(dx,dz),0.); if(d>80.||d<-24.) return d;
    return d+(n2(x*.040+11.,z*.040)-.5)*17.+(n2(x*.19,z*.19+7.)-.5)*3.6; }
  float crackMid(float x){ return ${f(K.z)}+(n2(x*.035,5.3)-.5)*9.+(n2(x*.23,8.7)-.5)*1.5; }
  float base(float x,float z){
    float a=x*.94+z*.34; float b=z*.94-x*.34; float r=sqrt(x*x+z*z);
    float h=(n2(a*.018+3.,b*.034)-.5)*4.4*ss(9.,70.,r)+(n2(a*.0035+9.,b*.008)-.5)*26.*ss(120.,900.,r);
    { float dx=x-(${f(first.x)}); float dz=z-(${f(first.z)}); h+=3.6*exp(-(dx*dx+dz*dz)/4200.); }
    gSd=shore(x,z);
    if(abs(z-(${f(R.z)}))<150.&&abs(x)<${f(R.x1)}){
      float zc=${f(R.z)}+(n2(x*.0065,3.)-.5)*56.+(n2(x*.031,31.)-.5)*13.; float dz=z-zc; float q=1.-abs(dz)/(dz>0.?${f(R.thick * 1.3)}:${f(R.thick * 1.1)});
      if(q>0.){ float hi=${f(R.high)}*(.70+.55*n2(x*.0105,7.))*ss(${f(R.x1)},${f(R.x1 * .7)},abs(x)); float sp=1.-abs(2.*n2(x*.034+(z*.010),z*.011+4.)-1.);
        h+=hi*(pow(q,1.55)+(sp-.5)*q*(1.-q)*1.15+(n2(x*.09,z*.09)-.5)*.16*q)*ss(-3.,13.,gSd); } }
    float sh=ss(46.,7.,gSd); h=mix(h,${f(WL + .24)},sh);
    return h; }
  // the hard drift up to the eaves of a buried house: hx,hz house, c,s its turn, p its pad height
  float bank(float x,float z,float h,float hx,float hz,float c,float s,float p){
    float dx=x-hx; float dz=z-hz; if(dx*dx+dz*dz>1500.) return h; float lx=dx*c-dz*s; float lz=dz*c+dx*s; float al=abs(lx);
    h=mix(h,p,ss(-6.,2.,lz)*ss(32.,19.,lz)*ss(16.,8.,al));
    if(al<3.5&&abs(lz)<3.) return p;
    float t=clamp(1.-(lz-3.1)/16.,0.,1.); float wd=4.4+(1.-t)*2.6; float side=lz<3.1?ss(-3.4,3.1,lz):1.;
    return h+${f(EAVES)}*t*ss(wd+5.,wd,al)*side+(n2(lx*.5+hx,lz*.9)-.5)*.10*ss(0.,.3,t)*ss(1.,.8,t); }
  float land(float x,float z,float c){
    mIce=0.; mCrack=0.; mWater=0.;
    float a=x*.94+z*.34; float b=z*.94-x*.34; float r=sqrt(x*x+z*z); float h=base(x,z); float sd=gSd;
    float far=ss(4.,24.,r); float pat=.22+.98*ss(.34,.66,n2(a*.011+50.,b*.021+5.)); float d=0.;
    // slicks of old dark ice, blown clean
    float pan=ss(.655,.70,n2(a*.0085+70.,b*.019+20.)+(n2(a*.05,b*.13)-.5)*.10)*ss(60.,110.,r);
    { float ox=x-10.; float oz=z+100.; float u=(ox*.94+oz*.34)/36.; float v=(oz*.94-ox*.34)/9.; pan=max(pan,ss(1.12,.86,u*u+v*v+(n2(a*.05,b*.13)-.5)*.9)); }
    if(abs(z-(${f(R.z)}))<130.) pan=pan*ss(90.,130.,abs(z-(${f(R.z)})));
    // long drifts with a sharp crest, lying along the wind
    { float w=n2(a*.03+40.,b*.03)*2.; float q=cr(n2(a*.017+8.,b*.050+w*.55),.06); d+=pow(q,3.2)*1.7*ss(.40,.70,n2(a*.0065+31.,b*.012+77.))*band(20.,c)*ss(18.,55.,r); }
    // carved ridges: plated like planed wood
    if(c<5.){ float w=n2(a*.11+40.,b*.11)*2.2; float q=cr(n2(a*.085+8.,b*.30+w*.5),.13); float k=pow(q,2.4); float st=k*3.2; float e=st-floor(st); float pl=(floor(st)+ss(.10,1.,e))/3.2;
      d+=mix(k,pl,.36*band(1.6,c))*mix(.14,.46*pat,far)*band(3.6,c);
      if(c<.6){ float q2=1.-abs(2.*n2(a*.34+80.,b*1.15+w)-1.); d+=q2*q2*mix(.05,.12*pat,far)*band(.9,c); }
      if(c<.3) d+=(n2(a*.9,b*2.6)-.5)*.035*band(.4,c); }
    d=d*(1.-pan*.94)-pan*.12; mIce=pan;
    float shelf=ss(15.,5.,sd); d=d*(1.-shelf*.9); mIce=max(mIce,ss(7.5,6.,sd+(n2(x*.33,z*.33)-.5)*5.));
    // snow gathered behind a rock or a dead tree: one place at most in each 56 m square
    { float gx=floor(x/56.); float gz=floor(z/56.); float v=lat(gx,gz);
      if(v>.70){ float ox=(gx+.32+.36*lat(gx+31.,gz+7.))*56.; float oz=(gz+.32+.36*lat(gx+3.,gz+57.))*56.;
        if(thingOk(ox,oz)>.5){ float s=.30+1.15*lat(gx+9.,gz+23.)*lat(gx+77.,gz+3.); float dx=x-ox; float dz=z-oz; float u=dx*.94+dz*.34; float w=dz*.94-dx*.34; u=u/(u>0.?s*5.5:s*1.7); w=w/(s*1.7); float q=u*u+w*w; if(q<6.) h+=s*.55*exp(-q*1.3)*(1.-pan*.7); } } }
    h=padAt(x,z,h+d);
    BANKS
    // the crack in the ice
    if(abs(z-(${f(K.z)}))<14.&&x>${f(K.x0 - 1)}&&x<${f(K.x1 + 1)}){ float e=ss(${f(K.x0)},${f(K.x0 + 20)},x)*ss(${f(K.x1)},${f(K.x1 - 20)},x); float hf=${f(K.wide / 2)}*(.84+.36*n2(x*.11,2.5))*mix(.7,1.,e); float cd=abs(z-crackMid(x)); 
      float p=ss(hf+.25,hf-.70,cd+(n2(x*1.3,z*1.3)-.5)*.22); h+=.24*exp(-(cd-hf-.55)*(cd-hf-.55)/.30)*e*(1.-p); h-=p*e*(${f(K.deep)}+.30*ss(hf-.9,0.,cd)-(n2(x*.4,z*.7)-.5)*.35); mCrack=p*e; }
    // open water, with a broken lip of ice
    if(sd<3.){ mWater=ss(c*.5+.03,-c*.5-.03,sd+(n2(x*.8,z*.8)-.5)*1.1); h=mix(h,${f(WL)},mWater); mIce=mIce*(1.-mWater); }
    return h; }
  `;
  // the 256 x 256 random numbers both sides read
  const VAL = new Uint8Array(65536), V01 = new Float32Array(65536); { const r = G.rng(4711); for (let i = 0; i < 65536; i++) { VAL[i] = Math.floor(r() * 256); V01[i] = VAL[i] / 255; } }
  // flat pads round the homes, sorted into 24 m squares, eight to a square
  const PC = 24, PS = 8, pads = new Map(); let px0 = 1e9, pz0 = 1e9, px1 = -1e9, pz1 = -1e9;
  homes.forEach(h => { px0 = Math.min(px0, h.x); px1 = Math.max(px1, h.x); pz0 = Math.min(pz0, h.z); pz1 = Math.max(pz1, h.z); });
  px0 = Math.floor(px0 / PC) - 2; pz0 = Math.floor(pz0 / PC) - 2; const PW = Math.ceil(px1 / PC) + 3 - px0, PH = Math.ceil(pz1 / PC) + 3 - pz0, PAD = new Float32Array(PW * PS * PH * 4);
  const n2 = (x, y) => { const xf = Math.floor(x), yf = Math.floor(y); x -= xf; y -= yf; const X = xf & 255, Y = (yf & 255) << 8, X1 = xf + 1 & 255, Y1 = (yf + 1 & 255) << 8, u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), p = V01[X + Y], q = V01[X1 + Y], r = V01[X + Y1], t = V01[X1 + Y1]; return p + (q - p) * u + ((r + (t - r) * u) - (p + (q - p) * u)) * v; };
  const lat = (i, j) => V01[(i & 255) + ((j & 255) << 8)], cellAt = (x, z) => { const i = Math.floor(x / PC) - px0, j = Math.floor(z / PC) - pz0; return i < 0 || j < 0 || i >= PW || j >= PH ? -1 : (j * PW + i) * PS * 4; };
  const padAt = (x, z, h) => { const o = cellAt(x, z); if (o < 0) return h; for (let k = o; k < o + PS * 4 && PAD[k + 3] > 0; k += 4) { const dx = x - PAD[k], dz = z - PAD[k + 1], d = Math.sqrt(dx * dx + dz * dz); if (d < PAD[k + 3] + FLAT) h = lerp(PAD[k + 2], h, ss(FLAT, PAD[k + 3] + FLAT, d)); } return h; };
  const okAt = shore => (x, z) => { const o = cellAt(x, z); return x * x + z * z <= 2300 || o >= 0 && PAD[o + 3] > 0 || Math.abs(z - K.z) < 19 && x > K.x0 - 8 && x < K.x1 + 8 || Math.abs(x) < 7 && z < -40 && z > -320 || shore(x, z) < 12 ? 0 : 1; };
  const toJS = src => { const s = src.replace(/\/\/.*$/gm, '').replace(/float (\w+)\(([^)]*)\)\s*\{/g, (m, n, a) => 'function ' + n + '(' + a.replace(/float /g, '') + '){').replace(/\bfloat\b/g, 'let'); return new Function('n2', 'lat', 'padAt', 'okAt', `const abs=Math.abs,floor=Math.floor,min=Math.min,max=Math.max,pow=Math.pow,sqrt=Math.sqrt,exp=Math.exp,clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t; const thingOk=okAt((x,z)=>shore(x,z));\n${s}\nreturn {land,base,shore,crackMid,thingOk,mask:i=>i===0?mIce:i===1?mCrack:mWater};`)(n2, lat, padAt, okAt); };
  const B0 = toJS(SHAPE.replace('BANKS', ''));
  homes.forEach(h => { let nn = 1e9; for (const q of homes) if (q !== h) nn = Math.min(nn, Math.hypot(q.x - h.x, q.z - h.z)); h._r = clamp(nn - FLAT * 2, 2.5, 22); h._pad = Math.fround(B0.base(h.x, h.z) + .12); pads.set(h.id, h._pad); });
  { const cnt = new Uint8Array(PW * PH); homes.forEach(h => { const rr = h._r + FLAT; for (let j = Math.floor((h.z - rr) / PC); j <= Math.floor((h.z + rr) / PC); j++) for (let i = Math.floor((h.x - rr) / PC); i <= Math.floor((h.x + rr) / PC); i++) { const c = (j - pz0) * PW + i - px0; if (cnt[c] >= PS) { console.warn('land: too many homes in one square'); continue; } PAD.set([h.x, h.z, h._pad, h._r], (c * PS + cnt[c]++) * 4); } }); }
  const SRC = SHAPE.replace('BANKS', buried.map(h => `h=bank(x,z,h,${f(h.x)},${f(h.z)},${f(Math.cos(h.yaw))},${f(Math.sin(h.yaw))},${f(h._pad)});`).join('\n')), JS = toJS(SRC);
  // rocks and dead trees: same rule as in SHAPE, one per 56 m square at most
  const things = new Map(), thingIn = (gx, gz) => { const k = gx * 70001 + gz; let t = things.get(k); if (t !== undefined) return t; t = null; if (lat(gx, gz) > .70) { const x = (gx + .32 + .36 * lat(gx + 31, gz + 7)) * 56, z = (gz + .32 + .36 * lat(gx + 3, gz + 57)) * 56, s = .30 + 1.15 * lat(gx + 9, gz + 23) * lat(gx + 77, gz + 3); if (JS.thingOk(x, z)) t = { x, z, s, tree: lat(gx + 5, gz + 91) > .62, yaw: lat(gx + 1, gz + 17) * 6.28, kind: lat(gx + 41, gz + 13) > .5 ? 1 : 0, y: JS.land(x, z, .02) }; } things.set(k, t); return t; };
  let lx = 1e9, lz = 0, lh = 0, lk = 'snow';
  const probe = (x, z) => { if (x === lx && z === lz) return; const t = thingIn(Math.floor(x / 56), Math.floor(z / 56)); lx = x; lz = z; lh = JS.land(x, z, .02); lk = JS.mask(2) > .5 ? 'water' : JS.mask(0) > .5 ? 'ice' : 'snow'; if (t && !t.tree) { const d = Math.hypot(x - t.x, z - t.z) / (t.s * .95); if (d < 1) { const y = t.y + t.s * .62 * Math.sqrt(1 - d * d) - t.s * .12; if (y > lh) { lh = y; lk = 'rock'; } } } };
  G.ground = { h: (x, z) => { probe(x, z); return lh; }, kind: (x, z) => { probe(x, z); return lk; }, pad: h => { const p = pads.get(typeof h === 'object' ? h.id : h); return p === undefined ? JS.land(h.x, h.z, .02) : p; } };

  const GLN = `precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tV; uniform sampler2D tP;
    float lat(float i,float j){ return texelFetch(tV,ivec2(int(i)&255,int(j)&255),0).r; }
    float n2(float x,float y){ float xf=floor(x),yf=floor(y); x-=xf; y-=yf; int X=int(xf)&255,Y=int(yf)&255,X1=(X+1)&255,Y1=(Y+1)&255; float u=x*x*x*(x*(x*6.-15.)+10.),v=y*y*y*(y*(y*6.-15.)+10.);
      float p=texelFetch(tV,ivec2(X,Y),0).r,q=texelFetch(tV,ivec2(X1,Y),0).r,r=texelFetch(tV,ivec2(X,Y1),0).r,s=texelFetch(tV,ivec2(X1,Y1),0).r; return mix(mix(p,q,u),mix(r,s,u),v); }
    ivec2 padCell(float x,float z){ ivec2 g=ivec2(floor(vec2(x,z)/${f(PC)}))-ivec2(${px0},${pz0}); return any(lessThan(g,ivec2(0)))||g.x>=${PW}||g.y>=${PH}?ivec2(-1):g; }
    float padAt(float x,float z,float h){ ivec2 g=padCell(x,z); if(g.x<0) return h; for(int k=0;k<${PS};k++){ vec4 p=texelFetch(tP,ivec2(g.x*${PS}+k,g.y),0); if(p.w<=0.) break; float t=clamp((length(vec2(x,z)-p.xy)-${f(FLAT)})/p.w,0.,1.); h=mix(p.z,h,t*t*(3.-2.*t)); } return h; }
    float shore(float x,float z);
    float thingOk(float x,float z){ if(x*x+z*z<=2300.) return 0.; ivec2 g=padCell(x,z); if(g.x>=0&&texelFetch(tP,ivec2(g.x*${PS},g.y),0).w>0.) return 0.; if(abs(z-(${f(K.z)}))<19.&&x>${f(K.x0 - 8)}&&x<${f(K.x1 + 8)}) return 0.; if(abs(x)<7.&&z<-40.&&z>-320.) return 0.; return shore(x,z)<12.?0.:1.; }
  ` + SRC;

  /* ================================================================ colours: what to draw so the finisher shows exactly this palette colour */
  const before = hex => { let k = [1, 3, 5].map(i => { const y = parseInt(hex.substr(i, 2), 16) / 255; let a = 0, b = 1; for (let n = 0; n < 24; n++) { const m = (a + b) / 2; m + (m * m * (3 - 2 * m) - m) * .45 < y ? a = m : b = m; } return a; }); const l = k[0] * .3 + k[1] * .59 + k[2] * .11; return k.map(v => { const y = Math.pow(Math.max(0, (v - l) / 1.09 + l), 1 / .4545), q = 1 - .72 * y; return (-q + Math.sqrt(q * q + .4 * y)) / .2; }); };
  const C = (hex, m) => 'vec3(' + before(hex).map(v => f(v * (m || 1))).join(',') + ')';
  const BLUES = '#04050b #080b18 #0d1226 #141b36 #1d274a #293761 #3a4b79 #526795 #7288ae #98adc6 #c3d1dc #eef4f1'.split(' '), WARM = '#38426a #4c4b55 #785435 #a37a4c #b88a5e #dcbf95 #ffe08f #fff6d6'.split(' '), ICE = '#04050b #080b18 #0d1226 #171c30 #222e54 #313f6c #45588a #5f7aa6 #98adc6 #eef4f1'.split(' ');

  /* ================================================================ */
  G.makeLand = stage => {
    const S = stage || G.stage, PHONE = !!S.phone, r = S.r, scene = S.scene, U = S.U, T0 = performance.now(), L = G.land = { times: {} };
    const tex = (d, w, h, fmt, ty) => { const t = new THREE.DataTexture(d, w, h, fmt, ty); t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    const tV = { value: tex(VAL, 256, 256, THREE.RedFormat, THREE.UnsignedByteType) }, tP = { value: tex(PAD, PW * PS, PH, THREE.RGBAFormat, THREE.FloatType) };
    // the runs of colour: row 0 snow, row 1 lamplight on snow, row 2 ice and water
    const ramp = new Float32Array(128 * 3 * 4); [BLUES, WARM, ICE].forEach((list, j) => { const c = list.map(before); for (let i = 0; i < 128; i++) { const t = i / 127 * (c.length - 1), a = Math.min(c.length - 2, t | 0); for (let k = 0; k < 3; k++) ramp[(j * 128 + i) * 4 + k] = lerp(c[a][k], c[a + 1][k], t - a); ramp[(j * 128 + i) * 4 + 3] = 1; } });
    const tR = { value: tex(ramp, 128, 3, THREE.RGBAFormat, THREE.FloatType) };
    S.shadowAt({ x: 0, y: 0, z: 0 }, 9); const MD = S.moon.position.clone().sub(S.moon.target.position).normalize(), ml = Math.hypot(MD.x, MD.z), mt = MD.y / ml; // where the moon is: taken from the stage
    const NL = 4, X = { tV, tR, uEye: { value: new THREE.Vector3() }, uClear: { value: 0 }, uHigh: { value: 0 }, uDip: { value: 0 }, uMurk: { value: 0 }, uFar: { value: 300 }, uFog: { value: .0024 }, uVel: { value: new THREE.Vector3() }, uCloud: { value: G.N.ride.cloud }, uShow: { value: 0 }, uEnd: { value: 70000 }, uMoonD: { value: MD }, uRes: { value: S.fin.mat.uniforms.res.value },
      uLv: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4()) }, uOn: { value: [0, 0, 0, 0, 0] }, uLit: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, uLitG: { value: Array(NL).fill(0) } };
    const all = Object.assign({}, U, X), V3 = THREE.Vector3;

    /* ---------------------------------------------------------------- the five scrolling squares. A: height in two parts (whole quarter metres + the rest), prints, trail. N: slope x, slope z, moonlight, what it is (crack, snow, ice, water) */
    const LV = [24, 96, 384, 1536, 12288].map((size, i) => { const n = PHONE ? 640 : 1024;
      const rt = (type, mip) => { const t = new THREE.WebGLRenderTarget(n, n, { type, format: THREE.RGBAFormat, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }); t.texture.anisotropy = mip ? (PHONE ? 4 : 8) : 1; t.scissorTest = true; return t; };
      return { i, n, size, c: size / n, org: [0, 0], pub: [0, 0], on: 0, fill: 2, row: 0, dirty: [], age: 0, todo: null, A: rt(THREE.HalfFloatType, false), N: rt(THREE.UnsignedByteType, true) }; });
    const pcam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), psc = new THREE.Scene(); quad.frustumCulled = false; psc.add(quad); psc.autoUpdate = false;
    const PU = () => ({ tV, tP, tH: { value: null }, tC: { value: null }, uO: { value: new THREE.Vector2() }, uN: { value: 1 }, uC: { value: 1 }, uCC: { value: new THREE.Vector4() }, uMoonD: X.uMoonD });
    const AT = `uniform vec2 uO; uniform float uN,uC; ivec2 pm(ivec2 a){ int n=int(uN); a=a%n; return a+n*ivec2(lessThan(a,ivec2(0))); } vec2 at(){ ivec2 q=ivec2(gl_FragCoord.xy); ivec2 o=ivec2(uO); return vec2(o+pm(q-o))*uC; }`;
    // height with the prints and the trail pressed in. a.b = print: 1 - distance/2.2, above 1 for deeper things; a.a = trail: 1 in the middle, 0 at the edge
    const HOF = `float hOf(vec4 a){ float p=a.b,t=a.a; float e=(p-.41)/.10,q=(t-.27)/.11; return a.r+a.g-.080*smoothstep(.52,.68,p)-.080*smoothstep(1.05,1.6,p)+.030*exp(-e*e)-.030*smoothstep(.42,.74,t)+.034*exp(-q*q)*(1.-smoothstep(.45,.6,p)); }`;
    const pass = (u, frag) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: frag, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const mA = pass(PU(), `${GLN} ${AT} void main(){ vec2 p=at(); float h=land(p.x,p.y,uC),q=floor(h*4.)*.25; gl_FragColor=vec4(q,h-q,0.,0.); }`);
    // slope, hollows and moon shade. The shade looks towards the moon in this square, then further off in the next coarser one
    const mN = far => pass(PU(), `${GLN} ${AT} ${HOF} uniform vec3 uMoonD; uniform sampler2D tH,tC; uniform vec4 uCC; float H(ivec2 q){ return hOf(texelFetch(tH,pm(q),0)); }
      void main(){ ivec2 q=ivec2(gl_FragCoord.xy); vec2 p=at(); vec4 me=texelFetch(tH,q,0); float h=hOf(me); land(p.x,p.y,uC); float hard=max(mIce,mWater);
        vec2 g=vec2(H(q+ivec2(1,0))-H(q-ivec2(1,0)),H(q+ivec2(0,1))-H(q-ivec2(0,1)))/(2.*uC)*(1.-.7*hard); vec3 n=normalize(vec3(-g.x,1.,-g.y));
        float b=0.; for(int i=0;i<8;i++){ float t=float(i)*.7854; vec2 e=vec2(cos(t),sin(t)); b+=H(q+ivec2(floor(e*3.+.5)))+H(q+ivec2(floor(e*6.5+.5))); } float cav=clamp((h-b/16.)*7.*pow(.0234/uC,.72),-.5,.5);
        vec2 md=vec2(${f(MD.x / ml)},${f(MD.z / ml)}); float o=0.; float s=1.6; for(int i=0;i<8;i++){ ivec2 k=ivec2(floor(md*s+.5)); float dd=length(vec2(k))*uC; o=max(o,(H(q+k)-h-dd*${f(mt)})/(.10*dd+.10*uC)); s*=1.38; }
        ${far ? '' : `s=19.*uC; for(int i=0;i<9;i++){ vec2 e=p+md*s; vec4 a=texture(tC,e*uCC.x+uCC.y); o=max(o,(a.r+a.g-h-s*${f(mt)})/(.13*s)); s*=1.38; }`}
        float vis=1.-smoothstep(-.35,.8,o), lit=clamp((dot(n,uMoonD)+.10)/1.10,0.,1.); lit=mix(lit,smoothstep(.22,.92,lit),.55); float trod=max(smoothstep(.30,.70,me.a),smoothstep(.5,.66,me.b));
        float v=.165+.60*lit*vis+cav*.42*(1.-.6*hard)+(n.y-.9)*.10-.08*trod*(1.-hard); float is=.25-.25*mCrack+.35*mIce*(1.-mCrack)+.75*mWater;
        gl_FragColor=vec4(n.x*.5+.5,n.z*.5+.5,clamp(v,0.,1.),is); }`);
    const mN0 = mN(false), mN4 = mN(true), pm = (a, n) => ((a % n) + n) % n;
    let passes = 0, bound = null; const go = (rt, mat, q, sc) => { quad.material = mat; rt.viewport.set(q[0], q[1], q[2], q[3]); rt.scissor.copy(rt.viewport); r.info.reset(); r.setRenderTarget(rt); r.render(sc || psc, pcam); if (rt !== bound) { bound = rt; passes++; } };
    // a rectangle of the endless plane falls on up to four pieces of the wrapped picture: [px, pz, w, h, world x, world z]
    const split = (lv, a, fn) => { const n = lv.n, [ox, oz] = lv.org, x0 = Math.max(a[0], ox), z0 = Math.max(a[1], oz), x1 = Math.min(a[2], ox + n), z1 = Math.min(a[3], oz + n); for (let x = x0; x < x1;) { const px = pm(x, n), w = Math.min(n - px, x1 - x); for (let z = z0; z < z1;) { const pz = pm(z, n), h = Math.min(n - pz, z1 - z); fn([px, pz, w, h, x, z]); z += h; } x += w; } };

    /* ---- prints and trail: lists, and the stamp that draws them ---- */
    const KIND = { boot: 0, hoof: 1, belly: 2, skid: 3 }, REACH = [.46, .27, 1.35, .66, 1.05, .20];
    const NP = 1200, prints = []; let pNext = 0, scratch = [];
    const TC = 32, trail = { n: 0, x: [], z: [], yaw: [], k: [], at: new Map() }, tKey = (i, j) => i * 100003 + j, TMAX = 30000;
    const NB = 2048, mg = new THREE.InstancedBufferGeometry(), sq = new THREE.PlaneGeometry(2, 2); mg.setIndex(sq.index); mg.setAttribute('position', sq.attributes.position);
    const dyn = (n, k, v) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k).fill(v || 0), k); a.setUsage(THREE.DynamicDrawUsage); return a; }, aM = dyn(NB, 4), aE = dyn(NB, 2); mg.setAttribute('aM', aM); mg.setAttribute('aE', aE);
    const mMark = new THREE.ShaderMaterial({ uniforms: { tV, uR: { value: new THREE.Vector4() }, uC: { value: 1 } }, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: `attribute vec4 aM; attribute vec2 aE; uniform vec4 uR; uniform float uC; varying vec2 vL; varying vec2 vW; varying float vK; varying vec2 vE;
        void main(){ float k=aM.w; float R=k<.5?${f(REACH[0])}:k<1.5?${f(REACH[1])}:k<2.5?${f(REACH[2])}:k<3.5?${f(REACH[3])}:k<4.5?${f(REACH[4])}+uC:aE.x+${f(REACH[5])}+uC; vec2 l=position.xy*R; float s=sin(aM.z),c=cos(aM.z); vec2 p=aM.xy+vec2(l.x*c+l.y*s,-l.x*s+l.y*c); vL=l; vW=p; vK=k; vE=aE; vec2 t=(p/uC-uR.xy+.5)/uR.zw; gl_Position=vec4(t*2.-1.,0.,1.); }`,
      fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tV; uniform float uC; varying vec2 vL; varying vec2 vW; varying float vK; varying vec2 vE;
        float v2(vec2 p){ vec2 i=floor(p),q=p-i; q=q*q*(3.-2.*q); ivec2 a=ivec2(i)&255,b=(a+1)&255; return mix(mix(texelFetch(tV,a,0).r,texelFetch(tV,ivec2(b.x,a.y),0).r,q.x),mix(texelFetch(tV,ivec2(a.x,b.y),0).r,texelFetch(tV,b,0).r,q.x),q.y); }
        float el(vec2 p,vec2 c,vec2 r){ return length((p-c)/r); } float cap(vec2 p,vec2 a,vec2 b,float r){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))/r; }
        void main(){ vec2 l=vL; float n=(v2(vW*17.)-.5)*.16,d=9.,more=0.; // l.y runs forwards, l.x to the side
          if(vK<.5){ float u=l.y/.190; float w=.098*(1.+.16*u)*(1.-.20*exp(-pow((u+.22)/.26,2.))); d=length(vec2(l.x/w,u))+n; }
          else if(vK<1.5){ float u=l.y/.098; float w=.080*(1.-.22*u); d=length(vec2(l.x/w,u))+n; d=max(d,.86-abs(l.x)/.03*.35-smoothstep(.2,-.6,u)); }
          else if(vK<2.5){ float bd=el(l,vec2(0.,-.05),vec2(.38,.46)); d=min(bd,min(el(l,vec2(0.,.55),vec2(.20,.24)),min(min(cap(l,vec2(.2,.2),vec2(.72,.52),.115),cap(l,vec2(-.2,.2),vec2(-.70,.58),.115)),min(cap(l,vec2(.14,-.4),vec2(.34,-.98),.135),cap(l,vec2(-.14,-.4),vec2(-.30,-1.),.135)))))+n+(v2(vW*7.)-.5)*.16; more=.75*smoothstep(.95,.35,bd); }
          else if(vK<3.5) d=cap(l,vec2(0.,-.34),vec2(0.,.34),.14)+n;
          else if(vK<4.5){ float R=.72+uC*.6; float a=1.-length(vec2(l.x,max(abs(l.y)-.30,0.)))/R; gl_FragColor=vec4(-9999.,-9999.,0.,clamp(a+(v2(vW*2.3)-.5)*.10*(1.-smoothstep(.2,.6,uC)),0.,1.)*vE.y); return; }
          else d=length(vec2(l.x,max(abs(l.y)-vE.x,0.)))/.056+n*2.;
          if(d>2.2) discard; gl_FragColor=vec4(-9999.,-9999.,1.-d/2.2+more,0.); }` });
    const mMesh = new THREE.Mesh(mg, mMark), msc = new THREE.Scene(); mMesh.frustumCulled = false; msc.add(mMesh); msc.autoUpdate = false;
    let mc = 0; const flush = (lv, q) => { if (!mc) return; mg.instanceCount = mc; aM.updateRange.count = mc * 4; aE.updateRange.count = mc * 2; aM.needsUpdate = aE.needsUpdate = true; mMark.uniforms.uR.value.set(q[4], q[5], q[2], q[3]); mMark.uniforms.uC.value = lv.c; go(lv.A, mMark, q, msc); mc = 0; };
    const stamp = (lv, q, x, z, yaw, k, len, str) => { if (mc === NB) flush(lv, q); const o = mc * 4, a = aM.array; a[o] = x; a[o + 1] = z; a[o + 2] = yaw; a[o + 3] = k; aE.array[mc * 2] = len || 0; aE.array[mc * 2 + 1] = str || 1; mc++; };
    const marks = (lv, q) => { // every mark that touches this piece
      if (lv.i > 3) return; const c = lv.c, x0 = q[4] * c, z0 = q[5] * c, x1 = x0 + q[2] * c, z1 = z0 + q[3] * c, hit = (x, z, R) => x + R > x0 && x - R < x1 && z + R > z0 && z - R < z1;
      if (lv.i < 3) for (const p of prints) if ((lv.i < 2 || p.k === 2) && hit(p.x, p.z, 1.4)) stamp(lv, q, p.x, p.z, p.yaw, p.k);
      if (lv.i < 2) for (const p of scratch) if (hit(p.x, p.z, p.len + .4)) stamp(lv, q, p.x, p.z, p.yaw, 5, p.len);
      const R = 1.1 + c; for (let j = Math.floor((z0 - R) / TC); j <= Math.floor((z1 + R) / TC); j++) for (let i = Math.floor((x0 - R) / TC); i <= Math.floor((x1 + R) / TC); i++) { const b = trail.at.get(tKey(i, j)); if (b) for (const t of b) if (hit(trail.x[t], trail.z[t], R)) stamp(lv, q, trail.x[t], trail.z[t], trail.yaw[t], 4, 0, trail.k[t]); }
      flush(lv, q); };
    const setU = (m, lv) => { const u = m.uniforms; u.uO.value.set(lv.org[0], lv.org[1]); u.uN.value = lv.n; u.uC.value = lv.c; u.tH.value = lv.A.texture; const up = LV[lv.i + 1]; if (up) { u.tC.value = up.A.texture; u.uCC.value.set(1 / up.size, .5 / up.n, 0, 0); } };
    const drawA = (lv, a) => split(lv, a, q => { setU(mA, lv); go(lv.A, mA, q); marks(lv, q); });
    const drawN = (lv, a) => { const m = lv.i < 4 ? mN0 : mN4; split(lv, [a[0] - 18, a[1] - 18, a[2] + 18, a[3] + 18], q => { setU(m, lv); go(lv.N, m, q); }); };
    const mips = lv => { const g = r.getContext(), p = r.properties.get(lv.N.texture).__webglTexture; r.state.bindTexture(g.TEXTURE_2D, p); g.generateMipmap(g.TEXTURE_2D); r.state.unbindTexture(); };
    const show = lv => { lv.pub = lv.org.slice(); X.uLv.value[lv.i].set((lv.org[0] + lv.n / 2) * lv.c, (lv.org[1] + lv.n / 2) * lv.c, lv.size / 2, .5 / lv.n); };
    /* One picture a frame. A square that needs work gets its height picture, then in the next frame its shading, and only then does the ground start to use its new place.
       fill: 2 = height being filled in rows, 1 = shading being filled, 0 = in use */
    const CH = 8, want2 = (lv, fx, fz) => [Math.floor((fx / lv.c - lv.n / 2) / CH + .5) * CH, Math.floor((fz / lv.c - lv.n / 2) / CH + .5) * CH];
    const work = (fx, fz, rows) => { bound = null;
      for (const lv of LV) if (lv.todo) { for (const a of lv.todo) drawN(lv, a); mips(lv); lv.todo = null; show(lv); return true; }
      let best = null, bu = .12; for (const lv of LV) { const [nx, nz] = want2(lv, fx, fz), n = lv.n, lag = Math.max(Math.abs(nx - lv.org[0]), Math.abs(nz - lv.org[1])); if (lv.fill === 0 && lag > n * .42) { lv.fill = 2; lv.row = 0; lv.on = 0; } if (lv.fill === 2 && lv.row === 0) { lv.org = [nx, nz]; lv.dirty.length = 0; } lv.age++; const u = lv.fill ? .5 + (4 - lv.i) * .02 : Math.max(lag / (n * .05), lv.dirty.length ? .3 + lv.age * (lv.i < 2 ? .1 : .02) : 0); if (u > bu) { bu = u; best = lv; } }
      if (!best) return false; const lv = best, n = lv.n; lv.age = 0;
      if (lv.fill) { const a = [lv.org[0], lv.org[1] + lv.row, lv.org[0] + n, lv.org[1] + Math.min(n, lv.row + rows)]; lv.fill === 2 ? drawA(lv, a) : drawN(lv, a); lv.row += rows; if (lv.row >= n) { lv.row = 0; if (--lv.fill === 0) { mips(lv); show(lv); } } return true; }
      const cap = Math.floor(n * .05), t = want2(lv, fx, fz), [ox, oz] = lv.org, dx = clamp(t[0] - ox, -cap, cap), dz = clamp(t[1] - oz, -cap, cap), nx = ox + dx, nz = oz + dz, rect = lv.dirty; lv.dirty = []; lv.org = [nx, nz];
      if (dx > 0) rect.push([ox + n, nz, nx + n, nz + n]); if (dx < 0) rect.push([nx, nz, ox, nz + n]); if (dz > 0) rect.push([nx, oz + n, nx + n, nz + n]); if (dz < 0) rect.push([nx, nz, nx + n, oz]);
      for (const a of rect) drawA(lv, a); lv.todo = rect; return true; };
    const refresh = (fx, fz, now) => { const keep = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; if (now) { for (const lv of LV) { lv.fill = 2; lv.row = 0; lv.todo = null; } for (const lv of [...LV].reverse()) { lv.org = want2(lv, fx, fz); lv.dirty = []; drawA(lv, [lv.org[0], lv.org[1], lv.org[0] + lv.n, lv.org[1] + lv.n]); } for (const lv of LV) { drawN(lv, [lv.org[0], lv.org[1], lv.org[0] + lv.n, lv.org[1] + lv.n]); mips(lv); lv.fill = 0; lv.on = 1; show(lv); } } else work(fx, fz, 160); r.setRenderTarget(keep); r.autoClear = ac;
      LV.forEach((lv, i) => { if (!lv.fill) lv.on = Math.min(1, lv.on + S.dt * 3.5); X.uOn.value[i] = lv.on * lv.on * (3 - 2 * lv.on); }); };
    const touch = (x, z, R, to) => { for (let l = 0; l <= to; l++) { const lv = LV[l], c = lv.c, a = [Math.floor((x - R) / c) - 1, Math.floor((z - R) / c) - 1, Math.ceil((x + R) / c) + 2, Math.ceil((z + R) / c) + 2], d = lv.dirty; for (let i = d.length - 1; i >= Math.max(0, d.length - 3); i--) { const p = d[i], u = [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[2]), Math.max(a[3], p[3])], A = q => (q[2] - q[0]) * (q[3] - q[1]); if (A(u) < (A(a) + A(p)) * 1.7) { d[i] = u; a.x = 1; break; } } if (!a.x) d.push(a); } };

    L.print = (x, z, yaw, kind) => { const k = KIND[kind] || 0, p = { x, z, yaw, k }; if (prints.length < NP) prints.push(p); else { prints[pNext] = p; pNext = (pNext + 1) % NP; } touch(x, z, REACH[k], k === 2 ? 2 : 1); };
    const addTrail = (x, z, yaw, k, raw) => { const c = tKey(Math.floor(x / TC), Math.floor(z / TC)); let b = trail.at.get(c); if (!b) trail.at.set(c, b = []); if (!raw) for (const t of b) { const dx = trail.x[t] - x, dz = trail.z[t] - z; if (dx * dx + dz * dz < .07 && Math.abs(Math.sin(trail.yaw[t] - yaw)) < .5) { trail.k[t] = Math.min(1, trail.k[t] + .1); return t; } } if (trail.n >= TMAX) return -1; b.push(trail.n); trail.x.push(x); trail.z.push(z); trail.yaw.push(yaw); trail.k.push(k); return trail.n++; };
    L.trail = (x, z, yaw) => { if (addTrail(x, z, yaw, .86) >= 0) touch(x, z, REACH[4], 3); };
    L.trod = (x, z) => { let m = 0; for (let j = Math.floor((z - 1) / TC); j <= Math.floor((z + 1) / TC); j++) for (let i = Math.floor((x - 1) / TC); i <= Math.floor((x + 1) / TC); i++) { const b = trail.at.get(tKey(i, j)); if (b) for (const t of b) { const dx = x - trail.x[t], dz = z - trail.z[t]; if (dx * dx + dz * dz > 1.1) continue; const s = Math.sin(trail.yaw[t]), c = Math.cos(trail.yaw[t]), u = Math.max(Math.abs(dx * s + dz * c) - .3, 0), v = dx * c - dz * s; m = Math.max(m, (1 - Math.sqrt(u * u + v * v) / .72) * trail.k[t]); } } return ss(.12, .55, m); };
    // saved as text: x and z to 12 cm, heading to 1.4 degrees
    L.saveTrail = () => { const a = new Uint8Array(trail.n * 6), v = new DataView(a.buffer); for (let i = 0; i < trail.n; i++) { v.setInt16(i * 6, clamp(Math.round(trail.x[i] * 8), -32768, 32767)); v.setInt16(i * 6 + 2, clamp(Math.round(trail.z[i] * 8), -32768, 32767)); v.setUint8(i * 6 + 4, Math.round(trail.yaw[i] / (2 * PI) * 256) & 255); v.setUint8(i * 6 + 5, Math.round(trail.k[i] * 255)); } let s = ''; for (let i = 0; i < a.length; i += 8190) s += btoa(String.fromCharCode.apply(null, a.subarray(i, i + 8190))); return s; };
    L.loadTrail = s => { trail.n = 0; trail.x = []; trail.z = []; trail.yaw = []; trail.k = []; trail.at.clear(); if (s) { const b = atob(s), v = new DataView(Uint8Array.from(b, c => c.charCodeAt(0)).buffer); for (let i = 0; i + 5 < b.length; i += 6) addTrail(v.getInt16(i) / 8, v.getInt16(i + 2) / 8, v.getUint8(i + 4) / 256 * 2 * PI, v.getUint8(i + 5) / 255, true); } fresh = true; };

    /* ---------------------------------------------------------------- the snow itself: a net that is fine near the eye and coarse far off, always on the same world points so it cannot swim */
    const NOISE = LOOK.NOISE, WC = 'vec2 wd=vec2(.94,.34);';
    const CELLS = 12, S0 = 1.25, R0 = 3.7 * S0, LEV = 14, NI = 700, gg = new THREE.InstancedBufferGeometry(), pos = new Float32Array((CELLS + 1) * (CELLS + 1) * 3), idx = []; for (let j = 0, o = 0; j <= CELLS; j++) for (let i = 0; i <= CELLS; i++) { pos[o++] = i; pos[o++] = 0; pos[o++] = j; if (i < CELLS && j < CELLS) { const a = j * (CELLS + 1) + i, b = a + 1, c = a + CELLS + 1, d = c + 1; idx.push(a, c, d, a, d, b); /* split along the wind, so a drift's crest is not sawn */ } }
    gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setIndex(idx); const aI = dyn(NI, 4); gg.setAttribute('aI', aI);
    const pick = (nm, get) => `{ float w=1.; ${[0, 1, 2, 3, 4].map(i => `if(w>.001){ vec2 e=abs(p-uLv[${i}].xy)/uLv[${i}].z; float k=uOn[${i}]*(1.-smoothstep(${i ? '.72,.88' : '.62,.88'},max(e.x,e.y))); if(k>0.){ ${nm}+=${get(i)}*(w*k); w*=1.-k; } }`).join('\n')} rest=w; }`;
    const HV = `precision highp sampler2D; uniform sampler2D tH0,tH1,tH2,tH3,tH4; uniform vec4 uLv[5]; uniform float uOn[5]; uniform vec3 uEye; uniform float uClear,uDip; ${HOF} float hAt(vec2 p){ float h=0.,rest=0.; ${pick('h', i => `hOf(textureLod(tH${i},(p/(uLv[${i}].z*2.))+uLv[${i}].w,0.))`)} return h; }`;
    const HU = {}; LV.forEach((l, i) => { HU['tH' + i] = { value: l.A.texture }; HU['tN' + i] = { value: l.N.texture }; });
    // haze: the colour of the air in a direction, a little paler under the moon, and pale grey inside the cloud
    const AIR = `uniform float uMurk,uHigh,uFog,uDawn; uniform vec3 uMoonD; float east(vec3 d){ return .5+.5*normalize(d.xz+1e-5).x; } vec3 air(vec3 d){ float m=max(dot(normalize(d.xz+1e-5),normalize(uMoonD.xz)),0.); vec3 c=mix(${C('#10172f', 1.1)},${C('#222e54')},.55*m*m*m); c*=1.-.35*uHigh; { float e=east(d); c=mix(c,mix(${C('#3a4b79')},${C('#cf5c24')},e*e*e),uDawn*(.25+.55*e*e)); } return mix(c,mix(${C('#3a4b79')},${C('#7288ae')},pow(max(dot(normalize(d),uMoonD),0.),2.)),uMurk); } float haze(float d){ float q=d*uFog; return 1.-exp(-q*q); }`;
    const RAMP = `precision highp sampler2D; uniform sampler2D tR; vec3 run(float s,float row){ s=clamp(s,0.,1.)*126.99; int i=int(s),j=int(row+.5); return mix(texelFetch(tR,ivec2(i,j),0).rgb,texelFetch(tR,ivec2(i+1,j),0).rgb,s-float(i)); }`;
    const COVER = `float cover(vec2 p,float t){ p+=vec2(t*2.2,t*.9); return n2(p*.0055)*.50+n2(p.yx*.016+7.)*.32+n2(p*.052+3.)*.18; }`;
    const sm = new THREE.MeshPhongMaterial({ color: 0xffffff });
    sm.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, X, HU);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aI; varying vec3 vFogW; varying vec2 vP; ${HV}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
        .replace('#include <begin_vertex>', `float cell=aI.z/${f(CELLS)}; vec2 g=position.xz; vec2 q=aI.xy+g*cell; float dd=length(vec3(q-uEye.xz,uClear)); float mo=clamp((dd-aI.w*.72)/(aI.w*.25),0.,1.); g-=fract(g*.5)*2.*mo; q=aI.xy+g*cell; vP=q;
          float dh=length(q-uEye.xz); vec3 transformed=vec3(q.x,hAt(q)-dh*uDip*smoothstep(700.,2600.,dh),q.y); vFogW=transformed;`)
        .replace('#include <fog_vertex>', '#include <fog_vertex>\ngl_Position.z=min(gl_Position.z,gl_Position.w*.99999);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D tN0,tN1,tN2,tN3,tN4; uniform vec4 uLv[5]; uniform float uOn[5]; uniform float uT,uGust; uniform vec3 uSit[5]; uniform vec4 uLit[${NL}]; uniform float uLitG[${NL}]; varying vec3 vFogW; varying vec2 vP;
        float gS=.4,gMoon=0.,gCold=0.,gWarm=0.; vec3 gN=vec3(0.,1.,0.); ${AIR} ${RAMP} ${NOISE}
        float aur(vec3 d){ float q=(d.y-.34)/.16; return exp(-q*q)*(.35+.65*smoothstep(.2,-.8,d.z)); }`)
        .replace('#include <lights_phong_pars_fragment>', `#include <lights_phong_pars_fragment>
        void RE_Direct_Snow( const in IncidentLight L, const in GeometricContext g, const in BlinnPhongMaterial m, inout ReflectedLight r ) {
          #if NUM_DIR_LIGHTS > 0
          if(distance(L.direction,directionalLights[0].direction)<1e-4){ gMoon+=L.color.b/max(directionalLights[0].color.b,1e-4); return; }
          #endif
          float d=saturate((dot(g.normal,L.direction)+.22)/1.22), l=dot(L.color,vec3(.4,.4,.2)); if(L.color.r>L.color.b) gWarm+=l*d; else gCold+=l*d; }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Snow
`)
        .replace('#include <normal_fragment_maps>', `
          vec2 p=vP; vec3 v3=vFogW-cameraPosition; float dist=length(v3); vec3 vd=v3/dist; vec3 n; float is; vec2 dx=dFdx(p),dy=dFdy(p); float foot=max(length(dx),length(dy));
          { vec4 t=vec4(0.); float rest=0.; ${pick('t', i => `textureGrad(tN${i},p/(uLv[${i}].z*2.)+uLv[${i}].w,dx/(uLv[${i}].z*2.),dy/(uLv[${i}].z*2.))`)} t+=vec4(.5,.5,.42,.25)*rest; vec2 q=t.xy*2.-1.; n=vec3(q.x,sqrt(max(.02,1.-dot(q,q))),q.y); gS=t.z; is=t.w; }
          float gCrack=clamp(1.-is*4.,0.,1.), gWater=smoothstep(.76,.86,is), kIce=clamp((is-.26)/.30,0.,1.), steep=smoothstep(.80,.50,n.y); ${WC} vec2 w=vec2(dot(p,wd),dot(p,vec2(-wd.y,wd.x)));
          float wisp=n2(vec2(w.x*.09,w.y*.45))*.6+n2(vec2(w.x*.3,w.y*1.6))*.4, gIce=smoothstep(.30,.62,kIce+(.5-wisp)*1.0*step(.02,kIce));
          // soft combing by the wind, only where a big pixel is smaller than the combing
          { float fd=smoothstep(.16,.03,foot)*(1.-max(gIce,gWater)); if(fd>0.){ vec2 q=w*vec2(.9,3.4)+7.; float e=.35,a=n2(q),b=n2(q+vec2(e,0.)),c=n2(q+vec2(0.,e)); vec2 g=vec2(b-a,c-a)*.42*fd; vec3 dn=-vec3(g.x*wd.x-g.y*wd.y,0.,g.x*wd.y+g.y*wd.x); n=normalize(n+dn); gS+=dot(dn,uMoonD)*.50; } }
          gN=n; normal=normalize((viewMatrix*vec4(n,0.)).xyz);`)
        .replace('#include <fog_fragment>', `{
          float s=mix(min(gS,.20),gS,gMoon)+(n2(w*vec2(.045,.16))-.5)*.075; float sun=clamp((s-.165)/.60,0.,1.);
          for(int i=0;i<5;i++){ vec2 q=(p-uSit[i].xy)/uSit[i].z; s*=1.-.55*exp(-dot(q,q)*1.4); }
          // snow running along the ground in broad ribbons
          { float a=n2(vec2(w.x*.22-uT*2.1,w.y*1.0+n2(w*.18)*2.5)), b=n2(vec2(w.x*.055-uT*.55,w.y*.21)); float k=smoothstep(.50,.92,a*.55+b*.60)*uGust*smoothstep(.55,.10,foot)*smoothstep(2.,7.,dist); float c=n2(vec2(w.x*.011-uT*.12,w.y*.040+uT*.01)); k+=smoothstep(.55,.85,c)*smoothstep(60.,160.,dist)*.55; s+=k*.13*(1.-gWater)*(1.-gCrack); }
          float cold=min(gCold*.55,.42), warm=gWarm*.75;
          // the pool each lit house throws on the snow, and its long gleam towards you
          for(int i=0;i<${NL};i++){ if(uLit[i].w<=0.) continue; vec3 l=uLit[i].xyz-vFogW; float q=length(l); l/=q; float nl=clamp((dot(gN,l)+.30)/1.30,0.,1.); vec2 to=normalize(uLit[i].xz-cameraPosition.xz+1e-4); vec2 rel=vFogW.xz-cameraPosition.xz; float off=abs(rel.x*to.y-rel.y*to.x); float gl=exp(-off*off/(6.+q*q*.0009))*exp(-q*.0065)*smoothstep(4.,30.,dist)*smoothstep(0.,10.,dot(rel,to))*mix(.30,.13,uLitG[i]); /* only on the side the house is on */ float c=uLit[i].w*(nl*.62/(1.+q*q*.0055)+gl*(.25+nl)*(1.+gIce*1.6)); cold+=c*(1.-uLitG[i]); warm+=c*uLitG[i]*1.3; }
          vec3 col;
          { // rock shows through where the ridge is steep
            float rk=smoothstep(.78,.62,gN.y+(n2(p*.10)-.5)*.40)*(1.-smoothstep(.0,.02,gCrack))*smoothstep(6.,16.,vFogW.y)*(1.-gIce); s=mix(s,.10+.30*sun+.10*(n2(vec2(p.x*.09,vFogW.y*.28))-.5),rk*.85);
            float cut=smoothstep(.03,.22,gCrack)*steep; s=mix(s,s*(1.-.62*gCrack)+.02,smoothstep(.2,1.,gCrack)*(1.-steep)); s+=cold; col=run(s,0.);
            if(gIce>.01){ float l1=abs(n2(p*.16+3.)-.5), l2=abs(n2(p*.55+9.)-.5); float ic=.13+.15*sun+.10*(n2(w*vec2(.10,.4))-.5)+(smoothstep(.018,.0,l1)*.15+smoothstep(.026,.0,l2)*.08)*smoothstep(.45,.08,foot); vec3 rf=reflect(vd,normalize(gN+vec3(0.,1.5,0.))); ic+=.20*pow(max(dot(rf,uMoonD),0.),10.)+.30*smoothstep(.93,.995,dot(rf,uMoonD)+(n2(w*vec2(.5,2.2))-.5)*.07); float fr=pow(1.-clamp(-vd.y,0.,1.),4.); col=mix(col,mix(run(ic+cold*.9,2.)+vec3(.004,.05,.03)*aur(rf)*fr,run(ic+cold*.9+.06,0.),smoothstep(60.,220.,dist)),gIce); }
            if(cut>.01){ float ly=n2(vec2((p.x+p.y)*.10,vFogW.y*2.1+n2(p*.3)*1.2)); float ic=.30+.30*sun+.34*smoothstep(.35,.75,ly)-.22*gCrack+cold; col=mix(col,mix(run(ic,0.),run(ic+.12,2.),.65),cut); } }
          if(gWater>.01){ vec2 q1=w*vec2(.20,.55)+vec2(uT*.10,uT*.05); float a=n2(q1)-.5+(n2(w*vec2(.62,1.7)-vec2(uT*.22,uT*.1))-.5)*.6; vec3 rf=reflect(vd,normalize(vec3(a*.10,1.,a*.22))); rf.y=abs(rf.y); vec3 wc=mix(air(rf)*.62,${C('#04050b')},smoothstep(0.,.35,rf.y))+vec3(.005,.055,.030)*aur(rf)*smoothstep(260.,60.,dist);
            vec2 to=normalize(uMoonD.xz); float off=dot(rf.xz,vec2(to.y,-to.x)), al=dot(rf.xz,to),ry=(rf.y-uMoonD.y)/.62; float path=exp(-off*off*20.-ry*ry)*smoothstep(-.1,.55,al); float gl=smoothstep(.60,.70,a+.40+path*.42)*smoothstep(.12,.45,path); wc=mix(wc,run(.50+.62*path,0.),gl)+run(.42,0.)*path*.16;
            float fl=smoothstep(.66,.69,n2(p*.07)*.62+n2(p*.27+5.)*.42); wc=mix(wc,run(.20+.34*sun,0.),fl*.9)+run(cold,0.)*step(.05,cold)*.4; col=mix(col,wc,gWater); }
          // lamplight fades gold, brown, a thin grey-blue edge, then the blue of the snow
          { float wm=1.-exp(-warm*1.5); if(wm>.01) col=mix(col,run(wm*(.62+.42*sun)+(gS-.45)*.5+.05,1.),smoothstep(.02,.16,wm)*(1.-.6*gWater)); }
          col*=mix(1.,mix(.55,.08,smoothstep(120.,900.,dist)),uHigh);
          gl_FragColor=vec4(mix(col,air(vd),haze(dist)),1.); }`);
    };
    sm.customProgramCacheKey = () => 'landsnow'; const snow = new THREE.Mesh(gg, sm); snow.receiveShadow = true; snow.frustumCulled = false; scene.add(snow);
    // choose the squares of the net
    const fr = new THREE.Frustum(), mm = new THREE.Matrix4(); let ni = 0;
    const dist2 = (x, z, s, e) => { const dx = Math.max(x - e.x, 0, e.x - x - s), dz = Math.max(z - e.z, 0, e.z - z - s); return Math.sqrt(dx * dx + dz * dz + e.c * e.c); };
    const inView = (x, z, s, d, e) => { const lo = e.g - 6 - d * .9, hi = e.g + 6 + d * .9 + s * .4; for (let i = 0; i < 4; i++) { const p = fr.planes[i], n = p.normal; if (n.x * (n.x > 0 ? x + s : x) + n.y * (n.y > 0 ? hi : lo) + n.z * (n.z > 0 ? z + s : z) + p.constant < 0) return false; } return true; };
    const choose = (x, z, l, e) => { const s = S0 * (1 << l), d = dist2(x, z, s, e); if (!inView(x, z, s, d, e)) return; if (!l || d > R0 * (1 << l - 1)) { if (ni < NI) { const o = ni++ * 4, a = aI.array; a[o] = x; a[o + 1] = z; a[o + 2] = s; a[o + 3] = R0 * (1 << l); } return; } const h = s / 2; choose(x, z, l - 1, e); choose(x + h, z, l - 1, e); choose(x, z + h, l - 1, e); choose(x + h, z + h, l - 1, e); };
    const net = (cam, eye, g) => { ni = 0; cam.updateMatrixWorld(); mm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(mm); const e = { x: eye.x, z: eye.z, c: X.uClear.value, g }, B = S0 * (1 << LEV - 1), cx = Math.floor(eye.x / B - .5), cz = Math.floor(eye.z / B - .5); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) choose((cx + i) * B, (cz + j) * B, LEV - 1, e); gg.instanceCount = ni; aI.updateRange.count = ni * 4; aI.needsUpdate = true; };

    /* ---- thin see-through sheets of streaming snow just above the ground, so feet sink into it (one on phones) ---- */
    const sheets = []; { const g = new THREE.PlaneGeometry(56, 56, 28, 28); g.rotateX(-PI / 2); (PHONE ? [.12] : [.10, .26]).forEach((lift, i) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: Object.assign({ lift: { value: lift } }, all, HU), vertexShader: `uniform float lift; varying vec3 vW; ${HV} void main(){ vec3 q=(modelMatrix*vec4(position,1.)).xyz; q.y=hAt(q.xz)+lift; vW=q; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      fragmentShader: `uniform float uT,uGust,lift; varying vec3 vW; ${NOISE} ${HV} void main(){ ${WC} vec2 c=vec2(dot(vW.xz,wd),dot(vW.xz,vec2(-wd.y,wd.x))); float s=n2(vec2(c.x*.40-uT*(2.3+lift*3.),c.y*1.9+n2(c*.35+lift*9.)*2.4+lift*50.)),l=n2(vec2(c.x*.10-uT*.7,c.y*.30+lift*4.)); float d=length(vW-uEye); float a=smoothstep(.44,.95,s*.60+l*.48)*uGust*(lift<.2?.75:.5)*smoothstep(1.2,4.,d)*smoothstep(27.,14.,d); if(a<.02) discard; float gap=vW.y-hAt(vW.xz); a*=smoothstep(.0,.08,gap)*smoothstep(lift+.45,lift+.10,gap); /* the sheet is coarser than the ground: no hard edge where they cross */ gl_FragColor=vec4(${C('#526795')},a*.55); }` })); m.frustumCulled = false; m.renderOrder = 8 + i; scene.add(m); sheets.push(m); }); }

    /* ---------------------------------------------------------------- rocks and dead trees */
    const tmat = (dark, light) => new THREE.ShaderMaterial({ uniforms: all, vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW; varying vec3 vN; ${NOISE} ${AIR} ${RAMP} void main(){ vec3 n=normalize(vN); vec3 d=vW-cameraPosition; float l=length(d); float a=n3(vW*1.7),b=n3(vW*5.); float lit=clamp((dot(n,uMoonD)+.1)/1.1,0.,1.); lit*=lit*.4+.6; float sn=smoothstep(.42,.56,n.y+(a-.5)*.5+(b-.5)*.2); vec3 c=mix(mix(${dark},${light},clamp(lit*1.15+(b-.5)*.3,0.,1.)),run(.20+.62*lit,0.),sn); gl_FragColor=vec4(mix(c,air(d/l),haze(l)),1.); }` });
    const rockGeo = seed => { const q = G.rng(seed), g = new THREE.SphereGeometry(1, 15, 10), p = g.attributes.position, cuts = Array.from({ length: 13 }, () => { const v = new V3(q() - .5, (q() - .25) * .8, q() - .5).normalize(); return [v, .62 + q() * .3]; }), v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [n, d] of cuts) { const e = v.dot(n) - d; if (e > 0) v.addScaledVector(n, -e * .95); } p.setXYZ(i, v.x * 1.08, v.y * .82, v.z * .96); } g.computeVertexNormals(); return g; };
    const treeGeo = seed => { const q = G.rng(seed), P = [], N = [], I = []; const limb = (a, d, len, rad, dep) => { const n = 4, m = dep ? 3 : 5; let p = a.clone(); const dir = d.clone(), base = P.length / 3, kids = []; for (let j = 0; j <= m; j++) { const Rr = rad * (1 - j / m * (dep ? .8 : .6)), u = new V3(0, 1, .01).cross(dir).normalize(), w = dir.clone().cross(u); for (let i = 0; i < n; i++) { const t = i / n * 6.283, o = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); P.push(p.x + o.x * Rr, p.y + o.y * Rr, p.z + o.z * Rr); N.push(o.x, o.y, o.z); if (j < m) { const A = base + j * n + i, B = base + j * n + (i + 1) % n; I.push(A, B, A + n, B, B + n, A + n); } } if (j > 0 && dep < 2) kids.push([p.clone(), dir.clone(), Rr, j]); dir.x += .10 + (q() - .5) * .42; dir.z += .04 + (q() - .5) * .42; dir.y += (q() - .4) * .2; dir.normalize(); p = p.clone().addScaledVector(dir, len / m); }
      for (const [kp, kd, kr, j] of kids) if (q() < (dep ? .6 : j > 1 ? .95 : .2)) { const t = q() * 6.283; limb(kp, new V3(Math.cos(t), .35 + q() * .5, Math.sin(t)).multiplyScalar(.9).add(kd.clone().multiplyScalar(.55)).normalize(), len * (.42 + q() * .22), kr * .70, dep + 1); } };
      limb(new V3(0, -.3, 0), new V3(-.08, 1, .03).normalize(), 3.1, .17, 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
    const rm = tmat(C('#0d1226'), C('#4c4b55')), wm = tmat(C('#120808'), C('#523925')), TH = [new THREE.InstancedMesh(rockGeo(5), rm, 50), new THREE.InstancedMesh(rockGeo(23), rm, 50), new THREE.InstancedMesh(treeGeo(8), wm, 30), new THREE.InstancedMesh(treeGeo(31), wm, 30)]; TH.forEach(m => { m.count = 0; m.frustumCulled = false; m.castShadow = false; scene.add(m); });
    let tx = 1e9, tz = 0; const place = (x, z) => { if (Math.hypot(x - tx, z - tz) < 28) return; tx = x; tz = z; const n = [0, 0, 0, 0], nearBy = [0, 0, 0, 0], q = new THREE.Quaternion(), up = new V3(0, 1, 0), o = new THREE.Matrix4(), v = new V3(), sc = new V3(), gx = Math.floor(x / 56), gz = Math.floor(z / 56); for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const t = thingIn(gx + i, gz + j); if (!t) continue; const k = (t.tree ? 2 : 0) + t.kind, m = TH[k]; if (n[k] >= m.instanceMatrix.count) continue; const s = t.tree ? .75 + t.s * .45 : t.s; q.setFromAxisAngle(up, t.tree ? (t.yaw - PI) * .12 : t.yaw); o.compose(v.set(t.x, t.y - s * (t.tree ? .1 : .12), t.z), q, sc.set(s, s, s)); m.setMatrixAt(n[k]++, o); if (Math.hypot(t.x - x, t.z - z) < 38) nearBy[k] = 1; } TH.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.castShadow = !!nearBy[i]; m.instanceMatrix.needsUpdate = true; }); };

    /* ---------------------------------------------------------------- sky: worked out once for each big pixel, so stars and rays stay whole */
    { const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: all, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
      fragmentShader: `uniform float uT,uDip; varying vec3 vD; ${NOISE} ${AIR}
      vec3 curtain(vec2 c0,float el,float base,float amp,float h,float sd,vec3 lo,vec3 mid,vec3 hi){
        float w=(n2(c0*1.25+sd+uT*.010)-.5)*amp+(n2(c0*3.4+sd*3.+uT*.02)-.5)*amp*.30; float y=(el-base-w)/h; if(y<-.06||y>1.7) return vec3(0.);
        vec2 ra=c0+vec2(c0.y,-c0.x)*y*.05; float str=n2(ra*15.+sd*9.+uT*.05)*.55+n2(ra*39.+sd+uT*.09)*.45; float fold=smoothstep(.25,.75,n2(ra*4.2+sd*5.+uT*.03)); float top=.40+.75*str;
        float a=smoothstep(-.05,.03,y)*pow(clamp(1.-y/(top*1.35),0.,1.),1.5); float patchy=smoothstep(.28,.62,n2(c0*.95+sd*2.+uT*.008));
        vec3 c=mix(lo,mid,smoothstep(.02,.30,y)); c=mix(c,hi,smoothstep(.35,1.0,y)); return c*a*(.30+.95*str*(.4+.6*fold))*patchy*(1.+1.1*exp(-y*y*130.)); }
      void main(){ vec2 o=(floor(gl_FragCoord.xy*.5)*2.+1.)-gl_FragCoord.xy; vec3 dX=dFdx(vD),dY=dFdy(vD); vec3 d=normalize(vD+dX*o.x+dY*o.y); float pxr=length(dX)*2./length(vD); float e0=asin(clamp(d.y,-1.,1.)),el=e0+atan(uDip),az=atan(d.x,-d.z); vec3 hz=air(d); vec2 cp=normalize(d.xz+1e-6);
        vec3 c=mix(${C('#0d1226')},${C('#080b18')},smoothstep(.10,.75,el)); c=mix(hz,c,smoothstep(-.01,.30-.16*uHigh,el)); c=mix(c,${C('#293761')},uHigh*.8*exp(-abs(el-.010)*34.));
        for(int i=0;i<2;i++){ float s=i==0?64.:30.; vec3 q=d*s,g=floor(q); float h=h3(g); vec3 of=vec3(h3(g+7.1),h3(g+3.3),h3(g+5.7)); float b=length(q-g-.2-.6*of)/s; float on=step(i==0?mix(.955,.90,uHigh):mix(.965,.94,uHigh),h);
          c=mix(c,i==0?${C('#526795')}:mix(${C('#c3d1dc')},${C('#eef4f1')},step(.985,h)),on*step(b,pxr*(i==0?.62:.80))*smoothstep(.05-.04*uHigh,.30-.22*uHigh,el)*(.80+.20*sin(uT*1.4+h*900.))); }
        vec3 G1=${C('#1c6a5a')},G2=${C('#349672')},P1=${C('#462a5c')}; vec3 au=curtain(cp,e0-.10*sin(az+.8),.27,.40,.44,.13,G2*1.15,G1,P1*.8); au+=curtain(cp,e0+.08*sin(az+2.),.17,.22,.26,4.57,G2*.62,G1*.6,P1*.55); ${PHONE ? '' : 'au+=curtain(cp,e0,.62,.36,.46,7.83,G2*.45,G1*.5,P1*.6);'} c+=au*(1.-.25*uHigh)*(1.-.92*uDawn);
        if(uDawn>.001){ /* the sky warms in the east, then the sun's edge */ float e=east(d),w=uDawn*pow(e,2.2),h=max(el,0.); vec3 g=mix(${C('#ee8a33')},${C('#8f2a2b')},smoothstep(.0,.22,h)); g=mix(g,${C('#462a5c')},smoothstep(.16,.55,h)); c=mix(c,g,clamp(w*exp(-h*(4.6-2.6*uDawn))*1.15,0.,.94)); c=mix(c,${C('#526795')},uDawn*uDawn*.45*smoothstep(0.,.7,h));
          vec3 sd=normalize(vec3(1.,(uDawn-.93)*1.25,-.55)); float a=acos(clamp(dot(vec3(d.x,sin(el),d.z)/length(vec3(d.x,sin(el),d.z)),sd),-1.,1.)); c+=${C('#ee8a33')}*exp(-a*5.)*uDawn*uDawn*.9*smoothstep(-.05,.05,el); if(a<.075&&el>0.) c=${C('#fff6d6')}*1.3; }
        { // a low bank of lifted snow, in long flat steps
          float cl=n3(vec3(cp*3.+uT*.01,el*16.))*.6+n3(vec3(cp*8.+uT*.02,el*40.))*.4; float k=smoothstep(.42,.66,cl)*smoothstep(-.02,.02,el)*smoothstep(.17,.05,el)*(1.-uHigh); float mz=max(dot(normalize(d.xz),normalize(uMoonD.xz)),0.); c=mix(c,mix(${C('#1d274a')},${C('#3a4b79')},mz*mz),k*.75); }
        { float a=acos(clamp(dot(d,uMoonD),-1.,1.)),Rm=.046; vec3 x=normalize(cross(vec3(0.,1.,0.),uMoonD)),y=cross(uMoonD,x); vec2 q=vec2(dot(d,x),dot(d,y))/Rm; c+=${C('#293761')}*(exp(-a*7.)*.8+exp(-a*22.)*1.1); if(a<Rm) c=mix(${C('#eef4f1')},${C('#98adc6')},smoothstep(.50,.62,n2(q*1.6+4.)*.65+n2(q*3.7+9.)*.35)); }
        gl_FragColor=vec4(mix(c,air(d)*(.85+.4*n3(vec3(cp*5.+uT*.4,e0*14.))),uMurk*.95),1.); }` });
      const s = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m); s.frustumCulled = false; s.renderOrder = -10; scene.add(s); L.sky = s; }

    /* ---------------------------------------------------------------- falling snow: streaks that taper, drawn out along the way you are going */
    { const n = PHONE ? 1000 : 2400, P = new Float32Array(n * 12), A = new Float32Array(n * 12), I = [], q = G.rng(12); for (let i = 0; i < n; i++) { const p = [q(), q(), q()], s = q(); for (let k = 0; k < 4; k++) { P.set(p, (i * 4 + k) * 3); A.set([k & 1 ? 1 : -1, k >> 1, s], (i * 4 + k) * 3); } const a = i * 4; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('c', new THREE.BufferAttribute(A, 3)); g.setIndex(I);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: Object.assign({ uFall: { value: 1 } }, all), vertexShader: `uniform vec3 uFire,uLamp,uVel; uniform vec2 uRes; uniform float uT,uFireI,uFall; attribute vec3 c; varying vec3 k; varying float a; varying vec2 q; varying float vL;
        void main(){ vec3 box=vec3(30.,15.,30.),v=vec3(4.6,-1.75,1.65)*(.75+.5*c.z); vec3 p=position*box+v*uT; p+=vec3(sin(uT*1.3+c.z*40.),sin(uT*1.9+c.z*70.)*.6,cos(uT*1.1+c.z*55.))*.16; p=mod(p-cameraPosition+box*.5,box)-box*.5+cameraPosition;
          vec3 p2=p-(v-uVel)*(.006+.014*c.z*c.z); vec4 A=projectionMatrix*viewMatrix*vec4(p,1.),B=projectionMatrix*viewMatrix*vec4(p2,1.); vec2 h=uRes*.5; vec2 s=(B.xy/B.w-A.xy/A.w)*h; float len=length(s); vec2 dir=len>.01?s/len:vec2(1.,0.),n=vec2(-dir.y,dir.x);
          float wd=clamp((.010+.013*c.z)/max(A.w,.6)*h.y*1.4,1.05,3.1); vec4 E=c.y>.5?B:A; E.xy+=(n*c.x*wd*(1.-.75*c.y)+dir*(c.y*2.-1.)*wd)/h*E.w; if(A.w<1.1||B.w<.6) E=vec4(2.,2.,2.,1.); gl_Position=E; vL=(len+2.*wd)/wd;
          float d=length(p-uFire),e=length(p-uLamp); k=mix(${C('#526795')},${C('#98adc6')},c.z)+${C('#cf5c24')}*uFireI*pow(clamp(1.-d/5.5,0.,1.),2.)+${C('#b88a5e')}*pow(clamp(1.-e/2.,0.,1.),2.); a=smoothstep(15.,9.,length(p-cameraPosition))*smoothstep(1.2,3.2,A.w)*uFall; q=c.xy; }`,
        fragmentShader: 'varying vec3 k; varying float a; varying vec2 q; varying float vL; void main(){ float u=q.y*vL; float r=length(vec2(q.x,u<1.?1.-u:0.)); if(r>1.) discard; gl_FragColor=vec4(k,a*.85*(1.-.80*q.y)); }' });
      const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.renderOrder = 20; scene.add(s); L.fall = s; }

    /* ---------------------------------------------------------------- thrown-up snow */
    const NF = PHONE ? 500 : 1100, fg = new THREE.InstancedBufferGeometry(), fA = dyn(NF, 4, -99), fB = dyn(NF, 4); let fi = 0, fLo = 1e9, fHi = -1, fEnd = -1; { const q = new THREE.PlaneGeometry(2, 2); fg.setIndex(q.index); fg.setAttribute('position', q.attributes.position); fg.setAttribute('aA', fA); fg.setAttribute('aB', fB); }
    const pm2 = new THREE.Mesh(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: all, vertexShader: `attribute vec4 aA,aB; uniform float uT; varying vec2 vQ; varying float vL,vR,vC; varying vec3 vW;
        void main(){ float t=uT-aA.w; float r=fract(aB.w*37.7+aA.x*3.1); float clod=step(.66,r); float life=mix(1.15,.85,clod)*(.7+.6*fract(r*7.)); vL=t/life; vR=r; vC=clod; vQ=position.xy; if(vL<0.||vL>1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
          float k=mix(3.6,.7,clod); vec3 p=aA.xyz+aB.xyz*(1.-exp(-k*t))/k; p.y-=mix(.45,9.,clod)*t*t*.5; p+=vec3(.94,.0,.34)*t*t*.8*(1.-clod); vW=p; vec4 mv=viewMatrix*vec4(p,1.); float s=mix(aB.w*(.24+.62*sqrt(vL)),max(.018+.022*fract(r*13.),-mv.z*.0034),clod); mv.xy+=position.xy*s; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec2 vQ; varying float vL,vR,vC; varying vec3 vW; ${NOISE} ${AIR} ${RAMP}
        void main(){ float r=length(vQ); float n=n2(vQ*1.7+vR*31.+vec2(0.,vL*1.2)); float a=vC>.5?step(r,1.):smoothstep(.95,.35,r+(n-.45)*1.1)*pow(1.-vL,1.2)*smoothstep(0.,.05,vL)*.85; if(vC>.5) a*=smoothstep(1.,.75,vL); if(a<.03) discard; vec3 c=run(vC>.5?.72:.46+.26*(vQ.y*.5+.5)+(n-.5)*.25,0.); float d=length(vW-cameraPosition); gl_FragColor=vec4(mix(c,air(vW-cameraPosition),haze(d)),a); }` })); pm2.frustumCulled = false; pm2.renderOrder = 15; pm2.visible = false; scene.add(pm2);
    let ps = 5; const pr = () => { ps = (ps * 16807) % 2147483647; return ps / 2147483647; };
    L.puff = (x, y, z, size, speed) => { size = size || .3; speed = speed === undefined ? 1.5 : speed; const n = Math.round(clamp(7 + size * 20, 6, 40) * (PHONE ? .6 : 1)); for (let i = 0; i < n; i++) { const a = pr() * 6.283, q = Math.sqrt(pr()), o = fi++ % NF; fA.array.set([x + Math.sin(a) * q * size * .4, y + pr() * size * .15, z + Math.cos(a) * q * size * .4, U.uT.value - pr() * .03], o * 4); const v = speed * (.35 + pr() * .9); fB.array.set([Math.sin(a) * v * .8, v * (.35 + pr() * .85), Math.cos(a) * v * .8, size * (.45 + pr() * .8)], o * 4); fLo = Math.min(fLo, o); fHi = Math.max(fHi, o); } fEnd = U.uT.value + 2; };

    /* ---------------------------------------------------------------- outlines scratched in the snow */
    const outs = {}; L.outline = (id, x, z, w, d, price) => { L.outlineGone(id); const q = G.rng(Math.floor(G.hash(Math.round(x * 10), Math.round(z * 10), price) * 1e9)), st = [], line = (x0, z0, x1, z1, s0, s1, ty, wob) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / .32)); let ax = x0, az = z0; for (let i = 1; i <= n; i++) { const t = i / n, e = i === n ? 0 : wob, bx = lerp(x0, x1, t) + (q() - .5) * e, bz = lerp(z0, z1, t) + (q() - .5) * e; st.push([ax, az, bx, bz, lerp(s0, s1, (i - 1) / n), lerp(s0, s1, t), ty]); ax = bx; az = bz; } };
      const a = w / 2, b = d / 2, j = () => (q() - .5) * .10, cs = [[-a + j(), b + j()], [a + j(), b + j()], [a + j(), -b + j()], [-a + j(), -b + j()]]; for (let i = 0; i < 4; i++) { const p = cs[i], n = cs[(i + 1) % 4], ex = (n[0] - p[0]) * .02, ez = (n[1] - p[1]) * .02; line(x + p[0] - ex, z + p[1] - ez, x + n[0] + ex * 1.6, z + n[1] + ez * 1.6, i / 4, (i + 1) / 4, 0, .055); }
      // the price as marks in fives: four strokes and one across
      if (price) { const gs = Math.ceil(price / 5), full = gs * .92 - .24, k = Math.min(1.1, (w - .4) / full, (d - .35) / .50), tall = .50 * k, cx = x - full * k / 2, cz = z; for (let i = 0; i < price; i++) { const g = Math.floor(i / 5), m = i % 5, ox = cx + (g * .92 + m * .18) * k, s = (i + .5) / price; m < 4 ? line(ox + j() * .3, cz + tall / 2 + j() * .4, ox + j() * .3, cz - tall / 2 + j() * .4, s, s, 1, .02) : line(cx + (g * .92 - .09) * k, cz + tall * .32, cx + (g * .92 + .63) * k, cz - tall * .32, s, s, 1, .02); } }
      const P = [], A = [], I = []; for (const [x0, z0, x1, z1, s0, s1, ty] of st) { const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * .13, nz = (x1 - x0) / l * .13, o = P.length / 3; for (const [px, pz, s, sd] of [[x0 - nx, z0 - nz, s0, -1], [x0 + nx, z0 + nz, s0, 1], [x1 - nx, z1 - nz, s1, -1], [x1 + nx, z1 + nz, s1, 1]]) { P.push(px, G.ground.h(px, pz) + .035, pz); A.push(s, sd, ty); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: Object.assign({ uFill: { value: 0 } }, U), vertexShader: 'attribute vec3 aA; varying vec3 vA; varying vec3 vP; void main(){ vA=aA; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform float uT,uFill; varying vec3 vA; varying vec3 vP; ${NOISE} void main(){ float d=abs(vA.y); float on=vA.z>.5?step(vA.x,uFill+.0001):step(vA.x,uFill)*step(.0001,uFill); float n=n2(vP.xz*5.+vec2(0.,uT*1.2)); if(on<.5){ if(d>.42) discard; gl_FragColor=vec4(${C('#0d1226')},.75); return; } vec3 c=mix(${C('#ee8a33')},${C('#ffe08f')},smoothstep(.25,.7,n)); if(d>.42){ gl_FragColor=vec4(${C('#9e3b1d')},.55*(1.-d)*1.6); return; } gl_FragColor=vec4(c*1.15,1.); }` })); m.renderOrder = 3; m.frustumCulled = false; scene.add(m);
      for (const [x0, z0, x1, z1] of st) scratch.push({ id, x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: Math.atan2(x1 - x0, z1 - z0), len: Math.hypot(x1 - x0, z1 - z0) / 2 }); touch(x, z, Math.max(w, d) / 2 + .4, 1); outs[id] = { m, x, z, R: Math.max(w, d) / 2 + .4 }; };
    L.outlineFill = (id, t) => { if (outs[id]) outs[id].m.material.uniforms.uFill.value = t; };
    L.outlineGone = id => { const o = outs[id]; if (!o) return; scene.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); delete outs[id]; scratch = scratch.filter(s => s.id !== id); touch(o.x, o.z, o.R, 1); };

    /* ---------------------------------------------------------------- the lights of the homes you can visit: whole big pixels, always on the pixel grid */
    const NH = homes.length, lg = new THREE.InstancedBufferGeometry(), lp = dyn(NH, 3), lc = dyn(NH, 2); { const q = new THREE.PlaneGeometry(2, 2); lg.setIndex(q.index); lg.setAttribute('position', q.attributes.position); lg.setAttribute('aP', lp); lg.setAttribute('aC', lc); lg.instanceCount = 0; }
    const LS = homes.map(h => { const s = Math.sin(h.yaw), c = Math.cos(h.yaw), k = h.buried ? .3 : 3.4; return { id: h.id, x: h.x + s * k, y: h._pad + (h.buried ? 3.9 : 2.0), z: h.z + c * k, show: 0, on: 0, done: 0, gold: 0, vis: 1, see: 1, d: 0 }; }), LI = {}; LS.forEach(l => LI[l.id] = l);
    const lm = new THREE.Mesh(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: all, vertexShader: `attribute vec3 aP; attribute vec2 aC; uniform float uMurk,uDip; uniform vec3 uEye; uniform vec2 uRes; varying vec2 vO; varying float vI,vG,vR0,vH;
        void main(){ vec3 w=aP; float d=distance(w,cameraPosition); float dh=length(w.xz-uEye.xz); w.y-=dh*uDip*smoothstep(700.,2600.,dh); vec4 c=projectionMatrix*viewMatrix*vec4(w,1.); if(c.w<.5||aC.x<.02){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec2 big=uRes*.5; vec2 at=floor((c.xy/c.w*.5+.5)*big)+.5; vR0=d>620.?.5:d>420.?1.1:d>150.?1.6:2.3; vH=mix(5.,24.,smoothstep(900.,250.,d)); vO=position.xy*(vH+1.); vI=aC.x*(1.-uMurk)*smoothstep(30.,60.,d); vG=aC.y; vec4 n=projectionMatrix*vec4(0.,0.,-c.w*.90,1.); gl_Position=vec4(((at+vO)/big*2.-1.)*c.w,n.z/n.w*c.w,c.w); }`,
      fragmentShader: `uniform float uT; varying vec2 vO; varying float vI,vG,vR0,vH; void main(){ vec2 o=floor(vO+.5); float r=length(o); if(r>vH||vI<.02) discard; float br=.92+.08*sin(uT*1.1); vec3 c=mix(${C('#c3d1dc')}*vec3(.85,1.,1.1),${C('#fab852')},vG); float core=step(r,vR0); float q=1.-r/vH; float halo=q*q*.17*br+smoothstep(vR0+2.6,vR0,r)*.35; float ray=(step(abs(o.y),.1)+step(abs(o.x),.1)*.6)*smoothstep(vH*.75,0.,r)*.32*step(1.,vR0); gl_FragColor=vec4((mix(${C('#eef4f1')},${C('#fff6d6')},vG)*core*1.7+c*(halo+ray))*vI,1.); }` })); lm.frustumCulled = false; lm.renderOrder = 25; scene.add(lm);
    L.lights = { show(id, b) { const l = LI[id]; if (l) l.show = b === false ? 0 : 1; }, done(id, b) { const l = LI[id]; if (l) l.done = b === false ? 0 : 1; } };
    let li = 0; const nearL = []; const lights = (eye, dt) => { let n = 0; nearL.length = 0; for (const l of LS) { l.on += clamp(l.show - l.on, -dt * .8, dt * .8); l.gold += clamp(l.done - l.gold, -dt, dt); if (l.on < .004) continue; l.d = Math.hypot(l.x - eye.x, l.z - eye.z); l.vis += (l.see - l.vis) * Math.min(1, dt * 5); const o = n++; lp.array[o * 3] = l.x; lp.array[o * 3 + 1] = l.y; lp.array[o * 3 + 2] = l.z; lc.array[o * 2] = l.on * l.vis; lc.array[o * 2 + 1] = l.gold; let k = nearL.length; while (k > 0 && nearL[k - 1].d > l.d) k--; if (k < NL) { nearL.splice(k, 0, l); if (nearL.length > NL) nearL.pop(); } }
      lg.instanceCount = n; lp.updateRange.count = n * 3; lc.updateRange.count = n * 2; lp.needsUpdate = lc.needsUpdate = true; for (let i = 0; i < NL; i++) { const l = nearL[i], v = X.uLit.value[i]; if (!l) { v.w = 0; continue; } v.set(l.x, l.y + 1, l.z, l.on * ss(420, 280, l.d) * lerp(.4 * (1 - l.gold), 1, ss(30, 60, l.d))); X.uLitG.value[i] = l.gold; }
      // is a hill in the way? look at two homes a frame
      for (let t = 0, c = 0; t < LS.length && c < 2; t++) { const l = LS[li = (li + 1) % LS.length]; if (l.on < .004) continue; c++; const steps = Math.min(34, 6 + l.d / 14 | 0); let m = 1; for (let i = 1; i < steps; i++) { const u = i / steps, x = lerp(eye.x, l.x, u), z = lerp(eye.z, l.z, u), y = lerp(eye.y, l.y + .9, u); m = Math.min(m, (y - JS.base(x, z)) / 1.4 + .75); } l.see = clamp(m, 0, 1); } };

    /* ---------------------------------------------------------------- the billion: a point for every home (or for several, where they crowd), placed by G.homesIn. Worked out a little each frame, nearest first.
       Hardly anyone lives within 30 km of the camp, so from up here each kilometre drawn stands for WIDE kilometres of the real world: the view reaches the crowded countries on every side. */
    const NBL = PHONE ? 30000 : 60000, bg = new THREE.BufferGeometry(), bP = new Float32Array(NBL * 3), bC = new Float32Array(NBL * 2), TW = 128, town = new Uint8Array(TW * TW); const WIDE = 9, SEE = 63; let bn = 0, sqs = null, si = 0, tDirty = false; bg.setAttribute('position', new THREE.BufferAttribute(bP, 3)); bg.setAttribute('aC', new THREE.BufferAttribute(bC, 2)); bg.setDrawRange(0, 0);
    const tT = tex(town, TW, TW, THREE.RedFormat, THREE.UnsignedByteType); tT.magFilter = tT.minFilter = THREE.LinearFilter; const [hcx, hcz] = G.squareAt(0, 0), billionDone = () => sqs && (si >= sqs.length || bn >= NBL);
    const billionStep = ms => { const t0 = performance.now(); if (!sqs) { sqs = []; const D = SEE; for (let z = -D; z <= D; z++) for (let x = -D; x <= D; x++) { const d = Math.hypot(x, z); if (d < D && d > 3) sqs.push([x, z, d]); } sqs.sort((a, b) => a[2] - b[2]); return; }
      while (!billionDone() && performance.now() - t0 < ms) { const [sx, sz, sd] = sqs[si++]; let cx = hcx + sx * WIDE, cz = hcz + sz * WIDE; if (cz < 0) { cz = -1 - cz; cx += 1024; } cx = (cx + 4096) % 2048; const n = G.homesIn(cx, cz); if (!n) continue;
        const q = G.rng(Math.floor(G.hash(cx, cz, 91) * 2e9)), k = Math.min(NBL - bn, n, Math.ceil(Math.sqrt(n) * (PHONE ? 7 : 14) / sd * Math.min(1, sd / 7))), bright = Math.min(2, .55 + .16 * Math.sqrt(n / k)), nc = 1 + Math.floor(Math.min(n, 900) / 45), c = Array.from({ length: nc }, () => [q(), q(), .035 + q() * q() * .20, q() * 3.14]);
        for (let i = 0; i < k; i++) { let u, v; if (q() < .14) { u = q() * 1.3 - .15; v = q() * 1.3 - .15; } else { const t = c[Math.floor(Math.pow(q(), 1.7) * nc)], a = q() * 6.283, rr = Math.sqrt(-2 * Math.log(q() + 1e-6)) * t[2], e = Math.cos(a) * rr, g = Math.sin(a) * rr * .40; u = t[0] + e * Math.cos(t[3]) - g * Math.sin(t[3]); v = t[1] + e * Math.sin(t[3]) + g * Math.cos(t[3]); } bP[bn * 3] = (sx + u - .5) * 1000; bP[bn * 3 + 2] = (sz + v - .5) * 1000; bC[bn * 2] = bright * (.35 + 1.3 * Math.pow(q(), 3)); bC[bn * 2 + 1] = q(); bn++; }
        const a = sx + 64, b = sz + 64; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (a + i >= 0 && b + j >= 0 && a + i < TW && b + j < TW) { const o = a + i + (b + j) * TW; town[o] = Math.min(255, town[o] + Math.pow(n, .62) * (i || j ? .9 : 2.4)); } tDirty = true; }
      if (billionDone() && tDirty) { tDirty = false; tT.needsUpdate = true; bg.attributes.position.needsUpdate = bg.attributes.aC.needsUpdate = true; bg.setDrawRange(0, bn); L.points = bn; X.uEnd.value = sqs[Math.min(si, sqs.length - 1)][2] * 1000; } };
    const FARV = `uniform float uFar,uCloud,uEnd; `; // from up here a home d metres off is drawn at the slope uDip + uFar/d (less a little, so the furthest one sits on the rim): as if you were kilometres up, on a small round world
    const bm = new THREE.Points(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: all, vertexShader: `attribute vec2 aC; uniform float uT,uShow,uMurk,uDip; uniform vec3 uEye; uniform vec2 uRes; ${FARV} varying vec3 vC; ${NOISE} ${COVER}
        void main(){ vec2 e=position.xz-uEye.xz; float d=length(e); vec2 u=e/d; float s=uDip+max(uFar/d-uFar/uEnd,0.); float on=smoothstep(0.,.10,uShow*1.12-pow(min(d/uEnd,1.),.55))*smoothstep(uCloud+4.,uCloud+34.,uEye.y); gl_PointSize=1.; vec3 dir=normalize(vec3(u.x,-s,u.y)); vec4 c=projectionMatrix*viewMatrix*vec4(uEye+dir*600.,1.); if(on<=0.||c.w<1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
          float dc=max(uEye.y-uCloud,1.)/max(uFar/d-uFar/uEnd,1e-4); float hole=1.-smoothstep(60.,420.,dc); float cl=smoothstep(.53,.62,cover(uEye.xz+u*dc,uT)-hole*.2)*exp(-dc*.00022); 
          float near=smoothstep(42000.,5000.,d); float b=aC.x*mix(.20,1.25,near)*(1.-.92*cl)*on; float k=aC.x*near>1.15?2.:1.; vec2 big=uRes*.5; vec2 p=(c.xy/c.w*.5+.5)*big; p=k>1.5?floor(p+.5):floor(p)+.5; gl_PointSize=2.*k; vec4 n=projectionMatrix*vec4(0.,0.,-min(600.,max(uEye.y-60.,30.)*.8/s),1.); gl_Position=vec4((p/big*2.-1.)*c.w,n.z/n.w*c.w,c.w); // in front of the ground, behind anyone near
          vC=mix(${C('#98adc6')},${C('#eef4f1')},aC.y*near)*b; if(aC.y>.94) vC=${C('#dcbf95')}*b; }`,
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }' })); bm.frustumCulled = false; bm.renderOrder = 4; bm.visible = false; scene.add(bm);
    let want = 0; L.billion = k => { want = k; X.uShow.value = k; };

    /* ---------------------------------------------------------------- the cloud: a deep sheet of torn wool, moonlit on top, lit from beneath by the towns */
    { const P = [], I = [], A = 48, ri = []; for (let q = 0, s = 8; q < 7000; q += s, s *= 1.25) ri.push(q || .5); ri.push(9000); ri.forEach((q, j) => { for (let i = 0; i < A; i++) { const a = i / A * 6.2832; P.push(Math.sin(a) * q, 0, Math.cos(a) * q); if (j < ri.length - 1) { const o = j * A + i, p = j * A + (i + 1) % A; I.push(o, o + A, p, p, o + A, p + A); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const N = PHONE ? 3 : 5;
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: Object.assign({ tT: { value: tT } }, all), vertexShader: `uniform vec3 uEye; uniform float uDip; ${FARV} varying vec3 vW; void main(){ vec2 q=position.xz; float d=length(q); float top=uEye.y>uCloud?14.:-10.; vec3 w=vec3(uEye.x+q.x,uCloud+top-d*uDip,uEye.z+q.y); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); gl_Position.z=min(gl_Position.z,gl_Position.w*.99999); }`,
        fragmentShader: `uniform sampler2D tT; uniform float uT,uShow; uniform vec3 uEye; ${FARV} varying vec3 vW; ${NOISE} ${AIR} ${RAMP} ${COVER}
        void main(){ vec3 r=vW-uEye; float d=length(r.xz); vec2 u=r.xz/max(d,.1); float up=step(uCloud,uEye.y); float s=max(abs(uEye.y-uCloud)/max(d,1.),.02); vec2 dp=u*24./max(s,.05); dp*=min(1.,90./length(dp)); float hole=(1.-smoothstep(60.,420.,d))*.2; float a=0.,v=0.; vec2 md=normalize(uMoonD.xz);
          float dt=1./(max(uEye.y-uCloud,1.)/(d*uFar)+1./uEnd); vec2 tw=(uEye.xz+u*dt)/1000.; float glow=0.; if(up>.5&&dt<62000.) glow=texture2D(tT,(tw+64.5)/128.).r*smoothstep(62000.,42000.,dt)*uShow;
          for(int i=0;i<${N};i++){ float k=(float(i)+.5)/${f(N)}; vec2 p=vW.xz+dp*k; float h=1.-k; float cv=cover(p,uT)-hole; float de=smoothstep(.52+.13*h*h,.62+.11*h*h,cv); if(de<.01) continue; float li=clamp(.5+(cv-cover(p+md*30.,uT))*7.,0.,1.); float x=mix(.26,.40+.36*li,h)+glow*(.62-.40*h)*(1.2-de*.6); float al=de*${f(PHONE ? .75 : .55)}*(1.-a); v+=x*al; a+=al; if(a>.97) break; }
          if(a<.02) discard; v/=a; float fade=smoothstep(4.,30.,abs(uEye.y-uCloud-2.))*mix(smoothstep(30.,85.,uEye.y)*.8,1.,up)*smoothstep(8.,40.,length(r)); a=smoothstep(.05,.75,a)*fade*mix(1.,.55,smoothstep(900.,5000.,d)*up); if(up<.5) v=.20+.10*v; vec3 c=run(v,0.); c=mix(c,air(normalize(r)),haze(length(r))*.8); gl_FragColor=vec4(c,a); }` })); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; scene.add(m); L.cloud = m; }

    /* ---------------------------------------------------------------- each frame. eye = camera position, player = who the snow is sharp round */
    const PALE = new THREE.Color(...before('#45588a')), last = new V3(1e9, 0, 0), vel = new V3(); let fresh = true;
    L.update = (eye, player, dt) => {
      const t0 = performance.now(), g = JS.base(eye.x, eye.z), Cl = G.N.ride.cloud, y = eye.y; dt = dt || 0;
      if (dt > 0) { if (last.distanceTo(eye) < 5) { vel.copy(eye).sub(last).divideScalar(Math.max(dt, .004)); X.uVel.value.lerp(vel, Math.min(1, dt * 8)); } else X.uVel.value.set(0, 0, 0); last.copy(eye); }
      const hi = ss(Cl + 6, Cl + 95, y), murk = Math.exp(-Math.pow((y - Cl - 2) / 13, 2)); X.uEye.value.copy(eye); X.uClear.value = Math.max(0, y - g - 4); X.uHigh.value = hi; X.uDip.value = .150 * hi; X.uMurk.value = murk; X.uFar.value = Math.max(60, y) * (1 + 55 * hi * hi);
      const hz = lerp(lerp(.44, .30, ss(15, Cl - 20, y)), .09, ss(Cl, Cl + 80, y)) + murk * 9; S.haze(hz); X.uFog.value = scene.fog.density; scene.fog.color.copy(LOOK.FOG).lerp(PALE, murk);
      // the sharp square leans a little from the player towards the camera, and ahead when riding
      let fx = lerp(player.x, eye.x, .22), fz = lerp(player.z, eye.z, .22); if (Math.hypot(fx - player.x, fz - player.z) > 4) { fx = player.x; fz = player.z; } fx += X.uVel.value.x * .08; fz += X.uVel.value.z * .08;
      passes = 0; refresh(fx, fz, fresh); fresh = false; const t1 = performance.now(); net(S.cam, eye, g); place(player.x, player.z); lights(eye, dt); for (const m of sheets) { m.position.set(Math.round(eye.x / 2) * 2, 0, Math.round(eye.z / 2) * 2); m.visible = y - g < 14; }
      if (fHi >= 0) { for (const a of [fA, fB]) { a.updateRange.offset = fLo * 4; a.updateRange.count = (fHi - fLo + 1) * 4; a.needsUpdate = true; } fLo = 1e9; fHi = -1; } pm2.visible = U.uT.value < fEnd;
      const ff = L.fall.material.uniforms.uFall; ff.value = 1 - ss(Cl - 10, Cl + 25, y); L.fall.visible = ff.value > .01; L.cloud.visible = y > 32; bm.visible = want > 0 && y > Cl + 4 && bn > 0; if (!billionDone()) billionStep(want > 0 && y > Cl - 40 ? 2.5 : .8);
      return L.cost = { pictures: t1 - t0, rest: performance.now() - t1, passes, squares: ni }; };
    L.settle = () => { fresh = true; };
    L._ = { LV, X, JS, trail, prints, snow, TH, LS };
    refresh(0, 0, true); place(0, 0); L.times.make = performance.now() - T0; return L;
  };
})();
