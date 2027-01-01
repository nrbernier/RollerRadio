// ============================================================
//  CITY WORLD — assembles terrain, water, roads, metro and districts
// ============================================================
const GROUND_COLS = {
  park: '#3d5f36', obs: '#6f8f4f', oldtown: '#7c8a56', business: '#8f9670', market: '#8f9670',
  canals: '#7d8a5e', docks: '#8c877e', lake: '#6c9150'
};
const _gc = new THREE.Color(), _gc2 = new THREE.Color(), _gw = {};
function paintGround(x, z, y, steep, out) {
  districtWeights(x, z, _gw, 90);
  out.setRGB(0, 0, 0);
  for (const k in _gw) { if (_gw[k] < 0.001) continue; _gc.set(GROUND_COLS[k]);
    if (k === 'docks') { const d = Math.max(shapeDist(PLAN_REAL.byKey.docks.shape, x, z), x - 650); if (d > 7) _gc.lerp(_gc2.set('#74904f'), U.smooth(U.clamp((d - 7) / 9, 0, 1))); }      // (the yard ends where its paving does: grass beyond, not a wide bare apron)
    out.r += _gc.r * _gw[k]; out.g += _gc.g * _gw[k]; out.b += _gc.b * _gw[k]; }
  // beaches and wet sand
  const dz = z - shoreZ(x);
  if (dz > -45 && !(x > PLAN.docksX[0] && x < PLAN.docksX[1])) { _gc.set(dz > 0 ? '#c9b98a' : '#e6d7a8'); out.lerp(_gc, U.smooth(U.clamp((dz + 45) / 25, 0, 1))); }
  if (x < -630 && Math.abs(z - 302) < 95) { const k = U.smooth(U.clamp((-630 - x) / 14, 0, 1)) * U.smooth(U.clamp((95 - Math.abs(z - 302)) / 30, 0, 1)); steep *= 1 - 0.85 * k; out.lerp(_gc.set('#739650'), k); }      // (the hill over the canal's tunnel: grass)
  // steep ground shows rock
  if (steep > 0.28) out.lerp(_gc.set('#8c8170'), U.clamp((steep - 0.28) * 3, 0, 0.8));
  // a little variation so big lawns aren't flat
  const n = Math.sin(x * 0.05) * Math.sin(z * 0.043) * 0.5 + Math.sin(x * 0.013 + z * 0.021) * 0.5;
  out.multiplyScalar(0.95 + n * 0.06);
  if (y < -0.5) out.lerp(_gc.set('#6f8a8a'), U.clamp(-y / 4, 0, 0.7));
  reliefPaint(x, z, y, steep, out);
  if (z > 950 && x < -200) islePaint(x, z, y, steep, out);
}

