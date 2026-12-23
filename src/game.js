// ============================================================
//  GAME — worlds, state machine, HUD, scoring, triggers, main loop
// ============================================================
const $ = (id) => document.getElementById(id);
const Game = {
  state: 'boot', score: 0, combo: { pts: 0, mult: 1, idle: 0, best: 0 }, t: 0, playT: 0,
  hint: { i: 0, t: 0, shown: false }, firsts: {}, sus: 0, lastRelayT: 0, idleHintT: 0, outroPending: -1,
  freeRoam: false, dprAcc: 0, dprN: 0, tapeLog: {}, hintsDone: false, worldKey: null, inWater: false, met: new Set(), finished: false
};
const HINTS = [
  { touch: 'Put your thumb on the SKATE circle and point where you want to go. Let go to coast.', key: 'W to skate · A / D to steer · S to brake. Q / E or mouse-drag turns the camera.', done: g => g.firsts.moved && Game.hint.t > 3 },
  { touch: 'Drag on the right side of the screen to look around.', key: 'Let go of A / D to roll straight. Hold W to keep your speed.', done: g => Game.hint.t > 6 },
  { touch: 'JUMP exactly ON THE BEAT and you go higher. Try it into the fountain!', key: 'JUMP with SPACE. Exactly ON THE BEAT you go higher. Try it into the fountain!', done: g => g.firsts.beatJump },
  { touch: 'TRICK on the ground is a PUSH. On the beat it’s a real one!', key: 'TRICK (K / SHIFT) on the ground is a PUSH. On the beat it’s a real one!', done: g => g.firsts.beatPush },
  { touch: 'In the air or on a rail, TRICK does a trick. When the ring closes, that’s the beat.', key: 'In the air or on a rail, TRICK does a trick. When the ring closes, that’s the beat.', done: g => g.firsts.trick },
  { touch: 'Rails never lose their colour. Jump onto one and you’ll GRIND.', key: 'Rails never lose their colour. Jump onto one and you’ll GRIND.', done: g => g.firsts.grind },
  { touch: 'Five relays, under the pale beams. Each one brings the colour back. People with a bubble have something to say.', key: 'Five relays, under the pale beams. Each one brings the colour back. People with a bubble have something to say.', done: g => Game.hint.t > 9 },
];
const WORLDS = {
  park: { n: 1, build: () => buildPark(), song: 'park', next: 'roof', outro: (R, J, W) => parkOutroShots(R, J, W), hints: true, wake: 46 },
  roof: { n: 2, build: () => buildRooftops(), song: 'roof', next: 'streets', intro: (W) => roofIntroShots(W), outro: (R, J, W) => roofOutroShots(R, J, W), wake: 46 },
  streets: { n: 3, build: () => buildStreets(), song: 'streets', next: 'subway', intro: (W) => streetsIntroShots(W), outro: (R, J, W) => streetsOutroShots(R, J, W), wake: 64 },
  subway: { n: 4, build: () => buildSubway(), song: 'subway', next: 'sewers', intro: (W) => subwayIntroShots(W), outro: (R, J, W) => subwayOutroShots(R, J, W), wake: 80 },
  sewers: { n: 5, build: () => buildSewers(), song: 'sewers', next: null, intro: (W) => sewersIntroShots(W), outro: (R, J, W) => sewersFinaleShots(R, J, W), wake: 60 }
};
for (const k in WORLDS) Object.assign(WORLDS[k], { lines: SCRIPT[k].lines, done: SCRIPT[k].done, voice: SCRIPT[k].voice });
const WORLD_ORDER = ['park', 'roof', 'streets', 'subway', 'sewers'];
const WORLD_LABEL = { park: 'PARK', roof: 'ROOFTOPS', streets: 'STREETS', subway: 'SUBWAY', sewers: 'SEWERS' };

function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
function pop(text, cls = '') {
  const box = $('pops');
  while (box.children.length > 3) box.firstChild.remove();
  const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = text;
  d.style.setProperty('--r', (Math.random() * 8 - 4).toFixed(1) + 'deg');
  box.appendChild(d); setTimeout(() => d.remove(), 1150);
}
let toastTimer = 0;
function toast(html, cls = '', dur = 3.6) {
  const t = $('toast'); t.className = 'toast show ' + cls; t.innerHTML = html; toastTimer = dur;
}
let radioTimer = 0, radioTalk = 0, radioWho = 'DJ STATIC';
function radio(text, who = Game.W && Game.W.def ? Game.W.def.voice : 'DJ STATIC') {
  radioWho = who; $('radio').hidden = false; $('radioWho').textContent = who; $('radio').className = who === 'BOLT' ? 'bolt' : who === 'GARY' ? 'gary' : ''; $('radioText').innerHTML = rich(text);
  radioTimer = Math.max(4.5, text.length * 0.068); radioTalk = Math.min(4, text.length * 0.04); void $('radio').offsetWidth; $('radio').classList.add('in');
}

// ---------- combo / scoring ----------
function addStyle(points, perfect) {
  const c = Game.combo;
  c.pts += points * c.mult; c.idle = 0;
  if (perfect) c.mult = Math.min(9, c.mult + 1);
  c.best = Math.max(c.best, c.mult);
}
function bankCombo() {
  const c = Game.combo;
  if (c.pts > 0) { Game.score += c.pts; if (c.pts > 400) pop('+' + fmt(c.pts), 'bank'); }
  c.pts = 0; c.mult = 1; c.idle = 0;
}
function dropCombo(msg) { const c = Game.combo; if (c.pts > 0 && msg) pop(msg, 'bad'); c.pts = 0; c.mult = 1; }

function droneVibeCheck(q) {
  if (q === 'miss') return;
  for (const d of Game.W.drones) {
    if (d.inLight && d.vibe <= 0) {
      d.vibe = 7; d.dr.setMood('vibe'); Sound.sfx.drone('vibe'); pop('DRONE VIBING ♪', 'vibe');
      addStyle(400, true); Game.sus = Math.max(0, Game.sus - 0.6);
      if (!Game.firsts.vibe) { Game.firsts.vibe = true; radio(Game.W.def.voice === 'BOLT' ? 'You made it *dance*. It can’t file a report and dance. It’s only got the one screen.' : 'Ha! You made it dance! They can’t file a report while they’re *grooving*.'); }
    }
  }
}

