/**
 * Propose a training level from onboarding signals.
 * Declared fitness level / experience is the primary criterion.
 * Age, weight and height may refine gently — never decide alone, never auto-penalize.
 */

import type {
  AgeBand,
  FitnessLevel,
  GoalId,
  PreferredSessionMinutes,
} from "@/src/profile/types";

export type LevelRecommendationInput = {
  declaredLevel: FitnessLevel;
  ageBand: AgeBand;
  heightCm: number | null;
  weightKg: number | null;
  goals: GoalId[];
  primaryGoal: GoalId | null;
  /** Planned weekly sessions (from schedule), if available. */
  weeklySessions: number | null;
  preferredSessionMinutes?: PreferredSessionMinutes | null;
};

export type LevelRecommendation = {
  recommended: FitnessLevel;
  declared: FitnessLevel;
  /** Italian explanation lines for the recommendation screen. */
  reasons: string[];
  /** True when recommendation differs from declared experience. */
  differsFromDeclared: boolean;
};

const LEVEL_SCORE: Record<FitnessLevel, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

const SCORE_LEVEL: FitnessLevel[] = ["beginner", "intermediate", "advanced"];

function clampScore(score: number): number {
  return Math.min(2, Math.max(0, score));
}

function scoreToLevel(score: number): FitnessLevel {
  const rounded = Math.round(clampScore(score));
  return SCORE_LEVEL[rounded] ?? "beginner";
}

/** Soft BMI band only when both metrics exist; null if unavailable/invalid. */
export function bodyMassIndex(
  heightCm: number | null,
  weightKg: number | null,
): number | null {
  if (heightCm == null || weightKg == null) return null;
  if (heightCm < 120 || heightCm > 230 || weightKg < 30 || weightKg > 250) return null;
  const meters = heightCm / 100;
  const bmi = weightKg / (meters * meters);
  if (!Number.isFinite(bmi)) return null;
  return Math.round(bmi * 10) / 10;
}

/**
 * Recommend a level. Never move more than one step away from the declared level.
 */
export function recommendFitnessLevel(
  input: LevelRecommendationInput,
): LevelRecommendation {
  const declared = input.declaredLevel;
  let score = LEVEL_SCORE[declared];
  const reasons: string[] = [];

  reasons.push(
    `Parti dall’esperienza che hai indicato: ${labelLevel(declared)}.`,
  );

  const goalSet = new Set(input.goals);
  if (input.primaryGoal) goalSet.add(input.primaryGoal);

  const ambitious =
    goalSet.has("strength") || goalSet.has("muscle") || goalSet.has("bone_health");
  const gentle =
    goalSet.has("wellbeing") ||
    goalSet.has("mobility") ||
    goalSet.has("balance") ||
    goalSet.has("tone");

  if (ambitious && declared !== "beginner") {
    score += 0.15;
    reasons.push(
      "I tuoi obiettivi di forza o composizione supportano un programma con stimolo adeguato.",
    );
  } else if (gentle && !ambitious && declared === "advanced") {
    score -= 0.1;
    reasons.push(
      "Obiettivi orientati a benessere e mobilità: privilegiamo sostenibilità e tecnica.",
    );
  }

  const sessions = input.weeklySessions;
  if (sessions != null && sessions > 0) {
    if (sessions <= 2 && declared === "advanced") {
      score -= 0.25;
      reasons.push(
        "Con poche sessioni a settimana conviene un ritmo più gestibile all’inizio.",
      );
    } else if (sessions >= 5 && declared === "beginner") {
      score += 0.15;
      reasons.push(
        "La frequenza che hai pianificato supporta un percorso con progressione costante.",
      );
    } else if (sessions >= 3) {
      reasons.push(
        `Hai pianificato circa ${sessions} sessioni a settimana: le useremo per il ritmo del programma.`,
      );
    }
  }

  // Age never decides alone; only softens an advanced start when capacity looks limited.
  if (input.ageBand === "50+" && declared === "advanced" && (sessions == null || sessions <= 3)) {
    score -= 0.2;
    reasons.push(
      "Per ripartire in modo sostenibile dopo i 50 anni, un livello intermedio può essere più comodo all’inizio.",
    );
  }

  const bmi = bodyMassIndex(input.heightCm, input.weightKg);
  if (bmi != null && declared === "advanced" && (bmi >= 35 || bmi < 17.5)) {
    score -= 0.2;
    reasons.push(
      "Altezza e peso aiutano a calibrare il carico iniziale in modo più confortevole, senza limitare i tuoi obiettivi.",
    );
  } else if (input.heightCm == null && input.weightKg == null) {
    reasons.push(
      "Senza altezza e peso, la raccomandazione si basa soprattutto sull’esperienza e sugli obiettivi.",
    );
  }

  if (input.preferredSessionMinutes != null && input.preferredSessionMinutes <= 20 && declared === "advanced") {
    score -= 0.15;
    reasons.push(
      "Sessioni brevi: meglio densità e tecnica di un volume avanzato completo.",
    );
  }

  let recommended = scoreToLevel(score);

  // Declared experience is primary: never jump more than one level away.
  const declaredScore = LEVEL_SCORE[declared];
  const recScore = LEVEL_SCORE[recommended];
  if (Math.abs(recScore - declaredScore) > 1) {
    recommended = scoreToLevel(declaredScore + Math.sign(recScore - declaredScore));
  }

  if (recommended === declared) {
    reasons.push(
      "Il livello consigliato coincide con l’esperienza che hai dichiarato.",
    );
  } else {
    reasons.push(
      `Ti proponiamo ${labelLevel(recommended)} come punto di partenza: potrai cambiarlo subito o dal Profilo.`,
    );
  }

  return {
    recommended,
    declared,
    reasons: reasons.slice(0, 4),
    differsFromDeclared: recommended !== declared,
  };
}

