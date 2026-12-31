/* dustdevil-v5-sw.js
   BLUE PHONE: keeps a copy of the app on the phone so it opens with no internet.
   A fresh copy from the network wins. The stored copy steps in when the network fails or takes over three seconds.
   Every sudosilo app shares one address on GitHub Pages, so this only touches its own folder and its own cache. */
"use strict";
const MINE = "dustdevil-", CACHE = MINE + "v6";
const FILES = ["./", "dustdevil-v5-app.js", "dustdevil-v5-clock.js", "dustdevil-v5-config.js", "dustdevil-v5-sounds.js", "dustdevil-v5-sync.js", "dustdevil-v6-station.js",
  "fonts/dustdevil-v4-bowlby.woff2", "fonts/dustdevil-v4-atkinson-400.woff2", "fonts/dustdevil-v4-atkinson-700.woff2"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(MINE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || !r.url.startsWith(self.registration.scope)) return;
  const page = r.mode === "navigate";
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = page ? "./" : r;
    const net = fetch(r).then(x => { if (x.ok) c.put(key, x.clone()); return x; });
    net.catch(() => {});
    const old = await c.match(key, { ignoreSearch: true });
    if (!old) return net;
    return Promise.race([net.then(x => x.ok ? x : old), new Promise(ok => setTimeout(ok, 3000, old))]).catch(() => old);
  })());
});
