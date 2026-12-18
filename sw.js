// 통신이 약한 곳에서도 열리도록 앱 화면을 휴대폰에 저장해 둠
const CACHE = "ws27-gh71";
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
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") { // 글꼴: 저장본 우선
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

// 휴대폰 알림: Firebase 콘솔에서 보낸 알림을 화면에 띄움
self.addEventListener("push", e => {
  let j = {};
  try { j = e.data ? e.data.json() : {}; } catch (x) { j = { notification: { body: e.data ? e.data.text() : "" } }; }
  const n = j.notification || {}, d = j.data || {};
  const title = n.title || d.title || "2027 사업계획 워크숍";
  const body = n.body || d.body || "앱에서 새 안내를 확인해 주세요";
  const url = d.url || (j.fcmOptions && j.fcmOptions.link) || "./";
  e.waitUntil(self.registration.showNotification(title, { body, icon: "icon-192.png", badge: "badge-96.png", tag: "ws27", renotify: true, data: { url } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.startsWith(self.registration.scope)) { if (c.navigate) c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
