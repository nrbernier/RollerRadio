#!/usr/bin/env python3
"""Writes engine.js for the soundtrack page: the city's own band (src/city), without the city; and sw.js, which keeps the page offline.
Run it again after changing the music, the page or a picture. Pictures: img/ (taken from the game)."""
import re, json, hashlib, pathlib
here = pathlib.Path(__file__).resolve().parent; src = lambda f: (here / '../../src/city' / f).read_text()
def fn(text, start, end):
    i = text.index(start); return text[i:text.index(end, i)]
ev, wx = src('events.js'), src('weather.js')
extra = '''
// what the weather and the evening add (weather.js, events.js), driven by the page
const WX = (() => { const S = { rain: 0, snow: 0, white: 0, fog: 0, cover: 0 };
''' + fn(wx, '  const music = { v: 1, step(c, bar) {', '  return { S, KINDS') + '''  return { S, music };
})();
const EV = (() => { const S = { fire: 0, aurora: 0 };
  // (the sound of a rocket: a whistle up, a drum, a run on the harp)
  function shell(t, beats, spb) { const E = Sound._E, I = E.I, k = Math.floor(Math.random() * 4), h = Math.floor(Math.random() * 6), up = beats * spb, T = t + up; I.tom(T + 0.05, 62 + k * 6, 0.55); I.crash(T + 0.04, 0.16); for (let j = 0; j < 4; j++) I.harp(T + j * spb * 0.25, E.chord(4, 1)[(j + h) % 4] + (j > 2 ? 12 : 0), 0.4 - j * 0.06); if (k === 0) for (let j = 0; j < 14; j++) I.crackle(T + 0.5 + Math.random() * 1.3, 0.8); I.whistle(t, 74 + h, 86 + h, up * 0.9, 0.10); }
  function step(c) { const E = Sound._E, I = E.I, spb = c.dsd * 4;
    if (S.fire && c.ds === 0) { const b = Math.floor(c.di / 4) % 8; if (b % 4 === 0 || (b === 6 && Math.random() < 0.5)) shell(c.t, 4, spb); }
    if (S.aurora && c.ds === 0 && c.di % 32 === 0) I.choir(c.t, E.chord(3, 1), c.dsd * 30, 0.32); if (S.aurora && c.ds === 2 && Math.random() < 0.25) I.glock(c.t, E.chord(4, 1)[c.di % 4], 0.14); }
''' + fn(ev, '  function march(c, w) {', '  return { S, update') + '''  return { S, step, march, rink, salon, fair, underground, arcade, cinema, museum, baths, diner, library, castle, quarry, mine, crystal };
})();
'''
u = '''// built by build.py from src/city: do not edit
const U = { rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }, clamp: (x, a, b) => Math.max(a, Math.min(b, x)), lerp: (a, b, t) => a + (b - a) * t, smooth: t => t * t * (3 - 2 * t) };
'''
mus = src('music.js'); a = 'ends = [];'; assert mus.count(a) == 1; mus = mus.replace(a, 'ends = window.VOICES = [];')
(here / 'engine.js').write_text(u + '\n'.join([src('instruments.js'), src('mix.js'), src('stage.js'), src('songs.js'), src('pieces.js'), mus, src('moves.js')]) + extra)
print('engine', (here / 'engine.js').stat().st_size // 1024, 'KB')

# sw.js: every file the page is made of, with its SHA-256
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json'}
page = (here / 'index.html').read_text()
names = ['index.html', 'engine.js', 'soundtrack.webmanifest'] + sorted('img/' + f.name for f in (here / 'img').iterdir() if f.suffix in TYPES) + sorted(set(re.findall(r'\.\./\.\./lib/[\w.-]+', page))) + ['../../icons/soundtrack-%s.png' % n for n in ('32', '192', '512', 'apple-touch-icon')]
files = {n: {'sha': hashlib.sha256((here / n).read_bytes()).hexdigest(), 'type': TYPES[pathlib.Path(n).suffix]} for n in names}
t = (here / 'sw.src.js').read_text(); assert t.count('/*FILES*/{}') == 1
(here / 'sw.js').write_text(t.replace('/*FILES*/{}', json.dumps(files, indent=0)))
print('sw', len(files), 'files,', sum((here / n).stat().st_size for n in names) // 1024, 'KB')
