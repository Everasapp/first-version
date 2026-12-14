/**
 * EverasFit Adaptive Training Engine — core types (Phase 2B.1).
 * 21 base sessions (7×3 levels) + centralized exercise catalog + deterministic adaptation.
 */

import type { AgeBand, FitnessLevel, GoalId, LifePhase } from "@/src/profile/types";
import type {
  DifficultyFeedback,
  DifficultyLevel,
  EquipmentId,
  ExerciseDefinition,
  MuscleGroup,
  ResolvedExercise,
} from "../types";

export type SessionFocus =
  | "total-body"
  | "lower-body"
  | "upper-body"
  | "core-balance"
  | "functional-endurance"
  | "mobility-recovery";

export type SessionSlotStatus = "draft" | "ready" | "pending_professional_validation";

/** One exercise placement inside a session template (references catalog by id). */
export type SessionExerciseSlot = {
  exerciseId: string;
  block: "warmup" | "main" | "cooldown";
  order: number;
  /** Optional overrides before adaptation engine runs. */
  setsOverride?: number | null;
  repsOverride?: number | null;
  durationSecOverride?: number | null;
  restSecOverride?: number | null;
};

export type TrainingSessionTemplate = {
  id: string;
  level: DifficultyLevel;
  /** 0–6 within the level cycle. */
  index: number;
  slug: string;
  nameIt: string;
  nameEn: string;
  focus: SessionFocus;
  estimatedMinutes: { min: number; max: number };
  primaryMuscles: MuscleGroup[];
  slots: SessionExerciseSlot[];
  /** Recovery guidance for scheduling consecutive hard sessions. */
  recoveryDemand: "low" | "moderate" | "high";
  status: SessionSlotStatus;
  notesForValidation: string;
};

export type AgePriority =
  | "strength"
  | "hypertrophy"
  | "coordination"
  | "endurance"
  | "mobility"
  | "bone_health"
  | "stability"
  | "posture"
  | "balance"
  | "functional_autonomy";

export type AdaptationContext = {
  ageBand: AgeBand;
  lifePhase: LifePhase;
  level: FitnessLevel;
  goals: GoalId[];
  primaryGoal?: GoalId | null;
  equipmentIds: string[];
  dumbbellWeightsKg: number[];
  recentFeedback: DifficultyFeedback | null;
  sessionsCompletedAtLevel: number;
  /** Confirmed progression axis from user (never auto-applied on single feedback). */
  confirmedProgressionAxis?: "reps" | "sets" | "load" | null;
  weeklyFrequency?: number;
  /** Soft target length; volume is trimmed gently when over. */
  preferredSessionMinutes?: number | null;
};

export type AdaptationAdjustments = {
  setsDelta: number;
  repsDelta: number;
  restSecDelta: number;
  preferLowImpact: boolean;
  preferStandingMobility: boolean;
  emphasizeBalance: boolean;
  emphasizeMobility: boolean;
  emphasizeStrength: boolean;
  emphasizeBoneHealth: boolean;
  emphasizePosture: boolean;
  loadScale: number; // 1 = unchanged
  /** Pain: interrupt current exercise — do not suggest continuing with lower load. */
  interruptOnPain: boolean;
  suggestContinueWithLowerLoad: false;
  complementaryExerciseIds: string[];
  notes: string[];
};

export type ProgressionSuggestion = {
  axis: "reps" | "sets" | "load";
  labelIt: string;
  requiresConfirmation: true;
  blocked: boolean;
  blockReason: string | null;
};

export type SessionDurationFit = {
  preferredMinutes: number | null;
  fitsPreferred: boolean;
  alternativeMinutes: number | null;
  noteIt: string | null;
};

export type ResolvedTrainingSession = {
  template: TrainingSessionTemplate;
  queue: ResolvedExercise[];
  adjustments: AdaptationAdjustments;
  requiredEquipment: EquipmentId[];
  optionalAccessories: Array<"water" | "towel">;
  everaIntro: string;
  estimatedDurationMin: number;
  estimatedDurationSec: number;
  durationFit: SessionDurationFit;
  isDevelopmentPreview: boolean;
  progressionSuggestion: ProgressionSuggestion | null;
  validationDisclaimerIt: string;
};

export type RotationAdvanceReason =
  | "completed"
  | "skipped_voluntarily"
  | "archived_incomplete";

export type InterruptedSessionState = {
  level: FitnessLevel;
  sessionIndex: number;
  sessionId: string;
  startedAt: string;
};

/** Catalog fields added for the Adaptive Engine (normalized onto ExerciseDefinition). */
export type EngineExerciseMeta = {
  compatibleLevels: DifficultyLevel[];
  jointImpact: "low" | "moderate" | "high";
  intensity: "easy" | "moderate" | "hard";
  executionMode: "reps" | "timer";
  simplifiedVariantId: string | null;
  advancedVariantId: string | null;
  safetyNotes: string[];
};

export type CatalogExercise = ExerciseDefinition &
  EngineExerciseMeta & {
    standingVariantId?: string | null;
    assetReady?: boolean;
  };
