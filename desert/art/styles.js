(function () {
'use strict';
let kept = ''; try { kept = localStorage.getItem('desert style') || ''; } catch (e) {}
const WORDS = new URLSearchParams(location.search); let ASK = WORDS.get('style') || (WORDS.get('look') ? '' : kept || 'ink'); const T3 = THREE, V = (x, y, z) => new T3.Vector3(x, y, z);
const glsl = s => s.replace(/#([0-9a-f]{6})\b/g, (m, h) => 'vec3(' + [0, 2, 4].map(i => (parseInt(h.substr(i, 2), 16) / 255).toFixed(4)).join(',') + ')');
const TOOLS = LOOK.NOISE + `
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float lod(vec2 p,float px){ float l=log2(max(fwidth(p.x),fwidth(p.y))*px),i=floor(l); return mix(n2(p*exp2(-i)),n2(p*exp2(-i-1.)+7.),l-i); }      /* noise whose spots stay about px pixels wide, near and far */
float rows(float s,float px){ float l=log2(max(fwidth(s),1e-6)*px),i=floor(l); return mix(abs(fract(s*exp2(-i))-.5)*2.,abs(fract(s*exp2(-i-1.))-.5)*2.,l-i); }      /* rows of lines about px pixels apart: 0 in the middle of a line, 1 between two */
float mesa(float a,float s){float r=fbm2(vec2(a*2.2+s,s)); return smoothstep(.47,.53,r)*.055+smoothstep(.60,.64,r)*.035+.006*n2(vec2(a*30.,s))-.012;}      /* table hills; between them it is below the horizon */
vec3 toLin(vec3 c){return pow(max(c,0.),vec3(2.2));}
#define WRAP(v,E) v=E; if(seam>0.){ a-=6.2831853; v=mix(v,E,seam); a+=6.2831853; }
`;
const STYLES = {
  ink: {
    sun: [-13, 12, 17], line: 1, haze: '#fbe3bb',
    ground: `
      if(top){ vec2 p=vW.xz; float big=fbm2(p*vec2(.10,.16)+2.); float eb=max(fwidth(big),.0004); c=mix(#f6d3a0,#f0bd88,smoothstep(.5-eb,.5+eb,big)); c=mix(c,#fbe3b8,smoothstep(.35+eb,.35-eb,big));
        float w=p.y*.9+fbm2(p*.22)*5.+.25*sin(p.x*.9), fw=fwidth(w), q=abs(fract(w)-.5)/fw, on=smoothstep(.50,.62,n2(p*vec2(.55,1.7)+4.)); ink=(1.-smoothstep(.9,2.,q))*on*smoothstep(.09,.03,fw)*smoothstep(45.,18.,d)*.7;
        vec2 g=floor(p*2.6), o=vec2(h2(g),h2(g+9.)); float r=length((fract(p*2.6)-.25-o*.5)*vec2(1.,1.7)); ink=max(ink,step(.86,h2(g+3.))*(1.-smoothstep(.03,.05,abs(r-.05)))*smoothstep(26.,12.,d)*.8); }
      else { float y=vW.y+.10*fbm2(vec2(vW.z*.6+vW.x,1.)), b=fract(y*1.9+.2*n2(vec2(vW.z*.4,3.))); c=mix(#e2714f,#f09a68,step(.5,b)); c=mix(c,#c9503f,step(.86,b)); float cz=vW.z*.62+.30*n2(vec2(vW.y*1.3,3.))+.10*n2(vec2(vW.y*5.,9.)), at=h2(vec2(floor(cz),5.)), cr=abs(fract(cz)-.5)/fwidth(cz); c=mix(c,#e98a60,smoothstep(.22,.6,fwidth(y)*1.9)); ink=(1.-smoothstep(1.,2.2,cr))*smoothstep(.55,.68,n2(vec2(floor(cz)*7.3,vW.y*.75+at*9.)))*.8*smoothstep(22.,9.,d); }`,
    surface: `
      { float m=lum(c); c=mix(vec3(m),c,1.35); c=c/max(m,.02)*mix(m,floor(m*6.+.5)/6.,.75); }`,
    light: `
      l=max(dot(N,SV),0.)*smoothstep(.42,.58,sh); float day=smoothstep(.20,.24,l), mid=smoothstep(.40,.44,l); c=mix(c*vec3(.60,.52,.74)+vec3(.05,.03,.10),mix(c*vec3(.90,.86,.90),c*1.08,mid),day); c+=c*lamp*vec3(.9,.5,.1)*(1.-day);
      #ifdef GOLDY
        c=mix(#d98a10,mix(#ffc92e,#fff3a8,smoothstep(.86,.88,l)),smoothstep(.15,.2,l));
      #endif
      #ifdef GROUND
        float s=(vW.x+vW.z)*.7+vW.y;
      #else
        float s=dot(vO,vec3(.7,.75,.55));
      #endif
      ink=max(ink,(1.-smoothstep(.16,.34,rows(s,17.)))*(1.-day)*.55*smoothstep(30.,14.,d));
      c=mix(c,#2b1d3c,ink); c=mix(c,HAZE,smoothstep(30.,260.,d));`,
    sky: `
      vec3 c=mix(#fbe0b0,#f6b98f,smoothstep(.02,.16,h)); c=mix(#fbe6bd,#a9d6c4,smoothstep(.03,.30,h)); c=mix(c,#4fb3b8,smoothstep(.25,.75,h));
      float f,g_; WRAP(f,fbm2(vec2(a*2.1,h*7.)+.7*fbm2(vec2(a*4.,h*10.)))) WRAP(g_,fbm2(vec2(a*2.1,h*7.+.35)+.7*fbm2(vec2(a*4.,h*10.+.4)))) float more=.10*smoothstep(.45,.1,h)-.5*smoothstep(.10,.03,h)-.6*smoothstep(.45,.75,h); f+=more; g_+=more; float e=max(fwidth(f),.0005), cl=smoothstep(.60,.60+e,f); vec3 k=mix(#fff4dc,#f4bfa6,smoothstep(.655,.655+e,g_)); c=mix(c,k,cl); c=mix(c,#5a4668,(1.-smoothstep(.8,1.8,abs(f-.60)/e))*.9);
      float s=acos(clamp(dot(v0,S),-1.,1.)); c=mix(c,#fff6d0,1.-smoothstep(.055,.057,s)); c=mix(c,#e8875a,(1.-smoothstep(.0015,.003,abs(s-.056)))*.9);
      for(int i=0;i<2;i++){ float m,ns,nb,nc,w=fwidth(h); WRAP(m,(i==0?mesa(a,3.7)*1.7:mesa(a+1.7,8.1)*1.1)) WRAP(ns,n2(vec2(a*40.,h*18.))) WRAP(nb,n2(vec2(a*14.,1.))) WRAP(nc,n2(vec2(a*26.,h*60.))) float sun=smoothstep(.0,.05,sin(a*9.+float(i))*.02+ns*.06-.02); vec3 q=i==0?mix(#c98f9c,#f2b79a,sun):mix(#a8566a,#ee8f68,sun); float b=abs(fract(h*(i==0?55.:80.)+nb)-.5)/fwidth(h*(i==0?55.:80.)); q=mix(q,#7a3c56,(1.-smoothstep(.6,1.5,b))*.45*step(.42,nc)); q=mix(q,HAZE,smoothstep(.05,-.003,h)*.85); c=mix(q,c,smoothstep(m-w,m+w*.2,h)); c=mix(c,#3a2445,(1.-smoothstep(.7,1.7,abs(h-m)/w))*(i==0?.6:.95)*smoothstep(-.002,.02,h)); }`
  },
  clay: {
    sun: [-11, 15, 15], round: 1, haze: 'toLin(#f8dcb4)*1.25',
    ground: `
      if(top){ vec2 p=vW.xz; float big=fbm2(p*.16); c=mix(#bf8656,#d6a36c,smoothstep(.3,.65,big)); bump=.055*fbm2(p*1.1)+.0035*n2(p*26.)+.0016*n2(p*70.); c*=.93+.14*n2(p*60.)*smoothstep(12.,3.,d)+.03; }
      else { float y=vW.y+.10*fbm2(vec2(vW.z*.7,1.)), b=n2(vec2(y*3.2,3.)); c=mix(#b85a3c,#dd8a58,smoothstep(.42,.50,b)); c=mix(c,#e9b27c,smoothstep(.70,.75,b)); bump=.05*b+.04*fbm2(vec2(vW.z*2.,vW.y*3.)); }`,
    surface: `
      { float m=lum(c); c=mix(vec3(m),c,1.18); bump=.004*n3(vO*21.)+.0009*n3(vO*75.);
      #ifdef USE_MAP
        c=mix(c,diffuse*texture2D(map,vUv,6.).rgb*1.04,.72); bump+=.012*lum(texture2D(map,vUv,1.5).rgb);
      #endif
      }
`,
    light: `
      c=toLin(c); vec3 R=reflect(-vv,N); float hemi=.5+.5*dot(N,up), wrap=smoothstep(-.02,1.,l), fr=pow(1.-max(dot(N,vv),0.),3.); vec3 o=c*(vec3(2.9,2.3,1.65)*wrap+mix(vec3(.36,.24,.20),vec3(.42,.55,.80),hemi)*ao); o+=c*lamp*vec3(3.,1.5,.45); o+=.10*pow(max(dot(R,SV),0.),12.)*vec3(1.,.9,.7)*l; o+=mix(c,vec3(.6),.3)*fr*hemi*.28*ao;
      #ifdef GOLDY
        o=toLin(#f0a818)*(vec3(2.6,2.2,1.7)*wrap+.5*hemi+.2)+vec3(1.,.8,.4)*(pow(max(dot(R,SV),0.),40.)*2.5+.35*smoothstep(.0,.9,R.y)*hemi);
      #endif
      c=mix(o,HAZE,smoothstep(20.,260.,d));`,
    sky: `
      vec3 c=toLin(mix(#f8dcb4,#a8cfd6,smoothstep(.0,.35,h)))*1.25; c=mix(c,toLin(#5fa3c4)*1.15,smoothstep(.2,.8,h));
      for(int i=0;i<3;i++){ float fi=float(i), y0=.14+.15*fi, many=12.-2.*fi, wide=6.2831853/many, cell=fract((a+fi*.4)/6.2831853)*many, id=floor(cell), u=fract(cell)-.5; float hh=0.,sh_=0.; for(int j=0;j<6;j++){ float fj=float(j), r=(.055+.05*h2(vec2(id,fj+fi*7.)))*(1.-.35*abs(fj-2.5)/2.5); vec2 ctr=vec2((fj-2.5)*.085,y0+r*.35+.03*h2(vec2(id+3.,fj))); vec2 q=vec2((u-ctr.x)*wide,h-ctr.y); q.y*=1.25; float dd=1.-dot(q,q)/(r*r)+.22*(n2(q*70.+fj)-.5); if(dd>hh){hh=dd; vec3 nn=normalize(vec3(q/r,sqrt(max(dd,.0)))); sh_=.55+.45*dot(nn,normalize(vec3(-.5,.75,.45)))+.18*(n2(q*110.)-.5);} } float on=smoothstep(.0,.10,hh)*step(.25,h2(vec2(id,fi+40.))); c=mix(c,mix(toLin(#b9a9b8),vec3(1.30,1.20,1.05),clamp(sh_,0.,1.)),on); }
      for(int i=0;i<2;i++){ float m,g; WRAP(m,(i==0?mesa(a,3.7)*1.8:mesa(a+1.7,8.1)*1.25)) WRAP(g,n2(vec2(a*(i==0?22.:30.),2.))) float b=n2(vec2(h*90.,1.)+.3*g); vec3 q=toLin(mix(i==0?#c99a92:#b8644a,i==0?#e3bda0:#e39a68,smoothstep(.2,.8,g*.7+.3*b+.25*smoothstep(m-.03,m,h)))); c=mix(mix(q*1.15,HAZE,smoothstep(.05,-.003,h)*.85),c,smoothstep(m-.0015,m+.0005,h)); }`
  }
};
const NAMES = { ink: 'Ink comic', clay: 'Clay models' }, ALL = Object.keys(STYLES); if (!STYLES[ASK] && !WORDS.get('look')) ASK = 'ink'; let open = false, panel = null, shown = '';
function pick(name) {
  if (name === ASK) return; try { localStorage.setItem('desert style', name); } catch (e) {} const q = new URLSearchParams(location.search); q.delete('look'); q.set('style', name); if (!change) { location.search = q; return; }
  ASK = name; try { history.replaceState(null, '', '?' + q); } catch (e) {} change();
}
let change = null;
(window.EXTRAS = window.EXTRAS || []).push({
  name: 'debugging menu', keys: [['P', 'debugging menu']],
  key(code) { if (code === 'KeyP') { open = !open; return true; } if (!open) return false; const n = /^Digit[12]$/.test(code) ? +code[5] - 1 : code === 'ArrowUp' ? (ALL.indexOf(ASK) + ALL.length - 1) % ALL.length : code === 'ArrowDown' ? (ALL.indexOf(ASK) + 1) % ALL.length : -1; if (n < 0) return false; pick(ALL[n]); return true; },
  wheel(d) { if (!open || !d) return false; pick(ALL[(ALL.indexOf(ASK) + d + ALL.length) % ALL.length]); return true; },
  draw() {
    const now = open ? ASK || '-' : ''; if (now === shown) return; shown = now; if (!panel) { panel = document.createElement('div'); panel.id = 'debug'; panel.style.cssText = 'position:fixed;left:18px;top:14px;background:#f3e6c8;color:#2b1d3c;border:2px solid #2b1d3c;padding:8px 14px 10px;pointer-events:none;min-width:190px'; document.body.append(panel); }
    panel.style.display = open ? '' : 'none'; panel.innerHTML = '<b>Art style</b>' + ALL.map((k, i) => `<div style="margin:3px -8px 0;padding:1px 8px;${k === ASK ? 'background:#2b1d3c;color:#f3e6c8' : ''}">${i + 1}&ensp;${NAMES[k]}</div>`).join('') + '<div style="margin-top:7px;font-size:13px">Wheel or 1 or 2 changes it<br>P closes this</div>';
  }
});
for (const s of Object.values(STYLES)) for (const k of ['ground', 'light', 'sky']) s[k] = s[k].replace(/HAZE/g, '(' + s.haze + ')');
let st = STYLES[ASK]; if (!st) return;
LOOK.style = ASK; LOOK.L = Object.assign({}, LOOK.L, { lamp: 0.5 });
const EYE = { value: V(0, 0, 0) }, MODE = { value: 0 }, SUNV = { value: V(0, 1, 0) }, SUNW = { value: V(...st.sun).normalize() }, LAMP = { value: V(-4.45, 1.88, -7.40) }, MID = { value: new T3.Vector2() }, GAPS = { value: [0, 2, 4, 6].map(i => NAILS.LIPS[i + 1] === undefined ? new T3.Vector2(1e4, 1e4) : new T3.Vector2(NAILS.LIPS[i], NAILS.LIPS[i + 1])) }, NEAR = 24;
function patch(s, basic) {
  Object.assign(s.uniforms, { uMode: MODE, uSunV: SUNV, uLamp: LAMP, uEye: EYE, uMid: MID, uGap: GAPS, uSunW: SUNW });
  if (basic) {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMode;' + TOOLS).replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', glsl(`vec3 c=outgoingLight; if(uMode>.5){ if(diffuseColor.a<.9)discard; gl_FragColor=vec4(.5,.5,1.,0.); } else { ${st.basic || ''} ${ASK === 'clay' ? 'c=toLin(c)*.95;' : ''} gl_FragColor=vec4(c,diffuseColor.a); }`)).replace('#include <fog_fragment>', ''); return;
  }
  const keeper = s.vertexShader.includes('attribute vec4 aFx');
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vNv,vNo;' + (keeper ? '' : 'varying vec3 vO;\n#ifdef OWN\nattribute vec3 own;\n#endif\n')).replace('#include <project_vertex>', '#include <project_vertex>\nvNv=transformedNormal;vNo=normal;' + (keeper ? '' : '\n#ifdef OWN\nvO=own;\n#else\nvO=position;\n#endif\n') + '\n#ifdef USE_INSTANCING\nvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
  if (!s.fragmentShader.includes('#include <shadowmask_pars_fragment>')) s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>');
  s.fragmentShader = (keeper ? '#define KEEPER\n' : '') + s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMode;uniform vec3 uSunV,uLamp,uEye,uSunW;uniform vec2 uMid,uGap[4];varying vec3 vW,vNv,vNo;' + (keeper ? '' : 'varying vec3 vO;') + TOOLS + `
    vec3 bumped(vec3 N,float b){ vec3 X=dFdx(-vViewP),Y=dFdy(-vViewP),A=cross(Y,N),B=cross(N,X); float D=dot(X,A); vec3 g=sign(D)*(dFdx(b)*A+dFdy(b)*B); return normalize(abs(D)*N-g); }`.replace(/-vViewP/g, 'vW'))
    .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', glsl(`
    vec3 c=diffuseColor.rgb, No=normalize(vNo), N=normalize(vNv), vv=normalize((viewMatrix*vec4(uEye-vW,0.)).xyz), up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), SV=uSunV; float d=length(vW-uEye), ink=0., bump=0., tone=1., s=0., s2=0., ao=1.; bool top=false;
    #ifdef DOUBLE_SIDED
      if(dot(N,vv)<0.)N=-N;
    #endif
    #ifdef PHONG
      #ifdef FLATSHADED
        N=normal;
      #endif
    #endif
    vec3 N0=N;
    #ifdef KEEPER
      ao=vFx.x;
    #endif
    #ifdef GROUND
      top=abs(dot(N,up))>.5; { ${st.ground}
 } if(top){ if(dot(N,up)<0.)N=-N; N=normalize(mix(N,up,.8*smoothstep(8.,24.,d))); N0=N; }      /* the ground always faces up: seen from very low, a ripple counted as turned away, went dark and got a box drawn round it */
    #else
      { ${st.surface}
 }
    #endif
    if(bump!=0.){ vec3 W=(vec4(N,0.)*viewMatrix).xyz; W=bumped(W,bump); N=normalize((viewMatrix*vec4(W,0.)).xyz); }
    float far_=smoothstep(${NEAR}.-5.,${NEAR}.-1.,max(abs(vW.x-uMid.x),abs(vW.z-uMid.y))), sh=mix(getShadowMask(),1.,far_); for(int i=0;i<4;i++)if(vW.x>uGap[i].x-.16&&vW.x<uGap[i].y+.16&&vW.y<-.01)sh*=smoothstep(-.02,.02,vW.y-(vW.x-uGap[i].x)/uSunW.x*uSunW.y); float l=max(dot(N,SV),0.)*sh; vec3 toL=uLamp-vW; float ld=length(toL), lamp=max(0.,dot((viewMatrix*vec4(toL/ld,0.)).xyz,N)*.7+.3)/(1.+ld*ld*3.)*smoothstep(5.,2.,ld);
    if(uMode>.5) gl_FragColor=vec4(N0*.5+.5,top?.9:1.); else { ${st.light} gl_FragColor=vec4(c,diffuseColor.a); }`)).replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '').replace('#include <encodings_fragment>', '');
}
const plain = function (s) { patch(s, false); }, flat = function (s) { patch(s, true); };
THREE.MeshLambertMaterial.prototype.onBeforeCompile = plain; THREE.MeshPhongMaterial.prototype.onBeforeCompile = plain; THREE.MeshBasicMaterial.prototype.onBeforeCompile = flat;
for (const [m, k] of [[THREE.MeshLambertMaterial, 'lit '], [THREE.MeshPhongMaterial, 'lit '], [THREE.MeshBasicMaterial, 'flat ']]) m.prototype.customProgramCacheKey = () => k + ASK;
for (const m of [LOOK.solid, LOOK.skin]) { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFx;varying vec4 vFx;varying vec3 vO;').replace('#include <project_vertex>', '#include <project_vertex>\nvFx=aFx;vO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFx;varying vec3 vO;'); patch(s, false); }; m.customProgramCacheKey = () => 'keeper-' + ASK + (m === LOOK.skin); }
function finish(renderer) {
  const v = new T3.Vector2(), quad = new T3.Mesh(new T3.PlaneGeometry(2, 2)), room = new T3.Scene(), eye = new T3.Camera(); quad.frustumCulled = false; room.add(quad); let A, B, w = 0, h = 0; const made = new Set(), SS = ASK === 'ink' ? 2 : 1.5;
  const U = { tC: { value: null }, tD: { value: null }, tN: { value: null }, tT: { value: null }, tA: { value: null }, res: { value: v }, nf: { value: new T3.Vector2() }, tan_: { value: new T3.Vector2() } };
  const head = 'uniform sampler2D tC,tD,tN,tT,tA;uniform vec2 res,nf,tan_;' + TOOLS + 'float idep(vec2 u){float z=texture2D(tD,u).x*2.-1.;return (nf.y+nf.x-z*(nf.y-nf.x))/(2.*nf.x*nf.y);} float dep(vec2 u){return 1./idep(u);} vec3 nor(vec2 u){return texture2D(tN,u).xyz*2.-1.;} vec3 pos(vec2 u){return vec3((u*2.-1.)*tan_,-1.)*dep(u);}';
  const pass = frag => { const m = new T3.ShaderMaterial({ uniforms: U, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: glsl(head + frag), depthTest: false, depthWrite: false }); made.add(m); return to => { quad.material = m; renderer.setRenderTarget(to || null); renderer.render(room, eye); }; };
  const target = (x, y, depth) => { const t = new T3.WebGLRenderTarget(x, y, { type: T3.HalfFloatType, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter }); if (depth) t.depthTexture = new T3.DepthTexture(x, y, T3.UnsignedIntType); made.add(t); return t; };
  const LINES = `const vec2 uFold=vec2(.75,1.1); float lines(vec2 px,float width){      /* 1 over the distance is straight along any flat face, so only a real edge bends it. Every sample sits in the middle of a dot of the double size picture, the same number to both sides */
    vec2 tx=1./(res*${SS}.), u=(floor(px*${SS}.)+.5)*tx; vec3 n0=nor(u); float i0=idep(u), d0=1./i0, e=0.; float wd=width*mix(1.25,.5,smoothstep(3.,22.,d0)); for(int i=0;i<4;i++){ vec2 o=max(vec2(1.),floor((i<2?1.:.7)*wd*.5*${SS}.+.5))*(i==0?vec2(1.,0.):i==1?vec2(0.,1.):i==2?vec2(1.,1.):vec2(1.,-1.))*tx; float a=idep(u+o),b=idep(u-o); vec3 na=nor(u+o),nb=nor(u-o); float dm=1./max(i0,max(a,b)); float flat_=step(abs(texture2D(tN,u).a-.9),.02)*step(abs(texture2D(tN,u+o).a-.9),.02)*step(abs(texture2D(tN,u-o).a-.9),.02), need=mix(.02,.07,flat_), inside=step(max(a,b)*.985,i0);      /* flat_: ripples in the sand are no edges. inside: far away the line lies outside the thing, so that thin wood keeps its colour */
      float jump=smoothstep(need,need*2.5,abs(a+b-2.*i0)*dm)*smoothstep(260.,60.,dm)*mix(1.,.4,smoothstep(8.,40.,dm))*(1.-inside*smoothstep(4.,10.,dm)), fold=smoothstep(uFold.x,uFold.y,length(na-nb))*smoothstep(18.,7.,d0); e=max(e,max(jump,fold)); } return e; }
`;
  const down = 'vec3 full(vec2 u){vec2 e=.25/res*2.;return .25*(texture2D(tC,u+e*vec2(.5,.5)).rgb+texture2D(tC,u+e*vec2(-.5,.5)).rgb+texture2D(tC,u+e*vec2(.5,-.5)).rgb+texture2D(tC,u+e*vec2(-.5,-.5)).rgb);}';
  const AO = 'void main(){ vec2 u=gl_FragCoord.xy/res; float d=dep(u); vec3 P=pos(u),N=normalize(nor(u)); float R=.35, sum=0., ph=h2(gl_FragCoord.xy)*6.283; if(d>40.){gl_FragColor=vec4(1.);return;} for(int i=0;i<20;i++){ float f=(float(i)+.5)/20., a=ph+float(i)*2.39996; vec2 o=vec2(cos(a),sin(a))*sqrt(f)*R/d/tan_*.5; vec3 q=pos(u+o)-P; float l=length(q); sum+=max(0.,dot(q,N)/max(l,1e-4)-.10)*smoothstep(R*2.,R*.4,l); } gl_FragColor=vec4(clamp(1.-sum/20.*2.3,0.,1.)); }';
  const AOB = 'float ao(vec2 u){ float s=0.,w=0.,d=dep(u); for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){ vec2 q=u+vec2(i,j)*1.3/res; float k=1.-smoothstep(.0,.06,abs(dep(q)-d)/d)+.001; s+=texture2D(tA,q).x*k; w+=k; } return s/w; }';
  const FILM = 'vec3 film(vec3 x){return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.4545));}';
  const sharp = LINES + `void main(){ gl_FragColor=vec4(lines((floor(gl_FragCoord.xy)+.5)/${SS}.,2.6)); }`, EDGE = 'float drawn(vec2 p){ float s=0.; for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)s+=texture2D(tT,(p+vec2(i,j)*.42)/res).x; return s*.25; }'; let edge;
  const outlined = last => { const first = pass(sharp); return () => { if (!edge || edge.width !== A.width || edge.height !== A.height) { if (edge) edge.dispose(); edge = target(A.width, A.height); } first(edge); U.tT.value = edge.texture; last(); }; };
  let run;
  if (ASK === 'ink') { const last = pass(EDGE + down + `void main(){ vec2 p=gl_FragCoord.xy, u=p/res; vec2 wob=(vec2(n2(p*.035),n2(p*.035+40.))-.5)*1.4; vec3 c=full(u); float e=drawn(p+wob); c=mix(c,#2b1d3c,e*.95); c*=.985+.03*n2(p*.7); gl_FragColor=vec4(c,1.); }`); run = outlined(last); }
  if (ASK === 'clay') {
    const shade = pass(AO), mix_ = pass(AOB + down + `void main(){ vec2 u=gl_FragCoord.xy/res; float d=dep(u); vec3 c=full(u); if(d<150.)c*=mix(vec3(.32,.20,.20),vec3(1.),mix(1.,ao(u),smoothstep(40.,15.,d))); gl_FragColor=vec4(c,d); }`);
    const last = pass(FILM + `void main(){ vec2 p=gl_FragCoord.xy,u=p/res; float d=texture2D(tT,u).a; float R=clamp((1./7.-1./max(d,7.))*res.y*.052,0.,res.y*.0075)+clamp((1./d-1./1.1)*res.y*.004,0.,res.y*.006); vec3 s=texture2D(tT,u).rgb; float w=1.; for(int i=0;i<40;i++){ float f=(float(i)+.5)/40., a=float(i)*2.39996; vec2 o=vec2(cos(a),sin(a))*sqrt(f)*R; vec4 q=texture2D(tT,u+o/res); float k=q.a>=d*.92?1.:clamp((1./7.-1./max(q.a,7.))*res.y*.052/max(R,.001),0.,1.); s+=q.rgb*k; w+=k; } vec3 c=film(s/w*.44); c=mix(vec3(lum(c)),c,1.12); vec2 q=u-.5; c*=1.-.30*smoothstep(.12,.55,dot(q,q)); gl_FragColor=vec4(c,1.); }`);
    const x = {}; run = () => { if (!x.a || x.a.width !== w) { for (const k of 'ab') { if (x[k]) x[k].dispose(); x[k] = target(w, h); } } shade(x.a); U.tA.value = x.a.texture; mix_(x.b); U.tT.value = x.b.texture; last(); };
  }
  const right = V(0, 0, 0), over = V(0, 0, 0), dot = 2 * NEAR / 4096; right.crossVectors(V(0, 1, 0), SUNW.value).normalize(); over.crossVectors(SUNW.value, right);
  const paint = (sc, cam) => {
    const { sun, SUN } = window.GAME, t0 = sun.target.position; for (const k of [right, over]) { const s = t0.dot(k); t0.addScaledVector(k, Math.round(s / dot) * dot - s); } sun.position.set(t0.x + SUN[0], t0.y + SUN[1], t0.z + SUN[2]); MID.value.set(t0.x, t0.z);
    renderer.getDrawingBufferSize(v); if (v.x !== w || v.y !== h) { w = v.x; h = v.y; if (A) { A.dispose(); B.dispose(); } A = target(Math.ceil(w * SS), Math.ceil(h * SS), true); B = target(Math.ceil(w * SS), Math.ceil(h * SS)); }
    U.nf.value.set(cam.near, cam.far); const t = Math.tan(cam.fov * Math.PI / 360); U.tan_.value.set(t * cam.aspect, t); EYE.value.setFromMatrixPosition(cam.matrixWorld); SUNV.value.copy(SUNW.value).transformDirection(cam.matrixWorldInverse);
    MODE.value = 1; const auto = renderer.shadowMap.autoUpdate; renderer.setRenderTarget(B); renderer.render(sc, cam); renderer.shadowMap.autoUpdate = false; MODE.value = 0; renderer.setRenderTarget(A); renderer.render(sc, cam); renderer.shadowMap.autoUpdate = auto;
    U.tC.value = A.texture; U.tD.value = A.depthTexture; U.tN.value = B.texture; run(); renderer.setRenderTarget(null);
  };
  paint.dispose = () => { for (const m of made) m.dispose(); quad.geometry.dispose(); }; return paint;
}
let dome; const parts = window.EXTRAS; parts.splice(parts.findIndex(e => e.name === 'look'), 1);
function wear(G) {
  const { scene, sun, renderer } = G; st = STYLES[ASK]; LOOK.style = ASK; SUNW.value.set(...st.sun).normalize(); G.SUN.splice(0, 3, ...st.sun); sun.shadow.radius = ASK === 'clay' ? 3 : 1;
  if (dome) { scene.remove(dome); dome.geometry.dispose(); dome.material.dispose(); scene.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; }); for (const m of [G.GOLDEN, LOOK.solid, LOOK.skin]) m.needsUpdate = true; }
  dome = new T3.Mesh(new T3.SphereGeometry(180, 64, 40), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, fog: false, uniforms: { S: SUNW, uMode: MODE }, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: glsl('uniform vec3 S;uniform float uMode;varying vec3 v;' + TOOLS + `\nvoid main(){ if(uMode>.5){gl_FragColor=vec4(.5,.5,1.,1.);return;} vec3 v0=normalize(v); float h=v0.y,a=atan(v0.z,v0.x),seam=smoothstep(2.2,3.14159,a); ${st.sky} gl_FragColor=vec4(c,1.); }`) })); dome.renderOrder = -9; dome.frustumCulled = false; scene.add(dome);
  if (G.paint) G.paint.dispose(); G.paint = finish(renderer);
}
parts.push({
  name: 'look',
  init(G) {
    const { scene, sun } = G; scene.background = null; scene.fog = null; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.00015; sun.shadow.normalBias = 0.017; Object.assign(sun.shadow.camera, { left: -NEAR, right: NEAR, top: NEAR, bottom: -NEAR }); sun.shadow.camera.updateProjectionMatrix(); G.cam.far = 900; G.cam.updateProjectionMatrix();
    scene.traverse(o => { const m = o.material; if (m && m.isMeshLambertMaterial && m.vertexColors && m.side === T3.DoubleSide && m.map) { m.defines = { GROUND: 1 }; o.castShadow = false;
      m.color.set('#fff'); m.needsUpdate = true; } }); G.GOLDEN.defines = Object.assign(G.GOLDEN.defines || {}, { GOLDY: 1 }); G.GOLDEN.needsUpdate = true; wear(G); change = () => wear(G);
  },
  draw() { dome.position.copy(window.GAME.cam.position); }
});
})();
