import { describe, expect, it } from "vitest";
import { resolveNextSessionForProfile } from "../index";
import { createEmptyProfileDraft, finalizeProfile } from "@/src/profile/defaults";
import type { UserProfile } from "@/src/profile/types";
import { estimateSessionDurationMin } from "../duration";

function profile(overrides: Partial<UserProfile>): UserProfile {
  const draft = createEmptyProfileDraft();
  return finalizeProfile({ ...draft, ...overrides });
}

describe("training personalization", () => {
  it("builds different session templates for beginner vs advanced", () => {
    const beginner = resolveNextSessionForProfile(
      profile({ level: "beginner", goals: ["wellbeing"], primaryGoal: "wellbeing" }),
    );
    const advanced = resolveNextSessionForProfile(
      profile({
        level: "advanced",
        goals: ["strength", "muscle"],
        primaryGoal: "strength",
      }),
    );
    expect(beginner.template.level).toBe("beginner");
    expect(advanced.template.level).toBe("advanced");
    expect(beginner.template.id).not.toBe(advanced.template.id);
  });

  it("keeps estimated duration near preferred session minutes", () => {
    const resolved = resolveNextSessionForProfile(
      profile({
        level: "intermediate",
        preferredSessionMinutes: 20,
        goals: ["tone"],
        primaryGoal: "tone",
      }),
    );
    expect(resolved.estimatedDurationMin).toBeLessThanOrEqual(21);
    expect(resolved.durationFit.fitsPreferred).toBe(true);
    expect(estimateSessionDurationMin(resolved.queue)).toBe(
      resolved.estimatedDurationMin,
    );
  });

  it("proposes an alternative when a safe short session cannot fit", () => {
    const resolved = resolveNextSessionForProfile(
      profile({
        level: "advanced",
        preferredSessionMinutes: 20,
        goals: ["strength", "muscle"],
        primaryGoal: "strength",
        equipment: {
          items: ["mat", "dumbbells"],
          dumbbellWeightsKg: [4, 5],
          otherNote: "",
        },
      }),
    );
    if (!resolved.durationFit.fitsPreferred) {
      expect(resolved.durationFit.alternativeMinutes).toBeGreaterThanOrEqual(20);
      expect(resolved.durationFit.noteIt).toMatch(/proponiamo|minuti/i);
    } else {
      expect(resolved.estimatedDurationMin).toBeLessThanOrEqual(21);
    }
  });
});