// a ribbon laid on the ground (roads, paths, quays): pts [[x,z],...]
// sample points inside a triangle (barycentric), to find where the ground comes up through a ribbon
const RIB_W = [[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]];
function groundRibbon(B, pts, width, color, kind = 'road', lift = 0.09, step = 4) {
  // (streets never drape down into the sunken street's cut: they cross it on bridges; only its own street may)
  if (!groundRibbon.inCut && typeof VALLEY !== 'undefined' && (kind === 'road' || kind === 'walk')) {
    const V = VALLEY, C = PLAN_REAL.canal, cut = (x, z) => (Math.abs(x - V.x) < V.rimHalf + width / 2 && z > V.z0 && z < V.z3)
      || (z < PLAN_REAL.docksQuayZ + 4 && pathDist(C.path, x, z, 40).d < C.half + 4.2) || Gracht.cut(x, z, width / 2);      // (nor into the canal: bridges carry them)
    const fine = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2)); for (let k = 0; k < n; k++) fine.push([U.lerp(ax, bx, k / n), U.lerp(az, bz, k / n)]); }
    if (pts.length) fine.push(pts[pts.length - 1]);
    if (fine.some(p => cut(p[0], p[1]))) {
      const out = []; let run = [];
      const go = () => { if (run.length > 1) { groundRibbon.inCut = true; try { out.push(...groundRibbon(B, run, width, color, kind, lift, step)); } finally { groundRibbon.inCut = false; } } run = []; };
      for (const p of fine) { if (cut(p[0], p[1])) go(); else run.push(p); }
      go(); return out;
    }
  }
  // resample
  const P = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) P.push([U.lerp(ax, bx, k / n), U.lerp(az, bz, k / n)]);
  }
  P.push(pts[pts.length - 1]);
  const hw = width / 2, pos = [];
  const side = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
  // (columns across every 4 m at most: with only the edges and the middle, a wide street over a sharp change in the
  // ground — the cut round the observatory's terrace — let the grass poke up through it)
  const nc = Math.max(2, Math.ceil(width / 4));
  const E = P.map((p, i) => { const [sx, sz] = side[i], row = []; for (let c = 0; c <= nc; c++) { const o = hw - width * c / nc, x = p[0] + sx * o, z = p[1] + sz * o; row.push([x, terrainAt(x, z) + lift, z]); } return row; });
  // where the ground bends between the samples (the foot of the old town's hill, the canal's banks) it poked up
  // through: those cells are laid again finer, every corner on the ground
  // (and where it sags, the ribbon stood off the ground: the dashes on a street sank under it)
  const over = (A, Bv, C) => { let e = 0; for (const [wa, wb, wc] of RIB_W) { const x = A[0] * wa + Bv[0] * wb + C[0] * wc, z = A[2] * wa + Bv[2] * wb + C[2] * wc; e = Math.max(e, Math.abs(terrainAt(x, z) + lift - (A[1] * wa + Bv[1] * wb + C[1] * wc))); } return e - 0.02; };
  groundRibbon.fine = (groundRibbon.fine || 0);
  for (let i = 0; i < P.length - 1; i++) {
    const a = E[i], b = E[i + 1];
    for (let u = 0; u < nc; u++) {
      const v = u + 1, e = Math.max(over(a[u], b[u], b[v]), over(a[u], b[v], a[v]));
      if (e <= 0) { pos.push(...a[u], ...b[u], ...b[v], ...a[u], ...b[v], ...a[v]); continue; }
      const n = Math.min(8, Math.max(2, Math.ceil((e + 0.02) / 0.025))), G = []; groundRibbon.fine += n * n;
      for (let s = 0; s <= n; s++) { const row = []; for (let t = 0; t <= n; t++) { const p0 = s / n, q0 = t / n, x = (a[u][0] * (1 - p0) + b[u][0] * p0) * (1 - q0) + (a[v][0] * (1 - p0) + b[v][0] * p0) * q0, z = (a[u][2] * (1 - p0) + b[u][2] * p0) * (1 - q0) + (a[v][2] * (1 - p0) + b[v][2] * p0) * q0; row.push([x, terrainAt(x, z) + lift, z]); } G.push(row); }
      for (let s = 0; s < n; s++) for (let t = 0; t < n; t++) pos.push(...G[s][t], ...G[s + 1][t], ...G[s + 1][t + 1], ...G[s][t], ...G[s + 1][t + 1], ...G[s][t + 1]);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  // make sure faces point up
  const n = g.attributes.normal.array; if (n[1] < 0) { const p2 = g.attributes.position.array; for (let i = 0; i < p2.length; i += 9) for (let k = 0; k < 3; k++) { const t = p2[i + 3 + k]; p2[i + 3 + k] = p2[i + 6 + k]; p2[i + 6 + k] = t; } g.computeVertexNormals(); }
  B.add(g, null, color, kind, { outlineT: 0, edges: false });
  // streets are remembered (in real coordinates, only where they're drawn) so junctions can be laid over them
  // (and the paths and lanes, so street.js can take the ones that stop short on to the sidewalk)
  if (!groundRibbon.noLog && (kind === 'gravel' || kind === 'cobble') && width >= 2.5) {
    const dx = (typeof XF !== 'undefined' && XF.g) ? XF.dx : 0, dz = (typeof XF !== 'undefined' && XF.g) ? XF.dz : 0;
    let run = []; const flush = () => { if (run.length > 1) (groundRibbon.paths = groundRibbon.paths || []).push({ pts: run, w: width, color, kind, lift }); run = []; };
    for (const p of P) { const x = p[0] + dx, z = p[1] + dz; if (typeof XF !== 'undefined' && XF.g && !xfKeepPoint(x, z)) flush(); else run.push([x, z]); }
    flush();
  }
  if (!groundRibbon.noLog && (kind === 'walk' || kind === 'road')) {
    if (kind === 'walk') groundRibbon.lastWalk = { pts, width };
    else {
      const full = groundRibbon.lastWalk && groundRibbon.lastWalk.pts === pts ? groundRibbon.lastWalk.width : width + 4;
      const dx = (typeof XF !== 'undefined' && XF.g) ? XF.dx : 0, dz = (typeof XF !== 'undefined' && XF.g) ? XF.dz : 0;
      let run = [];
      const flush = () => { if (run.length > 1) (groundRibbon.log = groundRibbon.log || []).push({ pts: run, w: width, full, color }); run = []; };
      for (const p of P) { const x = p[0] + dx, z = p[1] + dz; if (typeof XF !== 'undefined' && XF.g && !xfKeepPoint(x, z)) flush(); else run.push([x, z]); }
      flush();
    }
  }
  // a copy for the far view (just under the near one), so streets don't stop dead in the distance
  if (groundRibbon.far && width >= 8 && (kind === 'road' || kind === 'walk')) {
    const p2 = g.attributes.position.array, per = 36 * 16;
    for (let o = 0; o < p2.length; o += per) { const a = Array.from(p2.subarray(o, Math.min(p2.length, o + per))); for (let i = 1; i < a.length; i += 3) a[i] -= 0.05; const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); groundRibbon.far.add(fg, null, color); }
  }
  return P;
}
// ---------- junctions: where streets meet, one clean piece of asphalt ----------
// A street that runs into another one is carried on across that one's sidewalk to its centre (a T); two streets
// that cross each carry on across the other's whole width (an X). Laid last, just above the dashes.
function buildJunctions(K) {
  const B = K.B, L = groundRibbon.log || [];
  const seg = (P, i) => [P[i], P[i + 1]];
  const inter = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s2 = [d[0] - c[0], d[1] - c[1]], den = r[0] * s2[1] - r[1] * s2[0]; if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * s2[1] - (c[1] - a[1]) * s2[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t, t, u] : null; };
  const acc = (P) => { const A = [0]; for (let i = 1; i < P.length; i++) A.push(A[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return A; };
  const at = (P, A, s) => { s = U.clamp(s, 0, A[A.length - 1]); let i = 0; while (i < P.length - 2 && A[i + 1] < s) i++; const t = (s - A[i]) / ((A[i + 1] - A[i]) || 1); return [U.lerp(P[i][0], P[i + 1][0], t), U.lerp(P[i][1], P[i + 1][1], t)]; };
  const near = (P, x, z) => { let bd = 1e9, bq = null; for (let i = 0; i < P.length - 1; i++) { const [a, b] = seg(P, i), dx = b[0] - a[0], dz = b[1] - a[1], u = U.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / ((dx * dx + dz * dz) || 1), 0, 1), q = [a[0] + dx * u, a[1] + dz * u], d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; bq = q; } } return [bd, bq]; };
  const box = (P) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); } return [x0, z0, x1, z1]; };
  const nearSeg = (P, x, z) => { let bd = 1e9, bq = null, bi = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], u = U.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / ((dx * dx + dz * dz) || 1), 0, 1), q = [a[0] + dx * u, a[1] + dz * u], d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; bq = q; bi = i; } } return [bd, bq, bi]; };
  const dirOf = (P, i) => { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const R = L.map(r => ({ ...r, A: acc(r.pts), bb: box(r.pts) }));
  const lay = (pts, w, color) => { groundRibbon.noLog = true; groundRibbon(B, pts, w, color, 'road', 0.165, 2); groundRibbon.noLog = false; };
  const done = [];
  const inCut = (x, z) => Math.abs(x - VALLEY.x) < VALLEY.rimHalf + 2 && z > VALLEY.z0 && z < VALLEY.z3;     // (streets cross it on bridges)
  const seen = (x, z) => inCut(x, z) || done.some(([a, b]) => Math.hypot(a - x, b - z) < 3);
  for (let i = 0; i < R.length; i++) for (let j = 0; j < R.length; j++) {
    if (i === j) continue;
    const a = R[i], b = R[j], pad = 20;
    if (a.bb[2] < b.bb[0] - pad || a.bb[0] > b.bb[2] + pad || a.bb[3] < b.bb[1] - pad || a.bb[1] > b.bb[3] + pad) continue;
    // a's ends running into b (T)
    for (const end of [0, a.pts.length - 1]) {
      const E = a.pts[end]; let [d, C] = near(b.pts, E[0], E[1]);
      if (d > b.full / 2 + 3 || d < 0.5 || inCanal(C[0], C[1]) || seen(C[0] + i * 1e-3, C[1])) continue;
      const back = a.pts[end === 0 ? 1 : a.pts.length - 2], ux = E[0] - back[0], uz = E[1] - back[1], l = Math.hypot(ux, uz) || 1;
      { const p0 = b.pts[0], p1 = b.pts[b.pts.length - 1]; if (Math.min(Math.hypot(C[0] - p0[0], C[1] - p0[1]), Math.hypot(C[0] - p1[0], C[1] - p1[1])) < 1 && Math.abs((C[0] - E[0]) * ux + (C[1] - E[1]) * uz) / l < 0.9 * d) continue; }      // (nor is the end of a street that runs into this one a street to run into)
      // (two streets side by side, ending on the same cross street from either side of it, don't run into each other)
      { const [, , bi] = nearSeg(b.pts, C[0], C[1]), db = dirOf(b.pts, bi); if (Math.abs(ux * db[1] - uz * db[0]) / l < 0.3 && Math.abs((C[0] - E[0]) * ux + (C[1] - E[1]) * uz) / l < 0.3 * d) { if (window.JLOG) console.log('ms side by side ' + E + ' ' + C); continue; } }
      // (where its own line meets the other's, not the point nearest its end: at a slant that lay to one side, and the corners' curves with it)
      { const [, , bi] = nearSeg(b.pts, C[0], C[1]), db = dirOf(b.pts, bi), den = (ux * db[1] - uz * db[0]) / l, t = ((C[0] - E[0]) * db[1] - (C[1] - E[1]) * db[0]) / (den || 1e-9); if (Math.abs(den) > 0.5 && t > 0 && t < 30) C = [E[0] + ux / l * t, E[1] + uz / l * t]; }
      // (as far as the middle; at a slant, not so far that its corner comes out over the far kerb)
      { const [, , bi] = nearSeg(b.pts, C[0], C[1]), db = dirOf(b.pts, bi), g2 = Math.abs(ux * db[0] + uz * db[1]) / l * a.w / 2; lay([[E[0] - ux / l * 2, E[1] - uz / l * 2], [C[0] - ux / l * g2, C[1] - uz / l * g2]], a.w, a.color); }
      { const [bd, bq, bi] = nearSeg(b.pts, C[0], C[1]); const db = dirOf(b.pts, bi); done.push([C[0] + i * 1e-3, C[1], Math.max(a.w, b.w), a.color, { pa: end === 0 ? [[C[0] + ux / l * 14, C[1] + uz / l * 14], C, ...a.pts] : [...a.pts, C, [C[0] + ux / l * 14, C[1] + uz / l * 14]], pb: b.pts, C, dA: [ux / l, uz / l], wA: a.w, dB: db, wB: b.w, fA: a.full, fB: b.full, T: true }]); void bd; void bq; }
    }
    // a and b crossing (X): each is carried across the other's full width
    if (i < j) for (let p = 0; p < a.pts.length - 1; p++) for (let q = 0; q < b.pts.length - 1; q++) {
      const I = inter(a.pts[p], a.pts[p + 1], b.pts[q], b.pts[q + 1]); if (!I || inCanal(I[0], I[1]) || seen(I[0], I[1])) continue;
      const sa = a.A[p] + (a.A[p + 1] - a.A[p]) * I[2], sb = b.A[q] + (b.A[q + 1] - b.A[q]) * I[3];
      const ea = Math.min(sa, a.A[a.A.length - 1] - sa), eb = Math.min(sb, b.A[b.A.length - 1] - sb);
      if (ea < b.full / 2 + 2 || eb < a.full / 2 + 2) continue;          // (that's a T, laid above)
      lay([at(a.pts, a.A, sa - b.full / 2 - 0.5), at(a.pts, a.A, sa + b.full / 2 + 0.5)], a.w, a.color);
      lay([at(b.pts, b.A, sb - a.full / 2 - 0.5), at(b.pts, b.A, sb + a.full / 2 + 0.5)], b.w, b.color);
      done.push([I[0], I[1], Math.max(a.w, b.w), a.color, { pa: a.pts, pb: b.pts, C: [I[0], I[1]], dA: dirOf(a.pts, p), wA: a.w, dB: dirOf(b.pts, q), wB: b.w, fA: a.full, fB: b.full, T: false }]);
    }
  }
  for (const [, , w, color, J] of done) if (w && J) junctionFillets(B, J, color, 4.5);
  K.W.junctions = done.map(d => d[4]).filter(Boolean);      // (street furniture goes on their corners)
  // zebra crossings across every arm of every junction, just outside it (the junctions had no markings at all)
  const zDone = [];
  const zebra = (C, d, wRoad, dist) => {
    const px = C[0] + d[0] * dist, pz = C[1] + d[1] * dist, nx = -d[1], nz = d[0];
    if (inCanal(px, pz)) return;
    // (one crossing per arm: two junctions close together laid theirs over each other; none across another street)
    if (zDone.some(([x, z]) => Math.hypot(x - px, z - pz) < 9)) return;
    if (R.some(r => { const [d2] = near(r.pts, px, pz); return d2 < r.w / 2 + 0.5 && !(Math.abs(d2) < 0.01) && Math.abs(near(r.pts, px + d[0] * 3, pz + d[1] * 3)[0] - d2) > 2.5; })) return;
    zDone.push([px, pz]);
    groundRibbon.noLog = true;
    for (let k = -wRoad / 2 + 0.7; k <= wRoad / 2 - 0.6; k += 1.25) { const cx = px + nx * k, cz = pz + nz * k; if (![-1.3, 0, 1.3].every(e => R.some(r => near(r.pts, cx + d[0] * e, cz + d[1] * e)[0] < r.w / 2 - 0.25) || Math.hypot(cx - C[0], cz - C[1]) < wRoad / 2)) continue; groundRibbon(B, [[cx - d[0] * 1.5, cz - d[1] * 1.5], [cx + d[0] * 1.5, cz + d[1] * 1.5]], 0.6, '#f2efe6', 'paint', 0.19, 1); }
    groundRibbon.noLog = false;
  };
  for (const [, , w, , J] of done) {
    if (!w || !J || Math.abs(J.dA[0] * J.dB[1] - J.dA[1] * J.dB[0]) < 0.6) continue;      // (not at shallow merges)
    const gapA = J.wB / 2 + 4.5, gapB = J.wA / 2 + 4.5;
    zebra(J.C, [-J.dA[0], -J.dA[1]], J.wA, gapA); if (!J.T) zebra(J.C, J.dA, J.wA, gapA);
    zebra(J.C, J.dB, J.wB, gapB); zebra(J.C, [-J.dB[0], -J.dB[1]], J.wB, gapB);
  }
  // now the dashes
  layDashes(B, (x, z, P, ux, uz) => {
    if (zDone.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.2)) return true;
    if (Math.abs(x - VALLEY.x) < VALLEY.floorHalf && z > VALLEY.z0 && z < VALLEY.z3 && Math.abs(uz) > 0.7) return false;      // (down in the cut, under the bridges)
    for (const [, , , , J] of done) if (J && Math.hypot(J.C[0] - x, J.C[1] - z) < Math.max(J.wA, J.wB) / 2 + 2.5) return true;
    if ((K.W.isles || []).some(q => Math.hypot(q[0] - x, q[1] - z) < q[2])) return true;
    return R.some(r => { if (x < r.bb[0] - 9 || x > r.bb[2] + 9 || z < r.bb[1] - 9 || z > r.bb[3] + 9) return false; const [d2, , bi] = nearSeg(r.pts, x, z); if (d2 > r.w / 2 - 0.5 || d2 < 0.35) return false; const e = dirOf(r.pts, bi); return Math.abs(e[0] * ux + e[1] * uz) < 0.985 || d2 > 1.2; });
  });
}
// kerb curves: in each corner of a junction, a fillet of asphalt between the two streets' edges, so the
// sidewalk's corner is rounded. J: { C, dA, wA, dB, wB, T } (T: street A ends at B coming along dA)
function junctionFillets(B, J, color, R) {
  const cr = (u, v) => u[0] * v[1] - u[1] * v[0];
  if (Math.abs(cr(J.dA, J.dB)) < 0.6) return;                       // (too shallow an angle: leave it — the fillet came out as a long dark sliver across the lanes)
  const nA = [-J.dA[1], J.dA[0]], nB = [-J.dB[1], J.dB[0]], C = J.C;
  const meet = (oa, ob) => {        // the point on A's line offset oa and B's line offset ob
    const p = [C[0] + nA[0] * oa, C[1] + nA[1] * oa], q = [C[0] + nB[0] * ob, C[1] + nB[1] * ob];
    const den = cr(J.dA, J.dB), t = cr([q[0] - p[0], q[1] - p[1]], J.dB) / den; return [p[0] + J.dA[0] * t, p[1] + J.dA[1] * t]; };
  const pos = [], Y = (x, z) => terrainAt(x, z) + 0.16; J.corners = [];
  const foot = (P, x, z) => { let bd = 1e9, q = null; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], u = U.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / ((dx * dx + dz * dz) || 1), 0, 1), X = a[0] + dx * u, Z = a[1] + dz * u, d = Math.hypot(X - x, Z - z); if (d < bd) { bd = d; q = [X, Z]; } } return [bd, q]; };
  // (the point so far from the one street and so far from the other: they curve, so it is found step by step from where it would be if they were straight)
  const settle = (p, ta, tb) => { let [x, z] = p; for (let k = 0; k < 14; k++) { const [da, qa] = foot(J.pa, x, z), [db, qb] = foot(J.pb, x, z); if (da < 0.1 || db < 0.1) return p; const ax = (x - qa[0]) / da, az = (z - qa[1]) / da, bx = (x - qb[0]) / db, bz = (z - qb[1]) / db, den = ax * bz - az * bx; if (Math.abs(den) < 0.2) return p; const ea = ta - da, eb = tb - db; x += (ea * bz - az * eb) / den; z += (ax * eb - ea * bx) / den; } return Math.hypot(x - p[0], z - p[1]) < 9 ? [x, z] : p; };
  for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
    // a T: only the corners on the side street A comes from
    if (J.T && Math.sign(-(J.dA[0] * nB[0] + J.dA[1] * nB[1])) !== sb) continue;
    const P = settle(meet(sa * J.wA / 2, sb * J.wB / 2), J.wA / 2 - 0.3, J.wB / 2 - 0.3), O = settle(meet(sa * (J.wA / 2 + R), sb * (J.wB / 2 + R)), J.wA / 2 + R, J.wB / 2 + R);
    const [ga, qa] = foot(J.pa, O[0], O[1]), [gb, qb] = foot(J.pb, O[0], O[1]), T1 = [O[0] + (qa[0] - O[0]) / ga * R, O[1] + (qa[1] - O[1]) / ga * R], T2 = [O[0] + (qb[0] - O[0]) / gb * R, O[1] + (qb[1] - O[1]) / gb * R];
    let a1 = Math.atan2(T1[1] - O[1], T1[0] - O[0]), a2 = Math.atan2(T2[1] - O[1], T2[0] - O[0]);
    let da = a2 - a1; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    J.corners.push({ O, R, a1, da, T1, T2, P, open: inCanal(T1[0], T1[1]) || inCanal(T2[0], T2[1]) });
    const n = 10, push = (p, q, t) => { const T = [p, q, t].map(v => [v[0], Y(v[0], v[1]), v[1]]), ux = T[1][0] - T[0][0], uz = T[1][2] - T[0][2], vx = T[2][0] - T[0][0], vz = T[2][2] - T[0][2]; if (uz * vx - ux * vz > 0) pos.push(...T[0], ...T[1], ...T[2]); else pos.push(...T[0], ...T[2], ...T[1]); };
    const arc = (k) => { const u = a1 + da * k / n; return [O[0] + Math.cos(u) * R, O[1] + Math.sin(u) * R]; };
    for (let k = 0; k < n; k++) push(P, arc(k), arc(k + 1));
    // (and from there along either street's edge, half a metre in from it, so no sliver of sidewalk is left between)
    const inn = (T, q, g, w) => { const l = (w / 2 - 0.4) / g; return [q[0] + (T[0] - q[0]) * (w / 2 > 0 ? (w / 2 - 0.4) / (w / 2) : l), q[1] + (T[1] - q[1]) * ((w / 2 - 0.4) / (w / 2))]; };
    push(P, T1, inn(T1, qa, ga, J.wA)); push(P, T2, inn(T2, qb, gb, J.wB));
  }
  if (!pos.length) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  B.add(g, null, color, 'road', { outlineT: 0, edges: false });
}
// a round asphalt disc over a junction: it cuts the sidewalks' square corners into kerb curves
function junctionDisc(B, x, z, rad, color) {
  const N = 28, pos = [], c = [x, terrainAt(x, z) + 0.135, z];
  for (let k = 0; k < N; k++) {
    const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2;
    const p = (a) => { const px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad; return [px, terrainAt(px, pz) + 0.135, pz]; };
    pos.push(...c, ...p(a1), ...p(a0));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  B.add(g, null, color, 'road', { outlineT: 0, edges: false });
}
// dashed centre line
// (kept until the junctions are laid: a street's dashes stop at a crossing and before a zebra, and don't run over another
// street's asphalt, where two rows of them lay side by side)
const LATE_DASH = [];
function roadDashes(B, P, color = '#f2ead0', w = 0.25, dash = 3, gap = 5) { const dx = XF.g ? XF.dx : 0, dz = XF.g ? XF.dz : 0; LATE_DASH.push({ P: P.map(p => [p[0] + dx, p[1] + dz]), color, w, dash, gap, keep: XF.g ? XF.keep : null, margin: XF.margin }); }
function layDashes(B, skip) {
  for (const { P, color, w, dash, gap, keep, margin } of LATE_DASH) {
    let s = 0; const pos = [];
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let t = 0; t < L; t += 0.5) {
        const ph = (s + t) % (dash + gap); if (ph > dash) continue;
        { const u = t + dash / 2 - ph, mx = ax + ux * u, mz = az + uz * u; if (skip(mx, mz, P, ux, uz) || [-1.8, 0, 1.8].some(e => inCanal(mx + ux * e, mz + uz * e)) || keep && shapeDist(PLAN_REAL.byKey[keep].shape, mx, mz) > margin) continue; }      // (by the dash's middle: a whole one or none)
        const x0 = ax + ux * t, z0 = az + uz * t, x1 = ax + ux * Math.min(L, t + 0.5), z1 = az + uz * Math.min(L, t + 0.5);
        const y0 = terrainAt(x0, z0) + 0.145, y1 = terrainAt(x1, z1) + 0.145;
        pos.push(x0 - uz * w, y0, z0 + ux * w, x1 + uz * w, y1, z1 - ux * w, x1 - uz * w, y1, z1 + ux * w, x0 - uz * w, y0, z0 + ux * w, x0 + uz * w, y0, z0 - ux * w, x1 + uz * w, y1, z1 - ux * w);
      }
      s += L;
    }
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    if (g.attributes.normal.array[1] < 0) { const p2 = g.attributes.position.array; for (let i = 0; i < p2.length; i += 9) for (let k = 0; k < 3; k++) { const t = p2[i + 3 + k]; p2[i + 3 + k] = p2[i + 6 + k]; p2[i + 6 + k] = t; } g.computeVertexNormals(); }
    B.add(g, null, color, 'paint', { outlineT: 0, edges: false });
  }
  LATE_DASH.length = 0;
}

