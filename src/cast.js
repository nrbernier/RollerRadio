// ============================================================
//  CAST — Offbeat's people: extra detail on the leads, the new
//  characters, the citizens of Gleam City, portraits, speech bubbles.
//  (characters.js holds the rig itself and is shared with Downtone)
// ============================================================
// Named poses. (In characters.js they are all written into one and the same object, so whatever was asked for came
// out as the last one, the mid-air tuck. Here each gets its own.)
Rig.prototype.poseTarget = function (name) {
  const s = this.spec.scale || 1, b = this.blankPose(), as = (o) => Object.assign(b, o);
  switch (name) {
    case 'sit': return as({ hipY: 0.2 * s, lean: -0.06, fL: [0.15 * s, -0.5 * s, 0.46 * s], fR: [-0.15 * s, -0.54 * s, 0.4 * s], aL: [0.55, 0, 0.3, 0.1], aR: [0.55, 0, -0.3, 0.1] });
    case 'crouch': return as({ hipY: 0.62 * s, lean: 0.75, fL: [0.2 * s, 0, 0.24], fR: [-0.2 * s, 0, -0.2], aL: [-1.25, 0, 0.05, 0.25], aR: [-1.25, 0, -0.05, 0.25], head: [-0.35, 0, 0] });
    case 'lookup': return as({ lean: -0.12, head: [-0.42, 0, 0], aL: [0.08, 0, 0.18, 0.25], aR: [0.08, 0, -0.18, 0.25] });
    case 'point': return as({ lean: 0.04, head: [0, 0.05, 0], aR: [-1.5, 0.12, -0.12, 0.05], aL: [0.2, 0, 0.42, 1.5], twist: 0.18 });
    case 'shrug': return as({ aL: [-0.35, 0, 0.55, 1.55], aR: [-0.35, 0, -0.55, 1.55], head: [0.02, 0, 0.16] });
    case 'think': return as({ aR: [-0.75, 0, 0.18, 2.15], aL: [-0.55, 0, -0.12, 1.55], head: [0.1, -0.16, 0.08] });
    case 'nervous': return as({ hipY: 1.03 * s, lean: 0.1, aL: [-0.85, 0, -0.18, 1.9], aR: [-0.85, 0, 0.18, 1.9], head: [0.08, 0, 0], fL: [0.09 * s, 0, 0], fR: [-0.09 * s, 0, 0] });
    case 'armsCross': return as({ aL: [-0.8, 0, -0.42, 1.55], aR: [-0.9, 0, 0.42, 1.55], lean: -0.05, fL: [0.17 * s, 0, 0.05], fR: [-0.15 * s, 0, -0.04] });
    case 'hype': return as({ aL: [-2.75, 0, 0.28, 0.25], aR: [-2.5, 0, -0.42, 0.5], lean: -0.08, head: [-0.16, 0, 0], fL: [0.2 * s, 0, 0.06], fR: [-0.2 * s, 0, -0.06] });
    case 'wave': return as({ aR: [-2.55, 0, -0.42, 0.55], head: [0, 0, -0.08] });
    case 'ready': return as({ hipY: 0.92 * s, lean: 0.38, fL: [0.18 * s, 0, 0.26], fR: [-0.18 * s, 0, -0.24], aL: [0.55, 0, 0.28, 0.9], aR: [-0.7, 0, -0.2, 1.1], head: [-0.2, 0, 0] });
    case 'offer': return as({ aR: [-1.2, 0, -0.1, 0.4], aL: [-0.9, 0, 0.12, 0.7], lean: 0.06 });
    case 'lookdown': return as({ lean: 0.1, head: [0.42, 0, 0], aL: [0.0, 0, 0.12, 0.25], aR: [0.0, 0, -0.12, 0.25] });
    case 'dance': return as({ hipY: 1.0 * s, lean: 0.05, aL: [-2.3, 0, 0.5, 0.7], aR: [-0.5, 0, -0.75, 1.3], head: [0.05, 0, 0.18], fL: [0.2 * s, 0, 0.08], fR: [-0.2 * s, 0, -0.04] });
    case 'tuck': return as({ hipY: 0.98 * s, lean: 0.4, fL: [0.18 * s, 0.38 * s, 0.25], fR: [-0.18 * s, 0.32 * s, 0.05], aL: [-1.0, 0, 0.6, 0.6], aR: [-1.0, 0, -0.6, 0.6] });
    case 'carry': return as({ aL: [-0.75, 0, -0.2, 1.05], aR: [-0.75, 0, 0.2, 1.05] });
  }
  return b;
};
const _juno = makeJuno, _bolt = makeBolt, _lull = makeLull, _static = makeStatic;
const put = (parent, geo, col, pos, rot, t = 0.018, opts) => { const m = part(geo, col, t, opts); m.position.set(...pos); if (rot) m.rotation.set(...rot); parent.add(m); return m; };
const BX = (a, b, c) => new THREE.BoxGeometry(a, b, c), CY = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), SP = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b), CO = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);