const hooks = {
  jump(q, fromRail) {
    Sound.sfx.jump(q !== 'miss');
    if (q !== 'miss') { pop(q === 'perfect' ? 'PERFECT JUMP' : 'ON BEAT', q); addStyle(q === 'perfect' ? 120 : 60, q === 'perfect'); Game.firsts.beatJump = true; beatRing(); }
  },
  push(q) {
    Sound.sfx.push(q !== 'miss');
    if (q === 'miss') { pop('OFF BEAT', 'bad'); Game.combo.mult = 1; }
    else { pop(q === 'perfect' ? 'PERFECT PUSH' : 'BEAT PUSH', q); addStyle(q === 'perfect' ? 100 : 50, q === 'perfect'); Game.firsts.beatPush = true; Game.cam.fovKick = 5; beatRing(); }
    droneVibeCheck(q);
  },
  trick(q, name, kind) {
    if (q === 'miss') { Sound.sfx.offbeat(); pop('OFF BEAT…', 'bad'); Game.combo.mult = 1; addStyle(20, false); return; }
    Sound.sfx.perfect(Game.combo.mult);
    pop((q === 'perfect' ? '★ ' : '') + name, q);
    addStyle(q === 'perfect' ? 300 : 150, q === 'perfect');
    Game.firsts.trick = true; beatRing();
    Game.fx.burst(V3().copy(Game.player.pos).add(V3(0, 1.2, 0)), q === 'perfect' ? 18 : 8, ['#ff2e88', '#ffd23f', '#19d3ff'], 5, 0.6, 6);
    droneVibeCheck(q);
  },
  land(impact, airT, spinLeft) {
    Sound.sfx.land(Math.min(1.4, impact / 18));
    if (impact > 8) Game.fx.burst(V3().copy(Game.player.pos).add(V3(0, 0.1, 0)), 8, ['#ffffff', '#e9e4f5'], 3, 0.4, 4);
    if (spinLeft > 1.3) { pop('SKETCHY!', 'bad'); Game.combo.mult = 1; }
    else if (airT > 0.8) addStyle(Math.round(airT * 60), false);
    if (impact > 22) Game.cam.shake = 0.6;
  },
  grindStart() { Game.firsts.grind = true; Game.combo.idle = 0; Sound.sfx.land(0.5); },
  grinding(dt, gs) { addStyle(dt * (40 + gs * 3), false); },
  grindEnd() {},
  padLaunch(pad, ok, q) {
    Sound.sfx.bounce(ok);
    if (ok) { pop(q === 'perfect' ? '★ BEAT LAUNCH!' : 'BEAT LAUNCH!', 'perfect'); addStyle(250, true); Game.cam.shake = 0.5; Game.fx.burst(V3().copy(pad.pos).add(V3(0, 0.6, 0)), 24, ['#ff2e88', '#ffd23f', '#19d3ff', '#ffffff'], 7, 0.8, 5); }
    else { pop('OFF BEAT — tap JUMP on the beat!', 'bad'); }
  },
  fell() {
    if (Game.state !== 'play') return;
    dropCombo('COMBO DROPPED');
    Game.player.respawn(false); Game.cam.snap(Game.player);
    Sound.sfx.drone('chime'); flash('#8ff0c8');
    { const [a, b] = pickOne(NOTICES.net); toast(`<b>${a}</b><span>${b}</span>`, 'ministry'); }
  },
  bonk() { Game.cam.shake = 0.35; Sound.sfx.land(0.8); },
  railHop() { Sound.sfx.hop(); pop('RAIL HOP', 'good'); addStyle(80, false); },
  hazard(b) {
    if (Game.state !== 'play' || Game.hazardCD > 0) return;
    Game.hazardCD = 1.5;
    dropCombo('COMBO DROPPED');
    Game.cam.shake = 0.8; Sound.sfx.land(1.4); flash('#ffffff');
    Game.player.respawn(false); Game.cam.snap(Game.player);
    toast(b.msg || '<b>OUCH!</b><span>Mind the gap.</span>', 'ministry', 3.5);
  }
};
function beatRing() { const r = $('beatring'); r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); }

