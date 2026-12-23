// ============================================================
//  BUILD — Offbeat's own building blocks on top of the shared kit:
//  house fronts, shops, trees, street furniture, skies, skylines.
//  makeKit() is wrapped here; kit.js itself is shared with Downtone and stays as it is.
// ============================================================

// ---------- façade sheets: 8 bays × 8 storeys, drawn once ----------
// colour + a mask (white: the wall's own colour goes on; black: leave as drawn) + what glows at night
const FAC = (() => {
  const N = 8, C = 128, S = N * C, cache = {};
  function sheet(key, night, draw, w = S, h = S) {
    const id = key + (night ? 'N' : ''); if (cache[id]) return cache[id];
    const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
    const x = mk(), m = mk(), e = mk(); m.fillStyle = '#fff'; m.fillRect(0, 0, w, h); e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
    // P: draw on wall colour; F: fixed colour (glass, frames, cloth)
    const P = (c, X, Y, W, H) => { x.fillStyle = c; x.fillRect(X, Y, W, H); };
    const F = (c, X, Y, W, H) => { x.fillStyle = c; x.fillRect(X, Y, W, H); m.fillStyle = '#000'; m.fillRect(X, Y, W, H); };
    const E = (c, X, Y, W, H, a = 1) => { e.globalAlpha = a; e.fillStyle = c; e.fillRect(X, Y, W, H); e.globalAlpha = 1; };
    draw({ x, m, e, P, F, E, w, h, night, r: U.rng(key.length * 97 + key.charCodeAt(0) * 13 + key.charCodeAt(1)) });
    const a = x.getImageData(0, 0, w, h), b = m.getImageData(0, 0, w, h).data, d = new Uint8Array(a.data.buffer.slice(0));
    for (let i = 3; i < d.length; i += 4) d[i] = 128 + (b[i - 3] >> 1);
    const T = (data) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, map: T(d), gradientMap: G.grad, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    mat.defines = Object.assign({}, mat.defines, { FACADE: '' });
    if (night) { mat.emissiveMap = T(new Uint8Array(e.getImageData(0, 0, w, h).data.buffer.slice(0))); mat.emissive = new THREE.Color(1, 1, 1); mat.emissiveIntensity = key.startsWith('shop') ? 0.42 : 0.55; }
    return cache[id] = mat;
  }
  // a pane of glass: sky in it by day, a lit or dark room by night
  const WARM = ['#ffd98a', '#ffe6b0', '#ffc46b', '#ffdf9c'], ODD = ['#ff7fb8', '#7fe0ff', '#b8a2ff', '#a8f0b0'];
  function pane(o, X, Y, W, H, { lit = o.r() < 0.4, blind = 0, curtain = 0 } = {}) {
    const { x, m, F, E, r, night } = o;
    if (night) {
      const c = lit ? (r() < 0.16 ? ODD[r() * 4 | 0] : WARM[r() * 4 | 0]) : '#201c40'; F(c, X, Y, W, H);
      if (lit) { E(c, X, Y, W, H, 0.95); const s = r(); if (s < 0.22) { x.fillStyle = 'rgba(40,20,50,.55)'; x.beginPath(); x.arc(X + W * 0.55, Y + H * 0.55, W * 0.13, 0, 7); x.fill(); x.fillRect(X + W * 0.4, Y + H * 0.68, W * 0.3, H * 0.32); E('#000', X + W * 0.4, Y + H * 0.45, W * 0.3, H * 0.55, 0.6); } else if (s < 0.45) { x.fillStyle = 'rgba(80,40,60,.35)'; x.fillRect(X, Y + H * 0.72, W, H * 0.06); } }
      else { x.fillStyle = 'rgba(140,130,220,.18)'; x.beginPath(); x.moveTo(X, Y + H * 0.8); x.lineTo(X + W * 0.6, Y); x.lineTo(X + W * 0.85, Y); x.lineTo(X, Y + H); x.fill(); }
    } else {
      const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#5f7fb4'); g.addColorStop(0.5, '#8db4d8'); g.addColorStop(1, '#5b6fa0'); F('#6f8fc0', X, Y, W, H); x.fillStyle = g; x.fillRect(X, Y, W, H);
      x.fillStyle = 'rgba(255,255,255,.42)'; x.beginPath(); x.moveTo(X, Y + H * 0.78); x.lineTo(X + W * 0.62, Y); x.lineTo(X + W * 0.84, Y); x.lineTo(X, Y + H * 1.02); x.fill();
    }
    if (blind) { F(night ? '#6b6488' : '#f2ead8', X, Y, W, H * blind); x.fillStyle = 'rgba(60,40,80,.22)'; for (let k = 4; k < H * blind; k += 5) x.fillRect(X, Y + k, W, 1.5); E('#000', X, Y, W, H * blind, night && lit ? 0.72 : 1); }
    if (curtain) { const c = night ? '#7a5a86' : ['#f3dfe6', '#f6ecd0', '#dfeaf2'][r() * 3 | 0]; for (const s of [0, 1]) { F(c, s ? X + W * (1 - curtain) : X, Y, W * curtain, H); x.fillStyle = 'rgba(70,40,90,.16)'; for (let k = 3; k < W * curtain; k += 6) x.fillRect((s ? X + W * (1 - curtain) : X) + k, Y, 2, H); if (night && lit) E('#000', s ? X + W * (1 - curtain) : X, Y, W * curtain, H, 0.55); } }
  }
  const rough = (o, n = 1500, a = 0.05) => { const { x, w, h, r } = o; for (let i = 0; i < n; i++) { x.fillStyle = `rgba(50,30,80,${r() * a})`; x.fillRect(r() * w, r() * h, 3 + r() * 24, 2 + r() * 5); } };
  const STY = {
    // flats: a frame, a sill, shutters or curtains, somebody's geraniums
    flat: (o) => { const { x, P, F, r, night } = o; P('#ffffff', 0, 0, S, S); rough(o);
      for (let f = 0; f < N; f++) { const y = f * C; P('#e6dfee', 0, y + C - 9, S, 9); P('#cfc5dd', 0, y + C - 2, S, 2);
        for (let c = 0; c < N; c++) { const X = c * C, kind = r(), W = kind < 0.2 ? 84 : 58, wx = X + (C - W) / 2, wy = y + 22, H = 74;
          P('#d5cbe2', wx - 9, wy - 9, W + 18, H + 20); F('#fbf7ff', wx - 5, wy - 5, W + 10, H + 10);
          pane(o, wx, wy, W, H, { blind: r() < 0.24 ? 0.25 + r() * 0.5 : 0, curtain: r() < 0.4 ? 0.2 : 0 });
          F('#fbf7ff', wx + W / 2 - 2, wy, 4, H); F('#fbf7ff', wx, wy + H * 0.32, W, 3);
          F(night ? '#8a80a8' : '#ffffff', wx - 11, wy + H + 5, W + 22, 7); P('#b9aecb', wx - 11, wy + H + 12, W + 22, 5);
          if (r() < 0.22) { F('#3f8f58', wx - 4, wy + H - 9, W + 8, 14); for (let k = 0; k < 7; k++) F(['#ff5c8a', '#ffd23f', '#ffffff'][k % 3], wx - 2 + k * (W + 4) / 7, wy + H - 13 + (k % 2) * 5, 6, 6); }
          else if (r() < 0.12) { F('#dfe4ea', wx + W - 24, wy + H - 12, 30, 24); F('#9aa4b0', wx + W - 20, wy + H - 6, 12, 12); } } } },
    // offices: strip windows between spandrels
    strip: (o) => { const { P, F, r } = o; P('#ffffff', 0, 0, S, S); rough(o, 700, 0.04);
      for (let f = 0; f < N; f++) { const y = f * C; P('#e2dbec', 0, y + 98, S, 5); P('#d2c8e0', 0, y + 103, S, 3);
        F('#2f2b52', 0, y + 14, S, 78); for (let c = 0; c < N * 2; c++) pane(o, c * 64 + 3, y + 18, 58, 70, { blind: r() < 0.32 ? 0.15 + r() * 0.75 : 0, lit: r() < (f % 3 === 1 ? 0.7 : 0.28) });
        F('#d9d3ea', 0, y + 58, S, 3); } },
    // towers with piers: tall panes in pairs, ornament between storeys
    pier: (o) => { const { x, P, F, r } = o; P('#f3edf8', 0, 0, S, S); rough(o, 700, 0.04);
      for (let c = 0; c < N; c++) { P('#ffffff', c * C - 15, 0, 30, S); P('#cbbfdd', c * C + 15, 0, 5, S); P('#e6dcf0', c * C - 3, 0, 5, S); }
      for (let f = 0; f < N; f++) { const y = f * C; for (let c = 0; c < N; c++) { const X = c * C + 24; F('#352f5a', X, y + 4, 82, 92); pane(o, X + 4, y + 8, 35, 84, { blind: r() < 0.2 ? 0.3 : 0 }); pane(o, X + 43, y + 8, 35, 84, { blind: r() < 0.2 ? 0.4 : 0 }); F('#d9d3ea', X + 4, y + 40, 74, 3);
          P('#d6cbe4', X, y + 98, 82, 28); x.fillStyle = 'rgba(80,50,120,.28)'; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(X + 6 + k * 20, y + 122); x.lineTo(X + 16 + k * 20, y + 103); x.lineTo(X + 26 + k * 20, y + 122); x.fill(); } } } },
    // old brick: arched windows, many small panes
    brick: (o) => { const { x, m, e, P, F, r, night } = o; P('#fbf1ea', 0, 0, S, S); for (let j = 0; j < S / 12; j++) for (let i = -1; i < S / 30; i++) { const k = r(); P(k < 0.18 ? '#d9bfb6' : k < 0.4 ? '#eedbd0' : '#fff7f0', i * 30 + (j % 2) * 15 + 1, j * 12 + 1, 28, 10); }
      for (let f = 0; f < N; f++) { const y = f * C; P('#cdb4ac', 0, y + C - 12, S, 12); P('#fff4ea', 0, y + C - 15, S, 4);
        for (let c = 0; c < N; c++) { const wx = c * C + 30, wy = y + 34, W = 68, H = 68; P('#fff4ea', wx - 8, wy - 20, W + 16, H + 28); F('#2f2a48', wx - 3, wy - 3, W + 6, H + 6);
          const arc = (ctx, c2) => { ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(wx + W / 2, wy, W / 2 + 3, 17, 0, Math.PI, 0); ctx.fill(); }; arc(x, '#2f2a48'); arc(m, '#000');
          const lit = r() < 0.4; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) pane(o, wx + a * 23, wy + b * 23, 21, 21, { lit });
          F(night ? '#8a7a90' : '#fffaf4', wx - 10, wy + H + 4, W + 20, 6); } } }
  };
  const NAMES = ['MILD & SONS', 'CALM CUTS', 'SENSIBLE SHOES', 'THE QUIET PINT', 'BEIGE', 'NAPS 24H', 'SOFT SERVE', 'PLAIN BREAD', 'HUSHED BOOKS', 'EARPLUGS ETC', 'SLOW DRY', 'OK FLOWERS', 'LUKEWARM', 'PILLOW FORT', 'TEA. JUST TEA.', 'SOUP (WARM)'];
  // a street of shops: 8 fronts, one storey, 1024 × 160
  function shops(night, set = 0) {
    return sheet('shop' + set, night, (o) => { const { x, m, P, F, E, r } = o, H = 160;
      P('#e9e2f0', 0, 0, S, H);
      for (let c = 0; c < 8; c++) { const X = c * C, sc = ['#d24a6a', '#3a7a9a', '#e0a53a', '#4a9a6a', '#7a5ab8', '#d9703a', '#3a5a9a', '#b04a8a'][(c + set * 3) % 8], lit = night && r() < 0.8;
        P('#cfc4dc', X, 0, 7, H); P('#b7abc8', X + 7, 0, 2, H);
        F('#2b2746', X + 12, 40, C - 18, H - 52);
        const room = lit ? WARM[c % 4] : night ? '#2a2548' : '#7f9cc4'; F(room, X + 16, 58, 62, 74); if (lit) E(room, X + 16, 58, 62, 74, 1); F(room, X + 86, 58, 30, 88); if (lit) E(room, X + 86, 58, 30, 88, 0.9);
        for (let s = 0; s < 2; s++) { F('#6a4a4a', X + 16, 88 + s * 24, 62, 3); for (let k = 0; k < 6; k++) { const hh = 8 + r() * 9; F(['#ff5c8a', '#ffd23f', '#5fc8a8', '#ffffff', '#7a8fff', '#ff9a5a'][r() * 6 | 0], X + 19 + k * 10, 88 + s * 24 - hh, 7, hh); if (lit) E('#806040', X + 19 + k * 10, 88 + s * 24 - hh, 7, hh, 0.6); } }
        if (!night) { x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.moveTo(X + 16, 120); x.lineTo(X + 58, 58); x.lineTo(X + 72, 58); x.lineTo(X + 26, 132); x.lineTo(X + 16, 132); x.fill(); }
        F('#efe9f6', X + 98, 100, 3, 14);
        // the board
        F(sc, X + 12, 12, C - 18, 28); if (night) E(sc, X + 12, 12, C - 18, 28, 0.45); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const nm = NAMES[(c + set * 8) % NAMES.length]; let fs = 18; x.font = `${fs}px ${FONT.display}`; while (x.measureText(nm).width > C - 26 && fs > 8) x.font = `${--fs}px ${FONT.display}`; x.fillText(nm, X + 12 + (C - 18) / 2, 27); if (night) { o.e.fillStyle = '#fff'; o.e.textAlign = 'center'; o.e.textBaseline = 'middle'; o.e.font = x.font; o.e.fillText(nm, X + 12 + (C - 18) / 2, 27); }
        // a striped awning
        for (let k = 0; k < 11; k++) { const c2 = k % 2 ? '#fffaf4' : sc; F(c2, X + 12 + k * 10, 40, 10, 14); m.fillStyle = '#000'; x.fillStyle = c2; x.beginPath(); x.arc(X + 17 + k * 10, 54, 5, 0, Math.PI); x.fill(); m.beginPath(); m.arc(X + 17 + k * 10, 54, 5, 0, Math.PI); m.fill(); }
        P('#a99cbc', X, H - 12, C, 12); } }, S, 160);
  }
  return { get: (st, night) => sheet(st, night, STY[st]), shops, styles: Object.keys(STY) };
})();

