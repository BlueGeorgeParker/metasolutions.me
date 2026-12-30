var LOOK = (function () {
'use strict';
const ASK = new URLSearchParams(location.search), LOOKS = {
  late: { sun: [-13, 9.5, 19], sunC: '#ffc487', sunI: 1.02, sky: '#8d93c4', ground: '#a8705a', skyI: 0.62, high: '#6389ae', mid: '#dcc2a0', low: '#f6cb92', fog: '#e9c297', sand: [1.62, 1.53, 1.36], wood: 1.32, hill: '#a9756a', sunDisc: 1, lamp: 0.25 },
  noon: { sun: [-13, 26, 12], sunC: '#fff0d2', sunI: 0.86, sky: '#cfd9e4', ground: '#a58a6c', skyI: 0.58, high: '#7fa9bd', mid: '#bcd0cb', low: '#ecdfbd', fog: '#e4d6b4', hill: '#bfa98c', sunDisc: 0, lamp: 0.75, sand: [1.16, 1.12, 1.03] },
  night: { sun: [-13, 14, 17], sunC: '#8fa6e8', sunI: 0.52, sky: '#46558f', ground: '#2a2440', skyI: 0.50, high: '#0b1128', mid: '#18234a', low: '#3b4478', fog: '#262f58', hill: '#1b2142', sunDisc: 0, lamp: 1.7, sand: [1.10, 1.08, 1.16] }
};
const name = ASK.get('look') || 'late', L = LOOKS[name], PIX = +ASK.get('pixel') || 0;
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.1;a*=.5;}return s;}
`;
function material(skinning) {
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 14, specular: 0x1c1a18, skinning });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFx;varying vec4 vFx;varying vec3 vO;').replace('#include <project_vertex>', '#include <project_vertex>\nvFx=aFx;vO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFx;varying vec3 vO;' + NOISE).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float k=vFx.y; vec3 c=pow(diffuseColor.rgb,vec3(2.2)); vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; float g=n3(vO*vec3(16.)), f=n3(vO*vec3(55.));
      if(k<.5)c*=.88+.24*g; else if(k<1.5){c*=.66+.42*g+.26*f;c=mix(c,vec3(dot(c,vec3(.33)))*1.15,.18*g);} else if(k<2.5)c*=.62+.7*n3(vO*vec3(70.,11.,70.)); else if(k<3.5)c*=.62+.75*g; else if(k<4.5)c*=.5+.55*n3(vO*vec3(5.,75.,75.))+.45*n3(vO*vec3(2.,24.,24.)); else if(k<5.5)c*=.8+.4*g; else if(k<6.5)c*=.5+.95*n3(vO*vec3(75.,5.,75.));
      c*=mix(.22,1.,vFx.x); if(k>7.5)totalEmissiveRadiance+=vec3(.22,.20,.16); c=pow(c,vec3(.4545)); diffuseColor.rgb=c;
      float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.); totalEmissiveRadiance+=c*vec3(.30,.26,.30)*pow(1.-ndv,2.6)*max(0.,.45+.55*dot(normal,up))*vFx.x; }`);
  };
  m.customProgramCacheKey = () => 'keeper' + skinning; return m;
}
const solid = material(false), skin = material(true);
function tint(G, hex, kind) { const n = G.attributes.position.count, c = SDF.lin(hex), a = new Float32Array(n * 3), f = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a.set(c, i * 3); f.set([1, kind || 0, 0, 0], i * 4); } G.setAttribute('color', new THREE.BufferAttribute(a, 3)); G.setAttribute('aFx', new THREE.BufferAttribute(f, 4)); return G; }
const sunDir = new THREE.Vector3();
if (L) THREE.MeshLambertMaterial.prototype.onBeforeCompile = function (s) {
  s.uniforms.uSun = { value: sunDir }; s.uniforms.uWood = { value: L.wood || 1 };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec3 uSun;uniform float uWood;' + NOISE + `
  float rip(vec2 p){float w=fbm2(p*.16)*7.,b=fbm2(p*.35+9.);float a=sin(p.x*7.5+w*2.6+sin(p.y*.55+w)*1.5);return (.5+.5*a)*(.25+.75*b)+fbm2(p*.5)*1.6;}`)
  .replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 c=diffuseColor.rgb;
  #ifdef GROUND
    vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); float far=length(vW-cameraPosition), wd=max(fwidth(vW.x),fwidth(vW.z));
    if(abs(n.y)>.5){ vec2 p=vW.xz, d=normalize(uSun.xz)*.07; float s=(rip(p+d)-rip(p))*smoothstep(.45,.10,wd), big=fbm2(p*vec2(.07,.11)), st=fbm2(p*vec2(.9,.35)+3.);
      c=mix(c*vec3(.93,.80,.74),c*vec3(1.13,1.05,.90),smoothstep(.30,.68,big)); c*=.92+.16*st; c*=1.-clamp(s*.85,-.16,.24); c*=1.-.22*smoothstep(.86,.95,n2(p*9.))*smoothstep(.05,.015,wd); }
    else { float y=vW.y+.22*fbm2(vec2(vW.z*.5,1.))+.05*n2(vec2(vW.z*3.,2.)), b=n2(vec2(y*4.6,3.)); c=mix(c*vec3(.92,.66,.56),c*vec3(1.22,1.0,.80),smoothstep(.25,.75,b)); c*=.68+.55*fbm2(vec2(vW.z*2.2,vW.y*.8))+.20*n2(vec2(vW.z*9.,vW.y*2.)); }
  #else
    c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.10)*uWood; c*=mix(.80,1.10,smoothstep(.30,.95,dot(c,vec3(.4))/max(.05,dot(diffuse,vec3(.4)))));
  #endif
  diffuseColor.rgb=c; }`);
};
const PALETTE = ('#04050b #080b18 #0d1226 #141b36 #1d274a #293761 #3a4b79 #526795 #7288ae #98adc6 #c3d1dc #eef4f1 #071a20 #0c2c31 #124645 #1c6a5a #349672 #70c78b #180f28 #2b1a3f #462a5c #6e4080 #a0659a #120808 #251010 #431813 #6d2618 #9e3b1d #cf5c24 #ee8a33 #fab852 #ffe08f #fff6d6 ' +
  '#3b0f18 #641a22 #8f2a2b #bb443b #1d1512 #35241b #523925 #785435 #a37a4c #cfa671 #7a4436 #ad6750 #d9906f #f0bd98 #37421f #5d682d #929141 #2a2a33 #4c4b55 #7d7a80 #b3aca4 #33262a #573e39 #84593f #b88a5e #dcbf95 #222e54 #313f6c #45588a #5f7aa6 ' +
  '#ecd6ab #f6e7c6 #dcb482 #c99a68 #b07f58 #8f6450 #6b4a48 #4f3844 #7d5f6a #a5828a #c8a7a0 #8fb0b8 #b4c9c4 #d3dccb').split(' ');
