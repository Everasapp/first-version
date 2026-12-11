import type { AgeBand, LifePhase } from "@/src/profile/types";
import type { AgePriority } from "../types";

/** Deterministic age-band priorities (not intensity caps). */
export function prioritiesForAgeBand(ageBand: AgeBand): AgePriority[] {
  switch (ageBand) {
    case "18-29":
      return ["strength", "hypertrophy", "coordination", "endurance"];
    case "30-39":
      return ["strength", "hypertrophy", "endurance", "mobility"];
    case "40-49":
      return ["strength", "bone_health", "mobility", "stability", "posture"];
    case "50+":
      return [
        "strength",
        "bone_health",
        "balance",
        "mobility",
        "stability",
        "functional_autonomy",
      ];
    default:
      return ["strength", "mobility", "balance"];
  }
}

/**
 * Optional life-phase nudges. Never medical advice; never auto-downgrade level.
 * Only reshapes emphasis weights inside the deterministic rule engine.
 */
export function prioritiesForLifePhase(lifePhase: LifePhase): AgePriority[] {
  if (lifePhase === "perimenopause" || lifePhase === "menopause_post") {
    return ["strength", "bone_health", "mobility", "stability", "balance"];
  }
  if (lifePhase === "premenopause") {
    return ["strength", "endurance", "mobility"];
  }
  return [];
}

export function mergePriorities(
  ageBand: AgeBand,
  lifePhase: LifePhase,
): AgePriority[] {
  const merged = [...prioritiesForAgeBand(ageBand), ...prioritiesForLifePhase(lifePhase)];
  return [...new Set(merged)];
}
