"""Indoors, is what you see solid? A robot skates at random through a room; every time its chest or legs go through a drawn face, that is noted by place.
  python3 tools/inside.py [room,room…] [starts]        rooms: minster opera hall biodome river ink shapes stilllife klimt schiele hokusai kandinsky cubist rembrandt
(after python3 build.py). Cloth, leaves, ropes and water are soft on purpose (A.soft, R.soft: src/city/firm.js); so is coming out of something from inside."""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
R = pathlib.Path(__file__).resolve().parent; A = sys.argv[1:]
ROOMS = {'minster': ['minster', 0, 0, -26, 130, 38, 26], 'opera': ['opera', -45, -2, -45, 140, 40, 45], 'hall': ['museum', -20, 0, -12, 310, 12, 12], 'biodome': ['biodome', -95, -2, -75, 95, 24, 75]}
for k, c, s in [('river', 34, -1), ('ink', 34, 1), ('shapes', 98, -1), ('stilllife', 98, 1), ('klimt', 162, -1), ('schiele', 162, 1), ('hokusai', 226, -1), ('kandinsky', 226, 1), ('cubist', 290, -1), ('rembrandt', 290, 1)]:
    z = sorted([s * 13, s * 84]); ROOMS[k] = ['museum', c - 30, 0, z[0], c + 30, 30, z[1]]
want = A[0].split(',') if A else list(ROOMS); N = int(A[1]) if len(A) > 1 else 40
js = (R / 'inside.js').read_text().replace('ARG_SEED', '77').replace('ARG_TOP', '14').replace('ARG_ROOMS', json.dumps([[k] + ROOMS[k] + [N] for k in want]))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = await b.new_page(); g.on('pageerror', lambda e: print('error', str(e)[:300]))
        await g.goto('file://' + str(R.parent / 'dist/city_test.html')); await g.wait_for_function("typeof Game!=='undefined'&&Game.state==='title'", timeout=240000)
        for q in await g.evaluate(js): print(*q[:10]); [print('   ', x) for x in q[10:]]
        await b.close()
asyncio.run(main())