// a toaster. It ticks at a hundred and twenty-two.
function makeToaster(s = 1) {
  const g = new THREE.Group();
  put(g, BX(0.4 * s, 0.25 * s, 0.24 * s), '#e8ecf4', [0, 0, 0], null, 0.016); put(g, BX(0.42 * s, 0.05 * s, 0.26 * s), '#ff7a2f', [0, -0.12 * s, 0], null, 0.012);
  for (const z of [-0.055, 0.055]) put(g, BX(0.3 * s, 0.02 * s, 0.045 * s), '#1a1230', [0, 0.125 * s, z * s], null, 0);
  g.lever = put(g, BX(0.05 * s, 0.03 * s, 0.09 * s), '#ff2e88', [0.225 * s, 0.05 * s, 0], null, 0.01); put(g, CY(0.035 * s, 0.035 * s, 0.02 * s), '#ffd23f', [0.08 * s, -0.02 * s, 0.125 * s], [Math.PI / 2, 0, 0], 0.008);
  put(g, CY(0.008 * s, 0.008 * s, 0.62 * s, 4), '#1a1230', [-0.15 * s, 0.42 * s, -0.05 * s], [0, 0, 0.18], 0); g.tip = put(g, SP(0.028 * s, 8, 6), '#ff2e88', [-0.205 * s, 0.73 * s, -0.05 * s], null, 0.006);
  return g;
}

makeJuno = () => {
  const r = _juno(), s = 1;
  // jacket front, pocket, the player on her hip with its cable, knee pads, a wristband, a hood
  put(r.torso, BX(0.05, 0.4, 0.03), '#fff6e8', [0, 0.32, 0.2], null, 0); put(r.torso, BX(0.12, 0.1, 0.03), '#d95f1c', [0.13, 0.2, 0.19], [0, 0.35, 0], 0.01); put(r.torso, BX(0.06, 0.05, 0.02), '#ffd23f', [-0.13, 0.42, 0.185], [0, -0.35, 0.2], 0.008);
  const hood = put(r.torso, new THREE.TorusGeometry(0.17, 0.075, 6, 14, Math.PI * 1.15), '#d95f1c', [0, 0.53, -0.09], [1.95, 0, Math.PI * 1.92], 0.018);
  put(r.hips, BX(0.15, 0.2, 0.08), '#ffd23f', [-0.2, 0.0, 0.04], [0, -1.2, 0.08], 0.014); put(r.hips, BX(0.02, 0.1, 0.05), '#ff2e88', [-0.245, 0.02, 0.055], [0, -0.3, 0.08], 0);
  put(r.hips, new THREE.TorusGeometry(0.2, 0.028, 5, 16), '#fff6e8', [0, 0.05, 0], [Math.PI / 2, 0, 0], 0.008);
  for (const L of [r.legL, r.legR]) put(L.shin, SP(0.105, 10, 6), '#19d3ff', [0, 0.0, 0.03], null, 0.014);
  put(r.armL.fore, CY(0.082, 0.082, 0.05), '#c6ff3d', [0, -0.2, 0], null, 0.01); return r;
};
makeBolt = () => {
  const r = _bolt(), s = 1.1; put(r.hips, new THREE.TorusGeometry(0.21 * s, 0.032 * s, 5, 16), '#8a5a3c', [0, 0.06, 0], [Math.PI / 2, 0, 0], 0.01);
  for (const [x, c, h] of [[-0.2, '#ffd23f', 0.16], [0.2, '#ff2e88', 0.12]]) put(r.hips, BX(0.08, h, 0.09), c, [x * s, -0.02, 0.08], null, 0.012);
  put(r.torso, BX(0.2 * s, 0.13 * s, 0.03), '#4a28b8', [0, 0.2 * s, 0.2 * s], null, 0.012); for (const x of [-0.05, 0.02]) put(r.torso, CY(0.012, 0.012, 0.12, 5), x < 0 ? '#ffd23f' : '#19d3ff', [x * s, 0.29 * s, 0.215 * s], null, 0);
  r.toaster = makeToaster(0.86); r.toaster.position.set(0.23, 0.1, 0.3); r.toaster.rotation.set(0.05, 0.12, -0.12); r.toaster.visible = false; r.torso.add(r.toaster);
  // while he holds it, one arm stays round it
  const up = r.update.bind(r); r.update = (dt, t, o) => { if (r.toaster.visible && t) t.aL = [-0.62, 0, -0.18, 1.35]; up(dt, t, o); }; return r;
};
makeLull = () => {
  const r = _lull(), s = 1.02; put(r.armR.fore, BX(0.11 * s, 0.15 * s, 0.03 * s), '#1a1230', [0, -0.2 * s, 0.075 * s], null, 0.01); for (let i = 0; i < 6; i++) put(r.armR.fore, BX(0.022, 0.022, 0.01), '#ffd27a', [(-0.03 + (i % 3) * 0.03) * s, (-0.16 - (i / 3 | 0) * 0.045) * s, 0.092 * s], null, 0);
  put(r.torso, CY(0.27 * s, 0.35 * s, 0.24 * s, 14), '#3d4068', [0, 0.02, 0], null, 0.02); return r;
};
makeStatic = () => _static();

