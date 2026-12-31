"""Solids audit: does what you see stop you?
usage: python3 solids.py [out.json]        (after python3 build.py; uses dist/city_test.html)

1. Samples every visible upright surface of the city (the detailed cells and the far copy) about every 0.5 m.
2. Keeps the samples at body height: 0.5–1.6 m over the floor you would stand on right in front of them
   (lower than that you step up onto it, higher you can only reach by jumping — see --all).
3. For each, puts the real player 0.5 m in front of the surface, skating straight at it at 14 m/s, and runs the
   game's own physics (boxes, ramps, railings, edge walls) for 0.4 s. If the player ends up 0.5 m or more behind
   the surface at the level they came in on (not dropped off an edge under it), that spot can be skated through.
4. Groups the leaks into spots (3 m cells), biggest first: where, what bucket and colour, how big, and a ride you
   can paste into ride.py to see it. Grind rails on flat ground (passable on purpose) are counted apart.
5. The other way round: collision boxes at body height with nothing drawn on their face (invisible walls).
Writes everything to solids.json (or out.json).
Things that are passable on purpose go in solids_ok.json: {"col"?: "#rrggbb", "bucket"?, "rail"?: kind of grind line within 0.4 m, "near"?: [x, z, r], "why"}.
Workflow: run, look at each spot (ride.py with its "ride", or the debug page), fix it or add it to solids_ok.json
with a reason, run again until the list is empty."""
import sys, json, asyncio, collections, pathlib
from playwright.async_api import async_playwright
URL = "file://" + str(__import__("pathlib").Path(__file__).resolve().parent.parent / "dist") + "/city_test.html"
ALL = '--all' in sys.argv
OUT = next((a for a in sys.argv[1:] if not a.startswith('--')), 'solids.json')
JS = r"""
(async (ALL, ALLOW) => {
const W = Game.W, p = Game.player, mats = W.mats, inv = new Map();
for (const k in mats) inv.set(mats[k], k);
const SKIP = new Set(['outline', 'water', 'pool', 'paint', 'leaf', 'glass_far']);
// ---- 1. surfaces
const meshes = [];
for (const g of W.cells.values()) g.traverse(o => { if (o.isMesh && o.geometry.attributes.position.array.length) meshes.push([o, inv.get(o.material) || (o.material === G.outlineMat ? 'outline' : 'other')]); });
W.group.traverse(o => { if (o.isMesh && o.material === mats.far && o.geometry.attributes.position.array.length) meshes.push([o, 'far']); });
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const seen = new Set(), S = [];
for (const [m, name] of meshes) {
  if (SKIP.has(name)) continue;
  m.updateMatrixWorld(true);
  if (m.geometry.index) m.geometry = m.geometry.toNonIndexed();
  const P = m.geometry.attributes.position.array, C = m.geometry.attributes.color, e = m.matrixWorld.elements, id = e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[12] && !e[13] && !e[14];
  const v = (i) => id ? [P[i], P[i + 1], P[i + 2]] : [e[0] * P[i] + e[4] * P[i + 1] + e[8] * P[i + 2] + e[12], e[1] * P[i] + e[5] * P[i + 1] + e[9] * P[i + 2] + e[13], e[2] * P[i] + e[6] * P[i + 1] + e[10] * P[i + 2] + e[14]];
  for (let i = 0; i < P.length; i += 9) {
    const a = v(i), b = v(i + 3), c = v(i + 6);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const A2 = Math.hypot(nx, ny, nz); if (A2 < 1e-6) continue;
    nx /= A2; ny /= A2; nz /= A2;
    if (Math.abs(ny) > 0.35) continue;                       // upright faces only
    const h = Math.hypot(nx, nz); nx /= h; nz /= h;
    const ymin = Math.min(a[1], b[1], c[1]), ymax = Math.max(a[1], b[1], c[1]);
    if (ymax - ymin < 0.05) continue;
    const area = A2 / 2, n = Math.min(300, Math.max(1, Math.round(area / 0.25)));
    let col = '';
    if (C) { const k = i / 3, f = C.normalized ? 255 : 1; col = '#' + [C.array[k * 3], C.array[k * 3 + 1], C.array[k * 3 + 2]].map(x => Math.round(x / f * (C.normalized ? 255 : 255)).toString(16).padStart(2, '0')).join(''); }
    for (let s = 0; s < n; s++) {
      let r1 = n === 1 ? 1 / 3 : rnd(), r2 = n === 1 ? 1 / 3 : rnd(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
      const x = a[0] + ux * r1 + wx * r2, y = a[1] + uy * r1 + wy * r2, z = a[2] + uz * r1 + wz * r2;
      const key = Math.round(x * 2) + ',' + Math.round(y * 2) + ',' + Math.round(z * 2) + ',' + Math.round(Math.atan2(nx, nz) * 4);
      if (seen.has(key)) continue; seen.add(key);
      S.push([x, y, z, nx, nz, name, col]);
    }
  }
}
// ---- 2. body height, and 3. the physics probe
const R = 0.42, hooks = p.hooks, quiet = new Proxy({}, { get: () => undefined });
p.hooks = quiet;
const st = { samples: S.length, body: 0, faceOnSolid: 0, probed: 0 };
const leaks = [], grind = [];
const railNear = (x, y, z) => { for (const sg of (W.railGrid ? W.railGrid.query(x - 0.6, z - 0.6, x + 0.6, z + 0.6, []) : [])) { const ax = sg.a.x, az = sg.a.z, dx = sg.b.x - ax, dz = sg.b.z - az, L2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 0.4 && Math.abs(y - (sg.a.y + (sg.b.y - sg.a.y) * t)) < (sg.r.kind === "cable" ? 2.0 : 1.2)) return sg.r; } return null; };      // (washing hangs up to 1.5 m under its line, which sags)
const blockedAt = (x, y, z) => { for (const b of W.near(x - R, z - R, x + R, z + R, [])) { if (b.y1 <= y + 0.45 || b.y0 >= y + 1.7) continue; const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1)); if (Math.hypot(x - cx, z - cz) < R - 0.02) return true; } return false; };
const edges = W.boxes.filter(b => b.tag === 'edge');
const MX0 = Math.max(...edges.filter(b => b.x1 < 0).map(b => b.x1)), MX1 = Math.min(...edges.filter(b => b.x0 > 0).map(b => b.x0)), MZ0 = Math.max(...edges.filter(b => b.x0 < 0 && b.x1 > 0).map(b => b.z1));
const OK = ALLOW.map(a => Object.assign({}, a, { col: a.col && a.col.toLowerCase() }));
const allowed = (x, z, name, col, rail) => OK.find(a => (!a.col || a.col === col) && (!a.bucket || a.bucket === name) && (!a.rail || a.rail === rail) && (!a.near || Math.hypot(x - a.near[0], z - a.near[1]) < a.near[2]));
for (const [x, y, z, nx, nz, name, col] of S) {
  if (x < MX0 || x > MX1 || z < MZ0) continue;     // outside the playable map (beyond the invisible walls on the hills)
  const ox = x + nx * (R + 0.3), oz = z + nz * (R + 0.3);      // (a run-up: started right against a thin rod at full speed it tunnelled, which a real approach does not)
  const gh = W.groundAt(ox, oz, y - 0.3, 0.1), f = gh.y;                // the floor in front of the face
  if (!(f > -1e8)) continue;
  const hb = gh.hit; if (hb && hb.x1 !== undefined && (hb.x1 - hb.x0 < 1.5 && hb.z1 - hb.z0 < 1.5 || Math.min(hb.x1 - hb.x0, hb.z1 - hb.z0) < 0.5 || (hb.tag === 'auto' || hb.tag === 'tree') && f - terrainAt(ox, oz) > 2.5)) continue;      // (the top of a post, a trunk, a crown, a thin wall: not a floor)
  const hgt = y - f;
  if (hgt < 0.5 || hgt > (ALL ? 6 : 1.6)) continue;
  st.body++;
  if (blockedAt(ox, f, oz)) { st.faceOnSolid++; continue; }   // you can't stand there: the face is against something solid
  st.probed++;
  p.pos.set(ox, f + 0.02, oz); p.vel.set(-nx * 14, 0, -nz * 14); p.yaw = Math.atan2(-nx, -nz);
  p.mode = 'ground'; p.ground = null; p.rail = null; p.coyote = 0; p.jumpHold = false;
  let through = false, minD = 9;
  for (let k = 0; k < 48 && !through; k++) {
    p.step(1 / 120, { tank: true, fwd: 1, turn: 0 });
    if (p.mode === 'grind') break;
    const d = (p.pos.x - x) * nx + (p.pos.z - z) * nz; minD = Math.min(minD, d);
    const t = Math.abs((p.pos.x - x) * nz - (p.pos.z - z) * nx);      // (how far along the face: sliding along a wall isn't going through it)
    if (d < -0.5 && t < 0.8 && p.mode === 'ground' && Math.abs(p.pos.y - f) < 0.3) through = true;      // (behind it, at the level you came in on: not fallen off an edge)
  }
  if (!through) continue;
  const r = railNear(x, y, z);
  const rec = [+x.toFixed(1), +y.toFixed(1), +z.toFixed(1), +nx.toFixed(2), +nz.toFixed(2), name, col, +f.toFixed(1), r ? (r.kind + (r.hidden ? '/hidden' : '') + (r.voice ? '/' + r.voice : '')) : ''];
  if (r && (r.kind === 'rail' || r.kind === 'pipe')) {      // a railing or a grind pipe: passable only if the ground is flat on both sides (by design)
    const g1 = W.groundAt(x + nx * 1.1, z + nz * 1.1, y + 0.3, 0.2).y, g2 = W.groundAt(x - nx * 1.1, z - nz * 1.1, y + 0.3, 0.2).y;
    if (Math.abs(g1 - g2) < 1.0) { grind.push(rec); continue; }
  }
  const ok = allowed(x, z, name, col, r && r.kind); if (ok) { st.allowed = (st.allowed || 0) + 1; continue; }
  leaks.push(rec);
  if (leaks.length % 500 === 0) await new Promise(r => setTimeout(r, 0));
}
p.hooks = hooks;
// ---- 5. invisible walls: box faces at body height with no drawn surface within 0.4 m
const vis = new Set(); for (const s of S) vis.add(Math.floor(s[0] / 0.5) + ',' + Math.floor(s[1] / 0.5) + ',' + Math.floor(s[2] / 0.5));
const drawn = (x, y, z) => { const i = Math.floor(x / 0.5), j = Math.floor(y / 0.5), k = Math.floor(z / 0.5); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (vis.has((i + a) + ',' + (j + b) + ',' + (k + c))) return true; return false; };
const ghost = [];
for (const b of W.boxes) {
  if (b.dyn || b.tag === 'edge' || b.tag === 'canopy') continue;
  const faces = [[b.x0, null, -1, 0], [b.x1, null, 1, 0], [null, b.z0, 0, -1], [null, b.z1, 0, 1]];
  let miss = 0, tot = 0, first = null;
  for (const [fx, fz, nx, nz] of faces) {
    const L = fx != null ? b.z1 - b.z0 : b.x1 - b.x0;
    for (let s = 0.25; s < L; s += 1) {
      const x = fx != null ? fx : b.x0 + s, z = fz != null ? fz : b.z0 + s;
      const ox = x + nx * 0.6, oz = z + nz * 0.6, f = W.groundAt(ox, oz, b.y1, 0.1).y;
      if (!(f > -1e8) || f < b.y0 - 0.5 || f + 1.0 > b.y1 || f + 0.45 >= b.y1) continue;
      if (blockedAt(ox, f, oz)) continue;
      tot++; if (!drawn(x, f + 1.0, z) && !drawn(x, Math.min(b.y1 - 0.1, f + 0.5), z)) { miss++; if (!first) first = [+x.toFixed(1), +(f + 1).toFixed(1), +z.toFixed(1)]; }
    }
  }
  if (miss >= 2 && miss > tot * 0.5) ghost.push([b.tag || '', !!b.nocam, miss, tot, first, [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1].map(v => +v.toFixed(1))]);
}
st.leaks = leaks.length; st.grind = grind.length; st.ghost = ghost.length;
return JSON.stringify({ st, leaks, grind, ghost });
})
"""
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL)
        await pg.wait_for_function("typeof Game !== 'undefined' && (Game.state === 'title' || Game.state === 'play')", timeout=240000, polling=1000)
        await pg.evaluate("document.getElementById('title').dispatchEvent(new PointerEvent('pointerdown')); G.renderer.render = () => {}; 1")
        await pg.wait_for_timeout(1000)
        allow = json.load(open(pathlib.Path(__file__).parent / 'solids_ok.json'))
        o = json.loads(await pg.evaluate(JS + f"({'true' if ALL else 'false'}, {json.dumps(allow)})"))
        for e in errs[:5]: print('ERR', e)
        await b.close()
    st, leaks = o['st'], o['leaks']
    # group into spots: 3 m cells; a spot's size is its number of leaking samples (~0.25 m² each)
    spots = collections.defaultdict(list)
    for L in leaks: spots[(round(L[0] / 3), round(L[2] / 3))].append(L)
    # merge neighbouring cells into one spot (flood fill)
    keys, done, groups = set(spots), set(), []
    for k in sorted(keys, key=lambda k: -len(spots[k])):
        if k in done: continue
        todo, g = [k], []
        while todo:
            c = todo.pop()
            if c in done or c not in keys: continue
            done.add(c); g += spots[c]
            todo += [(c[0] + a, c[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1)]
        groups.append(g)
    groups.sort(key=lambda g: -len(g))
    rep = []
    for g in groups:
        xs, zs, ys = [L[0] for L in g], [L[2] for L in g], [L[1] for L in g]
        what = collections.Counter((L[5], L[6]) for L in g).most_common(3)
        rails = collections.Counter(L[8] for L in g if L[8]).most_common(2)
        L = min(g, key=lambda L: (L[0] - sum(xs) / len(xs)) ** 2 + (L[2] - sum(zs) / len(zs)) ** 2)
        ride = {"name": f"leak {L[0]},{L[2]}", "from": [round(L[0] + L[3] * 3, 1), round(L[2] + L[4] * 3, 1), L[7]], "to": [round(L[0] - L[3] * 3, 1), round(L[2] - L[4] * 3, 1)], "secs": 3}
        rep.append({"n": len(g), "at": [round(sum(xs) / len(xs)), round(sum(ys) / len(ys), 1), round(sum(zs) / len(zs))],
                    "span": [round(max(xs) - min(xs)), round(max(zs) - min(zs))], "what": what, "rails": rails, "ride": ride})
    o['spots'] = rep
    # the same leaks by kind of thing (bucket + colour): how many spots each turns up in, and one of them
    kinds = collections.defaultdict(lambda: [0, set(), None])
    for L in leaks:
        k = kinds[(L[5], L[6])]; k[0] += 1; k[1].add((round(L[0] / 10), round(L[2] / 10)))
        if not k[2]: k[2] = L[:3]
    o['kinds'] = sorted([[b, c, n, len(sp), ex] for (b, c), (n, sp, ex) in kinds.items()], key=lambda k: -k[2])
    json.dump(o, open(OUT, 'w'))
    print('samples', st['samples'], '| at body height', st['body'], '| against solids', st['faceOnSolid'], '| probed', st['probed'])
    print('allowed (solids_ok.json)', st.get('allowed', 0))
    print('LEAKS', st['leaks'], 'samples in', len(rep), 'spots | grind rails on flat ground (by design)', st['grind'], '| invisible walls', st['ghost'])
    print('\nby kind (bucket, colour, samples, places, one of them):')
    for k in o['kinds'][:40]: print('  ', k)
    print('\nbiggest spots:')
    for s in rep[:40]: print(f"  {s['n']:5d}  at {s['at']}  span {s['span']}  {s['what']}  {s['rails'] or ''}")
    if o['ghost']:
        print('\ninvisible walls (tag, nocam, faces missed/total, first spot, box):')
        for gh in sorted(o['ghost'], key=lambda g: -g[2])[:30]: print('  ', gh)
asyncio.run(main())
