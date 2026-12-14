import { levelLabel } from "@/src/profile/labels";
import { readUserProfile } from "@/src/profile/storage";
import { getExercise } from "../catalog/exercises";
import {
  adaptationContextFromProfile,
  getSessionTemplateForLevel,
  resolveTrainingSession,
} from "../engine";
import { getNextSessionIndex } from "../engine/rotation";
import { getProgram } from "../programs/total-body-beginner";
import { programWeekNumber, resolveSetsAndReps } from "../progression";
import { latestFeedback, readWorkoutHistory } from "../storage";
import type {
  EquipmentId,
  ResolvedExercise,
  SessionPrepMeta,
  UserProgramSettings,
} from "../types";

const EQUIPMENT_IT: Record<EquipmentId, string> = {
  none: "Corpo libero",
  chair: "Sedia stabile",
  wall: "Parete",
  dumbbells: "Manubri",
  mat: "Tappetino",
  support: "Supporto",
  bands: "Elastici",
  other: "Altro supporto (gradino/piano)",
};

function muscleIt(muscle: string): string {
  const map: Record<string, string> = {
    gambe: "Gambe",
    glutei: "Glutei",
    petto: "Petto",
    schiena: "Schiena",
    spalle: "Spalle",
    bicipiti: "Braccia",
    core: "Core",
    polpacci: "Polpacci",
    mobilita: "Mobilità",
    "cardio-leggero": "Cardio leggero",
  };
  return map[muscle] ?? muscle;
}

function collectMuscles(queue: ResolvedExercise[]): string[] {
  const set = new Set<string>();
  for (const item of queue) {
    if (item.block !== "main") continue;
    for (const m of item.definition.primaryMuscles) set.add(muscleIt(m));
  }
  return [...set];
}

function collectSuggestedLoads(queue: ResolvedExercise[]): string[] {
  const lines: string[] = [];
  for (const item of queue) {
    if (item.loadKg == null) continue;
    lines.push(`${item.definition.nameIt}: ${item.loadKg} kg`);
  }
  return lines.slice(0, 8);
}

function collectAlternatives(queue: ResolvedExercise[]): string[] {
  const lines: string[] = [];
  for (const item of queue) {
    if (!item.definition.noEquipmentVariantId) continue;
    const alt = getExercise(item.definition.noEquipmentVariantId);
    if (alt) {
      lines.push(`Senza attrezzo: ${item.definition.nameIt} → ${alt.nameIt}`);
    }
  }
  return [...new Set(lines)].slice(0, 6);
}

export type BuiltSessionQueue = {
  queue: ResolvedExercise[];
  week: number;
  gated: boolean;
  sessionName: string;
  estimatedMinutes: number;
  preferredMinutes: number | null;
  durationNote: string | null;
  durationAlternativeMinutes: number | null;
  isDevelopmentPreview: boolean;
  disclaimer: string | null;
  sessionIndex: number | null;
  prep: SessionPrepMeta;
};

function buildLegacyQueue(settings: UserProgramSettings): BuiltSessionQueue {
  const program = getProgram(settings.programId);
  if (!program) {
    return {
      queue: [],
      week: 1,
      gated: false,
      sessionName: "Allenamento",
      estimatedMinutes: 30,
      preferredMinutes: null,
      durationNote: null,
      durationAlternativeMinutes: null,
      isDevelopmentPreview: false,
      disclaimer: null,
      sessionIndex: null,
      prep: {
        sessionName: "Allenamento",
        sessionNumber: 1,
        levelLabel: "Beginner",
        estimatedMinutes: 30,
        muscleGroups: [],
        requiredEquipment: [],
        optionalAccessories: ["Acqua", "Asciugamano"],
        suggestedLoads: [],
        equipmentAlternatives: [],
        everaIntro: "Ciao, sono Evera. Prepariamoci con calma.",
        sessionKind: "primary",
        advancesCursor: true,
        sessionIndex: null,
        disclaimer: null,
      },
    };
  }

  const week = Math.min(
    program.weeksTotal,
    programWeekNumber(settings.startDate),
  );
  const { sets, reps, gated } = resolveSetsAndReps({
    program,
    week,
    setsOverride: settings.setsOverride,
    repsOverride: settings.repsOverride,
    recentFeedback: latestFeedback(),
  });

  const queue: ResolvedExercise[] = [];

  for (const id of settings.warmupExerciseIds) {
    const definition = getExercise(id);
    if (!definition) continue;
    queue.push({
      definition,
      block: "warmup",
      sets: 1,
      reps: null,
      durationSec: definition.defaultDurationSec,
      restSec: definition.defaultRestSec,
      loadKg: null,
    });
  }

  const mains = [...settings.mainExercises]
    .filter((item) => item.enabled)
    .sort((a, b) => a.order - b.order);

  for (const item of mains) {
    let definition = getExercise(item.exerciseId);
    if (!definition) continue;

    if (
      !settings.useDumbbells &&
      definition.noEquipmentVariantId &&
      definition.suggestedLoadKg
    ) {
      definition = getExercise(definition.noEquipmentVariantId) ?? definition;
    }

    const loadKg =
      settings.useDumbbells && definition.suggestedLoadKg
        ? settings.dumbbellKg
        : null;

    queue.push({
      definition,
      block: "main",
      sets,
      reps: definition.defaultReps ? reps : null,
      durationSec: definition.defaultDurationSec,
      restSec: settings.restSec || definition.defaultRestSec,
      loadKg,
    });
  }

  for (const id of settings.cooldownExerciseIds) {
    const definition = getExercise(id);
    if (!definition) continue;
    queue.push({
      definition,
      block: "cooldown",
      sets: 1,
      reps: null,
      durationSec: definition.defaultDurationSec,
      restSec: definition.defaultRestSec,
      loadKg: null,
    });
  }

  const equipment = [
    ...new Set(
      queue.flatMap((item) =>
        item.definition.equipment.filter((id) => id !== "none"),
      ),
    ),
  ].map((id) => EQUIPMENT_IT[id] ?? id);

  return {
    queue,
    week,
    gated,
    sessionName: program.nameIt,
    estimatedMinutes: program.estimatedMinutes,
    preferredMinutes: null,
    durationNote: null,
    durationAlternativeMinutes: null,
    isDevelopmentPreview: false,
    disclaimer: null,
    sessionIndex: null,
    prep: {
      sessionName: program.nameIt,
      sessionNumber: 1,
      levelLabel: "Beginner",
      estimatedMinutes: program.estimatedMinutes,
      muscleGroups: collectMuscles(queue),
      requiredEquipment: equipment,
      optionalAccessories: ["Acqua", "Asciugamano"],
      suggestedLoads: collectSuggestedLoads(queue),
      equipmentAlternatives: collectAlternatives(queue),
      everaIntro: `Ciao, sono Evera. Benvenuta in ${program.nameIt}. Andremo con calma.`,
      sessionKind: "primary",
      advancesCursor: true,
      sessionIndex: null,
      disclaimer: null,
    },
  };
}

