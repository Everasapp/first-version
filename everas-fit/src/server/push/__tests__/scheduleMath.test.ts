import { describe, expect, it } from "vitest";
import {
  findDueReminder,
  localClock,
  normalizeLeads,
  parseHm,
  subtractLeadMinutes,
} from "../scheduleMath";

describe("scheduleMath", () => {
  it("parses HH:mm and subtracts lead minutes", () => {
    expect(parseHm("18:30")).toEqual({ h: 18, m: 30 });
    expect(subtractLeadMinutes("18:30", 15)).toEqual({
      h: 18,
      m: 15,
      wrapped: false,
    });
    expect(subtractLeadMinutes("00:10", 15)?.wrapped).toBe(true);
  });

  it("always keeps on-time lead 0", () => {
    expect(normalizeLeads([15, 30])).toEqual([0, 15, 30]);
  });

  it("resolves Europe/Rome local clock", () => {
    const winter = new Date("2026-01-15T17:30:00.000Z"); // 18:30 CET
    const clock = localClock(winter, "Europe/Rome");
    expect(clock.hour).toBe(18);
    expect(clock.minute).toBe(30);
    expect(clock.weekdayMon0).toBe(3); // Thursday
  });

  it("fires due reminder on training day and skips rest / completed / duplicates", () => {
    const now = new Date("2026-01-15T17:30:00.000Z"); // Thu 18:30 Rome
    const schedule = [
      { d: 3, t: "18:30", k: "primary" as const },
      { d: 4, t: "18:30", k: "primary" as const },
    ];

    const due = findDueReminder({
      schedule,
      leads: [0, 15],
      timeZone: "Europe/Rome",
      now,
      workoutLabel: "Total Body A — Intermedio",
      completedPrimary: null,
      completedSecondary: null,
      lastSentKey: null,
    });
    expect(due?.key).toBe("2026-01-15|primary|0|18:30");
    expect(due?.title).toContain("allenarti");
    expect(due?.body).toContain("Total Body A");

    const completed = findDueReminder({
      schedule,
      leads: [0],
      timeZone: "Europe/Rome",
      now,
      workoutLabel: "Total Body A — Intermedio",
      completedPrimary: "2026-01-15",
      completedSecondary: null,
      lastSentKey: null,
    });
    expect(completed).toBeNull();

    const restDay = findDueReminder({
      schedule: [{ d: 0, t: "18:30", k: "primary" }],
      leads: [0],
      timeZone: "Europe/Rome",
      now,
      workoutLabel: "",
      completedPrimary: null,
      completedSecondary: null,
      lastSentKey: null,
    });
    expect(restDay).toBeNull();

    const dup = findDueReminder({
      schedule,
      leads: [0],
      timeZone: "Europe/Rome",
      now,
      workoutLabel: "X",
      completedPrimary: null,
      completedSecondary: null,
      lastSentKey: "2026-01-15|primary|0|18:30",
    });
    expect(dup).toBeNull();
  });

  it("fires early lead 15 minutes before", () => {
    const now = new Date("2026-01-15T17:15:00.000Z"); // Thu 18:15 Rome
    const due = findDueReminder({
      schedule: [{ d: 3, t: "18:30", k: "primary" }],
      leads: [0, 15],
      timeZone: "Europe/Rome",
      now,
      workoutLabel: "Total Body A — Intermedio",
      completedPrimary: null,
      completedSecondary: null,
      lastSentKey: null,
    });
    expect(due?.lead).toBe(15);
    expect(due?.body).toContain("Tra 15 minuti");
  });
});
