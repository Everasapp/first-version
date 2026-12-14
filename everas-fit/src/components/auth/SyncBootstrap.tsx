"use client";

import { useEffect, useRef } from "react";
import { fetchAuthMe } from "@/src/lib/auth/client";
import { activatePendingReminders } from "@/src/lib/notifications/pushClient";
import { readSyncMeta } from "@/src/lib/sync/localBundle";
import { syncNow } from "@/src/lib/sync/engine";
import { levelLabel } from "@/src/profile/labels";
import { readUserProfile } from "@/src/profile/storage";

/**
 * When online + authenticated, sync on mount and when the tab becomes visible.
 * Also activates push if the user preferred reminders before the device was ready
 * (e.g. iOS Safari before Home Screen install).
 * Does not sync during active workout/walk pages (avoid chatty uploads).
 */
export function SyncBootstrap() {
  const inFlight = useRef(false);

  useEffect(() => {
    const run = async () => {
      if (inFlight.current) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      const path = window.location.pathname;
      if (path.startsWith("/allenamento") || path.startsWith("/camminata")) return;

      const auth = await fetchAuthMe();
      if (!auth.authenticated || !auth.user) return;

      const profile = readUserProfile();
      if (profile) {
        void activatePendingReminders({
          profile,
          workoutLabel: `Total Body — ${levelLabel(profile.level)}`,
        });
      }

      const meta = readSyncMeta();
      const last = meta.lastSyncedAt ? Date.parse(meta.lastSyncedAt) : 0;
      if (last && Date.now() - last < 60_000) return;

      inFlight.current = true;
      try {
        await syncNow(auth.user);
      } catch {
        // offline / transient
      } finally {
        inFlight.current = false;
      }
    };

    void run();
    const onVis = () => {
      if (document.visibilityState === "visible") void run();
    };
    const onOnline = () => void run();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return null;
}
