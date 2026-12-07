// 改了 index.html 之後，把 V 的版本號 +1，使用者才會拿到新版
const V = "mv-v17", IMG = "mv-img";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  const freshShell = SHELL.map(url => new Request(url, { cache: "reload" }));
  e.waitUntil(caches.open(V).then(c => c.addAll(freshShell)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (u.hostname === "image.tmdb.org") {
    e.respondWith(caches.open(IMG).then(async c => {
      const hit = await c.match(r);
      if (hit) return hit;
      try { const res = await fetch(r); c.put(r, res.clone()); return res; } catch { return Response.error(); }
    }));
    return;
  }
  if (u.origin !== location.origin) return;
  const key = new Request(u.origin + u.pathname); // 不把網址上的 ?key= 存進快取
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(key);
    const net = fetch(r).then(res => { if (res.ok) c.put(key, res.clone()); return res; }).catch(() => hit);
    e.waitUntil(net);
    return hit || net;
  }));
});
