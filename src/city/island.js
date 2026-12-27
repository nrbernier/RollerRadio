// ============================================================
//  THE ISLE — across the lake, where the steamer makes its second stop: a landing, a handful of houses with a café and
//  a little harbour, and on the rock a small castle. Its wall is one long grind all the way round; a lift goes up the
//  keep, and from the top a cable runs down to the landing.
// ============================================================
const ISLE = { x: -336, z: 1058, px: 24, pz: 6, top: 5.6, low: 2.5, pier: -336 };
ISLE.cx = ISLE.x + ISLE.px; ISLE.cz = ISLE.z + ISLE.pz; ISLE.y = ISLE.top + ISLE.low;      // (the castle's court)
// how far inside the isle's shore (metres, roughly; negative: out in the water)
function isleIn(x, z) { const u = x - ISLE.x, v = z - ISLE.z, a = Math.atan2(v / 52, u / 74); return (1 - Math.hypot(u / 74, v / 52) / (1 + 0.07 * Math.sin(3 * a + 0.6) + 0.05 * Math.sin(5 * a + 2))) * 55; }
function isleH(x, z) {
  const d = isleIn(x, z); if (d < -40) return -99; let h = d > 0 ? ISLE.low * U.smooth(U.clamp(d / 11, 0, 1)) : Math.max(-10, d * 0.35);
  const u = x - ISLE.cx, v = z - ISLE.cz, q = Math.hypot(u, v), w = U.smooth(U.clamp((-u / (q || 1) - 0.2) / 0.6, 0, 1));      // (a gentle way up on the village's side, a rock on the others)
  return h + ISLE.top * U.smooth(U.clamp(1 - (q - 27) / U.lerp(9, 29, w), 0, 1)) * U.smooth(U.clamp(d / 7, 0, 1));
}
function islePaint(x, z, y, steep, out) {
  const d = isleIn(x, z); if (d < -12) return; const c = _gc; out.set(d < 5 ? '#e2d3a4' : '#6f9a52'); if (d > 3 && d < 11) out.lerp(c.set('#e2d3a4'), 1 - (d - 3) / 8);
  if (steep > 0.34) out.lerp(c.set('#978c7a'), U.clamp((steep - 0.34) * 4, 0, 0.9)); out.multiplyScalar(0.96 + 0.06 * Math.sin(x * 0.11) * Math.sin(z * 0.13)); if (y < -0.4) out.lerp(c.set('#6f8a8a'), U.clamp(-y / 4, 0, 0.7));
}
function buildIsland(H) {
  const { K, W, B, F, S } = H, r = U.rng(4711), stone = '#c9bfa9', cap = '#dcd2bc', tile = '#a34f38', g = ISLE.y, X = (u) => ISLE.cx + u, Z = (v) => ISLE.cz + v;
  const M4 = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  // a box lying along a line on the ground (thick across it)
  const ob = (a, b, t, y0, y1, col, kind = 'stone', far = false, ext = 0.12) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = M4((a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1])); B.add(new THREE.BoxGeometry(t, y1 - y0, L + ext * 2), m, col, kind, { outlineT: 0, edges: false }); if (far) F.add(new THREE.BoxGeometry(t - 0.5, y1 - y0 - 0.25, L), m, col, { mat: 'stone' }); };
  const tower = (x, z, rad, y0, y1, roofH, flag, far = true) => {
    K.cyl(x, y0, z, rad, y1 - y0, stone, { outline: 0, seg: 16, kind: 'stone' }); K.cyl(x, y1 - 1.1, z, rad + 0.32, 1.1, cap, { outline: 0, seg: 16, kind: 'stone' }); K.cyl(x, y1 - 1.45, z, rad + 0.16, 0.35, stone, { outline: 0, seg: 16, kind: 'stone' });
    B.add(new THREE.ConeGeometry(rad + 0.95, roofH, 16), M4(x, y1 + roofH / 2, z), tile, 'roof', { outlineT: 0 });
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 + 0.5, yy = y0 + (y1 - y0) * (0.55 + 0.17 * (k % 3)); B.add(new THREE.BoxGeometry(0.34, 1.2, 0.2), M4(x + Math.sin(a) * rad, yy, z + Math.cos(a) * rad, a), '#2a2430', 'plain', { outlineT: 0, edges: false, solid: false }); }
    W.boxes.push({ x0: x - rad * 0.84, y0, z0: z - rad * 0.84, x1: x + rad * 0.84, y1, z1: z + rad * 0.84, tag: 'tower' });
    if (far) { F.add(new THREE.CylinderGeometry(rad - 0.2, rad - 0.2, y1 - y0, 14), M4(x, (y0 + y1) / 2, z), stone, { mat: 'stone' }); F.add(new THREE.ConeGeometry(rad + 0.7, roofH - 0.3, 14), M4(x, y1 + roofH / 2 - 0.1, z), tile); }
    if (flag) { const h = 3.4, yy = y1 + roofH - 0.3; K.cyl(x, yy, z, 0.07, h, '#3a3550', { outline: 0, seg: 5 }); (W.pennants = W.pennants || []).push([x, yy + h - 0.7, z, flag]); }
  };

  // ---- the landing: the same boards as the lighthouse pier's, up to the steamer's plank ----
  const px = ISLE.pier, z0 = 987.2, py = 2.72, z1 = ISLE.z - 39, plank = '#9a7a58';
  S.add(px, py, z0, px, py, z1 - 6, 2.6); S.add(px, py, z1 - 6, px, terrainAt(px, z1) + 0.05, z1, 2.6);
  for (let z = z0; z < z1 - 0.1; z += 3) { const t = U.clamp((z + 1.5 - (z1 - 6)) / 6, 0, 1), y = U.lerp(py, terrainAt(px, z1) + 0.05, t); B.add(new THREE.BoxGeometry(5.4, 0.3, 3.05), M4(px, y - 0.15, z + 1.5), plank, 'wood', { outlineT: 0, edges: false }); if (Math.round((z - z0) / 3) % 3 === 0) for (const s of [-1, 1]) K.cyl(px + s * 2.45, -4, z + 0.3, 0.22, y + 4.9, '#5a4430', { outline: 0, seg: 7 }); }
  F.box(px - 2.6, py - 0.6, z0, px + 2.6, py - 0.05, z1, plank, 0.1);
  for (const s of [-1, 1]) K.rail([[px + s * 2.5, py + 1, z0 + 10.5], [px + s * 2.5, py + 1, z1 - 7]], { color: '#e9e4f5', postColor: '#5a4430', postMax: 1.2 });
  // the landing's head: wide enough to pull up on, a rail along the water either side of the steamer's plank
  S.add(px, py, z0, px, py, z0 + 9, 6.2); K.box(px - 6.2, py - 0.36, z0, px - 2.7, py - 0.04, z0 + 9, plank, 'wood', { outlineT: 0 }); W.boxes.pop(); K.box(px + 2.7, py - 0.36, z0, px + 6.2, py - 0.04, z0 + 9, plank, 'wood', { outlineT: 0 }); W.boxes.pop(); F.box(px - 6.1, py - 0.4, z0, px + 6.1, py - 0.05, z0 + 9, plank, 0.1);
  for (const [u, v] of [[-5.8, 0.5], [5.8, 0.5], [-5.8, 8.6], [5.8, 8.6]]) K.cyl(px + u, -4, z0 + v, 0.24, py + 4, '#5a4430', { outline: 0, seg: 7 });
  for (const s of [-1, 1]) K.rail([[px + s * 1.7, py + 1, z0 + 0.3], [px + s * 6, py + 1, z0 + 0.3], [px + s * 6, py + 1, z0 + 8.8], [px + s * 2.9, py + 1, z0 + 8.8]], { color: '#e9e4f5', postColor: '#5a4430', postMax: 1.2, round: 0.8, guard: true });
  H.bench(px + 4.4, z0 + 6.6, true, { y: py, view: true }); for (const [u, v] of [[-4.6, 6.8], [-3.7, 7.2], [-4.3, 7.0]]) K.box(px + u - 0.4, py + (u === -4.3 ? 0.75 : 0), z0 + v - 0.4, px + u + 0.4, py + (u === -4.3 ? 1.4 : 0.75), z0 + v + 0.4, '#b88a54', 'wood', { outlineT: 0 });
  H.lamp(px + 4.6, z0 + 1.2, { y: py, style: 'globe', h: 3.2, color: '#1f2a3a' }); H.lamp(px - 1.9, z1 - 8, { y: py, style: 'globe', h: 3.2, color: '#1f2a3a' });
  H.sign('THE ISLE', px - 3.4, terrainAt(px, z1 + 1) + 2.6, z1 + 1, Math.PI, 3.2, 0.8, '#2f5f8a', '#fff6e0'); for (const s of [-1, 1]) K.cyl(px - 3.4 + s * 1.3, terrainAt(px - 3.4, z1 + 1) - 0.3, z1 + 1.1, 0.07, 3.0, '#3a3550', { outline: 0, seg: 5 });
  for (const [u, v, a] of [[-4.6, 2.2, 3.14], [1.9, 15, 1.57]]) W.npcs.push({ kind: 'stand', pts: [[px + u, z0 + v, a, py]], style: 'lake' });

  // ---- the lane: from the landing through the houses and up to the gate; a branch to the harbour; the walk round the shore ----
  const lane = [[px, z1 - 0.5], [px - 1, z1 + 7], [px - 12, ISLE.z - 22], [px - 30, ISLE.z - 11], [px - 33, ISLE.z + 4], [px - 24, ISLE.z + 12], [px - 9, ISLE.z + 10], [X(-23), Z(-3)]], sm = smoothPath(lane, 3);
  H.path(sm, 4.6, '#c9bda6', 'cobble'); H.line(sm, 3);
  const shore = []; for (let k = 0; k <= 60; k++) { const a = k / 60 * 6.28319 + 2.6; let t = 0.5; for (let i = 0; i < 40; i++) { t += 0.02; if (isleIn(ISLE.x + Math.cos(a) * 74 * t, ISLE.z + Math.sin(a) * 52 * t) < 9.5) break; } shore.push([ISLE.x + Math.cos(a) * 74 * t, ISLE.z + Math.sin(a) * 52 * t]); }
  H.path(shore, 2.2, '#cbb98e', 'gravel'); H.line(shore, 1.6); W.npcs.push({ kind: 'walk', paths: [shore, sm], n: 9, style: 'lake', dogs: 0.25 });
  // the houses
  for (const [u, v, w, d, f, h, type, shop] of [[-50, -14, 7, 8, 'e', 5.4, 'gable', 1], [-51, -3, 7.5, 7, 'e', 6.4, 'timber', 0], [-49, 8, 7, 8, 'e', 5.0, 'steep', 0], [-40, 20.5, 8.5, 7, 'n', 5.6, 'gable', 0], [-20, -4.5, 7, 7.5, 'w', 5.8, 'timber', 0]]) {
    const x = ISLE.x + u, z = ISLE.z + v; oldHouse(H, x - w / 2, z - d / 2, x + w / 2, z + d / 2, r, { front: f, type, h, shop, slopeX: f === 'n' || f === 's' ? false : true }); H.reserve([x - w / 2 - 1, z - d / 2 - 1, x + w / 2 + 1, z + d / 2 + 1]); }
  H.cafe(px - 27, ISLE.z - 6, px - 16.5, ISLE.z + 5, 'lake', r, { parasol: ['#e4572e', '#f2efe6', '#e8b84a'], busy: 0.8 }); H.reserve([px - 27, ISLE.z - 6, px - 16.5, ISLE.z + 5]);
  { const x = px - 38, z = ISLE.z - 25; H.busker('oud', x + 13, z + 11, 2.4); }
  // the harbour: a short jetty on the west shore, rowing boats, nets drying
  { const v = -12; let hx = ISLE.x - 50; while (terrainAt(hx, ISLE.z + v) > 0.5) hx -= 0.5; const zz = ISLE.z + v; S.add(hx + 3, terrainAt(hx + 3, zz) + 0.04, zz, hx - 1, 0.9, zz, 1.2); S.add(hx - 1, 0.9, zz, hx - 17, 0.9, zz, 1.2);
    for (let x = hx - 17; x < hx + 2.5; x += 2) B.box(x, 0.6, zz - 1.2, x + 1.92, 0.88, zz + 1.2, plank, 'wood', { outlineT: 0, edges: false }); for (let x = hx - 16; x < hx; x += 5) for (const s of [-1, 1]) K.cyl(x, -4, zz + s * 1.15, 0.14, 5.4, '#5a4430', { outline: 0, seg: 6 });
    [['#c4523a', -13, 3.1, 0.1], ['#2f6f9d', -7, 3.0, -0.08], ['#e8b84a', -12, -3.1, 3.2], ['#3e8f86', -5, -3.0, 3.05]].forEach(([c, u, s, a]) => { B.add(boatHull(1.7, 5, 0.7), M4(hx + u, 0.42, zz + s, a), c, 'plain', { outlineT: 0, edges: false }); B.add(boatHull(1.35, 4.4, 0.1), M4(hx + u, 0.36, zz + s, a), '#c9a878', 'plain', { outlineT: 0, edges: false }); for (const q of [-0.9, 0.6]) B.add(new THREE.BoxGeometry(1.25, 0.06, 0.3), M4(hx + u, 0.36, zz + s + q, a), '#8a6a48', 'plain', { outlineT: 0, edges: false }); B.solidBox(hx + u, 0.3, zz + s, 1.5, 0.7, 4.6, 0, true); H.sound(hx + u, 1, zz + s, 3, 'rigging'); });
    W.npcs.push({ kind: 'stand', pts: [[hx - 16.2, zz, -1.57, 1.42, 'sit']], style: 'docks' }); K.box(hx - 16.5, 0.9, zz - 0.3, hx - 15.9, 1.35, zz + 0.3, '#8a6a48', 'wood', { outlineT: 0 });
    for (let k = 0; k < 3; k++) { const x = hx + 6 + k * 3, y = terrainAt(x, zz + 5); K.cyl(x, y - 0.2, zz + 5, 0.07, 2.2, '#6b4a35', { outline: 0, seg: 5 }); if (k < 2) { K.rail([[x, y + 1.9, zz + 5], [x + 3, terrainAt(x + 3, zz + 5) + 1.9, zz + 5]], { color: '#6b4a35', posts: false }); B.add(new THREE.BoxGeometry(2.8, 1.1, 0.05), M4(x + 1.5, y + 1.3, zz + 5), '#6f8f86', 'plain', { outlineT: 0, edges: false, solid: false }); } } }

  // ---- the castle ----
  const C = [[-20, -15], [4, -20], [21, -8], [20, 13], [-2, 20], [-21, 9]].map(([u, v]) => [X(u), Z(v)]), n = C.length, wt = g + 5.2, wy = wt + 0.25, th = 2.9;
  { // the court: one round of cobbles
    const pos = [], NA = 48; for (let i = 0; i < 6; i++) for (let k = 0; k < NA; k++) { const p = (a, b) => { const t = b / NA * 6.28319, q = 25 * a / 6; return [X(Math.cos(t) * q * 0.98), g + 0.09, Z(Math.sin(t) * q * 0.9)]; }, a = p(i, k), b = p(i + 1, k), c = p(i + 1, k + 1), d = p(i, k + 1); pos.push(...a, ...c, ...b, ...a, ...d, ...c); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals(); B.add(q, null, '#cfc5b2', 'cobble', { outlineT: 0, edges: false }); }
  H.reserve([X(-26), Z(-26), X(27), Z(27)]);
  const inset = (k, m) => { const A = C[(k + n - 1) % n], P = C[k], Q = C[(k + 1) % n], nr = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, u = nr(A, P), v = nr(P, Q), s = 1 + u[0] * v[0] + u[1] * v[1]; return [P[0] + (u[0] + v[0]) / s * m, P[1] + (u[1] + v[1]) / s * m]; };      // (+: into the court)
  const gate = 5, gm = 0.5, flags = ['#e4572e', '#e8b84a', '#2f6f9d', '#e4572e', '#e8b84a', '#2f6f9d'];
  for (let k = 0; k < n; k++) {
    const A = C[k], Q = C[(k + 1) % n], L = Math.hypot(Q[0] - A[0], Q[1] - A[1]), tx = (Q[0] - A[0]) / L, tz = (Q[1] - A[1]) / L, nx = -tz, nz = tx, at = (s, m = 0) => [A[0] + tx * s + nx * m, A[1] + tz * s + nz * m], ry = Math.atan2(tx, tz);
    const spans = k === gate ? [[0, L * gm - 2.3], [L * gm + 2.3, L]] : [[0, L]];
    for (const [a, b] of spans) { ob(at(a), at(b), th, g - 3.5, wt, stone, 'stone', true); const N = Math.ceil((b - a) / 2.4); for (let i = 0; i < N; i++) { const [x, z] = at(a + (i + 0.5) * (b - a) / N); W.boxes.push({ x0: x - 1.45, y0: g - 3.5, z0: z - 1.45, x1: x + 1.45, y1: wt, z1: z + 1.45, tag: 'wall' }); } }
    if (k === gate) { ob(at(L * gm - 2.3), at(L * gm + 2.3), th, g + 3.9, wt, stone, 'stone', true); for (let i = -2; i <= 2; i++) { const [x, z] = at(L * gm + i * 0.85); B.add(new THREE.BoxGeometry(0.14, 1.2, 0.14), M4(x, g + 3.5, z), '#2a2622', 'plain', { outlineT: 0, edges: false, solid: false }); }
      for (const s of [-1, 1]) { const [x, z] = at(L * gm + s * 4.4, -1.3); tower(x, z, 2.05, g - 3.5, g + 8.2, 4.2, null); const [lx, lz] = at(L * gm + s * 2.2, -2.0); B.add(new THREE.BoxGeometry(0.34, 0.5, 0.34), M4(lx, g + 3.0, lz, ry), '#ffd58a', 'lamp', { outlineT: 0, edges: false }); W.lamps.push([lx, g + 3, lz]); const [bx, bz] = at(L * gm + s * 4.4, -3.4); B.add(new THREE.BoxGeometry(0.06, 3.2, 1.1), M4(bx, g + 4.7, bz, ry), s > 0 ? '#e4572e' : '#e8b84a', 'plain', { outlineT: 0, edges: false, solid: false }); }
      for (const m of [-1.5, 1.5]) { const [x, z] = at(L * gm, m); B.add(new THREE.TorusGeometry(2.3, 0.26, 6, 16, Math.PI), M4(x, g + 1.95, z, ry + Math.PI / 2), cap, 'plain', { outlineT: 0, edges: false, solid: false }); } H.pool(...at(L * gm, -5), 6, '#ffc870'); }
    // the walk along the top, its coping, the battlements outside (the wall's little windows below them)
    ob(at(0), at(L), th + 0.4, wt, wy, cap, 'stone'); S.add(A[0], wy, A[1], Q[0], wy, Q[1], 1.5); S.add(A[0] - 1.3, wy, A[1], A[0] + 1.3, wy, A[1], 1.4);
    ob(at(0, -1.28), at(L, -1.28), 0.42, wy, wy + 0.42, stone, 'stone', false, 0);
    const nm = Math.floor(L / 1.9); for (let i = 0; i <= nm; i++) { const [x, z] = at((i + 0.5) * L / (nm + 1), -1.28); H.put(H.SH.BOX, x, wy + 0.75, z, 0.5, 1.5, 1.0, stone, 'stone', 0, ry); H.put(H.SH.BOX, x, wy + 1.54, z, 0.62, 0.14, 1.12, cap, 'stone', 0, ry); }
    for (let s = 5; s < L - 4; s += 5.5) if (!(k === gate && Math.abs(s - L * gm) < 7)) { const [x, z] = at(s, -th / 2 - 0.02); B.add(new THREE.BoxGeometry(0.1, 1.3, 0.32), M4(x, g + 2.6, z, ry), '#2a2430', 'plain', { outlineT: 0, edges: false, solid: false }); }
    // a corner tower, standing out from the wall
    const o = inset(k, -3.1), tall = k === 4; tower(o[0], o[1], tall ? 3.5 : 3.1, g - 6, g + (tall ? 15.5 : 9.4 + (k % 2)), tall ? 6.6 : 5.4, flags[k]);
  }
  // the steps up to the walk, inside the north wall
  const A0 = C[0], B0 = C[1], L0 = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), tx = (B0[0] - A0[0]) / L0, tz = (B0[1] - A0[1]) / L0, on = (s, m) => [A0[0] + tx * s - tz * m, A0[1] + tz * s + tx * m], sa = on(3.5, 3.0), sb = on(17.5, 3.0), sc = on(20.8, 3.0);
  S.add(sa[0], g + 0.05, sa[1], sb[0], wy, sb[1], 1.45); S.add(sb[0], wy, sb[1], sc[0], wy, sc[1], 1.45);
  for (let i = 0; i < 14; i++) { const s0 = 3.5 + i, y = U.lerp(g, wy, (i + 1) / 14); ob(on(s0, 3), on(s0 + 1, 3), 2.9, g - 0.5, y - 0.04, i % 2 ? '#bfb49e' : '#c6bba5', 'stone', false, 0); } ob(on(17.5, 3), on(20.8, 3), 2.9, g - 0.5, wy - 0.04, stone, 'stone', false, 0);
  { const a = on(4.5, 4.35), b = on(17.5, 4.35), c = on(20.6, 4.35); K.rail([[a[0], g + 1.35, a[1]], [b[0], wy + 1, b[1]], [c[0], wy + 1, c[1]]], { color: '#5a4636', postColor: '#4a3a2c', postMax: 1.1, round: 1 }); }
  // the rail round the walk: one long line, from one side of the steps round to the other
  { const P = [], y = wy + 1, m = 1.32, s = on(21.6, m), e = on(16.8, m); P.push([s[0], y, s[1]]); for (let k = 1; k <= n; k++) { const q = inset(k % n, m); P.push([q[0], y, q[1]]); } P.push([e[0], y, e[1]]); K.rail(P, { color: '#5a4636', postColor: '#4a3a2c', postMax: 0.95, round: 2.4, guard: true }); }
  // the keep: square, a turret at each corner, a stone deck on top with a lift up from the court
  { const x0 = X(1), x1 = X(11), k0 = Z(-9), k1 = Z(1), yt = g + 19, mx = X(6), mz = Z(-4); K.box(x0, g - 1.5, k0, x1, yt, k1, '#d2c8b2', 'stone', { outlineT: 0 }); F.add(new THREE.BoxGeometry(9.4, 20.2, 9.4), M4(mx, g + 8.6, mz), '#d2c8b2', { mat: 'stone' });
    for (const yy of [g + 0.6, g + 6.6, g + 12.8]) B.box(x0 - 0.12, yy, k0 - 0.12, x1 + 0.12, yy + 0.3, k1 + 0.12, cap, 'stone', { outlineT: 0, edges: false, solid: false });
    K.box(x0 - 0.7, yt, k0 - 0.7, x1 + 0.7, yt + 0.5, k1 + 0.7, cap, 'stone', { outlineT: 0 }); const y = yt + 0.5;
    for (let i = 0; i < 13; i++) { B.box(x0 - 0.6 + i * 0.9, yt - 0.7, k0 - 0.55, x0 - 0.2 + i * 0.9, yt, k0, stone, 'stone', { outlineT: 0, edges: false, solid: false }); B.box(x0 - 0.6 + i * 0.9, yt - 0.7, k1, x0 - 0.2 + i * 0.9, yt, k1 + 0.55, stone, 'stone', { outlineT: 0, edges: false, solid: false }); }
    for (let i = 0; i < 5; i++) for (const s of [0, 1]) { const c = x0 + 1 + i * 2; if (!(s === 0 && i === 0)) K.box(c - 0.5, y, (s ? k1 + 0.2 : k0 - 0.6), c + 0.5, y + 1.15, (s ? k1 + 0.6 : k0 - 0.2), stone, 'stone', { outlineT: 0 }); const d = k0 + 1 + i * 2; K.box((s ? x1 + 0.2 : x0 - 0.6), y, d - 0.5, (s ? x1 + 0.6 : x0 - 0.2), y + 1.15, d + 0.5, stone, 'stone', { outlineT: 0 }); }
    for (const [cx, cz, h] of [[x1 + 0.2, k0 - 0.2, 4.2], [x1 + 0.2, k1 + 0.2, 3.2], [x0 - 0.2, k1 + 0.2, 3.2]]) { K.cyl(cx, yt - 2.6, cz, 1.25, 2.6 + h, stone, { outline: 0, seg: 12, kind: 'stone', r2: 1.25 }); B.add(new THREE.ConeGeometry(1.25, 1.8, 12), new THREE.Matrix4().makeRotationX(Math.PI).setPosition(cx, yt - 3.5, cz), stone, 'stone', { outlineT: 0, solid: false }); B.add(new THREE.ConeGeometry(1.75, 3.4, 12), M4(cx, yt + h + 1.7, cz), tile, 'roof', { outlineT: 0 }); F.add(new THREE.CylinderGeometry(1.1, 1.1, h + 2, 8), M4(cx, yt + h / 2 - 1, cz), stone, { mat: 'stone' }); F.add(new THREE.ConeGeometry(1.6, 3.3, 8), M4(cx, yt + h + 1.6, cz), tile); }
    // the lift's two doors
    K.box(x1 - 4.4, y, k0 + 0.6, x1 - 0.9, y + 3, k0 + 3.4, stone, 'stone', { outlineT: 0 }); B.add(new THREE.ConeGeometry(2.75, 2.2, 4), M4(x1 - 2.65, y + 4.1, k0 + 2, Math.PI / 4), tile, 'roof', { outlineT: 0 });
    const door = (dx, dy, dz) => { B.box(dx - 1.05, dy, dz - 0.05, dx + 1.05, dy + 2.5, dz + 0.1, '#6b4326', 'wood', { outlineT: 0, edges: false, solid: false }); for (const yy of [0.5, 1.9]) B.box(dx - 1.05, dy + yy, dz + 0.1, dx + 1.05, dy + yy + 0.14, dz + 0.14, '#2a2622', 'plain', { outlineT: 0, edges: false, solid: false }); B.add(new THREE.TorusGeometry(1.15, 0.2, 5, 14, Math.PI), M4(dx, dy + 1.6, dz + 0.1), cap, 'plain', { outlineT: 0, edges: false, solid: false }); for (const s of [-1, 1]) { B.box(dx + s * 1.75 - 0.15, dy + 1.9, dz, dx + s * 1.75 + 0.15, dy + 2.4, dz + 0.3, '#ffd58a', 'lamp', { outlineT: 0, edges: false, solid: false }); W.lamps.push([dx + s * 1.75, dy + 2.2, dz + 0.6]); } };
    door(mx, g + 0.09, k1); H.sign('UP TO THE TOP', mx, g + 3.7, k1 + 0.25, 0, 3.6, 0.7, '#7a3a2a', '#fff1d0', { oneSide: true }); door(x1 - 2.65, y, k0 + 3.4); H.pool(mx, k1 + 2.5, 4.5, '#ffc870', g + 0.05);
    (W.lifts = W.lifts || []).push({ ax: mx, ay: g + 0.1, az: k1 + 1.6, af: 1, bx: x1 - 2.65, by: y, bz: k0 + 5.1, bf: 1, r: 1.4 });
    K.cyl(mx, y, mz, 0.14, 7.5, '#6b4a35', { outline: 0, seg: 7 }); (W.pennants = W.pennants || []).push([mx, y + 6.4, mz, '#e4572e', 1.9]);
    // the cable: from the gap in the battlements down to the landing
    const a = [x0 + 0.6, y + 1.5, k0 - 0.1], b = [px + 5.5, terrainAt(px + 5.5, z1 + 4) + 4.6, z1 + 4]; K.rail([a, b], { kind: 'cable', color: '#2a2838', sag: 0.3, posts: false, endBoost: 1 }); K.cyl(a[0], y, a[2], 0.13, 1.6, '#6b4a35', { outline: 0, seg: 6 }); K.cyl(b[0], b[1] - 5, b[2], 0.2, 5.5, '#6b4a35', { outline: 0, seg: 8 });
    H.bench(x0 + 3, k1 - 1.4, true, { y, view: true }); ISLE.keep = [mx, y, mz];
    // washing day: a line from the keep to the hall
  }
  // the hall, a tree in the court, a well, a few people
  { const f = H.bldg(X(-8), Z(6.5), X(7), Z(12.8), 5.4, '#e9dcc0', { kind: 'oldhouse', trim: false, outline: 0 }); H.roof(X(-8), Z(6.5), X(7), Z(12.8), f.top, 4.2, tile, false, '#e9dcc0', 'oldhouse'); }
  H.tree(X(-9), Z(-4), { s: 1.05, h: 4.2, color: '#5f8f45', color2: '#7aa550' }); { const x = X(-14), z = Z(3); K.cyl(x, g, z, 1.1, 0.8, stone, { outline: 0, seg: 14, kind: 'stone' }); K.cyl(x, g + 0.7, z, 0.85, 0.13, '#3a5a6a', { outline: 0, seg: 12 }); for (const s of [-1, 1]) K.cyl(x + s * 1.0, g, z, 0.08, 2.5, '#6b4a35', { outline: 0, seg: 5 }); B.add(prismGeo(2.8, 0.9, 1.9, true), M4(x, g + 2.4, z), tile, 'roof', { outlineT: 0 }); W.boxes.push({ x0: x - 0.9, y0: g, z0: z - 0.9, x1: x + 0.9, y1: g + 0.8, z1: z + 0.9 }); H.sound(x, g, z, 3, 'fountain'); }
  H.bench(X(-9), Z(0.4), true, { y: g + 0.1 }); H.group(X(-5), Z(-11), 3, 'lake', g + 0.09); W.npcs.push({ kind: 'stand', pts: [[X(-16), Z(-6), 1.6, g + 0.09], [...on(9, -0.2), 3.0, wy], [...(() => { const q = inset(3, 0.6); return q; })(), -0.6, wy]], style: 'lake' });
  // two of the court's musicians, and a carpet of sound round them (inside the walls only)
  H.busker('flute', X(-1.6), Z(-6.4), -1.75, false, g + 0.09); H.busker('oud', X(-1.6), Z(-3.0), -1.4, false, g + 0.09); W.spots.push({ key: 'castle', x: X(-3), y: g, z: Z(0), r: 25, inner: 15, w: 0, crowd: [[-6.4, -7.2], [-6.9, -4.8], [-6.2, -2.4]].map(([u, v]) => ({ x: X(u), z: Z(v), a: Math.PI / 2, y: g + 0.09 })) });
  H.lamp(X(-3), Z(3.4), { y: g + 0.05, h: 3.2 }); H.lamp(X(-15), Z(-10), { y: g + 0.05, h: 3.2 });
  for (const [a, b, c] of [[[X(1), g + 9, Z(-7)], [C[0][0] + 1, wy + 3.5, C[0][1] + 1], 9], [[X(1), g + 9, Z(0)], [C[5][0] + 1, wy + 3.5, C[5][1] - 1], 9]]) { const col = ['#e4572e', '#f2efe6', '#2f6f9d', '#e8b84a', '#3e8f86']; for (let k = 1; k < c * 2; k++) { const t = k / (c * 2); B.add(new THREE.ConeGeometry(0.3, 0.62, 3), new THREE.Matrix4().makeRotationX(Math.PI).setPosition(U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t) - 5 * t * (1 - t) - 0.2, U.lerp(a[2], b[2], t)), col[k % 5], 'plain', { outlineT: 0, edges: false, solid: false }); } K.rail([a, b], { kind: 'cable', color: '#2a2838', sag: 0.36, posts: false }); }

  // ---- round about: rocks under the castle, trees, reeds, benches with the view of the town ----
  for (let k = 0; k < 74; k++) { const a = r() * 6.283, d = 30 + r() * 9, x = ISLE.cx + Math.cos(a) * d, z = ISLE.cz + Math.sin(a) * d; if (Math.cos(a) < -0.45 || isleIn(x, z) < -2 || !H.clearPts(x - 1, z - 1, x + 1, z + 1, 0)) continue; H.rock(x, z, 1.3 + r() * 2.1, r, { moss: r() < 0.3, color: pick(r, ['#a39b8a', '#b0a794', '#958d7e']) }); }
  for (let k = 0; k < 16; k++) { const a = r() * 6.283, x0 = ISLE.x + Math.cos(a) * 74, z0b = ISLE.z + Math.sin(a) * 52; let t = 1.15; while (isleIn(ISLE.x + Math.cos(a) * 74 * t, ISLE.z + Math.sin(a) * 52 * t) < -1.5) t -= 0.01; const x = ISLE.x + Math.cos(a) * 74 * t, z = ISLE.z + Math.sin(a) * 52 * t; void x0; void z0b; if (Math.abs(x - px) < 9 && z < ISLE.z) continue; H.rock(x, z, 0.7 + r() * 1.1, r); }
  for (let k = 0, m = 0; k < 400 && m < 34; k++) { const x = ISLE.x + (r() - 0.5) * 146, z = ISLE.z + (r() - 0.5) * 102; if (isleIn(x, z) < 6 || terrainAt(x, z) > 6.6 || !H.clearOf(x - 1.2, z - 1.2, x + 1.2, z + 1.2, 1)) continue; if (z < ISLE.z - 30 && Math.abs(x - px) < 14) continue; const p = r() < 0.3 && x > ISLE.x; if (p) H.pine(x, z, { s: 0.8 + r() * 0.4 }); else H.tree(x, z, { s: 0.75 + r() * 0.5, h: 3.6 + r(), color: pick(r, ['#5a9048', '#6a9f4e', '#4f8a4c']), color2: '#7fae58' }); H.reserve([x - 2.4, z - 2.4, x + 2.4, z + 2.4]); m++; }
  for (const [u, v, ax] of [[14, -41, true], [-22, -37, true], [44, -30, true], [-58, 14, false], [6, 44, true]]) { const x = ISLE.x + u, z = ISLE.z + v; if (isleIn(x, z) > 4) H.bench(x, z, ax, { view: true }); }
  H.spot('isle', ISLE.cx, ISLE.cz, 40); W.spots.pop();      // (its tune is a place of its own: music.js, REC.isle)
}
// the isle on the pause menu's map (X, Z: to the map; S: its size)
function drawIsle(c, X, Z, S) {
  const k = X(1) - X(0); c.fillStyle = '#e6d8ae'; c.strokeStyle = '#1b1a24'; c.lineWidth = 1.2;
  for (const [f, col] of [[1, '#e6d8ae'], [0.86, '#a9c98f']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, R = (1 + 0.07 * Math.sin(3 * a + 0.6) + 0.05 * Math.sin(5 * a + 2)) * f, x = X(ISLE.x + Math.cos(a) * 74 * R), z = Z(ISLE.z + Math.sin(a) * 52 * R); i ? c.lineTo(x, z) : c.moveTo(x, z); } c.fill(); if (f === 1) c.stroke(); }
  c.fillStyle = '#8a6a48'; c.fillRect(X(ISLE.pier) - 1.5, Z(987), 3, Z(ISLE.z - 45) - Z(987));
  c.fillStyle = '#c9bfa9'; c.beginPath(); [[-20, -15], [4, -20], [21, -8], [20, 13], [-2, 20], [-21, 9]].forEach(([u, v], i) => i ? c.lineTo(X(ISLE.cx + u), Z(ISLE.cz + v)) : c.moveTo(X(ISLE.cx + u), Z(ISLE.cz + v))); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#a34f38'; for (const [u, v] of [[-20, -15], [4, -20], [21, -8], [20, 13], [-2, 20], [-21, 9], [6, -4]]) { c.beginPath(); c.arc(X(ISLE.cx + u), Z(ISLE.cz + v), Math.max(1.6, 4.5 * k), 0, 7); c.fill(); }
}
// the flags (they turn and flutter with the wind)
const Isle = (() => {
  let F = null, W = null;
  function init(world) {
    W = world; F = []; const mat = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: G.grad }), cc = new THREE.Color();
    for (const [x, y, z, col, s = 1] of (W.pennants || [])) {
      const pos = [], c = [], N = 6; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, w = (t) => 0.13 * Math.sin(t * 7) * t, h = (t) => 0.55 * (1 - 0.62 * t), p = (t, q) => [t * 2.1, h(t) * q - 0.1 * t, w(t)], v = [p(a, 1), p(a, -1), p(b, 1), p(b, 1), p(a, -1), p(b, -1)]; for (const e of v) { pos.push(...e); cc.set(i === 1 ? '#f6f0e0' : col); c.push(cc.r, cc.g, cc.b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.scale.setScalar(s); m.userData.ph = x * 0.7 + z; W.group.add(m); F.push(m);
    }
  }
  function update() { if (!F) return; const w = WX.S.wind, t = Game.t; for (const m of F) { const p = m.userData.ph; m.rotation.set(0.10 * Math.sin(t * 3.1 + p), -0.35 + (0.16 + 0.2 * w) * Math.sin(t * (1.3 + w) + p) + 0.1 * Math.sin(t * 4.3 + p * 2), -0.55 * Math.max(0, 0.5 - w)); m.scale.z = m.scale.y * (1 + 0.8 * Math.sin(t * (3 + 3 * w) + p)); } }
  return { init, update };
})();
