// ============================================================
//  WEATHER — clear, clouds, rain, fog and snow, drifting from one to the next every few minutes (or whatever the pause
//  menu says). Rain and snow know what is over them: a map of the city from straight above (paint.js, `sky`) keeps the
//  ground dry under roofs, awnings, bridges and trees. The band plays along (rain on a piano, a hush in the snow).
//  The year turns too: every night the city's calendar moves on a season (or stays on the one the pause menu says). Trees,
//  grass, mountains and what drifts down from the trees follow (uSeas in paint.js). Snow only comes by itself in winter.
// ============================================================
const WX = (() => {
  const KINDS = {
    clear: { cloud: 0, rain: 0, snow: 0, fog: 0, wind: 0.25 }, cloud: { cloud: 0.75, rain: 0, snow: 0, fog: 0.04, wind: 0.5 }, rain: { cloud: 1, rain: 1, snow: 0, fog: 0.12, wind: 0.6 },
    storm: { cloud: 1, rain: 1.5, snow: 0, fog: 0.16, wind: 1 }, fog: { cloud: 0.35, rain: 0, snow: 0, fog: 1, wind: 0.08 }, snow: { cloud: 0.7, rain: 0, snow: 1, fog: 0.2, wind: 0.3 },
  };
  // (what follows what, and how likely)
  const NEXT = { clear: [['cloud', 3], ['rain', 3], ['fog', 2], ['snow', 4]], cloud: [['rain', 4], ['storm', 1.5], ['clear', 3], ['snow', 3]], rain: [['clear', 5], ['storm', 1.5], ['cloud', 1], ['fog', 1]], storm: [['rain', 3], ['clear', 3]], fog: [['clear', 4], ['cloud', 1], ['snow', 1]], snow: [['clear', 4], ['cloud', 2]] };
  const S = { kind: 'clear', mode: 'auto', left: 200, cloud: 0, rain: 0, snow: 0, fog: 0, wind: 0.25, wet: 0, white: 0, bow: 0, flash: 0, cover: 0, boom: 0, next: 9, blown: 0 };
  let rr = Math.random, fall = null, over = null, trail = null, tq = null;
  const ease = (a, b, s, dt) => a + (b - a) * (1 - Math.exp(-dt / s));
  function to(kind, snap) { S.kind = kind; S.left = 130 + rr() * 150 + (kind === 'clear' ? 60 : 0); if (snap) { const K = KINDS[kind]; for (const k of ['cloud', 'rain', 'snow', 'fog', 'wind']) S[k] = K[k]; S.wet = K.rain ? 1 : 0; S.white = K.snow; } }
  function set(mode, snap = false) { S.mode = mode; if (mode !== 'auto') to(mode, snap); else S.left = Math.min(S.left, 60); }
  function next() { const L = NEXT[S.kind].filter(([k]) => k !== 'snow' || season() === 'winter'); let q = rr() * L.reduce((a, l) => a + l[1], 0); for (const [k, w] of L) if ((q -= w) <= 0) return to(k); to('clear'); }

  // ---------- the year ----------
  const YEAR = ['spring', 'summer', 'autumn', 'winter']; let yearMode = 'auto', yearFast = 0;
  const season = () => yearMode !== 'auto' ? yearMode : YEAR[(1 + (EV.S.day || 0)) % 4];      // (the first day is a summer's day)
  function year(mode) { yearMode = mode; yearFast = 6; }
  function turn(dt) { const s = season(), v = Paint.X.uSeas.value, k = 1 - Math.exp(-dt / (yearFast > 0 ? 0.9 : 16)); yearFast -= dt; v.x += ((s === 'spring' ? 1 : 0) - v.x) * k; v.y += ((s === 'autumn' ? 1 : 0) - v.y) * k; v.z += ((s === 'winter' ? 1 : 0) - v.z) * k; for (const q of ['x', 'y', 'z']) if (v[q] < 0.002) v[q] = 0; else if (v[q] > 0.998) v[q] = 1; }

  // ---------- each frame ----------
  function update(dt, pos) {
    if (S.mode === 'auto' && Game.state === 'play') { S.left -= dt; if (S.left <= 0) next(); }
    const K = KINDS[S.kind]; for (const k of ['cloud', 'rain', 'snow', 'fog', 'wind']) S[k] = ease(S[k], K[k], k === 'cloud' ? 9 : k === 'rain' ? 12 : 14, dt); S.blown += S.wind * dt;
    // the ground is wet a while after the rain; snow settles slowly and melts slowly (rain takes it away)
    S.wet = U.clamp(S.wet + dt * (S.rain > 0.15 ? 0.03 + S.rain * 0.05 : -0.011 * (1 + (1 - S.cloud))), 0, 1); S.white = U.clamp(S.white + dt * (S.snow > 0.3 ? 0.013 * S.snow : -0.006 - S.rain * 0.05), 0, 1);
    // rain stops, sun comes out: a rainbow for a minute or two
    const sun = U.clamp(Math.sin(Sky.phase * Math.PI * 2 - Math.PI / 2) * 6, 0, 1), want = S.wet > 0.25 && S.rain < 0.45 && S.cloud < 0.7 && S.white < 0.1 ? sun : 0; S.bow = ease(S.bow, want, want > S.bow ? 6 : 12, dt);
    // lightning, then thunder after a while
    S.flash = Math.max(0, S.flash - dt * 4.5); if (S.rain > 1.2 && Game.state === 'play') { S.next -= dt; if (S.next < 0) { S.next = 9 + rr() * 16; S.flash = 1; S.boom = 0.6 + rr() * 2.6; setTimeout(() => { S.flash = Math.max(S.flash, 0.7); }, 110); } }
    if (S.boom > 0 && (S.boom -= dt) <= 0) Ambience.thunder(0.6 + rr() * 0.6);
    const W = Game.W; if (W && pos && ((S.ct = (S.ct || 0) - dt) < 0)) { S.ct = 0.3; const g = W.groundAt(pos.x, pos.z, pos.y + 70); S.under = g.y > pos.y + 2 ? 1 : 0; } S.cover = ease(S.cover, S.under || W.inside || (Game.cam && Game.cam.indoor) ? 1 : 0, 0.4, dt);
    freeze(dt, pos);
    if (!Paint.on) return; turn(dt); drifting(dt, pos); const X = Paint.X; X.uWet.value = S.wet; X.uSnow.value = S.white; X.uRain.value = S.rain * (1 - 0) ; X.uOver.value = S.cloud; X.uMist.value = 0.075 * S.fog * S.fog + 0.0012 * S.rain + 0.0016 * S.snow; X.uBow.value = S.bow * 0.5; X.uFlash.value = S.flash;
    Paint.skyOn = S.wet > 0.01 || S.white > 0.01 || S.rain > 0.02 || S.snow > 0.02;
  }
  // the forest pond freezes over once the snow lies deep; it holds for as long as anyone stands on it
  function freeze(dt, pos) {
    const W = Game.W; if (!W || !W.pond || !W.pondMesh || !Paint.on) return; const P = W.pond, I = W.ice || (W.ice = { x: P.x, z: P.z, r: P.r * 0.7, y: P.y + 0.1, k: 0, solid: false, hit: { ice: true } });
    const me = pos && Math.hypot(pos.x - I.x, pos.z - I.z) < I.r + 1 && Math.abs(pos.y - I.y) < 14, want = S.white > (I.solid ? 0.35 : 0.72) || (me && I.solid) ? 1 : 0;
    if (I.k !== want) { I.k = U.clamp(I.k + (want ? dt / 7 : -dt / 14), 0, 1); W.pondMesh.position.y = P.y + 0.1 * I.k; if (Paint.on) Paint.X.uIce.value.set(I.x, I.z, I.r, I.k); }
    // lanterns round the rink, put out once the ice holds
    if (I.solid && !I.lan) { const n = 22, g = new THREE.Group(), f = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), n), b = new THREE.InstancedMesh(mergeParts([[new THREE.CylinderGeometry(0.22, 0.24, 0.08, 8), new THREE.Matrix4().makeTranslation(0, -0.25, 0), '#3a3550'], [new THREE.ConeGeometry(0.26, 0.2, 8), new THREE.Matrix4().makeTranslation(0, 0.31, 0), '#3a3550']]), new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true }), n), m = new THREE.Matrix4();
      for (let i = 0; i < n; i++) { const a = i / n * 6.28319; m.makeTranslation(I.x + 3 + Math.cos(a) * 33.5, I.y + 0.29, I.z + 32 + Math.sin(a) * 23.5); f.setMatrixAt(i, m); b.setMatrixAt(i, m); } f.frustumCulled = b.frustumCulled = false; g.add(f, b); W.group.add(g); I.lan = g; I.glow = f.material.color; }
    if (I.lan) { I.lan.visible = I.solid; const k = Paint.on ? Paint.X.uLampK.value : Sky.night; I.glow.setRGB(0.86 + 0.5 * k, 0.74 + 0.22 * k, 0.60 - 0.12 * k); }
    I.solid = I.k > 0.98 || (I.solid && I.k > 0.9 && me);
  }
  const onIce = (x, z) => { const I = Game.W && Game.W.ice; return !!(I && I.solid && (x - I.x) * (x - I.x) + (z - I.z) * (z - I.z) < I.r * I.r); };
  // the sky's colours go grey (called by sky.js on its keyframe colours)
  const _g = new THREE.Color(), TINT = { top: '#a9b9d2', mid: '#bccadb', hor: '#d5dce2', low: '#a8b2c0', cloud: '#e6eaee', fog: '#ccd5dd', hemiC: '#e8eef6', hemiG: '#a0a0a0', sunC: '#e6eaf0' };
  function grey(k) { const c = S.cloud * 0.86; if (c < 0.01 && S.white < 0.01) return; for (const n in TINT) { const q = k[n], l = q.r * 0.3 + q.g * 0.59 + q.b * 0.11; _g.set(TINT[n]).multiplyScalar(l * (n === 'top' ? 1.35 : n === 'cloud' ? 0.86 : 1.02)); if (S.rain > 0) _g.multiplyScalar(1 - 0.14 * Math.min(1, S.rain)); q.lerp(_g, c); } }

  // ---------- what falls: drawn over the finished picture, behind whatever is nearer ----------
  function build() {
    const n = U.isTouch ? 1500 : 2600, P = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) P[i] = rr();
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.instanceCount = n;
    const X = Paint.X, u = { uT: X.uT, uCam: X.uCam, uSkyT: X.uSkyT, uSkyM: X.uSkyM, uShadeC: X.uShadeC, uSunC: X.uSunC, uRes: X.uRes, uNight: X.uNight, uLampK: X.uLampK, uLamps: X.uLamps, tD: { value: null }, uNear: { value: 0.25 }, uFarP: { value: 9000 }, uR: { value: 0 }, uS: { value: 0 }, uW: { value: 0 }, uBlown: { value: 0 }, uFlash: X.uFlash };
    fall = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 iP; uniform float uT, uR, uS, uW, uBlown; uniform vec3 uCam; uniform highp sampler2D uSkyT; uniform mat4 uSkyM; varying float vA, vZ, vSnow; varying vec2 vQ; varying vec3 vP;
