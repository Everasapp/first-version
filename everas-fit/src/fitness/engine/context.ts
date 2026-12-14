import type { UserProfile } from "@/src/profile/types";
import { countWeeklySessions, expandWeekSchedule } from "@/src/profile/schedule";
import type { DifficultyFeedback } from "../types";
import type { AdaptationContext } from "./types";

export function adaptationContextFromProfile(
  profile: UserProfile,
  options?: {
    recentFeedback?: DifficultyFeedback | null;
    sessionsCompletedAtLevel?: number;
    confirmedProgressionAxis?: AdaptationContext["confirmedProgressionAxis"];
  },
): AdaptationContext {
  return {
    ageBand: profile.ageBand,
    lifePhase: profile.lifePhase,
    level: profile.level,
    goals: profile.goals,
    primaryGoal: profile.primaryGoal,
    equipmentIds: profile.equipment.items,
    dumbbellWeightsKg: profile.equipment.dumbbellWeightsKg,
    recentFeedback: options?.recentFeedback ?? null,
    sessionsCompletedAtLevel: options?.sessionsCompletedAtLevel ?? 0,
    confirmedProgressionAxis: options?.confirmedProgressionAxis ?? null,
    weeklyFrequency: countWeeklySessions(expandWeekSchedule(profile.schedule)),
    preferredSessionMinutes: profile.preferredSessionMinutes,
  };
}
