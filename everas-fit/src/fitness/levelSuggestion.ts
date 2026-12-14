import { suggestLevelChangeFromFeedback } from "@/src/fitness/engine/recommendLevel";
import type { FitnessLevel } from "@/src/profile/types";
import { readWorkoutHistory } from "@/src/fitness/storage";

export function readLevelChangeSuggestion(currentLevel: FitnessLevel) {
  const history = readWorkoutHistory();
  const recentFeedback = history
    .slice(0, 8)
    .map((session) => session.overallFeedback);
  return suggestLevelChangeFromFeedback({
    currentLevel,
    recentFeedback,
  });
}