// sits a box on the ground (base below the lowest corner) — for buildings and walls on slopes
function groundSpan(x0, z0, x1, z1) {
  let lo = 1e9, hi = -1e9;
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) { const y = terrainAt(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  return [lo, hi];
}

// (in steps: between them the loading screen gets a moment to show how far it is. step(words, share of the whole done))
async function buildCity(step = async () => {}) {
  const T0 = performance.now(), laps = location.hash === '#laps', lap = (n) => laps && console.log('[city] ' + n + ' ' + Math.round(performance.now() - T0) + 'ms');
  buildHeights();
  const P = PLAN.pond; P.y = landH(P.x, P.z) + 6;
  pondBowl(P.x, P.z, P.r, P.y);
  prepRelief(); Forest.prep();
  const M = planMetro();
  // the gallery: dig the line into the ridge
  // (downtown is bored, not dug: only the approaches where the deck runs at or just below the ground are cut)
  // dig wherever the deck is below the ground but too shallow to bore (a wide cutting, so its slopes stay off the deck)
  const cut = (p) => !p.bored && p.g > p.y - 1.5 && !inHole(p.x, p.z);
  const corridor = []; for (let i = 0; i < M.N; i += 2) { const p = M.pts[i]; if (cut(p) || (!p.bored && (M.pts[(i + 4) % M.N].bored || M.pts[(i - 4 + M.N) % M.N].bored))) corridor.push([p.x, p.y, p.z]); else if (corridor.length && corridor[corridor.length - 1] !== null) corridor.push(null); }
  let run = []; for (const c of corridor) { if (c === null) { if (run.length > 1) carveCorridor(run, METRO.deckW / 2 + 8.5, -1.8); run = []; } else run.push(c); } if (run.length > 1) carveCorridor(run, METRO.deckW / 2 + 8.5, -1.8);
  // over a bored tunnel the terrain skirts stay shallow (they would hang into it)
  { const tg = new Map(), k = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16);
    for (const p of M.pts) if (p.bored) { const kk = k(p.x, p.z); (tg.get(kk) || tg.set(kk, []).get(kk)).push(p); }
    TER.skirtD = (x, z) => { let d = 4; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of (tg.get((Math.floor(x / 16) + a) + ',' + (Math.floor(z / 16) + b)) || [])) if (Math.hypot(p.x - x, p.z - z) < 16) d = Math.min(d, Math.max(0.3, terrainAt(x, z) - p.y - 8)); return d; }; }
  if (typeof prepDistricts === 'function') prepDistricts();
  // station surroundings: a little forecourt where each ramp lands
  lap('heights'); await step('raising the hills', 0.05);
  const B = new CellBatch(), F = new FarBatch(), S = makeSlabs();
  const mats = cityMaterials();
  const K = makeKit({
    name: 'Downtone', killY: -30, batch: B, lowPoly: true, wire: Paint.on, solidPosts: true,
    phys: { friction: 0.5, fastFriction: 0.55, overDecay: 0.6, slopeK: 0.45, drag: 0.0012, climb: 1.6 },
    // what a rail's posts may stand on: the ground (not a carriageway, not the canal's bed) or a ramp
    under: (x, z, yMax) => {
      let y = inCanal(x, z) || inHole(x, z) ? -1e9 : terrainAt(x, z); if (y > yMax) y = -1e9;
      if (y > -1e8 && (groundRibbon.log || []).some(L => Math.abs(L.pts[0][0] - x) < 1500 && segDist(L.pts, x, z) < L.w / 2 + 0.2)) y = -1e9;
      const s = S.query(x, z, yMax, 0); return s && s.y > y ? s.y : y; },
    buildBatch: (b, W) => {
      W.cells = b.buildCells(mats);
      for (const e of (W.cellExtras || [])) {
        const key = Math.floor(e.x / CELL) + ',' + Math.floor(e.z / CELL);
        let g = W.cells.get(key); if (!g) { g = new THREE.Group(); g.userData = { cx: (Math.floor(e.x / CELL) + 0.5) * CELL, cz: (Math.floor(e.z / CELL) + 0.5) * CELL }; W.cells.set(key, g); }
        g.add(e.mesh);
      }
      for (const g of W.cells.values()) W.group.add(g);
    }
  });
  const W = K.W;
  groundRibbon.far = F; W.far = F; W.slabs = S; W.mats = mats; W.sounds = []; W.spots = []; W.benches = []; W.lamps = []; W.npcs = []; W.vehicles = [];
  W.spawn = V3(PLAN.places.summit[0], 0, PLAN.places.summit[1] + 20); W.spawnYaw = 0;
  W.spawn.y = terrainAt(W.spawn.x, W.spawn.z);
  // ground
  const terrain = terrainMeshes(paintGround, mats.ground); W.group.add(terrain); W.group.add(Forest.meshes(paintGround, mats.ground));
  W.group.add(outerHills(mats.hills)); hillTrees(F);
  lap('terrain'); await step('filling the lake', 0.12);
  // lake: a huge sheet of water, and a dark floor far below so you never see through it
  const lakeMat = new THREE.MeshBasicMaterial({ color: 0x6fb0c8, map: mats.waterTex, transparent: true, opacity: 0.78, depthWrite: false });
  if (Paint.on) Paint.water(lakeMat);
  mats.waterTex.repeat.set(1, 1);
  // (in strips, so that it is open over the dry dock, whose floor lies below the lake)
  const lakeG = new THREE.BufferGeometry(); { const [a, , b, c0] = Harbour.DOCK.hole, c = c0 + 0.5, X = [-4500, a, b, 4500], Z = [470, c, 6470], P = [], T = [], Nn = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if (i !== 1 || j) for (const [x, z] of [[X[i], Z[j]], [X[i], Z[j + 1]], [X[i + 1], Z[j + 1]], [X[i], Z[j]], [X[i + 1], Z[j + 1]], [X[i + 1], Z[j]]]) { P.push(x, 0, z); T.push(x / 10, -z / 10); Nn.push(0, 1, 0); }
    lakeG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lakeG.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); lakeG.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); }
  const lake = new THREE.Mesh(lakeG, lakeMat); lake.renderOrder = 3; W.group.add(lake);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12000, 8000), new THREE.MeshBasicMaterial({ color: 0x23485a })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -14, 3000); W.group.add(floor);
  W.waters.push({ x0: -6000, z0: 470, x1: 6000, z1: 9000, y: 0, deep: true, lake: true });
  W.lakeMat = lakeMat;
  buildCanal(K, S, F);
  buildRoads(K, S, F);
  paveDowntown(K.B);
  groundLayer(K.B, PLAN_REAL.vineyards, '#7d8a4e', 'grass', 3, 0.06);      // (finer: the terrain poked through it in dark patches)
  groundLayer(K.B, PLAN_REAL.byKey.market.shape.poly, '#a8957a', 'paving', 2.5, 0.04);      // the market: worn stone, not sand      // the vineyard: grass and soil, not the valley's sand
  buildMetro(K, M, S, F);
  buildStations(K, M, S, F);
  lap('canal, roads, metro');
  await step('laying the rails', 0.24);
  await buildDistricts(K, S, F, step);
  lap('districts');
  // the edges of the world: soft invisible walls on the hills
  // (the canal's tunnel goes a little way on past the edge: its boats turn round in there)
  { const zc = PLAN_REAL.canal.path.pts[2][1], h = PLAN_REAL.canal.half; for (const [y0, y1, x1, z0, z1] of [[-50, 400, -650, -1100, zc - h], [-50, 400, -650, zc + h, 800], [11, 400, -650, zc - h, zc + h], [-50, 11, -663, zc - h, zc + h]]) W.boxes.push({ x0: -900, y0, z0, x1, y1, z1, tag: 'edge', nocam: true }); }
  for (const b of [[650, -1100, 900, 800], [-900, -1100, 900, -760]]) W.boxes.push({ x0: b[0], y0: -50, z0: b[1], x1: b[2], y1: 400, z1: b[3], tag: 'edge', nocam: true });
  Inside.build(W, K, S);
  await step('making it all solid', 0.66);
  autoSolids(W, B, S); await step('painting the walls', 0.78);
  lap('solids');
  K.finish(); Quarry.link(W); Gracht.link(W);
  lap('finish'); await step('lighting the lamps', 0.88);
  // ground = terrain (with canals open), slabs, train roofs, plus kit boxes
  W.groundExtra = (x, z, yMax, r) => {
    let y = inCanal(x, z) ? PLAN.canal.bedY : inHole(x, z) ? -1e9 : terrainAt(x, z), hit = TERRAIN_HIT;
    if (y > yMax) { y = -1e9; hit = null; } else if (x < -340 && z < 70 && hit === TERRAIN_HIT) hit = Forest.floorHit(x, z, y) || hit;      // (in the brook)
    if (W.innerLand && x > 2400) { const q = W.innerLand(x, z); if (q !== null && q <= yMax && q > y) { y = q; hit = W.innerHit; } }      // (the biodome has ground of its own)
    const s = S.query(x, z, yMax, Math.min(r, 0.2)); if (s && s.y > y) { y = s.y; hit = s.hit; }
    if (W.ice && W.ice.solid && W.ice.y <= yMax && W.ice.y > y && WX.onIce(x, z)) { y = W.ice.y; hit = W.ice.hit; }
    if (W.trainsys) { const t = W.trainsys.ground(x, z, yMax); if (t && t.y > y) { y = t.y; hit = t.hit; } }
    if (W.hoistGround) { const t = W.hoistGround(x, z, yMax); if (t && t.y > y) { y = t.y; hit = t.hit; } }
    if (W.inside && x > 2400 && yMax < 1e5) { const t = Firm.floor(x, z, yMax); if (t && t.y > y + 0.35) { y = t.y; hit = { slope: t.slope, sx: t.sx, sz: t.sz }; } }
    if (W.mine) { const t = W.mine.ground(x, z, yMax); if (t && t.y > y) { y = t.y; hit = t.hit; } }
    return hit ? { y, hit } : null;
  };
  { const fg = F.build(mats.far); W.group.add(fg); W.farPairs = fg.children.filter(m => m.userData.cell); }
  console.log('city built in ' + Math.round(performance.now() - T0) + ' ms');
  // a line that runs a third of its way inside a wall is no line: you slid along with half of you in the bricks
  { const g = makeGrid(16), q = []; let n = 0; for (const b of W.boxes) if (!b.dyn && b.tag !== 'canopy' && b.tag !== 'edge') g.add(b, b.x0, b.z0, b.x1, b.z1);
    for (const r of W.rails) { let e = 0, t = 0; for (const s of r.segs) for (let d = 0; d < s.len; d += 0.8) { const x = s.a.x + s.dir.x * d, y = s.a.y + s.dir.y * d + 1, z = s.a.z + s.dir.z * d; t++; for (const b of g.query(x, z, x, z, q)) if (y > b.y0 && y < b.y1 - 0.1 && Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z) > 0.12) { e++; break; } } if (e > t * 0.3) { r.off = true; n++; } }
    console.log(`rails: ${W.rails.length}, ${n} inside walls left out`); }
  // one step on, the hillside can be higher than you were (fast, uphill, few frames a second): how high to look for the ground
  // there. Without it you went into the slope and fell through the world
  // (the same for a ramp or a deck that climbs: into a stairwell from its deep end, you went under the steps)
  const _rr = [];
  W.rise = (x, z, ox, oz, y) => {
    const t = terrainAt(x, z), d = Math.hypot(x - ox, z - oz); let up = -1e9;
    if (!(t <= y || y < terrainAt(ox, oz) - 0.35 || inHole(x, z) || inCanal(x, z) || t - y > Math.max(1.0, (cragShape(x, z, -1e9) ? 5 : 1.7) * d))) up = t + 0.02;      // (the crag's cliffs are three times as steep as any hill)
    if (W.innerLand && x > 2400) { const q = W.innerLand(x, z), o = W.innerLand(ox, oz); if (q !== null && q > y && o !== null && y > o - 0.6) up = q + 0.02; }
    for (const rp of W.rampGrid.query(x, z, x, z, _rr)) { if (x < rp.x0 || x > rp.x1 || z < rp.z0 || z > rp.z1) continue; const h = rampH(rp, x, z); if (h > y && h - y < 1.3 * d + 0.05 && h > up && rampH(rp, U.clamp(ox, rp.x0, rp.x1), U.clamp(oz, rp.z0, rp.z1)) <= y + 0.05) up = h + 0.02; }
    const s = S.query(x, z, y + 1.0 * d + 0.05); if (s && s.y > y && s.y > up) { const q = S.query(ox, oz, y + 0.05); if (q && s.y - q.y < 1.0 * d + 0.05) up = s.y + 0.02; }
    return up;
  };
  // how far a line of sight goes before it meets the hillside (not in tunnels, cuttings and the canal, where the ground overhead isn't there)
  W.hillRay = (o, d, len) => {
    if (o.x > 2400) { if (W.innerLand && W.innerLand(o.x, o.z) !== null) for (let t = 0.7; t < len + 0.6; t += 0.7) { const q = W.innerLand(o.x + d.x * t, o.z + d.z * t); if (q !== null && q > o.y + d.y * t - 0.3) return t; } return null; }
    if (o.y < terrainAt(o.x, o.z)) return null;
    for (let t = 0.7; t < len + 0.6; t += 0.7) { const x = o.x + d.x * t, z = o.z + d.z * t; if (terrainAt(x, z) > o.y + d.y * t - 0.3) return inHole(x, z) || inCanal(x, z) ? null : t; }
    return null;
  };
  W.trainsys = makeTrains(W, M, W.group);
  W.dyn.push({ update: (dt) => W.trainsys.update(dt) });
  // visibility of the detailed cells
  W.updateCells = (cx, cz, R = 340) => {
    terrain.userData.lod(cx, cz);
    for (const g of W.cells.values()) {
      const d = Math.hypot(g.userData.cx - cx, g.userData.cz - cz);
      g.visible = g.visible ? d < R + 40 : d < R;
      if (!g.visible) continue; g.userData.e = Math.hypot(Math.max(0, Math.abs(g.userData.cx - cx) - CELL / 2), Math.max(0, Math.abs(g.userData.cz - cz) - CELL / 2));
      // (what would be less than a dot from here stays out: batch.js, bySize. Small things only near by)
      for (const m of g.children) {
        const u = m.userData; if (u.h === undefined) continue; const e = Math.hypot(Math.max(0, Math.abs(u.x - cx) - u.h), Math.max(0, Math.abs(u.z - cz) - u.h));
        if (u.lod) { const n = lodCount(u.lod, R > 1000 ? 0 : e * 0.0012); if (n !== u.n) { u.n = n; m.geometry.setDrawRange(0, n); } }
        if (u.fine) m.visible = e < (m.visible ? 95 : 80) * (R > 1000 ? 99 : 1);
      }
    }
    for (const m of W.farPairs || []) { const g = W.cells.get(m.userData.cell); m.visible = !(g && g.visible); }
  };
  // the city in the water: half as sharp and broken by the waves, so blocks further off are their plain far copies, and near ones
  // go without anything small
  W.mirrored = (on) => {
    for (const g of W.cells.values()) {
      const u = g.userData; if (on) { u.was = g.visible; if (!g.visible) continue; if (u.e > 45) { g.visible = false; continue; } } else { g.visible = u.was; if (!u.was || u.e > 45) continue; }
      for (const m of g.children) { const q = m.userData; if (q.fine) { if (on) { q.was = m.visible; m.visible = false; } else m.visible = q.was; } else if (q.lod) m.geometry.setDrawRange(0, on ? Math.min(q.n, lodCount(q.lod, 0.3)) : q.n); }
    }
    for (const m of W.farPairs || []) { const g = W.cells.get(m.userData.cell); m.visible = !(g && g.visible); }
  };
  return W;
}

