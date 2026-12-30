(function () {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = Math.random, off = a => (rnd() - .5) * a, ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  let R, scene, cam, smoke, bits, rings, wind;
  const uNoise = { value: (() => { const n = 128, d = new Uint8Array(n * n * 4); for (let i = 0; i < d.length; i++) d[i] = rnd() * 256; const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })() };
  const uNow = { value: 0 }, uCamV = { value: V(0, 0, 0) }, uSky = { value: V(1, 1, 1) }, uLight = { value: V(1, 1, 1) }, uFrom = { value: V(0, 1, 0) }, uWind = { value: V(0, 0, -1) }, uGone = { value: 0 }, uFast = { value: 0 };
  const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };
  const flameMat = new THREE.ShaderMaterial(Object.assign({ uniforms: { uTime: CITY.shared.uTime, uDay: CITY.shared.uDay, uNoise } }, OVER, {
    vertexShader: `varying vec3 q,o; varying float far;                                     // place and camera in the flame's own space: y 0 at the nozzle, 1 at the tip; x and z 1 at the widest
      void main(){ vec3 s2=vec3(dot(modelMatrix[0].xyz,modelMatrix[0].xyz),dot(modelMatrix[1].xyz,modelMatrix[1].xyz),dot(modelMatrix[2].xyz,modelMatrix[2].xyz));
        q=position; o=((cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix))/max(s2,vec3(1e-8)); far=sqrt(s2.y/max(s2.x,1e-8)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: STYLE.fireCode + `varying vec3 q,o; varying float far; uniform sampler2D uNoise; uniform float uTime,uDay;
      float wide(float y){ return .26+.62*pow(max(y,0.),.62)*(1.-.45*smoothstep(.7,1.,y)); }
      void main(){ vec3 d=normalize(q-o); float a=max(dot(d.xz,d.xz),1e-5), mid=-dot(q.xz,d.xz)/a, end=d.y>1e-4?(1.-q.y)/d.y:d.y<-1e-4?-q.y/d.y:9.; mid=clamp(mid,0.,end);
        float h=1.25*wide(clamp(q.y+d.y*mid,0.,1.))/sqrt(a); h=1.3*wide(clamp(max(q.y+d.y*(mid-h),q.y+d.y*(mid+h)),0.,1.))/sqrt(a); float t0=max(0.,mid-h), t1=min(end,mid+h), dt=(t1-t0)/12.; if(dt<=0.)discard;
        float dl=length(d*vec3(1.,far,1.))*dt, along=pow(abs(d.y)*far*dt/max(dl,1e-6),2.), seen=1.; vec3 c=vec3(0.); float t=t0+dt*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))+uTime*7.));
        for(int i=0;i<12;i++){ vec3 p=q+d*t; t+=dt; float y=clamp(p.y,0.,1.), r=length(p.xz)/wide(y);
          float n=texture2D(uNoise,vec2(p.x*.045+p.z*.03,y*far*.032-uTime*.36)).r*.65+texture2D(uNoise,vec2(p.z*.09-p.x*.05+.5,y*far*.085-uTime*.95)).g*.45;
          float rough=.25+.95*sqrt(y), body=smoothstep(1.02,.42,r+(n-.52)*rough)*pow(1.-y,.85), core=exp(-r*r*6.)*(1.-smoothstep(.10,.85,y+(n-.5)*.3));
          float cell=abs(fract(y*far*1.02+.1)-.5)*2., bead=smoothstep(0.,.4,1.-r*1.9-cell*.98)*(1.-smoothstep(.25,.72,y));                     // shock diamonds: a row of double cones that stand still in the stream
          vec3 fire=mix(vec3(1.,.52,.10),mix(vec3(1.,.15,.035),vec3(1.,.30,.05),uDay),smoothstep(.12,.9,y+r*.28-(n-.5)*.5)); fire=mix(vec3(.30,.50,1.),fire,smoothstep(.0,.16,y+r*.03));
          vec3 e=fire*body*mix(2.4,3.3,uDay)+vec3(1.,.72,.36)*core*7.*(1.-.4*along)+vec3(1.,.93,.82)*bead*10.*(1.-.65*along); float thick=body*mix(1.1,2.5,uDay)+core*2.+bead*3.;
          c+=e*seen*dl; seen*=exp(-thick*dl); }
        float cover=1.-seen; if(cover+c.r<.004)discard; gl_FragColor=zFire(vec4(c,cover)); }` }));
  const hull = new THREE.CylinderGeometry(1.06, .5, 1, 14, 1).translate(0, .5, 0);
  function flame(len, wide) { const g = new THREE.Group(), m = new THREE.Mesh(hull, flameMat); w = Math.min(len * .22, .5 + wide * .8); m.scale.set(w, len, w); g.add(m); return g; }
  function flock(n, more) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    const at = ['a', 'b', 'c'].map(k => { const x = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); x.array.fill(k === 'a' ? -1e6 : 0); g.setAttribute(k, x); return x; }), [a, b, c] = at.map(x => x.array);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide }, OVER, more))); m.frustumCulled = false; scene.add(m); let next = 0, fresh = 0;
    return { mesh: m, put(x, y, z, vx, vy, vz, life, size, kind, grow) { const i = next * 4; next = (next + 1) % n; fresh++; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = uNow.value; b[i] = vx; b[i + 1] = vy; b[i + 2] = vz; b[i + 3] = life; c[i] = size; c[i + 1] = kind; c[i + 2] = rnd(); c[i + 3] = grow; },
      send() { if (!fresh) return; const from = next - fresh, whole = from < 0; for (const x of at) { x.updateRange.offset = whole ? 0 : from * 4; x.updateRange.count = whole ? -1 : fresh * 4; x.needsUpdate = true; } fresh = 0; } };
  }
  const LIVES = `attribute vec4 a,b,c; uniform float uNow; uniform vec3 uCamV; varying vec2 u; varying float age,kind,seed,fade;
    vec3 where(float t,float drag,float fall){ return a.xyz+b.xyz*(1.-exp(-drag*t))/drag+vec3(0.,-.5*fall*t*t,0.); }`;
  const LINE = `vec4 line(vec3 p,vec3 e,float wide){ vec4 P=viewMatrix*vec4(p,1.),E=viewMatrix*vec4(e,1.); if(P.z>-.4||E.z>-.4) return vec4(0.,0.,2.,1.); vec4 A=projectionMatrix*P,B=projectionMatrix*E; float asp=projectionMatrix[1][1]/projectionMatrix[0][0];
    vec2 d=B.xy/B.w-A.xy/A.w; d.x*=asp; float l=length(d); d=l>1e-5?d/l:vec2(0.,1.); vec4 C=position.x<0.?A:B; float w=max(wide*projectionMatrix[1][1],.0011*C.w); vec2 n=vec2(-d.y,d.x)*position.y*w+d*position.x*w; n.x/=asp; return C+vec4(n,0.,0.); }`;
  function build() {
    smoke = flock(520, { uniforms: { uNow, uCamV, uNoise, uSky, uLight, uFrom },
      vertexShader: LIVES + `uniform vec3 uFrom; varying vec3 sun; void main(){ age=(uNow-a.w)/max(b.w,.001); kind=c.y; seed=c.z; u=position.xy; sun=vec3(0.); fade=0.; if(age<0.||age>=1.){ gl_Position=vec4(0.,0.,2.,1.); return; }
        float t=age*b.w, big=c.x*(.35+c.w*sqrt(age)); vec3 p=where(t,kind<.5?2.6:kind<1.5?1.8:kind<2.5?2.2:1.5,kind<.5?-1.2:kind<1.5?.6:kind<2.5?5.:-4.); vec4 e=viewMatrix*vec4(p,1.); fade=smoothstep(3.5,11.,-e.z); float s=sin(seed*40.+age*(seed-.5)*3.), k=cos(seed*40.+age*(seed-.5)*3.); vec2 at=mat2(k,s,-s,k)*position.xy;
        sun=normalize(mat3(viewMatrix)*uFrom); sun=vec3(sun.x*k+sun.y*s,-sun.x*s+sun.y*k,sun.z); e.xy+=at*big; gl_Position=projectionMatrix*e; if(fade<=0.) gl_Position=vec4(0.,0.,2.,1.); }`,
      fragmentShader: STYLE.fireCode + `uniform sampler2D uNoise; uniform vec3 uSky,uLight; varying vec2 u; varying float age,kind,seed,fade; varying vec3 sun; void main(){ float d=length(u); if(d>1.)discard; vec2 s=vec2(seed*7.,seed*3.); float n=texture2D(uNoise,u*.022+s).r*.6+texture2D(uNoise,u*.055+s.yx).g*.4;
        float cover=smoothstep(1.,.15,d+(n-.45)*.95)*pow(1.-age,1.4)*smoothstep(0.,.05,age)*fade*(kind<.5?.42:kind<1.5?.75:kind<2.5?.36:.8); vec3 nor=normalize(vec3(u+(n-.5)*.8,sqrt(max(.05,1.-d*d))));
        vec3 base=kind<.5?vec3(.62,.58,.60):kind<1.5?vec3(.86,.80,.76):kind<2.5?vec3(1.25,1.4,1.6):vec3(.10,.09,.10); vec3 col=base*(uSky*(.62+.25*nor.y)+uLight*(.18+.82*max(0.,dot(nor,sun)))); if(kind<.5) col+=vec3(1.7,.62,.16)*exp(-age*9.);
        gl_FragColor=zPuff(vec4(col*cover,cover)); }` });
    bits = flock(1400, { uniforms: { uNow, uCamV, uNoise, uSky, uLight },
      vertexShader: LIVES + LINE + `void main(){ age=(uNow-a.w)/max(b.w,.001); kind=c.y; seed=c.z; u=position.xy; fade=1.; if(age<0.||age>=1.){ gl_Position=vec4(0.,0.,2.,1.); return; }
        float t=age*b.w, drag=kind<.5?2.8:kind<1.5?1.3:1.6, fall=kind<.5?1.5:kind<1.5?16.:13., tail=kind<.5?.020:kind<1.5?.040:.030; vec3 p=where(t,drag,fall); if(kind<.5) p+=vec3(sin(t*9.+seed*50.),sin(t*7.+seed*90.),cos(t*8.+seed*70.))*.35*age;
        vec3 e=where(max(0.,t-tail),drag,fall)+uCamV*min(t,tail)*.55; gl_Position=line(p,e,c.x*(1.-age*.6)); }`,
      fragmentShader: `uniform vec3 uSky,uLight; varying vec2 u; varying float age,kind,seed,fade; void main(){ float x=u.x*.5+.5, soft=(1.-u.y*u.y)*smoothstep(1.,.0,x)*smoothstep(-1.,-.9,u.x); vec3 c; float k;
        if(kind<.5){ float hot=1.-age; c=mix(vec3(1.4,.16,.02),vec3(3.2,1.5,.42),hot*hot)*(.65+.35*sin(age*60.+seed*30.)); k=min(1.,hot*2.); } else if(kind<1.5){ c=mix(vec3(3.2,.8,.12),vec3(6.5,4.4,2.1),pow(1.-age,1.5)); k=min(1.,(1.-age)*3.); } else { c=(uSky*.7+uLight*.5)*1.1; k=(1.-age)*.4; }
        k*=soft; gl_FragColor=vec4(c*k,k); }` });
    rings = flock(40, { uniforms: { uNow, uCamV, uNoise, uSky, uLight, uTime: CITY.shared.uTime },
      vertexShader: LIVES + `attribute vec3 d; void main(){ age=(uNow-a.w)/max(b.w,.001); kind=c.y; seed=c.z; u=position.xy; fade=1.; if(age<0.||age>=1.){ gl_Position=vec4(0.,0.,2.,1.); return; } float t=age*b.w, open=1.-pow(1.-age,2.6); vec3 p=a.xyz+b.xyz*t;
        if(kind>.5&&kind<1.5){ vec4 e=viewMatrix*vec4(p,1.); e.xy+=position.xy*c.x*(.6+.4*open); e.z+=.6; gl_Position=projectionMatrix*e; return; }
        vec3 x=normalize(cross(d,abs(d.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), y=cross(d,x); gl_Position=projectionMatrix*viewMatrix*vec4(p+(x*position.x+y*position.y)*c.x*(.2+.8*open),1.); }`,
      fragmentShader: `uniform sampler2D uNoise; uniform vec3 uSky,uLight; varying vec2 u; varying float age,kind,seed,fade; void main(){ float r=length(u); if(r>1.)discard; float an=atan(u.y,u.x), n=texture2D(uNoise,vec2(an*.0497*2.,seed+age*.05)).r, left=1.-age; vec3 c; float k;
        if(kind<.5){ float thin=mix(.30,.07,age); k=smoothstep(thin,0.,abs(r-.86+(n-.5)*.10))*left*left*(.55+.7*n); c=mix(vec3(1.9,.45,.10),vec3(3.6,2.5,1.5),left*left); }
        else if(kind<1.5){ float star=pow(max(0.,1.-r),3.)+.35*pow(max(0.,1.-abs(u.x)*6.-abs(u.y)*.9),2.)+.35*pow(max(0.,1.-abs(u.y)*6.-abs(u.x)*.9),2.); k=star*left; c=vec3(5.,2.8,1.2); gl_FragColor=vec4(c*k,min(1.,k)); return; }
        else { k=smoothstep(.45,0.,abs(r-.62+(n-.5)*.3))*left*left*.38; c=vec3(.66,.60,.56)*(uSky*.6+uLight*.6); } gl_FragColor=vec4(c*k,min(1.,k)); }` });
    const dirs = new THREE.InstancedBufferAttribute(new Float32Array(40 * 3), 3); rings.mesh.geometry.setAttribute('d', dirs); const put = rings.put; let ri = 0; rings.put = (x, y, z, vx, vy, vz, life, size, kind, dx, dy, dz) => { dirs.array[ri * 3] = dx; dirs.array[ri * 3 + 1] = dy; dirs.array[ri * 3 + 2] = dz; dirs.needsUpdate = true; ri = (ri + 1) % 40; put(x, y, z, vx, vy, vz, life, size, kind, 0); };
    const W = 110, g = new THREE.InstancedBufferGeometry(), w = new Float32Array(W * 4); for (let i = 0; i < W; i++) w.set([rnd() * 6.283, 3.2 + rnd() * rnd() * 11, rnd(), rnd()], i * 4); g.setAttribute('position', smoke.mesh.geometry.attributes.position); g.setIndex(smoke.mesh.geometry.index); g.setAttribute('a', new THREE.InstancedBufferAttribute(w, 4)); g.instanceCount = W;
    wind = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { uWind, uGone, uFast, uSky, uCam: CITY.shared.uCam } }, OVER, {
      vertexShader: 'attribute vec4 a; uniform vec3 uWind,uCam; uniform float uGone,uFast; varying vec2 u; varying float k;' + LINE + `void main(){ u=position.xy; float s=mod(a.z*70.-uGone*(.9+.3*a.w),70.)-2.; vec3 x=normalize(cross(uWind,vec3(0.,1.,.01))), y=cross(x,uWind), p=uCam+uWind*s+(x*cos(a.x)+y*sin(a.x))*a.y;
        k=uFast*smoothstep(.22,.6,a.y/max(s,.1))*smoothstep(68.,50.,s)*step(a.w,.35+uFast*.7); gl_Position=k<.01?vec4(0.,0.,2.,1.):line(p,p+uWind*(1.5+uFast*3.5),.011); }`,
      fragmentShader: 'uniform vec3 uSky; varying vec2 u; varying float k; void main(){ float o=k*(1.-u.y*u.y)*(1.-u.x*u.x)*.6; gl_FragColor=vec4(mix(uSky,vec3(1.),.6)*o,o*.8); }' }))); wind.frustumCulled = false; wind.renderOrder = 3; scene.add(wind);
    smoke.mesh.renderOrder = 1; rings.mesh.renderOrder = bits.mesh.renderOrder = 2;
  }
  function puff(at, v, s) {
    if (s < 1.1) { spark(at[0], at[1], at[2], v[0], v[1], v[2]); return; }
    if (rnd() < .4) smoke.put(at[0], at[1], at[2], v[0] * .9, v[1] * .9, v[2] * .9, .7 + rnd() * .5, s * .55, 0, 1.3 + rnd());
    if (rnd() < .75) bits.put(at[0], at[1], at[2], v[0] + off(7), v[1] + off(7) + 1, v[2] + off(7), .3 + rnd() * .55, .022 + rnd() * .03, 0, 0);
  }
  function splash(p, R, N, v, w, hard, dt) {
    for (const s of [-1, 1]) { const x = p[0] + R[0] * s * w, y = p[1] + R[1] * s * w, z = p[2] + R[2] * s * w;
      for (let i = many(62 * hard, dt); i > 0; i--) { const o = s * (4 + rnd() * 9) * (.5 + hard * .5), u = (4 + rnd() * 9) * (.4 + hard * .6); smoke.put(x, y, z, v[0] * .72 + R[0] * o + N[0] * u + off(2), v[1] * .72 + R[1] * o + N[1] * u, v[2] * .72 + R[2] * o + N[2] * u + off(2), .45 + rnd() * .45, 1 + hard * .7, 2, 1.8 + rnd()); }
      for (let i = many(420 * hard, dt); i > 0; i--) { const o = s * (3 + rnd() * 13), u = 3 + rnd() * 9; bits.put(x, y, z, v[0] * .7 + R[0] * o + N[0] * u + off(4), v[1] * .7 + R[1] * o + N[1] * u, v[2] * .7 + R[2] * o + N[2] * u + off(4), .4 + rnd() * .5, .018 + rnd() * .03, 2, 0); } }
  }
  function spark(x, y, z, vx, vy, vz) { bits.put(x, y, z, vx, vy + 2, vz, .2 + rnd() * .45, .022 + rnd() * .03, 1, 0); if (rnd() < .06) smoke.put(x, y, z, vx * .5, vy * .3 + 1, vz * .5, .6, .5, 0, 1.4); }
  const was = new WeakMap(), P = [0, 0, 0], Q = [0, 0, 0], B = [0, 0, 0], lights = [], spot = V(0, 0, 0), J = PHYS.JETS.filter(j => j.kind !== 'tilt'), at = (k, l, out) => { const A = k.A, p = k.p; for (let i = 0; i < 3; i++) out[i] = p[i] + A[0][i] * l[0] + A[1][i] * l[1] + A[2][i] * l[2]; return out; }, way = (k, d, out) => { const A = k.A; for (let i = 0; i < 3; i++) out[i] = A[0][i] * d[0] + A[1][i] * d[1] + A[2][i] * d[2]; return out; };
  const heat = Array.from({ length: 6 }, () => new THREE.Vector4()), warm = { n: 0 }, hv = V(0, 0, 0);
  const many = (rate, dt) => { const x = rate * dt; return Math.floor(x) + (rnd() < x % 1 ? 1 : 0); };
  function watch(k, f, dt, wet) {
    let o = was.get(k); if (!o) was.set(k, o = { on: {}, air: 0, vn: 0 }); if (k.away || k.hid || !k.A || !k.f) { o.air = 0; return; }
    const v = k.v, N = k.f.N, vn = v[0] * N[0] + v[1] * N[1] + v[2] * N[2], sp = Math.hypot(v[0], v[1], v[2]), far = spot.set(k.p[0], k.p[1], k.p[2]).distanceTo(f.eye); if (far > 260) return;
    for (const j of J) { const on = k.jets[j.on], n = j.on + j.at[0] + j.at[2]; if (on) { at(k, j.at, P); way(k, j.dir, Q);
        if (!o.on[n]) { const big = j.kind === 'side' ? 2.6 : j.kind === 'jump' ? 3.8 : 3, x = P[0] + Q[0] * .8, y = P[1] + Q[1] * .8, z = P[2] + Q[2] * .8; rings.put(x, y, z, v[0] + Q[0] * 11, v[1] + Q[1] * 11, v[2] + Q[2] * 11, .34, big, 0, Q[0], Q[1], Q[2]); rings.put(x, y, z, v[0] + Q[0] * 4, v[1] + Q[1] * 4, v[2] + Q[2] * 4, .13, big * .9, 1, Q[0], Q[1], Q[2]);
          for (let i = 0; i < 9; i++) bits.put(P[0], P[1], P[2], v[0] + Q[0] * 26 + off(22), v[1] + Q[1] * 26 + off(22), v[2] + Q[2] * 26 + off(22), .25 + rnd() * .35, .025 + rnd() * .025, 0, 0);
          if (j.kind === 'jump' && k.wheels) { at(k, [0, -1.3, j.at[2]], P); rings.put(P[0], P[1], P[2], v[0] * .6, v[1] * .6, v[2] * .6, .55, 6, 2, N[0], N[1], N[2]); for (let i = 0; i < 7; i++) smoke.put(P[0] + off(2), P[1], P[2] + off(2), v[0] * .7 + off(26), v[1] * .7 + 2, v[2] * .7 + off(26), .8 + rnd() * .5, 1, 1, 1.8); } }
        if (j.kind !== 'jump') strike(k, j, f.all, dt);
        if (j.kind === 'boost' || j.kind === 'reverse') for (let i = many(70, dt); i > 0; i--) { const b = 2 + rnd() * 11; bits.put(P[0] + Q[0] * b, P[1] + Q[1] * b, P[2] + Q[2] * b, v[0] * .55 + Q[0] * 12 + off(9), v[1] * .55 + Q[1] * 12 + off(9) + 2, v[2] * .55 + Q[2] * 12 + off(9), .5 + rnd() * .9, .02 + rnd() * .035, 0, 0); }
        if (k === f.you && warm.n < 6 && far < 45) { hv.set(P[0], P[1], P[2]).project(cam); if (hv.z < 1) { const h = heat[warm.n]; h.x = hv.x * .5 + .5; h.y = hv.y * .5 + .5; const l = NUM[j.kind].reach * .75; hv.set(P[0] + Q[0] * l, P[1] + Q[1] * l, P[2] + Q[2] * l).project(cam); if (hv.z < 1) { h.z = hv.x * .5 + .5; h.w = hv.y * .5 + .5; warm.n++; } } } }
      o.on[n] = on; }
    if (k.wheels === 0) { o.air += dt; o.vn = Math.min(vn, o.air < .1 ? 0 : o.vn); } else { if (o.air > .22 && k.wheels > 1 && !k.lost) { const hard = Math.min(1, (-o.vn - 1.5) / 11); if (hard > .08) { at(k, [0, -1.25, 0], P); rings.put(P[0], P[1], P[2], v[0] * .9, v[1] * .9, v[2] * .9, .55, 5 + hard * 6, 2, N[0], N[1], N[2]);
          for (const w of PHYS.WHEELS) { at(k, [w[0] * 1.1, -1.2, w[2]], P); const side = Math.sign(w[0]); for (let i = 0; i < 5 + hard * 9; i++) { const s = side * (3 + rnd() * 13 * hard), up = 1 + rnd() * 4 * hard; smoke.put(P[0], P[1], P[2], v[0] * .96 + k.A[0][0] * s + N[0] * up + off(4), v[1] * .96 + k.A[0][1] * s + N[1] * up, v[2] * .96 + k.A[0][2] * s + N[2] * up + off(4), .7 + rnd() * .7, 1 + hard * .9, 1, 1.7 + rnd()); }
            for (let i = 0; i < hard * 14; i++) spark(P[0], P[1], P[2], v[0] * .9 + k.A[0][0] * side * rnd() * 9 + off(8), v[1] * .7 + rnd() * 6 * hard, v[2] * .9 + k.A[0][2] * side * rnd() * 9 + off(8)); } } } o.air = 0; o.vn = 0; }
    if (wet > .15 && k.wheels && sp > 12 && far < 130) for (const w of PHYS.WHEELS) { if (w[2] < 0 && rnd() < .5) continue; at(k, [w[0] * 1.15, -1.15, w[2] + .5], P); const s = Math.sign(w[0]), z = sp / 46;
        for (let i = many(26 * wet * z, dt); i > 0; i--) smoke.put(P[0], P[1], P[2], v[0] * .86 + k.A[0][0] * s * 2.5 + off(4), v[1] * .72 + 2 + rnd() * 3, v[2] * .86 + k.A[0][2] * s * 2.5 + off(4), .5 + rnd() * .45, .6, 2, 1.6 + rnd());
        for (let i = many(55 * wet * z, dt); i > 0; i--) { const x = s * (1 + rnd() * 6); bits.put(P[0], P[1], P[2], v[0] * .85 + k.A[0][0] * x + off(5), v[1] * .7 + 2 + rnd() * 6, v[2] * .85 + k.A[0][2] * x + off(5), .25 + rnd() * .3, .012 + rnd() * .014, 2, 0); } }
  }
  function strike(k, j, all, dt) {
    const reach = NUM[j.kind].reach; for (const o of all) { if (o === k || o.away || o.ghost || !o.A || Math.abs(o.p[0] - k.p[0]) + Math.abs(o.p[1] - k.p[1]) + Math.abs(o.p[2] - k.p[2]) > reach * 1.7 + 9) continue; let best = 1e9;
      for (const b of PHYS.BALLS) { at(o, b, B); const x = B[0] - P[0], y = B[1] - P[1], z = B[2] - P[2], far = x * Q[0] + y * Q[1] + z * Q[2]; if (far < 0 || far > reach || far > best) continue; if (Math.hypot(x - Q[0] * far, y - Q[1] * far, z - Q[2] * far) < PHYS.BALL + .5 + far * .1) best = far; } if (best > reach) continue;
      const d = Math.max(.2, best - PHYS.BALL - .1), x = P[0] + Q[0] * d, y = P[1] + Q[1] * d, z = P[2] + Q[2] * d, v = o.v, hard = 1 - best / reach * .7; for (let i = many(190 * hard, dt); i > 0; i--) { const a = off(26), b = off(26), c = off(26), w = a * Q[0] + b * Q[1] + c * Q[2] + 5; bits.put(x, y, z, v[0] * .94 + a - Q[0] * w, v[1] * .94 + b - Q[1] * w + 2, v[2] * .94 + c - Q[2] * w, .2 + rnd() * .4, .025 + rnd() * .035, rnd() < .5 ? 1 : 0, 0); }
      for (let i = many(26 * hard, dt); i > 0; i--) smoke.put(x + off(1), y + off(1), z + off(1), v[0] * .97 + off(13), v[1] * .97 + 3 + off(8), v[2] * .97 + off(13), .5 + rnd() * .5, .8, 0, 1.6); if (rnd() < dt * 26) rings.put(x + off(.7), y + off(.7), z + off(.7), v[0], v[1], v[2], .11, 1.5 + hard * 1.3, 1, Q[0], Q[1], Q[2]); }
  }
  function grind(a, b, dt) {
    if (a.away || b.away || a.ghost || b.ghost || Math.abs(a.p[0] - b.p[0]) + Math.abs(a.p[1] - b.p[1]) + Math.abs(a.p[2] - b.p[2]) > 14) return; const near = PHYS.BALL * 2 + .2, rub = Math.hypot(a.v[0] - b.v[0], a.v[1] - b.v[1], a.v[2] - b.v[2]); let n = 0;
    for (const i of PHYS.BALLS) { at(a, i, P); for (const j of PHYS.BALLS) { at(b, j, Q); if (Math.hypot(P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]) > near || n++ > 2) continue; const x = (P[0] + Q[0]) / 2, y = (P[1] + Q[1]) / 2, z = (P[2] + Q[2]) / 2;
      for (let m = many(190 + rub * 70, dt); m > 0; m--) { const h = rnd() * 1.5, U = a.f.N; spark(x + U[0] * h + off(1), y + U[1] * h, z + U[2] * h + off(1), a.v[0] * .85 + off(17), a.v[1] * .85 + off(9) + h * 5, a.v[2] * .85 + off(17)); }; } }
  }
  let kick = 0, seenAt = null, flick = 1;
  function frame(f) {
    const dt = Math.min(.05, f.dt), y = f.you, now = WORLD.now, sp = Math.hypot(y.v[0], y.v[1], y.v[2]), mine = f.eye.distanceTo(f.p) < 45 && !y.lost, wet = CITY.shared.uRain.value; uNow.value += dt; cam.updateMatrixWorld(); if (y.f) roadUp.set(...y.f.N);
    if (!seenAt) seenAt = f.eye.clone(); if (dt > .001) { uCamV.value.copy(f.eye).sub(seenAt).divideScalar(dt); if (uCamV.value.lengthSq() > 14400) uCamV.value.set(0, 0, 0); } seenAt.copy(f.eye);
    uSky.value.set(...now.sky).multiplyScalar(now.fill); uLight.value.set(...now.light).multiplyScalar(now.strength * .75); uFrom.value.set(...now.from).normalize();
    warm.n = 0; for (const k of f.all) watch(k, f, dt, wet); for (let i = 0; i < f.all.length; i++) for (let j = i + 1; j < f.all.length; j++) grind(f.all[i], f.all[j], dt);
    kick += ((mine && y.jets.boost ? 1 : 0) - kick) * Math.min(1, dt * 7); uFast.value += ((mine ? ease(39, 56, sp) * .38 + kick * .55 : 0) - uFast.value) * Math.min(1, dt * 5); uGone.value += sp * dt; if (sp > 5) uWind.value.lerp(spot.set(...y.v).divideScalar(sp), Math.min(1, dt * 8)).normalize(); wind.visible = uFast.value > .02;
    flick = .82 + rnd() * .36; const j = y.jets; let x = 0, z = 0, d = 0, n = 0; if (j.frontLeft) { x--; z--; n++; } if (j.backLeft) { x--; z++; n++; } if (j.frontRight) { x++; z--; n++; } if (j.backRight) { x++; z++; n++; } if (n && !x) x = j.backLeft ? -n : n; if (j.jump) { d = 1; n += 2; }
    const glow = (l, on, a, b, c) => { l.intensity += ((mine ? on : 0) * flick - l.intensity) * Math.min(1, dt * (on ? 30 : 14)); if (l.intensity < .004) l.intensity = 0; if (on) { at(y, [a, b, c], P); l.position.set(P[0], P[1], P[2]); } };
    glow(lights[0], n ? .8 + n * .3 : 0, n ? x / n * 5.5 : 0, d ? -.9 : 1.1, n ? z / n * 2.4 : 0); glow(lights[1], j.boost || j.reverse ? .75 : 0, 0, .3, j.boost ? 12 : -12);
    smoke.send(); bits.send(); rings.send();
  }
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const pass = (uniforms, fragmentShader, more) => { const m = new THREE.Mesh(tri, new THREE.ShaderMaterial(Object.assign({ depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; ' + fragmentShader }, more))); m.frustumCulled = false; const s = new THREE.Scene(); s.autoUpdate = false; s.add(m); return { s, u: uniforms }; };
  const T = () => ({ value: null }), px = () => ({ value: new THREE.Vector2() }), num = v => ({ value: v });
  const first = pass({ t: T(), px: px(), low: num(.7) }, `uniform sampler2D t; uniform vec2 px; uniform float low; vec3 one(vec2 o){ vec3 c=min(texture2D(t,u+o*px).rgb,vec3(9.)); float m=max(c.r,max(c.g,c.b)); if(low<0.) return c/1.35; return c*(max(0.,m-low)/max(m,.001))/(1.+m*.35); }
    void main(){ gl_FragColor=vec4((one(vec2(0.))*2.+one(vec2(-1.,-1.))+one(vec2(1.,-1.))+one(vec2(-1.,1.))+one(vec2(1.,1.)))/6.*1.35,1.); }`);
  const down = pass({ t: T(), px: px() }, 'uniform sampler2D t; uniform vec2 px; void main(){ gl_FragColor=vec4((texture2D(t,u).rgb*4.+texture2D(t,u-px).rgb+texture2D(t,u+px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb)/8.,1.); }');
  const up = pass({ t: T(), px: px(), k: num(1) }, `uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,u+vec2(-2.,0.)*px).rgb+texture2D(t,u+vec2(2.,0.)*px).rgb+texture2D(t,u+vec2(0.,2.)*px).rgb+texture2D(t,u+vec2(0.,-2.)*px).rgb+2.*(texture2D(t,u-px).rgb+texture2D(t,u+px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb); gl_FragColor=vec4(c/12.*k,1.); }`,
    { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  const last = pass({ t: T(), b: T(), uNoise, uTime: CITY.shared.uTime, bloom: num(.6), kick: num(0), wet: num(0), asp: num(1), hot: num(0), heat: { value: heat }, seed: num(0) }, `
    uniform sampler2D t,b,uNoise; uniform float uTime,bloom,kick,wet,asp,seed; uniform int hot; uniform vec4 heat[6];
    vec2 drops(vec2 p,float size,float n){ vec2 q=p*size; q.y+=uTime*.12*n; vec2 id=floor(q), f=fract(q)-.5; vec4 r=texture2D(uNoise,(id+.5)/128.*vec2(7.,3.)+n*.37); float life=fract(uTime*(.16+.2*r.z)+r.w); vec2 o=f-(r.xy-.5)*.55-vec2(0.,-.35*life*life*r.z); o.y*=.8;
      float d=length(o), big=.05+.13*r.z*step(.62,r.w); return o*smoothstep(big,big*.35,d)*smoothstep(0.,.06,life)*(1.-life)*step(.62,r.w)*(1./max(big,.01))*.085; }   // a drop shows the picture behind it bent
    void main(){ vec2 p=u, c=u-.5; float edge=smoothstep(.36,.86,length(c*vec2(1.,.9))*1.25);
      for(int i=0;i<6;i++){ if(i>=hot)break; vec2 A=heat[i].xy, B=heat[i].zw-A, q=u-A; q.x*=asp; B.x*=asp; float l=max(length(B),.0001), k=clamp(dot(q,B)/(l*l),0.,1.2), d=length(q-B*k)/(.012+l*.10*(.35+k)); float w=exp(-d*d)*(1.-smoothstep(.75,1.2,k))*smoothstep(.02,.3,k)*min(1.,l*9.); if(w>.01){ vec2 n=texture2D(uNoise,vec2(u.x*asp,u.y)*.45+vec2(0.,-uTime*.6)).rg+texture2D(uNoise,vec2(u.x*asp,u.y)*.9+vec2(.3,-uTime*1.1)).ba-1.; p+=n*w*.0012; } } // hot air shivers
      vec2 bend=vec2(0.); if(wet>.03){ vec2 a=vec2(u.x*asp,u.y); bend=(drops(a,7.,1.)+drops(a+.37,13.,2.)*.7)*smoothstep(.12,.55,length(c))*wet; p-=bend; }
      vec3 col; if(kick>.01&&edge>.002){ vec2 d=c*edge*kick*.024; float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 sum=vec3(0.),all=vec3(0.); for(int i=0;i<8;i++){ float f=(float(i)+j)/8.; vec3 w=vec3(1.-.62*f,.72-abs(f-.5)*.4,.38+.62*f); sum+=texture2D(t,p-d*f).rgb*w; all+=w; } col=sum/all; } else col=texture2D(t,p).rgb;   // only while boosting: the edges rush, and their colours part a little
      vec3 g=texture2D(b,p).rgb*bloom; col=max(col,0.); col+=g*(1.-.55*clamp(max(col.r,max(col.g,col.b)),0.,1.)); col+=length(bend)*.9*wet;
      // the colour curve: below .8 nothing is squeezed; above, brightness bends over softly, keeps its colour, and only the very hottest goes white
      float m=max(col.r,max(col.g,col.b)); if(m>.8){ float x=(m-.8)/.2, f=.8+.2*x/pow(1.+x*x*x,.3333); col*=f/m; col=mix(col,vec3(f),smoothstep(1.15,4.5,m)*.86); }
      vec3 s=col*col*(3.-2.*col); col=mix(col,s,.20); float y=dot(col,vec3(.299,.587,.114)); col=mix(vec3(y),col,1.12);
      col*=1.-.26*smoothstep(.36,.86,length(c*vec2(1.,.9))); col+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))+seed))-.5)/255.; gl_FragColor=vec4(col,1.); }`);
  const own = STYLE.post ? pass({ t: T(), b: T(), uNoise, px: px(), tanf: px(), uTime: CITY.shared.uTime, bloom: num(0), kick: num(0), wet: num(0), asp: num(1), seed: num(0), day: CITY.shared.uDay, rot: { value: new THREE.Matrix3() }, pos: { value: V(0, 0, 0) }, up: { value: V(0, 1, 0) }, air: { value: V(0, 0, 0) }, size: num(1), pool: STYLE.pools || num(0), rain: CITY.shared.uRain }, STYLE.POST + STYLE.post) : null, roadUp = V(0, 1, 0);
  function finish(cam, now) { const u = own.u, k = Math.tan(cam.fov * Math.PI / 360); u.t.value = main.texture; u.b.value = chain[STYLE.blur ? Math.min(2, chain.length - 1) : 0].texture; u.px.value.set(1 / main.width, 1 / main.height); u.tanf.value.set(k * cam.aspect, k); u.bloom.value = now.bloom * .52; u.kick.value = kick; u.asp.value = W / H; u.seed.value = rnd(); u.rot.value.setFromMatrix4(cam.matrixWorld); u.pos.value.copy(cam.position); u.up.value.copy(roadUp).applyMatrix3(new THREE.Matrix3().copy(u.rot.value).transpose()); u.air.value.set(...now.low).multiplyScalar(.8); u.size.value = H / 850; draw(own, null); }
  let main = null, chain = [], W = 0, H = 0, fine = true, half = false; const top = new THREE.Scene(), dim = new THREE.Vector2();
  function targets() {
    R.getDrawingBufferSize(dim); const w = Math.max(8, dim.x), h = Math.max(8, dim.y), start = level().bloom || (STYLE.post ? 4 : 0), rows = STYLE.rows; if (main && w === W && h === H && chain.first === start) return; W = w; H = h; drop();
    const type = half ? THREE.HalfFloatType : THREE.UnsignedByteType, soft = { type, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    main = rows ? new THREE.WebGLRenderTarget(Math.round(rows * w / h), rows, Object.assign({ stencilBuffer: true }, soft, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })) : new THREE.WebGLMultisampleRenderTarget(w, h, Object.assign({ stencilBuffer: true }, soft)); main.samples = w * h < 3.4e6 ? 4 : 2; main.fresh = true;
    chain = []; chain.first = start; for (let i = 0, k = start; i < (start > 2 ? 5 : 6) && Math.min(w, h) / k > 6; i++, k *= 2) chain.push(new THREE.WebGLRenderTarget(Math.ceil(w / k), Math.ceil(h / k), Object.assign({ depthBuffer: false, stencilBuffer: false }, soft)));
  }
  function drop() { if (main) main.dispose(); for (const c of chain) c.dispose(); main = null; chain = []; }
  const draw = (p, to) => { R.setRenderTarget(to); R.render(p.s, flat); };
  function render(scene, cam) {
    pace(); lift(scene); const l = level(); if (!fine || !l.bloom && !own) { clock(true); R.setRenderTarget(null); R.render(scene, cam); signs(cam); clock(false); return; }
    targets(); clock(true); R.setRenderTarget(main); R.render(scene, cam); if (main.fresh) { main.fresh = false; main.depthBuffer = main.stencilBuffer = false; }
    const now = WORLD.now, was = R.autoClear, count = R.info.autoReset; R.autoClear = false; R.info.autoReset = false;
    const light = !own || now.bloom > 0; if (light) { first.u.t.value = main.texture; first.u.px.value.set((l.bloom || 4) / 4 / W, (l.bloom || 4) / 4 / H).multiplyScalar(1.5); first.u.low.value = STYLE.blur ? -1 : .66 + .32 * now.day; draw(first, chain[0]);
    for (let i = 1; i < chain.length; i++) { down.u.t.value = chain[i - 1].texture; down.u.px.value.set(1 / chain[i - 1].width, 1 / chain[i - 1].height); draw(down, chain[i]); }
    if (!STYLE.blur) for (let i = chain.length - 1; i > 0; i--) { up.u.t.value = chain[i].texture; up.u.px.value.set(.5 / chain[i].width, .5 / chain[i].height); up.u.k.value = .92; draw(up, chain[i - 1]); } }
    if (own) finish(cam, now); else { const u = last.u; u.t.value = main.texture; u.b.value = chain[0].texture; u.bloom.value = now.bloom * .52; u.kick.value = kick; u.wet.value = Math.max(0, CITY.shared.uRain.value - .25) * 1.1; u.asp.value = W / H; u.hot.value = warm.n; u.seed.value = rnd(); draw(last, null); }
    R.autoClear = was; signs(cam); R.info.autoReset = count; clock(false);
  }
  let lifted = 0; function lift(scene) { if (lifted === scene.children.length) return; for (const m of scene.children.filter(m => m.isMesh && m.renderOrder === 5 && m.material.depthTest === false)) top.add(m); lifted = scene.children.length; }
  function signs(cam) { if (!top.children.some(m => m.visible)) return; const was = R.autoClear, count = R.info.autoReset; R.autoClear = R.info.autoReset = false; R.render(top, cam); R.autoClear = was; R.info.autoReset = count; }
  let steps = [], step = 0, sum = 0, frames = 0, lastAt = 0, wait = 0, good = 0, patience = 20, tried = 0, before = 0, gpu = 0, ext = null, asked = null, asking = false;
  const level = () => steps[step], SLOW = 1000 / 55;
  function plan(best) { steps = []; for (let r = best; r > .76; r *= .84) steps.push({ dots: Math.max(.75, r), bloom: 2 }); steps.push({ dots: .75, bloom: 2 }, { dots: .75, bloom: 4 }, { dots: .75, bloom: 0 }); if (best < .75) steps = [{ dots: best, bloom: 2 }, { dots: best, bloom: 4 }, { dots: best, bloom: 0 }]; }
  function go(n) { n = Math.max(0, Math.min(steps.length - 1, n)); if (n === step) return; step = n; if (R.getPixelRatio() !== level().dots) R.setPixelRatio(level().dots); if (!level().bloom) drop(); sum = frames = 0; wait = 45; }
  function clock(begin) {
    if (!ext) return; const gl = R.getContext(); if (begin) { if (asked) { if (gl.getQueryParameter(asked, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(asked, gl.QUERY_RESULT) / 1e6; gpu += (Math.min(ms, 40) - gpu) * .1; } gl.deleteQuery(asked); asked = null; } return; } asked = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, asked); asking = true; } else if (asking) { gl.endQuery(ext.TIME_ELAPSED_EXT); asking = false; }
  }
  function pace(at) {
    const t = at === undefined ? performance.now() : at, ms = t - lastAt; lastAt = t; if (at === undefined && globalThis.G && (G.manual || FX.fixed)) return; if (ms > 250 || ms <= 0 || document.hidden) { sum = frames = 0; wait = Math.max(wait, 20); return; } if (wait > 0) { wait--; return; }
    sum += ms; frames++; if (sum < 2000) return; const mean = sum / frames; sum = frames = 0;
    if (mean > SLOW) { good = 0;
      if (tried > 0) { patience = Math.min(600, patience * 2); tried = 0; before = 0; go(step + 1); return; }
      if (before && step >= before.step + 3 && mean > before.mean * .94) { const b = before.step; before = 0; patience = 90; wait = 0; go(b); hold = t + 90000; return; }
      if (t < hold) return; if (!before) before = { step, mean }; go(step + 1); return; }
    before = 0; good += 2; if (tried > 0 && good >= 10) { tried = 0; patience = Math.max(20, patience * .7); }
    const room = gpu ? gpu < 8.5 : mean < 12; if (step > 0 && good >= (room ? patience : patience * 3)) { good = 0; tried = step; go(step - 1); }
  }
  let hold = 0;
  function start(r, sc, c) {
    R = r; scene = sc; cam = c; build(); const gl = R.getContext(); fine = R.capabilities.isWebGL2; half = fine && R.extensions.has('EXT_color_buffer_float'); ext = fine ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null; plan(R.getPixelRatio());
    for (const col of [0xff8a3c, 0xffb070]) { const l = new THREE.PointLight(col, 0, 26, 1.4); lights.push(l); scene.add(l); }
  }
  function size() { sum = frames = 0; wait = 20; if (fine && level().bloom) targets(); }
  globalThis.FX = { black: (p, v, life, size) => smoke.put(p[0], p[1], p[2], v[0], v[1], v[2], life, size, 3, 1.8), start, size, flame, flameMat, puff, splash, frame, render, quality(n, dots) { tried = before = good = hold = 0; patience = 20; go(n); if (dots) R.setPixelRatio(dots); }, state: () => ({ step, steps: steps.length, dots: R.getPixelRatio(), bloom: level().bloom, gpu, half, w: W, h: H, patience }), pace };
})();
