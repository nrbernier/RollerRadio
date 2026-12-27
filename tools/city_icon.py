# Downtone's icon: lake, mountains, a few houses, and the metro on its viaduct
import asyncio,pathlib
from playwright.async_api import async_playwright
R=lambda x,y,w,h,c,r=0: f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'
houses=R(66,262,54,130,'#e8bd8a')+R(126,218,58,174,'#d87858')+R(190,286,50,106,'#f3dfbd')+R(322,256,54,136,'#cbd5e0')+R(382,196,56,196,'#8ab4cb')
piers=''.join(R(x,392,22,120,'#c9492a') for x in (45,181,317,453))
train=R(120,322,272,48,'#f7f1e4',14)+R(120,350,272,10,'#e4572e')+R(120,360,272,10,'#2f5468')+''.join(R(x,333,32,17,'#2f5468',4) for x in (136,175,214,266,305,344))+R(254,322,4,48,'#d8cdb8')
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#76a7d8"/><stop offset=".6" stop-color="#ecd0b8"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#s)"/><circle cx="318" cy="118" r="54" fill="#fff3d6"/>
<path d="M0 292L92 212L172 266L262 178L362 256L512 206V340H0Z" fill="#7b8aa9"/>{R(0,312,512,120,'#5b9fca')}<path d="M0 372Q130 344 256 366T512 350V512H0Z" fill="#5f8a53"/>
{houses}{piers}{train}{R(0,370,512,26,'#e4572e')}</svg>'''
pathlib.Path('icons/city.svg').write_text(svg)
async def m():
    async with async_playwright() as w:
        br=await w.chromium.launch(executable_path='/usr/bin/google-chrome')
        for n,s in (('city-512',512),('city-192',192),('city-32',32),('city-apple-touch-icon',180)):
            pg=await br.new_page(viewport={'width':s,'height':s}); await pg.set_content(f'<style>*{{margin:0}}svg{{display:block;width:{s}px;height:{s}px}}</style>'+svg); await pg.screenshot(path=f'icons/{n}.png'); await pg.close()
        await br.close()
asyncio.run(m())
