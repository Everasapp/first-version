/* EverasFit service worker — shell only. Do not cache personal/health data. */
/* Bump SHELL_CACHE when shell/icon/brand assets or offline routes change so clients drop stale caches. */
/* localStorage keys (profile, history, settings) are never touched by this worker. */
const SHELL_CACHE = "everasfit-shell-v28";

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
  "/icons/favicon-v13.png",
  "/icons/favicon-48-v13.png",
  "/icons/icon-192-v13.png",
  "/icons/icon-512-v13.png",
  "/icons/maskable-512-v13.png",
  "/icons/apple-touch-icon-v13.png",
  "/apple-touch-icon-v13.png",
  "/apple-touch-icon.png",
  "/brand/everasfit-logo.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then(async (cache) => {
        // Don't fail the whole install if one shell route is briefly unavailable.
        await Promise.allSettled(
          SHELL_ASSETS.map((asset) =>
            cache.add(asset).catch(() => undefined),
          ),
        );
      })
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

  // Never put workout media into the SW cache (WebP, MP4 demos, audio).
  // Browser/network fetch only — avoids stale images when a videoSrc exists.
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

self.addEventListener("push", (event) => {
  let payload = {
    title: "È ora di allenarti! 💪",
    body: "Evera ti aspetta per il tuo allenamento di oggi. Sei pronta?",
    url: "/allenamento?from=reminder",
    tag: "everasfit-workout-reminder",
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        payload = { ...payload, ...parsed };
      }
    }
  } catch {
    try {
      const text = event.data && event.data.text();
      if (text) payload.body = text;
    } catch {
      // keep defaults
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || "EverasFit", {
      body: payload.body,
      icon: "/icons/icon-192-v13.png",
      badge: "/icons/icon-192-v13.png",
      tag: payload.tag || "everasfit-workout-reminder",
      renotify: true,
      requireInteraction: true,
      data: {
        url: payload.url || "/allenamento?from=reminder",
        kind: payload.kind || "workout-reminder",
      },
      actions: [
        { action: "open", title: "Apri allenamento" },
        { action: "snooze-10", title: "Tra 10 min" },
      ],
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const action = event.action || "open";
  const targetUrl =
    (event.notification.data && event.notification.data.url) ||
    "/allenamento?from=reminder";

  const message =
    action === "start"
      ? { type: "EVERASFIT_REMINDER_START" }
      : action === "snooze-10"
        ? { type: "EVERASFIT_REMINDER_SNOOZE", minutes: 10 }
        : { type: "EVERASFIT_OPEN_REMINDER" };

  // Open workout hub — never auto-start the timer.
  const openUrl =
    action === "snooze-10" ? "/home?reminder=1" : targetUrl || "/allenamento?from=reminder";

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
