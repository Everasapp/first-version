/**
 * Global helpers to inspect / finalize interrupted walk or workout sessions
 * without mounting the full session hooks (e.g. Home banner).
 */

import {
  clearLiveSessionSnapshot,
  readLiveSessionSnapshot,
} from "@/src/fitness/session/livePersistence";
import { upsertWorkoutSession } from "@/src/fitness/storage";
import type { LiveSessionState, WorkoutSessionRecord } from "@/src/fitness/types";
import { readProgramSettings } from "@/src/fitness/storage";
import { readUserProfile, writeUserProfile } from "@/src/profile/storage";
import {
  clearLiveWalkSnapshot,
  readLiveWalkSnapshot,
  upsertWalkSession,
  walkRecordFromLive,
} from "@/src/walk/storage";
import type { WalkSessionRecord } from "@/src/walk/types";
import { formatDuration } from "@/src/walk/estimates";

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
