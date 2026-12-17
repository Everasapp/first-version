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
    for (const id of [...WARMUP_IDS, ...MAIN_BW_IDS]) {
      expect(EXERCISE_DEMO_VIDEO_BY_ID[id]).toMatch(/^\/videos\/exercises\/.+\.mp4$/);
      expect(getExercise(id)).not.toBeNull();
    }
  });

  it("resolves demos for beginner, intermediate, and advanced", () => {
    for (const level of ["beginner", "intermediate", "advanced"] as const) {
      expect(resolveExerciseVideoSrc("wu-march-place", level)).toContain("warmup-march");
      expect(resolveExerciseVideoSrc("ex-bodyweight-squat", level)).toContain(
        "bodyweight-squat",
      );
      expect(resolveExerciseVideoSrc("ex-reverse-lunge-bodyweight", level)).toContain(
        "reverse-lunge",
      );
    }
  });

  it("does not attach bodyweight clips to chair/support/side-lying variants", () => {
    for (const id of MUST_NOT_HAVE_DEMO) {
      expect(EXERCISE_DEMO_VIDEO_BY_ID[id]).toBeUndefined();
      expect(resolveExerciseVideoSrc(id, "intermediate")).toBeUndefined();
    }
  });

  it("keeps unilateral laterality for alternating lunges and abduction", () => {
    for (const id of [
      "ex-reverse-lunge-bodyweight",
      "ex-lateral-lunge",
      "ex-standing-hip-abduction",
    ] as const) {
      const lat = lateralityForItem(asResolved(id));
      expect(lat.protocol).toBe("unilateral_sequential");
      expect(lat.sideLabels?.first).toBeTruthy();
      expect(lat.sideLabels?.second).toBeTruthy();
    }
  });
});
