// ============================================================
//  TERRAIN — the city's heightfield: one grid for drawing and collision
//  Collision reads the same triangles the mesh draws. The canal winds, so the cells
//  along it are left out of the mesh and a quay apron (world.js) covers their edges.
// ============================================================
const TER = { x0: -666, z0: -786, cell: 8, nx: 167, nz: 242 };    // (grid lines where the old grid had them: districts move in steps of 8 m)
TER.x1 = TER.x0 + TER.nx * TER.cell; TER.z1 = TER.z0 + TER.nz * TER.cell;

function buildHeights() {
  const { nx, nz, x0, z0, cell } = TER;
  const H = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = cityHeight(x0 + i * cell, z0 + j * cell);
  TER.H = H;
  // the canal: vertices well inside the channel drop to the bed (those near the walls stay at quay height)
  const C = PLAN_REAL.canal;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * cell, z = z0 + j * cell;
    if (x > -646 && pathDist(C.path, x, z, 24).d < C.half - cell) H[j * (nx + 1) + i] = C.bedY;
  }
}
// cells the terrain mesh leaves out along the canal (any part of them may be in the channel)
function canalCell(cx, cz) { return cx > -650 && cz < PLAN_REAL.docksQuayZ + 5 && pathDist(PLAN_REAL.canal.path, cx, cz, 32).d < PLAN_REAL.canal.half + TER.cell * 0.72; }
// lower the ground along a corridor (centreline points [x, y, z]) to floorY(t) + off
function carveCorridor(pts, half, off = -0.6) {
  const { nx, nz, x0, z0, cell, H } = TER;
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1];
    const minX = Math.min(a[0], b[0]) - half - cell, maxX = Math.max(a[0], b[0]) + half + cell;
    const minZ = Math.min(a[2], b[2]) - half - cell, maxZ = Math.max(a[2], b[2]) + half + cell;
    const dx = b[0] - a[0], dz = b[2] - a[2], L2 = dx * dx + dz * dz || 1;
    for (let j = Math.max(0, Math.floor((minZ - z0) / cell)); j <= Math.min(nz, Math.ceil((maxZ - z0) / cell)); j++)
      for (let i = Math.max(0, Math.floor((minX - x0) / cell)); i <= Math.min(nx, Math.ceil((maxX - x0) / cell)); i++) {
        const x = x0 + i * cell, z = z0 + j * cell;
        const t = U.clamp(((x - a[0]) * dx + (z - a[2]) * dz) / L2, 0, 1);
        const d = Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t);
        if (d > half) continue;
        const y = a[1] + (b[1] - a[1]) * t + off, idx = j * (nx + 1) + i;
        if (H[idx] > y) H[idx] = y;
      }
  }
}
// raise/lower the ground to a plateau (rect, target, soft edge)
function flattenRect(r, y, soft = 12, mode = 'set') {
  const { nx, nz, x0, z0, cell, H } = TER;
  for (let j = Math.max(0, Math.floor((r[1] - soft - z0) / cell)); j <= Math.min(nz, Math.ceil((r[3] + soft - z0) / cell)); j++)
    for (let i = Math.max(0, Math.floor((r[0] - soft - x0) / cell)); i <= Math.min(nx, Math.ceil((r[2] + soft - x0) / cell)); i++) {
      const x = x0 + i * cell, z = z0 + j * cell, d = rectDist(r, x, z);
      if (d > soft) continue;
      const w = d <= 0 ? 1 : U.smooth(1 - d / soft), idx = j * (nx + 1) + i;
      const nv = U.lerp(H[idx], y, w);
      if (mode === 'set' || (mode === 'min' && nv < H[idx]) || (mode === 'max' && nv > H[idx])) H[idx] = nv;
    }
}

// a bowl for a pond: deep in the middle, banks rising to `level + bank` at radius r
function pondBowl(x0p, z0p, r, level, bank = 2.5) {
  const { nx, nz, x0, z0, cell, H } = TER, R2 = r * 1.6;
  for (let j = Math.max(0, Math.floor((z0p - R2 - z0) / cell)); j <= Math.min(nz, Math.ceil((z0p + R2 - z0) / cell)); j++)
    for (let i = Math.max(0, Math.floor((x0p - R2 - x0) / cell)); i <= Math.min(nx, Math.ceil((x0p + R2 - x0) / cell)); i++) {
      const x = x0 + i * cell, z = z0 + j * cell, d = Math.hypot(x - x0p, z - z0p), idx = j * (nx + 1) + i;
      const bowl = level - 3.2 + (3.2 + bank) * Math.pow(Math.min(1, d / r), 2);
      if (d <= r) H[idx] = bowl;
      else if (d < R2) H[idx] = U.lerp(Math.max(bowl, level + bank), H[idx], U.smooth((d - r) / (R2 - r)));
    }
}

