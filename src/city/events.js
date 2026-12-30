// ============================================================
//  EVENTS — things that happen now and then, all in time with the band:
//  fireworks over the lake around midnight (each burst lands on a beat, its colour is its note), paper lanterns rising from
//  the beach in the evening, shooting stars, northern lights on clear nights, starlings turning over the lake at dusk.
//  Nothing to do with them but watch. The marching band is in life.js; its music is the spot 'march' below.
// ============================================================
const EV = (() => {
  const S = { aurora: 0, fire: 0, fireLeft: 0, fireDay: -1, lanterns: 0, flock: 0, day: 0, last: 0, stars: 12 };
  const HUES = ['#ffd36a', '#ff7a5c', '#8fe0ff', '#c9a0ff', '#9dffb0', '#ff9ad0', '#fff2d0'];
  let shells = [], scene = null, shoot = null, lant = null, birds = null; const N = 170, M = 9;

  // ---------- fireworks: each shell is one cloud of points whose whole life is worked out in its shader ----------
  const FV = `attribute vec4 aD; uniform float uA, uPxS; uniform vec3 uP, uP0; uniform float uK, uFlip; varying float vA; varying vec2 vS; varying float vZ;
void main(){ vec3 p; float a = uA, sz; if (a < 0.) { float t = clamp(1.+a/1.9,0.,1.); float tr = aD.w*.16; float u = max(0.,t-tr); p = mix(uP0,uP,1.-(1.-u)*(1.-u)) + vec3(sin(aD.x*40.+t*9.)*.5*tr*8.,0.,cos(aD.z*40.)*.5*tr*8.); vA = (1.-aD.w)*.8*step(tr,t); sz = 3.; }
 else { float ex = 1.-exp(-a*(uK > 1.5 ? 1.5 : 2.6)), R = uK > 2.5 ? 34. : uK > 1.5 ? 44. : 38.; vec3 d = aD.xyz; if (uK > 2.5) d = normalize(vec3(aD.x,0.,aD.z))*(aD.w > .5 ? 1. : .55)+vec3(0.,aD.y*.12,0.); p = uP + d*R*ex*(uK > 1.5 && uK < 2.5 ? 1. : .72+.28*aD.w) - vec3(0.,(uK > 1.5 && uK < 2.5 ? 7. : 4.2)*a*a,0.); float life = uK > 1.5 && uK < 2.5 ? 3.6 : 2.3; vA = smoothstep(life,life*.35,a)*(uK < .5 ? .65+.35*sin(a*40.+aD.w*90.) : 1.); sz = mix(5.,2.4,min(1.,a)); }
 if (uFlip > .5) { p.y = -p.y; vA *= .30; } vec4 m = viewMatrix*vec4(p,1.); vZ = -m.z; gl_Position = projectionMatrix*m; vS = gl_Position.xy/gl_Position.w*.5+.5; gl_PointSize = clamp(sz*uPxS*620./vZ, 1.5, 16.)*(uFlip > .5 ? 1.4 : 1.); }`;
  const FF = `uniform vec3 uC; uniform highp sampler2D tD; uniform sampler2D tC; uniform vec2 uRes; uniform float uNear, uFarP, uFlip, uA; varying float vA; varying vec2 vS; varying float vZ;
void main(){ vec2 u = gl_FragCoord.xy/uRes; if (uFlip > .5) { if (abs(texture2D(tC,u).a-.13) > .02) discard; } else { float z = texture2D(tD,u).r; if ((uNear*uFarP)/(uFarP-z*(uFarP-uNear)) < vZ) discard; }
 float d = length(gl_PointCoord-.5)*2., k = exp(-d*d*3.2); vec3 c = mix(uC, vec3(1.), exp(-d*d*16.)*.8*step(0.,uA)*(1.-smoothstep(.0,1.4,uA)*.6)); gl_FragColor = vec4(c, 1.)*k*vA; }`;
  function build() {
    scene = new THREE.Scene(); const g = new THREE.BufferGeometry(), D = new Float32Array(N * 4), r = U.rng(5);
    for (let i = 0; i < N; i++) { const h = 1 - 2 * (i + 0.5) / N, a = i * 2.39996, q = Math.sqrt(1 - h * h); D.set([Math.cos(a) * q, h, Math.sin(a) * q, r()], i * 4); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aD', new THREE.BufferAttribute(D, 4));
    const mat = (flip) => new THREE.ShaderMaterial({ vertexShader: FV, fragmentShader: FF, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uA: { value: 99 }, uPxS: { value: 1 }, uP: { value: V3() }, uP0: { value: V3() }, uK: { value: 0 }, uFlip: { value: flip }, uC: { value: new THREE.Color() }, tD: { value: null }, tC: { value: null }, uRes: Paint.X.uRes, uNear: { value: 0.25 }, uFarP: { value: 9000 } } });
    for (let i = 0; i < M; i++) { const a = new THREE.Points(g, mat(0)), b = new THREE.Points(g, mat(1)); a.frustumCulled = b.frustumCulled = false; a.visible = b.visible = false; scene.add(a, b); shells.push({ a, b, at: -99 }); }
    // a shooting star: one long thin triangle
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 1, 0, 1, 0, 0], 3)); shoot = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uFrom: { value: V3() }, uDir: { value: V3() }, uA: { value: 0 }, tD: { value: null }, uRes: Paint.X.uRes }, vertexShader: 'uniform vec3 uFrom, uDir; uniform float uA; varying float vK; void main(){ vK = position.x; vec3 h = uFrom+uDir*uA*260., t = h-uDir*(70.+60.*uA); vec3 p = mix(h,t,position.x); vec3 s = normalize(cross(uDir,normalize(uFrom)))*1.6; p += s*(position.y-.5)*(1.-position.x); gl_Position = projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.); }', fragmentShader: 'uniform float uA; uniform highp sampler2D tD; uniform vec2 uRes; varying float vK; void main(){ if (texture2D(tD,gl_FragCoord.xy/uRes).r < .99999) discard; gl_FragColor = vec4(vec3(1.,.97,.88), (1.-vK)*sin(min(1.,uA)*3.14159)); }' })); shoot.frustumCulled = false; shoot.visible = false; scene.add(shoot);
    // starlings: every bird follows the flock's middle through a slow swirl; the sheet folds, stretches and thickens as it
    // turns. Close enough to count, each is a pair of wings beating in its own time
    const nb = U.isTouch ? 900 : 1300, bg = new THREE.BufferGeometry(), P = new Float32Array(nb * 3); for (let i = 0; i < nb * 3; i++) P[i] = r(); bg.setAttribute('position', new THREE.BufferAttribute(P, 3));
    birds = new THREE.Points(bg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: Paint.X.uT, uK: { value: 0 }, uPxS: { value: 1 }, uC: { value: new THREE.Color() }, uFogC: Paint.X.uFogC, tD: { value: null }, uRes: Paint.X.uRes, uNear: { value: 0.25 }, uFarP: { value: 9000 } },
      vertexShader: `uniform float uT, uK, uPxS; varying float vZ, vF, vT; vec3 mid(float t){ return vec3(-60.+230.*sin(t*.071)+40.*sin(t*.23), 84.+24.*sin(t*.117)+10.*sin(t*.31), 700.+70.*sin(t*.093+1.)); }
void main(){ vec3 q = position*2.-1.; float t = uT - position.x*4.5; vec3 c = mid(t), f = normalize(mid(t+.5)-mid(t-.5)), s = normalize(cross(f,vec3(0.,1.,0.))), u = cross(s,f); float a = q.y*3.1416, rr = pow(abs(q.z),.62);
 float tw = sin(uT*.37+position.x*4.)*1.7+a, pin = sin(uT*.16+position.x*2.6), W = 58.*(.40+.75*pin*pin), Hh = 24.+13.*sin(uT*.29+position.x*4.); vec3 p = c + s*cos(tw)*rr*W + u*sin(tw)*rr*Hh + f*q.z*34.*sin(uT*.21+q.y*2.); p += vec3(sin(uT*1.7+q.x*50.),cos(uT*1.3+q.y*50.),sin(uT*1.9+q.z*50.))*2.2;
 vec4 m = viewMatrix*vec4(p,1.); vZ = -m.z; vF = sin(uT*(17.+4.*q.y)+q.x*90.); vT = q.z*.5; float ok = step(fract(position.x*13.7+position.y*7.1), uK); gl_Position = projectionMatrix*m; gl_PointSize = clamp(uPxS*1250./vZ, 2.6, 26.); if (ok < .5) gl_Position = vec4(2.,2.,2.,1.); }`,
      fragmentShader: `uniform vec3 uC, uFogC; uniform highp sampler2D tD; uniform vec2 uRes; uniform float uNear, uFarP; varying float vZ, vF, vT;
void main(){ float z = texture2D(tD,gl_FragCoord.xy/uRes).r; if ((uNear*uFarP)/(uFarP-z*(uFarP-uNear)) < vZ) discard; vec2 q = gl_PointCoord-.5; q = vec2(q.x*cos(vT)+q.y*sin(vT), q.y*cos(vT)-q.x*sin(vT)); float x = abs(q.x), w = abs(q.y+.05-(x*(1.-x*.8))*vF*.75), th = max(.085*(1.-x*1.9), 0.)+.03; if (x > .48 || w > th) { if (length(q*vec2(1.,.8)+vec2(0.,.03)) > .10) discard; }
 gl_FragColor = vec4(mix(uC, uFogC, .12+.30*smoothstep(120.,700.,vZ)), .9); }` })); birds.frustumCulled = false; birds.visible = false; scene.add(birds);
  }
  // the paper lanterns stand in the city's own scene, so they glow like its lamps
  function buildLanterns() {
    const n = 90, g = new THREE.CylinderGeometry(0.42, 0.3, 0.8, 8, 1, false), m = new THREE.MeshBasicMaterial({ color: 0xffffff }); lant = new THREE.InstancedMesh(g, m, n); lant.frustumCulled = false; lant.instanceMatrix.setUsage(THREE.DynamicDrawUsage); lant.userData.L = []; const r = U.rng(31), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const x = -420 + r() * 620; lant.userData.L.push({ x, z: Math.min(TER.z1 - 4, shoreZ(x) - 3 + r() * 26), t0: r() * 170, w: r() * 6.28, v: 0.75 + r() * 0.55, on: false }); lant.setColorAt(i, c.set(['#ffb45a', '#ffa040', '#ffc878', '#ff8a5a'][i % 4]).multiplyScalar(1.7)); }
    lant.visible = false; Game.W.group.add(lant);
  }

  function shell(t, beats, spb) {      // (goes up now, bursts `beats` beats later)
    if (!scene) return; const q = shells.reduce((a, b) => a.at < b.at ? a : b), k = Math.floor(Math.random() * 4), h = Math.floor(Math.random() * HUES.length), x = -260 + Math.random() * 420, z = 900 + Math.random() * 150, up = beats * spb;
    q.at = Game.t + (t - Sound.ctx.currentTime) + up; q.up = up; for (const o of [q.a, q.b]) { const u = o.material.uniforms; u.uP.value.set(x + (Math.random() - 0.5) * 40, 92 + Math.random() * 62, z); u.uP0.value.set(x, 1, z); u.uK.value = k; u.uC.value.set(k === 2 ? '#ffc86a' : HUES[h]); }
    const E = Sound._E, I = E.I, T = t + up; if (I.tom) { I.tom(T + 0.05, 62 + k * 6, 0.55); I.crash(T + 0.04, 0.16); } if (I.harp) for (let j = 0; j < 4; j++) I.harp(T + j * spb * 0.25, E.chord(4, 1)[(j + h) % 4] + (j > 2 ? 12 : 0), 0.4 - j * 0.06); if (k === 0) for (let j = 0; j < 14; j++) I.crackle(T + 0.5 + Math.random() * 1.3, 0.8);
    I.whistle(t, 74 + h, 86 + h, up * 0.9, 0.10);
  }
  // on the band's grid (called from the weather's part, on every sixteenth)
  function step(c, bar) {
    const E = Sound._E, I = E.I, spb = c.dsd * 4;
    if (S.fire > 0.5 && c.ds === 0) { const b = Math.floor(c.di / 4) % 8, late = S.fireLeft < 14; if (b % 4 === 0 || (late && b % 2 === 0) || (b === 6 && Math.random() < 0.5)) { shell(c.t, 4, spb); if (late) shell(c.t, 4.5, spb); } }
    if (S.aurora > 0.25 && c.ds === 0 && c.di % 32 === 0) { I.choir(c.t, E.chord(3, 1), c.dsd * 30, 0.32 * S.aurora); }
    if (S.aurora > 0.3 && c.ds === 2 && Math.random() < 0.25) I.glock(c.t, E.chord(4, 1)[c.di % 4], 0.14 * S.aurora);
    // each lantern let go is a note
    if (lant && S.lanterns > 0.1 && c.ds === 0) { const l = lant.userData.L.find(q => q.on === 1); if (l && Math.hypot(l.x - Game.player.pos.x, l.z - Game.player.pos.z) < 160) { l.on = 2; I.harp(c.t, E.chord(4, 1)[Math.floor(l.w * 10) % 4], 0.45); } }
  }

  // ---------- each frame ----------
  function update(dt) {
    const ph = Sky.phase, clear = 1 - WX.S.cloud, sh = Math.sin(ph * Math.PI * 2 - Math.PI / 2), X = Paint.X; if (ph < S.last - 0.5) S.day++;
    // the city's theme, the big way, as the sun comes up and as the light turns gold
    if (Game.state === 'play' && Math.abs(ph - S.last) < 0.02) for (const [q, why] of [[0.245, 'dawn'], [0.70, 'gold']]) if (S.last < q && ph >= q) SONGS.theme(why);
    S.last = ph;
    // midnight (the clock's 0): seventy seconds of fireworks, once a night, unless it's pouring
    if (Paint.on && Game.state === 'play' && sh < -0.93 && S.fireDay !== S.day + (ph > 0.5 ? 1 : 0) && WX.S.rain < 0.3 && WX.S.fog < 0.5) { S.fireDay = S.day + (ph > 0.5 ? 1 : 0); S.fireLeft = 70; SONGS.theme('gold'); }
    if (S.fireLeft > 0) S.fireLeft -= dt; if (sh > -0.5) { S.fireLeft = 0; for (const q of shells) q.at = -99; }      // (the clock was turned to daytime)
    S.fire = S.fireLeft > 0 ? 1 : 0;
    S.aurora = U.damp(S.aurora, sh < -0.45 ? clear * (0.55 + 0.45 * Math.sin(S.day * 2.4 + 1)) : 0, 0.15, dt); if (X.uAurora) X.uAurora.value = S.aurora;
    if (!Paint.on) return; if (!scene) build();
    // lanterns: let go from the beach after dusk, up and out over the lake
    if (!lant && Game.W) buildLanterns();
    const eve = ph > 0.77 && ph < 0.93 && WX.S.rain < 0.2; S.lanterns = U.damp(S.lanterns, eve ? 1 : 0, 0.4, dt);
    if (lant) { lant.visible = S.lanterns > 0.02; if (lant.visible) { S.lt = (S.lt || 0) + dt; const L = lant.userData.L, m = _m; for (let i = 0; i < L.length; i++) { const l = L[i], a = S.lt - l.t0, on = a > 0; if (on && !l.on) l.on = 1; const y0 = terrainAt(l.x, l.z), y = on ? Math.max(0, y0) + 1.5 + a * l.v : -50, k = on ? Math.min(1, a * 0.8) * U.clamp((210 - a) / 20, 0, 1) * Math.min(1, S.lanterns * 2) : 0; m.makeScale(k, k, k).setPosition(l.x + Math.sin(a * 0.21 + l.w) * (2 + a * 0.05) + a * 0.12, y, l.z + a * 0.42 + Math.cos(a * 0.17 + l.w) * 2); lant.setMatrixAt(i, m); } lant.instanceMatrix.needsUpdate = true; } else if (S.lt) { S.lt = 0; for (const l of lant.userData.L) l.on = false; } }
    // starlings between the golden hour and dark
    S.flock = U.damp(S.flock, ph > 0.69 && ph < 0.80 && WX.S.rain < 0.3 ? 1 : 0, 0.35, dt); birds.visible = S.flock > 0.02; if (birds.visible) { birds.material.uniforms.uK.value = S.flock; birds.material.uniforms.uC.value.copy(X.uShadeC.value).multiplyScalar(0.28); }
    for (const q of shells) { const a = Game.t - q.at, on = a > -(q.up || 0) && a < 4; q.a.visible = on; q.b.visible = on && G.camera.position.y < 60; if (on) q.a.material.uniforms.uA.value = q.b.material.uniforms.uA.value = a < 0 ? a / (q.up || 1) * 1.9 : a; }
    // the bursts light the town a little
    if (S.fire) { let l = 0; for (const q of shells) { const a = Game.t - q.at; if (a > 0 && a < 0.7) l = Math.max(l, (1 - a / 0.7) * 0.35); } X.uFlash.value = Math.max(X.uFlash.value, l); }
    // a shooting star every so often, with a run down the harp
    if (sh < -0.35 && clear > 0.6 && Game.state === 'play') { S.stars -= dt; if (S.stars < 0) { S.stars = 14 + Math.random() * 30; const az = Math.PI * (0.1 + Math.random() * 0.8), e = 0.35 + Math.random() * 0.5; const u = shoot.material.uniforms; u.uFrom.value.set(Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)).multiplyScalar(700); u.uDir.value.set(Math.random() < 0.5 ? -0.85 : 0.85, -0.42, 0.15).normalize(); S.sa = 0.0001; if (Sound.ready) Sound.quant((t, sd) => { const E = Sound._E; if (E.I.harp) for (let j = 0; j < 7; j++) E.I.harp(t + j * sd * 0.33, E.deg(11 - j, 1), 0.34 - j * 0.03); }); } }
    if (S.sa > 0) { S.sa += dt * 1.1; if (S.sa > 1) S.sa = 0; } shoot.visible = S.sa > 0; shoot.material.uniforms.uA.value = S.sa || 0;
  }
  const _m = new THREE.Matrix4();
  // over the finished picture, behind whatever is nearer (called by paint.js)
  function draw(R, cam, main) {
    if (!scene) return; let any = false; for (const o of scene.children) if (o.visible) { any = true; const u = o.material.uniforms; u.tD.value = main.depthTexture; if (u.tC) u.tC.value = main.texture; if (u.uNear) { u.uNear.value = cam.near; u.uFarP.value = cam.far; } if (u.uPxS) u.uPxS.value = main.height / 540; }
    if (!any) return; const ac = R.autoClear; R.autoClear = false; R.render(scene, cam); R.autoClear = ac;
  }
  // the marching band's music: everything on the leading place's grid and in its key, by how near they are
  function march(c, w) {
    const E = Sound._E, I = E.I, b = c.idx % 8, bar = Math.floor(c.idx / 16), TH = SONGS.THEME; if (!I.tom) return;
    if (b === 0) I.tom(c.t, 58, w * 1.0); if (b === 4) { I.tom(c.t, 64, w * 0.45); I.crash(c.t, w * 0.16); } if ([2, 4, 6, 7].includes(b)) I.snare(c.t, w * (b === 4 ? 0.5 : 0.24)); if (c.idx % 32 > 27) I.snare(c.t, w * 0.3);
    if (b === 0) I.ebass(c.t, E.chord(1, -2)[0] < 36 ? E.chord(1, -1)[0] : E.chord(1, -2)[0], c.dsd * 2.4, w * 0.6); if (b === 4) I.ebass(c.t, E.deg(E.H.deg + 4, -2), c.dsd * 2.4, w * 0.5); if (b === 2 || b === 6) I.brass(c.t, E.chord(3, 0), c.dsd * 0.9, w * 0.4);
    if (!SONGS.TH.on) { const p = TH[bar % 8], q = (c.idx % 16) / 4; for (const [at, d, l] of p) if (Math.abs(at - q) < 0.1) { const m = E.nearest(E.deg(d, 0), E.chord(4, 0).concat(E.chord(4, 1))); I.trumpet(c.t, m, l * 4 * c.dsd * 0.8, w * 1.0, undefined, false); if (bar % 16 > 7) I.trumpet(c.t, E.nearest(m - 4, E.chord(4, 0)), l * 4 * c.dsd * 0.8, w * 0.6, undefined, false); } }
  }
  // the frozen pond: the city's theme on a music box, a harp and plucked strings turning underneath
  function rink(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, bar = Math.floor(c.idx / 16); if (!I.harp) return; w *= 1.9;
    if (c.idx % 4 === 0) { const ch = E.chord(4, 0), k = q / 4; if (k === 0) I.pluck(c.t, E.chord(1, -1)[0], w * 0.7); else I.harp(c.t, ch[k], w * 0.42); }
    if (c.idx % 4 === 2) I.harp(c.t, E.chord(4, 1)[(q >> 2) % 4], w * 0.26);
    if (q === 0) I.tamb(c.t, w * 0.22);
    if (!SONGS.TH.on) for (const [at, d] of SONGS.THEME[bar % 8]) if (Math.abs(at - q / 4) < 0.1) { const m = E.nearest(E.deg(d, 1), E.chord(4, 1).concat(E.chord(4, 2))); I.musicbox(c.t, m, w * 0.85); if (bar % 16 > 7) I.glock(c.t, m + 12, w * 0.25); }
  }
  // on board the steamer: piano, fiddle and a harp in the saloon, the city's tune as a slow tea dance
  function salon(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, bar = Math.floor(c.idx / 16); if (!I.piano) return; w *= 2.4;
    const sx = c.dsd; if (q % 8 === 0) I.piano(c.t, [E.chord(1, -1)[0] - (q ? 5 : 0)], sx * 5, w * 0.55); if (q % 8 === 4) I.piano(c.t, E.chord(3, 0), sx * 3, w * 0.42); if (q % 8 === 6 && bar % 2) I.piano(c.t, E.chord(3, 0), sx * 1.5, w * 0.26);
    if (!SONGS.TH.on) for (const [at, d, len] of SONGS.THEME[bar % 8]) if (Math.abs(at - q / 4) < 0.1) { const m = E.nearest(E.deg(d, 1), E.chord(4, 1).concat(E.chord(4, 2))); if (bar % 16 < 8) I.fiddle(c.t, m, len * sx * 4 * 0.92, w * 0.6); else I.piano(c.t, [m, m + 12], len * sx * 4 * 0.95, w * 0.5); }
    if (bar % 8 === 7 && q >= 8) I.harp(c.t, E.chord(4, 1)[(q - 8) % 4] + (q >= 12 ? 12 : 0), w * 0.35);
  }
  // the winter fair: sleigh bells, a glockenspiel over low brass, the city's tune as a carol
  function fair(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, bar = Math.floor(c.idx / 16), sx = c.dsd; if (!I.tamb || !I.piano) return; w *= 2.3;
    if (q % 2 === 0) I.tamb(c.t, w * (q % 4 === 0 ? 0.30 : 0.16));
    if (q % 4 === 0) { const ch = E.chord(4, 1); I.harp(c.t, ch[(q / 4) % 4], w * 0.34); if (q === 0) I.pluck(c.t, E.chord(1, -1)[0], w * 0.6); }
    if (!SONGS.TH.on) for (const [at, d, len] of SONGS.THEME[bar % 8]) if (Math.abs(at - q / 4) < 0.1) { const m = E.nearest(E.deg(d, 1), E.chord(4, 1).concat(E.chord(4, 2))); I.glock(c.t, m + 12, w * 0.55); I.musicbox(c.t, m, w * 0.6); if (bar % 16 > 7) I.flute(c.t, m, len * sx * 3.8, w * 0.45); }
  }
  // (note:length in sixteenths; chords as bass / the three inner parts)
  const NM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, nm = (n) => NM[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12 * (+n[n.length - 1] + 1);
  const line = (S) => S.split('|').map(b => { let p = 0; const o = []; for (const w of b.trim().split(/\s+/)) { const [n, l] = w.split(':'); if (n !== 'r') o.push([p, nm(n), +l]); p += +l; } return o; }), harmony = (S) => S.split('|').map(b => b.trim().split(/\s+/).map(w => w.split(/[/,]/).map(nm)));
  // UNDER THE OLD TOWN: guitars swing in the streets, and down here it is slow deep house. A soft four on the floor, straight
  // where the street is in triplets, a chord thrown into a long echo, a sub, a sequence that opens and closes, a gliding lead
  const UG = {
    ch: [[60, 64, 67, 71], [60, 64, 67, 71], [57, 60, 64, 67], [57, 60, 64, 67], [60, 62, 65, 69], [60, 62, 65, 69], [59, 62, 67, 71], [59, 62, 64, 68]], root: [33, 33, 41, 41, 38, 38, 40, 40],
    lead: line(`E5:6 D5:2 C5:4 B4:4 | A4:10 r:2 E5:4 | G5:6 E5:2 D5:4 C5:4 | E5:12 r:4 | F5:6 E5:2 D5:4 C5:4 | A4:6 C5:2 D5:8 | E5:6 G5:2 F#5:4 D5:4 | E5:8 D5:4 B4:4`),
  };
  function underground(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 8, sx = c.dsd, sec = Math.floor(n / 8) % 4, C = UG.ch[bar], root = UG.root[bar]; if (!I.dub) return;
    const full = sec !== 0;      // (eight bars of drums and echo, then the lead twice, then the sequence alone)
    if (q % 4 === 0 && !(sec === 3 && bar === 7 && q > 7)) I.kick(c.t, w * 0.8, undefined, 105, 42, 0.26); if (q % 4 === 2) I.hat(c.t, w * 0.5, true); if (q % 2 === 1 || q % 4 === 0) I.shaker(c.t, w * (q % 4 === 3 ? 0.4 : 0.22)); if (q === 4 || q === 12) I.clap(c.t, w * 0.5); if (bar % 2 && q === 15) I.rim(c.t, w * 0.4);
    if (q === 3 || q === 10) I.dub(c.t, C, w * (q === 3 ? 1 : 0.75), undefined, 900 + 1100 * (0.5 - 0.5 * Math.cos(n / 16 * Math.PI * 2)));
    for (const [s, l, o] of [[0, 3, 0], [6, 2, 0], [11, 2, 12], [14, 2, 7]]) if (q === s) I.sub(c.t, root + (o === 7 && root > 38 ? 0 : o), sx * l, w * 0.9);
    if (sec === 0 || sec === 3 || bar > 3) { const k = [0, 2, 1, 3, 2, 0, 3, 1][(c.idx * 3) % 8]; if (q % 8 !== 7) I.seq(c.t, C[k] + (q % 4 === 3 ? 12 : 0), sx * 0.8, w * (q % 4 === 0 ? 0.9 : 0.6), undefined, 500 + 1700 * (0.5 - 0.5 * Math.cos((n + q / 16) / 8 * Math.PI))); }
    if ((sec === 1 || sec === 2)) for (const [p, m, l] of UG.lead[bar]) if (p === q) { I.glow(c.t, m, l * sx, w * 0.95); if (sec === 2 && l > 4) I.glow(c.t, E.nearest(m - 5, C.map(x => x + (m > 74 ? 12 : 0))), l * sx, w * 0.35); }
    if (n % 16 === 8 && q === 0) { I.glock(c.t, 76, w * 0.5); I.glock(c.t + sx * 3, 72, w * 0.5); I.glock(c.t + sx * 6, 67, w * 0.5); }      // (the platform's chime)
  }
  // THE ARCADE, downtown: what comes out of its open doors. Three voices and a noise, as in the old consoles
  const AR = {
    tune: line(`D5:2 F5:2 A5:2 D6:2 C6:3 A5:1 F5:2 A5:2 | Bb5:3 A5:1 G5:2 F5:2 G5:4 D5:4 | C5:2 E5:2 G5:2 C6:2 Bb5:3 G5:1 E5:2 G5:2 | A5:3 G5:1 F5:2 E5:2 F5:4 A5:4 | D6:2 D6:1 C6:1 A5:2 F5:2 D5:2 F5:2 A5:2 C6:2 | Bb5:2 D6:2 F6:2 D6:2 C6:2 Bb5:2 A5:2 G5:2 | A5:2 E5:2 G5:2 E5:2 C#5:2 E5:2 A5:2 G5:2 | F5:2 E5:2 D5:4 D6:4 r:4`),
    ch: harmony(`D3/F4,A4,D5 | G2/G4,Bb4,D5 | C3/G4,C5,E5 | F2/F4,A4,C5 | D3/F4,A4,D5 | Bb2/F4,Bb4,D5 | A2/G4,A4,C#5 | D3/F4,A4,D5`),
  };
  function arcade(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 8, sx = c.dsd, h = AR.ch[bar][0], two = n % 16 > 7; if (!I.chip) return; const t = c.t;
    for (const [p, m, l] of AR.tune[bar]) if (p === q) { I.chip(t, m, l * sx, w * 0.9); if (two && l > 1) I.chip(t + sx, m - 12, l * sx * 0.8, w * 0.3); }
    I.chip(t, h[1 + q % 3], sx * 0.45, w * 0.26); I.chip(t + sx / 2, h[1 + (q + 1) % 3] + (two ? 12 : 0), sx * 0.45, w * 0.22);      // (a chord is three notes in a hurry)
    if (q % 2 === 0) I.chip(t, h[0] + (q % 4 === 2 ? 12 : 0), sx * 1.5, w * 0.5, undefined, 'square');
    if (q % 8 === 0) I.kick(t, w * 0.55, undefined, 180, 60, 0.12); if (q % 8 === 4) I.snare(t, w * 0.4); if (q % 2 === 0) I.hat(t, w * 0.3);
    if (n % 8 === 7 && q > 11) I.chip(t, 74 + (q - 12) * 5, sx * 0.7, w * 0.4);
  }
  // THE CINEMA: a silent film is on, and somebody plays for it. Left hand strides, right hand runs a little ahead of the beat
  const CI = {
    tune: line(`C5:2 A5:3 C5:1 F5:2 A5:4 C6:4 | A5:2 F#5:3 A5:1 C6:2 A5:4 F#5:4 | B5:2 D6:3 B5:1 G5:2 B5:4 D6:4 | C6:2 Bb5:3 G5:1 E5:2 G5:4 C5:4 | C5:2 A5:3 C5:1 F5:2 A5:2 C6:2 F6:4 | E6:2 D6:3 C6:1 A5:2 F#5:4 D5:4 | G5:2 B5:2 D6:2 F6:2 E6:2 C6:2 Bb5:2 G5:2 | F5:4 A5:2 C6:2 F6:4 r:4
      | D5:2 D6:2 C#6:2 D6:2 A5:4 F5:4 | E5:2 D6:2 C#6:2 Bb5:2 A5:4 G5:4 | F5:2 A5:2 D6:2 F6:2 E6:4 D6:4 | C#6:2 E6:2 A5:2 C#6:2 E5:4 r:4 | Bb5:2 D6:3 Bb5:1 F5:2 D6:4 Bb5:4 | A5:2 C6:3 A5:1 F5:2 C6:4 A5:4 | G5:2 B5:2 D6:2 F6:2 E6:2 Bb5:2 G5:2 E5:2 | F5:2 C5:2 A5:2 C5:2 F5:4 r:4`),
    ch: harmony(`F2/A3,C4,F4 | D2/A3,C4,F#4 | G2/B3,D4,F4 | C2/Bb3,C4,E4 | F2/A3,C4,F4 | D2/A3,C4,F#4 | G2/B3,D4,F4 C2/Bb3,C4,E4 | F2/A3,C4,F4 | D2/A3,D4,F4 | A2/A3,C#4,G4 | D2/A3,D4,F4 | A2/A3,C#4,G4 | Bb2/Bb3,D4,F4 | F2/A3,C4,F4 | G2/B3,D4,F4 C2/Bb3,C4,E4 | F2/A3,C4,F4`),
  };
  function cinema(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 16, sx = c.dsd, H = CI.ch[bar], h = H[H.length > 1 && q >= 8 ? 1 : 0]; if (!I.rag) return;
    if (q % 8 === 0) { const b = h[0] + (q === 8 && H.length < 2 ? (h[0] > 40 ? -5 : 7) : 0); I.rag(c.t, b, sx * 3, w * 0.7); I.rag(c.t, b + 12, sx * 3, w * 0.45); } if (q % 8 === 4) for (const m of h.slice(1)) I.rag(c.t, m, sx * 1.6, w * 0.38);
    for (const [p, m, l] of CI.tune[bar]) if (p === q) { I.rag(c.t, m, l * sx * 1.1, w); if (n % 32 > 15 || bar > 7) I.rag(c.t, m + (m > 84 ? -12 : 12), l * sx, w * 0.4); }
    if (q % 2 === 0) I.shaker(c.t, w * 0.14);      // (the projector)
    if (bar > 7 && bar < 12 && (q % 8 === 0 || q % 8 === 3 || q % 8 === 6)) I.woodblock(c.t, q % 8 ? 79 : 74, w * 0.3);      // (the chase)
  }
  // THE CASTLE'S COURT: a pavan, danced slowly in pairs. Two recorders, a viol and a lute, four parts that move together: gentler than
  // the village's dance outside the walls, and a hundred years younger
  const PV = {
    top: line(`A4:8 A4:4 Bb4:4 | C5:6 Bb4:2 A4:4 G4:4 | F4:4 G4:4 A4:6 G4:2 | A4:12 r:4 | A4:8 C5:4 D5:4 | E5:6 D5:2 C5:4 Bb4:4 | A4:4 D5:6 C#5:2 B4:2 C#5:2 | D5:12 r:4
      | F5:8 E5:4 D5:4 | C5:6 D5:2 E5:4 C5:4 | D5:4 C5:4 Bb4:4 A4:4 | G4:4 A4:8 r:4 | D5:6 E5:2 F5:4 D5:4 | C5:4 Bb4:4 A4:4 G4:4 | A4:4 D5:6 C#5:2 B4:2 C#5:2 | D5:14 r:2`),
    alt: line(`F4:8 F4:4 G4:4 | A4:6 G4:2 F4:4 E4:4 | D4:4 E4:4 F4:4 D4:4 | E4:12 r:4 | F4:8 A4:4 Bb4:4 | C5:6 Bb4:2 A4:4 G4:4 | F4:4 A4:4 A4:4 G4:4 | F#4:12 r:4 | A4:8 G4:4 F4:4 | E4:6 F4:2 G4:4 E4:4 | F4:4 A4:4 G4:4 F4:4 | E4:4 F4:8 r:4 | F4:6 G4:2 A4:4 Bb4:4 | A4:4 G4:4 F4:4 E4:4 | F4:4 A4:4 A4:4 G4:4 | F#4:14 r:2`),
    bass: line(`D3:8 F3:4 G3:4 | F3:8 F3:4 C3:4 | D3:4 C3:4 F3:4 Bb2:4 | A2:12 r:4 | D3:8 F3:4 Bb2:4 | C3:8 F3:4 G3:4 | D3:4 F3:4 A2:8 | D3:12 r:4 | D3:8 C3:4 D3:4 | A2:6 D3:2 C3:8 | Bb2:4 F3:4 G3:4 D3:4 | C3:4 F2:8 r:4 | Bb2:6 C3:2 D3:4 G3:4 | F3:4 G3:4 D3:4 C3:4 | D3:4 F3:4 A2:8 | D3:14 r:2`),
  };
  function castle(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 16, sx = c.dsd, again = n % 32 > 15; if (!I.recorder) return; const go = (L, fn) => { for (const [p, m, l] of L[bar]) if (p === q) fn(m, l * sx, l); };
    go(PV.top, (m, d, l) => { if (again && l >= 6) { I.recorder(c.t, m + 14, sx, w * 0.5); I.recorder(c.t + sx, m + 12, d - sx, w * 0.8); } else I.recorder(c.t, m + 12, d, w * 0.8); }); go(PV.alt, (m, d) => I.recorder(c.t, m + 12, d, w * 0.42)); go(PV.bass, (m, d) => { I.cello(c.t, m, d, w * 0.6); I.pluck(c.t, m, w * 0.6); });
    if (q % 4 === 2) { const a = PV.alt[bar].filter(x => x[0] <= q).pop(), t = PV.top[bar].filter(x => x[0] <= q).pop(); if (a && t && q < 13) { I.pluck(c.t, a[1], w * 0.45, undefined, 0.8); I.pluck(c.t + sx, t[1] - (again ? 0 : 12), w * 0.38, undefined, 0.8); } }
    if (q === 0 || q === 8 || q === 12) I.frame(c.t, w * (q ? 0.28 : 0.5));
  }
  // THE DINER: what's on the jukebox. A slow one: triplets on the piano, four voices going ooh, a tenor saxophone. F, D minor, B flat, C
  const DN = {
    ch: harmony(`F2/A3,C4,F4 | D2/A3,D4,F4 | Bb2/Bb3,D4,F4 | C2/Bb3,C4,E4 | F2/A3,C4,F4 | D2/A3,D4,F4 | Bb2/Bb3,D4,F4 | C2/Bb3,C4,E4 | Bb2/Bb3,D4,F4 | Bb2/Bb3,C#4,F4 | F2/A3,C4,F4 | D2/A3,C4,F#4 | G2/B3,D4,F4 | G2/Bb3,D4,F4 | F2/A3,C4,F4 Bb2/Bb3,D4,F4 | F2/A3,C4,F4 C2/Bb3,C4,E4`),
    tune: line(`r:4 C4:4 F4:4 A4:4 | A4:10 G4:2 F4:4 | r:4 D4:4 F4:4 Bb4:4 | A4:4 G4:8 r:4 | r:4 C5:4 C5:4 A4:4 | A4:6 F4:2 D4:8 | r:4 F4:4 G4:4 Bb4:4 | G4:12 r:4 | D5:8 Bb4:4 F4:4 | C#5:8 Bb4:4 F4:4 | C5:6 A4:2 F4:8 | F#4:4 A4:4 C5:8 | B4:6 G4:2 F4:4 D4:4 | Bb4:6 G4:2 F4:4 E4:4 | F4:16 | r:16`),
  };
  function diner(c, w) {
    const E = Sound._E, I = E.I; if (c.ds !== 0) return; const n = Math.floor(c.idx / 4), b = n % 4, m = Math.floor(n / 4), bar = m % 16, sx = c.dsd, H = DN.ch[bar], h = H[H.length > 1 && b > 1 ? 1 : 0], T = c.t, tr = sx * 4 / 3; if (!I.rag) return;
    for (let k = 0; k < 3; k++) for (const x of h.slice(1)) I.rag(T + k * tr, x, tr * 0.8, w * (k ? 0.22 : 0.32));
    I.upright(T, h[0] + 12 + [0, 0, 7, 9][b] - (h[0] > 44 ? 12 : 0), sx * 3.4, w * (b % 2 ? 0.6 : 0.85)); if (b % 2) I.brush(T, w * 0.7); I.ride(T, w * 0.28); I.ride(T + tr * 2, w * 0.16);
    for (const [p, x, l] of DN.tune[bar]) if (Math.floor(p / 4) === b) I.sax(T + (p % 4) * sx * (p % 4 === 2 ? 4 / 3 : 1), x, l * sx * 0.95, w * 0.95);
    if (b === 0) I.choir(T, h.slice(1).map(x => x + 12), sx * (H.length > 1 ? 7.5 : 15), w * 0.5); if (bar === 14 && b === 2) for (const [k, x] of [[0, 77], [1, 81], [2, 84]]) I.vox(T + k * tr, x - 12, w * 0.3, 'o', undefined, 0.3); if (Math.random() < 0.8) I.crackle(T + Math.random() * sx * 3, w * 0.8);
  }
  // THE MUSEUM: modern art. Twelve notes in an order, none of them at home; plucked, struck and rung one at a time, with
  // plenty of white wall between them. (The same row forwards, backwards, upside down)
  const ROW = [0, 11, 3, 4, 8, 7, 9, 5, 6, 1, 2, 10];
  function museum(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), r = U.rng(n * 131 + 17), sx = c.dsd, form = Math.floor(n / 4) % 4; if (!I.marimba) return; let i = (n % 4) * 3; const V = ['marimba', 'pluck', 'glock', 'fiddle', 'vibes', 'woodblock', 'cello', 'bell'];
    for (let k = 0; k < 3; k++) { const s = Math.floor(r() * 5) + k * 5, x = ROW[form & 1 ? 11 - (i + k) : i + k], m = 62 + (form & 2 ? 12 - x : x) + [-12, 0, 12][Math.floor(r() * 3)], v = V[Math.floor(r() * 8)], g = w * (0.45 + r() * 0.55); if (s !== q) continue;
      if (v === 'fiddle') I.fiddle(c.t, Math.max(62, m), sx * (2 + r() * 10), g * 0.7); else if (v === 'cello') I.cello(c.t, Math.min(60, m - 12), sx * (3 + r() * 8), g * 0.8); else if (v === 'woodblock') { I.woodblock(c.t, m + 12, g * 0.6); if (r() < 0.5) I.woodblock(c.t + sx * 0.5, m + 13, g * 0.4); } else if (v === 'vibes') I.vibes(c.t, m, g, undefined, 3); else if (v === 'glock') I.glock(c.t, m, g * 0.6); else if (v === 'bell') I.bell(c.t, m - 12, g * 0.6, undefined, 3.4); else I[v](c.t, m, g); }
    if (n % 4 === 3 && q === 8) I.strings(c.t, [50, 61, 68], sx * 12, w * 0.4);
  }
  // THE BATHS: a vibraphone in a tiled hall, every phrase answered by the walls; drops, warm air
  const BT = { ch: [[50, 57, 61, 66], [48, 55, 59, 64], [55, 62, 66, 69], [57, 62, 64, 71]], tune: line(`F#5:6 E5:10 | r:4 A5:4 C#6:8 | E5:6 G5:10 | r:4 B5:4 D6:8 | F#5:4 A5:12 | r:4 D6:6 B5:6 | E5:6 D5:10 | r:8 A4:8`) };
  function baths(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 8, sx = c.dsd, C = BT.ch[bar >> 1]; if (!I.vibes) return;
    if (q === 0 && bar % 2 === 0) { I.pad(c.t, C, sx * 31, w * 0.8, undefined, 0.8); I.sub(c.t, C[0] - 12, sx * 14, w * 0.4); if (n % 16 > 7) I.choir(c.t, C.slice(1).map(x => x + 12), sx * 30, w * 0.35); }
    for (const [p, m, l] of BT.tune[bar]) if (p === q) for (let k = 0; k < 4; k++) I.vibes(c.t + k * sx * 3, m + (k === 3 ? 12 : 0), w * Math.pow(0.5, k), undefined, 2.4);      // (three echoes, a dotted quaver apart)
    if (q % 4 === 2 && (q + n * 3) % 5 < 2) I.vibes(c.t, C[1 + (q + n) % 3] + 12, w * 0.22, undefined, 1.6); if (I.drops && Math.random() < 0.16) I.drops(c.t + Math.random() * sx, w * (0.6 + Math.random()), undefined, C[Math.floor(Math.random() * 4)] + 36); if (q === 0 && bar === 0) I.waves(c.t, sx * 30, w * 0.4);
  }
  // THE QUARRY: a work song. One calls (a reed, out of breath), the others answer in three parts, and the hammers fall between
  const QY = {
    call: line(`D4:4 F4:4 G4:6 A4:2 | G4:4 F4:4 D4:6 r:2 | r:16 | r:16 | A4:4 C5:4 D5:6 C5:2 | A4:4 G4:4 A4:6 r:2 | r:16 | r:16
      | D5:6 C5:2 A4:4 G4:4 | F4:4 G4:4 A4:6 r:2 | r:16 | r:16 | D4:4 F4:4 A4:4 G4:4 | F4:2 E4:2 C4:4 D4:6 r:2 | r:16 | r:16`),
    all: { 2: [[0, 4, [50, 57, 62]], [4, 4, [53, 57, 60]], [8, 6, [55, 59, 62]]], 3: [[0, 4, [48, 55, 60]], [4, 4, [48, 52, 57]], [8, 6, [50, 57, 62]]], 6: [[0, 4, [53, 60, 65]], [4, 4, [55, 59, 62]], [8, 6, [57, 60, 64]]], 7: [[0, 4, [55, 59, 62]], [4, 4, [53, 57, 60]], [8, 6, [50, 57, 62]]], 10: [[0, 4, [50, 57, 65]], [4, 4, [48, 55, 64]], [8, 6, [53, 57, 62]]], 11: [[0, 4, [55, 59, 62]], [4, 4, [57, 60, 64]], [8, 6, [50, 57, 62]]], 14: [[0, 4, [50, 57, 62]], [4, 4, [53, 57, 60]], [8, 6, [55, 59, 62]]], 15: [[0, 4, [48, 52, 60]], [4, 4, [48, 55, 60]], [8, 7, [50, 57, 62]]] },
    root: [38, 38, 38, 36, 38, 41, 41, 38, 38, 41, 38, 38, 38, 36, 38, 38],
  };
  function quarry(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 16, sx = c.dsd, again = n % 32 > 15, ans = QY.all[bar], t = c.t; if (!I.melodica) return;
    for (const [p, m, l] of QY.call[bar]) if (p === q) { I.melodica(t, m + (again ? 12 : 0), l * sx * 0.95, w); if (again && l > 3) I.melodica(t, m, l * sx * 0.9, w * 0.4); }
    if (ans) for (const [p, l, C] of ans) if (p === q) { I.choir(t, C, l * sx, w); I.vox(t, C[0], w * 0.5, 'o', undefined, l * sx * 0.7); }
    if (q === 0 || q === 8) { I.upright(t, q && ans ? ans[2][2][0] - 12 : QY.root[bar] + (q ? 7 : 0) - (q && QY.root[bar] > 38 ? 12 : 0), sx * 5, w * 0.9); I.frame(t, w * (q ? 0.5 : 0.7)); }
    if (q === 4 || q === 12) { I.metal(t, 74, w * 0.8, undefined, 0.32); I.metal(t, 81, w * 0.35, undefined, 0.2); I.woodblock(t, 62, w * 0.5); } if (q === 14 && bar % 2) I.metal(t, 74, w * 0.3, undefined, 0.16);
    if (q % 2 === 0) I.shaker(t, w * (q % 4 === 2 ? 0.4 : 0.2)); if (bar % 4 === 3 && q > 9 && q % 2 === 0) I.woodblock(t, 74 + (q - 10), w * 0.3);
  }
  // THE MINE: water drips in time, a thumb piano sends its notes down the tunnels and they come back, a cart somewhere ahead,
  // picks far off; every other round a soft voice glides over it
  const MN = { ch: [[50, 57, 60, 65], [50, 57, 60, 64], [46, 53, 57, 62], [46, 53, 58, 62], [41, 53, 57, 60], [41, 53, 55, 60], [48, 55, 60, 64], [45, 52, 57, 60]], lead: line(`A4:8 C5:4 D5:4 | E5:12 r:4 | D5:6 C5:2 A4:8 | G4:4 F4:8 r:4 | F4:8 A4:4 C5:4 | D5:12 r:4 | E5:6 C5:2 G4:4 E4:4 | A4:14 r:2`) };
  function mine(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 8, sx = c.dsd, C = MN.ch[bar], t = c.t, two = n % 16 > 7; if (!I.kalimba) return;
    if (q === 0) { I.sub(t, C[0] - 12, sx * 11, w * 0.6); if (bar % 2 === 0) I.pad(t, C, sx * 31, w * 0.55, undefined, 0.45); }
    { const k = [0, 3, 6, 10, 13].indexOf(q); if (k >= 0 && !(two && k % 2)) { const m = C[1 + (k * 2 + n) % 3] + 12 + (k === 3 ? 12 : 0); for (let j = 0; j < 4; j++) I.kalimba(t + j * sx * 3, m, w * Math.pow(0.52, j) * (k ? 0.75 : 1)); } }
    if (q % 8 === 0 || q % 8 === 2) I.clack(t, w * (q % 8 ? 0.22 : 0.34)); if ((q === 4 || q === 7) && bar % 4 !== 3) for (let j = 0; j < 3; j++) I.metal(t + j * sx * 2, 81, w * 0.24 * Math.pow(0.45, j), undefined, 0.12);
    if (two) for (const [p, m, l] of MN.lead[bar]) if (p === q && I.glow) I.glow(t, m, l * sx, w * 0.75);
    if (I.drops && Math.random() < 0.13) I.drops(t + Math.random() * sx, w * (0.5 + Math.random()), undefined, C[Math.floor(Math.random() * 4)] + 36);
  }
  // THE CRYSTAL CAVE: glass. Two music boxes in different counts of notes, one in fives and one in eights, over voices that hardly move
  const CY = { ch: [[50, 57, 62, 66, 69, 76], [52, 56, 59, 64, 68, 71], [47, 54, 61, 66, 69, 73], [45, 52, 57, 61, 66, 68]], tune: line(`F#5:6 A5:2 C#6:8 | r:8 E6:4 C#6:4 | B5:6 G#5:2 E5:8 | r:16 | D5:4 F#5:4 A5:4 C#6:4 | E6:12 r:4 | C#6:6 B5:2 A5:4 G#5:4 | F#5:14 r:2`) };
  function crystal(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 8, sx = c.dsd, C = CY.ch[bar >> 1], t = c.t; if (!I.musicbox) return;
    if (q === 0 && bar % 2 === 0) { I.choir(t, C.slice(1, 4), sx * 31, w * 0.55); I.sub(t, C[0] - 12, sx * 24, w * 0.45); }
    if (c.idx % 2 === 0) { const k = (c.idx / 2) % 5; I.glock(t, C[1 + k] + 12, w * (k ? 0.3 : 0.5)); } if (c.idx % 3 === 0) { const k = (c.idx / 3) % 8; I.musicbox(t, C[[1, 3, 5, 4, 2, 4, 3, 5][k]] + 24, w * 0.22); }
    for (const [p, m, l] of CY.tune[bar]) if (p === q) { I.bell(t, m, w * 0.6, undefined, 2.6); I.musicbox(t, m, w * 0.8); if (l > 5) I.musicbox(t + sx * 3, m + 12, w * 0.3); }
    if (I.drops && Math.random() < 0.1) I.drops(t + Math.random() * sx, w * (0.5 + Math.random()), undefined, C[Math.floor(Math.random() * 6)] + 24);
  }
  // THE LIBRARY: hush. A celesta that thinks between its phrases, a clock, a page
  const LB = line(`A5:4 F5:4 D6:8 | r:16 | C6:4 A5:4 E5:8 | r:16 | Bb5:3 A5:3 G5:2 D5:8 | r:16 | E5:4 G5:4 C#6:8 | D6:16`), LC = [[62, 69], [58, 65], [60, 67], [57, 64], [55, 62], [58, 65], [57, 64], [50, 62]];
  function library(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 8, sx = c.dsd; if (!I.musicbox) return;
    for (const [p, m, l] of LB[bar]) if (p === q) { I.glock(c.t, m, w * 0.55); I.musicbox(c.t, m, w * 0.7); } if (q === 8 && bar % 2) for (const m of LC[bar]) I.musicbox(c.t, m + 12, w * 0.35);
    if (q % 8 === 0) I.woodblock(c.t, q ? 88 : 92, w * 0.22);
    if (q === 4 && n % 3 === 1) { I.brush(c.t, w * 0.8, undefined, true); I.rim(c.t + 0.22, w * 0.10); }      // (a page turned)
  }
  return { S, update, step, draw, march, rink, salon, fair, underground, arcade, cinema, museum, baths, diner, library, castle, quarry, mine, crystal, shell };
})();
