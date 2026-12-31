// ============================================================
//  INPUT, PARTICLES, PLAYER CONTROLLER, CAMERA
// ============================================================
const Input = {
  move: { x: 0, y: 0 }, keys: {}, jumpQ: [], trickQ: [], camDX: 0, camDY: 0, lastCamInput: -10, enabled: false, jumpHeld: false,
  stick: { id: null, ox: 0, oy: 0, x: 0, y: 0 }, camPtr: null,
  frame: null,                 // stick reference yaw, frozen while the thumb is down
  kb: { fwd: 0, turn: 0 }, kbActive: false,
  init() {
    const K = this.keys;
    window.addEventListener('keydown', e => {
      if (e.repeat) return;
      K[e.code] = true;
      if (!this.enabled) return;
      if (e.code === 'Space') { this.jumpQ.push(e.timeStamp); this.jumpHeld = true; e.preventDefault(); }
      if (e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Enter') this.trickQ.push(e.timeStamp);
    });
    window.addEventListener('keyup', e => { K[e.code] = false; if (e.code === 'Space') this.jumpHeld = false; });
    window.addEventListener('blur', () => { for (const k in K) K[k] = false; this.stick.id = null; this.move.x = this.move.y = 0; });
    const zone = document.getElementById('touch');
    const knob = document.getElementById('knob'), base = document.getElementById('stickbase');
    const R = 56;
    zone.addEventListener('pointerdown', e => {
      if (!this.enabled) return;
      const left = e.clientX < window.innerWidth * 0.45;
      if (left && this.stick.id === null && e.pointerType !== 'mouse') {
        this.stick.id = e.pointerId; this.stick.ox = e.clientX; this.stick.oy = e.clientY;
        base.classList.add('live'); base.style.transform = `translate(${e.clientX - 64}px, ${e.clientY - 64}px)`;
        knob.style.transform = 'translate(0px,0px)'; this.frame = null;
      } else if (this.camPtr === null) { this.camPtr = { id: e.pointerId, x: e.clientX, y: e.clientY }; }
      zone.setPointerCapture?.(e.pointerId);
    });
    zone.addEventListener('pointermove', e => {
      if (e.pointerId === this.stick.id) {
        let dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy;
        const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
        this.stick.x = dx / R; this.stick.y = -dy / R;
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
      } else if (this.camPtr && e.pointerId === this.camPtr.id) {
        this.camDX += e.clientX - this.camPtr.x; this.camDY += e.clientY - this.camPtr.y;
        this.camPtr.x = e.clientX; this.camPtr.y = e.clientY; this.lastCamInput = performance.now() / 1000;
      }
    });
    const up = e => {
      if (e.pointerId === this.stick.id) { this.stick.id = null; this.stick.x = this.stick.y = 0; this.frame = null; base.classList.remove('live'); base.style.transform = ''; knob.style.transform = 'translate(0px,0px)'; }
      if (this.camPtr && e.pointerId === this.camPtr.id) this.camPtr = null;
    };
    zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
    const btn = (id, q) => {
      const el = document.getElementById(id);
      el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (this.enabled) q.push(e.timeStamp); if (id === 'btnJump') this.jumpHeld = true; el.classList.add('down'); });
      const rel = () => { el.classList.remove('down'); if (id === 'btnJump') this.jumpHeld = false; };
      el.addEventListener('pointerup', rel); el.addEventListener('pointercancel', rel); el.addEventListener('pointerleave', rel);
    };
    btn('btnJump', this.jumpQ); btn('btnTrick', this.trickQ);
  },
  poll() {
    const K = this.keys;
    // keyboard = skater steering: W push, S brake, A/D carve
    const turn = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0);
    const fwd = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0);
    this.kbActive = this.enabled && this.stick.id === null && (turn !== 0 || fwd !== 0);
    this.kb.fwd = this.enabled ? fwd : 0; this.kb.turn = this.enabled ? turn : 0;
    // touch stick = go where you point
    let x = 0, y = 0;
    if (this.stick.id !== null) { x = this.stick.x; y = this.stick.y; }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    this.move.x = this.enabled ? x : 0; this.move.y = this.enabled ? y : 0;
    if (K.KeyQ) { this.camDX -= 6; this.lastCamInput = performance.now() / 1000; }
    if (K.KeyE) { this.camDX += 6; this.lastCamInput = performance.now() / 1000; }
  },
  flush() { this.jumpQ.length = 0; this.trickQ.length = 0; this.camDX = 0; this.camDY = 0; }
};

// ---------- particles ----------
class Particles {
  constructor(scene, N = 360) {
    this.N = N; this.i = 0;
    this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.life = new Float32Array(N); this.g = new Float32Array(N);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.c, 3));
    const dot = canvasTex(32, 32, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 13, 0, 7); x.fill(); }).tex;
    this.pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.26, map: dot, vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.3 }));
    this.pts.frustumCulled = false;
    for (let i = 0; i < N; i++) this.p[i * 3 + 1] = -999;
    scene.add(this.pts);
  }
  emit(pos, vel, color, life = 0.6, grav = 10) {
    const i = this.i; this.i = (this.i + 1) % this.N;
    this.p[i * 3] = pos.x; this.p[i * 3 + 1] = pos.y; this.p[i * 3 + 2] = pos.z;
    this.v[i * 3] = vel.x; this.v[i * 3 + 1] = vel.y; this.v[i * 3 + 2] = vel.z;
    const c = _pc.set(color); this.c[i * 3] = c.r; this.c[i * 3 + 1] = c.g; this.c[i * 3 + 2] = c.b;
    this.life[i] = life; this.g[i] = grav;
  }
  burst(pos, n, colors, speed = 5, life = 0.7, grav = 8) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2 - 0.2;
      this.emit(pos, _pv.set(Math.cos(a) * Math.cos(e) * speed * (0.5 + Math.random()), Math.sin(e) * speed + 2, Math.sin(a) * Math.cos(e) * speed * (0.5 + Math.random())), colors[k % colors.length], life * (0.6 + Math.random() * 0.6), grav);
    }
  }
  update(dt) {
    for (let i = 0; i < this.N; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.p[i * 3 + 1] = -999; continue; }
      this.v[i * 3 + 1] -= this.g[i] * dt;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
    }
    this.pts.geometry.attributes.position.needsUpdate = true;
    this.pts.geometry.attributes.color.needsUpdate = true;
  }
}
const _pc = new THREE.Color(), _pv = V3();