// ---------- worlds ----------
function loadWorld(key, opt = {}) {
  const def = WORLDS[key]; Bubbles.clear();
  if (Game.W) {
    G.scene.remove(Game.W.group);
    Game.W.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.userData.ownMap && o.material.map) o.material.map.dispose(); });
    if (Game.W.pool) Game.W.pool.tex.dispose();
  }
  const W = def.build(); W.def = def; W.song = def.song;
  G.scene.add(W.group);
  Game.W = W; Game.worldKey = key;
  Look.env(W.env); Look.use(W); Look.resetWake();
  const T = SCRIPT[key].talk; W.crowd = new Crowd(W, W.citizens || [], (W.talkers || []).map(t => { const d = T[t.who]; if (!d) console.warn('no lines for', t.who); return Object.assign({ name: d[0], calm: d[1], awake: d[2] }, t); }));
  if (W.props && W.props.epilogue) W.props.epilogue.visible = !!opt.epilogue;
  Game.player.W = W; Game.cam.W = W;
  const p = Game.player;
  p.pos.copy(W.spawn); p.vel.set(0, 0, 0); p.yaw = W.spawnYaw; p.mode = 'ground'; p.rail = null; p.ground = null;
  p.lastSafe.copy(W.spawn); p.lastSafeYaw = W.spawnYaw; p.setCheckpoint(W.spawn, W.spawnYaw);
  const log = Game.tapeLog[key] || (Game.tapeLog[key] = new Set());
  for (const t of W.tapes) if (log.has(t.id)) { t.got = true; t.g.visible = false; }
  Sound.R.unlocks = 0; Game.combo = { pts: 0, mult: 1, idle: 0, best: Game.combo.best }; Game.outroPending = -1; Game.sus = 0;
  Game.lastRelayT = Game.playT; Game.idleHintT = 0; Game.inWater = false;
  toastTimer = 0; $('toast').className = 'toast'; radioTimer = 0; $('radio').hidden = true; $('pops').innerHTML = '';
  placeNpcs(W);
  try { const m = +(localStorage.getItem('offbeat.maxWorld') || 1); if (def.n > m) localStorage.setItem('offbeat.maxWorld', String(def.n)); } catch (e) {}
  updateWorldButtons();
  return W;
}
// remembered between visits: the world, its relays, every tape
function saveGame() { if (Game.state !== 'play' || Game.freeRoam) return; try { const t = {}; for (const k in Game.tapeLog) t[k] = [...Game.tapeLog[k]]; localStorage.setItem('offbeat.save', JSON.stringify({ world: Game.worldKey, relays: Game.W.relays.filter(r => r.active).map(r => r.id), tapes: t, score: Game.score, playT: Game.playT, best: Game.combo.best, met: [...Game.met] })); } catch (e) {} }
function readSave() { try { const d = JSON.parse(localStorage.getItem('offbeat.save') || 'null'); return d && WORLDS[d.world] && Array.isArray(d.relays) ? d : null; } catch (e) { return null; } }
const NPCS = ['bolt', 'lull', 'okafor', 'kevin', 'nana', 'glee', 'gary'];
function placeNpcs(W) {
  Game.cast.static.root.visible = Game.cast.static.shadow.visible = false;
  for (const n of NPCS) { const r = Game.cast[n], d = W[n]; r.root.visible = r.shadow.visible = !!d; if (!d) continue; r.root.position.copy(d.pos); r.root.rotation.y = d.yaw; r._pose = d.pose || null; if (r.setSign) r.setSign(d.sign || ''); if (r.toaster) r.toaster.visible = !!d.toaster; r.setMood(d.mood || 'neutral');
    const g = W.groundAt(d.pos.x, d.pos.z, d.pos.y + 0.3, 0); r.shadow.position.set(d.pos.x, g.y + 0.03, d.pos.z); }
}
function hideCast() { for (const n in Game.cast) { const r = Game.cast[n]; if (n === 'juno') continue; r.root.visible = false; if (r.shadow) r.shadow.visible = false; } }
function maxWorld() { try { return +(localStorage.getItem('offbeat.maxWorld') || 1); } catch (e) { return 1; } }
function updateWorldButtons() {
  const m = maxWorld();
  for (const [id, cls, from] of [['titleWorlds', 'ghost', 2], ['pauseWorlds', 'b alt', 1]]) {
    const box = $(id); if (!box) continue; box.innerHTML = '';
    WORLD_ORDER.forEach((k, i) => {
      if (i + 1 < from || i + 1 > m) return;
      const b = document.createElement('button'); b.className = cls; b.textContent = `WORLD ${i + 1} · ${WORLD_LABEL[k]}`;
      b.onclick = () => { Sound.init(); Sound.sfx.click(); $('title').hidden = true; if (Game.state === 'paused') pause(false); if (Game.state === 'title') newGame(); enterWorld(k, true); };
      box.appendChild(b);
    });
  }
}
// load a world and play its arrival scene (if it has one), then skate
function enterWorld(key, withIntro = true) {
  flash('#ffffff');
  Game.cast.juno.spin.rotation.set(0, 0, 0);
  const W = loadWorld(key), def = W.def;
  if (withIntro && def.intro) startScene(def.intro(W), 'intro', () => startPlay(true));
  else startPlay(true);
}
// a generic cutscene runner (story scenes)
function startScene(shots, state, onEnd, onShot) {
  Game.state = state; document.body.classList.remove('playing');
  $('hud').hidden = true; Input.enabled = false; Input.flush();
  toastTimer = 0; $('toast').className = 'toast'; radioTimer = 0; $('radio').hidden = true;
  const p = Game.player; p.vel.set(0, 0, 0); p.mode = 'ground'; p.rail = null;
  const { juno } = Game.cast; juno.spin.rotation.set(0, 0, 0); juno.root.visible = true; hideCast(); Bubbles.clear();
  $('csLayer').hidden = false;
  Game.cs = new Cutscene(shots, Game.cast, Game.W, { onEnd, onShot });
  Game.cs.start();
}
function newGame() { Game.score = 0; Game.playT = 0; Game.tapeLog = {}; Game.combo.best = 0; Game.freeRoam = false; Game.firsts = {}; Game.hint = { i: 0, t: 0, shown: false }; Game.hintsDone = false; Game.met = new Set(); }
function titleTableau() {
  const { juno, bolt, drone } = Game.cast, W = Game.W, A = W.intro.A;
  juno.root.visible = bolt.root.visible = drone.root.visible = true;
  juno.root.position.set(A.x, A.y + W.intro.sitY, A.z); juno.root.rotation.y = Math.PI; juno._pose = 'sit'; juno.spin.rotation.set(0, 0, 0);
  bolt.root.position.set(A.x - 3.4, A.y, A.z + 2.65); bolt.root.rotation.y = 2.3;
  drone.root.position.set(A.x + 6, A.y + 6, A.z - 4);
  Look.wakeAll(V3(0, 0, 0), true);
}

// ---------- no accidental zooming (pinch, double-tap, ctrl+wheel) ----------
function preventZoom() {
  const stop = (e) => e.preventDefault();
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, stop, { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
  let lastEnd = 0;
  document.addEventListener('touchend', (e) => {
    const now = e.timeStamp;
    if (now - lastEnd < 320 && !e.target.closest('input')) e.preventDefault();
    lastEnd = now;
  }, { passive: false });
  document.addEventListener('dblclick', stop, { passive: false });
  window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  window.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].includes(e.key)) e.preventDefault(); });
}
preventZoom();

// ---------- boot ----------
async function boot(data = {}) {
  try { await Promise.race([Promise.all([document.fonts.load(`40px "Dela Gothic One"`), document.fonts.load(`20px "DotGothic16"`), document.fonts.load(`20px "M PLUS Rounded 1c"`)]), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  initRenderer(); Look.init();
  Input.init();
  const cast = Look.pop(() => ({ juno: makeJuno(), bolt: makeBolt(), lull: makeLull(), static: makeStatic(), nana: makeNana(), gary: makeGary(), kevin: makeKevin(), okafor: makeOkafor(), glee: makeGlee() })), juno = cast.juno;
  for (const n in cast) { const r = cast[n]; r.root.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial && !o.material.defines) o.material.defines = { POP: '' }; }); Look.bakeAll(r.root, [r.antTip, ...(r.toaster ? [r.toaster.tip, r.toaster.lever] : [])].filter(Boolean)); Look.shadows(r.root); r.root.visible = r.shadow.visible = n === 'juno'; G.scene.add(r.root, r.shadow); }
  const csDrone = Look.pop(() => new Drone(droneFaces())); Look.bakeAll(csDrone.root); G.scene.add(csDrone.root); csDrone.root.visible = false;
  Portrait.shoot('BOLT', cast.bolt, '#6a3df0'); Portrait.shoot('GARY', cast.gary, '#ff7a2f'); Portrait.shoot('KEVIN', cast.kevin, '#8fc8b8');
  Game.cast = Object.assign(cast, { drone: csDrone });
  Game.fx = new Particles(G.scene, 600);
  Game.player = new Player({ spawn: V3(), spawnYaw: 0, boxes: [], ramps: [], rails: [], pads: [], groundAt: () => ({ y: 0 }) }, juno, Game.fx, hooks);
  Game.cam = new CamRig(G.camera, null);
  Game.restore = data.relays && data.world ? data : readSave();
  loadWorld('park');
  titleTableau();
  bindUI();
  Game.state = 'title';
  $('loading').hidden = true; $('title').hidden = false;
  try { if (localStorage.getItem('offbeat.introSeen')) $('btnSkipIntro').hidden = false; } catch (e) {}
  if (Game.restore) { $('btnContinue').hidden = false; $('btnContinue').textContent = `CONTINUE · WORLD ${WORLDS[Game.restore.world].n}`; }
  Game.last = performance.now();
  requestAnimationFrame(loop);
  window.claude?.hot?.snapshot?.(() => ({ world: Game.worldKey, state: Game.state === 'play' ? 'play' : 'title', relays: Game.W.relays.filter(r => r.active).map(r => r.id), tapes: Game.W.tapes.filter(t => t.got).map(t => t.id), score: Game.score, pos: Game.player.pos.toArray(), yaw: Game.player.yaw }));
}

