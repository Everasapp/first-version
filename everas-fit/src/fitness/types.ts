/** Fitness Engine types — local MVP, shaped for future Supabase migration. */

export type MuscleGroup =
  | "gambe"
  | "glutei"
  | "petto"
  | "schiena"
  | "spalle"
  | "bicipiti"
  | "core"
  | "polpacci"
  | "mobilita"
  | "cardio-leggero";

export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export type EquipmentId =
  | "none"
  | "chair"
  | "wall"
  | "dumbbells"
  | "mat"
  | "support"
  | "bands"
  | "other";

export type ExercisePhaseRole = "warmup" | "main" | "cooldown";

export type {
  BodyFocus,
  ExerciseImageKey,
  ExerciseVisualCategory,
} from "./visuals";

import type {
  BodyFocus,
  ExerciseImageKey,
  ExerciseVisualCategory,
} from "./visuals";
import type { LateralityProtocol } from "./laterality";

export type ExerciseDefinition = {
  id: string;
  nameIt: string;
  nameEn: string;
  description: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  difficulty: DifficultyLevel;
  equipment: EquipmentId[];
  noEquipmentVariantId: string | null;
  startingPosition: string;
  executionSteps: string[];
  breathing: string;
  commonMistakes: string[];
  motorLimitations: string[];
  /** Catalog defaults — overridden by program/progression/user prefs. */
  defaultSets: number;
  defaultReps: number | null;
  defaultDurationSec: number | null;
  tempo: string;
  defaultRestSec: number;
  everaCue: string;
  /** Stable key used to resolve local visual assets. */
  imageKey: ExerciseImageKey;
  /** Resolved path under /public (kept for convenience / future CMS). */
  imagePath: string;
  /**
   * Optional muted looping demo video under /public.
   * UI may gate playback by level (e.g. Intermediate warmups only).
   */
  videoSrc?: string | null;
  visualCategory: ExerciseVisualCategory;
  bodyFocus: BodyFocus;
  phaseRole: ExercisePhaseRole;
  /** Suggested dumbbell load range in kg; null if bodyweight. */
  suggestedLoadKg: { min: number; max: number } | null;
  /** Seconds per spoken rep during guided counting (slow for over-50 beginner). */
  secondsPerRep: number;
  /** Adaptive Engine metadata (defaults applied if omitted in legacy entries). */
  compatibleLevels?: DifficultyLevel[];
  jointImpact?: "low" | "moderate" | "high";
  intensity?: "easy" | "moderate" | "hard";
  executionMode?: "reps" | "timer";
  simplifiedVariantId?: string | null;
  advancedVariantId?: string | null;
  /** Floor → standing/seated alternative for users who avoid the mat. */
  standingVariantId?: string | null;
  safetyNotes?: string[];
  /** False when official photo is still missing (development preview). */
  assetReady?: boolean;
  /**
   * Laterality protocol. If omitted, resolved from centralized map in `laterality.ts`.
   * unilateral_sequential = full bout per side; live flow uses immediate side change.
   */
  laterality?: LateralityProtocol;
  /** Legacy mid-side pause metadata (hands-free flow uses 0). */
  sideSwitchSec?: number | null;
  /** Spoken/UI labels for sequential sides. */
  sideLabels?: { first: string; second: string } | null;
};

export type ProgramExerciseRef = {
  exerciseId: string;
  order: number;
  enabled: boolean;
};

export type ProgressionBand = {
  weekFrom: number;
  weekTo: number;
  sets: number;
  repsMin: number;
  repsMax: number;
};

export type ProgramDefinition = {
  id: string;
  slug: string;
  nameIt: string;
  nameEn: string;
  audience: string;
  level: DifficultyLevel;
  weeksTotal: number;
  estimatedMinutes: number;
  warmupExerciseIds: string[];
  mainExerciseIds: string[];
  cooldownExerciseIds: string[];
  progression: ProgressionBand[];
  disclaimer: string;
};

export type WeekdayKey = 0 | 1 | 2 | 3 | 4 | 5 | 6; // Mon=0 … Sun=6

export type UserProgramSettings = {
  programId: string;
  startDate: string; // ISO date YYYY-MM-DD
  weekdays: WeekdayKey[];
  scheduledTime: string; // HH:mm
  sessionsPerWeek: number;
  dumbbellKg: number;
  useDumbbells: boolean;
  setsOverride: number | null;
  repsOverride: number | null;
  restSec: number;
  tempoNote: string;
  /** Ordered main block; can diverge from catalog defaults. */
  mainExercises: ProgramExerciseRef[];
  warmupExerciseIds: string[];
  cooldownExerciseIds: string[];
  safetyClearedAt: string | null;
  updatedAt: string;
};

