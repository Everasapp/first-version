import { secondsToItalian } from "@/src/lib/audio/italianNumbers";
import type { SpeakSequencePart } from "@/src/lib/evera/types";
import type { ResolvedExercise } from "../types";

/**
 * Auto-start / openExercise speech: title only, then countdown.
 * Never include everaCue, startingPosition, or how-to — those are Ripeti-only
 * via buildExerciseExplainParts (first warmup must match later exercises).
 */
export function exerciseIntroSpeechText(item: ResolvedExercise): string {
  return item.definition.nameIt.trim();
}

/** @deprecated Prefer exerciseIntroSpeechText — kept for call sites expecting parts. */
export function buildExerciseIntroParts(
  item: ResolvedExercise,
  _options?: { blockLabel?: string; equipmentNote?: string },
): SpeakSequencePart[] {
  return [
    {
      text: exerciseIntroSpeechText(item),
      pauseMs: 0,
    },
  ];
}

/** Full how-to for the Ripeti action only. */
export function buildExerciseExplainParts(
  item: ResolvedExercise,
): SpeakSequencePart[] {
  const explain = [
    item.definition.startingPosition,
    item.definition.executionSteps.join(". "),
    item.definition.breathing,
  ]
    .filter(Boolean)
    .join(". ");

  const parts: SpeakSequencePart[] = [
    {
      text: item.definition.nameIt,
      pauseMs: 200,
    },
  ];

  if (item.definition.everaCue?.trim()) {
    parts.push({ text: item.definition.everaCue, pauseMs: 300 });
  }

  if (explain.trim()) {
    parts.push({
      text: explain,
      pauseMs: 400,
    });
  }

  return parts;
}

export function restStartMessage(restSec: number): string {
  const label = secondsToItalian(restSec);
  return `Bravissima! Ora riposiamo per ${label} secondi. Rilassa i muscoli e respira.`;
}

export function restEndMessage(moreSets: boolean): string {
  return moreSets
    ? "Il recupero è terminato. Preparati per la prossima serie."
    : "Il recupero è terminato. Preparati per il prossimo esercizio.";
}

export function countdownWord(n: number): string {
  return secondsToItalian(n);
}