// ---------- ground and wall textures of our own ----------
const OBTEX = (() => {
  const c = {}; const T = (k, draw, s = 512) => c[k] || (c[k] = canvasTex(s, s, draw, { repeat: true }).tex);
  return {
    // paving: big slabs, small setts let in along one side, worn corners
    paving: () => T('paving', (x, w, h) => { const r = U.rng(4); x.fillStyle = '#fdfaff'; x.fillRect(0, 0, w, h); const n = 8, s = w / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = r(); x.fillStyle = k < 0.2 ? '#e7dfee' : k < 0.45 ? '#f3edf7' : '#ffffff'; x.fillRect(i * s + 1, j * s + 1, s - 2, s - 2); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(i * s + 2, j * s + 2, s - 4, 3); if (r() < 0.13) { x.strokeStyle = 'rgba(90,70,120,.28)'; x.lineWidth = 1.5; x.beginPath(); let a = i * s + r() * s, b = j * s; x.moveTo(a, b); for (let q = 0; q < 4; q++) { a += (r() - 0.5) * 22; b += s / 4; x.lineTo(a, b); } x.stroke(); } }
      x.strokeStyle = 'rgba(96,76,140,.42)'; x.lineWidth = 2.5; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, h); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); }
      for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(80,60,110,${r() * 0.07})`; x.fillRect(r() * w, r() * h, 2 + r() * 5, 2); } }),
    grass: () => T('grass', (x, w, h) => { const r = U.rng(21); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2400; i++) { const a = r() * w, b = r() * h, l = 6 + r() * 9; x.strokeStyle = r() < 0.55 ? `rgba(20,80,40,${0.08 + r() * 0.12})` : `rgba(255,255,220,${0.15 + r() * 0.3})`; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 1, b - l * 0.6, a + (r() - 0.5) * 8, b - l); x.stroke(); } }),
    leaf: () => T('leaf', (x, w, h) => { const r = U.rng(9); x.fillStyle = '#f4f8ec'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = r() < 0.5 ? `rgba(16,70,50,${0.12 + r() * 0.16})` : `rgba(255,255,210,${0.2 + r() * 0.35})`; x.save(); x.translate(r() * w, r() * h); x.rotate(r() * 6.3); x.beginPath(); x.ellipse(0, 0, 7 + r() * 8, 3 + r() * 3, 0, 0, 7); x.fill(); x.restore(); } }),
    roof: () => T('roof', (x, w, h) => { const r = U.rng(3); x.fillStyle = '#f7f2fb'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(60,40,90,${r() * 0.08})`; x.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 4); }
      x.fillStyle = 'rgba(70,50,110,.10)'; for (let i = 0; i < 4; i++) x.fillRect(0, i * 128 + 60, w, 8); x.strokeStyle = 'rgba(50,34,90,.30)'; x.lineWidth = 2.5; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.moveTo(i * 128 + 64, 0); x.lineTo(i * 128 + 64, h); x.stroke(); }
      for (let i = 0; i < 5; i++) { const a = r() * w * 0.8, b = r() * h * 0.8, s = 30 + r() * 50; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(a, b, s, s * 0.7); x.strokeStyle = 'rgba(60,40,90,.25)'; x.lineWidth = 2; x.strokeRect(a, b, s, s * 0.7); }
      x.strokeStyle = 'rgba(26,18,48,.13)'; x.lineWidth = 3; for (let i = 0; i < 8; i++) { x.beginPath(); const a = r() * w, b = r() * h; x.moveTo(a, b); x.quadraticCurveTo(a + 60, b + r() * 60 - 30, a + 140, b + r() * 40); x.stroke(); } }),
    // metro tiles: bands of colour at dado height come from the geometry, the glaze from here
    tile: () => T('tile', (x, w, h) => { const r = U.rng(6); x.fillStyle = '#cfc6dd'; x.fillRect(0, 0, w, h); for (let j = 0; j < 32; j++) for (let i = -1; i < 16; i++) { const k = r(); x.fillStyle = k < 0.06 ? '#d9d2e6' : k < 0.2 ? '#f0eaf6' : '#ffffff'; const X = i * 32 + (j % 2) * 16; x.fillRect(X + 1, j * 16 + 1, 30, 14); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(X + 3, j * 16 + 3, 12, 2); x.fillStyle = 'rgba(80,60,120,.12)'; x.fillRect(X + 1, j * 16 + 12, 30, 3); } }),
    brick: () => T('brick', (x, w, h) => { const r = U.rng(13); x.fillStyle = '#8f8578'; x.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const k = 190 + r() * 60, X = i * 64 + (j % 2) * 32; x.fillStyle = `rgb(${k},${k * 0.93 | 0},${k * 0.86 | 0})`; x.fillRect(X + 2, j * 32 + 2, 60, 28); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(X + 2, j * 32 + 2, 60, 4); x.fillStyle = 'rgba(30,20,50,.18)'; x.fillRect(X + 2, j * 32 + 25, 60, 5); if (r() < 0.12) { x.fillStyle = 'rgba(70,130,80,.35)'; x.beginPath(); x.ellipse(X + r() * 60, j * 32 + 28, 16 + r() * 16, 7, 0, 0, 7); x.fill(); } } }),
    asphalt: () => T('asphalt', (x, w, h) => { const r = U.rng(17); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { x.fillStyle = r() < 0.6 ? `rgba(0,0,20,${r() * 0.14})` : `rgba(255,255,255,${r() * 0.4})`; x.fillRect(r() * w, r() * h, 2, 2); } for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(20,10,40,.09)'; x.fillRect(r() * w, r() * h, 60 + r() * 120, 40 + r() * 60); } for (let i = 0; i < 7; i++) { x.strokeStyle = 'rgba(10,0,30,.22)'; x.lineWidth = 2; x.beginPath(); let a = r() * w, b = r() * h; x.moveTo(a, b); for (let q = 0; q < 5; q++) { a += (r() - 0.5) * 70; b += (r() - 0.5) * 70; x.lineTo(a, b); } x.stroke(); } }),
    wood: () => T('wood', (x, w, h) => { const r = U.rng(8); for (let i = 0; i < 16; i++) { const k = 224 + r() * 31 | 0; x.fillStyle = `rgb(${k},${k - 6},${k - 14})`; x.fillRect(0, i * 32, w, 32); x.strokeStyle = 'rgba(110,60,30,.16)'; x.lineWidth = 1.5; for (let q = 0; q < 3; q++) { const y = i * 32 + 6 + q * 9; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + r() * 6 - 3, w * 0.6, y + r() * 6 - 3, w, y); x.stroke(); } x.fillStyle = 'rgba(60,26,30,.5)'; x.fillRect(0, i * 32 + 30, w, 2); const s = r() * w; x.fillRect(s, i * 32, 2, 32); } })
  };
})();

