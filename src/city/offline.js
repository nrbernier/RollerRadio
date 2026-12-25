// ============================================================
//  OFFLINE — the game is saved on the device at the first visit and opens from there ever after (city-sw.js serves it).
//  A look at the small file city-version.json says whether a newer one exists; it is only downloaded when you ask for it.
//  A new version is fetched whole and checked file by file (SHA-256) before it replaces the old one: a lost connection
//  half way leaves the game as it was. Only city.html has window.DOWNTONE (written by build.py): elsewhere this does nothing.
// ============================================================
const Offline = (() => {
  const ME = window.DOWNTONE, CACHE = 'downtone', on = !!(ME && 'serviceWorker' in navigator && window.caches && window.isSecureContext && window.crypto && crypto.subtle);
  const url = (p) => new URL(p, location.href.split(/[?#]/)[0]).href;
  const day = (d) => { const t = new Date(d); return isNaN(t) ? '' : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
  const say = (note, btn, busy) => { $('verNote').textContent = note; if (btn) $('btnVersion').textContent = btn; $('btnVersion').disabled = !!busy; };
  let newer = null, saved = false, working = false;

  async function latest() {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 10000);
    try { const r = await fetch(url('city-version.json') + '?fresh=' + Date.now(), { cache: 'no-store', signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
  }
  const sha = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
  // everything in memory first, then into the cache, the page itself last
  async function save(info, progress = () => {}) {
    const cache = await caches.open(CACHE), got = []; let n = 0;
    for (const f of info.files) {
      const have = await cache.match(url(f.path)); progress(++n / info.files.length);
      if (have && have.headers.get('X-Sha') === f.sha) continue;
      let buf = null;
      for (const again of info.version === ME.version ? [false, true] : [true]) {      // (the version now running: the browser may still have its files)
        const r = await fetch(url(f.path) + (again ? '?fresh=' + f.sha.slice(0, 10) : ''), { cache: again ? 'no-store' : 'default' }); if (!r.ok) continue;
        const b = await r.arrayBuffer(); if (await sha(b) === f.sha) { buf = b; break; }
      }
      if (!buf) throw new Error('incomplete: ' + f.path);
      got.push([url(f.path), new Response(buf, { headers: { 'Content-Type': f.type, 'X-Sha': f.sha } })]);
    }
    for (const [u, r] of got) await cache.put(u, r);
    const keep = new Set(info.files.map(f => url(f.path))); for (const q of await cache.keys()) if (!keep.has(q.url)) await cache.delete(q);
  }
  const idle = () => say(saved ? 'Saved on this device: it opens without a connection.' : '', newer ? 'Load the new version' : 'Check for a new version');

  async function update() {
    if (working) return; working = true; say('Looking…', null, true);
    try {
      let info; try { info = await latest(); } catch (e) { working = false; say('No connection. ' + (saved ? 'The saved game works without one.' : ''), 'Check for a new version'); return; }
      if (info.version === ME.version) { if (!saved) { await save(info); saved = true; } newer = null; $('newVersion').hidden = true; working = false; say('This is the latest version.', 'Check for a new version'); return; }
      const show = (k) => { const w = `Loading the new version… ${Math.round(k * 100)} %`; say(w, null, true); $('newVersion').textContent = w; }; show(0);
      await save(info, show); location.reload();
    } catch (e) { console.warn(e); working = false; idle(); say('It didn’t come through whole. Try again in a minute.'); $('newVersion').textContent = 'try the new version again'; }
  }

  // once the city stands
  async function init() {
    if (!on) return;
    $('verRow').hidden = $('verNote').hidden = false; $('verDate').textContent = day(ME.date); idle();
    $('btnVersion').onclick = update; const nv = $('newVersion'); nv.addEventListener('pointerdown', (e) => e.stopPropagation()); nv.onclick = (e) => { e.stopPropagation(); update(); };
    try {
      await navigator.serviceWorker.register('city-sw.js', { scope: './city.html', updateViaCache: 'none' });
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      const c = await caches.open(CACHE); saved = !!(await c.match(url('city.html'))); idle();
      const info = await latest(); if (working) return; working = true;
      if (!saved) { say('Saving the game on this device…', null, true); await save(info); saved = true; }      // (what is saved is always the newest)
      newer = info.version !== ME.version ? info : null; nv.hidden = !newer; working = false; idle();
    } catch (e) { working = false; idle(); }
  }
  return { init, update, get saved() { return saved; }, get newer() { return newer; } };
})();
