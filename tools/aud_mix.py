"""The balance: every instrument of every place alone, then every spot against the band. No game needed.
  python3 tools/aud_mix.py out.json [place …]          loudness (K-weighted, over the time it plays) of each instrument
  python3 tools/aud_mix.py out.json +place …            a grind there, and the band around it
  python3 tools/aud_mix.py out.json @spot@place …       a spot, and the band around it with you standing in it
Prints a table; out.json is read by whoever sets src/city/mix.js."""
import sys, asyncio, base64, json, pathlib, numpy as np
from playwright.async_api import async_playwright
from scipy.signal import lfilter
R = pathlib.Path(__file__).resolve().parent.parent; rd = lambda f: (R / 'src/city' / f).read_text()
K = lambda x: lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x))
SECS = 32; LEN = {'docks': 32, 'obs': 32}; ALL = ['obs', 'park', 'business', 'oldtown', 'market', 'canals', 'docks', 'lake', 'lido', 'isle']
eng = (R / 'music/soundtrack/engine.js').read_text(); extra = eng[eng.index('// what the weather and the evening add'):]
page = '<!doctype html><meta charset=utf-8><script>' + eng.split('\n')[1] + '\n' + rd('instruments.js') + '\nwindow.BANK=BANK;window.U=U;</script><script type="text/plain" id=c>' + '\n'.join(rd(f) for f in ('mix.js', 'stage.js', 'songs.js', 'pieces.js', 'music.js', 'moves.js')) + extra + '</script>' + r'''<script>
window.go = async (key, night, bar0, spots, mask, who, secs) => { while (!BANK.step(1000)); let OFF; const AC = function () { return OFF = new OfflineAudioContext(2, 44100 * secs, 44100); };
  const [Sound, SONGS, MOVES] = new Function('AudioContext', document.getElementById('c').textContent.replace(/window\.AudioContext/g, 'AudioContext') + ';return [Sound,SONGS,MOVES]')(AC);
  Sound.init(); const E = Sound._E, CN = {}; E.offline = true; for (const f of Object.keys(E.I)) { const g = E.I[f]; if (typeof g !== 'function' || f === 'init') continue; E.I[f] = (...a) => { if ((E.who === who || E.who === who + 'N')) CN[f] = (CN[f] || 0) + 1; if ((E.who === who || E.who === who + 'N') && (!mask || mask.includes(f))) return g(...a); }; }
  const grind = who[0] === '>'; if (grind) { MOVES.install(E); E.moves = MOVES; MOVES.useLeads(true); }
  const st = { night, grinding: grind, grindH: 1, speed: grind ? 8 : 5, listen: 0, spots, seas: [0, 0, 0] }; Sound.update(.1, st); Sound.jump(key); const rc = Sound.REC[key]; rc.isNight = night > .5; rc.e = .75; rc.moodI = 0; for (const k in Sound.REC) SONGS.TH.heard[k] = true; Sound.start(); clearInterval(E.clk.timer); E.clk.timer = 1; E.clk.tick = bar0 * 12 * rc.beats; E.clk.next = .05;
  if (grind) { Sound.R.grinding = true; Sound.setVolume(null, 0); MOVES.grindStart({ voice: 'rail', seed: 1, h: 1 }); }
  while (E.clk.next < secs) { Sound.setPlace({ [key]: 1 }, .02); E.tick(E.clk.tick, E.clk.next, E.tickDur()); E.clk.tick++; E.clk.next += E.tickDur(); }
  const b = await OFF.startRendering(), L = b.getChannelData(0), r = b.getChannelData(1), o = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[2 * i] = L[i]; o[2 * i + 1] = r[i]; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return [CN, btoa(s)]; };
</script>'''
def lv(raw):
    x = np.frombuffer(base64.b64decode(raw), np.float32).reshape(-1, 2)[13230:]; y = np.stack([K(x[:, c]) for c in (0, 1)], 1); w = 17640; m = len(y) // w
    q = -0.7 + 10 * np.log10((y[:m * w] ** 2).reshape(m, w, 2).mean(1).sum(1) + 1e-12); a = q[q > max(-58, q.max() - 12)]; return [round(float(10 * np.log10((10 ** (a / 10)).mean())), 1), round(100 * len(a) / m)] if len(a) else [-99, 0]
async def main():
    f = R / 'dist/_mix.html'; f.write_text(page); out = {}; jobs = []
    for a in sys.argv[2:] or ALL:
        if a[0] == '@': _, sp, pl = a.split('@'); jobs.append((pl, 'A', sp))
        elif a[0] == '+': jobs.append((a[1:], 'A', '+'))
        else: jobs += [(a, s, None) for s in 'ABN']
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-proxy-server'])
        async def work():
            while jobs:
                k, sec, sp = jobs.pop(0); pg = await b.new_page(); pg.on('pageerror', lambda e: print('PE', str(e)[:300])); await pg.goto('file://' + str(f)); n = 1 if sec == 'N' else 0; bar = LEN.get(k, 16) if sec == 'B' else 0; spots = {sp: 0.9} if sp and sp != '+' else {}; secs = 20 if sp else SECS
                go = lambda mask, who: pg.evaluate('a=>go(...a)', [k, n, bar, spots, mask, who, secs]); r = {}
                if sp == '+': cen, raw = await go(None, '>' + k); r['GRIND'] = lv(raw); r.update({i: lv((await go([i], '>' + k))[1]) for i in cen}); r['BAND'] = lv((await go(None, k))[1])
                elif sp: cen, raw = await go(None, '@' + sp); r['SPOT'] = lv(raw); r['BAND'] = lv((await go(None, k))[1])
                else:
                    cen, raw = await go(None, k); r['ALL'] = lv(raw)
                    for i in cen: r[i] = lv((await go([i], k))[1])
                out[f'{k} {sec}' + (f' @{sp}' if sp else '')] = r; await pg.close(); print(k, sec, sp or '', ' '.join(f'{g}:{v[0]:.0f}/{v[1]}' for g, v in sorted(r.items(), key=lambda e: -e[1][0])), flush=True); json.dump(out, open(sys.argv[1], 'w'))
        await asyncio.gather(work(), work()); await b.close()
asyncio.run(main())