void main(){ float sn = step(iP.w, uS/(uS+uR+.0001)); vSnow = sn; float amt = max(uR/1.5, uS); vec3 B = sn > .5 ? vec3(26.,16.,26.) : vec3(34.,24.,34.); float sp = sn > .5 ? 1.2+iP.w*.9 : 19.+iP.x*5.; vec3 way = sn > .5 ? vec3(1.6,0.,.8) : vec3(3.4,0.,1.2), wind = way*uW;      // (uBlown: how far the wind has carried things so far, added up frame by frame, so a change of wind never makes them jump)
 vec3 q = iP.xyz*B + vec3(0.,-sp*uT,0.) + way*uBlown; if (sn > .5) q += vec3(sin(uT*.9+iP.x*40.)*.5,0.,cos(uT*.7+iP.z*40.)*.5);
 q = mod(q-uCam, B)-B*.5; q.y += B.y*.18; vec3 p = uCam+q; float keep = step(fract(iP.w*17.3+iP.x), amt);
 vec4 s = uSkyM*vec4(p,1.); vec3 c = s.xyz*.5+.5; if (max(abs(s.x),abs(s.y)) < .99 && c.z > texture2D(uSkyT,c.xy).r+.0004) keep = 0.;
 vec3 v = normalize(q), d = sn > .5 ? normalize(cross(v, vec3(.31,.2,.9))) : normalize(vec3(0.,sp,0.)-wind), sd = normalize(cross(d, v)); float D = length(q), w = sn > .5 ? .021+.018*iP.z : .0065+D*.00055, l = sn > .5 ? w*2. : .55+.35*iP.z;
 vec3 up = sn > .5 ? normalize(cross(sd,v)) : d; vec3 o = p + sd*position.x*w + up*(position.y-(sn > .5 ? .5 : 0.))*l; vP = p; vQ = vec2(position.x, position.y*2.-1.);
 vec4 m = viewMatrix*vec4(o,1.); vZ = -m.z; vA = keep*smoothstep(.5,1.6,D)*(1.-smoothstep(B.x*.36,B.x*.5,length(q.xz))); gl_Position = projectionMatrix*m; if (keep < .5) gl_Position = vec4(2.,2.,2.,1.); }`,
      fragmentShader: `uniform vec3 uShadeC, uSunC; uniform highp sampler2D tD; uniform vec2 uRes; uniform float uNear, uFarP, uNight, uLampK, uFlash; uniform vec4 uLamps[8]; varying float vA, vZ, vSnow; varying vec2 vQ; varying vec3 vP;
