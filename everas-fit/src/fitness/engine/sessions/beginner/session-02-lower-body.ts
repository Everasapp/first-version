import type { TrainingSessionTemplate } from "../../types";
import { buildSlots } from "../buildSlots";

/**
 * Session 2 — Gambe e glutei.
 * Chair squat kept; sit-to-stand replaced by seated leg extension (quad focus).
 * Hinge prep + standing hip hinge share the same image (identical hinge position).
 */
export const BEGINNER_SESSION_02_LOWER_BODY: TrainingSessionTemplate = {
  id: "beginner-session-02-lower-body",
  level: "beginner",
  index: 1,
  slug: "lower-body",
  nameIt: "Gambe e glutei",
  nameEn: "Legs & glutes",
  focus: "lower-body",
  estimatedMinutes: { min: 22, max: 34 },
  primaryMuscles: ["gambe", "glutei", "polpacci"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-hip-mobility", "wu-ankle-mobility", "wu-hinge-prep"],
    main: [
      "ex-chair-squat",
      "ex-glute-bridge",
      "ex-seated-leg-extension",
      "ex-calf-raise-support",
      "ex-side-lying-abduction",
      "ex-standing-hip-hinge",
    ],
    cooldown: [
      "cd-quad-stretch",
      "cd-hamstring-hinge",
      "cd-figure-four",
      "cd-breathing",
    ],
  }),
  recoveryDemand: "high",
  status: "pending_professional_validation",
  notesForValidation:
    "Anteprima 2B.2. Validare estensione da seduta e hinge. Non pubblicare come validato professionalmente.",
};