// ---------- player ----------
const PH = { GRAV: 26, JUMP: 9, BEATJUMP: 10.6, HOLD: 0.24, HOLDG: 0.36, RUN: 13, MAXSP: 25, ACC: 13, AIRACC: 8, STEP: 0.45, R: 0.42, H: 1.7, SNAP: 0.4 };
// rolling physics a world can tune (W.phys); these defaults are the RollerRadio feel
const PHYS_ICE = { friction: 0.5, fastFriction: 1.1, overDecay: 0.8, slopeK: 0.32, drag: 0, climb: 0 };      // (a hit with .ice: you glide)
const PHYS_DEFAULT = { friction: 2.6, fastFriction: 6, overDecay: 4, slopeK: 0.32, drag: 0, climb: 0 };
// slope of whatever you're standing on, as [dy/dx, dy/dz]: axis ramps, or anything with a slope(x, z) (terrain)
function groundSlope(h, x, z, out) {
  out[0] = 0; out[1] = 0;
  if (!h) return out;
  if (h.axis) { const gr = (h.h1 - h.h0) / (h.axis === 'x' ? h.x1 - h.x0 : h.z1 - h.z0); if (h.axis === 'x') out[0] = gr; else out[1] = gr; }
  else if (h.slope) h.slope(x, z, out);
  return out;
}
const _gs = [0, 0];
const TRICKS_AIR = [
  { name: '360 SPIN', axis: 'y', amt: 1 }, { name: 'BACKFLIP', axis: 'x', amt: -1 }, { name: 'FLATSPIN 540', axis: 'y', amt: 1.5 },
  { name: 'CORKSCREW', axis: 'z', amt: 1 }, { name: 'FRONTFLIP', axis: 'x', amt: 1 }, { name: 'MISTY 720', axis: 'y', amt: 2 }
];

