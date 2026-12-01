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
  const nearJunction = (x, z, d) => junc.some(J => Math.hypot(J.C[0] - x, J.C[1] - z) < d + Math.max(J.wA, J.wB) / 2);

  // ---------- traffic lights: the big crossings downtown, one at the right-hand kerb of every way in ----------
  // (the cars don't wait for them yet: one street has green, the other red, and the people's lamps say the opposite)
  const TL = KF['Traffic light'], dim = { red: '#5a2a2a', amber: '#5a4a2a', go: '#2a4a32' };
  const light = (lit, walk) => TL.map(p => {
    if (p.tag !== 'light' && !(p.col === 'red' && p.at[1] < 2.5)) return p;
    const on = p.at[1] > 2.5 ? p.col === lit : (walk ? p.col === 'go' : p.col === 'red');
    return on ? Object.assign({}, p, { tag: 'light' }) : Object.assign({}, p, { tag: undefined, col: dim[p.col] });
  });
  const TLg = light('go', false), TLr = light('red', true);
  let nTL = 0;
  for (const J of junc) {
    const d = districtAt(J.C[0], J.C[1]); if (!d || d.key !== 'business' || !square(J) || Math.min(J.wA, J.wB) < 10 || Math.max(J.wA, J.wB) < 13) continue;      // (where a side street meets the big ones)
    for (const A of arms(J)) {
      const [x, z] = at(J, A, A.wo / 2 + 6.6, A.w / 2 + 0.45);
      const sd = sideOf(x, z); if (!sd || !free(x, z, 0.4, { walk: 0.5 })) continue;
      const green = A.a === (J.wA >= J.wB ? 'A' : 'B');
      const y = put(green ? TLg : TLr, {}, x, z, yawTo(A.u[0], A.u[1])); note('light', x, z, yawTo(A.u[0], A.u[1]));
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
        const y = put(SCP, { paint: pick(r, SC.paints) }, x, z, yaw);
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
}
