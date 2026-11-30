"""Ride tests: put the player somewhere, skate (steering itself) towards a target, report how far it got.
usage: python3 ride.py rides.json      rides: [{"name", "from": [x, z, y?], "to": [x, z], "via": [[x, z], ...]?, "secs": 12, "jump": [t, ...]?}]
Prints for each ride: reached or not, closest distance, height climbed, knocks (bonks/falls) and where it stalled."""
import sys, json, asyncio
from playwright.async_api import async_playwright
URL = "file://" + str(__import__("pathlib").Path(__file__).resolve().parent.parent / "dist") + "/city_test.html"
SETUP = r"""
document.getElementById('title').dispatchEvent(new PointerEvent('pointerdown'));
G.renderer.render = () => {};
window.RL = []; for (const k of ['fell','hazard','bonk']) { const f = hooks[k]; hooks[k] = (...a) => { RL.push([k, +Game.player.pos.x.toFixed(1), +Game.player.pos.z.toFixed(1), +Game.player.pos.y.toFixed(1)]); return f(...a); }; }
window.ride = (R) => new Promise(res => {
  const W = Game.W, p = Game.player, K = Input.keys, [x, z, y] = R.from;
  const gy = y != null ? y : W.groundAt(x, z, terrainAt(x, z) + 3).y;
  const pts = [...(R.via || []), R.to]; let wi = 0;
  p.pos.set(x, gy + 0.05, z); p.vel.set(0, 0, 0); p.mode = 'ground'; p.yaw = Math.atan2(pts[0][0] - x, pts[0][1] - z); Game.cam.snap(p); W.updateCells(x, z, 360);
  RL.length = 0; const t0 = performance.now(); let best = 1e9, y0 = p.pos.y, ymax = y0, trace = [], jumps = [...(R.jump || [])];
  K.KeyW = true; Input.kbActive = true;
  const iv = setInterval(() => {
    const t = (performance.now() - t0) / 1000, P = p.pos, tg = pts[wi];
    const d = Math.hypot(tg[0] - P.x, tg[1] - P.z);
    if (wi < pts.length - 1 && d < 3) wi++;
    if (wi === pts.length - 1) best = Math.min(best, d);
    ymax = Math.max(ymax, P.y);
    { const sp = Math.hypot(p.vel.x, p.vel.z), head = sp > 0.3 ? Math.atan2(p.vel.x, p.vel.z) : p.yaw; let err = Math.atan2(tg[0] - P.x, tg[1] - P.z) - head; err = Math.atan2(Math.sin(err), Math.cos(err));
      K.KeyA = err > 0.04; K.KeyD = err < -0.04; if (sp < 0.3) p.yaw = Math.atan2(tg[0] - P.x, tg[1] - P.z); }
    if (jumps.length && t > jumps[0]) { jumps.shift(); Input.jumpQ.push(performance.now()); Input.jumpHeld = true; setTimeout(() => Input.jumpHeld = false, 250); }
    if (trace.length === 0 || t - trace[trace.length - 1][0] > (R.dt || 0.5)) trace.push([+t.toFixed(1), +P.x.toFixed(1), +P.z.toFixed(1), +P.y.toFixed(2), p.mode[0], +Math.hypot(p.vel.x, p.vel.z).toFixed(1)]);
    if ((wi === pts.length - 1 && d < (R.tol || 2.5)) || t > (R.secs || 12)) { clearInterval(iv); K.KeyW = K.KeyA = K.KeyD = false;
      res(JSON.stringify({ name: R.name, reached: wi === pts.length - 1 && d < (R.tol || 2.5), t: +t.toFixed(1), best: +best.toFixed(1), climb: +(ymax - y0).toFixed(1), end: [+P.x.toFixed(1), +P.z.toFixed(1), +P.y.toFixed(1)], knocks: RL.slice(0, 6), trace: R.trace ? trace : undefined })); }
  }, 30); });
'ok'
"""
async def main():
    rides = json.load(open(sys.argv[1]))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL)
        await pg.wait_for_function("typeof Game !== 'undefined' && (Game.state === 'title' || Game.state === 'play')", timeout=240000, polling=1000)
        await pg.evaluate(SETUP); await pg.wait_for_timeout(800)
        for R in rides:
            if isinstance(R, str): R = await pg.evaluate(R)      # (a JS expression that returns rides)
            for r in (R if isinstance(R, list) else [R]): print(await pg.evaluate('ride(' + json.dumps(r) + ')'), flush=True)
        for e in errs[:5]: print('ERR', e)
        await b.close()
asyncio.run(main())
