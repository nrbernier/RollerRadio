// ============================================================
//  ROOFS — life at roof level in the old town and the market:
//  the house kinds (gabled, timbered, stepped, stone, towers, flat
//  terraces), the ways up (outside stairs, low-swept roofs, shades
//  set out as steps), and what ties the roofs together (ridges to
//  grind, galleries, plank bridges, washing lines with pegs).
// ============================================================
const SHADES = ['#c4523a', '#e8b84a', '#3e8f86', '#d9779a', '#4a6aa0', '#f2efe6', '#8a5a9e', '#6aa04a', '#e4572e', '#2f8f9d'];
// the old town's five quarters: each has its own colours and its own mix of houses, so you can tell where you are
const OLD_Q = [      // (warm creams, pale ochres, the grey-green of the local sandstone; brown-red tiles; green and grey shutters)
  { key: 'bell', at: [330, -444], walls: ['#efe4c8', '#e6d8b4', '#f4ecd8', '#dccfa8', '#e9dcc0', '#cfcfb6'], roofs: ['#96604e', '#8a5646', '#a06a54'], trim: '#a9a98e', types: ['gable', 'gable', 'steep', 'gable', 'stone', 'steep'] },
  { key: 'church', at: [430, -540], walls: ['#ead9a8', '#efe2c0', '#dcc894', '#f2e8cc', '#d8c8a0'], roofs: ['#8a5646', '#7d4e42', '#945e4c'], trim: '#a39c80', types: ['gable', 'steep', 'gable', 'terrace', 'steep'] },
  { key: 'upper', at: [190, -560], walls: ['#d4d3c0', '#c4c6b0', '#e0dcc8', '#b9bca6', '#cdc8b2'], roofs: ['#7d5a50', '#8a6256', '#6f5a54'], trim: '#8f927a', types: ['stone', 'steep', 'tower', 'stone', 'gable', 'steep'] },
  { key: 'east', at: [560, -450], walls: ['#e6dfc6', '#d6d8c0', '#efe6cc', '#cdd2c0', '#e2d4ae'], roofs: ['#8f5c4c', '#845244', '#9c6652'], trim: '#9aa088', types: ['gable', 'steep', 'gable', 'timber', 'gable', 'terrace'] },
  { key: 'west', at: [140, -440], walls: ['#eed8c4', '#f2e4d2', '#e2c4b0', '#f0e8d8', '#dccab8'], roofs: ['#9a6450', '#8c5848', '#a46e58'], trim: '#a08f78', types: ['gable', 'terrace', 'steep', 'gable', 'timber', 'gable'] },
];
const oldQ = (x, z) => OLD_Q.reduce((b, q) => Math.hypot(q.at[0] - x, q.at[1] - z) < Math.hypot(b.at[0] - x, b.at[1] - z) ? q : b);
const shuffled = (r, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// the height of a roof's surface over (x, z)
function roofY(c, x, z) {
  if (c.flat) return c.top;
  const t = c.slopeX ? Math.abs(x - (c.x0 + c.x1) / 2) / ((c.x1 - c.x0) / 2 + 0.4) : Math.abs(z - (c.z0 + c.z1) / 2) / ((c.z1 - c.z0) / 2 + 0.4);
  return c.top + c.rise * Math.max(0, 1 - t);
}

// ---------- house kinds ----------
// a gabled roof's ridge: a pale cap of tiles you can grind from end to end
function roofRidge(H, c, stepCol) {
  const y = c.top + c.rise, mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2, w = c.x1 - c.x0, d = c.z1 - c.z0;
  H.put(H.SH.BOX, mx, y + 0.02, mz, c.slopeX ? 0.36 : w + 0.9, 0.16, c.slopeX ? d + 0.9 : 0.36, '#eadfc8', 'plain', 0.03);
  c.ridge = c.slopeX ? [[mx, y + 0.12, c.z0 - 0.3], [mx, y + 0.12, c.z1 + 0.3]] : [[c.x0 - 0.3, y + 0.12, mz], [c.x1 + 0.3, y + 0.12, mz]];
  H.K.rail(c.ridge, { hidden: true, voice: 'balcony' });
  if (!stepCol) return;
  // crow-stepped gable ends
  for (const e of [0, 1]) for (let k = 0; k < 3; k++) {
    const f = 1 - (k + 0.5) / 3.4, y0 = c.top + c.rise * k / 3 - 0.2, y1 = c.top + c.rise * (k + 1) / 3 + 0.45;
    if (c.slopeX) { const z = e ? c.z1 : c.z0; H.B.box(mx - w / 2 * f - 0.3, y0, z - 0.3, mx + w / 2 * f + 0.3, y1, z + 0.3, stepCol, 'plain', { outlineT: 0.05, edges: false }); }
    else { const x = e ? c.x1 : c.x0; H.B.box(x - 0.3, y0, mz - d / 2 * f - 0.3, x + 0.3, y1, mz + d / 2 * f + 0.3, stepCol, 'plain', { outlineT: 0.05, edges: false }); }
  }
}
// half-timbering: dark beams on the upper floors
function timbers(H, c) {
  const put = H.put, beam = '#4a3628', y0 = c.hi + 3.1, y1 = c.top - 0.75, ym = (y0 + y1) / 2;
  if (y1 - y0 < 2) return;
  for (const f of ['n', 's', 'w', 'e']) {
    const fr = faceFrame(f, c.x0, c.z0, c.x1, c.z1), ax = fr.nx === 0, n = Math.max(2, Math.round(fr.L / 2.3));
    const bar = (u, y, lu, ly, tilt = 0) => { const [x, z] = frPt(fr, u, 0.05); put(H.SH.BOX, x, y, z, ax ? lu : 0.1, ly, ax ? 0.1 : lu, beam, 'plain', 0, 0, ax ? 0 : tilt * fr.nx, ax ? -tilt * fr.nz : 0); };
    bar(0, y0, fr.L, 0.22); bar(0, y1, fr.L, 0.22);
    for (let k = 0; k <= n; k++) bar(U.lerp(-fr.L / 2 + 0.1, fr.L / 2 - 0.1, k / n), ym, 0.2, y1 - y0);
    for (const k of [0, n - 1]) bar(U.lerp(-fr.L / 2, fr.L / 2, (k + 0.5) / n), ym, 0.16, (y1 - y0) * 1.05, k ? 0.5 : -0.5);
  }
}
// a flat roof to sit out on: a low parapet all round (its top grinds), and something up there
function roofTerrace(H, c, r, o = {}) {
  const { K, W, B } = H, put = H.put, { x0, z0, x1, z1, top } = c, wall = o.wall || '#efe6d4', ph = o.tower ? 0.9 : (o.ph ?? 0.4), t = 0.32;
  for (const [a0, c0, a1, c1] of [[x0, z0, x1, z0 + t], [x0, z1 - t, x1, z1], [x0, z0 + t, x0 + t, z1 - t], [x1 - t, z0 + t, x1, z1 - t]]) K.box(a0, top - 0.05, c0, a1, top + ph, c1, wall, 'plain', { outlineT: 0.05, nocam: true });
  const e = 0.16, ry = top + ph + 0.03;
  K.rail([[x0 + e, ry, z0 + e], [x1 - e, ry, z0 + e], [x1 - e, ry, z1 - e], [x0 + e, ry, z1 - e]], { hidden: true, loop: true, round: 0, voice: 'balcony' });
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (o.tower) {
    // a lookout: battlements, a flag
    for (const f of ['n', 's', 'w', 'e']) { const fr = faceFrame(f, x0, z0, x1, z1); for (let u = -fr.L / 2 + 0.6; u < fr.L / 2; u += 1.5) { const [px, pz] = frPt(fr, u, -0.16); put(H.SH.BOX, px, top + ph + 0.3, pz, 0.6, 0.6, 0.6, wall, 'plain', 0.03); } }
    K.cyl(cx, top, cz, 0.07, 4.6, '#3a3550', { outline: 0.02, seg: 6 });
    put(H.SH.BOX, cx + 0.75, top + 4.1, cz, 1.4, 0.8, 0.04, o.flag || '#c4302b', 'plain', 0.02);
    H.bench(cx, cz + d / 2 - 1.3, true, { y: top + 0.02, color: '#7a5a3a', view: true });
    return;
  }
  if (o.bare || Math.min(w, d) < 5) return;
  const what = r();
  if (o.dome && Math.min(w, d) > 7.5) {
    const R = Math.min(w, d) * 0.3;
    K.sphere(cx, top, cz, R, o.dome, { sy: 0.8, seg: 12, outline: 0.07 }); put(H.SH.CYL, cx, top + R * 0.8 + 0.3, cz, 0.06, 0.7, 0.06, '#c9a24a', 'plain', 0);
    W.boxes.push({ x0: cx - R * 0.72, y0: top, z0: cz - R * 0.72, x1: cx + R * 0.72, y1: top + R * 0.56, z1: cz + R * 0.72, tag: 'dome' });
  } else if (what < 0.34) {
    // a pergola with a fabric shade (taut: it bounces), cushions under it
    const pw = Math.min(3.4, w - 2), pd = Math.min(2.8, d - 2), px = cx + (r() - 0.5) * (w - pw - 1.6), pz = cz + (r() - 0.5) * (d - pd - 1.6), col = pick(r, SHADES);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(H.SH.CYL, px + a * pw / 2, top + 1.15, pz + b * pd / 2, 0.06, 2.3, 0.06, '#6a4a2e', 'plain', 0.02);
    if (Paint.on) canvasSheet(B, px, top + 2.38, pz, pw + 0.4, pd + 0.4, 0, 0, col, 9);
    else { B.box(px - pw / 2 - 0.2, top + 2.3, pz - pd / 2 - 0.2, px + pw / 2 + 0.2, top + 2.4, pz + pd / 2 + 0.2, col, 'plain', { outlineT: 0.03, edges: false });
    B.box(px - 0.5, top + 2.4, pz - pd / 2 - 0.2, px + 0.5, top + 2.42, pz + pd / 2 + 0.2, '#f6f1e7', 'plain', { outlineT: 0, edges: false }); }
    W.boxes.push({ x0: px - pw / 2 - 0.2, y0: top + 2.0, z0: pz - pd / 2 - 0.2, x1: px + pw / 2 + 0.2, y1: top + 2.4, z1: pz + pd / 2 + 0.2, tag: 'bounce', nocam: true });
    put(H.SH.BOX, px, top + 0.14, pz, pw * 0.7, 0.24, pd * 0.5, pick(r, SHADES), 'plain', 0.03);
    H.bench(px, pz + pd / 2 - 0.5, true, { y: top + 0.02, color: '#7a5a3a', rail: false });
  } else if (what < 0.56) {
    H.bench(cx, cz + (r() < 0.5 ? -1 : 1) * (d / 2 - 1.4), true, { y: top + 0.02, color: '#7a5a3a', view: true });
  } else if (what < 0.74 && Math.max(w, d) > 6.5) {
    // a rack of washing
    const ax = w > d, L = (ax ? w : d) - 2.4, y = top + 2.0;
    const a = ax ? [cx - L / 2, y, cz + 0.8] : [cx + 0.8, y, cz - L / 2], b = ax ? [cx + L / 2, y, cz + 0.8] : [cx + 0.8, y, cz + L / 2];
    for (const p of [a, b]) put(H.SH.CYL, p[0], top + 1.0, p[2], 0.05, 2.0, 0.05, '#6a4a2e', 'plain', 0.02);
    K.rail([a, b], { kind: 'cable', laundry: true, posts: false, sag: 0.25 });
  } else if (what < 0.86 && o.mkt) {
    // a wind tower
    K.box(cx - 0.9, top, cz - 0.9, cx + 0.9, top + 3.4, cz + 0.9, wall, 'plain', { outlineT: 0.06 });
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const k of [-0.4, 0, 0.4]) put(H.SH.BOX, cx + a * 0.91 + b * k, top + 2.5, cz + b * 0.91 + a * k, a ? 0.04 : 0.22, 1.2, b ? 0.04 : 0.22, '#3a3640', 'plain', 0);
  }
  // pots of green along one edge
  if (r() < 0.6) for (let k = 0, n = 2 + Math.floor(r() * 3); k < n; k++) { const px = U.lerp(x0 + 0.9, x1 - 0.9, r()), pz = r() < 0.5 ? z0 + 0.8 : z1 - 0.8; put(H.SH.CYL, px, top + 0.2, pz, 0.24, 0.4, 0.24, '#b8643f', 'plain', 0.02); put(H.SH.ICO, px, top + 0.62, pz, 0.38, 0.4, 0.38, pick(r, ['#5a9a52', '#4f8a4a', '#6fa85a', '#d9779a', '#f2c14e']), 'flat', 0.03); }
}

