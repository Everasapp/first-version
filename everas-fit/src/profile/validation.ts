import { validateEmail } from "@/src/lib/email";
import {
  countTrainingDays,
  countWeeklySessions,
  expandWeekSchedule,
} from "./schedule";
import type { UserProfile } from "./types";

export type ProfileDraft = Omit<UserProfile, "id" | "createdAt" | "updatedAt"> & {
  id?: string;
  createdAt?: string;
};

/** Accept HH:mm, H:mm, and HH:mm:ss from <input type="time"> across browsers. */
export function normalizeTimeValue(raw: string): string | null {
  const trimmed = raw.trim();
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function normalizeDraftSchedule(draft: ProfileDraft): ProfileDraft {
  const schedule = expandWeekSchedule(draft.schedule).map((slot) => {
    if (slot.sessionsOnDay === 0) {
      return {
        ...slot,
        sessionsOnDay: 0 as const,
        secondaryPreferredTime: null,
      };
    }
    return {
      ...slot,
      preferredTime: normalizeTimeValue(slot.preferredTime) ?? slot.preferredTime,
      sessionsOnDay: slot.sessionsOnDay === 2 ? (2 as const) : (1 as const),
      secondaryPreferredTime:
        slot.sessionsOnDay === 2
          ? normalizeTimeValue(slot.secondaryPreferredTime ?? "") ??
            slot.secondaryPreferredTime ??
            "19:30"
          : null,
    };
  });
  return { ...draft, schedule };
}

/** @deprecated Prefer validateSchedule — frequency is derived from the week grid. */
export function validateFrequency(draft: ProfileDraft): string | null {
  return validateSchedule(draft);
}

export function validateSchedule(draft: ProfileDraft): string | null {
  const week = expandWeekSchedule(draft.schedule);
  const days = countTrainingDays(week);
  const sessions = countWeeklySessions(week);

  if (sessions < 1) {
    return "Programma almeno 1 sessione a settimana.";
  }
  if (sessions > 14) {
    return "Il massimo è 14 sessioni a settimana (2 al giorno per 7 giorni).";
  }
  if (days < 1) {
    return "Seleziona almeno un giorno di allenamento.";
  }

  for (const slot of week) {
    if (slot.sessionsOnDay === 0) continue;
    if (!normalizeTimeValue(slot.preferredTime)) {
      return "Ogni giorno con allenamento deve avere un orario valido per la prima sessione.";
    }
    if (slot.sessionsOnDay === 2) {
      if (!normalizeTimeValue(slot.secondaryPreferredTime ?? "")) {
        return "Con due sessioni al giorno, indica anche l'orario della seconda sessione.";
      }
    }
  }
  return null;
}

export function validateEquipment(draft: ProfileDraft): string | null {
  if (draft.equipment.items.length === 0) {
    return "Seleziona almeno un'opzione di attrezzatura (anche «Nessuna attrezzatura»).";
  }
  if (draft.equipment.items.includes("dumbbells") && draft.equipment.dumbbellWeightsKg.length === 0) {
    return "Indica almeno un peso dei manubri disponibili.";
  }
  return null;
}

export function validateGoals(draft: ProfileDraft): string | null {
  if (draft.goals.length === 0) return "Seleziona almeno un obiettivo.";
  return null;
}

/** Full-profile check (onboarding summary + profile editor). */
export function validateProfileComplete(draft: ProfileDraft): string | null {
  return (
    validateName(draft.name) ||
    validateEmail(draft.email ?? "") ||
    validateSchedule(draft) ||
    validateEquipment(draft) ||
    validateGoals(draft)
  );
}

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 2) return "Inserisci almeno 2 caratteri.";
  if (trimmed.length > 40) return "Il nome è troppo lungo.";
  return null;
}

/**
 * Onboarding steps:
 * 0 Nome/email · 1 Verifica OTP · 2 Età · 3 Fase vita · 4 Livello ·
 * 5 Frequenza e calendario (+ promemoria opzionali) · 6 Attrezzatura ·
 * 7 Obiettivi · 8 Riepilogo
 */
export function validateDraftForStep(
  step: number,
  draft: ProfileDraft,
): string | null {
  switch (step) {
    case 0:
      return validateName(draft.name) || validateEmail(draft.email ?? "");
    case 1:
      // OTP gate — wizard advances only after AuthEmailPanel success.
      return null;
    case 2:
      return draft.ageBand ? null : "Seleziona una fascia d'età.";
    case 3:
      return null;
    case 4:
      return draft.level ? null : "Seleziona un livello.";
    case 5:
      return validateSchedule(draft);
    case 6:
      return validateEquipment(draft);
    case 7:
      return validateGoals(draft);
    case 8:
      return validateProfileComplete(draft);
    default:
      return null;
  }
}
