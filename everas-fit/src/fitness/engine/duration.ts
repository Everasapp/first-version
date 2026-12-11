import { isContinuousUnilateralHold, resolveLaterality } from "../laterality";
import type { ResolvedExercise } from "../types";

const DEFAULT_TRANSITION_SEC = 18;
const DEFAULT_CUE_OVERHEAD_SEC = 14;
const INTRO_ESTIMATE_SEC = 22;
const COUNTDOWN_SEC = 4;

/**
 * Effective session duration from resolved content + laterality protocol.
 * No generic bilateral multiplier — unilateral sequential doubles work only.
 * Continuous unilateral holds use one timer (per-side × 2) with no switch pause.
 */
export function estimateExerciseWorkSec(item: ResolvedExercise): number {
  const sets = Math.max(1, item.sets);
  const lat = resolveLaterality(item.definition.id, {
    laterality: item.definition.laterality,
    sideSwitchSec: item.definition.sideSwitchSec,
    sideLabels: item.definition.sideLabels,
  });
  const sideBouts = lat.sequentialSides;
  const continuousHold = isContinuousUnilateralHold(lat.protocol, item);
  const switchOverhead =
    sideBouts === 2 && !continuousHold ? lat.sideSwitchSec * sets : 0;

  let boutSec = 0;
  if (item.durationSec != null && item.reps == null) {
    boutSec = item.durationSec;
  } else if (item.reps != null) {
    const spr = item.definition.secondsPerRep || 3;
    boutSec = item.reps * spr;
  } else {
    boutSec = 30;
  }

  return boutSec * sideBouts * sets + switchOverhead;
}

export function estimateSessionDurationSec(
  queue: ResolvedExercise[],
  options?: {
    transitionSec?: number;
    cueOverheadSec?: number;
  },
): number {
  const transitionSec = options?.transitionSec ?? DEFAULT_TRANSITION_SEC;
  const cueOverheadSec = options?.cueOverheadSec ?? DEFAULT_CUE_OVERHEAD_SEC;

  let total = 0;
  for (let i = 0; i < queue.length; i += 1) {
    const item = queue[i]!;
    const sets = Math.max(1, item.sets);
    const workSec = estimateExerciseWorkSec(item);
    const restBetweenSets = Math.max(0, sets - 1) * item.restSec;
    const restAfterExercise = i < queue.length - 1 ? Math.min(item.restSec, 45) : 0;
    const lat = resolveLaterality(item.definition.id, {
      laterality: item.definition.laterality,
      sideSwitchSec: item.definition.sideSwitchSec,
      sideLabels: item.definition.sideLabels,
    });
    const continuousHold = isContinuousUnilateralHold(lat.protocol, item);
    const countdownsPerExercise = continuousHold
      ? sets
      : lat.sequentialSides * sets;
    const prep = INTRO_ESTIMATE_SEC + COUNTDOWN_SEC * countdownsPerExercise;

    total +=
      workSec +
      restBetweenSets +
      restAfterExercise +
      cueOverheadSec +
      prep;
    if (i < queue.length - 1) total += transitionSec;
  }

  return Math.round(total);
}

export function estimateSessionDurationMin(queue: ResolvedExercise[]): number {
  return Math.max(1, Math.round(estimateSessionDurationSec(queue) / 60));
}
