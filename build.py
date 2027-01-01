#!/usr/bin/env python3
"""Assemble the pages.
Offbeat (the story game):
  dist/offbeat.html      -> artifact body (three.js from jsDelivr)
  dist/test.html         -> full document using the local three.js copy (for headless tests)
  index.html             -> standalone page (GitHub Pages serves this)
Downtone (the city to wander, same engine):
  city.html              -> standalone page (with lib/, city-sw.js and city-version.json: playable offline)
  dist/city_test.html    -> local three.js copy, for headless tests
"""
import pathlib
ROOT = pathlib.Path(__file__).parent
ORDER = ['core.js', 'audio.js', 'characters.js', 'kit.js', 'world_park.js', 'world_roofs.js', 'world_streets.js', 'world_subway.js', 'world_sewers.js', 'player.js', 'cutscene.js', 'story.js', 'game.js']
CDN = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'

shell = (ROOT / 'src/shell.html').read_text()
js = '\n'.join((ROOT / 'src' / f).read_text() for f in ORDER)
body = lambda three: f'{shell}\n<script src="{three}"></script>\n<script>\n"use strict";\n{js}\n</script>\n'
head = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8">\n'
pwa = ('<link rel="manifest" href="manifest.webmanifest">\n'
       '<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">\n'
       '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n'
       '<meta name="apple-mobile-web-app-capable" content="yes">\n'
       '<meta name="mobile-web-app-capable" content="yes">\n'
       '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
       '<meta name="apple-mobile-web-app-title" content="Offbeat">\n'
       '<meta name="theme-color" content="#2a1748">\n')
