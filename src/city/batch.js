// ============================================================
//  CITY BATCHING — near detail in cells you can see around you,
//  plus a cheap "far" copy of everything big that is always drawn.
//  The far copy is a little smaller than the real thing, so up close
//  it hides inside it; far away it is the skyline.
// ============================================================
const CELL = 160;
// corners of a box as bits (x, y, z); the twelve edges between them
const BOX_EDGE_IDX = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
let _boxEdges = new Float32Array(0), _unitBox = null;
const _bm = new THREE.Matrix4(), _bp = new Float32Array(108), _bn = new Float32Array(108), _bc1 = new THREE.Color(), _bc2 = new THREE.Color();
const BUCKET_ALIAS = { flat: 'plain', metal: 'plain', leafy: 'plain', vine: 'plain' };     // same look, one draw call
// What you see stops you: every drawn primitive (box, cylinder, blob, model part) is remembered with its local box and
// matrix, and the world gives it a collider once everything is built (autoSolids in world.js). Not for these kinds,
// nor for parts added with { solid: false } / collide: false, nor while B.noSolid is set (reeds, ropes on the water).
const SOLID_GEO = { BoxGeometry: 0, CylinderGeometry: 1, ConeGeometry: 1, SphereGeometry: 1, IcosahedronGeometry: 1, CapsuleGeometry: 1, TorusGeometry: 1 };
const UNIT_SOLID = { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5], round: false };
const UNIT_SOLID_FORCE = { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5], round: false, force: true };
const IDENT = new THREE.Matrix4().elements;
// (their matrices in slabs of 4096, not each an object of its own)
class Mats { constructor() { this.s = []; this.n = 0; } add(e) { const i = this.n++; if (!(i & 4095)) this.s.push(new Float32Array(65536)); this.s[i >> 12].set(e, (i & 4095) * 16); } at(i) { const o = (i & 4095) * 16; return this.s[i >> 12].subarray(o, o + 16); } }
const NOSOLID_KIND = new Set(['water', 'pool', 'paint', 'outline', 'glow']);
function solidInfo(geo, round) {
  const u = geo.userData || (geo.userData = {});
  if (u.solid !== undefined) return u.solid;
  const t = SOLID_GEO[geo.type];
  if (t === undefined && round === undefined) return (u.solid = null);
  if (!geo.boundingBox) geo.computeBoundingBox();
  const b = geo.boundingBox;
  // (a four-sided cone or prism: its corners lie on its axes, so its footprint is a diamond in its box)
  const diamond = t > 0 && geo.parameters && geo.parameters.radialSegments === 4 && !geo.parameters.thetaStart;
  return (u.solid = { min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z], round: diamond ? false : round ?? t > 0, diamond });
}
// Where the city's corners are gathered while it is built: typed arrays that grow, in the format the graphics card gets
// them. (As plain lists of numbers fourteen million corners took 1.4 GB, more than an iPhone lets a page have: it was
// shut down half way and started over, and the loading bar with it.) A corner's normal and colour take four bytes, not
// three: the card wants them on whole words.
class GrowF {
  constructor(n = 288) { this.a = new Float32Array(n); this.length = 0; }
  push(x, y, z) {
    let a = this.a; const n = this.length; if (n + 3 > a.length) { a = new Float32Array(Math.ceil((a.length * 1.45 + 3) / 6) * 6); a.set(this.a); this.a = a; }
    a[n] = x; if (y === undefined) { this.length = n + 1; return; } a[n + 1] = y; if (z === undefined) { this.length = n + 2; return; } a[n + 2] = z; this.length = n + 3;
  }
  done() { const a = this.length === this.a.length ? this.a : this.a.slice(0, this.length); this.a = null; return a; }
}
class GrowB {
  constructor(signed, n = 384) { this.k = signed ? 127 : 255; this.T = signed ? Int8Array : Uint8ClampedArray; this.a = new this.T(n); this.length = 0; }
  push(x, y, z) {
    let a = this.a; const n = this.length, k = this.k; if (n + 4 > a.length) { a = new this.T(Math.ceil(a.length * 1.45 / 12 + 1) * 12); a.set(this.a); this.a = a; }
    a[n] = Math.round(x * k); a[n + 1] = Math.round(y * k); a[n + 2] = Math.round(z * k); this.length = n + 4;
  }
  done() { const b = new THREE.InterleavedBuffer(this.length === this.a.length ? this.a : this.a.slice(0, this.length), 4); this.a = null; return new THREE.InterleavedBufferAttribute(b, 3, 0, true); }
}
// The painted look draws house fronts in the shader (KIND 8 in paint.js). A wall's texture coordinates say where you are on
// it: u counts windows from its left end (a whole number of them, so none is cut at a corner), v storeys from the ground.
// On top of u ride the house's number (one style per house), whether this is one of its long sides, and what kind of house:
// 0 canal, 1 old town, 2 market, 3 and 4 the gables of the first two.
// Downtown's (KIND 9): 0 offices, 1 glass, 2 concrete grid, 3 art deco, 4 shop windows (their v is metres, not storeys).
const FAC = { house: 0, oldhouse: 1, building: 0, tower: 1, grid: 2, deco: 3, shop: 4, lobby: 5, door: 6 }, BAY = { house: 2.5, oldhouse: 2.9, building: 3, tower: 1.5, grid: 3, deco: 2.2, shop: 2.6, lobby: 2.6, door: 1.2 }, METRIC = new Set(['shop', 'lobby', 'door']), STOREY = { building: 3.4, tower: 3.6, grid: 3.4, deco: 3.6 };
const facBucket = (kind) => kind === 'house' || kind === 'oldhouse' ? 'house' : 'office';
if (Paint.on) Object.assign(BUCKET_ALIAS, { oldhouse: 'house', vine: 'hedge' }); else Object.assign(BUCKET_ALIAS, { shop: 'plain', door: 'plain', lobby: 'glass', tile: 'plain', concrete: 'plain', wild: 'plain', bark: 'plain' });
// (rounded: the near wall and its far copy work it out separately and must agree)
const facadeSeed = (x, z, X = Math.round(x * 4) / 4, Z = Math.round(z * 4) / 4) => Math.floor(Math.abs(Math.sin(X * 12.9 + Z * 78.2) * 43758.5) % 1 * 32);
// a bucket's things put in order: a crowded one by quarters of its block first (so those off to the side of the picture can be
// skipped), then the biggest first. Gives back the parts: { q: which quarter (-1: the whole block), from, to, lod: [[size, corners], …] }
const SIZES = [1.6, 1.1, 0.8, 0.56, 0.4, 0.28, 0.2, 0.14, 0.1, 0.07, 0.05, 0.035, 0.025, 0], QUARTER = 18000;
function bySize(b) {
  const R = b.rng.a, m = b.rng.length / 3, N = b.pos.length / 3; b.rng = null; if (N < 600) return null;
  const K = SIZES.length, split = N > QUARTER, runs = [], cls = (v) => { let k = 0; while (v < SIZES[k]) k++; return k; };
  let at = 0; for (let i = 0; i < m; i++) { const s = R[i * 3], e = i + 1 < m ? R[i * 3 + 3] : N; if (s > at) runs.push([at, s, 0]); runs.push([s, e, cls(R[i * 3 + 1]) + (split ? R[i * 3 + 2] * K : 0)]); at = e; } if (at < N) runs.push([at, N, 0]);
  const cnt = new Array(K * 4).fill(0); for (const r of runs) cnt[r[2]] += r[1] - r[0]; const to = []; let q = 0; cnt.forEach((c, k) => { to[k] = q; q += c; });
  const out = []; q = 0; for (let w = 0; w < (split ? 4 : 1); w++) { const P = { q: split ? w : -1, from: q, to: q, lod: [] }; for (let k = 0; k < K; k++) { const c = cnt[w * K + k]; q += c; if (c) P.lod.push([SIZES[k], q - P.from]); } P.to = q; if (q > P.from) out.push(P); }
  const p = new Float32Array(N * 3), u = new Float32Array(N * 2), n = new Int8Array(N * 4), c = new Uint8ClampedArray(N * 4);
  for (const [s, e, k] of runs) { const t = to[k]; to[k] += e - s; p.set(b.pos.a.subarray(s * 3, e * 3), t * 3); n.set(b.nor.a.subarray(s * 4, e * 4), t * 4); c.set(b.col.a.subarray(s * 4, e * 4), t * 4); u.set(b.uv.a.subarray(s * 2, e * 2), t * 2); }
  b.pos.a = p; b.nor.a = n; b.col.a = c; b.uv.a = u; return out;
}
// Corners from..to as a mesh whose neighbouring triangles share them: a wall is four corners, not six, a third less work each
// time it is drawn. Only corners alike in everything (place, facing, colour, texture) are shared, so the picture is the same.
const _near = 24;
function shared(P, N4, C4, U2, from, to) {
  const n = to - from, idx = new Uint32Array(n), keep = new Uint32Array(n), n32 = new Int32Array(N4.buffer, N4.byteOffset, N4.length >> 2), c32 = new Int32Array(C4.buffer, C4.byteOffset, C4.length >> 2); let m = 0;
  for (let i = from; i < to; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], u = U2 ? U2[i * 2] : 0, v = U2 ? U2[i * 2 + 1] : 0; let f = -1;
    for (let k = m - 1, e = Math.max(0, m - _near); k >= e; k--) { const j = keep[k]; if (P[j * 3] === x && P[j * 3 + 1] === y && P[j * 3 + 2] === z && n32[j] === n32[i] && c32[j] === c32[i] && (!U2 || U2[j * 2] === u && U2[j * 2 + 1] === v)) { f = k; break; } }
    if (f < 0) { f = m; keep[m++] = i; } idx[i - from] = f;
  }
  const p = new Float32Array(m * 3), uv = U2 && new Float32Array(m * 2), a = new Int8Array(m * 4), c = new Uint8ClampedArray(m * 4), a32 = new Int32Array(a.buffer), d32 = new Int32Array(c.buffer);
  for (let k = 0; k < m; k++) { const j = keep[k]; p[k * 3] = P[j * 3]; p[k * 3 + 1] = P[j * 3 + 1]; p[k * 3 + 2] = P[j * 3 + 2]; if (uv) { uv[k * 2] = U2[j * 2]; uv[k * 2 + 1] = U2[j * 2 + 1]; } a32[k] = n32[j]; d32[k] = c32[j]; }
  const g = new THREE.BufferGeometry(), B4 = (A) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(A, 4), 3, 0, true);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', B4(a)); g.setAttribute('color', B4(c)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(m < 65535 ? new Uint16Array(idx) : idx, 1)); return g;
}
// how many corners to draw where a thing under `s` metres is less than a dot
const lodCount = (L, s) => { for (let i = 0; i < L.length; i++) if (L[i][0] <= s) return L[i][1]; return L[L.length - 1][1]; };
class CellBatch extends StaticBatch {
  constructor() { super(); this.ink = !Paint.on;       // (the painted look draws its lines from depth: no shells, no edges)
    this.fine = 0; this.cellLines = {}; this.solids = []; this.solidM = new Mats(); this.noSolid = 0; this.split = { house: ['roof', 'house'], oldhouse: ['roof', 'oldhouse'], shed: ['roof', 'brick'], tower: ['roof', 'tower'], grid: ['roof', 'grid'], deco: ['roof', 'deco'] }; }
  bucket(name, x, z) {
    name = BUCKET_ALIAS[name] || name; if (this.fine) name += '~';      // (fine: small things, drawn only from near by)
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    if (name === this._ln && cx === this._lx && cz === this._lz) { const b = this._lb; if (this._op && b._op !== this._op) this.touch(b); return b; }     // most calls repeat the last one
    const key = name + '|' + cx + ',' + cz;
    const b = this.buckets[key] || (this.buckets[key] = { name, pos: new GrowF(), nor: new GrowB(true), col: new GrowB(false), uv: new GrowF(192), cx, cz });
    this._ln = name; this._lx = cx; this._lz = cz; this._lb = b; if (this._op && b._op !== this._op) this.touch(b);
    return b;
  }
  // How big each thing is that goes into a bucket (sizes(), below, wraps every way in): so that later the small ones can stay
  // out of the picture from where they would be less than a dot. b.rng: [first corner, size] of each
  touch(b) { b._op = this._op; b._st = b.pos.length; this._tl.push(b); }
  sized(f, a) {
    if (this._op) return f.apply(this, a); this._op = this._opn = (this._opn || 0) + 1; this._tl = this._tl || []; this._tl.length = 0; const r = f.apply(this, a); this._op = 0;
    for (const b of this._tl) {
      const A = b.pos.a, n = b.pos.length; if (n === b._st) continue; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (let i = b._st; i < n; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const p = x1 - x0, q = y1 - y0, s = z1 - z0, hi = Math.max(p, q, s), lo = Math.min(p, q, s), mid = p + q + s - hi - lo; const G = b.rng || (b.rng = new GrowF(24)), qx = (x0 + x1) / 2 >= (b.cx + 0.5) * CELL ? 1 : 0, qz = (z0 + z1) / 2 >= (b.cz + 0.5) * CELL ? 2 : 0; G.push(b._st / 3, Math.min(hi * 0.6, mid * 2), qx + qz);
    }
    return r;
  }
  // same as StaticBatch.add, but edges are filed by cell
  add(geo, matrix, color, kind = 'plain', o = {}) {
    // a kit ramp is a box pulled into a wedge: it must not take the fast box path (that drew a unit cube at the origin).
    // Roofs are shown by their far copy; every other ramp is drawn here
    if (geo.userData && geo.userData.wedge) { if (kind !== 'roof') super.add(geo.toNonIndexed(), matrix, color, kind, Object.assign({}, o, { edges: false }, this.ink ? null : { outlineT: 0 })); return; }
    if (o.gable && Paint.on && FAC[kind] !== undefined) { this.gable(geo, matrix, color, kind, o.gable); return; }
    this.solid(solidInfo(geo), matrix, kind, o);
    if (geo.type === 'BoxGeometry') this.addBox(geo.parameters, matrix, color, kind, o);
    else if (Paint.on && geo.type === 'CylinderGeometry' && FAC[kind] !== undefined) this.round(geo, matrix, color, kind, o);
    else super.add(geo, matrix, color, kind, Object.assign({}, o, { edges: false }, this.ink ? null : { outlineT: 0 }));
    if (o.edges === false || !this.ink) return;
    let a;
    if (geo.type === 'BoxGeometry') {
      // a box's twelve edges, straight from its size (EdgesGeometry is slow when called thousands of times)
      const { width: w, height: h, depth: d } = geo.parameters, m = matrix ? matrix.elements : null;
      a = _boxEdges.length ? _boxEdges : (_boxEdges = new Float32Array(72));
      let k = 0;
      for (const [p, q] of BOX_EDGE_IDX) for (const c of [p, q]) {
        const x = (c & 1 ? 0.5 : -0.5) * w, y = (c & 2 ? 0.5 : -0.5) * h, z = (c & 4 ? 0.5 : -0.5) * d;
        if (m) { a[k++] = m[0] * x + m[4] * y + m[8] * z + m[12]; a[k++] = m[1] * x + m[5] * y + m[9] * z + m[13]; a[k++] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
        else { a[k++] = x; a[k++] = y; a[k++] = z; }
      }
    } else { const eg = new THREE.EdgesGeometry(geo, 30); if (matrix) eg.applyMatrix4(matrix); a = eg.attributes.position.array; }
    for (let i = 0; i < a.length; i += 6) {
      const key = Math.floor((a[i] + a[i + 3]) / 2 / CELL) + ',' + Math.floor((a[i + 2] + a[i + 5]) / 2 / CELL);
      const L = this.cellLines[key] || (this.cellLines[key] = []);
      for (let k = 0; k < 6; k++) L.push(a[i + k]);
    }
  }
  // the triangle of wall at the end of a roof: one small window in its middle. g: { alongX, out, w }
  gable(geo, matrix, color, kind, g) {
    const p = geo.attributes.position.array, e = matrix.elements, c = _bc1.set(color), b = this.bucket('house', e[12], e[14]), sg = g.out;
    const u0 = (FAC[kind] + 3) * 2048 + facadeSeed(e[12], e[14]) * 64 + 8.5, bw = kind === 'oldhouse' ? 2.9 : 2.5;
    for (let i = 0; i < p.length; i += 3) {
      b.pos.push(p[i] + e[12], p[i + 1] + e[13], p[i + 2] + e[14]); b.nor.push(g.alongX ? 0 : sg, 0, g.alongX ? sg : 0); b.col.push(c.r, c.g, c.b);
      b.uv.push(u0 + (g.alongX ? -p[i] : p[i + 2]) * sg / bw, 1.52 + (p[i + 1] - g.rise * 0.36) / 3);
    }
  }
  // a round tower: windows counted round it
  round(geo, matrix, color, kind, { roofColor } = {}) {
    const g = geo.toNonIndexed(), uv = g.attributes.uv.array, h = geo.parameters.height, rad = geo.parameters.radiusTop, m = Math.min(63, Math.round(2 * Math.PI * rad / BAY[kind])), fl = Math.max(1, Math.round(h / STOREY[kind])), c = _bc1.set(color), rc = _bc2.set(roofColor || color);
    if (matrix) g.applyMatrix4(matrix); const p = g.attributes.position.array, n = g.attributes.normal.array, f0 = FAC[kind] * 2048 + facadeSeed(matrix.elements[12], matrix.elements[14]) * 64;
    for (let i = 0, j = 0; i < p.length; i += 9, j += 6) {
      const side = Math.abs(n[i + 1]) < 0.5, b = this.bucket(side ? facBucket(kind) : 'roof', matrix.elements[12], matrix.elements[14]), q = side ? c : rc;
      for (let k = 0; k < 3; k++) { b.pos.push(p[i + k * 3], p[i + k * 3 + 1], p[i + k * 3 + 2]); b.nor.push(n[i + k * 3], n[i + k * 3 + 1], n[i + k * 3 + 2]); b.col.push(q.r, q.g, q.b);
        if (side) b.uv.push(f0 + (1 - uv[j + k * 2]) * m, uv[j + k * 2 + 1] * fl); else b.uv.push(p[i + k * 3] / 8, p[i + k * 3 + 2] / 8); }
    }
  }
  // boxes are most of the city: fill them straight from a unit box (same result as StaticBatch.add)
  addBox(par, matrix, color, kind, { outlineT = 0.12, uvScale = 8, roofColor = null, ground, style, seed } = {}) {
    if (!this.ink) outlineT = 0;
    const U1 = _unitBox || (_unitBox = prepShape(new THREE.BoxGeometry(1, 1, 1)));
    _bm.makeScale(par.width, par.height, par.depth); if (matrix) _bm.premultiply(matrix);
    const e = _bm.elements, P = U1.pos, N = U1.nor, nm = _nm3.getNormalMatrix(_bm).elements;
    const col = _bc1.set(color), rcol = _bc2.set(roofColor || color);
    const tp = _bp, tn = _bn;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < 108; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2];
      const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
      tp[i] = X; tp[i + 1] = Y; tp[i + 2] = Z;
      if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z;
      const a = N[i], b = N[i + 1], c = N[i + 2];
      let nx = nm[0] * a + nm[3] * b + nm[6] * c, ny = nm[1] * a + nm[4] * b + nm[7] * c, nz = nm[2] * a + nm[5] * b + nm[8] * c; const l = Math.hypot(nx, ny, nz) || 1;
      tn[i] = nx / l; tn[i + 1] = ny / l; tn[i + 2] = nz / l;
    }
    const fac = Paint.on && FAC[kind] !== undefined, bw = BAY[kind], gy = ground ?? y0, fh = fac && !METRIC.has(kind) ? (y1 - gy) / Math.max(1, Math.round((y1 - gy) / (STOREY[kind] || 3.05))) : 1, fb = fac ? facBucket(kind) : null;
    const f0 = fac ? (style ?? FAC[kind]) * 2048 + (seed ?? facadeSeed((x0 + x1) / 2, (z0 + z1) / 2)) * 64 : 0, LX = par.width, LZ = par.depth;
    for (let i = 0; i < 108; i += 9) {
      const ny = tn[i + 1], nx = tn[i], nz = tn[i + 2];
      let bn = kind;
      if (kind === 'building') bn = Math.abs(ny) > 0.5 ? 'roof' : 'wall';
      else if (this.split[kind]) bn = Math.abs(ny) > 0.5 ? this.split[kind][0] : this.split[kind][1];
      else if (kind === 'roofonly') bn = 'roof';
      if (fac) bn = Math.abs(ny) > 0.5 ? (METRIC.has(kind) ? 'plain' : 'roof') : fb;
      const b = this.bucket(bn, (tp[i] + tp[i + 3] + tp[i + 6]) / 3, (tp[i + 2] + tp[i + 5] + tp[i + 8]) / 3);
      const shade = ny < -0.5 ? 0.55 : 1, cc = bn === 'roof' && roofColor ? rcol : col;
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      for (let k = 0; k < 9; k += 3) {
        const j = i + k;
        b.pos.push(tp[j], tp[j + 1], tp[j + 2]); b.nor.push(tn[j], tn[j + 1], tn[j + 2]); b.col.push(cc.r * shade, cc.g * shade, cc.b * shade);
        let u, v;
        if (ay >= ax && ay >= az) { u = tp[j]; v = tp[j + 2]; }
        else if (ax >= az) { u = tp[j + 2] * Math.sign(nx || 1); v = tp[j + 1]; }
        else { u = -tp[j] * Math.sign(nz || 1); v = tp[j + 1]; }
        if (fac && ay < 0.5) { const lx = Math.abs(N[i]) > 0.5, L = lx ? LZ : LX, hs = fb === 'house', m = Math.max(1, Math.min(hs ? 31 : 63, Math.round((L - (hs ? 0.3 : 0)) / bw))), s = lx ? P[j + 2] * Math.sign(N[i]) + 0.5 : 0.5 - P[j] * Math.sign(N[i + 2]); b.uv.push(f0 + (hs && L > (lx ? LX : LZ) + 1 ? 32 : 0) + s * m, (tp[j + 1] - gy) / fh); }
        else b.uv.push(u / uvScale, v / uvScale);
      }
    }
    if (outlineT > 0) {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
      const sx = x1 - x0 > 1e-4 ? (x1 - x0 + 2 * outlineT) / (x1 - x0) : 1, sy = y1 - y0 > 1e-4 ? (y1 - y0 + 2 * outlineT) / (y1 - y0) : 1, sz = z1 - z0 > 1e-4 ? (z1 - z0 + 2 * outlineT) / (z1 - z0) : 1;
      for (let i = 0; i < 108; i += 9) {
        const b = this.bucket('outline', (tp[i] + tp[i + 3] + tp[i + 6]) / 3, (tp[i + 2] + tp[i + 5] + tp[i + 8]) / 3);
        for (let k = 0; k < 9; k += 3) b.pos.push(cx + (tp[i + k] - cx) * sx, cy + (tp[i + k + 1] - cy) * sy, cz + (tp[i + k + 2] - cz) * sz);
      }
    }
  }
  solid(info, m, kind, o) {
    if (!info || !this.solids || this.noSolid || NOSOLID_KIND.has(kind) || (o && (o.solid === false || o.collide === false))) return;
    this.solids.push(info); this.solidM.add(m ? m.elements : IDENT);
  }
  // a collider for something drawn another way (custom geometry): a box w × h × d centred at (cx, cy, cz), turned by yaw
  // (solid even where a riding surface runs over its top, as a platform's slab does)
  solidBox(cx, cy, cz, w, h, d, yaw = 0, soft = false) {      // (soft: an ordinary part, may sit under a riding surface)
    this.solid(soft ? UNIT_SOLID : UNIT_SOLID_FORCE, new THREE.Matrix4().compose(V3(cx, cy, cz), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), yaw), V3(w, h, d)), 'plain');
  }
  // fast path for shapes used thousands of times (trees): no cloning, no edges
  addShape(sh, m, color, kind, outlineT = 0, o) {
    if (!this.ink) outlineT = 0;
    this.solid(sh.solid, m, kind, o);
    if (sh.tree) { Trees.add(sh.tree, m, color); return; }
    if (!sh.pos.length) return;      // (a collider and nothing to see)
    const e = m.elements, P = sh.pos, Nn = sh.nor, n = P.length / 3;
    const nm = _nm3.getNormalMatrix(m).elements, c = _sc.set(color);
    const tp = _tp.length >= P.length ? _tp : (_tp = new Float32Array(P.length)), tn = _tn.length >= P.length ? _tn : (_tn = new Float32Array(P.length));
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
      tp[i * 3] = X; tp[i * 3 + 1] = Y; tp[i * 3 + 2] = Z;
      if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z;
      const a = Nn[i * 3], b = Nn[i * 3 + 1], cc = Nn[i * 3 + 2];
      let nx = nm[0] * a + nm[3] * b + nm[6] * cc, ny = nm[1] * a + nm[4] * b + nm[7] * cc, nz = nm[2] * a + nm[5] * b + nm[8] * cc; const l = Math.hypot(nx, ny, nz) || 1;
      tn[i * 3] = nx / l; tn[i * 3 + 1] = ny / l; tn[i * 3 + 2] = nz / l;
    }
    const small = x1 - x0 < 24 && z1 - z0 < 24, b0 = small ? this.bucket(kind, (x0 + x1) / 2, (z0 + z1) / 2) : null;
    for (let i = 0; i < n * 3; i += 9) {
      const b = b0 || this.bucket(kind, (tp[i] + tp[i + 3] + tp[i + 6]) / 3, (tp[i + 2] + tp[i + 5] + tp[i + 8]) / 3);
      const shade = (tn[i + 1] + tn[i + 4] + tn[i + 7]) / 3 < -0.5 ? 0.55 : 1;
      for (let k = 0; k < 9; k += 3) { b.pos.push(tp[i + k], tp[i + k + 1], tp[i + k + 2]); b.nor.push(tn[i + k], tn[i + k + 1], tn[i + k + 2]); b.col.push(c.r * shade, c.g * shade, c.b * shade); b.uv.push(tp[i + k] / 8, tp[i + k + 2] / 8); }
    }
    if (outlineT > 0) {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
      const sx = (x1 - x0 + 2 * outlineT) / Math.max(1e-4, x1 - x0), sy = (y1 - y0 + 2 * outlineT) / Math.max(1e-4, y1 - y0), sz = (z1 - z0 + 2 * outlineT) / Math.max(1e-4, z1 - z0);
      const o0 = small ? this.bucket('outline', (x0 + x1) / 2, (z0 + z1) / 2) : null;
      for (let i = 0; i < n * 3; i += 9) {
        const b = o0 || this.bucket('outline', (tp[i] + tp[i + 3] + tp[i + 6]) / 3, (tp[i + 2] + tp[i + 5] + tp[i + 8]) / 3);
        for (let k = 0; k < 9; k += 3) b.pos.push(cx + (tp[i + k] - cx) * sx, cy + (tp[i + k + 1] - cy) * sy, cz + (tp[i + k + 2] - cz) * sz);
      }
    }
  }
  // → Map "cx,cz" → Group
  buildCells(materials) {
    const cells = new Map();
    const cellOf = (key) => { let g = cells.get(key); if (!g) { g = new THREE.Group(); const [cx, cz] = key.split(',').map(Number); g.userData = { cx: (cx + 0.5) * CELL, cz: (cz + 0.5) * CELL }; cells.set(key, g); } return g; };
    for (const key in this.buckets) {
      const b = this.buckets[key], fine = b.name.endsWith('~'), name = fine ? b.name.slice(0, -1) : b.name;
      if (!b.pos.length) continue;
      const ck = key.split('|')[1];
      if (name === 'outline') { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.pos.done(), 3)); this.buckets[key] = null; cellOf(ck).add(new THREE.Mesh(g, G.outlineMat)); continue; }
      const parts = (Paint.on && b.rng && bySize(b)) || [{ q: -1, from: 0, to: b.pos.length / 3, lod: null }]; if (Paint.on) Leaves.pave(name, b.pos.a, b.nor.a, b.pos.length);
      const cell = cellOf(ck); this.buckets[key] = null;
      for (const w of parts) {
        const mesh = new THREE.Mesh(shared(b.pos.a, b.nor.a, b.col.a, b.uv.a, w.from, w.to), materials[name] || materials.plain), u = mesh.userData; if (w.lod && w.lod.length > 1) u.lod = w.lod;
        // (the middle and half width of the ground it stands on, for how far off it is)
        u.x = cell.userData.cx + (w.q < 0 ? 0 : (w.q & 1) - 0.5) * CELL / 2; u.z = cell.userData.cz + (w.q < 0 ? 0 : (w.q >> 1) - 0.5) * CELL / 2; u.h = w.q < 0 ? CELL / 2 : CELL / 4;
        if (name === 'water' || name === 'glow' || name === 'lamp' || name === 'pane' || name === 'pool') mesh.renderOrder = 3;
        cell.add(mesh); if (fine) u.fine = true;
      }
    }
    for (const key in this.cellLines) {
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(this.cellLines[key], 3));
      cellOf(key).add(new THREE.LineSegments(lg, G.lineMat));
    }
    // the plain JS arrays the geometry was gathered in are twice the size of the meshes made from them: let them go
    this.buckets = {}; this.cellLines = {}; this._lb = null; this._ln = null;
    for (const g of cells.values()) g.traverse(o => { if (o.geometry) freeOnUpload(o.geometry); });
    return cells;
  }
}