const glasses = (head, R, col = PAL.ink) => { for (const sd of [-1, 1]) { const t = part(new THREE.TorusGeometry(R * 0.33, R * 0.05, 6, 16), col, 0); t.position.set(sd * R * 0.4, R * 0.1, R * 0.97); head.add(t); } const b = part(BX(R * 0.2, R * 0.06, R * 0.06), col, 0); b.position.set(0, R * 0.12, R * 1.02); head.add(b); };
// Juno's nana. The voice between the stations.
function makeNana() {
  const r = new Rig({ scale: 0.92, skates: false, blush: true, colors: { skin: '#a86a44', jacket: '#b48fd8', pants: '#6a5a8a', boot: '#ff8fab', bootCuff: '#fff6e8', wheels: '#14101f' }, sleeve: '#b48fd8', collar: '#fff6e8', stripe: '#d8c0ee', legs: '#c99a7a',
    hair(head, R, T) {
      const w = '#f4f1ff'; put(head, new THREE.SphereGeometry(R * 1.1, 16, 10, 0, 6.3, 0, Math.PI * 0.42), w, [0, R * 0.06, -R * 0.04], null, T); put(head, SP(R * 0.5), w, [0, R * 1.12, -R * 0.28], null, T); put(head, SP(R * 0.98, 12, 8), w, [0, R * 0.02, -R * 0.2], null, T);
      for (const sd of [-1, 1]) { put(head, SP(R * 0.3), w, [sd * R * 0.92, -R * 0.02, R * 0.05], null, 0.012); put(head, SP(R * 0.1), '#ffd23f', [sd * R * 0.98, -R * 0.45, R * 0.15], null, 0.006); } glasses(head, R, '#ff2e88');
    } });
  put(r.torso, CY(0.24, 0.36, 0.34, 14), '#6a5a8a', [0, -0.02, 0], null, 0.02); for (let i = 0; i < 4; i++) put(r.torso, SP(0.022, 6, 5), '#ffd23f', [0, 0.18 + i * 0.09, 0.2], null, 0); return r;
}
// Gary, from Communications: what was under the television
function makeGary() {
  const r = new Rig({ scale: 1.05, skates: false, colors: { skin: '#f0c4a0', jacket: '#5b2bd6', pants: '#2a1748', boot: '#ff2e88', bootCuff: '#14101f', wheels: '#14101f' }, sleeve: '#5b2bd6', gloves: '#ffd23f', collar: '#ffd23f', stripe: '#ff2e88',
    hair(head, R, T) { const h = '#9a7a5a'; put(head, new THREE.TorusGeometry(R * 0.98, R * 0.2, 6, 18, Math.PI * 1.16), h, [0, R * 0.12, -R * 0.08], [Math.PI / 2, 0, Math.PI * 0.92], 0.012); for (let i = 0; i < 3; i++) put(head, BX(R * 1.1, R * 0.05, R * 0.1), h, [0, R * 1.03 - i * i * 0.004, -R * 0.1 + i * R * 0.2], [0, 0.1, 0.03], 0);
      for (const sd of [-1, 1]) put(head, new THREE.CapsuleGeometry(R * 0.11, R * 0.3, 3, 8), h, [sd * R * 0.2, -R * 0.36, R * 0.98], [0.1, 0, sd * 1.25], 0.008); put(head, SP(R * 0.15), '#e8ac88', [0, -R * 0.12, R * 1.06], null, 0.008); } });
  put(r.torso, BX(0.1, 0.07, 0.02), '#fff', [0.12, 0.4, 0.22], [0, 0.3, 0], 0.008); return r;      // (a name badge)
}
// Kevin. Hums.
function makeKevin() {
  const r = new Rig({ scale: 1.08, skates: false, colors: { skin: '#e8b898', jacket: '#cfc4a8', pants: '#8a8478', boot: '#6a5a4a', bootCuff: '#6a5a4a', wheels: '#14101f' }, sleeve: '#cfc4a8', collar: '#e6dcc4', stripe: '#b8ac90',
    hair(head, R, T) { const h = '#6a4a34'; put(head, new THREE.SphereGeometry(R * 1.09, 16, 10, 0, 6.3, 0, Math.PI * 0.38), h, [0, R * 0.08, -R * 0.05], [-0.12, 0, 0.12], T); put(head, SP(R * 0.92, 12, 8), h, [0, R * 0.05, -R * 0.24], null, T); put(head, BX(R * 1.1, R * 0.2, R * 0.3), h, [R * 0.12, R * 0.74, R * 0.72], [0.4, 0, -0.18], 0.012); } });
  put(r.torso, CY(0.07, 0.07, 0.015, 14), '#8ff0c8', [0.13, 0.42, 0.215], [Math.PI / 2, 0, -0.3], 0.008); return r;
}
function makeOkafor() {
  const r = new Rig({ scale: 1.0, skates: false, blush: false, colors: { skin: '#7a4a30', jacket: '#19a8a0', pants: '#ffb02e', boot: '#c2415a', bootCuff: '#c2415a', wheels: '#14101f' }, sleeve: '#19a8a0', collar: '#ffb02e', stripe: '#ff5c8a', legs: '#7a4a30',
    hair(head, R, T) { put(head, new THREE.SphereGeometry(R * 1.12, 16, 10, 0, 6.3, 0, Math.PI * 0.46), '#ff5c8a', [0, R * 0.05, -R * 0.06], [-0.2, 0, 0], T); put(head, SP(R * 0.62), '#ff5c8a', [0, R * 0.95, -R * 0.45], null, T); put(head, new THREE.TorusGeometry(R * 1.02, R * 0.12, 6, 20), '#ffb02e', [0, R * 0.36, -R * 0.02], [1.32, 0, 0], 0.012); for (const sd of [-1, 1]) put(head, new THREE.TorusGeometry(R * 0.16, R * 0.05, 5, 12), '#ffd23f', [sd * R * 1.02, -R * 0.45, 0], null, 0); } });
  put(r.torso, CY(0.25, 0.46, 0.5, 14), '#ffb02e', [0, -0.1, 0], null, 0.02); for (let i = 0; i < 3; i++) put(r.torso, CY(0.3 + i * 0.06, 0.32 + i * 0.06, 0.035, 14), i % 2 ? '#ff5c8a' : '#19a8a0', [0, 0.02 - i * 0.13, 0], null, 0); return r;
}
// the Minister, in person, without the screen
function makeGlee() {
  const r = new Rig({ scale: 1.1, skates: false, blush: true, colors: { skin: '#ffc9a8', jacket: '#3b3f8a', pants: '#2b2f6b', boot: '#1a1230', bootCuff: '#1a1230', wheels: '#14101f' }, sleeve: '#3b3f8a', collar: '#ffffff',
    hair(head, R, T) { const h = '#2a2140'; put(head, new THREE.SphereGeometry(R * 1.1, 16, 10, 0, 6.3, 0, Math.PI * 0.4), h, [0, R * 0.08, -R * 0.05], [-0.15, 0, 0], T); put(head, SP(R * 0.94, 12, 8), h, [0, R * 0.04, -R * 0.22], null, T); put(head, SP(R * 0.5), h, [R * 0.3, R * 0.82, R * 0.5], null, T); head.children[head.children.length - 1].scale.set(1.5, 0.55, 0.9); } });
  for (const sd of [-1, 1]) put(r.torso, CO(0.06, 0.1, 4), '#ff2e88', [sd * 0.05, 0.5, 0.21], [0, 0, sd * Math.PI / 2], 0.01); for (let i = 0; i < 3; i++) put(r.torso, CY(0.026, 0.026, 0.012), ['#ffd23f', '#19d3ff', '#ffd23f'][i], [0.14 + (i % 2) * 0.03, 0.4 - i * 0.05, 0.2], [Math.PI / 2, 0, 0], 0.005); return r;
}

