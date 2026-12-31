// ============================================================
//  RUBATO — the city game: wander, listen, play the city
// ============================================================
const $ = (id) => document.getElementById(id);
const Game = { t: 0, state: 'loading', fx: null, still: 0, listen: 0, hazardCD: 0, dprAcc: 0, dprN: 0, sit: null, down: 0, waitResume: false, swim: 0, placeT: 0, lastPlace: null, hintI: 0, hintT: 0, hintShown: false };

// the quiet one: soft knit, wide trousers, cream skates, a scarf
function makeNao() {
  return new Rig({
    colors: { skin: '#d9a07a', jacket: '#6f9a92', pants: '#3b3f4f', boot: '#efe6d2', bootCuff: '#c98a4a', wheels: '#c9b48a' },
    sleeve: '#6f9a92', gloves: '#d9a07a', legs: '#3b3f4f', collar: '#d9a441', stripe: '#d9a441',
    // the body, knee pads and buckled skates of the model sheet, in her colours (no radio, no headphones: she keeps her own hair)
    kit: KIT.SKATER, kitOpts: [],
    kitColors: { jacket: '#6f9a92', jacket2: '#5d857e', sleeve: '#6f9a92', accent: '#d9a441', shirt: '#efe6d2', pants: '#3b3f4f', pants2: '#474b5c',
      boot: '#efe6d2', boot2: '#c98a4a', frame: '#3a3550', wheels: '#c9b48a', skin: '#d9a07a', glove: '#d9a07a', ink: '#1d1a26', hair: '#2d2522' },
    hair(head, R, T) {
      const hair = part(new THREE.SphereGeometry(R * 1.08, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), '#2d2522', T); hair.position.y = R * 0.05; hair.scale.set(1.04, 1.04, 1.06); head.add(hair);
      const back = part(new THREE.SphereGeometry(R * 1.08, 14, 10, Math.PI * 1.1, Math.PI * 0.8, 0, Math.PI * 0.7), '#2d2522', T); head.add(back);
      const bun = part(new THREE.SphereGeometry(R * 0.42, 12, 8), '#2d2522', T); bun.position.set(0, R * 0.55, -R * 0.85); head.add(bun);
      const clip = part(new THREE.BoxGeometry(R * 0.5, R * 0.12, R * 0.12), '#d9a441', 0.01); clip.position.set(R * 0.55, R * 0.7, R * 0.55); clip.rotation.z = -0.5; head.add(clip);
      // a scarf, one end trailing
      const sc = part(new THREE.TorusGeometry(R * 0.85, R * 0.22, 6, 14), '#d9a441', T); sc.rotation.x = Math.PI / 2; sc.position.y = -R * 1.05; head.add(sc);
      const tail = part(new THREE.BoxGeometry(R * 0.4, R * 1.3, R * 0.14), '#d9a441', T); tail.position.set(R * 0.3, -R * 1.7, -R * 0.75); tail.rotation.x = 0.4; head.add(tail);
    }
  });
}

// the player's own sounds come from moves.js (a written lick per district for grinds, a figure per trick…)
function useMoves() { if (typeof MOVES === 'undefined' || !Sound.ready || Sound._E.moves) return; MOVES.install(Sound._E); Sound._E.moves = MOVES; MOVES.useLeads(true); Sound._E.weather = WX.music; }
// ---------- hooks: the player's moves, answered softly by the music ----------
const hooks = {
  jump(q) { Sound.sfx.jump(q !== 'miss'); Game.usedJump = true; },
  push(q) { Sound.sfx.push(q !== 'miss'); },
  trick(q, name, where) {
    const b = Game.W.bell, p = Game.player.pos;
    if (b && Math.hypot(b.x - p.x, b.z - p.z) < 12 && Game.bellCD <= 0) { Sound.sfx.ringBell(); Game.bellCD = 20; }
    Game.combo = (Game.combo || 0) + 1;
    Sound.sfx.trick(Game.combo, q, name, where); Game.fx.burst(V3().copy(Game.player.pos).add(V3(0, 1.2, 0)), 6, ['#f6f1e7', '#ffe9b0'], 3, 0.6, 3);
  },
  land(impact, airTime, spinLeft) {
    const p = Game.player, g = p.ground; Fleet.land(p, g);
    if (g && g.tag === 'bounce' && impact > (g.kick ? 0.8 : 2.5)) {
      // a canvas awning: back up you go, a little higher each time you keep it going
      Game.bounceN = Game.t - (Game.bounceT || 0) < 2.5 ? (Game.bounceN || 0) + 1 : 0; Game.bounceT = Game.t;
      // keep steering (or jumping) to keep it going; let go and the bounces die down
      const driving = Math.hypot(Input.move.x, Input.move.y) > 0.15 || Input.kbActive || Input.jumpHeld;
      // (the shades set out as steps up a wall always throw you high enough to reach the next one)
      const vy = driving || g.kick ? U.clamp(impact * 0.82 + 2, g.kick || 9, Math.max(15.5, g.kick || 0)) : impact * 0.55;
      if (vy < 3) { Sound.sfx.land(0.3); return; }
      p.mode = 'air'; p.vel.y = vy; p.pos.y += 0.05; p.airTime = 0; p.ground = null;
      // a shade set out as a step: thrown up and across onto the next one, or the roof (unless you're heading away from the wall: then it's an ordinary bounce)
      if (g.kickTo && !(g.outX !== undefined && p.vel.x * g.outX + p.vel.z * g.outZ > 3.5)) {
        const G = 26, need = g.kickY - p.pos.y, v2 = Math.max(Math.min(vy, 12.5), Math.sqrt(2 * G * Math.max(0, need + 1.1))), T = (v2 + Math.sqrt(Math.max(0, v2 * v2 - 2 * G * need))) / G;
        p.vel.y = v2; p.vel.x = (g.kickTo[0] - p.pos.x) / T; p.vel.z = (g.kickTo[1] - p.pos.z) / T; p.hop = { x: g.kickTo[0], z: g.kickTo[1], y: g.kickY, t: T }; p.jumpHold = false;
        p.grindCD = Math.max(p.grindCD || 0, T * 0.85);      // (no rail grabs you on the way: a washing line used to pull you off the steps)
      }
      Sound.sfx.touch(g.drum !== undefined ? 'drum' : 'bounce', g.drum ?? Game.bounceN);
      Game.fx.burst(V3().copy(p.pos).add(V3(0, 0.1, 0)), 5, ['#ffffff', '#ffd23f'], 2, 0.3, 3);
      return;
    }
    // landing a run of tricks in front of people: they clap
    if ((Game.combo || 0) >= 2 && Game.t > (Game.clapCD || 0)) { const n = Life.applaud(p.pos.x, p.pos.z, Game.combo >= 4); if (n >= 2) { Sound.sfx.applause(n); Game.clapCD = Game.t + 6; } }
    Sound.sfx.land(Math.min(1.4, impact / 18), { combo: Game.combo || 0, clean: !(spinLeft > 0.5) }); if (impact > 10) Game.fx.burst(V3().copy(Game.player.pos).add(V3(0, 0.1, 0)), 6, ['#ffffff', '#e9e4f5'], 2.5, 0.4, 4); if (impact > 24) Game.cam.shake = 0.4; },
  grindStart(r) {
    Sound.sfx.land(0.4); Game.combo = (Game.combo || 0) + 1;
    const p0 = r && r.pts[0], pp = Game.player.pos; Game.railVoice = r && r.voice; if (Game.railVoice === 'float') Sound.sfx.splash(0.5);
    Sound.sfx.grindStart({ voice: r ? (r.voice || (r.kind === 'cable' ? 'cable' : r.kind === 'pipe' ? 'pipe' : r.hidden ? 'ledge' : 'rail')) : 'rail', seed: p0 ? Math.floor(p0.x * 7.3 + p0.z * 13.1) : 1, h: pp.y - terrainAt(pp.x, pp.z) });
  },
  grinding() {}, grindEnd(q) { Sound.sfx.grindEnd(q || 'good'); }, railHop() { Sound.sfx.jump(true); },
  padLaunch() {},
  bonk() { Game.cam.shake = 0.25; Sound.sfx.land(0.6); },
  fell() { knockDown(null, true); },
  hazard(b) { knockDown(b); },
};

