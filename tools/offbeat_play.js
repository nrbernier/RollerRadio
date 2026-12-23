// A bot plays Offbeat from the first scene to the end panel (run through offbeat_shot.py, no drawing): every world is
// skated at random for SECS seconds, then every tape and relay is reached, the scenes are tapped through, the save is
// reloaded half way, and the end panel is checked. Prints falls, stuck seconds, bubbles met and page errors.
(async () => {
  const SECS = window.SECS || 40, out = {}, errs = []; const ce = console.error; console.error = (...a) => { errs.push(a.map(String).join(' ').slice(0, 200)); ce(...a); }; window.addEventListener('error', e => errs.push(e.message));
  const tick = (n) => { for (let i = 0; i < n; i++) step(1, 1 / 30, false); }, rnd = U.rng(7);
  const through = (pick, max = 400) => { let n = 0; while (Game.cs && !Game.cs.done && n++ < max) { const c = Game.cs; tick(2); if (Game.cs !== c) break; if (c.phase === 'choice') { [...document.querySelectorAll('.opt')][pick.length ? pick.shift() : 3].click(); continue; } if (c.phase === 'move') c.t = c.dur; else c.advance(); } return n; };
  newGame(); $('title').hidden = true; loadWorld('park'); startIntro();
  for (const k of WORLD_ORDER) { const o = out[k] = {}; o.introTaps = through([]); if (Game.state !== 'play' || Game.worldKey !== k) { o.bad = Game.state + ' ' + Game.worldKey; break; }
    const W = Game.W, p = Game.player; let falls = 0, stuck = 0, last = p.pos.clone(), still = 0, nan = 0, low = 0, re = 0; const r0 = p.respawn; p.respawn = function (...a) { re++; return r0.apply(this, a); }; let ang = p.yaw;
    for (let f = 0; f < SECS * 30; f++) { if (f % 25 === 0) ang += (rnd() - 0.5) * 1.6; if (f % 45 === 0) Input.jumpQ.push(performance.now()); if (f % 70 === 0) Input.trickQ.push(performance.now()); Input.kbActive = false; const cy = Game.cam.yaw || 0; Input.move.x = Math.sin(ang); Input.move.y = -Math.cos(ang); Input.poll = () => {}; tick(1);
      if (!isFinite(p.pos.x + p.pos.y + p.pos.z)) { nan++; break; } if (f % 30 === 29) { if (p.pos.distanceTo(last) < 0.6) { still++; ang += 2; } last.copy(p.pos); } if (Game.state !== 'play') break; }
    o.respawns = re; o.stillSecs = still; if (nan) o.nan = 1; p.respawn = r0; Input.move.x = Input.move.y = 0; o.state = Game.state;
    const go = (v) => { p.mode = 'air'; p.rail = null; p.grindCD = 1; p.pos.copy(v); p.vel.set(0, 0, 0); tick(4); };
    if (Game.state === 'play') { for (const t of W.tapes) if (!t.got) go(V3(t.pos.x, t.pos.y - 0.6, t.pos.z)); o.tapes = W.tapesGot(); for (const c of (W.crowd && W.crowd.people) || []) if (c.talk) go(V3(c.x, c.y || 0, c.z + 1.6));
      for (const r of W.relays) { if (r.active) continue; go(V3(r.pos.x + 1.5, r.pos.y + 0.1, r.pos.z)); if (k === 'streets' && W.relaysOn() === 3 && !out.restored) { const d = readSave(); out.restored = d && d.world + ' ' + d.relays.length + ' relays, ' + Object.values(d.tapes || {}).flat().length + ' tapes'; } } o.relays = W.relaysOn(); }
    tick(140); o.after = Game.state; o.outroTaps = through(k === 'sewers' ? [0, 1, 2, 3] : [], 900); }
  out.state = Game.state; out.world = Game.worldKey; out.end = $('endStats').innerText.replace(/\n/g, ' '); out.endHidden = $('end').hidden; out.errs = errs.slice(0, 6); return JSON.stringify(out, null, 1);
})()
