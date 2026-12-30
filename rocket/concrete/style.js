(function () {
  const v3 = hex => `vec3(${[16, 8, 0].map(s => ((hex >> s & 255) / 255).toFixed(3)).join()})`, pick = list => list.map((c, i) => i < list.length - 1 ? `k<${i + 1}.?${v3(c)}:` : v3(c)).join('');
  const PLAIN = {
    zWall: 'vec3 zWall(vec3 c,float r){ return c; }',
    zGrime: 'float zGrime(float g){ return .62+.6*g; }',
    zLight: 'vec3 zLight(vec3 N,vec3 l){ return l; }',
    zFrame: '#define ZFRAME .35',
    zPane: 'vec3 zPane(vec3 c,float on,vec2 f,float h){ return c; }',
    zRoom: 'vec3 zRoom(vec3 c){ return c; }',
    zHall: 'vec3 zHall(vec3 c){ return zRoom(c); }',
    zBand: 'vec3 zBand(vec3 c){ return zRoom(c); }',
    zFar: 'vec3 zFar(vec3 base,vec3 c,vec3 n){ return c; }',
    zWin: 'vec3 zWin(vec3 c,float pane,float soft,float h){ return c; }',
    zLit: 'vec3 zLit(vec3 a,vec3 l,vec3 w){ return l; }',
    zDead: 'float zDead(vec2 u,vec3 w){ return 1.; }',
    zShut: '#define ZSHUT .84',
    zTube: 'vec3 zTube(vec3 c,float h){ return c; }',
    zCloth: 'vec3 zCloth(vec3 c){ return c; }',
    zSign: 'vec4 zSign(vec3 c){ return vec4(c,1.); }',
    zSky: 'vec3 zSky(vec3 d){ return skyAt(d); }',
    zLook: 'vec3 zLook(vec3 c,vec3 w){ return fog(c,w); }',
  };
  const HELP = `
    float zGlow=0.; vec3 zRaw=vec3(0.);
    float zh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float zn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(zh(i),zh(i+vec2(1.,0.)),f.x),mix(zh(i+vec2(0.,1.)),zh(i+1.),f.x),f.y); }
    float zlum(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
    float zbright(vec3 a,vec3 l){ return dot(l,vec3(1.))/max(dot(a,vec3(1.)),.02); }                                        // how much light fell on it
    vec3 zface(vec3 w){ vec3 n=normalize(cross(dFdx(w),dFdy(w))); return dot(n,w-uCam)>0.?-n:n; }                            // the way a flat piece faces
    vec2 zflat(vec3 w,vec3 n){ vec3 a=abs(n); return a.y>.7?w.xz:vec2(a.x>a.z?w.z:w.x,w.y); }                                       // about how many metres across that piece
    `;
  const SLOWNOISE = HELP.slice(HELP.indexOf('float zn('), HELP.indexOf('float zlum(')), QUICK = HELP.replace('float zGlow=0.;', 'uniform sampler2D uGrain; float zGlow=0.;').replace(SLOWNOISE, 'float zn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(uGrain,(i+f+.5)/256.,0.).r; }\n    ');
  const grain = () => { const a = new Uint8Array(256 * 256 * 4); let z = 9; for (let i = 0; i < a.length; i++) { z = (z * 1664525 + 1013904223) >>> 0; a[i] = z >>> 24; } const t = new THREE.DataTexture(a, 256, 256, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const NEAR = side => `\n#ifdef Z_ROAD\n#define ZSIDE ${side}\n#else\n#define ZSIDE 1.\n#endif\nvoid zMain(); void main(){ zMain();\n#ifndef SEE\nif(gl_FragColor.a>.999) gl_FragColor.a=gl_FragCoord.w*ZSIDE;\n#endif\n}\n#define main zMain\n`;
  const POST = `
    uniform sampler2D t,b,uNoise; uniform vec2 px,tanf; uniform float uTime,bloom,kick,wet,asp,seed,day; uniform mat3 rot; uniform vec3 pos,up,air; uniform float size;
    float A(vec2 p){ return max(abs(textureLod(t,p,0.).a),1e-5); }                                                               // 1 / metres away. On a flat surface this runs in a straight line across the picture, so any bend in it is an edge
    vec2 crease(vec2 p,float w){ vec2 q=px*w; float c=A(p), x=A(p+vec2(q.x,0.))+A(p-vec2(q.x,0.))-2.*c, y=A(p+vec2(0.,q.y))+A(p-vec2(0.,q.y))-2.*c; return vec2(max(x,0.)+max(y,0.),max(-x,0.)+max(-y,0.))/c; } // x: hollow edges, y: outer edges
    float ph(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float pn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ph(i),ph(i+vec2(1.,0.)),f.x),mix(ph(i+vec2(0.,1.)),ph(i+1.),f.x),f.y); }
    vec3 curve(vec3 col){ col=max(col,0.); float m=max(col.r,max(col.g,col.b)); if(m>.8){ float x=(m-.8)/.2, f=.8+.2*x/pow(1.+x*x*x,.3333); col*=f/m; col=mix(col,vec3(f),smoothstep(1.15,4.5,m)*.86); } return col; }
    float rush(vec2 c){ float a=atan(c.y,c.x)*26., i=floor(a), h=ph(vec2(i,floor(uTime*14.))), r=length(c*vec2(1.,.9)); return step(.62,h)*smoothstep(.5,.2,abs(fract(a)-.5))*smoothstep(.34+.25*h,.80,r)*step(.05,kick); } // streaks round the edge while you boost
    `;
  const NEUTRAL = { sky: [1, 1, 1], ground: [1, 1, 1], light: [1, 1, 1], fill: .55, strength: 1, from: [30, 46, -26], sunCol: [0, 0, 0], rain: 0, road: [1, 1, 1] };
  const STYLES = {
    today: {},
    comic: {
      look: { ...NEUTRAL, low: [.98, .90, .74], mid: [.62, .82, .84], top: [.30, .60, .72], deep: [.80, .70, .66], sun: [.52, .58, -.50], fog: .0010, sink: .35, day: 1, lit: 0, bloom: 0 }, lamps: 0, flatSigns: true, font: '"Bahnschrift","Avenir Next Condensed","Arial Narrow",sans-serif',
      glsl: {
        zWall: `vec3 zWall(vec3 c,float r){ float k=floor(fract(r*37.7)*7.); return ${pick([0xeed6a8, 0xe3a79a, 0xf4ead2, 0xb9b0cf, 0xc9d2cc, 0xd88f8c, 0xe2c489])}; }`,
        zGrime: 'float zGrime(float g){ return g>.36?1.:.93; }', zFrame: '#define ZFRAME .82',
        zLight: 'float zDark=0.; vec3 zLight(vec3 N,vec3 l){ float s=max(step(.1,dot(N,uSunDir)),step(.5,N.y)); zDark=1.-s; return mix(vec3(.60,.56,.80),vec3(1.03,1.,.95),s); }',
        zPane: `vec3 zPane(vec3 c,float on,vec2 f,float h){ vec3 g=mix(${v3(0x2c4560)},${v3(0x54809a)},step(.5,fract(f.x*.9+f.y*.8+h))); return mix(g,${v3(0xffdf8a)},on*step(.80,h)); }`,
        zRoom: 'vec3 zRoom(vec3 c){ return max(c.r,max(c.g,c.b))<.24?vec3(.45,.40,.55):min(floor(c*3.+.65)/3.*.95+.05,vec3(1.)); }',
        zHall: 'vec3 zHall(vec3 c){ float m=max(c.r,max(c.g,c.b)); return m<.135?vec3(.97,.90,.76):m<.168?vec3(.72,.58,.66):m<.24?vec3(.84,.70,.74):zRoom(c); }', zBand: 'vec3 zBand(vec3 c){ return vec3(.20,.17,.33); }',
        zFar: 'vec3 zFar(vec3 base,vec3 c,vec3 n){ return zWall(base,fract(base.r*91.7+base.b*13.))*zLight(n,c); }',
        zWin: 'vec3 zWin(vec3 c,float pane,float soft,float h){ return mix(c,c*vec3(.42,.52,.68),pane*soft*step(.12,h)); }',
        zLit: `vec3 zLit(vec3 a,vec3 l,vec3 w){ float k=smoothstep(.70,.76,zbright(a,zRaw));
          #ifdef Z_ROAD
          float d=zlum(a); a=mix(${v3(0xb7a9ae)},${v3(0x8d7f8c)},1.-smoothstep(.07,.10,d));
          #elif !defined(Z_TRUCK) && !defined(Z_CARS)
          a=zGlow>.5?a:pow(a,vec3(.40))*vec3(1.,.95,.93);
          #else
          a=pow(a,vec3(.72))*1.14; return mix(a*mix(vec3(.80,.74,.86),vec3(1.05,1.02,.97),k),a*1.05,clamp(zGlow,0.,1.));
          #endif
          return mix(a*mix(vec3(.58,.54,.78),vec3(1.03,1.,.95),k),a*1.05,clamp(zGlow,0.,1.)); }`,
        zSign: `vec4 zSign(vec3 c){ float m=max(c.r,max(c.g,c.b)), a=smoothstep(.45,.6,m); return vec4(c/max(m,.01)*a,a); }`,
        zSky: `vec3 zSky(vec3 d){ float h=d.y; vec3 c=h<.05?uSkyLow:h<.13?mix(uSkyLow,uSkyMid,.5):h<.30?uSkyMid:mix(uSkyMid,uSkyTop,.75); vec2 p=vec2(atan(d.x,-d.z)*3.2,h*9.); float n=zn(p*vec2(1.,1.3)+3.)*.6+zn(p*2.7)*.28+zn(p*6.)*.12, m=zn(p*vec2(1.,1.3)+vec2(3.,3.25))*.6+zn(p*2.7+vec2(0.,.4))*.28+zn(p*6.)*.12, in1=step(.56,n)*step(.03,h)*step(h,.42);
          return mix(c,mix(vec3(.86,.84,.90),vec3(1.,.98,.92),step(m,n+.02)),in1); }`,
        zLook: `vec3 zLook(vec3 c,vec3 w){ float d=length(w-uCam);
          #if !defined(Z_TRUCK) && !defined(Z_CARS) && !defined(Z_ROAD)
          if(zDark>.5&&d<70.){ vec2 q=zflat(w,zface(w)); float a=(q.x+q.y)*1.15, k=fwidth(a), wide=.16*zn(q*.35)+.02, s=1.-smoothstep(wide,wide+k*1.2,abs(fract(a)-.5)); c*=1.-.26*s*(1.-smoothstep(25.,70.,d)); }   // drawn lines on the shadow sides near you
          #endif
          return fog(c,w); }` },
      fire: `vec4 zFire(vec4 p){ float b=max(p.r,max(p.g,p.b)); if(p.a<.24) return vec4(0.); vec3 c=b>2.3?vec3(1.,.98,.84):b>1.15?vec3(1.,.82,.28):vec3(.96,.40,.16); if(p.a<.40) c=vec3(.13,.10,.20); return vec4(c,1.); }
        vec4 zPuff(vec4 p){ if(p.a<.13) return vec4(0.); vec3 c=p.rgb/p.a; return vec4(p.a<.17?vec3(.30,.26,.38):zl(c)>.62?vec3(.99,.97,.92):vec3(.80,.77,.86),1.); }`,
      post: `void main(){ vec3 col=min(texture2D(t,u).rgb,1.); float z=1./A(u); vec2 e=crease(u,1.1*size); float fine=1.-smoothstep(0.,30.,z), line=smoothstep(.010+z*.00003+.018*fine,.030+z*.00008+.05*fine,max(e.x*.8,e.y))*mix(1.,.20,smoothstep(28.,280.,z))*step(z,3000.);
        col=mix(col,vec3(.12,.095,.20),line*.94); col=mix(col,vec3(1.,.99,.94),rush(u-.5)*.85); gl_FragColor=vec4(col,1.); }`,
      tag: { bg: '#fff8e4', ink: '#1f1833', line: '#1f1833' },
      css: `body{color:#1f1833;font-family:"Bahnschrift","Avenir Next Condensed","Arial Narrow",sans-serif}#fuel,#race,#keys,#sat,#pops div,#join{background:#fff8e4;color:#1f1833;border:2.5px solid #1f1833;border-radius:3px;text-shadow:none;box-shadow:none}#sat{background:#ffe08a}#satline,#places .me,#keys td:first-child{color:#1f1833}#places .me{background:#ffe08a}#sattime{color:#1f1833}#sat.late #sattime{color:#c2202c}#fuel .bar{background:#fff;box-shadow:0 0 0 2px #1f1833;border-radius:0}#fuel i{background:#ffc53a;border-radius:0}#fuel.near i{background:#7ad48c;box-shadow:none}#pops .good b{color:#1d7a3e}#pops .bad b{color:#c2202c}#big{color:#ffdf5a;-webkit-text-stroke:3px #1f1833;paint-order:stroke fill;text-shadow:5px 5px 0 #1f1833;font-style:italic}#firms{border-color:#1f1833}` },
    poster: {
      look: { ...NEUTRAL, low: [.93, .93, .93], mid: [.93, .93, .93], top: [.90, .90, .90], deep: [.7, .7, .7], sun: [.62, .50, -.35], fog: .0021, sink: .6, day: 1, lit: 0, bloom: 0, from: [34, 40, -14] }, lamps: 0, flatSigns: true, font: '"Impact","Haettenschweiler","Arial Narrow Bold",sans-serif', weight: 400,
      glsl: {
        zWall: 'vec3 zWall(vec3 c,float r){ return vec3(r<.3?.80:r<.75?.95:.68); }', zGrime: 'float zGrime(float g){ return 1.; }', zFrame: '#define ZFRAME .0',
        zLight: 'float zK=1.; vec3 zLight(vec3 N,vec3 l){ zK=max(step(.1,dot(N,uSunDir)),step(.5,N.y)); return vec3(zK>.5?1.:abs(N.z)>.7?.42:.10); }',
        zPane: `vec3 zPane(vec3 c,float on,vec2 f,float h){ return zK>.5?vec3(.06):on*step(.3,h)>.5?${v3(0xf4c430)}:vec3(.55)*step(.62,h); }`,
        zRoom: `vec3 zRoom(vec3 c){ float y=zlum(c); return y>.42?${v3(0xf4c430)}:y>.2?vec3(.55):vec3(.05); }`,
        zFar: 'vec3 zFar(vec3 base,vec3 c,vec3 n){ return vec3(.86)*zLight(n,c); }',
        zWin: 'vec3 zWin(vec3 c,float pane,float soft,float h){ return mix(c,vec3(zK>.5?.15:.62),pane*soft*step(zK>.5?.25:.72,h)*.9); }',
        zLit: `vec3 zInk(vec3 c){ float M=max(c.r,max(c.g,c.b)),m=min(c.r,min(c.g,c.b)),s=(M-m)/max(M,.001),y=zlum(c);
          #if defined(Z_TRUCK) || defined(Z_CARS)
          if(s>.60&&M>.30){ if(c.r>=c.g&&c.g>=c.b*.9) return c.g/c.r>.66?${v3(0xf4c430)}*min(1.,.4+M):${v3(0xf0641e)}*min(1.,.35+M*.8); if(c.g>c.r*1.5&&c.b>c.r*1.4&&abs(c.g-c.b)<.35*M) return ${v3(0x12a7a0)}*min(1.,.45+M*.9); }
          return vec3(smoothstep(.02,.60,y));
          #elif defined(USE_MAP)
          if(s>.45&&M>.30&&c.r>c.b){ return c.g/c.r>.66?${v3(0xf4c430)}:${v3(0xf0641e)}; } if(c.g>c.r*1.5&&c.b>c.r*1.4) return ${v3(0x12a7a0)}; return vec3(smoothstep(.25,.6,y));
          #else
          if(zGlow>.5) return s>.3&&c.r>c.b*1.3?${v3(0xf4c430)}:vec3(.97); return vec3(smoothstep(.05,.42,y));
          #endif
          }
          vec3 zLit(vec3 a,vec3 l,vec3 w){ float k=smoothstep(.70,.76,zbright(a,zRaw));
          #ifdef Z_ROAD
          float d=zlum(a); a=vec3(d<.08?.36:.70); return a*mix(.30,1.,k);
          #endif
          a=zInk(a);
          #if defined(Z_TRUCK) || defined(Z_CARS)
          return a*mix(.80,1.05,max(k,clamp(zGlow,0.,1.)));
          #endif
          return mix(a*mix(.42,1.,k),a,clamp(zGlow,0.,1.)); }`,
        zSign: `vec4 zSign(vec3 c){ float m=max(c.r,max(c.g,c.b)), a=smoothstep(.45,.6,m); return vec4(${v3(0xf4c430)}*a,a); }`,
        zSky: `vec3 zSky(vec3 d){ vec3 s=normalize(vec3(-.10,.17,-1.)); float a=length(d-s); if(d.y>-.02&&a<.20) return ${v3(0xf4c430)}; vec2 q=vec2(dot(d,normalize(cross(s,vec3(0.,1.,0.)))),d.y-s.y); float ray=step(.5,fract(atan(q.y,q.x)/6.2832*22.)); return vec3(mix(.97,.80,ray*step(.225,a))); }`,
        zLook: `vec3 zLook(vec3 c,vec3 w){ float d=length(w-uCam), f=1.-exp(-max(0.,d-40.)*uFog); f=floor(f*5.+.5)/5.; float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
          #if !defined(Z_TRUCK) && !defined(Z_CARS) && !defined(USE_MAP)
          if(s>.16&&!(c.r>.6&&c.g>.45&&c.b<.4)){ c=vec3(zlum(c)); s=0.; }
          #endif
          return mix(c,vec3(.93),f*(1.-.55*step(.2,s))); }` },
      fire: `vec4 zFire(vec4 p){ float b=max(p.r,max(p.g,p.b)); if(p.a<.24) return vec4(0.); vec3 c=b>1.5?vec3(1.):${v3(0xf4c430)}; if(p.a<.42) c=vec3(.03); return vec4(c,1.); }
        vec4 zPuff(vec4 p){ if(p.a<.13) return vec4(0.); vec3 c=p.rgb/p.a; return vec4(vec3(p.a<.18?.05:zl(c)>.62?.97:.62),1.); }`,
      post: `vec3 paper(vec2 p){ return vec3(.935,.895,.805)*(1.-.05*pn(p*.9)-.05*pn(p*.23)); }
        void main(){ vec2 at=gl_FragCoord.xy/size; vec3 col=min(texture2D(t,u).rgb,1.), off=min(texture2D(t,u+vec2(1.6,-1.2)*px*size).rgb,1.); float M=max(col.r,max(col.g,col.b)), M2=max(off.r,max(off.g,off.b)), s2=(M2-min(off.r,min(off.g,off.b)))/max(M2,.01)*step(.16,M2), y=M; if(A(u)>.9){ gl_FragColor=vec4(texture2D(t,u).rgb,1.); return; }
          float z=1./A(u); vec2 e=crease(u,1.3*size); float fine=1.-smoothstep(0.,30.,z), line=smoothstep(.012+z*.00004+.03*fine,.032+z*.0001+.07*fine,max(e.x*.7,e.y))*step(z,260.);
          y=clamp(y,0.,1.); float hue=step(.22,s2), cov=hue>.5?smoothstep(.62,.22,y)*.75:y>.60?0.:smoothstep(.66,.12,y); cov=floor(cov*6.+.5)/6.; vec2 q=mat2(.707,.707,-.707,.707)*at/5.2; vec2 f=fract(q)-.5; float r=length(f)*1.0, dot1=smoothstep(.09,-.09,r-sqrt(cov/3.1416)*1.05), dot2=smoothstep(-.09,.09,length(abs(f)-.5)-sqrt((1.-cov)/3.1416)*1.05); float ink=cov<.03?0.:cov>.93?1.:cov<.5?dot1:dot2;
          vec3 P=paper(at); if(hue<.5&&y<.84) P*=vec3(.80,.785,.77); vec3 sheet=s2>.22?off/max(M2,.01)*P*1.06:P; sheet=mix(sheet,P,step(.75,pn(at*.55))*step(.6,pn(at*1.7+9.))*.35*step(.22,s2)); ink=max(ink,line); ink=max(ink,rush(u-.5)); ink*=1.-.10*pn(at*1.3)-.5*step(.93,pn(at*.8+40.)); gl_FragColor=vec4(mix(sheet,vec3(.085,.075,.095),clamp(ink,0.,1.)),1.); }`,
      tag: { bg: '#efe5ce', ink: '#16131a', line: '#16131a' },
      css: `body{color:#16131a;font-family:"Impact","Haettenschweiler","Arial Narrow Bold",sans-serif;letter-spacing:.03em}#fuel,#race,#keys,#sat,#pops div,#join{background:#efe5ce;color:#16131a;border:3px solid #16131a;border-radius:0;text-shadow:none;font-weight:400}#sat{background:#16131a;color:#efe5ce}#satline{color:#f4c430;font-weight:400;font-size:22px}#lap,#places .me,#firms{font-weight:400}#places .me{color:#efe5ce;background:#16131a}#keys td:first-child{color:#16131a}#sat.late #sattime{color:#ff6a4a;font-weight:400}#fuel .bar{background:#efe5ce;box-shadow:0 0 0 2px #16131a;border-radius:0}#fuel i{background:#16131a;border-radius:0}#fuel.near i{background:#f4c430;box-shadow:none}#fuel.dry i{background:#c2202c}#pops b{font-weight:400}#pops .good b{color:#16131a}#pops .bad b{color:#c2202c}#big{color:#efe5ce;background:#16131a;left:50%;right:auto;transform:translateX(-50%) rotate(-2deg);padding:4px 30px;text-transform:uppercase;font-weight:400;text-shadow:none;white-space:nowrap}#firms{border-color:#16131a}` },
    cardboard: {
      look: { sky: [1, .97, .92], ground: [.80, .66, .52], fill: .74, light: [1, .93, .80], strength: .62, from: [26, 46, -30], sunCol: [.10, .07, .03], rain: 0, road: [1, 1, 1], low: [.90, .82, .68], mid: [.62, .74, .72], top: [.36, .52, .56], deep: [.52, .40, .30], sun: [.45, .60, -.55], fog: .00125, sink: .7, day: 0, lit: .8, bloom: .35 }, lamps: .45, blur: true, font: '"Arial Black","Arial",sans-serif', weight: 900,
      glsl: {
        zWall: `vec3 zWall(vec3 c,float r){ float k=floor(fract(r*37.7)*8.); return ${pick([0xc89a62, 0xb58650, 0xd8b888, 0xc89a62, 0xe6ddca, 0x9aa7a4, 0xb98a5c, 0xa87846])}; }`,
        zGrime: 'float zGrime(float g){ return .95+.08*g; }', zFrame: '#define ZFRAME .28',
        zLight: 'vec3 zLight(vec3 N,vec3 l){ return mix(vec3(.50,.42,.36),vec3(.86,.83,.78),N.y*.5+.5)+vec3(.46,.40,.30)*max(0.,dot(N,uSunDir)); }',
        zPane: 'vec3 zPane(vec3 c,float on,vec2 f,float h){ vec2 q=f-vec2(.5,.45); return mix(vec3(.23,.16,.11),vec3(1.,.72,.34)*(1.25-1.7*dot(q,q)),on*step(.25,h)); }',
        zRoom: 'vec3 zRoom(vec3 c){ float y=zlum(c); return mix(mix(vec3(y),c,.62)*vec3(1.12,.98,.78),vec3(.62,.46,.30)*(.75+y*2.),1.-smoothstep(.13,.20,y))+vec3(.03,.02,.01); }',
        zFar: 'vec3 zFar(vec3 base,vec3 c,vec3 n){ return zWall(base,fract(base.r*91.7+base.b*13.))*zLight(n,c); }',
        zWin: 'vec3 zWin(vec3 c,float pane,float soft,float h){ return mix(c,mix(vec3(.30,.20,.13),vec3(1.,.72,.34),step(.80,h)),pane*soft*.85); }',
        zLit: `vec3 zLit(vec3 a,vec3 l,vec3 w){ vec3 light=zRaw/max(a,vec3(.02)); light=min(light,vec3(1.7));
          #ifdef Z_ROAD
          float d=zlum(a); a=mix(${v3(0x8f8780)},${v3(0x7c746e)},1.-smoothstep(.06,.13,d));
          #elif defined(Z_TRUCK) || defined(Z_CARS)
          a=mix(vec3(zlum(a)),a,.94)*1.0+.035;
          #else
          float y=zlum(a); a=zGlow>.5?a:mix(a*1.5+.10,vec3(1.18,.92,.64)*(y*1.10+.30),.80);
          #endif
          return a*light+a*min(zGlow,1.3)*vec3(1.,.90,.72)*.62; }`,
        zSign: 'vec4 zSign(vec3 c){ return vec4(c*.95,1.); }',
        zSky: `vec3 zSky(vec3 d){ vec3 c=mix(vec3(.88,.80,.66),mix(vec3(.60,.73,.71),vec3(.42,.58,.61),smoothstep(.1,.7,d.y)),smoothstep(-.02,.14,d.y)); float az=atan(d.x,-d.z); for(int i=0;i<3;i++){ float k=float(i), y=d.y-.13-k*.085, x=az*(1.6+k*.5)+k*2.3+uTime*.0015*(k+1.), top=.030*abs(sin(x*5.))+.022*abs(sin(x*11.+k))+.018*step(.2,sin(x*1.3+k)); float on=step(-.012,y)*step(y,top*step(-.2,sin(x*1.9+k*4.))-.004); float under=step(-.022,y)*step(y+.010,top*step(-.2,sin((x+.02)*1.9+k*4.))-.004); c=mix(c,c*.78,under*(1.-on)); c=mix(c,vec3(.95,.92,.85)-k*.03,on); }
          return c*(.97+.05*zn(vec2(az*200.,d.y*260.))); }`,
        zLook: `vec3 zLook(vec3 c,vec3 w){ vec3 n=zface(w); vec2 q=zflat(w,n); float d=length(w-uCam), near=1.-smoothstep(18.,95.,d);
          #if defined(Z_TRUCK) || defined(Z_CARS)
          float g=1.;
          #else
          vec2 id=floor(q/vec2(7.,5.)); float way=step(.5,zh(id+floor(n.xz*3.))), rib=sin((way>.5?q.x:q.y)*21.);
          #ifdef Z_ROAD
          rib*=.4;
          #endif
          c*=1.+.055*rib*near; float wide=step(abs(n.y),.5)*step(w.y,uCam.y+90.), tape=(1.-step(.62,abs(fract(q.x/19.+.31)-.5)*19.))*wide; c=mix(c,c*vec3(1.16,1.10,.96)+.045,tape*(1.-zGlow)*.8); float g=1.;
          #endif
          c*=1.+(zn(q*vec2(9.,55.))-.5)*.10*near+(zn(q*3.1)-.5)*.09; return fog(c,w); }` },
      fire: `vec4 zFire(vec4 p){ float b=max(p.r,max(p.g,p.b)); if(p.a<.20) return vec4(0.); vec3 c=b>2.2?vec3(1.,.95,.78):b>1.2?vec3(1.,.74,.30):b>.6?vec3(.95,.48,.18):vec3(.80,.26,.13); return vec4(c,1.)*.95; }
        vec4 zPuff(vec4 p){ if(p.a<.12) return vec4(0.); vec3 c=p.rgb/p.a; float y=zl(c); return vec4(y>.62?vec3(.97,.95,.90):y>.5?vec3(.88,.85,.80):vec3(.76,.72,.67),1.); }`,
      post: `void main(){ float c0=A(u), z=1./c0; vec3 col=texture2D(t,u).rgb; if(c0>.9){ gl_FragColor=vec4(col,1.); return; } float far=smoothstep(130.,460.,z)*.75, close=smoothstep(8.,4.,z)*.6*step(1.2,z); col=mix(col,texture2D(b,u).rgb,max(far,close));
        float ao=0.; for(int i=0;i<6;i++){ float a=float(i)*1.0472+pn(gl_FragCoord.xy)*1.; vec2 o=vec2(cos(a),sin(a))*(.55+.9*fract(float(i)*.618))*c0*.62*vec2(1./asp,1.); o=clamp(o,-.09,.09); float s=(A(u+o)+A(u-o)-2.*c0)/c0; ao+=clamp(s*3.,0.,1.)*smoothstep(1.4,.5,s); } col*=1.-.52*ao/6.*(1.-far)*vec3(.8,1.,1.15);   // soft dark where pieces meet
        vec2 e=crease(u,1.*size); float cut=smoothstep(.012,.035,e.y)*(1.-smoothstep(30.,150.,z)); col=mix(col,min(col*1.35+.10,vec3(.97,.90,.78)),cut*.62); col*=1.-.30*smoothstep(.02,.06,e.x)*(1.-smoothstep(40.,200.,z)); // pale where the card is cut
        col=curve(col*1.02); vec2 c=u-.5; col*=1.-.20*smoothstep(.40,.90,length(c)); gl_FragColor=vec4(col,1.); }`,
      tag: { bg: '#f3eddf', ink: '#2c1d12', line: '#b98a5c' },
      css: `body{color:#2c1d12;font-family:"Courier New",Courier,monospace;font-weight:700}#fuel,#race,#keys,#sat,#pops div,#join{background:#f3eddf;color:#2c1d12;border-radius:2px;text-shadow:none;box-shadow:0 5px 0 -1px #0003,0 0 0 1px #2c1d1230;border-top:9px solid #c89a62}#pops div{border-top-width:0;border-left:9px solid #c89a62}#satline{color:#2c1d12;font-weight:700}#sattime{color:#2c1d12}#sat.late #sattime{color:#b3261e}#places .me{color:#2c1d12;background:#ffd98a}#keys td:first-child{color:#7a4a1c}#fuel .bar{background:#d9c7a6;border-radius:0;box-shadow:0 0 0 1.5px #2c1d12}#fuel i{background:#c0512a;border-radius:0}#fuel.near i{background:#3f8f6c;box-shadow:none}#pops .good b{color:#2c7a4c}#pops .bad b{color:#b3261e}#big{color:#f3eddf;font-family:"Arial Black",Arial,sans-serif;text-shadow:0 5px 0 #7a4a1c,0 10px 14px #0006}#firms{border-top:2px dashed #2c1d1260}` },
    console: {
      look: { sky: [.86, .92, .80], ground: [.42, .42, .36], fill: .86, light: [1, .92, .70], strength: .75, from: [-16, 44, -60], sunCol: [.34, .30, .14], rain: 0, road: [.72, .76, .74], low: [.47, .48, .35], mid: [.33, .37, .31], top: [.12, .15, .16], deep: [.20, .22, .17], sun: [-.165, .16, -.98], fog: .0046, sink: 1, day: 0, lit: 1, bloom: 0 }, lamps: .8, rows: 270, wobble: 300, font: '"Consolas","Lucida Console","Courier New",monospace',
      glsl: {
        zWall: `vec3 zWall(vec3 c,float r){ float k=floor(fract(r*37.7)*6.); return ${pick([0x5c5a4c, 0x6e6656, 0x4c5650, 0x7a6a54, 0x54504a, 0x646c60])}; }`,
        zGrime: 'float zGrime(float g){ return .62+.66*floor(g*5.)/5.; }',
        zLight: 'vec3 zLight(vec3 N,vec3 l){ return floor((vec3(.62,.66,.58)+.32*N.y+vec3(.55,.48,.28)*max(0.,dot(N,normalize(uSunDir+vec3(.25,.3,0.)))))*6.+.5)/6.; }',
        zPane: 'vec3 zPane(vec3 c,float on,vec2 f,float h){ return mix(vec3(.10,.12,.12),h<.7?vec3(.95,.72,.30):vec3(.62,.82,.60),on)*(f.y<.42?.75:1.); }',
        zRoom: 'vec3 zRoom(vec3 c){ return mix(vec3(zlum(c)),c,.7)*vec3(1.05,1.05,.80); }',
        zFar: 'vec3 zFar(vec3 base,vec3 c,vec3 n){ return zWall(base,fract(base.r*91.7+base.b*13.))*zLight(n,c)*.9; }',
        zLit: `vec3 zLit(vec3 a,vec3 l,vec3 w){ vec3 light=floor(min(zRaw/max(a,vec3(.02)),vec3(2.))*6.+.5)/6.;
          #if !defined(Z_TRUCK) && !defined(Z_CARS)
          float y=zlum(a); a=mix(a,vec3(1.02,1.,.82)*y,.55)*1.15;
          #endif
          #if defined(Z_TRUCK) || defined(Z_CARS)
          light=max(light,vec3(.9))*1.12;
          #endif
          return a*light+a*zGlow*1.1; }`,
        zSky: 'vec3 zSky(vec3 d){ float az=atan(d.x,-d.z), n=zn(floor(vec2(az*24.,d.y*70.))/vec2(6.,9.)+uTime*.02); return skyAt(d)*(1.+.22*step(.55,n)-.1*step(n,.35)); }',
        zLook: `vec3 zLook(vec3 c,vec3 w){ vec3 n=zface(w); vec2 q=zflat(w,n);
          #if !defined(Z_TRUCK) && !defined(Z_CARS)
          c*=.84+.32*zh(floor(q*5.)+floor(n.xz*4.));                                                                  // coarse picture dots painted on the walls
          return fog(c,w);
          #else
          return mix(c,fog(c,w),.52);                                                                                  // the smog is thinner on trucks and cars, so you can still tell who is ahead
          #endif
          }` },
      fire: 'vec4 zFire(vec4 p){ float a=floor(clamp(p.a*1.2,0.,1.)*3.+.4)/3.; vec3 c=p.rgb/max(p.a,.05); return vec4(min(c,vec3(1.))*a,a); }\nvec4 zPuff(vec4 p){ float a=p.a<.10?0.:.5; return vec4(p.rgb/max(p.a,.01)*a*.85,a); }',
      post: `float bayer(vec2 p){ p=mod(floor(p),4.); vec4 r=p.y<1.?vec4(0.,8.,2.,10.):p.y<2.?vec4(12.,4.,14.,6.):p.y<3.?vec4(3.,11.,1.,9.):vec4(15.,7.,13.,5.); return (p.x<1.?r.x:p.x<2.?r.y:p.x<3.?r.z:r.w)/16.; }
        void main(){ vec2 cell=floor(u/px); vec3 col=curve(texture2D(t,(cell+.5)*px).rgb); col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.08); col=floor(col*20.+bayer(cell)*.95)/20.; vec2 f=fract(u/px); col*=1.-.10*step(.72,f.y); gl_FragColor=vec4(col,1.); }`,
      tag: { bg: '#000', ink: '#e8e8d0', line: '#e8e8d0' },
      css: `body{color:#e8e8d0;font-family:"Lucida Console","Consolas","Courier New",monospace;text-transform:uppercase}#fuel,#race,#keys,#sat,#pops div,#join{background:#101410;border-radius:0;border:4px solid;border-color:#a8a890 #50503c #50503c #a8a890;text-shadow:2px 2px 0 #000;font-size:14px}#satline{color:#ffe060;font-size:15px}#sattime{font-size:14px;color:#e8e8d0}#places .me{color:#ffe060}#places i{border-radius:0}#fuel .bar{border-radius:0;height:14px;background:#303828;box-shadow:none}#fuel i{border-radius:0;background:repeating-linear-gradient(90deg,#e0a020 0 8px,#101410 8px 10px)}#fuel.near i{background:repeating-linear-gradient(90deg,#60d060 0 8px,#101410 8px 10px);box-shadow:none}#big{font-size:min(56px,4vw);color:#ffe060;text-shadow:4px 4px 0 #000}#pops b{font-size:15px}` },
    concrete: {
      look: { sky: [.76, .84, .90], ground: [.30, .31, .30], fill: .92, light: [.86, .93, 1], strength: .26, from: [-14, 50, -30], sunCol: [.03, .03, .03], rain: .55, road: [.66, .70, .73], low: [.335, .365, .375], mid: [.205, .232, .245], top: [.085, .10, .112], deep: [.17, .19, .20], sun: [-.165, .30, -.95], fog: .0030, sink: 1, day: 0, lit: .50, bloom: .62 }, lamps: .8, roadSide: true, lift: 2.3, clear: { towers: -1 }, readyNoise: true, pools: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, -9999, 0, 1)) }, font: '"Bahnschrift","DIN Alternate","Arial Narrow",sans-serif', weight: 600,
      glsl: {
        zWall: `float zEgg(vec3 w,vec3 m,vec3 r){ vec3 o=(uCam-m)/r, d=(w-m)/r-o; float a=dot(d,d), b=dot(o,d), k=dot(o,o)-1., h=b*b-a*k; if(h<=0.) return 0.; h=sqrt(h); float l=length(w-uCam), t0=clamp((-b-h)/a,min(1.,15./l),1.), t1=clamp((-b+h)/a,min(1.,15./l),1.); return max(0.,-k*(t1-t0)-b*(t1*t1-t0*t0)-a*(t1*t1*t1-t0*t0*t0)/3.)*l; }
          float zBank(vec3 w){ return .082*(zEgg(w,vec3(-182.,62.,-1108.),vec3(112.,34.,64.))+zEgg(w,vec3(-314.,60.,-504.),vec3(84.,36.,112.))); }
          vec3 zWall(vec3 c,float r){ float k=floor(fract(r*37.7)*6.); return ${pick([0x6a6e6c, 0x505554, 0x76736a, 0x444a4c, 0x686156, 0x585f5e])}; }`,
        zGrime: 'float zGrime(float g){ return .60+.80*g; }', zFrame: '#define ZFRAME .62', zShut: '#define ZSHUT .26',
        zLight: 'vec3 zLight(vec3 N,vec3 l){ return vec3(1.28,1.40,1.44)*(.80+.40*N.y)+vec3(.05)*max(0.,dot(N,uSunDir)); }',
        zPane: `vec3 zPane(vec3 c,float on,vec2 f,float h){ float l=zlum(c), t=fract(h*37.), sick=.80+.20*step(.06,fract(uTime*(.6+t)+h*9.)); vec3 dead=mix(vec3(.040,.050,.055),vec3(.13,.145,.15),step(.62,fract(h*7.3))*.7+.25*f.y);                     // most windows are dark, some are boarded up; the few lamps left are weak tubes, and some of them flicker
          dead=mix(dead,vec3(.17,.155,.135)*(.7+.5*step(.12,fract(f.y*5.))),step(.86,fract(h*19.7))); return mix(dead,vec3(l)*(t<.7?vec3(.70,.82,.76):vec3(.60,.74,.86))*mix(1.,sick,step(.8,t))*.92,on*step(.80,h)); }`,
        zRoom: 'vec3 zRoom(vec3 c){ return mix(vec3(zlum(c)),c,.10)*vec3(.80,.94,.90)*1.9; }',
        zHall: 'vec3 zHall(vec3 c){ return vec3(zlum(c))*vec3(.76,.93,.92)*1.30; }',
        zTube: 'vec3 zTube(vec3 c,float h){ float q=fract(h*53.); return vec3(.66,.80,.74)*(q<.24?.34:q<.42?.35+.45*step(.3,fract(uTime*3.7+h*7.)*fract(uTime*.31+h*3.)):.92); }',
        zCloth: 'vec3 zCloth(vec3 c){ return mix(vec3(zlum(c)),c,.10)*vec3(.62,.60,.54)*.62; }',
        zFar: 'vec3 zFar(vec3 base,vec3 c,vec3 n){ return zWall(base,fract(base.r*91.7+base.b*13.))*zLight(n,c)*.86; }',
        zWin: 'vec3 zWin(vec3 c,float pane,float soft,float h){ return mix(c,vec3(zlum(c))*vec3(.92,1.03,1.),.80); }',
        zLit: `vec3 zLit(vec3 a,vec3 l,vec3 w){
          #if defined(Z_TRUCK)
          float dirt=smoothstep(2.1,.1,vRaw.y)*.75+.55*smoothstep(.50,.78,zn(vRaw.zy*vec2(1.1,.8)+vRaw.x*.9)); dirt*=(.55+.45*zn(vRaw.zy*9.+vRaw.x*7.))*(1.-clamp(zGlow,0.,1.)); return mix(l,vec3(zlum(l))*vec3(.62,.56,.48)*.55,clamp(dirt,0.,.82));      // mud thrown up from the road, thickest low down
          #elif defined(Z_CARS)
          float dirt=smoothstep(1.2,.1,vRaw.y+.75)*.6+.35*zn(vRaw.zy*2.3+vRaw.x); return mix(mix(vec3(zlum(l)),l,.16)*mix(vec3(.72,.76,.76),vec3(.30,.28,.25),dirt),l,clamp(zGlow,0.,1.));                                       // everybody else drives something grey
          #elif defined(Z_ROAD)
          return l*.80;
          #else
          float y=zlum(a), red=step(2.1*max(a.g,a.b),a.r)*step(.4,a.r); vec3 g=mix(a,vec3(.94,1.,1.)*(y*.80+.08),.90);
          #ifdef USE_MAP
          red*=.12; if(zGlow>.99) return mix(vec3(y)*vec3(.92,1.,.97),a,.35)*.74;
          #endif
          if(zGlow>.99&&zGlow<1.01&&abs(a.r-a.b)<.2) return a*.50;
          return g*zRaw/max(a,vec3(.02))+mix(mix(a,vec3(.74,.92,.90)*max(a.r,max(a.g,a.b)),.90)*1.10,a*1.2,red)*zGlow;                                                                                        // every lamp is cold, except the red ones
          #endif
          }`,
        zSky: 'vec3 zSky(vec3 d){ vec2 p=d.xz/(abs(d.y)+.14); float n=zn(p*.7+uTime*.012)*.5+zn(p*1.9-uTime*.01)*.32+zn(p*5.)*.18; vec3 c=skyAt(d)*(1.-.62*smoothstep(.36,.70,n)*smoothstep(0.,.22,d.y)); return mix(uSkyLow*1.12,c,exp(-zBank(uCam+d*900.))); }',
        zSign: 'vec4 zSign(vec3 c){ return vec4(mix(vec3(zlum(c))*vec3(.86,1.,.96),c,.20)*.78,1.); }',
        zDead: 'float zDead(vec2 u,vec3 w){ float h=zh(floor(u*vec2(46.,12.))+3.), f=zh(floor(u*vec2(8.,5.))+floor(w.xz*.02)); float on=h<.30?.05:h<.40?.25+.75*step(.35,zh(vec2(floor(uTime*11.),h*90.))):1.; return on*(f<.35?.14:1.)*exp(-zBank(w)*.7); }',
        zLook: `vec3 zLook(vec3 c,vec3 w){ float D=length(w-uCam), G=clamp(zGlow,0.,1.), Z=zBank(w);
          #if !defined(Z_TRUCK) && !defined(Z_CARS)
          if(Z*mix(.86,.36,G)>4.5) return uSkyLow*1.12;                                                                                            // lost in the fog: nothing more to work out
          #endif
          #if defined(Z_ROAD)
          float up=max(c.r,max(c.g,c.b)); c=mix(c,vec3(zlum(c))*vec3(.95,1.,1.01),.88*(1.-smoothstep(.36,.54,(up-min(c.r,min(c.g,c.b)))/max(up,.01)))); float grey=1.-smoothstep(.10,.30,(up-min(c.r,min(c.g,c.b)))/max(up,.01)), wear=zn(w.xz*2.1)*.6+zn(w.xz*7.)*.4, old=zn(w.xz*.19)*.6+zn(w.xz*.8)*.4;
          c=mix(c,c*vec3(.45,.45,.43),smoothstep(.22,.42,zlum(c))*mix(.35,1.,grey)*smoothstep(.36,.70,wear)); c*=.52+.62*old; float crack=abs(zn(w.xz*.55)-.5); c*=1.-.55*(1.-smoothstep(.0,.022,crack))*smoothstep(90.,30.,D); c=mix(c,vec3(.050,.052,.052),.55*smoothstep(.60,.72,zn(w.xz*.33+17.)));                                                                                                       // worn paint, oil, cracks and patches
          #elif !defined(Z_TRUCK) && !defined(Z_CARS)
          vec3 n=zface(w); vec2 q=zflat(w,n); float near=1.-smoothstep(30.,130.,D), wall=1.-step(.7,abs(n.y)), dark=1.-G*.85; vec2 f=fract(q/vec2(2.7,3.4));
          c*=1.+dark*((zn(q*1.7)-.5)*.34+(near>.02?(zn(q*13.)-.5)*.26*near:0.)); c*=1.-.34*near*dark*wall*max(step(f.x,.016),step(f.y,.013)); vec2 hole=abs(f-.5)-vec2(.27,.30); c*=1.-.45*near*dark*wall*step(length(hole*vec2(2.7,3.4)),.055);     // boards, and the bolt holes concrete is cast with
          float run=zn(vec2(q.x*1.9,q.y*.075+7.)), run2=zn(vec2(q.x*.55+3.,q.y*.035)), old=zn(q*.16+5.); c*=1.-dark*wall*(mix(.20,.66,1.-smoothstep(40.,170.,D))*smoothstep(.46,.74,run)+.40*smoothstep(.45,.75,run2));                                                          // black water running down
          float rust=smoothstep(.70,.86,zn(vec2(q.x*2.7+40.,q.y*.11)))*smoothstep(.45,.7,old); c=mix(c,zlum(c)*vec3(1.25,.74,.46),.72*rust*dark*wall);
          float foot=w.y-uCam.y+6.2; c=mix(c,c*vec3(.56,.64,.57),dark*wall*smoothstep(6.+5.*old,.5,foot)*smoothstep(-24.,-6.,foot));                                                                                                                       // damp rising from the street
          c=mix(c,c*vec3(1.35,1.35,1.30)+.012,.5*dark*wall*step(.80,zh(floor(q/vec2(2.7,3.4))))*step(.55,old));                                                                                                                                         // boards that were patched
          if(G>.99) c*=mix(1.,.42,(1.-wall)*smoothstep(.36,.76,zn(w.xz*2.1)*.6+zn(w.xz*7.)*.4));                                                                                                                                                                 // painted lines on the road are worn through
          #endif
          float low=exp(-max(0.,w.y-uCam.y+3.)*.11), drift=smoothstep(.40,.74,zn(w.xz*.016+uTime*vec2(.05,.02))*.7+zn(w.xz*.05-uTime*.03)*.3)*low*smoothstep(14.,85.,D), B=Z*(.86+.28*zn(w.xz*.045+uTime*vec2(.12,.05)));
          #if defined(Z_TRUCK) || defined(Z_CARS)
          c=mix(mix(c,fog(c,w),.72*(1.-.6*G)),uSkyLow,drift*.26*(1.-G*.7)); return mix(uSkyLow*1.12,c,exp(-B*mix(.80,.34,G)));   // their lamps carry furthest
          #else
          c=mix(fog(c,w),uSkyLow*1.05,drift*.66); return mix(uSkyLow*1.12,c,exp(-B*mix(1.,.42,G)));
          #endif
          }` },
      fire: 'vec4 zFire(vec4 p){ return p; }\nvec4 zPuff(vec4 p){ return p; }',
      post: `uniform vec4 pool[12]; uniform float rain;                                                                    // pool: the deep puddles near you, place and radius, from worlds/extras.js
        vec2 drop(vec2 p){ vec2 i=floor(p), f=fract(p)-.5; float h=ph(i), t=fract(uTime*(.9+.4*h)+h*7.); f-=(vec2(ph(i+3.7),ph(i+9.1))-.5)*.4; float d=length(f); return f/max(d,.02)*sin((d-t*.42)*46.)*smoothstep(.09,0.,abs(d-t*.42))*(1.-t); }   // rings where rain lands
        vec3 ray(vec2 p){ return vec3((p*2.-1.)*tanf,-1.); }
        void main(){ vec2 c=u-.5; vec4 T=texture2D(t,u); vec3 col=T.rgb; float edge=smoothstep(.36,.86,length(c*vec2(1.,.9))*1.25); if(kick>.01&&edge>.002){ vec2 d=c*edge*kick*.022; float j=ph(gl_FragCoord.xy+seed); vec3 s=vec3(0.); for(int i=0;i<6;i++) s+=texture2D(t,u-d*(float(i)+j)/6.).rgb; col=s/6.; }
          float c0=max(abs(T.a),1e-5), z=1./c0;
          if(T.a<0.){ vec3 P=ray(u)*z, V=normalize(P), w=pos+rot*P; vec3 N=up; float pud=smoothstep(.50,.64,pn(w.xz*.16)*.65+pn(w.xz*.53)*.35), deep=0.; if(z<190.) for(int i=0;i<12;i++){ vec3 q=w-pool[i].xyz; if(abs(q.y)<2.5) deep=max(deep,smoothstep(1.02,.93,length(q.xz)/pool[i].w+(pn(w.xz*.5)-.5)*.6)); } pud=max(pud,deep); float n1=pn(w.xz*4.+uTime*.3)-.5, n2=pn(w.xz*4.+31.-uTime*.3)-.5; vec3 bump=vec3(n1,0.,n2)*mix(.050,.010,pud)*clamp(16./z,.15,1.); if(z<48.&&pud>.1){ vec2 o=(drop(w.xz*1.3)+drop(w.xz*1.9+5.3))*rain*pud*.16*smoothstep(48.,20.,z); bump+=vec3(o.x,0.,o.y); } N=normalize(N+bump*rot); vec3 R=reflect(V,N); R=normalize(R);
            float f=pow(1.-max(0.,dot(-V,N)),4.), far=.35, hit=0.; vec3 got=air; float jit=.90+.20*fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))); vec2 q=u; for(int i=0;i<18;i++){ far*=1.36; vec3 S=P+R*far*jit; if(S.z>-.4) break; q=S.xy/(-S.z)/tanf*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) break; float a=textureLod(t,q,0.).a; if(a>0.){ float dz=-S.z-1./a; if(dz>0.&&dz<far*.65+1.){ got=min(textureLod(t,q,0.).rgb,vec3(.85))+textureLod(b,q,0.).rgb*.45; hit=1.; break; } } }
            float fade=hit*smoothstep(0.,.06,q.x)*smoothstep(1.,.94,q.x)*smoothstep(1.,.90,q.y); got=mix(air,got,hit>0.?fade:0.); float k=mix(.16,.42,pud)+f*mix(.42,.55,pud); k+=deep*.16; col=mix(col*mix(1.,.62,pud)*(1.-.45*deep),got,clamp(k,0.,.90)); }
          float ao=0.; if(T.a>0.&&z<130.) for(int i=0;i<3;i++){ float a=float(i)*2.0944+ph(gl_FragCoord.xy); vec2 o=clamp(vec2(cos(a),sin(a))*(.4+.8*fract(float(i)*.618+ph(gl_FragCoord.yx)))*c0*.7*vec2(1./asp,1.),-.08,.08); float s=(A(u+o)+A(u-o)-2.*c0)/c0; ao+=clamp(s*2.5,0.,1.)*smoothstep(1.4,.5,s); } if(T.a>0.) col*=1.-.55*ao/3.*(1.-smoothstep(50.,140.,z));
          vec3 g=texture2D(b,u).rgb*bloom; col+=g*(1.-.5*clamp(max(col.r,max(col.g,col.b)),0.,1.)); col=curve(col); vec3 s=col*col*(3.-2.*col); col=mix(col,s,.24); col=vec3(.030,.038,.041)+col*.965; float y=dot(col,vec3(.299,.587,.114)); col=mix(vec3(y)*vec3(.95,1.01,1.02),col,1.02); col+=vec3(-.004,.004,.003)*(1.-y); float rim=length(c*vec2(1.,.9)); col*=1.-.55*smoothstep(.30,.92,rim); col+=(ph(gl_FragCoord.xy+seed*91.)-.5)*.045; gl_FragColor=vec4(col,1.); }`,
      tag: { bg: 'rgba(24,28,31,.86)', ink: '#f2f4f4', line: null },
      css: `body{color:#eef1f1;font-family:"Bahnschrift","DIN Alternate","Arial Narrow",sans-serif}#fuel,#race,#keys,#sat,#pops div,#join{background:#1a1e21e0;border-radius:2px;text-shadow:none;border-left:4px solid #e8c21e}#satline{color:#fff}#places .me,#keys td:first-child{color:#e8c21e}#fuel .bar{border-radius:1px;background:#000a}#fuel i{border-radius:1px;background:#e8c21e}#fuel.near i{background:#dfe7e7;box-shadow:none}#big{font-weight:600;letter-spacing:.01em}#join button{background:#e8c21e;color:#14181a;border-radius:2px}#join input{border-radius:2px}` },
  };
  const name = (() => { const q = new URLSearchParams(location.search).get('style'); return STYLES[q] ? q : 'today'; })(), S = STYLES[name], on = name !== 'today';
  const STYLE = globalThis.STYLE = { name, on, ...S, all: Object.keys(STYLES), POST, lampK: S.lamps === undefined ? 1 : S.lamps, grain: S.readyNoise ? grain() : null,
    haze: base => (on ? base.replace('vec3 haze(vec3 col, vec3 w)', 'vec3 fog(vec3 col, vec3 w)') : base) + (S.readyNoise ? QUICK : HELP) + Object.keys(PLAIN).filter(k => on || k !== 'zLook').map(k => (S.glsl || {})[k] || PLAIN[k]).join('\n') + (on ? '\nvec3 haze(vec3 c, vec3 w){ return zLook(c,w); }' + NEAR(S.roadSide ? '-1.' : '1.') : '\n'),
    fireCode: 'float zl(vec3 c){ return dot(c,vec3(.299,.587,.114)); }\n' + (S.fire || 'vec4 zFire(vec4 p){ return p; }\nvec4 zPuff(vec4 p){ return p; }') + '\n',
    corner: S.wobble ? `\ngl_Position.xy=floor(gl_Position.xy/gl_Position.w*${S.wobble.toFixed(1)}+.5)/${S.wobble.toFixed(1)}*gl_Position.w;` : '',
    letters: () => S.flatSigns ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation } : { blending: THREE.AdditiveBlending },
    font: S.font || '"Segoe UI",system-ui,sans-serif', bold: w => S.weight && w >= 600 ? S.weight : w, softness: b => S.flatSigns ? 0 : b,
    light: 0,
    look(now) { if (S.look) Object.assign(now, S.look); if (STYLE.light) { now.fill *= 1 + STYLE.light; now.road = now.road.map(x => x * (1 + STYLE.light * .7)); } },
    mark(scene, R) { if (!on) return; scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m.transparent || m.blending !== THREE.NormalBlending) { m.defines = Object.assign({}, m.defines, { SEE: '' }); m.needsUpdate = true; } });
      const gl = R.getContext(), apart = Object.getPrototypeOf(gl).blendFuncSeparate; gl.blendFunc = (a, b) => apart.call(gl, a, b, gl.ZERO, gl.ONE); gl.blendFuncSeparate = (a, b) => apart.call(gl, a, b, gl.ZERO, gl.ONE); } };
  addEventListener('keydown', e => { const n = /^Digit([1-6])$/.exec(e.code); if (n && e.target.tagName !== 'INPUT' && !e.ctrlKey && !e.altKey && !e.metaKey) location.search = '?style=' + STYLE.all[n[1] - 1]; });
  document.documentElement.dataset.style = name; if (S.css) { const e = document.createElement('style'); e.textContent = S.css; document.head.append(e); }
})();