// how much of spring, autumn and winter there is (summer: none of them)
const _seas = [0, 0, 0];
function SEAS() { if (Paint.on) { const v = Paint.X.uSeas.value; _seas[0] = v.x; _seas[1] = v.y; _seas[2] = v.z; } return _seas; }
// corners with their own mood (the music engine knows which mode each one wants)
let ZONE_LIST = null;
function zoneAt(x, z) {
  if (!ZONE_LIST) {
    const W = Game.W, cs = (PLAN.stations.find(s => s.key === 'central') || PLAN.stations.find(s => s.key === 'canal')).at, cel = PLAN.spots.find(s => s.key === 'cellar').at;
    ZONE_LIST = [
      ['pond', PLAN.pond.x, PLAN.pond.z, PLAN.pond.r + 25], ['deepwood', ...PLAN_REAL.places.glasshouse.slice(0, 2), 42], ['plaza', cs[0], cs[1], 75],
      ['cellar', cel[0], cel[1], 22], ['pier', -360, 640, 50], ['yard', 430, 400, 90],
    ];
    if (W.bell) ZONE_LIST.push(['square', W.bell.x, W.bell.z, 45]);
  }
  for (const [k, zx, zz, r] of ZONE_LIST) if ((x - zx) * (x - zx) + (z - zz) * (z - zz) < r * r) return k;
  if (x < -440 && z < -140 && Forest.deep(x, z) > 1) return 'deepwood';      // (under the closed crowns)
  return null;
}
// a knock: the record scratches, you tumble, and the music waits for you
function knockDown(b, quiet = false) {
  if (Game.state !== 'play' || Game.hazardCD > 0 || Game.down > 0) return;
  Game.hazardCD = 2.5; Game.down = 1.4; Game.waitResume = true;
  const p = Game.player;
  if (!quiet) { Sound.knock(); Game.cam.shake = 0.6; }
  if (b && b.vx !== undefined) { p.vel.set(b.vx * 0.6, 6, b.vz * 0.6); } else p.vel.set(-p.vel.x * 0.3, 5, -p.vel.z * 0.3);
  p.mode = 'air'; p.rail = null; p.spinX += Math.PI * 2;
}
// is this spot under water, or right at the water's edge? (the lake's bed is ground too: it used to count as safe, and you
// were put back into the water over and over)
function wetAt(x, y, z) {
  const W = Game.W;
  for (const w of W.waters) {
    if (!(x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) || y > w.y + 0.25) continue;
    if (w.pond && (W.ice && W.ice.solid || Math.hypot(x - W.pond.x, z - W.pond.z) > W.pond.r * 0.72)) continue;
    if (w.canal && !inCanal(x, z)) continue;
    return true;
  }
  return false;
}
function dryAt(p) {
  if (wetAt(p.x, p.y, p.z)) return false;
  if (Math.abs(p.y - terrainAt(p.x, p.z)) > 0.6) return true;       // (up on something: a pier, a quay's edge)
  const s = [0, 0]; terrainAt(p.x, p.z, s); const m = Math.hypot(s[0], s[1]) > 0.06 ? 12 : 4;       // (further back where the bank slopes: you would roll in again)
  for (const [ox, oz] of [[m, 0], [-m, 0], [0, m], [0, -m], [m / 2, 0], [-m / 2, 0], [0, m / 2], [0, -m / 2]]) if (wetAt(p.x + ox, terrainAt(p.x + ox, p.z + oz), p.z + oz)) return false;
  return true;
}
// the last dry place you stood on; failing that, or if it sent you straight back in, open ground near by, facing inland
function safeSpot() {
  const p = Game.player, again = Game.t - (Game.swamT ?? -99) < 6; Game.swamN = again ? (Game.swamN || 0) + 1 : 0; Game.swamT = Game.t;
  if (dryAt(p.lastSafe) && !again) return;
  if (Game.dry && !again) { p.lastSafe.copy(Game.dry); p.lastSafeYaw = Game.dryYaw; return; }
  const c = p.pos.clone();
  for (let r = 4 + Game.swamN * 6; r < 160; r += 3) for (let k = 0; k < 20; k++) {
    const a = k / 20 * Math.PI * 2, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, y = terrainAt(x, z), g = Game.W.groundAt(x, z, y + 1.5);
    if (Math.abs(g.y - y) > 0.3 || !dryAt(_dq.set(x, y, z)) || Game.W.boxes.some(b => x > b.x0 - 0.8 && x < b.x1 + 0.8 && z > b.z0 - 0.8 && z < b.z1 + 0.8 && b.y1 > y + 0.3 && b.y0 < y + 2.5)) continue;
    p.lastSafe.set(x, y + 0.05, z); p.lastSafeYaw = Math.atan2(x - c.x, z - c.z); return;
  }
  p.lastSafe.copy(Game.W.spawn); p.lastSafeYaw = Game.W.spawnYaw;
}
const _dq = V3();
// back on your feet somewhere safe (on the metro that means the nearest platform)
let _liftEl = null;
function liftFade(k) {
  if (!_liftEl) { _liftEl = document.createElement('div'); _liftEl.style.cssText = 'position:fixed;inset:0;background:#14101f;opacity:0;pointer-events:none;z-index:5'; document.body.appendChild(_liftEl); }
  _liftEl.style.opacity = U.clamp(k, 0, 1).toFixed(2);
}
function getUp() {
  const p = Game.player, W = Game.W;
  let onLine = false;
  for (let i = 0; i < W.metro.N; i += 3) { const q = W.metro.pts[i]; if (Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 7 && Math.abs(q.y - p.pos.y) < 6) { onLine = true; break; } }
  if (onLine || Game.hitByTrain) {
    let best = null, bd = 1e9; for (const st of W.stations) { const d = Math.hypot(st.p.x - p.pos.x, st.p.z - p.pos.z); if (d < bd) { bd = d; best = st; } }
    const sd = 1, o = best.platOff;
    p.pos.set(best.p.x - best.p.dz * o * sd, best.platY, best.p.z + best.p.dx * o * sd); p.yaw = best.yaw;
  } else { safeSpot(); p.respawn(false); }
  p.vel.set(0, 0, 0); p.mode = 'ground'; p.spinX = p.spinY = p.spinZ = 0;
  Game.cam.snap(p); Game.hitByTrain = false; Game.cellT = 0;
}

