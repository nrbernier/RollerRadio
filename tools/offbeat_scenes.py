"""Every shot of a scene, one frame each, on contact sheets: is anybody hidden, cropped or facing the wrong way?
usage: offbeat_scenes.py <key> <intro|outro|back|sixty|gary|quiet> [W H]     (SHOT_OUT, OFFBEAT_FONTS as in offbeat_shot.py)"""
import sys, json, subprocess, os, pathlib
key, which = sys.argv[1], sys.argv[2]; W, H = (sys.argv[3], sys.argv[4]) if len(sys.argv) > 4 else ('844', '390')
out = pathlib.Path(os.environ.get('SHOT_OUT', '.')) / f'{key}_{which}'; out.mkdir(parents=True, exist_ok=True)
for f in out.glob('*.jpg'): f.unlink()
here = pathlib.Path(__file__).resolve().parent
start = "newGame(); $('title').hidden = true; loadWorld('%s'); " % key
if which == 'intro': start += "startScene(WORLDS['%s'].intro ? WORLDS['%s'].intro(Game.W) : introShots(Game.W), 'intro', () => { window.over = 1; });" % (key, key)
else: start += "const W = Game.W, r = W.relays[%s]; W.relays.forEach(q => { if (q !== r) activateRelay(q, true); }); activateRelay(r, true); Game.player.pos.copy(r.pos).add(V3(1.2, 0, 1.2)); Look.update(9, Sound.beat()); startScene(W.def.outro(r.pos, Game.player.pos.clone(), W), 'outro', () => { window.over = 1; });" % os.environ.get('RELAY', '4')
drv = """window.over = 0; window.goShot = () => { const c = Game.cs; if (window.over || !c || c.done) return 0; for (let k = 0; k < 60 && c.phase === 'move'; k++) { c.t = c.dur; step(1, 1/30, false); }
 if (c.phase === 'type') { c.typed = c.n; c.txt.innerHTML = rich(c.full); c.phase = 'read'; c.setTalking(false); } for (const n in c.cast) { const A = c.cast[n]; if (A instanceof Rig && A.root.visible) for (let i = 0; i < 12; i++) A.update(0.1, A.poseTarget(A._pose || 'stand')); } step(2, 1/30, true); return c.i + 1; };
 window.nextShot = () => { const c = Game.cs; if (c.phase === 'choice') { const b = [...document.querySelectorAll('.opt')][{sixty: 0, gary: 1, quiet: 2, back: 3}[window.pickId] ?? 3]; b.click(); return; } const s = c.shots[c.i]; if (s.rewind !== undefined) { window.over = 1; return; } c.phase = 'read'; c.advance(); };"""
steps = [{'eval': drv + start + f"window.pickId = '{which}'; 0"}]
n = int(os.environ.get('SHOTS', '30'))
for i in range(n): steps += [{'eval': 'goShot()'}, {'shot': f'{key}_{which}/{i:02d}.jpg'}, {'eval': 'window.over || nextShot(); window.over'}]
pathlib.Path('/tmp/scene_steps.json').write_text(json.dumps(steps))
r = subprocess.run([sys.executable, str(here / 'offbeat_shot.py'), '/tmp/scene_steps.json', W, H], capture_output=True, text=True)
for l in (r.stdout + r.stderr).splitlines():
    if not l.startswith('-> ') and 'GL Driver' not in l: print(l)
shots = [l for l in r.stdout.splitlines() if l.startswith('-> 0')]
import cv2, numpy as np, hashlib
fs = sorted(out.glob('*.jpg')); ims = []; seen = None
for f in fs:
    h = hashlib.md5(f.read_bytes()).hexdigest()
    if h == seen: continue
    seen = h; im = cv2.imread(str(f)); s = (600 if im.shape[1] > im.shape[0] else 300) / im.shape[1]; im = cv2.resize(im, (int(im.shape[1] * s), int(im.shape[0] * s)), interpolation=cv2.INTER_AREA); cv2.putText(im, f.stem, (6, 40), 0, .6, (0, 0, 0), 4); cv2.putText(im, f.stem, (6, 40), 0, .6, (255, 255, 255), 1); ims.append(im)
per = 15
for k in range(0, len(ims), per):
    part = ims[k:k + per]
    while len(part) % 3: part.append(np.zeros_like(part[0]))
    cv2.imwrite(str(out.parent / f'{key}_{which}_{k // per}.jpg'), np.vstack([np.hstack(part[i:i + 3]) for i in range(0, len(part), 3)]), [cv2.IMWRITE_JPEG_QUALITY, 86])
print(len(ims), 'shots')
