// ============================================================
//  FILL — street furniture, gardens, people at rest, and the
//  little things to ride between: planters, ledges, bus-stop roofs,
//  kiosks, sculptures you can grind, playgrounds, bandstands
// ============================================================
function fillKit(H) {
  const { K, W, B, F } = H;
  const BOX = prepShape(new THREE.BoxGeometry(1, 1, 1)), CYL = prepShape(new THREE.CylinderGeometry(1, 1, 1, 8));
  const ICO = (() => { const g = flatGeo(new THREE.IcosahedronGeometry(1, 0)); g.computeVertexNormals(); return prepShape(g, true); })();
  const CONE = prepShape(new THREE.ConeGeometry(1, 1, 10)), FERN = prepShape(flatGeo(new THREE.ConeGeometry(1, 1, 5)), true), WHEEL = prepShape(new THREE.TorusGeometry(0.32, 0.035, 4, 12));
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = V3(), _s = V3(), _e = new THREE.Euler();
  // one call per little box/cylinder/blob, straight into the cell batch
  const put = H.put = (sh, x, y, z, sx, sy, sz, col, kind = 'plain', ol = 0.03, ry = 0, rx = 0, rz = 0) => {
    if (Paint.on && sh === ICO && kind === 'flat') {      // (a lump of green is leaves, a small lump in a flower's colour is a potted flower)
      if (FLOWERS.includes(col) && sx < 0.5) return flower(x, y, z, sx, sy, col);
      const c = parseInt(col.slice(1), 16), R = c >> 16, G = c >> 8 & 255, Bl = c & 255; if (G > R * 1.03 && G > Bl * 1.2) kind = 'vine';
    }
    _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')); _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); B.addShape(sh, _m, col, kind, ol);
  };
  const BALL = prepShape(new THREE.SphereGeometry(1, 6, 4)), CYL6 = prepShape(new THREE.CylinderGeometry(1, 1, 1, 6)), TUFT = prepShape(TUFTG); TUFT.solid = null; H.SH = { BOX, CYL, ICO, CONE, WHEEL, FERN, BALL, CYL6, TUFT };
  const FLOWERS = ['#e4572e', '#f2c14e', '#d9779a', '#f2efe6', '#8a5a9e', '#ff9a4a'];
  H.FLOWERS = FLOWERS;

  // an organic patch of ground (a noisy ellipse that follows the terrain), instead of a rectangle
  H.blob = (x, z, rx, rz, color, kind = 'gravel', lift = 0.07, seed = 1, round = false) => {      // round: a true circle (turning circles)
    const rr = U.rng(seed + ((x * 7 + z * 3) | 0)), ph = [rr() * 6, rr() * 6, rr() * 6], N = round ? 48 : 52, rings = 5, pos = [];
    const R = round ? () => 1 : (a) => 1 + 0.10 * Math.sin(2 * a + ph[0]) + 0.06 * Math.sin(3 * a + ph[1]) + 0.02 * Math.sin(5 * a + ph[2]);      // (soft curves: with nine small bumps round it, paving looked like a crumpled sheet)
    const P = (k, i) => { const a = i / N * Math.PI * 2, f = k / rings * R(a), px = x + Math.cos(a) * rx * f, pz = z + Math.sin(a) * rz * f; return [px, terrainAt(px, pz) + lift, pz]; };
    for (let k = 0; k < rings; k++) for (let i = 0; i < N; i++) {
      const a = P(k, i), b = P(k, i + 1), c = P(k + 1, i + 1), d = P(k + 1, i);
      if (k === 0) pos.push(...a, ...c, ...d); else pos.push(...a, ...c, ...d, ...a, ...b, ...c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    if (g.attributes.normal.array[1] < 0) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } g.computeVertexNormals(); }
    B.add(g, null, color, kind, { outlineT: 0, edges: false });
  };
  // a boulder: an irregular lump, sunk into the ground, mossy sometimes; you can land on its top
  H.rock = (x, z, s, r, o = {}) => {
    { const hit = W.benches.find(b => Math.abs(b.x - x) < (b.alongX ? 2 : 0.5) + s && Math.abs(b.z - z) < (b.alongX ? 0.5 : 2) + s); if (hit) { const k = s + 0.7; if (hit.alongX) z = hit.z + (z < hit.z ? -k : k); else x = hit.x + (x < hit.x ? -k : k); } }      // (not through a bench: beside it)
    const y = terrainAt(x, z), rx = 0.8 + r() * 0.6, ry = 0.45 + r() * 0.4, rz = 0.8 + r() * 0.6, yaw = r() * 6;
    const col = o.color || pick(r, ['#8f8a80', '#9a948a', '#7f7a72', '#a39d92', '#8a857a']);
    put(ICO, x, y + s * ry * 0.3, z, s * rx, s * ry, s * rz, col, 'flat', 0.06, yaw, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3);
    if (o.moss ?? r() < 0.4) put(ICO, x + (r() - 0.5) * s * 0.3, y + s * ry * 1.05, z + (r() - 0.5) * s * 0.3, s * rx * 0.55, s * ry * 0.3, s * rz * 0.55, pick(r, ['#5f8a45', '#6f9a50', '#4f7a40']), 'flat', 0.03, yaw);
    const top = y + s * ry * 1.1, hw = s * 0.62;
    if (top - y > 0.25) W.boxes.push({ x0: x - hw * rx, y0: y - 1, z0: z - hw * rz, x1: x + hw * rx, y1: top, z1: z + hw * rz, tag: 'rock' });
    return top;
  };
  H.stump = (x, z, r) => {
    const y = terrainAt(x, z), rad = 0.35 + r() * 0.35, h = 0.35 + r() * 0.5;
    K.cyl(x, y - 0.2, z, rad, h + 0.2, '#6b4a35', { outline: 0.04, seg: 8, r2: rad * 1.25 });
    K.cyl(x, y + h, z, rad * 0.92, 0.03, '#c9a878', { outline: 0, seg: 8 });
    W.boxes.push({ x0: x - rad * 0.8, y0: y - 1, z0: z - rad * 0.8, x1: x + rad * 0.8, y1: y + h, z1: z + rad * 0.8, tag: 'stump' });
  };
  // one flower: a coloured blob in the plain look, a tuft of leaves with a head of blossoms in the painted one
  const flower = H.flower = (x, y, z, s, sy, col) => {
    if (!Paint.on) { put(ICO, x, y, z, s, sy, s, col, 'flat', 0); return; }
    B.fine++;
    put(TUFT, x, y - sy * 0.95, z, s * 1.45, sy * 1.35, s * 1.45, (x * 3.1 + z * 1.7) % 1 > 0.5 ? '#4f8f48' : '#5f9d4c', 'plain', 0, x * 7 % 6.28); put(BLOOM, x, y - sy * 0.3, z, s * 1.3, sy * 1.25, s * 1.3, col, 'flat', 0, z * 5 % 6.28);
    B.fine--;
  };
  const onPaving = (X, Z) => (W.paved || []).some(q => X > q[0] - 0.6 && X < q[2] + 0.6 && Z > q[1] - 0.6 && Z < q[3] + 0.6);
  // (not on a station's paving, which is laid before the woods are planted)
  H.fern = (x, y, z, sx, sy, sz, col, kind, ol, ry = 0) => {
    if (!Paint.on) return put(FERN, x, y, z, sx, sy, sz, col, 'flat', 0, ry);
    const X = x + (XF.g ? XF.dx : 0), Z = z + (XF.g ? XF.dz : 0); if (onPaving(X, Z)) return;
    for (const st of W.stations || []) if (!st.under && st.p) { const ex = X - st.p.x, ez = Z - st.p.z; if (Math.abs(ex * st.p.dx + ez * st.p.dz) < 41.5 && Math.abs(ez * st.p.dx - ex * st.p.dz) < 18.5) return; }
    put(FERNF, x, y - 0.3 + sy * 0.5, z, sx * 1.5, sy, sz * 1.5, col, 'wild', 0, ry + x * 3 % 6.28);
  };
  H.reed = (x, y, z, h, col) => put(REED, x, y, z, 0.8 + h * 0.25, h, 0.8 + h * 0.25, col, 'wild', 0, x * 9 % 6.28);
  // a drift of wild flowers, mostly one colour, thinning outwards
  H.drift = (x, z, col) => { const rr = U.rng((x * 31 + z * 17) | 0), n = 4 + Math.floor(rr() * 6);
    for (let i = 0; i < n; i++) { const a = rr() * 6.283, d = i ? 0.5 + rr() * rr() * 4.5 : 0, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d * 0.8; if (i && !H.clearOf(fx - 0.4, fz - 0.4, fx + 0.4, fz + 0.4, 0)) continue; H.wild(fx, terrainAt(fx, fz), fz, rr() < 0.82 ? col : '#f6f2e4'); } };
  H.wild = (x, y, z, col) => { if (onPaving(x + (XF.g ? XF.dx : 0), z + (XF.g ? XF.dz : 0))) return; const ry = x * 7 % 6.28; put(WILD[0], x, y, z, 1.25, 1.15, 1.25, '#5c8f3c', 'wild', 0, ry); put(WILD[1], x, y, z, 1.25, 1.15, 1.25, col, 'wild', 0, ry); };
  // a raised planter: a ledge to land on and grind along its long edges
  H.planter = (x, z, w, d, o = {}) => {
    { const rx = x + (XF.g ? XF.dx : 0), rz = z + (XF.g ? XF.dz : 0), m = Math.max(w, d) / 2 + 0.3;      // (never on a road: squares laid out before the ring road crossed a corner of one)
      if (Object.values(PLAN_REAL.roads).some(rd => pathDist(rd.path, rx, rz, 40).d < rd.width / 2 + m)) return; }
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, [lo, hi] = o.y != null ? [o.y, o.y] : groundSpan(x0, z0, x1, z1);      // (o.y: on a deck)
    const top = hi + (o.h ?? 0.55);
    K.box(x0, lo - 0.3, z0, x1, top, z1, o.color || '#b9b0a0', 'paving', { outlineT: 0.05 });
    B.box(x0 + 0.18, top, z0 + 0.18, x1 - 0.18, top + 0.06, z1 - 0.18, '#5a4a3a', 'plain', { outlineT: 0, edges: false });
    const r = U.rng((x * 7 + z * 13) | 0);
    if (o.flowers) for (let i = 0; i < w * d * 1.5; i++) flower(U.lerp(x0 + 0.35, x1 - 0.35, r()), top + 0.18, U.lerp(z0 + 0.35, z1 - 0.35, r()), 0.22, 0.2, pick(r, FLOWERS));
    else { const n = Math.max(1, Math.round(Math.max(w, d) / 1.6)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; put(ICO, w > d ? U.lerp(x0, x1, t) : x, top + 0.45, w > d ? z : U.lerp(z0, z1, t), 0.75, 0.6, 0.75, pick(r, ['#5a9a52', '#4f8a4a', '#6fa85a']), 'flat', 0.06); } }
    if (o.tree) H.tree(x, z, { y: top, s: 0.7, h: 3, color: o.tree, far: false });
    const e = 0.14, along = w >= d;
    if (along) for (const zz of [z0 + e, z1 - e]) K.rail([[x0 + 0.2, top + 0.03, zz], [x1 - 0.2, top + 0.03, zz]], { hidden: true });
    else for (const xx of [x0 + e, x1 - e]) K.rail([[xx, top + 0.03, z0 + 0.2], [xx, top + 0.03, z1 - 0.2]], { hidden: true });
    H.reserve([x0, z0, x1, z1]);
    return top;
  };
  // a long low hedge or stone wall (a ledge with a grindable top edge)
  H.ledge = (pts, o = {}) => {
    const h = o.h ?? 0.6, w = o.w ?? 0.6, col = o.color || '#9a9080', kind = o.kind || 'paving';
    const railPts = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 4));
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n, x0 = U.lerp(ax, bx, t0), z0 = U.lerp(az, bz, t0), x1 = U.lerp(ax, bx, t1), z1 = U.lerp(az, bz, t1);
        const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, y0 = terrainAt(x0, z0), y1 = terrainAt(x1, z1), ym = (y0 + y1) / 2, len = Math.hypot(x1 - x0, z1 - z0);
        const yaw = Math.atan2(x1 - x0, z1 - z0), pitch = -Math.atan2(y1 - y0, len);
        put(BOX, xm, ym + h / 2 - 0.15, zm, w, h + 0.3, len + 0.06, col, kind, 0.05, yaw, pitch);
        if (o.top) put(BOX, xm, ym + h + 0.02, zm, w + 0.1, 0.08, len + 0.06, o.top, 'plain', 0.02, yaw, pitch);
        if (o.shrub) put(ICO, xm, ym + h + 0.1, zm, w * 0.8, 0.45, len * 0.55, o.shrub, o.kind === 'vine' ? 'vine' : 'flat', 0.05, yaw);
        // (what you bump into follows the slope too, in short pieces)
        const m = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.25)); for (let j = 0; j < m; j++) { const a = j / m, b = (j + 1) / m, X0 = U.lerp(x0, x1, a), X1 = U.lerp(x0, x1, b), Z0 = U.lerp(z0, z1, a), Z1 = U.lerp(z0, z1, b), Y0 = U.lerp(y0, y1, a), Y1 = U.lerp(y0, y1, b); W.boxes.push({ x0: Math.min(X0, X1) - w / 2, y0: Math.min(Y0, Y1) - 1, z0: Math.min(Z0, Z1) - w / 2, x1: Math.max(X0, X1) + w / 2, y1: Math.min(Y0, Y1) + h, z1: Math.max(Z0, Z1) + w / 2, tag: 'ledge' }); }
        if (k === 0 && i === 0) railPts.push([x0, y0 + h + 0.03, z0]);
        railPts.push([x1, y1 + h + 0.03, z1]);
      }
    }
    if (!o.noGrind) K.rail(railPts, { hidden: true, round: 0.5 });
  };
  const BIN = KIT.FURNITURE.find(f => f[0] === 'Litter bin')[1]();
  H.bin = (x, z, col = '#3a4a3a') => { const y = terrainAt(x, z); H.sound(x, y, z, 1.4, 'bin'); H.kitPut(BIN, Object.assign({}, KIT.STREET_PAL, { green: col }), x, y, z, (x + z) % 6.28); };
  // a rack of bikes: the model sheet's hoops (three to a rack), a bike leaning on most of them
  const RACK = H.FURN['Bike rack'], HOOPS = RACK.slice(0, 9), BIKE = RACK.slice(9);
  H.bikes = (x, z, alongX, n, r) => {
    const y = terrainAt(x, z), yaw = alongX ? 0 : Math.PI / 2, k = Math.max(1, Math.round(n / 3));
    for (let j = 0; j < k; j++) {
      const [px, pz] = H.local(x, z, yaw, (j - (k - 1) / 2) * 2.2, 0);
      H.kitPut(HOOPS, KIT.STREET_PAL, px, y, pz, yaw, 1, { body: true });
      for (const hx of [-0.7, 0, 0.7]) if (r() < 0.75) {
        const [bx, bz] = H.local(px, pz, yaw, hx, 0);
        H.kitPut(BIKE, Object.assign({}, KIT.STREET_PAL, { red: pick(r, ['#c4523a', '#2f5f8a', '#1f1f28', '#e8c84a', '#3e8f86', '#f2efe6']) }), bx, y, bz, yaw, 1, { body: true });
      }
    }
  };
  // the model sheet's café table (its chairs have backs and iron legs) and parasol, which bounces
  const CAFE = H.FURN['Café table'], isChair = (p) => p.col === 'blue' || (p.col === 'iron' && p.size[0] === 0.03);
  const TABLE = CAFE.filter(p => !isChair(p) && p.at[1] < 1), PARASOL = CAFE.filter(p => !isChair(p) && p.at[1] >= 1);
  const CHAIR = [{ s: 'box', size: [0.4, 0.04, 0.4], at: [0, 0.45, 0], col: 'blue' }, { s: 'box', size: [0.4, 0.34, 0.035], at: [0, 0.72, -0.19], col: 'blue', rot: [-0.12, 0, 0] }];
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) CHAIR.push({ s: 'box', size: [0.03, lz < 0 ? 0.9 : 0.45, 0.03], at: [lx * 0.18, lz < 0 ? 0.45 : 0.225, lz * 0.18], col: 'iron' });
  H.cafe = (x0, z0, x1, z1, style, r, o = {}) => {
    const pts = [];
    for (let x = x0 + 1.4; x < x1 - 1; x += 3.2) for (let z = z0 + 1.4; z < z1 - 1; z += 3.2) {
      const y = o.y ?? terrainAt(x, z), ty = ((x * 7.3 + z * 3.1) % 6.28 + 6.28) % 6.28;
      // (not into a wall: a table by the old town's rampart had its parasol half inside it)
      if (W.boxes.some(b => b.x1 > x - 1.15 && b.x0 < x + 1.15 && b.z1 > z - 1.15 && b.z0 < z + 1.15 && b.y1 > y + 0.3 && b.y0 < y + 2.7 && b.tag !== 'table' && b.tag !== 'bounce')) continue;
      const pal = Object.assign({}, KIT.STREET_PAL, { cream: o.table || '#f2efe6', blue: o.chair || '#3a4a5a', iron: '#2a2a32' });
      H.kitPut(TABLE, pal, x, y, z, ty);
      W.boxes.push({ x0: x - 0.4, y0: y - 1, z0: z - 0.4, x1: x + 0.4, y1: y + 0.76, z1: z + 0.4, tag: 'table' });
      const n = r() < 0.5 ? 2 : 4;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + (n === 2 ? Math.PI / 2 : Math.PI / 4) + ty, cx = x + Math.sin(a) * 0.78, cz = z + Math.cos(a) * 0.78, yaw = a + Math.PI;
        H.kitPut(CHAIR, pal, cx, y, cz, yaw);
        if (r() < (o.busy ?? 0.55)) pts.push([cx - Math.sin(a) * 0.05, cz - Math.cos(a) * 0.05, yaw, y + 0.47, 'sit']);
      }
      if (o.parasol && r() < 0.8) {
        H.kitPut(PARASOL, Object.assign({}, pal, { red: pick(r, o.parasol), cream: '#f4ecd8' }), x, y, z, ty);
        W.boxes.push({ x0: x - 1.0, y0: y + 2.2, z0: z - 1.0, x1: x + 1.0, y1: y + 2.62, z1: z + 1.0, tag: 'bounce', nocam: true });
      }
    }
    if (pts.length) H.standers(pts, style);
    H.sound((x0 + x1) / 2, o.y ?? terrainAt((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + 2, 'clink');
  };
  // picnic: a blanket on the grass, people sitting round it
  H.picnic = (x, z, style, r) => {
    const y = terrainAt(x, z), yaw = r() * Math.PI, col = pick(r, ['#c4523a', '#2f8f9d', '#e8c84a', '#d9779a', '#f2efe6', '#8a5a9e']);
    put(BOX, x, y + 0.04, z, 2.2, 0.04, 1.7, col, 'plain', 0, yaw);
    put(BOX, x + 0.3, y + 0.18, z + 0.2, 0.45, 0.28, 0.32, '#a07a4a', 'wood', 0.02, yaw);
    const n = 2 + Math.floor(r() * 3), pts = [];
    for (let k = 0; k < n; k++) { const a = yaw + (k / n) * Math.PI * 2 + 0.3, d = 1.15; pts.push([x + Math.sin(a) * d, z + Math.cos(a) * d, a + Math.PI, y, r() < 0.7 ? 'ground' : 'sit']); }
    // 'sit' on the ground means sitting cross-legged-ish; nudge those down to the blanket
    H.standers(pts.map(p => p[4] === 'sit' ? [p[0], p[1], p[2], p[3] + 0.45, 'sit'] : p), style);
  };
  H.group = (x, z, n, style, y) => W.npcs.push({ kind: 'group', x, z, n, style, y });
  // a kiosk with a flat roof you can get onto, and an awning; the seller looks out
  H.kiosk = (x, z, yaw, col, r, style = 'market') => {
    const [lo, hi] = groundSpan(x - 2, z - 2, x + 2, z + 2), y = hi, w = 3.2, d = 2.4, h = 2.6;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), ax = Math.abs(fx) > 0.5;
    const hw = ax ? d / 2 : w / 2, hd = ax ? w / 2 : d / 2;
    K.box(x - hw, lo - 0.3, z - hd, x + hw, y + h, z + hd, col, 'plain', { outlineT: 0.06 });
    B.box(x - hw - 0.15, y + h, z - hd - 0.15, x + hw + 0.15, y + h + 0.18, z + hd + 0.15, '#f2efe6', 'plain', { outlineT: 0.04, edges: false });
    put(BOX, x + fx * (ax ? hw : hd) + fx * 0.02, y + 1.3, z + fz * (ax ? hw : hd) + fz * 0.02, ax ? 0.04 : w * 0.7, 0.9, ax ? w * 0.7 : 0.04, '#2a2838', 'plain', 0);
    put(BOX, x + fx * ((ax ? hw : hd) + 0.6), y + 2.2, z + fz * ((ax ? hw : hd) + 0.6), ax ? 1.3 : w + 0.2, 0.06, ax ? w + 0.2 : 1.3, pick(r, ['#e4572e', '#f2c14e', '#2f8f9d', '#d9779a']), 'plain', 0.03, 0, ax ? 0 : -0.25 * fz, ax ? 0.25 * fx : 0);
    H.standers([[x + fx * ((ax ? hw : hd) + 1.6), z + fz * ((ax ? hw : hd) + 1.6), yaw + Math.PI, y]], style);
    H.reserve([x - hw - 1, z - hd - 1, x + hw + 1, z + hd + 1]);
  };
  // a shelter (the model sheet's tram shelter), its front to the street: a roof to jump onto (its front edge
  // grinds), a bench, people waiting
  H.shelter = (x, z, yaw, style, rr, o = {}) => {
    const ad = pick(rr, ['#e4572e', '#2f8f9d', '#f2c14e', '#d9779a', '#3e8f56']), PI = Math.PI;
    const y = o.y ?? terrainAt(x, z) + 0.02;
    H.kitPut(H.FURN['Tram shelter'], Object.assign({}, KIT.STREET_PAL, { cream: ad, dark: o.frame || '#2e3a4a', wood2: '#a07a4a' }), x, y, z, yaw);
    const n0 = W.boxes.length;
    H.solidRot(x, z, yaw, 0, 0.1, 4.2, 1.9, y + 2.45, y + 2.6, { tag: 'ledge' });           // the roof
    H.solidRot(x, z, yaw, 0, -0.7, 4.0, 0.12, y - 0.5, y + 2.4, { tag: 'pillar' });           // the glass at the back and side
    H.solidRot(x, z, yaw, -1.98, -0.1, 0.12, 1.2, y - 0.5, y + 2.4, { tag: 'pillar' });
    H.solidRot(x, z, yaw, -0.3, -0.45, 3.0, 0.4, y - 0.5, y + 0.53, { tag: 'benchleg' });
    H.solidRot(x, z, yaw, 2.6, 0.7, 0.2, 0.2, y - 1, y + 2.9, { tag: 'lamp' });             // the stop's pole
    { const a = H.local(x, z, yaw, -2.0, 1.0), b = H.local(x, z, yaw, 2.0, 1.0); K.rail([[a[0], y + 2.6, a[1]], [b[0], y + 2.6, b[1]]], { hidden: true }); }
    const ppl = [];
    for (const lx of [-1.3, -0.2, 0.8]) if (rr() < 0.45) { const [px, pz] = H.local(x, z, yaw, lx, -0.36); ppl.push([px, pz, yaw, y + 0.5, 'sit']); }
    if (rr() < 0.7) { const [px, pz] = H.local(x, z, yaw, 1.7, 1.25); ppl.push([px, pz, yaw + (rr() < 0.5 ? PI / 2 : -PI / 2), y]); }
    if (ppl.length) H.standers(ppl, style);
    { const [a, b] = H.local(x, z, yaw, 0, 0.1); H.reserve([a - 2.6, b - 2.6, a + 2.6, b + 2.6]); }
    (W.shelters = W.shelters || []).push([x, z]);
    return W.boxes.slice(n0);
  };
  // flower bed: low mound of colour
  H.flowerBed = (x, z, rad, r, y) => {
    const n = Math.round(rad * rad * 2.4);
    for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d; flower(fx, (y ?? terrainAt(fx, fz)) + 0.15, fz, 0.28, 0.22, pick(r, FLOWERS)); }
    for (let i = 0; i < n / 3; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d; put(ICO, fx, (y ?? terrainAt(fx, fz)) + 0.1, fz, 0.4, 0.25, 0.4, '#4f8a4a', Paint.on ? 'vine' : 'flat', 0); }
  };
  // a garden shed: boarded walls, a felt roof with eaves, a door on the house's side (fz), a little window, tools and a water butt
  H.shed = (x, z, fz, seed) => {
    const q = U.rng(seed * 17 + 3), ys = [[-1.2, -1], [1.2, -1], [-1.2, 1], [1.2, 1]].map(([a, b]) => terrainAt(x + a, z + b)), lo = Math.min(...ys), y = Math.max(...ys) - 0.05, wall = pick(q, ['#8a6a4a', '#7a8a72', '#9a7a56', '#6f8494']), trim = '#efe6d2', dk = '#5a4433';
    K.box(x - 1.15, lo - 0.3, z - 0.95, x + 1.15, y + 1.85, z + 0.95, wall, 'wood', { outlineT: 0.04 });
    for (const s of [-1, 1]) { put(BOX, x + s * 0.68, y + 2.14, z, 1.62, 0.08, 2.35, '#5b4a48', 'plain', 0.03, 0, 0, -s * 0.44); put(BOX, x + s * 0.60, y + 1.98, z, 1.1, 0.34, 1.84, wall, 'wood', 0, 0, 0, -s * 0.44); }
    put(BOX, x, y + 2.05, z, 0.8, 0.44, 1.86, wall, 'wood', 0); put(BOX, x, y + 2.19, z, 0.37, 0.37, 1.86, wall, 'wood', 0, 0, 0, Math.PI / 4);
    const f = z + fz * 0.97; put(BOX, x - 0.35, y + 0.86, f, 0.78, 1.66, 0.06, dk, 'wood', 0.02); for (const h of [0.35, 1.35]) put(BOX, x - 0.35, y + h, f + fz * 0.04, 0.7, 0.09, 0.03, trim, 'plain', 0); put(BALL, x - 0.06, y + 0.86, f + fz * 0.07, 0.035, 0.035, 0.035, '#d8b45a', 'plain', 0.008);
    put(BOX, x + 0.58, y + 1.22, f, 0.6, 0.5, 0.05, trim, 'plain', 0.015); put(BOX, x + 0.58, y + 1.22, f + fz * 0.03, 0.48, 0.38, 0.03, '#3f5561', 'plain', 0); put(BOX, x + 0.58, y + 1.22, f + fz * 0.05, 0.03, 0.4, 0.02, trim, 'plain', 0);
    const gy = terrainAt(x + 1.45, z + fz * 0.6); put(CYL, x + 1.48, gy + 0.42, z + fz * 0.55, 0.28, 0.9, 0.28, '#3f6a5a', 'plain', 0.03); put(CYL, x + 1.48, gy + 0.88, z + fz * 0.55, 0.25, 0.02, 0.25, '#6fa8b8', 'plain', 0);
    B.fine++; for (const [u, c] of [[0.15, '#a87a4a'], [0.28, '#b08a5a']]) { put(CYL6, x + u, y + 0.75, f + fz * 0.10, 0.016, 1.4, 0.016, c, 'plain', 0.006, 0, fz * -0.08); put(BOX, x + u, y + 0.12, f + fz * 0.16, 0.14, 0.2, 0.03, '#7a8288', 'plain', 0.008); } B.fine--;
  };
  // a vegetable patch: three earthed-up rows, a different thing in each (it was a bare brown oval on the grass)
  H.vegBed = (x, z, seed, alongZ) => {
    const q = U.rng(seed * 31 + 7), at = (u, v) => alongZ ? [x + v, z + u] : [x + u, z + v], KINDS = ['cabbage', 'lettuce', 'leek', 'tomato', 'pumpkin', 'bean', 'red'], off = Math.floor(q() * 7);
    for (let k = 0; k < 3; k++) {
      const v = -0.8 + k * 0.8, kind = KINDS[(off + k * 2) % 7]; for (let j = 0; j < 5; j++) { const [mx, mz] = at(-1.92 + j * 0.96, v); put(BALL, mx, terrainAt(mx, mz) + 0.01, mz, alongZ ? 0.34 : 0.62, 0.15, alongZ ? 0.62 : 0.34, q() < 0.5 ? '#6e5236' : '#65492f', 'flat', 0); }
      B.fine++;
      const n = kind === 'pumpkin' ? 4 : kind === 'leek' ? 13 : 8; for (let j = 0; j < n; j++) { const [px, pz] = at(-2.1 + (j + 0.5) * 4.2 / n + (q() - 0.5) * 0.12, v + (q() - 0.5) * 0.1), y = terrainAt(px, pz) + 0.13, a = q() * 6.28;
        if (kind === 'cabbage' || kind === 'red') { const c = kind === 'red' ? ['#7a4a6e', '#94608a'] : ['#7fa886', '#a9cf9a']; put(ICO, px, y + 0.09, pz, 0.25, 0.13, 0.25, c[0], 'flat', 0.012, a); put(BALL, px, y + 0.16, pz, 0.14, 0.13, 0.14, c[1], 'plain', 0.01); }
        else if (kind === 'lettuce') { put(ICO, px, y + 0.08, pz, 0.19, 0.12, 0.19, '#8fc24a', 'flat', 0.012, a); put(ICO, px, y + 0.14, pz, 0.11, 0.09, 0.11, '#b9dd6a', 'flat', 0, a + 1); }
        else if (kind === 'leek') { put(CYL6, px, y + 0.08, pz, 0.022, 0.2, 0.022, '#e6ecd4', 'plain', 0.008); for (const s of [-1, 1]) put(BOX, px + (alongZ ? s * 0.07 : 0), y + 0.31, pz + (alongZ ? 0 : s * 0.07), 0.035, 0.32, 0.035, '#4f8a5a', 'plain', 0.006, 0, alongZ ? 0 : s * 0.4, alongZ ? -s * 0.4 : 0); }
        else if (kind === 'tomato' || kind === 'bean') { const h = kind === 'bean' ? 1.5 : 1.0; put(CYL6, px, y + h / 2, pz, 0.018, h, 0.018, '#b08a5a', 'plain', 0.006); for (let s = 0; s < 4; s++) put(ICO, px + Math.cos(a + s * 2) * 0.08, y + 0.2 + s * h * 0.22, pz + Math.sin(a + s * 2) * 0.08, 0.15 - s * 0.015, 0.16, 0.15 - s * 0.015, s % 2 ? '#4f8a3f' : '#5f9a4a', 'vine', 0); for (let s = 0; s < 3; s++) put(BALL, px + Math.cos(a + s * 2.3) * 0.17, y + 0.26 + s * h * 0.22, pz + Math.sin(a + s * 2.3) * 0.17, 0.055, kind === 'bean' ? 0.04 : 0.055, 0.055, kind === 'bean' ? '#e8604a' : s ? '#d9382a' : '#e8923a', 'plain', 0.006); }
        else { put(ICO, px, y + 0.05, pz, 0.36, 0.12, 0.30, '#4f8f45', 'vine', 0, a); put(BALL, px + 0.12, y + 0.15, pz + 0.05, 0.21, 0.16, 0.21, j % 2 ? '#e8862e' : '#d9762a', 'plain', 0.014); put(CYL6, px + 0.12, y + 0.33, pz + 0.05, 0.02, 0.08, 0.02, '#6a7a3a', 'plain', 0); } }
      B.fine--;
    }
  };
  // a statue on a plinth (the plinth is a ledge)
  H.statue = (x, z, col = '#6a8a7a') => {
    const y = terrainAt(x, z);
    K.box(x - 1.2, y - 0.3, z - 1.2, x + 1.2, y + 1.1, z + 1.2, '#cfc6b4', 'paving', { outlineT: 0.05 });
    put(CYL, x, y + 1.9, z, 0.32, 1.6, 0.28, col, 'plain', 0.04); put(ICO, x, y + 2.95, z, 0.28, 0.3, 0.28, col, 'flat', 0.03);
    put(BOX, x + 0.42, y + 2.3, z, 0.14, 0.9, 0.14, col, 'plain', 0.03, 0, 0, -0.9);
    for (const [ax, az] of [[1, 0], [-1, 0]]) K.rail([[x + ax * 1.08, y + 1.13, z - 1.0], [x + ax * 1.08, y + 1.13, z + 1.0]], { hidden: true });
    W.boxes.push({ x0: x - 0.4, y0: y + 1.1, z0: z - 0.4, x1: x + 0.4, y1: y + 3.2, z1: z + 0.4, tag: 'statue' });
    H.reserve([x - 1.5, z - 1.5, x + 1.5, z + 1.5]);
  };
  // a sculpture you can ride: a sweeping ribbon of steel on posts
  H.wave = (pts, col, o = {}) => K.rail(pts, { color: col, kind: o.kind || 'pipe', radius: o.radius ?? 0.16, round: o.round ?? 3, postMax: 12, stubs: o.stubs, collar: o.collar || col, endBoost: o.endBoost ?? 2 });
  // playground: slide, swings, a climbing frame, children
  H.playground = (x, z, r, style) => {
    const y = terrainAt(x, z);
    H.blob(x, z, 14, 11, '#d9b98a', 'gravel', 0.07, 3);
    // slide: a ladder tower and a ramp down (rideable)
    K.box(x - 9, y - 0.3, z - 6, x - 7, y + 2.2, z - 4, '#e4572e', 'plain', { outlineT: 0.04 });
    K.ramp(x - 7, z - 5.8, x - 1, z - 4.2, 'x', y + 2.2, y + 0.3, '#f2c14e', false, y - 0.3);
    // swings
    for (const s of [-1, 1]) put(BOX, x + 4 + s * 2.4, y + 1.2, z - 4, 0.12, 2.4, 0.12, '#2f5f8a', 'plain', 0.02);
    K.rail([[x + 1.4, y + 2.45, z - 4], [x + 6.6, y + 2.45, z - 4]], { color: '#2f5f8a', postMax: 0 , round: 0, posts: false });
    for (const s of [-1, 1]) { put(BOX, x + 4 + s * 1.1, y + 0.55, z - 4, 0.5, 0.05, 0.25, '#2a2a32', 'plain', 0.01); for (const t of [-0.2, 0.2]) put(BOX, x + 4 + s * 1.1 + t, y + 1.5, z - 4, 0.02, 1.9, 0.02, '#8a8fa8', 'plain', 0); }
    // climbing dome
    const dome = new THREE.SphereGeometry(2.6, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    B.add(dome, new THREE.Matrix4().makeTranslation(x + 3, y, z + 4), '#3e8f86', 'plain', { outlineT: 0.04, edges: false });
    W.boxes.push({ x0: x + 1.2, y0: y - 1, z0: z + 2.2, x1: x + 4.8, y1: y + 2.4, z1: z + 5.8, tag: 'dome' });
    // sandpit and kids
    put(BOX, x - 5, y + 0.1, z + 4, 5, 0.2, 4, '#e8d4a0', 'plain', 0.03);
    const kids = []; for (let i = 0; i < 6; i++) kids.push([x - 8 + r() * 14, z - 6 + r() * 12, r() * 6]);
    H.standers(kids, style); W.npcs[W.npcs.length - 1].kids = true;
    H.bench(x, z + 8, true, {}); H.bench(x + 8, z + 8, true, {});
    H.reserve([x - 12, z - 9, x + 12, z + 9]);
  };
}

