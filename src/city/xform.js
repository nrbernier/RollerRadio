// ============================================================
//  XFORM — the compact city reuses the old districts' builders, each moved as a block.
//  A builder runs in its own frame (the coordinates it was written in). What it makes is
//  shifted by its group's offset on the way out, and trimmed to its district's new outline.
//  Questions it asks about the world (ground height, the canal, the shore, other places)
//  are answered from the real map, shifted into its frame. Offsets are in steps of 8 m,
//  so things laid on terrain grid lines stay on them.
// ============================================================
const XF_GROUPS = {
  // key: [dx, dz], keep: district outline to trim to (null: none), margin: metres allowed past it
  park:     { d: [464, 304],   keep: 'park', margin: 12 },          // the pond lands where the pond is
  obs:      { d: [-152, 616],  keep: 'obs', margin: 60 },            // the observatory on the summit, its terrace looking down the main street
  oldtown:  { d: [0, 0],       keep: 'oldtown', margin: -2, real: true },   // laid out anew on its hill (real coordinates, the real plan)
  market:   { d: [0, 0],       keep: 'market', margin: 30, real: true },   // a bazaar town in real coordinates (bazaar.js)
  hill:     { d: [0, 0],       keep: null, real: true },             // the hillside between the old town and the market (faubourg.js)
  cellar:   { d: [-368, -8],   keep: null },                         // the record shop, in the market's south corner
  business: { d: [-56, 504],   keep: 'business', margin: -4 },       // (inside its ring street)       // the sunken street down the middle
  valley:   { d: [-56, 504],   keep: null },      // (the sunken street: its north end, the ring street's bridge over it, lies outside downtown's outline)
  site:     { d: [72, 224],    keep: null },      // (east of the sunken street's south end: the frame stood across that street)
  tower:    { d: [80, 320],    keep: null },                        // the Needle, where downtown, old town and market meet
  canals:   { d: [0, -152],    keep: 'canals', margin: 8 },
  docks:    { d: [-320, -696], keep: 'docks', margin: 20 },
  lake:     { d: [0, -688],    keep: 'lake', margin: 30 },
  skate:    { d: [288, -40],   keep: null },
  vine:     { d: [-456, 888],  keep: null },
  mouth:    { d: [-224, -696], keep: null },
  carousel: { d: [-586, 174],  keep: null },      // by the ferris wheel on the lakeshore
  garden:   { d: [344, -1437], keep: null },      // the music garden: on the summit's slope, below the observatory
};

// ---------- named places the old builders share: kept in the current frame ----------
const _xpt = (p, dx, dz) => { p[0] += dx; p[1] += dz; };
const _xrc = (r, dx, dz) => { r[0] += dx; r[1] += dz; r[2] += dx; r[3] += dz; };
const XF_CONSTS = [
  [() => VALLEY, 'business', (o, dx, dz) => { o.x += dx; o.z0 += dz; o.z3 += dz; for (let i = 0; i < o.bridges.length; i++) o.bridges[i] += dz; for (const q of o.steps) { q[0] += dz; q[1] += dz; } }],
  [() => CRAG, 'park', (o, dx, dz) => { for (const p of o.spine) _xpt(p, dx, dz); }],
  [() => CRAG_LINK, 'park', (o, dx, dz) => { for (const p of o) _xpt(p, dx, dz); }],
  [() => SITE, 'site', _xrc],
  [() => TOWER, 'tower', (o, dx, dz) => { o.x += dx; o.z += dz; _xrc(o.block, dx, dz); }],
  [() => OLD_PADS, 'oldtown', (o, dx, dz) => { for (const p of o) _xpt(p, dx, dz); }],
  [() => OLD_Q, 'oldtown', (o, dx, dz) => { for (const q of o) _xpt(q.at, dx, dz); }],
  [() => MKT, 'market', (o, dx, dz) => { _xrc(o.hall, dx, dz); _xrc(o.field, dx, dz); _xpt(o.tower, dx, dz); for (let i = 0; i < o.cross.length; i++) o.cross[i] += dx; for (let i = 0; i < o.lanes.length; i++) o.lanes[i] += dz; for (const n of o.inns) _xrc(n, dx, dz); _xrc(o.dyers, dx, dz); }],
  [() => CELLAR, 'cellar', _xrc],
  [() => OBS_T, 'obs', _xpt],
].map(([get, home, shift]) => ({ get, home, shift, off: [0, 0] }));     // off: what has been added to the written values

