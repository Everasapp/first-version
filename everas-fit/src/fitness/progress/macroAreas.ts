import type { MuscleGroup } from "@/src/fitness/types";

export type MacroAreaId =
  | "shoulders"
  | "chest"
  | "back"
  | "arms"
  | "core"
  | "glutes"
  | "thighs"
  | "calves";

export type WorkLevel = "none" | "light" | "moderate" | "high";

export type MacroAreaDef = {
  id: MacroAreaId;
  labelIt: string;
  muscles: MuscleGroup[];
  imagePath: string;
};

/** Ordered UI list — 8 macro areas. Assets supplied by design (512×512). */
export const MACRO_AREAS: MacroAreaDef[] = [
  {
    id: "shoulders",
    labelIt: "Spalle",
    muscles: ["spalle"],
    imagePath: "/placeholders/anatomy/muscle-shoulders.webp",
  },
  {
    id: "chest",
    labelIt: "Petto",
    muscles: ["petto"],
    imagePath: "/placeholders/anatomy/muscle-chest.webp",
  },
  {
    id: "back",
    labelIt: "Schiena",
    muscles: ["schiena"],
    imagePath: "/placeholders/anatomy/muscle-back.webp",
  },
  {
    id: "arms",
    labelIt: "Braccia",
    muscles: ["bicipiti"],
    imagePath: "/placeholders/anatomy/muscle-arms.webp",
  },
  {
    id: "core",
    labelIt: "Addome e core",
    muscles: ["core"],
    imagePath: "/placeholders/anatomy/muscle-core.webp",
  },
  {
    id: "glutes",
    labelIt: "Glutei",
    muscles: ["glutei"],
    imagePath: "/placeholders/anatomy/muscle-glutes.webp",
  },
  {
    id: "thighs",
    labelIt: "Cosce",
    muscles: ["gambe"],
    imagePath: "/placeholders/anatomy/muscle-thighs.webp",
  },
  {
    id: "calves",
    labelIt: "Polpacci",
    muscles: ["polpacci"],
    imagePath: "/placeholders/anatomy/muscle-calves.webp",
  },
];

export const WORK_LEVEL_LABEL: Record<WorkLevel, string> = {
  none: "Non allenato",
  light: "Leggero",
  moderate: "Moderato",
  high: "Alto",
};

export function muscleToMacroId(muscle: MuscleGroup): MacroAreaId | null {
  for (const area of MACRO_AREAS) {
    if (area.muscles.includes(muscle)) return area.id;
  }
  return null;
}
