/**
 * Timezone-aware reminder scheduling (no Node deps).
 * Uses Intl so DST transitions follow the user's IANA zone.
 */

import type {
  DueReminder,
  ReminderKind,
  ScheduleSlotWire,
} from "./types";

const WEEKDAY_TO_MON0: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

export type LocalClock = {
  dateKey: string;
  weekdayMon0: number;
  hour: number;
  minute: number;
  totalMinutes: number;
};

export function parseHm(time: string): { h: number; m: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return { h, m };
}

export function formatHm(h: number, m: number): string {
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Subtract lead minutes from HH:mm (wraps within the day). */
export function subtractLeadMinutes(
  time: string,
  leadMinutes: number,
): { h: number; m: number; wrapped: boolean } | null {
  const parsed = parseHm(time);
  if (!parsed) return null;
  const lead = Math.max(0, Math.floor(leadMinutes));
  let total = parsed.h * 60 + parsed.m - lead;
  let wrapped = false;
  if (total < 0) {
    total += 24 * 60;
    wrapped = true;
  }
  return { h: Math.floor(total / 60) % 24, m: total % 60, wrapped };
}

export function localClock(now: Date, timeZone: string): LocalClock {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  });
  const parts: Record<string, string> = {};
  for (const part of dtf.formatToParts(now)) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }
  const weekdayMon0 = WEEKDAY_TO_MON0[parts.weekday ?? ""] ?? 0;
  const hour = Number(parts.hour);
  const minute = Number(parts.minute);
  return {
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
    weekdayMon0,
    hour,
    minute,
    totalMinutes: hour * 60 + minute,
  };
}

export function parseLeadMinutes(raw: string): number[] {
  const set = new Set<number>();
  for (const piece of raw.split(",")) {
    const n = Number(piece.trim());
    if (Number.isFinite(n) && n >= 0 && n <= 180) set.add(Math.floor(n));
  }
  if (!set.has(0)) set.add(0);
  return [...set].sort((a, b) => b - a); // larger leads first (earlier in day)
}

export function parseScheduleJson(raw: string): ScheduleSlotWire[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: ScheduleSlotWire[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const d = Number(row.d);
      const t = typeof row.t === "string" ? row.t : "";
      const k = row.k === "secondary" ? "secondary" : "primary";
      if (!Number.isInteger(d) || d < 0 || d > 6) continue;
      if (!parseHm(t)) continue;
      out.push({ d, t, k });
    }
    return out;
  } catch {
    return [];
  }
}

export function reminderPayload(
  workoutLabel: string,
  kind: ReminderKind,
  lead: number,
): { title: string; body: string; url: string } {
  const title = "È ora di allenarti! 💪";
  const label =
    workoutLabel.trim() ||
    (kind === "secondary" ? "Sessione leggera" : "Allenamento di oggi");
  let body: string;
  if (lead > 0) {
    body = `Tra ${lead} minuti: ${label}. Evera ti aspetta — sei pronta?`;
  } else if (workoutLabel.trim()) {
    body = `${label}. Evera ti aspetta per il tuo allenamento di oggi. Sei pronta?`;
  } else {
    body =
      "Evera ti aspetta per il tuo allenamento di oggi. Sei pronta?";
  }
  return {
    title,
    body,
    url: "/allenamento?from=reminder",
  };
}

/**
 * Find a reminder due in the current local minute (±graceMinutes for late cron).
 */
export function findDueReminder(input: {
  schedule: ScheduleSlotWire[];
  leads: number[];
  timeZone: string;
  now: Date;
  workoutLabel: string;
  completedPrimary: string | null;
  completedSecondary: string | null;
  lastSentKey: string | null;
  graceMinutes?: number;
}): DueReminder | null {
  const grace = input.graceMinutes ?? 1;
  const clock = localClock(input.now, input.timeZone);
  const todaySlots = input.schedule.filter((s) => s.d === clock.weekdayMon0);
  if (todaySlots.length === 0) return null;

  for (const slot of todaySlots) {
    const done =
      slot.k === "primary" ? input.completedPrimary : input.completedSecondary;
    if (done === clock.dateKey) continue;

    for (const lead of input.leads) {
      const fire = subtractLeadMinutes(slot.t, lead);
      if (!fire) continue;
      // Skip leads that wrap to previous calendar day (rare early AM + large lead).
      if (fire.wrapped) continue;
      const fireMins = fire.h * 60 + fire.m;
      const delta = clock.totalMinutes - fireMins;
      if (delta < 0 || delta > grace) continue;
      const key = `${clock.dateKey}|${slot.k}|${lead}|${slot.t}`;
      if (input.lastSentKey === key) continue;
      const payload = reminderPayload(input.workoutLabel, slot.k, lead);
      return {
        key,
        kind: slot.k,
        lead,
        time: slot.t,
        ...payload,
      };
    }
  }
  return null;
}

