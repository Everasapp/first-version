import type { UserProfile } from "@/src/profile/types";
import type { TrainingSessionTemplate } from "../types";
import { getBeginnerSessionByIndex } from "./beginner";
import { getIntermediateSessionByIndex } from "./intermediate";
import { getAdvancedSessionByIndex } from "./advanced";

export function getSessionTemplateForLevel(
  level: UserProfile["level"],
  index: number,
): TrainingSessionTemplate {
  if (level === "intermediate") return getIntermediateSessionByIndex(index);
  if (level === "advanced") return getAdvancedSessionByIndex(index);
  return getBeginnerSessionByIndex(index);
}