// ---------- boot ----------
// A phone short of memory shuts a page down while it loads and starts it again, without a word. So the start is noted, step
// by step, and crossed out at the end: a start that finds the last one unfinished knows it, goes easier on the memory
// (smaller pictures until you play), and the speed test says so.
const Boot = (() => {
  const KEY = 'downtone_boot'; let S = null; const put = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} S = S || { n: 0 }; if (S.now && !S.left && Date.now() - S.now < 180000) { S.n++; S.where = S.at; S.when = S.now; S.row = (S.row || 0) + 1; } else S.row = 0;
  return { retry: S.row > 0, at(w) { S.now = Date.now(); S.at = w; S.left = 0; put(); }, left() { if (S.now) { S.left = 1; put(); } }, done() { S.now = 0; put(); }, get cut() { return S.n ? { n: S.n, where: S.where, when: S.when } : null; } };
})();
document.addEventListener('visibilitychange', () => { if (document.hidden && Game.state === 'loading') Boot.left(); }); window.addEventListener('pagehide', () => { if (Game.state === 'loading') Boot.left(); });
async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('40px "Fraunces"'), document.fonts.load('20px "M PLUS Rounded 1c"')]), new Promise(r => setTimeout(r, 2000))]); } catch (e) {}
  initRenderer(); G.renderer.debug.checkShaderErrors = /test|debug/.test(location.pathname);      // (asking after every shader makes the card finish each before the next)
  G.dprMax = Math.min(window.devicePixelRatio || 1, U.isTouch ? 1.5 : 2); G.dpr = Boot.retry ? Math.min(1, G.dprMax) : G.dprMax; G.renderer.setPixelRatio(G.dpr);
  if (Paint.on) Paint.init(G.renderer);
  Input.init();
  await new Promise(r => setTimeout(r, 30));
  let far = 0; const step = async (words, k) => { const el = $('loading'); if (!el) return; Boot.at(words); far = Math.max(far, k); el.querySelector('span').textContent = words + '…'; el.querySelector('i').style.transform = `scaleX(${far})`; await new Promise(r => { let done = 0; const go = () => done++ || setTimeout(r, 0); requestAnimationFrame(go); setTimeout(go, 40); }); };
  await step('finding the place', 0.01);
  const W = await buildCity(step);
  G.scene.add(W.group);
  // the canal's walls: from its bed you can't skate out sideways under the quay (you fell out of the world there);
  // jumping out over the coping is fine
  W.edgeWall = (pl, ox, oz) => { const p = pl.pos; if (inCanal(ox, oz) && !inCanal(p.x, p.z) && p.y < terrainAt(p.x, p.z) - 0.4) { p.x = ox; p.z = oz; pl.vel.x *= -0.25; pl.vel.z *= -0.25; } };
  Game.W = W;
  const rig = Skater.make(); G.scene.add(rig.root, rig.shadow, ...rig.tails.map(t => t.mesh)); Game.rig = rig;
  Game.fx = new Particles(G.scene, 500);
  Game.player = new Player(W, rig, Game.fx, hooks);
  Game.cam = new CamRig(G.camera, W);
  Game.cam.snap(Game.player);
  Sky.init(W, 0.6);
  Fauna.init(W); Rides.init(W); Glasshouse.init(W); CarPark.init(W); Ramparts.init(W); Bazaar.init(W); Isle.init(W); Glide.init(W); Fair.init(W); Life.init(W); Town.init(W); Night.init(W); Shore.init(W);
  // crowds are drawn as instances of a few merged shapes: their parts' own colours (boots, belts, beaks, brass…) sit on the
  // vertices, and an instance that was given no tint is white, not black
  G.scene.traverse(o => { if (!o.isInstancedMesh || !o.geometry.attributes.color || !o.material.isMeshToonMaterial) return; o.material.vertexColors = true; const c = o.instanceColor && o.instanceColor.array; if (c) for (let i = 0; i < c.length; i += 3) if (c[i] === 0 && c[i + 1] === 0 && c[i + 2] === 0) c[i] = c[i + 1] = c[i + 2] = 1; });
  // the camera's no-go boxes (tree canopies, gallery roofs…), filed in a grid so it only checks nearby ones
  W.camGrid = makeGrid(32); for (const b of (W.camBoxes || [])) W.camGrid.add(b, b.x0, b.z0, b.x1, b.z1);
  W.soundGrid = makeGrid(32); W.sounds.forEach((s, i) => { s.i = i; W.soundGrid.add(s, s.x - s.r, s.z - s.r, s.x + s.r, s.z + s.r); });
  if (Paint.on) { Paint.world(W); rig.shadow.visible = false; rig.shadow = Object.assign(new THREE.Object3D(), { material: rig.shadow.material }); }       // (she casts a real one)
  bindUI();
  if (U.isTouch) document.body.classList.add('touch');
  await step('waking everyone up', 0.94); await warmUp(W);
  $('loading').hidden = true; $('title').hidden = false; Game.state = 'title'; Game.loadMs = performance.now(); Boot.done(); if (Boot.retry) Game.setQ(2); Offline.init();
  Game.last = performance.now();
  requestAnimationFrame(loop);
}

