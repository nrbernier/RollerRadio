// ============================================================
//  LEAVES — trees, bushes and vines as clumps of painted leaves, and grass
//  that grows round you. (Only in the painted look: paint.js.)
//  Each green blob keeps its collider and a smooth dark core; leaf cards are
//  scattered over it. Cards are ranked at random: from further off fewer are
//  drawn, each a little bigger.
//  The leaf clumps are set aside for now (LEAFY below): up close they never quite
//  matched the tree seen from far off. The grass is on.
// ============================================================
const Leaves = (() => {
  const LEAFY = false;
  const LC = 64, NEAR = 30, FAR = 340, cells = new Map(), X = Paint.X;
  const dens = (d) => Math.max(0.07, Math.min(1, Math.pow(NEAR / Math.max(d, 1), 1.15)));
  const _c = new THREE.Color(), _m = new THREE.Matrix4(), _v = V3(), _n = V3(), rnd = U.rng(9191);
  const T = {}; let BIG = null, SMALL = null, count = 0;
  const smooth = (detail) => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position.array; return { pos: p, nor: Float32Array.from(p), solid: null }; };      // (a sphere's normals: the core shades as one round thing)
  // is this drawn part something green and leafy?
  function takes(sh, m, color, kind) {
    if (!LEAFY) return false;
    if (kind === 'leafy' || kind === 'vine') return true;
    if (kind !== 'flat' || sh.pos.length !== 180) return false;
    _c.set(color); if (!(_c.g > _c.r * 1.03 && _c.g > _c.b * 1.12)) return false;
    const e = m.elements, a = Math.hypot(e[0], e[1], e[2]), b = Math.hypot(e[4], e[5], e[6]), c = Math.hypot(e[8], e[9], e[10]);
    return Math.min(a, b, c) > 0.38 && Math.min(a, b, c) > 0.3 * Math.max(a, b, c);
  }
  // m: where the blob is, in the real city's coordinates
  function add(B, sh, m, color, kind) {
    if (!BIG) { BIG = smooth(1); SMALL = smooth(0); }
    const e = m.elements, box = kind === 'vine', sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
    const r = Math.cbrt(sx * sy * sz) * (box ? 0.62 : 1), k = box ? 0.8 : 0.82;
    // (straight to the class: the batch's own addShape also shifts things into their district, and m is already there)
    _m.copy(m).multiply(_mk.makeScale(k, k, k)); CellBatch.prototype.addShape.call(B, box ? sh.bare || (sh.bare = { pos: sh.pos, nor: sh.nor, solid: null }) : r > 1.5 ? BIG : SMALL, _m, box ? '#' + _c.set(color).multiplyScalar(0.7).getHexString() : color, 'leafcore', 0);
    const n = Math.round(box ? 26 : Math.min(140, 8 + 12 * r * r)), size = box ? 0.66 : U.clamp(r * Math.sqrt(29 / n), 0.6, 2.6), key = Math.floor(e[12] / LC) + ',' + Math.floor(e[14] / LC), C = cells.get(key) || (cells.set(key, []), cells.get(key));
    T[box ? 'vines' : kind] = (T[box ? 'vines' : kind] || 0) + 1;
    C.push([Float32Array.from(e), color, box, n, size, sx, sy, sz]); count += n;       // (only the recipe: the cards are laid straight into their arrays in build)
  }
  const _mk = new THREE.Matrix4(), _mr = new THREE.Matrix4();
  const _rot = (m, a, b, c) => { const e = m.elements, r = _mr.elements; for (let i = 0; i < 3; i++) { r[i] = e[i] / a; r[4 + i] = e[4 + i] / b; r[8 + i] = e[8 + i] / c; } return _mr; };

  const TONES = Paint.LEAFY;
  const DENS = `float dens(float d){ return max(.07, min(1., pow(${NEAR.toFixed(1)}/max(d,1.), 1.15))); }`;
  const PLACE = `attribute vec3 iP; attribute vec4 iN, iC; attribute float iR; uniform float uT; uniform vec3 uCam; varying vec2 vUv; varying vec3 vFW, vN, vC; varying float vA; ${DENS}
void main(){ vUv = uv; vC = iC.rgb; float j = fract(iR*57.31), d = distance(iP, uCam), k = dens(d); vA = j;
  float s = iR > k ? 0. : iN.w*4.*min(2.3, pow(k,-.42))*(1.-smoothstep(${(FAR - 140).toFixed(1)}+70.*j,${(FAR - 75).toFixed(1)}+70.*j,d));       // (each in its own time, over a long stretch)
  vec3 n = normalize(iN.xyz), z = normalize(n+vec3(.01,.2,.02)), x = normalize(cross(vec3(0.,1.,0.),z)), y = cross(z,x); float a = j*6.283; vec2 q = mat2(cos(a),sin(a),-sin(a),cos(a))*(uv-.5)*s;
  vec3 w = iP+x*q.x+y*q.y+z*(j*.3-.04)*min(1.,s); w.xz += vec2(sin(uT*1.1+iP.x*.35+iP.y*.5),cos(uT*.9+iP.z*.4))*.06*(1.+j);
  vFW = w; vN = n; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`;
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
  let mat, dep, tufts = null, paved = null;
  const meshes = [];
  const free = (g) => { for (const k in g.attributes) if (g.attributes[k].isInstancedBufferAttribute) g.attributes[k].onUpload(function () { this.array = new this.array.constructor(0); }); };

  // ---------- once every tree is planted ----------
  function build(group) {
    if (!LEAFY) return;
    const t0 = performance.now();
    const tex = canvasTex(256, 256, (x, w) => { const r = U.rng(8); x.clearRect(0, 0, w, w); x.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 82; x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(a + (r() - 0.5) * 1.4); x.beginPath(); x.moveTo(-26, 0); x.quadraticCurveTo(-4, -19, 30, 0); x.quadraticCurveTo(-4, 19, -26, 0); x.fill(); x.restore(); } }).tex;
    const uni = Object.assign({ uLeaf: { value: tex } }, X);
    mat = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, vertexShader: PLACE, fragmentShader: Paint.shaded(`varying vec2 vUv; varying vec3 vN, vC; varying float vA; uniform sampler2D uLeaf; ${TONES}`, `if (texture2D(uLeaf,vUv).a < .42) discard; gl_FragColor = vec4(leafy(vC, normalize(vN), vFW, vA), 1.);`) });
    dep = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, vertexShader: PLACE, fragmentShader: 'varying vec2 vUv; uniform sampler2D uLeaf; void main(){ if (texture2D(uLeaf,vUv).a < .42) discard; gl_FragColor = vec4(1.); }' });
    const quad = new THREE.PlaneGeometry(1, 1);
    for (const L of cells.values()) {
      let n = 0; for (const q of L) n += q[3];
      const P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), R = new Float32Array(n), box = new THREE.Box3(), order = new Uint32Array(n);
      for (let i = 0; i < n; i++) { R[i] = (i + 0.5) / n; order[i] = i; } for (let i = n - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)), t = order[i]; order[i] = order[k]; order[k] = t; }      // (shuffled, so any first part of the list is spread over every crown)
      let at = 0;
      for (const [e, color, bx, cnt, size, sx, sy, sz] of L) {
        _m.fromArray(e); _rot(_m, sx, sy, sz); _c.set(color); const v = 0.92 + rnd() * 0.18, a0 = rnd() * 6.28;
        for (let i = 0; i < cnt; i++) {
          const a = a0 + i * 2.39996, h = 1 - 2 * (i + 0.5) / cnt, q = Math.sqrt(1 - h * h), x = Math.cos(a) * q, z = Math.sin(a) * q, s = bx ? 0.5 / Math.max(Math.abs(x), Math.abs(h), Math.abs(z)) : 0.93, k = order[at++], w = v * (0.94 + rnd() * 0.12);
          _v.set(x * s, h * s, z * s).applyMatrix4(_m); _n.set(x / sx, h / sy, z / sz).transformDirection(_mr); _n.y += 0.22; _n.normalize(); box.expandByPoint(_v);
          P[k * 3] = _v.x; P[k * 3 + 1] = _v.y; P[k * 3 + 2] = _v.z; N[k * 4] = _n.x * 127; N[k * 4 + 1] = _n.y * 127; N[k * 4 + 2] = _n.z * 127; N[k * 4 + 3] = Math.min(1, size * (0.8 + rnd() * 0.45) / 4) * 127;
          C[k * 4] = Math.min(1, _c.r * w * 1.06) * 255; C[k * 4 + 1] = Math.min(1, _c.g * w * 1.05) * 255; C[k * 4 + 2] = Math.min(1, _c.b * w * 0.92) * 255;
        }
      }
      const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
      g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 3)); g.setAttribute('iN', new THREE.InstancedBufferAttribute(N, 4, true)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4, true)); g.setAttribute('iR', new THREE.InstancedBufferAttribute(R, 1));
      g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 2; g.boundingBox = box; g.instanceCount = n; free(g);
      const o = new THREE.Mesh(g, mat); o.layers.set(3); o.userData = { n, s: g.boundingSphere, kind: 'leaves' }; o.raycast = () => {}; group.add(o); meshes.push(o);
    }
    cells.clear(); console.log(`leaves: ${count} cards in ${meshes.length} cells, ${JSON.stringify(T)}, ${Math.round(performance.now() - t0)} ms`);
  }
  // ---------- what is paved, seen from above (filled while the cells are built) ----------
  const PX = 1.25, PAVED = new Set(['walk', 'cobble', 'road', 'gravel', 'tiles', 'paving', 'roof', 'sand', 'brick', 'wood']);
  function pave(name, p, n) {
    if (!PAVED.has(name)) return;
    if (!paved) { const cv = document.createElement('canvas'); cv.width = Math.ceil((TER.x1 - TER.x0) * PX); cv.height = Math.ceil((TER.z1 - TER.z0) * PX); paved = cv.getContext('2d'); paved.fillStyle = '#000'; paved.fillRect(0, 0, cv.width, cv.height); paved.fillStyle = paved.strokeStyle = '#fff'; paved.lineWidth = 0.9; paved.lineJoin = 'round'; }
    const X0 = (x) => (x - TER.x0) * PX, Z0 = (z) => (z - TER.z0) * PX; paved.beginPath();
    for (let i = 0; i < p.length; i += 9) { if (n[i + 1] < 0.5) continue; const y = (p[i + 1] + p[i + 4] + p[i + 7]) / 3, t = terrainAt((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3); if (y > t + 2.5 || y < t - 0.6) continue; paved.moveTo(X0(p[i]), Z0(p[i + 2])); paved.lineTo(X0(p[i + 3]), Z0(p[i + 5])); paved.lineTo(X0(p[i + 6]), Z0(p[i + 8])); paved.closePath(); }
    paved.fill(); paved.stroke();
  }
  function grass(W) {
    const { nx, nz, x0, z0, H } = TER, W1 = nx + 1, D = new Float32Array(W1 * (nz + 1) * 4); for (let i = 0; i < H.length; i++) D[i * 4 + 3] = H[i];
    G.scene.traverse(o => { if (!o.isMesh || o.material !== W.mats.ground || !o.geometry.attributes.color || !o.userData.levels) return; const p = o.geometry.attributes.position.array, c = o.geometry.attributes.color.array, n = o.geometry.attributes.color.normalized ? 1 / 255 : 1; for (let k = 0; k < p.length / 3; k++) { const i = Math.round((p[k * 3] - x0) / TER.cell), j = Math.round((p[k * 3 + 2] - z0) / TER.cell); if (i < 0 || j < 0 || i > nx || j > nz) continue; const q = (j * W1 + i) * 4; D[q] = c[k * 3] * n; D[q + 1] = c[k * 3 + 1] * n; D[q + 2] = c[k * 3 + 2] * n; } });
    const ground = new THREE.DataTexture(D, W1, nz + 1, THREE.RGBAFormat, THREE.FloatType); ground.needsUpdate = true;
    if (paved) { const X0 = (x) => (x - x0) * PX, Z0 = (z) => (z - z0) * PX, C = PLAN.canal;
      for (const b of W.boxes) { if (b.dyn) continue; const t = terrainAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); if (b.y1 < t + 0.12 || b.y0 > t + 0.6) continue; paved.fillRect(X0(b.x0) - 0.4, Z0(b.z0) - 0.4, (b.x1 - b.x0) * PX + 0.8, (b.z1 - b.z0) * PX + 0.8); }
      paved.lineWidth = (C.half * 2 + 3) * PX; paved.beginPath(); C.path.pts.forEach(([x, z], i) => i ? paved.lineTo(X0(x), Z0(z)) : paved.moveTo(X0(x), Z0(z))); paved.stroke();
      if (W.pond) { paved.beginPath(); paved.arc(X0(W.pond.x), Z0(W.pond.z), W.pond.r * 0.74 * PX, 0, 7); paved.fill(); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (inHole(x0 + (i + 0.5) * TER.cell, z0 + (j + 0.5) * TER.cell)) paved.fillRect(i * TER.cell * PX, j * TER.cell * PX, TER.cell * PX, TER.cell * PX); }
    const cv = paved ? paved.canvas : document.createElement('canvas'), tex = new THREE.CanvasTexture(cv); tex.flipY = false; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.format = THREE.RedFormat;
    tex.onUpdate = () => { cv.width = cv.height = 1; tex.onUpdate = null; };       // (the GPU has it: give the canvas back)
    const L = 76, n = U.isTouch ? 13000 : 22000, iP = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) iP[i] = rnd() * (i % 4 < 2 ? L : 1);
    const v = []; for (let k = 0; k < 5; k++) { const a = k * 1.256, x = Math.cos(a), z = Math.sin(a), l = 0.15 + 0.06 * (k % 3), w = 0.032; v.push(x * 0.03 - z * w, 0, z * 0.03 + x * w, x * 0.03 + z * w, 0, z * 0.03 - x * w, x * (0.03 + l), 0.19 + 0.08 * (k % 3), z * (0.03 + l)); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(iP, 4)); g.instanceCount = n;
    const u = Object.assign({ uGround: { value: ground }, uPaved: { value: tex }, uGrid: { value: new THREE.Vector4(x0, z0, cv.width / PX, cv.height / PX) }, uPatch: { value: V3() }, uNao: { value: V3() }, uL: { value: L } }, X);
    tufts = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: GRASS, fragmentShader: Paint.shaded('varying vec3 vC; varying float vH;', 'vec3 n = vec3(0.,1.,0.); vec3 a = vC*mix(vec3(.84,.92,.78),vec3(1.16,1.14,.84),clamp(vH*2.6,0.,1.)); if (uWet+uSnow > .004) { float o = open(vFW); a *= mix(vec3(1.),vec3(.82,.86,.88),uWet*o); a = mix(a, vec3(.93,.96,.97), o*smoothstep(0.,.13,uSnow*1.32-(vn(vFW.xz*.33)*.7+vn(vFW.xz*1.9+4.)*.3)*.62-.02+vH*.2)*(.75+.25*uSnow)); } gl_FragColor = vec4(light(a, n, vFW), .475);') }));
    tufts.frustumCulled = false; tufts.layers.set(3); tufts.raycast = () => {}; W.group.add(tufts);
  }
  // each frame: how many cards each cell needs, and where the grass grows
  const _f = V3();
  function update(cam, nao, lvl, indoor) {
    const p = X.uCam.value;
    for (const o of meshes) { const s = o.userData.s, d = Math.max(0, Math.hypot(s.center.x - p.x, s.center.y - p.y, s.center.z - p.z) - s.radius); o.visible = d < FAR && !indoor; if (o.visible) o.geometry.instanceCount = Math.min(o.userData.n, Math.ceil(o.userData.n * dens(d)) + 8); }
    if (tufts) { cam.getWorldDirection(_f); const l = Math.hypot(_f.x, _f.z) || 1; tufts.material.uniforms.uPatch.value.set(p.x + _f.x / l * 24, 0, p.z + _f.z / l * 24); tufts.material.uniforms.uNao.value.copy(nao); tufts.visible = !indoor && lvl < 2 && p.y < terrainAt(p.x, p.z) + 30; }
  }
  return { leafy: LEAFY, takes, add, build, pave, grass, update, get dep() { return dep; }, set grassOn(v) { if (tufts) { if (!v) { tufts.userData.was = tufts.visible; tufts.visible = false; } else tufts.visible = tufts.userData.was; } } };
})();
