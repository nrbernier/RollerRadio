// ============================================================
//  WORLD 1 — GLEAM CIVIC PARK (eight in the morning, walled in, nowhere to fall)
//  Plaza and statue · tea kiosk · bandstand (no bands) · skate zone · duck pond ·
//  shed · hill · playground · the Greenhouse Gardens (south, through the gate)
// ============================================================
function buildPark() {
  const K = makeKit({ key: 'park', name: 'GLEAM CIVIC PARK', spawn: V3(0, 0, 16), spawnYaw: Math.PI, killY: -24,
    env: { fog: [0xcfe6f4, 130, 520], clear: 0xbfe6ff, hemi: [0xe6ecff, 0xa8b89a, 0.6], sun: [0xfff0d2, 0.54, [52, 62, 34]], sunFog: '#fff3d6', shade: '#5f62a4', ao: 0.8, water: '#dff4ff', calm: { k: 0.94, keep: 0.24, wash: 0.62, tint: [0.90, 0.98, 0.97] }, grade: { bloom: 0.22, con: 1.05, sat: 1.1, warm: 0.035, vig: 0.18 } },
    pool: { rect: [-70, -76, 70, 156], ground: 0 },
    intro: { A: V3(8.6, 0, -12), sitY: 0.55, wide: { cam: [31, 8.6, 21], look: [-1, 7.4, -40] } }, orbit: { x: 0, y: 0, z: -8, r: 37, h: 12.5, look: 4.5 },
    bolt: { pos: V3(5.6, 0, -10.3), yaw: 2.2, toaster: true }, okafor: { pos: V3(2.8, 0, 7.4), yaw: 2.8 } });
  const { W, B, box, ramp, cyl, rod, rail, sphere, rbox } = K;
  const scene = W.group, R = U.rng(88);
  const GRASS = '#8fce6f', PAVE = '#e8dcea', CONC = '#cfc6de', STONE = '#e6dcf0', WOOD = '#c9824a', INK = '#3a3558';
  const flat = { outlineT: 0, edges: false }, fine = { outlineT: 0.04, edges: false };

  // ---------- ground (with a dip for the pond) ----------
  const lawn = (x0, z0, x1, z1) => box(x0, -2, z0, x1, 0, z1, GRASS, 'grass', flat);
  lawn(-64, -30, 64, 64); lawn(-64, -64, 64, -52); lawn(-64, -52, -54, -30); lawn(-28, -52, 64, -30);
  box(-54, -2, -52, -28, -1, -30, '#4a9ab4', 'sand', flat);
  // paths that wander, as paths do
  const PATH = '#ead9bd';
  K.path([[0, -52], [0, -18]], 6, PATH, { kerb: true }); K.path([[0, 18], [0, 64]], 6, PATH); K.path([[18, 0], [29, 0]], 6, PATH); K.path([[-18, 0], [-60, 0]], 5.4, PATH);
  K.path([[14, -15], [22, -26], [24, -36], [38, -34]], 2.8, PATH, { round: 9, y: 0.018 }); K.path([[-14, -15], [-20, -24], [-25, -29], [-25, -50], [-14, -56], [0, -54]], 2.8, PATH, { round: 8, y: 0.016 });
  K.path([[14, 15], [24, 24], [26, 38], [34, 46], [42, 44], [50, 40], [52, 28], [44, 14], [40, 9]], 2.8, PATH, { round: 9, y: 0.018 }); K.path([[-14, 15], [-19, 26], [-16, 40], [-20, 55], [-3, 57]], 2.8, PATH, { round: 9, y: 0.016 });
  // the plaza: rings of stone round the fountain
  B.box(-18, -0.05, -18, 18, 0.03, 18, PAVE, 'paving', flat); K.inlay(0, 0, 8.2, 9.1, '#b9a4cc'); K.inlay(0, 0, 14.6, 15.1, '#c9b4d4'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; rbox(Math.cos(a) * 11.85, 0.03, Math.sin(a) * 11.85, 0.5, 0.03, 5.2, -a + Math.PI / 2, i % 3 ? '#d3c2dc' : '#ff9db8', 'paving', flat); }
  for (const [a, b, c, d] of [[-18, -18, 18, -17.6], [-18, 17.6, 18, 18], [-18, -18, -17.6, 18], [17.6, -18, 18, 18]]) B.box(a, 0, b, c, 0.05, d, '#b9a4cc', 'plain', flat);
  B.box(-58, -0.05, 0, -22, 0.03, 26, CONC, 'paving', flat);

  // ---------- hedges, the gate, and the city looking over them ----------
  const HG = '#4aa564'; K.hedge(-64, -64, -34, -60, 3.5, HG); K.hedge(-26, -64, 64, -60, 3.5, HG); K.hedge(-64, 60, -7.4, 64, 3.5, HG); K.hedge(7.4, 60, 64, 64, 3.5, HG); K.hedge(-64, -60, -60, 60, 3.5, HG); K.hedge(60, -60, 64, 60, 3.5, HG);
  for (const x of [-6.6, 6.6]) { box(x - 0.8, 0, 61.2, x + 0.8, 4.6, 62.8, STONE, 'paving', { outlineT: 0.06 }); B.box(x - 1, 4.6, 61, x + 1, 5, 63, '#b9a4cc', 'plain', fine); sphere(x, 5.5, 62, 0.55, '#ffd98a', { outline: 0.04 }); }
  rail(pArc(0, 62, 6.6, Math.PI, 0, 5.4, 5.4).map(([x]) => [x, 5 + Math.sin((x + 6.6) / 13.2 * Math.PI) * 2.2, 62]), { color: '#ff2e88', posts: false, round: 0 });
  K.poster(['GREENHOUSE GARDENS', 'BREATHE CALMLY'], 0, 6.0, 61.9, 6.4, 1.2, Math.PI, { bg: PAL.mint, smiley: false, w: 512, h: 100, double: true });
  const SOFT = ['#e59aa6', '#a89ce0', '#7cc2ba', '#ebc877', '#e6a27c', '#9ca8ea', '#db9cbc', '#9ecaa6'], row = (...a) => K.terrace(...a);
  row(-100, -39, -96, -66, 'x', 2, { seed: 3, h: [19, 30], cols: SOFT, base: -2, ground: undefined }); row(-39, -16, -96, -75, 'x', 2, { seed: 5, h: [20, 27], cols: SOFT, base: -2, ground: undefined }); row(38, 102, -96, -66, 'x', 2, { seed: 6, h: [18, 28], cols: SOFT, base: -2, ground: undefined }); K.bld(16, -96, 38, -66, 24, '#e6a27c', '#e8c8b0', '#8a4a4a', -2, { style: 'flat', roofKit: false });
  K.bld(-16, -96, 16, -66, 35, '#6fbdb6', '#9fc2c8', '#3f7a80', -2, { style: 'pier', roofKit: true });
  row(-64, 66, 66, 96, 'z', 1, { seed: 4, h: [19, 29], cols: SOFT, base: -2, ground: undefined }); row(-64, 66, -96, -66, 'z', 1, { seed: 8, h: [17, 28], cols: SOFT, base: -2, ground: undefined });
  row(-98, -46, 66, 98, 'x', 0, { seed: 5, h: [16, 22], cols: SOFT, base: -2, ground: undefined }); row(46, 98, 66, 98, 'x', 0, { seed: 2, h: [15, 22], cols: SOFT, base: -2, ground: undefined });
  row(98, 156, -74, -46, 'z', 1, { seed: 9, h: [14, 20], cols: SOFT, base: -2, ground: undefined }); row(98, 156, 46, 74, 'z', 3, { seed: 7, h: [14, 20], cols: SOFT, base: -2, ground: undefined }); row(-46, 46, 156, 184, 'x', 0, { seed: 1, h: [19, 28], cols: SOFT, base: -2, ground: undefined });
  // Juno's building: a kitchen window with pink curtains, and forty metres of wire
  { const x = 27, z = -66; B.box(x - 1.3, 12.2, z, x + 1.3, 14.4, z + 0.2, '#fff6e8', 'plain', fine); B.box(x - 1.1, 12.4, z + 0.18, x + 1.1, 14.2, z + 0.24, '#ffe0a0', 'glow', { dark: true, ...flat }); for (const s of [-1, 1]) B.box(x + s * 1.05 - 0.28, 12.4, z + 0.22, x + s * 1.05 + 0.28, 14.2, z + 0.3, '#ff8fb8', 'plain', flat); B.box(x - 1.5, 12, z, x + 1.5, 12.2, z + 0.6, '#b9a4cc', 'plain', fine); K.bush(x - 0.6, z + 0.35, 12.2, 0.36, '#4aa564', { flowers: '#ffd23f' }); K.bush(x + 0.7, z + 0.35, 12.2, 0.32, '#4aa564', { flowers: '#ff5c8a' });
    rod(V3(x + 1.7, 12.6, z + 0.1), V3(x + 1.9, 34, z + 0.1), 0.05, '#1a1230', 0.01); cyl(x + 1.9, 30, z - 1, 0.12, 22, INK, { outline: 0.03, seg: 6, r2: 0.05 }); for (let i = 0; i < 4; i++) rod(V3(x + 0.7 + i * 0.15, 40 + i * 2.8, z - 1), V3(x + 3.1 - i * 0.15, 40 + i * 2.8, z - 1), 0.05, INK, 0.02); sphere(x + 1.9, 52.3, z - 1, 0.35, '#ff2e88', { kind: 'glow', outline: 0.03 }); }

  // ---------- a secret garden behind the hedge that isn't there ----------
  box(-38, -2, -74, -22, 0, -64, GRASS, 'grass', flat); K.hedge(-38, -74, -34, -64, 3.5, HG); K.hedge(-26, -74, -22, -64, 3.5, HG); K.hedge(-34, -74, -26, -70, 3.5, HG);
  for (const [x, z, c] of [[-32.8, -68.8, '#ff2e88'], [-29.8, -69.2, '#ffd23f'], [-27.2, -65.6, '#19d3ff']]) K.bush(x, z, 0, 0.7, '#4aa564', { flowers: c });
  cyl(-27.6, 0, -68.6, 0.35, 0.7, '#3b3f8a', { outline: 0.03 }); sphere(-27.6, 1.0, -68.6, 0.35, '#ffc9a8', { outline: 0.03 }); cyl(-27.6, 1.25, -68.6, 0.3, 0.5, '#ff2e88', { r2: 0.02, outline: 0.03, seg: 8 }); sphere(-27.6, 0.82, -68.32, 0.24, '#fff', { outline: 0.02, seg: 7 });

  // ---------- the giant screen + a hidden catwalk behind it ----------
  for (const x of [-11, 10]) { box(x, 0, -58.4, x + 1, 6.6, -57.6, '#4a4468', 'plain', { outlineT: 0.06 }); B.box(x - 0.4, 0, -58.8, x + 1.4, 0.5, -57.2, '#6a6490', 'plain', fine); }
  for (const s of [-1, 1]) rod(V3(-10.5, 1, -58), V3(s * 0, 6.4, -58), 0.1, '#4a4468', 0.03), rod(V3(10.5, 1, -58), V3(0, 6.4, -58), 0.1, '#4a4468', 0.03);
  box(-15, 6.6, -58.4, 15, 23.4, -57.6, '#1a1230', 'plain', { outlineT: 0.1 }); B.box(-15.4, 23.4, -58.6, 15.4, 24.1, -57.4, '#8ff0c8', 'plain', { outlineT: 0.06, edges: false }); for (let i = 0; i < 9; i++) sphere(-13.6 + i * 3.4, 24.4, -58, 0.28, '#fff3c4', { outline: 0.03, seg: 8 });
  K.screen(V3(0, 15, -57.45), 28.4, 16);
  box(-14, 4.6, -60, 12, 5, -58.4, '#4a4468', 'plain', { outlineT: 0.05 }); rail([[-13.8, 5.9, -59.85], [11.8, 5.9, -59.85]], { color: '#ffd23f' });
  box(13, 0, -59.8, 15, 1.2, -57.8, WOOD, 'wood', { outlineT: 0.05 }); box(13.4, 1.2, -59.6, 14.6, 2.2, -58.4, WOOD, 'wood', { outlineT: 0.05 });

  // ---------- fountain + the Minister in stone: one hand on a rail, the other holding up a torch ----------
  for (const [a, b, c, d] of [[-5, -5, 5, -4.4], [-5, 4.4, 5, 5], [-5, -4.4, -4.4, 4.4], [4.4, -4.4, 5, 4.4]]) { box(a, 0, b, c, 0.62, d, STONE, 'paving', { outlineT: 0.05 }); B.box(a - 0.1, 0.6, b - 0.1, c + 0.1, 0.72, d + 0.1, '#fff8ff', 'plain', { outlineT: 0.03, edges: false }); }
  B.box(-4.4, -0.05, -4.4, 4.4, 0.04, 4.4, '#5fb8e0', 'paving', flat); K.water(-4.4, -4.4, 4.4, 4.4, 0.35, '#74cdf2');
  rail([[-4.7, 0.74, -4.7], [4.7, 0.74, -4.7], [4.7, 0.74, 4.7], [-4.7, 0.74, 4.7]], { hidden: true, loop: true, round: 0.6 });
  box(-1.3, 0, -1.3, 1.3, 2.0, 1.3, '#d3c6e2', 'paving', { outlineT: 0.06 }); B.box(-1.5, 2.0, -1.5, 1.5, 2.2, 1.5, '#fff8ff', 'plain', fine); B.box(-1.5, 0, -1.5, 1.5, 0.5, 1.5, '#b9a4cc', 'plain', fine);
  { const V1 = '#86c4b2', V2 = '#6aa89a', V3c = '#a4dcc8'; cyl(-0.3, 2.2, 0, 0.24, 1.3, V2, { outline: 0.04, seg: 8 }); cyl(0.3, 2.2, 0, 0.24, 1.3, V2, { outline: 0.04, seg: 8 }); cyl(0, 3.1, 0, 0.78, 1.35, V1, { outline: 0.05, r2: 0.6, seg: 14 }); sphere(0, 4.4, 0, 0.62, V1, { outline: 0.05, sy: 0.6 });
    sphere(0, 5.15, 0, 0.72, V3c, { outline: 0.05, seg: 16 }); cyl(0, 5.72, 0, 1.05, 0.1, V2, { outline: 0.03, seg: 18 }); cyl(0, 5.8, 0, 0.72, 0.8, V2, { outline: 0.04, seg: 18 }); rod(V3(0.55, 4.45, 0), V3(1.15, 5.5, 0.1), 0.16, V1, 0.04); rod(V3(1.15, 5.3, 0.1), V3(1.15, 6.3, 0.1), 0.09, V2, 0.03); sphere(1.15, 6.5, 0.1, 0.24, '#ffd23f', { outline: 0.03, sy: 1.5, seg: 8 });
    rod(V3(-0.55, 4.4, 0), V3(-1.05, 3.4, 0.35), 0.15, V1, 0.04); rod(V3(-1.12, 2.2, -1.1), V3(-1.12, 3.35, -1.1), 0.05, V2, 0.02); rod(V3(-1.12, 2.2, 1.1), V3(-1.12, 3.35, 1.1), 0.05, V2, 0.02); rod(V3(-1.12, 3.35, -1.2), V3(-1.12, 3.35, 1.2), 0.07, V3c, 0.03); }
  W.boxes.push({ x0: -1.3, y0: 2.2, z0: -1.3, x1: 1.3, y1: 6.7, z1: 1.3 });
  { const ft = canvasTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.strokeStyle = '#2a5a52'; x.lineWidth = 7; x.lineCap = 'round'; for (const c of [42, 86]) { x.beginPath(); x.arc(c, 56, 11, 1.1 * Math.PI, 1.9 * Math.PI); x.stroke(); } x.beginPath(); x.arc(64, 66, 26, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); }).tex;
    for (const r of [0, Math.PI]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.735, 16, 12, Math.PI / 2 - 0.9, 1.8, Math.PI / 2 - 0.8, 1.6), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false })); if (r) continue; f.position.set(0, 5.15, 0); scene.add(f); } }
  K.poster(['HE GOT US HOME', '2009'], 0, 1.25, 1.33, 1.9, 0.7, 0, { bg: '#d8b45a', smiley: false, w: 384, h: 140 });
  W.fountain = { jets: [V3(-2.6, 0.4, -2.6), V3(2.6, 0.4, -2.6), V3(-2.6, 0.4, 2.6), V3(2.6, 0.4, 2.6)] };
  K.bench(8.6, -12, true); K.bench(-8.6, -12, true); K.bench(8.6, 12, true); K.bench(-8.6, 12, true); K.bench(12.2, 8.6, false); K.bench(-12.2, -8.6, false);
  for (const [x, z] of [[-16, -16], [16, -16], [-16, 16], [16, 16], [3.8, -30], [-3.8, -44], [3.8, 34], [-3.8, 48], [-30, -3.6], [-46, -3.6], [24, 3.8]]) K.lamp(x, z);
  for (const [a, b] of [[[-16, 4.5, -16], [16, 4.5, -16]], [[16, 4.5, -16], [16, 4.5, 16]], [[-16, 4.5, 16], [-16, 4.5, -16]]]) K.bunting(a, b, { sag: 1.2 });
  for (const [x, z] of [[15.2, -13], [-15.2, 13], [27, 2.4], [-24, -4]]) K.bin(x, z);
  // round beds in the plaza's corners
  for (const [x, z] of [[-13.4, -13.4], [13.2, 13.6]]) { cyl(x, 0, z, 1.7, 0.42, '#c9b8d8', { outline: 0.05, seg: 18, kind: 'paving' }); cyl(x, 0.42, z, 1.45, 0.05, '#6a4a44', { outline: 0, seg: 18 }); W.boxes.push({ x0: x - 1.4, y0: 0, z0: z - 1.4, x1: x + 1.4, y1: 0.45, z1: z + 1.4, tag: 'bed' }); for (let i = 0; i < 34; i++) { const a = R() * 6.3, d = Math.sqrt(R()) * 1.3; K.dot(x + Math.cos(a) * d, 0.75 + R() * 0.12, z + Math.sin(a) * d, 0.2, ['#ff5c9a', '#ffffff', '#ffd23f'][d < 0.5 ? 2 : d < 0.95 ? 1 : 0]); } }
  // the clock. It is a metronome; nobody has pointed this out
  { const x = -19.8, z = 13.6; box(x - 1, 0, z - 1, x + 1, 0.6, z + 1, '#b9a4cc', 'paving', { outlineT: 0.05 }); box(x - 0.62, 0.6, z - 0.62, x + 0.62, 6.4, z + 0.62, '#e59aa6', 'plain', { outlineT: 0.06 }); B.box(x - 0.75, 1.5, z - 0.75, x + 0.75, 1.7, z + 0.75, '#fff6e8', 'plain', flat); box(x - 1.15, 6.4, z - 1.15, x + 1.15, 8.7, z + 1.15, '#fff6e8', 'plain', { outlineT: 0.07 }); cyl(x, 8.7, z, 1.75, 1.3, '#c2506a', { seg: 4, r2: 0.05, outline: 0.06 }); B.box(x - 0.36, 2.1, z + 0.6, x + 0.36, 6.1, z + 0.66, '#3a3558', 'plain', flat);
    const face = canvasTex(256, 256, (c, w, h, a = 0) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.strokeStyle = PAL.ink; c.lineWidth = 9; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke(); for (let i = 0; i < 12; i++) { c.save(); c.translate(128, 128); c.rotate(i * Math.PI / 6); c.fillStyle = i % 3 ? '#8a7aa8' : PAL.ink; c.fillRect(-4, -104, 8, i % 3 ? 12 : 22); c.restore(); } c.lineCap = 'round'; c.lineWidth = 11; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 - 52, 128 + 30); c.stroke(); c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 128 - 84); c.stroke(); c.strokeStyle = PAL.magenta; c.lineWidth = 5; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); c.stroke(); c.fillStyle = PAL.magenta; c.beginPath(); c.arc(128, 128, 9, 0, 7); c.fill(); });
    const m = new THREE.MeshToonMaterial({ map: face.tex, gradientMap: G.grad }); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), m), a = i * Math.PI / 2; f.position.set(x + Math.sin(a) * 1.17, 7.55, z + Math.cos(a) * 1.17); f.rotation.y = a; scene.add(f); }
    const pen = new THREE.Group(); pen.position.set(x, 5.9, z + 0.72); pen.add(at(part(new THREE.CylinderGeometry(0.03, 0.03, 3, 5), '#ffd23f', 0.012), 0, -1.5, 0), at(part(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16), '#ffd23f', 0.02), 0, -3, 0)); pen.children[1].rotation.x = Math.PI / 2; scene.add(pen); let last = -1;
    W.dyn.push({ update(dt, bi) { const on = W.relaysOn && W.relaysOn() > 0, b = on ? bi.b : Game.t; pen.rotation.z = Math.sin(b * Math.PI) * 0.16; const k = Math.floor(b); if (k !== last) { last = k; face.redraw(k * Math.PI / 30); } } }); }
  const GREENS = ['#54bd68', '#74c95a', '#3fae74', '#9ad04e'];
  for (const [x, z] of [[-22, -22], [22, -22], [22, 21], [-26, -9], [24, 9], [10, -27], [-10, 27], [9, 30], [-12, -36], [12, -42], [-8, 42], [16, 50], [-12, 51], [32, -20], [-34, -14], [48, 24], [-52, -22], [-8, -30], [8, 47], [30, 24]]) K.tree(x, z, 0, { h: 2.7 + R() * 1.1, r: 2.0 + R() * 0.8, color: GREENS[R() * 4 | 0], blossom: R() < 0.22 ? '#ffb8d8' : false });
  K.sign(['PARK RULES', 'NO RUNNING · NO SINGING · NO SKATING · SMILE'], -8.4, -18.9, 5, 1.5, 0);

  // ---------- the tea kiosk ----------
  { const x = 21.5, z = 14.6; cyl(x, 0, z, 2.1, 0.2, '#c9b8d8', { seg: 8, outline: 0.04 }); cyl(x, 0.2, z, 1.75, 1.0, '#7cc2ba', { seg: 8, outline: 0.05 }); cyl(x, 1.2, z, 1.95, 0.1, '#fff6e8', { seg: 8, outline: 0.03 }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.2832; cyl(x + Math.cos(a) * 1.62, 1.3, z + Math.sin(a) * 1.62, 0.06, 1.5, '#fff6e8', { seg: 5, outline: 0.015 }); } cyl(x, 1.3, z, 0.8, 1.4, '#ebc877', { seg: 8, outline: 0.03 }); cyl(x, 2.8, z, 2.7, 1.2, '#ff7a9a', { seg: 8, outline: 0.06, r2: 0.25 }); sphere(x, 4.15, z, 0.28, '#ffd23f', { outline: 0.03 }); W.boxes.push({ x0: x - 1.7, y0: 0, z0: z - 1.7, x1: x + 1.7, y1: 2.8, z1: z + 1.7 });
    K.sign(['TEA', 'JUST TEA'], x - 3.2, z - 0.8, 1.5, 0.9, -0.9, { y: 0.8, bg: '#ffe9b0' }); K.parasol(x - 0.6, z + 5.0, 0, '#5fc8e8'); K.parasol(x + 4.6, z + 2.6, 0, '#ffd23f'); }

  // ---------- EAST: the bandstand (no bands), the beat lift, a slide to the shed roof ----------
  box(33, 0, -7, 47, 1.2, 7, '#e2cfe0', 'paving', { outlineT: 0.08 }); B.box(32.8, 1.02, -7.2, 47.2, 1.24, 7.2, '#fff6e8', 'plain', fine); B.box(33.4, 1.2, -6.6, 46.6, 1.23, 6.6, WOOD, 'wood', flat);
  ramp(29, -3, 33, 3, 'x', 0, 1.2, WOOD, false, 0, 'wood');
  for (const [x, z] of [[33.5, -6.5], [46.5, -6.5], [33.5, 6.5], [46.5, 6.5]]) { cyl(x, 1.2, z, 0.26, 5.8, '#fff6fb', { outline: 0.05 }); cyl(x, 1.2, z, 0.42, 0.4, '#ffd98a', { outline: 0.03 }); cyl(x, 6.5, z, 0.3, 0.5, '#ffd98a', { outline: 0.03, r2: 0.5 }); W.boxes.push({ x0: x - 0.32, y0: 1.2, z0: z - 0.32, x1: x + 0.32, y1: 7, z1: z + 0.32 }); }
  for (const x of [38, 42]) for (const z of [-6.5, 6.5]) { cyl(x, 1.2, z, 0.16, 5.8, '#fff6fb', { outline: 0.04, seg: 8 }); W.boxes.push({ x0: x - 0.2, y0: 1.2, z0: z - 0.2, x1: x + 0.2, y1: 7, z1: z + 0.2, tag: 'post' }); }
  box(32, 7, -8, 48, 7.5, 8, '#f0609a', 'plain', { outlineT: 0.1 }); B.box(31.8, 6.7, -8.2, 48.2, 7.0, 8.2, '#ffd23f', 'plain', { outlineT: 0.04, edges: false }); B.box(33, 7.5, -7, 47, 7.52, 7, '#ff86b4', 'plain', flat);
  for (const [a, b] of [[[32, 6.7, 8.2], [48, 6.7, 8.2]], [[48, 6.7, -8.2], [32, 6.7, -8.2]], [[31.8, 6.7, -8], [31.8, 6.7, 8]]]) K.bunting(a, b, { sag: 0, size: 0.55, step: 0.8 });
  for (const z of [-5, 5]) { box(34, 1.2, z - 1, 35.6, 3.6, z + 1, '#2a2348', 'plain', { outlineT: 0.05 }); B.box(35.58, 1.4, z - 0.85, 35.64, 3.4, z + 0.85, '#4a4468', 'plain', flat); }
  K.sign(['BANDSTAND', 'NO BANDS'], 30.4, 5.4, 2.6, 1.1, -Math.PI / 2);
  rail([[32.3, 8.1, -7.7], [47.7, 8.1, -7.7], [47.7, 8.1, 7.7], [32.3, 8.1, 7.7]], { color: '#ffd23f', loop: true, round: 1.2 });
  K.lift({ x0: 48.2, z0: -2, x1: 52.2, z1: 2, y0: 0, y1: 7.5, postBase: 0 });
  K.sign(['BEAT LIFT', 'HOP ON. IT RIDES THE BEAT'], 53.5, 0, 4, 1.25, -Math.PI / 2, { bg: PAL.yellow, y: 2.3 });
  rail([[40, 8.1, -3], [40, 8.3, -9.5], [40.5, 6.2, -18], [41.5, 5.6, -27], [40, 4.95, -37.5]], { color: '#ff2e88', round: 6 });
  K.tree(53, -16, 0, { h: 3.2, color: '#9ad04e' }); K.tree(53, 17, 0, { h: 3 }); K.tree(26, -13, 0, { h: 3.0, color: '#74c95a' });

  // ---------- WEST: skate zone ----------
  box(-60, 0, 2, -54, 3, 22, '#b7a6d6', 'paving', { outlineT: 0.08 }); ramp(-54, 2, -48, 22, 'x', 3, 0, '#a08ae8'); for (let i = 0; i < 4; i++) { const z = 4.4 + i * 4.9; const g = wedgeGeo(-54, z, -48, z + 1.6, 'x', 3.02, 0.02, 0, true); B.add(g, new THREE.Matrix4(), i % 2 ? '#ff7a9a' : '#ffd23f', 'plain', flat); }
  rail([[-54.05, 3.05, 2.6], [-54.05, 3.05, 21.4]], { color: '#ffd23f', posts: false });
  box(-41, 0, 8, -35, 1, 16, '#ff8a4a', 'paving', { outlineT: 0.07 }); ramp(-45, 8, -41, 16, 'x', 0, 1, '#ffa45a'); ramp(-35, 8, -31, 16, 'x', 1, 0, '#ffa45a'); rail([[-41, 1.55, 12], [-35, 1.55, 12]], { color: '#19d3ff' }); rail([[-48, 0.75, 24.5], [-28, 0.75, 24.5]], { color: '#19d3ff' }); ramp(-30, 18, -26, 22, 'x', 1.6, 0, '#ffd23f');
  B.box(-41, 1.0, 8, -35, 1.02, 8.5, '#fff6e8', 'plain', flat); B.box(-41, 1.0, 15.5, -35, 1.02, 16, '#fff6e8', 'plain', flat);
  rail(pWave([-52, 0.9, -1.6], [-21, 0.9, -1.6], 0.55, 3), { color: '#ff2e88', round: 0 }); rail(pWave([-52, 0.9, 1.6], [-21, 0.9, 1.6], 0.55, 3), { color: '#19d3ff', round: 0 });
  K.sign(['SKATING IS PROHIBITED', 'IN THE SKATE PARK'], -38, 5.4, 5.6, 1.6, 0, { bg: '#ffe08a' });
  { const pc = ['#ff5c8a', '#5fc8e8', '#ffd23f', '#8a62c8']; for (const [x, z, r] of [[-26.5, 6, 1.6], [-46, 21.5, 1.3], [-30.5, 3.6, 1.1], [-50.5, 25, 1]]) for (let k = 0; k < 6; k++) { const a = k * 1.05; K.inlay(x + Math.cos(a) * r * 0.62, z + Math.sin(a) * r * 0.62, 0, r * (0.45 + (k % 3) * 0.13), pc[(k + (x | 0) * -1) % 4], 'plain', 0.034 + k * 0.001, 14); } }

  // ---------- NORTH-WEST: the pond, the island, the Pond Snake ----------
  K.water(-54, -52, -28, -30, -0.35, '#66c4ea'); for (const [a, b, c, d] of [[-54.4, -52.4, -27.6, -52], [-54.4, -30, -27.6, -29.6], [-54.4, -52, -54, -30], [-28, -52, -27.6, -30]]) B.box(a, -1, b, c, 0.12, d, '#d8c8dc', 'paving', { outlineT: 0.04, edges: false });
  box(-47, -1, -46, -36, 0.6, -36, GRASS, 'grass', { outlineT: 0.06 }); B.box(-47.3, -1, -46.3, -35.7, 0.1, -35.7, '#c9a878', 'sand', { outlineT: 0.04, edges: false });
  ramp(-31, -36, -28, -32, 'x', -1, 0, WOOD, false, -1, 'wood'); ramp(-50, -33, -46, -30, 'z', -1, 0, WOOD, false, -1, 'wood');
  K.tree(-44.4, -43.8, 0.6, { h: 2.4, r: 1.7, color: '#9ad04e' }); { const x = -38.4, z = -43.6; box(x - 0.9, 0.6, z - 0.7, x + 0.9, 1.7, z + 0.7, '#ff8a6a', 'wood', { outlineT: 0.04 }); for (const s of [-1, 1]) rbox(x + s * 0.55, 2.0, z, 1.35, 0.1, 1.8, 0, '#6a4a6a'); B.box(x - 0.3, 0.7, z + 0.7, x + 0.3, 1.3, z + 0.74, '#2a2140', 'plain', flat); }
  for (const [x, z] of [[-49, -46.5], [-33.4, -48.6], [-50.6, -37], [-31.6, -40], [-46, -50]]) { cyl(x, -0.34, z, 0.9, 0.04, '#5fbf74', { outline: 0.02, seg: 12 }); cyl(x + 0.8, -0.34, z + 0.7, 0.6, 0.04, '#74cc7a', { outline: 0.02, seg: 12 }); sphere(x, -0.15, z, 0.24, '#ff9dc8', { outline: 0.02, seg: 7 }); }
  for (let i = 0; i < 46; i++) { const e = i % 4, t = R(), x = e === 0 ? -53.5 : e === 1 ? -28.5 : U.lerp(-53, -29, t), z = e === 2 ? -51.5 : e === 3 ? -30.6 : U.lerp(-51, -31, t); if ((x > -51 && x < -45 && z > -34) || (x > -32 && z > -37 && z < -31) || (x < -51 && z > -47 && z < -38)) continue; const h = 1 + R() * 0.7; rod(V3(x, -0.8, z), V3(x + (R() - 0.5) * 0.2, h * 0.75, z + (R() - 0.5) * 0.2), 0.03, '#5a9a54', 0); if (R() < 0.5) cyl(x, h * 0.6, z, 0.07, 0.32, '#8a5a3c', { outline: 0.01, seg: 6 }); }
  rail([[-23, 0.9, -29], [-30, 2.2, -33], [-37.5, 1.5, -38], [-41, 2.8, -45], [-48, 1.6, -49.5], [-53.5, 2.8, -45], [-55.6, 2.6, -40]], { color: '#e09a52', round: 4, endBoost: 1.5 });
  K.sign(['SWIMMING IS', 'A PRIVILEGE'], -26.4, -45.6, 3.6, 1.4, Math.PI / 2, { smiley: true, h: 200 });

  // ---------- NORTH-EAST: the gardening shed (beat shutter) ----------
  const SH = '#7fb87a', planks = (x0, z0, x1, z1, y0 = 0, y1 = 4) => { box(x0, y0, z0, x1, y1, z1, SH, 'plain', { outlineT: 0.06 }); const al = x1 - x0 > z1 - z0, L = al ? x1 - x0 : z1 - z0; for (let t = 0.7; t < L; t += 0.75) for (const s of [0, 1]) { if (al) B.box(x0 + t, y0, (s ? z1 : z0) - 0.02, x0 + t + 0.06, y1, (s ? z1 : z0) + 0.02, '#5a9060', 'plain', flat); else B.box((s ? x1 : x0) - 0.02, y0, z0 + t, (s ? x1 : x0) + 0.02, y1, z0 + t + 0.06, '#5a9060', 'plain', flat); } };
  planks(34, -46, 46, -45.6); planks(34, -46, 34.4, -36); planks(45.6, -46, 46, -36); planks(34, -36.4, 38.25, -36); planks(41.75, -36.4, 46, -36); planks(38.25, -36.4, 41.75, -36, 3.1, 4);
  box(33.7, 4, -46.3, 46.3, 4.4, -35.7, '#4a5a6a', 'roof', { outlineT: 0.05 }); B.box(33.4, 3.86, -46.6, 46.6, 4.06, -35.4, '#fff6e8', 'plain', fine); B.box(35, 1.4, -35.98, 37.2, 2.9, -35.9, '#fff6e8', 'plain', fine); B.box(35.15, 1.55, -35.92, 37.05, 2.75, -35.86, '#8db4d8', 'plain', flat); B.box(36.05, 1.55, -35.88, 36.15, 2.75, -35.82, '#fff6e8', 'plain', flat); B.box(34.9, 1.2, -36, 37.3, 1.4, -35.6, WOOD, 'wood', fine); K.bush(35.6, -35.75, 1.4, 0.3, '#4aa564', { flowers: '#ff5c8a' }); K.bush(36.6, -35.75, 1.4, 0.3, '#4aa564', { flowers: '#ffd23f' });
  K.shutter({ face: 'z', c: -36.2, a0: 38.25, a1: 41.75, y0: 0, h: 3.1 }); K.poster(['MINISTRY GARDENING', 'NO FUN BEYOND THIS POINT'], 43.9, 2.2, -35.95, 3.4, 0.75, 0, { bg: PAL.mint, smiley: false, w: 512, h: 112 });
  K.bed(28, -30.4, 38.6, -28, 0.3); K.bed(43, -30.4, 52, -28, 0.3, ['#8a7bff', '#ffffff', '#5fc8e8']); K.bed(50.5, -46, 54, -33, 0.3, ['#ffd23f', '#ff8a4a']); K.tree(54, -51, 0, { h: 3.6 }); K.tree(28, -50, 0, { h: 3, color: '#9ad04e' });
  { const x = 31, z = -40; B.box(x - 0.7, 0.35, z - 0.5, x + 0.7, 0.8, z + 0.5, '#e8b23c', 'plain', fine); cyl(x - 0.75, 0.02, z - 0.08, 0.3, 0.16, '#2a2140', { seg: 10, outline: 0.02 }); K.bush(x, z, 0.7, 0.45, '#4aa564', { flowers: '#ff5c8a' }); W.boxes.push({ x0: x - 0.8, y0: 0, z0: z - 0.6, x1: x + 0.8, y1: 1, z1: z + 0.6, tag: 'prop' }); }

  // ---------- SOUTH-WEST: grassy hill with a tunnel, and the ridge rail ----------
  box(-50, -2, 32, -26, 3.5, 40, GRASS, 'grass', { outlineT: 0.06 }); box(-50, -2, 44, -26, 3.5, 52, GRASS, 'grass', { outlineT: 0.06 }); box(-50, 2.6, 40, -26, 3.5, 44, GRASS, 'grass', { outlineT: 0.03 });
  for (const x of [-46, -38, -30]) { sphere(x + 0.6, 2.45, 42, 0.26, '#ffe9a0', { kind: 'glow', outline: 0.02, seg: 8 }); K.light(x + 0.6, 42, 5, '#ffe0a0', 0.3); }
  for (const x of [-50.3, -25.9]) { for (const z of [39.4, 43.8]) B.box(x, 0, z, x + 0.3, 2.9, z + 0.8, STONE, 'paving', fine); B.box(x, 2.6, 39.4, x + 0.3, 3.5, 44.6, STONE, 'paving', fine); }
  ramp(-50, 26, -26, 32, 'z', 0, 3.5, GRASS, false, 0, 'grass'); ramp(-26, 32, -20, 40, 'x', 3.5, 0, GRASS, false, 0, 'grass'); ramp(-26, 44, -20, 52, 'x', 3.5, 0, GRASS, false, 0, 'grass');
  K.bush(-23.2, 41.0, 0, 1.6, HG); K.bush(-23.6, 43.1, 0, 1.3, HG, { flowers: '#ffffff' });
  for (const [x, z, r] of [[-49, 53.2, 1.4], [-41, 53.4, 1.1], [-33, 53.2, 1.5], [-52, 47, 1.3], [-52.2, 36, 1.2]]) K.bush(x, z, 0, r, '#5fb85a', { flowers: r > 1.3 ? '#ffd23f' : null });
  rail([[-48, 4.4, 36], [-30, 4.4, 36], [-24.5, 4.0, 31.5], [-19, 1.2, 26], [-15, 1.6, 19.5]], { color: '#ffd23f', round: 5, endBoost: 1 });
  K.tree(-38, 48, 3.5, { h: 3 }); K.tree(-31, 49, 3.5, { h: 2.6, color: '#9ad04e' }); K.tree(-46, 48, 3.5, { h: 3.2 });

  // ---------- SOUTH-EAST: playground (play quietly) ----------
  box(28, 0, 32, 38, 0.3, 42, '#ffd98a', 'sand', { outlineT: 0.05 }); for (const [x, z, s] of [[31, 35, 0.7], [32.3, 35.8, 0.5], [35, 39, 0.8]]) cyl(x, 0.3, z, s, s * 0.9, '#f2c46a', { seg: 10, r2: s * 0.7, outline: 0.03, kind: 'sand' });
  box(42, 0, 32, 44, 1.2, 34, '#19b8e0', 'plain', { outlineT: 0.05 }); box(44, 0, 32, 46.5, 2.5, 34, '#ff5c8a', 'plain', { outlineT: 0.05 }); ramp(46.5, 32, 53, 34, 'x', 2.5, 0, '#ffd23f'); for (const [a, b] of [[44.1, 32.1], [46.4, 32.1], [46.4, 33.9], [44.1, 33.9]]) cyl(a, 2.5, b, 0.07, 2.3, '#8a62c8', { seg: 6, outline: 0.02 }); cyl(45.25, 4.8, 33, 1.9, 1.2, '#8a62c8', { seg: 4, r2: 0.05, outline: 0.05 });
  rail([[46.5, 3.0, 32.1], [53, 0.55, 32.1]], { color: '#ff2e88', posts: false }); rail([[46.5, 3.0, 33.9], [53, 0.55, 33.9]], { color: '#ff2e88', posts: false });
  for (const x of [36, 46]) for (const dz of [-1.2, 1.2]) rod(V3(x, 0, 50 + dz), V3(x, 3.05, 50), 0.09, '#8a62c8', 0.03); rail([[36, 3.05, 50], [46, 3.05, 50]], { color: '#ff2e88', posts: false }); box(46.6, 0, 49.3, 48, 1.5, 50.7, '#19b8e0', 'plain', { outlineT: 0.05 }); K.bench(41, 54, true);
  box(30.5, 0, 49.5, 35.5, 0.3, 54.5, '#a08ae8', 'plain', { outlineT: 0.05 }); K.sign(['PLAYGROUND', 'PLEASE PLAY SITTING DOWN'], 30, 29.6, 4.4, 1.2, 0, { bg: '#ffe08a' });
  K.tree(54, 54, 0, { h: 7, r: 3, top: 2, color: '#3fae74' }); K.tree(24, 55, 0, { h: 3, color: '#74c95a' });

  // ---------- the Hedge Rail: one long loop just inside the hedges ----------
  rail([[-57.5, 1.2, -55], [-30, 2.6, -55], [-4, 1.2, -55], [24, 2.6, -55], [57.5, 1.2, -55], [57.5, 2.6, -28], [57.5, 1.2, 0], [57.5, 2.6, 28], [57.5, 1.2, 57.5], [30, 2.6, 57.5], [0, 1.4, 57.5], [-30, 2.6, 57.5], [-57.5, 1.2, 57.5], [-57.5, 1.4, 31], [-57.5, 4.0, 23], [-57.5, 4.0, 1], [-57.5, 1.4, -7], [-57.5, 2.6, -30]], { color: '#19d3ff', loop: true, round: 6 });

  // =====================================================================
  //  GREENHOUSE GARDENS (south annex, x -40..40, z 64..150)
  // =====================================================================
  lawn(-40, 64, 40, 150); K.hedge(-44, 60, -40, 154, 3.5, HG); K.hedge(40, 60, 44, 154, 3.5, HG); K.hedge(-44, 150, 44, 154, 3.5, HG); K.path([[0, 62], [0, 90]], 6, PATH); K.path([[0, 134], [0, 150]], 6, PATH); K.path([[-3, 87], [-28, 87], [-29.5, 100], [-29.5, 126], [-28, 137], [-3, 137]], 2.6, PATH, { round: 6 }); K.path([[3, 87], [28, 87], [29.5, 100], [29.5, 126], [28, 137], [3, 137]], 2.6, PATH, { round: 6 });
  { let i = 0; const RC = [['#ff4f8b', '#ffb3d1'], ['#ffd23f', '#fff2c0'], ['#ff7a5a', '#ffc0a0'], ['#c86ae0', '#e8c0f4']]; for (const [x0, x1] of [[-34, -24], [-20, -10], [10, 20], [24, 34]]) for (const [z0, z1] of [[68, 74], [78, 84]]) { const c = RC[i++ % 4]; box(x0, 0, z0, x1, 0.45, z1, '#d8c8dc', 'paving', { outlineT: 0.05 }); B.box(x0 + 0.3, 0.45, z0 + 0.3, x1 - 0.3, 0.5, z1 - 0.3, '#6a4a44', 'plain', flat); for (let x = x0 + 1.2; x < x1 - 0.5; x += 1.9) for (let z = z0 + 1.2; z < z1 - 0.5; z += 1.9) K.bush(x, z, 0.45, 0.62, '#4aa564', { flowers: c[((x + z) | 0) % 2] }); } }
  for (const z of [70, 76, 82]) { rail(pArc(0, z, 4, Math.PI, 0, 0, 0).map(([x]) => [x, 0.8 + Math.sin((x + 4) / 8 * Math.PI) * 3.4, z]), { color: '#ffd23f', round: 0, posts: false }); for (const x of [-4, 4]) { cyl(x, 0, z, 0.09, 0.8, '#ffd23f', { outline: 0.02, seg: 6 }); K.bush(x * 1.13, z, 0, 0.7, '#4aa564', { flowers: '#ffb3d1' }); } }
  rail([...pWave([-36, 1.0, 66], [-36, 1.0, 141.5], 0.8, 6), ...pWave([-36, 1.0, 141.5], [36, 1.0, 141.5], 0.8, 5).slice(1), ...pWave([36, 1.0, 141.5], [36, 1.0, 66], 0.8, 6).slice(1)], { color: '#ff2e88', round: 4 });
  // the greenhouse: iron and glass, a ridge along the top
  const GX0 = -24, GX1 = 24, GZ0 = 90, GZ1 = 134, GH = 16, GR = 23, FR = '#f6fbf4';
  const glass = (x0, y0, z0, x1, y1, z1) => box(x0, y0, z0, x1, y1, z1, '#c8f4ff', 'glass', { outlineT: 0, edges: false, nocam: true });
  glass(GX0, 0, GZ0, GX0 + 0.3, GH, GZ1); glass(GX1 - 0.3, 0, GZ0, GX1, GH, GZ1); glass(GX0, 0, GZ0, -4, GH, GZ0 + 0.3); glass(4, 0, GZ0, GX1, GH, GZ0 + 0.3); glass(-4, 5, GZ0, 4, GH, GZ0 + 0.3); glass(GX0, 0, GZ1 - 0.3, -4, GH, GZ1); glass(4, 0, GZ1 - 0.3, GX1, GH, GZ1); glass(-4, 5, GZ1 - 0.3, 4, GH, GZ1);
  for (const s of [-1, 1]) K.quad('glass', [s * 24, GH, s > 0 ? GZ1 : GZ0], [s * 24, GH, s > 0 ? GZ0 : GZ1], [0, GR, s > 0 ? GZ0 : GZ1], [0, GR, s > 0 ? GZ1 : GZ0], [[0, 0], [1, 0], [1, 1], [0, 1]], '#d8f8ff');
  const fr = (a, b, c, d, e, f) => B.box(a, b, c, d, e, f, FR, 'plain', { outlineT: 0.03, edges: false });
  for (let x = GX0; x <= GX1; x += 6) for (const z of [GZ0, GZ1]) { const h = GH + (GR - GH) * (1 - Math.abs(x) / 24); fr(x - 0.15, 0, z - 0.15, x + 0.15, h, z + 0.15); } for (let z = GZ0; z <= GZ1; z += 5.5) { for (const x of [GX0, GX1]) fr(x - 0.15, 0, z - 0.15, x + 0.15, GH, z + 0.15); for (const s of [-1, 1]) rod(V3(s * 24, GH, z), V3(0, GR, z), 0.13, FR, 0.03); }
  for (const y of [5, 10.5, GH]) { for (const z of [GZ0, GZ1]) fr(GX0, y - 0.12, z - 0.18, GX1, y + 0.12, z + 0.18); for (const x of [GX0, GX1]) fr(x - 0.18, y - 0.12, GZ0, x + 0.18, y + 0.12, GZ1); } fr(-0.2, GR - 0.1, GZ0, 0.2, GR + 0.4, GZ1); for (let z = GZ0 + 2; z < GZ1; z += 4) sphere(0, GR + 0.6, z, 0.24, '#ffd98a', { outline: 0.02, seg: 7 });
  for (const x of [GX0, GX1]) B.box(x - 0.3, 0, GZ0, x + 0.3, 0.9, GZ1, STONE, 'paving', fine); for (const z of [GZ0, GZ1]) for (const [a, b] of [[GX0, -4], [4, GX1]]) B.box(a, 0, z - 0.3, b, 0.9, z + 0.3, STONE, 'paving', fine);
  B.box(GX0 + 0.3, -0.04, GZ0 + 0.3, GX1 - 0.3, 0.04, GZ1 - 0.3, '#e2cdb8', 'paving', flat); K.inlay(0, 112, 7.4, 8.1, '#b98a94', 'paving', 0.05);
  const palm = (x, z, y, h) => { rod(V3(x, y, z), V3(x + 0.5, y + h, z), 0.16, '#a8784a', 0.03); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, p1 = V3(x + 0.5, y + h, z), p2 = V3(x + 0.5 + Math.cos(a) * 1.3, y + h + 0.5, z + Math.sin(a) * 1.3), p3 = V3(x + 0.5 + Math.cos(a) * 2.5, y + h - 0.5, z + Math.sin(a) * 2.5), sx = -Math.sin(a) * 0.32, sz = Math.cos(a) * 0.32, k = B.bucket('cloth', x, z), c = new THREE.Color(i % 2 ? '#4aa86a' : '#66bd62'); for (const t of [[p1, V3(p2.x + sx, p2.y, p2.z + sz), V3(p2.x - sx, p2.y, p2.z - sz)], [V3(p2.x + sx, p2.y, p2.z + sz), p3, V3(p2.x - sx, p2.y, p2.z - sz)]]) for (const v of t) { k.pos.push(v.x, v.y, v.z); k.nor.push(Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3); k.col.push(c.r, c.g, c.b); k.uv.push(0, 0); } } };
  for (const [x, z] of [[-18, 96], [18, 96], [-10, 124], [18, 128], [10, 100]]) { box(x - 2, 0, z - 2, x + 2, 0.9, z + 2, '#c98a6a', 'paving', { outlineT: 0.05 }); B.box(x - 1.8, 0.9, z - 1.8, x + 1.8, 0.95, z + 1.8, '#6a4a44', 'plain', flat); palm(x, z, 0.9, 3 + (Math.abs(x) % 3) * 0.8); K.bush(x - 1, z + 1, 0.9, 0.8, '#3f9a62', { flowers: '#ff8ad0' }); K.bush(x + 1.1, z - 0.9, 0.9, 0.7, '#66bd62', { flowers: '#ffffff' }); }
  // the great tree, and the spiral rail around it
  const TX = 0, TZ = 112; cyl(TX, 0, TZ, 2.4, 11.5, '#a8714a', { outline: 0.08, seg: 14, r2: 1.5, kind: 'wood' }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; rod(V3(TX + Math.cos(a) * 1.7, 1.2, TZ + Math.sin(a) * 1.7), V3(TX + Math.cos(a) * 3.3, 0, TZ + Math.sin(a) * 3.3), 0.42, '#a8714a', 0.05); rod(V3(TX, 10.4, TZ), V3(TX + Math.cos(a) * 3.6, 13, TZ + Math.sin(a) * 3.6), 0.35, '#a8714a', 0.05); }
  W.boxes.push({ x0: TX - 2, y0: 0, z0: TZ - 2, x1: TX + 2, y1: 11.5, z1: TZ + 2, tag: 'tree' });
  bPuffs(B, 'crown', [[0, 16.6, 0, 4.6], [4.6, 14.6, 2, 3.3], [-4.4, 15, -2.4, 3.5], [1, 14.2, -4.8, 3.2], [-2.4, 14.2, 4.4, 3.2], [3.6, 14.4, -3, 2.8], [-4.6, 14, 1.6, 2.6]].map(([x, y, z, r], i) => [TX + x, y, TZ + z, r, 0.85, 2, i]), TX, 13, TZ, '#2a7a6a', '#7fd07a', 11.5, 20.5, 0.12);
  for (let i = 0; i < 26; i++) { const a = R() * 6.3, d = 4 + R() * 3; K.dot(TX + Math.cos(a) * d, 13.2 + R() * 4, TZ + Math.sin(a) * d, 0.34, ['#ff8ad0', '#ffffff', '#ffd23f'][i % 3]); }
  W.camBoxes.push({ x0: TX - 6, y0: 10.8, z0: TZ - 6, x1: TX + 6, y1: 20, z1: TZ + 6 });
  const helix = pHelix(TX, TZ, 5.4, -Math.PI / 2, 2.5, 1.0, 10.6); rail([...helix, [TX - 8, 10.6, TZ + 5.4], [-16.6, 10.6, TZ + 5.4]], { color: '#ffd23f', round: 3, minSpeed: 11, posts: false });
  for (let i = 0; i < helix.length; i += 9) { const [hx, hy, hz] = helix[i], a = Math.atan2(hz - TZ, hx - TX); rod(V3(TX + Math.cos(a) * 1.8, hy - 0.2, TZ + Math.sin(a) * 1.8), V3(hx, hy - 0.2, hz), 0.06, INK, 0.02); }
  box(GX0 + 0.3, 9.7, 96, -16.5, 10.1, 128, WOOD, 'wood', { outlineT: 0.06 }); for (const z of [97, 104, 111, 118, 125]) { cyl(-17, 0, z, 0.14, 9.7, FR, { outline: 0.03, seg: 6 }); rod(V3(-17, 8.4, z), V3(-18.6, 9.7, z), 0.07, FR, 0.02); } rail([[-23.2, 11.0, 97], [-23.2, 11.0, 127]], { color: '#19d3ff', posts: false });
  for (const [x, y, z] of [[-14, 11.5, 102], [12, 12.5, 108], [-8, 12, 128], [15, 11, 120], [6, 12.5, 98]]) { rod(V3(x, y, z), V3(x, GH + (GR - GH) * (1 - Math.abs(x) / 24), z), 0.02, '#1a1230', 0); cyl(x, y - 0.5, z, 0.3, 0.5, '#c98a6a', { outline: 0.02, seg: 10, r2: 0.5 }); K.bush(x, z, y - 0.1, 0.62, '#3f9a62', { flowers: '#ff8ad0' }); }
  ramp(-30, 145, 30, 150, 'z', 0, 3.2, '#a08ae8'); for (const x of [-24, -8, 8, 24]) B.add(wedgeGeo(x - 1, 145, x + 1, 150, 'z', 0.02, 3.22, 0, true), new THREE.Matrix4(), '#ffd23f', 'plain', flat);
  // topiary: a duck, a note, a duck, a note
  for (const [x, d] of [[-26, 1], [26, 1], [-14, 0], [14, 0]]) { const z = 137.8; K.bed(x - 1.2, z - 1.2, x + 1.2, z + 1.2, 0.35, ['#ffffff']); if (d) bPuffs(B, 'crown', [[x, 1.35, z, 1.0, 0.8, 1, 1], [x + 0.75, 2.25, z, 0.6, 1, 1, 2], [x - 0.95, 1.7, z, 0.45, 1, 1, 3]], x, 1, z, '#2a7a5a', '#74c95a', 0.6, 2.8, 0.05), cyl(x + 1.4, 2.1, z, 0.16, 0.3, '#ff8a4a', { seg: 6, r2: 0.02, outline: 0.02 }); else { bPuffs(B, 'crown', [[x - 0.35, 1.0, z, 0.72, 0.75, 1, 1]], x, 0.8, z, '#2a7a5a', '#74c95a', 0.4, 1.8, 0.05); rod(V3(x + 0.25, 1.1, z), V3(x + 0.25, 3.3, z), 0.14, '#4aa564', 0.04); rod(V3(x + 0.25, 3.3, z), V3(x + 1.0, 2.6, z), 0.15, '#4aa564', 0.04); } W.boxes.push({ x0: x - 1.1, y0: 0, z0: z - 1.1, x1: x + 1.1, y1: 2.4, z1: z + 1.1 }); }
  K.bench(-10, 98, true); K.bench(10, 126, true);

  // ---------- relays, tapes, pads, drones ----------
  K.relays([
    { id: 1, pos: V3(14, 0, -4), hint: 'There’s one right by the fountain, kid. Just skate into it!' },
    { id: 2, pos: V3(-57, 3, 12), hint: 'One’s up on the skate deck, west side. Take the purple ramp straight at it.' },
    { id: 3, pos: V3(40, 0, -42), hint: 'They’ve locked one in the gardening shed, north-east. The door opens on beats *one* and *two*. Count it.' },
    { id: 4, pos: V3(-41, 0.6, -41), hint: 'One’s on the little island in the pond. Jump on the wooden rail and ride it over the water.' },
    { id: 5, pos: V3(40, 7.5, 0), hint: 'There’s one on top of the bandstand. The lift behind it rides the beat. So do the drones.' }
  ]);
  K.tapes([{ id: 1, pos: V3(-30, 0.9, -67) }, { id: 2, pos: V3(-20.5, 11.0, 109) }, { id: 3, pos: V3(0, 7.6, 0) }, { id: 4, pos: V3(10.5, 5.9, -59.2) }, { id: 5, pos: V3(54, 12.3, 54) }]);
  K.pads([{ pos: V3(0, 0, 2.9), aim: V3(0, 0, -2.6), vy: 20.5 }, { pos: V3(52, 0, 46), aim: V3(1.55, 0, 6.2), vy: 25.5 }]);
  K.drones([
    { path: [[-14, 6.4, -14], [14, 6.4, -14], [14, 6.4, 14], [-14, 6.4, 14]], speed: 3, phase: 0 },
    { path: [[34, 11.5, -6], [46, 11.5, -6], [46, 11.5, 6], [34, 11.5, 6]], speed: 2.6, phase: 0.4 },
    { path: [[-50, 6.5, 4], [-30, 6.5, 4], [-30, 6.5, 22], [-50, 6.5, 22]], speed: 2.4, phase: 0.7 },
    { path: [[-30, 7, 70], [30, 7, 70], [30, 7, 84], [-30, 7, 84]], speed: 2.8, phase: 0.2 }
  ]);
  W.passages = [[-6.8, 50, 6.8, 66], [-35, -63, -25, -48], [-4.5, 136, 4.5, 147]];

  // ---------- the people, and what they have to say ----------
  W.citizens = [
    { path: [[-16.4, -10], [-16.4, 10]] }, { path: [[10, 16.6], [-8, 16.6]] }, { path: [[1.6, 22], [1.6, 46]] }, { path: [[-1.6, 46], [-1.6, 22]] }, { path: [[1.4, -20], [1.4, -46]] }, { path: [[-1.4, -44], [-1.4, -20]] }, { path: [[-22, 0], [-48, 0]] }, { path: [[1.6, 66], [1.6, 86]] },
    { x: 6.6, z: 6.8 }, { x: 5.4, z: 8.8 }, { x: -6.8, z: 6.6 }, { x: -7.6, z: -5.2 }, { x: 7.4, z: -6.4 }, { x: 12.8, z: 2.6 }, { x: 11.4, z: -1.4 }, { x: 21.2, z: 18.2, yaw: 0.2 }, { x: 27.6, z: 18.8, yaw: -2 }, { x: 31.4, z: 5.2, yaw: 1 }, { x: 36, z: 1.4, z2: 0, y: 1.5, yaw: -1.6 }, { x: 38.4, z: -3, y: 1.5, yaw: -1.6 }, { x: 41, z: 2.4, y: 1.5, yaw: -1.4 },
    { x: -29, z: 9 }, { x: -28, z: 14 }, { x: -44, z: 4 }, { x: 34, z: 36, y: 0.6, look: { h: 0.62 } }, { x: 31, z: 38, y: 0.6, look: { h: 0.66 } }, { x: 40, z: 45, look: { h: 0.6 } }, { x: -24.6, z: -34 }, { x: 34, z: -26 }, { x: 46, z: -33.6 }, { x: 8, z: 92.8 }, { x: -7, z: 105 }, { x: 9, z: 117 }, { x: 14, z: 112 }
  ];
  W.talkers = [
    { who: 'pfister', x: -8.6, z: -9.6, yaw: 0.3, look: { top: '#8a8f9a', legs: '#4a4a5a', hair: '#d8d4e0', hat: true, style: 3 } }, { who: 'tomasz', path: [[-12, -13.6], [7, -15.4]], look: { top: '#ff7a2f', legs: '#19b8e0', hair: '#5a3a2a', hat: false } }, { who: 'anouk', x: 27, z: 34.5, yaw: -1.4, look: { h: 0.64, top: '#ffd23f', legs: '#ff5c8a', hair: '#7a4a2a', hat: false, style: 0 } },
    { who: 'ducks', x: -25.6, z: -39, yaw: -1.5, look: { top: '#3f8f6a', legs: '#5a6a4a', hat: true, style: 1 } }, { who: 'keeper', x: 40.4, z: -32.4, yaw: 0.1, look: { top: '#4a9a68', legs: '#5a4a3a', hat: true, hair: '#d8d4e0', style: 2 } }, { who: 'orchid', x: 5.4, z: 95, yaw: 3, look: { top: '#c86ae0', legs: '#4a6a5a', hat: false, style: 1 } }, { who: 'chess', x: 23.6, z: 20.6, yaw: 2.6, look: { top: '#e8d8b8', legs: '#6a5a7a', hair: '#e8e4f0', style: 0 } }
  ];

  // for the last scene: a noodle cart, pigeons, Gary's little stage
  { const E = new THREE.Group(); (W.props = {}).epilogue = E; E.visible = false; const add = (geo, c, x, y, z, ry = 0, t = 0.03) => { const m = part(geo, c, t); m.position.set(x, y, z); m.rotation.y = ry; E.add(m); return m; };
    add(new THREE.BoxGeometry(2.4, 1.1, 1.1), '#ff5c8a', 15.4, 0.75, -10); add(new THREE.BoxGeometry(2.7, 0.12, 1.4), '#fff6e8', 15.4, 1.36, -10); for (const x of [-1.2, 1.2]) add(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), INK, 15.4 + x, 2.0, -10.4, 0, 0.01); add(new THREE.BoxGeometry(3, 0.14, 1.9), '#ffd23f', 15.4, 2.75, -10); add(new THREE.CylinderGeometry(0.34, 0.28, 0.4, 14), '#6a6490', 15.9, 1.6, -10); add(new THREE.CylinderGeometry(0.17, 0.12, 0.13, 12), '#fff6e8', 14.8, 1.5, -9.7);
    add(new THREE.CylinderGeometry(1.5, 1.6, 0.16, 18), WOOD, 0.4, 0.08, -13.6); add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 5), INK, 0.7, 0.9, -12.7, 0, 0.008); add(new THREE.SphereGeometry(0.09, 8, 6), INK, 0.7, 1.68, -12.7, 0, 0.01); const t = makeToaster(1.1); t.position.set(10.05, 0.66, -12); t.rotation.y = 0.3; E.add(t);
    const pg = []; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.add(at(part(new THREE.SphereGeometry(0.15, 8, 6), '#9aa0b8', 0.015), 0, 0.16, 0), at(part(new THREE.SphereGeometry(0.075, 8, 6), '#6a7a9a', 0.012), 0, 0.32, 0.12), at(part(new THREE.ConeGeometry(0.02, 0.06, 4), '#ff8a4a', 0), 0, 0.31, 0.21)); g.children[0].scale.set(0.8, 0.8, 1.3); g.position.set(-8.6 + (i % 4 - 1.5) * 0.7 + (i % 2) * 0.3, 0, -10.6 + (i / 4 | 0) * 0.6); g.rotation.y = 3.14 + (i * 1.7 % 1.4 - 0.7); E.add(g); pg.push(g); }
    Look.bake(E); scene.add(E); W.dyn.push({ update(dt, bi) { if (!E.visible) return; pg.forEach((g, i) => { g.rotation.x = Math.max(0, Math.sin(Game.t * Math.PI + i * 0.9)) * 0.5; }); t.tip.material = t.tip.material; } }); Look.shadows(E); }

  // ---------- sky, skyline, notices ----------
  K.cityRing(0, 40, 185, 430, 130, -2, 31, { palette: ['#dfa0b0', '#a9a0dc', '#8ac0c4', '#e4c88a', '#dca488', '#98a2de'] });
  K.meadow([-62, -58, 62, 60], 900, { seed: 5, avoid: [[-18, -18, 18, 18], [-58, 0, -22, 26], [-3.4, -60, 3.4, 60], [-60, -3, -18, 3], [18, -3, 30, 3]] }); K.meadow([-39, 66, 39, 148], 420, { seed: 9, avoid: [[-24, 90, 24, 134], [-3.4, 60, 3.4, 150], [-30, 144, 30, 150]] });
  K.finish();
  W.sky = skyDome({ top: [0.20, 0.50, 0.90], mid: [0.52, 0.80, 0.97], hor: [0.98, 0.93, 0.82], low: [0.72, 0.82, 0.88], cloud: [1, 0.99, 0.96], cloudShade: [0.74, 0.80, 0.95], cloudAmt: 0.62, sun: [0.52, 0.62, 0.34], sunC: [1, 0.97, 0.84], sunSize: 0.055 }); scene.add(W.sky);
  K.smileTower(V3(150, -2, -250)); K.blimp(0, 20, 118, 50, ['PARKS ARE', 'FOR SITTING']);
  const big = (l, x, y, z, ry, o) => K.poster(l, x, y, z, 13, 6.5, ry, o); big(['ONE STEP', 'ONE SECOND'], -65.9, 12, 30, Math.PI / 2, { bg: PAL.mint }); big(['HAND ON', 'THE RAIL'], 65.9, 12, 34, -Math.PI / 2, { bg: '#ffe08a', accent: PAL.mint }); big(['TRUST THE NEWS.', 'THE NEWS TRUSTS YOU.'], 65.9, 12, -30, -Math.PI / 2, { bg: PAL.pink }); big(['CURIOSITY:', 'NOT EVEN ONCE'], -65.9, 12, -20, Math.PI / 2, { bg: '#ffe08a' }); K.poster(['PLANTS ARE', 'NATURALLY CALM'], 0, 14, 155.9, 16, 7, Math.PI, { bg: PAL.mint });
  K.poster(['NOTHING BEHIND', 'THIS HEDGE'], -30, 1.6, -59.7, 4.2, 1.5, 0, { bg: PAL.mint, smiley: false, w: 512, h: 170 });
  Look.pop(() => { K.sticker('1-2!', 37.8, 2.5, -35.9, 0, 1.2); K.sticker('UP!', 14.2, 1.7, -57.75, 0, 1.2); K.floorArrow(-50, 0.03, 12, Math.PI / 2, PAL.yellow, 3); K.floorArrow(-18.6, 0, 42, Math.PI / 2, PAL.cyan, 2); K.floorArrow(56.5, 0, 0, Math.PI / 2, PAL.magenta, 2.4); K.floorArrow(0, 0.03, 58.5, Math.PI, PAL.magenta, 2.6); K.floorArrow(0, 0.03, 105, Math.PI, PAL.yellow, 2.4); });
  // the fake hedge: it dances, because it's a hologram
  { const fake = new THREE.Mesh(new THREE.BoxGeometry(8, 3.5, 4), new THREE.MeshToonMaterial({ color: '#4aa564', map: OBTEX.leaf(), gradientMap: G.grad, transparent: true, opacity: 0.96 })); fake.position.set(-30, 1.75, -62); scene.add(fake);
    W.dyn.push({ update(dt, bi) { const k = Math.exp(-bi.phase * 6); fake.scale.set(1 + k * 0.035, 1 + k * 0.06, 1); fake.position.y = 1.75 + k * 0.1; fake.material.opacity = Math.random() < 0.01 ? 0.45 : 0.96; } }); }
  // swings, roundabout, ducks, speakers, butterflies
  { const swings = []; for (const x of [38.5, 41, 43.5]) { const pv = new THREE.Group(); pv.position.set(x, 3.0, 50); scene.add(pv); for (const dx of [-0.35, 0.35]) { const r = part(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 4), INK, 0); r.position.set(dx, -1.1, 0); pv.add(r); } pv.add(at(part(new THREE.BoxGeometry(0.9, 0.1, 0.45), '#ffd23f', 0.03), 0, -2.2, 0)); swings.push(pv); }
    const mgr = new THREE.Group(); mgr.position.set(33, 0.3, 52); scene.add(mgr); mgr.add(at(part(new THREE.CylinderGeometry(2.3, 2.3, 0.2, 20), '#ff5c8a', 0.04), 0, 0.1, 0)); for (let i = 0; i < 4; i++) { const b = part(new THREE.BoxGeometry(0.08, 1, 0.08), '#ffd23f', 0.02); b.position.set(Math.cos(i * Math.PI / 2) * 1.8, 0.7, Math.sin(i * Math.PI / 2) * 1.8); mgr.add(b); }
    const ducks = []; for (let i = 0; i < 6; i++) { const d = new THREE.Group(), s = i > 3 ? 0.6 : 1; scene.add(d); const c = i % 3 === 1 ? '#c9a07a' : i % 3 ? '#ffffff' : '#ffd23f'; d.add(at(part(new THREE.SphereGeometry(0.35, 10, 8), c, 0.03), 0, 0, 0), at(part(new THREE.SphereGeometry(0.22, 10, 8), i % 3 === 1 ? '#3f8f6a' : c, 0.03), 0.28, 0.32, 0), at(part(new THREE.ConeGeometry(0.08, 0.2, 6), '#ff7a2f', 0), 0.52, 0.3, 0), at(part(new THREE.ConeGeometry(0.14, 0.3, 5), c, 0.02), -0.36, 0.14, 0)); d.children[0].scale.set(1.25, 0.75, 0.85); d.children[2].rotation.z = -Math.PI / 2; d.children[3].rotation.z = 0.9; d.scale.setScalar(s); ducks.push({ d, a: i * 1.05, r: 4 + (i % 3) * 1.3, cx: -47 + (i % 2) * 9.5, cz: -35 - Math.floor(i / 2) * 6.4 }); }
    const cones = []; for (const z of [-5, 5]) { const c = part(new THREE.CylinderGeometry(0.55, 0.35, 0.12, 14), '#ffd23f', 0.02); c.rotation.z = Math.PI / 2; c.position.set(35.7, 2.4, z); scene.add(c); cones.push(c); }
    const NB = 40, bg = new THREE.BufferGeometry(), barr = new Float32Array(NB * 3), bcol = new Float32Array(NB * 3), bfs = [], rr = U.rng(77); for (let i = 0; i < NB; i++) { bfs.push({ cx: GX0 + 4 + rr() * 40, cy: 2 + rr() * 10, cz: GZ0 + 4 + rr() * 36, a: rr() * 6, s: 0.5 + rr() }); const c = new THREE.Color(['#ff2e88', '#ffd23f', '#19d3ff', '#ffffff'][i % 4]); bcol.set([c.r, c.g, c.b], i * 3); }
    bg.setAttribute('position', new THREE.BufferAttribute(barr, 3)); bg.setAttribute('color', new THREE.BufferAttribute(bcol, 3)); const wing = canvasTex(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(32 + s * 14, 24, 13, 17, s * 0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(32 + s * 11, 45, 9, 11, s * -0.4, 0, 7); c.fill(); } c.fillStyle = '#1a1230'; c.fillRect(30, 14, 4, 38); }).tex, bpts = new THREE.Points(bg, new THREE.PointsMaterial({ size: 0.42, vertexColors: true, map: wing, alphaTest: 0.5 })); bpts.frustumCulled = false; scene.add(bpts);
    W.dyn.push({ update(dt, bi) { const sw = Math.sin((bi.b % 2) / 2 * Math.PI * 2), on = W.relaysOn(); swings.forEach((s, i) => { s.rotation.x = sw * (on ? 0.5 + i * 0.1 : 0.06) * (i % 2 ? -1 : 1); }); mgr.rotation.y += dt * (0.1 + on * 0.4);
      const cw = Look.isAwake(V3(-41, 0, -41)) ? -1 : 1; for (const k of ducks) { k.a += dt * 0.25 * cw; k.d.position.set(k.cx + Math.cos(k.a) * k.r * 0.4, -0.28 + Math.sin(bi.b * Math.PI) * 0.05, k.cz + Math.sin(k.a) * k.r * 0.3); k.d.rotation.y = -k.a - Math.PI / 2 * cw; }
      const kick = Math.exp(-bi.phase * 7); for (const c of cones) c.scale.set(1 + kick * 0.3, 1, 1 + kick * 0.3);
      for (let i = 0; i < NB; i++) { const b = bfs[i]; b.a += dt * b.s; barr[i * 3] = b.cx + Math.sin(b.a * 1.3) * 3; barr[i * 3 + 1] = b.cy + Math.sin(b.a * 4) * 0.4; barr[i * 3 + 2] = b.cz + Math.cos(b.a) * 3; } bg.attributes.position.needsUpdate = true; } });
    for (const g of [mgr, ...swings, ...ducks.map(d => d.d)]) Look.shadows(Look.bake(g)); for (const c of cones) Look.shadows(c); }
  return W;
}