// Behind the loading screen: draw where you start, all the way round, then the title's first view. A mesh goes to the
// graphics card, and a shader is compiled, only when first drawn; left to the first frames of play, you stood on grass
// for a while before the terrace came.
async function warmUp(W) {
  const cam = G.camera, gl = G.renderer.getContext(), px = new Uint8Array(4), at = W.spawn, rest = () => Promise.race([new Promise(requestAnimationFrame), new Promise(r => setTimeout(r, 60))]);
  const draw = async () => { Sky.update(0, cam.position); if (Paint.on) Paint.render(G.scene, cam); else G.renderer.render(G.scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); await rest(); };      // (reading a pixel back waits for the card)
  Game.cam.snap(Game.player); W.updateCells(at.x, at.z, 360); Life.update(0.016, null, at); Fauna.update(0.016, null, at);
  // (only to get everything onto the card: a small picture will do, and one is enough, with what lies behind you drawn too)
  const pr = G.renderer.getPixelRatio(), all = []; G.renderer.setPixelRatio(pr * 0.25);
  G.scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; all.push(o); } });
  cam.position.set(at.x, at.y + 3, at.z); cam.lookAt(at.x + 20, at.y - 2, at.z + 50); cam.updateMatrixWorld(); await draw();
  for (const o of all) o.frustumCulled = true; G.renderer.setPixelRatio(pr); titleView(); W.updateCells(cam.position.x, cam.position.z, 360); await draw();
}
// a slow glide high above the old town and the observatory, looking down the slope to the lake
function titleView() {
  const a = Game.t * 0.025;
  G.camera.position.set(Math.sin(a) * 520 + 120, 230 + Math.sin(Game.t * 0.1) * 8, -1250 + Math.cos(a * 0.7) * 120);
  G.camera.lookAt(Math.sin(a) * 200, 20, 700); G.camera.updateMatrixWorld();
}
function bindUI() {
  const begin = () => {
    if (Game.state !== 'title') return;
    Sound.init(); useMoves(); Sound.start();
    $('title').hidden = true; Game.state = 'play'; Input.enabled = true; Input.flush();
    document.body.classList.add('playing');
    const p = Game.player; p.pos.copy(Game.W.spawn); p.yaw = Game.W.spawnYaw; p.vel.set(0, 0, 0); p.lastSafe.copy(p.pos);
    Game.cam.snap(p); Game.cam.yaw = p.yaw; Game.hintT = 0; Game.cellT = 0; Game.dprAcc = Game.dprN = 0;      // (the detail for here on the very first frame)
  };
  $('title').addEventListener('pointerdown', begin);
  window.addEventListener('keydown', (e) => { if (Game.state === 'title' && (e.code === 'Space' || e.code === 'Enter')) begin(); if (e.code === 'Escape' || e.code === 'KeyP') Bench.on ? Bench.stop() : pause(Game.state === 'play'); });
  $('btnPause').onclick = () => pause(true);
  $('btnResume').onclick = () => pause(false); $('btnPhoto').onclick = () => Photo.open();
  $('btnLook').textContent = Paint.on ? 'Painted' : 'Simple'; $('btnLook').onclick = () => Paint.set(Paint.on ? 'classic' : 'painted');       // (reloads the page)
  Bench.init();
  $('volMusic').oninput = (e) => Sound.setVolume(+e.target.value / 100, null);
  $('volFx').oninput = (e) => Sound.setVolume(null, +e.target.value / 100);
  { const w = $('wx'); w.value = WX.S.mode; w.onchange = () => WX.set(w.value, true); const y = $('yr'); y.onchange = () => WX.year(y.value); if (!Paint.on) $('yrow').hidden = true; }
  { const o = $('fit'); for (const l of Skater.LOOKS) o.add(new Option(l.name, l.id)); o.value = Skater.look().id; o.onchange = () => Skater.wear(o.value); Glide.dress(Skater.look().wing); }
  $('tod').oninput = (e) => { Sky.phase = (+e.target.value / 100 + 0.0) % 1; Sky.update(0, G.camera.position); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && Bench.on) Bench.stop(); else if (document.hidden && Game.state === 'play') pause(true); });
}
// the pause-menu map: districts, water, roads, the metro and its stations, and you
function drawMap(cv) {
  if (!cv) return;
  const W = Game.W, c = cv.getContext('2d'), S = cv.width;
  const far = Game.player.pos.z > 760 ? 460 : 0, x0 = -660, x1 = 660, z0 = -760 + far, z1 = 680 + far,      // (out on the lake or on the isle: the map moves south with you)
     k = S / Math.max(x1 - x0, z1 - z0), ox = (S - (x1 - x0) * k) / 2;
  const X = (x) => ox + (x - x0) * k, Z = (z) => (z - z0) * k;
  c.fillStyle = '#e8dfcc'; c.fillRect(0, 0, S, S);
  const tint = { park: '#a9c98f', obs: '#c9cfa0', oldtown: '#e3c9a4', business: '#cfd3d8', market: '#e8c7a0', canals: '#bcd2b8', docks: '#c9c0b2', lake: '#d9e3b8' };
  for (const d of PLAN.districts) { c.fillStyle = tint[d.key] || '#ddd'; c.beginPath(); d.shape.poly.forEach(([x, z], i) => i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))); c.closePath(); c.fill(); }
  // the lake
  const xl = x0 - ox / k, xr = x1 + ox / k; c.fillStyle = '#8fbcd0'; c.beginPath(); c.moveTo(0, S); for (let x = xl; x <= xr + 19; x += 20) c.lineTo(X(x), Z(shoreZ(x))); c.lineTo(S, S); c.fill();
  { const C = PLAN.canal; c.strokeStyle = '#8fbcd0'; c.lineWidth = Math.max(2, C.half * 2 * k); c.lineJoin = 'round'; c.beginPath(); C.path.pts.forEach(([x, z], i) => i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))); c.stroke(); }
  c.fillStyle = '#8fbcd0'; for (const [a, b, d, e] of Object.values(SIDE)) c.fillRect(X(a), Z(b), Math.max(2, (d - a) * k), Math.max(2, (e - b) * k));
  if (far) drawIsle(c, X, Z, S); c.fillStyle = '#8fbcd0';
  c.fillStyle = '#93b67c'; for (const [x, z, a, b] of Forest.DEEP) { c.beginPath(); c.ellipse(X(x), Z(z), a * k, b * k, 0, 0, 7); c.fill(); }      // (where the wood is thick)
  if (Forest.path) { c.strokeStyle = '#8fbcd0'; c.lineWidth = Math.max(1.5, 5 * k); c.lineJoin = 'round'; c.beginPath(); Forest.path.forEach(([x, z], i) => i ? i % 4 || c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))); c.stroke(); c.fillStyle = '#8fbcd0'; }
  if (PLAN.pond) { c.beginPath(); c.arc(X(PLAN.pond.x), Z(PLAN.pond.z), PLAN.pond.r * k, 0, 7); c.fill(); }
  // the crag in the forest: a slab of rock, short strokes down its cliffs
  { const q = [0, 0], N = 26, side = (s, more) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N, [ax, az] = cragAt(Math.max(0, t - 0.02), q).slice(), [bx, bz] = cragAt(Math.min(1, t + 0.02), q), L = Math.hypot(bx - ax, bz - az), w = (U.lerp(CRAG.w0, CRAG.w1, t) + more * (0.35 + 0.65 * t)) * s, [x, z] = cragAt(t, q); return [X(x - (bz - az) / L * w), Z(z + (bx - ax) / L * w)]; });
    const a = side(1, 0), b = side(-1, 0), a2 = side(1, 13), b2 = side(-1, 13); c.fillStyle = '#b9ad98'; c.beginPath(); [...a, ...b.reverse()].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); b.reverse();
    c.strokeStyle = '#7d7264'; c.lineWidth = Math.max(1, S / 420); c.beginPath(); for (let i = 3; i <= N; i++) for (const [p, r] of [[a, a2], [b, b2]]) { c.moveTo(...p[i]); c.lineTo(...r[i]); } c.stroke(); }
  Quarry.map(c, X, Z);
  // roads
  c.strokeStyle = '#8a8698'; c.lineCap = 'round';
  const line = (P, w) => { c.lineWidth = Math.max(1.5, w * k); c.beginPath(); P.forEach(([x, z], i) => i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))); c.stroke(); };
  for (const r of Object.values(W.roads || {})) line(r.pts, r.width);
  for (const r of groundRibbon.log || []) line(r.pts, r.w);      // (downtown's own streets, as they were laid)
  // names: what is written first keeps its place, a district's name moves out of its way
  const said = [], word = (t, x, y, o = {}) => { const w = c.measureText(t).width, h = parseInt(c.font.match(/(\d+)px/)[1], 10), l = o.mid ? x - w / 2 : x, hit = (yy) => said.some(q => l < q[2] + 3 && l + w > q[0] - 3 && yy - h / 2 < q[3] && yy + h / 2 > q[1]); let yy = y; if (o.mid) for (const d of [0, -1, 1, -2, 2, -3, 3]) if (!hit(y + d * h * 0.8)) { yy = y + d * h * 0.8; break; }
    const s = [c.strokeStyle, c.lineWidth]; c.strokeStyle = 'rgba(245,238,224,.8)'; c.lineWidth = h / 4.5; c.lineJoin = 'round'; c.strokeText(t, l, yy); [c.strokeStyle, c.lineWidth] = s; c.fillText(t, l, yy); said.push([l, yy - h / 2, l + w, yy + h / 2]); };
  // metro
  const M = W.metro; if (M) { c.strokeStyle = '#e4572e'; c.lineWidth = 3; c.setLineDash([]); c.beginPath(); M.pts.forEach((p, i) => { if (i % 3) return; const sx = X(p.x), sz = Z(p.z); i ? c.lineTo(sx, sz) : c.moveTo(sx, sz); }); c.closePath(); c.stroke();
    c.font = `600 ${Math.round(S / 34)}px ${FONT.body}`; c.textBaseline = 'middle';
    for (const st of (W.stations || [])) { const sx = X(st.p.x), sz = Z(st.p.z); c.fillStyle = '#fff'; c.strokeStyle = '#1b1a24'; c.lineWidth = 2; c.beginPath(); c.arc(sx, sz, S / 75, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#1b1a24'; word(st.name, sx + S / 55, sz); } }
  // district names (not where a station already says it), once everything else is written
  const names = () => { c.font = `500 ${Math.round(S / 30)}px ${FONT.title}`; c.fillStyle = 'rgba(27,26,36,.66)';
  for (const d of PLAN.districts) { if ((W.stations || []).some(s => s.name.toLowerCase() === d.name.toLowerCase())) continue; const n = d.ctrl.length, cx = d.ctrl.reduce((a, p) => a + p[0], 0) / n, cz = d.ctrl.reduce((a, p) => a + p[1], 0) / n; word(d.name, X(U.clamp(cx, x0 + 60, x1 - 60)), Z(U.clamp(cz, z0 + 40, z1 - 40)), { mid: true }); } };
  c.textAlign = 'left';
  // the rides: the balloon by the terrace, the steamer wherever it is (at the map's edge when it is further out), the winter fair
  c.font = `600 ${Math.round(S / 34)}px ${FONT.body}`; c.lineWidth = 1.5; c.strokeStyle = '#1b1a24';
  { const PL = PLAN.places.lighthouse; c.fillStyle = '#8a6a48'; c.fillRect(X(PL[0]) - 1.5, Z(shoreZ(PL[0])), 3, Z(Math.min(z1, 692)) - Z(shoreZ(PL[0])));
    if (far) { c.fillStyle = '#1b1a24'; word('The Isle', X(ISLE.x + 84), Z(ISLE.z)); } else { const ix = X(ISLE.x + 330), iz = Z(z1) - S / 60; c.fillStyle = '#1b1a24'; word('The Isle', ix, iz - S / 90); c.beginPath(); c.moveTo(ix - S / 34, iz - S / 50); c.lineTo(ix - S / 70, iz - S / 50); c.lineTo(ix - S / 46, iz); c.closePath(); c.fillStyle = '#e4572e'; c.fill(); }
    if (!far) { const [x, z] = cragAt(0.62); c.fillStyle = '#1b1a24'; word('The Crag', X(x) - S / 40 - c.measureText('The Crag').width, Z(z)); word('The Quarry', X(Quarry.Q[2]) + S / 70, Z(-712)); }
    const T = Rides.tie, bx = X(T.x0), bz = Z(T.z0), r = S / 62; c.fillStyle = '#e4572e'; c.beginPath(); c.arc(bx, bz - r, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#6b3f26'; c.fillRect(bx - r / 3, bz + r * 0.3, r * 0.66, r * 0.6); c.fillStyle = '#1b1a24'; word('Balloon', bx + S / 45, bz - r / 2);
    const B = Rides.steam, sx = X(U.clamp(B.x, x0 + 30, x1 - 30)), sz = Z(Math.min(B.z, z1 - 26)), q = S / 46; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(sx - q, sz); c.lineTo(sx + q, sz); c.lineTo(sx + q * 0.7, sz + q * 0.55); c.lineTo(sx - q * 0.7, sz + q * 0.55); c.closePath(); c.fill(); c.stroke(); c.fillRect(sx - q * 0.5, sz - q * 0.35, q, q * 0.35); c.fillStyle = '#d9a03a'; c.fillRect(sx - q * 0.12, sz - q * 0.9, q * 0.26, q * 0.55); c.fillStyle = '#1b1a24'; { const w = c.measureText('Steamer').width; word('Steamer', sx + q * 1.25 + w > S - 4 ? sx - q * 1.25 - w : sx + q * 1.25, sz); }
    if (Fair.k > 0.5) { const fx = X(Fair.x), fz = Z(Fair.z), t = S / 50; c.fillStyle = '#2f6a42'; c.beginPath(); c.moveTo(fx, fz - t * 1.4); c.lineTo(fx + t * 0.8, fz + t * 0.5); c.lineTo(fx - t * 0.8, fz + t * 0.5); c.closePath(); c.fill(); c.stroke(); } }
  names();
  // you
  const p = Game.player, ia = W.insideAt, px = X(ia ? ia.x : p.pos.x), pz = Z(ia ? ia.z : p.pos.z), a = p.yaw;
  c.save(); c.translate(px, pz); c.rotate(-a + Math.PI); c.fillStyle = '#e4572e'; c.strokeStyle = '#fff'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(0, -S / 40); c.lineTo(S / 60, S / 60); c.lineTo(0, S / 120); c.lineTo(-S / 60, S / 60); c.closePath(); c.stroke(); c.fill(); c.restore();
}
function pause(on) {
  if (on && Game.state === 'play') {
    Game.state = 'paused'; $('pause').hidden = false; Input.enabled = false; Sound.suspend(true); $('tod').value = Math.round(Sky.phase * 100);
    const d = PLAN.byKey[Sound.place] || { lido: { name: 'The Lido' }, isle: { name: 'The Isle' } }[Sound.place], R = Sound.REC[Sound.place];
    $('where').textContent = d ? `${d.name} · ${Math.round(Sound.bpm / (R ? R.f : 1))} bpm · ${Sound.modeName}${R && R.st && R.st.sec ? ' · ' + (SONGS.TH.on ? 'the city’s own tune' : R.st.sec) : ''}` : '';
    drawMap($('map'));
    $('howto').innerHTML = HOWTO.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('');
  }
  else if (!on && Game.state === 'paused') { Game.state = 'play'; $('pause').hidden = true; Input.enabled = true; Input.flush(); Sound.suspend(false); Game.last = performance.now(); }
}

// ---------- no words on screen: the labels on the circles fade once you've used them ----------
function updateHints(dt) {
  if (document.body.classList.contains('quiet')) return;
  Game.hintT += dt;
  if ((Game.usedJump && Game.player.speed > 4) || Game.hintT > 30) document.body.classList.add('quiet');
}
const HOWTO = U.isTouch ? [['Skate', 'drag on the left half'], ['Look', 'drag on the right half'], ['Jump', 'big circle — on the beat goes higher'], ['Flourish', 'small circle (in the air: a trick)'], ['Grind', 'jump onto any rail, ledge or cable'], ['Glide', 'jump again high up: from the balloon, or a roof'], ['Listen', 'stop on a bench, or stand still']]
  : [['Skate', 'W A S D or the arrows'], ['Look', 'drag the mouse, or Q / E'], ['Jump', 'space — on the beat goes higher'], ['Flourish', 'shift (in the air: a trick)'], ['Grind', 'jump onto any rail, ledge or cable'], ['Glide', 'jump again high up: from the balloon, or a roof'], ['Listen', 'stop on a bench, or stand still'], ['Pause', 'Esc']];
// iOS zooms in on a quick double tap even when zoom is disabled: stop it (and pinches)
function preventZoom() {
  const stop = (e) => e.preventDefault();
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, stop, { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
  let lastEnd = 0;
  document.addEventListener('touchend', (e) => { const now = e.timeStamp; if (now - lastEnd < 350 && !e.target.closest('input')) e.preventDefault(); lastEnd = now; }, { passive: false });
  document.addEventListener('dblclick', stop, { passive: false });
  window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  window.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].includes(e.key)) e.preventDefault(); });
}
preventZoom();