// ============================================================
//  the fill itself, district by district
// ============================================================
// long lines that tie places together: a guard rail all the way down the hill road from the
// observatory, then a median ledge down the boulevard to the market
function fillRoutes(H) {
  const { K, W } = H;
  // no roads to nowhere: where a road just stops (not at another road, not at the map's edge),
  // it ends in a turning circle round a little tree island
  { const roads = Object.entries(W.roads || {});
    const distTo = (x, z, P) => { let d = 1e9; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, u = U.clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1); d = Math.min(d, Math.hypot(ax + dx * u - x, az + dz * u - z)); } return d; };
    for (const [k, rd] of roads) for (const end of (k === 'oblique' || (PLAN.roads[k] && PLAN.roads[k].loop) ? [] : [rd.pts[0], rd.pts[rd.pts.length - 1]])) {
      let [x, z] = end;
      { const o = end === rd.pts[0] ? rd.pts[1] : rd.pts[rd.pts.length - 2], L = Math.hypot(o[0] - x, o[1] - z); if (Math.abs(x) > 580) { x += (o[0] - x) / L * 14; z += (o[1] - z) / L * 14; } }
      if (roads.some(([k2, r2]) => k2 !== k && distTo(x, z, r2.pts) < r2.width / 2 + rd.width)) continue;
      if (inCanal(x, z)) continue;
      // (a street that ends at a place — a station, the observatory's terrace, the lido — needs no turning circle)
      if (PLAN.stations.some(st => Math.hypot(st.at[0] - x, st.at[1] - z) < 45) || ['summit', 'lido'].some(q => !(q === 'summit' && k === 'main') && !(q === 'lido' && k === 'promenade') && Math.hypot(PLAN.places[q][0] - x, PLAN.places[q][1] - z) < 45)) continue;
      const R = rd.width * 0.95 + 4; (W.isles = W.isles || []).push([x, z, R]);      // (cars go round it: traffic.js)
      H.blob(x, z, R + 3.5, R + 3.5, '#c8c1b4', 'walk', 0.075, 3, true);
      H.blob(x, z, R, R, '#5a5868', 'road', 0.105, 5, true);
      // the island: a round kerb with grass on top (it was a square kerb in a lumpy grass blob)
      { const gy = terrainAt(x, z); K.cyl(x, gy - 0.3, z, 3.4, 0.62, '#b9b0a0', { seg: 28, outline: 0.04, kind: 'paving' }); K.cyl(x, gy + 0.32, z, 3.05, 0.04, '#7da35a', { seg: 28, outline: 0, kind: 'grass' });
        W.boxes.push({ x0: x - 2.9, y0: gy - 0.3, z0: z - 2.9, x1: x + 2.9, y1: gy + 0.32, z1: z + 2.9, tag: 'ledge' }); }
      H.tree(x, z, { s: 1.2, color: '#4f9a52' });
      H.block(x, z, R + 2);
    }
  }
  { const [x, z] = PLAN_REAL.roads.main.path.pts[0]; H.blob(x, z, 10.4, 10.4, '#c8c1b4', 'walk', 0.073, 3, true); H.blob(x, z, 6.9, 6.9, '#5a5868', 'road', 0.112, 5, true); }      // (where the main street runs on into the road over the summit)
  H.patch([-291.5, 1.2, -284, 22.8], '#c8c1b4', 'walk', 0.072);      // (the cross street's west end, by the Forest station: the sidewalk goes round it)
  const hill = PLAN.roads.main.path.pts.slice(4, 64);     // the main street's top, from the summit downhill
  const side = (pts, off, h) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; for (let t = 0; t < L; t += 3) { const x = ax + ux * t - uz * off, z = az + uz * t + ux * off; out.push([x, terrainAt(x, z) + h, z]); } } return out; };
  const gr = side(hill, 6.4, 0.85);
  K.rail(gr.slice(2, -3), { color: '#e9e4f5', postColor: '#5b6078', round: 3 });
  for (let k = 2; k < gr.length - 3; k += 3) H.sound(gr[k][0], gr[k][1] - 0.8, gr[k][2], 1.6, 'fence');
  // (the old boulevard's median ledge goes back in when the main street gets its furniture: phase 5)
}

