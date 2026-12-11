import { secondsToItalian } from "@/src/lib/audio/italianNumbers";
import type { SpeakSequencePart } from "@/src/lib/evera/types";
import type { ResolvedExercise } from "../types";

export function buildExerciseIntroParts(
  item: ResolvedExercise,
  options: { blockLabel: string; equipmentNote: string },
): SpeakSequencePart[] {
  const explain = [
    item.definition.startingPosition,
    item.definition.executionSteps.join(". "),
    item.definition.breathing,
  ]
    .filter(Boolean)
    .join(". ");

  const nameLead = options.blockLabel
    ? `${options.blockLabel}.${options.equipmentNote} Ora passiamo a: ${item.definition.nameIt}.`
    : `Ora passiamo a: ${item.definition.nameIt}.`;

  const parts: SpeakSequencePart[] = [
    {
      text: nameLead,
      pauseMs: 700,
    },
    {
      text: "Ti spiego come eseguirlo.",
      pauseMs: 500,
    },
  ];

  if (item.definition.everaCue?.trim()) {
    parts.push({ text: item.definition.everaCue, pauseMs: 400 });
  }

  if (explain.trim()) {
    parts.push({
      text: explain,
      pauseMs: 2200, // time to assume starting position
    });
  } else {
    parts.push({ text: "Assumi la posizione iniziale.", pauseMs: 1800 });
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
