/* EverasFit service worker — shell only. Do not cache personal/health data. */
/* Bump SHELL_CACHE when shell/icon/brand assets or offline routes change so clients drop stale caches. */
/* localStorage keys (profile, history, settings) are never touched by this worker. */
const SHELL_CACHE = "everasfit-shell-v9";

/** App shells needed offline after install. Keep small — no exercise media. */
const SHELL_ASSETS = [
  "/",
  "/home",
  "/allenamento",
  "/camminata",
  "/progressi",
  "/profilo",
  "/onboarding",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/brand/everasfit-logo.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== SHELL_CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

/**
 * Navigations stay network-first so a new deploy’s HTML/JS hashes update promptly
 * after SW v8 activates (precache + claim). Offline falls back to shell cache.
 * HTML Worker CPU is addressed by OpenNext cache interception (P1), not by
 * serving stale documents forever.
 */
async function networkFirstNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return (
      (await cache.match(request)) ||
      (await cache.match("/home")) ||
      (await cache.match("/")) ||
      Response.error()
    );
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API-like or future auth/session payloads.
  if (url.pathname.startsWith("/api/") || url.pathname.includes("supabase")) return;

  // Never put workout media / large placeholders into the SW cache.
  if (
    url.pathname.startsWith("/placeholders/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/videos/") ||
    url.pathname.startsWith("/audio/")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  // Cache-first for shell statics (icons, manifest, brand mark).
  if (
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/brand/everasfit-logo.webp"
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const action = event.action || "open";
  const targetUrl =
    (event.notification.data && event.notification.data.url) || "/home?reminder=1";

  const message =
    action === "start"
      ? { type: "EVERASFIT_REMINDER_START" }
      : action === "snooze-10"
        ? { type: "EVERASFIT_REMINDER_SNOOZE", minutes: 10 }
        : { type: "EVERASFIT_OPEN_REMINDER" };

  const openUrl = action === "start" ? "/allenamento" : targetUrl;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.postMessage(message);
          if ("navigate" in client && typeof client.navigate === "function") {
            return client.navigate(openUrl).then((c) => (c ? c.focus() : undefined));
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(openUrl);
      }
      return undefined;
    }),
  );
});