// ---------- hints: a shimmer along the rail you could reach with a jump, and a soft note ----------
const _hq = [], _hp = V3();
function railPointAt(r, sg, s, out) {
  if (sg.i === undefined) r.segs.forEach((q, i) => { q.i = i; });
  let q = sg, k = sg.i;
  while (s < q.s0 && k > 0) q = r.segs[--k];
  while (s > q.s0 + q.len && k < r.segs.length - 1) q = r.segs[++k];
  const t = U.clamp((s - q.s0) / q.len, 0, 1);
  return out.copy(q.a).lerp(q.b, t);
}
function updateGrindHint(dt, bi) {
  const W = Game.W, p = Game.player, pos = p.pos;
  if (!Game.hintPts) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(15 * 3), 3));
    const dot = canvasTex(64, 64, (x, w, h) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,214,90,.95)'); gr.addColorStop(0.6, 'rgba(255,170,60,.35)'); gr.addColorStop(1, 'rgba(255,150,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }).tex;
    Game.hintPts = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, color: 0xffffff, size: 0.6, transparent: true, opacity: 0, depthWrite: false }));
    Game.hintPts.frustumCulled = false; G.scene.add(Game.hintPts); Game.hintA = 0;
  }
  let best = null, bd = 7;
  const sp = Math.hypot(p.vel.x, p.vel.z);
  if (p.mode !== 'grind' && sp > 3 && !(Game.down > 0)) {
    const vx = p.vel.x / sp, vz = p.vel.z / sp;
    for (const sg of W.railGrid.query(pos.x - 7, pos.z - 7, pos.x + 7, pos.z + 7, _hq)) {
      if (sg.r.off) continue; const a = sg.a, d = sg.dir, len = sg.len;
      let t = (pos.x - a.x) * d.x + (pos.y - a.y) * d.y + (pos.z - a.z) * d.z; t = U.clamp(t, 0, len);
      const cx = a.x + d.x * t, cy = a.y + d.y * t, cz = a.z + d.z * t, rx = cx - pos.x, rz = cz - pos.z, dh = Math.hypot(rx, rz), dy = cy - pos.y;
      if (dh > bd || dy < -1.5 || dy > 3.2 || dh < 0.4) continue;
      if (dh > 1.5 && (rx * vx + rz * vz) / dh < 0.25) continue;
      if (sg.r.kind === 'cable' && dy > 2) continue;
      bd = dh; best = { sg, s: sg.s0 + t };
    }
  }
  const want = best ? 1 : 0;
  Game.hintA = U.damp(Game.hintA, want, best ? 6 : 3, dt);
  const m = Game.hintPts.material;
  m.opacity = Game.hintA * (0.35 + 0.55 * Math.pow(1 - (bi.phase || 0), 2));
  if (best) {
    const arr = Game.hintPts.geometry.attributes.position.array, r = best.sg.r;
    for (let i = 0; i < 15; i++) {
      const s = U.clamp(best.s + (i - 7) * 0.55 + ((Game.t * 1.1) % 0.55), 0, r.len);
      railPointAt(r, best.sg, s, _hp); arr[i * 3] = _hp.x; arr[i * 3 + 1] = _hp.y + 0.12; arr[i * 3 + 2] = _hp.z;
    }
    Game.hintPts.geometry.attributes.position.needsUpdate = true;
    if (r !== Game.hintRail && Game.t > (Game.hintCD || 0)) { Sound.sfx.hint(); Game.hintCD = Game.t + 1.5; }
    Game.hintRail = r;
  } else if (Game.hintA < 0.05) Game.hintRail = null;
}

