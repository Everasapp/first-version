/**
 * Indicative muscle-work index from local history + catalog.
 * Rules documented in docs/muscle-work-index.md — edit constants here.
 */

import { getExercise } from "@/src/fitness/catalog/exercises";
import type {
  ExerciseDefinition,
  SessionExerciseLog,
  WorkoutSessionRecord,
} from "@/src/fitness/types";
import {
  MACRO_AREAS,
  type MacroAreaId,
  type WorkLevel,
  muscleToMacroId,
} from "./macroAreas";
import { isInRange, type DateRange } from "./period";

/** Tunable constants — keep in sync with docs/muscle-work-index.md */
export const MUSCLE_WORK_RULES = {
  SECONDARY_SHARE: 0.35,
  TIMER_SEC_PER_UNIT: 8,
  LEVEL_LIGHT_MAX: 0.25,
  LEVEL_MODERATE_MAX: 0.6,
} as const;

export type ExerciseWorkKind = "strength" | "hold" | "mobility";

export type ExerciseContribution = {
  exerciseId: string;
  nameIt: string;
  sessionId: string;
  sessionDate: string;
  completedSets: number;
  totalReps: number;
  workSec: number | null;
  loadKg: number | null;
  rawVolume: number;
  kind: ExerciseWorkKind;
};

export type MacroAreaStats = {
  id: MacroAreaId;
  labelIt: string;
  imagePath: string;
  score: number;
  share: number;
  level: WorkLevel;
  lastTrainedAt: string | null;
  exercises: ExerciseContribution[];
  /** Daily totals for sparkline / trend (ISO date → score). */
  byDay: { date: string; score: number }[];
};

function classifyKind(def: ExerciseDefinition): ExerciseWorkKind {
  const primary = def.primaryMuscles;
  if (
    def.phaseRole === "warmup" ||
    def.phaseRole === "cooldown" ||
    primary.includes("mobilita") ||
    (primary.length === 1 && primary[0] === "cardio-leggero")
  ) {
    return "mobility";
  }
  if (def.executionMode === "timer" || (def.defaultDurationSec != null && def.defaultReps == null)) {
    return "hold";
  }
  return "strength";
}

function repVolume(log: SessionExerciseLog, def: ExerciseDefinition, kind: ExerciseWorkKind): number {
  if (log.skipped || log.completedSets <= 0) return 0;

  // Prefer per-side logs when present (Fase A) — do not invent missing sides on legacy.
  if (log.sides && log.sides.length > 0) {
    const sideReps = log.sides
      .filter((s) => s.completed && !s.skipped)
      .reduce((sum, s) => sum + (s.actualReps ?? 0), 0);
    if (sideReps > 0) return sideReps;
    if (kind === "hold") {
      const holdSec = log.sides
        .filter((s) => s.completed && !s.skipped)
        .reduce((sum, s) => sum + (s.durationSecCompleted ?? 0), 0);
      if (holdSec > 0) {
        return Math.max(1, Math.round(holdSec / MUSCLE_WORK_RULES.TIMER_SEC_PER_UNIT));
      }
    }
  }

  const summed = log.actualReps.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
  if (summed > 0) return summed;

  if (kind === "hold") {
    if (log.durationSecCompleted != null && log.durationSecCompleted > 0) {
      return Math.max(
        1,
        Math.round(log.durationSecCompleted / MUSCLE_WORK_RULES.TIMER_SEC_PER_UNIT),
      );
    }
    const dur = def.defaultDurationSec;
    if (dur != null && dur > 0) {
      return Math.max(1, Math.round(dur / MUSCLE_WORK_RULES.TIMER_SEC_PER_UNIT)) * log.completedSets;
    }
    return log.completedSets;
  }

  if (log.plannedReps != null && log.plannedReps > 0) {
    return log.completedSets * log.plannedReps;
  }
  return log.completedSets;
}

function loadFactor(log: SessionExerciseLog): number {
  if (log.loadKg != null && log.loadKg > 0) return log.loadKg;
  return 1;
}

function workSeconds(log: SessionExerciseLog, def: ExerciseDefinition, kind: ExerciseWorkKind): number | null {
  if (kind !== "hold") return null;
  if (log.durationSecCompleted != null && log.durationSecCompleted > 0) {
    return log.durationSecCompleted;
  }
  if (log.sides && log.sides.length > 0) {
    const fromSides = log.sides
      .filter((s) => s.completed && !s.skipped)
      .reduce((sum, s) => sum + (s.durationSecCompleted ?? 0), 0);
    if (fromSides > 0) return fromSides;
  }
  // Legacy: planned hold × completed sets — no invented extra sides.
  if (def.defaultDurationSec != null && log.completedSets > 0) {
    return def.defaultDurationSec * log.completedSets;
  }
  return null;
}

