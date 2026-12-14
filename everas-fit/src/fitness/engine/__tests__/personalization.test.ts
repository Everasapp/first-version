import { describe, expect, it } from "vitest";
import { resolveNextSessionForProfile } from "../index";
import { createEmptyProfileDraft, finalizeProfile } from "@/src/profile/defaults";
import type { UserProfile } from "@/src/profile/types";
import { fitQueueToPreferredMinutes } from "../adaptation/apply";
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

  it("trims volume toward preferred session minutes", () => {
    const resolved = resolveNextSessionForProfile(
      profile({
        level: "intermediate",
        preferredSessionMinutes: 20,
        goals: ["tone"],
        primaryGoal: "tone",
      }),
    );
    const fitted = fitQueueToPreferredMinutes(resolved.queue, 20);
    expect(estimateSessionDurationMin(fitted)).toBeLessThanOrEqual(
      estimateSessionDurationMin(resolved.queue) + 1,
    );
  });
});
