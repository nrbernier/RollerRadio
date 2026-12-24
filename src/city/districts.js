// ============================================================
//  DISTRICTS — shared helpers, then one builder per district
// ============================================================
function districtKit(K, S, F) {
  const W = K.W, B = K.B;
  const H = { K, S, F, W, B };
  // keep things off the metro viaduct, the big roads, the lanes and each other.
  // Everything that blocks is filed in two grids: points with a radius, and reserved rects.
  const PG = makeGrid(24), RG = makeGrid(24);
  let maxR = 0;
  const block = (x, z, r) => { const e = { x, z, r }; PG.add(e, x - r, z - r, x + r, z + r); if (r > maxR) maxR = r; };
  const M = W.metro;
  // (deep under downtown the line doesn't get in the way of anything on the surface)
  if (M) for (let i = 0; i < M.N; i++) { const p = M.pts[i]; if (p.bored) continue; block(p.x, p.z, p.g > p.y - 1.5 ? METRO.deckW / 2 + 9 : METRO.deckW / 2 + 1.5); }
  for (const st of (W.stations || [])) if (st.court) { const c = st.court; for (let x = c.x0 - 3; x <= c.x1 + 3; x += 6) for (let z = c.z0 - 3; z <= c.z1 + 3; z += 6) block(x, z, 5); }
  for (const st of (W.stations || [])) for (const rp of st.ramps) { const dx = rp.to[0] - rp.from[0], dz = rp.to[1] - rp.from[1], L = Math.hypot(dx, dz); for (let t = 0; t <= L; t += 2) block(rp.from[0] + dx * t / L, rp.from[1] + dz * t / L, 3); }
  for (const r of Object.values(W.roads || {})) for (let i = 0; i < r.pts.length - 1; i++) {
    const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    for (let t = 0; t <= L; t += 3) block(ax + (bx - ax) * t / L, az + (bz - az) * t / L, r.width / 2 + 3.5);
  }
  const _pq = [], _rq = [];
  H.clearOf = (x0, z0, x1, z1, pad = 3) => {
    const a0 = x0 - pad, b0 = z0 - pad, a1 = x1 + pad, b1 = z1 + pad, rr = [a0, b0, a1, b1];
    for (const x of [x0, x1, (x0 + x1) / 2]) for (const z of [z0, z1, (z0 + z1) / 2]) if (inCanal(x, z)) return false;
    for (const e of PG.query(a0 - maxR, b0 - maxR, a1 + maxR, b1 + maxR, _pq)) if (rectDist(rr, e.x, e.z) < e.r) return false;
    for (const b of RG.query(a0, b0, a1, b1, _rq)) if (a1 > b[0] && a0 < b[2] && b1 > b[1] && b0 < b[3]) return false;
    return true;
  };
  // only the hard obstacles (viaduct, roads, lanes): for filling places that were reserved as a whole
  H.clearPts = (x0, z0, x1, z1, pad = 1) => {
    const a0 = x0 - pad, b0 = z0 - pad, a1 = x1 + pad, b1 = z1 + pad, rr = [a0, b0, a1, b1];
    for (const e of PG.query(a0 - maxR, b0 - maxR, a1 + maxR, b1 + maxR, _pq)) if (rectDist(rr, e.x, e.z) < e.r) return false;
    return true;
  };
  H.block = block;
  H.reserve = (r) => RG.add(r, r[0], r[1], r[2], r[3]);
  H.line = (P, hw) => { for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az); for (let t = 0; t <= L; t += 1.5) block(ax + (bx - ax) * t / L, az + (bz - az) * t / L, hw); } };
  // a building standing on the slope (its floor line is the highest corner)
  H.bldg = (x0, z0, x1, z1, h, col, o = {}) => {
    const [lo, hi] = groundSpan(x0, z0, x1, z1);
    let base = lo - 1.5; const top = (o.top ?? hi + h);
    // (never down into a metro tunnel: over one, the footing stops just above its roof)
    // (the line is in real coordinates, the house in its district's frame)
    if (M) for (let i = 0; i < M.N; i += 2) { const p = M.pts[i], px = p.x - XF.dx, pz = p.z - XF.dz; if (p.bored && px > x0 - 7 && px < x1 + 7 && pz > z0 - 7 && pz < z1 + 7) base = Math.max(base, p.y + STN.ceil + 0.3); }
    base = Math.min(base, top - 3);
    K.box(x0, base, z0, x1, top, z1, col, o.kind || 'building', { roofColor: o.roof || col, outlineT: o.outline ?? 0.16, ground: hi, style: o.style });
    if (o.trim !== false) B.box(x0 - 0.2, top - 0.7, z0 - 0.2, x1 + 0.2, top - 0.05, z1 + 0.2, o.trim || '#3a3550', 'plain', { outlineT: 0, edges: false });
    F.box(x0, base, z0, x1, top, z1, o.far || col, null, { fac: o.kind || 'building', ground: hi, style: o.style });
    return { base, top, lo, hi };
  };
  // pitched roof: two kit ramps (so you can skate up one side and off the other)
  H.roof = (x0, z0, x1, z1, y, rise, col, alongX = null, wall = null, kind = 'house') => {
    const ax = alongX ?? (x1 - x0 < z1 - z0);       // ridge runs along the long side; slopes across the short one
    if (ax) { const m = (x0 + x1) / 2; K.ramp(x0 - 0.4, z0 - 0.4, m, z1 + 0.4, 'x', y, y + rise, col, false, y - 0.3, 'roof'); K.ramp(m, z0 - 0.4, x1 + 0.4, z1 + 0.4, 'x', y + rise, y, col, false, y - 0.3, 'roof'); }
    else { const m = (z0 + z1) / 2; K.ramp(x0 - 0.4, z0 - 0.4, x1 + 0.4, m, 'z', y, y + rise, col, false, y - 0.3, 'roof'); K.ramp(x0 - 0.4, m, x1 + 0.4, z1 + 0.4, 'z', y + rise, y, col, false, y - 0.3, 'roof'); }
    const g = prismGeo(x1 - x0 + 0.8, rise, z1 - z0 + 0.8, !ax);      // (prismGeo's flag is the ridge's direction: along z when the slopes run along x)
    if (wall && Paint.on) {      // (far off too, its ends are wall: two slopes, and two triangles in the wall's colour)
      const P = g.attributes.position.array, part = (a, b, c2) => { const h2 = new THREE.BufferGeometry(); h2.setAttribute('position', new THREE.Float32BufferAttribute(P.slice(a, b), 3)); F.add(h2, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, y, (z0 + z1) / 2), c2); };
      part(0, 18, wall); part(18, P.length, col);
    } else F.add(g, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, y, (z0 + z1) / 2), col);
    // (closed underneath too: from the street you saw the sky between a wall and its own gable)
    if (Paint.on) { const e = 0.4, X = (x1 - x0) / 2 + e, Z = (z1 - z0) / 2 + e, so = new THREE.BufferGeometry(); so.setAttribute('position', new THREE.Float32BufferAttribute([-X, 0, -Z, X, 0, -Z, X, 0, Z, -X, 0, -Z, X, 0, Z, -X, 0, Z], 3)); F.add(so, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, y + 0.01, (z0 + z1) / 2), '#c9b290'); }
    // the painted look: the ends are wall, not roof, with the tiles' edge showing all round
    if (wall && Paint.on) { const hw = (ax ? x1 - x0 : z1 - z0) / 2 + 0.4 - 0.32, hh = rise * hw / (hw + 0.32), L = (ax ? z1 - z0 : x1 - x0) / 2 + 0.58;
      for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(), t = ax ? [[s * hw, 0, 0], [0, hh, 0], [-s * hw, 0, 0]] : [[0, 0, -s * hw], [0, hh, 0], [0, 0, s * hw]]; g.setAttribute('position', new THREE.Float32BufferAttribute(t.flat(), 3));
        B.add(g, new THREE.Matrix4().makeTranslation((x0 + x1) / 2 + (ax ? 0 : s * L), y, (z0 + z1) / 2 + (ax ? s * L : 0)), wall, kind, { gable: { alongX: ax, out: s, rise }, solid: false, edges: false }); } }
    // a chimney or two, sometimes a dormer (placed by the ridge's direction: `ra` = the ridge runs along x)
    const ra = !ax;
    const rr = U.rng(((x0 * 31 + z0 * 17) | 0) ^ 0x5f3), n = rr() < 0.7 ? 1 + (rr() < 0.3 ? 1 : 0) : 0;
    for (let k = 0; k < n && H.put; k++) {
      const t = 0.2 + rr() * 0.6, off = (rr() - 0.5) * 0.5;
      const cx = ra ? U.lerp(x0, x1, t) : (x0 + x1) / 2 + off * (x1 - x0), cz = ra ? (z0 + z1) / 2 + off * (z1 - z0) : U.lerp(z0, z1, t);
      const yy = y + rise * (1 - Math.abs(off) * 2) - 0.4, ch = 1.6 + rr() * 0.8, cc = rr() < 0.6 ? '#8a4a3a' : '#9a9080';
      H.put(H.SH.BOX, cx, yy + ch / 2, cz, 0.8, ch, 0.8, cc, 'plain', 0.04);
      H.put(H.SH.BOX, cx, yy + ch + 0.08, cz, 1.0, 0.16, 1.0, '#3a3530', 'plain', 0.02);
    }
    if (H.put && rr() < 0.35) {
      // a dormer window on one slope
      const t = 0.3 + rr() * 0.4, sd = rr() < 0.5 ? -1 : 1, w = 1.6;
      const dx = ra ? U.lerp(x0, x1, t) : (sd < 0 ? x0 + (x1 - x0) * 0.28 : x1 - (x1 - x0) * 0.28), dz = ra ? (sd < 0 ? z0 + (z1 - z0) * 0.28 : z1 - (z1 - z0) * 0.28) : U.lerp(z0, z1, t);
      const dy = y + rise * 0.44;
      H.put(H.SH.BOX, dx, dy + 0.55, dz, ra ? w : 1.4, 1.1, ra ? 1.4 : w, '#f2ede2', 'plain', 0.04);
      H.put(H.SH.BOX, dx + (ra ? 0 : sd * 0.71), dy + 0.55, dz + (ra ? sd * 0.71 : 0), ra ? 0.8 : 0.04, 0.7, ra ? 0.04 : 0.8, '#3e4a58', 'plain', 0);
      H.put(H.SH.BOX, dx, dy + 1.2, dz, ra ? w + 0.3 : 1.7, 0.2, ra ? 1.7 : w + 0.3, col, 'plain', 0.03);
    }
  };
  // balconies on a house front (their railings are short grinds), a shop at street level
  H.frontage = (x0, x1, zf, dir, lo, top, r, o = {}) => {
    // zf: the facade line; dir: +1 if the street is to the north (facade faces -z), -1 if to the south
    const out = -dir;
    if (o.shop && r() < o.shop) {
      const ac = pick(r, ['#a03a3a', '#2f5f6a', '#e8c84a', '#3e8f86', '#d9779a', '#e4572e', '#f2efe6']);
      H.B.box(x0 + 0.6, lo + 0.2, zf + out * 0.08 - 0.06, x1 - 0.6, lo + 2.8, zf + out * 0.08 + 0.06, '#2e3c4c', 'shop', { outlineT: 0, edges: false });
      H.put(H.SH.BOX, (x0 + x1) / 2, lo + 3.3, zf + out * 0.75, x1 - x0 - 0.8, 0.08, 1.5, ac, 'plain', 0.03, 0, out * 0.3);
      H.put(H.SH.BOX, (x0 + x1) / 2, lo + 3.9, zf + out * 0.06, x1 - x0 - 2, 0.5, 0.1, pick(r, ['#f2efe6', '#2a2838']), 'plain', 0);
    }
    if (o.balcony && r() < o.balcony && top - lo > 9) {
      const w = Math.min(3.2, x1 - x0 - 2), cx = (x0 + x1) / 2 + (r() - 0.5) * (x1 - x0 - w - 1);
      for (let fy = lo + 5.5; fy < top - 2; fy += 3.2) {
        if (r() < 0.25) continue;
        const z = zf + out * 0.6;
        H.put(H.SH.BOX, cx, fy, z, w, 0.15, 1.2, '#e6dfd2', 'plain', 0.03);
        H.put(H.SH.BOX, cx, fy + 0.55, zf + out * 1.17, w, 0.06, 0.06, '#2a2838', 'plain', 0);
        for (let k = 0; k <= 4; k++) H.put(H.SH.BOX, cx - w / 2 + k * w / 4, fy + 0.3, zf + out * 1.17, 0.04, 0.5, 0.04, '#2a2838', 'plain', 0);
        if (r() < 0.5) H.flower(cx + w / 2 - 0.4, fy + 0.35, z, 0.35, 0.3, pick(r, H.FLOWERS));
        K.rail([[cx - w / 2 + 0.1, fy + 0.6, zf + out * 1.17], [cx + w / 2 - 0.1, fy + 0.6, zf + out * 1.17]], { hidden: true, voice: 'balcony' });
      }
    }
  };
  // trees: faceted canopies (flat-shaded), trunk collider; big ones have no camera box (you're under them)
  // shared unit shapes, scaled into place (allocating fresh geometry for thousands of trees is slow)
  const ICO = (() => { const g = flatGeo(new THREE.IcosahedronGeometry(1, 0)); g.computeVertexNormals(); return prepShape(g, true); })();
  const TRUNK = prepShape(new THREE.CylinderGeometry(0.7, 1, 1, 6)), TRUNKF = prepShape(new THREE.CylinderGeometry(0.7, 1, 1, 4, 1, true)), ICOF = prepShape(new THREE.IcosahedronGeometry(1, 0));
  const HID = (sh) => sh.hid || (sh.hid = { pos: [], nor: [], solid: sh.solid }), CONES = [], _tc = new THREE.Color(), _tc2 = new THREE.Color();      // (HID: the collider without the picture)
  const _tq = new THREE.Quaternion(), _te = new THREE.Euler(), _tm = new THREE.Matrix4(), _tv = V3(), _ts = V3();
  H.tree = (x, z, o = {}) => {
    // (no tree in the old town's wall: its crown would poke through)
    { const rx = x + (XF.g ? XF.dx : 0), rz = z + (XF.g ? XF.dz : 0), W0 = OLDWALL, e = Math.hypot((rx - W0.c[0]) / W0.rx, (rz - W0.c[1]) / W0.rz);
      if (Math.abs(e - 1) < 7 / W0.rz) return; }
    const s = o.s ?? 1, h = (o.h ?? 4) * s, r = (o.r ?? 2.6) * s, y = o.y ?? terrainAt(x, z), col = o.color || '#3f8a4a', rot = (x * 13.1 + z * 7.7) % 6.28;
    // (no tree whose crown would reach over the metro's deck: the trains, and you on the track, would run through it)
    if (M) { const rx = x + (XF.g ? XF.dx : 0), rz = z + (XF.g ? XF.dz : 0), reach = r * 1.3 + 5;
      for (let i = 0; i < M.N; i += 2) { const p = M.pts[i]; if (Math.abs(p.x - rx) < reach && Math.abs(p.z - rz) < reach && Math.hypot(p.x - rx, p.z - rz) < reach && !p.covered && p.y + 4.5 > y + h - 0.5 && p.y - 1.6 < y + h + r * 1.5) return; }
      for (const st of (W.stations || [])) for (const t of (st.stairs || [])) { const dx = t.bottom[0] - t.top[0], dz = t.bottom[1] - t.top[1], L2 = dx * dx + dz * dz || 1, u = U.clamp(((rx - t.top[0]) * dx + (rz - t.top[1]) * dz) / L2, 0, 1); if (Math.hypot(rx - t.top[0] - dx * u, rz - t.top[1] - dz * u) < reach - 1) return; } }      // (nor over a station's stairs)
    const blobs = [[x, y + h + r * 0.55, z, r, col]]; if (!o.single) blobs.push([x + r * 0.55, y + h + r * 0.15, z + r * 0.25, r * 0.66, o.color2 || col], [x - r * 0.45, y + h + r * 0.25, z - r * 0.35, r * 0.62, o.color2 || col]);
    if (Paint.on) {      // (trees.js draws it; what you can bump into stays as it was)
      const v = o.single ? 'round' : ['oak', 'round', 'tall', 'oak'][Math.floor(Math.abs(Math.sin(x * 5.1 + z * 3.7)) * 997) % 4], c = _tc.set(col).lerp(_tc2.set(o.color2 || col), 0.35), k = v === 'tall' ? 0.96 : 1.02;
      _tm.compose(_tv.set(x, y + h, z), _tq.setFromEuler(_te.set(0, rot * 2, 0)), _ts.set(r * k, r * (o.squash ?? 0.85) * 1.12 * k, r * k)); B.addShape(Trees.SH[v], _tm, c, 'plain');
      _tm.compose(_tv.set(x, y - 0.3, z), _tq, _ts.set(0.38 * s, h + 0.5, 0.38 * s)); B.addShape(Trees.SH.trunk, _tm, o.trunk || '#6b4a35', 'plain');
      _tm.compose(_tv.set(x, y - 0.3 + (h + 0.6) / 2, z), _tq.identity(), _ts.set(0.4 * s, h + 0.6, 0.4 * s)); B.addShape(HID(TRUNK), _tm, col, 'bark');
      if (h - r * 0.45 > 2.05) for (const [bx, by, bz, br] of (_tq.setFromEuler(_te.set(rot, rot * 2, 0)), blobs))      // (a crown too low to stand under would shut you in against the trunk)
        { _tm.compose(_tv.set(bx, by, bz), _tq, _ts.set(br, br * (o.squash ?? 0.85), br)); B.addShape(HID(ICO), _tm, col, 'leafy'); }
    } else {
      _tm.compose(_tv.set(x, y - 0.3 + (h + 0.6) / 2, z), _tq.identity(), _ts.set(0.4 * s, h + 0.6, 0.4 * s));
      B.addShape(TRUNK, _tm, o.trunk || '#6b4a35', 'bark', 0.05 * s);
      _tq.setFromEuler(_te.set(rot, rot * 2, 0));
      for (const [bx, by, bz, br, c] of blobs) { _tm.compose(_tv.set(bx, by, bz), _tq, _ts.set(br, br * (o.squash ?? 0.85), br)); B.addShape(ICO, _tm, c, 'leafy', 0.14 * s); }
    }
    W.boxes.push({ x0: x - 0.4 * s, y0: y - 1, z0: z - 0.4 * s, x1: x + 0.4 * s, y1: y + h, z1: z + 0.4 * s, tag: 'tree' });
    (W.treeList || (W.treeList = [])).push([x, y, z, h]);
    { const q = r * (o.tall ? 0.82 : 0.95); W.camBoxes.push({ x0: x - q, y0: y + h - r * 0.16, z0: z - q, x1: x + q, y1: y + h + r * 1.4, z1: z + q }); }
    if (o.far !== false && !Paint.on) { _tm.compose(_tv.set(x, y + h + r * 0.55, z), _tq.identity(), _ts.set(r * 0.9, r * 0.72, r * 0.9)); F.addShape(ICOF, _tm, o.farColor || col); }
  };
  H.pine = (x, z, o = {}) => {
    const s = o.s ?? 1, y = o.y ?? terrainAt(x, z), col = o.color || '#2f5a3a';
    K.cyl(x, y - 0.3, z, 0.25 * s, 2.2 * s, '#5b4030', { outline: 0.04, seg: 5, kind: 'bark' });
    // (the lowest skirt is soft, as low crowns are)
    if (Paint.on) { for (let k = (1.0 * s > 2.05 ? 0 : 1); k < 3; k++) { _tm.makeTranslation(x, y + (2.6 + k * 1.7) * s, z); B.addShape(HID(CONES[k] || (CONES[k] = prepShape(new THREE.ConeGeometry(2.4 - k * 0.6, 3.2, 6)))), _tm.scale(_ts.set(s, s, s)), col, 'flat'); }
      _tm.compose(_tv.set(x, y, z), _tq.setFromEuler(_te.set(0, x * 3.1 + z, 0)), _ts.set(s, s * (0.94 + (Math.abs(x * 7.7) % 1) * 0.16), s)); B.addShape(Trees.SH.fir, _tm, col, 'plain'); }
    else for (let k = 0; k < 3; k++) B.add(flatGeo(new THREE.ConeGeometry((2.4 - k * 0.6) * s, 3.2 * s, 6)), new THREE.Matrix4().makeTranslation(x, y + (2.6 + k * 1.7) * s, z), col, 'flat', { outlineT: 0.1, edges: false });
    W.boxes.push({ x0: x - 0.35, y0: y - 1, z0: z - 0.35, x1: x + 0.35, y1: y + 3, z1: z + 0.35, tag: 'tree' });
    if (o.far !== false && !Paint.on) F.add(new THREE.ConeGeometry(2.0 * s, 6 * s, 5), new THREE.Matrix4().makeTranslation(x, y + 4.2 * s, z), col);
  };
  // street lamp (glows at night) — lamps also chime softly as you pass (an instrument)
  // a piece of the model sheet (models/kit-street.js) into the cell batch: origin on the ground, front to +z, turned by yaw.
  // sc scales it ([x, y, z] or one number). Parts tagged 'light' glow at night (the 'lamp' kind).
  const _kp = new Map(), _km = new THREE.Matrix4(), _kb = new THREE.Matrix4(), _kv = V3(), _kq = new THREE.Quaternion(), _ks = V3(), _ky = V3(0, 1, 0);
  const _kbb = new Map();
  H.kitPut = (parts, pal, x, y, z, yaw = 0, sc = 1, o = {}) => {
    _kb.compose(_kv.set(x, y, z), _kq.setFromAxisAngle(_ky, yaw), Array.isArray(sc) ? _ks.fromArray(sc) : _ks.set(sc, sc, sc));
    if (o.solid === false) B.noSolid++;      // (its own colliders are set by the caller: a bench, whose seat is a grind)
    for (const p of parts) {
      const g = Models.geo(p); let sh = _kp.get(g); if (!sh) _kp.set(g, sh = prepShape(g));
      const light = p.tag === 'light', col = light ? (o.glow || pal[p.col] || p.col) : p.col[0] === '#' ? p.col : (pal[p.col] || '#ff00ff');
      _km.multiplyMatrices(_kb, Models.mat(p));
      B.addShape(sh, _km, col, light ? 'lamp' : 'plain', light || Math.min(...p.size) < 0.05 ? 0 : (o.outline ?? 0.025));
    }
    if (o.solid === false) { B.noSolid--; return; }
    // { body: true }: one collider round the whole model (bikes, racks: thin tubes that each would slip through)
    let bb = _kbb.get(parts);
    if (!bb) { bb = new THREE.Box3(); for (const p of parts) { const g = Models.geo(p); if (!g.boundingBox) g.computeBoundingBox(); bb.union(g.boundingBox.clone().applyMatrix4(Models.mat(p))); } _kbb.set(parts, bb); }
    const s0 = Array.isArray(sc) ? sc : [sc, sc, sc];
    // (small low models — bikes, scooters, bins, hydrants, post boxes — get one by default: they are mostly thin parts; not benches, whose seats are grinds)
    const body = o.body ?? ((bb.max.y - bb.min.y) * s0[1] < 1.7 && (bb.max.x - bb.min.x) * s0[0] < 2.1 && (bb.max.z - bb.min.z) * s0[2] < 2.1);
    if (body && B.solidBox) {
      const s1 = s0, c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
      const [wx, wz] = [Math.cos(yaw) * c.x * s1[0] + Math.sin(yaw) * c.z * s1[2], -Math.sin(yaw) * c.x * s1[0] + Math.cos(yaw) * c.z * s1[2]];
      B.solidBox(x + wx, y + c.y * s1[1], z + wz, sz.x * s1[0], sz.y * s1[1], sz.z * s1[2], yaw, true);
    }
  };
  // a turned rectangle (local lx, lz from x, z; w along the piece's x, d along its z) as axis collision boxes,
  // cut along its long side so a slanted one doesn't grow invisible corners
  H.solidRot = (x, z, yaw, lx, lz, w, d, y0, y1, extra = {}) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), long = w >= d, n = Math.max(1, Math.min(10, Math.round((long ? w : d) / Math.max(0.5, long ? d : w) * Math.min(1, Math.abs(s * c) * 4)))), out = [];
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n - 0.5, px = lx + (long ? t * w : 0), pz = lz + (long ? 0 : t * d), a = (long ? w / n : w) / 2, b = (long ? d : d / n) / 2;
      const wx = x + px * c + pz * s, wz = z - px * s + pz * c, hx = Math.abs(c) * a + Math.abs(s) * b, hz = Math.abs(s) * a + Math.abs(c) * b;
      const bx = Object.assign({ x0: wx - hx, y0, z0: wz - hz, x1: wx + hx, y1, z1: wz + hz }, extra); W.boxes.push(bx); out.push(bx);
    }
    return out;
  };
  H.local = (x, z, yaw, lx, lz) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
  const FURN = H.FURN = {}; for (const [n, f] of KIT.FURNITURE) FURN[n] = f();
  // the street lamp's banner takes the district's colour
  const BANNER = { business: '#e4572e', park: '#3e8f56', market: '#e8b84a', canals: '#2f8f9d', oldtown: '#b8743a', docks: '#c4523a', lake: '#7fb7d8', obs: '#8a5a9e' };
  H.lamp = (x, z, o = {}) => {
    const y = o.y ?? terrainAt(x, z), h = o.h ?? 4.6, col = o.color || '#2e2b3a';
    if (o.style === 'globe') { K.cyl(x, y - 0.2, z, 0.09, h + 0.2, col, { outline: 0.03, seg: 6 }); K.sphere(x, y + h + 0.25, z, 0.38, '#fff1c8', { kind: 'lamp', outline: 0.04, seg: 8 }); }
    else {
      // downtown and wherever the lamp is tall: a double street lamp with a banner; elsewhere an iron lantern on a bracket
      const d = districtAt(x, z), key = d ? d.key : '', yaw = ((x * 0.37 + z * 0.61) % 4 | 0) * Math.PI / 2;
      if (key === 'business' || h > 5.5) H.kitPut(FURN['Street lamp with banner'], Object.assign({}, KIT.STREET_PAL, { dark: col, banner: BANNER[key] || '#e4572e' }), x, y, z, yaw, h / 6.2, { glow: o.glow });
      else H.kitPut(FURN['Old-town lantern'], Object.assign({}, KIT.STREET_PAL, { iron: col }), x, y, z, yaw, h / 3.4, { glow: o.glow });
    }
    W.boxes.push({ x0: x - 0.14, y0: y - 1, z0: z - 0.14, x1: x + 0.14, y1: y + h, z1: z + 0.14, tag: 'lamp' });
    W.lamps.push([x, y + h, z]);
    H.pool(x, z, Math.min(9, 3 + h * 0.9), o.glow === '#ffb36a' ? '#ff9a4a' : '#ffc870', o.y);
    if (o.sound !== false) H.sound(x, y + 1, z, 1.6, o.sound || 'lamp');
  };
  // a warm disc of light on whatever is under the lamp (additive: black at the rim adds nothing)
  const _pc = new THREE.Color(), _pk = new THREE.Color('#000000');
  H.pool = (x, z, r, col, yFixed) => {
    const n = 14, pos = [], cols = [], c = _pc.set(col);
    const y0 = yFixed !== undefined ? yFixed + 0.14 : W.groundAt ? terrainAt(x, z) + 0.14 : terrainAt(x, z) + 0.14;
    const at = (a, rr) => { const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; return [px, yFixed !== undefined ? yFixed + 0.14 : terrainAt(px, pz) + 0.14, pz]; };
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      pos.push(x, y0, z, ...at(a1, r), ...at(a0, r)); cols.push(c.r, c.g, c.b, 0, 0, 0, 0, 0, 0);
    }
    // straight into the batch's pool bucket (its own colours, no shading)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const dx = XF.g ? XF.dx : 0, dz = XF.g ? XF.dz : 0; if (XF.g && !xfKeepPoint(x + dx, z + dz)) return;      // (straight into the batch: it has to move itself with the district. It didn't, and the lamps' light lay on hills and hung in the air elsewhere)
    const b = B.bucket('pool', x + dx, z + dz), P = g.attributes.position.array;
    for (let i = 0; i < P.length; i += 3) { b.pos.push(P[i] + dx, P[i + 1], P[i + 2] + dz); b.nor.push(0, 1, 0); b.col.push(cols[i], cols[i + 1], cols[i + 2]); b.uv.push(0, 0); }
  };
  H.bench = (x, z, alongX = true, o = {}) => {
    const y = o.y ?? terrainAt(x, z) + 0.02, wood = new THREE.Color(o.color || '#b8743a');
    // the model sheet's slatted bench, stretched to the game's 4 m; collision and the hidden grind rail as before
    H.kitPut(FURN['Bench'], Object.assign({}, KIT.STREET_PAL, { wood: '#' + wood.getHexString(), wood2: '#' + wood.clone().multiplyScalar(1.15).getHexString() }), x, y, z, alongX ? ((x * 3 + z) % 2 < 1 ? 0 : Math.PI) : ((x + z * 3) % 2 < 1 ? Math.PI / 2 : -Math.PI / 2), [2.3, 1, 1], { solid: false });
    { const hw = 2, hd = 0.4, [x0, x1, z0, z1] = alongX ? [x - hw, x + hw, z - hd, z + hd] : [x - hd, x + hd, z - hw, z + hw];
      W.boxes.push({ x0, y0: y + 0.38, z0, x1, y1: y + 0.5, z1 }); W.boxes.push({ x0, y0: y, z0, x1, y1: y + 0.38, z1, tag: 'benchleg' });
      if (o.rail ?? true) { if (alongX) K.rail([[x0 + 0.1, y + 0.52, z], [x1 - 0.1, y + 0.52, z]], { hidden: true }); else K.rail([[x, y + 0.52, z0 + 0.1], [x, y + 0.52, z1 - 0.1]], { hidden: true }); } }
    W.benches.push({ x, y, z, alongX, view: o.view });
  };
  // a paved patch that follows the ground (sampled on the terrain grid so it sits flush)
  H.patch = (r, color, kind = 'walk', lift = 0.06) => {
    const pos = [], st = 8;
    const sx0 = Math.floor((r[0] - TER.x0) / st) * st + TER.x0, sz0 = Math.floor((r[1] - TER.z0) / st) * st + TER.z0;
    for (let x = sx0; x < r[2]; x += st) for (let z = sz0; z < r[3]; z += st) {
      const a = Math.max(x, r[0]), b = Math.min(x + st, r[2]), c = Math.max(z, r[1]), d = Math.min(z + st, r[3]);
      const mx0 = (a + b) / 2, mz0 = (c + d) / 2;      // (CELLAR is kept in the current frame: the record shop's opening)
      if (b - a < 0.05 || d - c < 0.05 || inHole((a + b) / 2, (c + d) / 2) || (mx0 > CELLAR[0] && mx0 < CELLAR[2] && mz0 > CELLAR[1] && mz0 < CELLAR[3]) || inCanal((a + b) / 2, (c + d) / 2)) continue;
      const P = (px, pz) => [px, terrainAt(px, pz) + lift, pz];
      // match the terrain's triangle split inside each grid cell: two triangles across the (x1, z0)–(x0, z1) diagonal,
      // as the terrain mesh has them (a fan round the middle didn't: where the ground bends inside a cell — the beach by
      // the docks — the sand came up through the paving in a saw-tooth)
      pos.push(...P(a, c), ...P(a, d), ...P(b, c), ...P(b, c), ...P(a, d), ...P(b, d));
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    B.add(g, null, color, kind, { outlineT: 0, edges: false });
  };
  // (gravel paths a shade darker than asked: from the air they read as white lines)
  const _pathC = new THREE.Color();
  H.path = (pts, width, color = '#cdbf9e', kind = 'gravel') => groundRibbon(B, pts, width, kind === 'gravel' ? '#' + _pathC.set(color).multiplyScalar(0.86).getHexString() : color, kind, 0.08, 3);
  // interaction: something that plays a note when you pass close
  H.sound = (x, y, z, r, kind, data = {}) => { W.sounds.push({ x, y, z, r, kind, cd: 0, ...data }); };
  H.spot = (key, x, z, r, extra = {}) => { const y = terrainAt(x, z); W.spots.push(Object.assign({ key, x, y, z, r, w: 0 }, extra)); };
  // a busker: a person, an instrument case, a little tune that grows as you come close
  H.busker = (inst, x, z, yaw = 0) => {
    const y0 = terrainAt(x, z), y = y0 + 0.3, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx;
    const col = { sax: '#e0a030', flute: '#3aa8c8', trumpet: '#e4572e', oud: '#a8508a', accordion: '#d83a3a', pan: '#35b08a' }[inst] || '#e4572e';
    // a little round stage on a bright rug, so you can spot them across a square
    K.cyl(x, y0 + 0.02, z, 2.3, 0.05, col, { outline: 0.02, seg: 18 });
    K.cyl(x, y0 + 0.05, z, 1.25, 0.25, '#f3ead8', { outline: 0.04, seg: 14 });
    H.standers([[x, z, yaw, y]], 'market');
    const put = (g, px, py, pz, c, rot) => { const m = new THREE.Matrix4(); if (rot) m.makeRotationFromEuler(new THREE.Euler(rot[0], rot[1] + yaw, rot[2], 'YXZ')); else m.makeRotationY(yaw); m.setPosition(x + fx * pz + rx * px, y + py, z + fz * pz + rz * px); B.add(g, m, c, 'plain', { outlineT: 0.03, edges: false }); };
    const CYL = (r, h, r2 = r) => new THREE.CylinderGeometry(r2, r, h, 8), BOX = (a, b, c) => new THREE.BoxGeometry(a, b, c);
    if (inst === 'sax') { put(CYL(0.07, 0.75), 0.08, 1.02, 0.36, '#e8b53a', [0.45, 0, 0.12]); put(CYL(0.17, 0.3, 0.07), 0.1, 0.7, 0.56, '#e8b53a', [-0.9, 0, 0]); put(CYL(0.035, 0.3), 0.06, 1.42, 0.22, '#2a2838', [0.9, 0, 0]); }
    else if (inst === 'flute') put(CYL(0.035, 0.85), 0.2, 1.47, 0.3, '#dfe6ee', [0, 0, Math.PI / 2]);
    else if (inst === 'trumpet') { put(CYL(0.045, 0.6), 0, 1.48, 0.55, '#f0c040', [Math.PI / 2, 0, 0]); put(CYL(0.16, 0.24, 0.05), 0, 1.48, 0.93, '#f0c040', [-Math.PI / 2, 0, 0]); put(BOX(0.12, 0.16, 0.2), 0, 1.42, 0.5, '#f0c040'); }
    else if (inst === 'oud') { put(new THREE.SphereGeometry(0.3, 8, 6), -0.12, 1.02, 0.36, '#b97a3e', [0, 0, 0]); put(BOX(0.08, 0.06, 0.7), 0.34, 1.2, 0.36, '#6a4324', [0, Math.PI / 2, -0.35]); put(CYL(0.1, 0.02), -0.12, 1.02, 0.6, '#3a2a22', [Math.PI / 2, 0, 0]); }
    else if (inst === 'accordion') { put(BOX(0.22, 0.5, 0.3), -0.3, 1.08, 0.4, '#d83a3a'); put(BOX(0.34, 0.46, 0.26), 0, 1.08, 0.4, '#f3ead8'); put(BOX(0.22, 0.5, 0.3), 0.3, 1.08, 0.4, '#d83a3a'); for (const k of [-0.1, 0, 0.1]) put(BOX(0.02, 0.48, 0.28), k, 1.08, 0.4, '#2a2838'); }
    else if (inst === 'pan') { put(CYL(0.42, 0.22, 0.46), 0, 1.0, 0.7, '#c9d2da', [0.25, 0, 0]); put(CYL(0.36, 0.02), 0, 1.1, 0.72, '#8e98a4', [0.25, 0, 0]); for (const sx of [-0.3, 0.3]) put(CYL(0.025, 0.95), sx, 0.47, 0.7, '#2a2838'); }
    // (one collider for the player and the instrument: a steel pan's bowl on its thin legs let you through)
    if (B.solidBox) B.solidBox(x + fx * 0.45, y + 0.75, z + fz * 0.45, 1.1, 1.5, 1.1, yaw, true);
    // the open case with coins, and a tall pennant
    const cx = x + fx * 2.0, cz = z + fz * 2.0;
    B.box(cx - 0.45, y0, cz - 0.25, cx + 0.45, y0 + 0.22, cz + 0.25, '#3a2a22', 'plain', { outlineT: 0.02, edges: false });
    B.box(cx - 0.4, y0 + 0.22, cz - 0.2, cx + 0.4, y0 + 0.25, cz + 0.2, '#f2c14e', 'plain', { outlineT: 0, edges: false });
    const px = x - fx * 1.5 + rx * 1.5, pz = z - fz * 1.5 + rz * 1.5;
    K.cyl(px, y0, pz, 0.06, 4.6, '#2a2838', { outline: 0.02, seg: 6 });
    for (let k = 0; k < 3; k++) put(BOX(0.9 - k * 0.22, 0.42, 0.04), 1.5 + 0.48 - k * 0.11, 4.0 - k * 0.45 - 0.3, -1.5, k % 2 ? '#f3ead8' : col);
    put(BOX(0.34, 0.5, 0.3), -1.2, 0.0, -0.5, '#2a2838'); put(BOX(0.26, 0.26, 0.02), -1.2, 0.02, -0.34, col);     // a little amp
    W.spots.push({ key: 'busk_' + inst, x, y: y0, z, r: 22, w: 0, busker: true });
    H.block(x, z, 3);
  };
  // a lettered sign board (two-sided): H.sign('CINEMA', x, y, z, yaw, width, height, background, ink)
  H.sign = (text, x, y, z, yaw = 0, w = 5, h = 1.2, bg = '#1b1a24', fg = '#ffe9b0', o = {}) => {
    const key = text + bg + fg, M = W.signMats2 || (W.signMats2 = {});
    const mat = M[key] || (M[key] = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(512, Math.max(64, Math.round(512 * h / w)), (c, cw, ch) => { c.fillStyle = bg; c.fillRect(0, 0, cw, ch); c.strokeStyle = fg; c.lineWidth = ch * 0.06; c.strokeRect(ch * 0.08, ch * 0.08, cw - ch * 0.16, ch - ch * 0.16); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; let fs = ch * 0.62; c.font = `700 ${fs}px ${FONT.body}`; const tw = c.measureText(text).width; if (tw > cw * 0.86) { fs *= cw * 0.86 / tw; c.font = `700 ${fs}px ${FONT.body}`; } c.fillText(text, cw / 2, ch / 2 + fs * 0.04); }).tex }));
    for (const side of (o.oneSide ? [0] : [0, 1])) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x + Math.sin(yaw) * (side ? -0.08 : 0.08), y, z + Math.cos(yaw) * (side ? -0.08 : 0.08)); m.rotation.y = yaw + (side ? Math.PI : 0); m.matrixAutoUpdate = false; m.updateMatrix(); (W.cellExtras || (W.cellExtras = [])).push({ mesh: m, x, z }); }
    if (!o.bare) B.add(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.12), new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), '#2a2838', 'plain', { outlineT: 0.04, edges: false });
  };
  // walking people (and standing ones); stored for the life system
  H.walkers = (paths, n, style) => W.npcs.push({ kind: 'walk', paths, n, style });
  H.standers = (pts, style) => W.npcs.push({ kind: 'stand', pts, style });
  return H;
}
// faceted look: forget the smooth normals (the batcher then computes one per face)
function flatGeo(g) { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('normal'); return n; }
// a triangular prism (roof), ridge along x if alongX
function prismGeo(w, h, d, alongX) {
  const g = new THREE.BufferGeometry(), hw = w / 2, hd = d / 2, v = [];
  if (alongX) { const A = [-hw, 0, -hd], Bq = [-hw, 0, hd], C = [-hw, h, 0], D = [hw, 0, -hd], E = [hw, 0, hd], Fv = [hw, h, 0]; v.push(...A, ...C, ...Bq, ...D, ...E, ...Fv, ...A, ...D, ...Fv, ...A, ...Fv, ...C, ...Bq, ...C, ...Fv, ...Bq, ...Fv, ...E); }
  else { const A = [-hw, 0, -hd], Bq = [hw, 0, -hd], C = [0, h, -hd], D = [-hw, 0, hd], E = [hw, 0, hd], Fv = [0, h, hd]; v.push(...A, ...Bq, ...C, ...D, ...Fv, ...E, ...A, ...C, ...Fv, ...A, ...Fv, ...D, ...Bq, ...E, ...Fv, ...Bq, ...Fv, ...C); }
  // every face wound to face outwards (they were inside out: from outside you saw through a roof to the inside of its far slope)
  for (let i = 0; i < v.length; i += 9) {
    const ax = v[i + 3] - v[i], ay = v[i + 4] - v[i + 1], az = v[i + 5] - v[i + 2], bx = v[i + 6] - v[i], by = v[i + 7] - v[i + 1], bz = v[i + 8] - v[i + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const cx = (v[i] + v[i + 3] + v[i + 6]) / 3, cy = (v[i + 1] + v[i + 4] + v[i + 7]) / 3 - h / 3, cz = (v[i + 2] + v[i + 5] + v[i + 8]) / 3;
    if (nx * cx + ny * cy + nz * cz < 0) for (let k = 0; k < 3; k++) { const t = v[i + 3 + k]; v[i + 3 + k] = v[i + 6 + k]; v[i + 6 + k] = t; }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const BIZ_PAL = ['#8fb7cc', '#d8d2c4', '#c9b28a', '#e6dfcf', '#7a9aa8', '#b9c7cf', '#d9a07a', '#e8c87a', '#9fbfb0', '#e4572e', '#2f8f9d', '#f2efe6'];

async function buildDistricts(K, S, F, step) {
  const H = districtKit(K, S, F); fillKit(H);
  // the canals and lakeshore first: their quays and promenades claim the ground the others avoid
  const laps = location.hash === '#laps', t0 = performance.now(), lap = (n) => laps && console.log('[districts] ' + n + ' ' + Math.round(performance.now() - t0) + 'ms');
  // the compact city: each old district's builders run in their own frame, moved as a block (xform.js)
  xfInstall(H);
  for (const rd of Object.values(PLAN.roads)) H.line(rd.path.pts, rd.width / 2 + 3.5);      // the streets (with their sidewalks): nothing is built on them
  H.reserve([LIDO.x0 - 2, LIDO.z0 - 2, LIDO.x1 + 18, LIDO.z1 + 2]);       // the lido (built after the lakeshore)
  { const P = PLAN_REAL.pond, m = P.r + 8; H.reserve([P.x - m, P.z - m, P.x + m, P.z + m]); }      // the pond and its banks: nothing else goes there
  const X = (g, ...f) => { xfRun(H, g, ...f); lap(g); };
  X('business', h => H.line([[VALLEY.x, VALLEY.z0], [VALLEY.x, VALLEY.z3]], VALLEY.rimHalf + 1));
  X('park', prePark); X('site', h => H.reserve(SITE)); X('tower', h => H.reserve(TOWER.block));
  buildCable(H); lap('cable car');
  // (the old strip south of the park — ball courts, allotments, paths on the straight canal's lines — is gone)
  buildSkatepark(H);          // (real coordinates)
  X('carousel', h => carousel(h, 250, 288, U.rng(2029)));      // (before the canal's houses take its lawn)
  buildCanals(H); lap('canals');           // (laid along the new canal: no frame)
  // (the old canal quarter's fill followed the straight canal: the winding canal's own rows replace it)
  await step('building the canal houses', 0.30);
  X('lake', buildLakeshore, fillLakeshore);
  buildLido(H);
  if (!Paint.on) shoreFoam(H);      // (painted: shore.js)
  buildIsland(H);          // (real coordinates, across the lake)
  X('garden', h => musicGarden(h, -500, 905, U.rng(2025)));
  await step('raising downtown', 0.36);
  X('business', buildBusiness, buildValley, fillBusiness);
  pocketParks(H, U.rng(3131)); lap('pocket parks');
  meadows(H, U.rng(4141)); lap('meadows');
  await step('setting up the market', 0.44);
  X('market', buildMarket, fillMarketPeople);
  await step('stacking the old town', 0.48);
  X('oldtown', buildOldTown, fillOldTown);
  await step('unloading the docks', 0.56);
  X('docks', buildDocks, fillDocks);
  buildContainerTrail(H);          // (real coordinates)
  // and on the sidewalks of the city's big streets, by district (they were empty: only downtown's side streets had people)
  for (const [k, rd] of Object.entries(PLAN_REAL.roads)) { const P = rd.path.pts, off = rd.width / 2 + 1.9;
    for (const s of [-1, 1]) { let run = [], key = null; const flush = () => { let L = 0; for (let i = 0; i < run.length - 1; i++) L += Math.hypot(run[i + 1][0] - run[i][0], run[i + 1][1] - run[i][1]); if (L > 40) H.walkers([run], Math.max(2, Math.round(L / (key === 'business' ? 30 : key === 'docks' ? 90 : 60))), key); run = run.slice(-1); };
      for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = P[i][0] - (b[1] - a[1]) / l * off * s, z = P[i][1] + (b[0] - a[0]) / l * off * s, d = districtAt(x, z), q = d ? d.key : 'park'; if (key && q !== key) flush(); key = q; run.push([x, z]); } flush(); } void k; }
  // people about the docks: along the quay, by the sheds, down the lanes between the stacks
  H.walkers([[[244, 494], [642, 494]], [[250, 470], [640, 470]], [[262, 300], [640, 300]], [[445, 290], [445, 490]], [[600, 290], [600, 490]]], 16, 'docks');
  for (const r of groundRibbon.log || []) H.line(r.pts, r.full / 2 + 1);      // (downtown's own streets too, now that they are down: trees came up in the middle of one)
  // the lawn in the metro loop's corner (where the skatepark used to be): a small park of scattered trees
  { const r = U.rng(6262);
    for (let i = 0; i < 500; i++) {
      const x = U.lerp(-340, -200, r()), z = U.lerp(130, 250, r());
      if (!H.clearOf(x - 3, z - 3, x + 3, z + 3, 1)) continue;
      if (r() < 0.45) continue;
      H.tree(x, z, { s: 0.8 + r() * 0.5, color: pick(r, ['#4f8f4a', '#5a9a4a', '#6fa85a']) }); H.reserve([x - 2, z - 2, x + 2, z + 2]);
    } }
  // the forest's western strip (out to the map's edge) was bare grass: woods, thinning out by the pond
  { const r = U.rng(5150);
    for (let i = 0; i < 2600; i++) {
      const x = U.lerp(-662, -560, r()), z = U.lerp(-780, 150, r());
      if (Math.hypot(x - PLAN_REAL.pond.x, z - PLAN_REAL.pond.z) < PLAN_REAL.pond.r + 20) continue;
      if (z > 40 && r() < 0.6) continue;
      if (!H.clearOf(x - 2, z - 2, x + 2, z + 2, 0.5)) continue;
      H.tree(x, z, { s: 0.8 + r() * 0.6, color: pick(r, ['#3f7a3a', '#4a8a42', '#356a34', '#5a9a4a']) });
      H.reserve([x - 1.5, z - 1.5, x + 1.5, z + 1.5]);
    } }
  X('park', buildPark, buildCrag, fillPark, h => wild(h, U.rng(2026)));
  X('obs', buildObservatory, fillObservatory);
  X('site', buildSite); X('tower', buildTower);
  vineyards(H, U.rng(2027));          // (laid out on the real outline: no frame)
  await step('planting the forest', 0.60);
  groves(H, U.rng(5353)); lap('groves');
  fillRoutes(H); broughtBack(H); lap('routes');
  // the elevated stations: a paved forecourt under each, along the line (they stood on bare lawn)
  for (const st of H.W.stations || []) {
    if (st.under || !st.p) continue;
    const ux = st.p.dx, uz = st.p.dz, vx = -uz, vz = ux, cx = st.p.x, cz = st.p.z, a = 40, b = 17;
    groundLayer(H.K.B, [[cx - ux * a - vx * b, cz - uz * a - vz * b], [cx + ux * a - vx * b, cz + uz * a - vz * b], [cx + ux * a + vx * b, cz + uz * a + vz * b], [cx - ux * a + vx * b, cz - uz * a + vz * b]], '#b9b2a4', 'paving', 3, 0.09);      // (over the vineyard's grass layer: at the same height they flickered)
  }
  buildJunctions(H.K); lap('junctions');
  streetFurniture(H); lap('street furniture');
  return H;
}

// ============================================================
//  BUSINESS — towers on the slope, busy streets, a parking garage
//  that spirals up to a hidden rooftop garden
// ============================================================
function buildBusiness(H) {
  const { K, W, B, F, S } = H, r = U.rng(101);
  const R = PLAN.byKey.business.rect;
  const xs = [-240, -116, 8, 132, 256, 396], zs = [-996, -870, -744, -618, -492, -366, -240, -114, 12, 138, 240];
  const street = 16, pal = BIZ_PAL;
  const cs = PLAN.stations.find(s => s.key === 'central').at;
  const plaza = [cs[0] - 70, cs[1] - 60, cs[0] + 70, cs[1] + 60];
  // streets: a grid laid on the slope, but not a perfect one — the north–south streets jog sideways
  // at some crossings (one street at a time), and an oblique avenue cuts up from the plaza
  const jog = xs.map((x, i) => zs.map((z, j) => {
    if (i === 0 || i === xs.length - 1 || i === 3 || j === zs.length - 1) return 0;        // edges, and the sky rail's street, stay put
    const z0 = zs[j], z1 = zs[j + 1]; if (i === 2 && z1 > plaza[1] - 20 && z0 < plaza[3] + 20) return 0;
    return r() < 0.4 ? (r() < 0.5 ? -1 : 1) * (6 + r() * 7) : 0;
  }));
  // the sunken street runs dead straight down its four blocks; the tower's and the building site's blocks keep their shape
  for (const j of [2, 3, 4, 5]) jog[1][j] = VALLEY.x - xs[1];
  jog[2][4] = 0; jog[1][7] = 0;
  const valleyRow = (j) => j >= 2 && j <= 5;
  W.bizStreets = [];
  // the sky rail (built later, in fill) drops from the garage roof across one block: keep that block's lots low
  const skyA = (() => { const sp = PLAN.spots.find(s => s.key === 'rooftop').at; return [sp[0] - 22 + 9.6, sp[1] + 30]; })(), skyB = [132, PLAN.spots.find(s => s.key === 'rooftop').at[1] + 60];
  const underSkyRail = (x0, z0, x1, z1) => { for (let t = 0; t <= 1; t += 0.05) { const x = U.lerp(skyA[0], skyB[0], t), z = U.lerp(skyA[1], skyB[1], t); if (x > x0 - 5 && x < x1 + 5 && z > z0 - 5 && z < z1 + 5) return true; } return false; };
  W.walkLines = W.walkLines || [];
  for (let i = 1; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    if (xs[i] === 132) continue;           // (the compact city's main street runs here)
    const x = xs[i] + jog[i][j], za = j === 0 ? R[1] + 4 : zs[j] - street / 2, zb = j === zs.length - 2 ? R[3] - 4 : zs[j + 1] + street / 2;
    // (north of downtown the metro runs in a cutting: the street crosses it on a bridge)
    const cut = j === 0 ? cuttingSpan(W.metro, x, za, zb) : null;
    for (const [a, b] of (cut ? [[za, cut[0]], [cut[1], zb]] : [[za, zb]])) { groundRibbon(B, [[x, a], [x, b]], street + 6, '#c8c1b4', 'walk', 0.07); const P = groundRibbon(B, [[x, a === za && j > 0 ? a + 2 : a], [x, b === zb && j < zs.length - 2 ? b - 2 : b]], street - 4, '#5a5868', 'road', 0.1); roadDashes(B, P); }      // (its asphalt stops at the far kerb of the street it runs into)
    if (cut) { deckBridge(H, x, cut[0], x, cut[1], street + 6, { piers: [0.2, 0.8], lamps: false }); H.reserve([x - 14, cut[0] - 2, x + 14, cut[1] + 2]); }
    W.walkLines.push([[x - street / 2 - 1, za + 4], [x - street / 2 - 1, zb - 4]], [[x + street / 2 + 1, za + 4], [x + street / 2 + 1, zb - 4]]);
    W.bizStreets.push({ x, z0: za, z1: zb });
  }
  for (const z of zs.slice(1, -1)) { if (z === -492) continue;      /* (the cross street runs here) */
    // (cut short by a place — the plaza, the building site — it ends on the last street before it: a stub of a few metres with a zebra across it led nowhere)
    const jz = zs.indexOf(z), across = [VALLEY.x]; for (let i = 1; i < xs.length - 1; i++) across.push(xs[i] + jog[i][jz - 1], xs[i] + jog[i][jz]);
    { let bd = 1e9, bx = 0; for (const [x, q] of PLAN_REAL.roads.main.path.pts) if (Math.abs(q - XF.dz - z) < bd) { bd = Math.abs(q - XF.dz - z); bx = x - XF.dx; } if (bd < 6) across.push(bx); }
    const toStreet = ([a, b]) => { for (const c of across) if (a > R[0] + 5 && c > a - 1 && c - a < 27) { a = c + 7; break; } for (const c of across) if (b < R[2] - 5 && c < b + 1 && b - c < 27) { b = c - 7; break; } return [a, b]; };
    for (const [a, b] of cutSpans(VALLEY.bridges.includes(z) ? [[R[0] + 4, VALLEY.x - VALLEY.rimHalf], [VALLEY.x + VALLEY.rimHalf, R[2] - 4]] : [[R[0] + 4, R[2] - 4]], placeRects().filter(q => z + street / 2 > q[1] && z - street / 2 < q[3]).map(q => [q[0], q[2]])).map(toStreet)) { if (b - a < 4) continue; groundRibbon(B, [[a, z], [b, z]], street + 6, '#c8c1b4', 'walk', 0.07); groundRibbon(B, [[a, z], [b, z]], street - 4, '#5a5868', 'road', 0.1); } W.walkLines.push([[R[0] + 10, z - street / 2 - 1], [R[2] - 10, z - street / 2 - 1]]); }
  // (the sunken street is wider: its sidewalks run along its walls)
  H.walkers([-1, 1].map(s => [[VALLEY.x + s * 13.7, VALLEY.z0 + 4], [VALLEY.x + s * 13.7, VALLEY.z3 - 4]]), 34, 'business');
  // (the old oblique avenue up to Hilltop is gone: the compact city's old town has its own streets)
  if (xfKept(...plaza)) { H.patch(plaza, '#d8cfbf', 'tiles', 0.09); H.reserve(plaza); }      // (in the compact city only a strip of it was left, half of it inside the building site's fence)
  // fountain in the plaza
  const fx = cs[0] + 40, fz = cs[1] + 32, fy = terrainAt(fx, fz);
  K.cyl(fx, fy - 0.2, fz, 6, 0.8, '#bdb4a4', { outline: 0.08, seg: 24 }); K.cyl(fx, fy - 0.2, fz, 1.0, 2.6, '#bdb4a4', { outline: 0.06, seg: 12 });
  W.boxes.push({ x0: fx - 5, y0: fy - 1, z0: fz - 5, x1: fx + 5, y1: fy + 0.6, z1: fz + 5, tag: 'fountain' });
  W.fountains = [{ x: fx, y: fy + 2.6, z: fz }];
  H.sound(fx, fy + 1, fz, 7, 'fountain');
  for (let a = 0; a < 6; a++) H.bench(fx + Math.cos(a) * 11, fz + Math.sin(a) * 11, Math.abs(Math.cos(a)) < 0.5);
  H.busker('sax', fx - 14, fz + 20, Math.PI / 2);
  // the rooftop garden: a car park with ramps up to a roof full of plants
  const sp = PLAN.spots.find(s => s.key === 'rooftop').at;
  buildGarage(H, sp[0] - 22, sp[1] - 16, sp[0] + 22, sp[1] + 16);
  // blocks (a landmark that finds no lot on its own block moves on to the next block that has room)
  const waiting = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    let bx0 = xs[i] + jog[i][j] + street / 2 + 5, bx1 = xs[i + 1] + jog[i + 1][j] - street / 2 - 5; const bz0 = zs[j] + street / 2 + 5, bz1 = zs[j + 1] - street / 2 - 5;
    // (the blocks either side of the sunken street stand back behind the walks along its rims)
    if (valleyRow(j) && i === 0) bx1 = VALLEY.x - VALLEY.rimHalf - 4; if (valleyRow(j) && i === 1) bx0 = VALLEY.x + VALLEY.rimHalf + 7;
    if (bx1 - bx0 < 20 || bz1 - bz0 < 20) continue;
    let land = BIZ_LAND[i + ',' + j] || null; const own = !!land;
    // centrality: taller near Central and the middle of the district
    const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, core = Math.exp(-Math.hypot(cx - 60, cz + 280) / 520);
    // split into lots
    const lots = [];
    if (r() < 0.35) lots.push([bx0, bz0, bx1, bz1]);
    else { const mx = U.lerp(bx0, bx1, 0.4 + r() * 0.2), mz = U.lerp(bz0, bz1, 0.4 + r() * 0.2); lots.push([bx0, bz0, mx - 4, mz - 4], [mx + 4, bz0, bx1, mz - 4], [bx0, mz + 4, mx - 4, bz1], [mx + 4, mz + 4, bx1, bz1]); }
    for (let [x0, z0, x1, z1] of lots) {
      if (x1 - x0 < 12 || z1 - z0 < 12) continue;
      // a lot that brushes a street's or the line's clearance first gives up a few metres along its edges
      if (!H.clearOf(x0, z0, x1, z1, 4)) for (const ins of [2, 4, 6, 8]) { if (x1 - x0 - 2 * ins < 14 || z1 - z0 - 2 * ins < 14) break; if (H.clearOf(x0 + ins, z0 + ins, x1 - ins, z1 - ins, 4)) { x0 += ins; z0 += ins; x1 -= ins; z1 -= ins; break; } }
      if (inPlace(x0, z0, x1, z1)) continue;
      if (!xfInside(x0, z0, x1, z1, 4)) continue;       // (clear of the ring street round downtown: the shape already stops at its sidewalk)
      const faces = []; if (x0 === bx0 && i > 0) faces.push('w'); if (x1 === bx1 && i < xs.length - 2) faces.push('e'); if (z0 === bz0 && j > 0) faces.push('n'); if (z1 === bz1 && j < zs.length - 2) faces.push('s');
      if (underSkyRail(x0, z0, x1, z1)) { for (let k = 0; k < 3; k++) { const tx = U.lerp(x0, x1, r()), tz = U.lerp(z0, z1, r()); if (H.clearOf(tx - 2, tz - 2, tx + 2, tz + 2, 1)) H.tree(tx, tz, { s: 0.8, color: '#4f9a52' }); } continue; }
      if (!H.clearOf(x0, z0, x1, z1, 4)) {
        // cut by the avenue: build on whichever corner still fits, plant the rest
        const halves = [[x0, z0, (x0 + x1) / 2 - 2, (z0 + z1) / 2 - 2], [(x0 + x1) / 2 + 2, z0, x1, (z0 + z1) / 2 - 2], [x0, (z0 + z1) / 2 + 2, (x0 + x1) / 2 - 2, z1], [(x0 + x1) / 2 + 2, (z0 + z1) / 2 + 2, x1, z1]];
        let built = 0;
        for (const q of halves) if (q[2] - q[0] >= 12 && q[3] - q[1] >= 12 && H.clearOf(q[0], q[1], q[2], q[3], 3)) { bizBuilding(H, q[0], q[1], q[2], q[3], 12 + r() * 16 + core * (25 + r() * 40), r); H.reserve(q); built++; }
        if (built) { for (let k = 0; k < 4; k++) { const tx = U.lerp(x0, x1, r()), tz = U.lerp(z0, z1, r()); if (H.clearOf(tx - 2, tz - 2, tx + 2, tz + 2, 1)) { H.tree(tx, tz, { s: 0.8, color: '#4f9a52' }); H.reserve([tx - 2, tz - 2, tx + 2, tz + 2]); } } continue; }
        // too close to the viaduct: a small pavilion or trees instead
        if (H.clearOf(x0 + 6, z0 + 6, x1 - 6, z1 - 6, 1) && r() < 0.5) H.bldg(x0 + 6, z0 + 6, x1 - 6, z1 - 6, 6 + r() * 4, pick(r, pal), { trim: '#2a2838' });
        else for (let k = 0; k < 3; k++) { const tx = U.lerp(x0, x1, r()), tz = U.lerp(z0, z1, r()); if (H.clearOf(tx - 2, tz - 2, tx + 2, tz + 2, 1)) H.tree(tx, tz, { s: 0.8, color: '#4f9a52' }); }
        continue;
      }
      const tall = 14 + r() * 20 + core * (40 + r() * 70);
      let lm = null; if (x1 - x0 > 22 && z1 - z0 > 22 && faces.includes('s')) { if (land) { lm = land; land = null; } else if (!own && waiting.length) lm = waiting.shift(); }
      bizBuilding(H, x0, z0, x1, z1, tall, r, { faces, land: lm });
    }
    if (land) waiting.push(land);
    // street trees + lamps along the block edges
    for (let t = bz0 + 6; t < bz1 - 4; t += 18) {
      if (H.clearOf(bx0 - 7, t - 1, bx0 - 5, t + 1, 0)) H.tree(bx0 - 6, t, { s: 0.75, color: '#5aa35a', color2: '#4a8f4a' });
      if (H.clearOf(bx0 - 7, t + 7, bx0 - 5, t + 10, 0)) H.lamp(bx0 - 6, t + 9);
    }
  }
  // people: lots of them, walking the sidewalks
  H.walkers(W.walkLines, 140, 'business');
  // music points: the district's crowd percussion lives on the sidewalks (see life)
}
// downtown's empty lots (cut by the ring street, the cable car's corridor, the sky rail) were bare paving:
// each big enough gap becomes a pocket park — a lawn, trees, benches round it, a path across (real coordinates)
function pocketParks(H, r) {
  const S = PLAN_REAL.byKey.business.shape, done = [], W = H.W;
  // (downtown's buildings aren't all in the placement grid: check what really stands there too)
  const BG = makeGrid(32); for (const b of W.boxes) if (!b.dyn && b.y1 - b.y0 > 0.4) BG.add(b, b.x0, b.z0, b.x1, b.z1);
  const _q = [], solid = (x0, z0, x1, z1) => BG.query(x0, z0, x1, z1, _q).some(b => x1 > b.x0 && x0 < b.x1 && z1 > b.z0 && z0 < b.z1 && b.y1 > terrainAt((x0 + x1) / 2, (z0 + z1) / 2) + 0.4);
  const onWalk = (x0, z0, x1, z1) => (W.walkLines || []).some(P => segDist(P, (x0 + x1) / 2, (z0 + z1) / 2) < Math.max(x1 - x0, z1 - z0) / 2 + 1.5);
  const clear = (x0, z0, x1, z1, pad = 0) => H.clearOf(x0, z0, x1, z1, pad) && !solid(x0 - pad, z0 - pad, x1 + pad, z1 + pad) && !onWalk(x0 - pad, z0 - pad, x1 + pad, z1 + pad);
  for (let z = -200; z <= 210; z += 6) for (let x = -250; x <= 220; x += 6) {
    if (shapeDist(S, x, z) > -10) continue;
    if (done.some(([px, pz]) => Math.hypot(px - x, pz - z) < 34)) continue;
    if (!clear(x - 13, z - 13, x + 13, z + 13, 0)) continue;
    // grow it while it stays clear (up to 20 m each way)
    let hw = 13; while (hw < 20 && clear(x - hw - 2, z - hw - 2, x + hw + 2, z + hw + 2, 0) && shapeDist(S, x, z) < -hw - 2) hw += 2;
    done.push([x, z]);
    const y = terrainAt(x, z);
    H.blob(x, z, hw - 1.5, hw - 1.5, '#74a556', 'grass', 0.09, done.length * 7);
    H.path([[x - hw + 1, z + (r() - 0.5) * hw], [x + (r() - 0.5) * 4, z + (r() - 0.5) * 4], [x + hw - 1, z + (r() - 0.5) * hw]], 2.6, '#d8cdb5');
    for (let k = 0; k < 5 + Math.floor(hw / 4); k++) {
      const a = r() * Math.PI * 2, d = (0.35 + r() * 0.5) * (hw - 3), tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d;
      if (!clear(tx - 1.5, tz - 1.5, tx + 1.5, tz + 1.5, 0)) continue;
      H.tree(tx, tz, { s: 0.85 + r() * 0.5, color: pick(r, ['#4f9a52', '#5aa35a', '#6fb25e', '#3f8a4a']) }); H.reserve([tx - 1.5, tz - 1.5, tx + 1.5, tz + 1.5]);
    }
    for (const [bx, bz, ax] of [[x, z - hw + 2.5, true], [x, z + hw - 2.5, true], [x - hw + 2.5, z, false], [x + hw - 2.5, z, false]]) if (r() < 0.7 && clear(bx - 1.5, bz - 1.5, bx + 1.5, bz + 1.5, 0)) H.bench(bx, bz, ax, { color: '#5a4a3a' });
    H.lamp(x + hw - 2, z - hw + 2, { sound: false }); H.lamp(x - hw + 2, z + hw - 2, { sound: false });
    H.walkers([[[x - hw + 1, z], [x, z], [x + hw - 1, z]]], 3, 'business');
    H.reserve([x - hw, z - hw, x + hw, z + hw]);
    void y;
  }
}
// two big bare lawns: the lakeshore's west of the ferris wheel (a park: a path from the cable car to the
// carousel, clumps of trees, benches) and the one south of the old town between its roads (an orchard)
function meadows(H, r) {
  // (the lakeshore's lawn is reserved as a whole: only the hard obstacles count there, and what this adds)
  const mine = [], free = (x0, z0, x1, z1) => !inCanal((x0 + x1) / 2, (z0 + z1) / 2) && Object.values(PLAN.roads).every(rd => pathDist(rd.path, (x0 + x1) / 2, (z0 + z1) / 2, 40).d > rd.width / 2 + 6) && !mine.some(q => x1 > q[0] && x0 < q[2] && z1 > q[1] && z0 < q[3]) && !(W2 => W2.boxes.some(b => x1 > b.x0 && x0 < b.x1 && z1 > b.z0 && z0 < b.z1 && b.y1 > terrainAt((x0 + x1) / 2, (z0 + z1) / 2) + 0.3))(H.W);
  const clump = (cx, cz, n, rad, cols, s0 = 0.9) => { for (let k = 0; k < n; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!free(x - 2, z - 2, x + 2, z + 2) || segDist(P0, x, z) < 4) continue; mine.push([x - 1.6, z - 1.6, x + 1.6, z + 1.6]); H.tree(x, z, { s: s0 + r() * 0.5, color: pick(r, cols) }); H.reserve([x - 1.6, z - 1.6, x + 1.6, z + 1.6]); } };
  // the lakeshore
  const P0 = [[CABLE.A[0] + 14, CABLE.A[1] - 4], [-470, 462], [-410, 460], [-362, 466]];      // (clear of the canal quarter's last row of houses)
  { const P = P0;
    if (P.every(([x, z]) => !inCanal(x, z))) {
      H.path(P, 3, '#d8cdb5'); H.line(P, 2.5); H.walkers([P], 8, 'lake');
      for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], mx = (ax + bx) / 2, mz = (az + bz) / 2; if (free(mx - 1.5, mz + 2, mx + 1.5, mz + 4)) { H.bench(mx, mz + 3, true, { color: '#5a4a3a' }); mine.push([mx - 1.5, mz + 2, mx + 1.5, mz + 4]); } }
      for (const [cx, cz] of [[-540, 430], [-500, 420], [-455, 480], [-430, 420], [-395, 485], [-380, 428], [-520, 495], [-470, 425], [-420, 470], [-545, 465]]) clump(cx, cz, 12, 11, ['#4f8f4a', '#5a9a4a', '#6fa85a', '#3f7a3a'], 1.1);
    } }
  // allotments on two of the big lawns by downtown (west, under the metro; south-west, towards the canal quarter):
  // plots with beds of vegetables, a low fence, a shed now and then, someone bent over the beans
  for (const [ax0, az0, ax1, az1] of [[-232, 122, -142, 192], [-300, 36, -236, 112]]) {
    for (let x = ax0; x + 18 < ax1; x += 21) for (let z = az0; z + 13 < az1; z += 16) {
      if (!H.clearOf(x - 1, z - 1, x + 19, z + 14, 0.5) || !free(x, z, x + 18, z + 13)) continue;
      const y0 = terrainAt(x + 9, z + 6.5);
      if (Math.abs(terrainAt(x, z) - terrainAt(x + 18, z + 13)) > 2.5) continue;      // (not on a steep bit)
      for (let k = 0; k < 4; k++) H.put(H.SH.BOX, x + 2.5 + k * 4.3, terrainAt(x + 2.5 + k * 4.3, z + 6.5) + 0.1, z + 6.5, 2.8, 0.22, 10, pick(r, ['#6a4a32', '#5a8a3a', '#6a4a32', '#7a9a4a']), 'plain', 0);
      for (let k = 0; k < 8; k++) { const bx = x + 2.5 + (k % 4) * 4.3, bz = z + 3.5 + Math.floor(k / 4) * 6; H.put(H.SH.ICO, bx, terrainAt(bx, bz) + 0.35, bz, 0.8, 0.4, 1.8, pick(r, ['#4f8a4a', '#6fa85a', '#8aa04a', '#c4523a']), 'flat', 0); }
      // a low picket fence round the plot, a gap for the gate
      for (const [fx0, fz0, fx1, fz1] of [[x, z, x + 18, z], [x, z + 13, x + 8, z + 13], [x + 10, z + 13, x + 18, z + 13], [x, z, x, z + 13], [x + 18, z, x + 18, z + 13]]) {
        const L = Math.hypot(fx1 - fx0, fz1 - fz0), mx = (fx0 + fx1) / 2, mz = (fz0 + fz1) / 2, along = fz0 === fz1;
        H.put(H.SH.BOX, mx, terrainAt(mx, mz) + 0.45, mz, along ? L : 0.08, 0.9, along ? 0.08 : L, '#e8e2d4', 'plain', 0.015);
      }
      if (r() < 0.45) H.put(H.SH.BOX, x + 15.5, y0 + 1.1, z + 10.5, 2.4, 2.2, 2.2, pick(r, ['#8a6a4a', '#5a7a8a', '#a05a4a', '#6a8a5a']), 'wood', 0.04);
      if (r() < 0.5) H.standers([[x + 3 + r() * 10, z + 3 + r() * 7, r() * 6]], 'park');
      H.reserve([x - 1, z - 1, x + 19, z + 14]); mine.push([x, z, x + 18, z + 13]);
    }
  }
  // the orchard: rows of small blossoming trees on the lawn between the old town's roads
  for (let x = 96; x <= 172; x += 9) for (let z = -300; z <= -236; z += 8) {
    const tx = x + (r() - 0.5) * 1.5, tz = z + (r() - 0.5) * 1.5;
    if (!H.clearOf(tx - 3, tz - 3, tx + 3, tz + 3, 1) || r() < 0.12) continue;
    const sc = 0.6 + r() * 0.2, col = pick(r, ['#f2c6d4', '#f7e6ee', '#7fb25a', '#e8b0c4']);
    H.tree(tx, tz, { s: sc, h: 2.6, color: col, single: true }); H.reserve([tx - 1.5, tz - 1.5, tx + 1.5, tz + 1.5]);
    // blossom: specks of white and deep pink over the crown, a few fallen petals on the grass (a plain pink ball read
    // as a boulder, a grey one at night)
    if (col !== '#7fb25a') { const ty = terrainAt(tx, tz), R0 = 2.6 * sc, cy = ty + 2.6 * sc + R0 * 0.55, rb = U.rng((tx * 31 + tz * 17) | 0);
      for (let k = 0; k < 16; k++) { const a = rb() * 6.28, e = -0.2 + rb() * 1.5, d = R0 * 0.86;
        H.put(H.SH.ICO, tx + Math.cos(a) * Math.cos(e) * d, cy + Math.sin(e) * d * 0.85, tz + Math.sin(a) * Math.cos(e) * d, 0.2, 0.17, 0.2, k % 3 ? '#fbeef3' : '#e2709a', 'flat', 0); }
      for (let k = 0; k < 7; k++) { const a = rb() * 6.28, d = 0.8 + rb() * 2.2; H.put(H.SH.ICO, tx + Math.cos(a) * d, ty + 0.03, tz + Math.sin(a) * d, 0.16, 0.03, 0.16, k % 2 ? '#f7d6e2' : '#ffffff', 'flat', 0); } }
  }
}
// is (x, z) in the vineyards, or within m of them? (groves stay out: trees stood among the vines)
function nearVines(x, z, m) {
  const P = PLAN.vineyards; if (!P) return false;
  let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; }
  if (c) return true;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = U.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < m) return true; }
  return false;
}
// the big bare slopes between the summit, downtown and the old town: groves of trees here and there, a few lone ones
function groves(H, r) {
  const W = H.W, BG = makeGrid(32); for (const b of W.boxes) if (!b.dyn && b.y1 - b.y0 > 0.3) BG.add(b, b.x0, b.z0, b.x1, b.z1);
  const _q = [], mine = [];
  const free = (x, z, rad) => H.clearOf(x - rad, z - rad, x + rad, z + rad, 1) && !inCanal(x, z) && !mine.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6)
    && !BG.query(x - rad - 1, z - rad - 1, x + rad + 1, z + rad + 1, _q).some(b => x + rad + 1 > b.x0 && x - rad - 1 < b.x1 && z + rad + 1 > b.z0 && z - rad - 1 < b.z1)
    && Object.values(PLAN.roads).every(rd => pathDist(rd.path, x, z, 40).d > rd.width / 2 + 6) && shapeDist(PLAN_REAL.byKey.business.shape, x, z) > 6 && !nearVines(x, z, 8);
  const cols = ['#4f8f4a', '#5a9a4a', '#6fa85a', '#3f7a3a', '#7aa85a'];
  let n = 0;
  for (const [x0, z0, x1, z1, k0] of [[-200, -560, -30, -215, 26], [-20, -470, 200, -215, 30], [-250, 215, 200, 280, 10], [644, 200, 760, 500, 16]]) {
    let k = k0;
    for (let i = 0; i < k0 * 6 && i < 400; i++) {
      const cx = U.lerp(x0, x1, r()), cz = U.lerp(z0, z1, r());
      if (!free(cx, cz, 6)) continue;
      const m = 4 + Math.floor(r() * 7), rad = 5 + r() * 6;
      for (let j = 0; j < m; j++) { const a = r() * 6.283, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!free(x, z, 1.5)) continue; H.tree(x, z, { s: 0.9 + r() * 0.6, color: pick(r, cols) }); mine.push([x, z]); H.reserve([x - 1.4, z - 1.4, x + 1.4, z + 1.4]); n++; }
      if (--k <= 0) break;
    }
  }
  return n;
}
// the lake's edge: the waterline drawn by the terrain grid is angular up close; a line of foam on the water and a
// band of wet sand along it follow the real waterline smoothly (found every 2 m by searching where the ground
// meets the water). Not under the lido's deck, nor along the docks' quay wall.
function shoreFoam(H) {
  const B = H.K.B, pts = [];
  const wl = (x) => { let a = shoreZ(x) - 10, b = shoreZ(x) + 60; if (terrainAt(x, a) < 0.02 || terrainAt(x, b) > 0) return null; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (terrainAt(x, m) > 0) a = m; else b = m; } return (a + b) / 2; };
  const runs = []; let run = [];
  for (let x = TER.x0 + 2; x < 172; x += 2) {
    const z = (x > LIDO.x0 - 4 && x < LIDO.x1 + 18) ? null : wl(x);
    if (z === null || (run.length && Math.abs(z - run[run.length - 1][1]) > 4)) { if (run.length > 1) runs.push(run); run = []; if (z === null) continue; }
    run.push([x, z]);
  }
  if (run.length > 1) runs.push(run);
  const smooth = (R) => R.map((p, i) => { let s = 0, n = 0; for (let k = -2; k <= 2; k++) { const q = R[i + k]; if (q) { s += q[1]; n++; } } return [p[0], s / n]; });
  for (const R0 of runs) {
    const R = smooth(R0), foam = [], wet = [];
    for (let i = 0; i < R.length - 1; i++) {
      const [ax, az] = R[i], [bx, bz] = R[i + 1];
      // foam: flat on the water, from just inside the shore out 1.4 m
      const f = (x, z) => [x, 0.035, z];
      foam.push(...f(ax, az - 0.4), ...f(ax, az + 1.0), ...f(bx, bz + 1.0), ...f(ax, az - 0.4), ...f(bx, bz + 1.0), ...f(bx, bz - 0.4));
      // wet sand: a darker band on the land side, draped on the ground
      const g = (x, z) => [x, Math.max(terrainAt(x, z), 0) + 0.05, z];
      for (let k = 0; k < 2; k++) { const z0 = -3.2 + k * 1.6, z1 = z0 + 1.6; wet.push(...g(ax, az + z0), ...g(ax, az + z1), ...g(bx, bz + z1), ...g(ax, az + z0), ...g(bx, bz + z1), ...g(bx, bz + z0)); }
    }
    for (const [arr, col, kind] of [[foam, '#eef7f4', 'paint'], [wet, '#b39a68', 'plain']]) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); geo.computeVertexNormals();
      if (geo.attributes.normal.getY(0) < 0) { const a = geo.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } geo.computeVertexNormals(); }
      B.add(geo, null, col, kind, { outlineT: 0, edges: false });
    }
  }
}
// distance from (x, z) to a polyline
function segDist(P, x, z) { let d = 1e9; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, t = U.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; }
// spans [a, b] with the intervals in `holes` taken out (a street stops at a place's edge: the Twist's plaza, the building site)
function cutSpans(spans, holes) {
  let out = spans;
  for (const [h0, h1] of holes) out = out.flatMap(([a, b]) => h1 <= a || h0 >= b ? [[a, b]] : [[a, h0], [h1, b]].filter(([c, d]) => d - c > 6));
  return out;
}
// where the metro's cutting crosses a north–south street: the stretch of street to carry on a bridge
function cuttingSpan(M, x, za, zb) {
  let lo = 1e9, hi = -1e9;
  for (const q of M.pts) { const p = { x: q.x - XF.dx, z: q.z - XF.dz }; if (!q.bored && Math.abs(p.x - x) < 13 && p.z > za && p.z < zb && q.g > q.y + 3) { lo = Math.min(lo, p.z); hi = Math.max(hi, p.z); } }      // (the line is real, the street in its district's frame)
  return lo > hi ? null : [Math.max(za + 2, lo - 25), Math.min(zb - 2, hi + 25)];
}
// one business lot: a podium and a tower of one of several kinds, with something on the roof
function bizBuilding(H, x0, z0, x1, z1, tall, r, o = {}) {
  const { K, W, B, F } = H, pal = BIZ_PAL;
  const put = H.put;
  const col = pick(r, pal), trim = pick(r, ['#2a2838', '#e8e2d4', '#c9a24a', '#14101f', '#8a8fa8']);
  // what the building does at street level: its own little generator, so the skyline above stays what it was
  const sr = U.rng(((x0 * 73 + z0 * 131) | 0) ^ 0x9e37), faces = o.faces || [];
  for (let k = 0; k < 3; k++) sr();
  const style = o.land ? LAND_STYLE[o.land] : pick(sr, ['band', 'band', 'arcade', 'arcade', 'pilotis', 'lobby', 'lobby', 'steps', 'corner', 'setback']);
  const pod = bizPodium(H, x0, z0, x1, z1, (o.land === 'diner' ? 5 : 6) + r() * 5, pick(r, ['#d9d3c4', '#c8bfae', '#b5a993', '#e6dfd0', '#a8a49a']), style, sr, faces, o.land);
  if (o.land) bizLandmark(H, o.land, pod, faces, sr); else bizShop(H, pod, faces, sr);
  // the Twist must stay the tallest thing in the city: every body stops well under its sky deck, masts and spires too
  const capTop = TOWER.y + TOWER.deckH - 10; tall = Math.max(8, Math.min(tall, capTop - pod.top));
  const orn = (yy, h) => yy + h <= capTop + 4;      // may an ornament of this height stand on a roof at yy?
  W.bizTop = Math.max(W.bizTop || 0, pod.top + tall);
  [x0, z0, x1, z1] = pod.box;
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  let y = pod.top, top = y;
  const ix0 = x0 + 3, iz0 = z0 + 3, ix1 = x1 - 3, iz1 = z1 - 3, iw = ix1 - ix0, id = iz1 - iz0;
  const t = r(), big = tall > 45;
  const crownRoof = (rx0, rz0, rx1, rz1, yy) => {
    const q = r();
    if (q < 0.25) { put(H.SH.BOX, (rx0 + rx1) / 2, yy + 1.6, (rz0 + rz1) / 2, (rx1 - rx0) * 0.4, 3.2, (rz1 - rz0) * 0.4, '#d9d4ea', 'plain', 0.05); }
    else if (q < 0.45) { const tx = rx0 + 3, tz = rz0 + 3; for (const [a, b] of [[0, 0], [2, 0], [0, 2], [2, 2]]) put(H.SH.BOX, tx + a, yy + 1, tz + b, 0.15, 2, 0.15, '#5a4a3a', 'plain', 0); K.cyl(tx + 1, yy + 2, tz + 1, 1.4, 2.6, '#8a6a4a', { kind: 'wood', outline: 0.04, seg: 10 }); B.add(new THREE.ConeGeometry(1.5, 0.9, 10), new THREE.Matrix4().makeTranslation(tx + 1, yy + 5.05, tz + 1), '#5a4a3a', 'plain', { outlineT: 0.03, edges: false }); }
    else if (q < 0.6) { for (let k = 0; k < 4; k++) put(H.SH.BOX, U.lerp(rx0 + 2, rx1 - 2, (k + 0.5) / 4), yy + 0.6, (rz0 + rz1) / 2, (rx1 - rx0) / 4 - 0.8, 0.08, (rz1 - rz0) * 0.6, '#2f4a6a', 'plain', 0.02, 0); }
    else if (q < 0.75) { B.box(rx0 + 1, yy, rz0 + 1, rx1 - 1, yy + 0.3, rz1 - 1, '#6a9a52', 'plain', { outlineT: 0.02, edges: false }); for (let k = 0; k < 3; k++) H.tree(U.lerp(rx0 + 3, rx1 - 3, r()), U.lerp(rz0 + 3, rz1 - 3, r()), { y: yy + 0.3, s: 0.5, h: 2, color: '#5aa35a', far: false }); }
    else K.ac((rx0 + rx1) / 2 + (r() - 0.5) * 4, (rz0 + rz1) / 2 + (r() - 0.5) * 4, yy, 3, 1.6, 3, '#e9e4f5');
  };
  const fins = (bx0, bz0, bx1, bz1, yy0, yy1, c) => {
    for (let x = bx0 + 1.5; x < bx1 - 1; x += 3) for (const z of [bz0, bz1]) put(H.SH.BOX, x, (yy0 + yy1) / 2, z, 0.3, yy1 - yy0, 0.7, c, 'plain', 0.02);
    for (let z = bz0 + 1.5; z < bz1 - 1; z += 3) for (const x of [bx0, bx1]) put(H.SH.BOX, x, (yy0 + yy1) / 2, z, 0.7, yy1 - yy0, 0.3, c, 'plain', 0.02);
  };
  if (big && t < 0.22 && iw > 14 && id > 14) {
    // a round tower (glass bands), a thin crown ring and a drum on top
    const rad = Math.min(iw, id) / 2 - 1;
    const rk = r() < 0.6 ? 'tower' : 'grid'; K.cyl(cx, y - 0.2, cz, rad, tall, col, { kind: rk, seg: 24, outline: 0.16 });
    // a round tower's footprint, as three boxes (a plus and a square) so walls and camera both respect it
    for (const [a, b] of [[0.7, 0.7], [0.95, 0.3], [0.3, 0.95]]) W.boxes.push({ x0: cx - rad * a, y0: y - 1, z0: cz - rad * b, x1: cx + rad * a, y1: y + tall, z1: cz + rad * b, tag: 'tower' });
    // and its wall as a ring of short pieces (the three boxes left notches 1–2 m deep where they meet: you skated into the glass)
    { const n = Math.ceil(2 * Math.PI * rad / 1.2), rr = rad * Math.cos(Math.PI / 24) - 0.25;
      for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2, px = cx + Math.cos(a) * rr, pz = cz + Math.sin(a) * rr, hl = Math.PI * rad / n + 0.05, ex = Math.abs(Math.sin(a)) * hl + Math.abs(Math.cos(a)) * 0.25, ez = Math.abs(Math.cos(a)) * hl + Math.abs(Math.sin(a)) * 0.25;
        W.boxes.push({ x0: px - ex, y0: y - 1, z0: pz - ez, x1: px + ex, y1: y + tall, z1: pz + ez, tag: 'tower' }); } }
    F.add(new THREE.CylinderGeometry(rad, rad, tall, 12), new THREE.Matrix4().makeTranslation(cx, y + tall / 2, cz), col, { fac: rk });
    K.cyl(cx, y + tall - 0.6, cz, rad + 0.3, 0.6, trim, { seg: 24, outline: 0 });
    top = y + tall;
    if (r() < 0.6 && orn(top, 15)) { K.cyl(cx, top, cz, rad * 0.55, 4, '#e9e4f5', { seg: 18, outline: 0.06 }); K.cyl(cx, top + 4, cz, 0.3, 10, '#d9d4ea', { seg: 6, outline: 0.03 }); K.sphere(cx, top + 14.2, cz, 0.5, '#ff5a5a', { kind: 'lamp', outline: 0.04, seg: 8 }); }
    else crownRoof(cx - rad * 0.6, cz - rad * 0.6, cx + rad * 0.6, cz + rad * 0.6, top);
  } else if (big && t < 0.38 && (iw > 30 || id > 30)) {
    // twins: two slim towers on one podium, a sky bridge between
    const alongX = iw >= id, gap = 6;
    const A = alongX ? [ix0, iz0, (ix0 + ix1) / 2 - gap / 2, iz1] : [ix0, iz0, ix1, (iz0 + iz1) / 2 - gap / 2];
    const Bq = alongX ? [(ix0 + ix1) / 2 + gap / 2, iz0, ix1, iz1] : [ix0, (iz0 + iz1) / 2 + gap / 2, ix1, iz1];
    const kind = pick(r, ['tower', 'grid', 'tower']), h2 = tall * (0.75 + r() * 0.2);
    for (const [q, hh] of [[A, tall], [Bq, h2]]) {
      K.box(q[0], y - 0.2, q[1], q[2], y + hh, q[3], col, kind, { roofColor: '#c9c2b4', outlineT: 0.16 });
      B.box(q[0] - 0.2, y + hh - 0.7, q[1] - 0.2, q[2] + 0.2, y + hh - 0.1, q[3] + 0.2, trim, 'plain', { outlineT: 0, edges: false });
      F.box(q[0], y - 0.2, q[1], q[2], y + hh, q[3], col, null, { fac: kind });
      crownRoof(q[0], q[1], q[2], q[3], y + hh);
    }
    const by = y + Math.min(tall, h2) * 0.62;
    if (alongX) { const zc = (iz0 + iz1) / 2; K.box(A[2], by, zc - 2.5, Bq[0], by + 3.2, zc + 2.5, '#a8c4d8', 'plain', { outlineT: 0.06 }); K.rail([[A[2] - 0.2, by + 3.25, zc], [Bq[0] + 0.2, by + 3.25, zc]], { hidden: true }); }
    else { const xc = (ix0 + ix1) / 2; K.box(xc - 2.5, by, A[3], xc + 2.5, by + 3.2, Bq[1], '#a8c4d8', 'plain', { outlineT: 0.06 }); K.rail([[xc, by + 3.25, A[3] - 0.2], [xc, by + 3.25, Bq[1] + 0.2]], { hidden: true }); }
    top = y + tall;
  } else if (big && t < 0.55) {
    // art deco: many small set-backs and a spire
    let bx0 = ix0, bz0 = iz0, bx1 = ix1, bz1 = iz1, h = tall, yy = y;
    const c2 = pick(r, ['#e8dcc0', '#d9c9a8', '#c8b89a', '#e6d6b8', '#b8a888']);
    for (let k = 0; k < 5 && h > 4 && bx1 - bx0 > 6 && bz1 - bz0 > 6; k++) {
      const th = k === 4 ? h : h * (k === 0 ? 0.5 : 0.35);
      K.box(bx0, yy - 0.2, bz0, bx1, yy + th, bz1, c2, 'deco', { roofColor: '#c9b89a', outlineT: 0.14 });
      B.box(bx0 - 0.25, yy + th - 0.9, bz0 - 0.25, bx1 + 0.25, yy + th - 0.1, bz1 + 0.25, '#b8905a', 'plain', { outlineT: 0, edges: false });
      F.box(bx0, yy - 0.2, bz0, bx1, yy + th, bz1, c2, null, { fac: 'deco' });
      yy += th; h -= th; const sh = 1.6 + r() * 1.4; bx0 += sh; bz0 += sh; bx1 -= sh; bz1 -= sh;
    }
    const sx = (bx0 + bx1) / 2, sz = (bz0 + bz1) / 2, ch = 10 + r() * 8;
    if (orn(yy, 23)) {
      B.add(new THREE.ConeGeometry(Math.max(1.5, (bx1 - bx0) / 2), ch, 4), new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(sx, yy + 6, sz), '#c9a24a', 'plain', { outlineT: 0.08, edges: false });
      K.cyl(sx, yy + 10, sz, 0.18, 12, '#e9e4f5', { seg: 5, outline: 0.03 }); K.sphere(sx, yy + 22, sz, 0.45, '#ff5a5a', { kind: 'lamp', outline: 0.04, seg: 8 });
    } else {      // (too close to the Twist's deck: a short gilt cap)
      const cr = Math.max(1.5, (bx1 - bx0) / 2), cc = Math.max(2, Math.min(ch, capTop + 4 - yy));
      B.add(new THREE.ConeGeometry(cr, cc, 4), new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(sx, yy + cc / 2, sz), '#c9a24a', 'plain', { outlineT: 0.08, edges: false });
    }
    top = yy;
  } else {
    // slabs with set-backs; some wear vertical fins, the rest get a rooftop
    let h = tall, bx0 = ix0, bz0 = iz0, bx1 = ix1, bz1 = iz1;
    let tiers = 1 + Math.floor(r() * 3);
    const kind = big ? pick(r, ['tower', 'tower', 'grid', 'building']) : pick(r, ['grid', 'building', 'building', 'tower']), finned = r() < 0.3;
    const fc = pick(r, ['#e9e4f5', '#2a2838', '#c9a24a', '#8a8fa8']);
    while (tiers-- > 0 && h > 8) {
      const th = tiers === 0 ? h : h * (0.45 + r() * 0.25);
      K.box(bx0, y - 0.2, bz0, bx1, y + th, bz1, col, kind, { roofColor: '#c9c2b4', outlineT: 0.16 });
      B.box(bx0 - 0.2, y + th - 0.7, bz0 - 0.2, bx1 + 0.2, y + th - 0.1, bz1 + 0.2, trim, 'plain', { outlineT: 0, edges: false });
      F.box(bx0, y - 0.2, bz0, bx1, y + th, bz1, col, null, { fac: kind });
      if (finned) fins(bx0, bz0, bx1, bz1, y, y + th - 0.7, fc);
      y += th; h -= th; const sh = 2 + r() * 3; bx0 += sh; bz0 += sh; bx1 -= sh; bz1 -= sh;
      if (bx1 - bx0 < 6 || bz1 - bz0 < 6) break;
    }
    top = y;
    if (tall > 60 && r() < 0.5 && orn(y, 19)) { const ax = (bx0 + bx1) / 2, az = (bz0 + bz1) / 2; K.cyl(ax, y, az, 0.25, 8 + r() * 10, '#d9d4ea', { outline: 0.03, seg: 6 }); K.sphere(ax, y + 9, az, 0.5, '#ff5a5a', { kind: 'lamp', outline: 0.04, seg: 8 }); }
    else crownRoof(bx0 + 1, bz0 + 1, bx1 - 1, bz1 - 1, y);
  }
  // the podium roof: a terrace with planters (reachable from a neighbour, or the sky rail)
  if (r() < 0.4) for (let k = 0; k < 3; k++) { const px2 = U.lerp(x0 + 1.5, x1 - 1.5, r()), pz2 = r() < 0.5 ? z0 + 1.5 : z1 - 1.5; put(H.SH.BOX, px2, pod.top + 0.35, pz2, 2.2, 0.7, 1, '#8a7a6a', 'plain', 0.03); put(H.SH.ICO, px2, pod.top + 0.9, pz2, 0.9, 0.5, 0.5, '#5aa35a', 'flat', 0.04); }
}
// a four-level car park: ramps up the east and west strips in turn; the roof is a garden (hidden spot)
function buildGarage(H, x0, z0, x1, z1) {
  const { K, W, B, S, F } = H;
  H.reserve([x0 - 10, z0 - 10, x1 + 10, z1 + 10]);
  const [lo, hi] = groundSpan(x0, z0, x1, z1), g0 = hi + 0.05, lvl = 4.2, nL = 4, sw = 7.6;
  const fx0 = x0 + sw, fx1 = x1 - sw, zc = (z0 + z1) / 2;
  H.patch([x0 - 4, z0 - 4, x1 + 4, z1 + 4], '#b9b3a8', 'walk', 0.055);
  for (let k = 0; k <= nL; k++) {
    const y = g0 + k * lvl;
    if (k > 0) {
      S.add(fx0, y, zc, fx1, y, zc, (z1 - z0) / 2);
      B.box(fx0, y - 0.6, z0, fx1, y, z1, '#bdb6a8', 'plain', { outlineT: 0.08 });
      W.boxes.push({ x0: fx0, y0: y - 0.6, z0, x1: fx1, y1: y - 0.55, z1, nocam: true, tag: 'slab' });
      // floor-edge parapets on the north and south sides
      for (const zz of [z0 + 0.3, z1 - 0.3]) K.rail([[fx0, y + 1.0, zz], [fx1, y + 1.0, zz]], { color: '#e9e4f5', postMax: 1.2, round: 0 });
    }
    if (k < nL) {
      // even levels climb the east strip northwards, odd ones the west strip southwards
      const east = k % 2 === 0, sx = east ? x1 - sw / 2 : x0 + sw / 2;
      const za = east ? z0 + 1 : z1 - 1, zb = east ? z1 - 1 : z0 + 1, ya = y, yb = y + lvl;
      S.add(sx, ya, za, sx, yb, zb, sw / 2 - 0.2);
      const len = Math.abs(zb - za), mid = V3(sx, (ya + yb) / 2 - 0.3, (za + zb) / 2);
      B.add(new THREE.BoxGeometry(sw - 0.4, 0.5, Math.hypot(len, lvl)), new THREE.Matrix4().makeRotationX((east ? -1 : 1) * Math.atan2(lvl, len)).setPosition(mid), '#a8a194', 'plain', { outlineT: 0.06, edges: false });
      // its outer rail, sloping with it
      const ox = east ? x1 - 0.3 : x0 + 0.3;
      K.rail([[ox, ya + 1.0, za], [ox, yb + 1.0, zb]], { color: '#e9e4f5', postMax: 1.2, round: 0 });
      for (const [cx, cz] of [[fx0, z0 + 0.6], [fx0, z1 - 0.6], [fx1, z0 + 0.6], [fx1, z1 - 0.6]]) K.box(cx - 0.45, y - 0.3, cz - 0.45, cx + 0.45, y + lvl - 0.6, cz + 0.45, '#9a9386', 'plain', { outlineT: 0.04 });
    }
  }
  F.frame(fx0, z0, fx1, z1, g0, lvl, nL, 0.6, '#bdb6a8');
  // the garden on top
  const ry = g0 + nL * lvl;
  for (let i = 0; i < 6; i++) { const tx = U.lerp(fx0 + 4, fx1 - 4, (i % 3) / 2), tz = U.lerp(z0 + 5, z1 - 5, Math.floor(i / 3)); K.box(tx - 1.6, ry, tz - 1.6, tx + 1.6, ry + 0.8, tz + 1.6, '#8a6a4a', 'wood', { outlineT: 0.04 }); H.tree(tx, tz, { y: ry + 0.8, s: 0.6, h: 2.5, color: ['#6fbf6a', '#d9779a', '#e8b84a'][i % 3], far: false }); }
  H.bench((fx0 + fx1) / 2, zc, true, { y: ry + 0.02, view: true });
  H.spot('rooftop', (fx0 + fx1) / 2, zc, 22);
  W.spots[W.spots.length - 1].y = ry;
}

