"use client";

import { useEffect } from "react";

/**
 * Registers the EverasFit shell service worker.
 * Does not read/write localStorage — profile/history stay on the page origin only.
 * New SW versions call skipWaiting(); activate deletes older shell caches (v4→v5…).
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const register = async () => {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        // If a waiting worker exists (slow update path), ask it to activate.
        if (reg.waiting) {
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        }
        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              installing.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });
      } catch {
        // Registration can fail on unsupported contexts; non-blocking for Phase 1.
      }
    };

    void register();
  }, []);

  return null;
}
