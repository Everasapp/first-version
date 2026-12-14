import { describe, expect, it } from "vitest";
import {
  bodyMassIndex,
  recommendFitnessLevel,
  suggestLevelChangeFromFeedback,
} from "../recommendLevel";

describe("recommendFitnessLevel", () => {
  it("keeps declared level when signals are aligned", () => {
    const result = recommendFitnessLevel({
      declaredLevel: "intermediate",
      ageBand: "40-49",
      heightCm: 165,
      weightKg: 62,
      goals: ["tone", "strength"],
      primaryGoal: "tone",
      weeklySessions: 3,
      preferredSessionMinutes: 30,
    });
    expect(result.recommended).toBe("intermediate");
    expect(result.differsFromDeclared).toBe(false);
  });

  it("treats declared level as primary and never jumps two steps", () => {
    const result = recommendFitnessLevel({
      declaredLevel: "advanced",
      ageBand: "50+",
      heightCm: 160,
      weightKg: 95,
      goals: ["wellbeing", "mobility"],
      primaryGoal: "wellbeing",
      weeklySessions: 2,
      preferredSessionMinutes: 20,
    });
    expect(result.recommended).not.toBe("beginner");
    expect(["intermediate", "advanced"]).toContain(result.recommended);
  });

  it("does not decide from BMI alone", () => {
    const highBmi = recommendFitnessLevel({
      declaredLevel: "intermediate",
      ageBand: "30-39",
      heightCm: 160,
      weightKg: 100,
      goals: ["tone"],
      primaryGoal: "tone",
      weeklySessions: 3,
    });
    expect(highBmi.recommended).toBe("intermediate");
    expect(bodyMassIndex(160, 100)).toBeGreaterThan(35);
  });
});

describe("suggestLevelChangeFromFeedback", () => {
  it("suggests up after repeated too_easy without auto-applying", () => {
    const suggestion = suggestLevelChangeFromFeedback({
      currentLevel: "beginner",
      recentFeedback: ["too_easy", "too_easy", "too_easy", "ok"],
    });
    expect(suggestion?.direction).toBe("up");
    expect(suggestion?.suggested).toBe("intermediate");
  });

  it("suggests down after repeated too_hard", () => {
    const suggestion = suggestLevelChangeFromFeedback({
      currentLevel: "advanced",
      recentFeedback: ["too_hard", "too_hard", "too_hard"],
    });
    expect(suggestion?.direction).toBe("down");
    expect(suggestion?.suggested).toBe("intermediate");
  });

  it("returns null with insufficient history", () => {
    expect(
      suggestLevelChangeFromFeedback({
        currentLevel: "intermediate",
        recentFeedback: ["too_easy", "ok"],
      }),
    ).toBeNull();
  });
});
