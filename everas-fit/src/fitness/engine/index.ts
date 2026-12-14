/**
 * EverasFit Adaptive Training Engine.
 * 21 base sessions (7×3 levels) + centralized exercise catalog + deterministic adaptation.
 */

export * from "./types";
export * from "./catalog";
export * from "./rotation";
export * from "./recovery";
export * from "./schedule";
export * from "./duration";
export * from "./context";
export * from "./adaptation/priorities";
export * from "./adaptation/rules";
export * from "./adaptation/apply";
export * from "./adaptation/compose";
export * from "./sessions/beginner";
export * from "./sessions/intermediate";
export * from "./sessions/advanced";
export * from "./recommendLevel";
export { getSessionTemplateForLevel } from "./sessions/registry";

import type { UserProfile } from "@/src/profile/types";
import type { DifficultyFeedback } from "../types";
import type { ResolvedTrainingSession } from "./types";
import { resolveTrainingSession } from "./adaptation/apply";
import { adaptationContextFromProfile } from "./context";
import { getNextSessionIndex } from "./rotation";
import { getSessionTemplateForLevel } from "./sessions/registry";

/** Resolve the next session for the user's current level. */
export function resolveNextSessionForProfile(
  profile: UserProfile,
  options?: {
    recentFeedback?: DifficultyFeedback | null;
    sessionsCompletedAtLevel?: number;
  },
): ResolvedTrainingSession {
  const index = getNextSessionIndex(profile.nextSessionIndexByLevel, profile.level);
  const template = getSessionTemplateForLevel(profile.level, index);
  const context = adaptationContextFromProfile(profile, options);
  return resolveTrainingSession(template, context);
}
