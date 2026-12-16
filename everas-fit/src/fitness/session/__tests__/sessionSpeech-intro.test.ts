import { describe, expect, it } from "vitest";
import { getExercise } from "../../catalog/exercises";
import {
  buildExerciseExplainParts,
  buildExerciseIntroParts,
  exerciseIntroSpeechText,
} from "../sessionSpeech";
import type { ResolvedExercise } from "../../types";

function asResolved(id: string): ResolvedExercise {
  const definition = getExercise(id);
  if (!definition) throw new Error(`missing ${id}`);
  return {
    definition,
    block: "warmup",
    sets: definition.defaultSets,
    reps: definition.defaultReps,
    durationSec: definition.defaultDurationSec,
    restSec: definition.defaultRestSec,
    loadKg: null,
  };
}

describe("exercise intro speech", () => {
  it("speaks only the title for the first warmup (marcia), never everaCue/how-to", () => {
    const item = asResolved("wu-march-place");
    const title = exerciseIntroSpeechText(item);
    expect(title).toBe("Marcia sul posto");
    expect(title).not.toMatch(/Iniziamo con/i);
    expect(title).not.toMatch(/Solleva/i);

    const parts = buildExerciseIntroParts(item);
    expect(parts).toHaveLength(1);
    expect(parts[0]?.text).toBe(title);

    const explain = buildExerciseExplainParts(item)
      .map((p) => p.text)
      .join(" ");
    expect(explain).toContain(item.definition.everaCue);
  });

  it("uses the same title-only intro for later warmups", () => {
    for (const id of [
      "wu-step-touch",
      "wu-shoulder-circles",
      "wu-hip-mobility",
      "wu-arm-mobility",
    ]) {
      const item = asResolved(id);
      expect(exerciseIntroSpeechText(item)).toBe(item.definition.nameIt);
      expect(buildExerciseIntroParts(item)[0]?.text).toBe(item.definition.nameIt);
    }
  });
});
