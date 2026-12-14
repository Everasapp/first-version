/** Local prefs for workout push reminders (device-only). */

export const REMINDER_PREFS_KEY = "everasfit-reminder-prefs-v1";

export type ReminderPrefs = {
  enabled: boolean;
  /** Always includes 0 when enabled for “on time”. */
  leadMinutes: number[];
};

export const LEAD_OPTIONS = [5, 10, 15, 30] as const;

const DEFAULT_PREFS: ReminderPrefs = {
  enabled: false,
  leadMinutes: [0],
};

export function readReminderPrefs(): ReminderPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(REMINDER_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<ReminderPrefs>;
    const leads = Array.isArray(parsed.leadMinutes)
      ? parsed.leadMinutes.map(Number).filter((n) => [0, 5, 10, 15, 30].includes(n))
      : [0];
    if (!leads.includes(0)) leads.unshift(0);
    return {
      enabled: parsed.enabled === true,
      leadMinutes: [...new Set(leads)].sort((a, b) => a - b),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function writeReminderPrefs(prefs: ReminderPrefs): void {
  try {
    const leads = [...new Set([0, ...prefs.leadMinutes.filter((n) => n > 0)])].sort(
      (a, b) => a - b,
    );
    window.localStorage.setItem(
      REMINDER_PREFS_KEY,
      JSON.stringify({ enabled: prefs.enabled, leadMinutes: leads }),
    );
  } catch {
    // ignore
  }
}

export function localDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
