import type { EquipmentId, ResolvedExercise } from "../../types";
import { getCatalogExercise } from "../catalog";
import { estimateSessionDurationMin, estimateSessionDurationSec } from "../duration";
import type {
  AdaptationAdjustments,
  AdaptationContext,
  ResolvedTrainingSession,
  TrainingSessionTemplate,
} from "../types";
import { composeSessionSlots } from "./compose";
import { computeAdaptations, suggestProgression } from "./rules";

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function pickLoadKg(
  context: AdaptationContext,
  suggested: { min: number; max: number } | null,
  loadScale: number,
): number | null {
  if (loadScale <= 0 || !suggested) return null;
  if (!context.equipmentIds.includes("dumbbells")) return null;
  if (context.dumbbellWeightsKg.length === 0) return suggested.min;

  const target = ((suggested.min + suggested.max) / 2) * loadScale;
  let best = context.dumbbellWeightsKg[0]!;
  let bestDist = Math.abs(best - target);
  for (const weight of context.dumbbellWeightsKg) {
    const dist = Math.abs(weight - target);
    if (dist < bestDist) {
      best = weight;
      bestDist = dist;
    }
  }
  return best;
}

function pickVariant(
  exerciseId: string,
  context: AdaptationContext,
  adjustments: AdaptationAdjustments,
) {
  let exercise = getCatalogExercise(exerciseId);
  if (!exercise) return null;

  if (
    adjustments.preferStandingMobility &&
    exercise.standingVariantId &&
    (exercise.equipment.includes("mat") || !context.equipmentIds.includes("mat"))
  ) {
    exercise = getCatalogExercise(exercise.standingVariantId) ?? exercise;
  }

  if (
    adjustments.loadScale <= 0 &&
    exercise.simplifiedVariantId &&
    exercise.suggestedLoadKg
  ) {
    exercise = getCatalogExercise(exercise.simplifiedVariantId) ?? exercise;
  }

  if (adjustments.preferLowImpact && exercise.jointImpact === "high") {
    if (exercise.simplifiedVariantId) {
      exercise = getCatalogExercise(exercise.simplifiedVariantId) ?? exercise;
    }
  }

  // No step-up without a safe alternative already linked via simplifiedVariantId.
  if (
    exercise.id === "ex-low-step-up" &&
    !context.equipmentIds.includes("other") &&
    exercise.simplifiedVariantId
  ) {
    // Keep step-up available; simplified kicks in only if user lacks step — handled as sit-to-stand when preferred.
  }

  return exercise;
}

export function resolveTemplateQueue(
  template: TrainingSessionTemplate,
  context: AdaptationContext,
  adjustments: AdaptationAdjustments,
): ResolvedExercise[] {
  const composedSlots = composeSessionSlots(template, context, adjustments);
  const queue: ResolvedExercise[] = [];

  for (const slot of composedSlots) {
    const exercise = pickVariant(slot.exerciseId, context, adjustments);
    if (!exercise) continue;

    const baseSets = slot.setsOverride ?? exercise.defaultSets;
    const baseReps = slot.repsOverride ?? exercise.defaultReps;
    const baseDuration = slot.durationSecOverride ?? exercise.defaultDurationSec;
    const baseRest = slot.restSecOverride ?? exercise.defaultRestSec;

    const sets =
      slot.block === "main"
        ? clamp(baseSets + adjustments.setsDelta, 1, 4)
        : baseSets;
    const reps =
      baseReps == null
        ? null
        : clamp(baseReps + (slot.block === "main" ? adjustments.repsDelta : 0), 4, 20);
    const restSec = clamp(
      baseRest + (slot.block === "main" ? adjustments.restSecDelta : 0),
      15,
      180,
    );

    queue.push({
      definition: exercise,
      block: slot.block,
      sets,
      reps,
      durationSec: baseDuration,
      restSec,
      loadKg: pickLoadKg(context, exercise.suggestedLoadKg, adjustments.loadScale),
    });
  }

  return queue;
}

export function collectRequiredEquipment(queue: ResolvedExercise[]): EquipmentId[] {
  const set = new Set<EquipmentId>();
  for (const item of queue) {
    for (const equipment of item.definition.equipment) {
      if (equipment !== "none") set.add(equipment);
    }
  }
  return [...set];
}

const VALIDATION_DISCLAIMER =
  "Anteprima di sviluppo dell'Adaptive Training Engine. I programmi e le regole richiedono validazione da parte di un professionista qualificato prima della pubblicazione. EverasFit non è uno strumento medico.";

/** Gently trim main-block volume so the session fits preferred minutes. */
export function fitQueueToPreferredMinutes(
  queue: ResolvedExercise[],
  preferredMinutes: number | null | undefined,
): ResolvedExercise[] {
  if (!preferredMinutes || preferredMinutes < 15) return queue;
  let next = queue.map((item) => ({ ...item }));
  let minutes = estimateSessionDurationMin(next);
  let guard = 0;
  while (minutes > preferredMinutes + 2 && guard < 12) {
    guard += 1;
    const mainIndexes = next
      .map((item, index) => (item.block === "main" ? index : -1))
      .filter((index) => index >= 0);
    if (mainIndexes.length === 0) break;
    const idx = mainIndexes[mainIndexes.length - 1]!;
    const item = next[idx]!;
    if (item.sets > 2) {
      next[idx] = { ...item, sets: item.sets - 1 };
    } else if (mainIndexes.length > 3) {
      next = next.filter((_, i) => i !== idx);
    } else if (item.reps != null && item.reps > 8) {
      next[idx] = { ...item, reps: item.reps - 1 };
    } else {
      break;
    }
    minutes = estimateSessionDurationMin(next);
  }
  return next;
}

export function resolveTrainingSession(
  template: TrainingSessionTemplate,
  context: AdaptationContext,
): ResolvedTrainingSession {
  const adjustments = computeAdaptations(context);
  const queue = fitQueueToPreferredMinutes(
    resolveTemplateQueue(template, context, adjustments),
    context.preferredSessionMinutes,
  );
  const requiredEquipment = collectRequiredEquipment(queue);
  const estimatedDurationSec = estimateSessionDurationSec(queue);
  const estimatedDurationMin = estimateSessionDurationMin(queue);
  const isDevelopmentPreview = queue.some(
    (item) => item.definition.assetReady === false,
  );
  const progressionSuggestion = suggestProgression(context);

  const everaIntro = isDevelopmentPreview
    ? `Oggi lavoriamo su ${template.nameIt}, sessione ${template.index + 1} di 7. Alcune immagini sono ancora in anteprima di sviluppo. Andiamo con calma e ascoltiamo il corpo.`
    : `Oggi lavoriamo su ${template.nameIt}. Sessione ${template.index + 1} di 7 del livello ${template.level}. Andiamo con calma e ascoltiamo il corpo.`;

  return {
    template: {
      ...template,
      estimatedMinutes: {
        min: Math.max(15, estimatedDurationMin - 3),
        max: estimatedDurationMin + 4,
      },
    },
    queue,
    adjustments,
    requiredEquipment,
    optionalAccessories: ["water", "towel"],
    everaIntro,
    estimatedDurationMin,
    estimatedDurationSec,
    isDevelopmentPreview,
    progressionSuggestion,
    validationDisclaimerIt: VALIDATION_DISCLAIMER,
  };
}
