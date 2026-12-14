import {
  dualRemoveSync,
  dualWriteSync,
  hydrateFromIdbIfMissing,
} from "@/src/lib/persist/idb";
import type { LiveSessionState, WorkoutSessionRecord } from "../types";
import { readProgramSettings, upsertWorkoutSession } from "../storage";

const LIVE_KEY = "everasfit-live-session-v1";

let hydrateStarted = false;

export function ensureWorkoutLiveHydrated(): void {
  if (typeof window === "undefined" || hydrateStarted) return;
  hydrateStarted = true;
  void hydrateFromIdbIfMissing(LIVE_KEY);
}

export function saveLiveSessionSnapshot(state: LiveSessionState): void {
  if (typeof window === "undefined") return;
  if (state.phase === "idle" || state.phase === "summary" || state.phase === "feedback") {
    clearLiveSessionSnapshot();
    return;
  }
  if (!state.startedAt && state.phase === "prep") {
    clearLiveSessionSnapshot();
    return;
  }
  dualWriteSync(LIVE_KEY, JSON.stringify(state));
  // Progressive durable history (same id) so calendar survives browser close.
  const partial = progressiveWorkoutFromLive(state);
  if (partial) upsertWorkoutSession(partial);
}

export function readLiveSessionSnapshot(): LiveSessionState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LIVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveSessionState;
    if (!parsed || !Array.isArray(parsed.queue) || parsed.queue.length === 0) return null;
    if (parsed.phase === "idle" || parsed.phase === "summary") return null;
    if (typeof parsed.holdPerSideSec !== "number") {
      parsed.holdPerSideSec = 0;
    }
    if (parsed.sessionRecordId == null) {
      parsed.sessionRecordId =
        parsed.startedAt != null
          ? `ws-${Date.parse(parsed.startedAt) || Date.now()}`
          : null;
    }
    if (typeof parsed.activeElapsedSec !== "number") {
      parsed.activeElapsedSec = 0;
    }
    if (parsed.lastActiveTickAt === undefined) {
      parsed.lastActiveTickAt = null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearLiveSessionSnapshot(): void {
  if (typeof window === "undefined") return;
  dualRemoveSync(LIVE_KEY);
}

export function progressiveWorkoutFromLive(
  state: LiveSessionState,
): WorkoutSessionRecord | null {
  if (!state.startedAt || !state.sessionRecordId) return null;
  if (state.phase === "idle" || state.phase === "prep") return null;
  const endedAt = new Date().toISOString();
  const durationSec = Math.max(1, state.activeElapsedSec || 1);
  const planned = state.queue.length;
  const done = state.logs.filter(
    (log, index) => state.queue[index] != null && !log.skipped && log.completedSets > 0,
  ).length;
  const completionPercent =
    planned === 0 ? 0 : Math.round((done / Math.max(planned, 1)) * 100);

  return {
    id: state.sessionRecordId,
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
    status: "in_progress",
  };
}