// holes in the ground (grid-aligned rects): not drawn, and not solid — whatever is built inside carries you
TER.holes = [];
function inHole(x, z) { for (const h of TER.holes) if (x > h[0] && x < h[2] && z > h[1] && z < h[3]) return true; return false; }

// exact height on the drawn triangles (split along the i+j diagonal, as the mesh is)
const TERRAIN_HIT = { terrain: true, slope(x, z, out) { terrainAt(x, z, out); return out; } };
const _ts = [0, 0];
function terrainAt(x, z, slopeOut) {
  const { nx, nz, x0, z0, cell, H } = TER;
  let fx = (x - x0) / cell, fz = (z - z0) / cell;
  if (fx < 0 || fz < 0 || fx >= nx || fz >= nz) { if (slopeOut) { slopeOut[0] = slopeOut[1] = 0; } return cityHeight(x, z); }
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, W1 = nx + 1;
  const h00 = H[j * W1 + i], h10 = H[j * W1 + i + 1], h01 = H[(j + 1) * W1 + i], h11 = H[(j + 1) * W1 + i + 1];
  let y, sx, sz; const fine = TER.fine && TER.fine.get(j * nx + i);
  if (u + v <= 1) { sx = h10 - h00; sz = h01 - h00; y = h00 + sx * u + sz * v; }
  else { sx = h11 - h01; sz = h11 - h10; y = h11 + sx * (u - 1) + sz * (v - 1); }
  // (along the brook the ground is finer than the grid: forest.js)
  if (fine) { if (slopeOut) { const d = 0.35; slopeOut[0] = (terrainAt(x + d, z) - terrainAt(x - d, z)) / (2 * d); slopeOut[1] = (terrainAt(x, z + d) - terrainAt(x, z - d)) / (2 * d); } return Forest.cut(fine, x, z, y); }
  if (slopeOut) { slopeOut[0] = sx / cell; slopeOut[1] = sz / cell; }
  return y;
}

