/**
 * Planned vs completed sessions for Progress filters.
 * Future schedule slots after "today" are excluded from denominators.
 */

import { mondayFirstIndex } from "@/src/demo/dashboard";
import type { WorkoutSessionRecord } from "@/src/fitness/types";
import type { DaySchedule } from "@/src/profile/types";
import { expandWeekSchedule } from "@/src/profile/schedule";
import { eachDayInclusive, isInRange, type DateRange, type ProgressPeriod } from "./period";

const COMPLETION_THRESHOLD = 50;

export type CompletionStats = {
  period: ProgressPeriod;
  /** Sessions with completion ≥ 50% in range (all kinds). */
  completed: number;
  /** Planned primary + secondary slots from schedule up to today. */
  planned: number;
  plannedPrimary: number;
  plannedSecondary: number;
  completedPrimary: number;
  completedSecondary: number;
  percent: number;
  trainingMinutes: number;
  /** Most recent session in range (any). */
  lastSessionPercent: number | null;
  lastSessionName: string | null;
  lastSessionDate: string | null;
};

function isCompleted(session: WorkoutSessionRecord): boolean {
  if (session.status === "partial" || session.status === "in_progress") return false;
  return session.completionPercent >= COMPLETION_THRESHOLD;
}

function countPlannedInRange(schedule: DaySchedule[], range: DateRange) {
  const week = expandWeekSchedule(schedule);
  const byDow = new Map(week.map((s) => [s.dayOfWeek, s]));
  let primary = 0;
  let secondary = 0;

  const lastDay =
    range.asOf.getTime() < range.end.getTime() ? range.asOf : range.end;

  for (const day of eachDayInclusive(range.start, lastDay)) {
    const dow = mondayFirstIndex(day) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
    const slot = byDow.get(dow);
    if (!slot || slot.sessionsOnDay === 0) continue;
    primary += 1;
    if (slot.sessionsOnDay === 2) secondary += 1;
  }

  return { primary, secondary, total: primary + secondary };
}

export function computeCompletionStats(
  history: WorkoutSessionRecord[],
  schedule: DaySchedule[],
  range: DateRange,
  period: ProgressPeriod,
): CompletionStats {
  const inRange = history
    .filter((s) => isInRange(s.startedAt, range))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  const done = inRange.filter(isCompleted);
  const completedPrimary = done.filter((s) => s.sessionKind !== "secondary_mobility").length;
  const completedSecondary = done.filter((s) => s.sessionKind === "secondary_mobility").length;

  const planned = countPlannedInRange(schedule, range);

  // For "total", planned = sum of weekly slots × weeks spanned is noisy;
  // use completed as soft floor so % never exceeds 100 from under-counting schedule.
  let plannedTotal = planned.total;
  if (period === "total" && plannedTotal === 0 && done.length > 0) {
    plannedTotal = done.length;
  }

  const percent =
    plannedTotal > 0
      ? Math.min(100, Math.round((done.length / plannedTotal) * 100))
      : done.length > 0
        ? 100
        : 0;

  const trainingMinutes = Math.round(
    done.reduce((sum, s) => sum + Math.max(0, s.durationSec), 0) / 60,
  );

  const last = inRange[0] ?? null;

  return {
    period,
    completed: done.length,
    planned: plannedTotal,
    plannedPrimary: planned.primary,
    plannedSecondary: planned.secondary,
    completedPrimary,
    completedSecondary,
    percent,
    trainingMinutes,
    lastSessionPercent: last ? last.completionPercent : null,
    lastSessionName: last?.sessionName ?? null,
    lastSessionDate: last?.startedAt ?? null,
  };
}