// one old-town house. o: { q (quarter), front (the side the lane is on), type, top, col, rc, rise, slopeX, shop }
const oldHouse = (H, x0, z0, x1, z1, r, o = {}) => xfWhole(H.W, x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5, () => oldHouse1(H, x0, z0, x1, z1, r, o));
function oldHouse1(H, x0, z0, x1, z1, r, o) {
  const { K, W, B } = H, inTown = oldWallIn((x0 + x1) / 2, (z0 + z1) / 2, 0), Q = o.q || oldQ((x0 + x1) / 2, (z0 + z1) / 2), w = x1 - x0, d = z1 - z0;
  let type = o.type || pick(r, oldWallIn((x0 + x1) / 2, (z0 + z1) / 2, 0) ? Q.types.filter(t => t !== 'terrace').concat(['gable']) : Q.types);      // (no flat roofs inside the wall)
  if (type === 'tower' && (Math.max(w, d) > 8.5 || o.top !== undefined)) type = 'gable';
  const col = o.col || pick(r, Q.walls), rc = o.rc || pick(r, Q.roofs);
  const h = o.h ?? (type === 'tower' ? 14 + r() * 5 : type === 'terrace' ? 5.5 + r() * 3 : 6.5 + r() * 5.5);
  const flat = type === 'terrace' || type === 'tower';
  const bb = H.bldg(x0, z0, x1, z1, h, col, { trim: flat ? false : Q.trim, outline: 0.12, kind: type === 'tower' ? 'brick' : 'oldhouse', top: o.top, roof: flat ? '#d9cdb4' : col });
  const c = { x0, z0, x1, z1, top: bb.top, lo: bb.lo, hi: bb.hi, rise: 0, flat, type, col, rc };
  if (flat) roofTerrace(H, c, r, { wall: type === 'tower' ? col : '#efe6d4', tower: type === 'tower', flag: Q.roofs[0] });
  else {
    c.rise = o.rise ?? (type === 'steep' ? 4.4 : 2.4) + r() * 1.5; c.slopeX = o.slopeX ?? (w < d);
    H.roof(x0, z0, x1, z1, bb.top, c.rise, rc, c.slopeX, col, 'oldhouse');
    roofRidge(H, c, type === 'stepped' ? col : null); if (Paint.on) Cite.dormers(H, c, col, rc);
    if (type === 'timber') timbers(H, c);
  }
  if (o.front) {
    const fr = faceFrame(o.front, x0, z0, x1, z1), [gl, gh] = frGround(fr, 0.6); c.used = { [o.front]: true };      // (no stair or lean-to in front of the door and the shop)
    if (type !== 'tower' && r() < (o.shop ?? 0.28)) oldShopFront(H, fr, gh, r, c);
    else if (type !== 'tower' && fr.L > 4.5 && bb.top - gh > 4.2) kitFront(H, fr, gh, bb.top, c, Q, r);
    else {
      // a door with a step, sometimes a pot of flowers
      const u = (r() - 0.5) * (fr.L - 3);
      if (Paint.on) { const dc = pick(r, ['#5a3a2a', '#2f5f6a', '#3e6f4a', '#7a2f2f', '#2f4f7a', '#3a3550']); oldDoor(H, fr, u, gl, gh, dc); r(); }
      else { const b = frBox(fr, u - 0.55, u + 0.55, 0, 0.09), s = frBox(fr, u - 0.8, u + 0.8, 0, 0.7);
      B.box(b[0], gl, b[1], b[2], gh + 2.1, b[3], pick(r, ['#5a3a2a', '#2f5f6a', '#3e6f4a', '#7a2f2f', '#2f4f7a', '#3a3550']), 'plain', { outlineT: 0.03, edges: false });
      B.box(s[0], gl - 0.3, s[1], s[2], gh + 0.12, s[3], '#b9b0a0', 'paving', { outlineT: 0.03, edges: false }); if (r() < 0.5) { const [px, pz] = frPt(fr, u + 1.1, 0.4); H.put(H.SH.CYL, px, gh + 0.2, pz, 0.22, 0.4, 0.22, '#b8643f', 'plain', 0.02); H.put(H.SH.ICO, px, gh + 0.6, pz, 0.34, 0.36, 0.34, pick(r, H.FLOWERS), 'flat', 0.03); } }
    }
    if (Paint.on && inTown && type !== 'tower') quoins(H, fr, gh, bb.top, U.rng((x0 * 17 + z0 * 5) | 0));
    if (!flat && bb.top - gh > 8.2 && r() < 0.45) { gallery(H, fr, gh + 6.3, r); if (r() < 0.5) gallery(H, fr, gh + 3.5, r, { inset: 1.2 }); }
  }
  // a jettied upper floor: the storeys above the ground floor stand out over the lane
  if (o.jetty && o.front && !flat && bb.top - bb.hi > 5.5) {
    const J = 0.7, y0 = bb.hi + 3.1, f = o.front;
    const R = f === 'n' ? [x0, z0 - J, x1, z0] : f === 's' ? [x0, z1, x1, z1 + J] : f === 'w' ? [x0 - J, z0, x0, z1] : [x1, z0, x1 + J, z1];
    B.box(R[0], y0, R[1], R[2], bb.top - 0.05, R[3], col, 'oldhouse', { outlineT: 0.06 });
    B.box(R[0] - 0.05, y0 - 0.22, R[1] - 0.05, R[2] + 0.05, y0 + 0.02, R[3] + 0.05, '#4a3628', 'plain', { outlineT: 0, edges: false });
    W.boxes.push({ x0: R[0], y0, z0: R[1], x1: R[2], y1: bb.top, z1: R[3], tag: 'jetty' });
  }
  H.reserve([x0, z0, x1, z1]);
  (o.list || (W.roofsOld = W.roofsOld || [])).push(c);
  return c;
}
// ---------- a front door, close up ----------
// stone jambs and a round head with its keystone, a boarded door of two leaves with iron straps and a ring, a step, a
// lantern on a bracket, pots of flowers. (Its own dice: the houses after it stay as they were.)
function oldDoor(H, ...a) { H.B.fine++; try { return oldDoor1(H, ...a); } finally { H.B.fine--; } }
function oldDoor1(H, fr, u, gl, gh, col) {
  const { B, W } = H, [X, Z] = frPt(fr, u, 0), q = U.rng((X * 131 + Z * 57) | 0), ns = { outlineT: 0, edges: false, solid: false }, st = q() < 0.5 ? '#cfc4ae' : '#b9ad98', dk = '#' + new THREE.Color(col).multiplyScalar(0.78).getHexString(), yaw = frYaw(fr);
  const bx = (u0, u1, y0, y1, d0, d1, c, kind = 'plain', o = ns) => { const b = frBox(fr, u + u0, u + u1, d0, d1); B.box(b[0], y0, b[1], b[2], y1, b[3], c, kind, o); }, at = (du, d) => frPt(fr, u + du, d), rot = (g, du, y, d, c, kind = 'plain') => { const [x, z] = at(du, d); B.add(g, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), c, kind, ns); };
  const w = 0.56, sp = gh + 1.72; bx(-w, w, gl, sp + 0.02, 0, 0.05, col, 'wood'); rot(new THREE.CylinderGeometry(w, w, 0.05, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateY(0), 0, sp, 0.025, dk); 
  for (const s of [-1, 1]) { bx(s > 0 ? w : -w - 0.22, s > 0 ? w + 0.22 : -w, gl - 0.1, sp, 0, 0.13, st); for (let k = 0; k < 3; k++) bx(s > 0 ? w : -w - 0.3, s > 0 ? w + 0.3 : -w, gh + 0.12 + k * 0.62, gh + 0.42 + k * 0.62, 0, 0.15, st); }
  for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8, R = w + 0.12, [x, z] = at(Math.cos(a) * R, 0.07), key = k === 4; const m = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(a - Math.PI / 2)).setPosition(x, sp + Math.sin(a) * R, z); B.add(new THREE.BoxGeometry(key ? 0.24 : 0.25, key ? 0.36 : 0.25, key ? 0.2 : 0.14), m, st, 'plain', ns); }
  bx(-0.015, 0.015, gh, sp, 0.05, 0.065, dk); for (const y of [0.35, 1.35]) for (const s of [-1, 1]) { bx(s > 0 ? 0.08 : -w + 0.02, s > 0 ? w - 0.02 : -0.08, gh + y, gh + y + 0.07, 0.05, 0.075, '#2a2622'); } rot(new THREE.TorusGeometry(0.07, 0.016, 5, 12), 0.14, gh + 0.98, 0.085, '#c9a24a'); bx(0.1, 0.18, gh + 1.0, gh + 1.09, 0.05, 0.08, '#2a2622');
  { const s = frBox(fr, u - 0.95, u + 0.95, 0, 0.62), t = frBox(fr, u - 1.2, u + 1.2, 0, 0.98); B.box(t[0], gl - 0.3, t[1], t[2], gh + 0.06, t[3], '#aaa08e', 'paving', { outlineT: 0, edges: false }); B.box(s[0], gl - 0.3, s[1], s[2], gh + 0.17, s[3], '#bdb3a0', 'paving', { outlineT: 0, edges: false }); }
  if (q() < 0.55) { const s = q() < 0.5 ? -1 : 1, [x, z] = at(s * 1.05, 0.34); bx(s * 1.05 - 0.02, s * 1.05 + 0.02, gh + 2.42, gh + 2.47, 0, 0.36, '#2a2622'); bx(s * 1.05 - 0.02, s * 1.05 + 0.02, gh + 2.1, gh + 2.45, 0, 0.03, '#2a2622'); B.add(new THREE.BoxGeometry(0.2, 0.28, 0.2), new THREE.Matrix4().makeTranslation(x, gh + 2.2, z), '#ffd58a', 'lamp', ns); B.add(new THREE.ConeGeometry(0.18, 0.14, 4), new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(x, gh + 2.41, z), '#2a2622', 'plain', ns); W.lamps.push([x, gh + 2.2, z]); H.pool(...at(s * 0.9, 1.1), 2.6, '#ffb866'); }
  for (const s of [-1, 1]) if (q() < 0.6) { const [x, z] = at(s * (1.42 + q() * 0.2), 0.36), h = 0.34 + q() * 0.2, R = 0.2 + q() * 0.06; H.put(H.SH.CYL, x, gh + h / 2, z, R, h, R, q() < 0.6 ? '#b8643f' : '#6f7f86', 'plain', 0); H.put(H.SH.CYL, x, gh + h - 0.02, z, R * 1.15, 0.07, R * 1.15, '#c9744a', 'plain', 0); if (q() < 0.3) { H.put(H.SH.CONE, x, gh + h + 0.5, z, 0.24, 1.0, 0.24, '#3f7a45', 'vine', 0); } else H.flower(x, gh + h + 0.2, z, 0.3, 0.3, pick(q, H.FLOWERS)); }
}
// dressed stones up the corners of a front, long and short by turns, and a stone foot
function quoins(H, ...a) { H.B.fine++; try { return quoins1(H, ...a); } finally { H.B.fine--; } }
function quoins1(H, fr, gh, top, q) {
  if (q() < 0.45 || fr.L < 4) return; const st = q() < 0.5 ? '#d8cdb8' : '#c2b6a0'; for (const s of [-1, 1]) for (let y = gh - 0.1, k = 0; y < Math.min(top - 1.1, gh + 7); y += 0.44, k++) { const w = k % 2 ? 0.52 : 0.34, b = frBox(fr, s > 0 ? fr.L / 2 - w : -fr.L / 2 - 0.02, s > 0 ? fr.L / 2 + 0.02 : -fr.L / 2 + w, 0, 0.045); H.B.box(b[0], y, b[1], b[2], y + 0.40, b[3], st, 'plain', { outlineT: 0, edges: false, solid: false }); }
}
// ---------- a shop in an old house: a timber front with a lit room behind it, shelves of what it sells, a counter let down
// over the street, a striped shade or a hood of tiles, and its trade on a painted sign ----------
const OLD_SHOPS = ['bread', 'cheese', 'fruit', 'pots', 'books', 'flowers', 'wool', 'sweets'];
function oldShop(H, fr, gh, r, c) {
  const { K, B, W } = H, hw = Math.min(1.8, fr.L / 2 - 0.9), wood = pick(r, ['#5a4030', '#4a3426', '#6a4a32']); for (let u = -hw + 0.4; u < hw - 0.2; u += 0.55) r(); r();      // (the dice go on as they did)
  const [X, Z] = frPt(fr, 0, 0), q = U.rng((X * 97 + Z * 61) | 0), ns = { outlineT: 0, edges: false, solid: false }, kind = pick(q, OLD_SHOPS), paint = pick(q, ['#2f5f5a', '#7a2f33', '#2f4f7a', '#5a4030', '#4f6a3a', '#8a5a2a']), yaw = frYaw(fr), dk = '#' + new THREE.Color(paint).multiplyScalar(0.72).getHexString();
  const bx = (u0, u1, y0, y1, d0, d1, col, k = 'plain', o = ns) => { const b = frBox(fr, u0, u1, d0, d1); B.box(b[0], gh + y0, b[1], b[2], gh + y1, b[3], col, k, o); }, P = (sh, u, y, d, sx, sy, sz, col, ry = 0) => { const [x, z] = frPt(fr, u, d); H.put(sh, x, gh + y, z, sx, sy, sz, col, 'plain', 0, yaw + ry); };
  // the front stands out a hand's breadth: a room's depth shows between its posts
  const D = 0.62; bx(-hw - 0.24, hw + 0.24, 0.0, 0.82, 0, D, paint); for (let u = -hw; u < hw - 0.3; u += 0.8) bx(u + 0.08, Math.min(hw, u + 0.8) - 0.08, 0.16, 0.66, D, D + 0.025, dk);
  bx(-hw - 0.24, hw + 0.24, 2.5, 2.96, 0, D, paint); bx(-hw - 0.32, hw + 0.32, 2.96, 3.06, 0, D + 0.12, dk); for (const u of [-hw - 0.24, hw + 0.06]) bx(u, u + 0.18, 0.82, 2.5, 0, D, paint); bx(-hw, hw, 0.8, 2.52, 0, 0.05, '#e0a860', 'lamp'); bx(-hw, hw, 2.42, 2.5, 0.04, D - 0.06, '#5a4030');
  for (const u of [-hw / 3, hw / 3]) bx(u - 0.03, u + 0.03, 0.82, 2.5, D - 0.1, D - 0.03, dk);
  for (const y of [1.28, 1.74, 2.14]) bx(-hw, hw, y, y + 0.045, 0.05, 0.27, wood, 'wood');
  // the shelves, and the counter outside
  { const b = frBox(fr, -hw - 0.1, hw + 0.1, D, D + 0.62); K.box(b[0], gh + 0.76, b[1], b[2], gh + 0.86, b[3], wood, 'wood', { outlineT: 0 }); for (const u of [-hw, hw]) bx(u - 0.04, u + 0.04, 0.3, 0.78, D, D + 0.5, wood, 'wood'); }
  const S = H.SH, G = { bread: ['#c98a45', '#b5722f', '#dca55a'], cheese: ['#f0cf62', '#e8b63f', '#f4e2a2'], fruit: ['#d8432f', '#f0a030', '#8ab84a', '#f0d040', '#a83a6a'], pots: ['#b8643f', '#4f7f8f', '#e6dcc4', '#8a4a34'], books: ['#7a2f33', '#2f4f7a', '#3e6f4a', '#c9a24a', '#5a3a5a'], flowers: H.FLOWERS, wool: ['#c4523a', '#3e8f86', '#e8c86a', '#8a5a9e', '#f2ead8'], sweets: ['#e85a7a', '#7fd3c0', '#f2c14e', '#a87ad0', '#f6f1e7'] }[kind];
  const item = (u, y, d, k) => { const col = pick(q, G), far = d < 0.3; if (kind === 'bread') P(S.BALL, u, y + 0.07, d, k * 0.19, 0.075, 0.085, col, (q() - 0.5) * 0.6); else if (kind === 'cheese') P(S.CYL6, u, y + 0.07, d, k * 0.15, 0.14, k * 0.15, col); else if (kind === 'fruit') { if (far) P(S.BALL, u, y + 0.05, d, 0.15, 0.13, 0.1, col); else for (const [e, f, h] of [[-0.065, 0, 0.055], [0.065, 0.02, 0.055], [0, 0.0, 0.14]]) P(S.BALL, u + e * k, y + h, d + f, 0.065 * k, 0.062 * k, 0.065 * k, col); } else if (kind === 'pots') { P(S.BALL, u, y + 0.1, d, 0.1 * k, 0.11, 0.1 * k, col); if (!far) P(S.CYL6, u, y + 0.21, d, 0.055 * k, 0.05, 0.055 * k, col); } else if (kind === 'books') for (let i = -1; i <= 1; i++) { const h = 0.2 + q() * 0.08; P(S.BOX, u + i * 0.09, y + h / 2, d, 0.065, h, 0.15, pick(q, G)); } else if (kind === 'flowers') { if (far) P(S.BALL, u, y + 0.13, d, 0.11, 0.12, 0.1, q() < 0.5 ? '#5f9d4c' : col); else { const [x, z] = frPt(fr, u, d); P(S.CYL6, u, y + 0.08, d, 0.08, 0.16, 0.08, '#8f9aa3'); H.flower(x, gh + y + 0.26, z, 0.17, 0.17, col); } } else if (kind === 'wool') P(S.BALL, u, y + 0.09, d, 0.1 * k, 0.09, 0.1 * k, col); else { P(S.CYL6, u, y + 0.1, d, 0.072, 0.18, 0.072, col); P(S.CYL6, u, y + 0.205, d, 0.06, 0.03, 0.06, '#c9a24a'); } };
  B.fine++; for (const y of [1.325, 1.785]) for (let u = -hw + 0.22; u < hw - 0.1; u += 0.36) if (q() < 0.88) item(u, y, 0.17, 0.85); for (let u = -hw + 0.25; u < hw - 0.1; u += 0.44) item(u, 0.86, D + 0.22 + q() * 0.2, 1.15);
  for (const u of [-hw * 0.5, hw * 0.5]) { bx(u - 0.01, u + 0.01, 2.2, 2.44, 0.36, 0.38, '#2a2622'); P(S.BALL, u, 2.16, 0.37, 0.09, 0.09, 0.09, '#ffe2a6'); } { const [x, z] = frPt(fr, 0, D + 1.2); W.lamps.push([x, gh + 2.4, z]); H.pool(x, z, 3.0, '#ffb866'); }
  if (q() < 0.65) { canvasShade(B, fr, -hw - 0.3, hw + 0.3, gh + 3.12, 1.75, pick(q, SHADES)); const b = frBox(fr, -hw - 0.3, hw + 0.3, 0, 1.75); W.boxes.push({ x0: b[0], y0: gh + 2.62, z0: b[1], x1: b[2], y1: gh + 3.08, z1: b[3], tag: 'bounce', nocam: true }); }
  // the sign: a scrolled iron arm, a round board with the trade painted on it
  { const u = hw + 0.62, [ax, az] = frPt(fr, u, 0), [ex, ez] = frPt(fr, u, 1.15), sy = gh + 3.75, [sx, sz] = frPt(fr, u, 0.68), side = yaw + Math.PI / 2, m = (dx, y, off = 0) => { const [x, z] = frPt(fr, u + off, 0.68 + dx); return new THREE.Matrix4().makeRotationY(side).setPosition(x, y, z); }; K.rod(V3(ax, sy, az), V3(ex, sy, ez), 0.032, '#2a2622', 0); { const [x, z] = frPt(fr, u, 0.3); B.add(new THREE.TorusGeometry(0.17, 0.022, 5, 14, Math.PI * 1.5), new THREE.Matrix4().makeRotationY(side).setPosition(x, sy - 0.2, z), '#2a2622', 'plain', ns); } void sx; void sz;
    const disc = (R, t, col) => B.add(new THREE.CylinderGeometry(R, R, t, 14).rotateX(Math.PI / 2), m(0, sy - 0.52), col, 'plain', ns); disc(0.42, 0.06, '#c9a24a'); disc(0.37, 0.075, paint); const on = (g, dx, dy, col) => { for (const s of [-1, 1]) B.add(g.clone(), m(dx, sy - 0.52 + dy, s * 0.045), col, 'plain', ns); }, sp = (a, b, c2 = 0.02) => new THREE.SphereGeometry(1, 8, 4).scale(a, b, c2), cr = '#f4e8c8';
    if (kind === 'bread') { on(sp(0.24, 0.12), 0, 0, '#dca55a'); for (const e of [-0.1, 0, 0.1]) on(new THREE.BoxGeometry(0.025, 0.12, 0.05), e, 0.02, '#8a4f22'); } else if (kind === 'cheese') { on(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 18, 1, false, 0.5, 5.2).rotateX(Math.PI / 2), 0, 0, '#f0cf62'); on(sp(0.035, 0.035, 0.035), 0.06, 0.08, '#c98a2f'); on(sp(0.03, 0.03, 0.035), -0.09, -0.05, '#c98a2f'); } else if (kind === 'fruit') { on(sp(0.17, 0.16), 0, -0.03, '#d8432f'); on(sp(0.07, 0.035), 0.06, 0.17, '#7ab04a'); } else if (kind === 'pots') { on(sp(0.17, 0.18), 0, -0.04, '#d8855a'); on(new THREE.BoxGeometry(0.16, 0.09, 0.04), 0, 0.17, '#d8855a'); } else if (kind === 'books') { on(new THREE.BoxGeometry(0.19, 0.27, 0.03), -0.1, 0, cr); on(new THREE.BoxGeometry(0.19, 0.27, 0.03), 0.1, 0, cr); on(new THREE.BoxGeometry(0.02, 0.29, 0.05), 0, 0, '#7a2f33'); } else if (kind === 'flowers') { for (let k = 0; k < 6; k++) on(sp(0.075, 0.075), Math.cos(k * 1.047) * 0.13, Math.sin(k * 1.047) * 0.13, '#f2b8c8'); on(sp(0.075, 0.075, 0.03), 0, 0, '#f2c14e'); } else if (kind === 'wool') { on(sp(0.18, 0.18), 0, 0, '#c4523a'); for (const a of [-0.5, 0.1, 0.7]) on(new THREE.TorusGeometry(0.13, 0.012, 4, 14).rotateZ(a).scale(1, 0.4, 1), 0, 0, cr); } else { on(sp(0.13, 0.13), 0, 0, '#e85a7a'); for (const s of [-1, 1]) on(new THREE.ConeGeometry(0.09, 0.14, 4).rotateZ(s * Math.PI / 2), s * 0.2, 0, '#f6f1e7'); }
  }
  B.fine--; H.sound(X, gh + 1, Z, 2.4, 'crate'); void c;
}
// the street front of the model sheet's house (KIT.house, light version): real windows with shutters and sills, a door
// with its hood and step, timbers or quoins. A plain panel in the wall colour covers the painted windows of that face.
const SHUT = ['#3e6f5a', '#2f5f6a', '#7a2f2f', '#5a6a7a', '#6a4a2a', '#2f4f7a', '#8a6a3a'];
const DOORS = ['#5a3a2a', '#2f5f6a', '#3e6f4a', '#7a2f2f', '#2f4f7a', '#3a3550'];
function kitFront(H, fr, gh, top, c, Q, r) {
  const wallH = top - gh, floors = Math.max(1, Math.min(4, Math.floor((wallH - 0.9) / 2.8))), bays = Math.max(1, Math.min(5, Math.round((fr.L - 1) / 2.6)));
  const kind = c.type === 'timber' ? 'timber' : c.type === 'stone' ? 'stone' : 'town', d = 6;
  const h = KIT.house({ w: fr.L - 0.4, d, floors, kind, bays, lite: true }), fz = d / 2;
  const parts = h.parts.filter(p => p.at[2] > fz - 0.6 && p.tag !== 'solid' && p.tag !== 'roof' && p.s !== 'prism' && p.at[1] < h.eave && !(p.size && p.size[0] > fr.L - 0.5))      // (not the kit's eave board: this front's own eave can be a floor higher)
    .map(p => Object.assign({}, p, { at: [p.at[0], p.at[1], p.at[2] - fz] }));
  // (glazing bars, and a curtain drawn half across now and then: the kit's panes were one flat blue)
  if (Paint.on) for (const p of parts.slice()) if (p.col === 'glass' && p.s === 'box' && p.size[0] > 0.45 && p.size[1] > 0.5) { const [w, h2, t] = p.size, z0 = p.at[2] + t / 2, bar = (sx, sy, x, y) => parts.push({ s: 'box', size: [sx, sy, 0.03], at: [p.at[0] + x, p.at[1] + y, z0 + 0.012], col: 'trim' }), k = Math.abs(Math.sin(p.at[0] * 7.7 + p.at[1] * 3.1 + c.x0)); bar(0.045, h2, 0, 0); bar(w, 0.04, 0, h2 * 0.16); if (h2 > 1.05) bar(w, 0.03, 0, -h2 * 0.18); if (k > 0.55) for (const s of [-1, 1]) parts.push({ s: 'box', size: [w * 0.2, h2 * 0.94, 0.012], at: [p.at[0] + s * w * 0.39, p.at[1], z0 + 0.004], col: k > 0.8 ? '#efe2c6' : '#d8b7a4' }); }
  const wall = '#' + new THREE.Color(c.col).getHexString(), sh = pick(r, SHUT), dr = pick(r, DOORS);
  const pal = Object.assign({}, KIT.HOUSES[0].pal, { wall, wall2: '#' + new THREE.Color(c.col).multiplyScalar(0.86).getHexString(), shutter: sh, shutter2: '#' + new THREE.Color(sh).multiplyScalar(0.85).getHexString(),
    door: dr, door2: '#' + new THREE.Color(dr).multiplyScalar(0.85).getHexString(), roof: c.rc, trim: c.type === 'timber' ? '#4a3628' : Q.trim === '#4a4a52' ? '#d8d4c8' : '#f4ecd8' });
  // cover the painted windows: a thin panel on the face, from the ground to just under the eaves
  const pb = frBox(fr, -fr.L / 2 + 0.02, fr.L / 2 - 0.02, 0, 0.03);
  H.B.box(pb[0], gh - 0.4, pb[1], pb[2], top - 0.05, pb[3], c.col, 'plain', { outlineT: 0, edges: false });
  const [x, z] = frPt(fr, 0, 0.03);
  H.kitPut(parts, pal, x, gh, z, frYaw(fr), 1, { outline: 0.02 });
  (H.W.kitFronts = H.W.kitFronts || []).push([x, z, fr.nx, fr.nz]);
}
// a row of houses wall to wall (their ridges line up into one long run). `c` is the front line, `dir` the side the houses stand on
function terraceRow(H, alongX, a0, a1, c, dir, r, o = {}) {
  const out = []; let a = a0;
  while (a < a1 - 5.5) {
    let w = 6.5 + r() * 4.5; if (a + w > a1 - 5.5) w = a1 - a; if (w > 12) w /= 2;
    const d = 8 + r() * 3.5;
    const [x0, z0, x1, z1] = alongX ? [a, dir > 0 ? c : c - d, a + w, dir > 0 ? c + d : c] : [dir > 0 ? c : c - d, a, dir > 0 ? c + d : c, a + w];
    if (H.clearOf(x0 + 0.05, z0 + 0.05, x1 - 0.05, z1 - 0.05, o.pad ?? 0) && !crossesOldWall(x0, z0, x1, z1)) out.push(oldHouse(H, x0, z0, x1, z1, r, Object.assign({ slopeX: !alongX, front: alongX ? (dir > 0 ? 'n' : 's') : (dir > 0 ? 'w' : 'e') }, o)));
    a += w;
  }
  return out;
}

