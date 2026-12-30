// ============================================================
//  TREES — one shape per kind of tree, drawn thousands of times (the painted look only).
//  A crown is a shell of overlapping puffs of leaves on a trunk with a few limbs. Far off it is the same shell with fewer
//  corners, so a tree never changes as you come up to it. The leaves themselves, their colours through the year and the
//  light on them are painted in the shader (KIND 7, and 16 for firs, in paint.js).
//  districts.js and terrain.js plant them; every frame the ones in view are handed to the graphics card.
// ============================================================
const Trees = (() => {
  const rnd = U.rng(4711), list = [];      // list: { kind, m: 16 numbers, r, c: colour }
  // a sphere of triangles with shared corners (n: how often each side of the icosahedron is split)
  function ball(n) {
    const g = new THREE.IcosahedronGeometry(1, n), p = g.attributes.position.array, ids = new Map(), P = [], I = [];
    for (let i = 0; i < p.length; i += 3) { const k = p[i].toFixed(4) + ',' + p[i + 1].toFixed(4) + ',' + p[i + 2].toFixed(4); let j = ids.get(k); if (j === undefined) { ids.set(k, j = P.length / 3); const l = Math.hypot(p[i], p[i + 1], p[i + 2]); P.push(p[i] / l, p[i + 1] / l, p[i + 2] / l); } I.push(j); }
    return { P, I };
  }
  const geo = (pos, nor, ao, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (ao) g.setAttribute('aAO', new THREE.Float32BufferAttribute(ao, 1)); g.setIndex(idx); return g; };
  // the shell round a heap of puffs [x, y, z, radius], seen from the middle of the crown; ao: 0 in the clefts and underneath
  function shell(puffs, n, cy = 0.5) {
    const B = ball(n), pos = [], nor = [], ao = [];
    for (let i = 0; i < B.P.length; i += 3) {
      const x = B.P[i], y = B.P[i + 1], z = B.P[i + 2]; let a = -1, b = -1, A = null, C = null;
      for (const p of puffs) { const py = p[1] - cy, t = x * p[0] + y * py + z * p[2], q = p[3] * p[3] - (p[0] * p[0] + py * py + p[2] * p[2] - t * t); if (q <= 0) continue; const s = t + Math.sqrt(q); if (s > a) { b = a; C = A; a = s; A = p; } else if (s > b) { b = s; C = p; } }
      const X = x * a, Y = y * a + cy, Z = z * a, k = C ? Math.max(0, 0.5 - (a - b) * 4) : 0;      // (near a cleft the two puffs share the normal)
      let nx = 0, ny = 0, nz = 0; for (const [p, w] of [[A, 1 - k], [C, k]]) if (p && w) { nx += (X - p[0]) / p[3] * w; ny += (Y - p[1]) / p[3] * w; nz += (Z - p[2]) / p[3] * w; }
      nx = nx * 0.8 + x * 0.35; ny = ny * 0.8 + y * 0.35; nz = nz * 0.8 + z * 0.35; const l = Math.hypot(nx, ny, nz) || 1;
      pos.push(X, Y, Z); nor.push(nx / l, ny / l, nz / l); ao.push((C ? 0.25 + 0.75 * U.smooth(U.clamp((a - b) / 0.20, 0, 1)) : 1) * (0.35 + 0.65 * U.smooth(U.clamp((y + 0.75) / 1.0, 0, 1))));
    }
    return geo(pos, nor, ao, B.I);
  }
  const ring = (n, rad, y, r0, r1, a0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 6.283 + (rnd() - 0.5) * 0.5, d = rad * (0.88 + rnd() * 0.24); return [Math.cos(a) * d, y + (rnd() - 0.5) * 0.16, Math.sin(a) * d, r0 + rnd() * (r1 - r0)]; });
  const PUFFS = {
    oak: [[0, 0.5, 0, 0.72], ...ring(6, 0.66, 0.34, 0.42, 0.54, 0.3), ...ring(4, 0.50, 0.86, 0.38, 0.48, 0.9), [0.08, 1.10, -0.05, 0.40]],
    round: [[0, 0.5, 0, 0.74], ...ring(5, 0.56, 0.24, 0.40, 0.48, 0), ...ring(5, 0.52, 0.66, 0.40, 0.48, 0.6), ...ring(3, 0.30, 1.02, 0.36, 0.42, 1.2)],
    // (the forest's own: forest.js. Slender birches, high beeches, weeping willows, the flat clumps of an old pine)
    birch: [[0, 0.45, 0, 0.40], ...ring(4, 0.27, 0.05, 0.24, 0.30, 0.2), ...ring(4, 0.26, 0.60, 0.26, 0.32, 0.8), ...ring(3, 0.17, 1.10, 0.24, 0.28, 0.3), [0.03, 1.48, 0, 0.23], [0, 1.78, 0.02, 0.14]],
    beech: [[0, 0.55, 0, 0.66], ...ring(5, 0.48, 0.10, 0.30, 0.38, 0.7), ...ring(7, 0.60, 0.52, 0.34, 0.42, 0.1), ...ring(6, 0.50, 0.98, 0.32, 0.40, 0.5), ...ring(4, 0.30, 1.36, 0.28, 0.36, 0.9), [0, 1.62, 0, 0.26]],
    willow: [[0, 0.5, 0, 0.70], ...ring(7, 0.66, 0.02, 0.30, 0.38, 0.1), ...ring(9, 0.80, -0.52, 0.17, 0.24, 0.4), ...ring(5, 0.44, 0.84, 0.34, 0.42, 0.7)],
    scots: [[0, 0.5, 0, 0.50], ...ring(6, 0.64, 0.50, 0.26, 0.38, 0.3), ...ring(3, 0.42, 0.90, 0.24, 0.32, 1.0), [0.72, 0.18, 0.25, 0.20]],
    tall: [[0, 0.62, 0, 0.66], ...ring(5, 0.50, 0.22, 0.40, 0.48, 0.2), ...ring(4, 0.46, 0.68, 0.38, 0.46, 0.8), ...ring(3, 0.32, 1.12, 0.34, 0.42, 0.1), [-0.04, 1.42, 0.03, 0.32]],
  };
  // a fir: skirts of branches, each a ragged star that hangs at its tips
  function fir(tiers, n) {
    const pos = [], nor = [], ao = [], idx = [], r = U.rng(99);
    for (let k = 0; k < tiers; k++) {
      const t = k / (tiers - 1 || 1), y0 = 1.0 + 5.2 * Math.pow(t, 0.92), R = 2.35 * (1 - 0.80 * t), top = y0 + 2.5 - 0.7 * t, a0 = r() * 6.28, i0 = pos.length / 3;
      pos.push(0, top, 0); nor.push(0, 1, 0); ao.push(0.75);
      for (let i = 0; i < n * 2; i++) { const a = a0 + i / (n * 2) * 6.2832, out = i % 2 === 0, d = R * (out ? 0.92 + r() * 0.16 : 0.66 + r() * 0.06), y = y0 + (out ? -0.12 * R * (0.7 + r() * 0.6) : 0.14 * R), c = Math.cos(a), s = Math.sin(a); pos.push(c * d, y, s * d); nor.push(c * 0.78, 0.62, s * 0.78); ao.push(out ? 1 : 0.42); }
      for (let i = 0; i < n * 2; i++) idx.push(i0, i0 + 1 + (i + 1) % (n * 2), i0 + 1 + i);
      const j0 = pos.length / 3; pos.push(0, y0 + 0.55 * R * 0.5, 0); nor.push(0, -1, 0); ao.push(0.05);
      for (let i = 0; i < n * 2; i++) { const q = (i0 + 1 + i) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); nor.push(0, -1, 0); ao.push(0.2); }
      for (let i = 0; i < n * 2; i++) idx.push(j0, j0 + 1 + i, j0 + 1 + (i + 1) % (n * 2));
    }
    return geo(pos, nor, ao, idx);
  }
  // a trunk: 1 high, 1 thick at breast height, a flared foot, three limbs reaching up into the crown
  function trunk(seg, limbs) {
    const pos = [], nor = [], idx = [];
    const tube = (path, n) => { const at = pos.length / 3; path.forEach(([x, y, z, r], k) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a), w = k === 0 && path.length > 3 ? 1 + 0.22 * Math.cos(a * 3 + 1) : 1; pos.push(x + c * r * w, y, z + s * r * w); nor.push(c, 0, s); if (k && true) { const p = at + (k - 1) * n + i, q = at + (k - 1) * n + (i + 1) % n; idx.push(p, p + n, q, q, p + n, q + n); } } }); };
    tube(limbs ? [[0, 0, 0, 1.75], [0, 0.07, 0, 1.15], [0, 0.35, 0, 0.92], [0.05, 0.75, 0, 0.78], [0, 1.02, 0.05, 0.60]] : [[0, 0, 0, 1.3], [0, 1, 0, 0.66]], seg);
    if (limbs) for (const [a, y, l, r] of [[0.4, 0.66, 2.7, 0.42], [2.6, 0.72, 2.3, 0.38], [4.4, 0.62, 2.5, 0.40]]) tube([[Math.cos(a) * 0.3, y, Math.sin(a) * 0.3, r], [Math.cos(a) * l * 0.55, y + 0.20, Math.sin(a) * l * 0.55, r * 0.72], [Math.cos(a) * l, y + 0.48, Math.sin(a) * l, r * 0.38]], 5);
    return geo(pos, nor, null, idx);
  }
  // what the planters hand to the cell batch: markers, caught there with their real place (Trees.add)
  const none = { pos: [], nor: [], solid: null }, SH = {}; for (const k of ['oak', 'round', 'tall', 'birch', 'beech', 'willow', 'scots', 'fir', 'trunk', 'hill']) SH[k] = Object.assign({}, none, { tree: k });
  const _c = new THREE.Color();
  function add(kind, m, color) {
    const e = m.elements, big = kind === 'hill'; _c.set(color);
    const r = Math.hypot(e[0], e[1], e[2]) * (kind === 'fir' ? 3.2 : kind === 'trunk' ? 3 : 1.15);
    list.push({ kind: big ? ['oak', 'round', 'tall'][list.length % 3] : kind, m: Float32Array.from(e), x: e[12], y: e[13], z: e[14], r, h: kind === 'trunk' ? Math.hypot(e[4], e[5], e[6]) : r, cr: _c.r, cg: _c.g, cb: _c.b, big });
  }

  // ---------- once everything is planted ----------
  const sets = [], shade = []; let n0 = 0;
  // a crown that grew into a house or a roof is clipped back to it (made smaller round its middle); a tree right inside one goes
  const NOT = new Set(['tree', 'canopy', 'bounce', 'lamp', 'bollard', 'benchleg', 'rock', 'planter', 'car', 'post', 'edge', 'auto', 'ledge']);
  function trim() {
    const W = Game.W; if (!W || !W.near) return; const q = []; let n = 0; const gone = [];
    for (const t of list) { if (t.kind === 'trunk' || t.big) continue; let dep = 0; const r = t.r; q.length = 0;
      for (const b of W.near(t.x - r, t.z - r, t.x + r, t.z + r, q)) { if (b.dyn || NOT.has(b.tag) || Math.min(b.x1 - b.x0, b.z1 - b.z0) < 1.5 || Math.min(b.y1, t.y + t.h) - Math.max(b.y0, t.y + t.h * 0.15) < 0.5) continue; dep = Math.max(dep, r * 0.92 - Math.hypot(U.clamp(t.x, b.x0, b.x1) - t.x, U.clamp(t.z, b.z0, b.z1) - t.z)); }
      if (W.rampGrid) for (const p of W.rampGrid.query(t.x - r, t.z - r, t.x + r, t.z + r, [])) { if (p.x1 - p.x0 < 3 || p.z1 - p.z0 < 3) continue; const x = U.clamp(t.x, p.x0, p.x1), z = U.clamp(t.z, p.z0, p.z1), h = rampH(p, x, z); if (h > t.y - r * 0.2 && h < t.y + t.h * 1.3) dep = Math.max(dep, r * 0.9 - Math.hypot(x - t.x, z - t.z)); }
      if (dep < 0.4) continue; n++; if (dep > r * 0.6) { gone.push(t); continue; }
      const k = 1 - dep / r; for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) t.m[i] *= k; t.r *= k; t.h *= k; t.y -= 0; }
    for (const g of gone) for (let i = list.length - 1; i >= 0; i--) if (Math.abs(list[i].x - g.x) < 0.1 && Math.abs(list[i].z - g.z) < 0.1) list.splice(i, 1);
    return n;
  }
  // how closed the roof of leaves is, seen from above, in cells of 4 m over the forest: smoothed, so only where many tall crowns
  // meet does it count. [how closed, how high up (the middle of the crowns), how much of it is evergreen]
  function roof() {
    const x0 = -668, z0 = -788, c = 4, w = 112, h = 262, n = w * h; let A = new Float32Array(n), Y = new Float32Array(n), E = new Float32Array(n);
    for (const t of list) { if (t.big || t.kind === 'trunk' || t.x < x0 - 8 || t.x > x0 + w * c + 8 || t.z > z0 + h * c + 8) continue; const m = t.m, s = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), fir = t.kind === 'fir', R = fir ? s * 1.9 : s * 1.08, y = t.y + sy * (fir ? 3.4 : 0.5); if (y - terrainAt(t.x, t.z) < 8) continue;
      const i0 = Math.max(0, Math.floor((t.x - R - x0) / c)), i1 = Math.min(w - 1, Math.floor((t.x + R - x0) / c)), j0 = Math.max(0, Math.floor((t.z - R - z0) / c)), j1 = Math.min(h - 1, Math.floor((t.z + R - z0) / c));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = U.clamp((R - Math.hypot(x0 + (i + 0.5) * c - t.x, z0 + (j + 0.5) * c - t.z)) / 2 + 0.5, 0, 1), q = j * w + i; if (k <= 0) continue; const a = Math.min(k, 1 - A[q]); A[q] += a; Y[q] += a * y; if (fir || t.kind === 'scots') E[q] += a; } }
    const blur = (F) => { for (const [dx, dz] of [[1, 0], [0, 1]]) { const O = new Float32Array(n); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (let k = -2; k <= 2; k++) { const a = i + dx * k, b = j + dz * k; if (a >= 0 && b >= 0 && a < w && b < h) s += F[b * w + a]; } O[j * w + i] = s / 5; } F = O; } return F; };
    A = blur(A); Y = blur(Y); E = blur(E); const D = new Uint8Array(n * 4); for (let q = 0; q < n; q++) { D[q * 4] = 255 * U.smooth(U.clamp((A[q] - 0.62) / 0.26, 0, 1)); D[q * 4 + 1] = A[q] > 0.02 ? U.clamp(Y[q] / A[q] * 2, 0, 255) : 0; D[q * 4 + 2] = A[q] > 0.02 ? 255 * E[q] / A[q] : 0; D[q * 4 + 3] = 255; }
    const t = new THREE.DataTexture(D, w, h, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; Paint.X.uWood.value = t; Paint.X.uWoodR.value.set(x0, z0, 1 / (w * c), 1 / (h * c)); return { D, w, h, x0, z0, c };
  }
  function build(group, M) {
    trim(); Trees.closed = roof(); const t0 = performance.now(), mat = (kind, near) => { const m = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: G.grad }); m.userData.paint = kind; if (near) m.defines = Object.assign({}, m.defines, { RIM: 1 }); return m; };
    const L = mat(7), LN = mat(7, true), LW = mat(7, true), P = mat(16), PN = mat(16, true), T = mat(14); LW.side = PN.side = THREE.DoubleSide;
    const count = {}; for (const t of list) count[t.kind] = (count[t.kind] || 0) + 1;
    const mesh = (g, m, n, layer) => { const o = new THREE.InstancedMesh(g, m, Math.max(1, n)); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.raycast = () => {}; o.count = 0; o.visible = false; o.userData.layer = layer; group.add(o); return o; };
    for (const k in PUFFS) { const n = count[k] || 0; if (!n) continue; const g = [shell(PUFFS[k], 6), shell(PUFFS[k], 4), shell(PUFFS[k], 1), shell(PUFFS[k], 0)]; const ever = k === 'scots', a = ever ? PN : LN, b = ever ? P : L; sets.push({ kind: k, far: [16, 55, 120, 1e9], lod: [mesh(g[0], a, Math.min(n, 700), 0), mesh(g[1], b, n, 0), mesh(g[2], b, n, 0), mesh(g[3], b, n, 0)], sh: mesh(g[1], b, n, 1) }, ); if (!ever) Object.assign(sets[sets.length - 1], { mats: [LN, L, L], bare: [LW, LW, LW] }); }
    if (count.fir) { const n = count.fir, g = [fir(7, 11), fir(6, 7), fir(4, 5)]; sets.push({ kind: 'fir', far: [14, 45, 1e9], lod: [mesh(g[0], PN, n, 0), mesh(g[1], P, n, 0), mesh(g[2], P, n, 0)], sh: mesh(g[1], P, n, 1) }); }
    if (count.trunk) { const n = count.trunk, g = [trunk(8, true), trunk(4, false)]; sets.push({ kind: 'trunk', far: [40, 1e9], lod: [mesh(g[0], T, n, 0), mesh(g[1], T, n, 0)], sh: mesh(g[1], T, n, 1) }); }
    for (const s of sets) { s.t = list.filter(t => t.kind === s.kind); s.sh.layers.set(1); for (const o of s.lod) o.layers.set(0); s.lod[0].renderOrder = s.kind === 'trunk' ? -2 : -1.5; if (s.lod.length > 2) s.lod[1].renderOrder = -1; }
    console.log(`trees: ${JSON.stringify(count)}, ${Math.round(performance.now() - t0)} ms`);
  }
  const put = (o, t) => { const i = o.count; if (i >= o.instanceMatrix.count) return; o.instanceMatrix.array.set(t.m, i * 16); const C = o.instanceColor.array; C[i * 3] = t.cr; C[i * 3 + 1] = t.cg; C[i * 3 + 2] = t.cb; o.count++; };
  const done = (o) => { o.visible = o.count > 0; if (!o.count) return; const a = o.instanceMatrix, c = o.instanceColor; a.updateRange.count = o.count * 16; c.updateRange.count = o.count * 3; a.needsUpdate = c.needsUpdate = true; };
  // the ones this camera can see, nearer ones with more corners
  const pick = [[], [], [], []], byQ = (a, b) => a.q - b.q;
  const _d = V3(), last = V3(1e9, 0, 0), lastD = V3(), _x = V3(), _y = V3();
  function view(cam, all = false) {
    if (!sets.length) return; const bare = Paint.X.uSeas.value.z > 0.01; for (const s of sets) if (s.mats) for (const k of [0, 1, 2]) s.lod[k].material = (bare ? s.bare : s.mats)[k];      // (bare trees are seen through from further off)
    const p = cam.position; cam.getWorldDirection(_d);
    if (!all && last.distanceToSquared(p) < 1.5 && lastD.dot(_d) > 0.9992) return; last.copy(p); lastD.copy(_d); if (all) last.x = 1e9;
    const l = Math.hypot(_d.x, _d.z) || 1e-3, fx = _d.x / l, fz = _d.z / l, steep = Math.abs(_d.y) > 0.62, tan = Math.tan(cam.fov * Math.PI / 360) * cam.aspect / Math.max(0.5, l) * 1.12 + 0.06;
    for (const s of sets) {
      for (const o of s.lod) o.count = 0;
      for (const t of s.t) {
        const dx = t.x - p.x, dz = t.z - p.z, f = dx * fx + dz * fz, r = t.r + 5;
        if (!all && !(steep && Math.abs(dx) + Math.abs(dz) < 260) && (f < -r || Math.abs(dx * fz - dz * fx) > (f + r) * tan + r)) continue;
        const q = Math.sqrt(dx * dx + dz * dz + (t.y - p.y) * (t.y - p.y)) / t.r; let k = 0; while (q > s.far[k]) k++; if (all) k = Math.max(k, 1); t.q = q; pick[Math.min(k, s.lod.length - 1)].push(t);
      }
      // (nearest first: what they hide is then never painted)
      for (let k = 0; k < s.lod.length; k++) { const P = pick[k]; if (k < 2) P.sort(byQ); for (const t of P) put(s.lod[k], t); P.length = 0; }
      for (const o of s.lod) done(o);
    }
  }
  // the ones whose shadow (or roof against the rain) falls into this map
  function cast(lc, sky = false) {
    const bare = sky && Paint.X.uSeas.value.z > 0.5;      // (snow falls through bare branches)
    const e = lc.matrixWorld.elements, S = lc.right; _x.set(e[0], e[1], e[2]); _y.set(e[4], e[5], e[6]); const cx = e[12], cy = e[13], cz = e[14];
    for (const s of sets) { s.sh.count = 0; if (!(bare && s.mats)) for (const t of s.t) { if (t.big && S < 200) continue; const x = t.x - cx, y = t.y + t.h * 0.5 - cy, z = t.z - cz, r = t.r + t.h * 0.6; if (Math.abs(x * _x.x + y * _x.y + z * _x.z) < S + r && Math.abs(x * _y.x + y * _y.y + z * _y.z) < S + r) put(s.sh, t); } done(s.sh); }
  }
  return { SH, fir, shell, add, build, view, cast, sets, list, still() { last.x = 1e9; } };
})();