const _wm = worldMaterials;
worldMaterials = function (night) {
  const id = night ? 'obN' : 'ob'; if (G[id]) return G[id];
  const base = _wm(false), P = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  const M = (map, defs, extra) => { const m = new THREE.MeshToonMaterial(Object.assign({ vertexColors: true, map, gradientMap: G.grad }, P, extra)); m.defines = Object.assign({}, m.defines, ...(defs || []).map(d => ({ [d]: '' }))); return m; };
  const R = Object.assign({}, base);
  const wet = night ? ['WETTISH'] : [];
  Object.assign(R, { plain: M(null), roof: M(OBTEX.roof(), wet), paving: M(OBTEX.paving(), ['SLABS', ...wet]), grass: M(OBTEX.grass(), ['GRASS']), leaf: M(OBTEX.leaf()), tile: M(OBTEX.tile()), brick: M(OBTEX.brick()), asphalt: M(OBTEX.asphalt(), wet), wood: M(OBTEX.wood()),
    sand: M(base.sand.map), stone: M(base.stone.map), rail: M(null, ['POP']), ceil: M(OBTEX.tile()), vault: M(OBTEX.brick()), crown: M(OBTEX.leaf()), cloth: M(null, null, { side: THREE.DoubleSide }),
    skin: M(null, ['POP']) });
  R.ceil.emissive.set('#241d3e'); R.vault.emissive.set('#101f24');   // a ceiling lit from below never goes fully black
  R.ceil.userData.noCast = R.vault.userData.noCast = true; R.wall = FAC.get('flat', night);
  for (const s of FAC.styles) R['fac:' + s] = null;
  R.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  R.glass = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  R.water = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.86, depthWrite: false }); R.water.defines = { WATER: '' };
  R.waterTex = base.waterTex;
  // façade sheets are made the first time a world asks for them
  return G[id] = new Proxy(R, { get(t, k) { if (typeof k === 'string') { if (k.startsWith('fac:')) return t[k] || (t[k] = FAC.get(k.slice(4), night)); if (k.startsWith('shops')) return t[k] || (t[k] = FAC.shops(night, +k.slice(5) || 0)); } return t[k]; } });
};

// ---------- raw geometry into the batch ----------
const _qn = V3(), _qa = V3(), _qb = V3(), _qc = new THREE.Color();
// a quad a-b-c-d (counter-clockwise from outside) with its own texture coordinates
function bQuad(B, kind, a, b, c, d, uv, color, col2 = null) {
  _qa.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _qb.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); _qn.crossVectors(_qa, _qb).normalize();
  const k = B.bucket(kind, (a[0] + c[0]) / 2, (a[2] + c[2]) / 2), c1 = new THREE.Color(color), c2 = col2 ? new THREE.Color(col2) : c1;
  for (const [p, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) { k.pos.push(p[0], p[1], p[2]); k.nor.push(_qn.x, _qn.y, _qn.z); const cc = i > 1 ? c2 : c1; k.col.push(cc.r, cc.g, cc.b); k.uv.push(uv[i][0], uv[i][1]); }
}
// black shell and corner lines for a box, without drawing the box itself
function boxInk(B, x0, y0, z0, x1, y1, z1, t = 0.14, lines = true) {
  const g = new THREE.BoxGeometry(x1 - x0 + 2 * t, y1 - y0 + 2 * t, z1 - z0 + 2 * t).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); B.addOutline(g);
  if (!lines) return; const L = B.lines[Math.floor((x0 + x1) / 2 / CHUNK) + ',' + Math.floor((z0 + z1) / 2 / CHUNK)] ||= []; const C = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  C.forEach(([x, z], i) => { const [u, v] = C[(i + 1) % 4]; L.push(x, y0, z, x, y1, z, x, y1, z, u, y1, v); });
}
// a mesh with a colour that runs from bottom to top, lit as one round thing (tree crowns, bushes)
function bPuffs(B, kind, puffs, cx, cy, cz, lo, hi, y0, y1, ink = 0.1) {
  const c1 = new THREE.Color(lo), c2 = new THREE.Color(hi), cc = new THREE.Color(), n = V3(), v = V3();
  for (const [px, py, pz, r, sy = 1, det = 1, seed = 1] of puffs) {
    const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, k = B.bucket(kind, px, pz), op = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const w = 1 + 0.09 * Math.sin(v.x * 7 + seed * 3) * Math.cos(v.y * 6 + v.z * 5 + seed); const X = px + v.x * r * w, Y = py + v.y * r * w * sy, Z = pz + v.z * r * w;
      n.set((X - cx) * 0.55 + v.x * r * 0.6, (Y - cy) * 0.7 + v.y * r * 0.6, (Z - cz) * 0.55 + v.z * r * 0.6).normalize();
      k.pos.push(X, Y, Z); k.nor.push(n.x, n.y, n.z); cc.copy(c1).lerp(c2, U.clamp((Y - y0) / (y1 - y0), 0, 1)); k.col.push(cc.r, cc.g, cc.b); k.uv.push((X + Z * 0.6) / 4, (Y + Z * 0.4) / 4);
      if (ink) op.push(X + v.x * ink, Y + v.y * ink, Z + v.z * ink);
    }
    if (ink) { const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(op, 3)); B.addOutline(og); }
  }
}

