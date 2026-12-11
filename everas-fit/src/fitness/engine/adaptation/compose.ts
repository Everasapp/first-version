/**
 * Concrete composition changes from age/life-phase priorities + equipment.
 * Selects complementary exercises / standing variants — never auto-cuts intensity by age.
 */

import type { AdaptationAdjustments, AdaptationContext, SessionExerciseSlot, TrainingSessionTemplate } from "../types";

const BALANCE_COMPLEMENT = "ex-single-leg-balance-support";
const MOBILITY_COMPLEMENT = "cd-full-body-soft-stretch";
const POSTURE_COMPLEMENT = "ex-seated-posture-scapular";
const BONE_STRENGTH_COMPLEMENT = "ex-sit-to-stand";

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
    // Keep level-specific template slots; standingVariantId is resolved in apply.pickVariant.
    adjustments.notes.push(
      "Preferenza mobilità in piedi/seduta: varianti standing quando disponibili (nessun fallback Beginner forzato).",
    );
  }

  // Complementary composition from priorities (not intensity reduction).
  if (
    adjustments.emphasizeBalance &&
    template.focus !== "mobility-recovery" &&
    !hasExercise(slots, BALANCE_COMPLEMENT)
  ) {
    slots = insertBeforeCooldown(slots, BALANCE_COMPLEMENT, "main");
    adjustments.complementaryExerciseIds.push(BALANCE_COMPLEMENT);
    adjustments.notes.push("Aggiunto equilibrio monopodalico (priorità equilibrio/stabilità).");
  }

  if (
    adjustments.emphasizePosture &&
    template.focus === "upper-body" &&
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
    template.focus === "core-balance" &&
    !hasExercise(slots, BONE_STRENGTH_COMPLEMENT)
  ) {
    slots = insertBeforeCooldown(slots, BONE_STRENGTH_COMPLEMENT, "main");
    adjustments.complementaryExerciseIds.push(BONE_STRENGTH_COMPLEMENT);
    adjustments.notes.push(
      "Aggiunto sit-to-stand funzionale (priorità forza/salute ossea), senza ridurre altri stimoli.",
    );
  }

  if (context.goals.includes("balance") && !hasExercise(slots, BALANCE_COMPLEMENT)) {
    if (template.focus !== "mobility-recovery") {
      slots = insertBeforeCooldown(slots, BALANCE_COMPLEMENT, "main");
      adjustments.complementaryExerciseIds.push(BALANCE_COMPLEMENT);
    }
  }

  return slots.map((slot, index) => ({ ...slot, order: index }));
}