const XF = { g: null, dx: 0, dz: 0, keep: null, margin: 0 };
function xfFrame(g) {
  const F = g ? XF_GROUPS[g].d : [0, 0];
  for (const c of XF_CONSTS) {
    const H = XF_GROUPS[c.home].d, tx = H[0] - F[0], tz = H[1] - F[1];
    if (tx !== c.off[0] || tz !== c.off[1]) { c.shift(c.get(), tx - c.off[0], tz - c.off[1]); c.off = [tx, tz]; }
  }
}
xfFrame(null);        // at load: everything where it really is

// the old plan's numbers the builders were written against
const PLAN0 = {
  districts: [
    { key: 'park', name: 'Forest park', rect: [-1032, -1440, -276, 180] },
    { key: 'obs', name: 'Observatory', rect: [-240, -1440, 420, -1044] },
    { key: 'oldtown', name: 'Old town', rect: [456, -1440, 1032, -372] },
    { key: 'business', name: 'Business', rect: [-240, -996, 396, 240] },
    { key: 'market', name: 'Market', rect: [468, -324, 1032, 288] },
    { key: 'canals', name: 'Canals', rect: [-1032, 240, 396, 792] },
    { key: 'docks', name: 'Docks', rect: [468, 396, 1032, 1200] },
    { key: 'lake', name: 'Lakeshore', rect: [-1032, 840, 252, 1236] },
  ],
  canal: { z: 474, half: 12, x0: -1072, bendX: 306, waterY: 1.4, bedY: -2.2, quayY: 4.6 },
  docksQuayZ: 1198, boulevardX: 432, avenueZ: 336, shoreZ: 1236,
};
PLAN0.byKey = Object.fromEntries(PLAN0.districts.map(d => [d.key, d]));
const shoreZ0 = (x) => PLAN0.shoreZ + Math.sin(x / 170) * 14 + Math.sin(x / 61 + 1.3) * 5;
PLAN0.canalEnd = shoreZ0(PLAN0.canal.bendX) - 48;
const OLD_STATIONS = ['hilltop', 'market', 'docks', 'harbour', 'canal', 'central', 'park'], STATION_ALIAS = { park: 'forest', docks: 'market', harbour: 'canal', central: 'canal' };