function fillDistricts(H) {
  fillRoutes(H);
  const laps = location.hash === '#laps', t0 = performance.now(), lap = (n) => laps && console.log('[fill] ' + n + ' ' + Math.round(performance.now() - t0) + 'ms');
  fillBusiness(H); lap('business');
  fillCanalQuarter(H); lap('canal quarter');
  fillLakeshore(H); lap('lakeshore');
  fillSouthStrip(H); lap('south strip');
  fillObservatory(H); lap('observatory');
  fillPark(H); lap('park');
  fillOldTownMarket(H); lap('old town + market');
  fillDocks(H); lap('docks');
  fillExtras(H); lap('extras');
}

function fillBusiness(H) {
  const { K, W, B } = H, r = U.rng(1101);
  const R = PLAN.byKey.business.rect;
  const xs = [-240, -116, 8, 132, 256, 396], zs = [-996, -870, -744, -618, -492, -366, -240, -114, 12, 138, 240];
  const pal = ['#d8cfbf', '#c9c2b4'];
  // sidewalk furniture along every street, between the trees and lamps
  let k = 0;
  // (the streets were noted in real coordinates by the time this runs in the district's frame: back into it, or all this stands a street off)
  for (const sg of (W.bizStreets || []).map(q => ({ x: q.x - XF.dx, z0: q.z0 - XF.dz, z1: q.z1 - XF.dz }))) for (const sd of [-1, 1]) for (let z = sg.z0 + 12; z < sg.z1 - 12; z += 9) {
    const x = sg.x;
    if (zs.some(zz => Math.abs(zz - z) < 14)) continue;
    const fx = x + sd * 7;
    const what = (k++) % 6;
    if (!H.clearOf(fx - 1.5, z - 2.5, fx + 1.5, z + 2.5, 0.2)) continue;
    if (what === 0) H.planter(fx, z, 1.4, 4, { flowers: r() < 0.5 });
    else if (what === 1) H.bench(fx, z, false, { color: '#5a4a3a' });
    else if (what === 2) H.bikes(fx, z, false, 4, r);
    else if (what === 3) H.bin(fx, z);
    else if (what === 4 && r() < 0.3) H.shelter(fx, z, -sd * Math.PI / 2, 'business', r);            // at the kerb, its front to the street
    else if (what === 5 && r() < 0.35) H.kiosk(fx + sd * 4.1, z, sd > 0 ? -Math.PI / 2 : Math.PI / 2, pick(r, ['#2f5f8a', '#3e8f86', '#7a2f3a']), r, 'business');
  }
  // the plaza: tree squares in planters, a café terrace, chess tables, food carts, people chatting,
  // a ribbon sculpture to ride (the plaza was reserved whole, so only the viaduct and roads are avoided)
  const cs = PLAN.stations.find(s => s.key === 'central').at;
  const px = cs[0], pz = cs[1], used = [];
  const whole = xfKept(px - 70, pz - 60, px + 70, pz + 60);      // (is the plaza there at all? if not, its things only go where nothing else is: a bench stood inside the building site's fence)
  const free = (x0, z0, x1, z1) => H.clearPts(x0, z0, x1, z1, 1) && (whole || H.clearOf(x0, z0, x1, z1, 0.5)) && !used.some(u => x1 > u[0] && x0 < u[2] && z1 > u[1] && z0 < u[3]) && Math.hypot((x0 + x1) / 2 - (px + 40), (z0 + z1) / 2 - (pz + 32)) > 14;
  const take = (x0, z0, x1, z1) => used.push([x0 - 1, z0 - 1, x1 + 1, z1 + 1]);
  for (let gx = px + 22; gx < px + 68; gx += 10) for (let gz = pz - 54; gz < pz - 20; gz += 10) if (free(gx - 1.5, gz - 1.5, gx + 1.5, gz + 1.5)) { H.planter(gx, gz, 3, 3, { h: 0.5, tree: pick(r, ['#5aa35a', '#6fb25e', '#4a8f4a']) }); take(gx - 1.5, gz - 1.5, gx + 1.5, gz + 1.5); }
  if (free(px + 46, pz + 6, px + 68, pz + 20)) { H.cafe(px + 46, pz + 6, px + 68, pz + 20, 'business', r, { parasol: ['#f2efe6', '#2f5f8a', '#c9a24a'], busy: 0.7 }); take(px + 46, pz + 6, px + 68, pz + 20); }
  for (const [kx, kz, c] of [[px + 22, pz + 54, '#e4572e'], [px + 62, pz + 54, '#2f8f9d'], [px - 30, pz - 46, '#f2c14e']]) if (free(kx - 3, kz - 3, kx + 3, kz + 3)) { H.kiosk(kx, kz, Math.PI, c, r, 'business'); take(kx - 3, kz - 3, kx + 3, kz + 3); }
  for (let i = 0; i < 6; i++) { const cx = px - 34 + (i % 3) * 6, cz = pz + 70 - Math.floor(i / 3) * 6; if (!free(cx - 1, cz - 1, cx + 1, cz + 1)) continue; const y = terrainAt(cx, cz); H.put(H.SH.CYL, cx, y + 0.38, cz, 0.45, 0.76, 0.45, '#cfc6b4', 'paving', 0.03); H.put(H.SH.BOX, cx, y + 0.78, cz, 0.7, 0.03, 0.7, '#2a2a32', 'plain', 0); H.standers([[cx - 0.9, cz, Math.PI / 2, y + 0.45, 'sit'], [cx + 0.9, cz, -Math.PI / 2, y + 0.45, 'sit']], 'business'); for (const s2 of [-1, 1]) H.put(H.SH.CYL, cx + s2 * 0.9, y + 0.22, cz, 0.22, 0.45, 0.22, '#cfc6b4', 'paving', 0.02); take(cx - 1.5, cz - 1, cx + 1.5, cz + 1); }
  let ng = 0; for (let i = 0; i < 60 && ng < 14; i++) { const gx = px - 66 + r() * 132, gz = pz - 56 + r() * 112; if (free(gx - 1.5, gz - 1.5, gx + 1.5, gz + 1.5)) { H.group(gx, gz, 2 + Math.floor(r() * 3), 'business'); take(gx - 1.5, gz - 1.5, gx + 1.5, gz + 1.5); ng++; } }
  for (let i = 0; i < 40; i++) { const bx = px - 66 + r() * 132, bz = pz - 56 + r() * 112; if (free(bx - 2.2, bz - 0.6, bx + 2.2, bz + 0.6)) { H.bench(bx, bz, true, { color: '#5a4a3a' }); take(bx - 2.2, bz - 0.6, bx + 2.2, bz + 0.6); } }
  if (free(px - 20, pz - 24, px - 14, pz - 18)) H.statue(px - 17, pz - 21, '#7a9a8a');
  for (let i = 0; i < 5; i++) if (free(px + 50, pz - 47 + i * 9, px + 54, pz - 41 + i * 9)) H.planter(px + 52, pz - 44 + i * 9, 1.4, 5, { flowers: i % 2 === 0, h: 0.5 + i * 0.12 });
  (W.pigeonSpots = W.pigeonSpots || []).push([px + 10, pz - 30, 14], [px + 40, pz + 50, 10]);
  // the car park and the garden on its roof
  { const sp = PLAN.spots.find(s => s.key === 'rooftop').at; CarPark.build(H, sp[0] - 22, sp[1] - 16, sp[0] + 22, sp[1] + 16); }
  // more people in the streets
  H.walkers(W.walkLines.map(P => P.map(p => [p[0] - XF.dx, p[1] - XF.dz])), 120, 'business');      // (they are in real coordinates by now; this runs in the district's frame)
}

function fillCanalQuarter(H) {
  const { K, W, B } = H, r = U.rng(1202), C = PLAN.canal;
  const R = PLAN.byKey.canals.rect, qN = C.z - C.half, qS = C.z + C.half;
  const cols = ['#8a5a4a', '#5a6a6a', '#c8b89a', '#3f5a5a', '#a07a5a', '#d8cfc0', '#6a4a3a', '#7a8a7a', '#9a6a5a', '#b8a888', '#c9a07a', '#e0d0b0'];
  const roofs = ['#5a4a42', '#6a5a52', '#4a4a52', '#7a4a3a', '#8a5a3a'];
  const xA = R[0] + 6, xB = C.bendX - C.half - 18;
  // back lanes (cobbles) between the rows; people use them
  const lanes = [];
  const lane = (z, x0 = xA, x1 = xB) => { groundRibbon(B, [[x0, z], [x1, z]], 7, '#a89a86', 'tiles', 0.07, 4); H.line([[x0, z], [x1, z]], 3.5); lanes.push([[x0 + 4, z], [x1 - 4, z]]); };
  lane(400, xA, C.bendX - 6); lane(532); lane(588); lane(650); lane(712);
  // squares: little parks with a fountain or a tree, benches, a café
  const squares = [];
  for (const [sx, sz, w, d] of [[-860, 650, 70, 50], [-520, 690, 80, 60], [-180, 650, 60, 50], [120, 690, 70, 60], [-700, 760, 60, 40], [-300, 760, 80, 40]]) {
    const q = [sx - w / 2, sz - d / 2, sx + w / 2, sz + d / 2]; squares.push(q);
    H.patch(q, '#c9bda6', 'tiles', 0.075); H.reserve(q);
    const y = terrainAt(sx, sz);
    if (r() < 0.5) { K.cyl(sx, y - 0.2, sz, 3.4, 0.7, '#a89a82', { outline: 0.06, seg: 16 }); W.boxes.push({ x0: sx - 3, y0: y - 1, z0: sz - 3, x1: sx + 3, y1: y + 0.5, z1: sz + 3, tag: 'fountain' }); (W.fountains = W.fountains || []).push({ x: sx, y: y + 1.2, z: sz }); H.sound(sx, y + 1, sz, 5, 'fountain'); }
    else H.tree(sx, sz, { s: 1.6, h: 4.5, color: '#5f8f45', color2: '#7aa055' });
    for (const [bx, bz] of [[sx - 8, sz], [sx + 8, sz]]) H.bench(bx, bz, false, { color: '#6a4a3a' });
    for (const [tx, tz] of [[q[0] + 4, q[1] + 4], [q[2] - 4, q[1] + 4], [q[0] + 4, q[3] - 4], [q[2] - 4, q[3] - 4]]) H.tree(tx, tz, { s: 0.9, color: pick(r, ['#5f8f45', '#6f9a50', '#8aa04a']) });
    H.cafe(q[0] + 6, q[1] + 8, q[0] + 20, q[3] - 8, 'canals', r, { parasol: ['#a03a3a', '#f2efe6', '#2f5f6a'], chair: '#2a3a3a' });
    H.group(sx + 14, sz + 8, 3, 'canals'); H.group(sx + 4, sz - 14, 2, 'canals');
    (W.pigeonSpots = W.pigeonSpots || []).push([sx + 10, sz - 6, 6]);
  }
  // rows of houses facing the lanes (narrow, tall, gabled; a few shops at street level)
  const row = (x0, x1, zFront, dir, depth) => {
    let x = x0;
    while (x < x1) {
      const w = 5.5 + r() * 5.5, d = depth * (0.75 + r() * 0.35);
      // a little in and out along the street; now and then one set back behind a front garden
      const back = r() < 0.12 ? 3 + r() * 2 : (r() - 0.5) * 1.6, zf = zFront + dir * back;
      const z0 = dir > 0 ? zf : zf - d, z1 = dir > 0 ? zf + d : zf;
      if (back > 2.5) H.flowerBed(x + w / 2, zFront + dir * back * 0.45, Math.min(2, w / 3), r);
      if (H.clearOf(x, z0, x + w, z1, 0.4)) xfWhole(H.W, x - 0.5, z0 - 0.5, x + w + 0.5, z1 + 0.5, () => {
        let col; const bb = H.bldg(x, z0, x + w, z1, 8 + r() * 9, col = pick(r, cols), { trim: '#f2ede2', outline: 0.12, kind: 'house' });
        H.roof(x, z0, x + w, z1, bb.top, 3 + r() * 2.2, pick(r, roofs), true, col);
        H.frontage(x, x + w, dir > 0 ? z0 : z1, dir, bb.hi, bb.top, r, { shop: 0.35, balcony: 0.35 });
        H.reserve([x, z0, x + w, z1]);
      });
      x += w + (r() < 0.14 ? 4 + r() * 6 : 0.05);
    }
  };
  row(xA, C.bendX - 6, 404, 1, 13); row(xA, C.bendX - 6, 396, -1, 12);
  row(xA, xB, 536, 1, 10); row(xA, xB, 584, -1, 12); row(xA, xB, 592, 1, 11);
  row(xA, xB, 646, -1, 11); row(xA, xB, 654, 1, 12); row(xA, xB, 708, -1, 12); row(xA, xB, 716, 1, 12);
  row(xA, xB, 790, -1, 13);
  // gardens and trees in the leftover gaps (courtyards)
  for (let i = 0; i < 1600; i++) {
    const x = xA + r() * (xB - xA), z = 340 + r() * 450;
    if (!H.clearOf(x - 2.5, z - 2.5, x + 2.5, z + 2.5, 0.5)) continue;
    const t = r();
    if (t < 0.5) H.tree(x, z, { s: 0.7 + r() * 0.4, color: pick(r, ['#5f8f45', '#6f9a50', '#4f7f42', '#8aa04a']) });
    else if (t < 0.64) H.flowerBed(x, z, 1.6, r);
    else if (t < 0.72) { H.put(H.SH.BOX, x, terrainAt(x, z) + 1, z, 2.2, 2, 1.6, pick(r, ['#8a6a4a', '#5a6a5a', '#a07a5a']), 'wood', 0.04); H.put(H.SH.BOX, x, terrainAt(x, z) + 2.1, z, 2.6, 0.2, 2, '#4a3a32', 'plain', 0.03); }
    else if (t < 0.8) H.picnic(x, z, 'canals', r);
    else if (t < 0.9) H.bench(x, z, r() < 0.5, { color: '#6a4a3a' });
    else { const a = r() < 0.5; H.ledge(a ? [[x - 2.4, z], [x + 2.4, z]] : [[x, z - 2.4], [x, z + 2.4]], { h: 0.8, w: 0.9, color: '#4f7f42', kind: 'vine', shrub: '#5a8f4a' }); }
    H.reserve([x - 2.5, z - 2.5, x + 2.5, z + 2.5]);
  }
  // the quay edges: a long stone coping you can grind, broken at the bridges
  const breaks = [-870, -560, -60, 210];
  for (const z of [qN - 0.6, qS + 0.6]) {
    let x = C.x0 + 14; const xe = (z < C.z ? C.bendX + C.half + 2 : C.bendX - C.half - 2);
    const segs = []; let cur = [];
    for (; x < xe; x += 4) {
      if (breaks.some(b => Math.abs(b - x) < 14)) { if (cur.length > 1) segs.push(cur); cur = []; continue; }
      cur.push([x, C.quayY + 0.42, z]);
    }
    if (cur.length > 1) segs.push(cur);
    for (const s of segs) { K.rail(s, { hidden: true, round: 0 }); B.box(s[0][0], C.quayY - 0.1, z - 0.35, s[s.length - 1][0], C.quayY + 0.4, z + 0.35, '#8a7e6a', 'paving', { outlineT: 0.04, edges: false }); }
  }
  H.walkers(lanes, 70, 'canals');
  H.walkers([[[C.x0 + 20, qN - 6], [C.bendX - 10, qN - 6]], [[C.x0 + 20, qS + 6], [C.bendX - 30, qS + 6]]], 40, 'canals');
  (W.gullSpots = W.gullSpots || []).push([-300, qS + 1, 4, C.quayY + 0.4], [-760, qN - 1, 4, C.quayY + 0.4]);
}