function pairs() {
  const n = PALETTE.length, S = 32, A = new Uint8Array(S * S * S * 4), B = new Uint8Array(S * S * S * 4), rgb = PALETTE.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))), yc = (r, g, b) => [(0.30 * r + 0.59 * g + 0.11 * b) * 1.25, (r - g) * 0.8, (b - (r + g) / 2) * 0.62], P = rgb.map(c => yc(...c)), pr = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = P[i][0] <= P[j][0] ? i : j, b = a === i ? j : i, d = [0, 1, 2].map(k => P[b][k] - P[a][k]), q = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; if (q < 70 * 70) pr.push([a, b, ...d, q]); }
  const m = pr.length, pa = new Float32Array(m * 7); pr.forEach((q, i) => pa.set([...P[q[0]], q[2], q[3], q[4], q[5]], i * 7));
  for (let b = 0; b < S; b++) for (let g = 0; g < S; g++) for (let r = 0; r < S; r++) { const c = yc((r + 0.5) * 8, (g + 0.5) * 8, (b + 0.5) * 8); let best = 1e12, bi = 0, bt = 0;
    for (let i = 0, o = 0; i < m; i++, o += 7) { const x = c[0] - pa[o], y = c[1] - pa[o + 1], z = c[2] - pa[o + 2], q = pa[o + 6]; let t = (x * pa[o + 3] + y * pa[o + 4] + z * pa[o + 5]) / q; t = t < 0 ? 0 : t > 1 ? 1 : t; const u = x - pa[o + 3] * t, v = y - pa[o + 4] * t, w = z - pa[o + 5] * t, e = u * u + v * v + w * w + q * 0.62 * t * (1 - t); if (e < best) { best = e; bi = i; bt = t; } }
    const q = pr[bi], o = (r + S * (b + S * g)) * 4; A.set([...rgb[q[0]], Math.round(Math.max(0, Math.min(1, (bt - 0.5) * 1.35 + 0.5)) * 255)], o); B.set([...rgb[q[1]], 255], o); }
  return [A, B].map(d => { const t = new THREE.DataTexture(d, S * S, S, THREE.RGBAFormat); t.needsUpdate = true; return t; });
}
function finisher(renderer) {
  const [A, B] = pairs(); let rt = null, px = 3;
  const mat = new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, tD: { value: null }, tA: { value: A }, tB: { value: B }, px: { value: 3 }, res: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, view: { value: new THREE.Vector2() } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D tC,tD,tA,tB;uniform float px;uniform vec2 res,nf,view;
    float bay(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));} float b4(vec2 a){return bay(.5*a)*.25+bay(a);}
    float dep(vec2 c){float z=texture2D(tD,(c*2.+1.)/res).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
    vec3 at(vec2 c){vec3 s=vec3(0.);for(int i=0;i<2;i++)for(int j=0;j<2;j++)s+=min(texture2D(tC,(c*2.+vec2(i,j)+.5)/res).rgb,vec3(2.));return s*.25;}
    void main(){ vec2 c=floor(gl_FragCoord.xy/px); vec3 k=at(c); float d=dep(c), m=min(min(dep(c+vec2(1,0)),dep(c-vec2(1,0))),min(dep(c+vec2(0,1)),dep(c-vec2(0,1))));
      float e=smoothstep(.10,.42,(d-m)/max(m,.4))*smoothstep(11.,7.,m); e=max(e,step(22.,d-m)*smoothstep(24.,18.,m)); k*=1.-.74*e;
      vec2 q=(c*px/view-.5)*2.; k*=1.-.22*smoothstep(.65,1.6,length(q*vec2(1.,.9)));
      k=mix(k,.72+.28*(1.-exp(-(k-.72)/.28)),step(.72,k)); k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,1.12); k=clamp(k,0.,1.); k=mix(k,k*k*(3.-2.*k),.42);
      float t=b4(c); vec3 g=clamp(k,0.,.999)*32.; g+=(b4(c+vec2(2.,1.))-.5)*.8; g=clamp(floor(g),0.,31.); vec2 uv=vec2((g.r+32.*g.b+.5)/1024.,(g.g+.5)/32.); vec4 a=texture2D(tA,uv),b=texture2D(tB,uv); gl_FragColor=vec4(t+.031<a.a?b.rgb:a.rgb,1.); }` });
  const scene = new THREE.Scene(), cam = new THREE.Camera(), tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), v = new THREE.Vector2(); tri.frustumCulled = false; scene.add(tri);
  return function (sc, camera) {
    renderer.getDrawingBufferSize(v); if (!rt || v.x !== mat.uniforms.view.value.x || v.y !== mat.uniforms.view.value.y) { px = PIX ? PIX * renderer.getPixelRatio() : Math.max(2, Math.round(v.x / 560)); const x = Math.ceil(v.x / px) * 2, y = Math.ceil(v.y / px) * 2; if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); rt.depthTexture = new THREE.DepthTexture(x, y, THREE.UnsignedIntType); mat.uniforms.res.value.set(x, y); mat.uniforms.view.value.copy(v); mat.uniforms.px.value = px; }
    mat.uniforms.nf.value.set(camera.near, camera.far); renderer.setRenderTarget(rt); renderer.render(sc, camera); mat.uniforms.tC.value = rt.texture; mat.uniforms.tD.value = rt.depthTexture; renderer.setRenderTarget(null); renderer.render(scene, cam);
  };
}
let dome;
function sky(G) {
  const u = {}; for (const k of ['high', 'mid', 'low', 'fog', 'hill', 'sunC']) u[k] = { value: new THREE.Color(L[k]) }; u.uSun = { value: sunDir }; u.disc = { value: L.sunDisc }; u.stars = { value: name === 'night' ? 1 : 0 };
  dome = new THREE.Mesh(new THREE.SphereGeometry(170, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 high,mid,low,fog,hill,sunC,uSun;uniform float disc,stars;varying vec3 v;' + NOISE + `
    float mesa(float a,float s){float r=fbm2(vec2(a*2.2+s,s)); float t=smoothstep(.47,.53,r)*.055+smoothstep(.60,.64,r)*.035; return t+.010*n2(vec2(a*30.,s))+.004;}
    void main(){ vec3 d=normalize(v); float h=d.y, a=atan(d.z,d.x); vec3 c=mix(low,mid,smoothstep(.0,.20,h)); c=mix(c,high,smoothstep(.12,.70,h));
      float w=fbm2(vec2(a*2.6+h*3.,h*17.)+fbm2(vec2(a*5.,h*9.))*.8), cl=smoothstep(.50,.78,w)*smoothstep(.02,.12,h)*smoothstep(.75,.25,h); c=mix(c,mix(c*.80,sunC,.62)*mix(1.,.30,stars),cl*.75);
      float s=max(0.,dot(d,normalize(uSun))); c+=sunC*(pow(s,9.)*.22+pow(s,60.)*.30)*(1.-stars*.8); c=mix(c,vec3(1.35,1.2,.95),smoothstep(.9975,.9982,s)*max(disc,stars*.8));
      c+=stars*step(.9965,h2(floor(vec2(a*150.,h*170.))))*smoothstep(.05,.3,h)*vec3(.7,.75,.9);
      float m1=mesa(a,3.7)*1.3, m2=mesa(a+1.7,8.1)*.8; vec3 far=mix(hill,fog,.55), near=mix(hill,fog,.25); if(h<m1)c=mix(far,far*.88,n2(vec2(a*60.,h*120.))); if(h<m2)c=mix(near,near*.80,n2(vec2(a*90.,h*60.))); c=mix(fog,c,smoothstep(-.004,.014,h)); gl_FragColor=vec4(c,1.); }` }));
  dome.renderOrder = -9; dome.frustumCulled = false; G.scene.add(dome);
}
if (L) (window.EXTRAS = window.EXTRAS || []).push({
  name: 'look',
  init(G) {
    const { scene, sun, hemi, renderer } = G; scene.background = null; scene.fog = new THREE.Fog(L.fog, 30, 150); sun.color.set(L.sunC); sun.intensity = L.sunI; hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.skyI; G.SUN.splice(0, 3, ...L.sun); sunDir.set(...L.sun).normalize(); sky(G);
    scene.traverse(o => { const m = o.material; if (m && m.isMeshLambertMaterial && m.vertexColors && m.side === THREE.DoubleSide && m.map) { m.defines = { GROUND: 1 }; m.color.setRGB(...L.sand); m.needsUpdate = true; } });
    G.GOLDEN.emissive.set('#9a6400'); G.GOLDEN.specular.set('#ffffff'); G.GOLDEN.shininess = 25;
    G.paint = finisher(renderer);
  },
  draw() { dome.position.copy(window.GAME.cam.position); }
});
return { L, name, solid, skin, tint, NOISE };
})();
