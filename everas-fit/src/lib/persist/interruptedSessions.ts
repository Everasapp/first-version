/**
 * Global helpers to inspect / finalize interrupted walk or workout sessions
 * without mounting the full session hooks (e.g. Home banner).
 */

import {
  clearLiveSessionSnapshot,
  clearLiveSessionSnapshotAsync,
  readLiveSessionSnapshot,
} from "@/src/fitness/session/livePersistence";
import {
  readProgramSettings,
  readWorkoutHistory,
  replaceWorkoutHistory,
  upsertWorkoutSession,
} from "@/src/fitness/storage";
import type { LiveSessionState, WorkoutSessionRecord } from "@/src/fitness/types";
import { readUserProfile, writeUserProfile } from "@/src/profile/storage";
import {
  clearLiveWalkSnapshot,
  readLiveWalkSnapshot,
  upsertWalkSession,
  walkRecordFromLive,
} from "@/src/walk/storage";
import type { WalkSessionRecord } from "@/src/walk/types";
import { formatDuration } from "@/src/walk/estimates";

/** Incomplete / resume-eligible history rows (legacy missing status = completed). */
export function isIncompleteWorkoutRecord(
  record: Pick<WorkoutSessionRecord, "status" | "completionPercent"> | null | undefined,
): boolean {
  if (!record) return false;
  const status = record.status;
  if (status === "partial" || status === "in_progress") return true;
  if (status === "completed" || status == null) return false;
  return (
    typeof record.completionPercent === "number" && record.completionPercent < 100
  );
}

export function countIncompleteWorkouts(
  history: WorkoutSessionRecord[] = readWorkoutHistory(),
): number {
  return history.filter(isIncompleteWorkoutRecord).length;
}

export type PendingActivity =
  | {
      kind: "walk";
      id: string;
      title: string;
      detail: string;
      durationSec: number;
      steps: number;
    }
  | {
      kind: "workout";
      id: string;
      title: string;
      detail: string;
      durationSec: number;
      completionPercent: number;
    };

function workoutPartialFromLive(state: LiveSessionState): WorkoutSessionRecord | null {
  if (!state.startedAt || state.queue.length === 0) return null;
  const endedAt = new Date().toISOString();
  const durationSec = Math.max(1, state.activeElapsedSec || 1);
  const planned = state.queue.length;
  const done = state.logs.filter(
    (log, index) => state.queue[index] != null && !log.skipped && log.completedSets > 0,
  ).length;
  const completionPercent =
    planned === 0 ? 0 : Math.round((done / Math.max(planned, 1)) * 100);
  const id =
    state.sessionRecordId ??
    `ws-${Date.parse(state.startedAt) || Date.now()}`;

  return {
    id,
    programId: readProgramSettings().programId,
    programWeek: state.prep?.sessionNumber ?? 1,
    sessionName: state.prep?.sessionName,
    sessionIndex: state.prep?.sessionIndex ?? null,
    sessionKind: state.prep?.sessionKind ?? "primary",
    advancesCursor: false,
    startedAt: state.startedAt,
    endedAt,
    durationSec,
    exercises: state.logs.filter((log) => log.exerciseId),
    completionPercent,
    overallFeedback: null,
    difficultyRating: null,
    problematicExerciseIds: [],
    interruptedForPain: state.interruptedForPain,
    status: "partial",
  };
}

export function readPendingActivities(): PendingActivity[] {
  if (typeof window === "undefined") return [];
  const out: PendingActivity[] = [];

  const walk = readLiveWalkSnapshot();
  if (walk) {
    const durationSec = Math.floor(walk.elapsedActiveMs / 1000);
    out.push({
      kind: "walk",
      id: walk.id,
      title: "Camminata",
      detail: `${walk.steps.toLocaleString("it-IT")} passi · ${formatDuration(durationSec)}`,
      durationSec,
      steps: walk.steps,
    });
  }

  const workout = readLiveSessionSnapshot();
  if (workout?.startedAt) {
    const durationSec = Math.max(0, workout.activeElapsedSec ?? 0);
    const planned = workout.queue.length;
    const done = workout.logs.filter(
      (log, index) =>
        workout.queue[index] != null && !log.skipped && log.completedSets > 0,
    ).length;
    const completionPercent =
      planned === 0 ? 0 : Math.round((done / Math.max(planned, 1)) * 100);
    out.push({
      kind: "workout",
      id: workout.sessionRecordId ?? `live-workout`,
      title: workout.prep?.sessionName ?? "Allenamento",
      detail: `${completionPercent}% · esercizio ${workout.exerciseIndex + 1}/${planned} · serie ${(workout.setIndex ?? 0) + 1} · ${formatDuration(durationSec)}`,
      durationSec,
      completionPercent,
    });
  }

  return out;
}

