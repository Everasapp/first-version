import { describe, expect, it } from "vitest";
import { estimateSessionDurationMin } from "../duration";
import { planSecondaryMobilitySlot, planUpcomingWorkouts } from "../schedule";
import { peekSessionSequence, advanceSessionCursor } from "../rotation";
import { BEGINNER_SESSIONS } from "../sessions/beginner";
import { resolveTrainingSession } from "../adaptation/apply";
import { computeAdaptations, suggestProgression } from "../adaptation/rules";
import type { AdaptationContext } from "../types";
import type { DaySchedule, UserProfile, WeekdayIndex } from "@/src/profile/types";
import {
  countWeeklySessions,
  expandWeekSchedule,
} from "@/src/profile/schedule";

function daysSchedule(days: number, dual = false): DaySchedule[] {
  const slots: DaySchedule[] = [];
  for (let i = 0; i < days; i += 1) {
    slots.push({
      dayOfWeek: i as WeekdayIndex,
      preferredTime: "08:00",
      sessionsOnDay: dual ? 2 : 1,
      secondaryPreferredTime: dual ? "18:00" : null,
    });
  }
  return expandWeekSchedule(slots);
}

function baseContext(over: Partial<AdaptationContext> = {}): AdaptationContext {
  return {
    ageBand: "30-39",
    lifePhase: null,
    level: "beginner",
    goals: ["strength"],
    equipmentIds: ["mat", "chair", "dumbbells"],
    dumbbellWeightsKg: [1, 2],
    recentFeedback: null,
    sessionsCompletedAtLevel: 2,
    weeklyFrequency: 3,
    ...over,
  };
}

function baseProfile(over: Partial<UserProfile> = {}): UserProfile {
  const weeklyFrequency = over.weeklyFrequency ?? 5;
  const dayCount =
    typeof over.weeklyFrequency === "number"
      ? over.weeklyFrequency
      : weeklyFrequency === "custom"
        ? (over.customDaysPerWeek ?? 3)
        : typeof weeklyFrequency === "number"
          ? weeklyFrequency
          : 3;
  const { schedule: scheduleOver, ...rest } = over;
  return {
    schemaVersion: 4,
    id: "test",
    name: "Marina",
    email: "marina@example.com",
    newsletterOptIn: false,
    ageBand: "50+",
    level: "beginner",
    declaredLevel: "beginner",
    lifePhase: "menopause_post",
    heightCm: null,
    weightKg: null,
    preferredSessionMinutes: 30,
    weeklyFrequency: weeklyFrequency as UserProfile["weeklyFrequency"],
    customDaysPerWeek: null,
    equipment: { items: ["mat", "chair"], dumbbellWeightsKg: [], otherNote: "" },
    goals: ["balance", "mobility"],
    primaryGoal: "mobility",
    nextSessionIndexByLevel: { beginner: 0, intermediate: 0, advanced: 0 },
    interruptedSession: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...rest,
    schedule: scheduleOver ?? daysSchedule(dayCount),
  };
}