// the bandstand: a round deck with a rail round its edge, a roof on posts
function bandstand(H, bx, bz, r) {
  const { K, W, B } = H, by = terrainAt(bx, bz) + 0.9, br = 9;
  K.cyl(bx, by - 1.4, bz, br, 1.4, '#e8e2d4', { outline: 0.08, seg: 16 });
  W.boxes.push({ x0: bx - br * 0.72, y0: by - 3, z0: bz - br * 0.72, x1: bx + br * 0.72, y1: by, z1: bz + br * 0.72, tag: 'deck' });
  const ring = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ring.push([bx + Math.cos(a) * (br - 0.3), by + 0.02, bz + Math.sin(a) * (br - 0.3)]); }
  K.rail(ring, { hidden: true, loop: true, round: 1 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; K.cyl(bx + Math.cos(a) * (br - 1), by, bz + Math.sin(a) * (br - 1), 0.18, 3.4, '#f2efe6', { outline: 0.03, seg: 6 }); }
  B.add(new THREE.ConeGeometry(br + 0.8, 3, 8), new THREE.Matrix4().makeTranslation(bx, by + 4.9, bz), '#3e8f86', 'plain', { outlineT: 0.08 });
  K.ramp(bx - 2, bz + br - 0.6, bx + 2, bz + br + 4, 'z', by, terrainAt(bx, bz + br + 4), '#e8e2d4', false, by - 2);
  H.reserve([bx - br - 4, bz - br - 4, bx + br + 4, bz + br + 6]);
  // a finial, a scalloped valance under the eaves, a balustrade between the posts (open at the steps)
  B.add(new THREE.SphereGeometry(0.42, 10, 8), new THREE.Matrix4().makeTranslation(bx, by + 6.6, bz), '#e8b53a', 'plain', { outlineT: 0.04, solid: false });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2, a1 = a + Math.PI / 4, p = [bx + Math.cos(a) * (br - 1), bz + Math.sin(a) * (br - 1)], q = [bx + Math.cos(a1) * (br - 1), bz + Math.sin(a1) * (br - 1)], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ry = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    const at = (t, y) => new THREE.Matrix4().makeRotationY(ry).setPosition(U.lerp(p[0], q[0], t), by + y, U.lerp(p[1], q[1], t));
    B.add(new THREE.BoxGeometry(L, 0.3, 0.14), at(0.5, 3.4), '#f2efe6', 'plain', { outlineT: 0.03, solid: false }); for (let k = 0; k < 7; k++) B.add(new THREE.CylinderGeometry(L / 14, L / 14, 0.1, 10).rotateX(Math.PI / 2), at((k + 0.5) / 7, 3.27), k % 2 ? '#e4572e' : '#f2efe6', 'plain', { outlineT: 0.02, solid: false });
    if (Math.sin((a + a1) / 2) > 0.8) continue; B.add(new THREE.BoxGeometry(L, 0.1, 0.12), at(0.5, 0.85), '#3e8f86', 'plain', { outlineT: 0.02, edges: false }); for (let k = 1; k < 8; k++) B.add(new THREE.BoxGeometry(0.07, 0.8, 0.07), at(k / 8, 0.42), '#f2efe6', 'plain', { outlineT: 0.015, edges: false, solid: false }); }
  // a lantern under the roof, a bulb at each post; the camera stays under the roof with you
  B.box(bx - 0.28, by + 2.9, bz - 0.28, bx + 0.28, by + 3.45, bz + 0.28, '#ffe2a6', 'lamp', { outlineT: 0.03, edges: false }); K.cyl(bx, by + 3.45, bz, 0.04, 1.0, '#2a2838', { outline: 0, seg: 5 }); W.lamps.push([bx, by + 3.1, bz]); if (H.pool) H.pool(bx, bz, 8, '#ffc870', by);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; B.add(new THREE.SphereGeometry(0.13, 8, 6), new THREE.Matrix4().makeTranslation(bx + Math.cos(a) * (br - 0.6), by + 2.75, bz + Math.sin(a) * (br - 0.6)), '#ffe2a6', 'lamp', { outlineT: 0.015, solid: false }); }
  (W.camBoxes = W.camBoxes || []).push({ x0: bx - br - 2, y0: by + 2.62, z0: bz - br - 2, x1: bx + br + 2, y1: by + 4.4, z1: bz + br + 2 });
  // three players, all in brass: a tuba and two horns
  const band = [[bx - 2.4, bz - 0.6, 0.35, by], [bx + 2.4, bz - 0.6, -0.35, by], [bx, bz - 2.2, 0, by]]; H.standers(band, 'lake');
  band.forEach(([x, z, yaw, y], i) => { const fx = Math.sin(yaw), fz = Math.cos(yaw), put = (g, up, f, side = 0) => B.add(g, new THREE.Matrix4().makeRotationY(yaw).setPosition(x + fx * f + fz * side, y + up, z + fz * f - fx * side), '#e8b53a', 'plain', { outlineT: 0.025, edges: false, solid: false });
    if (i === 2) { put(new THREE.TorusGeometry(0.3, 0.09, 6, 14), 1.05, 0.42); put(new THREE.CylinderGeometry(0.42, 0.08, 0.75, 12), 1.75, 0.45, 0.2); }
    else { put(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 6).rotateX(Math.PI / 2), 1.46, 0.55); put(new THREE.CylinderGeometry(0.05, 0.2, 0.3, 10).rotateX(-Math.PI / 2), 1.46, 1.0); } });
  H.spot('bandstand', bx, bz, 30, { inner: 13 });
  for (let i = 0; i < 10; i++) { const a = r() * 6.28, d = br + 6 + r() * 10; const x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d; if (H.clearOf(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0)) H.picnic(x, z, 'lake', r); }
}
// The old town's station: another world from the streets above it. Neon along the walls, big enamel panels, a woman with a
// synthesizer and her loudspeakers. (The hall itself: undergroundHall, metro.js)
function underTown(H) {
  const { K, B, W } = H, st = W.stations.find(s => s.under); if (!st) return; const M = W.metro, N = M.N, PH = 1.2, HW = STN.hw, CY = STN.ceil, p = st.p, hn = 16, flat = { outlineT: 0, edges: false }, thin = { outlineT: 0.03, edges: false };
  const P = (k) => M.pts[(st.i + k + N) % N], at = (q, o) => [q.x - q.dz * o, q.z + q.dx * o], door = (k, sd) => st.exits.some(e => e.sd === sd && k >= e.k - 1.6 && k <= e.k + 1.6);
  const PAL = ['#19e0ff', '#3f8dff', '#8a5cff', '#e04bff', '#ff4fa0'], _a = new THREE.Color(), _b = new THREE.Color(), mix = (t) => { const u = U.clamp(t, 0, 0.999) * 4, i = Math.floor(u); return '#' + _a.set(PAL[i]).lerp(_b.set(PAL[i + 1]), u - i).getHexString(); };
  const NE = [], HA = [];      // (tubes that shine by day too: a lamp's colour only comes up at night; and the glow round them)
  const wallBox = (k0, k1, sd, o0, y0, y1, t, c, kind = 'plain', op = flat) => { const lit = kind === 'neon'; const a = P(Math.floor(k0)), b = P(Math.floor(k1)), L3 = M.step, ax = a.x + a.dx * L3 * (k0 % 1), az = a.z + a.dz * L3 * (k0 % 1), bx = b.x + b.dx * L3 * (k1 % 1), bz = b.z + b.dz * L3 * (k1 % 1), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), o = sd * (HW - o0 - t / 2), mx = (ax + bx) / 2 - dz / l * o, mz = (az + bz) / 2 + dx / l * o;
    const mm = new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz)).setPosition(mx, a.y + (y0 + y1) / 2, mz), tube = (e) => new THREE.BoxGeometry(t + e, y1 - y0 + e * 2, l + 0.02);
    if (lit) { NE.push([tube(0), mm, c]); for (const e of [0.10, 0.18, 0.28, 0.40, 0.55, 0.75]) HA.push([new THREE.PlaneGeometry(l, y1 - y0 + e * 2).rotateY(-sd * Math.PI / 2).translate(-sd * (t / 2 + 0.03), 0, 0), mm, c]); } else B.add(tube(0), mm, c, kind, op); };
  for (let k = -hn; k < hn; k++) for (const sd of [-1, 1]) {
    const t = (k + hn) / (2 * hn), c = mix(sd > 0 ? t : 1 - t);
    wallBox(k, k + 1, sd, 0.05, CY - 0.62, CY - 0.5, 0.12, c, 'neon'); if (!door(k + 0.5, sd)) wallBox(k, k + 1, sd, 0.02, PH, PH + 1.05, 0.10, '#2b2f52'), wallBox(k, k + 1, sd, 0.04, PH + 1.05, PH + 1.13, 0.12, c, 'neon');
  }
  // the panels: night-blue enamel, moons and hills and rails in flat colours
  const r = U.rng(909), disc = (q, sd, u, y, rad, c, half, o) => { const [x, z] = at(q, sd * (HW - o)), g = new THREE.CylinderGeometry(rad, rad, 0.05, 28, 1, false, 0, half ? Math.PI : Math.PI * 2); g.rotateZ(Math.PI / 2); B.add(g, new THREE.Matrix4().makeRotationY(Math.atan2(q.dx, q.dz)).setPosition(x + q.dx * u, q.y + y, z + q.dz * u), c, 'plain', flat); };
  for (const sd of [-1, 1]) for (const k of [-14, -5, 1, 7]) { if ([k, k + 1, k + 2, k + 3].some(j => door(j, sd))) continue; const q = P(k + 1), y0 = PH + 1.5, y1 = CY - 1.0; wallBox(k, k + 3, sd, 0.03, y0, y1, 0.08, '#1c2148', 'plain', thin);
    const C = ['#ff7a59', '#ffc94d', '#2fc4b2', '#7a6cff', '#f2ead8']; for (let i = 0; i < 4; i++) disc(q, sd, -1.9 + i * 2.35 + r() * 0.5, y0 + 0.02, 0.9 + r() * 0.35, C[(i + k + 20) % 4], true, 0.15 + i * 0.012); disc(q, sd, 1.2 + r() * 2.6, y1 - 0.95, 0.62, C[4], false, 0.14); for (let i = 0; i < 3; i++) wallBox(k + 0.1, k + 2.9, sd, 0.12, y1 - 0.35 - i * 0.16, y1 - 0.28 - i * 0.16, 0.03, C[(i + k + 21) % 4]); }
  for (const [L, o] of [[NE, { vertexColors: true }], [HA, { vertexColors: true, transparent: true, opacity: 0.085, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }]]) { const m = new THREE.Mesh(mergeParts(L), new THREE.MeshBasicMaterial(o)); m.renderOrder = o.transparent ? 4 : 0; W.group.add(m); }
  // the player, on the north platform between the two stairways, and her two stacks of speakers
  const q = P(-2), sd = -1, [bx, bz] = at(q, sd * 7.2), yaw = Math.atan2(q.dz * sd, -q.dx * sd) + Math.PI, py = q.y + PH, F = [-q.dz * -sd, q.dx * -sd];
  H.busker('synth', bx, bz, Math.atan2(F[0], F[1]), false, py + 0.02);
  for (const s of [-1, 1]) { const x = bx + q.dx * s * 2.5 - F[0] * 0.55, z = bz + q.dz * s * 2.5 - F[1] * 0.55, m = (dy, o = 0) => new THREE.Matrix4().makeRotationY(Math.atan2(F[0], F[1])).setPosition(x + F[0] * o, py + dy, z + F[1] * o);
    for (const [h, y, rad] of [[1.05, 0.53, 0.36], [0.85, 1.49, 0.25]]) { B.add(new THREE.BoxGeometry(0.95, h, 0.7), m(y), '#23202e', 'plain', thin); for (const [rr, c, o] of [[rad, '#4a4658', 0.36], [rad * 0.72, '#17151f', 0.375], [rad * 0.3, mix(s > 0 ? 0.85 : 0.1), 0.39]]) { const g = new THREE.CylinderGeometry(rr, rr, 0.03, 20); g.rotateX(Math.PI / 2); B.add(g, m(y, o), c, rr < 0.12 ? 'lamp' : 'plain', flat); } }
    W.boxes.push({ x0: x - 0.5, y0: py - 0.2, z0: z - 0.45, x1: x + 0.5, y1: py + 1.92, z1: z + 0.45, tag: 'crate' }); }
  W.spots.push({ key: 'underground', x: p.x + p.dx * 6, y: py, z: p.z + p.dz * 6, r: 66, inner: 46, w: 0, under: true });
}
// What had fallen off the edge when the map was drawn together, and was missed: the bandstand and its brass band (on the lawn
// above the lake road), the saxophone on the tower's plaza, the flute by the forest pond, gulls sitting on the quay and the pier.
// In real coordinates
function broughtBack(H) {
  const W = H.W; bandstand(H, -38, 460, U.rng(1911));
  underTown(H);
  H.busker('sax', 134, -80, 0.5); H.busker('flute', -311, 130, -Math.PI / 2);
  const y = terrainAt(400, PLAN.docksQuayZ - 1.5) + 0.02;
  (W.gullSpots = W.gullSpots || []).push([330, PLAN.docksQuayZ - 1, 5, y], [505, PLAN.docksQuayZ - 1, 6, y], [612, PLAN.docksQuayZ - 1, 4, y]);
}

function fillLakeshore(H) {
  const { K, W, B } = H, r = U.rng(1303);
  const R = PLAN.byKey.lake.rect;
  // a sea wall along the beach side of the promenade: one long ledge to grind (gaps at the pier and marina)
  const prom = []; for (let x = R[0] + 4; x <= R[2] + 160; x += 12) if (x >= LIDO.x1 + 2) prom.push([x, shoreZ(x) - 34 + 5.4]);
  const parts = []; let cur = [];
  for (const p of prom) { if (Math.abs(p[0] + 360) < 9 || Math.abs(p[0]) < 8 || p[0] > 296) { if (cur.length > 1) parts.push(cur); cur = []; } else cur.push(p); }
  if (cur.length > 1) parts.push(cur);
  // (the sea wall itself, with its boardwalk, is laid in real coordinates: grachten.js, shore)
  // paths across the lawn, with lamps and benches
  const paths = [
    [[-1000, 870], [-860, 940], [-700, 920], [-560, 990], [-420, 960], [-260, 1010], [-100, 980], [60, 1030], [200, 1000]],
    [[-900, 860], [-880, 1000], [-820, 1150]], [[-600, 860], [-560, 990], [-600, 1150]], [[-300, 860], [-260, 1010], [-230, 1160]], [[0, 860], [60, 1030], [40, 1160]],
  ];
  for (const P of paths) {
    H.path(P, 3.2, '#d9cdb0'); H.line(P, 2);
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let t = 10; t < L - 6; t += 26) {
        const x = ax + ux * t - uz * 3, z = az + uz * t + ux * 3;
        if (!H.clearOf(x - 2, z - 2, x + 2, z + 2, 0)) continue;
        if ((t / 26 | 0) % 2) H.lamp(x, z, { style: 'globe', h: 3.6, color: '#1f2a3a', sound: false });
        else H.bench(x, z, Math.abs(ux) > Math.abs(uz), { color: '#7a5a3a' });
      }
    }
  }
  bandstand(H, -620, 1040, r);      // (off the compact map: it plays by the lake now, see broughtBack)
  // groves: clumps of trees with open meadows between
  for (let g = 0; g < 18; g++) {
    const gx = R[0] + 40 + r() * (R[2] - R[0] - 80), gz = R[1] + 30 + r() * 230, n = 6 + Math.floor(r() * 9), col = pick(r, ['#5f8f45', '#4f7f42', '#6f9a50', '#7aa04a', '#3f7a45']);
    for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 16, x = gx + Math.cos(a) * d, z = gz + Math.sin(a) * d; if (H.clearOf(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 1)) { H.tree(x, z, { s: 0.9 + r() * 0.7, h: 3.6 + r() * 1.6, color: col, color2: '#7aa055' }); H.reserve([x - 1.5, z - 1.5, x + 1.5, z + 1.5]); } }
  }
  buildFerris(H, -250, shoreZ(-250) - 72);     // (just behind the promenade)
  // a playground, an ice-cream kiosk, picnics and groups across the lawn
  H.playground(-150, 920, r, 'lake');
  H.kiosk(-380, 930, Math.PI, '#f2c14e', r, 'lake'); H.kiosk(120, 940, Math.PI, '#d9779a', r, 'lake');
  for (let i = 0; i < 60; i++) {
    const x = R[0] + 30 + r() * (R[2] - R[0] - 60), z = R[1] + 20 + r() * (shoreZ(x) - 60 - R[1]);
    if (!H.clearOf(x - 2, z - 2, x + 2, z + 2, 1)) continue;
    if (r() < 0.6) H.picnic(x, z, 'lake', r); else H.group(x, z, 2 + Math.floor(r() * 3), 'lake');
    H.reserve([x - 2, z - 2, x + 2, z + 2]);
  }
  // flower beds and a few groves of birches by the paths
  for (let i = 0; i < 24; i++) { const x = R[0] + 40 + r() * (R[2] - R[0] - 80), z = R[1] + 30 + r() * 260; if (H.clearOf(x - 3, z - 3, x + 3, z + 3, 1)) { H.flowerBed(x, z, 2.4, r); H.reserve([x - 3, z - 3, x + 3, z + 3]); } }
  // on the beach: sunbathers, a volleyball net, people paddling
  const sun = [];
  for (let i = 0; i < 50; i++) { const x = R[0] + 40 + r() * (R[2] - R[0] - 80), z = shoreZ(x) - 3 - r() * 12; if (Math.abs(x + 360) < 10 || Gracht.mouth(x, 4) || (x > -210 && x < 160)) continue; sun.push([x, z, r() * 6, terrainAt(x, z), r() < 0.6 ? 'ground' : undefined]); }
  H.standers(sun, 'lake');
  for (const vx of [-880, -402]) { const vz = shoreZ(vx) - 9, y = terrainAt(vx, vz); for (const s of [-1, 1]) H.put(H.SH.CYL, vx, y + 1.2, vz + s * 4.5, 0.06, 2.4, 0.06, '#f2efe6', 'plain', 0.02); H.put(H.SH.BOX, vx, y + 2.1, vz, 0.04, 0.8, 9, '#f2efe6', 'plain', 0.02); H.standers([[vx - 4, vz - 2, Math.PI / 2], [vx - 4, vz + 2, Math.PI / 2], [vx + 4, vz, -Math.PI / 2], [vx + 4, vz + 3, -Math.PI / 2]], 'lake'); }
  H.walkers(paths, 60, 'lake');
  H.walkers([prom.map(p => [p[0], p[1] - 8])], 40, 'lake');
  (W.gullSpots = W.gullSpots || []).push([-360, shoreZ(-360) + 100, 5, 2.7], [-300, shoreZ(-300) + 2, 6, 2.1]);
}

// between the park and the avenue: a skatepark, ball courts, allotments
function buildSkatepark(H) {
  const { K, W, B } = H, r = U.rng(1405);
  // the skatepark
  const [sx0, sz0, sx1, sz1] = SKATE;
  const y = PLAN.skateY;
  if (H.clearOf(sx0, sz0, sx1, sz1, 0)) {
    H.patch(SKATE, '#a9a49a', 'tiles', 0.06);
    // a path up from the old town's ring street
    { const pts = [[300, -548], [304, -600], [298, -640], [300, SKATE[3] + 1]]; groundRibbon.noLog = true; groundRibbon(B, pts, 5, '#c8c1b4', 'walk', 0.08, 3); groundRibbon.noLog = false; H.line(pts, 3.5); }
    // quarter pipes at both ends (curved: steeper as they rise), each in short straight pieces
    const qp = (xWall, dir) => {
      const D = 6, Hh = 3.2, n = 6;
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n, h0 = Hh * t0 * t0, h1 = Hh * t1 * t1;
        const xa = xWall - dir * D * (1 - t0), xb = xWall - dir * D * (1 - t1);
        K.ramp(Math.min(xa, xb), sz0 + 3, Math.max(xa, xb), sz1 - 3, 'x', dir > 0 ? y + h0 : y + h1, dir > 0 ? y + h1 : y + h0, '#d8d4cc', false, y);
      }
      K.box(xWall - (dir > 0 ? 0 : 1.2), y, sz0 + 3, xWall + (dir > 0 ? 1.2 : 0), y + Hh, sz1 - 3, '#bdb8ae', 'paving', { outlineT: 0.05 });
      K.rail([[xWall + dir * 0.15, y + Hh + 0.05, sz0 + 3.2], [xWall + dir * 0.15, y + Hh + 0.05, sz1 - 3.2]], { color: '#e9e4f5', posts: false, round: 0 });
    };
    qp(sx0 + 14, -1); qp(sx1 - 14, 1);
    // funbox in the middle with a rail and ramps
    const fx = (sx0 + sx1) / 2, fz = (sz0 + sz1) / 2;
    K.box(fx - 8, y - 0.1, fz - 5, fx + 8, y + 1.1, fz + 5, '#bdb8ae', 'paving', { outlineT: 0.05 });
    K.ramp(fx - 16, fz - 5, fx - 8, fz + 5, 'x', y, y + 1.1, '#d8d4cc', false, y);
    K.ramp(fx + 8, fz - 5, fx + 16, fz + 5, 'x', y + 1.1, y, '#d8d4cc', false, y);
    K.rail([[fx - 14, y + 1.0, fz - 9], [fx - 7, y + 2.0, fz - 9], [fx + 7, y + 2.0, fz - 9], [fx + 14, y + 1.0, fz - 9]], { color: '#ff7a5a', round: 1.5 });
    K.rail([[fx - 12, y + 0.7, fz + 10], [fx + 12, y + 0.7, fz + 10]], { color: '#f2c14e', round: 0 });
    // banks along the long sides, ledges, a pyramid
    K.ramp(sx0 + 12, sz0, sx1 - 12, sz0 + 7, 'z', y + 2.2, y, '#d8d4cc', false, y - 0.5);
    K.ramp(sx0 + 12, sz1 - 7, sx1 - 12, sz1, 'z', y, y + 2.2, '#d8d4cc', false, y - 0.5);
    K.rail([[sx0 + 14, y + 2.25, sz0 + 0.3], [sx1 - 14, y + 2.25, sz0 + 0.3]], { color: '#e9e4f5', round: 0, postMax: 3 });
    K.rail([[sx0 + 14, y + 2.25, sz1 - 0.3], [sx1 - 14, y + 2.25, sz1 - 0.3]], { color: '#e9e4f5', round: 0, postMax: 3 });
    for (const [lx, lz] of [[sx0 + 20, fz - 16], [sx1 - 30, fz + 16]]) { K.box(lx, y - 0.1, lz - 0.8, lx + 12, y + 0.6, lz + 0.8, '#9a9488', 'paving', { outlineT: 0.04 }); K.rail([[lx + 0.2, y + 0.62, lz - 0.7], [lx + 11.8, y + 0.62, lz - 0.7]], { hidden: true }); K.rail([[lx + 0.2, y + 0.62, lz + 0.7], [lx + 11.8, y + 0.62, lz + 0.7]], { hidden: true }); }
    // graffiti panels (colour blocks) and skaters hanging out
    for (let i = 0; i < Math.floor((sx1 - sx0 - 20) / 22); i++) H.put(H.SH.BOX, sx0 + 10 + i * 22, y + 1.2, sz1 + 1.2, 10, 2.4, 0.3, pick(r, ['#ff7a5a', '#2f8f9d', '#f2c14e', '#8a5a9e', '#3e8f86']), 'plain', 0.04);
    H.standers([[sx0 + 8, sz0 + 4, 1, y], [sx0 + 9, sz0 + 6, 2.5, y], [sx1 - 6, fz, -1.6, y], [fx, sz1 - 2, 3.1, y + 2.2]], 'park');
    H.reserve([sx0 - 8, sz0 - 2, sx1 + 8, sz1 + 2]);
  }
}

