// ============================================================
//  SKATER — how you look. Soft shapes modelled in rings (one mesh per joint of the Rig in characters.js, whose poses move
//  them), a drawn face with moods, hair in locks, a scarf whose ends fly behind you, and a few outfits to choose from
//  (pause menu; remembered). Sizes in metres; every part is drawn round its joint: +y up, +z forwards, +x her left.
// ============================================================
const Skater = (() => {
  const PI = Math.PI, _v = V3(), _a = V3(), _b = V3(), _n = V3(), _c = new THREE.Color(), _q = new THREE.Quaternion();
  let mat = null; const M = () => { if (!mat) { mat = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: G.grad, side: THREE.DoubleSide }); mat.userData.paint = 15; } return mat; };
  // ---------- a lump of clay: rings, balls and locks gathered into one mesh ----------
  function clay() {
    const pos = [], nor = [], col = [];
    // a grid of points [u][v] → smooth normals, a colour per band of rows
    const grid = (P, colour, wrap, flip) => {
      const R = P.length, S = P[0].length, N = P.map(r => r.map(() => [0, 0, 0])), ix = (j) => wrap ? (j + S) % S : U.clamp(j, 0, S - 1);
      for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = P[Math.max(0, i - 1)][j], b = P[Math.min(R - 1, i + 1)][j], c = P[i][ix(j - 1)], d = P[i][ix(j + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 1e-9) { const o = i === 0 ? 1 : R - 2, q = P[o][0], z = P[i][0]; n = [z[0] - q[0], z[1] - q[1], z[2] - q[2]]; l = Math.hypot(...n) || 1; N[i][j] = n.map(v => v / l * (flip ? -1 : 1)); } else N[i][j] = n.map(v => v / l); if (flip) N[i][j] = N[i][j].map(v => -v); }
      for (let i = 0; i < R - 1; i++) { const cc = _c.set(typeof colour === 'function' ? colour(i) : Array.isArray(colour) ? colour[Math.min(i, colour.length - 1)] : colour), r = cc.r, g = cc.g, b = cc.b; for (let j = 0; j < (wrap ? S : S - 1); j++) { const k = ix(j + 1); for (const [p, q] of flip ? [[i, j], [i, k], [i + 1, j], [i + 1, j], [i, k], [i + 1, k]] : [[i, j], [i + 1, j], [i, k], [i, k], [i + 1, j], [i + 1, k]]) { pos.push(...P[p][q]); nor.push(...N[p][q]); col.push(r, g, b); } } }
    };
    const K = {
      // rings up the y axis: [y, half width, half depth, centre x, centre z, squareness]
      loft(rings, colour, seg = 18) { const P = rings.map(([y, rx, rz, ox = 0, oz = 0, sq = 0]) => Array.from({ length: seg }, (_, j) => { const a = j / seg * 2 * PI, c = Math.sin(a), s = Math.cos(a), e = 1 - sq * 0.55; return [ox + Math.sign(c) * Math.pow(Math.abs(c), e) * rx, y, oz + Math.sign(s) * Math.pow(Math.abs(s), e) * rz]; })); const up = rings[rings.length - 1][0] > rings[0][0]; grid(P, colour, true, up); return K; },
      // the same along z: [z, half width, half height, centre y, squareness, centre x]
      loftZ(rings, colour, seg = 14) { const P = rings.map(([z, rx, ry, oy = 0, sq = 0, ox = 0]) => Array.from({ length: seg }, (_, j) => { const a = j / seg * 2 * PI, c = Math.sin(a), s = Math.cos(a), e = 1 - sq * 0.55; return [ox + Math.sign(c) * Math.pow(Math.abs(c), e) * rx, oy + Math.sign(s) * Math.pow(Math.abs(s), e) * ry, z]; })); grid(P, colour, true, rings[rings.length - 1][0] < rings[0][0]); return K; },
      ball(x, y, z, rx, ry, rz, colour, seg = 12) { const n = 7, R = []; for (let i = 0; i <= n; i++) { const t = i / n * PI; R.push([y - Math.cos(t) * ry, Math.sin(t) * rx, Math.sin(t) * rz, x, z]); } return K.loft(R, colour, seg); },
      // a tapering lock along a bend a → b → c, r0 wide at the root, r1 at the tip, flattened by f
      lock(a, b, c, r0, r1, colour, f = 0.6, face = [0, 0, 0]) { const n = 7, P = []; const A = _a.fromArray(a).clone(), B = _b.fromArray(b).clone(), C = _v.fromArray(c).clone(), O = new THREE.Vector3().fromArray(face); for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(B, 2 * t * (1 - t)).addScaledVector(C, t * t), d = B.clone().sub(A).multiplyScalar(1 - t).add(C.clone().sub(B).multiplyScalar(t)).normalize(), o = p.clone().sub(O).normalize(), w = d.clone().cross(o).normalize(), h = w.clone().cross(d).normalize(), r = U.lerp(r0, r1, Math.pow(t, 1.5)) * (i === 0 ? 0.55 : i === n ? 0.12 : 1); P.push(Array.from({ length: 8 }, (_, j) => { const q = j / 8 * 2 * PI; return p.clone().addScaledVector(w, Math.cos(q) * r).addScaledVector(h, Math.sin(q) * r * f).toArray(); })); } grid(P, colour, true, true); return K; },
      disc(x, y, z, r, n, colour, seg = 18) { const N = _n.fromArray(n).normalize().clone(); _q.setFromUnitVectors(V3(0, 0, 1), N); const c = _c.set(colour), P = (a, q) => V3(Math.cos(a) * q, Math.sin(a) * q, 0).applyQuaternion(_q).add(V3(x, y, z)).toArray(); for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI, b = (i + 1) / seg * 2 * PI; pos.push(...P(0, 0), ...P(a, r), ...P(b, r)); for (let k = 0; k < 3; k++) { nor.push(N.x, N.y, N.z); col.push(c.r, c.g, c.b); } } return K; },
      // the sheet of hair on the skull: rows from the crown down, each reaching round from the back by an angle
      shell(rows, colour, seg = 16) { grid(rows.map(([y, rx, rz, half, oz = 0]) => Array.from({ length: seg + 1 }, (_, j) => { const a = PI + (j / seg * 2 - 1) * half; return [Math.sin(a) * rx, y, oz + Math.cos(a) * rz]; })), colour, false, false); return K; },
      // a band round an axle along x, at (y, z): from [x, radius] to [x, radius]
      axle([x0, r0], [x1, r1], y, z, colour, seg = 14) { const P = [[x0, r0], [x1, r1]].map(([x, r]) => Array.from({ length: seg }, (_, j) => { const a = j / seg * 2 * PI; return [x, y + Math.cos(a) * r, z + Math.sin(a) * r]; })); const k = pos.length; grid(P, colour, true, false); const dx = x1 - x0, dr = r1 - r0, l = Math.hypot(dx, dr) || 1; for (let i = k; i < pos.length; i += 3) { const c = (pos[i + 1] - y), s = (pos[i + 2] - z), q = Math.hypot(c, s) || 1; nor[i] = -dr / l; nor[i + 1] = c / q * dx / l; nor[i + 2] = s / q * dx / l; } return K; },
      wrap(P, colour) { grid(P, colour, true, false); return K; },
      // an open sheet of points; an oval lying on a surface at p with normal n; a ring the same way (spectacles)
      sheet(P, colour) { grid(P, colour, false, false); return K; },
      oval(p, n, rx, ry, colour, seg = 10) { const N = _n.fromArray(n).normalize(), X = [N.z, 0, -N.x], c = _c.set(colour), P = (a) => [p[0] + X[0] * Math.cos(a) * rx, p[1] + Math.sin(a) * ry, p[2] + X[2] * Math.cos(a) * rx]; for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI, b = (i + 1) / seg * 2 * PI; pos.push(...p, ...P(a), ...P(b)); for (let k = 0; k < 3; k++) { nor.push(N.x, N.y, N.z); col.push(c.r, c.g, c.b); } } return K; },
      ring(p, n, rx, ry, w, colour, seg = 14) { const N = _n.fromArray(n).normalize(), X = [N.z, 0, -N.x], c = _c.set(colour), P = (a, k) => [p[0] + X[0] * Math.cos(a) * (rx + k), p[1] + Math.sin(a) * (ry + k), p[2] + X[2] * Math.cos(a) * (rx + k)]; for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI, b = (i + 1) / seg * 2 * PI; pos.push(...P(a, -w), ...P(a, w), ...P(b, w), ...P(a, -w), ...P(b, w), ...P(b, -w)); for (let k = 0; k < 6; k++) { nor.push(N.x, N.y, N.z); col.push(c.r, c.g, c.b); } } return K; },
      join(o, m) { const q = o.raw(), nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < q.pos.length; i += 3) { _v.set(q.pos[i], q.pos[i + 1], q.pos[i + 2]).applyMatrix4(m); pos.push(_v.x, _v.y, _v.z); _v.set(q.nor[i], q.nor[i + 1], q.nor[i + 2]).applyMatrix3(nm).normalize(); nor.push(_v.x, _v.y, _v.z); col.push(q.col[i], q.col[i + 1], q.col[i + 2]); } return K; },
      raw: () => ({ pos, nor, col }),
      geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; },
      mesh() { const m = new THREE.Mesh(K.geo(), M()); m.layers.enable(2); return m; },
    };
    return K;
  }

  // ---------- the outfits ----------
  const LOOKS = [
    { id: 'scarf', name: 'Mustard scarf', skin: '#dba27c', hair: '#33261f', eye: '#5a3a22', style: 'bun', top: 'jacket', c1: '#5f9a90', c2: '#4c7f77', trim: '#e0a93e', shirt: '#f0e8d6', legs: 'baggy', l1: '#3c4156', l2: '#33374a', boot: '#f2ead8', toe: '#cf8a45', wheel: '#e4572e', hub: '#f2ead8', scarf: '#e0a93e', wing: 'pine', helmet: ['#f2ead8', '#e4572e', '#3c4156'] },
    { id: 'rain', name: 'Yellow raincoat', skin: '#f0c6a2', hair: '#b5562c', eye: '#3f6f5a', style: 'bob', top: 'coat', c1: '#f0bf3f', c2: '#d9a12c', trim: '#2f5f7a', shirt: '#e9e4d6', legs: 'baggy', l1: '#2f5f7a', l2: '#264f66', boot: '#c4452e', toe: '#f2ead8', wheel: '#f0bf3f', hub: '#2f5f7a', wing: 'sunset', helmet: ['#2f5f7a', '#f0bf3f', '#f2ead8'] },
    { id: 'bus', name: 'Night bus', skin: '#8a5638', hair: '#1c1720', eye: '#2a1a14', style: 'short', top: 'jacket', c1: '#7a4a94', c2: '#623a7a', trim: '#7fd3e8', shirt: '#efeaf5', legs: 'baggy', l1: '#23222e', l2: '#1b1a24', boot: '#efeaf5', toe: '#7fd3e8', wheel: '#ff5a96', hub: '#efeaf5', phones: '#7fd3e8', wing: 'plum', helmet: ['#2b2938', '#7fd3e8', '#7fd3e8'] },
    { id: 'summer', name: 'Summer day', skin: '#c98a5e', hair: '#241a18', eye: '#4a2f1c', style: 'curls', top: 'tee', c1: '#f4efe2', c2: '#e4572e', trim: '#e4572e', shirt: '#f4efe2', legs: 'shorts', l1: '#4f7fa3', l2: '#3f6a8a', sock: '#f4efe2', boot: '#3e8f86', toe: '#f4efe2', wheel: '#e8b84a', hub: '#e4572e', wing: 'lake', helmet: ['#3e8f86', '#f4efe2', '#e4572e'] },
    { id: 'puffer', name: 'Red puffer', skin: '#e8b48e', hair: '#d9ab5c', eye: '#3a6a94', style: 'long', top: 'puffer', c1: '#d2452f', c2: '#b53826', trim: '#f2ead8', shirt: '#2a2f45', legs: 'baggy', l1: '#6d6350', l2: '#5c5343', boot: '#2a2f45', toe: '#d2452f', wheel: '#f2ead8', hub: '#d2452f', glove: '#2a2f45', wing: 'sunset', helmet: ['#2f6f9d', '#f2ead8', '#d2452f'] },
  ];

  // ---------- the face: drawn, one picture per mood ----------
  const FW = 1.86, FY0 = -0.175, FY1 = 0.125;      // (its patch of the head: radians round, metres up)
  function faces(L) {
    const draw = (mood) => canvasTex(256, 212, (x) => {
      x.clearRect(0, 0, 256, 212); x.lineCap = 'round'; x.lineJoin = 'round'; const ink = '#1d1620', EY = 97, EX = 49;
      const dark = '#' + new THREE.Color(L.skin).multiplyScalar(0.62).getHexString(), lip = '#' + new THREE.Color(L.skin).lerp(new THREE.Color('#a8323a'), 0.6).getHexString(), brow = '#' + new THREE.Color(L.hair).multiplyScalar(0.8).getHexString();
      // cheeks
      x.fillStyle = 'rgba(232,84,84,.26)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(128 + s * 68, 133, 17, 11, 0, 0, 7); x.fill(); }
      const wide = mood === 'shock' ? 1.18 : mood === 'smug' ? 0.72 : mood === 'mega' ? 1.05 : 1, shut = mood === 'blink', arc = mood === 'grin';
      for (const s of [-1, 1]) {
        const cx = 128 + s * EX, rx = 16.5, ry = 23 * wide;
        if (shut || arc) { x.strokeStyle = ink; x.lineWidth = 6.5; x.beginPath(); if (arc) x.arc(cx, EY + 9, 15, 1.12 * PI, 1.88 * PI); else x.arc(cx, EY - 6, 16, 0.14 * PI, 0.86 * PI); x.stroke(); x.lineWidth = 4; x.beginPath(); const ty = arc ? EY + 2 : EY + 2; x.moveTo(cx + s * 14, ty); x.lineTo(cx + s * 21, ty + (arc ? 2 : -4)); x.stroke(); }
        else {
          x.save(); x.beginPath(); x.ellipse(cx, EY, rx, ry, 0, 0, 7); x.fillStyle = '#fffdf8'; x.fill(); x.clip();
          const ir = mood === 'shock' ? 8 : 12.5, ix = cx - s * 1.5, iy = EY + 2; x.fillStyle = L.eye; x.beginPath(); x.ellipse(ix, iy, ir, ir * 1.35, 0, 0, 7); x.fill(); x.fillStyle = '#120c12'; x.beginPath(); x.ellipse(ix, iy, ir * 0.56, ir * 0.8, 0, 0, 7); x.fill();
          x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(ix, iy + ir * 0.85, ir * 0.62, ir * 0.42, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ix + 4.5, iy - 7, 4.4, 0, 7); x.fill();
          x.fillStyle = 'rgba(40,20,50,.26)'; x.fillRect(cx - 20, EY - ry, 40, 8); x.restore();
          // the upper lid, thick, flicked out at the corner
          x.strokeStyle = ink; x.lineWidth = 6; x.beginPath(); x.ellipse(cx, EY, rx, ry, 0, 1.08 * PI, 1.92 * PI); x.stroke(); x.lineWidth = 4.5; x.beginPath(); x.moveTo(cx + s * 15, EY - ry * 0.36); x.lineTo(cx + s * 22, EY - ry * 0.62); x.stroke(); x.lineWidth = 2; x.globalAlpha = 0.55; x.beginPath(); x.ellipse(cx, EY, rx, ry, 0, 0.2 * PI, 0.8 * PI); x.stroke(); x.globalAlpha = 1;
          if (mood === 'smug') { x.fillStyle = L.skin; }
        }
        // brows
        const up = { shock: -10, mega: -6, grin: -4, worried: -2, smug: s > 0 ? -7 : 3 }[mood] || 0, tilt = { worried: -7, smug: s > 0 ? 3 : 5 }[mood] || 2; x.strokeStyle = brow; x.lineWidth = 6.5; x.beginPath(); x.moveTo(cx - s * 14, 60 + up + (tilt < 0 ? tilt : 1)); x.quadraticCurveTo(cx + s * 4, 54 + up, cx + s * 19, 61 + up + (tilt < 0 ? 3 : 0)); x.stroke();
      }
      // nose, mouth
      x.strokeStyle = dark; x.lineWidth = 3; x.beginPath(); x.moveTo(125, 128); x.quadraticCurveTo(129, 132, 134, 128); x.stroke(); const my = 157; x.strokeStyle = ink;
      if (mood === 'grin' || mood === 'mega') { const w = mood === 'mega' ? 25 : 20, h = mood === 'mega' ? 27 : 19; x.beginPath(); x.moveTo(128 - w, my - 6); x.quadraticCurveTo(128, my - 1, 128 + w, my - 6); x.quadraticCurveTo(128 + w * 0.7, my + h, 128, my + h); x.quadraticCurveTo(128 - w * 0.7, my + h, 128 - w, my - 6); x.closePath(); x.fillStyle = '#7a2433'; x.fill(); x.save(); x.clip(); x.fillStyle = '#fff'; x.fillRect(100, my - 8, 56, 9); x.fillStyle = '#e8737a'; x.beginPath(); x.ellipse(128, my + h, 13, 9, 0, 0, 7); x.fill(); x.restore(); x.lineWidth = 3.5; x.stroke(); }
      else if (mood === 'shock' || mood === 'talk') { x.fillStyle = '#7a2433'; x.beginPath(); x.ellipse(128, my + 3, mood === 'shock' ? 10 : 9, mood === 'shock' ? 14 : 8, 0, 0, 7); x.fill(); x.lineWidth = 3.5; x.stroke(); }
      else if (mood === 'worried') { x.lineWidth = 4.5; x.beginPath(); x.moveTo(114, my + 3); x.quadraticCurveTo(128, my - 7, 142, my + 3); x.stroke(); }
      else if (mood === 'smug') { x.lineWidth = 4.5; x.beginPath(); x.moveTo(113, my); x.quadraticCurveTo(132, my + 8, 147, my - 7); x.stroke(); }
      else { x.lineWidth = 4.5; x.beginPath(); x.moveTo(112, my - 2); x.quadraticCurveTo(128, my + 10, 144, my - 2); x.stroke(); x.strokeStyle = lip; x.lineWidth = 2.5; x.globalAlpha = 0.6; x.beginPath(); x.moveTo(121, my + 12); x.quadraticCurveTo(128, my + 15, 135, my + 12); x.stroke(); x.globalAlpha = 1; }
    }).tex;
    const o = {}; for (const m of ['neutral', 'talk', 'grin', 'mega', 'shock', 'smug', 'worried', 'blink']) o[m] = draw(m); return o;
  }

  // ---------- the body ----------
  const HEAD = [[-0.212, 0.012, 0.012, 0, 0.055], [-0.207, 0.05, 0.05, 0, 0.055], [-0.186, 0.095, 0.095, 0, 0.044], [-0.148, 0.135, 0.139, 0, 0.026], [-0.10, 0.163, 0.170, 0, 0.012], [-0.045, 0.181, 0.187, 0, 0.004], [0.015, 0.189, 0.194], [0.075, 0.186, 0.192], [0.13, 0.166, 0.174, 0, -0.004], [0.172, 0.127, 0.134, 0, -0.008], [0.197, 0.078, 0.082, 0, -0.01], [0.207, 0.012, 0.012, 0, -0.01]];
  function headAt(y) { for (let i = 0; i < HEAD.length - 1; i++) if (y <= HEAD[i + 1][0]) { const a = HEAD[i], b = HEAD[i + 1], t = U.clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [U.lerp(a[1], b[1], t), U.lerp(a[2], b[2], t), U.lerp(a[4] || 0, b[4] || 0, t)]; } return [0.01, 0.01, 0]; }
  function facePatch() {
    const nx = 18, ny = 12, pos = [], uv = [], nor = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, y = U.lerp(FY0, FY1, v), a = (u - 0.5) * FW, [rx, rz, oz] = headAt(y), k = 1.012; pos.push(Math.sin(a) * rx * k, y, oz + Math.cos(a) * rz * k); nor.push(Math.sin(a), 0, Math.cos(a)); uv.push(u, v); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1; idx.push(a, b, c, b, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  function hairOn(K, L) {
    const h = L.hair, h2 = '#' + new THREE.Color(L.hair).lerp(new THREE.Color('#ffffff'), 0.09).getHexString(), covered = L.beanie || L.helmet, k = 1.075;
    const row = (y, half, s = k, dz = 0) => { const [rx, rz, oz] = headAt(y); return [y * (y > 0 ? 1.06 : 1), rx * s, rz * s, half, oz + dz]; };
    const cap = (low, wide = 1) => { const R = [[0.224, 0.01, 0.01, PI, -0.01], [0.214, 0.08, 0.084, PI, -0.01], row(0.172, PI), row(0.14, 2.52), row(0.10, 2.22), row(0.05, 1.98), row(0, 1.86), row(-0.05, 1.8)]; for (let y = -0.09; y >= low; y -= 0.035) { const f = (-0.05 - y) / 0.2, [rx, rz, oz] = headAt(Math.max(y, -0.11)); R.push([y, rx * (k + f * 0.5 * wide), rz * (k + f * 0.4 * wide), 1.72 - f * 0.25, oz - 0.006]); } K.shell(R, h, 22); };
    const under = (S) => { for (const [x0, x1, y1, w] of S) K.lock([x0, 0.15, 0.15], [(x0 + x1) / 2, 0.105, 0.196], [x1, y1, headAt(y1)[2] + Math.sqrt(Math.max(0, 1 - (x1 / headAt(y1)[0]) ** 2)) * headAt(y1)[1] * 1.06 + 0.008], w, 0.006, x0 < 0 ? h : h2, 0.4); };      // (what looks out from under the rim)
    const fringe = (S) => { if (covered) return; for (const [x0, x1, y1, r] of S) K.lock([x0 * 0.5, 0.205, 0.06], [(x0 + x1) * 0.55, 0.19, 0.205], [x1, y1, headAt(y1)[2] + Math.sqrt(Math.max(0, 1 - (x1 / headAt(y1)[0]) ** 2)) * headAt(y1)[1] * 1.06 + 0.012], r, 0.008, x0 < 0 ? h : h2, 0.5); };
    if (L.style === 'bun') { cap(-0.13, 0.3); if (!covered) { fringe([[-0.05, -0.155, 0.035, 0.052], [-0.03, -0.095, 0.075, 0.05], [0.0, -0.02, 0.088, 0.045], [0.05, 0.10, 0.07, 0.055], [0.07, 0.165, 0.02, 0.05]]); K.ball(0, 0.225, -0.135, 0.092, 0.085, 0.088, h); K.lock([-0.04, 0.26, -0.08], [0.02, 0.33, -0.15], [0.08, 0.22, -0.2], 0.035, 0.01, h2, 0.6, [0, 0.22, -0.13]); K.loft([[0.16, 0.06, 0.055, 0, -0.118], [0.178, 0.064, 0.06, 0, -0.125]], L.trim, 14); } else { under([[-0.05, -0.13, 0.06, 0.036], [0.05, 0.12, 0.065, 0.036]]); K.ball(0, -0.135, -0.215, 0.075, 0.068, 0.07, h); K.lock([-0.04, -0.12, -0.2], [0.03, -0.1, -0.3], [0.06, -0.19, -0.24], 0.03, 0.01, h2, 0.6, [0, -0.135, -0.215]); K.ball(0, -0.118, -0.172, 0.05, 0.045, 0.022, L.trim); } for (const s of [-1, 1]) K.lock([s * 0.17, 0.03, 0.06], [s * 0.212, -0.07, 0.075], [s * 0.168, -0.16, 0.085], 0.024, 0.005, h2, 0.5); K.lock([0.05, -0.1, -0.17], [0.07, -0.17, -0.2], [0.03, -0.24, -0.17], 0.03, 0.005, h, 0.5); K.lock([-0.06, -0.1, -0.165], [-0.09, -0.18, -0.19], [-0.05, -0.22, -0.17], 0.028, 0.005, h2, 0.5); }
    else if (L.style === 'bob') { cap(-0.215, 1); if (covered) under([[-0.07, -0.13, 0.045, 0.03], [-0.03, -0.06, 0.052, 0.032], [0.03, 0.03, 0.05, 0.032], [0.07, 0.125, 0.042, 0.03]]); fringe([[-0.06, -0.15, 0.055, 0.056], [-0.035, -0.085, 0.052, 0.05], [0, -0.01, 0.058, 0.05], [0.035, 0.07, 0.05, 0.05], [0.06, 0.145, 0.05, 0.056]]); for (const s of [-1, 1]) { K.lock([s * 0.17, 0.08, 0.075], [s * 0.232, -0.06, 0.09], [s * 0.2, -0.215, 0.10], 0.045, 0.012, s > 0 ? h2 : h, 0.55); K.lock([s * 0.19, 0.05, -0.02], [s * 0.24, -0.09, -0.02], [s * 0.225, -0.24, 0.02], 0.055, 0.014, h, 0.5); } }
    else if (L.style === 'long') { cap(-0.18, 0.4); if (!covered) fringe([[-0.05, -0.15, 0.04, 0.055], [0.05, 0.15, 0.04, 0.055], [0.01, 0.06, 0.075, 0.05]]); else for (const s of [-1, 1]) K.lock([s * 0.05, 0.13, 0.17], [s * 0.12, 0.10, 0.178], [s * 0.178, -0.01, 0.105], 0.034, 0.008, h2, 0.5); for (const s of [-1, 1]) { K.lock([s * 0.18, 0.04, 0.05], [s * 0.25, -0.15, 0.08], [s * 0.15, -0.37, 0.13], 0.05, 0.012, s > 0 ? h2 : h, 0.5); } for (let i = -2; i <= 2; i++) K.lock([i * 0.065, -0.02, -0.185 + Math.abs(i) * 0.02], [i * 0.09, -0.22, -0.25 + Math.abs(i) * 0.02], [i * 0.085, -0.43 + Math.abs(i) * 0.03, -0.215], 0.062, 0.016, i % 2 ? h2 : h, 0.55); }
    else if (L.style === 'curls') { cap(-0.08, 0.2); const r = U.rng(77); for (let i = 0; i < 46; i++) { const t = Math.acos(1 - 1.35 * (i + 0.5) / 46), a = i * 2.39996, x = Math.sin(t) * Math.sin(a), y = Math.cos(t), z = Math.sin(t) * Math.cos(a); if (z > 0.55 && y < 0.62) continue; if (y < -0.12 && z > -0.1 || covered) continue; const q = 0.052 + r() * 0.026; K.ball(x * 0.215, y * 0.225 + 0.02, z * 0.215 - 0.012, q, q, q, r() < 0.4 ? h2 : h, 9); } if (covered) for (let i = 0; i < 22; i++) { const a = PI + (i % 11 - 5) * 0.36, low = i > 10, q = 0.04 + r() * 0.018, R = low ? 0.165 : 0.185; K.ball(Math.sin(a) * R, (low ? -0.165 : -0.105) + r() * 0.015, Math.cos(a) * R - 0.012, q, q, q, r() < 0.4 ? h2 : h, 9); } }
    else { cap(-0.10, 0); if (!covered) for (const [x, y, z, X, Y, Z, w] of [[-0.10, 0.17, 0.09, -0.16, 0.20, 0.19, 0.05], [-0.04, 0.2, 0.09, -0.05, 0.31, 0.18, 0.055], [0.03, 0.2, 0.1, 0.06, 0.32, 0.17, 0.055], [0.10, 0.18, 0.08, 0.15, 0.27, 0.14, 0.05], [-0.07, 0.21, 0.0, -0.09, 0.31, 0.05, 0.055], [0.05, 0.21, 0.0, 0.07, 0.31, 0.04, 0.055], [0, 0.21, -0.07, 0.01, 0.29, -0.06, 0.055], [-0.07, 0.17, -0.12, -0.09, 0.23, -0.18, 0.05], [0.08, 0.17, -0.12, 0.1, 0.22, -0.18, 0.05], [0.0, 0.10, -0.17, 0.02, 0.13, -0.25, 0.05]]) K.lock([x, y, z], [(x + X) / 2 + 0.01, Math.max(y, Y) + 0.01, (z + Z) / 2 - 0.02], [X, Y, Z], w, 0.008, (x + z) % 0.05 > 0.02 ? h2 : h, 0.65); }
  }
  function dressUp(rig, L) {
    const s = rig.spec.scale || 1, wipe = (g) => { for (const o of g.children.slice()) if (o.isMesh || o.userData.kit || (o.isGroup && ![rig.torso, rig.head, rig.armL.g, rig.armR.g, rig.armL.fore, rig.armR.fore, rig.legL.g, rig.legR.g, rig.legL.shin, rig.legR.shin, rig.legL.skate, rig.legR.skate].includes(o))) { o.traverse(q => { if (q.isMesh && q.geometry) q.geometry.dispose(); }); g.remove(o); } };
    for (const g of [rig.hips, rig.torso, rig.head, rig.armL.g, rig.armR.g, rig.armL.fore, rig.armR.fore, rig.legL.g, rig.legR.g, rig.legL.shin, rig.legR.shin, rig.legL.skate, rig.legR.skate]) wipe(g);
    const put = (g, K) => { const m = K.mesh(); m.scale.setScalar(s); g.add(m); return m; }, tee = L.top === 'tee', shorts = L.legs === 'shorts', sk = L.skin, ink = '#221c28';
    rig.armL.g.position.x = 0.232 * s; rig.armR.g.position.x = -0.232 * s; rig.armL.g.position.y = rig.armR.g.position.y = 0.452 * s;
    // hips
    { const K = clay(); K.loft([[-0.135, 0.02, 0.02], [-0.125, 0.12, 0.10], [-0.09, 0.168, 0.138], [-0.03, 0.187, 0.152], [0.03, 0.182, 0.147], [0.085, 0.165, 0.133], [0.125, 0.156, 0.126], [0.13, 0.02, 0.02]], [L.l1, L.l1, L.l1, L.l1, L.l1, L.l2, L.l2]);
      if (L.top === 'coat') K.loft([[0.16, 0.168, 0.14], [0.08, 0.196, 0.165], [-0.02, 0.236, 0.218], [-0.12, 0.266, 0.255], [-0.2, 0.288, 0.282], [-0.225, 0.29, 0.285], [-0.224, 0.28, 0.275], [-0.1, 0.25, 0.236], [0.05, 0.18, 0.15]], [L.c1, L.c1, L.c1, L.c1, L.trim, L.c2, L.c2, L.c2], 22);
      else { K.loft([[0.055, 0.176, 0.142], [0.09, 0.172, 0.139]], ink); K.loftZ([[0.143, 0.022, 0.018, 0.072, 1], [0.152, 0.022, 0.018, 0.072, 1], [0.153, 0.002, 0.002, 0.072, 1]], L.trim, 8); } put(rig.hips, K); }
    // the trunk
    { const K = clay(), C = L.c1, D = L.c2, T = L.trim; let R, Q;
      if (L.top === 'puffer') { R = [[0.02, 0.15, 0.12]]; Q = [T]; for (const [y, w] of [[0.045, 0.19], [0.17, 0.212], [0.295, 0.226], [0.42, 0.224]]) { R.push([y, w * 0.93, w * 0.77], [y + 0.02, w * 1.03, w * 0.87], [y + 0.06, w * 1.09, w * 0.93], [y + 0.10, w * 1.03, w * 0.87]); Q.push(D, C, C, C); } R.push([0.54, 0.17, 0.142], [0.575, 0.12, 0.105]); Q.push(C, C); }
      else if (L.top === 'coat') { R = [[0.02, 0.17, 0.14], [0.12, 0.178, 0.146], [0.24, 0.2, 0.158], [0.36, 0.218, 0.165], [0.45, 0.213, 0.158], [0.515, 0.175, 0.138], [0.555, 0.12, 0.108], [0.585, 0.09, 0.09]]; Q = [C]; }
      else if (tee) { R = [[-0.03, 0.195, 0.158], [0.0, 0.196, 0.158], [0.1, 0.188, 0.15], [0.2, 0.19, 0.15], [0.245, 0.196, 0.152], [0.3, 0.202, 0.154], [0.4, 0.21, 0.154], [0.47, 0.2, 0.146], [0.52, 0.15, 0.122], [0.548, 0.098, 0.096], [0.556, 0.086, 0.088]]; Q = [C, C, C, C, D, C, C, C, C, D]; }
      else { R = [[0.075, 0.176, 0.142], [0.08, 0.2, 0.164], [0.125, 0.206, 0.169], [0.13, 0.203, 0.166], [0.22, 0.212, 0.169], [0.32, 0.222, 0.17], [0.40, 0.226, 0.166], [0.455, 0.222, 0.155], [0.505, 0.178, 0.132], [0.548, 0.115, 0.103], [0.585, 0.088, 0.088]]; Q = [T, T, D, C, C, C, C, C, C, C]; K.loft([[-0.02, 0.166, 0.135], [0.03, 0.172, 0.139], [0.1, 0.174, 0.14]], L.shirt); }
      K.loft(R, Q, 22); K.loft([[0.5, 0.074, 0.074], [0.62, 0.062, 0.064, 0, 0.008], [0.68, 0.064, 0.066, 0, 0.012]], sk, 12);
      const fz = tee ? 0 : L.top === 'puffer' ? 0.03 : 0;
      if (!tee) { K.lock([0, 0.10, 0.17 + fz], [0, 0.32, 0.186 + fz * 1.2], [0, 0.535, 0.12 + fz], 0.011, 0.011, T, 0.5, [0, 0.3, 0]); }      // the zip
      if (L.top === 'jacket') { for (const q of [-1, 1]) K.lock([q * 0.07, 0.16, 0.166], [q * 0.12, 0.19, 0.15], [q * 0.155, 0.235, 0.12], 0.011, 0.009, D, 0.5, [0, 0.2, 0]); K.disc(-0.095, 0.375, 0.1585, 0.03, [-0.42, 0.05, 0.9], T); K.disc(-0.0955, 0.375, 0.1605, 0.012, [-0.42, 0.05, 0.9], L.shirt); }
      if (L.top === 'coat') { for (const y of [0.14, 0.26, 0.38]) K.disc(0.045, y, 0.158 + y * 0.012, 0.014, [0.2, 0, 1], T); for (const q of [-1, 1]) K.loftZ([[0.13, 0.055, 0.045, 0.09, 1, q * 0.105], [0.158, 0.055, 0.045, 0.09, 1, q * 0.105], [0.162, 0.045, 0.035, 0.09, 1, q * 0.105], [0.163, 0.002, 0.002, 0.09, 1, q * 0.105]], D, 10); }
      // on the back: a record
      if (!tee) { const z = L.top === 'puffer' ? -0.214 : L.top === 'coat' ? -0.163 : -0.172, y = 0.315, n = [0, 0.02, -1]; K.disc(0, y, z - 0.001, 0.084, n, ink, 24); K.disc(0, y, z - 0.003, 0.062, n, '#2e2636', 24); K.disc(0, y, z - 0.005, 0.034, n, T, 18); K.disc(0, y, z - 0.007, 0.009, n, L.shirt, 10); }
      else { K.disc(0, 0.33, -0.158, 0.07, [0, 0, -1], D, 22); K.disc(0, 0.33, -0.160, 0.03, [0, 0, -1], C, 16); }
      // round the neck
      if (L.scarf) { const f = L.scarf, f2 = '#' + new THREE.Color(f).multiplyScalar(0.88).getHexString(); const ring = (y, R0, r0, c, t) => { const P = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * 2 * PI; P.push([y + Math.sin(a) * r0 * 0.85 + 0, R0 + Math.cos(a) * r0, R0 + Math.cos(a) * r0 + t]); } K.loft(P, c, 18); }; ring(0.558, 0.112, 0.052, f, 0.008); ring(0.608, 0.098, 0.046, f2, 0.01); K.lock([0.06, 0.57, 0.13], [0.09, 0.47, 0.2], [0.075, 0.36, 0.19], 0.045, 0.04, f, 0.35, [0, 0.45, 0]); }
      else if (L.top === 'coat' || L.top === 'jacket') { K.loft([[0.49, 0.155, 0.13, 0, -0.012], [0.535, 0.152, 0.138, 0, -0.022], [0.585, 0.125, 0.128, 0, -0.03], [0.60, 0.112, 0.118, 0, -0.03], [0.57, 0.095, 0.1, 0, -0.012]], [C, D, T, D]); K.ball(0, 0.5, -0.155, 0.125, 0.09, 0.06, D); }
      else if (L.top === 'puffer') K.loft([[0.52, 0.13, 0.12], [0.555, 0.14, 0.135], [0.6, 0.137, 0.135], [0.635, 0.115, 0.118], [0.62, 0.1, 0.1]], [C, C, C, D], 18);
      put(rig.torso, K); }
    // the head
    { const K = clay(); K.loft(HEAD, sk, 22); for (const q of [-1, 1]) { K.ball(q * 0.19, -0.015, -0.004, 0.022, 0.042, 0.03, sk, 9); } K.ball(0, -0.05, 0.192, 0.016, 0.015, 0.02, sk, 9); hairOn(K, L);
      if (L.beanie) { const b = L.beanie, c = L.beanie2; K.loft([[0.055, 0.198, 0.205], [0.06, 0.212, 0.219], [0.115, 0.211, 0.218], [0.12, 0.2, 0.207], [0.17, 0.186, 0.194, 0, -0.008], [0.215, 0.15, 0.158, 0, -0.016], [0.25, 0.09, 0.096, 0, -0.022], [0.264, 0.01, 0.01, 0, -0.024]], [c, c, c, b, b, c, b], 22); K.ball(0, 0.3, -0.026, 0.062, 0.058, 0.062, c, 11); }
      if (L.helmet) helmetOn(K, L.helmet);
      if (L.phones && L.helmet) for (const q of [-1, 1]) { K.ball(q * 0.232, -0.03, 0.0, 0.034, 0.07, 0.062, ink, 12); K.ball(q * 0.256, -0.03, 0.0, 0.022, 0.05, 0.045, L.phones, 12); }      // (its earphones are built in)
      else if (L.phones) { const f = L.phones; const P = []; for (let i = 0; i <= 14; i++) { const a = -0.12 + i / 14 * (PI + 0.24); P.push([Math.cos(a) * 0.226, Math.sin(a) * 0.236 + 0.0]); } for (let i = 0; i < 14; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1]; K.lock([x0, y0, -0.005], [(x0 + x1) / 2, (y0 + y1) / 2, -0.005], [x1, y1, -0.005], 0.026, 0.15, ink, 0.5); } for (const q of [-1, 1]) { K.ball(q * 0.215, -0.02, -0.002, 0.035, 0.075, 0.066, ink, 12); K.ball(q * 0.236, -0.02, -0.002, 0.026, 0.056, 0.05, f, 12); } }
      put(rig.head, K); rig.faces = faces(L); rig.faceMat = new THREE.MeshBasicMaterial({ map: rig.faces.neutral, transparent: true, depthWrite: false }); if (!rig._fg) rig._fg = facePatch(); const f = new THREE.Mesh(rig._fg.clone(), rig.faceMat); f.scale.setScalar(s); f.renderOrder = 2; rig.head.add(f); }
    // arms and legs
    for (const [A, q] of [[rig.armL, 1], [rig.armR, -1]]) {
      const K = clay(), C = L.c1, pf = L.top === 'puffer' ? 1.22 : L.top === 'coat' ? 1.08 : 1; if (tee) { K.loft([[0.048, 0.02, 0.02], [0.038, 0.05, 0.056], [0.0, 0.076, 0.082], [-0.06, 0.084, 0.087], [-0.13, 0.09, 0.09], [-0.155, 0.091, 0.091], [-0.158, 0.05, 0.05]], [C, C, C, C, L.c2, C]); K.loft([[-0.1, 0.052, 0.054], [-0.2, 0.048, 0.05], [-0.31, 0.043, 0.045], [-0.33, 0.02, 0.02]], sk, 12); }
      else { const R = [[0.05, 0.02, 0.02], [0.04, 0.046, 0.052], [0.008, 0.073, 0.078], [-0.05, 0.083, 0.086], [-0.13, 0.083, 0.084], [-0.21, 0.078, 0.08], [-0.29, 0.074, 0.076], [-0.33, 0.062, 0.064], [-0.35, 0.02, 0.02]].map(([y, a, b], i) => [y, a * pf * (L.top === 'puffer' && (i === 4 || i === 6) ? 0.88 : 1), b * pf * (L.top === 'puffer' && (i === 4 || i === 6) ? 0.88 : 1), q * 0.004]); K.loft(R, L.top === 'jacket' ? [L.trim, L.trim, C, C, C, C, C, C] : C, 14); } put(A.g, K);
      const F = clay(), gl = L.glove || sk; if (tee) F.loft([[0.02, 0.035, 0.036], [0, 0.044, 0.046], [-0.09, 0.046, 0.047], [-0.2, 0.034, 0.036], [-0.26, 0.031, 0.034]], sk, 12).loft([[-0.2, 0.038, 0.04], [-0.225, 0.037, 0.039]], L.c2, 12); else F.loft([[0.035, 0.03, 0.032], [0.02, 0.06, 0.062], [-0.05, 0.075, 0.077], [-0.13, 0.082, 0.084], [-0.185, 0.076, 0.078], [-0.21, 0.055, 0.057], [-0.25, 0.05, 0.053], [-0.252, 0.02, 0.02]].map(([y, a, b]) => [y, a * pf, b * pf]), [C, C, C, C, C, L.trim, L.trim], 14);
      // a hand: palm, four fingers as one curled shape, a thumb
      F.loft([[-0.235, 0.027, 0.033], [-0.27, 0.031, 0.047], [-0.31, 0.03, 0.05, -q * 0.002], [-0.345, 0.027, 0.045, -q * 0.008], [-0.372, 0.021, 0.036, -q * 0.017], [-0.385, 0.006, 0.012, -q * 0.022]], gl, 12); F.lock([-q * 0.004, -0.262, 0.036], [-q * 0.014, -0.29, 0.075], [-q * 0.026, -0.325, 0.066], 0.018, 0.013, gl, 0.9, [0, -0.3, 0]); put(A.fore, F);
    }
    for (const [A, q] of [[rig.legL, 1], [rig.legR, -1]]) {
      const K = clay(), a = L.l1, b = L.l2; if (shorts) { K.loft([[0.05, 0.02, 0.02], [0.04, 0.07, 0.075], [-0.02, 0.105, 0.115], [-0.12, 0.112, 0.122], [-0.24, 0.12, 0.13, q * 0.008], [-0.29, 0.123, 0.133, q * 0.01], [-0.292, 0.07, 0.07]], [a, a, a, a, L.trim, b]); K.loft([[-0.2, 0.078, 0.084], [-0.32, 0.07, 0.074], [-0.42, 0.06, 0.063], [-0.455, 0.03, 0.03]], sk, 14); }
      else K.loft([[0.05, 0.02, 0.02], [0.04, 0.07, 0.075], [-0.02, 0.104, 0.112], [-0.12, 0.11, 0.119, q * 0.002], [-0.24, 0.109, 0.116, q * 0.006], [-0.35, 0.106, 0.111, q * 0.004], [-0.43, 0.099, 0.104], [-0.475, 0.07, 0.074], [-0.49, 0.02, 0.02]], a, 16).loftZ([[-0.045, 0.02, 0.055, -0.24, 0.8, q * 0.11], [-0.04, 0.026, 0.07, -0.24, 0.8, q * 0.11], [0.05, 0.026, 0.07, -0.24, 0.8, q * 0.11], [0.055, 0.02, 0.055, -0.24, 0.8, q * 0.11]], b, 10); put(A.g, K);
      const S = clay(); if (shorts) S.loft([[0.03, 0.035, 0.036], [0.0, 0.06, 0.062], [-0.08, 0.062, 0.068, 0, -0.006], [-0.19, 0.052, 0.056, 0, -0.004], [-0.2, 0.058, 0.062, 0, -0.003], [-0.235, 0.058, 0.062], [-0.24, 0.057, 0.061], [-0.3, 0.056, 0.06], [-0.4, 0.062, 0.066]], [sk, sk, sk, L.sock, L.trim, L.sock, L.sock, L.sock], 14); else S.loft([[0.04, 0.03, 0.03], [0.02, 0.085, 0.088], [-0.03, 0.101, 0.106], [-0.12, 0.108, 0.114], [-0.22, 0.12, 0.128, 0, -0.004], [-0.3, 0.132, 0.142, 0, -0.004], [-0.345, 0.134, 0.146, 0, -0.002], [-0.375, 0.118, 0.13], [-0.378, 0.06, 0.06]], [a, a, a, a, a, a, b, b], 16); put(A.shin, S);
      // a boot with four wheels in line
      const O = clay(), t = L.toe, B = L.boot; O.loft([[-0.06, 0.066, 0.078, 0, -0.02], [0.0, 0.07, 0.082, 0, -0.012], [0.05, 0.075, 0.086, 0, -0.008], [0.085, 0.079, 0.09, 0, -0.008], [0.09, 0.081, 0.092, 0, -0.008], [0.108, 0.08, 0.09, 0, -0.008], [0.109, 0.05, 0.05]], [B, B, B, t, t, t], 16);
      O.loftZ([[-0.127, 0.01, 0.02, -0.085, 0.4], [-0.12, 0.05, 0.062, -0.08, 0.4], [-0.08, 0.071, 0.08, -0.068, 0.4], [-0.01, 0.074, 0.083, -0.062, 0.4], [0.06, 0.076, 0.07, -0.076, 0.4], [0.115, 0.08, 0.056, -0.09, 0.4], [0.12, 0.081, 0.056, -0.09, 0.4], [0.17, 0.076, 0.048, -0.097, 0.4], [0.205, 0.055, 0.036, -0.106, 0.4], [0.22, 0.012, 0.012, -0.112, 0.4]], [B, B, B, B, B, t, t, t, t], 16);
      O.loftZ([[-0.126, 0.05, 0.014, -0.146, 1], [-0.12, 0.074, 0.016, -0.146, 1], [0.05, 0.08, 0.016, -0.146, 1], [0.18, 0.08, 0.016, -0.146, 1], [0.218, 0.05, 0.014, -0.146, 1]], L.hub, 12); O.loft([[-0.018, 0.0765, 0.0885, 0, -0.013], [0.018, 0.0785, 0.0905, 0, -0.011]], ink, 16); O.loftZ([[0.018, 0.081, 0.083, -0.066, 0.4], [0.05, 0.081, 0.078, -0.072, 0.4]], ink, 16); for (const z of [0.03]) O.ball(q * 0.082, -0.06, z, 0.012, 0.016, 0.016, t, 8);
      O.loftZ([[-0.155, 0.018, 0.024, -0.18, 1], [-0.15, 0.022, 0.028, -0.18, 1], [0.225, 0.022, 0.028, -0.18, 1], [0.235, 0.016, 0.02, -0.18, 1]], ink, 10); for (let i = 0; i < 4; i++) { const z = -0.112 + i * 0.1, R = [[-0.021, 0.012], [-0.021, 0.026], [-0.02, 0.045], [-0.011, 0.052], [0.011, 0.052], [0.02, 0.045], [0.021, 0.026], [0.021, 0.012]]; wheel(O, z, R, [L.hub, L.wheel, L.wheel, L.wheel, L.wheel, L.wheel, L.hub]); } put(A.skate, O);
    }
    rig.look = L; if (rig.tails) for (const r of rig.tails) r.mesh.visible = !!L.scarf; if (L.scarf && rig.tails) for (const r of rig.tails) r.paint(L.scarf);
  }
  // a wheel: rings along x round the axle at (−0.195, z)
  function wheel(K, z, R, cols) { for (let i = 0; i < R.length - 1; i++) K.axle(R[i], R[i + 1], -0.194, z, cols[i]); }

  // ---------- the scarf's loose ends: little chains of points, dragged by the air and by you ----------
  function tail(rig, off, len, wid) {
    const N = 8, P = Array.from({ length: N }, () => V3()), O = Array.from({ length: N }, () => V3()), g = new THREE.BufferGeometry(), pos = new Float32Array(N * 2 * 3), nor = new Float32Array(N * 2 * 3), col = new Float32Array(N * 2 * 3), idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); const mesh = new THREE.Mesh(g, M()); mesh.frustumCulled = false; mesh.layers.enable(2); const seg = len / (N - 1), at = V3(), w = V3(), side = V3(), t1 = V3(), last = V3(); let live = false;
    const T = { mesh, paint(c) { const a = new THREE.Color(c), b = a.clone().multiplyScalar(0.86); for (let i = 0; i < N * 2; i++) { const q = i >= N * 2 - 4 ? b : a; col[i * 3] = q.r; col[i * 3 + 1] = q.g; col[i * 3 + 2] = q.b; } g.attributes.color.needsUpdate = true; },
      update(dt) {
        rig.torso.updateWorldMatrix(true, false); at.copy(off).applyMatrix4(rig.torso.matrixWorld); if (!live || at.distanceTo(last) > 3) { for (let i = 0; i < N; i++) { P[i].copy(at); P[i].y -= i * seg; O[i].copy(P[i]); } live = true; } last.copy(at); if (dt <= 0) return;
        const n = Math.min(3, Math.ceil(dt / 0.017)), h = dt / n, wind = WX.S.wind; side.set(1, 0, 0).transformDirection(rig.torso.matrixWorld); t1.set(0, 0, -1).transformDirection(rig.torso.matrixWorld);
        for (let k = 0; k < n; k++) {
          P[0].copy(at); for (let i = 1; i < N; i++) { const f = Game.t * 5 + i * 0.9 + off.x * 40; w.set(1 + wind * 3.5 + Math.sin(f) * (0.6 + wind * 1.6), Math.sin(f * 0.7 + 2) * (0.4 + wind), Math.cos(f * 0.83) * (0.6 + wind * 1.4)).multiplyScalar(0.55); const p = P[i], o = O[i], vx = (p.x - o.x) / h, vy = (p.y - o.y) / h, vz = (p.z - o.z) / h, dr = Math.min(0.9, 5.2 * h); o.copy(p); p.x += (vx + (w.x - vx) * dr) * h; p.y += (vy + (w.y - vy) * dr - 9 * h) * h; p.z += (vz + (w.z - vz) * dr) * h; }
          for (let it = 0; it < 4; it++) { for (let i = 1; i < N; i++) { const a = P[i - 1], b = P[i]; w.copy(b).sub(a); const l = w.length() || 1e-6, e = (l - seg) / l; if (i === 1) b.addScaledVector(w, -e); else { a.addScaledVector(w, e * 0.5); b.addScaledVector(w, -e * 0.5); } }
            // (never through her back)
            for (let i = 1; i < N; i++) { w.copy(P[i]).sub(at); const b = w.dot(t1), need = 0.012 + Math.min(0.09, i * 0.028); if (b < need) P[i].addScaledVector(t1, need - b); } P[0].copy(at); }
        }
        for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], q = i / (N - 1), wd = wid * (0.7 + 0.45 * q); w.copy(b).sub(a).normalize(); _n.copy(w).cross(side).normalize(); for (const s of [0, 1]) { const j = (i * 2 + s) * 3, k = (s ? 1 : -1) * wd; pos[j] = P[i].x + side.x * k; pos[j + 1] = P[i].y + side.y * k; pos[j + 2] = P[i].z + side.z * k; nor[j] = _n.x; nor[j + 1] = _n.y; nor[j + 2] = _n.z; } }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      } }; return T;
  }

  // ---------- how she moves ----------
  // one stride of one leg, u 0..1: [aside, up, forwards, foot turned out]. It pushes out and back, lifts, comes round
  // and rolls under her again while the other one pushes
  const STEP = [[0, 0.085, 0, 0.10, 0], [0.20, 0.17, 0, 0.0, 0.25], [0.44, 0.40, 0, -0.26, 0.62], [0.56, 0.36, 0.09, -0.38, 0.5], [0.74, 0.17, 0.11, -0.20, 0.1], [0.88, 0.09, 0.05, 0.06, 0], [1, 0.085, 0, 0.10, 0]];
  function stepAt(u, out) { u -= Math.floor(u); let i = 0; while (u > STEP[i + 1][0]) i++; const a = STEP[i], b = STEP[i + 1], t = U.smooth((u - a[0]) / (b[0] - a[0])); for (let k = 0; k < 4; k++) out[k] = U.lerp(a[k + 1], b[k + 1], t); return out; }
  const sL = [0, 0, 0, 0], sR = [0, 0, 0, 0], mix = (a, b, k) => a.map((v, i) => U.lerp(v, b[i], k)); let drive = 0, brake = 0, vWas = 0, idle = 0, slF = 0, slR = 0, gN = 0, gR = null;
  function pose(rig, st, dt, base) {
    if (st.mode === 'glide') return base(st, dt);
    const s = rig.spec.scale || 1, b = rig.blankPose(), sp = st.speed || 0, P = Game.player, t = rig.t, D = (a, q, k) => U.damp(a, q, k, dt);
    const push = Input.kbActive ? Input.kb.fwd > 0 : Math.hypot(Input.move.x, Input.move.y) > 0.15; drive = D(drive, push && st.mode === 'ground' ? 1 : 0, 4); const dv = dt > 0 ? (sp - vWas) / dt : 0; vWas = sp; brake = D(brake, st.mode === 'ground' && sp > 3 && dv < -7 && !push ? 1 : 0, 6);
    if (st.mode === 'grind') {
      if (P.rail !== gR) { gR = P.rail; gN++; } const w = Math.sin(t * 6.1) * 0.10 + Math.sin(t * 9.7) * 0.05, bal = st.balance || 0, k = gN % 4;
      if (k === 3) return Object.assign(b, { hipY: 0.86 * s, lean: 0.5, roll: bal * 0.3 + w * 0.3, fL: [0.0, 0, 0.05 * s], fR: [-0.05 * s, 0.34 * s, -0.55 * s], fpR: 0.9, aL: [-0.5, 0, 1.45 + w, 0.15], aR: [-0.5, 0, -1.45 + w, 0.15], head: [-0.35, 0, 0] });      // on one foot
      if (k === 1) return Object.assign(b, { hipY: 0.80 * s, lean: 0.32, roll: bal * 0.25 + w * 0.3, fL: [0.03 * s, 0, 0.30 * s], fR: [-0.03 * s, 0, -0.28 * s], aL: [-0.55, 0, 1.2 + w, 0.35], aR: [0.25, 0, -1.25 + w, 0.35], head: [-0.15, 0, 0] });      // low, one foot behind the other
      const q = k === 0 ? 1 : -1; return Object.assign(b, { hipY: 0.84 * s, hy: q * 1.18, hr: 0, lean: 0.24, twist: -q * 0.42, roll: q * 0.10 + bal * 0.22 + w * 0.35, fL: [0.0, 0, q * -0.27 * s], fR: [0.0, 0, q * 0.27 * s], fyL: q * 1.35, fyR: q * 1.35, aL: [-0.25, 0, 1.32 + w, 0.25], aR: [-0.25, 0, -1.32 + w, 0.25], head: [-0.08, -q * 0.62, 0] });      // side on, skates across the rail
    }
    gR = null;
    if (st.mode === 'air') {
      const vy = st.vy, n = P.trickQueue || 0, spin = Math.abs(rig.spin.rotation.x) + Math.abs(rig.spin.rotation.y) + Math.abs(rig.spin.rotation.z) > 0.01 && n > 0, sw = Math.sin(t * 5) * 0.08;
      if (spin) { const k = n % 3; if (k === 1) return Object.assign(b, { hipY: 0.96 * s, lean: 0.62, fL: [0.13 * s, 0.5 * s, 0.26 * s], fR: [-0.13 * s, 0.44 * s, 0.12 * s], fpL: -0.2, aL: [-0.85, 0, 0.12, 0.25], aR: [0.5, 0, -0.95, 0.3], head: [-0.3, 0, 0] });      // knees up, a hand on the skate
        if (k === 2) return Object.assign(b, { hipY: 1.02 * s, lean: 0.12, fL: [0.55 * s, 0.32 * s, 0.05 * s], fR: [-0.55 * s, 0.32 * s, 0.05 * s], fyL: 0.9, fyR: -0.9, aL: [-0.6, 0, 1.5, 0.1], aR: [-0.6, 0, -1.5, 0.1], head: [-0.2, 0, 0] });      // a star
        return Object.assign(b, { hipY: 1.0 * s, lean: 0.35, twist: 0.5, fL: [0.10 * s, 0.10 * s, 0.35 * s], fR: [-0.12 * s, 0.48 * s, -0.36 * s], fpR: 0.8, aL: [-1.9, 0, 0.5, 0.2], aR: [0.7, 0, -0.35, 0.3], head: [-0.2, 0.2, 0] }); }      // one leg back, a hand to it
      const up = U.clamp(vy / 7, 0, 1), dn = U.clamp(-vy / 12, 0, 1); return Object.assign(b, { hipY: (1.0 + 0.05 * dn) * s, lean: 0.34 - 0.16 * dn, roll: (st.turn || 0) * 0.2, twist: 0.1, fL: [0.15 * s, (0.34 - 0.2 * dn) * s, (0.26 - 0.1 * dn) * s], fR: [-0.16 * s, (0.22 - 0.14 * dn) * s, (-0.10 + 0.05 * dn) * s], fpL: 0.15 * dn, fpR: 0.25 * dn,
        aL: [U.lerp(-0.5, -1.9, up) - dn * 0.4, 0, 0.65 + 0.55 * dn + sw, 0.5 - 0.2 * dn], aR: [U.lerp(-0.3, -1.6, up) - dn * 0.4, 0, -0.65 - 0.55 * dn + sw, 0.5 - 0.2 * dn], head: [0.05 + 0.2 * dn, 0, 0] });
    }
    // on the ground: the slope under her, for the feet
    const g = groundSlope(P.ground, P.pos.x, P.pos.z, _gs), fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); slF = D(slF, U.clamp(g[0] * fx + g[1] * fz, -0.7, 0.7), 10); slR = D(slR, U.clamp(g[0] * fz - g[1] * fx, -0.7, 0.7), 10); const pit = -Math.atan(slF);
    const ground = (o) => { for (const k of ['fL', 'fR']) o[k][1] += o[k][2] * slF + o[k][0] * slR; o.fpL = (o.fpL || 0) + pit; o.fpR = (o.fpR || 0) + pit; o.lean += U.clamp(slF * 0.5, -0.2, 0.25); return o; };
    const amp = U.clamp(sp / 9, 0, 1), land = st.landT || 0, fast = U.smooth(U.clamp((sp - 16) / 5, 0, 1)), turn = st.turn || 0, beat = st.beatPhase != null ? Math.sin(st.beatPhase * 2 * PI) : 0;
    if (sp < 0.6) {      // standing: weight from one leg to the other, one skate rolling to and fro, the head in time
      idle += dt; const w = Math.sin(t * 0.55), lk = Math.sin(t * 0.31) * Math.sin(t * 0.17 + 1), roll = Math.sin(t * 1.15); b.hipY = (1.045 - 0.02 * (beat * 0.5 + 0.5) - land * 0.42) * s; b.hipX = 0.035 * w * s; b.hr = -0.05 * w; b.roll = 0.06 * w; b.lean = 0.05 + land * 0.5; b.fL = [0.13 * s, 0, (0.03 + 0.05 * roll) * s]; b.fR = [-0.15 * s, 0, -0.04 * s]; b.fyL = 0.18; b.fyR = -0.3;
      b.aL = [0.12, 0, 0.16 + land * 0.8, 0.5]; b.aR = [0.02 - 0.05 * beat, 0, -0.18 - land * 0.8, 0.55]; b.head = [0.05 * beat, 0.7 * lk * U.clamp(idle / 4 - 0.5, 0, 1), -0.05 * w]; return ground(b);
    }
    idle = 0; const u = rig.stride / (2 * PI), L = stepAt(u, sL), R = stepAt(u + 0.5, sR), a = amp * drive * (1 - 0.35 * fast) * (1 - brake), sw = Math.sin(rig.stride + 0.35), low = 0.10 * amp + 0.11 * fast + 0.10 * brake + land * 0.40 + (st.push || 0) * 0.14;
    // rolling along: knees soft, one skate a little ahead; pushing: the stride mixed in on top
    const rest = [[0.115, 0, 0.13, 0], [0.115, 0, -0.10, 0]], ft = [mix(rest[0], L, a), mix(rest[1], R, a)]; if (brake > 0.02) ft[1] = mix(ft[1], [0.06, 0, -0.34, 1.35], brake);
    Object.assign(b, { hipY: (1.035 - low) * s, hipX: -sw * 0.075 * a * s, hr: sw * 0.05 * a - turn * 0.05, hy: sw * 0.16 * a, lean: 0.13 + amp * 0.24 + fast * 0.38 + (st.push || 0) * 0.22 + land * 0.35 - brake * 0.12, roll: sw * 0.10 * a + turn * 0.34, twist: -sw * 0.30 * a + turn * 0.12,
      fL: [ft[0][0] * s, ft[0][1] * s, ft[0][2] * s], fR: [-ft[1][0] * s, ft[1][1] * s, ft[1][2] * s], fyL: ft[0][3] - turn * 0.2, fyR: -ft[1][3] - turn * 0.2, fpL: ft[0][1] * 3.2, fpR: ft[1][1] * 3.2 });
    // arms: across and back against the legs; loose and low when rolling; folded behind her at full speed
    const A = a * (1 - fast), c = 1 - a; b.aL = [sw * 1.05 * A - 0.12 * c - 0.1, 0, 0.22 + 0.22 * c + land * 0.8 + brake * 0.5 + Math.max(0, turn) * 0.35, 0.5 + 0.55 * A * Math.max(0, -sw) + 0.15 * c]; b.aR = [-sw * 1.05 * A + 0.06 * c - 0.1, 0, -0.22 - 0.22 * c - land * 0.8 - brake * 0.5 + Math.min(0, turn) * 0.35, 0.5 + 0.55 * A * Math.max(0, sw) + 0.15 * c];
    if (fast > 0.01) { b.aL = mix(b.aL, [0.95, 0, -0.30, 1.05], fast); b.aR = mix(b.aR, [1.0, 0, 0.28, 1.0], fast); }
    b.head = [-0.10 * amp - fast * 0.22, -turn * 0.5 + sw * 0.08 * a, -sw * 0.05 * a - turn * 0.1]; return ground(b);
  }

  // ---------- the helmet: a skater's round shell, low at the back, a cut-out over the face; holes for air, a stripe, straps ----------
  function helmetOn(K, [c, c2, c3]) {
    const RX = 0.236, RY = 0.252, RZ = 0.25, CY = 0.022, CZ = -0.01, dark = '#1d1b26', shade = '#' + new THREE.Color(c).multiplyScalar(0.84).getHexString();
    const rim = (a) => { const f = Math.cos(a), t = Math.abs(a); return f > 0 ? U.lerp(-0.045, 0.098, U.smooth(U.clamp((f - 0.12) / 0.55, 0, 1))) : U.lerp(-0.045, -0.095, U.smooth(U.clamp((t - 1.7) / 1.0, 0, 1))); };      // (how low it comes, going round from the face)
    const at = (a, th, k = 1) => [Math.sin(a) * Math.sin(th) * RX * k, CY + Math.cos(th) * RY * k, CZ + Math.cos(a) * Math.sin(th) * RZ * k], end = (a) => Math.acos(U.clamp((rim(a) - CY) / RY, -1, 1)), n = 11, S = 34;
    const P = []; for (let i = 0; i <= n; i++) P.push(Array.from({ length: S }, (_, j) => { const a = j / S * 2 * PI; return at(a > PI ? a - 2 * PI : a, Math.max(0.02, end(a > PI ? a - 2 * PI : a) * i / n)); }));
    const edge = (dy, k) => Array.from({ length: S }, (_, j) => { let a = j / S * 2 * PI; if (a > PI) a -= 2 * PI; const q = at(a, end(a), k); q[1] += dy; return q; });
    K.wrap([...P, edge(-0.004, 1.03), edge(-0.022, 1.02), edge(-0.024, 0.93), edge(0.02, 0.89)], (i) => i < n - 1 ? c : i < n ? shade : dark);
    // the stripe over the top, from brow to nape
    const M = []; for (let i = 0; i <= 20; i++) { const t = i / 20, th = U.lerp(end(0) * 0.985, -end(PI) * 0.985, t); M.push([-0.036, -0.018, 0.018, 0.036].map(x => { const q = at(0, Math.abs(th), 1.012); return [x, q[1] - x * x * 2, CZ + Math.sin(th) * RZ * 1.012]; })); } K.sheet(M, c2);
    // air holes, two rows each side; a badge
    for (const q of [-1, 1]) { for (const [a, th] of [[0.62, 0.78], [1.35, 0.72], [2.2, 0.78]]) { const p = at(q * a, th, 1.008), N = [p[0] / RX / RX, (p[1] - CY) / RY / RY, (p[2] - CZ) / RZ / RZ]; K.disc(...p, 0.023, N, dark, 12); }
      { const p = at(q * 1.62, 1.28, 1.01); K.disc(...p, 0.036, [q, 0.25, -0.05], c3, 16); K.disc(p[0] + q * 0.002, p[1] + 0.0005, p[2], 0.018, [q, 0.25, -0.05], c, 14); }
      // the straps, from before and behind the ear to a buckle under the chin
      K.lock([q * 0.205, -0.03, 0.06], [q * 0.205, -0.12, 0.07], [q * 0.15, -0.17, 0.065], 0.012, 0.010, dark, 0.35); K.lock([q * 0.2, -0.05, -0.07], [q * 0.2, -0.13, 0.0], [q * 0.15, -0.17, 0.065], 0.012, 0.010, dark, 0.35); K.lock([q * 0.15, -0.17, 0.065], [q * 0.09, -0.235, 0.075], [0, -0.232, 0.085], 0.012, 0.010, dark, 0.35); K.ball(q * 0.152, -0.168, 0.066, 0.013, 0.015, 0.013, c3, 7); }
    K.ball(0.02, -0.232, 0.088, 0.026, 0.012, 0.012, c3, 8);
  }

  // ---------- choosing ----------
  let id = 'scarf'; try { id = localStorage.getItem('downtone_outfit') || id; } catch (e) {}
  const look = () => LOOKS.find(l => l.id === id) || LOOKS[0];
  function make() {
    const none = { hips: [], torso: [], head: [], arm: [], fore: [], leg: [], shin: [], skate: [], looks: [{ c: {} }] };
    const rig = new Rig({ colors: { skin: '#dba27c', jacket: '#888', pants: '#888', boot: '#888', wheels: '#888' }, kit: none, kitOpts: [] });
    rig.tails = [tail(rig, V3(-0.05, 0.575, -0.135), 0.72, 0.05), tail(rig, V3(0.035, 0.57, -0.14), 0.56, 0.046)];
    const base = rig.skateTarget.bind(rig); rig.skateTarget = (st, dt) => pose(rig, st, dt, base); dressUp(rig, look()); return rig;
  }
  function wear(name) { id = name; try { localStorage.setItem('downtone_outfit', name); } catch (e) {} dressUp(Game.rig, look()); if (typeof Glide !== 'undefined') Glide.dress(look().wing); }
  // every frame: the scarf; what her face says
  const F = { m: 'neutral', t: 0 };
  function update(dt) {
    const rig = Game.rig, p = Game.player; if (!rig || !rig.tails) return; if (rig.look.scarf) for (const t of rig.tails) t.update(Math.min(dt, 0.05));
    let m = 'neutral'; const c = Game.combo || 0; if (Game.swim > 0 || Game.down > 0) m = 'shock'; else if (p.mode === 'glide') m = Glide.roll > 0 ? 'mega' : 'grin'; else if (p.mode === 'air' && p.vel.y < -16) m = 'shock'; else if (c >= 4) m = 'mega'; else if (p.mode === 'grind') m = 'smug'; else if (p.mode === 'air' && p.trickQueue > 0 || c >= 1) m = 'grin'; else if (Game.sit || Game.listen > 0.6) m = (Game.t % 11) < 4 ? 'grin' : 'neutral'; else if (WX.S.rain > 0.7) m = 'worried';
    if (m !== F.m && (F.t -= dt) < 0) { F.m = m; F.t = 0.35; } rig.setMood(F.m);
  }
  return { LOOKS, make, wear, update, get id() { return id; }, dressUp, clay, look };
})();
