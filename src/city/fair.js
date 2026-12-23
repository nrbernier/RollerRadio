// ============================================================
//  THE WINTER FAIR — while it is winter, the old town's square has a tall fir hung with baubles and lights, garlands
//  from it to a ring of posts, four wooden stalls and a small crowd. (Only in the painted look; it grows when the season turns.)
// ============================================================
const Fair = (() => {
  const F = { x: 336, z: -434, k: 0, solids: [] }; let W, g, twinkle = [], star, glowM, lamps = [];
  function build() {
    const y = F.y = terrainAt(F.x, F.z), S = 2.05, r = U.rng(2412), at = (px, pz) => Math.max(terrainAt(F.x + px, F.z + pz), y - 2) - y;
    g = new THREE.Group(); g.position.set(F.x, y, F.z); W.group.add(g);
    const toon = () => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad }), fm = new THREE.MeshToonMaterial({ color: '#2f6a42', gradientMap: G.grad, side: THREE.DoubleSide }); fm.userData.paint = 16; fm.defines = { FAIR: 1 };
    const fir = new THREE.Mesh(Trees.fir(9, 13), fm); fir.scale.setScalar(S); g.add(fir);
    // on the fir: t from its foot to its tip, a round it (the skirts' own shape: see trees.js)
    const on = (t, a, out = 1) => { const R = 2.35 * (1 - 0.86 * t) * out, h = 1.05 + 5.9 * t; return [Math.cos(a) * R * S, h * S, Math.sin(a) * R * S]; };
    const P = [], B = [[], [], []], ball = new THREE.SphereGeometry(0.19, 8, 6), bulb = new THREE.SphereGeometry(0.13, 6, 4);
    for (let i = 0; i < 74; i++) { const t = Math.pow(i / 74, 1.25) * 0.94, a = i * 2.39996, p = on(t, a, 0.93); P.push([ball, T4(...p), ['#c4322a', '#e8b84a', '#f2efe6', '#2f5f8a', '#c4322a'][i % 5]]); }
    for (let i = 0; i < 190; i++) { const t = i / 190 * 0.97, a = t * 6.283 * 7.5, p = on(t, a, 0.99); p[1] -= 0.1; B[i % 3].push([bulb, T4(...p), ['#ffe0a0', '#ffd27a', '#ffb06a'][i % 3]]); }
    P.push([new THREE.CylinderGeometry(0.5, 0.65, 2.4, 9), T4(0, 0.8, 0), '#6b4a35'], [new THREE.CylinderGeometry(1.5, 1.7, 0.7, 14), T4(0, 0.2, 0), '#8a5a30']);
    // the posts, and strings of lamps from the tree to them and from one to the next
    const n = 8, posts = Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * 6.2832, x = Math.cos(a) * 8.1, z = Math.sin(a) * 8.1, h = at(x, z); P.push([new THREE.CylinderGeometry(0.08, 0.1, 5.2, 7), T4(x, h + 2.4, z), '#4a3426'], [new THREE.SphereGeometry(0.16, 7, 5), T4(x, h + 5.05, z), '#d9a63a']); F.solids.push([F.x + x, F.z + z, 0.3]); return [x, h + 4.9, z]; });
    const line = (a, b, m, sag, w) => { for (let k = 1; k < m; k++) { const t = k / m; B[(k + w) % 3].push([bulb, T4(U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), U.lerp(a[2], b[2], t)), ['#ffe0a0', '#ff9a6a', '#ffd27a'][(k + w) % 3]]); } for (let k = 0; k < 8; k++) { const q = (t) => V3(U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t) - sag * 4 * t * (1 - t) + 0.09, U.lerp(a[2], b[2], t)), c = q(k / 8), d = q((k + 1) / 8), v = d.clone().sub(c), l = v.length(); P.push([new THREE.CylinderGeometry(0.018, 0.018, l, 3), new THREE.Matrix4().compose(c.add(d).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.normalize()), V3(1, 1, 1)), '#3a3550']); } };
    posts.forEach((p, k) => { const a = Math.atan2(p[2], p[0]); line(on(0.62, a, 1), p, 12, 0.7, k); line(p, posts[(k + 1) % n], 9, 0.6, k); });
    // the stalls: open towards the tree, a lamp and a shelf of things inside, a striped roof with snow on it when there is snow
    const L = []; for (let k = 0; k < 4; k++) { const a = k / 4 * 6.2832, x = Math.cos(a) * 6.5, z = Math.sin(a) * 6.5, h = at(x, z), M = new THREE.Matrix4().makeRotationY(-a - Math.PI / 2).setPosition(x, h, z), c = ['#b5402f', '#2f6f5f', '#2f5f8a', '#c98a2f'][k], b = (w, hh, d, px, py, pz, col, rx = 0) => P.push([new THREE.BoxGeometry(w, hh, d), M.clone().multiply(T4(px, py, pz, rx)), col]);
      b(3, 0.9, 0.12, 0, 0.45, 0.85, '#8a5a34'); b(3.2, 0.1, 0.6, 0, 0.95, 1.0, '#a87a4a'); b(3, 2.3, 0.1, 0, 1.15, -0.85, '#7a4e2c'); for (const s of [-1, 1]) b(0.1, 2.3, 1.8, s * 1.48, 1.15, 0, '#8a5a34'); for (const s of [-1, 1]) b(3.6, 0.1, 1.45, 0, 2.62, s * 0.62, c, s * 0.42); b(3.7, 0.12, 0.16, 0, 2.9, 0, '#f2e6cc'); for (let q = 0; q < 6; q++) b(0.3, 0.26, 0.05, -1.5 + q * 0.6, 2.22, 1.28, q % 2 ? '#f2e6cc' : c);
      for (let q = 0; q < 9; q++) { const px = -1.25 + q * 0.31, kind = (q + k) % 3, col = ['#c4322a', '#e8b84a', '#8a5a30', '#f2efe6', '#3e8f86'][(q * 2 + k) % 5]; P.push([kind === 0 ? new THREE.SphereGeometry(0.12, 7, 5) : kind === 1 ? new THREE.CylinderGeometry(0.08, 0.10, 0.26, 7) : new THREE.BoxGeometry(0.2, 0.2, 0.2), M.clone().multiply(T4(px, 1.12, 1.05)), col]); }
      for (const [w, hh, px, py] of [[2.7, 0.9, 0, 1.75]]) L.push([new THREE.BoxGeometry(w, hh, 0.04), M.clone().multiply(T4(px, py, -0.76)), '#ffffff']); L.push([new THREE.SphereGeometry(0.15, 8, 6), M.clone().multiply(T4(0, 2.05, 0.3)), '#ffffff']);
      F.solids.push([F.x + x, F.z + z, 1.55]); }
    F.solids.push([F.x, F.z, 1.9]);
    g.add(new THREE.Mesh(mergeParts(P), toon())); glowM = new THREE.Mesh(mergeParts(L), new THREE.MeshBasicMaterial({ color: '#ffcf8a' })); g.add(glowM);
    twinkle = B.map(b => { const m = new THREE.Mesh(mergeParts(b), new THREE.MeshBasicMaterial({ vertexColors: true })); g.add(m); return m; });
    { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832 + Math.PI / 2, q = k % 2 ? 0.34 : 0.85; s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } star = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }).translate(0, 0, -0.07), new THREE.MeshBasicMaterial({ color: '#ffe28a' })); star.position.y = 7.75 * S; g.add(star); }
    for (const [x, h, z] of [[0, 4.6, 0]]) { const l = [F.x + x, -999, F.z + z]; l.up = y + h; lamps.push(l); W.lamps.push(l); }
    W.spots.push({ key: 'fair', x: F.x, y, z: F.z, r: 46, w: 0, tall: true, when: () => F.k > 0.5 });
    F.cam = [[F.x, F.z, 3.4, 14]].concat(F.solids.filter(s => s[2] === 1.55).map(s => [s[0], s[1], 1.7, 3])).map(([x, z, q, h]) => { const b = { x0: x - q, z0: z - q, x1: x + q, z1: z + q, y0: -1e4, y1: -1e4, h }; W.camBoxes.push(b); return b; });      // (where the camera may not go while it stands)
    g.visible = false;
  }
  function init(world) { W = world; if (Paint.on) build(); }
  function update(dt) {
    if (!g) return; const want = Paint.X.uSeas.value.z > 0.4 ? 1 : 0; F.k = U.clamp(F.k + (want ? dt : -dt) / 2.2, 0, 1); g.visible = F.k > 0.01; for (const l of lamps) l[1] = F.k > 0.9 ? l.up : -999; for (const b of F.cam) { b.y0 = F.k > 0.5 ? F.y : -1e4; b.y1 = F.k > 0.5 ? F.y + b.h : -1e4; } if (!g.visible) return;
    const e = F.k * F.k * (3 - 2 * F.k); g.scale.set(0.4 + 0.6 * e, e, 0.4 + 0.6 * e); const n = Math.max(Sky.night, 0.25 * WX.S.cloud);
    twinkle.forEach((m, i) => m.material.color.setScalar((0.8 + 1.25 * n) * (0.72 + 0.28 * Math.sin(Game.t * 2.1 + i * 2.1)))); star.rotation.y = Game.t * 0.5; star.material.color.setRGB(1.05 + n * 0.9, 0.9 + n * 0.6, 0.5 + n * 0.25); glowM.material.color.setRGB(0.95 + 0.8 * n, 0.72 + 0.5 * n, 0.42 + 0.2 * n);
    // what's in the way
    const p = Game.player; if (Game.state === 'play' && Math.abs(p.pos.x - F.x) < 11 && Math.abs(p.pos.z - F.z) < 11 && p.pos.y < F.y + 3.2) for (const [x, z, r] of F.solids) { const dx = p.pos.x - x, dz = p.pos.z - z, d = Math.hypot(dx, dz), q = r + 0.38; if (d < q) { const k = q / (d || 1); p.pos.x = x + dx * k; p.pos.z = z + dz * k; const vn = (p.vel.x * dx + p.vel.z * dz) / (d || 1); if (vn < 0) { p.vel.x -= dx / (d || 1) * vn; p.vel.z -= dz / (d || 1) * vn; } } }
  }
  // where people stand about: [x, z, facing]
  F.people = Array.from({ length: 13 }, (_, k) => { const a = (k + 0.5 + 0.3 * Math.sin(k * 7)) / 13 * 6.2832, d = 3.4 + 1.5 * Math.abs(Math.sin(k * 3.7)); return [F.x + Math.cos(a) * d, F.z + Math.sin(a) * d, k % 3 === 2 ? Math.atan2(Math.cos(a), Math.sin(a)) : Math.atan2(-Math.cos(a), -Math.sin(a))]; });
  return Object.assign(F, { init, update });
})();
