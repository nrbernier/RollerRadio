// ============================================================
//  DISTRICTS (2) — old town, market, canals, docks, lakeshore
// ============================================================
// terrain edits that must happen before the ground is drawn
const CELLAR = [878, 166, 902, 190];          // grid-aligned: the sunken record shop in the market
const SKATE = [246, -752, 356, -672];      // the skatepark (real coordinates): the north-east corner, above the old town; levelled
const OBS_T = [96, -1180];                 // the observatory's terrace
function prepDistricts() {
  TER.holes.push(CELLAR);
  PLAN.skateY = (cityHeight(SKATE[0], SKATE[1]) + cityHeight(SKATE[2], SKATE[3]) + cityHeight(SKATE[0], SKATE[3]) + cityHeight(SKATE[2], SKATE[1])) / 4;
  flattenRect(SKATE, PLAN.skateY, 18, 'set');
  // cut the observatory terrace into the hillside so it sits level
  const [tx, tz] = OBS_T, ty = cityHeight(tx, tz) + 0.3;
  flattenRect([tx - 31, tz - 19, tx + 31, tz + 7], ty - 0.5, 14, 'min');
}

// ============================================================
//  CANALS — narrow gabled houses on both quays, bridges, bollards,
//  moored boats; the echo under the stone bridge (hidden spot)
// ============================================================
// a boat's hull: pointed bow at -z, square stern at +z, deck at y 0, `d` deep (its sides lean in a little)
function boatHull(w, L, d) {
  const sh = new THREE.Shape(), hw = w / 2, hl = L / 2;
  sh.moveTo(-hw, hl); sh.lineTo(hw, hl); sh.lineTo(hw, -hl * 0.25); sh.quadraticCurveTo(hw * 0.85, -hl * 0.8, 0, -hl); sh.quadraticCurveTo(-hw * 0.85, -hl * 0.8, -hw, -hl * 0.25); sh.lineTo(-hw, hl);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 4 });
  g.rotateX(Math.PI / 2);      // shape y → +z, extrusion → down
  const ps = g.attributes.position; for (let i = 0; i < ps.count; i++) { const k = 1 - 0.18 * (-ps.getY(i) / d); ps.setX(i, ps.getX(i) * k); }
  g.computeVertexNormals(); return g;
}
// a canal boat, bow at +z, its deck 0.36 over its middle: [geometry, matrix, colour (null: the boat's own)]. Moored ones and
// those under way are the same boat
function canalBoat(v = 0) {
  const P = [], at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), box = (w, h, d, x, y, z, c) => P.push([new THREE.BoxGeometry(w, h, d), at(x, y, z), c]);
  const hull = (w, L, d, y, c) => { const g = boatHull(w, L, d); g.rotateY(Math.PI); P.push([g.index ? g.toNonIndexed() : g, at(0, y, 0), c]); };
  hull(2.5, 15.6, 1.15, 0.30, null); hull(2.62, 15.8, 0.13, 0.37, '#f2e6c8'); hull(2.34, 15.2, 0.05, 0.40, '#a87f55');
  // the cabin: panelled sides, brass-framed windows, a roof with a rail, doors at each end
  const cz = -3.4, cl = 6.4, rf = ['#8a3a2a', '#2f5f6a', '#3e6f4a'][v % 3];
  box(1.86, 1.15, cl, 0, 0.95, cz, '#f0e4c8'); box(1.90, 0.34, cl + 0.02, 0, 0.56, cz, null); box(2.06, 0.10, cl + 0.3, 0, 1.56, cz, rf); box(1.5, 0.07, cl - 0.4, 0, 1.64, cz, '#c9b48c');
  for (const sd of [-1, 1]) { for (let k = 0; k < 4; k++) { const z = cz - 2.35 + k * 1.56; box(0.05, 0.56, 0.92, sd * 0.94, 1.08, z, '#c9a24a'); box(0.05, 0.42, 0.78, sd * 0.96, 1.08, z, '#33506a'); box(0.055, 0.42, 0.05, sd * 0.962, 1.08, z, '#c9a24a'); }
    for (const z of [2.4, 5.0, -1.2]) P.push([new THREE.CylinderGeometry(0.13, 0.13, 0.55, 7), at(sd * 1.32, 0.02, z), '#2a2838']); }
  box(0.8, 0.98, 0.05, 0, 0.90, cz + cl / 2 + 0.01, rf); box(0.8, 0.98, 0.05, 0, 0.90, cz - cl / 2 - 0.01, rf);
  P.push([new THREE.CylinderGeometry(0.11, 0.13, 0.62, 8), at(0.5, 1.92, cz + 1.9), '#2a2838'], [new THREE.CylinderGeometry(0.145, 0.145, 0.09, 8), at(0.5, 2.06, cz + 1.9), '#c9a24a']);
  // on the roof and the foredeck: pots of flowers, a coil of rope, a crate, a lifebelt; the tiller at the stern
  for (let i = 0; i < 4; i++) { const x = i % 2 ? 0.55 : -0.55, z = cz - 2.4 + i * 1.05; P.push([new THREE.CylinderGeometry(0.17, 0.13, 0.24, 7), at(x, 1.79, z), '#b8643f'], [new THREE.IcosahedronGeometry(0.24, 0), at(x, 2.02, z), ['#e85a6a', '#f2c14e', '#5a9a52', '#d9779a'][(i + v) % 4]]); }
  for (let i = 0; i < 3; i++) { const x = i % 2 ? 0.6 : -0.6; P.push([new THREE.CylinderGeometry(0.26, 0.20, 0.36, 8), at(x, 0.58, 1.6 + i * 1.3), ['#c4523a', '#3e8f86', '#e8b84a'][(i + v) % 3]], [new THREE.IcosahedronGeometry(0.33, 0), at(x, 0.92, 1.6 + i * 1.3), ['#5a9a52', '#6fa85a', '#4f8a4a'][i]]); }
  P.push([new THREE.TorusGeometry(0.30, 0.09, 5, 12).rotateX(Math.PI / 2), at(0, 0.49, 6.1), '#d8c49a'], [new THREE.TorusGeometry(0.26, 0.075, 6, 12), at(0.55, 1.12, cz + cl / 2 + 0.09), '#e4572e']);
  { const g = new THREE.CylinderGeometry(0.04, 0.05, 1.5, 6); g.rotateX(1.15); P.push([g, at(0, 1.02, -6.95), '#c4302b']); }
  return P;
}
function buildCanals(H) {
  const { K, W, B, F, S } = H, r = U.rng(606), C = PLAN.canal, P = C.path.pts, n = P.length, acc = C.path.acc;
  // along the canal: a point, its direction and the normal to its left, at arc length s
  const at = (s) => { s = U.clamp(s, 0, C.path.len); let k = 0; while (k < n - 2 && acc[k + 1] < s) k++; const a = P[k], b = P[k + 1], L = acc[k + 1] - acc[k] || 1, t = (s - acc[k]) / L, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, ux, uz, nx: -uz, nz: ux }; };
  const off = (s, o) => { const q = at(s); return [q.x + q.nx * o, q.z + q.nz * o]; };
  const line = (o, s0 = 0, s1 = C.path.len, step = 6) => { const L = []; for (let s = s0; s <= s1; s += step) L.push(off(s, o)); return L; };
  // the quays (paved by the canal itself) stay clear
  for (const sd of [-1, 1]) H.line(line(sd * (C.half + 8)), 8);
  // where streets cross: a bridge along the street; the main street's is the old stone arch, with a low ledge under it
  const crossings = [];
  for (const [key, rd] of Object.entries(PLAN.roads)) {
    const R = rd.path.pts; let prev = null;
    for (let k = 0; k < R.length; k++) { const d = pathDist(C.path, R[k][0], R[k][1], 40); const inside = d.d < C.half + 3; if (inside && !prev) {
      // the bridge runs along the street, from its last point clear of the canal to the first one past it
      const clear = (j) => pathDist(C.path, R[j][0], R[j][1], 40).d > C.half + 16;       // (past the quay apron too)
      let a = k; while (a > 0 && !clear(a)) a--; let b = k; while (b < R.length - 1 && !clear(b)) b++;
      crossings.push({ key, s: d.s, width: rd.width, a: R[a], b: R[b], a2: R[Math.max(0, a - 2)], b2: R[Math.min(R.length - 1, b + 2)] }); }
      prev = inside; }
  }
  const bridgeAt = (s, width, rise, o) => { const a = off(s, -(C.half + 5)), b = off(s, C.half + 5); bridge(H.K, S, F, a[0], a[1], b[0], b[1], width, rise, o); H.line([off(s, -(C.half + 22)), off(s, C.half + 22)], width / 2 + 2); };
  for (const c of crossings) {
    const o = Object.assign(c.key === 'main' ? { color: '#a89a82', wall: '#8a7a64' } : {}, { road: c.width }), rise = c.key === 'main' ? 2.8 : 1.6;
    // (as wide as the street with its sidewalks, which carry on across)
    if (c.a && c.b && Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]) > C.half * 2) { bridge(H.K, S, F, c.a[0], c.a[1], c.b[0], c.b[1], c.width + 7, rise, o); H.line([c.a, c.b], (c.width + 7) / 2 + 2);
      // (the street comes up to it at an angle: a knee under each end fills the wedge that was left open between the two)
      const ux = c.b[0] - c.a[0], uz = c.b[1] - c.a[1], ul = Math.hypot(ux, uz); groundRibbon.noLog = groundRibbon.inCut = true;
      for (const [E, T, s] of [[c.a, c.a2, -1], [c.b, c.b2, 1]]) { const tx = T[0] - E[0], tz = T[1] - E[1], tl = Math.hypot(tx, tz); if (tl < 0.5) continue; const pts = [[E[0] - ux / ul * s * 1.5, E[1] - uz / ul * s * 1.5], E, [E[0] + tx / tl * 5, E[1] + tz / tl * 5]]; groundRibbon(B, pts, c.width + 7, '#c8c1b4', 'walk', 0.055, 2); groundRibbon(B, pts, c.width, '#5a5868', 'road', 0.085, 2); }
      groundRibbon.noLog = groundRibbon.inCut = false; }
    else bridgeAt(c.s, c.width + 7, rise, o);
  }
  // footbridges between them, about every 160 m
  const taken = crossings.map(c => c.s);
  for (let s = 90; s < C.path.len - 90; s += 150 + r() * 40) if (!taken.some(t => Math.abs(t - s) < 70)) { bridgeAt(s, 7, 1.6); taken.push(s); }
  // the echo under the stone bridge: a low ledge along the south wall
  const main = crossings.find(c => c.key === 'main');
  if (main) {
    const ly = 2.4, o0 = C.half - 3.4, o1 = C.half - 0.2, s0 = main.s - 15, s1 = main.s + 15;      // (just under the arch and a little either side: 60 m of straight ledge ran out across the quay where the canal bends)
    for (let s = s0; s < s1; s += 6) { const a = off(s, (o0 + o1) / 2), b = off(Math.min(s + 6, s1), (o0 + o1) / 2); S.add(a[0], ly, a[1], b[0], ly, b[1], (o1 - o0) / 2);
      const q = at(s + 3), m = new THREE.Matrix4().makeRotationY(Math.atan2(q.ux, q.uz)).setPosition(q.x + q.nx * (o0 + o1) / 2, (C.bedY + ly) / 2, q.z + q.nz * (o0 + o1) / 2);
      B.add(new THREE.BoxGeometry(o1 - o0, ly - C.bedY, 6.3), m, '#9a8e7a', 'paving', { outlineT: 0.05, edges: false }); }
    K.rail(line((o0 + 0.2), s0, s1, 6).map(([x, z]) => [x, ly + 1, z]), { color: '#e9e4f5', postMax: 1.2, round: 0 });
    const q = off(main.s, (o0 + o1) / 2); H.spot('arch', q[0], q[1], 22, { inner: 10 }); W.spots[W.spots.length - 1].y = ly;
  }
  // canal houses: narrow, tall, gables to the water, a row on each bank (and a second row where there's room)
  const cols = ['#8a5a4a', '#5a6a6a', '#c8b89a', '#3f5a5a', '#a07a5a', '#d8cfc0', '#6a4a3a', '#7a8a7a', '#9a6a5a', '#b8a888'];
  const keep = PLAN.byKey.canals.shape;
  const house = (cx, cz, alongX, w, d, front) => {
    const hw = alongX ? w / 2 : d / 2, hd = alongX ? d / 2 : w / 2, x0 = cx - hw, x1 = cx + hw, z0 = cz - hd, z1 = cz + hd;
    if (shapeDist(keep, cx, cz) > -4 || !H.clearOf(x0, z0, x1, z1, 0.3)) return false;
    // (the rows step down away from the water — tall on the quay, lower behind, small at the back lane — and now and
    // then a house a storey taller or lower: from above the quarter was one flat carpet of equal roofs)
    const hb = rowNo === 0 ? 12 + r() * 8 : rowNo === 1 ? 9 + r() * 6 : 6.5 + r() * 4, odd = (Math.abs(Math.sin(cx * 3.1 + cz * 1.7)) * 10) % 1;
    let col; const bb = H.bldg(x0, z0, x1, z1, hb + (odd < 0.12 ? 3.2 : odd > 0.9 ? -2.8 : 0), col = pick(r, cols), { trim: '#f2ede2', outline: 0.12, kind: 'house' });
    if (alongX) H.frontage(x0, x1, front > 0 ? z0 : z1, front, bb.hi, bb.top, r, { shop: 0.25, balcony: 0.45 });
    H.roof(x0, z0, x1, z1, bb.top, 3.5 + r() * 2, pick(r, ['#5a4a42', '#6a5a52', '#4a4a52', '#7a4a3a']).replace('#5a4a42', odd > 0.5 ? '#8a4a3a' : '#5a4a42'), alongX, col);
    H.reserve([x0, z0, x1, z1]);
    return true;
  };
  let rowNo = 0;
  for (const sd of [-1, 1]) for (const depth of [C.half + 19.5, C.half + 48, C.half + 78]) {      // (three rows: on the water, behind, and a lane further back)
    rowNo = depth < C.half + 30 ? 0 : depth < C.half + 60 ? 1 : 2;
    let s = 20;
    while (s < C.path.len - 30) {
      const w = 6.5 + r() * 4, d = 12 + r() * 4, q = at(s + w / 2);
      const alongX = Math.abs(q.ux) > Math.abs(q.uz);           // the canal runs east–west here: the house's front runs along x
      const o = sd * (depth + d / 2), cx = q.x + q.nx * o, cz = q.z + q.nz * o;
      // the house faces the canal: +1 if the water is to its north
      const front = alongX ? (q.nz * sd > 0 ? 1 : -1) : 0;
      house(cx, cz, alongX, w, d, front);
      const gap = r() < 0.15;
      if (gap && rowNo > 0) { const g = at(s + w + 3.5), gx = g.x + g.nx * sd * (depth + 6), gz = g.z + g.nz * sd * (depth + 6); if (H.clearOf(gx - 1.5, gz - 1.5, gx + 1.5, gz + 1.5, 0)) { H.tree(gx, gz, { s: 0.9, color: '#5a9a4a' }); H.reserve([gx - 1.5, gz - 1.5, gx + 1.5, gz + 1.5]); } }      // (a tree in the gap)
      s += w + (gap ? 7 : 0.4);
    }
  }
  // lanes behind the rows: the second and third rows face a cobbled lane (they stood in a lawn with no way to their doors)
  for (const sd of [-1, 1]) for (const o of [C.half + 41.75, C.half + 71]) {
    let run = [];
    const flush = () => { if (run.length > 2) groundRibbon(B, run, 6, '#cbc2ae', 'cobble', 0.07); run = []; };
    for (let s = 8; s < C.path.len - 8; s += 4) {
      const [x, z] = off(s, sd * o);
      const ok = shapeDist(keep, x, z) < -3 && !Object.values(PLAN.roads).some(rd => pathDist(rd.path, x, z, 40).d < rd.width / 2 + 3) && H.clearOf(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0);
      if (ok) run.push([x, z]); else flush();
    }
    flush();
  }
  // beyond the back lane: gardens and a strip of park (clumps of trees, not an empty lawn)
  for (let i = 0, n = 0; i < 900 && n < 70; i++) {
    const s0 = 10 + r() * (C.path.len - 20), sd = r() < 0.5 ? -1 : 1, [cx, cz] = off(s0, sd * (C.half + 96 + r() * 60));
    if (shapeDist(keep, cx, cz) > -6) continue;
    for (let k = 0, m = 2 + Math.floor(r() * 4); k < m; k++) { const tx = cx + (r() - 0.5) * 14, tz = cz + (r() - 0.5) * 14; if (shapeDist(keep, tx, tz) < -4 && H.clearOf(tx - 2, tz - 2, tx + 2, tz + 2, 1)) { H.tree(tx, tz, { s: 0.9 + r() * 0.5, color: pick(r, ['#5a8a4a', '#4f7f45', '#6f9a55']) }); H.reserve([tx - 1.5, tz - 1.5, tx + 1.5, tz + 1.5]); } }
    n++;
  }
  // bollards, trees and lamps along the quays (their own reservation, above, used to rule every one of them out:
  // here only bridges, streets and what already stands there count)
  const nearBridge = (s) => crossings.some(c => Math.abs(c.s - s) < c.width / 2 + 7) || taken.some(t => Math.abs(t - s) < 7);
  const freeAt = (x, z, m) => !nearBridge(pathDist(C.path, x, z, 40).s) && !Object.values(PLAN.roads).some(rd => pathDist(rd.path, x, z, 40).d < rd.width / 2 + 4) && !W.boxes.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m && b.y1 > C.quayY + 0.3 && b.y0 < C.quayY + 4);
  for (let s = 12; s < C.path.len - 8; s += 14) for (const sd of [-1, 1]) {
    const [x, z] = off(s, sd * (C.half + 1.6));
    if (z > shoreZ(x) - 6) continue;
    if (!freeAt(x, z, 0.5)) continue;
    const y = terrainAt(x, z); K.cyl(x, y - 0.2, z, 0.28, 0.9, '#2a2a32', { outline: 0.03, seg: 8, r2: 0.34 }); W.boxes.push({ x0: x - 0.3, y0: y - 1, z0: z - 0.3, x1: x + 0.3, y1: y + 0.7, z1: z + 0.3, tag: 'bollard' });
    H.sound(x, y, z, 1.5, 'bollard');
    const k = Math.round(s / 14) % 3, [tx, tz] = off(s, sd * (C.half + 10));       // (between the walkers' line and the houses)
    if (k === 0) { if (freeAt(tx, tz, 2)) H.tree(tx, tz, { s: 0.85, color: '#5a8a4a', color2: '#6f9a55' }); }
    else if (k === 1 && freeAt(tx, tz, 0.6)) H.lamp(tx, tz, { h: 4.2, color: '#1f2a2a' });
  }
  // moored boats (still) along the south bank
  for (let s = 60; s < C.path.len - 60; s += 70 + r() * 50) {
    if (taken.some(t => Math.abs(t - s) < 18)) continue;
    const q = at(s), o = -(C.half - 2.6), cx = q.x + q.nx * o, cz = q.z + q.nz * o, yaw = Math.atan2(q.ux, q.uz);
    const c = pick(r, ['#2f5f6a', '#8a3a2a', '#3a4a6a', '#5a6a3a', '#d8cfc0']), by = C.waterY + 0.25;
    { const M0 = new THREE.Matrix4().makeRotationY(yaw).setPosition(cx, by, cz); canalBoat(Math.floor(s)).forEach(([g, m, col]) => B.add(g, M0.clone().multiply(m), col || c, 'plain', { outlineT: g.type === 'BoxGeometry' ? 0.02 : 0.03, edges: false })); }
    S.add(cx - q.ux * 6.9, C.waterY + 0.68, cz - q.uz * 6.4, cx + q.ux * 6.4, C.waterY + 0.68, cz + q.uz * 6.4, 1.15);
  }
  // people on the quays, a busker, pigeons
  H.walkers([line(C.half + 6, 20, C.path.len - 20, 12), line(-(C.half + 6), 20, C.path.len - 20, 12)], 40, 'canals');
  { const [bx, bz] = off(C.path.len * 0.25, C.half + 10); H.busker('accordion', bx, bz, Math.PI); }
  (W.pigeonSpots = W.pigeonSpots || []).push(off(C.path.len * 0.4, -(C.half + 30)).concat([8]), off(C.path.len * 0.15, C.half + 30).concat([8]));
}

