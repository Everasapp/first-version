/** Sparse motivational cues during walks — avoid frequent announcements. */

const MILESTONE_STEPS = [1000, 2000, 3000, 5000, 7500, 10000] as const;
const MILESTONE_MINUTES = [10, 20, 30, 45, 60] as const;

export function walkMilestoneMessage(input: {
  steps: number;
  durationSec: number;
  announcedSteps: Set<number>;
  announcedMinutes: Set<number>;
}): string | null {
  for (const target of MILESTONE_STEPS) {
    if (input.steps >= target && !input.announcedSteps.has(target)) {
      input.announcedSteps.add(target);
      return `${target} passi. Continua così, senza fretta.`;
    }
  }
  for (const min of MILESTONE_MINUTES) {
    if (input.durationSec >= min * 60 && !input.announcedMinutes.has(min)) {
      input.announcedMinutes.add(min);
      return `${min} minuti di camminata. Bene così.`;
    }
  }
  return null;
}

export function walkStartMessage(): string {
  return "Camminata avviata. Io resto in silenzio e ti aggiorno solo sui traguardi.";
}

export function walkPauseMessage(): string {
  return "Camminata in pausa.";
}

export function walkResumeMessage(): string {
  return "Riprendiamo.";
}

export function walkEndMessage(steps: number, durationSec: number): string {
  const min = Math.max(1, Math.round(durationSec / 60));
  return `Camminata terminata. ${steps} passi in circa ${min} minuti.`;
}

export function walkMotionInterruptedMessage(): string {
  return "Il rilevamento passi è stato interrotto. I passi mancanti non vengono stimati.";
}
