import type { TrainingSessionTemplate } from "../../types";
import { buildSlots } from "../buildSlots";

/**
 * Session 5 — Total Body B.
 * Truly different from Total Body A: reuses exercises from sessions 2–4/6,
 * covers legs, glutes, chest, back, shoulders, arms, core.
 * Maximizes existing assets where quality allows.
 */
export const BEGINNER_SESSION_05_TOTAL_BODY_B: TrainingSessionTemplate = {
  id: "beginner-session-05-total-body-b",
  level: "beginner",
  index: 4,
  slug: "total-body-b",
  nameIt: "Total Body B",
  nameEn: "Total Body B",
  focus: "total-body",
  estimatedMinutes: { min: 24, max: 36 },
  primaryMuscles: ["gambe", "glutei", "petto", "schiena", "spalle", "bicipiti", "core"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-shoulder-circles", "wu-hip-mobility", "wu-arm-mobility"],
    main: [
      "ex-sit-to-stand",
      "ex-glute-bridge",
      "ex-wall-pushup",
      "ex-scapular-retraction",
      "ex-lateral-raise",
      "ex-db-curl",
      "ex-bird-dog",
      "ex-seated-leg-extension",
    ],
    cooldown: ["cd-chest-open", "cd-quad-stretch", "cd-breathing"],
  }),
  recoveryDemand: "moderate",
  status: "pending_professional_validation",
  notesForValidation:
    "Anteprima 2B.2. Variante distinta da Total Body A (sit-to-stand, scapolar, bird dog, estensione seduta).",
};
