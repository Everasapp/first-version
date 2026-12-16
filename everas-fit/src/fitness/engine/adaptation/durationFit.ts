/**
 * Fit a resolved session queue into the user's preferred minutes.
 * Includes warmup, main work (sets/reps/laterality), rests, transitions and cooldown.
 *
 * Prefer fewer main exercises with adequate volume (≥2 sets) over many exercises
 * collapsed to a single set.
 */

import {
  estimateSessionDurationMin,
  estimateSessionDurationSec,
} from "../duration";
import type { ResolvedExercise } from "../../types";
import type { PreferredSessionMinutes } from "@/src/profile/types";

const SESSION_DURATION_CHOICES = [20, 30, 40, 45, 60] as const;
const TOLERANCE_MIN = 1;
const MIN_MAIN = 2;
const MIN_WARMUP = 1;
const MIN_COOLDOWN = 1;
/** Prefer keeping at least this many sets before dropping an exercise. */
const PROTECTED_SETS = 2;
const MIN_SETS = 1;
const MIN_REPS = 6;
const MIN_HOLD_SEC = 20;
const MIN_REST_SEC = 25;

export type DurationFitOptions = {
  /**
   * Minimum warmup slots to keep while fitting duration.
   * Intermediate keeps the full canonical set (5); Beginner/Advanced default to 1.
   */
  minWarmup?: number;
};

export type DurationFitResult = {
  queue: ResolvedExercise[];
  estimatedDurationMin: number;
  estimatedDurationSec: number;
  preferredMinutes: number | null;
  fitsPreferred: boolean;
  /** Nearest viable option when the requested length cannot be met safely. */
  alternativeMinutes: PreferredSessionMinutes | null;
  noteIt: string | null;
};

function cloneQueue(queue: ResolvedExercise[]): ResolvedExercise[] {
  return queue.map((item) => ({ ...item }));
}

function indexesOf(
  queue: ResolvedExercise[],
  block: ResolvedExercise["block"],
): number[] {
  return queue
    .map((item, index) => (item.block === block ? index : -1))
    .filter((index) => index >= 0);
}

function nearestDurationChoice(minutes: number): PreferredSessionMinutes {
  let best: PreferredSessionMinutes = 20;
  let bestDist = Math.abs(20 - minutes);
  for (const choice of SESSION_DURATION_CHOICES) {
    const dist = Math.abs(choice - minutes);
    if (dist < bestDist || (dist === bestDist && choice > best)) {
      best = choice;
      bestDist = dist;
    }
  }
  if (best < minutes) {
    const up = SESSION_DURATION_CHOICES.find((choice) => choice >= minutes);
    if (up) return up;
  }
  return best;
}

/** Reduce sets only while they stay above `floor`. */
function reduceMainSetsAbove(queue: ResolvedExercise[], floor: number): boolean {
  const mains = indexesOf(queue, "main");
  for (let i = mains.length - 1; i >= 0; i -= 1) {
    const idx = mains[i]!;
    const item = queue[idx]!;
    if (item.sets > floor) {
      queue[idx] = { ...item, sets: item.sets - 1 };
      return true;
    }
  }
  return false;
}

function removeLastMain(queue: ResolvedExercise[]): boolean {
  const mains = indexesOf(queue, "main");
  if (mains.length <= MIN_MAIN) return false;
  const idx = mains[mains.length - 1]!;
  queue.splice(idx, 1);
  return true;
}

function reduceMainRepsOrHold(queue: ResolvedExercise[]): boolean {
  const mains = indexesOf(queue, "main");
  for (let i = mains.length - 1; i >= 0; i -= 1) {
    const idx = mains[i]!;
    const item = queue[idx]!;
    if (item.reps != null && item.reps > MIN_REPS) {
      queue[idx] = { ...item, reps: item.reps - 1 };
      return true;
    }
    if (item.durationSec != null && item.reps == null && item.durationSec > MIN_HOLD_SEC) {
      queue[idx] = {
        ...item,
        durationSec: Math.max(MIN_HOLD_SEC, item.durationSec - 5),
      };
      return true;
    }
  }
  return false;
}

function softenRests(queue: ResolvedExercise[]): boolean {
  for (let i = 0; i < queue.length; i += 1) {
    const item = queue[i]!;
    if (item.block !== "main") continue;
    if (item.restSec > MIN_REST_SEC) {
      queue[i] = {
        ...item,
        restSec: Math.max(MIN_REST_SEC, item.restSec - 5),
      };
      return true;
    }
  }
  return false;
}