// ============================================================
//  DOCKS — warehouses with sawtooth roofs, container stacks to jump,
//  a ship at the quay, cranes, the water tower (hidden spot)
// ============================================================
function buildDocks(H) {
  const { K, W, B, F, S } = H, r = U.rng(707);
  const R = PLAN.byKey.docks.rect, QZ = PLAN.docksQuayZ;
  H.patch([Math.max(R[0] - 4, 232 - XF.dx), R[1] - 6, R[2] + 20, QZ], '#8c877e', 'walk', 0.012);      // (from the siding east: west of it the paving ran under the canal quarter's houses and paths)
  // the quay's edge (its wall is built with the canal's: world.js): bollards
  for (let x = R[0] + 10; x < Math.min(R[2] + 10, PLAN_REAL.docksX[1] - XF.dx - 4); x += 18) { const y = terrainAt(x, QZ - 1.5) + 0.16, QE = QZ + 2.6; K.cyl(x, y - 0.2, QE, 0.35, 0.9, '#c4b23a', { outline: 0.03, seg: 8 }); W.boxes.push({ x0: x - 0.35, y0: y - 1, z0: QE - 0.35, x1: x + 0.35, y1: y + 0.7, z1: QE + 0.35, tag: 'bollard' }); H.sound(x, y, QE, 1.6, 'bollard'); }
  W.waters.push({ x0: R[0] - 20, z0: QZ + 3.7, x1: R[2] + 40, z1: QZ + 400, y: 0, deep: true, harbour: true });
  // warehouses
  const wcols = ['#a0522d', '#3a6a6a', '#8a4a3a', '#7a7a7a', '#5a6a4a', '#b8864a'];
  const sheds = [[480, 420, 600, 470], [640, 420, 780, 470], [830, 420, 1020, 470], [480, 520, 560, 640], [880, 520, 1020, 600], [480, 700, 560, 820]];
  for (const [x0, z0, x1, z1] of sheds) {
    if (!H.clearOf(x0, z0, x1, z1, 2)) continue;
    const col = pick(r, wcols), bb = H.bldg(x0, z0, x1, z1, 9 + r() * 4, col, { trim: '#3a3a3a', outline: 0.14, kind: 'shed' });
    // sawtooth roof: a row of ramps you can run up and drop off
    const n = Math.max(2, Math.round((x1 - x0) / 12)), step = (x1 - x0) / n;
    for (let k = 0; k < n; k++) K.ramp(x0 + k * step, z0, x0 + (k + 1) * step, z1, 'x', bb.top, bb.top + 3.2, '#c9c2b4', false, bb.top - 0.2, 'roof');
    H.reserve([x0, z0, x1, z1]);
  }
  // (the container yard is laid in real coordinates after the docks: see buildContainerTrail)
  const ccols = ['#c4523a', '#2f5f8a', '#e8b84a', '#3e8f86', '#8a5a9e', '#d97a3a', '#9a4a3a', '#4a7a3a'];      // (no white: white boxes read as toy blocks; a rare one is mixed in below)
  // a rail siding with freight wagons along the west side
  const rx = 590;
  // (it starts just inside the docks, and its rails lie along the ground: each was one straight pipe from end to end,
  // hanging in the air over every dip and running on past the paving)
  let tz0 = 500; while (tz0 < QZ - 60 && shapeDist(PLAN_REAL.byKey.docks.shape, rx + XF.dx, tz0 + XF.dz) > -5) tz0 += 2;
  const tz1 = QZ - 30, tp = []; for (let z = tz0; z < tz1; z += 4) tp.push(z); tp.push(tz1);
  groundRibbon(B, [[rx, tz0 - 1], [rx, tz1 + 1]], 3.2, '#6a6458', 'gravel', 0.08);
  for (const o of [-0.75, 0.75]) K.rail(tp.map(z => [rx + o, terrainAt(rx + o, z) + 0.24, z]), { color: '#8a8a92', posts: false, radius: 0.06, round: 0 });
  { const onRoad = (z) => Object.values(PLAN_REAL.roads).some(rd => pathDist(rd.path, rx + XF.dx, z + XF.dz, 40).d < rd.width / 2 + 3.5); B.noSolid++;
    for (let z = tz0 + 0.5; z < tz1; z += 1.25) if (!onRoad(z)) { const y = terrainAt(rx, z), pitch = Math.atan2(terrainAt(rx, z + 0.6) - terrainAt(rx, z - 0.6), 1.2); B.add(new THREE.BoxGeometry(2.3, 0.16, 0.34), new THREE.Matrix4().makeRotationX(-pitch).setPosition(rx, y + 0.12, z), '#4a3c30', 'plain', { outlineT: 0, edges: false }); }
    B.noSolid--; }
  for (const [z, d] of [[tz0 - 0.4, 1], [tz1 + 0.4, -1]]) { const y = terrainAt(rx, z); for (const o of [-0.75, 0.75]) K.box(rx + o - 0.14, y - 0.3, z - 0.14, rx + o + 0.14, y + 1.0, z + 0.14, '#3a3a42', 'plain', { outlineT: 0.03 }); K.box(rx - 1.15, y + 0.75, z - 0.18 + d * 0.1, rx + 1.15, y + 1.15, z + 0.18 + d * 0.1, '#c4302b', 'plain', { outlineT: 0.03 }); }      // (buffer stops)
  for (let z = 520; z < QZ - 60; z += 17) {
    if (r() < 0.3 || z < tz0 + 2) continue;
    { const rz = z + (XF.g ? XF.dz : 0), rxx = rx + (XF.g ? XF.dx : 0);      // (no wagon across a street)
      if (Object.values(PLAN_REAL.roads).some(rd => [rz, rz + 7.5, rz + 15].some(zz => pathDist(rd.path, rxx, zz, 40).d < rd.width / 2 + 5))) continue; }
    const y = terrainAt(rx, z), c = pick(r, ['#7a3a2a', '#3a4a5a', '#5a5a3a', '#8a6a3a']);
    K.box(rx - 1.5, y + 0.9, z, rx + 1.5, y + 4.2, z + 15, c, 'plain', { outlineT: 0.08 });         // a goods wagon: plank sides, a curved grey roof, wheels
    B.box(rx - 1.6, y + 4.2, z + 0.1, rx + 1.6, y + 4.5, z + 14.9, '#6a6a6a', 'plain', { outlineT: 0.04, edges: false });
    for (let k = 1; k < 10; k++) for (const sx of [-1.53, 1.5]) B.box(rx + sx, y + 1.0, z + k * 1.5 - 0.05, rx + sx + 0.03, y + 4.1, z + k * 1.5 + 0.05, '#2a2838', 'plain', { outlineT: 0, edges: false });
    for (const wz of [2, 4, 11, 13]) for (const sx of [-1.2, 1.2]) B.add(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 10), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(rx + sx, y + 0.5, z + wz), '#2a2838', 'plain', { outlineT: 0.02, edges: false });
    F.box(rx - 1.5, y + 0.9, z, rx + 1.5, y + 4.2, z + 15, c, 0.2);
  }
  H.line([[rx, tz0], [rx, QZ - 30]], 3);
  // a cargo ship at the quay, with a gangway up to its deck
  const sx0 = 640, sx1 = 900, sz0 = QZ + 6, sz1 = QZ + 30, sy = 8.5;
  // (its hull: a stern at the east end, under the bridge, and a bow at the west end that flares out over the water. It was a
  // plain box, cut off slantwise at both ends where the docks' outline ran through it)
  const shz = (sz0 + sz1) / 2, shw = (sz1 - sz0) / 2, BOW = 36, half = (x) => shw * Math.min(1, Math.pow(Math.max(0, x - sx0) / BOW, 0.62), 0.86 + 0.14 * Math.min(1, (sx1 - x) / 7));
  const shipXs = []; for (let k = 0; k <= 14; k++) shipXs.push(sx0 + BOW * Math.pow(k / 14, 1.7)); shipXs.push(sx0 + 120, sx1 - 60, sx1 - 7, sx1 - 3, sx1);
  const hullBand = (y0, y1, f0, f1, inn = 0) => { const P = [], n = shipXs.length, at = (i, sd, y, f) => { const x = shipXs[i], lean = (1 - f) * 9 * Math.pow(Math.max(0, 1 - (x - sx0) / BOW), 1.5); return [x + lean + (i === 0 ? inn : i === n - 1 ? -inn : 0), y, shz + sd * Math.max(0, half(x) * (0.9 + 0.1 * f) - inn)]; }, q = (A, Bq, C, D) => P.push(...A, ...Bq, ...C, ...A, ...C, ...D);
    for (let i = 0; i < n - 1; i++) for (const sd of [-1, 1]) { const a = at(i, sd, y0, f0), b = at(i + 1, sd, y0, f0), c = at(i + 1, sd, y1, f1), d = at(i, sd, y1, f1); if (sd > 0) q(a, b, c, d); else q(b, a, d, c); }
    q(at(n - 1, 1, y0, f0), at(n - 1, -1, y0, f0), at(n - 1, -1, y1, f1), at(n - 1, 1, y1, f1)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.userData.wedge = true; return g; };
  const lid = (y, inn = 0) => { const P = []; for (let i = 0; i < shipXs.length - 1; i++) { const x0 = shipXs[i], x1 = shipXs[i + 1], a = Math.max(0, half(x0) - inn), b = Math.max(0, half(x1) - inn); P.push(x0, y, shz - a, x0, y, shz + a, x1, y, shz + b, x0, y, shz - a, x1, y, shz + b, x1, y, shz - b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.userData.wedge = true; return g; };
  const NO = { outlineT: 0, edges: false }, I4 = new THREE.Matrix4();
  B.add(hullBand(-6, 1.1, 0, 0.45), I4, '#a83a2c', 'plain', NO); B.add(hullBand(1.1, 1.5, 0.45, 0.48), I4, '#f2efe6', 'plain', NO); B.add(hullBand(1.5, sy, 0.48, 1), I4, '#2f3f5a', 'plain', NO); B.add(lid(sy), I4, '#6a5f58', 'wood', NO);
  F.add(hullBand(-2, sy - 0.2, 0.2, 1, 0.35), I4, '#2f3f5a'); F.add(lid(sy - 0.2, 0.35), I4, '#6a5f58');
  { const cut = [sx0, ...Array.from({ length: 12 }, (_, k) => sx0 + (k + 1) * BOW / 12), sx1]; for (let k = 0; k < cut.length - 1; k++) { const h = half((cut[k] + cut[k + 1]) / 2 + (k === cut.length - 2 ? 60 : 0)); if (h > 0.4) W.boxes.push({ x0: cut[k], y0: -6, z0: shz - h, x1: cut[k + 1], y1: sy, z1: shz + h, tag: 'ship' }); } }
  K.box(sx1 - 40, sy, sz0 + 3, sx1 - 12, sy + 14, sz1 - 3, '#f2efe6', 'building', { roofColor: '#c9c2b4', outlineT: 0.12 });
  K.cyl(sx1 - 26, sy + 14, (sz0 + sz1) / 2, 2.2, 8, '#c4523a', { outline: 0.08, seg: 12 });
  for (let x = sx0 + 12; x < sx1 - 50; x += 14) { const c = pick(r, ccols), c2 = r() < 0.6 ? pick(r, ccols) : null; if (x < sx0 + BOW + 6) continue; K.box(x - 6, sy, sz0 + 3, x + 6, sy + 2.6, sz0 + 5.6, c, 'plain', { outlineT: 0.05 }); if (c2) K.box(x - 6, sy, sz1 - 5.6, x + 6, sy + 2.6, sz1 - 3, c2, 'plain', { outlineT: 0.05 }); }
  F.box(sx1 - 40, sy, sz0 + 3, sx1 - 12, sy + 14, sz1 - 3, '#f2efe6');
  const gx = 760, gy0 = terrainAt(gx, QZ - 6);
  S.add(gx, gy0, QZ - 8, gx, sy, sz0 + 2, 1.6);
  B.add(new THREE.BoxGeometry(3, 0.3, Math.hypot(sz0 + 10 - QZ, sy - gy0)), new THREE.Matrix4().makeRotationX(-Math.atan2(sy - gy0, sz0 + 10 - QZ)).setPosition(gx, (gy0 + sy) / 2 - 0.15, (QZ - 8 + sz0 + 2) / 2), '#c9c2b4', 'plain', { outlineT: 0.04, edges: false });
  { const edge = (sd, xs) => xs.map(x => [x, sy + 1.1, shz + sd * Math.max(0, half(x) - 0.5)]), bowXs = shipXs.filter(x => x > sx0 + 0.5 && x < sx0 + BOW + 0.1), o = { color: '#e9e4f5', postMax: 1.2 };
    K.rail([...edge(-1, [...bowXs, gx - 3]).reverse(), ...edge(1, [...bowXs, sx1 - 7.5]), [sx1 - 0.6, sy + 1.1, shz + half(sx1) - 0.4]], o); K.rail(edge(-1, [gx + 3, sx1 - 7.5]), o); }
  // and the container tops on deck
  for (let x = sx0 + 12; x < sx1 - 50; x += 14) if (x >= sx0 + BOW + 6) for (const z of [sz0 + 3.12, sz0 + 5.48]) K.rail([[x - 5.8, sy + 2.62, z], [x + 5.8, sy + 2.62, z]], { hidden: true, voice: 'pipe' });
  // harbour cranes along the quay (tall frames), the gantry over the yard
  for (const cx of [560, 960]) {
    const cy = terrainAt(cx, QZ - 8);
    for (const [ox, oz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) K.box(cx + ox - 0.5, cy, QZ - 8 + oz - 0.5, cx + ox + 0.5, cy + 22, QZ - 8 + oz + 0.5, '#e8b84a', 'plain', { outlineT: 0.06 });
    K.box(cx - 5, cy + 22, QZ - 16, cx + 5, cy + 26, QZ + 30, '#e8b84a', 'plain', { outlineT: 0.08 });
    K.box(cx - 3, cy + 26, QZ - 12, cx + 3, cy + 31, QZ - 4, '#c4523a', 'plain', { outlineT: 0.06 });
    for (const [ox, oz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) F.box(cx + ox - 0.5, cy, QZ - 8 + oz - 0.5, cx + ox + 0.5, cy + 22, QZ - 8 + oz + 0.5, '#e8b84a', 0.08);      // (its legs, not one solid block from the ground up)
    F.box(cx - 5, cy + 22, QZ - 16, cx + 5, cy + 26, QZ + 30, '#e8b84a', 0.3);
  }
  // the water tower: a tank on legs, a hum underneath
  const wt = PLAN.spots.find(s => s.key === 'watertower').at, wy = terrainAt(wt[0], wt[1]);
  for (const [ox, oz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { K.box(wt[0] + ox - 0.5, wy - 0.5, wt[1] + oz - 0.5, wt[0] + ox + 0.5, wy + 18, wt[1] + oz + 0.5, '#6a5a52', 'plain', { outlineT: 0.05 }); }
  K.rod(V3(wt[0] - 5, wy + 6, wt[1] - 5), V3(wt[0] + 5, wy + 12, wt[1] + 5), 0.18, '#6a5a52'); K.rod(V3(wt[0] + 5, wy + 6, wt[1] - 5), V3(wt[0] - 5, wy + 12, wt[1] + 5), 0.18, '#6a5a52');
  K.cyl(wt[0], wy + 18, wt[1], 7.5, 9, '#8a7a6a', { outline: 0.1, seg: 18, kind: 'wood' });
  B.add(new THREE.ConeGeometry(8, 3.5, 18), new THREE.Matrix4().makeTranslation(wt[0], wy + 28.7, wt[1]), '#5a4a42', 'roof', { outlineT: 0.08 });
  W.boxes.push({ x0: wt[0] - 7.5, y0: wy + 18, z0: wt[1] - 7.5, x1: wt[0] + 7.5, y1: wy + 27, z1: wt[1] + 7.5, tag: 'tank' });
  F.add(new THREE.CylinderGeometry(7.2, 7.2, 9, 12), new THREE.Matrix4().makeTranslation(wt[0], wy + 22.5, wt[1]), '#8a7a6a');
  H.reserve([wt[0] - 10, wt[1] - 10, wt[0] + 10, wt[1] + 10]);
  H.spot('watertower', wt[0], wt[1], 36, { inner: 17 });
  H.busker('accordion', sx0 + 122, sz1 - 6, Math.PI - 0.25, false, sy); H.busker('violin', sx0 + 118.6, sz1 - 6.4, Math.PI + 0.2, false, sy);
  // on the ship's deck: a shanty (one spot would be a circle, the ship is long: four along her)
  for (const x of [sx0 + 40, sx0 + 100, sx0 + 160, sx0 + 220]) { H.spot('ship', x, shz, 46, { inner: 31 }); W.spots[W.spots.length - 1].y = sy; }
  // sodium lamps
  for (let x = R[0] + 20; x < R[2]; x += 48) for (let z = R[1] + 40; z < QZ - 10; z += 72) if (H.clearOf(x - 0.5, z - 0.5, x + 0.5, z + 0.5, 1)) H.lamp(x, z, { h: 7, glow: '#ffb36a', color: '#3a3a3a', sound: 'lamp' });
  H.walkers([[[R[0] + 10, QZ - 10], [R[2] - 10, QZ - 10]], [[R[0] + 10, 600], [R[2] - 10, 600]], [[600, R[1] + 30], [600, QZ - 20]]], 18, 'docks');
}

// ============================================================
//  LAKESHORE — promenade under plane trees, the beach, the marina,
//  a long pier with a lighthouse at the end (hidden spot)
// ============================================================
function buildLakeshore(H) {
  const { K, W, B, F, S } = H, r = U.rng(808);
  const R = PLAN.byKey.lake.rect;
  // the promenade, following the shore
  const promAll = []; for (let x = R[0] + 4; x <= R[2] + 160; x += 24) promAll.push([x, shoreZ(x) - 34]);
  const prom = promAll.filter(p => p[0] >= LIDO.x1 - 24);      // (it ends at the lido: west of it the walk led under the deck to a stub by the map's edge)
  groundRibbon(B, prom, 10, '#d8cbb0', 'walk', 0.08); H.line(prom, 5);
  for (let i = 0; i < prom.length; i++) {
    const [x, z] = prom[i];
    if (i % 2 === 0 && H.clearOf(x - 1, z - 12, x + 1, z - 8, 0)) H.tree(x, z - 10, { s: 1.25, h: 4.5, color: '#5f8f45', color2: '#6f9a50', squash: 0.75 });
    if (i % 2 === 1) { if (H.clearOf(x - 2, z + 5, x + 2, z + 6, 0)) H.bench(x, z + 5.6, true, { view: true }); }
    if (i % 3 === 0 && H.clearOf(x - 0.3, z - 6.3, x + 0.3, z - 5.7, 0)) H.lamp(x + 6, z - 6, { style: 'globe', h: 4, color: '#1f2a3a' });
  }
  H.walkers([prom], 50, 'lake');
  { const bp = promAll[20][0] < LIDO.x1 + 20 ? prom[Math.min(3, prom.length - 1)] : promAll[20]; H.busker('pan', bp[0] + 7, bp[1] - 5, 0); }      // (its old place is under the lido now)
  // the pier and the lighthouse
  const px = -360, pz0 = shoreZ(px) - 12, pz1 = Math.round(shoreZ(px) + 110), py = 2.7;      // (a pier of about 120 m)
  S.add(px, terrainAt(px, pz0) + 0.05, pz0, px, py, pz0 + 14, 2.6);
  S.add(px, py, pz0 + 14, px, py, pz1 - 8, 2.6);
  for (let z = pz0; z < pz1 - 8; z += 4) {
    const y = z < pz0 + 14 ? U.lerp(terrainAt(px, pz0) + 0.05, py, (z - pz0) / 14) : py;
    B.add(new THREE.BoxGeometry(5.4, 0.3, 4.05), new THREE.Matrix4().makeRotationX(z < pz0 + 14 ? -Math.atan2(py - terrainAt(px, pz0), 14) : 0).setPosition(px, y - 0.15, z + 2), '#9a7a58', 'wood', { outlineT: 0.03, edges: false });
    if (z % 12 === 0) for (const sd of [-1, 1]) K.cyl(px + sd * 2.5, -4, z, 0.22, y + 4, '#5a4430', { outline: 0.02, seg: 6 });
    if (z % 8 === 0) H.sound(px, y, z, 2.4, 'plank');
  }
  for (const sd of [-1, 1]) K.rail([[px + sd * 2.5, py + 1, pz0 + 16], [px + sd * 2.5, py + 1, pz1 - 10]], { color: '#e9e4f5', postColor: '#5a4430', postMax: 1.2 });
  F.box(px - 2.6, py - 0.6, pz0, px + 2.6, py, pz1, '#9a7a58', 0);
  // the platform and lighthouse
  S.add(px - 8, py, pz1, px + 8, py, pz1, 8);
  K.box(px - 8, -4, pz1 - 8, px + 8, py - 0.02, pz1 + 8, '#a89a84', 'paving', { outlineT: 0.08 });
  W.boxes.pop();      // the platform is a slab, not a wall
  const lx = px, lz = pz1 + 2;
  for (let k = 0; k < 6; k++) K.cyl(lx, py + k * 3, lz, 3.4 - k * 0.2, 3, k % 2 ? '#c4523a' : '#f2efe6', { outline: 0.08, seg: 16, r2: 3.6 - k * 0.2 });
  W.boxes.push({ x0: lx - 3.2, y0: py, z0: lz - 3.2, x1: lx + 3.2, y1: py + 18, z1: lz + 3.2, tag: 'lighthouse' });
  B.box(lx - 2.2, py + 18, lz - 2.2, lx + 2.2, py + 21, lz + 2.2, '#ffe9b0', 'lamp', { outlineT: 0.05 });
  B.add(new THREE.ConeGeometry(3, 3, 12), new THREE.Matrix4().makeTranslation(lx, py + 22.5, lz), '#2a2a32', 'plain', { outlineT: 0.06 });
  for (let k = 0; k < 6; k++) F.add(new THREE.CylinderGeometry(3.3 - k * 0.2, 3.5 - k * 0.2, 3, 14), new THREE.Matrix4().makeTranslation(lx, py + k * 3 + 1.5, lz), k % 2 ? '#c4523a' : '#f2efe6');      // (inside the near one, banded like it: a plain one stood round it and hid the red)
  // the beam: brightest at the lamp, gone long before its end, soft at its sides (it was a plain cone with a hard rim)
  const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uO: { value: 0 }, uMist: Paint.X.uMist },
    vertexShader: 'varying float vT; varying vec3 vN, vV; void main(){ vT = uv.y; vN = normalMatrix*normal; vec4 p = modelViewMatrix*vec4(position,1.); vV = p.xyz; gl_Position = projectionMatrix*p; }',
    fragmentShader: 'varying float vT; varying vec3 vN, vV; uniform float uO, uMist; void main(){ float e = abs(dot(normalize(vN),normalize(vV))), k = pow(max(vT,0.),2.2)*smoothstep(0.,.12,vT)*smoothstep(.0,.9,clamp(e,0.,1.))*smoothstep(1.,14.,length(vV)); gl_FragColor = vec4(vec3(1.,.93,.72), k*uO*exp(-uMist*.35*length(vV))); }' });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 15, 210, 28, 6, true), bm); bm.opacity = 0; beam.onBeforeRender = () => { bm.uniforms.uO.value = bm.opacity * 1.9; };
  beam.rotation.z = Math.PI / 2; beam.position.x = 105; const piv = new THREE.Group(); piv.position.set(lx, py + 19.5, lz); piv.add(beam); W.group.add(piv);
  W.lighthouse = { piv, beam, half: 105 };
  H.bench(px + 4, pz1 + 6, true, { y: py, view: true });
  H.spot('lighthouse', lx, pz1, 38, { inner: 18 }); W.spots[W.spots.length - 1].y = py;
  // the marina: pontoons, sailboats with ringing rigging
  // (the pontoon starts at the real waterline: the shore moved, and it lay 17 m up the beach)
  const wlz = (x) => { let a = shoreZ(x) - 10, b = shoreZ(x) + 60; if (terrainAt(x, b) > 0) return shoreZ(x) + 6; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (terrainAt(x, m) > 0) a = m; else b = m; } return a; };
  const mx0 = -200, mx1 = 150, mz = Math.max(wlz(mx0), wlz(0), wlz(mx1)) - 1;
  S.add(mx0, 0.7, mz + 4, mx1, 0.7, mz + 4, 1.6);
  const rz0 = shoreZ(0) - 10, ry0 = terrainAt(0, rz0) + 0.05;
  S.add(0, ry0, rz0, 0, 0.7, mz + 2.5, 1.5);
  B.add(new THREE.BoxGeometry(3, 0.3, Math.hypot(mz + 2.5 - rz0, ry0 - 0.7)), new THREE.Matrix4().makeRotationX(Math.atan2(ry0 - 0.7, mz + 2.5 - rz0)).setPosition(0, (ry0 + 0.7) / 2 - 0.15, (rz0 + mz + 2.5) / 2), '#9a7a58', 'wood', { outlineT: 0.03, edges: false });
  B.box(mx0, 0.3, mz + 2.4, mx1, 0.7, mz + 5.6, '#9a7a58', 'wood', { outlineT: 0.03, edges: false });
  for (let x = mx0 + 20; x < mx1; x += 40) {
    S.add(x, 0.7, mz + 5, x, 0.7, mz + 60, 1.2); B.box(x - 1.2, 0.3, mz + 5, x + 1.2, 0.7, mz + 60, '#9a7a58', 'wood', { outlineT: 0.03, edges: false });
    for (const sd of [-1, 1]) for (let z = mz + 14; z < mz + 58; z += 13) {
      const bx = x + sd * 5, hull = pick(r, ['#f2efe6', '#f2efe6', '#2f5f8a', '#c4523a']), bow = z - 4.5;      // (bows towards the shore: moored stern-out)
      if (Math.max(terrainAt(bx, z - 4.5), terrainAt(bx, z), terrainAt(bx, z + 4.5)) > -0.4) continue;      // (not on the beach: the shore moved)
      // a real hull: pointed bow, a little cabin, a mast of 7.5 m (10 m masts in rows read as a grey comb), a boom with the sail furled on it
      B.add(boatHull(3, 9, 0.9), new THREE.Matrix4().makeTranslation(bx, 0.65, z), hull, 'plain', { outlineT: 0.04, edges: false });
      B.solidBox(bx, 0.6, z, 2.7, 1.6, 8.4, 0, true);      // (the hull's a custom shape: its collider)
      B.box(bx - 1.32, 0.6, z - 1.5, bx + 1.32, 0.7, z + 4.3, '#c9b48e', 'wood', { outlineT: 0, edges: false });      // the deck
      B.box(bx - 0.9, 0.65, z - 0.4, bx + 0.9, 1.35, z + 1.9, '#f6f1e7', 'plain', { outlineT: 0.03, edges: false });      // the cabin
      B.box(bx - 0.92, 0.95, z - 0.2, bx + 0.92, 1.15, z + 1.7, '#2a3a4a', 'plain', { outlineT: 0, edges: false });      // its windows
      K.cyl(bx, 0.6, z - 1, 0.08, 7.5, '#d9d4c8', { outline: 0.02, seg: 6 });
      B.box(bx - 0.06, 1.85, z - 1, bx + 0.06, 1.97, z + 3.6, '#d9d4c8', 'plain', { outlineT: 0, edges: false });      // the boom
      B.box(bx - 0.22, 1.95, z - 0.9, bx + 0.22, 2.4, z + 3.3, pick(r, ['#2f5f8a', '#c4523a', '#3e8f86', '#e8c84a']), 'plain', { outlineT: 0.02, edges: false });      // the furled sail
      K.rod(V3(bx, 8.05, z - 1), V3(bx, 0.75, bow + 0.3), 0.025, '#9aa0b4', 0);      // forestay
      H.sound(bx, 1, z, 4, 'rigging');
    }
  }
  // beach umbrellas and a kiosk
  for (let i = 0; i < 26; i++) { const x = R[0] + 60 + r() * (R[2] - R[0] - 120), z = shoreZ(x) - 12 - r() * 14; if (x > mx0 - 20 && x < mx1 + 20) continue; if (Math.abs(x - px) < 10 || !H.clearOf(x - 1, z - 1, x + 1, z + 1, 0)) continue; const y = terrainAt(x, z); K.cyl(x, y - 0.2, z, 0.05, 2.4, '#d9d4c8', { outline: 0, seg: 4 }); B.add(new THREE.ConeGeometry(1.7, 0.7, 10), new THREE.Matrix4().makeTranslation(x, y + 2.4, z), pick(r, ['#e4572e', '#f2efe6', '#2f8f9d', '#e8c84a']), 'plain', { outlineT: 0.04, edges: false }); }
  const kx = -760, kz = shoreZ(-760) - 52; const kb = H.bldg(kx - 6, kz - 4, kx + 6, kz + 4, 3.5, '#2f8f9d', { trim: '#f2efe6', kind: 'house' }); H.roof(kx - 7, kz - 5, kx + 7, kz + 5, kb.top, 1.4, '#e4572e');
  // the lawn behind the promenade: big trees, paths
  for (let i = 0; i < 140; i++) { const x = R[0] + 20 + r() * (R[2] - R[0] - 40), z = R[1] + 10 + r() * (shoreZ(x) - 70 - R[1]); if (H.clearOf(x - 2, z - 2, x + 2, z + 2, 1.5)) { H.tree(x, z, { s: 1.1 + r() * 0.6, h: 4.2, color: pick(r, ['#5f8f45', '#4f7f42', '#6f9a50']), color2: '#7aa055' }); H.reserve([x - 2, z - 2, x + 2, z + 2]); } }
  (W.pigeonSpots = W.pigeonSpots || []).push([px, pz0 - 20, 10], [0, mz - 30, 8]);
}

