#!/usr/bin/env python3
"""Every line in the city against everything solid: python3 tools/rails.py        (build first: python3 build.py)
The biodome's long lines against decks, trees, ground and each other: python3 tools/rails.py biodome [n: also look for better points, n tries]"""
import asyncio, os, sys
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); dome = 'biodome' in sys.argv; n = next((a for a in sys.argv[2:] if a.isdigit()), '0')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        g = await b.new_page(); g.on('pageerror', lambda e: print('error', str(e)[:300])); await g.goto('file://' + ROOT + '/dist/city_test.html')
        await g.wait_for_function("typeof Game!=='undefined'&&Game.state==='title'", timeout=240000)
        src = open(os.path.join(ROOT, 'tools', 'biorails.js' if dome else 'rails.js')).read().split('\n', 1)[1]
        print((await g.evaluate('()=>(' + src.rstrip().rstrip(';') + ')(' + (n if dome else '') + ')')).replace('","', '"\n"').replace('},"', '},\n"')); await b.close()
asyncio.run(main())
