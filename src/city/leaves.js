// ============================================================
//  LEAVES — the grass: one patch of tufts that follows you, each growing where the ground really is lawn.
//  (Only in the painted look: paint.js. The trees are in trees.js.)
// ============================================================
const Leaves = (() => {
  const X = Paint.X, rnd = U.rng(9191);
  // the grass: one patch of tufts that follows you, each growing where the ground really is lawn
  const GRASS = `precision highp sampler2D; attribute vec4 iP; uniform sampler2D uGround, uPaved; uniform vec3 uCam, uNao, uPatch; uniform vec4 uGrid; uniform float uT, uL; varying vec3 vFW, vC; varying float vH;
float h1(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 g = iP.xy + uL*floor((uPatch.xz-iP.xy)/uL+.5); float r = h1(g*.37+3.), D = distance(g, uPatch.xz);
  vec2 f = (g-uGrid.xy)/8., i = floor(f), t = f-i; vec4 a = texelFetch(uGround, ivec2(i), 0), b = texelFetch(uGround, ivec2(i)+ivec2(1,0), 0), c = texelFetch(uGround, ivec2(i)+ivec2(0,1), 0), d = texelFetch(uGround, ivec2(i)+ivec2(1,1), 0);
  vec4 q = t.x+t.y <= 1. ? a+(b-a)*t.x+(c-a)*t.y : d+(c-d)*(1.-t.x)+(b-d)*(1.-t.y);                     // (the same two triangles as the ground)
  float slope = max(length(vec2(b.a-a.a,c.a-a.a)),length(vec2(d.a-c.a,d.a-b.a)))/8., ok = step(.60, vn(g*.16)+.3*r-.05)*step(.025, q.g-max(q.r,q.b))*step(slope,.55)*step(.5, q.a);
  ok *= step(texture2D(uPaved, (g-uGrid.xy)/uGrid.zw).r, .08)*(1.-smoothstep(.34*uL,.49*uL,D));
  float s = (.65+.6*r)*ok*smoothstep(.2,.75,distance(vec3(g.x,q.a,g.y), uNao)), an = iP.z*6.283, cs = cos(an), sn = sin(an); vec3 p = position*s; p.xz = mat2(cs,sn,-sn,cs)*p.xz; p.x += sin(uT*1.6+g.x*.6+g.y*.3)*.09*p.y*3.;
  vH = position.y; vC = q.rgb*vec3(.98,1.03,.88)*(.94+.12*iP.w); vFW = vec3(g.x,q.a-.03,g.y)+p; gl_Position = ok <= 0. ? vec4(2.,2.,2.,1.) : projectionMatrix*viewMatrix*vec4(vFW,1.); }`;
  // and in the meadows flowers among it, where the ground shows theirs (paint.js: meadow)
  const BLOOM = GRASS.replace('attribute vec4 iP;', 'attribute vec4 iP; attribute float aW; uniform vec4 uSeas; uniform float uSnow;').replace('ok = step(.60, vn(g*.16)+.3*r-.05)', 'ok = step(r, .95*smoothstep(.50,.62,vn(g*.031+17.)*.65+vn(g*.13+3.)*.35)*(1.-uSeas.z)*(1.-.75*uSeas.y)*(1.-min(1.,uSnow*3.)))')
    .replace('vC = q.rgb*vec3(.98,1.03,.88)*(.94+.12*iP.w);', 'float hue = vn(g*.021+41.)+(iP.w-.5)*.10; vC = aW < .5 ? q.rgb*vec3(.9,1.05,.8) : aW > 1.5 ? vec3(.98,.80,.25) : hue < .42 ? vec3(1.,.98,.93) : hue < .55 ? vec3(1.,.84,.28) : hue < .68 ? vec3(.92,.52,.70) : vec3(.66,.58,.95);');
  let tufts = null, blooms = null, paved = null;
  // ---------- what is paved, seen from above (filled while the cells are built) ----------
  const PX = 1.25, PAVED = new Set(['walk', 'cobble', 'mosaic', 'road', 'gravel', 'tiles', 'paving', 'roof', 'sand', 'brick', 'wood']);
  function pave(name, p, n, len) {      // (n: four bytes a corner)
    if (!PAVED.has(name)) return;
    if (!paved) paved = pavedMap();
    const M = paved, w = M.w, h = M.h, D = M.D, x0 = TER.x0, z0 = TER.z0, g = 0.45;      // (g: half a cell round every triangle, so they close up)
    for (let i = 0; i < len; i += 9) {
      if (n[i / 3 * 4 + 1] < 64) continue; const y = (p[i + 1] + p[i + 4] + p[i + 7]) / 3, t = terrainAt((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3); if (y > t + 2.5 || y < t - 0.6) continue;
      const ax = (p[i] - x0) * PX, az = (p[i + 2] - z0) * PX, bx = (p[i + 3] - x0) * PX, bz = (p[i + 5] - z0) * PX, cx = (p[i + 6] - x0) * PX, cz = (p[i + 8] - z0) * PX;
      let s = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); if (Math.abs(s) < 1e-7) continue; s = s < 0 ? -1 : 1;
      const l0 = Math.hypot(bx - ax, bz - az) * g, l1 = Math.hypot(cx - bx, cz - bz) * g, l2 = Math.hypot(ax - cx, az - cz) * g;
      const u0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - g)), u1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) + g)), v0 = Math.max(0, Math.floor(Math.min(az, bz, cz) - g)), v1 = Math.min(h - 1, Math.floor(Math.max(az, bz, cz) + g));
      for (let v = v0; v <= v1; v++) { const Y = v + 0.5; for (let u = u0; u <= u1; u++) { const X = u + 0.5; if (((bx - ax) * (Y - az) - (bz - az) * (X - ax)) * s >= -l0 && ((cx - bx) * (Y - bz) - (cz - bz) * (X - bx)) * s >= -l1 && ((ax - cx) * (Y - cz) - (az - cz) * (X - cx)) * s >= -l2) D[v * w + u] = 255; } }
    }
  }
  // (a plain array with one byte a cell; the browser's canvas took three seconds over the same triangles)
  function pavedMap() {
    const w = Math.ceil((TER.x1 - TER.x0) * PX), h = Math.ceil((TER.z1 - TER.z0) * PX), D = new Uint8Array(w * h), cl = (v, m) => Math.max(0, Math.min(m, v));
    return { w, h, D, rect(x0, z0, x1, z1) { const a = cl(Math.floor((x0 - TER.x0) * PX), w), b = cl(Math.ceil((x1 - TER.x0) * PX), w), c = cl(Math.floor((z0 - TER.z0) * PX), h), d = cl(Math.ceil((z1 - TER.z0) * PX), h); if (b > a) for (let v = c; v < d; v++) D.fill(255, v * w + a, v * w + b); },
      where(x0, z0, x1, z1, f) { for (let v = cl(Math.floor((z0 - TER.z0) * PX), h), d = cl(Math.ceil((z1 - TER.z0) * PX), h); v < d; v++) for (let u = cl(Math.floor((x0 - TER.x0) * PX), w), b = cl(Math.ceil((x1 - TER.x0) * PX), w); u < b; u++) if (!D[v * w + u] && f((u + 0.5) / PX + TER.x0, (v + 0.5) / PX + TER.z0)) D[v * w + u] = 255; } };
  }
  function grass(W) {
    const { nx, nz, x0, z0, H } = TER, W1 = nx + 1, D = new Float32Array(W1 * (nz + 1) * 4); for (let i = 0; i < H.length; i++) D[i * 4 + 3] = H[i];
    G.scene.traverse(o => { if (!o.isMesh || o.material !== W.mats.ground || !o.geometry.attributes.color || !o.userData.levels) return; const p = o.geometry.attributes.position.array, c = o.geometry.attributes.color.array, n = o.geometry.attributes.color.normalized ? 1 / 255 : 1; for (let k = 0; k < p.length / 3; k++) { const i = Math.round((p[k * 3] - x0) / TER.cell), j = Math.round((p[k * 3 + 2] - z0) / TER.cell); if (i < 0 || j < 0 || i > nx || j > nz) continue; const q = (j * W1 + i) * 4; D[q] = c[k * 3] * n; D[q + 1] = c[k * 3 + 1] * n; D[q + 2] = c[k * 3 + 2] * n; } });
    const ground = new THREE.DataTexture(D, W1, nz + 1, THREE.RGBAFormat, THREE.FloatType); ground.needsUpdate = true;
    if (!paved) paved = pavedMap(); { const C = PLAN.canal, M = paved, m = 0.32;
      for (const b of W.boxes) { if (b.dyn) continue; const t = terrainAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); if (b.y1 < t + 0.12 || b.y0 > t + 0.6) continue; M.rect(b.x0 - m, b.z0 - m, b.x1 + m, b.z1 + m); }
      const hw = C.half + 1.5; for (let k = 0; k < C.path.pts.length - 1; k += 6) { const Q = C.path.pts.slice(k, k + 7), xs = Q.map(q => q[0]), zs = Q.map(q => q[1]); M.where(Math.min(...xs) - hw, Math.min(...zs) - hw, Math.max(...xs) + hw, Math.max(...zs) + hw, (x, z) => pathDist(C.path, x, z, hw + 1).d < hw); }
      M.where(-600, -786, -340, 72, (x, z) => Forest.by(x, z) < 4.6); M.where(-666, -786, -226, 240, (x, z) => { const d = Forest.deep(x, z); return d > 0 && d > 5 * Math.abs(Math.sin(x * 0.31) * Math.sin(z * 0.27 + 1)); });
      if (W.pond) { const P = W.pond, r = P.r * 0.74; M.where(P.x - r, P.z - r, P.x + r, P.z + r, (x, z) => (x - P.x) * (x - P.x) + (z - P.z) * (z - P.z) < r * r); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (inHole(x0 + (i + 0.5) * TER.cell, z0 + (j + 0.5) * TER.cell)) M.rect(x0 + i * TER.cell, z0 + j * TER.cell, x0 + (i + 1) * TER.cell, z0 + (j + 1) * TER.cell); }
    const cv = { width: paved.w, height: paved.h }, tex = new THREE.DataTexture(paved.D, paved.w, paved.h, THREE.RedFormat, THREE.UnsignedByteType); tex.unpackAlignment = 1; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
    tex.onUpdate = () => { tex.image.data = null; paved = null; tex.onUpdate = null; };       // (the graphics card has it)
    const L = 76, n = U.isTouch ? 13000 : 22000, iP = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) iP[i] = rnd() * (i % 4 < 2 ? L : 1);
    const v = []; for (let k = 0; k < 5; k++) { const a = k * 1.256, x = Math.cos(a), z = Math.sin(a), l = 0.15 + 0.06 * (k % 3), w = 0.032; v.push(x * 0.03 - z * w, 0, z * 0.03 + x * w, x * 0.03 + z * w, 0, z * 0.03 - x * w, x * (0.03 + l), 0.19 + 0.08 * (k % 3), z * (0.03 + l)); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(iP, 4)); g.instanceCount = n;
    const u = Object.assign({ uGround: { value: ground }, uPaved: { value: tex }, uGrid: { value: new THREE.Vector4(x0, z0, cv.width / PX, cv.height / PX) }, uPatch: { value: V3() }, uNao: { value: V3() }, uL: { value: L } }, X);
    tufts = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: GRASS, fragmentShader: Paint.shaded('varying vec3 vC; varying float vH;', 'vec3 n = vec3(0.,1.,0.); vec3 a = grassy(vC)*mix(vec3(.84,.92,.78),vec3(1.16,1.14,.84),clamp(vH*2.6,0.,1.)); if (uWet+uSnow > .004) { float o = open(vFW); a *= mix(vec3(1.),vec3(.82,.86,.88),uWet*o); a = mix(a, vec3(.93,.96,.97), o*smoothstep(0.,.13,uSnow*1.32-(vn(vFW.xz*.33)*.7+vn(vFW.xz*1.9+4.)*.3)*.62-.02+vH*.2)*(.75+.25*uSnow)); } gl_FragColor = vec4(light(a, n, vFW), .475);') }));
    { const m = U.isTouch ? 2200 : 3600, bv = [], bw = []; const tri = (...p) => { for (const [x, y, z, w] of p) { bv.push(x, y, z); bw.push(w); } };
      tri([-0.008, 0, 0, 0], [0.008, 0, 0, 0], [0, 0.34, 0, 0]); for (let k = 0; k < 5; k++) { const a = k * 1.2566, R = 0.040, q = (t, d, y, w) => [Math.cos(t) * d, y + 0.45 * d * Math.cos(t), Math.sin(t) * d, w]; tri([0, 0.335, 0, 1], q(a - 0.5, R, 0.352, 1), q(a, R * 1.25, 0.345, 1)); tri([0, 0.335, 0, 1], q(a, R * 1.25, 0.345, 1), q(a + 0.5, R, 0.352, 1)); if (k < 3) tri(q(k * 2.1, 0.013, 0.352, 2), q(k * 2.1 + 2.1, 0.013, 0.352, 2), q(k * 2.1 + 4.2, 0.013, 0.352, 2)); }
      const f = new THREE.InstancedBufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(bv, 3)); f.setAttribute('aW', new THREE.Float32BufferAttribute(bw, 1)); f.setAttribute('iP', new THREE.InstancedBufferAttribute(iP.slice(0, m * 4), 4)); f.instanceCount = m;
      blooms = new THREE.Mesh(f, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: BLOOM, fragmentShader: Paint.shaded('varying vec3 vC; varying float vH;', 'vec3 n = vec3(0.,1.,0.); gl_FragColor = vec4(light(vC, n, vFW), .475);') })); blooms.frustumCulled = false; blooms.layers.set(3); blooms.raycast = () => {}; W.group.add(blooms); }
    tufts.frustumCulled = false; tufts.layers.set(3); tufts.raycast = () => {}; W.group.add(tufts);
  }
  // each frame: where the grass grows
  const _f = V3();
  function update(cam, nao, lvl, indoor) {
    const p = X.uCam.value;
    if (tufts) { cam.getWorldDirection(_f); const l = Math.hypot(_f.x, _f.z) || 1; tufts.material.uniforms.uPatch.value.set(p.x + _f.x / l * 24, 0, p.z + _f.z / l * 24); tufts.material.uniforms.uNao.value.copy(nao); tufts.visible = !indoor && lvl < 2 && p.y < terrainAt(p.x, p.z) + 30; if (blooms) blooms.visible = tufts.visible && X.uSeas.value.z < 0.95; }
  }
  return { pave, grass, update };
})();
