import type { MuscleGroup } from "../types";
import type { TrainingSessionTemplate } from "./types";

const HIGH_OVERLAP_THRESHOLD = 2;

function overlappingMuscles(
  a: MuscleGroup[],
  b: MuscleGroup[],
): MuscleGroup[] {
  const set = new Set(a);
  return b.filter((muscle) => set.has(muscle));
}

/**
 * True when scheduling `next` immediately after `previous` would stress
 * the same primary muscles without adequate recovery.
 * Does not invent medical limitations — only session template metadata.
 */
export function needsMuscleRecoveryGap(
  previous: TrainingSessionTemplate,
  next: TrainingSessionTemplate,
): boolean {
  if (previous.recoveryDemand === "low" || next.focus === "mobility-recovery") {
    return false;
  }
  if (previous.recoveryDemand === "high" && next.recoveryDemand === "high") {
    const overlap = overlappingMuscles(previous.primaryMuscles, next.primaryMuscles);
    return overlap.length >= HIGH_OVERLAP_THRESHOLD;
  }
  if (previous.recoveryDemand === "moderate" && next.recoveryDemand === "high") {
    const overlap = overlappingMuscles(previous.primaryMuscles, next.primaryMuscles);
    return overlap.length >= 3;
  }
  return false;
}

/**
 * Given a planned sequence of session indexes, suggest swapping a conflicting
 * hard session with the next low-demand slot when possible (deterministic).
 */
export function softenConsecutiveHardSessions(
  templates: TrainingSessionTemplate[],
): TrainingSessionTemplate[] {
  if (templates.length < 2) return templates;
  const result = [...templates];
  for (let i = 1; i < result.length; i += 1) {
    const prev = result[i - 1]!;
    const curr = result[i]!;
    if (!needsMuscleRecoveryGap(prev, curr)) continue;

    const swapIndex = result.findIndex(
      (candidate, index) =>
        index > i &&
        candidate.recoveryDemand === "low" &&
        !needsMuscleRecoveryGap(prev, candidate),
    );
    if (swapIndex === -1) continue;
    const tmp = result[i]!;
    result[i] = result[swapIndex]!;
    result[swapIndex] = tmp;
  }
  return result;
}
