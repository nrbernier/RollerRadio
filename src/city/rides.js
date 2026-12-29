// ============================================================
//  RIDES — two slow ways to see it all. A paddle steamer goes round the lake from the end of the lighthouse pier, with a
//  trio playing in the saloon; a hot-air balloon by the terrace goes up on its rope when you step into the basket. Other
//  balloons drift over the town. You stand on them like on anything else (W.groundExtra); their walls are kept by hand.
// ============================================================
const Rides = (() => {
  const R = {}, MAT = () => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad });
  const box = (w, h, d, x, y, z, c, ry = 0) => [new THREE.BoxGeometry(w, h, d), T4(x, y, z, 0, ry, 0), c];
  const cyl = (r0, r1, h, x, y, z, c, seg = 10, rx = 0, rz = 0) => [new THREE.CylinderGeometry(r0, r1, h, seg), T4(x, y, z, rx, 0, rz), c];
  let W;

  // ---------- the steamer: bow at +z, waterline at y 0 ----------
  const D = 2.3, U2 = 5.2, HL = 23, RUN = 7.8, BERTH = 24;      // (lower deck, upper deck, half length, speed, seconds at the pier)
  const beam = (z) => z > 6 ? 4.4 * Math.sqrt(Math.max(0, 1 - Math.pow((z - 6) / 17.2, 2.2))) : z < -12 ? 4.4 * Math.sqrt(Math.max(0, 1 - Math.pow((-12 - z) / 11.2, 3))) : 4.4;
  const A0 = 255, B0 = 140, CX = -348, CZ = 699.3, PATH = (() => { const P = []; let L = 0, px = CX, pz = CZ; for (let i = 0; i <= 720; i++) { const f = i / 720 * 6.283185, x = CX + A0 * Math.sin(f), z = CZ + B0 * (1 - Math.cos(f)); L += Math.hypot(x - px, z - pz); P.push([x, z, L]); px = x; pz = z; } return P; })(), LEN = PATH[720][2];
  const at = (s) => { s = ((s % LEN) + LEN) % LEN; let a = 0, b = 720; while (b - a > 1) { const m = (a + b) >> 1; if (PATH[m][2] <= s) a = m; else b = m; } const k = (s - PATH[a][2]) / (PATH[b][2] - PATH[a][2] || 1); return [U.lerp(PATH[a][0], PATH[b][0], k), U.lerp(PATH[a][1], PATH[b][1], k)]; };
  const GZ = -12, GW = 0.95;      // (the way in: its middle and half its width)
  // the two stairs, foot and head; you go up along the edges of their steps, not through them
  const STAIRS = [[-19.6, -15.9], [16.6, 12.9]], NS = 14, stairY = (z) => { for (const [a, b] of STAIRS) { const t = (z - a) / (b - a) + 1 / NS; if (t > 0 && t < 1 + 1 / NS) return U.lerp(D, U2, Math.min(1, t)); } return null; };
  function steamer() {
    // (the ring's points: evenly along the hull, and one at each side of the way in, on the pier's side)
    const P = [], ZS = Array.from({ length: 31 }, (_, i) => -HL + i / 30 * 2 * HL).filter(z => Math.abs(z - GZ) > GW + 0.2).concat(GZ - GW, GZ + GW).sort((a, b) => a - b), N = ZS.length - 1, ring = (y, k) => ZS.map(z => [beam(z) * k, y, z]).concat(ZS.slice().reverse().map(z => [-beam(z) * k, y, z])), G0 = ZS.indexOf(GZ - GW);
    const band = (a, b, c, way = 0) => { const pos = []; for (let i = 0; i < a.length; i++) { if (way && (i === G0) !== (way > 1)) continue; const j = (i + 1) % a.length; pos.push(...a[i], ...b[i], ...b[j], ...a[i], ...b[j], ...a[j]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.map((v, i) => v), 3)); g.computeVertexNormals(); P.push([g, null, c]); };
    const cap = (y, k, c) => { const q = ring(y, k), pos = []; for (let i = 0; i < N; i++) { const a = q[i], b = q[i + 1], d = q[q.length - 1 - i], e = q[q.length - 2 - i]; pos.push(...a, ...d, ...b, ...b, ...d, ...e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); P.push([g, null, c]); };
    band(ring(-1, 0.86), ring(0.35, 0.95), '#b5402f'); band(ring(0.35, 0.95), ring(1.75, 1), '#f6f3ea'); band(ring(1.75, 1.004), ring(1.95, 1.01), '#d9a63a'); band(ring(1.95, 1.006), ring(D + 0.62, 1.03), '#f6f3ea', 1); band(ring(D + 0.62, 1.0), ring(D, 0.985), '#e4dccb', 1); band(ring(D + 0.62, 1.03), ring(D + 0.62, 1.0), '#8a5a34', 1);
    band(ring(1.95, 1.006), ring(D, 1.012), '#f6f3ea', 2); band(ring(D, 1.012), ring(D, 0.98), '#8a5a34', 2); for (const s of [-1, 1]) P.push(box(0.2, 0.74, 0.12, 4.46, D + 0.35, GZ + s * (GW + 0.03), '#8a5a34'));
    cap(D, 0.985, '#c39a66');
    // the saloon, its windows, the upper deck with its edge and rail
    P.push(box(6, U2 - D - 0.2, 27, 0, (D + U2) / 2 - 0.1, -1.5, '#f6f3ea'), box(6.1, 0.3, 27.1, 0, D + 0.16, -1.5, '#8a5a34'), box(8.7, 0.2, 29, 0, U2 - 0.1, -1.5, '#f6f3ea'), box(8.5, 0.04, 28.8, 0, U2 + 0.01, -1.5, '#c39a66'));
    for (let k = 0; k < 4; k++) P.push(box(0.12, U2 - D - 0.2, 0.12, 4.15, (D + U2) / 2 - 0.1, [-15.5, -9, 6, 12.5][k], '#f6f3ea'), box(0.12, U2 - D - 0.2, 0.12, -4.15, (D + U2) / 2 - 0.1, [-15.5, -9, 6, 12.5][k], '#f6f3ea'));
    for (const s of [-1, 1]) { P.push(box(0.07, 0.07, 28.8, s * 4.2, U2 + 1.0, -1.5, '#8a5a34'), box(0.04, 0.04, 28.8, s * 4.2, U2 + 0.55, -1.5, '#e9e4d8')); for (let z = -15.6; z <= 12.8; z += 2.37) P.push(box(0.07, 1.0, 0.07, s * 4.2, U2 + 0.5, z, '#f6f3ea')); }
    for (const [z, w] of [[-15.9, 1]]) for (const s of [-1, 1]) P.push(box(2.8, 0.07, 0.07, s * 2.8, U2 + 1.0, z, '#8a5a34'));
    for (const s of [-1, 1]) P.push(box(2.8, 0.07, 0.07, s * 2.8, U2 + 1.0, 12.9, '#8a5a34'));
    // stairs at both ends
    for (const [z0, z1] of STAIRS) for (let k = 0; k < NS; k++) { const t = (k + 0.5) / NS; P.push(box(2.4, 0.1, Math.abs(z1 - z0) / NS + 0.05, 0, U.lerp(D, U2, (k + 1) / NS) - 0.05, U.lerp(z0, z1, t), '#a87a4a')); }
    for (const [z0, z1] of STAIRS) for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.1, 0.3, Math.hypot(z1 - z0, U2 - D)); P.push([g, new THREE.Matrix4().makeRotationX(-Math.atan2(U2 - D, z1 - z0) + (z1 < z0 ? Math.PI : 0)).setPosition(s * 1.25, (D + U2) / 2 - 0.05, (z0 + z1) / 2), '#f6f3ea']); }
    // paddle boxes, a gold sunburst on each
    for (const s of [-1, 1]) { P.push([new THREE.CylinderGeometry(3.0, 3.0, 1.9, 22, 1, false, 0, Math.PI), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(s * 5.45, 1.35, 0), '#f6f3ea']);
      P.push(box(1.9, 0.18, 6.6, s * 5.45, 1.28, 0, '#8a5a34')); for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI, l = 2.0; P.push([new THREE.BoxGeometry(0.05, k % 2 ? 0.16 : 0.26, l), new THREE.Matrix4().makeRotationX(-a).setPosition(s * 6.42, 1.45 + Math.sin(a) * (0.55 + l / 2), Math.cos(a) * (0.55 + l / 2)), k % 2 ? '#d9a63a' : '#c4523a']); } P.push(cyl(0.5, 0.5, 0.08, s * 6.42, 1.45, 0, '#d9a63a', 14, 0, Math.PI / 2)); }
    // funnel, wheelhouse, masts, benches, boats, the awning aft
    const rake = 0.09; P.push(cyl(0.95, 1.05, 5.4, 0, U2 + 2.7, 1.2, '#e8b548', 18, -rake), cyl(0.98, 0.96, 1.1, 0, U2 + 5.55, 0.94, '#26242e', 18, -rake), cyl(1.06, 1.08, 0.35, 0, U2 + 4.5, 1.03, '#b5402f', 18, -rake), cyl(1.35, 1.35, 0.3, 0, U2 + 0.15, 1.4, '#8a5a34', 18));
    for (const s of [-1, 1]) P.push([new THREE.CylinderGeometry(0.03, 0.03, 7, 4), new THREE.Matrix4().makeRotationZ(s * 0.62).setPosition(s * 2.2, U2 + 2.7, 1), '#4a4650']);
    P.push(box(3.2, 2.1, 2.6, 0, U2 + 1.05, 9, '#a8703c'), box(3.6, 0.16, 3.0, 0, U2 + 2.18, 9, '#f6f3ea'), box(3.24, 0.75, 2.64, 0, U2 + 1.45, 9, '#2c3f55'), box(0.12, 0.8, 2.66, 1.2, U2 + 1.45, 9, '#a8703c'), box(0.12, 0.8, 2.66, -1.2, U2 + 1.45, 9, '#a8703c'));
    P.push(cyl(0.07, 0.1, 9, 0, D + 4.5, 18.5, '#a8703c', 7), cyl(0.07, 0.1, 9.5, 0, U2 + 4.6, -14.6, '#a8703c', 7));
    for (const s of [-1, 1]) for (const z of [-12, -9.4, -6.8, 4.8]) { P.push(box(0.5, 0.08, 1.9, s * 3.3, U2 + 0.48, z, '#a87a4a'), box(0.08, 0.5, 1.9, s * 3.55, U2 + 0.75, z, '#a87a4a'), box(0.4, 0.45, 0.08, s * 3.3, U2 + 0.23, z - 0.8, '#3a3550'), box(0.4, 0.45, 0.08, s * 3.3, U2 + 0.23, z + 0.8, '#3a3550')); }
    for (const s of [-1, 1]) for (const z of [-14.2, -9.4, -4.6]) P.push(cyl(0.05, 0.05, 2.5, s * 3.9, U2 + 1.25, z, '#f6f3ea', 6));
    const AW = []; for (let k = 0; k < 10; k++) AW.push([new THREE.BoxGeometry(8.4, 0.05, 1.02), T4(0, U2 + 2.55 + 0.25 * Math.sin((k + 0.5) / 10 * Math.PI), -14.1 + k * 1.02), k % 2 ? '#f2e6cc' : '#c4523a']);
    for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(1, 10, 6); g.scale(0.62, 0.5, 2.0); P.push([g, T4(s * 3.35, U2 + 1.6, 1.2), '#f2ede0'], cyl(0.05, 0.05, 1.7, s * 4.1, U2 + 0.85, -0.2, '#4a4650', 5), cyl(0.05, 0.05, 1.7, s * 4.1, U2 + 0.85, 2.6, '#4a4650', 5)); }
    for (const s of [-1, 1]) for (const z of [-7.5, 5.2]) P.push([new THREE.TorusGeometry(0.34, 0.1, 6, 12), T4(s * 4.27, U2 + 0.62, z, 0, Math.PI / 2, 0), '#e4572e']);
    // flags
    P.push(box(0.04, 1.05, 1.05, 0, U2 + 8.6, -15.2, '#d23a2e'), box(0.06, 0.64, 0.2, 0, U2 + 8.6, -15.2, '#ffffff'), box(0.06, 0.2, 0.64, 0, U2 + 8.6, -15.2, '#ffffff'));
    { const c = ['#e4572e', '#e8b84a', '#3e8f86', '#f2efe6', '#2f5f8a']; const string = (a, b, n, sag) => { for (let k = 1; k < n; k++) { const t = k / n; P.push([new THREE.ConeGeometry(0.34, 0.66, 3), T4(0, U.lerp(a[0], b[0], t) - sag * 4 * t * (1 - t), U.lerp(a[1], b[1], t), Math.PI, Math.PI / 2, 0), c[k % 5]]); } }; string([D + 9, 18.4], [U2 + 6.0, 2], 15, 0.9); string([U2 + 6.0, 0.4], [U2 + 9.2, -14.4], 14, 0.9); }
    const g = new THREE.Group(), body = new THREE.Mesh(mergeParts(P), MAT()); body.material.side = THREE.DoubleSide; g.add(body); const awn = new THREE.Mesh(mergeParts(AW), body.material); g.add(awn);
    // windows and lamps: lit at night
    const L = []; for (const s of [-1, 1]) for (let z = -13.6; z < 11.5; z += 2.1) if (Math.abs(z) > 3.4) L.push(box(0.06, 1.15, 1.35, s * 3.02, D + 1.65, z, '#ffffff'));
    const lit = new THREE.Mesh(mergeParts(L), new THREE.MeshBasicMaterial({ color: '#40566e' })); g.add(lit);
    const Bp = []; for (const s of [-1, 1]) for (let z = -15.4; z <= 12.6; z += 1.75) Bp.push([new THREE.SphereGeometry(0.12, 6, 4), T4(s * 4.2, U2 - 0.32, z), '#ffffff']); for (let k = 1; k < 22; k++) { const t = k / 22; Bp.push([new THREE.SphereGeometry(0.09, 6, 4), T4(0, U.lerp(D + 9, U2 + 6, t) - 0.65 - 3.6 * t * (1 - t), U.lerp(18.4, 2, t)), '#ffffff'], [new THREE.SphereGeometry(0.09, 6, 4), T4(0, U.lerp(U2 + 6, U2 + 9.2, t) - 0.65 - 3.6 * t * (1 - t), U.lerp(0.4, -14.4, t)), '#ffffff']); }
    const bulbs = new THREE.Mesh(mergeParts(Bp), new THREE.MeshBasicMaterial({ color: '#ffffff' })); g.add(bulbs);
    const mk = () => { const Q = [cyl(0.35, 0.35, 1.5, 0, 0, 0, '#3a3550', 8, 0, Math.PI / 2)]; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; Q.push([new THREE.BoxGeometry(1.5, 0.7, 0.1), new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(0, 2.3, 0)), '#b5402f'], [new THREE.BoxGeometry(0.1, 2.3, 0.12), new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(0.6, 1.15, 0)), '#3a3550'], [new THREE.BoxGeometry(0.1, 2.3, 0.12), new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(-0.6, 1.15, 0)), '#3a3550']); } return mergeParts(Q); };
    const wg = mk(), wheels = [-1, 1].map(s => { const w = new THREE.Mesh(wg, body.material); w.position.set(s * 5.45, 1.35, 0); g.add(w); return w; });
    const plank = new THREE.Mesh(mergeParts([box(3.4, 0.1, 1.7, 1.7, 0, 0, '#a87a4a'), box(3.4, 0.05, 0.05, 1.7, 0.9, 0.82, '#e9e4d8'), box(3.4, 0.05, 0.05, 1.7, 0.9, -0.82, '#e9e4d8'), box(0.06, 0.9, 0.06, 0.2, 0.45, 0.82, '#e9e4d8'), box(0.06, 0.9, 0.06, 0.2, 0.45, -0.82, '#e9e4d8'), box(0.06, 0.9, 0.06, 3.2, 0.45, 0.82, '#e9e4d8'), box(0.06, 0.9, 0.06, 3.2, 0.45, -0.82, '#e9e4d8')]), body.material); plank.position.set(4.1, D + 0.05, -12); g.add(plank);
    // the gate in the side: shut under way, folded back along the hull at the pier
    const gate = new THREE.Mesh(mergeParts([box(0.08, 0.5, 1.84, 0, 0.31, 0.95, '#f6f3ea'), box(0.14, 0.07, 1.88, 0, 0.6, 0.95, '#8a5a34')]), body.material); gate.position.set(4.52, D, GZ - GW); g.add(gate);
    // its smoke: round puffs that swell and thin out; its wake
    const puffs = new THREE.InstancedMesh(lump(), Object.assign(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: G.grad }), { defines: { SOFT: 1 } }), NP); puffs.frustumCulled = false; for (let i = 0; i < NP; i++) puffs.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); W.group.add(puffs);
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: Paint.X.uT, uMist: Paint.X.uMist, uCam: Paint.X.uCam, uV: { value: 0 }, uC: { value: new THREE.Color('#fff') } }, vertexShader: 'varying vec2 vU; varying float vD; void main(){ vU = uv; vD = length((modelViewMatrix*vec4(position,1.)).xyz); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vU; varying float vD; uniform float uT, uV, uMist; uniform vec3 uC, uCam; float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); } void main(){ float s = 1.-vU.y, x = abs(vU.x-.5)*2., w = .22+.78*s, e = x/w; float n = vn(vec2(vU.x*26., vU.y*34.+uT*1.6))*.6+vn(vec2(vU.x*61., vU.y*80.+uT*2.6))*.4, arm = smoothstep(.62,.9,e)*(1.-smoothstep(.94,1.,e)), mid = (1.-smoothstep(.1,.45,e))*.8; float a = smoothstep(.42,.58,n+(arm+mid)*.34-.30*s)*(1.-smoothstep(.3,1.,s))*step(e,1.)*uV; gl_FragColor = vec4(uC, a*.8*exp(-uMist*exp(-max(uCam.y,0.)/17.)*vD)); }' })); wake.frustumCulled = false; W.group.add(wake);
    W.group.add(g);
    const S = { g, gate, lit, bulbs, wheels, plank, puffs, wake, s: LEN - 60, v: 0, wait: 0, turn: 0, fx: 1, fz: 0, x: CX, y: 0, z: CZ, w: 0, pt: 0, pi: 0, P: Array.from({ length: NP }, () => ({ a: 9 })), hit: { tag: 'steamer', vx: 0, vz: 0 } };
    S.sp = { key: 'salon', x: 0, y: 0, z: 0, r: 58, w: 0, tall: true }; W.spots.push(S.sp);
    const light = [W.lamps.length]; for (const [x, z] of [[0, -8], [0, 7]]) { const l = [0, 3.4, 0]; l.lx = x; l.lz = z; W.lamps.push(l); (S.lamps = S.lamps || []).push(l); }
    return S;
  }
  const local = (S, x, z) => { const dx = x - S.x, dz = z - S.z; return [dx * S.fz - dz * S.fx, dx * S.fx + dz * S.fz]; };      // [across (+: the pier's side), along]
  const world = (S, lx, lz) => [S.x + lx * S.fz + lz * S.fx, S.z - lx * S.fx + lz * S.fz];
  function deckAt(S, lx, lz, yMax) {
    let y = -1e9; const put = (v) => { if (v <= yMax && v > y) y = v; };
    if (Math.abs(lz) < HL && Math.abs(lx) < beam(lz) + 0.05) put(D);
    if (S.v === 0 && S.wait > 0.5 && lx > 4 && lx < 7.6 && Math.abs(lz + 12) < 0.9) put(U.lerp(D, 2.72, (lx - 4.1) / 3.4));
    if (Math.abs(lx) < 1.25) { const h = stairY(lz); if (h !== null) put(h); }
    if (Math.abs(lx) < 4.35 && lz > -16 && lz < 13) put(U2);
    if (Math.abs(lx) < 1.8 && Math.abs(lz - 9) < 1.5) put(U2 + 2.26);
    if (Math.abs(lx) > 4.3 && Math.abs(lx) < 6.5 && Math.abs(lz) < 2.9) put(1.35 + Math.sqrt(9 - lz * lz));
    return y;
  }
  // the walls and rails, for whoever is on board
  function keepIn(S, p) {
    const [lx, lz] = local(S, p.pos.x, p.pos.z), y = p.pos.y; if (Math.abs(lz) > HL + 1 || Math.abs(lx) > 7 || y < D - 0.5 || y > U2 + 9) return false;
    let X = lx, Z = lz; const r = 0.4, g = p.mode === 'ground', gate = S.v === 0 && Math.abs(lz + 12) < 0.75;
    const out = (x0, x1, z0, z1) => { if (X > x0 - r && X < x1 + r && Z > z0 - r && Z < z1 + r) { const a = X - x0 + r, b = x1 + r - X, c = Z - z0 + r, d = z1 + r - Z, m = Math.min(a, b, c, d); if (m === a) X = x0 - r; else if (m === b) X = x1 + r; else if (m === c) Z = z0 - r; else Z = z1 + r; } };
    if (y < U2 - 0.5) { { const h = stairY(Z); if (h !== null && y < h - 0.45 && Math.abs(X) < 1.3 + r) X = (Math.sign(X) || 1) * (1.3 + r); }      // (beside or under the stairs: they are in the way)
      if (Math.abs(X) > 1.2 || Z > -15.6 && Z < 12.6) out(-3, 3, -15, 12); if (g && !gate && Math.abs(X) > beam(Z) - 0.38) X = Math.sign(X) * Math.max(0, beam(Z) - 0.38); if (g) Z = U.clamp(Z, -HL + 0.9, HL - 1.2); }
    else { const h = y - U2; if (h < 5) { const q = Math.hypot(X, Z - 1.2); if (q < 1.45) { const k = 1.45 / (q || 1); X = X * k || 1.45; Z = 1.2 + (Z - 1.2) * k; } } if (h < 2) out(-1.6, 1.6, 7.7, 10.3); if (g && h < 0.6) { if (Math.abs(X) > 3.85) X = Math.sign(X) * 3.85; if (Math.abs(X) > 1.0) Z = U.clamp(Z, -15.5, 12.5); } }
    if (X !== lx || Z !== lz) { const [x, z] = world(S, X, Z), nx = x - p.pos.x, nz = z - p.pos.z, l = Math.hypot(nx, nz) || 1, vn = (p.vel.x * nx + p.vel.z * nz) / l; if (vn < 0) { p.vel.x -= nx / l * vn; p.vel.z -= nz / l * vn; } p.pos.x = x; p.pos.z = z; }
    return g && y < U2 + 4;
  }
  const _m = new THREE.Matrix4(), _c = new THREE.Color(), _day = new THREE.Color('#4d6580'), _lit = new THREE.Color('#ffd58a');
  function sail(S, dt) {
    // round the lake; ease in to the pier, wait, blow the horn, ease out
    // (two stops: the lighthouse pier at 0, the isle's landing half way round)
    const HALF = LEN / 2, stop = S.s < HALF - 0.05 ? HALF : LEN, left = stop - S.s;
    if (S.wait > 0) { S.v = 0; S.wait -= dt; if (S.wait <= 0) { S.wait = 0; S.v = 0.05; S.s = (S.at = S.at || 0) === 1 ? HALF : 0; blow(S, 2); } }
    else { const lim = Math.min(RUN, Math.sqrt(2 * 0.42 * Math.max(0, left)) + 0.15); S.v = Math.min(lim, S.v + 0.4 * dt); S.s += S.v * dt; if (S.s > stop - 0.08) { S.at = stop === LEN ? 0 : 1; S.s = S.at ? HALF : 0; S.v = 0; S.wait = BERTH; } if (left < 190 && !S.blown) { S.blown = 1; blow(S, 1); } if (left > 300) S.blown = 0; }
    const [x, z] = at(S.s), [xa, za] = at(S.s - 1), [xb, zb] = at(S.s + 1), l = Math.hypot(xb - xa, zb - za), fx = (xb - xa) / l, fz = (zb - za) / l;
    S.w = dt > 0 ? U.clamp((S.fz * fx - S.fx * fz) / dt, -0.2, 0.2) : 0;      // (how fast it turns: it carries you round with it)
    S.hit.vx = dt > 0 ? U.clamp((x - S.x) / dt, -9, 9) : 0; S.hit.vz = dt > 0 ? U.clamp((z - S.z) / dt, -9, 9) : 0; S.x = x; S.z = z; S.fx = fx; S.fz = fz; S.t = (S.t || 0) + dt;
    S.g.position.set(x, 0, z); S.g.rotation.set(Math.sin(S.t * 0.5) * 0.004, Math.atan2(fx, fz), Math.sin(S.t * 0.7) * 0.006); S.g.updateMatrixWorld(); S.turn += S.v / 2.5 * dt; for (const w of S.wheels) w.rotation.x = S.turn;
    S.plank.visible = S.v === 0 && S.wait > 0; S.gate.rotation.y = U.damp(S.gate.rotation.y, S.plank.visible ? 3.05 : 0, 4, dt); const n = Paint.on ? Math.max(Sky.night, WX.S.cloud * 0.25) : Sky.night; S.lit.material.color.copy(_day).lerp(_lit, n).multiplyScalar(0.75 + n * 0.75); S.bulbs.material.color.set('#ffe6b0').multiplyScalar(0.85 + 1.5 * n);
    for (const q of S.lamps) { const [a, b] = world(S, q.lx, q.lz); q[0] = a; q[2] = b; q[1] = U2 + 2.2; }
    S.sp.x = x; S.sp.z = z; S.sp.y = D;
    // smoke
    S.pt -= dt; if (S.pt < 0) { S.pt = S.v > 0.3 ? 0.24 : 0.7; const q = S.P[S.pi++ % NP], [a, b] = world(S, 0, 0.85); q.x = a; q.y = U2 + 6.3; q.z = b; q.a = 0; q.r = 0.45 + Math.random() * 0.5; q.k = Math.random() * 6; }
    const wx = 1.2 + WX.S.wind * 2.4; S.P.forEach((q, i) => { q.a += dt; const t = q.a / 8.4; if (t > 1) { S.puffs.setMatrixAt(i, _m.makeScale(0, 0, 0)); return; } q.x += wx * dt * Math.min(1, t * 3); q.y += (2.1 - 1.3 * t) * dt; const s = q.r * (0.55 + 2.6 * Math.pow(t, 0.7)) * (1 - U.smooth(U.clamp((t - 0.55) / 0.45, 0, 1))); if (s < 0.06) { S.puffs.setMatrixAt(i, _m.makeScale(0, 0, 0)); return; } _m.makeRotationFromEuler(_e.set(q.k, q.k * 2 + q.a * 0.25, q.k * 3)); _m.scale(_v.set(s, s * 0.85, s)).setPosition(q.x, q.y, q.z); S.puffs.setMatrixAt(i, _m); }); S.puffs.instanceMatrix.needsUpdate = true;
    const [wx0, wz0] = world(S, 0, -HL - 26); S.wake.position.set(wx0, 0.09, wz0); S.wake.rotation.y = Math.atan2(fx, fz) + Math.PI; S.wake.scale.set(22, 1, 58); S.wake.material.uniforms.uV.value = U.clamp(S.v / RUN, 0, 1); S.wake.material.uniforms.uC.value.copy(Paint.X.uSunC.value).lerp(Paint.X.uShadeC.value, 0.45); S.wake.visible = S.v > 0.4 && Paint.on;
  }
  const _v = V3(), _e = new THREE.Euler(), NP = 36;
  // one lumpy puff of smoke
  function lump() { const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position.array, n = g.attributes.normal.array, B = [[0.55, 0.3, 0.2, 0.62], [-0.5, 0.35, 0.3, 0.6], [0.1, -0.5, 0.45, 0.58], [-0.2, 0.2, -0.6, 0.62], [0.35, -0.3, -0.45, 0.55], [-0.5, -0.4, -0.1, 0.55], [0, 0.6, 0, 0.55]]; for (let i = 0; i < p.length; i += 3) { const l = Math.hypot(p[i], p[i + 1], p[i + 2]), x = p[i] / l, y = p[i + 1] / l, z = p[i + 2] / l; let m = 0.7, b = null; for (const q of B) { const t = x * q[0] + y * q[1] + z * q[2], s = q[3] * q[3] - (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] - t * t); if (s > 0 && t + Math.sqrt(s) > m) { m = t + Math.sqrt(s); b = q; } } p[i] = x * m; p[i + 1] = y * m; p[i + 2] = z * m; const nx = p[i] - (b ? b[0] : 0), ny = p[i + 1] - (b ? b[1] : 0), nz = p[i + 2] - (b ? b[2] : 0), k = Math.hypot(nx, ny, nz) || 1; n[i] = nx / k * 0.6 + x * 0.4; n[i + 1] = ny / k * 0.6 + y * 0.4; n[i + 2] = nz / k * 0.6 + z * 0.4; } return g; }
  function blow(S, n) { if (!Sound.ready || Game.state !== 'play') return; const d = Math.hypot(S.x - Game.player.pos.x, S.z - Game.player.pos.z), v = U.clamp(1.15 - d / 420, 0, 1) * 0.8; if (v > 0.03) for (let i = 0; i < n; i++) Sound._E.I.foghorn(Sound.ctx.currentTime + 0.05 + i * 1.3, v * (i ? 1 : 0.8)); }

  // ---------- balloons ----------
  const PAL = [['#e4572e', '#f2e6cc', '#e8b84a'], ['#2f6f9d', '#f2efe6', '#e8c84a'], ['#3e8f86', '#f2e6cc', '#e4572e'], ['#b5402f', '#e8b84a', '#2f5f8a'], ['#8a5a9e', '#f2efe6', '#e07a9a']];
  function envelope(pal, style) {
    const seg = 24, rows = 22, prof = (t) => { const a = t * Math.PI; return [t < 0.62 ? 1.05 + 6.0 * Math.pow(Math.sin(t / 0.62 * Math.PI / 2), 0.92) : 7.05 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.62) / 0.38, 2))), t < 0.62 ? 4.4 + t / 0.62 * 9.6 : 14 + 6.4 * Math.sin((t - 0.62) / 0.38 * Math.PI / 2)]; };
    const pos = [], nor = [], col = [], c = new THREE.Color();
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const t0 = j / rows, t1 = (j + 1) / rows, a0 = i / seg * 6.28319, a1 = (i + 1) / seg * 6.28319, bulge = (a) => 1 + 0.018 * Math.abs(Math.sin(a * seg / 2)), p = (t, a) => { const [r, y] = prof(t); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
      const mid = (i % 2), band = j > 11 && j < 16; c.set(style === 0 ? (band ? (mid ? pal[2] : pal[1]) : pal[mid]) : style === 1 ? pal[(i + j >> 1) % 3] : (j % 6 < 3 ? pal[0] : pal[1])); if (j < 1 || j > rows - 3) c.set(pal[2]);
      const q = [p(t0, a0), p(t1, a0), p(t1, a1), p(t0, a0), p(t1, a1), p(t0, a1)]; for (const v of q) { pos.push(...v); const n = new THREE.Vector3(v[0], (v[1] - 13.2) * 0.95, v[2]).normalize(); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  }
  function balloon(pal, style, scale = 1) {
    const g = new THREE.Group(), env = new THREE.Mesh(envelope(pal, style), MAT()); env.material.side = THREE.DoubleSide; env.material.emissive = new THREE.Color(0, 0, 0); g.add(env);
    const P = [], w = 1.45; for (const [x, z, a, b] of [[w, 0, 0, 1], [-w, 0, 0, 1]]) { P.push(box(a ? 2 * w : 0.12, 1.0, b ? 2 * w : 0.12, x, 0.62, z, '#b07a42')); for (let k = 0; k < 4; k++) P.push(box(a ? 2 * w + 0.04 : 0.16, 0.05, b ? 2 * w + 0.04 : 0.16, x, 0.25 + k * 0.24, z, '#8a5a30')); P.push(box(a ? 2 * w + 0.1 : 0.24, 0.14, b ? 2 * w + 0.1 : 0.24, x, 1.16, z, '#6b3f26')); }
    for (const s of [-1, 1]) for (const e of [-w, w]) P.push(box(0.85, 1.0, 0.12, s * 1.02, 0.62, e, '#b07a42'), box(0.9, 0.14, 0.24, s * 1.02, 1.16, e, '#6b3f26'));      // (a way in at both ends)
    P.push(box(2 * w, 0.14, 2 * w, 0, 0.13, 0, '#8a5a30')); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const a = V3(sx * w, 1.1, sz * w), b = V3(sx * 0.72, 4.5, sz * 0.72), d = b.clone().sub(a), l = d.length(); P.push([new THREE.CylinderGeometry(0.035, 0.035, l, 5), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1)), '#3a3550']); }
    P.push(box(1.0, 0.12, 0.12, 0, 3.1, 0, '#6a6a78'), cyl(0.2, 0.26, 0.5, 0, 3.35, 0, '#9aa0b4', 8)); for (const [x, z] of [[1.5, 0.7], [-1.5, 0.7], [1.5, -0.7], [-1.5, -0.7]]) P.push([new THREE.SphereGeometry(0.17, 6, 5), T4(x * 1.03, 0.55, z), '#c9a86a']);
    const car = new THREE.Mesh(mergeParts(P), MAT()); g.add(car); const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.7, 8).translate(0, 4.4, 0), new THREE.MeshBasicMaterial({ color: '#ffb84a' })); flame.visible = false; g.add(flame); g.scale.setScalar(scale); W.group.add(g);
    return { g, env, flame, burn: 0, pal: new THREE.Color(pal[0]) };
  }
  // fire now and then: the whole envelope glows with it after dark
  function glow(b, dt, want) { b.burn = U.damp(b.burn, want, want ? 7 : 2.2, dt); const n = Sky.night, k = b.burn * (0.10 + 0.75 * n) * (0.9 + 0.1 * Math.sin(Game.t * 23)); b.env.material.emissive.setRGB(0.95 * k, 0.55 * k, 0.20 * k); b.flame.visible = b.burn > 0.15; if (b.flame.visible) { b.flame.scale.set(1, 0.7 + 0.35 * b.burn + 0.12 * Math.sin(Game.t * 41), 1); b.flame.material.color.setRGB(1.5, 1.05, 0.5); } }
  const TOP = 74;
  function tether(x, z) {
    const b = balloon(PAL[0], 0), y = Math.max(terrainAt(x - 3, z - 3), terrainAt(x + 3, z - 3), terrainAt(x, z - 4), terrainAt(x, z)) + 0.25;
    const lo = Math.min(terrainAt(x - 3, z + 3), terrainAt(x + 3, z + 3), terrainAt(x, z + 4)) - 0.4, P = [[new THREE.CylinderGeometry(4.3, 4.5, y - lo, 26), T4(x, (y + lo) / 2 - 0.02, z), '#cfc4ae'], [new THREE.CylinderGeometry(4.35, 4.35, 0.16, 26), T4(x, y - 0.06, z), '#a87a4a'], [new THREE.TorusGeometry(2.6, 0.07, 5, 30), T4(x, y + 0.03, z, Math.PI / 2), '#e4572e']];
    for (let k = 0; k < 7; k++) { const a = -0.9 + k * 0.83, px = x + Math.sin(a) * 4.0, pz = z + Math.cos(a) * 4.0; if (k > 3.3 - 9) P.push(cyl(0.05, 0.06, 1.5, px, y + 0.7, pz, '#6b3f26', 6), [new THREE.ConeGeometry(0.2, 0.5, 3), T4(px, y + 1.35, pz, 0, a, Math.PI / 2), PAL[k % 5][0]]); }
    const pad = new THREE.Mesh(mergeParts(P), MAT()); W.group.add(pad); const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 5).translate(0, 0.5, 0), new THREE.MeshToonMaterial({ color: '#6b5a48', gradientMap: G.grad })); W.group.add(rope); rope.position.set(x, y, z);
    for (let k = 0; k < 11; k++) { const z0 = -4.4 + k * 0.8, z1 = z0 + 0.8, m = Math.max(Math.abs(z0), Math.abs(z1)) * 0.5 + Math.min(Math.abs(z0), Math.abs(z1)) * 0.5, hw = Math.sqrt(Math.max(0.6, 4.42 * 4.42 - m * m)); W.solid({ x0: x - hw, y0: lo, z0: z + z0, x1: x + hw, y1: y + 0.02, z1: z + z1, tag: 'pad' }); }      // (the round stand in strips: one smaller box inside left a metre of it to skate into)
    return Object.assign(b, { rope, x0: x, z0: z, y0: y, h: 0, v: 0, st: 'wait', t: 0, x, y, z, hit: { tag: 'balloon', gondola: true, vx: 0, vz: 0 }, padHit: { tag: 'pad' } });
  }
  function rise(b, dt) {
    const p = Game.player, on = Game.state === 'play' && Math.abs(p.pos.x - b.x) < 1.4 && Math.abs(p.pos.z - b.z) < 1.4 && p.pos.y > b.y - 0.1 && p.pos.y < b.y + 1.5; b.on = on;
    b.t = b.st === 'wait' && !on ? 0 : b.t + dt; let want = 0;
    if (b.st === 'wait' && on && b.t > (b.again ? 7 : 1.4)) { b.st = 'up'; b.t = 0; b.again = false; } else if (b.st === 'up' && b.h > TOP - 0.3) { b.st = 'top'; b.t = 0; } else if (b.st === 'top' && b.t > (on ? 26 : 3)) { b.st = 'down'; b.t = 0; } else if (b.st === 'down' && b.h < 0.02) { b.st = 'wait'; b.t = 0; b.again = true; b.h = 0; } if (b.st === 'wait' && !on) b.again = false;
    if (b.st === 'up') want = U.clamp((TOP - b.h) * 0.35 + 0.1, 0, 3.4); else if (b.st === 'down') want = -U.clamp(b.h * 0.4 + 0.08, 0, 3.0); b.v = U.damp(b.v, want, 1.1, dt); b.h = U.clamp(b.h + b.v * dt, 0, TOP);
    const k = b.h / TOP, w = 0.4 + WX.S.wind, ox = b.x, oz = b.z; b.x = b.x0 + k * w * (4.5 + 3 * Math.sin(Game.t * 0.11)); b.z = b.z0 + k * w * (2.5 * Math.sin(Game.t * 0.083 + 1)); b.y = b.y0 + b.h; b.hit.vx = dt > 0 ? U.clamp((b.x - ox) / dt, -4, 4) : 0; b.hit.vz = dt > 0 ? U.clamp((b.z - oz) / dt, -4, 4) : 0;
    b.g.position.set(b.x, b.y, b.z); b.g.rotation.set(Math.sin(Game.t * 0.6) * 0.006 * (1 + k), 0, Math.cos(Game.t * 0.5) * 0.006 * (1 + k)); glow(b, dt, b.st === 'up' ? (Math.sin(b.t * 1.6) > -0.2 ? 1 : 0) : b.st === 'top' ? (b.t % 7 < 1.6 ? 1 : 0) : (Game.t % 11 < 0.9 ? 0.8 : 0));
    { const c = on && b.h > 9.5 && (b.told || 0) < 40 && p.mode === 'ground'; if (c) b.told = (b.told || 0) + dt; if (c !== !!b.cue) { b.cue = c; document.body.classList.toggle('leap', c); } }      // (the jump button says what it does up here)
    const dx = b.x - b.x0, dy = b.h + 0.1, dz = b.z - b.z0, l = Math.hypot(dx, dy, dz); b.rope.scale.y = l; b.rope.quaternion.setFromUnitVectors(Y, _v.set(dx / l, dy / l, dz / l));
    // the wicker walls: in the air they hold you in (you can still jump out); on the ground you go in and out by the gap
    if (on && p.mode === 'ground' && b.h > 0.15) { p.pos.x = U.clamp(p.pos.x, b.x - 1.0, b.x + 1.0); p.pos.z = U.clamp(p.pos.z, b.z - 1.0, b.z + 1.0); }
    else if (Game.state === 'play' && b.h <= 0.15 && p.pos.y > b.y - 0.3 && p.pos.y < b.y + 1.0) { const X = p.pos.x - b.x, Z = p.pos.z - b.z, m = Math.max(Math.abs(X), Math.abs(Z)), gap = Math.abs(X) < 0.75, v = p.vel; if (!gap && m > 1.0 && m < 1.9) { const inn = m < 1.45, q = inn ? 1.0 : 1.9; const s = Math.abs(X) > Math.abs(Z) ? Math.sign(X) : Math.sign(Z), to = inn ? 1 : -1;
      if (Math.abs(X) > Math.abs(Z)) { p.pos.x = b.x + s * q; if (v.x * s * to > 0) v.x *= -0.1; } else { p.pos.z = b.z + s * q; if (v.z * s * to > 0) v.z *= -0.1; } } }      // (you bump against it)
  }
  // high up, a jump takes you over the side, the way you push the stick (or face); the wing opens a moment later (glide.js)
  function leap(p, dir) {
    const b = R.tie; if (!b || !b.on || b.h < 9) return false; let dx = dir ? dir.x : 0, dz = dir ? dir.z : 0; if (Math.hypot(dx, dz) < 0.2) { dx = Math.sin(p.yaw); dz = Math.cos(p.yaw); } const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    p.vel.set(b.hit.vx + dx * 7.5, 7.2, b.hit.vz + dz * 7.5); p.yaw = Math.atan2(dx, dz); b.left = Game.t; return true;
  }
  const Y = V3(0, 1, 0);

  function init(world) {
    W = world; W.leap = leap; R.steam = steamer(); R.tie = tether(5, -514); sail(R.steam, 0);
    const r = U.rng(505); R.free = [0, 1, 2, 3, 4, 5].map(i => Object.assign(balloon(PAL[(i + 1) % 5], i % 3, 0.9 + r() * 0.35), { cx: -140 + (r() - 0.5) * 340, cz: -60 + (r() - 0.5) * 500, ra: 170 + r() * 260, w: (r() < 0.5 ? -1 : 1) * (0.004 + r() * 0.003), a: r() * 6.28, y: 112 + r() * 90, lift: 0, ph: r() * 20 }));
    { const L = W.slabs; if (L && L.ray) { const ray = L.ray; L.ray = (o, d, len) => { const a = ray.call(L, o, d, len), b = overhead(o, d, len); return a === null || a === undefined ? b : b === null ? a : Math.min(a, b); }; } }
    const prev = W.groundExtra; W.groundExtra = (x, z, yMax, rr) => {
      let a = prev(x, z, yMax, rr); const S = R.steam, b = R.tie;
      if (Math.abs(x - S.x) < 26 && Math.abs(z - S.z) < 26) { const [lx, lz] = local(S, x, z), y = deckAt(S, lx, lz, yMax); if (y > -1e8 && (!a || y > a.y)) { const h = S.hit; a = { y, hit: { tag: 'steamer', vx: h.vx + S.w * (z - S.z), vz: h.vz - S.w * (x - S.x) } }; } }
      if (Math.abs(x - b.x) < 5 + 9 && Math.abs(z - b.z) < 5 + 9) { if (Math.abs(x - b.x) < 1.42 && Math.abs(z - b.z) < 1.42 && b.y + 0.2 <= yMax && (!a || b.y + 0.2 > a.y)) a = { y: b.y + 0.2, hit: b.hit }; const d = Math.hypot(x - b.x0, z - b.z0); if (d < 4.35 && b.y0 <= yMax && (!a || b.y0 > a.y)) a = { y: b.y0, hit: b.padHit }; }
      return a; };
  }
  // the camera keeps under the awning and under the upper deck when you do (Slabs know only what stands still)
  function overhead(o, d, len) {
    const S = R.steam; if (d.y < 1e-4 || Math.abs(o.x - S.x) > 34 || Math.abs(o.z - S.z) > 34) return null; let best = null;
    for (const [y, hx, z0, z1] of [[U2 + 2.5, 4.2, -14.6, -4.4], [U2 - 0.2, 4.35, -16, 13]]) { const t = (y - o.y) / d.y; if (t < 0 || t > len || best !== null && t > best) continue; const [lx, lz] = local(S, o.x + d.x * t, o.z + d.z * t); if (Math.abs(lx) < hx && lz > z0 && lz < z1) best = t; }
    return best;
  }
  function update(dt) {
    if (!W) return; const S = R.steam, p = Game.player; sail(S, dt); R.aboard = Game.state === 'play' && keepIn(S, p); rise(R.tie, dt);
    if (R.aboard && dt > 0) { p.yaw += S.w * dt; if (Game.cam) Game.cam.yaw += S.w * dt; }
    const bad = WX.S.rain > 0.3 || WX.S.fog > 0.6 || WX.S.snow > 0.5; for (const b of R.free) { b.a += b.w * dt; b.lift = U.damp(b.lift, bad ? 1 : 0, 0.12, dt); b.g.visible = b.lift < 0.96; if (!b.g.visible) continue; b.g.position.set(b.cx + Math.cos(b.a) * b.ra, b.y + 12 * Math.sin(Game.t * 0.05 + b.ph) + b.lift * 520, b.cz + Math.sin(b.a) * b.ra); b.g.rotation.y = b.a; glow(b, dt, (Game.t + b.ph) % 13 < 1.4 + 1.5 * Sky.night ? 1 : 0); }
  }
  // where the passengers sit and stand: [across, along, height, facing, sitting]
  R.seats = [[3.25, -12, U2, -1.57, 1], [3.25, -11.3, U2, -1.57, 1], [-3.25, -9.6, U2, 1.57, 1], [-3.25, -7, U2, 1.57, 1], [3.25, -6.4, U2, -1.57, 1], [3.25, 4.9, U2, -1.57, 1], [3.75, 11, U2, 1.57, 0], [-3.7, 6.6, U2, -1.57, 0], [-1.6, 12.2, U2, 0.2, 0], [0.9, 19.6, D, 0.1, 0], [-0.8, 20.2, D, -0.2, 0], [3.7, -2.2, U2, 1.4, 0]];
  R.seat = (i) => { const S = R.steam, q = R.seats[i]; _v.set(q[0], q[2], q[1]); S.g.localToWorld(_v); return [_v.x, _v.y, _v.z, Math.atan2(S.fx, S.fz) + q[3], q[4]]; };      // (with the ship's own sway)
  return Object.assign(R, { init, update, deckAt, local, leap, LEN, PATH });
})();
