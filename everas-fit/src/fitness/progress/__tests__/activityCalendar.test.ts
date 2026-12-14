import { describe, expect, it } from "vitest";
import {
  buildActivityMonth,
  buildDayDetail,
  buildMonthGrid,
  mondayIndex,
} from "../activityCalendar";
import type { WorkoutSessionRecord } from "../../types";
import type { WalkSessionRecord } from "@/src/walk/types";
import type { DaySchedule } from "@/src/profile/types";

const schedule: DaySchedule[] = [
  { dayOfWeek: 0, preferredTime: "18:00", sessionsOnDay: 1, secondaryPreferredTime: null },
  { dayOfWeek: 1, preferredTime: "18:00", sessionsOnDay: 1, secondaryPreferredTime: null },
  { dayOfWeek: 2, preferredTime: "18:00", sessionsOnDay: 0, secondaryPreferredTime: null },
  { dayOfWeek: 3, preferredTime: "18:00", sessionsOnDay: 1, secondaryPreferredTime: null },
  { dayOfWeek: 4, preferredTime: "18:00", sessionsOnDay: 1, secondaryPreferredTime: null },
  { dayOfWeek: 5, preferredTime: "18:00", sessionsOnDay: 0, secondaryPreferredTime: null },
  { dayOfWeek: 6, preferredTime: "18:00", sessionsOnDay: 0, secondaryPreferredTime: null },
];

describe("activity calendar", () => {
  it("builds Monday-first month grid", () => {
    // Dec 2026 starts on Tuesday → one Monday pad
    const grid = buildMonthGrid(2026, 11, new Date("2026-12-14T12:00:00"));
    expect(grid).toHaveLength(42);
    expect(mondayIndex(new Date("2026-12-14T12:00:00"))).toBe(0); // Monday
  });

  it("shows workout + walk icons same day without confusing planned rest", () => {
    const history: WorkoutSessionRecord[] = [
      {
        id: "s1",
        programId: "p",
        programWeek: 1,
        startedAt: "2026-12-14T08:00:00.000Z",
        endedAt: "2026-12-14T08:40:00.000Z",
        durationSec: 2400,
        completionPercent: 100,
        interruptedForPain: false,
        overallFeedback: "ok",
        exercises: [
          {
            exerciseId: "ex-chair-squat",
            plannedSets: 2,
            completedSets: 2,
            plannedReps: 10,
            actualReps: [10, 10],
            loadKg: null,
            skipped: false,
            feedback: null,
            notes: null,
          },
        ],
        sessionName: "Total Body",
        sessionKind: "primary",
      },
    ];
    const walks: WalkSessionRecord[] = [
      {
        id: "w1",
        startedAt: "2026-12-14T17:00:00.000Z",
        endedAt: "2026-12-14T17:25:00.000Z",
        durationSec: 1500,
        steps: 3200,
        distanceMeters: 2200,
        distanceSource: "gps",
        caloriesKcal: 110,
        averageSpeedMps: 1.46,
        motionInterrupted: false,
        gpsUnavailable: false,
      },
    ];

    const { days, summary } = buildActivityMonth({
      year: 2026,
      monthIndex: 11,
      history,
      walks,
      schedule,
      today: new Date("2026-12-14T12:00:00"),
    });

    const day = days.find((d) => d.dateKey === "2026-12-14");
    expect(day?.workoutsCompleted).toBe(1);
    expect(day?.walksCompleted).toBe(1);
    expect(day?.plannedWorkout).toBe(true);
    expect(summary.workoutsCompleted).toBe(1);
    expect(summary.walksCompleted).toBe(1);
    expect(summary.totalSteps).toBe(3200);

    const detail = buildDayDetail({
      dateKey: "2026-12-14",
      history,
      walks,
    });
    expect(detail.workouts).toHaveLength(1);
    expect(detail.walks).toHaveLength(1);
    expect(detail.walks[0]?.steps).toBe(3200);
    expect(detail.workouts[0]?.status).toBe("completed");
  });

  it("shows partial and pending separately from completed", () => {
    const history: WorkoutSessionRecord[] = [
      {
        id: "partial-1",
        programId: "p",
        programWeek: 1,
        startedAt: "2026-12-14T08:00:00.000Z",
        endedAt: "2026-12-14T08:10:00.000Z",
        durationSec: 600,
        completionPercent: 30,
        interruptedForPain: false,
        overallFeedback: null,
        status: "partial",
        exercises: [],
      },
    ];
    const walks: WalkSessionRecord[] = [
      {
        id: "pending-w",
        startedAt: "2026-12-14T17:00:00.000Z",
        endedAt: "2026-12-14T17:05:00.000Z",
        durationSec: 300,
        steps: 400,
        distanceMeters: null,
        distanceSource: "unavailable",
        caloriesKcal: null,
        averageSpeedMps: null,
        motionInterrupted: true,
        gpsUnavailable: true,
        status: "in_progress",
      },
    ];
    const { days } = buildActivityMonth({
      year: 2026,
      monthIndex: 11,
      history,
      walks,
      schedule,
      today: new Date("2026-12-14T12:00:00"),
    });
    const day = days.find((d) => d.dateKey === "2026-12-14");
    expect(day?.workoutsPartial).toBe(1);
    expect(day?.workoutsCompleted).toBe(0);
    expect(day?.walksPending).toBe(1);
  });

  it("marks planned rest without treating it as completed activity", () => {
    const { days } = buildActivityMonth({
      year: 2026,
      monthIndex: 11,
      history: [],
      walks: [],
      schedule,
      today: new Date("2026-12-16T12:00:00"), // Wednesday
    });
    const wed = days.find((d) => d.dateKey === "2026-12-16");
    expect(wed?.plannedRest).toBe(true);
    expect(wed?.workoutsCompleted).toBe(0);
    expect(wed?.walksCompleted).toBe(0);
  });
});
