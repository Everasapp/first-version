/**
 * In-app workout reminder helpers (permission + local notification display).
 * Closed-app delivery uses Web Push (see src/lib/notifications/pushClient.ts).
 */

export const SNOOZE_MINUTES = [10, 20, 30, 40, 50, 60] as const;
export type SnoozeMinutes = (typeof SNOOZE_MINUTES)[number];

const SNOOZE_KEY = "everasfit-reminder-snooze-until";
const LAST_FIRED_KEY = "everasfit-reminder-last-fired";
const PERMISSION_ASKED_KEY = "everasfit-reminder-permission-asked";

export type ReminderSlot = {
  label: string;
  time: string; // HH:mm
  kind: "primary" | "secondary_mobility";
};

export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (!notificationsSupported()) return "unsupported";
  return Notification.permission;
}

export function markPermissionAsked(): void {
  try {
    localStorage.setItem(PERMISSION_ASKED_KEY, "1");
  } catch {
    // ignore
  }
}

export function wasPermissionAsked(): boolean {
  try {
    return localStorage.getItem(PERMISSION_ASKED_KEY) === "1";
  } catch {
    return false;
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (!notificationsSupported()) return "unsupported";
  markPermissionAsked();
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function readSnoozeUntil(): number | null {
  try {
    const raw = localStorage.getItem(SNOOZE_KEY);
    if (!raw) return null;
    const ts = Number(raw);
    return Number.isFinite(ts) ? ts : null;
  } catch {
    return null;
  }
}

export function writeSnoozeUntil(untilMs: number): void {
  try {
    localStorage.setItem(SNOOZE_KEY, String(untilMs));
  } catch {
    // ignore
  }
}

export function clearSnooze(): void {
  try {
    localStorage.removeItem(SNOOZE_KEY);
  } catch {
    // ignore
  }
}

function lastFiredKey(slotKey: string) {
  return `${LAST_FIRED_KEY}:${slotKey}`;
}

export function markFiredToday(slotKey: string, dayKey: string): void {
  try {
    localStorage.setItem(lastFiredKey(slotKey), dayKey);
  } catch {
    // ignore
  }
}

export function alreadyFiredToday(slotKey: string, dayKey: string): boolean {
  try {
    return localStorage.getItem(lastFiredKey(slotKey)) === dayKey;
  } catch {
    return false;
  }
}

function parseHm(time: string): { h: number; m: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return { h, m };
}

export function msUntilTimeToday(time: string, now = new Date()): number | null {
  const parsed = parseHm(time);
  if (!parsed) return null;
  const target = new Date(now);
  target.setHours(parsed.h, parsed.m, 0, 0);
  return target.getTime() - now.getTime();
}

export function dayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export async function showWorkoutNotification(input: {
  title: string;
  body: string;
  tag?: string;
}): Promise<boolean> {
  if (!notificationsSupported() || Notification.permission !== "granted") return false;

  const payload: NotificationOptions & {
    renotify?: boolean;
    actions?: Array<{ action: string; title: string }>;
  } = {
    body: input.body,
    icon: "/icons/icon-192-v13.png",
    badge: "/icons/icon-192-v13.png",
    tag: input.tag ?? "everasfit-workout-reminder",
    renotify: true,
    requireInteraction: true,
    data: { url: "/allenamento?from=reminder", kind: "workout-reminder" },
    // Supported on Chromium / Android; ignored elsewhere.
    actions: [
      { action: "start", title: "Inizia adesso" },
      { action: "snooze-10", title: "Tra 10 min" },
    ],
  };

  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg?.showNotification) {
      await reg.showNotification(input.title, payload);
      return true;
    }
  } catch {
    // fall through to page Notification
  }

  try {
    const notification = new Notification(input.title, payload);
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function snoozeFor(minutes: SnoozeMinutes, from = Date.now()): number {
  const until = from + minutes * 60_000;
  writeSnoozeUntil(until);
  return until;
}
