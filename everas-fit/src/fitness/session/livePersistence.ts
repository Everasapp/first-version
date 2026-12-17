import {
  dualRemove,
  dualRemoveSync,
  dualWriteSync,
  hydrateFromIdbIfMissing,
  idbDelete,
} from "@/src/lib/persist/idb";
import { getExercise } from "../catalog/exercises";
import type { LiveSessionState, ResolvedExercise, WorkoutSessionRecord } from "../types";
import { readProgramSettings, upsertWorkoutSession } from "../storage";

/**
 * Rebind catalog definitions onto a persisted queue so renames (e.g. nameIt)
 * apply on resume — live snapshots embed a frozen copy of each definition.
 */
export function refreshQueueDefinitionsFromCatalog(
  queue: ResolvedExercise[],
): ResolvedExercise[] {
  return queue.map((item) => {
    const fresh = getExercise(item.definition.id);
    if (!fresh) return item;
    return { ...item, definition: fresh };
  });
}

const LIVE_KEY = "everasfit-live-session-v1";
/** Prevents hydrateFromIdbIfMissing from resurrecting a just-discarded live session. */
const LIVE_DISCARD_TOMBSTONE = "everasfit-live-discarded-at";
const LIVE_DISCARD_GUARD_MS = 120_000;

let hydrateStarted = false;

function markLiveDiscarded(): void {
  try {
    sessionStorage.setItem(LIVE_DISCARD_TOMBSTONE, String(Date.now()));
  } catch {
    // ignore
  }
}

function clearLiveDiscardTombstone(): void {
  try {
    sessionStorage.removeItem(LIVE_DISCARD_TOMBSTONE);
  } catch {
    // ignore
  }
}

function wasLiveRecentlyDiscarded(): boolean {
  try {
    const at = Number(sessionStorage.getItem(LIVE_DISCARD_TOMBSTONE) || 0);
    return Number.isFinite(at) && at > 0 && Date.now() - at < LIVE_DISCARD_GUARD_MS;
  } catch {
    return false;
  }
}

export function ensureWorkoutLiveHydrated(): void {
  if (typeof window === "undefined" || hydrateStarted) return;
  hydrateStarted = true;
  void (async () => {
    try {
      const lsEmpty = !window.localStorage.getItem(LIVE_KEY);
      if (lsEmpty && wasLiveRecentlyDiscarded()) {
        // Discard cleared LS before IDB delete finished — never restore zombies.
        await idbDelete(LIVE_KEY);
        return;
      }
    } catch {
      // ignore
    }
    await hydrateFromIdbIfMissing(LIVE_KEY);
  })();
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
  clearLiveDiscardTombstone();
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
    parsed.queue = refreshQueueDefinitionsFromCatalog(parsed.queue);
    return parsed;
  } catch {
    return null;
  }
}

export function clearLiveSessionSnapshot(): void {
  if (typeof window === "undefined") return;
  markLiveDiscarded();
  hydrateStarted = false;
  dualRemoveSync(LIVE_KEY);
}

/** Awaited clear so Inizia allenamento cannot race IDB rehydrate. */
export async function clearLiveSessionSnapshotAsync(): Promise<void> {
  if (typeof window === "undefined") return;
  markLiveDiscarded();
  hydrateStarted = false;
  await dualRemove(LIVE_KEY);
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
