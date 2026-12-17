import { mergeEntityLists, pickNewerJson } from "./merge";
import type { SyncEnvelope, UserSyncRow } from "./types";

type D1 = CloudflareEnv["LEADS_DB"];

const EMPTY_AT = "1970-01-01T00:00:00.000Z";

export async function ensureUserSyncRow(db: D1, userId: string): Promise<UserSyncRow> {
  const existing = await db
    .prepare(`SELECT * FROM user_sync WHERE user_id = ?1`)
    .bind(userId)
    .first<UserSyncRow>();
  if (existing) return existing;

  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO user_sync (
         user_id, profile_json, profile_updated_at,
         program_settings_json, program_settings_updated_at,
         workout_history_json, workout_history_updated_at,
         walk_history_json, walk_history_updated_at,
         audio_prefs_json, audio_prefs_updated_at,
         reminder_prefs_json, reminder_prefs_updated_at,
         live_pointers_json, live_pointers_updated_at,
         revision, updated_at
       ) VALUES (?1, '{}', ?2, '{}', ?2, '[]', ?2, '[]', ?2, '{}', ?2, '{}', ?2, '{}', ?2, 1, ?2)`,
    )
    .bind(userId, now)
    .run();

  const created = await db
    .prepare(`SELECT * FROM user_sync WHERE user_id = ?1`)
    .bind(userId)
    .first<UserSyncRow>();
  if (!created) throw new Error("user_sync_create_failed");
  return created;
}

export function rowToEnvelope(row: UserSyncRow): SyncEnvelope & { revision: number } {
  return {
    revision: row.revision,
    profile: safeJson(row.profile_json, {}),
    profileUpdatedAt: row.profile_updated_at,
    programSettings: safeJson(row.program_settings_json, {}),
    programSettingsUpdatedAt: row.program_settings_updated_at,
    workoutHistory: safeJson(row.workout_history_json, []),
    workoutHistoryUpdatedAt: row.workout_history_updated_at,
    walkHistory: safeJson(row.walk_history_json, []),
    walkHistoryUpdatedAt: row.walk_history_updated_at,
    audioPrefs: safeJson(row.audio_prefs_json, {}),
    audioPrefsUpdatedAt: row.audio_prefs_updated_at,
    reminderPrefs: safeJson(row.reminder_prefs_json, {}),
    reminderPrefsUpdatedAt: row.reminder_prefs_updated_at,
    livePointers: safeJson(row.live_pointers_json, {}),
    livePointersUpdatedAt: row.live_pointers_updated_at,
  };
}

function safeJson(raw: string, fallback: unknown): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function stamp(raw: unknown, fallback = EMPTY_AT): string {
  return typeof raw === "string" && raw ? raw : fallback;
}

function stringifyCapped(value: unknown, maxChars: number): string {
  const json = JSON.stringify(value ?? null) ?? "null";
  if (json.length > maxChars) {
    throw new Error("sync_payload_too_large");
  }
  return json;
}

export async function mergeAndSaveSync(
  db: D1,
  userId: string,
  incoming: SyncEnvelope,
): Promise<{ envelope: SyncEnvelope & { revision: number }; conflicts: string[] }> {
  const row = await ensureUserSyncRow(db, userId);
  const conflicts: string[] = [];

  const profilePick = pickNewerJson(
    stringifyCapped(incoming.profile ?? safeJson(row.profile_json, {}), 200_000),
    stamp(incoming.profileUpdatedAt, EMPTY_AT),
    row.profile_json,
    row.profile_updated_at,
  );
  if (profilePick.conflict) conflicts.push("profile");

  const settingsPick = pickNewerJson(
    stringifyCapped(
      incoming.programSettings ?? safeJson(row.program_settings_json, {}),
      100_000,
    ),
    stamp(incoming.programSettingsUpdatedAt, EMPTY_AT),
    row.program_settings_json,
    row.program_settings_updated_at,
  );
  if (settingsPick.conflict) conflicts.push("programSettings");

  const workouts = mergeEntityLists(
    incoming.workoutHistory ?? [],
    safeJson(row.workout_history_json, []),
  );
  conflicts.push(...workouts.conflicts.map((id) => `workout:${id}`));
  const workoutUpdatedAt = newerStamp(
    stamp(incoming.workoutHistoryUpdatedAt, EMPTY_AT),
    row.workout_history_updated_at,
  );

  const walks = mergeEntityLists(
    incoming.walkHistory ?? [],
    safeJson(row.walk_history_json, []),
  );
  conflicts.push(...walks.conflicts.map((id) => `walk:${id}`));
  const walkUpdatedAt = newerStamp(
    stamp(incoming.walkHistoryUpdatedAt, EMPTY_AT),
    row.walk_history_updated_at,
  );

  const audioPick = pickNewerJson(
    stringifyCapped(incoming.audioPrefs ?? safeJson(row.audio_prefs_json, {}), 50_000),
    stamp(incoming.audioPrefsUpdatedAt, EMPTY_AT),
    row.audio_prefs_json,
    row.audio_prefs_updated_at,
  );
  if (audioPick.conflict) conflicts.push("audioPrefs");

  const reminderPick = pickNewerJson(
    stringifyCapped(
      incoming.reminderPrefs ?? safeJson(row.reminder_prefs_json, {}),
      50_000,
    ),
    stamp(incoming.reminderPrefsUpdatedAt, EMPTY_AT),
    row.reminder_prefs_json,
    row.reminder_prefs_updated_at,
  );
  if (reminderPick.conflict) conflicts.push("reminderPrefs");

  const livePick = pickNewerJson(
    stringifyCapped(
      incoming.livePointers ?? safeJson(row.live_pointers_json, {}),
      100_000,
    ),
    stamp(incoming.livePointersUpdatedAt, EMPTY_AT),
    row.live_pointers_json,
    row.live_pointers_updated_at,
  );
  if (livePick.conflict) conflicts.push("livePointers");

  const now = new Date().toISOString();
  const revision = row.revision + 1;

  await db
    .prepare(
      `UPDATE user_sync SET
         profile_json = ?1, profile_updated_at = ?2,
         program_settings_json = ?3, program_settings_updated_at = ?4,
         workout_history_json = ?5, workout_history_updated_at = ?6,
         walk_history_json = ?7, walk_history_updated_at = ?8,
         audio_prefs_json = ?9, audio_prefs_updated_at = ?10,
         reminder_prefs_json = ?11, reminder_prefs_updated_at = ?12,
         live_pointers_json = ?13, live_pointers_updated_at = ?14,
         revision = ?15, updated_at = ?16
       WHERE user_id = ?17`,
    )
    .bind(
      profilePick.json,
      profilePick.updatedAt === EMPTY_AT ? now : profilePick.updatedAt,
      settingsPick.json,
      settingsPick.updatedAt === EMPTY_AT ? now : settingsPick.updatedAt,
      stringifyCapped(workouts.merged, 1_500_000),
      workoutUpdatedAt === EMPTY_AT ? now : workoutUpdatedAt,
      stringifyCapped(walks.merged, 1_500_000),
      walkUpdatedAt === EMPTY_AT ? now : walkUpdatedAt,
      audioPick.json,
      audioPick.updatedAt === EMPTY_AT ? now : audioPick.updatedAt,
      reminderPick.json,
      reminderPick.updatedAt === EMPTY_AT ? now : reminderPick.updatedAt,
      livePick.json,
      livePick.updatedAt === EMPTY_AT ? now : livePick.updatedAt,
      revision,
      now,
      userId,
    )
    .run();

  const saved = await ensureUserSyncRow(db, userId);
  return { envelope: rowToEnvelope(saved), conflicts: [...new Set(conflicts)] };
}

function newerStamp(a: string, b: string): string {
  return (Date.parse(a) || 0) >= (Date.parse(b) || 0) ? a : b;
}

function isIncompleteWorkoutRow(row: unknown): boolean {
  if (!row || typeof row !== "object") return false;
  const record = row as { status?: unknown; completionPercent?: unknown; id?: unknown };
  const status = record.status;
  if (status === "partial" || status === "in_progress") return true;
  if (status === "completed" || status == null) return false;
  return (
    typeof record.completionPercent === "number" && record.completionPercent < 100
  );
}

/**
 * Force-remove incomplete workout history + live resume pointers for a user.
 * Needed because sync merge keeps remote incompletes by id (cannot delete via push alone).
 */
export async function clearIncompleteWorkouts(
  db: D1,
  userId: string,
): Promise<{ removedCount: number; keptCount: number; revision: number }> {
  const row = await ensureUserSyncRow(db, userId);
  const now = new Date().toISOString();
  const historyRaw = safeJson(row.workout_history_json, []);
  const history = Array.isArray(historyRaw) ? historyRaw : [];
  const kept: unknown[] = [];
  let removedCount = 0;
  for (const item of history) {
    if (isIncompleteWorkoutRow(item)) {
      removedCount += 1;
    } else {
      kept.push(item);
    }
  }

  const profileRaw = safeJson(row.profile_json, {});
  const profile =
    profileRaw && typeof profileRaw === "object"
      ? {
          ...(profileRaw as Record<string, unknown>),
          interruptedSession: null,
          updatedAt: now,
        }
      : { interruptedSession: null, updatedAt: now };

  const livePointers = { interruptedSession: null };
  const revision = row.revision + 1;

  await db
    .prepare(
      `UPDATE user_sync SET
         profile_json = ?1, profile_updated_at = ?2,
         workout_history_json = ?3, workout_history_updated_at = ?4,
         live_pointers_json = ?5, live_pointers_updated_at = ?6,
         revision = ?7, updated_at = ?8
       WHERE user_id = ?9`,
    )
    .bind(
      stringifyCapped(profile, 200_000),
      now,
      stringifyCapped(kept, 1_500_000),
      now,
      stringifyCapped(livePointers, 100_000),
      now,
      revision,
      now,
      userId,
    )
    .run();

  return { removedCount, keptCount: kept.length, revision };
}