// ---------- the world reacting to you ----------
const _sq = [], _dw = {};
function updateWorld(dt, bi) {
  const W = Game.W, p = Game.player, pos = p.pos;
  // things that ring as you pass
  for (const s of W.soundGrid.query(pos.x - 2, pos.z - 2, pos.x + 2, pos.z + 2, _sq)) {
    s.cd -= dt;
    const d = Math.hypot(s.x - pos.x, s.z - pos.z);
    // (the fountain rings while you stand by it; the pond — a big place — only chimes as you skate along it)
    if (d < s.r && Math.abs(s.y - pos.y) < 4 && s.cd <= 0 && (p.speed > 2.5 || s.kind === 'fountain')) {
      s.cd = s.kind === 'fountain' ? 2.4 : s.kind === 'pond' ? 4.8 : 1.4;
      Sound.sfx.touch(s.kind === 'pond' ? 'chime' : s.kind, s.deg ?? (Game.touchN = (Game.touchN || 0) + 1));
    }
  }
  // hidden spots: proximity → a local change in the music
  const spots = {};
  for (const sp of W.spots) {
    const d = Math.hypot(sp.x - pos.x, sp.z - pos.z), dy = Math.abs(sp.y - pos.y);
    let w = sp.f ? sp.f(pos) : sp.when && !sp.when() ? 0 : U.clamp(sp.inner ? (sp.r - d) / (sp.r - sp.inner) : 1 - d / sp.r, 0, 1); if (dy > 6 && !sp.tall && !sp.f) w *= U.clamp(1 - (dy - 6) / 6, 0, 1);
    sp.w = U.damp(sp.w, U.smooth(w), 2, dt);
    if (sp.w > 0.01) spots[sp.key] = Math.max(spots[sp.key] || 0, sp.w);
  }
  for (const k in spots) if (k.startsWith('busk_')) spots[k] *= 0.55 + Game.listen * 0.45;
  // riding the wheel or a gondola brings its own layer
  const g = p.ground;
  Game.ride = U.damp(Game.ride || 0, g && g.ferris && p.mode === 'ground' ? 1 : 0, 1.5, dt); if (Game.ride > 0.02) spots.ferrisride = Game.ride;
  Game.rideG = U.damp(Game.rideG || 0, g && g.gondola && p.mode === 'ground' ? 1 : 0, 1.5, dt); if (Game.rideG > 0.02) spots.gondolaride = Game.rideG;
  // a radio dish tunes you in to somewhere else
  Game.radio = null; let rk = 0;
  for (const dsh of (W.dishes || [])) { const k = U.clamp(1 - (Math.hypot(dsh.x - pos.x, dsh.z - pos.z) - dsh.r) / 10, 0, 1); if (k > rk) { rk = k; Game.radio = dsh.remote; } }
  Game.radioK = U.damp(Game.radioK || 0, rk, 1.2, dt); if (Game.radioK > 0.02) spots.radio = Game.radioK;
  Game.spots = spots;
  Inside.update(dt);
  // lifts: step into the doorway and you come out of the other one (the doors chime)
  for (const L of (W.lifts || [])) {
    const da = Math.hypot(L.ax - pos.x, L.az - pos.z) + Math.abs(L.ay - pos.y) * 0.5, db = Math.hypot(L.bx - pos.x, L.bz - pos.z) + Math.abs(L.by - pos.y) * 0.5;
    if (L.t > 0) {
      const t0 = L.t; L.t -= dt;
      if (t0 > 0.45 && L.t <= 0.45) { const up = L.to === 'b', f = (up ? L.bf : L.af) || 1; p.pos.set(up ? L.bx : L.ax, (up ? L.by : L.ay) + 0.05, (up ? L.bz : L.az) + 1.2 * f); p.vel.set(0, 0, 0); p.mode = 'ground'; p.yaw = f > 0 ? 0 : Math.PI; Game.cam.snap(p); Game.cam.yaw = p.yaw; W.updateCells(p.pos.x, p.pos.z, 360); Sound.sfx.touch('chime'); }
      liftFade(L.t > 0.45 ? (0.9 - L.t) / 0.4 : L.t / 0.45);
      if (L.t <= 0) liftFade(0);
    } else if (!L.armed) { if (da > 3.2 && db > 3.2) L.armed = true; }
    else if ((da < L.r || db < L.r) && p.mode === 'ground') { L.to = da < L.r ? 'b' : 'a'; L.t = 0.9; L.armed = false; Sound.sfx.touch('lamp'); }
  }
  // a little chime when a train pulls in near you
  for (const T of W.trains) if (T.arrived) { T.arrived = false; const f = metroAt(W.metro, T.s, 0); if (Math.hypot(f.x - pos.x, f.z - pos.z) < 220) Sound.sfx.touch('chime'); }
  Game.bellCD = (Game.bellCD || 0) - dt;
  // fountains
  for (const f of (W.fountains || [])) {
    if (Math.hypot(f.x - G.camera.position.x, f.z - G.camera.position.z) > 220) continue;
    Game.fAcc = (Game.fAcc || 0) + dt;
    if (Game.fAcc > 0.04) { Game.fAcc = 0; for (let k = 0; k < 3; k++) Game.fx.emit(_wv.set(f.x, f.y, f.z), _wv2.set((Math.random() - 0.5) * 3, 6 + Math.random() * 2 + (bi.phase < 0.1 ? 3 : 0), (Math.random() - 0.5) * 3), Math.random() < 0.5 ? '#d8f0ff' : '#ffffff', 1.1, 11); }
  }
  // water
  let wet = null, deep = null;
  for (const w of W.waters) {
    if (!(pos.x > w.x0 && pos.x < w.x1 && pos.z > w.z0 && pos.z < w.z1)) continue;
    if (w.pond && (W.ice && W.ice.solid && pos.y > W.ice.y - 0.6 || Math.hypot(pos.x - W.pond.x, pos.z - W.pond.z) > W.pond.r * 0.72)) continue;
    if (w.lake && pos.z < shoreZ(pos.x)) continue;
    if (w.canal && !inCanal(pos.x, pos.z)) continue;
    if (pos.y < w.y - 0.6) { deep = w; break; }
    if (pos.y <= w.y + 0.05 && p.mode === 'ground') wet = w;
  }
  if (deep && Game.swim <= 0 && Game.state === 'play') {
    Game.swim = 1.6; Fleet.splash(); Sound.sfx.splash(1.3); Sound.sfx.bubbles();
    Game.fx.burst(V3(pos.x, deep.y + 0.1, pos.z), 24, ['#bfe9ff', '#ffffff'], 6, 0.8, 10); $('fade').classList.add('on');
  }
  if (wet) {
    const sp = p.speed; if (sp > 8) { p.vel.x *= 8 / sp; p.vel.z *= 8 / sp; }
    if (sp > 1 && Math.random() < 0.6) Game.fx.emit(_wv2.set(pos.x, wet.y + 0.05, pos.z), _wv.set((Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3), '#d8f0ff', 0.5, 12);
    if (!Game.inWater) Sound.sfx.splash(Math.min(1, 0.3 + sp / 14));
  }
  // along a float line: a spray on both sides
  if (p.mode === 'grind' && Game.railVoice === 'float' && Math.random() < 0.75) { const s = Math.random() < 0.5 ? 1 : -1, a = Math.atan2(p.vel.x, p.vel.z); Game.fx.emit(_wv2.set(pos.x, pos.y - 0.05, pos.z), _wv.set(Math.cos(a) * s * (1 + Math.random() * 1.8) + p.vel.x * 0.4, 1.6 + Math.random() * 2, -Math.sin(a) * s * (1 + Math.random() * 1.8) + p.vel.z * 0.4), '#d8f0ff', 0.55, 12); }
  Game.inWater = !!wet;
}
const _wv = V3(), _wv2 = V3();

// ---------- sitting and listening ----------
function updateListening(dt) {
  const p = Game.player, W = Game.W, moving = Math.hypot(Input.move.x, Input.move.y) > 0.15 || Input.kbActive || Input.jumpQ.length || Input.trickQ.length;
  if (Game.sit) {
    if (moving) { Game.sit = null; p.pos.y += 0.05; }
  } else if (p.mode === 'ground' && p.speed < 0.4 && !moving) {
    Game.still += dt;
    if (Game.still > 1.2) {
      let best = null, bd = 2.2; for (const b of W.benches) { const d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z); if (d < bd && Math.abs(b.y - p.pos.y) < 1.2) { bd = d; best = b; } }
      if (best) {
        Game.sit = best;
        // face away from the bench, towards the view (downhill, or the lake)
        const ax = best.alongX ? 0 : 1, az = best.alongX ? 1 : 0;
        const down = terrainAt(best.x + ax * 6, best.z + az * 6) < terrainAt(best.x - ax * 6, best.z - az * 6) ? 1 : -1;
        p.yaw = best.yaw ?? Math.atan2(ax * down, az * down); const h = best.half ? -best.half : 0; p.pos.set(best.x + (best.alongX ? h : 0), best.y, best.z + (best.alongX ? 0 : h));
      }
    }
  } else Game.still = 0;
  const target = Game.sit ? 1 : U.clamp((Game.still - 3.5) / 3, 0, 1);
  Game.listen = U.damp(Game.listen, target, Game.listen < target ? 0.6 : 3, dt);
  // the camera drifts back and up to take in the view
  const cam = Game.cam;
  cam.dist = 7 + Game.listen * 13 + Glide.k * 5.5;
  cam.basePitch = 0.33 + Game.listen * 0.12;
  if (Game.listen > 0.2) cam.yaw += dt * 0.035 * Game.listen;
}