// ============================================================
//  FOREST PARK — tall trees you skate under, trails, a pond with a boardwalk,
//  and a glasshouse on a knoll (hidden spot)
// ============================================================
function buildPark(H) {
  const { K, W, B, F, S } = H, r = U.rng(202);
  const R = PLAN.byKey.park.rect;
  const pond = PLAN.pond;
  // trails: a few long loops (paths are where the music likes to be)
  const trails = [
    [[-330, 160], [-420, 40], [-520, -60], [-610, -220], [-700, -380], [-660, -510], [-560, -700], [-470, -900], [-420, -1100], [-380, -1300]],
    [[-660, -510], [-780, -420], [-880, -330], [-960, -180], [-880, -60], [-760, -100], [-700, -220], [-610, -220]],
    [[-700, -380], [-850, -560], [-930, -720], [-900, -888], [-800, -1000], [-700, -1150], [-560, -1300], [-380, -1300]],
    [[-520, -60], [-640, 60], [-800, 120], [-960, 60], [-1000, -60], [-960, -180]],
  ];
  const trailPts = [];
  for (const t of trails) { const P = H.path(t, 4.5, '#c9b892'); trailPts.push(...P); H.line(t, 5.5); }
  W.parkTrails = trails;
  const nearTrail = (x, z, d) => { for (const p of trailPts) if (Math.abs(p[0] - x) < d && Math.abs(p[1] - z) < d && Math.hypot(p[0] - x, p[1] - z) < d) return true; return false; };
  // lanterns + benches along the trails
  let k = 0;
  for (const t of trails) for (let i = 0; i < t.length - 1; i++) {
    const [ax, az] = t[i], [bx, bz] = t[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let s = 20; s < L - 10; s += 46) {
      const x = ax + ux * s - uz * 3.6, z = az + uz * s + ux * 3.6;
      if (k++ % 3 === 0) H.bench(x, z, Math.abs(ux) > Math.abs(uz), { color: '#7a5a3a', view: false }); else H.lamp(x, z, { h: 3.2, style: 'globe', color: '#2a3a2a', sound: 'lantern' });
    }
  }
  // the pond: water, reeds, a boardwalk across
  const pm = new THREE.Mesh(new THREE.CircleGeometry(pond.r * 0.76, 72), new THREE.MeshBasicMaterial({ color: 0x3f6f5a, map: W.mats.waterTex, transparent: true, opacity: 0.85, depthWrite: false })); if (Paint.on) Paint.water(pm.material);
  pm.rotation.x = -Math.PI / 2; pm.position.set(pond.x, pond.y, pond.z); pm.renderOrder = 3; W.group.add(pm); W.pondMesh = pm;
  const puv = pm.geometry.attributes.uv; for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * 13, puv.getY(i) * 13); puv.needsUpdate = true;
  pm.material.color.set(0x4a8070);      // (lighter: from above it read as a flat dark disc)
  // shallows: a paler ring along the edge, then lily pads (the pond had no depth to it)
  { // (four wobbly rings, each a little paler towards the bank: a gradient, not one hard circle)
    const shm = new THREE.MeshBasicMaterial({ color: 0x8ec2ae, transparent: true, opacity: 0.2, depthWrite: false });
    for (let k = 0; k < 4; k++) {
      const g = new THREE.RingGeometry(pond.r * (0.44 + k * 0.065), pond.r * 0.758, 96, 1), ps = g.attributes.position;
      for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), y = ps.getY(i), rr = Math.hypot(x, y); if (rr > pond.r * 0.75) continue; const a = Math.atan2(y, x), f = 1 + 0.06 * Math.sin(3 * a + k) + 0.04 * Math.sin(7 * a + 2 * k); ps.setXY(i, x * f, y * f); }
      const sh = new THREE.Mesh(g, shm); sh.rotation.x = -Math.PI / 2; sh.position.set(pond.x, pond.y + 0.02 + k * 0.005, pond.z); sh.renderOrder = 4; W.group.add(sh);
    }
    const lr = U.rng(7171);
    for (let i = 0; i < 70; i++) { const a = lr() * Math.PI * 2, d = pond.r * (0.45 + lr() * 0.22), x = pond.x + Math.cos(a) * d, z = pond.z + Math.sin(a) * d;
      if (Math.abs((x - pond.x) * 0.24 + (z - pond.z)) < 8) continue;      // (not under the boardwalk)
      const rr = 0.6 + lr() * 0.7, g = new THREE.CircleGeometry(rr, 9, 0.5, Math.PI * 2 - 0.6); g.rotateX(-Math.PI / 2); g.rotateY(lr() * 6.28);
      B.add(g, new THREE.Matrix4().makeTranslation(x, pond.y + 0.06, z), lr() < 0.15 ? '#7fb25a' : '#4f8f4a', 'plain', { outlineT: 0, edges: false });
      if (lr() < 0.18) B.add(new THREE.SphereGeometry(0.22, 6, 4), new THREE.Matrix4().makeTranslation(x + 0.2, pond.y + 0.2, z), lr() < 0.5 ? '#f7e6ee' : '#f2c6d4', 'plain', { outlineT: 0.02, edges: false }); } }
  W.waters.push({ x0: pond.x - pond.r * 0.7, z0: pond.z - pond.r * 0.7, x1: pond.x + pond.r * 0.7, z1: pond.z + pond.r * 0.7, y: pond.y, deep: true, pond: true });
  W.pond = pond;
  // a sandy rim where the water meets the bank, lying on the ground (it was half a metre above it: you waded through sand to the knee)
  { const pos = [], NA = 96, r0 = pond.r * 0.7, r1 = pond.r * 0.8, uv = [], pt = (rr, a) => [pond.x + Math.cos(a) * rr, pond.z + Math.sin(a) * rr];
    for (let k = 0; k < NA; k++) { const a0 = k / NA * Math.PI * 2, a1 = (k + 1) / NA * Math.PI * 2; for (let i = 0; i < 3; i++) { const ra = U.lerp(r0, r1, i / 3), rb = U.lerp(r0, r1, (i + 1) / 3), A = pt(ra, a0), Bq = pt(rb, a0), C = pt(rb, a1), D = pt(ra, a1); drapeTri(pos, uv, A, C, Bq, 0.052); drapeTri(pos, uv, A, D, C, 0.052); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    if (g.attributes.normal.array[1] < 0) { const p2 = g.attributes.position.array; for (let i = 0; i < p2.length; i += 9) for (let k = 0; k < 3; k++) { const t = p2[i + 3 + k]; p2[i + 3 + k] = p2[i + 6 + k]; p2[i + 6 + k] = t; } g.computeVertexNormals(); }
    B.add(g, null, '#a89466', 'gravel', { outlineT: 0, edges: false }); }
  const bw0 = [pond.x - pond.r - 6, pond.z + 10], bw1 = [pond.x + pond.r + 6, pond.z - 14];
  const by = pond.y + 0.7;
  S.add(bw0[0], terrainAt(bw0[0], bw0[1]) + 0.1, bw0[1], pond.x - pond.r + 18, by, U.lerp(bw0[1], bw1[1], 0.08), 1.6);
  S.add(pond.x - pond.r + 18, by, U.lerp(bw0[1], bw1[1], 0.08), pond.x + pond.r - 18, by, U.lerp(bw0[1], bw1[1], 0.92), 1.6);
  S.add(pond.x + pond.r - 18, by, U.lerp(bw0[1], bw1[1], 0.92), bw1[0], terrainAt(bw1[0], bw1[1]) + 0.1, bw1[1], 1.6);
  const bl = Math.hypot(bw1[0] - bw0[0], bw1[1] - bw0[1]), byaw = Math.atan2(bw1[0] - bw0[0], bw1[1] - bw0[1]);
  const hy = (t) => { const x = U.lerp(bw0[0], bw1[0], t), z = U.lerp(bw0[1], bw1[1], t); return Math.max(terrainAt(x, z) + 0.12, t < 0.08 ? U.lerp(terrainAt(bw0[0], bw0[1]) + 0.1, by, t / 0.08) : t > 0.92 ? U.lerp(by, terrainAt(bw1[0], bw1[1]) + 0.1, (t - 0.92) / 0.08) : by); };
  for (let s = 0; s < bl; s += 4) {
    const t = Math.min(1, (s + 2) / bl), x = U.lerp(bw0[0], bw1[0], t), z = U.lerp(bw0[1], bw1[1], t), ya = hy(s / bl), yb = hy(Math.min(1, (s + 4) / bl)), yy = (ya + yb) / 2;
    B.add(new THREE.BoxGeometry(3.2, 0.25, Math.hypot(4, yb - ya) + 0.06), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.atan2(yb - ya, 4), byaw, 0, 'YXZ')).setPosition(x, yy - 0.13, z), '#8a6a48', 'wood', { outlineT: 0.04, edges: false });      // (each length tilts with the bank: level ones went under the grass at one end)
    if (s % 8 === 0) for (const sd of [-1, 1]) K.cyl(x + Math.cos(byaw) * sd * 1.5, pond.y - 2, z - Math.sin(byaw) * sd * 1.5, 0.12, yy - pond.y + 2.9, '#5a4430', { outline: 0.02, seg: 5 });
    if (s % 12 === 0) H.sound(x, yy, z, 2.4, 'plank');
  }
  for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, d = pond.r * (0.85 + r() * 0.2), x = pond.x + Math.cos(a) * d, z = pond.z + Math.sin(a) * d; const bh = 1.6 + r(); if (Paint.on) { const gy = terrainAt(x, z); if (gy < pond.y + 0.9) H.reed(x, Math.max(gy, pond.y - 0.2), z, bh * 0.6, '#6f8f4a'); continue; } B.add(new THREE.ConeGeometry(0.25, bh, 4), new THREE.Matrix4().makeTranslation(x, pond.y + 0.5, z), '#6f8f4a', 'wild', { outlineT: 0, edges: false }); }
  // reed beds at the water's edge, in clumps (the ones above stand on the bank, mostly buried in it)
  { const rr = U.rng(7272);
    for (let c = 0; c < 16; c++) { const a0 = rr() * Math.PI * 2, n = 10 + Math.floor(rr() * 14);
      for (let i = 0; i < n; i++) { const a = a0 + (rr() - 0.5) * 0.22, d = pond.r * (0.66 + rr() * 0.07), x = pond.x + Math.cos(a) * d, z = pond.z + Math.sin(a) * d;
        if (Math.abs((x - pond.x) * 0.24 + (z - pond.z)) < 6) continue;
        const h = 1.4 + rr() * 1.3, rc = rr() < 0.3 ? '#8fa85a' : '#5f8a44'; if (Paint.on) H.reed(x, pond.y - 0.1, z, h, rc); else B.add(new THREE.ConeGeometry(0.16, h, 4), new THREE.Matrix4().makeTranslation(x, pond.y + h / 2 - 0.1, z), rc, 'wild', { outlineT: 0, edges: false });
        if (rr() < 0.15) B.add(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 5), new THREE.Matrix4().makeTranslation(x, pond.y + h - 0.1, z), '#6a4a2e', 'plain', { outlineT: 0, edges: false }); } } }
  H.sound(pond.x, pond.y, pond.z, pond.r + 15, 'pond');
  H.spot('frogs', pond.x, pond.z, pond.r + 30);
  // the glasshouse
  const gh = PLAN.spots.find(s => s.key === 'glasshouse').at;
  buildGlasshouse(H, gh[0], gh[1]);
  // the forest: big trees except on trails, the pond, clearings and the station
  const clear = [[gh[0], gh[1], 46], [-660, -510, 70], [pond.x, pond.z, pond.r + 18], [-760, -100, 40], [-560, -1300, 55], [-440, -1000, 30]];
  const pst = (PLAN.stations.find(s => s.key === 'park') || { at: [1e9, 1e9] }).at;     // (no Park station on the compact map)
  for (let x = R[0] + 8; x < R[2] - 4; x += 15) for (let z = R[1] + 8; z < R[3] - 4; z += 15) {
    const tx = x + (r() - 0.5) * 12, tz = z + (r() - 0.5) * 12;
    if (clear.some(([cx, cz, cr]) => Math.hypot(tx - cx, tz - cz) < cr)) continue;
    // glades: patches of open meadow
    const glade = Math.sin(tx * 0.013) * Math.sin(tz * 0.011) > 0.55;
    if (glade && r() < 0.85) continue;
    if (!H.clearOf(tx - 1, tz - 1, tx + 1, tz + 1, 1)) continue;
    const big = r() < 0.7, dark = r();
    const col = dark < 0.33 ? '#2f5f34' : dark < 0.66 ? '#3a6f3a' : '#47803f';
    if (tz < -1000 && r() < 0.5) H.pine(tx, tz, { s: 1.6 + r() * 0.8, color: '#2c5236' });
    else H.tree(tx, tz, { s: big ? 1.9 + r() * 0.9 : 1.1 + r() * 0.4, h: big ? 6.4 : 4.4, r: 3.4, color: col, color2: dark < 0.5 ? '#36693a' : '#4f8a44', tall: big, trunk: '#5a4232' });
  }
  // (shafts of light through the canopy: see Fauna — they follow the sun)
  H.walkers(trails.map(t => t.slice()), 26, 'park');
  H.busker('flute', -760, -96, 0.6);
}
function buildGlasshouse(H, x, z) {
  // a Victorian palm house: brick plinth, glass between white iron, a barrel roof with a lantern,
  // and a porch with an arched door at each end — the path runs straight through
  const { K, W, B, F } = H;
  const y = terrainAt(x, z) + 0.05, w = 22, d = 34, wh = 6, dw = 4.4, dh = 4.2;
  H.patch([x - w / 2 - 5, z - d / 2 - 10, x + w / 2 + 5, z + d / 2 + 10], '#d8cdb5', 'tiles');
  // its two paths: north to the cable car's top station, south to the crag's path (both bend off the straight line)
  { const st = [CABLE.B[0] - XF.dx, CABLE.B[1] - XF.dz + 16], cl = CRAG_LINK[0];
    H.path([[x, z - d / 2 - 8], [x, z - d / 2 - 22], [U.lerp(x, st[0], 0.6), U.lerp(z - d / 2 - 22, st[1], 0.6)], st], 3.2, '#cdbf9e');
    H.path([[x, z + d / 2 + 8], [x, z + d / 2 + 18], cl], 3.2, '#cdbf9e'); }
  const glass = '#bfe8e8', iron = '#f4f1ea', brick = '#a0583e';
  const wall = (x0, z0, x1, z1) => {
    B.box(x0, y, z0, x1, y + 0.8, z1, brick, 'brick', { outlineT: 0.04 });
    F.box(x0 + 0.05, y, z0 + 0.05, x1 - 0.05, y + 0.75, z1 - 0.05, brick);      // (far copy: only the brick plinth — a solid box showed through the glass as a flat grey roof)
    B.box(x0, y + 0.8, z0, x1, y + wh, z1, glass, 'glass', { outlineT: 0, edges: false });
    B.box(x0 - 0.06, y + wh - 0.25, z0 - 0.06, x1 + 0.06, y + wh, z1 + 0.06, iron, 'plain', { outlineT: 0.03, edges: false });
    W.boxes.push({ x0, y0: y - 1, z0, x1, y1: y + wh, z1, nocam: true });
    // mullions every two metres
    const L = Math.max(x1 - x0, z1 - z0), alongX = x1 - x0 > z1 - z0;
    for (let t = 0; t <= L + 0.01; t += 2) { const mx = alongX ? x0 + t : (x0 + x1) / 2, mz = alongX ? (z0 + z1) / 2 : z0 + t; B.box(mx - 0.08, y + 0.8, mz - 0.08, mx + 0.08, y + wh, mz + 0.08, iron, 'plain', { outlineT: 0, edges: false }); }
  };
  wall(x - w / 2, z - d / 2, x - w / 2 + 0.3, z + d / 2); wall(x + w / 2 - 0.3, z - d / 2, x + w / 2, z + d / 2);
  for (const zs of [-1, 1]) {
    const zf = z + zs * d / 2, za = Math.min(zf, zf - zs * 0.3), zb = Math.max(zf, zf - zs * 0.3);
    wall(x - w / 2, za, x - dw / 2 - 0.6, zb); wall(x + dw / 2 + 0.6, za, x + w / 2, zb);
    // the end wall above the door, glazed, to the roof line
    B.box(x - dw / 2 - 0.6, y + dh + 0.6, za, x + dw / 2 + 0.6, y + wh, zb, glass, 'glass', { outlineT: 0, edges: false });
    // the porch: two posts, an arch of white iron, a little gabled glass roof, steps of tile
    const pz = zf + zs * 3, pza = Math.min(zf, pz), pzb = Math.max(zf, pz);
    for (const sx of [-1, 1]) { K.box(x + sx * (dw / 2 + 0.6) - 0.3, y, pza, x + sx * (dw / 2 + 0.6) + 0.3, y + dh + 0.6, pzb, iron, 'plain', { outlineT: 0.05 }); }
    const arch = []; for (let a = 0; a <= 10; a++) { const t = a / 10 * Math.PI; arch.push(V3(x - Math.cos(t) * (dw / 2 + 0.3), y + dh - 0.6 + Math.sin(t) * 1.2, pz)); }
    B.add(tubeGeo(arch, 0.16, 6), null, iron, 'plain', { outlineT: 0.03, edges: false });
    const pr = new THREE.BufferGeometry(); const hw2 = dw / 2 + 1.2, ry = y + dh + 0.6;
    pr.setAttribute('position', new THREE.Float32BufferAttribute([x - hw2, ry, pza, x, ry + 1.6, pza, x, ry + 1.6, pzb, x - hw2, ry, pza, x, ry + 1.6, pzb, x - hw2, ry, pzb, x, ry + 1.6, pza, x + hw2, ry, pza, x + hw2, ry, pzb, x, ry + 1.6, pza, x + hw2, ry, pzb, x, ry + 1.6, pzb], 3));
    pr.computeVertexNormals(); B.add(pr, null, '#e8f4f2', 'plain', { outlineT: 0.05, edges: false });
    B.box(x - hw2, ry - 0.2, pza, x + hw2, ry, pzb, iron, 'plain', { outlineT: 0.04, edges: false });
    W.boxes.push({ x0: x - hw2, y0: ry - 0.2, z0: pza, x1: x + hw2, y1: ry + 0.4, z1: pzb, tag: 'porch' });
    H.lamp(x - dw / 2 - 2.4, pz + zs * 1.5, { style: 'globe', h: 3.4, color: '#2a3550', sound: false }); H.lamp(x + dw / 2 + 2.4, pz + zs * 1.5, { style: 'globe', h: 3.4, color: '#2a3550', sound: false });
  }
  // the barrel roof: ribs, glass, a ridge lantern
  for (let i = 0; i <= 8; i++) { const zz = z - d / 2 + i * d / 8; const pts = []; for (let a = 0; a <= 8; a++) { const t = a / 8 * Math.PI; pts.push(V3(x - Math.cos(t) * w / 2, y + wh + Math.sin(t) * 5, zz)); } B.add(tubeGeo(pts, 0.14, 5), null, iron, 'plain', { outlineT: 0, edges: false }); }
  const roof = new THREE.CylinderGeometry(w / 2, w / 2, d, 16, 1, true, -Math.PI / 2, Math.PI);
  roof.rotateX(-Math.PI / 2);      // (the half-cylinder's upper half: +π/2 turned it into a glass trough hanging down inside the house)
  const rm = new THREE.Mesh(roof, new THREE.MeshBasicMaterial({ color: 0xcff5f0, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
  rm.scale.set(1, 5 / (w / 2), 1); rm.position.set(x, y + wh, z); W.group.add(rm);
  B.box(x - 1.4, y + wh + 5, z - d / 2 + 2, x + 1.4, y + wh + 6.2, z + d / 2 - 2, '#e8f4f2', 'glass', { outlineT: 0, edges: false });
  B.box(x - 1.6, y + wh + 6.2, z - d / 2 + 1.8, x + 1.6, y + wh + 6.5, z + d / 2 - 1.8, iron, 'plain', { outlineT: 0.04, edges: false });
  W.camBoxes.push({ x0: x - w / 2, y0: y + wh, z0: z - d / 2, x1: x + w / 2, y1: y + 12, z1: z + d / 2 });
  // inside: a path through, beds of palms and flowers either side, a little pool in the middle
  B.box(x - 1.6, y, z - d / 2, x + 1.6, y + 0.04, z + d / 2, '#d8cdb5', 'tiles', { outlineT: 0, edges: false });
  for (let i = 0; i < 10; i++) { const px = x + ((i % 2) ? 6 : -6), pz = z - d / 2 + 4 + Math.floor(i / 2) * 6.5; H.tree(px, pz, { y, s: 0.7, h: 3.5, color: ['#4fae6a', '#e07a9a', '#7fcf5a'][i % 3], single: i % 3 === 1, far: false }); }
  const rr = U.rng(55); for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) H.flowerBed(x + sx * 3.4, z - d / 2 + 4 + k * 5.2, 1.0, rr, y);
  K.cyl(x, y - 0.2, z + 2, 2.2, 0.6, '#a89a82', { outline: 0.05, seg: 14 });
  B.add(new THREE.CircleGeometry(1.9, 14).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(x, y + 0.45, z + 2), '#5fa8b8', 'plain', { outlineT: 0, edges: false });
  W.boxes.push({ x0: x - 1.8, y0: y - 1, z0: z + 0.2, x1: x + 1.8, y1: y + 0.4, z1: z + 3.8, tag: 'pool' });

  H.bench(x - 2.6, z - 6, false, { y, view: false }); H.bench(x + 2.6, z + 9, false, { y, view: false });
  H.reserve([x - w / 2 - 5, z - d / 2 - 10, x + w / 2 + 5, z + d / 2 + 10]);
  H.spot('glasshouse', x, z, 20);
}

// ============================================================
//  OBSERVATORY — the summit: a domed observatory, a viewing terrace, meadow
// ============================================================
function buildObservatory(H) {
  const { K, W, B, F, S } = H, r = U.rng(303);
  const ox = 90, oz = -1300, oy = terrainAt(ox, oz);
  // the building
  H.patch([ox - 17, oz - 17, ox + 17, oz + 17], '#c4b9a2', 'walk');
  // telescopes on the forecourt: a tube on a tripod, pointing south over the city (grind the tubes)
  for (const [px, pz, a] of [[ox - 12, oz + 11, 0.5], [ox + 12, oz + 12, -0.4], [ox + 13, oz - 2, -1.0]]) {
    const py = terrainAt(px, pz);
    for (let k = 0; k < 3; k++) { const b = k / 3 * Math.PI * 2; K.rod(V3(px + Math.cos(b) * 0.7, py, pz + Math.sin(b) * 0.7), V3(px, py + 1.3, pz), 0.05, '#3a3550', 0.02); }
    const dir = V3(Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8).normalize();
    K.rod(V3(px, py + 1.3, pz).addScaledVector(dir, -0.9), V3(px, py + 1.3, pz).addScaledVector(dir, 1.6), 0.18, '#e9e4f5', 0.04);
  }
  K.cyl(ox, oy - 2, oz, 9, 9, '#efe8dc', { outline: 0.12, seg: 20 });
  W.boxes.push({ x0: ox - 8.5, y0: oy - 2, z0: oz - 8.5, x1: ox + 8.5, y1: oy + 7, z1: oz + 8.5, tag: 'obs' });
  K.sphere(ox, oy + 7, oz, 9.2, '#c9d2dc', { outline: 0.14, seg: 20, sy: 0.85 });
  if (!Paint.on) B.box(ox - 1.2, oy + 9, oz - 9.5, ox + 1.2, oy + 15, oz - 5, '#3a4458', 'plain', { outlineT: 0.04 });
  else {      // where the game starts: a plinth and cornice, pilasters and tall windows, a door to the terrace, a ribbed dome open on the city side
    const at = (a, rad, y) => new THREE.Matrix4().makeRotationY(a).setPosition(ox + Math.sin(a) * rad, y, oz + Math.cos(a) * rad), put = (a, rad, y, w, h, d, c) => B.add(new THREE.BoxGeometry(w, h, d), at(a, rad, y), c, 'plain', { outlineT: 0.03 });
    K.cyl(ox, oy - 2, oz, 9.35, 2.9, '#b9ae9a', { outline: 0.06, seg: 40, kind: 'concrete' }); K.cyl(ox, oy + 6.1, oz, 9.45, 0.35, '#d8cdb8', { outline: 0.04, seg: 40 }); K.cyl(ox, oy + 6.45, oz, 9.75, 0.5, '#f4eee2', { outline: 0.06, seg: 40 });
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, b = a + Math.PI / 12; put(b, 9.02, oy + 3.5, 0.75, 5.3, 0.4, '#f7f1e6'); put(b, 9.05, oy + 5.95, 1.05, 0.35, 0.5, '#d8cdb8');
      if (k) { put(a, 8.98, oy + 3.6, 1.9, 3.7, 0.2, '#f7f1e6'); put(a, 9.05, oy + 3.6, 1.45, 3.25, 0.16, '#4a6a80'); put(a, 9.1, oy + 3.6, 0.1, 3.25, 0.16, '#f7f1e6'); for (const yy of [2.7, 4.3]) put(a, 9.1, oy + yy, 1.45, 0.09, 0.16, '#f7f1e6'); put(a, 9.15, oy + 1.65, 2.2, 0.2, 0.5, '#d8cdb8'); } }
    put(0, 9.1, oy + 2.4, 3.4, 5.2, 0.5, '#f7f1e6'); put(0, 9.25, oy + 1.75, 2.3, 3.7, 0.36, '#2f5d62'); put(0, 9.42, oy + 1.75, 0.08, 3.7, 0.08, '#1f4246'); put(0, 9.35, oy + 4.15, 2.3, 0.7, 0.2, '#8fb4c4'); put(0, 9.5, oy + 5.15, 4.0, 0.4, 1.3, '#d8cdb8'); for (const sx of [-0.3, 0.3]) put(sx / 9.4, 9.46, oy + 1.8, 0.12, 0.5, 0.12, '#c9a24a');
    const D = (a, e, rad) => V3(ox + Math.sin(a) * Math.cos(e) * rad, oy + 7 + Math.sin(e) * rad * 0.85, oz + Math.cos(a) * Math.cos(e) * rad);
    for (let k = 1; k < 16; k++) { const a = k * Math.PI / 8; for (let i = 0; i < 6; i++) K.rod(D(a, i * 0.235, 9.24), D(a, (i + 1) * 0.235, 9.24), 0.09, '#a3b0be', 0); }
    // the opening: a dark band from the drum over the top between two rails, its two shutters slid aside, the telescope looking out
    { const pos = [], hw = 1.5, Q = (s, e, rad) => { const p = D(0, e, rad); return [ox + s, p.y, p.z]; }; for (let i = 0; i < 12; i++) { const e0 = 0.2 + i * 0.125, e1 = e0 + 0.125; for (const [s, e] of [[-hw, e0], [hw, e0], [hw, e1], [-hw, e0], [hw, e1], [-hw, e1]]) pos.push(...Q(s, e, 9.36)); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); B.add(g, new THREE.Matrix4(), '#27304a', 'plain', { outlineT: 0, edges: false });
      for (const s of [-hw, hw]) for (let i = 0; i < 12; i++) { const e0 = 0.2 + i * 0.125; K.rod(V3(...Q(s, e0, 9.45)), V3(...Q(s, e0 + 0.125, 9.45)), 0.2, '#eef0f2', 0.03); }
      K.rod(V3(...Q(-hw, 0.2, 9.45)), V3(...Q(hw, 0.2, 9.45)), 0.2, '#eef0f2', 0.03);
      const c = V3(ox, oy + 7, oz), d = V3(0, Math.sin(0.72), Math.cos(0.72)), T = k => c.clone().addScaledVector(d, k); K.rod(T(5), T(10.6), 0.95, '#f4eee2', 0.05); K.rod(T(10.4), T(11.2), 1.08, '#c9a24a', 0.05); K.rod(T(11.18), T(11.24), 0.88, '#2f4a78', 0); }
  }
  F.add(new THREE.CylinderGeometry(8.8, 8.8, 9, 12), new THREE.Matrix4().makeTranslation(ox, oy + 2.5, oz), '#efe8dc');
  F.add(new THREE.SphereGeometry(8.9, 12, 6), new THREE.Matrix4().makeScale(1, 0.83, 1).setPosition(ox, oy + 7, oz), '#c9d2dc');      // (as flat as the near one: taller, it poked through it)
  // the terrace: a low wall around a stone platform looking south over the city
  const tx = 96, tz = -1180, ty = cityHeight(tx, tz) + 0.3;
  S.add(tx - 30, ty, tz - 6, tx + 30, ty, tz - 6, 12);
  B.box(tx - 30, ty - 1.4, tz - 18, tx + 30, ty, tz + 6, '#c9b99a', 'paving', { outlineT: 0.08 });
  W.boxes.push({ x0: tx - 30, y0: ty - 1.4, z0: tz - 18, x1: tx + 30, y1: ty - 0.05, z1: tz + 6, tag: 'terrace', nocam: true });
  K.rail([[tx - 29.5, ty + 1.0, tz + 5.6], [tx - 7, ty + 1.0, tz + 5.6]], { color: '#e9e4f5', postMax: 1.2 });
  K.rail([[tx + 7, ty + 1.0, tz + 5.6], [tx + 29.5, ty + 1.0, tz + 5.6]], { color: '#e9e4f5', postMax: 1.2 });
  // a ramp down from the gap onto the meadow path
  const gy = terrainAt(tx, tz + 22);
  S.add(tx, ty, tz + 5.5, tx, gy + 0.05, tz + 22, 6);
  B.add(new THREE.BoxGeometry(12, 0.6, Math.hypot(16.5, ty - gy)), new THREE.Matrix4().makeRotationX(Math.atan2(ty - gy, 16.5)).setPosition(tx, (ty + gy) / 2 - 0.35, tz + 13.75), '#cbbd9f', 'paving', { outlineT: 0.06, edges: false });
  for (let k = 0; k < 8; k++) { const zc = tz + 5.5 + (k + 0.5) * 16.5 / 8, yr = U.lerp(ty, gy, (k + 1) / 8), g0 = terrainAt(tx, zc) - 0.5; if (yr - g0 > 0.6) B.solidBox(tx, (yr + g0) / 2, zc, 12, yr - g0, 16.5 / 8, 0, true); }      // (the ramp's body: its sides are walls)
  for (const bx of [-18, -6, 6, 18]) H.bench(tx + bx, tz + 2, true, { y: ty + 0.02, view: true });
  // the terrace was a bare 60 m sheet of paving (and it's where you start): a compass rose set in the stone at its
  // heart (its red arm to the north), long planters along its back with a tree at each end, globe lamps at its corners
  { const cz = tz - 6, flat = (src, col, up) => { const tris = src.slice(); for (let i = 0; i < tris.length; i += 9) if ((tris[i + 5] - tris[i + 2]) * (tris[i + 6] - tris[i]) - (tris[i + 3] - tris[i]) * (tris[i + 8] - tris[i + 2]) < 0) for (let k = 3; k < 6; k++) { const v = tris[i + k]; tris[i + k] = tris[i + k + 3]; tris[i + k + 3] = v; }      // (every piece face up)
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); g.computeVertexNormals(); B.add(g, new THREE.Matrix4().makeTranslation(tx, ty + 0.03 + up, cz), col, 'paint', { outlineT: 0, edges: false }); };
    // (an inlay in the paving itself, no disc under it. at(a, r): a = 0 is north)
    const at = (a, r) => [-Math.sin(a) * r, 0, -Math.cos(a) * r], ring = (r0, r1, a0 = 0, a1 = Math.PI * 2, n = 72) => { const o = []; for (let i = 0; i < n; i++) { const a = U.lerp(a0, a1, i / n), b = U.lerp(a0, a1, (i + 1) / n); o.push(...at(a, r0), ...at(b, r1), ...at(a, r1), ...at(a, r0), ...at(b, r0), ...at(b, r1)); } return o; };
    const DARK = '#6f6256', STONE = '#8d7d69', PALE = '#efe3c8', CLAY = '#b0523a', DEEP = '#86392a', BRASS = '#c9a24a';
    flat([...ring(4.75, 4.95), ...ring(3.95, 4.03)], DARK, 0);
    { const o = [], p = []; for (let k = 0; k < 72; k++) if (k % 9) { const a = k * Math.PI / 36, big = k % 3 === 0; (big ? o : p).push(...ring(big ? 4.2 : 4.45, 4.75, a - (big ? 0.012 : 0.006), a + (big ? 0.012 : 0.006), 1)); } flat([...o, ...p], STONE, 0); }
    // the star: each point in two halves, one light and one dark, as if it caught the sun
    const star = (n, off, L, w, l, d, up) => { const A = [], C = []; for (let k = 0; k < n; k++) { const a = off + k * Math.PI * 2 / n, t = at(a, L), h = Math.PI / n; A.push(0, 0, 0, ...at(a + h, w), ...t); C.push(0, 0, 0, ...t, ...at(a - h, w)); } flat(A, l, up); flat(C, d, up); };
    star(8, Math.PI / 8, 2.3, 1.0, PALE, STONE, 0.006); star(4, Math.PI / 4, 3.1, 0.95, PALE, DARK, 0.012); star(4, 0, 4.65, 0.95, PALE, DARK, 0.018);
    { const h = Math.PI / 4, t = at(0, 4.65); flat([0, 0, 0, ...at(h, 0.95), ...t], CLAY, 0.024); flat([0, 0, 0, ...t, ...at(-h, 0.95)], DEEP, 0.024); }      // (north)
    flat(ring(0, 0.34, 0, Math.PI * 2, 24), BRASS, 0.03); flat(ring(0.34, 0.42, 0, Math.PI * 2, 24), DARK, 0.03);
    // an N beyond the ring, to be read coming from the north
    { const q = (x0, z0, x1, z1, w) => [x0, 0, z0, x1, 0, z1, x1 + w, 0, z1, x0, 0, z0, x1 + w, 0, z1, x0 + w, 0, z0], b = -5.25, t = -6.05; const o = [...q(-0.33, b, -0.33, t, 0.15), ...q(0.18, b, 0.18, t, 0.15), ...q(0.15, b, -0.33, t, 0.18)]; flat(o, CLAY, 0); }
    for (const sx of [-1, 1]) { H.planter(tx + sx * 17, tz - 15.6, 14, 2.2, { y: ty, h: 0.55, flowers: true });
      H.planter(tx + sx * 26.5, tz - 15.6, 2.6, 2.6, { y: ty, h: 0.55, tree: '#4f7f45' });
      H.lamp(tx + sx * 9, tz - 15.6, { style: 'globe', h: 3.6, color: '#2a2a32', y: ty }); } }
  // a little square where the main street ends, between the terrace's ramp and the old town road (they met on bare grass)
  H.patch([tx + 7, tz + 2, tx + 34, tz + 24], '#cbbd9f', 'walk', 0.07);
  H.planter(tx + 28, tz + 19, 3, 3, { h: 0.5, tree: '#5f8f4a' });
  H.bench(tx + 20, tz + 21.5, true, { color: '#7a5a3a' });
  H.lamp(tx + 31, tz + 9, { style: 'globe', h: 3.6, color: '#2a2a32' });
  for (const bx of [-24, 24]) { K.cyl(tx + bx, ty, tz + 3, 0.12, 1.1, '#3a3550', { outline: 0.02, seg: 6 }); B.add(new THREE.CylinderGeometry(0.18, 0.28, 1.2, 8), new THREE.Matrix4().makeRotationX(-0.9).setPosition(tx + bx, ty + 1.35, tz + 3.3), '#c9a24a', 'plain', { outlineT: 0.03, edges: false }); H.sound(tx + bx, ty + 1, tz + 3, 2, 'telescope'); }
  { const dx = XF.g ? XF.dx : 0, dz = XF.g ? XF.dz : 0;       // (W.spawn already exists, so it is not moved with the group)
    W.spawn.set(tx + dx, ty, tz - 6 + dz); W.spawnYaw = 0; }
  W.terrace = { x: tx, y: ty, z: tz };          // (a new object: moved with the group)
  // meadow: flowers (tiny coloured cones) and a few pines; paths down the hill
  for (let i = 0; i < 700; i++) {
    const a = r() * Math.PI * 2, d = 40 + r() * 260, x = ox + Math.cos(a) * d, z = oz + Math.sin(a) * d * 0.8;
    if (!H.clearOf(x - 1, z - 1, x + 1, z + 1, 0) || rectDist([tx - 32, tz - 20, tx + 32, tz + 8], x, z) < 2) continue;
    const y = terrainAt(x, z);
    const fc = pick(r, ['#f2d24a', '#e86fa0', '#ffffff', '#9a7fe0', '#ff8a4a']); if (Paint.on) { H.drift(x, z, fc); continue; }
    B.add(new THREE.ConeGeometry(0.22, 0.5, 4), new THREE.Matrix4().makeTranslation(x, y + 0.2, z), fc, 'flat', { outlineT: 0, edges: false });
  }
  for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = 45 + r() * 100, x = ox + Math.cos(a) * d, z = oz + Math.sin(a) * d * 0.7;      // (the compact summit: pines round the dome, not far off down the old slopes)
    if (H.clearOf(x - 2, z - 2, x + 2, z + 2, 2) && rectDist([tx - 40, tz - 30, tx + 40, tz + 20], x, z) > 4) H.pine(x, z, { s: 1.1 + r() * 0.6 }); }
  const paths = [[[tx, tz + 6], [tx - 40, tz + 60], [tx + 30, tz + 130], [tx - 10, tz + 200], [40, -900]], [[ox, oz + 16], [ox + 14, oz + 32], [ox + 60, oz + 80], [tx + 30, tz - 10]], [[216, -1044], [180, -1090], [tx + 31, tz - 6]], [[ox - 16, oz], [-120, -1250], [-260, -1200], [-380, -1300]]];
  for (const p of paths) H.path(p, 3.6, '#d8cba8');
  H.walkers(paths, 6, 'park');
}
