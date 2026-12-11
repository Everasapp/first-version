/**
 * Full-week schedule helpers: 0–2 sessions per day, 1–14 weekly sessions.
 */

import { DEFAULT_PREFERRED_TIME, WEEKDAY_OPTIONS } from "./labels";
import type { DaySchedule, WeekdayIndex, WeeklyFrequencyChoice } from "./types";

export type SessionsOnDay = 0 | 1 | 2;

export function countTrainingDays(schedule: DaySchedule[]): number {
  return schedule.filter((slot) => slot.sessionsOnDay > 0).length;
}

export function countWeeklySessions(schedule: DaySchedule[]): number {
  return schedule.reduce((sum, slot) => sum + slot.sessionsOnDay, 0);
}

/** Derive legacy weeklyFrequency from the concrete week grid. */
export function deriveWeeklyFrequency(schedule: DaySchedule[]): {
  weeklyFrequency: WeeklyFrequencyChoice;
  customDaysPerWeek: number | null;
} {
  const days = countTrainingDays(schedule);
  if (days >= 1 && days <= 7) {
    return {
      weeklyFrequency: days as WeeklyFrequencyChoice,
      customDaysPerWeek: null,
    };
  }
  return { weeklyFrequency: "custom", customDaysPerWeek: Math.max(1, days) };
}

export function emptyDaySlot(dayOfWeek: WeekdayIndex): DaySchedule {
  return {
    dayOfWeek,
    sessionsOnDay: 0,
    preferredTime: DEFAULT_PREFERRED_TIME,
    secondaryPreferredTime: null,
  };
}

/** Always 7 rows Mon–Sun; missing days → rest (0 sessions). Migrates legacy sparse schedules. */
export function expandWeekSchedule(schedule: DaySchedule[]): DaySchedule[] {
  const byDay = new Map<WeekdayIndex, DaySchedule>();
  for (const slot of schedule) {
    const day = slot.dayOfWeek as WeekdayIndex;
    const sessionsOnDay =
      slot.sessionsOnDay === 2 ? 2 : slot.sessionsOnDay === 0 ? 0 : 1;
    byDay.set(day, {
      dayOfWeek: day,
      sessionsOnDay,
      preferredTime: slot.preferredTime || DEFAULT_PREFERRED_TIME,
      secondaryPreferredTime:
        sessionsOnDay === 2
          ? slot.secondaryPreferredTime || "19:30"
          : null,
    });
  }
  return WEEKDAY_OPTIONS.map((day) => byDay.get(day.value) ?? emptyDaySlot(day.value));
}

export function activeScheduleSlots(schedule: DaySchedule[]): DaySchedule[] {
  return expandWeekSchedule(schedule).filter((slot) => slot.sessionsOnDay > 0);
}

/** Personalized Evera tips for high volume / dual sessions (not age-only). */
export function everaFrequencyAdvice(
  schedule: DaySchedule[],
  level: "beginner" | "intermediate" | "advanced",
): string[] {
  const days = countTrainingDays(schedule);
  const sessions = countWeeklySessions(schedule);
  const dualDays = schedule.filter((slot) => slot.sessionsOnDay === 2).length;
  const tips: string[] = [];

  if (sessions === 0) {
    tips.push("Scegli almeno una sessione a settimana per costruire continuità.");
    return tips;
  }

  if (sessions >= 10) {
    tips.push(
      "Con molte sessioni privilegio recupero attivo e mobilità: non tutte saranno intense.",
    );
  } else if (sessions >= 7 || days >= 6) {
    tips.push(
      "Ritmo alto: inserisco giorni più leggeri e ascolto il recupero muscolare.",
    );
  }

  if (dualDays > 0) {
    if (level === "beginner") {
      tips.push(
        "Con due sessioni al giorno, la seconda resta leggera: mobilità, stretching e respirazione. Non avanza il ciclo delle 7.",
      );
    } else {
      tips.push(
        "Due sessioni nello stesso giorno: combino stimolo e recupero complementare, senza forzare due allenamenti intensi.",
      );
    }
  }

  if (days === 7 && dualDays === 0) {
    tips.push(
      "Sette giorni di fila: alcuni saranno recupero attivo se i muscoli hanno bisogno di spazio.",
    );
  }

  if (sessions >= 1 && sessions <= 3 && tips.length === 0) {
    tips.push("Bel ritmo sostenibile. Possiamo aumentare i giorni più avanti, se ti senti bene.");
  }

  return tips;
}

export function setDaySessionsOnSchedule(
  schedule: DaySchedule[],
  day: WeekdayIndex,
  sessionsOnDay: SessionsOnDay,
): DaySchedule[] {
  const week = expandWeekSchedule(schedule);
  return week.map((slot) => {
    if (slot.dayOfWeek !== day) return slot;
    if (sessionsOnDay === 0) {
      return {
        ...slot,
        sessionsOnDay: 0,
        secondaryPreferredTime: null,
      };
    }
    if (sessionsOnDay === 1) {
      return {
        ...slot,
        sessionsOnDay: 1,
        preferredTime: slot.preferredTime || DEFAULT_PREFERRED_TIME,
        secondaryPreferredTime: null,
      };
    }
    return {
      ...slot,
      sessionsOnDay: 2,
      preferredTime: slot.preferredTime || DEFAULT_PREFERRED_TIME,
      secondaryPreferredTime: slot.secondaryPreferredTime || "19:30",
    };
  });
}
