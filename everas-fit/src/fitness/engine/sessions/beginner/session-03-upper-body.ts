import type { TrainingSessionTemplate } from "../../types";
import { buildSlots } from "../buildSlots";

/** Session 3 — Upper Body. */
export const BEGINNER_SESSION_03_UPPER_BODY: TrainingSessionTemplate = {
  id: "beginner-session-03-upper-body",
  level: "beginner",
  index: 2,
  slug: "upper-body",
  nameIt: "Upper Body",
  nameEn: "Upper body",
  focus: "upper-body",
  estimatedMinutes: { min: 22, max: 33 },
  primaryMuscles: ["petto", "schiena", "spalle", "bicipiti"],
  slots: buildSlots({
    warmup: ["wu-march-place", "wu-shoulder-circles", "wu-arm-mobility"],
    main: [
      "ex-wall-pushup",
      "ex-db-row",
      "ex-db-curl",
      "ex-lateral-raise",
      "ex-scapular-retraction",
      "ex-seated-overhead-press-light",
    ],
    cooldown: ["cd-chest-open", "cd-upper-trap-stretch", "cd-breathing"],
  }),
  recoveryDemand: "moderate",
  status: "pending_professional_validation",
  notesForValidation:
    "Anteprima 2B.2. Verificare press overhead seduto e retraazione scapolare.",
};