// ---------- what you see stops you ----------
// Every primitive the cell batch drew (B.solids: local box + matrix) that stands in your way gets a collider: from the
// floor under it up to its top, if it starts lower than 1.6 m over a floor beside it (higher: awnings, crowns, signs — you
// pass under) and rises more than 0.25 m over it (lower: paving, rugs). Upright or gently sloped only (a part leaning
// more than ~14° is a ramp, a roof, a strut: left alone). Turned or sloped parts are cut into pieces of 0.35–1 m, each
// its own box (a big one only round its rim); a piece a box already stops is left out.
function autoSolids(W, B, S) {
  const L = B.solids, LM = B.solidM; B.solids = B.solidM = null; if (!L) return;
  const t0 = performance.now();
  const rq = [], rgrid = makeGrid(16);
  const fgrid = makeGrid(16), fq = [];      // (floors: only the boxes that were there before — the tops of the parts given colliders here don't count, and the grid stays small)
  const sgrid = makeGrid(16), sq = [], SPECIAL = new Set(['bounce', 'canopy', 'pad', 'lift', 'hazard']);
  for (const b of W.boxes) if (!b.dyn) { if (b.tag !== 'canopy') fgrid.add(b, b.x0, b.z0, b.x1, b.z1); if (SPECIAL.has(b.tag)) sgrid.add(b, b.x0, b.z0, b.x1, b.z1); }
  for (const rp of W.ramps) rgrid.add(rp, rp.x0, rp.z0, rp.x1, rp.z1);
  // (the canal test is a path distance: only near the canal — cells of 8 m within reach of it — is it worth asking)
  const canalCells = new Set(), CC = 8, Cpath = PLAN.canal.path, Chalf = PLAN.canal.half;
  for (let i = Math.floor(TER.x0 / CC); i <= Math.ceil((TER.x0 + TER.nx * TER.cell) / CC); i++) for (let j = Math.floor(TER.z0 / CC); j <= Math.ceil((TER.z0 + TER.nz * TER.cell) / CC); j++)
    if (pathDist(Cpath, (i + 0.5) * CC, (j + 0.5) * CC, 60).d < Chalf + CC) canalCells.add(i * 100000 + j);
  const canalAt = (x, z) => canalCells.has(Math.floor(x / CC) * 100000 + Math.floor(z / CC)) && inCanal(x, z);
  const floorAt = (x, z, yTop, sTop = yTop) => {      // (sTop: slabs only up to there — a part's own riding surface isn't under it)
    let y = canalAt(x, z) ? PLAN.canal.bedY : inHole(x, z) ? -1e9 : terrainAt(x, z); if (y > yTop) y = -1e9;
    const s = S.query(x, z, sTop); if (s && s.y > y) y = s.y;
    for (const b of fgrid.query(x, z, x, z, fq)) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y1 <= yTop && b.y1 > y) y = b.y1;
    for (const rp of rgrid.query(x, z, x, z, rq)) if (x >= rp.x0 && x <= rp.x1 && z >= rp.z0 && z <= rp.z1) { const h = rampH(rp, x, z); if (h <= yTop && h > y) y = h; }
    return y;
  };
  // already stopped by a box (nearly all its footprint, the part of its height you'd meet): leave it
  const covered = (x0, y0, z0, x1, y1, z1, lo) => {
    const A0 = (x1 - x0) * (z1 - z0), m0 = Math.max(y0, lo), m1 = y1 - 0.2;
    for (const b of fgrid.query(x0, z0, x1, z1, fq)) {      // (the boxes that were there: overlaps among the new ones only cost a few boxes more)
      const ix = Math.min(x1, b.x1) - Math.max(x0, b.x0), iz = Math.min(z1, b.z1) - Math.max(z0, b.z0);
      if (ix <= 0 || iz <= 0) continue;
      if (ix * iz >= 0.97 * A0 && b.y0 <= m0 + 0.05 && b.y1 >= m1) return true;
    }
    return false;
  };
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], lc = [0, 0, 0], RING = [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]];
  let n = 0;
  const DBG = typeof window !== 'undefined' && window.SOLID_DEBUG, DBGL = DBG ? (Array.isArray(DBG[0]) ? DBG : [DBG]) : [], why = (cx, cz, w) => { if (DBG && DBGL.some(d => Math.hypot(cx - d[0], cz - d[1]) < d[2])) console.log('solid ' + cx.toFixed(1) + ',' + cz.toFixed(1) + ' ' + w); };
  const piece = (cx, cy, cz, px, py, pz, qx, qy, qz, hy, round, force) => {
    let hx = Math.abs(px) + Math.abs(qx), hz = Math.abs(pz) + Math.abs(qz);
    if (round) { hx *= 0.8; hz *= 0.8; }
    const yr = hy + Math.abs(py) + Math.abs(qy), y0 = cy - yr; let y1 = cy + yr;
    // the floor under it (something sunk in the ground: the ground round it), and the floors just round it: if none is
    // within 1.5 m under its bottom, it hangs overhead and you pass under it
    let f = floorAt(cx, cz, y0 + 0.3, y0 + 0.05); if (!(f > -1e8)) f = floorAt(cx, cz, (y0 + y1) / 2); if (!(f > -1e8)) f = floorAt(cx, cz, y1);      // (a quay wall from the harbour bed: the ground meets it near its top)
    if (!(f > -1e8)) return why(cx, cz, 'no floor');
    if (y1 < f + 0.25 || y1 <= f + 0.45 && hx < 0.06 && hz < 0.06) return why(cx, cz, 'low ' + y1.toFixed(1) + ' f ' + f.toFixed(1));
    let near = f <= y1 - 0.25 ? f : -1e9, flo = f;
    const rx = (round ? hx / 0.8 : hx) + 0.9, rz = (round ? hz / 0.8 : hz) + 0.9;
    // (the floors round it only for a part that may hang overhead: one starting near its own floor is in reach)
    if (y0 > f + 1.0) for (let k = 0; k < RING.length; k++) { const [sx, sz] = RING[k]; const g = floorAt(cx + sx * rx, cz + sz * rz, y1 - 0.25); if (g > -1e8) { near = Math.max(near, g); flo = Math.min(flo, g); } if (k >= 3 && near >= y0 - 1.6 && flo > y0 - 1) break; }      // (enough once it's plainly within reach and the ground round it isn't lower)
    if (near < y0 - 1.6) return why(cx, cz, 'overhead y0 ' + y0.toFixed(1) + ' near ' + near.toFixed(1));
    const s0 = force ? null : S.query(cx, cz, y1 + 0.5), r0 = force ? null : rgrid.query(cx - hx, cz - hz, cx + hx, cz + hz, rq);
    if (!force && ((s0 && s0.y > y0) || r0.length || S.query(cx - hx, cz - hz, y1 + 0.5) || S.query(cx + hx, cz + hz, y1 + 0.5))) {      // a floor, a step, a stair block, a terrace drawn round a riding surface (slab, ramp) that runs through or
      // over its top: the surface is the floor; the part stays a wall below it (from a lower floor beside it), its top
      // tucked just under the surface's lowest point over it
      // (it counts as under the surface when the surface over it is, on average, within 0.35 m of its top: a crow-stepped
      // gable standing on a roof's slope reaches over it at its high corner only, and stays a wall)
      let cap = Infinity, sum = 0, cnt = 0;
      for (const [sx, sz] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const x = cx + sx * hx, z = cz + sz * hz, s = S.query(x, z, y1 + 0.5);
        let sy = s && s.y > y0 ? s.y : -Infinity;
        for (const rp of rgrid.query(x, z, x, z, rq)) if (x >= rp.x0 && x <= rp.x1 && z >= rp.z0 && z <= rp.z1) { const h = rampH(rp, x, z); if (h > y0 && h < y1 + 0.5 && h > sy) sy = h; }
        if (sy > -Infinity) { cap = Math.min(cap, sy); sum += sy; cnt++; }
      }
      if (cnt && sum / cnt > y1 - 0.35) { y1 = Math.min(y1, cap - 0.08); if (y1 < f + 0.45) return why(cx, cz, 'on slab'); }
    }
    f = flo;
    const b0 = Math.max(y0, f - 0.5);
    // under a surface with a job of its own (a bouncy awning, a launch pad, a canopy): stop just below it
    const yTop = y1;
    for (const b of sgrid.query(cx - hx, cz - hz, cx + hx, cz + hz, sq)) if (SPECIAL.has(b.tag) && b.x1 > cx - hx && b.x0 < cx + hx && b.z1 > cz - hz && b.z0 < cz + hz && b.y1 > b0 && b.y0 < y1) y1 = Math.min(y1, b.y0 - 0.05);
    if (y1 < yTop && (y1 < b0 + 0.1 || y1 < f + 0.25)) return why(cx, cz, 'under a special surface');
    if (covered(cx - hx, b0, cz - hz, cx + hx, y1, cz + hz, f + 0.4)) return why(cx, cz, 'covered');
    why(cx, cz, 'box ' + [cx - hx, b0, cz - hz, cx + hx, y1, cz + hz].map(v => v.toFixed(2)).join(','));
    const b = { x0: cx - hx, y0: b0, z0: cz - hz, x1: cx + hx, y1, z1: cz + hz, tag: 'auto', nocam: true };
    W.boxes.push(b); n++;
  };
  for (let i = 0; i < L.length; i++) {
    const info = L[i], e = LM.at(i), mn = info.min, mx = info.max;
    for (let k = 0; k < 3; k++) lc[k] = (mn[k] + mx[k]) / 2;
    const cx = e ? e[0] * lc[0] + e[4] * lc[1] + e[8] * lc[2] + e[12] : lc[0], cy = e ? e[1] * lc[0] + e[5] * lc[1] + e[9] * lc[2] + e[13] : lc[1], cz = e ? e[2] * lc[0] + e[6] * lc[1] + e[10] * lc[2] + e[14] : lc[2];
    let kv = -1, best = 0.97;
    for (let k = 0; k < 3; k++) {
      const h = (mx[k] - mn[k]) / 2, a = A[k];
      if (e) { a[0] = e[k * 4] * h; a[1] = e[k * 4 + 1] * h; a[2] = e[k * 4 + 2] * h; } else { a[0] = a[1] = a[2] = 0; a[k] = h; }
      const l = Math.hypot(a[0], a[1], a[2]); if (l > 1e-5 && Math.abs(a[1]) / l > best) { best = Math.abs(a[1]) / l; kv = k; }
    }
    if (kv < 0) {      // leaning: a ramp, a roof, a strut — unless it's a blob (a crown, a bush, a boulder): its box, a little smaller
      const l0 = Math.hypot(...A[0]), l1 = Math.hypot(...A[1]), l2 = Math.hypot(...A[2]);
      const ls = [l0, l1, l2], k = ls.indexOf(Math.max(l0, l1, l2)), T1 = A[(k + 1) % 3], T2 = A[(k + 2) % 3];
      if (ls[k] > 4 * Math.max(ls[(k + 1) % 3], ls[(k + 2) % 3]) && Math.max(ls[(k + 1) % 3], ls[(k + 2) % 3]) < (info.round ? 1.0 : 0.3) && Math.min(ls[(k + 1) % 3], ls[(k + 2) % 3]) >= 0.03) {
        // a leaning rod or strut (a leg, a spoke, a brace, the big wheel's A-frame): a string of small boxes along it
        const U = A[k], n = Math.ceil(2 * ls[k] / 0.4), sh = round => round ? 0.8 : 1;
        for (let j = 0; j < n; j++) { const f = (2 * j + 1) / n - 1;
          piece(cx + U[0] * f, cy + U[1] * f, cz + U[2] * f, Math.abs(U[0] / n), Math.abs(U[1] / n), Math.abs(U[2] / n), (Math.abs(T1[0]) + Math.abs(T2[0])) * sh(info.round), 0, (Math.abs(T1[2]) + Math.abs(T2[2])) * sh(info.round), Math.abs(T1[1]) + Math.abs(T2[1]), false); }
        continue;
      }
      if (!info.round && !info.diamond) {
        // a leaning slab or block (a ramp's paving, a stringer, a sloped deck): columns of ~1 m along its footprint, each
        // from where a vertical line enters it to where it leaves (pieces under a riding surface get tucked under it, pieces
        // overhead are dropped, as for everything else); only its rim when it is big
        const hx = Math.abs(A[0][0]) + Math.abs(A[1][0]) + Math.abs(A[2][0]), hz = Math.abs(A[0][2]) + Math.abs(A[1][2]) + Math.abs(A[2][2]);
        if (hx * hz * 4 > 400) { why(cx, cz, 'leaning, too big'); continue; }
        why(cx, cz, 'leaning cols ' + [hx, hz, cy, Math.hypot(...A[0]), Math.hypot(...A[1]), Math.hypot(...A[2])].map(v => v.toFixed(2)).join(','));
        const nxC = Math.max(1, Math.ceil(2 * hx)), nzC = Math.max(1, Math.ceil(2 * hz)), sxC = hx / nxC, szC = hz / nzC;
        const span = (x, z) => { let lo = -Infinity, hi = Infinity; for (let k = 0; k < 3; k++) { const a = A[k], L2 = a[0] * a[0] + a[1] * a[1] + a[2] * a[2]; if (L2 < 1e-10) return null; const u0 = (a[0] * (x - cx) + a[2] * (z - cz) - a[1] * cy) / L2, u1 = a[1] / L2;
          if (Math.abs(u1) < 1e-9) { if (Math.abs(u0 + u1 * 0) > 1) return null; continue; } const t0 = (-1 - u0) / u1, t1 = (1 - u0) / u1; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); } return hi > lo ? [lo, hi] : null; };
        for (let a = 0; a < nxC; a++) for (let c = 0; c < nzC; c++) {
          if (nxC > 2 && nzC > 2 && a > 0 && a < nxC - 1 && c > 0 && c < nzC - 1) continue;
          const px = cx - hx + (2 * a + 1) * sxC, pz = cz - hz + (2 * c + 1) * szC;
          let ylo = Infinity, yhi = -Infinity;
          for (const [ox, oz] of [[0, 0], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) { const sp = span(px + ox * sxC, pz + oz * szC); if (sp) { ylo = Math.min(ylo, sp[0]); yhi = Math.max(yhi, sp[1]); } }
          if (yhi - ylo < 0.05) continue;
          piece(px, (ylo + yhi) / 2, pz, sxC * 0.9, 0, 0, 0, 0, szC * 0.9, (yhi - ylo) / 2, false, info.force);
        }
        continue;
      }
      if (!info.round || Math.max(l0, l1, l2) > 3 * Math.min(l0, l1, l2)) { why(cx, cz, 'leaning'); continue; }
      const ex = 0.75 * (Math.abs(A[0][0]) + Math.abs(A[1][0]) + Math.abs(A[2][0])), ey = 0.95 * (Math.abs(A[0][1]) + Math.abs(A[1][1]) + Math.abs(A[2][1])), ez = 0.75 * (Math.abs(A[0][2]) + Math.abs(A[1][2]) + Math.abs(A[2][2]));
      piece(cx, cy, cz, ex, 0, 0, 0, 0, ez, ey, false); continue;
    }
    const V = A[kv]; let P = A[(kv + 1) % 3], Q = A[(kv + 2) % 3]; const hy = Math.abs(V[1]);
    if (info.diamond && kv === 1) { const p2 = P.map((v, k) => (v + Q[k]) / 2), q2 = P.map((v, k) => (v - Q[k]) / 2); P = p2; Q = q2; }      // (its corners on the axes)
    const lp = Math.hypot(P[0], P[2]), lq = Math.hypot(Q[0], Q[2]);
    if (Math.max(lp, lq) < (info.round ? 0.035 : 0.03) || hy < 0.02) { why(cx, cz, 'thin'); continue; }       // wires, threads, decals
    const hx = Math.abs(P[0]) + Math.abs(Q[0]), hz = Math.abs(P[2]) + Math.abs(Q[2]);
    const turned = hx * hz > lp * lq * 1.15 + 0.05, sloped = Math.abs(P[1]) + Math.abs(Q[1]) > 0.1;
    if (!turned && !sloped && lp < 2 && lq < 2) { piece(cx, cy, cz, P[0], P[1], P[2], Q[0], Q[1], Q[2], hy, info.round, info.force); continue; }
    const sz = !turned && !sloped ? 4 : Math.max(0.35, Math.min(1.0, 2 * Math.min(lp, lq))), np = Math.max(1, Math.ceil(2 * lp / sz)), nq = Math.max(1, Math.ceil(2 * lq / sz));
    for (let a = 0; a < np; a++) for (let c = 0; c < nq; c++) {
      if (np > 2 && nq > 2 && a > 0 && a < np - 1 && c > 0 && c < nq - 1) continue;      // inside the rim: can't be reached
      const fa = (2 * a + 1) / np - 1, fc = (2 * c + 1) / nq - 1;
      piece(cx + P[0] * fa + Q[0] * fc, cy + P[1] * fa + Q[1] * fc, cz + P[2] * fa + Q[2] * fc, P[0] / np, P[1] / np, P[2] / np, Q[0] / nq, Q[1] / nq, Q[2] / nq, hy, info.round, info.force);
    }
  }
  // merge neighbours that line up exactly (slices of one long part, columns of one slab): fewer boxes to test
  const auto = [], rest = [];
  for (const b of W.boxes) (b.tag === 'auto' ? auto : rest).push(b);
  const r2 = (v) => Math.round(v * 50) / 50;
  const mergeAlong = (list, a0, a1, k) => {      // merge along axis (a0, a1), keyed by the other four bounds
    const groups = new Map();
    for (const b of list) { const key = k.map(f => r2(b[f])).join(','); (groups.get(key) || groups.set(key, []).get(key)).push(b); }
    const out = [];
    for (const g of groups.values()) {
      g.sort((p, q) => p[a0] - q[a0]);
      let cur = null;
      for (const b of g) { if (cur && b[a0] <= cur[a1] + 0.02) { if (b[a1] > cur[a1]) cur[a1] = b[a1]; } else { if (cur) out.push(cur); cur = Object.assign({}, b); } }
      if (cur) out.push(cur);
    }
    return out;
  };
  const m1 = mergeAlong(auto, 'x0', 'x1', ['y0', 'y1', 'z0', 'z1']), m2 = mergeAlong(m1, 'z0', 'z1', ['y0', 'y1', 'x0', 'x1']);
  W.boxes.length = 0; for (const b of rest) W.boxes.push(b); for (const b of m2) W.boxes.push(b);
  console.log('solids: ' + L.length + ' parts, ' + n + ' colliders, ' + m2.length + ' after merging, ' + Math.round(performance.now() - t0) + ' ms');
}