// ---------- drawing ----------
// ground colour comes from a painter function (x, z, y, steep) → THREE.Color, set per vertex
const TILE = 50;   // cells per mesh tile (400 m)
function terrainMeshes(paint, mat) {
  const { nx, nz, x0, z0, cell, H } = TER, W1 = nx + 1;
  const group = new THREE.Group(), col = new THREE.Color();
  const C = PLAN.canal;
  const hole = (i, j) => {   // a cell that lies inside the canal (or a dug-out hole) is not drawn
    const cx = x0 + (i + 0.5) * cell, cz = z0 + (j + 0.5) * cell;
    if (inHole(cx, cz) || TER.fine && TER.fine.has(j * nx + i)) return true;
    return canalCell(cx, cz);
  };
  for (let tj = 0; tj < nz; tj += TILE) for (let ti = 0; ti < nx; ti += TILE) {
    const ni = Math.min(TILE, nx - ti), nj = Math.min(TILE, nz - tj), NG = (ni + 1) * (nj + 1);
    // the grid, then a skirt: the tile's border again, 4 m lower (hides cracks next to finer tiles)
    const ring = [];
    for (let i = 0; i < ni; i++) ring.push([i, 0]); for (let j = 0; j < nj; j++) ring.push([ni, j]);
    for (let i = ni; i > 0; i--) ring.push([i, nj]); for (let j = nj; j > 0; j--) ring.push([0, j]);
    const NV = NG + ring.length;
    const pos = new Float32Array(NV * 3), cols = new Float32Array(NV * 3), uv = new Float32Array(NV * 2);
    for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) {
      const gi = ti + i, gj = tj + j, k = j * (ni + 1) + i, x = x0 + gi * cell, z = z0 + gj * cell, y = H[gj * W1 + gi];
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      uv[k * 2] = x / 24; uv[k * 2 + 1] = z / 24;
      const gx = gi < nx ? H[gj * W1 + gi + 1] - y : y - H[gj * W1 + gi - 1], gz = gj < nz ? H[(gj + 1) * W1 + gi] - y : y - H[(gj - 1) * W1 + gi];
      paint(x, z, y, Math.hypot(gx, gz) / cell, col);
      cols[k * 3] = col.r; cols[k * 3 + 1] = col.g; cols[k * 3 + 2] = col.b;
    }
    const V = (i, j) => j * (ni + 1) + i, skirtOf = new Map();
    ring.forEach(([i, j], r) => { const a = V(i, j), k = NG + r; skirtOf.set(a, k); pos[k * 3] = pos[a * 3]; pos[k * 3 + 1] = pos[a * 3 + 1] - (TER.skirtD ? TER.skirtD(pos[a * 3], pos[a * 3 + 2]) : 4); pos[k * 3 + 2] = pos[a * 3 + 2]; uv[k * 2] = uv[a * 2]; uv[k * 2 + 1] = uv[a * 2 + 1]; cols[k * 3] = cols[a * 3] * 0.9; cols[k * 3 + 1] = cols[a * 3 + 1] * 0.9; cols[k * 3 + 2] = cols[a * 3 + 2] * 0.9; });
    // index sets: full detail, every 2nd vertex, every 5th (blocks touching a hole stay full detail)
    const levels = [];
    for (const st of [1, 2, 5]) {
      const idx = [];
      for (let j = 0; j < nj; j += st) for (let i = 0; i < ni; i += st) {
        const i2 = Math.min(ni, i + st), j2 = Math.min(nj, j + st);
        let anyHole = false;
        if (st > 1) for (let jj = j; jj < j2 && !anyHole; jj++) for (let ii = i; ii < i2; ii++) if (hole(ti + ii, tj + jj)) { anyHole = true; break; }
        if (st === 1 || anyHole) {
          for (let jj = j; jj < j2; jj++) for (let ii = i; ii < i2; ii++) { if (hole(ti + ii, tj + jj)) continue; const a = V(ii, jj), b = a + 1, c = a + ni + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
        } else { const a = V(i, j), b = V(i2, j), c = V(i, j2), d = V(i2, j2); idx.push(a, c, b, b, c, d); }
      }
      if (st > 1) {
        // skirts along the four edges, between this level's edge vertices
        // (no skirt by a hole: it would hang in the open, across the canal)
        const nearHole = (v) => { const i = v % (ni + 1), j = (v - i) / (ni + 1); for (let dj = -st; dj <= st; dj++) for (let di = -st; di <= st; di++) if (hole(ti + i + di, tj + j + dj)) return true; return false; };
        const edge = (pts) => { for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], a2 = skirtOf.get(a), b2 = skirtOf.get(b); if (a2 === undefined || b2 === undefined || nearHole(a) || nearHole(b)) continue; idx.push(a, b, a2, b, b2, a2, a, a2, b, b, a2, b2); } };
        const xs = [], zs = []; for (let i = 0; i < ni; i += st) xs.push(i); xs.push(ni); for (let j = 0; j < nj; j += st) zs.push(j); zs.push(nj);
        edge(xs.map(i => V(i, 0))); edge(xs.map(i => V(i, nj))); edge(zs.map(j => V(0, j))); edge(zs.map(j => V(ni, j)));
      }
      levels.push(new THREE.BufferAttribute(NV > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(levels[0]); g.computeVertexNormals();
    // skirt normals: copy the edge's (computeVertexNormals gave them odd ones)
    const nrm = g.attributes.normal.array; for (const [a, k] of skirtOf) { nrm[k * 3] = nrm[a * 3]; nrm[k * 3 + 1] = nrm[a * 3 + 1]; nrm[k * 3 + 2] = nrm[a * 3 + 2]; }
    const m = new THREE.Mesh(g, mat); m.receiveShadow = false;
    m.userData = { cx: x0 + (ti + ni / 2) * cell, cz: z0 + (tj + nj / 2) * cell, levels, lod: 0 };
    group.add(m);
  }
  // pick each tile's detail from the camera distance
  group.userData.lod = (cx, cz) => {
    for (const m of group.children) {
      const u = m.userData, d = Math.max(0, Math.hypot(u.cx - cx, u.cz - cz) - TILE * cell * 0.7);
      const want = d < 260 ? 0 : d < 640 ? 1 : 2;
      if (want !== u.lod) { u.lod = want; m.geometry.setIndex(u.levels[want]); }
    }
  };
  return group;
}
// the hills around the city, coarse, for the views (no collision: you can't get there)
// patchwork outside the city: woods, meadows, a few fields; rolling bumps further out
const hillFbm = (x, z) => Math.sin(x * 0.0031 + Math.sin(z * 0.0023) * 2) * 0.5 + Math.sin(z * 0.0042 - x * 0.0017 + 1.7) * 0.35 + Math.sin((x + z) * 0.009) * 0.15;
const hillWood = (x, z) => hillFbm(x * 1.7 + 300, z * 1.7 - 200) > 0.25;
function hillY(x, z) {
  const out = Math.max(0, Math.abs(x) - 690, -820 - z);
  let y = landH(x, z) - 0.4 + U.smooth(U.clamp(out / 600, 0, 1)) * (hillFbm(x, z) * 55 + Math.sin(x * 0.0013 + 2) * 25);
  // the lake: its shore carries on from the city's own (shoreZ, the same beach and lake bed as cityHeight), then
  // bends south round the two headlands; the hills come down to it over a wider band where they're high, and
  // everything sinks slowly into the water far to the south (no wall of mountains stopping dead at the beach)
  const ax = Math.max(0, Math.abs(x) - 760), sz = shoreZ(x) + ax * ax / 700, dz = z - sz;
  const band = 50 + U.clamp(y - 2, 0, 100) * 1.5;
  if (dz > -band) {
    const bed = dz > 0 ? 2.0 - dz * 0.09 - Math.max(0, dz - 40) * 0.06 : 2.0;      // (as steep as the city's own: the dark floor at −14 hides it)
    y = U.lerp(y, bed, U.smooth(U.clamp((dz + band) / band, 0, 1)));
  }
  const far = U.smooth(U.clamp((z - 1000) / 900, 0, 1)) * U.smooth(U.clamp(1 - (Math.abs(x) - 900) / 900, 0, 1));
  if (z > 1000) y = Math.min(y, U.lerp(y, -8, far));
  return y;
}
function outerHills(mat) {
  // vertices line up with the terrain grid (every 6th), so the seam at the edge is clean
  // (whole steps from the west edge: the map's width need not be a multiple of the step)
  const step = 48, X0 = TER.x0 - step * 40, nx = Math.ceil((TER.x1 + step * 40 - X0) / step), X1 = X0 + nx * step, Z0 = TER.z0 - step * 44, Z1 = TER.z0 + step * 100;
  const nz = (Z1 - Z0) / step, pos = [], cols = [], uvs = [], idx = [], col = new THREE.Color(), c2 = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    let x = X0 + i * step; const z = Z0 + j * step;
    if (x > 600 && x < TER.x1 && z > 360 && z < 560) x = TER.x1 - 6;      // (drawn out from under the dry dock, whose floor it came up through)
    if (x > TER.x0 && x < TER.x0 + 50 && z > 200 && z < 420) x = TER.x0 + 2;      // (and off the canal's west end: it lay right across the water in front of the tunnel)
    const inside = x > TER.x0 + 1 && x < TER.x1 - 1 && z > TER.z0 + 1 && z < TER.z1 - 1;      // (south of the map too: the lake bed carries on there)
    let y = hillY(x, z);
    if (inside) {      // tucked under the real terrain — just under it in the row next to the edge (sunk 30 m there, the cells across the edge dipped into the lake: a strip of water along the shore)
      const de = Math.min(x - TER.x0, TER.x1 - x, z - TER.z0, TER.z1 - z);
      y = de < step * 1.01 && z > shoreZ(x) - 120 ? Math.min(y, cityHeight(x, z) - 0.6) : y - 30;      // (only by the lake: elsewhere the hills rise outside and a shallow tuck pokes through)
    }
    pos.push(x, y, z);
    const wood = hillWood(x, z), field = !wood && Math.sin(x * 0.02) * Math.sin(z * 0.017) > 0.55;
    col.set(wood ? '#3f6a3a' : field ? '#b8b06a' : '#6f9a4e');
    c2.set('#8aa07a'); col.lerp(c2, U.clamp((y - 180) / 120, 0, 0.6));
    // next to the map, the city's own ground colour, fading into the hills' over 150 m (a hard change of colour at the edge)
    if (typeof paintGround === 'function') { const dOut = Math.max(TER.x0 - x, x - TER.x1, TER.z0 - z, 0); if (dOut < 150 && !(z > shoreZ(x) - 60)) { paintGround(x, z, y, 0, c2); col.lerp(c2, 1 - U.smooth(U.clamp(dOut / 150, 0, 1))); } }
    cols.push(col.r, col.g, col.b); uvs.push(x / 24, z / 24);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

// the outer hills' mesh height at (x, z): its 48 m grid, the same triangles as outerHills (a tree set at hillY
// floats over or sinks into the coarse mesh)
function outerY(x, z) {
  const step = 48, X0 = TER.x0 - step * 40, Z0 = TER.z0 - step * 44;
  const fi = (x - X0) / step, fj = (z - Z0) / step, i = Math.floor(fi), j = Math.floor(fj), fx = fi - i, fz = fj - j;
  const h = (a, b) => hillY(X0 + a * step, Z0 + b * step);
  const ya = h(i, j), yb = h(i + 1, j), yc = h(i, j + 1), yd = h(i + 1, j + 1);
  return fx + fz <= 1 ? ya + (yb - ya) * fx + (yc - ya) * fz : yd + (yc - yd) * (1 - fx) + (yb - yd) * (1 - fz);
}
// clumps of trees on the wooded patches of the hills (far batch only: they're never close)
const _UPY = new THREE.Vector3(0, 1, 0);
function hillTrees(F) {
  const r = U.rng(77), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = V3(), sc = V3();
  const ICO = prepShape(new THREE.IcosahedronGeometry(1, 0)), TRUNKF = prepShape(new THREE.CylinderGeometry(0.7, 1, 1, 5));
  let n = 0;
  for (let i = 0; i < 15000 && n < 3800; i++) {
    const x = TER.x0 - 1700 + r() * (TER.x1 - TER.x0 + 3400), z = TER.z0 - 1900 + r() * 5200;
    if (x > TER.x0 - 30 && x < TER.x1 + 30 && z > TER.z0 - 30) continue;
    if (!hillWood(x, z) && r() > 0.08) continue;
    const y = outerY(x, z), s = 7 + r() * 7; if (y < 3) continue;
    const up = Paint.on ? 0.42 : 0; if (up) q.setFromAxisAngle(_UPY, (x * 1.7 + z * 2.3) % 6.28); else q.identity();      // (painted: the crown stands clear of the ground, each turned its own way)
    if (Paint.on) { const k = s * 0.92; m.compose(v.set(x, y + s * 0.62, z), q, sc.set(k, k * (0.92 + r() * 0.3), k)); F.addShape(Trees.SH.hill, m, r() < 0.5 ? '#3a6436' : '#2f5a34'); n++; }
    else { m.compose(v.set(x, y + s * (0.95 + up), z), q, sc.set(s, s * 0.95, s));
    F.addShape(ICO, m, r() < 0.5 ? '#3a6436' : '#2f5a34'); n++; }
    m.compose(v.set(x, y + s * (0.25 + up / 2), z), q.identity(), sc.set(s * 0.13, s * (0.6 + up), s * 0.13));      // a trunk under it (a crown with none floats)
    F.addShape(TRUNKF, m, '#4a3a2c');
  }
  // the forest doesn't end in a line where the map does: it goes on up the slope and thins out
  if (Paint.on) for (let i = 0; i < 1900; i++) {
    const far = r() * r() * 210 + 7, side = r() < 0.72, x = side ? TER.x0 - far : U.lerp(-700, -330, r()), z = side ? U.lerp(-800, 190, r()) : TER.z0 - far - 6; if (r() > Math.pow(1 - far / 220, 1.6) * (side ? U.clamp((230 - z) / 160, 0, 1) : 0.8)) continue;
    const w = Math.sin(x * 0.031 + 2) * Math.sin(z * 0.027) + Math.sin(z * 0.011 + x * 0.013); if (w < -0.55 - r() * 0.5) continue; const y = outerY(x, z); if (y < 4) continue; q.setFromAxisAngle(_UPY, (x * 1.7 + z * 2.3) % 6.28);
    if (r() < (z < -260 ? 0.72 : 0.22)) { const k = 1.7 + r() * 1.7; m.compose(v.set(x, y - 0.4, z), q, sc.set(k * 0.8, k, k * 0.8)); F.addShape(Trees.SH.fir, m, r() < 0.2 ? '#86a24a' : r() < 0.5 ? '#2c5236' : '#28493a'); }
    else { const k = 3.6 + r() * 3.2; m.compose(v.set(x, y + k * 0.95, z), q, sc.set(k, k * (0.92 + r() * 0.3), k)); F.addShape(Trees.SH.hill, m, r() < 0.5 ? '#3a6f3a' : r() < 0.5 ? '#478a3e' : '#2f5f34'); }
    m.compose(v.set(x, y + 1.2, z), q.identity(), sc.set(0.45, 4.4, 0.45)); F.addShape(TRUNKF, m, '#5a4636');
  }
}
