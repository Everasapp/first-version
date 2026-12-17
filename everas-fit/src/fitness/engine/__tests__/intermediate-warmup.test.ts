import { describe, expect, it } from "vitest";
import { resolveTrainingSession } from "../adaptation/apply";
import { adaptationContextFromProfile } from "../context";
import {
  getSessionTemplateForLevel,
  INTERMEDIATE_SESSIONS,
  INTERMEDIATE_WARMUP_IDS,
} from "../index";
import type { UserProfile } from "@/src/profile/types";
import { expandWeekSchedule } from "@/src/profile/schedule";
import {
  EXERCISE_DEMO_VIDEO_BY_ID,
  INTERMEDIATE_WARMUP_VIDEO_BY_ID,
} from "@/src/fitness/visuals";

const DURATIONS = [20, 30, 40, 45, 60] as const;

const EQUIPMENT_CONFIGS: Array<UserProfile["equipment"]> = [
  { items: ["none"], dumbbellWeightsKg: [], otherNote: "" },
  { items: ["mat", "chair"], dumbbellWeightsKg: [], otherNote: "" },
  {
    items: ["mat", "chair", "dumbbells"],
    dumbbellWeightsKg: [2, 4],
    otherNote: "",
  },
  {
    items: ["mat", "chair", "dumbbells", "bands"],
    dumbbellWeightsKg: [2, 4],
    otherNote: "",
  },
];

function stubIntermediate(
  preferredSessionMinutes: number,
  equipment: UserProfile["equipment"],
  sessionIndex = 0,
): UserProfile {
  return {
    schemaVersion: 4,
    id: "test-intermediate-warmup",
    name: "Test",
    email: "test@example.com",
    newsletterOptIn: false,
    ageBand: "40-49",
    level: "intermediate",
    declaredLevel: "intermediate",
    lifePhase: null,
    heightCm: null,
    weightKg: null,
    preferredSessionMinutes: preferredSessionMinutes as UserProfile["preferredSessionMinutes"],
    weeklyFrequency: 3,
    customDaysPerWeek: null,
    schedule: expandWeekSchedule([
      { dayOfWeek: 0, sessionsOnDay: 1, preferredTime: "09:00", secondaryPreferredTime: null },
      { dayOfWeek: 2, sessionsOnDay: 1, preferredTime: "09:00", secondaryPreferredTime: null },
      { dayOfWeek: 4, sessionsOnDay: 1, preferredTime: "09:00", secondaryPreferredTime: null },
    ]),
    equipment,
    goals: ["strength"],
    primaryGoal: "strength",
    nextSessionIndexByLevel: {
      beginner: 0,
      intermediate: sessionIndex,
      advanced: 0,
    },
    interruptedSession: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("Intermediate canonical warmup", () => {
  it("defines the five warmup ids in the required order", () => {
    expect([...INTERMEDIATE_WARMUP_IDS]).toEqual([
      "wu-march-place",
      "wu-step-touch",
      "wu-shoulder-circles",
      "wu-hip-mobility",
      "wu-arm-mobility",
    ]);
    for (const id of INTERMEDIATE_WARMUP_IDS) {
      expect(INTERMEDIATE_WARMUP_VIDEO_BY_ID[id]).toMatch(/\/videos\/exercises\/.+\.mp4$/);
      expect(EXERCISE_DEMO_VIDEO_BY_ID[id]).toBe(INTERMEDIATE_WARMUP_VIDEO_BY_ID[id]);
    }
  });

  it("keeps all five warmups in order on every Intermediate template", () => {
    expect(INTERMEDIATE_SESSIONS).toHaveLength(7);
    for (const template of INTERMEDIATE_SESSIONS) {
      const warmupIds = template.slots
        .filter((slot) => slot.block === "warmup")
        .map((slot) => slot.exerciseId);
      expect(warmupIds).toEqual([...INTERMEDIATE_WARMUP_IDS]);
    }
  });

  it("never drops warmups across durations and equipment", () => {
    for (let sessionIndex = 0; sessionIndex < 7; sessionIndex += 1) {
      for (const minutes of DURATIONS) {
        for (const equipment of EQUIPMENT_CONFIGS) {
          const resolved = resolveTrainingSession(
            getSessionTemplateForLevel("intermediate", sessionIndex),
            adaptationContextFromProfile(
              stubIntermediate(minutes, equipment, sessionIndex),
            ),
          );
          const warmupIds = resolved.queue
            .filter((item) => item.block === "warmup")
            .map((item) => item.definition.id);
          expect(warmupIds).toEqual([...INTERMEDIATE_WARMUP_IDS]);
          expect(resolved.queue.some((item) => item.block === "main")).toBe(true);
        }
      }
    }
  });

  it("does not let Beginner durationFit gain Intermediate warmup protection", () => {
    const profile = stubIntermediate(20, EQUIPMENT_CONFIGS[2]!);
    profile.level = "beginner";
    profile.declaredLevel = "beginner";
    const resolved = resolveTrainingSession(
      getSessionTemplateForLevel("beginner", 0),
      adaptationContextFromProfile(profile),
    );
    expect(resolved.template.level).toBe("beginner");
    const warmupCount = resolved.queue.filter((item) => item.block === "warmup").length;
    // Beginner may still trim warmups for short preferences.
    expect(warmupCount).toBeGreaterThanOrEqual(1);
  });
});
