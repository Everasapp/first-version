/**
 * Advanced 7-session cycle — Fase B.3 (P0/P1 + batch foto 8 esercizi).
 * Main blocks avoid Beginner fillers; warmup/cooldown stay accessible.
 * Status: pending professional validation (development preview).
 */

import type { TrainingSessionTemplate } from "../../types";
import { buildSlots } from "../buildSlots";

const MAIN_VOLUME = {
  setsOverride: 3,
  repsOverride: 10,
  restSecOverride: 45,
} as const;

export const ADVANCED_SESSION_01_TOTAL_BODY_A: TrainingSessionTemplate = {
  id: "advanced-session-01-total-body-a",
  level: "advanced",
  index: 0,
  slug: "total-body-a",
  nameIt: "Total Body A · Avanzato",
  nameEn: "Total Body A · Advanced",
  focus: "total-body",
  estimatedMinutes: { min: 32, max: 45 },
  primaryMuscles: ["gambe", "glutei", "petto", "schiena", "spalle", "core"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-step-touch", "wu-shoulder-circles", "wu-hip-mobility", "wu-arm-mobility"],
    main: [
      "ex-bulgarian-split-squat-assist",
      "ex-pike-pushup",
      "ex-renegade-row-modified",
      "ex-single-leg-rdl-free",
      "ex-single-leg-hip-thrust",
      "ex-arnold-press",
      "ex-dead-bug-full",
    ],
    cooldown: ["cd-chest-open", "cd-quad-stretch", "cd-breathing"],
    mainDefaults: MAIN_VOLUME,
  }),
  recoveryDemand: "high",
  status: "pending_professional_validation",
  notesForValidation:
    "Avanzato A B.3: Bulgarian, pike, renegade modified, SL-RDL free, SL hip thrust, press seduta.",
};

export const ADVANCED_SESSION_02_LOWER_BODY: TrainingSessionTemplate = {
  id: "advanced-session-02-lower-body",
  level: "advanced",
  index: 1,
  slug: "lower-body",
  nameIt: "Gambe e glutei · Avanzato",
  nameEn: "Legs & glutes · Advanced",
  focus: "lower-body",
  estimatedMinutes: { min: 30, max: 42 },
  primaryMuscles: ["gambe", "glutei", "polpacci", "core"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-hip-mobility", "wu-ankle-mobility", "wu-hinge-prep", "wu-step-touch"],
    main: [
      "ex-tempo-squat-bodyweight",
      "ex-bulgarian-split-squat-assist",
      "ex-single-leg-rdl-free",
      "ex-single-leg-hip-thrust",
      "ex-reverse-lunge-bodyweight",
      "ex-glute-bridge-march",
      "ex-suitcase-hold",
    ],
    cooldown: ["cd-quad-stretch", "cd-hamstring-hinge", "cd-figure-four", "cd-breathing"],
    mainDefaults: MAIN_VOLUME,
  }),
  recoveryDemand: "high",
  status: "pending_professional_validation",
  notesForValidation:
    "Avanzato lower B.3: tempo squat, Bulgarian, SL-RDL free, SL hip thrust, affondo BW.",
};

export const ADVANCED_SESSION_03_UPPER_BODY: TrainingSessionTemplate = {
  id: "advanced-session-03-upper-body",
  level: "advanced",
  index: 2,
  slug: "upper-body",
  nameIt: "Upper Body · Avanzato",
  nameEn: "Upper body · Advanced",
  focus: "upper-body",
  estimatedMinutes: { min: 28, max: 40 },
  primaryMuscles: ["petto", "schiena", "spalle", "bicipiti", "core"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-shoulder-circles", "wu-arm-mobility", "wu-step-touch"],
    main: [
      "ex-pike-pushup",
      "ex-renegade-row-modified",
      "ex-arnold-press",
      "ex-pushup-tempo",
      "ex-tricep-kickback",
      "ex-lateral-raise",
      "ex-bird-dog-hold",
    ],
    cooldown: ["cd-chest-open", "cd-upper-trap-stretch", "cd-breathing"],
    mainDefaults: MAIN_VOLUME,
  }),
  recoveryDemand: "moderate",
  status: "pending_professional_validation",
  notesForValidation: "Avanzato upper B.3: pike + renegade + press seduta.",
};

export const ADVANCED_SESSION_04_CORE_BALANCE: TrainingSessionTemplate = {
  id: "advanced-session-04-core-balance",
  level: "advanced",
  index: 3,
  slug: "core-balance",
  nameIt: "Core e stabilità · Avanzato",
  nameEn: "Core & stability · Advanced",
  focus: "core-balance",
  estimatedMinutes: { min: 24, max: 34 },
  primaryMuscles: ["core", "schiena", "glutei"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-hip-mobility", "wu-ankle-mobility", "wu-shoulder-circles"],
    main: [
      { exerciseId: "ex-dead-bug-full", setsOverride: 3, repsOverride: 10, restSecOverride: 35 },
      { exerciseId: "ex-bird-dog-hold", setsOverride: 3, durationSecOverride: 25, restSecOverride: 35 },
      { exerciseId: "ex-side-plank-hip-dip", setsOverride: 2, repsOverride: 8, restSecOverride: 35 },
      { exerciseId: "ex-pallof-press-hold", setsOverride: 3, durationSecOverride: 25, restSecOverride: 35 },
      { exerciseId: "ex-single-leg-balance-reach", setsOverride: 2, durationSecOverride: 30, restSecOverride: 30 },
      { exerciseId: "ex-suitcase-march-bodyweight", setsOverride: 2, repsOverride: 12, restSecOverride: 35 },
    ],
    cooldown: ["cd-gentle-spine-stretch", "cd-breathing"],
  }),
  recoveryDemand: "low",
  status: "pending_professional_validation",
  notesForValidation: "Avanzato core B.3: side plank hip dip al posto della sola tenuta feet.",
};