// ---------- running a builder in its frame ----------
// (the real versions of the questions a builder asks)
const XF_REAL = {};
const xfOver = (x, z) => { const d = shapeDist(PLAN_REAL.byKey[XF.keep].shape, x, z) - XF.margin; return XF.keep === 'park' ? Math.min(d, Math.hypot(x - PLAN_REAL.pond.x, z - PLAN_REAL.pond.z) - PLAN_REAL.pond.r - 9) : XF.keep === 'oldtown' && OLD_PADS.some(p => Math.abs(x - p[0]) < p[2] + 6 && Math.abs(z - p[1]) < p[2] + 6) ? -1 : XF.keep === 'market' && x > 420 && x < 494 && z > 205 && z < 262 ? -1 : XF.keep === 'docks' && x > 225 && x < 655 && z > PLAN_REAL.docksQuayZ - 20 && z < PLAN_REAL.docksQuayZ + 34 ? -1 : d; };      // (how far past the district's outline; the pond, the old town's squares, the dyers' yard and what stands at the quay, whole)
function xfKeepPoint(x, z) {
  if (XF.drop) return false;
  if (x < TER.x0 + 4 || x > TER.x0 + TER.nx * TER.cell - 4 || z < TER.z0 + 4 || z > TER.z0 + TER.nz * TER.cell - 4) return false;
  if (XF.keep && !XF.all && xfOver(x, z) > 0) return false;      // (the pond whole: its east bank, and the last 25 m of its boardwalk, lay past the outline)
  if (XF_REAL.inCanal(x, z)) return false;
  return true;
}
// shift a registry value into the real map, in place (coordinates: x/z keys, [x, z], [x, y, z], [x0, z0, x1, z1])
function xfShift(v, dx, dz, seen, depth = 0) {
  if (!v || typeof v !== 'object' || depth > 6 || seen.has(v)) return;
  seen.add(v);
  if (v.isVector3) { v.x += dx; v.z += dz; return; }
  if (v.isObject3D) { v.position.x += dx; v.position.z += dz; if (!v.matrixAutoUpdate) v.updateMatrix(); return; }      // (a frozen matrix must follow, or the thing stays where it was built: the signs did)
  if (v.isMaterial || v.isTexture || v.isBufferGeometry || v.isColor) return;
  if (Array.isArray(v)) {
    if (v.length >= 2 && v.length <= 4 && v.every(n => typeof n === 'number')) {
      if (v.length === 2) { v[0] += dx; v[1] += dz; } else if (v.length === 3) { v[0] += dx; v[2] += dz; } else { v[0] += dx; v[1] += dz; v[2] += dx; v[3] += dz; }
      return;
    }
    for (const e of v) xfShift(e, dx, dz, seen, depth + 1);
    return;
  }
  for (const k of Object.keys(v)) {
    const e = v[k];
    // people's points are [x, z, yaw, y, pose]: by length they read as a rect ([x0, z0, x1, z1]: yaw and the
    // height shifted, a stander 688 m under the lake) or as [x, y, z] (z left where it was built)
    if (k === 'pts' && v.kind && Array.isArray(e)) { for (const q of e) if (Array.isArray(q) && !seen.has(q)) { seen.add(q); q[0] += dx; q[1] += dz; } continue; }
    if (typeof e === 'number') { if (k === 'x' || k === 'x0' || k === 'x1' || k === 'cx' || k === 'ax' || k === 'bx') v[k] = e + dx; else if (k === 'z' || k === 'z0' || k === 'z1' || k === 'cz' || k === 'az' || k === 'bz') v[k] = e + dz; }
    else if (e && typeof e === 'object') xfShift(e, dx, dz, seen, depth + 1);
  }
}
// where a registry item stands (after shifting), for trimming
function xfCentre(v) {
  if (Array.isArray(v)) return typeof v[0] === 'number' ? (v.length === 3 ? [v[0], v[2]] : v.length === 4 ? [(v[0] + v[2]) / 2, (v[1] + v[3]) / 2] : [v[0], v[1]]) : null;
  if (v.x0 !== undefined && v.x1 !== undefined) return [(v.x0 + v.x1) / 2, (v.z0 + v.z1) / 2];
  if (v.x !== undefined && v.z !== undefined) return [v.x, v.z];
  if (v.ax !== undefined) return [(v.ax + v.bx) / 2, (v.az + v.bz) / 2];
  return null;
}
// lists whose items are trimmed with the district; the rest of W is only shifted
const XF_TRIM = new Set(['cellExtras', 'boxes', 'camBoxes', 'ramps', 'treeList', 'lamps', 'benches', 'sounds', 'spots', 'pigeonSpots', 'gullSpots', 'fountains', 'dishes']);
const XF_SKIP = new Set(['group', 'cells', 'metro', 'paved', 'stations', 'roads', 'far', 'slabs', 'mats', 'grid', 'spawn', 'waters', 'canal', 'canalWaterMat', 'lakeMat', 'dynBoxes', 'addDyn']);

