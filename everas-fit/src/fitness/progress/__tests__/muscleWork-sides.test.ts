import { describe, expect, it } from "vitest";
import type { WorkoutSessionRecord } from "@/src/fitness/types";
import { computeMuscleWork } from "../muscleWork";
import { resolvePeriodRange } from "../period";

function session(
  partial: Partial<WorkoutSessionRecord> & { id: string },
): WorkoutSessionRecord {
  return {
    programId: "beginner",
    programWeek: 1,
    startedAt: "2026-12-11T10:00:00.000Z",
    endedAt: "2026-12-11T10:30:00.000Z",
    durationSec: 1800,
    exercises: [],
    completionPercent: 100,
    overallFeedback: "ok",
    interruptedForPain: false,
    sessionKind: "primary",
    ...partial,
  };
}

describe("muscle work with per-side history", () => {
  it("prefers side duration for holds without inventing sides on legacy", () => {
    const range = resolvePeriodRange("total");
    const withSides = session({
      id: "s1",
      exercises: [
        {
          exerciseId: "ex-suitcase-hold",
          plannedSets: 1,
          completedSets: 1,
          plannedReps: null,
          actualReps: [1],
          loadKg: 4,
          skipped: false,
          feedback: null,
          notes: null,
          durationSecCompleted: 50,
          sides: [
            {
              setIndex: 0,
              side: "right",
              labelIt: "lato destro",
              completed: true,
              skipped: false,
              actualReps: null,
              durationSecCompleted: 30,
            },
            {
              setIndex: 0,
              side: "left",
              labelIt: "lato sinistro",
              completed: true,
              skipped: false,
              actualReps: null,
              durationSecCompleted: 20,
            },
          ],
        },
      ],
    });

    const legacy = session({
      id: "s2",
      exercises: [
        {
          exerciseId: "ex-suitcase-hold",
          plannedSets: 1,
          completedSets: 1,
          plannedReps: null,
          actualReps: [1],
          loadKg: 4,
          skipped: false,
          feedback: null,
          notes: null,
        },
      ],
    });

    const modern = computeMuscleWork([withSides], range);
    const old = computeMuscleWork([legacy], range);
    expect(modern.some((a) => a.score > 0)).toBe(true);
    expect(old.some((a) => a.score > 0)).toBe(true);
    const modernHold = modern.flatMap((a) => a.exercises).find((e) => e.exerciseId === "ex-suitcase-hold");
    expect(modernHold?.workSec).toBe(50);
  });
});
