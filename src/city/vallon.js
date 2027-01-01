// ============================================================
//  VALLON — the old town's hill and the deep valley beside it. The hill stands higher, a second hill faces it in the east, and
//  between the two a stream has cut a gorge. Across it, from the east gate, a very tall bridge: two tiers of stone arches, a
//  street on top, a gallery through the piers half way down. Covered wooden stairs climb out of the valley: long flights
//  under one tiled roof, landing by landing. At the bottom a lane, old workshops, a mill. (Real coordinates; x east, z south.)
// ============================================================
const Vallon = (() => {
  // ---------- the land ----------
  const ctr = [[510, -716], [503, -670], [497, -620], [496, -560], [496, -360], [499, -320], [507, -280], [513, -240], [514, -200]];
  const FLOOR = [[-716, 74], [-690, 67], [-640, 51.5], [-560, 38.5], [-500, 31.5], [-440, 26.5], [-380, 23.5], [-330, 21.8], [-280, 21.2], [-235, 21.2], [-200, 21.6]];
  const HALF = 9.5, BZ = -440, CX = 496;      // (half the floor's width; the bridge's line; the valley's middle there)
  const lift = (x, z) => gauss(Math.hypot(x - 312, (z + 448) * 1.1), 132) * 13 + gauss(x - 584, 50) * 21 * U.smooth(U.clamp((z + 650) / 90, 0, 1)) * U.smooth(U.clamp((-328 - z) / 80, 0, 1));
  const midX = (z) => { let i = 0; while (i < ctr.length - 2 && z > ctr[i + 1][1]) i++; const a = ctr[i], b = ctr[i + 1], t = U.clamp((z - a[1]) / (b[1] - a[1]), 0, 1); return U.lerp(a[0], b[0], t); };
  const mid = (z) => (midX(z - 14) + midX(z - 5) + midX(z + 5) + midX(z + 14)) / 4;
  const floorY = (z) => { const P = FLOOR; let i = 0; while (i < P.length - 2 && z > P[i + 1][0]) i++; const sl = (k) => (P[k + 1][1] - P[k][1]) / (P[k + 1][0] - P[k][0]), n = P.length, m = (k) => k === 0 ? sl(0) : k === n - 1 ? sl(n - 2) : (sl(k - 1) * sl(k) <= 0 ? 0 : (sl(k - 1) + sl(k)) / 2), h = P[i + 1][0] - P[i][0], t = U.clamp((z - P[i][0]) / h, 0, 1), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * m(i + 1); };
  // the height of the side at d metres from the middle
  const side = (d) => { const t = Math.max(0, d - HALF); return 1.28 * t * t / (t + 4.5); };
  const AB = { w: null, e: null, Y: null };      // (the bridge's two ends and its height)
  // what the land is here: h, the hills added, the valley taken out
  function land(x, z, h) {
    if (x < 60 || x > 760 || z < -800 || z > -120) return h;
    h += lift(x, z); if (x < 420 || z > -190) return h;
    const k = U.smooth(U.clamp((z + 722) / 24, 0, 1)) * U.smooth(U.clamp((-196 - z) / 26, 0, 1)); if (k <= 0) return h;
    const d = Math.abs(x - mid(z)), f = floorY(z), want = f + side(d), m = 5;      // (rounded where the side meets the land above)
    let v; if (want >= h + m) v = h; else if (want <= h - m) v = want; else { const q = (h - want + m) / (2 * m); v = U.lerp(h, want, q) - m * q * (1 - q); }
    return U.lerp(h, Math.min(h, v), k);
  }
  function prep(flat) { AB.Y = cityHeight(440, BZ) + 0.2; flat([446, -450, 454, -434], AB.Y, 9, 'set'); flat([542, -450, 558, -434], AB.Y, 10, 'set'); }

  // ---------- what is built ----------
  const TAU = Math.PI * 2, N = { outlineT: 0, edges: false }, NS = { outlineT: 0, edges: false, solid: false }, thin = { outlineT: 0.03, edges: false };
  const MOL = '#aeb096', PALE = '#ccccb4', DEEP = '#9a967c', OAK = '#6a4a34', DOAK = '#4a3628', TILE = ['#8f5a4a', '#85503f', '#9a6350'], IRON = '#2b3330', XW = 450, XE = 542, YG = 44.5, W2 = 5.2;
  const M4 = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  const soup = (P) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.userData.wedge = true; return g; };
  const quad = (T, a, b, c, d, out) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; if ((uy * vz - uz * vy) * out[0] + (uz * vx - ux * vz) * out[1] + (ux * vy - uy * vx) * out[2] > 0) T.push(...a, ...b, ...c, ...a, ...c, ...d); else T.push(...a, ...c, ...b, ...a, ...d, ...c); };
  const ways = [];      // (the stairs, for the ride tests)
  // the lane along the bottom, the stream beside it
  const LANE = () => { const P = [[470, -262], [486, -256], [503, -259]]; for (let z = -272; z >= -700; z -= 12) P.push([mid(z) - 3.4, z]); P.push([496, -718], [478, -716], [462, -704]); return P; };
  const STREAM = () => { const P = []; for (let z = -688; z <= -222; z += 3) P.push([mid(z) + 4.6, z]); return P; };
  function reserve(H) { const C = []; for (let z = -706; z <= -206; z += 6) C.push([mid(z), z]); for (const c of C) { const w = z0(c[1]); H.reserve([c[0] - w, c[1] - 3.2, c[0] + w, c[1] + 3.2]); } H.reserve([444, -448, 556, -432]); H.line([[488, -370], [450, -430]], 4); H.line([[504.5, -457], [516.5, -482], [544, -528]], 4); H.line([[470, -262], [503, -259]], 4); H.line([[496, -718], [462, -704]], 4); }
  const z0 = (z) => { let d = 12; const m = mid(z), f = floorY(z); while (d < 48 && landH(m + d, z) < landH(m + 60, z) - 2.5 && landH(m + d, z) - f > d * 0.28 - 3) d += 2; return d; };      // (how far out the steep side goes)

  // a covered stair: flights from landing to landing between two rows of oak posts, a tiled roof that follows them all the way up.
  // P: the landings [x, z, y]; each has a level piece after it. w: how wide
  function covered(H, T, P, o = {}) {
    const { K, W, B, F, S } = H, w = o.w || 3.4, hw = w / 2, L = [], LAND = o.land ?? 2.6, tile = o.tile || TILE[0];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[i + 1], p = P[i - 1]; if (i === 0 || i === P.length - 1) { L.push([a[0], a[2], a[1]]); continue; } const d1 = Math.hypot(a[0] - p[0], a[1] - p[1]), d2 = Math.hypot(b[0] - a[0], b[1] - a[1]), h = LAND / 2; L.push([a[0] - (a[0] - p[0]) / d1 * h, a[2], a[1] - (a[1] - p[1]) / d1 * h], [a[0] + (b[0] - a[0]) / d2 * h, a[2], a[1] + (b[1] - a[1]) / d2 * h]); }
    const n = L.length, dir = (i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; }, at = (i, s, h) => { const [ux, uz] = dir(i); return [L[i][0] + uz * s, L[i][1] + h, L[i][2] - ux * s]; }, mixp = (a, b, t) => a.map((v, k) => U.lerp(v, b[k], t));
    const tl = [], oak = [], und = [], far = [], RY = 3.95, EY = 2.85, EW = hw + 0.75;
    for (let i = 0; i < n - 1; i++) {
      const A = L[i], Q = L[i + 1], run = Math.hypot(Q[0] - A[0], Q[2] - A[2]), ux = (Q[0] - A[0]) / run, uz = (Q[2] - A[2]) / run, yaw = Math.atan2(ux, uz), flat = Math.abs(Q[1] - A[1]) < 0.02, g = Math.min(...[0, 0.5, 1].flatMap(t => [-hw, hw].map(s => terrainAt(U.lerp(A[0], Q[0], t) + uz * s, U.lerp(A[2], Q[2], t) - ux * s)))) - 0.8;
      if (flat) { H.B.noSolid++; B.add(new THREE.BoxGeometry(w, A[1] - g, run + 0.1), M4((A[0] + Q[0]) / 2, (A[1] + g) / 2, (A[2] + Q[2]) / 2, yaw), MOL, 'stone', thin); B.add(new THREE.BoxGeometry(w + 0.1, 0.1, run + 0.2), M4((A[0] + Q[0]) / 2, A[1] - 0.03, (A[2] + Q[2]) / 2, yaw), '#8a6a48', 'planks', N); H.B.noSolid--; S.add(A[0], A[1] + 0.02, A[2], Q[0], Q[1] + 0.02, Q[2], hw); }
      else { S.add(A[0], A[1], A[2], Q[0], Q[1], Q[2], hw); const m = Math.round(Math.abs(Q[1] - A[1]) / 0.2), pitch = Math.atan2(Q[1] - A[1], run); H.B.noSolid++; for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, y = U.lerp(A[1], Q[1], (k + (Q[1] > A[1] ? 1 : 0)) / m) - 0.02; B.add(new THREE.BoxGeometry(w - 0.1, 0.1, run / m + 0.06), M4(U.lerp(A[0], Q[0], t), y - 0.05, U.lerp(A[2], Q[2], t), yaw), k % 2 ? '#94724e' : '#8a6a48', 'plain', N); }
        B.add(new THREE.BoxGeometry(w - 0.1, 0.05, Math.hypot(run, Q[1] - A[1])), new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationX(-pitch)).setPosition((A[0] + Q[0]) / 2, (A[1] + Q[1]) / 2 - 0.16, (A[2] + Q[2]) / 2), '#5f4631', 'plain', N);
        for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(0.16, 0.5, Math.hypot(run, Q[1] - A[1]) + 0.1), new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationX(-pitch)).setPosition((A[0] + Q[0]) / 2 + uz * s * hw, (A[1] + Q[1]) / 2 - 0.12, (A[2] + Q[2]) / 2 - ux * s * hw), DOAK, 'wood', thin);
        H.B.noSolid--; }
      // the stone it stands on: one wall under the treads, as the slope asks
      { const T2 = [], lo = g; for (const s of [-1, 1]) { const a = [A[0] + uz * s * (hw - 0.06), 0, A[2] - ux * s * (hw - 0.06)], b = [Q[0] + uz * s * (hw - 0.06), 0, Q[2] - ux * s * (hw - 0.06)]; quad(T2, [a[0], lo, a[2]], [b[0], lo, b[2]], [b[0], Q[1] - 0.15, b[2]], [a[0], A[1] - 0.15, a[2]], [uz * s, 0, -ux * s]); } B.add(soup(T2), null, MOL, 'stone', NS);
        // (what stops you under it: small blocks that stay well under the slope you ride)
        const q = Math.max(1, Math.ceil(run / 1.0)), sl = Math.abs(Q[1] - A[1]) / run; for (let k = 0; k < q; k++) for (const o of [-1, 0, 1]) { const t = (k + 0.5) / q, near = Math.min(t, 1 - t) * run, y = U.lerp(A[1], Q[1], t) - (flat ? near < 1.4 ? 1.1 : 0.2 : sl * 1.15 + (near < 1.2 ? 0.5 : 0.15)), x = U.lerp(A[0], Q[0], t) + uz * o * (hw - 0.6), z = U.lerp(A[2], Q[2], t) - ux * o * (hw - 0.6); if (y > terrainAt(x, z) + 0.2) W.boxes.push({ x0: x - 0.55, y0: g, z0: z - 0.55, x1: x + 0.55, y1: y, z1: z + 0.55, tag: 'step', nocam: true }); } }
      // the roof: two slopes of tiles, boards under them
      for (const s of [-1, 1]) { const e0 = at(i, s * EW, EY), e1 = at(i + 1, s * EW, EY), r0 = at(i, 0, RY), r1 = at(i + 1, 0, RY), dn = (p, d = 0.13) => [p[0], p[1] - d, p[2]], o2 = [uz * s, 1, -ux * s]; quad(tl, e0, e1, r1, r0, o2); quad(und, dn(e0), dn(e1), dn(r1), dn(r0), [-o2[0], -1, -o2[2]]); quad(tl, dn(e0), dn(e1), e1, e0, [o2[0], 0, o2[2]]); quad(far, e0, e1, r1, r0, o2);
        S.add(...mixp(e0, r0, 0.5), ...mixp(e1, r1, 0.5), EW / 2 * 0.95); if (i === 0 || i === n - 2) { const k = i === 0 ? 0 : n - 1, f = i === 0 ? -1 : 1, a = at(k, s * EW, EY), r = at(k, 0, RY), b = at(k, 0, EY); quad(oak, dn(a), dn(r), dn(r), b, [ux * f, 0, uz * f]); } }
      // posts, plates, braces, a boarded side; lanterns
      const np = Math.max(1, Math.round(run / 2.7)); H.B.noSolid++; for (const s of [-1, 1]) { const a = at(i, s * hw, 0), b = at(i + 1, s * hw, 0), R = (h, th, c = OAK) => K.rod(V3(a[0], a[1] + h, a[2]), V3(b[0], b[1] + h, b[2]), th, c, 0); R(EY - 0.06, 0.11); R(1.02, 0.065); R(0.55, 0.045, DOAK); R(0.16, 0.045, DOAK);
        for (let k = (i ? 1 : 0); k <= np; k++) { const p = mixp(a, b, k / np); B.add(new THREE.BoxGeometry(0.2, EY + 0.25, 0.2), M4(p[0], p[1] + EY / 2 - 0.1, p[2], yaw), OAK, 'wood', { outlineT: 0.02, edges: false }); B.fine++; for (const f of [-1, 1]) { if (k + f < 0 || k + f > np) continue; const q = mixp(a, b, U.clamp(k / np + f * 0.75 / run, 0, 1)); K.rod(V3(p[0], p[1] + EY - 0.85, p[2]), V3(q[0], q[1] + EY - 0.1, q[2]), 0.05, OAK, 0); } { const c = mixp(at(i, 0, 0), at(i + 1, 0, 0), k / np); K.rod(V3(p[0], p[1] + EY - 0.05, p[2]), V3(c[0], c[1] + EY - 0.05, c[2]), 0.07, OAK, 0); if (s > 0) K.rod(V3(c[0], c[1] + EY, c[2]), V3(c[0], c[1] + RY - 0.15, c[2]), 0.06, OAK, 0); } B.fine--; } }
      H.B.noSolid--;
      if (flat || i === 0) { const c = mixp(L[i], L[i + 1], 0.5), y = c[1] + EY - 0.5; B.fine++; B.noSolid++; B.add(new THREE.BoxGeometry(0.24, 0.34, 0.24), M4(c[0], y, c[2]), '#ffd98a', 'lamp', N); B.add(new THREE.BoxGeometry(0.3, 0.06, 0.3), M4(c[0], y + 0.2, c[2]), IRON, 'plain', N); B.fine--; B.noSolid--; W.lamps.push([c[0], y - 0.1, c[2]]); }
    }
    for (const [q, c, k] of [[und, '#7a5a40', 'planks'], [oak, '#a8825a', 'planks']]) B.add(soup(q), null, c, k, NS); F.add(soup(far), new THREE.Matrix4(), tile); B.add(soup(tl.filter((_, i) => Math.floor(i / 18) % 2 === 1)), null, '#7d4638', 'plain', NS);
    for (const s of [-1, 1]) { const R = L.map((_, i) => at(i, s * hw, 1.06)); K.rail(R, { hidden: true, round: 0.5, voice: 'wood' }); }
    { const R = L.map((_, i) => at(i, 0, RY + 0.06)); R[0] = R[0].slice(); K.rail(R, { hidden: true, round: 0.5, voice: 'tiles' }); B.noSolid++; for (let i = 0; i < n - 1; i++) K.rod(V3(...at(i, 0, RY + 0.0)), V3(...at(i + 1, 0, RY + 0.0)), 0.13, '#7d4638', 0); B.noSolid--; }
    ways.push({ P: L.map(q => q.slice()), w }); return { L, at, w };
  }
  // landings along a line from A to B, set as low as the slope lets them
  function landings(A, yA, Bq, yB, nF, w = 3.4) {
    const P = [], top = (x, z) => { let m = -1e9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) m = Math.max(m, terrainAt(x + a * w / 2, z + b * w / 2)); return m + 0.3; };
    for (let i = 0; i <= nF; i++) { const t = i / nF, x = U.lerp(A[0], Bq[0], t), z = U.lerp(A[1], Bq[1], t); P.push([x, z, i === 0 ? yA : i === nF ? yB : top(x, z)]); }
    for (let pass = 0; pass < 14; pass++) for (let i = 0; i < nF; i++) { const a = P[i], b = P[i + 1]; for (let k = 1; k < 8; k++) { const t = k / 8, y = U.lerp(a[2], b[2], t), g = top(U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t)) - 0.15; if (g > y) { const d = (g - y) * 0.8; if (i > 0) a[2] += d * (1 - t) * 1.3; if (i + 1 < nF) b[2] += d * t * 1.3; } } }
    return P; }

  function bridge(H) {
    const { K, W, B, F, S } = H, Y = AB.Y, L = XE - XW, cx = (XW + XE) / 2, bw = L / 7, PT = 2.8, aw = bw / 2 - PT / 2, deco = (f) => { B.noSolid++; f(); B.noSolid--; }, piers = [1, 2, 3, 4, 5, 6].map(k => XW + k * bw), TOP = Y - 1.0;
    const ext = (sh, z0, z1, col = MOL, kind = 'stone') => { const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false, curveSegments: 10 }); g.userData.wedge = true; B.add(g, M4(0, 0, z0), col, kind, NS); return g; };
    // one pier with half an arch on either side of it: from y0 up to top. (crown: how far under the top the arches stop)
    const unit = (x, y0, top, crown, l = true, r = true) => { const sp = top - crown - aw, s = new THREE.Shape(); s.moveTo(x - PT / 2, y0); if (l) { s.lineTo(x - PT / 2, sp); s.absarc(x - bw / 2, sp, aw, 0, Math.PI / 2, false); s.lineTo(x - bw / 2, top); } else { s.lineTo(x - PT / 2, top); } if (r) { s.lineTo(x + bw / 2, top); s.lineTo(x + bw / 2, sp + aw); s.absarc(x + bw / 2, sp, aw, Math.PI / 2, Math.PI, false); s.lineTo(x + PT / 2, y0); } else { s.lineTo(x + PT / 2, top); s.lineTo(x + PT / 2, y0); } s.closePath(); return s; };
    const ring = (x, sp, z, top) => { const s = new THREE.Shape(), q = aw + 0.62; s.absarc(x, sp, q, Math.PI, 0, true); s.lineTo(x + aw, sp); s.absarc(x, sp, aw, 0, Math.PI, false); s.closePath(); void top; ext(s, z - 0.08, z + 0.08, PALE, 'plain'); };
    const box = (x0, y0, z0, x1, y1, z1, col, kind = 'plain', o = thin) => B.box(x0, y0, z0, x1, y1, z1, col, kind, o), solid = (x0, y0, z0, x1, y1, z1, tag = 'wall', nocam = false) => W.boxes.push({ x0, y0, z0, x1, y1, z1, tag, nocam });
    const gW = 467.5, gE = 524.5, low = piers.filter(x => x > 470 && x < 522);
    deco(() => {
      // the lower tier: three great arches, the hill on either side
      const g0 = 20; for (const x of low) { const e = x === low[0], f = x === low[low.length - 1]; ext(unit(x, g0, YG - 0.7, 1.1, !e || true, !f || true), BZ - 3.8, BZ + 3.8); } for (const [a, b] of [[gW - 6, piers[1] - bw / 2], [piers[4] + bw / 2, gE + 6]]) if (b > a) box(a, 30, BZ - 3.8, b, YG - 0.7, BZ + 3.8, MOL, 'stone', N);
      for (let k = 1; k < 6; k++) { const x = XW + (k + 0.5) * bw, sp = YG - 0.7 - 1.1 - aw; if (k > 1 && k < 5) for (const s of [-1, 1]) ring(x, sp, BZ + s * 3.84, 0); }
      // the upper tier: two rows of tall pillars with a way between them, joined over the way
      for (const x of piers) { const e = x === piers[0], f = x === piers[5]; for (const [a, b, y0] of [[-3.8, -1.7, YG], [1.7, 3.8, YG], [-1.72, 1.72, YG + 4.6]]) ext(unit(x, e || f ? 40 : y0, TOP, 1.1, !e, !f), BZ + a, BZ + b); if (!e && !f) { const s = new THREE.Shape(); s.absarc(BZ, 0, 1.7, 0, Math.PI, false); void s; for (const q of [-1, 1]) { box(x - PT / 2 - 0.1, YG, BZ + (q < 0 ? -1.86 : 1.64), x + PT / 2 + 0.1, YG + 4.6, BZ + (q < 0 ? -1.64 : 1.86), PALE, 'plain', N); } box(x - PT / 2 - 0.12, YG + 4.4, BZ - 1.9, x + PT / 2 + 0.12, YG + 4.75, BZ + 1.9, PALE); } }
      for (const [a, b] of [[XW - 2, piers[0] - PT / 2 + 0.1], [piers[5] + PT / 2 - 0.1, XE + 2]]) box(a, 44, BZ - 3.8, b, TOP, BZ + 3.8, MOL, 'stone', N);
      for (let k = 1; k < 6; k++) for (const s of [-1, 1]) ring(XW + (k + 0.5) * bw, TOP - 1.1 - aw, BZ + s * 3.84, 0);
      // pale courses: at the feet of the pillars, where the arches spring, under the deck; buttresses that lean against the piers
      for (const x of piers) { const e = x === piers[0] || x === piers[5]; if (!e) for (const s of [-1, 1]) box(x - PT / 2 - 0.16, TOP - 1.1 - aw - 0.34, BZ + (s < 0 ? -4.0 : 1.55), x + PT / 2 + 0.16, TOP - 1.1 - aw, BZ + (s < 0 ? -1.55 : 4.0), PALE); if (low.includes(x)) { box(x - PT / 2 - 0.18, YG - 1.8 - aw - 0.4, BZ - 4.05, x + PT / 2 + 0.18, YG - 1.8 - aw, BZ + 4.05, PALE); for (const s of [-1, 1]) { const T = [], z1 = BZ + s * 3.8, a = x - 1.0, b = x + 1.0, zt = z1 + s * 0.3, zb = z1 + s * 2.0, yt = YG - 1.2, yb = 20; quad(T, [a, yb, zb], [b, yb, zb], [b, yt, zt], [a, yt, zt], [0, 0.1, s]); for (const [X, n] of [[a, -1], [b, 1]]) quad(T, [X, yb, z1], [X, yb, zb], [X, yt, zt], [X, yt, z1], [n, 0, 0]); quad(T, [a, yt, zt], [b, yt, zt], [b, yt + 0.5, z1], [a, yt + 0.5, z1], [0, 1, s]); B.add(soup(T), null, MOL, 'stone', NS); } } }
      // corbels under both floors
      for (let x = XW + 0.8; x < XE; x += 1.5) for (const s of [-1, 1]) B.box(x - 0.22, Y - 1.5, BZ + (s < 0 ? -4.9 : 3.8), x + 0.22, Y - 0.95, BZ + (s < 0 ? -3.8 : 4.9), PALE, 'plain', N);
    });
    for (const x of low) { solid(x - PT / 2, 10, BZ - 3.8, x + PT / 2, YG - 0.7, BZ + 3.8); for (const s of [-1, 1]) solid(x - 1, 10, BZ + (s < 0 ? -5 : 3.8), x + 1, 32, BZ + (s < 0 ? -3.8 : 5)); }
    for (const x of piers) { for (const [a, b] of [[-3.8, -1.7], [1.7, 3.8]]) solid(x - PT / 2, YG - 1, BZ + a, x + PT / 2, TOP, BZ + b); solid(x - PT / 2, YG + 4.5, BZ - 1.7, x + PT / 2, TOP, BZ + 1.7, 'wall', true); }
    solid(XW - 2, 40, BZ - 3.8, piers[0] - PT / 2, TOP, BZ + 3.8); solid(piers[5] + PT / 2, 40, BZ - 3.8, XE + 2, TOP, BZ + 3.8);
    // the arches' shoulders, for whoever flies into them
    for (const [sp, top, ps] of [[YG - 1.8 - aw, YG - 0.7, low], [TOP - 1.1 - aw, TOP, piers]]) for (const x of ps) for (const s of [-1, 1]) for (const [d, h] of [[0.9, 0.62], [2.2, 0.83], [3.7, 0.97]]) if (!(ps === piers && (x === piers[0] && s < 0 || x === piers[5] && s > 0))) { const a = x + s * (PT / 2 + d - 1.3), b = x + s * (PT / 2 + d); solid(Math.min(a, b), sp + aw * h, BZ - 3.8, Math.max(a, b), top, BZ + 3.8, 'wall', true); }
    // the gallery half way down: a paved way through the pillars, a low wall on both sides to slide on
    K.box(gW, YG - 0.75, BZ - 4.3, gE, YG, BZ + 4.3, PALE, 'paving', { outlineT: 0.04, nocam: true }); F.box(gW, YG - 0.75, BZ - 4.3, gE, YG, BZ + 4.3, PALE, 0.05);
    for (const s of [-1, 1]) { const z = BZ + s * 4.08, op = s < 0 ? [516.8, 521.2] : [471, 475.5]; for (const [a, b] of [[gW, op[0]], [op[1], gE]]) if (b - a > 1) { K.box(a, YG, z - 0.2, b, YG + 0.85, z + 0.2, MOL, 'stone', { outlineT: 0.03, nocam: true }); deco(() => B.box(a, YG + 0.85, z - 0.27, b, YG + 0.97, z + 0.27, PALE, 'plain', N)); K.rail([[a + 0.1, YG + 1.0, z], [b - 0.1, YG + 1.0, z]], { hidden: true, voice: 'stone' }); } }
    for (const x of [gW - 0.4, gE + 0.4]) K.box(x - 0.4, YG - 2, BZ - 4.3, x + 0.4, YG + 4, BZ + 4.3, MOL, 'stone', { outlineT: 0.03 });
    for (const x of piers.slice(1, 5)) { B.fine++; B.noSolid++; for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(0.24, 0.34, 0.24), M4(x + s * (PT / 2 + 0.25), YG + 3.4, BZ - 1.55), '#ffd98a', 'lamp', N); B.fine--; B.noSolid--; W.lamps.push([x + PT / 2 + 0.3, YG + 3.3, BZ]); }
    // the deck: a street of setts between two pavements, parapets with a rounded coping, lamps on the piers
    K.box(XW - 3, Y - 1.0, BZ - W2, XE + 3, Y, BZ + W2, PALE, 'paving', { outlineT: 0.05, nocam: true }); F.box(XW - 3, Y - 1, BZ - W2, XE + 3, Y, BZ + W2, PALE, 0.05);
    deco(() => { B.box(XW - 3, Y, BZ - 2.9, XE + 3, Y + 0.025, BZ + 2.9, '#a39d8c', 'cobble', N); for (const s of [-1, 1]) B.box(XW - 3, Y, BZ + s * 3.0 - 0.14, XE + 3, Y + 0.05, BZ + s * 3.0 + 0.14, '#d6d1bc', 'plain', N); });
    for (const s of [-1, 1]) { const z = BZ + s * (W2 - 0.22); K.box(XW - 3, Y, z - 0.22, XE + 3, Y + 0.95, z + 0.22, MOL, 'stone', { outlineT: 0.04, nocam: true }); F.box(XW - 3, Y, z - 0.2, XE + 3, Y + 0.95, z + 0.2, MOL, 0.02); deco(() => B.box(XW - 3.05, Y + 0.95, z - 0.3, XE + 3.05, Y + 1.1, z + 0.3, PALE, 'plain', thin)); K.rail([[XW - 2.9, Y + 1.13, z], [XE + 2.9, Y + 1.13, z]], { hidden: true, voice: 'stone' });
      for (const x of [XW - 2, ...piers, XE + 2]) { const zo = z + s * 0.55; deco(() => { B.box(x - 0.9, Y - 2.0, zo - 0.55, x + 0.9, Y + 1.25, zo + 0.35 * s + (s < 0 ? 0.2 : 0), MOL, 'stone', thin); B.box(x - 1.0, Y + 1.25, zo - 0.65, x + 1.0, Y + 1.42, zo + 0.55, PALE, 'plain', thin); K.cyl(x, Y + 1.4, zo, 0.08, 3.0, IRON, { outline: 0.02, seg: 7 }); K.cyl(x, Y + 1.4, zo, 0.2, 0.5, IRON, { outline: 0.02, seg: 8 }); }); K.sphere(x, Y + 4.65, zo, 0.3, '#fff1c8', { kind: 'lamp', outline: 0.03, seg: 8 }); W.lamps.push([x, Y + 4.5, zo]); H.pool(x, BZ + s * 3.4, 4.2, '#d9a050', Y - 0.06); } }
    H.sound(cx, Y, BZ, 8, 'plank'); H.walkers([[[440, BZ + 3.9], [552, BZ + 3.9]], [[552, BZ - 3.9], [440, BZ - 3.9]]], 8, 'oldtown'); W.npcs[W.npcs.length - 1].width = 1;
  }

  function build(H) {
    const { K, W, B, F, S } = H, r = U.rng(1905), T = Gracht.kit(H, r), deco = T.deco, fine = T.fine;
    reserve(H); bridge(H); const Y = AB.Y;
    // the lane, paved with setts; the stream in its stone bed
    const lane = LANE(); H.path(lane, 5.2, '#b5ae9c', 'cobble');
    water(H, r);
    // the covered stairs: one up to the ring street on the town's side, one up the hill across. Half way each has a landing at the height of the bridge's gallery
    const go = (A, Bq, m, yB, link) => { const yA = terrainAt(A[0], A[1]) + 0.1, P = landings(A, yA, m, YG, 3).concat(landings(m, YG, Bq, yB, 3).slice(1)); covered(H, T, P); const [lx, x0, x1, za, zb] = link; void lx; boardwalk(H, x0, x1, za, zb); };
    go([487, -366], [452.5, -426], [470.6, -398], terrainAt(452.5, -427) + 0.12, [0, 471.5, 475.1, BZ + 4.2, -396.6]);
go([504.5, -457], [541, -526], [516.5, -482], terrainAt(541, -527) + 0.12, [0, 517.2, 520.8, -481.6, BZ - 4.2]);
    H.path([[452.5, -427], [449, -434]], 4.5, '#b8a88c', 'walk'); H.path([[541, -526], [556, -532]], 4.5, '#b8a88c', 'walk');
    for (let z = -290, k = 0; z > -690; z -= 21, k++) { if (Math.abs(z - BZ) < 8) continue; const x = mid(z) - 6.6 + (k % 2 ? 6.1 : 0); if (!W.boxes.some(b => x > b.x0 - 0.8 && x < b.x1 + 0.8 && z > b.z0 - 0.8 && z < b.z1 + 0.8 && b.y1 > terrainAt(x, z) + 0.5)) H.lamp(x, z, { style: 'globe', h: 3.8, color: IRON }); }
    workshops(H, r, T); green(H, r);
    H.walkers([lane.slice(3, -3)], 14, 'oldtown');
  }
  // a wooden gallery along the slope from a stair to the bridge
  function boardwalk(H, x0, x1, za, zb) {
    const { K, W, B } = H, a = Math.min(za, zb), b = Math.max(za, zb), out = x0 < CX ? x1 : x0; K.box(x0, YG - 0.22, a, x1, YG, b, '#8a6a48', 'planks', { outlineT: 0.03, nocam: true });
    K.rail([[out, YG + 1.02, a + 0.2], [out, YG + 1.02, b - 0.3]], { color: OAK, posts: false, round: 0, radius: 0.07, voice: 'wood' }); B.noSolid++; for (let z = a + 0.4; z < b; z += 2.6) { B.box(out - 0.08, YG - 0.2, z - 0.08, out + 0.08, YG + 1.0, z + 0.08, OAK, 'wood', N); const g = terrainAt(out, z); if (g < YG - 0.6) B.box(out - 0.12, g - 0.5, z - 0.12, out + 0.12, YG - 0.2, z + 0.12, DOAK, 'wood', N); K.rod(V3(out, Math.max(g, YG - 2.2), z), V3(U.lerp(x0, x1, x0 < CX ? 0.3 : 0.7), YG - 0.2, z), 0.08, DOAK, 0); } B.noSolid--;
  }
  function water(H, r) {
    const { K, W, B } = H, P = STREAM(), HWd = 1.35, gaps = [[-636, -628], [-540, -532], [-482, -474], [-446, -434], [-372, -360], [-300, -292]], inGap = (z) => gaps.some(g => z > g[0] && z < g[1]);
    const M = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: G.grad }); M.userData.paint = 19; M.defines = Object.assign({}, M.defines, { USE_UV: '' });
    const pos = [], uv = [], cols = [], idx = []; let s = 0; P.forEach((p, i) => { if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); const y = terrainAt(p[0], p[1]); for (const o of [-1, -0.5, 0, 0.5, 1]) { const x = p[0] + o * HWd; pos.push(x, Math.max(y, terrainAt(x, p[1])) + 0.1, p[1]); uv.push(o, s); cols.push(1, 1, 1); } if (i) for (let j = 0; j < 4; j++) { const v = i * 5 + j, w = v - 5; idx.push(w, v, w + 1, w + 1, v, v + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals(); W.group.add(new THREE.Mesh(g, M));
    for (const e of [-1, 1]) { let run = []; const end = () => { if (run.length > 2) H.ledge(run, { h: 0.4, w: 0.42, color: MOL, top: PALE }); run = []; }; for (const p of P) { if (inGap(p[1])) { end(); continue; } run.push([p[0] + e * (HWd + 0.2), p[1]]); if (run.length > 22) { const q = run[run.length - 1]; end(); run = [q]; } } end(); }
    for (const [a, b] of gaps) { const z = (a + b) / 2, x = mid(z) + 4.6; for (let k = 0; k < 4; k++) { const zz = a + (b - a) * (k + 0.5) / 4, y = terrainAt(x, zz); K.box(x - 2.1, y - 0.3, zz - (b - a) / 8, x + 2.1, y + 0.2, zz + (b - a) / 8, PALE, 'paving', { outlineT: 0.02 }); } H.sound(x, terrainAt(x, z), z, 5, 'fountain'); }
    // where it goes under the town: an arch of stone
    { const z = -221, x = mid(z) + 4.6, y = terrainAt(x, z); K.box(x - 2.6, y - 0.5, z, x + 2.6, y + 1.5, z + 1.2, MOL, 'stone', { outlineT: 0.03 }); B.noSolid++; B.add(new THREE.CylinderGeometry(1.3, 1.3, 0.1, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), M4(x, y + 0.05, z - 0.03), '#2a2c2c', 'plain', N); B.box(x - 2.75, y + 1.5, z - 0.1, x + 2.75, y + 1.66, z + 1.3, PALE, 'plain', N); B.noSolid--; } void r;
  }
  // along the foot of the slopes: workshops with their loading ledges, a mill with its wheel in the stream
  function workshops(H, r, T) {
    const { K, W, B } = H, Q = { walls: ['#e8dcc0', '#d8cdb0', '#c9c4ac', '#e2d0a8', '#d6b898'], roofs: TILE, trim: '#8a866c', types: ['gable'] };
    const put = (x0, z0, x1, z1, f, h, t = 'gable') => oldHouse(H, x0, z0, x1, z1, r, { q: Q, front: f, h, type: t, slopeX: false, shop: 0.45, list: W.roofsVal = W.roofsVal || [] });
    for (const [z, w, h] of [[-351, 11, 5.6], [-340, 9, 7], [-331, 8, 5]]) { const m = mid(z + w / 2); put(m - 20.5, z, m - 11.2, z + w, 'e', h); }
    for (const [z, w, h, t] of [[-427, 10, 6, 'gable'], [-417, 12, 8.4, 'timber'], [-405, 9, 6.4, 'gable'], [-396, 11, 7.6, 'gable'], [-385, 9, 5.6, 'timber'], [-356, 12, 8, 'gable'], [-546, 10, 6, 'timber'], [-536, 9, 7.4, 'gable']]) { const m = mid(z + w / 2); put(m + 9.6, z, m + 19, z + w, 'w', h, t); }
    for (const [z, w, h, t] of [[-517, 10, 7, 'gable'], [-507, 9, 6, 'timber'], [-498, 10, 7.6, 'gable']]) { const m = mid(z + w / 2); put(m - 19, z, m - 9.4, z + w, 'e', h, t); }
  }
  function green(H, r) { for (let i = 0; i < 520; i++) { const z = U.lerp(-690, -236, r()), s = r() < 0.5 ? -1 : 1, d = 13 + r() * 30, x = mid(z) + s * d; if (Math.abs(z - BZ) < 12 || !clearT(H, x, z)) continue; if (r() < 0.45) { H.tree(x, z, { s: 0.7 + r() * 0.5, color: pick(r, ['#5f8f4a', '#6f9a4a', '#4f7f45', '#7d9a48']), color2: '#7aa055' }); } else H.put(H.SH.ICO, x, terrainAt(x, z) + 0.5, z, 1 + r(), 0.8 + r() * 0.5, 1 + r(), pick(r, ['#5f8f45', '#6f9a4a', '#4f8040']), 'vine', 0.03, r() * 6); } }
  const clearT = (H, x, z) => !H.W.boxes.some(b => x > b.x0 - 3 && x < b.x1 + 3 && z > b.z0 - 3 && z < b.z1 + 3) && !ways.some(q => segDist(q.P.map(p => [p[0], p[2]]), x, z) < 5);
  return { land, lift, mid, floorY, side, HALF, BZ, CX, AB, prep, build, covered, landings, ways, LANE, STREAM };
})();
