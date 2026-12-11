/**
 * Deterministic Evera observations for Progress — no LLM.
 */

import type { WorkoutSessionRecord } from "@/src/fitness/types";
import type { MacroAreaStats } from "./muscleWork";
import type { CompletionStats } from "./completion";
import { WORK_LEVEL_LABEL } from "./macroAreas";
import { isInRange, resolvePeriodRange, type ProgressPeriod } from "./period";

export type EveraInsight = {
  id: string;
  text: string;
  tone: "neutral" | "encourage" | "caution";
};

function hadPainOrHard(sessions: WorkoutSessionRecord[]): boolean {
  return sessions.some(
    (s) =>
      s.interruptedForPain ||
      s.difficultyRating === "too_hard" ||
      s.overallFeedback === "pain" ||
      s.exercises.some((e) => e.feedback === "pain"),
  );
}

export function buildEveraInsights(input: {
  period: ProgressPeriod;
  history: WorkoutSessionRecord[];
  completion: CompletionStats;
  macros: MacroAreaStats[];
}): EveraInsight[] {
  const { period, history, completion, macros } = input;
  const insights: EveraInsight[] = [];
  const range = resolvePeriodRange(period);
  const inRange = history.filter((s) => isInRange(s.startedAt, range));
  const painOrHard = hadPainOrHard(inRange);

  // Continuity
  if (completion.completed === 0) {
    insights.push({
      id: "start",
      text: "Quando completi la prima sessione, qui vedrai continuità, minuti e come hai allenato il corpo.",
      tone: "encourage",
    });
    return insights;
  }

  if (completion.percent >= 80) {
    insights.push({
      id: "continuity-high",
      text: `Hai completato ${completion.completed} di ${completion.planned} sessioni previste nel periodo. Bella continuità.`,
      tone: "encourage",
    });
  } else if (completion.percent >= 40) {
    insights.push({
      id: "continuity-mid",
      text: `Hai portato a termine ${completion.completed} sessioni su ${completion.planned} previste. Anche i giorni saltati vanno bene: riprendi quando ti senti pronta.`,
      tone: "neutral",
    });
  } else {
    insights.push({
      id: "continuity-low",
      text: `Nel periodo risultano ${completion.completed} sessioni completate su ${completion.planned} previste. Meglio pochi allenamenti regolari che forzare il ritmo.`,
      tone: "neutral",
    });
  }

  // Distribution
  const trained = macros.filter((m) => m.level !== "none");
  const untouched = macros.filter((m) => m.level === "none");
  if (trained.length > 0) {
    const top = [...trained].sort((a, b) => b.score - a.score)[0];
    insights.push({
      id: "distribution",
      text: `Il lavoro indicativo è più presente su ${top.labelIt} (${WORK_LEVEL_LABEL[top.level].toLowerCase()}). Non serve allenare tutto al massimo: conta l’equilibrio nel tempo.`,
      tone: "neutral",
    });
  }
  if (untouched.length >= 3 && trained.length > 0) {
    const names = untouched
      .slice(0, 3)
      .map((m) => m.labelIt)
      .join(", ");
    insights.push({
      id: "underworked",
      text: `Macroaree meno coinvolte in questo periodo: ${names}. Se ti senti bene, i prossimi allenamenti potranno bilanciare senza aumentare di colpo il volume.`,
      tone: painOrHard ? "caution" : "neutral",
    });
  }

  // Recovery / pain
  if (painOrHard) {
    insights.push({
      id: "recovery",
      text: "Hai segnalato dolore o difficoltà elevate. Priorità al recupero: non aumentare volume o intensità finché il disagio non si attenua.",
      tone: "caution",
    });
  } else if (completion.completedSecondary > 0) {
    insights.push({
      id: "mobility",
      text: `Hai fatto ${completion.completedSecondary} sessioni di recupero/mobilità. Utile per sostenere la continuità senza sovraccaricare.`,
      tone: "encourage",
    });
  }

  // Progression vs previous period (week → prior week; month → prior month)
  if (period === "week" || period === "month") {
    const now = new Date();
    const prevEnd = new Date(range.start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    if (period === "week") prevStart.setDate(prevStart.getDate() - 6);
    else prevStart.setDate(1);

    const prevRange = {
      start: prevStart,
      end: prevEnd,
      asOf: prevEnd,
    };
    const prevDone = history.filter(
      (s) =>
        isInRange(s.startedAt, prevRange) && s.completionPercent >= 50,
    ).length;
    if (prevDone > 0 || completion.completed > 0) {
      if (completion.completed > prevDone) {
        insights.push({
          id: "progress-up",
          text: `Rispetto al periodo precedente (${prevDone} sessioni) ne hai completate di più (${completion.completed}). Progressione di continuità, non di carico forzato.`,
          tone: painOrHard ? "caution" : "encourage",
        });
      } else if (completion.completed < prevDone && !painOrHard) {
        insights.push({
          id: "progress-down",
          text: `Meno sessioni del periodo precedente (${completion.completed} vs ${prevDone}). Va bene: la costanza si ricostruisce un passo alla volta.`,
          tone: "neutral",
        });
      }
    }
  }

  // Cap to keep UI calm
  return insights.slice(0, 4);
}