function fillSouthStrip(H) {
  const { K, W, B } = H, r = U.rng(1404);
  const z0 = 190, z1 = PLAN.avenueZ - 18;
  // two ball courts with players
  for (const [cx, cz] of [[-760, 265], [-380, 265]]) {
    if (!H.clearOf(cx - 16, cz - 10, cx + 16, cz + 10, 0)) continue;
    H.patch([cx - 16, cz - 10, cx + 16, cz + 10], '#c4704a', 'tiles', 0.08);
    for (const s of [-1, 1]) { const hy = terrainAt(cx + s * 14, cz); H.put(H.SH.CYL, cx + s * 14.5, hy + 1.6, cz, 0.08, 3.2, 0.08, '#e9e4f5', 'plain', 0.02); H.put(H.SH.BOX, cx + s * 14, hy + 3.1, cz, 0.06, 1, 1.6, '#f2efe6', 'plain', 0.02); }
    H.group(cx - 5, cz, 3, 'park'); H.group(cx + 6, cz + 2, 3, 'park');
    H.reserve([cx - 16, cz - 10, cx + 16, cz + 10]);
  }
  // allotments: neat beds, sheds, people bending over them
  for (let x0a = -1010; x0a < -660; x0a += 22 + r() * 6) for (let z0a = z0 + 6; z0a < z1 - 8; z0a += 16 + r() * 5) {
    const x = x0a + (r() - 0.5) * 3, z = z0a + (r() - 0.5) * 2;
    if (!H.clearOf(x, z, x + 20, z + 14, 0)) continue;
    const y0 = terrainAt(x + 10, z + 7);
    for (let k = 0; k < 4; k++) H.put(H.SH.BOX, x + 2.5 + k * 4.5, y0 + 0.12, z + 7, 3, 0.25, 11, pick(r, ['#6a4a32', '#5a8a3a', '#7a9a4a', '#6a4a32']), 'plain', 0);
    for (let k = 0; k < 8; k++) H.put(H.SH.ICO, x + 2.5 + (k % 4) * 4.5, y0 + 0.4, z + 4 + Math.floor(k / 4) * 6, 0.9, 0.5, 2, pick(r, ['#4f8a4a', '#6fa85a', '#8aa04a']), 'flat', 0);
    if (r() < 0.4) { H.put(H.SH.BOX, x + 18, y0 + 1, z + 2.5, 2.4, 2, 2.4, pick(r, ['#8a6a4a', '#5a7a8a', '#a05a4a']), 'wood', 0.04); }
    if (r() < 0.5) H.standers([[x + 4 + r() * 12, z + 3 + r() * 8, r() * 6]], 'park');
    H.reserve([x, z, x + 20, z + 14]);
  }
  // trees and benches along a path through the strip
  const P = [[-1020, z1 - 2], [-280, z1 - 2]];
  H.path(P, 3, '#d9cdb0'); H.walkers([P], 30, 'park');
  for (let x = -1000; x < -290; x += 16) { const z = z1 - 7; if (H.clearOf(x - 1, z - 1, x + 1, z + 1, 0)) H.tree(x, z, { s: 0.9, color: pick(r, ['#5f8f45', '#6f9a50']) }); }
}

function fillObservatory(H) {
  const { K, W, B } = H, r = U.rng(1505);
  // (the compact summit: what's kept of the district is about x −5…208, z −1363…−1154 in this frame)
  const R = [-5, -1363, 208, -1154];
  // radio dishes on the meadow: tilted bowls on pedestals, a rail round each rim
  for (const [dx, dz, ds, remote] of [[22, -1332, 7, 'market'], [186, -1340, 6, 'docks'], [12, -1228, 6, 'canals']]) {
    const y = terrainAt(dx, dz);
    (W.dishes = W.dishes || []).push({ x: dx, z: dz, r: ds, remote });
    const mh = Paint.on ? 4.9 - 0.21 * ds : 5;      // (up to the bowl's underside; it stood up inside it)
    K.cyl(dx, y - 0.3, dz, 1.2, mh + 0.3, '#d9d4c8', { outline: 0.05, seg: 10 });
    const tilt = 0.6, yaw = Math.atan2(dx - 90, dz + 1200);
    const dish = new THREE.SphereGeometry(ds, 16, 6, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38);
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ')); m.setPosition(dx, y + 5 + ds * 0.79, dz);
    if (!Paint.on) B.add(dish, m, '#f2efe6', 'plain', { outlineT: 0.1 });
    else {      // a real dish: a smooth bowl with an inside, ribs and hoops behind it, a yoke, and its horn on four legs
      const P0 = Math.PI * 0.62, P = (a, ph, rad) => V3(Math.cos(a) * Math.sin(ph) * rad, Math.cos(ph) * rad, Math.sin(a) * Math.sin(ph) * rad).applyMatrix4(m);
      B.add(new THREE.SphereGeometry(ds, 32, 8, 0, Math.PI * 2, P0, Math.PI - P0), m, '#e6e2d8', 'plain', { outlineT: 0, edges: false });
      const inn = new THREE.SphereGeometry(ds - 0.12, 32, 8, 0, Math.PI * 2, P0, Math.PI - P0), ix = inn.index.array, nn = inn.attributes.normal; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
      B.add(inn, m, '#f6f3ea', 'plain', { outlineT: 0, edges: false });
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (let k = 0; k < 4; k++) K.rod(P(a, P0 + (Math.PI * 0.93 - P0) * k / 4, ds + 0.1), P(a, P0 + (Math.PI * 0.93 - P0) * (k + 1) / 4, ds + 0.1), 0.09, '#a9b1b8', 0); }
      for (const ph of [0.72, 0.84]) for (let i = 0; i < 24; i++) K.rod(P(i / 24 * Math.PI * 2, Math.PI * ph, ds + 0.1), P((i + 1) / 24 * Math.PI * 2, Math.PI * ph, ds + 0.1), 0.07, '#a9b1b8', 0);
      K.cyl(dx, y + mh - 0.75, dz, 1.5, 0.6, '#8f99a3', { outline: 0.04, seg: 12 }); K.cyl(dx, y - 0.3, dz, 1.9, 0.8, '#b9b0a0', { outline: 0.04, seg: 12, kind: 'concrete' });
      for (const a of [0, Math.PI]) for (const o of [-0.5, 0.5]) { const q0 = V3(dx + Math.cos(-yaw + a) * 1.4, y + mh - 0.5, dz + Math.sin(-yaw + a) * 1.4), q1 = P(a + o, Math.PI * 0.84, ds + 0.15), C0 = V3(0, 0, 0).applyMatrix4(m); if ([0.4, 0.6, 0.8].every(t => q0.clone().lerp(q1, t).distanceTo(C0) > ds + 0.05)) K.rod(q0, q1, 0.16, '#8f99a3', 0.03); }      // (only those that stay under the bowl)
      const hub = V3(0, -ds * 0.42, 0).applyMatrix4(m), tip = V3(0, -ds * 0.27, 0).applyMatrix4(m);
      for (let i = 0; i < 4; i++) K.rod(P(i * Math.PI / 2 + 0.4, Math.PI * 0.7, ds - 0.15), tip, 0.07, '#6f7a86', 0.015);
      K.rod(hub, tip, 0.42, '#d5563a', 0.03);
    }
    // the rim: a tilted ring (grindable)
    const rim = [], rr = ds * Math.sin(Math.PI * 0.38), hy = -ds * Math.cos(Math.PI * 0.38);
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, p = V3(Math.cos(a) * rr, hy + 0.15, Math.sin(a) * rr).applyMatrix4(m); rim.push([p.x, p.y, p.z]); }
    K.rail(rim, { loop: true, color: '#e9e4f5', posts: false, round: 1 });
    W.boxes.push({ x0: dx - 1.2, y0: y - 1, z0: dz - 1.2, x1: dx + 1.2, y1: y + 5, z1: dz + 1.2, tag: 'dish' });
    H.reserve([dx - ds, dz - ds, dx + ds, dz + ds]);
    H.sound(dx, y, dz, ds + 6, 'dish');
  }
  // standing stones in a ring (jump from top to top)
  const cx = 176, cz = -1232, ry = terrainAt(cx, cz);
  if (H.clearOf(cx - 18, cz - 18, cx + 18, cz + 18, 0)) {
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, x = cx + Math.cos(a) * 14, z = cz + Math.sin(a) * 14, h = 1.4 + (i % 3) * 0.5, yy = terrainAt(x, z); K.box(x - 1, yy - 0.5, z - 0.7, x + 1, yy + h, z + 0.7, pick(r, ['#9a9488', '#8a8478', '#a8a296']), 'paving', { outlineT: 0.06 }); }
    H.reserve([cx - 18, cz - 18, cx + 18, cz + 18]);
    H.group(cx, cz, 3, 'obs');
  }
  // dry stone walls along the slope (long ledges)
  for (const W2 of [[[2, -1262], [40, -1286], [41.4, -1289.8]], [[44.2, -1297.4], [56, -1330], [48, -1358]], [[132, -1262], [160, -1290], [204, -1296]], [[150, -1350], [200, -1356]]]) H.ledge(W2, { h: 0.7, w: 0.8, color: '#a8a296', kind: 'paving' });
  // wildflowers, picnics, a few people looking at the view
  for (let i = 0; i < 40; i++) { const x = R[0] + 20 + r() * (R[2] - R[0] - 40), z = R[1] + 20 + r() * (R[3] - R[1] - 40); if (H.clearOf(x - 3, z - 3, x + 3, z + 3, 1)) { H.flowerBed(x, z, 2.5 + r() * 2, r); H.reserve([x - 3, z - 3, x + 3, z + 3]); } }
  for (let i = 0; i < 16; i++) { const x = R[0] + 20 + r() * (R[2] - R[0] - 40), z = R[1] + 60 + r() * (R[3] - R[1] - 80); if (H.clearOf(x - 2, z - 2, x + 2, z + 2, 1)) { H.picnic(x, z, 'obs', r); H.reserve([x - 2, z - 2, x + 2, z + 2]); } }
  // sheep, grazing: a cloud of wool on dark legs, the head down in the grass or up to look at you
  { const B0 = Animals.ball, wool = '#f4efe4', wool2 = '#e6dfd2', face = '#3a3438', LG = Animals.limb;
    const flock = (up) => mergeParts([B0(0.40, 0.36, 0.56, 0, 0.72, 0, wool), B0(0.34, 0.32, 0.32, 0, 0.80, 0.30, wool), B0(0.36, 0.33, 0.32, 0, 0.78, -0.32, wool2), B0(0.28, 0.22, 0.30, 0.15, 0.90, 0.02, wool), B0(0.28, 0.22, 0.30, -0.15, 0.90, -0.06, wool2), B0(0.09, 0.11, 0.08, 0, 0.74, -0.62, wool2),
      ...(up ? [LG([0, 0.86, 0.48], [0, 1.02, 0.66], 0.16, 0.10, wool), B0(0.095, 0.11, 0.16, 0, 1.06, 0.76, face, 0.35), B0(0.11, 0.07, 0.09, 0, 1.17, 0.68, wool), ...Animals.both(s => [B0(0.085, 0.022, 0.045, s * 0.15, 1.08, 0.68, face, 0, 0, -s * 0.35)])]
        : [LG([0, 0.72, 0.50], [0, 0.46, 0.76], 0.16, 0.10, wool), B0(0.09, 0.15, 0.11, 0, 0.32, 0.86, face, -0.35), B0(0.11, 0.08, 0.09, 0, 0.47, 0.80, wool), ...Animals.both(s => [B0(0.085, 0.022, 0.045, s * 0.15, 0.41, 0.82, face, 0, 0, -s * 0.35)])]),
      ...[-1, 1].flatMap(s => [LG([s * 0.17, 0.52, 0.30], [s * 0.17, 0, 0.31], 0.052, 0.036, face, 6), LG([s * 0.17, 0.52, -0.32], [s * 0.17, 0, -0.33], 0.052, 0.036, face, 6)])]);
    const G2 = [flock(false), flock(true)], c = new THREE.Color();
    for (let i = 0; i < 26; i++) { const x = 120 + r() * 85, z = -1360 + r() * 60; if (!H.clearOf(x - 1, z - 1, x + 1, z + 1, 0)) continue; const y = terrainAt(x, z), a = r() * 6, g = G2[i % 3 === 0 ? 1 : 0], M = new THREE.Matrix4().makeRotationY(a).setPosition(x, y - 0.02, z), P = g.attributes.color.array;
      // (one piece per colour: the batch gives each piece a single one)
      const by = {}; for (let v = 0; v < P.length; v += 9) { const k = [P[v], P[v + 1], P[v + 2]].map(q => q.toFixed(3)).join(); (by[k] = by[k] || []).push(v); }
      for (const k in by) { const idx = by[k], pos = new Float32Array(idx.length * 9), nor = new Float32Array(idx.length * 9); idx.forEach((v, n) => { for (let q = 0; q < 9; q++) { pos[n * 9 + q] = g.attributes.position.array[v + q]; nor[n * 9 + q] = g.attributes.normal.array[v + q]; } }); const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); const [cr, cg, cb] = k.split(',').map(Number); B.add(gg, M, '#' + c.setRGB(cr, cg, cb).getHexString(), 'plain', { outlineT: 0, edges: false, solid: false }); }
      W.boxes.push({ x0: x - 0.45, y0: y - 0.5, z0: z - 0.45, x1: x + 0.45, y1: y + 1.0, z1: z + 0.45, tag: 'sheep' }); }
  }
  H.walkers([[[10, -1170], [50, -1200], [96, -1250], [148, -1268]]], 8, 'obs');
}

function fillPark(H) {
  const { K, W, B } = H, r = U.rng(1606);
  // picnics and people in the clearings, logs to grind on
  for (const [cx, cz, cr] of [[-900, -888, 40], [-660, -510, 60], [-760, -100, 34], [-560, -1300, 48], [-440, -1000, 26]]) {
    for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = r() * cr * 0.7, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (H.clearOf(x - 2, z - 2, x + 2, z + 2, 0.5)) { H.picnic(x, z, 'park', r); H.reserve([x - 2, z - 2, x + 2, z + 2]); } }
    for (let i = 0; i < 2; i++) {
      const a = r() * 6.28, d = cr * 0.5, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, ya = r() * 3, L = 7 + r() * 5;
      const x0 = x - Math.cos(ya) * L / 2, z0 = z - Math.sin(ya) * L / 2, x1 = x + Math.cos(ya) * L / 2, z1 = z + Math.sin(ya) * L / 2;
      if (!H.clearOf(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), 0.5)) continue;
      const y0 = terrainAt(x0, z0), y1 = terrainAt(x1, z1);
      K.rod(V3(x0, y0 + 0.4, z0), V3(x1, y1 + 0.4, z1), 0.42, '#6b4a35', 0.05);
      K.rail([[x0, y0 + 0.84, z0], [x1, y1 + 0.84, z1]], { hidden: true });
      W.boxes.push({ x0: Math.min(x0, x1), y0: Math.min(y0, y1) - 1, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1: Math.min(y0, y1) + 0.6, z1: Math.max(z0, z1), tag: 'log' });
      H.reserve([Math.min(x0, x1) - 1, Math.min(z0, z1) - 1, Math.max(x0, x1) + 1, Math.max(z0, z1) + 1]);
    }
  }
  (W.pigeonSpots = W.pigeonSpots || []).push([-660, -510, 8]);
}

function fillOldTown(H) {
  const { K, W, B } = H, r = U.rng(1707);
  // people chatting on the lanes and squares of the old town
  const OR = PLAN.byKey.oldtown.rect;
  for (let i = 0; i < 40; i++) { const x = U.lerp(OR[0], OR[2], r()), z = U.lerp(OR[1], OR[3], r()); if (H.clearOf(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0.3)) { H.group(x, z, 2 + Math.floor(r() * 2), 'oldtown'); H.reserve([x - 1.5, z - 1.5, x + 1.5, z + 1.5]); } }
  // flower beds and benches in the old town's gaps
  for (let i = 0; i < 300; i++) {
    const x = U.lerp(OR[0], OR[2], r()), z = U.lerp(OR[1], OR[3], r());
    if (!H.clearOf(x - 2.5, z - 2.5, x + 2.5, z + 2.5, 0.5)) continue;
    const t = r();
    if (t < 0.4) H.flowerBed(x, z, 1.8, r); else if (t < 0.6) H.bench(x, z, r() < 0.5, { color: '#7a5a3a' }); else if (t < 0.8) H.tree(x, z, { s: 0.8, color: pick(r, ['#6f9a50', '#8aa04a', '#5f8f45']) }); else H.picnic(x, z, 'oldtown', r);
    H.reserve([x - 2.5, z - 2.5, x + 2.5, z + 2.5]);
  }
  H.walkers(W.oldLanes || [], 40, 'oldtown');
  // handrails down the steep lanes: long grinds into town, broken at the junctions
  const lanes = W.oldLanes || [], joins = [];
  for (const L of lanes) for (const p of L) if (lanes.filter(M => M !== L && M.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1)).length) joins.push(p);
  for (const L of lanes.slice(0, 4)) {
    let run = [];
    const flush = () => { if (run.length > 4) { K.rail(run, { color: '#e9e4f5', postColor: '#3a3550', round: 2 }); for (let k = 0; k < run.length; k += 2) H.sound(run[k][0], run[k][1] - 0.9, run[k][2], 1.6, 'fence'); } run = []; };
    for (let i = 0; i < L.length - 1; i++) {
      const [ax, az] = L[i], [bx, bz] = L[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      for (let t = 0; t < len; t += 3) {
        const cx = ax + ux * t, cz = az + uz * t, x = cx - uz * 3.0, z = cz + ux * 3.0;
        if (joins.some(j => Math.hypot(j[0] - cx, j[1] - cz) < 10)) { flush(); continue; }
        run.push([x, terrainAt(x, z) + 0.95, z]);
      }
    }
    flush();
  }
}

