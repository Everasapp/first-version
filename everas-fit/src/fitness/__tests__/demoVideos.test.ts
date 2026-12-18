import { describe, expect, it } from "vitest";
import { getExercise } from "../catalog/exercises";
import { lateralityForItem } from "../session/sessionLaterality";
import {
  EXERCISE_DEMO_VIDEO_BY_ID,
  resolveExerciseVideoSrc,
} from "../visuals";
import type { ResolvedExercise } from "../types";

const WARMUP_IDS = [
  "wu-march-place",
  "wu-step-touch",
  "wu-shoulder-circles",
  "wu-hip-mobility",
  "wu-arm-mobility",
] as const;

const MAIN_BW_IDS = [
  "ex-bodyweight-squat",
  "ex-tempo-squat-bodyweight",
  "ex-reverse-lunge-bodyweight",
  "ex-lateral-lunge",
  "ex-standing-hip-abduction",
  "ex-calf-raise-bodyweight",
] as const;

/** Intermediate demos already wired (upper + bridge/raise/dead-bug/woodchop). */
const INTERMEDIATE_UPPER_IDS = [
  "ex-incline-pushup-counter",
  "ex-db-row",
  "ex-tricep-kickback",
  "ex-glute-bridge-march",
  "ex-lateral-raise",
  "ex-dead-bug-extended",
  "ex-standing-woodchop-light",
] as const;

/** Cool-down stretch demos (breathing stays image-only). */
const COOLDOWN_VIDEO_IDS = [
  "cd-chest-open",
  "cd-quad-stretch",
  "cd-hamstring-hinge",
  "cd-figure-four",
  "cd-upper-trap-stretch",
  "cd-gentle-spine-stretch",
  "cd-full-body-soft-stretch",
] as const;

/** Equipment / different-pattern IDs must NOT receive bodyweight demo clips. */
const MUST_NOT_HAVE_DEMO = [
  "ex-chair-squat",
  "ex-squat-touch-chair",
  "ex-reverse-lunge-support",
  "ex-calf-raise-support",
  "ex-side-lying-abduction",
] as const;

function asResolved(id: string): ResolvedExercise {
  const definition = getExercise(id);
  if (!definition) throw new Error(`missing ${id}`);
  return {
    definition,
    block: "main",
    sets: 2,
    reps: 10,
    durationSec: null,
    restSec: 50,
    loadKg: null,
  };
}

describe("exercise demo videos (all levels)", () => {
  it("maps warmups and bodyweight mains to mp4 assets", () => {
    for (const id of [
      ...WARMUP_IDS,
      ...MAIN_BW_IDS,
      ...INTERMEDIATE_UPPER_IDS,
      ...COOLDOWN_VIDEO_IDS,
    ]) {
      expect(EXERCISE_DEMO_VIDEO_BY_ID[id]).toMatch(/^\/videos\/exercises\/.+\.mp4$/);
      const ex = getExercise(id);
      expect(ex).not.toBeNull();
      // Catalog videoSrc mirrors the map so GuidedWorkoutSession fallback stays aligned.
      expect(ex?.videoSrc).toBe(EXERCISE_DEMO_VIDEO_BY_ID[id]);
    }
  });

  it("resolves demos for beginner, intermediate, and advanced (level-agnostic)", () => {
    for (const level of ["beginner", "intermediate", "advanced"] as const) {
      for (const id of [
        ...WARMUP_IDS,
        ...MAIN_BW_IDS,
        ...INTERMEDIATE_UPPER_IDS,
        ...COOLDOWN_VIDEO_IDS,
      ]) {
        expect(resolveExerciseVideoSrc(id, level)).toBe(EXERCISE_DEMO_VIDEO_BY_ID[id]);
      }
    }
  });

  it("keeps cd-breathing image-only until the breathing clip arrives", () => {
    expect(EXERCISE_DEMO_VIDEO_BY_ID["cd-breathing"]).toBeUndefined();
    expect(resolveExerciseVideoSrc("cd-breathing", "intermediate")).toBeUndefined();
    expect(getExercise("cd-breathing")?.videoSrc).toBeFalsy();
  });

  it("does not attach bodyweight clips to chair/support/side-lying variants", () => {
    for (const id of MUST_NOT_HAVE_DEMO) {
      expect(EXERCISE_DEMO_VIDEO_BY_ID[id]).toBeUndefined();
      expect(resolveExerciseVideoSrc(id, "intermediate")).toBeUndefined();
    }
  });

  it("keeps unilateral laterality for alternating lunges, abduction, row and kickback", () => {
    for (const id of [
      "ex-reverse-lunge-bodyweight",
      "ex-lateral-lunge",
      "ex-standing-hip-abduction",
      "ex-db-row",
      "ex-tricep-kickback",
    ] as const) {
      const lat = lateralityForItem(asResolved(id));
      expect(lat.protocol).toBe("unilateral_sequential");
      expect(lat.sideSwitchSec).toBe(0);
      expect(lat.sideLabels?.first).toBeTruthy();
      expect(lat.sideLabels?.second).toBeTruthy();
    }
  });

  it("maps primary dumbbell-row.mp4 (not the spare variant) for ex-db-row", () => {
    expect(EXERCISE_DEMO_VIDEO_BY_ID["ex-db-row"]).toBe(
      "/videos/exercises/dumbbell-row.mp4",
    );
  });

  it("keeps alternating mains without mid-set side_switch pause", () => {
    for (const id of [
      "ex-glute-bridge-march",
      "ex-dead-bug-extended",
      "ex-standing-woodchop-light",
    ] as const) {
      const lat = lateralityForItem(asResolved(id));
      expect(lat.protocol).toBe("alternating");
      expect(lat.sideSwitchSec).toBe(0);
    }
    expect(lateralityForItem(asResolved("ex-lateral-raise")).protocol).toBe(
      "bilateral_simultaneous",
    );
  });

  it("keeps cool-down laterality with automatic side change and no mid-set pause", () => {
    for (const id of [
      "cd-chest-open",
      "cd-hamstring-hinge",
      "cd-gentle-spine-stretch",
      "cd-full-body-soft-stretch",
    ] as const) {
      expect(lateralityForItem(asResolved(id)).protocol).toBe(
        "bilateral_simultaneous",
      );
    }
    for (const id of [
      "cd-quad-stretch",
      "cd-figure-four",
      "cd-upper-trap-stretch",
    ] as const) {
      const lat = lateralityForItem(asResolved(id));
      expect(lat.protocol).toBe("unilateral_sequential");
      expect(lat.sideSwitchSec).toBe(0);
    }
  });
});
