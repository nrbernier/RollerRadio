// ============================================================
//  SCREENS — what the city's giant screens show in Offbeat: the Minister
//  (who can stop smiling), Kevin on the news, Gary with his own face on,
//  and, at the very end, whatever is behind the Mood Engine.
//  (K.screen hands every mode it doesn't know to drawMinister)
// ============================================================
const _ticker = (x, w, h, t, msg, bg = PAL.ink, fg = PAL.yellow) => { x.fillStyle = bg; x.fillRect(0, h - 44, w, 44); x.fillStyle = fg; x.font = `25px ${FONT.dot}`; x.textBaseline = 'middle'; x.textAlign = 'left'; const mw = x.measureText(msg).width, off = (t * 85) % mw; x.fillText(msg + msg, -off, h - 21); };
const _lines = (x, w, h, a = 0.1) => { x.fillStyle = `rgba(20,10,40,${a})`; for (let y = 0; y < h; y += 4) x.fillRect(0, y, w, 1.6); };

drawMinister = function (x, w, h, t, o = {}) {
  if (o.mode === 'kevin') return drawKevin(x, w, h, t, o);
  if (o.mode === 'gary') return drawGaryAir(x, w, h, t, o);
  if (o.mode === 'engine') return drawEngine(x, w, h, t, o);
  const sad = o.mood === 'sad', open = o.mood === 'open', cx = w / 2, cy = h * 0.5 + Math.sin(t * (sad ? 1 : 2.2)) * 3, R = h * 0.31;
  x.fillStyle = sad ? '#a9c4c8' : '#b6f5dc'; x.fillRect(0, 0, w, h); x.save(); x.translate(cx, h * 0.62); x.rotate(sad ? 0 : t * 0.05); for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.fillStyle = i % 2 ? 'rgba(255,255,255,.5)' : sad ? 'rgba(120,130,170,.25)' : 'rgba(255,179,209,.4)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, -60); x.lineTo(w, 60); x.fill(); } x.restore();
  x.strokeStyle = PAL.ink; x.lineJoin = 'round'; x.lineCap = 'round';
  // shoulders, lapels, bow tie, medals
  x.fillStyle = '#3b3f8a'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx - R * 1.7, h); x.quadraticCurveTo(cx - R * 1.55, cy + R * 0.95, cx - R * 0.5, cy + R * 0.78); x.lineTo(cx + R * 0.5, cy + R * 0.78); x.quadraticCurveTo(cx + R * 1.55, cy + R * 0.95, cx + R * 1.7, h); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#2b2f6b'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * R * 0.42, cy + R * 0.78); x.lineTo(cx + s * R * 0.86, cy + R * 1.02); x.lineTo(cx + s * R * 0.58, cy + R * 1.2); x.lineTo(cx, h + 10); x.closePath(); x.fill(); x.lineWidth = 3; x.stroke(); }
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(cx - R * 0.4, cy + R * 0.78); x.lineTo(cx, cy + R * 1.45); x.lineTo(cx + R * 0.4, cy + R * 0.78); x.fill();
  x.fillStyle = PAL.magenta; x.lineWidth = 4; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx, cy + R * 0.98); x.lineTo(cx + s * R * 0.36, cy + R * 0.8); x.lineTo(cx + s * R * 0.36, cy + R * 1.15); x.closePath(); x.fill(); x.stroke(); } x.beginPath(); x.arc(cx, cy + R * 0.98, R * 0.08, 0, 7); x.fill(); x.stroke();
  for (let i = 0; i < 5; i++) { const mx = cx + R * 0.86 + (i % 3) * R * 0.2, my = cy + R * 1.22 + (i / 3 | 0) * R * 0.24; x.fillStyle = [PAL.magenta, PAL.cyan, PAL.lime, PAL.pink, PAL.cyan][i]; x.fillRect(mx - R * 0.05, my - R * 0.16, R * 0.1, R * 0.12); x.fillStyle = PAL.yellow; x.lineWidth = 2.5; x.beginPath(); x.arc(mx, my, R * 0.075, 0, 7); x.fill(); x.stroke(); }
  // head
  x.lineWidth = 6; x.fillStyle = '#ffc9a8'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * R * 0.93, cy + R * 0.05, R * 0.14, R * 0.2, 0, 0, 7); x.fill(); x.stroke(); }
  x.beginPath(); x.ellipse(cx, cy, R * 0.92, R, 0, 0, 7); x.fill(); x.stroke(); x.save(); x.clip(); x.fillStyle = 'rgba(226,120,110,.28)'; x.beginPath(); x.ellipse(cx + R * 0.5, cy + R * 0.35, R * 0.9, R * 1.1, 0, 0, 7); x.ellipse(cx + R * 0.1, cy - R * 0.05, R * 0.9, R * 1.02, 0, 0, 7, true); x.fill('evenodd'); x.restore();
  x.fillStyle = '#2a2140'; x.beginPath(); x.moveTo(cx - R * 0.96, cy - R * 0.1); x.quadraticCurveTo(cx - R * 1.02, cy - R * 1.28, cx + R * 0.15, cy - R * 1.16); x.quadraticCurveTo(cx + R * 1.12, cy - R * 1.02, cx + R * 0.95, cy - R * 0.12); x.quadraticCurveTo(cx + R * 0.72, cy - R * 0.55, cx + R * 0.42, cy - R * 0.62); x.quadraticCurveTo(cx - R * 0.35, cy - R * 0.38, cx - R * 0.96, cy - R * 0.1); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 5; for (const k of [0, 0.14]) { x.beginPath(); x.moveTo(cx - R * 0.6, cy - R * (0.78 - k)); x.quadraticCurveTo(cx, cy - R * (1.05 - k), cx + R * 0.52, cy - R * (0.86 - k)); x.stroke(); }
  x.strokeStyle = PAL.ink; x.lineWidth = 7; const ey = cy - R * 0.08;
  const eye = (ex, kind) => { if (kind === 'arc') { x.beginPath(); x.arc(ex, ey + R * 0.08, R * 0.16, 1.12 * Math.PI, 1.88 * Math.PI); x.stroke(); } else if (kind === 'line') { x.beginPath(); x.moveTo(ex - R * 0.14, ey); x.lineTo(ex + R * 0.14, ey); x.stroke(); } else { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, ey, R * 0.15, R * 0.17, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = PAL.ink; x.beginPath(); x.arc(ex + (sad ? 0 : Math.sin(t * 0.7) * R * 0.04), ey + (sad ? R * 0.06 : 0), R * 0.07, 0, 7); x.fill(); } };
  eye(cx - R * 0.35, sad || open ? 'open' : 'arc'); eye(cx + R * 0.35, o.wink ? 'line' : sad || open ? 'open' : 'arc');
  if (sad) { x.lineWidth = 6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * R * 0.2, cy - R * 0.42); x.lineTo(cx + s * R * 0.52, cy - R * 0.3); x.stroke(); } }
  x.fillStyle = sad ? 'rgba(150,110,170,.3)' : 'rgba(255,90,140,.45)'; x.beginPath(); x.arc(cx - R * 0.58, cy + R * 0.24, R * 0.14, 0, 7); x.arc(cx + R * 0.58, cy + R * 0.24, R * 0.14, 0, 7); x.fill();
  const mo = o.talking ? 0.25 + 0.75 * Math.abs(Math.sin(t * 13)) : 0.2; x.lineWidth = 6;
  if (sad) { x.fillStyle = '#7a1f3d'; if (o.talking) { x.beginPath(); x.ellipse(cx, cy + R * 0.52, R * 0.17, R * 0.12 * mo + 3, 0, 0, 7); x.fill(); x.stroke(); } else { x.beginPath(); x.moveTo(cx - R * 0.22, cy + R * 0.56); x.quadraticCurveTo(cx, cy + R * 0.46, cx + R * 0.22, cy + R * 0.56); x.stroke(); } }
  else { x.fillStyle = '#7a1f3d'; x.beginPath(); x.ellipse(cx, cy + R * 0.35, R * 0.5, R * 0.3 * mo + R * 0.07, 0, 0, Math.PI); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(cx - R * 0.41, cy + R * 0.365, R * 0.82, R * 0.08 + R * 0.04 * mo); }
  _ticker(x, w, h, t, `★ ${o.caption || 'GOOD EVENING, GLEAM CITY!'} ★ ONE STEP · ONE SECOND · HAND ON THE RAIL ★ DECREE 88: KEEP IT SLOW ★ REPORT UNSMILING NEIGHBOURS ★ `);
  x.fillStyle = PAL.magenta; roundRect(x, 16, 14, 88, 34, 6); x.fill(); x.fillStyle = '#fff'; x.font = `19px ${FONT.display}`; x.fillText('LIVE', 34, 32); x.fillStyle = PAL.ink; x.font = `21px ${FONT.dot}`; x.textAlign = 'right'; x.fillText('MINISTRY OF GOOD VIBES', w - 18, 32); x.textAlign = 'left'; _lines(x, w, h, 0.07);
};

