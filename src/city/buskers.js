// ============================================================
//  BUSKERS — the musicians in the streets: their instruments (worn in the player's own frame: feet at 0, facing +z,
//  their right hand on −x), where the hands go, how they move in time, and the little stage each one stands on.
//  life.js draws them with the crowd's bodies and lets the arms reach for hands() (reach, below).
// ============================================================
const Busker = (() => {
  const V = (a) => new THREE.Vector3(a[0], a[1], a[2]), Y1 = new THREE.Vector3(0, 1, 0);
  const BRASS = '#e2aa3a', DEEP = '#a8741f', SILVER = '#dde4ea', STEEL = '#aab6c0', DARK = '#2a2530', PEARL = '#f6f0e2';
  // from a to b: a rod or a cone, whatever way it points
  const span = (a, b) => { const A = V(a), D = V(b).sub(A), l = D.length(); return [new THREE.Matrix4().compose(A.addScaledVector(D, 0.5), new THREE.Quaternion().setFromUnitVectors(Y1, D.normalize()), new THREE.Vector3(1, 1, 1)), l]; };
  const rod = (a, b, ra, rb, c, seg = 12, open = false) => { const [m, l] = span(a, b); return [new THREE.CylinderGeometry(rb, ra, l, seg, 1, open), m, c]; };
  const pipe = (pts, r, c, n = 24, seg = 8, loop = false) => [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), loop, 'catmullrom', 0.35), n, r, seg, loop), null, c];
  const ball = (p, rx, ry, rz, c, seg = 10) => [new THREE.SphereGeometry(1, seg, Math.max(6, seg - 2)), new THREE.Matrix4().makeScale(rx, ry, rz).setPosition(p[0], p[1], p[2]), c];
  const box = (p, s, c, rx = 0, ry = 0, rz = 0) => [new THREE.BoxGeometry(s[0], s[1], s[2]), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(p[0], p[1], p[2]), c];
  // a flat round key, its face towards n
  const key = (p, n, r, c, h = 0.012) => rod(p, [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h], r, r * 0.92, c, 10);
  // a bell: rings [distance along a→b, radius], open, with a rolled rim and a dark throat
  function bell(a, b, R, c) { const L = V(b).sub(V(a)), at = (t) => [a[0] + L.x * t, a[1] + L.y * t, a[2] + L.z * t], o = []; for (let i = 0; i < R.length - 1; i++) o.push(rod(at(R[i][0]), at(R[i + 1][0]), R[i][1], R[i + 1][1], c, 18, true)); const e = R[R.length - 1], [m] = span(at(e[0] - 0.001), at(e[0])); o.push([new THREE.TorusGeometry(e[1], 0.007, 6, 20).rotateX(Math.PI / 2), m, c]); o.push(rod(at(e[0] - 0.13), at(e[0] - 0.128), e[1] * 0.62, e[1] * 0.62, DEEP, 14)); return o; }

  // ---------- the instruments ----------
  const OUD = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.18, 0.12, -1.18)).setPosition(-0.06, 1.10, 0.235);
  const VIO = (() => { const y = new THREE.Vector3(0.62, 0.03, 0.78).normalize(), z = new THREE.Vector3(-0.30, 0.95, 0.05), x = new THREE.Vector3().crossVectors(y, z).normalize(); z.crossVectors(x, y); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(0.075, 1.475, 0.105); })(), BOWX = new THREE.Vector3(0, 0.205, 0.052).applyMatrix4(VIO), BOWD = new THREE.Vector3(-0.80, -0.30, 0.52).normalize();      // (where the bow crosses the strings, and the way to the hand)
  const PAN = [0, 1.0, 0.56];      // (the pan's rim: how high, how far out)
  function parts() {
    const P = {};
    { // the saxophone: mouthpiece, swan neck, a cone that widens all the way round the bow into the bell; keys and their rods
      const o = P.sax = [rod([0, 1.572, 0.165], [0, 1.588, 0.245], 0.010, 0.018, DARK), rod([0, 1.586, 0.235], [0, 1.590, 0.262], 0.021, 0.021, DEEP), pipe([[0, 1.588, 0.25], [0, 1.605, 0.31], [-0.004, 1.59, 0.36], [-0.012, 1.54, 0.385]], 0.0165, BRASS), rod([-0.010, 1.545, 0.384], [-0.014, 1.515, 0.388], 0.026, 0.026, DEEP)];
      const T = [-0.014, 1.52, 0.387], Bt = [-0.105, 0.965, 0.315], along = (t, q = 0) => [T[0] + (Bt[0] - T[0]) * t, T[1] + (Bt[1] - T[1]) * t, T[2] + (Bt[2] - T[2]) * t + q];
      o.push(rod(T, Bt, 0.021, 0.046, BRASS, 14), pipe([Bt, [-0.112, 0.915, 0.335], [-0.108, 0.892, 0.385], [-0.100, 0.915, 0.435], [-0.092, 0.97, 0.455]], 0.050, BRASS, 18, 12));
      for (const p of [Bt, [-0.092, 0.97, 0.455]]) o.push(ball(p, 0.056, 0.014, 0.056, DEEP, 12));
      o.push(...bell([-0.092, 0.965, 0.455], [-0.070, 1.285, 0.525], [[0, 0.050], [0.45, 0.060], [0.72, 0.074], [0.88, 0.098], [1, 0.135]], BRASS));
      for (let i = 0; i < 7; i++) { const t = 0.16 + i * 0.105, p = along(t, 0.022 + t * 0.022), big = i > 3; o.push(key(p, [0, 0.13, 1], big ? 0.023 : 0.014, big ? BRASS : PEARL, 0.016)); }
      o.push(rod(along(0.08, 0.03).map((v, i) => i ? v : v + 0.034), along(0.95, 0.05).map((v, i) => i ? v : v + 0.046), 0.005, 0.005, DEEP, 6), rod([-0.088, 1.10, 0.36], [-0.080, 1.115, 0.445], 0.007, 0.007, DEEP, 6)); for (const [x, y, z] of [[-0.16, 1.02, 0.40], [-0.155, 1.10, 0.42]]) o.push(key([x, y, z], [-1, 0, 0.2], 0.028, BRASS, 0.014));
      o.push(pipe([[0.085, 1.465, 0.03], [0.055, 1.38, 0.17], [-0.03, 1.27, 0.345]], 0.009, DARK, 10, 5), pipe([[-0.085, 1.465, 0.03], [-0.07, 1.38, 0.17], [-0.036, 1.27, 0.345]], 0.009, DARK, 10, 5));      // (the strap round the neck)
    }
    { // the trumpet: a silver mouthpiece, the long loop of tube, three valves, the bell
      const o = P.trumpet = [rod([0, 1.575, 0.168], [0, 1.577, 0.178], 0.017, 0.017, SILVER), rod([0, 1.577, 0.178], [0, 1.58, 0.255], 0.014, 0.008, SILVER), pipe([[-0.018, 1.582, 0.25], [-0.018, 1.584, 0.45], [-0.018, 1.584, 0.62], [-0.018, 1.565, 0.655], [-0.018, 1.515, 0.655], [-0.018, 1.495, 0.62], [-0.018, 1.495, 0.50]], 0.0095, BRASS, 34), pipe([[0.022, 1.495, 0.47], [0.022, 1.495, 0.33], [0.022, 1.515, 0.29], [0.022, 1.565, 0.29], [0.022, 1.585, 0.33], [0.022, 1.587, 0.50]], 0.010, BRASS, 30)];
      o.push(...bell([0.022, 1.587, 0.48], [0.022, 1.595, 0.86], [[0, 0.010], [0.45, 0.015], [0.68, 0.024], [0.84, 0.040], [0.94, 0.060], [1, 0.078]], BRASS));
      for (let i = 0; i < 3; i++) { const z = 0.435 + i * 0.043; o.push(rod([0.002, 1.462, z], [0.002, 1.60, z], 0.0185, 0.0185, SILVER, 12), rod([0.002, 1.455, z], [0.002, 1.463, z], 0.013, 0.020, BRASS, 10), rod([0.002, 1.60, z], [0.002, 1.608, z], 0.020, 0.018, BRASS, 10), rod([0.002, 1.608, z], [0.002, 1.632 - (i === 1 ? 0.014 : 0), z], 0.005, 0.005, SILVER, 6), rod([0.002, 1.632 - (i === 1 ? 0.014 : 0), z], [0.002, 1.638 - (i === 1 ? 0.014 : 0), z], 0.012, 0.012, PEARL, 10)); }
      o.push(rod([-0.018, 1.51, 0.61], [-0.018, 1.57, 0.61], 0.006, 0.006, BRASS, 6), [new THREE.TorusGeometry(0.018, 0.004, 5, 12).rotateY(Math.PI / 2), T4(0.0, 1.478, 0.60), BRASS]);
    }
    { // the flute: held out to the player's right
      const a = [0.075, 1.572, 0.196], b = [-0.60, 1.535, 0.235], at = (t, dy = 0, dz = 0) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + dy, a[2] + (b[2] - a[2]) * t + dz], o = P.flute = [rod(a, b, 0.0145, 0.0145, SILVER, 12), rod([0.088, 1.573, 0.195], a, 0.013, 0.013, STEEL, 10), ball(at(0.115, 0.006, -0.006), 0.026, 0.008, 0.017, SILVER, 10)];
      for (const t of [0.27, 0.285, 0.80, 0.815, 0.995]) o.push(rod(at(t - 0.005), at(t + 0.005), 0.0185, 0.0185, STEEL, 12));
      for (let i = 0; i < 11; i++) { const t = 0.345 + i * 0.041 + (i > 8 ? 0.05 : 0); o.push(key(at(t, 0.012, 0.002), [0, 1, 0.12], i % 4 === 3 ? 0.0085 : 0.0115, i % 3 ? SILVER : STEEL, 0.008)); } o.push(rod(at(0.33, 0.006, 0.014), at(0.95, 0.006, 0.014), 0.0035, 0.0035, STEEL, 6));
    }
    { // the oud: a deep pear of dark ribs, a pale face with three roses, a short neck and the head bent back
      const o = P.oud = [], S = (y) => y > 0 ? 1 - 0.42 * y * y - 0.18 * y : 1, bowl = (rib) => { const g = new THREE.SphereGeometry(1, 22, 14).toNonIndexed(), p = g.attributes.position, keep = []; for (let i = 0; i < p.count; i += 3) { const c = Math.atan2((p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)), (p.getX(i) + p.getX(i + 1) + p.getX(i + 2))); if ((Math.floor((c + Math.PI) / (Math.PI / 11)) % 2 === 0) !== rib) continue; for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k); keep.push(x * 0.165 * S(y), y * (y > 0 ? 0.255 : 0.185), Math.min(0, z) * 0.135 * (y > 0 ? 1 - 0.35 * y : 1)); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); q.computeVertexNormals(); return q; };
      o.push([bowl(true), null, '#7a3f22'], [bowl(false), null, '#a3603a']);
      const face = (k, z) => { const s = new THREE.Shape(); for (let i = 0; i <= 36; i++) { const a = i / 36 * 2 * Math.PI, y = Math.sin(a), x = Math.cos(a) * 0.165 * S(y) * k, yy = y * (y > 0 ? 0.255 : 0.185) * k; i ? s.lineTo(x, yy) : s.moveTo(x, yy); } const g = new THREE.ShapeGeometry(s); g.translate(0, 0, z); return g; };
      o.push([face(1.02, 0.001), null, '#5a2e1a'], [face(0.955, 0.004), null, '#ecc98a']);
      for (const [x, y, r] of [[0, 0.06, 0.044], [-0.062, -0.028, 0.021], [0.062, -0.028, 0.021]]) o.push([new THREE.CircleGeometry(r, 16), T4(x, y, 0.007), '#3a2018'], [new THREE.RingGeometry(r, r * 1.22, 18), T4(x, y, 0.0075), '#b5622e'], [new THREE.TorusGeometry(r * 0.52, r * 0.10, 4, 8), T4(x, y, 0.008), '#d9a066']);
      o.push(box([0, -0.112, 0.010], [0.105, 0.016, 0.012], '#4a2818'), box([0, 0.33, -0.004], [0.046, 0.20, 0.030], '#4a2818'), box([0, 0.33, 0.0125], [0.042, 0.20, 0.004], '#2a1a18'), box([0, 0.428, 0.014], [0.046, 0.008, 0.010], PEARL), box([0, 0.462, -0.058], [0.040, 0.030, 0.135], '#7a3f22', 0.52)); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) o.push(rod([s * 0.018, 0.452 + i * 0.012, -0.022 - i * 0.023], [s * 0.052, 0.452 + i * 0.012, -0.022 - i * 0.023], 0.004, 0.0065, DARK, 6));
      for (let i = 0; i < 5; i++) o.push(rod([-0.036 + i * 0.018, -0.112, 0.018], [-0.014 + i * 0.007, 0.43, 0.019], 0.0013, 0.0013, '#fff6e0', 4));
      for (const q of o) q[1] = q[1] ? OUD.clone().multiply(q[1]) : OUD;
      o.push(pipe([[0.12, 1.42, -0.06], [0.16, 1.40, 0.10], [0.12, 1.26, 0.22]], 0.012, '#5a2e1a', 10, 5));
    }
    { // the accordion, in three pieces so that it can breathe: the keyboard's half, the buttons' half, the bellows (one unit wide)
      const R = '#c4302e', H = 0.40, D = 0.19, half = (s) => { const o = []; for (const [w, h, d, c] of [[0.115, H, D, R], [0.119, H - 0.05, D + 0.008, R], [0.09, H + 0.012, D - 0.03, R]]) o.push(box([s * 0.058, 0, 0], [w, h, d], c)); o.push(box([s * 0.058, 0, D / 2 + 0.005], [0.075, H - 0.09, 0.006], '#f0d9a0')); for (let i = 0; i < 6; i++) o.push(box([s * 0.058, -0.125 + i * 0.05, D / 2 + 0.010], [0.060, 0.016, 0.004], '#7a1f22', 0, 0, 0.35 * s)); for (const y of [-H / 2 + 0.022, H / 2 - 0.022]) o.push(box([s * 0.058, y, D / 2 + 0.003], [0.105, 0.010, 0.008], SILVER)); o.push(box([s * 0.004, 0, 0], [0.012, H + 0.02, D + 0.016], SILVER)); return o; };
      const k = P.accR = half(-1); k.push(box([-0.145, 0, 0.055], [0.065, H - 0.02, 0.022], PEARL), box([-0.120, 0, 0.040], [0.03, H - 0.02, 0.05], '#8e1f22')); for (let i = 0; i < 13; i++) { const y = -0.175 + i * 0.0292; k.push(box([-0.145, y + 0.0146, 0.067], [0.063, 0.0022, 0.002], '#8a8078')); if (![2, 6, 9, 13].includes(i)) k.push(box([-0.133, y + 0.0146, 0.071], [0.040, 0.013, 0.012], DARK)); }
      const l = P.accL = half(1); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) l.push(key([0.116, -0.135 + i * 0.038, -0.045 + j * 0.034 + (i % 2) * 0.008], [1, 0, 0], 0.0095, PEARL, 0.010)); l.push(pipe([[0.112, 0.17, -0.02], [0.155, 0.08, 0.0], [0.155, -0.08, 0.0], [0.112, -0.17, -0.02]], 0.010, DARK, 12, 5));
      const b = P.accB = []; for (let i = 0; i < 9; i++) { const x = (i + 0.5) / 9; b.push(box([x, 0, 0], [0.058, H - 0.012, D - 0.006], i % 2 ? '#f2e6cc' : '#2f3f5a'), box([x + 0.055, 0, 0], [0.056, H - 0.05, D - 0.04], '#8e1f22')); }
      P.accS = [-1, 1].map(s => pipe([[s * 0.10, 1.32, 0.17], [s * 0.135, 1.44, 0.06], [s * 0.13, 1.40, -0.12], [s * 0.12, 1.12, -0.165], [s * 0.18, 1.04, 0.02], [s * 0.15, 1.02, 0.17]], 0.014, DARK, 20, 5));
    }
    { // the steel pan: a chrome skirt, a beaten bowl with its notes, a folding stand
      const [px, py, pz] = PAN, o = P.pan = [], r = 0.30, C = new THREE.Vector3(px, py, pz), M = new THREE.Matrix4().makeRotationX(0.16).setPosition(px, py, pz), dish = (q) => -0.105 * (1 - Math.pow(q / r, 2.2)), at = (g, x, y, z, rx = 0) => [g, M.clone().multiply(T4(x, y, z, rx, 0, 0))];
      const L = []; for (let i = 0; i <= 12; i++) L.push(new THREE.Vector2(r * i / 12, dish(r * i / 12))); o.push([new THREE.LatheGeometry(L, 28), M, '#cfd9e0'], [new THREE.CylinderGeometry(r, r, 0.17, 28, 1, true), M.clone().multiply(T4(0, -0.085, 0)), '#e6edf2'], [new THREE.TorusGeometry(r, 0.012, 6, 30).rotateX(Math.PI / 2), M, SILVER], [new THREE.TorusGeometry(r, 0.008, 5, 28).rotateX(Math.PI / 2), M.clone().multiply(T4(0, -0.165, 0)), STEEL]);
      // (each note a dimple: a ring and a lighter oval, lying in the bowl)
      const note = (a, q, s) => { const x = Math.cos(a) * q, z = Math.sin(a) * q, sl = Math.atan(0.105 * 2.2 * Math.pow(q / r, 1.2) / r), F = M.clone().multiply(T4(x, dish(q) + 0.004, z)).multiply(new THREE.Matrix4().makeRotationY(-a)).multiply(new THREE.Matrix4().makeRotationZ(sl)); o.push([new THREE.CylinderGeometry(s, s, 0.004, 14), F.clone().multiply(new THREE.Matrix4().makeScale(0.82, 1, 1.1)), '#6f7f8c'], [new THREE.CylinderGeometry(s * 0.84, s * 0.84, 0.007, 14), F.clone().multiply(new THREE.Matrix4().makeScale(0.82, 1, 1.1)), '#eef4f7']); };
      for (let i = 0; i < 9; i++) note(i / 9 * 6.2832, 0.226, 0.066); for (let i = 0; i < 5; i++) note(i / 5 * 6.2832 + 0.3, 0.105, 0.042);
      for (const s of [-1, 1]) o.push(rod([s * 0.325, py - 0.02, pz], [s * 0.25, 0.02, pz + 0.24], 0.011, 0.012, STEEL, 8), rod([s * 0.325, py - 0.02, pz], [s * 0.25, 0.02, pz - 0.20], 0.011, 0.012, STEEL, 8), rod([s * 0.325, py + 0.02, pz], [s * 0.325, py - 0.06, pz], 0.017, 0.017, DARK, 8), rod([s * 0.29, 0.42, pz + 0.12], [s * 0.29, 0.42, pz - 0.10], 0.008, 0.008, STEEL, 6)); o.push(rod([-0.283, 0.30, pz + 0.155], [0.283, 0.30, pz + 0.155], 0.009, 0.009, STEEL, 6));
      P.mallet = [rod([0, 0, 0], [0, -1, 0], 0.0075, 0.0065, '#c98a4a', 7), ball([0, -1, 0], 0.017, 0.075, 0.017, '#d8413a', 9), ball([0, 0.06, 0], 0.0075, 0.10, 0.0075, '#c98a4a', 6)];
    }
    { // the violin (in its own frame: neck along +y, belly towards +z), under the chin on the left shoulder; the bow
      const o = P.violin = [], W = '#a8522a', W2 = '#7a3518', put = (g, x, y, z, c, sx = 1, sy = 1, sz = 1) => o.push([g, VIO.clone().multiply(new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z)), c]), sph = () => new THREE.SphereGeometry(1, 18, 10), bx = (a, b, c) => new THREE.BoxGeometry(a, b, c);
      for (const [y, rx, ry] of [[0.085, 0.104, 0.090], [0.255, 0.084, 0.080], [0.175, 0.062, 0.075]]) { put(sph(), 0, y, 0, W2, rx, ry, 0.027); put(sph(), 0, y, 0.004, W, rx * 0.965, ry * 0.965, 0.027); }
      for (const s of [-1, 1]) { put(bx(0.006, 0.062, 0.003), s * 0.040, 0.150, 0.0275, DARK); put(sph(), s * 0.037, 0.183, 0.0275, DARK, 0.007, 0.007, 0.003); put(sph(), s * 0.043, 0.117, 0.0275, DARK, 0.007, 0.007, 0.003); }
      put(bx(0.028, 0.27, 0.010), 0, 0.345, 0.034, DARK); put(bx(0.024, 0.15, 0.022), 0, 0.395, 0.016, W2); put(bx(0.026, 0.075, 0.020), 0, 0.505, 0.012, W2); put(sph(), 0, 0.548, 0.008, W2, 0.018, 0.018, 0.018); for (let i = 0; i < 4; i++) put(bx(0.030, 0.008, 0.008), (i % 2 ? 1 : -1) * 0.024, 0.482 + i * 0.014, 0.012, DARK);
      put(bx(0.046, 0.005, 0.026), 0, 0.150, 0.036, '#e8c48a'); put(bx(0.034, 0.085, 0.008), 0, 0.055, 0.034, DARK); put(sph(), 0.052, 0.012, 0.028, DARK, 0.040, 0.026, 0.012); for (let i = 0; i < 4; i++) put(bx(0.0016, 0.37, 0.0016), -0.012 + i * 0.008, 0.285, 0.046, '#fff6e0');
      P.bow = [rod([0, 0.05, 0], [0, -0.66, 0], 0.0055, 0.0045, '#7a3518', 7), rod([-0.012, -0.02, 0], [-0.010, -0.64, 0], 0.0045, 0.0045, PEARL, 6), box([-0.006, 0.0, 0], [0.020, 0.040, 0.012], DARK), box([-0.006, -0.655, 0], [0.018, 0.014, 0.008], PEARL)];
    }
    { // the synthesizer: on a crossed stand, tilted to the player; a drum machine with lit pads beside the knobs
      const o = P.synth = [], T = new THREE.Matrix4().makeRotationX(-0.14).setPosition(0, 0.985, 0.50), q = (g, x, y, z, c) => o.push([g, T.clone().multiply(T4(x, y, z)), c]), bx = (a, b, c) => new THREE.BoxGeometry(a, b, c);
      for (const s of [-1, 1]) o.push(rod([s * 0.34, 0.02, 0.30], [s * 0.34, 0.95, 0.66], 0.014, 0.014, DARK, 8), rod([s * 0.34, 0.02, 0.70], [s * 0.34, 0.95, 0.34], 0.014, 0.014, DARK, 8)); for (const z of [0.30, 0.70]) o.push(rod([-0.40, 0.02, z], [0.40, 0.02, z], 0.016, 0.016, DARK, 8));
      q(bx(0.98, 0.075, 0.34), 0, 0, 0, '#2c2a3c'); for (const s of [-1, 1]) q(bx(0.022, 0.095, 0.35), s * 0.50, 0.002, 0, '#a8642f'); q(bx(0.92, 0.014, 0.135), 0, 0.040, -0.09, PEARL); for (let i = 1; i < 22; i++) q(bx(0.003, 0.016, 0.135), -0.46 + i * 0.0418, 0.041, -0.09, '#6a6470'); for (let i = 0; i < 21; i++) if (![2, 6].includes(i % 7)) q(bx(0.022, 0.020, 0.082), -0.46 + (i + 1) * 0.0418, 0.050, -0.062, DARK);
      for (let i = 0; i < 8; i++) for (const z of [0.045, 0.095]) q(new THREE.CylinderGeometry(0.013, 0.015, 0.024, 9), -0.42 + i * 0.056, 0.050, z, i % 3 ? '#e6e0d0' : '#ff7a59'); q(bx(0.20, 0.006, 0.075), 0.12, 0.041, 0.07, '#19e0ff');
      q(bx(0.24, 0.05, 0.17), 0.355, 0.062, 0.07, '#e6e0d0'); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) q(bx(0.042, 0.012, 0.045), 0.275 + i * 0.053, 0.092, 0.04 + j * 0.06, ['#ff4fa0', '#ffc94d', '#2fc4b2', '#7a6cff'][(i + j) % 4]);
      o.push(pipe([[-0.45, 0.96, 0.62], [-0.55, 0.5, 0.60], [-0.75, 0.05, 0.2], [-0.95, 0.03, -0.1]], 0.008, DARK, 14, 5));
    }
    { // the singer's score, open in her left hand
      const F = (s) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.75, s * 0.28, 0, 'YXZ')).setPosition(0.09, 1.235, 0.375); P.voice = []; for (const s of [-1, 1]) for (const [w, h, t, z, c] of [[0.165, 0.235, 0.008, 0, '#8a2f3a'], [0.150, 0.215, 0.006, 0.007, PEARL]]) P.voice.push([new THREE.BoxGeometry(w, h, t), F(s).multiply(T4(s * 0.083, 0, z)), c]); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) P.voice.push([new THREE.BoxGeometry(0.115, 0.004, 0.002), F(s).multiply(T4(s * 0.083, 0.075 - i * 0.030, 0.0115)), '#6a6470']);
    }
    { // the lyre: a tortoise's shell under a skin, two horns, a yoke, seven strings; held against the left side
      const o = P.lyre = [], F = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.10, 0.30, -0.16)).setPosition(0.09, 1.10, 0.265), c0 = '#7a4a26', q = (e) => { e[1] = e[1] ? F.clone().multiply(e[1]) : F; o.push(e); };
      q(ball([0, 0, -0.03], 0.155, 0.135, 0.085, '#8a5a2c', 14)); q(ball([0, 0, 0.012], 0.140, 0.120, 0.050, '#efe0bf', 14)); for (const [x, y] of [[0, 0.06], [-0.07, -0.02], [0.07, -0.02], [0, -0.08]]) q(ball([x, y, -0.095 + (x * x + y * y) * 4], 0.035, 0.032, 0.02, '#5a3a1e', 7));
      for (const s of [-1, 1]) q(pipe([[s * 0.095, 0.07, 0.0], [s * 0.175, 0.20, 0.02], [s * 0.165, 0.33, 0.015], [s * 0.115, 0.435, -0.005]], 0.0135, c0, 16, 7)); q(rod([-0.175, 0.405, 0.006], [0.175, 0.405, 0.006], 0.011, 0.011, c0, 8)); for (const s of [-1, 1]) q(ball([s * 0.178, 0.405, 0.006], 0.018, 0.018, 0.018, '#e2aa3a', 8)); q(box([0, -0.055, 0.062], [0.09, 0.012, 0.014], '#4a2818')); for (let i = 0; i < 7; i++) q(rod([-0.036 + i * 0.012, -0.055, 0.070], [-0.066 + i * 0.022, 0.405, 0.019], 0.0014, 0.0014, '#fff6e0', 4)); }
    { // the aulos: two reed pipes, one for each hand, and a strap round the cheeks
      const o = P.aulos = []; for (const s of [-1, 1]) { const a = [s * 0.012, 1.568, 0.175], b = [s * 0.175, 1.270, 0.555], at = (t, h = 0) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h, a[2] + (b[2] - a[2]) * t + h * 0.8]; o.push(rod(a, at(0.10), 0.007, 0.009, '#e8d8a0', 8), ball(at(0.13), 0.017, 0.022, 0.017, '#f0e2c0', 9), rod(at(0.15), b, 0.0125, 0.0145, '#c98a4a', 11), rod(at(0.97), b, 0.018, 0.019, '#e2aa3a', 11)); for (const t of [0.32, 0.58]) o.push(rod(at(t - 0.008), at(t + 0.008), 0.0165, 0.0165, '#e2aa3a', 11)); for (let i = 0; i < 5; i++) o.push(ball(at(0.40 + i * 0.105, 0.011), 0.0055, 0.0055, 0.0055, DARK, 6)); } }
    P.tenor = P.voice.map(([g, m, c]) => [g.clone(), m, c === '#8a2f3a' ? '#2f4a6a' : c]);
    return P;
  }

  // ---------- playing: where the hands are (left at +x), on beat b ----------
  const H = { l: [0, 0, 0], r: [0, 0, 0], open: 0, bob: 0, sway: 0, hit: [0, 0] }, _p = new THREE.Vector3();
  const set = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; }, S = Math.sin, PI = Math.PI;
  function hands(k, b) {
    const f = S(b * PI * 4) * 0.006, sl = S(b * PI / 2); H.bob = Math.abs(S(b * PI)) * 0.018; H.sway = sl * 0.10;
    if (k === 'sax') { set(H.l, 0.022, 1.375 + f, 0.385); set(H.r, -0.125, 1.135 - f, 0.375); }
    else if (k === 'trumpet') { set(H.l, 0.045, 1.525, 0.45); set(H.r, -0.022, 1.615 + f, 0.462); }
    else if (k === 'flute') { set(H.l, -0.175, 1.545 + f, 0.225); set(H.r, -0.405, 1.535 - f, 0.250); H.sway = sl * 0.13; }
    else if (k === 'oud') { const q = S(b * PI * 4); _p.set(0.012, 0.0 + q * 0.035, 0.055).applyMatrix4(OUD); set(H.r, _p.x, _p.y, _p.z); _p.set(0.012, 0.345 + S(b * PI / 2) * 0.05, 0.030).applyMatrix4(OUD); set(H.l, _p.x, _p.y - 0.01, _p.z); H.sway = sl * 0.08; }
    else if (k === 'aulos') { set(H.l, 0.105, 1.40 + f, 0.395); set(H.r, -0.105, 1.40 - f, 0.395); H.sway = sl * 0.10; H.bob *= 1.3; }
    else if (k === 'lyre') { const q = S(b * PI * 2); set(H.r, 0.005 + q * 0.045, 1.13 + q * 0.012, 0.365); set(H.l, 0.175, 1.33 + f * 2, 0.235); H.sway = sl * 0.08; }
    else if (k === 'accordion') { H.open = 0.12 + 0.13 * (0.5 - 0.5 * Math.cos(b * PI / 2)); set(H.r, -0.268, 1.145 + f * 3, 0.325); set(H.l, 0.10 + H.open, 1.135, 0.275); H.sway = sl * 0.12; }
    else if (k === 'violin') { const q = 0.33 + 0.13 * S(b * PI) + 0.02 * S(b * PI * 4); set(H.r, BOWX.x + BOWD.x * q, BOWX.y + BOWD.y * q, BOWX.z + BOWD.z * q); _p.set(0.004, 0.405 + S(b * PI / 2) * 0.02, -0.004).applyMatrix4(VIO); set(H.l, _p.x, _p.y - 0.015, _p.z); H.sway = sl * 0.12; }
    else if (k === 'synth') { const a = Math.max(0, S(b * PI * 2)), c = Math.max(0, S(b * PI * 4 + 1)); set(H.l, 0.17 + S(b * PI / 4) * 0.05, 1.085 + a * 0.03, 0.40); set(H.r, -0.20 + S(b * PI / 2) * 0.10, 1.085 + c * 0.03, 0.40); H.bob = Math.abs(S(b * PI)) * 0.03; H.sway = sl * 0.10; }
    else if (k === 'voice' || k === 'tenor') { const q = 0.5 - (k === 'voice' ? 0.5 : -0.5) * Math.cos(b * PI / 4); set(H.l, 0.10, 1.150, 0.355); set(H.r, -0.30 - q * 0.10, 1.12 + q * 0.24, 0.27 + q * 0.06); H.bob *= 0.4; H.sway = S(b * PI / 4) * 0.12; }
    else if (k === 'pan') { for (const [h, s, o] of [[H.l, 1, 0.5], [H.r, -1, 0]]) { const u = (b * 2 + o) % 1, d = u < 0.25 ? 1 - u * 4 : u > 0.8 ? (u - 0.8) * 5 : 0, w = S(b * 1.7 + s) * 0.05; set(h, s * 0.155 + w, 1.155 - d * 0.035, 0.335); H.hit[s > 0 ? 0 : 1] = d; } H.sway = sl * 0.06; }
    return H;
  }
  // two bones: from shoulder (sx, sy, sz) to a hand at t; writes the upper arm's and the forearm's matrices (each hangs along −y)
  const _a = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(), _e = new THREE.Vector3(), _q = new THREE.Quaternion(), _o = new THREE.Vector3(1, 1, 1), DN = new THREE.Vector3(0, -1, 0), L1 = 0.27, L2 = 0.275;
  function reach(s, X, t, M1, M2) {
    _a.set(s * X, 1.365, 0); _d.set(t[0], t[1], t[2]).sub(_a); const l = Math.min(L1 + L2 - 0.004, Math.max(0.12, _d.length())); _d.normalize();
    const c = (L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), h = Math.sqrt(Math.max(0, 1 - c * c)) * L1; _u.set(s * 0.62, -1, -0.12); _u.addScaledVector(_d, -_u.dot(_d)).normalize();
    _e.copy(_a).addScaledVector(_d, c * L1).addScaledVector(_u, h);
    M1.compose(_a, _q.setFromUnitVectors(DN, _u.copy(_e).sub(_a).normalize()), _o); _a.addScaledVector(_d, l); M2.compose(_e, _q.setFromUnitVectors(DN, _a.sub(_e).normalize()), _o);
  }
  // the accordion's halves and bellows, and the pan's mallets, as the hands have them (into m, in the player's frame)
  const _b = new THREE.Vector3(), _w = new THREE.Vector3();
  function held(k, i, m) {
    if (k === 'accordion') { const o = H.open; if (i === 0) m.makeRotationY(0.06).setPosition(-0.09, 1.145, 0.262); else if (i === 1) m.makeRotationFromEuler(_eu.set(0, -0.10 - o * 0.5, -o * 0.35)).setPosition(-0.09 + o, 1.145, 0.262 - o * 0.10); else m.makeRotationFromEuler(_eu.set(0, 0.10 + o * 0.15, -o * 0.10)).scale(_w.set(o, 1, 1)).setPosition(-0.09, 1.145, 0.262); return m; }
    if (k === 'violin') { _b.set(H.r[0], H.r[1], H.r[2]); return m.compose(_b, _q.setFromUnitVectors(DN, _w.copy(BOWX).sub(_b).normalize()), _u.set(1, 1, 1)); }
    const s = i ? -1 : 1, h = i ? H.r : H.l, d = H.hit[i]; _b.set(h[0], h[1] - 0.01, h[2] + 0.045); _w.set(h[0] * 0.75 + s * 0.02, PAN[1] - 0.045 + (1 - d) * 0.10, PAN[2] + 0.02); const l = _w.sub(_b).length(); return m.compose(_b, _q.setFromUnitVectors(DN, _w.normalize()), _u.set(1, l, 1));
  }
  const _eu = new THREE.Euler();

  // ---------- who they are, and what they stand on ----------
  const WHO = {
    sax: { style: 'business', torso: 'jacket', top: 0x2f4a6a, pants: 0x26242e, leg: 'trousers', hat: null, skin: 0x7a4a2c, hair: 0x1f1a18, hairV: 'short', rug: ['#c98a2e', '#2f4a6a'], look: { spec: true, beard: true, hair: 'short' } },
    trumpet: { style: 'oldtown', torso: 'jacket', top: 0x8e2f2a, pants: 0x3a3550, leg: 'trousers', hat: null, skin: 0xe8b48c, hair: 0x4a2f20, hairV: 'short', rug: ['#b5402f', '#f0d9a0'], look: { hair: 'curls' } },
    flute: { style: 'park', torso: 'dress', top: 0x2f7f86, pants: 0x2f7f86, leg: 'bare', hat: null, skin: 0xf0c4a0, hair: 0xa8552a, hairV: 'long', rug: ['#2f8f9d', '#f2efe6'], look: { hair: 'long' } },
    oud: { style: 'market', torso: 'tee', top: 0xf2ead8, pants: 0x5a4636, leg: 'trousers', hat: null, skin: 0xb87a4e, hair: 0x1f1a18, hairV: 'short', rug: ['#8a3f6a', '#e8b84a'], look: { beard: true, hair: 'curls' } },
    accordion: { style: 'canals', torso: 'tee', top: 0xf6f1e7, pants: 0x2c3550, leg: 'trousers', hat: null, skin: 0xe6b08a, hair: 0x6b4a30, hairV: 'short', rug: ['#2f5f8a', '#f2efe6'], look: { hair: 'bun' } },
    synth: { style: 'docks', torso: 'jacket', top: 0x5a3fa0, pants: 0x1f1d2a, leg: 'trousers', hat: null, skin: 0xe2ad84, hair: 0x18141a, hairV: 'short', rug: ['#2b2f52', '#e04bff'], look: { hair: 'bun', spec: true } },
    voice: { style: 'business', torso: 'dress', top: 0x9c2438, pants: 0x9c2438, leg: 'bare', hat: null, skin: 0x8a5636, hair: 0x1f1a18, hairV: 'long', rug: ['#9c2438', '#e8c87a'], look: { hair: 'bun' } },
    tenor: { style: 'business', torso: 'jacket', top: 0x2a2f4a, pants: 0x24222c, leg: 'trousers', hat: null, skin: 0xd9a07a, hair: 0x2a1c14, hairV: 'short', rug: ['#1f2a44', '#e8c87a'], look: { hair: 'curls', beard: true } },
    violin: { style: 'business', torso: 'jacket', top: 0x24222c, pants: 0x24222c, leg: 'trousers', hat: null, skin: 0xefc4a0, hair: 0x9a9088, hairV: 'short', rug: ['#1f2a44', '#e8c87a'], look: { hair: 'short', spec: true } },
    lyre: { style: 'oldtown', torso: 'dress', top: 0xf2ead8, pants: 0xf2ead8, leg: 'bare', hat: null, skin: 0xd9a07a, hair: 0x2a1c14, hairV: 'long', rug: ['#b8604a', '#f2e8d2'], look: { hair: 'bun' } },
    aulos: { style: 'market', torso: 'dress', top: 0xc9853a, pants: 0xc9853a, leg: 'bare', hat: null, skin: 0x9a6238, hair: 0x1f1a18, hairV: 'short', rug: ['#b8604a', '#f2e8d2'], look: { hair: 'curls', beard: true } },
    pan: { style: 'lake', torso: 'tee', top: 0xf2b632, pants: 0x2f6f8f, leg: 'trousers', hat: null, skin: 0x5e3822, hair: 0x18141a, hairV: 'short', rug: ['#3aa88a', '#f2c14e'], look: { hair: 'curls', shorts: true } },
  };
  // a round wooden podium with a rug on it, the instrument's case open in front with its lining and a few coins, a flask
  function stage(H2, inst, x, z, yaw, floor = null) {
    const ground = floor === null ? terrainAt : () => floor;
    const { K, B } = H2, w = WHO[inst] || WHO.sax, fx = S(yaw), fz = Math.cos(yaw); let y0 = -1e9, y1 = 1e9; for (let i = 0; i < 9; i++) { const a = i / 8 * 6.2832, r = i ? 1.0 : 0, t = ground(x + S(a) * r, z + Math.cos(a) * r); y0 = Math.max(y0, t); y1 = Math.min(y1, t); }
    const y = y0 + 0.14, flat = { outlineT: 0, edges: false }, thin = { outlineT: 0.02, edges: false };
    B.add(new THREE.CylinderGeometry(1.06, 1.08, y - y1 + 0.1, 28), T4(x, (y + y1 - 0.1) / 2, z), '#a87a4a', 'plain', { outlineT: 0.03, edges: false }); B.add(new THREE.CylinderGeometry(1.02, 1.02, 0.02, 28), T4(x, y + 0.004, z), '#c79a64', 'plain', flat);
    for (const [r, h, c] of [[0.86, 0.018, w.rug[1]], [0.80, 0.024, w.rug[0]]]) B.add(new THREE.CylinderGeometry(r, r, h, 28), T4(x, y + 0.012 + h / 2, z), c, 'plain', flat);
    if (inst === 'synth') return y + 0.045;
    // (everything on the ground lies at the ground's own height and slope)
    const lay = (g, px, py, pz, c, rot = null, o = thin) => { const cx = x + fx * 1.65, cz = z + fz * 1.65, sl = (ground(cx + fx * 0.4, cz + fz * 0.4) - ground(cx - fx * 0.4, cz - fz * 0.4)) / 0.8, sr = (ground(cx + fz * 0.5, cz - fx * 0.5) - ground(cx - fz * 0.5, cz + fx * 0.5)), m = T4(cx, ground(cx, cz), cz).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.atan(sl), yaw, Math.atan(sr), 'YXZ'))).multiply(T4(px, py, pz, ...(rot || [0, 0, 0]))); B.add(g, m, c, 'plain', o); };
    const [cw, cd] = { sax: [0.86, 0.36], trumpet: [0.62, 0.28], flute: [0.56, 0.16], oud: [0.98, 0.46], accordion: [0.66, 0.46], pan: [0.74, 0.70], violin: [0.78, 0.26], voice: [0.44, 0.32], tenor: [0.44, 0.32] }[inst] || [0.8, 0.36], BX = (a, b, c) => new THREE.BoxGeometry(a, b, c), shell = '#3a2a2c', lin = w.rug[0];
    lay(BX(cw, 0.11, cd), 0, 0.055, 0, shell); lay(BX(cw - 0.05, 0.012, cd - 0.05), 0, 0.112, 0, lin, null, flat); lay(BX(cw, cd, 0.07), 0, 0.10 + cd * 0.47, -cd / 2 - 0.09, shell, [-0.24, 0, 0]); lay(BX(cw - 0.06, cd - 0.05, 0.012), 0, 0.105 + cd * 0.475, -cd / 2 - 0.052, lin, [-0.24, 0, 0], flat);
    const r = U.rng(inst.length * 31 + Math.abs(x | 0)); for (let i = 0; i < 13; i++) lay(new THREE.CylinderGeometry(0.02, 0.02, 0.007, 9), (r() - 0.5) * (cw - 0.16), 0.122 + (i % 3) * 0.004, (r() - 0.5) * (cd - 0.12), i % 3 ? '#e8b84a' : '#d8dee4', [0.1 * r(), 0, 0.1 * r()], flat); for (let i = 0; i < 2; i++) lay(BX(0.13, 0.004, 0.065), (r() - 0.5) * (cw - 0.3), 0.128, (r() - 0.5) * (cd - 0.14), i ? '#8fb8a0' : '#d9a0a8', [0, r() * 3, 0], flat);
    // a flask and a folded jacket at the back of the podium
    const bx = x - fx * 0.55 + fz * 0.66, bz = z - fz * 0.55 - fx * 0.66; B.add(new THREE.CylinderGeometry(0.045, 0.05, 0.22, 10), T4(bx, y + 0.13, bz), w.rug[1], 'plain', thin); B.add(new THREE.CylinderGeometry(0.034, 0.045, 0.05, 10), T4(bx, y + 0.265, bz), '#dde4ea', 'plain', flat);
    return y + 0.045;
  }
  return { parts, hands, reach, held, stage, WHO };
})();
