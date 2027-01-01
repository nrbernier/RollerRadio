// ============================================================
//  RELIEF — the land's bigger gestures, shaped before anything is built:
//  the sunken street through downtown (crossed by two bridges, back at street level before the third crossing), the
//  forest crag, and the level pads for the building site, the tower and
//  the old town's little squares. Also the one bridge builder they share.
// ============================================================
// the sunken street: the bed of a stream that ran down from the vineyards to the lake. Its floor falls gently, all the way, from
// the hillside to the level of the canal, while the land above comes down much faster: so it is deep in the north, where the ring
// street and the avenues cross it on bridges, grows shallower downhill and comes out level with the streets in the south.
// (The floor is five terrain vertices wide, so its walls can stand exactly on grid lines.)
const VALLEY = { x: -114, floorHalf: 16, rimHalf: 24, z0: -722, z3: -378, bridges: [-707, -618, -492], steps: [[-588, -574], [-672, -657]] };
const VFLOOR = [[-722, 12.6], [-690, 10.4], [-618, 6.2], [-560, 3.7], [-510, 2.2], [-464, 1.9], [-432, 2.5], [-404, 3.7], [-378, null]];      // (null: the street's own level)
function valleyFloor(z) { const d = VALLEY.z3 + 378, P = VFLOOR, y = (i) => P[i][1] ?? cityHeight(VALLEY.x, VALLEY.z3); let i = 0; while (i < P.length - 2 && z > P[i + 1][0] + d) i++; const n = P.length, h = P[i + 1][0] - P[i][0], t = U.clamp((z - d - P[i][0]) / h, 0, 1), sl = (k) => k < 0 || k >= n - 1 ? null : (y(k + 1) - y(k)) / (P[k + 1][0] - P[k][0]), m = (k) => { const a = sl(k - 1), b = sl(k); return a === null ? b : b === null ? a * 0.5 : a * b <= 0 ? 0 : 2 * a * b / (a + b); }, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y(i) + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * y(i + 1) + (t3 - t2) * h * m(i + 1); }
// the crag: a tilted slab of rock in the forest. A ridge climbs gently from the north along a curved
// spine and ends in a prow well above the tree line, with cliffs on every other side.
const CRAG = { spine: [[-800, -830], [-845, -770], [-855, -705], [-820, -650], [-790, -610]], rise: 46, w0: 12, w1: 20 };
{ let L = 0; CRAG.acc = [0]; for (let i = 1; i < CRAG.spine.length; i++) { L += Math.hypot(CRAG.spine[i][0] - CRAG.spine[i - 1][0], CRAG.spine[i][1] - CRAG.spine[i - 1][1]); CRAG.acc.push(L); } CRAG.len = L; }
// nearest point on the spine: [distance, fraction along it]
function cragNear(x, z, out = [0, 0]) {
  const S = CRAG.spine; let bd = 1e9, bt = 0;
  for (let i = 0; i < S.length - 1; i++) {
    const ax = S[i][0], az = S[i][1], dx = S[i + 1][0] - ax, dz = S[i + 1][1] - az, L2 = dx * dx + dz * dz;
    const u = U.clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), d = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (d < bd) { bd = d; bt = (CRAG.acc[i] + u * Math.sqrt(L2)) / CRAG.len; }
  }
  out[0] = bd; out[1] = bt; return out;
}
function cragAt(t, out = [0, 0]) {
  const S = CRAG.spine, s = U.clamp(t, 0, 1) * CRAG.len; let i = 0; while (i < S.length - 2 && CRAG.acc[i + 1] < s) i++;
  const u = (s - CRAG.acc[i]) / (CRAG.acc[i + 1] - CRAG.acc[i]);
  out[0] = U.lerp(S[i][0], S[i + 1][0], u); out[1] = U.lerp(S[i][1], S[i + 1][1], u); return out;
}
const _cn = [0, 0];
// the land it takes up (from the spine itself: the forest was moved once, and with the old numbers written here the whole crag stayed flat)
function cragBox() {
  const S = CRAG.spine; if (CRAG.box && CRAG.box.k === S[0][0] + S[0][1]) return CRAG.box;
  const X = S.map(p => p[0]), Z = S.map(p => p[1]), m = CRAG.w1 + 12 + 0.3 * CRAG.rise; CRAG.box = [Math.min(...X) - m, Math.min(...Z) - m, Math.max(...X) + m, Math.max(...Z) + m]; CRAG.box.k = S[0][0] + S[0][1]; return CRAG.box;
}
// how much of the crag's full height stands at (x, z): 1 on the ridge top, falling off down the cliffs
function cragShape(x, z, nat) {
  const b = cragBox(); if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return null;
  const [d, t] = cragNear(x, z, _cn), top = U.lerp(CRAG.y0, CRAG.y1, t);
  if (top <= nat) return null;
  const w = U.lerp(CRAG.w0, CRAG.w1, t), fall = 6 + 0.3 * (top - nat);
  if (d >= w + fall) return null;
  const p = d <= w ? 1 : 1 - U.smooth((d - w) / fall);
  // the cliffs are rough, the top is smooth enough to skate
  const rough = (Math.sin(x * 0.31 + z * 0.17) + Math.sin(z * 0.43 - x * 0.11)) * 1.3 * p * (1 - p) * 4;
  return { p, y: nat + (top - nat) * p + rough, top, t };
}
// level pads
const SITE = [-227, -101, -129, -1];                 // the building site: one downtown block
const TOWER = { x: 70, z: -429, block: [21, -479, 119, -379], deckH: 96 };      // deckH: the sky deck's height over the plaza (nothing in the city may reach it)
const OLD_PADS = [                                   // the old town's open places on its hill: [x, z, half-size, kind]
  [424, -642, 20, 'church'], [252, -514, 16, 'play'], [354, -386, 15, 'well'], [584, -500, 17, 'court'],
  [150, -486, 15, 'garden'], [578, -586, 15, 'boules'], [430, -604, 16, 'fountain'], [594, -366, 15, 'play'], [120, -566, 15, 'garden'],
]
const placeRects = () => [SITE, TOWER.block];
const inPlace = (x0, z0, x1, z1) => placeRects().some(r => x1 > r[0] && x0 < r[2] && z1 > r[1] && z0 < r[3]);

