/**
 * Intermediate 7-session cycle — denser volume than Beginner, same focus rotation.
 * Uses existing catalog exercises with higher sets/reps and shorter rest.
 * Status: pending professional validation (development preview).
 */

import type { TrainingSessionTemplate } from "../../types";
import { buildSlots } from "../buildSlots";

const MAIN_VOLUME = {
  setsOverride: 2,
  repsOverride: 10,
  restSecOverride: 50,
} as const;

export const INTERMEDIATE_SESSION_01_TOTAL_BODY_A: TrainingSessionTemplate = {
  id: "intermediate-session-01-total-body-a",
  level: "intermediate",
  index: 0,
  slug: "total-body-a",
  nameIt: "Total Body A · Intermedio",
  nameEn: "Total Body A · Intermediate",
  focus: "total-body",
  estimatedMinutes: { min: 30, max: 42 },
  primaryMuscles: ["gambe", "glutei", "petto", "schiena", "spalle", "core", "polpacci"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-step-touch", "wu-shoulder-circles", "wu-hip-mobility", "wu-arm-mobility"],
    main: [
      "ex-sit-to-stand",
      "ex-knee-pushup",
      "ex-db-row",
      "ex-glute-bridge",
      "ex-lateral-raise",
      "ex-calf-raise-support",
      "ex-dead-bug-easy",
      "ex-standing-woodchop-light",
    ],
    cooldown: ["cd-chest-open", "cd-quad-stretch", "cd-breathing"],
    mainDefaults: MAIN_VOLUME,
  }),
  recoveryDemand: "moderate",
  status: "pending_professional_validation",
  notesForValidation:
    "Ciclo Intermedio 2C. Volume 2×10, densità maggiore del Beginner. Validazione professionale obbligatoria.",
};

export const INTERMEDIATE_SESSION_02_LOWER_BODY: TrainingSessionTemplate = {
  id: "intermediate-session-02-lower-body",
  level: "intermediate",
  index: 1,
  slug: "lower-body",
  nameIt: "Gambe e glutei · Intermedio",
  nameEn: "Legs & glutes · Intermediate",
  focus: "lower-body",
  estimatedMinutes: { min: 28, max: 40 },
  primaryMuscles: ["gambe", "glutei", "polpacci", "core"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-hip-mobility", "wu-ankle-mobility", "wu-hinge-prep", "wu-step-touch"],
    main: [
      "ex-low-step-up",
      "ex-assisted-split-squat",
      "ex-standing-hip-hinge",
      "ex-glute-bridge",
      "ex-seated-leg-extension",
      "ex-side-lying-abduction",
      "ex-calf-raise-support",
      "ex-suitcase-hold",
    ],
    cooldown: ["cd-quad-stretch", "cd-hamstring-hinge", "cd-figure-four", "cd-breathing"],
    mainDefaults: { setsOverride: 3, repsOverride: 10, restSecOverride: 55 },
  }),
  recoveryDemand: "high",
  status: "pending_professional_validation",
  notesForValidation: "Intermedio lower: step-up, split squat assistito e hinge. Gradino basso stabile obbligatorio.",
};

export const INTERMEDIATE_SESSION_03_UPPER_BODY: TrainingSessionTemplate = {
  id: "intermediate-session-03-upper-body",
  level: "intermediate",
  index: 2,
  slug: "upper-body",
  nameIt: "Upper Body · Intermedio",
  nameEn: "Upper body · Intermediate",
  focus: "upper-body",
  estimatedMinutes: { min: 28, max: 38 },
  primaryMuscles: ["petto", "schiena", "spalle", "bicipiti", "core"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-shoulder-circles", "wu-arm-mobility", "wu-step-touch"],
    main: [
      "ex-knee-pushup",
      "ex-db-row",
      "ex-half-kneeling-db-press",
      "ex-tricep-kickback",
      "ex-db-curl",
      "ex-lateral-raise",
      "ex-scapular-retraction",
      "ex-db-farmer-march",
    ],
    cooldown: ["cd-chest-open", "cd-upper-trap-stretch", "cd-breathing"],
    mainDefaults: MAIN_VOLUME,
  }),
  recoveryDemand: "moderate",
  status: "pending_professional_validation",
  notesForValidation: "Intermedio upper: half-kneeling press + row + kickback + farmer march.",
};

export const INTERMEDIATE_SESSION_04_CORE_BALANCE: TrainingSessionTemplate = {
  id: "intermediate-session-04-core-balance",
  level: "intermediate",
  index: 3,
  slug: "core-balance",
  nameIt: "Core e stabilità · Intermedio",
  nameEn: "Core & stability · Intermediate",
  focus: "core-balance",
  estimatedMinutes: { min: 24, max: 34 },
  primaryMuscles: ["core", "schiena", "glutei"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-hip-mobility", "wu-ankle-mobility", "wu-shoulder-circles"],
    main: [
      { exerciseId: "ex-dead-bug-easy", setsOverride: 3, repsOverride: 10, restSecOverride: 40 },
      { exerciseId: "ex-bird-dog", setsOverride: 3, repsOverride: 10, restSecOverride: 40 },
      { exerciseId: "ex-side-plank-knees", setsOverride: 2, durationSecOverride: 30, restSecOverride: 40 },
      { exerciseId: "ex-single-leg-balance-support", setsOverride: 2, durationSecOverride: 35, restSecOverride: 35 },
      { exerciseId: "ex-seated-posture-scapular", setsOverride: 2, repsOverride: 12, restSecOverride: 35 },
      { exerciseId: "ex-pelvic-tilt", setsOverride: 2, repsOverride: 12, restSecOverride: 30 },
      { exerciseId: "ex-standing-woodchop-light", setsOverride: 2, repsOverride: 10, restSecOverride: 45 },
    ],
    cooldown: ["cd-gentle-spine-stretch", "cd-breathing"],
  }),
  recoveryDemand: "low",
  status: "pending_professional_validation",
  notesForValidation: "Intermedio core: hold più lunghi e woodchop. Validare plank ginocchia.",
};

