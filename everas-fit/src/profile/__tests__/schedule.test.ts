import { describe, expect, it } from "vitest";
import {
  countTrainingDays,
  countWeeklySessions,
  deriveWeeklyFrequency,
  everaFrequencyAdvice,
  expandWeekSchedule,
  setDaySessionsOnSchedule,
} from "../schedule";
import { normalizeDraftSchedule, validateSchedule } from "../validation";
import { createEmptyProfileDraft } from "../defaults";

describe("frequency schedule redesign", () => {
  it("allows 1–14 weekly sessions via 0/1/2 per day", () => {
    let week = expandWeekSchedule([]);
    expect(countWeeklySessions(week)).toBe(0);

    week = setDaySessionsOnSchedule(week, 0, 2);
    week = setDaySessionsOnSchedule(week, 2, 1);
    week = setDaySessionsOnSchedule(week, 4, 2);
    expect(countTrainingDays(week)).toBe(3);
    expect(countWeeklySessions(week)).toBe(5);

    for (let d = 0; d < 7; d += 1) {
      week = setDaySessionsOnSchedule(week, d as 0 | 1 | 2 | 3 | 4 | 5 | 6, 2);
    }
    expect(countWeeklySessions(week)).toBe(14);
    expect(validateSchedule({ ...createEmptyProfileDraft(), schedule: week })).toBeNull();
  });

  it("rejects zero sessions and migrates legacy sparse schedules", () => {
    const empty = expandWeekSchedule([]);
    expect(
      validateSchedule({ ...createEmptyProfileDraft(), schedule: empty }),
    ).toMatch(/almeno 1 sessione/i);

    const legacy = normalizeDraftSchedule({
      ...createEmptyProfileDraft(),
      schedule: [
        {
          dayOfWeek: 1,
          preferredTime: "17:00",
          sessionsOnDay: 1,
          secondaryPreferredTime: null,
        },
      ],
    });
    expect(legacy.schedule).toHaveLength(7);
    expect(countWeeklySessions(legacy.schedule)).toBe(1);
    expect(deriveWeeklyFrequency(legacy.schedule).weeklyFrequency).toBe(1);
  });

  it("gives beginner dual-session advice without using age alone", () => {
    const week = setDaySessionsOnSchedule(expandWeekSchedule([]), 0, 2);
    const tips = everaFrequencyAdvice(week, "beginner");
    expect(tips.some((t) => /leggera|mobilità/i.test(t))).toBe(true);
  });
});
