import { describe, expect, it } from "vitest";
import { resolveLaterality, isContinuousUnilateralHold } from "../../laterality";
import { listLateralityCatalog } from "../../laterality";
import { getExercise, EXERCISE_CATALOG } from "../../catalog/exercises";
import { sideSwitchMessage } from "../sessionLaterality";

describe("unilateral reps set = both sides", () => {
  it("classifies every unilateral sequential exercise for hands-free both-sides sets", () => {
    const unilateral = listLateralityCatalog().filter(
      (row) => row.protocol === "unilateral_sequential",
    );
    expect(unilateral.length).toBeGreaterThan(8);

    for (const row of unilateral) {
      const ex = getExercise(row.id);
      expect(ex).toBeTruthy();
      const lat = resolveLaterality(row.id);
      expect(lat.sequentialSides).toBe(2);
      expect(lat.durationIsPerSide).toBe(true);
      // Side change copy never asks for a timed rest between sides
      expect(sideSwitchMessage(lat)).not.toMatch(/secondi/i);
    }
  });

  it("keeps alternating exercises out of sequential both-sides logic", () => {
    for (const id of [
      "wu-hip-mobility",
      "ex-dead-bug-easy",
      "ex-standing-woodchop-light",
      "ex-low-step-up",
      "ex-bird-dog",
    ]) {
      const lat = resolveLaterality(id);
      expect(lat.sequentialSides).toBe(1);
    }
  });

  it("treats side-lying abduction as sequential reps (not continuous hold)", () => {
    const ex = getExercise("ex-side-lying-abduction")!;
    expect(ex.defaultReps).toBeTruthy();
    expect(ex.defaultDurationSec).toBeNull();
    const lat = resolveLaterality(ex.id);
    expect(
      isContinuousUnilateralHold(lat.protocol, {
        durationSec: ex.defaultDurationSec,
        reps: ex.defaultReps,
      }),
    ).toBe(false);
  });

  it("covers all catalog ids with a laterality protocol", () => {
    for (const ex of EXERCISE_CATALOG) {
      expect(resolveLaterality(ex.id).protocol).toBeTruthy();
    }
  });
});
