(function () {
  const T = TRACK;
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const HAZE = `
    uniform vec3 uCam,uSkyLow,uSkyMid,uSkyTop,uSkyDeep,uSunDir,uSunCol; uniform float uTime,uFog,uSink,uDay,uLit;
    vec3 skyAt(vec3 d){ float h=d.y; vec3 c=h>0.?mix(uSkyLow,mix(uSkyMid,uSkyTop,smoothstep(.16,.75,h)),smoothstep(0.,.24,h)):mix(uSkyLow,uSkyDeep,smoothstep(0.,.4,-h));
      float sun=max(0.,dot(d,uSunDir)); return c+uSunCol*(pow(sun,9.)*.28+pow(sun,220.)*.9); }
    vec3 haze(vec3 col, vec3 w){ vec3 v=w-uCam; float d=length(v); float deep=smoothstep(-20.,-330.,w.y)*uSink;
      float f=1.-exp(-d*uFog-d*deep*.0035-deep*1.3); vec3 dir=v/d; dir.y=clamp(dir.y,-.3,.35); return mix(col,skyAt(normalize(dir)),clamp(f,0.,1.)); }`, HAZE1 = STYLE.haze(HAZE);
  const vec = () => ({ value: new THREE.Vector3() }), num = v => ({ value: v });
  const shared = { uCam: vec(), uTime: num(0), uRain: num(0), uDrop: { value: new THREE.Vector3(0, -1, 0) }, uSkyLow: vec(), uSkyMid: vec(), uSkyTop: vec(), uSkyDeep: vec(), uSunDir: vec(), uSunCol: vec(), uFog: num(.00105), uSink: num(1), uDay: num(0), uLit: num(1), uRoad: vec(), uGrain: { value: STYLE.grain } };
  function build(scene) {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: shared,
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: HAZE1 + 'varying vec3 d; void main(){ gl_FragColor=vec4(zSky(normalize(d)),1.); }' }));
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
    if (T.arena) return;
    const spots = [], cell = 62;
    const line = []; for (let s = 0; s < T.LEN; s += 10) { const p = T.point(s, 0); line.push([p[0], p[2], p[1], 30]); const q = T.point(s, T.street(s)); line.push([q[0], q[2], q[1], 46]); }
    const xs = line.map(p => p[0]), zs = line.map(p => p[1]), OUT = 850, own = PLACES.claimed().concat(WORLD.claims());
    for (let x = Math.min(...xs) - OUT; x <= Math.max(...xs) + OUT; x += cell) for (let z = Math.min(...zs) - OUT; z <= Math.max(...zs) + OUT; z += cell) {
      const px = x + (rnd() - .5) * 20, pz = z + (rnd() - .5) * 20, w = 24 + rnd() * 26, dp = 24 + rnd() * 26, reach = Math.hypot(w, dp) / 2; if (own.some(o => Math.hypot(o[0] - px, o[1] - pz) < o[2] + reach)) continue;
      let away = 1e9, low = 1e9; for (const p of line) { const d = Math.hypot(p[0] - px, p[1] - pz) - reach - p[3]; if (d < 0) low = Math.min(low, p[2]); away = Math.min(away, d); }
      let top; if (away < 0) { away = 0; top = low - 42 - rnd() * 90; } else { away += 18; top = -20 + Math.pow(rnd(), 1.6) * 230 + Math.min(away, 700) * .16; }
      const c = rnd(); spots.push([px, pz, w, dp, top, c]);
      if (rnd() < .55) spots.push([px + (rnd() - .5) * 8, pz + (rnd() - .5) * 8, w * (.45 + rnd() * .3), dp * (.45 + rnd() * .3), top + (away < 17 ? 12 : 14 + rnd() * 60), c]);
      if (away > 17 && rnd() < .3) spots.push([px, pz, 2.2, 2.2, top + 50 + rnd() * 90, c]);
    }
    const box = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(); g.index = box.index; g.attributes.position = box.attributes.position; g.attributes.normal = box.attributes.normal;
    const at = new Float32Array(spots.length * 4), size = new Float32Array(spots.length * 2), BASE = -520; for (const b of spots) SCENERY.put([b[0], (b[4] + BASE) / 2, b[1]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [b[2] / 2, (b[4] - BASE) / 2, b[3] / 2]);
    spots.forEach((b, i) => { at.set([b[0], b[4], b[1], b[5]], i * 4); size.set([b[2], b[3]], i * 2); });
    g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('size', new THREE.InstancedBufferAttribute(size, 2)); g.instanceCount = spots.length;
    const towers = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: shared,
      vertexShader: `attribute vec4 at; attribute vec2 size; varying vec3 w,n; varying float r,top; varying vec2 across;
        void main(){ float h=at.y-(${BASE.toFixed(1)}); w=vec3(at.x+position.x*size.x,${BASE.toFixed(1)}+(position.y+.5)*h,at.z+position.z*size.y); n=normal; r=at.w; top=at.y;
          across=abs(n.x)>.5?vec2(position.z,size.y):vec2(position.x,size.x); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: HAZE1 + `varying vec3 w,n; varying float r,top; varying vec2 across;
        float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        void main(){ vec3 base=mix(mix(vec3(.13,.10,.20),vec3(.21,.16,.27),r),mix(vec3(.74,.77,.82),vec3(.9,.89,.86),r),uDay); float sun=max(0.,dot(n,normalize(uSunDir+vec3(0.,.23,0.)))); vec3 c=base*(.55+.5*max(0.,n.y))+uSunCol*vec3(.75,.6,.8)*sun*.38; c=zFar(base,c,n);
          if(abs(n.y)<.5){ float u=across.x*across.y, dist=length(w-uCam), soft=1.-smoothstep(260.,900.,dist);
            vec2 cellv=vec2(u/2.6,w.y/3.6); vec2 id=floor(cellv), f=fract(cellv); float on=hash(id+floor(r*991.)), band=hash(vec2(floor(id.y/7.),floor(r*577.)));
            float lit=step(.70-.32*band,on)*step(.16,f.x)*step(f.x,.84)*step(.25,f.y)*step(f.y,.78);
            vec3 warm=mix(vec3(1.,.72,.38),vec3(.45,.85,1.),step(.72,hash(id.yy+r*31.))); float some=.24*(.4+band);
            float pane=step(.10,f.x)*step(.18,f.y)*step(f.y,.86); c=mix(c,skyAt(reflect(normalize(w-uCam),n))*vec3(.55,.72,.85),uDay*mix(.45,pane*.75,soft)); c+=warm*uLit*(1.-uDay)*mix(some*.55,lit*(.35+.6*hash(id*1.7)),soft); c=zWin(c,pane,soft,on);
            float rib=smoothstep(.46,.485,abs(across.x)); c*=1.-.35*rib;
            vec3 neon=(r<.33?vec3(1.,.22,.55):r<.66?vec3(.2,.9,1.):vec3(1.,.6,.2))*uLit*(1.-uDay);
            if(fract(r*7.3)>.55) c+=neon*(1.-smoothstep(.0,.55,abs(u)))*.9;                       // a line of light up the middle
            c+=neon*(1.-smoothstep(.0,.9,abs(top-1.4-w.y)))*.9;                                   // and round the roof
            if(fract(r*13.7)>.8){ float y=top-34.-w.y; if(abs(y)<11.&&abs(across.x)<.32){ float s=step(.42,fract(w.y*.21+hash(vec2(floor(u*.45),r))))*step(.2,fract(u*.45)); c=mix(c,mix(neon*.32,neon*1.25,s),1.-uDay);} } // big signs
          }
          gl_FragColor=vec4(haze(c,w),1.); }` }));
    towers.frustumCulled = false; scene.add(towers);
    const n = 1500, lane = new Float32Array(n * 4), way = new Float32Array(n * 2), tg = new THREE.InstancedBufferGeometry(); tg.index = box.index; tg.attributes.position = box.attributes.position;
    const lanes = []; for (let i = 0; i < 26; i++) lanes.push([rnd() < .5 ? 0 : 1, (Math.floor(rnd() * 44) - 30) * cell + cell / 2, [-150, -105, -70, -45, 135, 155, 180, 210][Math.floor(rnd() * 8)], rnd() < .5 ? -1 : 1, 25 + rnd() * 30]);
    for (let i = 0; i < n; i++) { const l = lanes[i % lanes.length]; lane.set([l[1] + (rnd() - .5) * 7, l[2] + (rnd() - .5) * 5, rnd() * 3000, l[4] * l[3]], i * 4); way.set([l[0], rnd()], i * 2); }
    tg.setAttribute('lane', new THREE.InstancedBufferAttribute(lane, 4)); tg.setAttribute('way', new THREE.InstancedBufferAttribute(way, 2)); tg.instanceCount = n;
    const cars = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: shared,
      vertexShader: `attribute vec4 lane; attribute vec2 way; uniform float uTime; varying vec3 w; varying float k; void main(){ float a=mod(lane.z+uTime*lane.w,3000.)-1500.; vec3 p=position*vec3(1.6,1.,5.);
        w=way.x<.5?vec3(lane.x+p.x,lane.y+p.y,a+p.z):vec3(a+p.z,lane.y+p.y,lane.x+p.x); k=position.z*sign(lane.w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: HAZE1 + 'varying vec3 w; varying float k; void main(){ vec3 c=k>.3?vec3(1.,.95,.8):k<-.3?vec3(1.,.15,.2):vec3(.16,.12,.22); gl_FragColor=vec4(haze(c*1.2,w),1.); }' }));
    cars.frustumCulled = false; scene.add(cars);
  }
  globalThis.CITY = { build, shared, HAZE: HAZE1 };
})();
