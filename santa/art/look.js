// The look: lit materials with worn surfaces and settled snow, and the final pass that turns
// the picture into large pixels, each one a dithered pair from a fixed set of colours.
var LOOK = (function () {
  'use strict';
  const U = { uT: { value: 0 }, uFire: { value: new THREE.Vector3(0, 0.55, 0) }, uFireI: { value: 1 }, uLamp: { value: new THREE.Vector3() }, uGust: { value: 0.5 } };
  const FOG = new THREE.Color('#10172f').convertSRGBToLinear();
  const NOISE = `
  float h3(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.1;a*=.5;}return s;}
  `;
  // kinds: 0 skin, 1 cloth, 2 fur, 3 leather, 4 wood (grain along x), 5 metal, 6 wood (grain along y), 7 embers
  function material(o) {
    o = o || {};
    const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 9, specular: 0x141414, skinning: !!o.skinning });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFx;varying vec4 vFx;varying vec3 vO;varying vec3 vW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvFx=aFx;vO=position;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT,uFireI;uniform vec3 uFire;varying vec4 vFx;varying vec3 vO;varying vec3 vW;' + NOISE)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float k=vFx.y; vec3 c=diffuseColor.rgb; vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
          float g=n3(vO*vec3(16.)), f=n3(vO*vec3(55.));
          if(k<.5){ c*=.90+.2*g; }
          else if(k<1.5){ c*=.66+.42*g+.26*f; c=mix(c,vec3(dot(c,vec3(.33)))*1.15,.18*g); }
          else if(k<2.5){ float st=n3(vO*vec3(70.,11.,70.)); c*=.62+.7*st; }
          else if(k<3.5){ c*=.7+.6*g; }
          else if(k<4.5){ float st=n3(vO*vec3(5.,75.,75.)); c*=.5+.55*st+.45*n3(vO*vec3(2.,24.,24.)); }
          else if(k<5.5){ c*=.8+.4*g; }
          else if(k<6.5){ float st=n3(vO*vec3(75.,5.,75.)); c*=.5+.95*st; }
          float ao=vFx.x; c*=mix(.30,1.,ao);
          float sn=smoothstep(.50,.80,dot(normal,up)+(n3(vO*vec3(24.))-.5)*.7)*vFx.z*smoothstep(.45,.9,ao);
          c=mix(c,vec3(.62,.70,.82),sn*.92);
          if(k>6.5){ float e=smoothstep(.42,.75,n3(vO*vec3(26.)+vec3(0.,-uT*.35,0.)))*smoothstep(.55,.0,length(vO.xz)*1.6); totalEmissiveRadiance+=vec3(2.6,.62,.08)*e*uFireI*step(k,7.5); }
          if(k>7.5){ totalEmissiveRadiance+=c*vec3(.20,.22,.27); c*=.55; }
          diffuseColor.rgb=c;
          float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          float rim=pow(1.-ndv,2.6)*(.45+.55*dot(normal,up));
          totalEmissiveRadiance+=vec3(.07,.17,.20)*max(rim,0.)*ao+c*vec3(.115,.075,.095)*ao*(.6+.4*dot(normal,up));
        }`);
    };
    m.customProgramCacheKey = () => 'figure' + (o.skinning ? 1 : 0);
    return m;
  }
  const solid = material(), skin = material({ skinning: true });

  // plain geometry given one colour so it can use the same material
  function tint(G, hex, kind, snow) {
    const n = G.attributes.position.count, c = SDF.lin(hex), a = new Float32Array(n * 3), f = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { a.set(c, i * 3); f.set([1, kind || 0, snow || 0, 0], i * 4); }
    G.setAttribute('color', new THREE.BufferAttribute(a, 3)); G.setAttribute('aFx', new THREE.BufferAttribute(f, 4)); return G;
  }

  const PALETTE = ('#04050b #080b18 #0d1226 #141b36 #1d274a #293761 #3a4b79 #526795 #7288ae #98adc6 #c3d1dc #eef4f1 ' +
    '#071a20 #0c2c31 #124645 #1c6a5a #349672 #70c78b #b9eda8 ' +
    '#180f28 #2b1a3f #462a5c #6e4080 #a0659a ' +
    '#120808 #251010 #431813 #6d2618 #9e3b1d #cf5c24 #ee8a33 #fab852 #ffe08f #fff6d6 ' +
    '#3b0f18 #641a22 #8f2a2b #bb443b ' +
    '#1d1512 #35241b #523925 #785435 #a37a4c #cfa671 ' +
    '#7a4436 #ad6750 #d9906f #f0bd98 ' +
    '#37421f #5d682d #929141 ' +
    '#2a2a33 #4c4b55 #7d7a80 #b3aca4 #33262a #573e39 #84593f #b88a5e #dcbf95 #222e54 #313f6c #45588a #5f7aa6 #171c30 #34344a').split(' ');
  // For every colour, find the two palette colours (and their share) whose checkered mix comes closest.
  function pairTable() {
    const n = PALETTE.length, S = 32, A = new Uint8Array(S * S * S * 4), B = new Uint8Array(S * S * S * 4);
    const rgb = PALETTE.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
    const yc = (r, g, b) => [(0.30 * r + 0.59 * g + 0.11 * b) * 1.25, (r - g) * 0.8, (b - (r + g) / 2) * 0.62];
    const P = rgb.map(c => yc(c[0], c[1], c[2])), pr = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = P[i][0] <= P[j][0] ? i : j, b = a === i ? j : i, d = [P[b][0] - P[a][0], P[b][1] - P[a][1], P[b][2] - P[a][2]], L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
      if (L < 85 * 85) pr.push([a, b, d[0], d[1], d[2], L]);
    }
    const m = pr.length, pa = new Float32Array(m * 8); pr.forEach((q, i) => pa.set([P[q[0]][0], P[q[0]][1], P[q[0]][2], q[2], q[3], q[4], q[5], 0], i * 8));
    for (let b = 0; b < S; b++) for (let g = 0; g < S; g++) for (let r = 0; r < S; r++) {
      const c = yc((r + 0.5) * 8, (g + 0.5) * 8, (b + 0.5) * 8); let best = 1e12, bi = 0, bt = 0;
      for (let i = 0, o = 0; i < m; i++, o += 8) {
        const x = c[0] - pa[o], y = c[1] - pa[o + 1], z = c[2] - pa[o + 2], L = pa[o + 6];
        let t = (x * pa[o + 3] + y * pa[o + 4] + z * pa[o + 5]) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const u = x - pa[o + 3] * t, v = y - pa[o + 4] * t, w = z - pa[o + 5] * t, e = u * u + v * v + w * w + L * 0.62 * t * (1 - t);
        if (e < best) { best = e; bi = i; bt = t; }
      }
      const q = pr[bi], o = (r + S * (b + S * g)) * 4;
      A.set([...rgb[q[0]], Math.round(Math.max(0, Math.min(1, (bt - 0.5) * 1.35 + 0.5)) * 255)], o); B.set([...rgb[q[1]], 255], o);
    }
    const tex = d => { const t = new THREE.DataTexture(d, S * S, S, THREE.RGBAFormat); t.needsUpdate = true; return t; };
    return [tex(A), tex(B)];
  }

  // Pixel: size of one big pixel on screen. The scene is drawn at twice the big-pixel count, then averaged.
  function finisher(renderer, pixel) {
    const [A, B] = pairTable(), S = 2; let rt = null;
    const mat = new THREE.ShaderMaterial({
      uniforms: { tC: { value: null }, tD: { value: null }, tA: { value: A }, tB: { value: B }, px: { value: pixel }, res: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(0.1, 6000) }, expo: { value: 1 }, dawn: { value: 0 }, view: { value: new THREE.Vector2() } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tC,tD,tA,tB;uniform float px,expo,dawn;uniform vec2 res,nf,view;
      float bay(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
      float b4(vec2 a){return bay(.5*a)*.25+bay(a);}
      float dep(vec2 c){float z=texture2D(tD,(c*2.+1.)/res).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
      vec3 at(vec2 c){vec3 s=vec3(0.);for(int i=0;i<2;i++)for(int j=0;j<2;j++)s+=min(texture2D(tC,(c*2.+vec2(i,j)+.5)/res).rgb,vec3(3.));return s*.25;}
      void main(){
        vec2 c=floor(gl_FragCoord.xy/px); vec3 k=at(c);
        // a dark line where something near stands in front of something far
        float d=dep(c), m=min(min(dep(c+vec2(1,0)),dep(c-vec2(1,0))),min(dep(c+vec2(0,1)),dep(c-vec2(0,1))));
        float e=smoothstep(.12,.5,(d-m)/max(m,.4))*smoothstep(8.,5.,m);
        e=max(e,step(22.,d-m)*smoothstep(24.,18.,m)); k*=1.-.72*e;
        vec2 q=(c*px/view-.5)*2.; k*=1.-.34*smoothstep(.55,1.55,length(q*vec2(1.,.9)));
        k*=mix(vec3(1.),vec3(2.5,1.62,1.12),dawn*dawn); k+=vec3(.030,.014,.012)*dawn*dawn; /* the sun coming */
        k*=expo; k=k*(1.+k*.10)/(1.+k*.72); k=pow(max(k,0.),vec3(.4545));
        k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,1.09); k=mix(k,k*k*(3.-2.*k),.45);
        float t=b4(c); vec3 g=clamp(k,0.,.999)*32.; g+=(b4(c+vec2(2.,1.))-.5)*.8; g=clamp(floor(g),0.,31.);
        vec2 uv=vec2((g.r+32.*g.b+.5)/1024.,(g.g+.5)/32.); vec4 a=texture2D(tA,uv),b=texture2D(tB,uv);
        gl_FragColor=vec4(t+.031<a.a?b.rgb:a.rgb,1.);
      }`
    });
    const scene = new THREE.Scene(), cam = new THREE.Camera(); const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); tri.frustumCulled = false; scene.add(tri);
    return {
      mat,
      size(w, h) {
        const x = Math.ceil(w / pixel) * S, y = Math.ceil(h / pixel) * S; if (rt) rt.dispose();
        rt = new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
        rt.depthTexture = new THREE.DepthTexture(x, y, THREE.UnsignedIntType); mat.uniforms.res.value.set(x, y); mat.uniforms.view.value.set(w, h);
      },
      draw(sc, camera) {
        mat.uniforms.nf.value.set(camera.near, camera.far); renderer.setRenderTarget(rt); renderer.render(sc, camera);
        mat.uniforms.tC.value = rt.texture; mat.uniforms.tD.value = rt.depthTexture; renderer.setRenderTarget(null); renderer.render(scene, cam);
      }
    };
  }
  return { U, FOG, NOISE, material, solid, skin, tint, finisher, PALETTE };
})();