// ---------- fronts ----------
// a shop: a window, a canvas shade over it (it bounces), sometimes a sign. Some shops' shades are set out as steps up the wall.
function shopFront(H, fr, gh, r, c, o = {}) {
  (c.used || (c.used = {}))[fr.f] = true;      // (no stair up this wall: it ran through the shade and over the sign)
  const { W, B } = H, hw = fr.L / 2 - 0.7, col = pick(r, SHADES);
  let b = frBox(fr, -hw, hw, 0, 0.1); B.box(b[0], gh + 0.5, b[1], b[2], gh + 2.6, b[3], '#2e3c4c', 'shop', { outlineT: 0, edges: false });
  if (r() < (o.steps ?? 0.3) && shadeSteps(H, fr, c.top, r, [col, '#f6f1e7'])) { c.way = 'shades'; c.wayAt = frPt(fr, 0, 3); return; }
  b = frBox(fr, -hw, hw, 0, 1.9); if (Paint.on) canvasShade(B, fr, -hw, hw, gh + 3.0, 1.9, col); else B.box(b[0], gh + 2.86, b[1], b[2], gh + 3.0, b[3], col, 'plain', { outlineT: 0.03, edges: false });
  W.boxes.push({ x0: b[0], y0: gh + 2.55, z0: b[1], x1: b[2], y1: gh + 3.0, z1: b[3], tag: 'bounce', nocam: true });
  if (r() < 0.4) { const s = pick(r, BIZ_SHOPS); wallSign(H, s[0], fr, 0, gh + 3.75, Math.min(4.2, fr.L - 2), 0.8, s[1], s[2]); }
}
// a medieval shop: a timber-framed opening, its lower shutter let down as a counter (a little ledge), a sign
// on an iron bracket over it — no canvas, no plate glass
function oldShopFront(H, fr, gh, r, c) {
  (c.used || (c.used = {}))[fr.f] = true;
  if (Paint.on) return oldShop(H, fr, gh, r, c);
  const { K, B } = H, hw = Math.min(1.8, fr.L / 2 - 0.9), wood = pick(r, ['#5a4030', '#4a3426', '#6a4a32']);
  let b = frBox(fr, -hw - 0.2, hw + 0.2, 0, 0.12); B.box(b[0], gh + 0.7, b[1], b[2], gh + 2.6, b[3], wood, 'wood', { outlineT: 0.02, edges: false });
  b = frBox(fr, -hw, hw, 0, 0.14); B.box(b[0], gh + 0.9, b[1], b[2], gh + 2.4, b[3], '#2a221c', 'plain', { outlineT: 0, edges: false });
  // the counter (shutter let down on chains): goods on it
  b = frBox(fr, -hw, hw, 0, 0.75); K.box(b[0], gh + 0.82, b[1], b[2], gh + 0.94, b[3], wood, 'wood', { outlineT: 0.03 });
  for (let u = -hw + 0.4; u < hw - 0.2; u += 0.55) { const [px, pz] = frPt(fr, u, 0.4); H.put(H.SH.ICO, px, gh + 1.08, pz, 0.24, 0.2, 0.24, pick(r, ['#c8462a', '#e8b02a', '#7a9a3a', '#a27a4a', '#d8cfbf']), 'flat', 0.02, 0); }
  // the upper shutter, propped open
  b = frBox(fr, -hw, hw, 0.05, 0.75); B.box(b[0], gh + 2.55, b[1], b[2], gh + 2.66, b[3], wood, 'wood', { outlineT: 0.02, edges: false });
  // a hanging sign: an iron arm out from the wall, a little board under it
  const [ax, az] = frPt(fr, hw + 0.5, 0), [ex, ez] = frPt(fr, hw + 0.5, 1.2), sy = gh + 3.4;
  K.rod(V3(ax, sy, az), V3(ex, sy, ez), 0.04, '#2a2622', 0.01);
  const [sx, sz] = frPt(fr, hw + 0.5, 0.75); const nx = ex - ax, nz = ez - az, L = Math.hypot(nx, nz) || 1;
  B.add(new THREE.BoxGeometry(0.06, 0.7, 0.9), new THREE.Matrix4().makeRotationY(Math.atan2(nx / L, nz / L) + Math.PI / 2).setPosition(sx, sy - 0.45, sz), pick(r, ['#c4523a', '#2f5f8a', '#e8b84a', '#3e8f86']), 'plain', { outlineT: 0.03, edges: false });
}
// shades as stepping stones: from a crate you jump to the first, and each throws you up to the next, to the roof
function shadeSteps(H, fr, top, r, cols) {
  const { K, W, B } = H, [gl, gh] = frGround(fr, 1.2);
  if (fr.L < 7.5 || gh - gl > 1.3 || top - gh < 5) return false;
  const tri = [-1, 0, 1, 0], span = Math.min(2.7, (fr.L - 2.7) / 2), rise = 2.0, steps = [];
  for (let k = 0; k < 12; k++) {
    const u = tri[k % 4] * span, y = gh + 2.3 + k * rise; if (y > top - 0.5) break;
    const b = frBox(fr, u - 1.25, u + 1.25, 0, 1.9), f = frBox(fr, u - 1.25, u + 1.25, 1.8, 1.9);
    if (Paint.on) canvasShade(B, fr, u - 1.25, u + 1.25, y, 1.9, cols[0]);
    else {
    B.box(b[0], y - 0.12, b[1], b[2], y, b[3], cols[0], 'plain', { outlineT: 0.04, edges: false });
    B.box(f[0], y - 0.45, f[1], f[2], y - 0.1, f[3], cols[0], 'plain', { outlineT: 0.02, edges: false });
    const s = frBox(fr, u - 0.4, u + 0.4, 0, 1.92); B.box(s[0], y - 0.11, s[1], s[2], y + 0.01, s[3], cols[1], 'plain', { outlineT: 0, edges: false }); }
    const sb = { x0: b[0], y0: y - 0.5, z0: b[1], x1: b[2], y1: y, z1: b[3], tag: 'bounce', kick: 11.8, nocam: true };
    W.boxes.push(sb); steps.push([sb, frPt(fr, u, 0.95)]);
  }
  // each one throws you onto the next (the zig-zag was too far to steer in the air), the last one onto the roof
  for (let k = 0; k < steps.length; k++) { const nx = steps[k + 1]; steps[k][0].kickTo = nx ? nx[1].slice() : frPt(fr, tri[(steps.length - 1) % 4] * span, -2.5); steps[k][0].kickY = nx ? nx[0].y1 : top; { const a = frPt(fr, 0, 0), b = frPt(fr, 0, 1); steps[k][0].outX = b[0] - a[0]; steps[k][0].outZ = b[1] - a[1]; } }
  const [cx, cz] = frPt(fr, tri[0] * span, 2.9), cy = terrainAt(cx, cz);
  K.box(cx - 0.6, cy - 0.5, cz - 0.6, cx + 0.6, cy + 1.0, cz + 0.6, '#a07a4a', 'wood', { outlineT: 0.05 });
  H.sound(cx, cy + 1, cz, 1.8, 'crate'); H.reserve([cx - 0.8, cz - 0.8, cx + 0.8, cz + 0.8]);
  return true;
}
// a gallery: a long balcony you can stand on, its railing a grind
function gallery(H, fr, y, r, o = {}) {
  const { K, B } = H, hw = fr.L / 2 - (o.inset ?? 0.5), dep = o.dep ?? 1.25;
  if (hw < 1.2) return;
  const b = frBox(fr, -hw, hw, 0, dep);
  K.box(b[0], y - 0.14, b[1], b[2], y, b[3], o.floor || '#e6dfd2', 'plain', { outlineT: 0.03, nocam: true });
  for (let u = -hw + 0.3; u <= hw - 0.2; u += 2.2) { const q = frBox(fr, u - 0.08, u + 0.08, 0, dep * 0.8); B.box(q[0], y - 0.55, q[1], q[2], y - 0.14, q[3], '#6a5a4a', 'plain', { outlineT: 0, edges: false }); }
  const a = frPt(fr, -hw + 0.06, dep - 0.06), c = frPt(fr, hw - 0.06, dep - 0.06);
  K.rail([[a[0], y + 0.95, a[1]], [c[0], y + 0.95, c[1]]], { color: o.rail || '#2a2838', radius: 0.05, round: 0, postMax: 1.3, voice: 'balcony' });
  if (r() < 0.6) { const [px, pz] = frPt(fr, (r() - 0.5) * hw, dep - 0.4); H.put(H.SH.ICO, px, y + 0.3, pz, 0.34, 0.3, 0.34, pick(r, H.FLOWERS), 'flat', 0.02); }
}

