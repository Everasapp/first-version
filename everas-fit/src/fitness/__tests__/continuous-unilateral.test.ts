import { describe, expect, it } from "vitest";
import {
  isContinuousUnilateralHold,
  listLateralityCatalog,
  resolveLaterality,
} from "../laterality";
import { continuousSideChangeMessage, clockSideLabel } from "../session/sessionLaterality";
import { EXERCISE_CATALOG, getExercise } from "../catalog/exercises";

describe("continuous unilateral hold protocol", () => {
  it("classifies every catalog id with a protocol", () => {
    for (const ex of EXERCISE_CATALOG) {
      expect(resolveLaterality(ex.id).protocol).toBeTruthy();
    }
  });

  it("marks timer unilaterals as continuous holds", () => {
    const stretch = getExercise("cd-quad-stretch")!;
    expect(
      isContinuousUnilateralHold(resolveLaterality(stretch.id).protocol, {
        durationSec: stretch.defaultDurationSec,
        reps: stretch.defaultReps,
      }),
    ).toBe(true);

    const suitcase = getExercise("ex-suitcase-hold")!;
    expect(
      isContinuousUnilateralHold(resolveLaterality(suitcase.id).protocol, {
        durationSec: suitcase.defaultDurationSec,
        reps: suitcase.defaultReps,
      }),
    ).toBe(true);
  });

  it("does not apply continuous logic to alternating or bilateral", () => {
    expect(
      isContinuousUnilateralHold(resolveLaterality("wu-hip-mobility").protocol, {
        durationSec: 45,
        reps: null,
      }),
    ).toBe(false);
    expect(
      isContinuousUnilateralHold(resolveLaterality("ex-chair-squat").protocol, {
        durationSec: null,
        reps: 10,
      }),
    ).toBe(false);
    expect(
      isContinuousUnilateralHold(resolveLaterality("ex-bird-dog").protocol, {
        durationSec: null,
        reps: 8,
      }),
    ).toBe(false);
  });

  it("exposes DESTRA/SINISTRA clock labels and mid-change copy", () => {
    const lat = resolveLaterality("cd-quad-stretch");
    expect(clockSideLabel(lat, 0)).toBe("DESTRA");
    expect(clockSideLabel(lat, 1)).toBe("SINISTRA");
    expect(continuousSideChangeMessage(lat)).toContain("Cambio, passa al lato sinistro");
  });

  it("lists unilateral sequential exercises for all levels coverage", () => {
    const listed = listLateralityCatalog().filter(
      (row) => row.protocol === "unilateral_sequential",
    );
    expect(listed.length).toBeGreaterThanOrEqual(10);
  });
});