// ---------- portraits: the rigs' own heads, drawn once ----------
const Portrait = (() => {
  const P = {};
  function shoot(name, rig, bg) {
    const N = 192, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20), par = rig.root.parent, keep = { p: rig.root.position.clone(), r: rig.root.rotation.y, v: rig.root.visible };
    sc.fog = new THREE.Fog(0xffffff, 500, 900); sc.background = null; const h = new THREE.HemisphereLight(0xffffff, 0x8a7ab8, 0.6), l = new THREE.DirectionalLight(0xfff2dc, 0.55); l.position.set(2, 3, 4); sc.add(h, l, rig.root); rig.root.position.set(0, 0, 0); rig.root.rotation.y = -0.32; rig.root.visible = true;
    const y = 1.9 * (rig.spec.scale || 1); cam.position.set(0, y + 0.05, 2.75); cam.lookAt(0, y - 0.06, 0); const px = new Uint8Array(N * N * 4), R = G.renderer, calm = Look.X.lkCalm.value.w, pk = Look.X.lkPoolY.value.w; Look.X.lkCalm.value.w = 0; Look.X.lkPoolY.value.w = 0; const auto = R.shadowMap.enabled; R.shadowMap.enabled = false;
    P[name] = {}; for (const mood of ['neutral', 'talk', 'worried', 'grin']) { rig.setMood(mood); rig.blinkT = 5; for (let i = 0; i < 20; i++) rig.update(0.1, rig.poseTarget('stand')); rig.blinkT = 5; rig.update(0.001, rig.poseTarget('stand'));
      R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, px); const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), id = x.createImageData(N, N);
      for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) { const a = ((N - 1 - r) * N + q) * 4, b = (r * N + q) * 4, on = px[a] + px[a + 1] + px[a + 2] > 0; id.data[b] = px[a]; id.data[b + 1] = px[a + 1]; id.data[b + 2] = px[a + 2]; id.data[b + 3] = on ? 255 : 0; } x.putImageData(id, 0, 0); P[name][mood] = c; }
    P[name].bg = bg; R.setRenderTarget(null); R.shadowMap.enabled = auto; Look.X.lkCalm.value.w = calm; Look.X.lkPoolY.value.w = pk; rig.setMood('neutral'); rig.root.position.copy(keep.p); rig.root.rotation.y = keep.r; rig.root.visible = keep.v; if (par) par.add(rig.root); rt.dispose();
  }
  // draw someone into a small canvas; t moves the mouth
  function draw(x, w, h, who, t, talking) {
    if (who === 'DJ STATIC') return drawDJ(x, w, h, t, { talking, mini: true });
    const p = P[who]; x.fillStyle = p ? p.bg : '#2a1748'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.12)'; for (let i = -2; i < 8; i++) { x.beginPath(); x.moveTo(i * w / 5 + (t * 6) % (w / 5), 0); x.lineTo(i * w / 5 + w / 10 + (t * 6) % (w / 5), 0); x.lineTo(i * w / 5 - w / 10 + (t * 6) % (w / 5), h); x.lineTo(i * w / 5 - w / 5 + (t * 6) % (w / 5), h); x.fill(); }
    if (!p) return; const im = p[talking && Math.floor(t * 9) % 2 ? 'talk' : 'neutral'], S = Math.max(w, h) * 1.06; x.drawImage(im, (w - S) / 2, h - S + 2 + Math.sin(t * 3) * 1.5, S, S);
    for (let y = 0; y < h; y += 4) { x.fillStyle = 'rgba(20,10,40,.10)'; x.fillRect(0, y, w, 1.5); }
  }
  return { shoot, draw, has: (n) => n === 'DJ STATIC' || !!P[n] };
})();

