import {
  computeNextFireAt,
  normalizeLeads,
  parseScheduleJson,
} from "./scheduleMath";
import type { ReminderKind, ScheduleSlotWire } from "./types";

type D1Database = CloudflareEnv["LEADS_DB"];

export function jsonResponse(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function isValidPushEndpoint(endpoint: unknown): endpoint is string {
  return typeof endpoint === "string" && endpoint.startsWith("https://") && endpoint.length < 2048;
}

export function sanitizeTimezone(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) return "Europe/Rome";
  const tz = raw.trim().slice(0, 64);
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return tz;
  } catch {
    return "Europe/Rome";
  }
}

export function sanitizeSchedule(raw: unknown): ScheduleSlotWire[] {
  if (!Array.isArray(raw)) return [];
  const out: ScheduleSlotWire[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const d = Number(row.d);
    const t = typeof row.t === "string" ? row.t.trim() : "";
    const k: ReminderKind = row.k === "secondary" ? "secondary" : "primary";
    if (!Number.isInteger(d) || d < 0 || d > 6) continue;
    if (!/^\d{1,2}:\d{2}$/.test(t)) continue;
    out.push({ d, t, k });
  }
  return out.slice(0, 28);
}

export function sanitizeWorkoutLabel(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, 120);
}

export function leadsToCsv(leads: number[]): string {
  return normalizeLeads(leads).join(",");
}

export async function upsertSubscription(
  db: D1Database,
  input: {
    endpoint: string;
    p256dh: string;
    auth: string;
    timezone: string;
    schedule: ScheduleSlotWire[];
    leads: number[];
    enabled: boolean;
    workoutLabel: string;
    completedPrimary?: string | null;
    completedSecondary?: string | null;
  },
) {
  const now = new Date();
  const nowIso = now.toISOString();
  const id = crypto.randomUUID();
  const scheduleJson = JSON.stringify(input.schedule);
  const leadCsv = leadsToCsv(input.leads);
  const next = input.enabled
    ? computeNextFireAt({
        schedule: input.schedule,
        leads: normalizeLeads(input.leads),
        timeZone: input.timezone,
        now,
        completedPrimary: input.completedPrimary ?? null,
        completedSecondary: input.completedSecondary ?? null,
      })
    : null;

  await db
    .prepare(
      `INSERT INTO push_subscriptions (
         id, endpoint, p256dh, auth, timezone, schedule_json, lead_minutes,
         enabled, workout_label, completed_primary, completed_secondary,
         last_sent_key, next_fire_at, updated_at, created_at
       ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, NULL, ?12, ?13, ?13)
       ON CONFLICT(endpoint) DO UPDATE SET
         p256dh = excluded.p256dh,
         auth = excluded.auth,
         timezone = excluded.timezone,
         schedule_json = excluded.schedule_json,
         lead_minutes = excluded.lead_minutes,
         enabled = excluded.enabled,
         workout_label = excluded.workout_label,
         completed_primary = COALESCE(excluded.completed_primary, push_subscriptions.completed_primary),
         completed_secondary = COALESCE(excluded.completed_secondary, push_subscriptions.completed_secondary),
         next_fire_at = excluded.next_fire_at,
         updated_at = excluded.updated_at`,
    )
    .bind(
      id,
      input.endpoint,
      input.p256dh,
      input.auth,
      input.timezone,
      scheduleJson,
      leadCsv,
      input.enabled ? 1 : 0,
      input.workoutLabel,
      input.completedPrimary ?? null,
      input.completedSecondary ?? null,
      next,
      nowIso,
    )
    .run();

  return { nextFireAt: next };
}

export async function syncSubscriptionFields(
  db: D1Database,
  endpoint: string,
  patch: {
    timezone?: string;
    schedule?: ScheduleSlotWire[];
    leads?: number[];
    enabled?: boolean;
    workoutLabel?: string;
    completedPrimary?: string | null;
    completedSecondary?: string | null;
  },
) {
  const existing = await db
    .prepare(
      `SELECT schedule_json, lead_minutes, timezone, enabled, workout_label,
              completed_primary, completed_secondary
       FROM push_subscriptions WHERE endpoint = ?1`,
    )
    .bind(endpoint)
    .first<{
      schedule_json: string;
      lead_minutes: string;
      timezone: string;
      enabled: number;
      workout_label: string;
      completed_primary: string | null;
      completed_secondary: string | null;
    }>();

  if (!existing) return { ok: false as const, error: "not_found" };

  const schedule =
    patch.schedule ?? parseScheduleJson(existing.schedule_json);
  const leads = patch.leads ?? existing.lead_minutes.split(",").map(Number);
  const timezone = patch.timezone ?? existing.timezone;
  const enabled = patch.enabled ?? existing.enabled === 1;
  const workoutLabel = patch.workoutLabel ?? existing.workout_label;
  const completedPrimary =
    patch.completedPrimary !== undefined
      ? patch.completedPrimary
      : existing.completed_primary;
  const completedSecondary =
    patch.completedSecondary !== undefined
      ? patch.completedSecondary
      : existing.completed_secondary;

  const now = new Date();
  const next = enabled
    ? computeNextFireAt({
        schedule,
        leads: normalizeLeads(leads),
        timeZone: timezone,
        now,
        completedPrimary,
        completedSecondary,
      })
    : null;

  await db
    .prepare(
      `UPDATE push_subscriptions SET
         timezone = ?1,
         schedule_json = ?2,
         lead_minutes = ?3,
         enabled = ?4,
         workout_label = ?5,
         completed_primary = ?6,
         completed_secondary = ?7,
         next_fire_at = ?8,
         updated_at = ?9
       WHERE endpoint = ?10`,
    )
    .bind(
      timezone,
      JSON.stringify(schedule),
      leadsToCsv(normalizeLeads(leads)),
      enabled ? 1 : 0,
      workoutLabel,
      completedPrimary,
      completedSecondary,
      next,
      now.toISOString(),
      endpoint,
    )
    .run();

  return { ok: true as const, nextFireAt: next };
}

export async function deleteByEndpoint(db: D1Database, endpoint: string) {
  await db.prepare(`DELETE FROM push_subscriptions WHERE endpoint = ?1`).bind(endpoint).run();
}