export const ADVANCED_SESSION_05_TOTAL_BODY_B: TrainingSessionTemplate = {
  id: "advanced-session-05-total-body-b",
  level: "advanced",
  index: 4,
  slug: "total-body-b",
  nameIt: "Total Body B · Avanzato",
  nameEn: "Total Body B · Advanced",
  focus: "total-body",
  estimatedMinutes: { min: 32, max: 45 },
  primaryMuscles: ["gambe", "glutei", "petto", "schiena", "spalle", "core"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-step-touch", "wu-shoulder-circles", "wu-hip-mobility"],
    main: [
      "ex-tempo-squat-bodyweight",
      "ex-single-leg-hip-thrust",
      "ex-pushup-tempo",
      "ex-renegade-row-modified",
      "ex-arnold-press",
      "ex-db-farmer-march",
      "ex-dead-bug-full",
    ],
    cooldown: ["cd-chest-open", "cd-hamstring-hinge", "cd-breathing"],
    mainDefaults: MAIN_VOLUME,
  }),
  recoveryDemand: "high",
  status: "pending_professional_validation",
  notesForValidation: "Total Body B avanzato B.3: tempo squat + SL hip thrust + renegade.",
};

export const ADVANCED_SESSION_06_FUNCTIONAL: TrainingSessionTemplate = {
  id: "advanced-session-06-functional",
  level: "advanced",
  index: 5,
  slug: "functional-endurance",
  nameIt: "Forza funzionale · Avanzato",
  nameEn: "Functional strength · Advanced",
  focus: "functional-endurance",
  estimatedMinutes: { min: 32, max: 45 },
  primaryMuscles: ["gambe", "glutei", "core", "schiena", "petto", "spalle"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-hip-mobility", "wu-shoulder-circles", "wu-step-touch"],
    main: [
      "ex-bulgarian-split-squat-assist",
      "ex-db-farmer-march",
      "ex-pike-pushup",
      "ex-single-leg-rdl-free",
      "ex-pallof-press-hold",
      "ex-side-plank-hip-dip",
      "ex-dead-bug-full",
    ],
    cooldown: ["cd-quad-stretch", "cd-chest-open", "cd-breathing"],
    mainDefaults: { setsOverride: 3, repsOverride: 10, restSecOverride: 40 },
  }),
  recoveryDemand: "high",
  status: "pending_professional_validation",
  notesForValidation: "Funzionale avanzato B.3: Bulgarian, pike, SL-RDL free, hip dip.",
};

export const ADVANCED_SESSION_07_MOBILITY: TrainingSessionTemplate = {
  id: "advanced-session-07-mobility",
  level: "advanced",
  index: 6,
  slug: "mobility-recovery",
  nameIt: "Mobilità attiva · Avanzato",
  nameEn: "Active mobility · Advanced",
  focus: "mobility-recovery",
  estimatedMinutes: { min: 22, max: 32 },
  primaryMuscles: ["mobilita", "core"],
  slots: buildSlots({
    warmup: ["wu-neck-release", "wu-shoulder-circles", "wu-hip-mobility", "wu-ankle-mobility", "wu-step-touch"],
    main: [
      { exerciseId: "ex-cat-cow", setsOverride: 2, durationSecOverride: 45, restSecOverride: 15 },
      { exerciseId: "ex-thoracic-opener", setsOverride: 2, durationSecOverride: 40, restSecOverride: 15 },
      { exerciseId: "ex-thread-the-needle", setsOverride: 2, durationSecOverride: 45, restSecOverride: 15 },
      { exerciseId: "ex-hip-flexor-stretch", setsOverride: 2, durationSecOverride: 40, restSecOverride: 15 },
      { exerciseId: "ex-90-90-hip", setsOverride: 2, durationSecOverride: 45, restSecOverride: 15 },
      { exerciseId: "ex-world-greatest-modified", setsOverride: 2, durationSecOverride: 40, restSecOverride: 20 },
      { exerciseId: "ex-bird-dog-hold", setsOverride: 2, durationSecOverride: 25, restSecOverride: 20 },
      { exerciseId: "ex-single-leg-balance-reach", setsOverride: 2, durationSecOverride: 30, restSecOverride: 15 },
    ],
    cooldown: ["cd-full-body-soft-stretch", "cd-breathing"],
  }),
  recoveryDemand: "low",
  status: "pending_professional_validation",
  notesForValidation: "Mobilità avanzato: thread + 90/90 + bird-dog hold + reach.",
};

export const ADVANCED_SESSIONS: TrainingSessionTemplate[] = [
  ADVANCED_SESSION_01_TOTAL_BODY_A,
  ADVANCED_SESSION_02_LOWER_BODY,
  ADVANCED_SESSION_03_UPPER_BODY,
  ADVANCED_SESSION_04_CORE_BALANCE,
  ADVANCED_SESSION_05_TOTAL_BODY_B,
  ADVANCED_SESSION_06_FUNCTIONAL,
  ADVANCED_SESSION_07_MOBILITY,
];

export function getAdvancedSessionByIndex(index: number): TrainingSessionTemplate {
  const normalized = ((index % 7) + 7) % 7;
  return ADVANCED_SESSIONS[normalized]!;
}
