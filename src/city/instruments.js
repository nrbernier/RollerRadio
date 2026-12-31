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