function bindUI() {
  const go = (fn) => { Sound.init(); Sound.sfx.click(); $('title').hidden = true; fn(); };
  $('btnPlay').onclick = () => go(() => { newGame(); if (Game.worldKey !== 'park') loadWorld('park'); startIntro(); });
  $('btnSkipIntro').onclick = () => go(() => { newGame(); if (Game.worldKey !== 'park') loadWorld('park'); startPlay(true); });
  $('btnContinue').onclick = () => go(() => { newGame(); applyRestore(Game.restore); startPlay(true, !!(Game.restore.pos || Game.restore.relays.length)); });
  $('csLayer').addEventListener('pointerdown', (e) => { if (e.target.id === 'skipBtn') return; Game.cs && Game.cs.advance(); });
  $('skipBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); Game.cs && Game.cs.skip(); });
  window.addEventListener('keydown', (e) => {
    if ((Game.state === 'intro' || Game.state === 'outro') && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); Game.cs && Game.cs.advance(); }
    if (e.code === 'Escape' || e.code === 'KeyP') { if (Game.state === 'play') pause(true); else if (Game.state === 'paused') pause(false); }
  });
  $('btnPause').onclick = () => pause(true);
  $('btnResume').onclick = () => pause(false);
  $('btnRestart').onclick = () => { pause(false); enterWorld(Game.worldKey, false); };
  $('btnReplayIntro').onclick = () => { pause(false); newGame(); loadWorld('park'); startIntro(); };
  $('vol').oninput = (e) => Sound.setVolume(+e.target.value / 100, null);
  $('btnKeep').onclick = () => { $('end').hidden = true; Game.freeRoam = true; if (Game.worldKey !== 'park') loadWorld('park'); startPlay(true, false); };
  $('btnLook').onclick = () => { Look.setQuality((Look.quality + 2) % 3); Game.lookChosen = true; lookLabel(); }; lookLabel();
  $('btnAgain').onclick = () => { $('end').hidden = true; newGame(); loadWorld('park'); startIntro(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && Game.state === 'play') pause(true); });
  if (U.isTouch) document.body.classList.add('touch');
}

function lookLabel() { $('btnLook').textContent = 'GRAPHICS: ' + ['PLAIN', 'LIGHT', 'FULL'][Look.quality]; }
function applyRestore(d) {
  if (!d) return; if (d.tapes && !Array.isArray(d.tapes)) for (const k in d.tapes) Game.tapeLog[k] = new Set(d.tapes[k]);
  loadWorld(d.world); let last = null;
  for (const r of Game.W.relays) if (d.relays.includes(r.id)) { activateRelay(r, true); last = r; }
  if (Array.isArray(d.tapes)) for (const t of Game.W.tapes) if (d.tapes.includes(t.id)) { t.got = true; t.g.visible = false; (Game.tapeLog[Game.worldKey] ||= new Set()).add(t.id); }
  Game.score = d.score || 0; Game.playT = d.playT || 0; Game.lastRelayT = Game.playT; if (d.best) Game.combo.best = d.best; for (const m of d.met || []) Game.met.add(m); const p = Game.player;
  if (d.pos) { p.pos.fromArray(d.pos); p.yaw = d.yaw || 0; p.lastSafe.copy(p.pos); }
  else if (last) { p.pos.copy(last.pos).add(V3(1.8, 0.2, 1.8)); const g = Game.W.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.6, 0.2); if (Math.abs(g.y - last.pos.y) > 0.6) p.pos.copy(Game.W.spawn); else p.pos.y = g.y; p.lastSafe.copy(p.pos); p.setCheckpoint(p.pos, p.yaw); }
}

function startIntro() {
  Look.resetWake(); startScene(introShots(Game.W), 'intro', () => { try { localStorage.setItem('offbeat.introSeen', '1'); } catch (e) {} startPlay(false); });
}

function startPlay(skipped, keepState) {
  const { juno, drone } = Game.cast, W = Game.W, def = W.def;
  $('csLayer').hidden = true; $('dlg').hidden = true; $('choice').hidden = true; Game.cs = null;
  hideCast(); juno.setMood('neutral'); placeNpcs(W); W.engineStop = W.engineFree = false;
  if (Game.freeRoam) { for (const r of W.relays) activateRelay(r, true); Look.resetWake(); Look.wakeAll(V3(0, 0, 0), true); } else if (!W.relaysOn()) Look.resetWake();
  const p = Game.player;
  if (!keepState) {
    if (!skipped) {
      const A = W.intro.A; p.pos.set(A.x + 0.2, A.y, A.z + 1.25);
      const r0 = W.relays[0].pos; p.yaw = Math.atan2(r0.x - p.pos.x, r0.z - p.pos.z);
    } else { p.pos.copy(W.spawn); p.yaw = W.spawnYaw; }
    p.vel.set(0, 0, 0); p.mode = 'ground'; p.lastSafe.copy(p.pos); p.setCheckpoint(p.pos, p.yaw);
  }
  Game.state = 'play'; Input.enabled = true; Input.flush();
  $('hud').hidden = false; document.body.classList.add('playing');
  if (Sound.song !== W.song) Sound.play(W.song);
  Sound.R.unlocks = W.relaysOn();
  Game.cam.snap(p); Game.cam.yaw = p.yaw;
  Game.lastRelayT = Game.playT;
  if (!def.hints) { Game.hint.i = HINTS.length; $('hint').classList.remove('show'); }
  else if (!Game.hintsDone && Game.hint.i >= HINTS.length) Game.hint = { i: 0, t: 0, shown: false };
  if (!keepState) {
    titleCard('WORLD ' + def.n, W.name);
  }
  updateCounters(); saveGame();
}
function titleCard(a, b) {
  const c = $('card'); c.hidden = false; $('cardA').textContent = a; $('cardB').textContent = b;
  c.classList.remove('go'); void c.offsetWidth; c.classList.add('go');
  setTimeout(() => { c.hidden = true; }, 3200);
}
function pause(on) {
  if (on && Game.state === 'play') { Game.state = 'paused'; $('pause').hidden = false; Input.enabled = false; Sound.suspend(true); $('vol').value = Math.round(Sound.vol * 100); updateWorldButtons(); }
  else if (!on && Game.state === 'paused') { Game.state = 'play'; $('pause').hidden = true; Input.enabled = true; Input.flush(); Sound.suspend(false); Game.last = performance.now(); }
}