function fillDocks(H) {
  const { K, W, B } = H, r = U.rng(1808);
  const R = PLAN.byKey.docks.rect, QZ = PLAN.docksQuayZ;
  // pipelines on stilts between the sheds and the yard: long grinds, jump to the stacks
  // (routed through the yard and along the east fence, clear of the sheds and the container rows)
  const py = 3.8 + 2.6;
  H.wave([[482, py, 477], [556, py, 477], [574, py + 1.4, 505], [574, py + 1.4, 660], [574, py, 694]], '#c9a24a', { kind: 'pipe', radius: 0.32, round: 6, stubs: true, collar: '#5b6078' });
  H.wave([[1026, py - 1, 500], [1026, py + 0.8, 640], [1026, py - 0.4, 780], [1026, py + 0.8, 930], [1026, py - 1, 1100]], '#8a8fa8', { kind: 'pipe', radius: 0.3, round: 8, stubs: true });
  // workers in groups, crates and pallets to hop over
  for (let i = 0; i < 14; i++) { const x = R[0] + 20 + r() * (R[2] - R[0] - 40), z = R[1] + 20 + r() * (QZ - R[1] - 40); if (H.clearOf(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0.3)) { H.group(x, z, 2 + Math.floor(r() * 2), 'docks'); H.reserve([x - 1.5, z - 1.5, x + 1.5, z + 1.5]); } }
  for (let i = 0; i < 40; i++) {
    const x = R[0] + 20 + r() * (R[2] - R[0] - 40), z = R[1] + 20 + r() * (QZ - R[1] - 40);
    if (!H.clearOf(x - 2, z - 2, x + 2, z + 2, 0.5)) continue;
    const y = terrainAt(x, z), n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) K.box(x - 1.2, y + k * 1.1 - (k ? 0 : 0.2), z - 1, x + 1.2, y + (k + 1) * 1.1, z + 1, pick(r, ['#a07a4a', '#8a6a3a', '#b8905a']), 'wood', { outlineT: 0.04 });
    H.reserve([x - 2, z - 2, x + 2, z + 2]);
  }
  (W.gullSpots = W.gullSpots || []).push([700, QZ + 1, 6, 3.9], [900, QZ + 1, 5, 3.9]);
}

// the big wheel on the lakeshore: it turns very slowly; jump onto a cabin roof from the platform and ride up
function buildFerris(H, x, z) {
  const { K, W, B } = H;
  const gy = terrainAt(x, z), R = 22, n = 16, ay = gy + 2.2 + 0.6 + R + 0.4;
  H.reserve([x - 26, z - 9, x + 26, z + 9]);
  H.blob(x, z, 17, 10, '#d8cbb0', 'tiles', 0.08, 9);
  // A-frame legs on both sides of the wheel
  for (const sz of [-3.2, 3.2]) for (const sx of [-1, 1]) K.rod(V3(x + sx * 13, gy, z + sz), V3(x, ay, z + sz * 0.7), 0.45, '#e9e4f5', 0.06);
  K.rod(V3(x, ay, z - 3), V3(x, ay, z + 3), 0.7, '#bdb8ce', 0.06);
  // boarding platform beside the bottom of the wheel, with a ramp up
  const py = gy + 1.5;
  K.box(x - 4, gy - 0.3, z + 2.2, x + 4, py, z + 6.5, '#c4523a', 'plain', { outlineT: 0.06 });
  K.ramp(x - 4, z + 6.5, x + 4, z + 13, 'z', py, gy, '#c4523a', false, gy - 0.3);
  K.rail([[x - 3.8, py + 1, z + 6.3], [x + 3.8, py + 1, z + 6.3]], { color: '#f2efe6', postMax: 1.2, round: 0 });
  // the turning part: rims, spokes, bulbs; cabins are instanced and stay upright
  const parts = [];
  for (const sz of [-1.6, 1.6]) {
    parts.push([new THREE.TorusGeometry(R, 0.24, 5, 64), T4(0, 0, sz), '#e9e4f5'], [new THREE.TorusGeometry(R * 0.55, 0.14, 4, 40), T4(0, 0, sz), '#e9e4f5']);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; parts.push([new THREE.CylinderGeometry(0.09, 0.09, R, 4), T4(Math.cos(a) * R / 2, Math.sin(a) * R / 2, sz, 0, 0, a - Math.PI / 2), '#d9d4ea']); }
  }
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; parts.push([new THREE.CylinderGeometry(0.12, 0.12, 3.4, 5), T4(Math.cos(a) * R, Math.sin(a) * R, 0, Math.PI / 2, 0, 0), '#bdb8ce']); }
  const wheel = solid(parts, 0.05);
  const bulbs = [];
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; for (const sz of [-1.6, 1.6]) bulbs.push([new THREE.SphereGeometry(0.28, 5, 4), T4(Math.cos(a) * (R + 0.3), Math.sin(a) * (R + 0.3), sz + Math.sign(sz) * 0.2), '#ffffff']); }
  const bulbMesh = new THREE.Mesh(mergeParts(bulbs), W.mats.lamp);
  const rot = new THREE.Group(); rot.add(wheel, bulbMesh); rot.position.set(x, ay, z); W.group.add(rot);
  const cabG = mergeParts([
    [new THREE.BoxGeometry(2.2, 1.9, 2.4), T4(0, -1.85, 0), '#ffffff'], [new THREE.BoxGeometry(2.5, 0.22, 2.7), T4(0, -0.75, 0), '#ffffff'],
    [new THREE.BoxGeometry(2.24, 0.75, 2.0), T4(0, -1.55, 0), '#c9e2f0'], [new THREE.BoxGeometry(1.8, 0.75, 2.44), T4(0, -1.55, 0), '#c9e2f0'],
    [new THREE.CylinderGeometry(0.07, 0.07, 0.65, 4), T4(0, -0.32, 0), '#d9d4ea'],
  ]);
  const cabs = new THREE.InstancedMesh(cabG, toon('#ffffff', { noCache: true }), n); cabs.frustumCulled = false; cabs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const cc = new THREE.Color(); for (let i = 0; i < n; i++) cabs.setColorAt(i, cc.set(['#e4572e', '#f2c14e', '#2f8f9d', '#d9779a'][i % 4]));
  W.group.add(cabs);
  W.ferris = { x, y: ay, z, R, n, rot, cabs, a: 0, w: (Math.PI * 2) / 150, cab: [], hit: { tag: 'lift', vx: 0, vz: 0, ferris: true } };
  for (let i = 0; i < n; i++) W.ferris.cab.push({ x: 0, y: 0, vx: 0, vy: 0 });
  H.sound(x, gy + 3, z, 14, 'ferris');
  H.walkers([[[x - 30, z + 14], [x + 30, z + 14]]], 8, 'lake');
}

// ============================================================
//  the cable car: from the lakeshore lawn up over the canals and the forest to a clearing near the top
//  of the ridge. The gondolas never stop (jump onto a roof from a station platform); the cables are
//  long, sagging grinds — ride one all the way down to the lake.
// ============================================================
const CABLE = { A: [-520, 470], B: [-430, -650], spans: 6, lift: 34, off: 3.6, hang: 3.4, speed: 7, gap: 150 };
function buildCable(H) {
  const { K, W, B, F } = H, C = CABLE;
  const [ax, az] = C.A, [bx, bz] = C.B, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
  // keep the corridor clear of houses and trees
  H.line([C.A, C.B], 9);
  // tower positions (ends are the stations, lower so the gondolas come within reach)
  const towers = [];
  for (let i = 0; i <= C.spans; i++) {
    const t = i / C.spans, x = ax + (bx - ax) * t, z = az + (bz - az) * t, g = terrainAt(x, z);
    const end = i === 0 || i === C.spans;
    towers.push({ x, z, g, y: g + (end ? 4.3 : C.lift), end });
  }
  const line = (sd) => towers.map(T => [T.x + nx * C.off * sd, T.y, T.z + nz * C.off * sd]);
  const dipK = 0.45;
  // the grindable cables (the rail system draws them and adds the sag)
  for (const sd of [-1, 1]) K.rail(line(sd), { kind: 'cable', sag: dipK, posts: false, radius: 0.07, color: '#2a2838' });
  // towers: tapered steel legs, a cross-arm at the top with sheaves
  for (const T of towers) {
    if (T.end) continue;
    const h = T.y - T.g + 0.6, yaw = Math.atan2(ux, uz);
    B.add(new THREE.CylinderGeometry(0.9, 2.4, h, 4), new THREE.Matrix4().makeRotationY(Math.PI / 4 + yaw).setPosition(T.x, T.g + h / 2 - 0.3, T.z), '#9aa0b4', 'plain', { outlineT: 0.08, edges: false });
    B.add(new THREE.BoxGeometry(C.off * 2 + 2.4, 0.9, 1.2), new THREE.Matrix4().makeRotationY(yaw).setPosition(T.x, T.y + 0.5, T.z), '#c4523a', 'plain', { outlineT: 0.06, edges: false });
    for (const sd of [-1, 1]) K.cyl(T.x + nx * C.off * sd, T.y + 0.05, T.z + nz * C.off * sd, 0.55, 0.3, '#2a2838', { outline: 0.02, seg: 10 });
    W.boxes.push({ x0: T.x - 1.4, y0: T.g - 1, z0: T.z - 1.4, x1: T.x + 1.4, y1: T.y - 1, z1: T.z + 1.4, tag: 'tower' });
    F.add(new THREE.CylinderGeometry(0.8, 2.2, h, 4), new THREE.Matrix4().makeTranslation(T.x, T.g + h / 2, T.z), '#9aa0b4');
    H.reserve([T.x - 4, T.z - 4, T.x + 4, T.z + 4]);
  }
  // stations: a platform you can reach from a ramp, a roof over the wheel house
  for (const [k, T] of [[0, towers[0]], [1, towers[C.spans]]]) {
    const dir = k === 0 ? 1 : -1, cx = T.x - ux * dir * 6, cz = T.z - uz * dir * 6, py = T.g + 1.6;
    const yaw = Math.atan2(ux, uz), hw = C.off + 3.2;
    H.blob(cx, cz, 18, 18, '#d8cbb0', 'tiles', 0.08, 11);
    for (const sd of [-1, 1]) {
      // a platform under each line, beside the gondola path
      const px = cx + nx * (C.off + 2.6) * sd, pz = cz + nz * (C.off + 2.6) * sd;
      K.box(px - 2.2, T.g - 0.3, pz - 2.2, px + 2.2, py, pz + 2.2, '#c4523a', 'plain', { outlineT: 0.05 });
      K.ramp(px - 2.2, pz + 2.2, px + 2.2, pz + 7, 'z', py, T.g, '#c4523a', false, T.g - 0.3);
    }
    // the wheel house roof, high over the turnaround
    const rx = T.x + ux * dir * 2, rz = T.z + uz * dir * 2;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.cyl(rx + nx * hw * sx + ux * 4 * sz, T.g - 0.2, rz + nz * hw * sx + uz * 4 * sz, 0.3, T.y + 2.6 - T.g, '#e9e4f5', { outline: 0.03, seg: 6 });
    B.add(new THREE.BoxGeometry(hw * 2 + 1, 0.6, 10), new THREE.Matrix4().makeRotationY(yaw).setPosition(rx, T.y + 2.8, rz), '#3e8f86', 'plain', { outlineT: 0.06, edges: false });
    // the bull wheel the cable turns round, hung from a column under the roof, and the frame that holds it
    K.cyl(T.x, T.y - 0.25, T.z, C.off + 0.25, 0.5, '#2a2838', { outline: 0.03, seg: 20 });
    K.cyl(T.x, T.y - 0.1, T.z, C.off - 0.6, 0.35, '#c4523a', { outline: 0.02, seg: 20 });
    K.cyl(T.x, T.y + 0.25, T.z, 0.45, 2.3, '#9aa0b4', { outline: 0.03, seg: 8 });
    B.add(new THREE.BoxGeometry(1.2, T.y - T.g + 0.6, 1.2), new THREE.Matrix4().makeRotationY(yaw).setPosition(T.x + ux * dir * 2.4, (T.y + T.g) / 2 - 0.2, T.z + uz * dir * 2.4), '#9aa0b4', 'plain', { outlineT: 0.06, edges: false });
    B.add(new THREE.BoxGeometry(0.8, 0.8, 3.2), new THREE.Matrix4().makeRotationY(yaw).setPosition(T.x + ux * dir * 1.2, T.y + 0.3, T.z + uz * dir * 1.2), '#9aa0b4', 'plain', { outlineT: 0.06, edges: false });
    W.boxes.push({ x0: T.x + ux * dir * 2.4 - 0.7, y0: T.g - 1, z0: T.z + uz * dir * 2.4 - 0.7, x1: T.x + ux * dir * 2.4 + 0.7, y1: T.y - 0.6, z1: T.z + uz * dir * 2.4 + 0.7, tag: 'tower' });
    H.reserve([cx - 18, cz - 18, cx + 18, cz + 18]);
    H.standers([[cx + nx * 9, cz + nz * 9, yaw, T.g], [cx - nx * 9 + ux * 3, cz - nz * 9 + uz * 3, yaw + 2, T.g]], k === 0 ? 'lake' : 'park');
    H.bench(cx - ux * dir * 10, cz - uz * dir * 10, Math.abs(nx) > Math.abs(nz), { view: true });
  }
  // the cable's shape, for the gondolas: piecewise segments with the same sag the rail uses
  const segs = []; let s0 = 0;
  for (let i = 0; i < towers.length - 1; i++) { const a = towers[i], b = towers[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z, b.y - a.y); segs.push({ a, b, l, s0, dip: dipK * l / 20 }); s0 += l; }
  const turn = Math.PI * C.off;
  W.cable = { segs, len: s0, turn, loop: 2 * s0 + 2 * turn, ux, uz, nx, nz, off: C.off, speed: C.speed, n: Math.floor((2 * s0 + 2 * turn) / C.gap), A: towers[0], B: towers[towers.length - 1] };
}
// where a gondola is on its loop: up the +side line, round the top wheel, down the -side line, round the bottom
function cableAt(cb, s, out) {
  s = ((s % cb.loop) + cb.loop) % cb.loop;
  let u, sd;
  if (s < cb.len) { u = s; sd = 1; out.dir = 1; }
  else if (s < cb.len + cb.turn) {
    const a = (s - cb.len) / cb.turn * Math.PI, T = cb.B;     // round the top: from +side through the far end to -side
    out.x = T.x + cb.nx * cb.off * Math.cos(a) + cb.ux * cb.off * Math.sin(a); out.z = T.z + cb.nz * cb.off * Math.cos(a) + cb.uz * cb.off * Math.sin(a);
    out.y = T.y; out.dir = 0; out.yaw = Math.atan2(cb.ux, cb.uz) + a; return out;
  } else if (s < 2 * cb.len + cb.turn) { u = 2 * cb.len + cb.turn - s; sd = -1; out.dir = -1; }
  else {
    const a = (s - 2 * cb.len - cb.turn) / cb.turn * Math.PI, T = cb.A;
    out.x = T.x - cb.nx * cb.off * Math.cos(a) - cb.ux * cb.off * Math.sin(a); out.z = T.z - cb.nz * cb.off * Math.cos(a) - cb.uz * cb.off * Math.sin(a);
    out.y = T.y; out.dir = 0; out.yaw = Math.atan2(cb.ux, cb.uz) + Math.PI + a; return out;
  }
  let g = cb.segs[cb.segs.length - 1]; for (const q of cb.segs) if (u <= q.s0 + q.l) { g = q; break; }
  const t = U.clamp((u - g.s0) / g.l, 0, 1);
  out.x = U.lerp(g.a.x, g.b.x, t) + cb.nx * cb.off * sd; out.z = U.lerp(g.a.z, g.b.z, t) + cb.nz * cb.off * sd;
  out.y = U.lerp(g.a.y, g.b.y, t) - 4 * g.dip * t * (1 - t);
  out.yaw = Math.atan2(cb.ux * sd, cb.uz * sd);
  return out;
}

// ============================================================
//  MORE PLACES — a music garden by the lake, a carousel, vineyard terraces on the hill,
//  the canal mouth (rowing club, food trucks, string lights), beach huts
// ============================================================
function fillExtras(H) {
  const r = U.rng(2024);
  musicGarden(H, -500, 905, r);
  carousel(H, 250, 288, r);
  vineyards(H, r);
  canalMouth(H, r);
  beachHuts(H, r);
  wild(H, r);
}

