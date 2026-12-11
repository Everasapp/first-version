import type { SessionBlock } from "../../types";
import type { SessionExerciseSlot } from "../types";

export type SlotInput =
  | string
  | {
      exerciseId: string;
      setsOverride?: number | null;
      repsOverride?: number | null;
      durationSecOverride?: number | null;
      restSecOverride?: number | null;
    };

function normalize(input: SlotInput): Omit<SessionExerciseSlot, "block" | "order"> {
  if (typeof input === "string") return { exerciseId: input };
  return input;
}

/** Build ordered slots from warmup / main / cooldown lists (ids or override objects). */
export function buildSlots(parts: {
  warmup: SlotInput[];
  main: SlotInput[];
  cooldown: SlotInput[];
  /** Applied to main slots that omit their own overrides. */
  mainDefaults?: {
    setsOverride?: number;
    repsOverride?: number;
    restSecOverride?: number;
  };
}): SessionExerciseSlot[] {
  const slots: SessionExerciseSlot[] = [];
  let order = 0;
  const push = (block: SessionBlock, inputs: SlotInput[], applyMainDefaults: boolean) => {
    for (const raw of inputs) {
      const base = normalize(raw);
      const withDefaults =
        applyMainDefaults && parts.mainDefaults
          ? {
              ...base,
              setsOverride: base.setsOverride ?? parts.mainDefaults.setsOverride ?? null,
              repsOverride: base.repsOverride ?? parts.mainDefaults.repsOverride ?? null,
              restSecOverride:
                base.restSecOverride ?? parts.mainDefaults.restSecOverride ?? null,
            }
          : base;
      slots.push({ ...withDefaults, block, order: order++ });
    }
  };
  push("warmup", parts.warmup, false);
  push("main", parts.main, true);
  push("cooldown", parts.cooldown, false);
  return slots;
}
