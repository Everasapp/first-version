import type { TrainingSessionTemplate } from "../../types";
import { buildSlots } from "../buildSlots";

/** Session 4 — Core, postura ed equilibrio. */
export const BEGINNER_SESSION_04_CORE_BALANCE: TrainingSessionTemplate = {
  id: "beginner-session-04-core-balance",
  level: "beginner",
  index: 3,
  slug: "core-balance",
  nameIt: "Core, postura ed equilibrio",
  nameEn: "Core, posture & balance",
  focus: "core-balance",
  estimatedMinutes: { min: 20, max: 30 },
  primaryMuscles: ["core", "schiena", "glutei"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-hip-mobility", "wu-ankle-mobility"],
    main: [
      "ex-dead-bug-easy",
      "ex-bird-dog",
      "ex-single-leg-balance-support",
      "ex-seated-posture-scapular",
      "ex-side-plank-knees",
      "ex-pelvic-tilt",
    ],
    cooldown: ["cd-gentle-spine-stretch", "cd-breathing"],
  }),
  recoveryDemand: "low",
  status: "pending_professional_validation",
  notesForValidation: "Anteprima 2B.2. Hold e supporti da validare professionalmente.",
};
