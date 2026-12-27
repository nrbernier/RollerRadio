// The soundtrack page's keeper: saves the whole page on the device and hands it out from there, so it opens without the network.
// build.py writes sw.js from this file, with the list of files and their SHA-256. Any change to the page changes sw.js; the browser
// notices on the next visit and fetches only the files that differ, each checked before it is kept. The new version then waits
// until the page is closed, or until you ask for it with the button at the foot of the page: it never cuts a tune short.
const CACHE = 'downtone-soundtrack', FILES = /*FILES*/{};
const here = (p) => new URL(p, self.location.href), key = (p) => here(p).href + '?sha=' + FILES[p].sha, BY = new Map(Object.keys(FILES).map(p => [here(p).pathname, p])); BY.set(here('./').pathname, 'index.html');
const sha = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
const tell = async (m) => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(m); };
async function fill() {
  const cache = await caches.open(CACHE), todo = []; for (const p in FILES) if (!(await cache.match(key(p)))) todo.push(p);
  const all = todo.length; let n = 0; if (!all) return;
  const one = async () => { for (let p; (p = todo.shift());) {
    let buf = null; for (const again of [false, true]) { const r = await fetch(here(p).href + (again ? '?fresh=' + FILES[p].sha.slice(0, 10) : ''), { cache: again ? 'no-store' : 'default' }); if (!r.ok) continue; const b = await r.arrayBuffer(); if (await sha(b) === FILES[p].sha) { buf = b; break; } }
    if (!buf) { todo.length = 0; throw new Error('incomplete: ' + p); }
    await cache.put(key(p), new Response(buf, { headers: { 'Content-Type': FILES[p].type } })); tell({ progress: ++n / all });
  } };
  await Promise.all([one(), one(), one(), one()]);
}
self.addEventListener('install', (e) => e.waitUntil(fill()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), keep = new Set(Object.keys(FILES).map(key)); for (const q of await cache.keys()) if (!keep.has(q.url)) await cache.delete(q);
  await self.clients.claim();
})()));
self.addEventListener('message', (e) => {
  if (e.data === 'switch') self.skipWaiting();
  if (e.data === 'check') e.waitUntil(fill().then(() => e.source.postMessage({ whole: true }), () => e.source.postMessage({ whole: false })));      // (the browser may have thrown something out)
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), p = BY.get(u.pathname); if (e.request.method !== 'GET' || u.origin !== self.location.origin || !p || u.searchParams.has('fresh')) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(key(p))).then(r => r || fetch(e.request)));
});