/**
 * Approximate next fire as ISO UTC by scanning the next 8 local days.
 * Accurate enough for cron indexing; due check still uses localClock.
 */
export function computeNextFireAt(input: {
  schedule: ScheduleSlotWire[];
  leads: number[];
  timeZone: string;
  now: Date;
  completedPrimary: string | null;
  completedSecondary: string | null;
}): string | null {
  if (input.schedule.length === 0 || input.leads.length === 0) return null;

  // Probe every minute for up to 8 days — too heavy. Instead: check each slot+lead
  // candidate against synthesized local dates.
  const candidates: number[] = [];
  for (let dayOffset = 0; dayOffset < 8; dayOffset++) {
    const probe = new Date(input.now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
    // Align probe to mid-day then adjust — use iterative minute search near each fire.
    for (const slot of input.schedule) {
      for (const lead of input.leads) {
        const fire = subtractLeadMinutes(slot.t, lead);
        if (!fire || fire.wrapped) continue;
        const ts = estimateUtcForLocal(probe, input.timeZone, slot.d, fire.h, fire.m);
        if (ts == null) continue;
        if (ts <= input.now.getTime()) continue;
        const clock = localClock(new Date(ts), input.timeZone);
        if (clock.weekdayMon0 !== slot.d) continue;
        const done =
          slot.k === "primary" ? input.completedPrimary : input.completedSecondary;
        if (done === clock.dateKey) continue;
        candidates.push(ts);
      }
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a - b);
  return new Date(candidates[0]!).toISOString();
}

/**
 * Estimate UTC ms for a local weekday + HM in a timezone near `around`.
 */
function estimateUtcForLocal(
  around: Date,
  timeZone: string,
  weekdayMon0: number,
  hour: number,
  minute: number,
): number | null {
  // Start from around's local date, walk ±7 days to match weekday.
  for (let delta = -1; delta <= 8; delta++) {
    const guessLocal = new Date(around.getTime() + delta * 24 * 60 * 60 * 1000);
    const clock = localClock(guessLocal, timeZone);
    if (clock.weekdayMon0 !== weekdayMon0) continue;
    // Binary-search-ish: start from UTC noon of that calendar idea
    let utc = Date.UTC(
      Number(clock.dateKey.slice(0, 4)),
      Number(clock.dateKey.slice(5, 7)) - 1,
      Number(clock.dateKey.slice(8, 10)),
      12,
      0,
      0,
    );
    // Refine: adjust until local HM matches
    for (let i = 0; i < 8; i++) {
      const c = localClock(new Date(utc), timeZone);
      if (c.dateKey !== clock.dateKey) {
        utc += (Number(clock.dateKey.replace(/-/g, "")) > Number(c.dateKey.replace(/-/g, ""))
          ? 1
          : -1) * 60 * 60 * 1000;
        continue;
      }
      const diffMins = hour * 60 + minute - c.totalMinutes;
      if (diffMins === 0) return utc;
      utc += diffMins * 60 * 1000;
    }
    const final = localClock(new Date(utc), timeZone);
    if (
      final.weekdayMon0 === weekdayMon0 &&
      final.hour === hour &&
      final.minute === minute
    ) {
      return utc;
    }
  }
  return null;
}

export function normalizeLeads(input: unknown): number[] {
  const allowed = new Set([0, 5, 10, 15, 30]);
  const list = Array.isArray(input) ? input : [];
  const out = new Set<number>();
  for (const item of list) {
    const n = Number(item);
    if (allowed.has(n)) out.add(n);
  }
  out.add(0);
  return [...out].sort((a, b) => a - b);
}
