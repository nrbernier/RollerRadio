// ============================================================
//  SPEED TEST — how fast the game runs on this device, in numbers. From the pause menu it rides the same lines through
//  the same places at the same hour and weather, always at full quality, and times every picture:
//    pictures a second        while the game runs freely (never more than the screen shows: 60, or 30 in Low Power Mode)
//    the slowest 5 %          the pictures that took longest: what you feel as a hitch
//    work per picture, in ms  measured apart, waiting for each picture to be finished. This one goes on counting above
//                             the screen's own limit, so it shows how much room is left
//  Besides, while you simply play, it keeps a tally of each district's picture times (on this device only).
// ============================================================
const Bench = (() => {
  const RIDE = 4.2, WARM = 1.3, SYNC = 26, LS = 'downtone_bench', LP = 'downtone_play';
  // name, a point, where it heads (degrees: 0 = +z), hour, options { y: a deck's height, weather }
  const LINES = [
    ['Downtown street', 76, -120, 0, 0.42], ['Downtown, night', 76, -120, 0, 0.88], ['Old town square', 277, -440, 352, 0.42, { old: 1 }], ['Old town wall', 0, 0, 0, 0.42, { wall: 1 }],
    ['Market', 300, 11, 90, 0.42], ['Market square', 447, 103, 90, 0.42], ['Hillside street', 287, -196, 0, 0.42], ['Car park garden', 0, 0, 0, 0.42, { garden: 1 }], ['Greenhouse', 0, 0, 0, 0.42, { glass: 1 }], ['Lakeside', -180, 520, 90, 0.42],
    ['Forest', -520, -120, 20, 0.42], ['Rain downtown', 76, 40, 0, 0.42, { wx: 'rain' }], ['Downtown again (warm)', 76, -120, 0, 0.42],
  ];
  // then, standing in the first place, the same picture again with one part left out at a time: what each of them costs
  const PARTS = [['everything', {}], ['smooth edges (4 samples a dot)', { edges: 0 }], ['blending with the pictures before', { blend: 0 }], ['ink, contact shade, glow', { ink: 0 }], ['shadows of what moves', { movers: 0 }], ['the paint on the city', { paint: 0 }], ['the city itself', { city: 0 }], ['one dot in two', { dpr: 0.707 }], ['everything', {}]];
  const el = (id) => document.getElementById(id), med = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; }, mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  let B = null, last = null, T0 = 0, T1 = 0;
  const px = new Uint8Array(4), load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const ver = () => (window.DOWNTONE && DOWNTONE.version || 'test').slice(0, 6);

  // where a line starts, in the world as it was built
  function place(L) {
    const [name, x, z, deg, hour, o = {}] = L, W = Game.W, D = Math.PI / 180, q = { name, hour, wx: o.wx || 'clear', x, z, dx: Math.sin(deg * D), dz: Math.cos(deg * D), y: null, at: null };
    if (o.old) q.v = 5;
    if (o.wall) q.at = (s) => { const a = 0.35 - s / 100, p = Ramparts.pt(a); return [p.x - p.nx * 0.3, Ramparts.Y(a), p.z - p.nz * 0.3]; };
    if (o.garden) { const s = W.spots.find(s => s.key === 'rooftop'); if (s) Object.assign(q, { x: s.x + 12, z: s.z, dx: -1, dz: 0, y: s.y, v: 4 }); }
    if (o.glass) { const s = W.spots.find(s => s.key === 'glasshouse'); if (s) Object.assign(q, { x: s.x, z: s.z + 27, dx: 0, dz: -1, v: 4 }); }
    return q;
  }
  const P = (q, s) => q.at ? q.at(s) : [q.x + q.dx * s, q.y, q.z + q.dz * s];

  function start() {
    if (Game.state !== 'paused' || B) return;
    Sound.suspend(false); el('pause').hidden = true; document.body.classList.remove('playing'); document.body.classList.add('bench');
    const p = Game.player, s = (id) => el(id).value;
    B = { i: -1, stage: 'pace', t: 0, pace: [], rows: [], keep: { pos: p.pos.clone(), yaw: p.yaw, phase: Sky.phase, wx: WX.S.mode, q: Game.q || 0, yr: s('yr') }, stop: false, was: Game.q || 0 };
    Input.enabled = false; Input.flush(); Game.state = 'play'; Game.noRender = 1; Game.setQ(0); G.renderer.info.autoReset = false;      // (first: how often this screen calls for a picture at all, with nothing drawn)
    if (WX.year && B.keep.yr === 'auto') WX.year('summer');
    say('Speed test: measuring the screen'); el('bench').hidden = false;
  }
  function say(t) { el('benchNow').textContent = t; }
  function next() {
    const L = LINES[++B.i]; if (!L) { if (Paint.on && !B.parts) { B.parts = []; B.i = -1; B.i = LINES.length; return part(); } return finish(); }
    const q = B.q = place(L), p = Game.player, a = P(q, 0); B.s = 0; B.t = 0; B.stage = 'warm'; B.frames = []; B.work = []; B.cpu = []; B.gpu = []; B.draw = 0; B.tri = 0;
    Game.sit = null; Game.noRender = 0; if (WX.S.mode !== q.wx) WX.set(q.wx, true); Sky.phase = q.hour;
    p.rail = null; p.mode = 'ground'; p.vel.set(0, 0, 0); const y = a[1] != null ? a[1] : Game.W.groundAt(a[0], a[2], terrainAt(a[0], a[2]) + 1.5).y; p.pos.set(a[0], y + 0.05, a[2]); const b = P(q, 3); p.yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
    Game.cam.snap(p); Game.cam.yaw = p.yaw; Game.W.updateCells(p.pos.x, p.pos.z, 360); Game.cellT = 0;
    say(`Speed test ${B.i + 1} of ${LINES.length}: ${q.name}`);
  }
  function part() {
    const k = B.parts.length, Q = PARTS[k]; if (!Q) { Paint.probe = null; return finish(); }
    if (!k) { const q = B.q = place(LINES[0]), p = Game.player; WX.S.mode !== 'clear' && WX.set('clear', true); Sky.phase = q.hour; p.rail = null; p.mode = 'ground'; p.vel.set(0, 0, 0); const y = Game.W.groundAt(q.x, q.z, terrainAt(q.x, q.z) + 1.5).y; p.pos.set(q.x, y + 0.05, q.z); p.yaw = Math.atan2(q.dx, q.dz); Game.cam.snap(p); Game.cam.yaw = p.yaw; Game.W.updateCells(p.pos.x, p.pos.z, 360); }
    G.dpr = G.dprMax * (Q[1].dpr || 1); G.renderer.setPixelRatio(G.dpr); Paint.probe = Q[1]; B.stage = 'part'; B.t = 0; B.n = 0; B.gpu = []; B.cpu = []; say(`Speed test: what a picture is made of, ${k + 1} of ${PARTS.length}`);
  }
  // takes the place of the player's own moves (called by the loop while a test runs): along the line, with all the usual physics and camera work
  function ride(dt, now) {
    if (B.stage === 'pace' || B.stage === 'part') { Sky.phase = B.q ? B.q.hour : Sky.phase; return; }
    const q = B.q, p = Game.player, v = q.v || 7; B.s += v * dt; const a = P(q, B.s), b = P(q, B.s + 0.5), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    p.grindCD = 9; p.vel.x = (b[0] - a[0]) / l * v; p.vel.z = (b[2] - a[2]) / l * v; p.update(dt, Game.cam.yaw, now); p.pos.x = a[0]; p.pos.z = a[2]; if (a[1] != null) { p.pos.y = a[1]; p.vel.y = 0; p.mode = 'ground'; } Sky.phase = q.hour;
  }
  const begin = () => { T0 = performance.now(); if (B) G.renderer.info.reset(); }, drawn = () => { T1 = performance.now(); };
  // after the picture has been handed over
  function end(now, raw) {
    if (!B) { tally(raw); return; }
    if (B.stop) return finish();
    B.t += raw; const T2 = performance.now(), ms = raw * 1000;
    if (B.stage === 'pace') { if (B.t > 0.3) B.pace.push(ms); if (B.pace.length >= 45) { B.beat = med(B.pace, 0.5); next(); } return; }
    if (B.stage === 'warm') { if (B.t > WARM) { B.stage = 'free'; B.t = 0; } return; }
    if (B.stage === 'free') { if (B.frames.length || B.t > 0) B.frames.push(ms); if (B.t > RIDE) { B.stage = 'sync'; B.n = 0; } return; }
    // timed one by one: ask for one pixel back, which only comes once everything before it has been drawn
    const gl = G.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const T3 = performance.now();
    if (B.stage === 'part') { if (B.n++ > 5) { B.cpu.push(T2 - T0); B.gpu.push(T3 - T0); } if (B.n >= 26) { B.parts.push({ name: PARTS[B.parts.length][0], ms: med(B.gpu, 0.5), cpu: med(B.cpu, 0.5) }); part(); } return; }
    if (B.n++ > 1) { B.cpu.push(T2 - T0); B.gpu.push(T3 - T2); B.work.push(T3 - T0); B.logic = (B.logic || 0) + T1 - T0; const I = G.renderer.info.render; B.draw = Math.max(B.draw, I.calls); B.tri = Math.max(B.tri, I.triangles); }
    if (B.n >= SYNC) {
      const f = B.frames, w = f.slice().sort((x, y) => y - x), n5 = Math.max(1, Math.round(f.length * 0.05));
      B.rows.push({ name: B.q.name, fps: 1000 / mean(f), low: 1000 / mean(w.slice(0, n5)), long: w[0], miss: f.filter(m => m > B.beat * 1.5).length / f.length, work: med(B.work, 0.5), cpu: mean(B.cpu), logic: B.logic / B.cpu.length, gpu: mean(B.gpu), draw: B.draw, tri: B.tri }); B.logic = 0; next();
    }
  }
  function finish() {
    const k = B.keep, p = Game.player, rows = B.rows, beat = B.beat || 16.7, was = B.was, whole = rows.length === LINES.length, parts = B.parts && B.parts.length === PARTS.length ? B.parts : null; B = null; if (Paint.on) Paint.probe = null; if (G.dpr !== G.dprMax) { G.dpr = G.dprMax; G.renderer.setPixelRatio(G.dpr); }
    G.renderer.info.autoReset = true; Game.noRender = 0; Game.setQ(k.q); if (WX.S.mode !== k.wx) WX.set(k.wx, true); if (k.yr === 'auto' && WX.year) WX.year('auto'); Sky.phase = k.phase; p.pos.copy(k.pos); p.yaw = k.yaw; p.vel.set(0, 0, 0); p.mode = 'ground'; p.hop = null; Game.cam.snap(p); Game.cam.yaw = p.yaw; Game.W.updateCells(p.pos.x, p.pos.z, 360);
    el('bench').hidden = true; document.body.classList.remove('bench'); document.body.classList.add('playing'); pause(true);
    if (!rows.length) return;
    const g = G.renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), before = load(LS, []);
    last = { at: Date.now(), ver: ver(), beat, was, whole, rows, parts, chip: x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '', px: [G.renderer.domElement.width, G.renderer.domElement.height], dpr: G.dprMax, screen: [screen.width, screen.height, window.devicePixelRatio], load: Game.loadMs || 0, cut: Boot.cut, look: Paint.on ? 'painted' : 'simple', app: matchMedia('(display-mode: standalone)').matches || !!navigator.standalone };
    if (whole) { before.push(last); save(LS, before.slice(-6)); }
    show(last);
  }

  // ---------- while you play: a tally of picture times for each district ----------
  let play = null, since = 0;
  function tally(raw) {
    if (Game.state !== 'play' || Game.noRender || raw > 0.4 || raw <= 0 || Game.t < 5) return;
    if (!play) { play = load(LP, null); if (!play || play.ver !== ver()) play = { ver: ver(), d: {} }; }
    const k = Sound.place || '?', D = play.d[k] || (play.d[k] = { n: 0, ms: 0, h: new Array(41).fill(0), q: 0 }), ms = raw * 1000; D.n++; D.ms += ms; D.q += Game.q || 0; D.h[Math.min(40, Math.floor(ms / 2.5))]++;
    if ((since += raw) > 20) { since = 0; save(LP, play); }
  }
  const played = () => { const L = play || load(LP, null); if (!L || L.ver !== ver()) return []; return Object.entries(L.d).filter(([, D]) => D.ms > 15000).map(([k, D]) => { let n = 0, s = 0, want = D.n * 0.05; for (let i = 40; i >= 0 && n < want; i--) { const c = Math.min(D.h[i], want - n); n += c; s += c * (i + 0.5) * 2.5; } return { name: k === 'lido' ? 'Lido' : k === 'isle' ? 'Isle' : (PLAN.byKey[k] || { name: k }).name, min: D.ms / 60000, fps: 1000 * D.n / D.ms, low: n ? 1000 * n / s : 0, q: D.q / D.n }; }).sort((a, b) => b.min - a.min); };

  // ---------- the results ----------
  const f0 = (v) => String(Math.round(v)), f1 = (v) => v.toFixed(1), cap = (R) => Math.min(60, Math.round(1000 / R.beat)), DUE = 1000 / 60;      // (the measure is always 60 a second: 16.7 ms for each picture)
  const previous = (R) => { const L = load(LS, []).filter(o => o.at !== R.at && o.look === R.look); return L.length ? L[L.length - 1] : null; };
  function verdict(R) {
    const c = cap(R), slow = R.rows.filter(r => r.fps < c * 0.93), worst = R.rows.slice().sort((a, b) => b.work - a.work)[0], room = DUE - Math.max(...R.rows.map(r => r.work));
    return (c < 45 ? `This screen only asks for ${c} pictures a second right now: is Low Power Mode on? ` : '') + (slow.length ? `It falls short of ${c} a second in ${slow.length} of ${R.rows.length} places, most at “${slow.slice().sort((a, b) => a.fps - b.fps)[0].name}”.` : `It holds ${c} pictures a second everywhere.`) + ` The heaviest place is “${worst.name}”: ${f0(worst.work)} ms of work for each picture${room > 1 ? `, out of ${f1(DUE)} ms, so ${f0(room / DUE * 100)} % is to spare` : `; at 60 a second there are ${f1(DUE)} ms`}.`;
  }
  function text(R) {
    const o = previous(R), pad = (s, n) => String(s).padEnd(n), lp = (s, n) => String(s).padStart(n), L = [`Downtone speed test · version ${R.ver} · ${new Date(R.at).toISOString().slice(0, 16).replace('T', ' ')} UTC`, `${R.chip || 'graphics chip not named'} · screen ${R.screen.join(' x ')} · drawn at ${R.px.join(' x ')} · ${R.look} · ${R.app ? 'home screen' : 'browser'} · ${/OS (\d+_\d+)/.test(navigator.userAgent) ? 'iOS ' + RegExp.$1.replace('_', '.') : navigator.platform}`, `screen rate ${cap(R)}/s · city built in ${f1(R.load / 1000)} s · quality step in play before the test: ${R.was} (0 = full)`, ...(R.cut ? [`starts that broke off half way and began again: ${R.cut.n}, the last on ${new Date(R.cut.when).toISOString().slice(0, 16).replace('T', ' ')} UTC at “${R.cut.where}”`] : []), '', pad('place', 24) + ['fps', 'low5%', 'miss%', 'longest', 'work', 'cpu', 'logic', 'gpu', 'draws', 'ktri'].map(s => lp(s, 8)).join('')];
    for (const r of R.rows) L.push(pad(r.name, 24) + [f1(r.fps), f1(r.low), f1(r.miss * 100), f0(r.long), f1(r.work), f1(r.cpu), f1(r.logic), f1(r.gpu), r.draw, f0(r.tri / 1000)].map(s => lp(s, 8)).join(''));
    if (R.parts) { const a = (R.parts[0].ms + R.parts[R.parts.length - 1].ms) / 2; L.push('', `what a picture is made of (${R.rows[0].name}, standing): ${f1(a)} ms in all (${R.parts[0].ms.toFixed(1)} at first, ${R.parts[R.parts.length - 1].ms.toFixed(1)} at last); less, without`); for (const q of R.parts.slice(1, -1)) L.push(pad(q.name, 36) + lp(f1(a - q.ms), 8)); }
    if (o) { L.push('', `the test before (version ${o.ver}, ${new Date(o.at).toISOString().slice(0, 16).replace('T', ' ')} UTC): fps / work`); for (const r of o.rows) L.push(pad(r.name, 24) + lp(f1(r.fps), 8) + lp(f1(r.work), 8)); }
    const pl = played(); if (pl.length) { L.push('', 'while playing (this version): minutes, fps, low5%, mean quality step'); for (const r of pl) L.push(pad(r.name, 24) + [f1(r.min), f1(r.fps), f1(r.low), f1(r.q)].map(s => lp(s, 8)).join('')); }
    return L.join('\n');
  }
  function show(R) {
    const o = previous(R), c = cap(R), pl = played(), scale = Math.max(DUE * 1.35, ...R.rows.map(r => r.work)), was = (r) => { const q = o && o.rows.find(p => p.name === r.name); return q ? r.work - q.work : null; };
    const row = (r) => { const d = was(r), tone = r.work > DUE ? 'over' : r.work > DUE * 0.8 ? 'near' : 'ok'; return `<tr><th scope="row">${r.name}<span class="bar ${tone}"><i style="width:${(Math.min(1, r.work / scale) * 100).toFixed(1)}%"></i><u style="left:${(DUE / scale * 100).toFixed(1)}%"></u></span></th><td>${f0(r.fps)}</td><td>${f0(r.low)}</td><td>${f1(r.work)}${d === null ? '' : `<em>${d > 0 ? '+' : '−'}${f1(Math.abs(d))}</em>`}</td></tr>`; };
    el('benchOut').innerHTML = `<p class="lead">${verdict(R)}</p><table><thead><tr><th scope="col">Place</th><th scope="col">Pictures<br>a second</th><th scope="col">Slowest<br>5 %</th><th scope="col">Work,<br>ms</th></tr></thead><tbody>${R.rows.map(row).join('')}</tbody></table><p class="note">The bar is the work for one picture. The mark on it is ${f1(DUE)} ms: past it, full quality can’t keep up with 60 a second, and in play the game softens the picture a little to stay smooth.${o ? ` Small figures: the change in work since the test before (${new Date(o.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}).` : ''}</p>` + (pl.length ? `<h3>While you played</h3><table><thead><tr><th scope="col">District</th><th scope="col">Pictures<br>a second</th><th scope="col">Slowest<br>5 %</th><th scope="col">Minutes</th></tr></thead><tbody>${pl.map(r => `<tr><th scope="row">${r.name}</th><td>${f0(r.fps)}</td><td>${f0(r.low)}</td><td>${f1(r.min)}</td></tr>`).join('')}</tbody></table>` : '');
    { const Q = R.parts, a = Q && (Q[0].ms + Q[Q.length - 1].ms) / 2; if (Q) el('benchOut').innerHTML += `<h3>What a picture is made of</h3><table><thead><tr><th scope="col">Left out (downtown, ${f1(a)} ms in all)</th><th scope="col">Saves, ms</th></tr></thead><tbody>${Q.slice(1, -1).map(q => `<tr><th scope="row">${q.name}</th><td>${f1(a - q.ms)}</td></tr>`).join('')}</tbody></table>`; }
    el('benchCopy').textContent = 'Copy the numbers'; el('benchRes').hidden = false; el('pause').hidden = true; last = R;
  }
  function init() {
    el('btnBench').onclick = start; el('benchStop').onclick = () => { if (B) B.stop = true; };
    const L = load(LS, []); last = L[L.length - 1] || null; el('btnBenchLast').hidden = !last; el('btnBenchLast').onclick = () => last && show(last);
    el('benchBack').onclick = () => { el('benchRes').hidden = true; el('pause').hidden = false; el('btnBenchLast').hidden = !last; }; el('benchAgain').onclick = () => { el('benchRes').hidden = true; start(); };
    el('benchCopy').onclick = async () => { const t = text(last); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length); try { ok = document.execCommand('copy'); } catch (e2) {} a.remove(); } el('benchCopy').textContent = ok ? 'Copied' : 'Copying is blocked here'; };
  }
  return { init, start, ride, begin, drawn, end, text, place, LINES, get on() { return !!B; }, get last() { return last; }, stop() { if (B) B.stop = true; } };
})();