// is a rect (in the current frame) well inside the district being built?
function xfInside(x0, z0, x1, z1, inset) {
  if (!XF.g || !XF.keep) return true;
  const S = PLAN_REAL.byKey[XF.keep].shape;
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) if (shapeDist(S, x + XF.dx, z + XF.dz) > -inset) return false;
  return true;
}
// Something made of many pieces (a house with its roof, its garden): built whole if its footprint lies inside the
// district, not at all if it crosses the outline. Trimmed piece by piece, houses on the edge lost their walls and left
// half a roof hanging in the air. (Built and thrown away, not skipped: the dice fall the same for everything after it.)
const xfKept = (x0, z0, x1, z1) => !XF.g || !XF.drop && [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].every(([x, z]) => xfKeepPoint(x + XF.dx, z + XF.dz));
function xfWhole(W, x0, z0, x1, z1, fn) {
  const ok = (x, z) => xfKeepPoint(x + XF.dx, z + XF.dz);
  if (!XF.g || XF.drop || (ok(x0, z0) && ok(x1, z0) && ok(x0, z1) && ok(x1, z1))) return fn();
  const lists = [...XF_TRIM, 'roofsOld', 'kitFronts'].map(k => [k, Array.isArray(W[k]) ? W[k].length : -1]);
  XF.drop = true;
  try { return fn(); }
  finally { XF.drop = false; for (const [k, n] of lists) if (Array.isArray(W[k])) W[k].length = Math.max(0, n); }
}
// a geometry moved into place, keeping only the triangles whose centre is kept
function xfClip(geo, M) {
  const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(M), P = g.attributes.position.array, n = P.length / 9;
  // triangles across the district's outline are cut along it (they used to be kept or dropped whole by their centre:
  // zig-zag edges of triangles round every trimmed ground patch). Other reasons to drop one (the canal, the map's
  // edge) still go by the centre.
  // (the map's edge is cut along too: dropped by the centre, the docks' paving ended in a saw-tooth at the east edge)
  const TX0 = TER.x0 + 4, TX1 = TER.x0 + TER.nx * TER.cell - 4, TZ0 = TER.z0 + 4, TZ1 = TER.z0 + TER.nz * TER.cell - 4;
  const sd = (x, z) => Math.max(XF.keep ? xfOver(x, z) : -1, TX0 - x, x - TX1, TZ0 - z, z - TZ1);
  const names = Object.keys(g.attributes), out = Object.fromEntries(names.map(k => [k, []]));
  const vert = (t, j) => names.map(k => { const a = g.attributes[k], s2 = a.itemSize; return Array.from(a.array.subarray((t * 3 + j) * s2, (t * 3 + j + 1) * s2)); });
  const lerpV = (u, v, f) => u.map((arr, i) => arr.map((x, k) => x + (v[i][k] - x) * f));
  const emit = (vs) => { for (const v of vs) names.forEach((k, i) => out[k].push(...v[i])); };
  let changed = false;
  for (let t = 0; t < n; t++) {
    const i = t * 9, cx = (P[i] + P[i + 3] + P[i + 6]) / 3, cz = (P[i + 2] + P[i + 5] + P[i + 8]) / 3;
    const V = [0, 1, 2].map(j => vert(t, j)), d = [0, 1, 2].map(j => sd(P[i + j * 3], P[i + j * 3 + 2]));
    const otherOk = XF_REAL.inCanal ? !XF_REAL.inCanal(cx, cz) : xfKeepPoint(cx, cz);
    if (!otherOk) { changed = true; continue; }
    if (d.every(x => x <= 0)) { emit(V); continue; }
    changed = true;
    if (d.every(x => x > 0)) continue;
    // Sutherland–Hodgman against d <= 0
    const poly = [];
    for (let j = 0; j < 3; j++) { const k = (j + 1) % 3, a = d[j], b = d[k];
      if (a <= 0) poly.push(V[j]);
      if ((a <= 0) !== (b <= 0)) poly.push(lerpV(V[j], V[k], a / (a - b))); }
    for (let j = 1; j < poly.length - 1; j++) emit([poly[0], poly[j], poly[j + 1]]);
  }
  if (!changed) return g;
  if (!out.position.length) return null;
  const res = new THREE.BufferGeometry();
  names.forEach(k => { const a = g.attributes[k]; res.setAttribute(k, new THREE.BufferAttribute(new a.array.constructor(out[k]), a.itemSize, a.normalized)); });
  res.userData = Object.assign({}, geo.userData);
  return res;
}

