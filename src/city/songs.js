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
