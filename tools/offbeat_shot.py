"""Screenshots and checks for Offbeat (dist/test.html), headless Chrome.
usage: offbeat_shot.py steps.json [W H]      steps: {"eval": js} {"wait": ms} {"shot": "file.png"} {"cam": [[x,y,z],[lx,ly,lz]], "name": "file.jpg"}
The draw loop is stopped: only the frames asked for are drawn (software GL is slow). SHOT_OUT sets the output folder,
OFFBEAT_FONTS a folder with the three font files (woff2) when Google Fonts can't be reached."""
import sys, json, time, base64, asyncio, os, pathlib
from playwright.async_api import async_playwright
URL = "file://" + str(pathlib.Path(__file__).resolve().parent.parent / "dist/test.html")
OUT = pathlib.Path(os.environ.get('SHOT_OUT', '.')); OUT.mkdir(parents=True, exist_ok=True)
FD = os.environ.get('OFFBEAT_FONTS')
SETUP = r"""
window.__raf = window.requestAnimationFrame; window.__loopOff = true;
window.requestAnimationFrame = (f) => window.__loopOff ? (window.__pending = f, 0) : window.__raf(f);
"""
HELP = r"""
// step the game by hand: n frames of dt seconds, drawing only the last one
window.step = (n = 1, dt = 1 / 30, draw = true) => { const R = G.renderer.render.bind(G.renderer), own = Object.prototype.hasOwnProperty.call(G.renderer, 'render'), keep = G.renderer.render;
  for (let i = 0; i < n; i++) { if (i < n - 1 || !draw) G.renderer.render = () => {}; else G.renderer.render = keep; Game.last = Game.last || 0; const now = Game.last + dt * 1000; const f = window.__pending; window.__pending = null; (f || loop)(now); }
  G.renderer.render = keep; };
window.view = (c, l, fov) => { G.camera.position.set(...c); G.camera.up.set(0, 1, 0); G.camera.lookAt(...l); if (fov) { G.camera.fov = fov; G.camera.updateProjectionMatrix(); }
  (typeof Look !== 'undefined' ? (Look.use(Game.W), Look.render()) : G.renderer.render(G.scene, G.camera)); return G.renderer.domElement.toDataURL('image/jpeg', 0.92); };
0;
"""
async def main():
    steps = json.loads(pathlib.Path(sys.argv[1]).read_text()) if sys.argv[1].endswith('.json') else [{'eval': sys.argv[1]}]
    w, h = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1280, 720)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run'])
        ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=bool(os.environ.get('TOUCH')))
        pg = await ctx.new_page(); logs = []
        pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text}')); pg.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
        async def fonts(route):
            u = route.request.url
            if 'googleapis' in u and FD:
                css = ''
                for fam, f, wt in (('Dela Gothic One', 'dela.woff2', 400), ('DotGothic16', 'dot.woff2', 400), ('M PLUS Rounded 1c', 'round500.woff2', 500), ('M PLUS Rounded 1c', 'round800.woff2', 800)):
                    d = base64.b64encode((pathlib.Path(FD) / f).read_bytes()).decode()
                    css += f'@font-face{{font-family:"{fam}";font-weight:{wt};src:url(data:font/woff2;base64,{d}) format("woff2")}}\n'
                await route.fulfill(body=css, content_type='text/css')
            else: await route.abort()
        await pg.route('**/*googleapis*/**', fonts); await pg.route('**/*gstatic*/**', lambda r: r.abort())
        await pg.add_init_script(SETUP)
        t0 = time.time(); await pg.goto(URL)
        await pg.wait_for_function("typeof Game !== 'undefined' && Game.state === 'title'", timeout=240000, polling=300)
        await pg.evaluate(HELP); logs.append(f'loaded in {time.time() - t0:.1f}s')
        for st in steps:
            try:
                if 'eval' in st:
                    r = await pg.evaluate(st['eval'])
                    if r is not None: logs.append('-> ' + (r if isinstance(r, str) else json.dumps(r))[:int(st.get('max', 3000))])
                if 'cam' in st:
                    c, l = st['cam'][:2]; url = await pg.evaluate(f'view({json.dumps(c)},{json.dumps(l)},{json.dumps(st.get("fov"))})')
                    (OUT / st['name']).write_bytes(base64.b64decode(url.split(',')[1]))
                if 'wait' in st: await pg.wait_for_timeout(st['wait'])
                if 'shot' in st: await pg.screenshot(path=str(OUT / st['shot']), type='jpeg' if st['shot'].endswith('jpg') else 'png')
            except Exception as e: logs.append(f'STEP ERROR {json.dumps(st)[:160]}: {str(e)[:700]}')
        seen = {}
        for l in logs: seen[l] = seen.get(l, 0) + 1
        for l, n in seen.items(): print(l + (f'  (x{n})' if n > 1 else ''))
        await b.close()
asyncio.run(main())
