// ============================================================
//  DUCK — how much room there is round a line you ride, all along it: overhead, and to either side. The skater looks a little
//  ahead: under something low she folds up, past something close she leans away; meanwhile no tricks, and a jump waits until
//  there is room for it. So a rail may run through a gate, under an awning or along a wall without her going through them.
//  Worked out the first time a line is ridden. (tools/rails.py lists the places where not even that is enough.)
// ============================================================
const Duck = (() => {
  const STEP = 0.4, TALL = 1.85, LOW = 0.8, SIDE = 0.62, SOFT = new Set(['canopy', 'edge', 'pad', 'lift', 'bounce', 'hazard', 'water']), _n = [], _r = [], P = V3();
  // at one point (x, y, z), going (dx, dz): { up: free height, a / b: free space to the left and right, stuck: how high a thing stands right on the line }
  function at(W, x, y, z, dx, dz) {
    let up = 9, a = 9, b = 9, stuck = 0, tag = ''; const l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, lx = fz, lz = -fx;      // (l: to her left)
    for (const q of W.near(x - 1, z - 1, x + 1, z + 1, _n)) {
      if (q.dyn || SOFT.has(q.tag)) continue; const lo = q.y0 - y, hi = q.y1 - y; if (hi < 0.4 || lo > 2.2) continue;
      const cx = U.clamp(x, q.x0, q.x1) - x, cz = U.clamp(z, q.z0, q.z1) - z, d = Math.hypot(cx, cz); if (d > 0.9) continue;
      if (d < 0.2 && lo <= 0.45) {      // on the line itself: if she clears it by leaning (a post, a wall's face), it is a thing to one side
        const out = (s) => { const X = lx * s, Z = lz * s; return Math.min(X > 1e-3 ? (q.x1 - x) / X : X < -1e-3 ? (q.x0 - x) / X : 9, Z > 1e-3 ? (q.z1 - z) / Z : Z < -1e-3 ? (q.z0 - z) / Z : 9); }, u = Math.max(0, out(1)), v = Math.max(0, out(-1)); if (Math.min(u, v) < 0.34) { if (u < v) b = 0; else a = 0; continue; } }
      if (d < 0.2) { if (lo > 0.45) { if (lo < up) { up = lo; tag = q.tag; } } else if (hi > stuck) { stuck = hi; tag = q.tag; } continue; }
      const f = cx * fx + cz * fz, s = cx * lx + cz * lz; if (Math.abs(f) > 0.35) continue; if (lo > 1.25) { if (d < 0.32 && lo < up) up = lo; continue; } if (s > 0) a = Math.min(a, s); else b = Math.min(b, -s);
    }
    for (let top = y + 2.3, k = 0; k < 3; k++) { const s = W.slabs && W.slabs.query(x, z, top); if (!s || s.y < y + 0.5) break; const u = s.y - y - 0.35; if (u < up) { up = u; tag = 'deck'; } top = s.y - 0.05; }
    if (W.rampGrid) for (const r of W.rampGrid.query(x, z, x, z, _r)) { if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue; const h = rampH(r, x, z) - y, lo = r.base == null ? h - 0.35 : r.base - y; if (h > 0.5 && lo < 2.2) { if (lo > 0.45) up = Math.min(up, lo); else { stuck = Math.max(stuck, h); tag = 'ramp'; } } }
    for (const f of W.duckMore || []) { const q = f(x, y, z); if (q && q.up < up) up = q.up; }      // (what is no box and no deck says so itself)
    return { up, a, b, stuck, tag };
  }
  // all along a line: k how far to fold, s which way to lean, h how high to ride over what lies on it (a parapet, a sill), e 1 where it is walled up
  function room(W, r) {
    if (r.room) return r.room; const n = Math.max(2, Math.ceil(r.len / STEP) + 1), k = new Float32Array(n), s = new Float32Array(n), h = new Float32Array(n), e = new Uint8Array(n), up = new Float32Array(n), st = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = Math.min(r.len - 0.01, i * STEP); P.copy(railPoint(r, t)); const d = railDir(r, t), q = at(W, P.x, P.y, P.z, d.x, d.z); up[i] = q.up; st[i] = q.stuck > 0.55 ? q.stuck : 0; const A = Math.max(0, SIDE - q.a) / SIDE, B = Math.max(0, SIDE - q.b) / SIDE; s[i] = U.clamp(B - A, -1, 1); if (A > 0.5 && B > 0.5) k[i] = 0.5; }      // (s > 0: lean to the left as the line runs)
    for (let i = 0; i < n; i++) if (st[i]) { let j = i, m = 0, c = 9; while (j < n && st[j]) { m = Math.max(m, st[j]); c = Math.min(c, up[j]); j++; } const over = m <= (j - i > 5 ? 1.05 : 1.35) && c - m > LOW; for (let q = i; q < j; q++) { if (over) h[q] = m + 0.04; else e[q] = 1; } i = j; }
    { const H = h.slice(); for (let i = 0; i < n; i++) if (H[i]) for (let q = -4; q <= 4; q++) if (h[i + q] !== undefined) h[i + q] = Math.max(h[i + q], H[i] * U.smooth(1 - Math.abs(q) / 5)); }
    for (let i = 0; i < n; i++) k[i] = Math.max(k[i], U.clamp((TALL - (up[i] - h[i])) / (TALL - LOW), 0, 1));
    return r.room = { k, s, h, e, n };
  }
  const lift = (r, s) => { const q = r.room; if (!q) return 0; const u = U.clamp(s / STEP, 0, q.n - 1.001), i = Math.floor(u); return U.lerp(q.h[i], q.h[i + 1], u - i); };
  const walled = (r, s) => { const q = r.room; return !!q && !!q.e[U.clamp(Math.round(s / STEP), 0, q.n - 1)]; };
  // for the rider: how far to fold and which way to lean, from a little behind her to where she is in a third of a second
  function look(pl, dt) {
    let k = 0, s = 0; if (pl.mode === 'grind' && pl.rail && !pl.rail.noduck) { const r = pl.rail, q = room(pl.W, r), sd = pl.railSD, a = pl.railS - sd * 0.5, b = pl.railS + sd * (0.7 + pl.gs * 0.24); for (let i = Math.floor(Math.min(a, b) / STEP), e = Math.ceil(Math.max(a, b) / STEP); i <= e; i++) { const j = r.loop ? ((i % q.n) + q.n) % q.n : i; if (j < 0 || j >= q.n) continue; if (q.k[j] > k) k = q.k[j]; if (Math.abs(q.s[j]) > Math.abs(s)) s = q.s[j]; if (q.h[j] > 0.2) k = Math.max(k, 0.35); } s *= sd; }
    pl.duck = U.damp(pl.duck || 0, k, k > (pl.duck || 0) ? 16 : 7, dt); pl.slant = U.damp(pl.slant || 0, s, 12, dt); pl.tight = k > 0.3 || Math.abs(s) > 0.75;
  }
  // laid over whatever the figure was about to do
  function pose(t, pl, s) {
    const k = pl.duck || 0, a = pl.slant || 0; if (k < 0.01 && Math.abs(a) < 0.01) return t; const m = (x, y, w = k) => x + (y - x) * w;
    if (k > 0.01) { t.hipY = m(t.hipY, 0.42 * s); t.hipZ = m(t.hipZ || 0, -0.16 * s); t.lean = m(t.lean || 0, 1.12); t.twist = m(t.twist || 0, 0); t.head = [m((t.head || [0, 0, 0])[0], -0.75), m((t.head || [0, 0, 0])[1], 0), 0]; if (t.aL) t.aL = [m(t.aL[0], -1.25), m(t.aL[1], 0), m(t.aL[2], 0.25), m(t.aL[3], 0.7)]; if (t.aR) t.aR = [m(t.aR[0], 0.7), m(t.aR[1], 0), m(t.aR[2], -0.3), m(t.aR[3], 0.5)]; if (t.fR) t.fR = [t.fR[0], m(t.fR[1] || 0, Math.min(t.fR[1] || 0, 0.06)), t.fR[2]]; if (t.fL) t.fL = [t.fL[0], m(t.fL[1] || 0, Math.min(t.fL[1] || 0, 0.06)), t.fL[2]]; }
    if (Math.abs(a) > 0.01) { t.hipX = (t.hipX || 0) + a * 0.22 * s; t.roll = (t.roll || 0) - a * 0.42; if (t.aL) t.aL = [t.aL[0], t.aL[1], m(t.aL[2], a < 0 ? 0.1 : t.aL[2], Math.min(1, Math.abs(a) * 1.4)), t.aL[3]]; if (t.aR) t.aR = [t.aR[0], t.aR[1], m(t.aR[2], a > 0 ? -0.1 : t.aR[2], Math.min(1, Math.abs(a) * 1.4)), t.aR[3]]; }
    return t;
  }
  return { at, room, lift, walled, look, pose, STEP };
})();
