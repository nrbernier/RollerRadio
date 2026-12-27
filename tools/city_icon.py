# Downtone's icon: lake, mountains, a few houses, and the metro on its viaduct
import asyncio,pathlib
from playwright.async_api import async_playwright
R=lambda x,y,w,h,c,r=0: f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'
houses=R(66,240,54,130,'#e8bd8a')+R(126,196,58,174,'#d87858')+R(190,264,50,106,'#f3dfbd')+R(322,234,54,136,'#cbd5e0')+R(382,174,56,196,'#8ab4cb')
piers=''.join(R(x,446,22,66,'#c9492a') for x in (45,181,317,453))
train='<path d="M112 426V404Q112 388 128 388H384Q400 388 400 404V426Z" fill="#f7f1e4"/>'+R(112,400,141,12,'#2f5468')+R(259,400,141,12,'#2f5468')      # (one bar, two bands of window)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#76a7d8"/><stop offset=".6" stop-color="#ecd0b8"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#s)"/><circle cx="318" cy="104" r="50" fill="#fff3d6"/>
<path d="M0 292L92 212L172 266L262 178L362 256L512 206V340H0Z" fill="#7b8aa9"/>{R(0,312,512,120,'#5b9fca')}<path d="M0 362Q130 346 256 356T512 344V512H0Z" fill="#5f8a53"/>
{houses}{piers}{train}{R(0,426,512,24,'#e4572e')}</svg>'''
pathlib.Path('icons/city.svg').write_text(svg)
async def m():
    async with async_playwright() as w:
        br=await w.chromium.launch(executable_path='/usr/bin/google-chrome')
        for n,s in (('city-512',512),('city-192',192),('city-32',32),('city-apple-touch-icon',180)):
            pg=await br.new_page(viewport={'width':s,'height':s}); await pg.set_content(f'<style>*{{margin:0}}svg{{display:block;width:{s}px;height:{s}px}}</style>'+svg); await pg.screenshot(path=f'icons/{n}.png'); await pg.close()
        await br.close()
asyncio.run(m())
