// ============================================================
//  PAINT — how the city is drawn: one light for everything (sun, coloured
//  shade, lamps, air), cast shadows, ink drawn from depth instead of black
//  shells, mirrored water, and frames blended so fine detail stays steady.
//  The city's materials keep their colours and maps: three's toon, basic and
//  fog shaders are swapped for ours before anything compiles.
//  city.html?look=classic (or the pause menu) goes back to the plain look.
// ============================================================
const Paint = (() => {
  let on = true;
  try { if (localStorage.getItem('downtone_look') === 'classic') on = false; } catch (e) {}
  { const q = /[?&]look=(\w+)/.exec(location.search); if (q) on = q[1] !== 'classic'; }
  const V = (value) => ({ value });
  // shared by every material (the same objects, so setting one here sets it everywhere)
  const X = {
    uSunD: V(V3(0, 1, 0)), uSunC: V(new THREE.Color(1, 1, 1)), uShadeC: V(new THREE.Color(0.6, 0.65, 0.86)), uFogC: V(new THREE.Color()), uGlowC: V(new THREE.Color()), uCam: V(V3()),
    uSunK: V(1), uGlowK: V(1), uNight: V(0), uLampK: V(0), uT: V(0), uCellR: V(360), uGold: V(0),
    uSh: V(null), uSh2: V(null), uShM: V(new THREE.Matrix4()), uSh2M: V(new THREE.Matrix4()), uShPx: V(1 / 2048),
    uLamps: V(Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 1))), uLampO: V(null),
    uRef: V(null), uRes: V(new THREE.Vector2(1, 1)), uRefY: V(-999), uMono: V(0), uTop: V(new THREE.Color()), uHor: V(new THREE.Color()),
    uWet: V(0), uSnow: V(0), uRain: V(0), uOver: V(0), uMist: V(0), uBow: V(0), uFlash: V(0), uAurora: V(0), uStars: V(0), uSkyT: V(null), uSkyM: V(new THREE.Matrix4()), uTrail: V(null), uWood: V(null), uWoodR: V(new THREE.Vector4(0, 0, 0, 0)), uSeas: V(new THREE.Vector4(0, 0, 0, 0)), uIce: V(new THREE.Vector4(0, 0, 1, 0))      // (weather.js; uIce: the frozen pond's middle, radius, how frozen)
  };
  // what each material is, for the patterns below
  const KIND = { ground: 1, hills: 1, walk: 2, paving: 2, cobble: 3, road: 4, brick: 5, far: 6, house: 8, oldhouse: 8, office: 9, hedge: 10, tile: 11, concrete: 12, wild: 13, bark: 14, mover: 15, crown: 7, fir: 16, mosaic: 17, cut: 18, rock: 23, water: 20 };

  const LIGHT = `
uniform vec3 uSunD, uSunC, uShadeC, uTop, uHor; uniform float uSunK, uNight, uLampK, uT, uShPx, uCellR, uRefY; uniform vec2 uRes;
uniform highp sampler2D uSh, uSh2, uLampO; uniform sampler2D uRef; uniform mat4 uShM, uSh2M; uniform vec4 uLamps[8];
uniform float uWet, uSnow, uRain, uFlash, uOver; uniform highp sampler2D uSkyT; uniform mat4 uSkyM; uniform sampler2D uTrail, uWood; uniform vec4 uIce, uSeas, uWoodR;
float h1(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
// deep in the woods, where the crowns close overhead, hardly any of the sky is left (trees.js: how closed they are, how high up, how many keep their needles)
float gWd = 0.;
float wooded(vec3 w){ vec2 q = (w.xz-uWoodR.xy)*uWoodR.zw; if (uWoodR.z <= 0. || min(q.x,q.y) < 0. || max(q.x,q.y) > 1.) return 0.; vec4 t = texture2D(uWood, q); return t.r*mix(1.,.25+.75*t.b,uSeas.z)*(1.-smoothstep(-7.,0.,w.y-t.g*128.)); }
float shadow(vec3 w, vec3 n){
  float gz = 1.-clamp(dot(n,uSunD),0.,1.);               // (further off the surface where the sun only grazes it: those faces shaded themselves in stripes)
  vec4 q = uShM*vec4(w + n*(.10+.26*gz*gz), 1.); vec3 c = q.xyz*.5+.5; float far = 1.-.92*gWd, s = far, e = max(abs(q.x),abs(q.y));      // (gWd: beyond the shadow map the woods stay dark all the same)
  if (e < .99 && c.z < 1.) { s = 0.;                       // bilinear over a 3x3 block: a clean, slightly soft edge
    vec2 g = c.xy/uShPx, f = fract(g-.5), b = (floor(g-.5)+.5)*uShPx; float t[9];
    for (int j=0;j<3;j++) for (int i=0;i<3;i++) t[j*3+i] = step(c.z-.0005, texture2D(uSh, b+vec2(float(i),float(j))*uShPx).r);
    float a0=mix(mix(t[0],t[1],f.x),mix(t[3],t[4],f.x),f.y), a1=mix(mix(t[1],t[2],f.x),mix(t[4],t[5],f.x),f.y), a2=mix(mix(t[3],t[4],f.x),mix(t[6],t[7],f.x),f.y), a3=mix(mix(t[4],t[5],f.x),mix(t[7],t[8],f.x),f.y);
    s = mix(smoothstep(.2,.8,(a0+a1+a2+a3)*.25), far, smoothstep(.82,.98,e)); }
  q = uSh2M*vec4(w + n*.04, 1.); c = q.xyz*.5+.5; e = max(abs(q.x),abs(q.y));       // things that move, near you
  if (e < .99 && c.z < 1.) { float k = 0.; for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++) k += step(c.z-.0008, texture2D(uSh2, c.xy+vec2(float(i),float(j))/1024.).r); s *= mix(smoothstep(.25,.75,k/9.), 1., smoothstep(.8,.98,e)); }
  // the small gaps between the leaves up there, which no shadow map is fine enough for: followed down along the light, so a fleck
  // lies where it would, over ground, trunk and whoever comes through it, and moves with the sun
  if (gWd > .05 && s < .99) { vec2 p = w.xz-uSunD.xz/max(uSunD.y,.22)*w.y; float o = vn(p*.13+3.), k = vn(p*.52)*.62+vn(p*1.45+vec2(vn(p*.9)*1.2))*.38; s = max(s, smoothstep(.735-.09*o,.775-.09*o,k)*smoothstep(.10,.30,uSunD.y)*min(1.,gWd*1.6)); }
  return s;
}
// is this spot open to the sky? (a map from straight above; soft at the edges)
float open(vec3 w){ vec4 q = uSkyM*vec4(w+vec3(0.,.45,0.),1.); vec3 c = q.xyz*.5+.5; float e = max(abs(q.x),abs(q.y)); if (e > .99 || c.z > 1.) return 1.; float s = 0.; vec2 j = (vec2(vn(w.xz*2.3),vn(w.xz*2.3+9.))-.5)*.006;
  for (int i=0;i<4;i++) { vec2 o = vec2(i<2?-1.:1., i==1||i==3?1.:-1.)*.0016; s += step(c.z-.0004, texture2D(uSkyT, c.xy+o+j).r); } return mix(s*.25, 1., smoothstep(.85,.98,e)); }
// rings where drops land: each cell of the ground has its own, over and over
float rings(vec2 p){ vec2 c = floor(p); float r = h1(c), t = fract(uT*(.9+r*.5)+r*7.); vec2 o = (vec2(h1(c+3.),h1(c+7.))-.5)*.45; float d = length(fract(p)-.5-o); return smoothstep(.06,0.,abs(d-t*.36))*(1.-t)*step(h1(c+floor(uT*(.9+r*.5)+r*7.)*1.7), uRain); }
// does lamp i reach this spot, or is there a house in between? (round every lamp, in 128 directions: how far off the first
// thing as tall as the lamp stands and how high it is, and the lower wall that throws the longest shadow. See occluders)
float lamSeen(int i, vec3 w){
  vec3 L = uLamps[i].xyz; vec2 d = w.xz-L.xz; float D = length(d); if (D < .6) return 1.; float u = (atan(d.y,d.x)*.15915494+.5)*128.-.5, f = fract(u); int k = int(floor(u))+128;
  vec4 A = texelFetch(uLampO, ivec2(k%128,i), 0), B = texelFetch(uLampO, ivec2((k+1)%128,i), 0), M = mix(A,B,f); vec2 same = step(abs(A.xz-B.xz), vec2(.16*D+.2)); A.xy = mix(A.xy,M.xy,same.x); B.xy = mix(B.xy,M.xy,same.x); A.zw = mix(A.zw,M.zw,same.y); B.zw = mix(B.zw,M.zw,same.y);
  float dy = w.y-L.y, a = max(step(A.x+.25,D)*step(L.y+dy*A.x/D,A.y-.05), step(A.z+.25,D)*step(L.y+dy*A.z/D,A.w-.05)), b = max(step(B.x+.25,D)*step(L.y+dy*B.x/D,B.y-.05), step(B.z+.25,D)*step(L.y+dy*B.z/D,B.w-.05));
  return 1.-mix(a,b,smoothstep(.2,.8,f));
}
vec3 light(vec3 alb, vec3 n, vec3 w){
  gWd = wooded(w); float nl = dot(n,uSunD), s = smoothstep(-.02,.07,nl); if (s > 0. && uSunK > 0.) s *= shadow(w,n); s = mix(.5, s, uSunK);        // (uSunK: how much the sun or the moon picks a side. None once it is behind the mountains)
  vec3 shade = uShadeC*(.86+.26*n.y+.52*max(0.,-n.y)) + vec3(.09,.045,.0)*(1.-uNight)*(1.-.4*abs(n.y))*step(-1.1,n.y)*(1.-max(0.,n.y)); shade *= mix(vec3(1.), vec3(.70,.80,.76)+.12*uNight, gWd);      // (and from the ground on undersides: they were all but black)
           // sky from above, a warm bounce on walls
  vec3 sun = uSunC*(.94+.10*smoothstep(.45,.5,nl)*uSunK);
  vec3 c = alb*mix(shade, sun, s);
  c += alb*alb*vec3(.34,.06,.02)*(1.-uNight)*s*(1.-s)*2.4*uSunK
    *mix(1.,smoothstep(.12,.4,nl),step(n.y,.8))                    // (the low sun along a wall left specks of it under every ledge)
    ;            // a warm rim where light turns to shade
  if (uLampK > .02) { vec3 L = vec3(0.); for (int i=0;i<8;i++){ vec3 q = uLamps[i].xyz-w; float r = length(q), a = max(0.,1.-r/uLamps[i].w); a *= a; a = mix(a, floor(a*5.+.5)/5., .55); if (a > .004) a *= lamSeen(i,w+n*.06); float d = dot(n,q/r); L += a*(.35*smoothstep(-.3,.08,d)+.65*max(0.,d)); } c += alb*vec3(2.3,1.5,.72)*.92*(1.-exp(-1.15*L))*uLampK; }
  return c;
}
float key(vec3 n, float id){ return .36+dot(n,vec3(.13,.09,.20))+id*.018; }         // which way a face looks, for the ink pass (alpha)
float fine(vec2 q){ vec2 a = fwidth(q); return 1.-smoothstep(.22,.75,max(a.x,a.y)); }  // 1 while one cell spans several pixels, 0 before it aliases
float ln(float x, float w){ float a = fwidth(x)*.75+1e-4; return (1.-smoothstep(w-a,w+a,abs(x)))*clamp(w/a,0.,1.); }
float vTx(float w, float t){ return w*1.2 > t+.18 ? 1. : 0.; }                        // (which leaves have fallen)
// scattered leaves: how near the middle of one (gB), and a tone of its own
float gB;
float cell(vec2 q, out float tone){ vec2 c = floor(q-.5); float best = 9.; tone = .5;
  for (int j=0;j<=1;j++) for (int i=0;i<=1;i++) { vec2 g = c+vec2(float(i),float(j)); float r = h1(g), r2 = h1(g+7.3); vec2 e = q-g-.5-(vec2(r,r2)-.5)*.8; float an = r*6.3; e = vec2(cos(an)*e.x+sin(an)*e.y, cos(an)*e.y-sin(an)*e.x); float l = length(e*vec2(1.,1.75))+r2*.08; if (l < best) { best = l; tone = r2; } } gB = best; return best; }
// the year on the ground: fresh, dry, faded grass; meadow flowers; leaves that have come down (one little dab in each cell)
vec3 grassy(vec3 a){ float l = dot(a,vec3(.3,.59,.11)); a = mix(a, a*vec3(1.10,1.12,.82), uSeas.x); a = mix(a, l*vec3(1.42,1.20,.52), .50*uSeas.y); return mix(a, l*vec3(1.36,1.26,.88), .62*uSeas.z); }
float meadow(vec2 p){ return smoothstep(.54,.66,vn(p*.031+17.)*.65+vn(p*.13+3.)*.35); }
vec4 dab(vec2 p, float size, float dens){ vec2 q = p/size, c = floor(q); float r = h1(c+.5), r2 = h1(c+7.3), an = r*37.; vec2 e = q-c-.5-(vec2(r2,fract(r*9.7))-.5)*.5; e = vec2(cos(an)*e.x+sin(an)*e.y, cos(an)*e.y-sin(an)*e.x); return vec4(1.-smoothstep(.17,.23,length(e*vec2(1.,1.6))), r2, fract(r*5.3), step(r,dens)); }
vec3 fallen(vec3 a, vec2 p, float dens){ if (dens < .01) return a; float f = fine(p/.34); vec3 m = vec3(.74,.45,.17); a = mix(a, m*(.55+dot(a,vec3(.5))), dens*.42*(1.-f)); if (f > .01) for (int i=0;i<2;i++) { vec4 d = dab(p+float(i)*3.17, .34-.08*float(i), dens); a = mix(a, d.y < .35 ? vec3(.85,.58,.17) : d.y < .6 ? vec3(.80,.38,.14) : d.y < .8 ? vec3(.62,.24,.14) : vec3(.55,.38,.20), d.x*d.w*f); } return a; }
`;
  // a crown of leaves (trees.js): flat tones turned by the light, broken up into clumps and, near you, into single leaves;
  // dark in the clefts between its puffs. vTree: a number of its own, how open to the sky, how big. The year turns it
  const CROWN = `
varying vec4 vTree; varying vec3 vLoc;
vec3 year(vec3 a, float s, float tone, float sm){                    // spring, autumn, winter; each tree in its own time
  float h = fract(s*7.31), l = dot(a,vec3(.3,.59,.11));
  a = mix(a, a*vec3(1.30,1.20,.80), uSeas.x); a = mix(a, mix(vec3(.97,.70,.79),vec3(.98,.93,.93),step(.5,h))*mix(.86,1.04,tone), uSeas.x*step(.80,s)*sm);
  vec3 f = h < .26 ? vec3(.90,.64,.17) : h < .48 ? vec3(.87,.42,.14) : h < .62 ? vec3(.74,.25,.15) : h < .82 ? vec3(.62,.58,.20) : vec3(.60,.38,.20);
  a = mix(a, f*mix(.84,1.10,tone)*mix(.74,1.02,clamp(l*2.2,0.,1.)), smoothstep(s*.5,s*.5+.5,uSeas.y));
  return mix(a, mix(vec3(.40,.32,.30),vec3(.55,.37,.22),step(.93,s))*mix(.9,1.1,tone), smoothstep(s*.5,s*.5+.5,uSeas.z)); }
vec3 crown(vec3 a, vec3 n, vec3 w, float sn){
  gWd = wooded(w);
  vec3 v = w-uCam; float d = length(v), near = 1.-smoothstep(20.,58.,d), tone = .5, gap = 0.; v /= d; vec3 b = abs(n);
#if KIND==16
  float az = atan(n.x,n.z)*2.4; if (near > 0.) gap = smoothstep(.40,.60,cell(vec2(az*3.6,(vLoc.y+length(vLoc.xz)*.55)*2.3), tone))*near;      // (needles hang down the branch)
#else
  vec2 p = b.y > b.x && b.y > b.z ? w.xz : b.x > b.z ? w.zy : w.xy; if (near > 0.) gap = smoothstep(.46,.64,cell(p/.44, tone))*near;
#endif
  tone = mix(.5, tone, near); float ao = vTree.y, cl = vn(vec2(w.x+w.y*.7,w.z-w.y*.6)*.85);
#if KIND==7
  a = mix(year(a, vTree.x, tone, step(vTree.z,5.5)), a, sn);
  a *= mix(vec3(.93,.98,.94), vec3(1.10,1.04,.90), fract(vTree.x*3.7));
#ifdef RIM
  float wi = smoothstep(vTree.x*.5,vTree.x*.5+.5,uSeas.z)*step(vTree.x,.93), rf = -dot(n,v), k = near*(1.-smoothstep(9.,15.,d/max(vTree.z,1.)))*(1.-wi);
  if (k > .01 && gB > mix(.27,1.6,smoothstep(0.,.34*k,rf))+.5*(1.-k)) discard;                      // (seen edge-on you look between the leaves: at the very edge only their middles are left)
  if (d < 3.2 && gB > (d-1.1)*.42) discard;                                                         // (never a wall of leaves right in front of you)
  if (wi > .01) {                                                    // bare: twigs that fork on their way out
    vec3 q = normalize(vLoc-vec3(0.,-.35,0.)); float th = acos(clamp(q.y,-1.,1.)), az = atan(q.x,q.z)/6.2832+vTree.x, st = max(.15,sin(th)), fat = mix(1.,2.6,smoothstep(30.,190.,d)), br = 9.;
    #define TW(N,W,H) { float u = az*N+.30*sin(th*5.+H)+.22*sin(th*11.+H*2.), f = floor(u), g = u-f-.5+(h1(vec2(f,H))-.5)*.55*(1.+sin(th*3.+f)); br = min(br, abs(g)/N*6.2832*st-W*fat); }
    TW(9.,.040,1.) TW(17.,.022,5.) TW(31.,.012,3.) if (br > mix(.5,0.,wi)) discard; }
#endif
#else
  { float la = smoothstep(.10,.16,a.r-a.b); a = mix(a, vec3(.80,.52,.14)*mix(.85,1.1,tone), la*smoothstep(vTree.x*.4,vTree.x*.4+.6,uSeas.y)); a = mix(a, vec3(.36,.28,.22), la*uSeas.z*.85*(1.-sn)); }      // (a larch)
  a *= mix(vec3(.90,.96,1.), vec3(1.10,1.05,.92), vTree.x);
#endif
  float s = 1.-.62*(1.-smoothstep(34.,72.,d))*uSunK*(1.-(uSunK > 0. && d < 72. ? shadow(w, n*4.) : 1.)), nl = mix(n.y*.55+.10, dot(n,uSunD), uSunK)+(cl-.5)*.62+(tone-.5)*.42-(1.-ao)*.55, hi = mix(smoothstep(.02,.95,nl)*.62, smoothstep(.36,.42,nl), near)*s, mid = mix(smoothstep(-.30,.13,nl), smoothstep(-.12,-.05,nl), near)*s;      // (far off: what the lit and the dark leaves come to on average, so nothing changes as you come up)
  vec3 c = mix(a*uShadeC*vec3(.90,1.02,1.02), a*uSunC*vec3(.93,.97,.86), mid); c = mix(c, a*uSunC*mix(vec3(1.27,1.20,.92),vec3(1.05),sn)+vec3(.03,.03,0.)*(1.-uNight), hi);
  c *= mix(vec3(.64,.68,.78), vec3(1.), smoothstep(.12,.55,ao+(cl-.5)*.3)); c *= 1.-mix(.12,gap*.34,near); c *= mix(vec3(1.), vec3(.62,.70,.66), gWd);
  c += a*uSunC*vec3(.70,.66,.12)*pow(max(dot(v,uSunD),0.),4.)*(1.-mid*.5)*.7*(1.-uNight)*uSunK*(1.-sn);                 // light coming through against the sun
  if (uLampK > .02) { vec3 L = vec3(0.); for (int i=0;i<8;i++){ vec3 q = uLamps[i].xyz-w; float r = length(q), k = max(0.,1.-r/uLamps[i].w); if (k > .05) k *= lamSeen(i,w); L += k*k*(.45+.55*max(0.,dot(n,q/r))); }
#ifdef FAIR
    L *= .22;                                                         // (hung with lights, it doesn't have to be lit)
#endif
    c += a*vec3(2.3,1.5,.72)*min(L,1.)*uLampK; }
  return c; }`;
  // the patterns: a = the material's colour, w = world position, n = normal
  const SURF = `
#if KIND==1                                                       // ground: painterly two-tone on grass, plain elsewhere
  { float gr = smoothstep(-.01,.05,a.g-max(a.r,a.b)), g1 = vn(w.xz*.09), g2 = vn(w.xz*.45+7.); vec3 b = a*mix(vec3(1.),vec3(.97,1.02,.86),gr);
    b = mix(b, b*vec3(1.12,1.08,.88), smoothstep(.52,.56,g1)*gr); b = mix(b, b*vec3(.86,.93,.88), smoothstep(.60,.63,g2)*.7*gr);
    b *= .96+.08*smoothstep(.66,.78, vn(w.xz*vec2(5.,9.)))*fine(w.xz*vec2(5.,9.)); a = mix(b, grassy(b), gr);
    float rk = (1.-gr)*smoothstep(.86,.66,n.y); if (rk > .01) {                                      // bare rock: beds of stone, a little tilted, broken into blocks; streaks run down it, moss on the ledges
      float hw = smoothstep(-.12,.12,abs(n.x)-abs(n.z)), bd = 2.6, y0 = w.y+.10*(w.x-w.z*.6)+5.*vn(w.xz*.045)+.9*vn(w.xz*.3), y = y0+1.5*sin(y0*.45), row = floor(y/bd), fy = y/bd-row, k = 0., tn = 0.; float r0 = h1(vec2(row,2.));
      for (int i=0;i<2;i++) { float u = i==0 ? w.z : w.x, m = i==0 ? hw : 1.-hw; if (m < .01) continue; float wd = 2.2+3.*r0, q = (u+.9*vn(vec2(u*.5,y*.9)))/wd+r0*9., c1 = floor(q), g = q-c1, cut = .5+.7*(h1(vec2(c1,row))-.5); tn += m*h1(vec2(c1+step(cut,g)*.37,row+5.)); k += m*max(ln(min(g,1.-g)*wd,.05), .7*ln((g-cut)*wd+.5*(fy-.5),.035)); }
      float fr = fine(vec2(w.x+w.z,y)/bd); vec3 c = a*mix(.84,1.13,mix(.5,tn,.35+.65*fr))*mix(.88,1.08,r0); c = mix(c, c*vec3(1.05,.98,.88), step(.68,r0));
      c = mix(c, c*vec3(.52,.48,.56), max(k*.6, ln(min(fy,1.-fy)*bd,.05+.07*vn(vec2(w.x+w.z,y)*.6))*mix(.25,.9,smoothstep(.3,.6,vn(vec2((w.x+w.z)*.16,row*3.1)))))*fr); c *= 1.+.10*smoothstep(.72,.9,fy)*fr; c *= 1.-.16*smoothstep(.55,.7,vn(vec2((w.x+w.z)*.42,w.y*.05)));
      c = mix(c, mix(vec3(.36,.46,.20), vec3(.46,.55,.24), tn), smoothstep(.62,.70,vn(w.xz*.2+w.y*.06)*.6+vn(vec2(w.x+w.z,w.y)*.55)*.4)*smoothstep(.12,.45,n.y)*.8*(1.-uSeas.z*.5)); a = mix(a, c, rk); }
    { float wd = wooded(w-vec3(0.,1.,0.)); if (wd > .02) { float m1 = vn(w.xz*.55), m2 = vn(w.xz*2.7+4.); vec3 fl = mix(vec3(.50,.37,.24), vec3(.36,.43,.20), smoothstep(.45,.62,m1))*mix(.86,1.12,m2); vec4 d = dab(w.xz, .30, .5); fl = mix(fl, mix(vec3(.66,.47,.28),vec3(.34,.25,.17),d.y), d.x*d.w*fine(w.xz/.30)*.8); a = mix(a, fl, smoothstep(.15,.65,wd+(m1-.5)*.35)*gr*.9); } }      // (no grass grows down there: needles, dead leaves, moss)
    if (gr > .3 && n.y > .7) { float bl = meadow(w.xz)*(1.-min(1.,wooded(w)*2.))*(1.-uSeas.z)*(1.-.75*uSeas.y)*(1.-min(1.,uSnow*3.)), f = fine(w.xz/.30); if (bl > .01) { float hue = vn(w.xz*.021+41.); vec3 fc = hue < .42 ? vec3(.97,.95,.88) : hue < .55 ? vec3(.97,.82,.30) : hue < .68 ? vec3(.86,.50,.66) : vec3(.62,.56,.88); a = mix(a, fc, bl*.13*(1.-f)); vec4 d = dab(w.xz, .30, .42*bl); a = mix(a, mix(fc, vec3(.98,.93,.80), step(.75,d.z)), d.x*d.w*f); }
      a = fallen(a, w.xz, uSeas.y*(.10+.55*smoothstep(.45,.7,vn(w.xz*.06)*.6+vn(w.xz*.4)*.4))); } }
#elif KIND==2                                                     // paving: flags in running bond, seen from any side but below
  if (n.y>-.5) { vec2 p = abs(n.y)>.5 ? w.xz : vec2(abs(n.x)>abs(n.z)?w.z:w.x, w.y); vec2 z = vec2(1.02,.56); float row = floor(p.y/z.y); vec2 q = vec2(p.x/z.x+.5*mod(row,2.)+h1(vec2(row,3.))*.25, p.y/z.y), c = floor(q), f = q-c;
    float r = h1(c), far = fine(p/z); a *= mix(vec3(1.), mix(vec3(.93,.94,1.0), vec3(1.07,1.05,1.02), r), .35+.65*far); a = mix(a, a*vec3(.86,.86,.93), step(.93,h1(c+9.))*far);
    float j = max(ln(min(f.x,1.-f.x)*z.x,.016), ln(min(f.y,1.-f.y)*z.y,.016)); a = mix(a, a*vec3(.55,.50,.58), j*.75*far);
    a *= 1.+.06*far*far*(smoothstep(.17,.09,f.y)-smoothstep(.86,.94,f.y)); a = mix(a, a*vec3(.88,.92,.85), smoothstep(.62,.7,vn(w.xz*.22))*.5); if (n.y > .9) a = fallen(a, w.xz, uSeas.y*.30*smoothstep(.52,.75,vn(w.xz*.11)*.6+vn(w.xz*.6)*.4)); }
#elif KIND==3                                                     // setts
  if (abs(n.y)>.5) { vec2 z = vec2(.46,.36), q = w.xz/z; float row = floor(q.y); q.x += .5*mod(row,2.)+h1(vec2(row,5.))*.3; vec2 c = floor(q), f = q-c-.5; float r = h1(c), r2 = h1(c+31.), far = fine(w.xz/z);
    a *= mix(vec3(.93), mix(vec3(.82,.80,.86), vec3(1.06,1.01,.93), r), far); f += (vec2(r,r2)-.5)*.08; vec2 e = max(abs(f)-vec2(.27+.05*r2,.25+.05*r),0.);      // squarish stones, none quite alike, dark joints
    a = mix(a, a*vec3(.60,.55,.62), smoothstep(.10,.20,length(e))*far*.8); a = mix(a, a*vec3(.90,.90,.88), smoothstep(.58,.68,vn(w.xz*.18))*.6); a = fallen(a, w.xz, uSeas.y*.30*smoothstep(.52,.75,vn(w.xz*.11)*.6+vn(w.xz*.6)*.4)); }
#elif KIND==17                                                    // the market square: one even bond of setts, the pattern made by the colour of whole stones
  if (abs(n.y)>.5) { vec2 z = vec2(.32,.32), o = vec2(481.,92.), q = (w.xz-o)/z; vec2 c = floor(q), f = q-c-.5, m = abs(c+.5); float r = h1(c), r2 = h1(c+31.), far = fine(w.xz/z);
    // (m: stones from the middle; the pattern is worked out once for each stone, from its own middle)
    float R = length(c+.5)*z.x, an = atan(c.y+.5,c.x+.5), pale = 0., red = 0., dark = 0.;
    vec2 g = abs(mod(m+15.,30.)-15.); float box = max(m.x,m.y);                       // fields of thirty stones, framed by two rows
    if (R > 14.6) { pale = max(step(g.x,1.6),step(g.y,1.6)); vec2 k = abs(mod(m,30.)-15.); float d = k.x+k.y; dark = (1.-pale)*step(abs(d-9.),.6); red = (1.-pale)*max(step(d,2.6), step(abs(max(k.x,k.y)-12.),.55)); }
    else { float st = abs(fract(an/6.28318*8.+.5)-.5)*2., tip = mix(12.6,8.0,st), st2 = abs(fract(an/6.28318*8.)-.5)*2., tip2 = mix(11.2,7.6,st2);      // round the fountain: an eight-pointed star, a second one behind it, between two rings
      pale = max(step(13.4,R)*step(R,14.4), max(step(R,tip), step(6.2,R)*step(R,7.0))); red = (1.-pale)*step(R,tip2); dark = (1.-pale)*(1.-red)*step(12.7,R)*step(R,13.4); }
    vec3 b = a*mix(vec3(.90,.86,.84), vec3(1.05,1.0,.94), r); b = mix(b, vec3(.93,.88,.76)*mix(.93,1.05,r), pale); b = mix(b, vec3(.75,.55,.43)*mix(.9,1.1,r), red); b = mix(b, vec3(.50,.47,.47)*mix(.88,1.1,r), dark); a = mix(mix(a,b,.75), b, max(far,.75));
    f += (vec2(r,r2)-.5)*.05; vec2 e = max(abs(f)-vec2(.33+.03*r2,.33+.03*r),0.); a = mix(a, a*vec3(.60,.55,.60), smoothstep(.08,.15,length(e))*far*.75); a = mix(a, a*vec3(.90,.90,.88), smoothstep(.58,.68,vn(w.xz*.18))*.5); a = fallen(a, w.xz, uSeas.y*.30*smoothstep(.52,.75,vn(w.xz*.11)*.6+vn(w.xz*.6)*.4)); }
#elif KIND==4                                                     // asphalt: patches, no noise carpet
  { float g = vn(w.xz*.16); a = mix(a, a*vec3(1.09,1.07,1.05), smoothstep(.5,.54,g)); a *= 1.-.10*ln(vn(w.xz*.35)-.5,.012); a = fallen(a, w.xz, uSeas.y*.18*smoothstep(.55,.75,vn(w.xz*.11)*.6+vn(w.xz*.6)*.4)); }
#elif KIND==5                                                     // coursed stone; by the water, wet and green at its foot
  if (abs(n.y)<.7) { float u = abs(n.x)>abs(n.z) ? w.z : w.x; vec2 q = vec2(u/1.35, w.y/.62); float row = floor(q.y); q.x += .5*mod(row,2.)+h1(vec2(row,1.))*.3; vec2 c=floor(q), f=q-c; float r=h1(c), far=fine(vec2(u/1.35,w.y/.62));
    a *= mix(1.,mix(.86,1.12,r),.3+.7*far); a = mix(a, a*vec3(1.07,.96,.86), step(.7,h1(c+4.))*far);
    float j = max(ln(min(f.x,1.-f.x)*1.35,.03), ln(min(f.y,1.-f.y)*.62,.03)); a = mix(a, a*vec3(.52,.47,.56), j*far*.8);
    if (w.y < 4. && uRefY > -900.) { float wl = uRefY+.45+.5*vn(vec2(u*.7,1.))+.35*vn(vec2(u*2.7,5.)); a = mix(a, a*vec3(.52,.64,.48), smoothstep(wl+.05,wl-.05,w.y)); } }
#elif KIND==8                                                     // house fronts: everything is worked out in metres on the wall (see FAC in batch.js)
  totalEmissiveRadiance = vec3(0.);
  if (abs(n.y)<.3) {
    float st = floor(vUv.x/2048.), sd = floor(mod(vUv.x,2048.)/64.), lb = floor(mod(vUv.x,64.)), side = step(32.,lb); bool rh = st > 5.5, tb = st == 6. || st == 7., gab = rh ? st == 7. || st == 9. : st > 2.5, old = st == 1. || st == 4. || rh, mk = st == 2.; lb = mod(lb,32.);
    vec2 z = vec2(old && !rh ? 2.9 : 2.5, 3.), c = floor(vUv), id = vec2(mod(c.x,2048.), c.y+sd*7.); float r = h1(id), r2 = h1(id+17.), s1 = h1(vec2(sd,3.)), s2 = h1(vec2(sd,11.)), aa = max(fwidth(vUv.x)*z.x, fwidth(vUv.y)*z.y)+1e-4, nr = 1.-smoothstep(.03,.12,aa);
    vec3 T = vec3(-n.z,0.,n.x), V = normalize(w-uCam); vec2 pv = vec2(dot(V,T),V.y)/max(.14,-dot(V,n)), so = vec2(dot(T,uSunD),uSunD.y)/max(.18,dot(n,uSunD)); float sunny = smoothstep(.0,.12,dot(n,uSunD))*uSunK;
    vec2 hs = rh ? vec2(.40,.62) : old ? vec2(.40,.58) : mk ? vec2(.34,.60) : vec2(mix(.42,.54,s1),.80), q = vec2((vUv.x-c.x-.5)*z.x, (vUv.y-c.y)*z.y-(old ? 1.55 : 1.62)); float lvl = vUv.y*z.y;
    bool door = st == 0. && side < .5 && c.y == 0. && lb == floor(s2*2.99), win = c.y >= 0. && (gab ? lb == 8. && c.y == 1. : mk ? c.y > 0. && r > .4 : rh ? side < .5 || r > .6 : old ? r > .14 : side < .5 || r > .38);
    if (gab) { hs = old ? vec2(.3,.36) : vec2(.36,.5); } if (door) { hs = vec2(.54,1.28); q.y = lvl-1.28; }
    vec3 trim = rh ? (tb ? mix(a, vec3(.95,.90,.80), .8) : mix(a, s1 < .6 ? vec3(.71,.44,.36) : vec3(.84,.78,.68), .85)) : mix(a, vec3(.96,.92,.83), old ? .55 : mk ? .25 : .82), wd = s1 < .7 || door ? vec3(.93,.91,.85) : vec3(.27,.30,.29);
    // the wall itself: brick on the canal, patched plaster elsewhere; a darker foot
    if (!old && !mk) { vec2 bz = vec2(.46,.15), b = vec2(dot(w,T),w.y)/bz; float row = floor(b.y); b.x += .5*mod(row,2.); vec2 bc = floor(b), f = b-bc; float k = fine(b); a *= mix(1.,mix(.90,1.09,h1(bc)),k); a = mix(a, a*vec3(.80,.77,.80), max(ln(min(f.x,1.-f.x)*bz.x,.010),ln(min(f.y,1.-f.y)*bz.y,.010))*k*.7); }
    else { a *= 1.+.05*smoothstep(.5,.56,vn(vec2(dot(w,T),w.y)*.55+sd)); a = mix(a, a*vec3(.93,.88,.82), smoothstep(.70,.74,vn(vec2(dot(w,T)*1.3,w.y*.9)+sd*3.))*.6*nr); }
    if (!gab) { a = mix(a, a*vec3(.72,.70,.74), step(lvl,.38)); if (st == 0. || st == 8.) a = mix(a, trim, clamp(.5-(abs(lvl-3.02)-.09)/aa,0.,1.)*.8); if (rh) a = mix(a, vec3(.66,.42,.35)*mix(.9,1.06,vn(vec2(dot(w,T)*2.,w.y*3.))), clamp(.5-(lvl-.62)/aa,0.,1.)*.85); }
    // a timber frame on the upper floors: posts, sill and head beams, braces leaning to the posts, a cross or a lozenge under the windows
    if (tb && (gab || c.y > .5)) {
      #define TB(d,h) (clamp(.5-(abs(d)-(h))/aa,0.,1.)*min(1.,2.2*(h)/aa))
      float Y = q.y+1.55, e = 1.25-abs(q.x), wx = hs.x+.16, k1 = h1(vec2(sd,31.)), k2 = h1(vec2(id.x+c.y*3.,sd+9.)), m = max(TB(e,.085), TB(abs(q.x)-wx,.065)); m = max(m, TB(min(Y,3.-Y),.12)); m = max(m, TB(Y-.84,.055));
      float sl = .33/wx, yc = Y-.47; if (abs(q.x) < wx && abs(yc) < .37) m = max(m, TB((k1 < .5 ? abs(yc)-abs(q.x)*sl : abs(yc)+abs(q.x)*sl-.33)/sqrt(1.+sl*sl), .045));
      float w2 = 1.25-wx, t = (Y-.12)/2.76; if (e < w2) { if (k2 < .42) m = max(m, TB((e-w2*t)*.97,.06)); else if (k2 < .62) m = max(m, TB((e-w2*(1.-t))*.97,.06)); else m = max(m, TB(Y-1.95,.055)); }
      vec3 tc = s2 < .60 ? vec3(.26,.165,.12) : s2 < .84 ? vec3(.44,.17,.125) : vec3(.33,.27,.24); a = mix(a, tc*mix(.88,1.12,vn(vec2(dot(w,T)*3.,w.y*3.)+sd)), m*.94); }
    float occ = 0.;
    if (win || door) {
      #define BX(p,h) clamp(.5-max(abs((p).x)-(h).x,abs((p).y)-(h).y)/aa,0.,1.)
      bool arch = mk || (gab && !old) || (st == 0. && s2 > .72); vec2 qo = q; float cut = arch ? 1. : 0.;
      #define OP(p) (BX(p,hs)*mix(1.,clamp(.5-(length(vec2((p).x,max((p).y-(hs.y-hs.x*.55),0.)*1.8))-hs.x)/aa,0.,1.),cut))
      float sw = hs.x*.98; bool sh = !door && !gab && (rh ? (tb ? s1 < .38 : s1 < .9) && side < .5 : old ? r2 < .86 : mk ? s1 < .5 : s1 > .45); vec2 sp = vec2(hs.x+sw*.5+.05, 0.), sq = vec2(abs(q.x)-sp.x, q.y), sz = vec2(sw*.5, hs.y+.02);
      float fr = BX(q, hs+(mk ? .06 : .13)), sill = door ? BX(q+vec2(0.,1.24), vec2(.85,.09)) : BX(q+vec2(0.,hs.y+.10), vec2(hs.x+.20,.065));
      // what stands out of the wall throws its shadow on it
      vec2 q1 = q+so*.13, q2 = q+so*.06; float cs = BX(q1+vec2(0.,hs.y+.10), vec2(hs.x+.20,.065)); if (door) cs = BX(q1-vec2(0.,hs.y+.16), vec2(.78,.07)); if (sh) cs = max(cs, BX(vec2(abs(q2.x)-sp.x,q2.y), sz));
      a *= mix(vec3(1.), vec3(.60,.58,.74), cs*sunny*nr); a = mix(a, trim*mix(1.,.93,step(.5,cs)*sunny), fr);
      if (door) { a = mix(a, trim*1.05, BX(q-vec2(0.,hs.y+.16), vec2(.78,.07))); }
      if (sh) { vec3 sc = s2 < .25 ? vec3(.20,.42,.34) : s2 < .5 ? vec3(.17,.33,.44) : s2 < .7 ? vec3(.50,.20,.17) : s2 < .85 ? vec3(.62,.52,.33) : vec3(.36,.42,.40); if (mk) sc = vec3(.18,.48,.56);
        float sl = fract(q.y/.115), m = BX(sq,sz), in2 = BX(sq,sz-.06); sc *= mix(1., mix(.80,1.12,smoothstep(.25,.6,sl)), in2*nr)*mix(1.,.9,step(abs(sq.y),.04)*in2*nr); a = mix(a, sc, m); a = mix(a, sc*.35, ln(max(abs(sq.x)-sz.x,abs(sq.y)-sz.y),.014)*nr); }
      a = mix(a, trim*mix(1.08,.80,step(q.y+(door ? 1.24 : hs.y+.10),-.02)), sill); 
      float op = OP(q); occ = max(max(fr,sill), max(op, sh ? BX(sq,sz+.04) : 0.)); a = mix(a, a*.30, ln(max(abs(q.x)-hs.x,abs(q.y)-hs.y),.012)*nr*(1.-cut));
      if (op > .0) {
        // set back in the wall: you see the side of the opening, then the frame, then the glass
        vec2 qd = q+pv*.17*nr, g = qd; float in1 = OP(qd), sg = 1.-OP(qd+so*.17); vec3 rev = trim*(pv.y*qd.y > 0. && abs(qd.y) > hs.y ? .62 : .80); vec3 o = rev, e = vec3(0.);
        float bar = max(1.-BX(g,hs-.075), max(1.-clamp((abs(g.x)-.028)/aa+.5,0.,1.), old || mk || gab ? 1.-clamp((abs(g.y-.05)-.022)/aa+.5,0.,1.) : 1.-clamp((abs(g.y-hs.y*.32)-.032)/aa+.5,0.,1.)));
        if (door) { vec3 dc = s1 < .3 ? vec3(.16,.34,.30) : s1 < .6 ? vec3(.45,.17,.15) : s1 < .8 ? vec3(.17,.26,.42) : vec3(.36,.25,.17); bar = 0.; float fan = step(hs.y-.46,g.y); vec2 pq = vec2(abs(g.x)-.25, abs(g.y+.42)-.40); float pn = BX(pq,vec2(.17,.31)); vec3 dw = mix(dc, dc*.80, pn*nr); dw = mix(dw, vec3(.86,.68,.32), step(length(g-vec2(.42,-.40)),.045)*nr); if (fan < .5) { o = mix(rev, dw*mix(1.,.66,sg*sunny), in1); win = false; } else bar = max(1.-BX(g-vec2(0.,hs.y-.23),vec2(hs.x-.07,.17)), 1.-clamp((abs(g.x)-.024)/aa+.5,0.,1.)); }
        if (!door || g.y > hs.y-.46) {
          vec2 gi = q+pv*.42*nr; float on = mix(smoothstep(0.,.08,uNight*.62-r2-.04), uNight*.55, .7*smoothstep(.5,1.5,aa)), dr = hs.x*mix(.25,.75,r), cu = step(dr,abs(gi.x))*step(.25,h1(id+5.)); vec3 rf = reflect(V,n);
          vec3 sky = mix(uHor,uTop,smoothstep(.02,.65,rf.y))*mix(.35,1.,smoothstep(-.06,.05,rf.y)), dk = mix(vec3(.13,.16,.22),vec3(.60,.58,.55),cu*.75)*(uSunC*.55+uShadeC*.35);
          float f = .30+.55*pow(1.-clamp(-dot(V,n),0.,1.),3.), gl = step(abs(fract((g.x*.9+g.y*.55+r*3.)*.55)-.5),.13); vec3 G = mix(dk, sky, clamp(f+gl*.20,0.,.9)); G *= mix(1.,.70,sg*sunny);
          if (on > .0) { vec2 qr = q+pv*1.7*nr; vec3 lc = r < .55 ? vec3(1.12,.74,.34) : r < .8 ? vec3(1.10,.84,.48) : vec3(1.04,.60,.30); float up = smoothstep(-1.5,1.4,qr.y); vec3 L = lc*mix(.50,1.25,up)*(1.-.35*step(1.25,abs(qr.x)))*(1.-.45*step(qr.y,-.75+.5*step(.3,fract(qr.x*.6+r2)))*nr); L = mix(L, lc*vec3(1.,.93,.88)*.95, cu*.8); G = mix(G, L, on); }
          e = G*in1*(1.-bar); o = mix(rev, wd*mix(1.,.72,sg*sunny)*bar, in1);
        }
        a = mix(a, o, op); totalEmissiveRadiance = e*op/1.3; ik = .06*op*nr;
      }
      // a box of flowers on some sills
      if (!door && !gab && c.y > 0. && h1(id+41.) < (old ? .34 : .24)) { vec2 b = q+vec2(0.,hs.y-.02); float bx = BX(b+vec2(0.,.04),vec2(hs.x+.06,.10)); a = mix(a, vec3(.42,.27,.18), bx); float lf = step(abs(b.x),hs.x+.10)*step(abs(b.y-.10),.10+.07*vn(vec2(b.x*9.+r*50.,1.))); vec2 fl = b*vec2(9.,9.); vec3 fc = r < .4 ? vec3(.88,.28,.33) : r < .7 ? vec3(.95,.78,.30) : vec3(.93,.60,.72);
        vec3 gc = mix(vec3(.27,.46,.22), fc, step(.52,h1(floor(fl)+r*90.))*step(length(fract(fl)-.5),.42)); a = mix(a, gc, lf); totalEmissiveRadiance *= 1.-max(lf,bx); }
    // creeper on one house in three: up from the ground, round the windows; it turns red in autumn and drops its leaves
    if (h1(vec2(sd,21.)) > .64 && !mk && !gab) { float u = dot(w,T), top = 9.5*smoothstep(.42,.80,vn(vec2(u*.19+sd*5.,sd)))+1.3*vn(vec2(u*1.3,sd+4.))-.6; float tn, f = fine(vec2(u,w.y)/.27), ce = cell(vec2(u,w.y)/.27, tn), body = smoothstep(0.,.25,top-lvl-(tn-.5)*1.1-(vn(vec2(u*2.1,w.y*1.7))-.5)*2.6);
      float lv = body*(1.-occ)*mix(.80, 1.-smoothstep(.56,.62,ce), f)*step(vTx(uSeas.z,tn),.5); vec3 gc = mix(vec3(.20,.36,.17), vec3(.36,.52,.22), step(.45,tn)); gc = mix(gc, gc*vec3(1.35,1.25,.8), uSeas.x); gc = mix(gc, tn < .4 ? vec3(.52,.12,.10) : tn < .75 ? vec3(.74,.20,.11) : vec3(.85,.42,.14), uSeas.y); a = mix(a, a*.70, body*(1.-occ)*(1.-lv)*.8); a = mix(a, gc, lv); }
    } }
#elif KIND==9                                                     // downtown: offices (0), glass towers (1), concrete grids (2), art deco (3), shops (4)
  if (abs(n.y)<.5) {
    float st = floor(vUv.x/2048.), sd = floor(mod(vUv.x,2048.)/64.), lb = floor(mod(vUv.x,64.)); vec2 z = st == 1. ? vec2(1.5,3.6) : st == 3. ? vec2(2.2,3.6) : st == 4. || st == 5. ? vec2(2.6,1.) : st == 6. ? vec2(1.2,1.) : vec2(3.,3.4);
    vec2 c = floor(vUv), id = vec2(mod(c.x,2048.), c.y+sd*7.); float r = h1(id), r2 = h1(id+17.), aa = max(fwidth(vUv.x)*z.x, fwidth(vUv.y)*z.y)+1e-4, nr = 1.-smoothstep(.04,.16,aa);
    vec3 T = vec3(-n.z,0.,n.x), V = normalize(w-uCam); float vz = max(.12,-dot(V,n)); vec2 pv = vec2(dot(V,T),V.y)/vz, so = vec2(dot(T,uSunD),uSunD.y)/max(.18,dot(n,uSunD)); float sunny = smoothstep(.0,.12,dot(n,uSunD))*uSunK;
    // what the glass mirrors: the sky, and a skyline under it
    vec3 rf = reflect(V,n); rf.y += (r-.5)*.05*nr; float az = atan(rf.x,rf.z)*7., sil = .02+.20*h1(vec2(floor(az),2.))*step(.3,h1(vec2(floor(az),5.))); vec3 sky = mix(uHor,uTop,smoothstep(.0,.6,rf.y))*(1.+.10*(r-.5)); sky = mix(sky, mix(uShadeC*vec3(.50,.62,.74),uHor,.25), 1.-smoothstep(sil-.004,sil+.004,rf.y)); float fr3 = pow(1.-vz,3.);
    #define BX(p,h) clamp(.5-max(abs((p).x)-(h).x,abs((p).y)-(h).y)/aa,0.,1.)
    totalEmissiveRadiance = vec3(0.);
    if (st == 5.) {      // a lobby: a tall bright hall, a desk, plants, globes hanging from the ceiling
      float Y = vUv.y-1., X = vUv.x*2.6, k = 1.-smoothstep(.05,.2,aa), tb = 3.5, ty = pv.y > 0. ? (6.2-Y)/max(pv.y,1e-3) : -Y/min(pv.y,-1e-3), t = min(tb,max(ty,0.)); vec3 p = vec3(X+pv.x*t, Y+pv.y*t, t), o;
      if (t == tb) { o = mix(vec3(.62,.47,.33), vec3(.70,.54,.39), step(.5,fract(p.x/1.1)))*mix(1.,.8,step(abs(fract(p.x/1.1)-.5),.03)*k); o = mix(o, vec3(.90,.86,.77), step(3.6,p.y)); o = mix(o, vec3(.80,.66,.34), step(abs(p.y-3.6),.05)); }
      else if (pv.y > 0.) o = vec3(.90,.87,.80); else { vec2 f = floor(vec2(p.x,p.z)/.8); o = mix(vec3(.86,.83,.77), vec3(.62,.63,.66), mod(f.x+f.y,2.)); }
      { vec2 d = vec2(X,Y)+pv*2.4; float cell = fract(d.x/7.8)*7.8; o = mix(o, vec3(.30,.24,.22), step(abs(cell-3.9),1.5)*step(d.y,1.05)); o = mix(o, vec3(.93,.90,.84), step(abs(cell-3.9),1.6)*step(abs(d.y-1.08),.05)); }                 // the desk
      { vec2 d = vec2(X,Y)+pv*1.; float cell = (fract(d.x/3.9+.2)-.5)*3.9; o = mix(o, vec3(.75,.42,.28), step(abs(cell),.22)*step(d.y,.45)); o = mix(o, mix(vec3(.20,.42,.24),vec3(.30,.55,.30),step(0.,cell)), step(length(vec2(cell,(d.y-.95)*.75)),.42)*step(.4,d.y)); }     // plants
      { vec2 d = vec2(X,Y)+pv*1.8; float cell = (fract(d.x/2.6)-.5)*2.6; o = mix(o, vec3(1.7,1.45,1.05), step(length(vec2(cell,d.y-4.4)),.27)); o = mix(o, vec3(.25), step(abs(cell),.02)*step(4.65,d.y)); }                  // globes
      o *= mix(uSunC*.45+uShadeC*.32+vec3(.10,.07,.03), vec3(1.1,.97,.78), smoothstep(.15,.6,uNight));
      float gl = step(abs(fract((X*.6+Y*.42)*.22)-.5),.09); o = mix(o, sky, clamp(.14+.62*fr3+gl*.14*(1.-uNight),0.,.88));
      float bx = min(fract(vUv.x),1.-fract(vUv.x))*2.6, bar = max(1.-clamp((bx-.05)/aa+.5,0.,1.), max(1.-clamp((abs(Y-3.)-.05)/aa+.5,0.,1.), 1.-clamp((Y-.18)/aa+.5,0.,1.)));
      a = vec3(.88,.84,.76)*bar; totalEmissiveRadiance = o*(1.-bar)/1.3; ik = .05*(1.-bar)*k;
    } else if (st == 6.) {      // a pair of doors: glazed leaves in dark wood, brass handles, a warm hall behind
      vec2 q = vec2((fract(vUv.x)-.5)*1.2, vUv.y); float k = 1.-smoothstep(.03,.12,aa), up = BX(q-vec2(0.,1.62),vec2(.40,.78)), lo = BX(q-vec2(0.,.45),vec2(.40,.24)), m = mod(lb,2.) < .5 ? 1. : -1.;
      vec3 wd = vec3(.30,.19,.14)*mix(1.,.86,step(.5,fract(q.x*7.))*k); a = mix(wd, wd*1.35, lo*k); a = mix(a, wd*.5, ln(abs(q.x)-.6,.014)*k); a = mix(a, vec3(.88,.70,.33), step(abs(q.x-m*.49),.030)*step(abs(q.y-1.2),.30));
      vec2 d = q+pv*1.8; vec3 o = mix(vec3(.55,.36,.24), vec3(.85,.70,.50), smoothstep(0.,2.6,d.y)); o = mix(o, vec3(.45,.15,.13), step(d.y,.25)); o *= mix(uSunC*.22+uShadeC*.22, vec3(1.15,.98,.72), smoothstep(.15,.6,uNight));
      o = mix(o, sky, clamp(.12+.6*fr3+.14*step(abs(fract((q.x*1.1+q.y*.6)*.8)-.5),.12)*(1.-uNight),0.,.85)); float bar = step(abs(abs(q.x)-.0),.014)*step(1.7,q.y);
      a *= 1.-up*(1.-bar); totalEmissiveRadiance = o*up*(1.-bar)/1.3; ik = .05*up*k;
    } else if (st == 4.) {
      // a shop: three bays wide, a real room behind the glass (where the line of sight meets its walls), goods in the window
      float Y = vUv.y, X = (mod(lb,3.)+fract(vUv.x))*2.6, s = h1(vec2(floor(lb/3.)+3.,sd)), s2 = h1(vec2(floor(lb/3.)+9.,sd+4.)), k = 1.-smoothstep(.04,.18,aa); bool mid = mod(lb,3.) == 1.;
      vec3 sc = s < .2 ? vec3(.62,.24,.20) : s < .4 ? vec3(.17,.38,.36) : s < .6 ? vec3(.20,.29,.46) : s < .8 ? vec3(.74,.53,.24) : vec3(.42,.27,.40); if (max(a.r,max(a.g,a.b)) > .40) sc = a*.70; float ty9 = fract(s*7.3); vec3 wc = mix(vec3(.93,.86,.74), sc, .22);
      float tb = 3.2, tx = pv.x > 0. ? (7.75-X)/pv.x : (.05-X)/min(pv.x,-1e-3), ty = pv.y > 0. ? (3.4-Y)/max(pv.y,1e-3) : -Y/min(pv.y,-1e-3), t = min(tb,min(max(tx,0.),max(ty,0.))); vec3 p = vec3(X+pv.x*t, Y+pv.y*t, t), o;
      if (t == tb || t != max(ty,0.)) { float along = t == tb ? p.x : p.z+20.; o = wc*(t == tb ? 1. : .86);                       // shelves on the back and side walls
        vec2 gz = ty9 < .4 ? vec2(.30,.52) : ty9 < .7 ? vec2(.40,.52) : vec2(.20,1.04), g = vec2(along/gz.x, (p.y-.35)/gz.y); vec2 gc = floor(g), gf = g-gc; float h = h1(gc+s*40.); if (p.y > .35 && p.y < 2.43) { vec3 gd = h < .3 ? sc*1.5 : h < .5 ? vec3(.92,.80,.48) : h < .7 ? vec3(.88,.86,.80) : h < .85 ? vec3(.78,.40,.32) : vec3(.38,.55,.50); o = mix(o*.74, gd, (ty9 < .4 ? step(.10,gf.x)*step(gf.x,.90)*step(.10,gf.y)*step(gf.y,.45+.4*h1(gc+7.)) : ty9 < .7 ? step(length((gf-vec2(.5,.38))*gz),.15) : step(abs(gf.x-.5),.40-.18*smoothstep(.70,.86,gf.y))*step(.28-.14*h1(gc+7.),gf.y)*step(gf.y,.86))*k); o = mix(o, vec3(.42,.29,.20), step(ty9 < .7 ? gf.y : abs(gf.y-.90)+.05,.09)*k); } }
      else if (pv.y > 0.) { vec2 g = vec2(fract(p.x/2.58)-.5, fract(p.z/1.6)-.5)*vec2(2.58,1.6); o = mix(vec3(.80,.77,.70), vec3(2.2,1.9,1.4), step(length(g),.24)); }
      else o = mix(vec3(.55,.40,.28), vec3(.62,.46,.32), step(.5,fract(p.x/.42)))*(1.-.2*step(1.6,p.z));
      o *= mix(1.,.72,t/tb); bool open = s2 > .22;
      { vec2 d = vec2(X,Y)+pv*.55; if (!mid && d.x > .15 && d.x < 7.6 && abs(d.x-3.9) > 1.25) { float i = floor(d.x/.86), q = h1(vec2(i,s*60.)), hh = .35+.55*h1(vec2(i,s*33.)); vec2 e = vec2((fract(d.x/.86)-.5)*.86, d.y-.62); vec3 ic = q < .25 ? sc*1.7 : q < .5 ? vec3(.95,.83,.52) : q < .75 ? vec3(.90,.88,.84) : vec3(.86,.45,.38);
          float body = q < .35 ? step(length(e-vec2(0.,.24)),.24) : q < .7 ? step(abs(e.x),.20)*step(0.,e.y)*step(e.y,hh) : step(abs(e.x),.26*(1.-.75*e.y/hh))*step(0.,e.y)*step(e.y,hh); o = mix(o, ic*mix(.82,1.,step(e.x,.04)), body*k); if (d.y < .62) o = mix(sc*.55, sc*.8, step(.56,d.y)); } }
      vec3 day = uSunC*.42+uShadeC*.30+vec3(.10,.07,.03), nit = open ? vec3(1.12,.98,.78) : vec3(.10,.11,.17); o *= mix(day, nit, smoothstep(.15,.6,uNight));
      if (Y > 2.62) o = mix(o, sc*(.45+dot(o,vec3(.5))), .55);
      float gl = step(abs(fract((X*.7+Y*.5+s)*.36)-.5),.10); o = mix(o, sky, clamp(.10+.62*fr3+gl*.13*(1.-uNight),0.,.85));
      float bx = min(fract(vUv.x),1.-fract(vUv.x))*2.6, bar = max(1.-clamp((bx-.09)/aa+.5,0.,1.), max(1.-clamp((abs(Y-2.62)-.045)/aa+.5,0.,1.), mid ? 1.-clamp((abs(fract(vUv.x)-.5)*2.6-.04)/aa+.5,0.,1.) : 0.)); bar = max(bar, 1.-clamp((Y-(mid ? .22 : .42))/aa+.5,0.,1.));
      vec3 pc = sc*mix(1.,.82,step(Y,.36)*step(.06,Y)*step(.16,bx)*nr); if (mid && abs(abs(fract(vUv.x)-.5)*2.6-.13) < .025 && abs(Y-1.15) < .28) { bar = 1.; pc = vec3(.90,.74,.38); }
      a = pc*bar; totalEmissiveRadiance = o*(1.-bar)/1.3; ik = .05*(1.-bar)*k;
    } else {
      float lvl = vUv.y*z.y, dep = st == 0. ? .22 : st == 1. ? .07 : st == 2. ? .55 : .30; vec2 hs = st == 0. ? vec2(.98,.88) : st == 1. ? vec2(.70,1.30) : st == 2. ? vec2(1.18,1.22) : vec2(.54,1.20), q = vec2((vUv.x-c.x-.5)*z.x, (vUv.y-c.y-.5)*z.y-(st == 1. ? .34 : st == 3. ? .30 : .10)); vec3 base = a;
      if (st == 0.) { a = mix(a, a*vec3(.84,.83,.88), clamp(.5-(abs(fract(vUv.y)*z.y-.12)-.06)/aa,0.,1.)); a = mix(a, mix(a,vec3(.96,.95,.92),.55), BX(q,hs+.12)); }
      else if (st == 1.) { a *= vec3(.80,.84,.88)*mix(1.,1.10,step(.5,fract(q.y*.0+r))*nr*.5); a = mix(a, mix(a,vec3(1.),.45), clamp(.5-(abs(q.x)-z.x*.5+.05)/-aa,0.,1.)*.7); }
      else if (st == 2.) { a = mix(a, a*vec3(1.08,1.06,1.03), BX(q,hs+.16)); a = mix(a, a*vec3(.80,.79,.85), max(ln(q.x-z.x*.5,.012),ln(q.x+z.x*.5,.012))*nr); }
      else { float strip = clamp(.5-(abs(q.x)-hs.x)/aa,0.,1.); a = mix(a, a*vec3(.70,.66,.68), strip); float ch = abs(fract((abs(q.x)*1.1+(lvl))*2.2)-.5); a = mix(a, a*vec3(1.35,1.22,1.0), strip*step(.30,ch)*nr*.7); a = mix(a, a*vec3(1.07,1.05,1.0), clamp(.5-(abs(abs(q.x)-hs.x-.16)-.07)/aa,0.,1.)*nr); }
      float op = c.y >= 0. ? BX(q,hs) : 0.; if (c.y < 0.) a = base*vec3(.80,.79,.84);
      if (op > 0.) {
        vec2 qd = q+pv*dep*nr; float in1 = BX(qd,hs), sg = 1.-BX(qd+so*dep,hs), bar = 1.-BX(qd,hs-(st == 1. ? .02 : .06)); if (st == 0.) bar = max(bar, 1.-clamp((abs(qd.x)-.03)/aa+.5,0.,1.)); if (st == 2.) bar = max(bar, 1.-clamp((abs(qd.x-.35)-.03)/aa+.5,0.,1.)); if (st == 3.) bar = max(bar, 1.-clamp((abs(qd.y-.25)-.03)/aa+.5,0.,1.));
        vec3 rev = base*(abs(qd.y) > hs.y ? (pv.y > 0. ? .62 : 1.02) : .78), o = mix(rev, vec3(.27,.31,.36), in1*bar);
        // a blind let down over some; at night whole floors are lit, or a desk here and there
        float bl = st == 1. ? step(.86,r2)*.5 : step(.62,r2)*(r*.8+.2), bd = step(hs.y-2.*hs.y*bl, qd.y)*step(.01,bl), fl = h1(vec2(sd+2.,c.y)), on = mix(smoothstep(0.,.08,uNight*mix(.42,.85,step(.72,fl))-r-.03), uNight*.45, .7*smoothstep(.6,1.8,aa));
        vec3 tint = mix(vec3(1.), base*1.25, st == 1. ? .55 : .15), dk = (uSunC*.5+uShadeC*.4)*vec3(.13,.17,.23), G = mix(dk, sky*tint, clamp((st == 1. ? .62 : .42)+.42*fr3,0.,.95)); G = mix(G, (uSunC*.5+uShadeC*.42)*vec3(.80,.78,.72), bd*.72);
        G += sky*.16*step(abs(fract((qd.x*.8+qd.y*.5+r*2.)*.42)-.5),.10)*(1.-uNight); G *= mix(1.,.74,sg*sunny);
        if (on > 0.) { vec2 qr = q+pv*2.6*nr; vec3 lc = fl < .55 ? vec3(1.10,.80,.44) : fl < .86 ? vec3(1.08,.88,.60) : vec3(.80,.92,1.); vec3 L = lc*mix(.55,1.10,smoothstep(-1.6,1.6,qr.y)); vec2 cl = vec2(fract(qr.x/1.6+r)-.5, qr.y-1.35); L = mix(L, lc*1.5, step(abs(cl.x),.32)*step(abs(cl.y),.07)*nr); L *= 1.-.5*step(qr.y,-.95+.45*step(.45,h1(vec2(floor(qr.x/.8),id.x))))*nr; L = mix(L, lc*.85, bd*.8); G = mix(G, L, on); }
        totalEmissiveRadiance = G*in1*(1.-bar)*op/1.3; a = mix(a, o*(1.-in1*(1.-bar)), op); ik = .045*op*nr;
      }
    } }
#elif KIND==11                                                    // the metro's walls: glazed tiles; its ceiling: ribbed
  if (abs(n.y)<.5) { vec3 T = vec3(-n.z,0.,n.x); vec2 z = vec2(.40,.20), q = vec2(dot(w,T),w.y)/z; float row = floor(q.y); q.x += .5*mod(row,2.); vec2 c = floor(q), f = q-c; float r = h1(c), far = fine(q); a *= mix(1.,mix(.93,1.05,r),far); a = mix(a, a*vec3(.80,.86,.90), step(.95,h1(c+3.))*far);
    a = mix(a, a*vec3(.66,.63,.62), max(ln(min(f.x,1.-f.x)*z.x,.010),ln(min(f.y,1.-f.y)*z.y,.010))*far*.8); float gl = smoothstep(.75,.85,f.y)*step(f.y,.93)*step(.12,f.x)*step(f.x,.6)*far; a += vec3(.09,.09,.08)*gl*step(.45,r); }
  else { a *= 1.9; float q = abs(fract((w.x+w.z)*.25)-.5); a *= 1.-.16*smoothstep(.40,.42,q); }
#elif KIND==12                                                    // concrete: soft patches, rain streaks on the uprights, seams where the shuttering met
  { vec3 b = abs(n); vec3 T = vec3(-n.z,0.,n.x); float u = dot(w,T); a *= .95+.09*smoothstep(.44,.56,vn(w.xz*.33+w.y*.41)); if (b.y < .5) { a = mix(a, a*vec3(.84,.83,.86), smoothstep(.62,.78,vn(vec2(u*1.7,w.y*.16)))*.75); a = mix(a, a*vec3(.80,.86,.76), smoothstep(.70,.80,vn(vec2(u*.8,w.y*.5+9.)))*.35);
    if (max(b.x,b.z) > .985 || b.y < .02) { vec2 q = vec2(u/2.4,w.y/1.25), f = abs(fract(q)-.5); float far = fine(q*3.); a = mix(a, a*.74, ln((.5-f.y)*1.25,.014)*far*.7); vec2 h2 = vec2(abs(fract(u/1.2)-.5)*1.2, abs(fract(q.y)-.5)*1.25); a = mix(a, a*.62, smoothstep(.055,.035,length(h2-vec2(0.,.0)))*far*.8); } } }
#elif KIND==18                                                    // sawn rock in the quarry: beds of slightly different stone, the grooves of the drills, a few ochre stains
  { vec3 b = abs(n); vec3 T = vec3(-n.z,0.,n.x); float u = dot(w,T), wv = vn(vec2(u*.05,w.y*.3)+w.xz*.02)*1.4;
    if (b.y < .5) { float bed = (w.y+wv)/2.05, k = floor(bed), far = fine(vec2(u,w.y)/1.6); a *= mix(.93,1.06,h1(vec2(k,3.))); a = mix(a, a*vec3(.80,.76,.70), ln(fract(bed)*2.05,.035)*mix(.35,.8,far)); vec2 c = vec2(u/3.7+h1(vec2(floor(w.y/4.),1.)), w.y/4.); a *= mix(.965,1.03,h1(floor(c))); a = mix(a, a*vec3(.74,.71,.66), max(ln(abs(fract(c.x)-.5)*3.7,.03),0.)*far*step(.35,h1(floor(c+vec2(.5,0.))+7.))*.8);
      float g = abs(fract(u/.42)-.5)*.42; a = mix(a, a*.84, (1.-smoothstep(.02,.05,g))*fine(vec2(u/.42,0.))*step(.45,h1(floor(c)+2.))*smoothstep(.0,.25,fract(c.y))*.75); a = mix(a, a*vec3(1.04,.90,.70), smoothstep(.62,.80,vn(vec2(u*.55,w.y*.12)))*.5); a = mix(a, a*vec3(.78,.82,.76), smoothstep(.70,.82,vn(vec2(u*.9+5.,w.y*.2)))*.4); }
    else { a *= .97+.06*smoothstep(.44,.56,vn(w.xz*.31)); float s = abs(fract((w.x*.32+w.z)*.7)-.5); a = mix(a, a*.93, (1.-smoothstep(.02,.06,s))*fine(w.xz*1.2)*.6); a = mix(a, a*vec3(.90,.86,.78), smoothstep(.62,.74,vn(w.xz*.12+9.))*.6); } }
#elif KIND==23                                                    // blasted rock: beds that dip a little, angular cracks, half the drill holes still to be seen, rust and wet where water comes out
  { vec3 b = abs(n); vec2 q = b.y > .72 ? w.xz : vec2(w.x+w.z,w.y); float nr = fine(q*.8), dip = w.y+.06*w.x-.03*w.z+1.1*vn(q*.09)+.35*vn(q*.5);
    if (b.y < .72) { float bd = dip/1.55, k = floor(bd); a *= mix(.86,1.09,h1(vec2(k,5.))); a = mix(a, a*vec3(.62,.58,.56), ln(fract(bd)*1.55*(.6+.8*vn(q*.7)),.05)*mix(.35,.8,nr)); float bd2 = dip/.52; a *= mix(.965,1.03,h1(vec2(floor(bd2),8.)));
      vec2 c = vec2(q.x/2.1+h1(vec2(k,1.))*7.+.35*vn(q*.6), 0.); float cx = abs(fract(c.x)-.5)*2.1; a = mix(a, a*vec3(.62,.58,.58), ln((1.05-cx)*(.7+.6*vn(q*1.3)),.035)*nr*step(.30,h1(vec2(floor(c.x+.5),k)))*.85);
      a = mix(a, a*vec3(1.06,.86,.62), smoothstep(.60,.78,vn(vec2(q.x*.33,w.y*.10)))*.6); a = mix(a, a*vec3(.66,.70,.70), smoothstep(.72,.80,vn(vec2(q.x*.8+5.,w.y*.09)))*.45); }
    else { a *= .92+.14*vn(q*.9); a = mix(a, a*vec3(.90,.86,.80), smoothstep(.55,.72,vn(q*.21+4.))*.6); vec2 g = q*2.9, i = floor(g), e = fract(g)-.5; float h = h1(i); a = mix(a, a*mix(.82,1.08,h1(i+3.)), smoothstep(.36,.26,length(e-(vec2(h,h1(i+9.))-.5)*.4))*step(.45,h)*nr); } }
#elif KIND==19                                                    // the brook: clear over its stones, streaks that run with it, foam at the banks and white where it falls
  { float l = vUv.x, s = vUv.y, st = smoothstep(.93,.70,n.y), far = 1.-smoothstep(30.,120.,distance(w,uCam)); vec2 q = vec2(l*2.6, s*.42-uT*1.15*(1.+st)); q.x += .5*sin(s*.35+uT*.4); float f1 = vn(q*vec2(2.3,1.)), f2 = vn(vec2(l*7.+3., s*.9-uT*2.6));
    vec3 deep = vec3(.115,.300,.330), lit = vec3(.250,.500,.500); a = mix(lit, deep, smoothstep(1.02,.35,abs(l)+(vn(vec2(s*.8,l*2.))-.5)*.4)); a = mix(a, a*vec3(1.35,1.18,.86), smoothstep(.55,.72,vn(w.xz*1.7))*.45*far);      // (stones on the bed)
    a = mix(a, vec3(.42,.66,.68), smoothstep(.60,.66,f1)*.75); a = mix(a, vec3(.90,.97,.97), smoothstep(.74,.78,f1*.6+f2*.45)*.9); float ed = abs(l)+(vn(vec2(s*1.6-uT*.9, sign(l)*4.+2.))-.5)*.34; a = mix(a, vec3(.86,.94,.94), smoothstep(.90,.97,ed)*.85);
    a = mix(a, mix(vec3(.55,.78,.80), vec3(.97,1.,1.), smoothstep(.34,.52,vn(vec2(l*9., s*1.4+w.y*1.1+uT*5.)))), st);
    if (uSnow > .01) { float ic = abs(l)+(vn(vec2(s*.9, sign(l)*4.+2.))-.5)*.42+(vn(vec2(s*3.1,sign(l)*9.))-.5)*.12; a = mix(a, mix(vec3(.70,.84,.90), vec3(.93,.97,.985), smoothstep(.70,.84,ic)), smoothstep(.52,.58,ic)*(1.-st)*min(1.,uSnow*1.3)); } }      // (in the snow it runs on, between shelves of ice)
#elif KIND==14                                                    // bark: long cracks running up, a few pale flecks, darker and mossy at the foot
  { vec2 tn = normalize(n.xz+1e-5); float u = atan(tn.x,tn.y)*.5 + (vn(vec2(w.y*.9, 3.7))-.5)*.3;      // (round the trunk by angle)
    float far = 1.-smoothstep(.25,.8,fwidth(w.y)*9.), wh = smoothstep(.66,.80,min(a.r,a.b)), gy = smoothstep(.72,.86,a.b/max(a.r,.01))*(1.-wh); vec3 a0 = a;
    float c = abs(vn(vec2(u*7.5+40., w.y*.42+9.))-.5); a = mix(a, a*.55, smoothstep(.15,.09,c)*far); c = vn(vec2(u*10.+31., w.y*.9)); a = mix(a, a*vec3(1.34,1.28,1.14), smoothstep(.66,.70,c)*far);
    a = mix(a, a*vec3(.86,.92,.80), smoothstep(.5,.66,vn(vec2(u*1.4,w.y*.5)))); 
    // a birch is white, with dark dashes across and black at the foot; a beech grey and smooth
    if (wh > .01) { vec2 q = vec2(u*3.2+h1(vec2(floor(w.y*2.6),1.))*7., w.y*2.6); float da = step(.52,h1(floor(q)+5.))*(1.-smoothstep(.10,.16,abs(fract(q.y)-.5)))*(1.-smoothstep(.26,.36,abs(fract(q.x)-.5))); vec3 b2 = mix(a0*.97, vec3(.10,.09,.09), da*max(far,.35)); b2 *= .92+.10*smoothstep(.4,.6,vn(vec2(u*2.,w.y*.7))); a = mix(a, b2, wh); }
    a = mix(a, a0*(.93+.12*smoothstep(.42,.58,vn(vec2(u*1.6,w.y*.35)))), gy*.85); }
#elif KIND==10                                                    // clipped green: small leaves in three tones, dark between them
  { vec3 b = abs(n); vec2 p = b.y > b.x && b.y > b.z ? w.xz : b.x > b.z ? w.zy : w.xy; float far = fine(p/.30); vec2 q = p/.30; q.x += .5*mod(floor(q.y),2.); vec2 c = floor(q); float best = 9., tone = .5;
    for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++) { vec2 g = c+vec2(float(i),float(j)); float r = h1(g), r2 = h1(g+7.3); vec2 d = q-g-.5-(vec2(r,r2)-.5)*.7; float an = r*6.3; d = vec2(cos(an)*d.x+sin(an)*d.y, cos(an)*d.y-sin(an)*d.x); float l = length(d*vec2(1.,1.65))+r2*.06; if (l < best) { best = l; tone = r2; } }
    vec3 lf = a*(tone < .34 ? vec3(.80,.86,.84) : tone < .72 ? vec3(1.02,1.03,.95) : vec3(1.28,1.24,.98)); lf = mix(lf*.52, lf, smoothstep(.66,.56,best)); a = mix(a*.93, lf, far); a *= .86+.22*smoothstep(.40,.62,vn(p*.8)); a = mix(a, a*vec3(1.18,1.14,.82), uSeas.x); a = mix(a, dot(a,vec3(.4,.5,.1))*vec3(1.75,1.05,.42), uSeas.y*smoothstep(.42,.55,vn(w.xz*.09+5.))*.85); a = mix(a, a*vec3(.92,.86,.86), uSeas.z); }
#elif KIND==13                                                    // reeds, ferns, weeds
  a = mix(a, grassy(a), .9);
#elif KIND==6                                                     // the far copy: tiles on pitched roofs, lit windows at night
  if (n.y > .3 && n.y < .996 && a.g < a.r*1.12) {
    vec3 d = normalize(vec3(n.x,0.,n.z)); float u = dot(w, vec3(-d.z,0.,d.x)), v = dot(w,d)/max(.2,n.y);
    float row = floor(v/.52); vec2 q = vec2(u/.44+.5*mod(row,2.), v/.52), c=floor(q), f=q-c; float r=h1(c), far=fine(vec2(u/.44,v/.52));
    a = a*vec3(1.12,1.02,1.0)+vec3(.04,.012,.008); a *= mix(1., mix(.82,1.15,r), .25+.75*far); a = mix(a, a*vec3(1.14,.96,.82), step(.85,h1(c+2.))*far);
    float sc = f.y-.25*(1.-4.*(f.x-.5)*(f.x-.5)); a = mix(a, a*vec3(.58,.50,.62), smoothstep(.10,.0,abs(sc-.12)-.05)*far*.65); a = mix(a, a*vec3(.84,.88,.84), smoothstep(.60,.68,vn(vec2(u,v)*.3))*.5); }
#endif
`;
  const TOON = `
#define TOON
uniform vec3 diffuse, emissive; uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphatest_pars_fragment>
#include <emissivemap_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
void main() {
  vec4 diffuseColor = vec4(diffuse, opacity); vec3 totalEmissiveRadiance = emissive;
  float ik = 0.;                                                   // (added to the face number: ink round an opening)
#if KIND==0
  #include <map_fragment>
#endif
  #include <color_fragment>
  #include <alphatest_fragment>
  #include <normal_fragment_begin>
  #include <emissivemap_fragment>
  vec3 n = normalize(normal*mat3(viewMatrix)), w = vFW, a = diffuseColor.rgb;       // (the view matrix only turns: its transpose brings the normal back to the world)
  ${SURF}
  // weather: wet ground is darker and mirrors the sky and the lamps, with puddles where it dips; snow lies on what faces up
  float wxO = 0., wxP = 0., wxF = 0., wxC = 0.;
  if (uWet+uSnow > .004) {
    wxO = open(w); float up = smoothstep(.5,.85,n.y), d1 = vn(w.xz*.33), d2 = vn(w.xz*1.9+4.);
#if KIND==1 || KIND==7 || KIND==10 || KIND==13 || KIND==16
    a *= mix(vec3(1.), vec3(.80,.84,.86), uWet*wxO);
#else
    a = mix(a, a*mix(vec3(.80,.80,.85),vec3(.60,.61,.68),up), uWet*wxO);
    a *= 1.-vec3(.36,.34,.28)*up*uOver*min(1.,uWet*2.)*(1.-wxO);        // (the dry patch under a tree or an awning lies in its shade: it must not shine out as if the sun stood on it)
#endif
#if KIND==2 || KIND==3 || KIND==17 || KIND==4 || KIND==12 || KIND==18 || KIND==0
    wxF = uWet*wxO*smoothstep(.9,.97,n.y); wxP = wxF*smoothstep(.545,.565, d1*.35+vn(w.xz*.17+21.)*.65+uWet*.03)*(1.-smoothstep(.02,.2,uSnow));
#endif
#if KIND!=15 && KIND!=19
    { float ex = 0.;
#if KIND==4
      ex = .28;
#elif defined(FAIR)
      ex = .52;
#elif KIND==7 || KIND==10 || KIND==16
      ex = .18;
#endif
      float cov = smoothstep(0.,.13, uSnow*1.32-(d1*.7+d2*.3)*.62-.12-ex-(1.-smoothstep(.3,.8,n.y))*1.5)*wxO;
#if KIND==13
      cov = min(cov, .34*uSnow);                                      // (reeds and tall grass: rimed all over, not blotched black and white)
#endif
      float tr = distance(w.xz,uCam.xz) < 76. ? texture2D(uTrail, w.xz/160.).r : 0.; tr *= up;
      vec3 sc = vec3(.95,.98,.985)*(.95+.07*d2+.03*smoothstep(.5,.56,d1)); sc += step(.988,h1(floor(w.xz*17.)))*fine(w.xz*17.)*.22*uSunK; sc = mix(sc, sc*vec3(.78,.83,.95), min(1.,tr*1.3)); a = mix(a, mix(sc, a*.7, min(.24,tr*.3)*step(.9,n.y)), cov); wxF *= 1.-cov; wxC = cov; }
#endif
  }
#if KIND==7 || KIND==16
  vec3 col = crown(a, n, w, wxC);
#else
#if KIND==8 || KIND==9
  totalEmissiveRadiance *= 1.+1.1*uNight*smoothstep(120.,700.,distance(w,uCam));       // (lit windows carry through the haze: the skyline at night)
#endif
  vec3 col = light(a, n, w) + totalEmissiveRadiance*1.3;
  if (wxF > .01) { vec3 v = normalize(w-uCam); float rg = (rings(w.xz*1.35)+rings(w.xz*2.1+5.))*wxP; vec3 rv = reflect(v, normalize(vec3((vn(w.xz*3.)-.5)*.05*(1.-wxP)+rg*.12,1.,(vn(w.xz*3.+8.)-.5)*.05*(1.-wxP)+rg*.1))); float fr = pow(1.-max(0.,-v.y),3.); vec3 ref = mix(uHor,uTop,smoothstep(0.,.75,rv.y));
    col = mix(col, ref*.92, clamp((.16+.72*fr)*wxP + (.02+.42*fr)*(wxF-wxP), 0., .9)); col += rg*.10*(uShadeC+uSunC)*.5;
    float wl = 0.; if (uLampK > .02) for (int i=0;i<8;i++) { vec3 q = uLamps[i].xyz-w; vec2 h = normalize(q.xz+1e-3), r2 = normalize(rv.xz+1e-3); float el = q.y/length(q.xz+1e-3)-rv.y/length(rv.xz+1e-3), k = pow(max(dot(h,r2),0.),700.)*exp(-el*el*2.2); if (k > .01) k *= lamSeen(i,w); wl += k*uLamps[i].w/15.; } col += vec3(1.5,.92,.40)*(1.-exp(-1.3*wl))*uLampK*(wxP*.9+(wxF-wxP)*.42); }
#endif
  col += col*uFlash*.55*vec3(.85,.95,1.2);
#ifdef OPAQUE
  #if KIND==7 || KIND==16 || defined(SOFT)
  gl_FragColor = vec4(col, 1.);                                    // (soft things: an outline round the whole, not round every lump)
#elif KIND==1 || KIND==13
  gl_FragColor = vec4(col, .475);                                  // (lawn and grass share one number: no ink between them, nor along the terrain's own triangles)
#else
  gl_FragColor = vec4(col, key(n, float(KIND)*.3)+ik);
#endif
#else
  gl_FragColor = vec4(col, diffuseColor.a);
#endif
  #include <fog_fragment>
}`;
  // air: haze towards the horizon's colour, warm on the sun's side. Every material of three's gets it, with the world position
  const FOG_PV = `#ifdef USE_FOG\n varying vec3 vFW;\n#endif`;
  const FOG_V = `#ifdef USE_FOG\n vFW = (mvPosition.xyz - viewMatrix[3].xyz) * mat3(viewMatrix);\n#endif`;
  const FOG_PF = `
#ifdef USE_FOG
varying vec3 vFW; uniform vec3 uCam, uFogC, uGlowC; uniform float uMist, uGlowK; uniform vec3 uGlowD;
#endif
#if defined(TOON) || KIND==20
${LIGHT}
#endif
#if KIND==7 || KIND==16
${CROWN}
#endif
#if KIND==20                                                      // water: the mirrored town, broken into flat ripples
vec3 water(vec3 base, vec3 W){
  vec3 v=W-uCam; float d=length(v); v/=d; vec2 p=W.xz; float a=vn(p*vec2(.55,1.9)+vec2(uT*.22,uT*.30)), b=vn(p*vec2(1.3,3.7)-vec2(uT*.35,-uT*.2)); float ic=0.; if (uIce.w > 0.) { float id=distance(p,uIce.xy), q=uIce.z*1.1*(1.-uIce.w); ic=smoothstep(q-7.,q-1.,id+vn(p*.16)*7.*(1.-uIce.w))*step(id,uIce.z*1.03); } vec2 r=vec2(a-.5,b-.5)*(1.-ic*.93); float k=clamp(1.-d/220.,.12,1.), rf=fine(p*vec2(1.3,3.7));
  vec3 rv=reflect(v,vec3(0.,1.,0.)), ref=mix(uHor,uTop,smoothstep(.0,.7,rv.y+r.x*.3)); if (abs(W.y-uRefY)<.4) ref=texture2D(uRef, gl_FragCoord.xy/uRes+vec2(r.x*.020,(r.x+r.y)*.050)*k).rgb;
  float s=uSunK > 0. ? mix(1.,shadow(W,vec3(0.,1.,0.)),uSunK) : 1., fr=.26+.62*pow(1.-max(0.,-v.y),3.); vec3 c=base*mix(.80,1.08,smoothstep(.45,.55,a))*mix(vec3(.70,.74,.86),vec3(1.),s); c=mix(c,ref,fr);
  c+=uSunC*.24*smoothstep(.80,.85,a*.55+b*.55)*s*(1.-uNight*.7)*k*rf*mix(.5,1.,uSunK); if (uRain > .02 && d < 60.) c += (rings(p*.9)+rings(p*1.6+3.))*.13*uHor; vec3 h=normalize(uSunD-v+vec3(r.x,0.,r.y)*.55); c+=uSunC*smoothstep(.978,.994,h.y)*s*.9*mix(.35,1.,rf)*uSunK*(1.-ic*.6);
  if (ic > .01) {      // ice: milky in patches, cracked, scratched by the skates, snow blown over it
    float w1=vn(p*.09+3.), w2=vn(p*.31), fw=length(fwidth(p)), q1=abs(vn(p*.13+w2*.5)-.5), q2=abs(vn(p.yx*.21+9.+w1)-.5); float cr=(1.-smoothstep(.0,.006+fw*.09,q1))*.8+(1.-smoothstep(.0,.005+fw*.12,q2))*.45; cr*=1.-smoothstep(.35,1.4,fw);
    vec3 li=mix(uShadeC*.92, mix(uShadeC,uSunC,.85), s*uSunK); vec3 g=mix(vec3(.50,.66,.74), vec3(.74,.85,.90), smoothstep(.35,.65,w1*.6+w2*.4))*li; g=mix(g, ref, .16+.50*pow(1.-max(0.,-v.y),3.)); g+=vec3(.9,.97,1.)*li*cr*.22;
    float tr=distance(p,uCam.xz) < 76. ? texture2D(uTrail,p/160.).r : 0.; g=mix(g, vec3(.93,.97,1.)*li, min(.75,tr*.9));
    float sn=smoothstep(.60,.66,vn(p*.12+20.)*.62+vn(p*.45)*.38+(distance(p,uIce.xy)/uIce.z-.6)*.30)*(1.-min(1.,tr*2.)); g=mix(g, vec3(1.02,1.05,1.09)*li, sn);
    if (uLampK > .02) { float L=0.; for (int i=0;i<8;i++) { float kk=max(0.,1.-distance(uLamps[i].xyz,W)/uLamps[i].w); L+=kk*kk; } vec2 o=p-uIce.xy-vec2(3.,32.); float an=floor(atan(o.y/23.5,o.x/33.5)*3.5014), a0=an/3.5014, a1=(an+1.)/3.5014, ld=min(distance(o,vec2(cos(a0)*33.5,sin(a0)*23.5)), distance(o,vec2(cos(a1)*33.5,sin(a1)*23.5))); L+=pow(max(0.,1.-ld/9.),2.)*1.1+.35*exp(-ld*.16); g+=vec3(.62,.38,.15)*min(L,1.3)*uLampK; }      // (and the lanterns round the rink: 22 on an oval)
    c=mix(c,g,ic); }
  return c; }
#endif`;
  const FOG_F = `
#if KIND==20
 gl_FragColor = vec4(water(diffuse, vFW), .13);
#endif
#ifdef USE_FOG
 { vec3 v = vFW-uCam; float d = length(v); v /= max(d,.01); float f = 1.-exp(-pow(d/1900., 1.2)), y0 = max(uCam.y,0.)/17., dy = (max(vFW.y,-1.)-max(uCam.y,-1.))/17., mi = uMist*exp(-y0)*(abs(dy) < .02 ? 1. : (1.-exp(-dy))/dy); f = max(f*.74, 1.-exp(-mi*max(0.,d-3.))); 
#ifdef GLOWS
 gl_FragColor.rgb *= exp(-1.5*mi*max(0.,d-3.));
#else
 float g = pow(max(dot(v,uGlowD),0.),6.); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uFogC, uGlowC, g*.75*uGlowK), f);
#endif
 }
#endif`;
  const SKY = `varying vec3 vP; uniform vec3 uTop,uMid,uHor,uLow,uCloud,uSun,uSunC,uShadeC; uniform float uT,uNight,uGold,uDisk,uGlowK,uOver,uMist,uBow,uFlash,uAurora,uCamY,uStars; uniform vec3 uFogC;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vp(vec2 p,float w){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float x=mod(i.x,w),z=mod(i.x+1.,w); return mix(mix(h1(vec2(x,i.y)),h1(vec2(z,i.y)),f.x),mix(h1(vec2(x,i.y+1.)),h1(vec2(z,i.y+1.)),f.x),f.y); }
float fb(vec2 p,int n){ float s=0.,a=.5,w=14.; for(int i=0;i<5;i++){ if(i>=n) break; s+=a*vp(p,w); p=p*2.+vec2(3.,1.7); w*=2.; a*=.5; } return s; }   // (repeats exactly once round the horizon)
// heaps of round puffs on a flat foot, some in every slot round the horizon. Gives how lit (x), how high in its cloud (y), cover (z)
vec3 heap(float az, float e, float n, float y0, float y1, float s0, float pres, float seed, vec2 wob, vec3 L){
  float w=6.28319/n, c0=floor(az/w), best=0.; vec3 o=vec3(0.);
  for(int i=-1;i<=1;i++){ vec2 id=vec2(mod(c0+float(i),n),seed); float r=h1(id+.37); if(r>pres) continue; float r2=h1(id+3.1), r3=h1(id+5.7), s=s0*(.55+.8*r3)*smoothstep(0.,.16,pres-r+.03);
    vec2 q=vec2((az-(c0+float(i)+.5+(r2-.5)*.6)*w)*cos(e), e-mix(y0,y1,h1(id+9.2)))+wob*s; if(abs(q.x)>s*1.35||q.y>s*1.05||q.y<-.10*s) continue; float lean=(r2-.5)*.5;
    for(int k=0;k<10;k++){ float f=float(k), a=h1(id+f*1.7+11.), b=h1(id+f*2.3+23.); bool low=k<6; float t=low ? (f+.5)/3.-1. : (f-7.5)*.40+lean, rad=s*(low ? mix(.36,.13,t*t)*(.75+.5*a) : mix(.34,.22,abs(f-7.5)/1.5)*(.75+.4*a));
      vec2 ce=vec2(t*s+(b-.5)*.12*s, low ? rad*.35 : s*(.26+.26*b*(1.-abs(f-7.5)*.35))), d=q-ce; float z2=rad*rad-dot(d,d); if(z2<=0.) continue; float z=sqrt(z2)+(low ? .22*s : 0.); if(z>best){ best=z; o=vec3(dot(vec3(d,sqrt(z2))/rad,L), q.y/s, 0.); } }
    if(best>0.) o.z=max(o.z, smoothstep(-.09,-.05,q.y/s+(wob.x+wob.y)*.3)); }
  return o; }
void main(){ vec3 p=normalize(vP); float h=p.y; vec3 hz=mix(uHor,vec3(1.,.80,.56),uGold*.6*smoothstep(1.7,.5,distance(p.xz,uSun.xz))); vec3 c=mix(hz,uMid,smoothstep(-.01,.22,h)); c=mix(c,uTop,smoothstep(.14,.72,h)); c=mix(c,uLow,smoothstep(-.02,-.35,h)); float d=distance(p,uSun);
 c+=uSunC*(.30*exp(-d*3.2)+.18*uGold*exp(-d*1.2))*(1.-uNight*.7)*uGlowK; c=mix(c,uSunC*1.3,(1.-smoothstep(uDisk,uDisk+.003,d))*uGlowK);
 vec3 behind=vec3(0.); float cov=0.;      // (what shines high above: added last, only where no cloud covers it)
 if (uStars>.01&&h>.0) { vec3 a=abs(p); vec2 q = a.x>a.y&&a.x>a.z ? p.yz/p.x : a.y>a.z ? p.xz/p.y : p.xy/p.z; float fc = a.x>a.y&&a.x>a.z ? 1.+step(0.,p.x) : a.y>a.z ? 3. : 5.+step(0.,p.z); vec2 g=q*17., id=floor(g); float r=h1(id+fc*37.7);
  if (r>.62) { vec2 s=id+.15+.7*vec2(h1(id+fc*3.1+5.),h1(id+fc*7.3+9.)); s/=17.; vec3 sd = a.x>a.y&&a.x>a.z ? vec3(1.,s)*sign(p.x) : a.y>a.z ? vec3(s.x,1.,s.y)*sign(p.y) : vec3(s,1.)*sign(p.z); float m=(r-.62)/.38, w=max(length(fwidth(p))*.62,.0011)*mix(.8,1.35,m*m); float k=1.-smoothstep(w*.55,w*1.25,distance(p,normalize(sd))); behind+=k*mix(.35,1.05,m*m)*mix(vec3(.80,.88,1.),vec3(1.,.93,.82),h1(id+2.7))*(.85+.15*sin(uT*(1.+3.*m)+r*90.))*uStars*smoothstep(0.,.10,h); } }
 if (uAurora>.01&&h>.02) { float az=atan(p.x,-p.z), s=0.; vec3 au=vec3(0.); for(int i=0;i<3;i++){ float k=float(i), y0=.20+.11*k+.05*sin(az*(2.+k)+uT*.05+k*2.)+.025*sin(az*7.-uT*.09+k), fold=.035*sin(az*19.+sin(az*5.+uT*.06+k)*2.2-uT*.11), e=(h-y0-fold)/(.17+.05*k); float r=vp(vec2(az*2.22817*24.+uT*.16*(1.+k)+fold*60.,k*7.),336.), r2=vp(vec2(az*2.22817*7.-uT*.07,k*7.+3.),98.); r=.30+.70*smoothstep(.25,.8,r*.6+r2*.55); float b=smoothstep(-.012,.02,e)*exp(-max(e,0.)*mix(4.2,1.5,r))*r*smoothstep(.1,.75,.5+.5*sin(az*(2.+k)-uT*.05+k*1.9)); b=mix(b,floor(b*6.+.5)/6.,.45); au+=b*mix(vec3(.22,1.,.60),vec3(.55,.32,1.),smoothstep(.25,1.3,e))*(1.-.22*k); } behind+=au*uAurora*.62; }
 if (h>-.02) { float az=atan(p.x,-p.z), e=asin(clamp(h,-1.,1.)), sa=atan(uSun.x,-uSun.z)-az; sa=mod(sa+3.14159,6.28319)-3.14159; vec3 L=normalize(vec3(clamp(sa,-1.6,1.6), clamp(asin(uSun.y)-e,-.5,1.2)+.75, .55));
  vec3 hi=mix(uCloud,uSunC,.35*(1.-uNight))*1.04, lo=mix(uCloud*uShadeC*1.32,uHor,.40), md=mix(lo,hi,.62); float back=exp(-d*3.)*(1.-uNight)*uGlowK;
  // thin streaks, very high
  { vec2 q=vec2(az*2.22817+uT*.0012,h*5.4/(h+.34)); float n=fb(q*vec2(1.,2.6)+vec2(q.y*1.4,0.),4), m=smoothstep(.52,.72,n)*smoothstep(.18,.45,h)*smoothstep(.98,.75,h)*(1.-uOver); c=mix(c,mix(hi,uTop,.25),m*mix(.50,.25,uNight)); cov=m*.35; }
  vec2 wq=vec2(az*2.22817,e*2.6), wob=(vec2(vp(wq*7.,98.),vp(wq*7.+31.,98.))-.5)*.20+(vec2(vp(wq*19.,266.),vp(wq*19.+57.,266.))-.5)*.09; float ov=uOver*.55;
  for(int k=0;k<3;k++){ vec3 o = k==0 ? heap(az+uT*.0011,e,7.,.36,.60,.40,.50+ov,3.,wob,L) : k==1 ? heap(az+uT*.0008,e,13.,.15,.30,.235,.55+ov,1.,wob,L) : heap(az+uT*.0005,e,29.,.035,.105,.115,.62+ov,2.,wob,L); if(o.z<=0.) continue;
   float lit=mix(.45,o.x,.25+.75*uGlowK)+(o.y-.35)*.35; vec3 cc=mix(lo,md,smoothstep(.10,.20,lit)); cc=mix(cc,hi,smoothstep(.50,.62,lit)); cc=mix(cc,mix(uHor,hi,.25),(k==2 ? .42 : k==1 ? .16 : .0)+.15*(1.-smoothstep(0.,.25,o.y))); cc=mix(cc,hi*1.12,back*.7); c=mix(c,cc,o.z*mix(.97,.60,uNight)*smoothstep(-.01,.03,h)); cov=max(cov,o.z*.97); }
  // and the grey sheet of a dull day under them all
  if(uOver>.05){ vec2 q=vec2(az*2.22817+uT*.0022,h*5.4/(h+.34)); float n=fb(q,5)+.22*(1.-abs(2.*fract(q.y*.5)-1.))-.11, cov=1.02-.76*uOver, m=smoothstep(cov,cov+.05,n)*smoothstep(-.02,.06,h); vec3 g=mix(lo,md,smoothstep(.40,.62,fb(q+vec2(.12,.2),3))); c=mix(c,mix(g,uHor,.35*smoothstep(.35,.02,h)),m*mix(.94,.7,uNight)); cov=max(cov,m*.97); }
  c+=behind*(1.-cov); }
 { float an=acos(clamp(dot(p,-uSun),-1.,1.)), x=(an-.700)/.045; if(uBow>.01&&x>-1.&&x<2.){ vec3 s=clamp(vec3(1.6-abs(x-.95)*3.2,1.5-abs(x-.52)*3.4,1.5-abs(x-.12)*3.2)+vec3(0.,0.,0.),0.,1.); c+=s*uBow*.55*smoothstep(-.05,.08,h)*step(0.,x)*step(x,1.); c+=uBow*.045*smoothstep(0.,-1.,x); } }
 { float m=1.-exp(-uMist*exp(-max(uCamY,0.)/17.)*900.); c=mix(c,uFogC,clamp(m*(1.-.45*smoothstep(.0,.9,h))+smoothstep(.10,-.02,h)*min(1.,uMist*30.),0.,1.)); }
 c+=uFlash*vec3(.22,.25,.34)*(.5+uOver*.5);
 gl_FragColor=vec4(c,0.); }`;
  // ink, contact shade, glow, grade
  const POST = `varying vec2 vUv; uniform sampler2D tC,tB; uniform highp sampler2D tD; uniform vec2 uPx; uniform float uMono; uniform float uNear,uFarP,uNight,uW,uFr,uAO,uWat,uMist;
float iz(vec2 u){ float z=texture2D(tD,u).r; return (uFarP-z*(uFarP-uNear))/(uNear*uFarP); }          // 1/depth: straight across any flat face, so only real edges bend it
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec4 c=texture2D(tC,vUv); float q=iz(vUv), z=1./q; vec2 o=uPx*uW*mix(1.,.62,smoothstep(12.,90.,z)), ox=vec2(o.x,0.), oy=vec2(0.,o.y);
 vec4 l=texture2D(tC,vUv-ox),r=texture2D(tC,vUv+ox),t=texture2D(tC,vUv+oy),b=texture2D(tC,vUv-oy); float ql=iz(vUv-ox),qr=iz(vUv+ox),qt=iz(vUv+oy),qb=iz(vUv-oy);
 float edge=smoothstep(.05,.13,max(abs(ql+qr-2.*q),abs(qt+qb-2.*q))/q), ek=max(max(abs(l.a-c.a),abs(r.a-c.a)),max(abs(t.a-c.a),abs(b.a-c.a))); { float mn=min(c.a,min(min(l.a,r.a),min(t.a,b.a))), mx=max(c.a,max(max(l.a,r.a),max(t.a,b.a))); if(uWat>.5&&ek>.03&&mn>.125&&mx<.48){ vec2 e=o*2.4; vec4 f=vec4(texture2D(tC,vUv-vec2(e.x,0.)).a,texture2D(tC,vUv+vec2(e.x,0.)).a,texture2D(tC,vUv+vec2(0.,e.y)).a,texture2D(tC,vUv-vec2(0.,e.y)).a); mn=min(min(f.x,f.y),min(f.z,f.w)); mx=max(max(f.x,f.y),max(f.z,f.w)); ek*=1.-step(abs(mn-.13),.004)*step(abs(mx-.475),.004); } } edge=max(edge,smoothstep(.035,.09,ek)*.85);      // (no line where water laps on open ground)
 float leaf=step(.95,min(c.a,min(min(l.a,r.a),min(t.a,b.a)))); vec4 aa=abs(vec4(l.a,r.a,t.a,b.a)-.475); float lawn=step(max(max(aa.x,aa.y),max(aa.z,max(aa.w,abs(c.a-.475)))),.004); edge*=mix(1.,.14,leaf)*(1.-lawn);       // (leaves keep their outline, not every overlap; grass on grass has none)
 float zn=1./max(q,max(max(ql,qr),max(qt,qb))); edge*=1.-smoothstep(14.,160.,zn)*.93; if(zn>1500.) edge=0.; edge*=exp(-uMist*max(0.,zn-3.)); vec3 col=c.rgb;
 if(uAO>.5&&z<120.){ float ao=0.,ro=ign(gl_FragCoord.xy+5.588*uFr)*6.283,R=1.1*q; for(int i=0;i<6;i++){ float an=ro+float(i)*2.4; vec2 u=vec2(cos(an),sin(an))*R*sqrt((float(i)+.6)/6.)*vec2(uPx.x/uPx.y,1.); float s=z*(.5*z*(iz(vUv+u)+iz(vUv-u))-1.); ao+=smoothstep(.03,.35,s)*(1.-smoothstep(.5,1.2,s)); } ao=ao/6.*(1.-smoothstep(60.,120.,z)); col*=mix(vec3(1.),vec3(.52,.46,.62),clamp(ao*1.3,0.,.62)*(1.-step(.95,c.a))*(1.-uNight*smoothstep(.55,.95,max(c.r,max(c.g,c.b))))); }
 col=mix(col, col*.22+vec3(.045,.03,.075), edge); col+=texture2D(tB,vUv).rgb*(.5+.5*uNight);
 float L=dot(col,vec3(.3,.59,.11)); col=mix(vec3(L),col,1.08); if(uMono>0.) col=mix(col,vec3(L)*vec3(1.02,1.,.95),uMono*(1.-smoothstep(.10,.28,col.r-max(col.g,col.b)))); col=col/(1.+max(0.,L-.85)*.55); vec2 v=vUv-.5; col*=1.-dot(v,v)*.2; gl_FragColor=vec4(col,1.); }`;
  // each frame is drawn a fraction of a pixel off and blended with the last ones, moved to where the camera now sees them;
  // the past is held inside the colours around the pixel, so nothing smears
  const TAA = `varying vec2 vUv; uniform sampler2D tN,tH; uniform highp sampler2D tD; uniform vec2 uPx; uniform mat4 uInv,uPrev; uniform vec3 uNao,uNaoD; uniform float uKeep;
vec3 yc(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 rg(vec3 c){ float t=c.x-c.z; return vec3(t+c.y,c.x+c.z,t-c.y); }
vec3 hist(vec2 uv){ vec2 p=uv/uPx, c=floor(p-.5)+.5, f=p-c, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w12=w1+w2, a=(c-1.)*uPx, b=(c+w2/w12)*uPx, d=(c+2.)*uPx;
 vec4 s=vec4(texture2D(tH,vec2(b.x,a.y)).rgb,1.)*w12.x*w0.y+vec4(texture2D(tH,vec2(a.x,b.y)).rgb,1.)*w0.x*w12.y+vec4(texture2D(tH,b).rgb,1.)*w12.x*w12.y+vec4(texture2D(tH,vec2(d.x,b.y)).rgb,1.)*w3.x*w12.y+vec4(texture2D(tH,vec2(b.x,d.y)).rgb,1.)*w12.x*w3.y; return max(s.rgb/s.a,0.); }
void main(){ vec3 cur=texture2D(tN,vUv).rgb, m1=vec3(0.), m2=vec3(0.); float z=1.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 u=vUv+vec2(float(i),float(j))*uPx; vec3 s=yc(texture2D(tN,u).rgb); m1+=s; m2+=s*s; z=min(z,texture2D(tD,u).r); }
 m1/=9.; vec3 sd=sqrt(max(m2/9.-m1*m1,0.)); vec4 w=uInv*vec4(vec3(vUv,z)*2.-1.,1.); w/=w.w; if(length(w.xz-uNao.xz)<.75&&w.y>uNao.y+.05&&w.y<uNao.y+2.2) w.xyz-=uNaoD;       // (she moves with the camera)
 vec4 q=uPrev*w; vec2 uv=q.xy/q.w*.5+.5; float k=uKeep; if(q.w<=0.||uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) k=0.;
 vec3 h=yc(hist(uv)), e=sd*1.25+.004, d=h-m1, a=abs(d/e); float t=max(a.x,max(a.y,a.z)); if(t>1.) h=m1+d/t; gl_FragColor=vec4(mix(cur,rg(h),k),1.); }`;

  // ---------- before the first material compiles ----------
  function install() {
    const C = THREE.ShaderChunk;
    C.fog_pars_vertex = FOG_PV; C.fog_vertex = FOG_V;
    C.fog_pars_fragment = FOG_PF; C.fog_fragment = FOG_F;
    C.output_fragment = `#ifdef OPAQUE\n gl_FragColor = vec4(outgoingLight, .2);\n#else\n gl_FragColor = vec4(outgoingLight, diffuseColor.a);\n#endif`;      // (alpha is the ink's face number, not opacity)
    THREE.ShaderLib.toon.fragmentShader = THREE.ShaderLib.lambert.fragmentShader = TOON;
    X.uGlowD = X.uSunD;
    const P = THREE.Material.prototype, compile = function (sh) { if (this.isShaderMaterial) return; Object.assign(sh.uniforms, X); sh.fragmentShader = `#define KIND ${this.userData.paint || 0}\n` + sh.fragmentShader;
      if (this.userData.paint === 7 || this.userData.paint === 16) sh.vertexShader = 'attribute float aAO; varying vec4 vTree; varying vec3 vLoc;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; vLoc = position; vTree = vec4(.5,aAO,1.,0.);
#ifdef USE_INSTANCING
  vTree.x = fract(sin(dot(floor(instanceMatrix[3].xz*2.),vec2(12.9898,78.233)))*43758.5453); vTree.z = length(instanceMatrix[0].xyz);
#endif`); };
    P.onBeforeCompile = compile;
    P.customProgramCacheKey = function () { return this.onBeforeCompile === compile ? 'paint' + (this.userData.paint || 0) : this.onBeforeCompile.toString(); };
  }
  // the same, for materials given their own onBeforeCompile
  // for materials written from scratch (leaves, grass): the shared light, then their own colour, then the air
  const shaded = (head, body) => `#define TOON\n#define USE_FOG\n#define KIND 0\n${THREE.ShaderChunk.fog_pars_fragment}\n${head}\nvoid main(){ ${body}\n${THREE.ShaderChunk.fog_fragment}\n}`;
  const own = (sh, kind = 0) => { Object.assign(sh.uniforms, X); sh.fragmentShader = `#define KIND ${kind}\n` + sh.fragmentShader; };

  // ---------- once the renderer exists ----------
  let R, main, ldr, hA, hB, bA, bB, sh1, sh2, sh3, lc3, skyOn = false, skyWas = false, refl, fs, fsq, oc, bright, blur, post, taa, show, dep, lc, lc2, vw = 0, vh = 0, fresh = true, frame = 0, lvl = 0, probe = {};      // (probe: parts left out on purpose, one at a time, for the speed test to find what each costs)
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, Object.assign({ minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType }, o));
  const depthRT = (s) => { const t = rt(s, s, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture = new THREE.DepthTexture(s, s, THREE.UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; return t; };
  const FV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const pm = (f, u) => new THREE.ShaderMaterial({ vertexShader: FV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
  function init(renderer) {
    R = renderer; const gl = R.getContext(), f = gl.blendFuncSeparate.bind(gl);
    // see-through things blend their colour but leave the ink's face number (alpha) alone
    gl.blendFuncSeparate = (a, b) => f(a, b, gl.ZERO, gl.ONE); gl.blendFunc = (a, b) => f(a, b, gl.ZERO, gl.ONE);
    R.autoClear = false; G.camera.near = 0.25; G.camera.updateProjectionMatrix();
    const SM = U.isTouch ? 2048 : 3072; sh1 = depthRT(SM); sh2 = depthRT(1024); refl = rt(64, 64); bA = rt(4, 4, { depthBuffer: false }); bB = rt(4, 4, { depthBuffer: false });
    X.uSh.value = sh1.depthTexture; X.uSh2.value = sh2.depthTexture; sh3 = depthRT(U.isTouch ? 1024 : 1536); X.uSkyT.value = sh3.depthTexture; X.uSkyM.value.makeScale(0, 0, 0); X.uSkyM.value.elements[12] = 9; X.uTrail.value = new THREE.DataTexture(new Uint8Array(4), 1, 1); X.uTrail.value.needsUpdate = true; lc3 = new THREE.OrthographicCamera(-125, 125, 125, -125, 1, 500); lc3.layers.set(1); lc3.layers.enable(5); lc3.up.set(0, 0, -1); X.uShPx.value = 1 / SM; X.uRef.value = refl.texture;
    fs = new THREE.Scene(); fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); fsq.frustumCulled = false; fs.add(fsq); oc = new THREE.Camera();
    const px = V(new THREE.Vector2());
    bright = pm('varying vec2 vUv; uniform sampler2D t; uniform vec2 p; void main(){ vec3 c=vec3(0.); for(int j=0;j<2;j++)for(int i=0;i<2;i++){ vec3 s=min(texture2D(t,vUv+(vec2(float(i),float(j))-.5)*p).rgb,4.); c+=s*smoothstep(1.05,1.8,max(s.r,max(s.g,s.b))); } gl_FragColor=vec4(c*.25,1.); }', { t: V(null), p: V(new THREE.Vector2()) });
    blur = pm('varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*.2; for(int i=1;i<7;i++){ float f=float(i); float w=exp(-f*f*.07)*.17; c+=w*(texture2D(t,vUv+d*f*1.6).rgb+texture2D(t,vUv-d*f*1.6).rgb); } gl_FragColor=vec4(c*.62,1.); }', { t: V(null), d: V(new THREE.Vector2()) });
    post = pm(POST, { tC: V(null), tD: V(null), tB: V(null), uPx: px, uNear: V(0.3), uFarP: V(9000), uNight: X.uNight, uW: V(1), uFr: V(0), uAO: V(1), uWat: V(0), uMist: V(0), uMono: X.uMono });
    taa = pm(TAA, { tN: V(null), tH: V(null), tD: V(null), uPx: px, uInv: V(new THREE.Matrix4()), uPrev: V(new THREE.Matrix4()), uNao: V(V3()), uNaoD: V(V3()), uKeep: V(0.9) });
    show = pm('varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,vUv).rgb,1.); }', { t: V(null) });
    dep = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\n p=instanceMatrix*p;\n#endif\n gl_Position=projectionMatrix*viewMatrix*modelMatrix*p; }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
    lc = new THREE.OrthographicCamera(-125, 125, 125, -125, 1, 900); lc.layers.set(1); lc2 = new THREE.OrthographicCamera(-22, 22, 22, -22, 1, 160); lc2.layers.set(2);
    G.outlineMat.visible = false; G.lineMat.visible = false;
  }
  // which material gets which pattern; the water; who casts a shadow
  let W = null; const waters = [];
  function materials(M) { if (M.house) M.house.map.repeat.set(1, 1);      // (its map only carries the wall's coordinates)
    for (const k in KIND) if (M[k]) M[k].userData.paint = KIND[k]; }
  function water(m) { m.userData.paint = KIND.water; m.map = null; m.transparent = false; m.depthWrite = true; m.opacity = 1; m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 4; return m; }      // (set back as far as the ground is: otherwise the water crept a metre up the beach, more the lower you looked)
  function world(world) {
    W = world; const t0 = performance.now(); Leaves.grass(W); console.log(`grass: ${Math.round(performance.now() - t0)} ms`); const cells = new Set(), M = W.mats, still = new Set([M.ground, M.far, M.house, M.office, M.stone]), no = new Set([M.hills]);
    for (const g of W.cells.values()) g.traverse(o => cells.add(o));
    G.scene.traverse(o => { if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m.blending === THREE.AdditiveBlending && !m.isShaderMaterial) { m.fog = true; m.defines = Object.assign(m.defines || {}, { GLOWS: 1 }); m.needsUpdate = true; }      // (light adds itself only: the haze added on top made the lighthouse beam a solid slab)
      if (m.userData.paint === KIND.water || o.userData.nomirror) waters.push(o);
      if (!(m.isMeshToonMaterial || m.isMeshLambertMaterial) || m.transparent || no.has(m)) return;
      const st = cells.has(o) || still.has(m); if (m !== M.wire) o.layers.enable(st ? 1 : 2);      // (a cable is thinner than the shadow map's grain: its shadow was a row of dots)
      if (!st && !m.userData.paint && !Object.values(M).includes(m)) m.userData.paint = KIND.mover; });      // (snow doesn't settle on what moves)
    Trees.build(W.group);
  }
  function dome(d, uniforms) { d.material.fragmentShader = SKY; d.renderOrder = 50; d.material.vertexShader = d.material.vertexShader.replace('vec4(position,1.0);', 'vec4(position,1.0); gl_Position.z = gl_Position.w*.999999;');      // (drawn last of the solid things, as far off as can be: only where there is sky to see)
    Object.assign(d.material.uniforms, { uShadeC: X.uShadeC, uGold: X.uGold, uGlowK: X.uGlowK, uOver: X.uOver, uMist: X.uMist, uBow: X.uBow, uFlash: X.uFlash, uAurora: X.uAurora, uFogC: X.uFogC, uStars: X.uStars, uCamY: { get value() { return X.uCam.value.y; } } }); d.material.needsUpdate = true; X.uTop = d.material.uniforms.uTop; X.uHor = d.material.uniforms.uHor; }

  // ---------- light, from the sky's clock ----------
  // sun height → sunlight, shade. How much the two differ is uSunK: it falls to 0 exactly as the sun's disc sinks behind the
  // mountains (sky.js works out where their ridge is), then nothing has a side for a golden, then violet quarter, until the
  // moon slowly picks one again
  const KEY = [[-0.40, [0.44, 0.52, 0.84], [0.30, 0.34, 0.58]], [-0.24, [0.46, 0.46, 0.70], [0.34, 0.35, 0.58]], [-0.12, [0.60, 0.52, 0.68], [0.49, 0.44, 0.62]], [0, [0.94, 0.70, 0.65], [0.73, 0.57, 0.64]], [0.1, [1.22, 0.88, 0.63], [0.79, 0.65, 0.72]], [0.24, [1.28, 0.97, 0.68], [0.72, 0.62, 0.75]], [0.6, [1.12, 1.05, 0.94], [0.66, 0.69, 0.83]]];
  const shade0 = new THREE.Color(), WARM = new THREE.Color(0.98, 0.90, 0.76); let inK = 0;       // (inK: how far underground you are, where the ceiling lights are the sun)
  function sky(S, h, amb, lm, fog, ridge) {
    const wc = 1 - Math.min(1, WX.S.cloud * 1.05);      // (behind the clouds the sun picks no side)
    let i = 0; while (i < KEY.length - 2 && h > KEY[i + 1][0]) i++; const p = KEY[i], q = KEY[i + 1], k = U.clamp((h - p[0]) / (q[0] - p[0]), 0, 1), g = 1 + (lm - 1) * 0.3;
    const ch = [amb.r, amb.g, amb.b].map(v => (1 + (v - 1) * 0.6) * g);
    X.uSunC.value.setRGB(...p[1].map((v, j) => U.lerp(v, q[1][j], k) * ch[j])); X.uShadeC.value.setRGB(...p[2].map((v, j) => U.lerp(v, q[2][j], k) * ch[j]));
    { const s = X.uSunC.value, d = X.uShadeC.value, k = h > -0.15 ? U.smooth(ridge) : U.smooth(U.clamp((-0.2 - h) / 0.2, 0, 1)) * wc, lift = (1 - wc) * (1 - S.night) * 0.1; for (const c of ['r', 'g', 'b']) { const m = U.lerp(d[c], s[c], 0.28); s[c] = U.lerp(m * 1.03, s[c], k); d[c] = U.lerp(m, d[c], k); const g = (s.r + s.g + s.b) / 3; s[c] = U.lerp(s[c], g, (1 - wc) * 0.45) + lift * 0.5; } }
    shade0.copy(X.uShadeC.value);
    X.uSunD.value.copy(G.sun.position).normalize(); if (X.uSunD.value.y < 0.07) { X.uSunD.value.y = 0.07; X.uSunD.value.normalize(); }
    // (the sun hands over to the moon at -0.15: every trace of direction is gone by then)
    X.uSunK.value = wc * (h > -0.15 ? U.smooth(ridge) : U.smooth(U.clamp((-0.2 - h) / 0.2, 0, 1))); X.uGlowK.value = wc * (h > -0.15 ? U.smooth(U.clamp((h + 0.14) / 0.12, 0, 1)) : U.smooth(U.clamp((-0.16 - h) / 0.16, 0, 1)));
    X.uNight.value = S.night; X.uGold.value = U.clamp(1 - Math.abs(h - 0.14) / 0.3, 0, 1);
    X.uFogC.value.copy(fog).lerp(X.uHor.value, 0.4); X.uGlowC.value.copy(X.uHor.value).lerp(X.uSunC.value, 0.45);
    // lamps and lit things shine past white, so they glow
    const M = G.cityMats; M.lamp.color.multiplyScalar(1 + Math.max(S.night, inK) * 1.1); if (M.glow) M.glow.color.setScalar(1 + S.night * 0.7); if (M.pool) M.pool.opacity *= 0.45;
  }

  // ---------- a frame ----------
  const pass = (m, t) => { fsq.material = m; R.setRenderTarget(t); R.render(fs, oc); };
  const HAL = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - 0.5; };
  const P0 = new THREE.Matrix4(), prevVP = new THREE.Matrix4(), prevNao = V3(), nao = V3(), FLIP = new THREE.Matrix4(), refC = new THREE.PerspectiveCamera(), _mt = new THREE.Matrix4(), at = V3(1e9, 0, 0), sunAt = V3(), _v = V3(), _t = V3(); refC.matrixAutoUpdate = false;
  function size() {
    const v = R.getDrawingBufferSize(new THREE.Vector2()); if (v.x === vw && v.y === vh) return; vw = v.x; vh = v.y;
    for (const t of [main, ldr, hA, hB]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); }
    main = rt(vw, vh, { samples: probe.edges === 0 ? 0 : 4 }); main.depthTexture = new THREE.DepthTexture(vw, vh, THREE.UnsignedIntType); [ldr, hA, hB] = [0, 0, 0].map(() => rt(vw, vh, { depthBuffer: false })); fresh = true;
    bA.setSize(Math.ceil(vw / 4), Math.ceil(vh / 4)); bB.setSize(bA.width, bA.height); const d = U.isTouch ? 3 : 2; refl.setSize(Math.ceil(vw / d), Math.ceil(vh / d));
    post.uniforms.uPx.value.set(1 / vw, 1 / vh); post.uniforms.uW.value = Math.max(1, Math.min(vw, vh) / 720); X.uRes.value.set(vw, vh);
  }
  // the mirrored picture stops at the water: its near plane is laid along the surface (Lengyel's oblique frustum). It used to
  // be a `discard` in every material, and a phone's graphics chip, which sorts out what hides what before it paints, can't
  // do that for a material that may still throw a pixel away: it painted everything behind everything, all the time
  const _pl = new THREE.Vector4();
  function waterline(c, y) {
    _pl.set(0, 1, 0, -y).applyMatrix4(_mt.copy(c.matrixWorld).transpose()); const e = c.projectionMatrix.elements, sx = Math.sign(_pl.x), sy = Math.sign(_pl.y); if (_pl.w >= -0.01) return;
    const k = 2 / (_pl.x * (sx + e[8]) / e[0] + _pl.y * (sy + e[9]) / e[5] - _pl.z + _pl.w * (1 + e[10]) / e[14]); if (!(k > 0) || !isFinite(k)) return;
    e[2] = _pl.x * k; e[6] = _pl.y * k; e[10] = _pl.z * k + 1; e[14] = _pl.w * k; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }
  const project = (c, M) => M.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  // the nearest lamps, faded in and out as the choice changes
  function lamps(p) {
    const L = []; for (const l of W.lamps) { const R = l.reach || 0, d = R ? Math.max(0, Math.hypot(l[0] - p.x, l[2] - p.z, l[1] - p.y) - R * 0.55) : Math.hypot(l[0] - p.x, l[2] - p.z, (l[1] - p.y) * 2); if (d < 90) L.push([d, l]); } L.sort((a, b) => a[0] - b[0]);
    const lim = L.length > 8 ? L[8][0] : 90; for (let i = 0; i < 8; i++) { const q = X.uLamps.value[i]; if (L[i]) { const l = L[i][1]; q.set(l[0], l[1], l[2], (l.reach || 15) * U.clamp((lim - L[i][0]) / (l.reach ? 18 : 10), 0.001, 1));      // (reach: a floodlight's, on its mast)
      if (lampRow[i] !== l) { lampRow[i] = l; lampO.image.data.set(occluders(l), i * NA * 4); lampO.needsUpdate = true; } } else q.set(0, -999, 0, 1); }
  }
  // what stands in a lamp's way, direction by direction: [how far, how high] of the first thing at least as tall as the lamp,
  // then of the lower one that throws the longest shadow. Worked out once per lamp, when you first come near it
  const NA = 128, FAR = 1e4, OPEN = new Float32Array(NA * 4).map((_, i) => i % 2 ? -FAR : FAR), lampRow = [], lampO = new THREE.DataTexture(new Float32Array(NA * 8 * 4), NA, 8, THREE.RGBAFormat, THREE.FloatType); X.uLampO.value = lampO; for (let i = 0; i < 8; i++) lampO.image.data.set(OPEN, i * NA * 4); lampO.needsUpdate = true;
  function occluders(l) {
    if (l.occ) return l.occ; const W = Game.W; if (l.lx !== undefined || l[1] < -100 || !W.near) return OPEN; const [x, y, z] = l, R = l.reach ? 62 : 46, O = new Float32Array(OPEN), yg = Math.min(y - 0.5, Math.max(terrainAt(x, z), ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => W.groundAt(x + a, z + b, y - 1.8).y).sort((a, b) => a - b).slice(0, 3))), reach = new Float32Array(NA);
    for (const b of W.near(x - R, z - R, x + R, z + R, [])) {
      if (b.dyn || b.nocam || b.hazard || b.tag === 'edge' || b.y1 < yg + 0.7 || b.y0 > yg + 1.6 || b.y0 > y - 0.6 || Math.max(b.x1 - b.x0, b.z1 - b.z0) < 0.7 || Math.min(b.x1 - b.x0, b.z1 - b.z0) < 0.12) continue;
      if (x > b.x0 - 0.35 && x < b.x1 + 0.35 && z > b.z0 - 0.35 && z < b.z1 + 0.35) continue;      // (its own post, or the wall it hangs on)
      const am = Math.atan2((b.z0 + b.z1) / 2 - z, (b.x0 + b.x1) / 2 - x); let lo = 0, hi = 0; for (const [X, Z] of [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]]) { const d = U.wrapAng(Math.atan2(Z - z, X - x) - am); lo = Math.min(lo, d); hi = Math.max(hi, d); }
      const st = Math.PI * 2 / NA, k0 = Math.ceil((am + lo + Math.PI) / st - 0.5), k1 = Math.floor((am + hi + Math.PI) / st - 0.5), tall = b.y1 >= y - 0.15;
      for (let k = k0; k <= k1; k++) { const a = (k + 0.5) * st - Math.PI, c = Math.cos(a), s = Math.sin(a), tx0 = c ? (b.x0 - x) / c : -1e9, tx1 = c ? (b.x1 - x) / c : 1e9, tz0 = s ? (b.z0 - z) / s : -1e9, tz1 = s ? (b.z1 - z) / s : 1e9, t0 = Math.max(Math.min(tx0, tx1), Math.min(tz0, tz1)), t1 = Math.min(Math.max(tx0, tx1), Math.max(tz0, tz1)); if (t0 > t1 || t0 < 0.1) continue; const i = ((k % NA) + NA) % NA;
        if (tall) { if (t0 < O[i * 4]) { O[i * 4] = t0; O[i * 4 + 1] = b.y1; } } else { const e = t1 * (y - yg) / (y - b.y1); if (e > reach[i]) { reach[i] = e; O[i * 4 + 2] = t0; O[i * 4 + 3] = b.y1; } } }
    }
    return l.occ = O;
  }
  // (the same question asked from the script: does lamp l reach this point?)
  function lampSees(l, X1, Y1, Z1) { const O = occluders(l), dx = X1 - l[0], dz = Z1 - l[2], D = Math.hypot(dx, dz); if (D < 0.6) return true; const i = Math.floor((Math.atan2(dz, dx) / (Math.PI * 2) + 0.5) * NA) % NA * 4, h = (d) => l[1] + (Y1 - l[1]) * d / D; return !((D > O[i] + 0.25 && h(O[i]) < O[i + 1] - 0.05) || (D > O[i + 2] + 0.25 && h(O[i + 2]) < O[i + 3] - 0.05)); }
  // the water level mirrored at this spot (null: none near enough to matter)
  function waterNear(p) {
    const C = PLAN.canal; if (pathDist(C.path, p.x, p.z, 90).d < 85) return C.waterY + 0.03;
    if (W.pond && Math.hypot(p.x - W.pond.x, p.z - W.pond.z) < W.pond.r + 70) return W.pond.y;
    if (p.z > shoreZ(p.x) - 260) return 0;
    return null;
  }
  let lampT = 0;
  // ---------- people, cars, boats, birds: only those this camera can see ----------
  // They are packed into instanced meshes, which three.js draws whole or not at all: hundreds of people behind your back, drawn
  // again for their shadows and again in the water. So before each view the ones inside it are copied to the front of a buffer of
  // that view's own, and only these are drawn; the meshes themselves stay as their makers left them.
  const Herd = (() => {
    let L = [], n = 0; const seen = new Uint16Array(65536), fr = new THREE.Frustum(), pm = new THREE.Matrix4(), I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], st = { all: 0, drawn: 0 };
    const fits = (o) => o.isInstancedMesh && !o.frustumCulled && o.userData.layer === undefined && o.instanceMatrix.count > 1 && o.geometry.attributes.position && !Object.values(o.geometry.attributes).some(a => a.isInstancedBufferAttribute) && !o.material.isShaderMaterial;
    const list = (scene) => { L = []; scene.traverse(o => { if (!fits(o)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); o._cut = o._cut || { v: [] }; o._cut.r = g.boundingSphere.radius + g.boundingSphere.center.length() + 0.4; L.push(o); }); };
    const attr = (a, k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(a.count * k), k); b.setUsage(THREE.DynamicDrawUsage); return b; };
    function cut(cam, slot, reach = 0) {      // (reach: nobody further off than this)
      cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const P = fr.planes; st.all = st.drawn = 0;
      for (const o of L) {
        const c = o._cut, N = Math.min(o.count, o.instanceMatrix.count); c.on = false; if (!N || !o.visible) continue; const w = o.matrixWorld.elements; let id = true; for (let i = 0; i < 16; i++) if (Math.abs(w[i] - I[i]) > 1e-6) { id = false; break; } if (!id) continue;
        const q = c.v[slot] = c.v[slot] || {}, S = o.instanceMatrix, C = o.instanceColor, A = S.array; let k = 0;
        for (let i = 0; i < N; i++) {
          const j = i * 16, x = A[j + 12], y = A[j + 13], z = A[j + 14], r = c.r * Math.sqrt(Math.max(A[j] * A[j] + A[j + 1] * A[j + 1] + A[j + 2] * A[j + 2], A[j + 4] * A[j + 4] + A[j + 5] * A[j + 5] + A[j + 6] * A[j + 6], A[j + 8] * A[j + 8] + A[j + 9] * A[j + 9] + A[j + 10] * A[j + 10])); let inside = r > 0.4001 * 1e-6; if (reach && inside) { const u = x - X.uCam.value.x, v = z - X.uCam.value.z; inside = u * u + v * v < reach * reach; }
          for (let p = 0; inside && p < 6; p++) { const h = P[p], a = h.normal; if (a.x * x + a.y * y + a.z * z + h.constant < -r) inside = false; } if (inside) seen[k++] = i;
        }
        // (a buffer just big enough, doubled when it isn't: always sent whole, which the chip takes without waiting for the last picture)
        const cap = q.m ? q.m.count : 0; if (k > cap || !q.m) { const n = { count: Math.max(8, 1 << Math.ceil(Math.log2(Math.max(1, k)))) }; q.m = attr(n, 16); q.c = null; } if (C && !q.c) q.c = attr(q.m, 3);
        { const B = q.m.array, D = C && C.array, E = C && q.c.array; for (let n = 0; n < k; n++) { const i = seen[n], j = i * 16, t = n * 16; for (let e = 0; e < 16; e++) B[t + e] = A[j + e]; if (D) { E[n * 3] = D[i * 3]; E[n * 3 + 1] = D[i * 3 + 1]; E[n * 3 + 2] = D[i * 3 + 2]; } } }
        if (k) { q.m.needsUpdate = true; if (C) q.c.needsUpdate = true; }
        c.S = S; c.C = C; c.N = o.count; c.on = true; o.instanceMatrix = q.m; if (C) o.instanceColor = q.c; o.count = k; st.all += N; st.drawn += k;
      }
    }
    const back = () => { for (const o of L) { const c = o._cut; if (!c.on) continue; o.instanceMatrix = c.S; o.instanceColor = c.C; o.count = c.N; c.on = false; } };
    // (three.js sends what is new to the chip first and clears after that: cleared before, the chip had begun on the picture, had to put
    // it aside for each delivery and take it up again)
    return { on: true, st, draw(scene, cam, slot, reach) { R.autoClear = true; try { if (!Herd.on) return R.render(scene, cam); if (n++ % 240 === 0) list(scene); cut(cam, slot, reach); R.render(scene, cam); } finally { back(); R.autoClear = false; } } };
  })();
  function render(scene, cam, o = {}) {
    size(); const T = taa.uniforms, wide = !!cam.isOrthographicCamera; frame++; if (typeof Inside !== 'undefined' && Inside.now && Inside.now.cull) Inside.now.cull(cam, wide || o.still);
    if (wide) { X.uCam.value.setFromMatrixPosition(cam.matrixWorld); Trees.view(cam, true); R.setRenderTarget(null); R.clear(); R.render(scene, cam); return; }
    scene.updateMatrixWorld(); cam.updateMatrixWorld(); const mwa = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false;
    if (Game.rig) nao.copy(Game.rig.root.position); const focus = o.still || Game.state !== 'play' ? _t.set(0, 0, -45).applyMatrix4(cam.matrixWorld) : nao;
    if (--lampT <= 0 || o.still) { lampT = 12; if (X.uLampK.value > 0.02) lamps(focus); }
    inK = o.still ? 0 : U.damp(inK, Game.cam && (Game.cam.indoor || W.inside) && Game.state === 'play' ? 1 : 0, 3, 0.016); X.uShadeC.value.copy(shade0).lerp(WARM, inK * 0.8);
    X.uLampK.value = U.damp(X.uLampK.value, Math.max(X.uNight.value, inK * 0.6), 3, 0.016); if (o.still) X.uLampK.value = X.uNight.value;
    X.uCam.value.setFromMatrixPosition(cam.matrixWorld); cam.layers.enable(3); Trees.view(cam); Leaves.update(cam, nao, lvl, inK > 0.9);
    // still things: only when you've moved on, or the sun has (it is slow)
    const sd = X.uSunD.value, high = Game.state === 'title' && !o.still;
    if (skyOn && !skyWas) at.x = 1e9; skyWas = skyOn;
    if (o.first || Math.hypot(at.x - focus.x, at.z - focus.z) > 24 || sunAt.distanceTo(sd) > (lvl > 1 ? 0.008 : 0.004) || (frame % 240 === 0 && !o.still)) {
      at.copy(focus); sunAt.copy(sd); const s = high ? 420 : 125; if (lc.right !== s) { lc.left = lc.bottom = -s; lc.right = lc.top = s; lc.updateProjectionMatrix(); }
      _v.copy(at); _v.y = terrainAt(at.x, at.z); lc.position.copy(_v).addScaledVector(sd, 450); lc.lookAt(_v); lc.updateMatrixWorld(); Trees.cast(lc); scene.overrideMaterial = dep; R.setRenderTarget(sh1); R.clear(); R.render(scene, lc); scene.overrideMaterial = null; project(lc, X.uShM);
      if (skyOn) { lc3.position.set(at.x, _v.y + 220, at.z); lc3.lookAt(at.x, _v.y, at.z); lc3.updateMatrixWorld(); Trees.cast(lc3, true); scene.overrideMaterial = dep; R.setRenderTarget(sh3); R.clear(); R.render(scene, lc3); scene.overrideMaterial = null; project(lc3, X.uSkyM); }      // (what lies under what, for rain and snow)
    }
    if (probe.movers !== 0) { lc2.position.copy(focus).addScaledVector(sd, 70); lc2.lookAt(focus); lc2.updateMatrixWorld(); scene.overrideMaterial = dep; R.setRenderTarget(sh2); Herd.draw(scene, lc2, 1); scene.overrideMaterial = null; project(lc2, X.uSh2M); }
    P0.copy(cam.projectionMatrix); const j = frame % 8 + 1; cam.projectionMatrix.elements[8] += HAL(j, 2) * 2 / vw; cam.projectionMatrix.elements[9] += HAL(j, 3) * 2 / vh; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    // water: the city seen from under it
    const wy = high ? null : waterNear(X.uCam.value), under = wy !== null && X.uCam.value.y < wy; X.uRefY.value = wy === null || under ? -999 : wy;
    if (wy !== null && !under && (lvl < 1 || frame % 2 || fresh)) {
      FLIP.set(1, 0, 0, 0, 0, -1, 0, 2 * wy, 0, 0, 1, 0, 0, 0, 0, 1); refC.projectionMatrix.copy(cam.projectionMatrix); refC.projectionMatrixInverse.copy(cam.projectionMatrixInverse); refC.matrix.multiplyMatrices(FLIP, cam.matrixWorld); refC.updateMatrixWorld(true);
      for (const w of waters) w.visible = false; waterline(refC, wy + 0.02); const gl = R.getContext(), ff = gl.frontFace; gl.frontFace = (d) => ff.call(gl, d === gl.CW ? gl.CCW : gl.CW); R.state.reset(); R.setRenderTarget(refl); W.mirrored(true); Herd.draw(scene, refC, 2, 70); W.mirrored(false); delete gl.frontFace; R.state.reset(); for (const w of waters) w.visible = true;
    }
    R.setRenderTarget(main); if (probe.city === 0) R.clear(); if (probe.paint === 0) scene.overrideMaterial = dep; if (probe.city !== 0) Herd.draw(scene, cam, 0); scene.overrideMaterial = null; scene.matrixWorldAutoUpdate = mwa;
    if (probe.ink === 0) ; else { bright.uniforms.t.value = main.texture; bright.uniforms.p.value.set(2 / vw, 2 / vh); pass(bright, bA); blur.uniforms.t.value = bA.texture; blur.uniforms.d.value.set(1 / bA.width, 0); pass(blur, bB); blur.uniforms.t.value = bB.texture; blur.uniforms.d.value.set(0, 1 / bA.height); pass(blur, bA);
    const u = post.uniforms; u.tC.value = main.texture; u.tD.value = main.depthTexture; u.tB.value = bA.texture; u.uNear.value = cam.near; u.uFarP.value = cam.far; u.uFr.value = frame % 8; u.uAO.value = lvl > 1 ? 0 : 1; u.uWat.value = waterNear(X.uCam.value) === null ? 0 : 1; u.uMist.value = X.uMist.value * Math.exp(-Math.max(0, X.uCam.value.y) / 17); pass(post, ldr); }
    cam.projectionMatrix.copy(P0); cam.projectionMatrixInverse.copy(P0).invert(); T.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    T.tN.value = ldr.texture; T.tH.value = hA.texture; T.tD.value = main.depthTexture; T.uPrev.value.copy(prevVP); T.uNao.value.copy(nao); T.uNaoD.value.copy(nao).sub(prevNao); T.uKeep.value = fresh || o.first ? 0 : 0.9; if (probe.blend !== 0) { pass(taa, hB); [hA, hB] = [hB, hA]; } fresh = false;
    prevVP.multiplyMatrices(P0, cam.matrixWorldInverse); prevNao.copy(nao);
    show.uniforms.t.value = probe.blend === 0 ? (probe.ink === 0 ? main : ldr).texture : hA.texture; pass(show, null);
    EV.draw(R, cam, main); WX.draw(R, cam, main.depthTexture);
  }
  // a finished still picture (tests, debug views): several frames from one place
  function still(scene, cam) { for (let i = 0; i < 9; i++) render(scene, cam, { still: true, first: i === 0 }); fresh = true; at.x = 1e9; }
  function set(name) { try { localStorage.setItem('downtone_look', name); } catch (e) {} location.reload(); }
  return { Herd, shaded, get on() { return on; }, set skyOn(v) { skyOn = v; }, install, init, own, materials, water, world, dome, sky, render, still, set, X, lampSees, set level(v) { lvl = v; }, set probe(p) { probe = p || {}; vw = 0; } };
})();
if (Paint.on) Paint.install();
