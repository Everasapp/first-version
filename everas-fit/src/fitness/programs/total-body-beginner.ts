import type { ProgramDefinition, ProgressionBand } from "../types";

export const TOTAL_BODY_BEGINNER_PROGRESSION: ProgressionBand[] = [
  { weekFrom: 1, weekTo: 2, sets: 1, repsMin: 8, repsMax: 10 },
  { weekFrom: 3, weekTo: 4, sets: 2, repsMin: 8, repsMax: 10 },
  { weekFrom: 5, weekTo: 6, sets: 2, repsMin: 10, repsMax: 12 },
  { weekFrom: 7, weekTo: 8, sets: 2, repsMin: 10, repsMax: 12 },
  { weekFrom: 9, weekTo: 10, sets: 2, repsMin: 10, repsMax: 12 },
  { weekFrom: 11, weekTo: 12, sets: 3, repsMin: 10, repsMax: 12 },
];

export const TOTAL_BODY_BEGINNER: ProgramDefinition = {
  id: "prog-total-body-beginner-v1",
  slug: "total-body-beginner",
  nameIt: "Total Body Beginner",
  nameEn: "Total Body Beginner",
  audience: "Donne over 50, livello principiante, focus su forza funzionale e benessere",
  level: "beginner",
  weeksTotal: 12,
  estimatedMinutes: 35,
  warmupExerciseIds: [
    "wu-march-place",
    "wu-shoulder-circles",
    "wu-arm-mobility",
    "wu-hip-mobility",
    "wu-ankle-mobility",
  ],
  mainExerciseIds: [
    "ex-chair-squat",
    "ex-wall-pushup",
    "ex-db-row",
    "ex-db-curl",
    "ex-lateral-raise",
    "ex-glute-bridge",
    "ex-calf-raise-support",
    "ex-dead-bug-easy",
  ],
  cooldownExerciseIds: [
    "cd-chest-open",
    "cd-quad-stretch",
    "cd-hamstring-hinge",
    "cd-breathing",
  ],
  progression: TOTAL_BODY_BEGINNER_PROGRESSION,
  disclaimer:
    "EverasFit non è uno strumento medico e non sostituisce il parere di un professionista sanitario. Questo programma non è riabilitazione né trattamento medico.",
};

export const PROGRAMS = [TOTAL_BODY_BEGINNER] as const;

export function getProgram(id: string) {
  return PROGRAMS.find((program) => program.id === id) ?? null;
}
