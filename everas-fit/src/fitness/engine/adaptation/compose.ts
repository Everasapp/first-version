/**
 * Concrete composition changes from age/life-phase priorities + equipment.
 * Selects complementary exercises / standing variants — never auto-cuts intensity by age.
 * Never downgrades Advanced patterns to Beginner sit-to-stand / assisted balance.
 */

import type { AdaptationAdjustments, AdaptationContext, SessionExerciseSlot, TrainingSessionTemplate } from "../types";

function balanceComplementForLevel(level: AdaptationContext["level"]): string {
  return level === "advanced"
    ? "ex-single-leg-balance-reach"
    : "ex-single-leg-balance-support";
}

function boneStrengthComplementForLevel(level: AdaptationContext["level"]): string {
  if (level === "advanced") return "ex-assisted-split-squat";
  if (level === "intermediate") return "ex-squat-touch-chair";
  return "ex-sit-to-stand";
}

const MOBILITY_COMPLEMENT = "cd-full-body-soft-stretch";
const POSTURE_COMPLEMENT = "ex-seated-posture-scapular";

function hasExercise(slots: SessionExerciseSlot[], id: string) {
  return slots.some((slot) => slot.exerciseId === id);
}

function insertBeforeCooldown(
  slots: SessionExerciseSlot[],
  exerciseId: string,
  block: SessionExerciseSlot["block"] = "main",
): SessionExerciseSlot[] {
  if (hasExercise(slots, exerciseId)) return slots;
  const cooldownIndex = slots.findIndex((slot) => slot.block === "cooldown");
  const insertAt = cooldownIndex === -1 ? slots.length : cooldownIndex;
  const next = [...slots];
  next.splice(insertAt, 0, {
    exerciseId,
    block,
    order: insertAt,
  });
  return next.map((slot, index) => ({ ...slot, order: index }));
}

/**
 * Build the slot list after priority/equipment composition (before numeric adaptation).
 */
export function composeSessionSlots(
  template: TrainingSessionTemplate,
  context: AdaptationContext,
  adjustments: AdaptationAdjustments,
): SessionExerciseSlot[] {
  let slots = [...template.slots].sort((a, b) => a.order - b.order);

  const noMat = !context.equipmentIds.includes("mat");
  const preferStanding =
    adjustments.preferStandingMobility ||
    (template.focus === "mobility-recovery" && noMat);

  if (template.focus === "mobility-recovery" && preferStanding) {
    adjustments.notes.push(
      "Preferenza mobilità in piedi/seduta: varianti standing quando disponibili (nessun fallback Beginner forzato).",
    );
  }

  const balanceId = balanceComplementForLevel(context.level);

  if (
    adjustments.emphasizeBalance &&
    template.focus !== "mobility-recovery" &&
    !hasExercise(slots, balanceId) &&
    !hasExercise(slots, "ex-single-leg-balance-support") &&
    !hasExercise(slots, "ex-single-leg-balance-reach")
  ) {
    slots = insertBeforeCooldown(slots, balanceId, "main");
    adjustments.complementaryExerciseIds.push(balanceId);
    adjustments.notes.push(
      context.level === "advanced"
        ? "Aggiunto equilibrio monopodalico con reach (priorità equilibrio, livello Advanced)."
        : "Aggiunto equilibrio monopodalico (priorità equilibrio/stabilità).",
    );
  }

  if (
    adjustments.emphasizePosture &&
    template.focus === "upper-body" &&
    context.level === "beginner" &&
    !hasExercise(slots, POSTURE_COMPLEMENT)
  ) {
    slots = insertBeforeCooldown(slots, POSTURE_COMPLEMENT, "main");
    adjustments.complementaryExerciseIds.push(POSTURE_COMPLEMENT);
    adjustments.notes.push("Aggiunto blocco postura seduta (priorità postura).");
  }

  if (
    adjustments.emphasizeMobility &&
    (template.focus === "total-body" ||
      template.focus === "lower-body" ||
      template.focus === "upper-body" ||
      template.focus === "functional-endurance") &&
    !hasExercise(slots, MOBILITY_COMPLEMENT)
  ) {
    slots = insertBeforeCooldown(slots, MOBILITY_COMPLEMENT, "cooldown");
    adjustments.complementaryExerciseIds.push(MOBILITY_COMPLEMENT);
    adjustments.notes.push("Aggiunto stretch total body soft in chiusura (priorità mobilità).");
  }

  if (
    adjustments.emphasizeBoneHealth &&
    adjustments.emphasizeStrength &&
    template.focus === "core-balance"
  ) {
    const boneId = boneStrengthComplementForLevel(context.level);
    if (!hasExercise(slots, boneId)) {
      slots = insertBeforeCooldown(slots, boneId, "main");
      adjustments.complementaryExerciseIds.push(boneId);
      adjustments.notes.push(
        `Aggiunto pattern in carico (${boneId}) per priorità forza/salute ossea, senza ridurre gli altri stimoli del livello.`,
      );
    }
  }

  if (context.goals.includes("balance") && template.focus !== "mobility-recovery") {
    if (
      !hasExercise(slots, balanceId) &&
      !hasExercise(slots, "ex-single-leg-balance-support") &&
      !hasExercise(slots, "ex-single-leg-balance-reach")
    ) {
      slots = insertBeforeCooldown(slots, balanceId, "main");
      adjustments.complementaryExerciseIds.push(balanceId);
    }
  }

  return slots.map((slot, index) => ({ ...slot, order: index }));
}