// ---------- main loop ----------
function loop(now) {
  requestAnimationFrame(loop);
  let dt = (now - Game.last) / 1000; Game.last = now; const raw = dt; Bench.begin();
  if (dt > 0.1) dt = 0.1; if (dt <= 0) dt = 0.001;
  Game.t += dt;
  const W = Game.W, p = Game.player;
  const bi = Sound.beat();
  if (Game.state === 'play') {
    Game.hazardCD = Math.max(0, Game.hazardCD - dt);
    Input.poll();
    const moving = Math.hypot(Input.move.x, Input.move.y) > 0.15 || Input.kbActive || Input.jumpQ.length > 0;
    // safety net: nobody falls out of the world
    Game.cam.indoor = (W.indoor || []).some(r => p.pos.x > r[0] && p.pos.x < r[2] && p.pos.z > r[1] && p.pos.z < r[3] && p.pos.y < r[4]) || p.pos.y < terrainAt(p.pos.x, p.pos.z) - 3.5 && !!(W.metro && W.metro.pts.some((q, i) => i % 4 === 0 && Math.abs(q.x - p.pos.x) < 60 && Math.abs(q.z - p.pos.z) < 60 && q.y < p.pos.y + 3 && (q.bored)));
    if (p.pos.y < -40 || p.pos.y < terrainAt(p.pos.x, p.pos.z) - 70 || !isFinite(p.pos.y)) { getUp(); Game.cam.snap(p); }
    if (Bench.on) Bench.ride(dt, now);
    else if (Game.swim > 0) {
      Game.swim -= dt; Input.flush(); p.vel.multiplyScalar(0.9);
      if (Game.swim <= 0.6 && !Game.swimDone) { Game.swimDone = true; safeSpot(); p.respawn(false); Game.cam.snap(p); Game.cam.yaw = p.yaw; }
      if (Game.swim <= 0) { Game.swimDone = false; $('fade').classList.remove('on'); }
    } else if (Game.down > 0) {
      Game.down -= dt; Input.flush();
      p.update(dt, Game.cam.yaw, now); Fleet.push(p, dt);
      if (Game.down <= 0) getUp();
    } else {
      if (Game.waitResume && moving) { Game.waitResume = false; Sound.resume(); }
      p.update(dt, Game.cam.yaw, now); Fleet.push(p, dt); Forest.update(dt, p);
      // trains
      const T = W.trainsys.hits(p.pos);
      if (T && Game.hazardCD <= 0) { Game.hitByTrain = true; const b = T.boxes[0]; knockDown({ vx: b.vx, vz: b.vz }); }
      // cars and boats
      const v = Life.hits(p.pos); if (v && Game.hazardCD <= 0) knockDown(v);
    }
    if (!Game.dry || Game.dry.distanceToSquared(p.lastSafe) > 1) { if (dryAt(p.lastSafe)) { (Game.dry || (Game.dry = V3())).copy(p.lastSafe); Game.dryYaw = p.lastSafeYaw; } }
    updateListening(dt);
    if (Game.sit) { p.vel.set(0, 0, 0); p.pos.set(Game.sit.x, Game.sit.y, Game.sit.z); }
    Game.cam.update(dt, p);
    { const hid = Game.cam.near < 1.05 && Game.state === 'play'; if (hid !== !!Game.rigHid) { Game.rigHid = hid; Game.rig.root.visible = !hid; for (const t of Game.rig.tails) t.mesh.visible = !hid && !!Skater.look().scarf; } }
    if (Game.sit) { Game.rig.root.position.set(Game.sit.x, Game.sit.y + 0.12, Game.sit.z); Game.rig.root.rotation.y = p.yaw; Game.rig.update(dt, Game.rig.poseTarget('sit'), { rock: 0.02 }); }
    else p.syncRig(dt, bi.phase);
    // what the music needs to know
    districtWeights(p.pos.x, p.pos.z, _dw, 140);
    // the lido is a place of its own, with its own record: it takes over within about 60 m of the pool
    { const L = W.lido || { x: PLAN.places.lido[0], z: PLAN.places.lido[1] }, wl = U.smooth(U.clamp((95 - Math.hypot(p.pos.x - L.x, p.pos.z - L.z)) / 45, 0, 1)); for (const key in _dw) _dw[key] *= 1 - wl; _dw.lido = wl; }
    // and so is the isle across the lake (from the landing on; out on the water between, the steamer's trio has it to itself)
    { const wl = U.smooth(U.clamp((112 - Math.hypot(p.pos.x - ISLE.x, p.pos.z - ISLE.z)) / 45, 0, 1)); for (const key in _dw) if (key !== 'isle') _dw[key] *= 1 - wl; _dw.isle = wl; }
    if (Game.radio && Game.radioK > 0.02) { const k = Game.radioK * 0.75; for (const key in _dw) _dw[key] *= 1 - k; _dw[Game.radio] = (_dw[Game.radio] || 0) + k; }
    Sound.setPlace(_dw, dt); Sky.S.weights = _dw; Game.weights = _dw;
    const ground = p.ground;
    // a run of tricks and grinds lasts until you've been back on the ground for a moment
    Game.groundT = p.mode === 'ground' ? (Game.groundT || 0) + dt : 0;
    if (Game.groundT > 0.9) Game.combo = 0;
    Sound.update(dt, { alt: W.inside ? 0 : p.pos.y - terrainAt(p.pos.x, p.pos.z), combo: Game.combo || 0, grindH: p.mode === 'grind' ? p.pos.y - terrainAt(p.pos.x, p.pos.z) : 0, zone: W.inside ? null : zoneAt(p.pos.x, p.pos.z), dawn: Math.max(0, 1 - Math.abs(Sky.phase - 0.27) / 0.07), speed: p.speed, grinding: p.mode === 'grind', sky: Glide.air, lift: Glide.lift, seas: SEAS(), air: p.mode === 'air' && p.airTime > 0.25, airTime: p.airTime, grounded: p.mode === 'ground', listen: Game.listen, night: Sky.night, train: ground && ground.train ? 1 : 0, under: (W.metro && p.ground && p.ground.slab && isCovered(p.pos)) ? 1 : 0, water: Game.swim > 0 ? 1 : 0, spots: Game.spots || {}, crowd: Life.crowdNear });
    updateHints(dt);
  } else if (Game.state === 'photo') Photo.frame();
  else if (Game.state === 'title') {
    titleView();
  }
  if (Game.state !== 'paused' && Game.state !== 'photo') {
    for (const d of W.dyn) d.update(dt, bi);
    Rides.update(dt); Life.update(dt, bi, Game.state === 'play' ? p.pos : G.camera.position);      /* (the boat first: whoever sits on it goes where it is now, not where it was) */ Fauna.update(dt, bi, Game.state === 'play' ? p.pos : G.camera.position); Isle.update(dt); Glide.update(dt); Skater.update(dt); Fair.update(dt); Night.update(dt, bi); Town.update(dt, bi);
    if (Game.state === 'play') { updateWorld(dt, bi); updateGrindHint(dt, bi); }
    Game.fx.update(dt);
    WX.update(dt, Game.state === 'play' ? p.pos : null); EV.update(dt); Sky.update(dt, G.camera.position); if (Game.state === 'play') Ambience.update(dt, p.pos);
    if (Paint.on && WX.S.white > 0.04) WX.tracks(G.renderer, Game.state === 'play' ? { x: p.pos.x, z: p.pos.z, yaw: p.yaw, on: p.mode === 'ground' } : null);
  }
  BANK.step(Game.state === 'title' ? 9 : 3);
  Game.cellT = (Game.cellT || 0) - dt;
  if (Game.cellT <= 0 && Game.state !== 'photo') { Game.cellT = 0.25; W.updateCells(G.camera.position.x, G.camera.position.z, Game.cellR || 360); }
  Bench.drawn(); if (!Game.noRender) { if (Paint.on) Paint.render(G.scene, G.camera); else G.renderer.render(G.scene, G.camera); }
  Bench.end(now, raw); if (Bench.on) return;      // (a speed test times the picture just drawn, and is always run at full quality)
  // adaptive resolution
  Game.dprAcc += dt; Game.dprN++;
  if (Game.dprN >= 90) {
    const avg = Game.dprAcc / Game.dprN; Game.dprAcc = 0; Game.dprN = 0;
    // quality steps: sharpness first down to 1x, then how far the detailed city reaches, then a little blur
    Game.q = Game.q ?? 0;
    if (avg > 0.026 && Game.q < 5) Game.setQ(Game.q + 1);
    else if (avg < 0.0145 && Game.q > 0) Game.setQ(Game.q - 1);
  }
}
Game.setQ = (q) => {
  const Q = [[G.dprMax, 360], [Math.min(G.dprMax, 1.25), 340], [1, 320], [1, 280], [1, 250], [0.85, 230]];
  // (the painted look first eases off its mirror and its contact shade; under 1x its ink breaks up)
  if (Paint.on) { const d = Math.min(G.dprMax, 1.25); Q.splice(0, 9, [G.dprMax, 360, 0], [G.dprMax, 330, 1], [d, 310, 1], [d, 280, 2], [1, 260, 2], [1, 230, 2]); }
  Game.q = q; const [d, R, l] = Q[q]; Game.cellR = R; if (Paint.on) Paint.level = l; if (d !== G.dpr) { G.dpr = d; G.renderer.setPixelRatio(G.dpr); onResize(); } Game.dprAcc = Game.dprN = 0;
};
function isCovered(pos) { const M = Game.W.metro; for (let i = 0; i < M.N; i += 4) { const q = M.pts[i]; if (q.covered && Math.hypot(q.x - pos.x, q.z - pos.z) < 8) return true; } return false; }

