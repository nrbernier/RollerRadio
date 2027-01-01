// The soundtrack page's keeper: saves the whole page on the device and hands it out from there, so it opens without the network.
// build.py writes sw.js from this file, with the list of files and their SHA-256. Any change to the page changes sw.js; the browser
// notices on the next visit and fetches only the files that differ, each checked before it is kept. The new version then waits
// until the page is closed, or until you ask for it with the button at the foot of the page: it never cuts a tune short.
const CACHE = 'downtone-soundtrack', FILES = {
"index.html": {
"sha": "b212eaeba52ccbd16bd24b20bcb21e2fde12b2b434f20a33c6bbc5c9a18dce9c",
"type": "text/html; charset=utf-8"
},
"engine.js": {
"sha": "bbadbadbfb33592e8198ac62c9994ead8b45ad2f91f29d14179679562bd01060",
"type": "text/javascript"
},
"soundtrack.webmanifest": {
"sha": "c5182fa657eebbcfde3b215cadcf52a22932f42dcb4cbc3c98f0c783d0e7b8aa",
"type": "application/manifest+json"
},
"img/arcade.jpg": {
"sha": "199318275c5c7c28606100c28f056192800c82153275eb890a7dea22fa45df9e",
"type": "image/jpeg"
},
"img/arch.jpg": {
"sha": "4d49dafe16f90e7e9dd953ecd0911f4d9533498e652ac5d9683552b792fb5698",
"type": "image/jpeg"
},
"img/aurora.jpg": {
"sha": "99ce7ef3c7df050cc3ebe12e7fa76b94a679d8dfc970ac4a10c58439f24224f5",
"type": "image/jpeg"
},
"img/autumn.jpg": {
"sha": "344259159d32f523cd4735926cf086f474650c71002e9920d74609c420c505f4",
"type": "image/jpeg"
},
"img/band.jpg": {
"sha": "5a6d8471e9379934f02af89d75d3a77379a3f9cf585c3239cdf1dfbf7398e88b",
"type": "image/jpeg"
},
"img/baths.jpg": {
"sha": "439b90a3881dcb98f3ff8436b34dfd9219eb7aec428cb1214a166182969970f2",
"type": "image/jpeg"
},
"img/bell.jpg": {
"sha": "c44cec9cdcb8d94e526b7fc3cffda2da45a93fae3e9090779eac11858cf33dc0",
"type": "image/jpeg"
},
"img/biodome.jpg": {
"sha": "cc136038686776481ee894ba5187effe47baf59df232913b5f881e0d77820110",
"type": "image/jpeg"
},
"img/busk_accordion.jpg": {
"sha": "b12d62977ab8b30f74d31b3b5112c825b3f809773493e308ab074459980ad6ca",
"type": "image/jpeg"
},
"img/busk_flute.jpg": {
"sha": "c2cdbf5a0287f1fe6d83b1bb3f015fbb02d95ed6b4fc67a85660171a3d3eb9db",
"type": "image/jpeg"
},
"img/busk_lute.jpg": {
"sha": "de5b9de9cb982cdd5960c22031b13778021ed153921f186fa884f6240d5b4564",
"type": "image/jpeg"
},
"img/busk_oud.jpg": {
"sha": "cecb70c6b66f957036d99b395fb2a983e47301343762bd21c41459a8548d781c",
"type": "image/jpeg"
},
"img/busk_pan.jpg": {
"sha": "2323f4ef09164ba4e4a1024c872a9fd2eb6b85db7804bb13dfc58ceef13f7461",
"type": "image/jpeg"
},
"img/busk_sax.jpg": {
"sha": "9c11a2c219c0b1904fb9564e57fc79393658e3997d9eb47fee123cd0f1cae976",
"type": "image/jpeg"
},
"img/busk_trumpet.jpg": {
"sha": "e546c224d7e0dd056ad09fa303b38d3b3504f2599398de721fe8ed2abdc4ebd4",
"type": "image/jpeg"
},
"img/carousel.jpg": {
"sha": "208e0b22a9b1f358535537839396eb73ba293ec236b5cb407b8add601adb8927",
"type": "image/jpeg"
},
"img/castle.jpg": {
"sha": "3e76ae403895ef7a9b9d586c88ccf8d9d4c263752fea1bceae8c44ae45fe5622",
"type": "image/jpeg"
},
"img/cellar.jpg": {
"sha": "b45aab949e24149c817d828d8e5421e5819cab84e5f45855d6b4b03c0bd7b9dc",
"type": "image/jpeg"
},
"img/cinema.jpg": {
"sha": "63f2950d26f0fc7e4b92dcdbbd6dcf0919a7bee30aae3e3e8529c46a9e78faec",
"type": "image/jpeg"
},
"img/crag.jpg": {
"sha": "9d66ca61bbdcca30e42cc2549bab15f5207d0403a0ded19b9c7c789186173771",
"type": "image/jpeg"
},
"img/crystal.jpg": {
"sha": "00c1e29fdf9fe46886ae297f01fe94fb71e209882cdd03a2180bec03772a875c",
"type": "image/jpeg"
},
"img/cubist.jpg": {
"sha": "79eba3752ef30daed59fb8d7f5db04fecbd6efb7da5809f975eaafaaabf59267",
"type": "image/jpeg"
},
"img/dawn.jpg": {
"sha": "033ee10daee12a3fc5bf753c8e3b4e622f75b780b274962c405c32b6dd40299e",
"type": "image/jpeg"
},
"img/deck.jpg": {
"sha": "0e1a4000f0fc21192e9477cc6ece6cad11e1d7e20197c295e9d3399efd9c04d6",
"type": "image/jpeg"
},
"img/diner.jpg": {
"sha": "2aed1d4de94bbf480e1c9cf415ad92b1c6f0f38a3f96edbca051983d9867880c",
"type": "image/jpeg"
},
"img/dish.jpg": {
"sha": "b22780b1378cea4be8f4db7ad0254ed07fb4aa7d737842a86ed994126bef7b73",
"type": "image/jpeg"
},
"img/dish2.jpg": {
"sha": "b33820d29e3be98bf2ec920441ddefa625949661e5bb79701845a9184493a865",
"type": "image/jpeg"
},
"img/dish3.jpg": {
"sha": "015773b2abbb86c148cbdf9f921ee45c6a5301f43b594a3737fc6f35ccd7d947",
"type": "image/jpeg"
},
"img/dome_ice.jpg": {
"sha": "ba401d17d5405b823832ab1c497b6704f2decca22dbbf7d417d5aa37c6a95934",
"type": "image/jpeg"
},
"img/dome_rain.jpg": {
"sha": "126d1c6cb5544145ff76ec21fe7ccef5f17c164dac23a1cfa4921768e2d3ffc6",
"type": "image/jpeg"
},
"img/dome_sav.jpg": {
"sha": "b83acf2f26ad9dcf66d013fc72a356a53f40a41806b90b44adb977ecf7b01117",
"type": "image/jpeg"
},
"img/dome_sea.jpg": {
"sha": "9ba3b890fc5e4d4dd75099eed5e10b936b765c6f515a02f4dae8437e4356ed20",
"type": "image/jpeg"
},
"img/dome_wood.jpg": {
"sha": "9458e1cfb1666325b07382735a07a1cb9d4790823526e31574540b7971464964",
"type": "image/jpeg"
},
"img/fair.jpg": {
"sha": "541407e452af6691b411d60a7354317d38f6ab13c3fff26325507b141c2abb6e",
"type": "image/jpeg"
},
"img/ferris.jpg": {
"sha": "7920e1f5ec3f20910c9a9a4831ba7f771f8ec94be727ee06904c4dee9f89ad34",
"type": "image/jpeg"
},
"img/fire.jpg": {
"sha": "1671c9975cb5615b5d0141ff3731f4bf04d6177d8343a540af381af64c820850",
"type": "image/jpeg"
},
"img/fog.jpg": {
"sha": "9739bf3ff1dee3a641770eebf54fc852538626b01edcdb2bca5cfcc2f493c6f8",
"type": "image/jpeg"
},
"img/glass.jpg": {
"sha": "a8e7d1d5252d017968f10ea8ed2c7a610fd314d8d1ce6e8814c753a9b4ad22af",
"type": "image/jpeg"
},
"img/glide.jpg": {
"sha": "8d5005283457bb343bc5997d4727b1120559a1c4e70e738e8de9fff349f977b4",
"type": "image/jpeg"
},
"img/gold.jpg": {
"sha": "c11a97a8dcedcf24241593f6d18c6e1a1218557e2da5aeef126fcaa9849c9c0e",
"type": "image/jpeg"
},
"img/gondola.jpg": {
"sha": "509ac72af7659884ef481a8a2b005511b5ab319876c1ec40af3cf55f5564e1f7",
"type": "image/jpeg"
},
"img/hokusai.jpg": {
"sha": "6eb3cc2a1d33248d60f9d4a869398211d1daa9ef308a9cf9fa8028daf5808983",
"type": "image/jpeg"
},
"img/ink.jpg": {
"sha": "012d43f67eaa02d1a00b1aca5d3863f0f561a62c2f8a74234fd176cf7d0638fc",
"type": "image/jpeg"
},
"img/kandinsky.jpg": {
"sha": "3a4339f88db69966f3b11d64802f872a36417c973cbb49e8a6f5526f48aa35a9",
"type": "image/jpeg"
},
"img/klimt.jpg": {
"sha": "0a5f2df5cf934df80ae609361f21b19a4b770ba0c3c77536043375dcaf5189d3",
"type": "image/jpeg"
},
"img/library.jpg": {
"sha": "97a0320db85389a5fde8faaa848193d4941a3134779f5511550fc6862a0fc81d",
"type": "image/jpeg"
},
"img/light.jpg": {
"sha": "5da06462b7b3ae5d182a8c96478d368687df7d487fb50db72f8a0123855f584c",
"type": "image/jpeg"
},
"img/map.png": {
"sha": "edf708fd1b79a0668a5c8dc97bab90ef44e6684ecc7c28edd1867c759fd4e179",
"type": "image/png"
},
"img/march.jpg": {
"sha": "62e56749315a5bfd041dabd533fc2e901274d7770312d1e4e36aa22f51e2e27b",
"type": "image/jpeg"
},
"img/metro.jpg": {
"sha": "3981c274c29b046170a1b47c25fed53504cb5a30d9f103777650b4e3e07d5209",
"type": "image/jpeg"
},
"img/mine.jpg": {
"sha": "c8e4e115c6f6664d447081e160ed0b3fa2a58290d6b7271b31879bd06f0d40a5",
"type": "image/jpeg"
},
"img/minster.jpg": {
"sha": "307d80ba4ff2981916bc38cb3a8c27cafdc90794ec528396c7dd716e3b4d8c6e",
"type": "image/jpeg"
},
"img/museum.jpg": {
"sha": "e418f77eeeafb3373a245ff8d0495287169c94de035edd72588f7e07fad37017",
"type": "image/jpeg"
},
"img/n_business.jpg": {
"sha": "0ae81ae3119cc9e058ab6ead30ff58b97d25bded4677289f1a066749b5035c8c",
"type": "image/jpeg"
},
"img/n_canals.jpg": {
"sha": "adfdf900e29d4438c016f403227556037b2c4277e847d6c32e9cf284c779ba67",
"type": "image/jpeg"
},
"img/n_docks.jpg": {
"sha": "2bbd0731397b2a1ab3d01626e319cf4fb44314a112dd3ae3872f4c2c94b8e886",
"type": "image/jpeg"
},
"img/n_isle.jpg": {
"sha": "3385c26bd6f82ffe27394dc29b043cf3d4de43c77d247af793a0dffee3b1bfc8",
"type": "image/jpeg"
},
"img/n_lake.jpg": {
"sha": "03ef474088eda6ae5237ad84648f98e4efbc8563c7b9b5a60b7489ba934ab085",
"type": "image/jpeg"
},
"img/n_lido.jpg": {
"sha": "fcacd0181bfa47a12eb30e4da6b4bcabe2d831e625103331d9fc77ce3eb1e63d",
"type": "image/jpeg"
},
"img/n_market.jpg": {
"sha": "2973de8b6e849e8b42f392fc673ed76100b8b3141b2cfb30194b1ecf79375766",
"type": "image/jpeg"
},
"img/n_obs.jpg": {
"sha": "971ebbe4487efb295092641280f0fa1985012f66abeb2ed4dbbd0b19827ac5ff",
"type": "image/jpeg"
},
"img/n_oldtown.jpg": {
"sha": "02ac9d26c956491ba0ac72f8958082d9df5a8cba6da7d02a74e9762244902651",
"type": "image/jpeg"
},
"img/n_park.jpg": {
"sha": "886c95d0b5b91fecb876442d321543664ea5421cffac3f4deb75e34e5388dc1f",
"type": "image/jpeg"
},
"img/opera.jpg": {
"sha": "b1f059aea25a441b297d1215209b2f393b4a379860966ea39f7938042d93d5b1",
"type": "image/jpeg"
},
"img/p_business.jpg": {
"sha": "9c6d4fffee1ac1bd8b0e6257a4449fb8f994aa52166680ac09a9390641f46f2a",
"type": "image/jpeg"
},
"img/p_canals.jpg": {
"sha": "e0b32ef23e97ad7dd8363ff7b23074eec537a989d0cf361115e57815321088e5",
"type": "image/jpeg"
},
"img/p_docks.jpg": {
"sha": "e882c78366832d85fa9b17afa217759f7c8839af1d20b5b4d3bcc4ef599e38ed",
"type": "image/jpeg"
},
"img/p_isle.jpg": {
"sha": "9e67ef5c374b1330c99192945b775ba75fdef187f1dd0d895b1bc2aa008835ab",
"type": "image/jpeg"
},
"img/p_lake.jpg": {
"sha": "d0c9888eb2a6c6931752074d746c71bed3ac2a5cee3b9c6b14150bc0a8b1c8cc",
"type": "image/jpeg"
},
"img/p_lido.jpg": {
"sha": "be6f146fe9925075eada6e427e5af0f3693dcdac6dac72631c7e7552f1fb3177",
"type": "image/jpeg"
},
"img/p_market.jpg": {
"sha": "09587f140314a9f5b6f9710196a73c8ac8e8f2bfe297a3f89debe98248304b08",
"type": "image/jpeg"
},
"img/p_obs.jpg": {
"sha": "5149588edb6411902bae4d07e9fb01d8f3b19826cdddf93b524d8336a7295614",
"type": "image/jpeg"
},
"img/p_oldtown.jpg": {
"sha": "910c9ed09014730deac68c440c64833707a89f4ab6dab46949d08f4213c4fdc7",
"type": "image/jpeg"
},
"img/p_park.jpg": {
"sha": "cf2a8368f28908b113d9a0e5f5a0451fa06a658cdbf38651cb0f1e468a019452",
"type": "image/jpeg"
},
"img/pond.jpg": {
"sha": "467fac911cb928c6b583fc79a129c5e92b8115bff52e2ceb44808d1d4f3c324d",
"type": "image/jpeg"
},
"img/quarry.jpg": {
"sha": "92d77e39575e53b9824373c2e71a244dedcee2195009993c7f40497f44a77d4c",
"type": "image/jpeg"
},
"img/rain.jpg": {
"sha": "620156c92e76cac05dd4687c475b6d116e9899fdd771f23ceb40ffc508a7d8ad",
"type": "image/jpeg"
},
"img/rembrandt.jpg": {
"sha": "1f2dbc2560c58a172dd94fcd4604751f8094512550bb195bbe3c353c3febd597",
"type": "image/jpeg"
},
"img/rink.jpg": {
"sha": "6a378a24ed77bcc4ac1f718aa572b787f21b285888c8f77a3735dd5d457fa0c3",
"type": "image/jpeg"
},
"img/river.jpg": {
"sha": "65eceb039fb15d4b3448e0bcdbde57eb8d0bf3aa30b2c6b082e70f4705056060",
"type": "image/jpeg"
},
"img/roman.jpg": {
"sha": "2c9516ad153000fdc99fa7bac864756136064adeb292cd7cbc6125a2d9c1d0b7",
"type": "image/jpeg"
},
"img/roof.jpg": {
"sha": "e8ed127f947bc2e1135d59dbc0da14a6512d83045a4043beb7d85df957957a22",
"type": "image/jpeg"
},
"img/schiele.jpg": {
"sha": "706f21cbad1686a62589293803a82b2c06feb5ca64a6cb8759dfae64e065ec3d",
"type": "image/jpeg"
},
"img/shapes.jpg": {
"sha": "031ae86da9791c7c7890e96ba99513a48f401123391dc8675d9baaaebff939c7",
"type": "image/jpeg"
},
"img/ship.jpg": {
"sha": "4d0506d21dfd5610f371a817fb66f4334474c51d0c02e9ae2267c2935cb943b3",
"type": "image/jpeg"
},
"img/site.jpg": {
"sha": "6c1e1c5787be3b7bed0712992eb606b45f3cd3884e930c3445534bc4a5e74d89",
"type": "image/jpeg"
},
"img/snow.jpg": {
"sha": "1831c5082aa86167ba14eb8f8eb08fd471b3c47fe641a507fc93ce24e253b7ca",
"type": "image/jpeg"
},
"img/spring.jpg": {
"sha": "e43e1bd627ab6891f2ac12d5dcd1e03618a847813d43e7c5dc890042910dfcc8",
"type": "image/jpeg"
},
"img/st_can.jpg": {
"sha": "f072d5cace644fa3bbed15ed5a000330fddb09e2343b66594f55cc5ce0bc0429",
"type": "image/jpeg"
},
"img/st_lake.jpg": {
"sha": "f1dfb5e6b8501b0a37d94c38694a3400fe219cf2207d41082894899eea262ccf",
"type": "image/jpeg"
},
"img/st_mkt.jpg": {
"sha": "5dbeed54fb641e3fecb6019ce79382db79c66f9d62918963c2d34312eb257658",
"type": "image/jpeg"
},
"img/st_old.jpg": {
"sha": "9234db68e7132853f109cab06e0b9f5f6c426d92d1823a3debd5f3364ce20219",
"type": "image/jpeg"
},
"img/stacks.jpg": {
"sha": "0694178f53ff5b68c722896943a662c3892784506517143fd6b26b15c24665de",
"type": "image/jpeg"
},
"img/steamer.jpg": {
"sha": "82d9f5c7a68e6e9dad741381a1e2731e76ab9ee854dea51e85bf75126c40f524",
"type": "image/jpeg"
},
"img/stilllife.jpg": {
"sha": "6c91a022f3e45b1645ebc12fad9108f1fb420bacf677d0e7e607d44508ac4e8f",
"type": "image/jpeg"
},
"img/summer.jpg": {
"sha": "467fac911cb928c6b583fc79a129c5e92b8115bff52e2ceb44808d1d4f3c324d",
"type": "image/jpeg"
},
"img/tower.jpg": {
"sha": "db5bfc19104106b2b0bf2e13b29f1b21a0ee66200d28f84d315a2081be634e9d",
"type": "image/jpeg"
},
"img/under.jpg": {
"sha": "48ce1d71e14f53e6793de1ee44a51abf14828723eb406ae9b12c92937737e7fd",
"type": "image/jpeg"
},
"img/winter.jpg": {
"sha": "08367b11072275d79a796636912d1a1d7261ca7fc8d9d7cd05b2199d29b84394",
"type": "image/jpeg"
},
"img/wood.jpg": {
"sha": "25c97a9e1e2581156a6c6896097dec1aed3524adc438619ea469f1a720a01cf5",
"type": "image/jpeg"
},
"../../lib/fraunces-5.3.2.woff2": {
"sha": "460720442a1e802a99354e83b86bb39c1aef13bf3ccf421affa5cfcd34a302ae",
"type": "font/woff2"
},
"../../lib/m-plus-rounded-1c-5.3.1.woff2": {
"sha": "9a7980fa96341230341fd240f68d14a327c8b856d260eeff2e426db78b7eab87",
"type": "font/woff2"
},
"../../icons/soundtrack-32.png": {
"sha": "1fcfb6c68471a50f7d6969b418c7d4a27ea665c1f1cbdab4c5091e9c766d784e",
"type": "image/png"
},
"../../icons/soundtrack-192.png": {
"sha": "0b0deae5aab4d27d2b5eadd807c87be77f2640dcf1dd1323d11960a43e07c37a",
"type": "image/png"
},
"../../icons/soundtrack-512.png": {
"sha": "1ff476974ddc2a502e1b6c4d31ec58801f3d496e708659ee53c419a3efb8c476",
"type": "image/png"
},
"../../icons/soundtrack-apple-touch-icon.png": {
"sha": "da747269dc933d009c83430d58e4da2d4a96e3914d8ae31d6a45fc4e538cfcce",
"type": "image/png"
}
};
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
