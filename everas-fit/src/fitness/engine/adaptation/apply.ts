import type { EquipmentId, ResolvedExercise } from "../../types";
import { getCatalogExercise } from "../catalog";
import type {
  AdaptationAdjustments,
  AdaptationContext,
  ResolvedTrainingSession,
  TrainingSessionTemplate,
} from "../types";
import { composeSessionSlots } from "./compose";
import { fitQueueToPreferredMinutes } from "./durationFit";
import { computeAdaptations, suggestProgression } from "./rules";

export { fitQueueToPreferredMinutes } from "./durationFit";
export type { DurationFitOptions, DurationFitResult } from "./durationFit";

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

/**
 * Explicit Advanced (and selected Intermediate) bodyweight alternatives.
 * Do not reuse `advancedVariantId` here — that field also means upward
 * progressions (e.g. knee → floor) and must not drive equipment swaps.
 */
const EQUIPMENT_FALLBACK_BY_LEVEL: Record<
  AdaptationContext["level"],
  Record<string, string>
> = {
  beginner: {},
  intermediate: {
    "ex-db-farmer-march": "ex-suitcase-march-bodyweight",
  },
  advanced: {
    "ex-db-row": "ex-db-row-tempo-bw",
    "ex-db-curl": "ex-db-curl-tempo-bw",
    "ex-lateral-raise": "ex-lateral-raise-pause-bw",
    "ex-half-kneeling-db-press": "ex-pike-pushup",
    "ex-arnold-press": "ex-pike-pushup",
    "ex-tricep-kickback": "ex-pushup-tempo",
    "ex-db-rdl-light": "ex-single-leg-rdl-free",
    "ex-db-farmer-march": "ex-suitcase-march-bodyweight",
    "ex-suitcase-hold": "ex-suitcase-hold-bodyweight",
    "ex-pallof-press-hold": "ex-bird-dog-hold",
    "ex-seated-overhead-press-light": "ex-pike-pushup",
    "ex-renegade-row-modified": "ex-db-row-tempo-bw",
  },
};

function resolveEquipmentFallback(
  exerciseId: string,
  context: AdaptationContext,
  reason: "no_load" | "no_bands" | "low_impact",
) {
  const exercise = getCatalogExercise(exerciseId);
  if (!exercise) return null;

  if (reason === "low_impact") {
    if (exercise.simplifiedVariantId) {
      return getCatalogExercise(exercise.simplifiedVariantId);
    }
    return null;
  }

  const levelMap = EQUIPMENT_FALLBACK_BY_LEVEL[context.level] ?? {};
  const levelFallbackId = levelMap[exerciseId];
  if (levelFallbackId) {
    const levelFallback = getCatalogExercise(levelFallbackId);
    if (levelFallback) return levelFallback;
  }

  const fallbackId =
    exercise.noEquipmentVariantId ?? exercise.simplifiedVariantId ?? null;
  return fallbackId ? getCatalogExercise(fallbackId) : null;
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
    exercise.suggestedLoadKg
  ) {
    const fallback = resolveEquipmentFallback(exercise.id, context, "no_load");
    if (fallback) exercise = fallback;
  }

  // Pallof / band work: only if the user has elastici.
  if (
    exercise.equipment.includes("bands") &&
    !context.equipmentIds.includes("bands")
  ) {
    const fallback = resolveEquipmentFallback(exercise.id, context, "no_bands");
    if (fallback) exercise = fallback;
  }

  if (adjustments.preferLowImpact && exercise.jointImpact === "high") {
    const fallback = resolveEquipmentFallback(exercise.id, context, "low_impact");
    if (fallback) exercise = fallback;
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

export function resolveTrainingSession(
  template: TrainingSessionTemplate,
  context: AdaptationContext,
): ResolvedTrainingSession {
  const adjustments = computeAdaptations(context);
  const durationFit = fitQueueToPreferredMinutes(
    resolveTemplateQueue(template, context, adjustments),
    context.preferredSessionMinutes,
    // Intermediate: never drop the canonical 5 warmups for short preferences.
    template.level === "intermediate" ? { minWarmup: 5 } : undefined,
  );
  const queue = durationFit.queue;
  const requiredEquipment = collectRequiredEquipment(queue);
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
        min: Math.max(10, durationFit.estimatedDurationMin - 2),
        max: durationFit.estimatedDurationMin + 2,
      },
    },
    queue,
    adjustments,
    requiredEquipment,
    optionalAccessories: ["water", "towel"],
    everaIntro,
    estimatedDurationMin: durationFit.estimatedDurationMin,
    estimatedDurationSec: durationFit.estimatedDurationSec,
    durationFit,
    isDevelopmentPreview,
    progressionSuggestion,
    validationDisclaimerIt: VALIDATION_DISCLAIMER,
  };
}