void main(){ float z = texture2D(tD, gl_FragCoord.xy/uRes).r, d = (uNear*uFarP)/(uFarP-z*(uFarP-uNear)); if (d < vZ) discard; float a = vSnow > .5 ? 1.-smoothstep(.55,1.,length(vQ)) : (1.-abs(vQ.x))*smoothstep(-1.,.6,vQ.y)*.5; vec3 c = mix(uShadeC, uSunC, .5)*(vSnow > .5 ? 1.12 : 1.05)+uFlash*.4;
 if (uLampK > .02) { float L = 0.; for (int i=0;i<8;i++) { float k = max(0.,1.-distance(uLamps[i].xyz,vP)/uLamps[i].w); L += k*k; } c += vec3(1.5,1.,.5)*min(L,1.)*uLampK; a *= 1.+L; } gl_FragColor = vec4(c, a*vA*(vSnow > .5 ? .95 : .62)); }` }));
    fall.frustumCulled = false; if (!over) over = new THREE.Scene(); over.add(fall);
  }
  // leaves and petals coming down near the trees, turning over as they go
  let drift = null; const D = { k: 0, t: 0, near: 0 };
  function buildDrift() {
    const n = U.isTouch ? 150 : 260, P = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) P[i] = rr();
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, 0.55, 0, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, -0.55, 0], 3)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.instanceCount = n; const X = Paint.X;
    drift = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: X.uT, uCam: X.uCam, uSeas: X.uSeas, uShadeC: X.uShadeC, uSunC: X.uSunC, uRes: X.uRes, uK: { value: 0 }, uBlown: { value: 0 }, tD: { value: null }, uNear: { value: 0.25 }, uFarP: { value: 9000 } },
      vertexShader: `attribute vec4 iP; uniform float uT, uK, uBlown; uniform vec3 uCam; uniform vec4 uSeas; varying float vZ, vA, vL; varying vec3 vC;
