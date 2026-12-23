// ============================================================
//  CUTSCENES — tap to advance; camera & actors move between lines,
//  then the camera leans in slowly while you read. Some scenes ask you
//  to choose. *word* in a line is stressed.
// ============================================================
const SPEAKERS = {
  JUNO: { cls: 'juno', pitch: 720, actor: 'juno' },
  BOLT: { cls: 'bolt', pitch: 430, actor: 'bolt' },
  'BOLT · RADIO': { cls: 'bolt radio', pitch: 430, face: 'BOLT' },
  'BOLT · TOASTER': { cls: 'bolt radio', pitch: 450, face: 'BOLT' },
  'DJ STATIC': { cls: 'dj', pitch: 300, screen: true },
  'DJ STATIC · RADIO': { cls: 'dj radio', pitch: 300, face: 'DJ STATIC' },
  'DJ STATIC · LIVE': { cls: 'dj', pitch: 300, actor: 'static' },
  GARY: { cls: 'gary', pitch: 290, actor: 'gary' },
  'GARY · RADIO': { cls: 'gary radio', pitch: 290, face: 'GARY' },
  'GARY · ON AIR': { cls: 'gary', pitch: 290, screen: true },
  NANA: { cls: 'nana', pitch: 560, actor: 'nana' },
  KEVIN: { cls: 'kevin', pitch: 190, actor: 'kevin', slow: true },
  'KEVIN, 34': { cls: 'kevin', pitch: 190, screen: true, slow: true },
  'MRS. OKAFOR': { cls: 'okafor', pitch: 520, actor: 'okafor' },
  'MINISTER GLEE': { cls: 'ministry', pitch: 520, screen: true },
  GLEE: { cls: 'glee', pitch: 380, actor: 'glee' },
  'SMILE DRONE': { cls: 'drone', pitch: 660, actor: 'drone' },
  ANNOUNCEMENT: { cls: 'drone', pitch: 660 },
  LULL: { cls: 'lull', pitch: 1500, actor: 'lull', sign: true },
  'LULL, OUT LOUD': { cls: 'voice', pitch: 660, actor: 'lull' },
  GNN: { cls: 'ministry gnn', pitch: 560, screen: true },
  SCREEN: { cls: 'screen', pitch: 160 },
  TAPE: { cls: 'screen', pitch: 160 },
  '': { cls: 'narr', pitch: 600 }
};