// ---------- canal ----------
// the canal follows PLAN.canal.path: stone walls and a coping along both banks, a paved apron
// over the cut-out terrain cells, the bed, the water; a tunnel portal at the west end, a lock at the basin
function buildCanal(K, S, F) {
  const W = K.W, C = PLAN.canal, B = K.B, P = C.path.pts, n = P.length;
  const wall = '#8f8577', top = '#b9b0a0', pave = '#b9ad98';
  const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
  const obox = (ax, az, bx, bz, off, thick, y0, y1, col, kind, ol) => {
    const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2);
    B.add(new THREE.BoxGeometry(thick, y1 - y0, L + 0.35), m, col, kind, { outlineT: ol, edges: false });
  };
  // walls + coping, in 8 m pieces (every second sample), each side
  // everything stops on the harbour's quay line: there the canal opens into the basin
  const dry = (k) => P[k][1] < PLAN.docksQuayZ, pier = dry;
  // (one skin along each bank: as boxes end to end, their hidden ends drew a black line down the wall at every joint)
  { const WV = [], CP = [], face = (T, a, b, c, d, out) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], q = (uy * vz - uz * vy) * out[0] + (uz * vx - ux * vz) * out[1] + (ux * vy - uy * vx) * out[2]; if (q > 0) T.push(...a, ...b, ...c, ...a, ...c, ...d); else T.push(...a, ...c, ...b, ...a, ...d, ...c); };
    for (let i = 0; i < n - 1; i++) { if (!pier(i) || !pier(i + 1)) continue;
      for (const sd of [-1, 1]) { const at = (k, o, y) => [P[k][0] + N[k][0] * o * sd, y, P[k][1] + N[k][1] * o * sd], j = i + 1, inn = [-N[i][0] * sd, 0, -N[i][1] * sd], out = [N[i][0] * sd, 0, N[i][1] * sd], h = C.half, y0 = C.quayY - 0.05, y1 = C.quayY + 0.2;
        face(WV, at(i, h, C.bedY), at(j, h, C.bedY), at(j, h, y0), at(i, h, y0), inn);
        face(CP, at(i, h - 0.4, y0), at(j, h - 0.4, y0), at(j, h - 0.4, y1), at(i, h - 0.4, y1), inn); face(CP, at(i, h - 0.4, y0), at(j, h - 0.4, y0), at(j, h, y0), at(i, h, y0), [0, -1, 0]);
        face(CP, at(i, h - 0.4, y1), at(j, h - 0.4, y1), at(j, h + 1, y1), at(i, h + 1, y1), [0, 1, 0]); face(CP, at(i, h + 1, y0 - 0.25), at(j, h + 1, y0 - 0.25), at(j, h + 1, y1), at(i, h + 1, y1), out);
        const L = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]), m = Math.max(1, Math.round(L)); for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, a = at(i, h + 0.35, 0), b = at(j, h + 0.35, 0), x = U.lerp(a[0], b[0], t), z = U.lerp(a[2], b[2], t); if (sd > 0 && Gracht.mouth(x, 0.4)) continue; const hx = Math.abs(b[0] - a[0]) / m / 2 + Math.abs(N[i][0]) * 0.6, hz = Math.abs(b[2] - a[2]) / m / 2 + Math.abs(N[i][1]) * 0.6; W.boxes.push({ x0: x - hx, y0: C.bedY, z0: z - hz, x1: x + hx, y1, z1: z + hz, tag: 'quay' }); } } }
    for (const [T0, col, kind] of [[WV, wall, 'brick'], [CP, top, 'paving']]) { const T = Gracht.clip(T0, 0), per = 18 * 40; for (let o = 0; o < T.length; o += per) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.slice(o, o + per), 3)); g.computeVertexNormals(); g.userData.wedge = true; B.add(g, new THREE.Matrix4(), col, kind, { outlineT: 0, edges: false, solid: false }); } } }
  // strips along the path: (inner offset, outer offset, y at inner, y at outer or null = on the terrain)
  const strip = (o0, o1, y0, y1, col, kind, mesh, far = 0) => {
    const pos = [], uv = [];
    for (let i = 0; i < n - 1; i++) for (const sd of (o0 === -o1 ? [1] : [-1, 1])) {
      if (P[i + 1][1] >= PLAN.docksQuayZ + far || (o0 > 0 && P[i][0] < -645)) continue;      // (no quays in the hill at the west end)
      const q = (k, o) => { const x = P[k][0] + N[k][0] * o * sd, z = P[k][1] + N[k][1] * o * sd; return [x, o === o1 && y1 === null ? terrainAt(x, z) + 0.05 : (o === o0 ? (y1 === null ? Math.max(y0, terrainAt(x, z) + 0.05) : y0) : y1), z]; };      // (an apron never dips under the ground)
      const a = q(i, o0), b = q(i, o1), c = q(i + 1, o0), d = q(i + 1, o1);
      // (on a tight bend the inner offset folds back over the water: drop those pieces)
      { const lim = Math.min(Math.abs(o0), Math.abs(o1)) - 0.6; if (lim > 0 && [a, b, c, d].some(p => pathDist(PLAN.canal.path, p[0], p[2], 40).d < lim)) continue; }
      // faces up whichever side we're on
      if (sd > 0) pos.push(...a, ...c, ...b, ...b, ...c, ...d); else pos.push(...a, ...b, ...c, ...b, ...d, ...c);
      if (mesh) for (const p of [a, c, b, b, c, d]) uv.push(p[0] / 10, p[2] / 10);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o0 > 0 ? Gracht.clip(pos, 2) : pos, 3)); g.computeVertexNormals();
    if (g.attributes.normal.array[1] < 0) { const p2 = g.attributes.position.array; for (let i = 0; i < p2.length; i += 9) for (let k = 0; k < 3; k++) { const t = p2[i + 3 + k]; p2[i + 3 + k] = p2[i + 6 + k]; p2[i + 6 + k] = t; } g.computeVertexNormals(); }
    if (mesh) { g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }
    B.add(g, null, col, kind, { outlineT: 0, edges: false });
  };
  strip(C.half + 1.0, C.half + 15, C.quayY + 0.05, null, pave, 'walk');           // the quay apron, both sides
  // the harbour basin's west side: a stone embankment from the quay line down into the lake (the beach beyond it)
  // (it stops a few metres past the real waterline, with a little light at its head: 34 m out it read as a lone
  // pale strip running into the lake)
  { const x = PLAN.docksX[0], z0 = PLAN.docksQuayZ - 1;
    let za = shoreZ(x) - 10, zb = shoreZ(x) + 60; if (terrainAt(x - 3, zb) <= 0) for (let k = 0; k < 24; k++) { const m = (za + zb) / 2; if (terrainAt(x - 3, m) > 0) za = m; else zb = m; }
    const z1 = Math.max(z0 + 6, za + 8);
    K.cyl(x, 4.15, z1 - 0.8, 0.5, 2.2, '#e9e4f5', { seg: 8, outline: 0.04 }); B.box(x - 0.35, 6.35, z1 - 1.15, x + 0.35, 6.9, z1 - 0.45, '#5fc46a', 'lamp', { outlineT: 0.03, edges: false }); W.lamps.push([x, 6.6, z1 - 0.8]);
    K.box(x - 1.6, -6.5, z0, x + 1.6, 3.9, z1, wall, 'brick', { outlineT: 0.06 }); B.box(x - 1.9, 3.85, z0, x + 1.9, 4.15, z1 + 0.3, top, 'paving', { outlineT: 0.04, edges: false });
  }
  // the harbour's quay: a wall straight down into the water, west of the canal's mouth and all along the docks. (The ground
  // runs from quay to harbour bed in one 8 m slope: with the wall at its top a bank of earth lay in front of it, right across
  // the canal's mouth as well.) So the quay reaches out to where that slope is under water, and the mouth is open
  { const zq = PLAN.docksQuayZ, z0 = zq - 3.4, z1 = zq + 3.7, k = P.reduce((m, p, i) => Math.abs(p[1] - zq) < Math.abs(P[m][1] - zq) ? i : m, 0);
    const xm = [P[k][0] - C.half, P[k][0] + C.half], X = PLAN.docksX, hi = (x) => { let y = 0; for (let z = zq - 6; z <= zq - 0.5; z += 1.5) y = Math.max(y, terrainAt(x, z)); return y + 0.16; };
    const yq = (x) => x < xm[0] ? U.lerp(4.15, C.quayY + 0.2, U.smooth(U.clamp((x - X[0]) / 22, 0, 1))) : Math.max(hi(x), U.lerp(C.quayY + 0.2, 3.9, U.smooth(U.clamp((x - xm[1] - 3) / 34, 0, 1))));
    for (const [xa, xb] of [[X[0], xm[0]], [xm[1], X[1]]]) {
      const n2 = Math.ceil((xb - xa) / 8), T = [], V = [], L = [], quad = (A, a, b, c, d) => A.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < n2; i++) { const x0 = U.lerp(xa, xb, i / n2), x1 = U.lerp(xa, xb, (i + 1) / n2), y0 = yq(x0), y1 = yq(x1), e = 0.14;
        quad(T, [x0, y0, z0], [x0, y0, z1 + e], [x1, y1, z1 + e], [x1, y1, z0]);                                                        // the top
        quad(V, [x0, -6.5, z1], [x1, -6.5, z1], [x1, y1 - 0.4, z1], [x0, y0 - 0.4, z1]);                                               // the wall
        quad(L, [x0, y0 - 0.45, z1 + e], [x1, y1 - 0.45, z1 + e], [x1, y1, z1 + e], [x0, y0, z1 + e]); quad(L, [x0, y0 - 0.45, z1], [x1, y1 - 0.45, z1], [x1, y1 - 0.45, z1 + e], [x0, y0 - 0.45, z1 + e]);      // the coping's edge
        quad(L, [x1, y1 - 0.6, z0], [x0, y0 - 0.6, z0], [x0, y0, z0], [x1, y1, z0]);                                                   // (and its back, where it stands a step above the grass)
        S.add(x0, y0, (z0 + z1) / 2, x1, y1, (z0 + z1) / 2, (z1 - z0) / 2 + 0.1); W.boxes.push({ x0, y0: -6.5, z0: z0 + 0.1, x1, y1: Math.min(y0, y1) - 0.05, z1, tag: 'quay' }); F.box(x0, -6.5, z0, x1, Math.min(y0, y1), z1, wall, 0.3);
      }
      for (const [x, s] of [[xa, -1], [xb, 1]]) { const y = yq(x), a = [x, -6.5, z0], b = [x, -6.5, z1], c = [x, y, z1], d = [x, y, z0]; if (s > 0) quad(V, b, a, d, c); else quad(V, a, b, c, d); }
      for (const [A, col, kind] of [[T, top, 'paving'], [V, wall, 'brick'], [L, '#a39a8a', 'plain']]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.computeVertexNormals(); g.userData.wedge = true; B.add(g, new THREE.Matrix4(), col, kind, { outlineT: 0, edges: false }); }
    } }
  strip(-C.half - 1, C.half + 1, C.bedY, C.bedY, '#4a5a50', 'plain', null, 12);             // the bed
  // water: one mesh (always drawn) + a deep-water zone (game.js checks inCanal inside its box)
  const wm = new THREE.MeshBasicMaterial({ color: 0x5f9fa0, map: W.mats.waterTex, transparent: true, opacity: 0.8, depthWrite: false });
  if (Paint.on) Paint.water(wm);
  { const g = strip(-C.half - 0.6, C.half + 0.6, C.waterY + 0.03, C.waterY + 0.03, null, null, true, 6), m = new THREE.Mesh(g, wm); m.renderOrder = 4; W.group.add(m); }     // (drawn over the lake's sheet)
  { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    W.waters.push({ x0: x0 - C.half - 12, z0: z0 - C.half, x1: x1 + C.half, z1: z1 + C.half, y: C.waterY, deep: true, canal: true }); }
  // (the tunnel mouth at the west end: grachten.js)
  { let e = n - 1; while (e > 2 && !pier(e)) e--; e -= e % 2;
    for (const sd of [-1, 1]) { const x = P[e][0] + N[e][0] * (C.half + 0.5) * sd, z = P[e][1] + N[e][1] * (C.half + 0.5) * sd;
      K.cyl(x, C.quayY + 0.2, z, 0.12, 3.4, '#2a2838', { outline: 0.03, seg: 6 }); B.box(x - 0.35, C.quayY + 3.6, z - 0.35, x + 0.35, C.quayY + 4.2, z + 0.35, sd > 0 ? '#e85a3a' : '#7ac04a', 'lamp', { outlineT: 0.03, edges: false }); } }
  W.canalWaterMat = wm;
  W.canal = C;
  Gracht.water(K, S, F, wm);
}

