// ============================================================
//  AUDIO — procedural, reactive soundtrack + SFX (WebAudio)
// ============================================================
const Sound = (() => {
  let ctx = null;
  let master, musicOut, sfxOut, lp, comp, revIn, dlyIn, dly, dlyFb, dlyLP, noiseBuf, crunchCurve;
  const bus = {};          // layer gain nodes
  let drumHP;              // drum high-pass (opens when airborne)
  let wheelsSrc, wheelsGain, wheelsFilt, grindGain, grindOsc, grindFilt;
  const S = {
    song: null, songName: '', step: 0, nextTime: 0, startTime: 0, spb: 0.5, stepDur: 0.125,
    timer: null, playing: false, musicVol: 0.8, sfxVol: 0.9
  };
  // gameplay → music
  const R = { speed: 0, grinding: false, air: false, airTime: 0, combo: 0, unlocks: 0, hype: 0, muffle: 0, duck: 0 };
  const midiF = m => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, () => { if (ctx && ctx.state !== 'running' && !Sound.held) ctx.resume().catch(() => {}); }, { capture: true, passive: true });
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain(); master.gain.value = 0.78;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    const lim = ctx.createDynamicsCompressor();   // a brick-wall-ish limiter so kicks never clip
    lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    master.connect(comp); comp.connect(lim); lim.connect(ctx.destination); S.lim = lim;

    musicOut = ctx.createGain(); musicOut.gain.value = S.musicVol;
    lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.Q.value = 0.8;
    musicOut.connect(lp); lp.connect(master);
    sfxOut = ctx.createGain(); sfxOut.gain.value = S.sfxVol; sfxOut.connect(master);

    // noise buffer
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // reverb
    const conv = ctx.createConvolver();
    const len = ctx.sampleRate * 1.8;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = ir.getChannelData(c);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    conv.buffer = ir;
    revIn = ctx.createGain(); revIn.gain.value = 0.32;
    revIn.connect(conv); conv.connect(musicOut);

    // tempo delay
    dly = ctx.createDelay(2); dlyFb = ctx.createGain(); dlyFb.gain.value = 0.33;
    dlyLP = ctx.createBiquadFilter(); dlyLP.type = 'lowpass'; dlyLP.frequency.value = 2600; dly.delayTime.value = 0.39;
    dlyIn = ctx.createGain(); dlyIn.gain.value = 0.35;
    dlyIn.connect(dly); dly.connect(dlyLP); dlyLP.connect(dlyFb); dlyFb.connect(dly); dlyLP.connect(musicOut);

    // crunch curve for glitches
    crunchCurve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; crunchCurve[i] = Math.round(x * 4) / 4; }

    // layer buses
    drumHP = ctx.createBiquadFilter(); drumHP.type = 'highpass'; drumHP.frequency.value = 20; drumHP.Q.value = 0.9;
    drumHP.connect(musicOut);
    for (const k of ['drums', 'bass', 'keys', 'stabs', 'lead', 'perc', 'arp', 'pad', 'anthem', 'vox', 'vinyl']) {
      const g = ctx.createGain(); g.gain.value = 0;
      g.connect(k === 'drums' ? drumHP : musicOut);
      bus[k] = g;
    }

    // continuous wheel + grind loops
    wheelsSrc = ctx.createBufferSource(); wheelsSrc.buffer = noiseBuf; wheelsSrc.loop = true;
    wheelsFilt = ctx.createBiquadFilter(); wheelsFilt.type = 'bandpass'; wheelsFilt.frequency.value = 420; wheelsFilt.Q.value = 0.8;
    wheelsGain = ctx.createGain(); wheelsGain.gain.value = 0;
    wheelsSrc.connect(wheelsFilt); wheelsFilt.connect(wheelsGain); wheelsGain.connect(sfxOut); wheelsSrc.start();

    const gsrc = ctx.createBufferSource(); gsrc.buffer = noiseBuf; gsrc.loop = true;
    grindFilt = ctx.createBiquadFilter(); grindFilt.type = 'bandpass'; grindFilt.frequency.value = 3200; grindFilt.Q.value = 6;
    grindOsc = ctx.createOscillator(); grindOsc.type = 'square'; grindOsc.frequency.value = 1180;
    const go = ctx.createGain(); go.gain.value = 0.05;
    grindGain = ctx.createGain(); grindGain.gain.value = 0;
    gsrc.connect(grindFilt); grindFilt.connect(grindGain); grindOsc.connect(go); go.connect(grindGain);
    grindGain.connect(sfxOut); gsrc.start(); grindOsc.start();
  }

  // ---------- low-level helpers ----------
  function env(g, t, a, peak, dec, sus = 0.0001, hold = 0) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (hold) g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + hold + dec);
  }
  function osc(type, f, t, dur, dest) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (dest) o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  function noise(t, dur, dest) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    s.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return s;
  }
  function gain(dest, v = 1) { const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g; }
  function filt(type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; }

  // ---------- instruments ----------
  const I = {
    kick(t, v = 1, dest = bus.drums, f0 = 155, f1 = 42, dec = 0.34) {
      const g = gain(dest, 0); env(g, t, 0.002, 1.1 * v, dec);
      const o = osc('sine', f0, t, dec + 0.1, g); o.frequency.exponentialRampToValueAtTime(f1, t + 0.13);
      const c = gain(dest, 0); env(c, t, 0.001, 0.25 * v, 0.02);
      noise(t, 0.03, filt('highpass', 3000, 0.7, c));
    },
    snare(t, v = 1, dest = bus.drums, kind) {
      const fat = kind === 'fat';
      const g = gain(dest, 0); env(g, t, 0.001, 0.75 * v, fat ? 0.26 : 0.17);
      const bp = filt('bandpass', fat ? 1500 : 1900, fat ? 0.45 : 0.6, g); noise(t, fat ? 0.32 : 0.22, bp);
      if (fat) { const c = gain(dest, 0); env(c, t + 0.008, 0.001, 0.35 * v, 0.12); noise(t + 0.008, 0.15, filt('bandpass', 1100, 1.2, c)); }
      const g2 = gain(dest, 0); env(g2, t, 0.001, 0.45 * v, 0.07);
      const o = osc('triangle', 210, t, 0.1, g2); o.frequency.exponentialRampToValueAtTime(150, t + 0.07);
      if (v > 0.5) { const r = gain(revIn, 0); env(r, t, 0.001, 0.25 * v, 0.12); noise(t, 0.14, filt('bandpass', 2200, 0.6, r)); }
    },
    hat(t, v = 0.5, open = false, dest = bus.drums) {
      const g = gain(dest, 0); env(g, t, 0.001, 0.32 * v, open ? 0.32 : 0.045);
      noise(t, open ? 0.4 : 0.07, filt('highpass', 7600, 0.7, g));
    },
    clap(t, v = 1, dest = bus.drums) {
      const g = gain(dest, 0);
      g.gain.setValueAtTime(0.0001, t);
      [0, 0.011, 0.022].forEach(o => { g.gain.setValueAtTime(0.6 * v, t + o); g.gain.exponentialRampToValueAtTime(0.05, t + o + 0.009); });
      g.gain.setValueAtTime(0.5 * v, t + 0.033); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      noise(t, 0.25, filt('bandpass', 1400, 1.2, g));
      const r = gain(revIn, 0.25 * v); noise(t, 0.12, filt('bandpass', 1400, 1, r));
    },
    crash(t, v = 0.8, dest = bus.drums) {
      const g = gain(dest, 0); env(g, t, 0.002, 0.33 * v, 1.6);
      noise(t, 1.7, filt('highpass', 4500, 0.5, g));
      const r = gain(revIn, 0); env(r, t, 0.002, 0.3 * v, 1.2); noise(t, 1.3, filt('highpass', 5000, 0.5, r));
    },
    conga(t, f = 260, v = 0.6, dest = bus.perc) {
      const g = gain(dest, 0); env(g, t, 0.002, 0.55 * v, 0.24);
      const o = osc('sine', f * 1.45, t, 0.3, g); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    },
    shaker(t, v = 0.3, dest = bus.perc) {
      const g = gain(dest, 0); env(g, t, 0.012, 0.12 * v, 0.05);
      noise(t, 0.09, filt('highpass', 6000, 0.6, g));
    },
    cowbell(t, v = 0.5, dest = bus.perc) {
      const g = gain(dest, 0); env(g, t, 0.001, 0.2 * v, 0.28);
      const bp = filt('bandpass', 900, 2.5, g);
      osc('square', 545, t, 0.3, bp); osc('square', 815, t, 0.3, bp);
    },
    bass(t, m, dur, v = 1, dest = bus.bass) {
      const g = gain(dest, 0); env(g, t, 0.004, 0.55 * v, Math.max(0.08, dur * 0.9), 0.0001);
      const f = filt('lowpass', 300, 7, g);
      f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(1500 + R.speed * 30, t + 0.02);
      f.frequency.exponentialRampToValueAtTime(240, t + 0.18);
      osc('sawtooth', midiF(m), t, dur + 0.1, f);
      const sub = gain(g, 0.8); osc('sine', midiF(m), t, dur + 0.1, sub);
    },
    ep(t, notes, dur, v = 1, dest = bus.keys) {
      for (const m of notes) {
        const g = gain(dest, 0); env(g, t, 0.003, 0.11 * v, dur * 1.6 + 0.2);
        const c = osc('sine', midiF(m), t, dur * 1.6 + 0.3, g);
        const mod = ctx.createOscillator(); mod.frequency.value = midiF(m) * 1.0;
        const mg = ctx.createGain(); mg.gain.setValueAtTime(midiF(m) * 2.2, t); mg.gain.exponentialRampToValueAtTime(midiF(m) * 0.15, t + 0.25);
        mod.connect(mg); mg.connect(c.frequency); mod.start(t); mod.stop(t + dur * 1.6 + 0.3);
        const r = gain(revIn, 0); env(r, t, 0.003, 0.05 * v, dur + 0.3); osc('sine', midiF(m), t, dur + 0.35, r);
      }
    },
    stab(t, notes, dur = 0.16, v = 1, dest = bus.stabs) {
      const g = gain(dest, 0); env(g, t, 0.006, 0.16 * v, dur + 0.08);
      const f = filt('lowpass', 3800, 1.5, g);
      f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(700, t + dur + 0.08);
      const s = gain(dlyIn, 0.25); g.connect(s); const rv = gain(revIn, 0.5); g.connect(rv);
      for (const m of notes) {
        const o1 = osc('sawtooth', midiF(m), t, dur + 0.12, f); o1.detune.value = -9;
        const o2 = osc('sawtooth', midiF(m), t, dur + 0.12, f); o2.detune.value = 9;
      }
    },
    lead(t, m, dur, v = 1, dest = bus.lead) {
      const g = gain(dest, 0); env(g, t, 0.02, 0.13 * v, dur * 0.9, 0.0001, dur * 0.2);
      const f = filt('lowpass', 3200, 2, g);
      const o = osc('square', midiF(m), t, dur + 0.1, f);
      const o2 = osc('triangle', midiF(m + 12), t, dur + 0.1, gain(f, 0.5));
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5;
      const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(14, t + dur * 0.7);
      lfo.connect(lg); lg.connect(o.detune); lg.connect(o2.detune); lfo.start(t); lfo.stop(t + dur + 0.1);
      const s = gain(dlyIn, 0.3); g.connect(s);
      const rv = gain(revIn, 0.4); g.connect(rv);
    },
    arp(t, m, v = 1, dest = bus.arp) {
      const g = gain(dest, 0); env(g, t, 0.002, 0.09 * v, 0.1);
      const f = filt('lowpass', 2400 + R.speed * 60, 3, g);
      osc('square', midiF(m), t, 0.14, f);
      const s = gain(dlyIn, 0.5); g.connect(s);
    },
    pad(t, notes, dur, v = 1, dest = bus.pad) {
      const g = gain(dest, 0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045 * v, t + dur * 0.35);
      g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2);
      const f = filt('lowpass', 1100, 0.7, g);
      const rv = gain(revIn, 0.6); g.connect(rv);
      for (const m of notes) {
        const a = osc('sawtooth', midiF(m), t, dur + 0.3, f); a.detune.value = -7;
        const b = osc('sawtooth', midiF(m), t, dur + 0.3, f); b.detune.value = 7;
      }
    },
    bell(t, m, v = 1, dest = bus.anthem) {
      const g = gain(dest, 0); env(g, t, 0.002, 0.16 * v, 1.4);
      osc('sine', midiF(m), t, 1.5, g);
      const g2 = gain(dest, 0); env(g2, t, 0.002, 0.05 * v, 0.5); osc('sine', midiF(m) * 2.76, t, 0.6, g2);
      const rv = gain(revIn, 0); env(rv, t, 0.002, 0.12 * v, 1.2); osc('sine', midiF(m), t, 1.3, rv);
    },
    tuba(t, m, dur, v = 1, dest = bus.anthem) {
      const g = gain(dest, 0); env(g, t, 0.03, 0.22 * v, dur, 0.0001, dur * 0.3);
      osc('triangle', midiF(m), t, dur * 1.4, filt('lowpass', 600, 1, g));
    },
    whistle(t, m, dur, v = 1, dest = bus.lead) {
      const g = gain(dest, 0); env(g, t, 0.03, 0.16 * v, dur * 0.9, 0.0001, dur * 0.25);
      const o = osc('sine', midiF(m) * 0.985, t, dur + 0.15, g); o.frequency.exponentialRampToValueAtTime(midiF(m), t + 0.05);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 6;
      const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(18, t + dur * 0.6);
      lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + dur + 0.15);
      const br = gain(g, 0.05); noise(t, dur, filt('bandpass', midiF(m) * 2, 6, br));
      const s = gain(dlyIn, 0.25); g.connect(s); const rv = gain(revIn, 0.5); g.connect(rv);
    },
    marimba(t, m, v = 1, dest = bus.arp) {
      const g = gain(dest, 0); env(g, t, 0.001, 0.16 * v, 0.22);
      osc('sine', midiF(m), t, 0.3, g);
      const g2 = gain(dest, 0); env(g2, t, 0.001, 0.05 * v, 0.05); osc('sine', midiF(m) * 3.9, t, 0.08, g2);
      const s = gain(dlyIn, 0.35); g.connect(s);
    },
    rim(t, v = 0.6, dest = bus.perc) {
      const g = gain(dest, 0); env(g, t, 0.001, 0.32 * v, 0.035); osc('triangle', 1650, t, 0.06, g);
      const c = gain(dest, 0); env(c, t, 0.001, 0.2 * v, 0.015); noise(t, 0.03, filt('highpass', 4000, 0.7, c));
    },
    ride(t, v = 0.4, dest = bus.perc) {
      const g = gain(dest, 0); env(g, t, 0.001, 0.16 * v, 0.55); noise(t, 0.6, filt('bandpass', 7200, 1.1, g));
      const m = gain(dest, 0); env(m, t, 0.001, 0.03 * v, 0.4); osc('square', 5230, t, 0.45, filt('highpass', 4000, 0.7, m));
    },
    crackle(t) {
      const g = gain(bus.vinyl, 0); env(g, t, 0.0004, 0.05 + Math.random() * 0.12, 0.004);
      noise(t, 0.012, filt('highpass', 2400, 0.8, g));
    },
    sub(t, m, dur, v = 1, dest = bus.bass) {
      const g = gain(dest, 0); env(g, t, 0.01, 0.55 * v, dur, 0.0001, dur * 0.5);
      osc('sine', midiF(m), t, dur + 0.1, g);
    },
    reese(t, m, dur, v = 1, dest = bus.bass) {
      const g = gain(dest, 0); env(g, t, 0.02, 0.3 * v, dur * 0.6, 0.0001, dur * 0.45);
      const f = filt('lowpass', 380, 5, g);
      f.frequency.setValueAtTime(320, t); f.frequency.linearRampToValueAtTime(950 + R.speed * 25, t + dur * 0.45); f.frequency.linearRampToValueAtTime(300, t + dur);
      const a = osc('sawtooth', midiF(m), t, dur + 0.1, f); a.detune.value = -16;
      const b = osc('sawtooth', midiF(m), t, dur + 0.1, f); b.detune.value = 16;
      const s2 = gain(g, 1.6); osc('sine', midiF(m - 12), t, dur + 0.1, s2);
    },
    hoover(t, notes, dur = 0.3, v = 1, dest = bus.stabs) {
      const g = gain(dest, 0); env(g, t, 0.01, 0.1 * v, dur + 0.15);
      const f = filt('lowpass', 2600, 1.4, g); const rv = gain(revIn, 0.5); g.connect(rv);
      for (const m of notes) for (const d of [-22, 0, 22]) {
        const o = osc('sawtooth', midiF(m), t, dur + 0.25, f); o.detune.setValueAtTime(d - 300, t); o.detune.linearRampToValueAtTime(d, t + 0.09); o.detune.linearRampToValueAtTime(d - 120, t + dur + 0.2);
      }
    },
    acid(t, m, dur, v = 1, acc = false, dest = bus.arp) {
      const g = gain(dest, 0); env(g, t, 0.003, (acc ? 0.15 : 0.1) * v, dur);
      const f = filt('lowpass', 300, 13, g);
      f.frequency.setValueAtTime(acc ? 4200 : 2300, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.16);
      osc('sawtooth', midiF(m), t, dur + 0.05, f);
      const s2 = gain(dlyIn, 0.25); g.connect(s2);
    },
    pluck(t, m, v = 1, dest = bus.arp) {
      const g = gain(dest, 0); env(g, t, 0.002, 0.12 * v, 0.2);
      const f = filt('lowpass', 3400, 2, g); f.frequency.exponentialRampToValueAtTime(600, t + 0.15);
      osc('sawtooth', midiF(m), t, 0.25, f); osc('triangle', midiF(m + 12), t, 0.2, gain(f, 0.4));
      const s2 = gain(dlyIn, 0.45); g.connect(s2);
    },
    talk(t, m, dur, v = 1, dest = bus.lead) {
      const g = gain(dest, 0); env(g, t, 0.025, 0.42 * v, dur * 0.85, 0.0001, dur * 0.2);
      const src = osc('sawtooth', midiF(m), t, dur + 0.15, null);
      src.frequency.setValueAtTime(midiF(m) * 0.97, t); src.frequency.exponentialRampToValueAtTime(midiF(m), t + 0.06);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5; const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(15, t + dur * 0.6);
      lfo.connect(lg); lg.connect(src.detune); lfo.start(t); lfo.stop(t + dur + 0.15);
      const F = [[450, 800], [1100, 1150], [2600, 2800]];
      F.forEach(([fa, fb], i) => { const b2 = filt('bandpass', fa, 8, gain(g, [1, 0.7, 0.25][i])); b2.frequency.setValueAtTime(fa, t); b2.frequency.linearRampToValueAtTime(fb, t + Math.min(0.18, dur * 0.5)); src.connect(b2); });
      const s2 = gain(dlyIn, 0.2); g.connect(s2); const rv = gain(revIn, 0.35); g.connect(rv);
    },
    brass(t, notes, dur, v = 1, dest = bus.stabs) {
      const g = gain(dest, 0); env(g, t, 0.025, 0.1 * v, dur, 0.0001, dur * 0.3);
      const f = filt('lowpass', 700, 1.2, g); f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(2600, t + 0.05); f.frequency.linearRampToValueAtTime(1500, t + dur);
      for (const m of notes) { const a = osc('sawtooth', midiF(m), t, dur + 0.2, f); a.detune.value = -7; const b = osc('sawtooth', midiF(m), t, dur + 0.2, f); b.detune.value = 7; }
      const rv = gain(revIn, 0.4); g.connect(rv);
    },
    scratch(t, dest = bus.stabs, v = 1) {
      const g = gain(dest, 0); g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.45 * v, t + 0.01); g.gain.linearRampToValueAtTime(0.08, t + 0.07); g.gain.linearRampToValueAtTime(0.45 * v, t + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      const f = filt('bandpass', 500, 5, g); f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(2600, t + 0.08); f.frequency.linearRampToValueAtTime(700, t + 0.18);
      noise(t, 0.22, f);
    },
    drip(t, v = 1, dest = bus.perc) {
      const f0 = 900 + Math.random() * 1500;
      const g = gain(dest, 0); env(g, t, 0.001, 0.22 * v, 0.09);
      const o = osc('sine', f0, t, 0.12, g); o.frequency.exponentialRampToValueAtTime(f0 * 0.38, t + 0.06);
      const s2 = gain(dlyIn, 0.7); g.connect(s2);
    },
    pipe(t, m, v = 1, dest = bus.perc) {
      const f = midiF(m), g = gain(dest, 0); env(g, t, 0.001, 0.2 * v, 0.9);
      const c = osc('sine', f, t, 1.0, g);
      const mod = ctx.createOscillator(); mod.frequency.value = f * 2.76; const mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 3, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.5);
      mod.connect(mg); mg.connect(c.frequency); mod.start(t); mod.stop(t + 1.0);
      const rv = gain(revIn, 0.6); g.connect(rv);
    },
    musicbox(t, m, v = 1, dest = bus.keys) {
      const g = gain(dest, 0); env(g, t, 0.001, 0.14 * v, 1.3); osc('sine', midiF(m), t, 1.4, g);
      const h = gain(dest, 0); env(h, t, 0.001, 0.05 * v, 0.35); osc('sine', midiF(m) * 3.01, t, 0.4, h);
      const rv = gain(revIn, 0.7); g.connect(rv);
    },
    choir(t, notes, dur, v = 1, dest = bus.pad) {
      const g = gain(dest, 0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09 * v, t + dur * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
      const rv = gain(revIn, 0.8); g.connect(rv);
      const fA = filt('bandpass', 800, 5, gain(g, 1)), fB = filt('bandpass', 1150, 6, gain(g, 0.6)), fC = filt('bandpass', 2900, 8, gain(g, 0.15));
      for (const m of notes) for (const d of [-9, 9]) { const o = osc('sawtooth', midiF(m), t, dur + 0.4, null); o.detune.value = d; o.connect(fA); o.connect(fB); o.connect(fC); }
    },
    theremin(t, m, dur, v = 1, from = null, dest = bus.lead) {
      const g = gain(dest, 0); env(g, t, 0.08, 0.16 * v, dur * 0.8, 0.0001, dur * 0.25);
      const o = osc('sine', midiF(from ?? m), t, dur + 0.2, g); o.frequency.exponentialRampToValueAtTime(midiF(m), t + 0.12);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5.6; const lg = ctx.createGain(); lg.gain.setValueAtTime(4, t); lg.gain.linearRampToValueAtTime(22, t + dur);
      lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + dur + 0.2);
      const o2 = osc('triangle', midiF(m) * 2, t, dur + 0.2, gain(g, 0.12));
      const s2 = gain(dlyIn, 0.45); g.connect(s2); const rv = gain(revIn, 0.6); g.connect(rv);
    },
    dub(t, notes, dur, v = 1, cutoff = 900, dest = bus.keys) {
      const g = gain(dest, 0); env(g, t, 0.004, 0.13 * v, dur);
      const f = filt('lowpass', cutoff, 3, g);
      for (const m of notes) osc('sawtooth', midiF(m), t, dur + 0.05, f);
      const s2 = gain(dlyIn, 1.0); g.connect(s2);
    },
    vox(t, base = 220, vowel = 'a', v = 1, dest = sfxOut) {
      const F = { a: [800, 1150, 2900], e: [450, 1900, 2600], o: [450, 800, 2830], u: [325, 700, 2530] }[vowel];
      const g = gain(dest, 0); env(g, t, 0.01, 0.5 * v, 0.28, 0.0001, 0.05);
      const src = ctx.createOscillator(); src.type = 'sawtooth';
      src.frequency.setValueAtTime(base * 1.12, t); src.frequency.exponentialRampToValueAtTime(base * 0.86, t + 0.3);
      F.forEach((f, i) => { const b = filt('bandpass', f, 9, gain(g, [1, 0.6, 0.25][i])); src.connect(b); });
      src.start(t); src.stop(t + 0.4);
    }
  };

  // ---------- songs ----------
  // chords as voicings, bass as [step, midi, durSteps]
  const ROOF = {
    bpm: 116, swing: 0.13, bars: 4,
    chords: [[53, 57, 60, 64], [53, 57, 59, 64], [53, 57, 60, 64], [53, 57, 58, 62]],
    chords2: [null, null, null, [52, 55, 57, 62]],
    arpNotes: [[62, 65, 69, 72, 76], [62, 67, 71, 74, 76], [62, 65, 69, 72, 77], [62, 65, 70, 74, 77]],
    bass: [
      [[0, 38, 3], [3, 50, 1], [6, 48, 1], [7, 50, 1], [10, 38, 2], [13, 41, 1], [14, 43, 1], [15, 45, 1]],
      [[0, 43, 3], [3, 55, 1], [6, 53, 1], [8, 43, 2], [10, 50, 1], [11, 43, 1], [14, 47, 1], [15, 48, 1]],
      [[0, 38, 3], [3, 50, 1], [5, 48, 1], [6, 50, 1], [8, 45, 1], [10, 38, 2], [13, 41, 1], [14, 43, 1]],
      [[0, 46, 2], [3, 58, 1], [6, 46, 1], [8, 48, 2], [11, 60, 1], [13, 48, 1], [14, 50, 1], [15, 52, 1]]
    ],
    lead: [
      [[0, 74, 2], [2, 77, 2], [4, 79, 1], [6, 81, 3], [10, 79, 1], [11, 77, 1], [12, 74, 4]],
      [[0, 72, 2], [2, 74, 2], [4, 77, 4], [10, 76, 2], [12, 74, 4]],
      [[0, 74, 2], [2, 77, 2], [4, 79, 1], [6, 81, 2], [8, 84, 3], [12, 81, 2], [14, 79, 2]],
      [[0, 77, 3], [3, 74, 3], [6, 77, 2], [8, 79, 6], [14, 81, 2]]
    ],
    tick(step, t, sd) {
      const bar = Math.floor(step / 16) % 4, s = step % 16;
      const u = R.unlocks;
      const fast = R.speed > 11;
      // --- drums
      const kicksA = [0, 10], kicksB = [0, 2, 10, 13], kicksF = [0, 3, 8, 10, 14];
      const kicks = bar === 3 ? kicksF : (bar % 2 ? kicksB : kicksA);
      if (kicks.includes(s)) I.kick(t, R.air ? 0.35 : 1);
      if (s === 4 || s === 12) { I.snare(t, 1); if (R.hype > 0.5) I.clap(t, 0.8); }
      if (bar % 2 === 0 && (s === 7 || s === 9 || s === 15)) I.snare(t, 0.22);
      if (R.hype > 0.5 && bar === 3 && s >= 12) I.snare(t, 0.35 + (s - 12) * 0.12);
      const openStep = (bar % 2 === 1 && s === 14);
      if (openStep) I.hat(t, 0.6, true);
      else if (s % 2 === 0) I.hat(t, s % 4 === 0 ? 0.55 : 0.4);
      else if (fast) I.hat(t, 0.22);
      // --- bass
      for (const [st, m, d] of this.bass[bar]) if (st === s) I.bass(t, m, d * sd * 0.9, R.air ? 0.5 : 1);
      // --- keys (relay 1)
      if (u >= 1) {
        const ch = (this.chords2[bar] && s >= 8) ? this.chords2[bar] : this.chords[bar];
        if (s === 2 || s === 10) I.ep(t, ch, sd * 1.1, 0.9);
        if (s === 7 || s === 14) I.ep(t, ch, sd * 2.2, 1);
      } else if (s === 0) I.pad(t, this.chords[bar], sd * 15, 0.7);
      // --- perc (relay 2)
      if (u >= 2) {
        if ([3, 6, 11, 14].includes(s)) I.conga(t, (s === 6 || s === 14) ? 330 : 240, 0.7);
        if (s % 2 === 1) I.shaker(t, 0.5);
        if (bar === 3 && s === 8) I.cowbell(t, 0.6);
      }
      // --- stabs (relay 3)
      if (u >= 3) {
        const top = this.chords[bar].map(n => n + 12);
        if ((bar === 0 || bar === 2) && s === 12) I.stab(t, top, 0.14);
        if (bar === 1 && (s === 6 || s === 7)) I.stab(t, top, 0.09, 0.8);
        if (bar === 3 && (s === 6 || s === 14 || s === 15)) I.stab(t, [65, 69, 72, 77], 0.1, 0.9);
      }
      // --- lead (relay 4 or big combo)
      if (u >= 4 || R.combo >= 4) for (const [st, m, d] of this.lead[bar]) if (st === s) I.lead(t, m, d * sd, u >= 4 ? 1 : 0.8);
      // --- grind arp
      if (R.grinding) { const an = this.arpNotes[bar]; I.arp(t, an[(step * 3 + (s % 3)) % an.length] + (s >= 8 ? 12 : 0)); }
    },
    mix() {
      const u = R.unlocks;
      return { drums: 0.9, bass: 0.85, keys: u >= 1 ? 0.9 : 0, pad: u >= 1 ? 0 : 0.8, perc: u >= 2 ? 0.75 : 0, stabs: u >= 3 ? 0.8 : 0,
        lead: (u >= 4 || R.combo >= 4) ? 0.8 : 0, arp: R.grinding ? 0.75 : 0, anthem: 0 };
    }
  };

  // Civic Park — sunny shuffle in G, whistled hook
  const PARK = {
    bpm: 104, swing: 0.17, bars: 4,
    chords: [[59, 62, 66, 69], [55, 59, 62, 66], [52, 55, 59, 62], [55, 57, 60, 64]],
    arpNotes: [[67, 71, 74, 78, 79], [64, 67, 71, 74, 76], [60, 64, 67, 71, 72], [62, 66, 69, 72, 74]],
    roots: [43, 40, 36, 38],
    lead: [
      [[0, 74, 2], [2, 79, 2], [4, 81, 2], [6, 83, 4], [12, 81, 2], [14, 79, 2]],
      [[0, 76, 4], [4, 79, 2], [6, 76, 2], [8, 74, 6]],
      [[0, 72, 2], [2, 76, 2], [4, 79, 4], [8, 83, 2], [10, 81, 2], [12, 79, 4]],
      [[0, 81, 3], [3, 79, 1], [4, 76, 2], [6, 74, 2], [8, 72, 2], [10, 74, 6]]
    ],
    tick(step, t, sd) {
      const bar = Math.floor(step / 16) % 4, s = step % 16, u = R.unlocks, r = this.roots[bar];
      const kicks = bar === 3 ? [0, 6, 10, 13] : [0, 7, 10];
      if (kicks.includes(s)) I.kick(t, (s === 7 ? 0.6 : 1) * (R.air ? 0.35 : 1));
      if (s === 4 || s === 12) { I.snare(t, 0.85); if (R.hype > 0.5) I.clap(t, 0.8); }
      if (bar === 3 && s >= 13 && R.hype > 0.5) I.snare(t, 0.3 + (s - 13) * 0.15);
      if (s % 2 === 0) I.hat(t, s % 4 === 0 ? 0.45 : 0.35, (bar % 2 === 1 && s === 14));
      else if (R.speed > 11) I.hat(t, 0.18);
      const bl = [[0, 0, 2], [3, 12, 1], [6, 7, 1], [8, 0, 2], [11, 7, 1], [13, 12, 1], [14, bar === 3 ? 14 : 10, 1]];
      for (const [st, iv, d] of bl) if (st === s) I.bass(t, r + iv, d * sd * 0.85, R.air ? 0.5 : 0.95);
      if (u >= 1) {
        const ch = this.chords[bar];
        if (s === 2 || s === 10) I.ep(t, ch, sd * 1.2, 0.85);
        if (s === 6 || s === 14) I.ep(t, ch, sd * 0.8, 0.7);
      } else if (s === 0) I.pad(t, this.chords[bar], sd * 15, 0.7);
      if (u >= 2) {
        if ([3, 5, 11, 13].includes(s)) I.conga(t, (s === 5 || s === 13) ? 520 : 380, 0.55);
        if (s % 2 === 1) I.shaker(t, 0.55);
        if (bar === 1 && s === 8) I.cowbell(t, 0.45);
      }
      if (u >= 3) {
        const top = this.chords[bar].map(n => n + 12);
        if ((bar === 0 || bar === 2) && s === 12) I.stab(t, top, 0.12);
        if (bar === 3 && (s === 14 || s === 15)) I.stab(t, top, 0.08, 0.85);
      }
      if (u >= 4 || R.combo >= 4) for (const [st, m, d] of this.lead[bar]) if (st === s) I.whistle(t, m, d * sd, u >= 4 ? 1 : 0.8);
      if (R.grinding) { const an = this.arpNotes[bar]; I.marimba(t, an[(step * 2 + (s % 3)) % an.length] + (s >= 8 ? 12 : 0)); }
    },
    mix() { return ROOF.mix(); }
  };

  const layerMix = (extra = {}) => function () {
    const u = R.unlocks;
    return Object.assign({ drums: 0.9, bass: 0.85, keys: u >= 1 ? 0.9 : 0, pad: u >= 1 ? 0.25 : 0.8, perc: u >= 2 ? 0.75 : 0, stabs: u >= 3 ? 0.8 : 0,
      lead: (u >= 4 || R.combo >= 4) ? 0.8 : 0, arp: R.grinding ? 0.75 : 0, anthem: 0, vinyl: 0 }, typeof extra === 'function' ? extra(u) : extra);
  };

  // Streets — "Neon Mile": late-night boom bap in F minor, Rhodes, horns, talkbox hook
  const STREETS = {
    bpm: 90, swing: 0.2, fx: { delay: 0.5, fb: 0.36, rev: 0.26, dlyLP: 2000 },
    chords: [[53, 56, 60, 63, 67], [49, 53, 56, 60, 63], [46, 49, 53, 56, 60], [48, 52, 55, 58, 61]],
    roots: [41, 37, 34, 36],
    lead: [
      [[0, 72, 3], [3, 75, 1], [4, 77, 4], [10, 75, 2], [12, 72, 4]],
      [[0, 68, 2], [2, 72, 2], [4, 75, 6], [12, 77, 2], [14, 79, 2]],
      [[0, 80, 3], [3, 79, 1], [4, 77, 2], [6, 75, 2], [8, 72, 6], [14, 70, 2]],
      [[0, 72, 4], [4, 71, 2], [6, 70, 2], [8, 67, 8]]
    ],
    tick(step, t, sd) {
      const bar = Math.floor(step / 16) % 4, s = step % 16, u = R.unlocks, r = this.roots[bar];
      if (Math.random() < 0.55) I.crackle(t + Math.random() * sd);
      const kicks = bar === 3 ? [0, 7, 9, 10] : [0, 7, 10];
      if (kicks.includes(s)) I.kick(t, (s === 9 ? 0.6 : 1) * (R.air ? 0.35 : 1), bus.drums, 120, 44, 0.42);
      if (s === 4 || s === 12) I.snare(t, 1, bus.drums, 'fat');
      if (s === 15 || (bar % 2 === 1 && s === 13)) I.snare(t, 0.16);
      if (s % 2 === 0) I.hat(t, s % 4 === 0 ? 0.42 : 0.3, bar % 2 === 0 && s === 14);
      else if (R.speed > 11) I.hat(t, 0.15);
      for (const [st, iv, d] of [[0, 0, 3], [7, 0, 1], [10, 7, 2], [14, bar === 3 ? -2 : 12, 1]]) if (st === s) I.bass(t, r + iv, d * sd * 0.95, R.air ? 0.5 : 1);
      if (u >= 1) { if (s === 0) I.ep(t, this.chords[bar], sd * 6, 0.95); if (s === 10) I.ep(t, this.chords[bar].slice(1), sd * 2, 0.7); }
      else if (s === 0) I.pad(t, this.chords[bar].slice(0, 4), sd * 15, 0.6);
      if (u >= 2) { if (s === 3 || s === 11) I.rim(t, 0.6); I.shaker(t, s % 2 ? 0.3 : 0.5); if (s === 6 && bar % 2 === 1) I.conga(t, 300, 0.5); }
      if (u >= 3) {
        if ((bar === 1 || bar === 3) && s === 14) I.brass(t, this.chords[bar].slice(1, 4).map(n => n + 12), sd * 1.6, 1);
        if (bar === 3 && s === 2) I.brass(t, [72, 75, 79], sd * 1.2, 0.9);
        if (bar === 0 && s === 8) I.scratch(t);
      }
      if (u >= 4 || R.combo >= 4) for (const [st, m, d] of this.lead[bar]) if (st === s) I.talk(t, m, d * sd, u >= 4 ? 1 : 0.8);
      if (R.grinding) { const ch = this.chords[bar]; I.pluck(t, ch[(s * 2) % ch.length] + 12 + (s >= 8 ? 12 : 0)); }
    },
    mix: layerMix({ vinyl: 0.6 })
  };

  // Subway — "Third Rail": drum & bass in D minor. 32 steps per bar (16ths at 172), beat clock at 86.
  const SUBWAY = {
    gain: 0.6, bpm: 86, div: 8, swing: 0, fx: { delay: 0.75, fb: 0.34, rev: 0.45, dlyLP: 3200 },
    roots: [38, 34, 31, 33],
    pads: [[50, 53, 57, 62], [46, 50, 53, 58], [43, 46, 50, 55], [45, 49, 52, 57]],
    lead: [[[0, 74, 12], [12, 72, 4], [16, 77, 16]], [[0, 74, 8], [8, 70, 8], [16, 69, 16]], [[0, 67, 8], [8, 70, 8], [16, 74, 12], [28, 72, 4]], [[0, 73, 16], [16, 76, 8], [24, 73, 8]]],
    tick(step, t, sd) {
      const bar = Math.floor(step / 32) % 4, s32 = step % 32, half = s32 < 16 ? 0 : 1, s = s32 % 16, u = R.unlocks, r = this.roots[bar];
      const k = half ? [0, 2, 10, 11] : [0, 10], sn = half ? [4, 12, 15] : [4, 12], gh = half ? [6, 9] : [7, 9, 14];
      if (k.includes(s)) I.kick(t, R.air ? 0.35 : 1, bus.drums, 170, 45, 0.28);
      if (sn.includes(s)) I.snare(t, s === 15 ? 0.5 : 1);
      if (gh.includes(s)) I.snare(t, 0.14);
      if (s % 2 === 0) I.hat(t, s % 4 === 0 ? 0.3 : 0.22, half && s === 14);
      if (s === 0) I.reese(t, r + (half && bar === 3 ? 1 : 0), sd * 10, R.air ? 0.45 : 1);
      if (s === 10) I.reese(t, r + 12, sd * 6, R.air ? 0.45 : 0.85);
      if (s32 === 0) I.pad(t, this.pads[bar], sd * 31, u >= 1 ? 0.55 : 0.9, bus.pad);
      if (u >= 1 && (s32 === 0 || s32 === 12 || s32 === 20)) { const p = this.pads[bar]; I.bell(t, p[(s32 / 4) % 4] + 12, 0.5, bus.keys); }
      if (u >= 2) { if (s % 2 === 1) I.shaker(t, 0.3); if (s % 4 === 2) I.ride(t, 0.35); if (half && s === 13) I.snare(t, 0.25); }
      if (u >= 3 && half && (s === 0 || s === 6)) I.hoover(t, [this.pads[bar][0] + 12, this.pads[bar][2] + 12], sd * 4, 1);
      if (u >= 4 || R.combo >= 4) for (const [st, m, d] of this.lead[bar]) if (st === s32) I.lead(t, m, d * sd, u >= 4 ? 0.9 : 0.7);
      if (R.grinding) { const p = this.pads[bar]; const pat = [0, 0, 12, 0, 7, 0, 12, 10]; I.acid(t, p[0] - 12 + pat[s % 8] + (s >= 8 ? 12 : 0), sd * 0.9, 1, s % 4 === 0); }
    },
    mix: layerMix({ pad: 0.6 })
  };

  // Sewers — "The Deep Beat": dub techno in C minor; becomes an anthem as the valves blow
  const SEWERS = {
    gain: 0.64, bpm: 122, swing: 0.05, fx: { delay: 0.75, fb: 0.6, rev: 0.55, dlyLP: 1500 },
    chords: [[60, 63, 67, 70, 74], [60, 63, 67, 70, 74], [56, 60, 63, 67], [58, 62, 65, 69]],
    roots: [36, 36, 32, 34],
    lead: [[[0, 79, 6], [6, 75, 2], [8, 74, 8]], [[0, 72, 4], [4, 74, 4], [8, 75, 8]], [[0, 77, 6], [6, 75, 2], [8, 72, 8]], [[0, 74, 8], [8, 70, 4], [12, 72, 4]]],
    tick(step, t, sd) {
      const bar = Math.floor(step / 16) % 4, s = step % 16, u = R.unlocks, r = this.roots[bar], ch = this.chords[bar];
      if (s % 4 === 0) I.kick(t, R.air ? 0.35 : 1, bus.drums, 110, 38, 0.5);
      if (s % 4 === 2) I.hat(t, 0.4, true);
      else if (R.speed > 11 && s % 2 === 1) I.hat(t, 0.16);
      if (s === 4 || s === 12) I.rim(t, 0.35, bus.drums);
      if (s === 2 || s === 10) I.sub(t, r, sd * 3, R.air ? 0.5 : 1);
      if (s === 7) I.sub(t, r + 12, sd, 0.6);
      const cut = 500 + u * 450 + R.speed * 35;
      if (s === 3 || s === 6 || s === 11) I.dub(t, ch, sd * 0.9, u >= 1 ? 1 : 0.7, cut, bus.keys);
      if (Math.random() < 0.22) I.drip(t + Math.random() * sd, 0.8, bus.perc);
      if (u >= 1 && s === 0) I.choir(t, ch.slice(0, 3).map(n => n - 12), sd * 15, 0.9);
      if (u >= 2) { if ((step % 3) === 0) I.pipe(t, [48, 51, 55, 58][(step / 3 | 0) % 4], 0.6); I.shaker(t, s % 2 ? 0.25 : 0.4); }
      if (u >= 3 && (s % 4 === 2)) I.stab(t, ch.slice(0, 4), 0.12, 0.8);
      if (u >= 4 || R.combo >= 4) for (const [st, m, d] of this.lead[bar]) if (st === s) { I.theremin(t, m, d * sd, u >= 4 ? 1 : 0.8, this._lastLead || m); this._lastLead = m; }
      if (R.grinding) I.bell(t, ch[(step * 3) % ch.length] + 12, 0.45, bus.arp);
    },
    mix: layerMix(u => ({ perc: u >= 2 ? 0.75 : 0.35 }))
  };

  // The Hush — music box and a low drone, for Lull's scenes
  const HUSH = {
    gain: 1.6, bpm: 72, swing: 0.1, fx: { delay: 0.75, fb: 0.4, rev: 0.6, dlyLP: 2400 },
    mel: [[0, 69], [4, 72], [6, 71], [8, 69], [12, 64]], mel2: [[0, 65], [4, 69], [8, 67], [12, 64], [14, 62]],
    tick(step, t, sd) {
      const bar = Math.floor(step / 16) % 4, s = step % 16;
      for (const [st, m] of (bar % 2 ? this.mel2 : this.mel)) if (st === s) I.musicbox(t, m + (bar === 3 ? -2 : 0), 1);
      if (s === 0) I.pad(t, bar % 2 ? [41, 48, 53] : [45, 52, 57], sd * 16, 0.8, bus.pad);
      if (s === 8 && bar % 2) I.rim(t, 0.2, bus.drums);
    },
    mix() { return { keys: 0.9, pad: 0.7, drums: 0.5, bass: 0, perc: 0, stabs: 0, lead: 0, arp: 0, anthem: 0, vinyl: 0.3 }; }
  };
  // The reveal — a clock that ticks too slowly, under a choir
  const REVEAL = {
    bpm: 60, swing: 0, fx: { delay: 0.5, fb: 0.3, rev: 0.7, dlyLP: 1800 },
    tick(step, t, sd) {
      const bar = Math.floor(step / 16) % 2, s = step % 16;
      if (s % 4 === 0) I.rim(t, s === 0 ? 0.6 : 0.35, bus.drums);
      if (s === 0) { I.choir(t, bar ? [46, 50, 53] : [50, 53, 57], sd * 16, 1); I.sub(t, bar ? 34 : 38, sd * 8, 0.8); }
      if (s === 10 && bar) I.pipe(t, 62, 0.4, bus.keys);
    },
    mix() { return { drums: 0.6, pad: 0.9, bass: 0.7, keys: 0.5, perc: 0, stabs: 0, lead: 0, arp: 0, anthem: 0, vinyl: 0 }; }
  };

  // Ministry anthem — 60 BPM, as mandated by Decree 88
  const ANTHEM = {
    gain: 1.4, bpm: 60, swing: 0, bars: 4,
    mel: [
      [[0, 79, 4], [4, 76, 4], [8, 72, 4], [12, 76, 4]],
      [[0, 77, 4], [4, 81, 4], [8, 79, 8]],
      [[0, 76, 4], [4, 77, 4], [8, 74, 4], [12, 67, 4]],
      [[0, 72, 12]]
    ],
    bassN: [[48, 55], [53, 60], [57, 55], [48, 43]],
    tick(step, t, sd) {
      const bar = Math.floor(step / 16) % 4, s = step % 16;
      for (const [st, m, d] of this.mel[bar]) if (st === s) I.bell(t, m, 0.9);
      if (s === 0) I.tuba(t, this.bassN[bar][0] - 12, sd * 6, 0.9);
      if (s === 8) I.tuba(t, this.bassN[bar][1] - 12, sd * 6, 0.8);
      if (s === 4 || s === 12) I.bell(t, 84, 0.12);
      if (s === 0) I.pad(t, [[60, 64, 67], [60, 65, 69], [57, 60, 64], [55, 59, 62]][bar], sd * 16, 0.5, bus.anthem);
    },
    mix() { return { anthem: 0.9, drums: 0, bass: 0, keys: 0, pad: 0, perc: 0, stabs: 0, lead: 0, arp: 0 }; }
  };

  // Static's tension bed — sparse, minor, used under the outro twist
  const UNEASE = {
    gain: 1.5, bpm: 116, swing: 0, bars: 2,
    tick(step, t, sd) {
      const s = step % 16, bar = Math.floor(step / 16) % 2;
      if (s === 0) I.pad(t, bar ? [50, 53, 56, 60] : [50, 53, 57, 61], sd * 16, 0.8, bus.pad);
      if (s === 0 || s === 10) I.kick(t, 0.6);
      if (s % 4 === 2) I.hat(t, 0.25);
      if (s === 12 && bar === 1) I.bell(t, 81, 0.25, bus.pad);
    },
    mix() { return { drums: 0.6, pad: 0.9, anthem: 0, bass: 0, keys: 0, perc: 0, stabs: 0, lead: 0, arp: 0 }; }
  };

  // Everything it ever heard — the whole city played back at once. It starts as one broken fridge and
  // piles up two bars at a time: saucepan, stamping, a tram in tune, then the Ministry's own anthem,
  // in the park's key, pushed off the beat until it swings.
  const FINALE = {
    gain: 0.72, bpm: 104, swing: 0.17, fx: { delay: 0.75, fb: 0.36, rev: 0.5, dlyLP: 3000 },
    chords: [[59, 62, 67, 71], [60, 64, 67, 71], [59, 64, 67, 71], [57, 60, 66, 69]],
    bass: [[[0, 31, 3], [3, 43, 1], [6, 38, 2], [10, 31, 2], [14, 35, 1], [15, 36, 1]], [[0, 36, 3], [3, 48, 1], [6, 43, 2], [10, 36, 2], [13, 38, 1], [14, 39, 1], [15, 40, 1]], [[0, 40, 3], [3, 52, 1], [6, 47, 2], [10, 40, 2], [14, 38, 1], [15, 37, 1]], [[0, 38, 3], [3, 50, 1], [6, 45, 2], [8, 38, 2], [11, 42, 1], [13, 45, 1], [14, 42, 1], [15, 33, 1]]],
    mel: [[[0, 74, 3], [3, 71, 3], [6, 67, 4], [11, 71, 4]], [[0, 72, 3], [3, 76, 5], [10, 74, 6]], [[0, 71, 3], [3, 72, 3], [6, 69, 4], [11, 74, 3], [14, 76, 2]], [[0, 74, 3], [3, 71, 2], [6, 69, 2], [8, 67, 6]]],
    tick(step, t, sd) {
      const n = Math.floor(step / 32), bar = Math.floor(step / 16) % 4, s = step % 16, ch = this.chords[bar];
      if (s === 0) { I.sub(t, 31, sd * 14, 0.4); I.reese(t, 31, sd * 15, n ? 0.25 : 0.5); }                       // the fridge
      if (n >= 1 && [0, 3, 6, 10, 12].includes(s)) I.pipe(t, s === 10 ? 74 : 67, 0.5);                            // a saucepan
      if (n >= 2) { if (s % 8 === 0) I.kick(t, 1); if (s === 10 && bar % 2) I.kick(t, 0.8); if (s === 4 || s === 12) { I.clap(t, 0.8); I.clap(t + 0.018, 0.4); I.snare(t, 0.7); } if (s % 2 === 0) I.hat(t, 0.35, s === 14); }   // two hundred people stamping
      if (n >= 3) { for (const [st, m, d] of this.bass[bar]) if (st === s) I.bass(t, m, d * sd * 0.9, 1); if (s === 2 || s === 7 || s === 14) I.ep(t, ch, sd * 1.6, 0.9); }
      if (n >= 3 && (s === 0 || s === 8) && bar % 2 === 0) { I.bell(t, 79, 0.8, bus.keys); I.bell(t + sd * 0.5, 83, 0.6, bus.keys); }                                    // a tram, in tune
      if (n >= 4) for (const [st, m, d] of this.mel[bar]) if (st === s) { I.whistle(t, m, d * sd, 1); if (n >= 6) I.lead(t, m, d * sd, 0.6); }
      if (n >= 5) { if ([3, 6, 11, 14].includes(s)) I.conga(t, s === 6 || s === 14 ? 330 : 240, 0.7); if (s % 2) I.shaker(t, 0.5); if (s === 0) I.choir(t, ch.slice(0, 3), sd * 15, 0.9); }
      if (n >= 6 && (s === 6 || s === 12)) I.brass(t, ch.map(q => q + 12), sd * 1.5, 0.9);
      if (n >= 2 && n % 2 === 0 && step % 32 === 0) I.crash(t, 0.7);
    },
    mix() { return { drums: 0.9, bass: 0.85, keys: 0.85, pad: 0.7, perc: 0.75, stabs: 0.75, lead: 0.85, arp: 0, anthem: 0 }; }
  };

  const SONGS = { finale: FINALE, roof: ROOF, park: PARK, streets: STREETS, subway: SUBWAY, sewers: SEWERS, hush: HUSH, reveal: REVEAL, anthem: ANTHEM, unease: UNEASE };

  function schedule() {
    if (!S.playing || !ctx) return;
    const ahead = ctx.currentTime + 0.12;
    while (S.nextTime < ahead) {
      const song = S.song;
      const swingOff = (S.step % 2 === 1) ? song.swing * S.stepDur : 0;
      try { song.tick(S.step, S.nextTime + swingOff, S.stepDur); } catch (e) { console.warn(e); }
      S.step++; S.nextTime += S.stepDur;
    }
    // smooth layer mix
    const mix = S.song.mix();
    const now = ctx.currentTime;
    for (const k in bus) {
      if (k === 'vox') continue;
      const target = (mix[k] || 0) * (1 - R.duck * 0.5);
      bus[k].gain.setTargetAtTime(target, now, k === 'arp' ? 0.04 : 0.25);
    }
    // air: open drum high-pass, bass dips
    const airAmt = R.air ? Math.min(1, R.airTime / 0.35) : 0;
    drumHP.frequency.setTargetAtTime(20 + airAmt * 900, now, R.air ? 0.15 : 0.03);
    // speed opens the master filter: the city wakes up when you move
    const sp = Math.min(1, R.speed / 16);
    const cutoff = R.muffle ? 900 : 1300 * Math.pow(14, sp);
    lp.frequency.setTargetAtTime(Math.min(18500, cutoff), now, 0.2);
  }

  function play(name, { at = 0 } = {}) {
    if (!ctx) return;
    const song = SONGS[name]; if (!song) return;
    S.song = song; S.songName = name;
    S.spb = 60 / song.bpm; S.stepDur = S.spb / (song.div || 4);
    const fx = song.fx || {}, now = ctx.currentTime;
    dly.delayTime.setTargetAtTime(Math.min(1.9, S.spb * (fx.delay ?? 0.75)), now, 0.05);
    dlyFb.gain.setTargetAtTime(fx.fb ?? 0.33, now, 0.1);
    revIn.gain.setTargetAtTime(fx.rev ?? 0.32, now, 0.1);
    dlyLP.frequency.setTargetAtTime(fx.dlyLP ?? 2600, now, 0.1);
    musicOut.gain.setTargetAtTime(S.musicVol * (song.gain ?? 1), now, 0.08);   // per-song level trim
    S.step = 0;
    S.startTime = ctx.currentTime + 0.08 + at;
    S.nextTime = S.startTime;
    S.playing = true;
    if (!S.timer) S.timer = setInterval(schedule, 25);
    schedule();
  }
  function stop() { S.playing = false; if (!ctx) return; for (const k in bus) bus[k].gain.setTargetAtTime(0, ctx.currentTime, 0.1); }

  // map performance.now() → audio context time actually being heard
  function heardTime(perfMs) {
    if (!ctx) return 0;
    const p = perfMs ?? performance.now();
    if (ctx.getOutputTimestamp) {
      const ts = ctx.getOutputTimestamp();
      if (ts && ts.performanceTime > 0) return ts.contextTime + (p - ts.performanceTime) / 1000;
    }
    return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0.02);
  }
  // beat info for gameplay. off = signed seconds to nearest beat.
  function beat(perfMs) {
    if (!ctx || !S.playing) {
      const tt = (perfMs ?? performance.now()) / 1000; const b = tt / 0.517;
      return { b, phase: b % 1, inBar: Math.floor(b) % 4, bar: Math.floor(b / 4), off: 99, spb: 0.517, playing: false };
    }
    const tt = heardTime(perfMs) - S.startTime;
    const b = tt / S.spb;
    const near = Math.round(b);
    const ph = ((b % 1) + 1) % 1;
    return { b, phase: ph, inBar: ((Math.floor(b) % 4) + 4) % 4, bar: Math.floor(b / 4), off: (b - near) * S.spb, spb: S.spb, playing: true };
  }
  function judge(perfMs) {
    const bi = beat(perfMs);
    const a = Math.abs(bi.off);
    if (!bi.playing) return 'good';
    return a < 0.09 ? 'perfect' : a < 0.17 ? 'good' : 'miss';
  }

  // ---------- SFX ----------
  const T = () => ctx.currentTime + 0.005;
  const sfx = {
    jump(big) {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.01, 0.22, 0.2);
      const f = filt('bandpass', 600, 2, g); f.frequency.exponentialRampToValueAtTime(big ? 3200 : 2000, t + 0.2);
      noise(t, 0.25, f);
      if (big) { const g2 = gain(sfxOut, 0); env(g2, t, 0.005, 0.12, 0.25); const o = osc('triangle', 300, t, 0.3, g2); o.frequency.exponentialRampToValueAtTime(900, t + 0.25); }
    },
    land(h = 1) {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.002, 0.35 * Math.min(1.4, h), 0.12);
      const o = osc('sine', 120, t, 0.15, g); o.frequency.exponentialRampToValueAtTime(50, t + 0.1);
      const c = gain(sfxOut, 0); env(c, t, 0.001, 0.18, 0.05); noise(t, 0.06, filt('bandpass', 2500, 1, c));
      if (R.air === false && h > 0.6 && S.playing && S.songName === 'roof') I.crash(t, 0.6, sfxOut);
    },
    scratch(dir = 1) {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.55, t + 0.01); g.gain.linearRampToValueAtTime(0.1, t + 0.07);
      g.gain.linearRampToValueAtTime(0.55, t + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      const f = filt('bandpass', 500, 5, g);
      f.frequency.setValueAtTime(dir > 0 ? 400 : 2400, t);
      f.frequency.linearRampToValueAtTime(dir > 0 ? 2600 : 500, t + 0.08);
      f.frequency.linearRampToValueAtTime(dir > 0 ? 700 : 2000, t + 0.18);
      noise(t, 0.22, f);
      const o = osc('sawtooth', 160, t, 0.2, gain(g, 0.25));
      o.frequency.linearRampToValueAtTime(420, t + 0.08); o.frequency.linearRampToValueAtTime(120, t + 0.18);
    },
    perfect(level = 1) {
      if (!ctx) return; const t = T();
      sfx.scratch(1);
      const roots = [62, 65, 67, 69, 72, 74];
      const r = roots[Math.min(roots.length - 1, level - 1)];
      I.stab(t + 0.02, [r + 12, r + 15, r + 19], 0.12, 0.9, sfxOut);
      if (level >= 3) I.vox(t + 0.05, 230 + level * 8, level % 2 ? 'e' : 'o', 0.7);
    },
    offbeat() {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.005, 0.3, 0.35);
      const o = osc('sawtooth', 300, t, 0.4, filt('lowpass', 1200, 2, g)); o.frequency.exponentialRampToValueAtTime(60, t + 0.35);
    },
    push(onBeat) {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.003, onBeat ? 0.3 : 0.15, 0.18);
      const f = filt('bandpass', 900, 1.5, g); f.frequency.exponentialRampToValueAtTime(onBeat ? 4000 : 1500, t + 0.15);
      noise(t, 0.2, f);
      if (onBeat) I.kick(t, 0.5, sfxOut);
    },
    tape() {
      if (!ctx) return; const t = T();
      [74, 78, 81, 86, 90].forEach((m, i) => { const g = gain(sfxOut, 0); env(g, t + i * 0.06, 0.003, 0.16, 0.5); osc('triangle', midiF(m), t + i * 0.06, 0.55, g); });
      I.vox(t + 0.1, 260, 'o', 0.5);
    },
    relay() {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      const f = filt('lowpass', 300, 8, g); f.frequency.exponentialRampToValueAtTime(8000, t + 1.0);
      osc('sawtooth', 110, t, 1.2, f); osc('sawtooth', 165, t, 1.2, f);
      I.crash(t + 1.0, 1, sfxOut); I.stab(t + 1.0, [62, 65, 69, 74], 0.4, 1.2, sfxOut);
      I.vox(t + 1.02, 210, 'e', 0.9); I.vox(t + 1.22, 250, 'a', 0.8);
    },
    glitch(dur = 0.6) {
      if (!ctx) return; const t = T();
      const ws = ctx.createWaveShaper(); ws.curve = crunchCurve; ws.connect(sfxOut);
      const g = ctx.createGain(); g.connect(ws);
      g.gain.setValueAtTime(0, t);
      for (let i = 0; i < dur * 30; i++) g.gain.setValueAtTime(Math.random() < 0.6 ? 0.35 : 0, t + i / 30);
      g.gain.setValueAtTime(0, t + dur);
      noise(t, dur, filt('bandpass', 1500, 0.4, g));
      const o = osc('square', 80, t, dur, gain(g, 0.3));
      for (let i = 0; i < 8; i++) o.frequency.setValueAtTime(60 + Math.random() * 900, t + i * dur / 8);
    },
    drone(kind) {
      if (!ctx) return; const t = T();
      if (kind === 'alert') {
        [0, 0.12].forEach(o => { const g = gain(sfxOut, 0); env(g, t + o, 0.002, 0.14, 0.09); osc('square', 1320, t + o, 0.1, filt('lowpass', 3000, 1, g)); });
      } else if (kind === 'vibe') {
        const g = gain(sfxOut, 0); env(g, t, 0.01, 0.2, 0.5);
        const f = filt('bandpass', 400, 6, g); f.frequency.linearRampToValueAtTime(2200, t + 0.25); f.frequency.linearRampToValueAtTime(500, t + 0.5);
        osc('sawtooth', 196, t, 0.55, f);
      } else if (kind === 'chime') {
        [[76, 0], [72, 0.22]].forEach(([m, o]) => I.bell(t + o, m, 1.2, sfxOut));
      }
    },
    blip(pitch = 600) {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.001, 0.035, 0.03);
      osc('square', pitch * (0.95 + Math.random() * 0.1), t, 0.04, filt('lowpass', 2500, 1, g));
    },
    click() {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.001, 0.12, 0.06); osc('triangle', 880, t, 0.08, g);
    },
    whoosh() {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.15, 0.18, 0.4);
      const f = filt('bandpass', 300, 1.2, g); f.frequency.exponentialRampToValueAtTime(2500, t + 0.35); f.frequency.exponentialRampToValueAtTime(600, t + 0.6);
      noise(t, 0.65, f);
    },
    splash(v = 1) {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.005, 0.22 * v, 0.3);
      const f = filt('bandpass', 1400, 0.8, g); f.frequency.exponentialRampToValueAtTime(500, t + 0.3); noise(t, 0.35, f);
    },
    train() {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22, t + 0.15); g.gain.setValueAtTime(0.22, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      const f = filt('lowpass', 1400, 1, g);
      for (const m of [57, 60, 64]) { const o = osc('sawtooth', midiF(m), t, 1.35, f); o.detune.value = Math.random() * 10 - 5; }
    },
    rumble(v = 1) {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.3, 0.3 * v, 1.6); noise(t, 2, filt('lowpass', 180, 1, g));
    },
    hum(v = 1) {   // Kevin. Fifty hertz and a loose bracket
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.17 * v, t + 0.25); g.gain.setValueAtTime(0.17 * v, t + 1.7); g.gain.linearRampToValueAtTime(0.0001, t + 2.2);
      const f = filt('lowpass', 520, 3, g); for (const [m, d] of [[43, 0], [43, 11], [50, -6]]) { const o = osc('sawtooth', midiF(m), t, 2.3, f); o.detune.value = d; }
      const trem = ctx.createOscillator(), tg = ctx.createGain(); trem.frequency.value = 11; tg.gain.value = 0.03 * v; trem.connect(tg); tg.connect(g.gain); trem.start(t + 0.3); trem.stop(t + 1.7);
    },
    toast() {      // ding
      if (!ctx) return; const t = T();
      sfx.click(); I.bell(t + 0.06, 86, 1.3, sfxOut); const g = gain(sfxOut, 0); env(g, t, 0.001, 0.25, 0.09); const o = osc('triangle', 240, t, 0.12, g); o.frequency.exponentialRampToValueAtTime(700, t + 0.08);
    },
    hop() {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.003, 0.18, 0.12);
      const o = osc('triangle', 500, t, 0.15, g); o.frequency.exponentialRampToValueAtTime(1300, t + 0.1);
    },
    bounce(big) {
      if (!ctx) return; const t = T();
      const g = gain(sfxOut, 0); env(g, t, 0.002, 0.4, big ? 0.6 : 0.25);
      const o = osc('sine', 90, t, 0.7, g); o.frequency.exponentialRampToValueAtTime(big ? 600 : 220, t + (big ? 0.5 : 0.2));
      if (big) { I.vox(t + 0.02, 240, 'u', 0.6); I.crash(t, 0.5, sfxOut); }
    }
  };

  function update(dt, state) {
    if (!ctx) return;
    Object.assign(R, state);
    const now = ctx.currentTime;
    const ws = (R.grounded && !R.grinding) ? Math.min(1, R.speed / 18) : 0;
    wheelsGain.gain.setTargetAtTime(ws * 0.16, now, 0.05);
    wheelsFilt.frequency.setTargetAtTime(300 + R.speed * 40, now, 0.1);
    grindGain.gain.setTargetAtTime(R.grinding ? 0.11 : 0, now, 0.03);
    grindFilt.frequency.setTargetAtTime(2400 + R.speed * 90, now, 0.05);
    grindOsc.frequency.setTargetAtTime(900 + R.speed * 25, now, 0.05);
  }

  function setVolume(music, sfxV) {
    if (music != null) { S.musicVol = music; if (musicOut) musicOut.gain.setTargetAtTime(music * ((S.song && S.song.gain) ?? 1), ctx.currentTime, 0.05); }
    if (sfxV != null) { S.sfxVol = sfxV; if (sfxOut) sfxOut.gain.setTargetAtTime(sfxV, ctx.currentTime, 0.05); }
  }
  function suspend(on) { if (!ctx) return; Sound.held = on; if (on) ctx.suspend(); else ctx.resume().catch(() => {}); }

  // debug: an analyser on the final mix (used by the loudness check)
  function debugTap() { if (!ctx) return null; const a = ctx.createAnalyser(); a.fftSize = 2048; S.lim.connect(a); return a; }
  return { init, play, stop, beat, judge, sfx, update, R, setVolume, suspend, debugTap, get ready() { return !!ctx; }, get song() { return S.songName; }, get vol() { return S.musicVol; } };
})();