export const INTERMEDIATE_SESSION_05_TOTAL_BODY_B: TrainingSessionTemplate = {
  id: "intermediate-session-05-total-body-b",
  level: "intermediate",
  index: 4,
  slug: "total-body-b",
  nameIt: "Total Body B · Intermedio",
  nameEn: "Total Body B · Intermediate",
  focus: "total-body",
  estimatedMinutes: { min: 30, max: 42 },
  primaryMuscles: ["gambe", "glutei", "petto", "schiena", "spalle", "bicipiti", "core"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-step-touch", "wu-shoulder-circles", "wu-hip-mobility"],
    main: [
      "ex-low-step-up",
      "ex-glute-bridge",
      "ex-knee-pushup",
      "ex-db-row",
      "ex-lateral-raise",
      "ex-db-curl",
      "ex-bird-dog",
      "ex-seated-leg-extension",
    ],
    cooldown: ["cd-chest-open", "cd-hamstring-hinge", "cd-breathing"],
    mainDefaults: MAIN_VOLUME,
  }),
  recoveryDemand: "moderate",
  status: "pending_professional_validation",
  notesForValidation: "Total Body B intermedio distinto da A (step-up, row, bird dog).",
};

export const INTERMEDIATE_SESSION_06_FUNCTIONAL: TrainingSessionTemplate = {
  id: "intermediate-session-06-functional",
  level: "intermediate",
  index: 5,
  slug: "functional-endurance",
  nameIt: "Forza funzionale · Intermedio",
  nameEn: "Functional strength · Intermediate",
  focus: "functional-endurance",
  estimatedMinutes: { min: 30, max: 42 },
  primaryMuscles: ["gambe", "glutei", "core", "schiena", "petto", "spalle"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-hip-mobility", "wu-shoulder-circles", "wu-step-touch"],
    main: [
      "ex-sit-to-stand",
      "ex-low-step-up",
      "ex-knee-pushup",
      "ex-db-farmer-march",
      "ex-standing-woodchop-light",
      "ex-glute-bridge",
      "ex-dead-bug-easy",
      "ex-standing-hip-hinge",
    ],
    cooldown: ["cd-quad-stretch", "cd-chest-open", "cd-breathing"],
    mainDefaults: { setsOverride: 2, repsOverride: 12, restSecOverride: 40 },
  }),
  recoveryDemand: "high",
  status: "pending_professional_validation",
  notesForValidation: "Densità funzionale intermedio: recuperi più corti (40s).",
};

export const INTERMEDIATE_SESSION_07_MOBILITY: TrainingSessionTemplate = {
  id: "intermediate-session-07-mobility",
  level: "intermediate",
  index: 6,
  slug: "mobility-recovery",
  nameIt: "Mobilità attiva · Intermedio",
  nameEn: "Active mobility · Intermediate",
  focus: "mobility-recovery",
  estimatedMinutes: { min: 22, max: 32 },
  primaryMuscles: ["mobilita", "core"],
  slots: buildSlots({
    warmup: ["wu-neck-release", "wu-shoulder-circles", "wu-hip-mobility", "wu-ankle-mobility", "wu-step-touch"],
    main: [
      { exerciseId: "ex-cat-cow", setsOverride: 2, durationSecOverride: 45, restSecOverride: 20 },
      { exerciseId: "ex-thoracic-opener", setsOverride: 2, durationSecOverride: 40, restSecOverride: 20 },
      { exerciseId: "ex-hip-flexor-stretch", setsOverride: 2, durationSecOverride: 40, restSecOverride: 20 },
      { exerciseId: "ex-world-greatest-modified", setsOverride: 2, durationSecOverride: 40, restSecOverride: 25 },
      { exerciseId: "ex-soft-balance-sway", setsOverride: 2, durationSecOverride: 40, restSecOverride: 20 },
      { exerciseId: "ex-ankle-circles-seated", setsOverride: 2, durationSecOverride: 35, restSecOverride: 15 },
    ],
    cooldown: ["cd-full-body-soft-stretch", "cd-breathing"],
  }),
  recoveryDemand: "low",
  status: "pending_professional_validation",
  notesForValidation: "Mobilità intermedio: hold un po' più lunghi; non è sessione di forza.",
};

export const INTERMEDIATE_SESSIONS: TrainingSessionTemplate[] = [
  INTERMEDIATE_SESSION_01_TOTAL_BODY_A,
  INTERMEDIATE_SESSION_02_LOWER_BODY,
  INTERMEDIATE_SESSION_03_UPPER_BODY,
  INTERMEDIATE_SESSION_04_CORE_BALANCE,
  INTERMEDIATE_SESSION_05_TOTAL_BODY_B,
  INTERMEDIATE_SESSION_06_FUNCTIONAL,
  INTERMEDIATE_SESSION_07_MOBILITY,
];

export function getIntermediateSessionByIndex(index: number): TrainingSessionTemplate {
  const normalized = ((index % 7) + 7) % 7;
  return INTERMEDIATE_SESSIONS[normalized]!;
}