// ---------- the big roads (district streets are laid by each district) ----------
// (their lines are in PLAN.roads)
// a ground layer over a polygon (draped, just above the terrain): the vineyard's grass and soil
// a triangle of ground cover laid on the terrain (a, b, c: [x, z]); where the ground bends inside it (and would poke
// through, or leave it standing off a hollow) it is laid finer. uv: x/6, z/6.
function drapeTri(pos, uv, a, b, c, lift) {
  const Y = (x, z) => terrainAt(x, z) + lift, A = [a[0], Y(a[0], a[1]), a[1]], Bv = [b[0], Y(b[0], b[1]), b[1]], C = [c[0], Y(c[0], c[1]), c[1]];
  let e = 0; for (const [wa, wb, wc] of RIB_W) { const x = A[0] * wa + Bv[0] * wb + C[0] * wc, z = A[2] * wa + Bv[2] * wb + C[2] * wc; e = Math.max(e, Math.abs(Y(x, z) - (A[1] * wa + Bv[1] * wb + C[1] * wc))); }
  const n = e <= 0.02 ? 1 : Math.min(8, Math.ceil(e / 0.025) + 1);
  const at = (i, j) => { const x = A[0] + (Bv[0] - A[0]) * i / n + (C[0] - A[0]) * j / n, z = A[2] + (Bv[2] - A[2]) * i / n + (C[2] - A[2]) * j / n; return n === 1 ? (i ? Bv : j ? C : A) : [x, Y(x, z), z]; };
  const put = (...q) => { for (const v of q) { pos.push(v[0], v[1], v[2]); if (uv) uv.push(v[0] / 6, v[2] / 6); } };
  for (let i = 0; i < n; i++) for (let j = 0; i + j < n; j++) { put(at(i, j), at(i + 1, j), at(i, j + 1)); if (i + j + 1 < n) put(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); }
}
function groundLayer(B, poly, color, kind, st = 6, lift = 0.04) {
  const inPoly = (x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of poly) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  const pos = [], uv = [], P = (x, z) => [x, terrainAt(x, z) + lift, z];
  // (cells across the outline are cut along it — whole cells left a staircase edge — so a signed distance to it)
  const sd = (x, z) => { let d = 1e9; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, az] = poly[j], [bx, bz] = poly[i], dx = bx - ax, dz = bz - az, t = U.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return inPoly(x, z) ? -d : d; };
  for (let z = z0; z < z1; z += st) for (let x = x0; x < x1; x += st) {
    if (inHole(x, z) || inHole(x + st, z) || inHole(x, z + st) || inHole(x + st, z + st) || inHole(x + st / 2, z + st / 2)) continue;      // (openings in the ground stay open)
    const cs = [[x, z], [x + st, z], [x + st, z + st], [x, z + st]], dv = cs.map(([qx, qz]) => sd(qx, qz));
    if (dv.every(v => v >= 0)) continue;
    let poly2 = cs;
    if (dv.some(v => v >= 0)) { poly2 = []; for (let j = 0; j < 4; j++) { const k = (j + 1) % 4, a2 = dv[j], b2 = dv[k]; if (a2 < 0) poly2.push(cs[j]); if ((a2 < 0) !== (b2 < 0)) { const t = a2 / (a2 - b2); poly2.push([U.lerp(cs[j][0], cs[k][0], t), U.lerp(cs[j][1], cs[k][1], t)]); } } }
    for (let j = 1; j < poly2.length - 1; j++) drapeTri(pos, uv, poly2[0], poly2[j + 1], poly2[j], lift);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  B.add(g, null, color, kind, { outlineT: 0, edges: false });
}
// downtown's open ground: paving, not bare earth (the streets are drawn over it; the sunken street and the
// building site keep their own ground)
function paveDowntown(B) {
  const D = PLAN_REAL.byKey.business, st = 6, pos = [], uv = [];
  const [x0, z0, x1, z1] = D.rect;
  const ok = (x, z) => districtDist(D, x, z) < -9 && !(Math.abs(x - VALLEY.x) < VALLEY.rimHalf + 1 && z > VALLEY.z0 - 2 && z < VALLEY.z3 + 2)
    && !(x > SITE[0] - 2 && x < SITE[2] + 2 && z > SITE[1] - 2 && z < SITE[3] + 2);
  const P = (x, z) => [x, terrainAt(x, z) + 0.05, z];
  // (cells across the outline are cut along it: whole 6 m cells left a staircase edge against the ring street)
  const other = (x, z) => (Math.abs(x - VALLEY.x) < VALLEY.rimHalf + 1 && z > VALLEY.z0 - 2 && z < VALLEY.z3 + 2) || (x > SITE[0] - 2 && x < SITE[2] + 2 && z > SITE[1] - 2 && z < SITE[3] + 2);
  const f = (x, z) => districtDist(D, x, z) + 9;
  for (let z = z0; z < z1; z += st) for (let x = x0; x < x1; x += st) {
    const cs = [[x, z], [x + st, z], [x + st, z + st], [x, z + st]];
    if (cs.some(([qx, qz]) => other(qx, qz))) continue;
    if (inHole(x + st / 2, z + st / 2)) continue;
    const dv = cs.map(([qx, qz]) => f(qx, qz));
    if (dv.every(v => v >= 0)) continue;
    let poly = cs;
    if (dv.some(v => v >= 0)) { poly = []; for (let j = 0; j < 4; j++) { const k = (j + 1) % 4, a = dv[j], b = dv[k]; if (a < 0) poly.push(cs[j]); if ((a < 0) !== (b < 0)) { const t = a / (a - b); poly.push([U.lerp(cs[j][0], cs[k][0], t), U.lerp(cs[j][1], cs[k][1], t)]); } } }
    for (let j = 1; j < poly.length - 1; j++) drapeTri(pos, uv, poly[0], poly[j + 1], poly[j], 0.05);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  B.add(g, null, '#a39d92', 'paving', { outlineT: 0, edges: false });
}
// a street that joins another one at a slant is drawn on until it has slipped under it (it began with a square end beside it)
function leadIn(key, rp, width, walk = 0) {
  rp = rp.slice(); let out = rp; const ends = (P, back) => { const n = P.length - 1, E = P[n], A = P[Math.max(0, n - 2)], l = Math.hypot(E[0] - A[0], E[1] - A[1]) || 1, u = [(E[0] - A[0]) / l, (E[1] - A[1]) / l];
    for (const [k2, r2] of Object.entries(PLAN.roads)) { if (k2 === key) continue; const Q = r2.path.pts; let bi = -1, bd = r2.width / 2 + 2; for (let i = 0; i < Q.length; i++) { const d = Math.hypot(Q[i][0] - E[0], Q[i][1] - E[1]); if (d < bd) { bd = d; bi = i; } } if (bi < 0) continue;
      const at = (i) => Q[(i % Q.length + Q.length) % Q.length], q0 = at(bi - 1), q1 = at(bi + 1), ql = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1, v = [(q1[0] - q0[0]) / ql, (q1[1] - q0[1]) / ql]; if (Math.abs(u[0] * v[1] - u[1] * v[0]) > 0.5) continue;
      const s = u[0] * v[0] + u[1] * v[1] > 0 ? 1 : -1, off = (E[0] - at(bi)[0]) * -v[1] + (E[1] - at(bi)[1]) * v[0], add = []; for (let i = 1; i <= 9; i++) { const c = at(bi + s * i), a = at(bi + s * i - 1), b = at(bi + s * i + 1), m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = off * (1 - U.smooth(i / 9)); if (m > 40) break; add.push([c[0] - (b[1] - a[1]) / m * o, c[1] + (b[0] - a[0]) / m * o]); }
      return add; } return []; };
  // (and one that ends across another stops at its near kerb: its corners came out on the far side)
  const trim = (P) => { const n = P.length - 1; for (const [k2, r2] of Object.entries(PLAN.roads)) { if (k2 === key) continue;
      let m = -1, md = r2.width / 2; for (let i = n; i > Math.max(1, n - 5); i--) { const d = pathDist(r2.path, P[i][0], P[i][1], 40).d; if (d < md) { md = d; m = i; } } if (m < 0) continue;
      const Q = r2.path.pts, E = P[n];
      // (two streets that both end at the same corner: each goes on to the far kerb of the other. Both stopped at the near one, and the corner itself was bare paving)
      if (!r2.loop && [Q[0], Q[Q.length - 1]].some(q => Math.hypot(q[0] - E[0], q[1] - E[1]) < 3)) { const A = P[Math.max(0, n - 2)], B2 = Math.hypot(Q[0][0] - E[0], Q[0][1] - E[1]) < 3 ? [Q[0], Q[2]] : [Q[Q.length - 1], Q[Q.length - 3]], l = Math.hypot(E[0] - A[0], E[1] - A[1]) || 1, u = [(E[0] - A[0]) / l, (E[1] - A[1]) / l], l2 = Math.hypot(B2[1][0] - B2[0][0], B2[1][1] - B2[0][1]) || 1, s = Math.abs(u[0] * (B2[1][1] - B2[0][1]) - u[1] * (B2[1][0] - B2[0][0])) / l2; if (s > 0.6) { const e = r2.width / 2 + walk; return [...P, [E[0] + u[0] * e / 2, E[1] + u[1] * e / 2], [E[0] + u[0] * e, E[1] + u[1] * e]]; } }
      let j = 0, bd = 1e9; Q.forEach((q, i) => { const d = Math.hypot(q[0] - P[m][0], q[1] - P[m][1]); if (i < Q.length - 1 && d < bd) { bd = d; j = i; } });
      const u = [P[m][0] - P[m - 1][0], P[m][1] - P[m - 1][1]], v = [Q[j + 1][0] - Q[j][0], Q[j + 1][1] - Q[j][1]]; if (Math.abs(u[0] * v[1] - u[1] * v[0]) / (Math.hypot(...u) * Math.hypot(...v) || 1) < 0.6) continue;
      while (m > 2 && pathDist(r2.path, P[m][0], P[m][1], 40).d < r2.width / 2 - 0.5) m--; return P.slice(0, m + 1); } return P; };
  rp = trim(trim(rp).reverse()).reverse(); out = rp;
  const tail = ends(rp), head = ends([...rp].reverse()); if (tail.length || head.length) out = [...head.reverse(), ...rp, ...tail]; return out;
}
function buildRoads(K, S, F) {
  const W = K.W, B = K.B;
  W.roads = {};
  for (const [key, road] of Object.entries(PLAN.roads)) {
    const pts = road.path.pts, width = road.width;
    // sidewalks first (wider, paler), then the asphalt on top
    // (where a street crosses the sunken street it's carried by that street's bridge: no ribbon down in the cut)
    const inCut = (x, z) => Math.abs(x - VALLEY.x) < VALLEY.rimHalf + 0.5 && z > VALLEY.z0 && z < VALLEY.z3;
    const runs = []; let run = [];
    for (const p of pts) { if (inCut(p[0], p[1])) { if (run.length > 1) runs.push(run); run = []; } else run.push(p); }
    if (run.length > 1) runs.push(run);
    const P = [];
    for (const rp of runs) {
      const lp = leadIn(key, rp, width); groundRibbon(B, leadIn(key, rp, width, 3.5), width + 7, '#c8c1b4', 'walk', 0.07);
      const Pr = groundRibbon(B, lp, width, '#5a5868', 'road', 0.1);
      roadDashes(B, lp === rp ? Pr : rp); P.push(...Pr);
    }
    W.roads[key] = { pts, width, P };
  }
}
// a bridge between two quay points (flat or arched by `rise`); also used over the canal
function bridge(K, S, F, ax, az, bx, bz, width, rise = 1.4, o = {}) {
  const W = K.W, B = K.B, C = PLAN.canal;
  // (the ends meet the ground or the quay's paving, whichever is higher: no step up onto the deck)
  const endY = (x, z) => Math.max(terrainAt(x, z) + 0.05, pathDist(C.path, x, z, 60).d < C.half + 15.5 ? C.quayY + 0.14 : -1e9);
  const ya = endY(ax, az), yb = endY(bx, bz), mx = (ax + bx) / 2, mz = (az + bz) / 2, ym = Math.max(ya, yb) + rise;
  const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
  // (you ride the arch as it is drawn: two straight slopes ran up to 0.25 m over and under it; cars and people keep to it too)
  { const m = 16, py = (t) => t < 0.5 ? U.lerp(ya, ym, U.smooth(t * 2)) : U.lerp(ym, yb, U.smooth(t * 2 - 1)); for (let k = 0; k < m; k++) S.add(U.lerp(ax, bx, k / m), py(k / m), U.lerp(az, bz, k / m), U.lerp(ax, bx, (k + 1) / m), py((k + 1) / m), U.lerp(az, bz, (k + 1) / m), width / 2 - 0.3);
    const ex = width / 2; DECKS.push({ br: true, road: !!o.road, ax, az, bx, bz, ya, ym, yb, hw: ex, x0: Math.min(ax, bx) - ex, x1: Math.max(ax, bx) + ex, z0: Math.min(az, bz) - ex, z1: Math.max(az, bz) + ex }); }
  const n = 16, col = o.color || '#b0a18a', archY = (t) => t < 0.5 ? U.lerp(ya, ym, U.smooth(t * 2)) : U.lerp(ym, yb, U.smooth(t * 2 - 1));
  // the deck, its asphalt and its sidewalks each in one piece from bank to bank (as a row of boxes their joints showed from
  // below as black slits). l0, l1: from which side to which; hi, lo: top and bottom, measured from the riding line
  const strip = (l0, l1, hi, lo, sides = true) => {
    const P = [], c = Math.cos(yaw), s = -Math.sin(yaw), at = (t, l, d) => [U.lerp(ax, bx, t) + c * l, archY(t) + (typeof d === 'function' ? d(t) : d), U.lerp(az, bz, t) + s * l], q = (A, B2, C2, D) => P.push(...A, ...B2, ...C2, ...A, ...C2, ...D);
    for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n; q(at(t0, l0, hi), at(t1, l0, hi), at(t1, l1, hi), at(t0, l1, hi)); if (sides) { q(at(t0, l1, lo), at(t1, l1, lo), at(t1, l0, lo), at(t0, l0, lo)); q(at(t0, l1, hi), at(t1, l1, hi), at(t1, l1, lo), at(t0, l1, lo)); q(at(t0, l0, lo), at(t1, l0, lo), at(t1, l0, hi), at(t0, l0, hi)); } }
    if (sides) for (const [t, f] of [[0, 1], [1, 0]]) { const A = at(t, l0, hi), B2 = at(t, l1, hi), C2 = at(t, l1, lo), D = at(t, l0, lo); if (f) q(A, B2, C2, D); else q(D, C2, B2, A); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.userData.wedge = true; return g;
  };
  const I4 = new THREE.Matrix4(), hW = width / 2, plain = { outlineT: 0, edges: false };
  B.add(strip(-hW, hW, 0, o.vault ? -0.5 : -0.9), I4, col, o.kind || 'paving', plain);
  // a masonry arch under the deck: brick, with a ring of pale stones and a keystone on each face. o.water: from where to where
  // along the bridge the water lies (metres from its start), if it isn't the long canal's
  if (o.vault) {
    let s0 = 1e9, s1 = -1e9; if (o.water) [s0, s1] = o.water; else for (let q = 0; q <= L; q += 0.1) if (pathDist(C.path, U.lerp(ax, bx, q / L), U.lerp(az, bz, q / L), 60).d < C.half) { s0 = Math.min(s0, q); s1 = Math.max(s1, q); }
    const e0 = s0 + 0.35, e1 = s1 - 0.35, c0 = (e0 + e1) / 2, rx = (e1 - e0) / 2, crown = archY(c0 / L) - 0.95, sp = Math.min(crown - 1.2, o.spring ?? 1.9), ry = crown - sp, rot = Math.atan2(-(bz - az), bx - ax);
    const add = (sh, w, d0, c, k) => { const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 14 }); g.userData.wedge = true; B.add(g, new THREE.Matrix4().makeRotationY(rot).multiply(new THREE.Matrix4().makeTranslation(0, 0, d0)).premultiply(new THREE.Matrix4().makeTranslation(ax, 0, az)), c, k, Object.assign({ solid: false }, plain)); };
    const sh = new THREE.Shape(), T0 = Math.max(0, s0 - 1.8), T1 = Math.min(L, s1 + 1.8), low = Math.max(0.2, L * 0.02); void low;
    sh.moveTo(T0, C.bedY); sh.lineTo(e0, C.bedY); sh.lineTo(e0, sp); for (let k = 1; k < 20; k++) { const a = Math.PI * (1 - k / 20); sh.lineTo(c0 + Math.cos(a) * rx, sp + Math.sin(a) * ry); } sh.lineTo(e1, sp); sh.lineTo(e1, C.bedY); sh.lineTo(T1, C.bedY); for (let k = 0; k <= 16; k++) { const q = U.lerp(T1, T0, k / 16); sh.lineTo(q, archY(q / L) - 0.3); } sh.closePath(); add(sh, width - 0.24, -width / 2 + 0.12, o.wall || '#8a5a4a', 'brick');
    const rg = new THREE.Shape(), t = 0.42, pt = (a, r) => [c0 + Math.cos(a) * (rx + r), sp + Math.sin(a) * (ry + r)]; rg.moveTo(...pt(Math.PI, 0)); for (let k = 1; k <= 24; k++) rg.lineTo(...pt(Math.PI * (1 - k / 24), 0)); for (let k = 0; k <= 24; k++) { const q = pt(Math.PI * k / 24, t); q[1] = Math.min(q[1], archY(q[0] / L) - 0.32); rg.lineTo(...q); } rg.closePath(); for (const d of [-width / 2 + 0.04, width / 2 - 0.2]) add(rg, 0.16, d, '#dfd4bd', 'plain');
    const ks = new THREE.Shape(); ks.moveTo(c0 - 0.24, crown - 0.12); ks.lineTo(c0 + 0.24, crown - 0.12); ks.lineTo(c0 + 0.34, crown + 0.66); ks.lineTo(c0 - 0.34, crown + 0.66); ks.closePath(); for (const d of [-width / 2 - 0.03, width / 2 - 0.2]) add(ks, 0.23, d, '#f2ead8', 'plain');
  }
  if (o.road) {      // a street bridge carries the street: asphalt, the centre dashes, raised sidewalks either side
    const sw = hW - o.road / 2 - 0.45, hr = o.road / 2; B.add(strip(-hr, hr, 0.05, 0, false), I4, '#5a5868', 'road', plain);
    if (sw > 0.6) for (const sd of [-1, 1]) B.add(strip(Math.min(sd * hr, sd * (hr + sw)), Math.max(sd * hr, sd * (hr + sw)), (t) => 0.02 + 0.13 * U.clamp(Math.min(t, 1 - t) * n - 0.02, 0, 1), -0.01), I4, '#c8c1b4', 'walk', plain);
    for (let k = 0; k < n; k += 2) { const t0 = k / n, t1 = (k + 1) / n, y0 = archY(t0), y1 = archY(t1), segL = Math.hypot(bx - ax, bz - az) / n; B.add(new THREE.BoxGeometry(0.25, 0.02, segL * 0.9), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.atan2(y1 - y0, segL), yaw, 0, 'YXZ')).setPosition(U.lerp(ax, bx, (t0 + t1) / 2), (y0 + y1) / 2 + 0.06, U.lerp(az, bz, (t0 + t1) / 2)), '#f2ead0', 'paint', plain); }
  }
  for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; B.solidBox(U.lerp(ax, bx, t), archY(t) - 0.5, U.lerp(az, bz, t), width, 0.8, L / n + 0.1, yaw, true); }
  // abutments on each bank: where the bridge meets the canal's walls (a long bridge also spans the quays)
  const deckY = (t) => t < 0.5 ? U.lerp(ya, ym, U.smooth(t * 2)) : U.lerp(ym, yb, U.smooth(t * 2 - 1));
  let ta = 0, tb = 1;
  { let first = -1, last = -1; for (let k = 0; k <= 80; k++) { const t = k / 80; if (pathDist(C.path, U.lerp(ax, bx, t), U.lerp(az, bz, t), 60).d < C.half + 0.6) { if (first < 0) first = t; last = t; } }
    if (first > 0.02 && last < 0.98) { ta = Math.max(0, first - 0.02); tb = Math.min(1, last + 0.02); } }
  if (!o.vault && !o.noPier) for (const t of [ta, tb]) {
    const x = U.lerp(ax, bx, t), z = U.lerp(az, bz, t), y = deckY(t) - 0.9;
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, (C.bedY + y) / 2 - 0.3, z);
    B.add(new THREE.BoxGeometry(width - 0.1, y - C.bedY, 3), m, o.wall || '#8f8577', 'brick', { outlineT: 0.05, edges: false });
  }
  // parapets (grindable rails on top)
  for (const sd of [-1, 1]) {
    const rx = Math.cos(yaw) * sd * (width / 2 - 0.3), rz = -Math.sin(yaw) * sd * (width / 2 - 0.3), pts = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12, y = t < 0.5 ? U.lerp(ya, ym, U.smooth(t * 2)) : U.lerp(ym, yb, U.smooth(t * 2 - 1)); pts.push([U.lerp(ax, bx, t) + rx, y + 1.0, U.lerp(az, bz, t) + rz]); }
    K.rail(pts, { color: o.rail || '#e9e4f5', postColor: '#6a6458', postMax: 1.2, round: 0, radius: 0.07 });
  }
  F.add(strip(-hW + 0.35, hW - 0.35, -0.3, -0.8), I4, col);      // (the far copy lies inside the arch: a flat one showed under it as a second bridge)
  return { ax, az, bx, bz, ym };
}