if (Paint.on) for (const k of ['add', 'addBox', 'addShape', 'gable', 'round']) { const f = CellBatch.prototype[k]; CellBatch.prototype[k] = function (...a) { return this.sized(f, a); }; }

// once a static mesh is on the GPU its arrays are only a second copy in memory (and phones run out of it): drop them.
// The bounds are worked out first, for culling. Nothing raycasts against city meshes.
function freeOnUpload(g) {
  if (window.KEEPGEO) return;      // (tools/ground.py looks through them)
  if (!g.boundingSphere) g.computeBoundingSphere();
  if (!g.boundingBox) g.computeBoundingBox();
  for (const k in g.attributes) (g.attributes[k].data || g.attributes[k]).onUpload(function () { this.array = new this.array.constructor(0); });
  if (g.index) g.index.onUpload(function () { this.array = new this.array.constructor(0); });
}
// far skyline: plain coloured boxes and blobs merged into a few tiles, no outlines, no textures
const _nm3 = new THREE.Matrix3(), _sc = new THREE.Color(); let _tp = new Float32Array(0), _tn = new Float32Array(0);
function prepShape(geo, round) { const g = geo.index ? geo.toNonIndexed() : geo; if (!g.attributes.normal) g.computeVertexNormals(); return { pos: g.attributes.position.array, nor: g.attributes.normal.array, solid: solidInfo(geo, round) }; }
const FAR_TILE = 280;      // (small enough that the camera and the sun's shadow map skip most of them)
class FarBatch {
  constructor() { this.tiles = {}; }
  // (a tree's far copy is the near one, shape for shape, so it goes on the near cells' own grid: updateCells shows one or
  // the other, never both. Drawn over each other they made the forest a quarter dearer)
  pairTile(x, z) { const c = Math.floor(x / CELL) + ',' + Math.floor(z / CELL), k = c + ',pair'; return this.tiles[k] || (this.tiles[k] = { pos: new GrowF(), nor: new GrowB(true), col: new GrowB(false), uv: null, cell: c }); }
  tile(x, z, leaf, fac) { const k = Math.floor(x / FAR_TILE) + ',' + Math.floor(z / FAR_TILE) + (leaf ? ',leaf' : fac ? ',' + fac : ''); return this.tiles[k] || (this.tiles[k] = { pos: new GrowF(), nor: new GrowB(true), col: new GrowB(false), uv: fac ? new GrowF(192) : null, leaf, fac }); }
  // the painted look: a building's far copy has the near one's windows (same count, same house number), so nothing changes
  // when the detail round you begins or ends, and the skyline lights up at night
  facade(geo, matrix, color, { fac, ground, style, seed, y0, y1 }) {
    const g = geo.toNonIndexed(), L = g.attributes.position.array.slice(), LN = g.attributes.normal.array.slice(), UV = g.attributes.uv.array, par = geo.parameters, e = matrix.elements, cyl = geo.type === 'CylinderGeometry';
    g.applyMatrix4(matrix); const p = g.attributes.position.array, n = g.attributes.normal.array, c = new THREE.Color(color), ins = par.ins || 0, W = (par.width || 0) + 2 * ins, D = (par.depth || 0) + 2 * ins;
    y0 = y0 ?? e[13] - par.height / 2; y1 = y1 ?? e[13] + par.height / 2;
    const gy = ground ?? y0, fl = Math.max(1, Math.round((y1 - gy) / (STOREY[fac] || 3.05))), fh = (y1 - gy) / fl, bw = BAY[fac], hs = facBucket(fac) === 'house', f0 = (style ?? FAC[fac]) * 2048 + (seed ?? facadeSeed(e[12], e[14])) * 64, F = this.tile(e[12], e[14], false, facBucket(fac)), T = this.tile(e[12], e[14]);
    const round = cyl ? Math.min(63, Math.round(2 * Math.PI * par.radiusTop / bw)) : 0;
    for (let i = 0; i < p.length; i += 9) {
      const side = Math.abs(LN[i + 1]) < 0.5, Q = side ? F : T, lx = Math.abs(LN[i]) > 0.5, len = lx ? D : W, m = cyl ? round : Math.max(1, Math.min(hs ? 31 : 63, Math.round((len - (hs ? 0.3 : 0)) / bw))), sg = LN[i + 1] < -0.5 ? 0.6 : 1;
      for (let k = 0; k < 3; k++) {
        const j = i + k * 3, uj = (i / 3 + k) * 2;
        Q.pos.push(p[j], p[j + 1], p[j + 2]); Q.nor.push(n[j], n[j + 1], n[j + 2]); Q.col.push(c.r * sg, c.g * sg, c.b * sg);
        if (side) { const s = cyl ? 1 - UV[uj] : lx ? L[j + 2] / D * Math.sign(LN[i]) + 0.5 : 0.5 - L[j] / W * Math.sign(LN[i + 2]); Q.uv.push(f0 + (hs && len > (lx ? W : D) + 1 ? 32 : 0) + s * m, (p[j + 1] - gy) / fh); }
      }
    }
  }
  add(geo, matrix, color, o) {
    if (o && Paint.on && FAC[o.fac] !== undefined && (geo.type === 'BoxGeometry' || geo.type === 'CylinderGeometry')) { this.facade(geo, matrix, color, o); return; }
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    g.computeVertexNormals();
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = new THREE.Color(color);
    g.computeBoundingBox(); const ctr = g.boundingBox.getCenter(V3());
    const T = this.tile(ctr.x, ctr.z, false, o && Paint.on && o.mat);
    for (let i = 0; i < p.length; i += 3) { T.pos.push(p[i], p[i + 1], p[i + 2]); T.nor.push(n[i], n[i + 1], n[i + 2]); const sh = n[i + 1] < -0.5 ? 0.6 : 1; T.col.push(c.r * sh, c.g * sh, c.b * sh);
      if (T.uv) { const ax = Math.abs(n[i]), ay = Math.abs(n[i + 1]), az = Math.abs(n[i + 2]), u = ay >= ax && ay >= az ? p[i] : ax >= az ? p[i + 2] * Math.sign(n[i] || 1) : -p[i] * Math.sign(n[i + 2] || 1), v = ay >= ax && ay >= az ? p[i + 2] : p[i + 1]; T.uv.push(u / 8, v / 8); } }      // (as in StaticBatch.add)
  }
  addShape(sh, m, color, pair) {
    if (sh.tree) { Trees.add(sh.tree, m, color); return; }
    const e = m.elements, P = sh.pos, Nn = sh.nor, nm = _nm3.getNormalMatrix(m).elements, c = _sc.set(color);
    const T = pair === true ? this.pairTile(e[12], e[14]) : this.tile(e[12], e[14]);
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], a = Nn[i], b = Nn[i + 1], cc = Nn[i + 2];
      T.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      let nx = nm[0] * a + nm[3] * b + nm[6] * cc, ny = nm[1] * a + nm[4] * b + nm[7] * cc, nz = nm[2] * a + nm[5] * b + nm[8] * cc; const l = Math.hypot(nx, ny, nz) || 1;
      T.nor.push(nx / l, ny / l, nz / l); const sh2 = ny / l < -0.5 ? 0.6 : 1; T.col.push(c.r * sh2, c.g * sh2, c.b * sh2);
    }
  }
  box(x0, y0, z0, x1, y1, z1, color, inset = 0.35, o = null) {
    if (o) { o = Object.assign({ y0, y1 }, o); if (inset === null) inset = 0.35; }
    const geo = new THREE.BoxGeometry(Math.max(0.1, x1 - x0 - 2 * inset), Math.max(0.1, y1 - y0 - inset), Math.max(0.1, z1 - z0 - 2 * inset));
    if (o) geo.parameters.ins = inset;
    this.add(geo, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1 - inset) / 2, (z0 + z1) / 2), color, o);
  }
  // an open frame: its floors and corner posts (a solid box in its place filled the real one in, however near you were)
  frame(x0, z0, x1, z1, y, lvl, n, th, color) {
    for (let k = 1; k <= n; k++) this.box(x0, y + k * lvl - th, z0, x1, y + k * lvl, z1, color, 0.06);
    for (const x of [x0 + 0.6, x1 - 0.6]) for (const z of [z0 + 0.6, z1 - 0.6]) this.box(x - 0.4, y - 1, z - 0.4, x + 0.4, y + n * lvl - th, z + 0.4, color, 0.08);
  }
  build(mat) {
    const group = new THREE.Group();
    for (const k in this.tiles) {
      const T = this.tiles[k]; if (!T.pos.length) continue;
      const g = shared(T.pos.a, T.nor.a, T.col.a, T.uv && T.uv.a, 0, T.pos.length / 3); this.tiles[k] = null;
      group.add(new THREE.Mesh(g, T.fac ? G.cityMats[T.fac] : mat)); if (T.cell) group.children[group.children.length - 1].userData.cell = T.cell; if (T.fac) group.children[group.children.length - 1].renderOrder = 1;      // (after the near walls that hide them: then they cost nothing)
      freeOnUpload(g);
    }
    this.tiles = {};
    return group;
  }
}