function activateRelay(r, silent = false) {
  if (r.active) return;
  r.active = true;
  const n = Game.W.relaysOn();
  Sound.R.unlocks = n;
  r.beam.material.color.set(0xff2e88); r.beam.material.opacity = 0.35;
  const all = n === Game.W.relays.length; if (all) Look.wakeAll(r.pos, silent); else Look.wake(r.pos, (Game.W.def.wake || 50) * (r.wake || 1), silent);
  if (silent) return;
  Sound.sfx.relay();
  Game.fx.burst(V3().copy(r.pos).add(V3(0, 3.5, 0)), 40, ['#ff2e88', '#ffd23f', '#19d3ff', '#c6ff3d', '#ffffff'], 9, 1.2, 6);
  flash('#ffd23f');
  Game.player.setCheckpoint(V3().copy(r.pos).add(V3(1.8, 0, 1.8)), Game.player.yaw);
  addStyle(1000, true);
  const def = Game.W.def, [inst, line, by] = def.lines[n - 1], one = (Game.W.objName || 'RELAYS').replace(/S$/, '');
  toast(`<b>${one} ${n}/5 ONLINE</b><span>${n < 5 ? inst : (def.done || 'THE WHOLE CITY CAN HEAR IT')}</span>`, 'relay');
  if (n < 5) setTimeout(() => { if (Game.state === 'play') radio(line, by); }, 1300);
  Game.lastRelayT = Game.playT;
  if (n === 5 && !Game.freeRoam) Game.outroPending = 3.4;
  updateCounters(); saveGame();
}
function collectTape(t) {
  t.got = true; t.g.visible = false;
  (Game.tapeLog[Game.worldKey] ||= new Set()).add(t.id);
  Sound.sfx.tape(); addStyle(500, true);
  Game.fx.burst(t.pos.clone(), 26, ['#ffd23f', '#fff6c8', '#ff7a2f'], 6, 0.9, 5);
  const [name, text, reply, by] = SCRIPT[Game.worldKey].tapes[t.id - 1], dur = Math.max(6, 2.5 + text.length * 0.055);
  toast(`<i>TAPE ${Game.W.tapesGot()}/5</i><b>${name}</b><span>${rich(text)}</span>`, 'tape', dur);
  if (reply) setTimeout(() => { if (Game.state === 'play') radio(reply, by); }, dur * 800);
  updateCounters(); saveGame();
}
function updateCounters() {
  const n = Game.W.relaysOn();
  [...$('relayIcons').children].forEach((el, i) => el.classList.toggle('on', i < n));
  $('relayN').textContent = `${n}/5`;
  $('relayLabel').textContent = Game.W.objName || 'RELAYS';
  $('tapeN').textContent = `${Game.W.tapesGot()}/5`;
}

