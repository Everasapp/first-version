import { DEFAULT_PREFERRED_TIME } from "./labels";
import {
  activeScheduleSlots,
  deriveWeeklyFrequency,
  expandWeekSchedule,
} from "./schedule";
import type { UserProfile } from "./types";
import { PROFILE_SCHEMA_VERSION } from "./types";

export function createLocalId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyProfileDraft(): Omit<
  UserProfile,
  "id" | "createdAt" | "updatedAt"
> & { id?: string } {
  const schedule = expandWeekSchedule([
    {
      dayOfWeek: 0,
      preferredTime: DEFAULT_PREFERRED_TIME,
      sessionsOnDay: 1,
      secondaryPreferredTime: null,
    },
    {
      dayOfWeek: 2,
      preferredTime: DEFAULT_PREFERRED_TIME,
      sessionsOnDay: 1,
      secondaryPreferredTime: null,
    },
    {
      dayOfWeek: 4,
      preferredTime: DEFAULT_PREFERRED_TIME,
      sessionsOnDay: 1,
      secondaryPreferredTime: null,
    },
  ]);
  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    name: "",
    email: "",
    newsletterOptIn: false,
    ageBand: "50+",
    level: "beginner",
    declaredLevel: null,
    weeklyFrequency: 3,
    customDaysPerWeek: null,
    schedule,
    equipment: {
      items: ["mat", "chair"],
      dumbbellWeightsKg: [],
      otherNote: "",
    },
    goals: ["wellbeing"],
    primaryGoal: "wellbeing",
    heightCm: null,
    weightKg: null,
    preferredSessionMinutes: 30,
    lifePhase: null,
    nextSessionIndexByLevel: {
      beginner: 0,
      intermediate: 0,
      advanced: 0,
    },
    interruptedSession: null,
  };
}

export function finalizeProfile(
  draft: Omit<UserProfile, "id" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: string;
  },
  now = new Date(),
): UserProfile {
  const iso = now.toISOString();
  const schedule = expandWeekSchedule(draft.schedule).map((slot) => ({
    dayOfWeek: slot.dayOfWeek,
    preferredTime: slot.preferredTime,
    sessionsOnDay: (slot.sessionsOnDay === 2
      ? 2
      : slot.sessionsOnDay === 0
        ? 0
        : 1) as 0 | 1 | 2,
    secondaryPreferredTime:
      slot.sessionsOnDay === 2 ? slot.secondaryPreferredTime ?? "19:30" : null,
  }));
  const derived = deriveWeeklyFrequency(schedule);

  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    id: draft.id ?? createLocalId(),
    name: draft.name.trim(),
    email: (draft.email ?? "").trim().toLowerCase(),
    newsletterOptIn: Boolean(draft.newsletterOptIn),
    ageBand: draft.ageBand,
    level: draft.level,
    declaredLevel: draft.declaredLevel ?? draft.level,
    weeklyFrequency: derived.weeklyFrequency,
    customDaysPerWeek: derived.customDaysPerWeek,
    schedule,
    equipment: {
      items: [...draft.equipment.items],
      dumbbellWeightsKg: [...draft.equipment.dumbbellWeightsKg].sort((a, b) => a - b),
      otherNote: draft.equipment.otherNote.trim(),
    },
    goals: [...draft.goals],
    primaryGoal:
      draft.primaryGoal && draft.goals.includes(draft.primaryGoal)
        ? draft.primaryGoal
        : draft.goals[0] ?? null,
    heightCm:
      typeof draft.heightCm === "number" && draft.heightCm > 0 ? draft.heightCm : null,
    weightKg:
      typeof draft.weightKg === "number" && draft.weightKg > 0 ? draft.weightKg : null,
    preferredSessionMinutes: draft.preferredSessionMinutes ?? null,
    lifePhase: draft.lifePhase ?? null,
    nextSessionIndexByLevel: { ...draft.nextSessionIndexByLevel },
    interruptedSession: draft.interruptedSession ?? null,
    createdAt: draft.createdAt ?? iso,
    updatedAt: iso,
  };
}

/** Weekdays used by legacy TBB settings bridge. */
export function scheduledWeekdays(profile: UserProfile) {
  return activeScheduleSlots(profile.schedule).map((slot) => slot.dayOfWeek);
}
