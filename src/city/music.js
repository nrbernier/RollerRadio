// ============================================================
//  MUSIC — one generative band that follows you around the city.
//  Every district has a recipe (tempo, meter, scale, groove, instruments);
//  where you stand blends them. The clock glides between tempos (through
//  half-time when the jump is big); harmony and meter change on bar lines.
// ============================================================
const Sound = (() => {
  let ctx = null, master, musicOut, gate, tape, mlp, sfxOut, revIn, dlyIn, dly, dlyFb, dlyLP, noiseBuf, crush, crushMix, cleanMix, conv;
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
    // lo-fi crunch path for the record cellar
    crush = ctx.createWaveShaper(); const cc = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; cc[i] = Math.round(x * 10) / 10 * 0.9 + Math.tanh(x * 2) * 0.1; } crush.curve = cc;
    crushMix = ctx.createGain(); crushMix.gain.value = 0; cleanMix = ctx.createGain(); cleanMix.gain.value = 1;
    musicOut.connect(gate); gate.connect(tape); tape.connect(cleanMix); tape.connect(crush); crush.connect(crushMix); cleanMix.connect(mlp); crushMix.connect(mlp); const up = ctx.createGain(); up.gain.value = 1.35; mlp.connect(up); up.connect(master);      // (the mix leaves room; this fills it)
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
  const VMAX = typeof STAGE !== 'undefined' ? 84 : 56, ends = [];      // (a rendered note costs a third of an oscillator one)
  const voice = (dur) => {
    const now = _E.offline ? clk.next : ctx.currentTime;
    if (ends.length > VMAX) { for (let i = ends.length - 1; i >= 0; i--) if (ends[i] < now) ends.splice(i, 1); if (ends.length > VMAX) return false; }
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
  const MODES = { major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], hijaz: [0, 1, 4, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], penta: [0, 2, 4, 7, 9] };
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
    glasshouse: (c, w) => { if (c.ds === 0 && c.dsub % 2 === 0) I.musicbox(c.t, deg([0, 2, 4, 7, 4, 2][Math.floor(c.idx / 2) % 6], 2), w * 0.9); },
    belltower: (c, w) => { if (c.ds % 2 === 0) I.bell(c.t, deg([7, 6, 4, 2, 0, 4][(c.dbar * 4 + c.ds / 2) % 6], 0), w * 0.7, musicOut, 2.6); },
    rooftop: (c, w) => { const st = SPOTS.st; if (!st.solo || c.newPhrase) st.solo = motif(U.rng(c.dbar + 7), 8, 5, 3, 0.2); for (const [ss, d, l] of st.solo) if (ss === c.ds * 2) I.trumpet(c.t, nearest(deg(d, 1), chord(4, 1)), l * c.dsd * 0.5, w, musicOut, false); },
    cellar: (c, w) => { if (Math.random() < 0.5) I.crackle(c.t, w); if (c.ds === 0 || c.ds === 2) I.kick(c.t, w * 0.8, musicOut, 100, 45, 0.3); if (c.ds === 1 || c.ds === 3) I.snare(c.t, w * 0.5); if (c.ds === 0 && c.dbar % 2 === 0) I.vox(c.t, deg(4, 0), w * 0.5, 'o', musicOut, 0.6); },
    arch: () => {},
    watertower: (c, w) => { if (c.ds === 0 && c.dbar % 2 === 0) I.drone(c.t, deg(0, -2), c.dsd * 8, w); if (c.ds % 2 === 1 && Math.random() < 0.5) I.metal(c.t, deg(Math.floor(Math.random() * 5), 0), w * 0.5, musicOut, 1.8); },
    lighthouse: (c, w) => { if (c.ds === 0 && c.dbar % 4 === 0) I.foghorn(c.t, w); },
    // the bandstand: a little brass band (tuba on the strong beats, horns on the weak, a tune on top)
    bandstand: (c, w) => {
      const st = SPOTS.st, b = c.ds;
      if (!st.band || c.newPhrase) st.band = motif(U.rng(c.dbar + 99), 16, 6, 2, 0.2);
      if (b === 0 && c.idx % 8 === 0) I.sub(c.t, chord(1, -2)[0], c.dsd * 3, w * 0.9);
      if (b === 0 && c.idx % 8 === 4) I.sub(c.t, deg(H.deg + 4, -2), c.dsd * 3, w * 0.8);
      if (b === 2) I.trumpet(c.t, chord(3, 0)[1], c.dsd * 1.4, w * 0.4, musicOut, false);
      for (const [ss, d, l] of st.band) if (ss === c.idx % 16) I.trumpet(c.t, nearest(deg(d, 1), chord(4, 1)), l * c.dsd * 0.9, w * 0.7, musicOut, false);
      if (b === 0 && c.idx % 16 === 12) I.snare(c.t, w * 0.3);
    },
    // frogs in the reeds: little croaks on the offbeats, a chorus at night
    frogs: (c, w) => { if (typeof WX !== 'undefined' && WX.S.white > 0.3) return; if (c.ds % 2 === 1 && Math.random() < 0.2 + R.night * 0.45) I.croak(c.t, deg([0, 4, 2][c.idx % 3], -1), w * (0.5 + R.night * 0.5)); },
    // the carousel's fairground organ: oom-pah-pah and a glockenspiel tune
    carousel: (c, w) => {
      const st = SPOTS.st; if (!st.organ || c.newPhrase) st.organ = motif(U.rng(c.dbar + 7), 12, 6, 2, 0.15);
      const b = Math.floor(c.idx / 4), beat3 = b % 3;
      if (c.ds === 0) { if (beat3 === 0) I.sub(c.t, chord(1, -2)[0], c.dsd * 3, w * 0.8); else I.accordion(c.t, chord(3, 0), c.dsd * 2, w * 0.8); }
      if (c.ds % 2 === 0) for (const [ss, d] of st.organ) if (ss === (c.idx / 2) % 12) I.glock(c.t, nearest(deg(d, 1), chord(3, 1)), w * 0.7);
    },
    // riding the wheel: a music box; the cable car: a pad that brightens and climbs with height
    ferrisride: (c, w) => { if (c.ds % 2 === 0) { const ct = chord(4, 2); I.musicbox(c.t, ct[(c.idx / 2) % 4] + (Math.floor(c.idx / 8) % 2 ? 0 : -12), w * 0.6); } },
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
    opera: (c, w) => EV.opera(c, w), underground: (c, w) => EV.underground(c, w), arcade: (c, w) => EV.arcade(c, w), cinema: (c, w) => EV.cinema(c, w), museum: (c, w) => EV.museum(c, w), baths: (c, w) => EV.baths(c, w), diner: (c, w) => EV.diner(c, w), library: (c, w) => EV.library(c, w), castle: (c, w) => EV.castle(c, w),
    // a market day: an accordion on the off-beats, a clarinet that turns the same few notes over and over, a tambourine
    stalls: (c, w) => {
      const st = SPOTS.st; if (!st.stall || c.newPhrase) st.stall = motif(U.rng(c.dbar + 23), 16, 7, 2, 0.12);
      if (c.idx % 8 === 0) I.sub(c.t, chord(1, -2)[c.idx % 16 ? 0 : 0], c.dsd * 3, w * 0.7);
      if (c.idx % 8 === 4 || c.idx % 8 === 6) I.accordion(c.t, chord(3, 0), c.dsd * 0.9, w * (c.idx % 8 === 4 ? 0.75 : 0.45));
      if (c.dbar % 4 !== 3) for (const [ss, d, l] of st.stall) if (ss === c.idx % 16) I.clar(c.t, nearest(deg(d, 1), chord(4, 1)), Math.max(1.5, l) * c.dsd * 0.85, w * 0.6);
      if (c.ds % 2 === 1) I.shaker(c.t, w * 0.35);
      if (c.idx % 16 === 12 && Math.random() < 0.5) I.agogo(c.t, true, w * 0.2);
    },
    crag: (c, w) => {
      const st = SPOTS.st;
      if (c.ds === 0 && c.idx % 16 === 0) I.waves(c.t, c.dsd * 18, w * 0.55);
      if (!st.alp || c.newPhrase) st.alp = motif(U.rng(c.dbar + 41), 16, 4, 3, 0.1);
      if (c.dbar % 4 < 2) for (const [ss, d, l] of st.alp) if (ss === c.idx % 16) I.brass(c.t, [nearest(deg(d, -1), chord(3, -1))], Math.max(2, l) * c.dsd * 2.2, w * 0.5);
      if (c.ds % 2 === 1 && Math.random() < 0.07) I.cowbell(c.t, w * (0.15 + Math.random() * 0.25));
      if (c.ds === 2 && c.dbar % 4 === 3 && Math.random() < 0.5) I.flute(c.t, deg(4 + Math.floor(Math.random() * 3), 1), c.dsd * 3, w * 0.25);
    },
    // the building site: hammers in three against the bar, a rattle of rivets, the reversing beeper, a thud on the one
    site: (c, w) => {
      const b = c.idx % 16;
      if (b % 3 === 0) I.clank(c.t, w * (b === 0 ? 0.5 : 0.3));
      if (b === 4 || b === 12) I.metal(c.t, deg(b === 4 ? 0 : 4, 0), w * 0.4, musicOut, 0.5);
      if (c.dbar % 2 === 1 && b >= 8 && b < 12) I.rim(c.t, w * 0.35);
      if (c.dbar % 4 === 2 && c.ds === 0) I.glock(c.t, deg(4, 2), w * 0.3);
      if (b === 0 && c.dbar % 2 === 0) I.sub(c.t, deg(0, -2), c.dsd * 2, w * 0.7);
      if ((b === 6 || b === 14) && Math.random() < 0.6) I.woodblock(c.t, deg(2, 1), w * 0.4);
    },
    // the sky deck: thin air — a high bright pad, slow glass notes falling, the city far below
    skydeck: (c, w) => {
      if (c.ds === 0 && c.idx % 32 === 0) I.pad(c.t, chord(4, 1), c.dsd * 32, w * 1.1, musicOut, 2.6);
      if (c.ds === 0 && c.idx % 32 === 16) I.choir(c.t, chord(3, 1), c.dsd * 14, w * 0.35);
      if (c.ds % 2 === 0) { const k = (c.idx / 2) % 16, ct = chord(4, 2); if ([0, 3, 6, 10, 13].includes(k)) I.bell(c.t, ct[(7 - Math.floor(k / 3)) % 4] + (k > 8 ? -12 : 0), w * 0.3, musicOut, 3.2); }
      if (c.ds === 0 && c.idx % 8 === 4 && Math.random() < 0.5) I.waves(c.t, c.dsd * 8, w * 0.3);
    },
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
        else if (inst === 'accordion') I.accordion(t, [m], dur, v); else if (inst === 'pan') I.steelpan(t, m, v); else I.flute(t, m, dur, v);
      };
      if (fancy && long && f === 0 && inst !== 'trumpet' && inst !== 'pan') { const g = Math.min(0.09, B / 6); play(t, deg(d0 + n + 1, oct), g, v * 0.6); t += g; dur -= g; }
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
  function moodOf(rc) {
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
  function schedule() {
    if (!clk.playing || !ctx) return;
    const ahead = ctx.currentTime + 0.12;
    if (clk.paused) {
      if (clk.resumeAt !== null && clk.resumeAt <= ahead) { clk.paused = false; clk.next = clk.resumeAt; clk.resumeAt = null; }
      else return;
    }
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
    rev = Math.min(1, rev + (sp.arch || 0) * 0.6 + (sp.glasshouse || 0) * 0.3 + (sp.crag || 0) * 0.3 + (sp.skydeck || 0) * 0.35 + R.night * 0.12 + R.under * 0.25);
    revIn.gain.setTargetAtTime(rev * 0.7, now, 0.5);
    dlyIn.gain.setTargetAtTime(dl * 0.6 + (sp.arch || 0) * 0.6 + (sp.crag || 0) * 0.3, now, 0.5);
    dlyFb.gain.setTargetAtTime(0.32 + (sp.arch || 0) * 0.42 + (sp.lighthouse || 0) * 0.2, now, 0.5);
    const spbDom = 60 / clk.bpm * dom.f;
    dly.delayTime.setTargetAtTime(Math.min(2.5, spbDom * ((sp.arch || 0) > 0.3 ? 1.5 : 0.75)), now, 0.4);
    crushMix.gain.setTargetAtTime((sp.cellar || 0) * 0.55, now, 0.3); cleanMix.gain.setTargetAtTime(1 - (sp.cellar || 0) * 0.45, now, 0.3);
    const lpf = R.water > 0 ? 380 : 18000 * Math.pow(0.1, (sp.cellar || 0) * 0.9 + (sp.skydeck || 0) * 0.55) * (1 - R.under * 0.4);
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
    if (_E.moves) { _E.who = '>' + dom.key; _E.moves.tick(T, t, td); }
    // each audible recipe plays its own steps (its own meter: polymeter in the overlaps)
    const total = Object.values(REC).reduce((a, rc) => a + rc.w, 0) || 1, room = MIX.room(R.spots) * (_E.moves && R.grinding ? MIX.GRIND : 1);      // (the band steps back for a busker)
    { let q = 0; for (const k in R.spots) if (k.startsWith('busk_')) q = Math.max(q, R.spots[k]); _E.duck = 1 - 0.85 * Math.min(1, q * 1.3); }      // (and its own tune gives way to theirs)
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
      for (const k in R.spots) { const w = R.spots[k]; if (w > 0.03 && SPOTS[k]) { _E.who = '@' + k; SPOTS[k](c, w); } } _E.who = '~';
      if (R.train > 0.5 && ds % 2 === 0) I.clack(t, (ds === 0 ? 0.5 : 0.3) * R.train);
      const gc = { t, ds, di, dsd: dstep * td };
      if (!_E.moves) { grindStep(gc); comboStep(gc); } if (!((R.spots.underground || 0) > 0.5)) birdsong(gc);
      try { SONGS.step(gc, dbar); _E.who = '~'; if (_E.weather) _E.weather.step(gc, dbar); if (typeof Ambience !== 'undefined') Ambience.crickets(gc); } catch (e) { console.warn('songs', e); }
      // night: a soft pad under the places that have no bed of their own
      if (ds === 0 && di % (4 * dom.beats * 2) === 0 && R.night > 0.3 && !(R.sky > 0.5) && !['lake', 'obs', 'park'].includes(dom.key) && !dom.isNight) I.pad(t, chord(3, 0), dstep * td * 4 * dom.beats * 2, R.night * 0.5, musicOut, 0.7);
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
    if (!clk.timer) clk.timer = setInterval(schedule, 25);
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
        const ct = chord(4, 1), m = ct[i % 4];
        switch (kind) {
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
  function jump(k) { for (const q in REC) { REC[q].w = REC[q].wt = q === k ? 1 : 0; } dom = REC[k]; dom.f = 1; H.next = null; H.root = dom.root; H.modeName = moodOf(dom); H.mode = MODES[H.modeName]; clk.bpm = clk.target = dom.bpm; }
  return { _E, _sched: schedule, jump, init, start, beat, judge, sfx, update, R, setPlace, knock, knocked, resume, quant, setVolume, suspend, debugTap, REC, H, clk,
    get ready() { return !!ctx; }, get place() { return dom.key; }, get modeName() { return H.modeName; }, get bpm() { return clk.bpm; }, get vol() { return S.musicVol; }, get ctx() { return ctx; } };
})();
