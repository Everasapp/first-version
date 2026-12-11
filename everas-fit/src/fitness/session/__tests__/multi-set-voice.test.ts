import { describe, expect, it } from "vitest";
import { resolveLaterality } from "../../laterality";
import { getExercise } from "../../catalog/exercises";
import {
  buildMultiSetVoiceCuePlan,
  expectedSideSwitch,
  setStartMessage,
} from "../sessionVoicePlan";
import { estimateExerciseWorkSec } from "../../engine/duration";
import type { ResolvedExercise } from "../../types";

describe("hands-free multi-set unilateral flow", () => {
  it("runs both sides inside one set with immediate side_change and no confirm", () => {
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

    expect(plan.filter((c) => c === "set_start")).toHaveLength(2);
    expect(plan.filter((c) => c === "side_change")).toHaveLength(2);
    expect(plan.filter((c) => c === "rep")).toHaveLength(4); // 2 sides × 2 sets
    // Rest only after the last set (before next exercise) — never between sets
    expect(plan.filter((c) => c === "rest_start")).toHaveLength(1);
    expect(plan.filter((c) => c === "countdown")).toHaveLength(1);
    expect(plan.some((c) => c === "confirm_reps" as never)).toBe(false);

    const firstSideChange = plan.indexOf("side_change");
    const secondSetStart = plan.indexOf("set_start", 1);
    const firstRest = plan.indexOf("rest_start");
    expect(firstSideChange).toBeGreaterThan(-1);
    // Second set starts before any rest
    expect(secondSetStart).toBeGreaterThan(firstSideChange);
    expect(firstRest).toBeGreaterThan(secondSetStart);
  });

  it("does not add switch-pause seconds to unilateral duration estimates", () => {
    const definition = getExercise("ex-side-lying-abduction")!;
    const item: ResolvedExercise = {
      definition,
      block: "main",
      sets: 2,
      reps: 10,
      durationSec: null,
      restSec: 45,
      loadKg: null,
    };
    const spr = definition.secondsPerRep || 3;
    // 10 reps × spr × 2 sides × 2 sets — no 10s switch pauses
    expect(estimateExerciseWorkSec(item)).toBe(10 * spr * 2 * 2);
  });

  it("keeps alternating / bilateral without side_change", () => {
    const woodchop = buildMultiSetVoiceCuePlan({
      exerciseId: "ex-standing-woodchop-light",
      sets: 2,
      reps: 10,
      durationSec: null,
      restSec: 45,
      laterality: resolveLaterality("ex-standing-woodchop-light"),
    });
    expect(woodchop.filter((c) => c === "side_change")).toHaveLength(0);
    expect(woodchop.filter((c) => c === "set_start")).toHaveLength(2);

    const curl = buildMultiSetVoiceCuePlan({
      exerciseId: "ex-db-curl",
      sets: 3,
      reps: 10,
      durationSec: null,
      restSec: 60,
      laterality: resolveLaterality("ex-db-curl"),
    });
    expect(curl.filter((c) => c === "side_change")).toHaveLength(0);
    expect(curl.filter((c) => c === "set_start")).toHaveLength(3);
  });

  it("announces side change without rest seconds copy", () => {
    const lat = resolveLaterality("ex-side-lying-abduction");
    const msg = expectedSideSwitch(lat);
    expect(msg).toMatch(/Cambio/i);
    expect(msg).not.toMatch(/secondi/i);
    expect(setStartMessage(1, 2, "Abduzione")).toContain("Serie 2 di 2");
  });
});
