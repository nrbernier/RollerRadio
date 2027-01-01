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