// the woods and the hills: boulders, stumps, ferns, mushrooms — and along the trails, the odd
// accident: a rock on the edge, a fallen tree across the way, a dirt kicker, a puddle
function wild(H, r) {
  const { K, W, B, S } = H;
  const PR = PLAN.byKey.park.rect;
  // the forest floor: ferns and low bushes everywhere between the trunks
  for (let i = 0; i < 2600; i++) {
    const x = PR[0] + 6 + r() * (PR[2] - PR[0] - 12), z = PR[1] + 6 + r() * (PR[3] - PR[1] - 12);
    if (!H.clearOf(x - 0.8, z - 0.8, x + 0.8, z + 0.8, 0)) continue;
    const y = terrainAt(x, z);
    if (r() < 0.65) for (let k = 0; k < 2; k++) H.fern(x + (r() - 0.5) * 1.2, y + 0.28, z + (r() - 0.5) * 1.2, 0.55 + r() * 0.3, 0.6 + r() * 0.4, 0.55 + r() * 0.3, pick(r, ['#4f7a3a', '#5f8a45', '#3f6a35', '#6a8a3a']), 'flat', 0, r() * 6);
    else H.put(H.SH.ICO, x, y + 0.35, z, 1.0 + r() * 0.6, 0.55 + r() * 0.2, 1.0 + r() * 0.6, pick(r, ['#3f6a35', '#4a7a3e', '#557f3a']), 'flat', 0.05, r() * 6);
  }
  // in among the trees
  for (let i = 0; i < 1400; i++) {
    const x = PR[0] + 10 + r() * (PR[2] - PR[0] - 20), z = PR[1] + 10 + r() * (PR[3] - PR[1] - 20);
    const t = r() * 0.86;
    if (t < 0.18) { if (!H.clearOf(x - 3, z - 3, x + 3, z + 3, 0.5)) continue; const n = 1 + Math.floor(r() * 4); for (let k = 0; k < n; k++) H.rock(x + (r() - 0.5) * 5, z + (r() - 0.5) * 5, 0.6 + r() * (k === 0 ? 1.6 : 0.8), r); H.reserve([x - 3, z - 3, x + 3, z + 3]); }
    else if (t < 0.28) { if (!H.clearOf(x - 1, z - 1, x + 1, z + 1, 0.3)) continue; H.stump(x, z, r); H.reserve([x - 1, z - 1, x + 1, z + 1]); }
    else if (t < 0.8) { if (!H.clearOf(x - 1, z - 1, x + 1, z + 1, 0)) continue; const y = terrainAt(x, z); for (let k = 0; k < 3; k++) H.fern(x + (r() - 0.5) * 1.4, y + 0.3, z + (r() - 0.5) * 1.4, 0.5 + r() * 0.3, 0.6 + r() * 0.4, 0.5 + r() * 0.3, pick(r, ['#4f7a3a', '#5f8a45', '#3f6a35']), 'flat', 0); }
    else if (t < 0.86) {
      if (!H.clearOf(x - 2, z - 2, x + 2, z + 2, 0)) continue;
      const y = terrainAt(x, z), n = 5 + Math.floor(r() * 6);
      for (let k = 0; k < n; k++) { const a = k / n * 6.28, mx = x + Math.cos(a) * 1.3, mz = z + Math.sin(a) * 1.3, my = terrainAt(mx, mz); H.put(H.SH.CYL, mx, my + 0.1, mz, 0.04, 0.2, 0.04, '#f2efe6', 'plain', 0); H.put(H.SH.ICO, mx, my + 0.22, mz, 0.15, 0.08, 0.15, k % 3 ? '#c4523a' : '#e8b84a', 'flat', 0.01); }
      H.sound(x, y, z, 1.8, 'mushroom');
    }
  }
  // along the trails
  const lampsNear = (x, z) => (W.lamps || []).some(l => Math.abs(l[0] - x) < 3 && Math.abs(l[2] - z) < 3) || (W.benches || []).some(b => Math.abs(b.x - x) < 3.5 && Math.abs(b.z - z) < 3.5);
  for (const T of (W.parkTrails || [])) {
    for (let i = 0; i < T.length - 1; i++) {
      const [ax, az] = T[i], [bx, bz] = T[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let t = 15 + r() * 30; t < L - 12; t += 30 + r() * 45) {
        const cx = ax + ux * t, cz = az + uz * t, sd = r() < 0.5 ? -1 : 1, kind = r();
        if (lampsNear(cx, cz)) continue;
        if (kind < 0.3) { const o = 2.6 + r() * 1.2; H.rock(cx - uz * o * sd, cz + ux * o * sd, 0.9 + r() * 1.0, r); }
        else if (kind < 0.48) {
          // a fallen tree right across the trail: jump it, or grind it
          const len = 8 + r() * 4, sk = (r() - 0.5) * 0.5, dx = -uz * Math.cos(sk) + ux * Math.sin(sk), dz = ux * Math.cos(sk) + uz * Math.sin(sk);
          const x0 = cx - dx * len / 2, z0 = cz - dz * len / 2, x1 = cx + dx * len / 2, z1 = cz + dz * len / 2, y0 = terrainAt(x0, z0), y1 = terrainAt(x1, z1);
          K.rod(V3(x0, y0 + 0.38, z0), V3(x1, y1 + 0.38, z1), 0.4, '#6b4a35', 0.05);
          H.put(H.SH.ICO, x1 + dx * 0.6, y1 + 0.9, z1 + dz * 0.6, 1.4, 1.0, 1.4, '#5a7a3a', 'flat', 0.08);
          K.rail([[x0 + dx * 0.4, y0 + 0.8, z0 + dz * 0.4], [x1 - dx * 0.4, y1 + 0.8, z1 - dz * 0.4]], { hidden: true });
          for (let k = 0; k <= 4; k++) { const f = k / 4, lx = U.lerp(x0, x1, f), lz = U.lerp(z0, z1, f); W.boxes.push({ x0: lx - 0.45, y0: Math.min(y0, y1) - 1, z0: lz - 0.45, x1: lx + 0.45, y1: U.lerp(y0, y1, f) + 0.6, z1: lz + 0.45, tag: 'log' }); }
          H.sound(cx, terrainAt(cx, cz) + 0.6, cz, 2.5, 'plank');
        }
        else if (kind < 0.6) { const o = 2.4 + r() * 0.8; H.stump(cx - uz * o * sd, cz + ux * o * sd, r); }
        else if (kind < 0.78) {
          // a dirt kicker on the trail
          const y = terrainAt(cx, cz), ex = cx + ux * 3, ez = cz + uz * 3, ey = terrainAt(ex, ez) + 0.85;
          S.add(cx, y + 0.02, cz, ex, ey, ez, 1.2);
          B.add(new THREE.BoxGeometry(2.4, 0.4, 3.1), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.atan2(ey - y, 3), Math.atan2(ux, uz), 0, 'YXZ')).setPosition((cx + ex) / 2, (y + ey) / 2 - 0.2, (cz + ez) / 2), '#8a6a48', 'plain', { outlineT: 0.04, edges: false });
          B.add(new THREE.BoxGeometry(2.4, 0.9, 0.6), new THREE.Matrix4().makeRotationY(Math.atan2(ux, uz)).setPosition(ex + ux * 0.2, ey - 0.45, ez + uz * 0.2), '#7a5a3a', 'plain', { outlineT: 0.04, edges: false });
        }
        else if (kind < 0.9) {
          // a puddle: it splashes (in key) as you roll through
          const y = terrainAt(cx, cz); H.blob(cx, cz, 1.6 + r(), 1.1 + r() * 0.6, '#6f8a9a', 'plain', 0.09, i * 31 + (t | 0));
          H.sound(cx, y, cz, 1.8, 'puddle');
        }
        else { const o = 3 + r(); const mx = cx - uz * o * sd, mz = cz + ux * o * sd; for (let k = 0; k < 4; k++) { const px = mx + (r() - 0.5) * 1.5, pz = mz + (r() - 0.5) * 1.5, py = terrainAt(px, pz); H.put(H.SH.CYL, px, py + 0.12, pz, 0.05, 0.24, 0.05, '#f2efe6', 'plain', 0); H.put(H.SH.ICO, px, py + 0.27, pz, 0.18, 0.09, 0.18, '#c4523a', 'flat', 0.01); } H.sound(mx, terrainAt(mx, mz), mz, 2, 'mushroom'); }
      }
    }
  }
  // the hills: outcrops of rock on the observatory meadow and the ridge
  const OR = PLAN.byKey.obs.rect;
  for (let i = 0; i < 70; i++) {
    const x = OR[0] + 10 + r() * (OR[2] - OR[0] - 20), z = OR[1] + 10 + r() * (OR[3] - OR[1] - 20);
    if (!H.clearOf(x - 5, z - 5, x + 5, z + 5, 1)) continue;
    const n = r() < 0.3 ? 4 + Math.floor(r() * 4) : 1;
    for (let k = 0; k < n; k++) H.rock(x + (r() - 0.5) * 7, z + (r() - 0.5) * 7, 0.7 + r() * (k === 0 ? 2.2 : 1.0), r, { moss: r() < 0.2 });
    H.reserve([x - 5, z - 5, x + 5, z + 5]);
  }
  // driftwood and a few boulders on the beach
  for (let i = 0; i < 14; i++) {
    const x = -1000 + r() * 1200, z = shoreZ(x) - 4 - r() * 12;
    if (!H.clearOf(x - 2, z - 2, x + 2, z + 2, 0)) continue;
    if (r() < 0.5) H.rock(x, z, 0.8 + r() * 0.9, r, { moss: false, color: pick(r, ['#a39d92', '#b8b0a2']) });
    else { const a = r() * 3, L = 2.5 + r() * 3, y = terrainAt(x, z); K.rod(V3(x - Math.cos(a) * L / 2, y + 0.18, z - Math.sin(a) * L / 2), V3(x + Math.cos(a) * L / 2, y + 0.18, z + Math.sin(a) * L / 2), 0.18, '#b8a888', 0.03); }
    H.reserve([x - 2, z - 2, x + 2, z + 2]);
  }
}

// giant instruments on the lawn: a xylophone to skate across, chime tubes under a beam you grind,
// drums you bounce on
function musicGarden(H, gx, gz, r) {
  const { K, W, B } = H;
  if (!H.clearOf(gx - 34, gz - 22, gx + 34, gz + 22, 0)) return;
  H.blob(gx, gz, 33, 21, '#b5a688', 'gravel', 0.07, 5);
  const rain = ['#e4572e', '#f28c3a', '#f2c14e', '#a8c84a', '#3e8f86', '#2f8f9d', '#4a6ab8', '#8a5a9e'];
  // xylophone: bars rising in pitch from west to east (skate along it and it plays a scale)
  for (let k = 0; k < 15; k++) {
    const x = gx - 26 + k * 1.7, z = gz - 12, y = terrainAt(x, z), L = 4.6 - k * 0.15;
    K.box(x - 0.6, y - 0.2, z - L / 2, x + 0.6, y + 0.38, z + L / 2, rain[k % rain.length], 'plain', { outlineT: 0.04 });
    H.sound(x, y + 0.38, z, 1.0, 'xylo', { deg: k });
  }
  B.box(gx - 27, terrainAt(gx, gz - 15) - 0.1, gz - 15, gx - 1, terrainAt(gx, gz - 15) + 0.08, gz - 14.6, '#5a4a3a', 'wood', { outlineT: 0, edges: false });
  // chime tubes hanging from a beam: grind the beam and they ring in turn
  const cy = terrainAt(gx + 14, gz - 8), by = cy + 2.6;
  for (const sx of [gx + 4, gx + 26]) K.box(sx - 0.25, cy - 0.2, gz - 8.25, sx + 0.25, by, gz - 7.75, '#3a3550', 'plain', { outlineT: 0.04 });
  K.box(gx + 4, by, gz - 8.2, gx + 26, by + 0.3, gz - 7.8, '#3a3550', 'plain', { outlineT: 0.04 });
  K.rail([[gx + 4.3, by + 0.33, gz - 8], [gx + 25.7, by + 0.33, gz - 8]], { hidden: true, voice: 'balcony' });
  for (let k = 0; k < 12; k++) {
    const x = gx + 5.5 + k * 1.7, len = 2.0 - k * 0.1;
    H.put(H.SH.CYL, x, by - len / 2 - 0.1, gz - 8, 0.09, len, 0.09, '#d9d4ea', 'plain', 0.02);
    H.sound(x, by, gz - 8, 0.9, 'tube', { deg: k });
  }
  // drums: land on the skin and they boom (and throw you up a little)
  for (const [dx, dz, rad, h, k] of [[gx + 8, gz + 6, 2.2, 0.9, 0], [gx + 14, gz + 10, 1.7, 1.4, 1], [gx + 19, gz + 5, 1.3, 1.9, 2], [gx + 24, gz + 11, 1.0, 2.4, 3]]) {
    const y = terrainAt(dx, dz);
    K.cyl(dx, y - 0.2, dz, rad, h + 0.2, rain[(k * 2 + 1) % rain.length], { outline: 0.06, seg: 16 });
    K.cyl(dx, y + h, dz, rad + 0.08, 0.06, '#f2efe6', { outline: 0.02, seg: 16 });
    W.boxes.push({ x0: dx - rad * 0.75, y0: y - 1, z0: dz - rad * 0.75, x1: dx + rad * 0.75, y1: y + h + 0.06, z1: dz + rad * 0.75, tag: 'bounce', drum: k, nocam: true });
  }
  // an arch over the way in, benches, kids and parents
  for (const sx of [-1, 1]) K.box(gx - 30 + sx * 2.4 - 0.3, terrainAt(gx - 30, gz) - 0.2, gz - 0.3, gx - 30 + sx * 2.4 + 0.3, terrainAt(gx - 30, gz) + 3.6, gz + 0.3, '#e4572e', 'plain', { outlineT: 0.05 });
  K.box(gx - 33, terrainAt(gx - 30, gz) + 3.6, gz - 0.4, gx - 27, terrainAt(gx - 30, gz) + 4.1, gz + 0.4, '#f2c14e', 'plain', { outlineT: 0.05 });
  H.bench(gx - 10, gz + 14, true, { color: '#7a5a3a' }); H.bench(gx + 4, gz + 16, true, { color: '#7a5a3a' });
  const kids = []; for (let i = 0; i < 7; i++) kids.push([gx - 20 + r() * 44, gz - 4 + r() * 18, r() * 6]);
  H.standers(kids, 'lake'); W.npcs[W.npcs.length - 1].kids = true;
  H.reserve([gx - 34, gz - 22, gx + 34, gz + 22]);
}

// a carousel: the deck turns (ride it), horses rise and fall, a fairground organ plays nearby
function carousel(H, x, z, r) {
  const { K, W } = H;
  if (!H.clearOf(x - 14, z - 14, x + 14, z + 14, 0)) return;
  const y = terrainAt(x, z);
  H.blob(x, z, 14, 14, '#d8cbb0', 'tiles', 0.07, 7);
  K.cyl(x, y - 0.3, z, 7.6, 0.55, '#c9a24a', { outline: 0.06, seg: 24 });          // the fixed base
  W.boxes.push({ x0: x - 0.6, y0: y, z0: z - 0.6, x1: x + 0.6, y1: y + 5, z1: z + 0.6, tag: 'column' });
  W.carousel = { x, z, y: y + 0.55, R: 7.2, w: 0.45, a: 0 }; for (const a of [0.8, 2.9, 5.0]) W.lamps.push([x + Math.cos(a) * 5.2, y + 4.1, z + Math.sin(a) * 5.2]);      // (its bulbs light the horses)
  H.spot('carousel', x, z, 32, { inner: 15 });
  const ring = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; ring.push([x + Math.cos(a) * 10, y + 0.9, z + Math.sin(a) * 10]); }
  K.rail(ring, { loop: true, color: '#e9e4f5', postColor: '#c4523a', round: 1 });
  for (let i = 0; i < 8; i++) { const a = r() * 6.28, d = 11 + r() * 2; H.standers([[x + Math.cos(a) * d, z + Math.sin(a) * d, a + Math.PI]], 'business'); }
  H.reserve([x - 14, z - 14, x + 14, z + 14]);
}

// Lavaux on the observatory's south slope: dry-stone terrace walls along the contours (long level
// grinds), rows of vines between, a winemaker's house with a tower, people at work
// the painted look's vines: a length of leaves that bulges here and there and narrows to its top (three of them, by turns),
// and a bunch of grapes made of grapes
// a head of blossoms: seven little five-petalled cups on a dome, each tipped outwards
// a tuft of leaves: each a folded blade, up and out from the middle, drooping at the tip
const TUFTG = (() => { const o = [], t2 = (a, b, c) => { const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (up > 0) o.push(...a, ...b, ...c); else o.push(...a, ...c, ...b); };      // (seen from above: one side will do)
  for (let k = 0; k < 9; k++) { const ring = k < 3 ? 0 : 1, a = ring ? (k - 3) / 6 * 6.2832 : k / 3 * 6.2832 + 0.4, R = ring ? 0.95 : 0.5, h = ring ? 0.72 : 1.05, w = ring ? 0.34 : 0.28, c = Math.cos(a), s = Math.sin(a), p = (d, y, e) => [c * d - s * e, y, s * d + c * e]; const A = p(0.05, 0, 0), M = p(R * 0.55, h * 0.92, 0), L = p(R * 0.52, h * 0.78, w), Q = p(R * 0.52, h * 0.78, -w), T = p(R, h * (ring ? 0.62 : 0.98), 0); t2(A, L, M); t2(A, M, Q); t2(L, T, M); t2(M, T, Q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); const n = g.attributes.normal.array; for (let i = 0; i < n.length; i += 3) { if (n[i + 1] < 0) { n[i] *= -1; n[i + 1] *= -1; n[i + 2] *= -1; } n[i + 1] += 0.5; const l = Math.hypot(n[i], n[i + 1], n[i + 2]); n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return g; })();
const BLOOM = (() => { const pos = [], P = (a, t) => new THREE.Vector3(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a));
  for (let k = 0; k < 7; k++) { const n = k ? P(k / 6 * Math.PI * 2, 0.8) : new THREE.Vector3(0, 1, 0), c = n.clone().multiplyScalar(0.92), u = new THREE.Vector3(0, k ? 1 : 0, k ? 0 : 1).cross(n).normalize(), v = n.clone().cross(u), R = k ? 0.27 : 0.3;
    const rim = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, q = i % 2 ? 0.74 : 1; rim.push(c.clone().addScaledVector(u, Math.cos(a) * R * q).addScaledVector(v, Math.sin(a) * R * q).addScaledVector(n, 0.07)); }
    for (let i = 0; i < 10; i++) { const A = c, Bq = rim[i], C = rim[(i + 1) % 10]; pos.push(...A.toArray(), ...Bq.toArray(), ...C.toArray()); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const s = prepShape(g); s.solid = solidInfo(new THREE.IcosahedronGeometry(1, 0), true); return s; })();
// a clump of leaves, for what climbs: rounded and lumpy, no facets
const CLUMP = (() => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.92 + 0.14 * Math.sin(x * 4.1 + 1) * Math.sin(y * 3.7) + 0.10 * Math.sin(z * 5.3 + y * 2); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); const s = prepShape(g); s.solid = solidInfo(new THREE.IcosahedronGeometry(1, 0), true); return s; })();
// three wild flowers: their stems and blades, and their heads (both sides, seen from below too)
const WILD = (() => { const st = [], hd = [], tri = (o, a, b, c) => { o.push(...a, ...b, ...c, ...a, ...c, ...b); };
  for (const [x, z, h, tx, tz] of [[0, 0, 0.62, 0.05, 0.1], [0.26, 0.12, 0.46, 0.14, 0.02], [-0.16, 0.24, 0.4, -0.12, 0.08]]) {
    const X = x + tx, Z = z + tz; tri(st, [x - 0.02, -0.1, z], [x + 0.02, -0.1, z], [X, h, Z]); tri(st, [x, -0.1, z - 0.02], [x, -0.1, z + 0.02], [X, h, Z]);
    tri(st, [x - 0.03, -0.1, z], [x + 0.05, -0.1, z + 0.03], [x - tx * 2, h * 0.62, z - tz * 2 - 0.05]);
    for (let i = 0; i < 5; i++) { const p = k => { const a = k / 5 * Math.PI * 2, q = 0.115; return [X + Math.cos(a) * q, h + 0.05 - Math.cos(a) * q * tx * 3 - Math.sin(a) * q * tz * 3, Z + Math.sin(a) * q]; }; tri(hd, [X, h, Z], p(i), p(i + 1)); } }
  return [st, hd].map(o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); const n = new Float32Array(o.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return prepShape(g); }); })();
// a fern: eight arching fronds, broad in the middle, drooping at the tips (fits the cone it replaces: radius 1, −0.5…0.5)
const FERNF = (() => { const o = [], t2 = (a, b, c) => { for (const p of [a, b, c, a, c, b]) o.push(...p); };
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + (i % 2) * 0.2, hi = i % 2 ? 0.45 : 0.1, R = i % 2 ? 0.85 : 1.15, c = Math.cos(a), sn = Math.sin(a), P = (t, y, w) => [c * t * R - sn * w, y, sn * t * R + c * w];
    const A = P(0.02, -0.5, 0), B1 = P(0.42, hi, 0.2), B2 = P(0.42, hi, -0.2), M = P(0.42, hi - 0.09, 0), T = P(1, hi - 0.38, 0); t2(A, B1, M); t2(A, M, B2); t2(B1, T, M); t2(M, T, B2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); const n = new Float32Array(o.length); for (let i = 0; i < n.length; i += 9) { const k = (i / 18 | 0) % 2 ? 0.45 : -0.45; for (let j = 0; j < 9; j += 3) { const x = o[i + j], z = o[i + j + 2]; n[i + j] = x * 0.3 - z * k; n[i + j + 1] = 0.85; n[i + j + 2] = z * 0.3 + x * k; } } g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return prepShape(g); })();