(ROOT / 'dist').mkdir(exist_ok=True)
(ROOT / 'dist/offbeat.html').write_text(body(CDN))
(ROOT / 'dist/test.html').write_text(head + body('../vendor/three.min.js').replace('<canvas id="gl">', '</head><body><canvas id="gl">', 1) + '</body></html>\n')
(ROOT / 'index.html').write_text(head + pwa + body(CDN).replace('<canvas id="gl">', '</head><body><canvas id="gl">', 1) + '</body></html>\n')
print('built', len(body(CDN)) // 1024, 'KB')

# ---------- Downtone: the city ----------
CITY_SHARED = ['core.js', 'characters.js', 'kit.js', 'player.js']
CITY_ORDER = ['plan.js', 'vallon.js', 'terrain.js', 'relief.js', 'paint.js', 'leaves.js', 'trees.js', 'batch.js', 'animals.js', 'instruments.js', 'mix.js', 'stage.js', 'songs.js', 'pieces.js', 'music.js', 'moves.js', 'metro.js', 'duck.js', 'world.js', 'glasshouse.js', 'carpark.js', 'ramparts.js', 'port.js', 'bazaar.js', 'roman.js', 'faubourg.js', 'arsenal.js', 'parks.js', 'districts.js', 'fronts.js', 'landmarks.js', 'districts2.js', 'grachten.js', 'harbour.js', 'cavern.js', 'quarry.js', 'forest.js', 'roofs.js', 'firm.js', 'inside.js', 'gallery.js', 'klimt.js', 'schiele.js', 'hokusai.js', 'kandinsky.js', 'cubist.js', 'rembrandt.js', 'museum.js', 'zoo.js', 'biodome.js', 'cite.js', 'oldmarket.js', 'fill.js', 'places.js', 'island.js', 'street.js', 'details.js', 'night.js', 'shore.js', 'xform.js', 'weather.js', 'events.js', 'sky.js', 'models.js', 'people.js', 'buskers.js', 'traffic.js', 'boats.js', 'life.js', 'fauna.js', 'streetlife.js', 'rides.js', 'fair.js', 'glide.js', 'skater.js', 'photo.js', 'bench.js', 'offline.js', 'game.js']
cshell = (ROOT / 'src/city/shell.html').read_text()
cjs = '\n'.join([(ROOT / 'src' / f).read_text() for f in CITY_SHARED] + [(ROOT / 'models' / f).read_text() for f in ('kit.js', 'kit-street.js')] + [(ROOT / 'src/city' / f).read_text() for f in CITY_ORDER if (ROOT / 'src/city' / f).exists()])
cbody = lambda three: f'{cshell}\n<script src="{three}"></script>\n<script>\n"use strict";\n{cjs}\n</script>\n'
cpwa = ('<link rel="manifest" href="city.webmanifest">\n'
        '<link rel="icon" type="image/png" sizes="32x32" href="icons/city-32.png">\n'
        '<link rel="apple-touch-icon" href="icons/city-apple-touch-icon.png">\n'
        '<meta name="apple-mobile-web-app-capable" content="yes">\n'
        '<meta name="mobile-web-app-capable" content="yes">\n'
        '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
        '<meta name="apple-mobile-web-app-title" content="Downtone">\n'
        '<meta name="theme-color" content="#b0cce0">\n')
# city.html stands on its own: three.js and the fonts come from lib/ (offline.js saves them on the device with the page).
# Its version is a hash of what is in it, its date the day that content was first built (both also in city-version.json)
import datetime, hashlib, json, re
LIB, FONTS = 'lib/three-0.149.0.min.js', ['lib/fraunces-5.3.2.woff2', 'lib/m-plus-rounded-1c-5.3.1.woff2']
faces = ("<style>@font-face{font-family:'Fraunces';font-weight:100 900;font-display:swap;src:url(%s) format('woff2')}"
         "@font-face{font-family:'M PLUS Rounded 1c';font-weight:500;font-display:swap;src:url(%s) format('woff2')}</style>\n") % tuple(FONTS)
page = head + cpwa + cbody(LIB).replace('<canvas id="gl">', '</head><body><canvas id="gl">', 1) + '</body></html>\n'
page = re.sub(r'<link rel="preconnect"[^>]*>\n', '', page)
page, nf = re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>\n', lambda _: faces, page); assert nf == 1
version = hashlib.sha256(page.encode() + b''.join((ROOT / f).read_bytes() for f in [LIB] + FONTS)).hexdigest()[:12]
vf = ROOT / 'city-version.json'; old = json.loads(vf.read_text()) if vf.exists() else {}
date = old['date'] if old.get('version') == version else datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ')
page = page.replace('<script src="' + LIB, f'<script>window.DOWNTONE = {json.dumps({"version": version, "date": date})};</script>\n<script src="' + LIB, 1)
(ROOT / 'city.html').write_bytes(page.encode())
TYPES = {'.js': 'text/javascript', '.woff2': 'font/woff2', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json'}
files = [{'path': f, 'sha': hashlib.sha256((ROOT / f).read_bytes()).hexdigest(), 'type': TYPES[pathlib.Path(f).suffix]}
         for f in [LIB] + FONTS + ['city.webmanifest', 'icons/city-32.png', 'icons/city-192.png', 'icons/city-512.png', 'icons/city-apple-touch-icon.png', 'city.html']]
vf.write_text(json.dumps({'version': version, 'date': date, 'files': files}, indent=1) + '\n')
# (the same page with everything from the CDN, for a page that has to live in one file)
(ROOT / 'dist/city_single.html').write_text(head + cbody(CDN).replace('<canvas id="gl">', '</head><body><canvas id="gl">', 1) + '</body></html>\n')
(ROOT / 'dist/city_test.html').write_text(head + cbody('../vendor/three.min.js').replace('<canvas id="gl">', '</head><body><canvas id="gl">', 1) + '</body></html>\n')
# the debug page: the same city plus a panel to jump to every place worth checking
dbg = (ROOT / 'src/city/debug.js').read_text()
(ROOT / 'city_debug.html').write_text(head + cbody(CDN).replace('<canvas id="gl">', '</head><body><canvas id="gl">', 1) + f'<script>\n{dbg}\n</script>\n</body></html>\n')
(ROOT / 'dist/city_debug_test.html').write_text(head + cbody('../vendor/three.min.js').replace('<canvas id="gl">', '</head><body><canvas id="gl">', 1) + f'<script>\n{dbg}\n</script>\n</body></html>\n')
print('built city', len(cbody(CDN)) // 1024, 'KB')