// ---------- ways up ----------
// an outside stair of planks along a wall, from the ground to the roof's edge; its handrail grinds
// timber steps: treads between two boards, on posts where they stand high (you ride a slope laid over their edges)
function woodSteps(H, x0, z0, x1, z1, axis, h0, h1, col = '#a87a4c', gy = null) {
  const { B, W } = H, ax = axis === 'x', L = ax ? x1 - x0 : z1 - z0, n = Math.max(3, Math.round(Math.abs(h1 - h0) / 0.24)), dk = '#7f5a38', N = { outlineT: 0, edges: false }, a = Math.atan2(h1 - h0, L), len = Math.hypot(L, h1 - h0), up = h1 > h0; W.ramps.push({ x0, z0, x1, z1, axis, h0, h1, base: null }); B.noSolid++;
  for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, y = U.lerp(h0, h1, up ? t1 : t0) - 0.02, e = 0.03; if (ax) B.box(U.lerp(x0, x1, t0) - e, y - 0.08, z0 + 0.06, U.lerp(x0, x1, t1) + e, y, z1 - 0.06, col, 'wood', { outlineT: 0.015, edges: false }); else B.box(x0 + 0.06, y - 0.08, U.lerp(z0, z1, t0) - e, x1 - 0.06, y, U.lerp(z0, z1, t1) + e, col, 'wood', { outlineT: 0.015, edges: false }); }
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = (h0 + h1) / 2 - 0.12, rot = ax ? new THREE.Matrix4().makeRotationZ(a) : new THREE.Matrix4().makeRotationX(-a); for (const s of [0, 1]) { const x = ax ? mx : s ? x1 - 0.05 : x0 + 0.05, z = ax ? (s ? z1 - 0.05 : z0 + 0.05) : mz; B.add(new THREE.BoxGeometry(ax ? len : 0.1, 0.34, ax ? 0.1 : len), rot.clone().setPosition(x, my, z), dk, 'wood', { outlineT: 0.02, edges: false });
    for (const t of [0.35, 0.68, 0.97]) { const u = up ? t : 1 - t, px = ax ? U.lerp(x0, x1, u) : x, pz = ax ? z : U.lerp(z0, z1, u), y1 = U.lerp(h0, h1, u) - 0.2, y0 = gy ?? terrainAt(px, pz) - 0.2; if (y1 - y0 > 0.9) B.box(px - 0.07, y0, pz - 0.07, px + 0.07, y1, pz + 0.07, dk, 'wood', N); } } B.noSolid--;
}
function outStair(H, c, r, o = {}) {
  const { K } = H, wd = 1.7;
  for (const f of shuffled(r, c.flat ? ['n', 's', 'w', 'e'] : c.slopeX ? ['w', 'e'] : ['n', 's'])) {
    const fr = faceFrame(f, c.x0, c.z0, c.x1, c.z1), ax = fr.nx === 0; if (fr.L < 7 || c.used && c.used[f]) continue;
    for (const dir of (r() < 0.5 ? [1, -1] : [-1, 1])) {
      const b = frBox(fr, -fr.L / 2, fr.L / 2, 0.1, 0.1 + wd), foot = frPt(fr, -dir * fr.L / 2, 0.1 + wd / 2), g = terrainAt(foot[0], foot[1]) + 0.04, sl = (c.top - g) / fr.L;
      if (sl > 0.8 || sl < 0.12 || !H.clearOf(b[0] + 0.08, b[1] + 0.08, b[2] - 0.08, b[3] - 0.08, 0)) continue;
      xfWhole(H.W, Math.min(b[0], c.x0), Math.min(b[1], c.z0), Math.max(b[2], c.x1), Math.max(b[3], c.z1), () => {      // (the stair, its rail and its house: all or nothing)
      woodSteps(H, b[0], b[1], b[2], b[3], ax ? 'x' : 'z', dir > 0 ? g : c.top, dir > 0 ? c.top : g, o.color);
      const p0 = frPt(fr, -dir * fr.L / 2, wd), p1 = frPt(fr, dir * fr.L / 2, wd);
      K.rail([[p0[0], g + 0.95, p0[1]], [p1[0], c.top + 0.95, p1[1]]], { color: o.rail || '#5a4636', postColor: '#6a4a2e', postMax: 16, round: 0, radius: 0.06 }); });
      H.reserve(b); c.way = 'stair'; c.wayAt = foot; return true;
    }
  }
  return false;
}
// a roof swept down low over a lean-to: jump on at the bottom and ride it all the way up to the ridge
function catslide(H, c, r, col, rc) {
  const { K, W, B } = H, dep = 6.5;
  for (const f of shuffled(r, c.slopeX ? ['w', 'e'] : ['n', 's'])) {
    const fr = faceFrame(f, c.x0, c.z0, c.x1, c.z1), b = frBox(fr, -fr.L / 2, fr.L / 2, 0, dep);
    if (c.used && c.used[f]) continue;
    const [ox, oz] = frPt(fr, 0, dep), lip = terrainAt(ox, oz) + 1.0, sl = (c.top - lip) / dep;
    if (sl > 0.98 || sl < 0.3 || !H.clearOf(b[0] + 0.08, b[1] + 0.08, b[2] - 0.08, b[3] - 0.08, 0)) continue;
    if (XF.g === 'oldtown') { const cs = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]; if (!cs.every(([x, z]) => oldWallIn(x, z, 2.2)) && cs.some(([x, z]) => oldWallIn(x, z, -2.6))) continue; }      // (one came out through the town wall)
    const ax = fr.nx !== 0, out = f === 'e' || f === 's', h0 = out ? c.top : lip, h1 = out ? lip : c.top, g = groundSpan(b[0], b[1], b[2], b[3])[0];
    xfWhole(H.W, Math.min(b[0], c.x0), Math.min(b[1], c.z0), Math.max(b[2], c.x1), Math.max(b[3], c.z1), () => {
    B.add(wedgeGeo(b[0] + 0.15, b[1] + 0.15, b[2] - 0.15, b[3] - 0.15, ax ? 'x' : 'z', h0 - 0.3, h1 - 0.3, g - 0.4, false), new THREE.Matrix4(), col, Paint.on ? 'plain' : 'oldhouse', { outlineT: 0.08 });      // (plastered and windowed like the house: plain, it read as a blank wedge)
    const rb = [b[0] - (ax ? 0 : 0.4), b[1] - (ax ? 0.4 : 0), b[2] + (ax ? 0 : 0.4), b[3] + (ax ? 0.4 : 0)];
    K.ramp(rb[0], rb[1], rb[2], rb[3], ax ? 'x' : 'z', h0, h1, rc, true, 0, 'roof');
    H.F.add(wedgeGeo(rb[0], rb[1], rb[2], rb[3], ax ? 'x' : 'z', h0, h1, 0, true).toNonIndexed(), new THREE.Matrix4(), rc);     // (like every roof, it is drawn by the far copy)
    H.F.add(wedgeGeo(b[0] + 0.45, b[1] + 0.45, b[2] - 0.45, b[3] - 0.45, ax ? 'x' : 'z', h0 - 0.6, h1 - 0.6, g - 0.4, false).toNonIndexed(), new THREE.Matrix4(), col);      // (and its walls, or far off it was a roof on nothing)
    const lb = frBox(fr, -fr.L / 2 + 0.15, fr.L / 2 - 0.15, dep - 2.2, dep - 0.15); W.boxes.push({ x0: lb[0], y0: g - 0.4, z0: lb[1], x1: lb[2], y1: lip - 0.2, z1: lb[3], tag: 'ledge' });
    // the lean-to's body under the slide: stepped boxes just under its slope (its sides are walls, the plank rides on top)
    for (let d = 0; d < dep - 2.2; d += 1) { const d1 = Math.min(dep - 2.2, d + 1), sb = frBox(fr, -fr.L / 2 + 0.15, fr.L / 2 - 0.15, d, d1); W.boxes.push({ x0: sb[0], y0: g - 0.4, z0: sb[1], x1: sb[2], y1: c.top - (c.top - lip) * d1 / dep - 0.4, z1: sb[3], tag: 'ledge' }); }
    });
    H.reserve(b); c.way = 'catslide'; c.wayAt = [ox, oz]; return true;
  }
  return false;
}

