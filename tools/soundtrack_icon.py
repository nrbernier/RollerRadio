# the page's icon: the game's own scene at dusk, its sun a record, its houses the bars of an equalizer
import asyncio,pathlib
from playwright.async_api import async_playwright
# (the same places and sizes as in city_icon.py)
R=lambda x,y,w,h,c,r=0: f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'
bars=''.join(R(x,370-k*22-17,w,17,c,3) for x,w,n,c in ((66,54,6,'#f2c078'),(126,58,8,'#e2714f'),(190,50,5,'#f4e2c0'),(322,54,6,'#c9d6e2'),(382,56,9,'#7fc0c8')) for k in range(n))
X,Y=318,104
disc=f'<circle cx="{X}" cy="{Y}" r="72" fill="#14323d"/>'+''.join(f'<circle cx="{X}" cy="{Y}" r="{r}" fill="none" stroke="#2f5663" stroke-width="3"/>' for r in (42,52,62))+f'<circle cx="{X}" cy="{Y}" r="29" fill="#fff0c9"/><circle cx="{X}" cy="{Y}" r="6" fill="#14323d"/>'
# where the metro runs in the other one: a sound wave, from edge to edge
H=(20,34,56,38,72,48,30,60,92,64,36,54,76,42,24)
wave=''.join(R(round(256+(i-7)*34-9),round(438-h/2),18,h,'#e4572e',9) for i,h in enumerate(H))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c5a6c"/><stop offset=".35" stop-color="#5f8f94"/><stop offset=".6" stop-color="#f0b98a"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#s)"/>{disc}
<path d="M0 292L92 212L172 266L262 178L362 256L512 206V340H0Z" fill="#4d6f8c"/>{R(0,312,512,120,'#2f7288')}<path d="M0 362Q130 346 256 356T512 344V512H0Z" fill="#17474d"/>
{bars}{wave}</svg>'''
p=pathlib.Path('icons'); (p/'soundtrack.svg').write_text(svg)
async def m():
    async with async_playwright() as w:
        br=await w.chromium.launch(executable_path='/usr/bin/google-chrome')
        for n,s in (('soundtrack-512',512),('soundtrack-192',192),('soundtrack-32',32),('soundtrack-apple-touch-icon',180)):
            pg=await br.new_page(viewport={'width':s,'height':s}); await pg.set_content(f'<style>*{{margin:0}}svg{{display:block;width:{s}px;height:{s}px}}</style>'+svg); await pg.screenshot(path=f'icons/{n}.png'); await pg.close()
        await br.close()
asyncio.run(m())
