// ============================================================
//  THE CRYSTAL CAVE, half way down the mine: a round cavern forty-eight metres across under an old shaft. Giant crystals as
//  thick as trees lie across it, a gallery climbs along its far side, and a lake lies in the middle. All of it lives: light
//  wanders through the crystals and wakes where you pass, the lake throws its ripples on the rock, water drips from the roof
//  into rings, and glow-worms run in waves over the ceiling.
//  (The rock's own light is painted in like the rest of the mine's: quarry.js.)
// ============================================================
const Cavern = (() => {
  const TAU = Math.PI * 2, R = 24, HT = 14.5, RL = 12.5, RS = 3.42, SHELF = 4.6, RI = 19.4, WY = -0.3;
  // the cave's section: how far out the rock is (of R) at what height
  const RINGS = [[1, 0], [1.02, 2.5], [1, 5.05], [0.975, 7.2], [0.89, 9.2], [0.75, 11], [0.55, 12.7], [0.33, 13.9], [RS / R, HT]];
  // colour goes round the cave: ice blue in the east, violet in the north, deep blue by the track, rose in the south
  const HUE = [[-Math.PI, 0.62, 0.82, 0.62], [-1.57, 0.745, 0.80, 0.66], [0, 0.525, 0.80, 0.62], [1.57, 0.90, 0.72, 0.68], [Math.PI, 0.62, 0.82, 0.62]];
  const zone = (a, k = 0) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; let i = 0; while (i < 3 && a > HUE[i + 1][0]) i++; const p = HUE[i], q = HUE[i + 1], t = (a - p[0]) / (q[0] - p[0]), A = new THREE.Color().setHSL(p[1], p[2], p[3]), B = new THREE.Color().setHSL(q[1], q[2], q[3]); return A.lerp(B, U.smooth(t)).offsetHSL(k * 0.035, 0, k * 0.05); };
  const hex = (c) => '#' + c.getHexString();
  // the gallery: how high at angle a (null: none there)
  const gal = (a) => a < -2.06 || a > 1.70 ? null : a < -1.02 ? SHELF * (a + 2.06) / 1.04 : a < 0.74 ? SHELF : SHELF * (1.70 - a) / 0.96;
  const roof = (f) => { for (let i = RINGS.length - 1; i > 2; i--) if (f <= RINGS[i - 1][0]) { const p = RINGS[i], q = RINGS[i - 1]; return U.lerp(p[1], q[1], U.clamp((f - p[0]) / (q[0] - p[0]), 0, 1)); } return 5; };
  let C, gems, big, lit;
  // ---- where everything stands, and the light it throws (before the rock is laid: it needs the light) ----
  function plan(c, lampAt, r) {
    C = c; gems = []; lit = []; const P = (a, d, y) => [C[0] + Math.cos(a) * d, C[1] + y, C[2] + Math.sin(a) * d], up = [0, 1, 0], jit = () => r() * 2 - 1;
    const g = (a, d, y, n, s, lamp = 14) => { const p = P(a, d, y), k = jit(); gems.push({ p, n, s, a, c: zone(a, k) }); if (lamp) lampAt(p[0] + n[0] * 1.6, p[1] + n[1] * 1.8 + 0.6, p[2] + n[2] * 1.6, hex(zone(a, k)), lamp); return p; };
    // out of the ground: along the shore, in the lake, on the gallery, against the wall by the track
    for (const [a, d, s] of [[-1.45, 17.8, 1.5], [-0.72, 17.6, 1.15], [-0.1, 17.9, 1.7], [0.55, 17.4, 1.05], [1.12, 17.8, 1.45], [2.62, 21.4, 1.5], [3.1, 21.8, 1.05], [-2.72, 21.3, 1.35], [2.25, 21.6, 0.9]]) g(a, d, 0, [-Math.cos(a) * 0.25, 0.97, -Math.sin(a) * 0.25], s);
    for (const [a, d, s] of [[-1.15, 8.8, 1.05], [0.35, 10.0, 1.25], [1.05, 7.6, 0.8]]) g(a, d, -0.9, up, s, 11);
    for (const [a, s] of [[-0.78, 0.9], [-0.3, 1.25], [0.28, 0.95], [0.62, 1.1]]) g(a, 23.2, SHELF, [-Math.cos(a) * 0.45, 0.89, -Math.sin(a) * 0.45], s, 12);
    // out of the walls, and down from the roof
    for (const [a, y, s] of [[-2.75, 8.2, 1.1], [3.05, 8.8, 1.4], [2.5, 8.0, 0.95], [-1.75, 9.0, 1.2], [1.35, 8.8, 1.2]]) { const f = y < 9 ? 0.975 : 0.95; g(a, R * f, y, [-Math.cos(a) * 0.86, -0.5, -Math.sin(a) * 0.86], s, 12); }
    for (const [a, f, s] of [[0.1, 0.62, 1.3], [-1.0, 0.55, 1.0], [1.9, 0.6, 1.25], [-2.35, 0.6, 1.1], [2.9, 0.5, 0.9]]) g(a, R * f, roof(f) + 0.7, [Math.cos(a) * 0.12, -0.99, Math.sin(a) * 0.12], s, 12);
    // the giants: from, to, how thick; the first two you can ride down from the gallery into the lake
    const V = (x, y, z) => [C[0] + x, C[1] + y, C[2] + z];
    big = [[V(20.2, 4.85, 2.2), V(0.2, -0.75, 5.2), 0.62, 1], [V(14.9, 4.85, -13.6), V(-0.4, -0.75, -4.6), 0.56, 1],
      [V(-22.2, 0.4, 7.0), V(-5.5, 12.8, -10.5), 0.85], [V(-19.5, 0.2, 13.0), V(-3.5, 13.2, 7.5), 0.6], [V(8.5, -0.4, -21.8), V(19.5, 10.0, -5.0), 0.95], [V(2.0, 0, -22.4), V(7.5, 13.0, -7.0), 0.6],
      [V(23.2, 4.4, 6.0), V(6.0, 13.0, 9.0), 0.72], [V(10.0, 0, 20.8), V(17.0, 10.6, 5.5), 0.8], [V(3.0, -0.3, 22.0), V(-1.5, 13.2, 8.8), 0.5]];
    for (const q of big) if (!q[3] && q[1][1] > C[1] + 6) { const [a, b] = q, l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); q[1] = [0, 1, 2].map(k => b[k] + (b[k] - a[k]) / l * 3.2); }      // (on into the roof)
    for (const [a, b] of big) for (const t of [0.25, 0.75]) { const p = [0, 1, 2].map(k => U.lerp(a[k], b[k], t)); lampAt(p[0], p[1], p[2], '#9fb8e8', 8); }
    lampAt(C[0], C[1] + 9.5, C[2], '#dfe9fa', 18); lampAt(C[0], C[1] + 0.6, C[2], '#58c8e8', 15);
  }
  // ---- the rock: gallery, floor, dripstone ----
  function rock(o) {
    const { tri, facing, S, W, K, H, jit } = o, [cx, cy, cz] = C, P = (a, d, y) => [cx + Math.cos(a) * d, cy + y, cz + Math.sin(a) * d], up = [cx, cy + 12, cz], N = 64, ST = ['#8a88a2', '#7c7a94', '#9290aa', '#74728c'], bd = 0.62;
    for (let i = 0; i < N; i++) { const a = -Math.PI + i / N * TAU, b = a + TAU / N, m = (a + b) / 2, c = (k) => ST[Math.floor((jit(i * 3 + k, k * 7) + 1) * 1.999) % 4], e = (q, j) => 1 + jit(Math.round(((q + Math.PI + TAU) % TAU) / TAU * N) % N, j) * 0.035, sh = (q) => RL * e(q, 40);
      facing(P(a, sh(a), 0), P(b, sh(b), 0), P(b, 16, 0), P(a, 16, 0), up, c(1)); facing(P(a, 16, 0), P(b, 16, 0), P(b, R + 0.3, 0), P(a, R + 0.3, 0), up, c(2)); facing(P(a, sh(a), 0), P(b, sh(b), 0), P(b, RL - 2, -bd), P(a, RL - 2, -bd), up, '#6a7a98');
      for (const [f0, f1] of [[0, 5], [5, RL - 2]]) facing(P(a, f0, -bd), P(b, f0, -bd), P(b, f1, -bd), P(a, f1, -bd), up, i % 2 ? '#38708e' : '#437c9a');
      S.add(...P(a - 0.02, (RL + R) / 2, 0), ...P(b + 0.02, (RL + R) / 2, 0), (R - RL) / 2 + 0.2); S.add(...P(m, RL - 2, -bd), ...P(m, RL + 0.05, 0), 0.75); }
    for (const [w, k] of [[0.78, 0], [0.62, 1]]) S.add(cx - (k ? 0 : RL - 1.6), cy - bd, cz - (k ? RL - 1.6 : 0), cx + (k ? 0 : RL - 1.6), cy - bd, cz + (k ? RL - 1.6 : 0), RL * w); W.waters.push({ x0: cx - RL + 0.6, z0: cz - RL + 0.6, x1: cx + RL - 0.6, z1: cz + RL - 0.6, y: cy + WY, cave: true });
    // the gallery along the far wall: up at one end, level, down at the other
    const G = 88, A0 = -2.06, A1 = 1.70, lip = [];
    for (let i = 0; i < G; i++) { const a = U.lerp(A0, A1, i / G), b = U.lerp(A0, A1, (i + 1) / G), ya = Math.max(0.02, gal(a) ?? 0), yb = Math.max(0.02, gal(b) ?? 0), ia = RI + jit(i, 51) * 0.16, ib = RI + jit(i + 1, 51) * 0.16, c = (k) => ST[Math.floor((jit(i + k, k * 5) + 1) * 1.999) % 4], mid = P((a + b) / 2, 10, 2), W2 = (q, y) => R * (y > 5 ? 1 : 1.02) + 0.5;
      facing(P(a, ia, ya), P(b, ib, yb), P(b, W2(b, yb), yb), P(a, W2(a, ya), ya), up, i % 3 ? '#a09cb4' : '#938fa8');
      const u = (q, k, y) => RI + 0.35 + (jit(q >> 1, 60 + k) + jit((q + 1) >> 1, 60 + k)) * 0.16 + (k === 1 ? 0.25 : 0); if (Math.max(ya, yb) > 0.1) { const la = Math.max(0, ya - 0.45), lb = Math.max(0, yb - 0.45); facing(P(a, ia, ya), P(b, ib, yb), P(b, ib + 0.05, lb), P(a, ia + 0.05, la), mid, '#b4b0c6'); facing(P(a, ia + 0.05, la), P(b, ib + 0.05, lb), P(b, u(i + 1, 1), lb * 0.5), P(a, u(i, 1), la * 0.5), mid, c(3)); facing(P(a, u(i, 1), la * 0.5), P(b, u(i + 1, 1), lb * 0.5), P(b, u(i + 1, 2) - 0.5, -0.05), P(a, u(i, 2) - 0.5, -0.05), mid, c(4)); }
      S.add(...P(a - 0.01, (RI + R) / 2, ya), ...P(b + 0.01, (RI + R) / 2, yb), (R - RI) / 2 + 0.05); if (Math.min(ya, yb) > 0.9) { const w = P((a + b) / 2, RI + 0.75, 0); W.boxes.push({ x0: w[0] - 0.5, y0: cy - 1, z0: w[2] - 0.5, x1: w[0] + 0.5, y1: cy + Math.min(ya, yb) - 0.12, z1: w[2] + 0.5, tag: 'rock' }); }
      if (ya > 0.25) lip.push(P(a, RI + 0.1, ya + 0.05)); }
    K.rail(lip, { hidden: true, round: 0, voice: 'stone' }); H.line(lip.filter((_, i) => i % 8 === 0).map(p => [p[0], p[2]]), 0);
    // dripstone: hanging from the roof, standing under the walls, two grown together
    const cone = (p, q, w, col) => { const n = 7, a0 = p[0] * 3; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, b = a0 + (i + 1) / n * TAU, m = 0.42, k = (t, f, s) => [U.lerp(p[0], q[0], f) + Math.cos(t) * w * s, U.lerp(p[1], q[1], f), U.lerp(p[2], q[2], f) + Math.sin(t) * w * s], eye = [p[0] + Math.cos((a + b) / 2) * 9, (p[1] + q[1]) / 2, p[2] + Math.sin((a + b) / 2) * 9]; facing(k(a, 0, 1.25), k(b, 0, 1.25), k(b, m, 0.46), k(a, m, 0.46), eye, col); facing(k(a, m, 0.46), k(b, m, 0.46), q, q, eye, col); } };
    for (let i = 0; i < 46; i++) { const a = jit(i, 71) * Math.PI, f = 0.24 + 0.66 * (jit(i, 72) * 0.5 + 0.5), l = 0.7 + (jit(i, 73) + 1) * (f > 0.6 ? 1.15 : 0.8), p = P(a, R * f, roof(f) + 0.9); cone(p, [p[0], p[1] - l - 0.6, p[2]], 0.16 + l * 0.13, ST[i % 4]); }
    for (const [a, d, h, w] of [[2.88, 22.4, 2.2, 0.8], [-2.95, 22.6, 1.5, 0.6], [2.42, 22.7, 1.7, 0.6], [0.2, 18.6, 1.6, 0.5], [-1.1, 18.5, 1.9, 0.6], [0.85, 18.7, 1.3, 0.5]]) { const p = P(a, d, -0.1); cone(p, [p[0], p[1] + h, p[2]], w, ST[1]); W.boxes.push({ x0: p[0] - w * 0.7, y0: p[1], z0: p[2] - w * 0.7, x1: p[0] + w * 0.7, y1: p[1] + h * 0.8, z1: p[2] + w * 0.7, tag: 'rock' }); }
    void tri;
  }

  const NOISE = `float h1(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float web(vec2 p, float t){ p += vec2(vn(p*.6+t*.21),vn(p*.6+9.-t*.17))*1.3; float a = abs(vn(p+t*.19)-vn(p*1.13+vec2(5.,3.)-t*.16)); return smoothstep(.13,.0,a); }`;
  // how far a drop has come: x from the roof (1: it lands), y the rings after it
  const DROP = `vec2 drop(float s, float t){ float T = 3.2+s*2.6, k = fract(t/T+s*7.3)*T; return vec2(k/1.35, k-1.35); }`;
  // the rock of this one cave (batch.js asks for it): the painted light, the lake's ripples on it, specks of mica
  const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };      // (light only: the alpha there is the ink's)
  function rockMat() {
    return new THREE.ShaderMaterial({ vertexColors: true, uniforms: { uT: Paint.X.uT, uC: { value: new THREE.Vector3(-374, 56, -590) }, uCam: Paint.X.uCam },
      vertexShader: 'varying vec3 vC, vW, vN; void main(){ vC = color; vN = normal; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vC, vW, vN; uniform float uT; uniform vec3 uC;\n${NOISE}
void main(){ vec3 q = vW-uC, n = normalize(vN); float r = length(q.xz), y = max(0., q.y+.3), a = atan(q.z,q.x); vec3 c = vC;
 c *= .93+.10*sin(uT*.55+a*2.)+.05*sin(uT*.83-a*3.+q.y*.4);                                   // (the light in the crystals comes and goes)
 float bed = step(q.y,-.35), m = bed > .5 ? .55 : (1.-smoothstep(1.,14.,y))*(n.y > .7 ? .10 : .42)*(1.-smoothstep(.0,.5,-n.y)*.25);
 vec2 p = bed > .5 ? q.xz*.75 : q.xz*(.62-.018*y)+vec2(y*.42,-y*.31); c += vec3(.30,.85,.95)*web(p,uT)*m*(.35+c*1.3);
 vec2 g = floor(vec2(dot(vW,vec3(.71,.13,.69)),dot(vW,vec3(-.35,.9,.27)))*5.); float s = h1(g); vec3 v = normalize(cameraPosition-vW); if (s > .982 && bed < .5) { float w = pow(.5+.5*sin(s*900.+dot(v,vec3(31.,17.,23.))+uT*.7),14.); vec2 f = fract(vec2(dot(vW,vec3(.71,.13,.69)),dot(vW,vec3(-.35,.9,.27)))*5.)-.5; c += vec3(.75,.85,1.)*w*smoothstep(.24,.06,length(f)); }
 gl_FragColor = vec4(c, .36+dot(n,vec3(.13,.09,.20))); }` });
  }

  // ---- what moves ----
  function living(W, extra) {
    const X = Paint.X, [cx, cy, cz] = C, group = new THREE.Group(), uP = { value: new THREE.Vector4(0, -999, 0, 0) }, uK = { value: 1 }, pos = [], nor = [], col = [], dat = [], V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
    // one crystal: six sides, a slanted point; dat: how far up it, its own number, how bright
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), ax = new THREE.Vector3(), n = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3(); let no = 0;
    const one = (a, b, w, c, gl = 1, both = false, flat = 1) => {
      a = V(a); b = V(b); ax.copy(b).sub(a); const L = ax.length(); ax.normalize(); e1.set(0.31, 0.2, 0.93).cross(ax).normalize(); e2.copy(ax).cross(e1); if (both) { e1.set(-ax.z, 0, ax.x).normalize(); e2.copy(e1).cross(ax); if (e2.y < 0) e2.negate(); }
      const ph = (no++ * 0.6180) % 1, ring = (t, s) => { const o = a.clone().addScaledVector(ax, t * L), q = []; for (let i = 0; i < 6; i++) { const k = i / 6 * TAU + (both ? 0 : ph * 3), f = 1 + 0.16 * Math.sin(i * 2.4 + ph * 20); q.push(o.clone().addScaledVector(e1, Math.cos(k) * w * s * f).addScaledVector(e2, Math.sin(k) * w * s * (both ? flat : f))); } return q; };
      const tip = a.clone().addScaledVector(ax, L).addScaledVector(e1, w * 0.3), t1 = Math.max(0.55, 1 - w * 1.5 / L), R0 = ring(0, 1), R1 = ring(t1, 0.93), M = [], cc = a.clone().addScaledVector(ax, L / 2);
      const T = (p, q, r, u, v, x) => { n.copy(ab.copy(q).sub(p)).cross(ac.copy(r).sub(p)).normalize(); const o = p.clone().add(q).add(r).divideScalar(3), h = cc.clone().addScaledVector(ax, o.clone().sub(cc).dot(ax)); if (n.dot(o.sub(h)) < 0) { n.negate();[q, r, v, x] = [r, q, x, v]; } for (const [z, k] of [[p, u], [q, v], [r, x]]) { pos.push(z.x, z.y, z.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); dat.push(k, ph, gl); } }; void M;
      for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; T(R0[i], R0[j], R1[j], 0, 0, t1); T(R0[i], R1[j], R1[i], 0, t1, t1); T(R1[i], R1[j], tip, t1, t1, 1); }
    };
    // a bunch of them, spread about the way it grows
    const rnd = U.rng(4711), bunch = (p, d, s, c, gl = 1, k = 9) => { const D = V(d).normalize(), u = new THREE.Vector3(0.3, 0.1, 0.9).cross(D).normalize(), v = u.clone().cross(D); for (let i = 0; i < k; i++) { const a = i * 2.4 + s * 5, sp = i ? 0.16 + 0.60 * Math.sqrt(i / k) : 0.04, l = (i ? 1.0 + 2.1 * Math.pow(rnd(), 1.4) * (1.2 - sp) : 3.5) * s, w = (i ? 0.12 + 0.13 * rnd() : 0.36) * s * (0.8 + 0.2 * l / s), q = D.clone().addScaledVector(u, Math.cos(a) * sp).addScaledVector(v, Math.sin(a) * sp).normalize(), b = V(p).addScaledVector(u, Math.cos(a) * sp * 0.9 * s).addScaledVector(v, Math.sin(a) * sp * 0.9 * s).addScaledVector(D, -0.35 * s); one(b.toArray(), b.clone().addScaledVector(q, l + 0.35 * s).toArray(), w, c.clone().offsetHSL((rnd() - 0.5) * 0.05, 0, (rnd() - 0.5) * 0.14), gl); } };
    for (const g of gems) bunch(g.p, g.n, g.s, g.c);
    for (const [a, b, w, ride] of big) { const an = Math.atan2((a[2] + b[2]) / 2 - cz, (a[0] + b[0]) / 2 - cx); const c = zone(an).lerp(new THREE.Color('#dce8ff'), 0.34); one(a, b, w, c, 0.7, true, ride ? 0.8 : 0.95);
      const d = V(b).sub(V(a)).normalize(), s = new THREE.Vector3(-d.z, 0, d.x).normalize(), v = s.clone().cross(d); for (const [x, y, t0, t1, k] of [[0.95, -0.35, 0.02, 0.62, 0.55], [-0.9, -0.5, 0.0, 0.42, 0.62], [0.25, -1.0, 0.1, 0.78, 0.42]]) { const q = (t) => V(a).lerp(V(b), t).addScaledVector(s, x * w).addScaledVector(v, y * w).toArray(); one(q(t0), q(t1), w * k, c.clone().offsetHSL(x * 0.02, 0.05, y * 0.06), 0.8, true, 0.95); } }
    // studs of crystal all over the walls, close together in veins
    for (let i = 0; i < 230; i++) { const a = rnd() * TAU - Math.PI, y = 1 + rnd() * 9.5, vein = Math.sin(a * 5 + y * 0.8) + Math.sin(a * 11 - y * 0.5) * 0.6; if (vein < 0.35 || Math.abs(a + 2.3) < 0.25 && y < 6 || Math.abs(a - 1.92) < 0.25 && y < 6) continue; let j = 0; while (RINGS[j + 1][1] < y) j++; const f = U.lerp(RINGS[j][0], RINGS[j + 1][0], (y - RINGS[j][1]) / (RINGS[j + 1][1] - RINGS[j][1])) * 1.012, p = [cx + Math.cos(a) * R * f, cy + y, cz + Math.sin(a) * R * f], d = [-Math.cos(a) + (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.9 - (y > 8 ? 0.6 : 0), -Math.sin(a) + (rnd() - 0.5) * 0.9], l = 0.75 + rnd() * 0.7; one(p, [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l], 0.08 + rnd() * 0.08, zone(a, rnd() * 2 - 1), 0.8); }
    for (const [p, s, a] of extra) bunch(p, [0, 1, 0], s, zone(a), 0.9, 6);      // (the small ones along the ways to it and from it)
    const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col], ['aK', dat]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
    const gem = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexColors: true, uniforms: { uT: X.uT, uP, uK }, vertexShader: 'attribute vec3 aK; varying vec3 vC, vW, vN, vK; void main(){ vC = color; vN = normal; vK = aK; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vC, vW, vN, vK; uniform float uT, uK; uniform vec4 uP;\n${NOISE}
void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition-vW), r = refract(-v,n,.72); float nv = max(0.,dot(n,v)), f = pow(clamp(1.-nv,0.,1.),3.);
 float face = .52+.30*n.y+.22*dot(n,normalize(vec3(.5,.1,-.8)));
 vec3 s = abs(n.y) > .75 ? vec3(1.,0.,0.) : normalize(vec3(n.z,0.,-n.x)); vec3 in1 = vW+r*.28, in2 = vW+r*.7;                  // veils and cracks inside: they shift as you move
 float veil = vn(vec2(dot(in1,s)*5.,in1.y*1.3+vK.y*40.))*.6+vn(vec2(dot(in2,s)*9.,in2.y*2.1+vK.y*70.))*.4, crack = smoothstep(.47,.5,veil)*smoothstep(.56,.51,veil);
 float root = pow(clamp(1.-vK.x,0.,1.),2.2), t = fract(uT*.085+vK.y), run = exp(-pow((vK.x*1.05-t*1.5+.2)*5.5,2.)), beat = .5+.5*sin(uT*(.6+vK.y*.5)+vK.y*44.);
 vec3 d = vW-uP.xyz; float you = exp(-dot(d,d)/20.)*uP.w;                                                                      // they wake where you pass
 float k = .34+.62*face*(.75+.5*veil)+root*(.30+.22*beat)+run*.62+crack*.35+you*(1.0+.5*sin(uT*9.+vK.y*30.)*.4);
 vec3 c = vC*k*mix(.85,1.,vK.z)+mix(vC,vec3(1.),.65)*(f*.42+you*.25*(1.-vK.x*.4)); vec2 q = floor(vec2(dot(vW,s)*6.,vW.y*6.)); float g = h1(q+floor(vK.y*99.)); c += vec3(1.)*step(.93,g)*pow(.5+.5*sin(g*700.+uT*1.6+dot(v,vec3(23.,9.,17.))),26.)*.9*smoothstep(.35,.1,length(fract(vec2(dot(vW,s)*6.,vW.y*6.))-.5));
 gl_FragColor = vec4(c*uK, .36+dot(n,vec3(.13,.09,.20))+.04); }` })); group.add(gem);
    // ---- the lake: what stands round it is mirrored (each bunch as a column of its colour), rings where it drips and where you go ----
    const SP = []; { const r = U.rng(31); for (let i = 0; i < 7; i++) { const a = r() * TAU, d = 3.9 + r() * 6.5; SP.push(new THREE.Vector4(cx + Math.cos(a) * d, cz + Math.sin(a) * d, roof(d / R) - 0.6, (i + 0.5) / 7)); } }
    const mir = gems.filter(q => q.p[1] < cy + 6 && q.n[1] > 0).slice(0, 16), mP = mir.map(q => new THREE.Vector4(q.p[0], q.p[1] - cy, q.p[2], q.s)), mC = mir.map(q => new THREE.Vector3(q.c.r, q.c.g, q.c.b));
    const lg = new THREE.CircleGeometry(RL + 0.5, 48); lg.rotateX(-Math.PI / 2); const lake = new THREE.Mesh(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: X.uT, uP, uNight: X.uNight, uSp: { value: SP }, uM: { value: mP }, uMC: { value: mC }, uC: { value: new THREE.Vector3(cx, cy, cz) } }, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW; uniform float uT, uNight; uniform vec4 uP, uSp[7], uM[${mP.length}]; uniform vec3 uMC[${mP.length}], uC;\n${NOISE}\n${DROP}