function prepRelief() {
  const { nx, nz, x0, z0, cell, H } = TER, W1 = nx + 1, V = VALLEY;
  const each = (r, fn) => { for (let j = Math.max(0, Math.floor((r[1] - z0) / cell)); j <= Math.min(nz, Math.ceil((r[3] - z0) / cell)); j++) for (let i = Math.max(0, Math.floor((r[0] - x0) / cell)); i <= Math.min(nx, Math.ceil((r[2] - x0) / cell)); i++) fn(x0 + i * cell, z0 + j * cell, j * W1 + i); };
  // where a street strides over the sunken one, the ground at each end of the bridge is level from kerb to kerb: the deck is (on the slope
  // as it was, one side of it stood a metre in the air and the other lay a metre under the paving)
  for (const bz of V.bridges) each([V.x - 56, bz - 11.5, V.x + 56, bz + 11.5], (x, z, idx) => { if (Math.abs(z - bz) > 11.5) return; H[idx] = U.lerp(H[idx], cityHeight(x, bz), U.smooth(U.clamp((56 - Math.abs(x - V.x)) / 16, 0, 1))); });
  // the sunken street, and above it the green hollow its stream came down: the road climbs in it to the main street
  each([V.x - V.floorHalf, V.z0, V.x + V.floorHalf, V.z3], (x, z, idx) => { if (Math.abs(x - V.x) <= V.floorHalf + 0.1 && z < V.z3) H[idx] = Math.min(valleyFloor(z), H[idx] + 0.3); });
  { const P = PLAN_REAL.roads.combe.path, L = P.len, e = P.pts[P.pts.length - 1], yE = cityHeight(e[0], e[1]), y0 = valleyFloor(V.z0), fy = (s) => { const t = U.clamp(s / (L - 8), 0, 1); return U.lerp(y0, yE, t * 0.8 + U.smooth(t) * 0.2); };
    each([-240, -380, -70, V.z0 - 1], (x, z, idx) => { const q = pathDist(P, x, z, 80); if (q.d > 78) return; const s = q.s, f = fy(s), near = U.clamp(1 - s / 40, 0, 1), side = Math.max(0, q.d - U.lerp(13, 16.1, near)), want = f + side * side / (side + 9) * 0.95, k = U.smooth(U.clamp((L - s) / 26, 0, 1)); if (z > V.z0 - 1) return; H[idx] = Math.min(H[idx], U.lerp(H[idx], want, k)); if (q.d < 12) H[idx] = U.lerp(H[idx], f, k); }); }
  // the crag
  CRAG.y0 = cityHeight(CRAG.spine[0][0], CRAG.spine[0][1]);
  const sm = CRAG.spine[CRAG.spine.length - 1]; CRAG.y1 = cityHeight(sm[0], sm[1]) + CRAG.rise;
  each(cragBox(), (x, z, idx) => { const c = cragShape(x, z, H[idx]); if (c) H[idx] = c.y; });
  // the building site and the tower's foot: levelled
  const mean = (r) => (cityHeight(r[0], r[1]) + cityHeight(r[2], r[1]) + cityHeight(r[0], r[3]) + cityHeight(r[2], r[3])) / 4;
  SITE.y = mean(SITE); flattenRect([SITE[0] + 8, SITE[1] + 8, SITE[2] - 8, SITE[3] - 8], SITE.y, 10, 'set');
  TOWER.y = cityHeight(TOWER.x, TOWER.z + 24); flattenRect([TOWER.x - 24, TOWER.z - 24, TOWER.x + 24, TOWER.z + 26], TOWER.y, 14, 'set');
  Roman.prep(flattenRect); Vallon.prep(flattenRect);
  // the glasshouse too (it stood level on a slope: one end hung 4 m in the air, the other was sunk to its roof)
  { const [gx, gz] = PLAN_REAL.places.glasshouse; flattenRect([gx - 17, gz - 28, gx + 17, gz + 28], cityHeight(gx, gz), 16, 'set'); }
  // the old town's squares and playgrounds sit on little terraces
  // (levelled out to the next terrain grid line, so the paving laid on them is flat right to its edge)
  const gdn = (v, o) => Math.floor((v - o) / cell) * cell + o, gup = (v, o) => Math.ceil((v - o) / cell) * cell + o;
  for (const p of OLD_PADS) { p.y = cityHeight(p[0], p[1]); flattenRect([gdn(p[0] - p[2], x0), gdn(p[1] - p[2], z0), gup(p[0] + p[2], x0), gup(p[1] + p[2], z0)], p.y, 12, 'set'); }
}
// ground colours for the new places (rock, bare earth)
const _rc = new THREE.Color();
function reliefPaint(x, z, y, steep, out) {
  const c = cragShape(x, z, -1e9);
  if (c && y > cityHeight(x, z) + 0.6) {
    const n = Math.sin(x * 0.21) * Math.sin(z * 0.19) + Math.sin(x * 0.07 + z * 0.05) * 0.6;
    out.lerp(_rc.set(steep > 0.5 ? '#7d776c' : n > 0.5 ? '#7f9058' : n < -0.6 ? '#a59f92' : '#928c80'), 0.92);
  }
  const s = rectDist(SITE, x, z);
  if (s < 2) out.lerp(_rc.set(Math.sin(x * 0.4) * Math.sin(z * 0.37) > 0.3 ? '#a98f68' : '#b89c74'), U.clamp((2 - s) / 8, 0, 0.9));
}