export function computeMuscleWork(
  history: WorkoutSessionRecord[],
  range: DateRange,
): MacroAreaStats[] {
  const scores = new Map<MacroAreaId, number>();
  const lastAt = new Map<MacroAreaId, string>();
  const exercisesByArea = new Map<MacroAreaId, ExerciseContribution[]>();
  const dayScores = new Map<MacroAreaId, Map<string, number>>();

  for (const area of MACRO_AREAS) {
    scores.set(area.id, 0);
    exercisesByArea.set(area.id, []);
    dayScores.set(area.id, new Map());
  }

  const sessions = history.filter((s) => isInRange(s.startedAt, range));

  for (const session of sessions) {
    const dayKey = session.startedAt.slice(0, 10);
    for (const log of session.exercises) {
      const def = getExercise(log.exerciseId);
      if (!def) continue;
      const kind = classifyKind(def);
      if (kind === "mobility") continue;

      const reps = repVolume(log, def, kind);
      if (reps <= 0) continue;

      const raw = reps * loadFactor(log);
      const contribution: ExerciseContribution = {
        exerciseId: log.exerciseId,
        nameIt: def.nameIt,
        sessionId: session.id,
        sessionDate: session.startedAt,
        completedSets: log.completedSets,
        totalReps: log.actualReps.reduce((a, b) => a + b, 0),
        workSec: workSeconds(log, def, kind),
        loadKg: log.loadKg,
        rawVolume: raw,
        kind,
      };

      const primaries = def.primaryMuscles
        .map(muscleToMacroId)
        .filter((id): id is MacroAreaId => id != null);
      const secondaries = def.secondaryMuscles
        .map(muscleToMacroId)
        .filter((id): id is MacroAreaId => id != null);

      const uniquePrimary = [...new Set(primaries)];
      const uniqueSecondary = [...new Set(secondaries)].filter((id) => !uniquePrimary.includes(id));

      const add = (id: MacroAreaId, amount: number) => {
        scores.set(id, (scores.get(id) ?? 0) + amount);
        const dayMap = dayScores.get(id)!;
        dayMap.set(dayKey, (dayMap.get(dayKey) ?? 0) + amount);
        const list = exercisesByArea.get(id)!;
        const existing = list.find(
          (e) => e.exerciseId === contribution.exerciseId && e.sessionId === contribution.sessionId,
        );
        if (existing) {
          existing.rawVolume += amount;
          existing.completedSets = Math.max(existing.completedSets, contribution.completedSets);
          existing.totalReps += contribution.totalReps;
        } else {
          list.push({ ...contribution, rawVolume: amount });
        }
        const prev = lastAt.get(id);
        if (!prev || session.startedAt > prev) lastAt.set(id, session.startedAt);
      };

      if (uniquePrimary.length > 0) {
        const share = raw / uniquePrimary.length;
        for (const id of uniquePrimary) add(id, share);
      }
      if (uniqueSecondary.length > 0) {
        const share = (raw * MUSCLE_WORK_RULES.SECONDARY_SHARE) / uniqueSecondary.length;
        for (const id of uniqueSecondary) add(id, share);
      }
    }
  }

  const max = Math.max(0, ...MACRO_AREAS.map((a) => scores.get(a.id) ?? 0));

  return MACRO_AREAS.map((area) => {
    const score = scores.get(area.id) ?? 0;
    const share = max > 0 ? score / max : 0;
    let level: WorkLevel = "none";
    if (score > 0 && max > 0) {
      if (share <= MUSCLE_WORK_RULES.LEVEL_LIGHT_MAX) level = "light";
      else if (share <= MUSCLE_WORK_RULES.LEVEL_MODERATE_MAX) level = "moderate";
      else level = "high";
    }
    const dayMap = dayScores.get(area.id)!;
    const byDay = [...dayMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, s]) => ({ date, score: Math.round(s * 10) / 10 }));

    const exercises = (exercisesByArea.get(area.id) ?? []).sort(
      (a, b) => b.sessionDate.localeCompare(a.sessionDate),
    );

    return {
      id: area.id,
      labelIt: area.labelIt,
      imagePath: area.imagePath,
      score: Math.round(score * 10) / 10,
      share,
      level,
      lastTrainedAt: lastAt.get(area.id) ?? null,
      exercises,
      byDay,
    };
  });
}
