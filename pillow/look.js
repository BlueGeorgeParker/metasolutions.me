var LOOK = (function () {
'use strict';
const ASK = new URLSearchParams(location.search), PLAIN = ASK.get('look') === 'plain', PIX = +ASK.get('pixel') || 0;
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
const SURF = {
  cloth: 'c*=.80+.22*n3(vO*vec3(9.))+.16*n3(vO*vec3(34.));', leather: 'c*=.66+.62*n3(vO*vec3(6.,5.,6.));', plain: 'c*=.92+.12*n3(vO*vec3(8.));',
  woodx: 'c*=.62+.42*n3(vO*vec3(1.2,20.,20.))+.24*n3(vO*vec3(4.,60.,60.));', woody: 'c*=.62+.42*n3(vO*vec3(20.,1.2,20.))+.24*n3(vO*vec3(60.,4.,60.));', card: 'c*=.86+.10*n3(vO*vec3(3.))+.10*step(.5,fract(vO.x*9.));',
  pages: 'c*=.78+.30*step(.42,fract(vO.y*32.));', stripes: 'c=mix(c,c*vec3(.42,.42,.55),step(.62,fract(vO.x*2.4+.2)));c*=.84+.26*n3(vO*vec3(24.));', dots: 'vec2 q=fract(vO.xz*2.6)-.5;c=mix(c,vec3(.93,.86,.70),step(length(q),.20));c*=.84+.24*n3(vO*vec3(24.));',
  floor: 'float row=floor(vW.z*1.15),off=h2(vec2(row,3.))*7.;float col=floor((vW.x+off)/5.5);c*=.70+.34*h2(vec2(row,col));c*=.74+.40*n3(vec3(vW.x*.9+row*7.,row,vW.z*11.));float e=min(fract(vW.z*1.15),1.-fract(vW.z*1.15));c*=mix(.45,1.,smoothstep(.0,.05,e));',
  rug: 'vec2 a=abs(vO.xz);float b=max(a.x/4.6,a.y/3.3);c=mix(c,vec3(.80,.66,.42),step(.84,b)*step(b,.90));c=mix(c,vec3(.10,.20,.26),step(.93,b));float d=abs(fract(vO.x*.55)-.5)+abs(fract(vO.z*.55)-.5);c=mix(c,vec3(.80,.66,.42),step(abs(d-.32),.05)*step(b,.82));c*=.74+.34*n3(vW*vec3(18.,1.,18.));',
  paper: 'float u=abs(vN.x)>.5?vW.z:vW.x;c=mix(c,c*vec3(.80,.86,.82),step(.5,fract(u*.62)));float k=step(length(vec2(fract(u*.62)-.25,(fract(vW.y*.5+.5*floor(mod(u*.62,2.)))-.5)*1.24)),.09);c=mix(c,vec3(.72,.52,.26),k);if(vW.y<2.6){c=vec3(.50,.38,.26)*(.76+.4*n3(vec3(u*7.,vW.y*.6,1.)));c*=mix(.55,1.,smoothstep(.0,.05,abs(fract(u*.55)-.5)));}if(abs(vW.y-2.65)<.12||vW.y<.45)c=vec3(.40,.28,.18);',
  plaid: 'vec2 u=vUv2*5.;float a=step(.5,fract(u.x)),b=step(.5,fract(u.y));c=mix(c,c*.52,.5*(a+b));float l=step(abs(fract(u.x)-.25),.035)+step(abs(fract(u.y)-.25),.035);c=mix(c,vec3(.95,.86,.62),min(1.,l)*.75);c*=.80+.30*n3(vec3(vUv2*70.,2.));vec2 w=min(vUv2,1.-vUv2);c=mix(c,vec3(.95,.86,.62),1.-step(.014,min(w.x,w.y)));', fur: 'c*=.45+.95*n3(vO*vec3(16.,3.,16.));'
};
const made = new Map();
function mat(color, surf = 'plain', o = {}) {
  const key = color + surf + JSON.stringify(o); if (made.has(key)) return made.get(key); const m = new THREE.MeshLambertMaterial(Object.assign({ color }, o)); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vW,vN;varying vec2 vUv2;').replace('#include <project_vertex>', '#include <project_vertex>\nvO=position;\n#ifdef USE_INSTANCING\nvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\nvN=normal;vUv2=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vW,vN;varying vec2 vUv2;' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 c=diffuseColor.rgb;' + SURF[surf] + 'diffuseColor.rgb=c;}'); }; m.customProgramCacheKey = () => surf; made.set(key, m); return m;
}
const PALETTE = ('#04050b #080b18 #0d1226 #141b36 #1d274a #293761 #3a4b79 #526795 #7288ae #98adc6 #c3d1dc #eef4f1 #071a20 #0c2c31 #124645 #1c6a5a #349672 #70c78b #180f28 #2b1a3f #462a5c #6e4080 #a0659a #120808 #251010 #431813 #6d2618 #9e3b1d #cf5c24 #ee8a33 #fab852 #ffe08f #fff6d6 ' +
  '#3b0f18 #641a22 #8f2a2b #bb443b #1d1512 #35241b #523925 #785435 #a37a4c #cfa671 #7a4436 #ad6750 #d9906f #f0bd98 #37421f #5d682d #929141 #2a2a33 #4c4b55 #7d7a80 #b3aca4 #33262a #573e39 #84593f #b88a5e #dcbf95 #222e54 #313f6c #45588a #5f7aa6 #ecd6ab #f6e7c6 #1f5560 #2f7a80 #5aa9a6 #a7d3c6').split(' ');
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
  if (PLAIN) return (sc, cam) => renderer.render(sc, cam);
  const [A, B] = pairs(); let rt = null, px = 3;
  const m = new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, tD: { value: null }, tA: { value: A }, tB: { value: B }, px: { value: 3 }, res: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, view: { value: new THREE.Vector2() } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D tC,tD,tA,tB;uniform float px;uniform vec2 res,nf,view;
    float bay(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));} float b4(vec2 a){return bay(.5*a)*.25+bay(a);}
    float dep(vec2 c){float z=texture2D(tD,(c*2.+1.)/res).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
    vec3 at(vec2 c){vec3 s=vec3(0.);for(int i=0;i<2;i++)for(int j=0;j<2;j++)s+=min(texture2D(tC,(c*2.+vec2(i,j)+.5)/res).rgb,vec3(2.));return s*.25;}
    void main(){ vec2 c=floor(gl_FragCoord.xy/px); vec3 k=at(c); float d=dep(c), m=min(min(dep(c+vec2(1,0)),dep(c-vec2(1,0))),min(dep(c+vec2(0,1)),dep(c-vec2(0,1))));
      float e=smoothstep(.07,.32,(d-m)/max(m,.4)*(.6+3./max(m,3.)))*smoothstep(26.,16.,m); k*=1.-.70*e;
      vec2 q=(c*px/view-.5)*2.; k*=1.-.20*smoothstep(.65,1.6,length(q*vec2(1.,.9)));
      k=mix(k,.72+.28*(1.-exp(-(k-.72)/.28)),step(.72,k)); k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,1.12); k=clamp(k,0.,1.); k=mix(k,k*k*(3.-2.*k),.34);
      float t=b4(c); vec3 g=clamp(k,0.,.999)*32.; g+=(b4(c+vec2(2.,1.))-.5)*.8; g=clamp(floor(g),0.,31.); vec2 uv=vec2((g.r+32.*g.b+.5)/1024.,(g.g+.5)/32.); vec4 a=texture2D(tA,uv),b=texture2D(tB,uv); gl_FragColor=vec4(t+.031<a.a?b.rgb:a.rgb,1.); }` });
  const scene = new THREE.Scene(), cam = new THREE.Camera(), tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), v = new THREE.Vector2(); tri.frustumCulled = false; scene.add(tri);
  return function (sc, camera) {
    renderer.getDrawingBufferSize(v); if (!rt || v.x !== m.uniforms.view.value.x || v.y !== m.uniforms.view.value.y) { px = PIX ? PIX * renderer.getPixelRatio() : Math.max(2, Math.round(v.x / 640)); const x = Math.ceil(v.x / px) * 2, y = Math.ceil(v.y / px) * 2; if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); rt.depthTexture = new THREE.DepthTexture(x, y, THREE.UnsignedIntType); m.uniforms.res.value.set(x, y); m.uniforms.view.value.copy(v); m.uniforms.px.value = px; }
    m.uniforms.nf.value.set(camera.near, camera.far); renderer.setRenderTarget(rt); renderer.render(sc, camera); m.uniforms.tC.value = rt.texture; m.uniforms.tD.value = rt.depthTexture; renderer.setRenderTarget(null); renderer.render(scene, cam);
  };
}
return { mat, finisher, PLAIN };
})();
