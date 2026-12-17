import {
  dualRemoveSync,
  dualWriteSync,
  hydrateFromIdbIfMissing,
} from "@/src/lib/persist/idb";
import { TOTAL_BODY_BEGINNER } from "./programs/total-body-beginner";
import type {
  DifficultyFeedback,
  ProgramExerciseRef,
  UserProgramSettings,
  WeekdayKey,
  WorkoutSessionRecord,
} from "./types";

const SETTINGS_KEY = "everasfit-tbb-settings";
const HISTORY_KEY = "everasfit-workout-history";

const listeners = new Set<() => void>();

/** Cached JSON snapshots for useSyncExternalStore identity stability. */
let cachedSettingsJson: string | null = null;
let cachedHistoryJson: string | null = null;
let historyHydrateStarted = false;

function emit() {
  cachedSettingsJson = null;
  cachedHistoryJson = null;
  listeners.forEach((listener) => listener());
}

export function ensureWorkoutHistoryHydrated(): void {
  if (typeof window === "undefined" || historyHydrateStarted) return;
  historyHydrateStarted = true;
  void (async () => {
    await hydrateFromIdbIfMissing(HISTORY_KEY);
    emit();
  })();
}

export function getCachedSettingsSnapshot() {
  if (cachedSettingsJson == null) {
    cachedSettingsJson = JSON.stringify(readProgramSettings());
  }
  return cachedSettingsJson;
}

export function getCachedHistorySnapshot() {
  if (cachedHistoryJson == null) {
    cachedHistoryJson = JSON.stringify(readWorkoutHistory());
  }
  return cachedHistoryJson;
}

const LIVE_SESSION_KEY = "everasfit-live-session-v1";

export function subscribeFitnessStorage(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === SETTINGS_KEY ||
      event.key === HISTORY_KEY ||
      event.key === LIVE_SESSION_KEY ||
      event.key === null
    ) {
      onChange();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(onChange);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function defaultMainExercises(): ProgramExerciseRef[] {
  return TOTAL_BODY_BEGINNER.mainExerciseIds.map((exerciseId, order) => ({
    exerciseId,
    order,
    enabled: true,
  }));
}

export function createDefaultSettings(now = new Date()): UserProgramSettings {
  const iso = now.toISOString().slice(0, 10);
  return {
    programId: TOTAL_BODY_BEGINNER.id,
    startDate: iso,
    weekdays: [0, 1, 3, 4] as WeekdayKey[],
    scheduledTime: "18:30",
    sessionsPerWeek: 4,
    dumbbellKg: 1,
    useDumbbells: true,
    setsOverride: null,
    repsOverride: null,
    restSec: 75,
    tempoNote: "Controllato, senza slancio",
    mainExercises: defaultMainExercises(),
    warmupExerciseIds: [...TOTAL_BODY_BEGINNER.warmupExerciseIds],
    cooldownExerciseIds: [...TOTAL_BODY_BEGINNER.cooldownExerciseIds],
    safetyClearedAt: null,
    updatedAt: now.toISOString(),
  };
}

export function readProgramSettings(): UserProgramSettings {
  if (typeof window === "undefined") return createDefaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return createDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<UserProgramSettings>;
    const base = createDefaultSettings();
    return {
      ...base,
      ...parsed,
      mainExercises:
        Array.isArray(parsed.mainExercises) && parsed.mainExercises.length > 0
          ? parsed.mainExercises
          : base.mainExercises,
      warmupExerciseIds: parsed.warmupExerciseIds ?? base.warmupExerciseIds,
      cooldownExerciseIds: parsed.cooldownExerciseIds ?? base.cooldownExerciseIds,
      weekdays: (parsed.weekdays as WeekdayKey[] | undefined) ?? base.weekdays,
    };
  } catch {
    return createDefaultSettings();
  }
}

export function writeProgramSettings(settings: UserProgramSettings) {
  if (typeof window === "undefined") return;
  const next = { ...settings, updatedAt: new Date().toISOString() };
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  emit();
}

export function patchProgramSettings(
  partial: Partial<UserProgramSettings>,
): UserProgramSettings {
  const next = { ...readProgramSettings(), ...partial };
  writeProgramSettings(next);
  return next;
}

export function readWorkoutHistory(): WorkoutSessionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WorkoutSessionRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Insert or replace by id — progressive autosave + final submit share one id. */
export function upsertWorkoutSession(record: WorkoutSessionRecord) {
  if (typeof window === "undefined") return;
  const history = readWorkoutHistory();
  const idx = history.findIndex((item) => item.id === record.id);
  if (idx >= 0) {
    // Never downgrade a completed session back to in_progress.
    const prev = history[idx]!;
    if (prev.status === "completed" && record.status === "in_progress") {
      return;
    }
    history[idx] = record;
  } else {
    history.unshift(record);
  }
  dualWriteSync(HISTORY_KEY, JSON.stringify(history.slice(0, 200)));
  emit();
}

export function appendWorkoutSession(record: WorkoutSessionRecord) {
  upsertWorkoutSession({
    ...record,
    status: record.status ?? "completed",
  });
}

export function clearWorkoutHistory() {
  if (typeof window === "undefined") return;
  dualRemoveSync(HISTORY_KEY);
  emit();
}

export function replaceWorkoutHistory(records: WorkoutSessionRecord[]) {
  if (typeof window === "undefined") return;
  dualWriteSync(
    HISTORY_KEY,
    JSON.stringify(Array.isArray(records) ? records.slice(0, 200) : []),
  );
  emit();
}

/**
 * Stable signal for the Adaptive Engine. Pain wins immediately. A single
 * "too_hard" may gently soften the next session; "too_easy" only surfaces as a
 * progression suggestion when confirmed twice in the last three scored sessions
 * (engine still never auto-escalates without user confirmation).
 */
export function latestFeedback(history = readWorkoutHistory()): DifficultyFeedback | null {
  const scored: DifficultyFeedback[] = [];
  for (const session of history) {
    let feedback = session.overallFeedback;
    if (!feedback) {
      for (const exercise of session.exercises) {
        if (exercise.feedback) {
          feedback = exercise.feedback;
          break;
        }
      }
    }
    if (!feedback) continue;
    if (feedback === "pain") return "pain";
    scored.push(feedback);
    if (scored.length >= 3) break;
  }
  if (scored.length === 0) return null;
  const newest = scored[0]!;
  if (newest === "too_hard" || newest === "ok") return newest;
  if (newest === "too_easy") {
    const tooEasy = scored.filter((item) => item === "too_easy").length;
    return tooEasy >= 2 || scored.length === 1 ? "too_easy" : null;
  }
  return newest;
}

export function historyStats(history = readWorkoutHistory()) {
  const completed = history.filter((session) => !session.interruptedForPain).length;
  const totalMinutes = Math.round(
    history.reduce((sum, session) => sum + session.durationSec, 0) / 60,
  );
  const avgCompletion =
    history.length === 0
      ? 0
      : Math.round(
          history.reduce((sum, session) => sum + session.completionPercent, 0) /
            history.length,
        );
  const trend = [...history]
    .reverse()
    .slice(-8)
    .map((session, index) => ({
      label: `S${index + 1}`,
      value: session.exercises.filter((item) => !item.skipped).length,
    }));
  return { completed, totalMinutes, avgCompletion, trend, count: history.length };
}
