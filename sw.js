// 통신이 약한 곳에서도 열리도록 앱 화면을 휴대폰에 저장해 둠
const CACHE = "ws27-gh14";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (u.hostname === "api.open-meteo.com") return; // 날씨는 늘 새로 받음
  if (u.hostname.endsWith("googleapis.com") || u.hostname.endsWith("gstatic.com")) { // 글꼴: 저장본 우선
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return res;
    })));
    return;
  }
  if (u.origin === location.origin) { // 앱 화면: 최신 우선(브라우저 임시 저장 무시), 안 되면 저장본
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then(res => {
      const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("./index.html"))));
  }
});
