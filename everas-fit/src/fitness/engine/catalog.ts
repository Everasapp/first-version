import { EXERCISE_CATALOG, getExercise } from "../catalog/exercises";
import type { ExerciseDefinition } from "../types";
import type { CatalogExercise } from "./types";

/** Normalize legacy catalog rows into Adaptive Engine exercise records. */
export function asCatalogExercise(definition: ExerciseDefinition): CatalogExercise {
  const executionMode: CatalogExercise["executionMode"] =
    definition.executionMode ??
    (definition.defaultDurationSec != null && definition.defaultReps == null
      ? "timer"
      : "reps");

  return {
    ...definition,
    compatibleLevels: definition.compatibleLevels ?? [definition.difficulty],
    jointImpact: definition.jointImpact ?? "low",
    intensity: definition.intensity ?? "easy",
    executionMode,
    simplifiedVariantId:
      definition.simplifiedVariantId ?? definition.noEquipmentVariantId ?? null,
    advancedVariantId: definition.advancedVariantId ?? null,
    standingVariantId: definition.standingVariantId ?? null,
    safetyNotes: definition.safetyNotes ?? definition.motorLimitations,
    assetReady: definition.assetReady ?? true,
  };
}

export function getCatalogExercise(id: string): CatalogExercise | null {
  const definition = getExercise(id);
  return definition ? asCatalogExercise(definition) : null;
}

export function listCatalogExercises(): CatalogExercise[] {
  return EXERCISE_CATALOG.map(asCatalogExercise);
}