class Cutscene {
  constructor(shots, cast, world, { onEnd, onShot } = {}) {
    this.shots = shots; this.cast = cast; this.W = world; this.onEnd = onEnd; this.onShot = onShot;
    this.i = -1; this.phase = 'idle'; this.t = 0; this.typed = 0; this.done = false; this.readT = 0;
    this.camFrom = V3(); this.camTo = V3(); this.lookFrom = V3(); this.lookTo = V3(); this.look = V3(); this.taken = new Set();
    this.actorFrom = {}; this.scr = world.screen; this.shakeT = 0;
    this.dlg = $('dlg'); this.who = $('dlgWho'); this.txt = $('dlgText'); this.faceC = $('dlgFace'); $('choice').hidden = true;
  }
  start() { const cam = G.camera; this.look.copy(cam.position).add(cam.getWorldDirection(V3()).multiplyScalar(10)); this.next(true); }
  actorState(name) { const a = this.cast[name]; return { pos: a.root.position.clone(), yaw: a.root.rotation.y }; }
  next(first = false) {
    this.i++; if (this.i >= this.shots.length) return this.finish();
    const s = this.shots[this.i], cam = G.camera; this.phase = 'move'; this.t = 0; this.readT = 0;
    this.dur = s.cut || first && s.cut ? 0 : (s.move ?? 1.0);
    if (s.world) { s.world(this); this.scr = this.W.screen; }
    this.camFrom.copy(cam.position); this.lookFrom.copy(this.look);
    if (s.cam) { this.camTo.set(...s.cam); this.lookTo.set(...s.look); if (s.safe) this.pullIn(this.lookTo, this.camTo); } else { this.camTo.copy(cam.position); this.lookTo.copy(this.look); this.dur = Math.min(this.dur, 0.45); }
    this.actorFrom = {}; for (const n in (s.actors || {})) if (this.cast[n]) this.actorFrom[n] = this.actorState(n);
    this.hideBox();
    if (s.music) { if (s.music === 'stop') Sound.stop(); else if (Sound.song !== s.music || !Sound.beat().playing) Sound.play(s.music); }
    if (s.sfx) [].concat(s.sfx).forEach(k => Sound.sfx[k] && Sound.sfx[k]());
    if (s.scr !== undefined) this.scr = (s.scr && this.W.screens && this.W.screens[s.scr]) || this.W.screen;
    if (s.screen && this.scr) Object.assign(this.scr.st, { talking: false, wink: false, gov: false, bare: false }, s.screen);
    if (s.props) for (const k in s.props) { const P = this.W.props && this.W.props[k]; if (P) P.visible = s.props[k]; }
    if (s.shake) this.shakeT = s.shake; if (s.flash) flash(s.flash);
    for (const n in (s.actors || {})) {
      const a = s.actors[n], A = this.cast[n]; if (!A) continue;
      if (a.visible !== undefined) { A.root.visible = a.visible; if (A.shadow) A.shadow.visible = a.visible; }
      if (A.setMood && a.mood) A.setMood(a.mood); if (a.sign !== undefined && A.setSign) A.setSign(a.sign); if (a.toaster !== undefined && A.toaster) A.toaster.visible = a.toaster;
      A._pose = a.pose || A._pose || 'stand'; A._skate = !!a.skate; if (s.cut || this.dur === 0) this.place(A, a);
    }
    if (s.do) s.do(this);
    this.onShot && this.onShot(s, this.i);
  }
  place(A, a) { if (a.pos) A.root.position.set(...a.pos); if (a.yaw !== undefined) A.root.rotation.y = a.yaw; }
  // keep walls out of the way: bring the camera in along its own line of sight
  pullIn(look, cam) { const d = V3().subVectors(cam, look), L = d.length(); d.normalize(); let best = L; const q = []; this.W.near(Math.min(look.x, cam.x) - 1, Math.min(look.z, cam.z) - 1, Math.max(look.x, cam.x) + 1, Math.max(look.z, cam.z) + 1, q);
    for (const b of q) { const t = rayBox(look, d, b, L); if (t > 0.05 && t < best) best = t; } if (best < L) cam.copy(look).addScaledVector(d, Math.max(1.5, best - 0.35)); const g = this.W.groundAt(cam.x, cam.z, cam.y + 1.2, 0).y; if (g > -1e8 && cam.y < g + 0.45) cam.y = g + 0.45; }
  showBox() {
    const s = this.shots[this.i];
    if (s.choice) { this.dlg.hidden = true; return this.ask(s); }
    if (!s.text) { this.phase = 'read'; this.typed = 1e9; this.autoT = s.hold ?? 0; return; }
    const key = s.who || '', sp = SPEAKERS[key] || SPEAKERS['']; this.dlg.className = 'dlg show ' + sp.cls; this.dlg.hidden = false; this.who.textContent = key; this.who.parentElement.hidden = !key;
    this.full = s.text; this.n = plainLen(s.text); this.typed = 0; this.txt.innerHTML = ''; this.phase = 'type'; this.blipAcc = 0; this.pitch = sp.pitch; this.speaker = sp;
    this.faceC.hidden = !(sp.face && Portrait.has(sp.face)); this.dlg.classList.toggle('faced', !this.faceC.hidden); if (!this.faceC.hidden) Portrait.draw(this.faceC.getContext('2d'), 160, 160, sp.face, 0, false);
    if (sp.sign && this.cast[sp.actor]) this.cast[sp.actor].setSign(s.sign ?? plain(s.text));
  }
  ask(s) {
    this.phase = 'choice'; const box = $('choice'), list = $('choiceList'); $('choiceQ').textContent = s.question || ''; list.innerHTML = '';
    for (const c of s.choice) { const b = document.createElement('button'); b.className = 'opt' + (this.taken.has(c.id) ? ' taken' : '') + (c.cls ? ' ' + c.cls : ''); b.innerHTML = `<b>${rich(c.label)}</b><span>${rich(c.sub || '')}</span>`;
      b.onclick = (e) => { e.stopPropagation(); if (this.phase !== 'choice') return; Sound.sfx.click(); this.taken.add(c.id); box.hidden = true; Game.picked = c.id; const at = this.i, more = c.shots(); if (c.back) more.push({ rewind: at, cut: true, music: 'stop', sfx: 'scratch', flash: '#ffd23f', who: 'TAPE', text: c.back }); this.shots = this.shots.slice(0, at + 1).concat(more); this.next(); }; list.appendChild(b); }
    box.hidden = false; const f = list.querySelector('.opt:not(.taken)') || list.firstChild; if (f && !U.isTouch) f.focus();
  }
  hideBox() { this.dlg.className = 'dlg'; this.setTalking(false); }
  setTalking(on) {
    for (const n in this.cast) if ('talking' in this.cast[n]) this.cast[n].talking = false; if (this.scr) this.scr.st.talking = false; this.mouth = on;
    if (!on || !this.speaker) return; if (this.speaker.actor && this.cast[this.speaker.actor]) this.cast[this.speaker.actor].talking = true; if (this.speaker.screen && this.scr) this.scr.st.talking = true;
  }
  advance() {
    if (this.done || this.phase === 'choice') return;
    if (this.phase === 'move') { this.t = this.dur; return; }
    if (this.phase === 'type') { this.typed = this.n; this.txt.innerHTML = rich(this.full); this.phase = 'read'; this.setTalking(false); return; }
    if (this.phase === 'read') { Sound.sfx.click(); const s = this.shots[this.i]; if (s.rewind !== undefined) { this.shots = this.shots.slice(0, s.rewind + 1); this.i = s.rewind - 1; } this.next(); }
  }
  // skip to the next choice, or out. (shots that change the world still happen)
  skip() { if (this.done || this.phase === 'choice') return; let j = this.i + 1; for (; j < this.shots.length && !this.shots[j].choice && this.shots[j].rewind === undefined; j++) { const s = this.shots[j]; if (s.world || s.keep) { this.i = j - 1; this.next(); } }
    this.i = Math.min(j, this.shots.length) - 1; this.phase = 'read'; this.next(); }
  finish() { this.done = true; this.hideBox(); this.dlg.hidden = true; $('choice').hidden = true; this.onEnd && this.onEnd(); }
  update(dt) {
    if (this.done || this.i < 0) return; const s = this.shots[this.i], cam = G.camera;
    if (this.phase === 'move') {
      this.t += dt; const k = this.dur > 0 ? U.ease(U.clamp(this.t / this.dur, 0, 1)) : 1; cam.position.lerpVectors(this.camFrom, this.camTo, k); this.look.lerpVectors(this.lookFrom, this.lookTo, k);
      for (const n in (s.actors || {})) { const a = s.actors[n], A = this.cast[n], f = this.actorFrom[n]; if (!A) continue; if (a.pos) A.root.position.lerpVectors(f.pos, _cs.set(...a.pos), k); if (a.yaw !== undefined) A.root.rotation.y = f.yaw + U.wrapAng(a.yaw - f.yaw) * k; }
      if (k >= 1) this.showBox();
    } else {
      // reading: lean in, a few centimetres a second, and settle
      this.readT += dt; const tt = performance.now() / 1000, lean = (s.lean ?? 0.055) * (1 - Math.exp(-this.readT * 0.28)); cam.position.lerpVectors(this.camTo, this.lookTo, lean); cam.position.x += Math.sin(tt * 0.5) * 0.015; cam.position.y += Math.sin(tt * 0.7) * 0.012; this.look.copy(this.lookTo);
      if (this.phase === 'type') {
        const before = Math.floor(this.typed); this.typed = Math.min(this.n, this.typed + dt * (s.speed || (this.speaker.slow ? 22 : 44))); const n = Math.floor(this.typed);
        if (n !== before) { this.txt.innerHTML = rich(this.full, n); this.blipAcc += n - before; if (this.blipAcc >= 2) { this.blipAcc = 0; const ch = this.full[n - 1]; if (ch && ch !== ' ' && s.who) Sound.sfx.blip(this.pitch); } }
        this.setTalking(n < this.n); if (n >= this.n) { this.phase = 'read'; this.setTalking(false); }
      } else if (this.phase === 'read' && !s.text && this.autoT) { this.autoT -= dt; if (this.autoT <= 0) { this.autoT = 0; this.next(); return; } }
      if (!this.faceC.hidden && !this.dlg.hidden) { this.fAcc = (this.fAcc || 0) + dt; if (this.fAcc > 1 / 12) { this.fAcc = 0; Portrait.draw(this.faceC.getContext('2d'), 160, 160, this.speaker.face, tt, this.mouth); } }
    }
    if (this.shakeT > 0) { this.shakeT = Math.max(0, this.shakeT - dt * 1.5); const a = this.shakeT * 0.25; cam.position.x += (Math.random() - 0.5) * a; cam.position.y += (Math.random() - 0.5) * a; }
    cam.up.set(0, 1, 0); cam.lookAt(this.look); if (s.roll) cam.rotateZ(s.roll);
    const moving = this.phase === 'move';
    for (const n in this.cast) { const A = this.cast[n]; if (!A.root.visible) continue;
      if (A instanceof Rig) { let tgt; if (A._skate && moving) { A.stride += dt * 3.2; tgt = A.skateTarget({ mode: 'ground', speed: 9, beatPhase: 0 }, dt); } else { tgt = A.poseTarget(A._pose || 'stand'); if (A._pose === 'dance' || A._pose === 'hum') { const b = Sound.beat(), q = Math.sin(b.b * Math.PI); tgt.hipY -= 0.05 * Math.abs(q); tgt.twist = q * (A._pose === 'hum' ? 0.06 : 0.3); if (A._pose === 'dance') { tgt.aL[0] += q * 0.5; tgt.aR[0] -= q * 0.5; } } }
        A.update(dt, tgt, { rock: moving ? 0 : 0.035 }); if (A.shadow) { const g = this.W.groundAt(A.root.position.x, A.root.position.z, A.root.position.y + 0.3, 0); A.shadow.visible = g.y > -1e8; A.shadow.position.set(A.root.position.x, g.y + 0.03, A.root.position.z); A.shadow.scale.setScalar(1); }
      } else if (A.update) A.update(dt); }
  }
}
const _cs = V3(), plain = (t) => t.replace(/\*/g, '');

