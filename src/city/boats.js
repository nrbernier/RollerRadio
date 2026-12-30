// ============================================================
//  BOATS — the canal's traffic, thick enough to cross on. A string of vessels goes round and round: down the canal on
//  its right-hand side, about above the lock, back up the other side and round again in the dark of the tunnel. All of them go at one
//  speed, so none ever runs into the next, and the gaps stay what they are: a step inside a tow, a good jump between tows.
//  Between the two lanes stand bundles of piles with a cap to land on; along the south quay and in the side canals others lie moored.
// ============================================================
const Fleet = (() => {
  const LANE = 3.1, V = 2.3, WY = 0;      // (how far each lane is off the middle, metres a second, the water)
  let W = null, vessels = [], kits = {}, moored = [], P = [], A = [0], LEN = 0, last = null, count = 0;
  const box = (L, w, h, d, x, y, z, c, r) => L.push([new THREE.BoxGeometry(w, h, d), T4(x, y, z, ...(r || [])), c]);
  const cyl = (L, r0, r1, h, x, y, z, c, n = 8, r) => L.push([new THREE.CylinderGeometry(r0, r1, h, n), T4(x, y, z, ...(r || [])), c]);
  const hull = (L, w, len, d, y, c) => { const g = boatHull(w, len, d); g.rotateY(Math.PI); L.push([g.index ? g.toNonIndexed() : g, T4(0, y, 0), c]); };
  // ---- the models: [geometry, matrix, colour (null: the vessel's own)], bow at +z, 0 at the water. h(al, lat): how high one stands there (al: along, bow +);
  // it may answer [height, slope along, true on something that throws you up again]
  const KIND = {
    // the old long boat with its cabin (the same as at the moorings)
    cabin: { L: 15, parts: () => canalBoat(1).map(([g, m, c]) => [g, T4(0, 0.35, 0).multiply(m), c]), at: -7.0, cols: ['#2f5f6a', '#8a3a2a', '#3a4a6a', '#5a6a3a'],
      solid: [[-6.6, -0.2, 0.93, 2.01]], h: (a, l) => a > -7.4 && a < 7.4 && Math.abs(l) < 1.2 ? (a < -0.1 && a > -6.7 ? 2.01 : 0.75) : null },
    // a barge: an open run of hatch covers with a slope at both ends, the wheelhouse aft
    barge: { L: 16, cols: ['#26303a', '#4a2f2a', '#2f4a3f'], at: -7.25, solid: [[-6.9, -4.9, 0.9, 2.61]], parts() { const L = []; hull(L, 3.2, 16, 1.35, 0.62, null); hull(L, 3.32, 16.2, 0.14, 0.72, '#e8dcc0'); hull(L, 3.0, 15.6, 0.05, 0.76, '#8a7a66');
        for (let k = 0; k < 7; k++) box(L, 2.3, 0.46, 1.16, 0, 0.97, -2.4 + k * 1.2, k % 2 ? '#7a8f94' : '#6d8288'); box(L, 2.42, 0.12, 8.7, 0, 0.8, 1.2, '#4a5458'); for (const [z, s] of [[-3.55, 1], [5.95, -1]]) box(L, 2.3, 0.08, 1.28, 0, 0.96, z, '#5a666a', [s * -0.38, 0, 0]), box(L, 2.26, 0.2, 0.66, 0, 0.87, z + s * 0.3, '#5a666a');
        box(L, 1.7, 1.75, 1.9, 0, 1.62, -5.9, '#f0e6cf'); box(L, 1.74, 0.62, 1.94, 0, 2.02, -5.9, '#33506a'); for (const x of [-0.86, 0, 0.86]) for (const z of [-6.86, -4.94]) box(L, 0.1, 0.66, 0.08, x, 2.02, z, '#f0e6cf'); box(L, 2.0, 0.12, 2.3, 0, 2.55, -5.9, '#a83a34'); cyl(L, 0.09, 0.11, 0.7, 0.55, 2.9, -6.5, '#2a2838'); cyl(L, 0.05, 0.05, 1.5, 0, 1.4, 7.2, '#d9d4c8', 6); box(L, 0.02, 0.4, 0.62, 0, 1.92, 6.86, '#c4302b');
        for (const s of [-1, 1]) for (const z of [-3.5, 0.5, 4.5]) L.push([new THREE.TorusGeometry(0.24, 0.09, 5, 10).rotateY(Math.PI / 2), T4(s * 1.62, 0.3, z), '#1f1f26']); return L; },
      h(a, l) { const w = Math.min(1.5, (8.3 - Math.abs(a)) * 1.2); if (Math.abs(a) > 8 || Math.abs(l) > w) return null; if (a < -4.85 && a > -6.95 && Math.abs(l) < 1) return 2.61; if (Math.abs(l) > 1.2) return 0.76; if (a > -3.0 && a < 5.4) return 1.2; if (a > -4.2 && a <= -3) return [0.76 + (a + 4.2) / 1.2 * 0.44, 0.367]; if (a >= 5.4 && a < 6.6) return [1.2 - (a - 5.4) / 1.2 * 0.44, -0.367]; return 0.76; } },
    // hay for the stables: it throws you up again
    hay: { L: 14, cols: ['#5a3a2a', '#2f4a3f'], at: -5.9, solid: [[-3.9, 5.4, 1.2, 1.9]], parts() { const L = []; hull(L, 3.1, 14, 1.3, 0.62, null); hull(L, 3.22, 14.2, 0.14, 0.72, '#e8dcc0'); hull(L, 2.9, 13.6, 0.05, 0.76, '#a8835a'); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { box(L, 1.18, 0.62, 1.5, s * 0.62, 1.08, -3.2 + k * 1.58, k % 2 ? '#d9b45a' : '#e2c26a'); if (k > 0 && k < 5) box(L, 1.05, 0.55, 1.45, s * 0.56, 1.66, -3.2 + k * 1.58, k % 2 ? '#e8cc78' : '#d4ac50'); } for (let k = 0; k < 14; k++) { const a = k * 2.4; box(L, 0.7, 0.04, 0.05, Math.sin(a) * 1.0, 1.4 + (k % 4) * 0.17, -3.6 + k * 0.65, '#f0d888', [0, a, 0.2]); }
        cyl(L, 0.05, 0.05, 1.3, 0.7, 1.3, -6.1, '#5a4030', 6, [0.5, 0, 0]); return L; },
      h(a, l) { const w = Math.min(1.45, (7.3 - Math.abs(a)) * 1.2); if (Math.abs(a) > 7 || Math.abs(l) > w) return null; return a > -4 && a < 5.5 && Math.abs(l) < 1.25 ? [1.9, 0, true] : 0.76; } },
    // the glass-roofed sightseeing boat: up its raked windscreen and along the roof
    glass: { L: 19, cols: ['#f4f1e8', '#e9eef0'], solid: [[-8.35, 4.8, 1.38, 2.26]], parts() { const L = []; hull(L, 3.2, 19, 1.2, 0.62, null); hull(L, 3.3, 19.15, 0.16, 0.5, '#b8433a'); hull(L, 3.0, 18.6, 0.05, 0.66, '#b08a5e'); box(L, 2.9, 0.5, 13.6, 0, 0.88, -1.6, '#f4f1e8'); box(L, 2.74, 1.0, 13.3, 0, 1.62, -1.6, '#6f9fb0'); for (let k = 0; k <= 9; k++) for (const s of [-1, 1]) box(L, 0.1, 1.04, 0.1, s * 1.38, 1.62, -8.2 + k * 1.47, '#f4f1e8'); box(L, 2.92, 0.1, 13.7, 0, 2.16, -1.6, '#f4f1e8'); for (let k = 0; k < 9; k++) box(L, 2.1, 0.05, 1.12, 0, 2.225, -7.5 + k * 1.47, '#a9cfd9');
        box(L, 2.7, 0.08, 2.35, 0, 1.48, 6.1, '#8fc0cf', [0.68, 0, 0]); for (const s of [-1, 1]) box(L, 0.1, 0.12, 2.4, s * 1.36, 1.5, 6.1, '#f4f1e8', [0.68, 0, 0]); cyl(L, 0.04, 0.04, 1.2, 0, 1.2, 8.6, '#d9d4c8', 6); box(L, 0.02, 0.32, 0.5, 0, 1.62, 8.32, '#c4302b'); return L; },
      h(a, l) { const w = Math.min(1.42, (9.6 - a) * 1.1); if (a < -8.9 || a > 9.2 || Math.abs(l) > w) return null; if (a <= 5.2) return a < -8.4 ? 0.7 : 2.26; if (a < 7.1) return [2.26 - (a - 5.2) / 1.9 * 1.56, -0.82]; return 0.7; } },
    // timber floated down from the hills: logs under a few crosspieces, a heap of bark, a sweep to steer by
    raft: { L: 12, cols: ['#8a6a48', '#7a5a40'], at: -4.6, parts() { const L = []; for (let k = 0; k < 7; k++) cyl(L, 0.25, 0.27, 11.4 + (k % 3) * 0.7, -1.5 + k * 0.5, 0.16, (k % 2 - 0.5) * 0.4, k % 3 === 1 ? '#9a7850' : null, 7, [Math.PI / 2, 0, 0]); for (const z of [-4.4, 0, 4.4]) box(L, 3.5, 0.12, 0.34, 0, 0.44, z, '#6a5038'); cyl(L, 0.06, 0.06, 5.4, 0.5, 1.15, -5.6, '#5a4030', 6, [1.25, 0, 0]); box(L, 0.4, 0.05, 1.2, 0.5, 0.18, -8.0, '#6a5038', [-0.3, 0, 0]); box(L, 0.9, 0.62, 0.8, -0.95, 0.76, -2.6, '#a8835a'); box(L, 0.7, 0.5, 0.7, -0.9, 0.7, -3.6, '#8a5a3a'); return L; },
      h: (a, l) => Math.abs(a) < 6 && Math.abs(l) < 1.75 ? 0.45 : null },
    // a Weidling: the flat punt of the upper Rhine
    punt: { L: 9.4, cols: ['#3f5a4a', '#7a3a2a', '#c9a24a', '#2f4a6a', '#8a6a48'], parts() { const L = []; const g = new THREE.BoxGeometry(1.3, 0.42, 9.4, 1, 1, 6), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = Math.abs(q.getZ(i)) / 4.7; q.setX(i, q.getX(i) * (1 - 0.5 * t * t) * (q.getY(i) < 0 ? 0.82 : 1)); q.setY(i, q.getY(i) + (q.getY(i) < 0 ? 0.3 : 0.24) * Math.pow(t, 2.4)); } g.computeVertexNormals(); L.push([g, T4(0, 0.2, 0), null]);
        box(L, 0.98, 0.03, 6.6, 0, 0.43, 0, '#b8946a'); for (const z of [-2.6, 0.2, 2.6]) box(L, 1.16, 0.07, 0.26, 0, 0.47, z, '#d8bc90'); cyl(L, 0.03, 0.03, 6.2, 0.34, 0.55, -0.2, '#d8c49a', 5, [Math.PI / 2, 0.03, 0]); return L; }, h: (a, l) => Math.abs(a) < 4.5 && Math.abs(l) < 0.66 - 0.02 * a * a ? 0.45 : null },
  };
  // the order they come in: a tow, a gap, one alone... [kind, metres of open water behind it]
  const ORDER = [['barge', 5], ['hay', 21], ['cabin', 17], ['glass', 20], ['raft', 3.5], ['raft', 19], ['cabin', 6], ['barge', 22], ['glass', 18], ['cabin', 5], ['cabin', 21], ['barge', 4.5], ['raft', 20]];

  function init(w, instKit) {
    W = w; vessels = []; kits = {}; P = []; A = [0]; const C = PLAN_REAL.canal, CP = C.path.pts, CA = C.path.acc;
    const mid = (s) => { let i = 0; while (i < CP.length - 2 && CA[i + 1] < s) i++; const L = CA[i + 1] - CA[i], t = (s - CA[i]) / L, dx = (CP[i + 1][0] - CP[i][0]) / L, dz = (CP[i + 1][1] - CP[i][1]) / L; return [CP[i][0] + dx * L * t, CP[i][1] + dz * L * t, dx, dz]; };
    const put = (s, o) => { const [x, z, dx, dz] = mid(s); P.push([x - dz * o, z + dx * o]); };      // (o > 0: the south side)
    const sW = 11, sE = CA[Math.max(1, CP.findIndex(p => p[0] > 80))], N = 10;
    for (let s = sW; s < sE; s += 5) put(s, LANE); for (let k = 0; k <= N; k++) { const a = k / N * Math.PI; put(sE + Math.sin(a) * 6.5, Math.cos(a) * LANE); }
    for (let s = sE - 5; s > sW; s -= 5) put(s, -LANE); for (let k = 0; k < N; k++) { const a = k / N * Math.PI; put(sW - Math.sin(a) * 6.5, -Math.cos(a) * LANE); } P.push(P[0].slice());
    for (let i = 1; i < P.length; i++) A.push(A[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); LEN = A[A.length - 1];
    // as many as go round, the last gap made to fit
    const list = []; let s = 0; for (let i = 0; ; i++) { const [k, gap] = ORDER[i % ORDER.length], l = KIND[k].L; if (s + l + gap > LEN - 6) break; list.push([k, s + l / 2]); s += l + gap; } const spare = LEN - s; list.forEach((q, i) => { q[1] += spare * i / list.length; });
    const n = {}; for (const [k] of list) n[k] = (n[k] || 0) + 1; for (const k in n) kits[k] = instKit(KIND[k].parts(), n[k], 0.045);
    const seen = {}; for (const [k, at] of list) { const i = seen[k] = (seen[k] || 0) + 1, K = KIND[k], v = { k, K, s: at, i: 0, x: 0, z: 0, fx: 0, fz: 1, y: 0, ph: at * 1.7, near: false }; v.o = kits[k].add(K.cols[i % K.cols.length]);
      const hit = (o) => Object.assign({ tag: 'boat', boat: true, v, vx: 0, vz: 0 }, o); v.gr = 0; v.hit = hit({}); v.inc = hit({ slope: (x, z, out) => { out[0] = v.fx * v.gr; out[1] = v.fz * v.gr; } }); v.hay = hit({ tag: 'bounce' }); vessels.push(v); }
    update(0, { x: 1e6, z: 1e6 });
  }
  const at = (s, v, key, out) => { s = (s % LEN + LEN) % LEN; let i = v[key] || 0; while (i < A.length - 2 && A[i + 1] < s) i++; while (i > 0 && A[i] > s) i--; v[key] = i; const t = (s - A[i]) / (A[i + 1] - A[i]); out[0] = U.lerp(P[i][0], P[i + 1][0], t); out[1] = U.lerp(P[i][1], P[i + 1][1], t); return out; };
  const _a = [0, 0], _b = [0, 0];
  function update(dt, focus) {
    if (!W) return;
    for (const v of vessels) { v.s = (v.s + V * dt) % LEN; const h = v.K.L * 0.36, x0 = v.x, z0 = v.z; at(v.s - h, v, 'ia', _a); at(v.s + h, v, 'ib', _b); const dx = _b[0] - _a[0], dz = _b[1] - _a[1], l = Math.hypot(dx, dz) || 1; const th = Math.atan2(dx, dz), dt2 = th - (v.th ?? th); v.dth = dt2 > Math.PI ? dt2 - 6.28319 : dt2 < -Math.PI ? dt2 + 6.28319 : dt2; v.th = th; v.fx = dx / l; v.fz = dz / l; v.x = (_a[0] + _b[0]) / 2; v.z = (_a[1] + _b[1]) / 2;
      if (dt > 0) { const vx = (v.x - x0) / dt, vz = (v.z - z0) / dt; for (const q of [v.hit, v.inc, v.hay]) { q.vx = vx; q.vz = vz; } }
      v.y = WY + Math.sin(Game.t * 1.25 + v.ph) * 0.035; v.near = Math.abs(v.x - focus.x) < 300 && Math.abs(v.z - focus.z) < 300;
      v.o.visible = v.near; if (v.near) { v.o.position.set(v.x, v.y, v.z); v.o.rotation.set(0, Math.atan2(v.fx, v.fz), Math.sin(Game.t * 0.9 + v.ph) * 0.008); } }
    for (const k in kits) { for (const v of vessels) if (v.k === k) kits[k].write(v.o); kits[k].flush(); }
  }
  // the floor they make: the highest one under yMax
  function ground(x, z, yMax, best) {
    for (const v of vessels) best = under(v, x, z, yMax, best); for (const v of moored) best = under(v, x, z, yMax, best); return best;
  }
  function under(v, x, z, yMax, best) {
    { const dx = x - v.x, dz = z - v.z; if (dx > 10 || dx < -10 || dz > 10 || dz < -10) return best; const q = v.K.h(dx * v.fx + dz * v.fz, dx * -v.fz + dz * v.fx); if (q === null) return best;
      const s = typeof q === 'number', y = v.y + (s ? q : q[0]); if (y > yMax || best && y <= best.y) return best; if (!s && q[1]) v.gr = q[1]; best = { y, hit: s ? v.hit : q[2] ? v.hay : q[1] ? v.inc : v.hit }; }
    return best;
  }
  // from one to the next without touching the bank: a rising line of notes
  function land(p, g) {
    const on = g && g.boat ? g.v : p.pos.y < 3.7 && inCanal(p.pos.x, p.pos.z) ? g || true : null; if (!on) { last = null; count = 0; return; }
    if (on !== last) { if (last) { count++; Sound.sfx.touch('hop', count - 1); Game.fx.burst(V3(p.pos.x, p.pos.y + 0.1, p.pos.z), 4 + Math.min(8, count), ['#bfe9ff', '#ffffff', '#ffe9b0'], 2.2, 0.35, 4); } last = on; }
  }
  // where the one at the tiller stands: [x, y, z, yaw]
  const crew = () => vessels.filter(v => v.K.at !== undefined).map(v => { const b = v.K.at, h = v.K.h(b, 0); return () => [v.x + v.fx * b, v.y + h, v.z + v.fz * b, Math.atan2(v.fx, v.fz)]; });
  // cabins, wheelhouses, stacks of hay and glass are solid from the side
  let from = null, air = false;
  function push(p, dt) {
    const q = p.pos, R = 0.4;
    // off a moving deck you take its speed along, and leave it again where you land
    const g = p.mode === 'ground' ? p.ground : null, b = g && g.boat && g.vx !== undefined ? g : null; if (p.mode === 'air' && from) { p.vel.x += from.vx; p.vel.z += from.vz; } else if (b && !from && air) { p.vel.x -= b.vx; p.vel.z -= b.vz; } from = b; air = p.mode === 'air';
    if (b && b.v.dth) { const v = b.v, c = Math.cos(v.dth), s = Math.sin(v.dth), ox = q.x - v.x, oz = q.z - v.z; q.x = v.x + ox * c + oz * s; q.z = v.z - ox * s + oz * c; p.yaw += v.dth; }      // (round with it as it turns)
    if (q.y > 5 || !inCanal(q.x, q.z)) return;
    // coming down just beside one, or a hand's breadth under its edge: a little help
    if (air && p.vel.y < 0) for (const list of [vessels, moored]) for (const v of list) { const dx = q.x - v.x, dz = q.z - v.z; if (dx > 11 || dx < -11 || dz > 11 || dz < -11) continue; const a = dx * v.fx + dz * v.fz, l = dx * -v.fz + dz * v.fx, hw = v.k === 'punt' ? 0.45 : 1.1, a2 = U.clamp(a, 0.7 - v.K.L / 2, v.K.L / 2 - 0.7), l2 = U.clamp(l, -hw, hw), da = a2 - a, dl = l2 - l, d = Math.hypot(da, dl); if (d > 1.5) continue; const h = v.K.h(a2, l2); if (h === null) continue; const y = v.y + (typeof h === 'number' ? h : h[0]);
      if (q.y > y + 2.4 || q.y < y - 0.75) continue; if (d > 0.01) { const k = Math.min(1, 4.2 * dt / d); q.x += (v.fx * da - v.fz * dl) * k; q.z += (v.fz * da + v.fx * dl) * k; } if (d < 0.5 && q.y < y + 0.02) { q.y = y + 0.05; p.vel.y = Math.min(p.vel.y, -0.5); } break; }
    for (const list of [vessels, moored]) for (const v of list) { const S = v.K.solid; if (!S) continue; const dx = q.x - v.x, dz = q.z - v.z; if (dx > 10 || dx < -10 || dz > 10 || dz < -10) continue; const a = dx * v.fx + dz * v.fz, l = dx * -v.fz + dz * v.fx;
      if (q.y < 3) for (const [a0, a1, hw, top] of S) { if (a <= a0 - R || a >= a1 + R || Math.abs(l) >= hw + R || q.y > v.y + top - 0.4 || q.y < v.y - 0.6) continue; const da = a > (a0 + a1) / 2 ? a1 + R - a : a0 - R - a, dl = (l > 0 ? 1 : -1) * (hw + R) - l, al = Math.abs(da) < Math.abs(dl), nx = al ? v.fx * Math.sign(da) : -v.fz * Math.sign(dl), nz = al ? v.fz * Math.sign(da) : v.fx * Math.sign(dl), d = Math.abs(al ? da : dl);
        q.x += nx * d; q.z += nz * d; const vn = p.vel.x * nx + p.vel.z * nz; if (vn < 0) { p.vel.x -= nx * vn; p.vel.z -= nz * vn; } } }
  }
  // one that lies still: its model goes into the city's own
  function moor(B, k, x, z, yaw, col, parts) {
    const K = KIND[k], M = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, WY, z), v = { k, K, x, z, y: WY, fx: Math.sin(yaw), fz: Math.cos(yaw), gr: 0 }; for (const [g, m, c] of parts || K.parts()) B.add(g, M.clone().multiply(m), c || col || K.cols[0], 'plain', { outlineT: g.type === 'BoxGeometry' ? 0.02 : 0.03, edges: false, solid: false });
    const hit = (o) => Object.assign({ tag: 'boat', boat: true, v }, o); v.hit = hit({}); v.inc = hit({ slope: (x2, z2, out) => { out[0] = v.fx * v.gr; out[1] = v.fz * v.gr; } }); v.hay = hit({ tag: 'bounce' }); moored.push(v); return v;
  }
  const over = (x, z) => moored.some(v => { const dx = x - v.x, dz = z - v.z; return Math.abs(dx * v.fx + dz * v.fz) < v.K.L / 2 + 0.6 && Math.abs(dx * -v.fz + dz * v.fx) < 2.1; });      // (is one lying there? the ducks ask)
  const splash = () => { last = null; count = 0; };
  return { init, update, ground, land, push, moor, over, splash, crew, KIND, get moored() { return moored; }, get vessels() { return vessels; }, get count() { return count; } };
})();
