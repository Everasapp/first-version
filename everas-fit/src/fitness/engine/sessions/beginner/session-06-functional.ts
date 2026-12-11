import type { TrainingSessionTemplate } from "../../types";
import { buildSlots } from "../buildSlots";

/** Session 6 — Forza funzionale e resistenza. */
export const BEGINNER_SESSION_06_FUNCTIONAL: TrainingSessionTemplate = {
  id: "beginner-session-06-functional",
  level: "beginner",
  index: 5,
  slug: "functional-endurance",
  nameIt: "Forza funzionale e resistenza",
  nameEn: "Functional strength & endurance",
  focus: "functional-endurance",
  estimatedMinutes: { min: 24, max: 35 },
  primaryMuscles: ["gambe", "glutei", "core", "schiena", "petto"],
  slots: buildSlots({
    warmup: [
      "wu-march-place",
      "wu-hip-mobility",
      "wu-shoulder-circles",
      "wu-step-touch",
    ],
    main: [
      "ex-sit-to-stand",
      "ex-wall-pushup",
      "ex-glute-bridge",
      "ex-suitcase-hold",
      "ex-low-step-up",
      "ex-dead-bug-easy",
      "ex-standing-woodchop-light",
    ],
    cooldown: ["cd-quad-stretch", "cd-chest-open", "cd-breathing"],
  }),
  recoveryDemand: "moderate",
  status: "pending_professional_validation",
  notesForValidation:
    "Anteprima 2B.2. Step-up solo su gradino basso stabile; altrimenti sit-to-stand.",
};
