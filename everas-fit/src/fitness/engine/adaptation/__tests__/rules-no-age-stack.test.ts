import { describe, expect, it } from "vitest";
import { computeAdaptations } from "../rules";
import type { AdaptationContext } from "../../types";

function ctx(partial: Partial<AdaptationContext>): AdaptationContext {
  return {
    ageBand: "30-39",
    lifePhase: null,
    level: "beginner",
    goals: ["strength"],
    equipmentIds: ["mat", "dumbbells"],
    dumbbellWeightsKg: [3, 5],
    recentFeedback: null,
    sessionsCompletedAtLevel: 4,
    confirmedProgressionAxis: null,
    ...partial,
  };
}

describe("adaptation rules — no age/level stacking", () => {
  it("does not add reps merely because age is under 40", () => {
    const young = computeAdaptations(ctx({ ageBand: "18-29", level: "beginner" }));
    const older = computeAdaptations(ctx({ ageBand: "50+", level: "beginner" }));
    expect(young.repsDelta).toBe(older.repsDelta);
    expect(young.repsDelta).toBe(0);
  });

  it("does not auto-add sets for advanced without confirmed progression", () => {
    const advanced = computeAdaptations(ctx({ level: "advanced", ageBand: "30-39" }));
    expect(advanced.setsDelta).toBe(0);
  });

  it("applies confirmed progression on a single axis only", () => {
    const reps = computeAdaptations(
      ctx({ confirmedProgressionAxis: "reps", recentFeedback: "too_easy" }),
    );
    expect(reps.repsDelta).toBe(1);
    expect(reps.setsDelta).toBe(0);
  });
});
