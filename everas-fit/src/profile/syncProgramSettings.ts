import { patchProgramSettings, readProgramSettings } from "@/src/fitness/storage";
import type { WeekdayKey } from "@/src/fitness/types";
import { countWeeklySessions } from "./schedule";
import { scheduledWeekdays } from "./defaults";
import type { UserProfile } from "./types";

/**
 * Align Total Body Beginner local settings with the user profile schedule.
 */
export function syncProgramSettingsFromProfile(profile: UserProfile) {
  const current = readProgramSettings();
  const weekdays = scheduledWeekdays(profile).map((day) => day as WeekdayKey);
  const sessionsPerWeek = Math.min(14, Math.max(1, countWeeklySessions(profile.schedule)));
  const firstActive = profile.schedule.find((slot) => slot.sessionsOnDay > 0);
  const scheduledTime = firstActive?.preferredTime ?? current.scheduledTime;
  const useDumbbells = profile.equipment.items.includes("dumbbells");
  const dumbbellKg =
    profile.equipment.dumbbellWeightsKg[0] ?? current.dumbbellKg;

  patchProgramSettings({
    ...current,
    weekdays: weekdays.length > 0 ? weekdays : current.weekdays,
    sessionsPerWeek,
    scheduledTime,
    useDumbbells,
    dumbbellKg: useDumbbells ? dumbbellKg : current.dumbbellKg,
  });
}