// ---------- the citizens of Gleam City ----------
// Calm, they stand or walk in step, one step a second, with the same smile. Where the colour comes back they dance.
class Crowd {
  constructor(W, defs, talkers) {
    this.W = W; this.P = []; const r = U.rng(defs.length * 7 + 11);
    const TOPS = ['#e0637a', '#3f8fb0', '#e8b23c', '#4aa878', '#8a62c8', '#e07a3a', '#d8608f', '#5f7ad0', '#f0ead8'], LEGS = ['#3a3f6a', '#5a4a6a', '#6a5a4a', '#2f4a5a', '#7a4a5a'], SK = ['#f2c9a8', '#d9a07a', '#b9774c', '#8a5638', '#6a3f28', '#f0bf9a'], HR = ['#3a2a34', '#7a4a2a', '#c98a3a', '#e8e0f0', '#5a3a6a', '#1f1a2a', '#b04a3a'], pk = (a) => a[r() * a.length | 0];
    const add = (d) => { const L = d.look || {}; const p = { path: d.path || null, x: d.x ?? d.path[0][0], z: d.z ?? d.path[0][1], y: 0, yaw: d.yaw ?? r() * 6.3, s: 0, dir: 1, top: new THREE.Color(L.top || pk(TOPS)), legs: new THREE.Color(L.legs || pk(LEGS)), skin: new THREE.Color(L.skin || pk(SK)), hair: new THREE.Color(L.hair || pk(HR)), h: L.h || 0.94 + r() * 0.14, w: L.w || 0.92 + r() * 0.22, hat: L.hat ?? r() < 0.25, style: L.style ?? (r() * 4 | 0), ph: r() < 0.5 ? 0 : 1, wake: 0, on: false, chk: r(), off: V3(), hop: 0, talk: d.talk || null, fix: !!d.fix, umb: d.umb ?? (W.rainy && r() < 0.6) };
      p.y0 = d.y ?? 1.5; p.y = W.groundAt(p.x, p.z, p.y0 + 0.6, 0).y; if (p.y < -1e8) { console.warn('citizen without a floor', d.x, d.z); return; } if (p.path) { p.seg = 0; let L2 = 0; p.len = []; for (let i = 0; i < p.path.length - 1; i++) { const l = Math.hypot(p.path[i + 1][0] - p.path[i][0], p.path[i + 1][1] - p.path[i][1]); p.len.push(l); L2 += l; } p.L = L2; p.s = r() * L2; } this.P.push(p); };
    defs.forEach(add); (talkers || []).forEach(t => add(Object.assign({ talk: t }, t)));
    const n = this.P.length; this.M = {}; if (!n) return;
    const ink = (g, t = 0.022) => { const o = g.clone(), p = o.attributes.position, nn = o.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + nn.getX(i) * t, p.getY(i) + nn.getY(i) * t, p.getZ(i) + nn.getZ(i) * t); return o; };
    const cap = (rad, len, oy) => { const g = new THREE.CapsuleGeometry(rad, len, 2, 6); g.translate(0, oy, 0); return g; };
    const torso = new THREE.CylinderGeometry(0.17, 0.225, 0.62, 10); torso.translate(0, 1.13, 0); const sh = new THREE.SphereGeometry(0.18, 10, 4, 0, 6.3, 0, Math.PI / 2); sh.scale(1.12, 0.7, 0.95); sh.translate(0, 1.42, 0);
    const hair = new THREE.SphereGeometry(0.188, 10, 6, 0, 6.3, 0, Math.PI * 0.55); hair.rotateX(-0.42); hair.translate(0, 0.02, -0.005); const hat = new THREE.CylinderGeometry(0.15, 0.17, 0.12, 10); hat.translate(0, 0.17, 0);
    const geos = { torso, sh, head: new THREE.SphereGeometry(0.172, 10, 8), hair, hat, legL: cap(0.085, 0.6, -0.4), legR: cap(0.085, 0.6, -0.4), armL: cap(0.06, 0.42, -0.24), armR: cap(0.06, 0.42, -0.24), shoeL: BX(0.13, 0.09, 0.26).translate(0, -0.79, 0.05), shoeR: BX(0.13, 0.09, 0.26).translate(0, -0.79, 0.05) };
    if (W.rainy) { const u = new THREE.ConeGeometry(0.85, 0.34, 10, 1, true); u.translate(0, 2.32, 0); const st = new THREE.CylinderGeometry(0.016, 0.016, 1.15, 5); st.translate(0, 1.75, 0); const pos = [], nor = [], uv = []; for (const q of [u.toNonIndexed(), st.toNonIndexed()]) { pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); uv.push(...q.attributes.uv.array); } const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geos.umb = m; }
    const mat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: G.grad, side: W.rainy ? THREE.DoubleSide : THREE.FrontSide }); this.g = new THREE.Group();
    for (const k in geos) { const m = new THREE.InstancedMesh(geos[k], mat, n); m.frustumCulled = false; m.castShadow = !/shoe|hat|hair|sh$/.test(k); m.receiveShadow = true; this.g.add(m); this.M[k] = m; if (/shoe|sh$/.test(k)) continue; const o = new THREE.InstancedMesh(ink(geos[k]), G.outlineMat, n); o.instanceMatrix = m.instanceMatrix; o.frustumCulled = false; this.g.add(o); }
    const faces = Crowd.faces ||= [0, 1].map(a => canvasTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.strokeStyle = x.fillStyle = '#1a1230'; x.lineCap = 'round'; x.lineWidth = 7;
      if (a) { for (const cx of [38, 90]) { x.beginPath(); x.arc(cx, 54, 10, 1.1 * Math.PI, 1.9 * Math.PI); x.stroke(); } x.fillStyle = '#7a1f3d'; x.beginPath(); x.moveTo(40, 78); x.quadraticCurveTo(64, 116, 88, 78); x.closePath(); x.fill(); x.lineWidth = 5; x.stroke(); }
      else { for (const cx of [38, 90]) { x.beginPath(); x.moveTo(cx - 9, 54); x.lineTo(cx + 9, 54); x.stroke(); } x.fillStyle = '#8ff0c8'; x.lineWidth = 4; x.beginPath(); roundRect(x, 34, 70, 60, 28, 8); x.fill(); x.stroke(); x.lineWidth = 5; x.beginPath(); x.arc(64, 72, 17, 0.12 * Math.PI, 0.88 * Math.PI); x.stroke(); } }).tex);
    const fg = new THREE.SphereGeometry(0.18, 8, 6, Math.PI / 2 - 0.95, 1.9, Math.PI / 2 - 0.8, 1.6); this.F = faces.map(t => { const m = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), n); m.frustumCulled = false; m.renderOrder = 2; this.g.add(m); return m; });
    const set = (k, f) => { this.P.forEach((p, i) => this.M[k].setColorAt(i, f(p))); }; for (const k of ['torso', 'sh', 'armL', 'armR']) set(k, p => p.top); for (const k of ['legL', 'legR']) set(k, p => p.legs); set('head', p => p.skin); set('hair', p => p.hair); set('hat', p => p.top.clone().multiplyScalar(0.72)); if (this.M.umb) { const UC = ['#ff2e88', '#19d3ff', '#ffd23f', '#e9e4f5', '#8a62c8', '#ff7a2f'].map(c => new THREE.Color(c)); this.P.forEach((p, i) => this.M.umb.setColorAt(i, UC[i % 6])); } const shoe = new THREE.Color('#2a2140'); for (const k of ['shoeL', 'shoeR']) set(k, () => shoe);
    // a little mark over people who have something to say
    this.marks = []; const mt = Crowd.mark ||= canvasTex(96, 96, (x) => { x.clearRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.strokeStyle = '#1a1230'; x.lineWidth = 6; roundRect(x, 10, 14, 76, 48, 20); x.fill(); x.stroke(); x.beginPath(); x.moveTo(38, 60); x.lineTo(44, 82); x.lineTo(58, 60); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(36, 54, 26, 8); x.fillStyle = '#ff2e88'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(32 + i * 16, 38, 5, 0, 7); x.fill(); } }).tex;
    this.P.forEach((p, i) => { if (!p.talk) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: mt, transparent: true, depthWrite: false, fog: false })); this.g.add(m); this.marks.push([p, m]); p.said = 0; p.cd = 0; });
    W.group.add(this.g);
  }
  static at(x, y, z, yaw) { return new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), yaw), V3(1, 1, 1)); }
  update(dt, bi, pl) {
    if (!this.P.length) return; const T = Game.t, C = Crowd.tmp ||= { b: new THREE.Matrix4(), l: new THREE.Matrix4(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: V3(), s: V3(), z: new THREE.Matrix4().makeScale(0, 0, 0) };
    const set = (k, i, px, py, pz, rx, ry, rz) => { C.e.set(rx, ry, rz); C.q.setFromEuler(C.e); C.l.compose(C.p.set(px, py, pz), C.q, C.s.set(1, 1, 1)); this.M[k].setMatrixAt(i, C.m.multiplyMatrices(C.b, C.l)); return C.m; };
    const step = Math.sin(T * Math.PI), beat = bi.b * Math.PI, kick = Math.abs(Math.cos(beat));
    this.P.forEach((p, i) => {
      p.chk -= dt; if (p.chk < 0) { p.chk = 0.3 + Math.random() * 0.4; if (Look.isAwake(p)) { if (!p.on) { p.on = true; p.hop = 1; } } else p.on = false; }
      p.wake = U.damp(p.wake, p.on ? 1 : 0, 3, dt); p.hop = Math.max(0, p.hop - dt * 1.6);
      let walk = 0, yaw = p.yaw;
      if (p.path) { const sp = U.lerp(1.05, 1.9, p.wake); p.s += sp * dt * p.dir; if (p.s > p.L) { p.s = p.L; p.dir = -1; } if (p.s < 0) { p.s = 0; p.dir = 1; } let s = p.s, k = 0; while (k < p.len.length - 1 && s > p.len[k]) s -= p.len[k++]; const a = p.path[k], b = p.path[k + 1], t = s / p.len[k]; p.x = U.lerp(a[0], b[0], t); p.z = U.lerp(a[1], b[1], t); yaw = Math.atan2((b[0] - a[0]) * p.dir, (b[1] - a[1]) * p.dir); p.yaw = U.angDamp(p.yaw, yaw, 6, dt); yaw = p.yaw; walk = 1; if ((i + (T * 4 | 0)) % 8 === 0) p.y = this.W.groundAt(p.x, p.z, p.y + 0.9, 0).y; }
      // out of the way! (they step aside, and back)
      const dx = p.x + p.off.x - pl.pos.x, dz = p.z + p.off.z - pl.pos.z, d = Math.hypot(dx, dz), near = Math.abs(pl.pos.y - p.y) < 2 && Game.state === 'play'; if (near && d < 1.5) { const k = (1.5 - d) * 14 * dt / (d || 1); p.off.x += dx * k; p.off.z += dz * k; if (pl.speed > 5) p.hop = Math.max(p.hop, 0.7); } else p.off.multiplyScalar(Math.exp(-1.4 * dt));
      if (p.talk && near && d < 6) yaw = p.yaw = U.angDamp(p.yaw, Math.atan2(-dx, -dz), 5, dt);
      const w = p.wake, c = 1 - w, st = p.style, B = beat + p.ph * Math.PI, hop = Math.sin(p.hop * Math.PI) * 0.35;
      let y = p.y + hop, legL = 0, legR = 0, aL = 0.03, aR = 0.03, aLz = 0.1, aRz = -0.1, tz = 0, ty = 0, hx = 0.16 * c, hz = 0;
      if (walk) { const ph = w > 0.5 ? Math.sin(beat) : step, am = 0.32 + 0.28 * w; legL = ph * am; legR = -ph * am; aL = -ph * am * (0.4 + w); aR = ph * am * (0.4 + w); y += Math.abs(w > 0.5 ? Math.cos(beat) : Math.cos(T * Math.PI)) * (0.02 + 0.07 * w); }
      else if (c > 0.02) { ty = 0.03 * step * c; }
      if (w > 0.02 && !walk) { const s1 = Math.sin(B), s2 = Math.sin(B * 0.5);
        if (st === 0) { y += kick * 0.1 * w; aL = -2.5 * w + s1 * 0.35 * w; aR = -2.5 * w - s1 * 0.35 * w; aLz = 0.35; aRz = -0.35; hz = s1 * 0.12 * w; }
        else if (st === 1) { tz = s2 * 0.16 * w; ty = s1 * 0.4 * w; aL = s1 * 0.9 * w; aR = -s1 * 0.9 * w; aLz = 0.5 * w + 0.1; aRz = -0.5 * w - 0.1; legL = s1 * 0.25 * w; legR = -s1 * 0.25 * w; y += kick * 0.04 * w; }
        else if (st === 2) { ty = B * 0.5 * w; aLz = 1.35 * w; aRz = -1.35 * w; y += kick * 0.07 * w; hz = 0.1; }
        else { const k = Math.floor(bi.b * 1) % 2; aL = (k ? -1.5 : -0.2) * w; aR = (k ? -0.2 : -1.5) * w; ty = (k ? 0.35 : -0.35) * w; y += kick * 0.05 * w; hx = (k ? 0.12 : -0.12) * w; } }
      if (p.umb && this.M.umb) { aR = U.lerp(-1.35, aR, w); if (w > 0.5) aLz += 0.1; }
      if (p.hop > 0) { aL = U.lerp(aL, -2.7, p.hop); aR = U.lerp(aR, -2.7, p.hop); }
      C.e.set(0, yaw + ty * 0.4, tz); C.q.setFromEuler(C.e); C.b.compose(C.p.set(p.x + p.off.x, y, p.z + p.off.z), C.q, C.s.set(p.w * p.h, p.h, p.w * p.h));
      set('torso', i, 0, 0, 0, 0, ty * 0.6, 0); set('sh', i, 0, 0, 0, 0, ty * 0.6, 0);
      const H = set('head', i, 0, 1.68, 0.01, hx, ty * 0.5, hz).clone(); this.M.hair.setMatrixAt(i, H); this.M.hat.setMatrixAt(i, p.hat ? H : C.z); this.F[0].setMatrixAt(i, w < 0.5 ? H : C.z); this.F[1].setMatrixAt(i, w < 0.5 ? C.z : H);
      this.M.shoeL.setMatrixAt(i, set('legL', i, 0.095, 0.85, 0, -legL, 0, 0)); this.M.shoeR.setMatrixAt(i, set('legR', i, -0.095, 0.85, 0, -legR, 0, 0));
      set('armL', i, 0.225, 1.42, 0, aL, 0, aLz); set('armR', i, -0.225, 1.42, 0, aR, 0, aRz); if (this.M.umb) { if (p.umb && w < 0.98) { const k = 1 - w; C.l.compose(C.p.set(-0.2, 0.5 * w, 0.32), C.q.setFromEuler(C.e.set(0.1 + w * 1.2, 0, 0)), C.s.set(Math.max(0.12, k), 1, Math.max(0.12, k))); this.M.umb.setMatrixAt(i, C.m.multiplyMatrices(C.b, C.l)); } else this.M.umb.setMatrixAt(i, C.z); }
      p.top3 = y + (p.umb && w < 0.5 ? 2.5 : 2.05) * p.h;
    });
    for (const k in this.M) this.M[k].instanceMatrix.needsUpdate = true; for (const f of this.F) f.instanceMatrix.needsUpdate = true;
    for (const [p, m] of this.marks) { const d = Math.hypot(p.x - G.camera.position.x, p.z - G.camera.position.z); m.visible = Game.state === 'play' && d < 55 && !p.saying && p.cd <= 0; if (m.visible) { m.position.set(p.x + p.off.x, p.top3 + 0.3 + Math.sin(T * 2.4) * 0.05, p.z + p.off.z); m.quaternion.copy(G.camera.quaternion); m.scale.setScalar(U.clamp(d / 9, 1, 2.6)); }
      p.cd -= dt; if (Game.state === 'play' && p.cd <= 0 && !p.saying && Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 6 && Math.abs(pl.pos.y - p.y) < 2.6) Bubbles.say(p); }
  }
}