// ---------- links between roofs ----------
// every roof looks for its nearest neighbour to the east and to the south: flat roofs close together get a plank
// bridge, the others a washing line (pegged with laundry) or a string of lanterns, all of them grinds
function roofLinks(H, list, r, o = {}) {
  const { K, W, B } = H, G = makeGrid(24), q = [], maxGap = o.maxGap || 13;
  for (const c of list) G.add(c, c.x0, c.z0, c.x1, c.z1);
  let n = 0;
  for (const A of list) for (const dir of [0, 1]) {
    if (o.from && !o.from(A)) continue;
    let best = null, bg = maxGap;
    G.query(dir ? A.x0 : A.x1, dir ? A.z1 : A.z0, dir ? A.x1 : A.x1 + maxGap, dir ? A.z1 + maxGap : A.z1, q);
    for (const C of q) {
      if (C === A) continue;
      const gap = dir ? C.z0 - A.z1 : C.x0 - A.x1, ov = dir ? Math.min(A.x1, C.x1) - Math.max(A.x0, C.x0) : Math.min(A.z1, C.z1) - Math.max(A.z0, C.z0);
      if (gap > 0.9 && gap < bg && ov > 2.4) { bg = gap; best = C; }
    }
    if (!best || r() < (o.skip ?? 0.2)) continue;
    const C = best, lo = dir ? Math.max(A.x0, C.x0) : Math.max(A.z0, C.z0), hi = dir ? Math.min(A.x1, C.x1) : Math.min(A.z1, C.z1), m = U.lerp(lo + 1, hi - 1, r());
    const pa = dir ? [m, A.z1] : [A.x1, m], pb = dir ? [m, C.z0] : [C.x0, m];
    const ya = roofY(A, pa[0], pa[1]), yb = roofY(C, pb[0], pb[1]);
    if (Math.abs(ya - yb) > 5.5) continue;
    // (nothing standing in the gap up to the line: a hall, a tower, another house it would run through)
    { const x0 = Math.min(pa[0], pb[0]) - 0.3, x1 = Math.max(pa[0], pb[0]) + 0.3, z0 = Math.min(pa[1], pb[1]) - 0.3, z1 = Math.max(pa[1], pb[1]) + 0.3, yl = Math.min(ya, yb);
      if (W.boxes.some(b => !b.dyn && b.x1 > x0 + 0.4 && b.x0 < x1 - 0.4 && b.z1 > z0 && b.z0 < z1 && b.y1 > yl - 0.2 && b.y0 < yl + 1.5)) continue; }
    if (A.flat && C.flat && bg < 7 && Math.abs(ya - yb) < 1.6) {
      // a plank bridge with rope rails
      const hw = 0.75;
      if (dir) K.ramp(m - hw, A.z1 - 0.3, m + hw, C.z0 + 0.3, 'z', ya + 0.42, yb + 0.42, '#c9a878', true, 0, 'wood'); else K.ramp(A.x1 - 0.3, m - hw, C.x0 + 0.3, m + hw, 'x', ya + 0.42, yb + 0.42, '#c9a878', true, 0, 'wood');
      for (const s of [-1, 1]) K.rail(dir ? [[m + s * hw, ya + 1.3, A.z1], [m + s * hw, yb + 1.3, C.z0]] : [[A.x1, ya + 1.3, m + s * hw], [C.x0, yb + 1.3, m + s * hw]], { kind: 'cable', color: '#8a6a4a', posts: false, sag: 0.25 });
      n++; continue;
    }
    if (bg < 2.6 || Math.abs(ya - yb) > 2.5) continue;          // (a line steeper than that reads as a stray pole)
    const a = [pa[0], ya + 0.5, pa[1]], b = [pb[0], yb + 0.5, pb[1]];
    for (const p of [a, b]) H.put(H.SH.BOX, p[0], p[1] - 0.2, p[2], 0.14, 0.5, 0.14, '#4a3a2a', 'plain', 0.02);
    if (o.lanterns && r() < o.lanterns) K.rail([a, b], { kind: 'cable', lanterns: true, posts: false, sag: 0.45 });
    else K.rail([a, b], { kind: 'cable', laundry: true, posts: false, sag: 0.4, color: '#5a4a3a' });       // (rope, not a white pipe)
    n++;
  }
  return n;
}
// ways up for a whole list of roofs: stairs to most flat roofs, a low-swept roof or a stair on some of the others
function roofWays(H, list, r, o = {}) {
  let n = 0;
  for (const c of list) {
    if (c.way || c.type === 'tower' || c.noWay) continue;
    const u = r();
    if (c.flat) { if (u < (o.stair ?? 0.6) && outStair(H, c, r, o)) n++; }
    else if (u < (c.top - c.hi < 8.2 ? 0.6 : (o.slide ?? 0.2)) && c.top - c.hi < 9.5) { if (catslide(H, c, r, c.col || '#e6dfd2', c.rc || '#a04a32')) n++; }
    else if (u < (o.slide ?? 0.2) + 0.1 && outStair(H, c, r, o)) n++;
  }
  return n;
}
