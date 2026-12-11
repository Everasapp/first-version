import { TOTAL_BODY_BEGINNER } from "../../../programs/total-body-beginner";
import type { SessionExerciseSlot, TrainingSessionTemplate } from "../../types";

function slotsFromProgram(): SessionExerciseSlot[] {
  const slots: SessionExerciseSlot[] = [];
  let order = 0;
  for (const exerciseId of TOTAL_BODY_BEGINNER.warmupExerciseIds) {
    slots.push({ exerciseId, block: "warmup", order: order++ });
  }
  for (const exerciseId of TOTAL_BODY_BEGINNER.mainExerciseIds) {
    slots.push({ exerciseId, block: "main", order: order++ });
  }
  for (const exerciseId of TOTAL_BODY_BEGINNER.cooldownExerciseIds) {
    slots.push({ exerciseId, block: "cooldown", order: order++ });
  }
  return slots;
}

/** Session 1 — reuses the existing Total Body Beginner program. */
export const BEGINNER_SESSION_01_TOTAL_BODY_A: TrainingSessionTemplate = {
  id: "beginner-session-01-total-body-a",
  level: "beginner",
  index: 0,
  slug: "total-body-a",
  nameIt: "Total Body A",
  nameEn: "Total Body A",
  focus: "total-body",
  estimatedMinutes: { min: 25, max: 35 },
  primaryMuscles: ["gambe", "glutei", "petto", "schiena", "spalle", "core", "polpacci"],
  slots: slotsFromProgram(),
  recoveryDemand: "moderate",
  status: "pending_professional_validation",
  notesForValidation:
    "Riutilizza Total Body Beginner esistente. Anteprima operativa; validazione professionale obbligatoria prima della pubblicazione.",
};