function labelLevel(level: FitnessLevel): string {
  if (level === "beginner") return "Principiante";
  if (level === "intermediate") return "Intermedio";
  return "Avanzato";
}

export type LevelChangeSuggestion = {
  suggested: FitnessLevel;
  direction: "up" | "down";
  reasonIt: string;
};

/**
 * Suggest a level change from recent difficulty feedback — never auto-apply.
 */
export function suggestLevelChangeFromFeedback(input: {
  currentLevel: FitnessLevel;
  /** Recent overall feedback values, newest first (ok / too_easy / too_hard / pain). */
  recentFeedback: Array<"ok" | "too_easy" | "too_hard" | "pain" | null | undefined>;
}): LevelChangeSuggestion | null {
  const scored = input.recentFeedback.filter(
    (item): item is "ok" | "too_easy" | "too_hard" | "pain" =>
      item === "ok" || item === "too_easy" || item === "too_hard" || item === "pain",
  );
  if (scored.length < 3) return null;
  if (scored.some((item) => item === "pain")) return null;

  const window = scored.slice(0, 5);
  const tooEasy = window.filter((item) => item === "too_easy").length;
  const tooHard = window.filter((item) => item === "too_hard").length;

  if (tooEasy >= 3 && input.currentLevel !== "advanced") {
    const suggested: FitnessLevel =
      input.currentLevel === "beginner" ? "intermediate" : "advanced";
    return {
      suggested,
      direction: "up",
      reasonIt:
        "Nelle ultime sessioni ti è spesso sembrato troppo facile. Se ti senti pronta, puoi passare a un livello superiore dal Profilo.",
    };
  }

  if (tooHard >= 3 && input.currentLevel !== "beginner") {
    const suggested: FitnessLevel =
      input.currentLevel === "advanced" ? "intermediate" : "beginner";
    return {
      suggested,
      direction: "down",
      reasonIt:
        "Nelle ultime sessioni ti è spesso sembrato troppo impegnativo. Puoi scegliere un livello più gentile dal Profilo, senza perdere lo storico.",
    };
  }

  return null;
}
