// Akış service worker: uygulama kabuğunu önbelleğe alır, çevrimdışı açılır.
const VERSION = "akis-2026-12-26-51";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png", "./icons/favicon.png"];

const ASSETS = ["./assets/app-cf2edec8.css", "./assets/c-GBGRFBDW.js", "./assets/c-THKITBLY.js", "./assets/main-GF7JWNVR.js", "./fonts/inter-400.woff", "./fonts/inter-500.woff", "./fonts/inter-600.woff", "./fonts/plexmono-400.woff", "./fonts/plexmono-700.woff"]; // derleme sırasında doldurulur: JS parçaları, stil, fontlar (adları içerik özetli)
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE.concat(ASSETS))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION && k !== "akis-paylas") await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("message", (e) => { if (e.data === "skip") self.skipWaiting(); });

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms));
self.addEventListener("fetch", (e) => {
  const req = e.request;
  // "Paylaş › Akış" (Android): metin sunucuya gitmez; burada saklanır, uygulama açılınca yeni plana dönüşür
  if (req.method === "POST" && req.url.startsWith(self.registration.scope + "paylas")) {
    e.respondWith((async () => {
      try {
        const f = await req.formData(), g = (k) => String(f.get(k) || "").slice(0, 8000);
        const c = await caches.open("akis-paylas");
        await c.put("./paylas-veri", new Response(JSON.stringify({ t: g("title"), x: g("text"), l: g("url") }), { headers: { "content-type": "application/json" } }));
        return Response.redirect("./?paylas=1", 303);
      } catch { return Response.redirect("./", 303); }
    })());
    return;
  }
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Firebase veri ve giriş istekleri her zaman ağdan gider
  if (/googleapis\.com|firebaseapp\.com|google\.com$/.test(url.hostname) && !url.pathname.includes("/firebasejs/")) return;
  if (req.mode === "navigate") {
    // önce ağ (en yeni sürüm), 3 sn'de gelmezse önbellek
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const res = await Promise.race([fetch(req.url, { cache: "no-store", credentials: "same-origin" }), timeout(4000)]);
        if (res.ok) cache.put("./index.html", res.clone());
        return res;
      } catch {
        return (await cache.match("./index.html")) || (await cache.match("./")) || Response.error();
      }
    })());
    return;
  }
  const sameOrigin = url.origin === self.location.origin;
  const sdk = url.hostname === "www.gstatic.com" && url.pathname.includes("/firebasejs/");
  if (!sameOrigin && !sdk) return;
  // önbellekten hemen ver, arkada tazele
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req);
    const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })());
});

/* ── anlık bildirim: Cloudflare Worker → FCM → burada gösterilir ── */
self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { m = { data: { title: "Akış", body: e.data ? e.data.text() : "" } }; }
  const d = m.data || m.notification || {};
  e.waitUntil(self.registration.showNotification(d.title || "Akış", {
    body: d.body || "",
    tag: d.tag || undefined,
    renotify: !!d.tag,
    icon: "./icons/icon-192.png",
    badge: "./icons/badge-96.png",
    vibrate: [180, 80, 180],
    requireInteraction: true,
    data: { id: d.id || "", url: d.url || "./" },
    actions: d.id ? [{ action: "tamamla", title: "Tamamla" }, { action: "ac", title: "Aç" }] : [],
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const { id } = e.notification.data || {};
  const done = e.action === "tamamla" && id;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const w = wins.find((c) => c.url.startsWith(self.registration.scope));
    if (w) { await w.focus().catch(() => {}); if (done) w.postMessage({ type: "tamamla", id }); return; }
    await self.clients.openWindow(done ? `./?tamamla=${encodeURIComponent(id)}` : "./");
  })());
});