function trimAccessoryBlock(
  queue: ResolvedExercise[],
  block: "warmup" | "cooldown",
  minKeep: number,
): boolean {
  const indexes = indexesOf(queue, block);
  if (indexes.length > minKeep) {
    queue.splice(indexes[indexes.length - 1]!, 1);
    return true;
  }
  for (let i = indexes.length - 1; i >= 0; i -= 1) {
    const idx = indexes[i]!;
    const item = queue[idx]!;
    if (item.sets > 1) {
      queue[idx] = { ...item, sets: item.sets - 1 };
      return true;
    }
    if (item.reps != null && item.reps > MIN_REPS) {
      queue[idx] = { ...item, reps: item.reps - 1 };
      return true;
    }
    if (item.durationSec != null && item.reps == null && item.durationSec > MIN_HOLD_SEC) {
      queue[idx] = {
        ...item,
        durationSec: Math.max(MIN_HOLD_SEC, item.durationSec - 5),
      };
      return true;
    }
  }
  return false;
}

/**
 * Adapt volume so the estimated session length (work + rests + side changes +
 * transitions + warmup/cooldown) stays near the preferred minutes.
 */
export function fitQueueToPreferredMinutes(
  queue: ResolvedExercise[],
  preferredMinutes: number | null | undefined,
  options?: DurationFitOptions,
): DurationFitResult {
  const minWarmup = Math.max(MIN_WARMUP, options?.minWarmup ?? MIN_WARMUP);

  if (!preferredMinutes || preferredMinutes < 15) {
    const sec = estimateSessionDurationSec(queue);
    const min = estimateSessionDurationMin(queue);
    return {
      queue,
      estimatedDurationMin: min,
      estimatedDurationSec: sec,
      preferredMinutes: preferredMinutes ?? null,
      fitsPreferred: true,
      alternativeMinutes: null,
      noteIt: null,
    };
  }

  const next = cloneQueue(queue);
  const protectFullWarmup = minWarmup > MIN_WARMUP;
  let guard = 0;
  while (
    estimateSessionDurationMin(next) > preferredMinutes + TOLERANCE_MIN &&
    guard < 50
  ) {
    guard += 1;
    // 1) Trim optional warmup first — skipped when Intermediate protects all 5.
    if (!protectFullWarmup && trimAccessoryBlock(next, "warmup", minWarmup)) {
      continue;
    }
    // 2) Soft-trim sets that are still above the protected floor.
    if (reduceMainSetsAbove(next, PROTECTED_SETS)) continue;
    // 3) Drop accessory main slots before collapsing volume to 1 set.
    if (removeLastMain(next)) continue;
    // 4) Only then allow sets down to 1.
    if (reduceMainSetsAbove(next, MIN_SETS)) continue;
    if (reduceMainRepsOrHold(next)) continue;
    if (softenRests(next)) continue;
    // 5) With a protected warmup, only soften remaining warmup duration after mains.
    if (protectFullWarmup && trimAccessoryBlock(next, "warmup", minWarmup)) {
      continue;
    }
    if (trimAccessoryBlock(next, "cooldown", MIN_COOLDOWN)) continue;
    break;
  }

  const estimatedDurationSec = estimateSessionDurationSec(next);
  const estimatedDurationMin = estimateSessionDurationMin(next);
  const fitsPreferred = estimatedDurationMin <= preferredMinutes + TOLERANCE_MIN;

  if (fitsPreferred) {
    return {
      queue: next,
      estimatedDurationMin,
      estimatedDurationSec,
      preferredMinutes,
      fitsPreferred: true,
      alternativeMinutes: null,
      noteIt:
        estimatedDurationMin < preferredMinutes - 3
          ? `Sessione calibrata su circa ${estimatedDurationMin} minuti (entro il tempo che hai scelto).`
          : null,
    };
  }

  const alternativeMinutes = nearestDurationChoice(estimatedDurationMin);
  return {
    queue: next,
    estimatedDurationMin,
    estimatedDurationSec,
    preferredMinutes,
    fitsPreferred: false,
    alternativeMinutes,
    noteIt: `Con riscaldamento, esercizi, recuperi e defaticamento, questa sessione dura circa ${estimatedDurationMin} minuti. Ti proponiamo ${alternativeMinutes} minuti come durata più realistica, oppure puoi mantenere ${preferredMinutes} minuti accettando un allenamento più denso.`,
  };
}
