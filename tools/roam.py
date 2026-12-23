# roam.py [step=26] [secs=6] [seed=1] [x0 z0 x1 z1]   sends a robot skater off from every corner of the map, without drawing, many times faster than real time.
# Prints, gathered by place: trap (nothing it tries gets it 3 m away), stuck (stands still pushing, but can get out), cam (the camera
# inside something solid or under the ground), below (under the ground where nothing should be), embed (its body inside a box).
import sys, json, asyncio, collections, pathlib
from playwright.async_api import async_playwright
URL = "file://" + str(pathlib.Path(__file__).resolve().parent.parent / "dist") + "/city_test.html"
JS = r"""([STEP,SECS,SEED,REG])=>{
Game.noRender=1; document.getElementById('title').dispatchEvent(new PointerEvent('pointerdown')); window.requestAnimationFrame=()=>0;
const W=Game.W,p=Game.player,I=Input,cam=Game.cam,q=[],out=[]; let s=SEED*7919+1; const rr=()=>(s=(s*16807)%2147483647)/2147483647;
const G2=makeGrid(16); for(const b of W.boxes) if(!b.dyn) G2.add(b,b.x0,b.z0,b.x1,b.z1);
const inBox=(x,y,z,m,f)=>{ for(const b of G2.query(x-.1,z-.1,x+.1,z+.1,q)) if(x>b.x0+m&&x<b.x1-m&&y>b.y0+m&&y<b.y1-m&&z>b.z0+m&&z<b.z1-m&&(!f||f(b))) return b; return null; };
const water=(P)=>W.waters.some(w=>P.x>w.x0&&P.x<w.x1&&P.z>w.z0&&P.z<w.z1&&P.y<w.y-.3&&(!w.lake||P.z>shoreZ(P.x))&&(!w.canal||inCanal(P.x,P.z))&&(!w.pond||Math.hypot(P.x-W.pond.x,P.z-W.pond.z)<W.pond.r*.72));
const covered=(x,z)=>(W.indoor||[]).some(r=>x>r[0]-3&&x<r[2]+3&&z>r[1]-3&&z<r[3]+3)||inHole(x,z)||(W.metro&&W.metro.pts.some((m,i)=>i%2===0&&Math.hypot(m.x-x,m.z-z)<22));
let now=performance.now(),n=0,steps=0; const dt=1/30; const tick=(yaw)=>{ now+=33; I.move.x=0; I.move.y=1; I.kbActive=false; I.stick.id=null; p.update(dt,yaw,now); steps++; };
const put=(x,y,z,yaw)=>{ p.pos.set(x,y,z); p.vel.set(0,0,0); p.yaw=yaw; p.mode='ground'; p.grindCD=0; I.jumpQ.length=I.trickQ.length=0; };
const R0=REG||[-640,-740,640,600]; for(let X=R0[0];X<=R0[2];X+=STEP) for(let Z=R0[1];Z<=R0[3];Z+=STEP){ const x=X+(rr()-.5)*STEP,z=Z+(rr()-.5)*STEP,g=W.groundAt(x,z,terrainAt(x,z)+2.2); if(g.y<-1e8||(z>shoreZ(x)-3&&g.y<.4)||inCanal(x,z)||inBox(x,g.y+.9,z,-.3)) continue;
  n++; let yaw=rr()*6.283,turn=0,tT=0,tJ=1+rr()*2,hist=[]; put(x,g.y,z,yaw); cam.snap(p); cam.yaw=yaw;
  for(let t=0;t<SECS;t+=dt){ if(t>tT){ turn=rr()<.5?0:(rr()-.5)*3; tT=t+.5+rr()*1.4; } if(t>tJ){ I.jumpQ.push(now+16); I.jumpHeld=rr()<.5; tJ=t+1+rr()*2.5; } yaw+=turn*dt; tick(yaw); cam.yaw=yaw; cam.update(dt,p); const P=p.pos; if(water(P)||P.y<-20||Game.swim>0){ Game.swim=0; break; } if(Game.down>0) Game.down=0;
    if(!isFinite(P.x+P.y+P.z)){ out.push(['nan',x,z,0]); break; }
    const c=G.camera.position; if(steps%4===0&&t>.6){ const b=inBox(c.x,c.y,c.z,.06,b=>b.tag!=='edge'&&b.tag!=='pad'); if(b) out.push(['cam '+(b.tag||'box'),c.x,c.z,c.y]); else if(c.y<terrainAt(c.x,c.z)+.1&&!covered(c.x,c.z)&&!inCanal(c.x,c.z)) out.push(['cam ground',c.x,c.z,c.y]); const e=inBox(P.x,P.y+.9,P.z,.18,b=>b.tag!=='canopy'); if(e) out.push(['embed '+(e.tag||'box'),P.x,P.z,P.y]); if(P.y<terrainAt(P.x,P.z)-3&&!covered(P.x,P.z)&&!inCanal(P.x,P.z)) out.push(['below',P.x,P.z,P.y]); }
    hist.push([P.x,P.z]); if(hist.length>60){ const h=hist.shift(); if(Math.hypot(P.x-h[0],P.z-h[1])<.6&&p.mode!=='grind'){ // does anything get it out?
        const a=[P.x,P.y,P.z]; let free=0; for(let k=0;k<16&&!free;k++){ put(a[0],a[1],a[2],k%8*.7854); for(let u=0;u<2;u+=dt){ if(k>=8&&(u===0||Math.abs(u-1)<.02)){ I.jumpQ.push(now+16); I.jumpHeld=true; } tick(k%8*.7854); if(Math.hypot(P.x-a[0],P.z-a[2])>3){ free=k<8?1:2; break; } } }
        out.push([free?(free===1?'stuck':'stuck, jump to get out'):'TRAP',a[0],a[2],a[1]]); hist=[]; put(a[0],a[1],a[2],yaw+=2.2); } } } }
return JSON.stringify({n,steps,out:out.map(o=>[o[0],+o[1].toFixed(1),+o[2].toFixed(1),+o[3].toFixed(1)])}); }"""
async def main():
    a = [float(v) for v in sys.argv[1:8]]; step, secs, seed = (a[:3] + [26, 6, 1][len(a[:3]):]); reg = a[3:7] if len(a) == 7 else None
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180}); pg.on('pageerror', lambda e: print('ERR', str(e)[:300])); pg.set_default_timeout(0)
        await pg.goto(URL); await pg.wait_for_function("typeof Game!=='undefined'&&Game.state==='title'", timeout=240000)
        d = json.loads(await pg.evaluate(JS, [step, secs, seed, reg])); await b.close()
    print('starts', d['n'], 'steps', d['steps'], dict(collections.Counter(o[0] for o in d['out'])))
    C = {}
    for k, x, z, y in d['out']: C.setdefault((k, round(x / 6), round(z / 6)), []).append((x, z, y))
    order = lambda k: 0 if 'TRAP' in k else 1 if 'nan' in k or 'below' in k else 2 if 'embed' in k else 3 if 'stuck' in k else 4
    for (k, _, _), L in sorted(C.items(), key=lambda t: (order(t[0][0]), -len(t[1])))[:90]: print(f'{k:28s} x{len(L):<4d} {L[0]}')
asyncio.run(main())