class Player {
  constructor(world, rig, fx, hooks) {
    this.W = world; this.rig = rig; this.fx = fx; this.hooks = hooks;
    this.pos = world.spawn.clone(); this.vel = V3(); this.yaw = world.spawnYaw;
    this.mode = 'ground'; this.ground = null; this.coyote = 0; this.airTime = 0;
    this.rail = null; this.railS = 0; this.railSD = 1; this.gs = 0; this.grindCD = 0; this.grindT = 0;
    this.lastSafe = this.pos.clone(); this.lastSafeYaw = this.yaw; this.safeT = 0; this.checkpoint = { pos: this.pos.clone(), yaw: this.yaw };
    this.trick = null; this.trickQueue = 0; this.spinX = 0; this.spinY = 0; this.spinZ = 0;
    this.landT = 0; this.pushT = 0; this.turn = 0; this.fallY = 0; this.balance = 0;
    rig.root.position.copy(this.pos); rig.root.rotation.y = this.yaw;
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  respawn(toCheckpoint = false) {
    const t = toCheckpoint ? this.checkpoint : { pos: this.lastSafe, yaw: this.lastSafeYaw };
    this.pos.copy(t.pos); this.vel.set(0, 0, 0); this.yaw = t.yaw; this.mode = 'ground'; this.rail = null; this.trick = null;
    this.spinX = this.spinY = this.spinZ = 0; this.airTime = 0; this.grindCD = 0.3;
  }
  setCheckpoint(pos, yaw) { this.checkpoint = { pos: pos.clone(), yaw }; }

  // --- collision helpers
  // railings stop you skating off an edge: a visible rail at hip height with a drop on one side
  // acts as a wall while you're on the ground (jump to grind it, or to hop over)
  guardRails() {
    const W = this.W, p = this.pos, v = this.vel, R = PH.R + 0.12;
    if (!W.railGrid) return;
    for (const sg of W.railGrid.query(p.x - 1, p.z - 1, p.x + 1, p.z + 1, this._rq || (this._rq = []))) {
      const r = sg.r; if (r.kind !== 'rail' || r.hidden && !r.guard) continue;
      const ax = sg.a.x, az = sg.a.z, dx = sg.b.x - ax, dz = sg.b.z - az, L2 = dx * dx + dz * dz; if (L2 < 1e-6) continue;
      const t = U.clamp(((p.x - ax) * dx + (p.z - az) * dz) / L2, 0, 1);
      const cx = ax + dx * t, cz = az + dz * t, cy = sg.a.y + (sg.b.y - sg.a.y) * t;
      const h = cy - p.y; if (h < 0.3 || h > 1.6) continue;
      let ox = p.x - cx, oz = p.z - cz, d = Math.hypot(ox, oz); if (d >= R) continue;
      const L = Math.sqrt(L2), nx = -dz / L, nz = dx / L;
      const g1 = W.groundAt(cx + nx * 1.1, cz + nz * 1.1, cy + 0.3, 0.2).y, g2 = W.groundAt(cx - nx * 1.1, cz - nz * 1.1, cy + 0.3, 0.2).y;
      if (!r.guard && Math.abs(g1 - g2) < 1.0) continue;     // flat on both sides: just a rail to grind, skate past it (a guard rail always stops you)
      if (d < 1e-4) { const sd = Math.sign(g1 - g2) || 1; ox = nx * sd; oz = nz * sd; d = 1; }
      ox /= d; oz /= d;
      p.x = cx + ox * R; p.z = cz + oz * R;
      const vn = v.x * ox + v.z * oz; if (vn < 0) { v.x -= vn * ox; v.z -= vn * oz; }
    }
  }
  pushWalls() {
    const W = this.W, p = this.pos, R = PH.R;
    const NB = W.near(p.x - R - 0.5, p.z - R - 0.5, p.x + R + 0.5, p.z + R + 0.5, this._nb || (this._nb = []));
    for (const b of NB) {
      if (b.y1 <= p.y + PH.STEP || b.y0 >= p.y + PH.H) continue;
      if (b.hazard && p.x > b.x0 - R && p.x < b.x1 + R && p.z > b.z0 - R && p.z < b.z1 + R && p.y < b.y1 - 0.25) { this.hooks.hazard?.(b); return; }
      if (p.x < b.x0 - R || p.x > b.x1 + R || p.z < b.z0 - R || p.z > b.z1 + R) continue;
      const cx = U.clamp(p.x, b.x0, b.x1), cz = U.clamp(p.z, b.z0, b.z1);
      let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
      let nx, nz, pen;
      if (d2 > 1e-9) { const d = Math.sqrt(d2); if (d >= R) continue; nx = dx / d; nz = dz / d; pen = R - d; }
      else if (this.mode === 'air' && this.vel.y > 0 && b.y0 > p.y + 1.0) { p.y = b.y0 - PH.H - 0.001; this.vel.y = 0; continue; }      // (the head against a ceiling: down again. It was taken for a wall, and she was put out through the side of the room, and the world)
      else {
        const opts = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]];
        opts.sort((a, c) => a[0] - c[0]);
        // out by the nearest side that isn't inside something else (a thin sill or awning in front of a wall sent her into the wall)
        const o = opts.find(([d, X, Z]) => { const x = p.x + X * (d + R), z = p.z + Z * (d + R); return !NB.some(c => c !== b && c.y1 > p.y + PH.STEP && c.y0 < p.y + PH.H && x > c.x0 - 0.05 && x < c.x1 + 0.05 && z > c.z0 - 0.05 && z < c.z1 + 0.05); }) || opts[0];
        nx = o[1]; nz = o[2]; pen = o[0] + R;
      }
      p.x += nx * pen; p.z += nz * pen;
      const vn = this.vel.x * nx + this.vel.z * nz;
      if (vn < 0) { this.vel.x -= nx * vn * 1.05; this.vel.z -= nz * vn * 1.05; if (vn < -9) this.hooks.bonk?.(); }
    }
    for (const rp of W.rampGrid.query(p.x - R, p.z - R, p.x + R, p.z + R, this._nr || (this._nr = []))) {
      if (p.x < rp.x0 - R || p.x > rp.x1 + R || p.z < rp.z0 - R || p.z > rp.z1 + R) continue;
      if (p.x >= rp.x0 && p.x <= rp.x1 && p.z >= rp.z0 && p.z <= rp.z1) continue;
      const cx = U.clamp(p.x, rp.x0, rp.x1), cz = U.clamp(p.z, rp.z0, rp.z1);
      const h = rampH(rp, cx, cz), bottom = rp.base == null ? h - 0.35 : rp.base;
      if (h <= p.y + PH.STEP || bottom >= p.y + PH.H) continue;
      let dx = p.x - cx, dz = p.z - cz; const d = Math.hypot(dx, dz); if (d >= R || d < 1e-6) continue;
      const nx = dx / d, nz = dz / d; p.x += nx * (R - d); p.z += nz * (R - d);
      const vn = this.vel.x * nx + this.vel.z * nz; if (vn < 0) { this.vel.x -= nx * vn; this.vel.z -= nz * vn; }
    }
  }
  ceiling() {
    if (this.vel.y <= 0) return;
    const p = this.pos;
    for (const b of this.W.near(p.x - 0.3, p.z - 0.3, p.x + 0.3, p.z + 0.3, this._nc || (this._nc = []))) {
      if (p.x < b.x0 - 0.2 || p.x > b.x1 + 0.2 || p.z < b.z0 - 0.2 || p.z > b.z1 + 0.2) continue;
      if (b.y0 > p.y + 0.6 && b.y0 < p.y + PH.H) { p.y = b.y0 - PH.H; this.vel.y = 0; }
    }
  }
  tryGrind(dt) {
    if (this.grindCD > 0) return false;
    const p = this.pos;
    let best = null, bd = 1e9, near = null, nd = 1e9;
    const segs = this.W.railGrid.query(p.x - 2.3, p.z - 2.3, p.x + 2.3, p.z + 2.3, this._ns || (this._ns = []));
    for (const s of segs) {
      if (s.r.off || s.r === this.lastRail && this.lastRailT < 0.45) continue;
      const t = U.clamp(_v1.subVectors(p, s.a).dot(s.dir), 0, s.len);
      _v2.copy(s.a).addScaledVector(s.dir, t);
      const dxz = Math.hypot(p.x - _v2.x, p.z - _v2.z), dy = p.y - _v2.y;
      // latch window: rail anywhere from knee height below the skates to just under them,
      // on the way up as well as on the way down
      if (dxz < 1.12 && dy > -0.8 && dy < 1.35 && dxz < bd) { bd = dxz; best = { r: s.r, s: s.s0 + t, seg: s }; }
      else if (dxz < 2.2 && dy > -0.2 && dy < 2.4 && this.vel.y < 4 && dxz < nd) { nd = dxz; near = _v3.copy(_v2); }
    }
    if (!best) {
      // gentle magnet: falling close beside a rail drifts you onto it
      if (near && dt) { const k = Math.min(1, 3.2 * dt); p.x += (near.x - p.x) * k; p.z += (near.z - p.z) * k; }
      return false;
    }
    const seg = best.seg, r = best.r;
    const along = this.vel.x * seg.dir.x + this.vel.z * seg.dir.z + this.vel.y * seg.dir.y * 0.3;
    let sd = Math.sign(along);
    if (Math.abs(along) < 1.5) sd = (Math.sin(this.yaw) * seg.dir.x + Math.cos(this.yaw) * seg.dir.z) >= 0 ? 1 : -1;
    sd = sd || 1;
    if (!r.loop && ((sd > 0 && best.s > r.len - 0.5) || (sd < 0 && best.s < 0.5))) return false;
    if (typeof Duck !== 'undefined') { Duck.room(this.W, r); if (Duck.walled(r, best.s) || Duck.walled(r, best.s + sd * 0.8)) return false; }      // (it runs inside a wall here)
    this.rail = r; this.railS = best.s; this.railSD = sd;
    this.gs = U.clamp(Math.abs(along) * 0.9 + 3, 9, 30);
    this.mode = 'grind'; this.grindT = 0; this.trick = null; this.spinX = this.spinZ = 0; this.jumpHold = false;
    this.hooks.grindStart?.(this.rail);
    return true;
  }
  // the line goes on: onto the next rail, or, where it divides, the one you lean towards (else the points as they lie: they change each time)
  railOn(C, d) {
    const r = this.rail, e = this.pos, tx = d.x * this.railSD, tz = d.z * this.railSD, hl = Math.hypot(tx, tz) || 1, rx = -tz / hl, rz = tx / hl, ctl = this.ctl;
    const lat = !ctl ? 0 : ctl.tank ? ctl.turn : ctl.im > 0.3 ? (ctl.dx * rx + ctl.dz * rz) / Math.max(ctl.im, 1e-3) : 0;
    const far = (p) => (p.x - e.x) ** 2 + (p.y - e.y) ** 2 + (p.z - e.z) ** 2, O = C.map(q => { const sd = far(q.pts[0]) <= far(q.pts[q.pts.length - 1]) ? 1 : -1, o = railPoint(q, sd > 0 ? Math.min(q.len, 7) : Math.max(0, q.len - 7)); return { q, sd, side: (o.x - e.x) * rx + (o.z - e.z) * rz }; }).sort((a, b) => a.side - b.side);
    let k = 0; if (O.length > 1) { if (Math.abs(lat) > 0.25) k = lat > 0 ? O.length - 1 : 0; else { r.points = ((r.points || 0) + 1) % O.length; k = r.points; } }
    this.rail = O[k].q; this.railSD = O[k].sd; this.railS = O[k].sd > 0 ? 0.02 : this.rail.len - 0.02; if (O.length > 1) this.hooks.railPoints?.(O[k].side);
  }
  leaveRail(jump, beatQ, ctl) {
    const r = this.rail, d = railDir(r, this.railS);
    const tx = d.x * this.railSD, tz = d.z * this.railSD;
    this.vel.copy(d).multiplyScalar(this.railSD * this.gs);
    if (jump) {
      this.vel.y = Math.max(this.vel.y, 0) + (beatQ !== 'miss' ? PH.BEATJUMP : PH.JUMP);
      this.jumpHold = true;
      // rail hop: lean sideways while jumping to transfer to a neighbouring rail
      const hl = Math.hypot(tx, tz) || 1, rx = -tz / hl, rz = tx / hl;
      let lat = 0;
      if (ctl) lat = ctl.tank ? ctl.turn : (ctl.im > 0.3 ? (ctl.dx * rx + ctl.dz * rz) / Math.max(ctl.im, 1e-3) : 0);
      if (Math.abs(lat) > 0.35) { const k = Math.sign(lat) * 6.6; this.vel.x += rx * k; this.vel.z += rz * k; this.vel.y = 6.8; this.jumpHold = false; this.hooks.railHop?.(); }
    } else this.vel.y = Math.max(this.vel.y, 0) + 2.5 + (r.endBoost || 0);
    this.lastRail = r; this.lastRailT = 0;
    this.mode = 'air'; this.airTime = 0; this.rail = null; this.grindCD = 0.06;
    this.hooks.grindEnd?.(jump ? beatQ : null);
  }
  doJump(tStamp) {
    this.hop = null;
    const q = Sound.judge(tStamp);
    // speaker pads
    const pad = this.onPad();
    if (pad) {
      if (q !== 'miss') {
        this.vel.set(pad.aim.x, pad.vy, pad.aim.z); this.padLand = true;
        this.hooks.padLaunch?.(pad, true, q);
      } else { this.vel.y = 13; this.hooks.padLaunch?.(pad, false, q); }
      this.mode = 'air'; this.airTime = 0; this.coyote = 0; this.grindCD = 0.4;
      return;
    }
    this.vel.y = q !== 'miss' ? PH.BEATJUMP : PH.JUMP;
    this.mode = 'air'; this.airTime = 0; this.coyote = 0; this.jumpHold = true;
    this.hooks.jump?.(q);
  }
  onPad() {
    if (this.mode !== 'ground' && this.coyote <= 0) return null;
    for (const pd of this.W.pads) {
      if (Math.hypot(this.pos.x - pd.pos.x, this.pos.z - pd.pos.z) < pd.r && Math.abs(this.pos.y - (pd.pos.y + 0.25)) < 0.5) return pd;
    }
    return null;
  }
  doTrick(tStamp) {
    const q = Sound.judge(tStamp);
    if (this.mode === 'ground') {
      const sp = this.speed;
      const add = q === 'perfect' ? 7 : q === 'good' ? 5 : 1.2;
      const h = sp > 0.5 ? Math.atan2(this.vel.x, this.vel.z) : this.yaw;
      const ns = Math.min(PH.MAXSP, sp + add);
      this.vel.x = Math.sin(h) * ns; this.vel.z = Math.cos(h) * ns;
      this.pushT = 1;
      this.hooks.push?.(q);
      return;
    }
    if (this.mode === 'grind') {
      if (this.tight) return;      // (folded up under something: no room for tricks)
      this.spinY += Math.PI; this.railSwitch = !this.railSwitch;
      if (q !== 'miss') this.gs = Math.min(28, this.gs + 2.5);
      this.hooks.trick?.(q, 'GRIND SWITCH', 'grind');
      return;
    }
    if (this.mode === 'glide') { this.W.glide.stunt(this); return; }
    // air
    this.trickQueue++;
    const tr = TRICKS_AIR[(this.trickQueue - 1) % TRICKS_AIR.length];
    if (q === 'miss') { this.spinY += Math.PI * 0.5; this.hooks.trick?.(q, 'FLAIL', 'air'); return; }
    if (tr.axis === 'y') this.spinY += Math.PI * 2 * tr.amt;
    else if (tr.axis === 'x') this.spinX += Math.PI * 2 * tr.amt;
    else this.spinZ += Math.PI * 2 * tr.amt;
    if (this.vel.y < 4) this.vel.y = Math.max(this.vel.y, 3.5);   // a little float on a good trick
    this.hooks.trick?.(q, tr.name, 'air');
  }

  update(dt, camYaw, now) {
    const W = this.W, p = this.pos, v = this.vel;
    this.grindCD -= dt; this.coyote -= dt; this.lastRailT = (this.lastRailT || 0) + dt; this.landT = Math.max(0, this.landT - dt * 3); this.pushT = Math.max(0, this.pushT - dt * 3);
    // input
    const ix = Input.move.x, iy = Input.move.y; const im = Math.hypot(ix, iy);
    // the stick's frame of reference is captured when the thumb lands (or re-centres),
    // so holding "right" keeps going right instead of spiralling as the camera swings round
    if (Input.stick.id !== null && (Input.frame === null || im < 0.2)) Input.frame = camYaw;
    const ref = Input.stick.id !== null && Input.frame !== null ? Input.frame : camYaw;
    const fx = Math.sin(ref), fz = Math.cos(ref);
    const rx = -fz, rz = fx;
    const dx = fx * iy + rx * ix, dz = fz * iy + rz * ix;   // stick right → screen right
    const ctl = Input.kbActive ? { tank: true, fwd: Input.kb.fwd, turn: Input.kb.turn } : { tank: false, dx, dz, im }; this.ctl = ctl;
    // queued buttons
    const jumps = Input.jumpQ.splice(0), tricks = Input.trickQ.splice(0);
    for (const t of jumps) {
      if (this.mode === 'grind') { if (this.tight) { this.later = 0.5; continue; } const q = Sound.judge(t); this.leaveRail(true, q, ctl); this.hooks.jump?.(q, true); }
      else if (this.mode === 'ground' || this.coyote > 0) { this.doJump(t); if (W.leap && W.leap(this, ctl.tank ? null : { x: ctl.dx, z: ctl.dz })) this.jumpHold = false; }
      else if (W.glide) { if (this.mode === 'glide') W.glide.fold(this); else W.glide.open(this); }
    }
    if (this.later > 0) { this.later -= dt; if (this.mode !== 'grind') this.later = 0; else if (!this.tight) { this.later = 0; this.leaveRail(true, 'good', ctl); this.hooks.jump?.('good', true); } }      // (a jump asked for where there was no room for it)
    for (const t of tricks) this.doTrick(t);

    if (this.mode === 'grind') this.updateGrind(dt);
    else if (this.mode === 'glide') W.glide.fly(this, dt, ctl);
    else {
      const sub = 2, h = dt / sub;
      for (let i = 0; i < sub; i++) this.step(h, ctl);
    }
    // safety net
    if (p.y < W.killY) this.hooks.fell?.();
    // remember safe ground
    if (this.mode === 'ground' && this.ground && !this.ground.tag && (this.ground.y1 !== undefined || this.ground.slope)) {
      this.safeT -= dt;
      if (this.safeT < 0) {
        this.safeT = 0.35;
        let ok = true; const tol = this.ground.slope ? 0.5 : 0.05;
        for (const [ox, oz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) { const g = W.groundAt(p.x + ox, p.z + oz, p.y + 0.3, 0); if (Math.abs(g.y - p.y) > tol) { ok = false; break; } }
        if (ok) { this.lastSafe.copy(p); this.lastSafeYaw = this.yaw; }
      }
    }
    // facing
    const sp = this.speed;
    if (this.mode !== 'grind') {
      if (sp > 0.6) { const target = Math.atan2(v.x, v.z); const old = this.yaw; this.yaw = U.angDamp(this.yaw, target, 14, dt); this.turn = U.damp(this.turn, U.clamp(U.wrapAng(target - old) / dt * 0.12, -1, 1), 8, dt); }
      else if (ctl.tank) this.yaw -= ctl.turn * 3.2 * dt;
      else if (im > 0.2) this.yaw = U.angDamp(this.yaw, Math.atan2(dx, dz), 10, dt);
    }
    this.updateRigSpin(dt);
    // particles: grind sparks, speed streaks
    if (this.mode === 'grind' && this.rail.voice === 'float') { /* water, not sparks: the game sprays it */ } else if (this.mode === 'grind') {
      for (let k = 0; k < 2; k++) this.fx.emit(_v1.set(p.x, p.y + 0.05, p.z), _v2.set((Math.random() - 0.5) * 3 - v.x * 0.1, 2 + Math.random() * 3, (Math.random() - 0.5) * 3 - v.z * 0.1), Math.random() < 0.5 ? '#ffd23f' : '#ff7a2f', 0.35, 14);
    } else if (this.mode === 'ground' && sp > 15 && Math.random() < 0.6) {
      this.fx.emit(_v1.set(p.x + (Math.random() - 0.5) * 0.6, p.y + 0.1, p.z + (Math.random() - 0.5) * 0.6), _v2.set(-v.x * 0.15, 0.6, -v.z * 0.15), '#ffffff', 0.3, 0);
    }
  }
  step(dt, ctl) {
    const W = this.W, p = this.pos, v = this.vel, F = this.ground && this.ground.ice ? PHYS_ICE : W.phys || PHYS_DEFAULT;
    const { dx = 0, dz = 0, im = 0 } = ctl;
    if (this.mode === 'ground') {
      let sp = Math.hypot(v.x, v.z);
      let head = sp > 0.3 ? Math.atan2(v.x, v.z) : this.yaw;
      const sl = groundSlope(this.ground, p.x, p.z, _gs);
      // climbing slows the push a little (worlds opt in with phys.climb)
      const up = F.climb ? Math.max(0, sl[0] * Math.sin(head) + sl[1] * Math.cos(head)) : 0;
      const run = PH.RUN * (1 - Math.min(0.45, up * F.climb));
      const aboard = this.ground && this.ground.vx !== undefined;      // (on a gondola's or a train's roof you brake to a stand: rolling on, you teetered at its edge)
      if (ctl.tank) {
        // skater steering: A/D carve, W pushes, S brakes
        const rate = U.lerp(3.4, 2.3, U.clamp(sp / 20, 0, 1));
        head -= ctl.turn * rate * dt;            // yaw decreases = turning right
        if (ctl.fwd > 0) { if (sp < run) sp = Math.min(run, sp + PH.ACC * dt); else sp = Math.max(run, sp - F.overDecay * dt); }
        else if (ctl.fwd < 0) sp = Math.max(0, sp - 20 * dt);
        else sp = Math.max(0, sp - (aboard ? 9 : sp > PH.RUN ? F.fastFriction : F.friction) * dt);
      } else if (im > 0.08) {
        const tgt = Math.atan2(dx, dz);
        const diff = U.wrapAng(tgt - head);
        if (Math.abs(diff) > 2.5 && sp > 4) sp = Math.max(0, sp - 26 * dt);       // hard brake
        else {
          const rate = U.lerp(9, 3.6, U.clamp(sp / 20, 0, 1));
          head += U.clamp(diff, -rate * dt, rate * dt);
          const tsp = run * Math.min(1, im);
          if (sp < tsp) sp = Math.min(tsp, sp + PH.ACC * dt * (0.4 + im * 0.6));
          else sp = Math.max(tsp, sp - F.overDecay * dt);       // boosts fade: keep pushing on the beat
        }
      } else sp = Math.max(0, sp - (aboard ? 9 : sp > PH.RUN ? F.fastFriction : F.friction) * dt);
      if (F.drag) sp = Math.max(0, sp - F.drag * sp * sp * dt);
      v.x = Math.sin(head) * sp; v.z = Math.cos(head) * sp;
      // slope pull on ramps and hills
      if (sl[0] || sl[1]) { const k = -PH.GRAV * F.slopeK * dt; v.x += k * sl[0]; v.z += k * sl[1]; }
      const oy = p.y;
      const ox = p.x, oz = p.z;
      p.x += v.x * dt; p.z += v.z * dt;
      this.pushWalls(); this.guardRails(); if (W.edgeWall) W.edgeWall(this, ox, oz); if (W.innerWall) W.innerWall(this, ox, oz);
      const g = W.groundAt(p.x, p.z, Math.max(p.y + PH.STEP, W.rise ? W.rise(p.x, p.z, ox, oz, p.y) : -1e9));
      if (g.y >= p.y - PH.SNAP && g.y > -1e8) {
        p.y = g.y; this.ground = g.hit;
        if (g.hit && g.hit.vx !== undefined) { p.x += g.hit.vx * dt; p.z += g.hit.vz * dt; }   // ride moving platforms
        // vertical speed only from slopes (launch off kickers, crests) or the moving lift
        if (g.hit && (g.hit.axis || g.hit.slope)) { const s2 = groundSlope(g.hit, p.x, p.z, _gs); v.y = s2[0] * v.x + s2[1] * v.z; }
        else if (g.hit && g.hit.tag === 'lift') v.y = U.clamp((p.y - oy) / dt, 0, 10) * 0.6;
        else v.y = 0;
      } else {
        this.mode = 'air'; this.coyote = 0.12; this.airTime = 0; this.ground = null;
        if (v.y < 0) v.y = 0;
      }
    } else { // air
      this.airTime += dt;
      if (this.jumpHold && (!Input.jumpHeld || this.airTime > PH.HOLD || v.y <= 0)) this.jumpHold = false;
      v.y = Math.max(-42, v.y - PH.GRAV * (this.jumpHold ? PH.HOLDG : 1) * dt);
      if (ctl.tank) {
        // gentle air steering: rotate the flight path
        const a = -ctl.turn * 1.9 * dt, c = Math.cos(a), s = Math.sin(a);
        const nx = v.x * c + v.z * s, nz = -v.x * s + v.z * c; v.x = nx; v.z = nz;
        // holding forward drifts you the way you face, as the stick does on a phone (bouncing in place on an
        // awning, the keyboard could never reach the next one)
        if (ctl.fwd > 0) { const before = Math.hypot(v.x, v.z), hd = before > 1 ? Math.atan2(v.x, v.z) : this.yaw; v.x += Math.sin(hd) * PH.AIRACC * dt; v.z += Math.cos(hd) * PH.AIRACC * dt; const after = Math.hypot(v.x, v.z), cap = Math.max(before, PH.RUN); if (after > cap) { v.x *= cap / after; v.z *= cap / after; } }
      } else if (im > 0.08) {
        const before = Math.hypot(v.x, v.z);
        v.x += dx * PH.AIRACC * dt * im; v.z += dz * PH.AIRACC * dt * im;
        const after = Math.hypot(v.x, v.z), cap = Math.max(before, PH.RUN);
        if (after > cap) { v.x *= cap / after; v.z *= cap / after; }
      }
      const oy = p.y;
      const ox = p.x, oz = p.z;
      // thrown from one shade to the next (up a wall of them): carried right onto it. Free flight ended under the next shade
      // more often than on it — its front edge or its underside stopped you — or a nudge of the stick missed it altogether
      const hop = this.hop; if (hop) { hop.t -= dt; if (hop.t > 0.02) { v.x = (hop.x - p.x) / hop.t; v.z = (hop.z - p.z) / hop.t; } else { v.x *= 0.3; v.z *= 0.3; this.hop = null; } }
      p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
      if (!hop || (v.y <= 0 && p.y > hop.y - 0.3)) { this.pushWalls(); this.ceiling(); } if (W.edgeWall) W.edgeWall(this, ox, oz); if (W.innerWall) W.innerWall(this, ox, oz);
      if (!hop && this.tryGrind(dt)) return;
      const hill = W.rise ? W.rise(p.x, p.z, ox, oz, oy) : -1e9;      // (a slope that climbs faster than you do)
      if (v.y <= 0 || hill > p.y) {
        const g = W.groundAt(p.x, p.z, Math.max(oy + 0.05, hill));
        if (g.y > -1e8 && p.y <= g.y) {
          p.y = g.y; this.ground = g.hit; this.hop = null;
          const impact = Math.max(0, -v.y); v.y = 0;
          if (impact > 14) { const k = U.clamp(1 - (impact - 14) / 40, 0.6, 1); v.x *= k; v.z *= k; }
          if (this.padLand) { v.x *= 0.25; v.z *= 0.25; this.padLand = false; }   // stick the landing after a launch
          this.mode = 'ground'; this.landT = U.clamp(impact / 25, 0.2, 1); this.jumpHold = false;
          this.hooks.land?.(impact, this.airTime, this.spinLeft());
          this.airTime = 0; this.trickQueue = 0;
        }
      }
    }
  }
  spinLeft() { const r = (a) => Math.abs(a - Math.round(a / (Math.PI * 2)) * Math.PI * 2); return r(this.spinX) + r(this.spinZ); }
  updateGrind(dt) {
    const r = this.rail; const p = this.pos;
    this.grindT += dt;
    const d = railDir(r, this.railS);
    const climb = d.y * this.railSD;
    this.gs += -PH.GRAV * climb * 0.6 * dt;
    if (climb < 0.06 && this.gs < 12) this.gs += (12 - this.gs) * 1.1 * dt;   // rails carry you: ease up to cruising speed
    this.gs = U.clamp(this.gs, Math.max(6, r.minSpeed || 0), 32);
    this.railS += this.railSD * this.gs * dt;
    if (r.loop) this.railS = ((this.railS % r.len) + r.len) % r.len;
    else if (this.railS <= 0 || this.railS >= r.len) { const C = this.railS <= 0 ? r.prev : r.next; this.railS = U.clamp(this.railS, 0, r.len); p.copy(railPoint(r, this.railS)); if (C && C.length) { this.railOn(C, d); return; } this.leaveRail(false); return; }
    if (r.room && Duck.walled(r, this.railS + this.railSD * 0.9)) { p.copy(railPoint(r, this.railS)); this.leaveRail(false); return; }      // (the line goes on into something solid: she gets off)
    p.copy(railPoint(r, this.railS)); if (r.room) p.y += Duck.lift(r, this.railS);
    // (a mine wagon on her own line: she hops into it)
    if (this.W.mine && this.W.mine.hop && this.W.mine.hop(this)) { this.leaveRail(false); this.vel.y = 6.4; this.mode = 'air'; this.lastRail = r; this.lastRailT = -0.6; this.grindCD = 1.2; return; }
    // moving hazards (trains, pendulums, steam) still hit you on a rail
    for (const b of this.W.dynBoxes || []) {
      if (!b.hazard) continue;
      if (p.x > b.x0 - PH.R && p.x < b.x1 + PH.R && p.z > b.z0 - PH.R && p.z < b.z1 + PH.R && p.y < b.y1 - 0.25 && p.y + PH.H > b.y0) { this.rail = null; this.mode = 'air'; this.hooks.hazard?.(b); return; }
    }
    const dd = railDir(r, this.railS);
    this.yaw = U.angDamp(this.yaw, Math.atan2(dd.x * this.railSD, dd.z * this.railSD), 18, dt);
    this.vel.copy(dd).multiplyScalar(this.railSD * this.gs);
    this.balance = Math.sin(this.grindT * 5.3) * 0.6 + Math.sin(this.grindT * 2.1) * 0.4;
    this.hooks.grinding?.(dt, this.gs);
  }
  updateRigSpin(dt) {
    // spins resolve toward the nearest full turn quickly once over
    const k = this.mode === 'air' ? 9 : 22;
    const rig = this.rig;
    // visible spin chases accumulated target
    this._vx = U.damp(this._vx || 0, this.spinX, k, dt);
    this._vy = U.damp(this._vy || 0, this.spinY, k, dt);
    this._vz = U.damp(this._vz || 0, this.spinZ, k, dt);
    if (this.mode !== 'air') {
      // on landing, normalise spins
      const n = (a) => Math.round(a / (Math.PI * 2)) * Math.PI * 2;
      if (this.mode === 'ground') { this.spinX = n(this.spinX); this.spinZ = n(this.spinZ); if (!this.railSwitch) this.spinY = n(this.spinY); }
    }
    if (this.mode === 'ground' && this.railSwitch) { this.railSwitch = false; this.spinY = Math.round(this.spinY / (Math.PI * 2)) * Math.PI * 2; }
    rig.spin.rotation.set(this._vx, this._vy, this._vz);
  }
  syncRig(dt, beatPhase) {
    const rig = this.rig;
    rig.root.position.copy(this.pos);
    rig.root.rotation.y = this.yaw;
    const st = { glide: this.mode === 'glide' ? Glide : null, mode: this.mode, speed: this.speed, vy: this.vel.y, landT: this.landT, push: this.pushT, turn: this.turn, balance: this.balance, beatPhase };
    if (this.mode === 'ground') rig.stride += dt * (this.speed / 3.6);
    let pose = rig.skateTarget(st, dt); if (typeof Duck !== 'undefined') { Duck.look(this, dt); pose = Duck.pose(pose, this, rig.spec ? rig.spec.scale || 1 : 1); } rig.update(dt, pose);
    // shadow
    const g = this.W.groundAt(this.pos.x, this.pos.z, this.pos.y + 0.2, 0);
    if (g.y > -1e8) {
      const hgt = this.pos.y - g.y;
      rig.shadow.visible = true; rig.shadow.position.set(this.pos.x, g.y + 0.03, this.pos.z);
      const s = U.clamp(1 - hgt / 12, 0.3, 1); rig.shadow.scale.setScalar(s); rig.shadow.material.opacity = 0.38 * s;
    } else rig.shadow.visible = false;
  }
}
const _v1 = V3(), _v2 = V3(), _v3 = V3();

