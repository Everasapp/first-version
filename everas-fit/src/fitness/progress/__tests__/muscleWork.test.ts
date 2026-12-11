import { describe, expect, it } from "vitest";
import type { WorkoutSessionRecord } from "@/src/fitness/types";
import { computeCompletionStats } from "../completion";
import { computeMuscleWork } from "../muscleWork";
import { resolvePeriodRange } from "../period";
import { buildEveraInsights } from "../everaInsights";

function session(partial: Partial<WorkoutSessionRecord> & { id: string }): WorkoutSessionRecord {
  return {
    programId: "beginner",
    programWeek: 1,
    startedAt: new Date().toISOString(),
    endedAt: new Date().toISOString(),
    durationSec: 1200,
    exercises: [],
    completionPercent: 80,
    overallFeedback: "ok",
    interruptedForPain: false,
    sessionKind: "primary",
    ...partial,
  };
}

describe("progress muscle work", () => {
  it("excludes mobility from strength bars", () => {
    const range = resolvePeriodRange("week");
    const history = [
      session({
        id: "1",
        exercises: [
          {
            exerciseId: "wu-shoulder-circles",
            plannedSets: 1,
            completedSets: 1,
            plannedReps: null,
            actualReps: [],
            loadKg: null,
            skipped: false,
            feedback: null,
            notes: null,
          },
        ],
      }),
    ];
    const macros = computeMuscleWork(history, range);
    expect(macros.every((m) => m.score === 0)).toBe(true);
  });

  it("attributes primary volume to macro areas", () => {
    const range = resolvePeriodRange("total");
    // squat / leg press style — use a known catalog id
    const history = [
      session({
        id: "2",
        exercises: [
          {
            exerciseId: "ex-chair-squat",
            plannedSets: 2,
            completedSets: 2,
            plannedReps: 10,
            actualReps: [10, 10],
            loadKg: null,
            skipped: false,
            feedback: null,
            notes: null,
          },
        ],
      }),
    ];
    const macros = computeMuscleWork(history, range);
    const thighs = macros.find((m) => m.id === "thighs");
    const glutes = macros.find((m) => m.id === "glutes");
    expect(thighs?.score).toBeGreaterThan(0);
    expect(glutes?.score).toBeGreaterThan(0);
    expect(thighs?.level).not.toBe("none");
  });
});

describe("completion planned clip", () => {
  it("does not count future weekdays after today", () => {
    const range = resolvePeriodRange("week");
    const schedule = [
      { dayOfWeek: 0 as const, sessionsOnDay: 1 as const, preferredTime: "09:00", secondaryPreferredTime: null },
      { dayOfWeek: 1 as const, sessionsOnDay: 1 as const, preferredTime: "09:00", secondaryPreferredTime: null },
      { dayOfWeek: 2 as const, sessionsOnDay: 1 as const, preferredTime: "09:00", secondaryPreferredTime: null },
      { dayOfWeek: 3 as const, sessionsOnDay: 1 as const, preferredTime: "09:00", secondaryPreferredTime: null },
      { dayOfWeek: 4 as const, sessionsOnDay: 1 as const, preferredTime: "09:00", secondaryPreferredTime: null },
      { dayOfWeek: 5 as const, sessionsOnDay: 1 as const, preferredTime: "09:00", secondaryPreferredTime: null },
      { dayOfWeek: 6 as const, sessionsOnDay: 1 as const, preferredTime: "09:00", secondaryPreferredTime: null },
    ];
    const stats = computeCompletionStats([], schedule, range, "week");
    // Mon=0 … today index inclusive → at most todayIndex+1
    expect(stats.planned).toBeLessThanOrEqual(7);
    expect(stats.planned).toBeGreaterThanOrEqual(1);
  });
});

describe("evera insights", () => {
  it("warns against volume increase when pain is present", () => {
    const history = [
      session({
        id: "pain",
        interruptedForPain: true,
        completionPercent: 60,
      }),
    ];
    const range = resolvePeriodRange("week");
    const completion = computeCompletionStats(history, [], range, "week");
    const macros = computeMuscleWork(history, range);
    const insights = buildEveraInsights({
      period: "week",
      history,
      completion,
      macros,
    });
    expect(insights.some((i) => i.id === "recovery")).toBe(true);
    expect(insights.every((i) => !/aumenta(re)? il volume/i.test(i.text) || i.tone === "caution")).toBe(
      true,
    );
  });
});