void main(){ vec3 B = vec3(44.,17.,44.); float sp = .55+.5*iP.w, fa = step(uSeas.x,uSeas.y); vec3 q = iP.xyz*B + vec3(2.1*uBlown,-sp*uT*(.6+.6*fa),.9*uBlown) + vec3(sin(uT*.8+iP.x*40.)*.9,0.,cos(uT*.63+iP.z*50.)*.9); q = mod(q-uCam,B)-B*.5; q.y += 3.;
 float an = uT*(1.1+2.*iP.x)+iP.w*30., bn = uT*(.8+1.6*iP.z)+iP.y*20., s = mix(.045,.075,fa)*(.8+.5*iP.w); vec3 l = position*s; l = vec3(l.x*cos(an)-l.y*sin(an), l.x*sin(an)+l.y*cos(an), 0.); l = vec3(l.x, l.y*cos(bn), l.y*sin(bn)); vec4 m = viewMatrix*vec4(uCam+q+l,1.); vZ = -m.z; float D = length(q);
 vA = step(fract(iP.w*17.3+iP.x), uK*max(uSeas.x,uSeas.y))*smoothstep(.6,1.8,D)*(1.-smoothstep(15.,21.,length(q.xz))); vL = .5+.5*sin(bn); vC = fa > .5 ? (iP.x < .35 ? vec3(.90,.62,.18) : iP.x < .62 ? vec3(.85,.42,.15) : iP.x < .8 ? vec3(.70,.26,.15) : vec3(.60,.42,.22)) : (iP.x < .6 ? vec3(.99,.76,.84) : vec3(1.,.95,.95)); gl_Position = vA < .01 ? vec4(2.,2.,2.,1.) : projectionMatrix*m; }`,
      fragmentShader: `uniform vec3 uShadeC, uSunC; uniform highp sampler2D tD; uniform vec2 uRes; uniform float uNear, uFarP; varying float vZ, vA, vL; varying vec3 vC; void main(){ float z = texture2D(tD, gl_FragCoord.xy/uRes).r; if ((uNear*uFarP)/(uFarP-z*(uFarP-uNear)) < vZ) discard; gl_FragColor = vec4(vC*mix(uShadeC,uSunC,.35+.65*vL), vA); }` }));
    drift.frustumCulled = false; if (!over) over = new THREE.Scene(); over.add(drift);
  }
  function drifting(dt, pos) {
    if ((D.t -= dt) < 0) { D.t = 0.7; let n = 0; if (pos && Game.W.treeList) for (const t of Game.W.treeList) if (Math.abs(t[0] - pos.x) < 32 && Math.abs(t[2] - pos.z) < 32 && ++n > 6) break; D.near = Math.min(1, n / 5) * (S.cover > 0.5 && Game.cam.indoor ? 0 : 1); }
    D.k = ease(D.k, D.near * (0.35 + 0.65 * Math.min(1, S.wind * 1.4)), 2.5, dt);
  }
  // (cam: the unshaken camera; z: the picture's depth)
  function draw(R, cam, z) {
    if (Game.state === 'title' && Game.W && cam.position.y > 150) return; const wet = S.rain > 0.02 || S.snow > 0.02, dr = D.k > 0.03 && Math.max(Paint.X.uSeas.value.x, Paint.X.uSeas.value.y) > 0.05; if (!wet && !dr) return;
    if (dr && !drift) buildDrift(); if (drift) { drift.visible = dr; if (dr) { const u = drift.material.uniforms; u.tD.value = z; u.uNear.value = cam.near; u.uFarP.value = cam.far; u.uK.value = D.k; u.uBlown.value = S.blown; } }
    if (!fall) build(); fall.visible = wet;
    const u = fall.material.uniforms; u.tD.value = z; u.uNear.value = cam.near; u.uFarP.value = cam.far; u.uR.value = S.rain; u.uS.value = S.snow; u.uW.value = S.wind; u.uBlown.value = S.blown; const ac = R.autoClear; R.autoClear = false; R.render(over, cam); R.autoClear = ac;
  }

  // ---------- tracks in the snow: a 160 m tile of the ground that repeats; what you and the others press down fills in again ----------
  const TS = 160;
  function tracks(R, me) {
    if (S.white < 0.04) return;
    if (!trail) {
      trail = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); Paint.X.uTrail.value = trail.texture; R.setRenderTarget(trail); const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); R.setClearColor(0, 0); R.clear(true, false, false); R.setClearColor(cc, ca);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(200 * 3), 3).setUsage(THREE.DynamicDrawUsage)); const ad = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
      const pts = new THREE.Points(g, new THREE.ShaderMaterial({ ...ad, blendEquation: THREE.AddEquation, vertexShader: 'varying float vK; void main(){ vK = position.z; gl_Position = vec4(position.xy,0.,1.); gl_PointSize = 1.5+abs(vK)*4.; }', fragmentShader: 'varying float vK; void main(){ float d = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vec3((1.-smoothstep(.4,1.,d))*.6),0.); }' })); pts.frustumCulled = false;
      const fade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...ad, blendEquation: THREE.ReverseSubtractEquation, vertexShader: 'void main(){ gl_Position = vec4(position.xy,0.,1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(vec3(1./255.),0.); }' })); fade.frustumCulled = false;
      tq = { pts, fade, s1: new THREE.Scene(), s2: new THREE.Scene(), c: new THREE.Camera(), n: 0, last: new Map(), f: 0 }; tq.s1.add(pts); tq.s2.add(fade);
    }
    const P = tq.pts.geometry.attributes.position; let n = 0; const cl = v => ((v / TS % 1) + 1) % 1 * 2 - 1;
    const add = (id, x, z, k) => { const l = tq.last.get(id); if (l) { const d = Math.hypot(x - l[0], z - l[1]); if (d < 0.07) return; if (d < 3) { const m = Math.min(14, Math.ceil(d / 0.12)); for (let i = 1; i <= m && n < 200; i++) P.setXYZ(n++, cl(l[0] + (x - l[0]) * i / m), cl(l[1] + (z - l[1]) * i / m), k); } l[0] = x; l[1] = z; } else tq.last.set(id, [x, z]); };
    if (me) { const c = Math.cos(me.yaw) * 0.14, s = -Math.sin(me.yaw) * 0.14; if (me.on) { add('l', me.x + c, me.z + s, 0.05); add('r', me.x - c, me.z - s, 0.05); } else { tq.last.delete('l'); tq.last.delete('r'); } }
    for (const [id, x, z, k] of Life.feet ? Life.feet() : []) { if (n > 180) break; add(id, x, z, k); }
    const slow = ++tq.f % 24 === 0; if (!n && !slow) return; R.setRenderTarget(trail); const ac = R.autoClear; R.autoClear = false; P.needsUpdate = true; tq.pts.geometry.setDrawRange(0, n); if (n) R.render(tq.s1, tq.c); if (slow) R.render(tq.s2, tq.c); R.autoClear = ac;
  }

  // ---------- the band in the weather ----------
  const music = { v: 1, step(c, bar) {
    const E = Sound._E, I = E.I, r = S.rain, s = S.snow * (0.4 + 0.6 * S.white), f = S.fog; music.v = 1 - 0.16 * Math.min(1, r) - 0.24 * Math.min(1, s) - 0.14 * f; if (!I.piano) return;
    if (typeof EV !== 'undefined') EV.step(c, bar);
    const dry = S.cover * 0.5;
    // rain: chord notes falling on the piano, more of them the harder it rains; the drops themselves, on their own time
    if (r > 0.12) { if (Math.random() < 0.09 * r && c.ds % 2 === 0) I.piano(c.t, [E.chord(4, 1)[Math.floor(Math.random() * 4)] + (Math.random() < 0.35 ? 12 : 0)], 0.9, 0.32 + Math.random() * 0.2); if (Math.random() < 0.4 * r) I.drops(c.t + Math.random() * c.dsd, 0.65 * r * (1 - dry)); if (c.ds === 0 && c.di % 32 === 0) I.strings(c.t, E.chord(3, 0), c.dsd * 31, 0.42 * Math.min(1, r)); }
    // snow: a music box and small bells far apart, a sleigh bell on the beat
    if (s > 0.12) { if (c.ds === 0) I.tamb(c.t, 0.26 * s); if (c.ds === 2 && Math.random() < 0.5) I.tamb(c.t, 0.1 * s); if (c.ds % 2 === 0 && Math.random() < 0.13 * s) I.musicbox(c.t, E.chord(4, 2)[Math.floor(Math.random() * 4)], 0.56); if (c.ds === 0 && c.di % 32 === 16) I.choir(c.t, E.chord(3, 0), c.dsd * 15, 0.52 * s); }
    // fog: a foghorn down on the lake, slow glass
    if (f > 0.4) { if (c.ds === 0 && c.di % 128 === 32) I.foghorn(c.t, 0.4 * f); if (c.ds === 0 && Math.random() < 0.12 * f) I.bell(c.t, E.deg([0, 4, 7, 9][Math.floor(Math.random() * 4)], 1), 0.22, undefined, 3.2); }
  } };
  return { S, KINDS, onIce, set, season, year, update, grey, draw, tracks, music, get list() { return Object.keys(KINDS); } };
})();

// ---------- the sounds around you: rain, wind, the shore, crickets keeping time, gulls ----------
const Ambience = (() => {
  let E = null, ctx = null, beds = null, t2 = 0, gu = 6;
  function bed(rate, chain) { const s = ctx.createBufferSource(); s.buffer = E.noiseBuf; s.loop = true; s.playbackRate.value = rate; let n = s; const F = chain.map(([type, f, q]) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; n.connect(b); n = b; return b; }); const g = ctx.createGain(); g.gain.value = 0; n.connect(g); g.connect(E.sfxOut); s.start(0, Math.random()); return { g: g.gain, F }; }
  function start() { E = Sound._E; ctx = E.ctx; if (!ctx) return; beds = { rain: bed(1, [['highpass', 900, 0.5], ['lowpass', 7500, 0.4]]), patter: bed(0.5, [['bandpass', 700, 0.6], ['lowpass', 2200, 0.5]]), wind: bed(0.7, [['bandpass', 380, 1.4]]), shore: bed(0.6, [['lowpass', 900, 0.4], ['highpass', 90, 0.5]]) }; }
  function update(dt, pos) {
    if (!beds) { if (Sound.ready) start(); return; } const S = WX.S, t = ctx.currentTime, u = Game.t, cov = S.cover, set = (b, v, k = 0.25) => b.g.setTargetAtTime(v, t, k);
    set(beds.rain, S.rain * 0.05 * (1 - cov * 0.75)); set(beds.patter, S.rain * (0.05 + cov * 0.10)); beds.rain.F[1].frequency.setTargetAtTime(7500 - cov * 5200, t, 0.3);
    const gust = 0.5 + 0.5 * Math.sin(u * 0.31) * Math.sin(u * 0.13 + 1), high = U.clamp((pos.y - 25) / 70, 0, 1), fly = Glide.k * U.clamp(Glide.spd / 14, 0.5, 1.5), w = (S.wind * 0.55 + high * 0.35) * gust * (1 - cov * 0.8) * (1 - 0.6 * Glide.k) + fly * 0.62; set(beds.wind, w * 0.075, fly > 0.1 ? 0.25 : 0.6); beds.wind.F[0].frequency.setTargetAtTime((260 + 420 * gust * (0.5 + S.wind * 0.5)) * (1 - Glide.k) + Glide.k * (300 + 34 * Math.max(0, Glide.spd - 6)), t, fly > 0.1 ? 0.3 : 0.8);
    const near = U.clamp(1 - (shoreZ(pos.x) - pos.z) / 130, 0, 1); set(beds.shore, near * near * (0.035 + 0.045 * Math.pow(0.5 + 0.5 * Math.sin(u * 0.75), 2)), 0.4);
    if ((gu -= dt) < 0) { gu = 5 + Math.random() * 14; const k = Math.max(near, (Game.weights || {}).docks || 0) * (1 - (Sky.night || 0)) * (1 - S.rain); if (k > 0.3 && !cov) gull(0.6 * k); }
  }
  function gull(v) { const t = ctx.currentTime + 0.02, n = 2 + Math.floor(Math.random() * 3), p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = Math.random() * 1.6 - 0.8; p.connect(E.sfxOut); for (let i = 0; i < n; i++) { const q = t + i * 0.34, g = E.gain(p, 0), o = E.osc('sawtooth', 1150, q, 0.3, E.filt('bandpass', 2300, 3, g)); E.env(g, q, 0.04, 0.05 * v, 0.2); o.frequency.linearRampToValueAtTime(1700, q + 0.07); o.frequency.exponentialRampToValueAtTime(900, q + 0.28); } }
  // crickets chirp on the beat: three quick pulses, each cricket at its own pitch
  function crickets(c) {
    if (!beds || c.ds % 2) return; const w = E.REC, k = (w.park.w + w.obs.w + w.lake.w * 0.7 + w.oldtown.w * 0.4) * U.clamp((Sky.night - 0.4) * 2, 0, 1) * (1 - Math.min(1, WX.S.rain * 2)) * (1 - WX.S.white); if (k < 0.1) return;
    for (let j = 0; j < 2; j++) if (Math.random() < 0.42 * k) { const f = 4100 + (c.di * 7 + j * 3) % 5 * 160, p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = ((c.di * 13 + j * 7) % 11) / 5.5 - 1; p.connect(E.sfxOut); for (let i = 0; i < 3; i++) { const t = c.t + j * c.dsd + i * 0.028, g = E.gain(p, 0); E.env(g, t, 0.004, 0.014 * k, 0.016); E.osc('sine', f, t, 0.024, g); } }
  }
  function thunder(v) {
    if (!beds) return; const t = ctx.currentTime + 0.02, g = E.gain(E.sfxOut, 0), f = E.filt('lowpass', 900, 0.4, g); f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(110, t + 2.2); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5 * v, t + 0.05); for (const [a, b] of [[0.3, 0.2], [0.5, 0.42], [0.9, 0.16], [1.3, 0.28], [2.0, 0.1], [3.4, 0.0001]]) g.gain.linearRampToValueAtTime(b * v, t + a); const s = ctx.createBufferSource(); s.buffer = E.noiseBuf; s.loop = true; s.playbackRate.value = 0.45; s.connect(f); s.start(t); s.stop(t + 3.5);
  }
  return { update, crickets, thunder, gull };
})();