// install the wrappers once, on the kit (they do nothing outside a frame)
function xfInstall(H) {
  const { K, B, F, S, W } = H;
  const T = new THREE.Matrix4(), _c = V3(), _b = new THREE.Box3();
  // (a house front wholly inside its district stays whole: its windows are counted along the wall)
  const inside = (bb, M) => { for (const fx of [0, 0.5, 1]) for (const fz of [0, 0.5, 1]) { _c.set(U.lerp(bb.min.x, bb.max.x, fx), 0, U.lerp(bb.min.z, bb.max.z, fz)).applyMatrix4(M); if (!xfKeepPoint(_c.x, _c.z)) { XF.cut = (XF.cut || 0) + 1; return false; } } return true; };
  const wrapAdd = (obj) => {
    const add = obj.add.bind(obj), addShape = obj.addShape && obj.addShape.bind(obj);
    obj.add = (geo, m, ...rest) => {
      if (!XF.g) return add(geo, m, ...rest);
      if (XF.drop) return;
      const M = T.makeTranslation(XF.dx, 0, XF.dz).clone(); if (m) M.multiply(m);
      if (!geo.boundingBox) geo.computeBoundingBox();
      const bb = geo.boundingBox;
      if (Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) > 36 && !(Paint.on && (geo.type === 'BoxGeometry' || geo.type === 'CylinderGeometry') && FAC[obj.solid ? rest[1] : rest[1] && rest[1].fac] !== undefined && inside(bb, M))) {        // big pieces (ground patches, streets): trimmed triangle by triangle
        if (obj.solid) { _b.copy(bb).getCenter(_c).applyMatrix4(M); if (xfKeepPoint(_c.x, _c.z)) obj.solid(solidInfo(geo), M, rest[1], rest[2]); }      // (still solid: the clipped copy is plain triangles)
        const g = xfClip(geo, M); if (g) add(g, new THREE.Matrix4(), ...rest); return;
      }
      _b.copy(bb).getCenter(_c).applyMatrix4(M);
      if (!xfKeepPoint(_c.x, _c.z)) return;
      return add(geo, M, ...rest);
    };
    if (addShape) obj.addShape = (sh, m, ...rest) => {
      if (!XF.g) return addShape(sh, m, ...rest);
      const M = T.makeTranslation(XF.dx, 0, XF.dz).clone().multiply(m), e = M.elements;
      if (!xfKeepPoint(e[12], e[14])) return;
      return addShape(sh, M, ...rest);
    };
  };
  wrapAdd(B); wrapAdd(F);
  if (B.solidBox) { const sb = B.solidBox.bind(B); B.solidBox = (cx, cy, cz, ...rest) => {
      if (!XF.g) return sb(cx, cy, cz, ...rest);
      if (!xfKeepPoint(cx + XF.dx, cz + XF.dz)) return;
      return sb(cx + XF.dx, cy, cz + XF.dz, ...rest);
    }; }
  { const add = S.add.bind(S); S.add = (ax, ay, az, bx, by, bz, half) => {
      if (!XF.g) return add(ax, ay, az, bx, by, bz, half);
      if (!xfKeepPoint((ax + bx) / 2 + XF.dx, (az + bz) / 2 + XF.dz)) return;
      return add(ax + XF.dx, ay, az + XF.dz, bx + XF.dx, by, bz + XF.dz, half);
    }; }
  { const rail = K.rail; K.rail = (pts, o) => {
      if (!XF.g) return rail(pts, o);
      const P = pts.map(p => Array.isArray(p) ? [p[0] + XF.dx, p[1], p[2] + XF.dz] : V3(p.x + XF.dx, p.y, p.z + XF.dz));
      const mid = P[Math.floor(P.length / 2)], mx = Array.isArray(mid) ? mid[0] : mid.x, mz = Array.isArray(mid) ? mid[2] : mid.z;
      if (!xfKeepPoint(mx, mz)) return;
      return rail(P, o);
    }; }
  // the placement grids hold real coordinates
  const sh = (fn) => (x0, z0, x1, z1, ...rest) => XF.g ? fn(x0 + XF.dx, z0 + XF.dz, x1 + XF.dx, z1 + XF.dz, ...rest) : fn(x0, z0, x1, z1, ...rest);
  H.clearOf = sh(H.clearOf); H.clearPts = sh(H.clearPts);
  { const f = H.block; H.block = (x, z, r) => XF.g ? f(x + XF.dx, z + XF.dz, r) : f(x, z, r); }
  { const f = H.reserve; H.reserve = (r) => XF.g ? f([r[0] + XF.dx, r[1] + XF.dz, r[2] + XF.dx, r[3] + XF.dz]) : f(r); }
  // is there a street here? (the plan's, and downtown's own as far as they are laid)
  const onAsphalt = (x, z) => { for (const r of Object.values(PLAN_REAL.roads)) if (pathDist(r.path, x, z, 40).d < r.width / 2 - 0.3) return true; for (const r of groundRibbon.log || []) { for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1]; if (Math.abs(a[0] - x) > 30 || Math.abs(a[1] - z) > 30) continue; const dx = b[0] - a[0], dz = b[1] - a[1], t = U.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < r.w / 2 - 0.3) return true; } } return false; };
  // a thing of several parts stands wholly on the side its middle is on (street lamps on the edge lost their posts, and the
  // lit heads hung there alone)
  for (const k of ['lamp', 'bench', 'bin', 'bikes', 'planter', 'shelter', 'kiosk', 'picnic', 'statue', 'playground', 'stump']) if (H[k]) { const f = H[k]; H[k] = (x, z, ...a) => {
    if (onAsphalt(x + (XF.g ? XF.dx : 0), z + (XF.g ? XF.dz : 0)) && !(a[a.length - 1] && a[a.length - 1].y !== undefined)) return;      // (never in a street, whoever puts it there)
    if (!XF.g || !XF.keep || XF.drop || XF.all) return f(x, z, ...a); if (!xfKeepPoint(x + XF.dx, z + XF.dz)) return xfWhole(W, x, z, x, z, () => f(x, z, ...a)); XF.all = true; try { return f(x, z, ...a); } finally { XF.all = false; } }; }
  { const f = H.line; H.line = (P, hw) => XF.g ? f(P.map(p => [p[0] + XF.dx, p[1] + XF.dz]), hw) : f(P, hw); }
}

