import { describe, expect, it } from "vitest";
import { resolveLaterality } from "../../laterality";
import { getExercise } from "../../catalog/exercises";
import {
  buildMultiSetVoiceCuePlan,
  confirmRepsMessage,
  setStartMessage,
} from "../sessionVoicePlan";

describe("multi-set voice cue plan", () => {
  it("includes set_start + confirm_reps for every set of unilateral reps", () => {
    const ex = getExercise("ex-side-lying-abduction")!;
    const lat = resolveLaterality(ex.id);
    expect(lat.protocol).toBe("unilateral_sequential");

    const plan = buildMultiSetVoiceCuePlan({
      exerciseId: ex.id,
      sets: 2,
      reps: 10,
      durationSec: null,
      restSec: 45,
      laterality: lat,
    });

    const setStarts = plan.filter((c) => c === "set_start");
    const confirms = plan.filter((c) => c === "confirm_reps");
    const sideChanges = plan.filter((c) => c === "side_switch_pause");

    expect(setStarts).toHaveLength(2);
    expect(confirms).toHaveLength(2);
    // one switch per set (between right and left)
    expect(sideChanges).toHaveLength(2);
    expect(plan.indexOf("confirm_reps")).toBeGreaterThan(plan.indexOf("rep"));
    // second set still has its own start after first rest_end
    const firstRestEnd = plan.indexOf("rest_end");
    const secondSetStart = plan.indexOf("set_start", firstRestEnd);
    expect(secondSetStart).toBeGreaterThan(firstRestEnd);
  });

  it("keeps 10 reps per side (not halved) in the plan contract", () => {
    const lat = resolveLaterality("ex-side-lying-abduction");
    const plan = buildMultiSetVoiceCuePlan({
      exerciseId: "ex-side-lying-abduction",
      sets: 2,
      reps: 10,
      durationSec: null,
      restSec: 40,
      laterality: lat,
    });
    // two sides × two sets → four rep blocks
    expect(plan.filter((c) => c === "rep")).toHaveLength(4);
  });

  it("does not apply side-switch pauses to alternating / bilateral", () => {
    const woodchop = buildMultiSetVoiceCuePlan({
      exerciseId: "ex-standing-woodchop-light",
      sets: 2,
      reps: 10,
      durationSec: null,
      restSec: 45,
      laterality: resolveLaterality("ex-standing-woodchop-light"),
    });
    expect(woodchop.filter((c) => c === "side_switch_pause")).toHaveLength(0);
    expect(woodchop.filter((c) => c === "set_start")).toHaveLength(2);
    expect(woodchop.filter((c) => c === "confirm_reps")).toHaveLength(2);

    const curl = buildMultiSetVoiceCuePlan({
      exerciseId: "ex-db-curl",
      sets: 3,
      reps: 10,
      durationSec: null,
      restSec: 60,
      laterality: resolveLaterality("ex-db-curl"),
    });
    expect(curl.filter((c) => c === "set_start")).toHaveLength(3);
    expect(curl.filter((c) => c === "confirm_reps")).toHaveLength(3);
  });

  it("uses continuous side_change (not pause) for unilateral holds", () => {
    const plan = buildMultiSetVoiceCuePlan({
      exerciseId: "cd-quad-stretch",
      sets: 2,
      reps: null,
      durationSec: 40,
      restSec: 30,
      laterality: resolveLaterality("cd-quad-stretch"),
    });
    expect(plan.filter((c) => c === "side_change")).toHaveLength(2);
    expect(plan.filter((c) => c === "side_switch_pause")).toHaveLength(0);
    expect(plan.filter((c) => c === "confirm_reps")).toHaveLength(0);
  });

  it("builds set start and confirm copy", () => {
    expect(setStartMessage(1, 2, "Abduzione anca da laterale")).toContain("Serie 2 di 2");
    expect(confirmRepsMessage()).toMatch(/ripetizioni/i);
  });
});
