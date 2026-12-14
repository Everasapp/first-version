import { describe, expect, it } from "vitest";
import { resolveNextSessionForProfile } from "../../index";
import { createEmptyProfileDraft, finalizeProfile } from "@/src/profile/defaults";

describe("durationFit", () => {
  it("fits a 20-minute preference for intermediate profiles", () => {
    const profile = finalizeProfile({
      ...createEmptyProfileDraft(),
      level: "intermediate",
      declaredLevel: "intermediate",
      preferredSessionMinutes: 20,
      goals: ["tone"],
      primaryGoal: "tone",
    });
    const resolved = resolveNextSessionForProfile(profile);
    expect(resolved.estimatedDurationMin).toBeLessThanOrEqual(21);
    expect(resolved.durationFit.fitsPreferred).toBe(true);
  });

  it("fits a 30-minute preference for beginner profiles", () => {
    const profile = finalizeProfile({
      ...createEmptyProfileDraft(),
      level: "beginner",
      declaredLevel: "beginner",
      preferredSessionMinutes: 30,
      goals: ["wellbeing"],
      primaryGoal: "wellbeing",
    });
    const resolved = resolveNextSessionForProfile(profile);
    expect(resolved.estimatedDurationMin).toBeLessThanOrEqual(31);
    expect(resolved.durationFit.fitsPreferred).toBe(true);
  });

  it("fits a 20-minute preference for beginner profiles", () => {
    const profile = finalizeProfile({
      ...createEmptyProfileDraft(),
      level: "beginner",
      declaredLevel: "beginner",
      preferredSessionMinutes: 20,
      goals: ["wellbeing", "mobility"],
      primaryGoal: "wellbeing",
      equipment: { items: ["mat", "chair"], dumbbellWeightsKg: [], otherNote: "" },
    });
    const resolved = resolveNextSessionForProfile(profile);
    expect(resolved.estimatedDurationMin).toBeLessThanOrEqual(21);
    expect(resolved.durationFit.preferredMinutes).toBe(20);
    expect(resolved.durationFit.fitsPreferred).toBe(true);
  });
});