function start() { boot().catch(e => { console.error(e); const l = $('loading'); l.hidden = false; l.textContent = 'Something broke while building the city: ' + e.message; }); }
start();

// debug helper for tests: a perspective view from (px, py, pz) towards (tx, ty, tz); heights are above the ground there
// what's under a point of a debugView picture (u, v in -1..1, v up): the first hits, for hunting odd shapes
window.debugPick = (px, py, pz, tx, ty, tz, u, v, fov = 60) => {
  const cam = new THREE.PerspectiveCamera(fov, 16 / 9, 0.3, 9000);
  cam.position.set(px, terrainAt(px, pz) + py, pz); cam.lookAt(tx, terrainAt(tx, tz) + ty, tz); cam.updateMatrixWorld();
  Game.W.updateCells(px, pz, Game.viewR || 5000);       // (terrain detail for this camera, every cell shown; Game.viewR = 360: as in play)
  const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(u, v), cam);
  return rc.intersectObjects(G.scene.children, true).filter(h => { if (h.object.isLine || h.object.isLineSegments || h.distance < 1.6) return false; const mt = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material; if (mt && (!mt.visible || mt.colorWrite === false || (mt.transparent && mt.opacity < 0.05))) return false; for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; }).slice(0, 4).map(h => { const m = h.object, mt = Array.isArray(m.material) ? m.material[0] : m.material;
    return [m.type, m.name || m.userData.kind || '', mt && mt.color ? mt.color.getHexString() : '-', mt && mt.type, 'side' + (mt && mt.side), h.point.toArray().map(a => +a.toFixed(1)).join(','), 'n' + (h.face ? h.face.normal.toArray().map(a => +a.toFixed(2)).join(',') : '')].join(' '); });
};
window.debugView = (px, py, pz, tx, ty, tz, w = 1280, h = 720, fov = 60) => {
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.3, 9000);
  cam.position.set(px, terrainAt(px, pz) + py, pz); cam.lookAt(tx, terrainAt(tx, tz) + ty, tz);
  Game.W.updateCells(px, pz, Game.viewR || 5000);       // (terrain detail for this camera, every cell shown; Game.viewR = 360: as in play)
  if (Sky.S && Sky.S.dome) Sky.S.dome.position.copy(cam.position);      // (the sky dome round this camera: round the player it showed as a seam across the sky)
  G.renderer.setPixelRatio(1); G.renderer.setSize(w, h, false);
  if (Paint.on) Paint.still(G.scene, cam); else G.renderer.render(G.scene, cam);
  const url = G.renderer.domElement.toDataURL('image/png');
  onResize();
  return url;
};
// debug helper for tests: render a region from straight above
window.debugTopDown = (x0, z0, x1, z1, px = 1600) => {
  const cam = new THREE.OrthographicCamera(x0, x1, -z0, -z1, 1, 4000);
  cam.position.set(0, 1500, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
  Game.W.updateCells((x0 + x1) / 2, (z0 + z1) / 2, 5000);       // (terrain detail for this camera, every cell shown)
  const fog = G.scene.fog; G.scene.fog = null;
  const w = px, h = Math.round(px * (z1 - z0) / (x1 - x0));
  G.renderer.setPixelRatio(1); G.renderer.setSize(w, h, false);
  G.renderer.render(G.scene, cam);
  const url = G.renderer.domElement.toDataURL('image/png');
  G.scene.fog = fog; onResize();
  return url;
};