// run builders in a group's frame, then move what they registered into the real map
function xfRun(H, g, ...fns) {
  const G = XF_GROUPS[g], W = H.W, dx = G.d[0], dz = G.d[1];
  // what's there before
  const before = new Map(); for (const k of Object.keys(W)) before.set(k, Array.isArray(W[k]) ? W[k].length : W[k]);
  const nKids = W.group.children.length, nDecks = DECKS.length, nHoles = TER.holes.length;
  // the frame: queries answered from the real map, the old plan's numbers, shared places shifted
  if (!XF_REAL.terrainAt) Object.assign(XF_REAL, { terrainAt, cityHeight, landH, inCanal, shoreZ, canalEndZ, districtAt, districtWeights, inHole });
  const R = XF_REAL;
  // (the real functions call each other by these same names: a call made from inside one is already real)
  let depth = 0;
  const real2 = (f, sx) => (x, z, a, b) => { if (depth) return f(x, z, a, b); depth++; try { return f(x + dx, sx ? z : z + dz, a, b); } finally { depth--; } };
  terrainAt = real2(R.terrainAt); cityHeight = real2(R.cityHeight); landH = real2(R.landH); inCanal = real2(R.inCanal);
  shoreZ = (x) => { if (depth) return R.shoreZ(x); depth++; try { return R.shoreZ(x + dx) - dz; } finally { depth--; } };
  canalEndZ = () => PLAN0.canalEnd;
  districtAt = real2(R.districtAt); districtWeights = real2(R.districtWeights); inHole = real2(R.inHole);
  const real = !!G.real;
  const saved = { districts: PLAN.districts, byKey: PLAN.byKey, stations: PLAN.stations, spots: PLAN.spots, canal: PLAN.canal, pond: PLAN.pond, docksQuayZ: PLAN.docksQuayZ, boulevardX: PLAN.boulevardX, avenueZ: PLAN.avenueZ };
  if (!real) {
  PLAN.districts = PLAN0.districts; PLAN.byKey = PLAN0.byKey; PLAN.canal = PLAN0.canal;
  PLAN.docksQuayZ = PLAN0.docksQuayZ; PLAN.boulevardX = PLAN0.boulevardX; PLAN.avenueZ = PLAN0.avenueZ;
  PLAN.stations = OLD_STATIONS.map(key => { const s = saved.stations.find(t => t.key === key) || saved.stations.find(t => t.key === STATION_ALIAS[key]); return { key, name: s ? s.name : key, at: s ? [s.at[0] - dx, s.at[1] - dz] : [1e6, 1e6] }; });
  PLAN.spots = saved.spots.map(s => ({ key: s.key, at: [s.at[0] - dx, s.at[1] - dz] }));
  PLAN.pond = Object.assign({}, saved.pond, { x: saved.pond.x - dx, z: saved.pond.z - dz });
  } else canalEndZ = R.canalEndZ;
  xfFrame(g);
  Object.assign(XF, { g, dx, dz, keep: G.keep, margin: G.margin || 0 });
  try { for (const f of fns) f(H); }
  finally {
    Object.assign(XF, { g: null, dx: 0, dz: 0, keep: null, margin: 0 });
    xfFrame(null);
    Object.assign(PLAN, saved);
    ({ terrainAt, cityHeight, landH, inCanal, shoreZ, canalEndZ, districtAt, districtWeights, inHole } = XF_REAL);
  }
  // move what was registered: new lists and items, new or replaced objects
  // (models added to the scene first, and remembered, so a registry that holds one doesn't move it twice)
  const seen = new WeakSet();
  // (instanced meshes stay at the origin: their instances are placed in real coordinates while the game runs)
  for (let i = nKids; i < W.group.children.length; i++) { const o = W.group.children[i]; seen.add(o); if (o.isInstancedMesh) continue; o.position.x += dx; o.position.z += dz; if (!o.matrixAutoUpdate) o.updateMatrix(); }
  const keep = (v) => { const c = xfCentre(v); if (!c) return true; Object.assign(XF, { g, keep: G.keep, margin: G.margin || 0 }); const ok = xfKeepPoint(c[0], c[1]); XF.g = null; return ok; };
  for (const k of Object.keys(W)) {
    if (XF_SKIP.has(k) || typeof W[k] === 'function') continue;
    const v = W[k], b = before.get(k);
    if (Array.isArray(v)) {
      const from = typeof b === 'number' ? b : 0;        // (the length it had before)
      if (v.length <= from) continue;
      const fresh = v.splice(from);
      for (const e of fresh) xfShift(e, dx, dz, seen);
      if (k === 'npcs') {        // people: paths cut to what's kept (their longest stretch), standers that are kept
        const ok = (p) => keep([p[0], p[1]]), longest = (P) => { let best = [], run = []; for (const p of P) { if (ok(p)) run.push(p); else { if (run.length > best.length) best = run; run = []; } } return run.length > best.length ? run : best; };
        for (const e of fresh) {
          if (e.paths) { e.paths = e.paths.map(longest).filter(P => P.length > 1); if (e.paths.length) v.push(e); }
          else if (e.pts) { e.pts = e.pts.filter(ok); if (e.pts.length) v.push(e); }
          else v.push(e);
        }
        continue;
      }
      v.push(...(XF_TRIM.has(k) ? fresh.filter(keep) : fresh));
    } else if (v && typeof v === 'object' && (!before.has(k) || b !== v)) xfShift(v, dx, dz, seen);
  }
  // the harbour's water and the like: shifted, not trimmed
  for (let i = W.waters.length - 1; i >= 0 && W.waters[i]._xf === undefined; i--) { W.waters[i]._xf = g; if (!W.waters[i].lake && !W.waters[i].canal) xfShift(W.waters[i], dx, dz, seen); }
  for (let i = nDecks; i < DECKS.length; i++) xfShift(DECKS[i], dx, dz, seen);
  for (let i = nHoles; i < TER.holes.length; i++) xfShift(TER.holes[i], dx, dz, seen);
}