// people and animals walk over bridges, not through the air under them
const DECKS = [];
// (an arched bridge, set at any angle: where along it and how far off its middle)
const _dk = {};
function deckAt(d, x, z) {
  const ux = d.bx - d.ax, uz = d.bz - d.az, L2 = ux * ux + uz * uz, L = Math.sqrt(L2), t = ((x - d.ax) * ux + (z - d.az) * uz) / L2; if (t < 0 || t > 1) return null;
  _dk.t = t; _dk.lat = ((x - d.ax) * -uz + (z - d.az) * ux) / L; _dk.y = t < 0.5 ? U.lerp(d.ya, d.ym, U.smooth(t * 2)) : U.lerp(d.ym, d.yb, U.smooth(t * 2 - 1)); return _dk;
}
function walkY(x, z) {
  for (const d of DECKS) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) { if (d.br) { const q = deckAt(d, x, z); if (q && Math.abs(q.lat) < d.hw) return Math.max(q.y, terrainAt(x, z)); continue; } const t = d.ax ? (x - d.x0) / (d.x1 - d.x0) : (z - d.z0) / (d.z1 - d.z0); return U.lerp(d.ya, d.yb, t); }
  return terrainAt(x, z);
}

// a street bridge, straight, from one bank to the other (axis-aligned). Carries the street's
// sidewalks and asphalt, parapets you can grind, lamps; piers stand `piers` metres in from each end.
function deckBridge(H, ax, az, bx, bz, width, o = {}) {
  const { K, W, B, S, F } = H, alongX = Math.abs(bx - ax) > Math.abs(bz - az);
  const ya = o.ya ?? terrainAt(ax, az) + 0.06, yb = o.yb ?? terrainAt(bx, bz) + 0.06, L = alongX ? bx - ax : bz - az, hw = width / 2, pitch = Math.atan2(yb - ya, L);
  const mx = (ax + bx) / 2, mz = (az + bz) / 2, my = (ya + yb) / 2, SL = Math.hypot(L, yb - ya), road = o.road ?? width - 10;
  S.add(ax, ya, az, bx, yb, bz, hw);
  const M = (dy, lat) => { const m = alongX ? new THREE.Matrix4().makeRotationZ(pitch) : new THREE.Matrix4().makeRotationX(-pitch); return m.setPosition(mx + (alongX ? 0 : lat), my + dy, mz + (alongX ? lat : 0)); };
  const slabG = (w, t, len = SL) => alongX ? new THREE.BoxGeometry(len, t, w) : new THREE.BoxGeometry(w, t, len);
  B.add(slabG(width, 1.0), M(-0.56, 0), o.color || '#b9b2a4', 'paving', { outlineT: 0.08 });
  B.add(slabG(road, 0.1), M(-0.03, 0), '#55535f', 'road', { outlineT: 0, edges: false });
  for (const sd of [-1, 1]) B.add(slabG((width - road) / 2 - 0.5, 0.14), M(-0.01, sd * (road / 2 + (width - road) / 4 + 0.25)), '#cfc8bb', 'walk', { outlineT: 0, edges: false });
  for (let s = 3; s < SL - 4; s += 8) { const t = s / SL - 0.5; B.add(slabG(0.25, 0.02, 3), new THREE.Matrix4().copy(M(0.03, 0)).setPosition(mx + (alongX ? L * t : 0), my + (yb - ya) * t + 0.035, mz + (alongX ? 0 : L * t)), '#f2ead0', 'paint', { outlineT: 0, edges: false }); }
  // the deck is solid from below too (you can't jump up through it)
  for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, y = Math.min(U.lerp(ya, yb, t0), U.lerp(ya, yb, t1)); W.boxes.push(alongX ? { x0: U.lerp(ax, bx, t0), y0: y - 1.1, z0: az - hw, x1: U.lerp(ax, bx, t1), y1: y - 0.05, z1: az + hw, tag: 'retain', nocam: true } : { x0: ax - hw, y0: y - 1.1, z0: U.lerp(az, bz, t0), x1: ax + hw, y1: y - 0.05, z1: U.lerp(az, bz, t1), tag: 'retain', nocam: true }); }
  // parapets: a low wall with a rail on top
  for (const sd of [-1, 1]) {
    const lat = sd * (hw - 0.3);
    B.add(slabG(0.5, 0.7), M(0.3, lat), o.wall || '#a39b8c', 'paving', { outlineT: 0.05 });
    const P = (t, dy) => alongX ? [U.lerp(ax, bx, t), U.lerp(ya, yb, t) + dy, az + lat] : [ax + lat, U.lerp(ya, yb, t) + dy, U.lerp(az, bz, t)];
    K.rail([P(0, 1.05), P(1, 1.05)], { color: o.rail || '#e9e4f5', postColor: '#6a6458', postMax: 0.6, round: 0, radius: 0.07 });
    for (let k = 0; k < 6; k++) { const a = P(k / 6, 0), b = P((k + 1) / 6, 0); W.boxes.push({ x0: Math.min(a[0], b[0]) - (alongX ? 0 : 0.25), y0: Math.min(a[1], b[1]) - 0.5, z0: Math.min(a[2], b[2]) - (alongX ? 0.25 : 0), x1: Math.max(a[0], b[0]) + (alongX ? 0 : 0.25), y1: Math.min(a[1], b[1]) + 0.62, z1: Math.max(a[2], b[2]) + (alongX ? 0.25 : 0), tag: 'retain', nocam: true }); }
    if (o.lamps !== false) for (const t of [0.25, 0.75]) { const p = P(t, 0); H.lamp(p[0] - (alongX ? 0 : sd * 0.9), p[2] - (alongX ? sd * 0.9 : 0), { y: p[1], h: 4.2, sound: 'lamp' }); }
  }
  // piers down to whatever is below
  for (const t of (o.piers || [])) {
    const px = U.lerp(ax, bx, t), pz = U.lerp(az, bz, t), py = U.lerp(ya, yb, t) - 1.0, gy = terrainAt(px, pz) - 1;
    if (py - gy < 1.5) continue;
    const x0 = alongX ? px - 1.1 : px - hw + 0.6, x1 = alongX ? px + 1.1 : px + hw - 0.6, z0 = alongX ? pz - hw + 0.6 : pz - 1.1, z1 = alongX ? pz + hw - 0.6 : pz + 1.1;
    K.box(x0, gy, z0, x1, py, z1, o.pier || '#a39b8c', 'paving', { outlineT: 0.08, tag: 'retain' });
    B.box(x0 - 0.3, py - 0.7, z0 - 0.3, x1 + 0.3, py, z1 + 0.3, '#c9c2b4', 'plain', { outlineT: 0.04, edges: false });
  }
  F.add(slabG(width - 0.8, 1.2), M(-0.9, 0), o.color || '#b9b2a4');
  DECKS.push(alongX ? { ax: true, x0: ax, x1: bx, z0: az - hw, z1: az + hw, ya, yb } : { ax: false, x0: ax - hw, x1: ax + hw, z0: az, z1: bz, ya, yb });
  return { ya, yb };
}

