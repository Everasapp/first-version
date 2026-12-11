import type { DifficultyFeedback, ProgressionBand, ProgramDefinition } from "./types";

export function bandForWeek(
  progression: ProgressionBand[],
  week: number,
): ProgressionBand {
  const found = progression.find(
    (band) => week >= band.weekFrom && week <= band.weekTo,
  );
  return found ?? progression[progression.length - 1]!;
}

/** Calendar week index 1..N from program start date. */
export function programWeekNumber(startDateIso: string, today = new Date()) {
  const start = new Date(`${startDateIso}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 1;
  const ms = today.getTime() - start.getTime();
  if (ms < 0) return 1;
  const weeks = Math.floor(ms / (7 * 24 * 60 * 60 * 1000)) + 1;
  return Math.max(1, weeks);
}

/**
 * Progression is gated by feedback: pain / too_hard / insufficient recovery
 * keep the previous safer prescription instead of auto-advancing load.
 */
export function resolveSetsAndReps(opts: {
  program: ProgramDefinition;
  week: number;
  setsOverride: number | null;
  repsOverride: number | null;
  recentFeedback: DifficultyFeedback | null;
}): { sets: number; reps: number; gated: boolean } {
  const band = bandForWeek(opts.program.progression, opts.week);
  let sets = opts.setsOverride ?? band.sets;
  let reps = opts.repsOverride ?? band.repsMin;
  let gated = false;

  if (opts.recentFeedback === "pain") {
    // Pain: do not prescribe continuation with lower load — keep safer baseline, gate progression.
    gated = true;
    sets = Math.max(1, Math.min(sets, band.sets));
    reps = Math.min(reps, band.repsMin);
  } else if (opts.recentFeedback === "too_hard") {
    gated = true;
    sets = Math.max(1, Math.min(sets, 1));
    reps = Math.min(reps, band.repsMin);
  } else if (opts.recentFeedback === "too_easy") {
    // Suggestion only — no automatic multi-axis or even single-axis increase without confirmation.
    gated = true;
  }

  return { sets, reps, gated };
}
