"""Render the band offline, much faster than real time, without the game.
  python3 tools/aud_off.py out_dir secs [-n night] [-s 'js'] [-r repo] [district …]
Writes out_dir/<district>.wav (stereo, 44.1 kHz) and prints loudness (K-weighted), peak, width and balance."""
import sys, asyncio, base64, pathlib, json, argparse
import numpy as np
from playwright.async_api import async_playwright
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('secs', type=float); ap.add_argument('-n', type=float, default=0); ap.add_argument('-s', default=''); ap.add_argument('-r', default=str(pathlib.Path(__file__).resolve().parent.parent)); ap.add_argument('-b', type=int, default=0, help='start at this bar'); ap.add_argument('d', nargs='*')
A = ap.parse_args(); R = pathlib.Path(A.r); OUT = pathlib.Path(A.out); OUT.mkdir(parents=True, exist_ok=True)
files = ['src/core.js'] + ['src/city/' + f for f in ('instruments.js', 'mix.js', 'stage.js', 'songs.js', 'music.js', 'moves.js', 'weather.js', 'events.js')]
js = '\n'.join((R / f).read_text() for f in files if (R / f).exists())
page = '<!doctype html><meta charset="utf-8"><canvas id="gl"></canvas><script>' + (pathlib.Path(__file__).resolve().parent.parent / 'vendor/three.min.js').read_text() + '</script><script>\n' + js + '''
const RAC = window.AudioContext; let OFF = null;
window.go = async (key, secs, night, extra, bar0) => {
  window.AudioContext = function () { return OFF = new OfflineAudioContext(2, 44100 * secs, 44100); };
  if (typeof BANK !== 'undefined') while (!BANK.step(1000));
  Sound.init(); const E = Sound._E; E.offline = true; if (typeof MOVES !== 'undefined') { MOVES.install(E); E.moves = MOVES; MOVES.useLeads(true); }
  if (!E.tick) { throw new Error('no tick exposed'); }
  Sound.update(0, { night, speed: 6, listen: 0, weights: {}, spots: {} }); Sound.jump(key); Sound.start(); clearInterval(E.clk.timer); E.clk.timer = 1;
  const rc = Sound.REC[key]; E.clk.tick = bar0 * 12 * rc.beats; window.S = Sound; let X = null; if (extra) X = eval('(c,t,bar)=>{' + extra + '}');
  Sound._sched && Sound._sched();
  while (E.clk.next < secs) { if (X) X(E, E.clk.next, E.clk.tick / (12 * rc.beats)); E.tick(E.clk.tick, E.clk.next, E.tickDur()); E.clk.tick++; E.clk.next += E.tickDur(); }
  const b = await OFF.startRendering(); const L = b.getChannelData(0), Rr = b.getChannelData(1), o = new Int16Array(L.length * 2); let pk = 0;
  for (let i = 0; i < L.length; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i])); o[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, Rr[i])) * 32767; }
  const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s);
};
</script>'''
def kweight(x, sr=44100):
    from scipy.signal import lfilter
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x))
def stats(x, sr=44100):
    k = np.stack([kweight(x[:, c]) for c in (0, 1)], 1); w = int(sr * 0.4); n = len(k) // w; p = (k[:n * w] ** 2).reshape(n, w, 2).mean(1).sum(1); L = -0.691 + 10 * np.log10(p + 1e-12); g = p[L > -60]; L1 = -0.691 + 10 * np.log10(g.mean() + 1e-12) if len(g) else -99
    M, S = x.sum(1) / 2, (x[:, 0] - x[:, 1]) / 2; f = np.abs(np.fft.rfft(M[:len(M) // 2 * 2])) ** 2; fr = np.fft.rfftfreq(len(M) // 2 * 2, 1 / sr); tot = f.sum()
    bands = [(20, 100), (100, 300), (300, 1000), (1000, 3500), (3500, 16000)]; B = [10 * np.log10(f[(fr >= a) & (fr < b)].sum() / tot + 1e-9) for a, b in bands]
    return dict(lufs=round(float(L1), 1), peak=round(float(20 * np.log10(np.abs(x).max() + 1e-9)), 1), width=round(float(10 * np.log10((S ** 2).mean() / ((M ** 2).mean() + 1e-12) + 1e-9)), 1), bands=[round(v) for v in B])
async def main():
    (OUT / '_p.html').write_text(page)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
        for k in A.d or ['obs', 'park', 'business', 'oldtown', 'market', 'canals', 'docks', 'lake', 'lido']:
            pg = await b.new_page(); seen = set(); lg = lambda s: (seen.add(s), print(s, flush=True)) if s not in seen and len(seen) < 6 else None; pg.on('pageerror', lambda e: lg('PE ' + str(e)[:300])); pg.on('console', lambda m: lg(m.type + ' ' + m.text[:300]) if m.type in ('error', 'warning') else None)
            await pg.goto('file://' + str((OUT / '_p.html').resolve())); raw = base64.b64decode(await pg.evaluate('a=>go(...a)', [k, A.secs, A.n, A.s, A.b])); x = np.frombuffer(raw, np.int16).reshape(-1, 2)
            import wave
            with wave.open(str(OUT / f'{k}.wav'), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(raw)
            print(k.ljust(9), stats(x / 32768.0), flush=True); await pg.close()
        await b.close()
asyncio.run(main())