// ---------- the sky ----------
skyDome = function (p = {}) {
  const c = (a) => new THREE.Vector3(...a), g = new THREE.SphereGeometry(900, 40, 24);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, uSun: { value: V3(...(p.sun || [-0.7, 0.16, 0.45])).normalize() }, uTop: { value: c(p.top || [0.24, 0.17, 0.62]) }, uMid: { value: c(p.mid || [1.0, 0.38, 0.62]) }, uHor: { value: c(p.hor || [1.0, 0.66, 0.42]) }, uLow: { value: c(p.low || [0.55, 0.33, 0.6]) },
      uCl: { value: c(p.cloud || [1.0, 0.9, 0.84]) }, uCs: { value: c(p.cloudShade || [0.86, 0.6, 0.78]) }, uSunC: { value: c(p.sunC || [1.0, 0.95, 0.7]) }, uAmt: { value: p.cloudAmt ?? 0.55 }, uStars: { value: p.stars || 0 }, uSmile: { value: p.smile || 0 }, uSize: { value: p.sunSize || 0.075 }, uCalm: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uT, uAmt, uStars, uSmile, uSize, uCalm; uniform vec3 uSun, uTop, uMid, uHor, uLow, uCl, uCs, uSunC;
      float h(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
      // a bank of clouds: heaps of round puffs on a flat base
      vec2 bank(float az, float el, float n, float base, float size, float seed){ float x = az/6.28318*n, i = floor(x), d = 9., dl = 9., sd = sin(atan(uSun.z,uSun.x)-az) > 0. ? 1. : -1.;
        for (int k=-1;k<=1;k++) { float c = i+float(k), cm = mod(c, n); if (h(vec2(cm,seed)) > uAmt) continue; float w = .55+.65*h(vec2(cm,seed+1.)), b = base+(h(vec2(cm,seed+2.))-.5)*size*.8;
          for (int j=0;j<5;j++) { float t = (float(j)-2.)/2., r = size*(.62-.38*t*t)*w*(.75+.5*h(vec2(cm,seed+float(j)*3.7+5.))); vec2 q = vec2((x-c-.5-t*.42*w)*size*2.1, el-b-r*.35); float e = max(length(q)-r, (b-.004-el)*2.); d = min(d, e); dl = min(dl, length(q-vec2(.20*sd,.26)*r)-r*.84); } }
        return vec2(d, dl); }
      void main(){
        vec3 P = normalize(vP); float el = P.y; vec3 c = el > 0. ? mix(uMid, uTop, smoothstep(.10,.62,el)) : uLow; c = mix(c, uHor, (1.-smoothstep(0.,.20,abs(el)))*.92);
        float d = distance(P, uSun), glow = 0.; c += uSunC*.30*exp(-d*3.2)*(1.-uStars*.6);
        if (uStars > 0. && el > 0.) { vec2 q = vec2(atan(P.z,P.x)*60., el*95.); vec2 i = floor(q); float s = h(i); vec2 o = vec2(h(i+3.),h(i+9.))*.6+.2; float tw = .6+.4*sin(uT*2.+s*40.); c += vec3(.9,.92,1.)*step(.965,s)*smoothstep(.12,.02,length(fract(q)-o))*tw*uStars*smoothstep(.05,.25,el); }
        float disc = 1.-smoothstep(uSize-.003,uSize+.001,d);
        vec3 sc = uSunC;
        if (uSmile > 0. && d < uSize*1.1) { vec3 r = normalize(cross(vec3(0.,1.,0.), uSun)), u = cross(uSun, r); vec2 q = vec2(-dot(P,r), dot(P,u))/uSize; float cr = step(.72, h(floor(q*3.+7.))); sc -= .07*cr*step(.3,h(floor(q*3.)));
          float e = step(length((q-vec2(-.33,.22))/vec2(.09,.16)),1.)+step(length((q-vec2(.33,.22))/vec2(.09,.16)),1.); float a = length(q-vec2(0.,.05)); e += step(abs(a-.55),.055)*step(q.y,-.13); sc = mix(sc, vec3(.18,.62,.50), clamp(e,0.,1.)*uSmile*(.75+.25*step(.04,fract(uT*.7)))); }
        c = mix(c, sc, disc); glow = disc*(.8-.62*uSmile); c = mix(c, uSunC, (1.-smoothstep(uSize*1.35,uSize*1.4,d))*(1.-disc)*.22);
        if (uAmt > 0. && el > -.02) { float az = atan(P.z,P.x);
          for (int l=0;l<3;l++) { float L = float(l); vec2 k = bank(az+uT*(.0012+.0007*L), el, 11.+L*5., .30-L*.10, .15-L*.035, 3.+L*17.);
            if (k.x < .002) { float lit = smoothstep(.0015,-.0015,k.y); vec3 cc = mix(uCs, uCl, lit); cc = mix(cc, uHor, .18+.20*L); float a = smoothstep(.0015,-.0015,k.x)*.95; c = mix(c, cc, a); glow *= 1.-a; } } }
        float L = dot(c, vec3(.3,.59,.11)); c = mix(c, mix(vec3(L), c, .30)*vec3(.95,1.,.99)*.92+.05, uCalm); gl_FragColor = vec4(c, glow); }` });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = -10; mesh.frustumCulled = false; return mesh;
};

// ---------- the wrapped kit ----------
const _makeKit = makeKit;
makeKit = function (meta) {
  const B = new StaticBatch(), CELL = meta.cell || 64, lights = [], K = _makeKit(Object.assign({}, meta, { batch: B })), { W } = K, scene = K.scene, night = !!meta.night;
  B.bucket = function (name, x, z) { const c = name === 'outline' ? CELL : CELL, key = name + '|' + Math.floor(x / c) + ',' + Math.floor(z / c); return this.buckets[key] || (this.buckets[key] = { name, pos: [], nor: [], col: [], uv: [] }); };
  W.lights = lights; const flat = { outlineT: 0, edges: false };
  const light = K.light = (x, z, r, c, k = 1) => { lights.push({ x, z, r, c, k }); };
  // anything that glows lights what is under it
  const _bb = B.box.bind(B);
  B.box = (x0, y0, z0, x1, y1, z1, color, kind = 'plain', o) => { _bb(x0, y0, z0, x1, y1, z1, color, kind, o);
    if (kind === 'glow' && !(o && o.dark) && night) { const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0), h = Math.min(y0, y1); if (h > 1.2) { const n = Math.max(1, Math.round(Math.max(w, d) / 14)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; light(w > d ? U.lerp(x0, x1, t) : (x0 + x1) / 2, w > d ? (z0 + z1) / 2 : U.lerp(z0, z1, t), Math.min(17, 5 + h * 0.62), color, 0.85); } } } };
  // (in the shared kit r2 is the radius at the foot, so every cone stood on its tip; here it is the radius at the top)
  const _cyl = K.cyl; K.cyl = (x, y0, z, r, h, color, o = {}) => o.r2 === undefined ? _cyl(x, y0, z, r, h, color, o) : _cyl(x, y0, z, o.r2, h, color, Object.assign({}, o, { r2: r }));
  const _badd = B.add.bind(B); B.add = (geo, m, color, kind, o) => _badd(geo, m, color, kind, kind === 'grass' ? Object.assign({}, o, { edges: false }) : o);
  // rails keep their colour in the calm city
  const _rail = K.rail; K.rail = (pts, o = {}) => _rail(pts, Object.assign({ mat: o.kind === 'cable' || o.dull ? undefined : 'rail' }, o));
  // (a box said to be a building gets a proper front as well)
  const _kbox = K.box; K.box = (x0, y0, z0, x1, y1, z1, color, kind = 'plain', o = {}) => kind === 'building' ? K.bld(x0, z0, x1, z1, y1, color, o.roofColor, undefined, y0, { plain: true, tag: o.tag }) : _kbox(x0, y0, z0, x1, y1, z1, color, kind, o);
  const quad = K.quad = (kind, a, b, c, d, uv, col, c2) => bQuad(B, kind, a, b, c, d, uv, col, c2);

  // a front with storeys that fit the wall. side: 0 -z, 1 +x, 2 +z, 3 -x
  K.front = (side, x0, y0, z0, x1, y1, z1, color, style, { bay = 3.1, storey = 3.3, seed = 0, kind = 'fac:' + style } = {}) => {
    const w = side % 2 ? z1 - z0 : x1 - x0, nb = Math.max(1, Math.round(w / bay)), nf = kind.startsWith('shops') ? 1 : Math.max(1, Math.round((y1 - y0) / storey));
    const P = [[[x1, z0], [x0, z0]], [[x1, z1], [x1, z0]], [[x0, z1], [x1, z1]], [[x0, z0], [x0, z1]]][side], u0 = (seed % 8) / 8, sheets = kind.startsWith('shops');
    // long walls are cut into lengths, so the camera can skip what it can't see
    const cuts = Math.max(1, Math.round(nb / 14)); for (let i = 0; i < cuts; i++) { const a = Math.round(nb * i / cuts) / nb, b = Math.round(nb * (i + 1) / cuts) / nb, [p, q] = P, L = (t) => [U.lerp(p[0], q[0], t), U.lerp(p[1], q[1], t)], [ax, az] = L(a), [bx, bz] = L(b), v0 = sheets ? 1 : (seed * 3 % 8) / 8 + nf / 8, v1 = sheets ? 0 : (seed * 3 % 8) / 8;
      quad(kind, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [[u0 + a * nb / 8, v0], [u0 + b * nb / 8, v0], [u0 + b * nb / 8, v1], [u0 + a * nb / 8, v1]], color); }
  };
  const lighter = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color(k > 0 ? '#ffffff' : '#1a1230'), Math.abs(k)).getHexString();
  // a building. o: { style, ground (street level: shops go there), shops (sheet, or false), roofKit, balconies, plain, open:[sides] }
  K.bld = (x0, z0, x1, z1, top, color, roof, trim = '#14101f', base = STREET, o = {}) => {
    const seed = Math.abs(Math.round(x0 * 7 + z0 * 13 + top * 3)) % 997, r = U.rng(seed + 5), H = top - base;
    const style = o.style || ['flat', 'strip', 'flat', 'pier', 'brick'][seed % 5], g = o.ground, shopH = 4.4, hasShops = g !== undefined && o.shops !== false && top - g > 7, y0 = hasShops ? g + shopH : base;
    for (let s = 0; s < 4; s++) { if (o.open && !o.open.includes(s)) { continue; }
      K.front(s, x0, y0, z0, x1, top, z1, color, style, { seed: seed + s * 3, bay: style === 'pier' ? 3.4 : 3.1 });
      if (hasShops) K.front(s, x0, g, z0, x1, g + shopH, z1, color, style, { seed: seed + s * 5, kind: 'shops' + (o.shops || seed % 2), bay: 5.2 }); }
    quad('roof', [x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0], [[x0 / 8, z1 / 8], [x1 / 8, z1 / 8], [x1 / 8, z0 / 8], [x0 / 8, z0 / 8]], roof || color);
    boxInk(B, x0, base, z0, x1, top, z1, 0.14);
    // cornice in two steps, a string course over the shops, stone corners
    const c1 = trim === '#14101f' ? lighter(color, -0.45) : trim, ledge = lighter(color, 0.35);
    B.box(x0 - 0.34, top - 0.55, z0 - 0.34, x1 + 0.34, top - 0.08, z1 + 0.34, c1, 'plain', { outlineT: 0.05, edges: false });
    B.box(x0 - 0.18, top - 1.0, z0 - 0.18, x1 + 0.18, top - 0.55, z1 + 0.18, ledge, 'plain', flat);
    if (hasShops) { B.box(x0 - 0.3, g + shopH - 0.12, z0 - 0.3, x1 + 0.3, g + shopH + 0.28, z1 + 0.3, ledge, 'plain', { outlineT: 0.04, edges: false }); }
    if (style !== 'strip' && H < 80) for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) B.box(x - 0.22, y0, z - 0.22, x + 0.22, top - 1, z + 0.22, ledge, 'plain', flat);
    // balconies on the storeys you can see from the ground
    if (style === 'flat' && o.balconies !== false && !o.plain) { const ys = hasShops ? g + shopH : top - 3.3 * Math.min(4, Math.floor(H / 3.3)), n = Math.max(1, Math.round((top - ys) / 3.3)), fh = (top - ys) / n;
      for (let s = 0; s < 4; s++) { if (o.open && !o.open.includes(s)) continue; const w = s % 2 ? z1 - z0 : x1 - x0, nb = Math.max(1, Math.round(w / 3.1)), bw = w / nb;
        for (let f = 0; f < Math.min(n, 4); f++) for (let b = 1; b < nb - 1; b++) { if (r() > 0.13) continue; const t = (b + 0.5) * bw, y = ys + f * fh + 0.12, d = 0.95, hw = 1.25; const [bx0, bz0, bx1, bz1] = s === 0 ? [x0 + t - hw, z0 - d, x0 + t + hw, z0] : s === 2 ? [x0 + t - hw, z1, x0 + t + hw, z1 + d] : s === 1 ? [x1, z0 + t - hw, x1 + d, z0 + t + hw] : [x0 - d, z0 + t - hw, x0, z0 + t + hw];
          B.box(bx0, y - 0.18, bz0, bx1, y, bz1, ledge, 'plain', { outlineT: 0.03, edges: false }); const rc = lighter(color, -0.3);
          const e = 0.06; if (s % 2 === 0) { const zz = s ? bz1 : bz0; B.box(bx0, y + 0.75, zz - e, bx1, y + 0.87, zz + e, rc, 'plain', flat); for (let q = 0; q <= 6; q++) B.box(bx0 + (bx1 - bx0) * q / 6 - 0.03, y, zz - 0.03, bx0 + (bx1 - bx0) * q / 6 + 0.03, y + 0.78, zz + 0.03, rc, 'plain', flat); }
          else { const xx = s === 1 ? bx1 : bx0; B.box(xx - e, y + 0.75, bz0, xx + e, y + 0.87, bz1, rc, 'plain', flat); for (let q = 0; q <= 6; q++) B.box(xx - 0.03, y, bz0 + (bz1 - bz0) * q / 6 - 0.03, xx + 0.03, y + 0.78, bz0 + (bz1 - bz0) * q / 6 + 0.03, rc, 'plain', flat); }
          if (r() < 0.6) bPuffs(B, 'crown', [[(bx0 + bx1) / 2 + (r() - 0.5), y + 0.45, (bz0 + bz1) / 2, 0.42, 1, 0]], (bx0 + bx1) / 2, y + 0.4, (bz0 + bz1) / 2, '#2f8a58', '#7fd07a', y, y + 1, 0.03); } } }
    // roofs nobody rides on: a parapet, tanks, huts, aerials
    if (o.roofKit) { const p = 0.9; for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.4], [x0, z1 - 0.4, x1, z1], [x0, z0, x0 + 0.4, z1], [x1 - 0.4, z0, x1, z1]]) B.box(a, top, b, c, top + p, d, c1, 'plain', { outlineT: 0.05, edges: false });
      const n = Math.min(7, Math.round((x1 - x0) * (z1 - z0) / 260)); for (let i = 0; i < n; i++) { const x = U.lerp(x0 + 3.5, x1 - 3.5, r()), z = U.lerp(z0 + 3.5, z1 - 3.5, r()), k = r(); if (x1 - x0 < 9 || z1 - z0 < 9) break;
        if (k < 0.3) { B.box(x - 2, top, z - 1.6, x + 2, top + 2.8, z + 1.6, ledge, 'plain', { outlineT: 0.07 }); B.box(x - 2.2, top + 2.8, z - 1.8, x + 2.2, top + 3.1, z + 1.8, c1, 'plain', flat); }
        else if (k < 0.55) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(x + a - 0.1, top, z + b - 0.1, x + a + 0.1, top + 2, z + b + 0.1, '#4a3a5a', 'plain', flat); K.cyl(x, top + 2, z, 1.7, 2.6, lighter(roof || color, 0.1), { seg: 12, outline: 0.07 }); K.cyl(x, top + 4.6, z, 1.9, 1.1, c1, { seg: 12, outline: 0.05, r2: 0.1 }); }
        else if (k < 0.8) { B.box(x - 1.2, top, z - 0.9, x + 1.2, top + 1.1, z + 0.9, '#e9e4f5', 'plain', { outlineT: 0.05 }); K.cyl(x, top + 1.1, z, 0.65, 0.12, '#3a3550', { seg: 10, outline: 0 }); }
        else { K.cyl(x, top, z, 0.09, 6 + r() * 4, '#5b5078', { seg: 5, outline: 0.02 }); for (let q = 0; q < 3; q++) K.rod(V3(x - 0.9 + q * 0.15, top + 3.4 + q * 1.1, z), V3(x + 0.9 - q * 0.15, top + 3.4 + q * 1.1, z), 0.04, '#5b5078', 0.01); } } }
    W.boxes.push({ x0, y0: base, z0, x1, y1: top, z1, tag: o.tag });
  };

  // a round tree: forked trunk, a crown of puffs lit as one, darker underneath
  K.tree = (x, z, base = 0, { h = 3.2, r = 2.3, color = '#3fbf6a', trunk = '#8a5a3c', collide = true, top = null, blossom = false } = {}) => {
    const s = Math.abs(Math.round(x * 31 + z * 17)), R = U.rng(s + 3), th = h + r * 0.5, lean = (R() - 0.5) * 0.35;
    K.rod(V3(x, base, z), V3(x + lean * 0.5, base + th * 0.62, z), 0.3 + r * 0.035, trunk, 0.045); K.cyl(x, base, z, 0.62, 0.35, trunk, { seg: 7, outline: 0.04, r2: 0.34 });
    for (let i = 0; i < 3; i++) { const a = R() * 6.3; K.rod(V3(x + lean * 0.45, base + th * 0.55, z), V3(x + Math.cos(a) * r * 0.55, base + th * 1.02, z + Math.sin(a) * r * 0.55), 0.15, trunk, 0.03); }
    const cy = base + h + r * 0.62, P = [[x + lean, cy + r * 0.28, z, r * 0.82, 0.92, 2, s % 7]], n = r > 2.6 ? 8 : 6; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * 0.5, q = 0.62 + R() * 0.14; P.push([x + Math.cos(a) * r * q, cy - r * 0.12 + (i % 2) * r * 0.26, z + Math.sin(a) * r * q, r * (0.46 + R() * 0.12), 0.9, 1, i + s % 5]); }
    const hi = lighter(color, 0.24), lo = '#' + new THREE.Color(color).multiply(new THREE.Color(0.42, 0.6, 0.72)).getHexString(); bPuffs(B, 'crown', P, x, cy - r * 0.35, z, lo, hi, cy - r * 0.75, cy + r * 1.05, 0.07);
    if (blossom) for (let i = 0; i < 16; i++) { const a = R() * 6.3, e = R() * 1.2 - 0.2, d = r * 1.06; K.dot(x + Math.cos(a) * Math.cos(e) * d, cy + Math.sin(e) * d * 0.9, z + Math.sin(a) * Math.cos(e) * d, 0.22, blossom); }
    if (collide) W.boxes.push({ x0: x - 0.4, y0: base, z0: z - 0.4, x1: x + 0.4, y1: base + h, z1: z + 0.4, tag: 'tree' });
    W.camBoxes.push({ x0: x - r * 1.1, y0: base + h - r * 0.2, z0: z - r * 1.1, x1: x + r * 1.1, y1: base + h + r * 1.5, z1: z + r * 1.1 });
    if (top) W.boxes.push({ x0: x - top, y0: base + h + r * 0.4, z0: z - top, x1: x + top, y1: base + h + r * 1.5, z1: z + top, tag: 'canopy' });
  };
  // a flower head, a berry: eight faces are plenty
  K.dot = (x, y, z, r, color, kind = 'plain') => B.add(new THREE.OctahedronGeometry(r, 0), new THREE.Matrix4().makeTranslation(x, y, z), color, kind, { outlineT: 0, edges: false });
  K.bush = (x, z, base, r, color = '#3fa862', o = {}) => { const s = Math.abs(Math.round(x * 13 + z * 29)), R = U.rng(s + 1), P = [[x, base + r * 0.55, z, r * 0.8, 0.9, 1, 1]]; for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(); P.push([x + Math.cos(a) * r * 0.55, base + r * 0.36, z + Math.sin(a) * r * 0.55, r * 0.58, 0.85, 0, i]); }
    bPuffs(B, 'crown', P, x, base, z, '#' + new THREE.Color(color).multiply(new THREE.Color(0.45, 0.62, 0.72)).getHexString(), lighter(color, 0.22), base, base + r * 1.3, 0.05); if (o.flowers) for (let i = 0; i < 9; i++) { const a = R() * 6.3, d = r * (0.5 + R() * 0.45); K.dot(x + Math.cos(a) * d, base + r * (1.2 - d / r * 0.55), z + Math.sin(a) * d, 0.15, o.flowers); } };
  // hedge: a clipped box with a leafy top edge
  K.hedge = (x0, z0, x1, z1, h = 3.5, color = '#3a9a5c', o = {}) => {
    const lo = '#' + new THREE.Color(color).multiply(new THREE.Color(0.5, 0.66, 0.72)).getHexString(), hi = lighter(color, 0.16);
    for (const [a, b] of [[[x1, z0], [x0, z0]], [[x1, z1], [x1, z0]], [[x0, z1], [x1, z1]], [[x0, z0], [x0, z1]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 40)); for (let i = 0; i < n; i++) { const p = (t) => [U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t)], [ax, az] = p(i / n), [bx, bz] = p((i + 1) / n); quad('leaf', [ax, 0, az], [bx, 0, bz], [bx, h, bz], [ax, h, az], [[L * i / n / 4, 0], [L * (i + 1) / n / 4, 0], [L * (i + 1) / n / 4, h / 4], [L * i / n / 4, h / 4]], lo, hi); } }
    quad('leaf', [x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [[x0 / 4, z1 / 4], [x1 / 4, z1 / 4], [x1 / 4, z0 / 4], [x0 / 4, z0 / 4]], hi); boxInk(B, x0, 0, z0, x1, h, z1, 0.1);
    const R = U.rng(Math.abs(Math.round(x0 * 3 + z0 * 5)) + 2), w = x1 - x0, d = z1 - z0, n = Math.round(Math.max(w, d) / 2.6); if (o.puffs !== false) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, X = w > d ? U.lerp(x0, x1, t) : U.lerp(x0 + 0.7, x1 - 0.7, R()), Z = w > d ? U.lerp(z0 + 0.7, z1 - 0.7, R()) : U.lerp(z0, z1, t); bPuffs(B, 'crown', [[X, h - 0.12, Z, 0.62 + R() * 0.45, 0.55, 0, i]], X, h - 0.5, Z, color, hi, h - 0.4, h + 0.4, 0.05); }
    if (o.collide !== false) W.boxes.push({ x0, y0: 0, z0, x1, y1: h, z1, tag: 'hedge' });
  };
  // tufts of grass and flowers, scattered where nothing stands
  K.meadow = (area, n, { seed = 5, flowers = ['#ff5c9a', '#ffd23f', '#ffffff', '#8fb4ff'], avoid = [], y = 0, green = ['#5fb65a', '#79c95f'] } = {}) => { const R = U.rng(seed); let k = 0, tries = 0;
    while (k < n && tries++ < n * 8) { const x = U.lerp(area[0], area[2], R()), z = U.lerp(area[1], area[3], R()); if (avoid.some(([a, b, c, d]) => x > a - 0.4 && x < c + 0.4 && z > b - 0.4 && z < d + 0.4)) continue; if (W.boxes.some(b => b.y1 > y + 0.05 && b.y0 < y + 0.6 && x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3)) continue; k++;
      const c = green[R() * green.length | 0], h = 0.28 + R() * 0.3, fl = R() < 0.32 ? flowers[R() * flowers.length | 0] : null;
      for (let q = 0; q < 3; q++) { const a = R() * 6.3, w = 0.07, l = 0.12 + R() * 0.12, X = x + (R() - 0.5) * 0.3, Z = z + (R() - 0.5) * 0.3, tx = X + Math.cos(a) * l, tz = Z + Math.sin(a) * l, px = -Math.sin(a) * w, pz = Math.cos(a) * w; const b = B.bucket('cloth', X, Z), cc = new THREE.Color(c), cd = cc.clone().multiplyScalar(0.62); for (const [vx, vy, vz, e] of [[X + px, y, Z + pz, cd], [X - px, y, Z - pz, cd], [tx, y + h, tz, cc]]) { b.pos.push(vx, vy, vz); b.nor.push(0, 1, 0); b.col.push(e.r, e.g, e.b); b.uv.push(0, 0); } }
      if (fl) K.dot(x, y + h + 0.08, z, 0.12 + R() * 0.05, fl); } };
  K.bed = (x0, z0, x1, z1, h = 0.35, cols = ['#ff5c9a', '#ffffff', '#ffd23f'], y = 0) => { K.box(x0, y, z0, x1, y + h, z1, '#c9b8d8', 'paving', { outlineT: 0.05 }); B.box(x0 + 0.25, y + h, z0 + 0.25, x1 - 0.25, y + h + 0.05, z1 - 0.25, '#6a4a44', 'plain', flat); const R = U.rng(Math.abs(x0 * 5 + z0 * 7 | 0) + 1), a = (x1 - x0) * (z1 - z0), n = Math.min(90, Math.round(a * 2.2));
    for (let i = 0; i < n; i++) { const x = U.lerp(x0 + 0.45, x1 - 0.45, R()), z = U.lerp(z0 + 0.45, z1 - 0.45, R()), hh = 0.25 + R() * 0.2; B.box(x - 0.03, y + h, z - 0.03, x + 0.03, y + h + hh, z + 0.03, '#4f9a55', 'plain', flat); K.dot(x, y + h + hh, z, 0.19 + R() * 0.07, cols[Math.floor((x - x0) / (x1 - x0) * cols.length)]); } };
  // lamp post: a fluted foot, a crossbar, a warm globe that lights the ground at night
  K.lamp = (x, z, base = 0, o = {}) => { const h = o.h || 4.2, c = o.color || '#3a3558', g = o.glow || '#fff0c0'; K.cyl(x, base, z, 0.24, 0.5, c, { outline: 0.03, seg: 8, r2: 0.15 }); K.cyl(x, base + 0.5, z, 0.085, h - 0.5, c, { outline: 0.025, seg: 6 }); K.cyl(x, base + h - 0.16, z, 0.22, 0.16, c, { outline: 0.02, seg: 8 }); K.sphere(x, base + h + 0.26, z, 0.36, g, { kind: 'glow', outline: 0.035, seg: 10 }); K.cyl(x, base + h + 0.56, z, 0.16, 0.14, c, { outline: 0.02, seg: 8, r2: 0.04 });
    if (night) light(x, z, 9.5, g, 0.9); W.boxes.push({ x0: x - 0.15, y0: base, z0: z - 0.15, x1: x + 0.15, y1: base + h, z1: z + 0.15, tag: 'lamp' }); };
  const _neon = K.neon; K.neon = (lines, x, y, z, w, h, rotY, o = {}) => { if (night) { const c = (o.colors || [PAL.magenta])[0], out = Math.min(5, 1.4 + y * 0.3); light(x + Math.sin(rotY) * out, z + Math.cos(rotY) * out, Math.min(13, 4 + w * 0.55 + y * 0.15), c, 0.75); } const m = _neon(lines, x, y, z, w, h, rotY, o); m.userData.noShadow = true; return m; };
  // things you use, and people: always in colour
  for (const k of ['relays', 'tapes', 'pads', 'lift', 'shutter']) { const f = K[k]; K[k] = (a) => Look.pop(() => f(a)); }

  // ---------- furniture ----------
  const plain0 = { outlineT: 0, edges: false }, _cr = (c, k) => lighter(c, k);
  const rbox = (cx, cy, cz, w, h, d, yaw, color, kind = 'plain', o = { outlineT: 0.03, edges: false }) => B.add(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeRotationY(yaw).setPosition(cx, cy, cz), color, kind, o); K.rbox = rbox;
  K.bench = (x, z, alongX = true, base = 0, color = '#c9824a', rail = true) => { const hw = 2, hd = 0.4, [x0, x1, z0, z1] = alongX ? [x - hw, x + hw, z - hd, z + hd] : [x - hd, x + hd, z - hw, z + hw];
    for (let i = 0; i < 3; i++) { const q = -hd + 0.04 + i * 0.26; if (alongX) B.box(x0, base + 0.4, z + q, x1, base + 0.5, z + q + 0.22, color, 'wood', { outlineT: 0.03, edges: false }); else B.box(x + q, base + 0.4, z0, x + q + 0.22, base + 0.5, z1, color, 'wood', { outlineT: 0.03, edges: false }); }
    for (const s of [-1, 0, 1]) { const lx = alongX ? x + s * (hw - 0.3) : x, lz = alongX ? z : z + s * (hw - 0.3), a = alongX ? 0 : Math.PI / 2; rbox(lx, base + 0.36, lz, 0.1, 0.08, 0.86, a, '#3a3558'); for (const t of [-1, 1]) rbox(lx + (alongX ? 0 : t * 0.3), base + 0.17, lz + (alongX ? t * 0.3 : 0), 0.1, 0.34, 0.1, a, '#3a3558'); }
    W.boxes.push({ x0, y0: base, z0, x1, y1: base + 0.5, z1, tag: 'bench' });
    if (rail) K.rail(alongX ? [[x0 + 0.1, base + 0.52, z], [x1 - 0.1, base + 0.52, z]] : [[x, base + 0.52, z0 + 0.1], [x, base + 0.52, z1 - 0.1]], { hidden: true }); };
  // a flat path following a line, with a kerb
  K.path = (pts, w, color = '#e6d8c4', o = {}) => { const P = fillet(pts.map(p => V3(p[0], 0, p[1])), o.round ?? 6, false), y = o.y ?? 0.022, hw = w / 2; let L = 0;
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], n0 = P[Math.max(0, i - 1)], n1 = P[Math.min(P.length - 1, i + 2)], pa = Math.atan2(b.x - n0.x, b.z - n0.z), pb = Math.atan2(n1.x - a.x, n1.z - a.z), ca = Math.cos(pa), sa = Math.sin(pa), cb = Math.cos(pb), sb = Math.sin(pb), d = a.distanceTo(b); if (d < 1e-3) continue;
      const strip = (o0, o1, yy, c, k) => quad(k, [a.x + ca * o0, yy, a.z - sa * o0], [a.x + ca * o1, yy, a.z - sa * o1], [b.x + cb * o1, yy, b.z - sb * o1], [b.x + cb * o0, yy, b.z - sb * o0], [[o0 / 4, L / 4], [o1 / 4, L / 4], [o1 / 4, (L + d) / 4], [o0 / 4, (L + d) / 4]], c); strip(hw, -hw, y, color, o.kind || 'sand'); if (o.kerb !== false) { strip(-hw + 0.02, -hw - 0.2, y + 0.012, o.kerbColor || '#cbb9ce', 'plain'); strip(hw + 0.2, hw - 0.02, y + 0.012, o.kerbColor || '#cbb9ce', 'plain'); } L += d; } };
  // a flat ring or disc let into the ground
  K.inlay = (x, z, r0, r1, color, kind = 'paving', y = 0.045, seg = 48) => { for (let i = 0; i < seg; i++) { const a = i / seg * 6.28318, b = (i + 1) / seg * 6.28318, P = (r, t) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r], u = ([X, , Z]) => [X / 4, Z / 4], q = [P(r0, a), P(r0, b), P(r1, b), P(r1, a)]; quad(kind, q[0], q[1], q[2], q[3], q.map(u), color); } };
  // flags on a string
  K.bunting = (a, b, { sag = 0.7, cols = ['#ff5c8a', '#ffd23f', '#5fc8e8', '#8fd06a', '#ffffff'], size = 0.42, step = 0.62 } = {}) => { const A = V3(...a), D = V3().subVectors(V3(...b), A), L = D.length(), n = Math.max(3, Math.round(L / step)), at2 = (t) => V3().copy(A).addScaledVector(D, t).add(V3(0, -4 * sag * t * (1 - t), 0)), nx = -D.z / L, nz = D.x / L;
    for (let i = 0; i < n; i++) { const p = at2(i / n), q = at2((i + 1) / n), m = at2((i + 0.5) / n), c = new THREE.Color(cols[i % cols.length]), k = B.bucket('cloth', m.x, m.z); for (const v of [p, V3(m.x + nx * 0.05, m.y - size, m.z + nz * 0.05), q]) { k.pos.push(v.x, v.y, v.z); k.nor.push(nx, 0.3, nz); k.col.push(c.r, c.g, c.b); k.uv.push(0, 0); } } B.addOutline(tubeGeo(Array.from({ length: 9 }, (_, i) => at2(i / 8)).reverse(), 0.03, 4)); };
  // a notice on two posts
  K.sign = (lines, x, z, w, h, rotY, o = {}) => { const y = o.y ?? 1.1, b = o.base ?? 0, c = Math.cos(rotY), s = Math.sin(rotY); rbox(x - s * 0.06, b + y + h / 2, z - c * 0.06, w + 0.16, h + 0.16, 0.08, rotY, o.frame || '#4a3f6a'); for (const t of [-1, 1]) K.cyl(x + c * t * (w / 2 - 0.25) - s * 0.1, b, z - s * t * (w / 2 - 0.25) - c * 0.1, 0.07, y + 0.1, '#4a3f6a', { outline: 0.02, seg: 6 }); K.poster(lines, x, b + y + h / 2, z, w, h, rotY, Object.assign({ bg: PAL.mint, smiley: false, w: 512, h: Math.round(512 * h / w) }, o)); };
  K.bin = (x, z, y = 0, c = '#4a8a78') => { K.cyl(x, y, z, 0.32, 0.85, c, { outline: 0.03, seg: 10, r2: 0.37 }); K.cyl(x, y + 0.85, z, 0.4, 0.09, _cr(c, -0.35), { outline: 0.02, seg: 10 }); W.boxes.push({ x0: x - 0.35, y0: y, z0: z - 0.35, x1: x + 0.35, y1: y + 0.94, z1: z + 0.35, tag: 'prop' }); };
  K.parasol = (x, z, y = 0, c = '#ff5c8a', r = 1.7) => { K.cyl(x, y, z, 0.05, 2.5, '#efe6f6', { outline: 0.015, seg: 6 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832, k = B.bucket('cloth', x, z), cc = new THREE.Color(i % 2 ? '#fffaf0' : c), n = V3(Math.cos((a + b) / 2) * 0.5, 0.86, Math.sin((a + b) / 2) * 0.5); for (const v of [[x, y + 2.85, z], [x + Math.cos(b) * r, y + 2.25, z + Math.sin(b) * r], [x + Math.cos(a) * r, y + 2.25, z + Math.sin(a) * r]]) { k.pos.push(...v); k.nor.push(n.x, n.y, n.z); k.col.push(cc.r, cc.g, cc.b); k.uv.push(0, 0); } }
    K.cyl(x, y + 0.66, z, 0.55, 0.06, '#fffaf0', { outline: 0.02, seg: 14 }); for (const a of [0.4, 2.5, 4.6]) { const X = x + Math.cos(a) * 1.0, Z = z + Math.sin(a) * 1.0; K.cyl(X, y, Z, 0.24, 0.42, _cr(c, -0.15), { outline: 0.02, seg: 8 }); } W.boxes.push({ x0: x - 0.5, y0: y, z0: z - 0.5, x1: x + 0.5, y1: y + 0.72, z1: z + 0.5, tag: 'prop' }); };
  // a row of buildings, no two alike. axis 'x' or 'z' is the way the row runs; the front is on the side named by 'face'
  K.terrace = (a0, a1, b0, b1, axis, face, { seed = 1, h = [18, 30], cols = ['#e79aa8', '#a79be0', '#7cc4bc', '#ecc873', '#e8a07a', '#9aa6ea', '#dc9cbc', '#9ccaa8'], ground = 0, base = -1, styles = ['flat', 'pier', 'flat', 'strip', 'brick'], shops = undefined, jut = 1.4 } = {}) => { const R = U.rng(seed * 77 + 5); let a = a0, i = 0;
    while (a < a1 - 1) { let w = 13 + R() * 15; if (a1 - a - w < 12) w = a1 - a; const e = a + w, top = h[0] + R() * (h[1] - h[0]), back = R() * jut, c = cols[(seed + i * 3) % cols.length], [x0, z0, x1, z1] = axis === 'x' ? (face === 2 ? [a, b0, e, b1 - back] : [a, b0 + back, e, b1]) : (face === 1 ? [b0, a, b1 - back, e] : [b0 + back, a, b1, e]);
      K.bld(x0, z0, x1, z1, top, c, _cr(c, 0.25), _cr(c, -0.4), base, { style: styles[(seed + i) % styles.length], ground, shops, roofKit: true }); a = e; i++; } };

  // the Smile Tower: a real building at last, and it still turns its head
  K.smileTower = (pos, o = {}) => {
    const tw = new THREE.Group(); tw.position.copy(pos); scene.add(tw); const haze = o.haze ?? 0.42, fc = new THREE.Color(meta.env.fog[0]);
    const M = (c, win = 0) => new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(c).lerp(fc, haze) }, d: { value: new THREE.Color(c).multiplyScalar(0.62).lerp(fc, haze) }, w: { value: win }, n: { value: night ? 1 : 0 } }, vertexShader: 'varying vec3 N, P; void main(){ N = normalize(mat3(modelMatrix)*normal); P = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 N, P; uniform vec3 c, d; uniform float w, n; void main(){ float l = smoothstep(-.05,.05,dot(N,normalize(vec3(.55,.3,.6)))); vec3 k = mix(d,c,l); float g = 0.; if (w > .5 && abs(N.y) < .5) { float a = atan(P.z,P.x)*7.64; vec2 q = vec2(fract(a), fract(P.y/6.)); float s = step(.22,q.x)*step(q.x,.78)*step(.25,q.y)*step(q.y,.75); float h = fract(sin(dot(floor(vec2(a,P.y/6.)),vec2(12.9,78.2)))*43758.5); vec3 gl = mix(k*.72, vec3(1.,.86,.55), n*step(.55,h)); k = mix(k, gl, s*.9); g = s*n*step(.55,h)*.5; } gl_FragColor = vec4(k, g); }' });
    const add = (g, m, y) => { const e = new THREE.Mesh(g, m); e.position.y = y; tw.add(e); return e; }, A = M('#a58ad8', 1), T1 = M('#6f58b8'), T2 = M('#ff8fb8');
    add(new THREE.CylinderGeometry(19, 30, 26, 8), T1, 13); add(new THREE.CylinderGeometry(11, 18, 186, 8), A, 119); for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(19.5 - i * 1.25, 19.5 - i * 1.25, 2.4, 8), i % 2 ? T2 : T1, 44 + i * 30);
    add(new THREE.CylinderGeometry(20, 11, 12, 8), T1, 216); add(new THREE.CylinderGeometry(22, 20, 3, 8), T2, 223); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, r = new THREE.Mesh(new THREE.BoxGeometry(1.8, 176, 3), T1); r.position.set(Math.cos(a) * 14.4, 116, Math.sin(a) * 14.4); r.rotation.set(0, -a, 0.038); tw.add(r); }
    const faceC = canvasTex(512, 512, (x, w, h, look = [0, 0], wink = 0, beat = 0) => { x.clearRect(0, 0, w, h); x.fillStyle = PAL.yellow; x.beginPath(); x.arc(256, 256, 236 + beat * 6, 0, 7); x.fill(); x.save(); x.clip(); x.fillStyle = 'rgba(255,122,47,.38)'; x.beginPath(); x.arc(300, 300, 270, 0, 7); x.arc(226, 220, 262, 0, 7, true); x.fill('evenodd'); x.restore(); x.lineWidth = 18; x.strokeStyle = PAL.ink; x.beginPath(); x.arc(256, 256, 236 + beat * 6, 0, 7); x.stroke();
      for (const [ex, wk] of [[-90, 0], [90, wink]]) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(256 + ex, 200, 52, 64 * (1 - wk * 0.95), 0, 0, 7); x.fill(); x.lineWidth = 11; x.stroke(); if (wk < 0.5) { x.fillStyle = PAL.ink; x.beginPath(); x.arc(256 + ex + look[0] * 24, 200 + look[1] * 28, 23, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(256 + ex + look[0] * 24 + 8, 192 + look[1] * 28, 7, 0, 7); x.fill(); } }
      x.lineWidth = 21; x.lineCap = 'round'; x.beginPath(); x.arc(256, 270, 130, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); x.fillStyle = 'rgba(255,90,140,.5)'; for (const c of [-160, 160]) { x.beginPath(); x.ellipse(256 + c, 300, 34, 22, 0, 0, 7); x.fill(); } });
    const head = new THREE.Group(); head.position.y = 258; tw.add(head); head.add(new THREE.Mesh(new THREE.CircleGeometry(32, 48), new THREE.MeshBasicMaterial({ map: faceC.tex, transparent: true, fog: false }))); const back = new THREE.Mesh(new THREE.CylinderGeometry(31.4, 31.4, 7, 40), T1); back.rotation.x = Math.PI / 2; back.position.z = -3.8; head.add(back); add(new THREE.CylinderGeometry(5, 7, 12, 8), T1, 229); W.tower = { head, faceC, wink: 0, t: 0 };
  };
  // drones draw a clear ring on the ground
  const _dr = K.drones; K.drones = (d) => { Look.pop(() => _dr(d)); const t = Look.ringTex ||= canvasTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); const g = x.createRadialGradient(64, 64, 10, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.82, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,.55)'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.stroke(); }).tex; for (const q of W.drones) { q.spot.material.map = t; q.spot.material.opacity = night ? 0.5 : 0.62; q.cone.material.opacity = night ? 0.14 : 0.10; q.spot.material.defines = q.cone.material.defines = { POP: '' }; } };

  // the skyline: the same fronts, far away, some stepped, some with spires
  K.cityRing = (cx, cz, r0, r1, N, base, seed = 11, o = {}) => {
    const r = U.rng(seed), PALS = o.palette || ['#e58fa8', '#9a8fe0', '#5fb8b4', '#e8c05a', '#e08a5a', '#7a86e0', '#d87fa8', '#86c49a'], st = ['strip', 'pier', 'flat', 'strip'];
    for (let n = 0; n < N; n++) { const a = r() * 6.2832, d = r0 + Math.pow(r(), 0.8) * (r1 - r0), w = 12 + r() * 18, dd = 12 + r() * 18, H = (26 + r() * 62) * (d > (r0 + r1) / 2 ? 1.55 : 1) * (o.tall || 1), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (o.avoid && o.avoid(x, z)) continue;
      const c = PALS[r() * PALS.length | 0], sty = st[r() * 4 | 0], steps = r() < 0.4 ? 3 : r() < 0.7 ? 2 : 1; let y = base, W2 = w, D2 = dd;
      for (let s = 0; s < steps; s++) { const h = H * (s === 0 ? (steps === 1 ? 1 : 0.62) : 0.24); const X0 = x - W2 / 2, X1 = x + W2 / 2, Z0 = z - D2 / 2, Z1 = z + D2 / 2; for (let q = 0; q < 4; q++) K.front(q, X0, y, Z0, X1, y + h, Z1, c, sty, { seed: n + q, bay: 3.4, storey: 3.6 });
        quad('plain', [X0, y + h, Z1], [X1, y + h, Z1], [X1, y + h, Z0], [X0, y + h, Z0], [[0, 0], [0, 0], [0, 0], [0, 0]], lighter(c, 0.2)); B.box(X0 - 0.4, y + h - 1.2, Z0 - 0.4, X1 + 0.4, y + h + 0.2, Z1 + 0.4, lighter(c, -0.35), 'plain', flat); y += h; W2 *= 0.68; D2 *= 0.68; }
      const k = r(); if (k < 0.3) B.box(x - 0.4, y, z - 0.4, x + 0.4, y + 10 + r() * 12, z + 0.4, lighter(c, -0.4), 'plain', flat); else if (k < 0.5) { K.cyl(x, y, z, 3, 4.5, lighter(c, 0.3), { seg: 8, outline: 0 }); K.cyl(x, y + 4.5, z, 3.2, 2, lighter(c, -0.35), { seg: 8, outline: 0, r2: 0.1 }); } }
  };

  // light from above and contact shade, once everything stands
  const _fin = K.finish; K.finish = () => { const w = _fin(); for (const r of W.relays) { Look.bake(r.g, [r.cone, r.bulb, r.beam, ...r.rings, r.wheel, r.led].filter(Boolean)); Look.bake(r.dishG); } for (const p of W.pads) Look.bake(p.g, [p.cone, p.cap, p.ring]); for (const d of W.drones) Look.bakeAll(d.dr.root, [d.cone]); for (const m of W.movers || []) Look.bakeAll(m.visual); W.B = B; const p = meta.pool || {}; W.pool = Look.poolMap(W, lights, Object.assign({ rect: p.rect || [-160, -160, 160, 160] }, p)); Look.shadows(W.group); return w; };
  return K;
};
