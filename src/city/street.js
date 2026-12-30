// ============================================================
//  STREET FURNITURE — the model sheet's street pieces (models/kit-street.js), laid last, on the real map:
//  finger posts at the crossroads (one board per district, in its colour), traffic lights at the big
//  crossings downtown, shelters along the long streets, hydrants and post boxes at the kerbs, scooters
//  parked in the old town's lanes, newsstands under the stations.
// ============================================================
function streetFurniture(H) {
  const { K, W } = H, r = U.rng(2611), SP = KIT.STREET_PAL, PI = Math.PI;
  const KF = H.FURN;
  const laps = location.hash === '#laps', t0 = performance.now(), lap = (n) => laps && console.log('[street] ' + n + ' ' + Math.round(performance.now() - t0) + 'ms');
  // ---- the streets as drawn (real coordinates): carriageway width w, with its sidewalks full
  const roads = (groundRibbon.log || []).map(L => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of L.pts) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); } return Object.assign({}, L, { bb: [x0, z0, x1, z1] }); });
  const near = (P, x, z) => { let bd = 1e9, bi = 0, bu = 0; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, u = U.clamp(((x - ax) * dx + (z - az) * dz) / ((dx * dx + dz * dz) || 1), 0, 1), d = Math.hypot(ax + dx * u - x, az + dz * u - z); if (d < bd) { bd = d; bi = i; bu = u; } } return [bd, bi, bu]; };
  // on a sidewalk (and on no carriageway): the nearest street and how far from its middle
  const sideOf = (x, z) => {
    let best = null;
    for (const L of roads) {
      const m = L.full / 2 + 1; if (x < L.bb[0] - m || x > L.bb[2] + m || z < L.bb[1] - m || z > L.bb[3] + m) continue;
      const [d] = near(L.pts, x, z);
      if (d < L.w / 2 + 0.3) return null;
      if (d < L.full / 2 - 0.25 && (!best || d - L.w / 2 < best.d - best.L.w / 2)) best = { L, d };
    }
    return best;
  };
  const onStreet = (x, z, m = 0) => roads.some(L => x > L.bb[0] - L.w && x < L.bb[2] + L.w && z > L.bb[1] - L.w && z < L.bb[3] + L.w && near(L.pts, x, z)[0] < L.w / 2 + m);
  const inCut = (x, z) => Math.abs(x - VALLEY.x) < VALLEY.rimHalf + 8 && z > VALLEY.z0 - 8 && z < VALLEY.z3 + 8;
  // ---- clear of everything that stands up (collision boxes), of people and of the walkers' lines
  const G = makeGrid(16), q = [];
  for (const b of W.boxes) G.add(b, b.x0, b.z0, b.x1, b.z1);
  const P = makeGrid(16), pq = [];
  for (const n of W.npcs) {
    if (n.kind === 'stand') for (const p of n.pts) P.add({ x: p[0], z: p[1], r: 0.6 }, p[0] - 1, p[1] - 1, p[0] + 1, p[1] + 1);
    else if (n.kind === 'group') P.add({ x: n.x, z: n.z, r: 1.8 }, n.x - 2, n.z - 2, n.x + 2, n.z + 2);
    else if (n.kind === 'walk') for (const L of n.paths) for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1]; P.add({ seg: [a, b] }, Math.min(a[0], b[0]) - 1, Math.min(a[1], b[1]) - 1, Math.max(a[0], b[0]) + 1, Math.max(a[1], b[1]) + 1); }
  }
  const junc = W.junctions || [];
  const free = (x, z, rad, o = {}) => {
    if (Math.abs(walkY(x, z) - terrainAt(x, z)) > 0.18) return false;      // (nothing on a bridge: it would stand on the ground underneath, sunk into the deck)
    if (inCanal(x, z) || inCut(x, z)) return false;
    const y = terrainAt(x, z);
    for (const b of G.query(x - rad, z - rad, x + rad, z + rad, q)) if (b.x1 > x - rad && b.x0 < x + rad && b.z1 > z - rad && b.z0 < z + rad && b.y1 > y + 0.15 && b.y0 < y + (o.h ?? 3.2)) return false;
    for (const e of P.query(x - rad - 1, z - rad - 1, x + rad + 1, z + rad + 1, pq)) {
      if (e.seg) { if (segDist(e.seg, x, z) < rad + (o.walk ?? 0.8)) return false; }
      else if (Math.hypot(e.x - x, e.z - z) < rad + e.r) return false;
    }
    return true;
  };
  const solid = (...a) => { for (const b of H.solidRot(...a)) G.add(b, b.x0, b.z0, b.x1, b.z1); };
  const loc = H.local;
  const FU = W.furniture = {}, note = (k, x, z, yaw) => (FU[k] = FU[k] || []).push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, Math.round(yaw * 100) / 100]);
  const put = (parts, pal, x, z, yaw, o = {}) => { const y = o.y ?? terrainAt(x, z); H.kitPut(parts, Object.assign({}, SP, pal), x, y, z, yaw, o.sc ?? 1, o); return y; };
  const yawTo = (dx, dz) => Math.atan2(dx, dz);         // (the pieces' front is +z)
  const BANNER = { business: '#e4572e', park: '#3e8f56', market: '#e8b84a', canals: '#2f8f9d', oldtown: '#b8743a', docks: '#c4523a', lake: '#7fb7d8', obs: '#8a5a9e' };
  const centre = {}; for (const d of PLAN_REAL.districts) { let sx = 0, sz = 0; for (const [x, z] of d.ctrl) { sx += x; sz += z; } centre[d.key] = [sx / d.ctrl.length, sz / d.ctrl.length]; }
  // a junction's arms: u points away from the crossing; w its street's width, wo the other's
  const arms = (J) => { const A = [{ u: [-J.dA[0], -J.dA[1]], w: J.wA, wo: J.wB, a: 'A' }]; if (!J.T) A.push({ u: [J.dA[0], J.dA[1]], w: J.wA, wo: J.wB, a: 'A' }); A.push({ u: [J.dB[0], J.dB[1]], w: J.wB, wo: J.wA, a: 'B' }, { u: [-J.dB[0], -J.dB[1]], w: J.wB, wo: J.wA, a: 'B' }); return A; };
  const at = (J, A, along, lat) => { const n = [A.u[1], -A.u[0]]; return [J.C[0] + A.u[0] * along + n[0] * lat, J.C[1] + A.u[1] * along + n[1] * lat]; };
  const square = (J) => Math.abs(J.dA[0] * J.dB[1] - J.dA[1] * J.dB[0]) >= 0.6;
  const inIsle = H.inIsle = (x, z, m = 0) => (W.isles || []).some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + m);      // (a turning circle)
  const nearJunction = (x, z, d) => junc.some(J => Math.hypot(J.C[0] - x, J.C[1] - z) < d + Math.max(J.wA, J.wB) / 2) || inIsle(x, z, d > 5.6 ? 1 : -99);

  // ---------- traffic lights: the big crossings downtown, one at the right-hand kerb of every way in ----------
  const TL = KF['Traffic light'], dim = { red: '#5a2a2a', amber: '#5a4a2a', go: '#2a4a32' };
  // (the post with its lamps out; traffic.js lights them)
  const lampy = (p) => p.tag === 'light' || (p.col === 'red' && p.at[1] < 2.5), TLo = TL.map(p => lampy(p) ? Object.assign({}, p, { tag: undefined, col: dim[p.col] }) : p);
  Traffic.discs = TL.filter(lampy).map(p => ({ at: [p.at[0], p.at[1], p.at[2] + 0.012], col: p.col, walk: p.at[1] < 2.5, r: p.at[1] < 2.5 ? 0.075 : 0.095 }));
  let nTL = 0;
  for (const J of junc) {
    const d = districtAt(J.C[0], J.C[1]); if (!d || d.key !== 'business' || !square(J) || Math.min(J.wA, J.wB) < 10 || Math.max(J.wA, J.wB) < 13) continue;      // (where a side street meets the big ones)
    for (const A of arms(J)) {
      const [x, z] = at(J, A, A.wo / 2 + 6.6, A.w / 2 + 0.45);
      const sd = sideOf(x, z); if (!sd || !free(x, z, 0.4, { walk: 0.5 })) continue;
      const green = A.a === (J.wA >= J.wB ? 'A' : 'B');
      const y = put(TLo, {}, x, z, yawTo(A.u[0], A.u[1])); Traffic.lamp(x, y, z, yawTo(A.u[0], A.u[1]), A.u.slice()); Traffic.lights[Traffic.lights.length - 1].main = green; note('light', x, z, yawTo(A.u[0], A.u[1]));
      solid(x, z, 0, 0, 0, 0.3, 0.3, y - 1, y + 3.6, { tag: 'lamp' });
      nTL++;
    }
  }
  lap('traffic lights ' + nTL);

  // ---------- finger posts: one at a corner of most crossroads, a board for each of the nearest districts ----------
  const posts = [];
  const fingerParts = (x, z) => {
    const here = districtAt(x, z), key = here ? here.key : '';
    const dest = Object.keys(centre).filter(k => k !== key && BANNER[k]).map(k => ({ k, d: Math.hypot(centre[k][0] - x, centre[k][1] - z), a: Math.atan2(-(centre[k][1] - z), centre[k][0] - x) })).sort((a, b) => a.d - b.d);
    const pick4 = []; for (const e of dest) { if (pick4.length >= 4) break; if (pick4.every(p => Math.abs(Math.atan2(Math.sin(p.a - e.a), Math.cos(p.a - e.a))) > 0.5)) pick4.push(e); }
    const q2 = KF['Finger post'].filter(p => !p.sign && !(p.rot && p.rot[2])).map(p => p.col === 'yellow' ? Object.assign({}, p, { col: BANNER[key] || 'yellow' }) : p);      // (the pole, its foot, the ball on top in this district's colour)
    pick4.forEach((e, i) => {
      const y = 2.9 - i * 0.24, c = Math.cos(e.a), s = Math.sin(e.a), col = BANNER[e.k];
      q2.push({ s: 'box', size: [0.95, 0.19, 0.03], at: [c * 0.5, y, -s * 0.5], col, rot: [0, e.a, 0] },
        { s: 'box', size: [0.16, 0.14, 0.035], at: [c * 1.02, y, -s * 1.02], col, rot: [0, e.a, PI / 4] },
        { s: 'box', size: [0.52, 0.04, 0.042], at: [c * 0.48, y + 0.01, -s * 0.48], col: '#f4ecd8', rot: [0, e.a, 0] });      // (a white line where the name would be)
    });
    return q2;
  };
  for (const J of junc) {
    if (!square(J) || posts.some(p => Math.hypot(p[0] - J.C[0], p[1] - J.C[1]) < 70)) continue;
    const cand = []; for (const A of arms(J)) for (const sgn of [1, -1]) cand.push(at(J, A, A.wo / 2 + 7.3, sgn * (A.w / 2 + 1.1)));
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    for (const [x, z] of cand) {
      if (!sideOf(x, z) || !free(x, z, 0.5, { walk: 0.5 }) || (FU.light || []).some(l => Math.hypot(l[0] - x, l[1] - z) < 5)) continue;
      const parts = fingerParts(x, z), y = put(parts, {}, x, z, 0); note('post', x, z, 0);
      solid(x, z, 0, 0, 0, 0.26, 0.26, y - 1, y + 3.1, { tag: 'lamp' });
      posts.push([x, z]); break;
    }
  }
  lap('finger posts ' + posts.length);

  // ---------- shelters along the long streets: a roof to jump onto, a bench, people waiting ----------
  const stops = W.shelters = W.shelters || [];
  const shelter = (...a) => { for (const b of H.shelter(...a)) G.add(b, b.x0, b.z0, b.x1, b.z1); };
  const STYLE = { business: 'business', market: 'market', oldtown: 'oldtown', canals: 'canals', docks: 'docks', lake: 'lake', park: 'park', obs: 'obs' };
  for (const [key, every] of [['main', 210], ['downtown', 230], ['cross', 200], ['ring', 190], ['promenade', 180], ['docks', 220]]) {
    const rd = W.roads[key]; if (!rd) continue;
    const pts = rd.pts; let s = 0, next = every * 0.45, side = 1;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 1e-6) continue;
      const ux = (bx - ax) / l, uz = (bz - az) / l;
      for (let t = 0; t < l; t += 2) {
        if (s + t < next) continue;
        const nx = uz * side, nz = -ux * side, off = rd.width / 2 + 1.25, x = ax + ux * t + nx * off, z = az + uz * t + nz * off;
        // (a straight bit of street, on its sidewalk, clear along the whole shelter, away from the crossings)
        const j = Math.min(pts.length - 1, i + 3), k = Math.max(0, i - 2), cu = ((pts[j][0] - pts[k][0]) * ux + (pts[j][1] - pts[k][1]) * uz) / (Math.hypot(pts[j][0] - pts[k][0], pts[j][1] - pts[k][1]) || 1);
        const ok = cu > 0.995 && !nearJunction(x, z, 16) && !stops.some(p => Math.hypot(p[0] - x, p[1] - z) < 60)
          && [-2.2, 0, 2.2].every(a => { const px = x + ux * a, pz = z + uz * a; return sideOf(px, pz) && free(px, pz, 1.1, { walk: 0.3 }) && sideOf(px - nx * 0.9, pz - nz * 0.9); });
        if (!ok) { if (s + t > next + every * 0.4) { next += every; side = -side; } continue; }
        const d = districtAt(x, z);
        note('shelter', x, z, yawTo(-nx, -nz)); shelter(x, z, yawTo(-nx, -nz), STYLE[d ? d.key : ''] || 'business', r, { frame: d && d.key === 'business' ? '#2e3a4a' : '#3a4a3a' });
        next = s + t + every; side = -side;
      }
      s += l;
    }
  }
  lap('shelters ' + stops.length);

  // ---------- hydrants and post boxes at the kerbs ----------
  let nH = 0, nP = 0;
  for (const L of roads) {
    if (L.full - L.w < 4) continue;
    let s = 0, next = 18 + r() * 30, side = r() < 0.5 ? 1 : -1;
    for (let i = 0; i < L.pts.length - 1; i++) {
      const [ax, az] = L.pts[i], [bx, bz] = L.pts[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 1e-6) continue;
      const ux = (bx - ax) / l, uz = (bz - az) / l;
      while (next < s + l) {
        const t = next - s, post = r() < 0.3, nx = uz * side, nz = -ux * side, off = L.w / 2 + (post ? 0.75 : 0.5);
        const x = ax + ux * t + nx * off, z = az + uz * t + nz * off;
        next += 4;
        if (nearJunction(x, z, 9) || stops.some(p => Math.hypot(p[0] - x, p[1] - z) < 8)) continue;
        const sd = sideOf(x, z); if (!sd || Math.abs(sd.d - off) > 0.6 || !free(x, z, 0.45, { walk: 0.6 })) continue;
        const d = districtAt(x, z), k = d ? d.key : '';
        if (post) { const y = put(KF['Post box'], { yellow: k === 'oldtown' || k === 'market' ? '#f2c14e' : '#e8b030' }, x, z, yawTo(nx, nz)); solid(x, z, 0, 0, 0, 0.56, 0.4, y - 1, y + 1.7, { tag: 'crate' }); nP++; note('postbox', x, z, yawTo(nx, nz)); }
        else { const y = put(KF['Hydrant'], { red: k === 'docks' ? '#e8b030' : '#c4302b' }, x, z, yawTo(nx, nz) + (r() - 0.5)); solid(x, z, 0, 0, 0, 0.36, 0.36, y - 1, y + 0.8, { tag: 'crate' }); nH++; note('hydrant', x, z, yawTo(nx, nz)); }
        next += 45 + r() * 60; side = r() < 0.5 ? 1 : -1;
      }
      s += l;
    }
  }
  lap('hydrants ' + nH + ' post boxes ' + nP);

  // ---------- scooters parked along the old town's lanes ----------
  const SC = KIT.VEHICLES.find(v => v.name === 'Scooter'), SCP = SC.build(); let nS = 0;
  for (const L of (W.oldLanesIn || [])) {
    let s = 0, next = 10 + r() * 20;
    for (let i = 0; i < L.length - 1; i++) {
      const [ax, az] = L[i], [bx, bz] = L[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 1e-6) continue;
      const ux = (bx - ax) / l, uz = (bz - az) / l;
      while (next < s + l) {
        const t = next - s, side = r() < 0.5 ? 1 : -1, off = 1.7 + r() * 0.4, x = ax + ux * t + uz * side * off, z = az + uz * t - ux * side * off;
        next += 3;
        if (!free(x, z, 0.9, { walk: 0.4 }) || onStreet(x, z, 1.5)) continue;
        const yaw = yawTo(ux, uz) + (r() < 0.5 ? 0 : PI) + (r() - 0.5) * 0.5;
        const y = put(SCP, { paint: pick(r, SC.paints) }, x, z, yaw, { off: true });
        solid(x, z, yaw, 0, 0, 0.5, 1.6, y - 1, y + 1.05, { tag: 'crate' });
        nS++; note('scooter', x, z, yaw); next += 25 + r() * 45;
      }
      s += l;
    }
  }
  lap('scooters ' + nS);

  // ---------- newsstands under the elevated stations ----------
  let nK = 0;
  for (const st of W.stations || []) {
    if (st.under || !st.p) continue;
    const ux = st.p.dx, uz = st.p.dz, vx = -uz, vz = ux, cx = st.p.x, cz = st.p.z;
    for (const [a, b] of [[24, 12.5], [-24, -12.5], [-24, 12.5], [24, -12.5]]) {
      const x = cx + ux * a + vx * b, z = cz + uz * a + vz * b;
      if (!free(x, z, 2.2, { h: 4 })) continue;
      const yaw = yawTo(-vx * Math.sign(b), -vz * Math.sign(b)), y = put(KF['Kiosk'], { green: pick(r, ['#2f5f4a', '#2f4f6f', '#6a2f3a']), cream: '#f4ecd8' }, x, z, yaw);
      solid(x, z, yaw, 0, 0, 2.3, 1.8, y - 1, y + 2.8, { tag: 'pillar' });
      solid(x, z, yaw, 0, 1.3, 2.0, 1.0, y + 2.05, y + 2.4, { tag: 'bounce', nocam: true });       // (the awning bounces)
      { const [px, pz] = loc(x, z, yaw, 0.4, 2.3); H.standers([[px, pz, yaw + PI, y]], 'business'); }
      nK++; note('kiosk', x, z, yaw); break;
    }
  }
  lap('newsstands ' + nK);

  // ---------- paths and lanes that stop a few metres short of a street run on to its sidewalk ----------
  { let nE = 0; const _dw0 = {};
    for (const L of (groundRibbon.paths || [])) for (const end of [0, L.pts.length - 1]) {
      const E = L.pts[end], O = L.pts[end === 0 ? 1 : L.pts.length - 2], l = Math.hypot(E[0] - O[0], E[1] - O[1]); if (l < 0.5) continue;
      const ux = (E[0] - O[0]) / l, uz = (E[1] - O[1]) / l;
      // the first sidewalk straight ahead, within 14 m
      let hit = null;
      for (let t = 0.5; t <= 14 && !hit; t += 0.5) { const x = E[0] + ux * t, z = E[1] + uz * t; for (const R2 of roads) { const m = R2.full / 2; if (x < R2.bb[0] - m || x > R2.bb[2] + m || z < R2.bb[1] - m || z > R2.bb[3] + m) continue; if (near(R2.pts, x, z)[0] < R2.full / 2 - 0.4) { hit = t; break; } } }
      if (!hit || hit < 1) continue;
      if ((districtWeights(E[0], E[1], _dw0).business || 0) > 0.5) continue;      // (downtown is paved all over: its paths end at the paving)
      let ok = true; for (let t = 0.5; t < hit; t += 1) { const x = E[0] + ux * t, z = E[1] + uz * t; if (inCanal(x, z) || inCut(x, z) || G.query(x - L.w / 2, z - L.w / 2, x + L.w / 2, z + L.w / 2, q).some(b => b.x1 > x - L.w / 2 && b.x0 < x + L.w / 2 && b.z1 > z - L.w / 2 && b.z0 < z + L.w / 2 && b.y1 > terrainAt(x, z) + 0.15 && b.y0 < terrainAt(x, z) + 2)) { ok = false; break; } }
      if (!ok) continue;
      groundRibbon.noLog = true; groundRibbon(H.K.B, [[E[0] - ux * 0.6, E[1] - uz * 0.6], [E[0] + ux * (hit + 0.3), E[1] + uz * (hit + 0.3)]], L.w, L.color, L.kind, L.lift, 2); groundRibbon.noLog = false;
      nE++; note('pathrun', E[0], E[1], +hit.toFixed(1));
    }
    lap('paths run on ' + nE);
  }

  // ---------- the canal quarter's back lanes: bins by the back doors, bikes, lanterns, a bench, a small tree
  // (they ran between bare lawns) ----------
  { let nL = 0; const _dw1 = {};
    for (const L of (groundRibbon.paths || [])) {
      if (L.w < 3 || (districtWeights(L.pts[0][0], L.pts[0][1], _dw1).canals || 0) < 0.6) continue;
      let s0 = 0, next = 6 + r() * 6, k = 0;
      for (let i = 0; i < L.pts.length - 1; i++) {
        const [ax, az] = L.pts[i], [bx, bz] = L.pts[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 1e-6) continue;
        const ux = (bx - ax) / l, uz = (bz - az) / l;
        while (next < s0 + l) {
          const t = next - s0, side = (k & 1) ? 1 : -1, off = L.w / 2 + 1.3, x = ax + ux * t + uz * side * off, z = az + uz * t - ux * side * off;
          next += 3;
          if ((districtWeights(x, z, _dw1).canals || 0) < 0.6 || onStreet(x, z, 2) || (groundRibbon.paths || []).some(q => q !== L && segDist(q.pts, x, z) < q.w / 2 + 1.2) || !free(x, z, 1.1, { walk: 0.4 })) continue;
          const what = k++ % 5, along = Math.abs(ux) > Math.abs(uz);
          if (what === 0) { H.bin(x - ux * 0.4, z - uz * 0.4, '#3a4a3a'); H.bin(x + ux * 0.4, z + uz * 0.4, '#2f5f6a'); solid(x, z, 0, 0, 0, 1.4, 0.7, terrainAt(x, z) - 1, terrainAt(x, z) + 0.85, { tag: 'crate' }); }
          else if (what === 1) H.bikes(x, z, along, 3, r);
          else if (what === 2) H.lamp(x, z, { h: 3.4, color: '#2a2838' });
          else if (what === 3) H.bench(x, z, along, { color: '#7a5a3a' });
          else H.tree(x, z, { s: 0.6, h: 2.6, color: pick(r, ['#5f8f45', '#6f9a4a', '#4f7f42']), far: false });
          nL++; next += 9 + r() * 10;
        }
        s0 += l;
      }
    }
    lap('canal back lanes ' + nL);
  }

  // ---------- a double row of trees in planters along the docks road's far side, where the market's paving runs on
  // past the street to the district's edge (a broad empty band of paving) ----------
  { const PT = KF['Tree in a planter'], PL = Paint.on ? PT.filter(p => p.s === 'box') : PT, rd = W.roads.docks, _dw = {}; let nT2 = 0;      // (where the ground is the market's stone)
    if (rd) { const P = rd.pts; let s0 = 0;
      for (let i = 0; i < P.length - 1; i++) {
        const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 1e-6) continue;
        const ux = (bx - ax) / l, uz = (bz - az) / l, nx = uz, nz = -ux;      // (the east side, away from the market)
        for (let t = (14 - s0 % 14) % 14; t < l; t += 14) {
          const sAt = s0 + t, cx = ax + ux * t, cz = az + uz * t;
          for (const [row, off] of [[0, rd.width / 2 + 3.5 + 4], [1, rd.width / 2 + 3.5 + 13]]) {
            const x = cx + nx * off, z = cz + nz * off;
            if ((districtWeights(x, z, _dw).market || 0) < 0.7 || onStreet(x, z, 3) || !free(x, z, 1.6, { walk: 0.6 })) continue;
            const leaf = pick(r, ['#5a9a52', '#4f8a4a', '#6aa85a']), y = put(PL, { leaf }, x, z, 0, { y: terrainAt(x, z) });
            if (Paint.on) H.tree(x, z, { y: y + 0.62, s: 0.62, h: 4.0, r: 2.7, color: leaf });      // (a painted crown like every other tree's: the model's was three green lumps)
            solid(x, z, 0, 0, 0, 1.4, 1.4, y - 0.5, y + 0.6, { tag: 'ledge' });
            solid(x, z, 0, 0, 0, 0.3, 0.3, y + 0.6, y + 3, { tag: 'tree' });
            for (const [p0, p1] of [[[-0.66, 0.66], [0.66, 0.66]], [[-0.66, -0.66], [0.66, -0.66]]]) K.rail([[x + p0[0], y + 0.69, z + p0[1]], [x + p1[0], y + 0.69, z + p1[1]]], { hidden: true });
            // a bench between the trees of the first row, looking at the street
            if (row === 0 && (sAt / 14 | 0) % 2) { const bx2 = x - ux * 7, bz2 = z - uz * 7; if (free(bx2, bz2, 1.2, { walk: 0.6 })) H.bench(bx2, bz2, Math.abs(ux) > Math.abs(uz), { color: '#7a5a3a' }); }
            nT2++;
          }
        }
        s0 += l;
      }
    }
    lap('market avenue ' + nT2);
  }

  // ---------- the beach: parasols with towels and people lying in the sun, lifeguard chairs, an ice-cream stand ----------
  // (the lakeshore was laid out for the old map: on the compact one its beach was a broad empty strip of sand)
  const CAFE = KF['Café table'], PARA = CAFE.filter(p => p.at[1] >= 1 && p.col !== 'blue' && !(p.col === 'iron' && p.size[0] === 0.03));
  const wallZ = (x) => shoreZ(x) - 20.4, onBeach = (x, z) => x > LIDO.x1 + 6 && x < 75 && z > wallZ(x) + 3 && z < shoreZ(x) - 4 && Math.abs(x + 360) > 9 && !Gracht.mouth(x, 5);
  const lying = [], STRIPES = ['#e4572e', '#f2c14e', '#2f8f9d', '#d9779a', '#3e8f56', '#f4ecd8', '#7fb7d8'];
  let nP2 = 0;
  for (let x = LIDO.x1 + 10; x < 70; x += 7 + r() * 9) {
    const z = wallZ(x) + 4 + r() * 13; if (!onBeach(x, z) || !free(x, z, 2.2)) continue;
    const y = terrainAt(x, z); if (y < 0.4) continue;
    const yaw = r() * 6.28, col = pick(r, STRIPES);
    put(PARA, { red: col, cream: '#f4ecd8', wood: '#d9d4c8' }, x, z, yaw, { y: y - 0.25 });
    solid(x, z, 0, 0, 0, 2.0, 2.0, y + 1.95, y + 2.37, { tag: 'bounce', nocam: true });
    const nT = 1 + (r() < 0.6 ? 1 : 0);
    for (let k = 0; k < nT; k++) {
      const [tx, tz] = loc(x, z, yaw, (k - (nT - 1) / 2) * 1.2 + 0.2, 0.9), tc = pick(r, STRIPES);
      put([{ s: 'box', size: [0.95, 0.03, 1.9], at: [0, 0.02, 0], col: tc }, { s: 'box', size: [0.95, 0.035, 0.25], at: [0, 0.025, 0.6], col: '#f4ecd8' }], {}, tx, tz, yaw, { y, outline: 0 });
      if (r() < 0.7) lying.push([tx, tz, yaw + PI, y, 'ground']);
    }
    nP2++;
  }
  if (lying.length) H.standers(lying, 'lake');
  // lifeguard chairs: a tall white seat on legs (the seat is a ledge), a red-and-white flag
  for (const x0 of [-300, -95, 30]) {
    let x = x0, z = wallZ(x) + 9; for (let k = 0; k < 6 && !free(x, z, 1.6); k++) x += 5;
    if (!onBeach(x, z) || !free(x, z, 1.6)) continue;
    const y = terrainAt(x, z), yaw = yawTo(0, 1), legs = [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]];
    const q2 = legs.map(([a, b]) => ({ s: 'box', size: [0.12, 2.3, 0.12], at: [a, 1.15, b], col: '#f4ecd8', rot: [b * 0.08, 0, -a * 0.08] }));
    q2.push({ s: 'box', size: [1.7, 0.1, 1.7], at: [0, 2.3, 0], col: '#f4ecd8' }, { s: 'box', size: [0.9, 0.08, 0.7], at: [0, 2.75, 0], col: '#e4572e' }, { s: 'box', size: [0.9, 0.7, 0.08], at: [0, 3.1, -0.35], col: '#e4572e' },
      { s: 'box', size: [0.08, 1.0, 0.08], at: [-0.42, 2.8, -0.35], col: '#f4ecd8' }, { s: 'box', size: [0.08, 1.0, 0.08], at: [0.42, 2.8, -0.35], col: '#f4ecd8' },
      { s: 'cyl', size: [0.03, 0.03, 2.2], at: [0.8, 3.4, 0.8], col: '#2a2838', seg: 5 }, { s: 'box', size: [0.03, 0.45, 0.7], at: [0.8, 4.25, 1.15], col: '#e4572e' }, { s: 'box', size: [0.032, 0.22, 0.7], at: [0.8, 4.25, 1.15], col: '#f4ecd8' });
    for (let k = 0; k < 4; k++) q2.push({ s: 'box', size: [0.08, 0.06, 0.9], at: [0.75, 0.5 + k * 0.45, 0.95], col: '#f4ecd8', rot: [-0.5, 0, 0] });
    put(q2, {}, x, z, yaw, { y });
    solid(x, z, yaw, 0, 0, 1.7, 1.7, y + 2.2, y + 2.35, { tag: 'ledge' });
    for (const [a, b] of legs) solid(x, z, yaw, a, b, 0.16, 0.16, y - 1, y + 2.2, { tag: 'pillar' });
    { const [px, pz] = loc(x, z, yaw, 0, 0.05); H.standers([[px, pz, yaw, y + 2.8, 'sit']], 'lake'); }
    note('lifeguard', x, z, yaw);
  }
  // ice cream: the newsstand by the sea wall, people waiting
  for (const x0 of [-250, -40]) {
    let x = x0, z = wallZ(x) + 4.5; for (let k = 0; k < 6 && !free(x, z, 2.2, { h: 4 }); k++) x += 6;
    if (!onBeach(x, z + 1) || !free(x, z, 2.2, { h: 4 })) continue;
    // (its back, to the promenade, carries the menu: three cones on a cream board)
    const menu = [{ s: 'box', size: [1.5, 1.0, 0.05], at: [0, 1.35, -0.88], col: '#f4ecd8' }];
    ['#f2c14e', '#d9779a', '#8a5a3a'].forEach((c, i) => menu.push({ s: 'sph', size: [0.13], at: [-0.45 + i * 0.45, 1.5, -0.92], col: c, seg: 6 }, { s: 'cone', size: [0.1, 0.32], at: [-0.45 + i * 0.45, 1.24, -0.92], col: '#c9a24a', seg: 5, rot: [PI, 0, 0] }));
    const yaw = yawTo(0, 1), y = put(KF['Kiosk'].concat(menu), { green: '#d9779a', cream: '#f4ecd8', red: '#f2c14e' }, x, z, yaw, { y: terrainAt(x, z) });
    solid(x, z, yaw, 0, 0, 2.3, 1.8, y - 1, y + 2.8, { tag: 'pillar' });
    solid(x, z, yaw, 0, 1.3, 2.0, 1.0, y + 2.05, y + 2.4, { tag: 'bounce', nocam: true });
    const q3 = []; for (let k = 0; k < 3; k++) { const [px, pz] = loc(x, z, yaw, 0.3 - k * 0.15, 2.2 + k * 0.8); q3.push([px, pz, yaw + PI, y]); }
    H.standers(q3, 'lake'); note('icecream', x, z, yaw);
  }
  lap('beach parasols ' + nP2);
  // the green on the tunnel mouths' roofs (metro.js laid the lawn, before there were trees to plant)
  for (const [x, y, z, s] of W.lateBushes || []) H.put(H.SH.ICO, x, y + s * 0.5, z, s * 1.25, s * 0.9, s * 1.2, pick(H.rngGreen || (H.rngGreen = U.rng(88)), ['#5a8f4a', '#4f8545', '#66984e']), 'flat', 0, x * 3.1);
  for (const [x, y, z] of W.lateTrees || []) H.tree(x, z, { y, h: 3, r: 2.1 });
  streetDetails(H, { roads, sideOf, free, solid, near, nearJunction, onStreet, inCut, loc, G }); lap('details'); if (Paint.on) { Night.spill(H, { roads, sideOf, near }); lap('light from the shops'); }
}