// ============================================================
//  THE LIDO — a lake bath on a deck where the promenade ends: a 50 m pool, a row of changing cabins,
//  sunshades, an entrance pavilion, and a diving tower over the lake. It has its own record (surf).
// ============================================================
const LIDO = { x0: -622, z0: 526, x1: -486, z1: 606, y: 3.2, pool: [-604, 548, -544, 578], waterY: 2.75 };
function buildLido(H) {
  const L = LIDO;
  { let m = -1e9; for (let x = L.x0; x <= L.x1; x += 4) m = Math.max(m, terrainAt(x, L.z0), terrainAt(x, L.z0 + 6)); L.y = Math.round((m + 0.3) * 10) / 10; L.waterY = L.y - 0.45; }   // the deck just clears the ground at its back
  const { K, W, B, S } = H, r = U.rng(4242), y = L.y, [px0, pz0, px1, pz1] = L.pool;
  // the beach's people (laid out before the lido) that would now be under its deck: gone
  for (const n of W.npcs) if (n.kind !== 'walk' && n.pts) n.pts = n.pts.filter(q => !(q[0] > L.x0 - 1 && q[0] < L.x1 + 17 && q[1] > L.z0 - 1 && q[1] < L.z1 + 1));
  for (const n of W.npcs) if (n.kind === 'group' && n.x > L.x0 - 3 && n.x < L.x1 + 17 && n.z > L.z0 - 3 && n.z < L.z1 + 3) n.n = 0;
  const lo = (x0, z0, x1, z1) => Math.min(terrainAt(x0, z0), terrainAt(x1, z0), terrainAt(x0, z1), terrainAt(x1, z1), -0.5) - 1.5;
  const deck = '#cfc4ae', tile = '#7fd3e3', edge = '#f7f2e6';
  // the deck: four slabs round the pool (the lake end stands on piles over the water)
  const slab = (x0, z0, x1, z1) => K.box(x0, lo(x0, z0, x1, z1), z0, x1, y, z1, deck, 'tiles', { outlineT: 0.05 });
  slab(L.x0, L.z0, L.x1, pz0); slab(L.x0, pz1, L.x1, L.z1 - 10); slab(L.x0, pz0, px0, pz1); slab(px1, pz0, L.x1, pz1);
  K.box(L.x0, y - 0.6, L.z1 - 10, L.x1, y, L.z1, '#c9b48e', 'wood', { outlineT: 0.04 });          // the boards over the lake
  for (let x = L.x0 + 2; x < L.x1; x += 8) for (const z of [L.z1 - 8, L.z1 - 1]) K.cyl(x, -2.5, z, 0.35, y - 0.6 + 2.5, '#6a5440', { outline: 0.02, seg: 6 });
  // the pool: tiled floor and walls, a white coping, the water
  K.box(px0, lo(px0, pz0, px1, pz1), pz0, px1, L.waterY - 0.5, pz1, tile, 'tiles', { outlineT: 0 });        // (shallow: you skate through it in a spray)
  for (const [a, b, c, d] of [[px0, pz0 - 0.5, px1, pz0], [px0, pz1, px1, pz1 + 0.5], [px0 - 0.5, pz0, px0, pz1], [px1, pz0, px1 + 0.5, pz1]]) B.box(a, L.waterY - 0.5, b, c, y + 0.12, d, edge, 'plain', { outlineT: 0.03 });
  { const wm = new THREE.Mesh(new THREE.PlaneGeometry(px1 - px0, pz1 - pz0), new THREE.MeshBasicMaterial({ color: 0x5fd0ea, map: W.mats.waterTex, transparent: true, opacity: 0.78, depthWrite: false })); if (Paint.on) Paint.water(wm.material);
    wm.rotation.x = -Math.PI / 2; wm.position.set((px0 + px1) / 2, L.waterY, (pz0 + pz1) / 2); wm.renderOrder = 4; W.group.add(wm);
    const uv = wm.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 4); uv.needsUpdate = true; }
  W.waters.push({ x0: px0, z0: pz0, x1: px1, z1: pz1, y: L.waterY, pool: true });
  // lanes: ropes of red and white floats, dark lines on the floor
  // (you can grind them, end to end: the last metres of each rise to a hook on the coping)
  for (let k = 1; k < 6; k++) {
    const z = pz0 + k * (pz1 - pz0) / 6, top = L.waterY + 0.14, flat = { outlineT: 0, edges: false }, disc = new THREE.CylinderGeometry(0.17, 0.17, 0.26, 10).rotateZ(Math.PI / 2);
    for (let x = px0 + 2.4; x < px1 - 2.3; x += 0.42) { const end = Math.min(x - px0, px1 - x); B.add(disc, new THREE.Matrix4().makeTranslation(x, L.waterY, z), end < 7 ? '#e4572e' : Math.floor((x - px0) / 2.52) % 2 ? '#ffffff' : k === 3 ? '#f2c14e' : '#2f8f9d', 'plain', flat); }
    for (const [e, s] of [[px0, 1], [px1, -1]]) {
      const a = [e - s * 0.1, y + 0.16], b = [e + s * 2.3, L.waterY + 0.02], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      B.add(new THREE.CylinderGeometry(0.035, 0.035, l, 6), new THREE.Matrix4().makeRotationZ(Math.PI / 2 + Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z), '#f2efe6', 'plain', flat);
      B.box(e - s * 0.1 - 0.09, y + 0.1, z - 0.09, e - s * 0.1 + 0.09, y + 0.24, z + 0.09, '#8fa0ac', 'plain', { outlineT: 0.02, edges: false });
    }
    K.rail([[px0 - 0.1, y + 0.26, z], [px0 + 2.3, top, z], [px1 - 2.3, top, z], [px1 + 0.1, y + 0.26, z]], { hidden: true, voice: 'float', endBoost: 1.5 });
  }
  for (let k = 0; k < 6; k++) { const z = pz0 + (k + 0.5) * (pz1 - pz0) / 6; B.box(px0 + 2, L.waterY - 0.49, z - 0.25, px1 - 2, L.waterY - 0.46, z + 0.25, '#2f5f8a', 'plain', { outlineT: 0, edges: false }); }
  // starting blocks at the west end, a ladder at each corner
  for (let k = 0; k < 6; k++) { const z = pz0 + (k + 0.5) * (pz1 - pz0) / 6; K.box(px0 - 1.6, y, z - 0.45, px0 - 0.6, y + 0.75, z + 0.45, k % 2 ? '#2f8f9d' : '#f2efe6', 'plain', { outlineT: 0.04 }); }
  for (const [x, z] of [[px1 - 2, pz0], [px1 - 2, pz1]]) K.rail([[x, y + 0.9, z], [x + 1.2, y + 0.9, z]], { color: '#c9d2dc', postMax: 1.2, round: 0 });
  // changing cabins along the back: little huts, roofs in a row you can ride along
  const cols = ['#f2efe6', '#7fd3e3', '#e4572e', '#f2efe6', '#f2c14e', '#7fd3e3'];
  for (let x = L.x0 + 3, k = 0; x < px1 + 6; x += 3.4, k++) {
    const z0 = L.z0 + 3, z1 = L.z0 + 8;
    K.box(x, y, z0, x + 3.2, y + 2.7, z1, cols[k % cols.length], 'plain', { outlineT: 0.05 });
    B.box(x + 0.8, y, z1, x + 2.4, y + 2.1, z1 + 0.05, '#3a3550', 'plain', { outlineT: 0, edges: false });          // the door
  }
  K.box(L.x0 + 2.6, y + 2.7, L.z0 + 2.4, px1 + 6.4, y + 2.95, L.z0 + 8.8, '#ffffff', 'plain', { outlineT: 0.05 });       // one long roof slab
  // the entrance pavilion, where the promenade ends: a round-cornered box under a thin cantilevered roof
  { const ex0 = L.x1 - 22, ex1 = L.x1 - 4, ez0 = L.z0 + 2, ez1 = L.z0 + 12;
    K.box(ex0, y, ez0, ex1, y + 3.4, ez1, '#f2c14e', 'plain', { outlineT: 0.05 });
    for (let x = ex0 + 2; x < ex1 - 1; x += 4) B.box(x, y + 0.9, ez1, x + 2.4, y + 2.6, ez1 + 0.05, '#3a3550', 'plain', { outlineT: 0, edges: false });      // the ticket windows
    K.box(ex0 - 2, y + 3.4, ez0 - 2, ex1 + 4, y + 3.7, ez1 + 3, '#2f8f9d', 'plain', { outlineT: 0.06 });
    for (let k = 0; k < 8; k++) B.box(ex0 - 2 + k * 3, y + 3.7, ez1 + 2.95, ex0 - 2 + k * 3 + 1.5, y + 4.2, ez1 + 3.1, k % 2 ? '#e4572e' : '#ffffff', 'plain', { outlineT: 0, edges: false });
    for (const x of [ex1 + 3, ex0 - 1]) K.cyl(x, y, ez1 + 2, 0.2, 3.4, '#3a3550', { outline: 0.02, seg: 8 });
    // a ramp up from the end of the promenade to the deck
    const gx = L.x1 + 2, gz = (ez0 + ez1) / 2, gy = terrainAt(L.x1 + 16, gz);
    S.add(L.x1 + 16, gy, gz, L.x1, y, gz, 4.5);
    B.add(new THREE.BoxGeometry(16.5, 0.4, 9), new THREE.Matrix4().makeRotationZ(Math.atan2(y - gy, 16)).setPosition(L.x1 + 8, (gy + y) / 2 - 0.2, gz), deck, 'tiles', { outlineT: 0.04, edges: false });
    H.patch([L.x1 + 14, gz - 4.5, L.x1 + 24, gz + 4.5], '#c8c1b4', 'walk', 0.06);      // (on to the turning circle at the end of the promenade)
    void gx; }
  // sunshades and deckchairs on the east deck, by the lake
  const shade = ['#e4572e', '#f2c14e', '#2f8f9d', '#ffffff', '#d9779a'];
  for (let i = 0; i < 14; i++) {
    const x = px1 + 5 + (i % 4) * 8 + r() * 2, z = pz0 + 2 + Math.floor(i / 4) * 9 + r() * 2;
    if (x > L.x1 - 4 || z > L.z1 - 12) continue;
    K.cyl(x, y, z, 0.06, 2.4, '#3a3550', { outline: 0, seg: 5 });
    B.add(new THREE.ConeGeometry(1.7, 0.7, 8), new THREE.Matrix4().makeTranslation(x, y + 2.55, z), shade[i % shade.length], 'plain', { outlineT: 0.04 });
    for (const sd of [-1, 1]) K.box(x + sd * 1.2 - 0.4, y, z + 0.4, x + sd * 1.2 + 0.4, y + 0.35, z + 2.2, '#f2efe6', 'plain', { outlineT: 0.03 });
  }
  // the west deck: planters with trees, a kiosk with a striped awning
  for (const [x, z] of [[L.x0 + 6, pz0 + 4], [L.x0 + 6, pz1 - 4], [L.x0 + 6, L.z1 - 16]]) { K.box(x - 1.6, y, z - 1.6, x + 1.6, y + 0.8, z + 1.6, '#b8743a', 'wood', { outlineT: 0.04 }); H.tree(x, z, { y: y + 0.8, s: 0.7, h: 3, color: '#6fbf6a', far: false }); }
  { const kx = L.x0 + 4, kz = (pz1 + L.z1 - 10) / 2 + 2; K.box(kx, y, kz - 3, kx + 5, y + 2.8, kz + 3, '#f7f2e6', 'plain', { outlineT: 0.05 });
    for (let k = 0; k < 4; k++) B.box(kx + 5, y + 2.4 - 0.02 * k, kz - 3 + k * 1.5, kx + 6.4, y + 2.5, kz - 1.5 + k * 1.5, k % 2 ? '#ffffff' : '#e4572e', 'plain', { outlineT: 0.02, edges: false }); }
  // a lifeguard's high chair by the pool
  K.box(px1 - 6, y, pz1 + 1.2, px1 - 4.8, y + 2.4, pz1 + 2.4, '#ffffff', 'plain', { outlineT: 0.04 });
  W.npcs.push({ kind: 'stand', pts: [[px1 - 5.4, pz1 + 1.8, Math.PI, y + 2.4]], style: 'lake' });
  // people: swimmers' friends on the deck, a few sunbathers
  for (let i = 0; i < 8; i++) { const x = U.lerp(px0, px1, r()), z = r() < 0.5 ? pz0 - 3 : pz1 + 5; W.npcs.push({ kind: 'stand', pts: [[x, z, r() * 6, y]], style: 'lake' }); }
  // the diving tower over the lake: 3, 5 and 10 m boards, stairs up the back
  { const tx = L.x1 - 14, tz = L.z1 - 4, c = '#e8e2d4';
    K.box(tx - 1.5, -2.5, tz - 1.5, tx + 1.5, y + 10, tz + 1.5, c, 'plain', { outlineT: 0.06 });
    for (const [h, len, w] of [[3, 5, 1.6], [5, 6, 1.6], [10, 7, 2.2]]) {
      const side = h === 5 ? -1 : 1;
      K.box(tx - w / 2 + side * (h === 5 ? 2.25 : 0), y + h - 0.25, tz, tx + w / 2 + side * (h === 5 ? 2.25 : 0), y + h, tz + len, h === 10 ? '#2f8f9d' : '#ffffff', 'plain', { outlineT: 0.05 });
      K.rail([[tx - w / 2 + 0.08 + side * (h === 5 ? 2.25 : 0), y + h + 1, tz], [tx - w / 2 + 0.08 + side * (h === 5 ? 2.25 : 0), y + h + 1, tz + len * 0.6]], { color: '#c9d2dc', postMax: 1.2, round: 0 });
    }
    // stairs: up the back in flights, a landing at each board (you went up them on thin air: only their rails were drawn)
    B.noSolid++; for (const [xa, ya, xb, yb, zz] of [[tx - 8, y, tx - 1.6, y + 5, tz - 6], [tx + 1.6, y + 5, tx + 8, y + 10, tz - 4]]) { const n = 16; for (let k = 0; k < n; k++) B.box(U.lerp(xa, xb, k / n), U.lerp(ya, yb, (k + 0.45) / n) - 0.1, zz - 1.15, U.lerp(xa, xb, (k + 1) / n) + 0.04, U.lerp(ya, yb, (k + 0.45) / n), zz + 1.15, '#ffffff', 'plain', { outlineT: 0, edges: false });
      for (const s of [-1.15, 1.15]) B.add(new THREE.BoxGeometry(Math.hypot(xb - xa, yb - ya), 0.34, 0.12), new THREE.Matrix4().makeRotationZ(Math.atan2(yb - ya, xb - xa)).setPosition((xa + xb) / 2, (ya + yb) / 2 - 0.16, zz + s), '#c9d2dc', 'plain', { outlineT: 0, edges: false }); }
    B.noSolid--;
    for (const [px, pz, top] of [[tx - 1.4, tz - 7, 4.75], [tx + 9, tz - 4, 9.75], [tx + 9, tz - 0.4, 9.75]]) K.cyl(px, y, pz, 0.16, top, c, { outline: 0, seg: 10 });
    S.add(tx - 8, y, tz - 6, tx - 1.6, y + 5, tz - 6, 1.2);
    K.box(tx - 1.6, y + 4.75, tz - 7.2, tx + 1.6, y + 5, tz - 1.5, '#ffffff', 'plain', { outlineT: 0.04 });
    S.add(tx + 1.6, y + 5, tz - 4, tx + 8, y + 10, tz - 4, 1.2);
    K.box(tx + 8, y + 9.75, tz - 5.2, tx + 10, y + 10, tz - 2.8, '#ffffff', 'plain', { outlineT: 0.04 });
    K.box(tx + 1.5, y + 9.75, tz - 2.8, tx + 10, y + 10, tz + 0.4, '#ffffff', 'plain', { outlineT: 0.04 });
    for (const [a, b] of [[[tx - 8, y + 1, tz - 7.1], [tx - 1.6, y + 6, tz - 7.1]], [[tx + 1.6, y + 6, tz - 2.9], [tx + 8, y + 11, tz - 2.9]]]) K.rail([a, b], { color: '#c9d2dc', postMax: 1.1, round: 0 });
  }
  // railings along the lake edge (a long grind), lamps and flags
  K.rail([[L.x0 + 1, y + 1, L.z1 - 0.5], [L.x1 - 20, y + 1, L.z1 - 0.5]], { color: '#e9e4f5', postColor: '#3a3550', postMax: 1.1, round: 2 });
  for (let x = L.x0 + 6; x < L.x1 - 4; x += 14) H.lamp(x, L.z0 + 13, { y, style: 'globe', h: 3.6, color: '#2f5f8a' });
  for (let x = L.x0 + 10; x < L.x1 - 20; x += 18) { K.cyl(x, y, L.z1 - 9, 0.07, 6, '#ffffff', { outline: 0, seg: 5 }); B.box(x + 0.07, y + 4.8, L.z1 - 9.02, x + 1.7, y + 5.8, L.z1 - 8.98, shade[(x | 0) % 5 < 0 ? 0 : Math.abs(x | 0) % 5], 'plain', { outlineT: 0, edges: false }); }
  W.lido = { x: (L.x0 + L.x1) / 2, z: (L.z0 + L.z1) / 2 };
}

