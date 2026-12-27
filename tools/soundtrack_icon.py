# the page's icon: the game's own scene at dusk, its sun a record, its houses the bars of an equalizer
import asyncio,pathlib
from playwright.async_api import async_playwright
bars=[(74,5,'#f2c078'),(134,8,'#e2714f'),(194,6,'#f4e2c0'),(254,9,'#ffd15c'),(314,5,'#c9d6e2'),(374,7,'#7fc0c8')]
b=''
for x,n,c in bars:
    for k in range(n): b+=f'<rect x="{x}" y="{430-k*27}" width="48" height="19" rx="4" fill="{c}"/>'
rings=''.join(f'<circle cx="318" cy="168" r="{r}" fill="none" stroke="#2f5663" stroke-width="3"/>' for r in (62,76,90))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c5a6c"/><stop offset=".45" stop-color="#5f8f94"/><stop offset=".68" stop-color="#f0b98a"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#s)"/><circle cx="318" cy="168" r="106" fill="#14323d"/>{rings}<path d="M318 168L262 78A106 106 0 0 1 292 65ZM318 168L374 258A106 106 0 0 1 344 271Z" fill="#fff" opacity=".13"/><circle cx="318" cy="168" r="42" fill="#fff0c9"/><circle cx="318" cy="168" r="8" fill="#14323d"/>
<path d="M0 306L92 236L172 288L262 214L362 284L512 232V512H0Z" fill="#4d6f8c"/><path d="M0 372Q130 336 256 356T512 344V512H0Z" fill="#0f3a48"/>{b}</svg>'''
p=pathlib.Path('icons'); (p/'soundtrack.svg').write_text(svg)
async def m():
    async with async_playwright() as w:
        br=await w.chromium.launch(executable_path='/usr/bin/google-chrome')
        for n,s in (('soundtrack-512',512),('soundtrack-192',192),('soundtrack-32',32),('soundtrack-apple-touch-icon',180)):
            pg=await br.new_page(viewport={'width':s,'height':s}); await pg.set_content(f'<style>*{{margin:0}}svg{{display:block;width:{s}px;height:{s}px}}</style>'+svg); await pg.screenshot(path=f'icons/{n}.png'); await pg.close()
        await br.close()
asyncio.run(m())
