// ============================================================
//  SHORE — where the lake meets the land: small waves run up the sand and slide back, wet sand, clear shallow water.
//  One strip along the waterline (and round the isle, and the forest pond, where the water hardly moves), see-through, lit like
//  the ground it lies on. It knows, at every spot, how far it is to the waterline: positive out on the water, negative on land.
//  (Before: a flat white band beside a flat brown one, each with an ink line round it, day and night alike.)
// ============================================================
const Shore = (() => {
  const OFF = [-8, -6, -4.5, -3.3, -2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.6, 3.8, 5.2, 7, 9.5, 12.5];
  // P: points along the waterline, [x, z, nx, nz] with the normal out to the water; level: the water's height
  function strip(O, P, level, loop, calm, lift = 0, ends = [1, 1], from = 0) {      // (lift: a path laid on the ground there, right to the water)
    const N = P.length, M = OFF.length, base = O.pos.length / 3; let run = from;
    for (let i = 0; i < N + (loop ? 1 : 0); i++) {
      const [x, z, nx, nz] = P[i % N]; if (i) { const q = P[(i - 1) % N]; run += Math.hypot(x - q[0], z - q[1]); }
      const H = OFF.map(d => terrainAt(x + nx * d, z + nz * d) - level + lift), k0 = OFF.indexOf(-3.3), k1 = OFF.indexOf(3.8), slope = Math.max(0.05, (H[k0] - H[k1]) / (OFF[k1] - OFF[k0])), end = loop ? 1 : U.clamp(Math.min(ends[0] ? i : 9, ends[1] ? N - 1 - i : 9) / 4, 0, 1);
      for (let k = 0; k < M; k++) { O.pos.push(x + nx * OFF[k], level + Math.max(H[k], 0) + 0.045, z + nz * OFF[k]); O.d.push(U.clamp(-H[k] / slope, -30, 30)); O.u.push(run, end * (k === 0 || k === M - 1 ? 0 : 1), calm); }
      if (i) for (let k = 0; k < M - 1; k++) { const a = base + (i - 1) * M + k, b = a + 1, c = base + i * M + k, d = c + 1; O.idx.push(a, b, c, b, d, c); }
    }
  }
  const zero = (f, a, b) => { if (f(a) <= 0 || f(b) >= 0) return null; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; } return (a + b) / 2; };
  const smooth = (R, loop, w = 2) => R.map((v, i) => { let s = 0, n = 0; for (let k = -w; k <= w; k++) { const q = loop ? R[(i + k + R.length) % R.length] : R[i + k]; if (q !== undefined) { s += q; n++; } } return s / n; });
  // round a pool or an island: from the middle, how far out the water's edge is in each direction
  function ring(cx, cz, level, r0, r1, n, out) {
    const R = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let r = null; for (let q = r0; q < r1 && r === null; q += 2) r = zero(t => (terrainAt(cx + c * t, cz + s * t) - level) * out, q, q + 2); if (r === null) return null; R.push(r); }
    const S = smooth(R, true), P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, z = (i - 1 + n) % n / n * Math.PI * 2, p = [cx + Math.cos(b) * S[(i + 1) % n], cz + Math.sin(b) * S[(i + 1) % n]], q = [cx + Math.cos(z) * S[(i - 1 + n) % n], cz + Math.sin(z) * S[(i - 1 + n) % n]], tx = p[0] - q[0], tz = p[1] - q[1], L = Math.hypot(tx, tz); P.push([cx + Math.cos(a) * S[i], cz + Math.sin(a) * S[i], tz / L * out, -tx / L * out]); }
    return P;
  }
  const VERT = 'attribute float aD; attribute vec3 aU; varying float vD; varying vec3 vU; varying vec3 vFW; void main(){ vD = aD; vU = aU; vFW = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }';
  const BODY = `
  vec3 w = vFW, n = vec3(0.,1.,0.); vec2 p = w.xz; float calm = vU.z, dist = distance(w,uCam), n1 = vn(p*.21), n2 = vn(p*.8+5.), n3 = vn(p*2.6+vec2(uT*.05,0.)), D = vD+(n2-.5)*.7;
  vec4 C = vec4(0.); vec3 LI = light(vec3(.6), n, w)/.6;      // (the light here, once for all three)
  #define OVER(col, al) { float q_ = clamp(al,0.,1.), a_ = q_+C.a*(1.-q_); C = vec4(((col)*q_+C.rgb*C.a*(1.-q_))/max(a_,.0001), a_); }
  // the bottom seen through the shallows, then nothing but water
  { float s = smoothstep(7.5,.0,vD+(n1-.5)*2.5)*step(0.,vD); vec3 bed = LI*mix(vec3(.52,.44,.30), vec3(.70,.74,.58), smoothstep(.0,1.6,vD)); if (vD > -.4) { C.rgb = bed; C.a = s*mix(mix(.72,.50,smoothstep(.0,1.6,vD)),.34,calm); } }
  float wet = 0., foam = 0., film = 0.;
  for (int k=0;k<2;k++) {
    float fk = float(k), t = uT*mix(.105,.05,calm)+fk*.5+.55*vn(vec2(vU.x*.018,fk*9.+2.)), c = floor(t), f = t-c, r = h1(vec2(c,fk+3.)), up = mix((.7+1.5*r)*(.55+.9*vn(vec2(vU.x*.05,c*3.7+fk*11.))), .25, calm);
    // where its front is: comes in from the water, runs up the sand, slides back
    float e = f < .42 ? mix(6.5,0.,1.-pow(1.-f/.42,1.35)) : f < .62 ? -up*sin((f-.42)/.20*1.5708) : -up*(1.-1.6*pow((f-.62)/.38,1.6));
    e += (vn(vec2(vU.x*.16,c+fk*5.))-.5)*1.5*mix(1.,.3,calm); float in_ = smoothstep(.02,.30,f), out_ = 1.-smoothstep(.60,.97,f), x = D-e;              // x: metres behind the front, towards the water
    float seg = smoothstep(.36,.52,vn(vec2(vU.x*.075+c*7.,fk*3.+c))+.35*smoothstep(.30,.42,f)), fat = mix(.16,.34,n3)*mix(.7,1.25,smoothstep(.25,.5,f));
    float line = smoothstep(-.10,.0,x)*(1.-smoothstep(fat,fat+.12,x))*seg;
    float lace = smoothstep(.0,.2,x)*(1.-smoothstep(.5,2.6*(.5+n2),x))*smoothstep(.55,.63,vn(p*1.7+vec2(c*3.,uT*.10))*.62+vn(p*4.3-vec2(uT*.12,c))*.38)*smoothstep(.30,.5,f);
    foam = max(foam, max(line, lace*.75)*in_*out_*(1.-calm*.75)); film = max(film, smoothstep(-.05,.05,x)*step(D,.0)*smoothstep(1.,.55,f));
  }
  // sand that stays dark as far as the waves reach, and shines where the last one has just gone
  wet = smoothstep(mix(-2.9,-1.2,calm),mix(-2.1,-.5,calm),D+(n1-.5)*1.3)*(1.-smoothstep(.15,.8,vD)); wet = max(wet, film*.9);
  if (wet > .01) { float dry = 1.-min(1.,uSnow*1.6); vec3 v = normalize(w-uCam); vec3 sheen = mix(uHor,uTop,.35); vec3 s = LI*vec3(.50,.40,.26); s = mix(s, sheen*.9, (.10+.45*film)*pow(1.-max(0.,-v.y),2.2)); OVER(s, wet*mix(.62,.80,film)*mix(.45,1.,dry)*mix(1.,.6,calm)) }
  foam *= mix(.96,.55,smoothstep(40.,220.,dist)); vec3 fc = LI*vec3(.93,.96,.95); OVER(fc, foam)
  C.a *= vU.y*(1.-calm*uIce.w); if (C.a < .004) discard; gl_FragColor = C;`;
  const meshes = [];
  function init(W) {
    if (!Paint.on) return; const mat = new THREE.ShaderMaterial({ uniforms: Paint.X, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, vertexShader: VERT, fragmentShader: Paint.shaded('varying float vD; varying vec3 vU;', BODY) }); let tri = 0;
    // (in pieces, so that only those in view are drawn)
    const lay = (P, level, loop, calm, lift, ends = [1, 1], from = 0) => { const O = { pos: [], d: [], u: [], idx: [] }; strip(O, P, level, loop, calm, lift, ends, from); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(O.pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(O.d, 1)); g.setAttribute('aU', new THREE.Float32BufferAttribute(O.u, 3)); g.setIndex(O.idx); const m = new THREE.Mesh(g, mat); m.renderOrder = 4; m.userData.nomirror = true; W.group.add(m); meshes.push(m); tri += O.idx.length / 3; };
    // the beach, in runs: not under the lido's deck, nor along the harbour's quay
    let run = []; const flush = () => { if (run.length > 6) { const Z = smooth(run.map(p => p[1]), false), P = run.map(([x], i) => { const a = Math.max(0, i - 1), b = Math.min(run.length - 1, i + 1), tx = run[b][0] - run[a][0], tz = Z[b] - Z[a], L = Math.hypot(tx, tz); return [x, Z[i], -tz / L, tx / L]; }); const C = 50; let s = 0; for (let a = 0; a < P.length - 1; a += C) { const Q = P.slice(a, a + C + 1); lay(Q, 0, false, 0, 0, [a === 0 ? 1 : 0, a + C >= P.length - 1 ? 1 : 0], s); for (let k = 1; k < Q.length; k++) s += Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]); } } run = []; };
    for (let x = TER.x0 + 2; x < 172; x += 2) { const s = shoreZ(x), z = x > LIDO.x0 - 4 && x < LIDO.x1 + 18 || Gracht.mouth(x, 3) ? null : zero(t => terrainAt(x, t), s - 10, s + 60); if (z === null || run.length && Math.abs(z - run[run.length - 1][1]) > 5) flush(); if (z !== null) run.push([x, z]); } flush();
    { const P = ring(ISLE.x, ISLE.z, 0, 20, 150, 220, 1); if (P) lay(P, 0, true, 0.25, 0); }
    if (W.pond) { const w = W.waters.find(q => q.pond), y = w ? w.y : W.pond.y, P = ring(W.pond.x, W.pond.z, y, 30, W.pond.r + 10, 180, -1); if (P) lay(P, y, true, 1, 0.15); }
    console.log(`shore: ${tri} triangles in ${meshes.length} pieces`);
  }
  return { init, meshes };
})();
