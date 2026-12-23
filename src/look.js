// ============================================================
//  LOOK — how Offbeat is drawn (Offbeat only: Downtone has its own, paint.js).
//  · A city that has been told to stay calm is pale. Every relay you switch on
//    lets the colour back in, and it spreads outwards from where you stand.
//    Rails, characters and anything you can use never lose theirs.
//  · One sun with real cast shadows; lamps, shops and neon throw pools of light
//    on whatever is under them (one map per world, seen from above); things sit
//    in their own soft contact shade.
//  · House fronts with real storeys, painted skies, moving water, glow.
//  Everything goes through three's own toon and basic shaders: the fog chunk is
//  the last thing they run, so that is where the light and the colour are added.
// ============================================================
const Look = (() => {
  const V = (value) => ({ value });
  const X = {
    lkWake: V(Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, -1))),   // where colour is back: centre, radius
    lkFront: V(Array.from({ length: 6 }, () => 0)),                               // how bright each spreading edge is
    lkCalm: V(new THREE.Vector4(0.9, 0.92, 0.95, 0)),                             // the calm tint, and how calm
    lkCalm2: V(new THREE.Vector2(0.3, 0.3)),                                       // how much hue survives, how much tint goes on
    lkPool: V(null), lkPoolR: V(new THREE.Vector4(0, 0, 1, 1)), lkPoolY: V(new THREE.Vector4(6, 14, 0, 1)),   // light from above; heights it reaches; ground; strength
    lkAO: V(0.5), lkShade: V(new THREE.Color(0.42, 0.34, 0.62)),
    lkSunD: V(V3(0, 1, 0)), lkSunF: V(new THREE.Color(1, 0.9, 0.7)), lkSunK: V(0.5), lkRim: V(new THREE.Color(1, 0.95, 0.85)),
    lkCam: V(V3()), lkT: V(0), lkBeat: V(0), lkHor: V(new THREE.Color(0.8, 0.9, 1)), lkWet: V(0)
  };
  let quality = 2;              // 2 all of it · 1 no glow, smaller shadows · 0 plain
  try { const q = localStorage.getItem('offbeat.look'); if (q !== null && q !== '') quality = +q; } catch (e) {}

  // ---------- shaders ----------
  function install() {
    const C = THREE.ShaderChunk;
    C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vW;\n#endif';
    C.fog_vertex = `#ifdef USE_FOG
 vFogDepth = - mvPosition.z;
 vec4 lkW = vec4( transformed, 1.0 );
 #ifdef USE_INSTANCING
  lkW = instanceMatrix * lkW;
 #endif
 vW = ( modelMatrix * lkW ).xyz;
#endif`;
    C.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; varying float vFogDepth; varying vec3 vW;
 #ifdef FOG_EXP2
  uniform float fogDensity;
 #else
  uniform float fogNear; uniform float fogFar;
 #endif
 uniform vec4 lkWake[6]; uniform float lkFront[6]; uniform vec4 lkCalm, lkPoolR, lkPoolY; uniform vec2 lkCalm2; uniform sampler2D lkPool;
 uniform float lkAO, lkSunK, lkT, lkBeat, lkWet; uniform vec3 lkShade, lkSunD, lkSunF, lkRim, lkCam, lkHor;
 float lkH(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
 float lkN2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(lkH(i),lkH(i+vec2(1,0)),f.x),mix(lkH(i+vec2(0,1)),lkH(i+vec2(1,1)),f.x),f.y); }
 vec4 lkMap(vec2 w){ vec2 u = (w - lkPoolR.xy)*lkPoolR.zw; return (u.x<0.||u.y<0.||u.x>1.||u.y>1.) ? vec4(0.,0.,0.,0.) : texture2D(lkPool, u); }
