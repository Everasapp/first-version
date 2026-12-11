export {
  MACRO_AREAS,
  WORK_LEVEL_LABEL,
  type MacroAreaId,
  type MacroAreaDef,
  type WorkLevel,
} from "./macroAreas";
export {
  resolvePeriodRange,
  type ProgressPeriod,
  type DateRange,
} from "./period";
export {
  computeMuscleWork,
  MUSCLE_WORK_RULES,
  type MacroAreaStats,
  type ExerciseContribution,
} from "./muscleWork";
export { computeCompletionStats, type CompletionStats } from "./completion";
export { buildEveraInsights, type EveraInsight } from "./everaInsights";
