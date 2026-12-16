import { secondsToItalian } from "@/src/lib/audio/italianNumbers";
import type { SpeakSequencePart } from "@/src/lib/evera/types";
import type { ResolvedExercise } from "../types";

/** Short lead: block + exercise name only — then countdown. */
export function buildExerciseIntroParts(
  item: ResolvedExercise,
  options: { blockLabel: string; equipmentNote: string },
): SpeakSequencePart[] {
  const nameLead = options.blockLabel
    ? `${options.blockLabel}.${options.equipmentNote} Ora passiamo a: ${item.definition.nameIt}.`
    : `Ora passiamo a: ${item.definition.nameIt}.`;

  return [
    {
      text: nameLead,
      pauseMs: 400,
    },
  ];
}

/** Full how-to for the Ripeti action (not used on auto start). */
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
      text: `Ripeto: ${item.definition.nameIt}.`,
      pauseMs: 400,
    },
  ];

  if (item.definition.everaCue?.trim()) {
    parts.push({ text: item.definition.everaCue, pauseMs: 400 });
  }

  if (explain.trim()) {
    parts.push({
      text: explain,
      pauseMs: 800,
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