function drawKevin(x, w, h, t, o) {
  x.fillStyle = '#cfe6dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#b8d8cc'; for (let i = 0; i < 9; i++) x.fillRect(i * 80 - 10, 0, 40, h); x.fillStyle = '#8fbfae'; x.fillRect(0, h * 0.7, w, h * 0.3);
  // a pot plant, to make him feel at home
  x.fillStyle = '#c9744a'; x.fillRect(70, h - 130, 66, 60); x.strokeStyle = PAL.ink; x.lineWidth = 4; x.strokeRect(70, h - 130, 66, 60); x.fillStyle = '#4a9a68'; for (let i = 0; i < 5; i++) { x.save(); x.translate(103, h - 130); x.rotate((i - 2) * 0.42); x.beginPath(); x.ellipse(0, -46, 13, 48, 0, 0, 7); x.fill(); x.stroke(); x.restore(); }
  x.save(); x.translate(w * 0.55 - 150, 34); const c = document.createElement('canvas'); c.width = c.height = 300; Portrait.has('KEVIN') && Portrait.draw(c.getContext('2d'), 300, 300, 'KEVIN', 0, o.talking && Math.floor(t * 4) % 2); x.lineWidth = 6; x.beginPath(); x.rect(0, 0, 300, 282); x.clip(); x.drawImage(c, 0, 0); x.restore(); x.strokeRect(w * 0.55 - 150, 34, 300, 282);
  x.fillStyle = '#c8102e'; x.fillRect(0, h - 104, 330, 40); x.fillStyle = '#fff'; x.font = `22px ${FONT.display}`; x.textBaseline = 'middle'; x.fillText('KEVIN, 34', 18, h - 83); x.font = `20px ${FONT.dot}`; x.fillText('used to hum', 184, h - 83);
  _ticker(x, w, h, t, '▲ RE-EDUCATION: “IT’S MAINLY SITTING” ▲ KEVIN IS FEELING MUCH BETTER NOW ▲ ', '#fff', PAL.ink); x.fillStyle = '#c8102e'; x.fillRect(0, 0, 92, 40); x.fillStyle = '#fff'; x.font = `22px ${FONT.display}`; x.fillText('GNN', 16, 21); _lines(x, w, h, 0.08);
}
function drawGaryAir(x, w, h, t, o) {
  x.fillStyle = '#2a1748'; x.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { x.fillStyle = (i + j) % 2 ? '#7a2a5a' : '#2a1748'; x.fillRect(i * w / 12, h * 0.74 + j * h * 0.09, w / 12, h * 0.09); }
  const c = document.createElement('canvas'); c.width = c.height = 320; const q = c.getContext('2d'); if (Portrait.has('GARY')) Portrait.draw(q, 320, 320, 'GARY', 0, o.talking && Math.floor(t * 9) % 2); x.drawImage(c, w / 2 - 160, 26); x.strokeStyle = PAL.ink; x.lineWidth = 7; x.strokeRect(w / 2 - 160, 26, 320, 290);
  // his television, on the desk, switched off
  x.fillStyle = '#d9d2c3'; roundRect(x, w - 176, h - 158, 130, 96, 12); x.fill(); x.stroke(); x.fillStyle = '#0e2a3a'; x.fillRect(w - 162, h - 146, 102, 72); x.fillStyle = PAL.yellow; x.font = `23px ${FONT.display}`; x.textBaseline = 'middle'; x.fillText('RADIO', 22, 50); x.save(); x.fillText('STATIC', 22, 80); x.fillStyle = PAL.magenta; x.fillRect(18, 78, 118, 5); x.restore(); x.fillStyle = '#fff'; x.fillText('GARY', 22, 112);
  _ticker(x, w, h, t, '● ON AIR ● THIS IS NOT A PIRATE BROADCAST ● THIS IS GARY ● '); _lines(x, w, h);
}
// what is left when nobody is on the screen
function drawEngine(x, w, h, t, o) {
  x.fillStyle = '#07140f'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(143,240,200,.07)'; for (let i = 0; i < 20; i++) { const y = (i * 37 + t * 14) % h; x.fillRect(0, y, w, 2); }
  const L = o.lines || ['HELLO, JUNO.'], n = Math.floor(((o.t0 !== undefined ? t - o.t0 : t)) * 16); let k = n; x.textAlign = 'left'; x.textBaseline = 'middle'; x.shadowColor = '#8ff0c8'; x.shadowBlur = 14; x.fillStyle = '#8ff0c8';
  L.forEach((ln, i) => { x.font = `${i ? 30 : 46}px ${FONT.dot}`; const s = ln.slice(0, Math.max(0, k)); k -= ln.length + 6; x.fillText(s + (k < 0 && k > -ln.length - 6 && Math.floor(t * 3) % 2 ? '▌' : ''), 44, 92 + i * 56); }); x.shadowBlur = 0;
  // sixty-four small squares, one for everybody it has met, breathing
  for (let i = 0; i < 64; i++) { const v = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2 + i * 1.7) * Math.sin(t * 0.9 + (i >> 3))); x.fillStyle = `rgba(143,240,200,${v * 0.8})`; x.fillRect(44 + i * 8.7, h - 46, 6, 6 + v * 16); } _lines(x, w, h, 0.2);
}
