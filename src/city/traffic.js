// ============================================================
//  TRAFFIC — where the cars and buses are. Each follows a line of its own along its street: the right-hand lane out, round
//  a turning circle at the end, and back. It stands on its two axles (on the road, or on a bridge's deck), slows for bends,
//  keeps its distance, waits at the lights where two streets with traffic cross, and stops for people and for you.
// ============================================================
const Traffic = (() => {
  const T = { tracks: [], junctions: [], lights: [] }; let W = null, bulbs = null;
  const DS = 1.5, ACC = 2.2, DEC = 3.2;
  // a street bridge carries its street in a straight line, whatever the street's own curve does there
  function onAxis(x, z) { for (const d of DECKS) if (d.br && d.road && x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) { const q = deckAt(d, x, z); if (q && Math.abs(q.lat) < d.hw) return [d.ax + (d.bx - d.ax) * q.t, d.az + (d.bz - d.az) * q.t]; } return null; }
  function resample(P, closed) {
    const O = []; let carry = 0; const n = closed ? P.length : P.length - 1; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; let s = carry; for (; s < l; s += DS) O.push([a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]); carry = s - l; } return O;
  }
  function smooth(P, closed, k) { for (let q = 0; q < k; q++) P = P.map((p, i) => { const n = P.length; if (!closed && (i === 0 || i === n - 1)) return p; const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); return P; }
  function track(C) {      // C: a closed line, already sampled
    const n = C.length, X = new Float32Array(n), Z = new Float32Array(n), V = new Float32Array(n); for (let i = 0; i < n; i++) { X[i] = C[i][0]; Z[i] = C[i][1]; }
    return { n, X, Z, V, len: n * DS, cars: [], zones: [] };
  }
  function pace(t, v) {      // how fast one may be at each point: by the bend there, then no harder braking than DEC before it
    const n = t.n; for (let i = 0; i < n; i++) { const a = (i + n - 3) % n, b = (i + 3) % n, d1x = t.X[i] - t.X[a], d1z = t.Z[i] - t.Z[a], d2x = t.X[b] - t.X[i], d2z = t.Z[b] - t.Z[i], ang = Math.abs(U.wrapAng(Math.atan2(d2x, d2z) - Math.atan2(d1x, d1z))), k = ang / (3 * DS); t.V[i] = Math.min(v, k > 1e-4 ? Math.sqrt(3.2 / k) : v); t.V[i] = Math.max(t.V[i], 2.4); }
    for (let r = 0; r < 2; r++) { for (let i = 2 * n - 1; i >= 0; i--) { const a = i % n, b = (i + 1) % n; t.V[a] = Math.min(t.V[a], Math.sqrt(t.V[b] * t.V[b] + 2 * DEC * 0.7 * DS)); } for (let i = 0; i < 2 * n; i++) { const a = (i + n - 1) % n, b = i % n; t.V[b] = Math.min(t.V[b], Math.sqrt(t.V[a] * t.V[a] + 2 * ACC * DS)); } }
  }
  const at = (t, s, o) => { const u = ((s / DS) % t.n + t.n) % t.n, i = Math.floor(u), f = u - i, j = (i + 1) % t.n; o.x = t.X[i] + (t.X[j] - t.X[i]) * f; o.z = t.Z[i] + (t.Z[j] - t.Z[i]) * f; o.i = i; return o; };
  // a street → its closed line(s). road.pts: the middle of the street
  function lines(P, loop, lane) {
    let C = resample(P, loop); C = C.map(([x, z]) => onAxis(x, z) || [x, z]); C = smooth(resample(C, loop), loop, 4); const n = C.length;
    const nrm = (i) => { const a = loop ? C[(i + n - 1) % n] : C[Math.max(0, i - 1)], b = loop ? C[(i + 1) % n] : C[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, off = (d) => C.map((p, i) => { const q = nrm(i); return [p[0] + q[0] * d, p[1] + q[1] * d]; });
    if (loop) return [resample(off(lane), true), resample(off(-lane).reverse(), true)];
    // (a street that ends in a turning circle: round the island in its middle)
    const isle = (E) => (W && W.isles || []).find(q => Math.hypot(q[0] - E[0], q[1] - E[1]) < 16), i0 = isle(C[0]), i1 = isle(C[n - 1]), way = (q) => q[2] * 0.5 + 1.7, clear = (e, q) => { let k = Math.ceil((lane + 2.4) / DS); if (q) while (k < n / 2 && Math.hypot(C[e ? n - 1 - k : k][0] - q[0], C[e ? n - 1 - k : k][1] - q[1]) < way(q) * 1.25) k++; return k; }, c0 = clear(0, i0), c1 = clear(1, i1);
    const round = (p, q, I) => { const a0 = Math.atan2(p[1] - I[1], p[0] - I[0]), a1 = Math.atan2(q[1] - I[1], q[0] - I[0]), r = way(I), sw = ((a0 - a1) % 6.28319 + 6.28319) % 6.28319, O = []; for (let k = 2; k < 23; k++) { const a = a0 - sw * k / 24; O.push([I[0] + Math.cos(a) * r, I[1] + Math.sin(a) * r]); } return O; };
    const R = off(lane).slice(c0, n - c1), Lf = off(-lane).slice(c0, n - c1), arc = (p, q) => { const cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2, r = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2, a0 = Math.atan2(p[1] - cz, p[0] - cx), O = []; for (let k = 1; k < 9; k++) { const a = a0 - Math.PI * k / 9; O.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return O; };
    const e1 = R[R.length - 1], f1 = Lf[Lf.length - 1]; return [resample(smooth(resample([...R, ...(i1 ? round(e1, f1, i1) : arc(e1, f1)), ...Lf.slice().reverse(), ...(i0 ? round(Lf[0], R[0], i0) : arc(Lf[0], R[0]))], true), true, i0 || i1 ? 3 : 0), true)];
  }
  function add(road, isLoop, lane, v) { W = Game.W; const P = road.pts.slice(); if (isLoop && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1) P.pop(); return lines(P, isLoop, lane).map(C => { const t = track(C); t.road = road; pace(t, v); T.tracks.push(t); return t; }); }
  // spread n cars out evenly in time (not in metres: they bunch up where it's slow)
  function spread(t, L) { let tot = 0; const A = new Float32Array(t.n + 1); for (let i = 0; i < t.n; i++) { tot += DS / t.V[i]; A[i + 1] = tot; } L.forEach((c, k) => { const w = tot * k / L.length; let i = 0; while (A[i + 1] < w) i++; c.s = i * DS; c.v = t.V[i]; c.t = t; t.cars.push(c); }); }
  // where lines of different streets meet: one goes, the other waits
  function crossings() {
    const pts = []; T.tracks.forEach((a, ia) => T.tracks.forEach((b, ib) => { if (ib <= ia || a.road === b.road) return; const G = new Map(), key = (x, z) => Math.floor(x / 4) * 10007 + Math.floor(z / 4); for (let i = 0; i < b.n; i++) { const k = key(b.X[i], b.Z[i]); (G.get(k) || G.set(k, []).get(k)).push(i); }
      for (let i = 0; i < a.n; i++) for (let dx = -1; dx < 2; dx++) for (let dz = -1; dz < 2; dz++) for (const j of G.get(key(a.X[i] + dx * 4, a.Z[i] + dz * 4)) || []) if (Math.hypot(a.X[i] - b.X[j], a.Z[i] - b.Z[j]) < 3.0) pts.push([a.X[i], a.Z[i], ia, i, ib, j]); }));
    for (const p of pts) { let J = T.junctions.find(q => Math.hypot(q.x - p[0], q.z - p[1]) < 24); if (!J) T.junctions.push(J = { x: p[0], z: p[1], hits: [], ph: T.junctions.length * 5.3 }); J.hits.push(p); }
    for (const J of T.junctions) {
      let x = 0, z = 0; for (const p of J.hits) { x += p[0]; z += p[1]; } J.x = x / J.hits.length; J.z = z / J.hits.length; const roads = []; for (const p of J.hits) for (const [t, i] of [[p[2], p[3]], [p[4], p[5]]]) { const tr = T.tracks[t]; let g = roads.indexOf(tr.road); if (g < 0) { g = roads.length; roads.push(tr.road); } (tr.marks || (tr.marks = [])).push([i, J, g]); } J.n = roads.length; J.roads = roads;
    }
    for (const t of T.tracks) if (t.marks) { t.marks.sort((a, b) => a[0] - b[0]); let z = null; for (const [i, J, g] of t.marks) { if (z && z.J === J && i - z.i1 < 14 / DS) z.i1 = i; else { z = { J, g, i0: i, i1: i }; t.zones.push(z); } } if (t.zones.length > 1) { const a = t.zones[0], b = t.zones[t.zones.length - 1]; if (a !== b && a.J === b.J && a.i0 + t.n - b.i1 < 14 / DS) { a.i0 = b.i0 - t.n; t.zones.pop(); } } t.marks = null; }
  }
  const GREEN = 9, RED = 3.2;
  const phase = (J) => { const c = GREEN + RED, u = (Game.t + J.ph) % (c * J.n), g = Math.floor(u / c), r = u - g * c; return { g, go: r < GREEN, amber: r > GREEN - 1.6 && r < GREEN }; };
  // the lamps of the traffic lights downtown: discs of light over the unlit ones on the posts
  function lamp(x, y, z, yaw, dir) { T.lights.push({ x, y, z, yaw, dir }); }
  function hang() {
    if (!T.lights.length) return; const n = T.lights.length * 3; bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), n); bulbs.frustumCulled = false; bulbs.count = 0; for (let i = 0; i < n; i++) bulbs.setColorAt(i, _c.set('#ffffff')); W.group.add(bulbs);
    for (const l of T.lights) { let best = null, bd = 34; for (const J of T.junctions) { const d = Math.hypot(J.x - l.x, J.z - l.z); if (d < bd) { bd = d; best = J; } } l.J = best; if (!best) continue; let bg = 0, bs = -1; best.roads.forEach((rd, g) => { const P = rd.pts; let bi = 0, b2 = 1e9; for (let i = 0; i < P.length - 1; i++) { const d = Math.hypot(P[i][0] - best.x, P[i][1] - best.z); if (d < b2) { b2 = d; bi = i; } } const a = P[Math.max(0, bi - 2)], b = P[Math.min(P.length - 1, bi + 2)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = Math.abs((b[0] - a[0]) / L * l.dir[0] + (b[1] - a[1]) / L * l.dir[1]); if (s > bs) { bs = s; bg = g; } }); l.g = bg; }
  }
  const _c = new THREE.Color(), _m = new THREE.Matrix4(), _s = V3(), a0 = {}, b0 = {};
  const COL = { red: '#ff3a2a', amber: '#ffb02a', go: '#4aff8a' };
  function lampsUpdate(fx, fz) {
    if (!bulbs) return; let n = 0; const P = T.discs; for (const l of T.lights) { if (Math.abs(l.x - fx) > 170 || Math.abs(l.z - fz) > 170) continue; const f = l.J ? phase(l.J) : null, mine = f ? f.g === l.g && f.go : l.main, on = f && f.g === l.g && f.amber ? 'amber' : mine ? 'go' : 'red', c = Math.cos(l.yaw), s = Math.sin(l.yaw);
      for (const d of P) { const lit = d.walk ? (d.col === (mine ? 'red' : 'go')) : d.col === on; if (!lit) continue; _m.makeRotationY(l.yaw).scale(_s.set(d.r, d.r, d.r * 0.4)).setPosition(l.x + d.at[0] * c + d.at[2] * s, l.y + d.at[1], l.z - d.at[0] * s + d.at[2] * c); bulbs.setMatrixAt(n, _m); bulbs.setColorAt(n, _c.set(COL[d.col]).multiplyScalar(1.25)); n++; } }
    bulbs.count = n; bulbs.instanceMatrix.needsUpdate = true; if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
  }
  const LIFT = 0.09;
  function place(c) {      // on its two axles
    const h = c.bus ? 3.1 : 1.35, t = c.t; at(t, c.s + h, a0); at(t, c.s - h, b0); const ya = walkY(a0.x, a0.z), yb = walkY(b0.x, b0.z), dx = a0.x - b0.x, dz = a0.z - b0.z, l = Math.hypot(dx, dz) || 1;
    c.x = (a0.x + b0.x) / 2; c.z = (a0.z + b0.z) / 2; c.y = (ya + yb) / 2 + LIFT; c.fx = dx / l; c.fz = dz / l; c.slope = (ya - yb) / l; c.vx = c.fx * c.v; c.vz = c.fz * c.v;
    // (and it leans with the road's camber)
    const w = 0.8, r = walkY(c.x - c.fz * w, c.z + c.fx * w), q = walkY(c.x + c.fz * w, c.z - c.fx * w); c.roll = U.clamp((r - q) / (2 * w), -0.35, 0.35);
  }
  function update(dt, pl, walkers) {
    const p = pl.pos; for (const t of T.tracks) {
      const L = t.cars, N = L.length; if (!N) continue;
      for (const c of L) {
        const i = Math.floor(c.s / DS) % t.n, half = c.bus ? 5.1 : 2.2; let v = Math.min(t.V[i], t.V[(i + 2) % t.n]);
        const stopAt = (d) => { if (d < 0) d = 0; v = Math.min(v, Math.sqrt(2 * DEC * d)); };
        // the one in front
        if (N > 1) { let g = 1e9, f = null; for (const o of L) if (o !== c) { const d = ((o.s - c.s) % t.len + t.len) % t.len; if (d < g) { g = d; f = o; } } g -= half + (f.bus ? 5.1 : 2.2) + 2.2; if (g < 40) v = Math.min(v, Math.sqrt(Math.max(0, f.v * f.v + 2 * DEC * Math.max(0, g))), g < 0.3 ? 0 : 99); }
        // the lights
        for (const z of t.zones) { const n = t.n, d = (((z.i0 - c.s / DS) % n + n) % n) * DS - half - 2.6, past = d < -1.4; if (d > 45 || past) continue; const f = phase(z.J), ok = f.g === z.g && f.go && !(f.amber && d > c.v * c.v / (2 * DEC)); if (!ok && d + 1.4 >= c.v * c.v / (2 * 6)) stopAt(d); }
        // people on the road ahead, and you
        const near = Math.abs(c.x - p.x) < 130 && Math.abs(c.z - p.z) < 130; if (near) {
          const see = (x, z, r) => { const dx = x - c.x, dz = z - c.z, al = dx * c.fx + dz * c.fz; if (al < half || al > 24) return; const lat = Math.abs(dx * -c.fz + dz * c.fx); if (lat < 1.15 + r) stopAt(al - half - 1.6); };
          if (Math.abs(p.y - c.y) < 1.4 && Game.state === 'play') see(p.x, p.z, 0.6); for (const w of walkers) if (w.shown && Math.abs(w.x - c.x) < 25 && Math.abs(w.z - c.z) < 25 && Math.abs(w.y - c.y) < 1.5) see(w.x, w.z, 0.35); }
        c.wait = v < 0.3 ? (c.wait || 0) + dt : 0; if (c.wait > 25) v = 2;      // (never for ever)
        c.v = v > c.v ? Math.min(v, c.v + ACC * dt) : Math.max(v, c.v - 7 * dt); c.s = (c.s + c.v * dt) % t.len; place(c);
      }
    }
    lampsUpdate(p.x, p.z);
  }
  function init(world, cars) { W = world; crossings(); hang(); for (const c of cars) place(c); console.log(`traffic: ${T.tracks.length} lines, ${cars.length} cars, ${T.junctions.length} crossings, ${T.lights.length} lights`); }
  return Object.assign(T, { add, spread, lamp, init, update, phase });
})();
