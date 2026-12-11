/**
 * Local user profile (Phase 2A).
 * Schema is versioned for future Supabase migration without email auth in this phase.
 */

export const PROFILE_SCHEMA_VERSION = 3 as const;

export type AgeBand = "18-29" | "30-39" | "40-49" | "50+";

export type FitnessLevel = "beginner" | "intermediate" | "advanced";

/**
 * Optional life-phase signal for training priorities only (not medical).
 * Stored locally; user may clear anytime.
 */
export type LifePhase =
  | "premenopause"
  | "perimenopause"
  | "menopause_post"
  | "prefer_not_to_say"
  | null;

/** Days per week with training (1–7) or custom count. */
export type WeeklyFrequencyChoice = 1 | 2 | 3 | 4 | 5 | 6 | 7 | "custom";

/** Monday=0 … Sunday=6 (aligned with Italian week UI). */
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type EquipmentId =
  | "none"
  | "mat"
  | "chair"
  | "dumbbells"
  | "bands"
  | "other";

export type GoalId =
  | "tone"
  | "strength"
  | "mobility"
  | "endurance"
  | "balance"
  | "wellbeing";

/**
 * One day in the weekly grid (prefer storing all 7 days).
 * `sessionsOnDay` 0 = riposo, 1 = una sessione, 2 = due sessioni (max 14/settimana).
 * Second slot is complementary / Beginner mobility (does not advance the 7-session cycle).
 */
export type DaySchedule = {
  dayOfWeek: WeekdayIndex;
  preferredTime: string; // HH:mm — primary (ignored when sessionsOnDay === 0)
  sessionsOnDay: 0 | 1 | 2;
  /** Independent time for the optional second (mobility) session. */
  secondaryPreferredTime: string | null;
};

export type UserEquipment = {
  items: EquipmentId[];
  dumbbellWeightsKg: number[];
  otherNote: string;
};

/** Reserved for Phase 2B+ session rotation (not driven in 2A). */
export type LevelSessionCursor = {
  beginner: number;
  intermediate: number;
  advanced: number;
};

export type InterruptedWorkoutPointer = {
  level: FitnessLevel;
  sessionIndex: number;
  sessionId: string;
  startedAt: string;
  /** primary advances cycle; secondary_mobility does not. */
  sessionKind: "primary" | "secondary_mobility";
};

export type UserProfile = {
  schemaVersion: typeof PROFILE_SCHEMA_VERSION;
  id: string;
  name: string;
  /** Contact email (also synced to D1 leads for future newsletter). */
  email: string;
  /** Explicit opt-in for EverasFit newsletter / product updates. */
  newsletterOptIn: boolean;
  ageBand: AgeBand;
  level: FitnessLevel;
  /** Optional; never inferred from ageBand alone. */
  lifePhase: LifePhase;
  weeklyFrequency: WeeklyFrequencyChoice;
  customDaysPerWeek: number | null;
  schedule: DaySchedule[];
  equipment: UserEquipment;
  goals: GoalId[];
  /** Next session index 0–6 per level (cyclic rotation). */
  nextSessionIndexByLevel: LevelSessionCursor;
  /** Resume pointer for an interrupted guided session (Phase 2B). */
  interruptedSession: InterruptedWorkoutPointer | null;
  createdAt: string;
  updatedAt: string;
};

export type ProfileExportBundle = {
  kind: "everasfit-profile-export";
  exportedAt: string;
  profile: UserProfile;
  workoutHistory?: unknown;
};
