# ground.py [min_area] [out.json]   does what you stand on match what is drawn?
#   "nothing drawn": the physics holds you up where no upward face is drawn near by (a missing or inside-out surface, an
#   invisible step); "sink": an upward face is drawn, wide enough to walk on, and you go through it.
import sys, json, asyncio, pathlib
from playwright.async_api import async_playwright
AREA = float(sys.argv[1]) if len(sys.argv) > 1 else 3; OUT = sys.argv[2] if len(sys.argv) > 2 else None
URL = "file://" + str(pathlib.Path(__file__).resolve().parent.parent / "dist") + "/city_test.html"
JS = r"""
(async()=>{ const AREA=%AREA%, W=Game.W, X0=-900, Z0=-780, NX=1820, NZ=1900, head=new Int32Array(NX*NZ).fill(-1), CAP=16e6; let next=new Int32Array(CAP), val=new Float32Array(CAP), src=new Uint16Array(CAP), n=0; const names=[], id=new Map();
const nameOf=(m)=>{ const M=m.material; for (const k in W.mats) if (W.mats[k]===M) return k; return (M.userData&&M.userData.paint!==undefined?'paint'+M.userData.paint:'')+(m.name||M.type)+(m.isInstancedMesh?'*':''); };
const far=new Set(); const fm=W.mats.far; Game.W.group.updateMatrixWorld(true); G.scene.updateMatrixWorld(true);
const tri=(ax,ay,az,bx,by,bz,cx,cy,cz,dbl,s)=>{ const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az; let ny=uz*vx-ux*vz; const nx=uy*vz-uz*vy, nz=ux*vy-uy*vx, l=Math.hypot(nx,ny,nz); if(l<1e-9) return; if(dbl) ny=Math.abs(ny); if(ny/l<0.35) return;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-X0-.5)), x1=Math.min(NX-1,Math.floor(Math.max(ax,bx,cx)-X0-.5)), z0=Math.max(0,Math.ceil(Math.min(az,bz,cz)-Z0-.5)), z1=Math.min(NZ-1,Math.floor(Math.max(az,bz,cz)-Z0-.5)); if(x0>x1||z0>z1||(x1-x0)*(z1-z0)>4e5) return; const D=(bx-ax)*(cz-az)-(cx-ax)*(bz-az); if(Math.abs(D)<1e-9) return;
  for(let i=x0;i<=x1;i++) for(let j=z0;j<=z1;j++){ const px=X0+i+.5,pz=Z0+j+.5, w1=((px-ax)*(cz-az)-(cx-ax)*(pz-az))/D, w2=((bx-ax)*(pz-az)-(px-ax)*(bz-az))/D; if(w1<-1e-6||w2<-1e-6||w1+w2>1+1e-6) continue; if(n>=CAP) return; const k=i*NZ+j; val[n]=ay+(by-ay)*w1+(cy-ay)*w2; src[n]=s; next[n]=head[k]; head[k]=n++; } };
G.scene.traverse(m=>{ if(m.isMesh&&m.userData.levels) m.geometry.setIndex(m.userData.levels[0]); });
const v=new THREE.Vector3(), im=new THREE.Matrix4(), skip=new Set(); for(const L of [Game.rig&&Game.rig.root]) if(L) L.traverse(o=>skip.add(o));
const meshes=[]; G.scene.traverse(m=>{ if(m.isMesh&&!skip.has(m)&&m.geometry&&m.geometry.attributes.position&&!(m.material.isShaderMaterial)&&!m.material.transparent) meshes.push(m); });
for(const m of meshes){ const nm=nameOf(m); if(/sky|dome|hills|paint20/.test(nm)) continue; const g=m.geometry,P=g.attributes.position,I=g.index,c=I?I.count:P.count,dbl=m.material.side===THREE.DoubleSide; if(!id.has(nm)){ id.set(nm,names.length); names.push(nm);} const s=id.get(nm), N=m.isInstancedMesh?Math.min(m.count,4000):1; if(m.isInstancedMesh&&c*N>6e5) continue;
  for(let q=0;q<N;q++){ let M=m.matrixWorld; if(m.isInstancedMesh){ m.getMatrixAt(q,im); im.premultiply(m.matrixWorld); M=im; } const e=M.elements, T=(k)=>{ const x=P.getX(k),y=P.getY(k),z=P.getZ(k); return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]; };
    for(let t=0;t<c;t+=3){ const a=T(I?I.getX(t):t),b=T(I?I.getX(t+1):t+1),d=T(I?I.getX(t+2):t+2); tri(a[0],a[1],a[2],b[0],b[1],b[2],d[0],d[1],d[2],dbl,s); } } }
const bq=[], inBox=(x,y,z)=>{ for(const b of W.near(x-.1,z-.1,x+.1,z+.1,bq)) if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&y>b.y0&&y<b.y1&&b.tag!=='bounce'&&!b.nocam) return b; return null; };
const inside=(x,z)=>x>-650&&x<655&&z<shoreZ(x)+10&&z>-745||(z>900&&isleIn(x,z));
const bad=[[],[]], key=[new Map(),new Map()]; const soft=/^far|^MeshBasic|hedge|vine|crown|wild|paint7|paint15|paint16|lamp|glow|grass|leaf/;
// where can you get to? from the terrace outwards, a metre at a time: up to 2 m up, any way down, not through walls
const lev=new Map(), free=(x,y,z)=>!inBox(x,y+.35,z)&&!inBox(x,y+1.2,z);
const levels=(i,j)=>{ if(i<0||j<0||i>=NX||j>=NZ) return []; const k=i*NZ+j; let L=lev.get(k); if(L) return L; L=[]; const x=X0+i+.5,z=Z0+j+.5; if(inside(x,z)){ let y=390, up=1e9; for(let t=0;t<9;t++){ const g=W.groundAt(x,z,y,0); if(g.y<-1e8) break; const e=g.hit&&g.hit.tag==='edge'; if(!e&&up-g.y>1.9&&free(x,g.y,z)) L.push([g.y,0,g.hit||{}]); if(!e) up=g.y; y=g.y-0.6; } } lev.set(k,L); return L; };
{ const p=Game.player.pos, i0=Math.floor(p.x-X0), j0=Math.floor(p.z-Z0), st=[]; for(const l of levels(i0,j0)){ l[1]=1; st.push(i0,j0,l); } let c=0; while(st.length){ const l=st.pop(), j=st.pop(), i=st.pop(); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) for(const m of levels(i+a,j+b)){ if(m[1]||m[0]>l[0]+2) continue; const x=X0+i+.5+a*.5, z=Z0+j+.5+b*.5, y=Math.max(l[0],m[0]); if(!free(x,y,z)&&!free(x,y+1,z)) continue; m[1]=1; st.push(i+a,j+b,m); } if(++c%400000===0) await new Promise(r=>setTimeout(r,0)); } }
for(let i=2;i<NX-2;i++){ for(let j=2;j<NZ-2;j++){ const x=X0+i+.5,z=Z0+j+.5; if(!inside(x,z)) continue; const k=i*NZ+j, H=[], LV=(lev.get(k)||[]).filter(l=>l[1]); if(!LV.length) continue; for(let q=head[k];q>=0;q=next[q]) H.push([val[q],src[q]]);
  const G2=[]; for(let t=0;t<LV.length;t++){ const g={y:LV[t][0],hit:LV[t][2]}; G2.push(g.y); let bd=1e9,nb=null; for(const h of H){ const d=h[0]-g.y; if(Math.abs(d)<Math.abs(bd)){bd=d;nb=h;} } if(Math.abs(bd)>.3&&!inBox(x,g.y+.9,z)&&!inCanal(x,z)&&g.y>.5){ const hit=g.hit||{}; key[0].set(k*8+t,[x,z,g.y,bd,hit.tag||(hit.slab?'slab':'')||'terrain',nb?names[nb[1]]:'-']); } }
  for(const h of H){ if(soft.test(names[h[1]])) continue; if(h[0]<terrainAt(x,z)-.4) continue; let ok=false; for(const g of G2) if(Math.abs(g-h[0])<.4){ok=true;break;} if(ok) continue; if(inBox(x,h[0]+.5,z)||inBox(x,h[0]+.05,z)) continue; const g=W.groundAt(x,z,h[0]+.35,0).y; if(h[0]-g>.4&&LV.some(l=>l[0]>h[0]-3.2)) key[1].set(k*8+(Math.round(h[0])&7),[x,z,h[0],g-h[0],names[h[1]],'']); }
 } if(i%200===0) await new Promise(r=>setTimeout(r,0)); }
const out=[[],[]]; for(const w of [0,1]){ const cells=new Map(); for(const [k,q] of key[w]){ const c=Math.floor(k/8); (cells.get(c)||cells.set(c,[]).get(c)).push(q); } const seen=new Set(); for(const [c,L] of cells) for(const q of L){ if(seen.has(q)) continue; const st=[[c,q]]; seen.add(q); const g=[]; while(st.length){ const [cc,qq]=st.pop(); g.push(qq); for(const d of [1,-1,NZ,-NZ]){ const L2=cells.get(cc+d); if(L2) for(const r of L2) if(!seen.has(r)&&Math.abs(r[2]-qq[2])<.8&&r[4]===qq[4]){ seen.add(r); st.push([cc+d,r]); } } } if(g.length>=AREA){ const m=g[g.length>>1]; const D=districtAt(m[0],m[1]); out[w].push([g.length,m[4],m[5],D?D.key:'',+m[0].toFixed(1),+m[1].toFixed(1),+m[2].toFixed(1),+m[3].toFixed(2)]); } } out[w].sort((a,b)=>b[0]-a[0]); }
return JSON.stringify({samples:n,none:out[0],sink:out[1]}); })()
""".replace('%AREA%', str(AREA))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180}); pg.on('pageerror', lambda e: print('PE', e))
        await pg.add_init_script('window.KEEPGEO=1'); await pg.goto(URL); await pg.wait_for_function("typeof Game !== 'undefined' && Game.state === 'title'", timeout=240000)
        o = json.loads(await pg.evaluate(JS)); await b.close()
        if OUT: open(OUT, 'w').write(json.dumps(o))
        for k, t in (('none', 'NOTHING DRAWN where you stand'), ('sink', 'DRAWN, but you go through')):
            print(f"\n{t}: {len(o[k])}   (m2, what holds you / what is drawn, nearest drawn, district, x, z, y, off by)")
            for r in o[k][:90]: print('  ', *r)
asyncio.run(main())