void main(){ vec2 g = vec2(vn(vW.xz*.9+uT*.22)-.5,vn(vW.xz*.9+7.-uT*.19)-.5)*.05; float line = 0.;
 for (int i=0;i<7;i++) { vec2 d = vW.xz-uSp[i].xy; float l = length(d), t = drop(uSp[i].w,uT).y; if (t > 0. && l < 4.) for (int k=0;k<2;k++) { float q = t-float(k)*.38; if (q < 0.) continue; float w = exp(-pow((l-q*1.15)*7.,2.))*exp(-q*1.5); g += d/max(l,.05)*w*.35; line += w; } }
 { vec2 d = vW.xz-uP.xz; float l = length(d), k = uP.w*step(abs(uP.y-vW.y),1.6)*exp(-l*.55); float w = sin(l*7.-uT*9.)*k; g += d/max(l,.05)*w*.10; line += max(0.,w-.35)*.7; }
 vec3 v = vW-cameraPosition; float D = length(v); v /= D; vec3 n = normalize(vec3(g.x,1.,g.y)), r = reflect(v,n); r.y = max(r.y,.04); float f = .10+.80*pow(1.-max(0.,-v.y),3.);
 vec3 m = vec3(.17,.17,.29)*(.7+.5*r.y); { float t = 12.5/r.y; vec2 q = (vW.xz+r.xz*t-uC.xz); float o = length(q); m += mix(vec3(.55,.66,.86),vec3(.20,.24,.42),uNight)*smoothstep(4.4,2.6,o); vec2 c = q*.9, i = floor(c); m += vec3(.25,1.,.78)*step(.72,h1(i))*smoothstep(.34,.05,length(fract(c)-.5))*smoothstep(4.,5.5,o)*smoothstep(26.,16.,o)*(.4+.6*sin(uT*1.1-o*.55)); }
 vec2 rd = normalize(r.xz+1e-4); float hs = length(r.xz); for (int i=0;i<${mP.length};i++) { vec2 q = uM[i].xz-vW.xz; float s = dot(q,rd); if (s < 0.) continue; float x = abs(q.x*rd.y-q.y*rd.x)/uM[i].w, y = (s/hs*r.y-uM[i].y)/uM[i].w; m += uMC[i]*smoothstep(1.35,.15,x+max(0.,y-.6)*.28)*smoothstep(4.0,2.6,y)*smoothstep(-1.2,.1,y)*.8; }
 vec3 c = mix(vec3(.06,.34,.46), m, clamp(f+.25,0.,1.)); float pool = smoothstep(5.8,2.,length(vW.xz-uC.xz)); c += vec3(.55,.75,.9)*pool*(1.-uNight*.8)*(.10+.35*web(vW.xz*1.1,uT*1.2)); c += vec3(.75,.95,1.)*min(1.,line)*.6; float e = length(vW.xz-uC.xz); c += vec3(.6,.85,.95)*smoothstep(.12,.0,abs(e-${(RL - 0.25).toFixed(2)}-.22*sin(atan(vW.z-uC.z,vW.x-uC.x)*17.)-.06*sin(uT*.9)))*.18;
 gl_FragColor = vec4(c, clamp(.42+f*.75+line*.4,0.,.96)); }` })); lake.position.set(cx, cy + WY, cz); lake.renderOrder = 3; group.add(lake);
    // ---- points of light: glow-worms on the roof, motes in the air, the drops ----
    const pt = (n, make, vs, fs, extra = {}) => { const p = [], k = []; for (let i = 0; i < n; i++) { const [a, b] = make(i); p.push(...a); k.push(...b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy + 7, cz), 27); const m = new THREE.Points(g, new THREE.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, ...ADD, uniforms: { uT: X.uT, uRes: X.uRes, uC: { value: new THREE.Vector3(cx, cy, cz) }, uNight: X.uNight }, vertexShader: `attribute vec3 aK; varying vec3 vK; varying float vA; uniform float uT; uniform vec2 uRes; uniform vec3 uC;\n${DROP}\nvoid main(){ vK = aK; vec3 p = position; float s = 1.; vA = 1.; ${vs} vec4 q = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*q; gl_PointSize = clamp(s*uRes.y*projectionMatrix[1][1]*.5/max(.3,-q.z),1.5,60.); }`, fragmentShader: `varying vec3 vK; varying float vA; uniform float uT, uNight; void main(){ vec2 u = gl_PointCoord*2.-1.; float d = dot(u,u); if (d > 1.) discard; ${fs} }` }, extra))); m.renderOrder = 5; group.add(m); return m; };
    const r2 = U.rng(977);
    pt(330, () => { let a, f; do { a = r2() * TAU; f = 0.2 + 0.72 * Math.sqrt(r2()); } while (Math.sin(a * 3 + f * 9) + Math.sin(a * 5 - f * 14) * 0.7 < -0.2); return [[cx + Math.cos(a) * R * f, cy + roof(f) - 0.35 - r2() * 0.3, cz + Math.sin(a) * R * f], [r2(), f, a]]; }, 's = .34+.18*aK.x; vA = (.30+.70*pow(.5+.5*sin(uT*.8-aK.y*8.+aK.z*2.),2.))*(.7+.3*sin(uT*3.+aK.x*60.));', 'gl_FragColor = vec4(mix(vec3(.18,.95,.75),vec3(.35,.75,1.),vK.x)*vA*(pow(1.-d,3.)*.55+smoothstep(.16,.02,d)*1.3), 0.);');
    pt(110, () => { const a = r2() * TAU, d = R * 0.9 * Math.sqrt(r2()); return [[cx + Math.cos(a) * d, cy + 0.8 + r2() * 9, cz + Math.sin(a) * d], [r2(), r2(), r2()]]; }, 'p += vec3(sin(uT*.23+aK.x*40.),sin(uT*.31+aK.y*40.)*.6,cos(uT*.19+aK.z*40.))*1.3; s = .07+.06*aK.x; vA = .35+.65*pow(.5+.5*sin(uT*.9+aK.y*50.),2.); vA *= smoothstep(.6,2.5,distance(p,cameraPosition));', 'gl_FragColor = vec4(mix(vec3(.75,.85,1.),vec3(.95,.70,1.),vK.z)*vA*pow(1.-d,2.)*.75, 0.);');
    pt(7, (i) => [[SP[i].x, cy + WY, SP[i].y], [SP[i].z, SP[i].w, 0]], 'vec2 d = drop(aK.y,uT); p.y += (aK.x+.3)*(1.-d.x*d.x); s = .16; vA = step(d.x,1.);', 'gl_FragColor = vec4(vec3(.75,.92,1.)*vA*smoothstep(.9,.0,u.x*u.x*7.+u.y*u.y), 0.);');
    // ---- daylight down the shaft: soft at its edges, dust in it; by night the moon's ----
    const bg = new THREE.CylinderGeometry(RS * 0.92, 5.6, HT + 0.6, 40, 1, true), beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, ...ADD, uniforms: { uT: X.uT, uNight: X.uNight, uC: { value: new THREE.Vector3(cx, cy, cz) } }, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      // (its far side is drawn: how much air of the shaft your eye goes through there, from the line of sight's distance to its middle)
      fragmentShader: `varying vec3 vW; uniform float uT, uNight; uniform vec3 uC;\n${NOISE}\nvoid main(){ vec2 a = cameraPosition.xz-uC.xz, v = normalize(vW.xz-cameraPosition.xz); float h = (vW.y-uC.y)/${HT.toFixed(1)}, R = mix(5.6,${(RS * 0.92).toFixed(2)},clamp(h,0.,1.)), x = abs(a.x*v.y-a.y*v.x)/R; float t = pow(max(0.,1.-x*x),1.6); float dust = .8+.4*vn(vec2(vW.y*.35-uT*.10,x*2.+uT*.05)); gl_FragColor = vec4(mix(vec3(.62,.72,.88),vec3(.20,.26,.46),uNight)*t*dust*(.10+.20*smoothstep(0.,1.,h)), 0.); }` })); beam.position.set(cx, cy + HT / 2 - 0.3, cz); beam.renderOrder = 6; group.add(beam);
    group.traverse(o => { o.raycast = () => {}; o.userData.nomirror = undefined; }); W.group.add(group); W.cavern = { group, big, uP };
    let glow = 0; W.dyn.push({ update: (dt) => { const p = Game.player.pos, near = Math.abs(p.x - cx) < 95 && Math.abs(p.z - cz) < 95; group.visible = near || !!window.CAVESHOW; if (!near) return; const v = Game.player.vel, sp = Math.hypot(v.x, v.z); glow = U.damp(glow, U.clamp(0.45 + sp * 0.07, 0, 1.25), 2.5, dt); uP.value.set(p.x, p.y + 0.8, p.z, glow); } });
  }
  function build(o) {
    const { W, H, K, extra } = o, [cx, cy, cz] = C; rock(o); living(W, extra);
    for (const g of gems) if (g.n[1] > 0.5) { const s = g.s, p = g.p; W.boxes.push({ x0: p[0] - 0.62 * s, y0: p[1] - 0.5, z0: p[2] - 0.62 * s, x1: p[0] + 0.62 * s, y1: p[1] + 2.6 * s, z1: p[2] + 0.62 * s, tag: 'crystal' }); H.sound(p[0], cy, p[2], 3.2, 'chime'); }
    // the giants: two to ride, the others solid as far up as you reach
    for (const [a, b, w, ride] of big) { const at = (t, dy = 0) => V3(U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t) + dy, U.lerp(a[2], b[2], t)); if (ride) { const P = []; for (let i = 0; i <= 12; i++) { const q = at(0.03 + 0.80 * i / 12, w * 0.68); P.push([q.x, q.y, q.z]); } K.rail(P, { hidden: true, round: 0, voice: 'crystal' }); H.line(P.filter((_, i) => i % 4 === 0).map(q => [q[0], q[2]]), 0); continue; }
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(L / 0.8); for (let i = 0; i < n; i++) { const q = at((i + 0.5) / n), f = Math.hypot(q.x - cx, q.z - cz) > RI ? gal(Math.atan2(q.z - cz, q.x - cx)) || 0 : 0; if (q.y - w > cy + f + 2.4) break; const h = w * 0.8 + 0.1; W.boxes.push({ x0: q.x - h, y0: q.y - w, z0: q.z - h, x1: q.x + h, y1: q.y + w * 0.7, z1: q.z + h, tag: 'crystal' }); } }
  }
  return { R, HT, RL, RS, RINGS, plan, build, rockMat, zone, get C() { return C; } };
})();
