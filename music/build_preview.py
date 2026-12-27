#!/usr/bin/env python3
"""Builds music/preview.html: the listening page, with the city's music (src/city/instruments, stage, songs, music, moves .js) inlined."""
import os, sys
here = os.path.dirname(os.path.abspath(__file__)); city = lambda f: open(os.path.join(here, '..', 'src', 'city', f)).read()
eng = '\n'.join(city(f) for f in ('instruments.js', 'mix.js', 'stage.js', 'songs.js', 'music.js')) + '\n{ const t = setInterval(() => { if (BANK.step(8)) clearInterval(t); }, 20); }      // (the instruments, a little at a time)\n'

page = open(os.path.join(here, 'page.src.html')).read().replace('/*ENGINE*/', eng).replace('/*MOVES*/', city('moves.js'))
open(os.path.join(here, 'preview.html'), 'w').write('<!doctype html>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' + page)
if len(sys.argv) > 1: open(sys.argv[1], 'w').write(page)
print('ok', len(page))
