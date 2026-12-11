import type { TrainingSessionTemplate } from "../../types";
import { buildSlots } from "../buildSlots";

/**
 * Session 7 — Mobilità e recupero attivo.
 * Floor track by default; engine swaps to standing/seated variants when mat is
 * unavailable or standing mobility is preferred (composition, not intensity cut).
 * Final breathing always guided by Evera (`cd-breathing`).
 */
export const BEGINNER_SESSION_07_MOBILITY: TrainingSessionTemplate = {
  id: "beginner-session-07-mobility",
  level: "beginner",
  index: 6,
  slug: "mobility-recovery",
  nameIt: "Mobilità e recupero attivo",
  nameEn: "Mobility & active recovery",
  focus: "mobility-recovery",
  estimatedMinutes: { min: 20, max: 30 },
  primaryMuscles: ["mobilita", "core"],
  slots: buildSlots({
    warmup: [
      "wu-neck-release",
      "wu-shoulder-circles",
      "wu-hip-mobility",
      "wu-ankle-mobility",
    ],
    main: [
      "ex-cat-cow",
      "ex-thoracic-opener",
      "ex-hip-flexor-stretch",
      "ex-world-greatest-modified",
      "ex-ankle-circles-seated",
      "ex-soft-balance-sway",
    ],
    cooldown: ["cd-full-body-soft-stretch", "cd-breathing"],
  }),
  recoveryDemand: "low",
  status: "pending_professional_validation",
  notesForValidation:
    "Anteprima 2B.2. Track in piedi/seduta disponibile via standingVariantId. Respirazione Evera obbligatoria.",
};

/** Standing/seated mobility track (same structure, no floor required). */
export const BEGINNER_SESSION_07_MOBILITY_STANDING_SLOTS = buildSlots({
  warmup: [
    "wu-neck-release",
    "wu-shoulder-circles",
    "wu-hip-mobility",
    "wu-ankle-mobility",
  ],
  main: [
    "ex-seated-cat-cow",
    "ex-seated-thoracic-opener",
    "ex-standing-hip-flexor",
    "ex-standing-world-greatest-mod",
    "ex-ankle-circles-seated",
    "ex-soft-balance-sway",
  ],
  cooldown: ["cd-full-body-soft-stretch", "cd-breathing"],
});
