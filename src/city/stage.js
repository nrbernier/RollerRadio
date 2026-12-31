// ============================================================
//  STAGE — who plays what, and where they stand. Puts the rendered instruments (instruments.js) in the band's hands:
//  every instrument in music.js keeps its name and its arguments, so the recipes don't change; each one gets its own
//  strip (place left to right, a low cut where it needs one), touch (soft notes are duller), a little human timing,
//  and chords that move to the next one by the shortest way instead of sliding up and down in parallel.
// ============================================================
const STAGE = (() => {
  let E, I, ctx, bed, cur = null; const strips = {}, last = {}, wave = {}, R = Math.random;
  // place: -1 left … 1 right · hp: low cut · lv: level (measured against the oscillators they replace)
  const AT = {
    kick: [0], softKick: [0], snare: [0.06], brush: [-0.22], rim: [0.24], hat: [0.3], ride: [-0.4], clap: [0.05], shaker: [-0.48], tamb: [0.42], conga: [0.4], doum: [-0.12], tek: [0.3], woodblock: [0.5], frame: [-0.1], cowbell: [0.35], agogo: [0.5], tom: [-0.25], crash: [0.3],
    upright: [0.04], ebass: [-0.03], sub: [0], acid: [0], ep: [-0.2, 90], piano: [-0.12, 60], vibes: [0.34, 120], marimba: [-0.38], kalimba: [0.42], glock: [0.46], musicbox: [0.3], harp: [-0.3, 90], pluck: [-0.28, 70], twang: [-0.14, 110], chop: [-0.36, 130], steelpan: [0.18, 120], bronze: [0.08, 120], gongag: [0],
    recorder: [0.24, 220], shawm: [0.2, 260], rebec: [-0.2, 190], psalt: [-0.34, 110], hurdy: [0.06, 90], trompette: [0.14, 500], chant: [0, 110], rebow: [0, 150], chip: [0.08, 100], rag: [-0.1, 60], dub: [0, 180], glow: [0.05, 160], haze: [0.04, 160], soprano: [0.2, 200], tenor: [-0.22, 100], cello: [0.3, 60],
    harpsi: [-0.12, 60], zither: [-0.24, 50], xiao: [0.18, 220], grand: [0, 45], banjo: [-0.18, 150], crunch: [0, 90], solo: [0.06, 160], flute: [0.26, 200], clar: [0.12, 120], sax: [-0.2, 140], fiddle: [-0.16, 190], trumpet: [0.2, 160], melodica: [0.14, 180], brass: [0.26, 140], accordion: [-0.24, 150], organ: [0.38, 150], plein: [0, 110], bourdon: [0, 110], cornet: [0.1, 200], pedale: [0], skank: [0.36, 200], vox: [-0.1, 120], pad: [0, 160], choir: [0, 160], strings: [0, 150], drone: [0], seq: [0.1, 120], whistle: [0.2, 400],
  };
  const BEDS = new Set(['pad', 'choir', 'strings', 'drone', 'seq', 'organ', 'hurdy', 'chant', 'rebow', 'dub']), WIDE = new Set(['bell', 'metal', 'crackle', 'bird', 'clank', 'quack', 'croak', 'drops']);
  const LV = { marimba: 0.162, vibes: 0.172, kalimba: 0.19, glock: 0.17, bell: 0.247, musicbox: 0.234, steelpan: 0.168, pluck: 0.21, twang: 0.228, chop: 0.085, ep: 0.132, piano: 0.204, harp: 0.17, upright: 1.054, ebass: 1.25,
    kick: 0.5, snare: 0.504, brush: 0.2, rim: 0.54, hat: 0.405, ride: 0.36, crash: 0.224, clap: 0.21, shaker: 0.18, tamb: 0.264, conga: 0.63, doum: 0.562, tek: 0.368, woodblock: 0.51, frame: 0.462, cowbell: 0.15, agogo: 0.24, metal: 0.261, tom: 0.5, crackle: 0.08 };

  // (one strip for each instrument in each band: the level is the mix's, mix.js)
  function strip(k) {
    const id = (E.who || '') + ' ' + k; if (strips[id]) return strips[id];
    const [p0 = 0, hp = 0] = AT[k] || [], p = E.pan ?? p0, g = ctx.createGain(); g.gain.value = MIX.gain(E.who, k); let o = g;
    if (hp) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; f.Q.value = 0.6; o.connect(f); o = f; }
    if (ctx.createStereoPanner && (p || k === 'ep' || k === 'seq')) {
      const s = ctx.createStereoPanner(); s.pan.value = p; o.connect(s); o = s;
      // the Rhodes sways from side to side, the sequencer drifts slowly
      if (k === 'ep' || k === 'seq') { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = k === 'ep' ? 2.9 : 0.13; a.gain.value = k === 'ep' ? 0.32 : 0.5; l.connect(a); a.connect(s.pan); l.start(); }
    }
    o.connect(BEDS.has(k) ? bed : E.musicOut); return strips[id] = g;
  }
  // (music.js asks this where a note goes: to its instrument's strip instead of straight to the mix)
  const route = d => cur && d === E.musicOut ? cur : d;
  function side(p, k) { const s = ctx.createStereoPanner(), g = ctx.createGain(); g.gain.value = MIX.gain(E.who, k); s.pan.value = p; g.connect(s); s.connect(E.musicOut); return g; }

  // ---------- chords by the shortest way ----------
  // the same notes, spread and turned so that each voice moves as little as it can from the last chord, near `mid`
  function lead(k, notes, mid = 62, open = false) {
    if (notes.length < 3) return notes;
    const pcs = [...new Set(notes.map(n => ((n % 12) + 12) % 12))].sort((a, b) => a - b), n = pcs.length, pv = last[k], now = ctx.currentTime, prev = pv && now - pv.t < 6 ? pv.v : null;
    let best = null, bc = 1e9;
    for (let oct = 3; oct < 7; oct++) for (let r = 0; r < n; r++) {
      const v = []; for (let i = 0; i < n; i++) { const j = r + i; v.push(pcs[j % n] + 12 * (oct + Math.floor(j / n))); }
      for (const w of open && n > 3 ? [v, [v[n - 2] - 12, ...v.slice(0, n - 2), v[n - 1]]] : [v]) {
        const mean = w.reduce((a, b) => a + b, 0) / n; let c = Math.abs(mean - mid) * 0.8 + (w[0] < 48 ? (48 - w[0]) * 2 : 0) + (w[1] - w[0] < 3 && w[0] < 58 ? 3 : 0);
        if (prev) for (let i = 0; i < n; i++) c += Math.abs(w[i] - prev[Math.min(i, prev.length - 1)]) * 0.6;
        if (c < bc) { bc = c; best = w; }
      }
    }
    last[k] = { v: best, t: now }; return best;
  }

  // ---------- playing a rendered note ----------
  function play(b, rate, t, v, d, o = {}) {
    const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
    const g = E.gain(d, 0), end = b.duration / rate; s.start(Math.max(0, t)); g.gain.setValueAtTime(v, Math.max(0, t));
    if (o.dur !== undefined && o.dur < end) { g.gain.setTargetAtTime(0, t + o.dur, o.rel || 0.06); s.stop(t + Math.min(end, o.dur + (o.rel || 0.06) * 7)); }
    let n = s; if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(18000, o.lp); f.Q.value = o.q || 0.5; s.connect(f); n = f; }
    n.connect(g); if (o.bend) { s.detune ? (s.detune.setValueAtTime(o.bend, t), s.detune.linearRampToValueAtTime(0, t + (o.bendT || 0.05))) : 0; }
    if (o.vib && s.detune) { const l = ctx.createOscillator(), a = ctx.createGain(), e = t + Math.min(end, (o.dur || end) + 0.6); l.frequency.value = 4.3; a.gain.setValueAtTime(0, t + 0.2); a.gain.linearRampToValueAtTime(o.vib, t + 0.7); l.connect(a); a.connect(s.detune); l.start(t); l.stop(e); }
    return g;
  }
  const note = (k, m, t, v, d, o) => { const p = BANK.pick(k, m); return p && play(p[0], p[1], t, v, d, o); };
  const drum = (k, t, v, d, o = {}) => { const b = BANK.hit(k); return b && play(b, (o.rate || 1) * (1 + (R() - 0.5) * 0.02), t, v, d, o); };
  // a struck or plucked chord: one touch (level, filter, release) for all its notes, a hair apart
  function struck(k, L, t, v, d, o) {
    const g = E.gain(d, 0), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(16000, o.lp || 6000); f.Q.value = 0.5; f.connect(g); g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + o.dur, o.rel); let any = null;
    L.forEach((m, i) => { const p = BANK.pick(k, m); if (!p) return; const s = ctx.createBufferSource(); s.buffer = p[0]; s.playbackRate.value = p[1]; s.connect(f); const q = Math.max(0, t + (o.up ? L.length - 1 - i : i) * (o.gap || 0.003)); s.start(q); s.stop(t + o.dur + o.rel * 7 + 0.05); any = g; });
    return any;
  }
  // a held chord from the sections' loops: two takes of each note, one each side
  const sides = {};
  function held(k, notes, t, dur, v, d, o = {}) {
    if (!BANK.pick(k, notes[0])) return null; const two = d === E.musicOut && ctx.createStereoPanner && o.wide !== 0, g0 = [];
    for (const s of two ? [-1, 1] : [0]) {
      let dst = d; if (two) { const key = (E.who || '') + ' ' + k + s; dst = sides[key]; if (!dst) { dst = sides[key] = ctx.createStereoPanner(); dst.pan.value = s * (o.wide || 0.6); dst.connect(strip(k)); } }
      const g = E.gain(dst, 0); let into = g; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * (two ? 0.75 : 1) * (o.swell ? 0.8 : 1), t + o.a); if (o.swell) g.gain.linearRampToValueAtTime(v * (two ? 0.75 : 1), t + dur * 0.6); if (o.fade) g.gain.linearRampToValueAtTime(0.0001, t + dur + o.fade); else g.gain.setTargetAtTime(0, t + Math.max(o.a, dur), o.rel);
      if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.value = o.lp; f.connect(g); into = f; }
      const end = t + dur + (o.fade || o.rel * 7) + 0.02;
      notes.forEach((m) => { const p = BANK.pick(k, m), b = ctx.createBufferSource(); b.buffer = p[0]; b.loop = true; b.playbackRate.value = p[1] * (1 + s * 0.0012); b.connect(into); b.start(t, R() * p[0].duration * 0.98); b.stop(end); }); g0.push(g);
    }
    return g0;
  }
  // a brass instrument. What makes it brass: the harder it's blown the more high harmonics it has, and they arrive after
  // the low ones and leave before them. So: two waves in step, a round one and a bright one, the bright one with its own
  // envelope; a lip that slides into the note, vibrato that comes late and moves the brightness too, a bell that favours
  // 1–3 kHz. (Shaped against measurements of a real trumpet; every sound here is still made by oscillators.)
  const ROUND = [1, 0.8, 0.56, 0.28, 0.10, 0.05, 0.02], BRIGHT = Array.from({ length: 20 }, (_, i) => i ? 0.95 * Math.pow(0.93, i) : 0.7), BUZZ = Array.from({ length: 24 }, (_, i) => [0.5, 0.3, 0.3, 0.45][i] || 0.85 * Math.pow(0.95, i));
  const wv = (k, a) => wave[k] || (wave[k] = ctx.createPeriodicWave(Float32Array.from([0, ...a.map((x, i) => x * Math.sin(0.3 * i * i))]), Float32Array.from([0, ...a.map((x, i) => x * Math.cos(0.3 * i * i))]), { disableNormalization: true }));
  function brassy(t, m, dur, v, d, o = {}) {
    const f = E.midiF(m), mute = !!o.mute, g = E.gain(d, 0), hold = Math.max(0.07, dur * (o.len ?? 0.94)), end = t + hold + 0.35, b = (o.b ?? 1) * soft(v, 0.3, 1), pk = (o.lv ?? 0.1) * v;
    const a = g.gain; a.setValueAtTime(0.0001, t); a.linearRampToValueAtTime(pk * 0.5, t + 0.012); a.linearRampToValueAtTime(pk * 1.08, t + 0.036); a.linearRampToValueAtTime(pk * 0.86, t + Math.min(hold, 0.12)); if (hold > 0.3) a.linearRampToValueAtTime(pk * (o.swell ?? 1.04), t + hold * 0.7); a.setTargetAtTime(0, t + hold, 0.04);
    // the bell (or the mute in it: a hollow at 850, a buzz above)
    const pks = mute ? [[850, 1.1, -11], [1900, 1.4, 8], [4300, 1.2, 5]] : [[1250, 0.8, 4], [2600, 1.2, 3]]; let out = g; for (const [q, w, dB] of pks) { const p = ctx.createBiquadFilter(); p.type = 'peaking'; p.frequency.value = q; p.Q.value = w; p.gain.value = dB; p.connect(out); out = p; }
    const cut = mute ? 4600 : (o.cut ?? 1) * (1700 + 1100 * b), l2 = E.filt('lowpass', cut * 1.15, 0.9, out), l1 = E.filt('lowpass', cut, 0.6, l2);
    const br = ctx.createGain(), B = br.gain, h = b * (mute ? 0.5 : 0.62); br.connect(l1); B.setValueAtTime(0, t); B.linearRampToValueAtTime(h * 0.2, t + 0.015); B.linearRampToValueAtTime(h * 1.15, t + 0.05); B.linearRampToValueAtTime(h * 0.7, t + Math.min(hold, 0.16)); if (hold > 0.3) B.linearRampToValueAtTime(h, t + hold * 0.7); B.setTargetAtTime(0, t + hold * 0.98, 0.022);
    const rd = ctx.createGain(); rd.gain.value = mute ? 0.35 : 0.8; rd.connect(out);
    const c0 = (R() - 0.5) * 8 + (o.det || 0), lip = o.lip ?? 60, vib = dur > 0.3 ? o.vib ?? 13 : 0; let lf = null, lg = null;
    if (vib) { lf = ctx.createOscillator(); lf.frequency.value = 5.1 + R() * 0.6; lg = ctx.createGain(); lg.gain.setValueAtTime(0, t + 0.18); lg.gain.linearRampToValueAtTime(vib, t + Math.min(hold, 0.6)); lf.connect(lg); const lb = ctx.createGain(); lb.gain.value = h * 0.16 / vib; lg.connect(lb); lb.connect(B); lf.start(t); lf.stop(end); }
    for (const [k, w, to] of [['round', ROUND, rd], mute ? ['buzz', BUZZ, br] : ['bright', BRIGHT, br]]) { const s = ctx.createOscillator(); s.setPeriodicWave(wv(k, w)); s.frequency.value = f; s.detune.setValueAtTime(c0 - lip, t); s.detune.linearRampToValueAtTime(c0 + 7, t + 0.03); s.detune.linearRampToValueAtTime(c0, t + 0.07); if (lg) lg.connect(s.detune); s.connect(to); s.start(t); s.stop(end); }
    const n = E.gain(g, mute ? 0.10 : 0.06); E.noise(t, Math.min(0.06, hold), E.filt('bandpass', mute ? 3200 : 1700, 1, n));      // (the breath before the note)
    return g;
  }
  const sendAll = (G, a, b) => { for (const g of G) E.sends(g, a, b); };
  // a wind instrument or a bowed string: its own spectrum, a breath of noise, a scoop into the note, vibrato that comes late
  function wind(spec, t, m, dur, v, d, o = {}) {
    const f = E.midiF(m), g = E.gain(d, 0), A = o.a ?? 0.04, rel = o.rel ?? 0.05, pk = v * (o.lv ?? 0.1), w = wave[spec] || (wave[spec] = ctx.createPeriodicWave(new Float32Array(BANK.SPEC[spec].length + 1), Float32Array.from([0, ...BANK.SPEC[spec]])));
    const hold = Math.max(A + 0.01, dur * (o.len ?? 0.92)); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk * 0.92, t + A); if (hold > 0.25) g.gain.linearRampToValueAtTime(pk * (o.swell ?? 1.05), t + hold * 0.6); g.gain.setTargetAtTime(0, t + hold, rel);
    const lp = E.filt('lowpass', o.lp || 3000, 0.6, g); if (o.open) { lp.frequency.setValueAtTime((o.lp || 3000) * 0.4, t); lp.frequency.linearRampToValueAtTime((o.lp || 3000) * (0.75 + v * 0.35), t + o.open); lp.frequency.linearRampToValueAtTime((o.lp || 3000) * 0.7, t + hold); }
    for (const dt of o.det || [0]) {
      const s = ctx.createOscillator(); s.setPeriodicWave(w); s.frequency.setValueAtTime(f, t); s.connect(lp); s.detune.setValueAtTime(dt - (o.scoop ?? 25), t); s.detune.linearRampToValueAtTime(dt, t + (o.scoopT ?? 0.05));
      if ((o.vib ?? 9) && dur > 0.22) { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = (o.vibR ?? 5.2) * (0.94 + R() * 0.12); a.gain.setValueAtTime(0, t + Math.min(0.14, dur * 0.3)); a.gain.linearRampToValueAtTime(o.vib ?? 9, t + Math.min(0.5, dur * 0.7)); l.connect(a); a.connect(s.detune); l.start(t); l.stop(t + hold + rel * 6); }
      s.start(t); s.stop(t + hold + rel * 6);
    }
    if (o.air) { const b = E.gain(g, o.air), n = E.filt('bandpass', Math.min(9000, f * 2), 1.4, b); E.noise(t, hold + 0.05, n); if (o.chiff) { const c = E.gain(d, 0); E.env(c, t, 0.004, pk * o.chiff, 0.05); E.noise(t, 0.06, E.filt('bandpass', Math.min(8000, f * 3), 2, c)); } }
    return g;
  }

  function pipes(k, t, notes, dur, v, d, o) {
    if (!E.voice(dur)) return 1; const n = [].concat(notes), len = Math.max(0.05, dur * 0.95 - 0.02), G = held(k, n, t, len, 0.1 * v, d, { a: o.a || 0.016, rel: 0.045, wide: o.wide }); if (!G) { I.organ(t, n, dur, v); return 1; }
    if (o.chiff) for (const m of n) { const c = E.gain(d, 0); E.env(c, t, 0.004, 0.012 * v * o.chiff, 0.05); E.noise(t, 0.06, E.filt('bandpass', Math.min(8000, E.midiF(m) * 3), 2.5, c)); } sendAll(G, 0.85); return 1;
  }
  const VOWEL = { soprano: { a: [850, 1300, 3000], e: [600, 1900, 3000], o: [520, 950, 2900] }, tenor: { a: [680, 1150, 2650], e: [480, 1650, 2650], o: [450, 850, 2550] } };
  function sing(who, t, m, dur, v, d, from, vowel) {
    if (!E.voice(dur)) return 1; const f = E.midiF(m), hi = who === 'soprano', id = who + vowel + m, g = E.gain(d, 0), pk = 0.12 * v, end = t + dur + 0.4;
    if (!wave[id]) {
      const n = Math.min(30, Math.floor(9000 / f)), W = hi ? 420 : 260, A = [0]; for (let h = 1; h <= n; h++) { let r = 0.16; VOWEL[who][vowel].forEach((q, i) => { r += [1, 0.6, hi ? 0.35 : 0.8][i] / (1 + Math.pow((h * f - q) / (W * (1 + i * 0.35)), 2)); }); A.push(r * Math.pow(h, hi ? -1.15 : -0.8)); }
      const top = hi ? 0.42 : 0.8; for (let h = 2; h <= n; h++) A[h] = Math.min(A[h] / A[1], top * Math.pow(2 / h, hi ? 0.9 : 0.55)); A[1] = 1; wave[id] = ctx.createPeriodicWave(new Float32Array(n + 1), Float32Array.from(A));
    }
    const a = from ? 0.05 : 0.08, off = t + Math.max(a + 0.02, dur * 0.97); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk * 0.82, t + a); g.gain.linearRampToValueAtTime(pk, t + Math.max(a + 0.01, dur * 0.55)); g.gain.linearRampToValueAtTime(pk * 0.86, off); g.gain.setTargetAtTime(0, off, 0.05);
    const s = ctx.createOscillator(); s.setPeriodicWave(wave[id]); s.frequency.value = f; s.detune.setValueAtTime(from ? U.clamp((from - m) * 100, -120, 120) : -60, t); s.detune.linearRampToValueAtTime(0, t + 0.06);
    if (dur > 0.28) { const l = ctx.createOscillator(), q = ctx.createGain(); l.frequency.value = (hi ? 5.6 : 5.2) + R() * 0.3; q.gain.setValueAtTime(0, t + 0.08); q.gain.linearRampToValueAtTime(hi ? 28 : 24, t + Math.min(0.5, dur * 0.7)); l.connect(q); q.connect(s.detune); l.start(t); l.stop(end); }
    s.connect(g); s.start(t); s.stop(end); E.sends(g, 0.6, 0.04); return g;
  }

  // ---------- the band ----------
  // (each returns something when it played; nothing yet rendered: the oscillator version steps in)
  const soft = (v, lo, hi) => lo * Math.pow(hi / lo, Math.min(1, Math.max(0, v)));
  const N = {
    kick: (t, v = 1, d, f0 = 140, f1 = 44, dec = 0.32) => { if (!E.voice(dec)) return 1; duck(t, v); return play(BANK.kickOf(f0, f1, dec), 1, t, LV.kick * v, d, { lp: soft(v, 1800, 9000) }); },
    snare: (t, v = 1, d) => { if (!E.voice(0.25)) return 1; const g = drum('snare', t, LV.snare * v, d, { lp: soft(v * 1.3, 2800, 14000) }); if (g) E.sends(g, 0.18 * v); return g; },
    brush: (t, v = 0.5, d, long = false) => { if (!E.voice(0.2)) return 1; const g = drum(long ? 'sweep' : 'brush', t, LV.brush * v * (long ? 0.95 : 1), d); if (g) E.sends(g, 0.08); return g; },
    rim: (t, v = 0.6, d) => { if (!E.voice(0.06)) return 1; const g = drum('rim', t, LV.rim * v, d); if (g) E.sends(g, 0.16); return g; },
    hat: (t, v = 0.5, open = false, d) => { if (!E.voice(0.15)) return 1; return drum(open ? 'openhat' : 'hat', t, LV.hat * v * (open ? 1.2 : 1), d, open ? { dur: 0.3, rel: 0.07 } : { lp: soft(v * 1.6, 7000, 17000) }); },
    ride: (t, v = 0.4, d) => { if (!E.voice(0.6)) return 1; const g = drum('ride', t, LV.ride * v, d); if (g) E.sends(g, 0.12); return g; },
    clap: (t, v = 1, d) => { if (!E.voice(0.2)) return 1; const g = drum('clap', t, LV.clap * v, d); if (g) E.sends(g, 0.28); return g; },
    shaker: (t, v = 0.3, d) => { if (!E.voice(0.1)) return 1; return drum('shaker', t - 0.012, LV.shaker * v, d); },
    tamb: (t, v = 0.5, d) => { if (!E.voice(0.2)) return 1; const g = drum('tamb', t, LV.tamb * v, d); if (g) E.sends(g, 0.12); return g || I.shaker(t, v); },
    crash: (t, v = 0.5, d) => { if (!E.voice(2)) return 1; const g = drum('crash', t, LV.crash * v, d); if (g) E.sends(g, 0.3); return g || 1; },
    tom: (t, f = 110, v = 0.6, d) => { if (!E.voice(0.5)) return 1; const g = drum('tom', t, LV.tom * v, d, { rate: f / 110 }); if (g) E.sends(g, 0.15); return g || I.conga(t, f, v); },
    conga: (t, f = 260, v = 0.6, d) => { if (!E.voice(0.25)) return 1; const g = drum(f < 160 ? 'tom' : 'conga', t, LV.conga * v * (f < 160 ? 0.45 : 1), d, { rate: f / (f < 160 ? 110 : 250) }); if (g) E.sends(g, 0.13); return g; },
    doum: (t, v = 0.8, d) => { if (!E.voice(0.4)) return 1; return drum('doum', t, LV.doum * v, d); },
    tek: (t, v = 0.6, d) => { if (!E.voice(0.08)) return 1; const g = drum('tek', t, LV.tek * v, d); if (g) E.sends(g, 0.15); return g; },
    frame: (t, v = 0.6, d) => { if (!E.voice(0.5)) return 1; const g = drum('frame', t, LV.frame * v, d); if (g) E.sends(g, 0.28); return g; },
    cowbell: (t, v = 0.5, d) => { if (!E.voice(0.3)) return 1; const g = drum('cowbell', t, LV.cowbell * v, d); if (g) E.sends(g, 0.18); return g; },
    woodblock: (t, m = 84, v = 0.6, d) => { if (!E.voice(0.1)) return 1; const g = drum('block', t, LV.woodblock * v, d, { rate: E.midiF(m) / 1000 }); if (g) E.sends(g, 0.32); return g; },
    agogo: (t, hi = true, v = 0.5, d, m = null) => { if (!E.voice(0.3)) return 1; const g = drum('agogo', t, LV.agogo * v, d, { rate: (m != null ? E.midiF(m) : hi ? 1120 : 840) / 1000 }); if (g) E.sends(g, 0.2); return g; },
    metal: (t, m = 60, v = 0.5, d, dec = 0.5) => { if (!E.voice(dec)) return 1; const b = BANK.hit('plate'), g = b && play(b, E.midiF(m) / 1000, t, LV.metal * v, d, { dur: dec * 0.5, rel: dec * 0.35 }); if (g) E.sends(g, 0.35, 0.2); return g; },
    crackle: (t, v = 1, d) => drum('crackle', t, LV.crackle * v * (0.4 + R()), d),
    upright: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; return note('upright', m, t, LV.upright * v, d, { dur: Math.max(0.12, dur * 0.96), rel: 0.05, lp: soft(v, 900, 3600), bend: R() < 0.16 ? -60 : 0, bendT: 0.07 }); },
    ebass: (t, m, dur, v = 1, d, slap = false) => { if (!E.voice(dur)) return 1; return note(slap ? 'slap' : 'ebass', m, t, LV.ebass * v, d, { dur: Math.max(0.05, dur), rel: 0.035, lp: slap ? 6500 : soft(v, 700, 2800) }); },
    ep: (t, notes, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = struck('ep', lead('ep', notes, 61, true), t, LV.ep * v, d, { dur: dur * 1.5, rel: 0.16, lp: soft(v, 1100, 6500) }); if (g) E.sends(g, 0.22, 0.05); return g; },
    piano: (t, notes, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = struck('piano', lead('piano', notes, 60, true), t, LV.piano * v, d, { dur: Math.max(0.15, dur), rel: 0.13, gap: 0.005, lp: soft(v, 900, 7500) }); if (g) E.sends(g, 0.28, 0.04); return g || I.ep(t, notes, dur, v * 0.8); },
    harp: (t, m, v = 1, d) => { if (!E.voice(1)) return 1; const g = note('harp', m, t, LV.harp * v, d, { lp: soft(v, 1500, 7000) }); if (g) E.sends(g, 0.45, 0.1); return g || I.kalimba(t, m, v); },
    vibes: (t, m, v = 1, d, dur = 1.2) => { if (!E.voice(dur)) return 1; const g = note('vibes', m, t, LV.vibes * v, d, { dur: Math.max(0.3, dur), rel: 0.25, lp: soft(v, 2200, 12000) }); if (g) E.sends(g, 0.35, 0.12); return g; },
    marimba: (t, m, v = 1, d) => { if (!E.voice(0.4)) return 1; const g = note('marimba', m, t, LV.marimba * v, d, { lp: soft(v, 1600, 9000) }); if (g) E.sends(g, 0.28, 0.1); return g; },
    kalimba: (t, m, v = 1, d) => { if (!E.voice(0.9)) return 1; const g = note('kalimba', m, t, LV.kalimba * v, d, { lp: soft(v, 2400, 11000) }); if (g) E.sends(g, 0.42, 0.2); return g; },
    glock: (t, m, v = 1, d) => { if (!E.voice(0.9)) return 1; const g = note('glock', m + 12, t, LV.glock * v, d, { lp: soft(v, 3500, 16000) }); if (g) E.sends(g, 0.4, 0.1); return g; },
    // (bronze comes in pairs, one of each a little sharp: seven beats a second at any height, which is the shimmer)
    bronze: (t, m, v = 1, d, dur = 1) => { if (!E.voice(dur)) return 1; let g = null; for (const s of [0, 1]) { g = note('bronze', m + (s ? 12 * Math.log2(1 + 7 / E.midiF(m)) : 0), t + s * 0.004, 0.16 * v * (s ? 0.85 : 1), d, { dur, rel: 0.05, lp: soft(v, 4500, 16000) }); if (g) E.sends(g, 0.3, 0.05); } return g; },
    gongag: (t, m, v = 1, d) => { if (!E.voice(5)) return 1; const g = note('gongag', m, t, 0.3 * v, d, { dur: 5, rel: 0.4 }); if (g) E.sends(g, 0.4); return g; },
    bell: (t, m, v = 1, d, dur = 2.4) => { if (!E.voice(dur)) return 1; const g = note('bell', m, t, LV.bell * v, d, { dur: dur * 0.9, rel: 0.4 }); if (g) E.sends(g, 0.6, 0.1); return g; },
    musicbox: (t, m, v = 1, d) => { if (!E.voice(1.2)) return 1; const g = note('musicbox', m, t, LV.musicbox * v, d); if (g) E.sends(g, 0.65, 0.15); return g; },
    steelpan: (t, m, v = 1, d) => { if (!E.voice(1)) return 1; const g = note('steelpan', m, t, LV.steelpan * v, d, { lp: soft(v, 2200, 12000) }); if (g) E.sends(g, 0.42, 0.2); return g; },
    // (dull: a nylon-string guitar in the park; bright: the market's oud)
    pluck: (t, m, v = 1, d, bright = 1) => { if (!E.voice(0.8)) return 1; const ny = bright < 0.85, g = note(ny ? 'nylon' : 'oud', m, t, LV.pluck * v * (ny ? 0.6 : 1), d, { lp: soft(v, 1700, 7500) * (ny ? 1 : bright) }); if (g) E.sends(g, 0.25, 0.12); return g; },
    // (bright 1: by the bridge; less: the tone rolled off, and the arm rocking on long notes)
    // the loud guitars: chords (short ones damped with the heel of the hand), and the one that takes the tune
    crunch: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const mute = dur < 0.13, g = note('crunch', m, t, 0.13 * v, d, { dur: Math.max(0.06, dur), rel: 0.03, lp: mute ? 1500 : 6500 }); if (g) E.sends(g, 0.16); return g || I.twang(t, m, dur, v); },
    grand: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = note('grand', m, t, 0.2 * v, d, { dur: Math.max(0.3, dur), rel: 0.35, lp: soft(v, 1100, 5200) }); if (g) E.sends(g, 0.4); return g || I.piano(t, [m], dur, v); },
    harpsi: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = note('harpsi', m, t, 0.17 * (0.7 + 0.3 * v), d, { dur: Math.max(0.12, dur), rel: 0.07, lp: 9000 }); if (g) E.sends(g, 0.34); return g || I.pluck(t, m, v); },
    zither: (t, m, dur, v = 1, d) => { if (!E.voice(1.5)) return 1; const g = note('zither', m, t, 0.21 * v, d, { lp: soft(v, 1500, 6500) }); if (g) E.sends(g, 0.55, 0.08); return g || I.pluck(t, m, v); },
    // (an end-blown bamboo flute: as much breath as note; it leans into each one from below and the long ones begin to sway)
    xiao: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('flute', t, m, dur, v, d, { lv: 0.15, a: 0.09, lp: 2700, air: 0.62, chiff: 0.9, vib: 24, vibR: 4.3, scoop: 85, scoopT: 0.13, rel: 0.14, swell: 1.2, len: 0.96 }); E.sends(g, 0.75, 0.22); return g; },
    banjo: (t, m, v = 1, d) => { if (!E.voice(0.5)) return 1; const g = note('banjo', m, t, 0.2 * v, d, { lp: soft(v, 3200, 10000) }); if (g) E.sends(g, 0.16); return g || I.pluck(t, m, v); },
    solo: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = note('solo', m, t, 0.12 * v, d, { dur: Math.max(0.07, dur), rel: 0.05, lp: 7000, bend: -70, bendT: 0.05, vib: dur > 0.35 ? 22 : 0 }); if (g) E.sends(g, 0.34, 0.25); return g || I.twang(t, m, dur, v); },
    twang: (t, m, dur, v = 1, d, bright = 1) => { if (!E.voice(dur)) return 1; const g = note('surf', m, t, LV.twang * v, d, { dur: Math.max(0.06, dur), rel: bright < 1 ? 0.14 : 0.05, lp: 5200 * bright, bend: -28, bendT: bright < 1 ? 0.07 : 0.04, vib: bright < 1 && dur > 0.45 ? 15 : 0 }); if (g) E.sends(g, 0.7, bright < 1 ? 0.2 : 0.28); return g; },
    // guitars: a short bright chop on the archtop, a longer dull one on nylon; strummed down, then up
    chop: (t, notes, v = 1, dec = 0.14, bright = 1, d, dl = 0.1) => {
      if (!E.voice(dec)) return 1; const ny = bright < 0.65 || dec > 0.22, L = lead('chop', notes, 63, true), g = struck(ny ? 'nylon' : 'archtop', L, t, LV.chop * v * (L.length > 1 ? 0.8 : 1.15), d, { dur: dec * 0.8, rel: dec * 0.3, lp: 2600 + 3600 * bright, gap: ny ? 0.011 : 0.006, up: strum = !strum });
      if (g) E.sends(g, 0.15, dl); return g;
    },
    flute: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('flute', t, m, dur, v, d, { lv: 0.156, a: 0.045, lp: 4200, air: 0.3, chiff: 0.5, vib: 11, vibR: 4.9, scoop: 22, rel: 0.07 }); E.sends(g, 0.5, 0.18); return g; },
    sax: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('sax', t, m, dur, v, d, { lv: 0.19, a: 0.018, lp: 4200, open: 0.05, air: 0.07, vib: 9, vibR: 5.1, scoop: 45, scoopT: 0.05 }); E.sends(g, 0.28, 0.10); return g; },
    clar: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('clar', t, m, dur, v, d, { lv: 0.21, a: 0.028, lp: 3400, open: 0.06, air: 0.05, vib: 7, vibR: 5.3, scoop: 34, scoopT: 0.045 }); E.sends(g, 0.28, 0.08); return g; },
    trumpet: (t, m, dur, v = 1, d, mute = true) => { if (!E.voice(dur)) return 1; const g = brassy(t, E.fold(m, 83), dur, v, d, { mute, lv: mute ? 0.085 : 0.07 }); E.sends(g, 0.26, 0.10); return g; },
    melodica: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('melodica', t, m, dur, v, d, { lv: 0.135, a: 0.035, lp: 3400, det: [-4, 5], air: 0.12, vib: 8, vibR: 4.4, scoop: 30 }); E.sends(g, 0.28, 0.42); return g; },
    brass: (t, notes, dur, v = 1, d) => { let g; notes.forEach((m, i) => { if (!E.voice(dur)) { g = 1; return; } g = brassy(t + R() * 0.010, m, dur, v, d, { lv: 0.05, b: i % 2 ? 0.7 : 1, cut: i % 2 ? 0.75 : 1, vib: 6, det: (R() - 0.5) * 14 }); E.sends(g, 0.18, 0.06); }); return g; },
    accordion: (t, notes, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = held('accordion', lead('accordion', notes, 62), t, dur * 0.95, 0.16 * v, d, { a: 0.03, rel: 0.045, wide: 0, swell: 1 }); if (g) sendAll(g, 0.22); return g; },
    // a string section: each note bowed by two desks, left and right
    strings: (t, notes, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = held('strings', lead('strings', notes, 62), t, dur, 0.105 * v, d, { a: Math.min(0.55, dur * 0.3), rel: 0.28, wide: 0.7, swell: 1 }); if (g) sendAll(g, 0.5); return g || I.pad(t, notes, dur, v); },
    // the isle's old band. A recorder: hardly any vibrato, a chirp at the start of the note; a shawm: loud, straight and nasal;
    // a rebec: the bow bites and stays, no vibrato; a psaltery: brass wire
    recorder: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('recorder', t, m, dur, v, d, { lv: 0.16, a: 0.022, lp: 5200, air: 0.22, chiff: 0.95, vib: 3, vibR: 4.4, scoop: 55, scoopT: 0.025, rel: 0.035, len: 0.88 }); E.sends(g, 0.5, 0.06); return g; },
    shawm: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('shawm', t, m, dur, v, d, { lv: 0.085, a: 0.014, lp: 5600, det: [-3, 4], air: 0.03, vib: 5, vibR: 5.6, scoop: 48, scoopT: 0.035, rel: 0.03, len: 0.9 }); E.sends(g, 0.42, 0.05); return g; },
    rebec: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('rebec', t, m, dur, v, d, { lv: 0.085, a: 0.03, lp: 3600, air: 0.06, vib: 0, scoop: 26, scoopT: 0.05, rel: 0.05, swell: 1.12, len: 0.95 }); E.sends(g, 0.4, 0.05); return g; },
    psalt: (t, m, v = 1, d) => { if (!E.voice(1)) return 1; const g = note('psalt', m, t, 0.2 * v, d, { lp: soft(v, 2600, 9500) }); if (g) E.sends(g, 0.5, 0.06); return g || I.pluck(t, m, v); },
    // a hurdy-gurdy's drones: the notes as they're given (no moving to the nearest), a wheel that turns a little unevenly; the
    // trompette is its loose bridge, buzzing when the wheel is jerked
    hurdy: (t, notes, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = held('strings', notes, t, dur, 0.075 * v, d, { a: 0.09, rel: 0.09, wide: 0.3, lp: 2300 }); held('accordion', notes, t, dur, 0.05 * v, d, { a: 0.09, rel: 0.09, wide: 0, lp: 1900 }); if (g) sendAll(g, 0.3); return g; },
    trompette: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('shawm', t, m, dur, v, d, { lv: 0.1, a: 0.006, lp: 6500, det: [-9, 0, 8], air: 0.35, vib: 0, scoop: -30, scoopT: 0.03, rel: 0.022, len: 0.7 }); E.sends(g, 0.22); return g; },
    // men's voices in a stone room, in exactly the parts written
    chant: (t, notes, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = held('choir', notes, t, dur, 0.17 * v, d, { a: 0.14, rel: 0.13, wide: 0.45, lp: 2400 }); if (g) sendAll(g, 0.95); return g || I.choir(t, notes, dur, v); },
    // the opera: a soprano and a tenor (and the one who calls the shanty). Each note has its own wave, the vowel's shape laid
    // over the voice's: the sung note always stays the strongest, or its octave would sound like somebody else joining in
    soprano: (t, m, dur, v = 1, d, from = null, vowel = 'a') => sing('soprano', t, m, dur, v, d, from, vowel),
    tenor: (t, m, dur, v = 1, d, from = null, vowel = 'a') => sing('tenor', t, m, dur, v, d, from, vowel),
    cello: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('strings', t, m, dur, v, d, { lv: 0.17, a: 0.045, lp: 1900, air: 0.03, vib: 9, vibR: 5, scoop: 20, rel: 0.07, swell: 1.1, len: 0.95 }); E.sends(g, 0.35, 0.04); return g; },
    rebow: (t, notes, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = held('strings', notes, t, dur, 0.11 * v, d, { a: 0.03, rel: 0.05, wide: 0.6 }); if (g) sendAll(g, 0.35); return g || I.pad(t, notes, dur, v); },
    // the games console's three voices, and (under the old town) a chord through a long echo and a soft square lead that glides
    // (a cinema's upright piano, one note at a time, two strings of it not quite agreeing)
    rag: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const o = { dur: Math.max(0.12, dur), rel: 0.09, lp: soft(v, 1600, 8500) }, g = note('piano', m, t, 0.24 * v, d, o); if (g) { note('piano', m, t + 0.004, 0.13 * v, d, Object.assign({ bend: 11, bendT: 9 }, o)); E.sends(g, 0.2, 0.02); } return g || I.ep(t, [m], dur, v); },
    chip: (t, m, dur, v = 1, d, kind = 'pulse') => { if (!E.voice(dur)) return 1; const g = wind(kind, t, m, dur, v, d, { lv: kind === 'square' ? 0.12 : 0.11, a: 0.002, lp: 7500, vib: dur > 0.3 ? 14 : 0, vibR: 6.5, scoop: 0, rel: 0.012, len: 0.86 }); E.sends(g, 0.06, 0.10); return g; },
    dub: (t, notes, v = 1, d, cut = 1500) => { if (!E.voice(0.3)) return 1; const g = held('pad', notes, t, 0.10, 0.2 * v, d, { a: 0.004, rel: 0.05, wide: 0.5, lp: cut }); if (g) sendAll(g, 0.5, 0.85); return g; },
    glow: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('square', t, m, dur, v, d, { lv: 0.15, a: 0.03, lp: 2300, det: [-6, 5], vib: 10, vibR: 4.6, scoop: 90, scoopT: 0.08, rel: 0.09, len: 0.95 }); E.sends(g, 0.55, 0.4); return g; },
    // (the baths: a soft round tone that slides into its notes and sways, far back in the steam)
    haze: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('haze', t, m, dur, v, d, { lv: 0.17, a: 0.07, lp: 2600, det: [-4, 5], vib: 13, vibR: 4.5, scoop: 70, scoopT: 0.14, rel: 0.16, swell: 1.12, len: 0.98 }); E.sends(g, 0.6, 0.32); return g; },
    // one fiddle, close up
    fiddle: (t, m, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = wind('strings', t, m, dur, v, d, { lv: 0.13, a: 0.05, lp: 4200, air: 0.05, vib: 14, vibR: 5.7, scoop: 38, scoopT: 0.07, rel: 0.06, swell: 1.2, len: 0.97 }); E.sends(g, 0.34, 0.08); return g; },
    // (the minster's organ: each pipe speaks at once, with a little breath, stays the same as long as the key is down, and the stone does the rest)
    plein: (t, notes, dur, v = 1, d) => pipes('plein', t, notes, dur, v, d, { wide: 0.45, chiff: 0.5 }),
    bourdon: (t, notes, dur, v = 1, d) => pipes('bourdon', t, notes, dur, v, d, { wide: 0.5, chiff: 1 }),
    cornet: (t, notes, dur, v = 1, d) => pipes('cornet', t, notes, dur, v, d, { wide: 0.3, chiff: 0.5 }),
    pedale: (t, notes, dur, v = 1, d) => pipes('pedale', t, notes, dur, v, d, { wide: 0, a: 0.035, chiff: 0 }),
    organ: (t, notes, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = held('organ', lead('organ', notes, 64), t, Math.max(0.03, dur * 0.85), 0.12 * v, d, { a: 0.006, rel: 0.03, wide: 0.35 }); if (g) sendAll(g, 0.2, 0.1); return g; },
    skank: (t, notes, v = 1, d) => OLD.skank(t, lead('skank', notes, 64), v * 0.8, d),
    choir: (t, notes, dur, v = 1, d) => { if (!E.voice(dur)) return 1; const g = held('choir', lead('choir', notes, 62), t, dur, 0.17 * v, d, { a: dur * 0.3, fade: 0.4, wide: 0.7 }); if (g) sendAll(g, 0.75); return g; },
    // a pad: two saws a voice, one each side
    pad: (t, notes, dur, v = 1, d, bright = 1) => { if (!E.voice(dur)) return 1; const g = held('pad', lead('pad', notes, 60), t, dur, 0.1 * v, d, { a: dur * 0.35, fade: 0.3, wide: 0.65, lp: 850 * bright }); if (g) sendAll(g, 0.55); return g; },
    // rain on something: a short falling blip, tuned if you give it a note
    drops: (t, v = 1, d, m = null) => { const b = BANK.hit('drop'); if (!b) return 1; const g = play(b, m ? E.midiF(m) / 1000 : 0.8 + R() * 0.9, t, 0.05 * v, d); E.sends(g, 0.5); return g; },
  };
  let OLD = {}, strum = false;
  // the beds dip for a moment under each kick (a lot at the docks, hardly at all elsewhere)
  const DIP = { docks: 0.5, business: 0.16, lake: 0.2, canals: 0.22, lido: 0.1 };
  function duck(t, v) { const k = (DIP[E.dom.key] ?? 0.1) * Math.min(1, v); if (k < 0.02) return; bed.gain.setTargetAtTime(1 - k, t, 0.005); bed.gain.setTargetAtTime(1, t + 0.07, 0.1); }

  // how loosely they play: melody instruments more than drums, the docks' machines not at all
  const TIGHT = new Set(['kick', 'softKick', 'sub', 'ebass', 'upright', 'clap', 'pad', 'choir', 'strings', 'drone', 'acid', 'seq', 'crackle', 'waves', 'foghorn', 'plein', 'bourdon', 'cornet', 'pedale', 'crunch']);
  function install(engine) {
    E = engine; I = E.I; ctx = E.ctx; if (!ctx || E.stage) return; if (!BANK.on || !ctx.createPeriodicWave) { for (const [k, o] of [['piano', 'ep'], ['harp', 'kalimba'], ['strings', 'pad'], ['fiddle', 'clar'], ['sax', 'clar'], ['recorder', 'flute'], ['shawm', 'clar'], ['rebec', 'clar'], ['psalt', 'kalimba'], ['hurdy', 'accordion'], ['trompette', 'clar'], ['chant', 'choir'], ['rebow', 'pad'], ['crunch', 'twang'], ['banjo', 'pluck'], ['harpsi', 'pluck'], ['zither', 'pluck'], ['xiao', 'flute'], ['grand', 'ep'], ['solo', 'twang'], ['plein', 'organ'], ['bourdon', 'organ'], ['cornet', 'organ'], ['pedale', 'organ'], ['chip', 'clar'],  ['glow', 'clar'], ['haze', 'flute'], ['soprano', 'flute'], ['tenor', 'clar'], ['bronze', 'glock'], ['gongag', 'bell'], ['cello', 'clar'], ['tamb', 'shaker'], ['crash', 'ride']]) I[k] = I[o]; I.dub = (t, n, v) => I.pad(t, n, 0.3, v); I.rag = (t, m, d, v) => I.ep(t, [m], d, v); I.tom = I.conga; I.drops = () => {}; return; } E.stage = true;
    bed = ctx.createGain(); bed.connect(E.musicOut); E.route = route; OLD = Object.assign({}, I);
    for (const k of new Set([...Object.keys(I), ...Object.keys(N)])) {
      if (k === 'init' || (!I[k] && !N[k])) continue; const neu = N[k], old = OLD[k], loose = TIGHT.has(k) ? 0.0025 : 0.008;
      I[k] = (t, ...a) => {
        const was = cur, h = E.dom.key === 'docks' ? 0.12 : 1; cur = WIDE.has(k) && ctx.createStereoPanner ? side((R() - 0.5) * 1.5, k) : strip(k); t = Math.max(ctx.currentTime, t + (R() - 0.4) * loose * h);
        try {
          for (let i = a.length; i < 1; i++) a.push(undefined);
          if (neu) { const f = neu, b = a.slice(); const i = DEST[k]; if (i !== undefined && b[i] === undefined) b[i] = E.musicOut; if (E.duck < 1 && TUNEFUL.has(k) && E.who && E.who[0] !== '@' && E.who[0] !== '>' && E.who[0] !== '~') b[i - 1] = (b[i - 1] ?? 1) * E.duck; if (f(t, ...b)) return; }
          if (old) old(t, ...a);
        } finally { cur = was; }
      };
    }
  }
  // the instruments that carry a place's own tune: near a busker they hold back
  const TUNEFUL = new Set(['flute', 'clar', 'sax', 'fiddle', 'trumpet', 'melodica', 'recorder', 'shawm', 'rebec', 'steelpan', 'brass', 'twang']);
  // which argument (after the time) is the destination
  const DEST = { kick: 1, snare: 1, brush: 1, rim: 1, hat: 2, ride: 1, clap: 1, shaker: 1, tamb: 1, crash: 1, tom: 2, conga: 2, doum: 1, tek: 1, frame: 1, cowbell: 1, woodblock: 2, agogo: 2, metal: 2, crackle: 1, upright: 3, ebass: 3, ep: 3, piano: 3, harp: 2, vibes: 2, marimba: 2, kalimba: 2, glock: 2, bell: 2, musicbox: 2, steelpan: 2, pluck: 2, twang: 3, chop: 4, flute: 3, clar: 3, sax: 3, recorder: 3, shawm: 3, rebec: 3, psalt: 2, hurdy: 3, trompette: 3, chant: 3, rebow: 3, chip: 3, rag: 3, dub: 2, glow: 3, haze: 3, harpsi: 3, zither: 3, xiao: 3, grand: 3, banjo: 2, crunch: 3, solo: 3, soprano: 3, tenor: 3, bronze: 2, gongag: 2, cello: 3, trumpet: 3, melodica: 3, brass: 3, accordion: 3, strings: 3, fiddle: 3, organ: 3, plein: 3, bourdon: 3, cornet: 3, pedale: 3, skank: 2, choir: 3, pad: 3, drops: 1 };
  // a room: early reflections, then a tail whose highs die sooner than its lows, different on each side
  function room(c, T = 2.9) {
    const sr = c.sampleRate, L = Math.floor(sr * 3.1), ir = c.createBuffer(2, L, sr);
    for (let ch = 0; ch < 2; ch++) {
      const x = ir.getChannelData(ch); let lo = 0, lo2 = 0; const k = 1 - Math.exp(-2 * Math.PI * 1100 / sr), k2 = 1 - Math.exp(-2 * Math.PI * 180 / sr);
      for (let i = 0; i < L; i++) { const t = i / sr, n = R() * 2 - 1; lo += (n - lo) * k; lo2 += (lo - lo2) * k2; const up = Math.min(1, Math.max(0, (t - 0.012) / 0.05)); x[i] = up * ((lo - lo2 * 0.7) * 2.2 * Math.exp(-6.9 * t / T) + (n - lo) * 0.5 * Math.exp(-6.9 * t / (T * 0.36))); }
      for (const [a, b, g] of [[0.013, 0.017, 0.5], [0.022, 0.019, -0.42], [0.031, 0.037, 0.36], [0.043, 0.047, -0.3], [0.058, 0.053, 0.25], [0.071, 0.077, 0.2]]) { const j = Math.floor((ch ? b : a) * sr); for (let q = 0; q < 24; q++) x[j + q] += g * Math.exp(-q / 7) * (0.8 + R() * 0.4); }
    }
    return ir;
  }
  return { install, room, lead, LV, AT, N, get cur() { return cur; } };
})();