// ---------- the sunken street: walls, the walks along its rims, three bridges, ways down ----------
// a long slab along z in one piece: between xa and xb, its top through the stations [[z, y]…], `deep` thick. (A row of
// tilted boxes showed a black slit at every joint)
function stripZ(B, xa, xb, P, deep, color, kind) {
  if (P.length < 2) return; const V = [], q = (a, b, c, d) => V.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < P.length - 1; i++) { const [z0, y0] = P[i], [z1, y1] = P[i + 1]; q([xa, y0, z0], [xa, y1, z1], [xb, y1, z1], [xb, y0, z0]); q([xb, y0 - deep, z0], [xb, y0, z0], [xb, y1, z1], [xb, y1 - deep, z1]); q([xa, y0, z0], [xa, y0 - deep, z0], [xa, y1 - deep, z1], [xa, y1, z1]); }
  { const [z0, y0] = P[0], [z1, y1] = P[P.length - 1]; q([xa, y0, z0], [xb, y0, z0], [xb, y0 - deep, z0], [xa, y0 - deep, z0]); q([xb, y1, z1], [xa, y1, z1], [xa, y1 - deep, z1], [xb, y1 - deep, z1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); g.userData.wedge = true; B.add(g, new THREE.Matrix4(), color, kind, { outlineT: 0, edges: false });
}
function buildValley(H) {
  const { K, W, B, S, F } = H, V = VALLEY, stone = '#9c9384', cope = '#c9c2b4';
  // the street down in the cut: broad walks along the walls, a narrow carriageway, and the stream, let run again in a stone channel
  { const pts = [[V.x, V.z0 - 3]]; for (let z = V.z0 + 4; z <= V.z3 - 4; z += 4) pts.push([V.x, z]); pts.push([V.x, V.z3 + 3]);
    groundRibbon.inCut = true; groundRibbon(B, pts, V.floorHalf * 2 - 0.6, '#c8c1b4', 'walk', 0.07, 3);
    const P = groundRibbon(B, pts, 10, '#5a5868', 'road', 0.1, 3); groundRibbon.inCut = false; roadDashes(B, P);
    const xs = V.x - 9.6, za = V.z0 + 2, zb = V.z3 - 34, st = [[], [], []]; for (let z = za; z <= zb + 0.1; z += 6) { const y = terrainAt(xs, z); st[0].push([z, y + 0.42]); st[1].push([z, y + 0.42]); st[2].push([z, y + 0.2]); }
    stripZ(B, xs - 1.5, xs - 1.05, st[0], 0.7, cope, 'paving'); stripZ(B, xs + 1.05, xs + 1.5, st[1], 0.7, cope, 'paving'); stripZ(B, xs - 1.05, xs + 1.05, st[2], 0.05, '#6fb8c4', 'plain');
    for (const s of [-1, 1]) K.rail(st[0].map(([z, y]) => [xs + s * 1.27, y + 0.03, z]), { hidden: true, round: 0, voice: 'stone' });
    for (let k = 0; k < st[0].length - 1; k++) { const [z0, y0] = st[0][k], [z1, y1] = st[0][k + 1], y = Math.min(y0, y1); for (const s of [-1, 1]) W.boxes.push({ x0: xs + s * 1.27 - 0.23, y0: y - 1, z0, x1: xs + s * 1.27 + 0.23, y1: y - 0.02, z1, tag: 'ledge' }); W.boxes.push({ x0: xs - 1.05, y0: y - 1, z0, x1: xs + 1.05, y1: y - 0.24, z1, tag: 'fountain' }); if (k % 5 === 2) K.box(xs - 1.9, y - 0.9, z0 + 1.5, xs + 1.9, y + 0.1, z0 + 4, '#b9b0a0', 'paving', { outlineT: 0.03, tag: 'ledge' }); }
    { const z = za - 0.6, y = terrainAt(xs, z); K.box(xs - 1.9, y - 1, z - 1.2, xs + 1.9, y + 1.7, z + 0.2, stone, 'brick', { outlineT: 0.05 }); B.box(xs - 0.7, y + 0.3, z + 0.2, xs + 0.7, y + 1.1, z + 0.32, '#8fd0d8', 'plain', { outlineT: 0, edges: false }); H.sound(xs, y + 0.5, z, 5, 'fountain'); }
    for (let z = V.z0 + 22; z < V.z3 - 26; z += 13) if (!V.bridges.some(b => Math.abs(b - z) < 15)) { H.tree(V.x + 8.2, z, { s: 0.95, color: (z | 0) % 2 ? '#7fae58' : '#8dba62' }); if (z + 6.5 < V.z3 - 30 && !V.bridges.some(b => Math.abs(b - z - 6.5) < 14)) H.bench(V.x + 8.2, z + 6.5, false, { color: '#5a4a3a' }); } }
  for (const sd of [-1, 1]) {
    const xe = V.x + sd * V.floorHalf, xr = V.x + sd * V.rimHalf, xa = Math.min(xe, xr), xb = Math.max(xe, xr);
    const wallV = []; let rail = [], walk = [], coping = []; const flushC = () => { stripZ(B, xe + sd * 0.35 - 0.5, xe + sd * 0.35 + 0.5, coping, 0.9, cope, 'paving'); coping = []; }, flushW = () => { stripZ(B, xa, xb, walk, 0.4, '#cfc8bb', 'walk'); walk = []; };
    const flush = () => { if (rail.length > 1) K.rail(rail, { color: '#e9e4f5', postColor: '#6a6458', postMax: 0.7, round: 0, radius: 0.07 }); rail = []; };
    for (let z = V.z0; z < V.z3 - 1; z += 8) {
      const z1 = z + 8, f0 = terrainAt(V.x, z), f1 = terrainAt(V.x, z1), r0 = terrainAt(xr, z), r1 = terrainAt(xr, z1);
      const d = Math.min(r0 - f0, r1 - f1);
      if (Math.max(r0 - f0, r1 - f1) < 0.4) { flush(); flushC(); flushW(); continue; }
      // the walk along the rim: a slab from the wall's top back to the ground behind it
      const onDeck = V.bridges.some(b => Math.abs(b - z - 4) < 9.5); if (!onDeck) S.add((xe + xr) / 2, r0 + 0.02, z, (xe + xr) / 2, r1 + 0.02, z1, 4);      // (across a bridge the bridge is the floor)
      const pitch = Math.atan2(r1 - r0, 8), SL = Math.hypot(8, r1 - r0), ym = (r0 + r1) / 2;
      if (onDeck) flushW(); else { if (!walk.length) walk.push([z, r0 + 0.03]); walk.push([z1, r1 + 0.03]); } void pitch; void SL; void ym;
      // the wall itself, and its coping
      const top = Math.min(r0, r1);
      { const a = [xe, f0 - 1, z], b = [xe, f1 - 1, z1], c = [xe, r1 + 0.1, z1], e = [xe, r0 + 0.1, z]; if (sd > 0) wallV.push(...a, ...b, ...c, ...a, ...c, ...e); else wallV.push(...a, ...c, ...b, ...a, ...e, ...c); }      // (one skin: box by box, the hidden ends drew a dashed line at every joint)
      // (solid all the way back to the rim, so nothing ends up inside the bank)
      W.boxes.push({ x0: xa, y0: Math.min(f0, f1) - 1, z0: z, x1: xb, y1: top - 0.25, z1, tag: 'retain' });
      const atBridge = V.bridges.some(bz => z1 > bz - 11.5 && z < bz + 11.5) || (sd > 0 && V.steps.some(q => z1 > q[1] - 0.2 && z < q[1] + 2.2));
      if (!atBridge) {
        if (!coping.length) coping.push([z, r0 + 0.87]); coping.push([z1, r1 + 0.87]);
        W.boxes.push({ x0: xe + (sd > 0 ? 0 : -0.7), y0: top - 0.5, z0: z, x1: xe + (sd > 0 ? 0.7 : 0), y1: top + 0.85, z1, tag: 'retain', nocam: true });
      }
      if (atBridge) { flush(); flushC(); } else { if (!rail.length) rail.push([xe + sd * 0.35, r0 + 0.95, z]); rail.push([xe + sd * 0.35, r1 + 0.95, z1]); }
      // blind arches in the wall where it is tall enough: dark recesses, a lamp over every other one
      if (d > 5.4 && !atBridge && !(sd > 0 && V.steps.some(q => z1 > q[0] - 1 && z < q[1] + 3)) && (Math.round(z / 8) % 2 === 0)) {
        const fy = Math.max(f0, f1);
        B.box(xe - sd * 0.06 - 0.05, fy, z + 1.6, xe - sd * 0.06 + 0.05, fy + 4.2, z1 - 1.6, '#3a3640', 'plain', { outlineT: 0, edges: false });
        B.box(xe - sd * 0.1 - 0.1, fy + 4.2, z + 1.2, xe - sd * 0.1 + 0.1, fy + 4.7, z1 - 1.2, cope, 'plain', { outlineT: 0.03, edges: false });
        if (Math.round(z / 8) % 4 === 0) { B.box(xe - sd * 0.5 - 0.2, fy + 5.0, z + 3.8, xe - sd * 0.5 + 0.2, fy + 5.4, z + 4.2, '#ffe2a6', 'lamp', { outlineT: 0.02, edges: false }); H.pool(xe - sd * 2.5, z + 4, 6, '#ffc870'); W.lamps.push([xe - sd * 0.5, fy + 5.2, z + 4]); }
        else { const c = pick(U.rng((z * 7 + sd * 3) | 0), ['#e4572e', '#2f8f9d', '#f2c14e', '#3e8f86', '#d9779a']); if (Paint.on) canvasSheet(B, xe - sd * 1.3, fy + 3.42, (z + z1) / 2, z1 - z - 2.8, 2.4, -sd * Math.PI / 2, 0.12, c, Math.max(5, Math.min(25, Math.round((z1 - z - 2.8) / 0.5) | 1)), true); else B.box(xe - sd * 1.3 - 1.2, fy + 3.3, z + 1.4, xe - sd * 1.3 + 1.2, fy + 3.45, z1 - 1.4, c, 'plain', { outlineT: 0.03, edges: false }); W.boxes.push({ x0: xe - sd * 1.3 - 1.2, y0: fy + 3.25, z0: z + 1.4, x1: xe - sd * 1.3 + 1.2, y1: fy + 3.45, z1: z1 - 1.4, tag: 'bounce', nocam: true }); }
      }
    }
    flush(); flushC(); flushW();
    for (let o = 0; o < wallV.length; o += 18 * 8) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wallV.slice(o, o + 18 * 8), 3)); g.computeVertexNormals(); g.userData.wedge = true; B.add(g, new THREE.Matrix4(), stone, 'brick', { outlineT: 0, edges: false, solid: false }); }
  }
  // the ring street up to its bridge, and paving between the walks along the rims and the houses
  { const dx = XF.g ? XF.dx : 0, dz = XF.g ? XF.dz : 0, bz = V.bridges[0], P = PLAN_REAL.roads.downtown.path.pts.map(p => [p[0] - dx, p[1] - dz]).filter(p => p[1] < V.z0 + 60); groundRibbon.inCut = groundRibbon.noLog = true; for (const sd of [-1, 1]) { const Q = [[V.x + sd * (V.rimHalf - 0.2), bz]].concat(P.filter(p => { const d = (p[0] - V.x) * sd; return d > V.rimHalf + 6 && d < V.rimHalf + 20; }).sort((a, b) => (a[0] - b[0]) * sd)); if (Q.length < 2) continue; groundRibbon(B, Q, 21.6, '#c8c1b4', 'walk', 0.075, 2); groundRibbon(B, Q, 13, '#5a5868', 'road', 0.115, 2); } groundRibbon.inCut = groundRibbon.noLog = false;
    for (const sd of [-1, 1]) { const a = V.x + sd * (V.rimHalf - 0.1), b = V.x + sd * (V.rimHalf + 13); H.patch([Math.min(a, b), bz - 10.8, Math.max(a, b), bz + 11], '#c8c1b4', 'walk', 0.045); }
    for (const sd of [-1, 1]) { const a = V.x + sd * (V.rimHalf - 0.1), b = V.x + sd * (V.rimHalf + 6.5); H.patch([Math.min(a, b), bz + 11, Math.max(a, b), V.z3 + 2], '#cfc8bb', 'walk', 0.045); } }
  // where the walls end, against the green hollow: a pier and a wing wall falling back into the slope on each side
  for (const sd of [-1, 1]) { const xe = V.x + sd * V.floorHalf, f = terrainAt(V.x, V.z0) - 1.5, h = terrainAt(V.x + sd * V.rimHalf, V.z0) + 0.9; K.box(xe - 0.7, f, V.z0 - 1.6, xe + 0.7, h + 0.7, V.z0 + 0.4, cope, 'paving', { outlineT: 0.05, tag: 'retain' }); for (let k = 0; k < 5; k++) { const a = xe + sd * (0.7 + k * 3.4), b = a + sd * 3.4; K.box(Math.min(a, b), f, V.z0 - 1.1, Math.max(a, b), h, V.z0 - 0.1, stone, 'brick', { outlineT: 0.04, tag: 'retain' }); } B.box(Math.min(xe, xe + sd * 17.7), h, V.z0 - 1.25, Math.max(xe, xe + sd * 17.7), h + 0.2, V.z0 + 0.05, cope, 'plain', { outlineT: 0.03, edges: false }); K.rail([[xe + sd * 0.8, h + 0.24, V.z0 - 0.6], [xe + sd * 17.6, h + 0.24, V.z0 - 0.6]], { hidden: true, voice: 'stone' }); }
  // the bridges: each cross street strides over on two piers
  for (const bz of V.bridges) {
    deckBridge(H, V.x - V.rimHalf, bz, V.x + V.rimHalf, bz, 22, { piers: [0.2, 0.8] });
    // (the asphalt goes on past the walk along the rim, which used to lie across the street like a carpet)
    groundRibbon.inCut = groundRibbon.noLog = true; if (bz !== V.bridges[0]) for (const sd of [-1, 1]) groundRibbon(B, [[V.x + sd * (V.rimHalf - 0.1), bz], [V.x + sd * (V.rimHalf + 4), bz], [V.x + sd * (V.rimHalf + 8.5), bz]], 12, '#5a5868', 'road', 0.12, 3); groundRibbon.inCut = groundRibbon.noLog = false;
    // from each bridge a long steel rail slides down to the street below (south, downhill)
    for (const sd of [-1, 1]) {
      const x = V.x + sd * (V.floorHalf - 2.2), top = terrainAt(V.x + sd * V.rimHalf, bz + 12) + 1.0, pts = [[V.x + sd * (V.floorHalf + 0.35), top, bz + 12], [x, top - 0.6, bz + 17]];
      for (let z = bz + 30; z <= bz + 66; z += 12) { const t = (z - bz - 17) / 49; pts.push([x, U.lerp(top - 0.6, terrainAt(x, z) + 0.9, U.smooth(Math.min(1, t * 1.05))), z]); }
      if (bz + 66 < V.z3 - 20 && !V.bridges.some(q => q > bz + 12 && q < bz + 80)) H.wave(pts, '#8e95a2', { radius: 0.13, round: 4, stubs: false, endBoost: 1 });
    }
  }
  // stone steps against the east wall, up to the walk along the rim (you ride the slope laid over their edges)
  for (const [za, zb] of V.steps) { const xb = V.x + V.floorHalf, xa = xb - 3.2, ya = terrainAt(xa, za) + 0.06, yb = terrainAt(V.x + V.rimHalf, zb) + 0.05, n = Math.round((yb - ya) / 0.2), s = (zb - za) / n; B.noSolid++; for (let k = 0; k < n; k++) B.box(xa, ya - 1.2, za + k * s, xb, ya + (k + 1) * (yb - ya) / n - 0.03, zb, k % 2 ? '#c9c2b4' : '#c2bbad', 'plain', { outlineT: 0.012, edges: false }); B.noSolid--; W.ramps.push({ x0: xa, z0: za, x1: xb, z1: zb, axis: 'z', h0: ya, h1: yb, base: ya - 1.2 });
    K.box(xa, ya - 1.2, zb, xb + 0.8, yb, zb + 2.2, '#c9c2b4', 'paving', { outlineT: 0.04, tag: 'retain' }); K.rail([[xa + 0.1, ya + 1.0, za], [xa + 0.1, yb + 1.0, zb], [xa + 0.1, yb + 1.0, zb + 2.1]], { color: '#e9e4f5', postColor: '#6a6458', postMax: 1.2, round: 0 }); }

}