export type BuildSessionOptions = {
  /** Second daily slot: mobility/recovery without advancing the 7-session cursor. */
  sessionKind?: "primary" | "secondary_mobility";
};

/** Prefer Adaptive Training Engine when a local profile exists. */
export function buildSessionQueue(
  settings: UserProgramSettings,
  options: BuildSessionOptions = {},
): BuiltSessionQueue {
  const sessionKind = options.sessionKind ?? "primary";
  const profile = typeof window !== "undefined" ? readUserProfile() : null;

  if (profile) {
    const history = readWorkoutHistory();
    const completedAtLevel = history.filter(
      (session) => session.completionPercent >= 50,
    ).length;
    const index =
      sessionKind === "secondary_mobility"
        ? 6
        : getNextSessionIndex(profile.nextSessionIndexByLevel, profile.level);
    const template =
      sessionKind === "secondary_mobility"
        ? {
            ...getSessionTemplateForLevel(profile.level, 6),
            nameIt: "Sessione leggera · mobilità e respirazione",
            nameEn: "Light mobility secondary session",
            id: "secondary-mobility-daily",
          }
        : getSessionTemplateForLevel(profile.level, index);
    const resolved = resolveTrainingSession(
      template,
      adaptationContextFromProfile(profile, {
        recentFeedback: latestFeedback(),
        sessionsCompletedAtLevel: completedAtLevel,
      }),
    );
    const week = Math.min(12, programWeekNumber(settings.startDate));
    const advancesCursor = sessionKind === "primary";
    const sessionNumber = index + 1;
    const everaIntro =
      sessionKind === "secondary_mobility"
        ? `Ciao, sono Evera. Questa è la sessione leggera di oggi: mobilità, stretching e respirazione. Non sostituisce la sessione principale del ciclo.`
        : resolved.everaIntro;

    const prep: SessionPrepMeta = {
      sessionName: resolved.template.nameIt,
      sessionNumber,
      levelLabel: levelLabel(profile.level),
      estimatedMinutes: resolved.estimatedDurationMin,
      muscleGroups: collectMuscles(resolved.queue),
      requiredEquipment: resolved.requiredEquipment.map(
        (id) => EQUIPMENT_IT[id] ?? id,
      ),
      optionalAccessories: ["Acqua", "Asciugamano"],
      suggestedLoads: collectSuggestedLoads(resolved.queue),
      equipmentAlternatives: collectAlternatives(resolved.queue),
      everaIntro,
      sessionKind,
      advancesCursor,
      sessionIndex: index,
      disclaimer: resolved.validationDisclaimerIt,
    };

    return {
      queue: resolved.queue,
      week,
      gated: resolved.progressionSuggestion?.requiresConfirmation === true,
      sessionName: resolved.template.nameIt,
      estimatedMinutes: resolved.estimatedDurationMin,
      preferredMinutes: resolved.durationFit.preferredMinutes,
      durationNote: resolved.durationFit.noteIt,
      durationAlternativeMinutes: resolved.durationFit.alternativeMinutes,
      isDevelopmentPreview: resolved.isDevelopmentPreview,
      disclaimer: resolved.validationDisclaimerIt,
      sessionIndex: index,
      prep,
    };
  }

  const legacy = buildLegacyQueue(settings);
  if (sessionKind === "secondary_mobility") {
    return {
      ...legacy,
      prep: {
        ...legacy.prep,
        sessionKind: "secondary_mobility",
        advancesCursor: false,
        sessionName: "Sessione leggera · mobilità",
        everaIntro:
          "Ciao, sono Evera. Sessione leggera di mobilità e respirazione.",
      },
    };
  }
  return legacy;
}

/** Equipment labels needed when entering a new block. */
export function equipmentForBlock(
  queue: ResolvedExercise[],
  block: "warmup" | "main" | "cooldown",
): string[] {
  const set = new Set<string>();
  for (const item of queue) {
    if (item.block !== block) continue;
    for (const id of item.definition.equipment) {
      if (id !== "none") set.add(EQUIPMENT_IT[id] ?? id);
    }
  }
  return [...set];
}
