import { afterEach, describe, expect, it } from "vitest";
import {
  REMINDER_PREFS_KEY,
  readReminderPrefs,
  writeReminderPrefs,
} from "@/src/lib/notifications/reminderPrefs";

describe("reminderPrefs", () => {
  afterEach(() => {
    window.localStorage.removeItem(REMINDER_PREFS_KEY);
  });

  it("defaults to disabled with on-time lead", () => {
    expect(readReminderPrefs()).toEqual({ enabled: false, leadMinutes: [0] });
  });

  it("persists preference and lead options including on-time", () => {
    writeReminderPrefs({ enabled: true, leadMinutes: [10, 30] });
    expect(readReminderPrefs()).toEqual({
      enabled: true,
      leadMinutes: [0, 10, 30],
    });
  });
});
