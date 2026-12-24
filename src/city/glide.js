// ============================================================
//  GLIDE — a paraglider. Step out of the balloon high up and it opens by itself; anywhere else, jump again when there
//  is enough air below you (a tower's roof will do). Left and right turn, forwards dives, back brakes; jump folds it.
//  Warm air rises over the sunny squares by day: look for the kites (the birds) circling. The band stays on the ground:
//  up here you hear strings and a harp, playing the chords of whatever lies below (SONGS.air), and the wind.
// ============================================================
const Glide = (() => {
  const Q = { k: 0, air: 0, lift: 0, turn: 0, bank: 0, head: 0, spd: 12, bar: 0, open: 0, roll: 0, flare: 0, h: 0, cd: 0, first: true };
  const SPAN = 0.84, ARM = 5.3, CELLS = 15; let wing = null, birds = null, W = null, cloth = null;
  const TH = [];      // rising air: [x, z, radius, strength]
  // the wing's pattern, cell by cell from one tip to the other
  const DRESS = { sunset: ['#e4572e', '#e8b84a', '#f2e6cc', '#e8b84a'], lake: ['#2f6f9d', '#8fc4d6', '#f2efe6', '#e8c84a'], pine: ['#2f7f73', '#f2e6cc', '#e4572e', '#f2e6cc'], plum: ['#7a4a8e', '#e07a9a', '#f2efe6', '#e8b84a'] };
  function paintCloth(name) {
    if (!cloth) return; const P = DRESS[name] || DRESS.sunset, col = cloth.geometry.attributes.color, cell = cloth.userData.cell, c = new THREE.Color();
    for (let i = 0; i < col.count; i++) { const q = cell[i], u = Math.abs(Math.floor(q) - (CELLS - 1) / 2), back = q % 1 > 0.5; c.set(u > 6.5 ? P[1] : u > 5.5 ? P[2] : u < 0.6 ? P[3] : u < 1.6 ? P[2] : P[0]); if (back && u > 1.5 && u < 5.6) c.set(P[1]); col.setXYZ(i, c.r, c.g, c.b); } col.needsUpdate = true;
  }
  function canopy() {
    const pos = [], cell = [], idx = [], nx = 5, nc = 9, foil = (t) => 0.17 * (1.65 * Math.sqrt(t) - 0.9 * t - 1.2 * t * t + 0.45 * t * t * t);      // (thickness along the chord)
    const at = (u, t, top) => {      // u −1..1 across, t 0..1 from the nose to the back
      const a = u * SPAN, ch = 2.75 * Math.sqrt(Math.max(0.05, 1 - 0.72 * Math.pow(Math.abs(u), 2.6))), puff = Math.abs(Math.cos((u + 1) / 2 * CELLS * Math.PI + Math.PI / 2)), th = foil(t) * ch;
      const r = ARM + (top ? th * (0.88 + 0.2 * puff) : -th * 0.16 * (0.7 + 0.5 * puff)) - 0.62 * t - 0.12 * t * t; return [-Math.sin(a) * r, Math.cos(a) * r, 0.95 + (0.42 - t) * ch - 0.25 * Math.abs(u) ** 3];
    };
    for (const top of [1, 0]) for (let k = 0; k < CELLS; k++) { const b = pos.length / 3; for (let i = 0; i < nx; i++) for (let j = 0; j < nc; j++) { const u = -1 + 2 * (k + i / (nx - 1)) / CELLS, t = Math.pow(j / (nc - 1), 1.6); pos.push(...at(u, t, top)); cell.push(k + (top ? 0 : 0) + (t > 0.62 ? 0.6 : 0.1)); }
      for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = b + i * nc + j, c = a + nc; if (top) idx.push(a, a + 1, c, c, a + 1, c + 1); else idx.push(a, c, a + 1, c, c + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad, side: THREE.DoubleSide }); cloth = new THREE.Mesh(g, m); cloth.userData.cell = cell; cloth.castShadow = true; cloth.frustumCulled = false;
    // the lines: from three rows under the cloth down to the two risers
    const L = [], C = [], ink = [0.22, 0.2, 0.3]; for (let i = 0; i < 9; i++) { const u = -0.94 + i / 8 * 1.88, s = -Math.sign(u) || 0, joint = at(u, 0.4, 0).map((v, n) => v * 0.42 + [s * 0.2, 0.1, 0.05][n] * 0.58); for (const t of [0.08, 0.4, 0.8]) { L.push(...at(u, t, 0), ...joint); C.push(...ink, ...ink); } for (const ss of s ? [s] : [-1, 1]) { L.push(...joint, ss * 0.24, 0.12, 0.02); C.push(...ink, ...ink); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x3a3550, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); lines.frustumCulled = false;
    wing = new THREE.Group(); wing.add(cloth, lines); wing.visible = false; W.group.add(wing); paintCloth('sunset');
  }
  // a pair of kites over every column of warm air
  function flock() {
    const v = [[0, 0.03, 0.34], [0.1, 0, 0.1], [-0.1, 0, 0.1], [0, 0.05, -0.1], [0.42, 0.1, 0.16], [0.36, 0.09, -0.1], [0.95, 0.02, -0.02], [0.66, 0.05, -0.16], [-0.42, 0.1, 0.16], [-0.36, 0.09, -0.1], [-0.95, 0.02, -0.02], [-0.66, 0.05, -0.16], [0.06, 0, -0.3], [-0.06, 0, -0.3], [0.19, 0, -0.66], [-0.19, 0, -0.66], [0, 0, -0.54]];
    const f = [[0, 1, 3], [0, 3, 2], [1, 4, 5], [1, 5, 3], [4, 6, 7], [4, 7, 5], [2, 9, 8], [2, 3, 9], [8, 11, 10], [8, 9, 11], [1, 3, 12], [2, 13, 3], [3, 13, 12], [12, 16, 14], [13, 15, 16], [12, 13, 16]], dark = '#4a3428', mid = '#8a5a34', tip = '#2e2430';
    const pos = [], col = [], c = new THREE.Color(); f.forEach((t, i) => { for (const k of t) { pos.push(...v[k]); c.set(i === 4 || i === 5 || i === 8 || i === 9 ? tip : i > 12 ? mid : i < 2 ? mid : dark); col.push(c.r, c.g, c.b); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    birds = new THREE.InstancedMesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: G.grad, side: THREE.DoubleSide }), TH.length * 2); birds.frustumCulled = false; W.group.add(birds);
  }
  const floor = (p) => { let y = W.groundAt(p.x, p.z, p.y + 0.3).y; for (const w of W.waters) if (w.lake && p.x > w.x0 && p.x < w.x1 && p.z > w.z0 && p.z < w.z1) y = Math.max(y, w.y); return Math.max(y, terrainAt(p.x, p.z) - 9); };
  // how fast the air goes up here (m/s)
  function rising(x, y, z) {
    const sun = U.clamp((-Math.cos(Sky.phase * 6.2832)) * 3, 0, 1) * (1 - WX.S.rain) * (1 - 0.6 * WX.S.cloud) * (1 - WX.S.fog); let w = 0;
    for (const t of TH) { const d2 = ((x - t[0]) ** 2 + (z - t[1]) ** 2) / (t[2] * t[2]); if (d2 < 5) w += t[3] * Math.exp(-d2 * 1.3) * sun; }
    w *= U.clamp((150 - (y - 10)) / 40, 0, 1) * U.clamp((y - terrainAt(x, z) - 4) / 16, 0, 1);
    // wind blowing up a hillside carries you too
    const g = [0, 0]; terrainAt(x, z, g); w += Math.max(0, g[0]) * WX.S.wind * 5 * U.clamp(1 - (y - terrainAt(x, z)) / 45, 0, 1); return Math.min(w, 5);
  }
  function open(p, out) {      // (out: over the side of the balloon, whose basket may still be right below)
    if (p.mode !== 'air' || Q.cd > 0 || (Game.down || 0) > 0 || (Game.swim || 0) > 0 || (!out && p.pos.y - floor(p.pos) < 11) || Game.cam && Game.cam.indoor) return false;
    p.mode = 'glide'; p.rail = null; p.trick = null; p.spinX = p.spinY = p.spinZ = 0; Q.head = p.speed > 1.5 ? Math.atan2(p.vel.x, p.vel.z) : p.yaw; Q.spd = Math.max(8, p.speed); Q.open = 0; Q.turn = Q.bank = Q.roll = Q.bar = 0; Q.t = 0; Q.drop = p.vel.y;
    whoosh(0.5, 900); if (Sound.ready) { Sound.quant((t, s) => { for (let i = 0; i < 6; i++) Sound._E.I.harp(t + i * 0.07, Sound._E.deg([0, 2, 4, 6, 7, 9][i], 0), 0.5); }); if (Q.first) { Q.first = false; SONGS.theme('gold'); } } return true;
  }
  function fold(p) { if (p.mode !== 'glide' || Q.t < 1.1) return;      // (a second tap on jump just after it opened doesn't fold it again)
    p.mode = 'air'; p.airTime = 0; p.coyote = 0; p.jumpHold = false; p.vel.set(Math.sin(Q.head) * Q.spd, Math.max(p.vel.y, 1.5), Math.cos(Q.head) * Q.spd); Q.cd = 0.7; whoosh(0.3, 500); }
  function whoosh(v, f) { const E = Sound.ready && Sound._E; if (!E) return; const t = Sound.ctx.currentTime, g = E.gain(E.sfxOut, 0), b = E.filt('bandpass', f, 0.7, g); b.frequency.setValueAtTime(f * 0.5, t); b.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.12); b.frequency.exponentialRampToValueAtTime(f * 0.35, t + 0.7); E.env(g, t, 0.05, 0.35 * v, 0.65); E.noise(t, 0.8, b, 0.8); }
  function stunt(p) { if (Q.roll > 0 || Q.h < 14) return; Q.roll = 1.5; Q.rs = Math.sign(Q.turn) || 1; whoosh(0.45, 700); p.hooks.trick?.('good', 'WING OVER', 'air'); }
  function fly(p, dt, ctl) {
    const P = p.pos, v = p.vel, side = U.clamp(ctl.tank ? ctl.turn : Input.move.x, -1, 1), fore = U.clamp(ctl.tank ? ctl.fwd : Input.move.y, -1, 1), dz = (a, q) => Math.abs(a) < q ? 0 : (Math.abs(a) - q) / (1 - q) * Math.sign(a), f = dz(fore, 0.2);
    Q.t += dt; Q.open = Math.min(1, Q.open + dt / 0.75); Q.turn = U.damp(Q.turn, dz(side, 0.08), 3, dt); Q.bar = U.damp(Q.bar, f, 2.5, dt); if (Q.roll > 0) Q.roll = Math.max(0, Q.roll - dt);
    Q.h = P.y - floor(P); Q.flare = U.damp(Q.flare, U.clamp(1 - Q.h / 4.5, 0, 1) * (Q.bar < 0.5 ? 1 : 0.3), 5, dt);
    const want = 12.5 + Math.max(0, Q.bar) * 7 - Math.max(0, -Q.bar) * 4.5 + (Q.roll > 0 ? 3 : 0) - Q.flare * 2; Q.spd = U.damp(Q.spd, want, 0.9, dt);
    Q.head -= Q.turn * 0.95 * (0.7 + 0.3 * 12.5 / Q.spd) * dt; Q.bank = Q.turn * 0.62;
    Q.lift = U.damp(Q.lift, rising(P.x, P.y, P.z), 1.6, dt);
    const sink = (1.45 + 3.2 * Math.max(0, Q.bar) ** 1.6 - 0.25 * Math.max(0, -Q.bar) + Math.abs(Q.turn) * 0.9 + (Q.roll > 0 ? 4.5 : 0)) * (1 - 0.22 * Q.flare) - Q.lift * (1 - Q.flare); v.y = U.damp(v.y, -sink, 1.2 + 2.6 * Q.open, dt);
    const n = 2, h = dt / n; for (let i = 0; i < n; i++) {
      v.x = Math.sin(Q.head) * Q.spd; v.z = Math.cos(Q.head) * Q.spd; const ox = P.x, oy = P.y, oz = P.z, vx = v.x, vz = v.z;
      P.x += v.x * h; P.y += v.y * h; P.z += v.z * h; p.pushWalls(); if (p.mode !== 'glide') return; if (W.edgeWall) W.edgeWall(p, ox, oz);
      if (Math.abs(v.x - vx) + Math.abs(v.z - vz) > 0.5) { const s = Math.hypot(v.x, v.z); if (s > 1) Q.head = Math.atan2(v.x, v.z); else Q.head += (Math.sin(Q.head * 7) > 0 ? 1 : -1) * 0.5; Q.spd = Math.max(6, s); }      // (you slide along a wall, or turn away from it)
      if (Q.h < 60 && p.tryGrind(0)) { Q.cd = 0.5; return; }
      const hill = W.rise ? W.rise(P.x, P.z, ox, oz, oy) : -1e9, g = W.groundAt(P.x, P.z, Math.max(oy + 0.05, hill));
      if ((v.y <= 0 || hill > P.y) && g.y > -1e8 && P.y <= g.y) { P.y = g.y; p.ground = g.hit; v.y = 0; p.mode = 'ground'; p.landT = 0.35; p.yaw = Q.head; p.airTime = 0; p.trickQueue = 0; Q.cd = 0.5; whoosh(0.25, 420); p.hooks.land?.(4, 0.4, 0); return; }
    }
    p.yaw = Q.head; p.turn = -Q.turn;
  }
  const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _v = V3(), _s = V3(1, 1, 1), _u = V3(0, 0, 1);
  function update(dt) {
    if (!W) return; const p = Game.player, on = p.mode === 'glide' && Game.state !== 'title'; Q.cd -= dt; Q.k = U.damp(Q.k, on ? 1 : 0, on ? 1.4 : 2.6, dt); const root = p.rig.root;
    if (Game.state === 'play') {
      const b = Rides.tie, far = b ? Math.hypot(p.pos.x - b.x, p.pos.z - b.z) : 99; if (p.mode === 'air' && b && b.h > 8.5 && p.vel.y < -2.5 && far > 1.9 && far < 16 && p.pos.y > b.y - 16) open(p, true);
      Q.air = U.damp(Q.air, on ? U.smooth(U.clamp((Q.h - 6) / 26, 0, 1)) : 0, on ? 0.8 : 1.6, dt); if (!on) { Q.lift = 0; Q.flare = 0; }
    }
    // the wing over your head, both leaning into the turn
    if (on) {
      const T = Game.t, rl = Q.roll > 0 ? U.smooth(1 - Q.roll / 1.5) * Math.PI * 2 * Q.rs : 0, sway = Math.sin(T * 1.1) * 0.025; _e.set(-Q.bar * 0.12 + (1 - Q.open) * 0.5 - Q.flare * 0.16 + Math.sin(T * 0.9) * 0.02, Q.head, Q.bank + rl + sway, 'YXZ'); root.quaternion.setFromEuler(_e);
      if (rl) { _v.set(0, 1.2, 0).applyQuaternion(root.quaternion); root.position.copy(p.pos).add(_v.multiplyScalar(-1)); root.position.y += 1.2; }
      _v.set(0, 1.35, 0).applyQuaternion(root.quaternion); wing.position.copy(root.position).add(_v); wing.quaternion.copy(root.quaternion); const o = Q.open, e = o >= 1 ? 1 : 1 - Math.pow(1 - o, 3) + 0.12 * Math.sin(o * Math.PI) * o; wing.scale.set((0.25 + 0.75 * e) * (1 - 0.05 * Q.flare), 0.35 + 0.65 * e, (0.3 + 0.7 * e) * (1 + 0.012 * Math.sin(T * 9))); wing.visible = true; Q.tilt = true;
    } else { if (Q.tilt) { root.rotation.set(0, p.yaw, 0, 'XYZ'); Q.tilt = false; } wing.visible = false; }
    // the kites
    const day = U.clamp((-Math.cos(Sky.phase * 6.2832)) * 6, 0, 1) * (1 - Math.min(1, WX.S.rain * 2)) * (1 - U.clamp(WX.S.snow * 2, 0, 1)); birds.visible = day > 0.05; if (birds.visible) TH.forEach((t, i) => { for (let j = 0; j < 2; j++) { const w = 0.42 + 0.05 * j, a = Game.t * w * (j ? 1 : 1) + i * 1.7 + j * 2.9, r = t[2] * (0.45 + 0.12 * j) * (1 + 0.12 * Math.sin(Game.t * 0.13 + i)), y = t[4] + 44 + j * 9 + 14 * Math.sin(Game.t * 0.05 + i * 2 + j);
      _e.set(0, a + Math.PI / 2 + Math.PI / 2 * 0, 0.42, 'YXZ'); _v.set(t[0] + Math.sin(a) * r, y, t[1] + Math.cos(a) * r); _q.setFromEuler(_e); _s.setScalar(1.5 * day); birds.setMatrixAt(i * 2 + j, _m.compose(_v, _q, _s)); } }); birds.instanceMatrix.needsUpdate = true;
  }
  function init(world) {
    W = world; const S = PLAN.places || {}; for (const q of [[-110, -310], [60, -190], [104, 10], [-255, 60], [310, 120], [300, -400], [-20, 262], [-380, 440], [400, 430]]) TH.push([q[0], q[1], 30, 4.6, terrainAt(q[0], q[1])]);
    canopy(); flock(); W.glide = { fly, open, fold, stunt };
  }
  return Object.assign(Q, { init, update, open, fold, stunt, TH, DRESS, dress: paintCloth, rising });
})();
