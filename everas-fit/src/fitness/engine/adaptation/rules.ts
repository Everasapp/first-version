/**
 * Deterministic adaptation rules for EverasFit Adaptive Training Engine.
 * Age/life phase → priorities & composition hooks. Level/feedback/equipment → difficulty.
 * Never invent physical limits from age alone. Never auto-escalate from a single "too easy".
 */

import type { AdaptationAdjustments, AdaptationContext, ProgressionSuggestion } from "../types";
import { mergePriorities } from "./priorities";

export function computeAdaptations(context: AdaptationContext): AdaptationAdjustments {
  const priorities = mergePriorities(context.ageBand, context.lifePhase);
  const notes: string[] = [];

  let setsDelta = 0;
  let repsDelta = 0;
  let restSecDelta = 0;
  let loadScale = 1;
  let preferLowImpact = false;
  const emphasizeBalance =
    priorities.includes("balance") || priorities.includes("stability");
  const emphasizeMobility = priorities.includes("mobility");
  const emphasizeStrength =
    priorities.includes("strength") || priorities.includes("bone_health");
  const emphasizeBoneHealth = priorities.includes("bone_health");
  const emphasizePosture = priorities.includes("posture");

  // Standing/seated mobility track: composition choice for autonomy / no-mat — not an intensity cut.
  const preferStandingMobility =
    !context.equipmentIds.includes("mat") ||
    (priorities.includes("functional_autonomy") &&
      (context.ageBand === "50+" || context.ageBand === "40-49"));

  if (emphasizeBalance) {
    notes.push("Priorità equilibrio/stabilità: composizione con esercizi di equilibrio quando appropriato.");
  }
  if (emphasizeMobility) {
    notes.push("Priorità mobilità: blocco mobilità complementare quando la sessione è di forza.");
  }
  if (emphasizeStrength) {
    notes.push("Priorità forza: mantieni stimolo di forza; niente riduzione automatica per età.");
  }
  if (emphasizeBoneHealth) {
    notes.push("Priorità salute ossea: privilegi pattern in carico funzionale sostenibili.");
  }
  if (emphasizePosture) {
    notes.push("Priorità postura: possibile inserimento di lavoro scapolare/posturale.");
  }
  if (preferStandingMobility) {
    notes.push(
      "Preferenza traccia in piedi/seduta per mobilità (attrezzatura o autonomia funzionale).",
    );
  }

  const goalSet = new Set(context.goals);
  if (context.primaryGoal) goalSet.add(context.primaryGoal);

  if (goalSet.has("mobility") || goalSet.has("balance")) {
    restSecDelta += 5;
  }
  if (goalSet.has("endurance") || goalSet.has("body_comp")) {
    restSecDelta -= 5;
    notes.push(
      "Obiettivo composizione/resistenza: recuperi leggermente più corti se la tecnica resta buona.",
    );
  }
  if (goalSet.has("strength") || context.primaryGoal === "strength") {
    restSecDelta += 5;
    notes.push("Obiettivo forza: recuperi un po' più lunghi tra le serie principali.");
  }
  if (goalSet.has("muscle") || context.primaryGoal === "muscle") {
    if (context.level !== "beginner") setsDelta += 0;
    restSecDelta += 5;
    notes.push("Obiettivo massa: densità da template con recuperi adeguati all’ipertrofia.");
  }
  if (goalSet.has("bone_health") || context.primaryGoal === "bone_health") {
    notes.push("Obiettivo ossa: privilegia pattern in carico sostenibili dal template.");
  }
  if (goalSet.has("tone") || context.primaryGoal === "tone") {
    notes.push("Obiettivo tonificazione: volume bilanciato dal livello e dalla disponibilità.");
  }

  let interruptOnPain = false;

  if (context.recentFeedback === "pain") {
    preferLowImpact = true;
    interruptOnPain = true;
    // Future sessions: prefer low-impact variants — do NOT suggest continuing the painful set with lower load.
    notes.push(
      "Feedback dolore: interrompi l'esercizio. Nessun suggerimento di continuare a carico ridotto.",
    );
  } else if (context.recentFeedback === "too_hard") {
    preferLowImpact = true;
    repsDelta -= 1;
    restSecDelta += 10;
    loadScale = Math.min(loadScale, 0.9);
    notes.push("Sessione precedente troppo difficile: riduzione moderata di volume/carico.");
  } else if (context.recentFeedback === "too_easy") {
    notes.push(
      "Sessione precedente troppo facile: aumento solo dopo conferma, su un solo asse (serie O rip O carico).",
    );
  }

  // Confirmed progression: apply exactly one axis.
  if (context.confirmedProgressionAxis === "reps") {
    repsDelta += 1;
    notes.push("Progressione confermata: +1 ripetizione.");
  } else if (context.confirmedProgressionAxis === "sets") {
    setsDelta += 1;
    notes.push("Progressione confermata: +1 serie.");
  } else if (context.confirmedProgressionAxis === "load") {
    loadScale = Math.min(1.15, loadScale * 1.1);
    notes.push("Progressione confermata: lieve aumento carico suggerito.");
  }

  if (!context.equipmentIds.includes("dumbbells")) {
    loadScale = 0;
    notes.push("Nessun manubrio: varianti a corpo libero quando disponibili.");
  } else if (context.dumbbellWeightsKg.length > 0) {
    notes.push(
      `Manubri disponibili: ${context.dumbbellWeightsKg.join(", ")} kg.`,
    );
  }

  // Level templates already encode volume (sets/reps/rest overrides).
  // Do not stack automatic +reps from age or +sets from advanced on top of templates.
  if (context.level === "beginner") {
    restSecDelta += 5;
    notes.push("Livello principiante: recuperi un po' più lunghi; volume dal template.");
  } else if (context.level === "intermediate") {
    restSecDelta -= 5;
    notes.push(
      "Livello intermedio: recuperi leggermente più corti; volume già definito dal template.",
    );
  } else if (context.level === "advanced") {
    restSecDelta -= 5;
    notes.push(
      "Livello avanzato: densità da template; nessun +serie automatico oltre al piano.",
    );
  }

  return {
    setsDelta,
    repsDelta,
    restSecDelta,
    preferLowImpact,
    preferStandingMobility,
    emphasizeBalance,
    emphasizeMobility,
    emphasizeStrength,
    emphasizeBoneHealth,
    emphasizePosture,
    loadScale,
    interruptOnPain,
    suggestContinueWithLowerLoad: false,
    complementaryExerciseIds: [],
    notes,
  };
}

/** Suggest a single-axis progression; never apply without confirmation; never on pain. */
export function suggestProgression(
  context: AdaptationContext,
): ProgressionSuggestion | null {
  if (context.recentFeedback === "pain") {
    return {
      axis: "reps",
      labelIt: "Nessuna progressione: priorità al recupero dopo dolore.",
      requiresConfirmation: true,
      blocked: true,
      blockReason: "Dolore segnalato: interrompi e non aumentare.",
    };
  }
  if (context.recentFeedback !== "too_easy") return null;

  // Prefer reps first for beginner, then sets, then load — one at a time.
  const axis =
    context.sessionsCompletedAtLevel < 4
      ? "reps"
      : context.sessionsCompletedAtLevel < 8
        ? "sets"
        : "load";

  const labels = {
    reps: "Proposta: +1 ripetizione (conferma richiesta).",
    sets: "Proposta: +1 serie (conferma richiesta).",
    load: "Proposta: lieve aumento carico (conferma richiesta).",
  } as const;

  return {
    axis,
    labelIt: labels[axis],
    requiresConfirmation: true,
    blocked: false,
    blockReason: null,
  };
}
