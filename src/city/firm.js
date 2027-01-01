// ============================================================
//  FIRM — indoors, what is drawn is solid. The worlds behind the doors (inside.js, museum.js, gallery.js) are made of thousands of odd
//  shapes, and boxes laid by hand never quite fit them. Here the drawn triangles themselves stop her: sorted once into squares of two
//  metres, then only the few near her are asked. From the front only, so that whoever is in something can always get out of it.
//    hold   walls: where her chest, hips or knees would go through a face, she slides along it
//    floor  tops: what stands well clear of the floors laid by hand can be stood on
//  What is soft (cloth, leaves, ropes, water, whatever the shader moves) says so by its aM.
// ============================================================
const Firm = (() => {
  const S = 2, R = 0.34, SETS = {}, a = V3(), b = V3(), c = V3(), n = V3(), e1 = V3(), e2 = V3(), HIT = { y: 0, slope(x, z, out) { out[0] = this.sx; out[1] = this.sz; return out; }, sx: 0, sz: 0 };
  // soft(m): is a face of this aM soft
  function add(key, mesh, soft = () => false) { (SETS[key] = SETS[key] || []).push({ mesh, soft, g: null }); }
  function sort(q) {
    const g = q.mesh.geometry, P = g.attributes.position.array, M = g.attributes.aM && g.attributes.aM.array, ix = g.index && g.index.array, N = ix ? ix.length : P.length / 3, T = [], B = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < N; i += 3) {
      const A = ix ? ix[i] : i, D = ix ? ix[i + 1] : i + 1, E = ix ? ix[i + 2] : i + 2; if (M && q.soft(M[A])) continue; const ax = P[A * 3], az = P[A * 3 + 2], bx = P[D * 3], bz = P[D * 3 + 2], cx = P[E * 3], cz = P[E * 3 + 2];
      T.push(A, D, E); const lx = Math.min(ax, bx, cx), hx = Math.max(ax, bx, cx), lz = Math.min(az, bz, cz), hz = Math.max(az, bz, cz); B.push(lx, lz, hx, hz); if (lx < x0) x0 = lx; if (lz < z0) z0 = lz; if (hx > x1) x1 = hx; if (hz > z1) z1 = hz;
    }
    const nx = Math.ceil((x1 - x0) / S) + 1, nz = Math.ceil((z1 - z0) / S) + 1, at = new Uint32Array(nx * nz + 1), each = (f) => { for (let t = 0; t < B.length / 4; t++) { const i0 = Math.floor((B[t * 4] - x0) / S), j0 = Math.floor((B[t * 4 + 1] - z0) / S), i1 = Math.floor((B[t * 4 + 2] - x0) / S), j1 = Math.floor((B[t * 4 + 3] - z0) / S); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * nx + i, t); } };
    each(k => { at[k + 1]++; }); for (let k = 0; k < nx * nz; k++) at[k + 1] += at[k]; const fill = at.slice(), list = new Uint32Array(at[nx * nz]); each((k, t) => { list[fill[k]++] = t; }); q.g = { P, T: new Uint32Array(T), at, list, x0, z0, nx, nz, x1, z1 };
  }
  const ready = (key) => { const L = SETS[key]; if (!L) return null; for (const q of L) if (!q.g) { sort(q); } return L; };
  // the nearest face met from the front on the way from o along d (a unit vector), no further than len; steep: 1 walls only, 2 floors only
  function ray(L, o, d, len, kind, out) {
    let best = len, got = false; const ex = o.x + d.x * len, ez = o.z + d.z * len;
    for (const q of L) { const g = q.g; if (Math.max(o.x, ex) < g.x0 || Math.min(o.x, ex) > g.x1 || Math.max(o.z, ez) < g.z0 || Math.min(o.z, ez) > g.z1) continue;
      const i0 = Math.max(0, Math.floor((Math.min(o.x, ex) - g.x0) / S)), i1 = Math.min(g.nx - 1, Math.floor((Math.max(o.x, ex) - g.x0) / S)), j0 = Math.max(0, Math.floor((Math.min(o.z, ez) - g.z0) / S)), j1 = Math.min(g.nz - 1, Math.floor((Math.max(o.z, ez) - g.z0) / S)), P = g.P, T = g.T;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let k = g.at[j * g.nx + i], e = g.at[j * g.nx + i + 1]; k < e; k++) {
        const t = g.list[k] * 3, A = T[t] * 3, B = T[t + 1] * 3, C = T[t + 2] * 3; e1.set(P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2]); e2.set(P[C] - P[A], P[C + 1] - P[A + 1], P[C + 2] - P[A + 2]); n.crossVectors(e1, e2); const det = -n.dot(d); if (det < 1e-7) continue;      // (from behind, or along it)
        const l = n.length(), ny = n.y / l; if (kind === 1 ? ny > 0.78 || ny < -0.985 : ny < 0.66) continue; const sx = o.x - P[A], sy = o.y - P[A + 1], sz = o.z - P[A + 2], tt = (sx * n.x + sy * n.y + sz * n.z) / det; if (tt < -0.02 || tt > best) continue;
        // (inside the triangle?)
        const qx = sy * d.z - sz * d.y, qy = sz * d.x - sx * d.z, qz = sx * d.y - sy * d.x, u = (e2.x * qx + e2.y * qy + e2.z * qz) / det, v = -(e1.x * qx + e1.y * qy + e1.z * qz) / det; if (u < -0.002 || v < -0.002 || u + v > 1.002) continue;
        best = tt; got = true; out.t = tt; out.nx = n.x / l; out.ny = ny; out.nz = n.z / l;
      } }
    return got;
  }
  // what the shader moves and is solid all the same: each place a function of its own (player, where she was)
  const MORE = {}, more = (key, f) => (MORE[key] = MORE[key] || []).push(f);
  const H = { t: 0, nx: 0, ny: 0, nz: 0 }, O = V3(), D = V3(), DN = V3(0, -1, 0);
  function hold(p, ox, oz) {
    const key = Game.W.inside, L = ready(key); if (!L || p.mode === 'grind') return; if (MORE[key]) for (const f of MORE[key]) f(p, ox, oz); const q = p.pos, v = p.vel, low = (p.duck || 0) > 0.4;
    for (let pass = 0; pass < 2; pass++) { let dx = q.x - ox, dz = q.z - oz, l = Math.hypot(dx, dz); if (l < 1e-4) return; if (l > 3) return; dx /= l; dz /= l; let hitAny = false;
      for (let k = 0; k < (low ? 2 : 5); k++) { const h = k === 0 ? 0.55 : k === 1 ? 0.8 : k === 2 ? 1.35 : 1.0, side = k === 3 ? 0.24 : k === 4 ? -0.24 : 0; O.set(ox - dz * side, q.y + h, oz + dx * side); D.set(dx, 0, dz); if (!ray(L, O, D, l + R, 1, H)) continue;
        const m = Math.hypot(H.nx, H.nz); if (m < 0.15) continue; const nx = H.nx / m, nz = H.nz / m, cos = -(dx * nx + dz * nz); if (cos < 0.05) continue; const gap = (l - H.t) * cos + Math.min(R, side ? R * 0.7 : R); if (gap <= 0) continue;      // (how far over the line, across the face)
        q.x += nx * gap; q.z += nz * gap; const into = v.x * nx + v.z * nz; if (into < 0) { v.x -= into * nx; v.z -= into * nz; } hitAny = true; break; }
      if (!hitAny) return; }
    // (wedged in a corner: back to where she was)
    let dx = q.x - ox, dz = q.z - oz; const l = Math.hypot(dx, dz); if (l < 1e-4) return; O.set(ox, q.y + 0.9, oz); D.set(dx / l, 0, dz / l); if (ray(L, O, D, l + 0.1, 1, H)) { q.x = ox; q.z = oz; }
  }
  let throws = null;      // (what throws her up is left to do so)
  // the highest drawn top under yMax (and not far below it)
  function floor(x, z, yMax) { const L = SETS[Game.W.inside]; if (!L || !L[0].g) return null; if (!throws) throws = Game.W.boxes.filter(b => b.tag === 'bounce' && b.x0 > 2400); for (const b of throws) if (x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3 && yMax > b.y0 - 1 && yMax < b.y1 + 3) return null; O.set(x, yMax, z); if (!ray(L, O, DN, 3.2, 2, H)) return null; HIT.y = yMax - H.t; HIT.sx = U.clamp(-H.nx / H.ny, -0.8, 0.8); HIT.sz = U.clamp(-H.nz / H.ny, -0.8, 0.8); return HIT; }
  return { add, more, ready, hold, floor, ray, SETS };
})();
