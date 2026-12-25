/* The renderer, the moon and the big-pixel finish (LOOK.finisher). One stage for the game and for every test page. */
(function () {
  'use strict';
  G.makeStage = () => {
    const light = G.light || ''; /* set by game.js when a phone's graphics stopped before: fewer, bigger pixels, plainer snow far off and no moon shadows */
    const U = LOOK.U, ROWS = light ? 200 : 283, phone = matchMedia('(pointer: coarse)').matches || /touch/.test(location.search), r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: phone /* iPhones can show an empty screen between two pictures */ });
    r.setPixelRatio(1); r.shadowMap.enabled = !light; if (light) r.capabilities.getMaxAnisotropy = () => 1; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false; r.domElement.style.imageRendering = 'pixelated'; document.body.appendChild(r.domElement);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .1, 6000), fin = LOOK.finisher(r, 1); scene.fog = new THREE.FogExp2(LOOK.FOG, .0055);
    const moon = new THREE.DirectionalLight(new THREE.Color(.40, .66, .90), .62); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -.0008; moon.shadow.normalBias = .03; moon.shadow.radius = 1.5; scene.add(moon, moon.target);
    const sky = new THREE.HemisphereLight(new THREE.Color(.13, .20, .40), new THREE.Color(.07, .06, .13), .42); scene.add(sky);
    U.uDawn = fin.mat.uniforms.dawn; U.uSit = { value: Array.from({ length: 5 }, () => new THREE.Vector3(0, 0, .01)) }; U.uFire.value.set(9e3, 0, 9e3); U.uLamp.value.set(9e3, 0, 9e3);
    
    const way = new THREE.Vector3(-.58, .50, .46).normalize(); let last = -1;
    const S = G.stage = {
      r, scene, cam, fin, moon, sky, U, phone, light, PIXEL: 3, time: 0, poseRate: 24, posed: false, dt: 0,
      /* call first each frame. posed is true when the figures should take a new pose this frame */
      tick(dt) { S.dt = dt; S.time += dt; const k = Math.floor(S.time * S.poseRate); S.posed = k !== last; if (S.posed) last = k; U.uT.value = S.time; const t = S.time; U.uGust.value = .62 + .26 * Math.sin(t * .43) + .14 * Math.sin(t * 1.13 + 1); },
      /* the moon's shadow covers a square of 2*half metres round p */
      shadowAt(p, half) { half = half || 9; const c = moon.shadow.camera; if (S._h !== half) { S._h = half; Object.assign(c, { left: -half, right: half, top: half, bottom: -half, near: 2, far: 90 }); c.updateProjectionMatrix(); } const st = half * 2 / 1024 * 8; moon.target.position.set(Math.round(p.x / st) * st, Math.round(p.y / st) * st, Math.round(p.z / st) * st); moon.position.copy(way).multiplyScalar(45).add(moon.target.position); },
      /* dark contact under whoever stands on the snow: U.uSit, x, z, radius */
      sit(i, x, z, rad) { U.uSit.value[i].set(x, z, rad || .01); },
      /* 1 = the usual haze, 0 = none (high in the clear air) */
      haze(k) { scene.fog.density = .0055 * k; },
      draw() { r.info.reset(); fin.draw(scene, cam); },
      /* the true cost of a frame: waits for the graphics card */
      cost(fn, n) { const g = r.getContext(), px = new Uint8Array(4), a = []; for (let i = 0; i < (n || 60); i++) { const t = performance.now(); fn(1 / 60); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); a.push(performance.now() - t); } a.sort((x, y) => x - y); return { mid: +a[a.length >> 1].toFixed(1), p95: +a[Math.floor(a.length * .95)].toFixed(1), calls: r.info.render.calls, tris: r.info.render.triangles }; }
    };
    /* the picture is drawn with about 283 big pixels on its short side whatever the screen, then stretched by whole screen pixels */
    const size = () => { const w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1, k = Math.max(1, Math.round(Math.min(w, h) * dpr / ROWS)), W = Math.ceil(w * dpr / k), H = Math.ceil(h * dpr / k); S.PIXEL = k / dpr; r.setSize(W, H, false); const e = r.domElement.style; e.width = W * k / dpr + 'px'; e.height = H * k / dpr + 'px'; cam.aspect = W / H; cam.updateProjectionMatrix(); fin.size(W, H); };
    addEventListener('resize', size); size(); if (phone) moon.shadow.mapSize.set(512, 512);
    return S;
  };
})();