// ---------- materials ----------
// one set for the whole city; the day/night cycle drives the window glow and the lamps
function cityMaterials() {
  if (G.cityMats) return G.cityMats;
  const base = worldMaterials(false);
  const M = Object.assign({}, base);
  const winTex = nightWindowTex(), glowTex = nightGlowTex();
  // daytime: pale walls, windows that read as glass (blue-grey with a sky glint), floor lines
  const dayTex = canvasTex(1024, 1024, (x, w, h) => {
    const r = U.rng(23);
    x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h);
    NIGHT_WIN.forEach((c, i) => {
      const [X, Y, W2, H2] = nightWinRect(c, i % 16, Math.floor(i / 16));
      x.fillStyle = '#5d6f86'; x.fillRect(X - 2, Y - 2, W2 + 4, H2 + 4);
      const g = x.createLinearGradient(X, Y, X + W2, Y + H2); g.addColorStop(0, '#9fb8cf'); g.addColorStop(0.55, '#7d93ab'); g.addColorStop(1, '#6a7f96');
      x.fillStyle = g; x.fillRect(X, Y, W2, H2);
      x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(X, Y + H2); x.lineTo(X + W2 * 0.35, Y); x.lineTo(X + W2 * 0.5, Y); x.lineTo(X + W2 * 0.15, Y + H2); x.fill();
      x.fillStyle = '#4c5a6c'; if (c.style !== 'wide') x.fillRect(X + W2 / 2 - 1.5, Y, 3, H2);
      if (c.blind) { x.fillStyle = 'rgba(240,236,226,.85)'; x.fillRect(X, Y, W2, H2 * c.blind * 0.8); }
    });
    for (let f = 0; f < 16; f++) { x.fillStyle = 'rgba(80,70,60,.18)'; x.fillRect(0, f * 64 + 54, w, 6); }
  }, { repeat: true }).tex; dayTex.repeat.set(0.25, 0.25);
  M.wall = new THREE.MeshToonMaterial({ vertexColors: true, map: dayTex, emissiveMap: glowTex, emissive: 0xffffff, emissiveIntensity: 0, gradientMap: G.grad, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  M.wallDay = dayTex; M.wallNight = winTex;
  // towers: continuous glass bands between thin spandrels, mullions every couple of metres
  const towerTex = canvasTex(256, 256, (x, w, h) => {
    for (let f = 0; f < 4; f++) {
      const y = f * 64; x.fillStyle = '#eef0ee'; x.fillRect(0, y, w, 16);
      const g = x.createLinearGradient(0, y + 16, 0, y + 64); g.addColorStop(0, '#a8c4d8'); g.addColorStop(1, '#6f8ea8'); x.fillStyle = g; x.fillRect(0, y + 16, w, 48);
      x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, y + 18, w, 6);
      x.fillStyle = '#5f7488'; for (let c = 0; c < 8; c++) x.fillRect(c * 32, y + 16, 2, 48);
    }
  }, { repeat: true }).tex; towerTex.repeat.set(1, 1);
  const towerGlow = canvasTex(256, 256, (x, w, h) => { const r = U.rng(61); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let f = 0; f < 4; f++) for (let c = 0; c < 8; c++) if (r() < 0.45) { x.fillStyle = r() < 0.7 ? '#ffe6b0' : '#d8f0ff'; x.fillRect(c * 32 + 2, f * 64 + 18, 30, 44); } }, { repeat: true }).tex;
  M.tower = new THREE.MeshToonMaterial({ vertexColors: true, map: towerTex, emissiveMap: towerGlow, emissive: 0xffffff, emissiveIntensity: 0, gradientMap: G.grad, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  // concrete grid: deep square windows in a frame (tinted by the vertex colour)
  const gridTex = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, w, h);
    for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) {
      const X = c * 64 + 10, Y = f * 64 + 12, W2 = 44, H2 = 40;
      x.fillStyle = '#c9c4b8'; x.fillRect(X - 4, Y - 4, W2 + 8, H2 + 8);
      const g = x.createLinearGradient(X, Y, X + W2, Y + H2); g.addColorStop(0, '#8aa4bc'); g.addColorStop(1, '#4f647a'); x.fillStyle = g; x.fillRect(X, Y, W2, H2);
      x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.moveTo(X, Y + H2); x.lineTo(X + 14, Y); x.lineTo(X + 22, Y); x.lineTo(X + 8, Y + H2); x.fill();
      x.fillStyle = '#3f4a58'; x.fillRect(X, Y + H2 - 5, W2, 5);
    }
  }, { repeat: true }).tex;
  const gridGlow = canvasTex(256, 256, (x, w, h) => { const r = U.rng(71); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) if (r() < 0.5) { x.fillStyle = r() < 0.6 ? '#ffe0a0' : '#e0f0ff'; x.fillRect(c * 64 + 10, f * 64 + 12, 44, 35); } }, { repeat: true }).tex;
  M.grid = new THREE.MeshToonMaterial({ vertexColors: true, map: gridTex, emissiveMap: gridGlow, emissive: 0xffffff, emissiveIntensity: 0, gradientMap: G.grad, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  // art deco: tall piers with narrow windows between them, a spandrel at each floor
  const decoTex = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#f4efe4'; x.fillRect(0, 0, w, h);
    for (let c = 0; c < 8; c++) {
      const X = c * 32 + 9, W2 = 14;
      const g = x.createLinearGradient(X, 0, X + W2, 0); g.addColorStop(0, '#6f8296'); g.addColorStop(1, '#9cb0c2'); x.fillStyle = g; x.fillRect(X, 0, W2, h);
      x.fillStyle = '#d8cdb8'; for (let f = 0; f < 4; f++) x.fillRect(X - 1, f * 64 + 50, W2 + 2, 14);
    }
    x.fillStyle = 'rgba(90,70,40,.18)'; for (let c = 0; c < 8; c++) x.fillRect(c * 32, 0, 3, h);
  }, { repeat: true }).tex;
  const decoGlow = canvasTex(256, 256, (x, w, h) => { const r = U.rng(73); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let c = 0; c < 8; c++) for (let f = 0; f < 4; f++) if (r() < 0.45) { x.fillStyle = '#ffd890'; x.fillRect(c * 32 + 9, f * 64, 14, 50); } }, { repeat: true }).tex;
  M.deco = new THREE.MeshToonMaterial({ vertexColors: true, map: decoTex, emissiveMap: decoGlow, emissive: 0xffffff, emissiveIntensity: 0, gradientMap: G.grad, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  // older houses: plaster, small windows with shutters, a lit one here and there at night
  const HW = []; { const r = U.rng(41); for (let i = 0; i < 64; i++) HW.push({ lit: r() < 0.45, col: r() < 0.5 ? '#ffd88a' : '#ffe8c0', sh: ['#3f6a5a', '#7a4a3a', '#4a5a7a', '#6a6a52'][Math.floor(r() * 4)], box: r() < 0.3, open: r() < 0.3 }); }
  const hwRect = (i) => { const c = i % 8, f = Math.floor(i / 8); return [c * 64 + 20, f * 64 + 14, 24, 32]; };
  const houseTex = canvasTex(512, 512, (x, w, h) => {
    const r = U.rng(43); x.fillStyle = '#f6efe2'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(120,100,80,${r() * 0.06})`; x.fillRect(r() * w, r() * h, 2 + r() * 10, 1 + r() * 4); }
    HW.forEach((c, i) => {
      const [X, Y, W2, H2] = hwRect(i);
      x.fillStyle = '#e6dcc8'; x.fillRect(X - 4, Y - 4, W2 + 8, H2 + 8);
      x.fillStyle = '#3e4a58'; x.fillRect(X, Y, W2, H2);
      x.fillStyle = 'rgba(200,220,235,.35)'; x.fillRect(X + 2, Y + 2, W2 / 2 - 3, H2 - 4);
      x.fillStyle = '#e6dcc8'; x.fillRect(X + W2 / 2 - 1, Y, 2, H2); x.fillRect(X, Y + H2 / 2 - 1, W2, 2);
      x.fillStyle = c.sh; if (!c.open) { x.fillRect(X - 10, Y, 9, H2); x.fillRect(X + W2 + 1, Y, 9, H2); } else x.fillRect(X - 10, Y, 9, H2);
      if (c.box) { x.fillStyle = '#7a5a3a'; x.fillRect(X - 2, Y + H2 + 2, W2 + 4, 5); x.fillStyle = ['#e85a6a', '#f2c23a', '#ffffff'][i % 3]; for (let k = 0; k < 5; k++) x.fillRect(X + k * 5, Y + H2 - 2, 4, 4); }
    });
  }, { repeat: true }).tex;
  const houseGlow = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); HW.forEach((c, i) => { if (!c.lit) return; const [X, Y, W2, H2] = hwRect(i); x.fillStyle = c.col; x.fillRect(X, Y, W2, H2); x.fillStyle = '#000'; x.fillRect(X + W2 / 2 - 1, Y, 2, H2); x.fillRect(X, Y + H2 / 2 - 1, W2, 2); }); }, { repeat: true }).tex;
  houseTex.repeat.set(0.5, 0.5); houseGlow.repeat.set(0.5, 0.5);
  M.house = new THREE.MeshToonMaterial({ vertexColors: true, map: houseTex, emissiveMap: houseGlow, emissive: 0xffffff, emissiveIntensity: 0, gradientMap: G.grad, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  // the old town's houses: storeys of 3 m, small shuttered windows 3 m apart (12 m of wall per tile)
  const OW_ = []; { const r = U.rng(47); for (let i = 0; i < 16; i++) OW_.push({ lit: r() < 0.5, col: r() < 0.5 ? '#ffd88a' : '#ffe8c0', sh: ['#3f6a5a', '#7a4a3a', '#4a5a7a', '#6a6a52', '#8a3a2a'][Math.floor(r() * 5)], box: r() < 0.3, skip: r() < 0.12 }); }
  const owRect = (i) => { const c = i % 4, f = Math.floor(i / 4); return [c * 96 + 36, f * 96 + 30, 24, 38]; };
  const oldTex = canvasTex(384, 384, (x, w, h) => {
    const r = U.rng(49); x.fillStyle = '#f4ecdd'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(120,95,70,${r() * 0.07})`; x.fillRect(r() * w, r() * h, 2 + r() * 12, 1 + r() * 5); }
    for (let f = 0; f < 4; f++) { x.fillStyle = 'rgba(90,70,50,.12)'; x.fillRect(0, f * 96 + 90, w, 3); }
    OW_.forEach((c, i) => {
      if (c.skip) return;
      const [X, Y, W2, H2] = owRect(i);
      x.fillStyle = '#e2d6c0'; x.fillRect(X - 3, Y - 3, W2 + 6, H2 + 7);
      x.fillStyle = '#3a4452'; x.fillRect(X, Y, W2, H2);
      x.fillStyle = 'rgba(200,220,235,.3)'; x.fillRect(X + 2, Y + 2, W2 / 2 - 3, H2 - 4);
      x.fillStyle = '#e2d6c0'; x.fillRect(X + W2 / 2 - 1, Y, 2, H2);
      x.fillStyle = c.sh; x.fillRect(X - 11, Y, 9, H2); x.fillRect(X + W2 + 2, Y, 9, H2);
      if (c.box) { x.fillStyle = '#7a5a3a'; x.fillRect(X - 2, Y + H2 + 3, W2 + 4, 5); x.fillStyle = ['#e85a6a', '#f2c23a', '#ffffff'][i % 3]; for (let k = 0; k < 5; k++) x.fillRect(X + k * 5, Y + H2, 3, 3); }
    });
  }, { repeat: true }).tex;
  const oldGlow = canvasTex(384, 384, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); OW_.forEach((c, i) => { if (!c.lit || c.skip) return; const [X, Y, W2, H2] = owRect(i); x.fillStyle = c.col; x.fillRect(X, Y, W2, H2); }); }, { repeat: true }).tex;
  oldTex.repeat.set(8 / 12, 8 / 12); oldGlow.repeat.set(8 / 12, 8 / 12);
  M.oldhouse = M.house.clone(); M.oldhouse.map = oldTex; M.oldhouse.emissiveMap = oldGlow;
  if (Paint.on) for (const k of ['hedge', 'tile', 'concrete', 'cut', 'rock', 'wild', 'bark', 'wire']) M[k] = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad });
  if (Paint.on) M.office = new THREE.MeshToonMaterial({ vertexColors: true, map: houseTex, gradientMap: G.grad, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  M.rock = M.rock || new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad }); M.cut = M.cut || new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad });
  M.cave = Quarry.rockMat();      // underground: its light is in its colours (quarry.js)
  M.cavern = Cavern.rockMat();
  M.lamp = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff });       // street lamps: colour scaled by the night amount
  // a pane of glass: by day dark, with the sky in it and a hint of the room; after dark the room's own light (the vertex colour)
  M.pane = M.lamp;
  if (Paint.on) { M.pane = new THREE.MeshBasicMaterial({ vertexColors: true }); M.pane.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, Paint.X); sh.uniforms.uPaneN = Paint.X.uNight;
    sh.vertexShader = 'varying vec3 vPw, vPn;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vPw = (modelMatrix*vec4(transformed,1.)).xyz; vPn = mat3(modelMatrix)*normal;');
    sh.fragmentShader = '#define KIND 0\nvarying vec3 vPw, vPn; uniform float uPaneN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
      { vec3 n = normalize(vPn), v = normalize(vPw-cameraPosition); float f = pow(1.-abs(dot(v,n)),3.), u = dot(vPw.xz,vec2(-n.z,n.x)), gl = step(abs(fract((u*.75+vPw.y*.5)*.17)-.5),.085)+.6*step(abs(fract((u*.75+vPw.y*.5)*.17+.17)-.5),.03);
        vec3 r = reflect(v,n), sky = mix(vec3(.55,.68,.76), vec3(.30,.50,.70), smoothstep(-.05,.7,r.y)), day = mix(vec3(.085,.125,.165)+vColor*vec3(.13,.11,.09), sky, clamp(.17+.60*f+.12*gl,0.,.85));
        diffuseColor.rgb = mix(day, vColor*vec3(1.22,1.06,.86), smoothstep(.12,.6,uPaneN)); }`); }; }
  const noise = canvasTex(256, 256, (x, w, h) => {
    const r = U.rng(5); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(40,60,30,${r() * 0.08})`; x.beginPath(); x.ellipse(r() * w, r() * h, 2 + r() * 9, 1 + r() * 5, r() * 3, 0, 7); x.fill(); }
  }, { repeat: true }).tex;
  M.ground = new THREE.MeshToonMaterial({ vertexColors: true, map: noise, gradientMap: G.grad });
  M.far = new THREE.MeshLambertMaterial({ vertexColors: true });
  // pools of lamplight on the ground (only visible at night)
  M.pool = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  // (the bare ground gives way to whatever is laid on it, however flat you look: paving 5 cm up, itself set back a little, turned to grass 30 m off)
  Object.assign(M.ground, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
  M.hills = M.ground.clone();      // (the same toon shading and grain as the city's ground: a Lambert hill showed a seam at the map's edge)
  // things lying on the ground are pulled towards the camera so they never flicker into the terrain
  const decal = (map, f = -2) => new THREE.MeshToonMaterial({ vertexColors: true, map, gradientMap: G.grad, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f * 2 });
  // cobbles: small rounded stones of a few greys and ochres, dark joints (8 m of ground per tile)
  const cobble = canvasTex(512, 512, (x, w, h) => {
    const r = U.rng(97); x.fillStyle = '#8a8276'; x.fillRect(0, 0, w, h);
    for (let row = 0; row < 40; row++) for (let c = 0; c < 40; c++) {
      const cx = (c + (row % 2) * 0.5 + (r() - 0.5) * 0.25) * w / 40, cy = (row + (r() - 0.5) * 0.2) * h / 40, rx = w / 40 * (0.44 + r() * 0.08), ry = h / 40 * (0.42 + r() * 0.08);
      const t = 168 + r() * 34, warm = r() * 14; x.fillStyle = `rgb(${t + warm},${t + warm * 0.6},${t - 8})`;
      const rot = r() * 0.8, sq = 0.7 + r() * 0.25;      // squarish setts, not coins
      for (const [ox, oy] of [[0, 0], [w, 0], [0, h], [-w, 0], [0, -h]]) { x.beginPath(); x.roundRect ? x.roundRect(cx + ox - rx, cy + oy - ry, rx * 2, ry * 2 * sq + ry * (1 - sq), rx * 0.6) : x.ellipse(cx + ox, cy + oy, rx, ry, rot, 0, 7); x.fill(); }
    }
  }, { repeat: true }).tex;
  M.cobble = decal(cobble, -2); M.mosaic = decal(cobble, -2);
  M.road = decal(base.asphalt.map, -3); M.walk = decal(base.paving.map, -2); M.gravel = decal(base.sand.map, -2); M.tiles = decal(base.tile.map, -2);
  M.paint = new THREE[Paint.on ? 'MeshToonMaterial' : 'MeshBasicMaterial']({ vertexColors: true, ...(Paint.on ? { gradientMap: G.grad } : {}), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  M.flat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad });
  if (Paint.on) Paint.materials(M);
  G.cityMats = M;
  return M;
}

// one mesh from many parts ([geometry, matrix|null, colour]) — vehicles are a single draw (plus an outline)
function mergeParts(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [geo, m, colr] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position.array, n = g.attributes.normal.array; c.set(colr);
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
function solid(parts, outline = 0.06) {
  const g = mergeParts(parts);
  const mat = G.solidMat || (G.solidMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad }));
  const m = new THREE.Mesh(g, mat);
  if (outline) {
    g.computeBoundingBox(); const bb = g.boundingBox, size = bb.getSize(V3()), ctr = bb.getCenter(V3());
    const o = new THREE.Mesh(g, G.outlineMat); const sc = V3((size.x + 2 * outline) / size.x, (size.y + 2 * outline) / size.y, (size.z + 2 * outline) / size.z);
    o.scale.copy(sc); o.position.set(ctr.x * (1 - sc.x), ctr.y * (1 - sc.y), ctr.z * (1 - sc.z)); m.add(o);
  }
  return m;
}
const T4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