export type DifficultyFeedback = "ok" | "too_easy" | "too_hard" | "pain";

/** Post-session overall difficulty (UI labels in Italian). */
export type SessionDifficultyRating =
  | "too_easy"
  | "just_right"
  | "challenging"
  | "too_hard";

/** Per-side work within a set (Phase A laterality). Absent on pre-migration history. */
export type SessionSideLog = {
  setIndex: number;
  side: "right" | "left";
  labelIt: string;
  completed: boolean;
  skipped: boolean;
  /** Reps completed on this side (null for timer holds). */
  actualReps: number | null;
  /** Seconds held/completed on this side (null for pure rep work). */
  durationSecCompleted: number | null;
};

export type SessionExerciseLog = {
  exerciseId: string;
  plannedSets: number;
  completedSets: number;
  plannedReps: number | null;
  /**
   * Per-set guided targets (not manual measurements).
   * Timer-counted reps are never treated as user-confirmed values.
   */
  actualReps: number[];
  loadKg: number | null;
  skipped: boolean;
  feedback: DifficultyFeedback | null;
  notes: string | null;
  /** Optional; missing on legacy records — Progress must not invent sides. */
  sides?: SessionSideLog[];
  /** Optional cumulative hold seconds across sides/sets (legacy may omit). */
  durationSecCompleted?: number | null;
  /** False when the set advanced automatically from the guided timer. */
  repsMeasured?: boolean;
};

export type WorkoutSessionRecord = {
  id: string;
  programId: string;
  programWeek: number;
  sessionName?: string;
  sessionIndex?: number | null;
  sessionKind?: "primary" | "secondary_mobility";
  advancesCursor?: boolean;
  startedAt: string;
  endedAt: string;
  durationSec: number;
  exercises: SessionExerciseLog[];
  completionPercent: number;
  overallFeedback: DifficultyFeedback | null;
  difficultyRating?: SessionDifficultyRating | null;
  problematicExerciseIds?: string[];
  interruptedForPain: boolean;
  /**
   * in_progress / partial do not advance the personalized program.
   * Missing status = completed (legacy records).
   */
  status?: "in_progress" | "partial" | "completed";
};

export type SessionPhase =
  | "idle"
  | "prep"
  | "welcome"
  | "exercise_intro"
  | "exercise_explain"
  | "countdown"
  | "active_reps"
  | "active_hold"
  | "side_switch"
  | "confirm_reps"
  | "rest"
  | "adjust"
  | "pain"
  | "feedback"
  | "summary";

export type SessionPrepMeta = {
  sessionName: string;
  sessionNumber: number;
  levelLabel: string;
  estimatedMinutes: number;
  muscleGroups: string[];
  requiredEquipment: string[];
  optionalAccessories: string[];
  suggestedLoads: string[];
  equipmentAlternatives: string[];
  everaIntro: string;
  sessionKind: "primary" | "secondary_mobility";
  advancesCursor: boolean;
  sessionIndex: number | null;
  disclaimer: string | null;
};

export type SessionBlock = "warmup" | "main" | "cooldown";

export type ResolvedExercise = {
  definition: ExerciseDefinition;
  block: SessionBlock;
  sets: number;
  reps: number | null;
  durationSec: number | null;
  restSec: number;
  loadKg: number | null;
};

export type LiveSessionState = {
  phase: SessionPhase;
  paused: boolean;
  block: SessionBlock;
  exerciseIndex: number;
  setIndex: number; // 0-based
  spokenRep: number; // last counted by Evera
  confirmedReps: number | null;
  countdownValue: number;
  restRemainingSec: number;
  holdRemainingSec: number;
  /**
   * Per-side hold duration for continuous unilateral timers.
   * 0 when not in a continuous unilateral hold.
   */
  holdPerSideSec: number;
  /** Seconds remaining in side-switch pause (reps-only sequential). */
  sideSwitchRemainingSec: number;
  /** 0-based side index within unilateral sequential bout. */
  sideIndex: number;
  /** 1 = single bout; 2 = sequential sides. */
  sidesTotal: number;
  message: string;
  queue: ResolvedExercise[];
  logs: SessionExerciseLog[];
  startedAt: string | null;
  interruptedForPain: boolean;
  prep: SessionPrepMeta | null;
  /** Set when entering feedback; persisted after user rates the session. */
  pendingRecord: WorkoutSessionRecord | null;
  /** Last announced block transition (equipment callout). */
  announcedBlock: SessionBlock | null;
  /** Stable id for progressive upsert into workout history. */
  sessionRecordId: string | null;
  /** Active workout seconds excluding pause / browser-closed gaps. */
  activeElapsedSec: number;
  /** Epoch ms of last active tick (null when paused / hidden). */
  lastActiveTickAt: number | null;
};
