# floating.py [min_voxels]   what hangs in the air, joined to nothing? The city is cut into 0.4 m cubes, tile by tile; whatever
# isn't connected to the ground (or to something that is) is listed. Things that move, trees and clouds are left out.
import sys, json, asyncio, pathlib
from playwright.async_api import async_playwright
MINV = int(sys.argv[1]) if len(sys.argv) > 1 else 3
URL = "file://" + str(pathlib.Path(__file__).resolve().parent.parent / "dist") + "/city_test.html"
JS = r"""
(async()=>{ Game.noRender=1; window.requestAnimationFrame=()=>0; const W=Game.W, S=.4, T=128, M=8, N=Math.round((T+2*M)/S), H=360, G2=new Uint8Array(N*N*H), own=new Uint16Array(N*N*H), out=[]; const ms=[]; const names=[''], nid=new Map();
const nameOf=(m)=>{ for(const k in W.mats) if(W.mats[k]===m.material) return k; return m.material.type; };
W.group.updateMatrixWorld(true); const cells=new Set(); for(const g of W.cells.values()) g.traverse(o=>cells.add(o));
G.scene.traverse(m=>{ if(!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||!m.geometry.attributes.position) return; const n=nameOf(m); if(!(cells.has(m)||n==='far')||/ground|walk|road|gravel|cobble|tiles|paint|pool|glow|water/.test(n)&&!cells.has(m)) return; if(!m.geometry.boundingBox) m.geometry.computeBoundingBox(); if(!nid.has(n)){nid.set(n,names.length);names.push(n);} ms.push([m,nid.get(n),m.geometry.boundingBox]); });
const ty=new Float32Array(N*N);
for(let X=-660;X<660;X+=T) for(let Z=-760;Z<620;Z+=T){ G2.fill(0); own.fill(0); const x0=X-M,z0=Z-M; let lo=1e9; for(let i=0;i<N;i++)for(let j=0;j<N;j++){ const h=terrainAt(x0+(i+.5)*S,z0+(j+.5)*S); ty[i*N+j]=h; if(h<lo) lo=h; } const y0=Math.floor(lo)-2;
 const put=(x,y,z,id)=>{ const i=Math.floor((x-x0)/S),j=Math.floor((z-z0)/S),k=Math.floor((y-y0)/S); if(i<0||j<0||k<0||i>=N||j>=N||k>=H) return; const q=(i*N+j)*H+k; if(!G2[q]){ G2[q]=1; own[q]=id; } };
 for(const [m,id,b] of ms){ if(b.max.x<x0||b.min.x>x0+T+2*M||b.max.z<z0||b.min.z>z0+T+2*M) continue; const P=m.geometry.attributes.position,I=m.geometry.index,c=I?I.count:P.count,p=P.array;
  for(let t=0;t<c;t+=3){ const a=(I?I.getX(t):t)*3,b2=(I?I.getX(t+1):t+1)*3,d=(I?I.getX(t+2):t+2)*3; const ax=p[a],ay=p[a+1],az=p[a+2],bx=p[b2],by=p[b2+1],bz=p[b2+2],cx=p[d],cy=p[d+1],cz=p[d+2]; if(Math.max(ax,bx,cx)<x0||Math.min(ax,bx,cx)>x0+T+2*M||Math.max(az,bz,cz)<z0||Math.min(az,bz,cz)>z0+T+2*M) continue;
   const L=Math.max(Math.hypot(bx-ax,by-ay,bz-az),Math.hypot(cx-ax,cy-ay,cz-az),Math.hypot(cx-bx,cy-by,cz-bz)); const n=Math.max(1,Math.min(900,Math.ceil(L/.3))); for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){ const f=u/n,g=v/n; put(ax+(bx-ax)*f+(cx-ax)*g,ay+(by-ay)*f+(cy-ay)*g,az+(bz-az)*f+(cz-az)*g,id); } } }
 // from the ground up
 const st=new Int32Array(4e6); let sp=0; for(let i=0;i<N;i++)for(let j=0;j<N;j++){ const e=i<2||j<2||i>N-3||j>N-3, top=e?H:Math.min(H,Math.floor((Math.max(ty[i*N+j],0)-y0)/S)+2); for(let k=0;k<top;k++){ const q=(i*N+j)*H+k; if(G2[q]===1){ G2[q]=2; if(sp<4e6) st[sp++]=q; } } }
 const flood=(v,col)=>{ while(sp){ const q=st[--sp],k=q%H,ij=(q-k)/H,j=ij%N,i=(ij-j)/N; if(col) col.push(q); for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){ const I=i+a,J=j+b,K=k+c; if(I<0||J<0||K<0||I>=N||J>=N||K>=H) continue; const r=(I*N+J)*H+K; if(G2[r]===1){ G2[r]=v; if(sp<4e6) st[sp++]=r; } } } }; flood(2);
 for(let q=0;q<G2.length;q++) if(G2[q]===1){ G2[q]=3; st[sp++]=q; const C=[]; flood(3,C); if(C.length<%MINV%) continue; const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],cn={}; for(const r of C){ const k=r%H,ij=(r-k)/H,j=ij%N,i=(ij-j)/N,p=[x0+(i+.5)*S,y0+(k+.5)*S,z0+(j+.5)*S]; for(let e=0;e<3;e++){mn[e]=Math.min(mn[e],p[e]);mx[e]=Math.max(mx[e],p[e]);} cn[names[own[r]]]=(cn[names[own[r]]]||0)+1; } const cx=(mn[0]+mx[0])/2,cz=(mn[2]+mx[2])/2; if(cx<X||cx>=X+T||cz<Z||cz>=Z+T) continue; out.push([C.length,+cx.toFixed(0),+((mn[1]+mx[1])/2).toFixed(1),+cz.toFixed(0),'above '+(mn[1]-terrainAt(cx,cz)).toFixed(1),'size '+mx.map((v,e)=>(v-mn[e]+S).toFixed(1)).join('x'),(districtAt(cx,cz)||{}).key,JSON.stringify(cn)]); }
 await new Promise(r=>setTimeout(r,0)); }
return JSON.stringify(out.sort((a,b)=>b[0]-a[0])); })()
""".replace('%MINV%', str(MINV))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180}); pg.on('pageerror', lambda e: print('PE', e))
        await pg.add_init_script('window.KEEPGEO=1'); await pg.goto(URL); await pg.wait_for_function("typeof Game !== 'undefined' && Game.state === 'title'", timeout=240000)
        o = json.loads(await pg.evaluate(JS)); await b.close(); print(len(o), 'floating (cubes, x, y, z, height above ground, size, district, what)')
        for r in o[:400]: print('  ', *r)
asyncio.run(main())
