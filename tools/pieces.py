"""The written pieces (src/city/pieces.js): measures every part alone, sets LEVEL so each sits where its role puts it, then
measures the whole and looks for holes.
  python3 tools/pieces.py [id …]           measure and write LEVEL (then run build.py and music/soundtrack/build.py)
  python3 tools/pieces.py -c [id …]        only check: loudness, holes, peaks; writes /tmp/w/pc_<id>.wav"""
import sys, asyncio, re, json, wave, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; A = sys.argv[1:]; check = '-c' in A; A = [a for a in A if a != '-c']; sys.argv = ['x', '/tmp/x.json']
exec((R / 'tools/aud_mix.py').read_text().split('async def main')[0].replace('__file__', repr(str(R / 'tools/aud_mix.py'))))
page = page.replace('return [Sound,SONGS,MOVES]', 'window.PC=PIECES;return [Sound,SONGS,MOVES]').replace('Sound.init(); const E', 'PC.only=window.ONLY??null;PC.skip=window.SKIP||0;Sound.init(); const E').replace("E.who === who || E.who === who + 'N'", 'String(E.who).startsWith(who)')
WHERE = dict(klimt='business', schiele='business', hokusai='business', kandinsky='business', cubist='business', rembrandt='business', biodome='business', dome_rain='business', dome_wood='business', dome_sea='business', dome_ice='business', dome_sav='business', river='business', ink='business', shapes='business', stilllife='business', opera='business', bandstand='lake', carousel='lake', ferrisride='lake', klezmer='oldtown', flamenco='market', musette='canals', cumbia='lake', ship='docks', stacks='docks', watertower='docks', arch='canals', belltower='oldtown', lighthouse='lake', skydeck='business', site='business', glasshouse='park', cellar='market', roman='market', minster='canals', quarry='park', crystal='park', mine='park', baths='business', library='business')
SPOT = dict.fromkeys(('klezmer', 'flamenco', 'musette', 'cumbia'), 'stalls'); GOAL = dict(lead=-17, second=-22.5, bass=-23.5, chord=-25, drum=-26.5, fx=-28); TRIM = dict(skydeck=-2, stacks=-2, watertower=-1, bandstand=-1, minster=-2)
async def main():
    f = R / 'dist/_pc.html'; f.write_text(page); P = R / 'src/city/pieces.js'; s = P.read_text(); m = re.search(r'/\*LEVEL\*/(.*?)\};', s, re.S); L = json.loads('{' + (m[1] or '') + '}'); jobs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-proxy-server']); pg = await b.new_page(); await pg.goto('file://' + str(f)); await pg.evaluate("go('lake',0,0,{},[],'@',1)")
        INFO = await pg.evaluate("Object.fromEntries(Object.entries(PC.B).map(([k,b])=>[k,{L:b.L,bar:b.bar,r:b.r,parts:b.parts.map(p=>[p.i,p.role,p.when?[0,1,2].find(q=>p.when(q)):0,p.ev[0][0]/b.bar|0])}]))"); BPM = dict(business=104, lake=92, oldtown=116, market=112, canals=80, docks=126, park=108); await pg.close(); out = {}
        async def tab():      # (kept open: working out the instruments is the slow part)
            pg = await b.new_page(); pg.on('pageerror', lambda e: print('PE', str(e)[:300])); pg.on('console', lambda q: print(q.text[:200]) if q.type in ('error', 'warning') else None); await pg.goto('file://' + str(f)); return pg
        async def run(pg, k, only, skip, secs):
            sp = SPOT.get(k, k)
            c, raw = await pg.evaluate('([o,s,a])=>{window.ONLY=o;window.SKIP=s;return go(...a)}', [only, skip, [WHERE[k], 0, 0, {sp: 1}, None, '@' + k, secs]]); return raw
        for k in A or list(INFO):
            q = INFO[k]; loop = q['L'] / q['r'] * 15 / BPM[WHERE[k]]; bars = q['L'] / q['bar']
            if not check: jobs += [(k, i, pt, loop, bars) for i, pt in enumerate(q['parts'])]
            else: jobs.append((k, None, None, loop, bars))
        async def work():
            pg = await tab()
            while jobs:
                k, i, pt, loop, bars = jobs.pop(0)
                if pt: v = lv(await run(pg, k, i, pt[2] * bars + pt[3], 15)); out[k, i] = v; 
                else:
                    raw = await run(pg, k, None, 0, min(1.6 * loop, 62) + 1); x = np.frombuffer(base64.b64decode(raw), np.float32).reshape(-1, 2); h = 15435; e = np.array([10 * np.log10((x[j:j + h] ** 2).mean() + 1e-9) for j in range(8820, len(x) - h, h)]); md = np.median(e)
                    print(f"{k:11} {lv(raw)[0]:6} dB  peak {abs(x).max():.2f}  loop {loop:4.0f} s  holes:", ' '.join(f'{(j * h + 8820) / 44100:.1f}s:{v - md:.0f}' for j, v in enumerate(e) if v < md - 7) or 'none', flush=True)
                    pathlib.Path('/tmp/w').mkdir(exist_ok=True); w = wave.open(f'/tmp/w/pc_{k}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
        await asyncio.gather(work(), work()); await b.close()
    f.unlink()
    if not check:
        for k in A or list(INFO):
            o = L.get(k, []); new = []
            for i, (n, role, *_) in enumerate(INFO[k]['parts']): v = out[k, i][0]; was = o[i] if i < len(o) else 0; new.append(round(max(-24, min(24, was + GOAL[role] + TRIM.get(k, 0) - v)), 1) if v > -90 else was); print(k, n, role, v, '->', new[-1])
            L[k] = new
        P.write_text(s[:m.start()] + '/*LEVEL*/' + ', '.join(f'{json.dumps(k)}: {json.dumps(v)}' for k, v in L.items()) + '};' + s[m.end():])
asyncio.run(main())
