"""What the buskers play, note by note, over every strain, mood and hour of the place they stand in (nothing is rendered).
  python3 tools/busk_notes.py [src/city folder to read]
Prints for each: range, how often a note just repeats the one before, notes outside the scale, long notes outside the chord."""
import sys, asyncio, pathlib
from playwright.async_api import async_playwright
R = pathlib.Path(__file__).resolve().parent.parent; D = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else R / 'src/city'; rd = lambda f: (D / f).read_text()
eng = (R / 'music/soundtrack/engine.js').read_text(); extra = eng[eng.index('// what the weather and the evening add'):]
page = '<!doctype html><meta charset=utf-8><script>' + eng.split('\n')[1] + '\n' + rd('instruments.js') + '\nwindow.BANK=BANK;window.U=U;</script><script type="text/plain" id=c>' + '\n'.join(rd(f) for f in ('mix.js', 'stage.js', 'songs.js', 'pieces.js', 'music.js', 'moves.js')) + extra + '</script>' + r'''<script>
window.go = (key, spot, zone, night) => { const AC = function () { return new OfflineAudioContext(2, 44100, 44100); };
  const [Sound, SONGS] = new Function('AudioContext', document.getElementById('c').textContent.replace(/window\.AudioContext/g, 'AudioContext') + ';return [Sound,SONGS]')(AC);
  Sound.init(); const E = Sound._E, out = [], POS = { trumpet: 1, sax: 1, flute: 1 }; for (const f of Object.keys(E.I)) if (typeof E.I[f] === 'function' && f !== 'init') E.I[f] = (t, m, d, v) => { if (E.who === '@' + spot) for (const n of [].concat(m)) out.push([t, n, f === 'pluck' || f === 'steelpan' ? 0.3 : d, f === 'pluck' || f === 'steelpan' ? d : v, bar, (n - E.H.root + 120) % 12, E.H.mode.includes((n - E.H.root + 120) % 12), E.chord(4, 0).map(x => x % 12).includes(n % 12), E.H.modeName]); };
  let bar = 0; const st = { night, speed: 0, listen: 0, zone, spots: { [spot]: .9 }, seas: [0, 0, 0] }; Sound.update(.1, st); Sound.jump(key); const rc = Sound.REC[key]; rc.isNight = night > .5; for (const k in Sound.REC) SONGS.TH.heard[k] = true; Sound.start(); clearInterval(E.clk.timer); E.clk.timer = 1; E.clk.tick = 0; E.clk.next = .05;
  while (bar < 96) { Sound.setPlace({ [key]: 1 }, .02); bar = Math.floor(E.clk.tick / (12 * rc.beats)); E.tick(E.clk.tick, E.clk.next, E.tickDur()); E.clk.tick++; E.clk.next += E.tickDur(); } return out; };
</script>'''
N = 'C C# D Eb E F F# G Ab A Bb B'.split(); nm = lambda m: N[m % 12] + str(m // 12 - 1)
async def main():
    f = R / 'dist/_busk.html'; f.write_text(page)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-proxy-server']); pg = await b.new_page(); pg.on('pageerror', lambda e: print('PE', str(e)[:300])); await pg.goto('file://' + str(f))
        for key, spot, zone in (('canals', 'accordion', None), ('business', 'sax', None), ('oldtown', 'trumpet', 'square'), ('lake', 'pan', None), ('park', 'flute', 'pond'), ('market', 'oud', None), ('isle', 'oud', None)):
            for night in (0, 1):
                o = sorted(await pg.evaluate('a=>go(...a)', [key, 'busk_' + spot, zone, night])); vm = max(x[3] for x in o); tune = [x for x in o if x[3] > vm * 0.58]; ms = [x[1] for x in tune]
                rep = sum(a == b for a, b in zip(ms, ms[1:])) / (len(ms) - 1); lg = [x for x in tune if x[2] > .5]
                print(f"{key:9}{spot:10}{'night' if night else 'day  '} {len(ms):4} notes  {nm(min(ms)):>4}–{nm(max(ms)):4} repeats {rep:4.0%}  pitches per bar {sum(len({x[1] for x in tune if x[4] == b}) for b in range(96)) / 96:.1f}  outside the scale {sum(not x[6] for x in o) / len(o):4.0%}  long notes outside the chord {sum(not x[7] for x in lg) / max(1, len(lg)):4.0%}  {'/'.join(sorted({x[8] for x in o}))}")
                if not night: print('   ', ' '.join(nm(x[1]) for x in tune if x[4] < 4))
    f.unlink()
asyncio.run(main())