// ---------- speech bubbles, pinned to people ----------
const Bubbles = (() => {
  const live = []; let els = null; const _p = V3();
  function say(p) {
    if (!els) els = [...document.querySelectorAll('.bub')]; if (live.length >= els.length) return; const set = p.on ? p.talk.awake : p.talk.calm; if (p.wasOn !== p.on) { p.wasOn = p.on; p.said = 0; } const t = set[p.said++ % set.length], el = els.find(e => !live.some(l => l.el === e));
    el.querySelector('b').textContent = p.talk.name; el.querySelector('span').innerHTML = rich(t); el.className = 'bub show' + (p.on ? ' on' : ''); el.hidden = false; p.saying = true; live.push({ p, el, t: 0, dur: 2.6 + t.length * 0.052 }); Sound.sfx.blip(p.on ? 760 : 420); Game.met.add(Game.worldKey + p.talk.name);
  }
  function update(dt) { const w = innerWidth, h = innerHeight; for (let i = live.length - 1; i >= 0; i--) { const l = live[i], p = l.p; l.t += dt; const d = Math.hypot(p.x - Game.player.pos.x, p.z - Game.player.pos.z);
      if (l.t > l.dur || d > 26 || Game.state !== 'play') { l.el.className = 'bub'; l.el.hidden = true; p.saying = false; p.cd = 5; live.splice(i, 1); continue; }
      _p.set(p.x + p.off.x, p.top3 + 0.12, p.z + p.off.z).project(G.camera); const beh = _p.z > 1; let X = (_p.x * 0.5 + 0.5) * w, Y = (-_p.y * 0.5 + 0.5) * h; if (beh) { X = X > w / 2 ? 0 : w; Y = h * 0.35; }
      const bw = l.el.offsetWidth / 2 + 10; X = U.clamp(X, bw, w - bw); Y = U.clamp(Y, l.el.offsetHeight + 56, h - 170); l.el.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px) translate(-50%, -100%)`; } }
  function clear() { for (const l of live) { l.el.hidden = true; l.p.saying = false; } live.length = 0; }
  return { say, update, clear };
})();
// *word* is stressed
function rich(t, n = 1e9) { let out = '', em = false, k = 0; for (const ch of t) { if (ch === '*') { em = !em; out += em ? '<em>' : '</em>'; continue; } if (k++ >= n) break; out += ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch; } return out + (em ? '</em>' : ''); }
const plainLen = (t) => t.replace(/\*/g, '').length;
