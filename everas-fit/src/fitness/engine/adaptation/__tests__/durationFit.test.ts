import { describe, expect, it } from "vitest";
import { resolveNextSessionForProfile } from "../../index";
import { createEmptyProfileDraft, finalizeProfile } from "@/src/profile/defaults";

describe("durationFit", () => {
  it("fits a 20-minute preference for intermediate profiles without dropping warmups", () => {
    const profile = finalizeProfile({
      ...createEmptyProfileDraft(),
      level: "intermediate",
      declaredLevel: "intermediate",
      preferredSessionMinutes: 20,
      goals: ["tone"],
      primaryGoal: "tone",
    });
    const resolved = resolveNextSessionForProfile(profile);
    const warmupIds = resolved.queue
      .filter((item) => item.block === "warmup")
      .map((item) => item.definition.id);
    expect(warmupIds).toEqual([
      "wu-march-place",
      "wu-step-touch",
      "wu-shoulder-circles",
      "wu-hip-mobility",
      "wu-arm-mobility",
    ]);
    // Prefer coherent duration when possible; otherwise surface a longer alternative.
    if (resolved.durationFit.fitsPreferred) {
      expect(resolved.estimatedDurationMin).toBeLessThanOrEqual(21);
    } else {
      expect(resolved.durationFit.alternativeMinutes).toBeGreaterThanOrEqual(20);
      expect(resolved.estimatedDurationMin).toBeGreaterThan(21);
    }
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
