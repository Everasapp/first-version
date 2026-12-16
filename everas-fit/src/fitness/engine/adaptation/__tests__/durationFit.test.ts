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

  it("prefers fewer Advanced exercises over collapsing all mains to 1 set", () => {
    const profile = finalizeProfile({
      ...createEmptyProfileDraft(),
      level: "advanced",
      declaredLevel: "advanced",
      preferredSessionMinutes: 30,
      goals: ["strength"],
      primaryGoal: "strength",
      equipment: {
        items: ["mat", "chair", "dumbbells", "bands"],
        dumbbellWeightsKg: [4, 6],
        otherNote: "",
      },
    });
    const resolved = resolveNextSessionForProfile(profile);
    expect(resolved.estimatedDurationMin).toBeLessThanOrEqual(31);
    const main = resolved.queue.filter((item) => item.block === "main");
    expect(main.length).toBeGreaterThanOrEqual(2);
    expect(Math.min(...main.map((item) => item.sets))).toBeGreaterThanOrEqual(2);
  });
});
