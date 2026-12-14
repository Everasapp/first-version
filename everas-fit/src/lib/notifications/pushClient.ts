/**
 * Client Web Push subscribe / sync helpers.
 */

import { expandWeekSchedule } from "@/src/profile/schedule";
import type { UserProfile } from "@/src/profile/types";
import type { ScheduleSlotWire } from "@/src/server/push/types";
import {
  getNotificationPermission,
  requestNotificationPermission,
} from "@/src/lib/notifications/workoutReminder";
import {
  localDateKey,
  readReminderPrefs,
  writeReminderPrefs,
  type ReminderPrefs,
} from "@/src/lib/notifications/reminderPrefs";
import { isStandaloneDisplay, isIosDevice } from "@/src/lib/pwa/install";

export type PushSupport =
  | { ok: true }
  | {
      ok: false;
      reason: "unsupported" | "ios_install_required" | "denied" | "no_sw" | "no_vapid";
      message: string;
    };

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

export function scheduleSlotsFromProfile(profile: UserProfile): ScheduleSlotWire[] {
  const week = expandWeekSchedule(profile.schedule);
  const slots: ScheduleSlotWire[] = [];
  for (const day of week) {
    if (day.sessionsOnDay === 0) continue;
    slots.push({ d: day.dayOfWeek, t: day.preferredTime, k: "primary" });
    if (day.sessionsOnDay === 2 && day.secondaryPreferredTime) {
      slots.push({
        d: day.dayOfWeek,
        t: day.secondaryPreferredTime,
        k: "secondary",
      });
    }
  }
  return slots;
}

export function detectPushSupport(): PushSupport {
  if (typeof window === "undefined") {
    return { ok: false, reason: "unsupported", message: "Non disponibile." };
  }
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return {
      ok: false,
      reason: "unsupported",
      message: "Questo browser non supporta le notifiche push.",
    };
  }
  if (isIosDevice() && !isStandaloneDisplay()) {
    return {
      ok: false,
      reason: "ios_install_required",
      message:
        "Su iPhone/iPad installa EverasFit sulla schermata Home, poi attiva i promemoria.",
    };
  }
  return { ok: true };
}

async function fetchVapidPublicKey(): Promise<string | null> {
  try {
    const res = await fetch("/api/push/vapid", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; publicKey?: string };
    return data.ok && data.publicKey ? data.publicKey : null;
  } catch {
    return null;
  }
}

export async function getPushSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export async function ensurePushSubscription(): Promise<PushSubscription | null> {
  const support = detectPushSupport();
  if (!support.ok) return null;

  let permission = getNotificationPermission();
  if (permission === "default") {
    permission = await requestNotificationPermission();
  }
  if (permission !== "granted") return null;

  const publicKey = await fetchVapidPublicKey();
  if (!publicKey) return null;

  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
    });
  }
  return sub;
}

export function subscriptionJSON(sub: PushSubscription): {
  endpoint: string;
  keys: { p256dh: string; auth: string };
} {
  const json = sub.toJSON();
  return {
    endpoint: json.endpoint || sub.endpoint,
    keys: {
      p256dh: json.keys?.p256dh || "",
      auth: json.keys?.auth || "",
    },
  };
}

export async function syncPushWithServer(input: {
  profile: UserProfile;
  prefs: ReminderPrefs;
  workoutLabel: string;
  completedPrimary?: string | null;
  completedSecondary?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const support = detectPushSupport();
  if (!support.ok) return { ok: false, error: support.message };

  if (!input.prefs.enabled) {
    const existing = await getPushSubscription();
    if (existing) {
      const { endpoint } = subscriptionJSON(existing);
      await fetch("/api/push/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint, enabled: false }),
      }).catch(() => null);
    }
    return { ok: true };
  }

  const sub = await ensurePushSubscription();
  if (!sub) {
    const perm = getNotificationPermission();
    if (perm === "denied") {
      return { ok: false, error: "Notifiche non autorizzate nelle impostazioni del dispositivo." };
    }
    return { ok: false, error: "Impossibile creare la sottoscrizione push." };
  }

  const payload = {
    ...subscriptionJSON(sub),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Rome",
    schedule: scheduleSlotsFromProfile(input.profile),
    leads: input.prefs.leadMinutes,
    enabled: true,
    workoutLabel: input.workoutLabel,
    completedPrimary: input.completedPrimary ?? null,
    completedSecondary: input.completedSecondary ?? null,
  };

  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    return { ok: false, error: data?.error || "Sync non riuscito." };
  }
  writeReminderPrefs(input.prefs);
  return { ok: true };
}

export async function sendTestPush(workoutLabel: string): Promise<{ ok: boolean; error?: string }> {
  const sub = await ensurePushSubscription();
  if (!sub) return { ok: false, error: "Autorizza le notifiche per la prova." };
  const res = await fetch("/api/push/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...subscriptionJSON(sub),
      workoutLabel,
    }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    return { ok: false, error: data?.error || "Invio di prova non riuscito." };
  }
  return { ok: true };
}

export async function markWorkoutCompletedRemote(
  kind: "primary" | "secondary",
): Promise<void> {
  const prefs = readReminderPrefs();
  if (!prefs.enabled) return;
  const sub = await getPushSubscription();
  if (!sub) return;
  const { endpoint } = subscriptionJSON(sub);
  const today = localDateKey();
  await fetch("/api/push/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      endpoint,
      ...(kind === "primary"
        ? { completedPrimary: today }
        : { completedSecondary: today }),
    }),
  }).catch(() => null);
}

/**
 * If the user preferred reminders (e.g. during onboarding on iOS Safari)
 * but push was not yet available, activate subscription when the device is ready.
 */
export async function activatePendingReminders(input: {
  profile: UserProfile;
  workoutLabel: string;
}): Promise<{ ok: boolean; activated: boolean; error?: string }> {
  const prefs = readReminderPrefs();
  if (!prefs.enabled) return { ok: true, activated: false };

  const support = detectPushSupport();
  if (!support.ok) return { ok: true, activated: false };

  const existing = await getPushSubscription();
  if (existing) return { ok: true, activated: true };

  const result = await syncPushWithServer({
    profile: input.profile,
    prefs,
    workoutLabel: input.workoutLabel,
  });
  if (!result.ok) return { ok: false, activated: false, error: result.error };
  return { ok: true, activated: true };
}