describe("Beginner Adaptive Engine 2B.2", () => {
  it("exposes seven beginner sessions", () => {
    expect(BEGINNER_SESSIONS).toHaveLength(7);
    expect(BEGINNER_SESSIONS.map((s) => s.nameIt)).toEqual([
      "Total Body A",
      "Gambe e glutei",
      "Upper Body",
      "Core, postura ed equilibrio",
      "Total Body B",
      "Forza funzionale e resistenza",
      "Mobilità e recupero attivo",
    ]);
  });

  it("session 2 uses seated leg extension instead of sit-to-stand", () => {
    const ids = BEGINNER_SESSIONS[1]!.slots.map((s) => s.exerciseId);
    expect(ids).toContain("ex-seated-leg-extension");
    expect(ids).not.toContain("ex-sit-to-stand");
    expect(ids).toContain("ex-chair-squat");
  });

  it("session 5 differs from session 1", () => {
    const a = BEGINNER_SESSIONS[0]!.slots.map((s) => s.exerciseId).join(",");
    const b = BEGINNER_SESSIONS[4]!.slots.map((s) => s.exerciseId).join(",");
    expect(a).not.toEqual(b);
    expect(BEGINNER_SESSIONS[4]!.slots.map((s) => s.exerciseId)).toContain(
      "ex-sit-to-stand",
    );
    expect(BEGINNER_SESSIONS[4]!.slots.map((s) => s.exerciseId)).toContain(
      "ex-bird-dog",
    );
  });

  it("rotates cyclically for 2–5 days/week", () => {
    for (const freq of [2, 3, 4, 5]) {
      const seq = peekSessionSequence(0, freq * 4);
      expect(seq[0]).toBe(0);
      expect(seq.every((i) => i >= 0 && i <= 6)).toBe(true);
      expect(seq.length).toBe(freq * 4);
    }
  });

  it("advances cursor past session 7 back to 1", () => {
    let cursor = { beginner: 6, intermediate: 0, advanced: 0 };
    cursor = advanceSessionCursor(cursor, "beginner", "completed");
    expect(cursor.beginner).toBe(0);
  });

  it("inserts recovery overlays at high frequency without losing cycle position", () => {
    const plan = planUpcomingWorkouts(baseProfile({ weeklyFrequency: 5 }));
    const overlays = plan.filter((day) => day.kind === "recovery_overlay");
    const sessions = plan.filter((day) => day.kind === "session");
    expect(plan.length).toBeGreaterThanOrEqual(5);
    expect(sessions.length).toBeGreaterThan(0);
    for (const overlay of overlays) {
      expect(overlay.advancesCursor).toBe(false);
    }
  });

  it("computes concrete duration from queue content", () => {
    const resolved = resolveTrainingSession(BEGINNER_SESSIONS[0]!, baseContext());
    expect(resolved.estimatedDurationMin).toBeGreaterThan(15);
    expect(resolved.estimatedDurationMin).toBeLessThan(55);
    expect(estimateSessionDurationMin(resolved.queue)).toBe(
      resolved.estimatedDurationMin,
    );
  });

  it("adds balance complement for 50+ priorities", () => {
    const resolved = resolveTrainingSession(
      BEGINNER_SESSIONS[0]!,
      baseContext({ ageBand: "50+", lifePhase: "menopause_post", goals: ["balance"] }),
    );
    const ids = resolved.queue.map((item) => item.definition.id);
    expect(ids).toContain("ex-single-leg-balance-support");
  });

  it("uses standing mobility track without mat", () => {
    const resolved = resolveTrainingSession(
      BEGINNER_SESSIONS[6]!,
      baseContext({ equipmentIds: ["chair"], ageBand: "50+" }),
    );
    const ids = resolved.queue.map((item) => item.definition.id);
    expect(ids).toContain("ex-seated-cat-cow");
    expect(ids).not.toContain("ex-cat-cow");
    expect(ids).toContain("cd-breathing");
  });

  it("does not auto-progress on too_easy without confirmation", () => {
    const suggestion = suggestProgression(
      baseContext({ recentFeedback: "too_easy" }),
    );
    expect(suggestion?.requiresConfirmation).toBe(true);
    expect(suggestion?.blocked).toBe(false);

    const adaptations = computeAdaptations(
      baseContext({ recentFeedback: "too_easy" }),
    );
    expect(adaptations.setsDelta).toBe(0);
    expect(adaptations.repsDelta).toBe(0);
  });

  it("blocks progression suggestion on pain and never suggests lower-load continue", () => {
    const adaptations = computeAdaptations(baseContext({ recentFeedback: "pain" }));
    expect(adaptations.interruptOnPain).toBe(true);
    expect(adaptations.suggestContinueWithLowerLoad).toBe(false);

    const suggestion = suggestProgression(baseContext({ recentFeedback: "pain" }));
    expect(suggestion?.blocked).toBe(true);
  });

  it("supports 1 and 7 day weekly planning without losing cycle index on overlays", () => {
    const one = planUpcomingWorkouts(baseProfile({ weeklyFrequency: 1 }));
    expect(one).toHaveLength(1);
    expect(one[0]?.kind).toBe("session");

    const seven = planUpcomingWorkouts(baseProfile({ weeklyFrequency: 7 }));
    expect(seven.length).toBeGreaterThanOrEqual(7);
    const overlays = seven.filter((day) => day.kind === "recovery_overlay");
    for (const day of overlays) {
      expect(day.advancesCursor).toBe(false);
    }
  });

  it("wraps rotation from session 7 to session 1", () => {
    const next = advanceSessionCursor(
      { beginner: 6, intermediate: 0, advanced: 0 },
      "beginner",
      "completed",
    );
    expect(next.beginner).toBe(0);
  });

  it("counts up to 14 weekly sessions with dual days and keeps secondary non-advancing", () => {
    const schedule = daysSchedule(7, true);
    expect(countWeeklySessions(schedule)).toBe(14);
    const profile = baseProfile({ weeklyFrequency: 7, schedule });
    const secondary = planSecondaryMobilitySlot(profile);
    expect(secondary.advancesCursor).toBe(false);
    expect(secondary.slot).toBe("secondary_mobility");
    const plan = planUpcomingWorkouts(profile);
    expect(plan.some((day) => day.kind === "session")).toBe(true);
  });
});

describe("Week schedule helpers", () => {
  it("expands sparse legacy schedules to a full week", () => {
    const week = expandWeekSchedule([
      {
        dayOfWeek: 0,
        preferredTime: "08:00",
        sessionsOnDay: 2,
        secondaryPreferredTime: "18:00",
      },
    ]);
    expect(week).toHaveLength(7);
    expect(week[0]?.sessionsOnDay).toBe(2);
    expect(week[1]?.sessionsOnDay).toBe(0);
    expect(countWeeklySessions(week)).toBe(2);
  });
});