export function finishPendingWalk(): WalkSessionRecord | null {
  const snap = readLiveWalkSnapshot();
  if (!snap) return null;
  const record = walkRecordFromLive(snap, "partial");
  upsertWalkSession(record);
  clearLiveWalkSnapshot();
  return record;
}

export function finishPendingWorkout(): WorkoutSessionRecord | null {
  const snap = readLiveSessionSnapshot();
  if (!snap) {
    clearLiveSessionSnapshot();
    return null;
  }
  const record = workoutPartialFromLive(snap);
  if (record) {
    upsertWorkoutSession(record);
  }
  clearLiveSessionSnapshot();
  const profile = readUserProfile();
  if (profile?.interruptedSession) {
    writeUserProfile({ ...profile, interruptedSession: null });
  }
  return record;
}

/**
 * Drop an interrupted workout without saving a partial history row.
 * Used when the user explicitly chooses «Inizia nuovo allenamento».
 */
export function discardPendingWorkout(): void {
  if (typeof window === "undefined") return;
  clearLiveSessionSnapshot();
  const profile = readUserProfile();
  if (profile?.interruptedSession) {
    writeUserProfile({ ...profile, interruptedSession: null });
  }
}

export type DiscardIncompleteResult = {
  hadLive: boolean;
  removedIds: string[];
  keptCount: number;
};

/**
 * Local wipe of resume state: live snapshot + interrupted pointer + all
 * incomplete history rows (IndexedDB/localStorage via dual-write helpers).
 */
export function discardAllIncompleteWorkouts(): DiscardIncompleteResult {
  if (typeof window === "undefined") {
    return { hadLive: false, removedIds: [], keptCount: 0 };
  }

  const hadLive = readLiveSessionSnapshot() != null;
  clearLiveSessionSnapshot();

  const profile = readUserProfile();
  if (profile?.interruptedSession) {
    writeUserProfile({ ...profile, interruptedSession: null });
  }

  const history = readWorkoutHistory();
  const removedIds: string[] = [];
  const kept: WorkoutSessionRecord[] = [];
  for (const row of history) {
    if (isIncompleteWorkoutRecord(row)) {
      removedIds.push(row.id);
    } else {
      kept.push(row);
    }
  }
  if (removedIds.length > 0 || history.length !== kept.length) {
    replaceWorkoutHistory(kept);
  }

  return { hadLive, removedIds, keptCount: kept.length };
}

/** Awaited local wipe — use before navigating to a fresh session start. */
export async function discardAllIncompleteWorkoutsAsync(): Promise<DiscardIncompleteResult> {
  if (typeof window === "undefined") {
    return { hadLive: false, removedIds: [], keptCount: 0 };
  }
  const hadLive = readLiveSessionSnapshot() != null;
  await clearLiveSessionSnapshotAsync();

  const profile = readUserProfile();
  if (profile?.interruptedSession) {
    writeUserProfile({ ...profile, interruptedSession: null });
  }

  const history = readWorkoutHistory();
  const removedIds: string[] = [];
  const kept: WorkoutSessionRecord[] = [];
  for (const row of history) {
    if (isIncompleteWorkoutRecord(row)) {
      removedIds.push(row.id);
    } else {
      kept.push(row);
    }
  }
  if (removedIds.length > 0 || history.length !== kept.length) {
    replaceWorkoutHistory(kept);
  }

  return { hadLive, removedIds, keptCount: kept.length };
}

/**
 * Local wipe + authenticated server clear (D1 user_sync).
 * Local always succeeds; remote may be skipped when offline / logged out.
 */
export async function discardAllIncompleteWorkoutsEverywhere(): Promise<
  DiscardIncompleteResult & {
    remoteOk: boolean | null;
    remoteRemoved: number;
    remoteError?: string;
  }
> {
  const local = await discardAllIncompleteWorkoutsAsync();
  try {
    const res = await fetch("/api/sync/clear-incomplete", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: "CLEAR_INCOMPLETE" }),
    });
    if (res.status === 401) {
      return { ...local, remoteOk: null, remoteRemoved: 0 };
    }
    const body = (await res.json().catch(() => null)) as {
      ok?: boolean;
      removedCount?: number;
      error?: string;
    } | null;
    if (!res.ok || !body?.ok) {
      return {
        ...local,
        remoteOk: false,
        remoteRemoved: 0,
        remoteError: body?.error || "Pulizia remota non riuscita.",
      };
    }
    return {
      ...local,
      remoteOk: true,
      remoteRemoved: typeof body.removedCount === "number" ? body.removedCount : 0,
    };
  } catch (err) {
    return {
      ...local,
      remoteOk: false,
      remoteRemoved: 0,
      remoteError: err instanceof Error ? err.message : "Rete non disponibile.",
    };
  }
}
