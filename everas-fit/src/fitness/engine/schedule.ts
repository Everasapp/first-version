/**
 * Weekly planning with muscle recovery for high frequency,
 * without losing position in the 7-session cycle.
 *
 * Dual daily slots: primary advances cursor; secondary_mobility does not.
 */

import type { UserProfile } from "@/src/profile/types";
import {
  activeScheduleSlots,
  countTrainingDays,
  countWeeklySessions,
  expandWeekSchedule,
} from "@/src/profile/schedule";
import { getSessionTemplateForLevel } from "./sessions/registry";
import { getNextSessionIndex, peekSessionSequence } from "./rotation";
import { needsMuscleRecoveryGap } from "./recovery";
import type { TrainingSessionTemplate } from "./types";

export type PlannedDay =
  | {
      kind: "session";
      sessionIndex: number;
      template: TrainingSessionTemplate;
      /** Cycle cursor advances only after real completion/skip of this session. */
      advancesCursor: true;
      slot: "primary";
    }
  | {
      kind: "recovery_overlay";
      /** Preserves the upcoming session index in the cycle. */
      preservedSessionIndex: number;
      template: TrainingSessionTemplate;
      advancesCursor: false;
      reasonIt: string;
      slot: "secondary_mobility" | "recovery_day";
    };

/**
 * Preview upcoming primary workout slots from the current cursor.
 * High weekly volume (many training days or dual sessions) inserts recovery
 * overlays WITHOUT advancing the cycle index.
 */
export function planUpcomingWorkouts(
  profile: UserProfile,
  workoutCount?: number,
): PlannedDay[] {
  const week = expandWeekSchedule(profile.schedule);
  const trainingDays = countTrainingDays(week);
  const weeklySessions = countWeeklySessions(week);
  const primaryCount =
    workoutCount ??
    Math.max(1, activeScheduleSlots(week).length || trainingDays || 1);

  const start = getNextSessionIndex(profile.nextSessionIndexByLevel, profile.level);
  const indexes = peekSessionSequence(start, primaryCount);
  const planned: PlannedDay[] = [];

  let previousTemplate: TrainingSessionTemplate | null = null;
  let cursorOffset = 0;
  const highVolume = trainingDays >= 4 || weeklySessions >= 6;

  for (let i = 0; i < primaryCount; i += 1) {
    const sessionIndex = indexes[cursorOffset] ?? indexes[indexes.length - 1]!;
    const template = getSessionTemplateForLevel(profile.level, sessionIndex);

    if (
      previousTemplate &&
      needsMuscleRecoveryGap(previousTemplate, template) &&
      highVolume
    ) {
      const recovery = getSessionTemplateForLevel(profile.level, 6);
      planned.push({
        kind: "recovery_overlay",
        preservedSessionIndex: sessionIndex,
        template: {
          ...recovery,
          nameIt: "Recupero attivo (adattamento)",
          nameEn: "Active recovery overlay",
          id: `recovery-overlay-before-${template.id}`,
        },
        advancesCursor: false,
        reasonIt:
          "Recupero muscolare inserito per frequenza elevata: la posizione nel ciclo di 7 sessioni resta invariata.",
        slot: "recovery_day",
      });
      previousTemplate = recovery;
      continue;
    }

    planned.push({
      kind: "session",
      sessionIndex,
      template,
      advancesCursor: true,
      slot: "primary",
    });
    previousTemplate = template;
    cursorOffset += 1;
  }

  return planned;
}

/** Secondary mobility template for dual-session days (never advances cursor). */
export function planSecondaryMobilitySlot(profile: UserProfile): PlannedDay {
  const recovery = getSessionTemplateForLevel(profile.level, 6);
  const levelNote =
    profile.level === "beginner"
      ? "Per Beginner la seconda sessione resta leggera: mobilità, stretching e respirazione."
      : "Seconda sessione complementare: recupero attivo senza avanzare il ciclo.";
  return {
    kind: "recovery_overlay",
    preservedSessionIndex: getNextSessionIndex(
      profile.nextSessionIndexByLevel,
      profile.level,
    ),
    template: {
      ...recovery,
      nameIt: "Sessione leggera · mobilità e respirazione",
      nameEn: "Light mobility secondary session",
      id: "secondary-mobility-daily",
    },
    advancesCursor: false,
    reasonIt: levelNote,
    slot: "secondary_mobility",
  };
}

export function describeCycleProgress(profile: UserProfile): {
  currentIndex: number;
  sessionNumber: number;
  nameIt: string;
  completedInCycle: number;
} {
  const currentIndex = getNextSessionIndex(
    profile.nextSessionIndexByLevel,
    profile.level,
  );
  const template = getSessionTemplateForLevel(profile.level, currentIndex);
  return {
    currentIndex,
    sessionNumber: currentIndex + 1,
    nameIt: template.nameIt,
    completedInCycle: currentIndex,
  };
}
