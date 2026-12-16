import { describe, expect, it } from "vitest";
import { resolveTrainingSession } from "../adaptation/apply";
import { adaptationContextFromProfile } from "../context";
import {
  ADVANCED_SESSIONS,
  BEGINNER_SESSIONS,
  getSessionTemplateForLevel,
  INTERMEDIATE_SESSIONS,
  planUpcomingWorkouts,
} from "../index";
// ADVANCED_SESSIONS used by B.3 difficulty guards
import type { UserProfile } from "@/src/profile/types";
import { expandWeekSchedule } from "@/src/profile/schedule";

function stubProfile(
  level: UserProfile["level"],
  ageBand: UserProfile["ageBand"],
): UserProfile {
  return {
    schemaVersion: 4,
    id: "test-intermediate",
    name: "Test",
    email: "test@example.com",
    newsletterOptIn: false,
    ageBand,
    level,
    declaredLevel: level,
    lifePhase: null,
    heightCm: null,
    weightKg: null,
    preferredSessionMinutes: 30,
    weeklyFrequency: 3,
    customDaysPerWeek: null,
    schedule: expandWeekSchedule([
      { dayOfWeek: 0, sessionsOnDay: 1, preferredTime: "09:00", secondaryPreferredTime: null },
      { dayOfWeek: 2, sessionsOnDay: 1, preferredTime: "09:00", secondaryPreferredTime: null },
      { dayOfWeek: 4, sessionsOnDay: 1, preferredTime: "09:00", secondaryPreferredTime: null },
    ]),
    equipment: {
      items: ["chair", "mat", "dumbbells"],
      dumbbellWeightsKg: [2, 4],
      otherNote: "",
    },
    goals: ["strength"],
    primaryGoal: "strength",
    nextSessionIndexByLevel: { beginner: 0, intermediate: 0, advanced: 0 },
    interruptedSession: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("Intermediate / Advanced cycles", () => {
  it("exposes seven intermediate sessions distinct from beginner", () => {
    expect(INTERMEDIATE_SESSIONS).toHaveLength(7);
    expect(ADVANCED_SESSIONS).toHaveLength(7);
    expect(INTERMEDIATE_SESSIONS.map((s) => s.id).join(",")).not.toEqual(
      BEGINNER_SESSIONS.map((s) => s.id).join(","),
    );
    expect(INTERMEDIATE_SESSIONS[0]!.nameIt).toContain("Intermedio");
  });

  it("routes level to the correct cycle", () => {
    expect(getSessionTemplateForLevel("beginner", 0).level).toBe("beginner");
    expect(getSessionTemplateForLevel("intermediate", 0).level).toBe("intermediate");
    expect(getSessionTemplateForLevel("advanced", 0).level).toBe("advanced");
    expect(getSessionTemplateForLevel("intermediate", 0).id).not.toBe(
      getSessionTemplateForLevel("beginner", 0).id,
    );
  });

  it("plans intermediate workouts from intermediate templates", () => {
    const profile = stubProfile("intermediate", "18-29");
    const planned = planUpcomingWorkouts(profile, 1);
    expect(planned[0]?.kind).toBe("session");
    if (planned[0]?.kind === "session") {
      expect(planned[0].template.level).toBe("intermediate");
      expect(planned[0].template.nameIt).toContain("Intermedio");
    }
  });

  it("substitutes woodchop for Pallof when bands are missing", () => {
    const withBands = resolveTrainingSession(
      getSessionTemplateForLevel("intermediate", 3),
      adaptationContextFromProfile({
        ...stubProfile("intermediate", "40-49"),
        preferredSessionMinutes: 45,
        equipment: {
          items: ["chair", "mat", "dumbbells", "bands"],
          dumbbellWeightsKg: [2],
          otherNote: "",
        },
      }),
    );
    const withoutBands = resolveTrainingSession(
      getSessionTemplateForLevel("intermediate", 3),
      adaptationContextFromProfile({
        ...stubProfile("intermediate", "40-49"),
        preferredSessionMinutes: 45,
        equipment: {
          items: ["chair", "mat", "dumbbells"],
          dumbbellWeightsKg: [2],
          otherNote: "",
        },
      }),
    );
    expect(
      withBands.queue.some((q) => q.definition.id === "ex-pallof-press-hold"),
    ).toBe(true);
    expect(
      withoutBands.queue.some((q) => q.definition.id === "ex-pallof-press-hold"),
    ).toBe(false);
    expect(
      withoutBands.queue.some((q) => q.definition.id === "ex-standing-woodchop-light"),
    ).toBe(true);
  });

  it("uses distinct intermediate exercises vs beginner total-body A", () => {
    const beginnerIds = resolveTrainingSession(
      getSessionTemplateForLevel("beginner", 0),
      adaptationContextFromProfile({
        ...stubProfile("beginner", "50+"),
        preferredSessionMinutes: 45,
      }),
    ).queue.map((q) => q.definition.id);
    const intermediateIds = resolveTrainingSession(
      getSessionTemplateForLevel("intermediate", 0),
      adaptationContextFromProfile({
        ...stubProfile("intermediate", "18-29"),
        preferredSessionMinutes: 45,
      }),
    ).queue.map((q) => q.definition.id);
    expect(intermediateIds).toContain("ex-squat-touch-chair");
    expect(intermediateIds).toContain("ex-incline-pushup-counter");
    expect(beginnerIds).not.toContain("ex-squat-touch-chair");
  });

  it("resolves higher main-set volume for intermediate vs beginner", () => {
    const beginner = resolveTrainingSession(
      getSessionTemplateForLevel("beginner", 0),
      adaptationContextFromProfile({
        ...stubProfile("beginner", "50+"),
        preferredSessionMinutes: 45,
      }),
    );
    const intermediate = resolveTrainingSession(
      getSessionTemplateForLevel("intermediate", 0),
      adaptationContextFromProfile({
        ...stubProfile("intermediate", "18-29"),
        preferredSessionMinutes: 45,
      }),
    );
    const avg = (xs: number[]) =>
      xs.reduce((a, b) => a + b, 0) / Math.max(xs.length, 1);
    const beginnerMainSets = beginner.queue.filter((q) => q.block === "main").map((q) => q.sets);
    const intermediateMainSets = intermediate.queue
      .filter((q) => q.block === "main")
      .map((q) => q.sets);
    expect(avg(intermediateMainSets)).toBeGreaterThan(avg(beginnerMainSets));
    expect(intermediate.template.nameIt).not.toEqual(beginner.template.nameIt);
  });

  it("uses Advanced bodyweight progressions when dumbbells are missing", () => {
    const resolved = resolveTrainingSession(
      getSessionTemplateForLevel("advanced", 0),
      adaptationContextFromProfile({
        ...stubProfile("advanced", "40-49"),
        preferredSessionMinutes: 45,
        equipment: {
          items: ["chair", "mat"],
          dumbbellWeightsKg: [],
          otherNote: "",
        },
      }),
    );
    const mainIds = resolved.queue
      .filter((q) => q.block === "main")
      .map((q) => q.definition.id);
    expect(mainIds).toContain("ex-bulgarian-split-squat-assist");
    expect(mainIds).toContain("ex-pike-pushup");
    expect(mainIds).toContain("ex-single-leg-rdl-free");
    expect(mainIds).toContain("ex-db-row-tempo-bw");
    expect(mainIds).not.toContain("ex-db-row-bodyweight");
    expect(mainIds).not.toContain("ex-sit-to-stand");
    expect(mainIds).not.toContain("ex-wall-pushup");
  });

  it("uses bird-dog hold for Advanced Pallof when bands are missing", () => {
    const resolved = resolveTrainingSession(
      getSessionTemplateForLevel("advanced", 3),
      adaptationContextFromProfile({
        ...stubProfile("advanced", "40-49"),
        preferredSessionMinutes: 45,
        equipment: {
          items: ["chair", "mat", "dumbbells"],
          dumbbellWeightsKg: [4],
          otherNote: "",
        },
      }),
    );
    const mainIds = resolved.queue
      .filter((q) => q.block === "main")
      .map((q) => q.definition.id);
    expect(mainIds).not.toContain("ex-pallof-press-hold");
    expect(mainIds).toContain("ex-bird-dog-hold");
    expect(mainIds).not.toContain("ex-standing-woodchop-light");
  });

  it("keeps at least two main sets when fitting Advanced to 30 minutes", () => {
    const resolved = resolveTrainingSession(
      getSessionTemplateForLevel("advanced", 0),
      adaptationContextFromProfile({
        ...stubProfile("advanced", "30-39"),
        preferredSessionMinutes: 30,
        equipment: {
          items: ["chair", "mat", "dumbbells", "bands"],
          dumbbellWeightsKg: [4, 6],
          otherNote: "",
        },
      }),
    );
    const main = resolved.queue.filter((q) => q.block === "main");
    expect(main.length).toBeGreaterThanOrEqual(2);
    const minSets = Math.min(...main.map((q) => q.sets));
    // Prefer dropping exercises over collapsing everything to 1 set.
    expect(minSets).toBeGreaterThanOrEqual(2);
  });

  it("does not put sit-to-stand or soft-balance in Advanced main templates", () => {
    for (const template of ADVANCED_SESSIONS) {
      const mainIds = template.slots
        .filter((s) => s.block === "main")
        .map((s) => s.exerciseId);
      expect(mainIds).not.toContain("ex-sit-to-stand");
      expect(mainIds).not.toContain("ex-chair-squat");
      expect(mainIds).not.toContain("ex-wall-pushup");
      expect(mainIds).not.toContain("ex-dead-bug-easy");
      expect(mainIds).not.toContain("ex-side-plank-knees");
      expect(mainIds).not.toContain("ex-soft-balance-sway");
      expect(mainIds).not.toContain("ex-pelvic-tilt");
      expect(mainIds).not.toContain("ex-seated-posture-scapular");
      expect(mainIds).not.toContain("ex-single-leg-balance-support");
    }
  });
});