// ============================================================
//  THE STACKS — container trails in the docks yard (real coordinates). Not a grid: each trail is one line of
//  stacks, end to end with short gaps, rising and falling (1 to 4 high), turning at wide pads (two containers side
//  by side). Grinds only along the trail (no parallel rows next to it to pull a jump sideways). A ramp at each start,
//  a gantry crane over the east trail with its beam as a high grind.
// ============================================================
function buildContainerTrail(H) {
  const { K, W, B, F } = H, r = U.rng(9191), L = 12.2, Wd = 2.5, Hc = 2.6;
  const ccols = ['#c4523a', '#2f5f8a', '#e8b84a', '#3e8f86', '#8a5a9e', '#d97a3a', '#9a4a3a', '#4a7a3a'];      // (no white: white boxes read as toy blocks; a rare one is mixed in below)
  // (the docks' own reservations include warehouses that were trimmed away: the trails check what's really there)
  const placed = [];
  const free = (x0, z0, x1, z1, m = 0) => {
    if (placed.some(p => x1 + m > p[0] && x0 - m < p[2] && z1 + m > p[1] && z0 - m < p[3])) return false;
    if (x0 < 246 || x1 > 638 || z0 < 268 || z1 > PLAN.docksQuayZ - 6) return false;
    if (x0 < 282 && W.boxes.some(b => !b.dyn && b.y1 - b.y0 > 3 && x1 + 5 > b.x0 && x0 - 5 < b.x1 && z1 + 5 > b.z0 && z0 - 5 < b.z1)) return false;      // (the yard reaches west to the canal quarter's last houses now: it was an empty paved field)
    if (Math.hypot(Math.max(x0 - 262, 0, 262 - x1), Math.max(z0 - 322, 0, 322 - z1)) < 12) return false;     // the water tower
    for (const rd of Object.values(PLAN.roads)) for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) if (pathDist(rd.path, x, z, 40).d < rd.width / 2 + 6) return false;
    return true;
  };
  const stack = (x0, z0, x1, z1, h, along) => {     // along: 'x' or 'z' (the long side)
    const y = Math.min(terrainAt(x0, z0), terrainAt(x1, z1), terrainAt(x0, z1), terrainAt(x1, z0));
    for (let k = 0; k < h; k++) {
      const hsh = Math.abs(Math.sin(x0 * 12.9898 + z0 * 78.233 + k * 37.719) * 43758.5453) % 1;      // (a per-box hash: the yard's random sequence stays as it was)
      const c = hsh < 0.06 ? '#e8e4da' : pick(r, ccols), dk = '#' + new THREE.Color(c).multiplyScalar(0.78).getHexString(), dk2 = '#' + new THREE.Color(c).multiplyScalar(0.55).getHexString();
      const ya = y + k * Hc, yb = y + (k + 1) * Hc;
      K.box(x0, ya - (k ? 0 : 0.4), z0, x1, yb, z1, c, 'plain', { outlineT: 0.05, edges: k === h - 1 });
      // ribs on the long sides (corrugation reads from afar)
      if (along === 'x') for (let x = x0 + 1; x < x1 - 0.5; x += 1.5) for (const z of [z0 - 0.06, z1 - 0.02]) B.box(x, ya + 0.15, z, x + 0.35, yb - 0.15, z + 0.08, dk, 'plain', { outlineT: 0, edges: false, solid: false });
      else for (let z = z0 + 1; z < z1 - 0.5; z += 1.5) for (const x of [x0 - 0.06, x1 - 0.02]) B.box(x, ya + 0.15, z, x + 0.08, yb - 0.15, z + 0.35, dk, 'plain', { outlineT: 0, edges: false, solid: false });
      // the doors on one end: two leaves (a dark seam down the middle), four locking bars, a frame; the other end ribbed
      const dEnd = hsh * 7 % 1 < 0.5 ? 0 : 1, w2 = along === 'x' ? z1 - z0 : x1 - x0;
      for (const e of [0, 1]) {
        const at = (u0, u1, yy0, yy1, t) => along === 'x' ? B.box(e ? x1 - 0.02 : x0 - t, yy0, z0 + u0, e ? x1 + t : x0 + 0.02, yy1, z0 + u1, t > 0.1 ? dk2 : dk, 'plain', { outlineT: 0, edges: false, solid: false }) : B.box(x0 + u0, yy0, e ? z1 - 0.02 : z0 - t, x0 + u1, yy1, e ? z1 + t : z0 + 0.02, t > 0.1 ? dk2 : dk, 'plain', { outlineT: 0, edges: false, solid: false });
        if (e === dEnd) {
          at(0.12, w2 - 0.12, ya + 0.12, ya + 0.3, 0.07); at(0.12, w2 - 0.12, yb - 0.3, yb - 0.12, 0.07);      // sill and header
          at(w2 / 2 - 0.04, w2 / 2 + 0.04, ya + 0.3, yb - 0.3, 0.12);      // the seam
          for (const u of [0.32, 0.18 + w2 * 0.3, w2 * 0.7 - 0.18, w2 - 0.32]) at(u - 0.035, u + 0.035, ya + 0.25, yb - 0.25, 0.11);      // locking bars
        } else for (let u = 0.35; u < w2 - 0.2; u += 0.6) at(u, u + 0.22, ya + 0.15, yb - 0.15, 0.07);
      }
    }
    const ty = y + h * Hc;
    F.box(x0, y - 0.4, z0, x1, ty, z1, '#8a6a5a', 0.2);
    H.reserve([x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5]); placed.push([x0, z0, x1, z1]);
    if (r() < 0.3) H.sound((x0 + x1) / 2, ty, (z0 + z1) / 2, 5, 'container');
    return ty;
  };
  const trail = (P, prof) => {
    let idx = 0, lastTop = null;
    const rails = [];      // the trail's two edge grinds, broken where the height changes
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], alongX = Math.abs(bx - ax) > Math.abs(bz - az), sgn = Math.sign(alongX ? bx - ax : bz - az), len = Math.abs(alongX ? bx - ax : bz - az);
      let t = i === 0 ? 0 : Wd * 2 + 2.8;      // (0.9 m between a pad and the next stack: just wide enough to fall into and never get out)
      const stop = i < P.length - 2 ? len - (Wd * 2 + 2.8) : len;      // (leave the corner to its pad)
      while (t + L <= stop) {
        const h = prof[idx++ % prof.length], c0 = t, c1 = t + L;
        let x0, z0, x1, z1;
        if (alongX) { x0 = ax + sgn * c0; x1 = ax + sgn * c1; if (x0 > x1) [x0, x1] = [x1, x0]; z0 = az - Wd / 2; z1 = az + Wd / 2; }
        else { z0 = az + sgn * c0; z1 = az + sgn * c1; if (z0 > z1) [z0, z1] = [z1, z0]; x0 = ax - Wd / 2; x1 = ax + Wd / 2; }
        if (!free(x0, z0, x1, z1)) { t += 2; continue; }
        const ty = stack(x0, z0, x1, z1, h, alongX ? 'x' : 'z') + 0.02;
        // the two long top edges: grinds
        for (const e of [-1, 1]) {
          const pts = alongX ? [[x0 + 0.25, ty, az + e * (Wd / 2 - 0.12)], [x1 - 0.25, ty, az + e * (Wd / 2 - 0.12)]] : [[ax + e * (Wd / 2 - 0.12), ty, z0 + 0.25], [ax + e * (Wd / 2 - 0.12), ty, z1 - 0.25]];
          K.rail(pts, { hidden: true, voice: 'pipe' });
        }
        lastTop = ty;
        t = c1 + (r() < 0.2 ? 0.05 : 1.6 + r() * 1.6);      // mostly short gaps, now and then flush
      }
      // a pad at the turn: two containers side by side, across the corner
      if (i < P.length - 2) {
        const h = prof[idx % prof.length], [cx, cz] = P[i + 1];
        const ok = alongX ? free(cx - Wd - 0.1, cz - L / 2, cx + Wd + 0.1, cz + L / 2) : free(cx - L / 2, cz - Wd - 0.1, cx + L / 2, cz + Wd + 0.1);
        if (ok) {
          if (alongX) { for (const o of [-Wd / 2 - 0.02, Wd / 2 + 0.02]) stack(cx + o - Wd / 2, cz - L / 2, cx + o + Wd / 2, cz + L / 2, h, 'z'); }
          else { for (const o of [-Wd / 2 - 0.02, Wd / 2 + 0.02]) stack(cx - L / 2, cz + o - Wd / 2, cx + L / 2, cz + o + Wd / 2, h, 'x'); }
        }
      }
    }
    void rails; void lastTop;
  };
  // the ramp up onto a trail's first stack
  const ramp = (x0, z0, x1, z1, axis, yLow, yHigh, up) => K.ramp(x0, z0, x1, z1, axis, up ? yLow : yHigh, up ? yHigh : yLow, '#b8b2a6', false, yLow);
  // east trail: down the east side, then west along the quay
  const E = [[616, 286], [616, 446], [556, 446]];
  { const y = terrainAt(616, 280); ramp(616 - Wd / 2, 272, 616 + Wd / 2, 286, 'z', y, y + Hc, true); }
  trail(E, [1, 2, 2, 3, 2, 3, 4, 3, 2, 3, 2, 1]);
  // west trail: a snake across the yard north of the road
  const Wt = [[300, 282], [446, 282], [446, 314], [306, 314], [306, 346], [404, 346]];
  { const y = terrainAt(290, 282); ramp(286, 282 - Wd / 2, 300, 282 + Wd / 2, 'x', y, y + Hc, true); }
  trail(Wt, [1, 2, 3, 2, 3, 4, 4, 3, 2, 1, 2, 3, 2]);
  // the gantry crane over the east trail: legs either side, the beam a long grind high above
  { const gx0 = 600, gx1 = 632, gz = 380, top = terrainAt(616, gz) + 15;
    for (const x of [gx0, gx1]) for (const dz of [-3, 3]) K.box(x - 0.6, terrainAt(x, gz + dz), gz + dz - 0.6, x + 0.6, top, gz + dz + 0.6, '#e8b84a', 'plain', { outlineT: 0.06 });
    K.box(gx0 - 1.5, top, gz - 3.6, gx1 + 1.5, top + 1.4, gz + 3.6, '#e8b84a', 'plain', { outlineT: 0.08 });
    K.rail([[gx0 - 1.2, top + 1.45, gz - 3.3], [gx1 + 1.2, top + 1.45, gz - 3.3]], { hidden: true, voice: 'pipe' });
    K.rail([[gx0 - 1.2, top + 1.45, gz + 3.3], [gx1 + 1.2, top + 1.45, gz + 3.3]], { hidden: true, voice: 'pipe' });
    K.box(613, top - 3, gz - 2, 619, top, gz + 2, '#3a3550', 'plain', { outlineT: 0.05 });      // the trolley
    F.box(gx0 - 1.5, top, gz - 3.6, gx1 + 1.5, top + 1.4, gz + 3.6, '#e8b84a', 0.2); }
  // sawtooth warehouses: brick sheds whose roofs are rows of slopes and drops (ride across: up, off, up, off)
  const shed = (x0, z0, x1, z1, tooth) => {
    if (!free(x0, z0, x1, z1, 2)) return;
    const y = Math.min(terrainAt(x0, z0), terrainAt(x1, z1), terrainAt(x0, z1), terrainAt(x1, z0)), top = y + 6.5, th = 2.6;
    K.box(x0, y - 0.4, z0, x1, top, z1, pick(r, ['#9a5a44', '#8a6a52', '#a8644a']), 'brick', { outlineT: 0.1 });
    for (let x = x0; x < x1 - 0.5; x += tooth) {
      const xe = Math.min(x1, x + tooth);
      K.ramp(x, z0, xe - 0.4, z1, 'x', top, top + th, '#c9c4b8', false, top);
      B.box(xe - 0.4, top, z0 + 0.4, xe, top + th, z1 - 0.4, '#7fa8c0', 'plain', { outlineT: 0.04, edges: false });      // the north-light glazing
      W.boxes.push({ x0: xe - 0.4, y0: top, z0, x1: xe, y1: top + th, z1, tag: 'shed' });
      K.rail([[xe - 0.2, top + th + 0.02, z0 + 0.3], [xe - 0.2, top + th + 0.02, z1 - 0.3]], { hidden: true, voice: 'pipe' });     // each crest a grind
    }
    // big doors on the long sides, a loading ramp at one end (the way up)
    for (const z of [z0 - 0.06, z1 - 0.04]) for (let x = x0 + 6; x < x1 - 8; x += 14) B.box(x, y, z, x + 5, y + 4.6, z + 0.1, '#3a4452', 'plain', { outlineT: 0.02, edges: false });
    { const zz = z0 + 3.4, gy = terrainAt(x0 - 11, zz) + 0.03; woodSteps(H, x0 - 11, zz - 1.2, x0 - 0.05, zz + 1.2, 'x', gy, top, '#8f98a4'); for (const s of [-1, 1]) K.rail([[x0 - 10.9, gy + 1, zz + s * 1.2], [x0 - 0.1, top + 1, zz + s * 1.2]], { color: '#e8c04a', postColor: '#5a6270', round: 0, radius: 0.06, postMax: 1.2 }); }      // (a steel stair: a bare concrete wedge leant here)
    F.box(x0, y, z0, x1, top, z1, '#9a5a44', 0.2);      // (far view: just the walls; the teeth would read as a solid block)
    placed.push([x0 - 12, z0, x1, z1]); H.reserve([x0 - 12, z0, x1, z1]);
  };
  shed(530, 352, 590, 382, 7.5);
  shed(306, 366, 366, 394, 7.5);
  shed(540, 396, 596, 428, 7);
  // the stacking bays: blocks of containers side by side, stacked unevenly (the yard is a store, not an empty lot).
  // Kept well clear of the trails, so they don't pull a line sideways; their tops are flat to land on
  for (let i = 0, n = 0; i < 1500 && n < 30; i++) {
    const along = r() < 0.5, cols = 4 + Math.floor(r() * 6), rows = 1 + Math.floor(r() * 3), x = U.lerp(250, 632, r()), z = U.lerp(272, PLAN.docksQuayZ - 12, r());
    const lw = rows * (L + 0.4), cw = cols * (Wd + 0.05), w = along ? lw : cw, d = along ? cw : lw, x0 = x - w / 2, z0 = z - d / 2, x1 = x + w / 2, z1 = z + d / 2;
    if (!free(x0, z0, x1, z1, 6)) continue;
    for (let j = 0; j < rows; j++) {
      let h = 1 + Math.floor(r() * 3); const b = j * (L + 0.4);
      for (let k = 0; k < cols; k++) {
        h = U.clamp(h + (r() < 0.5 ? 0 : r() < 0.5 ? 1 : -1), 1, 4);
        const a = k * (Wd + 0.05);
        if (along) stack(x0 + b, z0 + a, x0 + b + L, z0 + a + Wd, h, 'x'); else stack(x0 + a, z0 + b, x0 + a + Wd, z0 + b + L, h, 'z');
      }
    }
    placed.push([x0 - 4, z0 - 4, x1 + 4, z1 + 4]); n++;
  }
  // loose containers about the yard: singles and pairs, lying either way, now and then one on top of another
  for (let i = 0, n = 0; i < 300 && n < 22; i++) {
    const along = r() < 0.5, x = U.lerp(250, 632, r()), z = U.lerp(272, PLAN.docksQuayZ - 12, r());
    const w = along ? L : Wd, d = along ? Wd : L, x0 = x - w / 2, z0 = z - d / 2, x1 = x + w / 2, z1 = z + d / 2;
    if (!free(x0, z0, x1, z1, 3)) continue;
    const h = r() < 0.7 ? 1 : 2;
    const ty = stack(x0, z0, x1, z1, h, along ? 'x' : 'z');
    if (r() < 0.25) { const off = (r() - 0.5) * 3; if (along) stack(x0 + off + 1, z0, x1 + off - 1, z1, 0, 'x'); }
    void ty; n++;
  }
  // the yard's east edge, above the slope: a kerb and a guard rail along the paving (a long grind)
  { const P = PLAN_REAL.byKey.docks.shape.poly, n = P.length, on = (p) => p[0] > 606 && p[1] > 262 && p[1] < PLAN.docksQuayZ - 8, c = [440, 390]; let run = [], best = [];
    for (let k = 0; k < n * 2; k++) { const p = P[k % n]; if (on(p)) run.push(p); else { if (run.length > best.length) best = run; run = []; } }
    const E = best.map(([x, z]) => { const L = Math.hypot(x - c[0], z - c[1]), at = (s) => [x + (x - c[0]) / L * s, z + (z - c[1]) / L * s]; let a = 0, b = 60; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (shapeDist(PLAN_REAL.byKey.docks.shape, ...at(m)) < 14.5) a = m; else b = m; } const q = at(a); return [Math.min(q[0], 647.5), q[1]]; });      // (the paving reaches 20 m past the district's line)
    if (E.length > 2) { K.rail(E.map(([x, z]) => [x, Math.max(terrainAt(x, z), 3.4) + 1.0, z]), { color: '#d9a13a', postColor: '#5b6078', postMax: 1.6, round: 3 }); } }
  // bollards and pallets about the yard
  for (let i = 0; i < 26; i++) { const x = U.lerp(300, 630, r()), z = U.lerp(280, 470, r()); if (!H.clearOf(x - 1, z - 1, x + 1, z + 1, 0.5)) continue; const y = terrainAt(x, z); K.box(x - 0.6, y, z - 0.6, x + 0.6, y + 0.15 + 0.15 * Math.floor(r() * 4), z + 0.6, '#a27a4a', 'wood', { outlineT: 0.03 }); }
  W.spots.push({ key: 'stacks', x: 430, y: terrainAt(430, 400), z: 400, r: 100, inner: 66, w: 0, tall: true });      // (its music: drum and bass among the containers)
}
