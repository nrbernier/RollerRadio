# farpeek.py [step] [reach]   far copies (the plain stand-ins drawn for the distance) that show when you are near by.
# Looks round from eye height every [step] metres and lists where such a surface is the nearest thing in sight within
# [reach] metres: it should always be tucked inside the real thing. (Sloping faces are left out: pitched roofs only exist
# as far copies.)
import sys, json, asyncio, pathlib
from playwright.async_api import async_playwright
STEP = float(sys.argv[1]) if len(sys.argv) > 1 else 45; REACH = float(sys.argv[2]) if len(sys.argv) > 2 else 90
URL = "file://" + str(pathlib.Path(__file__).resolve().parent.parent / "dist") + "/city_test.html"
JS = r"""
(async()=>{ const W=Game.W, R=G.renderer, STEP=%STEP%, REACH=%REACH%; Game.noRender=1; Game.state='pause'; window.requestAnimationFrame=()=>0; const fm=W.mats.far, w=160, h=100;
const far=new THREE.ShaderMaterial({uniforms:{uR:{value:REACH}},vertexShader:'varying vec3 p; varying float d; attribute vec3 color; varying vec3 c; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; c=color; vec4 v=viewMatrix*vec4(p,1.); d=-v.z; gl_Position=projectionMatrix*v; }',fragmentShader:'uniform float uR; varying vec3 p; varying float d; varying vec3 c; void main(){ float y=abs(normalize(cross(dFdx(p),dFdy(p))).y); gl_FragColor=d<uR&&(y>.985||y<.06)?vec4(p,1.):vec4(0.); }',extensions:{derivatives:true}});
const blk={}; const black=(s)=>blk[s]||(blk[s]=new THREE.MeshBasicMaterial({color:0,opacity:0,side:s,blending:THREE.NoBlending,transparent:false}));
const zero=new THREE.ShaderMaterial({vertexShader:'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'void main(){ gl_FragColor=vec4(0.); }',side:THREE.DoubleSide});
const vis=[]; G.scene.traverse(m=>{ if(!m.isMesh){ if(m.isLine||m.isPoints||m.isSprite) m.visible=false; return; } if(m.isInstancedMesh||m.isSkinnedMesh){ m.visible=false; return; } const M=m.material; if(Array.isArray(M)){ return; } if(M===fm){ m.material=far; vis.push(m);} else if(M.transparent||M.isShaderMaterial&&!/water/.test(M.name||'')) m.visible=false; else m.material=zero; });
const rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.FloatType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}), buf=new Float32Array(w*h*4), cam=new THREE.PerspectiveCamera(65,w/h,.25,600), hit=new Map(); let shots=0;
R.autoClear=true; R.setClearColor(0,0); const old=G.scene.background; G.scene.background=null; const near=[]; let n=0;
for(let x=-640;x<650;x+=STEP) for(let z=-740;z<620;z+=STEP){ if(z>shoreZ(x)) continue; const g=W.groundAt(x,z,terrainAt(x,z)+4).y; if(g<-1e8) continue; let bad=false; for(const b of W.near(x-.3,z-.3,x+.3,z+.3,near)) if(b.y0<g+1.8&&b.y1>g+.6) bad=true; near.length=0; if(bad) continue; W.updateCells(x,z,360);
  for(let a=0;a<4;a++){ cam.position.set(x,g+1.8,z); cam.rotation.set(0,a*Math.PI/2+.3,0,'YXZ'); cam.fov=70; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R.setRenderTarget(rt); R.clear(); R.render(G.scene,cam); R.readRenderTargetPixels(rt,0,0,w,h,buf); shots++;
    for(let i=0;i<buf.length;i+=4) if(buf[i+3]>.5){ const k=[buf[i],buf[i+1],buf[i+2]].map(v=>Math.round(v/3)).join(','); let e=hit.get(k); if(!e) hit.set(k,e={n:0,x:buf[i],y:buf[i+1],z:buf[i+2],s:new Set()}); e.n++; e.s.add(x+','+z); } }
  if(++n%20===0) await new Promise(r=>setTimeout(r,0)); }
// neighbours into clumps
const seen=new Set(), out=[]; for(const k of hit.keys()){ if(seen.has(k)) continue; const st=[k]; seen.add(k); let N=0,c=0,sx=0,sy=0,sz=0,v=new Set(),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]; while(st.length){ const q=st.pop(), e=hit.get(q); N+=e.n; c++; sx+=e.x; sy+=e.y; sz+=e.z; [e.x,e.y,e.z].forEach((t,i)=>{lo[i]=Math.min(lo[i],t);hi[i]=Math.max(hi[i],t);}); e.s.forEach(t=>v.add(t)); const [a,b,d]=q.split(',').map(Number); for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let l=-1;l<2;l++){ const t=(a+i)+','+(b+j)+','+(d+l); if(hit.has(t)&&!seen.has(t)){seen.add(t);st.push(t);} } } out.push([N,c,v.size,+(sx/c).toFixed(0),+(sy/c).toFixed(1),+(sz/c).toFixed(0),'size '+hi.map((t,i)=>(t-lo[i]).toFixed(0)).join('x'),(districtAt(sx/c,sz/c)||{}).key, 'seen from '+[...v][0]]); }
return JSON.stringify({shots,out:out.sort((a,b)=>b[0]-a[0])}); })()
""".replace('%STEP%', str(STEP)).replace('%REACH%', str(REACH))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180}); pg.on('pageerror', lambda e: print('PE', e))
        await pg.goto(URL); await pg.wait_for_function("typeof Game !== 'undefined' && Game.state === 'title'", timeout=240000)
        o = json.loads(await pg.evaluate(JS)); await b.close()
        print(o['shots'], 'views,', len(o['out']), 'clumps (pixels, cells, viewpoints, x, y, z, size, district)')
        for r in o['out'][:80]: print('  ', *r)
asyncio.run(main())
