import {
  computeNextFireAt,
  findDueReminder,
  parseLeadMinutes,
  parseScheduleJson,
} from "./scheduleMath";
import { sendWebPush, vapidFromEnv } from "./sendPush";
import type { PushSubscriptionRow } from "./types";

type D1Database = CloudflareEnv["LEADS_DB"];

const BATCH_LIMIT = 20;

export type DispatchStats = {
  scanned: number;
  sent: number;
  skipped: number;
  deleted: number;
  errors: number;
};

export async function runPushDispatch(
  db: D1Database,
  env: {
    VAPID_PUBLIC_KEY?: string;
    VAPID_PRIVATE_KEY?: string;
    VAPID_SUBJECT?: string;
  },
  now = new Date(),
): Promise<DispatchStats> {
  const stats: DispatchStats = {
    scanned: 0,
    sent: 0,
    skipped: 0,
    deleted: 0,
    errors: 0,
  };

  const vapid = vapidFromEnv(env);
  if (!vapid) {
    console.error("push_dispatch_missing_vapid");
    return stats;
  }

  const nowIso = now.toISOString();
  const { results } = await db
    .prepare(
      `SELECT id, endpoint, p256dh, auth, timezone, schedule_json, lead_minutes,
              enabled, workout_label, completed_primary, completed_secondary,
              last_sent_key, next_fire_at
       FROM push_subscriptions
       WHERE enabled = 1
         AND next_fire_at IS NOT NULL
         AND next_fire_at <= ?1
       ORDER BY next_fire_at ASC
       LIMIT ?2`,
    )
    .bind(nowIso, BATCH_LIMIT)
    .all<PushSubscriptionRow>();

  const rows = results ?? [];
  stats.scanned = rows.length;

  for (const row of rows) {
    try {
      const schedule = parseScheduleJson(row.schedule_json);
      const leads = parseLeadMinutes(row.lead_minutes);
      const due = findDueReminder({
        schedule,
        leads,
        timeZone: row.timezone || "Europe/Rome",
        now,
        workoutLabel: row.workout_label || "",
        completedPrimary: row.completed_primary,
        completedSecondary: row.completed_secondary,
        lastSentKey: row.last_sent_key,
        graceMinutes: 2,
      });

      if (!due) {
        const next = computeNextFireAt({
          schedule,
          leads,
          timeZone: row.timezone || "Europe/Rome",
          now,
          completedPrimary: row.completed_primary,
          completedSecondary: row.completed_secondary,
        });
        await db
          .prepare(
            `UPDATE push_subscriptions SET next_fire_at = ?1, updated_at = ?2 WHERE id = ?3`,
          )
          .bind(next, nowIso, row.id)
          .run();
        stats.skipped += 1;
        continue;
      }

      const result = await sendWebPush({
        endpoint: row.endpoint,
        p256dh: row.p256dh,
        auth: row.auth,
        vapid,
        payload: {
          title: due.title,
          body: due.body,
          url: due.url,
          tag: `everasfit-${due.kind}-${due.lead}`,
          kind: "workout-reminder",
        },
      });

      if (!result.ok && result.gone) {
        await db.prepare(`DELETE FROM push_subscriptions WHERE id = ?1`).bind(row.id).run();
        stats.deleted += 1;
        continue;
      }

      if (!result.ok) {
        stats.errors += 1;
        const next = computeNextFireAt({
          schedule,
          leads,
          timeZone: row.timezone || "Europe/Rome",
          now: new Date(now.getTime() + 60_000),
          completedPrimary: row.completed_primary,
          completedSecondary: row.completed_secondary,
        });
        await db
          .prepare(
            `UPDATE push_subscriptions SET next_fire_at = ?1, updated_at = ?2 WHERE id = ?3`,
          )
          .bind(next, nowIso, row.id)
          .run();
        continue;
      }

      const next = computeNextFireAt({
        schedule,
        leads,
        timeZone: row.timezone || "Europe/Rome",
        now: new Date(now.getTime() + 60_000),
        completedPrimary: row.completed_primary,
        completedSecondary: row.completed_secondary,
      });

      await db
        .prepare(
          `UPDATE push_subscriptions
           SET last_sent_key = ?1, next_fire_at = ?2, updated_at = ?3
           WHERE id = ?4`,
        )
        .bind(due.key, next, nowIso, row.id)
        .run();
      stats.sent += 1;
    } catch (err) {
      console.error("push_dispatch_row_failed", row.id, err);
      stats.errors += 1;
    }
  }

  return stats;
}
