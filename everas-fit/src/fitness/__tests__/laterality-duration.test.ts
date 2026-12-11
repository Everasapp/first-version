import { describe, expect, it } from "vitest";
import { EXERCISE_CATALOG, getExercise } from "../catalog/exercises";
import {
  listLateralityCatalog,
  resolveLaterality,
  type LateralityProtocol,
} from "../laterality";
import { estimateExerciseWorkSec } from "../engine/duration";
import type { ResolvedExercise } from "../types";

const ALL = EXERCISE_CATALOG;

describe("laterality catalog coverage", () => {
  it("classifies every catalog exercise", () => {
    for (const ex of ALL) {
      const lat = resolveLaterality(ex.id);
      expect(lat.protocol).toBeTruthy();
      expect([1, 2]).toContain(lat.sequentialSides);
    }
  });

  it("does not double alternating or bilateral work bouts", () => {
    expect(resolveLaterality("ex-chair-squat").sequentialSides).toBe(1);
    expect(resolveLaterality("ex-dead-bug-easy").sequentialSides).toBe(1);
    expect(resolveLaterality("wu-hip-mobility").protocol).toBe("alternating");
  });

  it("doubles unilateral sequential; contralateral stays one bout", () => {
    expect(resolveLaterality("cd-quad-stretch").sequentialSides).toBe(2);
    expect(resolveLaterality("cd-quad-stretch").protocol).toBe(
      "unilateral_sequential",
    );
    expect(resolveLaterality("cd-quad-stretch").durationIsPerSide).toBe(true);
    expect(resolveLaterality("ex-bird-dog").protocol).toBe("contralateral");
    expect(resolveLaterality("ex-bird-dog").sequentialSides).toBe(1);
  });

  it("hands-free: sideSwitchSec is 0 (no timed mid-set pause)", () => {
    expect(resolveLaterality("cd-quad-stretch").sideSwitchSec).toBe(0);
    expect(resolveLaterality("ex-db-row").sideSwitchSec).toBe(0);
  });

  it("exposes all five protocol kinds in the map", () => {
    const listed = listLateralityCatalog();
    expect(listed.length).toBeGreaterThan(20);
    const protocols = new Set(listed.map((x) => x.protocol));
    for (const p of [
      "bilateral_simultaneous",
      "unilateral_sequential",
      "alternating",
      "contralateral",
      "none",
    ] as LateralityProtocol[]) {
      expect(protocols.has(p)).toBe(true);
    }
  });
});

describe("duration uses real laterality", () => {
  function asResolved(
    id: string,
    overrides: Partial<ResolvedExercise> = {},
  ): ResolvedExercise {
    const definition = getExercise(id)!;
    return {
      definition,
      block: "main",
      sets: 2,
      reps: definition.defaultReps ?? null,
      durationSec: definition.defaultDurationSec ?? null,
      restSec: 60,
      loadKg: null,
      ...overrides,
    };
  }

  it("does not apply a blanket bilateral factor", () => {
    const bilateral = asResolved("ex-chair-squat", {
      reps: 10,
      durationSec: null,
    });
    const unilateral = asResolved("cd-quad-stretch", {
      reps: null,
      durationSec: 30,
    });
    const bi = estimateExerciseWorkSec(bilateral);
    const uni = estimateExerciseWorkSec(unilateral);
    // Bilateral: 10 reps * ~3s * 2 sets
    expect(bi).toBe(10 * (getExercise("ex-chair-squat")!.secondsPerRep || 3) * 2);
    // Unilateral hold: 30s per side × 2 × 2 sets (immediate side change, no pause)
    expect(uni).toBe(30 * 2 * 2);
  });
});
