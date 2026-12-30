// ============================================================
//  LIFE — people, cars, boats, birds
// ============================================================
const Life = (() => {
  const aboard = [], SEAT = 0.74;      // (from someone's feet, standing, to the underside of their thighs, sitting)
  let W, cars = [], buses = [], boats = [], flocks = [], pigeons = [], ducks = [], gulls = [];
  let birdIM, duckIM, swanIM, dogIM;
  const walkers = [], standers = [], all = [], dogs = [], actors = [];
  const L = { crowdNear: 0 };
  const STYLE = {
    business: ['#2a2f45', '#3e4a6a', '#6a6a72', '#1f2433', '#8a5a4a', '#c9c2b4', '#2f5f8a', '#e8e2d4', '#7a2f3a'],
    park: ['#6f8a5a', '#b8743a', '#d9a441', '#7a6a9a', '#4a6a8a', '#c4523a', '#e8dcc0'],
    market: ['#e8b84a', '#c4523a', '#3e8f86', '#d9779a', '#f2efe6', '#8a5a9e', '#2f8f9d', '#e4572e'],
    canals: ['#5a7a8a', '#9a6a4a', '#d9c9a8', '#3a4a5a', '#a03a3a', '#e8dcc0', '#4a6a5a'],
    oldtown: ['#c46a4a', '#e8d4a0', '#6a8aa0', '#a0a07a', '#7a4a6a', '#f2efe6'],
    lake: ['#f2efe6', '#4aa0c8', '#e88a6a', '#e8c84a', '#2f8f9d', '#e4572e', '#ffffff'],
    docks: ['#ff8a3a', '#3a4a5a', '#e8c84a', '#5a5a62', '#2f5f8a'],
    obs: ['#7a6a9a', '#3a4a6a', '#c9c2b4', '#5a6a4a', '#b8743a'],
  };
  const PANTS = ['#2a2f45', '#3a3a42', '#4a5a7a', '#6a5a4a', '#1f1f28', '#c9c2b4', '#5a4a3a', '#2f4a6a'];
  const SKIN = ['#f0c8a0', '#d9a07a', '#a8704a', '#7a4a32', '#e8b890', '#c68c5a'];
  const HAIR = ['#1f1a18', '#3a2a20', '#5a3a24', '#8a5a30', '#c8a060', '#9a9a9a', '#2a1f1a', '#7a2f1f', '#e8e2d4'];
  const HATS = ['#c4523a', '#2f5f8a', '#e8c84a', '#3e8f86', '#f2efe6'];
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _c = new THREE.Color(), _v = V3(), _s = V3(), _e = new THREE.Euler();
  const Y = V3(0, 1, 0);

  // ---------- who is out at what hour ----------
  // for each kind of place, how many of its people are about: [time of day, share]… (0 midnight, .25 sunrise, .5 noon, .75 sunset)
  const OUT = {
    business: [[0, 0.16], [0.20, 0.18], [0.27, 0.75], [0.33, 1], [0.42, 0.8], [0.52, 1], [0.60, 0.75], [0.72, 1], [0.82, 0.6], [0.93, 0.32], [1, 0.16]],
    park: [[0, 0.04], [0.20, 0.05], [0.26, 0.45], [0.36, 0.8], [0.50, 1], [0.68, 1], [0.77, 0.6], [0.86, 0.18], [1, 0.04]],
    market: [[0, 0.06], [0.20, 0.10], [0.27, 0.65], [0.34, 1], [0.55, 1], [0.66, 0.75], [0.80, 0.5], [0.90, 0.22], [1, 0.06]],
    canals: [[0, 0.16], [0.20, 0.08], [0.28, 0.4], [0.38, 0.7], [0.55, 0.85], [0.72, 1], [0.88, 0.85], [0.95, 0.45], [1, 0.16]],
    oldtown: [[0, 0.14], [0.20, 0.08], [0.28, 0.45], [0.38, 0.8], [0.55, 1], [0.74, 1], [0.88, 0.75], [0.95, 0.4], [1, 0.14]],
    lake: [[0, 0.08], [0.20, 0.06], [0.27, 0.4], [0.40, 0.75], [0.55, 1], [0.76, 1], [0.88, 0.55], [0.95, 0.25], [1, 0.08]],
    docks: [[0, 0.12], [0.20, 0.3], [0.25, 0.9], [0.36, 1], [0.60, 1], [0.72, 0.5], [0.85, 0.2], [1, 0.12]],
    obs: [[0, 0.7], [0.22, 0.1], [0.30, 0.2], [0.50, 0.6], [0.70, 0.7], [0.82, 1], [1, 0.7]],
    cafe: [[0, 0.22], [0.20, 0.02], [0.27, 0.5], [0.34, 0.85], [0.42, 0.5], [0.52, 1], [0.60, 0.6], [0.70, 0.85], [0.78, 1], [0.90, 1], [0.96, 0.6], [1, 0.22]],
    bench: [[0, 0.08], [0.22, 0.05], [0.32, 0.5], [0.52, 1], [0.76, 1], [0.86, 0.4], [1, 0.08]],
    kids: [[0, 0], [0.27, 0], [0.32, 0.6], [0.40, 0.45], [0.58, 0.8], [0.66, 1], [0.78, 0.7], [0.84, 0], [1, 0]],
  };
  const outNow = {}; let outT = -1;
  // (somebody comes or goes only while you are not looking, or from far away)
  function present(p, fx, fz) {
    if (p.free === undefined) { p.free = !!(p.when || p.play || p.flag || p.inst || p.drum || p.loop || p.seat !== undefined || p.script || p.nearBusk || p.gest && p.gest.kind === 'taichi'); p.u = p.u ?? (p.ph * 37.73) % 1; p.hr = p.sc < 0.8 ? 'kids' : p.pose === 'sit' ? (p.onBench ? 'bench' : 'cafe') : OUT[p.style] ? p.style : 'business'; }
    if (p.free) return true;
    const want = p.u < outNow[p.hr]; if (want !== p.on) { const cp = G.camera.position, dx = p.x - cp.x, dz = p.z - cp.z, d = Math.hypot(dx, dz); if (p.on === undefined || d > 95 || (d > 14 && (dx * camF.x + dz * camF.z) < -0.1 * d) || Game.state !== 'play') { p.on = want; if (p.segs && !p.bike && (p.hr === 'park' || p.hr === 'lake')) { const early = Sky.phase > 0.21 && Sky.phase < 0.34; if (p.j0 === undefined) { p.j0 = p.jog; p.s0 = p.sp; } p.jog = p.j0 || early && (p.u * 7.7) % 1 < 0.55 && p.sc > 0.8; p.sp = p.jog && !p.j0 ? 2.5 + (p.u * 13) % 1 * 0.7 : p.s0; } } }
    return p.on;
  }
  const camF = V3();
  function hours() { const h = Sky.phase, wet = 1 - 0.55 * WX.S.rain - 0.15 * WX.S.snow; for (const k in OUT) { const T = OUT[k]; let i = 0; while (i < T.length - 2 && T[i + 1][0] <= h) i++; const [a, b] = [T[i], T[i + 1]]; outNow[k] = U.lerp(a[1], b[1], U.clamp((h - a[0]) / (b[0] - a[0]), 0, 1)) * (k === 'cafe' || k === 'bench' || k === 'kids' ? wet * wet : wet); } G.camera.getWorldDirection(camF); }

  // ---------- people: the model sheet's body parts (KIT.BODY), one instanced mesh per variant ----------
  // Each variant packs the people near the camera that wear it into its own first slots, so a variant nobody nearby
  // wears costs nothing. A part's `sh` is a shade of the instance colour; parts with a fixed `col` go in a second mesh.
  const PM = {}, PV = [];
  function personMeshes(n) {
    const mat = () => toon('#ffffff', { noCache: true });
    const mk = (g, cnt = n) => { const im = new THREE.InstancedMesh(g, mat(), cnt); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.setColorAt(0, _c.set('#ffffff')); im.userData.n = 0; W.group.add(im); return im; };
    const B = KIT.BODY;
    // a list of primitives → { t: tinted mesh, f: fixed-colour mesh }
    const variant = (list, cnt = n) => {
      const tinted = list.filter(q => !q.col), fixed = list.filter(q => q.col), v = {};
      const geo = (L, fix) => mergeParts(L.map(q => [Models.geo(q), Models.mat(q), fix ? q.col : '#' + _c.setRGB(q.sh ?? 1, q.sh ?? 1, q.sh ?? 1).getHexString()]));
      if (tinted.length) v.t = mk(geo(tinted), cnt); if (fixed.length) v.f = mk(geo(fixed, true), cnt);
      PV.push(v); return v;
    };
    const each = (o) => { const r = {}; for (const k in o) r[k] = variant(o[k]); return r; };
    PM.torso = each(B.torso); PM.leg = { trousers: variant(B.leg.trousers, n * 2), bare: variant(B.leg.bare, n * 2) };
    PM.arm = variant(B.arm.sleeve, n * 2); PM.hand = variant(B.hand, n * 2); PM.head = variant(B.head);
    PM.hair = each(B.hair); PM.hat = each(B.hat); PM.acc = {}; for (const k in B.acc) PM.acc[k] = variant(B.acc[k].parts);
    // sitting: thighs forward, shins down (both legs)
    const merge = (parts) => mergeParts(parts.map(([g, m]) => [g, m, '#ffffff']));
    const sit = merge([
      [new THREE.CylinderGeometry(0.09, 0.08, 0.44, 6), T4(-0.11, 0, 0.2, Math.PI / 2, 0, 0)], [new THREE.CylinderGeometry(0.09, 0.08, 0.44, 6), T4(0.11, 0, 0.2, Math.PI / 2, 0, 0)],
      [new THREE.CylinderGeometry(0.075, 0.065, 0.46, 6), T4(-0.11, -0.22, 0.43)], [new THREE.CylinderGeometry(0.075, 0.065, 0.46, 6), T4(0.11, -0.22, 0.43)],
      [new THREE.BoxGeometry(0.13, 0.08, 0.24), T4(-0.11, -0.43, 0.49)], [new THREE.BoxGeometry(0.13, 0.08, 0.24), T4(0.11, -0.43, 0.49)],
    ]);
    PM.sit = { t: mk(sit) }; PV.push(PM.sit);
    const flag = mergeParts([[new THREE.CylinderGeometry(0.02, 0.02, 1.7, 4), T4(0, -0.2, 0), '#3a3550'], [new THREE.BoxGeometry(0.02, 0.32, 0.48), T4(0, 0.5, 0.25), '#ffffff']]);
    PM.flag = { t: mk(flag, 8) }; PV.push(PM.flag);
    // an umbrella, held in front of the chest and tipped back over the head
    const um = [[new THREE.ConeGeometry(0.66, 0.26, 8, 1, true), T4(0, 0.98, 0), '#ffffff'], [new THREE.CylinderGeometry(0.013, 0.013, 1.12, 5), T4(0, 0.5, 0), '#2b2733'], [new THREE.CylinderGeometry(0.02, 0.02, 0.12, 5), T4(0, -0.05, 0), '#8a5a34']];
    PM.umb = { t: mk(mergeParts(um), Math.min(n, 90)) }; PM.umb.t.material.side = THREE.DoubleSide; PV.push(PM.umb);
    // the marching band's instruments (held in front, bells outwards) and drums
    const BR = '#d9a63a', bell = (r, l, m) => [new THREE.CylinderGeometry(r, 0.025, l, 10, 1, true), m, BR], inst = {
      horn: [[new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), T4(0, 0, 0.3, Math.PI / 2, 0, 0), BR], bell(0.09, 0.2, T4(0, 0, 0.62, Math.PI / 2, 0, 0)), [new THREE.BoxGeometry(0.05, 0.13, 0.17), T4(0, -0.05, 0.26), BR]],
      slide: [[new THREE.CylinderGeometry(0.016, 0.016, 0.95, 6), T4(0.03, -0.03, 0.5, Math.PI / 2, 0, 0), BR], [new THREE.CylinderGeometry(0.016, 0.016, 0.7, 6), T4(-0.06, 0.02, 0.4, Math.PI / 2, 0, 0), BR], bell(0.12, 0.26, T4(-0.06, 0.02, 0.82, Math.PI / 2, 0, 0))],
      tuba: [[new THREE.TorusGeometry(0.26, 0.055, 6, 14), T4(0.05, -0.28, 0.26), BR], [new THREE.CylinderGeometry(0.06, 0.05, 0.75, 8), T4(-0.2, 0.12, 0.24), BR], [new THREE.CylinderGeometry(0.33, 0.07, 0.42, 12, 1, true), T4(-0.2, 0.66, 0.24), BR]],
      snare: [[new THREE.CylinderGeometry(0.2, 0.2, 0.2, 12), T4(0, -0.5, 0.34), '#f2ead8'], [new THREE.CylinderGeometry(0.21, 0.21, 0.03, 12), T4(0, -0.39, 0.34), '#b5362f'], [new THREE.CylinderGeometry(0.21, 0.21, 0.03, 12), T4(0, -0.61, 0.34), '#b5362f']],
      bass: [[new THREE.CylinderGeometry(0.42, 0.42, 0.36, 16), T4(0, -0.36, 0.5, 0, 0, Math.PI / 2), '#f2ead8'], [new THREE.CylinderGeometry(0.435, 0.435, 0.05, 16), T4(0.17, -0.36, 0.5, 0, 0, Math.PI / 2), '#b5362f'], [new THREE.CylinderGeometry(0.435, 0.435, 0.05, 16), T4(-0.17, -0.36, 0.5, 0, 0, Math.PI / 2), '#b5362f']],
    };
    PM.inst = {}; for (const k in inst) { PM.inst[k] = { t: mk(mergeParts(inst[k]), 6) }; PM.inst[k].t.material.side = THREE.DoubleSide; PV.push(PM.inst[k]); }
    // the buskers' (buskers.js)
    { const q = Busker.parts(); PM.busk = {}; for (const k in q) { PM.busk[k] = { t: mk(mergeParts(q[k]), 6) }; PM.busk[k].t.material.side = THREE.DoubleSide; PV.push(PM.busk[k]); } }
    PM.cap = n;
    // close up: the soft bodies of people.js, for a hundred or so
    const F = Folk.build(), nn = Math.min(n, 80), im = (g, c) => { const q = mk(g, c); q.material.side = THREE.DoubleSide; return q; }, V = (q, c = nn) => { const v = {}; if (q.t) v.t = im(q.t, c); if (q.f) v.f = im(q.f, c); PV.push(v); return v; }, all = (o, c) => { const r = {}; for (const k in o) r[k] = V(o[k], c); return r; };
    NM.torso = all(F.torso); NM.hair = all(F.hair); NM.hat = all(F.hat); for (const k of ['thigh', 'shin', 'shorts', 'bareThigh', 'bareShin', 'upper', 'fore', 'sleeve', 'bareUpper', 'bareFore', 'hand']) NM[k] = V(F[k], nn * 2); for (const k of ['sit', 'sitBare', 'head', 'beard', 'glasses']) NM[k] = V(F[k]); NM.acc = all(F.acc); NM.cap = nn;
  }
  const NM = {}; let nearN = 0;
  // one instance of a variant: matrix, and the colour of its tinted part
  function put(v, m, col) {
    if (v.t) { const k = v.t.userData.n++; if (k < v.t.instanceMatrix.count) { v.t.setMatrixAt(k, m); v.t.setColorAt(k, _c.setHex(col)); } }
    if (v.f) { const k = v.f.userData.n++; if (k < v.f.instanceMatrix.count) v.f.setMatrixAt(k, m); }
  }
  // what people wear, by district (and by chance)
  // (close up only: spectacles, a beard, other hair, a T-shirt or shorts on a warm day — all from the number each person is born with)
  function detail(p) { const q = (k) => (p.ph * k) % 1, man = p.torso !== 'dress' && (p.hairV === 'short' || p.hairV === 'curls'), kid = p.sc < 0.8, warm = ['lake', 'park', 'market', 'canals'].includes(p.style); p.dt = { spec: !kid && q(53.7) < 0.2, beard: man && !kid && q(71.3) < 0.3, hair: p.hairV === 'short' && q(31.9) < 0.3 ? 'curls' : p.hairV === 'short' && !kid && !p.hat && q(17.3) < 0.12 ? 'bald' : p.hairV, tee: p.torso === 'jacket' && warm && !(p.acc || []).includes('vest') && q(23.1) < 0.6, shorts: p.leg === 'trousers' && p.torso !== 'coat' && warm && q(41.7) < (kid ? 0.6 : 0.3) }; return p.dt; }
  const HATC = ['#c4523a', '#2f5f8a', '#e8c84a', '#3e8f86', '#f2efe6', '#e8dcc0', '#1f1f28'];
  const ACCC = ['#8a5a4a', '#2f8f9d', '#b8743a', '#1b1a24', '#e8d4a0', '#c4523a', '#5a6a4a', '#3a4a6a'];
  function dress(p, style, r, kid) {
    const ch = (q) => r() < q, any = (a) => a[Math.floor(r() * a.length)];
    const warm = style === 'lake' || style === 'park' || style === 'market';
    p.torso = !kid && ch(warm ? 0.22 : style === 'oldtown' ? 0.14 : 0.06) ? 'dress' : !kid && ch(style === 'oldtown' || style === 'business' || style === 'obs' ? 0.22 : 0.06) ? 'coat'
      : ch(kid ? 0.5 : style === 'canals' || style === 'docks' ? 0.32 : 0.14) ? 'hoodie' : 'jacket';
    p.leg = p.torso === 'dress' ? 'bare' : 'trousers';
    p.hairV = p.torso === 'dress' ? any(['long', 'long', 'bob', 'bun']) : any(['short', 'short', 'short', 'long', 'bob', 'bun']);
    p.hat = null;
    if (ch(kid ? 0.3 : 0.24)) p.hat = style === 'docks' && ch(0.5) ? 'hardhat' : warm && p.torso === 'dress' ? 'sunhat' : kid || style === 'obs' || style === 'canals' ? any(['beanie', 'cap']) : any(['cap', 'cap', 'beanie', warm ? 'sunhat' : 'cap']);
    p.hatC = _c.set(p.hat === 'hardhat' ? '#f2c14e' : any(HATC)).getHex();
    const acc = [];
    if (ch(kid ? 0.45 : style === 'obs' || style === 'park' ? 0.2 : 0.08)) acc.push('backpack');
    else if (!kid && ch(style === 'business' ? 0.35 : 0.1)) acc.push('bag');
    if (!kid && style === 'market' && ch(0.22)) acc.push('shopping');
    if (!kid && style === 'oldtown' && ch(0.08) && !p.jog) acc.push('cane');
    if (!kid && (style === 'oldtown' || style === 'obs') && p.torso !== 'dress' && ch(0.25)) acc.push('scarf');
    if ((style === 'canals' || style === 'business') && !p.hat && ch(0.14)) acc.push('headphones');
    if (!kid && style === 'docks' && p.torso === 'jacket' && ch(0.25)) acc.push('vest');
    p.acc = acc; p.accC = acc.map(a => _c.set(a === 'vest' ? '#ff8a3a' : any(ACCC)).getHex());
  }
  function person(style, r, o = {}) {
    const pal = STYLE[style] || STYLE.business;
    const kid = !o.sit && r() < 0.08;
    const p = {
      top: _c.set(pal[Math.floor(r() * pal.length)]).getHex(), pants: _c.set(PANTS[Math.floor(r() * PANTS.length)]).getHex(),
      skin: _c.set(SKIN[Math.floor(r() * SKIN.length)]).getHex(),
      hair: _c.set(HAIR[Math.floor(r() * HAIR.length)]).getHex(),
      sc: kid ? 0.62 + r() * 0.1 : 0.9 + r() * 0.16, wide: 0.92 + r() * 0.2, t: r() * 9, x: 0, y: 0, z: 0, yaw: 0, ph: r() * 6, style,
    };
    dress(p, style, r, kid); if (o.apron) { p.acc = ['apron']; p.accC = [0xf2efe6]; }
    all.push(p);
    return Object.assign(p, o);
  }
  // the hat owner: runs after it, catches up, puts it on, strolls back, waits for the next gust
  function hatScript(a, dt) {
    const h = W.hatChase, x0 = h.x0;
    let tx = h.x - 2.2, run = 0;
    if (h.st === 'blow') run = 1;
    else if (h.st === 'rest') { tx = h.x - 0.6; run = Math.abs(a.x - tx) > 0.3 ? 1 : 0; }
    else if (h.st === 'carried') { tx = h.x - 0.6; a.gest = a.gest && a.gest.kind === 'cheer' ? a.gest : { kind: 'cheer', t0: Game.t, until: Game.t + 1.6 }; }
    else if (h.st === 'walkback') { tx = h.x; run = 0.4; }
    else tx = x0;
    const dx = tx - a.x; a.x += U.clamp(dx, -dt * 6, dt * 6); a.z = shoreZ(a.x) - 34 - 2.2; a.y = terrainAt(a.x, a.z);
    a.yaw = Math.abs(dx) > 0.05 ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : a.yaw;
    a.t += dt; return run;
  }
  const pickStyle = (x, z) => { const d = districtAt(x, z); return d ? d.key : 'business'; };
  let slot = 0, flagN = 0;
  // arm angles (about x: negative is forward/up; about z: out to the side) for a pose or a gesture
  const _arm = { lx: 0, lz: 0, rx: 0, rz: 0, le: 0, re: 0, prop: false };
  // the same for the bodies with elbows (le, re: how far each is bent)
  function bend(p, swing, pose) {
    const a = _arm; a.prop = false; a.inn = 0; const t = Game.t, br = Math.sin(t * 1.3 + p.ph) * 0.03;
    if (pose === 'walk') { const j = p.jog || p.skate ? 1 : 0; a.lx = -swing * 0.85; a.rx = swing * 0.85; a.lz = -0.07; a.rz = 0.07; a.le = 0.28 + j * 1.1 + Math.max(0, swing) * 0.6; a.re = 0.28 + j * 1.1 + Math.max(0, -swing) * 0.6; }
    else if (pose === 'sit') { a.lx = a.rx = -0.38; a.lz = -0.06; a.rz = 0.06; a.le = a.re = 0.85; }
    else if (pose === 'ground') { a.lx = 0.35; a.rx = -0.4; a.lz = -0.4; a.rz = 0.2; a.le = 0.1; a.re = 0.9; }
    else { const st = Math.floor(p.ph * 7) % 4; a.lz = -0.09; a.rz = 0.09; a.lx = 0.02 + br; a.rx = 0.02 - br; a.le = a.re = 0.22; if (st === 1) { a.lz = -0.42; a.lx = 0.32; a.le = 1.5; } else if (st === 2) { a.lx = a.rx = -0.30; a.lz = -0.10; a.rz = 0.10; a.le = 1.5; a.re = 1.62; a.inn = 1.15; } else if (st === 3) { a.rx = 0.25; a.lx = 0.25; a.le = a.re = 0.75; a.lz = -0.2; a.rz = 0.2; } }
    if (pose === 'bike') { a.lx = a.rx = -0.98; a.lz = -0.10; a.rz = 0.10; a.le = a.re = 0.32; }
    if (p.sport) game1(a, p, 1);
    if (p.flag) { a.rx = -2.6; a.rz = 0.12; a.re = 0.2; }
    if (p.brolly) { a.rx = -0.42; a.rz = -0.2; a.re = 1.35; }
    if (p.inst) { const d = p.inst === 'snare' || p.inst === 'bass'; if (d) { const k = p.beatK || 0; a.lx = a.rx = -0.35; a.lz = 0.1; a.rz = -0.1; a.re = 1.0 + 0.4 * k; a.le = 1.0 + (p.inst === 'snare' ? 0.4 * (1 - k) : 0); } else { a.lx = a.rx = -0.75; a.lz = 0.22; a.rz = -0.22; a.le = a.re = 1.2; } }
    if (p.phone && pose !== 'walk') { a.prop = true; if (pose === 'sit') { a.rx = -0.55; a.re = 1.35; a.rz = -0.1; } else { a.rx = -0.5; a.re = 1.5; a.rz = -0.12; } }
    const q = p.gest; if (q && t < q.until) { const k = Math.min(1, (t - q.t0) * 5, (q.until - t) * 5), s = (o) => { for (const n in o) a[n] = U.lerp(a[n], o[n], k); };
      if (q.kind === 'wave') s({ rx: -2.55, rz: 0.35, re: 0.45 + Math.sin(t * 12) * 0.35 }); else if (q.kind === 'point') s({ rx: -1.5, rz: 0.05, re: 0.05 }); else if (q.kind === 'clap') { const c = Math.abs(Math.sin(t * 9)) * 0.22; s({ lx: -0.7, rx: -0.7, lz: 0.42 - c, rz: -0.42 + c, le: 1.0, re: 1.0 }); } else if (q.kind === 'cheer') { const c = Math.sin(t * 8) * 0.12; s({ lx: -2.75 + c, rx: -2.75 - c, lz: -0.3, rz: 0.3, le: 0.25, re: 0.25 }); }
      else if (q.kind === 'taichi') { const u = Math.sin(t * 0.8 + p.ph * 0.1); a.lx = a.rx = -0.4 - (u * 0.5 + 0.5) * 1.0; a.lz = -0.3 - u * 0.3; a.rz = 0.3 + u * 0.3; a.le = a.re = 0.6 - u * 0.4; } }
    return a;
  }
  // arms for a game: p.act says how far into the move they are (see Town.games)
  function game1(a, p, elbows) {
    const k = p.act || 0, e = elbows ? 1 : 0;
    if (p.sport === 'bat') { const s = U.clamp(k - 1, -1, 1); a.rx = -0.75 - Math.max(0, s) * 0.55 + Math.max(0, -s) * 0.45; a.rz = -0.05 + Math.max(0, -s) * 0.75 - Math.max(0, s) * 0.25; a.re = 0.75 * e; a.lx = -0.35; a.lz = -0.25; a.le = 0.9 * e; }
    else if (p.sport === 'shoot') { if (k <= 2) { const s = Math.max(0, k - 1); a.rx = -0.30 - 0.30 * s; a.re = 0.35 * e + 0.55 * s * e; a.rz = 0.02; a.lx = -0.15; a.lz = -0.2; a.le = 0.5 * e; } else { const s = Math.min(1, k - 3 < 0 ? 0 : k - 3); a.rx = U.lerp(-0.7, -2.55, s); a.lx = U.lerp(-0.7, -2.35, s); a.re = U.lerp(0.9, 0.45, s) * e; a.le = U.lerp(0.9, 0.6, s) * e; a.rz = -0.12; a.lz = 0.12; } }
    else if (p.sport === 'kite') { const s = Math.sin(Game.t * 1.7 + p.ph) * 0.18; a.lx = a.rx = -1.25 + s; a.rx += Math.sin(Game.t * 2.3) * 0.12; a.lz = 0.12; a.rz = -0.12; a.le = a.re = 0.45 * e; }
    else if (p.sport === 'catch') { a.lx = a.rx = -0.55; a.lz = -0.05; a.rz = 0.05; a.le = a.re = 0.9 * e; }
  }
  // one person close up. Knees: the leg on its way forward folds and lifts, the one behind pushes off straight
  const _h = new THREE.Matrix4(), _t1 = new THREE.Matrix4(), _t2 = new THREE.Matrix4();
  function close(p, m, swing, pose) {
    const N = NM, d = p.dt || detail(p), kid = p.sc < 0.8, tee = d.tee && WX.S.snow < 0.3 && WX.S.rain < 0.3, short = d.shorts && WX.S.snow < 0.3, bare = p.leg === 'bare', top = tee ? 'tee' : p.torso === 'dress' && pose === 'sit' ? 'dressSit' : p.torso, lean = pose === 'walk' ? (p.jog || p.skate ? 0.14 : 0.03) : pose === 'bike' ? 0.24 : 0; nearN++;
    if (lean) { _t1.makeRotationX(lean); _t1.setPosition(0, 0, 0); _t2.makeTranslation(0, -0.84, 0); _h.makeTranslation(0, 0.84, 0).multiply(_t1).multiply(_t2); _h.premultiply(m); } else _h.copy(m); const b = _t3.copy(_h);
    put(N.torso[top], b, p.top);
    // the head: a little turn of its own; children's are bigger
    const lk = pose === 'walk' ? 0 : Math.sin(Game.t * 0.4 + p.ph * 5) * Math.sin(Game.t * 0.23 + p.ph) * 0.5, nod = p.phone && pose !== 'walk' ? 0.42 : -lean * 0.7; _e.set(nod, lk, 0, 'YXZ'); _t1.makeRotationFromEuler(_e); const ks = kid ? 1.24 : 1.03; _t1.scale(_s.set(ks, ks, ks)); _t1.setPosition(0, 1.5, 0); _t2.makeTranslation(0, -1.5, 0); _e.order = 'XYZ'; _h.copy(b).multiply(_t1).multiply(_t2);
    put(N.head, _h, p.skin); put(N.hair[p.hat ? (d.hair === 'long' || d.hair === 'bob' ? d.hair + 'H' : 'shortH') : d.hair] || N.hair.short, _h, p.hair); if (d.beard) put(N.beard, _h, p.hair); if (d.spec) put(N.glasses, _h, 0xffffff); if (p.hat) put(N.hat[p.hat], _h, p.hatC);
    if (pose === 'sit') { _m2.makeTranslation(0, 0.8, 0.02); put(bare ? N.sitBare : N.sit, _m3.multiplyMatrices(m, _m2), bare ? p.skin : p.pants); }
    else for (const [sx, sw, ot] of [[-0.09, swing, -1], [0.09, -swing, 1]]) {
      // (sw > 0: the leg is behind)
      const g = pose === 'ground', v = p.stepV === undefined ? 0 : p.stepV * ot; let hip = g ? -Math.PI / 2 + 0.12 : sw * (top === 'coat' ? 0.72 : 1.05), knee = g ? 0.35 : 0;
      if (pose === 'walk') { const run = p.jog ? 1.6 : 1; knee = 0.12 + Math.max(0, v) * 0.85 * run + Math.max(0, sw) * 0.25; hip -= knee * 0.32; } else if (!g && ot > 0) { hip = -0.05; knee = 0.08; }
      if (pose === 'bike') { const f = (p.pd || 0) + (ot > 0 ? Math.PI : 0), z = 0.2 + Math.cos(f) * 0.15, yy = 0.40 - 0.84 - Math.sin(f) * 0.15, d1 = Math.min(0.815, Math.hypot(z, yy)), A1 = 0.40, B1 = 0.42; hip = -(Math.atan2(z, -yy) + Math.acos(U.clamp((A1 * A1 + d1 * d1 - B1 * B1) / (2 * A1 * d1), -1, 1))); knee = Math.PI - Math.acos(U.clamp((A1 * A1 + B1 * B1 - d1 * d1) / (2 * A1 * B1), -1, 1)); }
      _m2.makeRotationX(hip).setPosition(sx, 0.84, 0); _t1.multiplyMatrices(m, _m2); _m2.makeRotationX(knee).setPosition(0, -0.40, 0); _t2.multiplyMatrices(_t1, _m2);
      if (bare) { put(N.bareThigh, _t1, p.skin); put(N.bareShin, _t2, p.skin); } else if (short) { put(N.shorts, _t1, p.pants); put(N.bareThigh, _t1, p.skin); put(N.bareShin, _t2, p.skin); } else { put(N.thigh, _t1, p.pants); put(N.shin, _t2, p.pants); }
    }
    const a = bend(p, swing, pose), nude = p.torso === 'dress', X = 0.2;
    for (const [s, ax, az, el, M] of [[-1, a.lx, a.lz, a.le, _mL], [1, a.rx, a.rz, a.re, _mR]]) {
      if (p.play) { Busker.reach(s, X, s > 0 ? p.hands.l : p.hands.r, _m2, _m4); _t1.multiplyMatrices(b, _m2); _t2.multiplyMatrices(b, _m4); } else {
      _e.set(ax, 0, az); _m2.makeRotationFromEuler(_e).setPosition(s * X, 1.365, 0); _t1.multiplyMatrices(b, _m2); _e.set(-el, 0, s * a.inn, 'ZXY'); _m2.makeRotationFromEuler(_e).setPosition(0, -0.27, 0); _e.order = 'XYZ'; _t2.multiplyMatrices(_t1, _m2); } if (s < 0) _t2.scale(_s.set(-1, 1, 1));
      if (nude) put(N.bareUpper, _t1, p.skin); else if (tee) { put(N.sleeve, _t1, p.top); put(N.bareUpper, _t1, p.skin); } else put(N.upper, _t1, p.top); put(nude || tee ? N.bareFore : N.fore, _t2, nude || tee ? p.skin : p.top); put(N.hand, _t2, p.skin);
      if (s < 0) _t2.scale(_s.set(-1, 1, 1)); M.copy(_t2).multiply(_m2.makeTranslation(0, 0.27, 0));      // (what they carry hangs from the hand)
    }
    return a;
  }
  const _t3 = new THREE.Matrix4(), _m4 = new THREE.Matrix4(), aim = (h, sx) => { const x = h[0] - sx, y = h[1] - 1.38, z = h[2], l = Math.hypot(x, y, z); return [Math.atan2(-z, -y), Math.asin(U.clamp(x / l, -1, 1))]; };
  function arms(p, swing, pose) {
    const a = _arm; a.prop = false;
    if (pose === 'walk') { a.lx = -swing * 0.9; a.rx = swing * 0.9; a.lz = -0.1; a.rz = 0.1; }
    else if (pose === 'sit') { a.lx = a.rx = -0.75; a.lz = -0.05; a.rz = 0.05; }
    else if (pose === 'ground') { a.lx = a.rx = -0.25; a.lz = -0.5; a.rz = 0.5; }
    else { a.lx = a.rx = 0.04; a.lz = -0.1; a.rz = 0.1; }
    const g = p.gest, t = Game.t; if (pose === 'bike') { a.lx = a.rx = -0.95; a.lz = -0.1; a.rz = 0.1; } if (p.sport) game1(a, p, 0);
    if (p.flag) { a.rx = -2.75; a.rz = 0.15; }
    if (p.brolly) { a.rx = -0.95; a.rz = -0.12; }
    if (p.inst) { const d = p.inst === 'snare' || p.inst === 'bass'; a.lx = a.rx = d ? -0.75 : -1.35; a.lz = 0.28; a.rz = -0.28; if (d) { const k = p.beatK || 0; a.rx -= 0.35 * k; if (p.inst === 'snare') a.lx -= 0.35 * (1 - k); } }
    if (p.play) { [a.lx, a.lz] = aim(p.hands.r, -0.27); [a.rx, a.rz] = aim(p.hands.l, 0.27); }
    if (p.phone && pose !== 'walk') { a.rx = -1.9; a.rz = 0.35; a.prop = true; if (pose !== 'sit') { a.lx = -0.7; a.lz = -0.3; } }
    if (g && t < g.until) {
      const k = Math.min(1, (t - g.t0) * 5, (g.until - t) * 5);
      if (g.kind === 'wave') { a.rx = U.lerp(a.rx, -2.9, k); a.rz = U.lerp(a.rz, 0.25 + Math.sin(t * 12) * 0.35, k); }
      else if (g.kind === 'point') { a.rx = U.lerp(a.rx, -1.55, k); a.rz = U.lerp(a.rz, 0.05, k); }
      else if (g.kind === 'clap') { const c = Math.abs(Math.sin(t * 9)) * 0.3; a.lx = a.rx = U.lerp(a.lx, -1.25, k); a.lz = U.lerp(a.lz, 0.35 - c, k); a.rz = U.lerp(a.rz, -0.35 + c, k); }
      else if (g.kind === 'cheer') { a.lx = a.rx = U.lerp(a.lx, -2.9, k); a.lz = U.lerp(a.lz, -0.35, k); a.rz = U.lerp(a.rz, 0.35, k); }
      else if (g.kind === 'taichi') { const u = Math.sin(t * 0.8 + p.ph * 0.1); a.lx = a.rx = -0.4 - (u * 0.5 + 0.5) * 1.3; a.lz = -0.3 - u * 0.4; a.rz = 0.3 + u * 0.4; }
    }
    return a;
  }
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const UMB = ['#d9483b', '#2f6f8f', '#e0b03a', '#3b3b46', '#5f8f5a', '#8a5a9a', '#e08a5a', '#efe6d2'], feet = [];
  function emit(p, swing, bob, pose) {
    slot++;
    // out in the rain most people have an umbrella; in the snow everyone leaves tracks
    if (p.umb === undefined) p.umb = !p.flag && !p.inst && !p.jog && !p.bike && p.sc > 0.8 && (p.ph * 37 % 1) < 0.68;
    p.brolly = p.umb && WX.S.rain > 0.22 && pose !== 'ground';
    if (WX.S.white > 0.04 && pose === 'walk' && feet.length < 60) feet.push([p, p.x, p.z, 0.05]);
    _q.setFromAxisAngle(Y, p.yaw);
    _m.compose(_v.set(p.x, p.y + bob, p.z), _q, _s.set(p.sc * p.wide, p.sc, p.sc * p.wide));
    const cp = G.camera.position, dc = (p.x - cp.x) ** 2 + (p.y + 1 - cp.y) ** 2 + (p.z - cp.z) ** 2, far = !NM.cap || nearN >= NM.cap || dc > (p.nr ? 900 : 730); p.nr = !far; let a;
    if (!far) a = close(p, _m, swing, pose); else {
    put(PM.torso[p.torso], _m, p.top); put(PM.head, _m, p.skin); put(PM.hair[p.hairV], _m, p.hair);
    if (p.hat) put(PM.hat[p.hat], _m, p.hatC);
    const legC = p.leg === 'bare' ? p.skin : p.pants;
    if (pose === 'sit') { _m2.makeTranslation(0, 0.8, 0.02); put(PM.sit, _m3.multiplyMatrices(_m, _m2), legC); }
    else {
      const lift = pose === 'ground' ? -Math.PI / 2 : pose === 'bike' ? -0.45 : 0; if (pose === 'bike') swing = Math.sin(p.pd || 0) * 0.3;
      for (const [sx, sw] of [[-0.1, swing], [0.1, -swing]]) { _m2.makeRotationX(sw + lift).setPosition(sx, 0.84, 0); put(PM.leg[p.leg], _m3.multiplyMatrices(_m, _m2), legC); }
    }
    // arms from the shoulders (a dress has bare arms)
    a = arms(p, swing, pose); const armC = p.torso === 'dress' ? p.skin : p.top;
    _e.set(a.lx, 0, a.lz); _m2.makeRotationFromEuler(_e).setPosition(-0.27, 1.38, 0); const mL = _mL.multiplyMatrices(_m, _m2);
    _e.set(a.rx, 0, a.rz); _m2.makeRotationFromEuler(_e).setPosition(0.27, 1.38, 0); const mR = _mR.multiplyMatrices(_m, _m2);
    put(PM.arm, mL, armC); put(PM.arm, mR, armC); put(PM.hand, mL, p.skin); put(PM.hand, mR, p.skin); }
    const mL = _mL, mR = _mR, acc = p.acc || [];
    for (let i = 0; i < acc.length; i++) { const at = KIT.BODY.acc[acc[i]].at; put(p.nr && NM.acc[acc[i]] || PM.acc[acc[i]], at === 'armL' ? mL : at === 'armR' ? mR : _m, p.accC[i]); }
    if (a.prop) put(PM.acc.phone, mR, 0x1b1a24);
    if (p.brolly) { _m2.makeRotationX(-0.2).setPosition(0.13, 1.0 + (pose === 'sit' ? 0.0 : 0.02), 0.42); put(PM.umb, _m3.multiplyMatrices(_m, _m2), _c.set(UMB[Math.floor(p.ph * 91) % UMB.length]).getHex()); }
    if (p.inst) { _m2.makeTranslation(0, p.inst === 'horn' || p.inst === 'slide' ? 1.5 : 1.45, 0.08); put(PM.inst[p.inst], _m3.multiplyMatrices(_m, _m2), 0xffffff); }
    if (p.play) { const B = PM.busk, W1 = 0xffffff;
      if (p.play === 'accordion') { ['accR', 'accL', 'accB'].forEach((k, i) => put(B[k], _m3.multiplyMatrices(_m, Busker.held(p.play, i, _m2)), W1)); put(B.accS, _m, W1); }
      else if (p.play === 'pan') { for (let i = 0; i < 2; i++) put(B.mallet, _m3.multiplyMatrices(_m, Busker.held(p.play, i, _m2)), W1); _q.setFromAxisAngle(Y, p.yaw0); _m3.compose(_v.set(p.x, p.y, p.z), _q, _s.setScalar(p.sc)); put(B.pan, _m3, W1); }      // (it stands on the ground)
      else if (p.play === 'synth') { _q.setFromAxisAngle(Y, p.yaw0); _m3.compose(_v.set(p.x, p.y, p.z), _q, _s.setScalar(p.sc)); put(B.synth, _m3, W1); }
      else { put(B[p.play], _m, W1); if (p.play === 'violin') put(B.bow, _m3.multiplyMatrices(_m, Busker.held(p.play, 0, _m2)), W1); } }
    if (p.flag && flagN < 8) { _m2.makeTranslation(0, -0.62, 0); put(PM.flag, _m3.multiplyMatrices(mR, _m2), _c.set(p.flag).getHex()); flagN++; }
  }
  const _mL = new THREE.Matrix4(), _mR = new THREE.Matrix4();

  function init(world) {
    W = world;
    const r = U.rng(4242);
    // walkers' routes: cut out any stretch that runs through a building (or a pillar, a kiosk…), so people
    // turn back there instead of walking through it; little things (trees, lamps, rocks) they step past
    const SOFT = new Set(['tree', 'canopy', 'bounce', 'lamp', 'bollard', 'benchleg', 'rock', 'stump', 'log', 'table', 'edge', 'retain']), _nq = [];
    const blocked = (x, z, y) => { if ((W.stairWells || []).some(q => x > q[0] - 0.4 && x < q[2] + 0.4 && z > q[1] - 0.4 && z < q[3] + 0.4)) return true; if (!W.near) return false; _nq.length = 0; for (const b of W.near(x - 0.6, z - 0.6, x + 0.6, z + 0.6, _nq)) { if (b.dyn || SOFT.has(b.tag)) continue; if (x > b.x0 - 0.5 && x < b.x1 + 0.5 && z > b.z0 - 0.5 && z < b.z1 + 0.5 && b.y0 < y + 1.7 && b.y1 > y + 0.3) return true; } return false; };
    // the streets' asphalt, in 2 m cells with the way the street runs: nobody walks along the middle of one (across is fine)
    const tar = new Map(); for (const R of groundRibbon.log || []) for (let i = 0; i < R.pts.length - 1; i++) { const a = R.pts[i], b = R.pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (let s = 0; s <= l; s += 1.5) for (let o = -R.w / 2 + 1.2; o <= R.w / 2 - 1.2; o += 1.5) tar.set(Math.floor((a[0] + ux * s - uz * o) / 2) * 100003 + Math.floor((a[1] + uz * s + ux * o) / 2), [ux, uz]); }
    const inLane = (x, z, fx, fz) => { const q = tar.get(Math.floor(x / 2) * 100003 + Math.floor(z / 2)); return !!q && Math.abs(q[0] * fx + q[1] * fz) > 0.8; };
    function clearPaths(paths, yFix) {
      const out = [];
      for (const P of paths) {
        const pts = [];                                    // resampled every 0.5 m: [x, z, blocked, isVertex]
        for (let j = 0; j < P.length - 1; j++) {
          const [ax, az] = P[j], [bx, bz] = P[j + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.5));
          for (let k = 0; k < n; k++) { const u = k / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u; pts.push([x, z, blocked(x, z, yFix ?? terrainAt(x, z)) || yFix === undefined && inLane(x, z, (bx - ax) / (L || 1), (bz - az) / (L || 1)), k === 0]); }
        }
        const last = P[P.length - 1]; pts.push([last[0], last[1], blocked(last[0], last[1], yFix ?? terrainAt(last[0], last[1])), true]);
        // a single blocked sample is a graze, not a wall
        for (let i = 0; i < pts.length;) { if (!pts[i][2]) { i++; continue; } let j = i; while (j < pts.length && pts[j][2]) j++; if (j - i < 2) for (let k = i; k < j; k++) pts[k][2] = false; i = j; }
        let cur = null;
        const flush = () => { if (cur && cur.length > 1) { let L = 0; for (let k = 0; k < cur.length - 1; k++) L += Math.hypot(cur[k + 1][0] - cur[k][0], cur[k + 1][1] - cur[k][1]); if (L > 6) out.push(cur); } cur = null; };
        for (let i = 0; i < pts.length; i++) {
          const q = pts[i];
          if (q[2]) { flush(); continue; }
          if (!cur) cur = [[q[0], q[1]]];
          else if (q[3] || i === pts.length - 1 || pts[i + 1][2]) cur.push([q[0], q[1]]);
        }
        flush();
      }
      return out;
    }
    W.npcs = W.npcs.filter(e => !(e.kind === 'group' && e.y === undefined && inCanal(e.x, e.z)));      // (nobody stands about in the canal)
    let n = 0; for (const e of W.npcs) n += e.kind === 'walk' ? e.n : e.kind === 'group' ? e.n : e.pts.length;
    // sitters on about half the benches (one end each, so there's room for you too)
    const benchSit = [];
    for (const b of W.benches) if (r() < 0.45) { benchSit.push(b); n++; }
    personMeshes(Math.min(1560, n + 170));
    for (const e of W.npcs) {
      if (e.kind === 'walk') {
        let paths = clearPaths(e.paths.filter(p => p.length > 1), e.y);
        // people spread out by length: a short stub left where a route was cut (by the lido, a station, a wall)
        // used to get as many walkers as a whole promenade, and they crowded on it as if stuck
        const plen = paths.map(P => { let L = 0; for (let k = 0; k < P.length - 1; k++) L += Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); return L; });
        if (plen.some(L => L >= 40)) { paths = paths.filter((P, k) => plen[k] >= 40); for (let k = plen.length - 1; k >= 0; k--) if (plen[k] < 40) plen.splice(k, 1); }      // (and stubs that short get nobody)
        const ptot = plen.reduce((a, b) => a + b, 0);
        const pickPath = (u) => { let acc = 0; for (let k = 0; k < paths.length; k++) { acc += plen[k]; if (u * ptot < acc) return paths[k]; } return paths[paths.length - 1]; };
        for (let i = 0; i < e.n && paths.length; i++) {
          const P = pickPath(r());
          const segs = []; let len = 0; for (let j = 0; j < P.length - 1; j++) { const l = Math.hypot(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]); if (l < 0.01) continue; segs.push({ a: P[j], b: P[j + 1], l, s0: len }); len += l; }
          if (len < 5) continue;
          const jog = e.style === 'park' || e.style === 'lake' ? r() < 0.15 : false;
          const w = person(e.style, r, { segs, len, s: r() * len, dir: r() < 0.5 ? 1 : -1, sp: jog ? 2.6 + r() * 0.6 : 0.95 + r() * 0.6, jog, off: (r() - 0.5) * (e.width || 2.2), dodge: 0, y0: e.y });
          walkers.push(w);
          if (!jog && r() < (e.dogs ?? 0.07)) dogs.push({ owner: w, side: r() < 0.5 ? -1 : 1, col: pick(r, ['#8a5a30', '#1f1a18', '#e8e2d4', '#c8a060', '#5a4a3a']), sc: 0.7 + r() * 0.6, x: 0, z: 0, y: 0, yaw: 0 });
        }
      } else if (e.kind === 'group') {
        // a few people chatting in a ring (not in a wall, not out past the map's edge)
        const gy = e.y ?? terrainAt(e.x, e.z), inMap = e.x > TER.x0 + 14 && e.x < TER.x0 + TER.nx * TER.cell - 14 && e.z > TER.z0 + 14 && e.z < TER.z0 + TER.nz * TER.cell - 14;
        if (!inMap || blocked(e.x, e.z, gy)) continue;
        const u = r();
        for (let i = 0; i < e.n; i++) {
          const a = (i / e.n) * Math.PI * 2 + r() * 0.4, rr = 0.75 + e.n * 0.12, x = e.x + Math.cos(a) * rr, z = e.z + Math.sin(a) * rr;
          standers.push(person(e.style, r, { x, z, y: e.y ?? terrainAt(x, z), yaw0: Math.atan2(e.x - x, e.z - z), talk: true, u }));
        }
      } else {
        // pts: [x, z, yaw, y, pose]; for 'sit' y is the seat, for 'ground' it's the ground
        for (const pt of e.pts) {
          const pose = pt[4] || e.pose, y = pt[3] ?? terrainAt(pt[0], pt[1]);
          if (pose !== 'sit' && !e.play && blocked(pt[0], pt[1], y)) continue;      // (people built into a wall or a house: left out)
          const s = person(e.style, r, { x: pt[0], z: pt[1], yaw0: pt[2] || 0, pose, sit: pose === 'sit' || pose === 'ground' });
          s.y = pose === 'sit' ? y - SEAT * s.sc : pose === 'ground' ? y - 0.82 * s.sc + 0.12 : y;
          if (e.play) { const w = Busker.WHO[e.play]; Object.assign(s, { play: e.play, torso: w.torso === 'tee' ? 'jacket' : w.torso, top: w.top, pants: w.pants, leg: w.leg, hat: null, skin: w.skin, hair: w.hair, hairV: w.hairV, acc: [], accC: [], style: w.style, sc: w.torso === 'dress' ? 0.95 : 1, wide: 1, ph: 1.4, umb: false, dt: Object.assign({ spec: false, beard: false, shorts: false, hair: w.hairV, tee: w.torso === 'tee' }, w.look) }); }
          if (e.kids) s.sc = 0.62 + r() * 0.1;
          if (pose === 'ground') s.when = () => Sky.night < 0.55;      // (picnics and sunbathers go home at night)
          standers.push(s);
        }
      }
    }
    for (const b of benchSit) {
      const end = r() < 0.5 ? -1.1 : 1.1, side = r() < 0.5 ? -1 : 1;
      const x = b.alongX ? b.x + end : b.x, z = b.alongX ? b.z : b.z + end;
      const yaw = b.yaw ?? (b.alongX ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2));      // (no back to it: either side)
      const st = person(pickStyle(x, z), r, { x: x - Math.sin(yaw) * 0.1, z: z - Math.cos(yaw) * 0.1, yaw0: yaw, pose: 'sit', sit: true, onBench: true });
      st.y = b.y + 0.5 - SEAT * st.sc; standers.push(st); b.half = end;
    }
    for (const s of standers) { s.yaw = s.yaw0; if (!s.talk && !s.sit && r() < 0.18 && !s.play) s.phone = true; if (s.sit && r() < 0.2) s.phone = true; }
    const busks = (W.spots || []).filter(sp => sp.key.startsWith('busk_'));
    for (const s of standers) s.nearBusk = busks.some(b => Math.hypot(b.x - s.x, b.z - s.z) < 18 && Math.hypot(b.x - s.x, b.z - s.z) > 1.5);
    // the people who stopped in front of the opera
    for (const sp of W.spots) for (const { x, z, a, y } of sp.crowd || []) { if (blocked(x, z, y ?? terrainAt(x, z))) continue; const s = person(pickStyle(x, z), r, { x, z, y: y ?? terrainAt(x, z), yaw0: a, nearBusk: true }); s.yaw = a; standers.push(s); }
    // a few extra listeners round each busker
    // (on the floor the busker stands on: beside a canal some of them stood on the air over the water)
    for (const b of busks) for (let i = 0, k = 0; i < 5 && k < 18; k++) { const a = r() * 6.28, d = 4 + r() * 4, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d, fy = W.groundAt ? W.groundAt(x, z, b.y + 1.3).y : terrainAt(x, z); if (Math.abs(fy - b.y) > 0.9 || (inCanal(x, z) && fy < b.y - 0.3)) continue; if (blocked(x, z, fy)) { i++; continue; } i++; const s = person(pickStyle(x, z), r, { x, z, y: fy, yaw0: Math.atan2(b.x - x, b.z - z), nearBusk: true }); s.yaw = s.yaw0; standers.push(s); }
    // ---- little scenes ----
    // a tour group following a flag up and down the old town's main lane
    // (the longest stretch of it that doesn't run through the bell tower or a wall)
    const lane = W.oldLanes && W.oldLanes[0] ? clearPaths([W.oldLanes[0]]).map(P => [P, P.reduce((L, q, k) => k ? L + Math.hypot(q[0] - P[k - 1][0], q[1] - P[k - 1][1]) : 0, 0)]).sort((a, b) => b[1] - a[1]).map(e => e[0])[0] : null;
    if (lane) {
      const segs = []; let len = 0; for (let j = 0; j < lane.length - 1; j++) { const l = Math.hypot(lane[j + 1][0] - lane[j][0], lane[j + 1][1] - lane[j][1]); if (l < 0.01) continue; segs.push({ a: lane[j], b: lane[j + 1], l, s0: len }); len += l; }
      const s0 = len * 0.3;
      const lead = person('oldtown', r, { segs, len, s: s0, dir: 1, sp: 0.9, off: 0.4, dodge: 0, flag: '#e4572e' }); walkers.push(lead);
      for (let k = 0; k < 10; k++) walkers.push(person(pick(r, ['lake', 'market', 'park']), r, { segs, len, s: s0 - 1.6 - k * 0.7 - r() * 0.5, dir: 1, sp: 0.9, off: (r() - 0.5) * 2.6, dodge: 0, phone: r() < 0.3 }));
    }
    // the marching band: up and down the longest promenade by the lake (or a market street), playing as it goes
    { const best = walkers.filter(w => ['lake', 'market'].includes(w.style) && w.y0 === undefined).sort((a, b) => b.len - a.len)[0];
      if (best) { const O = { segs: best.segs, len: best.len, dir: 1, sp: 1.0, dodge: 0 }, s0 = best.len * 0.25, mk = (o) => { const p = person('lake', r, Object.assign({}, O, o)); Object.assign(p, { torso: 'coat', top: 0xb5362f, pants: 0x23263a, leg: 'trousers', hat: 'cap', hatC: 0xb5362f, acc: [], accC: [], sc: 0.95 + r() * 0.1, umb: false, phone: false }); walkers.push(p); return p; };
        const lead = mk({ s: s0, off: 0, flag: '#d9a63a', drum: true });
        ['horn', 'horn', 'horn', 'slide', 'slide', 'tuba', 'tuba', 'snare', 'bass', 'snare'].forEach((k, i) => mk({ s: s0 - 1.7 - Math.floor(i / 2) * 1.5, off: (i % 2 ? 0.75 : -0.75), inst: k }));
        const sp = { key: 'march', x: 0, y: 0, z: 0, r: 62, w: 0, tall: true }; W.spots.push(sp); L.band = { lead, sp }; } }
    if (Paint.on) for (const [x, z, a] of Fair.people) { const s = person(pick(r, ['oldtown', 'lake', 'market', 'oldtown']), r, { x, z, y: terrainAt(x, z), yaw0: a, nearBusk: true, when: () => Fair.k > 0.95 }); s.yaw = a; s.phone = false; if (!s.hat) { s.hat = 'beanie'; s.hatC = [0xc4523a, 0x2f5f8a, 0xe8c84a][x * 7 % 3 | 0] || 0xc4523a; } if (!s.acc.includes('scarf') && s.torso !== 'dress') { s.acc = s.acc.concat('scarf'); s.accC = s.accC.concat([0xf2efe6]); } standers.push(s); }
    for (let i = 0; i < Rides.seats.length; i++) { const p = person(pick(r, ['lake', 'oldtown', 'lake', 'market']), r, { seat: i, sit: !!Rides.seats[i][4] }); p.phone = p.umb = false; aboard.push(p); }
    // skaters on the frozen pond, round and round (they stay home when it is water)
    if (W.pond) { const P = W.pond, n = 40, segs = []; let len = 0; for (let k = 0; k < n; k++) { const q = (j) => { const a = -j / n * 6.2832; return [P.x + 3 + Math.cos(a) * 27, P.z + 32 + Math.sin(a) * 17]; }, a = q(k), b = q(k + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, l, s0: len }); len += l; }
      for (let k = 0; k < 11; k++) { const p = person(pick(r, ['park', 'lake', 'oldtown']), r, { segs, len, s: len * k / 11 + r() * 5, dir: 1, sp: 2.6 + r() * 2.2, off: (r() - 0.5) * 8, dodge: 0, loop: true, skate: true, y0: P.y + 0.1, when: () => W.ice && W.ice.solid }); p.umb = p.phone = false; if (!p.acc.includes('scarf') && p.torso !== 'dress') { p.acc = p.acc.concat('scarf'); p.accC = p.accC.concat([[0xc4523a, 0xe8c84a, 0x3e8f86, 0xf2efe6][k % 4]]); } if (!p.hat) { p.hat = 'beanie'; p.hatC = [0x2f5f8a, 0xc4523a, 0xe8c84a][k % 3]; } walkers.push(p); }
      W.spots.push({ key: 'rink', x: P.x + 3, y: P.y, z: P.z + 32, r: 95, w: 0, when: () => W.ice && W.ice.solid }); }
    // tai chi at dawn in the park clearing
    for (let k = 0; k < 8; k++) { const x = -604 + (k % 4) * 2.6, z = -300 + Math.floor(k / 4) * 2.8; const s = person('park', r, { x, z, y: terrainAt(x, z), yaw0: 0.2, gest: { kind: 'taichi', t0: -1, until: 1e9 }, when: () => Sky.phase > 0.2 && Sky.phase < 0.42 }); s.yaw = s.yaw0; standers.push(s); }
    // a man whose hat blew off, chasing it down the promenade
    if (W.hatChase) actors.push(Object.assign(person('lake', r, { sp: 0 }), { script: hatScript, x: W.hatChase.x0 - 2 }));
    // a dog that chases the old-town square's pigeons now and then
    if (W.bell) { const sq = (W.pigeonSpots || []).reduce((b, p) => Math.hypot(p[0] - W.bell.x, p[1] - W.bell.z) < Math.hypot(b[0] - W.bell.x, b[1] - W.bell.z) ? p : b, [W.bell.x + 10, W.bell.z]); dogs.push({ chase: { x: sq[0], z: sq[1] }, col: '#c8a060', sc: 0.8, x: sq[0] + 8, z: sq[1], y: 0, yaw: 0, t: r() * 20 }); }
    // dogs (one instanced mesh)
    const dogG = Animals.dog();
    dogIM = new THREE.InstancedMesh(dogG, toon('#ffffff', { noCache: true }), Math.max(1, dogs.length)); dogIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dogIM.frustumCulled = false; dogIM.count = 0; dogIM.setColorAt(0, _c.set('#ffffff')); W.group.add(dogIM);
    // cars on the big roads, two lanes each way: on a street with ends they U-turn there, round a loop they just
    // keep going (half one way, half the other). Everyone on a street keeps the same speed and the same gaps (they
    // used to drive through each other), and a bus among them: its roof is a ride.
    for (const [key, nCar, nBus, v] of [['main', 6, 1, 11], ['cross', 6, 1, 11], ['downtown', 8, 1, 10], ['ring', 4, 1, 7], ['promenade', 3, 0, 8], ['docks', 3, 0, 9]]) {
      const road = W.roads[key]; if (!road) continue;
      const loop = !!(PLAN.roads[key] && PLAN.roads[key].loop), P = road.pts.slice();
      if (loop && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) > 1) P.push(P[0]);
      const n = nCar + nBus, lane = road.width <= 10 ? 2.6 : 3.2, tracks = Traffic.add({ pts: P, key }, loop, lane, v), lists = tracks.map(() => []);
      for (let i = 0; i < n; i++) {
        const bus = nBus && i % Math.ceil(n / nBus) === 1, g = bus ? busMesh(buses.length) : carMesh(cars.length);
        const c = { g, s: 0, v, x: 0, z: 0, y: 0, fx: 0, fz: 1, vx: 0, vz: 0, slope: 0, roll: 0 };
        if (bus) { c.bus = true; c.hit = { tag: 'bus', vx: 0, vz: 0 }; buses.push(c); }
        cars.push(c); lists[i % tracks.length].push(c);
      }
      tracks.forEach((t, k) => Traffic.spread(t, lists[k]));
    }
    Traffic.init(W, cars);
    // long boats on the canal: slow, low, you can ride on them (and fall off)
    const C = PLAN.canal;
    for (let i = 0; i < 4; i++) {
      const g = boatMesh(['#2f5f6a', '#8a3a2a', '#3a4a6a', '#5a6a3a'][i]);
      const lane = i % 2 ? 3.1 : -3.1, CP = C.path.pts, pts = CP.map((p, k) => { const q = CP[Math.min(k + 1, CP.length - 1)], o = CP[Math.max(k - 1, 0)], dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * lane, p[1] + dx / l * lane]; });
      const pacc = [0]; for (let k = 1; k < pts.length; k++) pacc.push(pacc[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      const route = { pts, acc: pacc, s0: 5 };      // (they come out of the hill)
      const len = route.acc[Math.max(1, pts.findIndex(p => p[0] > 100))] - 35;      // (they turn round above the lock)
      boats.push({ g, route, len, s: (i * 0.37 % 1) * len, dir: i % 2 ? 1 : -1, v: 2.2, wait: 0, x: 0, z: 0, fx: 1, fz: 0, vx: 0, vz: 0, y: C.waterY + 0.75, hit: { tag: 'boat', vx: 0, vz: 0, boat: true } });
    }
    // sailboats on the lake, drifting
    for (let i = 0; i < 9; i++) { const g = sailMesh(r()); { const inn = i < 6; g.position.set(inn ? -500 + r() * 300 : -30 + r() * 90, 0, inn ? 795 + r() * 85 : 730 + r() * 150); }      // (clear of the steamer's round: rides.js)
      Object.assign(g.userData, { a: r() * 6, sp: 0.05 + r() * 0.08, cx: g.position.x, cz: g.position.z, r: 18 + r() * 30 }); boats.push({ sail: g }); }
    // birds: flocks circling high, gulls gliding over the water, pigeons on the plazas that scatter
    const birdG = new THREE.BufferGeometry(); birdG.setAttribute('position', new THREE.Float32BufferAttribute([-0.6, 0, -0.2, 0, 0, 0.2, 0, 0.05, -0.1, 0, 0.05, -0.1, 0, 0, 0.2, 0.6, 0, -0.2], 3)); birdG.computeVertexNormals();
    const flockDefs = [[-600, -400, 70, 12], [300, -440, 110, 9], [-300, 620, 30, 14], [480, 380, 50, 10], [0, -40, 110, 8], [-560, -720, 60, 10], [100, 330, 45, 9], [560, -200, 60, 8], [-420, 120, 40, 10]];
    const gullDefs = [[-520, 640, 22, 7], [-200, 660, 30, 6], [460, 540, 26, 8], [300, 560, 18, 5], [80, 600, 34, 5]];
    const perches = (W.gullSpots || []);
    let nb = 0; for (const f of flockDefs) nb += f[3]; for (const f of gullDefs) nb += f[3]; for (const p of (W.pigeonSpots || [])) nb += p[2]; for (const p of perches) nb += p[2];
    birdIM = new THREE.InstancedMesh(birdG, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: true }), nb);
    birdIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); birdIM.frustumCulled = false; W.group.add(birdIM);
    let bi = 0;
    // a stand-in object per bird (position/rotation/scale), written into the instanced mesh each frame
    const mk = (col) => { const o = new THREE.Object3D(); o.userData.i = bi; birdIM.setColorAt(bi, _c.set(col)); bi++; return o; };
    for (const [cx, cz, h, nB] of flockDefs) {
      const fl = { cx, cz, h, birds: [] };
      for (let i = 0; i < nB; i++) { const m = mk('#2a2a34'); m.scale.setScalar(1.6); fl.birds.push({ m, a: r() * 6, r: 30 + r() * 40, sp: 0.18 + r() * 0.1, dh: r() * 10, ph: r() * 6 }); }
      flocks.push(fl);
    }
    for (const [cx, cz, h, nB] of gullDefs) {
      const fl = { cx, cz, h, gull: true, birds: [] };
      for (let i = 0; i < nB; i++) { const m = mk('#f4f4f0'); m.scale.set(2.4, 1, 1.6); fl.birds.push({ m, a: r() * 6, r: 20 + r() * 50, sp: (0.08 + r() * 0.08) * (r() < 0.5 ? -1 : 1), dh: r() * 8, ph: r() * 6 }); }
      flocks.push(fl);
    }
    const perch = (cx, cz, nP, col, sc, y0, spread) => {
      for (let i = 0; i < nP; i++) { const m = mk(col); const x = cx + (r() - 0.5) * spread, z = cz + (r() - 0.5) * spread; const y = y0 ?? terrainAt(x, z); m.position.set(x, y + 0.15, z); m.scale.setScalar(sc); pigeons.push({ m, x, z, y0, sc, home: [x, z], fly: 0, vy: 0, a: r() * 6 }); }
    };
    for (const [cx, cz, nP] of (W.pigeonSpots || [])) perch(cx, cz, nP, '#6a6a7a', 0.6, undefined, 16);
    for (const [cx, cz, nP, y0] of perches) perch(cx, cz, nP, '#f4f4f0', 0.9, y0, 6);
    if (birdIM.instanceColor) birdIM.instanceColor.needsUpdate = true;
    // ducks on the pond and the canal, swans by the shore: they paddle about and drift away from you
    const EL = (rx, ry, rz) => new THREE.SphereGeometry(1, 10, 7).scale(rx, ry, rz);
    const duckG = mergeParts([
      [EL(0.21, 0.16, 0.34), T4(0, 0.05, 0), '#ffffff'], [EL(0.19, 0.12, 0.25), T4(0, 0.11, -0.05, 0.10, 0, 0), '#d8d2c8'], [new THREE.ConeGeometry(0.09, 0.22, 6), T4(0, 0.15, -0.36, -1.15, 0, 0), '#e8e4da'],
      [new THREE.CylinderGeometry(0.07, 0.09, 0.2, 7), T4(0, 0.2, 0.24, 0.25, 0, 0), '#ffffff'], [EL(0.11, 0.105, 0.125), T4(0, 0.33, 0.29), '#ffffff'], [EL(0.05, 0.02, 0.09), T4(0, 0.31, 0.43), '#e8a040'],
    ]);
    const swanG = mergeParts([
      [EL(0.24, 0.19, 0.40), T4(0, 0.07, -0.02), '#ffffff'], [EL(0.10, 0.17, 0.34), T4(-0.15, 0.17, -0.10, 0.22, 0.16, 0.30), '#f4f2ee'], [EL(0.10, 0.17, 0.34), T4(0.15, 0.17, -0.10, 0.22, -0.16, -0.30), '#f4f2ee'], [new THREE.ConeGeometry(0.09, 0.24, 6), T4(0, 0.17, -0.44, -1.1, 0, 0), '#ffffff'],
      ...[[0.12, 0.30, 0.42, 0.46, 0.075], [0.40, 0.45, 0.60, 0.36, 0.055], [0.58, 0.36, 0.74, 0.40, 0.05]].map(([y0, z0, y1, z1, r0]) => { const L = Math.hypot(y1 - y0, z1 - z0), g = new THREE.CylinderGeometry(r0 * 0.86, r0, L * 1.15, 7); g.rotateX(Math.atan2(z1 - z0, y1 - y0)); return [g.translate(0, (y0 + y1) / 2, (z0 + z1) / 2), null, '#ffffff']; }),
      [EL(0.065, 0.06, 0.10), T4(0, 0.765, 0.45), '#ffffff'], [EL(0.03, 0.025, 0.09), T4(0, 0.745, 0.58, 0.2, 0, 0), '#e8762e'], [EL(0.03, 0.03, 0.03), T4(0, 0.79, 0.53), '#2a2a34'],
    ]);
    const swimSpots = [];
    const pond = PLAN.pond;
    if (W.pond) for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = r() * pond.r * 0.6; swimSpots.push({ x: pond.x + Math.cos(a) * d, z: pond.z + Math.sin(a) * d, y: W.pond.y, ok: (x, z) => Math.hypot(x - pond.x, z - pond.z) < pond.r * 0.68, col: pick(r, ['#6a5a3a', '#6a5a3a', '#f2efe6', '#3a5a3a']), sc: 1 }); }
    for (let i = 0; i < 26; i++) { const CP = C.path.pts, k = 8 + Math.floor(r() * (CP.length - 16)), [x, z] = [CP[k][0] + (r() - 0.5) * C.half, CP[k][1] + (r() - 0.5) * C.half]; swimSpots.push({ x, z, y: C.waterY, ok: (x, z) => inCanal(x, z) && pathDist(C.path, x, z, 30).d < C.half - 2, col: pick(r, ['#6a5a3a', '#7a6a4a', '#f2efe6']), sc: 1 }); }
    // (not through the jetties, the boats at their moorings and the lido's posts: they swam right through the planks)
    const bq = [], clear = (x, z) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => W.groundAt(x + a, z + b, 1.5, 0.3).y < -0.12) && !W.near(x - 1, z - 1, x + 1, z + 1, bq).some(b => !b.dyn && b.y0 < 1.3 && b.y1 > -0.3 && x > b.x0 - 0.9 && x < b.x1 + 0.9 && z > b.z0 - 0.9 && z < b.z1 + 0.9);
    for (let i = 0; i < 14; i++) { const x = -620 + r() * 640; let z = shoreZ(x) + 14 + r() * 40; for (let k = 0; k < 12 && !clear(x, z); k++) z += 5; if (!clear(x, z)) continue; swimSpots.push({ x, z, y: 0.05, ok: (x, z) => z > shoreZ(x) + 8 && z < shoreZ(x) + 110 && x > -640 && x < 60 && clear(x, z), col: '#ffffff', sc: 1.9 }); }
    const swans = swimSpots.filter(d => d.sc > 1).length, mkSwim = (g, n) => { const im = new THREE.InstancedMesh(g, toon('#ffffff', { noCache: true }), n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; W.group.add(im); return im; }, at = [0, 0];
    duckIM = mkSwim(duckG, swimSpots.length - swans); swanIM = mkSwim(swanG, swans);
    swimSpots.forEach((d) => { const sw = d.sc > 1 ? 1 : 0, i = at[sw]++; d.im = sw ? swanIM : duckIM; if (sw) d.sc = 1.5; d.im.setColorAt(i, _c.set(d.col)); ducks.push(Object.assign(d, { i, yaw: r() * 6, sp: 0.3 + r() * 0.3, turn: 0, flee: 0, t: r() * 9 })); });
    if (duckIM.instanceColor) duckIM.instanceColor.needsUpdate = true;
    // gondolas on the cable car
    if (W.cable) {
      const cb = W.cable;
      const gG = mergeParts([
        [new THREE.CylinderGeometry(0.06, 0.06, 1.2, 4), T4(0, -0.6, 0), '#2a2838'], [new THREE.BoxGeometry(0.5, 0.3, 0.9), T4(0, -0.08, 0), '#2a2838'],
        [new THREE.BoxGeometry(2.3, 0.2, 2.5), T4(0, -1.3, 0), '#ffffff'], [new THREE.BoxGeometry(2.0, 2.0, 2.2), T4(0, -2.4, 0), '#ffffff'],
        [new THREE.BoxGeometry(2.04, 0.8, 1.7), T4(0, -2.0, 0), '#bfe0f0'], [new THREE.BoxGeometry(1.5, 0.8, 2.24), T4(0, -2.0, 0), '#bfe0f0'],
      ]);
      cb.im = new THREE.InstancedMesh(gG, toon('#ffffff', { noCache: true }), cb.n); cb.im.frustumCulled = false; cb.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      cb.g = []; for (let i = 0; i < cb.n; i++) { cb.im.setColorAt(i, _c.set(['#e4572e', '#f2c14e', '#2f8f9d', '#f2efe6', '#3e8f86'][i % 5])); cb.g.push({ x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0 }); }
      cb.hit = { tag: 'lift', vx: 0, vz: 0, gondola: true }; cb.s = 0;
      W.group.add(cb.im);
    }
    W.lifeGround = ground;
    const prev = W.groundExtra;
    W.groundExtra = (x, z, yMax, rr) => { const a = prev(x, z, yMax, rr), b = ground(x, z, yMax); return b && (!a || b.y > a.y) ? b : a; };
  }
  // vehicles are instanced: one draw for the painted parts (tinted per instance), one for the fixed
  // colours, one for the outline. A plain Object3D stands in for each vehicle.
  function instKit(parts, n, outlineT) {
    const mat = G.solidMat || (G.solidMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad }));
    const mk = (geo, m) => { const im = new THREE.InstancedMesh(geo, m, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; W.group.add(im); return im; };
    const paint = parts.filter(p => !p[2]).map(([g, m]) => [g, m, '#ffffff']), fixed = parts.filter(p => p[2]);
    const A = paint.length ? mk(mergeParts(paint), mat) : null, Bm = fixed.length ? mk(mergeParts(fixed), mat) : null;
    const all = mergeParts(parts.map(([g, m, c]) => [g, m, c || '#ffffff']));
    all.computeBoundingBox(); const bb = all.boundingBox, size = bb.getSize(V3()), ctr = bb.getCenter(V3());
    const sc = V3((size.x + 2 * outlineT) / size.x, (size.y + 2 * outlineT) / size.y, (size.z + 2 * outlineT) / size.z);
    all.applyMatrix4(new THREE.Matrix4().makeTranslation(ctr.x, ctr.y, ctr.z).multiply(new THREE.Matrix4().makeScale(sc.x, sc.y, sc.z)).multiply(new THREE.Matrix4().makeTranslation(-ctr.x, -ctr.y, -ctr.z)));
    const O = mk(all, G.outlineMat);
    let k = 0; const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    // (the fixed colours get a white tint per instance too: with the painted mesh sharing the material, one without
    // instance colours came out black)
    if (A) A.setColorAt(0, _c.set('#ffffff')); if (Bm) Bm.setColorAt(0, _c.set('#ffffff'));
    return {
      add(col) { const o = new THREE.Object3D(); o.userData.i = k; if (A) A.setColorAt(k, _c.set(col)); if (Bm) { Bm.setColorAt(k, _c.set('#ffffff')); Bm.instanceColor.needsUpdate = true; } k++; if (A && A.instanceColor) A.instanceColor.needsUpdate = true; return o; },
      write(o) { const i = o.userData.i; let m = zero; if (o.visible) { o.updateMatrix(); m = o.matrix; } if (A) A.setMatrixAt(i, m); if (Bm) Bm.setMatrixAt(i, m); O.setMatrixAt(i, m); },
      flush() { for (const im of [A, Bm, O]) if (im) { im.count = k; im.instanceMatrix.needsUpdate = true; } },
    };
  }
  let boatKit, sailKit;
  // traffic: the model sheet's vehicles (KIT.VEHICLES), one instanced kit per kind
  const vehKits = {}, VEH = ['City car', 'City car', 'Saloon', 'Taxi', 'City car', 'Delivery van', 'Saloon', 'Market pickup'];
  function carMesh(i) {
    const v = KIT.VEHICLES.find(q => q.name === VEH[i % VEH.length]);
    if (!vehKits[v.name]) vehKits[v.name] = instKit(Models.parts(v.build()), 24, 0.05);
    const k = vehKits[v.name], o = k.add(v.paints[(i * 5 + (i >> 3)) % v.paints.length]); o.kit = k; o.box = v.box; return o;
  }
  let busKit = null;
  function busMesh(i) {
    const v = KIT.VEHICLES.find(q => q.name === 'Bus');
    if (!busKit) busKit = instKit(Models.parts(v.build()), 8, 0.05);
    const o = busKit.add(v.paints[i % v.paints.length]); o.kit = busKit; o.box = [2.5, 3.0, 10]; return o;
  }
  function boatMesh(c) {
    if (!boatKit) {
      const parts = canalBoat(1);
      boatKit = instKit(parts, 6, 0.05);
    }
    const o = boatKit.add(c); o.kit = boatKit; return o;
  }
  function sailMesh(r) {
    if (!sailKit) {
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.8, 0.5, 0, 8, 0.6, 0, 0.8, -2.6, 0, 0.8, 0.5, 0, 0.8, -2.6, 0, 8, 0.6], 3));
      sailKit = instKit([[new THREE.BoxGeometry(1.8, 0.7, 6), T4(0, 0.2, 0), '#f2efe6'], [new THREE.CylinderGeometry(0.06, 0.06, 8, 5), T4(0, 4.4, 0.6), '#c9c2b4'], [sg, null, null]], 10, 0.04);
    }
    const o = sailKit.add(r < 0.3 ? '#e4572e' : '#ffffff'); o.kit = sailKit; return o;
  }
  // stand on a long boat (or a cabin of the big wheel)
  function ground(x, z, yMax) {
    let best = null;
    const cb = W.cable;
    if (cb && cb.g) for (const g of cb.g) {
      if (Math.abs(x - g.x) > 1.3 || Math.abs(z - g.z) > 1.3) continue;
      const y = g.y - 1.2; if (y <= yMax && (!best || y > best.y)) best = { y, hit: cb.hit };
    }
    const fw = W.ferris;
    if (fw && Math.abs(x - fw.x) < fw.R + 3 && Math.abs(z - fw.z) < 1.4) {
      for (const c of fw.cab) { if (Math.abs(x - c.x) < 1.25 && c.y - 0.6 <= yMax && (!best || c.y - 0.6 > best.y)) best = { y: c.y - 0.62, hit: fw.hit }; }
    }
    // the buses' roofs (a ride round town; the luggage box in the middle is a step up)
    for (const c of buses) {
      if (!c.g.visible) continue;
      const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue;
      const al = dx * c.fx + dz * c.fz, lat = dx * -c.fz + dz * c.fx;
      if (Math.abs(al) > 4.85 || Math.abs(lat) > 1.2) continue;
      const y = c.y + 3.14 + al * c.slope + (Math.abs(al + 2.5) < 1.1 && Math.abs(lat) < 0.7 ? 0.24 : 0);
      if (y <= yMax && (!best || y > best.y)) best = { y, hit: c.hit };
    }
    for (const b of boats) {
      if (!b.hit) continue;
      const dx = x - b.x, dz = z - b.z, al = dx * b.fx + dz * b.fz, lat = dx * -b.fz + dz * b.fx;
      if (Math.abs(al) > 7.4 || Math.abs(lat) > 1.2) continue;
      const y = b.y + (al < -0.1 && al > -6.7 ? 1.26 : 0);    // the cabin roof is higher
      if (y <= yMax && (!best || y > best.y)) best = { y, hit: b.hit };
    }
    return best;
  }
  function pathPos(segs, s, out) { let g = segs[0]; for (const q of segs) if (s >= q.s0 && s <= q.s0 + q.l) g = q; const t = U.clamp((s - g.s0) / g.l, 0, 1); out.x = U.lerp(g.a[0], g.b[0], t); out.z = U.lerp(g.a[1], g.b[1], t); out.fx = (g.b[0] - g.a[0]) / g.l; out.fz = (g.b[1] - g.a[1]) / g.l; out.g = g; return out; }
  const _pp = {};
  // what stands in a walker's way along a stretch of its route (trees, lamps, benches, planters, bins...), listed the
  // first time somebody is seen there: [how far along, how far to the side, half its length, half its width], in 4 m bins
  const SKIPO = new Set(['edge', 'retain', 'canopy', 'car', 'slab']);
  function inWay(g, y0) {
    const fx = (g.b[0] - g.a[0]) / g.l, fz = (g.b[1] - g.a[1]) / g.l, B = [], L = [], seen = new Set(); if (!W.near) return (g.ob = B);
    for (let s = 0; s <= g.l + 3.9; s += 4) { const x = g.a[0] + fx * Math.min(s, g.l), z = g.a[1] + fz * Math.min(s, g.l); L.length = 0; const gy = y0 ?? walkY(x, z);
      for (const b of W.near(x - 4.6, z - 4.6, x + 4.6, z + 4.6, L)) { if (b.dyn || seen.has(b) || SKIPO.has(b.tag) || b.y0 > gy + 1.5 || b.y1 < gy + 0.35) continue; const hx = (b.x1 - b.x0) / 2, hz = (b.z1 - b.z0) / 2, dx = b.x0 + hx - g.a[0], dz = b.z0 + hz - g.a[1], a = dx * fx + dz * fz, lat = dx * -fz + dz * fx, hl = Math.abs(fx) * hx + Math.abs(fz) * hz, hw = Math.abs(fz) * hx + Math.abs(fx) * hz;
        if (hl > 8 || hw > 4 || Math.abs(lat) - hw > 3.4 || a + hl < -2.4 || a - hl > g.l + 2.4) continue; seen.add(b); const o = [a, lat, hl, hw]; for (let i = Math.max(0, Math.floor((a - hl - 2.4) / 4)), n = Math.floor((a + hl + 2.4) / 4); i <= n; i++) (B[i] = B[i] || []).push(o); } }
    return (g.ob = B);
  }
  // the walker's place across the path, stepping round whatever is there
  function sideways(w, g, t0) {
    const s = w.s - g.s0, L = (g.ob || inWay(g, w.y0))[Math.max(0, Math.floor(s / 4))]; if (!L) return t0; let t = t0;
    for (let n = 0; n < 2; n++) for (const o of L) { const d = Math.abs(s - o[0]) - o[2]; if (d > 2.2) continue; const m = o[3] + 0.42, q = t - o[1]; if (Math.abs(q) >= m) continue;
      const side = Math.abs(o[1]) > m ? -Math.sign(o[1]) : q < 0 ? -1 : 1; t = U.lerp(t, o[1] + side * m, U.smooth(U.clamp((2.2 - d) / 1.8, 0, 1))); }
    return t;
  }
  function update(dt, bi, focus) {
    if (!W) return;
    const fx = focus.x, fz = focus.z, pl = Game.player;
    // people: everyone within reach is animated and packed into the instanced meshes
    let crowd = 0; slot = 0; flagN = 0; feet.length = 0; hours();
    const R = Math.min(230, (Game.cellR || 360) * 0.64), cap = PM.cap;
    for (const w of walkers) {
      if (w.when && !w.when()) continue;
      w.s += w.sp * dt * w.dir; if (w.loop && w.s > w.len) w.s -= w.len; if (w.s > w.len) { w.s = w.len; w.dir = -1; } else if (w.s < 0) { w.s = 0; w.dir = 1; }
      if (Math.abs(w.x - fx) > R || Math.abs(w.z - fz) > R) { if (!w.y || Math.random() < 0.02) { pathPos(w.segs, w.s, _pp); w.x = _pp.x; w.z = _pp.z; w.y = w.y0 ?? walkY(w.x, w.z); } continue; }
      w.t += dt;
      pathPos(w.segs, w.s, _pp);
      // step aside when you come through
      const dxp = pl.pos.x - w.x, dzp = pl.pos.z - w.z, dp = Math.hypot(dxp, dzp);
      w.dodge = U.damp(w.dodge, dp < 3.2 ? (dxp * -_pp.fz + dzp * _pp.fx > 0 ? -1.8 : 1.8) : 0, 4, dt);
      // stepping aside, they make a little sound (a hum, a whistle, a ringtone…); several in a row ripple
      if (dp < 2.6 && pl.speed > 3 && Game.t > (w.cd || 0) && Math.abs(pl.pos.y - w.y) < 2.5) {
        w.cd = Game.t + 12; if (Math.random() < 0.25) w.gest = { kind: 'wave', t0: Game.t, until: Game.t + 1.4 };
        if (Game.t > (L.voiceCD || 0)) { Sound.sfx.person(w.style || 'business', (w.ph * 7) | 0); L.voiceCD = Game.t + 0.5; }
        L.passes = (L.passes || []).filter(tt => Game.t - tt < 2.5); L.passes.push(Game.t);
        if (L.passes.length >= 3 && Game.t > (L.rippleCD || 0)) { Sound.sfx.ripple(); L.rippleCD = Game.t + 4; L.passes = []; }
      }
      { const t = w.off + w.dodge, a = sideways(w, _pp.g, t) - t; w.av = w.av === undefined ? a : U.damp(w.av, a, 9, dt); } const lt = w.off + w.dodge + w.av, ox = -_pp.fz * lt, oz = _pp.fx * lt;
      w.x = _pp.x + ox; w.z = _pp.z + oz; w.y = w.y0 ?? walkY(w.x, w.z);
      w.yaw = Math.atan2(_pp.fx * w.dir, _pp.fz * w.dir);
      w.shown = false; if (slot >= cap || !present(w, fx, fz)) continue; w.shown = true;
      // (on a bicycle: the pedals go round, a ring of the bell if you are in the way)
      if (w.bike) { const y2 = w.y0 ?? walkY(w.x + Math.sin(w.yaw) * 1.2, w.z + Math.cos(w.yaw) * 1.2); w.tilt = U.damp(w.tilt || 0, -Math.atan2(y2 - w.y, 1.2), 6, dt); w.pd = (w.pd || 0) + dt * w.sp * 1.35; if (dp < 9 && dp > 2 && Game.t > (w.bell || 0) && Math.abs(pl.pos.y - w.y) < 2 && -(dxp * Math.sin(w.yaw) + dzp * Math.cos(w.yaw)) < -0.7 * dp) { w.bell = Game.t + 9; Sound.sfx.touch('bikebell', (w.ph * 5) | 0); } emit(w, 0, 0.02 * Math.min(w.sc, 1.02), 'bike'); if (dp < 12) crowd++; continue; }
      if (w.inst || w.drum) { const b = bi && bi.playing ? bi.b : w.t * 1.7, sw = Math.sin(b * Math.PI); w.stepV = Math.cos(b * Math.PI); w.beatK = Math.max(0, Math.sin(b * Math.PI * 2)); emit(w, sw * 0.5, Math.abs(Math.cos(b * Math.PI)) * 0.05, 'walk'); if (dp < 12) crowd++; continue; }      // (in step)
      if (w.skate) { const a = Math.sin(w.t * 2.3 + w.ph); w.yaw += a * 0.3; w.stepV = Math.cos(w.t * 2.3 + w.ph) * 0.6; emit(w, a * 0.55, Math.abs(Math.cos(w.t * 2.3 + w.ph)) * 0.05, 'walk'); if (dp < 12) crowd++; continue; }      // (long strokes, left and right)
      const f = w.sp * (w.jog ? 2.4 : 3.6) / w.sc, ph = w.t * f;
      w.stepV = Math.cos(ph); emit(w, Math.sin(ph) * (w.jog ? 0.7 : 0.42), Math.abs(Math.cos(ph)) * (w.jog ? 0.09 : 0.035), 'walk');
      if (dp < 12) crowd++;
    }
    if (L.band) { const { lead, sp } = L.band; sp.x = lead.x; sp.y = lead.y; sp.z = lead.z; }
    for (const a of actors) {
      const run = a.script(a, dt);
      if (Math.abs(a.x - fx) > R || Math.abs(a.z - fz) > R || slot >= cap) continue;
      const ph = a.t * (run > 0.6 ? 9 : 4);
      a.stepV = Math.cos(ph); emit(a, run > 0 ? Math.sin(ph) * (run > 0.6 ? 0.75 : 0.4) : 0, run > 0 ? Math.abs(Math.cos(ph)) * 0.08 * run : 0, run > 0 ? 'walk' : 'stand');
    }
    // the steamer's passengers: they go where it goes
    for (const s of aboard) { const q = Rides.seat(s.seat); if (Math.abs(q[0] - fx) > R || Math.abs(q[2] - fz) > R || slot >= cap) continue; s.x = q[0]; s.y = q[4] ? q[1] + 0.52 - SEAT * s.sc : q[1]; s.z = q[2]; s.t += dt; s.yaw = q[3] + (q[4] ? 0 : Math.sin(s.t * 0.23 + s.ph) * 0.3); emit(s, 0, 0, q[4] ? 'sit' : 'stand'); }
    for (const s of standers) {
      if (Math.abs(s.x - fx) > R || Math.abs(s.z - fz) > R || slot >= cap) continue;
      if (s.when && !s.when()) continue;
      if (!present(s, fx, fz)) continue;
      s.t += dt;
      const ds = Math.hypot(pl.pos.x - s.x, pl.pos.z - s.z);
      if (s.sport) s.yaw = s.yaw0; else if (s.talk) s.yaw = s.yaw0 + Math.sin(s.t * 0.7 + s.ph) * 0.25;
      else if (!s.sit) s.yaw = s.yaw0 + Math.sin(s.t * 0.23 + s.ph) * 0.35;
      if (s.talk && ds < 5 && Game.t > (L.murmurCD || 0)) { Sound.sfx.murmur(); L.murmurCD = Game.t + 7; }
      // the buskers play in time with the band
      if (s.play) { s.hands = Busker.hands(s.play, bi ? bi.b : s.t * 1.7); s.yaw = s.yaw0 + s.hands.sway; emit(s, 0, s.hands.bob, 'stand'); if (ds < 12) crowd++; continue; }
      // some wave as you go by, and turn to watch you
      if (ds < 7 && pl.speed > 3 && !s.phone && Game.t > (s.waveCD || 0)) { s.waveCD = Game.t + 20; if (Math.random() < 0.35) s.gest = { kind: 'wave', t0: Game.t, until: Game.t + 1.6 }; }
      if (s.gest && Game.t < s.gest.until && s.gest.kind !== 'taichi') s.yaw = U.lerp(s.yaw, Math.atan2(pl.pos.x - s.x, pl.pos.z - s.z), 0.1);
      // the music moves them: near a busker they dance, near you (when you stop to listen) they nod along
      let bob = s.talk ? Math.max(0, Math.sin(s.t * 3.1 + s.ph)) * 0.02 : 0;
      const groove = s.nearBusk ? 1 : (Game.listen > 0.4 && ds < 22 ? Game.listen : 0);
      if (groove > 0 && bi) {
        const ph = bi.phase * Math.PI * 2;
        if (s.sit || s.pose === 'ground') bob += Math.max(0, Math.cos(ph)) * 0.025 * groove;
        else { bob += Math.abs(Math.cos(ph)) * 0.06 * groove; if (s.nearBusk && !s.talk) s.yaw = s.yaw0 + Math.sin(ph * 0.5 + s.ph) * 0.5; }
      }
      emit(s, s.nearBusk && !s.sit && bi ? Math.sin(bi.phase * Math.PI * 2) * 0.15 : 0, bob, s.pose === 'sit' ? 'sit' : s.pose === 'ground' ? 'ground' : 'stand');
      if (ds < 12) crowd++;
    }
    nearN = 0; for (const v of PV) for (const im of [v.t, v.f]) if (im) { im.count = Math.min(im.userData.n, im.instanceMatrix.count); im.userData.n = 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    L.crowdNear = U.damp(L.crowdNear, Math.min(1, crowd / 8), 2, dt);
    // dogs trot beside their people
    let nd = 0;
    L.scarers = L.scarers || []; L.scarers.length = 0;
    for (const d of dogs) {
      if (d.chase) {
        // every twenty seconds or so: a mad dash round the square, straight through the pigeons
        if (Math.abs(d.x - fx) > R * 0.7 || Math.abs(d.z - fz) > R * 0.7) continue;
        d.t += dt; const cyc = d.t % 22, dash = cyc > 16;
        const a = d.t * (dash ? 1.4 : 0.15), rr = dash ? 7 : 9;
        const tx = d.chase.x + Math.cos(a) * rr, tz = d.chase.z + Math.sin(a) * rr;
        const ox = d.x, oz = d.z; d.x = U.damp(d.x, tx, dash ? 6 : 1, dt); d.z = U.damp(d.z, tz, dash ? 6 : 1, dt);
        if (Math.hypot(d.x - ox, d.z - oz) > 1e-3) d.yaw = Math.atan2(d.x - ox, d.z - oz);
        d.y = terrainAt(d.x, d.z);
        if (dash) { L.scarers.push(d); if (cyc < 16.1 && Game.t > (d.cd || 0) && Math.hypot(pl.pos.x - d.x, pl.pos.z - d.z) < 60) { d.cd = Game.t + 15; Sound.sfx.bark(); } }
        _q.setFromAxisAngle(Y, d.yaw); _m.compose(_v.set(d.x, d.y + (dash ? Math.abs(Math.sin(d.t * 14)) * 0.12 : 0), d.z), _q, _s.setScalar(d.sc));
        dogIM.setMatrixAt(nd, _m); dogIM.setColorAt(nd, _c.set(d.col)); nd++;
        continue;
      }
      const o = d.owner; if (Math.abs(o.x - fx) > R * 0.7 || Math.abs(o.z - fz) > R * 0.7) continue;
      if (Math.hypot(pl.pos.x - d.x, pl.pos.z - d.z) < 4.5 && pl.speed > 2 && Game.t > (d.cd || 0)) { d.cd = Game.t + 9; Sound.sfx.bark(); }
      const fx2 = Math.sin(o.yaw), fz2 = Math.cos(o.yaw);
      const tx = o.x + fz2 * d.side * 0.9 + fx2 * 1.1, tz = o.z - fx2 * d.side * 0.9 + fz2 * 1.1;
      if (!d.x) { d.x = tx; d.z = tz; }
      d.x = U.damp(d.x, tx, 3, dt); d.z = U.damp(d.z, tz, 3, dt); d.yaw = o.yaw;
      d.y = o.y0 ?? terrainAt(d.x, d.z);
      _q.setFromAxisAngle(Y, d.yaw); _m.compose(_v.set(d.x, d.y + Math.abs(Math.sin(o.t * 9)) * 0.05, d.z), _q, _s.setScalar(d.sc));
      dogIM.setMatrixAt(nd, _m); dogIM.setColorAt(nd, _c.set(d.col)); nd++;
    }
    dogIM.count = nd; dogIM.instanceMatrix.needsUpdate = true; if (dogIM.instanceColor) dogIM.instanceColor.needsUpdate = true;
    // ducks: lazy circles, a little wake of fear around you
    for (const d of ducks) {
      d.t += dt;
      const near = Math.abs(d.x - fx) < 300 && Math.abs(d.z - fz) < 300;
      if (!near) continue;
      const dx = d.x - pl.pos.x, dz = d.z - pl.pos.z, dd = Math.hypot(dx, dz);
      if (dd < 7) { if (d.flee <= 0 && Game.t > (L.quackCD || 0)) { Sound.sfx.touch('quack', d.i); L.quackCD = Game.t + 1.2; } d.yaw = U.lerp(d.yaw, Math.atan2(dx, dz), 0.1); d.flee = 1.5; }
      else if (Math.random() < dt * 0.3) d.turn = (Math.random() - 0.5) * 0.8;
      d.yaw += d.turn * dt; d.flee = Math.max(0, d.flee - dt);
      const v = d.sp * (1 + d.flee * 2) * (0.6 + Math.sin(d.t * 0.5) * 0.4);
      const nx = d.x + Math.sin(d.yaw) * v * dt, nz = d.z + Math.cos(d.yaw) * v * dt;
      if (d.ok(nx, nz)) { d.x = nx; d.z = nz; } else d.yaw += Math.PI * (0.5 + Math.random() * 0.5);
      _q.setFromAxisAngle(Y, d.yaw); _m.compose(_v.set(d.x, d.y + 0.08 + Math.sin(d.t * 2) * 0.02, d.z), _q, _s.setScalar(d.sc));
      d.im.setMatrixAt(d.i, _m);
    }
    duckIM.instanceMatrix.needsUpdate = swanIM.instanceMatrix.needsUpdate = true;
    // cars (where they are: traffic.js)
    if (dt > 0) Traffic.update(dt, pl, walkers);
    for (const c of cars) {
      if (c.hit) { c.hit.vx = c.vx; c.hit.vz = c.vz; }
      c.g.position.set(c.x, c.y, c.z); c.g.rotation.order = 'YXZ'; c.g.rotation.set(-Math.atan(c.slope), Math.atan2(c.fx, c.fz), -c.roll);
      c.g.visible = Math.abs(c.x - fx) < 600 && Math.abs(c.z - fz) < 600;
      c.g.kit.write(c.g);
      // a friendly toot (in key) if you're on the road in front of it
      { const dx = pl.pos.x - c.x, dz = pl.pos.z - c.z, al = dx * c.fx + dz * c.fz, lat = Math.abs(dx * -c.fz + dz * c.fx);
        if (al > 2 && al < 14 && lat < 2.5 && Math.abs(pl.pos.y - c.y) < 2 && Game.t > (c.hornCD || 0)) { c.hornCD = Game.t + 10; Sound.sfx.touch('horn'); } }
    }
    for (const k in vehKits) vehKits[k].flush();
    if (busKit) busKit.flush();
    // the big wheel
    const fw = W.ferris;
    if (fw) {
      fw.a += fw.w * dt; fw.rot.rotation.z = fw.a;
      for (let i = 0; i < fw.n; i++) {
        const a = fw.a + i / fw.n * Math.PI * 2, c = fw.cab[i];
        c.x = fw.x + Math.cos(a) * fw.R; c.y = fw.y + Math.sin(a) * fw.R;
        _m.makeRotationZ(Math.sin(Game.t * 0.7 + i) * 0.03).setPosition(c.x, c.y, fw.z); fw.cabs.setMatrixAt(i, _m);
      }
      fw.cabs.instanceMatrix.needsUpdate = true;
      // the cabin under you (if any) sets the carry speed
      const pp = Game.player.pos; let bc = null, bd = 2;
      for (const c of fw.cab) { const d = Math.abs(pp.x - c.x) + Math.abs(pp.y - (c.y - 0.62)); if (d < bd) { bd = d; bc = c; } }
      if (bc) { const a = Math.atan2(bc.y - fw.y, bc.x - fw.x); fw.hit.vx = -Math.sin(a) * fw.R * fw.w; fw.hit.vz = 0; }
    }
    // cabins and gondolas are solid from the side too (their roofs are ground, see ground())
    const pl2 = Game.player;
    const pushOut = (cx, cy0, cy1, cz, yaw, hx, hz) => {
      const pp = pl2.pos, R0 = 0.38;
      if (pp.y > cy1 - 0.08 || pp.y + 1.7 < cy0) return;
      const s0 = Math.sin(yaw), c0 = Math.cos(yaw), dx = pp.x - cx, dz = pp.z - cz;
      const lx = dx * c0 - dz * s0, lz = dx * s0 + dz * c0;          // into the cabin's frame
      const ox = hx + R0 - Math.abs(lx), oz = hz + R0 - Math.abs(lz);
      if (ox <= 0 || oz <= 0) return;
      let nx = 0, nz = 0;
      if (ox < oz) nx = Math.sign(lx) * ox; else nz = Math.sign(lz) * oz;
      const wx = nx * c0 + nz * s0, wz = -nx * s0 + nz * c0;           // back to the world
      pp.x += wx; pp.z += wz;
      const l = Math.hypot(wx, wz) || 1, vn = (pl2.vel.x * wx + pl2.vel.z * wz) / l;
      if (vn < 0) { pl2.vel.x -= vn * wx / l; pl2.vel.z -= vn * wz / l; }
    };
    if (W.ferris) for (const c of W.ferris.cab) if (Math.abs(c.x - pl2.pos.x) < 4 && Math.abs(c.y - pl2.pos.y) < 6) pushOut(c.x, c.y - 2.85, c.y - 0.64, W.ferris.z, 0, 1.25, 1.35);
    if (W.cable && W.cable.g) for (const g of W.cable.g) if (Math.abs(g.x - pl2.pos.x) < 4 && Math.abs(g.z - pl2.pos.z) < 4) pushOut(g.x, g.y - 3.4, g.y - 1.2, g.z, g.yaw, 1.15, 1.25);
    // the cable car
    const cb = W.cable;
    // (sliding down its cable into a gondola: she hops off on to its roof. She used to go straight through it)
    if (cb && cb.g && pl2.mode === 'grind' && pl2.rail) for (const g of cb.g) { const dx = g.x - pl2.pos.x, dz = g.z - pl2.pos.z, d = Math.hypot(dx, dz); if (d > 3.6 || d < 0.05 || Math.abs(g.y - pl2.pos.y) > 1.6) continue;
      const ux = dx / d, uz = dz / d, v = (pl2.vel.x - g.vx) * ux + (pl2.vel.z - g.vz) * uz; if (v < 0.5 || Math.abs(pl2.vel.x * uz - pl2.vel.z * ux) > 0.35 * Math.hypot(pl2.vel.x, pl2.vel.z)) continue;
      pl2.leaveRail(false); pl2.vel.set(g.vx + ux * d / 0.46, 3.5, g.vz + uz * d / 0.46); pl2.grindCD = 1.1; pl2.padLand = true; break; }
    if (cb && cb.g) {
      cb.s += cb.speed * dt;
      const pp = Game.player.pos; let near = null, nd = 2.5;
      for (let i = 0; i < cb.n; i++) {
        const g = cb.g[i], ox = g.x, oz = g.z;
        cableAt(cb, cb.s + i * (cb.loop / cb.n), g);
        g.vx = (g.x - ox) / Math.max(dt, 1e-3); g.vz = (g.z - oz) / Math.max(dt, 1e-3);
        _q.setFromAxisAngle(Y, g.yaw); _m.compose(_v.set(g.x, g.y, g.z), _q, _s.set(1, 1, 1)); cb.im.setMatrixAt(i, _m);
        const d = Math.abs(pp.x - g.x) + Math.abs(pp.z - g.z) + Math.abs(pp.y - (g.y - 1.2)); if (d < nd) { nd = d; near = g; }
      }
      cb.im.instanceMatrix.needsUpdate = true;
      if (near && Math.abs(near.vx) < 30) { cb.hit.vx = near.vx; cb.hit.vz = near.vz; }
    }
    // canal boats: glide, pause at the ends, turn around
    for (const b of boats) {
      if (b.sail) { const u = b.sail.userData; u.a += dt * u.sp * 0.2; b.sail.position.set(u.cx + Math.cos(u.a) * u.r, Math.sin(Game.t * 0.8 + u.a) * 0.15, u.cz + Math.sin(u.a) * u.r * 0.5); b.sail.rotation.y = -u.a + Math.PI; b.sail.rotation.z = Math.sin(Game.t * 0.6 + u.a) * 0.05; sailKit.write(b.sail); continue; }
      if (b.wait > 0) { b.wait -= dt; b.vx = b.vz = 0; }
      else { b.s += b.v * dt * b.dir; if (b.s > b.len) { b.s = b.len; b.dir = -1; b.wait = 6; } else if (b.s < 0) { b.s = 0; b.dir = 1; b.wait = 6; } }
      let ux, uz;
      if (b.route.pts) {         // along the canal
        const R = b.route, s = b.s + R.s0; let k = b.k || 0; while (k < R.pts.length - 2 && R.acc[k + 1] < s) k++; while (k > 0 && R.acc[k] > s) k--; b.k = k;
        const a = R.pts[k], c = R.pts[k + 1], L = R.acc[k + 1] - R.acc[k] || 1, t = (s - R.acc[k]) / L; ux = (c[0] - a[0]) / L; uz = (c[1] - a[1]) / L;
        b.x = a[0] + (c[0] - a[0]) * t; b.z = a[1] + (c[1] - a[1]) * t;
      } else { ux = (b.route.b[0] - b.route.a[0]) / b.len; uz = (b.route.b[1] - b.route.a[1]) / b.len; b.x = b.route.a[0] + ux * b.s; b.z = b.route.a[1] + uz * b.s; }
      b.fx = ux * b.dir; b.fz = uz * b.dir;
      if (!b.wait || b.wait <= 0) { b.vx = b.fx * b.v; b.vz = b.fz * b.v; }
      b.hit.vx = b.vx; b.hit.vz = b.vz;
      b.y = PLAN.canal.waterY + 0.75 + Math.sin(Game.t * 1.3 + b.s) * 0.04;
      b.g.position.set(b.x, b.y - 0.4, b.z); b.g.rotation.y = Math.atan2(b.fx, b.fz); boatKit.write(b.g);
    }
    if (boatKit) boatKit.flush(); if (sailKit) sailKit.flush();
    // flocks
    for (const fl of flocks) for (const b of fl.birds) {
      b.a += b.sp * dt; b.ph += dt * 9;
      b.m.position.set(fl.cx + Math.cos(b.a) * b.r, fl.h + b.dh + Math.sin(b.a * 2) * 4, fl.cz + Math.sin(b.a) * b.r);
      b.m.rotation.set(0, -b.a + (b.sp < 0 ? Math.PI : 0), fl.gull ? Math.sin(b.a * 3) * 0.25 : 0);
      b.m.scale.y = fl.gull ? 1 + Math.max(0, Math.sin(b.ph * 0.4)) * Math.sin(b.ph) * 0.5 : 1 + Math.sin(b.ph) * 0.6;
    }
    // pigeons scatter as you come through, into a little run of notes
    for (const pg of pigeons) {
      const d = Math.hypot(pl.pos.x - pg.x, pl.pos.z - pg.z);
      let scared = d < 5 && pl.speed > 3;
      for (const sc of (L.scarers || [])) if (Math.hypot(sc.x - pg.x, sc.z - pg.z) < 3.5) scared = true;
      if (pg.fly <= 0 && scared) { pg.fly = 5 + Math.random() * 3; pg.vy = 4 + Math.random() * 2; pg.a = Math.atan2(pg.x - pl.pos.x, pg.z - pl.pos.z) + (Math.random() - 0.5); if (Game.t > (L.flutterCD || 0)) { Sound.sfx.touch('flutter'); L.flutterCD = Game.t + 2.5; } else if (Math.random() < 0.3) Sound.sfx.touch('bird', Math.floor(Math.random() * 5)); }
      if (pg.fly > 0) {
        pg.fly -= dt; pg.vy = Math.max(-1, pg.vy - dt * 1.2);
        pg.x += Math.sin(pg.a) * 6 * dt; pg.z += Math.cos(pg.a) * 6 * dt; pg.m.position.set(pg.x, pg.m.position.y + pg.vy * dt, pg.z); pg.m.scale.y = pg.sc + Math.sin(Game.t * 20) * pg.sc * 0.66;
        if (pg.fly <= 0) { pg.x = pg.home[0] + (Math.random() - 0.5) * 6; pg.z = pg.home[1] + (Math.random() - 0.5) * 6; pg.m.position.set(pg.x, (pg.y0 ?? terrainAt(pg.x, pg.z)) + 0.15, pg.z); pg.m.scale.y = pg.sc; }
      } else if (Math.random() < dt * 0.6) { pg.m.rotation.y = Math.random() * 6; }
    }
    for (const fl of flocks) for (const b of fl.birds) { b.m.updateMatrix(); birdIM.setMatrixAt(b.m.userData.i, b.m.matrix); }
    for (const pg of pigeons) { pg.m.updateMatrix(); birdIM.setMatrixAt(pg.m.userData.i, pg.m.matrix); }
    birdIM.instanceMatrix.needsUpdate = true;
  }
  // inside a car's body (cars are dangerous; boats are only slippery)
  function hits(p) {
    for (const c of cars) {
      if (!c.g.visible) continue;
      const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue;
      const al = dx * c.fx + dz * c.fz, lat = dx * -c.fz + dz * c.fx;
      const bx = c.g.box; if (Math.abs(al) < bx[2] / 2 + 0.35 && Math.abs(lat) < bx[0] / 2 + 0.35 && p.y < c.y + bx[1] + al * c.slope - (c.bus ? 0.3 : 0)) return { vx: c.vx, vz: c.vz };      // (on a bus's roof you're riding it, even where it tilts down a hill)
    }
    return null;
  }
  // you landed something: the people nearby clap (kids point and cheer)
  function applaud(x, z, big) {
    let n = 0;
    for (const s of standers) {
      const d = Math.hypot(s.x - x, s.z - z); if (d > 16 || s.on === false || s.when && !s.when() || s.sport || s.sit && Math.random() < 0.5) continue;
      s.gest = { kind: s.sc < 0.8 ? 'cheer' : big && Math.random() < 0.3 ? 'cheer' : 'clap', t0: Game.t + Math.random() * 0.2, until: Game.t + 1.8 + Math.random() * 0.8 }; n++;
    }
    for (const w of walkers) { if (Math.abs(w.x - x) > 12 || Math.abs(w.z - z) > 12 || !w.shown || w.bike) continue; if (Math.random() < 0.5) w.gest = { kind: w.sc < 0.8 ? 'point' : 'clap', t0: Game.t, until: Game.t + 1.4 }; n++; }
    return n;
  }
  // somebody more, once the city's people are about (streetlife.js): on a route, or standing somewhere
  let addR = null;
  function add(style, o, walks) { addR = addR || U.rng(777); const p = person(style, addR, o); if (o.apron) { p.acc = ['apron']; p.accC = [0xf2efe6]; } p.yaw = p.yaw0 || 0; if (o.sport) { p.acc = p.acc.filter(a => a === 'scarf' || a === 'headphones'); p.accC = p.accC.slice(0, p.acc.length); p.phone = false; p.umb = false; p.torso = 'jacket'; p.leg = 'trousers'; if (p.hat && p.hat !== 'cap' && p.hat !== 'beanie') p.hat = null; detail(p); p.dt.tee = p.dt.shorts = true; p.dt.spec = p.dt.beard && false; if (o.sport === 'bat') { p.acc = p.acc.concat('bat'); p.accC = p.accC.concat(addR() < 0.5 ? 0xc4322a : 0x2f5f8a); } } (walks ? walkers : standers).push(p); return p; }
  return Object.assign(L, { ducks, dogs, add, feet: () => feet, init, update, hits, walkers, standers, applaud, cars });
})();