function flash(color = '#fff') { const f = $('flash'); f.style.background = color; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

// ---------- framing ----------
const faceTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// someone, seen from in front: d metres off, turned by a, camera at height h, looking at height y
const on = (p, yaw, { d = 2.5, a = 0.45, h = 1.55, y = 1.22, side = 0 } = {}) => ({ cam: [p.x + Math.sin(yaw + a) * d, p.y + h, p.z + Math.cos(yaw + a) * d], look: [p.x + Math.cos(yaw) * side, p.y + y + Math.max(0, 2.4 - d) * 0.2, p.z - Math.sin(yaw) * side] });   // the closer it gets, the more it looks at the face
// two people, seen from the side
const both = (a, b, { d = 4.2, h = 1.9, y = 1.1, s = 1, t = 0.5, up = 0, turn = 1 } = {}) => { const mx = U.lerp(a.x, b.x, t), mz = U.lerp(a.z, b.z, t), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, tall = innerWidth < innerHeight, q = tall ? 0.95 * s * turn : 0, D = tall ? d * 1.35 : d, px = -dz / L * s, pz = dx / L * s;   // on an upright phone: further round to one side and further back, or neither of them fits
  return Object.assign({ cam: [mx + (px * Math.cos(q) - pz * Math.sin(q)) * D, a.y + h, mz + (px * Math.sin(q) + pz * Math.cos(q)) * D], look: [mx, a.y + y + up, mz] }, tall ? { safe: true } : {}); };
// a place to stand beside a relay, with room for a camera in front
function stageAt(W, R, J) {
  let best = null; const a0 = Math.atan2(J.x - R.x, J.z - R.z), q = [];
  for (let i = 0; i < 12; i++) { const a = a0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 6, sx = Math.sin(a), sz = Math.cos(a), p = V3(R.x + sx * 2.4, R.y, R.z + sz * 2.4), g = W.groundAt(p.x, p.z, R.y + 0.6, 0).y; if (Math.abs(g - R.y) > 0.5) continue;
    const o = V3(p.x, g + 1.3, p.z); let free = 9; W.near(o.x - 10, o.z - 10, o.x + 10, o.z + 10, q); for (const da of [-0.5, 0, 0.5]) { const d = V3(Math.sin(a + da), 0.12, Math.cos(a + da)).normalize(); for (const b of q) { const t = rayBox(o, d, b, 9); if (t > 0 && t < free) free = t; } } const sc = free - i * 0.15; if (!best || sc > best.sc) best = { sc, a, p: V3(p.x, g, p.z) }; }
  const a = best ? best.a : a0, side = V3(Math.sin(a), 0, Math.cos(a)), p = best ? best.p : V3(R.x + side.x * 2.4, R.y, R.z + side.z * 2.4), perp = V3(side.z, 0, -side.x);
  return { p, side, perp, yaw: a, front: (d, h, lat = 0, y = 1.25) => ({ safe: true, cam: [p.x + side.x * d + perp.x * lat, p.y + h, p.z + side.z * d + perp.z * lat], look: [p.x, p.y + y, p.z] }), at: (f, l, h = 0) => [p.x + side.x * f + perp.x * l, p.y + h, p.z + side.z * f + perp.z * l] };
}

// ---------------- WORLD 1: EIGHT O’CLOCK ----------------
function introShots(W) {
  const A = W.intro.A, sitY = W.intro.sitY, S = W.screen.pos, a = (x, y, z) => [A.x + x, A.y + y, A.z + z], sc = (x, y, z) => [S.x + x, S.y + y, S.z + z], r0 = W.relays[0].pos;
  const B = V3(A.x - 3.0, 0, A.z + 1.7), J = V3(A.x, 0, A.z), J2 = V3(A.x + 0.2, 0, A.z + 1.35), toB = faceTo(J2, B), bToJ = faceTo(B, J), toRelay = faceTo(J2, r0);
  const bolt = (d = 2.5, x = 0.4) => on(B, bToJ, { d, a: x, h: 1.66, y: 1.38 }), back = { cam: a(1.9, 1.8, 2.3), look: a(-0.3, 1.1, 0) }, juno = { cam: a(1.35, 1.3, -1.9), look: a(-0.25, 0.98, 0.05) };
  return [
    { cut: true, cam: W.intro.wide.cam, look: W.intro.wide.look, music: 'anthem', lean: 0.12, screen: { mode: 'minister', caption: 'GOOD MORNING, GLEAM CITY!' },
      actors: { juno: { pos: a(0, sitY, 0), yaw: Math.PI, pose: 'sit', mood: 'smug', visible: true }, bolt: { pos: [B.x, 0, B.z], yaw: bToJ, pose: 'stand', mood: 'neutral', visible: true, toaster: true }, drone: { pos: a(34, 14, 42), visible: true, mood: 'happy' } },
      who: 'MINISTER GLEE', text: 'Good morning, Gleam City! It’s eight o’clock, and you are *delighted*.' },
    { cam: sc(2.5, -4.5, 25), look: sc(0, -1.2, 0.3), move: 2.2, screen: { mode: 'minister', caption: 'ONE STEP · ONE SECOND · HAND ON THE RAIL' },
      who: 'MINISTER GLEE', text: 'Walk with me now. One step, one second, hand on the rail. Lovely. Nobody has fallen over in this city since 2009.' },
    { ...back, move: 1.6, actors: { juno: { pose: 'sit', mood: 'smug', yaw: Math.PI + 0.1 } }, who: 'JUNO', text: 'He says that every single morning. Who falls over *walking*?' },
    { ...bolt(2.7), move: 1.1, who: 'BOLT', text: 'People used to. Fast music, running, stairs. It’s all in the leaflet. Here, I fixed your nana’s toaster. Sorry it took so long.' },
    { ...juno, move: 0.9, actors: { juno: { mood: 'grin' } }, who: 'JUNO', text: 'Does it still do the thing?' },
    { ...bolt(2.1, 0.75), move: 0.9, actors: { bolt: { mood: 'worried' } }, who: 'BOLT', text: 'If the thing is ticking at a hundred and twenty-two, yes. It’s also got a radio valve in it, and forty metres of wire up the side of your building. For *toast*.' },
    { ...juno, move: 0.8, actors: { juno: { mood: 'smug' } }, who: 'JUNO', text: 'Nana likes it crispy.' },
    { ...both(J, B, { d: 4.4, s: -1, h: 1.7, y: 1.0 }), move: 1.2, actors: { bolt: { pose: 'nervous', mood: 'worried' } }, who: 'BOLT', text: 'Well, keep your voice down. They took Kevin on Thursday. For *humming*.' },
    { ...juno, move: 0.8, who: 'JUNO', text: 'Kevin hums like a broken fridge.' },
    { ...bolt(1.9, 0.3), move: 0.8, who: 'BOLT', text: 'He got nine days.' },
    { cam: a(-0.6, 0.9, 5.6), look: sc(0, -2.2, 0.35), move: 0.6, sfx: 'glitch', music: 'stop', screen: { mode: 'static' }, flash: '#ff2e88',
      actors: { juno: { pose: 'sit', mood: 'shock', yaw: Math.PI }, bolt: { pose: 'lookup', mood: 'shock', yaw: Math.PI - 0.15 } }, who: 'SCREEN', text: '▓▓▒░ KZZZRRT ░▒▓▓', speed: 30 },
    { cam: sc(1.5, -6, 23), look: sc(0, -1, 0.35), move: 1.4, music: W.song, screen: { mode: 'dj' }, who: 'DJ STATIC', text: 'Testing, testing. Wakey wakey, sleepyheads! You’re on *Radio Static*, the voice in the gap between the stations!' },
    { cam: sc(-3, -4, 15.5), look: sc(0, -0.6, 0.35), move: 1.0, who: 'DJ STATIC', text: 'This park used to *dance*. My relays are still out there, five of them, switched off and full of pigeons. All I need is somebody with quick feet and poor judgement.' },
    { cam: a(2.5, 2.4, 6.4), look: sc(0, -9, 17), move: 1.3, sfx: 'glitch', music: 'anthem', screen: { mode: 'minister', caption: 'PLEASE DISREGARD THAT', mood: 'open' }, actors: { juno: { mood: 'grin' }, bolt: { mood: 'worried' } }, who: 'MINISTER GLEE', text: 'Please disregard that. It was weather.' },
    { ...on(B, faceTo(B, J2), { d: 2.3, a: 0.5, h: 1.65, y: 1.32 }), move: 1.1, actors: { juno: { pos: [J2.x, 0, J2.z], yaw: toB, pose: 'crouch', mood: 'smug' }, bolt: { pose: 'shrug', mood: 'worried', yaw: faceTo(B, J2) } }, who: 'BOLT', text: 'Juno. No. You only double-knot your skates when it’s something *stupid*.' },
    { ...on(J2, toB, { d: 2.3, a: -0.5 }), move: 1.0, actors: { juno: { pose: 'stand', mood: 'neutral' } }, who: 'JUNO', text: 'When did you last hear this park make a sound, Bolt? *Any* sound?' },
    { ...bolt(2.2, -0.35), move: 0.9, actors: { bolt: { pose: 'think', mood: 'neutral' } }, who: 'BOLT', text: '…There was a pigeon on Tuesday.' },
    { move: 0.5, actors: { bolt: { mood: 'worried' } }, who: 'BOLT', text: 'But how does a pirate get onto the Ministry’s *own screen*? It’s in a locked cabinet. I’ve seen the cabinet.' },
    { cam: [A.x - 4.6, 2.5, A.z + 7.2], look: [A.x - 1.4, 1.9, A.z + 1.6], move: 1.4, sfx: 'whoosh', actors: { drone: { pos: [A.x - 1.5, 2.65, A.z + 3.4], yaw: faceTo(V3(A.x - 1.5, 0, A.z + 3.4), J2), mood: 'sus' }, bolt: { pose: 'nervous', mood: 'shock', yaw: 0.6 }, juno: { pose: 'stand', mood: 'shock', yaw: faceTo(J2, V3(A.x - 1.5, 0, A.z + 3.4)) } }, who: 'SMILE DRONE', text: 'GOOD MORNING, CITIZEN. YOU ARE NOT SMILING.' },
    { ...on(J2, faceTo(J2, V3(A.x - 1.5, 0, A.z + 3.4)), { d: 1.7, a: -0.35, h: 1.6, y: 1.32 }), move: 0.7, actors: { juno: { pose: 'hype', mood: 'mega' } }, who: '', text: '(the widest smile ever produced by a human face)' },
    { cam: [A.x - 4.2, 2.6, A.z + 6.4], look: [A.x - 1.4, 2.2, A.z + 2.6], move: 0.8, actors: { drone: { mood: 'happy' }, juno: { pose: 'stand', mood: 'grin' } }, who: 'SMILE DRONE', text: 'SMILE ACCEPTED. MIND THE STEP. HAVE A COMPLIANT DAY. ♪' },
    { ...on(J2, toB, { d: 2.4, a: -0.4 }), move: 0.9, actors: { drone: { pos: a(10, 24, -30) }, juno: { yaw: toB, pose: 'think', mood: 'neutral' }, bolt: { pose: 'stand', mood: 'neutral', yaw: faceTo(B, J2) } }, who: 'JUNO', text: 'They’ve got a nice voice, though. You ever notice? Like somebody’s auntie reading you a bus timetable.' },
    { cam: [J2.x - Math.sin(toRelay) * 3.6 - 0.9, 2.1, J2.z - Math.cos(toRelay) * 3.6], look: [r0.x, r0.y + 1.6, r0.z], move: 1.6, music: W.song, actors: { juno: { pose: 'ready', mood: 'grin', yaw: toRelay }, bolt: { pose: 'wave', mood: 'worried' } }, who: 'JUNO', text: 'Stay by your radio. And look after the toaster.' }
  ];
}

function parkOutroShots(R, J, W) {
  const T = stageAt(W, R, J), f = T.front, D = T.at(1.6, -2.3, 2.45), dy = Math.atan2(T.p.x - D[0], T.p.z - D[2]);
  return [
    { cut: true, ...f(8.5, 4.2, 5), actors: { juno: { pos: T.p.toArray(), yaw: T.yaw, pose: 'hype', mood: 'mega', visible: true }, drone: { pos: T.at(20, -20, 18), visible: true, mood: 'happy' } }, who: 'DJ STATIC · RADIO', text: 'Five for five! *Listen* to it, kid. Even the pigeons are nodding!' },
    { ...f(3.6, 1.7, 1.4), move: 1.3, actors: { juno: { pose: 'wave', mood: 'grin' } }, who: 'BOLT · RADIO', text: 'Juno, Mrs. Okafor is dancing with the Minister’s statue. She’s seventy-one. She’s *leading*.' },
    { ...f(2.4, 1.6, -0.9), move: 1.2, actors: { juno: { pose: 'stand', mood: 'neutral' } }, who: 'JUNO', text: 'It’s so loud. I didn’t know it *went* this loud.' },
    { ...f(2.1, 1.55, -0.6), move: 0.6, who: 'JUNO', text: 'Nana told me the trams used to be in tune. I thought she was making it up.' },
    { ...f(5.2, 2.2, 3.0, 1.7), move: 1.4, sfx: 'whoosh', actors: { drone: { pos: D, yaw: dy, mood: 'happy' }, juno: { mood: 'worried', yaw: dy + Math.PI } }, who: 'SMILE DRONE', text: 'MUSIC DETECTED. ONE HUNDRED AND FOUR BEATS PER MINUTE. SAVING… SAVING…' },
    { ...f(4.6, 2.2, 2.6, 1.8), move: 0.6, who: 'SMILE DRONE', text: 'SAVED. THANK YOU FOR YOUR CONTRIBUTION. ♪' },
    { ...f(2.5, 1.65, 0.8), move: 0.8, actors: { juno: { mood: 'worried', pose: 'think', yaw: T.yaw }, drone: { pos: T.at(12, -14, 20) } }, who: 'JUNO', text: '…Did it just say *thank you?*' },
    { ...f(3.4, 2.4, -1.8), move: 0.9, who: 'DJ STATIC · RADIO', text: 'Faulty unit! Happens all the time! Listen, the park was only the pilot. The big aerials are up on the rooftops. That’s where we *scale*.' },
    { ...f(3, 1.5, 1.2), move: 1.0, actors: { juno: { pose: 'ready', mood: 'smug' } }, who: 'JUNO', text: 'Rooftops. Finally, somewhere to fall.' },
    { ...f(3.4, 1.6, 1.4), move: 0.5, who: 'BOLT · RADIO', text: 'Could you say that like it’s a *bad* thing?' }
  ];
}