// ---------- chase camera ----------
class CamRig {
  constructor(cam, world) { this.cam = cam; this.W = world; this.yaw = Math.PI; this.pitch = 0.33; this.dist = 7; this.target = V3(); this.ty = 0; this.shake = 0; this.fovKick = 0; }
  snap(player) { this.yaw = player.yaw; this.target.copy(player.pos); this.ty = player.pos.y; this.update(1 / 60, player, true); }
  update(dt, pl, instant = false) {
    const now = performance.now() / 1000;
    // manual control
    if (Input.camDX || Input.camDY) {
      this.yaw -= Input.camDX * 0.006; this.pitch = U.clamp(this.pitch + Input.camDY * 0.003, 0.05, 0.85);
      if (Input.frame !== null) Input.frame -= Input.camDX * 0.006;
      Input.camDX = 0; Input.camDY = 0;
    }
    const manual = now - Input.lastCamInput < 1.6;
    const sp = pl.speed;
    if (!manual && (sp > 2 || pl.mode === 'grind')) {
      const vh = Math.atan2(pl.vel.x, pl.vel.z);
      const k = pl.mode === 'grind' ? 3.2 : pl.mode === 'air' ? 0.9 : pl.mode === 'glide' ? 1.7 : (Input.kbActive ? 3 : 2.0) * U.clamp(sp / 10, 0.3, 1);
      this.yaw = U.angDamp(this.yaw, vh, k, dt);
    }
    if (!manual) this.pitch = U.damp(this.pitch, pl.mode === 'air' && pl.vel.y < -8 ? 0.48 : pl.mode === 'glide' ? 0.27 : 0.33, 1.5, dt);
    this.ty = instant ? pl.pos.y : U.damp(this.ty, pl.pos.y, pl.mode === 'air' ? 5 : 12, dt);
    const tgt = _c1.set(pl.pos.x, this.ty + 1.45, pl.pos.z);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    // indoors (tunnels, the underground station) the camera keeps close and low, to stay inside the room
    this.inK = U.damp(this.inK || 0, this.indoor ? 1 : 0, 4, dt);
    const dist = (this.dist + U.clamp(sp - 10, 0, 12) * 0.12) * (1 - 0.42 * this.inK);
    // your back to a wall: there is no room behind you, so the camera goes up and looks down over your shoulder
    // (it used to be pressed into the back of your head)
    this.stillT = sp > 1 ? 0 : (this.stillT || 0) + dt; const slim = this.stillT < 0.7;      // (standing still behind a post is another matter)
    const room = (pt) => { const cp = Math.cos(pt), o = _c5.copy(tgt), d = _c3.set(-fx * cp, Math.sin(pt), -fz * cp); let t0 = dist; for (const b of this.W.near(tgt.x - 7, tgt.z - 7, tgt.x + 7, tgt.z + 7, this._q2 || (this._q2 = []))) { if (b.nocam || b.hazard || (slim && thinPost(b))) continue; const t = rayBox(o, d, b, dist); if (t !== null && t < t0) t0 = t; } return t0; };
    const base = this.pitch * (1 - 0.45 * this.inK), r0 = room(base);
    if (r0 < 2.3) { if (!this.up) { const a = room(0.95), b = room(1.3); this.upP = a > 2.6 ? 0.95 : 1.3; this.up = Math.max(a, b) > r0 + 0.5; } } else if (r0 > 2.9) this.up = false;
    this.upK = instant ? +!!this.up : U.damp(this.upK || 0, this.up ? 1 : 0, this.up ? 7 : 2.5, dt);
    let pit = U.lerp(base, Math.max(base, this.upP || 1.1), this.upK);
    // with a steep hillside behind you the camera climbs until it sees over it (it sat inside the crag's rock)
    const hill = this.W.hillRay;
    if (hill) { let hp = base; const at = (a) => { const cp = Math.cos(a); return hill(tgt, _c3.set(-fx * cp, Math.sin(a), -fz * cp), dist); }; if (at(base) !== null) for (hp = Math.max(0.45, base + 0.1); hp < 1.35 && at(hp) !== null;) hp += 0.12; this.hillP = instant ? hp : U.damp(this.hillP ?? base, hp, hp > (this.hillP ?? base) ? 7 : 2.5, dt); pit = Math.max(pit, this.hillP); }
    // under a deck (a viaduct, a bridge): the camera ducks beneath it
    const decks = this.W.slabs && this.W.slabs.ray ? this.W.slabs : null;
    if (decks) { const cp = Math.cos(pit), d = _c3.set(-fx * cp, Math.sin(pit), -fz * cp), t = decks.ray(tgt, d, dist + 0.6), low = t !== null && decks.under ? Math.asin(U.clamp((d.y * t - 0.3) / dist, 0.02, 0.9)) : 1.5; this.lowP = instant || low > 1.4 && this.lowP > 1 ? low : U.damp(this.lowP ?? 1.5, low, low < 1.4 ? 10 : 2.5, dt); pit = Math.min(pit, this.lowP); }
    const want = _c2.set(tgt.x - fx * dist * Math.cos(pit), tgt.y + dist * Math.sin(pit), tgt.z - fz * dist * Math.cos(pit));
    // occlusion: pull the camera in front of walls
    const dir = _c3.subVectors(want, tgt); const len = dir.length(); dir.divideScalar(len);
    let tmin = len;
    // three sight-lines (the middle one and one half a metre to each side), so in a narrow lane the camera
    // can't end up grazing a side wall and see through it
    const sx = -dir.z, sz = dir.x, sl = Math.hypot(sx, sz) || 1;
    for (const b of this.W.near(Math.min(tgt.x, want.x) - 1, Math.min(tgt.z, want.z) - 1, Math.max(tgt.x, want.x) + 1, Math.max(tgt.z, want.z) + 1, this._q || (this._q = []))) {
      if (b.nocam || b.hazard || (slim && thinPost(b) && !inPost(b, want))) continue;
      for (const o of this.inK > 0.6 ? IN_RAYS : [0, -0.55, 0.55]) {      // (in a tunnel's curve the wider pair caught on the wall beside her, and the camera sat on her neck)
        const org = o ? _c5.set(tgt.x + sx / sl * o, tgt.y, tgt.z + sz / sl * o) : tgt;
        if (o && b.x0 < org.x && org.x < b.x1 && b.z0 < org.z && org.z < b.z1 && b.y0 < org.y && org.y < b.y1) continue;      // (that side is already inside a wall)
        const t = rayBox(org, dir, b, len); if (t !== null && t < tmin) tmin = t;
      }
    }
    const cbs = this.W.camGrid ? this.W.camGrid.query(Math.min(tgt.x, want.x) - 0.5, Math.min(tgt.z, want.z) - 0.5, Math.max(tgt.x, want.x) + 0.5, Math.max(tgt.z, want.z) + 0.5, this._cq || (this._cq = [])) : (this.W.camBoxes || []);
    for (const b of cbs) {
      const t = rayBox(tgt, dir, b, len); if (t !== null && t < tmin) tmin = t;
    }
    if (decks) { const t = decks.ray(tgt, dir, len); if (t !== null && t < tmin) tmin = t; }
    if (hill) { const t = hill(tgt, dir, len); if (t !== null && t < tmin) tmin = t; }
    const cave = this.W.caveRay; if (cave) { const t = cave(tgt, dir, len); if (t !== null && t < tmin) tmin = t; }
    if (tmin < len) want.copy(tgt).addScaledVector(dir, Math.max(0.6, tmin - 0.45));
    if (instant) this.cam.position.copy(want); else this.cam.position.lerp(want, 1 - Math.exp(-14 * dt));
    // the easing itself must not carry the camera through a wall: check the eased position too
    if (!instant) {
      const d2 = _c3.subVectors(this.cam.position, tgt), l2 = d2.length();
      if (l2 > 0.7) {
        d2.divideScalar(l2); let t2 = l2;
        for (const b of this.W.near(Math.min(tgt.x, this.cam.position.x) - 0.5, Math.min(tgt.z, this.cam.position.z) - 0.5, Math.max(tgt.x, this.cam.position.x) + 0.5, Math.max(tgt.z, this.cam.position.z) + 0.5, this._q)) {
          if (b.nocam || b.hazard || (slim && thinPost(b) && !inPost(b, this.cam.position))) continue;
          const t = rayBox(tgt, d2, b, l2); if (t !== null && t < t2) t2 = t;
        }
        if (decks) { const t = decks.ray(tgt, d2, l2); if (t !== null && t < t2) t2 = t; }
        if (hill) { const t = hill(tgt, d2, l2); if (t !== null && t < t2) t2 = t; }
        if (cave) { const t = cave(tgt, d2, l2); if (t !== null && t < t2) t2 = t; }
        if (t2 < l2) this.cam.position.copy(tgt).addScaledVector(d2, Math.max(0.6, t2 - 0.45));
      }
    }
    this.near = this.cam.position.distanceTo(tgt);      // (closer than an arm's length she isn't drawn: see the game's loop)
    this.shake = Math.max(0, this.shake - dt * 3);
    const sh = this.shake * 0.15;
    const look = _c4.set(tgt.x + fx * 1.6 + (Math.random() - 0.5) * sh, tgt.y + (Math.random() - 0.5) * sh, tgt.z + fz * 1.6);
    this.cam.lookAt(look);
    const baseFov = window.innerWidth < window.innerHeight ? 80 : 66;
    this.fovKick = U.damp(this.fovKick, 0, 6, dt);
    const fov = baseFov + U.clamp(sp - 8, 0, 16) * 0.45 + this.fovKick;
    if (Math.abs(this.cam.fov - fov) > 0.05) { this.cam.fov = U.damp(this.cam.fov, fov, 6, dt); this.cam.updateProjectionMatrix(); }
  }
}
const IN_RAYS = [0, -0.25, 0.25];
// a post or a lamp between you and the camera hides little: the camera stays where it is (it used to jump onto the back of your head
// at every pillar), unless it would stand in the post itself
const thinPost = (b) => b.x1 - b.x0 < 0.6 && b.z1 - b.z0 < 0.6;
const inPost = (b, p) => p.x > b.x0 - 0.3 && p.x < b.x1 + 0.3 && p.z > b.z0 - 0.3 && p.z < b.z1 + 0.3 && p.y > b.y0 - 0.3 && p.y < b.y1 + 0.3;
const _c1 = V3(), _c2 = V3(), _c3 = V3(), _c4 = V3(), _c5 = V3();
function rayBox(o, d, b, maxT) {
  let tmin = 0, tmax = maxT;
  for (const [oo, dd, lo, hi] of [[o.x, d.x, b.x0, b.x1], [o.y, d.y, b.y0, b.y1], [o.z, d.z, b.z0, b.z1]]) {
    if (Math.abs(dd) < 1e-8) { if (oo < lo || oo > hi) return null; continue; }
    let t1 = (lo - oo) / dd, t2 = (hi - oo) / dd; if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null;
  }
  return tmin > 0 ? tmin : null;
}