#endif`;
    C.fog_fragment = `#ifdef USE_FOG
 vec3 lkC = gl_FragColor.rgb; float lkGlow = gl_FragColor.a;
 vec3 lkV = normalize(vW - lkCam);
 #ifdef TOON
  vec3 lkN = inverseTransformDirection(normal, viewMatrix); float lkUp = lkN.y;
  vec4 lkP = lkMap(vW.xz + lkN.xz*.7);
  float lkLow = 1. - smoothstep(lkPoolY.x, lkPoolY.y, vW.y);
  #ifndef POP
   // contact shade: round the foot of whatever stands on the ground, and up the first metres of a wall
   float lkFoot = max(smoothstep(.55,.9,lkUp), (1.-smoothstep(.0,1.9,vW.y-lkPoolY.z))*step(abs(lkUp),.4)*.7);
   lkC *= mix(vec3(1.), lkShade, lkP.a*lkFoot*lkAO);
  #endif
  // pools of light, in steps like the rest of the shading
  vec3 lkL = lkP.rgb*lkPoolY.w*lkLow*mix((.55-.45*smoothstep(1.5,8.,vW.y-lkPoolY.z)), 1., clamp(lkUp,0.,1.)); { float m = max(lkL.r,max(lkL.g,lkL.b)); lkL *= mix(1., floor(m*4.+.5)/4./max(m,.001), .45); }
  lkC += diffuseColor.rgb*lkL;
  #ifdef POP
   float lkR = 1. - max(0., dot(normal, normalize(vViewPosition))); lkC += lkRim*smoothstep(.62,.72,lkR)*(.45+.55*max(0.,dot(lkN,lkSunD)))*.38;
  #endif
  #ifdef WETTISH
   // wet ground: the lights stand in it, broken up and drawn towards you
   if (lkWet > 0. && lkUp > .7) { vec2 sd = normalize(lkV.xz+1e-5); vec3 rf = vec3(0.); for (int i=0;i<4;i++){ float k = float(i); rf += lkMap(vW.xz + sd*(2.+k*3.4) + (lkN2(vW.xz*2.4+k*7.)-.5)*1.6).rgb; }
    float pud = smoothstep(.46,.60,lkN2(vW.xz*.21)*.62+lkN2(vW.xz*.77)*.38), fr = pow(1.-abs(lkV.y),2.);
    lkC += rf*.25*lkWet*lkPoolY.w*(.25+.75*pud)*(.35+.9*fr); lkC = mix(lkC, lkHor*.7, pud*fr*.34*lkWet); }
  #endif
  #ifdef GRASS
   { float g = lkN2(vW.xz*.055)*.6+lkN2(vW.xz*.19+7.)*.4; lkC *= mix(vec3(.90,.97,.88), vec3(1.07,1.03,.92), smoothstep(.44,.47,g)); float d = lkN2(vW.xz*3.1)*lkN2(vW.xz*1.3+3.); lkC *= 1.-.14*step(.46,d)*(1.-smoothstep(18.,60.,vFogDepth)); }
  #endif
  #ifdef SLABS
   { vec2 q = vW.xz/2.; q.x += .5*mod(floor(q.y),2.); float k = lkH(floor(q)); lkC *= 1.-.10*step(.72,k)-.05*step(k,.22); }
  #endif
  #ifdef OPAQUE
   lkGlow = clamp(max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b))*.9, 0., 1.);
  #endif
 #endif
 #ifdef INK
  lkGlow = 0.;
 #endif
 #ifdef WATER
  { vec2 q = vW.xz*.52; vec4 m = lkMap(vW.xz);
   vec2 w = q + vec2(sin(q.y*1.3+lkT*.5), cos(q.x*1.1-lkT*.42))*.55; float a = abs(sin(w.x*2.2+sin(w.y*1.7+lkT*.35)*1.2)), b = abs(sin(w.y*2.4-sin(w.x*1.9-lkT*.3)*1.2));
   float net = 1.-smoothstep(.02,.09,min(a,b)); float far = 1.-smoothstep(30.,110.,vFogDepth);
   float fr = pow(1.-abs(lkV.y), 3.);
   lkC = mix(lkC*.92, lkHor, fr*.55+.06); lkC += (vec3(.12)+lkHor*.42)*net*far*(.34+.26*lkBeat);
   lkC = mix(lkC, vec3(1.)*max(.35,lkHor.b), smoothstep(.34,.52,m.a+.10*sin(lkT*1.4+q.x*3.))*.75);
   vec2 sd = normalize(lkV.xz+1e-5); vec3 rf = vec3(0.); for (int i=0;i<4;i++) rf += lkMap(vW.xz + sd*(3.+float(i)*4.) + (vec2(a,b)-.5)*3.).rgb; lkC += rf*.25*lkPoolY.w*(.4+fr);
   lkGlow = net*.25; gl_FragColor.a = mix(gl_FragColor.a, 1., fr*.7); }
 #endif
 // the calm, and the colour coming back
 #ifndef POP
  if (lkCalm.a > 0.) { float wk = 0., ed = 0.; float wob = sin(vW.x*.31+vW.z*.17)*1.3 + sin(vW.z*.53-vW.y*.4)*.9;
   for (int i=0;i<6;i++) { float R = lkWake[i].w; if (R <= 0.) continue; vec3 d = vW - lkWake[i].xyz; d.y *= .55; float r = length(d) + wob; wk = max(wk, 1.-smoothstep(R*.90-1.5, R, r)); float e = (r-R)/1.6; ed += lkFront[i]*exp(-e*e); }
   float L = dot(lkC, vec3(.30,.59,.11)); vec3 cm = mix(vec3(L), lkC, lkCalm2.x); cm = mix(cm, lkCalm.rgb*(.36+.60*L), lkCalm2.y);
   lkC = mix(mix(lkC, cm, lkCalm.a), lkC, wk); lkC += vec3(1.,.82,.45)*ed; lkGlow = max(lkGlow, min(1.,ed)); }
 #endif
 #ifdef FOG_EXP2
  float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
 #else
  float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
 #endif
 vec3 lkF = mix(fogColor, lkSunF, pow(max(0.,dot(lkV, lkSunD)), 5.)*lkSunK);
 lkC = mix(lkC, lkF, fogFactor);
 #ifdef OPAQUE
  gl_FragColor = vec4(lkC, lkGlow*(1.-fogFactor));
 #else
  gl_FragColor.rgb = lkC;
 #endif
#endif`;
    // house fronts: the sheet's alpha says how much of the wall's own colour goes on (none on glass and frames)
    C.color_fragment = `#ifdef FACADE
 diffuseColor.rgb *= mix(vec3(1.), vColor, clamp((diffuseColor.a-.5)*2.,0.,1.)); diffuseColor.a = 1.;
#else
${C.color_fragment}
#endif`;
    THREE.Material.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, X); };
    THREE.Material.prototype.customProgramCacheKey = function () { return 'look'; };
  }
  install();

  // ---------- materials that keep their colour in the calm ----------
  let popping = false;
  const _toon = toon;
  toon = function (color, opts = {}) {
    if (!popping) return _toon(color, opts);
    const { noCache, ...rest } = opts || {}, key = 'pop' + color + JSON.stringify(rest);
    if (!noCache && G.toonCache[key]) return G.toonCache[key];
    const m = _toon(color, Object.assign({ noCache: true }, rest)); m.defines = Object.assign({}, m.defines, { POP: '' });
    if (!noCache) G.toonCache[key] = m; return m;
  };
  let popInk = null; const pop = (fn) => { const k = popping, ink = G.outlineMat; popping = true; popInk ||= Object.assign(ink.clone(), { defines: { INK: '', POP: '' } }); G.outlineMat = popInk; try { return fn(); } finally { popping = k; G.outlineMat = ink; } };

  // ---------- fewer, bigger meshes: everything rigid in a group becomes one mesh with colours in it, and one ink shell ----------
  let bakeMat = null, bakeMatPop = null;
  function bake(group, keep = []) {
    const K = new Set(keep), sets = {}; const _c = new THREE.Color(), _n = new THREE.Matrix3(), _v = V3();
    const add = (set, geo, m, col) => { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal; _n.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i).applyMatrix4(m); set.pos.push(_v.x, _v.y, _v.z); if (col) { _v.fromBufferAttribute(n, i).applyMatrix3(_n).normalize(); set.nor.push(_v.x, _v.y, _v.z); set.col.push(col.r, col.g, col.b); } } };
    for (const o of [...group.children]) { if (!o.isMesh || o.isInstancedMesh || K.has(o)) continue; const m = o.material; if (Array.isArray(m) || !m.isMeshToonMaterial || m.map || m.transparent || m.side !== THREE.FrontSide || o.children.some(c => !(c.isMesh && c.material.defines && 'INK' in c.material.defines))) continue;
      const pop = !!(m.defines && 'POP' in m.defines), S = sets[pop] ||= { pos: [], nor: [], col: [], ink: { pos: [] }, inkMat: null, pop }; o.updateMatrix(); add(S, o.geometry, o.matrix, m.color); for (const c of o.children) { c.updateMatrix(); add(S.ink, c.geometry, o.matrix.clone().multiply(c.matrix)); S.inkMat = c.material; } group.remove(o); }
    for (const k in sets) { const S = sets[k]; if (!S.pos.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(S.col, 3));
      const mk = () => { const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad }); if (S.pop) m.defines = Object.assign({}, m.defines, { POP: '' }); return m; }; const mat = S.pop ? (bakeMatPop ||= mk()) : (bakeMat ||= mk()), e = new THREE.Mesh(g, mat); e.castShadow = e.receiveShadow = true; group.add(e);
      if (S.ink.pos.length) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(S.ink.pos, 3)); group.add(new THREE.Mesh(q, S.inkMat)); } }
    return group;
  }
  function bakeAll(root, keep = []) { const L = []; root.traverse(o => { if (o.isGroup || o === root) L.push(o); }); for (const g of L) bake(g, keep); return root; }

  // ---------- post: glow, grade ----------
  let rt = null, b1 = null, b2 = null, quad = null, qcam = null, mats = null, grade = { bloom: 0.5, con: 1.06, sat: 1.06, warm: 0.04, vig: 0.28 };
  function initPost() {
    qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vs = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    const M = (fs, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 vU; ' + fs, uniforms: u, depthTest: false, depthWrite: false, fog: false });
    mats = {
      pick: M('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int j=0;j<2;j++) for (int i=0;i<2;i++) { vec4 q = texture2D(t, vU + (vec2(float(i),float(j))*2.-1.)*px); c += q.rgb*q.a*smoothstep(.15,.8,max(q.r,max(q.g,q.b))); } gl_FragColor = vec4(c*.25, 1.); }', { t: V(null), px: V(new THREE.Vector2()) }),
      blur: M('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = texture2D(t,vU).rgb*.196; c += (texture2D(t,vU+px*1.41).rgb+texture2D(t,vU-px*1.41).rgb)*.297*.93; c += (texture2D(t,vU+px*3.29).rgb+texture2D(t,vU-px*3.29).rgb)*.094; c += (texture2D(t,vU+px*5.6).rgb+texture2D(t,vU-px*5.6).rgb)*.036; gl_FragColor = vec4(c, 1.); }', { t: V(null), px: V(new THREE.Vector2()) }),
      out: M(`uniform sampler2D t, g; uniform float bloom, con, sat, warm, vig; void main(){ vec3 c = texture2D(t, vU).rgb; vec3 b = texture2D(g, vU).rgb; c += b*bloom*(1.-c*.45);
        float L = dot(c, vec3(.3,.59,.11)); c = mix(vec3(L), c, sat); c = (c-.5)*con+.5; c += vec3(warm, warm*.25, -warm)*(L-.35);
        vec2 q = vU-.5; c *= 1.-vig*smoothstep(.22,.85,dot(q,q)*2.); gl_FragColor = vec4(clamp(c,0.,1.), 1.); }`, { t: V(null), g: V(null), bloom: V(0.5), con: V(1), sat: V(1), warm: V(0), vig: V(0.3) })
    };
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mats.out); quad.frustumCulled = false;
  }
  const _sz = new THREE.Vector2();
  function targets() {
    G.renderer.getDrawingBufferSize(_sz); const w = _sz.x, h = _sz.y;
    if (rt && rt.width === w && rt.height === h) return;
    for (const r of [rt, b1, b2]) r && r.dispose();
    rt = new THREE.WebGLRenderTarget(w, h, { samples: U.isTouch ? 2 : 4, stencilBuffer: true  /* three gives a multisampled target 16-bit depth unless it also has a stencil: with it, 24 */, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    const s = 4, o = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    b1 = new THREE.WebGLRenderTarget(Math.ceil(w / s), Math.ceil(h / s), o); b2 = new THREE.WebGLRenderTarget(Math.ceil(w / s), Math.ceil(h / s), o);
  }
  function pass(m, to) { quad.material = m; G.renderer.setRenderTarget(to); G.renderer.render(quad, qcam); }

  // ---------- the sun and its shadow, following what the camera looks at ----------
  const _d = V3(), _c = V3(), _r = V3(), _u = V3();
  function aimSun() {
    const s = G.sun, W = Game.W; if (!s.castShadow) return;
    G.camera.getWorldDirection(_d); const half = s.shadow.camera.right;
    const p = Game.state === 'play' && Game.player ? Game.player.pos : null;
    if (p) _c.set(p.x + _d.x * half * 0.45, p.y, p.z + _d.z * half * 0.45); else { const f = half * 0.8; _c.copy(G.camera.position); _c.x += _d.x * f; _c.z += _d.z * f; _c.y = Math.min(_c.y, W.lookY ?? 0); }
    // whole texels only, or the edges crawl as you move
    const D = X.lkSunD.value; _r.set(D.z, 0, -D.x); if (_r.lengthSq() < 1e-4) _r.set(1, 0, 0); _r.normalize(); _u.crossVectors(D, _r).normalize();
    const tx = half * 2 / s.shadow.mapSize.x, a = _c.dot(_r), b = _c.dot(_u); _c.addScaledVector(_r, Math.round(a / tx) * tx - a).addScaledVector(_u, Math.round(b / tx) * tx - b);
    s.target.position.copy(_c); s.position.copy(_c).addScaledVector(D, 150); s.target.updateMatrixWorld();
  }

  let frame = 0;
  function render() {
    const R = G.renderer; X.lkCam.value.copy(G.camera.position); R.shadowMap.autoUpdate = false; if (++frame % 2 || Game.state !== 'play') { aimSun(); R.shadowMap.needsUpdate = true; }      // (shadows every other frame: nobody can tell)
    if (quality < 2) {   // straight to the canvas. Alpha holds the glow mask, and a canvas would read that as see-through: fill it back in
      R.setRenderTarget(null); R.setClearAlpha(1); R.render(G.scene, G.camera); const gl = R.getContext(); gl.colorMask(false, false, false, true); R.clear(true, false, false); gl.colorMask(true, true, true, true); return;
    }
    if (!mats) initPost(); targets();
    R.setClearAlpha(0); R.setRenderTarget(rt); R.render(G.scene, G.camera);
    mats.pick.uniforms.t.value = rt.texture; mats.pick.uniforms.px.value.set(1 / rt.width, 1 / rt.height); pass(mats.pick, b1);
    for (const k of [1, 2.2]) { mats.blur.uniforms.t.value = b1.texture; mats.blur.uniforms.px.value.set(k / b1.width, 0); pass(mats.blur, b2); mats.blur.uniforms.t.value = b2.texture; mats.blur.uniforms.px.value.set(0, k / b1.height); pass(mats.blur, b1); }
    const o = mats.out.uniforms; o.t.value = rt.texture; o.g.value = b1.texture; for (const k in grade) if (o[k]) o[k].value = grade[k];
    pass(mats.out, null);
  }

  // ---------- a world's light ----------
  function env(e) {
    G.scene.fog.color.set(e.fog[0]); G.scene.fog.near = e.fog[1]; G.scene.fog.far = e.fog[2]; G.renderer.setClearColor(e.clear, 0);
    G.hemi.color.set(e.hemi[0]); G.hemi.groundColor.set(e.hemi[1]); G.hemi.intensity = e.hemi[2];
    G.sun.color.set(e.sun[0]); G.sun.intensity = e.sun[1]; G.sun.position.set(...e.sun[2]);
    X.lkSunD.value.set(...e.sun[2]).normalize();
    const c = e.calm || {}; X.lkCalm.value.set(...(c.tint || [0.93, 0.93, 0.96]), c.k ?? 0.8); X.lkCalm2.value.set(c.keep ?? 0.32, c.wash ?? 0.35); baseCalm = c.k ?? 0.8;
    X.lkShade.value.set(e.shade || '#7a6aa8'); X.lkAO.value = e.ao ?? 0.75; X.lkSunF.value.set(e.sunFog || e.fog[0]); X.lkSunK.value = e.sunFog ? 0.7 : 0; X.lkRim.value.set(e.rim || '#fff4dc'); X.lkHor.value.set(e.water || '#dff2ff'); X.lkWet.value = e.wet || 0;
    Object.assign(grade, { bloom: 0.5, con: 1.05, sat: 1.08, warm: 0.04, vig: 0.28 }, e.grade);
    const s = G.sun, half = e.shadow ?? 48; s.castShadow = quality > 0 && half > 0;
    if (s.castShadow) { const cam = s.shadow.camera; cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.near = 1; cam.far = 320; cam.updateProjectionMatrix(); }
  }
  let baseCalm = 0;

  // colour coming back: one patch per relay; the last one takes the whole world with it
  const wakes = [];
  function resetWake() { wakes.length = 0; skyCalm = baseCalm; X.lkWake.value.forEach(v => v.set(0, 0, 0, -1)); X.lkFront.value.fill(0); X.lkCalm.value.w = baseCalm; }
  function wake(pos, r, now = false) { const w = { p: pos.clone(), r: now ? r : 0.5, to: r, t: now ? 9 : 0 }; wakes.push(w); if (wakes.length > 6) wakes.shift(); return w; }
  function wakeAll(pos, now = false) { wake(pos, 900, now); }
  const isAwake = (p) => { for (const w of wakes) { const dx = p.x - w.p.x, dy = (p.y - w.p.y) * 0.55, dz = p.z - w.p.z; if (dx * dx + dy * dy + dz * dz < w.r * w.r) return true; } return baseCalm === 0; };
  function calm(k) { X.lkCalm.value.w = k; }      // (the title and some scenes show the city awake)

  let skyCalm = 0;
  function update(dt, bi) {
    { const W = Game.W, all = wakes.some(w => w.to > 400), k = baseCalm * (all ? 0 : 1 - Math.min(1, wakes.length / 6)); skyCalm = U.damp(skyCalm, k, all ? 2.2 : 1.2, dt); if (W && W.sky && W.sky.material.uniforms.uCalm) W.sky.material.uniforms.uCalm.value = skyCalm; }
    X.lkT.value += dt; X.lkBeat.value = Math.exp(-bi.phase * 6);
    for (let i = 0; i < 6; i++) { const w = wakes[i], v = X.lkWake.value[i]; if (!w) { v.w = -1; X.lkFront.value[i] = 0; continue; }
      w.t += dt; const sp = w.to > 400 ? 60 + w.t * 90 : 9 + Math.max(0, w.to - w.r) * 1.9; if (w.r < w.to) w.r = Math.min(w.to, w.r + sp * dt);
      v.set(w.p.x, w.p.y, w.p.z, w.r * (1 + 0.012 * X.lkBeat.value)); X.lkFront.value[i] = w.r < w.to ? 1.1 : Math.max(0, X.lkFront.value[i] - dt * 0.9); }
  }

  function init() {
    const ramp = new Uint8Array([28, 28, 44, 255, 205, 200, 214, 255, 255, 255, 255, 255]), g = new THREE.DataTexture(ramp, 3, 1, THREE.RGBAFormat);
    g.minFilter = g.magFilter = THREE.NearestFilter; g.generateMipmaps = false; g.needsUpdate = true; G.grad = g;
    G.outlineMat.defines = { INK: '' }; G.outlineMat.color.set('#1a1230'); G.lineMat.color.set('#1a1230');
    const R = G.renderer; R.shadowMap.enabled = quality > 0; R.shadowMap.type = THREE.PCFShadowMap;
    const s = G.sun; s.shadow.mapSize.set(quality > 1 && !U.isTouch ? 2048 : 1536, quality > 1 && !U.isTouch ? 2048 : 1536); s.shadow.bias = -0.0009; s.shadow.normalBias = 0.06; G.scene.add(s.target);
  }
  function setQuality(q) { quality = q; try { localStorage.setItem('offbeat.look', String(q)); } catch (e) {} const R = G.renderer; R.shadowMap.enabled = q > 0; G.sun.castShadow = q > 0 && (Game.W.env.shadow ?? 48) > 0; G.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); R.setRenderTarget(null); }
  // too slow even at the lowest resolution: give up the glow, then the shadows
  function easeOff() { if (quality > 0) { setQuality(quality - 1); return true; } return false; }

  // who casts and who catches a shadow
  function shadows(root) {
    root.traverse(o => { if (!o.isMesh) return; const m = [].concat(o.material)[0]; const t = m && m.isMeshToonMaterial && !m.transparent;
      if (o.userData.noShadow || (m && m.userData.noCast)) { o.castShadow = false; o.receiveShadow = !!t; return; } if (t) { o.receiveShadow = true; o.castShadow = true; } });
  }

  // ---------- the map from above: light pools (rgb) and contact shade (a) ----------
  function poolMap(W, lights, o) {
    const [x0, z0, x1, z1] = o.rect, S = Math.min(1024, Math.ceil(Math.max(x1 - x0, z1 - z0) / 0.22)), sc = S / Math.max(x1 - x0, z1 - z0), w = Math.max(16, Math.round((x1 - x0) * sc)), h = Math.max(16, Math.round((z1 - z0) * sc));
    const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(w / (x1 - x0), 0, 0, h / (z1 - z0), -x0 * w / (x1 - x0), -z0 * h / (z1 - z0)); return x; };
    const L = mk(); L.fillStyle = '#000'; L.fillRect(x0, z0, x1 - x0, z1 - z0); L.globalCompositeOperation = 'lighter';
    for (const l of lights) { const g = L.createRadialGradient(l.x, l.z, 0, l.x, l.z, l.r); const c = new THREE.Color(l.c), k = l.k ?? 1, f = (a) => `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${(a * k).toFixed(3)})`; g.addColorStop(0, f(0.85)); g.addColorStop(0.35, f(0.5)); g.addColorStop(0.7, f(0.16)); g.addColorStop(1, f(0)); L.fillStyle = g; L.fillRect(l.x - l.r, l.z - l.r, l.r * 2, l.r * 2); }
    const A = mk(); A.fillStyle = '#000'; A.fillRect(x0, z0, x1 - x0, z1 - z0);
    const B = W.boxes.filter(b => !b.dyn && !b.nocam && b.y1 - b.y0 > 0.3 && b.y1 > -50 && isFinite(b.x0)).map(b => ({ b, area: (b.x1 - b.x0) * (b.z1 - b.z0) })).filter(({ b, area }) => area > 0.12 && b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1);
    const stands = ({ b }) => { const xs = [b.x0 - 0.5, b.x1 + 0.5], zs = [b.z0 - 0.5, b.z1 + 0.5], cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; for (const [x, z] of [[xs[0], cz], [xs[1], cz], [cx, zs[0]], [cx, zs[1]]]) { const g = W.groundAt(x, z, b.y1 - 0.25, 0).y; if (g > b.y0 - 1.2 && g < b.y1 - 0.25) return true; } return false; };
    const list = B.filter(stands).sort((a, b) => a.b.y0 - b.b.y0);
    const PX = w / (x1 - x0);
    for (const { b } of list) { const hgt = Math.min(6, b.y1 - b.y0), blur = Math.min(2.2, 0.5 + hgt * 0.32), k = Math.min(1, 0.42 + hgt * 0.16);
      A.save(); A.shadowColor = `rgba(255,255,255,${k})`; A.shadowBlur = blur * PX * 1.6; A.shadowOffsetX = 5000; A.fillStyle = '#fff'; A.fillRect(b.x0 - 5000 / PX, b.z0, b.x1 - b.x0, b.z1 - b.z0); A.restore();
      if (b.x1 - b.x0 > 1 && b.z1 - b.z0 > 1) { A.fillStyle = '#000'; A.fillRect(b.x0 + 0.1, b.z0 + 0.1, b.x1 - b.x0 - 0.2, b.z1 - b.z0 - 0.2); } }
    const li = L.getImageData(0, 0, w, h).data, ai = A.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * 4);
    for (let i = 0; i < d.length; i += 4) { d[i] = li[i]; d[i + 1] = li[i + 1]; d[i + 2] = li[i + 2]; d[i + 3] = ai[i]; }
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return { tex: t, R: new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)), Y: new THREE.Vector4(...(o.y || [6, 14]), o.ground ?? 0, o.k ?? 1) };
  }
  function use(W) { const p = W.pool; X.lkPool.value = p.tex; X.lkPoolR.value.copy(p.R); X.lkPoolY.value.copy(p.Y); }
  { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; X.lkPool.value = t; }

  return { X, init, render, bake, bakeAll, env, update, wake, wakeAll, resetWake, isAwake, calm, pop, shadows, poolMap, use, setQuality, easeOff, get quality() { return quality; }, get baseCalm() { return baseCalm; }, grade, get target() { return rt; } };
})();
