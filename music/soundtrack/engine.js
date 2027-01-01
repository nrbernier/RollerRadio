// built by build.py from src/city: do not edit
const U = { rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }, clamp: (x, a, b) => Math.max(a, Math.min(b, x)), lerp: (a, b, t) => a + (b - a) * t, smooth: t => t * t * (3 - 2 * t) };
// ============================================================
//  INSTRUMENTS — the band's instruments, modelled and rendered to samples when the game loads (no audio files).
//  Strings are a plucked string (a delay line that loses its highs), bars, bells, pans and pianos a sum of ringing modes,
//  drums a skin, its modes and its noise. A few notes of each are rendered, a few milliseconds at a time (BANK.step),
//  and played back a little faster or slower for the notes between. Until a note is there, music.js uses its old
//  oscillator version. Winds and bowed strings stay live (music.js), on the spectra at the bottom.
// ============================================================
const BANK = (() => {
  const fq = m => 440 * Math.pow(2, (m - 69) / 12), TAU = Math.PI * 2;
  let rs = 1; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; }, nz = () => rnd() * 2 - 1;

  // ---------- building blocks ----------
  const buf = (sr, dur) => new Float32Array(Math.ceil(sr * dur));
  // a two-pole filter over a whole buffer, in place (kinds as in the Audio EQ cookbook)
  function biq(x, sr, kind, f, q, dB = 0) {
    const w = TAU * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, dB / 40);
    let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    if (kind === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (kind === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; }
    else if (kind === 'bp') { b0 = al; b1 = 0; b2 = -al; } else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; }
    return x;
  }
  const mix = (a, b, k = 1) => { const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) a[i] += b[i] * k; return a; };
  // ringing modes: [frequency, level, seconds to fall 60 dB, attack seconds]
  function modes(sr, dur, list, out = buf(sr, dur), t0 = 0) {
    const s0 = Math.floor(t0 * sr);
    for (const [f, a, t60, at = 0] of list) {
      if (f > sr * 0.46) continue;
      const w = TAU * f / sr, r = Math.pow(10, -3 / (t60 * sr)), k = 2 * Math.cos(w) * r, r2 = r * r, ph = rnd() * 0.6;
      let y1 = a * Math.sin(ph - w) / r, y2 = a * Math.sin(ph - 2 * w) / r2; const na = at * sr, end = Math.min(out.length, s0 + Math.ceil(t60 * 1.2 * sr));
      for (let i = s0, n = 0; i < end; i++, n++) { const y = k * y1 - r2 * y2; y2 = y1; y1 = y; out[i] += n < na ? y * (n / na) : y; }
    }
    return out;
  }
  // noise with an envelope: rises for `at`, then falls 60 dB in t60
  function hiss(sr, dur, a, at, t60, out = buf(sr, dur), t0 = 0) {
    const s0 = Math.floor(t0 * sr), na = Math.max(1, at * sr), r = Math.pow(10, -3 / (t60 * sr)); let e = a;
    for (let i = s0, n = 0; i < out.length; i++, n++) { if (n < na) out[i] += nz() * a * n / na; else { e *= r; out[i] += nz() * e; } }
    return out;
  }
  // a plucked string. o: t60, damp (0 bright … 0.5 dull loop), pick (where along the string), soft (width of the pluck, s), noise
  function string(sr, f, dur, o) {
    const out = buf(sr, dur), P = sr / f, damp = o.damp, g = Math.pow(10, -3 / (f * o.t60)), D0 = P - damp - 1.5, D = Math.floor(D0), fr = D0 - D + 0.5, C = (1 - fr) / (1 + fr);
    const L = new Float32Array(D + 2), w = Math.max(2, o.soft * sr), n = D + 1, ex = new Float32Array(n);
    for (let i = 0; i < n; i++) ex[i] = (i < w ? Math.sin(Math.PI * i / w) : 0) + nz() * (o.noise ?? 0.2);
    const pp = Math.max(1, Math.round(n * (o.pick ?? 0.2))); let mean = 0; for (let i = 0; i < n; i++) { L[i] = ex[i] - ex[(i - pp + n) % n]; mean += L[i]; } mean /= n;
    let lp = 0; const k = o.tone ?? 0.6; for (let i = 0; i < n; i++) { lp += (L[i] - mean - lp) * k; L[i] = lp; }
    let p = 0, x1 = 0, ax = 0, ay = 0; const N = D + 1;
    for (let i = 0; i < out.length; i++) {
      const v = L[p], y = g * ((1 - damp) * v + damp * x1); x1 = v; const z = C * y + ax - C * ay; ax = y; ay = z;
      L[p] = z; out[i] = v; if (++p >= N) p = 0;
    }
    return out;
  }
  const drive = (x, k) => { const n = Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / n; return x; };
  // peak to 1, a short fade in the last bit
  function done(x, sr, fade = 0.03) { let p = 1e-9; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > p) p = a; } const n = Math.floor(fade * sr), L = x.length; for (let i = 0; i < L; i++) x[i] = x[i] / p * (i > L - n ? (L - i) / n : 1); return x; }
  const body = (x, sr, list) => { const dry = x.slice(); for (const [f, q, k] of list) { const b = dry.slice(); biq(b, sr, 'bp', f, q); mix(x, b, k); } return x; };

  // ---------- the instruments: how one note is made. lo…hi: notes; every: semitones between rendered notes ----------
  const S1 = 44100, S2 = 32000, S3 = 24000;
  const PITCHED = {
    marimba: { sr: S1, lo: 43, hi: 96, every: 5, dur: m => 1.5 - (m - 43) * 0.018, make(sr, m, dur) { const f = fq(m), t = 1.5 * Math.pow(0.965, m - 43); const x = modes(sr, dur, [[f, 1, t, 0.002], [f * 3.98, 0.32, t * 0.22], [f * 9.9, 0.12, t * 0.07], [f * 1.003, 0.3, t * 0.8, 0.01]]); const k = hiss(sr, dur, 0.5, 0.001, 0.05); biq(k, sr, 'bp', 420 + f * 0.5, 1.2); return mix(x, k, 0.9); } },
    vibes: { sr: S1, lo: 50, hi: 96, every: 5, dur: m => 2.6 - (m - 50) * 0.02, make(sr, m, dur) { const f = fq(m), x = modes(sr, dur, [[f, 1, 4.2, 0.002], [f * 3.99, 0.2, 1.1], [f * 10.1, 0.07, 0.25], [f * 1.0015, 0.25, 3.6]]); const k = hiss(sr, dur, 0.14, 0.001, 0.03); biq(k, sr, 'bp', 1400, 1); mix(x, k); for (let i = 0; i < x.length; i++) x[i] *= 1 - 0.24 * (0.5 - 0.5 * Math.cos(TAU * 4.6 * i / sr)); return x; } },
    glock: { sr: S1, lo: 60, hi: 100, every: 6, dur: () => 1.7, make(sr, m, dur) { const f = fq(m); return modes(sr, dur, [[f, 1, 2.2], [f * 2.756, 0.42, 0.9], [f * 5.404, 0.2, 0.35], [f * 8.93, 0.09, 0.12]]); } },
    kalimba: { sr: S1, lo: 52, hi: 98, every: 5, dur: m => 1.6 - (m - 52) * 0.012, make(sr, m, dur) { const f = fq(m), x = modes(sr, dur, [[f, 1, 1.7, 0.001], [f * 2.01, 0.1, 0.8], [f * 5.42, 0.16, 0.16], [f * 6.3, 0.09, 0.1]]); const k = hiss(sr, dur, 0.35, 0.001, 0.035); biq(k, sr, 'bp', 900, 1); mix(x, k); const w = modes(sr, dur, [[210, 0.2, 0.1], [340, 0.1, 0.08]]); return mix(x, w); } },
    // the gamelan: a bronze bar over its bamboo tube, struck with a wooden mallet; and the great gong, which swells after the blow and beats slowly
    bronze: { sr: S1, lo: 52, hi: 88, every: 6, dur: () => 1.9, make(sr, m, dur) { const f = fq(m), x = modes(sr, dur, [[f, 1, 2.6, 0.001], [f * 2.71, 0.5, 1.0], [f * 5.15, 0.3, 0.45], [f * 8.43, 0.17, 0.2], [f * 12.2, 0.08, 0.09]]); const k = hiss(sr, dur, 0.3, 0.0005, 0.012); biq(k, sr, 'bp', 3200, 0.9); mix(x, k); return x; } },
    gongag: { sr: S2, lo: 40, hi: 46, every: 6, dur: () => 5.5, make(sr, m, dur) { const f = fq(m); return modes(sr, dur, [[f, 1, 7, 0.05], [f + 1.6, 0.8, 7, 0.05], [f * 1.49, 0.3, 3, 0.02], [f * 2.01, 0.6, 4, 0.02], [f * 2.01 + 2.1, 0.4, 4, 0.02], [f * 2.76, 0.28, 1.8], [f * 3.9, 0.2, 1.1], [f * 5.3, 0.13, 0.6], [f * 7.4, 0.07, 0.3]]); } },
    bell: { sr: S2, lo: 48, hi: 97, every: 6, dur: () => 3.4, make(sr, m, dur) { const f = fq(m); return modes(sr, dur, [[f * 0.5, 0.3, 5, 0.01], [f, 0.85, 4.2], [f * 1.002, 0.35, 3.6], [f * 1.19, 0.16, 2.0], [f * 1.5, 0.16, 1.6], [f * 2, 0.5, 2.2], [f * 2.52, 0.14, 1.0], [f * 3.01, 0.22, 0.9], [f * 4.17, 0.13, 0.5], [f * 5.43, 0.1, 0.3]]); } },
    musicbox: { sr: S1, lo: 60, hi: 103, every: 6, dur: () => 1.5, make(sr, m, dur) { const f = fq(m), x = modes(sr, dur, [[f, 1, 1.9], [f * 2.0, 0.12, 0.9], [f * 6.27, 0.17, 0.22], [f * 1.004, 0.4, 1.5]]); const k = hiss(sr, dur, 0.3, 0.0005, 0.012); biq(k, sr, 'hp', 3000, 0.7); return mix(x, k); } },
    // (a pan's octave and twelfth bloom a moment after the strike)
    steelpan: { sr: S1, lo: 50, hi: 93, every: 5, dur: m => 1.6 - (m - 50) * 0.01, make(sr, m, dur) { const f = fq(m); const x = modes(sr, dur, [[f, 1, 1.5, 0.002], [f * 2.004, 0.75, 1.1, 0.022], [f * 3.01, 0.3, 0.6, 0.03], [f * 4.05, 0.2, 0.35, 0.02], [f * 0.998, 0.35, 1.2, 0.01], [f * 5.2, 0.09, 0.12]]); const k = hiss(sr, dur, 0.25, 0.001, 0.02); biq(k, sr, 'bp', 1100, 0.9); return mix(x, k); } },
    // strings
    nylon: { sr: S2, lo: 40, hi: 88, every: 4, dur: m => 2.1 - (m - 40) * 0.022, make(sr, m, dur) { const f = fq(m), x = string(sr, f, dur, { t60: 3.6 * Math.pow(0.975, m - 40), damp: 0.36, pick: 0.27, soft: 0.0011, noise: 0.05, tone: 0.42 }); body(x, sr, [[104, 5, 0.9], [205, 7, 0.9], [410, 5, 0.4]]); const k = hiss(sr, dur, 0.05, 0.001, 0.05); biq(k, sr, 'bp', 700, 1.5); return biq(mix(x, k), sr, 'hp', 60, 0.7); } },
    archtop: { sr: S2, lo: 44, hi: 88, every: 4, dur: m => 1.3 - (m - 44) * 0.01, make(sr, m, dur) { const f = fq(m), x = string(sr, f, dur, { t60: 1.9 * Math.pow(0.98, m - 44), damp: 0.2, pick: 0.13, soft: 0.0004, noise: 0.16, tone: 0.8 }); body(x, sr, [[185, 4, 0.8], [390, 4, 1.0], [780, 3, 0.7]]); biq(x, sr, 'hp', 110, 0.7); return x; } },
    oud: { sr: S2, lo: 40, hi: 86, every: 4, dur: m => 1.5 - (m - 40) * 0.012, make(sr, m, dur) { const f = fq(m), o = { t60: 1.9 * Math.pow(0.978, m - 40), damp: 0.3, pick: 0.11, soft: 0.0006, noise: 0.12, tone: 0.65 }; const x = string(sr, f * 0.9985, dur, o); mix(x, string(sr, f * 1.0025, dur, o), 0.8); body(x, sr, [[125, 5, 0.8], [270, 6, 1.0], [620, 4, 0.8]]); const k = hiss(sr, dur, 0.12, 0.0005, 0.03); biq(k, sr, 'bp', 1900, 1.2); return biq(mix(x, k), sr, 'hp', 70, 0.7); } },
    // surf guitar: the bridge pickup hears the string near its end; a little valve warmth
    surf: { sr: S2, lo: 45, hi: 90, every: 4, dur: () => 1.5, make(sr, m, dur) { const f = fq(m), x = string(sr, f, dur, { t60: 2.6 * Math.pow(0.982, m - 45), damp: 0.14, pick: 0.08, soft: 0.0003, noise: 0.12, tone: 0.9 }); const n = Math.max(2, Math.round(sr / f * 0.07)), y = x.slice(); for (let i = n; i < x.length; i++) y[i] -= x[i - n] * 0.8; biq(y, sr, 'pk', 2600, 1, 5); biq(y, sr, 'hp', 120, 0.7); done(y, sr); return drive(y, 1.6); } },
    // a psaltery: pairs of brass wires struck with quills, over a box
    psalt: { sr: S2, lo: 50, hi: 92, every: 6, dur: m => 2.6 - (m - 50) * 0.026, make(sr, m, dur) { const f = fq(m), o = { t60: 4.6 * Math.pow(0.975, m - 50), damp: 0.13, pick: 0.09, soft: 0.0003, noise: 0.08, tone: 0.85 }, x = string(sr, f * 0.9988, dur, o); mix(x, string(sr, f * 1.0018, dur, o), 0.85); body(x, sr, [[330, 4, 0.6], [780, 5, 0.6]]); return biq(x, sr, 'hp', 110, 0.7); } },
    harp: { sr: S2, lo: 43, hi: 96, every: 5, dur: m => 2.4 - (m - 43) * 0.02, make(sr, m, dur) { const f = fq(m), x = string(sr, f, dur, { t60: 4.4 * Math.pow(0.97, m - 43), damp: 0.3, pick: 0.42, soft: 0.0012, noise: 0.03, tone: 0.5 }); return body(x, sr, [[160, 3, 0.4], [320, 3, 0.4]]); } },
    // basses (the double bass thumps a little; harmonics stay in, so it carries on a phone)
    upright: { sr: S3, lo: 28, hi: 60, every: 4, dur: () => 1.7, make(sr, m, dur) { const f = fq(m), x = string(sr, f, dur, { t60: 1.9, damp: 0.42, pick: 0.17, soft: 0.0022, noise: 0.04, tone: 0.34 }); body(x, sr, [[98, 4, 0.7], [190, 5, 0.6], [430, 3, 0.5]]); mix(x, modes(sr, dur, [[f, 0.35, 0.9, 0.012], [f * 2, 0.18, 0.5, 0.01]])); const k = hiss(sr, dur, 0.16, 0.002, 0.05); biq(k, sr, 'lp', 900, 0.7); return mix(x, k); } },
    // an electric guitar through a valve amplifier turned up: a root, fifth and octave struck together and driven as one (their sums and
    // differences are what makes it growl), and one string alone, driven till it sings; both through a loudspeaker, which has no top
    crunch: { sr: S2, lo: 38, hi: 62, every: 4, dur: () => 2.6, make(sr, m, dur) { let x = buf(sr, dur); [[0, 1], [7, 0.8], [12, 0.6]].forEach(([k, a], i) => { const f = fq(m + k), s = string(sr, f, dur, { t60: 5, damp: 0.12, pick: 0.13, soft: 0.0006, noise: 0.25, tone: 0.8 }), d = Math.floor(i * 0.004 * sr); let p = 1e-9; for (const v of s) p = Math.max(p, Math.abs(v)); for (let j = d; j < x.length; j++) x[j] += s[j - d] / p * a; }); biq(x, sr, 'hp', 110, 0.7); drive(x, 7); for (let i = 0; i < x.length; i++) x[i] += 0.12 * x[i] * x[i]; biq(x, sr, 'hp', 75, 0.7); biq(x, sr, 'pk', 420, 0.8, -4); biq(x, sr, 'pk', 2100, 0.9, 6); biq(x, sr, 'lp', 4300, 0.8); biq(x, sr, 'lp', 5200, 0.7); return x; } },
    // a banjo: thin steel strings over a drumhead, loud at once and soon gone, a knock of the skin in each note
    banjo: { sr: S1, lo: 46, hi: 86, every: 4, dur: () => 0.9, make(sr, m, dur) { const f = fq(m), x = string(sr, f, dur, { t60: 0.95 * Math.pow(0.985, m - 46), damp: 0.07, pick: 0.07, soft: 0.0002, noise: 0.1, tone: 0.95 }); done(x, sr); body(x, sr, [[520, 2.5, 0.9], [980, 3, 0.7], [2600, 1.5, 0.6]]); biq(x, sr, 'hp', 170, 0.7); return mix(x, modes(sr, dur, [[290, 0.5, 0.06], [470, 0.35, 0.05], [710, 0.2, 0.035]]), 0.8); } },
    // a harpsichord: brass strings struck by a quill, two to a key and a third an octave up, all bright and hardly fading; the jack's click
    harpsi: { sr: S1, lo: 36, hi: 88, every: 4, dur: m => 2.3 - (m - 36) * 0.02, make(sr, m, dur) { const f = fq(m), o = { t60: 7.5 * Math.pow(0.984, m - 36), damp: 0.01, pick: 0.15, soft: 0.0002, noise: 0.05, tone: 0.95 }, x = string(sr, f * 0.9993, dur, o); mix(x, string(sr, f * 1.0009, dur, Object.assign({}, o, { pick: 0.23 })), 0.8); mix(x, string(sr, f * 2.0015, dur, Object.assign({}, o, { t60: o.t60 * 0.6 })), 0.32); body(x, sr, [[240, 2.5, 0.4], [620, 3, 0.35]]); done(x, sr); return mix(biq(x, sr, 'hp', 60, 0.7), hiss(sr, dur, 0.10, 0.0005, 0.02)); } },
    // a long zither (guqin, guzheng): silk and metal over a hollow board, plucked with the nail, ringing long and dark
    zither: { sr: S2, lo: 36, hi: 88, every: 4, dur: m => 3.6 - (m - 36) * 0.03, make(sr, m, dur) { const f = fq(m), x = string(sr, f, dur, { t60: 9 * Math.pow(0.983, m - 36), damp: 0.10, pick: 0.22, soft: 0.0010, noise: 0.03, tone: 0.6 }); done(x, sr); mix(x, modes(sr, dur, [[175, 0.10, 0.12], [410, 0.05, 0.07]])); return body(x, sr, [[210, 3, 0.55], [460, 3, 0.4], [1500, 2, 0.25]]); } },
    // a grand piano with the pedal down: the strings ring on
    grand: { sr: S3, lo: 36, hi: 90, every: 6, dur: () => 4.5, make(sr, m, dur) { const f = fq(m), B = 0.0003 * Math.pow(2, (m - 60) / 14), L = [], T = 13 * Math.pow(0.978, m - 36), n = Math.min(16, Math.floor(8000 / f)); for (let h = 1; h <= n; h++) { const fh = f * h * Math.sqrt(1 + B * h * h), a = Math.exp(-h * (0.30 + (m - 36) * 0.005)); L.push([fh, a * 0.6, T / (1 + h * 0.4) * 0.4, 0.003], [fh * 1.0006, a * 0.45, T / (1 + h * 0.25)]); } const x = modes(sr, dur, L), k = hiss(sr, dur, 0.2, 0.001, 0.04); biq(k, sr, 'lp', 480, 0.9); return mix(x, k); } },
    solo: { sr: S2, lo: 52, hi: 92, every: 4, dur: () => 3, make(sr, m, dur) { const f = fq(m), x = string(sr, f, dur, { t60: 7, damp: 0.1, pick: 0.2, soft: 0.0007, noise: 0.15, tone: 0.7 }); done(x, sr); biq(x, sr, 'hp', 140, 0.7); drive(x, 14); biq(x, sr, 'pk', 1100, 0.8, 5); biq(x, sr, 'lp', 3600, 0.8); biq(x, sr, 'lp', 4600, 0.7); return x; } },
    ebass: { sr: S3, lo: 28, hi: 67, every: 4, dur: () => 1.8, make(sr, m, dur) { const f = fq(m), x = string(sr, f, dur, { t60: 3.2, damp: 0.3, pick: 0.14, soft: 0.0013, noise: 0.05, tone: 0.5 }); mix(x, modes(sr, dur, [[f, 0.5, 1.8, 0.006]])); biq(x, sr, 'pk', 750, 0.9, 4); done(x, sr); return drive(x, 1.4); } },
    slap: { sr: S3, lo: 34, hi: 67, every: 5, dur: () => 0.8, make(sr, m, dur) { const f = fq(m), x = string(sr, f, dur, { t60: 1.6, damp: 0.12, pick: 0.06, soft: 0.0005, noise: 0.25, tone: 0.95 }); const k = hiss(sr, dur, 0.5, 0.0005, 0.018); biq(k, sr, 'hp', 2200, 0.8); mix(x, k); mix(x, modes(sr, dur, [[f, 0.4, 0.8, 0.004]])); done(x, sr); return drive(x, 1.8); } },
    // Rhodes: a tine, its tone bar, and a pickup that barks (the asymmetric bend adds the octave)
    ep: { sr: S2, lo: 36, hi: 93, every: 5, dur: m => 2.6 - (m - 36) * 0.018, make(sr, m, dur) { const f = fq(m), x = modes(sr, dur, [[f, 1, 4.2 * Math.pow(0.978, m - 36), 0.0015], [f * 1.001, 0.25, 2.4]]); for (let i = 0; i < x.length; i++) { const v = x[i]; x[i] = v + 0.5 * v * v + 0.22 * v * v * v; } mix(x, modes(sr, dur, [[f * 7.1, 0.16, 0.35], [f * 12.4, 0.05, 0.14]])); const k = hiss(sr, dur, 0.1, 0.0005, 0.012); biq(k, sr, 'bp', 2200, 1); biq(mix(x, k), sr, 'hp', 50, 0.7); return x; } },
    // piano: stretched partials, two strings a hair apart, a fast then a slow fall, a felt knock
    piano: { sr: S2, lo: 33, hi: 95, every: 5, dur: m => 3.2 - (m - 33) * 0.03, make(sr, m, dur) { const f = fq(m), B = 0.00035 * Math.pow(2, (m - 60) / 14), L = [], T = 5.5 * Math.pow(0.968, m - 33); const n = Math.min(18, Math.floor(9000 / f)); for (let h = 1; h <= n; h++) { const fh = f * h * Math.sqrt(1 + B * h * h), a = Math.exp(-h * (0.24 + (m - 33) * 0.004)) * (h % 8 === 0 ? 0.15 : 1) * (h === 1 ? 0.8 : 1); L.push([fh, a * 0.65, T / (1 + h * 0.35) * 0.35, 0.002], [fh * 1.0007, a * 0.4, T / (1 + h * 0.22)]); } const x = modes(sr, dur, L); const k = hiss(sr, dur, 0.35, 0.001, 0.045); biq(k, sr, 'lp', 520, 0.9); return mix(x, k); } },
  };
  const metalNoise = (sr, dur, list, t60, k) => modes(sr, dur, list.map(([f, a]) => [f * (1 + nz() * 0.01), a, t60 * (0.6 + rnd() * 0.8)]), undefined, 0).map(v => v * k);
  const cym = (n, lo, hi) => { const L = []; for (let i = 0; i < n; i++) L.push([lo * Math.pow(hi / lo, rnd()), 0.4 + rnd() * 0.6]); return L; };
  // drums: n takes of each, so no two strokes in a row are the same
  const DRUMS = {
    snare: { n: 4, make(sr) { const d = 0.36, x = modes(sr, d, [[188, 1, 0.13], [329, 0.55, 0.09], [476, 0.25, 0.06]]); const k = hiss(sr, d, 0.9, 0.001, 0.2 + rnd() * 0.03); biq(k, sr, 'hp', 1500, 0.7); biq(k, sr, 'pk', 4200 + nz() * 500, 0.9, 5); mix(x, k, 0.75); const c = hiss(sr, d, 0.7, 0.0004, 0.012); biq(c, sr, 'bp', 2400, 0.8); return drive(done(mix(x, c), sr), 1.5); } },
    brush: { n: 5, make(sr) { const d = 0.17, x = buf(sr, d); for (let i = 0; i < 14; i++) hiss(sr, d, 0.4 + rnd() * 0.5, 0.0015, 0.02 + rnd() * 0.05, x, rnd() * 0.022); biq(x, sr, 'bp', 3600 + nz() * 500, 0.55); return mix(x, modes(sr, d, [[210, 0.05, 0.06]])); } },
    sweep: { n: 4, make(sr) { const d = 0.42, x = buf(sr, d); for (let i = 0; i < x.length; i++) { const u = i / x.length; x[i] = nz() * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 1.6) * (0.75 + 0.25 * Math.sin(u * 60 + rnd())); } biq(x, sr, 'bp', 3000 + rnd() * 900, 0.5); return x; } },
    rim: { n: 3, make(sr) { const d = 0.12, x = modes(sr, d, [[1720 + nz() * 20, 1, 0.045], [2630, 0.5, 0.03], [830, 0.45, 0.05], [3900, 0.25, 0.015]]); const c = hiss(sr, d, 0.6, 0.0003, 0.008); biq(c, sr, 'hp', 2500, 0.7); return mix(x, c); } },
    hat: { n: 5, make(sr) { const d = 0.12, x = metalNoise(sr, d, cym(26, 5200, 15000), 0.05, 0.12); const k = hiss(sr, d, 0.8, 0.0008, 0.045 + rnd() * 0.012); biq(k, sr, 'hp', 7200, 0.8); return biq(mix(x, k), sr, 'hp', 5000, 0.7); } },
    openhat: { n: 3, make(sr) { const d = 0.6, x = metalNoise(sr, d, cym(44, 4600, 15500), 0.42, 0.1); const k = hiss(sr, d, 0.55, 0.001, 0.36); biq(k, sr, 'hp', 7000, 0.8); return biq(mix(x, k), sr, 'hp', 4400, 0.7); } },
    ride: { n: 4, make(sr) { const d = 1.4, x = metalNoise(sr, d, cym(46, 2600, 13000), 1.3, 0.05); mix(x, modes(sr, d, [[3110 + nz() * 30, 0.5, 0.22], [4630, 0.45, 0.18], [6170, 0.3, 0.12]])); const k = hiss(sr, d, 0.3, 0.0008, 0.12); biq(k, sr, 'hp', 6000, 0.7); return mix(x, k); } },
    crash: { n: 2, make(sr) { const d = 2.6, x = metalNoise(sr, d, cym(70, 900, 14500), 2.6, 0.06); const k = hiss(sr, d, 0.5, 0.004, 1.3); biq(k, sr, 'hp', 3500, 0.6); return mix(x, k); } },
    clap: { n: 3, make(sr) { const d = 0.34, x = buf(sr, d); for (const o of [0, 0.010 + rnd() * 0.002, 0.021 + rnd() * 0.002]) hiss(sr, d, 0.7, 0.0004, 0.022, x, o); hiss(sr, d, 0.7, 0.0006, 0.2, x, 0.031); biq(x, sr, 'bp', 1350 + nz() * 80, 1.0); return biq(x, sr, 'pk', 2700, 1.2, 4); } },
    shaker: { n: 5, make(sr) { const d = 0.13, x = buf(sr, d); for (let i = 0; i < 46; i++) { const u = rnd(), w = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 1.4); hiss(sr, d, 0.3 * w, 0.0003, 0.008, x, 0.004 + u * 0.085); } biq(x, sr, 'hp', 4800, 0.7); return biq(x, sr, 'pk', 7600, 1, 5); } },
    tamb: { n: 4, make(sr) { const d = 0.3, x = buf(sr, d); for (let j = 0; j < 5; j++) modes(sr, d, cym(9, 6200, 13500).map(([f, a]) => [f, a * 0.14, 0.08 + rnd() * 0.12]), x, rnd() * 0.02); const k = hiss(sr, d, 0.3, 0.001, 0.05); biq(k, sr, 'hp', 7000, 0.7); return mix(x, k); } },
    // (a conga is struck at 250 Hz here and played back at its own pitch)
    conga: { n: 4, make(sr) { const d = 0.5, f = 250, x = buf(sr, d); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; ph += TAU * f * (1 + 0.32 * Math.exp(-t * 60)) / sr; x[i] = Math.sin(ph) * Math.exp(-t * 11); } mix(x, modes(sr, d, [[f * 1.593, 0.3, 0.12], [f * 2.14, 0.22, 0.08], [f * 2.9, 0.1, 0.05]])); const c = hiss(sr, d, 0.45, 0.0005, 0.02); biq(c, sr, 'bp', 1500 + rnd() * 300, 0.9); return mix(x, c); } },
    doum: { n: 3, make(sr) { const d = 0.6, x = buf(sr, d); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; ph += TAU * (76 + 38 * Math.exp(-t * 24)) / sr; x[i] = Math.sin(ph) * Math.exp(-t * 7); } mix(x, modes(sr, d, [[168, 0.22, 0.2], [233, 0.12, 0.12]])); const c = hiss(sr, d, 0.25, 0.001, 0.03); biq(c, sr, 'bp', 700, 0.9); return drive(mix(x, c), 1.2); } },
    tek: { n: 4, make(sr) { const d = 0.16, x = modes(sr, d, [[690 + nz() * 12, 0.8, 0.07], [1180, 0.5, 0.05], [1930, 0.4, 0.035], [2750, 0.25, 0.03]]); const c = hiss(sr, d, 0.8, 0.0003, 0.025); biq(c, sr, 'bp', 3600, 0.9); return mix(x, c); } },
    frame: { n: 3, make(sr) { const d = 0.9, x = buf(sr, d); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; ph += TAU * (58 + 20 * Math.exp(-t * 14)) / sr; x[i] = Math.sin(ph) * Math.exp(-t * 5) * Math.min(1, t * 260); } mix(x, modes(sr, d, [[121, 0.25, 0.35], [174, 0.12, 0.22]])); const c = hiss(sr, d, 0.18, 0.003, 0.09); biq(c, sr, 'lp', 900, 0.7); return mix(x, c); } },
    cowbell: { n: 2, make(sr) { return drive(modes(sr, 0.45, [[562, 1, 0.3], [845, 0.8, 0.26], [1510, 0.35, 0.12], [2210, 0.2, 0.08], [3120, 0.12, 0.05]]), 1.6); } },
    tom: { n: 3, make(sr) { const d = 0.8, x = buf(sr, d); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; ph += TAU * 110 * (1 + 0.45 * Math.exp(-t * 26)) / sr; x[i] = Math.sin(ph) * Math.exp(-t * 6.5); } mix(x, modes(sr, d, [[175, 0.25, 0.2], [236, 0.14, 0.14]])); const c = hiss(sr, d, 0.4, 0.0005, 0.02); biq(c, sr, 'bp', 2200, 0.7); return drive(mix(x, c), 1.4); } },
    // things with one pitch that get tuned: struck at 1000 Hz
    block: { n: 2, make(sr) { return modes(sr, 0.16, [[1000, 1, 0.075], [2420, 0.35, 0.03], [3710, 0.15, 0.018], [620, 0.2, 0.05]]); } },
    agogo: { n: 2, make(sr) { return modes(sr, 0.5, [[1000, 1, 0.34], [2710, 0.42, 0.16], [4480, 0.16, 0.08], [1007, 0.3, 0.3]]); } },
    plate: { n: 3, make(sr) { return modes(sr, 1.6, [[1000, 0.7, 1.2], [1407 + nz() * 8, 0.6, 0.9], [2150, 0.5, 0.6], [2935 + nz() * 20, 0.4, 0.4], [3870, 0.3, 0.3], [5230, 0.2, 0.15], [1003, 0.4, 1.0]]); } },
    crackle: { n: 6, make(sr) { const x = hiss(sr, 0.03, 1, 0.0001, 0.006 + rnd() * 0.01); return biq(x, sr, 'bp', 1800 + rnd() * 3200, 0.9); } },
    drop: { n: 6, make(sr) { const d = 0.12, x = buf(sr, d), f0 = 700 + rnd() * 900; let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; ph += TAU * f0 * (1 + t * (7 + rs % 5)) / sr; x[i] = Math.sin(ph) * Math.exp(-t * 60) * Math.min(1, t * 900); } return x; } },
  };
  function kick(sr, f0, f1, dec) {
    const d = dec * 1.7 + 0.1, x = buf(sr, d); let ph = 0;
    for (let i = 0; i < x.length; i++) { const t = i / sr; ph += TAU * (f1 + (f0 - f1) * Math.exp(-t * 32) + f0 * 1.6 * Math.exp(-t * 300)) / sr; x[i] = Math.sin(ph) * Math.exp(-Math.max(0, t - 0.02) * 4.6 / dec) * Math.min(1, t * 1200); }
    const c = hiss(sr, d, 0.5, 0.0003, 0.012); biq(c, sr, 'bp', 3100, 0.7); mix(x, c, 0.6); mix(x, modes(sr, d, [[f1 * 3.1, 0.08, 0.1]]));
    return done(drive(x, 1.7), sr);
  }

  // ---------- sections: loops with no seam ----------
  // every harmonic is a handful of partials spread a few cents apart, each a whole number of turns per loop: many
  // players on one note, and the end runs into the beginning
  function ens(sr, f, sec, spec, spread, n, vary = 0) {
    const L = Math.round(sr * sec), x = new Float32Array(L), top = Math.min(sr * 0.42, 11000);
    for (let h = 1; h * f < top; h++) {
      const a = typeof spec === 'function' ? spec(h, h * f) : (spec[h - 1] || 0); if (a < 0.002) continue;
      for (let j = 0; j < n; j++) {
        const c = n === 1 ? 0 : Array.isArray(spread) ? spread[j] : ((j / (n - 1)) * 2 - 1) * spread * (0.8 + rnd() * 0.4), k = Math.round(f * h * Math.pow(2, c / 1200) * sec), w = TAU * k / L, ph = rnd() * TAU, m = a / Math.sqrt(n) * (1 + nz() * vary);
        let y1 = m * Math.sin(ph - w), y2 = m * Math.sin(ph - 2 * w); const q = 2 * Math.cos(w); for (let i = 0; i < L; i++) { const y = q * y1 - y2; y2 = y1; y1 = y; x[i] += y; }
      }
    }
    return x;
  }
  const form = (F) => (h, f) => { let a = 0; for (const [c, bw, g] of F) a += g / (1 + Math.pow((f - c) / bw, 2)); return a / Math.pow(h, 0.55); };
  const LOOPS = {
    strings: { sr: S2, lo: 42, hi: 90, every: 6, sec: 2.7, make: (sr, f, sec) => ens(sr, f, sec, (h, F) => Math.pow(h, -1.15) * (1 + 0.8 / (1 + Math.pow((F - 1100) / 500, 2))) / (1 + Math.pow(F / 4200, 3)), 13, 5, 0.3) },
    choir: { sr: S2, lo: 42, hi: 84, every: 6, sec: 2.7, make: (sr, f, sec) => ens(sr, f, sec, form([[640, 130, 1], [1080, 160, 0.55], [2650, 300, 0.16], [3300, 400, 0.08], [f, 90, 0.5]]), 15, 5, 0.3) },
    pad: { sr: S3, lo: 42, hi: 90, every: 6, sec: 2.9, make: (sr, f, sec) => ens(sr, f, sec, h => 1 / h, 10, 4, 0.2) },
    organ: { sr: S2, lo: 42, hi: 90, every: 6, sec: 1.6, make(sr, f, sec) { const x = ens(sr, f, sec, [1, 0.62, 0.42, 0.12, 0, 0.1, 0, 0.06], [-2, 3], 2); return x; } },
    // the pipe organ in the minster: the full principal chorus (8', 4', 2 2/3', 2' and a mixture that folds back as it climbs), two soft flutes, a cornet for a tune, and the pedal with its 16'
    plein: { sr: S2, lo: 48, hi: 90, every: 6, sec: 2.3, make: (sr, f, sec) => ens(sr, f, sec, (h, F) => ([1, 0.92, 0.36, 0.7, 0.1, 0.34, 0.05, 0.4, 0, 0.07, 0, 0.2, 0, 0, 0, 0.16][h - 1] || 0) / (1 + Math.pow(F / 5200, 3)), [-3, 2], 2) },
    bourdon: { sr: S2, lo: 48, hi: 84, every: 6, sec: 2.3, make: (sr, f, sec) => ens(sr, f, sec, [1, 0.3, 0.2, 0.05, 0.04, 0.03], [-2, 2], 2) },
    cornet: { sr: S2, lo: 60, hi: 84, every: 6, sec: 2.3, make: (sr, f, sec) => ens(sr, f, sec, (h, F) => ([1, 0.75, 0.8, 0.5, 0.6, 0.22, 0.1, 0.14][h - 1] || 0) / (1 + Math.pow(F / 4800, 3)), [-3, 3], 2) },
    pedale: { sr: S2, lo: 36, hi: 54, every: 6, sec: 3.1, make: (sr, f, sec) => ens(sr, f / 2, sec, (h, F) => ([0.5, 1, 0.2, 0.62, 0.14, 0.34, 0.08, 0.26, 0.05, 0.1, 0, 0.12][h - 1] || 0) / (1 + Math.pow(F / 2600, 3)), [-2, 2], 2) },
    accordion: { sr: S2, lo: 45, hi: 93, every: 6, sec: 1.8, make: (sr, f, sec) => ens(sr, f, sec, (h, F) => (SPEC.reed[h - 1] || 0) / (1 + Math.pow(F / 3800, 2)), [-4, 0, 4], 3) },
  };
  // ---------- the store ----------
  const have = {}, jobs = [], kicks = {};
  const toBuf = (x, sr) => { const b = new AudioBuffer({ length: x.length, numberOfChannels: 1, sampleRate: sr }); b.copyToChannel(x, 0); return b; };
  // what's heard first is made first (you start at the observatory)
  const ORDER = ['marimba', 'kalimba', 'glock', 'bell', 'choir', 'piano', 'strings', 'harp', 'nylon', 'upright', 'hat', 'snare', 'brush', 'sweep', 'rim', 'shaker', 'archtop', 'ebass', 'ep', 'conga', 'oud', 'steelpan', 'vibes', 'musicbox', 'bronze', 'gongag'];
  function plan() {
    const keys = [...ORDER, ...Object.keys(LOOPS), ...Object.keys(PITCHED), ...Object.keys(DRUMS)].filter((k, i, a) => a.indexOf(k) === i);
    for (const k of keys) { const P = PITCHED[k] || LOOPS[k]; have[k] = { notes: [], ready: false }; if (P) { const L = []; for (let m = P.lo; m <= P.hi + P.every / 2; m += P.every) L.push(m); L.forEach((m, i) => jobs.push([k, m, i === L.length - 1])); } else for (let i = 0; i < DRUMS[k].n; i++) jobs.push([k, i, i === DRUMS[k].n - 1]); }
  }
  // render for about `ms`; true when everything is there
  function step(ms = 4) {
    if (!BANK.on) return true; if (!BANK.planned) { BANK.planned = true; try { new AudioBuffer({ length: 1, numberOfChannels: 1, sampleRate: 44100 }); } catch (e) { BANK.on = false; return true; } plan(); BANK.total = jobs.length; }
    const t0 = performance.now();
    while (jobs.length && performance.now() - t0 < ms) {
      const [k, m, last] = jobs.shift(), P = PITCHED[k], Q = LOOPS[k], H = have[k]; rs = (k.length * 7919 + k.charCodeAt(0) * 31 + m * 104729) >>> 0;
      if (Q) { const x = Q.make(Q.sr, fq(m), Q.sec); let e = 0; for (let i = 0; i < x.length; i++) e += x[i] * x[i]; const g = 0.25 / Math.sqrt(e / x.length); for (let i = 0; i < x.length; i++) x[i] *= g; H.notes.push([m, toBuf(x, Q.sr)]); }
      else if (P) { const d = P.dur(m); H.notes.push([m, toBuf(done(P.make(P.sr, m, d), P.sr), P.sr)]); } else H.notes.push([m, toBuf(done(DRUMS[k].make(S1), S1), S1)]);
      if (last) H.ready = true;
    }
    return !jobs.length;
  }
  // the nearest rendered note, and how fast to play it for note m
  function pick(k, m) { const H = have[k]; if (!H || !H.ready) return null; const P = PITCHED[k] || LOOPS[k], i = Math.max(0, Math.min(H.notes.length - 1, Math.round((m - P.lo) / P.every))), [r, b] = H.notes[i]; return [b, Math.pow(2, (m - r) / 12)]; }
  function hit(k) { const H = have[k]; if (!H || !H.ready) return null; const n = H.notes.length; H.i = ((H.i || 0) + 1 + (n > 2 ? Math.floor(Math.random() * (n - 1)) : 0)) % n; return H.notes[H.i][1]; }
  function kickOf(f0, f1, dec) { const key = f0 + '/' + f1 + '/' + dec; return kicks[key] || (kicks[key] = toBuf(kick(S1, f0, f1, dec), S1)); }

  // ---------- spectra for the live winds, strings and reeds (level of each harmonic) ----------
  const SPEC = {
    flute: [1, 0.42, 0.16, 0.09, 0.03, 0.015], clar: [1, 0.05, 0.62, 0.06, 0.38, 0.1, 0.24, 0.1, 0.13, 0.07, 0.08, 0.04, 0.04],
    trumpet: [0.7, 0.9, 1, 0.92, 0.75, 0.58, 0.42, 0.3, 0.21, 0.15, 0.1, 0.07, 0.05, 0.03], mute: [0.35, 0.3, 0.42, 0.7, 1, 0.95, 0.6, 0.34, 0.36, 0.42, 0.3, 0.2, 0.12, 0.08],
    sax: [1, 0.8, 0.62, 0.7, 0.42, 0.3, 0.34, 0.2, 0.14, 0.11, 0.08, 0.05, 0.03], reed: [0.8, 0.9, 1, 0.7, 0.75, 0.55, 0.5, 0.42, 0.34, 0.26, 0.2, 0.15, 0.12, 0.09, 0.06],
    // (a shawm: a double reed blown hard, all the strength in the third to the sixth; a rebec: three gut strings on a hollowed pear; a singer's own cords)
    shawm: [0.42, 0.62, 1, 0.95, 0.9, 0.72, 0.5, 0.42, 0.36, 0.28, 0.2, 0.15, 0.11, 0.08, 0.05], rebec: [0.55, 0.9, 1, 0.62, 0.7, 0.42, 0.46, 0.3, 0.26, 0.16, 0.14, 0.1, 0.07, 0.05], recorder: [1, 0.06, 0.24, 0.03, 0.06, 0.012], voice: [1, 0.72, 0.55, 0.44, 0.37, 0.31, 0.27, 0.24, 0.21, 0.19, 0.17, 0.15, 0.14, 0.13, 0.12, 0.11, 0.1, 0.09],
    // (a valve glowing in the steam: hardly more than the note itself)
    haze: [1, 0.26, 0.09, 0.05, 0.02, 0.01],
    // (a games console: a pulse wave, a quarter of it up)
    pulse: Array.from({ length: 24 }, (_, i) => Math.abs(Math.sin((i + 1) * Math.PI / 4)) / (i + 1)), square: Array.from({ length: 24 }, (_, i) => i % 2 ? 0 : 1 / (i + 1)),
    melodica: [1, 0.7, 0.8, 0.45, 0.42, 0.26, 0.22, 0.14, 0.1, 0.07, 0.05], horn: [1, 0.95, 0.8, 0.58, 0.4, 0.27, 0.18, 0.12, 0.08, 0.05, 0.03],
    strings: [1, 0.62, 0.48, 0.42, 0.3, 0.24, 0.2, 0.15, 0.12, 0.09, 0.07, 0.05, 0.04, 0.03, 0.02],
  };
  return { on: true, planned: false, total: 0, step, pick, hit, kickOf, SPEC, PITCHED, DRUMS, LOOPS, get left() { return jobs.length; }, _raw: { kick, done, S1 } };
})();

// ============================================================
//  THE MIX — how loud each instrument is in each place, in dB on top of its own level (stage.js, LV).
//  Set by measuring every instrument alone (tools/aud_mix.py): the tune on top, then a second voice, then the bass,
//  the drums, the chords. A place's name: its band ('canalsN': at night) · '@' and a spot's name: what is added there · '>': your moves ·
//  '~': seasons, weather, the evening. '_' is for every instrument not named.
// ============================================================
const MIX = {
  T: {
    obs: { marimba: 13, glock: 8, drone: -3, sub: -12, seq: 6, bell: 9.5, kalimba: 6, piano: 12, strings: -0.5, harp: 8.5, flute: 5.5, musicbox: 11, upright: -3.5 },
    park: { frame: -1, shaker: 4, pluck: 5, upright: -5, drone: 3.5, rim: 3.5, kalimba: 4, strings: 0.5, harp: 4 },
    business: { kick: -4.5, hat: 5.5, ebass: -9.5, ep: 2, shaker: 6, chop: 13, snare: 3.5, brush: -2, conga: -4, vibes: 5, trumpet: 0.5, crash: 13.5, tamb: 7, flute: 10.5, strings: 3.5, ride: 3.5, upright: -5.5, piano: 9 },
    oldtown: { chop: 9, upright: -5, brush: 3.5, clar: 0.5, accordion: 2.5, glock: 6.5, fiddle: 4, harp: 1, musicbox: 1 },
    market: { agogo: 2.5, shaker: 3, chop: 5, kick: -3, ebass: -9, tek: 4, hat: 2, organ: 4.5, rim: 1, conga: -1.5, snare: 12, brass: 2, vox: 5.5, pluck: 9, tamb: 3.5, doum: -5, drone: -1, upright: -3, flute: 1 },
    canals: { hat: 6, sub: -7.5, ebass: -6, organ: 5, chop: 5.5, kick: -7, rim: 0.5, melodica: 4, conga: -3, metal: 4.5, trumpet: -1, strings: 6, piano: 13.5, skank: 13 },
    docks: { kick: -3, hat: 4.5, ebass: -7, clap: 8.5, snare: 8, seq: 9, sub: -5, pad: -4, crash: 6, chop: 5.5, clar: 6, rim: 5, bell: 16.5, waves: 9.5, foghorn: -2, shaker: 16, vibes: 8 },
    lake: { rim: 3.5, shaker: 2.5, chop: 4, upright: -5.5, steelpan: 7, pad: 4.5, conga: -1.5, waves: -3, flute: 1, vibes: 6, strings: 2.5, piano: 10.5, brush: 6 },
    lido: { ebass: -8.5, twang: 8, vibes: 7, pluck: 4, organ: 2, kick: -3 },
    isle: { recorder: -3.5, shawm: 5, rebec: 5, psalt: 6, trompette: 5, hurdy: 1.5, pluck: 9, frame: -4, waves: 3, tamb: 5, bell: 4.5 },
    canalsN: { hat: 6, sub: -8.5, ebass: -3, organ: 5, chop: 5.5, kick: -7, rim: 0.5, melodica: 10.5, conga: -3, metal: 4.5, trumpet: -1, strings: 9, piano: 16, skank: 13 },
    '~': { _: 4 },
    '@frogs': { _: 4 },
    '@busk_trumpet': { _: 1.5 },
    '@busk_sax': { _: 3 },
    '@busk_flute': { _: 1.5 },
    '@busk_oud': { _: 12.5 },
    '@busk_accordion': { _: 9 },
    '@busk_pan': { _: 8.5 },
    '@rooftop': { _: -1 },
    '@march': { _: -3.5, ebass: -8.5 },
    '@crag': { _: 4, brass: 0 },
    '@rink': { _: 3 },
    '@fair': { _: 0.5 },
    '@castle': { _: 0, recorder: -3.5, cello: 2, frame: -2, pluck: 8 },
    '@diner': { _: 0, upright: -9, choir: 2, rag: 5, brush: 6, ride: 11, crackle: 8 },
    '@museum': { _: 6, cello: 4 },
    '@underground': { _: 0, glow: -9.5, kick: -7, sub: -15, dub: -3, seq: 9, hat: 5, clap: 8, shaker: 10, rim: 5, glock: 6 },
    '@arcade': { _: 0, chip: 2, kick: -5, snare: 5, hat: 10 },
    '@cinema': { _: 0, rag: 4.5, shaker: 14, woodblock: 0 },
    '@salon': { _: 2, ebass: -3 },
    '@gondolaride': { _: 7 },
    '>obs': { bell: 6, musicbox: 8, drone: 3, pad: 5, _: 4 },
    '>park': { marimba: 16, kalimba: 11, upright: -2, frame: 0, pluck: 10, _: 4 },
    '>business': { ep: 16, vibes: 12, ebass: -5, brass: 10, conga: 2, kick: 0, _: 4 },
    '>market': { pluck: 17, ebass: -4, organ: 12, doum: 2, _: 4 },
    '>canals': { vibes: 13, chop: 12, sub: -8.5, skank: 15, kick: -2, _: 4 },
    '>oldtown': { pluck: 16, glock: 11, upright: -1, accordion: 12, chop: 12, _: 4 },
    '>docks': { acid: 9, seq: 18, metal: 2, skank: 15, clap: 8, kick: -1, _: 4 },
    '>lake': { pluck: 17, kalimba: 11, upright: 0, chop: 11, _: 4 },
    '>lido': { sax: 10.5, tamb: 0, twang: 10, ebass: -4, conga: 0, brass: 10, organ: 10, _: 4 },
    '>isle': { psalt: 16, pluck: 14, recorder: 6, frame: 0, _: 4 },
  },
  // how far the band steps back for a spot, when you stand right in it (1: silent)
  ROOM: { biodome: 0.97, dome_rain: 0.97, dome_wood: 0.97, dome_sea: 0.97, dome_ice: 0.97, dome_sav: 0.97, river: 0.97, ink: 0.97, shapes: 0.97, stilllife: 0.97, klimt: 0.97, schiele: 0.97, hokusai: 0.97, kandinsky: 0.97, cubist: 0.97, rembrandt: 0.97, quarry: 0.97, mine: 0.97, crystal: 0.97, castle: 0.95, diner: 0.93, museum: 0.93, baths: 0.97, library: 0.97, opera: 0.96, underground: 0.97, arcade: 0.92, cinema: 0.93, busk_trumpet: 0.5, busk_oud: 0.5, busk_accordion: 0.5, busk_pan: 0.5, busk_flute: 0.5, busk_sax: 0.5, rooftop: 0.5, bandstand: 0.96, carousel: 0.96, march: 0.45, rink: 0.4, fair: 0.4, ferrisride: 0.96, stalls: 0.96, belltower: 0.96, crag: 0.5, glasshouse: 0.96, ship: 0.96, stacks: 0.96, watertower: 0.96, arch: 0.96, lighthouse: 0.96, skydeck: 0.96, site: 0.96, cellar: 0.96, roman: 0.96, minster: 0.97 },
  GRIND: 0.7,      // … and while you grind (3 dB)
  // your moves in places with an instrument of their own ('>business@klimt'): how much louder than that instrument comes by itself, in dB, so that
  // a grind stands beside the tune there as it does in the street (measured)
  UP: { klimt: 6.5, schiele: 3, hokusai: 9, cubist: 4, rembrandt: 8, river: 4, ink: 1.5, stilllife: 5.5, shapes: 3, opera: 5.5, ship: 2.5, stacks: 2.5, watertower: 2, skydeck: 4, site: 4.5, roman: 4.5, minster: 10, biodome: -1.5, dome_sea: -3, library: -3, baths: -1.5 },
  db(who, k) { const at = who.indexOf('@', 1), T = MIX.T[at > 0 ? who.slice(0, at) : who], up = at > 0 ? MIX.UP[who.slice(at + 1)] || 0 : 0; return (T ? T[k] ?? T._ ?? 0 : 0) + up; },
  gain: (who, k) => Math.pow(10, MIX.db(who, k) / 20),
  room(spots) { let r = 1; for (const k in spots) if (MIX.ROOM[k]) r *= 1 - MIX.ROOM[k] * Math.min(1, spots[k]); return r; },
};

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

// ============================================================
//  SONGS — what the band plays beyond each place's first tune (music.js, REC).
//  B: a second section with its own chords and melody; every place now goes A (its tune, twice) – B (twice) and round.
//  N: how the place sounds late at night. THEME: one melody the whole city knows. Each place's lead plays it, in its own
//  style, when you first get there, at sunrise and when the light turns gold; the place's own tune waits meanwhile.
//  Melodies are [step, scale degree, length in steps], one list per bar, like the ones in music.js.
// ============================================================
const SONGS = (() => {
  let E, I; const at = (pat, s, fn) => { for (const p of pat) if (p[0] === s) fn(p[1], p[2]); };
  const low = m => m < 36 ? m + 12 : m, deg = (d, o) => E.deg(d, o), ch = (n, o, d) => E.chord(n, o, d), H = () => E.H, near = (m, s) => E.nearest(m, s), out = () => E.musicOut;
  // a player that may wander: a few chord tones and neighbours, new every phrase
  function noodle(c, steps, n, name = 'nd') { const st = c.st; if (!st[name] || c.newPhrase) { const r = c.r, L = []; let d = 4 + Math.floor(r() * 4), k = 0; while (k < steps) { const l = [1, 1, 2, 2, 3, 4][Math.floor(r() * 6)]; if (r() < n / steps * 2) { d = Math.max(0, Math.min(11, d + [-2, -1, -1, 1, 1, 2, 3, -3][Math.floor(r() * 8)])); L.push([k, d, l]); } k += l; } st[name] = L; } return st[name]; }

  // ---------- second sections ----------
  const B = {
    // DOWNTOWN: the bridge lifts to F and C; the muted trumpet sings over it, then the vibes with a string section
    business: {
      len: 16, prog: [[2], [6], [2], [6], [1], [4], [0], [4]],
      MEL: [[[0, 6, 3], [4, 5, 2], [6, 4, 4], [12, 2, 3]], [[0, 3, 2], [2, 4, 2], [4, 6, 6], [12, 8, 3]], [[0, 9, 3], [4, 8, 2], [6, 6, 4], [12, 4, 3]], [[0, 6, 6], [8, 4, 2], [10, 3, 2], [12, 1, 3]],
        [[0, 3, 3], [4, 4, 2], [6, 5, 4], [12, 7, 3]], [[0, 8, 4], [6, 7, 2], [8, 6, 4], [14, 4, 2]], [[0, 7, 6], [8, 4, 2], [10, 6, 2], [12, 7, 4]], [[0, 8, 3], [4, 6, 2], [6, 4, 8]]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar >= 8;
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => two ? (I.vibes(t, deg(d, 1), v * 0.75, out(), l * sd + 0.4), I.flute(t, deg(d, 0), l * sd, v * 0.4)) : I.trumpet(t, deg(d, 0), l * sd * 0.98, v, out(), false));
        if (s === 0 && two) I.strings(t, ch(4, 0), sd * 15.5, v * 0.7);
        if (s === 0 && bar === 0) I.crash(t, v * 0.5);
        if (s % 4 === 2) I.tamb(t, v * 0.35);
      }
    },
    // FOREST PARK: out of the trees into a clearing: G and D, a harp, clarinet and flute in thirds
    park: {
      len: 16, prog: [[2], [6], [0], [0], [2], [6], [3], [4]],
      MEL: [[[0, 6, 4], [4, 5, 2], [6, 4, 4]], [[0, 3, 4], [4, 4, 2], [6, 5, 4]], [[0, 4, 6], [6, 2, 2], [8, 1, 2]], [[0, 0, 10]], [[0, 8, 4], [4, 7, 2], [6, 6, 4]], [[0, 5, 4], [4, 6, 2], [6, 8, 4]], [[0, 7, 3], [3, 6, 1], [4, 5, 2], [6, 3, 4]], [[0, 4, 8]]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar >= 8;
        const ct = ch(4, 0); I.harp(t, [ct[0], ct[2], ct[3], ct[1] + 12, ct[3], ct[2], ct[0] + 12, ct[3], ct[2], ct[1]][s], v * (s === 0 || s === 6 ? 0.6 : 0.4));
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => { I.flute(t, deg(d, 1), l * sd * 0.95, v * (two ? 0.8 : 0.9)); if (two) I.clar(t, deg(d - 2, 1), l * sd * 0.92, v * 0.55); });
        if (s === 0) I.strings(t, ch(3, 0), sd * 9.6, v * (two ? 0.75 : 0.45));
      }
    },
    // MARKET: the oud takes the tune over F♯m and Bm, the crowd answers
    market: {
      len: 16, prog: [[5], [1], [3], [4], [5], [1], [3], [4]],
      MEL: [[[0, 5, 2], [2, 7, 1], [3, 9, 2], [6, 7, 2], [8, 5, 2], [11, 4, 1], [12, 5, 3]], [[0, 8, 2], [3, 7, 1], [4, 5, 2], [7, 4, 1], [8, 5, 5]], [[0, 3, 2], [2, 5, 1], [3, 7, 2], [6, 5, 2], [8, 3, 2], [11, 2, 1], [12, 3, 3]], [[0, 4, 2], [3, 6, 1], [4, 8, 2], [7, 6, 1], [8, 4, 5]],
        [[0, 9, 2], [2, 9, 1], [3, 10, 2], [6, 9, 2], [8, 7, 2], [11, 5, 1], [12, 7, 3]], [[0, 8, 2], [3, 10, 1], [4, 8, 2], [7, 7, 1], [8, 5, 5]], [[0, 7, 2], [2, 5, 1], [3, 3, 2], [6, 5, 2], [8, 7, 2], [11, 8, 1], [12, 7, 3]], [[0, 6, 3], [4, 4, 3], [8, 8, 3], [12, 6, 3]]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar >= 8;
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => { I.pluck(t, deg(d, 0), v, out(), 1.15); if (l > 1) I.pluck(t + sd * 0.5, deg(d, 0), v * 0.45, out(), 1.15); if (two) I.pluck(t, deg(d + 2, 0), v * 0.5, out(), 1); });
        if (two && bar % 2 === 1 && [8, 11, 14].includes(s)) I.brass(t, ch(3, 0), sd * 1.6, v * 0.8);
        if (!two && bar % 4 === 3 && [10, 12, 14].includes(s) && c.night < 0.5) I.vox(t, deg([4, 5, 7][(s - 10) / 2], 0), v * 0.5, 'aeo'[(s - 10) / 2], out(), sd * 1.8);
        if (s % 4 === 2) I.tamb(t, v * 0.5);
      }
    },
    // CANALS: up to E♭ and F; a long trumpet line, strings under it the second time
    canals: {
      len: 16, prog: [[5], [6], [0], [0], [5], [6], [3], [4]],
      MEL: [[[0, 2, 6], [6, 4, 2], [8, 7, 8]], [[0, 6, 6], [6, 5, 2], [8, 4, 8]], [[0, 4, 4], [4, 3, 2], [6, 2, 2], [8, 0, 8]], [[4, 0, 2], [6, 1, 2], [8, 2, 6]], [[0, 7, 6], [6, 6, 2], [8, 9, 8]], [[0, 8, 6], [6, 6, 2], [8, 4, 8]], [[0, 5, 4], [4, 7, 4], [8, 5, 4], [12, 3, 4]], [[0, 4, 12]]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar >= 8;
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => { I.trumpet(t, deg(d, 0), l * sd * 0.95, v * 0.9, out(), !two); if (two) I.melodica(t, deg(d - 2, 0), l * sd * 0.9, v * 0.4); });
        if (s === 0) I.strings(t, ch(3, 0), sd * 15.6, v * (two ? 0.8 : 0.35));
        if (two && (s === 6 || s === 14)) I.piano(t, ch(3, 0), sd * 1.2, v * 0.4);
      }
    },
    // OLD TOWN: a fiddle takes the bridge (F, Am, Dm, E7), the accordion joins it the second time
    oldtown: {
      len: 16, prog: [[5], [5], [0], [0], [3], [3], [4], [4]],
      MEL: [[[0, 9, 3], [3, 8, 2], [5, 7, 1], [6, 5, 6]], [[0, 7, 2], [2, 8, 1], [3, 9, 3], [6, 7, 6]], [[0, 4, 2], [2, 7, 1], [3, 9, 3], [6, 11, 6]], [[0, 10, 2], [2, 9, 1], [3, 8, 2], [5, 7, 1], [6, 4, 6]], [[0, 10, 3], [3, 9, 2], [5, 8, 1], [6, 7, 3], [9, 5, 3]], [[0, 3, 2], [2, 5, 1], [3, 7, 2], [5, 8, 1], [6, 10, 6]], [[0, 8, 2], [2, 6, 1], [3, 4, 2], [5, 6, 1], [6, 8, 3], [9, 10, 3]], [[0, 11, 3], [3, 10, 1], [4, 8, 1], [5, 6, 1], [6, 4, 6]]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar >= 8;
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => { I.fiddle(t, deg(d, 0), l * sd * 0.98, v); if (two) I.accordion(t, [deg(d - 2, 0)], l * sd * 0.92, v * 0.9); });
        if (two && s === 0) I.accordion(t, ch(3, -1), sd * 10, v * 0.4);
        if (s === 6 && bar % 8 === 7) for (let k = 0; k < 6; k++) I.glock(t + k * sd * 0.5, deg([4, 6, 8, 10, 11, 13][k], 0), v * (0.3 + k * 0.05));
      }
    },
    // DOCKS: the lights come up: C, D, Am, F, a wide lead over gated pads
    docks: {
      len: 16, prog: [[5], [5], [6], [6], [3], [3], [1], [0]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar >= 8, ct = ch(4, 0);
        if ([0, 3, 6, 8, 11, 14].includes(s)) I.pad(t, ct, sd * 1.6, v * 2.6, out(), two ? 2.6 : 1.8);
        if (!c.theme) at([[0, 4, 3], [3, 4, 3], [6, 7, 2], [8, 6, 3], [11, 4, 5]], s, (p, l) => { const m = deg(H().deg + p - (H().deg > 3 ? 7 : 0), 1); I.seq(t, m, l * sd * 0.95, v * 1.1, out(), two ? 3800 : 2400); I.seq(t + 0.012, m - 12, l * sd * 0.95, v * 0.7, out(), 1600); });
        if (two && s === 0 && bar % 4 === 0) I.crash(t, v * 0.55);
      }
    },
    // LAKESHORE: B♭ and Am, the flute first, then steel pan and vibes together over strings
    lake: {
      len: 16, prog: [[3], [3], [2], [2], [1], [1], [4], [4]],
      MEL: [[[0, 9, 4], [6, 7, 2], [8, 5, 6]], [[2, 4, 2], [4, 5, 2], [6, 7, 6]], [[0, 8, 4], [6, 6, 2], [8, 4, 6]], [[2, 2, 2], [4, 4, 2], [6, 6, 6]], [[0, 7, 4], [6, 5, 2], [8, 3, 6]], [[2, 1, 2], [4, 3, 2], [6, 5, 6]], [[0, 6, 3], [3, 8, 3], [6, 10, 4], [12, 9, 4]], [[0, 8, 6], [8, 6, 2], [10, 4, 4]]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar >= 8;
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => { if (two) { I.steelpan(t, deg(d, 0), v * 0.85); I.vibes(t, deg(d + 2, 0), v * 0.45, out(), l * sd + 0.4); } else I.flute(t, deg(d, 0), l * sd * 0.96, v * 0.9); });
        if (s === 0 && bar % 2 === 0) I.strings(t, ch(4, 0), sd * 31, v * (two ? 0.75 : 0.5));
        if (two && (s === 4 || s === 10)) I.piano(t, ch(3, 0), sd * 1.5, v * 0.35);
      }
    },
    // OBSERVATORY: the pattern thins out; a piano looks up, strings under it
    obs: {
      len: 16, prog: [[5], [5], [1], [1], [0], [0], [4], [4]],
      MEL: [[[0, 7, 6], [6, 9, 6]], [[0, 8, 9], [9, 7, 3]], [[0, 8, 6], [6, 10, 6]], [[0, 9, 6], [6, 8, 6]], [[0, 9, 6], [6, 7, 3], [9, 6, 3]], [[0, 7, 12]], [[0, 6, 6], [6, 8, 6]], [[0, 4, 12]]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar >= 8, ct = ch(4, 0);
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => { I.piano(t, [deg(d, 0)], l * sd * 1.3, v * 0.75); if (two) I.flute(t, deg(d, 0), l * sd * 0.97, v * 0.4); });
        if (s % 3 === 1 || s % 6 === 2) I.harp(t, ct[(s + bar) % 4] + (s > 6 ? 12 : 0), v * 0.35);
        if (s === 0) I.strings(t, ch(3, 0), sd * 11.8, v * (two ? 0.8 : 0.5));
      }
    },
    // LIDO: the bridge drifts to D; two guitars take turns, unhurried, the vibes and strings come in behind them
    lido: {
      len: 16, prog: [[3], [3], [0], [0], [3], [3], [1], [4]],
      MEL: [[[0, 9, 6], [6, 8, 2], [8, 7, 8]], [[4, 5, 2], [6, 7, 2], [8, 8, 8]], [[0, 9, 4], [4, 8, 2], [6, 7, 2], [8, 6, 8]], [[4, 4, 2], [6, 6, 2], [8, 7, 8]], [[0, 10, 6], [6, 9, 2], [8, 7, 8]], [[4, 5, 2], [6, 7, 2], [8, 9, 8]], [[0, 8, 6], [6, 7, 2], [8, 5, 8]], [[0, 6, 6], [6, 4, 2], [8, 8, 8]]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar >= 8;
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => { if (bar % 2) I.pluck(t, deg(d, 0), v * 1.1, out(), 0.8); I.twang(t, deg(d, 0), l * sd * 1.02, v * (bar % 2 ? 0.5 : 0.8), out(), bar % 2 ? 0.35 : 0.5); if (two) I.vibes(t, deg(d + 2, 0), v * 0.4, out(), l * sd + 0.5); });
        if (s === 0) I.strings(t, ch(3, 0), sd * 15.5, v * (two ? 0.6 : 0.35));
      }
    },
    // THE ISLE: up to F and C, a lute and a fiddle, the old tower's bell on the first beat
    // a pilgrims' song: the drone moves down to G and the tune with it (the old eighth mode). Psaltery, then rebec and recorder a fourth apart
    isle: {
      len: 16, prog: [[3], [3], [3], [3], [3], [6], [3], [3]],
      MEL: [[[0, 3, 3], [3, 4, 3], [6, 5, 3], [9, 4, 2], [11, 3, 1]], [[0, 5, 3], [3, 6, 3], [6, 7, 6]], [[0, 7, 3], [3, 8, 2], [5, 7, 1], [6, 6, 3], [9, 5, 3]], [[0, 4, 3], [3, 5, 2], [5, 4, 1], [6, 3, 5]], [[0, 7, 3], [3, 7, 2], [5, 8, 1], [6, 9, 3], [9, 8, 2], [11, 7, 1]], [[0, 6, 3], [3, 7, 2], [5, 6, 1], [6, 5, 3], [9, 4, 3]], [[0, 5, 2], [2, 4, 1], [3, 3, 2], [5, 4, 1], [6, 5, 3], [9, 4, 2], [11, 2, 1]], [[0, 3, 9]]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar >= 8;
        if (s === 0 && bar % 2 === 0) I.hurdy(t, [deg(3, -2), deg(0, 0), deg(3, -1)], sd * 24.1, v * 0.5);
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => { const D = l * sd * 0.95; if (two) { I.rebec(t, deg(d, 0), D, v * 0.95); I.recorder(t, deg(d - 3, 1), D, v * 0.5); if (s % 6 === 0) I.psalt(t, deg(d, 0), v * 0.4); } else { I.psalt(t, deg(d, 0), v); if (l > 1) I.psalt(t + 0.015, deg(d, 1), v * 0.4); } });
        if (s === 0 || s === 6) I.pluck(t, deg(s ? 7 : 3, -1), v * 0.5); if (s % 3 === 0 && s % 6) I.pluck(t, deg(7, -1), v * 0.3);
        if (two && (s === 0 || s === 6 || s === 11)) I.frame(t, v * (s === 0 ? 0.8 : 0.45));
        if (s === 0 && bar % 8 === 0) I.bell(t, deg(3, -1), v * 0.5, out(), 3);
      }
    },
  };

  // ---------- late at night ----------
  const N = {
    // DOWNTOWN after hours: a piano trio with a trumpet. Brushes, a walking bass, long notes
    business: {
      prog: [[0], [0], [3], [3], [1], [4], [0], [4]],
      MEL: [[[4, 8, 4], [10, 7, 6]], [[4, 6, 2], [6, 4, 10]], [[2, 5, 2], [4, 8, 6], [12, 7, 4]], [[0, 6, 14]], [[4, 7, 4], [10, 6, 2], [12, 4, 4]], [[0, 5, 6], [8, 4, 8]], [[4, 4, 2], [6, 6, 2], [8, 7, 8]], []],
      play(c) {
        const { s, t, sd, v, bar } = c, b16 = bar % 16;
        if (s === 0 || s === 8) I.brush(t, v * 0.7, out(), true); if (s === 4 || s === 12) I.brush(t, v * 0.6); if ([0, 4, 7, 8, 12, 15].includes(s)) I.ride(t, v * (s % 8 === 4 ? 0.6 : 0.4));
        if (s % 4 === 0) { const k = s / 4, d = H().deg, m = k === 3 ? deg(c.nextDeg, -2) + (bar % 2 ? 1 : -1) : deg(d + [0, 2, 4][k], -2); I.upright(t, low(m), sd * 3.7, v * 0.85); }
        if ((bar % 2 ? [3, 10] : [6, 14]).includes(s)) I.piano(t, ch(4, 0), sd * (s > 9 ? 1.4 : 2.6), v * 0.5);
        if (!c.theme) { if (b16 < 8) at(this.MEL[bar % 8], s, (d, l) => I.trumpet(t, deg(d, 0), l * sd * 0.96, v * 0.85)); else at(noodle(c, 16, 8), s, (d, l) => I.piano(t, [near(deg(d, 0), ch(4, 0))], l * sd, v * 0.6)); }
      }
    },
    // FOREST at night: kalimba and harp, slow strings, a flute far off
    park: {
      prog: [[0], [0], [3], [3], [5], [5], [4], [4]],
      play(c) {
        const { s, t, sd, v, bar } = c, ct = ch(4, 0);
        if (s === 0) { I.strings(t, ch(3, 0), sd * 9.8, v * 0.65); I.upright(t, low(deg(H().deg, -2)), sd * 6, v * 0.7); } if (s === 0) I.frame(t, v * 0.35);
        if (s % 2 === 0) I.harp(t, ct[[0, 2, 3, 2, 1][s / 2]] + (bar % 2 ? 12 : 0), v * 0.45); if (s === 3 || s === 7) I.kalimba(t, ct[(bar + s) % 4] + 12, v * 0.5);
        if (!c.theme && bar % 8 >= 4) at([[[0, 8, 6], [6, 7, 4]], [[0, 5, 10]], [[0, 6, 4], [4, 7, 2], [6, 4, 4]], [[0, 4, 10]]][bar % 4], s, (d, l) => I.flute(t, deg(d, 0), l * sd * 0.97, v * 0.6));
      }
    },
    // MARKET by lantern light: the band has gone home; an oud, a drum, a drone
    market: {
      mode: 'hijaz', prog: [[0], [0], [1], [0], [0], [6], [1], [0]],
      MEL: [[[0, 0, 2], [2, 1, 1], [3, 2, 3], [6, 3, 2], [8, 4, 6]], [[2, 5, 2], [4, 4, 1], [5, 3, 1], [6, 2, 4], [10, 1, 2], [12, 0, 4]], [[0, 4, 3], [3, 5, 1], [4, 4, 2], [6, 3, 2], [8, 1, 6]], [[0, 2, 2], [2, 1, 2], [4, 0, 10]],
        [[0, 7, 3], [3, 8, 1], [4, 7, 2], [6, 6, 2], [8, 4, 6]], [[0, 6, 3], [3, 5, 1], [4, 4, 2], [6, 3, 2], [8, 6, 6]], [[0, 5, 2], [2, 4, 1], [3, 3, 1], [4, 2, 2], [6, 1, 2], [8, 3, 2], [10, 1, 4]], [[0, 0, 12]]],
      play(c) {
        const { s, t, sd, v, bar } = c, b16 = bar % 16;
        if (s === 0 || s === 8) I.doum(t, v * 0.7); if (s === 2 || s === 6 || s === 12) I.tek(t, v * 0.5); if ((s === 11 || s === 14 || s === 15) && c.e > 0.4) I.tek(t, v * 0.25); if (s % 4 === 2) I.tamb(t, v * 0.22);
        if (s === 0 && bar % 2 === 0) { I.drone(t, deg(0, -2), sd * 31, v * 0.9); I.upright(t, low(deg(H().deg, -2)), sd * 10, v * 0.6); }
        if (!c.theme) { if (b16 < 8) at(this.MEL[bar % 8], s, (d, l) => { I.pluck(t, deg(d, 0), v * 1.1); if (l >= 4) for (let k = 1; k < 5; k++) I.pluck(t + k * sd * 0.75, deg(d, 0), v * (0.5 - k * 0.07)); }); else if (b16 >= 9) at(this.MEL[(bar + 7) % 8], s, (d, l) => I.flute(t, deg(d, 0), l * sd, v * 0.75)); }
      }
    },
    // OLD TOWN asleep: a music box in some window, harp, the accordion barely breathing
    oldtown: {
      prog: [[0], [3], [4], [0], [5], [3], [4], [0]],
      MEL: [[[0, 4, 3], [3, 7, 3], [6, 9, 6]], [[0, 7, 3], [3, 5, 3], [6, 3, 6]], [[0, 6, 3], [3, 8, 3], [6, 4, 6]], [[0, 7, 9], [9, 4, 3]], [[0, 9, 3], [3, 7, 3], [6, 5, 6]], [[0, 5, 3], [3, 7, 3], [6, 10, 6]], [[0, 8, 3], [3, 6, 3], [6, 4, 3], [9, 6, 3]], [[0, 7, 12]]],
      play(c) {
        const { s, t, sd, v, bar } = c, ct = ch(3, 0);
        if (s % 2 === 0) I.harp(t, [ct[0] - 12, ct[1], ct[2], ct[0] + 12, ct[2], ct[1]][s / 2], v * 0.42);
        if (s === 0) { I.upright(t, low(deg(H().deg, -2)), sd * 9, v * 0.65); if (bar % 2 === 0) I.accordion(t, ct, sd * 22, v * 0.45); } if (s === 3 || s === 9) I.brush(t, v * 0.25);
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => { I.musicbox(t, deg(d, 1), v * 0.75); if (bar % 16 >= 8) I.fiddle(t, deg(d, 0), l * sd, v * 0.4); });
      }
    },
    // CANALS: the dub goes deeper: bass, an echo, rare piano
    canals: {
      prog: [[0], [0], [5], [6], [0], [0], [3], [4]],
      play(c) {
        const { s, t, sd, v, bar } = c, R = E.REC.canals;
        if (s === 8) { I.kick(t, v * 0.8, out(), 105, 44, 0.42); I.rim(t, v * 0.7); } if (s % 4 === 2) I.hat(t, v * 0.25);
        at(bar % 2 ? R.B2 : R.B1, s, (d, l) => { const m = low(deg(H().deg + d, -2)); I.sub(t, m, l * sd * 0.95, v * 0.85); I.ebass(t, m + 12, l * sd * 0.7, v * 0.2); });
        if (s === 0) I.strings(t, ch(3, 0), sd * 15.6, v * 0.45); if (s === 4 && bar % 2 === 0) I.skank(t, ch(3, 0), v * 1.3); if (bar % 4 === 3 && (s === 6 || s === 9 || s === 12)) I.piano(t, [ch(4, 1)[(s / 3) % 4]], sd * 5, v * 0.5);
        if (!c.theme && bar % 8 >= 4) at(R.TH[bar % 4], s, (d, l) => I.melodica(t, deg(d, 0), l * sd * 0.95, v * 0.6));
      }
    },
    // LAKESHORE under the moon: the bossa with a piano, vibes, almost no drums
    lake: {
      prog: [[0], [5], [1], [4], [2], [5], [1], [4]],
      play(c) {
        const { s, t, sd, v, bar } = c;
        if ([0, 3, 6, 10, 13].includes(s)) I.rim(t, v * 0.28); if (s % 2 === 0) I.brush(t, v * (s % 4 === 2 ? 0.4 : 0.2)); at([[0, 0, 7], [8, 4, 6]], s, (d, l) => I.upright(t, low(deg(H().deg + d, -2)), l * sd, v * 0.75));
        if ((bar % 2 ? [2, 9] : [0, 7, 14]).includes(s)) I.chop(t, ch(4, 0), v * 0.55, 0.3, 0.45, out(), 0.1); if (s === 0 && bar % 4 === 0) I.waves(t, sd * 40, v); if (s === 0 && bar % 2 === 0) I.strings(t, ch(4, 0), sd * 31, v * 0.4);
        if (!c.theme) { if (bar % 16 < 8) at(B.lake.MEL[bar % 8].map(([a, d, l]) => [a, near(deg(d, 0), ch(4, 0)), l]), s, (m, l) => I.piano(t, [m], l * sd * 1.4, v * 0.6)); else at(noodle(c, 16, 6), s, (d, l) => I.vibes(t, near(deg(d, 1), ch(4, 1)), v * 0.55, out(), l * sd + 0.6)); }
      }
    },
    // LIDO after closing: a slow dance, the guitar with its tremolo on
    lido: {
      prog: [[0], [5], [3], [4]],
      play(c) {
        const { s, t, sd, v, bar } = c, ct = ch(3, 0);
        if (s === 0 && bar % 2 === 0) I.kick(t, v * 0.6, out(), 105, 46, 0.3); if (s === 0 && bar % 2 === 1) I.brush(t, v * 0.8); if (s % 4 === 0) I.tamb(t, v * 0.3);
        if (s === 0) { I.ebass(t, low(deg(H().deg, -2)), sd * 14, v * 0.6); I.organ(t, ct, sd * 14, v * 0.45); } if (s % 4 === 0) I.twang(t, [ct[0], ct[1], ct[2], ct[1]][s / 4], sd * 6, v * 0.4, out(), 0.4);
        if (!c.theme && bar % 8 >= 4) at([[[0, 7, 10], [12, 8, 4]], [[0, 9, 8], [8, 7, 8]], [[0, 5, 10], [12, 7, 4]], [[0, 6, 16]]][bar % 4], s, (d, l) => { for (let k = 0; k < l; k += 0.75) I.twang(t + k * sd, deg(d, 0), sd * 0.7, v * 0.45 * (1 - k / l * 0.6), out(), 0.5); });
        if (s === 0 && bar % 8 === 0) I.waves(t, sd * 40, v);
      }
    },
    // THE ISLE asleep: a music box in the tower, a choir far below, the water
    // THE ISLE at night: vespers in the castle's chapel. One line sung by all; then the same with a second choir a fifth above and
    // the low voices holding the first note, as it was done before there were chords. A bell, a few wires, the water
    isle: {
      prog: [[0], [0], [0], [0], [0], [0], [6], [0]],
      MEL: [[[0, 0, 3], [3, 1, 3], [6, 2, 6]], [[0, 3, 3], [3, 2, 3], [6, 1, 3], [9, 0, 3]], [[0, 2, 3], [3, 3, 3], [6, 4, 6]], [[0, 4, 9]], [[0, 5, 3], [3, 4, 3], [6, 3, 3], [9, 4, 3]], [[0, 2, 3], [3, 3, 3], [6, 2, 3], [9, 1, 3]], [[0, 2, 3], [3, 1, 3], [6, -1, 3], [9, 1, 3]], [[0, 0, 10]]],
      play(c) {
        const { s, t, sd, v, bar } = c, two = bar % 16 >= 8;
        if (!c.theme) at(this.MEL[bar % 8], s, (d, l) => { I.chant(t, two ? [deg(d, -1), deg(d + 4, -1), deg(d, 0)] : [deg(d, -1)], l * sd * 1.02, v * (two ? 0.75 : 1.05)); });
        if (two && s === 0 && bar % 2 === 0) I.chant(t, [deg(0, -2) + 12, deg(4, -2)], sd * 24, v * 0.3);
        if (s === 0 && bar % 4 === 3) { I.psalt(t + sd * 9, deg(4, 0), v * 0.45); I.psalt(t + sd * 10, deg(7, 0), v * 0.4); I.psalt(t + sd * 11, deg(8, 0), v * 0.35); I.psalt(t + sd * 12, deg(7, 0), v * 0.5); }
        if (s === 0 && bar % 8 === 0) { I.waves(t, sd * 44, v); I.bell(t, deg(0, -1), v * 0.5, out(), 3.6); } if (s === 0 && bar % 8 === 4) I.bell(t, deg(4, -1), v * 0.3, out(), 3.2);
      }
    },
    // DOCKS after the last shift: half-time, a deep bass, chords that hang in the rain, a slow arpeggio under the cranes,
    // a clarinet far off, buoys. (By day the harbour is fast; at night it breathes.)
    docks: {
      mode: 'aeolian', prog: [[0], [0], [5], [5], [3], [3], [6], [4]],
      MEL: [[[4, 4, 6], [10, 7, 6]], [[0, 6, 4], [4, 4, 10]], [[4, 5, 6], [10, 4, 2], [12, 2, 4]], [[0, 4, 12]], [[4, 3, 4], [8, 5, 4], [12, 7, 4]], [[0, 8, 6], [6, 7, 10]], [[4, 6, 4], [8, 5, 2], [10, 3, 6]], [[0, 4, 14]]],
      play(c) {
        const { s, t, sd, v, bar } = c, ct = ch(4, 0), b16 = bar % 16, up = b16 >= 8;
        if (s === 0 || (s === 10 && bar % 2 === 1) || (s === 7 && bar % 4 === 2)) I.kick(t, v * (s ? 0.5 : 0.75), out(), 105, 44, 0.45); if (s === 8) { I.rim(t, v * 0.55); I.clap(t + 0.012, v * 0.16); }
        if (s % 4 === 2) I.hat(t, v * 0.24, s === 10 && bar % 2 === 0); if (s === 7 || s === 15) I.hat(t, v * 0.12); if (up && s % 2 === 1) I.shaker(t, v * 0.16);
        at(bar % 2 ? [[0, 0, 5], [6, 4, 3], [10, 0, 5]] : [[0, 0, 9], [11, 7, 1], [12, 0, 3]], s, (d, l) => { const m = low(deg(H().deg + d, -2)); I.sub(t, m, l * sd * 0.95, v * 0.66); I.ebass(t, m + 12, l * sd * 0.6, v * 0.18); });
        if (s === 3 || (s === 11 && bar % 2 === 1)) I.chop(t, ct, v * (s === 3 ? 0.62 : 0.34), 0.5, 0.42, out(), 0.32);
        if (s === 0 && bar % 2 === 0) I.pad(t, ch(3, 0), sd * 31, v * 0.85, out(), up ? 1.5 : 0.9);
        if (s % 2 === 0) { const k = (bar * 8 + s / 2) % 6; I.seq(t, ct[[0, 2, 1, 3, 2, 1][k]] + (k === 3 ? 12 : 0), sd * 1.3, v * (up ? 0.46 : 0.32), out(), 520 + 420 * Math.sin((bar + s / 16) * 0.39)); }
        if (!c.theme) { if (!up) at(this.MEL[bar % 8], s, (d, l) => I.clar(t, deg(d, 0), l * sd * 0.97, v * 0.62)); else if (b16 >= 12) at([[0, 4, 5], [6, 7, 5], [12, 6, 4]], s, (d, l) => I.vibes(t, near(deg(H().deg + d, 0), ct), v * 0.5, out(), l * sd + 0.8)); }
        if ((bar * 16 + s) % 44 === 20) I.bell(t, deg(4, -1), v * 0.22, out(), 3.4); if ((bar * 16 + s) % 60 === 34) I.bell(t, deg(2, 0), v * 0.13, out(), 3.0);
        if (s === 0 && bar % 16 === 6) I.foghorn(t, v * 0.5); if (s === 0 && bar % 8 === 4) I.waves(t, sd * 40, v * 0.7);
      }
    },
    // OBSERVATORY, the dome open: every star has its own note and its own time (7, 10, 13, 17 and 23 steps), so the sky never
    // repeats; slow strings turn under it, a piano says little, then a flute answers
    obs: {
      mode: 'lydian', prog: [[0], [0], [4], [4], [1], [1], [5], [4]],
      STARS: [[7, 0, 7, 'glock', 0.30], [10, 3, 9, 'harp', 0.46], [13, 5, 4, 'kal', 0.48], [17, 2, 11, 'box', 0.36], [23, 9, 6, 'bell', 0.24]],
      MEL: [[[0, 4, 6], [6, 6, 6]], [[0, 7, 9], [9, 6, 3]], [[0, 8, 12]], [[3, 6, 3], [6, 4, 6]], [[0, 8, 6], [6, 9, 6]], [[0, 10, 9], [9, 8, 3]], [[0, 9, 6], [6, 7, 6]], [[0, 6, 12]]],
      play(c) {
        const { s, t, sd, v, bar, idx } = c, two = bar % 16 >= 8, ct = ch(4, 1), n = c.idx ?? bar * 12 + s;
        for (const [len, off, d, who, k] of this.STARS) if (n % len === off) { const m = near(deg(H().deg + d, 1), ct), w = v * k * (0.8 + 0.4 * ((n * 7) % 5) / 5); if (who === 'glock') I.glock(t, m, w); else if (who === 'harp') I.harp(t, m, w); else if (who === 'kal') I.kalimba(t, m - 12, w); else if (who === 'box') I.musicbox(t, m, w); else I.bell(t, m, w, out(), 3.4); }
        if (s === 0) { I.sub(t, low(deg(H().deg, -2)), sd * 10, v * 0.42); if (bar % 2 === 0) { I.strings(t, ch(4, 0), sd * 24.5, v * 0.72); I.choir(t, ch(3, 0), sd * 23, v * 0.34); } }
        if (s === 6 && bar % 2 === 1) I.upright(t, low(deg(H().deg + 4, -2)), sd * 5, v * 0.42);
        if (!c.theme) { if (!two) at(this.MEL[bar % 8], s, (d, l) => { I.piano(t, [deg(d, 0)], l * sd * 1.5, v * 0.62); if (s === 0 && bar % 2 === 0) I.piano(t, [deg(H().deg, -1), deg(H().deg + 4, -1)], sd * 11, v * 0.3); }); else if (bar % 8 >= 2) at(this.MEL[(bar + 4) % 8], s, (d, l) => I.flute(t, deg(d, 0), l * sd * 0.98, v * 0.55)); }
      }
    },
  };

  // ---------- the city's theme: [beat, degree, beats] in four-beat bars; stretched to fit other meters ----------
  const THEME = [[[0, 0, 1], [1, 4, 1.5], [2.5, 5, 0.5], [3, 4, 1]], [[0, 2, 3]], [[0, 1, 1], [1, 4, 1.5], [2.5, 7, 0.5], [3, 6, 1]], [[0, 4, 3]], [[0, 5, 1], [1, 7, 1.5], [2.5, 8, 0.5], [3, 7, 1]], [[0, 4, 2], [2, 2, 1], [3, 1, 1]], [[0, 2, 1.5], [1.5, 1, 0.5], [2, 0, 1], [3, -1, 1]], [[0, 0, 4]]];
  const THPROG = [0, 0, 4, 4, 5, 2, 4, 0];
  const LEAD = {
    obs: (t, m, d, v) => { I.piano(t, [m], d * 1.3, v * 0.95); I.harp(t, m + 12, v * 0.35); }, park: (t, m, d, v) => { I.flute(t, m + 12, d, v * 0.8); I.pluck(t, m, v * 0.7, out(), 0.7); },
    business: (t, m, d, v) => { I.trumpet(t, m, d, v * 1.05); I.ep(t, [m], d, v * 0.7); }, oldtown: (t, m, d, v) => { I.fiddle(t, m + 12, d, v * 0.8); I.accordion(t, [m], d, v * 1.1); }, market: (t, m, d, v) => { I.brass(t, [m, m + 12], d, v * 0.8); I.pluck(t, m + 12, v * 0.8); },
    canals: (t, m, d, v) => { I.melodica(t, m + 12, d, v * 0.8); I.trumpet(t, m, d, v * 0.7); }, docks: (t, m, d, v) => { I.seq(t, m + 12, d, v * 1.4, out(), 3200); I.seq(t + 0.01, m, d, v, out(), 1800); }, lake: (t, m, d, v) => { I.steelpan(t, m + 12, v * 0.95); I.vibes(t, m, v * 0.6, out(), d + 0.5); }, lido: (t, m, d, v) => I.twang(t, m, d, v, out(), 0.5), isle: (t, m, d, v) => { I.recorder(t, m + 12, d, v * 0.9); I.psalt(t, m, v * 0.7); I.rebec(t, m, d, v * 0.5); },
  };
  const TH = { on: false, want: null, bar0: 0, heard: {}, cd: 0, big: 0 };
  function theme(why) { if (!TH.on) TH.want = why || 'asked'; }
  // on every tick of the leading place's sixteenths
  // up in the air: the band stays on the ground. Strings, a harp and now and then a flute, on the chords of the place
  // below you; in rising air the harp climbs with you
  const HI = [4, 2, 6, 4, 1, 2, 0, 4];
  function air(c, bar, w) {
    const beats = E.dom.beats, n = 4 * beats, p = c.di % n, hd = H().deg || 0, up = U.clamp((E.R.lift || 0) / 2.5, 0, 1);
    if (p === 0) { I.strings(c.t, ch(4, 0), c.dsd * n * 1.04, w * 0.95); if (bar % 2 === 0) I.strings(c.t, [deg(hd + 4, 1), deg(hd + 7, 1)], c.dsd * n * 2, w * 0.4); if (!TH.on && bar % 2 === 1) I.flute(c.t + c.dsd * 2, deg(hd + HI[(bar >> 1) % 8], 1), c.dsd * (n - 3), w * 0.62); }
    if (c.di % 2 === 0) { const k = (c.di / 2) % (2 * beats), N = [0, 2, 4, 7, 9, 7, 4, 2, 4, 2]; if (up > 0.3) I.harp(c.t, deg(hd + [0, 1, 2, 4, 5, 7, 8, 9, 11, 12][k % 10], 0), w * (0.6 + 0.4 * up)); else if (k === 0 || Math.random() < 0.62) I.harp(c.t, deg(hd + N[k % 10], 0), w * (k === 0 ? 0.8 : 0.55)); }
    if (p === n - 4 && bar % 4 === 3) I.glock(c.t, deg(hd + 9, 1), w * 0.4);
  }
  // ---------- the seasons: each adds its own players over whatever the place is playing ----------
  // spring: a flute with an upbeat, a harp running up. Autumn: a clarinet that sighs downwards, a low cello line.
  // Winter: a celesta high up, a choir, the faintest sleigh bells. (Summer is how the places were written.)
  // Everything is tuned to the chord of the moment and set on the place's beats, in threes where it counts in threes.
  const SPRING = [[[0, 9, 1.6], [2, 8, 0.9], [3, 7, 0.9]], [[0, 6, 3]], null, [[2.5, 4, 0.45], [3, 5, 0.45], [3.5, 6, 0.45]]], AUTUMN = [null, [[0, 7, 1.4], [1.5, 6, 0.45], [2, 5, 1.8]], [[0, 4, 2.6], [3, 3, 0.9]], [[0, 2, 3.4]]];
  function season(c, bar, w) {
    const S = E.R.seas; if (!S) return; const d = E.dom, beats = d.beats, n = 4 * beats, p = c.di % n, b = p / 4, bt = c.dsd * 4, three = d.sub === 3 && d.f === 1, hd = H().deg || 0, k = beats / 4, calm = d.key === 'docks' || d.key === 'business' ? 0.8 : 1; w *= calm;
    const line = (L, fn) => { if (!L || TH.on) return; for (const [q, dd, l] of L) { const at = Math.min(beats - 0.34, Math.round(q * k * (three ? 3 : 2)) / (three ? 3 : 2)); if (at >= b && at < b + 0.25) fn(c.t + (at - b) * bt, near(deg(hd + dd, 0), ch(4, 0)), l * k * bt); } };
    if (S[0] > 0.05) { const v = w * S[0];
      line(SPRING[bar % 4], (t, m, l) => I.flute(t, m + 12, l * 0.92, v * 0.62));
      if (p === 0 && bar % 2 === 0) { const m = three ? 6 : 8, st = bt * (three ? 1 / 3 : 0.25); for (let i = 0; i < m; i++) I.harp(c.t + i * st, deg(hd + [0, 2, 4, 7, 9, 11, 14, 16][i], 0), v * (0.22 + 0.03 * i)); }
      if (c.di % 4 === 0 && b % 2 === 1) I.tamb(c.t, v * 0.16); }
    if (S[1] > 0.05) { const v = w * S[1];
      line(AUTUMN[bar % 4], (t, m, l) => I.clar(t, m, l * 0.95, v * 0.55));
      if (p === 0) I.strings(c.t, [low(deg(hd + (bar % 4 === 2 ? 2 : 0), -1))], bt * beats * 1.02, v * 0.75); if (p === 0 && bar % 4 === 0) I.strings(c.t, ch(3, 0), bt * beats * 2, v * 0.35); }
    if (S[2] > 0.05) { const v = w * S[2];
      if (p % 4 === 0) { const L = three ? [0, 1 / 3, 2 / 3] : [0, 0.5], ct = ch(4, 1); L.forEach((o, i) => { const q = (bar * beats + b) * L.length + i, z = [3, -1, 1, 2, -1, 0, 2, -1, 3, 1, -1, 2, 0, -1, 1, -1][q % 16]; if (z >= 0) I.musicbox(c.t + o * bt, ct[z] + (z === 0 ? 12 : 0), v * (q % 16 === 0 ? 0.56 : 0.38)); }); }
      if (p === 0 && bar % 4 === 0) I.choir(c.t, ch(3, 0), bt * beats * 3.9, v * 0.42); if (p === 0 && bar % 8 === 0) I.glock(c.t, deg(hd + 7, 1), v * 0.4); if (p % 2 === 0) I.tamb(c.t, v * (p % 4 === 0 ? 0.13 : 0.06)); }
  }
  // the season leans on the scale too, every other time round: spring lifts it, autumn and winter darken it a little
  const LEAN = [{ mixolydian: 'major', major: 'lydian', aeolian: 'dorian', phrygian: 'aeolian' }, { lydian: 'mixolydian', major: 'mixolydian' }, { lydian: 'major', major: 'mixolydian', dorian: 'aeolian' }];
  function lean(m, i) { const S = E.R.seas; if (!S || i % 2 === 0) return m; for (let k = 0; k < 3; k++) if (S[k] > 0.6) return LEAN[k][m] || m; return m; }
  function step(c, bar) {
    if (E.R.sky > 0.04) air(c, bar, E.R.sky * 1.5);
    season(c, bar, 0.9 * (1 - (E.R.sky || 0)) * (1 - 0.35 * (E.R.night || 0)) * (1 - 0.95 * Math.min(1, ['opera', 'underground', 'arcade', 'cinema', 'museum', 'baths', 'diner', 'library', 'castle', 'quarry', 'mine', 'crystal', 'biodome', 'dome_rain', 'dome_wood', 'dome_sea', 'dome_ice', 'dome_sav', 'river', 'ink', 'shapes', 'stilllife', 'klimt', 'schiele', 'hokusai', 'kandinsky', 'cubist', 'rembrandt', 'minster'].reduce((a, k) => Math.max(a, (E.R.spots && E.R.spots[k]) || 0), 0))));
    const d = E.dom, beats = d.beats;
    if (c.di % (4 * beats) === 0) {
      if (TH.on && bar - TH.bar0 >= 8) { TH.on = false; TH.cd = bar + 8; }
      if (TH.want && !TH.on && bar % 4 === 0 && bar >= TH.cd) { TH.on = true; TH.bar0 = bar; TH.big = TH.want === 'gold' || TH.want === 'dawn' ? 1 : 0; TH.want = null; }
      // new to you: after a few bars its band plays the city's tune
      if (!TH.on && !TH.heard[d.key]) { if ((TH.at = TH.at && TH.at[0] === d.key ? TH.at : [d.key, bar])[1] + 6 <= bar) { TH.heard[d.key] = true; theme('hello'); } }
    }
    if (!TH.on) return; E.who = d.key;      // (the city's tune: played by the place's band, at its levels)
    const b = bar - TH.bar0; if (b < 0 || b > 7) return; const beat = (c.di % (4 * beats)) / 4, k = beats / 4, L = LEAD[d.key] || LEAD.park, v = 0.95;
    for (const [q, dd, l] of THEME[b]) { const at = Math.round(q * k * (d.sub === 3 && d.f === 1 ? 3 : 2)) / (d.sub === 3 && d.f === 1 ? 3 : 2); if (Math.abs(at - beat) < 0.13) { const t = c.t + (at - beat) * 4 * c.dsd; L(t, deg(dd, 0), l * k * 4 * c.dsd * 0.94, v); if (TH.big) I.strings(t, [deg(dd, 0), deg(dd, 1), deg(dd - 5, 1)], l * k * 4 * c.dsd, 0.7); } }
    if (TH.big && beat === 0) { I.strings(c.t, ch(4, 0), c.dsd * 4 * beats * 0.98, 0.9); if (b === 0 || b === 4) I.crash(c.t, 0.35); }
  }

  // ---------- which section, which chord ----------
  const LEN = { docks: 32, obs: 32 }, NG = { business: 1.25, park: 1.5, market: 1.5, oldtown: 1.7, canals: 0.75, lake: 1.35, lido: 1.35, isle: 1.4, docks: 0.86, obs: 1.05 };      // (NG: how loud the night versions are)
  function where(rc, bar) {      // → { part, bar (within the part), prog }
    const night = rc.isNight && N[rc.key]; if (night) return { part: 'N', bar, sec: night, prog: night.prog };
    const a = LEN[rc.key] || 16, b = B[rc.key]; if (!b) return { part: 'A', bar, prog: rc.prog };
    const T = a + b.len, p = bar % T; return p < a ? { part: 'A', bar: Math.floor(bar / T) * a + p, prog: rc.prog } : { part: 'B', bar: p - a, sec: b, prog: b.prog };
  }
  function degree(rc, bar) { if (TH.on) { const b = bar - TH.bar0; if (b >= 0 && b < 8) return THPROG[b]; } const w = where(rc, bar); return w.prog[w.bar % w.prog.length][0]; }
  // a bar line: does the place go over to its night music?
  function barline(rc, night) { rc.isNight = rc.isNight ? night > 0.45 : night > 0.65; }
  function play(rc, c) {
    const w = where(rc, c.bar); c.part = w.part; c.theme = TH.on && rc === E.dom; c.bar = w.bar; c.newPhrase = c.s === 0 && w.bar % 8 === 0;
    if (w.part === 'N') { rc.st.sec = 'late at night'; c.v *= NG[rc.key] / U.lerp(1, rc.nightGain ?? 1, c.night); return w.sec.play(c); }
    c.tune = w.part === 'A' && !c.theme;      // (in a second section the first one's rhythm goes on, its tune rests)
    rc.play(c); if (w.part === 'B') { rc.st.sec = 'second tune' + (w.bar >= 8 ? ', full band' : ''); w.sec.play(c); } else if (c.theme) rc.st.sec = 'the city’s theme';
  }
  function install(engine) {
    E = engine; I = E.I; if (!I.piano || I.fiddle) return !!I.piano;
    return true;
  }
  return { B, N, THEME, TH, theme, lean, step, where, degree, barline, play, install, nightMode: rc => rc.isNight && N[rc.key] && N[rc.key].mode };
})();

// ============================================================
//  PIECES — the places that have music of their own: written out in full, in their own style, metre and tempo, always in
//  time with the band round the corner (the band itself falls almost silent there: MIX.ROOM).
//  A tune is `note:length …`, bars between |. Chords are `bass/note,note,note`, several to a bar share it equally.
//  r: how many of the piece's steps go into a sixteenth of the band's (so 104 to the minute at r = .75 is 78). bar: steps to a bar.
//  Every part has a role (lead, second, bass, chord, drum, fx); LEVEL is measured from it: tools/pieces.py.
// ============================================================
const PIECES = (() => {
  const NM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, nm = (n) => NM[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12 * (+n[n.length - 1] + 1);
  const B = {}, st = {};
  let cur = null;
  function piece(id, o, make) {
    cur = B[id] = Object.assign({ id, bar: 16, r: 1, parts: [] }, o); const S = cur.bar;
    // chords: [at, length, bass, [notes]]
    cur.H = o.ch.split('|').flatMap((b, i) => { const q = b.trim().split(/\s+/), l = S / q.length; return q.map((c, k) => { const [a, r] = c.split('/'); return [i * S + k * l, l, nm(a), r.split(',').map(nm)]; }); });
    cur.L = o.ch.split('|').length * S; make(cur); delete cur.ch; return cur;
  }
  const at = (p) => cur.H.find(h => p >= h[0] && p < h[0] + h[1]) || cur.H[0];
  // a tune (first: the bar it starts in)
  const line = (s, first = 0, oct = 0) => { const o = []; s.split('|').forEach((b, i) => { let p = (first + i) * cur.bar; const e = p + cur.bar; for (const w of b.trim().split(/\s+/)) { const [n, l] = w.split(':'); if (n !== 'r') o.push([p, nm(n) + oct, +l, 1]); p += +l; } if (p !== e) console.warn('pieces', cur.id, 'bar', first + i, p - e); }); return o; };
  // the chords, worked into a figure: f(chord, k-th chord) gives [step in the chord, note(s), length, loudness]
  const work = (f) => cur.H.flatMap((h, k) => f(h, k).filter(e => e[0] < h[1]).map(e => [h[0] + e[0], e[1], e[2], e[3] ?? 1]));
  // a drum pattern: one or more bars, X loud, x, o soft, - barely
  const beat = (s, from = 0, to = cur.L / cur.bar) => { const P = s.split('|').map(q => q.replace(/\s/g, '')), o = []; for (let b = from; b < to; b++) [...P[(b - from) % P.length]].forEach((c, i) => { if (c !== '.') o.push([b * cur.bar + i, 60, 1, { X: 1.25, x: 1, o: 0.6, '-': 0.35 }[c]]); }); return o; };
  // a second voice under (or over) a tune: the nearest note of the chord a third to a sixth away
  const under = (T, sg = -1, min = 0) => T.filter(e => e[2] >= min).map(e => { const h = at(e[0]), pc = h[3].concat(h[2]).map(x => x % 12); let k = 3; while (k < 10 && !pc.includes((e[1] + sg * k + 120) % 12)) k++; return [e[0], e[1] + sg * k, e[2], e[3]]; });
  const echo = (T, by, v, oct = 0) => T.map(e => [(e[0] + by) % cur.L, e[1] + oct, e[2], e[3] * v]);
  const oct = (T, k) => T.map(e => [e[0], Array.isArray(e[1]) ? e[1].map(m => m + k) : e[1] + k, ...e.slice(2)]);
  const bars = (T, a, b) => T.filter(e => e[0] >= a * cur.bar && e[0] < b * cur.bar);
  const add = (i, role, ev, x = {}) => cur.parts.push(Object.assign({ i, role, ev: ev.sort((a, b) => a[0] - b[0]) }, x));
  const up = (m, lo) => { while (m < lo) m += 12; while (m >= lo + 12) m -= 12; return m; };

  // ---------- THE OPERA (downtown): a duet for soprano and tenor, then the orchestra alone. D minor ----------
  // She sings, he sings; then together, one a bar behind the other; then side by side to the end. The orchestra never stops.
  piece('opera', { style: 'duet, D minor', key: 62, mode: 'aeolian', ch: `D3/F3,A3,D4 | G2/G3,Bb3,D4 | C3/G3,Bb3,E4 | F2/A3,C4,F4 | Bb2/F3,Bb3,D4 | G2/G3,Bb3,E4 | A2/G3,A3,C#4 | D3/F3,A3,D4
    | F2/A3,C4,F4 | C3/G3,Bb3,E4 | D3/F3,A3,D4 | A2/G3,A3,C#4 | Bb2/F3,Bb3,D4 | F2/A3,C4,F4 | G2/G3,Bb3,D4 | A2/G3,A3,C#4
    | D3/F3,A3,D4 | G2/G3,Bb3,D4 | C3/G3,C4,E4 | F2/A3,C4,F4 | Bb2/F3,Bb3,D4 | E3/G3,Bb3,E4 | A2/G3,A3,C#4 | D3/F3,A3,D4
    | Bb2/F3,Bb3,D4 | F2/A3,C4,F4 | G2/G3,Bb3,D4 | D3/F#3,A3,C4 | G2/G3,Bb3,D4 | A2/F3,A3,D4 | A2/G3,A3,C#4 | D3/F3,A3,D4
    | D3/A3,D4,F4 | D3/A3,D4,F4 | C#3/A3,E4,G4 | D3/A3,D4,F4 | G2/Bb3,D4,G4 | A2/A3,D4,F4 | G#2/B3,D4,E4 | A2/A3,C#4,E4 | F2/A3,C4,F4 | E2/G3,Bb3,C4 | F2/A3,C4,F4 | Bb2/Bb3,D4,F4 | G2/Bb3,D4,G4 | C#3/A3,E4,G4 | A2/A3,D4,F4 A2/A3,C#4,G4 | D3/A3,D4,F4` }, () => {
    const S = [...line(`A4:4 D5:8 E5:4 | Bb4:4 G5:8 F5:4 | E5:6 F5:2 G5:4 C5:4 | A5:8 F5:6 r:2 | D5:4 F5:4 Bb5:6 A5:2 | G5:6 F5:2 E5:4 D5:4 | C#5:4 E5:4 A5:4 G5:4 | F5:8 D5:6 r:2`),
      ...line(`r:8 A5:4 G5:4 | F5:10 r:6 | r:16 | r:16 | r:12 A4:4`, 11),
      ...line(`D5:2 E5:2 F5:4 A5:4 F5:4 | Bb5:6 A5:2 G5:4 D5:4 | C5:2 D5:2 E5:4 G5:4 E5:4 | A5:6 G5:2 F5:4 C5:4 | Bb4:2 C5:2 D5:4 F5:4 D5:4 | G5:6 F5:2 E5:4 Bb4:4 | A4:2 B4:2 C#5:4 E5:4 G5:4 | F5:8 D5:4 A5:4
        | Bb5:8 A5:4 G5:4 | A5:8 F5:4 C5:4 | D5:4 G5:8 Bb5:4 | A5:12 F#5:4 | G5:4 D6:8 Bb5:4 | A5:8 F5:4 D5:4 | E5:6 F5:2 G5:4 C#5:4 | D5:14 r:2`, 16)];
    const T = [...line(`r:12 C4:4`, 7), ...line(`C4:4 A4:6 G4:2 F4:4 | E4:8 G4:4 C4:4 | D4:4 F4:6 E4:2 D4:4 | C#4:8 E4:6 r:2 | D4:4 F4:8 G4:4 | A4:8 F4:4 C4:4 | Bb3:4 D4:4 G4:6 F4:2 | E4:8 C#4:6 r:2`, 8),
      ...line(`r:4 D4:8 C4:4 | G3:2 A3:2 Bb3:4 D4:4 Bb3:4 | E4:6 D4:2 C4:4 G3:4 | F3:2 G3:2 A3:4 C4:4 A3:4 | D4:6 C4:2 Bb3:4 F4:4 | E4:2 F4:2 G4:4 Bb4:4 G4:4 | E4:6 D4:2 C#4:4 E4:4 | D4:8 F4:4 F4:4
        | D4:8 C4:4 Bb3:4 | C4:4 F4:8 A4:4 | Bb4:8 G4:4 D4:4 | F#4:6 E4:2 D4:4 C4:4 | Bb3:4 Bb4:8 G4:4 | F4:8 A4:4 F4:4 | C#4:6 D4:2 E4:4 G4:4 | F4:6 E4:2 D4:6 r:2`, 16)];
    const O = line(`A5:4 F5:2 E5:2 D5:4 D5:2 E5:2 | F5:4 A5:4 D6:6 C#6:2 | Bb5:3 A5:1 G5:4 E5:2 G5:2 Bb5:2 G5:2 | F5:2 E5:2 D5:4 A4:2 D5:2 F5:2 E5:2 | D5:4 Bb5:6 A5:2 G5:2 F5:2 | A5:4 F5:6 E5:2 D5:4 | E5:2 F5:2 G#5:4 B5:4 G#5:4 | A5:4 E5:4 A5:4 A5:2 B5:2
      | C6:6 A5:2 F5:4 A5:4 | G5:2 A5:2 Bb5:2 G5:2 E5:4 C5:4 | A5:4 C6:4 F6:6 Eb6:2 | D6:6 C6:2 Bb5:4 D6:4 | Bb5:2 A5:2 G5:4 D6:4 Bb5:4 | A5:2 G5:2 E5:4 C#6:4 A5:4 | D6:4 A5:4 G5:2 F5:2 E5:4 | D5:4 F5:4 A5:4 D5:4`, 32);
    const ob = [...line(`r:12 A4:2 C5:2 | Bb4:4 r:12`, 3), ...line(`r:8 A4:2 D5:2 E5:2 F5:2 | A5:4 r:12`, 7), ...line(`r:12 E5:2 F5:2 | r:16 | r:8 A5:4 F5:4 | E5:4 r:4 E5:2 F5:2 G5:4`, 13), ...line(`r:12 A5:2 C6:2`, 27), ...line(`r:8 F5:2 A5:2 D6:4`, 31)];
    const harp = bars(work(([p, l, b, n]) => { const a = [n[0], n[1], n[2], n[0] + 12, n[1] + 12, n[0] + 12, n[2], n[1]]; return a.map((m, k) => [k * 2, m, 2, k % 4 ? 0.7 : 1]); }), 0, 32);
    const arco = bars(work(([p, l, b, n]) => { const o = []; for (let q = 0; q < l; q += 4) o.push([q, [n[0]], 2, 0.9], [q + 2, n.slice(1), 2, 0.75]); return o; }), 32, 48);
    add('soprano', 'lead', S); add('tenor', 'lead', T); add('fiddle', 'lead', O); add('fiddle', 'second', under(bars(O, 40, 48), -1)); add('flute', 'second', bars(oct(O, 0), 44, 48)); add('clar', 'second', ob);
    add('harp', 'chord', harp); add('rebow', 'chord', bars(work(([p, l, b, n]) => [[0, n, l * 1.02]]), 0, 32)); add('rebow', 'chord', arco);
    add('cello', 'bass', work(([p, l, b, n], k) => l < 16 ? [[0, b, 7]] : k < 32 ? [[0, b, 7.5], [8, up(n[1], b), 7.5, 0.85]] : [[0, b, 3.7], [4, b + 12, 3.5, 0.6], [8, up(n[1], b), 3.7, 0.8], [12, b + 12, 3.5, 0.6]]));
    add('horns', 'chord', bars(work(([p, l, b, n]) => [[0, [n[0], n[2]], l * 0.98]]), 24, 32)); add('tom', 'drum', [[384, 73, 1, 1], [448, 73, 1, 1.2], [496, 73, 1, 1], [512, 73, 1, 1], [640, 73, 1, 1], [752, 73, 1, 1.1], [760, 73, 1, 1.2]]);
  });

  // ---------- THE BANDSTAND (by the lake): gospel for brass, slow and rolling. F, twelve to the bar ----------
  piece('bandstand', { style: 'gospel, F major', key: 53, mode: 'major', bar: 12, r: 0.75, ch: `F2/A3,C4,F4 | F2/A3,C4,Eb4 | Bb2/Bb3,D4,F4 | Bb2/Bb3,Db4,G4 | C3/A3,C4,F4 | D2/A3,C4,F#4 | G2/B3,D4,F4 | C3/Bb3,C4,E4
    | F2/A3,C4,F4 | A2/G3,C#4,E4 | D3/A3,D4,F4 | B2/Ab3,D4,F4 | C3/A3,C4,F4 | C3/Bb3,E4,G4 | F2/A3,C4,F4 Bb2/Bb3,D4,F4 | F2/A3,C4,F4 C3/Bb3,C4,E4` }, () => {
    const M = line(`C5:3 A4:2 C5:1 F5:6 | Eb5:3 D5:2 C5:1 A4:6 | D5:3 Bb4:2 D5:1 F5:6 | Db5:3 Bb4:2 G4:1 F4:6 | A4:3 C5:2 F5:1 A5:4 F5:2 | F#5:3 E5:2 D5:1 C5:6 | B4:3 D5:2 F5:1 G5:4 F5:2 | E5:6 C5:4 r:2
      | F5:3 C5:2 D5:1 F5:3 A5:3 | G5:3 E5:2 C#5:1 E5:6 | F5:3 D5:2 E5:1 F5:3 A5:3 | Ab5:5 F5:1 D5:6 | A5:3 F5:2 C5:1 F5:3 A5:3 | Bb5:3 G5:2 E5:1 G5:6 | A5:2 G5:1 F5:3 D5:3 F5:3 | F5:9 r:3`);
    add('horn1', 'lead', M); add('horn1', 'second', under(M, -1, 2), { pan: -1 });
    add('horns', 'chord', work(([p, l, b, n]) => l < 12 ? [[0, n, 5.5]] : [[0, n, 5], [6, n, 2.6, 0.7], [9, n, 2.6, 0.8]]));
    add('tuba', 'bass', work(([p, l, b, n]) => l < 12 ? [[0, b, 5]] : [[0, b, 4], [5, b, 0.9, 0.6], [6, up(n[1], b - 5), 4, 0.9], [11, b, 0.9, 0.6]]));
    add('organ', 'chord', work(([p, l, b, n]) => [[0, n, l * 0.97]])); add('tamb', 'drum', beat('..-X.-..-X.-')); add('clap', 'drum', beat('...x.....x..'), { when: q => q % 2 }); add('snare', 'drum', beat('...-.....-.-|...-.....---')); add('kick', 'drum', beat('x.....x....o'));
  });

  // ---------- THE CAROUSEL: a fairground organ waltz. F ----------
  piece('carousel', { style: 'waltz, F major', key: 53, mode: 'major', bar: 6, r: 0.75, ch: `F2/A3,C4,F4 | F2/A3,C4,F4 | G2/Bb3,D4,G4 | C3/Bb3,C4,E4 | F2/A3,C4,F4 | D3/A3,D4,F4 | G2/Bb3,D4,G4 | C3/Bb3,E4,G4 | Bb2/Bb3,D4,F4 | Bb2/Bb3,D4,F4 | F2/A3,C4,F4 | F2/A3,C4,F4 | G2/B3,D4,F4 | C3/Bb3,C4,E4 | C3/Bb3,E4,G4 | F2/A3,C4,F4` }, () => {
    const M = line(`C5:2 F5:2 A5:2 | G5:1 F5:1 E5:1 F5:1 A5:2 | Bb5:2 A5:1 G5:1 D5:2 | E5:3 F5:1 G5:2 | A5:2 F5:2 C5:2 | D5:1 E5:1 F5:1 A5:1 D6:2 | C6:1 Bb5:1 A5:1 G5:1 Bb5:2 | G5:4 C5:2 | D6:3 C6:1 Bb5:2 | F5:2 Bb5:2 D6:2 | C6:3 Bb5:1 A5:2 | F5:2 A5:2 C6:2 | B5:2 A5:1 G5:1 F5:2 | E5:1 F5:1 G5:1 A5:1 Bb5:2 | A5:1 G5:1 F5:1 E5:1 G5:2 | F5:4 E5:2`);
    add('pipes', 'lead', M); add('glock', 'second', M, { when: q => q % 2 }); add('pipes', 'second', under(M, -1, 2)); add('pipes', 'second', line(`r:3 C6:1 D6:1 C6:1 | r:6 | r:6 | r:3 G5:1 A5:1 Bb5:1 | r:6 | r:6 | r:6 | r:3 E5:1 F5:1 G5:1`), { when: q => q % 2 });
    add('tuba', 'bass', work(([p, l, b]) => [[0, b, 1.8]])); add('organ', 'chord', work(([p, l, b, n]) => [[2, n, 1.1], [4, n, 1.1, 0.85]])); add('snare', 'drum', beat('..-.-.')); add('tamb', 'drum', beat('..o.o.|..o.oo'));
  });

  // ---------- THE FERRIS WHEEL: a music-box waltz, slow, a little sad. D minor ----------
  piece('ferrisride', { style: 'waltz, D minor', key: 53, mode: 'major', bar: 6, r: 0.5, ch: `D3/A3,D4,F4 | G2/Bb3,D4,G4 | C3/Bb3,C4,E4 | F2/A3,C4,F4 | Bb2/Bb3,D4,F4 | G2/Bb3,D4,G4 | A2/G3,C#4,E4 | D3/A3,D4,F4 | D3/A3,D4,F4 | G2/Bb3,D4,G4 | C3/G3,C4,E4 | F2/A3,C4,F4 | Bb2/F3,Bb3,D4 | E3/G3,Bb3,D4 | A2/G3,A3,C#4 | D3/F3,A3,D4` }, () => {
    const M = line(`A5:3 G5:1 F5:2 | G5:2 D5:2 Bb5:2 | Bb5:3 A5:1 G5:2 | A5:2 F5:2 C5:2 | D5:2 F5:2 D6:2 | D6:1 C6:1 Bb5:2 G5:2 | E5:2 G5:2 C#6:2 | D6:5 r:1 | F6:3 E6:1 D6:2 | D6:2 Bb5:2 G5:2 | E6:3 D6:1 C6:2 | C6:2 A5:2 F5:2 | D5:2 Bb5:2 A5:2 | G5:2 E5:2 Bb5:2 | A5:2 G5:2 E5:2 | D5:4 F5:2`);
    add('musicbox', 'lead', M); add('musicbox', 'second', under(M, -1, 2)); add('glock', 'second', oct(M, 0), { when: q => q % 2 }); add('harp', 'chord', work(([p, l, b, n]) => [[0, b, 2], [1, n[0], 1, 0.6], [2, n[1], 1, 0.8], [3, n[2], 1, 0.6], [4, n[1], 1, 0.8], [5, n[0], 1, 0.6]])); add('strings', 'chord', work(([p, l, b, n]) => [[0, n, 6]]));
  });

  // ---------- THE FLEA MARKET (old town): klezmer, a freylekhs. A freygish, then D minor ----------
  piece('klezmer', { style: 'klezmer, A freygish', key: 57, mode: 'hijaz', ch: `A2/A3,C#4,E4 | A2/A3,C#4,E4 | G2/G3,Bb3,D4 | A2/A3,C#4,E4 | A2/A3,C#4,E4 | D3/A3,D4,F4 | G2/G3,Bb3,D4 | A2/A3,C#4,E4 | D3/A3,D4,F4 | D3/A3,D4,F4 | G2/G3,Bb3,D4 | D3/A3,D4,F4 | A2/G3,C#4,E4 | D3/A3,D4,F4 | A2/G3,C#4,E4 | D3/A3,D4,F4` }, () => {
    const M = line(`A4:2 Bb4:2 C#5:2 D5:2 E5:4 E5:2 F5:2 | E5:2 D5:2 C#5:2 D5:2 E5:6 r:2 | G5:2 F5:2 E5:2 D5:2 Bb4:4 D5:4 | C#5:2 D5:2 C#5:2 Bb4:2 A4:6 r:2 | A4:2 C#5:2 E5:2 A5:2 G5:4 E5:4 | F5:2 E5:2 D5:2 F5:2 A5:6 r:2 | Bb5:2 A5:2 G5:2 F5:2 D5:2 E5:2 F5:2 D5:2 | E5:2 D5:2 C#5:2 Bb4:2 A4:6 r:2
      | D5:2 F5:2 A5:6 G#5:2 A5:4 | A5:2 G#5:2 F5:2 E5:2 D5:6 r:2 | G5:3 A5:1 Bb5:4 A5:2 G5:2 F5:4 | A5:2 G#5:2 F5:2 G#5:2 A5:6 r:2 | C#5:2 E5:2 G5:4 F5:2 E5:2 C#5:4 | D5:2 E5:2 F5:2 A5:2 D6:6 r:2 | C#6:2 Bb5:2 A5:2 G5:2 F5:2 E5:2 D5:2 C#5:2 | D5:4 A4:4 D5:6 r:2`);
    add('klez', 'lead', M); add('fiddle', 'second', under(M, -1), { when: q => q % 2 }); add('fiddle', 'second', line(`r:12 A5:1 G5:1 F5:1 E5:1 | r:16 | r:12 E5:1 F5:1 G5:2 | r:16 | r:12 D5:1 E5:1 F5:2 | r:16 | r:12 A5:2 C#5:2 | r:16 | r:12 F5:1 G5:1 A5:2 | r:16 | r:12 E5:1 D5:1 C#5:2 | r:16 | r:12 D6:1 C6:1 Bb5:2 | r:16 | r:12 A4:1 B4:1 C#5:2`, 1), { when: q => !(q % 2) });
    add('upright', 'bass', work(([p, l, b, n]) => [[0, b, 3], [8, up(n[1] === b + 12 ? n[2] : n[1], b - 6), 3, 0.9]])); add('accordion', 'chord', work(([p, l, b, n]) => [[4, n, 1.6], [12, n, 1.6]])); add('rag', 'chord', work(([p, l, b, n]) => [[4, n, 1.2, 0.8], [12, n, 1.2, 0.8]]));
    add('tamb', 'drum', beat('-.-.x.-.-.-.x.-o')); add('kick', 'drum', beat('x.....x.x.......'));
  });

  // ---------- THE FARMERS' MARKET: flamenco, a bulería. Twelve quick beats, leaning on 12, 3, 6, 8 and 10. A Phrygian ----------
  piece('flamenco', { style: 'flamenco, A Phrygian', key: 57, mode: 'hijaz', bar: 24, ch: `A2/A3,C#4,E4 | A2/A3,C#4,E4 | D3/A3,D4,F4 | C3/G3,C4,E4 | Bb2/Bb3,D4,F4 | A2/A3,C#4,E4 | Bb2/Bb3,D4,F4 | A2/A3,C#4,E4` }, () => {
    const M = line(`r:4 A4:2 Bb4:2 C#5:4 Bb4:2 A4:2 G4:2 A4:6 | C#5:2 D5:2 E5:4 F5:2 E5:2 D5:2 C#5:2 Bb4:2 A4:6 | D5:4 F5:2 E5:2 D5:4 C5:2 D5:2 E5:2 D5:6 | C5:4 E5:2 D5:2 C5:4 Bb4:2 C5:2 D5:2 C5:6 | Bb4:4 D5:2 C5:2 Bb4:4 A4:2 Bb4:2 C5:2 D5:6 | E5:2 F5:2 E5:2 D5:2 C#5:4 D5:2 C#5:2 Bb4:2 A4:6 | D5:1 F5:1 Bb5:2 A5:4 G5:2 F5:2 E5:2 F5:2 D5:2 F5:6 | E5:2 G5:2 F5:2 E5:2 D5:2 C#5:2 D5:2 C#5:2 Bb4:2 A4:6`);
    add('nylon', 'lead', M); add('nylon', 'second', under(M, -1, 4), { when: q => q % 2 });
    add('strum', 'chord', work(([p, l, b, n]) => [[0, n.concat(n[0] + 12), 5, 1], [6, n, 3, 0.7], [12, n.concat(n[0] + 12), 3, 0.9], [16, n, 3, 0.8], [20, n.concat(n[0] + 12), 3, 1], [22, n, 1.5, 0.5]])); add('upright', 'bass', work(([p, l, b, n]) => [[0, b, 5], [12, b, 3, 0.8], [20, b, 3, 0.9]]));
    add('clap', 'drum', beat('o.-.-.x.-.-.x.-.x.-.x.-.')); add('rim', 'drum', beat('..o...-.o.o...o...o...oo')); add('conga', 'drum', oct(beat('x.....x.....o...o...x...'), 60));
  });

  // ---------- THE FLOWER MARKET (canals): a valse musette. G minor ----------
  piece('musette', { style: 'valse musette, G minor', key: 55, mode: 'harmonic', bar: 6, r: 1, ch: `G2/G3,Bb3,D4 | G2/G3,Bb3,D4 | D3/F#3,A3,C4 | D3/F#3,A3,C4 | D3/F#3,A3,C4 | A2/F#3,A3,C4 | G2/G3,Bb3,D4 | G2/G3,Bb3,D4 | G2/G3,B3,F4 | C3/G3,C4,Eb4 | F2/A3,C4,Eb4 | Bb2/F3,Bb3,D4 | Eb3/G3,Bb3,Eb4 | C3/G3,C4,Eb4 | D3/F#3,A3,C4 | G2/G3,Bb3,D4` }, () => {
    const M = line(`D5:2 G5:2 Bb5:2 | A5:1 G5:1 F#5:1 G5:1 Bb5:2 | A5:2 F#5:2 D5:2 | C5:1 D5:1 Eb5:1 D5:1 F#5:2 | A5:2 C6:2 A5:2 | F#5:1 G5:1 A5:1 F#5:1 D5:2 | Bb5:3 A5:1 G5:2 | D5:4 C5:2 | B4:2 D5:2 F5:2 | Eb5:3 D5:1 C5:2 | A5:2 C6:2 Eb6:2 | D6:3 C6:1 Bb5:2 | G5:1 Bb5:1 Eb6:2 D6:2 | C6:1 Bb5:1 A5:1 G5:1 Eb5:2 | D5:1 F#5:1 A5:1 C6:1 F#5:2 | G5:4 r:2`);
    add('accordion', 'lead', M); add('accordion', 'second', under(M, -1, 2)); add('clar', 'second', under(M, -1, 1), { when: q => q % 2 }); add('nylon', 'chord', work(([p, l, b, n]) => [[2, n, 1], [4, n, 1, 0.85]])); add('upright', 'bass', work(([p, l, b, n]) => [[0, b, 2]])); add('brush', 'drum', beat('..o.o.'));
  });

  // ---------- THE NIGHT MARKET (by the lake): a cumbia. D minor ----------
  piece('cumbia', { style: 'cumbia, D minor', key: 53, mode: 'major', ch: `D3/A3,D4,F4 | G2/Bb3,D4,G4 | A2/G3,C#4,E4 | D3/A3,D4,F4 | D3/A3,D4,F4 | G2/Bb3,D4,G4 | A2/G3,C#4,E4 | D3/A3,D4,F4 | F2/A3,C4,F4 | C3/G3,C4,E4 | Bb2/Bb3,D4,F4 | A2/G3,C#4,E4 | F2/A3,C4,F4 | C3/G3,C4,E4 | A2/G3,C#4,E4 | D3/A3,D4,F4` }, () => {
    const M = line(`r:2 A4:2 D5:2 E5:2 F5:4 D5:4 | G5:2 F5:2 D5:4 Bb4:4 r:4 | r:2 A4:2 C#5:2 E5:2 G5:4 E5:4 | F5:2 E5:2 D5:4 A4:4 r:4 | r:2 D5:2 F5:2 G5:2 A5:4 F5:4 | Bb5:2 A5:2 G5:4 D5:4 r:4 | A5:2 G5:2 E5:2 C#5:2 E5:4 G5:4 | F5:4 E5:2 D5:6 r:4
      | A5:6 C6:2 A5:4 F5:4 | G5:6 E5:2 C5:4 r:4 | D5:2 F5:2 Bb5:4 A5:2 G5:2 F5:4 | E5:6 C#5:2 A4:4 r:4 | A5:6 C6:2 A5:4 F5:4 | G5:4 E5:4 C5:2 D5:2 E5:4 | G5:2 F5:2 E5:2 C#5:2 A4:4 C#5:4 | D5:10 r:6`);
    add('flute', 'lead', M); add('clar', 'second', under(M, -1), { when: q => q % 2 }); add('marimba', 'second', line(`r:12 D5:1 F5:1 G5:2 | r:16 | r:12 A4:2 D5:2 | r:16 | r:12 G5:1 F5:1 D5:2 | r:16 | r:12 A4:2 C5:2 | r:16 | r:12 E5:2 G5:2 | r:16 | r:12 E5:1 G5:1 A5:2 | r:16 | r:16 | r:16 | r:10 A4:2 D5:2 F5:2`, 1));
    add('accordion', 'chord', work(([p, l, b, n]) => [[4, n, 1.6], [6, n, 1.2, 0.7], [12, n, 1.6], [14, n, 1.2, 0.7]])); add('ebass', 'bass', work(([p, l, b, n]) => [[0, b, 5], [8, up(n[1] === b + 12 ? n[2] : n[1], b - 6), 3, 0.9], [12, b, 3, 0.8]]));
    add('guiro', 'drum', beat('x...o.o.x...o.o.')); add('conga', 'drum', oct(beat('..o.x.o...o.x.xo'), 200)); add('kick', 'drum', beat('x...x...x...x...')); add('cowbell', 'drum', beat('....o.......o...'), { when: q => q % 2 });
  });

  // ---------- ON THE SHIP (docks): a shanty. One calls, the crew answers; then the fiddle has it, and all again. E Dorian ----------
  piece('ship', { style: 'shanty, E Dorian', key: 52, mode: 'dorian', bar: 8, r: 0.5, ch: `E3/G3,B3,E4 | D3/F#3,A3,D4 | E3/G3,B3,E4 | D3/F#3,A3,D4 E3/G3,B3,E4 | G2/G3,B3,D4 | D3/F#3,A3,D4 | D3/F#3,A3,D4 | E3/G3,B3,E4 | G2/G3,B3,D4 | D3/F#3,A3,D4 | E3/G3,B3,E4 | B2/F#3,B3,D4 | C3/G3,C4,E4 | G2/G3,B3,D4 | D3/F#3,A3,D4 | E3/G3,B3,E4` }, () => {
    const C1 = line(`E4:2 G4:1 A4:1 B4:2 G4:2 | A4:1 G4:1 F#4:1 E4:1 D4:4`), R1 = line(`E4:2 G4:2 B4:3 A4:1 | F#4:2 D4:2 E4:4`, 2), C2 = line(`D4:1 E4:1 G4:2 B4:2 A4:1 G4:1 | A4:3 F#4:1 D4:4`, 4), R2 = line(`F#4:2 A4:2 F#4:2 D4:2 | G4:2 F#4:1 D4:1 E4:4`, 6);
    const K = line(`B4:3 A4:1 G4:2 B4:2 | A4:3 G4:1 F#4:2 D4:2 | E4:1 F#4:1 G4:2 B4:2 G4:2 | F#4:4 D4:2 F#4:2 | G4:3 A4:1 G4:2 E4:2 | D4:2 G4:2 B4:4 | A4:2 G4:1 F#4:1 D4:2 F#4:2 | E4:6 r:2`, 8), call = [...C1, ...C2], crew = [...R1, ...R2, ...K], all = [...call, ...crew].sort((a, b) => a[0] - b[0]), sung = q => q % 3 !== 2;
    add('tenor', 'lead', call, { when: sung }); add('chant', 'lead', crew, { when: sung }); add('chant', 'second', under(crew, -1), { when: sung }); add('chant', 'second', oct(crew, -12), { when: sung });
    add('fiddle', 'lead', oct(all, 12), { when: q => !sung(q) }); add('fiddle', 'second', oct(bars(K, 8, 16), 12), { when: q => q % 3 === 1 }); add('fiddle', 'second', line(`r:4 D5:1 E5:1 F#5:1 A5:1 | r:8 | r:4 E5:1 D5:1 B4:2 | r:8 | r:4 A5:1 F#5:1 E5:2 | r:8 | r:4 B4:1 D5:1 F#5:2`, 1), { when: sung });
    add('accordion', 'chord', work(([p, l, b, n]) => l < 8 ? [[2, n, 1.2]] : [[2, n, 1.2], [6, n, 1.2], [7, n, 0.8, 0.5]])); add('upright', 'bass', work(([p, l, b, n]) => l < 8 ? [[0, b, 2]] : [[0, b, 2.6], [4, up(n[1], b - 6), 2.6, 0.85]]));
    add('stomp', 'drum', beat('X...x...')); add('clap', 'drum', beat('..x...x.', 8, 16)); add('waves', 'fx', [[0, 60, 30, 1], [64, 60, 30, 1]]); add('bell', 'fx', [[0, 76, 4, 1]]);
  });

  // ---------- AMONG THE CONTAINERS (docks): drum and bass, a third faster than the electro outside. E minor ----------
  piece('stacks', { style: 'drum and bass, E minor', key: 52, mode: 'aeolian', r: 4 / 3, ch: `E2/G3,B3,D4,F#4 | E2/G3,B3,D4,F#4 | C2/G3,B3,C4,E4 | C2/G3,B3,C4,E4 | A2/G3,A3,C4,E4 | A2/G3,A3,C4,E4 | B2/F#3,A3,B3,D4 | B2/F#3,A3,B3,D4 | E2/G3,B3,D4,F#4 | E2/G3,B3,D4,F#4 | C2/G3,B3,C4,E4 | C2/G3,B3,C4,E4 | A2/G3,A3,C4,E4 | A2/G3,A3,C4,E4 | B2/F#3,A3,B3,D4 | B2/F#3,A3,B3,D4` }, () => {
    add('glow', 'lead', line(`B4:12 D5:4 | E5:8 F#5:4 G5:4 | B5:12 A5:4 | G5:8 E5:8 | C5:4 E5:4 G5:8 | A5:6 G5:2 E5:8 | F#5:12 D5:4 | B4:14 r:2 | G5:6 F#5:6 E5:4 | B4:10 r:2 D5:4 | E5:6 G5:6 B5:4 | D6:8 B5:8 | C6:6 B5:6 A5:4 | E5:10 r:2 G5:4 | F#5:6 A5:6 B5:4 | D5:14 r:2`));
    add('seq', 'second', work(([p, l, b, n]) => [0, 3, 6, 8, 11, 14].map((q, k) => [q, n[[0, 2, 3, 1, 3, 2][k]] + 12, 2, k % 3 ? 0.7 : 1]))); add('dub', 'chord', work(([p, l, b, n], k) => k % 2 ? [[10, n, 4, 0.7]] : [[0, n, 4]]));
    add('sub', 'bass', work(([p, l, b, n], k) => k % 2 ? [[0, up(b, 33), 5], [8, up(b, 33) + 12, 1.5, 0.6], [10, up(b, 33), 5, 0.9]] : [[0, up(b, 33), 9], [11, up(n[1], 33), 4, 0.8]])); add('ebass', 'bass', work(([p, l, b, n], k) => k % 2 ? [[8, up(b, 38), 1.5], [10, up(b, 38), 4, 0.8]] : [[0, up(b, 38), 4], [6, up(b, 38), 2, 0.7]]));
    add('kick', 'drum', beat('x.x.......x.....|x.x.......xx....')); add('snare', 'drum', beat('....X..-.-..X..-|....X..-.-..X.-o')); add('hat', 'drum', beat('x.o.x.o.x.o.x.oo')); add('ride', 'drum', beat('x...x...x...x...'), { when: q => q % 2 });
  });

  // ---------- THE WATER TOWER (docks): a gamelan. A slow tune, and two players sharing the fast notes between them ----------
  piece('watertower', { style: 'gamelan, Balinese five-note scale', key: 52, mode: 'pelog', r: 1, ch: Array(16).fill('E2/E4,G4,B4').join(' | ') }, (P) => {
    const pel = (k) => { const q = [0, 1.36, 2.91, 6.7, 8.04], o = Math.floor(k / 5); return 52 + 12.08 * o + q[((k % 5) + 5) % 5]; };      // (pelog selisir: small, small, wide, small, wide steps, between the piano's keys; octaves a hair too large, as they are)
    const core = `0 2 3 2|4 3 2 1|0 1 2 3|2 1 0 2|3 4 5 4|3 2 1 2|3 2 1 0|1 2 1 0|5 4 3 4|5 6 7 5|4 3 2 3|4 2 1 2|3 5 4 3|2 3 1 2|0 2 3 1|2 1 0 0`.split('|').map(b => b.split(' ').map(Number)), slow = [], A = [], Z = [], fig = [[1, 0, 2, 1], [2, 1, 0, 2], [0, 1, 2, 0], [1, 2, 0, 1]];
    core.forEach((b, i) => b.forEach((k, j) => { const p = i * 16 + j * 4, stop = i % 8 === 7 && j === 3; slow.push([p, pel(k + 5), 4, j ? 0.85 : 1]); const f = fig[(i + (j >> 1)) % 4]; if (!stop) f.forEach((q, s) => (q === 0 || (q === 1 && s % 2 === 0) ? A : Z).push([p + s, pel(k + q + 5) + 12, 1, (i % 8 > 3 ? 1 : 0.75) * (s ? 0.85 : 1)])); }));
    add('gvibes', 'lead', slow); add('gvibes', 'lead', oct(slow, 12), { when: q => q % 2 }); add('gmetal', 'second', A, { pan: -0.6 }); add('gmetal', 'second', Z, { pan: 0.6 });
    add('gongs', 'bass', [0, 128].map(p => [p, 39.92, 16, 1])); add('gongs', 'bass', [64, 96, 192, 224].map(p => [p, 46.62, 10, 0.6])); add('woodblock', 'drum', oct(beat('x...o...o...o...'), 14)); add('conga', 'drum', oct(beat('x..o..x...o.x.o.|x..o..x.o.ooxxoo'), 140));
  });

  // ---------- UNDER THE STONE BRIDGE (canals): a tango. G minor ----------
  piece('arch', { style: 'tango, G minor', key: 55, mode: 'harmonic', r: 1.5, ch: `G2/G3,Bb3,D4 | C3/G3,C4,Eb4 | D3/F#3,A3,C4 | G2/G3,Bb3,D4 | G2/G3,Bb3,D4 | C3/G3,C4,Eb4 | D3/F#3,A3,C4 | G2/G3,Bb3,D4 | Eb3/G3,Bb3,Eb4 | Bb2/F3,Bb3,D4 | C3/G3,C4,Eb4 | D3/F#3,A3,C4 | Eb3/G3,Bb3,Eb4 | Bb2/F3,Bb3,D4 | D3/F#3,A3,C4 | G2/G3,Bb3,D4` }, () => {
    const M = line(`r:2 D5:2 G5:3 F#5:1 G5:4 Bb5:4 | G5:6 Eb5:2 C5:6 r:2 | r:2 D5:2 F#5:3 Eb5:1 D5:4 C5:4 | Bb4:6 A4:2 G4:6 r:2 | r:2 G4:2 Bb4:3 A4:1 Bb4:4 D5:4 | Eb5:6 D5:2 C5:4 G5:4 | F#5:2 G5:2 A5:4 C6:4 F#5:4 | G5:12 r:4
      | Bb5:8 G5:4 Eb5:4 | F5:6 D5:2 Bb4:8 | C5:4 Eb5:4 G5:4 C6:4 | A5:6 F#5:2 D5:8 | G5:6 F5:2 Eb5:4 Bb5:4 | D6:6 C6:2 Bb5:4 F5:4 | F#5:2 A5:2 C6:4 Bb5:2 A5:2 F#5:4 | G5:4 D5:4 G4:4 r:4`);
    add('fiddle', 'lead', M); add('accordion', 'second', under(M, -1, 2)); add('accordion', 'second', line(`r:12 G4:1 A4:1 Bb4:1 B4:1 | r:16 | r:12 D5:1 C5:1 Bb4:1 A4:1 | r:16 | r:16 | r:16 | r:12 G5:1 F#5:1 F5:1 E5:1`, 1));
    add('rag', 'chord', work(([p, l, b, n], k) => k < 8 ? [0, 4, 8, 12].map(q => [q, n, 1.6, q % 8 ? 0.7 : 1]) : [[0, n, 2], [6, n, 2, 0.8], [12, n, 2, 0.9]])); add('rebow', 'chord', bars(work(([p, l, b, n]) => [[0, n, 16]]), 8, 16));
    add('upright', 'bass', work(([p, l, b, n], k) => k < 8 ? [[0, b, 3], [4, b, 2, 0.6], [8, up(n[1], b - 6), 3, 0.9], [12, b, 2, 0.6]] : [[0, b, 5], [6, up(n[1], b - 5), 5, 0.9], [12, b, 3, 0.9]])); add('rim', 'drum', beat('......o.....x...|......o.....x.-.'));
  });

  // ---------- THE BELL TOWER (old town): a carillon, three voices. A major ----------
  piece('belltower', { style: 'carillon, A major', key: 57, mode: 'major', bar: 8, r: 0.5, ch: `A2/A3,C#4,E4 | E3/G#3,B3,E4 | F#3/A3,C#4,F#4 | D3/A3,D4,F#4 | A2/A3,C#4,E4 | B2/B3,D4,F#4 | E3/G#3,B3,E4 | A2/A3,C#4,E4 | D3/A3,D4,F#4 | A2/A3,C#4,E4 | E3/G#3,B3,E4 | F#3/A3,C#4,F#4 | D3/A3,D4,F#4 | A2/A3,C#4,E4 | E3/G#3,B3,D4 | A2/A3,C#4,E4` }, () => {
    const M = line(`E5:2 C#5:2 A4:2 B4:2 | G#4:2 B4:2 E5:4 | F#5:2 E5:2 C#5:2 A4:2 | D5:3 E5:1 F#5:4 | E5:2 A5:2 G#5:2 E5:2 | F#5:2 D5:2 B4:4 | E5:2 D5:2 B4:2 G#4:2 | A4:6 r:2 | F#5:3 G#5:1 A5:4 | E5:2 C#5:2 E5:4 | B5:2 G#5:2 E5:2 D5:2 | C#5:4 A5:4 | F#5:2 E5:2 D5:2 F#5:2 | E5:2 A5:2 C#5:4 | B4:2 D5:2 G#4:2 B4:2 | A4:6 r:2`);
    add('cbell', 'lead', M); add('cbell', 'second', work(([p, l, b, n]) => [[1, n[1], 1], [3, n[2], 1], [5, n[0], 1], [7, n[1], 1]])); add('cbell', 'second', under(M, -1, 3)); add('gong', 'bass', work(([p, l, b]) => [[0, up(b, 45), 8]]));
  });

  // ---------- THE LIGHTHOUSE (lake): a slow blues, twelve bars; the foghorn holds the bottom. F ----------
  piece('lighthouse', { style: 'twelve-bar blues, F', key: 53, mode: 'mixolydian', bar: 12, r: 9 / 16, ch: `F2/A3,C4,Eb4 | F2/A3,C4,Eb4 | F2/A3,C4,Eb4 | F2/A3,C4,Eb4 | Bb2/Ab3,D4,F4 | Bb2/Ab3,D4,F4 | F2/A3,C4,Eb4 | F2/A3,C4,Eb4 | C3/G3,Bb3,E4 | Bb2/Ab3,D4,F4 | F2/A3,C4,Eb4 | C3/G3,Bb3,E4` }, () => {
    const M = line(`r:2 C5:1 Eb5:2 F5:1 Ab5:4 F5:2 | Eb5:2 C5:1 F4:5 r:4 | r:2 C5:1 Eb5:2 F5:1 C6:4 Ab5:2 | F5:3 Eb5:3 C5:2 r:4 | r:2 F5:1 Ab5:2 F5:1 Bb5:4 Ab5:2 | F5:2 D5:1 Bb4:5 r:4 | r:2 C5:1 Eb5:2 F5:1 Ab5:2 F5:1 Eb5:3 | C5:2 Ab4:1 F4:5 r:4 | G5:4 E5:2 C5:3 Bb4:3 | F5:4 D5:2 Bb4:3 Ab4:3 | C5:2 Eb5:1 F5:2 C5:1 F4:3 r:3 | r:6 C5:2 D5:1 E5:3`);
    add('harmonica', 'lead', M); add('twang', 'second', [...line(`r:8 A4:1 C5:2 Eb5:1`, 1), ...line(`r:8 C5:1 Eb5:2 F5:1`, 3), ...line(`r:8 D5:1 F5:2 Ab5:1`, 5), ...line(`r:8 Eb5:1 C5:2 A4:1`, 7), ...line(`r:9 A4:1 G4:1 F4:1 | E4:3 G4:2 Bb4:1 r:6`, 10)]);
    add('fog', 'fx', [0, 48, 96].map(p => [p, 29, 14, 1])); add('ep', 'chord', work(([p, l, b, n]) => [[3, n, 2, 0.8], [9, n, 2, 0.9], [11, n, 1, 0.4]])); add('upright', 'bass', work(([p, l, b, n]) => [[0, b, 2.8], [3, up(n[0], b), 2.8, 0.7], [6, up(n[1], b), 2.8, 0.85], [9, up(n[2], b) , 2.8, 0.7]]));
    add('brush', 'drum', beat('-..x..-..x.-')); add('ride', 'drum', beat('x..x.ox..x.o')); add('waves', 'fx', [0, 48, 96].map(p => [p, 60, 40, 1])); add('organ', 'chord', work(([p, l, b, n]) => [[0, n, 12]]));
  });

  // ---------- THE SKY DECK (downtown): synthwave over the lights. D minor ----------
  piece('skydeck', { style: 'synthwave, D minor', key: 62, mode: 'aeolian', ch: `Bb2/F3,Bb3,D4 | C3/G3,C4,E4 | D3/F3,A3,D4 | D3/F3,A3,D4 | Bb2/F3,Bb3,D4 | C3/G3,C4,E4 | A2/G3,C4,E4 | D3/F3,A3,D4 | Bb2/F3,Bb3,D4 | C3/G3,C4,E4 | D3/F3,A3,D4 | D3/F3,A3,D4 | Bb2/F3,Bb3,D4 | C3/G3,C4,E4 | A2/G3,C4,E4 | D3/F3,A3,D4` }, () => {
    const M = line(`F5:6 D5:6 Bb4:4 | E5:6 G5:6 E5:4 | A5:12 G5:2 F5:2 | D5:8 E5:4 F5:4 | D6:6 C6:6 Bb5:4 | G5:6 C6:6 G5:4 | A5:8 C6:4 E5:4 | F5:4 E5:4 D5:8 | r:4 Bb4:2 D5:2 F5:4 Bb5:4 | C6:6 Bb5:2 G5:8 | A5:4 F5:2 A5:2 D6:8 | C6:4 A5:4 F5:4 D5:4 | r:4 F5:2 Bb5:2 D6:8 | E6:6 D6:2 C6:8 | E6:4 C6:4 A5:4 E5:4 | F5:4 E5:4 D5:8`);
    add('glow', 'lead', M); add('chip', 'second', echo(M, 6, 1, 0), { when: q => q % 2 }); add('chip', 'second', work(([p, l, b, n]) => [0, 2, 4, 6, 8, 10, 12, 14].map((q, k) => [q, n[[0, 1, 2, 1][k % 4]] + 12, 1.6, k % 4 ? 0.7 : 1])), { when: q => !(q % 2) });
    add('pad', 'chord', work(([p, l, b, n]) => [[0, n, 16]])); add('saw', 'bass', work(([p, l, b]) => [0, 2, 4, 6, 8, 10, 12, 14].map(q => [q, up(b, 34) + (q % 4 === 2 ? 12 : 0), 1.6, q % 4 ? 0.75 : 1])));
    add('kick', 'drum', beat('x...x...x...x...')); add('gated', 'drum', beat('....x.......x...|....x.......x..o')); add('hat', 'drum', beat('..x...x...x...x.')); add('tom', 'drum', bars(beat('................|............xxx.').map((e, i) => [e[0], [150, 120, 90][i % 3], 1, 1]), 14, 16));
  });

  // ---------- THE BUILDING SITE (downtown): minimal. Two players on one pattern; every three bars one slips a step ahead, and under it the chord changes slowly ----------
  piece('site', { style: 'minimal, D Dorian', key: 62, mode: 'dorian', bar: 48, ch: `D3/A3,D4,F4 | D3/A3,D4,F4 | D3/A3,D4,F4 | G2/B3,D4,F4 | G2/B3,D4,F4 | G2/B3,D4,F4 | F2/A3,C4,F4 | F2/A3,C4,F4 | F2/A3,C4,F4 | A2/A3,C4,E4 | A2/A3,C4,E4 | A2/A3,C4,E4` }, () => {
    const pat = [62, 69, 74, null, 72, 69, 77, null, 74, 72, 69, 67], A = [], Z = [], X = []; for (let b = 0; b < 12; b++) for (let i = 0; i < 48; i++) { const p = b * 48 + i, m = pat[i % 12], z = pat[(i + b) % 12]; if (m) A.push([p, m, 1, i % 12 ? 0.8 : 1]); if (z) Z.push([p, z, 1, i % 12 ? 0.8 : 1]); }
    add('marimba', 'second', A); add('kalimba', 'second', Z); add('vibes', 'lead', line(`A5:12 G5:12 E5:12 F5:12 | D5:24 E5:12 F5:12 | A5:36 r:12 | B5:12 A5:12 G5:12 D5:12 | F5:24 G5:12 A5:12 | B5:24 D6:24 | C6:12 A5:12 G5:12 F5:12 | A5:24 F5:12 G5:12 | A5:36 C6:12 | E6:12 D6:12 C6:12 A5:12 | G5:24 E5:12 G5:12 | A5:36 r:12`));
    add('clar', 'chord', work(([p, l, b, n]) => [[0, n[0], 11], [12, n[1], 11], [24, n[2], 11], [36, n[1], 11]])); add('upright', 'bass', work(([p, l, b, n]) => [[0, up(b, 38), 10], [18, up(b, 38), 5, 0.7], [24, up(n[2], 38), 10, 0.8], [42, up(b, 38), 5, 0.7]]));
    add('hammer', 'drum', beat('x.....o.....x.....o...o.x.....o.....x..o..o.....')); add('shaker', 'drum', beat('o.-.'.repeat(12)));
  });

  // ---------- THE GLASSHOUSE (park): samba, a flute over a small guitar and the drums of a whole street. C major ----------
  piece('glasshouse', { style: 'samba, C major', key: 60, mode: 'major', ch: (() => { const C = 'C3/E3,G3,A3,D4', A7 = 'A2/G3,Bb3,C#4,E4', D = 'D3/F3,A3,C4,E4', G = 'G2/F3,A3,B3,E4', A = `${C} | ${C} | ${A7} | ${A7} | ${D} | ${D} | ${G} | ${G} | ${C} | C3/E3,G3,Bb3,D4 | F2/E3,A3,C4,G4 | F2/Eb3,Ab3,C4,D4 | E2/D3,G3,B3,D4 | ${A7} | ${D} ${G} | ${C}`;
    return `${A} | ${A} | A2/G3,B3,C4,E4 | A2/G3,B3,C4,E4 | ${D} | ${G} | ${C} | F2/E3,A3,C4,G4 | D3/F#3,A3,C4,E4 | ${G} | ${A}`; })() }, () => {
    const A = `r:2 G4:1 A4:1 C5:3 E5:3 D5:2 C5:1 A4:3 | G4:6 r:2 E5:3 D5:3 C5:2 | C#5:3 E5:3 G5:2 r:2 F5:1 E5:1 C#5:4 | Bb4:3 A4:5 r:8 | r:2 D5:1 E5:1 F5:3 A5:3 G5:2 F5:1 D5:3 | C5:6 r:2 A4:3 C5:3 D5:2 | B4:3 D5:3 F5:2 r:2 E5:1 D5:1 B4:4 | A4:3 G4:5 r:8
      | r:2 G4:1 A4:1 C5:3 E5:3 G5:2 A5:1 G5:3 | Bb5:6 r:2 G5:3 E5:3 C5:2 | A5:3 G5:1 F5:4 r:2 C5:2 E5:2 F5:2 | Ab5:3 G5:1 F5:4 r:2 D5:2 C5:2 Ab4:2 | G4:2 B4:2 D5:3 E5:5 r:4 | G5:3 E5:3 C#5:2 Bb4:3 A4:5 | D5:3 F5:3 A5:2 G5:3 F5:3 B4:2 | C5:6 r:10`;
    const M = line(`${A} | ${A} | E5:2 C5:1 A4:1 E5:4 r:2 D5:1 C5:1 E5:4 | A5:3 G5:3 E5:2 r:8 | F5:2 D5:1 A4:1 F5:4 r:2 E5:1 D5:1 F5:4 | A5:3 G5:3 F5:2 D5:4 r:4 | E5:3 G5:3 C6:2 B5:3 G5:3 E5:2 | A5:6 r:2 F5:3 E5:3 C5:2 | F#5:3 A5:3 C6:2 B5:3 A5:3 F#5:2 | G5:6 r:4 G4:2 A4:2 B4:2 | ${A}`);
    add('flute', 'lead', [...bars(M, 0, 16), ...bars(M, 32, 56)]); add('sax', 'lead', bars(oct(M, -12), 16, 32)); add('sax', 'second', [...bars(under(M, -1, 2), 32, 40), ...bars(oct(M, -12), 40, 56)]); add('nylon', 'second', bars(oct(under(M, -1, 2), 0), 8, 16));
    add('strum', 'chord', work(([p, l, b, n]) => [[0, n.map(m => m + 12), 1], [2, n.map(m => m + 12), 1, 0.6], [3, n.map(m => m + 12), 1, 0.85], [5, n.map(m => m + 12), 1, 0.6], [6, n.map(m => m + 12), 2, 0.9], [9, n.map(m => m + 12), 1, 0.7], [11, n.map(m => m + 12), 1, 0.9], [12, n.map(m => m + 12), 1, 0.5], [14, n.map(m => m + 12), 1, 0.85]]), { pan: 0.45 });
    add('nylon', 'chord', work(([p, l, b, n]) => [[0, n.slice(0, 3), 3, 0.9], [3, n.slice(1), 3, 0.7], [7, n.slice(1), 3, 0.8], [10, n.slice(0, 3), 2, 0.6], [13, n.slice(1), 3, 0.8]]), { pan: -0.4 });
    add('upright', 'bass', work(([p, l, b]) => [[0, up(b, 36), 2.6, 0.8], [3, up(b, 36), 1, 0.5], [4, up(b + 7, 36), 2.8, 1], [7, up(b + 7, 36), 1, 0.5], [8, up(b, 36), 2.6, 0.8], [11, up(b, 36), 1, 0.5], [12, up(b + 7, 36), 2.8, 1], [15, up(b + 7, 36), 1, 0.5]]));
    add('tom', 'drum', [...beat('o...X...o...X...|o...X...o...X.xx').map(e => [e[0], e[3] > 1 ? 58 : 74, 1, e[3]])]); add('shaker', 'drum', beat('X-oxX-oxX-oxX-ox')); add('tamb', 'drum', beat('x..ox..ox..ox..o')); add('woodblock', 'drum', oct(beat('x.x.xx.x.x.x.xx.', 4, 56), 28));
    add('agogo', 'drum', [16, 40].flatMap(b => beat('x.x..xx.x.x..x..', b, b + 16)).map((e, i) => [e[0], [84, 84, 79, 84, 79, 79, 84][i % 7], 1, e[3]])); add('cuica', 'fx', [...beat('..x.o.x...o.x...|................', 4, 56)].map(e => [e[0], 69, 1.4, e[3]])); add('kick', 'drum', beat('o...x...o...x...', 0, 56));
  });

  // ---------- THE MINE: bluegrass. A banjo, a fiddle, a mandolin on the off-beat, a guitar and a bass, no drums. G major ----------
  // The same tune three times: the banjo's (its notes hidden in the roll), the fiddle's, then both
  piece('mine', { style: 'bluegrass, G major', key: 55, mode: 'major', r: 1.25, ch: (() => { const G = 'G2/G3,B3,D4', C = 'C3/G3,C4,E4', D = 'D3/A3,D4,F#4', e = 'E2/G3,B3,E4', T = `${G} | ${G} | ${C} | ${G} | ${e} | ${C} | ${D} | ${G} | ${C} | ${G} | ${C} | ${D} | ${G} | ${C} | ${G} ${D} | ${G}`; return [T, T, T].join(' | '); })() }, () => {
    const T = `D5:2 B4:2 G4:2 A4:2 B4:2 D5:2 E5:4 | D5:2 B4:2 A4:2 G4:2 E4:2 G4:2 D4:4 | E4:2 G4:2 C5:4 B4:2 C5:2 E5:4 | D5:2 B4:2 A4:2 B4:2 G4:6 r:2 | B4:2 E5:4 D5:2 B4:2 G4:2 E4:4 | E5:4 C5:2 E5:2 G5:4 E5:2 C5:2 | D5:2 E5:2 F#5:2 A5:2 F#5:2 D5:2 A4:4 | B4:2 A4:2 G4:4 G4:6 r:2
      | E5:2 G5:4 E5:2 C5:2 E5:2 G5:4 | D5:2 G5:4 D5:2 B4:2 D5:2 G5:4 | E5:2 G5:2 A5:4 G5:2 E5:2 C5:4 | A5:4 F#5:2 A5:2 D5:4 F#5:2 A5:2 | B5:4 G5:2 B5:2 A5:2 G5:2 D5:4 | E5:2 D5:2 C5:2 E5:2 G5:2 E5:2 C5:4 | D5:2 B4:2 G4:2 B4:2 A4:2 F#4:2 D4:4 | G4:4 B4:4 G4:6 r:2`;
    const M = line([T, T, T].join(' | ')), at0 = new Map(M.map(e => [e[0], e[1]])), RO = [0, 1, 3, 2, 1, 3, 0, 1, 3, 2, 1, 3, 0, 3, 2, 1];
    const roll = (a, b, tune) => bars(work(([p, l, bs, n]) => Array.from({ length: l }, (_, k) => { const s = p + k, m = tune && at0.get(s); return [k, m ?? [n[0], n[1], n[2], 67][RO[s % 16]], 1, m ? 1.2 : 0.55]; })), a, b);
    add('banjo', 'lead', roll(0, 16, true)); add('banjo', 'second', [...roll(16, 32, false), ...roll(32, 48, true)]); add('jigf', 'lead', bars(M, 16, 48)); add('jigf', 'second', [...under(bars(M, 40, 48), -1)], { pan: 0.35 });
    add('mando', 'chord', work(([p, l, b, n]) => Array.from({ length: l / 4 }, (_, k) => [k * 4 + 2, n.map(m => m + 12), 1, k % 2 ? 1 : 0.8])), { pan: 0.45 }); add('strum', 'chord', work(([p, l, b, n]) => Array.from({ length: l / 4 }, (_, k) => [[k * 4 + 2, n, 1.5, 0.9], [k * 4 + 3, n.slice(1), 1, 0.5]]).flat()), { pan: -0.4 });
    add('nylon', 'chord', work(([p, l, b]) => Array.from({ length: l / 4 }, (_, k) => [k * 4, k % 2 ? up(b + 7, 40) : up(b, 40), 2]))); add('upright', 'bass', work(([p, l, b]) => Array.from({ length: l / 4 }, (_, k) => [k * 4, k % 2 ? up(b + 7, 36) : up(b, 36), 2.6, k % 2 ? 0.85 : 1])));
  });

  // ---------- THE BATHS: trip-hop. A broken beat, a bass like a slow swell, a spy's guitar, a voice without words. C minor ----------
  piece('baths', { style: 'trip-hop, C minor', key: 60, mode: 'aeolian', r: 0.75, sw: 0.2, ch: (() => { const c = 'C3/Eb3,G3,Bb3,D4', a = 'Ab2/Eb3,G3,Bb3,C4', g = 'G2/F3,B3,D4,Eb4', V = `${c} | ${c} | ${a} | ${g}`; return `${V} | ${V} | ${V} | ${V} | ${a} | Bb2/F3,Ab3,C4,D4 | ${c} | ${c} | F2/Eb3,Ab3,C4,G4 | ${a} | ${g} | G2/F3,G3,B3,D4 | ${V} | ${V}`; })() }, () => {
    const R = `G3:3 Bb3:3 C4:4 r:2 Eb4:2 D4:2 | C4:6 r:4 Bb3:2 G3:4 | Ab3:3 C4:3 Eb4:4 r:2 D4:2 C4:2 | B3:6 r:4 D4:2 G3:4`, V = `r:4 G4:4 Bb4:2 C5:6 | D5:4 C5:4 Bb4:2 G4:6 | r:2 Ab4:2 C5:4 Eb5:6 D5:2 | B4:10 r:6`;
    const S = [...line(`${V} | r:4 G4:4 C5:2 D5:6 | Eb5:6 D5:2 C5:2 Bb4:6 | C5:4 Eb5:4 D5:2 C5:6 | B4:4 D5:4 G4:6 r:2 | Eb5:8 C5:4 Eb5:4 | F5:8 D5:6 r:2 | G5:6 F5:2 Eb5:4 D5:4 | C5:12 r:4 | Ab5:6 G5:2 F5:4 C5:4 | Eb5:8 G5:4 Eb5:4 | D5:6 F5:2 D5:4 B4:4 | G4:12 r:4 | ${V}`, 8)];
    add('haze', 'lead', S); add('ep', 'lead', oct([...line(R), ...line(R, 4)], 12)); add('ep', 'second', oct([...line(R, 8), ...line(R, 12), ...line(R, 28)], 12));
    add('ep', 'chord', work(([p, l, b, n]) => [[0, n, 7], [10, n, 4, 0.6]])); add('strings', 'chord', bars(work(([p, l, b, n]) => [[0, n.map(m => m + 12).filter(m => !n.some(q => Math.abs(q - m) === 1)), l * 0.98]]), 16, 28)); add('vibes', 'second', bars(work(([p, l, b, n]) => [[6, n[3] + 12, 3], [9, n[2] + 12, 3, 0.7], [14, n[1] + 12, 2, 0.5]]), 4, 32));
    add('sub', 'bass', work(([p, l, b]) => [[0, up(b, 36), 5], [6, up(b, 36), 1.5, 0.7], [10, up(b, 36) + (b % 12 === 0 ? -2 : 0), 3, 0.85], [14, up(b, 36), 1.6, 0.7]])); add('upright', 'bass', work(([p, l, b]) => [[0, up(b, 36), 4], [6, up(b, 36), 1.5, 0.6], [14, up(b, 36), 1.5, 0.6]]));
    const D = (s, x) => [...beat(s, 0, 24), ...beat(s, 28, 32), ...(x ? beat(x, 24, 28) : [])]; add('kick', 'drum', D('X..x......X.....|X......x..X..x..')); add('snare', 'drum', D('....X..-.-..X..-|....X..-.-..X.x.')); add('hat', 'drum', D('x.o.x.oox.o.x.o-', 'x...o...x...o...')); add('crackle', 'fx', beat('o-.o.-o..-.o-..o|.o-..o.-o..-.o.-')); add('drops', 'fx', beat('................|...........o....', 0, 32));
  });

  // ---------- THE LIBRARY: a piano by itself, slow and in no hurry to get anywhere, as Satie might have (but not his notes). Three to the bar ----------
  piece('library', { style: 'solo piano, after Satie', key: 57, mode: 'aeolian', bar: 12, r: 2 / 3, ch: (() => { const F = 'F2/A3,C4,E4', E = 'E2/G3,B3,D4'; return `${F} | ${E} | ${F} | ${E} | ${F} | ${E} | D2/F3,A3,C4,E4 | A2/E3,G3,C4 | Bb2/F3,A3,D4 | A2/E3,G3,C4 | G2/D3,F3,Bb3 | C3/E3,G3,Bb3 | ${F} | D2/F3,A3,C4 | E2/G#3,B3,D4 | A2/E3,A3,C4
    | ${F} | ${E} | ${F} | ${E} | C#3/F3,G#3,C4 | C3/Eb3,G3,Bb3 | Bb2/D3,F3,A3 | A2/E3,G3,B3 | D2/F3,A3,C4 | G2/F3,A3,B3 | C3/E3,G3,B3 | F2/E3,A3,C4 | B2/D3,F3,A3 | E2/G#3,B3,D4 | A2/E3,A3,C4 | A2/E3,A3,C4`; })() }, () => {
    const M = line(`r:4 E5:4 G5:4 | B4:8 D5:4 | C5:4 B4:4 G4:4 | E5:12 | D5:4 F5:4 A5:4 | G5:8 E5:4 | D5:4 C5:4 A4:4 | E5:12 | F5:4 D5:4 Bb4:4 | C5:8 E5:4 | A4:4 C5:4 E5:4 | D5:12 | B4:4 C5:4 D5:4 | A4:12
      | r:12 | r:12 | r:4 E5:4 G5:4 | B5:8 A5:4 | G#5:4 F5:4 C5:4 | Eb5:4 D5:4 Bb4:4 | A4:8 D5:4 | E5:12 | F5:4 E5:4 C5:4 | A4:4 B4:4 D5:4 | E5:8 G5:4 | A5:12 | F5:4 E5:4 D5:4 | B4:4 D5:4 E5:4 | C5:12 | r:12`, 2);
    add('pno', 'lead', M); add('pno', 'chord', work(([p, l, b, n]) => [[4, n, 8]])); add('pno', 'bass', work(([p, l, b]) => [[0, up(b, 36), 12]]));
  });

  // ---------- THE RECORD SHOP (market, down the ramp): lo-fi hip-hop. A minor ----------
  piece('cellar', { style: 'lo-fi, A minor', key: 57, mode: 'aeolian', r: 0.75, sw: 0.24, ch: `D3/F3,A3,C4,E4 | G2/F3,A3,B3,E4 | C3/E3,G3,B3,D4 | A2/E3,G3,B3,C4 | F2/E3,G3,A3,C4 | E3/G#3,B3,D4 | A2/E3,G3,B3,C4 | A2/E3,G3,C#4` }, () => {
    const M = line(`r:4 A4:2 C5:2 E5:6 D5:2 | B4:6 r:2 D5:2 F5:2 E5:4 | G5:4 E5:2 D5:2 B4:6 r:2 | C5:4 B4:2 A4:2 E4:6 r:2 | r:2 A4:2 C5:4 E5:4 G5:4 | G#5:6 E5:2 D5:4 B4:4 | C5:6 E5:2 A5:6 r:2 | G5:4 E5:4 C#5:6 r:2`);
    add('vibes', 'lead', M); add('flute', 'second', under(M, 1, 4), { when: q => q % 2 }); add('ep', 'chord', work(([p, l, b, n]) => [[0, n, 6], [7, n, 2, 0.5], [10, n, 5, 0.8]])); add('upright', 'bass', work(([p, l, b, n]) => [[0, b, 5], [7, b, 1, 0.5], [10, up(n[1], b - 4), 3, 0.8], [14, b, 1.5, 0.6]]));
    add('kick', 'drum', beat('x......x..x.....|x......x..x..o..')); add('snare', 'drum', beat('....x.......x...|....x..-....x..-')); add('hat', 'drum', beat('o.x.o.x.o.x.o.xo')); add('crackle', 'fx', beat('o-.o.-o..-.o-..o|.o-..o.-o..-.o.-'));
  });

  // ---------- THE MINSTER (canals): a chorale prelude and a fugue for organ, after the manner of Bach, but our own notes. G minor ----------
  // First a hymn on the cornet stop over running flutes. Then the full organ: the subject alone, the answer a fifth up, a third voice,
  // the feet; a sequence through the keys, the subject in the major up high, a rising bass, the feet once more, a long low D, and G major to end.
  piece('minster', { style: 'chorale and fugue, G minor', key: 55, mode: 'aeolian', ch: `G2/G3,Bb3,D4 | G2/G3,C4,Eb4 | G2/F#3,A3,Eb4 | G2/G3,Bb3,D4 | F2/G3,B3,D4 | Eb2/G3,C4,Eb4 | D2/F#3,A3,D4 | C3/F#3,A3,D4 | Bb2/G3,Bb3,D4 | A2/G3,C4,Eb4 | D2/G3,Bb3,D4 D2/F#3,A3,C4 | G2/G3,Bb3,D4
    | G2/G3,Bb3,D4 D2/F#3,A3,C4 | G2/G3,Bb3,D4 D2/F#3,A3,C4 | D2/F3,A3,D4 A2/G3,A3,C#4 | D2/F3,A3,D4 A2/G3,A3,C#4 | G2/G3,Bb3,D4 D2/F#3,A3,C4 | G2/G3,Bb3,D4 D2/F#3,A3,C4 | D2/F3,A3,D4 A2/G3,A3,C#4 | D2/F3,A3,D4 A2/G3,A3,C#4 | D2/F#3,A3,C4 G2/G3,Bb3,D4 | C2/G3,Bb3,E4 F2/F3,A3,C4 | Bb2/F3,Bb3,D4 Eb2/G3,Bb3,Eb4 | C2/G3,Bb3,Eb4 F2/A3,C4,Eb4 | Bb2/F3,Bb3,D4 F2/A3,C4,Eb4 | Bb2/F3,Bb3,D4 F2/A3,C4,Eb4 | B2/G3,D4,F4 C3/G3,C4,Eb4 | C#3/A3,E4,G4 D3/F3,A3,D4 | C3/A3,D4,F#4 A2/G3,C4,Eb4 | G2/G3,Bb3,D4 D2/F#3,A3,D4 | G2/G3,Bb3,D4 D2/F#3,A3,C4 | G2/G3,Bb3,D4 D2/F#3,A3,C4 | G2/B3,D4,F4 Eb2/G3,C4,Eb4 | D2/F#3,A3,C4 | D2/F#3,A3,C4 | D2/F#3,A3,C4 | G2/G3,Bb3,D4 | G2/G3,B3,D4 | G2/G3,B3,D4` }, () => {
    const FS = line(`r:16 | r:16 | G5:4 D5:4 Bb5:4 C#5:4 | D5:2 E5:2 F5:1 E5:1 F5:1 G5:1 A5:2 G5:2 F5:2 E5:2 | D5:2 C5:1 A4:1 Bb4:2 A4:1 G4:1 C5:2 Bb4:1 A4:1 D5:2 C5:2 | Bb4:4 G4:4 Bb4:2 A4:2 G4:2 F#4:2 | G4:4 A4:4 C#5:4 E5:4 | F5:6 E5:1 F5:1 D5:2 C#5:2 D5:2 G5:2 | D5:2 E5:2 F#5:1 D5:1 E5:1 F#5:1 G5:4 F5:2 D5:2 | C5:2 D5:2 E5:1 C5:1 D5:1 E5:1 F5:4 Eb5:2 C5:2 | Bb4:2 C5:2 D5:1 Bb4:1 C5:1 D5:1 Eb5:4 D5:2 Bb4:2 | C5:2 D5:2 Eb5:1 C5:1 D5:1 Eb5:1 F5:2 Eb5:1 D5:1 C5:4 | F5:4 Bb4:4 G5:4 A4:4 | Bb4:2 C5:2 D5:1 C5:1 D5:1 Eb5:1 F5:2 Eb5:2 D5:2 C5:2 | F5:4 D5:4 Eb5:2 F5:2 G5:1 F5:1 G5:1 Eb5:1 | G5:4 E5:4 F5:2 G5:2 A5:1 G5:1 A5:1 F5:1 | F#5:4 G5:4 Eb5:4 D5:2 C5:2 | Bb4:4 Eb5:4 Bb4:4 A4:4 | F#5:2 G5:1 A5:1 Bb5:2 A5:1 G5:1 C6:2 Bb5:1 A5:1 D6:2 C6:2 | Bb5:4 G5:4 Bb5:2 A5:2 G5:2 F#5:2 | G5:2 A5:1 B5:1 D6:4 C6:4 Bb5:4 | A5:1 F#5:1 G5:1 A5:1 D5:1 F#5:1 A5:1 C6:1 Bb5:1 G5:1 A5:1 Bb5:1 G5:1 D5:1 G5:1 Bb5:1 | C6:1 A5:1 Bb5:1 C6:1 Eb5:1 A5:1 C6:1 Eb6:1 D6:1 Bb5:1 C6:1 D6:1 G5:1 Bb5:1 D6:1 C6:1 | Bb5:1 A5:1 G5:1 F5:1 E5:1 D5:1 C#5:1 E5:1 D5:1 F#5:1 A5:1 D6:1 C6:4 | Bb5:4 B5:4 C6:4 A5:4 | B5:16 | r:16`, 12);
    const FA = line(`D5:4 G4:4 Eb5:4 F#4:4 | G4:2 A4:2 Bb4:1 A4:1 Bb4:1 C5:1 D5:2 C5:2 Bb4:2 A4:2 | G4:2 F4:1 E4:1 F4:2 E4:1 D4:1 G4:2 F4:1 E4:1 A4:2 G4:2 | F4:4 D4:4 F4:2 E4:2 D4:2 C#4:2 | r:4 D4:4 F#4:4 A4:4 | G4:4 D4:4 G4:2 F#4:2 D4:4 | Bb3:4 D4:4 E4:8 | A4:16 | A4:8 G4:2 A4:2 Bb4:1 A4:1 Bb4:1 G4:1 | G4:8 F4:2 G4:2 A4:1 G4:1 A4:1 F4:1 | F4:8 Eb4:2 F4:2 G4:1 F4:1 G4:1 Eb4:1 | G4:8 F4:4 Eb4:4 | D4:2 Eb4:1 C4:1 D4:2 C4:1 Bb3:1 Eb4:2 D4:2 F4:2 Eb4:2 | D4:4 Bb3:4 D4:2 C4:2 Bb3:2 A3:2 | D4:4 F4:4 Eb4:4 C4:4 | E4:4 G4:4 F4:4 D4:4 | A4:4 G4:8 D4:4 | D4:4 G4:8 F#4:4 | A4:4 G4:4 F#4:4 A4:4 | G4:10 F#4:2 G4:2 A4:2 | D5:8 G4:8 | F#4:8 G4:8 | F#4:8 G4:8 | G4:8 F#4:8 | D5:4 F5:4 Eb5:8 | D5:16 | r:16`, 12);
    const FT = line(`r:16 | r:16 | r:16 | r:16 | D4:4 G3:4 Eb4:4 F#3:4 | G3:2 A3:2 Bb3:1 A3:1 Bb3:1 C4:1 D4:2 C4:2 Bb3:2 A3:2 | G3:2 F3:1 E3:1 F3:2 E3:1 D3:1 G3:2 F3:1 E3:1 A3:2 G3:2 | F3:4 D3:4 F3:2 E3:2 D3:2 C#3:2 | D3:2 F#3:2 A3:2 C4:2 Bb3:8 | Bb3:8 A3:8 | Bb3:8 G3:8 | Bb3:8 A3:8 | Bb3:4 F3:4 Bb3:4 C4:4 | Bb3:4 F3:4 Bb3:2 A3:2 F3:4 | G3:16 | A3:16 | D4:8 C4:4 A3:4 | Bb3:4 C4:4 D4:8 | D4:8 A3:8 | D4:16 | B3:8 C4:4 E4:4 | D4:16 | C4:8 Bb3:8 | Bb3:8 A3:8 | G4:12 F#4:4 | G4:16 | r:16`, 12);
    const FB = line(`r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | G2:4 D2:4 Bb2:4 C#2:4 | D2:2 E2:2 F2:1 E2:1 F2:1 G2:1 A2:2 G2:2 F2:2 E2:2 | D2:8 G2:8 | E2:4 C2:4 F2:8 | D2:4 Bb2:4 Eb2:8 | C2:8 F2:8 | D2:4 Bb2:4 C2:4 F2:4 | Bb2:4 G2:4 F2:8 | B2:8 C3:8 | C#3:8 D3:8 | C3:4 Bb2:4 A2:4 F#2:4 | G2:4 Eb2:4 D2:8 | D3:4 G2:4 Eb3:4 F#2:4 | G2:2 A2:2 Bb2:1 A2:1 Bb2:1 C3:1 D3:2 C3:2 Bb2:2 A2:2 | G2:4 F2:4 Eb2:4 C#2:4 | D2:16 | D2:16 | D2:16 | G2:16 | G2:16 | r:16`, 12);
    const hymn = line(`D5:8 G5:8 | Eb5:12 D5:4 | C5:8 A4:8 | Bb4:12 C5:4 | D5:8 G5:8 | G5:4 F5:4 Eb5:8 | D5:8 F#5:8 | A5:12 F#5:4 | G5:8 D5:8 | Eb5:8 C5:8 | Bb4:8 A4:8 | G4:16`);
    const flutes = bars(work(([p, l, b, n]) => { const q = [n[0], n[1], n[2], n[0] + 12, n[2], n[1], n[2], n[1]]; return Array.from({ length: l }, (_, k) => [k, q[k % 8], 1, k % 8 ? 0.85 : 1]); }), 0, 11);
    add('plein', 'lead', FS); add('plein', 'lead', FA, { pan: -0.25 }); add('plein', 'lead', FT, { pan: 0.2 }); add('pedale', 'bass', FB);
    add('cornet', 'lead', hymn); add('bourdon', 'second', [...flutes, [176, 55, 16, 1], [176, 58, 16, 1], [176, 62, 16, 1]]); add('pedale', 'bass', bars(work(([p, l, b]) => [[0, b, l]]), 0, 12));
  });

  // ---------- THE QUARRY: rock. Two guitars on one riff, a third that sings, then twin leads in the chorus and a solo. E minor, 144 to the minute ----------
  piece('quarry', { style: 'rock, E minor', key: 52, mode: 'aeolian', r: 4 / 3, ch: `E2/E3,G3,B3 | E2/E3,G3,B3 | E2/E3,G3,B3 | E2/E3,G3,B3 | E2/E3,G3,B3 | E2/E3,G3,B3 | E2/E3,G3,B3 | E2/E3,G3,B3 | A2/E3,A3,C4 | G2/D3,G3,B3 | D2/D3,F#3,A3 | E2/E3,G3,B3
    | G2/D3,G3,B3 | D2/D3,F#3,A3 | A2/E3,A3,C4 | E2/E3,G3,B3 | C2/E3,G3,C4 | G2/D3,G3,B3 | D2/D3,F#3,A3 | D2/D3,F#3,A3
    | C2/E3,G3,C4 | D2/D3,F#3,A3 | E2/E3,G3,B3 | E2/E3,G3,B3 | C2/E3,G3,C4 | D2/D3,F#3,A3 | E2/E3,G3,B3 | B2/D#3,F#3,B3 | E2/E3,G3,B3 | E2/E3,G3,B3 | E2/E3,G3,B3 | B2/D#3,F#3,B3` }, () => {
    const two = `E2:2 E2:1 E2:1 G2:2 A2:3 r:1 E2:2 Bb2:2 A2:2 | G2:3 r:1 E2:4 r:2 D2:2 D2:1 E2:3`, bar = (n, o = '') => `${n}:2 ${n}:1 ${n}:1 ${n}:2 ${n}:4 ${o || n}:2 ${n}:4`;
    const G = [...line([two, two, two, two, bar('A2', 'C3'), bar('G2', 'A2'), bar('D3', 'C3')].join(' | ') + ` | E2:2 E2:1 E2:1 G2:2 A2:2 B2:4 D3:4`), ...line(`G2:6 G2:6 G2:4 | D2:6 D2:6 E2:4 | A2:6 A2:6 G2:4 | E2:6 E2:4 G2:2 B2:4 | C3:6 C3:6 B2:4 | G2:6 G2:6 A2:4 | D3:6 D3:6 C3:4 | D3:4 D3:4 D3:2 D3:2 D3:4`, 12),
      ...line(`C3:8 C3:2 C3:2 C3:4 | D3:8 D3:2 D3:2 D3:4 | ${two} | C3:8 C3:2 C3:2 C3:4 | D3:8 D3:2 D3:2 D3:4 | E2:8 E2:2 E2:2 G2:4 | B2:8 B2:4 B2:4`, 20), ...line(`E2:2 r:14 | E2:2 r:4 G2:2 A2:2 r:6 | E2:2 r:14 | B2:2 r:2 B2:2 r:2 B2:2 B2:2 B2:4`, 28)];
    const M = [...line(`r:2 B4:2 D5:2 E5:4 D5:2 B4:4 | A4:2 B4:8 r:6 | r:2 B4:2 D5:2 E5:4 G5:2 E5:4 | D5:2 E5:8 r:6 | r:2 E5:2 G5:2 A5:4 G5:2 E5:4 | D5:4 B4:6 A4:2 G4:4 | A4:2 B4:2 D5:4 B4:2 A4:2 F#4:4 | E4:14 r:2`, 4),
      ...line(`B4:6 D5:6 G5:4 | F#5:8 D5:6 r:2 | E5:6 C5:6 A4:4 | B4:14 r:2 | C5:6 E5:6 G5:4 | B5:8 G5:6 r:2 | A5:6 F#5:6 D5:4 | A5:4 F#5:4 A5:4 B5:4`, 12),
      ...line(`E5:2 G5:2 E5:1 D5:1 C5:2 G4:2 C5:2 E5:4 | F#5:2 A5:2 F#5:1 E5:1 D5:2 A4:2 D5:2 F#5:4 | G5:1 E5:1 B4:2 G5:1 E5:1 B4:2 A5:1 E5:1 B4:2 B5:4 | D6:4 B5:2 A5:2 G5:2 E5:6 | E5:1 G5:1 C6:2 B5:2 G5:2 E5:1 G5:1 C6:2 D6:4 | D6:2 C6:2 A5:2 F#5:2 D5:1 F#5:1 A5:2 D6:4 | E6:6 D6:2 B5:4 A5:2 G5:2 | B5:4 A5:2 G5:2 F#5:2 D#5:2 B4:4`, 20)];
    add('solo', 'lead', M); add('solo', 'second', under(bars(M, 12, 20), -1), { pan: -0.35 }); add('crunch', 'second', G, { pan: -0.75 }); add('crunch', 'second', bars(G, 2, 32), { pan: 0.75 });
    add('ebass', 'bass', [...oct(bars(G, 2, 28), 0), ...line(`E2:2 E2:2 E2:2 G2:2 A2:2 G2:2 E2:4 | E2:2 E2:2 E2:2 G2:2 A2:2 B2:2 D3:4 | E2:2 E2:2 E2:2 G2:2 A2:2 G2:2 E2:4 | B2:2 B2:2 B2:2 B2:2 B2:2 B2:2 B2:4`, 28)].map(e => [e[0], e[1], Math.min(e[2], 5), e[3]]));
    add('organ', 'chord', bars(work(([p, l, b, n]) => [[0, n.map(m => m + 12), l * 0.97]]), 12, 20));
    add('kick', 'drum', [...beat('X..x..x.X.x...x.|X.....x.X.x..x..', 2, 12), ...beat('X.....x.X.....x.|X.....x.X.x.....', 12, 28), ...beat('X...x...X...x...', 28, 31), ...beat('X.x.X.x.X.X.X.X.', 31, 32)]); add('snare', 'drum', [...beat('....X.......X...|....X.......X..-', 2, 28), ...beat('............X...', 29, 31), ...beat('....x...x.x.xxXX', 31, 32), ...beat('........X.x.xxXX', 19, 20)]);
    add('hat', 'drum', [...beat('x.o.x.o.x.o.x.o.', 2, 12), ...beat('x.o.x.o.x.o.x.o.', 28, 32)]); add('ride', 'drum', beat('X.o.x.o.X.o.x.o.', 12, 28)); add('crash', 'drum', [32, 64, 128, 192, 256, 320, 384].map((p, i) => [p, 60, 1, i ? 1 : 0.8])); add('tom', 'drum', [[184, 74], [186, 74], [188, 68], [190, 62], [440, 74], [442, 70], [444, 66], [446, 62]].map(([p, m]) => [p, m, 1, 1])); add('cowbell', 'drum', beat('x...x...x...x...', 4, 12));
  });

  // ---------- THE CRYSTAL CAVE: the fairies' dance, two jigs. E dorian, then G, and the first again with everybody. Each half twice ----------
  piece('crystal', { style: 'Celtic jigs, E dorian and G', key: 52, mode: 'dorian', bar: 12, r: 0.75, ch: (() => { const e = 'E2/E3,G3,B3', d = 'D2/D3,F#3,A3', g = 'G2/D3,G3,B3', c = 'C2/E3,G3,C4', A = `${e} ${d} | ${g} ${e} | ${e} ${d} | ${d} ${e}`, B = `${e} ${d} | ${c} ${g} | ${e} ${d} | ${g} ${e}`, C = `${g} ${g} | ${c} ${d} | ${g} ${g} | ${c} ${g} ${d} ${g}`, D = `${g} ${d} | ${c} ${g} | ${g} ${d} | ${c} ${g} ${d} ${g}`; return [A, A, B, B, C, C, D, D, A, A, B, B].join(' | '); })() }, () => {
    const a1 = 'B4:1 E5:1 F#5:1 G5:2 E5:1 F#5:1 E5:1 D5:1 B4:2 A4:1', A = `${a1} | G4:1 A4:1 B4:1 D5:1 B4:1 A4:1 G4:1 E4:1 F#4:1 G4:2 A4:1 | ${a1} | F#4:1 G4:1 A4:1 D5:1 A4:1 F#4:1 E4:3 E4:2 r:1`;
    const b1 = 'E5:1 G5:1 B5:1 B5:1 A5:1 G5:1 F#5:1 D5:1 F#5:1 A5:1 F#5:1 D5:1', B = `${b1} | E5:1 G5:1 F#5:1 E5:1 D5:1 C5:1 D5:1 B4:1 A4:1 B4:3 | ${b1} | G5:1 F#5:1 E5:1 D5:1 B4:1 A4:1 G4:1 A4:1 F#4:1 E4:3`;
    const c1 = 'D5:1 G5:1 G5:1 G5:1 F#5:1 G5:1 B5:1 G5:1 E5:1 D5:2 B4:1', C = `${c1} | C5:1 E5:1 G5:1 E5:1 D5:1 C5:1 A4:1 D5:1 B4:1 A4:3 | ${c1} | C5:1 D5:1 E5:1 D5:1 B4:1 G4:1 A4:1 F#4:1 A4:1 G4:3`;
    const d1 = 'B5:2 G5:1 D5:1 G5:1 B5:1 A5:1 F#5:1 D5:1 D5:1 F#5:1 A5:1', D = `${d1} | G5:1 E5:1 C5:1 E5:1 G5:1 E5:1 D5:1 B4:1 G4:1 B4:2 D5:1 | ${d1} | G5:1 E5:1 C5:1 D5:1 B4:1 G4:1 A4:1 B4:1 A4:1 G4:3`;
    const M = line([A, A, B, B, C, C, D, D, A, A, B, B].join(' | ')).map(e => [e[0], e[1], e[2], e[0] % 3 ? (e[0] % 3 === 1 ? 0.72 : 0.85) : 1.1]);
    add('tinw', 'lead', [...bars(M, 0, 16), ...bars(M, 24, 48)]); add('jigf', 'lead', bars(M, 16, 32)); add('jigf', 'second', [...bars(M, 8, 16), ...bars(M, 32, 48)]); add('harp', 'second', [...bars(M, 4, 8), ...bars(M, 20, 24), ...under(bars(M, 24, 32), -1), ...bars(M, 36, 48)]);
    add('harp', 'chord', work(([p, l, b, n]) => l > 3 ? [[0, b + 12, 3], [1, n[1], 2, 0.5], [2, n[2], 2, 0.6], [3, n[0] + 12, 3, 0.8], [4, n[2], 2, 0.5], [5, n[1], 2, 0.5]] : [[0, b + 12, 3], [1, n[1], 2, 0.5], [2, n[2], 2, 0.6]]), { pan: -0.4 });
    add('strum', 'chord', bars(work(([p, l, b, n]) => l > 3 ? [[0, n, 2], [2, n, 1, 0.5], [3, n, 2, 0.8], [5, n, 1, 0.5]] : [[0, n, 2], [2, n, 1, 0.5]]), 16, 48)); add('hurdy', 'chord', [...bars(work(([p, l, b, n]) => p % 12 ? [] : [[0, [52, 59], 12]]), 8, 16), ...bars(work(([p, l, b, n]) => p % 12 ? [] : [[0, [52, 59], 12]]), 32, 48)]);
    add('upright', 'bass', bars(work(([p, l, b]) => [[0, up(b, 38), 2.6], [3, up(b + 7, 38), 2.4, 0.7]]), 16, 48)); add('frame', 'drum', [...beat('X.ox.oX.ox.o', 8, 32), ...beat('X-ox-oX-oxxo', 32, 48)]); add('glock', 'fx', bars(M, 0, 48).filter(e => e[0] % 12 === 9 || e[0] % 24 === 3).map(e => [e[0], e[1] + 12, 1, 1])); add('tamb', 'drum', beat('o..x..o..x..', 32, 48));
  });

  // ---------- THE BIODOME: Ethio-jazz, as the bands of Addis Ababa had it about 1970. Five notes (D E F A Bb), twelve to the bar ----------
  // The vibraphone has the tune, horns in fourths behind it; a tenor saxophone answers at length; then vibraphone and flute together.
  piece('biodome', { style: 'Ethio-jazz, D minor', key: 62, mode: 'aeolian', bar: 12, r: 0.75, ch: (() => { const D = 'D2/A3,D4,A4', B = 'Bb2/F3,A3,D4', A = 'A2/E3,A3,D4', V = [D, D, B, A], T = [D, D, B, A, D, D, B, D], S = [D, D, B, B, D, D, A, A]; return [...V, ...T, ...S, ...T, ...V].join(' | '); })() }, () => {
    const T = `A4:3 Bb4:1 A4:2 F4:3 E4:1 D4:2 | E4:1 F4:2 A4:3 r:6 | D5:3 E5:1 D5:2 Bb4:3 A4:1 F4:2 | A4:6 r:3 A4:1 Bb4:1 D5:1 | E5:3 F5:1 E5:2 D5:3 Bb4:1 A4:2 | D5:1 E5:2 F5:3 r:3 E5:1 D5:2 | Bb4:3 A4:1 Bb4:2 D5:3 Bb4:1 A4:2 | F4:1 E4:2 D4:6 r:3`;
    const M = line([T, T].join(' | '), 0).map(e => [e[0] + (e[0] < 96 ? 48 : 144), ...e.slice(1)]), S = line(`r:3 A5:2 F5:1 E5:3 D5:3 | E5:1 F5:1 E5:1 D5:3 A4:6 | r:3 D5:1 F5:1 A5:1 Bb5:3 A5:3 | F5:1 A5:1 F5:1 D5:3 Bb4:6 | r:3 A5:1 Bb5:1 A5:1 F5:2 E5:1 F5:3 | D5:1 E5:1 F5:1 A5:2 F5:1 E5:3 D5:3 | E5:3 r:3 A4:1 D5:1 E5:1 A5:3 | Bb5:1 A5:1 E5:1 A5:3 E5:6`, 12);
    add('vibes', 'lead', M); add('sax', 'lead', S); add('sax', 'second', line(`r:12 | r:6 A4:1 D5:1 E5:1 F5:3 | E5:3 D5:6 r:3 | r:12`, 28)); add('flute', 'second', bars(oct(M, 12), 20, 28)); add('vibes', 'second', line(`r:3 D5:1 A4:1 F4:1 D4:3 r:3 | r:3 F5:1 D5:1 A4:1 E4:3 r:3 | r:3 F5:1 D5:1 Bb4:1 A4:3 r:3 | r:3 E5:1 D5:1 A4:1 E4:3 r:3`, 0));
    add('horns', 'chord', [...bars(work(([p, l, b, n]) => p % 24 ? [] : [[8, [n[1], n[2]], 1], [9, [n[1], n[2]], 3, 0.8]]), 12, 20), ...line(`r:6 A3:3 Bb3:1 A3:2 | r:12 | r:6 D4:3 Bb3:1 A3:2 | r:12 | r:6 A3:3 Bb3:1 A3:2 | r:12 | r:6 Bb3:3 A3:3 | D4:6 r:6`, 20).map(e => [e[0], [e[1]], e[2], e[3]])]);
    add('organ', 'chord', work(([p, l, b, n]) => [[2, n, 0.9], [5, n, 0.9, 0.7], [8, n, 0.9], [11, n, 0.9, 0.7]]));
    add('upright', 'bass', work(([p, l, b, n]) => b % 12 === 2 ? [[0, 38, 2], [2, 38, 1, 0.8], [3, 41, 3], [6, 45, 2], [8, 41, 1, 0.8], [9, 40, 3]] : b % 12 === 10 ? [[0, 46, 2], [2, 46, 1, 0.8], [3, 41, 3], [6, 38, 2], [8, 41, 1, 0.8], [9, 46, 3]] : [[0, 45, 2], [2, 45, 1, 0.8], [3, 40, 3], [6, 45, 2], [8, 46, 1, 0.8], [9, 45, 3]]));
    add('conga', 'drum', oct(beat('x.ox.xo.xx.o'), 200)); add('ride', 'drum', beat('X.ox.oX.ox.o', 4)); add('kick', 'drum', beat('X....o..x...', 4)); add('rim', 'drum', beat('...x.....x..')); add('shaker', 'drum', beat('o-xo-xo-xo-x', 0, 12));
  });

  // THE BIODOME'S FIVE CLIMATES, each a style of its own; the rock in the middle and the way in keep the piece above
  // The rainforest: a cha-cha-cha for flute and violins, as the charanga orchestras of Havana play it. G dorian
  piece('dome_rain', { style: 'cha-cha-cha, G minor', key: 55, mode: 'dorian', r: 1.125, ch: (() => { const g = 'G2/Bb3,D4,F4', c = 'C3/Bb3,E4,G4', d = 'D3/A3,C4,F#4'; return [g, c, 'F2/A3,C4,E4', 'Bb2/Bb3,D4,F4', 'A2/G3,C4,Eb4', d, g, g, g, c, g, c, g, c, g, c, g, c, g, c, g, c, g, d].join(' | '); })() }, () => {
    const M = line(`r:2 D5:2 G5:3 A5:1 Bb5:4 A5:2 G5:2 | E5:6 G5:2 E5:4 r:4 | r:2 C5:2 E5:3 G5:1 A5:4 G5:2 E5:2 | D5:6 F5:2 D5:4 r:4 | r:2 C5:2 Eb5:3 F5:1 G5:4 Eb5:2 C5:2 | F#5:6 A5:2 D5:4 r:4 | Bb5:2 A5:2 G5:4 D5:4 F5:4 | G5:8 r:8`);
    const C = 'G4:2 r:2 Bb4:2 D5:4 r:2 D5:2 C5:2 | Bb4:4 G4:2 E4:6 r:4 | G4:2 r:2 Bb4:2 D5:4 r:2 F5:2 E5:2 | D5:4 C5:2 G4:6 r:4', V = line([C, C].join(' | '), 8), A = line(`r:12 G5:1 A5:1 Bb5:2 | G5:4 r:12 | r:12 Bb5:1 G5:1 E5:2 | D5:4 r:12 | r:12 C6:1 Bb5:1 G5:2 | D6:4 r:12 | r:12 E5:1 G5:1 C6:2`, 9);
    const F = line(`r:4 D6:2 Bb5:2 G5:2 Bb5:2 D6:4 | C6:1 Bb5:1 G5:2 E5:4 G5:4 r:4 | r:2 G5:1 A5:1 Bb5:2 D6:4 F6:2 D6:4 | E6:4 C6:2 Bb5:2 G5:4 r:4 | D6:2 r:2 D6:2 r:2 Bb5:2 D6:2 G5:4 | G5:2 r:2 Bb5:2 r:2 E5:2 G5:2 C5:4 | r:2 Bb5:1 A5:1 G5:2 F5:2 D5:2 F5:2 G5:4 | F#5:4 A5:4 C6:4 D5:4`, 16);
    add('flute', 'lead', [...M, ...F]); add('fiddle', 'lead', V); add('fiddle', 'second', under(V, -1)); add('flute', 'second', A); add('fiddle', 'second', bars(work(([p, l, b, n]) => [[0, n[2] + 12, 2], [6, n[1] + 12, 2, 0.8], [10, n[2] + 12, 4, 0.7]]), 18, 23)); add('fiddle', 'second', under(bars(M, 0, 8), -1, 2), { when: q => q % 2 });
    add('pno', 'chord', work(([p, l, b, n]) => [[0, [n[0], n[0] + 12], 1.5], [2, [n[1], n[2]], 1, 0.7], [3, [n[0], n[0] + 12], 1.5], [5, [n[1], n[2]], 1, 0.7], [6, [n[0], n[0] + 12], 1.5], [8, [n[1], n[2]], 1, 0.7], [10, [n[0], n[0] + 12], 1], [11, [n[1], n[2]], 1.5, 0.8], [13, [n[0], n[0] + 12], 1, 0.9], [14, [n[1], n[2]], 1.5, 0.8]]));
    add('upright', 'bass', work(([p, l, b, n]) => [[0, b, 3], [6, up(n[1], b), 4, 0.9], [12, b, 3.4, 0.9]])); add('conga', 'drum', oct(beat('x.o.x.o.x.o.xx..'), 180)); add('guiro', 'drum', beat('X...o.o.X...o.o.')); add('cowbell', 'drum', beat('x...x...x...x...', 8)); add('woodblock', 'drum', oct(beat('x..x..x.....x...|....x...x.......'.replace('....x...x.......', '....x..x........')), 26));
  });
  // The northern woods: a jazz waltz, a clarinet then the piano over brushes. F major, three beats of three
  piece('dome_wood', { style: 'jazz waltz, F major', key: 53, mode: 'major', bar: 9, r: 1.125, ch: (() => { const A = `F2/A3,C4,E4 | E2/G3,Bb3,D4 | A2/G3,C#4,E4 | D2/F3,A3,C4 | G2/F3,Bb3,D4 | C3/E3,Bb3,D4 | F2/A3,C4,E4 | F2/A3,C4,E4 | Bb2/F3,A3,D4 | Bb2/F3,Ab3,Db4 | F2/E3,A3,C4 | D2/F#3,A3,C4 | G2/F3,Bb3,D4 | C3/E3,Bb3,D4 | F2/A3,C4,E4 | C3/E3,Bb3,D4`; return `${A} | ${A}`; })() }, () => {
    const M = line(`C5:3 A4:2 C5:1 E5:3 | D5:6 Bb4:3 | C#5:3 A4:2 C#5:1 G5:3 | F5:6 r:3 | D5:3 Bb4:2 D5:1 F5:3 | E5:6 D5:3 | C5:9 | r:3 A4:2 C5:1 E5:3 | D5:3 F5:2 D5:1 A5:3 | Ab5:6 F5:3 | E5:3 C5:2 E5:1 G5:3 | F#5:6 D5:3 | F5:3 D5:2 Bb4:1 D5:3 | E5:3 G5:2 E5:1 Bb4:3 | A4:9 | r:9`);
    const P = line(`r:3 E5:1 F5:1 G5:1 A5:2 G5:1 | Bb5:3 G5:2 D5:1 E5:3 | r:3 E5:1 C#5:1 A4:1 C#5:2 E5:1 | F5:2 A5:1 C6:3 A5:3 | Bb5:2 A5:1 F5:2 D5:1 Bb4:3 | r:3 D5:1 E5:1 G5:1 Bb5:2 G5:1 | A5:6 G5:2 E5:1 | C5:6 r:3 | r:2 D5:1 F5:2 A5:1 D6:3 | Db6:2 Ab5:1 F5:3 Ab5:3 | G5:2 E5:1 C5:2 E5:1 A5:3 | F#5:2 A5:1 C6:3 D6:3 | Bb5:2 F5:1 D5:3 F5:3 | E5:2 D5:1 Bb4:3 E5:3 | C5:6 A4:3 | r:9`, 16);
    add('clar', 'lead', M); add('pno', 'lead', P); add('cello', 'second', bars(under(M, -1, 2), 8, 16)); add('vibes', 'second', work(([p, l, b, n], k) => k % 4 === 3 || k % 16 === 14 ? [[3, n[0] + 12, 3], [5, n[1] + 12, 3, 0.8], [6, n[2] + 12, 3, 0.8]] : []));
    add('nylon', 'chord', work(([p, l, b, n], k) => k % 2 ? [[2, n, 1], [6, n, 2, 0.7]] : [[3, n, 2, 0.8], [8, n, 1, 0.7]])); add('upright', 'bass', work(([p, l, b, n], k) => { const x = n.filter(m => m % 12 !== b % 12); return k % 4 === 3 ? [[0, b, 5], [6, up(x[0], b - 4), 2.6, 0.85]] : [[0, b, 2.8], [3, up(x[0], b), 2.6, 0.8], [6, up(x[1], b - 2), 2.6, 0.85]]; }));
    add('ride', 'drum', beat('X..x.ox.o')); add('brush', 'drum', beat('o..x..o.-')); add('hat', 'drum', beat('...o.....')); add('kick', 'drum', beat('o........|o.......-'));
  });
  // The sea: Balearic, a slow house beat under a nylon guitar, chords that drift, an arpeggio like light on the bottom. D minor and F
  piece('dome_sea', { style: 'Balearic house, D minor', key: 62, mode: 'aeolian', r: 1.0625, ch: (() => { const a = 'Bb2/A3,D4,F4', c = 'C3/G3,D4,E4', e = 'A2/G3,C4,E4', d = 'D3/A3,C4,F4', L = [a, a, c, c, e, e, d, d]; return [...L, ...L, ...L, ...L].join(' | '); })() }, () => {
    const T = `r:4 F5:2 E5:2 D5:4 A4:4 | D5:6 C5:2 A4:8 | r:4 E5:2 D5:2 C5:4 G4:4 | E5:6 D5:2 G4:8 | r:4 E5:2 G5:2 E5:4 C5:4 | D5:2 E5:6 C5:4 A4:4 | F5:6 E5:2 D5:4 A4:4 | D5:12 r:4`, M = line([T, T].join(' | '), 8), G = line(`A5:12 F5:4 | D5:16 | G5:12 E5:4 | D5:16 | E5:12 G5:4 | C5:16 | F5:12 A5:4 | A5:14 r:2`, 24);
    add('nylon', 'lead', M); add('glow', 'lead', G); add('flute', 'second', bars(under(M, 1, 4), 16, 24)); add('nylon', 'second', echo(M, 3, 0.6).filter(e => e[0] < 384), { pan: 0.4 });
    add('pad', 'chord', work(([p, l, b, n], k) => k % 2 ? [] : [[0, n, 32]])); add('seq', 'chord', work(([p, l, b, n], k) => k < 4 ? [] : Array.from({ length: 16 }, (_, i) => [i, n[[0, 1, 2, 1, 2, 0, 1, 2][i % 8]] + 12, 0.8, i % 4 ? 0.55 : 0.9]))); add('vibes', 'second', work(([p, l, b, n], k) => k % 4 === 1 ? [[10, n[2] + 12, 3], [13, n[1] + 12, 3, 0.7]] : []));
    add('sub', 'bass', work(([p, l, b, n], k) => k >= 24 && k < 28 ? [[0, up(b, 36), 14, 0.8]] : [[2, up(b, 36), 1.6], [3, up(b, 36), 1, 0.6], [6, up(b, 36), 1.6], [10, up(b, 36) + 12, 1.2, 0.8], [11, up(b, 36), 2, 0.8], [14, up(b + 7, 36), 1.6, 0.8]]));
    add('kick', 'drum', [...beat('x...x...x...x...', 0, 24), ...beat('x...x...x...x...', 28)]); add('clap', 'drum', [...beat('....x.......x...', 4, 24), ...beat('....x.......x...', 28)]); add('hat', 'drum', beat('..x...x...x...x-')); add('shaker', 'drum', beat('o-x-o-x-o-x-o-x-', 8)); add('conga', 'drum', oct(beat('......o..o....x.|...o..o..o..x.x.', 8), 180));
  });
  // The ice: ska, brisk, all on the off-beat, trumpet and saxophone in thirds. C major
  piece('dome_ice', { style: 'ska, C major', key: 60, mode: 'major', r: 4 / 3, ch: (() => { const c = 'C3/G3,C4,E4', f = 'F2/A3,C4,F4', g = 'G2/G3,B3,D4', a = 'A2/A3,C4,E4', A = [c, c, f, f, g, f, c, g]; return [...A, a, f, c, g, a, f, c, g, ...A].join(' | '); })() }, () => {
    const a = `C5:2 r:2 E5:2 G5:2 r:2 G5:2 A5:2 G5:2 | E5:4 C5:2 r:6 G4:2 C5:2 | F5:2 r:2 F5:2 A5:2 r:2 A5:2 G5:2 F5:2 | A5:4 F5:2 r:10 | G5:2 r:2 D5:2 G5:2 r:2 B5:2 A5:2 G5:2 | A5:2 G5:2 F5:2 C5:2 r:2 F5:2 A5:2 F5:2 | E5:4 G5:4 C6:2 G5:2 E5:2 C5:2 | D5:4 r:4 G5:2 r:2 G5:2 r:2`, M = [...line(a), ...line(a, 16)];
    const S = line(`A4:2 C5:2 E5:4 r:2 E5:2 D5:2 C5:2 | A4:4 C5:2 F5:6 r:4 | E5:2 D5:2 C5:4 r:2 G4:2 C5:2 E5:2 | D5:8 B4:4 r:4 | A4:2 C5:2 E5:4 r:2 A5:2 G5:2 E5:2 | F5:4 A5:2 C6:6 r:4 | G5:2 E5:2 C5:4 E5:2 D5:2 C5:2 E5:2 | D5:4 G5:4 B5:2 r:6`, 8);
    add('horn1', 'lead', M); add('sax', 'second', under(M, -1)); add('sax', 'lead', S); add('horns', 'chord', bars(work(([p, l, b, n], k) => k % 2 ? [[12, [n[1], n[2]], 1], [14, [n[1], n[2]], 1]] : []), 8, 16)); add('glock', 'second', bars(M, 16, 24).filter(e => e[2] > 1 && e[0] % 4 === 0));
    add('pno', 'chord', work(([p, l, b, n]) => [2, 6, 10, 14].map(q => [q, n, 0.8, 0.9]))); add('organ', 'chord', work(([p, l, b, n]) => [2, 3, 6, 7, 10, 11, 14, 15].map(q => [q, n, 0.6, q % 2 ? 0.5 : 0.9]))); add('upright', 'bass', work(([p, l, b, n]) => { const x = n.filter(m => m % 12 !== b % 12); return [[0, b, 3.4], [4, up(x[1] ?? x[0], b), 3.2, 0.85], [8, up(x[0], b), 3.4, 0.9], [12, up(x[1] ?? x[0], b), 3.2, 0.85]]; }));
    add('kick', 'drum', beat('....X.......X...')); add('rim', 'drum', beat('....x.......x...|....x.......x.oo')); add('hat', 'drum', beat('o.x.o.x.o.x.o.x.')); add('tamb', 'drum', beat('..x...x...x...x.', 16)); add('snare', 'drum', beat('................|................|................|........o.o.xxxx'));
  });
  // The savanna: desert blues, as the Tuareg guitar bands play it: one chord to ride on, a riff that rolls, a guitar that calls and voices that answer
  piece('dome_sav', { style: 'desert blues, A minor', key: 57, mode: 'aeolian', bar: 12, r: 0.875, ch: (() => { const a = 'A2/A3,E4,A4', g = 'G2/G3,D4,G4', P = [a, a, g, a]; return [...P, ...P, ...P, ...P, ...P, ...P].join(' | '); })() }, () => {
    const s = `r:3 E5:2 G5:1 A5:3 G5:2 E5:1 | D5:2 E5:1 D5:2 C5:1 A4:6 | r:3 D5:2 E5:1 G5:3 E5:2 D5:1 | C5:2 D5:1 C5:2 A4:1 A4:6 | r:3 E5:2 G5:1 A5:3 C6:2 A5:1 | G5:2 A5:1 G5:2 E5:1 D5:3 E5:3 | D5:3 G5:2 E5:1 D5:3 C5:2 D5:1 | A4:9 r:3`, M = [...line(s), ...line(s, 16)], c = `A4:3 A4:2 C5:1 D5:3 C5:3 | A4:6 r:6 | G4:3 G4:2 A4:1 D5:3 B4:3 | A4:6 r:6`, V = line([c, c].join(' | '), 8), fl = `r:6 E5:1 G5:1 A5:1 G5:3 | r:12 | r:6 E5:1 D5:1 C5:1 A4:3`;
    add('solo', 'lead', M); add('chant', 'lead', V); add('chant', 'second', under(V, -1)); add('solo', 'second', [...line(fl, 9), ...line(fl, 13)]); add('solo', 'second', under(bars(M, 16, 24), -1), { pan: -0.4 });
    add('twang', 'second', work(([p, l, b]) => b % 12 === 9 ? [[0, 57, 1.8], [2, 60, 1], [3, 62, 1.8], [5, 64, 1], [6, 67, 1.8, 0.9], [8, 64, 1], [9, 62, 1.8, 0.9], [11, 60, 1, 0.8]] : [[0, 55, 1.8], [2, 59, 1], [3, 62, 1.8], [5, 64, 1], [6, 67, 1.8, 0.9], [8, 64, 1], [9, 62, 1.8, 0.9], [11, 59, 1, 0.8]]));
    add('strum', 'chord', bars(work(([p, l, b, n]) => [[2, n, 1, 0.7], [3, n, 2], [8, n, 1, 0.7], [9, n, 2, 0.9]]), 4, 24)); add('ebass', 'bass', work(([p, l, b]) => [[0, b, 2.4], [3, b, 1.6, 0.8], [5, up(b + 10, b), 0.9, 0.7], [6, b + 12, 2, 0.8], [8, up(b + 7, b), 0.9, 0.7], [9, b, 2.6, 0.85]]));
    add('kick', 'drum', beat('X..o..X..o..')); add('doum', 'drum', beat('x....ox..o..')); add('tek', 'drum', beat('..ox....ox.o')); add('clap', 'drum', beat('...x.....x..', 4)); add('shaker', 'drum', beat('X-oX-oX-oX-o'));
  });

  // ---------- THE MUSEUM'S FOUR PAINTINGS, each with its own (museum.js) ----------
  // By the river: a slow waltz as they wrote them in Paris about 1900, chords with their sevenths and ninths sliding side by side. D major
  piece('river', { style: 'valse lente, D major', key: 62, mode: 'major', bar: 6, r: 7 / 16, ch: (() => { const D = 'D2/F#3,A3,C#4,E4', G = 'G2/F#3,A3,B3,D4', E = 'E2/G3,B3,D4,E4', A = 'A2/G3,C#4,E4,F#4', d = 'D2/F#3,A3,B3,E4', F = 'F#2/E3,A3,C#4,E4', B = 'B2/A3,C#4,D#4,F#4', b = 'Bb2/F3,A3,C4,D4', C = 'C3/E3,Bb3,D4,G4'; return [D, D, G, G, E, A, D, B, D, D, F, B, E, A, d, d, b, b, C, C, 'A2/G3,B3,C4,E4', 'D3/F#3,A3,C4,E4', G, 'G2/F3,Bb3,D4,E4', D, G, F, B, E, A, d, d].join(' | '); })() }, () => {
    const M = line(`A5:3 F#5:1 E5:1 C#5:1 | E5:5 r:1 | B5:3 A5:1 F#5:1 D5:1 | F#5:5 r:1 | G5:2 F#5:1 E5:1 D5:1 B4:1 | C#5:2 E5:2 F#5:2 | A5:4 F#5:2 | D#5:3 F#5:1 A5:2
      | A5:3 F#5:1 E5:1 C#5:1 | E5:4 F#5:1 A5:1 | C#6:3 B5:1 A5:1 E5:1 | D#5:2 F#5:2 B5:2 | D6:3 B5:1 G5:1 E5:1 | C#5:2 E5:1 G5:1 F#5:2 | D5:5 r:1 | r:6
      | r:6 | r:6 | r:6 | r:2 G5:0.5 Bb5:0.5 D6:0.5 C6:0.5 Bb5:1 G5:1 | r:6 | r:6 | r:6 | r:2 Bb5:1 G5:1 E5:1 D5:1
      | A5:3 F#5:1 E5:1 C#5:1 | F#5:3 D5:1 A5:1 B5:1 | C#6:3 A5:1 E5:1 C#5:1 | D#5:3 F#5:1 A5:1 C#6:1 | B5:3 G5:1 F#5:1 E5:1 | C#5:1 E5:1 G5:1 B5:1 A5:2 | D5:6 | r:6`);
    const K = line(`r:6 | r:2 A4:1 C#5:1 B4:1 A4:1 | r:6 | r:2 D5:1 B4:1 A4:1 F#4:1 | B4:4 G4:2 | G4:3 A4:1 C#5:2 | C#5:4 A4:2 | B4:4 D#5:2 | F#4:6 | A4:4 C#5:2 | E5:4 C#5:2 | B4:3 A4:1 F#4:2 | B4:4 G4:2 | A4:4 E4:2 | F#4:3 A4:1 C#5:1 E5:1 | D5:5 r:1
      | D5:4 C5:1 A4:1 | F4:3 A4:1 C5:1 D5:1 | E5:4 D5:1 Bb4:1 | G4:5 r:1 | E5:3 D5:1 C5:1 G4:1 | F#4:2 A4:1 C5:1 E5:2 | D5:3 B4:1 A4:1 F#4:1 | E4:2 G4:1 Bb4:1 D5:2
      | F#4:4 A4:2 | B4:4 F#4:2 | A4:4 C#5:2 | B4:3 A4:1 F#4:2 | G4:4 B4:2 | G4:2 A4:1 C#5:1 E5:2 | F#4:3 A4:1 B4:1 C#5:1 | E5:5 r:1`);
    const run = (b, s) => line(s, b); add('flute', 'lead', M); add('clar', 'second', [...bars(K, 0, 16), ...bars(K, 24, 32)]); add('clar', 'lead', bars(K, 16, 24)); add('fiddle', 'second', oct(bars(M, 24, 31), -12));
    add('harp', 'chord', [...work(([p, l, b, n], k) => k % 16 === 15 ? [[0, b + 12, 2]] : [[0, b + 12, 3], [1, n[0], 2, 0.6], [2, n[1], 2, 0.8], [3, n[2], 2, 0.6], [4, n[3], 2, 0.8], [5, n[1], 1, 0.5]]), ...[15, 31].flatMap(b => run(b, 'r:1 A3:0.5 B3:0.5 D4:0.5 E4:0.5 F#4:0.5 A4:0.5 B4:0.5 D5:0.5 E5:0.5 A5:0.5').map(e => [e[0], e[1], 2, 0.8]))]);
    add('rebow', 'chord', work(([p, l, b, n]) => [[0, n, l * 1.02]])); add('upright', 'bass', work(([p, l, b], k) => [[0, up(b, 36), 3.6], ...(k % 4 === 3 ? [[4, up(b + 7, 36), 1.6, 0.6]] : [])])); add('glock', 'fx', bars(M, 24, 31).filter(e => e[0] % 6 === 0).map(e => [e[0], e[1] + 12, 1, 1])); add('ride', 'drum', beat('..o.-.|......', 16, 32));
  });

  // Mountains in mist: a bamboo flute and a zither, five notes, and time between them. D E G A C
  piece('ink', { style: 'bamboo flute and zither, five notes', key: 62, mode: 'dorian', bar: 16, r: 0.625, ch: `D2/A3,D4,G4 | D2/A3,D4,G4 | D2/A3,D4,G4 | C2/G3,C4,E4 | A2/E3,A3,C4 | G2/D3,G3,A3 | A2/E3,A3,E4 | D2/A3,D4,G4 | C2/G3,C4,E4 | A2/E3,G3,A3 | A2/E3,A3,C4 | G2/D3,G3,D4 | A2/E3,A3,C4 | G2/D3,G3,D4 | A2/E3,A3,E4 | A2/E3,A3,E4` }, () => {
    add('xiao', 'lead', line(`A4:6 C5:2 D5:8 | E5:3 D5:1 C5:2 A4:2 G4:8 | A4:12 r:4 | r:4 D5:3 E5:1 G5:8 | A5:6 G5:1 E5:1 D5:4 E5:4 | D5:12 r:4 | C5:3 D5:1 E5:4 D5:2 C5:2 A4:4 | G4:4 A4:2 C5:2 A4:8
      | r:4 A5:6 C6:2 A5:4 | G5:3 A5:1 G5:2 E5:2 D5:8 | E5:2 G5:2 E5:2 D5:2 C5:4 A4:4 | G4:3 A4:1 C5:4 D5:8 | A4:14 r:2`, 2));
    add('zither', 'second', line(`D3:2 A3:2 D4:2 G4:2 A4:4 D4:4 | A3:4 C5:1 A4:1 G4:2 D4:4 G3:4 | D3:4 A3:4 D4:8 | C3:4 G3:4 r:2 D4:2 E4:4 | A2:4 E4:2 G4:2 A4:2 C5:2 D5:2 E5:2 | G2:4 D4:4 G4:8 | A2:4 E4:4 A4:8 | D3:2 A3:2 D4:2 E4:2 G4:2 A4:2 C5:2 D5:2
      | C3:4 G3:4 C4:8 | E3:4 G3:4 A4:2 G4:2 E4:4 | A2:4 E3:4 A3:4 C4:4 | G2:4 D3:4 G3:2 A3:2 D4:4 | A2:4 E3:4 C4:4 E4:4 | G2:4 D3:4 D4:8 | A2:2 E3:2 A3:2 C4:2 E4:2 G4:2 A4:4 | A5:1 G5:1 E5:1 D5:1 C5:1 A4:1 G4:1 E4:1 D4:2 C4:2 A3:4`));
    add('gong', 'fx', [[0, 38, 16, 1], [7 * 16, 38, 16, 0.7], [11 * 16, 43, 16, 0.6]]); add('woodblock', 'fx', [[5 * 16 + 12, 72, 1, 0.8], [5 * 16 + 14, 72, 1, 0.5], [13 * 16 + 8, 72, 1, 0.8], [13 * 16 + 11, 72, 1, 0.6], [13 * 16 + 13, 72, 1, 0.5], [13 * 16 + 14, 72, 1, 0.4]]);
  });

  // Shapes afloat: machines in seven, all corners: wide leaps, a chord that is never quite one key or another
  piece('shapes', { style: 'machines in seven, played by hand', key: 60, mode: 'mixolydian', bar: 14, r: 1.25, ch: (() => { const C = 'C2/E3,Bb3,D4,F#4', E = 'Eb2/G3,Db4,F4,Bb4', F = 'F#2/E3,Bb3,C4,F#4', A = 'A2/G3,C#4,E4,B4', G = 'G2/F3,B3,Eb4,G4', V = [C, C, C, C, E, E, C, C, F, F, C, C, A, A, G, G]; return [...V, ...V].join(' | '); })() }, () => {
    const M = line(`G5:2 C5:1 r:1 F#5:2 Bb4:2 r:2 E5:1 F#5:1 G5:2 | r:2 Bb5:2 E5:2 r:2 D5:3 r:1 C5:2 | G5:2 C5:1 r:1 F#5:2 C6:2 r:2 Bb5:1 G5:1 E5:2 | r:2 D5:2 F#5:2 A5:2 G5:4 r:2 | G5:2 Eb5:1 r:1 F5:2 Db5:2 r:2 Bb5:1 G5:1 F5:2 | r:2 Db6:2 G5:2 r:2 F5:3 r:1 Eb5:2 | E5:2 G5:1 r:1 Bb5:2 D6:2 r:2 C6:1 Bb5:1 F#5:2 | G5:4 r:2 E5:2 C5:4 r:2
      | Bb5:2 E5:1 r:1 C6:2 F#5:2 r:2 E5:1 F#5:1 Bb5:2 | r:2 E6:2 Bb5:2 r:2 C6:3 r:1 F#5:2 | G5:2 C5:1 r:1 F#5:2 Bb4:2 r:2 E5:1 F#5:1 G5:2 | D5:4 r:2 E5:2 F#5:4 r:2 | C#5:2 E5:1 r:1 G5:2 B5:2 r:2 A5:1 G5:1 E5:2 | r:2 C#6:2 G5:2 r:2 F#5:3 r:1 E5:2 | D5:2 B4:1 r:1 F5:2 Eb5:2 r:2 F5:1 G5:1 B5:2 | D6:4 B5:2 G5:2 F5:4 r:2`);
    const T = line(`E5:10 F#5:4 | G5:14 | D5:10 E5:4 | C5:14 | G5:10 F5:4 | Db5:14 | E5:8 D5:6 | Bb4:14 | C5:10 E5:4 | F#5:14 | G5:8 E5:6 | D5:14 | E5:10 G5:4 | C#5:14 | D5:8 F5:6 | B4:12 r:2`, 16), S = cur.bar;
    add('vibes', 'lead', M); add('clar', 'lead', T); add('marimba', 'second', [...M.filter(e => e[0] % S >= 10).map(e => [e[0] + 16 * S, e[1] - 12, e[2], e[3]]), ...M.filter(e => e[0] % S < 4).map(e => [e[0] + 16 * S, e[1] - 12, e[2], 0.8])]);
    add('rag', 'chord', work(([p, l, b, n], k) => k < 4 ? [] : Array.from({ length: 14 }, (_, i) => [i, n[(i * 3 + (i >> 2)) % 4] + 12, 0.8, i % 4 && i !== 10 ? 0.6 : 1]))); add('bell', 'fx', work(([p, l, b, n], k) => k % 4 === 3 ? [[8, n[3] + 12, 4, 1], [11, n[1] + 12, 3, 0.6]] : []));
    add('upright', 'bass', work(([p, l, b], k) => { const r = up(b, 34); return k % 4 === 3 ? [[0, r, 1.6], [3, r, 0.8, 0.8], [4, r + 7, 1.6], [8, r + 10, 1.6], [10, r + 12, 1.6], [12, r + 6, 1.6, 0.9]] : [[0, r, 1.6], [3, r, 0.8, 0.8], [4, r + 7, 1.6], [8, r + 10, 1.6, 0.9], [10, r + 6, 1.6], [12, r + 7, 1.6, 0.9]]; }));
    add('kick', 'drum', beat('X...x.....X...|X..x......X..o')); add('rim', 'drum', beat('....X.......X.|....X..-....X.-')); add('brush', 'drum', beat('x.o.x.oxo.x.o.|x.o.x.o.oxx.oo', 2)); add('woodblock', 'fx', oct(beat('........x.....|..............|......o.......|..........x..o', 8), 79));
  });

  // The still life: a chaconne, thirty-two bars over a bass that walks down four steps and begins again. C minor. The harpsichord states it, breaks it
  // into quavers, then semiquavers; in the major the bass viol sings and the harpsichord only accompanies; then two voices high up, and the opening, full
  piece('stilllife', { style: 'chaconne, C minor', key: 60, mode: 'aeolian', bar: 12, r: 0.6875, ch: (() => { const V = 'C3/G3,C4,Eb4 | Bb2/G3,Bb3,D4 | Ab2/F3,Ab3,C4 | G2/F3,B3,D4'; return `${V} | ${V} | ${V} | ${V} | Eb3/G3,Bb3,Eb4 | D3/F3,Bb3,D4 | C3/G3,C4,Eb4 | G2/F3,B3,D4 | Ab2/Eb3,Ab3,C4 | F2/F3,Ab3,D4 | G2/G3,B3,D4 | G2/F3,B3,D4 | ${V} | ${V}`; })() }, () => {
    const M = line(`r:4 G4:6 C5:2 | D5:6 C5:2 Bb4:4 | C5:4 Ab4:6 F4:2 | D4:4 G4:4 B4:4 | Eb5:4 Eb5:6 D5:1 C5:1 | D5:4 G5:6 F5:2 | F5:4 F5:6 Eb5:1 D5:1 | B4:4 D5:6 G4:2
      | C5:2 Eb5:2 G5:2 F5:2 Eb5:2 D5:2 | G5:2 D5:2 Bb4:2 C5:2 D5:2 Bb4:2 | Ab5:2 F5:2 C5:2 D5:2 Eb5:2 C5:2 | D5:2 B4:2 G4:2 A4:2 B4:2 D5:2
      | Eb5:1 D5:1 C5:1 D5:1 Eb5:1 F5:1 G5:1 F5:1 Eb5:1 D5:1 Eb5:1 C5:1 | D5:1 C5:1 Bb4:1 C5:1 D5:1 Eb5:1 F5:1 Eb5:1 D5:1 C5:1 D5:1 Bb4:1 | C5:1 Bb4:1 Ab4:1 Bb4:1 C5:1 D5:1 Eb5:1 D5:1 F5:1 Eb5:1 D5:1 C5:1 | B4:1 A4:1 B4:1 C5:1 D5:1 C5:1 D5:1 Eb5:1 F5:1 D5:1 B4:1 G4:1`);
    const M2 = line(`C6:4 Bb5:2 Ab5:2 G5:4 | Bb5:4 Ab5:2 G5:2 F5:2 D5:2 | Ab5:4 G5:2 F5:2 Eb5:2 C5:2 | D5:4 F5:2 Eb5:2 D5:2 B4:2 | Eb5:4 G5:6 Eb5:2 | D5:4 G5:6 D5:2 | C5:4 F5:4 Eb5:2 D5:2 | D5:4 B4:8`, 24);
    const viol = line(`G4:4 Bb4:6 Ab4:2 | F4:4 Bb4:6 D4:2 | Eb4:4 G4:6 F4:1 Eb4:1 | D4:8 B3:4 | C4:4 Eb4:6 Ab4:2 | Ab4:4 F4:6 D4:2 | B3:4 D4:4 G4:4 | F4:6 Eb4:2 D4:4`, 16);
    add('harpsi', 'lead', [...M, ...M2]); add('harpsi', 'second', [...under(bars(M, 4, 8), -1, 4), ...bars(M2, 25, 29).length ? under(bars(M2, 24, 32), -1, 2) : []], { pan: 0.1 }); add('cello', 'lead', viol);
    add('harpsi', 'chord', work(([p, l, b, n], k) => k < 8 ? [[0, [n[0]], 4, 0.8], [4, n, 7]] : k < 16 ? [[0, [n[0], n[1]], 3.5], [4, [n[1], n[2]], 3.5, 0.8], [8, [n[0], n[2]], 3.5, 0.8]] : k < 24 ? [n[0], n[1], n[2], n[0] + 12, n[2], n[1], n[0], n[1], n[2], n[0] + 12, n[2], n[1]].map((m, i) => [i, m, 1.6, i % 4 ? 0.75 : 1]) : k < 28 ? [[4, [n[0], n[1]], 3.5, 0.8], [8, [n[1], n[2]], 3.5, 0.8]] : [[0, n, 3.8], [4, n, 7.6]]));
    add('harpsi', 'bass', work(([p, l, b], k) => k < 8 || k >= 28 ? [[0, b, 11.5]] : k < 16 || k >= 24 ? [[0, b, 3.8], [4, b - 12 < 36 ? b : b - 12, 3.8, 0.85], [8, b, 3.8, 0.85]] : [[0, b, 11]])); add('cello', 'bass', bars(work(([p, l, b]) => [[0, up(b, 38), 11.6]]), 4, 16).concat(bars(work(([p, l, b]) => [[0, up(b, 38), 11.6]]), 24, 32)));
  });

  // ---------- THE NEW WING ----------
  // The golden garden: Vienna about 1900, a slow song for strings that leans on every note but the last. E major, with a good deal that isn't
  piece('klimt', { style: 'late romantic song for strings, E major', key: 64, mode: 'major', bar: 8, r: 0.42, ch: (() => { const V = 'E2/G#3,B3,E4 | C#3/G#3,B3,D#4 | A2/E3,A3,C#4 | B2/F#3,A3,D#4 | G#2/F#3,B3,D#4 | C#3/F3,B3,G#4 | F#2/E3,A3,C#4 | B2/D#3,A3,F#4 | C3/E3,B3,G4 | A2/E3,C4,F#4 | B2/E3,G#3,B3 | G#2/F#3,C4,D#4 | C#3/E3,B3,D#4 | F#2/E3,A#3,G#4 | F#2/E3,A3,C#4 | B2/D#3,A3,C4'; return V + ' | ' + V; })() }, () => {
    const M = line(`B4:2 G#5:4 F#5:1 E5:1 | D#5:3 E5:1 C#5:4 | C#5:2 A5:4 G#5:1 F#5:1 | F#5:2 E5:2 D#5:2 C#5:2 | D#5:2 B5:4 A#5:1 B5:1 | B5:1 A5:1 G#5:2 F5:4 | A5:3 G#5:1 F#5:2 C#5:2 | E5:2 D#5:2 C#5:1 D#5:1 F#5:2
      | G5:4 E5:2 D5:1 B4:1 | C5:2 F#5:4 E5:2 | G#5:6 F#5:1 E5:1 | D#5:2 F#5:1 A5:1 G#5:2 C5:2 | E5:2 D#5:2 C#5:2 G#5:2 | A#5:4 G#5:2 E5:2 | A5:2 C#6:4 B5:1 A5:1 | G#5:2 F#5:2 D#5:2 C5:2`);
    const K = line(`E4:4 B4:4 | G#4:6 F#4:2 | E4:4 C#5:4 | A4:4 B4:2 A4:2 | B4:6 D#5:2 | F4:4 G#4:4 | C#5:4 A4:4 | A4:6 D#5:2 | E5:4 B4:4 | A4:4 C5:4 | B4:4 E5:4 | F#4:4 D#5:4 | B4:6 G#4:2 | E4:4 C#5:4 | E5:4 A4:4 | A4:4 F#4:4`);
    add('fiddle', 'lead', [...M, ...oct(M, 0).map(e => [e[0] + 128, e[1], e[2], e[3]])]); add('fiddle', 'second', oct(M, -12).map(e => [e[0] + 128, e[1], e[2], e[3]]), { pan: -0.4 }); add('clar', 'second', K.map(e => [e[0] + 128, e[1], e[2], e[3]]), { pan: 0.35 }); add('cello', 'second', oct(K, -12));
    add('strings', 'chord', work(([p, l, b, n]) => [[0, n, l * 1.03]])); add('harp', 'chord', work(([p, l, b, n], k) => k % 8 === 7 ? Array.from({ length: 16 }, (_, i) => [i / 2, n[i % 3] + 12 * Math.floor(i / 3) - 12, 2, 0.6 + i * 0.03]) : [[0, b + 12, 4], [1, n[0], 2, 0.6], [2, n[1], 2, 0.7], [3, n[2], 2, 0.7], [4, n[0] + 12, 3, 0.8], [5, n[2], 2, 0.5], [6, n[1], 2, 0.5]]));
    add('musicbox', 'fx', work(([p, l, b, n], k) => k < 16 ? (k % 4 === 1 ? [[5, n[2] + 24, 2, 0.8], [6, n[1] + 24, 2, 0.6], [7, n[0] + 24, 2, 0.5]] : []) : [1, 3, 5, 7].map((i, j) => [i, n[(j * 2 + k) % 3] + 24, 2, 0.5 + 0.1 * (j % 2)]))); add('cello', 'bass', work(([p, l, b]) => [[0, up(b, 36), 7.8]])); add('glock', 'fx', [[127.5, 88, 2, 0.7], [255.5, 88, 2, 0.7]]);
  });

  // The town on the dark river: a waltz with one short leg, three beats and then two and a half. A minor
  piece('schiele', { style: 'limping waltz, A minor', key: 57, mode: 'aeolian', bar: 11, r: 0.8, ch: (() => { const a = 'A2/A3,C4,E4', e = 'E2/G#3,B3,D4', V = [a, a, 'Bb2/F3,Bb3,D4', e, a, 'F2/F3,A3,C4', e, a, 'C3/G3,C4,E4', 'G#2/F3,B3,D4', 'D3/F3,A3,D4', 'A2/G3,C#4,E4', 'Bb2/F3,Bb3,D4', e, a, e]; return [...V, ...V].join(' | '); })() }, () => {
    const M = line(`E5:2 D#5:1 E5:1 C5:2 A4:3 r:2 | E5:2 D#5:1 E5:1 A5:2 G#5:3 A5:2 | F5:2 E5:1 F5:1 D5:2 Bb4:3 r:2 | E5:2 F5:1 E5:1 D5:2 B4:3 G#4:2 | C5:2 B4:1 C5:1 E5:2 A5:3 C6:2 | C6:2 B5:1 A5:1 F5:2 A5:3 r:2 | G#5:2 F5:1 E5:1 D5:2 B4:3 G#4:2 | A4:6 r:5
      | G5:4 E5:2 G5:3 E5:2 | F5:4 D5:2 B4:3 D5:2 | F5:4 D5:2 A5:3 F5:2 | E5:4 C#5:2 G5:3 E5:2 | D5:1 F5:1 Bb5:4 A5:3 F5:2 | G#5:1 F5:1 E5:2 D5:2 B4:3 G#4:2 | A4:2 C5:1 E5:1 A5:2 E5:3 C5:2 | B4:2 r:4 E5:3 r:2`), S = 16 * cur.bar;
    const H = line(`A5:11 | C6:6 B5:5 | D6:6 Bb5:5 | B5:11 | C6:6 A5:5 | A5:6 C6:5 | B5:6 D6:5 | C6:3 B5:3 A5:5 | C6:6 G5:5 | B5:6 D6:5 | A5:6 D6:5 | G5:6 C#6:5 | F5:6 D6:5 | E5:6 B5:5 | A5:6 E5:5 | G#5:6 r:5`, 16);
    add('fiddle', 'lead', M); add('clar', 'lead', oct(M, -12).map(e => [e[0] + S, e[1], e[2], e[3]])); add('fiddle', 'second', H, { pan: -0.4 }); add('clar', 'second', line(`A4:11 | r:11 | F4:11 | r:6 E4:5 | A4:11 | r:11 | E4:6 D4:5 | C4:1 D4:1 E4:1 A4:1 B4:1 C5:1 E5:5 | E4:11 | D4:11 | F4:11 | G4:11 | F4:11 | D4:6 E4:5 | C4:11 | G#4:6 r:5`), { pan: 0.4 });
    add('pno', 'chord', work(([p, l, b, n], k) => [[2, n, 0.9], [4, n, 0.9, 0.8], [8, n, 0.9, 0.9], ...(k % 4 === 3 ? [[10, n, 0.6, 0.6]] : [])])); add('upright', 'bass', work(([p, l, b]) => [[0, up(b, 36), 1.6], [6, up(b + 7, 36), 1.4, 0.85]])); add('brush', 'drum', beat('..x.x...x..|..x.x...x.o', 8, 32)); add('woodblock', 'fx', oct(beat('...........|......x..o.', 16, 32), 8)); add('bell', 'fx', [[7 * 11 + 6, 81, 5, 0.7], [23 * 11 + 6, 81, 5, 0.7]]);
  });

  // The great wave: three strings struck with a big plectrum, and drums that come in like the sea does. A C D E G
  piece('hokusai', { style: 'shamisen and great drums', key: 57, mode: 'aeolian', bar: 16, r: 1.15, ch: (() => { const a = 'A2/E3,A3,D4', g = 'G2/D3,G3,C4', d = 'D2/D3,A3,E4'; return [a, a, a, g, a, a, d, a, a, g, d, a, d, g, a, a, a, a, a, g, a, a, d, a].join(' | '); })() }, () => {
    const A = line(`A4:1 A4:1 r:1 C5:1 D5:1 r:1 E5:1 D5:1 C5:1 D5:1 A4:2 G4:1 A4:3 | A4:1 A4:1 r:1 C5:1 D5:2 E5:1 G5:1 E5:1 D5:1 C5:1 D5:1 E5:4 | A5:1 G5:1 E5:2 G5:1 E5:1 D5:2 E5:1 D5:1 C5:2 D5:1 C5:1 A4:2 | G4:1 A4:1 C5:1 D5:1 C5:1 A4:1 G4:1 E4:1 G4:2 G4:1 A4:1 C5:2 D5:2
      | A4:1 A4:1 r:1 C5:1 D5:1 r:1 E5:1 D5:1 C5:1 D5:1 A4:2 G4:1 A4:3 | E5:1 E5:1 r:1 G5:1 A5:2 G5:1 E5:1 D5:1 E5:1 G5:1 E5:1 D5:2 C5:2 | D5:1 D5:1 D5:1 E5:1 D5:1 C5:1 A4:2 D5:1 D5:1 D5:1 E5:1 G5:2 E5:2 | A4:3 E4:1 A4:3 E4:1 A4:2 A4:2 A4:4`);
    const F2 = line(`E5:10 G5:2 A5:4 | G5:6 E5:2 D5:8 | A5:8 G5:2 E5:2 D5:4 | E5:14 r:2 | D5:6 E5:2 G5:8 | G5:4 A5:2 G5:2 E5:4 D5:4 | C5:4 D5:4 E5:4 G5:4 | A5:12 r:4`, 8), S = cur.bar;
    add('shami', 'lead', [...A, ...bars(A, 0, 8).map(e => [e[0] + 16 * S, e[1], e[2], e[3]])]); add('xiao', 'lead', F2); add('shami', 'second', work(([p, l, b, n], k) => k < 8 || k > 15 ? [[0, b + 12, 2], [8, b + 12, 2, 0.8]] : [0, 3, 6, 8, 11, 14].map((i, j) => [i, j % 3 ? n[1] : b + 12, 1, j % 3 ? 0.7 : 1])), { pan: -0.3 }); add('xiao', 'second', oct(bars(A, 0, 4), 0).filter(e => e[2] >= 2).map(e => [e[0] + 16 * S, e[1] + 12, e[2], 0.9]), { pan: 0.4 });
    add('taiko', 'drum', [...beat('X.......X.......|X.......X...o.o.', 0, 8), ...beat('X..x..X.X..x..x.|X..x..X.X.x.x.xx', 8, 16), ...beat('X..xX..xX..xX.xx', 16, 24)]); add('tek', 'drum', [...beat('....x.......x...', 4, 8), ...beat('..x..x....x..x..', 8, 24)]); add('woodblock', 'fx', oct(beat('................|............x.x.', 0, 8), 6)); add('gong', 'fx', [[0, 38, 16, 1], [128, 45, 16, 0.8], [256, 38, 16, 0.9]]); add('waves', 'fx', [[56, 0, 20, 0.9], [184, 0, 20, 1], [312, 0, 20, 0.9]]);
  });

  // Circles and lines: a quartet that has thrown the tune away after eight bars. The holes are left for whoever touches things
  piece('kandinsky', { style: 'free jazz quartet', key: 62, mode: 'dorian', r: 1.5, sw: 0.3, ch: (() => { const d = 'D2/F3,C4,E4,A4', e = 'Eb2/F3,C4,D4,G4', b = 'Bb2/E3,Ab3,C4,F4', g = 'G2/F3,B3,C4,E4'; return [d, d, e, d, d, d, b, d, d, d, d, d, e, e, d, d, b, b, g, g, e, e, d, d].join(' | '); })() }, () => {
    const T = line(`D5:2 A5:1 G#5:1 E5:2 r:2 C5:1 Eb5:1 G5:2 F#5:4 | r:4 B5:1 Bb5:1 F5:2 E5:4 r:4 | G5:2 Db5:1 C5:1 Ab5:2 r:2 F5:1 E5:1 Bb4:2 D5:4 | r:16 | D5:2 A5:1 G#5:1 E5:2 r:2 C5:1 Eb5:1 G5:2 F#5:4 | r:2 C6:2 B5:1 F5:1 E5:2 r:2 Bb5:1 A5:1 D5:4 | E5:1 F5:1 Ab5:1 B5:1 D6:4 r:4 C#6:1 C6:1 G5:2 | D5:4 r:12`);
    add('horn1', 'lead', T); add('clar', 'second', T.map(e => [e[0], e[1] - (e[0] % 3 ? 11 : 13), e[2], 0.9]), { pan: 0.35 });
    add('clar', 'lead', line(`r:6 A5:1 B5:1 C6:2 A5:2 F5:4 | E5:1 F5:1 G5:1 E5:1 Ab5:4 r:8 | r:4 G5:1 Gb5:1 F5:1 E5:1 D5:1 C#5:1 C5:2 A4:4 | r:16 | Bb5:2 F5:2 D5:1 G5:1 C6:6 r:4 | r:2 C6:1 Bb5:1 G5:1 Eb5:1 F5:2 D5:8 | r:16 | A5:1 r:1 A5:1 r:1 G#5:1 A5:1 E6:2 D6:8`, 8)); add('horn1', 'second', line(`r:12 D5:4 | r:8 E5:1 D5:1 B4:2 C5:4 | r:12 F#5:4 | G5:1 A5:1 F5:2 E5:2 r:2 C5:1 D5:1 Bb4:2 A4:4 | r:10 D5:2 Eb5:4 | r:12 G5:2 C5:2 | F5:2 A5:1 C6:1 B5:2 G#5:2 E5:4 r:4 | r:8 F5:2 G5:2 A5:4`, 8), { pan: -0.35 });
    add('vibes', 'lead', line(`F5:1 r:2 C6:1 r:4 E5:1 Ab5:1 r:6 | r:6 D6:1 B5:1 G5:4 r:4 | B5:2 r:4 F5:1 E5:1 r:2 C6:6 | r:8 A5:1 F5:1 D5:1 B4:1 G5:4 | G5:1 D5:1 C6:2 r:6 Ab5:2 F5:4 | r:4 Bb5:1 A5:1 F5:2 C5:8 | r:16 | E5:4 A5:4 D6:8`, 16));
    add('vibes', 'chord', work(([p, l, b, n], k) => k < 8 ? [[[6, n.slice(1), 5, 0.9]], [[3, n.slice(1), 2], [14, n.slice(0, 3), 4]]][k % 2] : k < 16 ? [[(k * 5) % 11, n.slice(1), 5, 0.9]] : []).flatMap(e => [].concat(e[1]).map(m => [e[0], m, e[2], e[3] || 1])), { pan: 0.3 });
    add('upright', 'bass', work(([p, l, b, n], k) => { const r = up(b, 36), W = [[0, 7, 10, 12], [14, 10, 9, 6], [0, 3, 5, 7], [12, 8, 7, 1]][k % 4]; return W.map((m, i) => [i * 4, r + m, 3.6, i ? 0.9 : 1]); })); add('ride', 'drum', beat('X...x..ox...x..o|X...x..ox..ox..o')); add('brush', 'drum', beat('....o.......x...|..o....-....x.o.')); add('tom', 'drum', oct(beat('................|................|................|..x...x.x..x.xx.', 8, 24), -22)); add('kick', 'drum', beat('o.........-.....|......-.........'));
  });

  // The café table: a waltz for accordion sawn up and glued together askew: every four bars it slips half a tone, and the guitar counts in fours
  piece('cubist', { style: 'musette gone crooked', key: 62, mode: 'aeolian', bar: 6, r: 0.82, ch: (() => { const d = 'D3/F3,A3,D4', a = 'A2/G3,C#4,E4', e = 'Eb3/Gb3,Bb3,Eb4', b = 'Bb2/Ab3,D4,F4', g = 'G2/G3,Bb3,D4', A = 'Ab2/Ab3,Cb4,Eb4'.replace('Cb4', 'B3'); return [d, d, a, a, e, e, b, b, a, a, d, d, b, b, e, a, g, g, d, d, A, A, e, e, a, a, b, b, d, g, a, d].join(' | '); })() }, () => {
    const M = line(`D5:1 E5:1 F5:1 A5:1 D6:1 C#6:1 | D6:2 A5:1 F5:1 D5:2 | C#5:1 D5:1 E5:1 G5:1 Bb5:1 A5:1 | G5:2 E5:1 C#5:1 A4:2 | Eb5:1 F5:1 Gb5:1 Bb5:1 Eb6:1 D6:1 | Eb6:2 Bb5:1 Gb5:1 Eb5:2 | D5:1 Eb5:1 F5:1 Ab5:1 B5:1 Bb5:1 | Ab5:3 r:3
      | A5:1 r:1 C#6:1 A5:1 r:1 E5:1 | G5:1 F5:1 E5:1 D5:1 C#5:1 E5:1 | F5:1 r:1 A5:1 F5:1 r:1 D5:1 | E5:1 F5:1 A5:1 D6:3 | Bb5:1 r:1 D6:1 Bb5:1 r:1 F5:1 | Ab5:1 Gb5:1 F5:1 Eb5:1 D5:1 F5:1 | Gb5:2 Eb5:1 Bb4:1 Eb5:2 | E5:2 C#5:1 A4:1 r:2
      | D5:4 Bb4:2 | G5:5 F5:1 | F5:4 D5:2 | A5:5 r:1 | Eb5:4 B4:2 | Ab5:5 Gb5:1 | Gb5:4 Eb5:2 | Bb5:5 r:1 | A5:1 G5:1 F5:1 E5:1 D5:1 C#5:1 | E5:1 G5:1 Bb5:1 A5:3 | Bb5:1 Ab5:1 Gb5:1 F5:1 Eb5:1 D5:1 | F5:1 Ab5:1 B5:1 Bb5:3 | A5:1 F5:1 D5:1 A5:1 F5:1 D5:1 | Bb5:1 G5:1 D5:1 Bb5:1 G5:1 D5:1 | C#6:1 A5:1 E5:1 C#5:1 E5:1 G5:1 | D5:3 r:3`);
    add('accordion', 'lead', M); add('clar', 'second', bars(M, 16, 24).map(e => [e[0] + 1, e[1] - 12, e[2], 0.9]), { pan: 0.4 }); add('fiddle', 'second', [...bars(M, 4, 8).map(e => [e[0], e[1] - 12, e[2], e[3]]), ...bars(M, 24, 28).map(e => [e[0] + 1, e[1] - 5, e[2], 0.8])], { pan: -0.4 });
    add('strum', 'chord', work(([p, l, b, n], k) => { const q = k % 8 < 4 ? [2, 4] : k % 2 ? [1, 3, 5] : [3, 5]; return q.map((i, j) => [i, n, 0.9, j ? 0.75 : 0.9]); })); add('nylon', 'second', work(([p, l, b, n], k) => Array.from({ length: 6 }, (_, i) => (k * 6 + i) % 4 === 0 ? [i, n[((k * 6 + i) >> 2) % 3] + 12, 2, 0.9] : null).filter(Boolean)).filter(e => e[0] >= 48), { pan: 0.3 });
    add('upright', 'bass', work(([p, l, b], k) => [[k % 8 === 6 ? 1 : 0, up(k % 2 ? b + 7 : b, 38), 1.7]])); add('brush', 'drum', beat('..x.x.|..x.x.|..x.xo|.x.x.x', 4)); add('woodblock', 'fx', oct(beat('......|......|......|o..x.x', 8), 4)); add('kick', 'drum', beat('x.....|o.....', 8));
  });

  // The philosopher's room: a bass viol alone with a lute, slow threes. D minor
  piece('rembrandt', { style: 'sarabande for viol and lute, D minor', key: 62, mode: 'aeolian', bar: 6, r: 0.36, ch: `D3/A3,D4,F4 | G2/Bb3,D4,E4 | A2/A3,C#4,E4 | D3/A3,D4,F4 | F2/A3,C4,F4 | C3/G3,C4,E4 | G2/G3,Bb3,D4 | A2/G3,C#4,E4 | D3/F3,A3,D4 | Bb2/F3,Bb3,D4 | E3/G3,Bb3,D4 | A2/G3,C#4,E4 | F2/F3,A3,D4 | G2/G3,Bb3,E4 | A2/G3,C#4,E4 | D2/F#3,A3,D4
      | D3/A3,D4,F4 | C3/G3,C4,E4 | Bb2/F3,Bb3,D4 | A2/E3,A3,C#4 | G2/G3,Bb3,D4 | F2/F3,A3,C4 | E2/G3,Bb3,C#4 | D2/F3,A3,D4` }, () => {
    const V = line(`D4:2 D4:3 E4:1 | F4:2 E4:1 D4:1 C#4:1 D4:1 | E4:3 C#4:1 A3:2 | D4:4 r:2 | F4:2 F4:3 G4:1 | A4:2 G4:1 F4:1 E4:2 | D4:2 Bb3:1 C4:1 D4:1 E4:1 | C#4:4 A3:2 | D4:1 C4:1 Bb3:1 A3:1 G3:1 F3:1 | Bb3:3 C4:1 D4:2 | G4:3 F4:1 E4:1 D4:1 | C#4:2 E4:1 G4:1 A4:2 | A4:2 F4:1 D4:1 A3:2 | Bb3:2 E4:1 D4:1 C#4:1 D4:1 | E4:2 C#4:3 D4:1 | D4:5 r:1
      | F3:2 A3:3 D4:1 | C4:2 G3:3 E3:1 | D3:2 F3:3 Bb3:1 | A3:4 C#4:2 | D4:2 Bb3:1 A3:1 G3:2 | A3:2 F3:1 E3:1 D3:2 | E3:2 G3:1 Bb3:1 C#4:2 | D4:5 r:1`);
    add('cello', 'lead', V); add('lute', 'chord', work(([p, l, b, n], k) => k < 16 ? [[0, n[0], 3], [0.5, n[1], 2.5, 0.7], [1, n[2], 2, 0.8], [2, n[2], 2, 0.9], [2.5, n[1], 2, 0.6], [3, n[0], 2, 0.6], [4, n[1], 2, 0.8], [5, n[2], 1, 0.6]] : Array.from({ length: 12 }, (_, i) => [i / 2, [n[0], n[1], n[2], n[0] + 12, n[2], n[1]][i % 6], 1.5, i % 6 ? 0.65 : 1]))); add('lute', 'bass', work(([p, l, b], k) => [[0, b, 4], ...(k % 2 ? [[4, b + (b < 43 ? 12 : -5), 2, 0.7]] : [])]));
    add('lute', 'second', line(`r:6 | r:6 | r:3 E5:1 C#5:1 A4:1 | r:2 F5:1 E5:1 D5:1 A4:1 | r:6 | r:6 | r:6 | r:2 E5:1 G5:1 F5:0.5 E5:0.5 C#5:1 | r:6 | r:6 | r:6 | r:6 | r:6 | r:6 | r:6 | r:1 F#5:1 A5:1 F#5:1 D5:2 | A5:1.5 G5:0.5 F5:1 E5:1 F5:1 D5:1 | E5:1.5 F5:0.5 G5:1 E5:1 C5:2 | D5:1.5 C5:0.5 Bb4:1 D5:1 F5:2 | E5:2 C#5:1 E5:1 A5:2 | Bb5:1.5 A5:0.5 G5:1 F5:1 D5:2 | C5:1 F5:1 A5:1 G5:1 F5:2 | E5:1 C#5:1 E5:1 G5:1 Bb5:2 | A5:1 F5:1 D5:4`), { pan: 0.25 });
  });

  // ---------- THE ROMAN THEATRE: the Seikilos song (Asia Minor, first or second century: the oldest whole tune there is), its four
  // lines as they are read today: the lyre alone, then the double pipe; and a dance of our own in the same scale. A Mixolydian, no
  // harmony, only open fifths and a drone, as far as anyone knows ----------
  piece('roman', { style: 'ancient, after the Seikilos song', key: 57, mode: 'mixolydian', bar: 12, r: 0.5, ch: `A2/A3,E4,A4 | A2/A3,E4,A4 G2/G3,D4,G4 | A2/A3,E4,A4 G2/G3,D4,G4 | D3/A3,D4,A4 E2/E3,B3,E4 | A2/A3,E4,A4 | A2/A3,E4,A4 G2/G3,D4,G4 | A2/A3,E4,A4 G2/G3,D4,G4 | D3/A3,D4,A4 E2/E3,B3,E4
    | A2/A3,E4,A4 | D3/A3,D4,A4 G2/G3,D4,G4 | A2/A3,E4,A4 D3/A3,D4,A4 | A2/A3,E4,A4 | D3/A3,D4,A4 | G2/G3,D4,G4 A2/A3,E4,A4 | G2/G3,D4,G4 | A2/A3,E4,A4` }, () => {
    const SK = `A4:1 E5:2 E5:3 C#5:1 D5:1 E5:1 D5:3 | C#5:1 D5:2 E5:1 D5:1 C#5:1 B4:1 A4:1 B4:1 G4:3 | A4:1 C#5:1 E5:1 D5:1 C#5:1 D5:1 C#5:1 A4:1 B4:1 G4:3 | A4:1 C#5:1 B4:1 D5:1 E5:1 C#5:1 A4:1 A4:1 A4:1 F#4:1 E4:2`;
    const M = line(SK + ' | ' + SK + ` | E5:1 F#5:1 G5:1 F#5:1 E5:1 D5:1 E5:3 A4:3 | D5:1 E5:1 F#5:1 E5:1 D5:1 C#5:1 D5:3 G4:3 | E5:1 F#5:1 G5:1 A5:3 G5:1 F#5:1 E5:1 F#5:3 | E5:2 D5:1 C#5:1 B4:1 C#5:1 A4:6 | A5:3 G5:1 F#5:1 E5:1 F#5:3 D5:3 | G5:2 F#5:1 E5:1 D5:1 E5:1 C#5:3 A4:3 | D5:1 C#5:1 B4:1 C#5:1 D5:1 E5:1 F#5:1 E5:1 D5:1 B4:3 | C#5:2 B4:1 A4:1 B4:1 G4:1 A4:6`);
    add('psalt', 'lead', bars(M, 0, 4)); add('aulos', 'lead', bars(M, 4, 16)); add('psalt', 'second', bars(M, 4, 16).map((e, i) => [e[0], e[1], e[2], i % 3 ? 0.75 : 1]), { pan: -0.5 });
    add('aulos', 'second', [...line(`A4:12 | A4:6 G4:6 | A4:6 G4:6 | A4:6 E4:6`, 4), ...under(bars(M, 8, 16), -1, 1)], { pan: 0.4 }); add('chant', 'second', oct(bars(M, 0, 4), -12), { when: q => q % 2 });
    add('psalt', 'second', bars(work(([p, l, b, n]) => Array.from({ length: l }, (_, k) => [k, n[[0, 1, 2, 1, 2, 1][k % 6]], 1, k % 3 ? 0.7 : 1])), 0, 8), { pan: 0.35 });
    add('harp', 'chord', work(([p, l, b, n]) => l > 6 ? [[0, b + 12, 3], [3, n[1], 2, 0.6], [4, n[2], 2, 0.5], [6, n[0], 3, 0.8], [9, n[1], 2, 0.6], [10, n[2], 2, 0.5]] : [[0, b + 12, 3], [3, n[1], 2, 0.6], [4, n[2], 2, 0.5]])); add('upright', 'bass', work(([p, l, b]) => [[0, up(b, 38), Math.min(l, 6) * 0.9]]));
    add('frame', 'drum', [...beat('x.....-.....', 0, 4), ...beat('x..-..o..-..', 4, 8), ...beat('X..-o.x..-oo', 8, 16)]); add('tamb', 'drum', beat('...o.....o..|...o.....o.o', 8, 16)); add('woodblock', 'drum', oct(beat('x..x.xx..x..', 8, 16), 12));
  });

  // ---------- who plays what ----------
  const F = {
    harpsi: (I, t, m, d, v) => [].concat(m).forEach((n, k) => I.harpsi(t + k * 0.022, n, d, v)),
    // (the zither's finger slides up into its strong long notes; the bamboo flute flicks the note above before its long ones)
    zither: (I, t, m, d, v) => { if (d > 0.7 && v > 0.9) { I.zither(t, m - 2, 0.1, v * 0.6); I.zither(t + 0.085, m, d, v); } else I.zither(t, m, d, v); }, xiao: (I, t, m, d, v) => { const g = d > 0.9 ? 0.09 : 0; if (g) I.xiao(t, m + 3, g, v * 0.55); I.xiao(t + g, m, d - g, v); },
    pno: (I, t, m, d, v) => { for (const n of [].concat(m)) I.grand(t, n, d * 1.15, v); }, banjo: (I, t, m, d, v) => I.banjo(t, m, v), mando: (I, t, m, d, v) => I.chop(t, m, v, 0.09), agogo: (I, t, m, d, v) => I.agogo(t, true, v, undefined, m), cuica: (I, t, m, d, v) => I.whistle(t, m, m + (v > 0.8 ? 6 : -5), d, v),
    // (a tin whistle and a fiddle at a dance: long notes are cut from above by a quick one)
    tinw: (I, t, m, d, v) => { const g = d > 0.3 ? 0.035 : 0; if (g) I.flute(t, m + 15, g, v * 0.6); I.flute(t + g, m + 12, (d - g) * 0.9, v); }, jigf: (I, t, m, d, v) => { const g = d > 0.3 ? 0.04 : 0; if (g) I.fiddle(t, m + 3, g, v * 0.6); I.fiddle(t + g, m, (d - g) * 0.92, v); }, crash: (I, t, m, d, v) => I.crash(t, v),
    // (a shamisen: skin under the strings, so the plectrum's slap is heard with every note; a big drum; a lute, its double strings a hair apart)
    shami: (I, t, m, d, v) => { I.banjo(t, m, v); I.pluck(t, m, v * 0.6, undefined, 0.35); I.tek(t, v * 0.35); }, taiko: (I, t, m, d, v) => { I.kick(t, v, undefined, 88, 46, 0.5); I.tom(t, v > 0.9 ? 42 : 47, v); I.frame(t, v * 0.7); }, lute: (I, t, m, d, v) => { I.pluck(t, m, v, undefined, 0.8); I.psalt(t + 0.006, m, v * 0.3); },
    clap: (I, t, m, d, v) => I.clap(t, v), snare: (I, t, m, d, v) => I.snare(t, v), kick: (I, t, m, d, v) => I.kick(t, v), hat: (I, t, m, d, v, e) => I.hat(t, v), ride: (I, t, m, d, v) => I.ride(t, v), rim: (I, t, m, d, v) => I.rim(t, v), brush: (I, t, m, d, v) => I.brush(t, v), tamb: (I, t, m, d, v) => I.tamb(t, v), shaker: (I, t, m, d, v) => I.shaker(t, v), cowbell: (I, t, m, d, v) => I.cowbell(t, v), crackle: (I, t, m, d, v) => { if (Math.random() < 0.7) I.crackle(t + Math.random() * 0.1, v); },
    doum: (I, t, m, d, v) => I.doum(t, v), tek: (I, t, m, d, v) => I.tek(t, v), guiro: (I, t, m, d, v) => { const n = v > 0.8 ? 5 : 2; for (let k = 0; k < n; k++) I.shaker(t + k * 0.028, v * (0.5 + k / n * 0.5)); }, conga: (I, t, m, d, v) => I.conga(t, m, v), tom: (I, t, m, d, v) => I.tom(t, m, v), woodblock: (I, t, m, d, v) => I.woodblock(t, m, v), stomp: (I, t, m, d, v) => { I.frame(t, v); I.kick(t, v * 0.5, undefined, 95, 42, 0.2); },
    gated: (I, t, m, d, v) => { I.snare(t, v); I.clap(t + 0.004, v * 0.7); I.snare(t + 0.09, v * 0.35); }, hammer: (I, t, m, d, v) => I.metal(t, v > 0.8 ? 62 : 69, v, undefined, 0.16), drops: (I, t, m, d, v) => I.drops(t, v, undefined, 88 + [0, 4, 7, 11][Math.floor(Math.random() * 4)]), waves: (I, t, m, d, v) => I.waves(t, d, v), fog: (I, t, m, d, v) => { I.brass(t, [m + 12], d, v); I.brass(t, [m], d, v); },
    marimba: (I, t, m, d, v) => I.marimba(t, m, v), kalimba: (I, t, m, d, v) => I.kalimba(t, m, v), glock: (I, t, m, d, v) => I.glock(t, m, v), musicbox: (I, t, m, d, v) => I.musicbox(t, m, v), harp: (I, t, m, d, v) => I.harp(t, m, v), vibes: (I, t, m, d, v) => I.vibes(t, m, v, undefined, Math.min(2.6, Math.max(0.6, d * 1.4))), bell: (I, t, m, d, v) => I.bell(t, m, v),
    gvibes: (I, t, m, d, v) => I.bronze(t, m, v, undefined, d * 1.05), gmetal: (I, t, m, d, v) => I.bronze(t, m, v, undefined, d * 1.1), gongs: (I, t, m, d, v) => { I.gongag(t, m, v); I.tom(t, 60, v * 0.3); }, gong: (I, t, m, d, v) => { I.bell(t, m, v, undefined, 3.4); I.tom(t, 60, v * 0.4); }, cbell: (I, t, m, d, v) => I.bell(t, m, v, undefined, 1.5),
    nylon: (I, t, m, d, v) => { for (const n of [].concat(m)) I.pluck(t, n, v, undefined, 0.8); }, strum: (I, t, m, d, v) => m.forEach((n, k) => I.pluck(t + k * 0.014, n, v * (0.75 + k * 0.08), undefined, 0.8)), twang: (I, t, m, d, v) => I.twang(t, m, d, v), pipes: (I, t, m, d, v) => { I.organ(t, [m], d * 0.9, v); I.flute(t, m, d * 0.86, v * 0.7); }, rag: (I, t, m, d, v) => { for (const n of [].concat(m)) I.rag(t, n, d, v); },
    chant: (I, t, m, d, v) => I.chant(t, [m], d * 0.9, v), horn1: (I, t, m, d, v) => I.trumpet(t, m, d * 0.94, v, undefined, false), horns: (I, t, m, d, v) => I.brass(t, m, d * 0.95, v), tuba: (I, t, m, d, v) => { I.brass(t, [m], d * 0.8, v); I.upright(t, m, d * 0.8, v * 0.3); }, harmonica: (I, t, m, d, v) => { const g = d > 0.5 ? 0.07 : 0; if (g) I.melodica(t, m - 1, g, v * 0.6); I.melodica(t + g, m, d - g, v); },
    psalt: (I, t, m, d, v) => I.psalt(t, m, v), aulos: (I, t, m, d, v) => { const g = d > 0.35 ? 0.045 : 0; if (g) I.clar(t, m + 2, g, v * 0.5); I.clar(t + g, m, (d - g) * 0.94, v * 0.8); I.melodica(t + g, m, (d - g) * 0.9, v * 0.5); }, frame: (I, t, m, d, v) => I.frame(t, v),
    klez: (I, t, m, d, v) => { const g = d > 0.3 ? 0.05 : 0; if (g) I.clar(t, m + 1, g, v * 0.7); I.clar(t + g, m, (d - g) * 0.88, v); }, sub: (I, t, m, d, v) => I.sub(t, m, d, v), saw: (I, t, m, d, v) => { I.seq(t, m + 12, d, v, undefined, 900); I.ebass(t, m, d, v * 0.7); }, seq: (I, t, m, d, v) => I.seq(t, m, d, v, undefined, 2200), dub: (I, t, m, d, v) => I.dub(t, m, v), pad: (I, t, m, d, v) => I.pad(t, m, d, v, undefined, 1.4), glow: (I, t, m, d, v) => I.glow(t, m, d * 0.94, v),
  };
  const HELD = new Set(['plein', 'bourdon', 'cornet', 'pedale', 'rebow', 'strings', 'organ', 'ep', 'accordion']), LEG = new Set(['soprano', 'tenor']);

  // how much louder or softer each part is, in dB (tools/pieces.py measures and writes this)
  const LEVEL = {/*LEVEL*/"opera": [1.3, 3.9, 1.2, -4.2, -7.4, -6.7, -4.1, -3.5, 1.7, -3.7, -11.5, -12.0], "bandstand": [-6.1, -12.3, -14.0, -6.2, -6.3, 1.2, 1.6, 3.6, -15.0], "carousel": [0.6, -2.9, -4.3, -2.7, -4.4, -0.8, 5.1, 7.3], "ferrisride": [3.9, -1.1, -0.3, -2.9, -2.1], "klezmer": [-1.6, -2.6, -0.5, -10.1, -1.1, -2.9, 5.2, -14.4], "flamenco": [8.2, 4.5, -1.7, -10.2, 4.0, 5.7, -5.9], "musette": [6.3, 1.5, -7.9, -2.9, -10.8, 8.7], "cumbia": [-1.5, -7.9, 3.0, -1.6, -13.4, 7.6, -7.6, -13.5, 4.8], "ship": [3.9, 5.7, 0.2, 0.2, 1.6, -4.2, -1.7, -2.4, -10.4, -9.4, 3.0, 7.3, -0.3], "stacks": [-11.1, 9.4, -8.0, -18.0, -17.4, -17.9, -7.9, -0.5, -1.5], "watertower": [4.9, 4.7, -1.0, -2.2, -3.2, -1.1, 0.2, -12.2], "arch": [1.9, 1.4, 3.1, -4.1, -3.2, -10.3, 3.4], "belltower": [2.9, -4.2, -0.2, -3.7], "lighthouse": [-0.8, 0.0, -12.7, -0.8, -9.8, 7.5, 2.9, 21.3, -5.3], "skydeck": [-11.7, -5.2, -0.7, -0.7, -16.2, -16.3, -6.4, 2.4, -16.5], "site": [1.8, -3.4, 7.3, -10.0, -8.0, -0.5, 13.0], "cellar": [4.4, -6.5, -2.3, -9.4, -13.0, -3.5, 4.4, 12], "roman": [9.2, -1.1, 4.6, -7.9, -0.1, 3.9, -2.5, -10.3, -5.1, 7.2, -2.4], "minster": [7.6, 6.9, 7.3, 2.1, 7.0, 4.2, 1.7], "quarry": [2.0, -3.4, -0.2, -0.4, -15.6, -5.0, -16.4, -6.0, 1.9, -1.0, 5.3, -16.2, -0.3], "crystal": [-1.5, 3.5, -1.8, -3.4, -3.9, -2.4, 0.5, -10.3, -11.8, -5.2, 5.1], "glasshouse": [-0.9, 1.3, -4.8, 2.6, -4.8, -2.0, -11.1, -14.1, 4.5, 3.1, -2.1, -1.0, 0.5, -12.0], "mine": [8.8, 3.4, 2.9, -2.7, 8.7, -2.6, 0.8, -10.9], "baths": [-5.6, 10.4, 4.5, -2.3, -3.5, 1.2, -16.2, -9.3, -15.0, -5.5, 5.1, 24, 18.3], "library": [5.0, -9.1, -1.1], "river": [-1.9, -7.9, -2.7, -3.5, -3.4, -4.5, -9.2, -5.9, 8.4], "ink": [-3.5, -3.4, -4.6, -0.8], "shapes": [1.6, -3.2, 3.1, -3.4, -7.2, -13.9, -16.6, 0.7, 2.9, 12.5], "stilllife": [11.5, 6.5, 1.0, 3.0, 11.4, -5.2], "biodome": [1.9, 0.3, -5.4, -9.0, -4.1, -7.5, 1.3, -12.8, -9.6, 0.4, -14.4, 2.2, 7.8], "dome_rain": [-1.0, 3.3, -2.1, -5.6, 1.6, -3.0, -12.2, -10.8, -9.9, 4.1, 0.2, -0.1], "dome_wood": [-2.4, -1.3, -4.2, -2.0, -1.3, -11.7, -0.7, 6.1, 7.4, -9.8], "dome_sea": [9.0, -6.9, -7.0, 7.7, 0.8, 9.1, 0.5, -13.1, -13.2, 2.6, 3.3, 7.2, -6.8], "dome_ice": [-2.4, -3.9, 0.8, -6.8, -0.8, -11.0, 2.4, -12.1, -14.5, 1.9, 2.4, 3.1, -6.7], "dome_sav": [1.4, 5.9, 0.5, -3.1, -3.2, -2.8, -2.0, -14.8, -13.2, -12.0, 4.7, 2.7, 5.4], "klimt": [1.3, -3.6, -7.9, -4.2, -2.0, -2.0, -5.8, -4.4, -1.1], "schiele": [2.1, -1.8, -4.4, -7.7, -10.0, -10.4, 4.7, -2.3, -3.3], "hokusai": [5.9, -3.2, 8.2, -5.0, -15.3, 4.4, -8.0, -4.7, 2.9], "kandinsky": [-2.9, -5.2, -1.3, -8.5, 2.0, -7.2, -12.6, -0.5, 7.1, -14.0, -7.3], "cubist": [6.7, -6.6, -2.5, -0.8, 5.6, -9.7, 4.2, -4.5, -11.8], "rembrandt": [1.2, 1.0, 6.5, 3.1]};
  for (const id in B) B[id].parts.forEach((p, i) => { if (typeof MIX !== 'undefined') MIX.T['@' + id + '.' + i] = { _: LEVEL[id]?.[i] ?? 0 }; if (LEG.has(p.i)) p.ev.forEach((e, k) => { const q = p.ev[k - 1]; e[4] = q && Math.abs(q[0] + q[2] - e[0]) < 0.01 ? q[1] : null; e[5] = 'aoea'[(k * 7 + (k >> 2)) % 4]; }); });

  const ID = { stalls: { oldtown: 'klezmer', market: 'flamenco', canals: 'musette', lake: 'cumbia' } };
  const idOf = (key, place) => ID[key] ? ID[key][place] || 'klezmer' : key;
  const api = { B, st, idOf, heard: {}, skip: 0, only: null, has: (key) => !!(B[key] || ID[key]), play };
  // called on every sixteenth of the band's; the piece starts from its beginning when you arrive
  function play(key, c, w, E, place) {
    const id = idOf(key, place), P = B[id], I = E.I; if (!P) return; let s = st[id];
    if (!s || c.idx < s.last || c.idx - s.last > 24) {      // (just arrived; or the clock's bars were counted anew, as another place took over: then go on from here)
      const on = s && Math.abs(c.t - s.t) < 1.5 ? s.pos : 0; s = st[id] = { base: c.idx + (4 - c.ds) % 4 - api.skip * P.bar / P.r - on / P.r };
    }
    const pos = (c.idx - s.base) * P.r; s.last = c.idx; s.t = c.t; s.pos = Math.ceil(pos / 4 - 1e-6) * 4; if (pos < 0) return;
    if (w > 0.6) { const h = P.H.find(h => pos % P.L < h[0] + h[1] - 1e-6), k = h && E.H.mode.indexOf((h[2] - P.key + 120) % 12); if (E.H.root % 12 === P.key % 12 && k >= 0) E.H.deg = k; }      // (what you play goes with its chords)
    const a = pos % P.L, who = E.who, u = c.dsd / P.r;
    P.parts.forEach((p, i) => {
      if (api.only !== null && api.only !== i) return;
      for (const e of p.ev) {
        let d = e[0] - a; if (d < -1e-6) d += P.L; if (d >= P.r - 1e-6) continue; if (p.when && !p.when(Math.floor((pos + d + 1e-6) / P.L))) continue;
        const t = c.t + Math.max(0, d) * u + (P.sw && Math.round(e[0]) % 2 ? P.sw * u : 0), D = e[2] * u, v = w * e[3]; E.who = '@' + id + '.' + i; E.pan = p.pan; if (api.heard[id] && p.role !== 'drum') api.heard[id](t, e[1], D * 0.95);
        if (LEG.has(p.i)) I[p.i](t, e[1], D * 0.98, v, undefined, e[4], e[5]); else if (F[p.i]) F[p.i](I, t, e[1], D, v, e); else if (HELD.has(p.i)) I[p.i](t, [].concat(e[1]), D, v); else I[p.i](t, e[1], D * 0.94, v);
      }
    });
    E.who = who; E.pan = undefined;
  }
  return api;
})();

// ============================================================
//  MUSIC — one generative band that follows you around the city.
//  Every district has a recipe (tempo, meter, scale, groove, instruments);
//  where you stand blends them. The clock glides between tempos (through
//  half-time when the jump is big); harmony and meter change on bar lines.
// ============================================================
const Sound = (() => {
  let ctx = null, master, musicOut, gate, tape, mlp, sfxOut, revIn, dlyIn, dly, dlyFb, dlyLP, noiseBuf, conv;
  const midiF = m => 440 * Math.pow(2, (m - 69) / 12);
  const TPB = 12;                                  // clock ticks per beat (fits both 16ths and triplets)
  const clk = { bpm: 72, target: 72, tick: 0, next: 0, start: 0, paused: false, resumeAt: null, timer: null, playing: false, beatT: [] };
  // what the player is doing (set every frame by the game)
  const R = { speed: 0, grinding: false, air: false, airTime: 0, grounded: true, listen: 0, night: 0, train: 0, under: 0, water: 0, weights: {}, spots: {}, wet: 0 };
  const S = { musicVol: 0.85, sfxVol: 0.8 };
  let rng = U.rng(9001);

  // Phones only let sound start from a real gesture: pointerUP/touchend/click/keydown, never pointerdown on a touch screen
  // (the game starts on pointerdown). iOS can also leave the context "interrupted" after a call or an app switch.
  // So every gesture nudges it awake, and the first one plays the silent buffer iOS wants.
  let wantSound = false, unlocked = false;
  function wake() {
    if (!ctx || !wantSound) return;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!unlocked) { unlocked = true; try { const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) {} }
  }
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true });
  function init() {
    wantSound = true;
    if (ctx) { wake(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    // iOS 17+: play like a video, not like a ringtone, so the silent switch does not mute the game
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ctx = new AC({ latencyHint: 'interactive' });
    ctx.onstatechange = () => { if (ctx.state === 'interrupted' && wantSound) setTimeout(wake, 300); };
    master = ctx.createGain(); master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -15; comp.knee.value = 12; comp.ratio.value = 2; comp.attack.value = 0.012; comp.release.value = 0.16;      // (gentle: a bass note must not push the whole band down)
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    master.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
    // music: out → gate (stops) → tape (pitch dives) → low-pass (underwater, cellar) → master
    musicOut = ctx.createGain(); musicOut.gain.value = S.musicVol;
    gate = ctx.createGain(); gate.gain.value = 1;
    tape = ctx.createDelay(3); tape.delayTime.value = 0;
    mlp = ctx.createBiquadFilter(); mlp.type = 'lowpass'; mlp.frequency.value = 18000; mlp.Q.value = 0.7;
    musicOut.connect(gate); gate.connect(tape); tape.connect(mlp); const up = ctx.createGain(); up.gain.value = 1.35; mlp.connect(up); up.connect(master);      // (the mix leaves room; this fills it)
    sfxOut = ctx.createGain(); sfxOut.gain.value = S.sfxVol; sfxOut.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // reverb (a long, soft room) and a tempo delay
    conv = ctx.createConvolver(); const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const ch = ir.getChannelData(c); for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * (i < 400 ? i / 400 : 1); }
    conv.buffer = typeof STAGE !== 'undefined' ? STAGE.room(ctx) : ir; revIn = ctx.createGain(); revIn.gain.value = 0.35; revIn.connect(conv); conv.connect(musicOut);
    dly = ctx.createDelay(3); dlyFb = ctx.createGain(); dlyFb.gain.value = 0.35; dlyLP = ctx.createBiquadFilter(); dlyLP.type = 'lowpass'; dlyLP.frequency.value = 2400;
    dlyIn = ctx.createGain(); dlyIn.gain.value = 0.3; dlyIn.connect(dly); dly.connect(dlyLP); dlyLP.connect(dlyFb); dlyFb.connect(dly); dlyLP.connect(musicOut);
    I.init(); if (typeof STAGE !== 'undefined') STAGE.install(_E); SONGS.install(_E);
  }

  // ---------- helpers ----------
  function env(g, t, a, peak, dec, sus = 0.0001, hold = 0) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); if (hold) g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + hold + dec); }
  function osc(type, f, t, dur, dest) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (dest) o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o; }
  function noise(t, dur, dest, rate = 1) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rate; s.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return s; }
  function gain(dest, v = 1) { const g = ctx.createGain(); g.gain.value = v; g.connect(_E.route ? _E.route(dest) : dest); return g; }
  function filt(type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; }
  function sends(g, rev = 0, dl = 0) { if (rev > 0) g.connect(gain(revIn, rev)); if (dl > 0) g.connect(gain(dlyIn, dl)); }
  // a polite ceiling on simultaneous notes, counted against the audio clock (not timers)
  const VMAX = typeof STAGE !== 'undefined' ? 84 : 56, ends = window.VOICES = [];      // (a rendered note costs a third of an oscillator one)
  const voice = (dur) => {
    const now = _E.offline ? clk.next : ctx.currentTime;
    if (ends.length > VMAX) { for (let i = ends.length - 1; i >= 0; i--) if (ends[i] < now) ends.splice(i, 1); if (ends.length > VMAX * (away() ? 4 : 1)) return false; }
    ends.push(now + Math.min(dur, 6) + 0.3); return true;
  };

  // ---------- instruments (all take time, then velocity; d = destination) ----------
  const I = {
    init() {},
    kick(t, v = 1, d = musicOut, f0 = 140, f1 = 44, dec = 0.32) { if (!voice(dec)) return; const g = gain(d, 0); env(g, t, 0.002, 1.0 * v, dec); const o = osc('sine', f0, t, dec + 0.1, g); o.frequency.exponentialRampToValueAtTime(f1, t + 0.11); const c = gain(d, 0); env(c, t, 0.001, 0.15 * v, 0.02); noise(t, 0.03, filt('highpass', 2500, 0.7, c)); },
    softKick(t, v = 1, d = musicOut) { I.kick(t, v * 0.7, d, 90, 40, 0.4); },
    snare(t, v = 1, d = musicOut) { if (!voice(0.25)) return; const g = gain(d, 0); env(g, t, 0.001, 0.6 * v, 0.16); noise(t, 0.2, filt('bandpass', 1900, 0.6, g)); const g2 = gain(d, 0); env(g2, t, 0.001, 0.35 * v, 0.07); const o = osc('triangle', 200, t, 0.1, g2); o.frequency.exponentialRampToValueAtTime(150, t + 0.07); sends(g, 0.2 * v); },
    brush(t, v = 0.5, d = musicOut, long = false) { if (!voice(0.3)) return; const g = gain(d, 0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18 * v, t + (long ? 0.08 : 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + (long ? 0.32 : 0.12)); noise(t, long ? 0.36 : 0.15, filt('bandpass', 3800, 0.5, g)); },
    rim(t, v = 0.6, d = musicOut) { if (!voice(0.06)) return; const g = gain(d, 0); env(g, t, 0.001, 0.3 * v, 0.035); osc('triangle', 1700, t, 0.06, g); const c = gain(d, 0); env(c, t, 0.001, 0.18 * v, 0.015); noise(t, 0.03, filt('highpass', 4000, 0.7, c)); sends(g, 0.15); },
    hat(t, v = 0.5, open = false, d = musicOut) { if (!voice(0.3)) return; const g = gain(d, 0); env(g, t, 0.001, 0.25 * v, open ? 0.28 : 0.04); noise(t, open ? 0.35 : 0.06, filt('highpass', 7800, 0.7, g)); },
    ride(t, v = 0.4, d = musicOut) { if (!voice(0.6)) return; const g = gain(d, 0); env(g, t, 0.001, 0.13 * v, 0.6); noise(t, 0.65, filt('bandpass', 6800, 1.2, g)); const m = gain(d, 0); env(m, t, 0.001, 0.025 * v, 0.45); osc('square', 4920, t, 0.5, filt('highpass', 3500, 0.7, m)); sends(g, 0.15); },
    clap(t, v = 1, d = musicOut) { if (!voice(0.2)) return; const g = gain(d, 0); g.gain.setValueAtTime(0.0001, t); [0, 0.011, 0.022].forEach(o => { g.gain.setValueAtTime(0.5 * v, t + o); g.gain.exponentialRampToValueAtTime(0.05, t + o + 0.009); }); g.gain.setValueAtTime(0.4 * v, t + 0.033); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); noise(t, 0.22, filt('bandpass', 1300, 1.2, g)); sends(g, 0.3 * v); },
    shaker(t, v = 0.3, d = musicOut) { if (!voice(0.1)) return; const g = gain(d, 0); env(g, t, 0.012, 0.1 * v, 0.05); noise(t, 0.09, filt('highpass', 6200, 0.6, g)); },
    conga(t, f = 260, v = 0.6, d = musicOut) { if (!voice(0.25)) return; const g = gain(d, 0); env(g, t, 0.002, 0.5 * v, 0.22); const o = osc('sine', f * 1.45, t, 0.28, g); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); sends(g, 0.12); },
    doum(t, v = 0.8, d = musicOut) { if (!voice(0.4)) return; const g = gain(d, 0); env(g, t, 0.002, 0.8 * v, 0.35); const o = osc('sine', 110, t, 0.4, g); o.frequency.exponentialRampToValueAtTime(70, t + 0.12); const s = gain(d, 0); env(s, t, 0.001, 0.12 * v, 0.03); noise(t, 0.04, filt('bandpass', 800, 1, s)); },
    tek(t, v = 0.6, d = musicOut) { if (!voice(0.08)) return; const g = gain(d, 0); env(g, t, 0.001, 0.35 * v, 0.05); noise(t, 0.06, filt('bandpass', 3200, 2.5, g)); const o = gain(d, 0); env(o, t, 0.001, 0.2 * v, 0.04); osc('sine', 690, t, 0.06, o); sends(g, 0.15); },
    woodblock(t, m = 84, v = 0.6, d = musicOut) { if (!voice(0.1)) return; const g = gain(d, 0); env(g, t, 0.001, 0.32 * v, 0.06); osc('sine', midiF(m), t, 0.09, g); const g2 = gain(d, 0); env(g2, t, 0.001, 0.12 * v, 0.02); osc('square', midiF(m) * 2.4, t, 0.04, filt('bandpass', midiF(m) * 2.4, 4, g2)); sends(g, 0.35); },
    frame(t, v = 0.6, d = musicOut) { if (!voice(0.5)) return; const g = gain(d, 0); env(g, t, 0.004, 0.55 * v, 0.45); const o = osc('sine', 72, t, 0.5, g); o.frequency.exponentialRampToValueAtTime(55, t + 0.3); const s = gain(d, 0); env(s, t, 0.003, 0.06 * v, 0.2); noise(t, 0.25, filt('lowpass', 500, 0.8, s)); sends(g, 0.3); },
    cowbell(t, v = 0.5, d = musicOut) { if (!voice(0.3)) return; const g = gain(d, 0); env(g, t, 0.001, 0.15 * v, 0.25); const bp = filt('bandpass', 900, 2.5, g); osc('square', 545, t, 0.3, bp); osc('square', 815, t, 0.3, bp); sends(g, 0.15); },
    agogo(t, hi = true, v = 0.5, d = musicOut, m = null) { if (!voice(0.3)) return; const f = m != null ? midiF(m) : hi ? 1120 : 840, g = gain(d, 0); env(g, t, 0.001, 0.16 * v, 0.22); osc('sine', f, t, 0.25, g); osc('sine', f * 2.71, t, 0.12, gain(g, 0.3)); sends(g, 0.2); },
    metal(t, m = 60, v = 0.5, d = musicOut, dec = 0.5) { if (!voice(dec)) return; const f = midiF(m), g = gain(d, 0); env(g, t, 0.001, 0.2 * v, dec); const c = osc('sine', f, t, dec + 0.1, g); const mod = ctx.createOscillator(); mod.frequency.value = f * 1.41; const mg = ctx.createGain(); mg.gain.setValueAtTime(f * 4, t); mg.gain.exponentialRampToValueAtTime(f * 0.2, t + dec); mod.connect(mg); mg.connect(c.frequency); mod.start(t); mod.stop(t + dec + 0.1); sends(g, 0.3, 0.1); },
    clank(t, v = 0.5, d = musicOut) { I.metal(t, deg(Math.floor(Math.random() * 4) * 2, 1), v, d, 0.18); },      // in key: chord-ish degrees
    // pitched
    upright(t, m, dur, v = 1, d = musicOut) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.006, 0.6 * v, Math.max(0.2, dur * 0.95)); const f = filt('lowpass', 900, 1.5, g); f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(350, t + 0.15); osc('triangle', midiF(m), t, dur + 0.1, f); osc('sine', midiF(m), t, dur + 0.1, gain(g, 0.7)); },
    sub(t, m, dur, v = 1, d = musicOut) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.01, 0.55 * v, dur, 0.0001, dur * 0.4); osc('sine', midiF(m), t, dur + 0.1, g); osc('triangle', midiF(m), t, dur + 0.1, gain(g, 0.15)); },
    acid(t, m, dur, v = 1, acc = false, d = musicOut) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.003, (acc ? 0.14 : 0.09) * v, dur); const f = filt('lowpass', 300, 12, g); f.frequency.setValueAtTime(acc ? 3200 : 1800, t); f.frequency.exponentialRampToValueAtTime(240, t + 0.16); osc('sawtooth', midiF(m), t, dur + 0.05, f); sends(g, 0.05, 0.2); },
    ep(t, notes, dur, v = 1, d = musicOut) { for (const m of notes) { if (!voice(dur * 1.6)) return; const g = gain(d, 0); env(g, t, 0.003, 0.09 * v, dur * 1.6 + 0.2); const c = osc('sine', midiF(m), t, dur * 1.6 + 0.3, g); const mod = ctx.createOscillator(); mod.frequency.value = midiF(m); const mg = ctx.createGain(); mg.gain.setValueAtTime(midiF(m) * 1.8, t); mg.gain.exponentialRampToValueAtTime(midiF(m) * 0.1, t + 0.3); mod.connect(mg); mg.connect(c.frequency); mod.start(t); mod.stop(t + dur * 1.6 + 0.3); sends(g, 0.25, 0.08); } },
    vibes(t, m, v = 1, d = musicOut, dur = 1.2) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.002, 0.13 * v, dur); const o = osc('sine', midiF(m), t, dur + 0.1, g); const trem = ctx.createOscillator(); trem.frequency.value = 5.5; const tg = ctx.createGain(); tg.gain.value = 0.04 * v; trem.connect(tg); tg.connect(g.gain); trem.start(t); trem.stop(t + dur + 0.1); osc('sine', midiF(m) * 4, t, 0.15, gain(g, 0.15)); sends(g, 0.35, 0.15); },
    marimba(t, m, v = 1, d = musicOut) { if (!voice(0.3)) return; const g = gain(d, 0); env(g, t, 0.001, 0.16 * v, 0.25); osc('sine', midiF(m), t, 0.3, g); const g2 = gain(d, 0); env(g2, t, 0.001, 0.05 * v, 0.05); osc('sine', midiF(m) * 3.9, t, 0.08, g2); sends(g, 0.3, 0.12); },
    kalimba(t, m, v = 1, d = musicOut) { if (!voice(0.9)) return; const g = gain(d, 0); env(g, t, 0.001, 0.14 * v, 0.8); osc('sine', midiF(m), t, 0.9, g); const g2 = gain(d, 0); env(g2, t, 0.001, 0.06 * v, 0.12); osc('sine', midiF(m) * 5.4, t, 0.15, g2); sends(g, 0.45, 0.2); },
    glock(t, m, v = 1, d = musicOut) { if (!voice(0.9)) return; const g = gain(d, 0); env(g, t, 0.001, 0.1 * v, 0.9); osc('sine', midiF(m + 12), t, 1.0, g); osc('sine', midiF(m + 12) * 2.76, t, 0.3, gain(g, 0.25)); sends(g, 0.4, 0.1); },
    bell(t, m, v = 1, d = musicOut, dur = 2.4) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.002, 0.13 * v, dur); osc('sine', midiF(m), t, dur + 0.1, g); const g2 = gain(d, 0); env(g2, t, 0.002, 0.05 * v, dur * 0.4); osc('sine', midiF(m) * 2.76, t, dur * 0.4 + 0.1, g2); osc('sine', midiF(m) * 5.4, t, 0.3, gain(g2, 0.4)); sends(g, 0.6, 0.1); },
    musicbox(t, m, v = 1, d = musicOut) { if (!voice(1.4)) return; const g = gain(d, 0); env(g, t, 0.001, 0.12 * v, 1.3); osc('sine', midiF(m), t, 1.4, g); const h = gain(d, 0); env(h, t, 0.001, 0.045 * v, 0.3); osc('sine', midiF(m) * 3.01, t, 0.4, h); sends(g, 0.7, 0.15); },
    pluck(t, m, v = 1, d = musicOut, bright = 1) {         // oud-ish: a decaying, slightly bent saw through a closing filter
      if (!voice(0.6)) return; const g = gain(d, 0); env(g, t, 0.002, 0.12 * v, 0.55);
      const f = filt('lowpass', 2600 * bright, 3, g); f.frequency.exponentialRampToValueAtTime(500, t + 0.35);
      const o = osc('sawtooth', midiF(m) * 1.012, t, 0.6, f); o.frequency.exponentialRampToValueAtTime(midiF(m), t + 0.04);
      osc('triangle', midiF(m + 12), t, 0.3, gain(f, 0.3)); sends(g, 0.25, 0.15);
    },
    flute(t, m, dur, v = 1, d = musicOut) {
      if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.06, 0.12 * v, dur * 0.85, 0.0001, dur * 0.3);
      const o = osc('sine', midiF(m) * 0.99, t, dur + 0.2, g); o.frequency.exponentialRampToValueAtTime(midiF(m), t + 0.08);
      osc('triangle', midiF(m), t, dur + 0.2, gain(g, 0.25));
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5; const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(12, t + dur * 0.7); lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + dur + 0.2);
      const br = gain(g, 0.25); noise(t, dur + 0.1, filt('bandpass', midiF(m) * 1.5, 3, br));
      sends(g, 0.55, 0.2);
    },
    trumpet(t, m, dur, v = 1, d = musicOut, mute = true) {
      if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.03, 0.1 * v, dur, 0.0001, dur * 0.4);
      const f = filt('bandpass', mute ? 1300 : 1800, mute ? 2.2 : 0.9, g); f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(mute ? 1500 : 2200, t + 0.06);
      const o = osc('sawtooth', midiF(m) * 0.98, t, dur + 0.15, f); o.frequency.exponentialRampToValueAtTime(midiF(m), t + 0.05);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2; const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(10, t + dur); lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + dur + 0.15);
      sends(g, 0.35, 0.18);
    },
    accordion(t, notes, dur, v = 1, d = musicOut) {
      if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.02, 0.05 * v, dur, 0.0001, dur * 0.5);
      const f = filt('bandpass', 1400, 0.8, g); const trem = ctx.createOscillator(); trem.frequency.value = 6.5; const tg = ctx.createGain(); tg.gain.value = 0.012 * v; trem.connect(tg); tg.connect(g.gain); trem.start(t); trem.stop(t + dur + 0.2);
      for (const m of notes) for (const dt of [-6, 6]) { const o = osc('square', midiF(m), t, dur + 0.15, f); o.detune.value = dt; }
      sends(g, 0.25);
    },
    pad(t, notes, dur, v = 1, d = musicOut, bright = 1) {
      if (!voice(dur)) return; const g = gain(d, 0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035 * v, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
      const f = filt('lowpass', 900 * bright, 0.7, g); sends(g, 0.6);
      for (const m of notes) { const a = osc('sawtooth', midiF(m), t, dur + 0.4, f); a.detune.value = -8; const b = osc('sawtooth', midiF(m), t, dur + 0.4, f); b.detune.value = 8; }
    },
    choir(t, notes, dur, v = 1, d = musicOut) {
      if (!voice(dur)) return; const g = gain(d, 0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07 * v, t + dur * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4); sends(g, 0.8);
      const fA = filt('bandpass', 750, 5, gain(g, 1)), fB = filt('bandpass', 1150, 6, gain(g, 0.6)), fC = filt('bandpass', 2800, 8, gain(g, 0.15));
      for (const m of notes) for (const dt of [-9, 9]) { const o = osc('sawtooth', midiF(m), t, dur + 0.5, null); o.detune.value = dt; o.connect(fA); o.connect(fB); o.connect(fC); }
    },
    skank(t, notes, v = 1, d = musicOut) { if (!voice(0.2)) return; const g = gain(d, 0); env(g, t, 0.003, 0.08 * v, 0.12); const f = filt('bandpass', 1600, 1.2, g); for (const m of notes) osc('sawtooth', midiF(m), t, 0.16, f); sends(g, 0.2, 0.5); },
    melodica(t, m, dur, v = 1, d = musicOut) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.03, 0.09 * v, dur, 0.0001, dur * 0.35); const f = filt('lowpass', 2400, 1, g); osc('square', midiF(m), t, dur + 0.1, f); osc('sawtooth', midiF(m) * 1.003, t, dur + 0.1, gain(f, 0.5)); sends(g, 0.3, 0.45); },
    steelpan(t, m, v = 1, d = musicOut) { if (!voice(1.1)) return; const f = midiF(m), g = gain(d, 0); env(g, t, 0.002, 0.1 * v, 1.0); osc('sine', f, t, 1.1, g); osc('sine', f * 2, t, 0.6, gain(g, 0.35)); osc('sine', f * 3.03, t, 0.25, gain(g, 0.12)); sends(g, 0.5, 0.25); },
    drone(t, m, dur, v = 1, d = musicOut) { if (!voice(dur)) return; const g = gain(d, 0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06 * v, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.5); const f = filt('lowpass', 500, 1, g); for (const dt of [-5, 0, 7]) { const o = osc('sawtooth', midiF(m), t, dur + 0.6, f); o.detune.value = dt; } osc('sine', midiF(m - 12), t, dur + 0.6, gain(g, 1.2)); sends(g, 0.7); },
    foghorn(t, v = 1, d = musicOut) { if (!voice(3.5)) return; const g = gain(d, 0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22 * v, t + 0.4); g.gain.setValueAtTime(0.22 * v, t + 2.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4); const f = filt('lowpass', 420, 2, g); for (const fr of [73.4, 74.2, 110]) osc('sawtooth', fr, t, 3.5, f); sends(g, 0.9, 0.3); },
    waves(t, dur, v = 1, d = musicOut) { if (!voice(dur)) return; const g = gain(d, 0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.08 * v, t + dur * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + dur); const f = filt('lowpass', 700, 0.5, g); f.frequency.linearRampToValueAtTime(1600, t + dur * 0.45); f.frequency.linearRampToValueAtTime(500, t + dur); noise(t, dur + 0.1, f, 0.6); sends(g, 0.4); },
    vox(t, m, v = 1, vowel = 'a', d = musicOut, dur = 0.3) { if (!voice(dur)) return; const F = { a: [800, 1150, 2900], e: [450, 1900, 2600], o: [450, 800, 2830], u: [325, 700, 2530], i: [300, 2100, 2900] }[vowel]; const g = gain(d, 0); env(g, t, 0.02, 0.22 * v, dur, 0.0001, dur * 0.3); const src = osc('sawtooth', midiF(m) * 0.97, t, dur * 1.4 + 0.1, null); src.frequency.exponentialRampToValueAtTime(midiF(m), t + 0.05); F.forEach((f, i) => src.connect(filt('bandpass', f, 9, gain(g, [1, 0.6, 0.25][i])))); sends(g, 0.4, 0.25); },
    crackle(t, v = 1, d = musicOut) { const g = gain(d, 0); env(g, t, 0.0004, (0.04 + Math.random() * 0.1) * v, 0.004); noise(t, 0.012, filt('highpass', 2400, 0.8, g)); },
    bird(t, v = 0.5, d = musicOut) { if (!voice(0.4)) return; const n = 2 + Math.floor(Math.random() * 3), f0 = 2600 + Math.random() * 1800; for (let i = 0; i < n; i++) { const tt = t + i * (0.07 + Math.random() * 0.04), g = gain(d, 0); env(g, tt, 0.004, 0.05 * v, 0.06); const o = osc('sine', f0 * (0.9 + Math.random() * 0.2), tt, 0.08, g); o.frequency.exponentialRampToValueAtTime(f0 * (1.2 + Math.random() * 0.5), tt + 0.05); } },
    quack(t, v = 0.5, d = musicOut) { if (!voice(0.2)) return; const g = gain(d, 0); env(g, t, 0.004, 0.12 * v, 0.14); const o = osc('sawtooth', 520, t, 0.16, filt('bandpass', 1300, 6, g)); o.frequency.exponentialRampToValueAtTime(380, t + 0.13); },
    bark(t, v = 0.5, d = musicOut) { if (!voice(0.2)) return; const g = gain(d, 0); env(g, t, 0.003, 0.22 * v, 0.1); const o = osc('square', 260, t, 0.13, filt('bandpass', 900, 2, g)); o.frequency.exponentialRampToValueAtTime(170, t + 0.1); noise(t, 0.08, filt('bandpass', 1500, 1, gain(g, 0.4))); },
    whistle(t, m, m2, dur, v = 0.5, d = musicOut) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.03, 0.07 * v, dur, 0.0001, dur * 0.4); const o = osc('sine', midiF(m), t, dur + 0.1, g); o.frequency.setValueAtTime(midiF(m), t + dur * 0.4); o.frequency.exponentialRampToValueAtTime(midiF(m2), t + dur * 0.7); const lf = ctx.createOscillator(); lf.frequency.value = 6; const lg = ctx.createGain(); lg.gain.value = midiF(m) * 0.012; lf.connect(lg); lg.connect(o.frequency); lf.start(t); lf.stop(t + dur + 0.1); sends(g, 0.3, 0.1); },
    horn(t, notes, v = 0.5, d = musicOut) { if (!voice(0.4)) return; const g = gain(d, 0); env(g, t, 0.01, 0.07 * v, 0.3, 0.0001, 0.12); const f = filt('bandpass', 700, 1.4, g); for (const m of notes) osc('square', midiF(m), t, 0.45, f); },
    croak(t, m, v = 0.5, d = musicOut) { if (!voice(0.3)) return; for (let j = 0; j < 3; j++) { const tt = t + j * 0.045, g = gain(d, 0); env(g, tt, 0.002, 0.12 * v, 0.03); osc('square', midiF(m), tt, 0.05, filt('bandpass', midiF(m) * 5, 3, g)); } },
    hoot(t, v = 0.5, d = musicOut, m = 67, m2 = 66) { if (!voice(1.2)) return; for (const [o, f] of [[0, midiF(m)], [0.45, midiF(m2)], [0.7, midiF(m2)]]) { const g = gain(d, 0); env(g, t + o, 0.04, 0.09 * v, 0.25); const s2 = osc('sine', f * 1.05, t + o, 0.32, g); s2.frequency.exponentialRampToValueAtTime(f, t + o + 0.12); sends(g, 0.6); } },
    clack(t, v = 1, d = musicOut) { if (!voice(0.1)) return; const g = gain(d, 0); env(g, t, 0.001, 0.4 * v, 0.06); noise(t, 0.08, filt('bandpass', 1200, 1.4, g)); const o = gain(d, 0); env(o, t, 0.001, 0.25 * v, 0.05); osc('triangle', 180, t, 0.07, o); },
  };

  // more instruments (bass with harmonics so it carries on small speakers, guitar, clarinet, horns…)
  Object.assign(I, {
    // electric bass: a filtered saw with an octave on top, over a sine
    ebass(t, m, dur, v = 1, d = musicOut, slap = false) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.004, 0.42 * v, Math.max(0.06, dur * 0.5), 0.0001, dur * 0.5); const f = filt('lowpass', 500, 2.5, g); f.frequency.setValueAtTime(slap ? 2400 : 1300, t); f.frequency.exponentialRampToValueAtTime(380, t + 0.14); osc('sawtooth', midiF(m), t, dur + 0.1, f); osc('square', midiF(m + 12), t, dur + 0.1, gain(f, 0.18)); osc('sine', midiF(m), t, dur + 0.1, gain(g, 0.8)); },
    twang(t, m, dur, v = 1, d = musicOut) {         // surf guitar: a bright, slightly bent pick through a spring reverb
      if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.002, 0.1 * v, Math.max(0.05, dur * 0.7), 0.0001, dur * 0.3);
      const f = filt('lowpass', 2800, 3, g), o = osc('sawtooth', midiF(m) * 0.985, t, dur + 0.25, f); o.frequency.exponentialRampToValueAtTime(midiF(m), t + 0.04);
      osc('square', midiF(m) * 1.003, t, dur + 0.25, gain(f, 0.35)); sends(g, 0.75, 0.3); },
    organ(t, notes, dur, v = 1, d = musicOut) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.006, 0.045 * v, Math.max(0.04, dur * 0.4), 0.0001, dur * 0.6); for (const m of notes) { const f = midiF(m); osc('sine', f, t, dur + 0.05, g); osc('sine', f * 2, t, dur + 0.05, gain(g, 0.5)); osc('sine', f * 3, t, dur + 0.05, gain(g, 0.25)); } sends(g, 0.2, 0.1); },
    // guitar: one note or a strummed chord; short and bright for a chop, longer and dull for nylon
    chop(t, notes, v = 1, dec = 0.14, bright = 1, d = musicOut, dl = 0.1) { if (!voice(dec)) return; const g = gain(d, 0); env(g, t, 0.002, 0.1 * v, dec); const f = filt('lowpass', 3200 * bright, 2, g); f.frequency.setValueAtTime(3200 * bright, t); f.frequency.exponentialRampToValueAtTime(700, t + dec); notes.forEach((m, i) => { osc('sawtooth', midiF(m), t + i * 0.006, dec + 0.05, f); osc('triangle', midiF(m + 12), t + i * 0.006, dec + 0.05, gain(f, 0.4)); }); sends(g, 0.15, dl); },
    clar(t, m, dur, v = 1, d = musicOut) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.035, 0.085 * v, Math.max(0.05, dur * 0.5), 0.0001, dur * 0.5); const f = filt('lowpass', 1500, 1.2, g); const o = osc('square', midiF(m), t, dur + 0.1, f); osc('sine', midiF(m), t, dur + 0.1, gain(g, 0.5)); const lfo = ctx.createOscillator(); lfo.frequency.value = 5.4; const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(9, t + dur); lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + dur + 0.1); sends(g, 0.3, 0.12); },
    // a horn section: one envelope, several saws opening up
    brass(t, notes, dur, v = 1, d = musicOut) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.02, 0.075 * v, Math.max(0.05, dur * 0.5), 0.0001, dur * 0.5); const f = filt('lowpass', 900, 1.5, g); f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(2600, t + 0.05); f.frequency.exponentialRampToValueAtTime(1200, t + dur + 0.06); for (const m of notes) { const o = osc('sawtooth', midiF(m), t, dur + 0.1, f); o.detune.value = (Math.random() - 0.5) * 14; } sends(g, 0.25, 0.1); },
    // sequencer note
    seq(t, m, dur, v = 1, d = musicOut, cut = 1400) { if (!voice(dur)) return; const g = gain(d, 0); env(g, t, 0.004, 0.07 * v, dur); const f = filt('lowpass', cut, 4, g); osc('sawtooth', midiF(m), t, dur + 0.05, f); osc('square', midiF(m), t, dur + 0.05, gain(f, 0.4)); sends(g, 0.3, 0.35); },
  });

  // ---------- scales and harmony ----------
  const MODES = { pelog: [0, 1.36, 2.91, 5.4, 6.7, 8.04, 9.9], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], hijaz: [0, 1, 4, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], penta: [0, 2, 4, 7, 9] };
  // brightest to darkest: at night a district's mood slides one step down this ladder
  const DARK = ['lydian', 'major', 'mixolydian', 'dorian', 'aeolian', 'phrygian'];
  const H = { root: 62, mode: MODES.dorian, modeName: 'dorian', deg: 0, next: null, bell: 0 };   // root as a midi note (D4)
  // midi note for a scale degree (can be negative / beyond 7), relative to the current root
  const deg = (dd, oct = 0) => { const m = H.mode, n = m.length, o = Math.floor(dd / n), k = ((dd % n) + n) % n; return H.root + m[k] + 12 * (o + oct); };
  // chord tones of the current chord (stacked thirds from the chord degree)
  const chord = (size = 4, oct = 0, d0 = H.deg) => { const out = []; for (let i = 0; i < size; i++) out.push(deg(d0 + i * 2, oct)); return out; };
  const fold = (m, hi = 88) => { while (m > hi) m -= 12; return m; };
  const nearest = (m, set) => { let b = set[0], bd = 99; for (const s of set) for (const o of [-24, -12, 0, 12, 24]) { const d = Math.abs(s + o - m); if (d < bd) { bd = d; b = s + o; } } return b; };

  // generators
  const euclid = (k, n, rot = 0) => { const out = []; for (let i = 0; i < n; i++) out.push(((i + rot) * k) % n < k); return out; };
  // a short melodic cell: [step, degreeOffset, lengthInSteps]
  function motif(r, steps, notes, span = 4, rest = 0.25) {
    const out = []; let d = Math.floor(r() * 3);
    const pos = []; for (let i = 0; i < steps; i++) if (r() < notes / steps * 1.2) pos.push(i);
    pos.sort((a, b) => a - b);
    for (let i = 0; i < pos.length; i++) {
      if (r() < rest) continue;
      d += Math.round((r() - 0.5) * span); d = U.clamp(d, -3, 9);
      const len = (pos[i + 1] ?? steps) - pos[i];
      out.push([pos[i], d, Math.max(1, len)]);
    }
    return out;
  }
  const shift = (m, by) => m.map(([s, d, l]) => [s, d + by, l]);
  const at = (pat, s, fn) => { for (const p of pat) if (p[0] === s) fn(p[1], p[2]); };
  const low = m => m < 36 ? m + 12 : m;      // keep bass notes where a small speaker still says something

  // ---------- the recipes ----------
  // play(c): c.s = step in bar, c.bar, c.phrase, c.t = time, c.sd = step seconds, c.v = weight·volume,
  // c.r = this recipe's random, c.st = this recipe's state, c.e = energy 0..1 (slowly wandering)
  const REC = {
    // ---- DOWNTOWN: jazz-funk break. A broken beat, a slap bass riff, Rhodes stabs, scratch guitar,
    //      a horn hook that comes back, a vibes solo, a stop-time fill every 8 bars.
    business: {
      bpm: 104, beats: 4, sub: 4, swing: 0.14, root: 62, mode: 'dorian', rev: 0.22, dly: 0.2,
      moods: ['dorian', 'dorian', 'mixolydian'], nightTempo: 0.08, nightGain: 0.9,
      prog: [[0], [0], [3], [3], [0], [0], [6], [4]],            // Dm9 – G13 – Dm9 – Cmaj7 Am7
      BA: [[0, 0, 3], [3, 7, 1], [6, 4, 2], [8, 6, 1], [10, 7, 2], [14, 4, 1], [15, 6, 1]],
      BB: [[0, 0, 2], [3, 0, 1], [4, 7, 1], [7, 6, 1], [8, 4, 2], [10, 2, 1], [12, 0, 2], [14, -1, 2]],
      HK: [[[2, 4, 1], [3, 6, 1], [4, 7, 2], [7, 6, 1], [10, 4, 3]], [[2, 4, 1], [3, 6, 1], [4, 7, 2], [7, 8, 1], [8, 9, 1], [10, 7, 4]]],
      play(c) {
        const { s, t, sd, v, r, st, e, bar } = c, b16 = bar % 16, fill = bar % 8 === 7 && s >= 8, brk = b16 === 15;
        if (!st.solo || c.newPhrase) st.solo = motif(r, 16, 6, 3, 0.2);
        st.sec = brk ? 'stop-time' : b16 < 4 ? 'groove' : b16 < 8 ? 'horn hook' : b16 < 12 ? 'vibes solo' : 'horns again';
        if (!fill) {
          if ((bar % 2 ? [0, 6, 10, 11] : [0, 3, 10]).includes(s)) I.kick(t, v * 0.8, musicOut, 125, 50, 0.22);
          if (s === 4 || s === 12) I.snare(t, v * (0.6 - c.night * 0.2));
          if ((s === 7 || s === 9 || s === 15) && e > 0.3) I.brush(t, v * 0.45);
          if (s % 2 === 0) I.hat(t, v * (s % 4 === 2 ? 0.5 : 0.3), s === 14 && bar % 2 === 1); else if (e > 0.6) I.shaker(t, v * 0.5);
        } else {
          if (s === 8) I.kick(t, v * 0.8, musicOut, 125, 50, 0.22);
          if (s >= 9 && s < 12) I.conga(t, [300, 300, 230][s - 9], v * 0.6);
          if (s >= 12) I.snare(t, v * (0.25 + (s - 12) * 0.1));
        }
        if (!(brk && s >= 4)) at(bar % 2 ? this.BB : this.BA, s, (d, l) => I.ebass(t, low(deg(H.deg + d, -2)), l * sd * 0.9, v * 0.9, musicOut, d === 7));
        if ((bar % 2 ? [3, 10] : [0, 7]).includes(s) && !(brk && s > 0)) I.ep(t, chord(4, 0), sd * (s === 0 ? 3 : 1.4), v * 0.85);
        if (e > 0.35 && !brk && c.night < 0.6 && [2, 5, 6, 9, 13, 14].includes(s)) { const ct = chord(4, 0); I.chop(t, [ct[2], ct[3]], v * 0.5, 0.06, 1.2); }
        if (c.tune !== false && ((b16 >= 4 && b16 < 8) || (b16 >= 12 && b16 < 15) || c.listen > 0.5)) at(this.HK[bar % 2], s, (d, l) => I.brass(t, [deg(d, 0), deg(d - 2, 0), deg(d, -1)], l * sd * 0.85, v));
        if (c.tune !== false && b16 >= 8 && b16 < 12) at(st.solo, s, (d) => I.vibes(t, nearest(deg(d, 1), chord(4, 1)), v * 0.7));
      }
    },
    // ---- FOREST PARK: five under the trees. 5/4 counted 3+2, a fingerpicked guitar, a clarinet tune
    //      that a flute answers, a kalimba wandering in between.
    park: {
      bpm: 108, beats: 5, sub: 2, swing: 0, root: 64, mode: 'dorian', rev: 0.45, dly: 0.2,
      moods: ['dorian', 'aeolian', 'dorian', 'mixolydian'], nightTempo: 0.08, nightGain: 0.9,
      prog: [[0], [3], [0], [3], [6], [3], [4], [0]],
      MEL: [
        [[0, 4, 3], [3, 7, 2], [5, 6, 1], [6, 4, 4]], [[0, 5, 3], [3, 4, 1], [4, 3, 2], [6, 2, 2], [8, 3, 2]],
        [[0, 4, 3], [3, 7, 2], [5, 8, 1], [6, 9, 4]], [[0, 8, 2], [2, 7, 1], [3, 5, 3], [6, 4, 4]],
        [[0, 8, 3], [3, 10, 2], [5, 8, 1], [6, 6, 4]], [[0, 7, 3], [3, 5, 1], [4, 3, 2], [6, 5, 4]],
        [[0, 6, 3], [3, 4, 2], [5, 6, 1], [6, 8, 4]], [[0, 9, 2], [2, 8, 1], [3, 7, 7]]],
      PK: [-1, 2, 1, 2, 3, 2, -2, 2, 3, 1],
      play(c) {
        const { s, t, sd, v, r, st, e, bar } = c, b8 = bar % 8, b16 = bar % 16;
        if (!st.im || c.newPhrase) st.im = motif(r, 10, 4, 3, 0.3);
        st.sec = b16 < 4 ? 'clarinet tune' : b8 >= 4 ? 'flute answer' : 'kalimba wanders';
        if (s === 0) I.frame(t, v * 0.55); if (s === 6) I.rim(t, v * 0.5);
        I.shaker(t, v * ([0, 3, 6, 8].includes(s) ? 0.7 : 0.35));
        if (e > 0.4 && (s === 3 || s === 8 || s === 9)) I.conga(t, s === 9 ? 300 : 230, v * 0.4);
        const ct = chord(4, 0), k = this.PK[s];
        I.pluck(t, k === -1 ? deg(H.deg, -1) : k === -2 ? deg(H.deg + 4, -1) : ct[k], v * (s === 0 || s === 6 ? 0.8 : 0.5), musicOut, 0.7);
        if (s === 0) I.upright(t, low(deg(H.deg, -2)), sd * 5, v * 0.9);
        if (s === 6) I.upright(t, low(deg(H.deg + 4, -2)), sd * 3, v * 0.7);
        if (s === 9 && bar % 2 === 1) I.upright(t, low(deg(c.nextDeg - 1, -2)), sd, v * 0.55);
        if (c.tune !== false && (e > 0.25 || c.listen > 0.5)) {
          if (b16 < 4) at(this.MEL[b8], s, (d, l) => I.clar(t, deg(d, 0), l * sd * 0.95, v));
          else if (b8 >= 4) at(this.MEL[b8], s, (d, l) => I.flute(t, deg(d, 0), l * sd * 0.95, v * 0.9));
          else at(st.im, s, (d) => I.kalimba(t, nearest(deg(d, 1), chord(3, 1)), v * 0.7));
        }
        if (s === 0 && bar % 4 === 0) I.drone(t, deg(0, -2), sd * 36, v * 0.4);
        if (r() < 0.012) { const m = deg(7 + Math.floor(r() * 5), 1); I.flute(t, m, 0.08, v * 0.5); I.flute(t + 0.09, m + 2, 0.08, v * 0.4); }
      }
    },
    // ---- MARKET: highlife. Two guitars that lock together, a clave bell, congas, organ on the offbeat,
    //      horns in thirds, voices calling; every 16 bars the band drops out and the percussion carries it.
    market: {
      bpm: 112, beats: 4, sub: 4, swing: 0.06, root: 57, mode: 'major', rev: 0.18, dly: 0.15,
      moods: ['major', 'mixolydian'], nightTempo: 0.1, nightGain: 0.55,
      prog: [[0], [3], [0], [4]],
      G1: { 0: 2, 2: 4, 3: 7, 5: 4, 6: 2, 8: 4, 10: 7, 11: 9, 13: 7, 14: 4 }, G2: { 1: 0, 4: 4, 7: 0, 9: 2, 12: 4, 15: 0 },
      BS: [[0, 0, 3], [4, 2, 1], [6, 4, 2], [10, 7, 1], [11, 4, 1], [12, 2, 2], [14, 1, 2]],
      HN: [[[0, 4, 2], [3, 5, 1], [4, 7, 2], [7, 5, 1], [8, 4, 2], [11, 2, 3]], [[0, 4, 2], [3, 5, 1], [4, 6, 2], [7, 8, 1], [8, 6, 4]]],
      play(c) {
        const { s, t, sd, v, r, st, e, bar } = c, b4 = bar % 4, brk = bar % 16 === 15 && s >= 8;
        st.sec = bar % 16 === 15 ? 'percussion break' : b4 >= 2 ? 'horn riff' : 'guitars';
        if ([0, 3, 6, 10, 12].includes(s)) { const lo = s === 3 || s === 10; I.agogo(t, !lo, v * 0.5, musicOut, deg(lo ? 0 : 4, 2)); }
        I.shaker(t, v * (s % 4 === 2 ? 0.7 : s % 2 ? 0.3 : 0.45));
        if (s === 6 || s === 7) I.conga(t, 330, v * 0.5); if (s === 14 || s === 15) I.conga(t, 250, v * 0.5);
        if ((s === 2 || s === 10) && e > 0.4) I.tek(t, v * 0.4);
        if (s in this.G1) I.chop(t, [deg(H.deg + this.G1[s], 0)], v * 0.9, 0.16, 1.1, musicOut, 0.2);
        if (brk) { if (s >= 12) I.snare(t, v * (0.25 + (s - 12) * 0.1)); return; }
        if (s === 0 || s === 10 || (s === 7 && bar % 2 === 1)) I.kick(t, v * 0.75, musicOut, 120, 50, 0.2);
        if (s === 4 || s === 12) I.rim(t, v * 0.8);
        if (s === 15 && e > 0.5) I.snare(t, v * 0.25);
        if (s % 4 === 2) I.hat(t, v * 0.45, true);
        if (e > 0.3 && s in this.G2) I.chop(t, [deg(H.deg + this.G2[s], -1)], v * 0.6, 0.08, 0.6, musicOut, 0);
        at(this.BS, s, (d, l) => I.ebass(t, low(deg(H.deg + d, -2)), l * sd * 0.9, v * 0.9));
        if (s === 2 || s === 10 || (s === 7 && bar % 2 === 1)) I.organ(t, chord(3, 0), sd * 0.8, v * 0.9);
        if (c.tune !== false && b4 >= 2 && (e > 0.35 || c.listen > 0.5)) at(this.HN[b4 - 2], s, (d, l) => I.brass(t, [deg(d, 0), deg(d - 2, 0)], l * sd * 0.9, v));
        if (c.tune !== false && bar % 8 === 5 && e > 0.45 && c.night < 0.5 && (s === 8 || s === 11 || s === 14)) I.vox(t, deg([7, 5, 3][(s - 8) / 3], 0), v * 0.55, 'oea'[(s - 8) / 3], musicOut, sd * 2);
      }
    },
    // ---- CANALS: dub with an arrangement. One drop, a bass line that sings, organ bubble, a melodica theme
    //      (the trumpet joins the second time), and four bars where everything falls away into echo.
    canals: {
      bpm: 80, beats: 4, sub: 4, swing: 0.16, root: 55, mode: 'aeolian', rev: 0.35, dly: 0.55,
      moods: ['aeolian', 'dorian'], nightTempo: 0.08, nightGain: 1,
      prog: [[0], [6], [0], [3]],                                  // Gm – F – Gm – Cm
      B1: [[0, 0, 3], [3, 0, 1], [6, 2, 2], [8, 4, 2], [11, 2, 1], [12, 0, 2], [14, -1, 2]],
      B2: [[0, 0, 2], [2, 0, 1], [4, 4, 2], [6, 2, 2], [10, 0, 3], [14, 4, 1], [15, 2, 1]],
      TH: [[[0, 4, 4], [6, 2, 2], [8, 4, 2], [10, 3, 1], [11, 2, 5]], [[0, 3, 4], [6, 1, 2], [8, 3, 6]],
        [[0, 4, 4], [6, 7, 2], [8, 6, 2], [10, 4, 1], [11, 2, 5]], [[0, 3, 4], [6, 5, 2], [8, 4, 8]]],
      play(c) {
        const { s, t, sd, v, r, st, e, bar } = c, b16 = bar % 16, drop = b16 >= 8 && b16 < 12, b4 = bar % 4;
        st.sec = drop ? 'dub drop' : bar % 8 >= 4 ? (b16 >= 12 ? 'theme + trumpet' : 'melodica theme') : 'riddim';
        if (s === 8) { I.kick(t, v * 0.9, musicOut, 110, 45, 0.4); I.rim(t, v * 0.85); }
        if (bar % 8 === 7 && s >= 12) I.conga(t, [520, 520, 400, 330][s - 12], v * 0.6);
        if (s % 2 === 0) I.hat(t, v * (s % 4 === 2 ? 0.4 : 0.22)); else if (!drop && (s === 3 || s === 11)) I.hat(t, v * 0.15);
        if (s === 14 && bar % 2 === 1) I.hat(t, v * 0.4, true);
        if (s === 13 && bar % 2 === 0 && e > 0.4) I.rim(t, v * 0.35);
        at(bar % 2 ? this.B2 : this.B1, s, (d, l) => { const m = low(deg(H.deg + d, -2)); I.sub(t, m, l * sd * 0.95, v * 0.8); I.ebass(t, m + 12, l * sd * 0.8, v * 0.3); });
        if (!drop) {
          if (s === 4 || s === 12) I.chop(t, chord(3, 0), v, 0.11, 0.8, musicOut, 0.45);
          if (e > 0.3 && s % 4 >= 2) I.organ(t, chord(3, 0), sd * 0.55, v * (s % 4 === 2 ? 0.7 : 0.4));
          if (c.tune !== false && bar % 8 >= 4) at(this.TH[b4], s, (d, l) => { I.melodica(t, deg(d, 0), l * sd * 0.95, v * 0.85); if (b16 >= 12) I.trumpet(t, deg(d, -1), l * sd * 0.9, v * 0.6); });
        } else {
          if ((b16 === 8 && s === 4) || (b16 === 10 && s === 12)) I.chop(t, chord(3, 0), v * 1.2, 0.14, 1, musicOut, 1.0);
          if (b16 === 11 && s === 8) I.whistle(t, deg(4, 1), deg(7, 1), sd * 6, v * 0.6);
          if (r() < 0.04) I.metal(t, deg(4, 1), v * 0.3, musicOut, 0.8);
        }
      }
    },
    // ---- OLD TOWN: manouche swing. Guitar chords on every beat ("la pompe"), a two-feel bass that starts
    //      walking, a clarinet tune; the second time round the accordion and glockenspiel take it.
    oldtown: {
      bpm: 116, beats: 4, sub: 3, swing: 0, root: 57, mode: 'harmonic', rev: 0.25, dly: 0.1,
      moods: ['harmonic', 'harmonic', 'major'], nightTempo: 0.1, nightGain: 0.85,
      prog: [[0], [0], [3], [3], [4], [4], [0], [4]],              // Am – Dm – E7 – Am E7
      MEL: [
        [[0, 4, 2], [2, 7, 1], [3, 9, 3], [6, 7, 2], [8, 4, 1], [9, 2, 3]], [[0, 4, 6], [8, 2, 1], [9, 3, 2], [11, 4, 1]],
        [[0, 5, 2], [2, 7, 1], [3, 10, 3], [6, 7, 2], [8, 5, 1], [9, 3, 3]], [[0, 5, 6], [8, 3, 1], [9, 4, 2], [11, 5, 1]],
        [[0, 6, 2], [2, 8, 1], [3, 10, 3], [6, 8, 2], [8, 6, 1], [9, 4, 3]], [[0, 5, 2], [2, 4, 1], [3, 6, 2], [5, 8, 1], [6, 10, 3], [9, 9, 3]],
        [[0, 7, 6], [8, 4, 1], [9, 2, 2], [11, 0, 1]], [[0, 1, 2], [2, 4, 1], [3, 6, 6]]],
      play(c) {
        const { s, t, sd, v, r, st, e, bar } = c, b8 = bar % 8, b16 = bar % 16, walk = b8 >= 6 || b16 >= 8;
        st.sec = b16 < 8 ? 'clarinet tune' : 'accordion + glockenspiel';
        const ct = chord(H.deg === 4 ? 4 : 3, 0);
        if (s % 3 === 0) { const back = s === 3 || s === 9; I.chop(t, ct, v * (back ? 1 : 0.6), back ? 0.07 : 0.17, back ? 1.1 : 0.7, musicOut, 0.05); }
        if (s === 11 && e > 0.4) I.chop(t, ct, v * 0.3, 0.04, 1.2, musicOut, 0);
        if (s === 0) I.upright(t, low(deg(H.deg, -2)), sd * (walk ? 2.8 : 5), v * 0.9);
        if (s === 6) I.upright(t, low(deg(H.deg + 4, -2)), sd * (walk ? 2.8 : 5), v * 0.8);
        if (walk && s === 3) I.upright(t, low(deg(H.deg + 2, -2)), sd * 2.8, v * 0.75);
        if (walk && s === 9) I.upright(t, low(deg(c.nextDeg, -2)) - 1, sd * 2.8, v * 0.75);
        if (s % 3 === 0) I.brush(t, v * (s === 3 || s === 9 ? 0.5 : 0.3), musicOut, s === 0 || s === 6);
        if (s === 2 || s === 8) I.brush(t, v * 0.25);
        if (c.tune !== false && (e > 0.2 || c.listen > 0.5)) at(this.MEL[b8], s, (d, l) => {
          if (b16 < 8) I.clar(t, deg(d, 0), l * sd * 0.92, v);
          else { I.accordion(t, [deg(d, 0)], l * sd * 0.92, v * 1.3); if (l >= 2) I.glock(t, deg(d, 0), v * 0.6); }
        });
        if (b16 < 8 && e > 0.5 && s === 0) I.accordion(t, ct, sd * 10, v * 0.45);
      }
    },
    // ---- DOCKS: electro breaks with a real arc over 32 bars: groove, the arpeggio comes in (in threes
    //      against the four), breakdown, snare build, drop with chord stabs and chopped voices.
    docks: {
      bpm: 126, beats: 4, sub: 4, swing: 0.04, root: 52, mode: 'phrygian', rev: 0.2, dly: 0.32,
      moods: ['phrygian', 'phrygian', 'aeolian'], nightTempo: -0.02, nightGain: 1.3, nightDark: false,
      prog: [[0], [0], [5], [6], [0], [0], [5], [3]],              // Em – C – Dm – Em – C – Am
      BS: [[0, 0, 1], [3, 0, 1], [6, 7, 1], [8, 0, 2], [11, 0, 1], [14, 6, 1], [15, 7, 1]],
      play(c) {
        const { s, t, sd, v, r, st, e, bar, idx } = c, b32 = bar % 32, intro = b32 < 8, down = b32 >= 16 && b32 < 24, drop = b32 >= 24, build = b32 === 23;
        if (!st.metal) st.metal = euclid(3, 7, 2);
        st.sec = intro ? 'groove' : b32 < 16 ? 'arpeggio in' : build ? 'build' : down ? 'breakdown' : 'drop';
        if (!down) {
          if ([0, 6, 10].includes(s) || (s === 13 && bar % 4 === 3)) I.kick(t, v * 0.95);
          if (s === 4 || s === 12) { I.clap(t, v * 0.45); I.snare(t, v * 0.4); }
          I.hat(t, v * (s % 4 === 2 ? 0.5 : s % 2 ? 0.18 : 0.28), s === 14 && bar % 2 === 1);
          at(this.BS, s, (d, l) => I.ebass(t, low(deg(H.deg + d, -2)), l * sd * 0.85, v * 0.85, musicOut, d >= 6));
        } else {
          if (s % 4 === 2) I.hat(t, v * 0.3, true);
          if (s === 0) I.sub(t, low(deg(H.deg, -2)), sd * 14, v * 0.6);
          if (s === 0 && bar % 2 === 0) I.pad(t, chord(4, 0), sd * 30, v * 0.9, musicOut, 1 + (b32 - 16) / 4);
          if (build && (s >= 8 || s % 2 === 0)) I.snare(t, v * (0.15 + s * 0.035));
        }
        if (st.metal[idx % 7]) I.clank(t, v * 0.45);
        if (!intro) { const ct = chord(4, 0), x = down ? (b32 - 16 + s / 16) / 8 : drop ? 0.8 : 0.35; I.seq(t, ct[[0, 2, 1, 3, 2, 1][idx % 6]] + (s >= 12 ? 12 : 0), sd * 0.8, v * (0.6 + 0.3 * x), musicOut, 500 + 2600 * x); }
        if (drop || (b32 >= 8 && b32 < 16 && e > 0.6)) { if (bar % 2 === 0 ? (s === 3 || s === 11) : s === 6) I.skank(t, chord(4, 0), v * 0.9); }
        if (c.tune !== false && drop && bar % 2 === 1 && e > 0.3) { if (s === 13) I.vox(t, deg(4, 0), v * 0.5, 'e', musicOut, sd * 0.9); if (s === 14) I.vox(t, deg(7, 0), v * 0.5, 'a', musicOut, sd * 1.5); }
        if (b32 === 24 && s === 0) I.metal(t, deg(0, 0), v * 0.6, musicOut, 2.2);
        if (c.night > 0.4 && !down && s % 4 === 2) I.sub(t, low(deg(H.deg, -2)), sd * 1.5, v * 0.6 * c.night);
      }
    },
    // ---- LAKESHORE: bossa-calypso on the beach. Bossa clave on the rim, nylon chords, a steel pan tune
    //      you can hum, then flute and vibes while the waves come in.
    lake: {
      bpm: 92, beats: 4, sub: 4, swing: 0.08, root: 53, mode: 'major', rev: 0.4, dly: 0.3,
      moods: ['major', 'major', 'mixolydian'], nightTempo: 0.08, nightGain: 1,
      prog: [[0], [5], [1], [4], [0], [5], [3], [4]],              // Fmaj7 – Dm7 – Gm7 – C7 – Fmaj7 – Dm7 – Bbmaj7 – C7
      MEL: [
        [[0, 4, 2], [3, 7, 2], [6, 9, 3], [10, 8, 2], [12, 7, 4]], [[0, 9, 3], [3, 7, 2], [6, 5, 4], [12, 7, 2], [14, 8, 2]],
        [[0, 10, 3], [3, 8, 2], [6, 7, 3], [10, 5, 2], [12, 5, 2], [14, 7, 2]], [[0, 8, 3], [3, 6, 2], [6, 4, 6], [14, 4, 1], [15, 6, 1]],
        [[0, 7, 3], [3, 9, 2], [6, 11, 3], [10, 9, 2], [12, 7, 4]], [[0, 12, 3], [3, 11, 2], [6, 9, 4], [12, 7, 2], [14, 5, 2]],
        [[0, 10, 3], [3, 9, 2], [6, 7, 3], [10, 5, 2], [12, 7, 4]], [[0, 8, 3], [3, 6, 3], [6, 4, 8]]],
      play(c) {
        const { s, t, sd, v, r, st, e, bar } = c, b8 = bar % 8, b16 = bar % 16;
        if (!st.im || c.newPhrase) st.im = motif(r, 16, 5, 3, 0.3);
        st.sec = b16 < 8 ? 'steel pan tune' : 'flute and vibes';
        if ([0, 3, 6, 10, 13].includes(s)) I.rim(t, v * 0.45);
        if (s === 0 || s === 8) I.softKick(t, v * 0.75); if ((s === 7 || s === 15) && e > 0.3) I.softKick(t, v * 0.4);
        I.shaker(t, v * (s % 4 === 0 ? 0.6 : s % 2 ? 0.3 : 0.45));
        if (e > 0.4 && (s === 4 || s === 11 || s === 12)) I.conga(t, s === 4 ? 320 : 250, v * 0.4);
        if ((bar % 2 ? [2, 6, 9, 12] : [0, 4, 7, 10, 14]).includes(s)) I.chop(t, chord(4, 0), v * 0.75, 0.26, 0.5, musicOut, 0.1);
        at([[0, 0, 3], [7, 4, 1], [8, 4, 3]], s, (d, l) => I.upright(t, low(deg(H.deg + d, -2)), l * sd, v * 0.85));
        if (s === 15) I.upright(t, low(deg(c.nextDeg, -2)), sd, v * 0.6);
        if (c.tune === false) ; else if (b16 < 8 || c.listen > 0.5) at(this.MEL[b8], s, (d) => I.steelpan(t, deg(d, 0), v * 0.9));
        else { if (s === 0 && bar % 2 === 0) I.flute(t, deg(H.deg + 2, 1), sd * 13, v * 0.7); at(st.im, s, (d) => I.vibes(t, nearest(deg(d, 1), chord(4, 1)), v * 0.55)); }
        if (s === 0 && bar % 2 === 0) I.pad(t, chord(4, 0), sd * 30, v * 0.55, musicOut, 0.9);
        if (s === 0 && bar % 4 === 3) I.waves(t, sd * 28, v);
      }
    },
    // ---- OBSERVATORY: star phases. Two mallet players on the same 12-step cell; one slips a step ahead
    //      every four bars, so the pattern keeps turning into a new one. A third line in 4 against the 3.
    obs: {
      bpm: 72, beats: 4, sub: 3, swing: 0, root: 65, mode: 'lydian', rev: 0.75, dly: 0.5,
      moods: ['lydian', 'major', 'lydian', 'dorian'], nightTempo: 0.05, nightGain: 1.1,
      prog: [[0], [0], [1], [1], [0], [0], [4], [4]],
      CELL: [0, null, 4, 7, null, 2, 4, null, 9, 7, null, 4],
      play(c) {
        const { s, t, sd, v, r, st, e, bar } = c, ph = Math.floor(bar / 4) % 12;
        st.sec = ph ? 'second player ' + ph + (ph === 1 ? ' step ahead' : ' steps ahead') : 'two players together';
        const a = this.CELL[s], b = this.CELL[(s + ph) % 12];
        if (a != null) I.marimba(t, deg(H.deg + a, 0), v * (s === 0 ? 0.8 : 0.55) * (c.part === 'B' ? 0.6 : 1));
        if (b != null && bar % 48 >= 2 && c.part !== 'B') I.kalimba(t, fold(deg(H.deg + b, 1), 86), v * 0.5);
        if (s % 4 === 0 && e > 0.4) I.glock(t, deg(H.deg + [4, 7, 9][(bar + s / 4) % 3], 0), v * 0.4);
        if (s === 0 && bar % 2 === 0) { I.choir(t, chord(3, 0), sd * 22, v * 0.5); I.drone(t, deg(H.deg, -1), sd * 22, v * 0.55); }
        if (s === 0) I.sub(t, deg(H.deg, -2), sd * 8, v * 0.45);
        if ((e > 0.5 || c.night > 0.4) && s % 2 === 0) I.seq(t, chord(4, -1)[[0, 1, 2, 3, 2, 1][s / 2]], sd * 1.6, v * 0.5, musicOut, 800 + 500 * Math.sin(bar * 0.4));
        if (r() < 0.04) I.bell(t + r() * sd, deg(Math.floor(r() * 9), 1), v * (0.2 + r() * 0.3), musicOut, 3.2);
      }
    },
    // ---- LIDO: a surf ballad, for lying by the pool. A major key, a slow beat with a rim instead of a snare; a soft
    //      guitar with its arm gently rocking sings the tune over its own rolled chords; the vibes answer it.
    lido: {
      bpm: 96, beats: 4, sub: 4, swing: 0.1, root: 57, mode: 'major', rev: 0.6, dly: 0.25,
      moods: ['major', 'major', 'lydian'], nightTempo: 0.08, nightGain: 1,
      prog: [[0], [2], [3], [3], [0], [5], [1], [4]],               // A – C♯m – D – D – A – F♯m – Bm – E
      MEL: [
        [[2, 4, 2], [4, 6, 2], [6, 7, 6], [12, 6, 2], [14, 4, 2]], [[0, 6, 9], [10, 4, 2], [12, 2, 4]], [[2, 3, 2], [4, 5, 2], [6, 7, 6], [12, 8, 2], [14, 7, 2]], [[0, 5, 11], [12, 4, 4]],
        [[2, 4, 2], [4, 6, 2], [6, 7, 6], [12, 8, 2], [14, 9, 2]], [[0, 9, 6], [6, 7, 2], [8, 5, 8]], [[2, 8, 2], [4, 7, 2], [6, 5, 4], [10, 3, 6]], [[0, 4, 4], [4, 3, 2], [6, 1, 9]]],
      VB: [[[4, 7, 2], [6, 9, 4], [12, 8, 4]], [[4, 6, 2], [6, 8, 6]], [[4, 7, 2], [6, 9, 2], [8, 10, 6]], [[6, 7, 2], [8, 5, 6]]],
      play(c) {
        const { s, t, sd, v, r, st, bar } = c, b8 = bar % 8, b16 = bar % 16, rest = b16 >= 8 && b16 < 12, ct = chord(4, 0);
        st.sec = rest ? 'vibes by the pool' : b16 >= 12 ? 'guitar and vibes' : 'guitar tune';
        if (s === 0 || (s === 10 && bar % 2)) I.softKick(t, v * 0.7);
        if (s === 4 || s === 12) I.rim(t, v * 0.45);
        if (s % 2 === 0) I.shaker(t, v * (s % 8 === 4 ? 0.7 : 0.4)); if (s === 8 && bar % 4 === 3) I.brush(t, v * 0.5, musicOut, true);
        at(bar % 2 ? [[0, 0, 6], [8, 4, 6]] : [[0, 0, 6], [6, 4, 2], [8, 0, 6]], s, (d, l) => I.ebass(t, low(deg(H.deg + d, -2)), l * sd * 0.95, v * 0.6));
        if (s === 0) I.organ(t, chord(3, 0), sd * 15, v * 0.4);
        // (the chord, rolled slowly up and down)
        if (s % 2 === 0) I.pluck(t, [ct[0], ct[1], ct[2], ct[3], ct[2], ct[1], ct[2], ct[3]][s / 2], v * (s % 8 ? 0.36 : 0.48), musicOut, 0.6);
        if (c.tune !== false && !rest) at(this.MEL[b8], s, (d, l) => { I.twang(t, deg(d, 0), l * sd * 1.02, v * 0.8, musicOut, 0.5); if (b16 >= 12) I.vibes(t, deg(d - 2, 0), v * 0.4, musicOut, l * sd + 0.4); });
        if (c.tune !== false && rest) at(this.VB[b16 % 4], s, (d, l) => I.vibes(t, deg(d, 0), v * 0.65, musicOut, l * sd + 0.6));
        if (s === 0 && bar % 8 === 0) I.waves(t, sd * 28, v * 0.8);
      }
    },
    // ---- THE ISLE: an old dance in twelve-eight for the castle's court. A recorder's tune over a harp and a drone;
    //      a fiddle joins it the second time round, with the frame drum and a tambourine.
    // An estampie, the dance of the 1300s: short strains, each played twice, the first time with an open ending (it stops on
    // the second degree), then with a closed one (home). No chords: a drone, and voices a fifth apart
    isle: {
      bpm: 92, beats: 4, sub: 3, swing: 0, root: 62, mode: 'dorian', rev: 0.7, dly: 0.12,
      moods: ['dorian', 'dorian', 'mixolydian'], nightTempo: 0.2, nightGain: 1,
      prog: [[0], [0], [0], [6], [0], [0], [0], [0]],
      OPEN: [[0, 2, 2], [2, 3, 1], [3, 2, 2], [5, 0, 1], [6, 1, 5]], CLOSED: [[0, 2, 2], [2, 1, 1], [3, 0, 2], [5, -1, 1], [6, 0, 5]],
      ST: [
        [[[0, 0, 2], [2, 1, 1], [3, 2, 2], [5, 1, 1], [6, 0, 2], [8, -1, 1], [9, 0, 3]], [[0, 4, 2], [2, 3, 1], [3, 4, 2], [5, 5, 1], [6, 6, 2], [8, 5, 1], [9, 4, 3]], [[0, 4, 1], [1, 5, 1], [2, 4, 1], [3, 3, 2], [5, 2, 1], [6, 3, 1], [7, 4, 1], [8, 3, 1], [9, 2, 2], [11, 1, 1]]],
        [[[0, 7, 3], [3, 7, 2], [5, 6, 1], [6, 7, 2], [8, 8, 1], [9, 7, 3]], [[0, 6, 2], [2, 7, 1], [3, 6, 2], [5, 5, 1], [6, 4, 3], [9, 4, 2], [11, 5, 1]], [[0, 6, 1], [1, 5, 1], [2, 4, 1], [3, 5, 1], [4, 4, 1], [5, 3, 1], [6, 4, 1], [7, 3, 1], [8, 2, 1], [9, 3, 2], [11, 1, 1]]]],
      play(c) {
        const { s, t, sd, v, st, e, bar } = c, b16 = bar % 16, loud = b16 >= 8, b4 = b16 % 4, again = b16 % 8 >= 4, L = b4 === 3 ? (again ? this.CLOSED : this.OPEN) : this.ST[loud ? 1 : 0][b4];
        st.sec = loud ? 'shawm and rebec' : 'recorder and psaltery';
        if (s === 0 && bar % 2 === 0) I.hurdy(t, [deg(0, -1), deg(4, -1), deg(0, 0)], sd * 24.1, v * 0.5);
        // (long, short, long, short: the wheel's jerks)
        const jerk = [1, 0, 0.45, 0.7, 0, 0.45, 0.9, 0, 0.45, 0.7, 0, 0.5][s]; if (jerk && (loud || (again && s % 3 === 0))) I.trompette(t, deg(0, 0), sd * (s % 3 ? 0.8 : 1.4), v * jerk * (loud ? 0.5 : 0.35));
        if (s === 0 || s === 6) I.pluck(t, deg(s ? 4 : 0, -1), v * 0.6); if (s === 3 || s === 9) I.pluck(t, deg(s === 3 ? 4 : 7, -1), v * 0.4);
        const dr = [1, 0, 0, 0.4, 0, 0.5, 0.85, 0, 0, 0.45, 0.35, 0.5][s]; if (dr && (loud || e > 0.5)) { I.frame(t, v * dr * (loud ? 1 : 0.7)); if (loud && s % 3 === 0) I.tamb(t, v * dr * 0.45); }
        if (c.tune !== false) at(L, s, (d, l) => {
          const D = l * sd * 0.93, grace = l >= 2 && s % 6 === 0 && (bar + s) % 4 !== 1, g = grace ? 0.055 : 0;      // (a finger flicked on the note above)
          if (!loud) { if (grace) I.recorder(t, deg(d + 1, 1), 0.06, v * 0.6); I.recorder(t + g, deg(d, 1), D - g, v * 0.9); I.psalt(t, deg(d, 0), v * (again ? 0.8 : 0.6)); if (again && l > 1) I.psalt(t + 0.02, deg(d - 4, 0), v * 0.4); }
          else { if (grace) I.shawm(t, deg(d + 1, 0), 0.06, v * 0.7); I.shawm(t + g, deg(d, 0), D - g, v * 0.9); I.rebec(t, deg(d - 4, 0), D, v * 0.7); if (again) I.recorder(t, deg(d, 1), D, v * 0.45); }
        });
        if (s === 0 && bar % 8 === 7) I.waves(t, sd * 20, v * 0.5);
      }
    },
  };
  for (const k in REC) { REC[k].key = k; REC[k].st = {}; REC[k].r = U.rng(k.length * 977 + 13); REC[k].e = 0.5; REC[k].f = 1; REC[k].w = 0; REC[k].lv = { business: 0.86, market: 0.86, lido: 0.84, docks: 0.92, obs: 1.15, lake: 1.1, isle: 1.12 }[k] || 1; }

  // ---------- hidden spots: local changes to the music ----------
  const SPOTS = {
    // frogs in the reeds: little croaks on the offbeats, a chorus at night
    frogs: (c, w) => { if (typeof WX !== 'undefined' && WX.S.white > 0.3) return; if (c.ds % 2 === 1 && Math.random() < 0.2 + R.night * 0.45) I.croak(c.t, deg([0, 4, 2][c.idx % 3], -1), w * (0.5 + R.night * 0.5)); },
    gondolaride: (c, w) => {
      const alt = U.clamp((R.alt || 0) / 40, 0, 1);
      if (c.ds === 0 && c.idx % 16 === 0) I.pad(c.t, chord(3, alt > 0.5 ? 1 : 0), c.dsd * 16, w * 1.2, musicOut, 0.8 + alt * 2);
      if (c.ds === 2 && Math.random() < 0.3 + alt * 0.4) I.bell(c.t, deg(Math.floor(Math.random() * 7), 1 + Math.round(alt)), w * 0.25, musicOut, 2.5);
    },
    // the radio dishes: another district's music comes in, with static
    radio: (c, w) => { I.crackle(c.t, w * 1.2); if (Math.random() < 0.3) I.crackle(c.t + c.dsd / 2, w); },
    // the crag: wind on the rock, an alphorn's slow call somewhere below, a cowbell now and then
    march: (c, w) => EV.march(c, w),
    rink: (c, w) => EV.rink(c, w),
    salon: (c, w) => EV.salon(c, w),
    fair: (c, w) => EV.fair(c, w),
    underground: (c, w) => EV.underground(c, w), arcade: (c, w) => EV.arcade(c, w), cinema: (c, w) => EV.cinema(c, w), museum: (c, w) => EV.museum(c, w), diner: (c, w) => EV.diner(c, w), castle: (c, w) => EV.castle(c, w),
    // the trumpet in the roof garden, over the band; the crag: wind on the rock, an alphorn's call and the rock's answer, a cowbell
    rooftop: (c, w) => busk(c, w, 'roof'),
    crag: (c, w) => { if (c.ds === 0 && c.idx % 16 === 0) I.waves(c.t, c.dsd * 18, w * 0.55); busk(c, w, 'alphorn'); if (c.ds % 2 === 1 && Math.random() < 0.07) I.cowbell(c.t, w * (0.15 + Math.random() * 0.25)); },
    // buskers: a tune on their instrument, livelier when you sit and listen
    busk_trumpet: (c, w) => busk(c, w, 'trumpet'), busk_oud: (c, w) => busk(c, w, 'oud'), busk_accordion: (c, w) => busk(c, w, 'accordion'),
    busk_pan: (c, w) => busk(c, w, 'pan'), busk_flute: (c, w) => busk(c, w, 'flute'), busk_sax: (c, w) => busk(c, w, 'sax'),
    st: {}
  };

  // Every busker has a tune of their own: two strains of eight bars, made for the chords of the place they stand in.
  // A bar is `note:length …`, lengths in parts of a beat (u to the beat). A note is counted up the scale from the root of
  // the bar's chord (0 root, 2 third, 4 fifth, 7 octave), so a tune fits whatever strain, mood or hour the band is in;
  // chords above `piv` are taken from below, so the line keeps its height. lo: the lowest the scale's first note may be.
  const TUNES = {
    // the roof garden, downtown: one trumpet, late, looking out
    roof: { u: 4, lo: 62, piv: 3, bars: `4:6 2:2 3:2 4:6 | 6:4 4:4 2:4 r:4 | 7:3 6:1 4:4 2:2 4:2 r:4 | 8:6 7:2 4:4 r:4 | 4:1 5:1 6:2 8:6 7:2 r:4 | 6:3 4:1 2:4 1:2 2:2 r:4 | 4:2 6:2 9:4 8:2 6:2 r:4 | 4:10 r:6` },
    // the crag: an alphorn's open notes, with room for the echo
    alphorn: { u: 2, lo: 50, piv: 3, bars: `0:3 4:1 7:6 | 9:2 7:2 4:3 r:3 | 7:3 9:1 11:3 9:3 | 7:5 r:5 | 4:3 7:1 9:2 7:4 | 4:2 2:2 4:3 r:3 | 0:3 4:1 7:3 4:3 | 0:5 r:5` },
    // the canals, 80, minor: a slow song that sighs downwards and climbs once
    accordion: { u: 2, lo: 65, piv: 3, bars: `4:3 3:1 2:2 4:2 | 4:3 3:1 2:2 4:2 | 2:2 1:1 0:1 2:2 4:2 | 2:6 r:2 | 7:3 6:1 5:1 4:1 2:2 | 7:3 6:1 5:1 4:1 2:2 | 4:2 3:1 2:1 1:2 2:2 | -3:5 r:3
      | 4:1 6:1 7:3 8:1 9:2 | 9:3 8:1 7:2 4:2 | 7:2 6:1 4:1 6:2 4:2 | 4:3 2:1 0:4 | 2:2 4:1 2:1 7:3 4:1 | 4:2 2:1 4:1 7:3 6:1 | 4:1 2:1 1:1 2:1 4:2 2:2 | -3:6 r:2` },
    // downtown, 104, swung sixteenths: cool, late on the beat, room between the phrases
    sax: { u: 4, lo: 58, piv: 3, bars: `r:2 4:1 6:1 7:3 6:1 4:2 2:1 3:1 4:2 r:2 | 8:3 7:1 6:2 4:6 r:4 | r:2 2:1 4:1 6:3 8:1 6:2 4:1 5:1 4:2 r:2 | 2:3 1:1 0:2 -1:6 r:4
      | 4:1 6:1 7:1 9:1 8:3 7:1 6:2 4:2 r:4 | 2:3 4:1 3:2 2:1 1:1 0:4 r:4 | 4:2 2:1 4:1 6:3 4:1 2:2 1:2 2:4 | 7:3 6:1 4:2 2:1 1:1 2:4 r:4
      | 7:3 9:1 8:2 6:2 4:4 r:4 | r:2 4:1 3:1 4:2 6:2 7:2 6:1 4:1 2:2 r:2 | 9:3 8:1 7:2 6:2 4:4 r:4 | r:2 2:1 3:1 4:2 6:2 8:2 6:1 5:1 4:2 r:2
      | 4:1 6:1 7:1 8:1 9:4 7:2 6:2 r:4 | 4:2 5:1 4:1 2:2 1:2 0:6 r:2 | 6:3 4:1 2:2 4:2 1:2 2:2 r:4 | 4:1 5:1 6:2 8:4 r:8` },
    // the old square, 116, in triplets: a swing tune; the second strain goes up to call across the roofs
    trumpet: { u: 3, lo: 55, piv: 4, bars: `4:2 2:1 4:2 5:1 7:3 4:2 r:1 | 5:2 4:1 2:2 1:1 0:3 r:3 | 2:2 1:1 2:2 3:1 4:3 2:2 r:1 | 7:2 6:1 4:2 3:1 2:3 r:3
      | 2:2 4:1 6:2 4:1 7:3 6:2 r:1 | 4:2 3:1 2:2 1:1 0:3 r:3 | 2:1 3:1 4:1 7:2 5:1 4:3 2:2 r:1 | 4:2 2:1 4:2 6:1 7:3 r:3
      | 7:5 8:1 9:3 7:2 r:1 | 8:2 7:1 5:2 7:1 4:4 r:2 | 7:3 5:2 4:1 2:3 4:2 r:1 | 8:2 7:1 4:2 3:1 2:4 r:2
      | 4:2 5:1 6:2 7:1 8:3 6:2 r:1 | 7:2 6:1 4:2 2:1 4:4 r:2 | 9:2 8:1 7:2 5:1 4:2 2:1 0:2 r:1 | 0:2 2:1 4:5 r:4` },
    // the promenade, 92, major: a lilting calypso
    pan: { u: 4, lo: 64, piv: 3, bars: `4:3 2:3 4:2 5:2 4:2 r:4 | 4:3 2:3 4:2 5:2 4:2 r:4 | 2:3 4:3 2:2 1:2 0:2 r:4 | 2:2 4:2 6:2 4:6 r:4
      | 7:3 5:3 4:2 2:2 4:2 r:4 | 4:3 5:3 7:2 4:2 2:2 r:4 | 4:3 2:3 1:2 0:2 2:2 r:4 | 4:2 6:2 7:6 r:6
      | 0:2 2:2 4:2 7:4 5:2 4:4 | 4:2 2:2 4:2 7:4 4:2 2:4 | 0:2 2:2 4:2 6:4 4:2 2:4 | 1:2 2:2 4:6 r:6
      | 7:2 8:2 7:2 5:4 4:2 2:4 | 7:2 8:2 7:2 5:4 4:2 2:4 | 4:2 5:2 4:2 2:4 1:2 0:4 | 4:2 2:2 3:2 4:6 r:4` },
    // by the pond, 108, five beats to the bar (3 + 2): a country air
    flute: { u: 2, lo: 72, piv: 1, bars: `0:3 1:1 2:2 4:4 | 4:3 5:1 4:2 2:4 | 2:3 1:1 0:2 -1:1 0:1 2:2 | 6:2 5:1 4:5 r:2 | 4:3 5:1 4:2 2:4 | 7:3 6:1 4:2 2:4 | 4:2 2:2 4:2 6:4 | 2:2 1:2 0:4 r:2
      | 4:4 2:2 4:1 5:1 4:2 | 8:3 7:1 6:2 8:2 r:2 | 7:4 4:2 5:1 4:1 2:2 | 9:3 8:1 7:2 4:2 r:2 | 7:4 6:2 4:1 5:1 4:2 | 8:3 7:1 6:2 4:4 | 4:1 5:1 6:2 7:2 6:1 4:1 2:2 | 0:7 r:3` },
    // the market, 112: quick turns round each note, an open string on the first beat
    oud: { u: 4, lo: 55, piv: 3, low: 1, bars: `0:2 2:1 1:1 2:2 4:2 5:1 4:1 2:2 4:4 | 2:2 4:1 3:1 2:2 0:2 1:1 2:1 1:2 0:4 | 7:2 5:1 4:1 5:2 4:2 2:1 4:1 2:2 0:4 | 4:2 5:1 4:1 2:2 4:2 6:2 4:2 r:4
      | 4:1 5:1 7:2 8:1 7:1 5:2 4:2 5:1 4:1 2:4 | 4:1 5:1 4:2 2:1 1:1 0:2 2:2 4:2 r:4 | 4:2 2:1 1:1 2:2 0:2 -1:1 1:1 0:2 -3:4 | 2:2 4:2 7:2 6:1 4:1 2:4 r:4
      | 7:3 8:1 7:2 5:2 7:4 r:4 | 4:3 5:1 4:2 2:2 4:4 r:4 | 9:3 8:1 7:2 5:2 4:2 5:1 4:1 2:2 r:2 | 6:3 5:1 4:2 2:2 4:4 r:4
      | 0:1 2:1 4:2 5:1 4:1 2:2 4:2 7:2 r:4 | 7:2 5:1 4:1 2:2 4:2 0:4 r:4 | 4:1 5:1 4:1 2:1 1:2 2:2 0:2 1:1 2:1 4:4 | 4:2 2:2 1:2 2:2 0:4 r:4` },
    // the isle, 92, in triplets: an estampie, each half with an open and a closed ending
    lute: { u: 3, lo: 60, piv: 3, low: 1, bars: `4:2 5:1 4:2 2:1 3:2 4:1 2:3 | 0:2 1:1 2:2 3:1 4:3 r:3 | 7:2 6:1 4:2 5:1 4:2 3:1 2:3 | 4:2 3:1 2:2 1:1 2:3 r:3
      | 4:2 5:1 4:2 2:1 3:2 4:1 2:3 | 0:2 2:1 1:2 -1:1 0:3 r:3 | 7:2 8:1 7:2 6:1 4:2 5:1 4:3 | 2:2 1:1 0:2 -1:1 0:4 r:2
      | 7:3 4:2 5:1 6:2 5:1 4:3 | 2:2 3:1 4:2 2:1 1:3 r:3 | 7:2 8:1 9:2 8:1 7:2 6:1 4:3 | 7:2 6:1 4:2 2:1 4:3 r:3
      | 4:1 3:1 2:1 3:1 2:1 1:1 2:1 1:1 0:1 2:3 | 4:2 5:1 6:2 4:1 7:3 r:3 | 6:2 5:1 4:2 3:1 2:2 3:1 4:3 | 2:2 1:1 0:2 -1:1 0:4 r:2` },
  };
  for (const k in TUNES) { const T = TUNES[k]; T.bars = T.bars.split('|').map(b => { let at = 0; return b.trim().split(/\s+/).map(q => { const [n, l] = q.split(':'), e = [at, n === 'r' ? null : +n, +l]; at += +l; return e; }).filter(e => e[1] !== null); }); }
  const isLute = () => dom.key === 'isle';
  // the second time round, and when you sit and listen, the long notes get a grace note
  function busk(c, w, inst) {
    if (c.ds !== 0) return;
    const T = TUNES[inst === 'oud' && isLute() ? 'lute' : inst], beat = Math.floor(c.idx / 4) % dom.beats, bar = c.dbar % T.bars.length, B = c.dsd * 4;
    const d0 = H.deg > T.piv ? H.deg - 7 : H.deg; let oct = 0; while (H.root + 12 * oct < T.lo) oct++; while (H.root + 12 * (oct - 1) >= T.lo) oct--;
    if (Math.max(...T.bars[bar].map(q => deg(d0 + q[1], oct))) > 90) oct--;      // (nothing shrill)
    const fancy = R.listen > 0.5 || Math.floor(c.dbar / T.bars.length) % 2 === 1;
    if (T.low && beat === 0) I.pluck(c.t, H.root + (deg(H.deg) - H.root) % 12 - (T.lo > 58 ? 12 : 0), w * 0.5);
    for (const [s, n, l] of T.bars[bar]) {
      if (Math.floor(s / T.u) !== beat) continue;
      const f = s % T.u, m = deg(d0 + n, oct), sw = T.u === 4 && f % 2 ? (dom.swing || 0) * c.dsd : 0, long = l >= T.u * 1.5;
      let t = c.t + f / T.u * B + sw, dur = l / T.u * B * (long ? 0.94 : 0.88); const v = w * (f === 0 ? 1 : 0.86);
      const play = (t, m, dur, v) => {
        if (inst === 'trumpet') I.trumpet(t, m, dur, v * 0.9, musicOut, false); else if (inst === 'sax') I.sax(t, m, dur, v * 1.1); else if (inst === 'oud') I.pluck(t, m, v);
        else if (inst === 'accordion') I.accordion(t, [m], dur, v); else if (inst === 'pan') I.steelpan(t, m, v); else if (inst === 'roof') I.trumpet(t, m, dur, v, musicOut, false);
        else if (inst === 'alphorn') { I.brass(t, [m], dur, v); I.brass(t + B * 1.5, [m], dur, v * 0.32); I.brass(t + B * 3, [m], dur, v * 0.12); } else I.flute(t, m, dur, v);
      };
      if (fancy && long && f === 0 && inst !== 'trumpet' && inst !== 'pan' && inst !== 'alphorn' && inst !== 'roof') { const g = Math.min(0.09, B / 6); play(t, deg(d0 + n + 1, oct), g, v * 0.6); t += g; dur -= g; }
      play(t, m, dur, v);
      // a second voice for the accordion and the steel pan: a note of the chord, a third to a sixth under the long ones
      if (l >= T.u && (inst === 'accordion' || (inst === 'pan' && l >= 6))) { const k = [2, 3, 4, 5].find(k => [0, 2, 4].includes((((n - k) % 7) + 7) % 7)); if (k) { if (inst === 'pan') I.steelpan(t, deg(d0 + n - k, oct), v * 0.4); else I.accordion(t, [deg(d0 + n - k, oct)], dur, v * 0.5); } }
    }
  }

  // ---------- how your moves sound, district by district ----------
  // lead: the voice of grinds and runs · perc: texture under a grind · land · trick · push · bass
  const KIT = {
    business: {
      lead: (t, m, v) => I.vibes(t, m, v * 0.8, musicOut, 0.6),
      perc: (t, v, i) => i % 2 === 0 ? I.ride(t, v * 0.8) : I.brush(t, v * 0.6),
      land: (t, v) => { I.ep(t, chord(4, 0), 0.4, v * 1.1); I.kick(t, v * 0.4, musicOut, 110, 48, 0.22); },
      trick: (t, sd, v, n) => { const ct = chord(4, 1); for (let i = 0; i < 2 + Math.min(n, 4); i++) I.vibes(t + i * sd, ct[i % 4] + 12 * Math.floor(i / 4), v * 0.6, musicOut, 0.5); I.trumpet(t + sd * 3, ct[0], sd * 2, v * 0.55); },
      push: (t, v) => I.rim(t, v * 0.6),
      bass: (t, m, d, v) => I.upright(t, m, d, v),
    },
    park: {
      lead: (t, m, v) => I.marimba(t, m, v * 1.1),
      perc: (t, v) => I.shaker(t, v * 1.2),
      land: (t, v) => { I.frame(t, v * 0.8); I.kalimba(t, chord(1, 0)[0], v * 0.6); },
      trick: (t, sd, v, n) => { const ct = chord(4, 1); for (let i = 0; i < 2 + Math.min(n, 3); i++) I.flute(t + i * sd * 0.5, ct[i % 4] + 12, sd * 0.45, v * 0.55); },
      push: (t, v) => I.woodblock(t, deg(3, 1), v * 0.5),
      bass: (t, m, d, v) => I.sub(t, m, d, v * 0.8),
    },
    market: {
      lead: (t, m, v) => I.pluck(t, m, v, musicOut, 1.15),
      perc: (t, v, i) => i % 2 ? I.tek(t, v * 0.8) : I.shaker(t, v),
      land: (t, v) => { I.doum(t, v * 0.9); I.pluck(t, chord(1, 0)[0], v * 0.6); },
      trick: (t, sd, v, n) => { for (let i = 0; i < 3 + Math.min(n, 3); i++) I.pluck(t + i * sd * 0.66, deg(4 - i, 1), v * 0.6); if (n > 1) I.vox(t, deg(4, 0), v * 0.35, 'a', musicOut, sd * 2); },
      push: (t, v) => I.tek(t, v * 0.6),
      bass: (t, m, d, v) => I.sub(t, m, d, v * 0.8),
    },
    canals: {
      lead: (t, m, v, dur) => I.melodica(t, m, Math.min(0.7, (dur || 0.2) * 0.95), v * 0.9),
      perc: (t, v, i) => i % 2 ? I.skank(t, chord(3, 0), v * 0.8) : I.hat(t, v * 0.5),
      land: (t, v) => { I.kick(t, v * 0.6, musicOut, 110, 45, 0.4); I.rim(t, v * 0.7); },
      trick: (t, sd, v, n) => { I.skank(t, chord(3, 0), v); I.metal(t + sd * 2, deg(4, 1), v * 0.4, musicOut, 0.8); if (n > 1) I.melodica(t + sd, deg(7, 0), sd * 3, v * 0.6); },
      push: (t, v) => I.rim(t, v * 0.5),
      bass: (t, m, d, v) => I.sub(t, m, d, v),
    },
    oldtown: {
      lead: (t, m, v) => I.glock(t, m - 12, v * 0.9),
      perc: (t, v) => I.brush(t, v * 0.7),
      land: (t, v) => { I.accordion(t, chord(3, 0), 0.35, v * 1.1); I.upright(t, deg(0, -2), 0.4, v * 0.7); },
      trick: (t, sd, v, n) => { const ct = chord(3, 1); for (let i = 0; i < 3 + Math.min(n, 3); i++) I.glock(t + i * sd * 0.5, ct[i % 3] + 12 * Math.floor(i / 3) - 12, v * 0.6); },
      push: (t, v) => I.brush(t, v * 0.5),
      bass: (t, m, d, v) => I.upright(t, m, d, v),
    },
    docks: {
      lead: (t, m, v, dur) => I.acid(t, m - 12, Math.min(0.3, (dur || 0.12) * 0.9), v * 0.8, Math.random() < 0.3),
      perc: (t, v, i) => I.hat(t, v * 0.7, i % 4 === 2),
      land: (t, v) => { I.kick(t, v * 0.7); I.clap(t, v * 0.4); },
      trick: (t, sd, v, n) => { for (let i = 0; i < 2 + Math.min(n, 4); i++) I.metal(t + i * sd * 0.5, deg(i * 2, 0), v * 0.35, musicOut, 0.3); },
      push: (t, v) => I.hat(t, v * 0.5),
      bass: (t, m, d, v) => I.acid(t, m, d * 0.5, v * 0.6, true),
    },
    lake: {
      lead: (t, m, v) => I.steelpan(t, m, v * 0.85),
      perc: (t, v) => I.shaker(t, v * 0.8),
      land: (t, v) => { I.softKick(t, v * 0.7); I.steelpan(t, chord(1, 0)[0], v * 0.5); },
      trick: (t, sd, v, n) => { const ct = chord(4, 1); for (let i = 0; i < 3 + Math.min(n, 3); i++) I.steelpan(t + i * sd * 0.5, ct[i % 4], v * 0.55); },
      push: (t, v) => I.rim(t, v * 0.35),
      bass: (t, m, d, v) => I.sub(t, m, d, v * 0.7),
    },
    obs: {
      lead: (t, m, v) => I.bell(t, m, v * 0.7, musicOut, 1.4),
      perc: (t, v) => { if (Math.random() < 0.5) I.crackle(t, v * 2); },
      land: (t, v) => I.bell(t, deg(0, -1), v * 0.8, musicOut, 2.5),
      trick: (t, sd, v, n) => { const ct = chord(4, 1); for (let i = 0; i < 3 + Math.min(n, 3); i++) I.musicbox(t + i * sd * 0.5, ct[i % 4] + 12, v * 0.6); },
      push: () => {},
      bass: (t, m, d, v) => I.drone(t, m, d, v * 0.5),
    },
    lido: {
      lead: (t, m, v, dur) => I.twang(t, m, Math.min(0.5, (dur || 0.2) * 0.95), v * 0.8),
      perc: (t, v, i) => i % 2 ? I.shaker(t, v) : I.conga(t, 140, v * 0.5),
      land: (t, v) => { I.conga(t, 110, v * 0.8); I.snare(t, v * 0.5); },
      trick: (t, sd, v, n) => { for (let i = 0; i < 6 + Math.min(n, 6); i++) I.twang(t + i * sd * 0.25, deg(9 - i, 0), sd * 0.3, v * 0.5); },
      push: (t, v) => I.shaker(t, v * 0.6),
      bass: (t, m, d, v) => I.ebass(t, m, d, v * 0.8),
    },
    isle: {
      lead: (t, m, v) => I.harp(t, m, v),
      perc: (t, v, i) => i % 3 ? I.tamb(t, v * 0.6) : I.frame(t, v),
      land: (t, v) => { I.frame(t, v); I.harp(t, deg(0, 0), v * 0.7); I.harp(t + 0.03, deg(4, 0), v * 0.6); },
      trick: (t, sd, v, n) => { for (let i = 0; i < 6 + Math.min(n, 6); i++) I.harp(t + i * sd * 0.4, deg([0, 2, 4, 7, 9, 11, 14, 16, 18, 21, 23, 25][i], 0), v * 0.6); },
      push: (t, v) => I.frame(t, v * 0.6),
      bass: (t, m, d, v) => I.upright(t, m, d, v * 0.8),
    },
  };
  // the kits of the places you're in, by weight (two at most, at a border)
  function kits() {
    const out = []; let tw = 0;
    for (const k in REC) { const w = REC[k].w; if (w > 0.22 && KIT[k]) { out.push([KIT[k], w]); tw += w; } }
    if (!out.length) return [[KIT[dom.key] || KIT.park, 1]];
    out.sort((a, b) => b[1] - a[1]); out.length = Math.min(2, out.length);
    tw = out.reduce((a, o) => a + o[1], 0);
    return out.map(([k, w]) => [k, w / tw]);
  }
  const withKits = (fn) => { for (const [k, w] of kits()) fn(k, w); };

  // ---------- grinding: every rail plays its own little tune, which grows the longer you hold it ----------
  const G = { on: false, n: 0, motif: [0], voice: 'rail', h: 0, end: false };
  function grindBegin(info) {
    G.on = true; G.end = false; G.n = 0; G.voice = info.voice || 'rail'; G.h = info.h || 0;
    const r = U.rng(info.seed | 0); let d = Math.floor(r() * 3) * 2; G.motif = [];
    for (let i = 0; i < 8; i++) { G.motif.push(d); d = U.clamp(d + [-1, 1, 2, -2, 1, -1, 3, 0, 4][Math.floor(r() * 9)], -2, 9); }
  }
  function grindFinish() { if (G.on) G.end = true; G.on = false; }
  function grindStep(c) {
    if (G.end) {       // the rail ends: a resolving note
      G.end = false;
      if (G.n > 3) withKits((k, w) => { k.lead(c.t, nearest(deg(7, Math.min(1, Math.floor(G.h / 4))), chord(3, 0)), 0.7 * w, c.dsd * 4); });
      return;
    }
    if (!G.on || !R.grinding) return;
    const n = G.n++, sp = R.speed, vc = G.voice, bars = n / (4 * dom.beats);
    G.h = R.grindH ?? G.h;
    // the groove under it
    if (vc === 'metro') { if (c.ds % 2 === 0) I.clack(c.t, c.ds === 0 ? 0.36 : 0.22); if (c.ds === 0 && c.di % 8 === 0) I.sub(c.t, deg(0, -2), c.dsd * 7, 0.4); }
    else if (vc === 'cable') { if (n % 32 === 0) I.waves(c.t, c.dsd * 30, 0.45); }
    else if (c.ds % 2 === 0) withKits((k, w) => k.perc && k.perc(c.t, (0.3 + Math.min(0.35, sp / 40)) * w, n >> 1));
    // how often a note: by speed (and some rails have their own pace)
    const rate = vc === 'cable' ? 8 : vc === 'balcony' ? 1 : sp < 5 ? 4 : sp < 10 ? 2 : 1;
    if (n % rate !== 0) return;
    const j = n / rate, dev = Math.floor(j / 16);
    const d = G.motif[j % 8] + [0, 2, 4, 1, 3][dev % 5];
    const oct = U.clamp(Math.floor(G.h / 4), 0, 2);
    let m = deg(d, oct);
    if (c.ds === 0) m = nearest(m, chord(4, oct));
    m = fold(m);                                   // high rails climb, but never into a whistle
    const v = U.clamp(0.35 + sp / 30, 0.35, 0.8), dur = c.dsd * rate;
    if (vc === 'cable') { I.pad(c.t, [m - 12, nearest(deg(d + 2, oct - 1), chord(4, oct - 1))], dur * 1.1, 1.4, musicOut, 1 + G.h / 30); I.bell(c.t, m + 12, 0.18, musicOut, 2); return; }
    if (vc === 'balcony') { I.musicbox(c.t, m + 12, v * 0.7); return; }
    if (vc === 'pipe') I.metal(c.t, m, v * 0.4, musicOut, 0.35);
    withKits((k, w) => k.lead(c.t, m, v * w, dur));
    // after four bars a second voice joins a third above; after two, a bass line
    if (bars >= 4) withKits((k, w) => k.lead(c.t, fold(nearest(deg(d + 2, oct), chord(4, oct))), v * 0.4 * w, dur));
    if (bars >= 2 && c.ds === 0 && c.di % 8 === 0) withKits((k, w) => k.bass && k.bass(c.t, chord(1, -2)[0], c.dsd * 7, 0.6 * w));
  }
  // a run of tricks and grinds without touching the ground: an extra groove that fades when you stop
  let comboL = 0;
  function comboStep(c) {
    if (comboL < 0.08) return;
    if (comboL > 0.3) withKits((k, w) => k.perc && k.perc(c.t, comboL * 0.35 * w * (c.ds === 0 ? 1.3 : 0.8), c.di));
    if (c.ds === 0 && c.di % 4 === 0) withKits((k, w) => k.bass && k.bass(c.t, chord(1, -2)[0], c.dsd * 3, comboL * 0.5 * w));
  }
  // dawn: birds; night: a soft bed under the places that don't have one
  function birdsong(c) {
    const dawn = R.dawn || 0, wild = (REC.park.w + REC.lake.w + REC.obs.w + REC.oldtown.w * 0.5);
    if (dawn > 0.05 && Math.random() < 0.09 * dawn * (0.3 + wild)) I.bird(c.t + Math.random() * c.dsd, 0.5 * dawn * (0.4 + wild));
    // an owl in the woods at night
    if (R.night > 0.6 && c.ds === 0 && REC.park.w + REC.obs.w > 0.3 && Math.random() < 0.012) { const m = nearest(67, chord(3, 0)), below = ((m - 1 - H.root) % 12 + 12) % 12; I.hoot(c.t, 0.7 * (REC.park.w + REC.obs.w), musicOut, m, m - (H.mode.includes(below) ? 1 : 2)); }
  }

  // a busker answers your trick: two beats later, your figure back to you, upside down
  function buskAnswer(sd) {
    let best = null, bw = 0.3; for (const k in R.spots) if (k.startsWith('busk_') && R.spots[k] > bw) { bw = R.spots[k]; best = k.slice(5); }
    if (!best) return;
    const ct = chord(4, best === 'flute' || best === 'pan' ? 1 : 0), t0 = sd * 8;
    return (t) => { for (let i = 0; i < 4; i++) { const m = ct[3 - i] + 12, tt = t + t0 + i * sd * 1.5, dur = sd * 1.4;
      if (best === 'trumpet') I.trumpet(tt, m, dur, bw, musicOut, false); else if (best === 'sax') I.sax(tt, m - 12, dur, bw * 1.1);
      else if (best === 'oud') I.pluck(tt, m - 12, bw); else if (best === 'accordion') I.accordion(tt, [m - 12], dur, bw); else if (best === 'pan') I.steelpan(tt, m, bw); else I.flute(tt, m, dur, bw); } };
  }
  // ---------- moods: each place drifts between a few modes; some corners have their own; night darkens ----------
  const ZONES = {
    pond: { key: 'park', mode: 'lydian' }, deepwood: { key: 'park', mode: 'phrygian' }, plaza: { key: 'business', mode: 'mixolydian' },
    square: { key: 'oldtown', mode: 'major' }, cellar: { key: 'market', mode: 'harmonic' }, pier: { key: 'lake', mode: 'major' }, yard: { key: 'docks', mode: 'aeolian' },
  };
  const OWN = new Set(['museum', 'castle', 'diner', 'cinema', 'arcade', 'underground', 'salon']); let floor = null, floorW = 0, ownKey = false;
  function moodOf(rc) {
    if (floorW > 0.6 && PIECES.has(floor)) { const m = PIECES.B[PIECES.idOf(floor, rc.key)].mode; if (MODES[m]) return m; }      // (your moves stay in the piece's scale)
    const nm = SONGS.nightMode(rc); if (nm) return nm;
    const z = R.zone && ZONES[R.zone];
    let m = z && z.key === rc.key ? z.mode : rc.moods ? rc.moods[(rc.moodI || 0) % rc.moods.length] : rc.mode;
    if (R.night > 0.6 && rc.nightDark !== false) { const i = DARK.indexOf(m); if (i >= 0 && i < DARK.length - 1) m = DARK[i + 1]; }
    else if (!z) m = SONGS.lean(m, rc.moodI || 0);
    return m;
  }
  // ---------- the clock ----------
  let dom = REC.obs, harmonyBar = -1, energyT = 0;
  function tickDur() { return 60 / clk.bpm / TPB; }
  function chooseF(rec, ref) {        // play this recipe at its tempo, or twice as fast in "half-time", whichever is nearer
    const a = Math.abs(Math.log(rec.bpm / ref)), b = Math.abs(Math.log(rec.bpm * 2 / ref));
    return (b < a && rec.bpm * 2 <= 170) ? 2 : 1;
  }
  const away = () => typeof document !== 'undefined' && document.hidden;
  function schedule() {
    if (!clk.playing || !ctx) return;
    // (out of sight, a browser lets a page's clock run once a second or so: then the notes are laid down well ahead)
    const ahead = ctx.currentTime + (away() ? 2.6 : 0.12);
    if (clk.paused) {
      if (clk.resumeAt !== null && clk.resumeAt <= ahead) { clk.paused = false; clk.next = clk.resumeAt; clk.resumeAt = null; }
      else return;
    }
    if (clk.next < ctx.currentTime - 0.08) clk.next = ctx.currentTime + 0.03;      // (held up all the same: go on from here, never a heap of late notes)
    while (clk.next < ahead) {
      // tempo glides a little every tick
      clk.bpm += (clk.target - clk.bpm) * (1 - Math.exp(-tickDur() / 11));   // tempo eases over ~11 s
      const td = tickDur();
      tick(clk.tick, clk.next, td);
      clk.beatT.push([clk.next, clk.tick]); if (clk.beatT.length > 64) clk.beatT.shift();
      clk.tick++; clk.next += td;
    }
    // mix: reverb, delay, lo-fi and underwater from the place you're in
    const now = ctx.currentTime;
    let rev = 0, dl = 0, tw = 0; for (const k in REC) { const w = REC[k].w; rev += REC[k].rev * w; dl += REC[k].dly * w; tw += w; }
    if (tw > 0) { rev /= tw; dl /= tw; }
    const sp = R.spots;
    rev = Math.min(1, rev + (sp.arch || 0) * 0.35 + (sp.glasshouse || 0) * 0.08 + (sp.baths || 0) * 0.3 + (sp.library || 0) * 0.15 + (sp.minster || 0) * 0.5 + (sp.crag || 0) * 0.3 + (sp.mine || 0) * 0.12 + (sp.crystal || 0) * 0.22 + (sp.skydeck || 0) * 0.35 + R.night * 0.12 + R.under * 0.25);
    revIn.gain.setTargetAtTime(rev * 0.7, now, 0.5);
    dlyIn.gain.setTargetAtTime(dl * 0.6 * (1 - 0.7 * floorW) + (sp.arch || 0) * 0.12 + (sp.crag || 0) * 0.3, now, 0.5);
    dlyFb.gain.setTargetAtTime(0.32 + (sp.arch || 0) * 0.12, now, 0.5);
    const spbDom = 60 / clk.bpm * dom.f;
    dly.delayTime.setTargetAtTime(Math.min(2.5, spbDom * ((sp.arch || 0) > 0.3 ? 1.5 : 0.75)), now, 0.4);
    const lpf = R.water > 0 ? 380 : 18000 * Math.pow(0.1, (sp.cellar || 0) * 0.4 + (sp.skydeck || 0) * 0.1) * (1 - R.under * 0.4);
    mlp.frequency.setTargetAtTime(lpf, now, R.water > 0 ? 0.05 : 0.3);
  }
  function tick(T, t, td) {
    // harmony and the dominant recipe's bar
    const domStep = TPB * dom.f / dom.sub, barTicks = domStep * dom.beats * dom.sub;
    if (T % barTicks === 0) {
      const bar = Math.floor(T / barTicks);
      // a mood change every 16 bars; switch scale when a new place has taken over, or the mood/zone/night asks
      if (bar % 16 === 0 && bar > 0) dom.moodI = (dom.moodI || 0) + 1;
      let newKey = false; if (H.next) { H.root = H.next.root; H.next = null; newKey = true; }
      const own = floorW > 0.6 && PIECES.has(floor) ? PIECES.B[PIECES.idOf(floor, dom.key)].key : null; if (!newKey) { if (own !== null) { if (H.root !== own) { H.root = own; ownKey = newKey = true; } } else if (ownKey) { H.root = dom.root; ownKey = false; newKey = true; } } else ownKey = false;
      const want = moodOf(dom);
      // (a new key brings its own mode with it on the same bar, never a bar of the old mode on the new root)
      if (want !== H.modeName && (bar % 2 === 0 || R.zone || newKey)) { H.modeName = want; H.mode = MODES[want]; }
      for (const k in REC) if (REC[k].w > 0.02) SONGS.barline(REC[k], R.night);
      H.deg = SONGS.degree(dom, bar) + (H.bell > 0 ? 3 : 0);
      H.nextDeg = SONGS.degree(dom, bar + 1);
      harmonyBar = bar;
      if (H.bell > 0) H.bell--;
      // energy wanders on 8-bar phrases
      if (bar % 8 === 0) for (const k in REC) { const rc = REC[k]; rc.e = U.clamp(rc.e + (rc.r() - 0.5) * 0.5 + (0.6 - rc.e) * 0.2, 0.15, 1); }
    }
    if (_E.moves) { _E.who = '>' + dom.key + (_E.moves.where ? '@' + _E.moves.where() : ''); _E.moves.tick(T, t, td); }
    // each audible recipe plays its own steps (its own meter: polymeter in the overlaps)
    const total = Object.values(REC).reduce((a, rc) => a + rc.w, 0) || 1, room = MIX.room(R.spots) * (_E.moves && R.grinding ? MIX.GRIND : 1);      // (the band steps back for a busker)
    { let q = 0; for (const k in R.spots) if (k.startsWith('busk_') || k === 'rooftop' || k === 'crag') q = Math.max(q, R.spots[k]); _E.duck = 1 - 0.85 * Math.min(1, q * 1.3); }      // (and its own tune gives way to theirs)
    for (const k in REC) {
      const rc = REC[k]; if (rc.w < 0.02) continue;
      const stepT = TPB * rc.f / rc.sub; if (T % stepT !== 0) continue;
      const idx = T / stepT, per = rc.beats * rc.sub, s = idx % per, bar = Math.floor(idx / per);
      let tt = t; if (rc.swing && rc.sub === 4 && s % 2 === 1) tt += rc.swing * stepT * td;
      const night = R.night, listenBoost = 1 + R.listen * 0.15;
      const ng = U.lerp(1, rc.nightGain ?? 1, night), ne = rc.key === 'docks' ? night * 0.35 : -night * 0.3;
      const c = { s, bar, idx, t: tt, sd: stepT * td, v: Math.pow(rc.w / total, 0.8) * listenBoost * ng * (rc.lv ?? 1) * (_E.weather ? _E.weather.v : 1) * (1 - 0.94 * (R.sky || 0)), r: rc.r, st: rc.st, e: U.clamp(rc.e * (1 + ne) + R.listen * 0.25 + Math.min(0.2, R.speed / 80), 0, 1), night, newPhrase: s === 0 && bar % 8 === 0, listen: R.listen, nextDeg: H.nextDeg, crowd: R.crowd || 0 };
      c.v *= room; _E.who = rc.isNight && MIX.T[k + 'N'] ? k + 'N' : k; try { SONGS.play(rc, c); } catch (e) { console.warn(k, e); }
    }
    // the dominant grid: player layers, spots, train
    const dstep = TPB * dom.f / 4;
    if (T % dstep === 0) {
      const di = T / dstep, ds = di % 4, dbar = Math.floor(di / (4 * dom.beats));
      const c = { t, ds, dsub: di, idx: di, dbar, dsd: dstep * td, newPhrase: di % (dom.beats * 32) === 0 };
      // a spot with music of its own has the floor: where two overlap only the stronger plays, and buskers wait
      let top = null, tw = 0; for (const k in R.spots) if (OWN.has(k) || PIECES.has(k)) { const q = R.spots[k] * (k === floor ? 1.25 : 1) * (k === 'stalls' ? 1.15 : 1); if (q > tw) { tw = q; top = k; } } floor = top; floorW = tw = Math.min(1, tw);
      for (const k in R.spots) { let w = R.spots[k]; const own = OWN.has(k) || PIECES.has(k); if (own && k !== top) continue; if (!own) w *= 1 - tw; if (w <= 0.03) continue; _E.who = '@' + k; if (PIECES.has(k)) PIECES.play(k, c, w, _E, dom.key); if (SPOTS[k]) SPOTS[k](c, w); } _E.who = '~';
      if (R.train > 0.5 && ds % 2 === 0) I.clack(t, (ds === 0 ? 0.5 : 0.3) * R.train);
      const gc = { t, ds, di, dsd: dstep * td };
      if (!_E.moves) { grindStep(gc); comboStep(gc); } if (!(Math.max(...['underground', 'mine', 'crystal', 'biodome', 'dome_rain', 'dome_wood', 'dome_sea', 'dome_ice', 'dome_sav', 'ink', 'shapes', 'stilllife', 'klimt', 'schiele', 'hokusai', 'kandinsky', 'cubist', 'rembrandt'].map(k => R.spots[k] || 0)) > 0.5)) birdsong(gc);
      try { SONGS.step(gc, dbar); _E.who = '~'; if (_E.weather) _E.weather.step(gc, dbar); if (typeof Ambience !== 'undefined') Ambience.crickets(gc); } catch (e) { console.warn('songs', e); }
      // night: a soft pad under the places that have no bed of their own
      if (ds === 0 && di % (4 * dom.beats * 2) === 0 && R.night > 0.3 && !(R.sky > 0.5) && floorW < 0.5 && !['lake', 'obs', 'park'].includes(dom.key) && !dom.isNight) I.pad(t, chord(3, 0), dstep * td * 4 * dom.beats * 2, R.night * 0.5, musicOut, 0.7);
      // quantized one-shots from the world (lamps, bollards, landings…)
      while (queue.length) { const q = queue.shift(); try { q(t, dstep * td); } catch (e) {} }
    }
  }
  const queue = [];
  // play something on the next grid step (so whatever you touch is in time)
  function quant(fn) { if (ctx && clk.playing && !clk.paused) queue.push(fn); }

  function start() {
    if (!ctx || clk.playing) return;
    clk.playing = true; clk.next = ctx.currentTime + 0.1; clk.start = clk.next; clk.tick = 0;
    H.root = dom.root; H.modeName = moodOf(dom); H.mode = MODES[H.modeName]; clk.bpm = clk.target = dom.bpm * dom.f;
    if (!clk.timer) {
      clk.timer = setInterval(schedule, 25); document.addEventListener('visibilitychange', schedule);
      try { const u = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 250)'], { type: 'text/javascript' })), k = new Worker(u); k.onmessage = () => { if (away()) schedule(); }; k.onerror = (e) => e.preventDefault(); } catch (e) {}      // (a worker's clock is not slowed)
    }
  }
  // where you are: district weights (sum 1) → recipe weights, dominant, tempo target, key
  function setPlace(weights, dt = 1 / 60) {
    let best = null, bw = -1;
    for (const k in REC) { const w = weights[k] || 0; REC[k].wt = w; if (w > bw) { bw = w; best = REC[k]; } }
    // hysteresis on who leads
    if (best !== dom && bw > (dom.wt || 0) + 0.18) {
      dom = best;
      H.next = { root: dom.root };
    }
    // fades: weights glide (so a sudden teleport still crossfades)
    for (const k in REC) {
      const rc = REC[k], target = rc.wt || 0;
      if (rc.w < 0.02 && target >= 0.02) rc.f = chooseF(rc, clk.bpm);          // pick its octave when it comes in
      rc.w += (target - rc.w) * (1 - Math.exp(-dt / 1.6));     // about a 1.6 s crossfade
    }
    // night: everything leans slower; the leader sets the tempo
    clk.target = dom.bpm * dom.f * (1 - R.night * (dom.nightTempo ?? 0.08)) * (R.seas ? 1 + 0.02 * R.seas[0] - 0.015 * R.seas[1] - 0.04 * R.seas[2] : 1);      // (a little brisker in spring, slower in the snow)
  }

  // ---------- knocks: the record scratches, stops, and starts again ----------
  function knock() {
    if (!ctx || clk.paused) return;
    const t = ctx.currentTime, T = 0.75, n = 40, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const tt = i / (n - 1) * T; curve[i] = tt * tt / (2 * T); }
    tape.delayTime.cancelScheduledValues(t); tape.delayTime.setValueAtTime(0, t); tape.delayTime.setValueCurveAtTime(curve, t, T);
    gate.gain.cancelScheduledValues(t); gate.gain.setValueAtTime(1, t); gate.gain.setValueAtTime(1, t + T * 0.7); gate.gain.linearRampToValueAtTime(0, t + T);
    clk.paused = true; clk.resumeAt = null; queue.length = 0;
    sfx.scratch(1); setTimeout(() => sfx.scratch(-1), 160);
  }
  function knocked() { return clk.paused; }
  // start again on a fresh bar, with a quick spin-up
  function resume() {
    if (!ctx || !clk.paused || clk.resumeAt !== null) return;
    const t = ctx.currentTime + 0.08;
    tape.delayTime.cancelScheduledValues(t - 0.05); tape.delayTime.setValueAtTime(0.18, t); tape.delayTime.linearRampToValueAtTime(0, t + 0.28);
    gate.gain.cancelScheduledValues(t - 0.05); gate.gain.setValueAtTime(0, t); gate.gain.linearRampToValueAtTime(1, t + 0.12);
    const barTicks = TPB * dom.f / dom.sub * dom.beats * dom.sub;
    clk.tick = Math.ceil(clk.tick / barTicks) * barTicks;
    clk.resumeAt = t;
  }

  // ---------- timing for the game (beats of the place you're in) ----------
  function heardTime(perfMs) {
    if (!ctx) return 0; const p = perfMs ?? performance.now();
    if (ctx.getOutputTimestamp) { const ts = ctx.getOutputTimestamp(); if (ts && ts.performanceTime > 0) return ts.contextTime + (p - ts.performanceTime) / 1000; }
    return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0.02);
  }
  function beat(perfMs) {
    if (!ctx || !clk.playing || clk.beatT.length < 2) { const tt = (perfMs ?? performance.now()) / 1000, b = tt / 0.9; return { b, phase: b % 1, inBar: Math.floor(b) % 4, bar: Math.floor(b / 4), off: 99, spb: 0.9, playing: false }; }
    const h = heardTime(perfMs);
    let ref = clk.beatT[0]; for (const e of clk.beatT) if (e[0] <= h) ref = e;
    const td = tickDur(), ticks = ref[1] + (h - ref[0]) / td, tpb = TPB * dom.f, b = ticks / tpb;
    const near = Math.round(b), ph = ((b % 1) + 1) % 1;
    return { b, phase: ph, inBar: ((Math.floor(b) % dom.beats) + dom.beats) % dom.beats, bar: Math.floor(b / dom.beats), off: (b - near) * tpb * td, spb: tpb * td, playing: !clk.paused, beats: dom.beats };
  }
  function judge(perfMs) { const bi = beat(perfMs); if (!bi.playing) return 'good'; const a = Math.abs(bi.off); return a < 0.09 ? 'perfect' : a < 0.17 ? 'good' : 'miss'; }

  // ---------- sounds of the world (quantized to the music) ----------
  const T0 = () => ctx.currentTime + 0.005;
  const sfx = {
    scratch(dir = 1) {
      if (!ctx) return; const t = T0(), g = gain(sfxOut, 0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.01); g.gain.linearRampToValueAtTime(0.08, t + 0.07); g.gain.linearRampToValueAtTime(0.45, t + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      const f = filt('bandpass', 500, 5, g); f.frequency.setValueAtTime(dir > 0 ? 400 : 2400, t); f.frequency.linearRampToValueAtTime(dir > 0 ? 2600 : 500, t + 0.08); f.frequency.linearRampToValueAtTime(dir > 0 ? 700 : 2000, t + 0.18);
      noise(t, 0.24, f); const o = osc('sawtooth', 160, t, 0.2, gain(g, 0.2)); o.frequency.linearRampToValueAtTime(420, t + 0.08); o.frequency.linearRampToValueAtTime(120, t + 0.18);
    },
    shutter() { if (!ctx) return; const t = T0(); for (const [o, f] of [[0, 2600], [0.055, 1700]]) { const g = gain(sfxOut, 0); env(g, t + o, 0.001, 0.3, 0.03); noise(t + o, 0.04, filt('bandpass', f, 1.2, g)); } },
    // soft, musical feedback for moves (no "scores")
    jump(onBeat) { if (_E.moves) return _E.moves.jump(onBeat); if (!ctx) return; const t = T0(), g = gain(sfxOut, 0); env(g, t, 0.01, 0.25, 0.18); const f = filt('bandpass', 700, 1.6, g); f.frequency.exponentialRampToValueAtTime(onBeat ? 2600 : 1600, t + 0.18); noise(t, 0.22, f); },
    land(h = 1, info) { if (_E.moves && info) return _E.moves.land(h, info); if (!ctx) return; const t = T0(), g = gain(sfxOut, 0); env(g, t, 0.002, 0.22 * Math.min(1.3, h), 0.1); const o = osc('sine', 110, t, 0.13, g); o.frequency.exponentialRampToValueAtTime(50, t + 0.09); if (h > 0.5) quant((tt) => withKits((k, w) => k.land(tt, 0.5 * Math.min(1.3, h) * w))); },
    trick(n = 0, q, name, where) { if (_E.moves) return _E.moves.trick(n, q, name, where); quant((t, sd) => { withKits((k, w) => k.trick(t, sd, 0.8 * w, n)); const a = buskAnswer(sd); if (a) a(t); }); },
    // people: brush past someone and they make a little sound of their own, in key
    person(style, i = 0) {
      quant((t, sd) => {
        const ct = chord(4, 1), m = ct[i % 4], v = 1.6;      // loud enough to hear over the band
        const kind = { business: ['phone', 'hey', 'whistle'], market: ['call', 'call', 'hey'], park: ['whistle', 'hum'], canals: ['hum', 'whistle'], oldtown: ['hum', 'whistle', 'laugh'], docks: ['whistle', 'hey'], lake: ['laugh', 'hum', 'whistle'], obs: ['hum'] }[style] || ['hum'];
        switch (kind[i % kind.length]) {
          case 'phone': [0, 2, 1].forEach((k, j) => { const g = gain(musicOut, 0), tt = t + j * sd; env(g, tt, 0.002, 0.1, sd * 0.8); osc('square', midiF(ct[k] + 12), tt, sd, filt('lowpass', 3000, 1, g)); }); break;
          case 'hey': I.vox(t, m - 12, v * 0.6, 'e', musicOut, 0.18); break;
          case 'call': I.vox(t, m, v * 0.6, 'a', musicOut, sd * 2); I.vox(t + sd * 2, ct[(i + 2) % 4] - 12 + 12, v * 0.4, 'o', musicOut, sd * 2); break;
          case 'whistle': I.whistle(t, m + 12, ct[(i + 1) % 4] + 12, sd * 3, v); break;
          case 'hum': I.vox(t, m - 24, v * 0.4, 'u', musicOut, sd * 3); break;
          case 'laugh': for (let j = 0; j < 3; j++) I.vox(t + j * sd * 0.7, m - 12 - j * 2, v * 0.4, 'a', musicOut, sd * 0.5); break;
        }
      });
    },
    // skate through a crowd: a ripple up the scale
    ripple() { quant((t, sd) => withKits((k, w) => { const ct = chord(4, 1); for (let i = 0; i < 6; i++) k.lead(t + i * sd * 0.5, ct[i % 4] + 12 * Math.floor(i / 4), 0.5 * w, sd); })); },
    // a group chatting as you come near: a murmured chord
    murmur() { quant((t, sd) => { const ct = chord(3, -1); ct.forEach((m, j) => I.vox(t + j * sd * 0.3, m, 0.8, ['o', 'u', 'a'][j], musicOut, sd * 5)); }); },
    // a rail within reach: a soft note to say so
    hint() { quant((t) => withKits((k, w) => k.lead(t, chord(3, 1)[2] + 12, 0.5 * w, 0.2))); },
    // a little crowd claps you in, on the beat
    applause(n) { quant((t, sd) => { const k = Math.min(1, n / 6); for (let i = 0; i < 6; i++) I.clap(t + i * sd * 2 + Math.random() * 0.02, (0.5 + k * 0.6) * (1 - i * 0.1)); if (n > 3) I.vox(t, chord(1, 0)[0], 0.25 * k, 'e', musicOut, sd * 3); }); },
    bark() { quant((t, sd) => { I.bark(t, 1.1); if (Math.random() < 0.5) I.bark(t + sd * 2, 0.9); }); },
    grindStart(info) { if (_E.moves) return _E.moves.grindStart(info); if (ctx) grindBegin(info); },
    grindEnd(q) { if (_E.moves) return _E.moves.grindEnd(q); grindFinish(); },
    push(onBeat) { if (_E.moves) return _E.moves.push(onBeat); if (!ctx) return; const t = T0(), g = gain(sfxOut, 0); env(g, t, 0.003, onBeat ? 0.12 : 0.07, 0.16); const f = filt('bandpass', 900, 1.5, g); f.frequency.exponentialRampToValueAtTime(onBeat ? 3000 : 1400, t + 0.15); noise(t, 0.18, f); if (onBeat) quant((tt) => withKits((k, w) => k.push(tt, 0.7 * w))); },
    splash(v = 1) { if (!ctx) return; const t = T0(), g = gain(sfxOut, 0); env(g, t, 0.005, 0.2 * v, 0.3); const f = filt('bandpass', 1400, 0.8, g); f.frequency.exponentialRampToValueAtTime(500, t + 0.3); noise(t, 0.35, f); },
    bubbles() { if (!ctx) return; const t = T0(); for (let i = 0; i < 10; i++) { const tt = t + i * 0.07 + Math.random() * 0.05, g = gain(sfxOut, 0); env(g, tt, 0.002, 0.06, 0.06); const o = osc('sine', 300 + Math.random() * 500, tt, 0.08, g); o.frequency.exponentialRampToValueAtTime(900 + Math.random() * 600, tt + 0.06); } },
    // the world as an instrument
    touch(kind, i = 0) {
      quant((t) => {
        const ct = chord(4, 1), m = ct[(i | 0) % 4];
        switch (kind) {
          case 'tone': i(t, I); break;      // (the painted rooms: gallery.js)
          case 'lamp': I.glock(t, m - 12, 0.5); break;
          case 'lantern': I.kalimba(t, m, 0.6); break;
          case 'plank': I.woodblock(t, deg((i % 3) * 2, 1), 0.5); break;
          case 'bollard': I.steelpan(t, m - 12, 0.6); break;
          case 'fountain': I.bell(t, m, 0.3, musicOut, 1.4); break;
          case 'telescope': I.bell(t, m + 12, 0.35); break;
          case 'fence': I.marimba(t, m, 0.5); break;
          case 'bird': I.flute(t, deg(7 + (i % 5), 1), 0.07, 0.4); I.flute(t + 0.08, deg(9 + (i % 5), 1), 0.07, 0.3); break;
          case 'pigeon': I.woodblock(t, fold(deg(4, 2), 90), 0.25); break;
          case 'crate': I.conga(t, 200 + (i % 3) * 60, 0.5); break;
          case 'container': I.metal(t, deg(i % 5, 0), 0.45, musicOut, 0.9); break;
          case 'rigging': I.steelpan(t, deg((i * 2) % 7, 1), 0.4); break;
          case 'chime': [0, 4, 7].forEach((d, k) => I.bell(t + k * 0.32, deg(d, 1), 0.5, musicOut, 1.8)); break;
          case 'hop': { const m2 = fold(deg(i % 10, 0), 90); I.steelpan(t, m2, 0.55); I.marimba(t, m2 + 12, 0.28); if (i > 2) I.marimba(t + 0.09, deg((i % 10) + 2, 0), 0.22); break; }      // (boat to boat, a step up the scale each time)
          case 'bounce': { const ct2 = chord(3, 1), mm = fold(ct2[i % 3] + 12 * Math.min(2, Math.floor(i / 3)), 93); withKits((k, w) => k.lead(t, mm, 0.7 * w, 0.2)); I.kalimba(t + 0.05, ct2[(i + 1) % 3] + 12, 0.2); break; }
          case 'deer': for (let j = 0; j < 6; j++) I.woodblock(t + j * 0.11, deg(j % 3, 0) + 12, 0.3 - j * 0.03); I.flute(t + 0.1, m + 12, 0.25, 0.25); break;
          case 'heron': I.flute(t, m, 0.6, 0.3); I.flute(t + 0.5, m - 5, 0.9, 0.25); for (let j = 0; j < 4; j++) I.brush(t + j * 0.35, 0.4, musicOut, true); break;
          case 'catch': [0, 2, 4, 7].forEach((d, k) => I.steelpan(t + k * 0.12, deg(d, 1), 0.45)); I.vox(t + 0.5, m - 12, 0.3, 'e', musicOut, 0.25); break;
          case 'xylo': I.marimba(t, deg(i, 0), 0.75); I.marimba(t, deg(i, 1), 0.25); break;
          case 'tube': I.bell(t, deg(i, 1), 0.45, musicOut, 2.2); break;
          case 'drum': if (i === 0) I.frame(t, 0.9); else if (i === 1) I.doum(t, 0.9); else if (i === 2) I.conga(t, 220, 0.8); else I.conga(t, 330, 0.7); I.sub(t, deg([0, 4, 7, 9][i % 4], -2), 0.4, 0.4); break;
          case 'puddle': { const g = gain(musicOut, 0); env(g, t, 0.004, 0.12, 0.2); const f = filt('bandpass', 1300, 1, g); f.frequency.exponentialRampToValueAtTime(500, t + 0.2); noise(t, 0.22, f); I.kalimba(t + 0.05, m + 12, 0.35); break; }
          case 'mushroom': [0, 2, 4].forEach((d, k) => I.marimba(t + k * 0.09, deg(d + (i % 4), 1) + 12, 0.35 - k * 0.08)); break;
          case 'flutter': for (let j = 0; j < 8; j++) I.shaker(t + j * 0.045, 1.2 - j * 0.1); break;
          case 'quack': I.quack(t + 0.08, 2.6); if (i % 2) I.quack(t + 0.3, 2); break;
          case 'clink': I.bell(t, m + 24, 0.12, musicOut, 0.6); I.bell(t + 0.07, ct[(i + 1) % 4] + 24, 0.08, musicOut, 0.5); break;
          case 'bin': I.conga(t, 140 + (i % 3) * 30, 0.45); break;
          case 'horn': I.horn(t, [deg(H.deg + 2, -1), deg(H.deg + 4, -1)], 0.7); break;
          case 'dish': I.bell(t, m + 24, 0.35, musicOut, 3.2); I.bell(t + 0.5, ct[(i + 2) % 4] + 12, 0.12, musicOut, 3.2); break;
          case 'ferris': [0, 2, 4, 7].forEach((d, k) => I.kalimba(t + k * 0.16, deg(d + (i % 3), 1), 0.4)); break;
          // (the streets: i is how far away it is)
          case 'pong': I.woodblock(t, fold(deg(i > 0 ? 4 : 0, 2), 92), 0.32 * U.clamp(1 - Math.abs(i) / 18, 0, 1)); break;
          case 'dribble': I.conga(t, 92, 0.42 * U.clamp(1 - i / 26, 0, 1)); break;
          case 'swish': { const v = U.clamp(1 - i / 26, 0, 1); I.shaker(t, 0.9 * v); I.shaker(t + 0.06, 0.5 * v); I.glock(t + 0.1, ct[2] + 12, 0.22 * v); break; }
          case 'bikebell': I.bell(t, m + 24, 0.30, musicOut, 0.9); I.bell(t + 0.13, m + 24, 0.22, musicOut, 1.1); break;
          case 'meow': { const g = gain(sfxOut, 0); env(g, t, 0.05, 0.16, 0.42); const f = filt('bandpass', 900, 2.2, g); f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1700, t + 0.16); f.frequency.linearRampToValueAtTime(800, t + 0.45); const o = osc('sawtooth', 520 + (i % 4) * 60, t, 0.5, f); o.frequency.linearRampToValueAtTime(760 + (i % 4) * 70, t + 0.15); o.frequency.exponentialRampToValueAtTime(430 + (i % 4) * 50, t + 0.46); break; }
          case 'purr': { const g = gain(sfxOut, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.30, t + 0.4); g.gain.setValueAtTime(0.30, t + 1.1); g.gain.linearRampToValueAtTime(0.10, t + 1.35); g.gain.linearRampToValueAtTime(0.26, t + 1.7); g.gain.linearRampToValueAtTime(0, t + 2.7); const f = filt('lowpass', 210, 0.7, g), o = osc('sawtooth', 24, t, 2.75, f), o2 = osc('sawtooth', 24.7, t, 2.75, f); void o; void o2; break; }
          default: I.marimba(t, m, 0.4);
        }
      });
    },
    // the old town bell: the city changes key for a while
    ringBell() { if (!ctx) return; H.bell = 8; const t = T0(); [0, 0.9, 1.8].forEach((o, k) => I.bell(t + o, deg([7, 4, 0][k], -1), 1, sfxOut, 4)); },
  };

  function update(dt, state) {
    if (!ctx) return; Object.assign(R, state);
    const target = U.clamp(((R.combo || 0) - 1) / 4, 0, 1);
    comboL += (target - comboL) * (1 - Math.exp(-dt / (target > comboL ? 0.3 : 3)));
  }
  function setVolume(music, fx) { if (music != null) { S.musicVol = music; if (musicOut) musicOut.gain.setTargetAtTime(music, ctx.currentTime, 0.05); } if (fx != null) { S.sfxVol = fx; if (sfxOut) sfxOut.gain.setTargetAtTime(fx, ctx.currentTime, 0.05); } }
  function suspend(on) { if (!ctx) return; wantSound = !on; if (on) ctx.suspend(); else ctx.resume().catch(() => {}); }
  function debugTap() { if (!ctx) return null; const a = ctx.createAnalyser(); a.fftSize = 2048; master.connect(a); return a; }
  // what the move sounds (moves.js) play with
  const _E = { moves: null, I, deg, chord, nearest, fold, H, R, REC, KIT, clk, TPB, midiF, buskAnswer, env, osc, noise, gain, filt, sends, voice, tick, tickDur, SPOTS,
    get dom() { return dom; }, get ctx() { return ctx; }, get musicOut() { return musicOut; }, get sfxOut() { return sfxOut; }, get noiseBuf() { return noiseBuf; } };
  // (the listening page in music/ only) be in a district at once
  function jump(k) { floor = null; floorW = 0; ownKey = false; for (const q in REC) { REC[q].w = REC[q].wt = q === k ? 1 : 0; } dom = REC[k]; dom.f = 1; H.next = null; H.root = dom.root; H.modeName = moodOf(dom); H.mode = MODES[H.modeName]; clk.bpm = clk.target = dom.bpm; }
  return { _E, _sched: schedule, jump, init, start, beat, judge, sfx, update, R, setPlace, knock, knocked, resume, quant, setVolume, suspend, debugTap, REC, H, clk,
    get ready() { return !!ctx; }, get place() { return dom.key; }, get modeName() { return H.modeName; }, get bpm() { return clk.bpm; }, get vol() { return S.musicVol; }, get ctx() { return ctx; } };
})();

// ============================================================
//  MOVES — how the player's moves sound, district by district.
//  A proposal to replace KIT, grindStep and comboStep in src/city/music.js, and what sfx.trick / land / push / jump do.
//  Not in the game yet: music/preview.html plays it on the game's own synth. See music/README.md.
//
//  What changes, in short:
//  - a grind plays a written two-bar lick in the district's own style and meter, not a random walk of even notes;
//    speed adds ornaments instead of doubling the rate; the tune develops over eight bars and ends on a cadence
//  - each trick has its own figure (a spin turns round a note, a backflip falls and comes back…), a run of tricks
//    climbs the chord, a perfect one sparkles, a missed one stumbles
//  - a clean landing after tricks is a chord from the band; a sloppy one is a thud and a wrong note
//  - a run without touching the ground brings in a bass riff and stabs, written per district
//  - everything is on the district's grid (triplets in the old town and at the observatory, five in the park)
//
//  Pitches (p) are scale steps above the root of the chord of the moment: 0 2 4 6 are chord tones, 7 is the root an
//  octave up, x.5 is the semitone below the next step (a chromatic approach note).
//  A lick is [[step, p, lengthInSteps, level]] over two bars; level 0 always plays, 1 from 5 m/s, 2 from 10 m/s.
// ============================================================
const MOVES = (() => {
  let E = null, I = null;
  const out = () => E.musicOut, ch = (n, o) => E.chord(n, o);

  const STYLE = {
    // DOWNTOWN — jazz-funk. You take the Rhodes; the vibes answer your tricks; the horns hit your landings.
    business: {
      sub: 4, oct: 0, toct: 1, harm: 2,
      lead: (t, m, v, dur) => I.ep(t, [m], Math.max(0.18, dur * 0.9), v * 0.95),
      trick: (t, m, v, dur) => I.vibes(t, m, v, out(), Math.max(0.3, dur)),
      stab: (t, v) => { I.brass(t, ch(3, 0), 0.16, v); I.ep(t, ch(4, 0), 0.3, v * 0.8); },
      bass: (t, m, d, v) => I.ebass(t, m, d, v),
      perc: (c, v) => { if (c.s % 4 === 2) I.ride(c.t, v * 0.8); else if (c.s % 2 === 0) I.brush(c.t, v * 0.5); if (c.s === 7 || c.s === 15) I.conga(c.t, 300, v * 0.6); },
      land: (t, v) => { I.ep(t, ch(4, 0), 0.4, v * 1.1); I.kick(t, v * 0.4, out(), 110, 48, 0.22); },
      push: (t, v, k) => { I.rim(t, v * 0.6); if (k % 4 === 0) I.conga(t, 240, v * 0.6); },
      licks: [
        [[0, 4, 2, 0], [3, 6, 1, 1], [4, 7, 2, 0], [7, 6, 1, 1], [10, 4, 2, 0], [12, 2, 1, 1], [14, 1, 1, 2], [15, 1.5, 1, 2], [16, 2, 3, 0], [22, 4, 1, 1], [23, 6, 1, 1], [24, 7, 2, 0], [27, 9, 1, 1], [28, 8, 2, 0], [30, 6, 2, 1]],
        [[2, 7, 1, 0], [3, 8, 1, 1], [4, 9, 2, 0], [7, 7, 1, 0], [8, 6, 2, 1], [11, 4, 2, 0], [14, 2, 2, 1], [18, 0, 1, 0], [19, 2, 1, 1], [20, 4, 1, 0], [21, 6, 1, 1], [22, 7, 2, 0], [26, 6, 1, 1], [27, 4, 3, 0]],
        [[0, 0, 1, 0], [3, 0, 1, 0], [6, 2, 2, 0], [10, 4, 1, 1], [11, 3.5, 1, 2], [12, 4, 2, 0], [19, 6, 1, 0], [22, 4, 1, 0], [24, 2, 2, 0], [27, 1, 1, 1], [28, 0, 3, 0]],
      ],
      riff: [[0, 0, 2], [6, 4, 1], [10, 6, 2], [14, 4, 2]], comp: [3, 10],
    },
    // FOREST PARK — five to the bar, counted 3+2. A marimba pattern that turns; kalimba for tricks.
    park: {
      sub: 4, oct: 0, toct: 1, harm: 2,
      lead: (t, m, v) => I.marimba(t, m, v * 1.1),
      trick: (t, m, v) => I.kalimba(t, m, v * 1.1),
      stab: (t, v) => ch(3, 0).forEach((m, j) => I.pluck(t + j * 0.025, m, v * 0.8)),
      bass: (t, m, d, v) => I.upright(t, m, d, v * 0.9),
      perc: (c, v) => { if (c.s % 2 === 0) I.shaker(c.t, v * (c.s % 4 === 0 ? 1.2 : 0.8)); if (c.s === 0 || c.s === 12) I.frame(c.t, v * 0.9); },
      land: (t, v) => { I.frame(t, v * 0.8); I.kalimba(t, ch(1, 0)[0], v * 0.6); },
      push: (t, v, k) => I.woodblock(t, pitch(2 * (k % 4), 1), v * 0.5),
      licks: [
        [[0, 0, 2, 0], [2, 4, 2, 1], [4, 2, 2, 0], [6, 4, 2, 1], [8, 7, 2, 0], [12, 6, 2, 0], [14, 4, 2, 1], [16, 2, 4, 0], [20, 0, 2, 0], [22, 4, 2, 1], [24, 2, 2, 0], [26, 4, 2, 1], [28, 8, 2, 0], [32, 7, 2, 0], [34, 4, 2, 1], [36, 6, 4, 0]],
        [[0, 4, 3, 0], [3, 2, 1, 2], [4, 4, 2, 0], [6, 6, 2, 1], [8, 7, 4, 0], [12, 9, 2, 0], [14, 7, 2, 1], [16, 6, 2, 0], [18, 4, 2, 1], [20, 2, 3, 0], [23, 0, 1, 2], [24, 2, 2, 0], [26, 4, 2, 1], [28, 6, 4, 0], [32, 4, 2, 0], [34, 2, 2, 1], [36, 0, 4, 0]],
        [[0, 7, 4, 0], [6, 6, 2, 0], [8, 4, 4, 0], [12, 2, 4, 0], [16, 4, 2, 1], [18, 6, 2, 1], [20, 7, 4, 0], [26, 9, 2, 0], [28, 8, 4, 0], [32, 6, 4, 0], [36, 4, 4, 0]],
      ],
      riff: [[0, 0, 4], [6, 4, 2], [12, 0, 4], [16, 4, 2]], comp: [6, 16],
    },
    // MARKET — highlife. A third guitar, answered in parallel thirds; the clave bell rides under a grind.
    market: {
      sub: 4, oct: 0, toct: 1, harm: 2,
      lead: (t, m, v) => I.pluck(t, m, v, out(), 1.15),
      trick: (t, m, v) => I.pluck(t, m, v * 0.9, out(), 1.5),
      stab: (t, v) => { I.organ(t, ch(3, 0), 0.14, v); I.agogo(t, true, v * 0.6); },
      bass: (t, m, d, v) => I.ebass(t, m, d, v * 0.9),
      perc: (c, v) => { if (c.s % 2) I.tek(c.t, v * 0.6); else I.shaker(c.t, v); if ([0, 3, 6, 10, 12].includes(c.s)) I.agogo(c.t, c.s !== 10, v * 0.7); },
      land: (t, v) => { I.doum(t, v * 0.9); I.pluck(t, ch(1, 0)[0], v * 0.6); },
      push: (t, v, k) => { I.tek(t, v * 0.6); if (k % 2 === 0) I.conga(t, 220 + (k % 4) * 30, v * 0.5); },
      licks: [
        [[0, 4, 2, 0], [3, 6, 2, 0], [6, 7, 2, 0], [8, 6, 1, 1], [10, 4, 2, 0], [12, 2, 1, 1], [14, 4, 2, 0], [16, 4, 2, 0], [19, 6, 2, 0], [22, 7, 2, 0], [24, 9, 2, 0], [27, 7, 1, 1], [28, 6, 2, 0], [30, 4, 2, 1]],
        [[0, 7, 1, 0], [2, 7, 1, 1], [3, 6, 2, 0], [6, 4, 2, 0], [8, 6, 1, 0], [10, 6, 1, 1], [11, 4, 2, 0], [14, 2, 2, 0], [16, 4, 1, 0], [18, 4, 1, 1], [19, 2, 2, 0], [22, 0, 2, 0], [24, 2, 1, 0], [26, 2, 1, 1], [27, 4, 2, 0], [30, 6, 2, 1]],
        [[0, 2, 3, 0], [3, 4, 3, 0], [6, 6, 2, 0], [8, 7, 3, 0], [11, 6, 3, 0], [14, 4, 2, 0], [16, 2, 3, 0], [19, 4, 3, 0], [22, 6, 2, 0], [24, 4, 4, 0], [28, 2, 2, 1], [30, 1, 2, 1]],
      ],
      riff: [[0, 0, 2], [3, 0, 1], [6, 4, 2], [8, 2, 2], [11, 4, 1], [14, 6, 2]], comp: [2, 6, 10, 14],
    },
    // CANALS — dub. Few notes, long, late; a vibraphone into the echo. Tricks are an echoing guitar.
    canals: {
      sub: 4, oct: 0, toct: 1, harm: 4,
      lead: (t, m, v, dur) => I.vibes(t, m, v * 0.85, out(), Math.max(0.6, dur)),
      trick: (t, m, v) => I.chop(t, [m], v * 1.1, 0.2, 1.2, out(), 0.5),
      stab: (t, v) => I.skank(t, ch(3, 0), v * 1.1),
      bass: (t, m, d, v) => I.sub(t, m, d, v),
      perc: (c, v) => { if (c.s % 4 === 2) I.hat(c.t, v * 0.6); if (c.s === 8) I.rim(c.t, v * 0.9); if (c.s === 14) I.hat(c.t, v * 0.4, true); },
      land: (t, v) => { I.kick(t, v * 0.6, out(), 110, 45, 0.4); I.rim(t, v * 0.7); },
      push: (t, v) => I.rim(t, v * 0.5),
      licks: [
        [[2, 4, 4, 0], [8, 6, 2, 0], [10, 4, 4, 0], [18, 2, 4, 0], [24, 4, 2, 1], [26, 2, 2, 0], [28, 0, 4, 0]],
        [[0, 7, 6, 0], [8, 6, 2, 1], [10, 4, 2, 0], [14, 2, 2, 1], [16, 4, 6, 0], [26, 6, 2, 0], [28, 7, 4, 0]],
        [[4, 0, 2, 0], [6, 2, 2, 0], [8, 4, 6, 0], [20, 4, 2, 0], [22, 6, 2, 0], [24, 7, 6, 0]],
      ],
      riff: [[0, 0, 3], [6, 0, 1], [8, 4, 2], [11, 2, 3]], comp: [2, 6, 10, 14],
    },
    // OLD TOWN — manouche. Triplet arpeggios on a solo guitar with approach notes; glockenspiel for tricks.
    oldtown: {
      sub: 3, oct: 0, toct: 1, harm: 2,
      lead: (t, m, v) => I.pluck(t, m, v, out(), 1.3),
      trick: (t, m, v) => I.glock(t, m, v * 0.9),
      stab: (t, v) => { I.chop(t, ch(4, 0), v, 0.12, 1.2); I.accordion(t, ch(3, 0), 0.2, v * 0.7); },
      bass: (t, m, d, v) => I.upright(t, m, d, v),
      perc: (c, v) => { if (c.s % 3 === 0) I.brush(c.t, v * 0.7); else if (c.s % 3 === 2) I.brush(c.t, v * 0.35); },
      land: (t, v) => { I.accordion(t, ch(3, 0), 0.35, v * 1.1); I.upright(t, E.deg(0, -2), 0.4, v * 0.7); },
      push: (t, v) => I.brush(t, v * 0.5),
      licks: [
        [[0, 0, 1, 0], [1, 2, 1, 0], [2, 4, 1, 0], [3, 7, 2, 0], [5, 6.5, 1, 1], [6, 7, 1, 0], [7, 4, 1, 1], [8, 2, 1, 1], [9, 4, 3, 0], [12, 2, 1, 0], [13, 4, 1, 0], [14, 6, 1, 0], [15, 9, 2, 0], [17, 8, 1, 1], [18, 7, 1, 0], [19, 6, 1, 1], [20, 4, 1, 1], [21, 2, 3, 0]],
        [[0, 7, 2, 0], [2, 6, 1, 1], [3, 4, 2, 0], [5, 3.5, 1, 1], [6, 4, 1, 0], [7, 2, 1, 1], [8, 0, 1, 1], [9, 2, 3, 0], [12, 4, 2, 0], [14, 3.5, 1, 2], [15, 4, 1, 0], [16, 6, 1, 0], [17, 7, 1, 0], [18, 9, 3, 0], [21, 7, 3, 0]],
        [[0, 4, 3, 0], [3, 6, 1, 0], [4, 7, 1, 1], [5, 8, 1, 1], [6, 9, 3, 0], [9, 7, 2, 0], [11, 6.5, 1, 2], [12, 7, 3, 0], [15, 6, 1, 0], [16, 4, 1, 1], [17, 2, 1, 1], [18, 1.5, 1, 1], [19, 2, 2, 0], [21, 0, 3, 0]],
      ],
      riff: [[0, 0, 3], [3, 4, 3], [6, 0, 3], [9, 4, 2], [11, 6, 1]], comp: [0, 3, 6, 9],
    },
    // DOCKS — electro. An acid line that repeats and jumps the octave; metal for tricks; claps on your landings.
    docks: {
      sub: 4, oct: -1, toct: 0, harm: 7,
      lead: (t, m, v, dur, acc) => { I.acid(t, m, Math.min(0.3, dur * 0.9), v * 2.4, !!acc); I.seq(t, m + 12, Math.max(0.14, dur * 0.95), v * 1.4, out(), acc ? 3600 : 2600); },
      trick: (t, m, v) => I.metal(t, m, v * 2.2, out(), 0.35),
      stab: (t, v) => { I.skank(t, ch(3, 0), v * 1.8); I.clap(t, v * 0.8); },
      bass: (t, m, d, v) => I.acid(t, m, d * 0.5, v * 2.2, true),
      perc: (c, v) => { if (c.s % 2 === 0) I.hat(c.t, v * 0.7, c.s % 8 === 6); },
      land: (t, v) => { I.kick(t, v * 0.7); I.clap(t, v * 0.4); },
      push: (t, v) => I.hat(t, v * 0.5),
      licks: [
        [[0, 0, 1, 0], [2, 0, 1, 1], [3, 7, 1, 0], [4, 0, 1, 1], [6, 1, 1, 0], [7, 0, 1, 2], [8, 0, 1, 0], [10, 7, 1, 1], [11, 6, 1, 0], [12, 0, 1, 1], [14, 4, 2, 0], [16, 0, 1, 0], [18, 0, 1, 1], [19, 7, 1, 0], [20, 0, 1, 1], [22, 1, 1, 0], [24, 2, 1, 0], [26, 1, 1, 1], [27, 0, 1, 0], [28, 7, 1, 1], [30, 6, 2, 0]],
        [[0, 4, 1, 0], [1, 4, 1, 2], [3, 2, 1, 0], [4, 4, 1, 1], [6, 7, 2, 0], [8, 4, 1, 0], [9, 4, 1, 2], [11, 2, 1, 0], [12, 1, 1, 1], [14, 0, 2, 0], [16, 4, 1, 0], [19, 6, 1, 0], [20, 4, 1, 1], [22, 7, 2, 0], [24, 9, 1, 0], [26, 7, 1, 1], [27, 6, 1, 0], [28, 4, 1, 1], [30, 2, 2, 0]],
        [[0, 0, 2, 0], [3, 2, 2, 0], [6, 4, 2, 0], [9, 7, 2, 0], [12, 4, 2, 0], [15, 2, 2, 0], [18, 0, 2, 0], [21, 1, 2, 0], [24, 2, 2, 0], [27, 4, 2, 0], [30, 7, 2, 0]],     // in threes against the four
      ],
      riff: [[0, 0, 1], [3, 0, 1], [6, 0, 1], [8, 7, 1], [11, 0, 1], [14, 1, 2]], comp: [4, 12],
    },
    // LAKESHORE — bossa. A nylon guitar that leans on the off-beats; kalimba for tricks; a soft chord to land on.
    lake: {
      sub: 4, oct: 0, toct: 1, harm: 5,
      lead: (t, m, v) => I.pluck(t, m, v * 0.9, out(), 0.7),
      trick: (t, m, v) => I.kalimba(t, m, v),
      stab: (t, v) => I.chop(t, ch(4, 0), v, 0.3, 0.8),
      bass: (t, m, d, v) => I.upright(t, m, d, v * 0.8),
      perc: (c, v) => { if (c.s % 2 === 0) I.shaker(c.t, v * 0.8); if ([0, 3, 6, 10, 13].includes(c.s)) I.rim(c.t, v * 0.7); },
      land: (t, v) => { I.softKick(t, v * 0.7); I.chop(t, ch(3, 0), v * 0.6, 0.3, 0.8); },
      push: (t, v) => I.rim(t, v * 0.35),
      licks: [
        [[0, 4, 3, 0], [3, 6, 3, 0], [6, 7, 4, 0], [10, 6, 2, 1], [12, 4, 3, 0], [16, 2, 3, 0], [19, 4, 3, 0], [22, 6, 4, 0], [26, 4, 2, 1], [28, 2, 4, 0]],
        [[2, 7, 2, 0], [4, 8, 2, 1], [6, 7, 2, 0], [8, 6, 3, 0], [11, 4, 5, 0], [18, 6, 2, 0], [20, 7, 2, 1], [22, 6, 2, 0], [24, 4, 3, 0], [27, 2, 5, 0]],
        [[0, 2, 2, 0], [2, 4, 1, 1], [3, 6, 3, 0], [8, 4, 2, 0], [10, 2, 1, 1], [11, 0, 3, 0], [16, 2, 2, 0], [18, 4, 1, 1], [19, 6, 3, 0], [22, 7, 2, 1], [24, 9, 3, 0], [27, 7, 4, 0]],
      ],
      riff: [[0, 0, 3], [3, 0, 1], [6, 4, 2], [8, 4, 3], [11, 4, 1], [14, 0, 2]], comp: [3, 6, 11, 14],
    },
    // OBSERVATORY — slow triplets. Bells, far apart; the pattern slips a step in its second bar. Music box for tricks.
    obs: {
      sub: 3, oct: 0, toct: 1, harm: 4,
      lead: (t, m, v) => I.bell(t, m, v * 2.0, out(), 1.3),
      trick: (t, m, v) => I.musicbox(t, m, v * 1.9),
      stab: (t, v) => I.pad(t, ch(3, 0), 1.4, v * 1.8),
      bass: (t, m, d, v) => I.drone(t, m, d, v * 0.5),
      perc: (c, v) => { if (Math.random() < 0.4) I.crackle(c.t, v * 2); },
      land: (t, v) => I.bell(t, E.deg(0, -1), v * 0.8, out(), 2.5),
      push: (t, v, k) => I.kalimba(t, pitch(2 * (k % 3), 0), v * 0.4),
      licks: [
        [[0, 0, 2, 0], [2, 4, 2, 0], [4, 2, 2, 0], [6, 7, 2, 0], [8, 4, 2, 0], [10, 6, 2, 1], [13, 4, 2, 0], [15, 2, 2, 0], [17, 7, 2, 0], [19, 4, 2, 0], [21, 6, 2, 0], [23, 0, 1, 1]],
        [[0, 7, 3, 0], [3, 6, 3, 0], [6, 4, 6, 0], [12, 9, 3, 0], [15, 7, 3, 0], [18, 8, 6, 0]],
        [[0, 4, 1, 0], [1, 6, 1, 1], [2, 7, 4, 0], [6, 6, 1, 0], [7, 4, 1, 1], [8, 2, 4, 0], [12, 4, 1, 0], [13, 6, 1, 1], [14, 9, 4, 0], [18, 7, 1, 0], [19, 6, 1, 1], [20, 4, 4, 0]],
      ],
      riff: [[0, 0, 12]], comp: [0],
    },
    // LIDO — surf. The band has the guitars, so you take the saxophone; a fast picked run for tricks, horns and organ when you land.
    lido: {
      sub: 4, oct: 0, toct: 1, harm: 2,
      lead: (t, m, v, dur) => I.sax(t, m, Math.max(0.12, dur * 0.85), v * 0.75),
      trick: (t, m, v, dur) => I.twang(t, m, Math.max(0.12, dur), v * 0.9),
      stab: (t, v) => { I.brass(t, ch(3, 0), 0.18, v); I.organ(t, ch(3, 0), 0.24, v); },
      bass: (t, m, d, v) => I.ebass(t, m, d, v * 0.9),
      perc: (c, v) => { if (c.s % 4 === 2) I.tamb(c.t, v); if ([0, 3, 6, 11, 14].includes(c.s)) I.conga(c.t, c.s % 2 ? 150 : 115, v * 0.8); },
      land: (t, v) => { I.conga(t, 110, v * 0.8); I.snare(t, v * 0.5); },
      push: (t, v, k) => { I.tamb(t, v * 0.7); if (k % 2 === 0) I.conga(t, 115 + (k % 8) * 12, v * 0.6); },
      licks: [
        [[0, 0, 2, 0], [2, 2, 2, 0], [4, 4, 3, 0], [7, 4, 1, 1], [8, 6, 2, 0], [10, 4, 2, 1], [12, 2, 4, 0], [16, 4, 2, 0], [18, 6, 2, 0], [20, 7, 3, 0], [23, 7, 1, 1], [24, 6, 2, 0], [26, 4, 2, 1], [28, 2, 1, 0], [29, 1.5, 1, 2], [30, 0, 2, 0]],
        [[0, 7, 1, 0], [2, 7, 1, 0], [3, 7, 2, 1], [6, 6, 2, 0], [8, 4, 4, 0], [14, 2, 2, 1], [16, 7, 1, 0], [18, 7, 1, 0], [19, 7, 2, 1], [22, 9, 2, 0], [24, 8, 2, 0], [26, 7, 1, 1], [27, 6, 1, 1], [28, 4, 4, 0]],
        [[0, 4, 5, 0], [6, 3.5, 1, 2], [7, 4, 1, 1], [8, 6, 4, 0], [12, 7, 4, 0], [16, 9, 5, 0], [22, 8, 2, 1], [24, 7, 2, 0], [26, 6, 2, 1], [28, 4, 4, 0]],
      ],
      riff: [[0, 0, 2], [2, 7, 1], [4, 0, 2], [6, 7, 1], [8, 4, 2], [10, 4, 1], [12, 2, 2], [14, 4, 2]], comp: [6, 14],
    },
    // THE ISLE — an old dance in triplets. A lute that skips; harp runs for tricks; frame drum and harp when you land.
    isle: {
      sub: 3, oct: 0, toct: 1, harm: 4,
      lead: (t, m, v) => I.psalt(t, m, v * 0.95),
      trick: (t, m, v, d = 0.2) => { I.recorder(t, m, 0.2, v * 0.8); I.psalt(t, m, v * 0.7); },
      stab: (t, v) => { for (const [i, m] of [E.deg(0, 0), E.deg(4, 0), E.deg(7, 0)].entries()) I.pluck(t + i * 0.025, m, v * 0.8); },
      bass: (t, m, d, v) => I.pluck(t, m + 12, v * 0.8),
      perc: (c, v) => { if (c.s % 6 === 0) I.frame(c.t, v); else if (c.s % 3 === 0) I.tamb(c.t, v * 0.6); else if (c.s % 3 === 2) I.frame(c.t, v * 0.4); },
      land: (t, v) => { I.frame(t, v); I.pluck(t, E.deg(0, 0), v * 0.7); I.pluck(t + 0.03, E.deg(4, 0), v * 0.6); },
      push: (t, v) => I.frame(t, v * 0.5),
      licks: [
        [[0, 0, 2, 0], [2, 1, 1, 1], [3, 2, 2, 0], [5, 3, 1, 1], [6, 4, 3, 0], [9, 7, 2, 0], [11, 6, 1, 1], [12, 5, 2, 0], [14, 4, 1, 1], [15, 3, 2, 0], [17, 2, 1, 1], [18, 1, 3, 0], [21, 0, 3, 0]],
        [[0, 4, 1, 0], [1, 5, 1, 1], [2, 4, 1, 1], [3, 2, 3, 0], [6, 4, 1, 0], [7, 5, 1, 1], [8, 6, 1, 1], [9, 7, 3, 0], [12, 9, 2, 0], [14, 8, 1, 1], [15, 7, 2, 0], [17, 6, 1, 1], [18, 4, 6, 0]],
        [[0, 7, 3, 0], [3, 4, 2, 0], [5, 5, 1, 1], [6, 6, 2, 0], [8, 5, 1, 1], [9, 4, 3, 0], [12, 2, 2, 0], [14, 3, 1, 1], [15, 4, 2, 0], [17, 2, 1, 1], [18, 0, 6, 0]],
      ],
      riff: [[0, 0, 3], [3, 4, 2], [5, 4, 1], [6, 0, 3], [9, 4, 3]], comp: [0, 6],
    },
  };
  // places inside a district (R.spots): the district's licks, another voice
  // quiet lines for quiet rooms: chord tones and their neighbours, long notes, no syncopation
  const SOFT = [
    [[0, 0, 4, 0], [4, 2, 4, 0], [8, 4, 4, 0], [12, 7, 6, 0], [18, 6, 2, 1], [20, 4, 4, 0], [24, 2, 4, 0], [28, 4, 4, 0]],
    [[0, 7, 6, 0], [6, 6, 2, 1], [8, 4, 6, 0], [14, 5, 2, 1], [16, 4, 4, 0], [20, 2, 4, 0], [24, 0, 8, 0]],
    [[0, 4, 4, 0], [4, 5, 2, 1], [6, 6, 2, 1], [8, 7, 8, 0], [16, 9, 4, 0], [20, 7, 4, 0], [24, 4, 8, 0]],
  ];
  const PLACE = {
    crag: { lead: (t, m, v, dur) => I.flute(t, m, Math.max(0.15, dur * 0.9), v * 0.6), trick: (t, m, v) => I.kalimba(t, m, v) },
    site: { lead: (t, m, v) => I.metal(t, m, v * 0.45, out(), 0.35), trick: (t, m, v) => I.woodblock(t, m, v * 0.8), stab: (t, v) => { I.clank(t, v); I.skank(t, ch(3, 0), v * 0.7); } },
    roman: { lead: (t, m, v) => I.psalt(t, m, v * 0.9), trick: (t, m, v) => I.harp(t, m, v * 0.9) },
    // inside: the band there lends you an instrument, and nothing of the street outside comes in
    museum: { lead: (t, m, v, dur) => I.clar(t, m, Math.max(0.14, dur * 0.9), v * 0.7), trick: (t, m, v) => I.marimba(t, m, v * 0.9), stab: (t, v) => ch(3, 0).forEach((m, j) => I.piano(t + j * 0.02, [m], 0.5, v * 0.6)), bass: (t, m, d, v) => I.upright(t, m, d, v * 0.7), perc: (c, v) => { if (c.s % 8 === 4) I.woodblock(c.t, 76, v * 0.35); }, land: (t, v) => I.marimba(t, E.deg(0, -1), v * 0.8), push: (t, v) => I.woodblock(t, 72, v * 0.3), hiss: 0.6, plain: 1 },
    river: { lead: (t, m, v, dur) => I.flute(t, m, Math.max(0.2, dur * 0.95), v * 0.6), trick: (t, m, v) => I.harp(t, m, v), stab: (t, v) => ch(4, 0).forEach((m, j) => I.harp(t + j * 0.045, m, v * 0.8)), bass: (t, m, d, v) => I.cello(t, m, Math.max(0.5, d), v * 0.5), perc: () => {}, land: (t, v) => { I.harp(t, E.deg(0, -1), v); I.harp(t + 0.05, E.deg(4, -1), v * 0.8); }, push: (t, v, k) => I.harp(t, pitch(2 * (k % 4), 0), v * 0.35), hiss: 0.3, plain: 1, licks: SOFT },
    ink: { lead: (t, m, v, dur) => I.zither(t, m, Math.max(0.3, dur), v * 0.95), trick: (t, m, v, dur) => I.xiao(t, m, Math.max(0.2, dur || 0.2), v * 0.7), stab: (t, v) => ch(3, 0).forEach((m, j) => I.zither(t + j * 0.05, m, 0.8, v * 0.8)), bass: (t, m, d, v) => I.zither(t, m + 12, 1.2, v * 0.8), perc: (c, v) => { if (c.s === 0 && c.bar % 2 === 0) I.woodblock(c.t, 74, v * 0.4); }, land: (t, v) => I.tom ? I.tom(t, 62, v * 0.35) : 0, push: (t, v) => I.woodblock(t, 79, v * 0.25), hiss: 0.45, brush: 1, plain: 1, licks: SOFT },
    shapes: { lead: (t, m, v) => I.marimba(t, m, v), trick: (t, m, v) => I.vibes(t, m, v * 0.9, out(), 0.5), stab: (t, v) => ch(3, 0).forEach((m, j) => I.piano(t + j * 0.015, [m], 0.3, v * 0.7)), bass: (t, m, d, v) => I.upright(t, m, d, v * 0.8), perc: (c, v) => { if (c.s % 4 === 2) I.brush(c.t, v * 0.5); }, land: (t, v) => { I.softKick(t, v * 0.7); I.marimba(t, E.deg(0, -1), v * 0.7); }, push: (t, v) => I.rim(t, v * 0.4), hiss: 0.5, plain: 1 },
    stilllife: { lead: (t, m, v, dur) => I.harpsi(t, m, Math.max(0.15, dur), v * 0.9), trick: (t, m, v) => I.psalt(t, m, v * 0.8), stab: (t, v) => ch(4, 0).forEach((m, j) => I.harpsi(t + j * 0.035, m, 0.7, v * 0.7)), bass: (t, m, d, v) => I.cello(t, m, Math.max(0.4, d), v * 0.6), perc: () => {}, land: (t, v) => I.cello(t, E.deg(0, -2), 0.5, v * 0.6), push: (t, v, k) => I.psalt(t, pitch(2 * (k % 4), 0), v * 0.3), hiss: 0.3, plain: 1, licks: SOFT },
    klimt: { lead: (t, m, v, dur) => I.fiddle(t, m, Math.max(0.2, dur * 0.95), v * 0.65), trick: (t, m, v) => I.musicbox(t, m + 12, v * 0.8), stab: (t, v) => ch(4, 0).forEach((m, j) => I.harp(t + j * 0.04, m, v * 0.8)), bass: (t, m, d, v) => I.cello(t, m, Math.max(0.4, d), v * 0.5), perc: () => {}, land: (t, v) => { I.harp(t, E.deg(0, -1), v); I.harp(t + 0.05, E.deg(4, -1), v * 0.8); }, push: (t, v, k) => I.harp(t, pitch(2 * (k % 4), 0), v * 0.3), hiss: 0.3, plain: 1, licks: SOFT },
    schiele: { lead: (t, m, v, dur) => I.clar(t, m, Math.max(0.14, dur * 0.9), v * 0.7), trick: (t, m, v, dur) => I.fiddle(t, m, Math.max(0.16, dur || 0.2), v * 0.6), stab: (t, v) => ch(3, 0).forEach((m, j) => I.piano(t + j * 0.02, [m], 0.3, v * 0.7)), bass: (t, m, d, v) => I.upright(t, m, d, v * 0.7), perc: (c, v) => { if (c.s % 8 === 4) I.woodblock(c.t, 74, v * 0.35); }, land: (t, v) => I.woodblock(t, 62, v * 0.5), push: (t, v) => I.woodblock(t, 70, v * 0.25), hiss: 0.5, plain: 1 },
    hokusai: { lead: (t, m, v) => { I.banjo(t, m, v * 0.9); I.pluck(t, m, v * 0.5, undefined, 0.35); }, trick: (t, m, v, dur) => I.xiao(t, m, Math.max(0.2, dur || 0.2), v * 0.7), stab: (t, v) => { I.tom(t, 42, v * 0.8); I.frame(t, v * 0.5); }, bass: (t, m, d, v) => I.zither(t, m + 12, 1, v * 0.8), perc: (c, v) => { if (c.s % 8 === 4) I.tek(c.t, v * 0.4); }, land: (t, v) => { I.tom(t, 42, v * 0.6); I.kick(t, v * 0.4); }, push: (t, v) => I.tek(t, v * 0.3), hiss: 0.9, plain: 1 },
    kandinsky: { lead: (t, m, v, dur) => I.vibes(t, m, v * 0.9, out(), 0.6), trick: (t, m, v) => I.marimba(t, m + 12, v * 0.8), stab: (t, v) => ch(3, 0).forEach((m, j) => I.piano(t + j * 0.015, [m + (j === 1 ? 1 : 0)], 0.3, v * 0.7)), bass: (t, m, d, v) => I.upright(t, m, d, v * 0.7), perc: (c, v) => { if (c.s % 4 === 2) I.brush(c.t, v * 0.4); }, land: () => {}, push: (t, v) => I.rim(t, v * 0.35), hiss: 0.4, plain: 1 },
    cubist: { lead: (t, m, v) => { I.pluck(t, m, v * 0.9, undefined, 0.5); }, trick: (t, m, v, dur) => I.clar(t, m, Math.max(0.12, dur || 0.16), v * 0.6), stab: (t, v) => ch(4, 0).forEach((m, j) => I.pluck(t + j * 0.014, m, v * 0.7, undefined, 0.7)), bass: (t, m, d, v) => I.upright(t, m, d, v * 0.7), perc: (c, v) => { if (c.s % 8 === 4) I.brush(c.t, v * 0.5); }, land: (t, v) => I.woodblock(t, 58, v * 0.5), push: (t, v) => I.woodblock(t, 66, v * 0.25), hiss: 0.5, plain: 1 },
    rembrandt: { lead: (t, m, v) => { I.pluck(t, m, v, undefined, 0.8); I.psalt(t + 0.006, m, v * 0.3); }, trick: (t, m, v, dur) => I.cello(t, m - 12, Math.max(0.25, dur || 0.3), v * 0.6), stab: (t, v) => ch(4, 0).forEach((m, j) => I.pluck(t + j * 0.04, m, v * 0.7, undefined, 0.9)), bass: (t, m, d, v) => I.cello(t, m, Math.max(0.5, d), v * 0.5), perc: () => {}, land: (t, v) => I.softKick(t, v * 0.5), push: () => {}, hiss: 0.3, plain: 1, licks: SOFT },
    opera: { lead: (t, m, v, dur) => I.fiddle(t, m, Math.max(0.16, dur * 0.95), v * 0.7), trick: (t, m, v) => I.harp(t, m, v), stab: (t, v) => I.brass(t, ch(3, 0), 0.3, v * 0.7), bass: (t, m, d, v) => I.cello(t, m, Math.max(0.3, d), v * 0.6), perc: () => {}, land: (t, v) => { I.harp(t, E.deg(0, -1), v); I.softKick(t, v * 0.6); }, push: (t, v, k) => I.harp(t, pitch(2 * (k % 4), 0), v * 0.3), hiss: 0.6, plain: 1, licks: SOFT },
    minster: { lead: (t, m, v, dur) => I.cornet(t, [m], Math.max(0.16, dur * 0.95), v * 0.6), trick: (t, m, v, dur) => I.bourdon(t, [m], Math.max(0.14, dur || 0.2), v * 0.7), stab: (t, v) => I.plein(t, ch(3, 0), 0.5, v * 0.5), bass: (t, m, d, v) => I.pedale(t, [m], Math.max(0.3, d), v * 0.6), perc: () => {}, land: (t, v) => I.bell(t, E.deg(0, -1), v * 0.4, out(), 2.5), push: () => {}, hiss: 0.6, plain: 1, licks: SOFT },
    skydeck: { lead: (t, m, v) => I.bell(t, m, v * 0.5, out(), 1.8), trick: (t, m, v) => I.glock(t, m, v * 0.8) },
  };

  // one figure per trick, in steps from the trick's note: the shape is the move
  const FIG = {
    '360 SPIN': [0, 1, 0, -1, 0],                    // once round the note
    'BACKFLIP': [4, 2, 0, -3, 0],                    // over backwards: down, under, back up
    'FRONTFLIP': [-3, 0, 2, 4, 7],                   // forwards: up and over
    'FLATSPIN 540': [0, 1, 0, -1, 0, 1, 2],          // one and a half times round, ending a third up
    'CORKSCREW': [0, 2, 1, 3, 2, 4],                 // twisting thirds
    'MISTY 720': [0, 1, -1, 0, 2, 3, 1, 2, 4],       // twice round, climbing
    'GRIND SWITCH': [4, 0],                          // a snap; it also turns the rail's tune upside down
    'FLAIL': [0, -0.5],                              // the note, then the wrong one next to it
  };

  // ---------- state ----------
  const G = { on: false, end: null, n: 0, seed: 0, voice: 'rail', h: 0, inv: false, i0: -1, scr: null };
  const M = { q: [], pushK: 0, pushT: -9, airN: 0, airTricks: 0, L: 0, last: '' };
  const where = () => { const sp = E.R.spots || {}; for (const k in PLACE) if ((sp[k] || 0) > 0.5) return k; return ''; };
  const cur = () => {
    const S = STYLE[E.dom.key] || STYLE.park, sp = E.R.spots || {};
    for (const k in PLACE) if ((sp[k] || 0) > 0.5) return Object.assign({}, S, PLACE[k]);
    return S;
  };
  // chord roots stay close together (−3…3 steps from the key note) so a lick doesn't leap when the chord changes
  const cd = () => ((E.H.deg % 7) + 10) % 7 - 3;
  function pitch(p, oct = 0, hi = 88) { const f = Math.ceil(p); return E.fold(E.deg(cd() + f, oct) - (f !== p ? 1 : 0), hi); }
  const lowp = (p) => { let m = E.deg(cd() + p, -2); while (m < 36) m += 12; while (m > 55) m -= 12; return m; };

  // ---------- the rail's own noise, tuned to the chord ----------
  function scrapeOn() {
    const x = E.ctx, src = x.createBufferSource(); src.buffer = E.noiseBuf; src.loop = true;
    const bp = x.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 9; bp.frequency.value = 1200;
    const g = x.createGain(); g.gain.value = 0; src.connect(bp); bp.connect(g); g.connect(E.sfxOut); src.start();
    G.scr = { src, bp, g };
  }
  function scrapeOff() { if (!G.scr) return; const t = E.ctx.currentTime; G.scr.g.gain.setTargetAtTime(0, t, 0.05); G.scr.src.stop(t + 0.4); G.scr = null; }

  // ---------- grinding ----------
  function grindStart(info = {}) {
    if (!E.ctx) return;
    if (G.scr) scrapeOff();
    G.on = true; G.end = null; G.n = 0; G.i0 = -1; G.inv = false; G.voice = info.voice || 'rail'; G.h = info.h || 0; G.seed = Math.abs(info.seed | 0);
    if (G.voice !== 'cable' && G.voice !== 'float') scrapeOn();
  }
  function grindEnd(q) { if (G.on) G.end = q || 'good'; G.on = false; scrapeOff(); }
  function cadence(c, q) {
    const S = c.S, bars = G.n / c.per, oct = S.oct + (G.h > 6 ? 1 : 0), hit = q === 'perfect';
    if (bars < 0.5) return;
    const fig = bars < 1.5 ? [7] : bars < 4 ? [8, 7] : [9, 8, 7], tl = c.t + (fig.length - 1) * c.sd;
    fig.forEach((p, j) => S.lead(c.t + j * c.sd, pitch(p, oct), j === fig.length - 1 ? 0.75 : 0.55, j === fig.length - 1 ? c.sd * 4 : c.sd, j === fig.length - 1));
    if (bars >= 4 || hit) { S.stab(tl, hit ? 0.6 : 0.45); S.bass(tl, lowp(0), c.sd * 4, 0.6); }
    if (hit) S.trick(tl, pitch(11, S.toct, 96), 0.3, c.sd * 3);
  }
  function grind(c) {
    const S = c.S, R = E.R;
    if (G.end) { const q = G.end; G.end = null; cadence(c, q); if (G.n > c.per * 1.4 && G.lick) M.echo = { lick: G.lick, sub: S.sub, key: E.dom.key, inv: G.inv, at: null }; return; }
    if (!G.on || !R.grinding) return;
    const pos = (c.bar % 2) * c.per + c.s;
    if (G.i0 < 0) G.i0 = c.i - pos;                  // phrases are counted from the bar pair the grind began in
    G.n++; G.h = R.grindH ?? G.h;
    const sp = R.speed || 0, vc = G.voice, lvl = sp < 5 ? 0 : sp < 10 ? 1 : 2;
    const ph = Math.floor((c.i - G.i0) / (2 * c.per)), part = ph % 4;      // 0 the lick · 1 with a second voice · 2 a third higher · 3 with bass and stabs
    const licks = S.licks, lick = licks[(G.seed + Math.floor(ph / 4)) % licks.length]; G.lick = lick; M.echo = null;
    M.last = `lick ${(G.seed + Math.floor(ph / 4)) % licks.length + 1}, part ${part + 1}${G.inv ? ', upside down' : ''}`;
    // what runs under it
    const pv = 0.3 + Math.min(0.35, sp / 40);
    if (vc === 'metro') { if (c.s % 2 === 0) I.clack(c.t, c.s % c.S.sub === 0 ? 0.36 : 0.22); if (c.s === 0 && c.bar % 2 === 0) I.sub(c.t, lowp(0), c.sd * 7, 0.4); }
    else if (vc === 'cable') { if (c.s === 0 && c.bar % 2 === 0) I.waves(c.t, c.sd * c.per * 2, 0.45); }
    else if (vc === 'float') { if (c.s % 2 === 0 || Math.random() < 0.4) I.drops(c.t, 0.8 + pv * 2, undefined, c.s % c.S.sub === 0 ? pitch([0, 4, 2, 6][Math.floor(c.s / c.S.sub) % 4], 2, 100) : null); if (c.s % (2 * c.S.sub) === c.S.sub) I.shaker(c.t, pv); }      // (a pool's float line: the water answers)
    else S.perc(c, pv);
    if (G.scr) { G.scr.bp.Q.value = S.brush ? 1.2 : S.plain ? 4 : 9; G.scr.bp.frequency.setTargetAtTime(Math.min(5000, E.midiF(pitch(0, 2, 96)) * (1 + sp / 60)), c.t, 0.06); G.scr.g.gain.setTargetAtTime(Math.min(0.09, 0.015 + sp / 260) * (S.hiss ?? 1), c.t, 0.08); }
    if (part >= 1 && c.s === 0 && vc !== 'cable') S.bass(c.t, lowp(0), c.sd * (part === 3 ? 3 : 6), 0.55);
    if (part === 3 && S.comp.includes(c.s) && vc !== 'cable' && vc !== 'balcony') S.stab(c.t, 0.3);
    // the tune
    const oct = S.oct + (G.h > 6 ? 1 : 0), up = part === 2 ? 2 : 0;
    for (const [st, p0, len, lv] of lick) {
      if (st !== pos || lv > lvl) continue;
      if ((vc === 'cable' || vc === 'balcony' || vc === 'metro') && lv > 0) continue;       // these rails keep to the plain line
      const p = (G.inv ? 8 - p0 : p0) + up, m = pitch(p, oct), dur = len * c.sd, strong = c.s % S.sub === 0;
      const v = U.clamp(0.35 + sp / 30, 0.35, 0.8) * (strong ? 1 : 0.82);
      if (vc === 'cable') { if (len >= 2) { I.pad(c.t, [m - 12, pitch(p + 2, oct - 1)], dur * 1.6, 1.3, out(), 1 + G.h / 30); I.bell(c.t, m + 12, 0.16, out(), 2); } continue; }
      if (vc === 'balcony') { I.musicbox(c.t, E.fold(m + 12, 96), v * 0.7); continue; }
      S.lead(c.t, m, vc === 'ledge' ? v * 0.75 : v, vc === 'ledge' ? dur * 0.5 : dur, strong);
      if (vc === 'pipe' && strong && !S.plain) I.metal(c.t, m - 12, v * 0.4, out(), 0.35);
      if (part >= 1 && lv === 0) S.lead(c.t, pitch(p + S.harm, oct), v * 0.4, dur, false);
    }
  }

  // after a long grind the band takes up what you played: a bar or two later, two bars of it on the place's second voice,
  // then two bars a third higher with everyone joining in, softer
  function echo(c) {
    const e = M.echo; if (!e) return; if (e.key !== E.dom.key || e.sub !== c.S.sub) { M.echo = null; return; }
    if (e.at === null) { if (c.s === 0 && c.bar % 2 === 0) e.at = c.i; else return; }
    const n = c.i - e.at, len = 2 * c.per; if (n >= 2 * len) { M.echo = null; return; }
    const two = n >= len, pos = n % len;
    for (const [st, p0, l, lv] of e.lick) if (st === pos && lv < 2) { const p = (e.inv ? 8 - p0 : p0) + (two ? 2 : 0), d = l * c.sd; c.S.trick(c.t, pitch(p, c.S.oct, 90), two ? 0.42 : 0.5, d); if (two) c.S.lead(c.t, pitch(p - 2, c.S.oct), 0.34, d, false); }
    if (two && pos === 0) I.strings && I.strings(c.t, ch(3, 0), c.sd * len * 0.95, 0.4); M.last = 'the band has your tune';
  }

  // ---------- tricks ----------
  function trick(n = 1, q = 'good', name = '360 SPIN', where = 'air') {
    if (!E.ctx) return;
    if (where === 'grind') G.inv = !G.inv; else M.airTricks++;
    M.q.push((c) => {
      const S = c.S, miss = q === 'miss', fig = miss ? FIG.FLAIL : (FIG[name] || FIG['360 SPIN']);
      const k = Math.max(0, n - 1), a = 2 * (k % 4) + 7 * (Math.floor(k / 4) % 2);     // a run climbs the chord, then the octave
      const last = fig.length - 1, tl = c.t + last * c.sd;
      fig.forEach((p, j) => {
        const t = c.t + j * c.sd, end = j === last;
        S.trick(t, pitch(a + p, S.toct, 93), (end ? 0.7 : 0.5) * (miss ? 0.6 : 1), end ? c.sd * 3 : c.sd * 0.9);
        if (n >= 3 && !miss && (end || j % 2 === 0)) S.trick(t, pitch(a + p + S.harm, S.toct, 93), 0.28, c.sd);
      });
      M.last = `${miss ? 'FLAIL' : name}, from chord tone ${k % 4 + 1}${n >= 3 && !miss ? ', harmonised' : ''}`;
      if (miss) { I.rim(c.t, 0.5); return; }
      if (q === 'perfect') S.trick(tl, pitch(a + fig[last] + 7, S.toct, 98), 0.26, c.sd * 3);
      if (n >= 5 || (q === 'perfect' && n >= 3)) S.stab(tl, 0.45);
      const ans = E.buskAnswer(c.sd * 4 / S.sub); if (ans) ans(c.t);
    });
  }

  // ---------- landing, pushing, jumping ----------
  const whoosh = (peak, f0, f1, dur) => { const t = E.ctx.currentTime + 0.005, g = E.gain(E.sfxOut, 0); E.env(g, t, 0.006, peak, dur); const f = E.filt('bandpass', f0, 1.5, g); f.frequency.exponentialRampToValueAtTime(f1, t + dur); E.noise(t, dur + 0.04, f); };
  function land(h = 1, info = {}) {
    if (!E.ctx) return;
    const t = E.ctx.currentTime + 0.005, g = E.gain(E.sfxOut, 0); E.env(g, t, 0.002, 0.22 * Math.min(1.3, h), 0.1);
    const o = E.osc('sine', 110, t, 0.13, g); o.frequency.exponentialRampToValueAtTime(50, t + 0.09);
    const combo = info.combo || 0, clean = info.clean !== false;
    M.airTricks = 0; M.airN = 0;
    if (h <= 0.5 && combo < 2) return;
    M.q.push((c) => {
      const S = c.S;
      if (!clean && combo >= 1) { I.rim(c.t, 0.6); S.trick(c.t, pitch(0, S.toct - 1), 0.3, c.sd); S.trick(c.t, pitch(-0.5, S.toct - 1), 0.3, c.sd); M.last = 'sloppy landing'; return; }
      if (combo >= 2) {
        S.stab(c.t, 0.45 + Math.min(0.35, combo * 0.07)); S.bass(c.t, lowp(0), c.sd * 4, 0.6);
        if (combo >= 4) [11, 9, 7].forEach((p, j) => S.trick(c.t + (j + 1) * c.sd, pitch(p, S.toct, 93), 0.4 + j * 0.08, j === 2 ? c.sd * 3 : c.sd));
        M.last = `clean landing after ${combo}`; return;
      }
      S.land(c.t, 0.5 * Math.min(1.3, h));
    });
  }
  function push(onBeat) {
    if (!E.ctx) return;
    whoosh(onBeat ? 0.12 : 0.07, 900, onBeat ? 3000 : 1400, 0.16);
    if (!onBeat) { M.pushK = 0; return; }
    const now = E.ctx.currentTime, spb = 60 / E.clk.bpm * E.dom.f;
    M.pushK = now - M.pushT < spb * 2.5 ? M.pushK + 1 : 0; M.pushT = now;
    const k = M.pushK; M.q.push((c) => c.S.push(c.t, 0.7, k));       // k: how many pushes in a row have been on the beat
  }
  function jump(onBeat) {
    if (!E.ctx) return;
    whoosh(0.25, 700, onBeat ? 2600 : 1600, 0.18);
    if (onBeat) M.q.push((c) => c.S.lead(c.t, pitch(4, c.S.oct + 1), 0.28, c.sd, false));
  }
  // a long jump with no tricks in it: chord tones climb on the beat until you come down
  function air(c) {
    const R = E.R;
    if (!R.air || (R.airTime || 0) < 0.9 || M.airTricks > 0) { if (!R.air) M.airN = 0; return; }
    if (c.s % c.S.sub !== 0) return;
    const n = M.airN++; c.S.lead(c.t, pitch(2 * (n % 4) + 7 * (Math.floor(n / 4) % 2), c.S.oct + 1, 93), Math.min(0.4, 0.2 + n * 0.03), c.sd * 2, false);
  }
  // a run of tricks and grinds without touching the ground: the district's bass riff, then its stabs
  function combo(c) {
    const S = c.S, target = U.clamp(((E.R.combo || 0) - 1) / 4, 0, 1);
    M.L += (target - M.L) * (target > M.L ? 0.3 : 0.03);
    const L = M.L; if (L < 0.08) return;
    if (L > 0.25) { for (const [st, p, len] of S.riff) if (st === c.s) S.bass(c.t, lowp(p), len * c.sd, L * 0.5); }
    else if (c.s === 0) S.bass(c.t, lowp(0), c.sd * 3, L * 0.5);
    if (L > 0.3 && !G.on) S.perc(c, L * 0.35);
    if (L > 0.6 && S.comp.includes(c.s) && !(G.on && Math.floor((c.i - G.i0) / (2 * c.per)) % 4 === 3)) S.stab(c.t, L * 0.3);
  }

  // ---------- the grid: the district's own (16ths, or triplets where the music is in triplets) ----------
  function tick(T, t, td) {
    const d = E.dom, S = cur(), stepT = E.TPB * d.f / S.sub;
    if (T % stepT !== 0) return;
    const i = T / stepT, per = d.beats * S.sub, s = i % per, sd = stepT * td;
    const c = { t: d.swing && S.sub === 4 && s % 2 === 1 ? t + d.swing * sd : t, s, bar: Math.floor(i / per), i, sd, per, S };
    while (M.q.length) { const f = M.q.shift(); try { f(c); } catch (e) { console.warn('moves', e); } }
    try { grind(c); combo(c); air(c); echo(c); } catch (e) { console.warn('moves', e); }
  }
  // the other sounds that use a district's lead (hint, ripple, bounce) take the new one
  function install(engine) {
    E = engine; I = E.I;
    for (const k in STYLE) if (E.KIT[k]) { E.KIT[k].oldLead = E.KIT[k].oldLead || E.KIT[k].lead; }
  }
  function useLeads(on) { for (const k in STYLE) if (E.KIT[k]) E.KIT[k].lead = on ? (t, m, v, dur) => STYLE[k].lead(t, m, v, dur || 0.2, false) : E.KIT[k].oldLead; }
  return { where, STYLE, PLACE, FIG, G, M, install, useLeads, tick, grindStart, grindEnd, trick, land, push, jump, pitch };
})();
if (typeof module !== 'undefined') module.exports = MOVES;

// what the weather and the evening add (weather.js, events.js), driven by the page
const WX = (() => { const S = { rain: 0, snow: 0, white: 0, fog: 0, cover: 0 };
  const music = { v: 1, step(c, bar) {
    const E = Sound._E, I = E.I, r = S.rain, s = S.snow * (0.4 + 0.6 * S.white), f = S.fog; music.v = 1 - 0.16 * Math.min(1, r) - 0.24 * Math.min(1, s) - 0.14 * f; if (!I.piano) return;
    if (typeof EV !== 'undefined') EV.step(c, bar);
    const dry = S.cover * 0.5;
    // rain: chord notes falling on the piano, more of them the harder it rains; the drops themselves, on their own time
    if (r > 0.12) { if (Math.random() < 0.09 * r && c.ds % 2 === 0) I.piano(c.t, [E.chord(4, 1)[Math.floor(Math.random() * 4)] + (Math.random() < 0.35 ? 12 : 0)], 0.9, 0.32 + Math.random() * 0.2); if (Math.random() < 0.4 * r) I.drops(c.t + Math.random() * c.dsd, 0.65 * r * (1 - dry)); if (c.ds === 0 && c.di % 32 === 0) I.strings(c.t, E.chord(3, 0), c.dsd * 31, 0.42 * Math.min(1, r)); }
    // snow: a music box and small bells far apart, a sleigh bell on the beat
    if (s > 0.12) { if (c.ds === 0) I.tamb(c.t, 0.26 * s); if (c.ds === 2 && Math.random() < 0.5) I.tamb(c.t, 0.1 * s); if (c.ds % 2 === 0 && Math.random() < 0.13 * s) I.musicbox(c.t, E.chord(4, 2)[Math.floor(Math.random() * 4)], 0.56); if (c.ds === 0 && c.di % 32 === 16) I.choir(c.t, E.chord(3, 0), c.dsd * 15, 0.52 * s); }
    // fog: a foghorn down on the lake, slow glass
    if (f > 0.4) { if (c.ds === 0 && c.di % 128 === 32) I.foghorn(c.t, 0.4 * f); if (c.ds === 0 && Math.random() < 0.12 * f) I.bell(c.t, E.deg([0, 4, 7, 9][Math.floor(Math.random() * 4)], 1), 0.22, undefined, 3.2); }
  } };
  return { S, music };
})();
const EV = (() => { const S = { fire: 0, aurora: 0 };
  // (the sound of a rocket: a whistle up, a drum, a run on the harp)
  function shell(t, beats, spb) { const E = Sound._E, I = E.I, k = Math.floor(Math.random() * 4), h = Math.floor(Math.random() * 6), up = beats * spb, T = t + up; I.tom(T + 0.05, 62 + k * 6, 0.55); I.crash(T + 0.04, 0.16); for (let j = 0; j < 4; j++) I.harp(T + j * spb * 0.25, E.chord(4, 1)[(j + h) % 4] + (j > 2 ? 12 : 0), 0.4 - j * 0.06); if (k === 0) for (let j = 0; j < 14; j++) I.crackle(T + 0.5 + Math.random() * 1.3, 0.8); I.whistle(t, 74 + h, 86 + h, up * 0.9, 0.10); }
  function step(c) { const E = Sound._E, I = E.I, spb = c.dsd * 4;
    if (S.fire && c.ds === 0) { const b = Math.floor(c.di / 4) % 8; if (b % 4 === 0 || (b === 6 && Math.random() < 0.5)) shell(c.t, 4, spb); }
    if (S.aurora && c.ds === 0 && c.di % 32 === 0) I.choir(c.t, E.chord(3, 1), c.dsd * 30, 0.32); if (S.aurora && c.ds === 2 && Math.random() < 0.25) I.glock(c.t, E.chord(4, 1)[c.di % 4], 0.14); }
  function march(c, w) {
    const E = Sound._E, I = E.I, b = c.idx % 8, bar = Math.floor(c.idx / 16), TH = SONGS.THEME; if (!I.tom) return;
    if (b === 0) I.tom(c.t, 58, w * 1.0); if (b === 4) { I.tom(c.t, 64, w * 0.45); I.crash(c.t, w * 0.16); } if ([2, 4, 6, 7].includes(b)) I.snare(c.t, w * (b === 4 ? 0.5 : 0.24)); if (c.idx % 32 > 27) I.snare(c.t, w * 0.3);
    if (b === 0) I.ebass(c.t, E.chord(1, -2)[0] < 36 ? E.chord(1, -1)[0] : E.chord(1, -2)[0], c.dsd * 2.4, w * 0.6); if (b === 4) I.ebass(c.t, E.deg(E.H.deg + 4, -2), c.dsd * 2.4, w * 0.5); if (b === 2 || b === 6) I.brass(c.t, E.chord(3, 0), c.dsd * 0.9, w * 0.4);
    if (!SONGS.TH.on) { const p = TH[bar % 8], q = (c.idx % 16) / 4; for (const [at, d, l] of p) if (Math.abs(at - q) < 0.1) { const m = E.nearest(E.deg(d, 0), E.chord(4, 0).concat(E.chord(4, 1))); I.trumpet(c.t, m, l * 4 * c.dsd * 0.8, w * 1.0, undefined, false); if (bar % 16 > 7) I.trumpet(c.t, E.nearest(m - 4, E.chord(4, 0)), l * 4 * c.dsd * 0.8, w * 0.6, undefined, false); } }
  }
  // the frozen pond: the city's theme on a music box, a harp and plucked strings turning underneath
  function rink(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, bar = Math.floor(c.idx / 16); if (!I.harp) return; w *= 1.9;
    if (c.idx % 4 === 0) { const ch = E.chord(4, 0), k = q / 4; if (k === 0) I.pluck(c.t, E.chord(1, -1)[0], w * 0.7); else I.harp(c.t, ch[k], w * 0.42); }
    if (c.idx % 4 === 2) I.harp(c.t, E.chord(4, 1)[(q >> 2) % 4], w * 0.26);
    if (q === 0) I.tamb(c.t, w * 0.22);
    if (!SONGS.TH.on) for (const [at, d] of SONGS.THEME[bar % 8]) if (Math.abs(at - q / 4) < 0.1) { const m = E.nearest(E.deg(d, 1), E.chord(4, 1).concat(E.chord(4, 2))); I.musicbox(c.t, m, w * 0.85); if (bar % 16 > 7) I.glock(c.t, m + 12, w * 0.25); }
  }
  // on board the steamer: piano, fiddle and a harp in the saloon, the city's tune as a slow tea dance
  function salon(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, bar = Math.floor(c.idx / 16); if (!I.piano) return; w *= 2.4;
    const sx = c.dsd; if (q % 8 === 0) I.piano(c.t, [E.chord(1, -1)[0] - (q ? 5 : 0)], sx * 5, w * 0.55); if (q % 8 === 4) I.piano(c.t, E.chord(3, 0), sx * 3, w * 0.42); if (q % 8 === 6 && bar % 2) I.piano(c.t, E.chord(3, 0), sx * 1.5, w * 0.26);
    if (!SONGS.TH.on) for (const [at, d, len] of SONGS.THEME[bar % 8]) if (Math.abs(at - q / 4) < 0.1) { const m = E.nearest(E.deg(d, 1), E.chord(4, 1).concat(E.chord(4, 2))); if (bar % 16 < 8) I.fiddle(c.t, m, len * sx * 4 * 0.92, w * 0.6); else I.piano(c.t, [m, m + 12], len * sx * 4 * 0.95, w * 0.5); }
    if (bar % 8 === 7 && q >= 8) I.harp(c.t, E.chord(4, 1)[(q - 8) % 4] + (q >= 12 ? 12 : 0), w * 0.35);
  }
  // the winter fair: sleigh bells, a glockenspiel over low brass, the city's tune as a carol
  function fair(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, bar = Math.floor(c.idx / 16), sx = c.dsd; if (!I.tamb || !I.piano) return; w *= 2.3;
    if (q % 2 === 0) I.tamb(c.t, w * (q % 4 === 0 ? 0.30 : 0.16));
    if (q % 4 === 0) { const ch = E.chord(4, 1); I.harp(c.t, ch[(q / 4) % 4], w * 0.34); if (q === 0) I.pluck(c.t, E.chord(1, -1)[0], w * 0.6); }
    if (!SONGS.TH.on) for (const [at, d, len] of SONGS.THEME[bar % 8]) if (Math.abs(at - q / 4) < 0.1) { const m = E.nearest(E.deg(d, 1), E.chord(4, 1).concat(E.chord(4, 2))); I.glock(c.t, m + 12, w * 0.55); I.musicbox(c.t, m, w * 0.6); if (bar % 16 > 7) I.flute(c.t, m, len * sx * 3.8, w * 0.45); }
  }
  // (note:length in sixteenths; chords as bass / the three inner parts)
  const NM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, nm = (n) => NM[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12 * (+n[n.length - 1] + 1);
  const line = (S) => S.split('|').map(b => { let p = 0; const o = []; for (const w of b.trim().split(/\s+/)) { const [n, l] = w.split(':'); if (n !== 'r') o.push([p, nm(n), +l]); p += +l; } return o; }), harmony = (S) => S.split('|').map(b => b.trim().split(/\s+/).map(w => w.split(/[/,]/).map(nm)));
  // UNDER THE OLD TOWN: guitars swing in the streets, and down here it is slow deep house. A soft four on the floor, straight
  // where the street is in triplets, a chord thrown into a long echo, a sub, a sequence that opens and closes, a gliding lead
  const UG = {
    ch: [[60, 64, 67, 71], [60, 64, 67, 71], [57, 60, 64, 67], [57, 60, 64, 67], [60, 62, 65, 69], [60, 62, 65, 69], [59, 62, 67, 71], [59, 62, 64, 68]], root: [33, 33, 41, 41, 38, 38, 40, 40],
    lead: line(`E5:6 D5:2 C5:4 B4:4 | A4:10 r:2 E5:4 | G5:6 E5:2 D5:4 C5:4 | E5:12 r:4 | F5:6 E5:2 D5:4 C5:4 | A4:6 C5:2 D5:8 | E5:6 G5:2 F#5:4 D5:4 | E5:8 D5:4 B4:4`),
  };
  function underground(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 8, sx = c.dsd, sec = Math.floor(n / 8) % 4, C = UG.ch[bar], root = UG.root[bar]; if (!I.dub) return;
    const full = sec !== 0;      // (eight bars of drums and echo, then the lead twice, then the sequence alone)
    if (q % 4 === 0 && !(sec === 3 && bar === 7 && q > 7)) I.kick(c.t, w * 0.8, undefined, 105, 42, 0.26); if (q % 4 === 2) I.hat(c.t, w * 0.5, true); if (q % 2 === 1 || q % 4 === 0) I.shaker(c.t, w * (q % 4 === 3 ? 0.4 : 0.22)); if (q === 4 || q === 12) I.clap(c.t, w * 0.5); if (bar % 2 && q === 15) I.rim(c.t, w * 0.4);
    if (q === 3 || q === 10) I.dub(c.t, C, w * (q === 3 ? 1 : 0.75), undefined, 900 + 1100 * (0.5 - 0.5 * Math.cos(n / 16 * Math.PI * 2)));
    for (const [s, l, o] of [[0, 3, 0], [6, 2, 0], [11, 2, 12], [14, 2, 7]]) if (q === s) I.sub(c.t, root + (o === 7 && root > 38 ? 0 : o), sx * l, w * 0.9);
    if (sec === 0 || sec === 3 || bar > 3) { const k = [0, 2, 1, 3, 2, 0, 3, 1][(c.idx * 3) % 8]; if (q % 8 !== 7) I.seq(c.t, C[k] + (q % 4 === 3 ? 12 : 0), sx * 0.8, w * (q % 4 === 0 ? 0.9 : 0.6), undefined, 500 + 1700 * (0.5 - 0.5 * Math.cos((n + q / 16) / 8 * Math.PI))); }
    if ((sec === 1 || sec === 2)) for (const [p, m, l] of UG.lead[bar]) if (p === q) { I.glow(c.t, m, l * sx, w * 0.95); if (sec === 2 && l > 4) I.glow(c.t, E.nearest(m - 5, C.map(x => x + (m > 74 ? 12 : 0))), l * sx, w * 0.35); }
    if (n % 16 === 8 && q === 0) { I.glock(c.t, 76, w * 0.5); I.glock(c.t + sx * 3, 72, w * 0.5); I.glock(c.t + sx * 6, 67, w * 0.5); }      // (the platform's chime)
  }
  // THE ARCADE, downtown: what comes out of its open doors. Three voices and a noise, as in the old consoles
  const AR = {
    tune: line(`D5:2 F5:2 A5:2 D6:2 C6:3 A5:1 F5:2 A5:2 | Bb5:3 A5:1 G5:2 F5:2 G5:4 D5:4 | C5:2 E5:2 G5:2 C6:2 Bb5:3 G5:1 E5:2 G5:2 | A5:3 G5:1 F5:2 E5:2 F5:4 A5:4 | D6:2 D6:1 C6:1 A5:2 F5:2 D5:2 F5:2 A5:2 C6:2 | Bb5:2 D6:2 F6:2 D6:2 C6:2 Bb5:2 A5:2 G5:2 | A5:2 E5:2 G5:2 E5:2 C#5:2 E5:2 A5:2 G5:2 | F5:2 E5:2 D5:4 D6:4 r:4`),
    ch: harmony(`D3/F4,A4,D5 | G2/G4,Bb4,D5 | C3/G4,C5,E5 | F2/F4,A4,C5 | D3/F4,A4,D5 | Bb2/F4,Bb4,D5 | A2/G4,A4,C#5 | D3/F4,A4,D5`),
  };
  function arcade(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 8, sx = c.dsd, h = AR.ch[bar][0], two = n % 16 > 7; if (!I.chip) return; const t = c.t;
    for (const [p, m, l] of AR.tune[bar]) if (p === q) { I.chip(t, m, l * sx, w * 0.9); if (two && l > 1) I.chip(t + sx, m - 12, l * sx * 0.8, w * 0.3); }
    I.chip(t, h[1 + q % 3], sx * 0.45, w * 0.26); I.chip(t + sx / 2, h[1 + (q + 1) % 3] + (two ? 12 : 0), sx * 0.45, w * 0.22);      // (a chord is three notes in a hurry)
    if (q % 2 === 0) I.chip(t, h[0] + (q % 4 === 2 ? 12 : 0), sx * 1.5, w * 0.5, undefined, 'square');
    if (q % 8 === 0) I.kick(t, w * 0.55, undefined, 180, 60, 0.12); if (q % 8 === 4) I.snare(t, w * 0.4); if (q % 2 === 0) I.hat(t, w * 0.3);
    if (n % 8 === 7 && q > 11) I.chip(t, 74 + (q - 12) * 5, sx * 0.7, w * 0.4);
  }
  // THE CINEMA: a silent film is on, and somebody plays for it. Left hand strides, right hand runs a little ahead of the beat
  const CI = {
    tune: line(`C5:2 A5:3 C5:1 F5:2 A5:4 C6:4 | A5:2 F#5:3 A5:1 C6:2 A5:4 F#5:4 | B5:2 D6:3 B5:1 G5:2 B5:4 D6:4 | C6:2 Bb5:3 G5:1 E5:2 G5:4 C5:4 | C5:2 A5:3 C5:1 F5:2 A5:2 C6:2 F6:4 | E6:2 D6:3 C6:1 A5:2 F#5:4 D5:4 | G5:2 B5:2 D6:2 F6:2 E6:2 C6:2 Bb5:2 G5:2 | F5:4 A5:2 C6:2 F6:4 r:4
      | D5:2 D6:2 C#6:2 D6:2 A5:4 F5:4 | E5:2 D6:2 C#6:2 Bb5:2 A5:4 G5:4 | F5:2 A5:2 D6:2 F6:2 E6:4 D6:4 | C#6:2 E6:2 A5:2 C#6:2 E5:4 r:4 | Bb5:2 D6:3 Bb5:1 F5:2 D6:4 Bb5:4 | A5:2 C6:3 A5:1 F5:2 C6:4 A5:4 | G5:2 B5:2 D6:2 F6:2 E6:2 Bb5:2 G5:2 E5:2 | F5:2 C5:2 A5:2 C5:2 F5:4 r:4`),
    ch: harmony(`F2/A3,C4,F4 | D2/A3,C4,F#4 | G2/B3,D4,F4 | C2/Bb3,C4,E4 | F2/A3,C4,F4 | D2/A3,C4,F#4 | G2/B3,D4,F4 C2/Bb3,C4,E4 | F2/A3,C4,F4 | D2/A3,D4,F4 | A2/A3,C#4,G4 | D2/A3,D4,F4 | A2/A3,C#4,G4 | Bb2/Bb3,D4,F4 | F2/A3,C4,F4 | G2/B3,D4,F4 C2/Bb3,C4,E4 | F2/A3,C4,F4`),
  };
  function cinema(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 16, sx = c.dsd, H = CI.ch[bar], h = H[H.length > 1 && q >= 8 ? 1 : 0]; if (!I.rag) return;
    if (q % 8 === 0) { const b = h[0] + (q === 8 && H.length < 2 ? (h[0] > 40 ? -5 : 7) : 0); I.rag(c.t, b, sx * 3, w * 0.7); I.rag(c.t, b + 12, sx * 3, w * 0.45); } if (q % 8 === 4) for (const m of h.slice(1)) I.rag(c.t, m, sx * 1.6, w * 0.38);
    for (const [p, m, l] of CI.tune[bar]) if (p === q) { I.rag(c.t, m, l * sx * 1.1, w); if (n % 32 > 15 || bar > 7) I.rag(c.t, m + (m > 84 ? -12 : 12), l * sx, w * 0.4); }
    if (q % 2 === 0) I.shaker(c.t, w * 0.14);      // (the projector)
    if (bar > 7 && bar < 12 && (q % 8 === 0 || q % 8 === 3 || q % 8 === 6)) I.woodblock(c.t, q % 8 ? 79 : 74, w * 0.3);      // (the chase)
  }
  // THE CASTLE'S COURT: a pavan, danced slowly in pairs. Two recorders, a viol and a lute, four parts that move together: gentler than
  // the village's dance outside the walls, and a hundred years younger
  const PV = {
    top: line(`A4:8 A4:4 Bb4:4 | C5:6 Bb4:2 A4:4 G4:4 | F4:4 G4:4 A4:6 G4:2 | A4:12 r:4 | A4:8 C5:4 D5:4 | E5:6 D5:2 C5:4 Bb4:4 | A4:4 D5:6 C#5:2 B4:2 C#5:2 | D5:12 r:4
      | F5:8 E5:4 D5:4 | C5:6 D5:2 E5:4 C5:4 | D5:4 C5:4 Bb4:4 A4:4 | G4:4 A4:8 r:4 | D5:6 E5:2 F5:4 D5:4 | C5:4 Bb4:4 A4:4 G4:4 | A4:4 D5:6 C#5:2 B4:2 C#5:2 | D5:14 r:2`),
    alt: line(`F4:8 F4:4 G4:4 | A4:6 G4:2 F4:4 E4:4 | D4:4 E4:4 F4:4 D4:4 | E4:12 r:4 | F4:8 A4:4 Bb4:4 | C5:6 Bb4:2 A4:4 G4:4 | F4:4 A4:4 A4:4 G4:4 | F#4:12 r:4 | A4:8 G4:4 F4:4 | E4:6 F4:2 G4:4 E4:4 | F4:4 A4:4 G4:4 F4:4 | E4:4 F4:8 r:4 | F4:6 G4:2 A4:4 Bb4:4 | A4:4 G4:4 F4:4 E4:4 | F4:4 A4:4 A4:4 G4:4 | F#4:14 r:2`),
    bass: line(`D3:8 F3:4 G3:4 | F3:8 F3:4 C3:4 | D3:4 C3:4 F3:4 Bb2:4 | A2:12 r:4 | D3:8 F3:4 Bb2:4 | C3:8 F3:4 G3:4 | D3:4 F3:4 A2:8 | D3:12 r:4 | D3:8 C3:4 D3:4 | A2:6 D3:2 C3:8 | Bb2:4 F3:4 G3:4 D3:4 | C3:4 F2:8 r:4 | Bb2:6 C3:2 D3:4 G3:4 | F3:4 G3:4 D3:4 C3:4 | D3:4 F3:4 A2:8 | D3:14 r:2`),
  };
  function castle(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), bar = n % 16, sx = c.dsd, again = n % 32 > 15; if (!I.recorder) return; const go = (L, fn) => { for (const [p, m, l] of L[bar]) if (p === q) fn(m, l * sx, l); };
    go(PV.top, (m, d, l) => { if (again && l >= 6) { I.recorder(c.t, m + 14, sx, w * 0.5); I.recorder(c.t + sx, m + 12, d - sx, w * 0.8); } else I.recorder(c.t, m + 12, d, w * 0.8); }); go(PV.alt, (m, d) => I.recorder(c.t, m + 12, d, w * 0.42)); go(PV.bass, (m, d) => { I.cello(c.t, m, d, w * 0.6); I.pluck(c.t, m, w * 0.6); });
    if (q % 4 === 2) { const a = PV.alt[bar].filter(x => x[0] <= q).pop(), t = PV.top[bar].filter(x => x[0] <= q).pop(); if (a && t && q < 13) { I.pluck(c.t, a[1], w * 0.45, undefined, 0.8); I.pluck(c.t + sx, t[1] - (again ? 0 : 12), w * 0.38, undefined, 0.8); } }
    if (q === 0 || q === 8 || q === 12) I.frame(c.t, w * (q ? 0.28 : 0.5));
  }
  // THE DINER: what's on the jukebox. A slow one: triplets on the piano, four voices going ooh, a tenor saxophone. F, D minor, B flat, C
  const DN = {
    ch: harmony(`F2/A3,C4,F4 | D2/A3,D4,F4 | Bb2/Bb3,D4,F4 | C2/Bb3,C4,E4 | F2/A3,C4,F4 | D2/A3,D4,F4 | Bb2/Bb3,D4,F4 | C2/Bb3,C4,E4 | Bb2/Bb3,D4,F4 | Bb2/Bb3,C#4,F4 | F2/A3,C4,F4 | D2/A3,C4,F#4 | G2/B3,D4,F4 | G2/Bb3,D4,F4 | F2/A3,C4,F4 Bb2/Bb3,D4,F4 | F2/A3,C4,F4 C2/Bb3,C4,E4`),
    tune: line(`r:4 C4:4 F4:4 A4:4 | A4:10 G4:2 F4:4 | r:4 D4:4 F4:4 Bb4:4 | A4:4 G4:8 r:4 | r:4 C5:4 C5:4 A4:4 | A4:6 F4:2 D4:8 | r:4 F4:4 G4:4 Bb4:4 | G4:12 r:4 | D5:8 Bb4:4 F4:4 | C#5:8 Bb4:4 F4:4 | C5:6 A4:2 F4:8 | F#4:4 A4:4 C5:8 | B4:6 G4:2 F4:4 D4:4 | Bb4:6 G4:2 F4:4 E4:4 | F4:16 | r:16`),
  };
  function diner(c, w) {
    const E = Sound._E, I = E.I; if (c.ds !== 0) return; const n = Math.floor(c.idx / 4), b = n % 4, m = Math.floor(n / 4), bar = m % 16, sx = c.dsd, H = DN.ch[bar], h = H[H.length > 1 && b > 1 ? 1 : 0], T = c.t, tr = sx * 4 / 3; if (!I.rag) return;
    for (let k = 0; k < 3; k++) for (const x of h.slice(1)) I.rag(T + k * tr, x, tr * 0.8, w * (k ? 0.22 : 0.32));
    I.upright(T, h[0] + 12 + [0, 0, 7, 9][b] - (h[0] > 44 ? 12 : 0), sx * 3.4, w * (b % 2 ? 0.6 : 0.85)); if (b % 2) I.brush(T, w * 0.7); I.ride(T, w * 0.28); I.ride(T + tr * 2, w * 0.16);
    for (const [p, x, l] of DN.tune[bar]) if (Math.floor(p / 4) === b) I.sax(T + (p % 4) * sx * (p % 4 === 2 ? 4 / 3 : 1), x, l * sx * 0.95, w * 0.95);
    if (b === 0) I.choir(T, h.slice(1).map(x => x + 12), sx * (H.length > 1 ? 7.5 : 15), w * 0.5); if (bar === 14 && b === 2) for (const [k, x] of [[0, 77], [1, 81], [2, 84]]) I.vox(T + k * tr, x - 12, w * 0.3, 'o', undefined, 0.3); if (Math.random() < 0.8) I.crackle(T + Math.random() * sx * 3, w * 0.8);
  }
  // THE MUSEUM: modern art. Twelve notes in an order, none of them at home; plucked, struck and rung one at a time, with
  // plenty of white wall between them. (The same row forwards, backwards, upside down)
  const ROW = [0, 11, 3, 4, 8, 7, 9, 5, 6, 1, 2, 10];
  function museum(c, w) {
    const E = Sound._E, I = E.I, q = c.idx % 16, n = Math.floor(c.idx / 16), r = U.rng(n * 131 + 17), sx = c.dsd, form = Math.floor(n / 4) % 4; if (!I.marimba) return; let i = (n % 4) * 3; const V = ['marimba', 'pluck', 'glock', 'fiddle', 'vibes', 'woodblock', 'cello', 'bell'];
    for (let k = 0; k < 3; k++) { const s = Math.floor(r() * 5) + k * 5, x = ROW[form & 1 ? 11 - (i + k) : i + k], m = 62 + (form & 2 ? 12 - x : x) + [-12, 0, 12][Math.floor(r() * 3)], v = V[Math.floor(r() * 8)], g = w * (0.45 + r() * 0.55); if (s !== q) continue;
      if (v === 'fiddle') I.fiddle(c.t, Math.max(62, m), sx * (2 + r() * 10), g * 0.7); else if (v === 'cello') I.cello(c.t, Math.min(60, m - 12), sx * (3 + r() * 8), g * 0.8); else if (v === 'woodblock') { I.woodblock(c.t, m + 12, g * 0.6); if (r() < 0.5) I.woodblock(c.t + sx * 0.5, m + 13, g * 0.4); } else if (v === 'vibes') I.vibes(c.t, m, g, undefined, 3); else if (v === 'glock') I.glock(c.t, m, g * 0.6); else if (v === 'bell') I.bell(c.t, m - 12, g * 0.6, undefined, 3.4); else I[v](c.t, m, g); }
    if (n % 4 === 3 && q === 8) I.strings(c.t, [50, 61, 68], sx * 12, w * 0.4);
  }
  return { S, step, march, rink, salon, fair, underground, arcade, cinema, museum, diner, castle };
})();