// a tuft of reeds, one metre high: seven bending blades, three pieces each, seen from both sides
const REED = (() => { const o = [], q = (a, b, c, d) => { for (const t of [[a, b, c], [b, d, c], [a, c, b], [b, c, d]]) for (const p of t) o.push(...p); };
  for (let i = 0; i < 7; i++) { const a = i * 2.4, d = 0.1 + (i % 3) * 0.13, h = 0.68 + (i * 5 % 7) / 7 * 0.32, bx = Math.cos(a) * d, bz = Math.sin(a) * d, sx = -Math.sin(a + i) * 0.045, sz = Math.cos(a + i) * 0.045, L = [[0, 1, 0], [0.45, 0.95, 0.05], [0.8, 0.6, 0.15], [1, 0.06, 0.32]];
    const P = (k, s) => { const [t, w, b] = L[k]; return [bx * (1 + b * 3) + s * sx * w, t * h - 0.05, bz * (1 + b * 3) + s * sz * w]; }; for (let k = 0; k < 3; k++) q(P(k, -1), P(k, 1), P(k + 1, -1), P(k + 1, 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); const n = new Float32Array(o.length); for (let i = 0; i < n.length; i += 3) { n[i + 1] = 0.8; n[i + 2] = 0.6; } g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return prepShape(g); })();
const VINES = [0, 1, 2].map(v => { const g = new THREE.BoxGeometry(1, 1, 1, 4, 2, 1), P = g.attributes.position, r = U.rng(91 + v), n = new Map();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = [x, y, z].map(q => q.toFixed(2)).join(); if (!n.has(k)) n.set(k, [r(), r(), r()]); const [a, b, c] = n.get(k); P.setXYZ(i, Math.abs(x) > 0.49 ? x : x + (a - 0.5) * 0.08, y > 0.4 ? y - b * 0.16 : y < -0.4 ? y + b * 0.10 : y, z * (y > 0.4 ? 0.66 + c * 0.2 : y < -0.4 ? 0.7 + c * 0.2 : 1.0 + c * 0.22)); }
  const f = g.toNonIndexed(); f.computeVertexNormals(); const s = prepShape(f); s.solid = UNIT_SOLID; return s; });
const GRAPES = (() => { const pos = []; for (const [x, y, z, k] of [[-0.5, 0.55, 0.2, 0.5], [0.5, 0.5, -0.2, 0.5], [0, 0.6, 0.55, 0.45], [0.05, 0.55, -0.6, 0.45], [-0.3, 0.05, -0.2, 0.5], [0.3, 0.0, 0.25, 0.5], [0, -0.5, 0, 0.48], [0.02, -0.92, 0.02, 0.32]]) { const o = new THREE.OctahedronGeometry(k, 0), p = o.attributes.position.array; for (let i = 0; i < p.length; i += 3) pos.push(p[i] + x, p[i + 1] * 0.8 + y, p[i + 2] + z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const s = prepShape(g); s.solid = solidInfo(new THREE.IcosahedronGeometry(1, 0), true); return s; })();
function vineyards(H, r) {
  const { K, W, B, S } = H, P = PLAN.vineyards;
  const s0col = () => pick(r, ['#5a2e6a', '#4a2a5e', '#6a3a7a']);
  // the vineyard's outline (real coordinates): split into parcels around a few seeds, each with its own row
  // direction (along the slope's contour, give or take), grass paths between them, terraces here and there
  const inPoly = (x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9; for (const [x, z] of P) { bx0 = Math.min(bx0, x); bz0 = Math.min(bz0, z); bx1 = Math.max(bx1, x); bz1 = Math.max(bz1, z); }
  const seeds = [];
  for (let t = 0; t < 400 && seeds.length < 9; t++) { const x = U.lerp(bx0, bx1, r()), z = U.lerp(bz0, bz1, r()); if (inPoly(x, z) && seeds.every(s => Math.hypot(s.x - x, s.z - z) > 42)) {
    const gx = terrainAt(x + 3, z) - terrainAt(x - 3, z), gz = terrainAt(x, z + 3) - terrainAt(x, z - 3), a = (Math.hypot(gx, gz) > 0.05 ? Math.atan2(gz, gx) + Math.PI / 2 : r() * Math.PI) + (r() - 0.5) * 0.7;
    seeds.push({ x, z, a, ux: Math.cos(a), uz: Math.sin(a), sp: 2.2 + r() * 0.6, terr: r() < 0.5, leaf: pick(r, ['#4f7a34', '#5a8a3a', '#4a7030', '#638a3c', '#6f8f3e']), grape: r() < 0.6 ? pick(r, ['#5a2e6a', '#4a2a5e', '#6a3a7a']) : pick(r, ['#b8c25a', '#a8b84a']) }); } }
  const owner = (x, z) => { let a = null, da = 1e9, db = 1e9; for (const s of seeds) { const d = Math.hypot(s.x - x, s.z - z); if (d < da) { db = da; da = d; a = s; } else if (d < db) db = d; } return db - da < 5 ? null : a; };   // (null: on a path between parcels)
  for (const s of seeds) {
    const vx = -s.uz, vz = s.ux, R = Math.max(bx1 - bx0, bz1 - bz0);
    for (let k = -R / s.sp, n = 0; k < R / s.sp; k++, n++) {
      let run = [], t = -R, wire = [];
      const ox = s.x + vx * k * s.sp, oz = s.z + vz * k * s.sp;
      // every other row: the trellis wire over the posts is a grind, as long as the row runs unbroken
      const flushWire = () => { if (wire.length > 3) K.rail(wire, { hidden: true, voice: 'pipe' }); wire = []; };
      const flush = () => { flushWire(); if (s.terr && n % 4 === 0 && run.length > 3) H.ledge(run, { h: 0.7 + r() * 0.4, w: 0.6, color: pick(r, ['#b8ae9a', '#ada390', '#c2b8a2']), kind: 'paving', top: '#cfc6b4' }); run = []; };
      while (t < R) {
        const len = 3 + r() * 5, xm = ox + s.ux * (t + len / 2), zm = oz + s.uz * (t + len / 2);
        const ok = inPoly(xm, zm) && owner(xm, zm) === s && inPoly(ox + s.ux * t, oz + s.uz * t) && inPoly(ox + s.ux * (t + len), oz + s.uz * (t + len));
        if (ok && r() > 0.05 && H.clearOf(xm - len / 2, zm - len / 2, xm + len / 2, zm + len / 2, 0)) {
          const y = terrainAt(xm, zm), yaw = -s.a;
          // a row: a post at each end, the leafy hedge between them (taller than wide), dark trunks under it
          for (const e of [-0.5, 0.5]) H.put(H.SH.BOX, xm + s.ux * len * e, y + 0.75, zm + s.uz * len * e, 0.12, 1.5, 0.12, '#6a5040', 'wood', 0, yaw);
          H.put(H.SH.BOX, xm, y + 0.3, zm, len * 0.96, 0.6, 0.1, '#5a4434', 'wood', 0, yaw);
          // (in a few bushy lengths of their own height and width: one long box read as a green wall)
          { const m = Math.max(2, Math.round(len / 2)), sl = len * 0.97 / m;
            for (let q = 0; q < m; q++) { const hh = 0.8 + r() * 0.3, ww = 0.44 + r() * 0.14, o = -len * 0.485 + sl * (q + 0.5), sh = (r() - 0.5) * 0.08;
              H.put(Paint.on ? VINES[Math.floor(Math.abs(xm * 7 + zm * 3 + o * 5)) % 3] : H.SH.BOX, xm + s.ux * o + vx * sh, y + 0.55 + hh / 2, zm + s.uz * o + vz * sh, sl + 0.12, hh, ww, s.leaf, 'vine', 0.03, yaw); } }
          // grape bunches hanging under the leaves, both sides (purple or pale green by parcel)
          for (let g = -len / 2 + 0.8 + r() * 0.6, side = 1; g < len / 2 - 0.4; g += 1.1 + r() * 0.6, side = -side) {
            const gx = xm + s.ux * g + vx * 0.3 * side, gz = zm + s.uz * g + vz * 0.3 * side;
            H.put(Paint.on ? GRAPES : H.SH.ICO, gx, y + 0.66, gz, 0.21, 0.3, 0.21, s.grape, 'flat', 0.02, 0);
          }
          run.push([xm - vx * 1.1, zm - vz * 1.1]);
          if (n % 2) for (const e of [-0.5, 0.5]) { const wx = xm + s.ux * len * e, wz = zm + s.uz * len * e; wire.push([wx, terrainAt(wx, wz) + 1.62, wz]); }
        } else flush();
        t += len + 0.6 + (r() < 0.06 ? 3 : 0);
      }
      flush();
    }
    // a peach tree or two at the parcel's heart
    if (r() < 0.6 && H.clearOf(s.x - 2, s.z - 2, s.x + 2, s.z + 2, 0)) H.tree(s.x, s.z, { s: 0.6, h: 2.4, color: '#7a9a3a', far: false });
  }
  // the harvest: carts left on the paths (a sloped tailboard: a kicker onto the load), stacks of picking crates
  { let carts = 0, stacks = 0;
    for (let i = 0; i < 2000 && (carts < 6 || stacks < 10); i++) {
      const x = U.lerp(bx0, bx1, r()), z = U.lerp(bz0, bz1, r());
      if (!inPoly(x, z) || owner(x, z) || !H.clearOf(x - 3, z - 3, x + 3, z + 3, 0.3)) continue;
      const y = terrainAt(x, z), a = r() * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      if (carts < 6) {
        // the cart: a box of grapes on two wheels, a board from the ground up to its back
        const m = new THREE.Matrix4().makeRotationY(-a);
        B.add(new THREE.BoxGeometry(3.2, 1.0, 1.8), m.clone().setPosition(x, y + 1.0, z), '#8a5a32', 'wood', { outlineT: 0.05, edges: false });
        B.add(new THREE.BoxGeometry(3.0, 0.3, 1.6), m.clone().setPosition(x, y + 1.55, z), s0col(), 'flat', { outlineT: 0.03, edges: false });
        for (const sd of [-1, 1]) B.add(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 10), new THREE.Matrix4().makeRotationX(Math.PI / 2).premultiply(new THREE.Matrix4().makeRotationY(-a)).setPosition(x - sa * sd * 1.0, y + 0.55, z + ca * sd * 1.0), '#3a2a1a', 'plain', { outlineT: 0.03, edges: false });
        W.boxes.push({ x0: x - 1.7, y0: y, z0: z - 1.7, x1: x + 1.7, y1: y + 1.5, z1: z + 1.7, tag: 'cart' });
        const bx = x - ca * 3.6, bz = z - sa * 3.6;
        S.add(bx, terrainAt(bx, bz) + 0.02, bz, x - ca * 1.6, y + 1.5, z - sa * 1.6, 0.8);
        B.add(new THREE.BoxGeometry(2.4, 0.12, 1.5), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, -a, Math.atan2(1.5, 2.0), 'YXZ')).setPosition((bx + x - ca * 1.6) / 2, y + 0.78, (bz + z - sa * 1.6) / 2), '#b8894f', 'wood', { outlineT: 0.03, edges: false });
        H.reserve([x - 4, z - 4, x + 4, z + 4]); carts++;
      } else {
        // a stack of picking crates, 1 to 3 high, now and then two side by side
        const n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) K.box(x - 0.6, y + k * 0.7 - (k ? 0 : 0.2), z - 0.45, x + 0.6, y + (k + 1) * 0.7, z + 0.45, k % 2 ? '#c4523a' : '#b8894f', 'wood', { outlineT: 0.03 });
        if (r() < 0.5) K.box(x + 0.62, y - 0.2, z - 0.45, x + 1.82, y + 0.7, z + 0.45, '#b8894f', 'wood', { outlineT: 0.03 });
        H.reserve([x - 1, z - 1, x + 2, z + 1]); stacks++;
      }
    } }
  const x0 = bx0, x1 = bx1, z0 = bz0;
  // the winemaker's house at the top, with a little tower
  const top = P.reduce((a, b) => b[1] < a[1] ? b : a), hx = top[0] + 14, hz = top[1] + 30;
  if (H.clearOf(hx - 9, hz - 6, hx + 9, hz + 6, 0)) {
    const bb = H.bldg(hx - 8, hz - 5, hx + 8, hz + 5, 7, '#e6dcc4', { trim: '#8a6a4a', outline: 0.12, kind: 'house' });
    H.roof(hx - 8, hz - 5, hx + 8, hz + 5, bb.top, 3, '#9a5a3a', true);
    K.box(hx + 4, bb.hi, hz - 2, hx + 8, bb.top + 6, hz + 2, '#e6dcc4', 'house', { outlineT: 0.1 });
    B.add(new THREE.ConeGeometry(3, 3.4, 4), new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(hx + 6, bb.top + 7.7, hz), '#9a5a3a', 'plain', { outlineT: 0.06, edges: false });
    H.reserve([hx - 9, hz - 6, hx + 9, hz + 6]);
    H.cafe(hx - 8, hz + 6, hx + 4, hz + 12, 'obs', r, { table: '#e8dcc0', chair: '#6a4a3a', parasol: ['#f2efe6'] });
  }
  // a few people working the rows
  const pts = []; for (let i = 0; i < 40 && pts.length < 7; i++) { const x = U.lerp(x0, x1, r()), z = U.lerp(z0, bz1, r()); if (inPoly(x, z) && !owner(x, z)) pts.push([x, z, r() * 6]); }
  H.standers(pts, 'obs');
}

// the canal mouth: a rowing club, a pontoon along the water, food trucks round picnic tables under
// strings of lights
function canalMouth(H, r) {
  const { K, W, B } = H, C = PLAN.canal, ex = C.bendX + C.half;
  const x0 = ex + 20, x1 = PLAN.boulevardX - 20;     // (between the quay path and the boulevard)
  for (const zc of [840, 1130]) {
    const z0 = zc - 40, z1 = zc + 40;
    if (!H.clearOf(x0, z0, x1, z1, 0)) continue;
    H.blob((x0 + x1) / 2, zc, (x1 - x0) / 2 + 2, 42, '#c9b48e', 'gravel', 0.07, zc);
    for (let k = 0; k < 16; k++) { const tx = k < 8 ? x0 + 2 + (k % 2) * (x1 - x0 - 4) : U.lerp(x0 + 6, x1 - 6, (k - 8) / 7), tz = k < 8 ? U.lerp(z0 + 4, z1 - 4, Math.floor(k / 2) / 3) : (zc === 840 ? z1 - 2 : z0 + 2); H.tree(tx, tz, { s: 0.85, color: pick(r, ['#5f8f45', '#6f9a50', '#7aa04a']) }); }
    if (zc === 840) {
      // the rowing club: a long boathouse with racks of boats, a ramp down, the pontoon
      const bz0 = z0 + 6, bz1 = z0 + 34, bx0 = x0 + 2, bx1 = x0 + 16;
      const bb = H.bldg(bx0, bz0, bx1, bz1, 6, '#3f5a6a', { trim: '#f2efe6', outline: 0.12, kind: 'house' });
      H.roof(bx0, bz0, bx1, bz1, bb.top, 2.6, '#c4523a', false);
      for (let k = 0; k < 4; k++) H.put(H.SH.BOX, bx1 + 2.5, bb.hi + 0.6 + k * 0.5, (bz0 + bz1) / 2, 0.5, 0.12, 14, ['#f2c14e', '#e4572e', '#f2efe6', '#2f8f9d'][k], 'plain', 0.03);
      K.box(ex - 2.5, C.waterY - 0.2, z0 + 4, ex + 0.3, C.waterY + 0.3, z1 - 4, '#9a7a58', 'wood', { outlineT: 0.04 });
      for (let z = z0 + 6; z < z1 - 6; z += 8) H.put(H.SH.BOX, ex - 6, C.waterY + 0.15, z, 1.0, 0.25, 6, pick(r, ['#f2efe6', '#e4572e', '#2f8f9d']), 'plain', 0.03);
      H.standers([[bx1 + 3, bz0 + 3, 1.5], [bx1 + 3, bz0 + 5, 1.8], [ex + 1, z0 + 20, -1.6, C.waterY + 0.3]], 'canals');
    } else {
      // food trucks round a square of picnic tables, string lights criss-crossing
      const trucks = [[x0 + 4, z0 + 8, 0], [x0 + 4, z1 - 14, 0], [x1 - 9, z0 + 10, Math.PI], [x1 - 9, z1 - 16, Math.PI]];
      for (const [tx, tz] of trucks) {
        const y = terrainAt(tx, tz), c = pick(r, ['#e4572e', '#f2c14e', '#2f8f9d', '#d9779a', '#8a5a9e']);
        K.box(tx, y + 0.5, tz, tx + 5, y + 3.1, tz + 7, c, 'plain', { outlineT: 0.08 });
        H.put(H.SH.BOX, tx + 2.5, y + 2.6, tz + 7.6, 4.6, 0.06, 1.4, '#f2efe6', 'plain', 0.03, 0, 0.25);
        H.put(H.SH.BOX, tx + 2.5, y + 1.9, tz + 7.02, 3.6, 1.0, 0.05, '#2a2838', 'plain', 0);
        for (const [wx, wz] of [[tx + 1, tz + 1.5], [tx + 4, tz + 1.5], [tx + 1, tz + 5.5], [tx + 4, tz + 5.5]]) H.put(H.SH.CYL, wx, y + 0.45, wz, 0.45, 0.25, 0.45, '#1b1a24', 'plain', 0.02, 0, 0, Math.PI / 2);
        H.standers([[tx + 2.5, tz + 9.5, Math.PI], [tx + 1.5, tz + 10.2, Math.PI - 0.4]], 'canals');
      }
      const mx = (x0 + x1) / 2, mz = zc;
      H.cafe(mx - 10, mz - 8, mx + 10, mz + 8, 'canals', r, { table: '#a07a4a', chair: '#7a5a3a', busy: 0.75 });
      // string lights: sagging lines between poles, bulbs that glow at night
      const poles = [[x0 + 2, z0 + 2], [x1 - 2, z0 + 2], [x1 - 2, z1 - 2], [x0 + 2, z1 - 2]];
      for (const [px, pz] of poles) K.cyl(px, terrainAt(px, pz) - 0.2, pz, 0.12, 5.2, '#3a3550', { outline: 0.03, seg: 6 });
      for (const [a, b] of [[0, 2], [1, 3], [0, 1], [2, 3]]) {
        const [ax, az] = poles[a], [bx, bz] = poles[b], ya = terrainAt(ax, az) + 5, yb = terrainAt(bx, bz) + 5, L = Math.hypot(bx - ax, bz - az);
        const pts = []; for (let k = 0; k <= 20; k++) { const t = k / 20; pts.push(V3(U.lerp(ax, bx, t), U.lerp(ya, yb, t) - Math.sin(t * Math.PI) * L * 0.04, U.lerp(az, bz, t))); }
        B.add(tubeGeo(pts, 0.025, 3), null, '#2a2838', 'plain', { outlineT: 0, edges: false });
        for (let k = 1; k < 20; k++) { const p = pts[k]; B.add(new THREE.SphereGeometry(0.13, 5, 4), new THREE.Matrix4().makeTranslation(p.x, p.y - 0.15, p.z), pick(r, ['#ffe9b0', '#ffd0a0', '#fff3c4', '#ffb8b0']), 'lamp', { outlineT: 0, edges: false }); }
      }
      (W.pigeonSpots = W.pigeonSpots || []).push([mx, mz + 12, 8]);
    }
    H.reserve([x0, z0, x1, z1]);
  }
}

// a row of striped beach huts along the top of the beach
function beachHuts(H, r) {
  const { K, W, B } = H;
  const cols = ['#e4572e', '#2f8f9d', '#f2c14e', '#3e8f86', '#d9779a', '#4a6ab8', '#a8c84a'];
  for (let x = -1010; x < -560; x += 3.6 + r() * 1.6) {
    if (r() < 0.14) { x += 3 + r() * 6; continue; }
    const z = shoreZ(x) - 24 + (r() - 0.5) * 1.6, y = terrainAt(x, z);
    if (!H.clearOf(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0)) continue;
    const c = pick(r, cols);
    K.box(x - 1.3, y - 0.2, z - 1.2, x + 1.3, y + 2.3, z + 1.2, '#f2efe6', 'plain', { outlineT: 0.06 });
    for (let k = 0; k < 3; k++) H.put(H.SH.BOX, x - 0.87 + k * 0.87, y + 1.05, z + 1.22, 0.42, 2.5, 0.04, c, 'plain', 0);
    H.put(H.SH.BOX, x, y + 0.95, z + 1.25, 0.9, 1.7, 0.04, '#2a2838', 'plain', 0);
    H.roof(x - 1.3, z - 1.2, x + 1.3, z + 1.2, y + 2.3, 1.0, c, false);
    if (r() < 0.4) H.standers([[x + (r() - 0.5) * 2, z + 2.2, Math.PI * 0 + (r() - 0.5), y, r() < 0.5 ? 'ground' : undefined]], 'lake');
    H.reserve([x - 1.5, z - 1.5, x + 1.5, z + 1.5]);
  }
}
