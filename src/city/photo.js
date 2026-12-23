// ============================================================
//  PHOTO — from the pause menu: the moment holds still, drag to walk the camera round, pinch or scroll to move closer,
//  try a print, press the shutter. The picture comes out on paper with the place and the hour under it.
// ============================================================
const Photo = (() => {
  const LOOKS = [['as it is', ''], ['warm print', 'sepia(.28) saturate(1.25) contrast(1.04) brightness(1.03)'], ['postcard', 'saturate(1.55) contrast(1.08)'], ['faded', 'saturate(.62) contrast(.88) brightness(1.1)'], ['ink', 'grayscale(1) contrast(1.35) brightness(1.06)'], ['blue hour', 'saturate(.8) hue-rotate(-14deg) contrast(1.05) brightness(.96)']];
  const C = { yaw: 0, pitch: 0.12, dist: 5, fov: 55, up: 1.2, side: 0, look: 0 }; let P = null, ui = null, wasFov = 0, blobUrl = null;
  const $p = (id) => document.getElementById(id);
  function open() {
    if (Game.state !== 'paused') return; $p('pause').hidden = true; Game.state = 'photo'; ui = $p('photo'); ui.hidden = false; $p('print').hidden = true; document.body.classList.add('photo');
    const c = G.camera.position, n = Game.player.pos; C.dist = U.clamp(Math.hypot(c.x - n.x, c.z - n.z), 2.5, 8); C.yaw = Math.atan2(c.x - n.x, c.z - n.z); C.pitch = 0.1; C.up = 1.2; wasFov = G.camera.fov; C.fov = wasFov; look(0);
    if (!P) { P = new Map(); const el = $p('photoPad');
      el.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch (_) {} });
      el.addEventListener('pointermove', e => { const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1];
        if (P.size === 1) { C.yaw -= dx * 0.006; C.pitch = U.clamp(C.pitch + dy * 0.005, -0.45, 1.35); }
        else { const o = [...P.entries()].find(([k]) => k !== e.pointerId)[1], d0 = Math.hypot(q[0] - o[0], q[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (d0 > 10) C.dist = U.clamp(C.dist * d0 / d1, 1.3, 40); C.up = U.clamp(C.up + dy * 0.004 * C.dist * 0.4, 0.2, 14); }
        q[0] = e.clientX; q[1] = e.clientY; });
      for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, e => P.delete(e.pointerId));
      el.addEventListener('wheel', e => { C.dist = U.clamp(C.dist * Math.exp(e.deltaY * 0.0012), 1.3, 40); }, { passive: true });
      $p('phLook').onclick = () => look(C.look + 1); $p('phShot').onclick = shoot; $p('phBack').onclick = close; $p('phKeep').onclick = keep; $p('phAgain').onclick = () => { $p('print').hidden = true; }; }
    P.clear();
  }
  function look(i) { C.look = i % LOOKS.length; $p('phLook').textContent = LOOKS[C.look][0]; $p('gl').style.filter = LOOKS[C.look][1]; }
  function close() { ui.hidden = true; document.body.classList.remove('photo'); $p('gl').style.filter = ''; G.camera.fov = wasFov; G.camera.updateProjectionMatrix(); Game.state = 'paused'; pause(false); Game.cam.snap(Game.player); }
  // (called by the loop instead of the game's camera)
  function frame() {
    const n = Game.player.pos, t = _t.set(n.x, n.y + C.up, n.z), c = G.camera; c.position.set(t.x + Math.sin(C.yaw) * Math.cos(C.pitch) * C.dist, t.y + Math.sin(C.pitch) * C.dist, t.z + Math.cos(C.yaw) * Math.cos(C.pitch) * C.dist);
    const g = Game.W.groundAt(c.position.x, c.position.z, c.position.y + 1.5).y; if (c.position.y < g + 0.35) c.position.y = g + 0.35; c.lookAt(t); c.updateMatrixWorld();
    if (Math.abs(C.cx - c.position.x) + Math.abs(C.cz - c.position.z) > 8 || C.cx === undefined) { C.cx = c.position.x; C.cz = c.position.z; Game.W.updateCells(C.cx, C.cz, Game.cellR || 360); }
  }
  const _t = V3();
  function when() { const h = Sky.phase, S = WX.S; const w = S.rain > 0.4 ? 'in the rain' : S.white > 0.5 ? 'in the snow' : S.fog > 0.5 ? 'in the fog' : ''; return (h < 0.21 || h > 0.82 ? 'at night' : h < 0.30 ? 'at dawn' : h < 0.45 ? 'in the morning' : h < 0.56 ? 'at noon' : h < 0.69 ? 'in the afternoon' : 'at golden hour') + (w ? ', ' + w : ''); }
  function shoot() {
    const cv = $p('gl'); for (let i = 0; i < 10; i++) { frame(); if (Paint.on) Paint.render(G.scene, G.camera); else G.renderer.render(G.scene, G.camera); }      // (still for a few frames: the finest it can draw)
    const m = Math.round(Math.min(cv.width, cv.height) * 0.05), b = Math.round(m * 2.6), o = document.createElement('canvas'); o.width = cv.width + m * 2; o.height = cv.height + m + b; const x = o.getContext('2d');
    x.fillStyle = '#f8f4ea'; x.fillRect(0, 0, o.width, o.height); if ('filter' in x) x.filter = LOOKS[C.look][1] || 'none'; x.drawImage(cv, m, m); if ('filter' in x) x.filter = 'none';
    const d = PLAN.byKey[Sound.place]; x.fillStyle = '#2a2a34'; x.textBaseline = 'middle'; x.font = `400 ${Math.round(b * 0.36)}px ${FONT.title}`; x.fillText(`${d ? d.name : 'Downtone'}, ${when()}`, m * 1.1, m + cv.height + b * 0.52); x.textAlign = 'right'; x.globalAlpha = 0.55; x.fillText('Downtone', o.width - m * 1.1, m + cv.height + b * 0.52);
    const f = $p('phFlash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); if (Sound.ready) { Sound.suspend(false); Sound.sfx.shutter && Sound.sfx.shutter(); setTimeout(() => { if (Game.state === 'photo') Sound.suspend(true); }, 350); }
    o.toBlob(bl => { if (!bl) return; C.blob = bl; if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = URL.createObjectURL(bl); $p('printImg').src = blobUrl; $p('print').hidden = false; }, 'image/jpeg', 0.93);
  }
  async function keep() {
    const name = 'downtone.jpg'; try { const f = new File([C.blob], name, { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = blobUrl; a.download = name; a.click();
  }
  return { open, close, frame, C, LOOKS };
})();