function startOutro() {
  const p = Game.player, W = Game.W, def = W.def;
  let R = W.relays[0].pos, bd = 1e9;
  for (const r of W.relays) { const d = r.pos.distanceTo(p.pos); if (d < bd) { bd = d; R = r.pos; } }
  const J = p.pos.clone();
  startScene(def.outro(R, J, W), 'outro', () => { if (def.next) nextWorld(def.next); else showEnd(); },
    (s) => { if (s.onEnter === 'wink' && Game.W.tower) Game.W.tower.winkT = 0; });
}
function nextWorld(key) { enterWorld(key, true); }
function showEnd() {
  Game.state = 'end'; $('csLayer').hidden = true; $('dlg').hidden = true; hideCast(); Game.cast.juno.root.visible = false; placeNpcs(Game.W); Sound.play('park'); Sound.R.unlocks = 5;
  const mins = Math.floor(Game.playT / 60), secs = Math.floor(Game.playT % 60); bankCombo(); try { localStorage.removeItem('offbeat.save'); } catch (e) {}
  let tapes = 0; for (const k in Game.tapeLog) tapes += Game.tapeLog[k].size; let folk = 0; for (const k in SCRIPT) folk += Object.keys(SCRIPT[k].talk).length;
  $('endStats').innerHTML = [['GOLDEN TAPES', `${tapes}/25`], ['PEOPLE MET', `${Math.min(folk, Game.met.size)}/${folk}`], ['STYLE', fmt(Game.score)], ['BEST MULTIPLIER', `×${Game.combo.best}`], ['TIME', `${mins}:${String(secs).padStart(2, '0')}`]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('endNote').innerHTML = tapes >= 25 ? 'You found all twenty-five tapes. Nana has listened to them twice. She says the saxophone is *“not excessive”*.'.replace(/\*(.*?)\*/g, '<em>$1</em>') : `There ${25 - tapes === 1 ? 'is one tape' : `are ${25 - tapes} tapes`} still out there, and most of them know something you don’t.`;
  $('end').hidden = false;
}

// ---------- per-frame world logic ----------
function updateWorld(dt, bi) {
  const W = Game.W, p = Game.player;
  const kick = Math.exp(-bi.phase * 7);
  // relays
  for (const r of W.relays) {
    r.t += dt;
    if (r.active) {
      r.dishG.rotation.y += dt * 1.6;
      r.bulb.material.color.setHSL((r.t * 0.4) % 1, 1, 0.6);
      r.beam.material.color.set(bi.inBar % 2 ? 0xff2e88 : 0xffd23f);
      r.beam.material.opacity = 0.18 + kick * 0.25;
      r.beam.scale.set(1 + kick * 0.5, 1, 1 + kick * 0.5);
      r.cone.scale.setScalar(1 + kick * 0.25);
      r.rings.forEach((ring, i) => { const ph = (bi.phase + i * 0.5) % 1; ring.scale.setScalar(1 + ph * 4); ring.material.opacity = (1 - ph) * 0.8; });
    } else {
      r.dishG.rotation.y = Math.sin(r.t * 0.7) * 0.4;
      r.bulb.material.color.set(bi.phase < 0.2 ? 0xff2244 : 0x441018);
      r.beam.material.color.set(0xbfe9ff);
      r.beam.material.opacity = 0.1 + (Math.random() < 0.06 ? 0 : 0.08) + Math.sin(r.t * 3) * 0.03;
      r.rings.forEach(ring => ring.material.opacity = 0);
      if (Game.state === 'play' && Math.hypot(p.pos.x - r.pos.x, p.pos.z - r.pos.z) < 1.9 && Math.abs(p.pos.y - r.pos.y) < 2.6) activateRelay(r);
    }
  }
  // tapes
  for (const t of W.tapes) {
    if (t.got) continue;
    t.t += dt; t.g.rotation.y += dt * 2.2; t.body.position.y = Math.sin(t.t * 2) * 0.12;
    t.glow.scale.setScalar(1 + kick * 0.3);
    if (Game.state === 'play' && p.pos.distanceTo(t.pos) < 1.45 || (Game.state === 'play' && V3(p.pos.x, p.pos.y + 0.9, p.pos.z).distanceTo(t.pos) < 1.3)) collectTape(t);
  }
  // pads
  for (const pd of W.pads) {
    pd.cone.scale.set(1, 1 + kick * 1.6, 1); pd.cap.position.y = 0.25 + kick * 0.18;
    const s = 1 + (1 - bi.phase) * 0.9; pd.ring.scale.setScalar(s);
    pd.ring.material.opacity = 0.35 + bi.phase * 0.65;
    pd.ring.material.color.set(bi.phase > 0.75 || bi.phase < 0.12 ? 0xffd23f : 0xff2e88);
  }
  // drones
  let inAny = false;
  for (const d of W.drones) {
    d.dr.update(dt);
    d.s = (d.s + d.speed * dt) % d.L;
    let seg = d.segs[0]; for (const sg of d.segs) if (d.s >= sg.s0 && d.s < sg.s0 + sg.len) seg = sg;
    const pos = V3().copy(seg.a).lerp(seg.b, (d.s - seg.s0) / seg.len);
    d.dr.root.position.copy(pos);
    const g = W.groundAt(pos.x, pos.z, pos.y - 1.2, 0).y;
    d.ground = g;
    const rad = d.radius * (1 + kick * 0.18);
    d.spot.position.set(pos.x, g + 0.05, pos.z); d.spot.scale.setScalar(rad / d.radius);
    d.cone.scale.set(rad / d.radius, (pos.y - g) / 4, rad / d.radius); d.cone.position.y = -(pos.y - g) / 2;
    const dx = p.pos.x - pos.x, dz = p.pos.z - pos.z, dist = Math.hypot(dx, dz);
    d.inLight = Game.state === 'play' && dist < rad && p.pos.y > g - 1 && p.pos.y < g + 3.5;
    if (d.vibe > 0) {
      d.vibe -= dt; d.spot.material.color.set(0xff8fc8); d.cone.material.color.set(0xff8fc8);
      d.dr.root.rotation.y += dt * 4;
      if (d.vibe <= 0) d.dr.setMood('happy');
    } else {
      const faceYaw = dist < 14 ? Math.atan2(dx, dz) : Math.atan2(seg.b.x - seg.a.x, seg.b.z - seg.a.z);
      d.dr.root.rotation.y = U.angDamp(d.dr.root.rotation.y, faceYaw, 4, dt);
      if (d.inLight) {
        inAny = true;
        d.dr.setMood(Game.sus > 0.55 ? 'alert' : 'sus');
        d.spot.material.color.set(0xff6b7a); d.cone.material.color.set(0xff6b7a);
        d.talkT -= dt;
        if (d.talkT <= 0) { d.talkT = 6; Sound.sfx.drone('alert'); if (!Game.firsts.spotted) { Game.firsts.spotted = true; radio(Game.W.def.voice === 'BOLT' ? 'It’s seen you! Do something on the beat, in the light. They can’t *help* themselves.' : 'Spotted! Do a trick on the beat, right in its light. They can’t *help* themselves!'); } else pop(plain(pickOne(p.mode === 'grind' ? DRONE_GRIND : DRONE_LINES)), 'ministry'); }
      } else {
        d.dr.setMood('happy'); d.talkT = Math.min(d.talkT, 0.5);
        d.spot.material.color.set(0xbff4ff); d.cone.material.color.set(0xbff4ff);
      }
    }
  }
  if (Game.state === 'play') {
    Game.sus = inAny ? Math.min(1, Game.sus + dt * 0.5) : Math.max(0, Game.sus - dt * 0.35);
    if (Game.sus >= 1) {
      Game.sus = 0; dropCombo('COMBO CONFISCATED');
      p.respawn(true); Game.cam.snap(p); flash('#8ff0c8'); Sound.sfx.drone('chime');
      { const [a, b] = pickOne(NOTICES.re); toast(`<b>${a}</b><span>${b}</span>`, 'ministry', 4.5); }
    }
  }
  // Smile Tower watches
  const T = W.tower;
  if (T) {
    T.t += dt;
    const hp = V3(); T.head.getWorldPosition(hp);
    const tgt = Game.state === 'title' ? G.camera.position : p.pos;
    T.head.rotation.y = U.angDamp(T.head.rotation.y, Math.atan2(tgt.x - hp.x, tgt.z - hp.z), 1.5, dt);
    T.acc = (T.acc || 0) + dt;
    if (T.winkT !== undefined) { T.winkT += dt; T.wink = T.winkT < 1.6 ? 0 : T.winkT < 2.0 ? (T.winkT - 1.6) / 0.4 : T.winkT < 2.5 ? 1 : Math.max(0, 1 - (T.winkT - 2.5) / 0.3); if (T.winkT > 3) T.winkT = undefined; }
    if (T.acc > 0.1) { T.acc = 0; const look = [Math.sin(T.t * 0.5) * 0.3, U.clamp((tgt.y - hp.y) / 300, -1, 1) * -0.8 + 0.4]; T.faceC.redraw(look, T.wink || 0, kick); }
  }
  // fountain jets pulse with the kick
  if (W.fountain) {
    W.fountain.acc = (W.fountain.acc || 0) + dt;
    const burst = bi.playing && bi.phase < 0.06 && !W.fountain.fired;
    if (bi.phase > 0.5) W.fountain.fired = false;
    for (const j of W.fountain.jets) {
      if (W.fountain.acc > 0.05) Game.fx.emit(j, _wv.set(-j.x * 0.25 + (Math.random() - 0.5) * 0.4, 5.5 + Math.random(), -j.z * 0.25 + (Math.random() - 0.5) * 0.4), Math.random() < 0.5 ? '#bfe9ff' : '#ffffff', 0.9, 11);
      if (burst) for (let k = 0; k < 4; k++) Game.fx.emit(j, _wv.set(-j.x * 0.35 + (Math.random() - 0.5), 8 + Math.random() * 2, -j.z * 0.35 + (Math.random() - 0.5)), '#ffffff', 1.1, 11);
    }
    if (burst) W.fountain.fired = true;
    if (W.fountain.acc > 0.05) W.fountain.acc = 0;
  }
  // water: splash and drag
  if (Game.state === 'play') {
    let wet = false;
    for (const w of W.waters) {
      if (!(p.pos.x > w.x0 && p.pos.x < w.x1 && p.pos.z > w.z0 && p.pos.z < w.z1)) continue;
      if (w.deep && p.pos.y < w.y - 0.4) {
        Sound.sfx.splash(1.3); Game.fx.burst(V3(p.pos.x, w.y + 0.1, p.pos.z), 24, ['#bfe9ff', '#ffffff'], 6, 0.8, 10);
        dropCombo('COMBO SOAKED'); p.respawn(false); Game.cam.snap(p); flash('#8ff0c8');
        toast(W.deepMsg || `<b>${NOTICES.soaked[0]}</b><span>${NOTICES.soaked[1]}</span>`, 'ministry', 3.5);
        break;
      }
      if (p.pos.y <= w.y + 0.05 && p.mode === 'ground') { wet = w; break; }
    }
    if (wet) {
      const sp = p.speed;
      if (sp > 9) { p.vel.x *= 9 / sp; p.vel.z *= 9 / sp; }
      if (sp > 1 && Math.random() < 0.7) Game.fx.emit(_wv2.set(p.pos.x, wet.y + 0.05, p.pos.z), _wv.set((Math.random() - 0.5) * 3, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 3), '#bfe9ff', 0.5, 12);
      if (!Game.inWater) {
        Sound.sfx.splash(Math.min(1.2, 0.4 + sp / 12)); pop('SPLASH!', 'good');
        Game.fx.burst(V3(p.pos.x, wet.y + 0.1, p.pos.z), 14, ['#bfe9ff', '#ffffff'], 4, 0.6, 10);
        if (!Game.firsts.wet) { Game.firsts.wet = true; setTimeout(() => pop('SWIMMING IS A PRIVILEGE.', 'ministry'), 700); }
      }
    }
    Game.inWater = !!wet;
  }
  W.sky.material.uniforms.uT.value += dt;
}
const _wv = V3(), _wv2 = V3();

// ---------- HUD per frame ----------
function updateHUD(dt, bi) {
  const c = Game.combo;
  const cb = $('combo');
  if (c.pts > 0) { cb.hidden = false; $('comboMult').textContent = '×' + c.mult; $('comboPts').textContent = fmt(c.pts); cb.classList.toggle('hot', c.mult >= 5); }
  else cb.hidden = true;
  $('score').textContent = fmt(Game.score);
  // beat ring on trick button + dots
  const s = 1 + (1 - bi.phase) * 0.85;
  const ring = $('trickRing'); ring.style.transform = `scale(${s.toFixed(3)})`; ring.style.opacity = (0.25 + bi.phase * 0.75).toFixed(2);
  const ring2 = $('jumpRing'); ring2.style.transform = `scale(${s.toFixed(3)})`; ring2.style.opacity = (0.15 + bi.phase * 0.6).toFixed(2);
  const onb = bi.phase < 0.12 || bi.phase > 0.9;
  $('btnTrick').classList.toggle('beat', onb); $('btnJump').classList.toggle('beat', onb);
  const dots = $('beatdots').children;
  for (let i = 0; i < 4; i++) dots[i].classList.toggle('on', i === bi.inBar && bi.phase < 0.5);
  $('deskRing').style.transform = `scale(${s.toFixed(3)})`;
  $('vignette').style.opacity = (bi.inBar === 0 ? 1 : 0.45) * Math.exp(-bi.phase * 6) * (0.3 + Game.W.relaysOn() * 0.1);
  // suspicion
  const sus = $('sus'); sus.hidden = Game.sus < 0.02; $('susFill').style.width = (Game.sus * 100).toFixed(0) + '%';
  // toast / radio timers
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').className = 'toast'; }
  if (radioTimer > 0) {
    radioTimer -= dt; radioTalk -= dt;
    Game.radioAcc = (Game.radioAcc || 0) + dt;
    if (Game.radioAcc > 1 / 12) { Game.radioAcc = 0; const cx = $('radioFace').getContext('2d'); Portrait.draw(cx, 160, 120, radioWho, performance.now() / 1000, radioTalk > 0); }
    if (radioTimer <= 0) $('radio').hidden = true;
  }
  // tutorial hints
  const H = Game.hint;
  if (H.i >= HINTS.length && Game.W.def.hints) Game.hintsDone = true;
  if (H.i < HINTS.length) {
    H.t += dt;
    const h = HINTS[H.i];
    if (!H.shown && H.t > (H.i === 0 ? 3.2 : 0.8)) { H.shown = true; $('hint').textContent = U.isTouch ? h.touch : h.key; $('hint').classList.add('show'); H.t = 0; }
    if (H.shown && (h.done(Game) || H.t > 11)) { $('hint').classList.remove('show'); H.i++; H.shown = false; H.t = 0; }
  }
}

// ---------- main loop ----------
function loop(now) {
  requestAnimationFrame(loop);
  let dt = (now - Game.last) / 1000; Game.last = now;
  if (dt > 0.1) dt = 0.1; if (dt <= 0) dt = 0.001;
  Game.t += dt;
  const bi = Sound.beat();
  const p = Game.player;
  if (Game.state === 'play') {
    Game.playT += dt; Game.hazardCD = Math.max(0, (Game.hazardCD || 0) - dt);
    Input.poll();
    if (Math.abs(Input.move.x) + Math.abs(Input.move.y) > 0.2 || Input.kbActive) Game.firsts.moved = true;
    p.update(dt, Game.cam.yaw, now);
    Game.cam.update(dt, p);
    p.syncRig(dt, bi.phase);
    // combo banking: settle after a calm moment on the ground
    const c = Game.combo;
    if (p.mode === 'ground') { c.idle += dt; if (c.idle > 2.2) bankCombo(); } else c.idle = 0;
    // DJ nudges if stuck
    Game.idleHintT += dt;
    if (Game.playT - Game.lastRelayT > 80 && Game.idleHintT > 80) {
      Game.idleHintT = 0;
      let best = null, bd = 1e9; for (const r of Game.W.relays) if (!r.active) { const d = r.pos.distanceTo(p.pos); if (d < bd) { bd = d; best = r; } }
      if (best) radio(best.hint);
    }
    if (Game.outroPending > 0) { Game.outroPending -= dt; if (Game.outroPending <= 0) { Game.outroPending = -1; bankCombo(); startOutro(); } }
    Sound.update(dt, { speed: p.speed, grinding: p.mode === 'grind', air: p.mode === 'air' && p.airTime > 0.25, airTime: p.airTime, combo: Game.combo.mult - 1, hype: Game.combo.mult >= 4 ? 1 : 0, grounded: p.mode === 'ground', muffle: 0 });
    for (const k of NPCS) {
      const bo = Game.cast[k]; if (!bo.root.visible) continue; const d = Math.hypot(p.pos.x - bo.root.position.x, p.pos.z - bo.root.position.z), near = d < 7, up = Look.isAwake(bo.root.position);
      if (d > 90) continue; const pose = bo._pose || (k === 'okafor' ? (up ? 'dance' : 'stand') : near ? { bolt: 'wave', lull: 'point' }[k] || 'wave' : 'armsCross'), sits = pose === 'sit'; if (k === 'okafor') bo.setMood(up ? 'mega' : 'neutral');
      if (near && !sits && pose !== 'dance') bo.root.rotation.y = U.angDamp(bo.root.rotation.y, Math.atan2(p.pos.x - bo.root.position.x, p.pos.z - bo.root.position.z), 3, dt);
      const t = bo.poseTarget(pose === 'hum' ? 'stand' : pose); if (pose === 'dance') { const q = Math.sin(bi.b * Math.PI); t.hipY -= 0.06 * Math.abs(q); t.twist = q * 0.35; t.aL[0] += q * 0.5; t.aR[0] -= q * 0.5; bo.root.rotation.y += dt * 0.5; } bo.update(dt, t, { rock: 0.03 });
    }
    updateHUD(dt, bi);
  } else if (Game.state === 'intro' || Game.state === 'outro') {
    Game.cs && Game.cs.update(dt);
    Sound.update(dt, { speed: 16, grinding: false, air: false, airTime: 0, grounded: false, combo: 0, hype: 0 });
  } else if (Game.state === 'title' || Game.state === 'end') {
    const a = Game.t * 0.05, O = Game.W.orbit;
    if (O) { G.camera.position.set(O.x + Math.cos(a) * O.r, O.y + O.h + Math.sin(Game.t * 0.2) * 2, O.z + Math.sin(a) * O.r); G.camera.lookAt(O.x, O.y + O.look, O.z); }
    else {
      const A = Game.W.intro.A, cx = A.x - 4, cz = A.z - 2, R = Game.worldKey === 'park' ? 40 : 34;
      G.camera.position.set(cx + Math.cos(a) * R, A.y + 15 + Math.sin(Game.t * 0.2) * 2, cz + 8 + Math.sin(a) * R);
      G.camera.lookAt(cx, A.y + 3, cz);
    }
    const { juno, bolt, drone } = Game.cast;
    if (Game.state === 'end') for (const k of NPCS) { const r = Game.cast[k]; if (r.root.visible) r.update(dt, r.poseTarget(k === 'okafor' ? 'dance' : r._pose || 'stand'), { rock: 0.03 }); }
    if (Game.state === 'title') { juno.update(dt, juno.poseTarget('sit'), { rock: 0.03 }); bolt.update(dt, bolt.poseTarget('armsCross'), { rock: 0.03 }); drone.update(dt); drone.root.position.y = Game.W.intro.A.y + 6 + Math.sin(Game.t) * 0.3; }
    if (Game.state === 'end') { Sound.update(dt, { speed: 16, grinding: false, air: false, airTime: 0, grounded: false, combo: 0, hype: 0 }); }
  }
  if (Game.state !== 'paused') {
    for (const d of Game.W.dyn) d.update(dt, bi);
    updateWorld(dt, bi);
    if (Game.W.crowd) Game.W.crowd.update(dt, bi, p); Bubbles.update(dt);
    Game.fx.update(dt);
  }
  // keep the shadow + rig in sync while cutscene drives the player rig
  Look.update(dt, bi); Look.render();
  // adaptive resolution
  Game.dprAcc += dt; Game.dprN++;
  if (Game.dprN >= 90) {
    const avg = Game.dprAcc / Game.dprN; Game.dprAcc = 0; Game.dprN = 0;
    if (avg > 0.034 && G.dpr <= 1.25 && !Game.lookChosen && Look.easeOff()) lookLabel();
    else if (avg > 0.024 && G.dpr > 1) { G.dpr = Math.max(1, G.dpr - 0.25); G.renderer.setPixelRatio(G.dpr); onResize(); }
    else if (avg < 0.0135 && G.dpr < G.dprMax) { G.dpr = Math.min(G.dprMax, G.dpr + 0.25); G.renderer.setPixelRatio(G.dpr); onResize(); }
  }
}

function start(data) { boot(data || {}).catch(e => { console.error(e); const l = $('loading'); l.hidden = false; l.textContent = 'Something broke while loading: ' + e.message; }); }
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});

// debug helper for tests: render the current world from straight above
window.debugTopDown = (x0, z0, x1, z1, px = 1600, clipY = null) => {
  G.renderer.clippingPlanes = clipY !== null ? [new THREE.Plane(V3(0, -1, 0), clipY)] : [];
  const W = Game.W, cam = new THREE.OrthographicCamera(x0, x1, -z0, -z1, 1, 2000);
  cam.position.set(0, 600, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
  const fog = G.scene.fog; G.scene.fog = null; if (W.sky) W.sky.visible = false;
  const w = px, h = Math.round(px * (z1 - z0) / (x1 - x0));
  G.renderer.setPixelRatio(1); G.renderer.setSize(w, h, false);
  G.renderer.render(G.scene, cam);
  const url = G.renderer.domElement.toDataURL('image/png');
  G.scene.fog = fog; if (W.sky) W.sky.visible = true; G.renderer.clippingPlanes = []; onResize();
  return url;
};
